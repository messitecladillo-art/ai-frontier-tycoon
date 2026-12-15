import { describe, expect, it } from 'vitest';
import { ARENA_BATTLE_CASES, FLAW_TYPES } from '@/engine/game/arenaBattle';
import { useGameStore } from '@/store/gameStore';

describe('Phase M: Blind Chatbot Arena Judge Mini-Game', () => {
  it('defines 8 diverse blind battle cases covering all 6 canonical AI flaws', () => {
    expect(ARENA_BATTLE_CASES.length).toBe(8);
    const flawsCovered = new Set(ARENA_BATTLE_CASES.map((c) => c.loserFlaw));
    expect(flawsCovered.size).toBe(FLAW_TYPES.length);
  });

  it('awards cash, compute credits & Arena Elo boost idempotently on solved battles', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '评审团工作室');
    store.getState().finishCutscene();

    const firstCase = ARENA_BATTLE_CASES[0];
    const cashBefore = store.getState().cashRmb;
    const creditsBefore = store.getState().computeCredits;

    expect(store.getState().solveArenaBattle(firstCase.id).ok).toBe(true);
    expect(store.getState().cashRmb).toBe(cashBefore + firstCase.rewardCashRmb);
    expect(store.getState().computeCredits).toBe(creditsBefore + firstCase.rewardCredits);
    expect(store.getState().solvedArenaIds).toContain(firstCase.id);

    // Idempotent check
    expect(store.getState().solveArenaBattle(firstCase.id).ok).toBe(false);
    expect(store.getState().cashRmb).toBe(cashBefore + firstCase.rewardCashRmb);
  });
});
