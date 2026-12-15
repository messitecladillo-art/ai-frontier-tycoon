import React from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Building2,
  Cpu,
  Flame,
  Globe,
  Landmark,
  Layers,
  MapPin,
  Radio,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import {
  AI_SECTOR_ETFS,
  computePlayerValuation,
  computeWeeklyPortfolioDividend,
  FUNDING_ROUNDS,
  generateAiMarketSignals,
  getActivePolicyShock,
  getEffectiveRegionPowerMultiplier,
  getGlobalAiMarketCapTrillionUsd,
  getMidLateUnlockStatus,
  getNextWeekForecast,
  getPortfolioSummary,
  GPU_FUTURE_MARGIN_RATE,
  REGION_MIGRATION_FEE_RMB,
  REGIONAL_POLICY_SHOCKS,
  REGIONAL_PROFILES,
  SHORT_WEEKLY_BORROW_RATE,
  WORLD_EPOCHS,
  type ApiProviderId,
  type MarketCamp,
  type RegionId,
} from '@/engine/game/virtualMarket';
import { ALL_COMPANIES, COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, WorldSceneId } from '@/engine/game/types';
import { useGameStore } from '@/store/gameStore';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';
import { EndgameArenaAndNegotiation } from './EndgameArenaAndNegotiation';
import { MarketStressTestPanel } from './MarketStressTestPanel';
import { TradeLedgerAlertsPanel } from './TradeLedgerAlertsPanel';

type MarketTab = 'equities' | 'futures' | 'capital' | 'regions' | 'tokens' | 'advisor' | 'endgame';

