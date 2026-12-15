import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Coins,
  FastForward,
  Globe,
  Lock,
  Newspaper,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { pickWeeklyIndustryEvent } from '@/engine/game/industryEvents';
import { CONTRACT_CATALOG, CRISIS_QUESTS, ROUTE_PROFILES } from '@/engine/game/scenarios';
import {
  computePlayerValuation,
  getActiveApiProviderSpec,
  getActivePolicyShock,
  getGlobalAiMarketCapTrillionUsd,
  getPortfolioSummary,
  REGIONAL_PROFILES,
  WORLD_EPOCHS,
} from '@/engine/game/virtualMarket';
import { ALL_COMPANIES, COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, WorldSceneId } from '@/engine/game/types';
import { useGameStore } from '@/store/gameStore';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';
import { PixelOpenWorld } from '@/components/world/PixelOpenWorld';
import { SceneInteractionDeck } from '@/components/world/SceneInteractionDeck';
import { StackCrossSection } from './StackCrossSection';
import { WeeklyReportModal } from './WeeklyReportModal';

interface MainConsoleProps {
  onOpenCodex: () => void;
  onOpenPassport: () => void;
}

function isCompanyScene(scene: WorldSceneId): scene is CompanyId {
  return scene in COMPANY_SCENES;
}

