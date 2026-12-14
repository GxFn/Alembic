import { Lifecycle } from '@alembic/core/knowledge';
import { createTestContainer } from '../fixtures/factory.js';
import { makeWireData } from '../fixtures/knowledge.js';

// 端到端只校验用户能观察到的跨服务结果。服务装配归 ServiceContainer，网关分派与审计归 GatewayChain。
describe('E2E: Full Pipeline', () => {
  let runtime: Awaited<ReturnType<typeof createTestContainer>>;
  beforeAll(async () => {
    runtime = await createTestContainer();
  }, 30_000);
  afterAll(async () => {
    await runtime?.bootstrap.shutdown();
  });

  test('a published recipe is searchable by id and disappears after deprecation', async () => {
    const knowledge = runtime.container.get('knowledgeService');
    const search = runtime.container.get('searchEngine');
    const actor = { userId: 'e2e-test' };
    const entry = await knowledge.create(
      makeWireData({ title: 'E2E URLSession 网络请求指南', trigger: 'e2e-urlsession' }),
      actor
    );
    // 宿主注册了 ConfidenceRouter。0.95 置信度的夹具先进入 staging，
    // 与关闭该路由的 CRUD 测试走不同的起点，之后都必须取得发布回执。
    expect(entry.lifecycle).toBe(Lifecycle.STAGING);
    const published = await knowledge.publish(entry.id, actor);
    expect(published).toMatchObject({ id: entry.id, lifecycle: Lifecycle.ACTIVE });
    await search.buildIndex();
    await search.ensureIndex();
    const keyword = await search.search('URLSession', { mode: 'keyword', limit: 5 });
    expect(keyword.items.map((item) => item.id)).toContain(entry.id);
    const result = await search.search('URLSession 网络请求', { limit: 10 });
    expect(result.items.map((item) => item.id)).toContain(entry.id);
    await knowledge.deprecate(entry.id, 'superseded', actor);
    await search.buildIndex();
    const after = await search.search('URLSession', { mode: 'keyword', limit: 5 });
    expect(after.items.map((item) => item.id)).not.toContain(entry.id);
  });

  test('the wired guard engine distinguishes main queue sync from async', () => {
    const engine = runtime.container.get('guardCheckEngine');
    const check = (mode: string) =>
      engine
        .checkCode(
          `- (void)update { dispatch_${mode}(dispatch_get_main_queue(), ^{ [self draw]; }); }`,
          'objc'
        )
        .map((match) => match.ruleId);
    expect(check('sync')).toContain('no-main-thread-sync');
    expect(check('async')).not.toContain('no-main-thread-sync');
  });

  test('switching the provider invalidates its consumers without replacing the workspace', () => {
    const { container } = runtime;
    const saved = container.get('database');
    container.singleton('testAiDep', () => ({ created: true }), { aiDependent: true });
    const before = container.get('testAiDep');
    expect(before).toEqual({ created: true });
    const provider = {
      name: 'test-provider',
      model: 'test-model',
      chat: vi.fn(),
      chatWithTools: vi.fn(),
      supportsEmbedding: () => true,
      embed: vi.fn(),
    };
    container.reloadAiProvider(provider);
    expect(container.singletons.aiProvider).toBe(provider);
    expect(container.singletons.testAiDep).toBeNull();
    expect(container.get('testAiDep')).not.toBe(before);
    expect(container.get('database')).toBe(saved);
    expect(provider.chat).not.toHaveBeenCalled();
  });

  test('the tool context carries its host, source and logger', () => {
    const { container } = runtime;
    const ctx = container.buildToolContext({ source: 'e2e-test' });
    expect(ctx.container).toBe(container);
    expect(ctx.source).toBe('e2e-test');
    expect(ctx.logger).toBeDefined();
  });

  test('the container keeps and clears the selected language', () => {
    for (const language of ['zh', 'en', null] as const) {
      runtime.container.setLang(language);
      expect(runtime.container.getLang()).toBe(language);
    }
  });
});
