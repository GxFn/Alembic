// 独立模块实例保证失败、正常退出和重入不会共享钩子。注册和观察属于同一次关停。
describe('Integration: ShutdownCoordinator', () => {
  // 由于 ShutdownCoordinator class 未直接导出，我们需要每个测试一个新 module
  // 使用动态 import 搭配 vi.resetModules 来获取独立实例

  let shutdown: typeof import('@alembic/core/shared').shutdown;
  let exitSpy: ReturnType<typeof vi.spyOn>;
  let stderrSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    vi.resetModules();
    const mod = await import('@alembic/core/shared');
    shutdown = mod.shutdown;

    // Mock process.exit to prevent test runner from exiting
    exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as never);
    stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    exitSpy.mockRestore();
    stderrSpy.mockRestore();
    vi.restoreAllMocks();
  });

  test('starts empty, runs async and synchronous hooks in reverse order, then exits successfully', async () => {
    expect(shutdown.hookCount).toBe(0);
    expect(shutdown.isShuttingDown).toBe(false);
    const order: string[] = [];
    const observed: boolean[] = [];
    shutdown.register(() => {
      order.push('anonymous');
    });
    expect(shutdown.hookCount).toBe(1);
    shutdown.register(async () => {
      await Promise.resolve();
      observed.push(shutdown.isShuttingDown);
      order.push('second');
    }, 'second');
    shutdown.register(() => {
      order.push('third');
    }, 'third');
    expect(shutdown.hookCount).toBe(3);
    await shutdown.execute('SIGTERM');
    expect(order).toEqual(['third', 'second', 'anonymous']);
    expect(observed).toEqual([true]);
    expect(shutdown.isShuttingDown).toBe(true);
    expect(exitSpy).toHaveBeenCalledExactlyOnceWith(0);
    const output = stderrSpy.mock.calls.map((call: unknown[]) => String(call[0])).join('');
    expect(output).toContain('SIGTERM');
    expect(output).toContain('second');
  });
  test.each([
    'sync',
    'async',
  ])('keeps remaining hooks after a %s failure and exits with 1', async (mode) => {
    const survivor = vi.fn();
    shutdown.register(survivor, 'survivor');
    const fail = () => {
      throw new Error('boom');
    };
    shutdown.register(mode === 'sync' ? fail : async () => fail(), 'crasher');
    await shutdown.execute('TEST');
    expect(survivor).toHaveBeenCalledOnce();
    expect(exitSpy).toHaveBeenCalledExactlyOnceWith(1);
  });
  describe('re-entrancy guard', () => {
    test('should only execute once on multiple calls', async () => {
      let count = 0;
      shutdown.register(() => {
        count++;
      }, 'counter');

      // Call execute twice concurrently
      await Promise.all([shutdown.execute('SIGTERM'), shutdown.execute('SIGINT')]);

      expect(count).toBe(1);
    });
  });

  test('accepts a short timeout without registering a hook', async () => {
    shutdown.setTimeout(5000);
    expect(shutdown.hookCount).toBe(0);
    shutdown.setTimeout(100);
    shutdown.register(() => {}, 'quick');
    await shutdown.execute('TEST');
    expect(exitSpy).toHaveBeenCalledWith(0);
  });
  test('installs the two process signal handlers', () => {
    // 只清理由本次 install 新增的监听器，不改运行器自己的信号处理。
    const onSpy = vi.spyOn(process, 'on');
    shutdown.install();
    const signals = onSpy.mock.calls.filter(([event]) => event === 'SIGTERM' || event === 'SIGINT');
    for (const [name, listener] of signals) {
      process.removeListener(name, listener);
    }
    expect(signals.map(([name]) => name).sort()).toEqual(['SIGINT', 'SIGTERM']);
  });
});
