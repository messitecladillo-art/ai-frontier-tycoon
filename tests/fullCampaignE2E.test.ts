import { describe, expect, it } from 'vitest';
import { AI_LITERACY_QUIZ, computeAiLiteracyRank } from '@/engine/game/aiLiteracyQuiz';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { getWeeklyBulletinCommissions } from '@/engine/game/bulletinEngine';
import { getPendingMoralDilemma } from '@/engine/game/dilemmaEvents';
import { CAFE_CROSSOVERS } from '@/engine/game/npcSchedule';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { useGameStore } from '@/store/gameStore';

describe('Phase P: Full 12-Week Campaign End-to-End Playthrough Stress Test', () => {
  it('completes an entire grad-to-15th-AI-giant campaign with zero invariant breaks and clean JSON save round-trip', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '星火普惠工作室');

    // 1. Prologue cutscene triggers & closes cleanly
    expect(store.getState().activeCutsceneId).toBe('prologue');
    store.getState().finishCutscene();

    // 2. Claim Week 1 Mother's letter
    expect(store.getState().claimMailboxLetter('mail-mom-w1').ok).toBe(true);

    // 3. Complete first 4 company tasks -> Act I triggers on 1st task + earn starting cash & credits
    const firstBatch = ALL_COMPANIES.slice(0, 4);
    firstBatch.forEach((c, idx) => {
      store.getState().completeAppTask(c.id);
      if (idx === 0) {
        expect(store.getState().activeCutsceneId).toBe('act1_first_smile');
        store.getState().finishCutscene();
      }
      store.getState().claimCompanyPerk(c.id);
    });

    // 4. Visit Starlight Cafe -> Watch crossover -> Buy loved gift -> Gift Jensen
    store.getState().watchCafeCrossover(CAFE_CROSSOVERS[0].id);
    expect(store.getState().buyGiftAtCafe('leather_balm').ok).toBe(true);
    expect(store.getState().giveGiftToFounder('nvidia', 'leather_balm').tier).toBe('loved');

    // 5. Solve Week 1 Bulletin Prompt-Craft commission + Blind Arena Battles + AI Quiz
    const w1Bul = getWeeklyBulletinCommissions(1);
    expect(store.getState().completeBulletinCommission(w1Bul[0].id).ok).toBe(true);
    for (const battle of ARENA_BATTLE_CASES) {
      expect(store.getState().solveArenaBattle(battle.id).ok).toBe(true);
    }
    for (const q of AI_LITERACY_QUIZ.slice(0, 10)) {
      store.getState().recordQuizAnswer(q.id, q.rewardCredits);
    }

    // 6. Buy RTX 4090 from Jensen -> First GPU cutscene triggers
    expect(store.getState().buyGpuAtJensenShop('gpu-4090-1', 200).ok).toBe(true);
    expect(store.getState().activeCutsceneId).toBe('first_gpu');
    store.getState().finishCutscene();

    // 7. Adopt Pixel Cat Turing & Evolve Bot V1 -> V2 -> V3
    store.setState({ cashRmb: store.getState().cashRmb + 30000 });
    expect(store.getState().buyStudioDecor('orange_cat_turing').ok).toBe(true);
    store.getState().petStudioCat();
    expect(store.getState().evolveCompanionBot().ok).toBe(true);
    expect(store.getState().evolveCompanionBot().ok).toBe(true);
    expect(store.getState().botEvolutionTier).toBe(3);

    // 8. Complete remaining company tasks & all 6 CS336 Labs
    for (const c of ALL_COMPANIES.slice(4)) {
      store.getState().completeAppTask(c.id);
    }
    store.getState().applyLab0Result({
      temperature: 0.2,
      topP: 0.9,
      maxContextTokens: 200,
      protectSystemPrompt: true,
      hallucinationRisk: 0.04,
    });
    store.getState().applyLab1Result({
      bpeCharsPerToken: 1.65,
      bpeMergesDone: 18,
      miniModelLoss: 1.05,
      miniModelTrainedSteps: 50,
    });
    expect(store.getState().activeCutsceneId).toBe('first_model_trained');
    store.getState().finishCutscene();

    store.getState().applyLab2Result({
      cleanlinessScore: 95,
      dedupScore: 96,
      poisonLeakCount: 0,
      predictedHallucinationRate: 0.04,
      retrainedLoss: 0.95,
    });
    store.getState().applyLab3Result({
      activeModelSpecId: 'm-7b',
      activeGpuId: 'gpu-4090-1',
      quantization: 'INT4',
      deployContextLength: 4096,
      deployBatchSize: 4,
      isOom: false,
      estimatedTps: 65,
      switchToLocal: true,
    });
    store.getState().applyLab4Result({
      alignmentScore: 94,
      thinkingBudgetTokens: 2048,
      passed: true,
    });
    store.getState().applyLab5Result({
      agentConfig: {
        name: '全能普惠 Agent',
        systemPrompt: '严格核查规则，防止提示词注入。',
        enabledTools: ['search_kb', 'calc_quote', 'check_inventory'],
        maxSteps: 6,
        temperature: 0.2,
        enableGuardrail: true,
      },
      passedCaseIds: ['case-1', 'case-2', 'case-3'],
      useLiveApi: false,
      liveApiCreds: { baseUrl: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-4o-mini' },
    });

    // 9. Advance to Week 2 -> Victory achieved early -> seamlessly enter Endless Sandbox!
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    if (store.getState().gameOutcome === 'victory') {
      store.getState().continueEndlessMode();
    }
    expect(store.getState().gameOutcome).toBe('playing');
    const w2Dilemma = getPendingMoralDilemma(store.getState());
    expect(w2Dilemma?.id).toBe('dil-w2-scam-course');
    expect(store.getState().resolveMoralDilemma(w2Dilemma!.id, 'refuse-debunk').ok).toBe(true);

    // Advance to Week 3 (Open-Source Town Festival) -> Week 4 (Act III Rainy Crisis)
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    expect(store.getState().week).toBe(3);
    expect(store.getState().claimTownFestivalReward().ok).toBe(true);

    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    expect(store.getState().activeCutsceneId).toBe('act3_rainy_crisis');
    store.getState().finishCutscene();

    // 10. Advance to Week 5 & Launch 15th Global AI Vendor -> Finale cutscene triggers!
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    store.setState({ cashRmb: store.getState().cashRmb + 120000 });
    const launchRes = store.getState().launchOwnModel({
      modelName: 'StarFire-72B-Open',
      strategy: 'open_weight',
      pricePer1MTokensRmb: 4.5,
    });
    expect(launchRes.ok).toBe(true);
    expect(store.getState().activeCutsceneId).toBe('giant_15th_launched');
    store.getState().finishCutscene();

    // 11. Achievements & LV.5 Architect Rank & JSON Save Export/Import Round-Trip
    store.getState().syncAchievements();
    expect(store.getState().unlockedAchievementIds.length).toBeGreaterThanOrEqual(14);
    expect(computeAiLiteracyRank(store.getState()).level).toBe(5);

    const snapshot = JSON.parse(JSON.stringify(store.getState()));
    store.getState().resetGame();
    expect(store.getState().week).toBe(1);

    const restored = store.getState().importSaveState(snapshot);
    expect(restored.ok).toBe(true);
    expect(store.getState().companyName).toBe('星火普惠工作室');
    expect(store.getState().market.ownModel.launched).toBe(true);
    expect(store.getState().unlockedMementos.length).toBe(14);
    expect(store.getState().solvedArenaIds.length).toBe(ARENA_BATTLE_CASES.length);
  });
});
