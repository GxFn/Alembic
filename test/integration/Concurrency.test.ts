import { cpuLimit, createLimit, ioLimit } from '@alembic/core/shared';

describe('Concurrency limits', () => {
  test('accepts positive integer capacities and rejects invalid ones', async () => {
    for (const capacity of [1, 1000]) {
      expect(await createLimit(capacity)(() => 42)).toBe(42);
    }
    for (const invalid of [0, -1, NaN, Infinity, -Infinity, 0.5]) {
      expect(() => createLimit(invalid), String(invalid)).toThrow(RangeError);
    }
  });

  test.each([
    ['IO', ioLimit, 30, 20],
    ['CPU', cpuLimit, 10, 4],
    ['bounded', createLimit(2), 6, 2],
    ['below capacity', createLimit(10), 3, 3],
  ] as const)('%s starts only the available work and drains its queue', async (_, limit, count, capacity) => {
    // 同时挂起第一批，等当前队列清空再放行。用真实在途数验证限流，不依赖毫秒级调度。
    let release!: () => void;
    const batch = new Promise<void>((resolve) => {
      release = resolve;
    });
    let running = 0;
    let peak = 0;
    const tasks = Array.from({ length: count }, (_, i) =>
      limit(async () => {
        running++;
        peak = Math.max(running, peak);
        await batch;
        running--;
        return i;
      })
    );
    await new Promise<void>((resolve) => setImmediate(resolve));
    const firstWave = running;
    release();
    const results = await Promise.all(tasks);
    expect(firstWave).toBe(capacity);
    expect(peak).toBe(capacity);
    expect(running).toBe(0);
    expect(results).toEqual(Array.from({ length: count }, (_, i) => i));
    expect(await limit(() => 'done')).toBe('done');
  });
  test('frees a slot after rejection and preserves the caller order of results', async () => {
    const limit = createLimit(2);
    let release!: () => void;
    const first = limit(
      () =>
        new Promise<string>((resolve) => {
          release = () => resolve('a');
        })
    );
    const rejected = limit(async () => {
      throw new Error('task failed');
    });
    const last = limit(() => {
      release();
      return 'c';
    });
    await expect(rejected).rejects.toThrow('task failed');
    expect(await Promise.all([first, last])).toEqual(['a', 'c']);
  });
});
