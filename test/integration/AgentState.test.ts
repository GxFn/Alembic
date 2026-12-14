import { AgentPhase, AgentState } from '@alembic/agent/runtime';

describe('Integration: AgentState', () => {
  test('advertises valid events and records the complete phase history', () => {
    const state = new AgentState();
    expect(state.phase).toBe(AgentPhase.IDLE);
    expect(state.isTerminal).toBe(false);
    expect(state.availableEvents()).toEqual(expect.arrayContaining(['start', 'abort', 'error']));
    for (const [event, target] of [
      ['start', AgentPhase.PLANNING],
      ['plan_ready', AgentPhase.EXECUTING],
      ['step_done', AgentPhase.REFLECTING],
      ['finish', AgentPhase.COMPLETED],
    ] as const) {
      expect(state.send(event), event).toBe(true);
      expect(state.phase, event).toBe(target);
      if (target === AgentPhase.EXECUTING) {
        expect(state.availableEvents()).toEqual(
          expect.arrayContaining(['step_done', 'finish', 'need_input', 'handoff', 'abort'])
        );
        expect(state.isTerminal).toBe(false);
      }
    }
    expect(state.isTerminal).toBe(true);
    expect(state.history.map((item) => item.phase)).toEqual([
      AgentPhase.IDLE,
      AgentPhase.PLANNING,
      AgentPhase.EXECUTING,
      AgentPhase.REFLECTING,
      AgentPhase.COMPLETED,
    ]);
  });
  test('rejects unknown and out-of-order events without advancing', () => {
    const state = new AgentState();
    for (const event of ['fly_to_moon', 'plan_ready']) {
      expect(state.send(event), event).toBe(false);
      expect(state.phase).toBe(AgentPhase.IDLE);
    }
  });
  test('emits one transition and one planning event with the updated payload', () => {
    const state = new AgentState({ initialData: { count: 0 } });
    const transitions = vi.fn(),
      enter = vi.fn();
    state.on('transition', transitions);
    state.on(`phase:${AgentPhase.PLANNING}`, enter);
    state.send('start', { count: 1, task: 'analyze' });
    expect(state.data).toMatchObject({ count: 1, task: 'analyze' });
    expect(enter).toHaveBeenCalledOnce();
    expect(transitions).toHaveBeenCalledOnce();
    expect(transitions.mock.calls[0][0]).toMatchObject({
      from: AgentPhase.IDLE,
      to: AgentPhase.PLANNING,
      event: 'start',
    });
  });
  test('emits only the patch while retaining untouched data', () => {
    const state = new AgentState({ initialData: { x: 1, y: 2 } });
    const update = vi.fn();
    state.on('update', update);
    state.update({ y: 3, z: 4 });
    expect(state.data).toEqual({ x: 1, y: 3, z: 4 });
    expect(update).toHaveBeenCalledOnce();
    expect(update.mock.calls[0][0]).toMatchObject({
      phase: AgentPhase.IDLE,
      patch: { y: 3, z: 4 },
    });
  });
  test('restores an executing session from its wire snapshot', () => {
    const state = new AgentState({ initialData: { counter: 5, task: 'test' } });
    state.send('start');
    expect(state.toJSON()).toMatchObject({
      phase: AgentPhase.PLANNING,
      data: { task: 'test' },
      history: expect.any(Array),
    });
    state.send('plan_ready', { counter: 6 });
    const restored = AgentState.fromJSON(state.toJSON());
    expect(restored.phase).toBe(AgentPhase.EXECUTING);
    expect(restored.data.counter).toBe(6);
  });
  test('keeps history empty when disabled', () => {
    const state = new AgentState({ keepHistory: false });
    state.send('start');
    state.send('plan_ready');
    expect(state.history).toHaveLength(0);
  });
  describe('Resume and direct completion', () => {
    test('should allow executing → completed directly', () => {
      const state = new AgentState({ initialPhase: AgentPhase.EXECUTING });
      expect(state.send('finish')).toBe(true);
      expect(state.phase).toBe(AgentPhase.COMPLETED);
    });

    test('should allow reflecting → executing via continue', () => {
      const state = new AgentState({ initialPhase: AgentPhase.REFLECTING });
      expect(state.send('continue')).toBe(true);
      expect(state.phase).toBe(AgentPhase.EXECUTING);
    });

    test('should handle waiting_input flow', () => {
      const state = new AgentState({ initialPhase: AgentPhase.EXECUTING });
      expect(state.send('need_input')).toBe(true);
      expect(state.phase).toBe(AgentPhase.WAITING_INPUT);

      expect(state.send('input_received')).toBe(true);
      expect(state.phase).toBe(AgentPhase.EXECUTING);
    });

    test('should handle handoff flow', () => {
      const state = new AgentState({ initialPhase: AgentPhase.EXECUTING });
      expect(state.send('handoff')).toBe(true);
      expect(state.phase).toBe(AgentPhase.HANDOFF);

      expect(state.send('handoff_done')).toBe(true);
      expect(state.phase).toBe(AgentPhase.EXECUTING);
    });
  });

  describe('Wildcard transitions', () => {
    test('should abort from any state', () => {
      for (const phase of [
        AgentPhase.IDLE,
        AgentPhase.PLANNING,
        AgentPhase.EXECUTING,
        AgentPhase.REFLECTING,
      ]) {
        const state = new AgentState({ initialPhase: phase });
        expect(state.send('abort')).toBe(true);
        expect(state.phase).toBe(AgentPhase.ABORTED);
        expect(state.isTerminal).toBe(true);
      }
    });

    test('should error from any state', () => {
      for (const phase of [AgentPhase.IDLE, AgentPhase.PLANNING, AgentPhase.EXECUTING]) {
        const state = new AgentState({ initialPhase: phase });
        expect(state.send('error', { reason: 'test' })).toBe(true);
        expect(state.phase).toBe(AgentPhase.FAILED);
        expect(state.isTerminal).toBe(true);
        expect(state.data.reason).toBe('test');
      }
    });
  });

  describe('Custom transitions with guards', () => {
    test('should block transition when guard returns false', () => {
      const state = new AgentState({
        transitions: [
          {
            from: AgentPhase.PLANNING,
            to: AgentPhase.EXECUTING,
            event: 'conditional_start',
            guard: (data) => (data.ready as boolean) === true,
          },
        ],
        initialPhase: AgentPhase.PLANNING,
        initialData: { ready: false },
      });

      expect(state.send('conditional_start')).toBe(false);
      expect(state.phase).toBe(AgentPhase.PLANNING);

      state.update({ ready: true });
      expect(state.send('conditional_start')).toBe(true);
      expect(state.phase).toBe(AgentPhase.EXECUTING);
    });

    test('should execute action on transition', () => {
      let actionData: unknown = null;
      const state = new AgentState({
        transitions: [
          {
            from: AgentPhase.EXECUTING,
            to: AgentPhase.REFLECTING,
            event: 'step_with_action',
            action: (data, payload) => {
              actionData = { ...data, ...payload };
            },
          },
        ],
        initialPhase: AgentPhase.EXECUTING,
      });

      state.send('step_with_action', { result: 'ok' });
      expect(state.phase).toBe(AgentPhase.REFLECTING);
      expect(actionData).toMatchObject({ result: 'ok' });
    });
  });

  describe('AgentPhase constants', () => {
    test('keeps the persisted phase names frozen', () => {
      expect(Object.isFrozen(AgentPhase)).toBe(true);

      expect(AgentPhase.IDLE).toBe('idle');
      expect(AgentPhase.PLANNING).toBe('planning');
      expect(AgentPhase.EXECUTING).toBe('executing');
      expect(AgentPhase.REFLECTING).toBe('reflecting');
      expect(AgentPhase.WAITING_INPUT).toBe('waiting_input');
      expect(AgentPhase.HANDOFF).toBe('handoff');
      expect(AgentPhase.COMPLETED).toBe('completed');
      expect(AgentPhase.FAILED).toBe('failed');
      expect(AgentPhase.ABORTED).toBe('aborted');
    });
  });
});
