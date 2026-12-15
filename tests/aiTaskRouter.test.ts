import { describe, expect, it } from 'vitest';
import {
  evaluateTaskRouterChoice,
  ROUTER_GUARDRAIL_OPTIONS,
  ROUTER_MODEL_OPTIONS,
  TASK_ROUTER_SCENARIOS,
} from '@/engine/game/aiTaskRouterGame';

describe('v46.0 Real-Life AI Task Router Architecture Simulator', () => {
  it('defines 8 real-life everyday & workplace AI routing scenarios with valid best picks', () => {
    expect(TASK_ROUTER_SCENARIOS.length).toBe(8);
    const modelIds = new Set(ROUTER_MODEL_OPTIONS.map((m) => m.id));
    const guardIds = new Set(ROUTER_GUARDRAIL_OPTIONS.map((g) => g.id));

    for (const sc of TASK_ROUTER_SCENARIOS) {
      expect(sc.bestModels.length).toBeGreaterThan(0);
      expect(sc.bestGuardrails.length).toBeGreaterThan(0);
      for (const m of sc.bestModels) expect(modelIds.has(m)).toBe(true);
      for (const g of sc.bestGuardrails) expect(guardIds.has(g)).toBe(true);

      const sGrade = evaluateTaskRouterChoice(sc, sc.bestModels[0], sc.bestGuardrails[0]);
      expect(sGrade.grade).toBe('S');
      expect(sGrade.passed).toBe(true);
      expect(sGrade.score).toBeGreaterThanOrEqual(90);
    }
  });

  it('catches fatal privacy and hardware traps with clear C-grade architectural warnings', () => {
    const secretContracts = TASK_ROUTER_SCENARIOS.find((s) => s.id === 'rt-secret-contracts')!;
    const leakRes = evaluateTaskRouterChoice(
      secretContracts,
      'flagship_reasoner',
      'rag_grounding'
    );
    expect(leakRes.grade).toBe('C');
    expect(leakRes.passed).toBe(false);
    expect(leakRes.detail).toContain('数据泄密');

    const laptop8gb = TASK_ROUTER_SCENARIOS.find((s) => s.id === 'rt-8gb-laptop-coder')!;
    const offlineFail = evaluateTaskRouterChoice(laptop8gb, 'flagship_reasoner', 'int4_quant');
    expect(offlineFail.passed).toBe(false);
    expect(offlineFail.detail).toContain('断网');
  });
});
