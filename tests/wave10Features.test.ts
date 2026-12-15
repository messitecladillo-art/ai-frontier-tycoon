import { describe, expect, it } from 'vitest';
import { compareTwoAiVendors, GIANT_MODEL_PROFILES } from '@/engine/game/modelRadar';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { useGameStore } from '@/store/gameStore';

describe('Wave 10 (v12.0) Features: 1v1 Model Comparator & In-Building Express Stock Desk', () => {
  it('compares any pair of the 14 AI giants across 5 dimensions and produces actionable verdicts', () => {
    expect(Object.keys(GIANT_MODEL_PROFILES).length).toBe(ALL_COMPANIES.length);

    const cmp = compareTwoAiVendors('deepseek', 'anthropic');
    expect(cmp.axes.length).toBe(5);
    expect(cmp.axes.find((a) => a.axisKey === 'valueForMoney')?.winner).toBe('A');
    expect(cmp.verdict).toContain('开源');

    const selfCmp = compareTwoAiVendors('openai', 'openai');
    expect(selfCmp.verdict).toContain('同一家厂商');
  });

  it('supports express buying and selling company shares directly from a company hall', () => {
    const store = useGameStore.getState();
    store.startRoute('enterprise', '门前交易测试', false);
    const cashBefore = useGameStore.getState().cashRmb;

    const buyRes = useGameStore.getState().buyCompanyShares('deepseek', 5);
    expect(buyRes.ok).toBe(true);
    expect(useGameStore.getState().market.portfolio.deepseek?.shares).toBe(5);
    expect(useGameStore.getState().cashRmb).toBeLessThan(cashBefore);

    const sellRes = useGameStore.getState().sellCompanyShares('deepseek', 5);
    expect(sellRes.ok).toBe(true);
    expect(useGameStore.getState().market.portfolio.deepseek).toBeUndefined();
  });
});
