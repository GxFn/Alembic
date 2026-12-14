import { createHash, randomUUID } from 'node:crypto';
import type { AiProvider } from '@alembic/agent/ai';
import type { AgentRunInput, AgentRunResult, AgentService } from '@alembic/agent/service';
import {
  canonicalModelProviderV1,
  compareStrictModelsV1,
  createStrictModelInvocationV1,
  modelDeploymentHashV1,
  normalizeStrictModelRouteV1,
  type StrictModelInvocationV1,
  type StrictModelRouteV1,
} from '@alembic/core/production';
import { hashCanonicalJson } from '@alembic/core/project-context-foundation';
import { StrictSemanticReviewRuntimeFactory } from './StrictSemanticReviewRuntimeFactory.js';

export interface StrictModelRoutesV1 {
  readonly schemaVersion: 1;
  readonly producer: StrictModelRouteV1;
  readonly reviewer: StrictModelRouteV1;
}

type Provider = Pick<AiProvider, 'name' | 'model' | 'baseUrl' | 'chatWithTools'>;
type Role = StrictModelInvocationV1['role'];
export interface StrictModelAgent {
  run(
    input: AgentRunInput
  ): Promise<AgentRunResult & { readonly modelInvocation: StrictModelInvocationV1 }>;
}

export interface StrictModelSession {
  readonly routes: StrictModelRoutesV1;
  readonly producer: StrictModelAgent;
  readonly reviewer: StrictModelAgent;
  readonly semanticReview: StrictSemanticReviewRuntimeFactory;
  assertCurrent(): void;
}

/** 只认授权回执中固定的模型目录。旧 modelHash 仅作绑定核对，不能反推版本或别名。 */
export function requireStrictModelRoutes(planning: {
  readonly modelHash: string;
  readonly modelRoutes?: StrictModelRoutesV1;
  readonly reviewer: { readonly identity: { readonly provider: string; readonly model: string } };
}): StrictModelRoutesV1 {
  const pins = planning.modelRoutes;
  if (!pins || pins.schemaVersion !== 1) {
    throw new Error('STRICT_INDEPENDENT_MODEL_ROUTES_REQUIRED');
  }
  const comparison = compareStrictModelsV1(pins.producer, pins.reviewer);
  if (comparison !== 'different') {
    throw new Error(
      comparison === 'same' ? 'STRICT_G2_REVIEWER_NOT_INDEPENDENT' : 'STRICT_MODEL_IDENTITY_UNKNOWN'
    );
  }
  const producer = normalizeStrictModelRouteV1(pins.producer);
  const reviewer = normalizeStrictModelRouteV1(pins.reviewer);
  if (
    planning.modelHash !== producer.artifactHash ||
    canonicalModelProviderV1(planning.reviewer.identity.provider) !== reviewer.providerId ||
    planning.reviewer.identity.model !== reviewer.modelId
  ) {
    throw new Error('STRICT_MODEL_AUTHORIZATION_MISMATCH');
  }
  return Object.freeze({ schemaVersion: 1, producer, reviewer });
}

function digest(text: string): string {
  return `sha256:${createHash('sha256').update(text).digest('hex')}`;
}

function matches(provider: Provider, route: StrictModelRouteV1): boolean {
  return Boolean(
    provider &&
      typeof provider.chatWithTools === 'function' &&
      canonicalModelProviderV1(provider.name) === route.providerId &&
      provider.model === route.modelId &&
      modelDeploymentHashV1(provider.name, provider.baseUrl) === route.deploymentHash
  );
}

/**
 * 每次授权打开两条独立的运行通道。普通 AgentService 仍从默认 provider 装配。
 * 只有宿主 DI 能提供凭据与创建实例，授权文件不接受密钥、可执行对象或任意网络地址。
 */
export class StrictModelExecutionFactory {
  constructor(
    private readonly deps: {
      dataRoot: string;
      currentProducer: () => Provider;
      active: () => boolean;
      createReviewer: (route: StrictModelRouteV1) => Provider;
      createService: (provider: Provider) => Pick<AgentService, 'run'>;
    }
  ) {}

