import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { sanitizeRestoredGameState, validateSavePayload } from '@/engine/game/saveSanitizer';
import {
  buildTradeLedgerCsv,
  evaluateTriggeredAlerts,
  summarizeTradeLedger,
  type PriceAlertRule,
  type TradeLedgerEntry,
} from '@/engine/game/tradeLedger';
import { createInitialVirtualMarket } from '@/engine/game/virtualMarket';

describe('Wave 23 (v25.0): Trade Ledger, Price Alert Radar & Anti-Corruption Save Sanitizer', () => {
  it('summarizes win-rate / realized P&L and exports UTF-8 BOM Excel-safe CSV', () => {
    const entries: TradeLedgerEntry[] = [
      {
        id: 't1',
        week: 2,
        timestamp: '14:20:01',
        action: 'BUY',
        ticker: 'NVDA',
        label: '英伟达',
        shares: 10,
        priceRmb: 300,
        totalAmountRmb: 3006,
      },
      {
        id: 't2',
        week: 3,
        timestamp: '15:10:00',
        action: 'SELL',
        ticker: 'NVDA',
        label: '英伟达',
        shares: 10,
        priceRmb: 360,
        totalAmountRmb: 3593,
        realizedPnlRmb: 587,
      },
      {
        id: 't3',
        week: 4,
        timestamp: '16:00:00',
        action: 'COVER',
        ticker: 'OAI',
        label: 'OpenAI (平空)',
        shares: 5,
        priceRmb: 420,
        totalAmountRmb: 1800,
        realizedPnlRmb: -187,
      },
    ];

    const summary = summarizeTradeLedger(entries);
    expect(summary.totalTrades).toBe(3);
    expect(summary.closedTrades).toBe(2);
    expect(summary.winningTrades).toBe(1);
    expect(summary.winRatePct).toBe(50);
    expect(summary.cumulativeRealizedPnlRmb).toBe(400);

    const csv = buildTradeLedgerCsv(entries);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('NVDA');
    expect(csv).toContain('587');
    expect(csv.split('\r\n').length).toBe(4);
  });

  it('triggers below/above target price alerts accurately against live VirtualMarketState', () => {
    const market = createInitialVirtualMarket();
    const nvPrice = market.companies.nvidia.sharePriceRmb;
    const dsPrice = market.companies.deepseek.sharePriceRmb;

    const alerts: PriceAlertRule[] = [
      {
        id: 'a1',
        companyId: 'nvidia',
        ticker: 'NVDA',
        companyName: '英伟达',
        direction: 'below',
        targetPriceRmb: nvPrice + 20, // should trigger (current <= target)
        createdWeek: 1,
      },
      {
        id: 'a2',
        companyId: 'deepseek',
        ticker: 'DSPK',
        companyName: 'DeepSeek',
        direction: 'above',
        targetPriceRmb: dsPrice + 500, // should NOT trigger
        createdWeek: 1,
      },
    ];

    const hits = evaluateTriggeredAlerts(alerts, market);
    expect(hits.length).toBe(1);
    expect(hits[0].rule.id).toBe('a1');
    expect(hits[0].currentPriceRmb).toBe(nvPrice);
  });

  it('rejects NaN/malformed payloads and safely heals legacy partial or corrupted saves without crashing', () => {
    expect(validateSavePayload(null).ok).toBe(false);
    expect(validateSavePayload({ week: Number.NaN, cashRmb: 1000 }).ok).toBe(false);
    expect(validateSavePayload({ week: -2, cashRmb: 1000 }).ok).toBe(false);
    expect(validateSavePayload({ week: 3, cashRmb: Number.POSITIVE_INFINITY }).ok).toBe(false);
    expect(validateSavePayload({ week: 3, cashRmb: 15000 }).ok).toBe(true);

    const base = createInitialGameState('grad', true);
    const corruptedLegacy: Record<string, unknown> = {
      week: -99,
      cashRmb: Number.NaN,
      stamina: 9999,
      reputation: -50,
      currentScene: 'nonexistent_deleted_room',
      pettedCatToday: true,
      // Simulate ancient v2 save with only 1 company inside market.companies
      market: {
        companies: {
          nvidia: { sharePriceRmb: Number.NaN },
        },
        globalComputeIndex: Number.POSITIVE_INFINITY,
      },
    };

    const healed = sanitizeRestoredGameState(corruptedLegacy as never, base);
    expect(healed.week).toBe(1);
    expect(Number.isFinite(healed.cashRmb)).toBe(true);
    expect(healed.stamina).toBe(100);
    expect(healed.reputation).toBe(0);
    expect(healed.currentScene).toBe('home');
    expect(healed.pettedCatToday).toBe(true);
    expect(Object.keys(healed.market.companies).length).toBe(14);
    expect(healed.market.companies.nvidia.sharePriceRmb).toBeGreaterThanOrEqual(10);
    expect(Number.isFinite(healed.market.globalComputeIndex)).toBe(true);
  });
});
