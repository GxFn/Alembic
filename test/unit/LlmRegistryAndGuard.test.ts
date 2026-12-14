/**
 * LLM Registry & ParameterGuard 综合测试
 *
 * 覆盖: ModelRegistry resolve 路径、ParameterGuard 边界、Provider 集成
 */

import {
  getModelRegistry,
  type ModelDef,
  ModelRegistry,
  ParameterGuard,
  type ProviderId,
} from '@alembic/agent/ai';
import { beforeAll, describe, expect, test } from 'vitest';

// ─── ModelRegistry ────────────────────────────────

describe('ModelRegistry', () => {
  let reg: ModelRegistry;

  beforeAll(() => {
    reg = new ModelRegistry();
  });

  test('内建模型按完整 ID 和厂商别名解析到既有定义', () => {
    expect(reg.size).toBeGreaterThan(15);
    expect(reg.get('openai:gpt-5.5')).toMatchObject({ provider: 'openai', apiModelId: 'gpt-5.5' });
    expect(reg.resolve('deepseek', 'deepseek-v4-flash')?.id).toBe('deepseek:deepseek-v4-flash');
    expect(reg.resolveOrCreate('claude', 'claude-opus-4-7')).toMatchObject({
      id: 'claude:claude-opus-4-7',
      contextWindow: 1_000_000,
    });
  });
  test('未登记的模型只在显式创建时获得默认值', () => {
    expect(reg.get('nonexist:model')).toBeUndefined();
    expect(reg.resolve('deepseek', 'nonexist')).toBeUndefined();
    expect(reg.getContextWindow('openai', 'nonexist')).toBeUndefined();
  });
  test('resolveOrCreate() 未注册模型创建保守默认定义', () => {
    const m = reg.resolveOrCreate('openai', 'gpt-99-turbo');
    expect(m.id).toBe('openai:gpt-99-turbo');
    expect(m.contextWindow).toBe(128_000);
    expect(m.maxOutputTokens).toBe(8_192);
    expect(m.capabilities.toolCalling).toBe(true);
    expect(m.reasoning.supported).toBe(false);
  });

  test('厂商列表和全局列表都排除已废弃模型', () => {
    const models = reg.listByProvider('openai');
    expect(models.length).toBeGreaterThan(3);
    expect(models.filter((m) => m.deprecated)).toEqual([]);
    expect(reg.listActive().filter((m) => m.deprecated)).toEqual([]);
  });
  test('findByCapability("vision") 包含 OpenAI 和 Claude', () => {
    const visionModels = reg.findByCapability('vision');
    const providers = new Set(visionModels.map((m) => m.provider));
    expect(providers.has('openai')).toBe(true);
    expect(providers.has('claude')).toBe(true);
  });

  test('getContextWindow() 返回正确值', () => {
    expect(reg.getContextWindow('openai', 'gpt-5.5')).toBe(1_100_000);
    expect(reg.getContextWindow('deepseek', 'deepseek-v4-flash')).toBe(1_000_000);
    expect(reg.getContextWindow('claude', 'claude-opus-4-7')).toBe(1_000_000);
    expect(reg.getContextWindow('google', 'gemini-2.5-flash')).toBe(1_048_576);
  });

  test('register() 运行时注册自定义模型', () => {
    const custom: ModelDef = {
      id: 'openai:test-model',
      displayName: 'Test Model',
      provider: 'openai',
      apiModelId: 'test-model',
      contextWindow: 32_000,
      maxOutputTokens: 4_096,
      capabilities: {
        toolCalling: false,
        vision: false,
        embedding: false,
        jsonMode: false,
        streaming: false,
      },
      reasoning: { supported: false },
      parameterConstraints: {
        temperature: { allowed: true, min: 0, max: 1 },
      },
    };
    reg.register(custom);
    expect(reg.get('openai:test-model')).toBe(custom);
  });

  test('getModelRegistry() 返回单例', () => {
    const r1 = getModelRegistry();
    const r2 = getModelRegistry();
    expect(r1).toBe(r2);
  });

  test('DeepSeek V4 模型 maxOutputTokens 为 384K', () => {
    const flash = reg.get('deepseek:deepseek-v4-flash');
    const pro = reg.get('deepseek:deepseek-v4-pro');
    expect(flash!.maxOutputTokens).toBe(384_000);
    expect(pro!.maxOutputTokens).toBe(384_000);
  });

  test('Google 模型 contextWindow 统一为 1_048_576', () => {
    const models = reg.listByProvider('google');
    for (const m of models) {
      expect(m.contextWindow).toBe(1_048_576);
    }
  });
});

// ─── ParameterGuard ────────────────────────────────

