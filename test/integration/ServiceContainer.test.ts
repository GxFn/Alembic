import { ServiceContainer } from '../../lib/injection/ServiceContainer.js';
import { createTestContainer } from '../fixtures/factory.js';

describe('Host service wiring', () => {
  test('registers ordinary factories and lazily recreates cleared singletons', () => {
    const container = new ServiceContainer();
    container.register('myService', () => ({ name: 'test' }));
    expect(container.get('myService')).toEqual({ name: 'test' });
    const create = vi.fn(() => ({ count: 1 }));
    container.singleton('counter', create);
    expect(create).not.toHaveBeenCalled();
    const first = container.get('counter');
    expect(container.get('counter')).toBe(first);
    expect(create).toHaveBeenCalledOnce();
    container.singletons = {};
    container.singleton('counter', create);
    expect(container.get('counter')).not.toBe(first);
    expect(create).toHaveBeenCalledTimes(2);
  });

  test('binds the bootstrap services and resolves the host modules', async () => {
    const { bootstrap, components, container } = await createTestContainer();
    try {
      // 核对实际对象身份和入口方法，避免服务名称存在但未绑定实现。
      expect(container.get('database')).toBe(components.db);
      expect(container.get('auditLogger')).toBe(components.auditLogger);
      expect(container.get('gateway')).toBe(components.gateway);
      expect(container.get('eventBus').emit).toBeTypeOf('function');
      expect(container.get('knowledgeRepository')).toMatchObject({
        create: expect.any(Function),
        findById: expect.any(Function),
      });
      for (const name of ['knowledgeService', 'searchEngine'] as const) {
        const service = container.get(name);
        expect(service, name).toBeTruthy();
        expect(container.get(name), name).toBe(service);
      }
      expect(container.get('guardService').listRules).toBeTypeOf('function');
      expect(container.get('guardCheckEngine').checkCode).toBeTypeOf('function');
      const registry = container.get('toolRegistry');
      expect(registry.has('skill_search')).toBe(true);
      expect(registry.has('dashboard.scan_project')).toBe(true);
    } finally {
      await bootstrap.shutdown();
    }
  }, 30_000);
});
