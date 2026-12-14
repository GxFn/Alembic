import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

// 工作区的 file: 依赖经符号链接解析后位于 node_modules 之外。只让 Node 原生加载
// 已安装包入口所在的 dist 子树，本仓 lib 与 test 仍由 Vitest 转换、隔离和统计。
export const compiledDependencies = ['@alembic/core', '@alembic/agent'].map((name) => {
  const directory = fileURLToPath(new URL('.', import.meta.resolve(name))).replaceAll('\\', '/');
  const escaped = directory.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}`);
});

// vi.resetModules 不能清空原生 ESM 的单例缓存。此组继续使用 Vitest 的模块图。
const resetIntegration = ['test/integration/ShutdownCoordinator.test.ts'];
// 这些用例需要真实子进程、构建产物或多仓项目事实。test:system 与 test:host 互补。
// 默认运行与原 unit / integration 命令均包含各自范围内的所有用例。
const systemUnits = [
  'test/unit/StrictExternalSetupRecovery.test.ts',
  'test/unit/ProjectContextCertifiedAdapters.test.ts',
];
const systemIntegration = ['test/integration/StrictRecipePipelineFacade.integration.test.ts'];
export function testConfig(scope: 'all' | 'unit' | 'codex' = 'all') {
  const unit = scope !== 'all';
  const system = unit ? systemUnits : [...systemUnits, ...systemIntegration];
  const exclude = [...configDefaults.exclude, ...resetIntegration, ...system];
  if (scope === 'codex') {
    exclude.push('test/unit/SandboxNetworkProxy.test.ts');
  }

  return defineConfig({
    resolve: {
      conditions: ['alembic-dev'],
    },
    test: {
      projects: [
        // Vitest 4 的同组排序先看项目名。让 artifacts 先领走三个长任务，
        // 其余 worker 可以继续处理 host，避免用 groupOrder 建立串行屏障。
        {
          extends: true,
          test: {
            name: 'artifacts',
            include: system,
            server: { deps: { external: compiledDependencies } },
          },
        },
        {
          extends: true,
          test: {
            name: 'host',
            include: unit ? ['test/unit/**/*.test.ts'] : ['test/**/*.test.ts'],
            exclude,
            server: { deps: { external: compiledDependencies } },
          },
        },
        ...(unit
          ? []
          : [{ extends: true as const, test: { name: 'reset', include: resetIntegration } }]),
      ],
      globals: true,
      // 宿主恢复/构建测试还会启动子进程；限制外层并发，避免资源争抢被误判为业务超时。
      // 本地专项可用 --maxWorkers 覆盖；不改变测试范围或单例超时预算。
      maxWorkers: 4,
      testTimeout: unit ? 10_000 : 30_000,
      // 2026-07-06 沙箱配套：test/setup.ts 给每个 worker 绑定一次性 ALEMBIC_HOME，
      // 集成测试的 AppRuntime 初始化改为在空沙箱全量跑 migrations——check 全链
      // （unit+integration+coverage 并发）下 30s hook 预算贴线超时。90s 覆盖
      // 高并发场景；单跑 integration 实测远低于此。
      hookTimeout: unit ? 10_000 : 90_000,
      teardownTimeout: unit ? 5_000 : 10_000,
      setupFiles: ['test/setup.ts'],
      coverage: {
        include: ['lib/**/*.ts'],
        exclude: ['lib/**/index.ts', 'lib/Bootstrap.ts'],
        thresholds: {
          branches: 75,
          functions: 75,
          lines: 80,
          statements: 80,
        },
      },
    },
  });
}

export default testConfig();