describe('ParameterGuard', () => {
  const makeModel = (overrides: Partial<ModelDef> = {}): ModelDef => ({
    id: 'test:model',
    displayName: 'Test Model',
    provider: 'openai',
    apiModelId: 'model',
    contextWindow: 128_000,
    maxOutputTokens: 8_192,
    capabilities: {
      toolCalling: true,
      vision: false,
      embedding: false,
      jsonMode: false,
      streaming: true,
    },
    reasoning: { supported: false },
    parameterConstraints: {
      temperature: { allowed: true, min: 0, max: 2 },
      toolChoice: { allowed: true },
    },
    ...overrides,
  });

  test('同时传递允许的采样参数和输出预算', () => {
    const model = makeModel({
      parameterConstraints: {
        temperature: { allowed: true, min: 0, max: 2 },
        topP: { allowed: true, min: 0, max: 1 },
        topK: { allowed: true, min: 1, max: 50 },
        toolChoice: { allowed: true },
      },
    });
    const request = { temperature: 0.5, topP: 0.8, topK: 40, maxTokens: 4096 };
    expect(ParameterGuard.guard(model, request)).toMatchObject({ ...request, filtered: [] });
  });
  test('按模型上限截断温度、topK 和 token 数，负温度取下限', () => {
    const model = makeModel({
      parameterConstraints: {
        temperature: { allowed: true, min: 0, max: 2 },
        topK: { allowed: true, min: 1, max: 50 },
        toolChoice: { allowed: true },
      },
    });
    expect(
      ParameterGuard.guard(model, { temperature: 3, topK: 200, maxTokens: 20_000 })
    ).toMatchObject({ temperature: 2, topK: 50, maxTokens: 8192 });
    expect(ParameterGuard.guard(model, { temperature: -1 }).temperature).toBe(0);
  });
  test('被禁用的采样参数必须逐项进入过滤记录', () => {
    const model = makeModel({
      parameterConstraints: {
        temperature: { allowed: false },
        topK: { allowed: false },
        topP: { allowed: false },
        toolChoice: { allowed: true },
      },
    });
    const result = ParameterGuard.guard(model, { temperature: 0.7, topP: 0.9, topK: 40 });
    expect(result.temperature).toBeUndefined();
    expect(result.topP).toBeUndefined();
    expect(result.topK).toBeUndefined();
    expect(result.filtered.map((item) => item.param).sort()).toEqual([
      'temperature',
      'topK',
      'topP',
    ]);
  });
  test('空输入与空温度都不产生过滤记录', () => {
    for (const options of [{}, { temperature: null }]) {
      const result = ParameterGuard.guard(makeModel(), options);
      expect(result.filtered).toHaveLength(0);
      expect(result.temperature).toBeUndefined();
      expect(result.topP).toBeUndefined();
      expect(result.topK).toBeUndefined();
    }
  });

  // ── toolChoice ──

  test('toolChoice: 正常通过', () => {
    const model = makeModel();
    const result = ParameterGuard.guard(model, { toolChoice: 'auto' });
    expect(result.toolChoice).toBe('auto');
  });

  test('toolChoice: allowed=false 时被过滤', () => {
    const model = makeModel({
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: false },
      },
    });
    const result = ParameterGuard.guard(model, { toolChoice: 'auto' });
    expect(result.toolChoice).toBeUndefined();
    expect(result.filtered.find((f) => f.param === 'toolChoice')).toBeDefined();
  });

  test('toolChoice: disabledWhen=thinking 在 thinking 模式下被过滤', () => {
    const model = makeModel({
      reasoning: { supported: true, mode: 'thinking' },
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: true, disabledWhen: 'thinking' },
      },
    });
    const result = ParameterGuard.guard(model, { toolChoice: 'auto' });
    expect(result.toolChoice).toBeUndefined();
    expect(result.filtered.find((f) => f.param === 'toolChoice')).toBeDefined();
    expect(result.filtered[0].reason).toContain('thinking');
  });

  test('toolChoice: disabledWhen=thinking 在非 thinking 模式下通过', () => {
    const model = makeModel({
      reasoning: { supported: true, mode: 'reasoning_effort' },
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: true, disabledWhen: 'thinking' },
      },
    });
    const result = ParameterGuard.guard(model, { toolChoice: 'required' });
    expect(result.toolChoice).toBe('required');
  });

  test('toolChoice: disabledWhen=thinking reasoning.supported=false 时通过', () => {
    const model = makeModel({
      reasoning: { supported: false },
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: true, disabledWhen: 'thinking' },
      },
    });
    const result = ParameterGuard.guard(model, { toolChoice: 'auto' });
    expect(result.toolChoice).toBe('auto');
  });

  // ── reasoningEffort ──

  test('reasoningEffort: 允许的值通过', () => {
    const model = makeModel({
      reasoning: { supported: true, mode: 'reasoning_effort', defaultEffort: 'medium' },
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: true },
        reasoningEffort: { allowed: true, allowedValues: ['low', 'medium', 'high'] },
      },
    });
    const result = ParameterGuard.guard(model, { reasoningEffort: 'high' });
    expect(result.reasoningEffort).toBe('high');
  });

  test('reasoningEffort: 不允许的值回退到 defaultEffort', () => {
    const model = makeModel({
      reasoning: { supported: true, mode: 'reasoning_effort', defaultEffort: 'medium' },
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: true },
        reasoningEffort: { allowed: true, allowedValues: ['medium', 'high'] },
      },
    });
    const result = ParameterGuard.guard(model, { reasoningEffort: 'xhigh' });
    expect(result.reasoningEffort).toBe('medium');
    expect(result.filtered.find((f) => f.param === 'reasoningEffort')).toBeDefined();
  });

  test('reasoningEffort: rule.allowed=false 时被过滤并记录审计', () => {
    const model = makeModel({
      reasoning: { supported: false },
      parameterConstraints: {
        temperature: { allowed: true },
        toolChoice: { allowed: true },
      },
    });
    const result = ParameterGuard.guard(model, { reasoningEffort: 'high' });
    expect(result.reasoningEffort).toBeUndefined();
    expect(result.filtered.find((f) => f.param === 'reasoningEffort')).toBeDefined();
  });

  // ── maxTokens ──

  // ── 真实模型场景 ──

  test('Claude Opus 4.7: temperature/topP/topK 全部被过滤', () => {
    const reg = getModelRegistry();
    const model = reg.get('claude:claude-opus-4-7')!;
    const result = ParameterGuard.guard(model, {
      temperature: 0.7,
      topP: 0.9,
      topK: 40,
    });
    expect(result.temperature).toBeUndefined();
    expect(result.topP).toBeUndefined();
    expect(result.topK).toBeUndefined();
    expect(result.filtered).toHaveLength(3);
  });

  test('DeepSeek V4 Flash: toolChoice 在 thinking 模式下被过滤', () => {
    const reg = getModelRegistry();
    const model = reg.get('deepseek:deepseek-v4-flash')!;
    const result = ParameterGuard.guard(model, { toolChoice: 'auto' });
    expect(result.toolChoice).toBeUndefined();
    expect(result.filtered.find((f) => f.param === 'toolChoice')).toBeDefined();
  });

  test('DeepSeek V4 Flash: temperature 允许 (API 接受但无效果)', () => {
    const reg = getModelRegistry();
    const model = reg.get('deepseek:deepseek-v4-flash')!;
    const result = ParameterGuard.guard(model, { temperature: 0.5 });
    expect(result.temperature).toBe(0.5);
  });

  test('OpenAI GPT-5.5: 所有参数正常通过', () => {
    const reg = getModelRegistry();
    const model = reg.get('openai:gpt-5.5')!;
    const result = ParameterGuard.guard(model, {
      temperature: 0.8,
      toolChoice: 'auto',
      reasoningEffort: 'high',
      maxTokens: 4096,
    });
    expect(result.temperature).toBe(0.8);
    expect(result.toolChoice).toBe('auto');
    expect(result.reasoningEffort).toBe('high');
    expect(result.maxTokens).toBe(4096);
    expect(result.filtered).toHaveLength(0);
  });

  test('DeepSeek Reasoner (deprecated): temperature 和 toolChoice 都被过滤', () => {
    const reg = getModelRegistry();
    const model = reg.get('deepseek:deepseek-reasoner')!;
    const result = ParameterGuard.guard(model, {
      temperature: 0.7,
      toolChoice: 'auto',
    });
    expect(result.temperature).toBeUndefined();
    expect(result.toolChoice).toBeUndefined();
    expect(result.filtered).toHaveLength(2);
  });
});

