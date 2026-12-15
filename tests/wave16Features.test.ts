import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { AI_LITERACY_QUIZ } from '@/engine/game/aiLiteracyQuiz';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { STUDIO_DECOR_CATALOG } from '@/engine/game/bondsAndDecor';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { computePerfectionReport } from '@/engine/game/perfectionTracker';
import { ALL_COMPANIES } from '@/engine/game/worldData';

describe('Wave 16 (v18.0) Features: Stardew 100% Perfection Tracker', () => {
  it('starts near 0% for a brand new player and reaches exact 100% upon full completion across all 8 pillars', () => {
    const fresh = createInitialGameState('grad', true);
    const startRep = computePerfectionReport(fresh);
    expect(startRep.rows.length).toBe(8);
    expect(startRep.totalPct).toBeLessThan(5);

    const maxed = createInitialGameState('enterprise', true);
    maxed.completedAppTaskIds = ALL_COMPANIES.map((c) => c.appTask.id);
    maxed.completedLabs = {
      lab0: true,
      lab1: true,
      lab2: true,
      lab3: true,
      lab4: true,
      lab5: true,
    };
    ALL_COMPANIES.forEach((c) => {
      maxed.friendship[c.id] = 5;
    });
    maxed.unlockedMementos = ALL_COMPANIES.map((c) => c.id);
    maxed.answeredQuizIds = AI_LITERACY_QUIZ.map((q) => q.id);
    maxed.solvedArenaIds = ARENA_BATTLE_CASES.map((a) => a.id);
    maxed.ownedDecorIds = STUDIO_DECOR_CATALOG.map((d) => d.id);
    maxed.botEvolutionTier = 3;
    maxed.unlockedAchievementIds = ACHIEVEMENT_CATALOG.map((a) => a.id);

    const maxRep = computePerfectionReport(maxed);
    expect(maxRep.totalPct).toBe(100);
    expect(maxRep.tierTitle).toContain('100%');
  });
});