  open(
    planning: Parameters<typeof requireStrictModelRoutes>[0],
    runId: string
  ): StrictModelSession {
    const routes = requireStrictModelRoutes(planning);
    const producer = this.deps.currentProducer();
    const reviewer = this.deps.createReviewer(routes.reviewer);
    let invalid: string | undefined;
    const deny = (reason: string): never => {
      // 一旦有回退、热切换或缺证，即使 Runtime 重试或上层吞掉异常也不能重新授权。
      invalid ??= reason;
      throw Object.assign(new Error(invalid), { code: 'PROVIDER_CONTRACT_VIOLATION' });
    };
    const assertCurrent = () => {
      if (invalid) {
        deny(invalid);
      }
      if (!this.deps.active() || this.deps.currentProducer() !== producer) {
        deny('STRICT_MODEL_PROVIDER_REPLACED');
      }
      if (
        producer === reviewer ||
        !matches(producer, routes.producer) ||
        !matches(reviewer, routes.reviewer)
      ) {
        deny('STRICT_MODEL_ROUTE_MISMATCH');
      }
    };
    assertCurrent();

    const instrument = (role: Role, onCall?: (id: string, served: string) => void): Provider => {
      const provider = role === 'producer' ? producer : reviewer;
      const route = routes[role];
      return Object.freeze({
        name: provider.name,
        model: provider.model,
        baseUrl: provider.baseUrl,
        chatWithTools: async (
          prompt: string,
          options?: Parameters<Provider['chatWithTools']>[1]
        ) => {
          assertCurrent();
          let result: Awaited<ReturnType<Provider['chatWithTools']>>;
          try {
            result = await provider.chatWithTools(prompt, {
              ...options,
              captureModelIdentity: true,
            });
          } catch (err: unknown) {
            // SDK 在响应缺少模型证据时会先抛错。不能让 Runtime 重试或摘要兜底吞掉身份失败。
            if (err instanceof Error && err.message.includes('STRICT_MODEL_')) {
              return deny('STRICT_MODEL_RESPONSE_BINDING_MISMATCH');
            }
            assertCurrent();
            throw err instanceof Error ? err : new Error('STRICT_MODEL_CALL_FAILED');
          }
          assertCurrent();
          const observed = result.executionModel;
          if (
            !observed ||
            observed.providerId !== route.providerId ||
            (observed.requestModelId !== route.modelId &&
              observed.requestModelId !== route.modelVersion) ||
            observed.servedModelId !== route.modelVersion ||
            observed.deploymentHash !== route.deploymentHash
          ) {
            return deny('STRICT_MODEL_RESPONSE_BINDING_MISMATCH');
          }
          onCall?.(
            hashCanonicalJson({
              id: randomUUID(),
              observed,
              prompt: digest(prompt),
              answer: digest(result.text ?? ''),
            }),
            observed.servedModelId
          );
          return result;
        },
      });
    };
    const runner = (role: Role): StrictModelAgent => ({
      run: async (input) => {
        assertCurrent();
        // 检查所有成功的底层调用，不能只看最后一轮或按请求中的模型名补齐响应。
        const calls: string[] = [];
        let servedModelId: string | undefined;
        const service = this.deps.createService(
          instrument(role, (id, served) => {
            calls.push(id);
            servedModelId = served;
          })
        );
        const result = await service.run(input);
        assertCurrent();
        if (!calls.length || !servedModelId || result.status !== 'success') {
          return deny('STRICT_MODEL_EXECUTION_UNCONFIRMED');
        }
        const route = routes[role];
        const modelInvocation = createStrictModelInvocationV1({
          role,
          runId,
          route,
          invocationId: hashCanonicalJson({ agentRunId: result.runId, calls }),
          servedModelId,
          promptHash: digest(input.message.content),
          outputHash: digest(result.reply),
        });
        return { ...result, modelInvocation };
      },
    });
    return Object.freeze({
      routes,
      assertCurrent,
      producer: runner('producer'),
      reviewer: runner('reviewer'),
      semanticReview: new StrictSemanticReviewRuntimeFactory({
        dataRoot: this.deps.dataRoot,
        provider: instrument('reviewer'),
      }),
    });
  }
}
