import React from 'react';
import { Bell, BellRing, Download, FileSpreadsheet, Plus, Trash2 } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  buildTradeLedgerCsv,
  clearTradeLedger,
  evaluateTriggeredAlerts,
  LEDGER_UPDATED_EVENT,
  loadPriceAlerts,
  loadTradeLedger,
  savePriceAlerts,
  summarizeTradeLedger,
  type PriceAlertRule,
  type TradeLedgerEntry,
} from '@/engine/game/tradeLedger';
import type { CompanyId } from '@/engine/game/types';
import type { VirtualMarketState } from '@/engine/game/virtualMarket';

interface TradeLedgerAlertsPanelProps {
  market: VirtualMarketState;
  week: number;
  onJumpCompany?: (companyId: CompanyId) => void;
}

const ACTION_BADGE: Record<TradeLedgerEntry['action'], { text: string; cls: string }> = {
  BUY: { text: '做多买入', cls: 'bg-emerald-950 text-emerald-300 border-emerald-500/40' },
  SELL: { text: '止盈卖出', cls: 'bg-amber-950 text-amber-300 border-amber-500/40' },
  ETF: { text: 'ETF篮子', cls: 'bg-cyan-950 text-cyan-300 border-cyan-500/40' },
  SHORT: { text: '融券做空', cls: 'bg-violet-950 text-violet-300 border-violet-500/40' },
  COVER: { text: '平空交割', cls: 'bg-rose-950 text-rose-300 border-rose-500/40' },
};

