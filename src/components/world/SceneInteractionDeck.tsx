import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Gift,
  Microscope,
  Sparkles,
  Zap,
} from 'lucide-react';
import { GPU_CLUSTERS } from '@/engine/ai/vramScaling';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { pickWeeklyIndustryEvent } from '@/engine/game/industryEvents';
import { calculateJensenGpuQuote, COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, GameState, LabId, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface SceneInteractionDeckProps {
  companyId: CompanyId;
  gameState: GameState;
  onCompleteAppTask: (companyId: CompanyId) => void;
  onClaimPerk: (companyId: CompanyId) => void;
  onBuyGpu: (gpuId: string, creditsToSpend: number) => void;
  onBuyShares?: (companyId: CompanyId, shares: number) => void;
  onSellShares?: (companyId: CompanyId, shares: number) => void;
  onEnterLab: (lab: LabId) => void;
  onExitToStreet: (scene: WorldSceneId) => void;
}

export const SceneInteractionDeck: React.FC<SceneInteractionDeckProps> = ({
  companyId,
  gameState,
  onCompleteAppTask,
  onClaimPerk,
  onBuyGpu,
  onBuyShares,
  onSellShares,
  onEnterLab,
  onExitToStreet,
}) => {
  const company = COMPANY_SCENES[companyId];
  const task = company.appTask;
  const taskDone = gameState.completedAppTaskIds.includes(task.id);
  const perkClaimed = company.perk ? gameState.claimedPerkIds.includes(company.perk.id) : true;
  const labDone = gameState.completedLabs[company.linkedLabId];
  const weeklyEvt = pickWeeklyIndustryEvent(gameState.week);
  const gpuMarketMult =
    gameState.market?.gpuSpotMultiplier ?? (weeklyEvt ? weeklyEvt.gpuShopMultiplier : 1.0);
  const negotiatedJensenPct = gameState.market?.negotiation?.jensenExtraDiscountPct ?? 0;
  const companyAsset = gameState.market?.companies?.[companyId];

  const [selectedOptId, setSelectedOptId] = React.useState<string | null>(null);
  const [wrongFeedback, setWrongFeedback] = React.useState<string | null>(null);
  const [creditsSlider, setCreditsSlider] = React.useState<number>(
    Math.min(gameState.computeCredits, 600)
  );

  React.useEffect(() => {
    setSelectedOptId(null);
    setWrongFeedback(null);
    setCreditsSlider(Math.min(gameState.computeCredits, 600));
  }, [companyId, gameState.computeCredits]);

  const handleAnswer = (optId: string) => {
    if (taskDone) return;
    setSelectedOptId(optId);
    const opt = task.options.find((o) => o.id === optId);
    if (!opt) return;
    if (opt.isCorrect) {
      setWrongFeedback(null);
      onCompleteAppTask(companyId);
    } else {
      pixelSfx.error();
      setWrongFeedback(opt.feedback);
    }
  };

  const effectiveCreditsSlider = Math.min(creditsSlider, gameState.computeCredits);
  const correctOption = task.options.find((o) => o.isCorrect);
  const backStreet: WorldSceneId =
    company.district === 'west'
      ? 'street_west'
      : company.district === 'east'
      ? 'street_east'
      : 'street_frontier';
  const backLabel =
    company.district === 'west'
      ? '西区硅谷'
      : company.district === 'east'
      ? '东区国产'
      : '先锋超算';

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* LEFT 7 COLS: APPLICATION LAYER */}
      <div className="space-y-4 lg:col-span-7">
        <div className="pixel-panel p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="font-pixel px-2 py-0.5 text-[10px] font-bold text-slate-950"
                style={{ backgroundColor: company.accentColor }}
              >
                应用层大厅 · APP LAYER
              </span>
              <span className="text-xs font-bold text-slate-400">{company.tributeLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => onExitToStreet(backStreet)}
              className="pixel-btn flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回{backLabel}大街
            </button>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="pixel-panel-dark flex h-20 w-20 shrink-0 items-center justify-center">
              <PixelSpritePortrait character={company.npcSprite} size={72} animateWalk />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-lg font-black text-white">{company.npcName}</h2>
                <span className="text-xs font-bold" style={{ color: company.accentColor }}>
                  {company.npcRole}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{company.positioning}</p>
              <div
                className="pixel-panel-dark mt-2 border-l-2 p-2.5 text-xs leading-relaxed text-slate-100"
                style={{ borderLeftColor: company.accentColor }}
              >
                「{company.npcGreeting}」
              </div>
              {companyAsset && (
                <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-300">
                  <span className="bg-slate-900 px-1.5 py-0.5 font-black text-cyan-300">
                    {companyAsset.ticker} ¥{companyAsset.sharePriceRmb}
                  </span>
                  <span
                    className={
                      companyAsset.weeklyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {companyAsset.weeklyChangePct >= 0 ? '+' : ''}
                    {companyAsset.weeklyChangePct}%
                  </span>
                  <span className="text-slate-400">
                    虚拟估值 ${companyAsset.valuationBillionUsd}B · {companyAsset.driverTag}
                  </span>
                </div>
              )}
            </div>
          </div>

          {company.perk && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-2 border-cyan-500/40 bg-cyan-950/25 p-3">
              <div className="flex items-start gap-2.5">
                <Gift className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                <div>
                  <div className="text-xs font-black text-cyan-200">{company.perk.label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    {company.perk.description}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={perkClaimed}
                onClick={() => onClaimPerk(companyId)}
                className={`shrink-0 px-3 py-1.5 text-xs font-black cursor-pointer ${
                  perkClaimed ? 'pixel-btn text-emerald-300 opacity-60' : 'pixel-btn-cyan'
                }`}
              >
                {perkClaimed ? '✓ 已领取入库' : '免费领取'}
              </button>
            </div>
          )}
        </div>

        {/* Lao Huang's GPU Shop */}
        {company.hasGpuShop && (
          <div className="pixel-panel-emerald p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-lime-400" />
                <h3 className="text-sm font-black text-white">
                  老黄显卡直营店（支持算力积分抵扣！）
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-lime-300">
                当前积分: {gameState.computeCredits}⚡ (1⚡=¥10，最高抵 50%)
              </span>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              {gameState.gpuDiscountUnlocked && (
                <span className="bg-emerald-950/80 px-2.5 py-1 text-xs font-bold text-emerald-300">
                  ★ Lab 3 特权生效：老黄全场再打 85 折！
                </span>
              )}
              {negotiatedJensenPct > 0 && (
                <span className="bg-amber-950/80 px-2.5 py-1 text-xs font-bold text-amber-300">
                  🤝 谈判折上折生效：再减 {negotiatedJensenPct}%！
                </span>
              )}
              {gpuMarketMult !== 1.0 && (
                <span
                  className={`px-2.5 py-1 text-xs font-bold ${
                    gpuMarketMult > 1 ? 'bg-rose-950 text-rose-300' : 'bg-cyan-950 text-cyan-300'
                  }`}
                >
                  📰 本周行情：显卡现货价格 ×{gpuMarketMult}
                </span>
              )}
            </div>

            <div className="pixel-panel-dark mb-3 p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-200">
                  本次购卡动用算力积分：
                  <strong className="font-mono ml-1 text-amber-300">{effectiveCreditsSlider} ⚡</strong>
                  <span className="ml-2 text-emerald-400">
                    (最高抵减 ¥{(effectiveCreditsSlider * 10).toLocaleString()})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setCreditsSlider(gameState.computeCredits)}
                  className="text-[11px] font-bold text-cyan-300 underline cursor-pointer"
                >
                  拉满可用积分
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(10, gameState.computeCredits)}
                step={10}
                disabled={gameState.computeCredits < 10}
                value={effectiveCreditsSlider}
                onChange={(e) =>
                  setCreditsSlider(Math.min(gameState.computeCredits, Number(e.target.value)))
                }
                className="lab-slider w-full disabled:opacity-40"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {GPU_CLUSTERS.map((gpu) => {
                const owned = gameState.stack.ownedGpuIds.includes(gpu.id);
                const active =
                  gameState.stack.deployMode === 'local_gpu' &&
                  gameState.stack.activeGpuId === gpu.id;
                const quote = calculateJensenGpuQuote(
                  gpu.purchaseCostRmb,
                  Math.min(creditsSlider, gameState.computeCredits),
                  gameState.gpuDiscountUnlocked,
                  gpuMarketMult,
                  negotiatedJensenPct
                );

                return (
                  <div
                    key={gpu.id}
                    className={`flex flex-col justify-between p-3 ${
                      active ? 'border-2 border-lime-400 bg-[#142a18]' : 'pixel-panel-dark'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-white">{gpu.name}</span>
                        <span className="font-mono text-[11px] font-bold text-lime-300">
                          {gpu.vramGB}GB VRAM
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        带宽 {gpu.memoryBandwidthGBs} GB/s · 周电费运维 ¥{gpu.weeklyPowerAndOpsRmb}
                      </div>
                      {!owned && (
                        <div className="mt-2 font-mono text-xs">
                          <span className="text-slate-500 line-through">
                            ¥{quote.marketPriceRmb.toLocaleString()}
                          </span>
                          <span className="ml-2 font-black text-amber-400">
                            实付 ¥{quote.finalCashRmb.toLocaleString()}
                          </span>
                          {quote.usableCredits > 0 && (
                            <span className="ml-1 text-[10px] text-cyan-300">
                              +{quote.usableCredits}⚡
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onBuyGpu(gpu.id, Math.min(creditsSlider, gameState.computeCredits))
                      }
                      className={`mt-2.5 w-full py-1.5 text-xs font-black cursor-pointer ${
                        active
                          ? 'pixel-btn text-lime-300'
                          : owned
                          ? 'pixel-btn-cyan'
                          : 'pixel-btn-amber'
                      }`}
                    >
                      {active
                        ? '✓ 机房运行中'
                        : owned
                        ? '切换启用此显卡'
                        : `找老黄提货 (¥${quote.finalCashRmb.toLocaleString()})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Application-Layer Real-Life Scenario Task */}
        <div className="pixel-panel p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-black text-white">{task.title}</h3>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="bg-amber-950/70 px-2 py-0.5 font-bold text-amber-300">
                +¥{task.rewardCashRmb.toLocaleString()}
              </span>
              <span className="bg-cyan-950/70 px-2 py-0.5 font-bold text-cyan-300">
                +{task.rewardCredits}⚡积分
              </span>
            </div>
          </div>

          <p className="pixel-panel-dark mb-3 p-3 text-xs leading-relaxed text-slate-200">
            {task.scenario}
          </p>

          <div className="space-y-2">
            {task.options.map((opt) => {
              const isPicked = selectedOptId === opt.id;
              const highlightSuccess = taskDone && opt.isCorrect;
              const highlightWrong = !taskDone && isPicked && !opt.isCorrect;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={taskDone}
                  onClick={() => handleAnswer(opt.id)}
                  className={`flex w-full items-start gap-2.5 p-3 text-left text-xs transition-all cursor-pointer ${
                    highlightSuccess
                      ? 'border-2 border-emerald-400 bg-emerald-950/50 text-emerald-100'
                      : highlightWrong
                      ? 'border-2 border-rose-500 bg-rose-950/40 text-rose-200'
                      : 'pixel-panel-dark text-slate-200 hover:border-cyan-400'
                  }`}
                >
                  <span className="font-pixel mt-0.5 uppercase text-cyan-400">{opt.id}.</span>
                  <span className="leading-relaxed">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {wrongFeedback && (
            <div className="mt-3 flex items-start gap-2 border-2 border-rose-500/60 bg-rose-950/40 p-2.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{wrongFeedback}（别慌，换个思路再选一次！）</span>
            </div>
          )}

          {taskDone && correctOption && (
            <div className="mt-3 space-y-1.5 border-2 border-emerald-500/60 bg-emerald-950/35 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-black text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>实战过关！已盖章并发放现金与算力积分</span>
              </div>
              <p className="text-slate-200">{correctOption.feedback}</p>
              <p className="border-t border-emerald-800/70 pt-1.5 font-bold text-amber-200">
                💡 大白话复盘：{task.takeaway}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT 5 COLS: OPTIONAL PRINCIPLE LAYER PORTAL */}
      <div className="space-y-4 lg:col-span-5">
        <div
          className={`p-5 ${
            labDone ? 'pixel-panel-emerald' : 'border-2 border-violet-500/70 bg-[#17132c]'
          }`}
          style={{
            boxShadow: 'inset 2px 2px 0 rgba(196,181,253,0.18), 0 4px 0 #080614',
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="font-pixel bg-violet-950 px-2 py-1 text-[10px] text-violet-300">
              OPTIONAL // 原理层深潜传送门
            </span>
            <span
              className={`px-2 py-0.5 text-[11px] font-bold ${
                labDone ? 'bg-emerald-900 text-emerald-200' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {labDone ? '★ 已掌握底层原理' : '选修 · 好奇再进'}
            </span>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-violet-400 bg-violet-950/80">
              <Microscope className="h-6 w-6 text-violet-300" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">{company.deepDiveTitle}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {company.deepDiveHook}
              </p>
            </div>
          </div>

          <div className="pixel-panel-dark mt-4 space-y-2 p-3 text-xs">
            <div className="font-bold text-cyan-300">为什么值得深潜？（绝非枯燥说教）</div>
            <ul className="space-y-1 text-slate-300">
              <li>• 全部浏览器本地实时真算，亲手拖拽滑块立刻看透 AI 黑盒</li>
              <li>• 不强迫通关：就算先跳过，光玩大世界应用层也能正常赚钱买卡</li>
              <li className="font-bold text-amber-300">• 通关额外奖励：{company.deepDiveRewardLabel}</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onEnterLab(company.linkedLabId)}
            className="pixel-btn-cyan mt-4 flex w-full items-center justify-center gap-2 py-2.5 text-xs font-black cursor-pointer"
          >
            <Zap className="h-4 w-4" />
            <span>
              {labDone ? '重温原理实验台' : '揭开黑盒：进入真计算实验台'} (
              {company.linkedLabId.toUpperCase()})
            </span>
          </button>
        </div>

        {/* In-Building Live Stock Express Counter */}
        {companyAsset && onBuyShares && onSellShares && (() => {
          const holding = gameState.market?.portfolio?.[companyId];
          const shares = holding?.shares ?? 0;
          const unrealized =
            shares > 0 ? Math.round((companyAsset.sharePriceRmb - holding!.avgCostRmb) * shares) : 0;
          const isUp = companyAsset.weeklyChangePct >= 0;
          return (
            <div className="pixel-panel-dark space-y-2.5 border-amber-500/40 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-amber-300">
                  📈 门前证券快车道 · {companyAsset.ticker}
                </span>
                <span
                  className={`font-mono font-black ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}
                >
                  ¥{companyAsset.sharePriceRmb}/股 ({isUp ? '+' : ''}
                  {companyAsset.weeklyChangePct}%)
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#080d1a] px-2.5 py-1.5 font-mono text-[11px]">
                <span className="text-slate-400">当前持股：{shares} 股</span>
                <span className={unrealized >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                  浮盈：{unrealized >= 0 ? '+' : ''}¥{unrealized.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onBuyShares(companyId, 5)}
                  className="pixel-btn-emerald flex-1 py-1 text-[11px] font-black cursor-pointer"
                >
                  现场买 5 股
                </button>
                <button
                  type="button"
                  onClick={() => onBuyShares(companyId, 20)}
                  className="pixel-btn-amber flex-1 py-1 text-[11px] font-black cursor-pointer"
                >
                  加仓 20 股
                </button>
                {shares > 0 && (
                  <button
                    type="button"
                    onClick={() => onSellShares(companyId, Math.min(shares, 5))}
                    className="pixel-btn flex-1 py-1 text-[11px] font-bold text-rose-300 cursor-pointer"
                  >
                    卖 5 股止盈
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        <div className="pixel-panel p-4">
          <h4 className="mb-2 text-xs font-black text-slate-200">我的生态背包（随时跨厂联动）</h4>
          <div className="space-y-2 text-xs">
            <div className="pixel-panel-dark flex items-center justify-between gap-2 p-2.5">
              <span className="shrink-0 text-slate-400">已领开源权重</span>
              <span className="font-mono text-right font-bold text-cyan-300">
                {gameState.ownedOpenModels.length > 0
                  ? gameState.ownedOpenModels.join(' · ')
                  : '尚未领取（快去开源/深度求索/千问/巴黎开源白嫖）'}
              </span>
            </div>
            <div className="pixel-panel-dark flex items-center justify-between p-2.5">
              <span className="text-slate-400">云端 API 累计折扣</span>
              <span className="font-mono font-bold text-emerald-300">
                -{gameState.stack.apiDiscountPct}%
              </span>
            </div>
            <div className="pixel-panel-dark flex items-center justify-between p-2.5">
              <span className="text-slate-400">模型对齐 / 慢思考</span>
              <span className="font-mono font-bold text-violet-300">
                {gameState.stack.alignmentScore}分 · {gameState.stack.thinkingBudgetTokens} Tok草稿
              </span>
            </div>
            <div className="pixel-panel-dark flex items-center justify-between p-2.5">
              <span className="text-slate-400">自有显卡机柜</span>
              <span className="font-mono font-bold text-amber-300">
                {gameState.stack.ownedGpuIds.length > 0
                  ? `${gameState.stack.ownedGpuIds.length} 套算力节点`
                  : '暂无（去绿厂找老黄抵扣提货）'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