export const MainConsole: React.FC<MainConsoleProps> = ({ onOpenCodex, onOpenPassport }) => {
  const state = useGameStore();
  const [bottomTab, setBottomTab] = React.useState<'biz' | 'stack'>('biz');
  const preview = previewWeeklyEconomics(state);
  const profile = ROUTE_PROFILES[state.route];
  const weeklyNews = pickWeeklyIndustryEvent(state.week);
  const epoch = WORLD_EPOCHS[state.market.epochIndex] ?? WORLD_EPOCHS[0];
  const globalCapT = getGlobalAiMarketCapTrillionUsd(state.market);
  const portfolio = getPortfolioSummary(state.market);
  const activeProvider = getActiveApiProviderSpec(state.market);
  const activePolicy = getActivePolicyShock(state.market);
  const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
  const playerVal = computePlayerValuation({
    weeklyRevenueRmb: preview.revenueRmb,
    cashRmb: state.cashRmb,
    ownedGpuIds: state.stack.ownedGpuIds,
    completedTasksCount: state.completedAppTaskIds.length,
    completedLabsCount,
    reputation: state.reputation,
    market: state.market,
  });
  const marqueeTickers = (['nvidia', 'openai', 'deepseek', 'anthropic', 'qwen', 'xai'] as CompanyId[]).map(
    (cid) => state.market.companies[cid]
  );

  const availableContracts = CONTRACT_CATALOG.filter(
    (c) => (c.routeFilter === 'both' || c.routeFilter === state.route) && c.minWeek <= state.week + 2
  );

  const activeQuest = CRISIS_QUESTS.find(
    (q) => q.triggerWeek <= state.week && !state.resolvedQuestIds.includes(q.id)
  );
  const crisisModalQuest = CRISIS_QUESTS.find((q) => q.id === state.activeCrisisModalId);

  const cashProgressPct = Math.max(
    0,
    Math.min(100, Math.round((state.cashRmb / state.targetCashRmb) * 100))
  );
  const insideCompany = isCompanyScene(state.currentScene);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-5">
      {/* Top Pixel RPG HUD Bar */}
      <header className="pixel-panel flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-3">
          <div className="pixel-panel-dark flex h-12 w-12 items-center justify-center overflow-hidden">
            <PixelSpritePortrait character="founder" size={48} animateWalk />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-black text-white">{state.companyName}</h1>
              <span className="font-pixel bg-cyan-950 px-1.5 py-0.5 text-[10px] text-cyan-300">
                {state.route === 'grad' ? 'FRESH GRAD' : 'AI STARTUP'}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="font-pixel text-amber-300">
                WEEK {state.week}
                {state.endlessMode ? ' ♾️' : ` / ${state.maxWeeks}`}
              </span>
              <span>声誉 {state.reputation}/100</span>
              <span>
                打卡{' '}
                <strong className="text-cyan-300">
                  {state.completedAppTaskIds.length}/{ALL_COMPANIES.length}
                </strong>
              </span>
              <span>
                目标 <strong className="text-emerald-400">{cashProgressPct}%</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Dual Currency & Global Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">账面现金</div>
            <div className="font-mono flex items-center gap-1 text-sm font-black text-amber-400">
              <Coins className="h-3.5 w-3.5" />¥{state.cashRmb.toLocaleString()}
            </div>
          </div>

          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">算力积分</div>
            <div className="font-mono flex items-center gap-1 text-sm font-black text-cyan-300">
              <Zap className="h-3.5 w-3.5" />
              {state.computeCredits.toLocaleString()}⚡
            </div>
          </div>

          <div className="pixel-panel-dark px-2.5 py-1.5">
            <div className="text-[10px] text-slate-400">本周预计净利</div>
            <div
              className={`font-mono text-sm font-black ${
                preview.netProfitRmb >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {preview.netProfitRmb >= 0 ? '+' : ''}¥{preview.netProfitRmb.toLocaleString()}
            </div>
          </div>

          <button
            type="button"
            onClick={() => state.setActiveView('market')}
            className="pixel-btn-cyan flex items-center gap-1.5 px-2.5 py-2 text-xs font-black cursor-pointer"
          >
            <Globe className="h-4 w-4" />
            <span>
              交易所
              {portfolio.holdingCount > 0
                ? ` (¥${portfolio.totalMarketValueRmb.toLocaleString()})`
                : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPassport}
            className="pixel-btn flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-cyan-200 cursor-pointer"
          >
            <Award className="h-4 w-4 text-cyan-400" />
            <span>护照 ({state.completedAppTaskIds.length}/14)</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="pixel-btn flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-amber-200 cursor-pointer"
          >
            <BookOpen className="h-4 w-4 text-amber-400" />
            <span>图鉴 ({state.unlockedCodexIds.length})</span>
          </button>

          <button
            type="button"
            onClick={state.advanceWeek}
            disabled={state.gameOutcome !== 'playing'}
            className="pixel-btn-amber flex items-center gap-1.5 px-3.5 py-2 text-xs font-black disabled:opacity-50 cursor-pointer"
          >
            <FastForward className="h-4 w-4" />
            <span>结算下一周</span>
          </button>

          <button
            type="button"
            onClick={state.toggleSfxMute}
            title={state.sfxMuted ? '开启 8-bit 音效' : '静音 8-bit 音效'}
            className="pixel-btn p-2 text-slate-300 hover:text-white cursor-pointer"
          >
            {state.sfxMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={state.resetGame}
            title="重置并重选开局身份"
            className="pixel-btn p-2 text-slate-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Unified Compact Macro Ticker + Weekly Headline Strip */}
      <div className="pixel-panel flex flex-wrap items-center justify-between gap-2 border-cyan-500/40 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-pixel bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
            {epoch.code}
          </span>
          <span className="font-black text-white">{epoch.title}</span>
          <span className="font-mono text-[11px] text-slate-300">
            估值{' '}
            <strong className="text-violet-300">
              ¥{(playerVal.totalValuationRmb / 10000).toFixed(1)}万
            </strong>
          </span>
          <span className="font-mono text-[11px] text-slate-300">
            总市值 <strong className="text-cyan-300">${globalCapT}T</strong>
          </span>
          <span className="font-mono text-[11px] text-slate-300">
            机房 <strong className="text-lime-300">{REGIONAL_PROFILES[state.market.datacenterRegion].hubLabel}</strong>
          </span>
          <span className="font-mono text-[11px] text-slate-300">
            路由 <strong className="text-emerald-300">{activeProvider.modelTag}</strong>
          </span>
          {activePolicy && (
            <span className="bg-amber-950 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              🌍 {activePolicy.tag}
            </span>
          )}
          {weeklyNews && (
            <span className="hidden items-center gap-1 text-[11px] text-cyan-200 lg:inline-flex">
              <Newspaper className="h-3 w-3 text-cyan-400" />
              <span className="max-w-xs truncate">{weeklyNews.headline}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 font-mono text-[11px] 2xl:flex">
            {marqueeTickers.slice(0, 4).map((t) => (
              <span key={t.ticker} className="bg-slate-900/90 px-1.5 py-0.5">
                <strong className="text-slate-200">{t.ticker}</strong>{' '}
                <span className={t.weeklyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {t.weeklyChangePct >= 0 ? '+' : ''}
                  {t.weeklyChangePct}%
                </span>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => state.setActiveView('market')}
            className="pixel-btn-cyan flex items-center gap-1 px-2.5 py-1 text-[11px] font-black cursor-pointer"
          >
            <span>进入全球交易所</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Centerpiece: 3-District 2D Open-Town Pixel World (Immediately Above the Fold!) */}
      <PixelOpenWorld
        gameState={state}
        onEnterScene={state.enterScene}
        onEnterLab={state.setActiveView}
        onOpenMarket={() => state.setActiveView('market')}
      />

      {/* Compact Active Guidance Quest Strip (Right Below World Canvas) */}
      {activeQuest && !insideCompany && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 ${
            activeQuest.severity === 'critical' ? 'pixel-panel-crimson' : 'pixel-panel-amber'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className={`h-4 w-4 shrink-0 ${
                activeQuest.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
            <div className="text-xs">
              <span className="font-pixel mr-2 bg-black/40 px-1.5 py-0.5 text-[10px] text-amber-300">
                主线指引
              </span>
              <strong className="text-white">{activeQuest.title}</strong>
              <span className="ml-2 text-slate-200">{activeQuest.goalText}</span>
              <span className="font-mono ml-2 font-bold text-emerald-300">
                (+¥{activeQuest.bountyRmb.toLocaleString()} · +{activeQuest.creditsBonus}⚡)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => state.enterScene(activeQuest.targetScene)}
            className="pixel-btn-cyan flex shrink-0 items-center gap-1 px-3 py-1.5 text-xs font-black cursor-pointer"
          >
            <span>立即前往</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {insideCompany ? (
        <SceneInteractionDeck
          companyId={state.currentScene as CompanyId}
          gameState={state}
          onCompleteAppTask={state.completeAppTask}
          onClaimPerk={state.claimCompanyPerk}
          onBuyGpu={state.buyGpuAtJensenShop}
          onEnterLab={state.setActiveView}
          onExitToStreet={state.enterScene}
        />
      ) : (
        <div className="space-y-3">
          {/* Clean 2-Tab Command Deck Switcher (Zero Vertical Wall!) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBottomTab('biz')}
                className={`px-3.5 py-1.5 text-xs font-black cursor-pointer ${
                  bottomTab === 'biz' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                📋 商业订单与周财务账本 ({state.activeContractIds.length} 单在途)
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('stack')}
                className={`px-3.5 py-1.5 text-xs font-black cursor-pointer ${
                  bottomTab === 'stack' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                }`}
              >
                🧱 AI 全栈透视 &amp; 6 大 CS336 原理实验台 ({completedLabsCount}/6)
              </button>
            </div>
            <button
              type="button"
              onClick={() => state.setActiveView('market')}
              className="pixel-btn px-3 py-1.5 text-xs font-bold text-cyan-300 cursor-pointer"
            >
              🌐 全球智算交易所（多空 / 期货 / 融资 / 第15巨头）→
            </button>
          </div>

          {bottomTab === 'biz' ? (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="pixel-panel p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-amber-400" />
                      <h3 className="text-sm font-black text-white">本周单位经济拆解 (Unit Economics)</h3>
                    </div>
                    <span className="font-mono text-[11px] text-cyan-300">
                      {preview.totalMillionTokens}M Tok/周
                    </span>
                  </div>

                  <div className="space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between text-emerald-300">
                      <span>
                        + 合同{preview.ownModelRevenueRmb && preview.ownModelRevenueRmb > 0 ? '+自研API' : ''}周营收{' '}
                        {state.completedLabs.lab5 ? '(Agent +25%)' : ''}
                      </span>
                      <span>+¥{preview.revenueRmb.toLocaleString()}</span>
                    </div>
                    {preview.eventBonusRmb > 0 && (
                      <div className="flex justify-between text-lime-300">
                        <span>
                          + 行业红利与算力出租
                          {preview.gpuLeaseIncomeRmb && preview.gpuLeaseIncomeRmb > 0
                            ? ` (含并网 ¥${preview.gpuLeaseIncomeRmb.toLocaleString()})`
                            : ''}
                        </span>
                        <span>+¥{preview.eventBonusRmb.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-cyan-300">
                      <span>
                        -{' '}
                        {state.stack.deployMode === 'local_gpu'
                          ? '本地显卡电费与折旧'
                          : `云 API [${preview.activeProviderName ?? '标准路由'}] (折-${state.stack.apiDiscountPct}%)`}
                      </span>
                      <span>-¥{preview.apiOrComputeCostRmb.toLocaleString()}</span>
                    </div>
                    {preview.creditsSavedRmb > 0 && (
                      <div className="flex justify-between text-[11px] text-sky-300">
                        <span> ↳ 算力积分已自动帮抵扣</span>
                        <span>省 ¥{preview.creditsSavedRmb.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-300">
                      <span>
                        - 固定{state.route === 'grad' ? '房租与生活' : '团队与场地'}
                        {preview.financingCostRmb && preview.financingCostRmb > 0
                          ? ` + 贷/空息 ¥${preview.financingCostRmb.toLocaleString()}`
                          : '开支'}
                      </span>
                      <span>-¥{preview.fixedOpsCostRmb.toLocaleString()}</span>
                    </div>
                    {preview.hallucinationPenaltyRmb > 0 && (
                      <div className="flex justify-between font-bold text-rose-400">
                        <span>- 幻觉退款扣款 ({preview.effectiveHallucinationPct}%)</span>
                        <span>-¥{preview.hallucinationPenaltyRmb.toLocaleString()}</span>
                      </div>
                    )}
                    {preview.oomPenaltyRmb > 0 && (
                      <div className="flex justify-between font-bold text-rose-400">
                        <span>- 显卡 OOM 宕机罚金</span>
                        <span>-¥{preview.oomPenaltyRmb.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="mt-2 flex justify-between border-t-2 border-slate-700 pt-2 text-sm font-black">
                      <span className="text-white">预计周净利润</span>
                      <span className={preview.netProfitRmb >= 0 ? 'text-amber-400' : 'text-rose-400'}>
                        {preview.netProfitRmb >= 0 ? '+' : ''}¥{preview.netProfitRmb.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {state.financialHistory.length > 0 && (
                    <div className="mt-3 border-t border-slate-800 pt-3">
                      <div className="mb-1.5 text-[11px] text-slate-400">历史周净利走势</div>
                      <div className="flex h-14 items-end gap-1.5 bg-[#0c1020] p-2">
                        {state.financialHistory.map((h) => {
                          const maxAbs = Math.max(
                            6000,
                            ...state.financialHistory.map((x) => Math.abs(x.netProfitRmb))
                          );
                          const pct = Math.max(12, Math.round((Math.abs(h.netProfitRmb) / maxAbs) * 100));
                          return (
                            <div key={h.week} className="flex flex-1 flex-col items-center gap-0.5">
                              <div
                                title={`W${h.week}: ¥${h.netProfitRmb.toLocaleString()}`}
                                className={`w-full ${h.netProfitRmb >= 0 ? 'bg-emerald-400' : 'bg-rose-500'}`}
                                style={{ height: `${pct}%` }}
                              />
                              <span className="font-mono text-[9px] text-slate-500">W{h.week}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="pixel-panel p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-amber-400" />
                      <h3 className="text-sm font-black text-white">
                        {profile.title} · 现实外包与商业订单板
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">
                      在途 {state.activeContractIds.length} 份 · 去三大街区升级生态解锁高毛利大单
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {availableContracts.map((contract) => {
                      const isActive = state.activeContractIds.includes(contract.id);
                      const lockedApp =
                        !!contract.requiresAppTaskId &&
                        !state.completedAppTaskIds.includes(contract.requiresAppTaskId);
                      const lockedClean = contract.requiresCleanData && !state.completedLabs.lab2;
                      const lockedPrivate =
                        contract.requiresPrivateDeploy &&
                        (state.stack.deployMode !== 'local_gpu' || state.stack.isOom);
                      const lockedAgent = contract.requiresAgentPassed && !state.completedLabs.lab5;
                      const isLocked =
                        !isActive && (lockedApp || lockedClean || lockedPrivate || lockedAgent);

                      return (
                        <div
                          key={contract.id}
                          className={`flex flex-col justify-between p-3 ${
                            isActive ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-bold text-slate-400">
                                  {contract.clientName}
                                </div>
                                <h4 className="text-xs font-black text-white">{contract.title}</h4>
                              </div>
                              <span className="font-mono shrink-0 text-xs font-black text-amber-400">
                                +¥{contract.weeklyRevenueRmb.toLocaleString()}/周
                              </span>
                            </div>

                            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                              {contract.description}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                              <span className="bg-slate-800 px-1.5 py-0.5 text-slate-300">
                                {(contract.weeklyRequests / 1000).toFixed(0)}k 请求/周
                              </span>
                              {contract.requiresAppTaskId && (
                                <span
                                  className={`px-1.5 py-0.5 font-bold ${
                                    lockedApp ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                                  }`}
                                >
                                  {contract.requiresAppTaskId === 'app-minimax-alignment'
                                    ? '需海螺音影任务'
                                    : '需月之暗面任务'}
                                </span>
                              )}
                              {contract.requiresCleanData && (
                                <span
                                  className={`px-1.5 py-0.5 font-bold ${
                                    lockedClean ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                                  }`}
                                >
                                  需 Lab 2 语料净化
                                </span>
                              )}
                              {contract.requiresPrivateDeploy && (
                                <span
                                  className={`px-1.5 py-0.5 font-bold ${
                                    lockedPrivate ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                                  }`}
                                >
                                  需老黄买卡本地部署
                                </span>
                              )}
                              {contract.requiresAgentPassed && (
                                <span
                                  className={`px-1.5 py-0.5 font-bold ${
                                    lockedAgent ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                                  }`}
                                >
                                  需 Lab 5 Agent 通关
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => state.toggleContract(contract.id)}
                            className={`mt-3 flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-bold cursor-pointer ${
                              isActive
                                ? 'pixel-btn text-slate-200'
                                : isLocked
                                ? 'pixel-btn text-rose-300 opacity-75'
                                : 'pixel-btn-emerald'
                            }`}
                          >
                            {isActive ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                <span>履约中（点击暂停）</span>
                              </>
                            ) : isLocked ? (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                <span>需先解锁对应门槛</span>
                              </>
                            ) : (
                              <span>签下该合同</span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <StackCrossSection gameState={state} onEnterLab={state.setActiveView} />
              </div>
              <div className="lg:col-span-7">
                <div className="pixel-panel p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-white">
                        🔍 原理层深潜通道（选修 · 完整覆盖 Stanford CS336 A1~A5 + Agent）
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        通关不仅永久送强力商业 Buff，还会在中后期直接拉高你的自研大模型 Chatbot Arena Elo 排名！
                      </p>
                    </div>
                    <span className="font-mono text-xs text-violet-300">
                      {completedLabsCount} / 6 已通关
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {[
                      { id: 'lab0' as const, title: 'Lab 0 · 推理黑盒', sub: '采样温度 / 记忆窗口' },
                      { id: 'lab1' as const, title: 'Lab 1 · CS336 A1', sub: 'BPE 分词与微 Transformer' },
                      { id: 'lab2' as const, title: 'Lab 2 · CS336 A4', sub: '语料清洗排毒与重训' },
                      { id: 'lab3' as const, title: 'Lab 3 · CS336 A2/3', sub: '显存量化与缩放律' },
                      { id: 'lab4' as const, title: 'Lab 4 · CS336 A5', sub: 'RLHF 防拍马屁 & GRPO' },
                      { id: 'lab5' as const, title: 'Lab 5 · Agent 实战', sub: 'ReAct + MCP + 防注入' },
                    ].map((item) => {
                      const done = state.completedLabs[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => state.setActiveView(item.id)}
                          className={`p-3 text-left cursor-pointer ${
                            done ? 'pixel-panel-emerald' : 'pixel-panel-dark hover:border-violet-400'
                          }`}
                        >
                          <div className="font-pixel text-[10px] text-violet-300">{item.title}</div>
                          <div className="mt-1 text-xs font-bold text-white">{item.sub}</div>
                          <div
                            className={`mt-1.5 text-[10px] font-bold ${
                              done ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            {done ? '★ 已深潜通关' : '点击进入实操 →'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* RPG Quest Modal */}
      {crisisModalQuest && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="pixel-panel-amber w-full max-w-lg p-5">
            <div className="flex items-start gap-4">
              <div className="pixel-panel-dark shrink-0 p-1">
                <PixelSpritePortrait
                  character={
                    crisisModalQuest.targetScene === 'nvidia'
                      ? 'npc_jensen'
                      : crisisModalQuest.targetScene === 'openai'
                      ? 'npc_sam'
                      : 'agent_bot'
                  }
                  size={64}
                  animateWalk
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-400" />
                  <span className="font-pixel text-[11px] text-amber-300">
                    WEEK {state.week} // AI 时代机遇与挑战
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-black text-white">{crisisModalQuest.title}</h2>
                <p className="mt-2 border-l-2 border-cyan-400 pl-2.5 text-xs leading-relaxed font-bold text-cyan-100">
                  「{crisisModalQuest.headline}」
                </p>
              </div>
            </div>

            <div className="pixel-panel-dark mt-4 space-y-2 p-3 text-xs leading-relaxed text-slate-200">
              <div>
                <span className="font-bold text-amber-300">现实痛点：</span>
                {crisisModalQuest.symptom}
              </div>
              <div>
                <span className="font-bold text-emerald-300">行动路线：</span>
                {crisisModalQuest.goalText}
              </div>
              <div className="font-mono text-cyan-300">
                里程碑奖金：+¥{crisisModalQuest.bountyRmb.toLocaleString()} · +
                {crisisModalQuest.creditsBonus}⚡算力积分
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={state.dismissCrisisModal}
                className="pixel-btn px-4 py-2 text-xs font-bold text-slate-300 cursor-pointer"
              >
                自己随便逛逛
              </button>
              <button
                type="button"
                onClick={() => {
                  state.dismissCrisisModal();
                  state.enterScene(crisisModalQuest.targetScene);
                }}
                className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
              >
                立刻出发前往现场 →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Settlement Report Modal */}
      <WeeklyReportModal
        gameState={state}
        onClose={state.dismissWeeklyReport}
        onOpenMarket={() => state.setActiveView('market')}
      />

      {/* Victory / Bankruptcy Ending Modal with Full Scorecard & Endless Sandbox */}
      {state.gameOutcome !== 'playing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div
            className={`w-full max-w-xl p-6 text-center ${
              state.gameOutcome === 'victory' ? 'pixel-panel-amber' : 'pixel-panel-crimson'
            }`}
          >
            <div className="mx-auto mb-3 flex justify-center gap-4">
              <PixelSpritePortrait character="founder" size={64} animateWalk />
              <PixelSpritePortrait character="agent_bot" size={64} animateWalk />
              <PixelSpritePortrait character="npc_jensen" size={64} animateWalk facing="left" />
            </div>
            <Trophy
              className={`mx-auto h-10 w-10 ${
                state.gameOutcome === 'victory' ? 'text-amber-400' : 'text-rose-400'
              }`}
            />
            <h2 className="mt-2 text-2xl font-black text-white">
              {state.gameOutcome === 'victory'
                ? '🎉 阶段通关！你已站稳 AI 时代潮头！'
                : '💸 现金流告急：本轮 AI 创业暂歇'}
            </h2>
            <p className="mt-1.5 text-xs text-slate-200">
              {state.gameOutcome === 'victory'
                ? `「${state.companyName}」在第 ${state.week} 周达成盈利目标！你可以直接开启「无尽智算沙盒」，继续冲刺敲钟 IPO、自研第 15 大模型与 Chatbot Arena #1！`
                : `当前现金 ¥${state.cashRmb.toLocaleString()}。小技巧：先去星门/深度求索领免费积分与低价路由，攒积分找皮衣老黄抵扣买下 4090 并开启并网出租，利润瞬间翻正！`}
            </p>

            {/* Career Scorecard */}
            <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">账面现金</div>
                <div className="font-black text-amber-300">¥{state.cashRmb.toLocaleString()}</div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">实时投后估值</div>
                <div className="font-black text-violet-300">
                  ¥{(playerVal.totalValuationRmb / 10000).toFixed(1)}万
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">综合评级</div>
                <div className="font-black text-emerald-300">
                  {completedLabsCount >= 5 && state.completedAppTaskIds.length >= 10
                    ? 'SSS · 算力教父'
                    : completedLabsCount >= 3 || state.completedAppTaskIds.length >= 6
                    ? 'S · 智算掌舵人'
                    : state.gameOutcome === 'victory'
                    ? 'A · 潜力新星'
                    : 'B · 蓄力再战'}
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">14 大厂实战</div>
                <div className="font-black text-cyan-300">
                  {state.completedAppTaskIds.length} / {ALL_COMPANIES.length}
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">CS336 原理实验</div>
                <div className="font-black text-violet-300">{completedLabsCount} / 6</div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">第 15 巨头状态</div>
                <div className="font-black text-amber-300">
                  {state.market.ownModel.launched
                    ? `Arena #${state.market.ownModel.arenaRank}`
                    : '待无尽冲刺'}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {state.gameOutcome === 'victory' && (
                <button
                  type="button"
                  onClick={state.continueEndlessMode}
                  className="pixel-btn-emerald px-5 py-2 text-xs font-black cursor-pointer"
                >
                  ♾️ 进入无尽沙盒（继续冲刺 IPO &amp; Arena #1）
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCodex}
                className="pixel-btn px-4 py-2 text-xs font-bold text-amber-200 cursor-pointer"
              >
                导出 AI 学习笔记 ({state.unlockedCodexIds.length})
              </button>
              <button
                type="button"
                onClick={state.resetGame}
                className="pixel-btn-amber px-4 py-2 text-xs font-black cursor-pointer"
              >
                再开一局
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
