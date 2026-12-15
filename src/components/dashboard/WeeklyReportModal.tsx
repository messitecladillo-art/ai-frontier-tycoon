import React from 'react';
import { ArrowRight, Globe, Newspaper, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { getActiveOutfitId, getOutfitDef } from '@/engine/game/playerWardrobe';
import {
  getActivePolicyShock,
  getMidLateUnlockStatus,
  WORLD_EPOCHS,
} from '@/engine/game/virtualMarket';
import { buildNextWeekStrategicAdvice } from '@/engine/game/weeklyTelemetry';
import type { GameState, LabId, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface WeeklyReportModalProps {
  gameState: GameState;
  onClose: () => void;
  onOpenMarket: () => void;
  onJumpLab?: (lab: LabId) => void;
  onJumpScene?: (scene: WorldSceneId) => void;
}

const WEEKLY_AI_INSIGHT_CARDS: string[] = [
  '大模型不是搜索引擎，而是“预测下一个 Token”的概率引擎——需要准确事实时，一定要开联网检索或用 RAG 喂给它真实原文！',
  '3 秒钟清晰语音就能克隆出熟人音色；给爸妈提前约定 1 条「家庭防骗暗语」，胜过一百次事后懊悔。',
  '写提示词最有效的 4 步手术：角色视角 + 真实背景素材 + 明确格式字数 + 禁止编造红线，立刻告别假大空废话。',
  '买显卡跑本地模型，真正卡脖子的往往不是算力而是显存容量（VRAM）与显存带宽；INT4 量化能让显存占用立省约 75%！',
  '开源大模型（DeepSeek / Qwen / Llama）把顶级智商打到“白菜价”，中小团队和普通人也能在自家电脑零泄密跑 AI。',
  '看一眼背景招牌文字是否扭曲、手指是否变成 6 根，往往 5 秒就能识破 AI 生成的假新闻与伪造名人带货视频！',
  'Temperature（温度）越高，AI 越有创意但也越容易一本正经胡说八道；写代码、审合同时把温度降到 0~0.3 最稳妥。',
  '慢思考推理模型（如 R1 / o1）不是参数变大了，而是把算力花在「推理时先打草稿自查（Test-Time Compute）」。',
  '千万不要把公司未脱敏的合同、客户手机号或身份证照片直接发给开启了“对话用于训练”的公共网页聊天框！',
  'AI Agent 与普通聊天机器人的分水岭在于「工具调用（Function Calling / MCP）」——它不仅会说，还能查表、跑代码、办实事。',
  'AI 画图（Diffusion）并不是网上偷素材拼接，而是学会了如何把一团纯高斯噪点一步步雕刻还原成清晰像素。',
  'AI 时代最值钱的不是死记硬背，而是「提出好问题的能力、拆解任务的审美，以及永远保持验证事实的清醒头脑」。',
];

export const WeeklyReportModal: React.FC<WeeklyReportModalProps> = ({
  gameState,
  onClose,
  onOpenMarket,
  onJumpLab,
  onJumpScene,
}) => {
  const reportWeek = gameState.pendingWeeklyReportWeek;
  const report =
    reportWeek !== null
      ? gameState.financialHistory.find((r) => r.week === reportWeek) ??
        gameState.financialHistory[gameState.financialHistory.length - 1]
      : null;

  React.useEffect(() => {
    if (!report) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [report, onClose]);

  if (!report || gameState.gameOutcome !== 'playing') return null;

  const isProfit = report.netProfitRmb >= 0;
  const playerSpriteId = getOutfitDef(getActiveOutfitId()).spriteId;
  const weeklyInsight =
    WEEKLY_AI_INSIGHT_CARDS[(Math.max(1, report.week) - 1) % WEEKLY_AI_INSIGHT_CARDS.length];
  const epoch = WORLD_EPOCHS[gameState.market.epochIndex] ?? WORLD_EPOCHS[0];
  const latestChronicle = gameState.market.chronicle[0];
  const activePolicy = getActivePolicyShock(gameState.market);
  const completedLabsCount = Object.values(gameState.completedLabs).filter(Boolean).length;
  const maxHearts = Math.max(0, ...Object.values(gameState.friendship).map((v) => v ?? 0));
  const personalHeadline = gameState.market.ownModel.launched
    ? `📰 《智算晨报》头版：黑马「${gameState.companyName}」自研旗舰 ${gameState.market.ownModel.modelName} 稳居全球 Arena #${gameState.market.ownModel.arenaRank}！`
    : completedLabsCount >= 6
    ? `📰 《智算晨报》头版：全能奇才「${gameState.companyName}」全通 Stanford CS336 六大底层实验台！`
    : (gameState.solvedArenaIds ?? []).length >= 8
    ? `📰 《智算晨报》头版：「${gameState.companyName}」盲测全胜封神，被赞全镇最锐利的 AI 鉴伪评审！`
    : maxHearts >= 5
    ? `📰 《智算晨报》头版：佳话传遍三区！「${gameState.companyName}」与全球 AI 掌门人结下 5♥ 终极羁绊！`
    : (gameState.ownedDecorIds ?? []).includes('orange_cat_turing')
    ? `📰 《智算晨报》花边：「${gameState.companyName}」收养的像素橘猫「图灵」荣登小镇最萌算力吉祥物！`
    : gameState.stack.ownedGpuIds.length > 0
    ? `📰 《智算晨报》快讯：新锐工作室「${gameState.companyName}」点亮自有 GPU 集群，正式迈入本地推理时代！`
    : `📰 《智算晨报》观察：新邻居「${gameState.companyName}」在三大街区稳步崛起，正用人话拆解 AI 黑盒！`;

  const unlock = getMidLateUnlockStatus({
    week: gameState.week,
    ownedGpuIds: gameState.stack.ownedGpuIds,
    isOom: gameState.stack.isOom,
    completedTasksCount: gameState.completedAppTaskIds.length,
    completedLabsCount,
    completedRoundsCount: gameState.market.capital.completedRounds.length,
    ownModelLaunched: gameState.market.ownModel.launched,
  });
  const strategicAdvice = buildNextWeekStrategicAdvice(gameState, report);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div
        className={`max-h-[90vh] w-full max-w-xl overflow-y-auto p-5 ${
          isProfit ? 'pixel-panel-emerald' : 'pixel-panel-crimson'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="pixel-panel-dark flex h-16 w-16 shrink-0 items-center justify-center">
              <PixelSpritePortrait character={playerSpriteId} size={60} animateWalk />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel bg-black/45 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  WEEK {report.week} 结算战报
                </span>
                <span className="font-pixel bg-cyan-950 px-1.5 py-0.5 text-[10px] text-cyan-300">
                  {epoch.code} · {epoch.title}
                </span>
              </div>
              <h2 className="mt-1 flex items-center gap-1.5 text-lg font-black text-white">
                {isProfit ? (
                  <TrendingUp className="h-5 w-5 text-emerald-400" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-rose-400" />
                )}
                本周净利润：
                <span className={isProfit ? 'text-amber-300' : 'text-rose-300'}>
                  {isProfit ? '+' : ''}¥{report.netProfitRmb.toLocaleString()}
                </span>
              </h2>
              <div className="font-mono text-xs text-slate-300">
                结算后账面现金：<strong className="text-white">¥{gameState.cashRmb.toLocaleString()}</strong>{' '}
                · 声誉 {gameState.reputation}/100 · {unlock.currentPhaseLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Personalized Town Newspaper Front Page */}
        <div className="mt-3 border-l-2 border-amber-400 bg-amber-950/30 px-3 py-1.5 text-[11px] font-bold text-amber-100">
          {personalHeadline}
        </div>

        {/* Receipt Breakdown */}
        <div className="pixel-panel-dark mt-4 grid gap-2 p-3 font-mono text-xs sm:grid-cols-2">
          <div className="flex justify-between text-emerald-300">
            <span>+ 合同/自研 API 营收</span>
            <span>+¥{report.revenueRmb.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-lime-300">
            <span>+ 行业/并网/合规红利</span>
            <span>+¥{report.eventBonusRmb.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-cyan-300">
            <span>- API / 本地算力电费</span>
            <span>-¥{report.apiOrComputeCostRmb.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>- 固定开支与息费</span>
            <span>-¥{report.fixedOpsCostRmb.toLocaleString()}</span>
          </div>
          {(report.hallucinationPenaltyRmb > 0 || report.oomPenaltyRmb > 0) && (
            <div className="flex justify-between font-bold text-rose-400 sm:col-span-2">
              <span>- 幻觉 ({report.effectiveHallucinationPct}%) 与 OOM 事故赔付</span>
              <span>-¥{(report.hallucinationPenaltyRmb + report.oomPenaltyRmb).toLocaleString()}</span>
            </div>
          )}
        </div>

        {/* Multi-Week Cash & Net Profit SVG Sparkline */}
        {gameState.financialHistory.length >= 2 && (() => {
          const hist = gameState.financialHistory.slice(-10);
          const W = 480;
          const H = 82;
          const cashes = hist.map((r) => r.cashAfterRmb);
          const minC = Math.min(0, ...cashes);
          const maxC = Math.max(10000, ...cashes);
          const span = Math.max(1, maxC - minC);
          const pts = hist
            .map((r, idx) => {
              const x = 18 + (idx / Math.max(1, hist.length - 1)) * (W - 36);
              const y = H - 14 - ((r.cashAfterRmb - minC) / span) * (H - 26);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <div className="pixel-panel-dark mt-3 p-2.5">
              <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                <span>📊 近期账面现金曲线 (W{hist[0].week} → W{hist[hist.length - 1].week})</span>
                <span className="font-mono text-amber-300">
                  峰值 ¥{Math.max(...cashes).toLocaleString()}
                </span>
              </div>
              <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-full overflow-visible">
                <polyline
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.5"
                  points={pts}
                />
                {hist.map((r, idx) => {
                  const x = 18 + (idx / Math.max(1, hist.length - 1)) * (W - 36);
                  const y = H - 14 - ((r.cashAfterRmb - minC) / span) * (H - 26);
                  return (
                    <circle
                      key={r.week}
                      cx={x}
                      cy={y}
                      r="3.2"
                      fill={r.netProfitRmb >= 0 ? '#34d399' : '#fb7185'}
                    />
                  );
                })}
              </svg>
            </div>
          );
        })()}

        {/* Market & World Wire */}
        {latestChronicle && (
          <div className="pixel-panel-dark mt-3 space-y-1.5 border-l-2 border-cyan-400 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-black text-cyan-300">
                <Newspaper className="h-3.5 w-3.5" />
                第 {gameState.week} 周全球智算快讯
              </span>
              <span className="font-mono text-[11px]">
                <span className="text-emerald-400">
                  领涨 {latestChronicle.topGainerTicker} ({latestChronicle.topGainerPct >= 0 ? '+' : ''}
                  {latestChronicle.topGainerPct}%)
                </span>
                <span className="mx-1.5 text-slate-600">|</span>
                <span className="text-rose-400">
                  领跌 {latestChronicle.topLoserTicker} ({latestChronicle.topLoserPct >= 0 ? '+' : ''}
                  {latestChronicle.topLoserPct}%)
                </span>
              </span>
            </div>
            <div className="font-bold text-white">{latestChronicle.headline}</div>
            {activePolicy && (
              <div className="text-[11px] text-amber-300">
                🌍 地缘与能源冲击：{activePolicy.headline}
              </div>
            )}
          </div>
        )}

        {/* Events Log */}
        {report.events.length > 0 && (
          <div className="mt-3 max-h-24 space-y-1 overflow-y-auto px-1 text-[11px] text-slate-200">
            {report.events.slice(0, 4).map((ev) => (
              <div key={ev} className="flex items-start gap-1.5">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                <span>{ev}</span>
              </div>
            ))}
          </div>
        )}

        {/* Data-Driven Next-Week Strategic Advisor */}
        {strategicAdvice.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="text-[11px] font-black text-emerald-300">
              🧭 小像素下周破局建议（基于你当前的真实账面与模型短板）
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {strategicAdvice.map((tip) => (
                <div
                  key={tip.id}
                  className={`flex flex-col justify-between gap-1.5 border p-2.5 text-[11px] ${
                    tip.priority === 'critical'
                      ? 'border-rose-500/50 bg-rose-950/30'
                      : tip.priority === 'opportunity'
                      ? 'border-cyan-500/45 bg-cyan-950/25'
                      : 'border-amber-500/45 bg-amber-950/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-black text-white">{tip.title}</span>
                      <span className="shrink-0 bg-black/50 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                        {tip.badge}
                      </span>
                    </div>
                    <p className="mt-1 leading-snug text-slate-300">{tip.detail}</p>
                  </div>
                  {(tip.targetLab || tip.targetScene) && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (tip.targetLab && onJumpLab) onJumpLab(tip.targetLab);
                        else if (tip.targetScene && onJumpScene) onJumpScene(tip.targetScene);
                      }}
                      className="pixel-btn-cyan mt-1 w-fit px-2 py-0.5 text-[10px] font-black cursor-pointer"
                    >
                      {tip.targetLab ? `直达 ${tip.targetLab.toUpperCase()} →` : '一键前往 →'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weekly 1-Minute Real-World AI Myth-Busting Insight */}
        <div className="mt-3 border border-violet-500/40 bg-violet-950/25 px-3 py-2 text-[11px] leading-relaxed text-violet-100">
          <span className="font-black text-violet-300">💡 本周 AI 时代一分钟洞察：</span>
          {weeklyInsight}
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMarket();
            }}
            className="pixel-btn-cyan flex items-center gap-1.5 px-3.5 py-2 text-xs font-black cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>去全球交易所调仓 / 切路由</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-amber flex items-center gap-1.5 px-5 py-2 text-xs font-black cursor-pointer"
          >
            <span>开启第 {gameState.week} 周</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
