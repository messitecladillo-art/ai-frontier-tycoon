import { describe, expect, it } from 'vitest';
import {
  BLACK_SWAN_SCENARIOS,
  runPortfolioStressTest,
} from '@/engine/game/marketStressTest';
import { createInitialVirtualMarket } from '@/engine/game/virtualMarket';

describe('Wave 33 (v35.0): Wall-Street AI Black Swan Portfolio Stress Tester', () => {
  it('verifies 100% cash portfolio stays insulated and long-only takes realistic drawdown in CapEx winter', () => {
    expect(BLACK_SWAN_SCENARIOS.length).toBe(5);
    const market = createInitialVirtualMarket();

    // Pure cash portfolio -> 0 shock loss
    const cashOnly = runPortfolioStressTest(market, 100_000, 'ai_capex_winter');
    expect(cashOnly.totalShockPnlRmb).toBe(0);
    expect(cashOnly.resilienceGrade).toBe('A 稳健防御');

    // Heavy long NVIDIA + OpenAI -> suffers drawdown in CapEx winter
    market.portfolio.nvidia = { shares: 200, avgCostRmb: market.companies.nvidia.sharePriceRmb };
    market.portfolio.openai = { shares: 150, avgCostRmb: market.companies.openai.sharePriceRmb };
    const heavyLong = runPortfolioStressTest(market, 10_000, 'ai_capex_winter');
    expect(heavyLong.longDeltaRmb).toBeLessThan(0);
    expect(heavyLong.totalShockPnlRmb).toBeLessThan(0);
    expect(heavyLong.drawdownPct).toBeLessThan(-10);
  });

  it('demonstrates real short-hedge profit in CapEx winter and GPU futures surge during HBM embargo', () => {
    const market = createInitialVirtualMarket();
    const nvPrice = market.companies.nvidia.sharePriceRmb;
    // Open short position on NVIDIA to hedge CapEx winter
    market.shortPositions.nvidia = {
      shares: 100,
      entryPriceRmb: nvPrice,
      collateralRmb: nvPrice * 100,
    };
    const hedged = runPortfolioStressTest(market, 20_000, 'ai_capex_winter');
    expect(hedged.shortDeltaRmb).toBeGreaterThan(0);
    expect(hedged.totalShockPnlRmb).toBeGreaterThan(0);
    expect(hedged.resilienceGrade).toBe('S 顶级对冲');

    // GPU Long Futures surge during HBM embargo (+35%)
    const q = market.gpuQuotes[0];
    market.gpuFutures.push({
      id: 'f-test',
      gpuId: q.gpuId,
      gpuName: q.name,
      contracts: 2,
      strikePriceRmb: q.spotPriceRmb,
      marginLockedRmb: Math.round(q.spotPriceRmb * 2 * 0.25),
      openedWeek: 1,
      expiryWeek: 5,
    });
    const embargo = runPortfolioStressTest(market, 20_000, 'chip_embargo_hbm');
    expect(embargo.futuresDeltaRmb).toBeGreaterThan(0);
  });
});
