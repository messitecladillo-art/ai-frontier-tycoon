import { describe, expect, it } from 'vitest';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { getPendingMoralDilemma, MORAL_DILEMMA_EVENTS } from '@/engine/game/dilemmaEvents';
import { createInitialGameState } from '@/engine/game/economyEngine';

describe('Wave 32 (v34.0): 8 Blind Arena Battles & 8 Branching AI Moral Dilemmas (incl. Endless Year 2)', () => {
  it('includes RAG citation and PII contract redaction blind arena cases with valid winners & rewards', () => {
    expect(ARENA_BATTLE_CASES.length).toBe(8);
    const ids = new Set(ARENA_BATTLE_CASES.map((c) => c.id));
    expect(ids.size).toBe(8);
    expect(ids.has('arena-rag-citation')).toBe(true);
    expect(ids.has('arena-privacy-contract')).toBe(true);

    for (const c of ARENA_BATTLE_CASES) {
      expect(['A', 'B']).toContain(c.winner);
      expect(c.rewardCashRmb).toBeGreaterThanOrEqual(800);
      expect(c.rewardCredits).toBeGreaterThanOrEqual(60);
    }
  });

  it('triggers Week 5 Voice Cloning Ethics and Week 14 Endless Year 2 Green Compute Pool dilemmas cleanly', () => {
    expect(MORAL_DILEMMA_EVENTS.length).toBe(8);
    const gs = createInitialGameState('grad', true);
    gs.resolvedDilemmaIds = ['dil-w2-scam-course', 'dil-w4-pirated-data'];
    gs.week = 5;
    expect(getPendingMoralDilemma(gs)?.id).toBe('dil-w5-voice-clone-ad');

    gs.resolvedDilemmaIds = MORAL_DILEMMA_EVENTS.filter((d) => d.triggerWeek <= 12).map((d) => d.id);
    gs.week = 14;
    expect(getPendingMoralDilemma(gs)?.id).toBe('dil-w14-green-edu-pool');
  });
});
