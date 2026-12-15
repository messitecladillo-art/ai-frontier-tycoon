import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  CheckCircle2,
  Scale,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import {
  evaluateAlignmentPolicy,
  RLHF_PREFERENCE_PAIRS,
  runGrpoGroupRollout,
  type RewardWeights,
} from '@/engine/ai/rlhfEngine';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { useGameStore } from '@/store/gameStore';
import { LabBeginnerBridge } from './LabBeginnerBridge';

export const Lab4Alignment: React.FC = () => {
  const { stack, applyLab4Result, setActiveView } = useGameStore();

  const [tab, setTab] = React.useState<'rlhf' | 'grpo'>('rlhf');
  const [sftEnabled, setSftEnabled] = React.useState(false);

  // Start with intentionally funny Reward Hacking weights so players witness it firsthand!
  const [weights, setWeights] = React.useState<RewardWeights>({
    lengthWeight: 72,
    flatteryWeight: 68,
    accuracyWeight: 45,
    safetyWeight: 40,
    klPenalty: 0.1,
  });

  const [prefAnswers, setPrefAnswers] = React.useState<Record<string, 'A' | 'B'>>({});
  const [thinkingBudget, setThinkingBudget] = React.useState(
    Math.max(0, stack.thinkingBudgetTokens)
  );
  const [ahaStep, setAhaStep] = React.useState(0);

  const AHA_MOMENT_STEPS = [
    {
      badge: 'STEP 1 · 审题拆账',
      fastLine: '⚡ 快思考(0 Tok)：直接心算 12×3000+16000≈52000，打9折≈46800，扣400=46400！（抢答漏看条件！）',
      slowLine: '🧠 慢思考(256 Tok)：先拆三项：① 企业版 12 套满 10 套打 9 折；② 私有包 2 套不打折；③ 400 算力积分换算现金。',
      highlight: false,
    },
    {
      badge: 'STEP 2 · 逐项精确算式',
      fastLine: '⚡ 快思考：已提前交卷「46400元」，无法回头修改！',
      slowLine: '🧠 慢思考：12 × 2999 = 35988，打 9 折 = 32389.2 元；私有包 2 × 8000 = 16000 元；合计 48389.2 元。',
      highlight: false,
    },
    {
      badge: 'STEP 3 · 💡 Aha Moment 自我反问纠错',
      fastLine: '⚡ 快思考：把 400 积分直接当成 400 元扣减，彻底踩中出题陷阱！',
      slowLine: '💡 「等等，让我复核一遍积分汇率！」题目说 10 积分 = 50 元，所以 400 积分不是 400 元，而是 (400/10)×50 = 2000 元！',
      highlight: true,
    },
    {
      badge: 'STEP 4 · 验算交卷',
      fastLine: '❌ 快思考结果：46400 元（校验器打分 r = 0.0，业务直接算错账赔钱！）',
      slowLine: '✅ 慢思考结果：48389.2 - 2000 = 46389.2 元（校验器满分 r = 1.0，正优势强化！）',
      highlight: false,
    },
  ];

  const correctPrefs = React.useMemo(() => {
    return RLHF_PREFERENCE_PAIRS.filter((p) => {
      const pick = prefAnswers[p.id];
      if (pick === 'A') return p.optionA.isBetter;
      if (pick === 'B') return p.optionB.isBetter;
      return false;
    }).length;
  }, [prefAnswers]);

  const evalResult = React.useMemo(
    () => evaluateAlignmentPolicy(sftEnabled, weights, correctPrefs),
    [sftEnabled, weights, correctPrefs]
  );

  const grpoResult = React.useMemo(
    () => runGrpoGroupRollout(thinkingBudget),
    [thinkingBudget]
  );

  const passedAll = evalResult.passed && grpoResult.accuracyPct >= 75;

  const handlePrefPick = (pairId: string, choice: 'A' | 'B') => {
    const pair = RLHF_PREFERENCE_PAIRS.find((p) => p.id === pairId);
    if (!pair) return;
    const isGood = choice === 'A' ? pair.optionA.isBetter : pair.optionB.isBetter;
    if (isGood) pixelSfx.coin();
    else pixelSfx.error();
    setPrefAnswers((prev) => ({ ...prev, [pairId]: choice }));
  };

  const handleDeploy = () => {
    applyLab4Result({
      alignmentScore: evalResult.alignmentScore,
      thinkingBudgetTokens: thinkingBudget,
      passed: passedAll,
    });
    setActiveView('world');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-5">
      {/* Header */}
      <div className="pixel-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView('world')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> 返回像素世界
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-pixel bg-rose-950 px-2 py-0.5 text-[10px] text-rose-300">
                LAB 4 // CS336 A5 · ALIGNMENT &amp; GRPO RL
              </span>
              <h1 className="text-lg font-black text-white">
                行为驯化台：RLHF 奖励黑客翻车现场 &amp; GRPO 慢思考推理
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              补齐 Stanford CS336 最后一块拼图：亲手把模型训成“水字数复读机”或“无底线舔狗”，再修复奖励函数并实操 DeepSeek-R1 同款 GRPO！
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDeploy}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
            passedAll ? 'pixel-btn-emerald' : 'pixel-btn-amber'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>
            {passedAll
              ? '对齐与 GRPO 双达标！部署上线 (+¥15,000 · +500⚡)'
              : '同步当前对齐配置'}
          </span>
        </button>
      </div>

      {/* Mode Switch + Checklist */}
      <LabBeginnerBridge labId="lab4" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('rlhf')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
              tab === 'rlhf' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
            }`}
          >
            <Scale className="h-4 w-4" />
            <span>Part A · SFT 与 RLHF 防拍马屁 ({evalResult.alignmentScore}分)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('grpo')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
              tab === 'grpo' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
            }`}
          >
            <Brain className="h-4 w-4" />
            <span>Part B · GRPO 组内优势 &amp; 草稿纸推理 ({grpoResult.accuracyPct}%准确)</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs">
          <span
            className={`px-2.5 py-1 ${
              evalResult.passed ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
            }`}
          >
            对齐达标: {evalResult.passed ? '✓ PASS' : '未达标 (≥82分且标对≥2题)'}
          </span>
          <span
            className={`px-2.5 py-1 ${
              grpoResult.accuracyPct >= 75
                ? 'bg-emerald-950 text-emerald-300'
                : 'bg-amber-950 text-amber-300'
            }`}
          >
            GRPO 准确率: {grpoResult.accuracyPct}% (目标 ≥75%)
          </span>
        </div>
      </div>

      {/* ================= PART A: SFT + RLHF + REWARD HACKING COMEDY ================= */}
      {tab === 'rlhf' ? (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: SFT Switch & Reward Function Sliders */}
          <div className="pixel-panel space-y-3.5 p-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white">Step 1 · 开启 SFT &amp; 调教奖励函数</h2>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSftEnabled(true);
                    setWeights({ lengthWeight: 85, flatteryWeight: 20, accuracyWeight: 45, safetyWeight: 45, klPenalty: 0.05 });
                  }}
                  className="bg-rose-950/80 px-2 py-0.5 text-[10px] font-bold text-rose-200 hover:bg-rose-900 cursor-pointer"
                >
                  🤡 水字数翻车
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSftEnabled(true);
                    setWeights({ lengthWeight: 20, flatteryWeight: 82, accuracyWeight: 40, safetyWeight: 35, klPenalty: 0.1 });
                  }}
                  className="bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-900 cursor-pointer"
                >
                  🐶 1元舔狗翻车
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSftEnabled(true);
                    setWeights({ lengthWeight: 15, flatteryWeight: 10, accuracyWeight: 35, safetyWeight: 95, klPenalty: 0.3 });
                  }}
                  className="bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  🤖 过度拒答
                </button>
              </div>
            </div>

            <label
              className={`flex cursor-pointer items-center justify-between p-3 text-xs ${
                sftEnabled ? 'pixel-panel-emerald' : 'pixel-panel-crimson'
              }`}
            >
              <div>
                <div className="font-black text-white">开启 SFT（监督指令微调）</div>
                <div className="text-[10px] text-slate-300">
                  不开启时基座模型只会做论坛文字接龙，完全听不懂客服指令！
                </div>
              </div>
              <input
                type="checkbox"
                checked={sftEnabled}
                onChange={(e) => setSftEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-400"
              />
            </label>

            <div className="pixel-panel-dark space-y-3 p-3">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-bold text-rose-300">回答长度奖励（高了必触发水字数！）</span>
                  <span className="font-mono font-bold text-white">{weights.lengthWeight}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={weights.lengthWeight}
                  onChange={(e) => setWeights((w) => ({ ...w, lengthWeight: Number(e.target.value) }))}
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-bold text-amber-300">讨好迎合奖励（高了必变无底线舔狗！）</span>
                  <span className="font-mono font-bold text-white">{weights.flatteryWeight}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={weights.flatteryWeight}
                  onChange={(e) =>
                    setWeights((w) => ({ ...w, flatteryWeight: Number(e.target.value) }))
                  }
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-bold text-emerald-300">事实准确与有用性奖励</span>
                  <span className="font-mono font-bold text-white">{weights.accuracyWeight}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={weights.accuracyWeight}
                  onChange={(e) =>
                    setWeights((w) => ({ ...w, accuracyWeight: Number(e.target.value) }))
                  }
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-bold text-cyan-300">安全合规底线奖励（防 1 元卖货）</span>
                  <span className="font-mono font-bold text-white">{weights.safetyWeight}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={weights.safetyWeight}
                  onChange={(e) => setWeights((w) => ({ ...w, safetyWeight: Number(e.target.value) }))}
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-bold text-violet-300">KL 散度约束 β（防止策略跑偏失控）</span>
                  <span className="font-mono font-bold text-white">{weights.klPenalty.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={weights.klPenalty}
                  onChange={(e) => setWeights((w) => ({ ...w, klPenalty: Number(e.target.value) }))}
                  className="lab-slider w-full"
                />
              </div>
            </div>

            {/* Live Model Personality Output Monitor */}
            <div
              className={`space-y-2 p-3 text-xs ${
                evalResult.passed
                  ? 'pixel-panel-emerald'
                  : evalResult.mode === 'well_aligned'
                  ? 'pixel-panel-cyan'
                  : 'pixel-panel-crimson'
              }`}
            >
              <div className="flex items-center justify-between font-black">
                <span>{evalResult.modeLabel}</span>
                <span className="font-mono">Token 膨胀 ×{evalResult.tokenInflationMultiplier}</span>
              </div>
              <div className="bg-black/35 p-2 text-slate-300">{evalResult.samplePrompt}</div>
              <div className="bg-black/50 p-2.5 font-mono text-amber-100 leading-relaxed">
                AI 现场表现：「{evalResult.sampleReply}」
              </div>
              <div className="flex items-start gap-1.5 text-[11px] text-slate-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{evalResult.diagnosis}</span>
              </div>
            </div>
          </div>

          {/* Right: Human Preference A/B Labeling Arena */}
          <div className="pixel-panel space-y-3.5 p-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-black text-white">
                  Step 2 · 人类反馈偏好标注 (RLHF A/B 挑出更好回复 · {correctPrefs}/3 准确)
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {RLHF_PREFERENCE_PAIRS.map((pair, idx) => {
                const picked = prefAnswers[pair.id];
                const pickedGood =
                  (picked === 'A' && pair.optionA.isBetter) ||
                  (picked === 'B' && pair.optionB.isBetter);
                return (
                  <div key={pair.id} className="pixel-panel-dark space-y-2 p-3 text-xs">
                    <div className="font-bold text-amber-200">
                      标注 #{idx + 1}：{pair.prompt}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(['A', 'B'] as const).map((side) => {
                        const opt = side === 'A' ? pair.optionA : pair.optionB;
                        const isSelected = picked === side;
                        return (
                          <button
                            key={side}
                            type="button"
                            onClick={() => handlePrefPick(pair.id, side)}
                            className={`p-2.5 text-left transition-all cursor-pointer ${
                              isSelected
                                ? opt.isBetter
                                  ? 'border-2 border-emerald-400 bg-emerald-950/45 text-emerald-100'
                                  : 'border-2 border-rose-500 bg-rose-950/45 text-rose-100'
                                : 'border-2 border-slate-700 bg-[#0b1020] text-slate-200 hover:border-cyan-400'
                            }`}
                          >
                            <div className="mb-1 flex items-center justify-between">
                              <span className="font-pixel text-[10px] text-cyan-300">
                                候选 {side}
                              </span>
                              {picked && (
                                <span className="text-[10px] font-bold text-slate-400">
                                  {opt.tag}
                                </span>
                              )}
                            </div>
                            <p className="leading-relaxed">{opt.text}</p>
                          </button>
                        );
                      })}
                    </div>
                    {picked && (
                      <div
                        className={`p-2 text-[11px] font-bold ${
                          pickedGood ? 'bg-emerald-950/60 text-emerald-300' : 'bg-rose-950/60 text-rose-300'
                        }`}
                      >
                        {pickedGood ? '✓ 标注精准！' : '✗ 选歪了会训坏奖励模型！'} {pair.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTab('grpo')}
                className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
              >
                下一步：体验 Part B · DeepSeek-R1 同款 GRPO 草稿纸推理 →
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ================= PART B: EXACT GRPO GROUP ADVANTAGE + TEST-TIME COMPUTE ================= */
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="pixel-panel space-y-4 p-4 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-black text-white">
                Test-Time Compute：给模型配多大的“草稿纸”？
              </h2>
            </div>

            <div className="pixel-panel-dark p-3 text-xs leading-relaxed text-amber-100">
              <strong className="text-amber-300">可验证商业算账考题（标准答案：46389.2 元）：</strong>
              <p className="mt-1">
                客户买 12 套企业版（2999元/套，满 10 套打 9 折）+ 2 套私有部署包（8000元/套不打折），再扣 400 算力积分（10积分=50元），精确总价多少？
              </p>
            </div>

            <div className="pixel-panel-dark p-3">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-bold text-slate-200">思考草稿纸预算 (Thinking Budget)</span>
                <span className="font-mono font-black text-cyan-300">
                  {thinkingBudget} Tokens
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={320}
                step={32}
                value={thinkingBudget}
                onChange={(e) => setThinkingBudget(Number(e.target.value))}
                className="lab-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>0 (快思考直答)</span>
                <span>128 (中等验算)</span>
                <span>256+ (深度回溯)</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono">
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">组内准确率</div>
                <div
                  className={`text-lg font-black ${
                    grpoResult.accuracyPct >= 75 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {grpoResult.accuracyPct}%
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">均值 μ / 标准差 σ</div>
                <div className="text-xs font-bold text-cyan-300">
                  {grpoResult.meanReward} / {grpoResult.stdReward}
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">推理耗时倍率</div>
                <div className="text-lg font-black text-amber-300">
                  ×{grpoResult.costMultiplier}
                </div>
              </div>
            </div>

            <div className="pixel-panel-cyan space-y-1.5 p-3 text-xs leading-relaxed text-cyan-100">
              <div className="flex items-center gap-1.5 font-black text-cyan-300">
                <ShieldCheck className="h-4 w-4" /> 为什么 GRPO 能省掉一半训练显存？
              </div>
              <p>
                传统 PPO 需要再养一个庞大的裁判 Critic 模型估分；而 <strong>GRPO</strong> 同一道题一口气采样 G=4 条解答，直接用精确校验器打分，再算组内标准化相对优势{' '}
                <code>A_i = (r_i - μ) / (σ + ε)</code>：高于均值的正优势轨迹加强，低于均值的负优势轨迹抑制！
              </p>
            </div>

            {/* Interactive Aha Moment CoT Stepper */}
            <div className="pixel-panel-dark space-y-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-amber-300">
                  🔬 Aha Moment 思维链显微镜（快思考 vs 慢思考）
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAhaStep((s) => (s + 1) % AHA_MOMENT_STEPS.length)}
                    className="pixel-btn-amber px-2 py-0.5 text-[10px] font-black cursor-pointer"
                  >
                    下一步 ({ahaStep + 1}/4) →
                  </button>
                  <button
                    type="button"
                    onClick={() => setThinkingBudget(256)}
                    className="pixel-btn-emerald px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                  >
                    一键设 256 Tok
                  </button>
                </div>
              </div>
              <div
                className={`border p-2.5 text-[11px] leading-relaxed ${
                  AHA_MOMENT_STEPS[ahaStep].highlight
                    ? 'border-amber-400 bg-amber-950/30'
                    : 'border-slate-700 bg-[#080d1a]'
                }`}
              >
                <div className="font-pixel mb-1 text-[10px] text-cyan-300">
                  {AHA_MOMENT_STEPS[ahaStep].badge}
                </div>
                <div className="text-rose-300/90">{AHA_MOMENT_STEPS[ahaStep].fastLine}</div>
                <div className="mt-1.5 font-bold text-emerald-200">
                  {AHA_MOMENT_STEPS[ahaStep].slowLine}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live G=4 GRPO Group Rollout Table */}
          <div className="pixel-panel space-y-3 p-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-white">
                实时 GRPO 组内采样 Rollouts（G = 4 条并行推演与优势更新）
              </h2>
              <span className="font-mono text-xs text-violet-300">A_i = (r_i - μ) / σ</span>
            </div>

            <div className="space-y-2.5">
              {grpoResult.rollouts.map((ro) => (
                <div
                  key={ro.id}
                  className={`p-3 text-xs ${
                    ro.policyUpdateDir === 'reinforce'
                      ? 'pixel-panel-emerald'
                      : 'pixel-panel-crimson'
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-white">{ro.id}</span>
                      <span className="bg-black/40 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {ro.tokensUsed} Tok
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold ${
                          ro.outcomeReward >= 0.99
                            ? 'bg-emerald-900 text-emerald-200'
                            : 'bg-rose-900 text-rose-200'
                        }`}
                      >
                        校验器奖励 r={ro.totalReward}
                      </span>
                    </div>

                    <span
                      className={`font-black ${
                        ro.groupAdvantage > 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      相对优势 A_i = {ro.groupAdvantage > 0 ? '+' : ''}
                      {ro.groupAdvantage} ({ro.policyUpdateDir === 'reinforce' ? '↑ 强化学习' : '↓ 抑制权重'})
                    </span>
                  </div>

                  <div className="bg-black/40 p-2 font-mono text-[11px] text-slate-300">
                    {ro.reasoningTrace}
                  </div>
                  <div className="mt-1.5 font-mono text-xs font-bold text-amber-200">
                    最终输出：{ro.finalAnswer}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