export const TradeLedgerAlertsPanel: React.FC<TradeLedgerAlertsPanelProps> = ({
  market,
  week,
  onJumpCompany,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const [entries, setEntries] = React.useState<TradeLedgerEntry[]>(() => loadTradeLedger());
  const [alerts, setAlerts] = React.useState<PriceAlertRule[]>(() => loadPriceAlerts());

  const companies = Object.values(market.companies);
  const [pickedCompanyId, setPickedCompanyId] = React.useState<CompanyId>('nvidia');
  const [direction, setDirection] = React.useState<'below' | 'above'>('below');
  const [targetPrice, setTargetPrice] = React.useState<string>(() => {
    const nv = market.companies.nvidia;
    return nv ? String(Math.round(nv.sharePriceRmb * 0.92)) : '250';
  });

  React.useEffect(() => {
    const sync = () => {
      setEntries(loadTradeLedger());
      setAlerts(loadPriceAlerts());
    };
    window.addEventListener(LEDGER_UPDATED_EVENT, sync);
    return () => window.removeEventListener(LEDGER_UPDATED_EVENT, sync);
  }, []);

  const triggered = evaluateTriggeredAlerts(alerts, market);
  const summary = summarizeTradeLedger(entries);

  const handleAddAlert = () => {
    const asset = market.companies[pickedCompanyId];
    const parsed = Math.max(10, Math.round(Number(targetPrice) || 0));
    if (!asset || !Number.isFinite(parsed) || parsed <= 0) return;
    const rule: PriceAlertRule = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      companyId: pickedCompanyId,
      ticker: asset.ticker,
      companyName: asset.name,
      direction,
      targetPriceRmb: parsed,
      createdWeek: week,
    };
    const next = [rule, ...alerts].slice(0, 20);
    setAlerts(next);
    savePriceAlerts(next);
    pixelSfx.coin();
  };

  const handleRemoveAlert = (id: string) => {
    const next = alerts.filter((a) => a.id !== id);
    setAlerts(next);
    savePriceAlerts(next);
    pixelSfx.voiceBlip(420);
  };

  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const csv = buildTradeLedgerCsv(entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-trade-ledger-w${week}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pixelSfx.coin();
  };

  return (
    <div className="space-y-2">
      {/* Live Triggered Target Price Alert Banner */}
      {triggered.length > 0 && (
        <div className="border-2 border-amber-400 bg-amber-950/45 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-black text-amber-200">
              <BellRing className="h-4 w-4 animate-bounce text-amber-300" />
              <span>🔔 目标价预警已触发（{triggered.length} 条）！</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {triggered.map(({ rule, currentPriceRmb }) => (
                <span
                  key={rule.id}
                  className="inline-flex items-center gap-1.5 border border-amber-400/60 bg-slate-950/90 px-2 py-0.5 text-[11px] font-bold text-amber-100"
                >
                  <span>
                    {rule.ticker} 现价 ¥{currentPriceRmb}{' '}
                    {rule.direction === 'below' ? '≤ 抄底价' : '≥ 止盈价'} ¥{rule.targetPriceRmb}
                  </span>
                  {onJumpCompany && (
                    <button
                      type="button"
                      onClick={() => onJumpCompany(rule.companyId)}
                      className="text-cyan-300 underline hover:text-white cursor-pointer"
                    >
                      去大厅
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveAlert(rule.id)}
                    title="消除此提醒"
                    className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Trade Ledger & Target Price Alert Radar Bar */}
      <div className="pixel-panel-dark p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              pixelSfx.voiceBlip(520);
              setExpanded((v) => !v);
            }}
            className="flex flex-wrap items-center gap-2 text-left text-xs font-black text-cyan-200 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-cyan-300" />
            <span>📒 交割流水账本 ({summary.totalTrades} 笔) &amp; 🔔 止盈抄底提醒 ({alerts.length})</span>
            {summary.closedTrades > 0 && (
              <span className="border border-emerald-500/40 bg-emerald-950/50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                平仓胜率 {summary.winRatePct}% · 累计落袋{' '}
                {summary.cumulativeRealizedPnlRmb >= 0 ? '+' : ''}¥
                {summary.cumulativeRealizedPnlRmb.toLocaleString()}
              </span>
            )}
            <span className="text-[10px] font-bold text-slate-400">
              {expanded ? '▲ 收起面板' : '▼ 展开对账单与设价雷达'}
            </span>
          </button>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="pixel-btn-emerald flex items-center gap-1 px-2.5 py-1 text-[11px] font-black cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>导出 Excel 对账单 (.csv)</span>
            </button>
          )}
        </div>

        {expanded && (
          <div className="mt-3 grid gap-3 border-t border-slate-800 pt-3 lg:grid-cols-[1fr_1.4fr]">
            {/* Left: Target Price Alert Creator & Watchlist */}
            <div className="space-y-2 border border-slate-800 bg-slate-950/80 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                <Bell className="h-3.5 w-3.5" />
                设定止盈 / 抄底目标价提醒
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <select
                  value={pickedCompanyId}
                  onChange={(e) => {
                    const cid = e.target.value as CompanyId;
                    setPickedCompanyId(cid);
                    const c = market.companies[cid];
                    if (c) {
                      setTargetPrice(
                        String(Math.round(c.sharePriceRmb * (direction === 'below' ? 0.92 : 1.12)))
                      );
                    }
                  }}
                  className="border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
                >
                  {companies.map((c) => (
                    <option key={c.companyId} value={c.companyId}>
                      {c.ticker} · 现价 ¥{c.sharePriceRmb}
                    </option>
                  ))}
                </select>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as 'below' | 'above')}
                  className="border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
                >
                  <option value="below">📉 跌破等于抄底 (≤)</option>
                  <option value="above">📈 涨破等于止盈 (≥)</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={10}
                  step={5}
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="目标价 RMB"
                  className="w-full border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-amber-200"
                />
                <button
                  type="button"
                  onClick={handleAddAlert}
                  className="pixel-btn-amber flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-xs font-black cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加提醒
                </button>
              </div>

              {alerts.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  暂无盯盘提醒。例：给 NVDA 设一个跌破抄底价，下周算力回调时自动弹窗提醒你捡便宜！
                </p>
              ) : (
                <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                  {alerts.map((a) => {
                    const live = market.companies[a.companyId]?.sharePriceRmb ?? 0;
                    const hit =
                      a.direction === 'below'
                        ? live <= a.targetPriceRmb
                        : live >= a.targetPriceRmb;
                    return (
                      <div
                        key={a.id}
                        className={`flex items-center justify-between border px-2 py-1 text-[11px] ${
                          hit
                            ? 'border-amber-400 bg-amber-950/40 text-amber-200'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300'
                        }`}
                      >
                        <span className="font-mono">
                          <strong>{a.ticker}</strong>{' '}
                          {a.direction === 'below' ? '≤' : '≥'} ¥{a.targetPriceRmb}{' '}
                          <span className="text-[10px] text-slate-400">(现 ¥{live})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAlert(a.id)}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Recent Trade Execution Ledger */}
            <div className="space-y-2 border border-slate-800 bg-slate-950/80 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-cyan-300">
                  最近交割记录（最多保留 80 笔）
                </span>
                {entries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearTradeLedger();
                      pixelSfx.voiceBlip(380);
                    }}
                    className="text-[10px] text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    清空流水
                  </button>
                )}
              </div>

              {entries.length === 0 ? (
                <p className="py-5 text-center text-[11px] text-slate-400">
                  还没有成交记录。在下方买几股 AI 巨头股票、买一篮子 ETF，或在 14 大厂大厅门前证券台下单后，这里会自动记录每一笔交割与盈亏！
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto pr-1">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="sticky top-0 bg-slate-950 text-[10px] text-slate-400">
                      <tr>
                        <th className="py-1">周/时</th>
                        <th className="py-1">类型</th>
                        <th className="py-1">标的</th>
                        <th className="py-1 text-right">量×价</th>
                        <th className="py-1 text-right">实现盈亏</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {entries.slice(0, 30).map((e) => {
                        const badge = ACTION_BADGE[e.action];
                        return (
                          <tr key={e.id} className="text-slate-200">
                            <td className="py-1 text-[10px] text-slate-400">
                              W{e.week} {e.timestamp.slice(0, 5)}
                            </td>
                            <td className="py-1">
                              <span className={`border px-1 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                                {badge.text}
                              </span>
                            </td>
                            <td className="py-1 font-bold text-white">{e.ticker}</td>
                            <td className="py-1 text-right text-slate-300">
                              {e.shares}×¥{e.priceRmb}
                            </td>
                            <td className="py-1 text-right font-bold">
                              {e.realizedPnlRmb === undefined ? (
                                <span className="text-slate-500">建仓</span>
                              ) : (
                                <span
                                  className={
                                    e.realizedPnlRmb >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }
                                >
                                  {e.realizedPnlRmb >= 0 ? '+' : ''}¥
                                  {e.realizedPnlRmb.toLocaleString()}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
