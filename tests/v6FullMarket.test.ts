import { describe, expect, it } from 'vitest';
import { advanceWeekPure, previewWeeklyEconomics } from '@/engine/game/economyEngine';
import {
  computePlayerValuation,
  generateAiMarketSignals,
  getEffectiveRegionPowerMultiplier,
  getNextWeekForecast,
} from '@/engine/game/virtualMarket';
import { useGameStore } from '@/store/gameStore';

describe('V6 Full Virtual AI Market: Shorting, GPU Futures, VC/Loan & Regional Energy Arbitrage', () => {
  it('supports short selling with borrow fees and profit realization on cover', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '对冲智算资本');

    const cash0 = store.getState().cashRmb;
    const shortRes = store.getState().shortCompanyShares('openai', 4);
    expect(shortRes.ok).toBe(true);
    expect(store.getState().market.shortPositions.openai?.shares).toBe(4);
    expect(store.getState().cashRmb).toBeLessThan(cash0);

    // Borrow fee shows up inside weekly financingCostRmb while conserving netProfitRmb identity
    const preview = previewWeeklyEconomics(store.getState());
    expect(preview.financingCostRmb ?? 0).toBeGreaterThan(0);
    expect(preview.netProfitRmb).toBe(
      preview.revenueRmb +
        preview.eventBonusRmb -
        preview.apiOrComputeCostRmb -
        preview.fixedOpsCostRmb -
        preview.hallucinationPenaltyRmb -
        preview.oomPenaltyRmb
    );

    const coverRes = store.getState().coverShortShares('openai', 4);
    expect(coverRes.ok).toBe(true);
    expect(store.getState().market.shortPositions.openai).toBeUndefined();
  });

  it('supports GPU 4-week compute futures (open, cash close, and physical exercise delivery)', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '期货套保工坊');

    // Open 1 contract of RTX 4090 futures (25% margin)
    const openRes = store.getState().openGpuFuture('gpu-4090-1', 1);
    expect(openRes.ok).toBe(true);
    expect(store.getState().market.gpuFutures.length).toBe(1);

    const futId = store.getState().market.gpuFutures[0].id;
    const exerciseRes = store.getState().exerciseGpuFuture(futId);
    expect(exerciseRes.ok).toBe(true);
    expect(store.getState().stack.ownedGpuIds).toContain('gpu-4090-1');
    expect(store.getState().market.gpuFutures.length).toBe(0);

    // Open A100 future and cash-close it
    const openA100 = store.getState().openGpuFuture('gpu-a100-1', 1);
    expect(openA100.ok).toBe(true);
    const a100Id = store.getState().market.gpuFutures[0].id;
    const closeRes = store.getState().closeGpuFuture(a100Id);
    expect(closeRes.ok).toBe(true);
    expect(store.getState().market.gpuFutures.length).toBe(0);
  });

  it('supports VC Angel financing with equity dilution and CoreWeave-style GPU-backed credit line', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '独角兽孵化器');

    // Complete 2 company tasks to qualify for Angel Round
    store.getState().completeAppTask('openai');
    store.getState().completeAppTask('deepseek');

    const preview = previewWeeklyEconomics(store.getState());
    const val = computePlayerValuation({
      weeklyRevenueRmb: preview.revenueRmb,
      cashRmb: store.getState().cashRmb,
      ownedGpuIds: store.getState().stack.ownedGpuIds,
      completedTasksCount: store.getState().completedAppTaskIds.length,
      completedLabsCount: 0,
      reputation: store.getState().reputation,
      market: store.getState().market,
    });
    expect(val.totalValuationRmb).toBeGreaterThanOrEqual(180000);

    const cashBeforeAngel = store.getState().cashRmb;
    const angelRes = store.getState().pitchFundingRound('angel');
    expect(angelRes.ok).toBe(true);
    expect(store.getState().cashRmb).toBe(cashBeforeAngel + 45000);
    expect(store.getState().market.capital.founderEquityPct).toBe(88);
    expect(store.getState().market.capital.completedRounds).toContain('angel');

    // Borrow & repay GPU-backed loan
    const borrowRes = store.getState().borrowGpuLoan(20000);
    expect(borrowRes.ok).toBe(true);
    expect(store.getState().market.capital.gpuLoanPrincipalRmb).toBe(20000);

    const repayRes = store.getState().repayGpuLoan(20000);
    expect(repayRes.ok).toBe(true);
    expect(store.getState().market.capital.gpuLoanPrincipalRmb).toBe(0);
  });

  it('supports cross-region datacenter electricity & sovereignty arbitrage and AI Quant Signals', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '全球能源套利实验室');
    store.getState().buyGpuAtJensenShop('gpu-4090-1', 0);

    const eastOps = previewWeeklyEconomics(store.getState()).apiOrComputeCostRmb;
    expect(getEffectiveRegionPowerMultiplier(store.getState().market, 'east')).toBeLessThan(
      getEffectiveRegionPowerMultiplier(store.getState().market, 'west')
    );

    // Migrate to West Silicon Valley -> power cost rises
    expect(store.getState().migrateDatacenterRegion('west').ok).toBe(true);
    const westOps = previewWeeklyEconomics(store.getState()).apiOrComputeCostRmb;
    expect(westOps).toBeGreaterThan(eastOps);

    // Migrate to Frontier Nordic Hydro -> compliance sovereignty bonus activates!
    expect(store.getState().migrateDatacenterRegion('frontier').ok).toBe(true);
    const frontierPreview = previewWeeklyEconomics(store.getState());
    expect(frontierPreview.regionalBonusRmb ?? 0).toBeGreaterThan(0);

    // Advance week triggers geopolitical regional policy & forecast + AI quant signals
    const next = advanceWeekPure(store.getState());
    expect(next.market.activePolicyId).toBeTruthy();
    const forecast = getNextWeekForecast(next.week);
    expect(forecast.confidencePct).toBeGreaterThanOrEqual(80);

    const signals = generateAiMarketSignals({
      week: next.week,
      cashRmb: next.cashRmb,
      ownedGpuIds: next.stack.ownedGpuIds,
      deployMode: next.stack.deployMode,
      completedTasksCount: next.completedAppTaskIds.length,
      completedLabsCount: 0,
      valuationRmb: 400000,
      market: next.market,
    });
    expect(signals.length).toBeGreaterThanOrEqual(2);
  });
});
