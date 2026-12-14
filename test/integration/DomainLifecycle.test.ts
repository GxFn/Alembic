import {
  CANDIDATE_STATES,
  CONSUMABLE_STATES,
  ConfidenceRouter,
  DEGRADED_STATES,
  inferKind,
  isCandidate,
  isConsumable,
  isDegraded,
  isValidLifecycle,
  isValidTransition,
  KnowledgeEntry,
  Lifecycle,
  normalizeLifecycle,
} from '@alembic/core/knowledge';

// 宿主同时消费状态字符串、分组和迁移判据。按起始状态列出允许的目标，其余一律不允许。
const transitions = {
  pending: ['staging', 'active', 'deprecated'],
  staging: ['pending', 'active'],
  active: ['evolving', 'decaying', 'deprecated'],
  evolving: ['staging', 'active', 'decaying'],
  decaying: ['active', 'deprecated'],
  deprecated: ['pending'],
} satisfies Record<(typeof Lifecycle)[keyof typeof Lifecycle], string[]>;

describe('Knowledge lifecycle and governance', () => {
  test('classifies all six persisted states consistently', () => {
    const states = Object.keys(transitions);
    expect(Object.values(Lifecycle).sort()).toEqual([...states].sort());
    for (const [group, predicate, expected] of [
      [CANDIDATE_STATES, isCandidate, ['pending', 'staging']],
      [CONSUMABLE_STATES, isConsumable, ['staging', 'active', 'evolving']],
      [DEGRADED_STATES, isDegraded, ['decaying']],
    ] as const) {
      expect([...group].sort()).toEqual([...expected].sort());
      expect(states.filter((state) => predicate(state)).sort()).toEqual([...expected].sort());
    }
    for (const state of states) {
      expect(isValidLifecycle(state), state).toBe(true);
      expect(normalizeLifecycle(state), state).toBe(state);
    }
  });
  test.each(
    Object.entries(transitions)
  )('permits the exact transition set from %s', (from, allowed) => {
    expect(
      Object.keys(transitions)
        .filter((to) => isValidTransition(from, to))
        .sort()
    ).toEqual([...allowed].sort());
  });
  test('rejects unknown input and normalizes it to pending', () => {
    for (const value of ['invalid', '', 'draft', 'archived']) {
      expect(isValidLifecycle(value), value).toBe(false);
      expect(normalizeLifecycle(value), value).toBe(Lifecycle.PENDING);
    }
    expect(new KnowledgeEntry({ lifecycle: 'bogus' }).lifecycle).toBe(Lifecycle.PENDING);
  });
  describe('ConfidenceRouter → staging flow', () => {
    it('RouteResult interface includes targetState and gracePeriod', async () => {
      const router = new ConfidenceRouter();
      // Create a minimal mock that satisfies ConfidenceRouter's usage
      const entry = {
        title: 'Use BD prefix for all custom classes',
        doClause: 'Always use BD prefix',
        source: 'manual-source',
        reasoning: { confidence: 0.92, isValid: () => true },
        content: {
          hasContent: () => true,
          markdown:
            'Use BD prefix for all custom classes in Objective-C projects to maintain consistency',
          pattern: null,
          rationale: null,
          steps: [],
        },
        isValid: () => true,
        description: 'Test description',
        coreCode: 'code',
      };

      const result = await router.route(entry as never);
      expect(result.action).toBe('auto_approve');
      expect(result.targetState).toBe('staging');
      expect(result.gracePeriod).toBeDefined();
      expect(result.gracePeriod).toBeGreaterThan(0);
    });
  });
});

describe('KnowledgeEntry', () => {
  test('initializes a complete pending entry including its value objects', () => {
    const entry = new KnowledgeEntry();
    expect(entry).toMatchObject({
      title: '',
      lifecycle: Lifecycle.PENDING,
      knowledgeType: 'code-pattern',
      kind: 'pattern',
      complexity: 'intermediate',
      tags: [],
    });
    expect(entry.id).toBeDefined();
    for (const key of ['content', 'relations', 'constraints', 'quality', 'stats'] as const) {
      expect(entry[key], key).toBeDefined();
    }
    expect(entry.createdAt).toBeGreaterThan(0);
    expect(entry.updatedAt).toBeGreaterThanOrEqual(entry.createdAt);
    expect(isValidTransition(entry.lifecycle, Lifecycle.ACTIVE)).toBe(true);
  });
  test('retains the recorded lifecycle transition', () => {
    const event = { from: 'pending', to: 'active', at: Date.now() - 1000 };
    expect(new KnowledgeEntry({ lifecycleHistory: [event] }).lifecycleHistory).toEqual([event]);
  });
  test.each([
    ['rule', ['code-standard', 'code-style', 'best-practice', 'boundary-constraint']],
    ['pattern', ['code-pattern', 'architecture', 'solution', 'anti-pattern', 'unknown-type']],
    [
      'fact',
      [
        'code-relation',
        'inheritance',
        'call-chain',
        'data-flow',
        'module-dependency',
        'dev-document',
      ],
    ],
  ] as const)('infers %s for every supported wire type in this group', (kind, types) => {
    for (const knowledgeType of types) {
      expect(inferKind(knowledgeType), knowledgeType).toBe(kind);
      expect(new KnowledgeEntry({ knowledgeType }).kind, knowledgeType).toBe(kind);
    }
  });
  test('should create with provided values', () => {
    const entry = new KnowledgeEntry({
      id: 'test-id-1',
      title: 'My Pattern',
      description: 'A useful pattern',
      lifecycle: 'active',
      language: 'typescript',
      category: 'architecture',
      knowledgeType: 'best-practice',
      tags: ['ts', 'architecture'],
      trigger: 'when building services',
    });

    expect(entry.id).toBe('test-id-1');
    expect(entry.title).toBe('My Pattern');
    expect(entry.lifecycle).toBe('active');
    expect(entry.language).toBe('typescript');
    expect(entry.kind).toBe('rule'); // best-practice → rule
    expect(entry.tags).toEqual(['ts', 'architecture']);
  });

  test('should support source tracking', () => {
    const entry = new KnowledgeEntry({
      source: 'agent-scan',
      sourceFile: 'src/auth.ts',
      createdBy: 'insight-agent',
    });
    expect(entry.source).toBe('agent-scan');
    expect(entry.sourceFile).toBe('src/auth.ts');
    expect(entry.createdBy).toBe('insight-agent');
  });
});