// ─── Provider ProviderConfig 一致性 ────────────────

describe('ProviderConfig 一致性', () => {
  test('每个 ProviderConfig 的 defaultModelId 在 Registry 中存在', async () => {
    const { PROVIDER_CONFIGS } = await import('@alembic/agent/ai');
    const reg = getModelRegistry();
    for (const cfg of PROVIDER_CONFIGS) {
      if (cfg.id === 'ollama') {
        continue;
      }
      const model = reg.get(cfg.defaultModelId);
      expect(model, `${cfg.id} defaultModelId=${cfg.defaultModelId} 不在 Registry`).toBeDefined();
    }
  });

  test('deprecated 模型的 migrateToId 在 Registry 中存在', () => {
    const reg = getModelRegistry();
    const all = [...((reg as any)['#models']?.values?.() ?? [])];
    // 通过 listActive() + 直接遍历检查
    const allModels: ModelDef[] = [];
    for (const provider of ['openai', 'deepseek', 'claude', 'google'] as ProviderId[]) {
      const models = reg.listByProvider(provider);
      allModels.push(...models);
    }
    // 检查 deprecated 模型: 需要通过 get 显式获取
    const deprecatedIds = [
      'openai:gpt-4o',
      'deepseek:deepseek-chat',
      'deepseek:deepseek-reasoner',
      'claude:claude-sonnet-4-20250514',
      'claude:claude-opus-4-20250514',
    ];
    for (const id of deprecatedIds) {
      const model = reg.get(id);
      expect(model, `${id} 应存在于 Registry`).toBeDefined();
      expect(model!.deprecated, `${id} 应标记为 deprecated`).toBeDefined();
      const target = reg.get(model!.deprecated!.migrateToId);
      expect(
        target,
        `${id} migrateToId=${model!.deprecated!.migrateToId} 不在 Registry`
      ).toBeDefined();
      expect(
        target!.deprecated,
        `${model!.deprecated!.migrateToId} 自身不应是 deprecated`
      ).toBeUndefined();
    }
  });
});
