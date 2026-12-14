import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { OpenAiProvider } from '@alembic/agent/ai';
import type { AgentRunInput } from '@alembic/agent/service';
import {
  assertStrictModelIndependenceV1,
  createStrictModelIndependenceV1,
  modelDeploymentHashV1,
  type StrictModelRouteV1,
} from '@alembic/core/production';
import { afterEach, expect, it, vi } from 'vitest';
import * as AgentModule from '../../lib/injection/modules/AgentModule.js';
import { clearAiDependentSingletons } from '../../lib/injection/modules/AiModule.js';
import { ServiceContainer } from '../../lib/injection/ServiceContainer.js';

const roots: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

const writerUrl = 'https://writer.example.invalid/v1';
const criticUrl = 'https://critic.example.invalid/v1';
function pin(model: string, url: string, digit: string): StrictModelRouteV1 {
  return {
    providerId: 'openai',
    modelId: model,
    canonicalModelId: `registry/${model}`,
    modelVersion: `${model}-2026-10-01`,
    artifactHash: `sha256:${digit.repeat(64)}`,
    deploymentHash: modelDeploymentHashV1('openai', url),
  };
}
function fixture(wire?: (model: string, c: ServiceContainer) => string | undefined) {
  const root = mkdtempSync(path.join(tmpdir(), 'strict-model-session-'));
  roots.push(root);
  const producer = pin('writer', writerUrl, '1');
  const reviewer = pin('critic', criticUrl, '2');
  const planning = {
    modelHash: producer.artifactHash,
    modelRoutes: { schemaVersion: 1 as const, producer, reviewer },
    reviewer: { identity: { provider: 'openai', model: 'critic' } },
  };
  const c = new ServiceContainer();
  vi.stubEnv('ALEMBIC_STRICT_REVIEWER_BASE_URL', criticUrl);
  vi.stubEnv('ALEMBIC_STRICT_REVIEWER_API_KEY', 'fixture-reviewer-only');
  vi.stubEnv('ALEMBIC_OPENAI_API_STYLE', 'chat');
  const single = new OpenAiProvider({
    apiKey: 'fixture-writer-only',
    model: 'writer',
    baseUrl: writerUrl,
    maxRetries: 0,
  });
  c.singletons._projectRoot = root;
  c.singletons._workspaceResolver = { dataRoot: root, projectRoot: root };
  c.singletons.aiProvider = single;
  AgentModule.register(c);
  const requests: Array<{ host: string; model: string }> = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL, options: RequestInit) => {
      const model = JSON.parse(String(options.body)).model;
      requests.push({ host: new URL(url).host, model });
      const actual = wire ? wire(model, c) : `${model}-2026-10-01`;
      return new Response(
        JSON.stringify({
          id: 'fixture',
          created: 1,
          model: actual,
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: '{"answer":42}' },
              finish_reason: 'stop',
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    })
  );
  const input: AgentRunInput = {
    profile: { id: 'plan-selection' },
    message: { role: 'internal', content: 'Read a synthetic sample.' },
    context: { source: 'system-workflow', runtimeSource: 'system' },
    execution: { toolChoiceOverride: 'none' },
    presentation: { responseShape: 'system-task-result' },
  };
  return { planning, input, c, single, requests, factory: c.get('strictModelExecutionFactory') };
}

it('routes two real AgentService runs through independent SDK transports while preserving the ordinary single provider', async () => {
  const { planning, input, c, single, requests, factory } = fixture();
  const ordinary = c.get('agentService');
  const session = factory.open(planning, 'run-fixture');
  const author = await session.producer.run(input);
  const critic = await session.reviewer.run(input);
  const proof = createStrictModelIndependenceV1({
    producer: author.modelInvocation,
    reviewer: critic.modelInvocation,
    admissionId: 'fixture-admission',
  });
  assertStrictModelIndependenceV1(proof);
  expect(proof.producer.route.providerId).toBe(proof.reviewer.route.providerId);
  expect(proof.producer.route.artifactHash).not.toBe(proof.reviewer.route.artifactHash);
  expect(JSON.stringify(proof)).not.toContain('fixture-writer-only');
  expect(JSON.stringify(proof)).not.toContain('fixture-reviewer-only');
  expect(c.singletons.aiProvider).toBe(single);
  expect(c.get('agentService')).toBe(ordinary);
  expect((await ordinary.run(input)).status).toBe('success');
  expect(requests).toEqual([
    { host: 'writer.example.invalid', model: 'writer' },
    { host: 'critic.example.invalid', model: 'critic' },
    { host: 'writer.example.invalid', model: 'writer' },
  ]);
});
it('keeps ordinary single-model runs working when no second model is authorized or confirmed', async () => {
  const { c, planning, factory, input } = fixture(() => undefined);
  expect(() => factory.open({ ...planning, modelRoutes: undefined }, 'run')).toThrow(
    'STRICT_INDEPENDENT_MODEL_ROUTES_REQUIRED'
  );
  expect((await c.get('agentService').run(input)).status).toBe('success');
});
it.each([
  'fallback',
  'missing',
  'hot-reload',
] as const)('does not let %s become a valid receipt after a retry', async (fault) => {
  const { factory, planning, input, requests } = fixture((_model, c) => {
    if (fault === 'hot-reload') {
      clearAiDependentSingletons(c);
    }
    return fault === 'missing'
      ? undefined
      : fault === 'fallback'
        ? 'writer-2026-10-01'
        : 'critic-2026-10-01';
  });
  const session = factory.open(planning, 'run');
  const error =
    fault === 'hot-reload'
      ? 'STRICT_MODEL_PROVIDER_REPLACED'
      : 'STRICT_MODEL_RESPONSE_BINDING_MISMATCH';
  await expect(session.reviewer.run(input)).rejects.toThrow(error);
  expect(() => session.assertCurrent()).toThrow(error);
  await expect(session.producer.run(input)).rejects.toThrow(error);
  expect(requests).toHaveLength(1);
});
it('blocks a mismatched endpoint, an alias conflict, or a fallback before dispatch', () => {
  const { planning, factory, requests, single } = fixture();
  const pins = planning.modelRoutes;
  expect(() =>
    factory.open(
      {
        ...planning,
        modelRoutes: {
          ...pins,
          reviewer: { ...pins.reviewer, deploymentHash: pins.producer.deploymentHash },
        },
      },
      'run'
    )
  ).toThrow('STRICT_MODEL_ROUTE_MISMATCH');
  expect(() =>
    factory.open(
      {
        ...planning,
        modelRoutes: {
          ...pins,
          reviewer: { ...pins.reviewer, canonicalModelId: pins.producer.canonicalModelId },
        },
      },
      'run'
    )
  ).toThrow('STRICT_MODEL_IDENTITY_UNKNOWN');
  const session = factory.open(planning, 'run');
  single.model = 'critic';
  expect(() => session.assertCurrent()).toThrow('STRICT_MODEL_ROUTE_MISMATCH');
  single.model = 'writer';
  expect(() => session.assertCurrent()).toThrow('STRICT_MODEL_ROUTE_MISMATCH');
  expect(requests).toEqual([]);
});
