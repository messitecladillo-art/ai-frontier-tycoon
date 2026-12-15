/**
 * Wave 23 (Phase CC): Personal Trade Execution Ledger (with CSV export)
 * & Target Price Alert Radar for the 14-Giant Global AI Virtual Market.
 * Persisted cleanly in localStorage so GameState schema remains 100% backward-compatible.
 */

import type { CompanyId } from './types';
import type { VirtualMarketState } from './virtualMarket';

export type TradeActionKind = 'BUY' | 'SELL' | 'ETF' | 'SHORT' | 'COVER';

export interface TradeLedgerEntry {
  id: string;
  week: number;
  timestamp: string;
  action: TradeActionKind;
  ticker: string;
  label: string;
  shares: number;
  priceRmb: number;
  totalAmountRmb: number;
  realizedPnlRmb?: number;
}

export interface PriceAlertRule {
  id: string;
  companyId: CompanyId;
  ticker: string;
  companyName: string;
  direction: 'below' | 'above';
  targetPriceRmb: number;
  createdWeek: number;
}

const LEDGER_STORAGE_KEY = 'ai-frontier-trade-ledger-v1';
const ALERTS_STORAGE_KEY = 'ai-frontier-price-alerts-v1';
export const LEDGER_UPDATED_EVENT = 'ai-frontier-ledger-updated';
const MAX_LEDGER_ROWS = 80;

function getStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore SSR/sandbox errors
  }
  return null;
}

function notifyLedgerUpdated() {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(LEDGER_UPDATED_EVENT));
    }
  } catch {
    // ignore
  }
}

export function loadTradeLedger(): TradeLedgerEntry[] {
  const storage = getStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TradeLedgerEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendTradeLedgerEntry(
  entry: Omit<TradeLedgerEntry, 'id' | 'timestamp'>
): TradeLedgerEntry {
  const full: TradeLedgerEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
  };
  const storage = getStorageSafe();
  if (storage) {
    try {
      const existing = loadTradeLedger();
      const next = [full, ...existing].slice(0, MAX_LEDGER_ROWS);
      storage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(next));
      notifyLedgerUpdated();
    } catch {
      // ignore quota errors
    }
  }
  return full;
}

export function clearTradeLedger() {
  const storage = getStorageSafe();
  if (!storage) return;
  try {
    storage.removeItem(LEDGER_STORAGE_KEY);
    notifyLedgerUpdated();
  } catch {
    // ignore
  }
}

export function summarizeTradeLedger(entries: TradeLedgerEntry[]): {
  totalTrades: number;
  closedTrades: number;
  winningTrades: number;
  winRatePct: number;
  cumulativeRealizedPnlRmb: number;
} {
  const closed = entries.filter((e) => typeof e.realizedPnlRmb === 'number');
  const winning = closed.filter((e) => (e.realizedPnlRmb ?? 0) > 0);
  const cumulativeRealizedPnlRmb = closed.reduce((s, e) => s + (e.realizedPnlRmb ?? 0), 0);
  return {
    totalTrades: entries.length,
    closedTrades: closed.length,
    winningTrades: winning.length,
    winRatePct: closed.length > 0 ? Math.round((winning.length / closed.length) * 100) : 0,
    cumulativeRealizedPnlRmb,
  };
}

function escapeCsvCell(val: string | number | undefined): string {
  const s = val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Exports UTF-8 BOM CSV so Microsoft Excel / WPS opens Chinese headers cleanly without mojibake. */
export function buildTradeLedgerCsv(entries: TradeLedgerEntry[]): string {
  const header = ['周次', '时间', '类型', '代码', '标的', '股数', '成交均价(RMB)', '成交总额(RMB)', '实现盈亏(RMB)'];
  const rows = entries.map((e) => [
    `W${e.week}`,
    e.timestamp,
    e.action,
    e.ticker,
    e.label,
    e.shares,
    e.priceRmb,
    e.totalAmountRmb,
    e.realizedPnlRmb ?? '',
  ]);
  const lines = [header, ...rows].map((cols) => cols.map(escapeCsvCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}

export function loadPriceAlerts(): PriceAlertRule[] {
  const storage = getStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PriceAlertRule[]) : [];
  } catch {
    return [];
  }
}

export function savePriceAlerts(alerts: PriceAlertRule[]) {
  const storage = getStorageSafe();
  if (!storage) return;
  try {
    storage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts.slice(0, 20)));
    notifyLedgerUpdated();
  } catch {
    // ignore
  }
}

export function evaluateTriggeredAlerts(
  alerts: PriceAlertRule[],
  market: VirtualMarketState
): Array<{ rule: PriceAlertRule; currentPriceRmb: number }> {
  const hits: Array<{ rule: PriceAlertRule; currentPriceRmb: number }> = [];
  for (const rule of alerts) {
    const asset = market.companies[rule.companyId];
    if (!asset) continue;
    const price = asset.sharePriceRmb;
    const triggered =
      rule.direction === 'below' ? price <= rule.targetPriceRmb : price >= rule.targetPriceRmb;
    if (triggered) {
      hits.push({ rule, currentPriceRmb: price });
    }
  }
  return hits;
}
