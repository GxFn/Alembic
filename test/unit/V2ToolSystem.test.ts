/**
 * V2 Tool System — 单元测试
 *
 * 验证:
 *   1. ToolRouter 解析 + 分发
 *   2. ToolRouterAdapter ↔ ToolResultEnvelope 转换
 *   3. DeltaCache / SearchCache / OutputCompressor 集成
 *   4. Capability 权限拦截
 */

import { GenerateAnalyze } from '@alembic/agent';
import {
  DeltaCache,
  OutputCompressor,
  type ParsedToolCall,
  RuntimeCapabilityCatalog,
  SearchCache,
  TOOL_REGISTRY,
  type ToolContext,
  ToolRouter,
  ToolRouterAdapter,
} from '@alembic/agent/tools/runtime';
import { describe, expect, test } from 'vitest';

const PROJECT_ROOT = process.cwd();

function makeCtx(overrides: Partial<ToolContext> = {}): ToolContext {
  return {
    projectRoot: PROJECT_ROOT,
    deltaCache: new DeltaCache(50),
    searchCache: new SearchCache(50),
    compressor: new OutputCompressor(),
    sessionStore: {
      save(_key: string, _content: string, _meta?: Record<string, unknown>) {
        /* in-memory */
      },
      recall() {
        return [];
      },
    },
    tokenBudget: 8000,
    ...overrides,
  };
}

function readinessReady() {
  return {
    ready: true,
    schemaVersion: 'recipe-retrieval-readiness-v1',
    profileHash: 'profile-hash',
    documentSetHash: 'document-set-hash',
    violations: [],
    warnings: [],
  };
}

// ─────────────────────────────────────────────────
//  §1 Registry
// ─────────────────────────────────────────────────

describe('V2 Registry', () => {
  test('has exactly 7 tools', () => {
    const tools = Object.keys(TOOL_REGISTRY);
    // Wave A E4（2026-07-04）：Agent 增 evidence 工具（台账只读取回）
    expect(tools).toEqual(['code', 'terminal', 'knowledge', 'graph', 'memory', 'meta', 'evidence']);
  });

  test('each tool has at least one action', () => {
    for (const [name, spec] of Object.entries(TOOL_REGISTRY)) {
      expect(Object.keys(spec.actions).length).toBeGreaterThan(0);
      expect(spec.name).toBe(name);
      expect(spec.description).toBeTruthy();
    }
  });

  test('total 22 actions', () => {
    let count = 0;
    for (const spec of Object.values(TOOL_REGISTRY)) {
      count += Object.keys(spec.actions).length;
    }
    // code:5 + terminal:1 + knowledge:5 + graph:2 + memory:4 + meta:3 + evidence:2 = 22
    expect(count).toBe(22);
  });

  test('every action has required fields', () => {
    for (const spec of Object.values(TOOL_REGISTRY)) {
      for (const [actionName, action] of Object.entries(spec.actions)) {
        expect(action.summary, `${spec.name}.${actionName} missing summary`).toBeTruthy();
        expect(action.handler, `${spec.name}.${actionName} missing handler`).toBeTypeOf('function');
        expect(action.params, `${spec.name}.${actionName} missing params`).toBeTruthy();
      }
    }
  });
});

// ─────────────────────────────────────────────────
//  §2 Router
// ─────────────────────────────────────────────────

