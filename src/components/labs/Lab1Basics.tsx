import React from 'react';
import { ArrowLeft, Brain, CheckCircle2, Play, RotateCcw, Scissors, Sparkles } from 'lucide-react';
import {
  applyBpeMerge,
  createBpeTrainer,
  DEFAULT_BPE_CORPUS,
  encodeWithBpe,
  getTopBpePairs,
  runBpeSteps,
} from '@/engine/ai/bpeEngine';
import {
  DEFAULT_MINI_CORPUS,
  MiniCausalTransformer,
  type AttentionSnapshot,
} from '@/engine/ai/miniTransformer';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { useGameStore } from '@/store/gameStore';
import { LabBeginnerBridge } from './LabBeginnerBridge';

export const Lab1Basics: React.FC = () => {
  const { applyLab1Result, setActiveView } = useGameStore();
  const [tab, setTab] = React.useState<'bpe' | 'transformer'>('bpe');

  // --- Lab 1A: Real BPE Trainer ---
  const [bpeState, setBpeState] = React.useState(() => createBpeTrainer(DEFAULT_BPE_CORPUS));
  const [testPhrase, setTestPhrase] = React.useState(
    '人工智能企业客服大模型与 strawberry 有几个 r？'
  );
  const topPairs = React.useMemo(() => getTopBpePairs(bpeState, 6), [bpeState]);
  const encodedPreview = React.useMemo(
    () => encodeWithBpe(testPhrase, bpeState.merges),
    [testPhrase, bpeState.merges]
  );

  // --- Lab 1B: Real Browser Mini Causal Transformer ---
  const modelRef = React.useRef<MiniCausalTransformer>(
    new MiniCausalTransformer(DEFAULT_MINI_CORPUS, { seed: 42, learningRate: 0.024 })
  );
  const [training, setTraining] = React.useState(false);
  const [stepsDone, setStepsDone] = React.useState(0);
  const [lossHistory, setLossHistory] = React.useState<number[]>([3.85]);
  const [sampleOutput, setSampleOutput] = React.useState('（尚未训练，点击下方按钮在浏览器里真实跑梯度下降！）');
  const [attnText, setAttnText] = React.useState('客户问报价：企业版2999元');
  const [selectedQueryIdx, setSelectedQueryIdx] = React.useState(7);
  const [attnAutoScan, setAttnAutoScan] = React.useState(false);
  const [attnSnap, setAttnSnap] = React.useState<AttentionSnapshot>(() =>
    modelRef.current.inspectAttention('客户问报价：企业版2999元')
  );

  const ATTN_PRESETS = [
    { label: '💰 客服报价锚定', text: '客户问报价：企业版2999元' },
    { label: '🖥️ 显存防爆提醒', text: '显存不足请开INT4量化' },
    { label: '🛡️ 合规红线回看', text: '严禁编造1元体验版价格' },
    { label: '🤖 工具调用衔接', text: '先查库存再回复客户订单' },
  ];

  React.useEffect(() => {
    if (!attnAutoScan) return;
    const timer = window.setInterval(() => {
      setSelectedQueryIdx((idx) => (idx + 1) % Math.max(1, attnSnap.tokens.length));
    }, 550);
    return () => window.clearInterval(timer);
  }, [attnAutoScan, attnSnap.tokens.length]);

  const currentLoss = lossHistory[lossHistory.length - 1] ?? 3.85;
  const passedAll = bpeState.merges.length >= 12 && currentLoss < 1.8 && stepsDone >= 25;

  const runLiveTraining = (targetExtraSteps: number) => {
    if (training) return;
    setTraining(true);
    let remaining = targetExtraSteps;

    const frame = () => {
      const batch = Math.min(3, remaining);
      let latest = null;
      const addedLosses: number[] = [];
      for (let i = 0; i < batch; i++) {
        latest = modelRef.current.trainStep(6);
        addedLosses.push(latest.loss);
      }
      remaining -= batch;

      if (latest) {
        if (latest.step % 6 === 0) pixelSfx.trainPulse();
        setStepsDone(latest.step);
        setLossHistory((prev) => [...prev, ...addedLosses].slice(-120));
        setSampleOutput(latest.sampleOutput);
        setAttnSnap(modelRef.current.inspectAttention(attnText));
      }

      if (remaining > 0) {
        requestAnimationFrame(frame);
      } else {
        setTraining(false);
      }
    };
    requestAnimationFrame(frame);
  };

  const resetModel = () => {
    modelRef.current = new MiniCausalTransformer(DEFAULT_MINI_CORPUS, {
      seed: Math.floor(Math.random() * 9999),
      learningRate: 0.024,
    });
    setStepsDone(0);
    setLossHistory([3.85]);
    setSampleOutput('（权重已重置为随机高斯噪声，Loss 回升至 ~3.85）');
    setAttnSnap(modelRef.current.inspectAttention(attnText));
  };

  React.useEffect(() => {
    const snap = modelRef.current.inspectAttention(attnText);
    setAttnSnap(snap);
    setSelectedQueryIdx((idx) => Math.min(idx, Math.max(0, snap.tokens.length - 1)));
  }, [attnText]);

  const handleDeploy = () => {
    applyLab1Result({
      bpeCharsPerToken: bpeState.charsPerToken,
      bpeMergesDone: bpeState.merges.length,
      miniModelLoss: currentLoss,
      miniModelTrainedSteps: stepsDone,
    });
    setActiveView('world');
  };

  // Build SVG polyline points for Loss curve
  const lossPoints = React.useMemo(() => {
    const w = 440;
    const h = 110;
    const maxL = Math.max(4.0, ...lossHistory);
    return lossHistory
      .map((val, idx) => {
        const x = (idx / Math.max(1, lossHistory.length - 1)) * (w - 16) + 8;
        const y = h - 10 - (val / maxL) * (h - 20);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [lossHistory]);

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
              <span className="font-pixel bg-violet-950 px-2 py-0.5 text-[10px] text-violet-300">
                LAB 1 // CS336 A1 · BASICS
              </span>
              <h1 className="text-lg font-black text-white">神经核心舱：真 BPE 分词器 + 浏览器真训练微型 Transformer</h1>
            </div>
            <p className="text-xs text-slate-400">
              不是假动画！这里用纯 TypeScript Float32Array 实时运行 Pre-RMSNorm + Causal Self-Attention + AdamW 真实反向传播。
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
          <span>{passedAll ? '双项达标！部署核心回基地 (领 ¥12,000 + 450⚡)' : '保存当前模型成果'}</span>
        </button>
      </div>

      {/* Mode Switch + Milestone Progress */}
      <LabBeginnerBridge labId="lab1" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('bpe')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
              tab === 'bpe' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
            }`}
          >
            <Scissors className="h-4 w-4" />
            <span>Part A · BPE 切词拼图 ({bpeState.merges.length}/12 步)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('transformer')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
              tab === 'transformer' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
            }`}
          >
            <Brain className="h-4 w-4" />
            <span>Part B · 真训练微型 Transformer &amp; Attention (Loss {currentLoss.toFixed(2)})</span>
          </button>
        </div>

        <div className="flex gap-2 font-mono text-xs">
          <span className={`px-2.5 py-1 ${bpeState.merges.length >= 12 ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-900 text-slate-400'}`}>
            BPE 压缩率: {bpeState.charsPerToken} 字/Tok (省 {bpeState.costSavingPct}%)
          </span>
          <span className={`px-2.5 py-1 ${currentLoss < 1.8 ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-900 text-slate-400'}`}>
            微模型 Loss: {currentLoss.toFixed(2)} (目标 &lt; 1.80)
          </span>
        </div>
      </div>

      {/* ================= TAB A: REAL BPE TOKENIZER ================= */}
      {tab === 'bpe' ? (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="pixel-panel space-y-3 p-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-white">高频相邻字符对（点击亲自合并！）</h2>
              <button
                type="button"
                onClick={() => setBpeState(createBpeTrainer(DEFAULT_BPE_CORPUS))}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                重置词表
              </button>
            </div>
            <p className="text-xs text-slate-400">
              BPE 算法核心就一句话：反复把最常挨在一起的两个字符拼成一个新积木块！合并越多，同样的话切出的 Token 越少、API 越省钱。
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBpeState((s) => runBpeSteps(s, 5))}
                className="pixel-btn-cyan flex-1 py-2 text-xs font-black cursor-pointer"
              >
                ⚡ 自动合并 +5 步
              </button>
              <button
                type="button"
                onClick={() => setBpeState((s) => runBpeSteps(s, 15))}
                className="pixel-btn-amber flex-1 py-2 text-xs font-black cursor-pointer"
              >
                🚀 自动合并 +15 步
              </button>
            </div>

            <div className="space-y-1.5">
              {topPairs.map((pair) => (
                <button
                  key={`${pair.left}-${pair.right}`}
                  type="button"
                  onClick={() => setBpeState((s) => applyBpeMerge(s, pair.left, pair.right))}
                  className="pixel-panel-dark flex w-full items-center justify-between px-3 py-2 text-xs hover:border-cyan-400 cursor-pointer"
                >
                  <div className="flex items-center gap-2 font-mono">
                    <span className="bg-slate-800 px-1.5 py-0.5 text-cyan-300">{pair.left}</span>
                    <span className="text-slate-500">+</span>
                    <span className="bg-slate-800 px-1.5 py-0.5 text-amber-300">{pair.right}</span>
                    <span className="text-slate-400">→</span>
                    <span className="bg-emerald-950 px-2 py-0.5 font-bold text-emerald-300">
                      {pair.merged}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">出现 {pair.count} 次</span>
                </button>
              ))}
              {topPairs.length === 0 && (
                <div className="p-3 text-xs text-emerald-300">语料高频对已全部合并完毕！</div>
              )}
            </div>
          </div>

          <div className="pixel-panel space-y-4 p-4 lg:col-span-7">
            <h2 className="text-sm font-black text-white">实时切词透视器（揭秘为什么 AI 数不清 strawberry 有几个 r）</h2>
            <input
              type="text"
              value={testPhrase}
              onChange={(e) => setTestPhrase(e.target.value)}
              className="pixel-panel-dark w-full px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />

            <div className="pixel-panel-dark p-3">
              <div className="mb-2 flex justify-between text-xs text-slate-400">
                <span>按你当前训练的词表切分结果：</span>
                <span className="font-mono font-bold text-cyan-300">
                  原长 {Array.from(testPhrase).length} 字符 → 仅占 {encodedPreview.length} Tokens
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {encodedPreview.map((tok, i) => {
                  const palette = [
                    'bg-cyan-950 text-cyan-200 border-cyan-600/50',
                    'bg-amber-950 text-amber-200 border-amber-600/50',
                    'bg-violet-950 text-violet-200 border-violet-600/50',
                    'bg-emerald-950 text-emerald-200 border-emerald-600/50',
                  ];
                  return (
                    <span
                      key={`${tok}-${i}`}
                      className={`border px-2 py-1 font-mono text-xs font-bold ${palette[i % palette.length]}`}
                    >
                      {tok === ' ' ? '␠' : tok}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="border-l-2 border-amber-400 bg-amber-950/20 p-3 text-xs leading-relaxed text-amber-100">
              <strong>💡 为什么大模型经常数错 strawberry 有几个 r？</strong>
              因为经过 BPE 合并后，大模型眼里看到的不是单个字母 <code>s,t,r,a,w,b,e,r,r,y</code>，而是打包好的整块积木（例如 <code>straw</code> + <code>berry</code>）对应的整数编号！它连字母都没拆开看，自然容易数错。
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTab('transformer')}
                className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
              >
                下一步：进入 Part B 真训练微型 Transformer →
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ================= TAB B: REAL MINI CAUSAL TRANSFORMER + ATTENTION ================= */
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: Real-Time Training Loop & Loss Curve */}
          <div className="pixel-panel space-y-4 p-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-white">浏览器本地真训练 (AdamW + Pre-RMSNorm)</h2>
                <span className="font-mono text-[11px] text-violet-300">
                  真实参数量: {modelRef.current.paramCount.toLocaleString()} floats · 词表: {modelRef.current.vocab.length} chars
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={training}
                  onClick={() => runLiveTraining(45)}
                  className="pixel-btn-emerald flex items-center gap-1.5 px-3 py-1.5 text-xs font-black disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{training ? '正在梯度下降...' : '训练 +45 步'}</span>
                </button>
                <button
                  type="button"
                  disabled={training}
                  onClick={resetModel}
                  className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
                  title="重置随机权重"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Live SVG Loss Curve */}
            <div className="pixel-panel-dark p-3">
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Cross-Entropy Loss 实时曲线（步数: {stepsDone}）</span>
                <span className={currentLoss < 1.8 ? 'font-bold text-emerald-400' : 'font-bold text-rose-400'}>
                  Loss = {currentLoss.toFixed(3)}
                </span>
              </div>
              <svg viewBox="0 0 440 110" className="h-28 w-full bg-[#090d1a]">
                <line x1="8" y1="62" x2="432" y2="62" stroke="#10b981" strokeDasharray="4 4" strokeOpacity="0.45" />
                <text x="12" y="58" fill="#34d399" fontSize="9" fontFamily="monospace">
                  达标线 Loss &lt; 1.80
                </text>
                {lossHistory.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    points={lossPoints}
                  />
                )}
              </svg>
            </div>

            {/* Live Autoregressive Sample Generation */}
            <div className="pixel-panel-dark p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> 模型现场自回归吐字（肉眼看它从乱码学会说人话！）
                </span>
                <button
                  type="button"
                  onClick={() => setSampleOutput(modelRef.current.generate('客户问报价：', 20, 0.55))}
                  className="text-[11px] font-bold text-cyan-300 underline cursor-pointer"
                >
                  重新生成
                </button>
              </div>
              <div className="font-mono border border-slate-700 bg-[#080c16] p-2.5 text-sm text-emerald-300">
                {sampleOutput}
              </div>
            </div>
          </div>

          {/* Right: Causal Self-Attention Spotlight Visualization */}
          <div className="pixel-panel space-y-4 p-4 lg:col-span-6">
            <div>
              <h2 className="text-sm font-black text-white">Causal Self-Attention 因果聚光灯透视</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                点击下方任意字符作为当前位置，观察模型真实计算出的 <code>softmax(QKᵀ/√d)</code> 注意力光线如何只回头照亮前文（绝不偷看未来词）！
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap gap-1.5">
                {ATTN_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setAttnText(p.text);
                      setSelectedQueryIdx(Math.max(0, p.text.length - 1));
                    }}
                    className={`px-2 py-1 text-[10px] font-bold cursor-pointer ${
                      attnText === p.text ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAttnAutoScan((v) => !v)}
                className={`px-2.5 py-1 text-[10px] font-black cursor-pointer ${
                  attnAutoScan ? 'pixel-btn-amber' : 'pixel-btn-emerald'
                }`}
              >
                {attnAutoScan ? '⏸ 暂停巡航' : '▶ 自动巡航聚光灯'}
              </button>
            </div>

            <input
              type="text"
              maxLength={16}
              value={attnText}
              onChange={(e) => setAttnText(e.target.value)}
              className="pixel-panel-dark w-full px-3 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
            />

            {/* Token selector buttons */}
            <div className="flex flex-wrap gap-1.5">
              {attnSnap.tokens.map((tok, idx) => (
                <button
                  key={`${tok}-${idx}`}
                  type="button"
                  onClick={() => setSelectedQueryIdx(idx)}
                  className={`px-2.5 py-1.5 font-mono text-xs font-black cursor-pointer ${
                    selectedQueryIdx === idx
                      ? 'border-2 border-amber-400 bg-amber-950/60 text-amber-200'
                      : 'pixel-panel-dark text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  {tok}
                </button>
              ))}
            </div>

            {/* Attention Weight Bars for Selected Query Token */}
            <div className="pixel-panel-dark space-y-1.5 p-3">
              <div className="mb-2 flex justify-between text-xs">
                <span className="font-bold text-cyan-300">
                  当前焦点词 “{attnSnap.tokens[selectedQueryIdx] ?? ''}” (位置 {selectedQueryIdx}) 的注意力分配：
                </span>
                <span className="font-mono text-[11px] text-slate-400">总和 = 100%</span>
              </div>

              {attnSnap.tokens.map((keyTok, s) => {
                const w = attnSnap.weights[selectedQueryIdx]?.[s] ?? 0;
                const maskedFuture = s > selectedQueryIdx;
                return (
                  <div key={`${keyTok}-${s}`} className="flex items-center gap-2 font-mono text-xs">
                    <span className="w-8 text-center font-bold text-slate-200">{keyTok}</span>
                    <div className="h-3.5 flex-1 bg-slate-900">
                      {maskedFuture ? (
                        <div className="flex h-full items-center px-2 text-[9px] text-slate-600">
                          MASKED (未来词不可偷看)
                        </div>
                      ) : (
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-violet-400 transition-all"
                          style={{ width: `${Math.max(2, w * 100)}%` }}
                        />
                      )}
                    </div>
                    <span className="w-12 text-right text-[11px] text-cyan-200">
                      {maskedFuture ? '0.0%' : `${(w * 100).toFixed(1)}%`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
