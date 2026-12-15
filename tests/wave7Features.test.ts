import { describe, expect, it } from 'vitest';
import { AI_HISTORY_EXHIBITS } from '@/engine/game/aiHistoryMuseum';
import {
  AI_TERM_PUZZLES,
  getWeeklyTermPuzzles,
  scoreTermChallengeReward,
} from '@/engine/game/aiTermChallenge';
import { advanceWeekPure, createInitialGameState } from '@/engine/game/economyEngine';
import {
  AI_SECTOR_ETFS,
  computeWeeklyPortfolioDividend,
  createInitialVirtualMarket,
  planEtfBasketPurchase,
} from '@/engine/game/virtualMarket';
import { COMPANY_SCENES } from '@/engine/game/worldData';

describe('Wave 7 Features: History Museum, Sector ETFs + Dividends, and AI Term Riddle Challenge', () => {
  it('provides 12 chronological AI History Museum exhibits with valid company links', () => {
    expect(AI_HISTORY_EXHIBITS.length).toBe(12);
    expect(AI_HISTORY_EXHIBITS[0].year).toBe('1950');
    expect(AI_HISTORY_EXHIBITS[AI_HISTORY_EXHIBITS.length - 1].year).toContain('2026');
    for (const ex of AI_HISTORY_EXHIBITS) {
      expect(ex.plainSummary.length).toBeGreaterThan(10);
      if (ex.linkedCompanyId) {
        expect(COMPANY_SCENES[ex.linkedCompanyId]).toBeDefined();
      }
    }
  });

  it('plans equal-weight AI Sector ETF basket purchases and pays weekly shareholder dividends', () => {
    const market = createInitialVirtualMarket();
    expect(AI_SECTOR_ETFS.length).toBe(4);

    const plan = planEtfBasketPurchase(market, 'etf_open', 20000);
    expect(plan.ok).toBe(true);
    expect(plan.orders.length).toBe(4);
    expect(plan.totalCostRmb).toBeLessThanOrEqual(20000);
    expect(plan.totalShares).toBeGreaterThan(0);

    // Apply orders to portfolio and verify weekly dividend payout
    for (const ord of plan.orders) {
      market.portfolio[ord.companyId] = {
        shares: ord.shares,
        avgCostRmb: ord.unitPriceRmb,
      };
    }
    const div = computeWeeklyPortfolioDividend(market);
    expect(div.payingCount).toBe(4);
    expect(div.dividendRmb).toBeGreaterThan(0);

    // Verify dividend integrates cleanly into advanceWeekPure weekly report
    const state = createInitialGameState('enterprise', true);
    state.market = market;
    const nextState = advanceWeekPure(state);
    const latestReport = nextState.financialHistory[nextState.financialHistory.length - 1];
    expect(latestReport?.events.some((e) => e.includes('现金分红'))).toBe(true);
  });

  it('rotates weekly AI Term puzzles and awards higher bonuses for fewer clues used', () => {
    expect(AI_TERM_PUZZLES.length).toBe(12);
    const w1 = getWeeklyTermPuzzles(1);
    const w2 = getWeeklyTermPuzzles(2);
    expect(w1.length).toBe(2);
    expect(w1[0].id).not.toBe(w2[0].id);

    const r1 = scoreTermChallengeReward(1);
    const r2 = scoreTermChallengeReward(2);
    const r3 = scoreTermChallengeReward(3);
    expect(r1.credits).toBeGreaterThan(r2.credits);
    expect(r2.credits).toBeGreaterThan(r3.credits);
    expect(r1.cashRmb).toBeGreaterThan(r3.cashRmb);
  });
});
