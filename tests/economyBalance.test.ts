import { describe, expect, it } from 'vitest';
import { runMonteCarloBalanceAudit } from '@/engine/game/balanceSimulator';

describe('M1 Headless Monte Carlo Economy & Progression Balance Audit', () => {
  it('verifies casual AI literacy players avoid early softlock and reach GPU ownership smoothly', () => {
    const gradCasual = runMonteCarloBalanceAudit('grad', 'casual_literacy', 20, 12);
    expect(gradCasual.bankruptRatePct).toBe(0);
    expect(gradCasual.medianFirstGpuWeek).not.toBeNull();
    expect(gradCasual.medianFirstGpuWeek!).toBeLessThanOrEqual(8);
    expect(gradCasual.medianFinalCashRmb).toBeGreaterThan(20_000);
  });

  it('verifies steady founders reliably achieve victory on both grad and enterprise routes without runaway hyperinflation', () => {
    const gradSteady = runMonteCarloBalanceAudit('grad', 'steady_founder', 20, 12);
    const entSteady = runMonteCarloBalanceAudit('enterprise', 'steady_founder', 20, 12);

    expect(gradSteady.victoryRatePct).toBeGreaterThanOrEqual(80);
    expect(gradSteady.bankruptRatePct).toBe(0);
    expect(entSteady.bankruptRatePct).toBe(0);
    // Ensure sane upper envelope (no broken NaN / infinite money loop)
    expect(Number.isFinite(gradSteady.p90FinalCashRmb)).toBe(true);
    expect(Number.isFinite(entSteady.p90FinalCashRmb)).toBe(true);
    expect(gradSteady.p90FinalCashRmb).toBeLessThan(10_000_000);
  });

  it('verifies active Wall-Street AI traders stay solvent and deterministic across seeded runs', () => {
    const runA = runMonteCarloBalanceAudit('grad', 'wallstreet_trader', 15, 12);
    const runB = runMonteCarloBalanceAudit('grad', 'wallstreet_trader', 15, 12);

    expect(runA).toEqual(runB);
    expect(runA.bankruptRatePct).toBeLessThanOrEqual(20);
  });

  it('verifies pure idle stress run triggers bankruptcy guard rather than hanging silently', () => {
    const idleEnt = runMonteCarloBalanceAudit('enterprise', 'idle_stress', 5, 12);
    expect(idleEnt.bankruptRatePct).toBe(100);
  });
});
