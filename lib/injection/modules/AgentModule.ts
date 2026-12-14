/**
 * AgentModule — Agent 架构服务注册
 *
 * 负责注册:
 *   - agentService, toolRegistry, skillHooks
 */

import { UnifiedToolCatalog, WorkflowRegistry } from '@alembic/agent';
import { type AiProvider, createProvider } from '@alembic/agent/ai';
import {
  AgentProfileCompiler,
  AgentProfileRegistry,
  AgentRunCoordinator,
  AgentRuntimeBuilder,
  AgentService,
  AgentStageFactoryRegistry,
  SystemRunContextFactory,
} from '@alembic/agent/service';
import { RuntimeCapabilityCatalog, ToolRouterAdapter } from '@alembic/agent/tools/runtime';
import { createProjectRelations } from '@alembic/core/project-context';
import { resolveDataRoot, resolveProjectRoot } from '@alembic/core/workspace';
import { DASHBOARD_OPERATION_MANIFESTS } from '#tools/adapters/DashboardOperations.js';
import { SKILL_CAPABILITY_MANIFESTS } from '#tools/adapters/SkillCapabilities.js';
import { resolveSourceIndexOptions } from '../../project-scope/ProjectScopeAnalysis.js';
import { StrictModelExecutionFactory } from '../../service/semantic-review/StrictModelExecution.js';
import { StrictSemanticReviewRuntimeFactory } from '../../service/semantic-review/StrictSemanticReviewRuntimeFactory.js';
import { SkillHooks } from '../../service/skills/SkillHooks.js';
import { createProjectGraphPorts } from '../../tools/ProjectGraphPorts.js';
import { ToolContextFactory } from '../../tools/ToolContextFactory.js';
import type { ServiceContainer } from '../ServiceContainer.js';

