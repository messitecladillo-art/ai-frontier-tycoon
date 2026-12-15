import { describe, expect, it } from 'vitest';
import { AI_LITERACY_QUIZ, computeAiLiteracyRank } from '@/engine/game/aiLiteracyQuiz';
import {
  GIANT_MODEL_PROFILES,
  rankModelsForUseCase,
  REAL_WORLD_USE_CASES,
} from '@/engine/game/modelRadar';
import { REAL_LIFE_PROMPT_LIBRARY } from '@/engine/game/promptLibrary';
import { RAW_CORPUS_DOCUMENTS, retrieveMiniRagTopK, runDataPipeline } from '@/engine/ai/dataPipeline';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { useGameStore } from '@/store/gameStore';

describe('Phase C: Mass-Adoption AI Literacy Quiz & 5-Tier Rank Engine', () => {
  it('provides 20 balanced myth-busting & anti-scam questions spanning all 4 literacy categories', () => {
    expect(AI_LITERACY_QUIZ.length).toBe(20);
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

  it('ranks all 14 real-world AI giants accurately across all 6 everyday use cases', () => {
    expect(REAL_WORLD_USE_CASES.length).toBe(6);
    for (const c of ALL_COMPANIES) {
      expect(GIANT_MODEL_PROFILES[c.id]).toBeDefined();
    }

    // Open-weight private local deployment must elevate open-weight champions into top 3
    const localTop = rankModelsForUseCase('private_local');
    expect(localTop.length).toBe(14);
    expect(localTop.slice(0, 3).every((r) => r.profile.openWeight)).toBe(true);

    // Long docs must place DeepMind/Kimi near the very top
    const longDocsTop3 = rankModelsForUseCase('long_docs')
      .slice(0, 3)
      .map((r) => r.companyId);
    expect(longDocsTop3.some((id) => id === 'deepmind' || id === 'kimi')).toBe(true);

    // Multimedia voice/video must place DeepMind/MiniMax/StepFun/OpenAI at top
    const mediaTop3 = rankModelsForUseCase('multimedia_voice')
      .slice(0, 3)
      .map((r) => r.companyId);
    expect(mediaTop3.some((id) => id === 'minimax' || id === 'deepmind' || id === 'stepfun')).toBe(
      true
    );
  });

  it('ships 12 copy-ready real-life prompt templates & real cosine-similarity Mini-RAG retrieval', () => {
    expect(REAL_LIFE_PROMPT_LIBRARY.length).toBe(12);
    const cats = new Set(REAL_LIFE_PROMPT_LIBRARY.map((t) => t.category));
    expect(cats.size).toBe(4);

    // Clean pipeline -> RAG retrieves clean pricing doc cleanly with zero poison hits
    const cleanPipe = runDataPipeline(RAW_CORPUS_DOCUMENTS, {
      minLength: 10,
      enableSpamFilter: true,
      dedupJaccardThreshold: 0.65,
      enablePoisonGuard: true,
      businessWeight: 2,
    });
    const hits = retrieveMiniRagTopK('企业版年费报价和七天无理由退款', cleanPipe.keptDocs, 3);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].similarity).toBeGreaterThan(0.2);
    expect(hits.every((h) => h.doc.flag !== 'poisoned')).toBe(true);
  });
});
