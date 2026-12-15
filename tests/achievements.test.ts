import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { useGameStore } from '@/store/gameStore';

describe('Phase G & v30.0: 24 Steam-Style Pixel Achievements Engine', () => {
  it('defines 24 unique achievements symmetrically across all 4 gameplay pillars', () => {
    expect(ACHIEVEMENT_CATALOG.length).toBe(24);
    const ids = new Set(ACHIEVEMENT_CATALOG.map((a) => a.id));
    expect(ids.size).toBe(24);
    const cats = new Set(ACHIEVEMENT_CATALOG.map((a) => a.category));
    expect(cats.size).toBe(4);
  });

  it('auto-unlocks earned achievements idempotently and awards bonus compute credits', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '奖杯猎人社');
    store.getState().finishCutscene();

    expect(store.getState().syncAchievements()).toEqual([]);

    // Complete first task + adopt orange cat Turing + buy first GPU
    store.getState().completeAppTask('deepseek');
    store.getState().finishCutscene();
    store.getState().buyStudioDecor('orange_cat_turing');
    store.getState().buyGpuAtJensenShop('gpu-4090-1', 0);
    store.getState().finishCutscene();

    const creditsBefore = store.getState().computeCredits;
    const unlocked = store.getState().syncAchievements();
    expect(unlocked).toContain('ach-first-task');
    expect(unlocked).toContain('ach-cat-lover');
    expect(unlocked).toContain('ach-first-gpu');
    expect(store.getState().computeCredits).toBeGreaterThan(creditsBefore);

    // Calling syncAchievements again is strictly idempotent
    expect(store.getState().syncAchievements()).toEqual([]);
  });
});