const MiniSparkline: React.FC<{ values: number[]; positive: boolean }> = ({ values, positive }) => {
  const pts = values.length >= 2 ? values : [values[0] ?? 100, values[0] ?? 100];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = Math.max(1, max - min);
  const w = 96;
  const h = 28;
  const coords = pts
    .map((v, idx) => {
      const x = (idx / Math.max(1, pts.length - 1)) * (w - 4) + 2;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <polyline
        fill="none"
        stroke={positive ? '#34d399' : '#fb7185'}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={coords}
      />
    </svg>
  );
};

export const GlobalMarketTerminal: React.FC = () => {
  const state = useGameStore();
  const { market, stack, cashRmb, week, completedAppTaskIds, completedLabs, reputation } = state;

  const [activeTab, setActiveTab] = React.useState<MarketTab>('equities');
  const [campFilter, setCampFilter] = React.useState<'all' | MarketCamp>('all');
  const [sortBy, setSortBy] = React.useState<'default' | 'holdings' | 'gainers' | 'valuation'>('default');

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      useGameStore.getState().setActiveView('world');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const epoch = WORLD_EPOCHS[market.epochIndex] ?? WORLD_EPOCHS[0];
  const globalCapT = getGlobalAiMarketCapTrillionUsd(market);
  const portfolio = getPortfolioSummary(market);
  const preview = previewWeeklyEconomics(state);
  const completedLabsCount = Object.values(completedLabs).filter(Boolean).length;
  const valuation = computePlayerValuation({
    weeklyRevenueRmb: preview.revenueRmb,
    cashRmb,
    ownedGpuIds: stack.ownedGpuIds,
    completedTasksCount: completedAppTaskIds.length,
    completedLabsCount,
    reputation,
    market,
  });
  const activePolicy = getActivePolicyShock(market);
  const forecast = getNextWeekForecast(week);
  const unlockStatus = getMidLateUnlockStatus({
    week,
    ownedGpuIds: stack.ownedGpuIds,
    isOom: stack.isOom,
    completedTasksCount: completedAppTaskIds.length,
    completedLabsCount,
    completedRoundsCount: market.capital.completedRounds.length,
    ownModelLaunched: market.ownModel.launched,
  });
  const aiSignals = generateAiMarketSignals({
    week,
    cashRmb,
    ownedGpuIds: stack.ownedGpuIds,
    deployMode: stack.deployMode,
    completedTasksCount: completedAppTaskIds.length,
    completedLabsCount,
    valuationRmb: valuation.totalValuationRmb,
    market,
  });

  const totalUnrealizedPnl =
    portfolio.unrealizedPnlRmb +
    portfolio.shortUnrealizedPnlRmb +
    portfolio.futuresUnrealizedPnlRmb;
  const totalCapitalAllocated =
    portfolio.totalMarketValueRmb +
    portfolio.shortCollateralRmb +
    portfolio.shortUnrealizedPnlRmb +
    portfolio.futuresMarginRmb +
    portfolio.futuresUnrealizedPnlRmb;

  const companyList = Object.values(market.companies)
    .filter((c) => campFilter === 'all' || c.camp === campFilter)
    .sort((a, b) => {
      if (sortBy === 'holdings') {
        const ha =
          (market.portfolio[a.companyId]?.shares ?? 0) +
          (market.shortPositions[a.companyId]?.shares ?? 0);
        const hb =
          (market.portfolio[b.companyId]?.shares ?? 0) +
          (market.shortPositions[b.companyId]?.shares ?? 0);
        return hb - ha;
      }
      if (sortBy === 'gainers') return b.weeklyChangePct - a.weeklyChangePct;
      if (sortBy === 'valuation') return b.valuationBillionUsd - a.valuationBillionUsd;
      return 0;
    });

  const jumpToCompany = (cid: CompanyId) => {
    state.enterScene(cid as WorldSceneId);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-5">
      {/* Top Bar */}
      <header className="pixel-panel-cyan flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => state.setActiveView('world')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-black text-slate-100 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            返回像素街区
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-pixel bg-cyan-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                GLOBAL AI EXCHANGE · V6
              </span>
              <h1 className="text-lg font-black text-white">全球智算文明 · 全真金融与算力交易所</h1>
              {market.capital.ipoCompleted && (
                <span className="font-pixel bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                  🦄 IPO 上市独角兽
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-cyan-200/80">
              多空股权交易 · 4 周 GPU 算力期货 · 一级 VC 融资与算力贷 · 三大区能源/主权套利 · AI 量化首席顾问
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-right font-mono">
          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">可用现金</div>
            <div className="text-sm font-black text-amber-400">¥{cashRmb.toLocaleString()}</div>
          </div>
          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">多空/期货资产</div>
            <div className="text-sm font-black text-cyan-300">
              ¥{Math.max(0, totalCapitalAllocated).toLocaleString()}
            </div>
          </div>
          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">本公司实时估值</div>
            <div className="text-sm font-black text-violet-300">
              ¥{(valuation.totalValuationRmb / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">算力贷负债</div>
            <div
              className={`text-sm font-black ${
                market.capital.gpuLoanPrincipalRmb > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              ¥{market.capital.gpuLoanPrincipalRmb.toLocaleString()}
            </div>
          </div>
        </div>
      </header>

      {/* Active Geopolitics / Policy Shock Banner */}
      {activePolicy && (
        <div className="pixel-panel-amber flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="bg-amber-950 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
              地缘与能源冲击 · {activePolicy.tag}
            </span>
            <strong className="text-white">{activePolicy.headline}</strong>
          </div>
          <span className="text-amber-200/90">{activePolicy.detail}</span>
        </div>
      )}

      {/* Macro Worldview Epoch Banner + 5 Gauges */}
      <section className="pixel-panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Globe className="h-4 w-4 text-amber-400" />
              <span className="font-pixel bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {epoch.code} · {epoch.timeframe}
              </span>
              <h2 className="text-base font-black text-white">{epoch.title}</h2>
              <span className="font-mono text-xs text-slate-400">
                第 {week} 周 · 机房：{REGIONAL_PROFILES[market.datacenterRegion].hubLabel}
              </span>
            </div>
            <p className="text-xs font-bold text-cyan-100">{epoch.headline}</p>
            <div className="border-l-2 border-cyan-400 bg-cyan-950/25 px-3 py-1.5 text-xs text-cyan-100">
              <strong className="text-cyan-300">📡 下周华尔街供应链前瞻（置信度 {forecast.confidencePct}%）：</strong>
              {forecast.headline} → <span className="text-amber-300">{forecast.suggestedPlay}</span>
            </div>
          </div>

          {/* 4-Epoch Timeline */}
          <div className="grid w-full grid-cols-2 gap-1.5 sm:w-80">
            {WORLD_EPOCHS.map((ep) => {
              const active = ep.index === market.epochIndex;
              const passed = ep.index < market.epochIndex;
              return (
                <div
                  key={ep.code}
                  className={`border px-2.5 py-1.5 text-[11px] ${
                    active
                      ? 'border-amber-400 bg-amber-950/40 text-amber-200'
                      : passed
                      ? 'border-emerald-700/70 bg-emerald-950/25 text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-500'
                  }`}
                >
                  <div className="font-pixel text-[9px]">{ep.code}</div>
                  <div className="mt-0.5 truncate font-bold">{ep.title}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5 Macro Gauges */}
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="pixel-panel-dark p-2.5">
            <div className="text-[10px] text-slate-400">14 巨头虚拟总市值</div>
            <div className="font-mono mt-0.5 text-base font-black text-white">${globalCapT}T</div>
            <div className="text-[10px] text-cyan-300">开源渗透率 {market.openSourceSharePct}%</div>
          </div>
          <div className="pixel-panel-dark p-2.5">
            <div className="text-[10px] text-slate-400">全球算力紧缺指数</div>
            <div className="font-mono mt-0.5 flex items-baseline gap-2 text-base font-black text-lime-300">
              <span>{market.globalComputeIndex}</span>
              <span className="text-[11px] text-slate-400">显卡×{market.gpuSpotMultiplier}</span>
            </div>
            <div className="text-[10px] text-slate-400">
              当前大区电费 ×{getEffectiveRegionPowerMultiplier(market)}
            </div>
          </div>
          <div className="pixel-panel-dark p-2.5">
            <div className="text-[10px] text-slate-400">Token 均价 & 杰文斯需求</div>
            <div className="font-mono mt-0.5 flex items-baseline gap-2 text-base font-black text-cyan-300">
              <span>¥{market.tokenPriceIndexRmb}</span>
              <span className="text-[10px] text-emerald-300">{market.jevonsDemandMultiplier}×</span>
            </div>
            <div className="text-[10px] text-slate-400">监管审查指数 {market.regulationPressure}/100</div>
          </div>
          <div className="pixel-panel-dark p-2.5">
            <div className="text-[10px] text-slate-400">二级市场多空/期货总盈亏</div>
            <div
              className={`font-mono mt-0.5 text-base font-black ${
                totalUnrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {totalUnrealizedPnl >= 0 ? '+' : ''}¥{totalUnrealizedPnl.toLocaleString()}
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              已落袋 {market.realizedTradingProfitRmb >= 0 ? '+' : ''}¥
              {market.realizedTradingProfitRmb.toLocaleString()}
            </div>
          </div>
          <div className="pixel-panel-dark p-2.5">
            <div className="text-[10px] text-slate-400">我的公司估值 / 持股</div>
            <div className="font-mono mt-0.5 text-base font-black text-violet-300">
              ¥{(valuation.totalValuationRmb / 10000).toFixed(1)}万
            </div>
            <div className="font-mono text-[10px] text-amber-300">
              ARR {valuation.arrMultiple}× · 占股 {market.capital.founderEquityPct}%
            </div>
          </div>
        </div>

        {/* Wall-Street Portfolio Asset Allocation & Risk Exposure Bar */}
        {(() => {
          const buckets = [
            { label: '现金储备', val: Math.max(0, cashRmb), color: '#fbbf24' },
            { label: '多头股票/ETF', val: Math.max(0, portfolio.totalMarketValueRmb), color: '#34d399' },
            { label: '空单保证金', val: Math.max(0, portfolio.shortCollateralRmb), color: '#fb7185' },
            { label: 'GPU 期货保证金', val: Math.max(0, portfolio.futuresMarginRmb), color: '#38bdf8' },
            { label: '自有算力硬件', val: Math.max(0, valuation.hardwareNavRmb), color: '#a78bfa' },
          ];
          const totalGross = Math.max(1, buckets.reduce((s, b) => s + b.val, 0));
          const cashPct = Math.round((buckets[0].val / totalGross) * 100);
          return (
            <div className="mt-3 border-t border-slate-800/80 pt-2.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="font-bold text-slate-300">
                  📊 总资产配置透视（总敞口 ¥{Math.round(totalGross).toLocaleString()}）
                </span>
                <span className={cashPct < 15 ? 'font-bold text-rose-400' : 'text-emerald-300'}>
                  现金安全垫 {cashPct}% {cashPct < 15 ? '⚠️ 仓位过重注意流动性！' : '· 流动性健康'}
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden border border-slate-700 bg-slate-950">
                {buckets.map((b) => {
                  const pct = (b.val / totalGross) * 100;
                  if (pct < 0.5) return null;
                  return (
                    <div
                      key={b.label}
                      title={`${b.label}: ¥${Math.round(b.val).toLocaleString()} (${pct.toFixed(1)}%)`}
                      style={{ width: `${pct}%`, backgroundColor: b.color }}
                      className="h-full transition-all"
                    />
                  );
                })}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[10px] text-slate-400">
                {buckets.map((b) => (
                  <span key={b.label} className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2" style={{ backgroundColor: b.color }} />
                    <span>
                      {b.label} {Math.round((b.val / totalGross) * 100)}%
                    </span>
                  </span>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Wave 23: Personal Trade Execution Ledger & Target Price Alert Radar */}
      <TradeLedgerAlertsPanel market={market} week={week} onJumpCompany={jumpToCompany} />

      {/* 6 Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'equities' as const, label: '📈 多空股权交易 (14巨头)', icon: TrendingUp },
          {
            id: 'futures' as const,
            label: `📜 算力期货与显卡出租${market.gpuFutures.length > 0 ? ` (${market.gpuFutures.length})` : ''}`,
            icon: Cpu,
          },
          {
            id: 'capital' as const,
            label: `🦄 一级融资、估值与算力贷 (${market.capital.completedRounds.length}/4)`,
            icon: Landmark,
          },
          { id: 'regions' as const, label: '🌍 跨区地缘能源套利', icon: MapPin },
          { id: 'tokens' as const, label: '🔌 Token 现货与多模型路由', icon: Radio },
          {
            id: 'advisor' as const,
            label: `🤖 AI 量化首席顾问 (${aiSignals.length})`,
            icon: Bot,
          },
          {
            id: 'endgame' as const,
            label: market.ownModel.launched
              ? `🏆 第15大厂商 · Arena #${market.ownModel.arenaRank}`
              : unlockStatus.ownModelUnlocked
              ? '🏆 发布自研模型与谈判（已解锁！）'
              : unlockStatus.negotiationUnlocked
              ? '🏆 大佬谈判室 & 第15厂商（中期）'
              : '🔒 中后期·谈判与自研模型',
            icon: Trophy,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer ${
                active ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: LONG & SHORT 14 AI GIANTS ================= */}
      {activeTab === 'equities' && (
        <section className="space-y-3">
          <div className="pixel-panel flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: '全部 14 家' },
                  { id: 'compute', label: '算力基建' },
                  { id: 'closed_frontier', label: '闭源旗舰' },
                  { id: 'open_weight', label: '开源先驱' },
                  { id: 'multimodal_agent', label: '多模态与Agent' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCampFilter(f.id)}
                  className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    campFilter === f.id ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'default', label: '默认' },
                  { id: 'holdings', label: '持仓优先' },
                  { id: 'gainers', label: '涨幅榜' },
                  { id: 'valuation', label: '估值榜' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortBy(s.id)}
                  className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
                    sortBy === s.id ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bloomberg-Style 4-Sector Normalized AI Bellwether Macro Chart */}
          {(() => {
            const bellwethers: Array<{ id: CompanyId; label: string; color: string }> = [
              { id: 'nvidia', label: 'NVDA 算力基建', color: '#84cc16' },
              { id: 'openai', label: 'OAI 闭源旗舰', color: '#e2e8f0' },
              { id: 'deepseek', label: 'DSPK 开源效率', color: '#38bdf8' },
              { id: 'minimax', label: 'MMAX 多模态', color: '#fb7185' },
            ];
            const series = bellwethers.map((b) => {
              const hist = market.companies[b.id]?.priceHistory ?? [100];
              const base = hist[0] || 100;
              const norm = hist.map((p) => Number(((p / base) * 100).toFixed(1)));
              return { ...b, norm: norm.length >= 2 ? norm : [100, norm[0] ?? 100] };
            });
            const allVals = series.flatMap((s) => s.norm);
            const minV = Math.min(90, ...allVals);
            const maxV = Math.max(115, ...allVals);
            const span = Math.max(1, maxV - minV);
            const W = 720;
            const H = 104;

            return (
              <div className="pixel-panel-dark p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-black text-cyan-300">
                    📊 全球 AI 四大阵营风向标走势图（W1 = 100 基准归一化对比 · 支持做多 &amp; 融券做空 {(SHORT_WEEKLY_BORROW_RATE * 100).toFixed(1)}%/周）
                  </span>
                  <div className="flex flex-wrap gap-3 font-mono text-[10px]">
                    {series.map((s) => {
                      const latest = s.norm[s.norm.length - 1];
                      const diff = (latest - 100).toFixed(1);
                      return (
                        <span key={s.id} style={{ color: s.color }} className="font-bold">
                          ● {s.label} ({Number(diff) >= 0 ? '+' : ''}
                          {diff}%)
                        </span>
                      );
                    })}
                  </div>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full overflow-visible">
                  <line
                    x1={10}
                    y1={H - 12 - ((100 - minV) / span) * (H - 22)}
                    x2={W - 10}
                    y2={H - 12 - ((100 - minV) / span) * (H - 22)}
                    stroke="rgba(148,163,184,0.28)"
                    strokeDasharray="4 4"
                  />
                  {series.map((s) => {
                    const pts = s.norm
                      .map((v, i) => {
                        const x = 14 + (i / Math.max(1, s.norm.length - 1)) * (W - 28);
                        const y = H - 12 - ((v - minV) / span) * (H - 22);
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <polyline
                        key={s.id}
                        fill="none"
                        stroke={s.color}
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        points={pts}
                      />
                    );
                  })}
                </svg>
              </div>
            );
          })()}

          {/* One-Click AI Sector ETF Baskets + Weekly Dividend Yield Banner */}
          {(() => {
            const estDiv = computeWeeklyPortfolioDividend(market);
            return (
              <div className="pixel-panel-dark space-y-2.5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-emerald-300">
                    🧺 懒人分散定投 · 全球 AI 主题 ETF 指数篮子（一键等权买入成分股）
                  </span>
                  <span className="font-mono text-[11px] text-amber-300">
                    💰 当前持股预计每周股息分红：+¥{estDiv.dividendRmb.toLocaleString()} ({estDiv.payingCount} 家派息)
                  </span>
                </div>
                <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                  {AI_SECTOR_ETFS.map((etf) => {
                    const avgChg =
                      etf.constituents.reduce(
                        (s, cid) => s + (market.companies[cid]?.weeklyChangePct ?? 0),
                        0
                      ) / etf.constituents.length;
                    return (
                      <div
                        key={etf.id}
                        className="flex flex-col justify-between border border-slate-700/80 bg-[#0b1021] p-2.5"
                        style={{ borderTopColor: etf.accent, borderTopWidth: 2 }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-pixel text-[10px] font-black" style={{ color: etf.accent }}>
                              {etf.ticker} · {etf.name}
                            </span>
                            <span
                              className={`font-mono text-[10px] font-bold ${
                                avgChg >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {avgChg >= 0 ? '+' : ''}
                              {avgChg.toFixed(1)}%
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] leading-snug text-slate-400">{etf.tagline}</p>
                        </div>
                        <div className="mt-2 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => state.buyAiEtfBasket(etf.id, 5000)}
                            className="pixel-btn-emerald flex-1 py-1 text-[10px] font-black cursor-pointer"
                          >
                            定投 ¥5,000
                          </button>
                          <button
                            type="button"
                            onClick={() => state.buyAiEtfBasket(etf.id, 20000)}
                            className="pixel-btn-amber flex-1 py-1 text-[10px] font-black cursor-pointer"
                          >
                            重仓 ¥20,000
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <div className="grid gap-3 md:grid-cols-2">
            {companyList.map((asset) => {
              const scene = COMPANY_SCENES[asset.companyId];
              const holding = market.portfolio[asset.companyId];
              const shortPos = market.shortPositions[asset.companyId];
              const longShares = holding?.shares ?? 0;
              const shortShares = shortPos?.shares ?? 0;
              const longPnl =
                longShares > 0
                  ? Math.round((asset.sharePriceRmb - holding!.avgCostRmb) * longShares)
                  : 0;
              const shortPnl =
                shortShares > 0
                  ? Math.round((shortPos!.entryPriceRmb - asset.sharePriceRmb) * shortShares)
                  : 0;
              const isUp = asset.weeklyChangePct >= 0;

              return (
                <div
                  key={asset.companyId}
                  className={`flex flex-col justify-between gap-3 p-3.5 ${
                    longShares > 0
                      ? 'pixel-panel-emerald'
                      : shortShares > 0
                      ? 'pixel-panel-crimson'
                      : 'pixel-panel'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="pixel-panel-dark flex h-14 w-14 shrink-0 items-center justify-center">
                        <PixelSpritePortrait character={scene.npcSprite} size={52} animateWalk />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="font-pixel px-1.5 py-0.5 text-[10px] font-black text-slate-950"
                            style={{ backgroundColor: scene.accentColor }}
                          >
                            {asset.ticker}
                          </span>
                          <h3 className="text-sm font-black text-white">{asset.name}</h3>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="bg-slate-800 px-1.5 py-0.5 text-slate-300">
                            {asset.region}
                          </span>
                          <span className="bg-cyan-950 px-1.5 py-0.5 text-cyan-300">
                            {asset.campLabel}
                          </span>
                          <span className="bg-amber-950/70 px-1.5 py-0.5 text-amber-200">
                            {asset.driverTag}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{asset.catalystNote}</p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono">
                      <div className="text-base font-black text-white">
                        ¥{asset.sharePriceRmb.toLocaleString()}
                      </div>
                      <div
                        className={`flex items-center justify-end gap-0.5 text-xs font-bold ${
                          isUp ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isUp ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        <span>
                          {isUp ? '+' : ''}
                          {asset.weeklyChangePct}%
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        估值 ${asset.valuationBillionUsd}B
                      </div>
                    </div>
                  </div>

                  {/* Position Summary & Sparkline */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
                    <div className="flex items-center gap-3">
                      <MiniSparkline values={asset.priceHistory} positive={isUp} />
                      <div className="space-y-0.5 font-mono text-[11px]">
                        {longShares > 0 && (
                          <div className="text-emerald-200">
                            多单 <strong>{longShares}</strong> 股 (均¥{holding!.avgCostRmb}){' '}
                            <span className={longPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {longPnl >= 0 ? '+' : ''}¥{longPnl.toLocaleString()}
                            </span>
                          </div>
                        )}
                        {shortShares > 0 && (
                          <div className="text-rose-200">
                            空单 <strong>{shortShares}</strong> 股 (均¥{shortPos!.entryPriceRmb}){' '}
                            <span className={shortPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {shortPnl >= 0 ? '+' : ''}¥{shortPnl.toLocaleString()}
                            </span>
                          </div>
                        )}
                        {longShares === 0 && shortShares === 0 && (
                          <span className="text-slate-500">空仓观望中</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => state.buyCompanyShares(asset.companyId, 1)}
                        className="pixel-btn-emerald px-2 py-1 text-[11px] font-black cursor-pointer"
                      >
                        多×1
                      </button>
                      <button
                        type="button"
                        onClick={() => state.buyCompanyShares(asset.companyId, 5)}
                        className="pixel-btn-cyan px-2 py-1 text-[11px] font-black cursor-pointer"
                      >
                        多×5
                      </button>
                      {longShares > 0 && (
                        <button
                          type="button"
                          onClick={() => state.sellCompanyShares(asset.companyId, longShares)}
                          className="pixel-btn-amber px-2 py-1 text-[11px] font-black cursor-pointer"
                        >
                          平多
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => state.shortCompanyShares(asset.companyId, 2)}
                        className="pixel-btn border-rose-500/70 px-2 py-1 text-[11px] font-black text-rose-300 cursor-pointer"
                      >
                        空×2
                      </button>
                      {shortShares > 0 && (
                        <button
                          type="button"
                          onClick={() => state.coverShortShares(asset.companyId, shortShares)}
                          className="pixel-btn-amber px-2 py-1 text-[11px] font-black cursor-pointer"
                        >
                          平空
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => jumpToCompany(asset.companyId)}
                        className="pixel-btn flex items-center gap-0.5 px-1.5 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= TAB 2: GPU COMPUTE FUTURES, SPOT & LEASING ================= */}
      {activeTab === 'futures' && (
        <section className="space-y-4">
          <div className="pixel-panel-amber flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-300" />
                <h3 className="text-sm font-black text-white">
                  算力期货对冲 & 闲置 GPU 并网出租（Compute Futures & Leasing）
                </h3>
              </div>
              <p className="text-xs text-slate-200">
                只需缴纳 <strong>{GPU_FUTURE_MARGIN_RATE * 100}% 保证金</strong> 即可锁定未来 4 周的 GPU 现货交割价！芯片涨价时既可<strong>现金平仓赚取 4 倍杠杆价差</strong>，也可<strong>按锁定低价实物提卡</strong>避开缺货溢价！
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={state.toggleLeaseIdleGpu}
                className={`px-3.5 py-2 text-xs font-black cursor-pointer ${
                  market.leaseIdleGpu ? 'pixel-btn-emerald' : 'pixel-btn-amber'
                }`}
              >
                {market.leaseIdleGpu ? '⚡ 闲置显卡并网中（点此暂停）' : '开启闲置显卡并网出租'}
              </button>
              <button
                type="button"
                onClick={() => state.enterScene('nvidia')}
                className="pixel-btn-cyan px-3.5 py-2 text-xs font-black cursor-pointer"
              >
                绿厂找老黄买现货 →
              </button>
            </div>
          </div>

          {/* Open Futures Contracts Book */}
          {market.gpuFutures.length > 0 && (
            <div className="pixel-panel-cyan p-4">
              <h4 className="mb-2.5 text-sm font-black text-white">
                📜 我的在途 GPU 算力多头期货合约（{market.gpuFutures.length} 笔）
              </h4>
              <div className="grid gap-2.5 md:grid-cols-2">
                {market.gpuFutures.map((fut) => {
                  const q = market.gpuQuotes.find((g) => g.gpuId === fut.gpuId);
                  const spot = q?.spotPriceRmb ?? fut.strikePriceRmb;
                  const pnl = Math.round((spot - fut.strikePriceRmb) * fut.contracts);
                  const remainingBalance = Math.max(0, fut.strikePriceRmb - fut.marginLockedRmb);
                  return (
                    <div key={fut.id} className="pixel-panel-dark flex flex-col justify-between gap-2 p-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-xs font-black text-white">
                            {fut.gpuName} × {fut.contracts} 手多单
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">
                            锁定价 ¥{fut.strikePriceRmb.toLocaleString()} · 现价 ¥{spot.toLocaleString()} · W{fut.expiryWeek} 到期
                          </div>
                        </div>
                        <span
                          className={`font-mono text-sm font-black ${
                            pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {pnl >= 0 ? '+' : ''}¥{pnl.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
                        <span className="font-mono text-[11px] text-cyan-300">
                          已冻保证金 ¥{fut.marginLockedRmb.toLocaleString()}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => state.closeGpuFuture(fut.id)}
                            className="pixel-btn-amber px-2.5 py-1 text-[11px] font-black cursor-pointer"
                          >
                            现金平仓
                          </button>
                          {fut.contracts === 1 && !stack.ownedGpuIds.includes(fut.gpuId) && (
                            <button
                              type="button"
                              onClick={() => state.exerciseGpuFuture(fut.id)}
                              className="pixel-btn-emerald px-2.5 py-1 text-[11px] font-black cursor-pointer"
                            >
                              按锁价提卡 (补¥{remainingBalance.toLocaleString()})
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4 GPU Spot + Futures Cards */}
          <div className="grid gap-3 md:grid-cols-2">
            {market.gpuQuotes.map((q) => {
              const owned = stack.ownedGpuIds.includes(q.gpuId);
              const isActivePrimary =
                stack.deployMode === 'local_gpu' && stack.activeGpuId === q.gpuId;
              const marginNeeded = Math.round(q.spotPriceRmb * GPU_FUTURE_MARGIN_RATE);
              return (
                <div
                  key={q.gpuId}
                  className={`flex flex-col justify-between gap-3 p-4 ${
                    owned ? 'pixel-panel-emerald' : 'pixel-panel'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-lime-300">{q.vramGB}GB VRAM</span>
                        <h4 className="text-sm font-black text-white">{q.name}</h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-black ${
                          q.supplyStatus === '紧缺抢购'
                            ? 'bg-rose-950 text-rose-300'
                            : q.supplyStatus === '渠道促销'
                            ? 'bg-cyan-950 text-cyan-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {q.supplyStatus}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
                      <div className="pixel-panel-dark p-2.5">
                        <div className="text-[10px] text-slate-400">当前现货报价</div>
                        <div className="text-sm font-black text-white">
                          ¥{q.spotPriceRmb.toLocaleString()}
                        </div>
                        <div
                          className={`text-[10px] ${
                            q.weeklyChangePct >= 0 ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          周波动 {q.weeklyChangePct >= 0 ? '+' : ''}
                          {q.weeklyChangePct}% (基准 ¥{q.basePriceRmb.toLocaleString()})
                        </div>
                      </div>
                      <div className="pixel-panel-dark p-2.5">
                        <div className="text-[10px] text-slate-400">云时租 / 闲时并网周收益</div>
                        <div className="text-sm font-black text-amber-300">
                          ¥{q.hourlyCloudRentRmb}/时
                        </div>
                        <div className="text-[10px] text-emerald-300">
                          并网闲时 +¥{q.weeklyIdleLeaseYieldRmb.toLocaleString()}/周
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-xs">
                    <span className="font-mono text-slate-300">
                      二手回收 <strong className="text-amber-300">¥{q.resaleValueRmb.toLocaleString()}</strong>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => state.openGpuFuture(q.gpuId, 1)}
                        className="pixel-btn-cyan px-2.5 py-1 text-[11px] font-black cursor-pointer"
                      >
                        开 4 周多头期货 (保证金 ¥{marginNeeded.toLocaleString()})
                      </button>
                      {owned && (
                        <button
                          type="button"
                          onClick={() => state.sellOwnedGpu(q.gpuId)}
                          className="pixel-btn px-2 py-1 text-[11px] font-bold text-rose-300 cursor-pointer"
                        >
                          {isActivePrimary ? '卖主力卡' : '二手变现'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= TAB 3: PRIMARY VC MARKET, VALUATION & GPU LOAN ================= */}
      {activeTab === 'capital' && (
        <section className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Valuation Breakdown */}
            <div className="pixel-panel space-y-3 p-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-violet-400" />
                  <h3 className="text-sm font-black text-white">本公司实时投后估值模型</h3>
                </div>
                <span className="font-mono text-xs font-bold text-violet-300">
                  ARR {valuation.arrMultiple}×
                </span>
              </div>

              <div className="pixel-panel-dark p-3.5 text-center">
                <div className="text-[11px] text-slate-400">当前机构评估估值 (Post-Money)</div>
                <div className="font-mono mt-1 text-2xl font-black text-violet-300">
                  ¥{valuation.totalValuationRmb.toLocaleString()}
                </div>
                <div className="mt-1 flex justify-center gap-3 font-mono text-[11px]">
                  <span className="text-amber-300">
                    创始人持股 {market.capital.founderEquityPct}%
                  </span>
                  <span className="text-emerald-300">
                    身价 ¥{valuation.founderStakeValueRmb.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>年化合同 ARR 估值贡献</span>
                  <span className="text-emerald-300">¥{valuation.arrValueRmb.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>自有 GPU 算力重资产溢价 (1.4×)</span>
                  <span className="text-lime-300">
                    ¥{Math.round(valuation.hardwareNavRmb * 1.4).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>大厂任务 + CS336 技术壁垒与口碑</span>
                  <span className="text-cyan-300">¥{valuation.techIpPremiumRmb.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>累计机构融资到账</span>
                  <span className="text-amber-300">
                    ¥{market.capital.totalRaisedRmb.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* GPU-Backed Credit Line (CoreWeave Style) */}
              <div className="border-t border-slate-800 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                    <Scale className="h-4 w-4" />
                    CoreWeave 式「算力抵押贷」授信通道
                  </span>
                  <span className="font-mono text-[11px] text-cyan-300">
                    周息 {(market.capital.weeklyLoanInterestRate * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  买卡或通关原理实验台可提升授信上限！借入资金立刻买 A100/H100 跑私有大单+并网出租，利润远超利息。
                </p>
                <div className="mt-2 flex justify-between font-mono text-xs">
                  <span className="text-slate-300">
                    已借 <strong className="text-rose-300">¥{market.capital.gpuLoanPrincipalRmb.toLocaleString()}</strong>
                  </span>
                  <span className="text-slate-300">
                    总额度 <strong className="text-emerald-300">¥{valuation.maxGpuLoanLimitRmb.toLocaleString()}</strong>
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => state.borrowGpuLoan(20000)}
                    className="pixel-btn-amber px-2.5 py-1.5 text-xs font-black cursor-pointer"
                  >
                    借 ¥20,000
                  </button>
                  <button
                    type="button"
                    onClick={() => state.borrowGpuLoan(50000)}
                    className="pixel-btn-cyan px-2.5 py-1.5 text-xs font-black cursor-pointer"
                  >
                    借 ¥50,000
                  </button>
                  {market.capital.gpuLoanPrincipalRmb > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => state.repayGpuLoan(20000)}
                        className="pixel-btn-emerald px-2.5 py-1.5 text-xs font-black cursor-pointer"
                      >
                        还 ¥20,000
                      </button>
                      <button
                        type="button"
                        onClick={() => state.repayGpuLoan(market.capital.gpuLoanPrincipalRmb)}
                        className="pixel-btn px-2.5 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
                      >
                        一键结清
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 4 Primary VC Rounds -> IPO */}
            <div className="space-y-3 lg:col-span-7">
              <div className="pixel-panel p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-400" />
                    <h3 className="text-sm font-black text-white">
                      一级资本市场 · 从天使轮到敲钟 IPO 融资路演
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    任务+实验里程碑：{completedAppTaskIds.length + completedLabsCount}
                    {market.negotiation.vcDilutionDiscountPct > 0 && (
                      <strong className="ml-2 text-emerald-300">
                        🤝 已谈妥稀释 -{market.negotiation.vcDilutionDiscountPct}%
                      </strong>
                    )}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {FUNDING_ROUNDS.map((round) => {
                    const done = market.capital.completedRounds.includes(round.id);
                    const valOk = valuation.totalValuationRmb >= round.minValuationRmb;
                    const mileOk =
                      completedAppTaskIds.length + completedLabsCount >= round.minTasksOrLabs;
                    const eligible = !done && valOk && mileOk;

                    return (
                      <div
                        key={round.id}
                        className={`flex flex-col justify-between gap-3 p-3.5 ${
                          done
                            ? 'pixel-panel-emerald'
                            : eligible
                            ? 'pixel-panel-amber'
                            : 'pixel-panel-dark'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[11px] font-bold text-amber-300">
                                {round.investorName}
                              </div>
                              <h4 className="text-sm font-black text-white">{round.title}</h4>
                            </div>
                            <span className="font-mono shrink-0 text-xs font-black text-emerald-300">
                              +¥{round.raiseCashRmb.toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                            {round.pitchHook}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
                            <span
                              className={`px-1.5 py-0.5 ${
                                valOk ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
                              }`}
                            >
                              需估值 ≥¥{(round.minValuationRmb / 10000).toFixed(0)}万
                            </span>
                            <span
                              className={`px-1.5 py-0.5 ${
                                mileOk
                                  ? 'bg-emerald-950 text-emerald-300'
                                  : 'bg-rose-950 text-rose-300'
                              }`}
                            >
                              需里程碑 ≥{round.minTasksOrLabs}
                            </span>
                            <span className="bg-slate-800 px-1.5 py-0.5 text-slate-300">
                              稀释 {round.dilutionPct}% 股权
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={done}
                          onClick={() => state.pitchFundingRound(round.id)}
                          className={`w-full py-1.5 text-xs font-black cursor-pointer ${
                            done
                              ? 'pixel-btn text-emerald-300 opacity-75'
                              : eligible
                              ? 'pixel-btn-amber'
                              : 'pixel-btn text-slate-400'
                          }`}
                        >
                          {done
                            ? '✓ 已完成交割'
                            : eligible
                            ? `签署 TS 交割 (+¥${round.raiseCashRmb.toLocaleString()})`
                            : '未达标（点击查看进度）'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 4: CROSS-REGION ENERGY & GEOPOLITICAL ARBITRAGE ================= */}
      {activeTab === 'regions' && (
        <section className="space-y-4">
          <div className="pixel-panel-cyan p-3.5 text-xs leading-relaxed text-cyan-100">
            <strong>🌍 真实 AI 基础设施套利（能源 × 出口管制 × 数据主权）：</strong>
            真实全球算力巨头都在做跨区布局——<strong>东区绿电电价仅西区 1/3</strong>；<strong>先锋区欧洲水电</strong>自带 AI Act 主权合规高溢价（+16% 私有/干净合同营收）；而<strong>西区硅谷</strong>虽然电贵，却是全球芯片直发与前沿资本中心。随时可花 ¥{REGION_MIGRATION_FEE_RMB.toLocaleString()} 一键跨区迁移你的 GPU 机柜！
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            {(['east', 'west', 'frontier'] as RegionId[]).map((rid) => {
              const prof = REGIONAL_PROFILES[rid];
              const isCurrent = market.datacenterRegion === rid;
              const livePowerMult = getEffectiveRegionPowerMultiplier(market, rid);

              return (
                <div
                  key={rid}
                  className={`flex flex-col justify-between gap-3 p-4 ${
                    isCurrent ? 'pixel-panel-emerald' : 'pixel-panel'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-pixel text-[10px] text-cyan-300">{prof.hubLabel}</span>
                        <h3 className="mt-0.5 text-sm font-black text-white">{prof.name}</h3>
                      </div>
                      {isCurrent && (
                        <span className="bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                          当前机房
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                      <div className="pixel-panel-dark p-2 text-center">
                        <div className="text-[9px] text-slate-400">工业电价</div>
                        <div className="font-black text-amber-300">¥{prof.electricityRmbPerKwh}/度</div>
                      </div>
                      <div className="pixel-panel-dark p-2 text-center">
                        <div className="text-[9px] text-slate-400">实时电费倍率</div>
                        <div
                          className={`font-black ${
                            livePowerMult <= 0.85
                              ? 'text-emerald-300'
                              : livePowerMult >= 1.15
                              ? 'text-rose-300'
                              : 'text-white'
                          }`}
                        >
                          ×{livePowerMult}
                        </div>
                      </div>
                      <div className="pixel-panel-dark p-2 text-center">
                        <div className="text-[9px] text-slate-400">主权合规加成</div>
                        <div className="font-black text-cyan-300">
                          {rid === 'frontier' ? `+${prof.complianceRevenueBonusPct}%` : '标准'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <p className="text-emerald-200">
                        <strong>优势：</strong>
                        {prof.pros}
                      </p>
                      <p className="text-rose-200/80">
                        <strong>痛点：</strong>
                        {prof.cons}
                      </p>
                      {prof.carbonTaxRmbPerGpu > 0 && (
                        <div className="font-mono text-[11px] text-slate-400">
                          区域碳税：¥{prof.carbonTaxRmbPerGpu}/卡·周
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => state.migrateDatacenterRegion(rid)}
                    className={`w-full py-2 text-xs font-black cursor-pointer ${
                      isCurrent ? 'pixel-btn text-emerald-300 opacity-75' : 'pixel-btn-cyan'
                    }`}
                  >
                    {isCurrent
                      ? '✓ 机柜已部署于此大区'
                      : `迁移机柜至此大区 (一次性 ¥${REGION_MIGRATION_FEE_RMB.toLocaleString()})`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* All 5 Geopolitical Policy Matrix */}
          <div className="pixel-panel p-4">
            <h4 className="mb-2.5 text-sm font-black text-white">
              🗺️ 全球地缘政策与能源黑天鹅图谱（每周随大周期动态触发）
            </h4>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {REGIONAL_POLICY_SHOCKS.map((pol) => {
                const active = activePolicy?.id === pol.id;
                return (
                  <div
                    key={pol.id}
                    className={`p-2.5 text-[11px] ${
                      active ? 'pixel-panel-amber' : 'pixel-panel-dark opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-300">{pol.tag}</span>
                      {active && <span className="text-[10px] font-black text-emerald-300">● 本周生效</span>}
                    </div>
                    <p className="mt-1 font-bold text-white">{pol.headline}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 5: TOKEN SPOT & MULTI-VENDOR API ROUTING ================= */}
      {activeTab === 'tokens' && (
        <section className="space-y-3">
          <div className="pixel-panel-cyan p-3.5 text-xs leading-relaxed text-cyan-100">
            <strong>💡 现实 AI 工程核心技巧 · 多模型路由套利 (Model Routing)：</strong>
            价格战期间切去 <strong>DeepSeek / Qwen</strong> 可直接把云端 API 账单砍掉 65%+；而遇到“安全严查/合规大单周”，临时切到 <strong>Claude</strong> 可拿 <strong className="text-emerald-300">-2.6% 额外防幻觉护盾</strong>！完成对应大厂实地任务还能解锁 <strong className="text-amber-300">VIP 直连再 9 折</strong>。
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {market.apiProviders.map((provider) => {
              const isSelected = market.activeApiProviderId === provider.id;
              const vipUnlocked =
                !!provider.companyId &&
                ALL_COMPANIES.some(
                  (c) =>
                    c.id === provider.companyId && completedAppTaskIds.includes(c.appTask.id)
                );
              const effectiveQuote = Number(
                (
                  provider.spotPricePer1MTokensRmb *
                  (1 - Math.min(0.6, stack.apiDiscountPct / 100)) *
                  (vipUnlocked ? 0.9 : 1.0)
                ).toFixed(2)
              );

              return (
                <div
                  key={provider.id}
                  className={`flex flex-col justify-between gap-3 p-4 ${
                    isSelected ? 'pixel-panel-emerald' : 'pixel-panel'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-pixel text-[10px] text-cyan-300">
                          {provider.modelTag}
                        </span>
                        <h3 className="mt-0.5 text-sm font-black text-white">{provider.name}</h3>
                      </div>
                      <span className="font-mono text-right">
                        <div className="text-base font-black text-amber-300">
                          ¥{effectiveQuote}
                        </div>
                        <div className="text-[10px] text-slate-400">/ 1M Tokens</div>
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-300">{provider.note}</p>

                    <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                      <div className="pixel-panel-dark p-2 text-center">
                        <div className="text-[9px] text-slate-400">Arena Elo</div>
                        <div className="font-black text-white">{provider.arenaElo}</div>
                      </div>
                      <div className="pixel-panel-dark p-2 text-center">
                        <div className="text-[9px] text-slate-400">幻觉修正</div>
                        <div className="font-black text-emerald-300">
                          {provider.hallucinationDelta === 0
                            ? '基准'
                            : `${(provider.hallucinationDelta * 100).toFixed(1)}%`}
                        </div>
                      </div>
                      <div className="pixel-panel-dark p-2 text-center">
                        <div className="text-[9px] text-slate-400">全球份额</div>
                        <div className="font-black text-cyan-300">{provider.marketSharePct}%</div>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                      <span className="bg-slate-800 px-1.5 py-0.5 text-slate-300">
                        现货 ¥{provider.spotPricePer1MTokensRmb} ({provider.weeklyChangePct >= 0 ? '+' : ''}
                        {provider.weeklyChangePct}%)
                      </span>
                      <span className="bg-slate-800 px-1.5 py-0.5 text-slate-300">
                        延迟 {provider.latencyMs}ms
                      </span>
                      {vipUnlocked && (
                        <span className="bg-amber-950 px-1.5 py-0.5 font-bold text-amber-300">
                          ★ VIP 直连再 9 折
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSelected}
                    onClick={() => state.setApiProvider(provider.id as ApiProviderId)}
                    className={`w-full py-2 text-xs font-black cursor-pointer ${
                      isSelected ? 'pixel-btn text-emerald-300 opacity-80' : 'pixel-btn-cyan'
                    }`}
                  >
                    {isSelected ? '✓ 当前线上主力云端路由' : '切换为线上 API 路由'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= TAB 6: AI QUANT STRATEGIST, SECTORS & CHRONICLE ================= */}
      {activeTab === 'advisor' && (
        <section className="space-y-4">
          <MarketStressTestPanel market={market} cashRmb={cashRmb} />
          <div className="pixel-panel-cyan p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="pixel-panel-dark flex h-20 w-20 shrink-0 items-center justify-center">
                <PixelSpritePortrait character="agent_bot" size={72} animateWalk />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-pixel bg-cyan-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                    AI QUANT COPILOT
                  </span>
                  <h3 className="text-base font-black text-white">
                    小像素 AI · 全球宏观量化与套利首席分析师
                  </h3>
                </div>
                <p className="mt-1 text-xs text-cyan-100">
                  已实时扫描全部 14 家巨头 Beta、6 路 Token 报价、3 大区工业电价、你的融资估值与下周供应链信号，生成 {aiSignals.length} 条可执行套利指令：
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {aiSignals.map((sig) => (
                <div
                  key={sig.id}
                  className={`flex flex-col justify-between gap-2 p-3.5 ${
                    sig.priority === 'high' ? 'pixel-panel-amber' : 'pixel-panel-dark'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-black/40 px-1.5 py-0.5 text-[10px] font-black text-cyan-300">
                        {sig.category}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-amber-300">
                        {sig.priority === 'high' ? '★ 高优信号' : '● 机会提示'}
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-xs font-black text-white">{sig.title}</h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                      {sig.rationale}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-800 pt-2">
                    <span className="text-[11px] font-bold text-emerald-300">👉 {sig.actionHint}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(
                          sig.category === '路由套利'
                            ? 'tokens'
                            : sig.category === '多空对冲'
                            ? 'equities'
                            : sig.category === '算力期货'
                            ? 'futures'
                            : sig.category === '跨区能源'
                            ? 'regions'
                            : 'capital'
                        )
                      }
                      className="pixel-btn-cyan px-2 py-1 text-[10px] font-black cursor-pointer"
                    >
                      去执行 →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="pixel-panel p-4 lg:col-span-5">
              <div className="mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-black text-white">下游 4 大赛道需求景气度雷达</h3>
              </div>
              <div className="space-y-2.5">
                {market.sectors.map((sec) => {
                  const pct = Math.min(100, Math.round(((sec.heatMultiplier - 0.7) / 0.8) * 100));
                  return (
                    <div key={sec.id} className="pixel-panel-dark p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-white">{sec.name}</span>
                        <span className="font-mono font-bold text-amber-300">
                          {sec.heatMultiplier}× ({sec.weeklyChangePct >= 0 ? '+' : ''}
                          {sec.weeklyChangePct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full bg-slate-800">
                        <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-400">{sec.summary}</p>
                    </div>
                  );
                })}
              </div>

              <div className="pixel-panel-dark mt-3 flex items-center justify-between p-3 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-slate-200">
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                  全球 AI 安全监管审查指数
                </span>
                <span className="font-mono font-black text-amber-300">
                  {market.regulationPressure} / 100
                </span>
              </div>
            </div>

            <div className="pixel-panel p-4 lg:col-span-7">
              <div className="mb-3 flex items-center gap-2">
                <Layers className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">全球智算时代编年史 · 产业链传导复盘</h3>
              </div>
              <div className="space-y-2.5">
                {market.chronicle.map((item) => (
                  <div key={`${item.week}-${item.headline}`} className="pixel-panel-dark p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-pixel bg-cyan-950 px-1.5 py-0.5 text-[10px] text-cyan-300">
                        WEEK {item.week} · {item.epochTitle}
                      </span>
                      <span className="font-mono text-[11px]">
                        <span className="text-emerald-400">
                          领涨 {item.topGainerTicker} ({item.topGainerPct >= 0 ? '+' : ''}
                          {item.topGainerPct}%)
                        </span>
                        <span className="mx-1.5 text-slate-600">|</span>
                        <span className="text-rose-400">
                          领跌 {item.topLoserTicker} ({item.topLoserPct >= 0 ? '+' : ''}
                          {item.topLoserPct}%)
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-white">{item.headline}</div>
                    <div className="mt-1 font-mono text-[11px] text-cyan-200/80">
                      传导链：{item.supplyChainTrace}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 7: MID/LATE-GAME NEGOTIATION & 15TH VENDOR ARENA ================= */}
      {activeTab === 'endgame' && <EndgameArenaAndNegotiation />}
    </div>
  );
};
