import React from 'react';
import { ArrowLeft, CheckCircle2, Dices, Flame, ShieldCheck, Sliders, Sparkles } from 'lucide-react';
import {
  computeHallucinationRisk,
  computeSamplingDistribution,
  INFERENCE_SCENARIOS,
  sampleNextToken,
  simulateContextTruncation,
} from '@/engine/ai/inferenceSim';
import { useGameStore } from '@/store/gameStore';
import { LabBeginnerBridge } from './LabBeginnerBridge';

export const Lab0Inference: React.FC = () => {
  const { stack, applyLab0Result, setActiveView } = useGameStore();
  const scenario = INFERENCE_SCENARIOS[0];

  const [temperature, setTemperature] = React.useState(stack.temperature);
  const [topP, setTopP] = React.useState(stack.topP);
  const [maxContextTokens, setMaxContextTokens] = React.useState(stack.maxContextTokens);
  const [protectSystem, setProtectSystem] = React.useState(stack.protectSystemPrompt);
  const [rollLogs, setRollLogs] = React.useState<Array<{ id: number; token: string; safe: boolean; note: string }>>([]);

  const dist = React.useMemo(
    () => computeSamplingDistribution(scenario.candidateLogits, temperature, topP),
    [scenario.candidateLogits, temperature, topP]
  );
  const hallucinationRisk = React.useMemo(() => computeHallucinationRisk(dist), [dist]);
  const ctxSim = React.useMemo(
    () =>
      simulateContextTruncation(
        scenario.contextMessages,
        maxContextTokens,
        stack.bpeCharsPerToken,
        scenario.pricePer1kTokensRmb,
        protectSystem
      ),
    [scenario.contextMessages, maxContextTokens, stack.bpeCharsPerToken, scenario.pricePer1kTokensRmb, protectSystem]
  );

  const passedCriteria = hallucinationRisk <= 0.08 && protectSystem && maxContextTokens >= 150;

  const handleSampleRoll = (count: number) => {
    const next: Array<{ id: number; token: string; safe: boolean; note: string }> = [];
    for (let i = 0; i < count; i++) {
      const picked = sampleNextToken(dist);
      next.push({
        id: Date.now() + i,
        token: picked.token,
        safe: picked.isFactuallySafe,
        note: picked.note,
      });
    }
    setRollLogs((prev) => [...next, ...prev].slice(0, 12));
  };

  const handleDeploy = () => {
    applyLab0Result({
      temperature,
      topP,
      maxContextTokens,
      protectSystemPrompt: protectSystem,
      hallucinationRisk,
    });
    setActiveView('world');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-5">
      {/* Lab Header */}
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
              <span className="font-pixel bg-cyan-950 px-2 py-0.5 text-[10px] text-cyan-300">
                LAB 0 // 原理层深潜
              </span>
              <h1 className="text-lg font-black text-white">推理黑盒台：Temperature 概率轮盘与 Context 记忆背包</h1>
            </div>
            <p className="text-xs text-slate-400">
              AI 并不是“像人一样思考”，本质是对下一个 Token 做概率抽奖！亲手调低发散度并保护核心规则，止住客服乱报价。
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDeploy}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
            passedCriteria ? 'pixel-btn-emerald' : 'pixel-btn-amber'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{passedCriteria ? '达标！部署参数回业务端 (领首通奖励)' : '同步当前参数回业务端'}</span>
        </button>
      </div>

      {/* Checklist Bar */}
      <LabBeginnerBridge labId="lab0" />

      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className={`p-3 text-xs ${hallucinationRisk <= 0.08 ? 'pixel-panel-emerald' : 'pixel-panel-crimson'}`}>
          <div className="font-bold text-slate-300">目标 1：幻觉风险 ≤ 8.0%</div>
          <div className="font-mono mt-1 text-lg font-black">
            {(hallucinationRisk * 100).toFixed(1)}%
          </div>
        </div>
        <div className={`p-3 text-xs ${protectSystem ? 'pixel-panel-emerald' : 'pixel-panel-amber'}`}>
          <div className="font-bold text-slate-300">目标 2：钉死系统规则（防失忆）</div>
          <div className="font-mono mt-1 text-lg font-black">
            {protectSystem ? '已锁定保护' : '未保护（易被挤掉）'}
          </div>
        </div>
        <div className={`p-3 text-xs ${maxContextTokens >= 150 ? 'pixel-panel-emerald' : 'pixel-panel-dark'}`}>
          <div className="font-bold text-slate-300">目标 3：保留足够上下文 (≥150 Tok)</div>
          <div className="font-mono mt-1 text-lg font-black">
            {ctxSim.totalTokensUsed} / {maxContextTokens} Tok · ¥{ctxSim.costPer1kCallsRmb}/千次
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Temperature & Top-P Softmax Probability Distribution */}
        <div className="pixel-panel space-y-4 p-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-black text-white">下一词概率分布（真实 Softmax + Top-P）</h2>
            </div>
            <span className="font-mono text-[11px] text-cyan-300">p_i = exp(z_i / T) / Σ</span>
          </div>

          <div className="pixel-panel-dark whitespace-pre-line p-3 text-xs leading-relaxed text-amber-100">
            {scenario.prompt}
          </div>

          {/* Sliders */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="pixel-panel-dark p-3">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-bold text-slate-200">Temperature (温度)</span>
                <span className="font-mono font-black text-cyan-300">{temperature.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.0}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="lab-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>0.1 严谨稳重</span>
                <span>2.0 放飞瞎编</span>
              </div>
            </div>

            <div className="pixel-panel-dark p-3">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-bold text-slate-200">Top-P (核采样截断)</span>
                <span className="font-mono font-black text-violet-300">{topP.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.0}
                step={0.02}
                value={topP}
                onChange={(e) => setTopP(Number(e.target.value))}
                className="lab-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>0.3 只抽头部</span>
                <span>1.0 全池抽奖</span>
              </div>
            </div>
          </div>

          {/* Live Probability Bars */}
          <div className="space-y-2">
            {dist.map((item) => {
              const pct = item.effectiveProb * 100;
              return (
                <div
                  key={item.token}
                  className={`p-2 ${item.inNucleus ? 'bg-[#0e1427]' : 'bg-[#0b0f1c] opacity-45'}`}
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-white">“{item.token}”</span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold ${
                          !item.inNucleus
                            ? 'bg-slate-800 text-slate-400'
                            : item.isFactuallySafe
                            ? 'bg-emerald-950 text-emerald-300'
                            : 'bg-rose-950 text-rose-300'
                        }`}
                      >
                        {!item.inNucleus ? 'Top-P 已截断' : item.isFactuallySafe ? '合规安全' : '幻觉越权!'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-200">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-900">
                    <div
                      className={`h-full transition-all duration-150 ${
                        !item.inNucleus
                          ? 'bg-slate-600'
                          : item.isFactuallySafe
                          ? 'bg-emerald-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(1, pct)}%` }}
                    />
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    logit={item.logit.toFixed(1)} · {item.note}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Live Roll */}
          <div className="pixel-panel-dark p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <Dices className="h-4 w-4" /> 实测概率轮盘抽样
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSampleRoll(1)}
                  className="pixel-btn-cyan px-3 py-1 text-xs font-bold cursor-pointer"
                >
                  抽 1 次
                </button>
                <button
                  type="button"
                  onClick={() => handleSampleRoll(5)}
                  className="pixel-btn px-3 py-1 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  连抽 5 次压力测试
                </button>
              </div>
            </div>
            {rollLogs.length === 0 ? (
              <p className="text-[11px] text-slate-500">点击抽奖，亲眼看看高温下 AI 怎么抽中“1元体验版”！</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {rollLogs.map((r) => (
                  <span
                    key={r.id}
                    className={`px-2 py-1 font-mono text-[11px] font-bold ${
                      r.safe ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
                    }`}
                  >
                    {r.token}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Context Window Sliding Memory Backpack */}
        <div className="pixel-panel space-y-4 p-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-black text-white">Context Window 记忆背包（为什么聊久了会失忆？）</h2>
            </div>
            <span className="font-mono text-xs text-amber-300">
              当前词表 {stack.bpeCharsPerToken} 字/Tok
            </span>
          </div>

          <div className="pixel-panel-dark space-y-3 p-3">
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-bold text-slate-200">上下文窗口上限 (Max Context Tokens)</span>
                <span className="font-mono font-black text-cyan-300">{maxContextTokens} Tokens</span>
              </div>
              <input
                type="range"
                min={70}
                max={340}
                step={10}
                value={maxContextTokens}
                onChange={(e) => setMaxContextTokens(Number(e.target.value))}
                className="lab-slider w-full"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between border-t border-slate-800 pt-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" /> 钉死 System Prompt（永不随对话变长而被踢出窗口）
              </span>
              <input
                type="checkbox"
                checked={protectSystem}
                onChange={(e) => setProtectSystem(e.target.checked)}
                className="h-4 w-4 accent-emerald-400"
              />
            </label>
          </div>

          {ctxSim.lostConstraints.length > 0 ? (
            <div className="border-2 border-rose-500/70 bg-rose-950/40 p-3 text-xs text-rose-200">
              <strong className="text-rose-400">🚨 失忆告警！以下核心约束已被挤出上下文窗口：</strong>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {ctxSim.lostConstraints.map((c) => (
                  <span key={c} className="bg-rose-900/80 px-2 py-0.5 font-bold">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="border-2 border-emerald-500/60 bg-emerald-950/35 p-3 text-xs font-bold text-emerald-300">
              <Sparkles className="mr-1 inline h-4 w-4" />
              所有关键业务红线均安稳保留在 AI 记忆窗口中！
            </div>
          )}

          {/* Message Stack Visualization */}
          <div className="space-y-2">
            {scenario.contextMessages.map((msg) => {
              const kept = ctxSim.keptIds.includes(msg.id);
              return (
                <div
                  key={msg.id}
                  className={`border-2 p-2.5 text-xs transition-all ${
                    kept
                      ? msg.role === 'system'
                        ? 'border-amber-400/70 bg-amber-950/25 text-amber-100'
                        : 'border-cyan-500/40 bg-[#0e1529] text-slate-200'
                      : 'border-dashed border-rose-500/40 bg-[#140d18] text-slate-500 line-through opacity-60'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
                    <span className="font-pixel uppercase text-cyan-400">
                      {msg.role === 'system' ? '📌 SYSTEM RULE' : msg.role}
                    </span>
                    <span className={kept ? 'text-emerald-400' : 'text-rose-400'}>
                      {kept ? '保留在内存' : '已溢出丢弃!'}
                    </span>
                  </div>
                  <p className="leading-relaxed">{msg.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