export function register(c: ServiceContainer) {
  // ── Tool System ─────────────────────────────────────────────────
  // schema 与实际宿主端口使用同一能力快照；查询不创建工具会话，也不执行探测调用。
  c.singleton(
    'capabilityCatalog',
    (ct: ServiceContainer) =>
      new RuntimeCapabilityCatalog({
        availability: (runtime) =>
          (ct.get('toolContextFactory') as ToolContextFactory).getAvailability(runtime),
      })
  );

  // graph 工具的后端：Core 的关系查询绑定在宿主数据库的源码索引上。
  // 建索引的选项与挖掘准备阶段是同一份，所以工具读到的就是挖掘时建好的那一代。
  c.singleton('projectGraphPorts', (ct: ServiceContainer) =>
    createProjectGraphPorts({
      relations: createProjectRelations({ repository: ct.get('sourceGraphRepository') }),
      indexOptions: () => resolveSourceIndexOptions(ct, { projectRoot: resolveProjectRoot(ct) }),
    })
  );

  // 工厂随宿主复用；可变工具状态由 runtime 的 run/view scope 创建并在 finally 释放。
  c.singleton(
    'toolContextFactory',
    (ct: ServiceContainer) =>
      new ToolContextFactory({
        container: ct,
        projectRoot: resolveProjectRoot(ct),
      })
  );

  // toolRouter: ToolRouterAdapter 实现 ToolRouterContract
  c.singleton(
    'toolRouter',
    (ct: ServiceContainer) =>
      new ToolRouterAdapter({
        contextFactory: ct.get('toolContextFactory') as ToolContextFactory,
      })
  );

  // toolRegistry 只保留 manifest / self-introspection store；runtime 执行统一走 v2 toolRouter。
  // E-3 分支 A 退掉旧轻量 router 与 terminal adapter 栈，避免继续消费退役的
  // terminal public subpath。
  c.singleton('toolRegistry', () => {
    const catalog = new UnifiedToolCatalog();

    for (const m of [...DASHBOARD_OPERATION_MANIFESTS, ...SKILL_CAPABILITY_MANIFESTS]) {
      catalog.register(m);
    }

    return catalog;
  });

  c.singleton('workflowRegistry', () => new WorkflowRegistry());

  c.singleton('agentProfileRegistry', () => new AgentProfileRegistry(), { aiDependent: false });

  c.singleton('agentStageFactoryRegistry', () => new AgentStageFactoryRegistry(), {
    aiDependent: false,
  });

  c.singleton(
    'agentProfileCompiler',
    (ct: ServiceContainer) =>
      new AgentProfileCompiler({
        profileRegistry: ct.get('agentProfileRegistry') as AgentProfileRegistry,
        stageFactoryRegistry: ct.get('agentStageFactoryRegistry') as AgentStageFactoryRegistry,
      }),
    { aiDependent: false }
  );

  c.singleton('agentRunCoordinator', () => new AgentRunCoordinator(), { aiDependent: false });

  c.singleton(
    'systemRunContextFactory',
    (ct: ServiceContainer) =>
      new SystemRunContextFactory({
        aiProvider: (ct.singletons.aiProvider || null) as { model: string } | null,
      }),
    { aiDependent: true }
  );

  // 普通入口保持原有的单例。严格入口为每次任务创建绑定到角色的构建器，不覆盖全局 provider。
  const runtimeBuilder = (ct: ServiceContainer, aiProvider: unknown) =>
    new AgentRuntimeBuilder({
      container: ct as unknown as Record<string, unknown>,
      toolRegistry: ct.get('toolRegistry'),
      toolRouter: ct.get('toolRouter'),
      aiProvider,
      projectRoot: resolveProjectRoot(ct),
      dataRoot: resolveDataRoot(ct),
    });
  c.singleton('agentRuntimeBuilder', (ct) => runtimeBuilder(ct, ct.singletons.aiProvider || null), {
    aiDependent: true,
  });
  c.singleton(
    'strictModelExecutionFactory',
    (ct) => {
      const factory: StrictModelExecutionFactory = new StrictModelExecutionFactory({
        dataRoot: resolveDataRoot(ct),
        active: () => ct.singletons.strictModelExecutionFactory === factory,
        currentProducer: () => ct.singletons.aiProvider as AiProvider,
        createReviewer: (route) => {
          // 只有独立评审读取专用配置，绝不覆盖全局模型或把生产 provider 作为回退。
          const provider = createProvider({
            provider: route.providerId,
            model: route.modelId,
            ...(process.env.ALEMBIC_STRICT_REVIEWER_API_KEY !== undefined
              ? { apiKey: process.env.ALEMBIC_STRICT_REVIEWER_API_KEY }
              : {}),
            ...(process.env.ALEMBIC_STRICT_REVIEWER_BASE_URL
              ? { baseUrl: process.env.ALEMBIC_STRICT_REVIEWER_BASE_URL }
              : {}),
          });
          if (!provider.apiKey) {
            throw new Error('STRICT_REVIEWER_PROVIDER_UNCONFIGURED');
          }
          return provider;
        },
        createService: (provider) =>
          new AgentService({
            runtimeBuilder: runtimeBuilder(ct, provider),
            profileCompiler: ct.get('agentProfileCompiler'),
            runCoordinator: ct.get('agentRunCoordinator'),
          }),
      });
      return factory;
    },
    { aiDependent: true }
  );

  c.singleton(
    'agentService',
    (ct: ServiceContainer) =>
      new AgentService({
        runtimeBuilder: ct.get('agentRuntimeBuilder') as AgentRuntimeBuilder,
        profileCompiler: ct.get('agentProfileCompiler') as AgentProfileCompiler,
        runCoordinator: ct.get('agentRunCoordinator') as AgentRunCoordinator,
      }),
    { aiDependent: true }
  );

  c.singleton(
    'strictSemanticReviewRuntimeFactory',
    (ct: ServiceContainer) => createStrictSemanticReviewRuntimeFactory(ct),
    { aiDependent: true }
  );

  c.singleton('skillHooks', () => {
    const hooks = new SkillHooks();
    hooks.load().catch(() => {
      /* skill hooks load is best-effort */
    });
    return hooks;
  });
}

function createStrictSemanticReviewRuntimeFactory(
  container: ServiceContainer
): StrictSemanticReviewRuntimeFactory {
  const provider = container.singletons.aiProvider;
  if (
    !provider ||
    typeof provider !== 'object' ||
    !('chatWithTools' in provider) ||
    typeof provider.chatWithTools !== 'function'
  ) {
    throw new Error('STRICT_SEMANTIC_REVIEW_PROVIDER_UNAVAILABLE');
  }
  return new StrictSemanticReviewRuntimeFactory({
    dataRoot: resolveDataRoot(container),
    provider: provider as ConstructorParameters<
      typeof StrictSemanticReviewRuntimeFactory
    >[0]['provider'],
  });
}
