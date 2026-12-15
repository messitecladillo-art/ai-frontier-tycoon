import { describe, expect, it } from 'vitest';
import { getPendingMoralDilemma, MORAL_DILEMMA_EVENTS } from '@/engine/game/dilemmaEvents';
import { getGameSeason } from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';

describe('Phase J: 4-Season Weather Cycle & 6 Branching AI Moral Dilemmas', () => {
  it('cycles smoothly across Spring, Summer, Autumn & Winter across 12-week years', () => {
    expect(getGameSeason(1).id).toBe('spring');
    expect(getGameSeason(3).id).toBe('spring');
    expect(getGameSeason(4).id).toBe('summer');
    expect(getGameSeason(7).id).toBe('autumn');
    expect(getGameSeason(10).id).toBe('winter');
    expect(getGameSeason(12).id).toBe('winter');
    // Endless Sandbox Year 2 repeats Spring cleanly
    expect(getGameSeason(13).id).toBe('spring');
  });

  it('triggers Week 2 Moral Dilemma, applies real branching cash/reputation/heart deltas idempotently', () => {
    expect(MORAL_DILEMMA_EVENTS.length).toBe(6);
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '初心实验室');
    store.getState().finishCutscene();

    expect(getPendingMoralDilemma(store.getState())).toBeNull();

    // Advance to Week 2 -> Week 2 Scam Course Dilemma activates
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    const dil = getPendingMoralDilemma(store.getState());
    expect(dil?.id).toBe('dil-w2-scam-course');

    const repBefore = store.getState().reputation;
    const creditsBefore = store.getState().computeCredits;
    const res = store.getState().resolveMoralDilemma('dil-w2-scam-course', 'refuse-debunk');
    expect(res.ok).toBe(true);
    expect(store.getState().reputation).toBe(Math.min(100, repBefore + 10));
    expect(store.getState().computeCredits).toBe(creditsBefore + 180);
    expect(store.getState().friendship.anthropic).toBe(1);
    expect(store.getState().friendship.deepseek).toBe(1);

    // No longer pending and idempotent
    expect(getPendingMoralDilemma(store.getState())).toBeNull();
    expect(store.getState().resolveMoralDilemma('dil-w2-scam-course', 'take-cash').ok).toBe(false);
  });
});
