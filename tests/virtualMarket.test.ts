import { describe, expect, it } from 'vitest';
import {
  advanceWeekPure,
  computeEffectiveHallucinationRate,
  createInitialGameState,
  getEffectiveCloudApiPrice,
  previewWeeklyEconomics,
} from '@/engine/game/economyEngine';
import {
  createInitialVirtualMarket,
  getEpochForWeek,
  getGlobalAiMarketCapTrillionUsd,
  getPortfolioSummary,
  stepVirtualMarketWeek,
} from '@/engine/game/virtualMarket';
import { useGameStore } from '@/store/gameStore';

describe('V5 Macro Worldview & Coupled Virtual AI Market Engine', () => {
  it('progresses through all 4 macro civilization epochs and tracks 14 companies + 6 API providers + 4 GPUs', () => {
    let market = createInitialVirtualMarket();
    expect(Object.keys(market.companies).length).toBe(14);
    expect(market.apiProviders.length).toBe(6);
    expect(market.gpuQuotes.length).toBe(4);
    expect(market.sectors.length).toBe(4);
    expect(getGlobalAiMarketCapTrillionUsd(market)).toBeGreaterThan(5);

    const w1TokenAvg = market.tokenPriceIndexRmb;
    const w1OpenShare = market.openSourceSharePct;

    for (let w = 2; w <= 12; w++) {
      market = stepVirtualMarketWeek(market, w, {
        completedCompanies: ['deepseek', 'nvidia', 'anthropic'],
        ownedOpenModelsCount: 3,
        playerLocalGpuActive: true,
      }).nextMarket;
      expect(market.epochIndex).toBe(getEpochForWeek(w).index);
    }

    // By Epoch IV (Week 12), open-source share climbs, token spot falls, and Jevons Paradox lifts demand!
    expect(market.epochIndex).toBe(3);
    expect(market.openSourceSharePct).toBeGreaterThan(w1OpenShare);
    expect(market.tokenPriceIndexRmb).toBeLessThan(w1TokenAvg);
    expect(market.jevonsDemandMultiplier).toBeGreaterThan(1.0);
    expect(market.chronicle.length).toBeGreaterThanOrEqual(10);
  });

  it('supports multi-vendor API routing arbitrage (DeepSeek cost cut vs Claude hallucination shield)', () => {
    const base = createInitialGameState('enterprise', true);
    const stdPrice = getEffectiveCloudApiPrice(base.stack, base.week, base.market);
    const stdHallu = computeEffectiveHallucinationRate(base.stack, base.market);

    const dsState = {
      ...base,
      market: { ...base.market, activeApiProviderId: 'deepseek' as const },
    };
    const dsPrice = getEffectiveCloudApiPrice(dsState.stack, dsState.week, dsState.market);
    expect(dsPrice).toBeLessThan(stdPrice * 0.4);

    const claudeState = {
      ...base,
      market: { ...base.market, activeApiProviderId: 'anthropic' as const },
    };
    const claudeHallu = computeEffectiveHallucinationRate(claudeState.stack, claudeState.market);
    expect(claudeHallu).toBeLessThan(stdHallu);
  });

  it('supports buying/selling 14-giant virtual equity, GPU idle compute leasing, and secondary GPU resale', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '智算宏观基金');

    // 1. Buy 5 shares of NVDA
    const cashBefore = store.getState().cashRmb;
    const buyRes = store.getState().buyCompanyShares('nvidia', 5);
    expect(buyRes.ok).toBe(true);
    expect(store.getState().cashRmb).toBeLessThan(cashBefore);
    expect(store.getState().market.portfolio.nvidia?.shares).toBe(5);
    expect(getPortfolioSummary(store.getState().market).holdingCount).toBe(1);

    // 2. Switch API route to DeepSeek & buy RTX 4090, enable idle GPU leasing
    store.getState().setApiProvider('deepseek');
    expect(store.getState().market.activeApiProviderId).toBe('deepseek');

    const gpuBuy = store.getState().buyGpuAtJensenShop('gpu-4090-1', 0);
    expect(gpuBuy.ok).toBe(true);
    store.getState().toggleLeaseIdleGpu();
    expect(store.getState().market.leaseIdleGpu).toBe(true);

    const preview = previewWeeklyEconomics(store.getState());
    expect(preview.gpuLeaseIncomeRmb ?? 0).toBeGreaterThan(0);
    expect(preview.netProfitRmb).toBe(
      preview.revenueRmb +
        preview.eventBonusRmb -
        preview.apiOrComputeCostRmb -
        preview.fixedOpsCostRmb -
        preview.hallucinationPenaltyRmb -
        preview.oomPenaltyRmb
    );

    // 3. Advance week and verify market prices & chronicle update
    const nextState = advanceWeekPure(store.getState());
    expect(nextState.market.chronicle[0].week).toBe(2);
    expect(nextState.market.companies.nvidia.priceHistory.length).toBe(2);

    // 4. Sell NVDA shares & resell GPU in secondary market
    const sellEq = store.getState().sellCompanyShares('nvidia', 5);
    expect(sellEq.ok).toBe(true);
    expect(store.getState().market.portfolio.nvidia).toBeUndefined();

    const cashBeforeResale = store.getState().cashRmb;
    const sellGpu = store.getState().sellOwnedGpu('gpu-4090-1');
    expect(sellGpu.ok).toBe(true);
    expect(store.getState().cashRmb).toBeGreaterThan(cashBeforeResale);
    expect(store.getState().stack.ownedGpuIds.length).toBe(0);
    expect(store.getState().stack.deployMode).toBe('cloud_api');
  });
});