describe('V2 Router', () => {
  const router = new ToolRouter();

  test('parseToolCall extracts action + params', () => {
    const result = router.parseToolCall('code', {
      action: 'search',
      params: { patterns: ['class.*View'] },
    });
    expect(result).toEqual({
      tool: 'code',
      action: 'search',
      params: { patterns: ['class.*View'] },
    });
  });

  test('parseToolCall handles string arguments (JSON)', () => {
    const result = router.parseToolCall('code', '{"action":"read","params":{"path":"README.md"}}');
    expect(result).toEqual({
      tool: 'code',
      action: 'read',
      params: { path: 'README.md' },
    });
  });

  test('parseToolCall rejects missing action', () => {
    const result = router.parseToolCall('code', { params: {} });
    expect(result).toHaveProperty('error');
  });

  test('parseToolCall rejects unknown tool', () => {
    const result = router.parseToolCall('nonexistent', { action: 'foo', params: {} });
    expect('error' in result).toBe(true);
    if ('error' in result) {
      expect(result.error).toContain('Unknown tool');
    }
  });

  test('parseToolCall rejects unknown action', () => {
    const result = router.parseToolCall('code', { action: 'nonexistent', params: {} });
    expect('error' in result).toBe(true);
    if ('error' in result) {
      expect(result.error).toContain('Unknown action');
    }
  });

  test('capability check blocks unauthorized action', async () => {
    const restrictedRouter = new ToolRouter({
      capability: {
        name: 'test',
        description: 'test',
        allowedTools: { code: ['search'] },
      },
    });
    const result = await restrictedRouter.execute(
      { tool: 'code', action: 'write', params: { path: 'x', content: 'y' } },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('Permission denied');
  });

  test('validates required params', async () => {
    const result = await router.execute({ tool: 'code', action: 'search', params: {} }, makeCtx());
    expect(result.ok).toBe(false);
    expect(result.error).toContain('Missing required param "patterns"');
  });

  test('validates enum params', async () => {
    const result = await router.execute(
      { tool: 'knowledge', action: 'search', params: { query: 'test', kind: 'invalid' } },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('knowledge.search');
    expect(result.error).toContain('/kind');
    expect(result.error).toContain('allowed values');
  });

  test('knowledge.submit rejects candidates without reasoning.sources', async () => {
    const result = await router.execute(
      {
        tool: 'knowledge',
        action: 'submit',
        params: {
          title: 'Network Error Pattern',
          description: 'Documents a network error handling pattern.',
          content: {
            markdown: 'A'.repeat(220),
            rationale: 'This rationale explains why the pattern is useful for maintainers.',
          },
          kind: 'rule',
          trigger: '@network-error-pattern',
          whenClause: 'When handling network errors in feature view models.',
          doClause: 'Map low-level failures to a user-facing error before display.',
          reasoning: { whyStandard: 'Missing source coverage', confidence: 0.8, sources: [] },
        },
      },
      makeCtx({
        recipeGateway: {
          createOrStage: async () => ({
            created: [],
            rejected: [],
            duplicates: [],
            merged: [],
            blocked: [],
            supersedeProposal: null,
            production: { capability: 'knowledge-submit', source: 'alembic-agent' },
          }),
          evaluateReadiness: async () => readinessReady(),
        },
      })
    );

    expect(result.ok).toBe(false);
    expect(result.error).toContain('reasoning.sources');
  });

  test('knowledge.submit accepts candidates with reasoning.sources', async () => {
    let createRequest: unknown;
    const result = await router.execute(
      {
        tool: 'knowledge',
        action: 'submit',
        params: {
          title: 'Network Error Pattern',
          description:
            'Documents a network error handling pattern for ToolRouter knowledge submissions.',
          content: {
            markdown: [
              '## Network Error Pattern',
              'The ToolRouter knowledge submit path records a complete, source-backed pattern for maintainers.',
              'This candidate cites the repository package metadata as a real source reference (来源: package.json:1).',
              '✅ Record low-level failures as a user-facing error before display.',
              '❌ Do not leak transport-specific failures directly into feature views.',
            ].join('\n'),
            rationale:
              'This rationale explains why the source-backed pattern is useful for maintainers reviewing ToolRouter knowledge submissions.',
          },
          kind: 'pattern',
          trigger: 'Network error pattern',
          whenClause: 'When handling network errors in feature view models.',
          doClause: 'Record low-level failures as a user-facing error before display.',
          dontClause: 'Do not leak transport-specific failures directly into feature views.',
          reasoning: {
            whyStandard: 'Evidence comes from the implementation.',
            confidence: 0.8,
            sources: ['package.json:1-3'],
          },
        },
      },
      makeCtx({
        recipeGateway: {
          createOrStage: async (request: unknown) => {
            createRequest = request;
            return {
              created: [
                {
                  id: 'recipe-1',
                  title: 'Network Error Pattern',
                  lifecycle: 'pending',
                  raw: {},
                  index: 0,
                },
              ],
              rejected: [],
              duplicates: [],
              merged: [],
              blocked: [],
              supersedeProposal: null,
              production: { capability: 'knowledge-submit', source: 'alembic-agent' },
            };
          },
          evaluateReadiness: async () => readinessReady(),
        },
      })
    );

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({ status: 'created', id: 'recipe-1' });
    expect(createRequest).toMatchObject({
      items: [
        expect.objectContaining({
          category: 'Utility',
          knowledgeType: 'code-pattern',
          language: 'markdown',
          headers: [],
          usageGuide: expect.stringContaining('### When'),
          sourceRefs: ['package.json:1-3'],
          reasoning: expect.objectContaining({
            whyStandard: 'Evidence comes from the implementation.',
            sources: ['package.json:1-3'],
          }),
        }),
      ],
    });
  });

  test('executeParallel splits token budget', async () => {
    const ctx = makeCtx({ tokenBudget: 6000 });
    const calls: ParsedToolCall[] = [
      { tool: 'meta', action: 'tools', params: {} },
      { tool: 'meta', action: 'tools', params: {} },
      { tool: 'meta', action: 'tools', params: {} },
    ];
    const results = await router.executeParallel(calls, ctx);
    expect(results).toHaveLength(3);
    for (const r of results) {
      expect(r.ok).toBe(true);
    }
  });

  test('code.search on current project', async () => {
    const result = await router.execute(
      {
        tool: 'code',
        action: 'search',
        params: { patterns: ['TOOL_REGISTRY'], maxResults: 5 },
      },
      makeCtx()
    );
    expect(result.ok).toBe(true);
    // M2/P1a（挖掘产出升级）：search 结构化返回 {total,shown,matches}——采集端 per-file 分组的数据源
    const data = result.data as {
      total: number;
      shown: number;
      matches: Array<{ file: string; line: number; content: string }>;
    };
    expect(data.total).toBeGreaterThan(0);
    expect(data.matches.length).toBeGreaterThan(0);
    expect(data.matches.some((m) => m.content.includes('TOOL_REGISTRY'))).toBe(true);
  }, 15000);

  test('code.read on README.md', async () => {
    const result = await router.execute(
      { tool: 'code', action: 'read', params: { path: 'README.md' } },
      makeCtx()
    );
    expect(result.ok).toBe(true);
    expect(typeof result.data).toBe('string');
    expect((result.data as string).length).toBeGreaterThan(0);
  });

  test('code.structure on current project', async () => {
    const result = await router.execute(
      { tool: 'code', action: 'structure', params: { depth: 1 } },
      makeCtx()
    );
    expect(result.ok).toBe(true);
    const tree = result.data as string;
    expect(tree).toContain('lib');
  });

  test('terminal.exec requires a host executor', async () => {
    const result = await router.execute(
      { tool: 'terminal', action: 'exec', params: { command: 'echo hello world' } },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('no sandbox executor');
  });

  test('terminal.exec echo', async () => {
    const { ToolContextFactory } = await import('#tools/ToolContextFactory.js');
    const factory = new ToolContextFactory({
      container: { get: () => undefined },
      projectRoot: PROJECT_ROOT,
    });
    const context = factory.create({
      toolId: 'terminal',
      args: { action: 'exec', params: { command: 'echo hello world' } },
      surface: 'runtime',
      actor: { role: 'runtime', user: 'test' },
      source: { kind: 'runtime', name: 'test' },
    });
    const result = await router.execute(
      { tool: 'terminal', action: 'exec', params: { command: 'echo hello world' } },
      context
    );
    expect(result.ok).toBe(true);
    expect(result.data as string).toContain('hello world');
  });

  test('terminal.exec blocks dangerous command', async () => {
    const result = await router.execute(
      { tool: 'terminal', action: 'exec', params: { command: 'sudo rm -rf /' } },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('blocked');
  });

  test('terminal.exec blocks cwd escape', async () => {
    const result = await router.execute(
      { tool: 'terminal', action: 'exec', params: { command: 'ls', cwd: '/tmp' } },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('cwd must be within project root');
  });
});

// ─────────────────────────────────────────────────
//  §3 memory.save / memory.recall
// ─────────────────────────────────────────────────

describe('memory (save + recall)', () => {
  const router = new ToolRouter();

  test('save then recall', async () => {
    const ctx = makeCtx({
      sessionStore: (() => {
        const store: Array<{ key: string; content: string; meta?: Record<string, unknown> }> = [];
        return {
          save(key: string, content: string, meta?: Record<string, unknown>) {
            store.push({ key, content, meta });
          },
          recall(query?: string, opts?: { tags?: string[]; limit?: number }) {
            let results = [...store];
            if (query) {
              const q = query.toLowerCase();
              results = results.filter(
                (e) => e.key.toLowerCase().includes(q) || e.content.toLowerCase().includes(q)
              );
            }
            return results.slice(0, opts?.limit ?? 20);
          },
        };
      })(),
    });

    const saveResult = await router.execute(
      {
        tool: 'memory',
        action: 'save',
        params: { key: 'arch-pattern', content: 'Project uses MVVM with Coordinator pattern' },
      },
      ctx
    );
    expect(saveResult.ok).toBe(true);

    const recallResult = await router.execute(
      { tool: 'memory', action: 'recall', params: { query: 'MVVM' } },
      ctx
    );
    expect(recallResult.ok).toBe(true);
    const data = recallResult.data as { count?: number };
    expect(data.count).toBe(1);
  });

  test('recall with no memories returns empty', async () => {
    const ctx = makeCtx();
    const result = await router.execute({ tool: 'memory', action: 'recall', params: {} }, ctx);
    expect(result.ok).toBe(true);
    const data = result.data as { count?: number };
    expect(data.count).toBe(0);
  });

  test('note_finding bridges to memoryCoordinator', async () => {
    const findings: Array<{
      finding: string;
      evidence: string;
      importance: number;
      round: number;
    }> = [];
    const ctx = makeCtx({
      memoryCoordinator: {
        noteFinding(finding: string, evidence: string, importance: number, round: number) {
          findings.push({ finding, evidence, importance, round });
          return `📌 recorded: ${finding}`;
        },
      },
    });

    const result = await router.execute(
      {
        tool: 'memory',
        action: 'note_finding',
        // E3（证据保真硬切）：引用契约=evidenceRefs；无台账 ctx 时显式标注引用未核对
        params: { finding: 'Uses MVVM pattern', evidenceRefs: ['E-1'], importance: 8 },
      },
      ctx
    );
    expect(result.ok).toBe(true);
    const data = result.data as { recorded: boolean; target: string; importance: number };
    expect(data.recorded).toBe(true);
    expect(data.target).toBe('activeContext');
    expect(data.importance).toBe(8);
    expect(findings).toHaveLength(1);
    expect(findings[0].finding).toBe('Uses MVVM pattern');
    expect(findings[0].evidence).toContain('E-1');
    expect(findings[0].evidence).toContain('refs not ledger-checked');
  });

  test('note_finding requires MemoryCoordinator instead of falling back to sessionStore', async () => {
    const saved: Array<{ key: string; content: string }> = [];
    const ctx = makeCtx({
      sessionStore: {
        save(key: string, content: string) {
          saved.push({ key, content });
        },
        recall() {
          return [];
        },
      },
    });

    const result = await router.execute(
      {
        tool: 'memory',
        action: 'note_finding',
        params: { finding: 'Fallback test', evidenceRefs: ['E-1'] },
      },
      ctx
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('active MemoryCoordinator');
    expect(saved).toHaveLength(0);
  });

  test('note_finding requires finding param', async () => {
    const result = await router.execute(
      { tool: 'memory', action: 'note_finding', params: {} },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('finding');
  });

  test('get_previous_evidence bridges to memoryCoordinator.searchEvidence', async () => {
    const mockCoordinator = {
      noteFinding: vi.fn().mockReturnValue('ok'),
      searchEvidence: vi.fn().mockReturnValue([
        {
          filePath: 'src/Foo.ts',
          evidence: { dimId: 'arch', importance: 8, finding: 'Singleton pattern' },
        },
      ]),
    };
    const ctx = makeCtx({ memoryCoordinator: mockCoordinator });
    const result = await router.execute(
      { tool: 'memory', action: 'get_previous_evidence', params: { query: 'Foo' } },
      ctx
    );
    expect(result.ok).toBe(true);
    expect(mockCoordinator.searchEvidence).toHaveBeenCalledWith('Foo', undefined);
    const data = result.data as { count: number };
    expect(data.count).toBe(1);
  });

  test('get_previous_evidence returns empty when no coordinator', async () => {
    const result = await router.execute(
      { tool: 'memory', action: 'get_previous_evidence', params: { query: 'Bar' } },
      makeCtx()
    );
    expect(result.ok).toBe(true);
    const data = result.data as { count: number };
    expect(data.count).toBe(0);
  });

  test('get_previous_evidence requires query param', async () => {
    const result = await router.execute(
      { tool: 'memory', action: 'get_previous_evidence', params: {} },
      makeCtx()
    );
    expect(result.ok).toBe(false);
    expect(result.error).toContain('query');
  });
});

// ─────────────────────────────────────────────────
//  §4 meta.tools — 工具自省
// ─────────────────────────────────────────────────

describe('meta.tools', () => {
  const router = new ToolRouter();
  const ctx = makeCtx();

  test('returns all tool specs', async () => {
    const result = await router.execute({ tool: 'meta', action: 'tools', params: {} }, ctx);
    expect(result.ok).toBe(true);
    const text = result.data as string;
    expect(text).toContain('[code]');
    expect(text).toContain('[terminal]');
    expect(text).toContain('[meta]');
  });

  test('returns single tool detail', async () => {
    const result = await router.execute(
      { tool: 'meta', action: 'tools', params: { name: 'code' } },
      ctx
    );
    expect(result.ok).toBe(true);
    const text = result.data as string;
    expect(text).toContain('[code]');
    expect(text).toContain('search');
    expect(text).toContain('read');
  });
});

// ─────────────────────────────────────────────────
//  §5 ToolRouterAdapter — V1 接口兼容
// ─────────────────────────────────────────────────

describe('ToolRouterAdapter', () => {
  test('execute returns ToolResultEnvelope', async () => {
    const { ToolContextFactory } = await import('#tools/ToolContextFactory.js');
    const factory = new ToolContextFactory({
      container: { get: () => undefined },
      projectRoot: PROJECT_ROOT,
    });
    const adapter = new ToolRouterAdapter({ contextFactory: factory });

    const envelope = await adapter.execute({
      toolId: 'code',
      args: { action: 'structure', params: { depth: 1 } },
      surface: 'runtime',
      actor: { role: 'runtime', user: 'test' },
      source: { kind: 'runtime', name: 'test' },
    });

    expect(envelope.ok).toBe(true);
    expect(envelope.toolId).toBe('code');
    expect(envelope.status).toBe('success');
    expect(envelope.callId).toBeTruthy();
    expect(envelope.durationMs).toBeGreaterThanOrEqual(0);
    expect(envelope.text).toBeTruthy();
    expect(envelope.diagnostics).toBeTruthy();
    expect(envelope.trust).toBeTruthy();
  });

  test('returns error envelope for unknown tool', async () => {
    const { ToolContextFactory } = await import('#tools/ToolContextFactory.js');
    const factory = new ToolContextFactory({
      container: { get: () => undefined },
      projectRoot: PROJECT_ROOT,
    });
    const adapter = new ToolRouterAdapter({ contextFactory: factory });

    const envelope = await adapter.execute({
      toolId: 'nonexistent',
      args: { action: 'foo', params: {} },
      surface: 'runtime',
      actor: { role: 'runtime', user: 'test' },
      source: { kind: 'runtime', name: 'test' },
    });

    expect(envelope.ok).toBe(false);
    expect(envelope.status).toBe('error');
  });
});

// ─────────────────────────────────────────────────
//  §6 RuntimeCapabilityCatalog — Schema 生成
// ─────────────────────────────────────────────────

describe('RuntimeCapabilityCatalog', () => {
  const catalog = new RuntimeCapabilityCatalog();

  test('toToolSchemas returns all 7 tools by default', () => {
    const schemas = catalog.toToolSchemas();
    expect(schemas.length).toBe(7);
    const names = schemas.map((s) => s.name);
    expect(names).toContain('code');
    expect(names).toContain('terminal');
    expect(names).toContain('knowledge');
  });

  test('toToolSchemas filters by ids', () => {
    const schemas = catalog.toToolSchemas(['code', 'memory']);
    expect(schemas.length).toBe(2);
  });

  test('schema has action enum', () => {
    const schemas = catalog.toToolSchemas(['code']);
    expect(schemas.length).toBe(1);
    const params = schemas[0].parameters as { properties?: { action?: { enum?: string[] } } };
    expect(params.properties?.action?.enum).toContain('search');
    expect(params.properties?.action?.enum).toContain('read');
  });

  test('toMixedSchemas works same as toToolSchemas', () => {
    const s1 = catalog.toToolSchemas();
    const s2 = catalog.toMixedSchemas();
    expect(s1.length).toBe(s2.length);
  });
});

// ─────────────────────────────────────────────────
//  §7 Capability V2 — 权限 + prompt 生成
// ─────────────────────────────────────────────────

describe('RuntimeCapability', () => {
  test('GenerateAnalyze returns V2 tool names', () => {
    const cap = new GenerateAnalyze();
    expect(cap.name).toBe('code_analysis');
    expect(cap.tools).toContain('code');
    expect(cap.tools).toContain('terminal');
    expect(cap.tools).toContain('graph');
    expect(cap.tools).toContain('memory');
    expect(cap.tools).toContain('meta');
    expect(cap.tools).not.toContain('search_project_code');
  });

  test('promptFragment includes action descriptions', () => {
    const cap = new GenerateAnalyze();
    const prompt = cap.promptFragment;
    expect(prompt).toContain('code');
    expect(prompt).toContain('search');
    expect(prompt).toContain('read');
  });

  test('toDef produces valid CapabilityDef', () => {
    const cap = new GenerateAnalyze();
    const def = cap.toDef();
    expect(def.name).toBe('code_analysis');
    expect(def.allowedTools.code).toContain('search');
    expect(def.promptFragment).toBeTruthy();
  });
});

// ─────────────────────────────────────────────────
//  §8 DeltaCache 单元测试
// ─────────────────────────────────────────────────

describe('DeltaCache', () => {
  test('first read returns full', () => {
    const cache = new DeltaCache(10);
    const result = cache.check('test.txt', 'hello world');
    expect(result.mode).toBe('full');
    expect(result.content).toBe('hello world');
  });

  test('same content returns unchanged', () => {
    const cache = new DeltaCache(10);
    cache.check('test.txt', 'hello world');
    const result = cache.check('test.txt', 'hello world');
    expect(result.mode).toBe('unchanged');
  });

  test('keeps the full text when the delta would cost more', () => {
    const cache = new DeltaCache(10);
    cache.check('test.txt', 'line1\nline2\nline3');
    const result = cache.check('test.txt', 'line1\nline2-modified\nline3');
    expect(result.mode).toBe('full');
    expect(result.content).toBe('line1\nline2-modified\nline3');
  });

  test('returns a smaller delta for a localized change in a long file', () => {
    const cache = new DeltaCache(10);
    const lines = Array.from({ length: 100 }, (_, i) => `line${i + 1}`);
    cache.check('test.txt', lines.join('\n'));
    lines[1] = 'line2-modified';
    const changed = lines.join('\n');
    const result = cache.check('test.txt', changed);
    expect(result.mode).toBe('delta');
    expect(result.content).toContain('line2-modified');
    expect(result.content.length).toBeLessThan(changed.length);
  });

  test('LRU eviction works', () => {
    const cache = new DeltaCache(2);
    cache.check('a.txt', 'aaa');
    cache.check('b.txt', 'bbb');
    cache.check('c.txt', 'ccc'); // evicts a.txt
    const result = cache.check('a.txt', 'aaa');
    expect(result.mode).toBe('full'); // not cached anymore
  });
});

// ─────────────────────────────────────────────────
//  §9 OutputCompressor
// ─────────────────────────────────────────────────

describe('OutputCompressor', () => {
  const compressor = new OutputCompressor();

  test('strips ANSI codes', async () => {
    const input = '\x1b[31mERROR\x1b[0m: something failed';
    const output = compressor.compressSync(input, {});
    expect(output).not.toContain('\x1b[');
    expect(output).toContain('ERROR');
  });

  test('collapses repeated lines', async () => {
    const small = Array(50).fill('same line here').join('\n');
    expect(compressor.compressSync(small, {})).toBe(small);
    const input = Array(5000).fill('same line here').join('\n');
    const output = compressor.compressSync(input, {});
    expect(output).toContain('same line here');
    expect(output.length).toBeLessThan(input.length);
  });

  test('recognizes git status command', async () => {
    const gitOutput = `On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  modified:   src/App.tsx
  modified:   src/index.ts

Untracked files:
  .env.local
  dist/`;
    const output = await compressor.compress(gitOutput, { command: 'git status' });
    expect(output).toBeTruthy();
    expect(output.length).toBeLessThanOrEqual(gitOutput.length);
  });
});
