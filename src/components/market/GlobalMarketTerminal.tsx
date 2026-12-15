import React from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Cpu,
  Globe,
  Layers,
  Newspaper,
  Radio,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  getGlobalAiMarketCapTrillionUsd,
  getPortfolioSummary,
  WORLD_EPOCHS,
  type ApiProviderId,
  type MarketCamp,
} from '@/engine/game/virtualMarket';
import { ALL_COMPANIES, COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, WorldSceneId } from '@/engine/game/types';
import { useGameStore } from '@/store/gameStore';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

type MarketTab = 'equities' | 'tokens' | 'gpus' | 'chronicle';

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
  const { market, stack, cashRmb, week, completedAppTaskIds } = state;

  const [activeTab, setActiveTab] = React.useState<MarketTab>('equities');
  const [campFilter, setCampFilter] = React.useState<'all' | MarketCamp>('all');

  const epoch = WORLD_EPOCHS[market.epochIndex] ?? WORLD_EPOCHS[0];
  const globalCapT = getGlobalAiMarketCapTrillionUsd(market);
  const portfolio = getPortfolioSummary(market);
  const totalNetWorthRmb = cashRmb + portfolio.totalMarketValueRmb;

  const companyList = Object.values(market.companies).filter(
    (c) => campFilter === 'all' || c.camp === campFilter
  );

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
                GLOBAL AI EXCHANGE
              </span>
              <h1 className="text-lg font-black text-white">全球智算文明 · 虚拟 AI 市场交易所</h1>
            </div>
            <p className="mt-0.5 text-xs text-cyan-200/80">
              实时联动上游 GPU 算力、中游 Token 现货路由、14 大 AI 巨头估值与下游行业需求景气度
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-right font-mono">
          <div className="pixel-panel-dark px-3 py-1.5">
            <div className="text-[10px] text-slate-400">可用现金</div>
            <div className="text-sm font-black text-amber-400">¥{cashRmb.toLocaleString()}</div>
          </div>
          <div className="pixel-panel-dark px-3 py-1.5">
            <div className="text-[10px] text-slate-400">股权持仓市值</div>
            <div className="text-sm font-black text-cyan-300">
              ¥{portfolio.totalMarketValueRmb.toLocaleString()}
            </div>
          </div>
          <div className="pixel-panel-dark px-3 py-1.5">
            <div className="text-[10px] text-slate-400">综合净资产</div>
            <div className="text-sm font-black text-emerald-300">
              ¥{totalNetWorthRmb.toLocaleString()}
            </div>
          </div>
        </div>
      </header>

      {/* Macro Worldview Epoch Banner */}
      <section className="pixel-panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Globe className="h-4 w-4 text-amber-400" />
              <span className="font-pixel bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {epoch.code} · {epoch.timeframe}
              </span>
              <h2 className="text-base font-black text-white">{epoch.title}</h2>
              <span className="font-mono text-xs text-slate-400">当前第 {week} 周</span>
            </div>
            <p className="text-xs font-bold text-cyan-100">{epoch.headline}</p>
            <p className="text-xs leading-relaxed text-slate-300">{epoch.lore}</p>
            <div className="border-l-2 border-amber-400 bg-amber-950/25 px-3 py-1.5 text-xs text-amber-200">
              <strong className="text-amber-300">💡 产业链经济学：</strong>
              {epoch.supplyChainLesson}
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
                  className={`border px-2.5 py-2 text-[11px] ${
                    active
                      ? 'border-amber-400 bg-amber-950/40 text-amber-200'
                      : passed
                      ? 'border-emerald-700/70 bg-emerald-950/25 text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-500'
                  }`}
                >
                  <div className="font-pixel text-[9px]">{ep.code}</div>
                  <div className="mt-0.5 font-bold truncate">{ep.title}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5 Macro Gauges */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="pixel-panel-dark p-3">
            <div className="text-[10px] text-slate-400">14 巨头虚拟总市值</div>
            <div className="font-mono mt-1 text-base font-black text-white">${globalCapT}T</div>
            <div className="text-[10px] text-cyan-300">全球智算文明核心资产</div>
          </div>
          <div className="pixel-panel-dark p-3">
            <div className="text-[10px] text-slate-400">全球算力紧缺指数</div>
            <div className="font-mono mt-1 flex items-baseline gap-2 text-base font-black text-lime-300">
              <span>{market.globalComputeIndex}</span>
              <span className="text-[11px] text-slate-400">显卡×{market.gpuSpotMultiplier}</span>
            </div>
            <div className="text-[10px] text-slate-400">基准 100 · &gt;110 抢卡溢价</div>
          </div>
          <div className="pixel-panel-dark p-3">
            <div className="text-[10px] text-slate-400">全网 Token 现货均价</div>
            <div className="font-mono mt-1 flex items-baseline gap-2 text-base font-black text-cyan-300">
              <span>¥{market.tokenPriceIndexRmb}</span>
              <span className="text-[10px] text-emerald-300">需求 {market.jevonsDemandMultiplier}×</span>
            </div>
            <div className="text-[10px] text-slate-400">杰文斯悖论：越便宜调用越猛</div>
          </div>
          <div className="pixel-panel-dark p-3">
            <div className="text-[10px] text-slate-400">开源权重全球份额</div>
            <div className="font-mono mt-1 text-base font-black text-violet-300">
              {market.openSourceSharePct}%
            </div>
            <div className="mt-1 h-1.5 w-full bg-slate-800">
              <div
                className="h-full bg-violet-400"
                style={{ width: `${market.openSourceSharePct}%` }}
              />
            </div>
          </div>
          <div className="pixel-panel-dark p-3">
            <div className="text-[10px] text-slate-400">投资浮盈 / 已实现收益</div>
            <div
              className={`font-mono mt-1 text-base font-black ${
                portfolio.unrealizedPnlRmb + market.realizedTradingProfitRmb >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {portfolio.unrealizedPnlRmb >= 0 ? '+' : ''}¥{portfolio.unrealizedPnlRmb.toLocaleString()}
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              已落袋 {market.realizedTradingProfitRmb >= 0 ? '+' : ''}¥
              {market.realizedTradingProfitRmb.toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'equities' as const, label: '📈 14大巨头估值与股权交易', icon: TrendingUp },
          { id: 'tokens' as const, label: '🔌 全网 Token 现货与 API 路由台', icon: Radio },
          { id: 'gpus' as const, label: '⚡ 显卡现货、二手回血与算力出租', icon: Cpu },
          { id: 'chronicle' as const, label: '📰 行业景气雷达与全球编年史', icon: Newspaper },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-black cursor-pointer ${
                active ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 14 AI GIANTS EQUITY EXCHANGE */}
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
            <div className="text-[11px] text-slate-400">
              提示：读懂每周行业头条与产业链传导（如抢卡潮利好 NVDA、开源突破利好 DSK/QWEN），可低买高卖赚取投资收益（手续费 0.2%）
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {companyList.map((asset) => {
              const scene = COMPANY_SCENES[asset.companyId];
              const holding = market.portfolio[asset.companyId];
              const shares = holding?.shares ?? 0;
              const unrealized =
                shares > 0 ? Math.round((asset.sharePriceRmb - holding!.avgCostRmb) * shares) : 0;
              const isUp = asset.weeklyChangePct >= 0;

              return (
                <div
                  key={asset.companyId}
                  className={`flex flex-col justify-between gap-3 p-3.5 ${
                    shares > 0 ? 'pixel-panel-emerald' : 'pixel-panel'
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

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
                    <div className="flex items-center gap-3">
                      <MiniSparkline values={asset.priceHistory} positive={isUp} />
                      {shares > 0 ? (
                        <div className="font-mono text-[11px]">
                          <div className="text-emerald-200">
                            持仓 <strong>{shares}</strong> 股 (均价 ¥{holding!.avgCostRmb})
                          </div>
                          <div className={unrealized >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            浮盈 {unrealized >= 0 ? '+' : ''}¥{unrealized.toLocaleString()}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500">尚未建仓</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => state.buyCompanyShares(asset.companyId, 1)}
                        className="pixel-btn-emerald px-2.5 py-1 text-[11px] font-black cursor-pointer"
                      >
                        买 1 股
                      </button>
                      <button
                        type="button"
                        onClick={() => state.buyCompanyShares(asset.companyId, 5)}
                        className="pixel-btn-cyan px-2.5 py-1 text-[11px] font-black cursor-pointer"
                      >
                        买 5 股
                      </button>
                      {shares > 0 && (
                        <button
                          type="button"
                          onClick={() => state.sellCompanyShares(asset.companyId, shares)}
                          className="pixel-btn-amber px-2.5 py-1 text-[11px] font-black cursor-pointer"
                        >
                          清仓 ({shares})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => jumpToCompany(asset.companyId)}
                        title="前往该大厂实地探索"
                        className="pixel-btn flex items-center gap-0.5 px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                      >
                        <span>拜访</span>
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

      {/* TAB 2: TOKEN SPOT & MULTI-VENDOR API ROUTING DESK */}
      {activeTab === 'tokens' && (
        <section className="space-y-3">
          <div className="pixel-panel-cyan p-3.5 text-xs leading-relaxed text-cyan-100">
            <strong>💡 现实 AI 工程核心技巧 · 多模型路由套利 (Model Routing)：</strong>
            真实企业从不把鸡蛋全放一家模型里！价格战期间切去 <strong>DeepSeek / Qwen</strong> 可直接把云端 API 账单砍掉 65%+；而遇到“全网安全热搜 / 金融合规严查周”，临时切到 <strong>Claude</strong> 可直接享受 <strong className="text-emerald-300">-2.6% 额外防幻觉护盾</strong>！完成对应大厂实地任务还能再享 <strong className="text-amber-300">VIP 直连 9 折</strong>。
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
                        现货原价 ¥{provider.spotPricePer1MTokensRmb} ({provider.weeklyChangePct >= 0 ? '+' : ''}
                        {provider.weeklyChangePct}%)
                      </span>
                      <span className="bg-slate-800 px-1.5 py-0.5 text-slate-300">
                        首字延迟 {provider.latencyMs}ms
                      </span>
                      {vipUnlocked && (
                        <span className="bg-amber-950 px-1.5 py-0.5 font-bold text-amber-300">
                          ★ 已完成该厂任务 · 直连再 9 折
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

      {/* TAB 3: GPU SPOT, RESALE & COMPUTE LEASING */}
      {activeTab === 'gpus' && (
        <section className="space-y-4">
          <div className="pixel-panel-amber flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-300" />
                <h3 className="text-sm font-black text-white">
                  闲置 GPU 算力并网出租（Compute Grid Leasing）
                </h3>
              </div>
              <p className="text-xs text-slate-200">
                把你机柜里夜间闲置或升级淘汰的显卡接入全球算力交易所！每逢「万卡抢购/算力紧缺周」，现货租金暴涨，你的自有显卡会自动帮你躺赚现金！
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={state.toggleLeaseIdleGpu}
                className={`px-4 py-2 text-xs font-black cursor-pointer ${
                  market.leaseIdleGpu ? 'pixel-btn-emerald' : 'pixel-btn-amber'
                }`}
              >
                {market.leaseIdleGpu ? '⚡ 并网出租运行中（点击暂停）' : '开启闲置算力并网出租'}
              </button>
              <button
                type="button"
                onClick={() => state.enterScene('nvidia')}
                className="pixel-btn-cyan px-3.5 py-2 text-xs font-black cursor-pointer"
              >
                去绿厂找皮衣老黄买卡 →
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {market.gpuQuotes.map((q) => {
              const owned = stack.ownedGpuIds.includes(q.gpuId);
              const isActivePrimary =
                stack.deployMode === 'local_gpu' && stack.activeGpuId === q.gpuId;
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
                          {q.weeklyChangePct}% (原价 ¥{q.basePriceRmb.toLocaleString()})
                        </div>
                      </div>
                      <div className="pixel-panel-dark p-2.5">
                        <div className="text-[10px] text-slate-400">云算力时租 / 闲时周收益</div>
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
                      二手回收价：<strong className="text-amber-300">¥{q.resaleValueRmb.toLocaleString()}</strong>
                    </span>
                    {owned ? (
                      <div className="flex items-center gap-2">
                        <span className="bg-emerald-950 px-2 py-1 text-[11px] font-bold text-emerald-300">
                          {isActivePrimary ? '★ 当前主力推理卡' : '✓ 机柜备卡（出租收益×2.1）'}
                        </span>
                        <button
                          type="button"
                          onClick={() => state.sellOwnedGpu(q.gpuId)}
                          className="pixel-btn px-2.5 py-1 text-[11px] font-bold text-rose-300 cursor-pointer"
                        >
                          二手变现
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => state.enterScene('nvidia')}
                        className="pixel-btn-cyan px-3 py-1 text-[11px] font-black cursor-pointer"
                      >
                        前往绿厂积分抵扣购卡
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 4: DEMAND SECTORS & WORLD CHRONICLE */}
      {activeTab === 'chronicle' && (
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="pixel-panel p-4">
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
          </div>

          <div className="space-y-3 lg:col-span-7">
            <div className="pixel-panel p-4">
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
    </div>
  );
};
