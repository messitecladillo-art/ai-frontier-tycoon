import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Lock,
  MessageSquare,
  Rocket,
  Send,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import {
  NEGOTIATION_QUICK_PITCHES,
  runLiveOrOfflineNegotiation,
  type NegotiationTarget,
  type NegotiationTurn,
} from '@/engine/ai/negotiationEngine';
import {
  PLAYGROUND_PRESETS,
  runOwnModelPlayground,
  type OwnModelPlaygroundReply,
} from '@/engine/game/ownModelPlayground';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import {
  computePlayerValuation,
  evaluateOwnModelPerformance,
  getMidLateUnlockStatus,
  REGIONAL_PROFILES,
  type OwnModelStrategy,
} from '@/engine/game/virtualMarket';
import { useGameStore } from '@/store/gameStore';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

export const EndgameArenaAndNegotiation: React.FC = () => {
  const state = useGameStore();
  const { market, stack, cashRmb, week, completedAppTaskIds, completedLabs, reputation } = state;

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

  const unlock = getMidLateUnlockStatus({
    week,
    ownedGpuIds: stack.ownedGpuIds,
    isOom: stack.isOom,
    completedTasksCount: completedAppTaskIds.length,
    completedLabsCount,
    completedRoundsCount: market.capital.completedRounds.length,
    ownModelLaunched: market.ownModel.launched,
  });

  const [negTarget, setNegTarget] = React.useState<NegotiationTarget>('vc_investor');
  const [inputPitch, setInputPitch] = React.useState('');
  const [negBusy, setNegBusy] = React.useState(false);
  const [turns, setTurns] = React.useState<NegotiationTurn[]>([]);

  const [draftName, setDraftName] = React.useState(market.ownModel.modelName);
  const [draftStrategy, setDraftStrategy] = React.useState<OwnModelStrategy>(
    market.ownModel.strategy
  );
  const [draftPrice, setDraftPrice] = React.useState(market.ownModel.pricePer1MTokensRmb);
  const [pgInput, setPgInput] = React.useState(PLAYGROUND_PRESETS[0].prompt);
  const [pgReply, setPgReply] = React.useState<OwnModelPlaygroundReply | null>(null);

  const livePerf = evaluateOwnModelPerformance({
    ownModel: market.ownModel.launched
      ? market.ownModel
      : {
          ...market.ownModel,
          modelName: draftName || 'Pixel-R1-Pro',
          strategy: draftStrategy,
          pricePer1MTokensRmb: draftPrice,
        },
    market,
    miniModelLoss: stack.miniModelLoss,
    bpeCharsPerToken: stack.bpeCharsPerToken,
    cleanlinessScore: stack.cleanlinessScore,
    poisonLeakCount: stack.poisonLeakCount,
    alignmentScore: stack.alignmentScore,
    thinkingBudgetTokens: stack.thinkingBudgetTokens,
    activeModelSpecId: stack.activeModelSpecId,
    ownedGpuIds: stack.ownedGpuIds,
    completedLabsCount,
    ownedOpenModelsCount: state.ownedOpenModels.length,
    reputation,
    isOom: stack.isOom,
  });

  const handleSendPitch = async (textToSend?: string) => {
    const msg = (textToSend ?? inputPitch).trim();
    if (!msg || negBusy || !unlock.negotiationUnlocked) return;
    setNegBusy(true);
    setInputPitch('');

    const currentScore =
      negTarget === 'vc_investor'
        ? market.negotiation.vcLeverageScore
        : market.negotiation.jensenLeverageScore;

    const result = await runLiveOrOfflineNegotiation({
      target: negTarget,
      playerMessage: msg,
      currentScore,
      useLiveApi: stack.useLiveApi,
      liveApiCreds: stack.liveApiCreds,
      snap: {
        companyName: state.companyName,
        week,
        reputation,
        weeklyRevenueRmb: preview.revenueRmb,
        valuationRmb: valuation.totalValuationRmb,
        ownedGpuCount: stack.ownedGpuIds.length,
        completedTasksCount: completedAppTaskIds.length,
        completedLabsCount,
        hallucinationPct: preview.effectiveHallucinationPct,
        hasZeroPoison: stack.poisonLeakCount === 0,
        hasAlignmentPass: completedLabs.lab4,
        hasVramPass: completedLabs.lab3,
        datacenterRegion: REGIONAL_PROFILES[market.datacenterRegion].name,
      },
    });

    state.recordNegotiationOutcome({
      target: negTarget,
      scoreDelta: result.leverageScoreDelta,
      vcDilutionDiscountPct: result.grantedVcDilutionDiscountPct,
      jensenExtraDiscountPct: result.grantedJensenExtraDiscountPct,
      summary: `${result.leverageTag} (${result.isLiveLlm ? 'Live LLM' : '实盘引擎'})`,
    });

    setTurns((prev) => [
      ...prev.slice(-6),
      { round: prev.length + 1, speaker: 'player', text: msg },
      {
        round: prev.length + 2,
        speaker: 'counterparty',
        text: result.replyText,
        moodDelta: result.leverageScoreDelta,
        leverageTag: result.leverageTag,
      },
    ]);
    setNegBusy(false);
  };

  const quickPitches = NEGOTIATION_QUICK_PITCHES.filter((q) => q.target === negTarget);

  return (
    <section className="space-y-4">
      {/* 3-Stage Career Progression Bar */}
      <div className="pixel-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-black text-white">
              中后期进阶路线 · 从应用创业者成长为「全球第 15 家 AI 模型巨头」
            </h3>
          </div>
          <span className="font-pixel bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            当前阶段：{unlock.currentPhaseLabel}
          </span>
        </div>

        <div className="mt-3 grid gap-2.5 md:grid-cols-3">
          <div className="pixel-panel-emerald p-3 text-xs">
            <div className="font-pixel text-[10px] text-emerald-300">PHASE 1 · 前期存活</div>
            <div className="mt-0.5 font-black text-white">探索 14 大厂 · 赚现金与积分 · 买首张卡</div>
            <div className="mt-1 text-[11px] text-emerald-200/90">✓ 已激活（新手零门槛起步）</div>
          </div>
          <div
            className={`p-3 text-xs ${
              unlock.negotiationUnlocked ? 'pixel-panel-cyan' : 'pixel-panel-dark opacity-75'
            }`}
          >
            <div className="font-pixel text-[10px] text-cyan-300">PHASE 2 · 中期资本博弈</div>
            <div className="mt-0.5 font-black text-white">大佬圆桌谈判室（压 VC 稀释 / 谈老黄折上折）</div>
            <div className="mt-1 text-[11px] text-slate-300">
              {unlock.negotiationUnlocked ? '✓ 已解锁，可随时上桌议价！' : `🔒 ${unlock.negotiationReason}`}
            </div>
          </div>
          <div
            className={`p-3 text-xs ${
              market.ownModel.launched
                ? 'pixel-panel-amber'
                : unlock.ownModelUnlocked
                ? 'pixel-panel-emerald'
                : 'pixel-panel-dark opacity-75'
            }`}
          >
            <div className="font-pixel text-[10px] text-amber-300">PHASE 3 · 后期巨头入局</div>
            <div className="mt-0.5 font-black text-white">发布自研大模型 · 冲击 Chatbot Arena #1</div>
            <div className="mt-1 text-[11px] text-slate-300">
              {market.ownModel.launched
                ? `★ 已发布「${market.ownModel.modelName}」· Arena #${livePerf.arenaRank}`
                : unlock.ownModelUnlocked
                ? '✓ 全部门槛已达标，立刻发布模型！'
                : '🔒 需满足右侧 3 项中后期硬核门槛'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* ================= LEFT 5 COLS: PHASE 2 NEGOTIATION DESK ================= */}
        <div className="space-y-3 lg:col-span-5">
          <div className="pixel-panel p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                <h4 className="text-sm font-black text-white">中期解锁 · 大佬圆桌谈判室</h4>
              </div>
              <span className="bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                {stack.useLiveApi && stack.liveApiCreds.apiKey ? '🌐 Live LLM 模式' : '⚡ 实盘语义核验'}
              </span>
            </div>

            {!unlock.negotiationUnlocked ? (
              <div className="pixel-panel-dark space-y-2 p-4 text-center">
                <Lock className="mx-auto h-7 w-7 text-slate-500" />
                <div className="text-xs font-black text-slate-200">谈判桌暂未开放（需进入中期阶段）</div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {unlock.negotiationReason}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Counterparty Selector */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNegTarget('vc_investor');
                      setTurns([]);
                    }}
                    className={`p-2 text-left text-xs cursor-pointer ${
                      negTarget === 'vc_investor' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <div className="font-black">🦄 一线 VC 合伙人</div>
                    <div className="text-[10px] opacity-85">
                      已谈妥稀释减免 -{market.negotiation.vcDilutionDiscountPct}%
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNegTarget('jensen_gpu');
                      setTurns([]);
                    }}
                    className={`p-2 text-left text-xs cursor-pointer ${
                      negTarget === 'jensen_gpu' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <div className="font-black">🧥 皮衣老黄</div>
                    <div className="text-[10px] opacity-85">
                      已谈妥折上折 -{market.negotiation.jensenExtraDiscountPct}%
                    </div>
                  </button>
                </div>

                {/* Counterparty Status Card */}
                <div className="pixel-panel-dark flex items-center gap-3 p-3">
                  <PixelSpritePortrait
                    character={negTarget === 'vc_investor' ? 'client_ceo' : 'npc_jensen'}
                    size={56}
                    animateWalk
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex items-center justify-between">
                      <strong className="text-white">
                        {negTarget === 'vc_investor' ? '硅谷/红杉智算合伙人' : '绿厂皮衣老黄'}
                      </strong>
                      <span className="font-mono text-[11px] text-amber-300">
                        筹码分{' '}
                        {negTarget === 'vc_investor'
                          ? market.negotiation.vcLeverageScore
                          : market.negotiation.jensenLeverageScore}
                        /100
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full bg-slate-800">
                      <div
                        className="h-full bg-amber-400"
                        style={{
                          width: `${
                            negTarget === 'vc_investor'
                              ? market.negotiation.vcLeverageScore
                              : market.negotiation.jensenLeverageScore
                          }%`,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {negTarget === 'vc_investor'
                        ? '谈出真实低幻觉/ARR/显卡壁垒，可把下轮融资稀释最多压低 5%！'
                        : '展示 CS336 量化与集群规划，可获老黄全场显卡最高额外 8% 折上折！'}
                    </p>
                  </div>
                </div>

                {/* Chat Log */}
                <div className="pixel-panel-dark max-h-48 space-y-2 overflow-y-auto p-3 text-xs">
                  {turns.length === 0 ? (
                    <div className="text-slate-400">
                      「{negTarget === 'vc_investor'
                        ? '坐吧。听说你们想要更低稀释比例？把你们真实的数据、幻觉率和算力壁垒亮出来看看。'
                        : '欢迎来绿厂 VIP 室！想在 85 折基础上再拿战略折扣？说说你凭什么让我让利？'}」
                    </div>
                  ) : (
                    turns.map((t) => (
                      <div
                        key={`${t.round}-${t.speaker}`}
                        className={`p-2 ${
                          t.speaker === 'player'
                            ? 'ml-4 bg-cyan-950/60 text-cyan-100'
                            : 'mr-4 bg-slate-900 text-amber-100'
                        }`}
                      >
                        <div className="mb-0.5 flex items-center justify-between text-[10px] opacity-75">
                          <span>{t.speaker === 'player' ? '你（CEO）' : '对方回应'}</span>
                          {t.leverageTag && (
                            <span
                              className={
                                (t.moodDelta ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'
                              }
                            >
                              {t.leverageTag} ({(t.moodDelta ?? 0) >= 0 ? '+' : ''}
                              {t.moodDelta})
                            </span>
                          )}
                        </div>
                        <div className="leading-relaxed">{t.text}</div>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick Pitches */}
                <div className="flex flex-wrap gap-1.5">
                  {quickPitches.map((qp) => (
                    <button
                      key={qp.id}
                      type="button"
                      disabled={negBusy}
                      onClick={() => handleSendPitch(qp.text)}
                      className="pixel-btn px-2 py-1 text-[10px] font-bold text-cyan-200 cursor-pointer"
                    >
                      💬 {qp.label}
                    </button>
                  ))}
                </div>

                {/* Custom Pitch Input */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={inputPitch}
                    onChange={(e) => setInputPitch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendPitch();
                    }}
                    placeholder="输入你的真实谈判论据（如：INT4量化 / 零毒化语料 / 绿电毛利）..."
                    className="pixel-panel-dark flex-1 px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    disabled={negBusy || !inputPitch.trim()}
                    onClick={() => handleSendPitch()}
                    className="pixel-btn-cyan flex items-center gap-1 px-3 py-1.5 text-xs font-black disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    发送
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT 7 COLS: PHASE 3 15TH AI VENDOR & ARENA ================= */}
        <div className="space-y-3 lg:col-span-7">
          <div className="pixel-panel p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                <h4 className="text-sm font-black text-white">
                  中后期终极玩法 · 成为全球第 15 家 AI 模型厂商 & Chatbot Arena 冲榜
                </h4>
              </div>
              <span className="font-mono text-xs font-black text-amber-300">
                当前预估 Elo：{livePerf.arenaElo} (Rank #{livePerf.arenaRank})
              </span>
            </div>

            {/* Launch Gate OR Live Control Deck */}
            {!market.ownModel.launched ? (
              <div className="space-y-3">
                <div className="pixel-panel-dark space-y-2 p-3">
                  <div className="text-xs font-black text-cyan-300">
                    📋 成长中后期发布门槛（确保从应用层稳步成长后再自立门户）：
                  </div>
                  {unlock.ownModelChecklist.map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-xs">
                      {item.done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <span className={item.done ? 'text-emerald-200' : 'text-slate-400'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Model Launch Configurator */}
                <div className="pixel-panel-dark space-y-3 p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">自研旗舰模型代号</label>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="mt-1 w-full border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">
                        对外 API 定价：
                        <strong className="ml-1 font-mono text-amber-300">
                          ¥{draftPrice.toFixed(1)} / 1M Tokens
                        </strong>
                      </label>
                      <input
                        type="range"
                        min={2}
                        max={30}
                        step={0.5}
                        value={draftPrice}
                        onChange={(e) => setDraftPrice(Number(e.target.value))}
                        className="lab-slider mt-2 w-full"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setDraftStrategy('open_weight')}
                      className={`p-2.5 text-left text-xs cursor-pointer ${
                        draftStrategy === 'open_weight' ? 'pixel-panel-emerald' : 'pixel-btn text-slate-300'
                      }`}
                    >
                      <div className="font-black text-white">🐋 开源权重路线 (DeepSeek / Qwen 范式)</div>
                      <div className="mt-0.5 text-[10px] text-slate-300">
                        VC 估值倍数 +2.2× · 爆涨 GitHub Stars · 收取政企私有化授权费
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftStrategy('closed_api')}
                      className={`p-2.5 text-left text-xs cursor-pointer ${
                        draftStrategy === 'closed_api' ? 'pixel-panel-amber' : 'pixel-btn text-slate-300'
                      }`}
                    >
                      <div className="font-black text-white">🔒 闭源旗舰 API (OpenAI / Claude 范式)</div>
                      <div className="mt-0.5 text-[10px] text-slate-300">
                        100% 直接吃满全额 API 调用毛利 · 适合超高 Elo 统治级模型
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!unlock.ownModelUnlocked}
                    onClick={() =>
                      state.launchOwnModel({
                        modelName: draftName,
                        strategy: draftStrategy,
                        pricePer1MTokensRmb: draftPrice,
                      })
                    }
                    className={`flex w-full items-center justify-center gap-2 py-2.5 text-xs font-black cursor-pointer ${
                      unlock.ownModelUnlocked
                        ? 'pixel-btn-amber'
                        : 'pixel-btn text-slate-500 opacity-60'
                    }`}
                  >
                    <Rocket className="h-4 w-4" />
                    <span>
                      {unlock.ownModelUnlocked
                        ? `正式发布「${draftName || 'Pixel-R1-Pro'}」· 跻身全球第 15 大 AI 厂商！`
                        : '请先达成上方 3 项中后期里程碑即可解锁发布'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* Live Launched 15th Vendor Console */
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-4 font-mono">
                  <div className="pixel-panel-emerald p-2.5 text-center">
                    <div className="text-[10px] text-emerald-200">Arena 实时排名</div>
                    <div className="text-lg font-black text-white">#{livePerf.arenaRank}</div>
                    <div className="text-[10px] text-amber-300">Elo {livePerf.arenaElo}</div>
                  </div>
                  <div className="pixel-panel-dark p-2.5 text-center">
                    <div className="text-[10px] text-slate-400">全网 API 份额</div>
                    <div className="text-lg font-black text-cyan-300">{livePerf.marketSharePct}%</div>
                    <div className="text-[10px] text-slate-400">{livePerf.weeklyPublicTokensM}M Tok/周</div>
                  </div>
                  <div className="pixel-panel-dark p-2.5 text-center">
                    <div className="text-[10px] text-slate-400">每周公网 API 创收</div>
                    <div className="text-lg font-black text-amber-300">
                      +¥{livePerf.weeklyPublicRevenueRmb.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-rose-300">
                      推理电费 -¥{livePerf.weeklyServeCostRmb.toLocaleString()}
                    </div>
                  </div>
                  <div className="pixel-panel-dark p-2.5 text-center">
                    <div className="text-[10px] text-slate-400">社区 GitHub Stars</div>
                    <div className="flex items-center justify-center gap-1 text-lg font-black text-violet-300">
                      <Star className="h-4 w-4 text-amber-400" />
                      {(livePerf.githubStars / 1000).toFixed(1)}k
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {market.ownModel.strategy === 'open_weight' ? '开源生态加成' : '闭源直营'}
                    </div>
                  </div>
                </div>

                {livePerf.capacityOverloaded && (
                  <div className="pixel-panel-crimson flex items-center gap-2 p-2.5 text-xs text-rose-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>
                      <strong>算力吞吐告急！</strong>你的模型太火爆，公网调用需求已撑爆当前显卡吞吐上限——去绿厂增购 A100 / H100 立刻释放翻倍 API 收入！
                    </span>
                  </div>
                )}

                {/* Live Price & Strategy Tuner */}
                <div className="pixel-panel-dark flex flex-wrap items-center justify-between gap-3 p-3 text-xs">
                  <div className="min-w-[200px] flex-1">
                    <div className="flex justify-between">
                      <span className="font-bold text-slate-200">实时调整对外 API 定价（打价格战或收溢价）</span>
                      <span className="font-mono font-black text-amber-300">
                        ¥{market.ownModel.pricePer1MTokensRmb.toFixed(1)} / 1M
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={30}
                      step={0.5}
                      value={market.ownModel.pricePer1MTokensRmb}
                      onChange={(e) =>
                        state.updateOwnModelConfig({ pricePer1MTokensRmb: Number(e.target.value) })
                      }
                      className="lab-slider mt-1.5 w-full"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => state.updateOwnModelConfig({ strategy: 'open_weight' })}
                      className={`px-2.5 py-1.5 text-[11px] font-black cursor-pointer ${
                        market.ownModel.strategy === 'open_weight'
                          ? 'pixel-btn-emerald'
                          : 'pixel-btn text-slate-300'
                      }`}
                    >
                      切开源权重
                    </button>
                    <button
                      type="button"
                      onClick={() => state.updateOwnModelConfig({ strategy: 'closed_api' })}
                      className={`px-2.5 py-1.5 text-[11px] font-black cursor-pointer ${
                        market.ownModel.strategy === 'closed_api'
                          ? 'pixel-btn-amber'
                          : 'pixel-btn text-slate-300'
                      }`}
                    >
                      切闭源 API
                    </button>
                  </div>
                </div>

                {/* Live Playground: Chat Directly With Your Own Launched 15th Giant Model! */}
                <div className="pixel-panel-dark space-y-2.5 border-cyan-500/45 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-cyan-300">
                      💬 现场试聊你的第 15 巨头模型「{market.ownModel.modelName}」（真实映射 Lab 0~5 调校参数！）
                    </span>
                    <button
                      type="button"
                      onClick={() => setPgReply(runOwnModelPlayground(state, pgInput))}
                      className="pixel-btn-cyan px-3 py-1 text-[11px] font-black cursor-pointer"
                    >
                      ▶ 现场试跑回答
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYGROUND_PRESETS.map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => {
                          setPgInput(pr.prompt);
                          setPgReply(runOwnModelPlayground(state, pr.prompt));
                        }}
                        className="pixel-btn px-2 py-1 text-[10px] font-bold text-slate-200 cursor-pointer"
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={pgInput}
                    onChange={(e) => setPgInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setPgReply(runOwnModelPlayground(state, pgInput));
                    }}
                    placeholder="向你自己训出的第 15 巨头旗舰模型提问..."
                    className="pixel-panel-dark w-full px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                  {pgReply && (
                    <div className="space-y-1.5 rounded border border-slate-700 bg-[#070b17] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-[10px] text-amber-300">
                          实测评级：{pgReply.qualityTag}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {pgReply.diagnostics[0]}
                        </span>
                      </div>
                      {pgReply.thinkingTrace && (
                        <div className="border-l-2 border-violet-400 bg-violet-950/30 p-2 font-mono text-[10px] text-violet-200">
                          {pgReply.thinkingTrace}
                        </div>
                      )}
                      <div className="text-xs leading-relaxed text-emerald-100">{pgReply.answer}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Global Chatbot Arena Live Leaderboard */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-black text-white">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  全球 Chatbot Arena 盲测天梯榜（通关 CS336 Lab 1~5 直接拉高你的 Elo！）
                </span>
                <span className="text-[10px] text-slate-400">数据每回合与全网路由实时联动</span>
              </div>
              <div className="space-y-1.5">
                {livePerf.leaderboard.map((row) => (
                  <div
                    key={row.id}
                    className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 font-mono text-xs ${
                      row.isPlayer
                        ? 'border-2 border-amber-400 bg-amber-950/35 text-amber-100'
                        : 'pixel-panel-dark text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-6 text-center font-black ${
                          row.rank === 1
                            ? 'text-amber-300'
                            : row.rank <= 3
                            ? 'text-cyan-300'
                            : 'text-slate-400'
                        }`}
                      >
                        #{row.rank}
                      </span>
                      <div>
                        <span className="font-sans font-black text-white">{row.name}</span>
                        <span className="ml-2 font-sans text-[11px] text-slate-400">
                          {row.vendor}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="bg-slate-900 px-1.5 py-0.5 text-[10px] text-cyan-300">
                        {row.campLabel}
                      </span>
                      <span className="text-slate-300">¥{row.pricePer1MRmb}/1M</span>
                      <span className="w-16 text-right font-black text-emerald-300">
                        Elo {row.elo}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
