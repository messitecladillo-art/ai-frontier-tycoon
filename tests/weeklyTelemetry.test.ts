import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { AI_JARGON_DECODER, buildNextWeekStrategicAdvice } from '@/engine/game/weeklyTelemetry';
import type { WeeklyFinancialReport } from '@/engine/game/types';

describe('v44.0 Weekly Strategic Advisor & Plain-Chinese AI Jargon Decoder', () => {
  it('prioritizes critical OOM & hallucination stop-loss advice before exploration tips', () => {
    const gs = createInitialGameState('grad', true);
    gs.stack.isOom = true;
    const report: WeeklyFinancialReport = {
      week: 2,
      revenueRmb: 4000,
      apiOrComputeCostRmb: 1200,
      creditsSavedRmb: 0,
      totalMillionTokens: 22,
      fixedOpsCostRmb: 900,
      hallucinationPenaltyRmb: 850,
      oomPenaltyRmb: 1200,
      eventBonusRmb: 0,
      netProfitRmb: -150,
      cashAfterRmb: 3350,
      effectiveHallucinationPct: 18,
      events: [],
    };
    const tips = buildNextWeekStrategicAdvice(gs, report);
    expect(tips.length).toBe(2);
    expect(tips[0].id).toBe('fix-oom');
    expect(tips[0].targetLab).toBe('lab3');
    expect(tips[1].id).toBe('fix-hallucination');
  });

  it('recommends buying a local GPU when cloud API bills cross break-even with healthy cash', () => {
    const gs = createInitialGameState('enterprise', true);
    gs.cashRmb = 35_000;
    gs.stack.poisonLeakCount = 0;
    gs.completedLabs.lab2 = true;
    const report: WeeklyFinancialReport = {
      week: 4,
      revenueRmb: 9000,
      apiOrComputeCostRmb: 2400,
      creditsSavedRmb: 0,
      totalMillionTokens: 48,
      fixedOpsCostRmb: 1200,
      hallucinationPenaltyRmb: 0,
      oomPenaltyRmb: 0,
      eventBonusRmb: 0,
      netProfitRmb: 5400,
      cashAfterRmb: 35_000,
      effectiveHallucinationPct: 2,
      events: [],
    };
    const tips = buildNextWeekStrategicAdvice(gs, report);
    expect(tips.some((t) => t.id === 'buy-local-gpu' && t.targetScene === 'nvidia')).toBe(true);
  });

  it('defines 12 plain-Chinese AI jargon cards covering all 6 CS336 labs', () => {
    expect(AI_JARGON_DECODER.length).toBe(12);
    const coveredLabs = new Set(AI_JARGON_DECODER.map((c) => c.labId));
    expect(coveredLabs.size).toBe(6);
    for (const card of AI_JARGON_DECODER) {
      expect(card.plainCn.length).toBeGreaterThan(6);
      expect(card.analogy.length).toBeGreaterThan(12);
    }
  });
});
