import { describe, expect, it } from 'vitest';
import { AI_LITERACY_QUIZ, computeAiLiteracyRank } from '@/engine/game/aiLiteracyQuiz';
import { useGameStore } from '@/store/gameStore';

describe('Phase C: Mass-Adoption AI Literacy Quiz & 5-Tier Rank Engine', () => {
  it('provides 16 balanced myth-busting questions spanning all 4 literacy categories', () => {
    expect(AI_LITERACY_QUIZ.length).toBe(16);
    const categories = new Set(AI_LITERACY_QUIZ.map((q) => q.category));
    expect(categories.size).toBe(4);
    for (const q of AI_LITERACY_QUIZ) {
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.plainExplanation.length).toBeGreaterThan(20);
      expect(q.rewardCredits).toBe(35);
    }
  });

  it('rewards credits idempotently on solved quiz items and climbs from LV.1 to LV.5', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '科普先锋社');
    store.getState().finishCutscene();

    const initialRank = computeAiLiteracyRank(store.getState());
    expect(initialRank.level).toBe(1);

    const creditsBefore = store.getState().computeCredits;
    const first = store.getState().recordQuizAnswer(AI_LITERACY_QUIZ[0].id, 35);
    expect(first.firstTime).toBe(true);
    expect(store.getState().computeCredits).toBe(creditsBefore + 35);

    // Duplicate answer does not farm extra credits
    const dup = store.getState().recordQuizAnswer(AI_LITERACY_QUIZ[0].id, 35);
    expect(dup.firstTime).toBe(false);
    expect(store.getState().computeCredits).toBe(creditsBefore + 35);

    // Solve all 16 quiz questions + unlock codex + complete labs -> reaches LV.5 Architect
    for (const q of AI_LITERACY_QUIZ) {
      store.getState().recordQuizAnswer(q.id, q.rewardCredits);
    }
    const midRank = computeAiLiteracyRank(store.getState());
    expect(midRank.level).toBeGreaterThanOrEqual(2);

    store.setState({
      completedLabs: { lab0: true, lab1: true, lab2: true, lab3: true, lab4: true, lab5: true },
      unlockedCodexIds: Array.from({ length: 18 }, (_, i) => `c-${i}`),
      completedAppTaskIds: Array.from({ length: 12 }, (_, i) => `t-${i}`),
    });
    const maxRank = computeAiLiteracyRank(store.getState());
    expect(maxRank.level).toBe(5);
    expect(maxRank.score).toBe(100);
  });
});
