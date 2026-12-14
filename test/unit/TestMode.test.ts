import {
  getGenerateStageTerminalTools,
  resolveGenerateTerminalToolset,
} from '@alembic/core/host-agent-workflows';
import { applyTestDimensionFilter, getTestModeConfig, isTestMode } from '@alembic/core/shared';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const dimensions = [
  ['architecture', 1],
  ['coding-standards', 2],
  ['design-patterns', 2],
  ['error-resilience', 3],
  ['concurrency-async', 3],
] as const;
const all = dimensions.map(([id, tierHint]) => ({
  id,
  tierHint,
  label: id,
  guide: '',
  knowledgeTypes: ['best-practice'],
}));

beforeEach(() => {
  for (const name of [
    'ALEMBIC_TEST_MODE',
    'ALEMBIC_TEST_BOOTSTRAP_DIMS',
    'ALEMBIC_TEST_RESCAN_DIMS',
    'ALEMBIC_TERMINAL_TOOLSET',
  ]) {
    vi.stubEnv(name, undefined);
  }
});
afterEach(() => vi.unstubAllEnvs());

describe('test-mode selection', () => {
  test('enables filtering only on the two documented opt-ins', () => {
    expect(isTestMode()).toBe(false);
    expect(getTestModeConfig()).toMatchObject({
      enabled: false,
      bootstrapDims: [],
      rescanDims: [],
    });
    vi.stubEnv('ALEMBIC_TEST_BOOTSTRAP_DIMS', 'architecture');
    for (const value of [undefined, 'yes', '1', 'true'] as const) {
      vi.stubEnv('ALEMBIC_TEST_MODE', value);
      const enabled = value === '1' || value === 'true';
      expect(isTestMode(), String(value)).toBe(enabled);
      expect(applyTestDimensionFilter(all, 'bootstrap'), String(value)).toEqual(
        enabled ? all.slice(0, 1) : all
      );
    }
  });
  test('keeps tiers and order when both phases have separate filters', () => {
    vi.stubEnv('ALEMBIC_TEST_MODE', '1');
    vi.stubEnv('ALEMBIC_TEST_BOOTSTRAP_DIMS', 'architecture,coding-standards');
    vi.stubEnv('ALEMBIC_TEST_RESCAN_DIMS', 'design-patterns, error-resilience');
    expect(getTestModeConfig()).toMatchObject({
      enabled: true,
      bootstrapDims: ['architecture', 'coding-standards'],
      rescanDims: ['design-patterns', 'error-resilience'],
    });
    expect(applyTestDimensionFilter(all, 'bootstrap')).toEqual(all.slice(0, 2));
    expect(applyTestDimensionFilter(all, 'rescan')).toEqual(all.slice(2, 4));
  });
  test('distinguishes an empty selection from an unknown ID without affecting rescan', () => {
    vi.stubEnv('ALEMBIC_TEST_MODE', '1');
    expect(applyTestDimensionFilter(all, 'bootstrap')).toEqual(all);
    vi.stubEnv('ALEMBIC_TEST_BOOTSTRAP_DIMS', '');
    expect(getTestModeConfig().bootstrapDims).toEqual([]);
    expect(applyTestDimensionFilter(all, 'bootstrap')).toEqual(all);
    vi.stubEnv('ALEMBIC_TEST_BOOTSTRAP_DIMS', 'nonexistent-dim');
    expect(applyTestDimensionFilter(all, 'bootstrap')).toEqual([]);
    expect(applyTestDimensionFilter(all, 'rescan')).toEqual(all);
  });
});

// 贯通配置读取与阶段工具分配，避免用假 getTestModeConfig 重述预期值。
describe('terminal configuration through workflow selection', () => {
  test.each([
    undefined,
    'baseline',
    'terminal-run',
    'terminal-shell',
    'terminal-pty',
  ])('applies %s to each stage', (value) => {
    vi.stubEnv('ALEMBIC_TERMINAL_TOOLSET', value);
    const enabled = value !== 'baseline';
    const toolset = enabled ? 'terminal-run' : 'baseline';
    expect(getTestModeConfig().terminal).toEqual({ enabled, toolset });
    const config = resolveGenerateTerminalToolset();
    expect(config).toEqual({ enabled, toolset, modes: enabled ? ['run'] : [] });
    expect(getGenerateStageTerminalTools('analyze', config)).toEqual(enabled ? ['terminal'] : []);
    expect(getGenerateStageTerminalTools('produce', config)).toEqual([]);
    expect(getGenerateStageTerminalTools('evolve', config)).toEqual(enabled ? ['terminal'] : []);
  });
});
