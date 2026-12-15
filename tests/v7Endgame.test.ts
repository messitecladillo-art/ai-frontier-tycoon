import { describe, expect, it } from 'vitest';
import { evaluateOfflineNegotiation } from '@/engine/ai/negotiationEngine';
import { advanceWeekPure, previewWeeklyEconomics } from '@/engine/game/economyEngine';
import {
  evaluateOwnModelPerformance,
  getMidLateUnlockStatus,
} from '@/engine/game/virtualMarket';
import { calculateJensenGpuQuote } from '@/engine/game/worldData';
import { useGameStore } from '@/store/gameStore';

describe('V7 Mid/Late-Game Progression: Dynamic Negotiation & 15th Global AI Vendor Arena', () => {
  it('strictly locks negotiation and 15th-vendor model launch during Early Game (Week 1 Fresh Grad)', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '萌新AI小窝');

    const s = store.getState();
    const status = getMidLateUnlockStatus({
      week: s.week,
      ownedGpuIds: s.stack.ownedGpuIds,
      isOom: s.stack.isOom,
      completedTasksCount: s.completedAppTaskIds.length,
      completedLabsCount: 0,
      completedRoundsCount: s.market.capital.completedRounds.length,
      ownModelLaunched: s.market.ownModel.launched,
    });

    expect(status.negotiationUnlocked).toBe(false);
    expect(status.ownModelUnlocked).toBe(false);
    expect(status.currentPhaseLabel).toBe('前期 · 探索与存活');

    const blocked = store.getState().launchOwnModel({
      modelName: 'TooEarly-1B',
      strategy: 'open_weight',
      pricePer1MTokensRmb: 5,
    });
    expect(blocked.ok).toBe(false);
  });

  it('evaluates real game stats in VC & Jensen negotiations and applies earned discounts cleanly', () => {
    const strongSnap = {
      companyName: '硬核智算',
      week: 5,
      reputation: 84,
      weeklyRevenueRmb: 22000,
      valuationRmb: 900000,
      ownedGpuCount: 1,
      completedTasksCount: 6,
      completedLabsCount: 4,
      hallucinationPct: 4.5,
      hasZeroPoison: true,
      hasAlignmentPass: true,
      hasVramPass: true,
      datacenterRegion: '东区绿电',
    };

    const vcEval = evaluateOfflineNegotiation(
      'vc_investor',
      '我们完成了语料排毒和RLHF对齐压低幻觉率，并自建GPU显卡机柜跑通高毛利ARR合同！',
      strongSnap,
      40
    );
    expect(vcEval.leverageScoreDelta).toBeGreaterThan(20);
    expect(vcEval.grantedVcDilutionDiscountPct).toBeGreaterThanOrEqual(3);

    const jensenEval = evaluateOfflineNegotiation(
      'jensen_gpu',
      '老黄我们打通了INT4显存量化和CUDA集群，正在冲击Chatbot Arena榜单！',
      strongSnap,
      45
    );
    expect(jensenEval.grantedJensenExtraDiscountPct).toBeGreaterThanOrEqual(5);

    const quoteBase = calculateJensenGpuQuote(42000, 0, true, 1.0, 0);
    const quoteNegotiated = calculateJensenGpuQuote(42000, 0, true, 1.0, 8);
    expect(quoteNegotiated.finalCashRmb).toBeLessThan(quoteBase.finalCashRmb);
  });

  it('unlocks 15th AI Vendor in mid/late game, climbs Arena Elo via CS336 Labs, and earns public API revenue', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '第十五巨头实验室');

    // Progress through mid-game: complete tasks, clear Labs 1/2/3/4, buy healthy GPU, raise Angel round
    store.getState().completeAppTask('openai');
    store.getState().completeAppTask('deepseek');
    store.getState().applyLab1Result({
      bpeCharsPerToken: 1.65,
      bpeMergesDone: 18,
      miniModelLoss: 0.9,
      miniModelTrainedSteps: 45,
    });
    store.getState().applyLab2Result({
      cleanlinessScore: 100,
      dedupScore: 100,
      poisonLeakCount: 0,
      predictedHallucinationRate: 0.04,
    });
    store.getState().applyLab3Result({
      activeModelSpecId: 'm-14b',
      activeGpuId: null,
      quantization: 'INT4',
      deployContextLength: 4096,
      deployBatchSize: 6,
      isOom: false,
      estimatedTps: 68,
      switchToLocal: false,
    });
    store.getState().applyLab4Result({
      alignmentScore: 96,
      thinkingBudgetTokens: 256,
      passed: true,
    });
    expect(store.getState().buyGpuAtJensenShop('gpu-4090-1', 0).ok).toBe(true);

    // Negotiate VC dilution discount before raising Angel round!
    store.getState().recordNegotiationOutcome({
      target: 'vc_investor',
      scoreDelta: 45,
      vcDilutionDiscountPct: 4,
      jensenExtraDiscountPct: 0,
      summary: '实盘尽调大获全胜',
    });
    expect(store.getState().pitchFundingRound('angel').ok).toBe(true);
    // Standard 12% dilution minus 4% negotiated = 8% dilution -> 92% equity left!
    expect(store.getState().market.capital.founderEquityPct).toBe(92);

    // Now all 3 mid/late-game gates are satisfied -> launch 15th Global AI Vendor!
    const launchRes = store.getState().launchOwnModel({
      modelName: 'Origin-R1-Pro',
      strategy: 'open_weight',
      pricePer1MTokensRmb: 5.5,
    });
    expect(launchRes.ok).toBe(true);
    expect(store.getState().market.ownModel.launched).toBe(true);
    expect(store.getState().market.ownModel.arenaElo).toBeGreaterThanOrEqual(1340);
    expect(store.getState().market.ownModel.marketSharePct).toBeGreaterThan(0);

    // Verify public API revenue flows into weekly economics cleanly while conserving identity
    const preview = previewWeeklyEconomics(store.getState());
    expect(preview.ownModelRevenueRmb ?? 0).toBeGreaterThan(0);
    expect(preview.netProfitRmb).toBe(
      preview.revenueRmb +
        preview.eventBonusRmb -
        preview.apiOrComputeCostRmb -
        preview.fixedOpsCostRmb -
        preview.hallucinationPenaltyRmb -
        preview.oomPenaltyRmb
    );

    const next = advanceWeekPure(store.getState());
    expect(next.market.ownModel.githubStars).toBeGreaterThan(1000);

    const perfCheck = evaluateOwnModelPerformance({
      ownModel: next.market.ownModel,
      market: next.market,
      miniModelLoss: next.stack.miniModelLoss,
      bpeCharsPerToken: next.stack.bpeCharsPerToken,
      cleanlinessScore: next.stack.cleanlinessScore,
      poisonLeakCount: next.stack.poisonLeakCount,
      alignmentScore: next.stack.alignmentScore,
      thinkingBudgetTokens: next.stack.thinkingBudgetTokens,
      activeModelSpecId: next.stack.activeModelSpecId,
      ownedGpuIds: next.stack.ownedGpuIds,
      completedLabsCount: 4,
      ownedOpenModelsCount: next.ownedOpenModels.length,
      reputation: next.reputation,
      isOom: next.stack.isOom,
    });
    expect(perfCheck.leaderboard.length).toBe(7);
    expect(perfCheck.leaderboard.some((r) => r.isPlayer && r.rank <= 4)).toBe(true);

    // Verify Weekly Report modal trigger + Endless Mode transition after victory
    store.getState().advanceWeek();
    expect(store.getState().pendingWeeklyReportWeek).toBe(1);
    store.getState().dismissWeeklyReport();
    expect(store.getState().pendingWeeklyReportWeek).toBeNull();

    store.getState().continueEndlessMode();
    expect(store.getState().endlessMode).toBe(true);
    expect(store.getState().gameOutcome).toBe('playing');
  });
});
