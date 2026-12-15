import React from 'react';
import { ArrowLeft, CheckCircle2, Cpu, Flame, Gauge, Scale, TrendingDown, Zap } from 'lucide-react';
import {
  AI_WORKLOAD_ENERGY_SPECS,
  calculateAiEnergyImpact,
  type AiWorkloadKind,
} from '@/engine/ai/aiEnergySim';
import {
  calculateVramBreakdown,
  compareDenseVsMoe,
  evaluateHomeDeviceLocalModels,
  generateIsoFlopFrontier,
  GPU_CLUSTERS,
  MODEL_SPECS,
  REAL_HOME_DEVICES,
  type QuantizationLevel,
} from '@/engine/ai/vramScaling';
import { getEffectiveCloudApiPrice, previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { useGameStore } from '@/store/gameStore';
import { LabBeginnerBridge } from './LabBeginnerBridge';

export const Lab3VramDeploy: React.FC = () => {
  const state = useGameStore();
  const { stack, applyLab3Result, setActiveView, enterScene } = state;
  const preview = previewWeeklyEconomics(state);

  const [modelId, setModelId] = React.useState(stack.activeModelSpecId || 'm-14b');
  const [gpuId, setGpuId] = React.useState(stack.activeGpuId || GPU_CLUSTERS[0].id);
  const [quant, setQuant] = React.useState<QuantizationLevel>(stack.quantization);
  const [ctxLen, setCtxLen] = React.useState(stack.deployContextLength);
  const [batchSize, setBatchSize] = React.useState(stack.deployBatchSize);
  const [trafficMTok, setTrafficMTok] = React.useState(Math.max(40, Math.round(preview.totalMillionTokens || 80)));
  const [computeExp, setComputeExp] = React.useState(21.8); // 10^21.8 FLOPs
  const [moeActiveExperts, setMoeActiveExperts] = React.useState(2);
  const moeTotalExperts = 16;
  const [homeDeviceId, setHomeDeviceId] = React.useState(REAL_HOME_DEVICES[2].id);
  const [copiedCmd, setCopiedCmd] = React.useState<string | null>(null);
  const [energyKind, setEnergyKind] = React.useState<AiWorkloadKind>('text_chat');
  const [energyCount, setEnergyCount] = React.useState<number>(100);
  const energyImpact = React.useMemo(
    () => calculateAiEnergyImpact(energyKind, energyCount),
    [energyKind, energyCount]
  );
  const homeCompat = React.useMemo(
    () => evaluateHomeDeviceLocalModels(homeDeviceId),
    [homeDeviceId]
  );

  const selectedModel = MODEL_SPECS.find((m) => m.id === modelId) ?? MODEL_SPECS[2];
  const selectedGpu = GPU_CLUSTERS.find((g) => g.id === gpuId) ?? GPU_CLUSTERS[0];
  const effectiveApiPrice = getEffectiveCloudApiPrice(stack);

  const breakdown = React.useMemo(
    () =>
      calculateVramBreakdown({
        model: selectedModel,
        gpu: selectedGpu,
        quantization: quant,
        contextLength: ctxLen,
        batchSize,
        cloudApiPricePer1MTokensRmb: effectiveApiPrice,
        weeklyMillionTokens: trafficMTok,
      }),
    [selectedModel, selectedGpu, quant, ctxLen, batchSize, effectiveApiPrice, trafficMTok]
  );

  const scalingPoints = React.useMemo(
    () => generateIsoFlopFrontier(Math.pow(10, computeExp)),
    [computeExp]
  );
  const moeSim = React.useMemo(
    () => compareDenseVsMoe(selectedModel.paramsB, moeActiveExperts, moeTotalExperts),
    [selectedModel.paramsB, moeActiveExperts]
  );
  const optimalPoint = scalingPoints.find((p) => p.isChinchillaOptimal) ?? scalingPoints[0];

  const passed = !breakdown.isOom && breakdown.estimatedTps >= 20;

  const handleApply = (switchToLocal: boolean) => {
    applyLab3Result({
      activeModelSpecId: selectedModel.id,
      activeGpuId: stack.ownedGpuIds.includes(selectedGpu.id) ? selectedGpu.id : stack.activeGpuId,
      quantization: quant,
      deployContextLength: ctxLen,
      deployBatchSize: batchSize,
      isOom: breakdown.isOom,
      estimatedTps: breakdown.estimatedTps,
      switchToLocal,
    });
    setActiveView('world');
  };

  // VRAM bar percentages capped gracefully for display
  const denom = Math.max(breakdown.availableVramGB, breakdown.totalRequiredGB);
  const wPct = (breakdown.weightsGB / denom) * 100;
  const kvPct = (breakdown.kvCacheGB / denom) * 100;
  const actPct = (breakdown.activationsGB / denom) * 100;
  const capLinePct = (breakdown.availableVramGB / denom) * 100;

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
              <span className="font-pixel bg-amber-950 px-2 py-0.5 text-[10px] text-amber-300">
                LAB 3 // CS336 A2 SYSTEMS + A3 SCALING
              </span>
              <h1 className="text-lg font-black text-white">显卡显存方块 (VRAM / INT4 量化) &amp; Chinchilla 算力律</h1>
            </div>
            <p className="text-xs text-slate-400">
              亲手把大模型权重 + KV Cache 塞进显卡显存不爆格（OOM），通关直接拿走皮衣老黄全场显卡 85 折特权！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleApply(stack.ownedGpuIds.length > 0)}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer ${
              passed ? 'pixel-btn-emerald' : 'pixel-btn-amber'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {passed
                ? '架构达标！保存并解锁老黄显卡 85 折 (+500⚡)'
                : '当前仍 OOM，请用 INT4 量化或换大显存'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => enterScene('nvidia')}
            className="pixel-btn-cyan px-3 py-2 text-xs font-bold cursor-pointer"
          >
            去绿厂找老黄买卡 →
          </button>
        </div>
      </div>

      <LabBeginnerBridge labId="lab3" />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left 7 Cols: VRAM Block Stacker & Cloud vs Self-Host Breakeven */}
        <div className="pixel-panel space-y-4 p-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-lime-400" />
              <h2 className="text-sm font-black text-white">显存占用透视（权重 + KV Cache + 激活开销）</h2>
            </div>
            <span
              className={`font-mono px-2 py-0.5 text-xs font-black ${
                breakdown.isOom ? 'bg-rose-950 text-rose-300 animate-pulse' : 'bg-emerald-950 text-emerald-300'
              }`}
            >
              {breakdown.isOom
                ? `🔥 OOM 爆显存！(${breakdown.totalRequiredGB} / ${breakdown.availableVramGB} GB)`
                : `✓ 安全运行 (${breakdown.totalRequiredGB} / ${breakdown.availableVramGB} GB)`}
            </span>
          </div>

          {/* Visual Pixel VRAM Tank */}
          <div className="pixel-panel-dark p-3">
            <div className="relative h-12 w-full overflow-hidden border-2 border-slate-700 bg-[#080c18]">
              <div className="flex h-full w-full">
                <div
                  style={{ width: `${wPct}%` }}
                  className="flex items-center justify-center bg-cyan-500/85 font-mono text-[10px] font-black text-slate-950 transition-all"
                  title={`模型权重: ${breakdown.weightsGB} GB`}
                >
                  {wPct > 12 ? `权重 ${breakdown.weightsGB}G` : ''}
                </div>
                <div
                  style={{ width: `${kvPct}%` }}
                  className="flex items-center justify-center bg-amber-400/90 font-mono text-[10px] font-black text-slate-950 transition-all"
                  title={`KV Cache: ${breakdown.kvCacheGB} GB`}
                >
                  {kvPct > 12 ? `KV ${breakdown.kvCacheGB}G` : ''}
                </div>
                <div
                  style={{ width: `${actPct}%` }}
                  className="flex items-center justify-center bg-violet-400/90 font-mono text-[10px] font-black text-slate-950 transition-all"
                  title={`激活开销: ${breakdown.activationsGB} GB`}
                />
              </div>
              {/* GPU Hardware Ceiling Marker */}
              <div
                style={{ left: `${Math.min(99, capLinePct)}%` }}
                className="absolute inset-y-0 w-1 bg-rose-500 shadow-[0_0_8px_#f43f5e]"
                title={`显卡显存物理上限: ${breakdown.availableVramGB} GB`}
              />
            </div>

            <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[11px] text-slate-300">
              <span className="text-cyan-300">■ 模型权重: {breakdown.weightsGB} GB</span>
              <span className="text-amber-300">■ KV Cache: {breakdown.kvCacheGB} GB</span>
              <span className="text-violet-300">■ 激活/CUDA: {breakdown.activationsGB} GB</span>
              <span className="text-rose-400">┃ 物理上限: {breakdown.availableVramGB} GB</span>
            </div>
          </div>

          {/* Interactive Hardware / Model / Quant Controls */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="pixel-panel-dark p-3">
              <label className="mb-1.5 block text-xs font-bold text-slate-200">选择测试模型尺寸</label>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="w-full border border-slate-600 bg-[#0b1020] p-2 text-xs text-white"
              >
                {MODEL_SPECS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.paramsB}B 参数 · 基准质分 {m.baseQuality})
                  </option>
                ))}
              </select>
            </div>

            <div className="pixel-panel-dark p-3">
              <label className="mb-1.5 block text-xs font-bold text-slate-200">选择模拟显卡节点</label>
              <select
                value={gpuId}
                onChange={(e) => setGpuId(e.target.value)}
                className="w-full border border-slate-600 bg-[#0b1020] p-2 text-xs text-white"
              >
                {GPU_CLUSTERS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} · ¥{g.purchaseCostRmb.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quantization Switcher */}
          <div className="pixel-panel-dark p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200">模型量化精度（压扁显存方块的魔法！）</span>
              <span className="font-mono text-emerald-300">
                有效质量分: {breakdown.effectiveQualityScore} · 吞吐: {breakdown.estimatedTps} tok/s
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['FP16', 'INT8', 'INT4'] as QuantizationLevel[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuant(q)}
                  className={`py-2 text-xs font-black cursor-pointer ${
                    quant === q ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {q} {q === 'FP16' ? '(原版2B)' : q === 'INT8' ? '(省半1B)' : '(极省0.56B)'}
                </button>
              ))}
            </div>
          </div>

          {/* Context & Concurrency Sliders */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="pixel-panel-dark p-3">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">上下文长度 (Context)</span>
                <span className="font-mono font-bold text-amber-300">{ctxLen} Tok</span>
              </div>
              <input
                type="range"
                min={2048}
                max={32768}
                step={2048}
                value={ctxLen}
                onChange={(e) => setCtxLen(Number(e.target.value))}
                className="lab-slider w-full"
              />
            </div>
            <div className="pixel-panel-dark p-3">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">并发请求数 (Batch Size)</span>
                <span className="font-mono font-bold text-cyan-300">{batchSize} 并发</span>
              </div>
              <input
                type="range"
                min={1}
                max={32}
                step={1}
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                className="lab-slider w-full"
              />
            </div>
          </div>

          {/* Cloud API vs Self-Hosted Breakeven */}
          <div className="pixel-panel-dark space-y-2 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold text-amber-300">
                <Scale className="h-4 w-4" /> 商业算账：租云 API vs 找老黄买卡
              </span>
              <span className="font-mono text-cyan-300">模拟周流量: {trafficMTok}M Tokens</span>
            </div>
            <input
              type="range"
              min={10}
              max={300}
              step={10}
              value={trafficMTok}
              onChange={(e) => setTrafficMTok(Number(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono">
              <div className="bg-[#080c16] p-2">
                <div className="text-[10px] text-slate-400">云端 API 周成本</div>
                <div className="text-sm font-black text-sky-300">
                  ¥{breakdown.cloudApiWeeklyCostRmb.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#080c16] p-2">
                <div className="text-[10px] text-slate-400">买卡自托管周摊销</div>
                <div className="text-sm font-black text-lime-300">
                  ¥{breakdown.selfHostWeeklyCostRmb.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#080c16] p-2">
                <div className="text-[10px] text-slate-400">买卡回本流量线</div>
                <div className="text-sm font-black text-amber-300">
                  ≥ {breakdown.breakEvenWeeklyMillionTokens}M Tok/周
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Chinchilla Scaling Law IsoFLOP Sandbox */}
        <div className="pixel-panel space-y-4 p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-black text-white">Chinchilla 算力缩放律 (CS336 A3)</h2>
            </div>
            <span className="font-mono text-[10px] text-slate-400">C ≈ 6·N·D</span>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">
            假设你有固定一笔算力电费预算 <code>C</code>，是造一个“巨大但没读几本书的模型”，还是“大脑尺寸 N 与训练数据 D 均衡放大”？拖动算力预算观察最优 Loss 甜点！
          </p>

          <div className="pixel-panel-dark p-3">
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-bold text-slate-200">固定总算力预算 (FLOPs)</span>
              <span className="font-mono font-black text-amber-300">
                10^{computeExp.toFixed(1)} FLOPs
              </span>
            </div>
            <input
              type="range"
              min={20.5}
              max={23.2}
              step={0.1}
              value={computeExp}
              onChange={(e) => setComputeExp(Number(e.target.value))}
              className="lab-slider w-full"
            />
          </div>

          {/* IsoFLOP Bar/Dot Chart */}
          <div className="pixel-panel-dark space-y-1.5 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-bold text-cyan-300">同预算不同配比的预测 Loss（越低越聪明）</span>
              <span className="font-mono text-emerald-300">
                最优: {optimalPoint.paramsB}B · {optimalPoint.tokensPerParam} tok/param
              </span>
            </div>
            {scalingPoints.map((pt) => {
              const minL = Math.min(...scalingPoints.map((x) => x.predictedLoss));
              const maxL = Math.max(...scalingPoints.map((x) => x.predictedLoss));
              const span = Math.max(0.05, maxL - minL);
              const barPct = 22 + ((pt.predictedLoss - minL) / span) * 75;
              return (
                <div key={pt.paramsB} className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="w-12 text-slate-300">{pt.paramsB}B</span>
                  <div className="h-3.5 flex-1 bg-slate-900">
                    <div
                      className={`h-full ${
                        pt.isChinchillaOptimal ? 'bg-emerald-400' : 'bg-cyan-700/80'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                  <span
                    className={`w-28 text-right ${
                      pt.isChinchillaOptimal ? 'font-black text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    L={pt.predictedLoss.toFixed(3)} {pt.isChinchillaOptimal ? '★最优' : ''}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pixel-panel-dark flex items-start gap-2 p-3 text-xs text-slate-300">
            <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong className="text-white">核心规律：</strong>
              无论算力预算放大多少倍，最优甜点都稳定落在约{' '}
              <strong className="text-emerald-300">每 1 个参数配 20 个训练 Token</strong> 附近！盲目把参数拉到 60B 却只喂极少数据，Loss 反而会反弹恶化。
            </span>
          </div>

          {/* Dense vs MoE Sparse Activation Simulator */}
          <div className="pixel-panel-dark space-y-2.5 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-black text-sky-300">
                🐋 Dense 稠密 vs MoE 稀疏专家对比（DeepSeek / Mixtral 核心秘诀）
              </span>
              <span className="font-mono text-[11px] font-black text-emerald-300">
                提速 {moeSim.speedupRatio}× · 省算力 {moeSim.apiCostReductionPct}%
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>
                每次吐字仅唤醒 <strong className="text-amber-300">{moeActiveExperts} / {moeTotalExperts}</strong> 位专家（活跃 {moeSim.activeParamsB}B / 总 {moeSim.totalParamsB}B）
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={16}
              step={1}
              value={moeActiveExperts}
              onChange={(e) => setMoeActiveExperts(Number(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
              <div className="bg-slate-900/90 p-2">
                <div className="text-slate-400">稠密 Dense 每词计算量</div>
                <div className="font-black text-rose-300">{moeSim.denseFlopsPerTokenG} GFLOPs</div>
              </div>
              <div className="bg-slate-900/90 p-2">
                <div className="text-slate-400">稀疏 MoE 每词计算量</div>
                <div className="font-black text-emerald-300">{moeSim.moeFlopsPerTokenG} GFLOPs</div>
              </div>
            </div>
            <div className="text-[10px] text-amber-200/90">{moeSim.vramNote}</div>
          </div>

          {breakdown.isOom && (
            <div className="pixel-panel-crimson flex items-start gap-2 p-3 text-xs text-rose-200">
              <Flame className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>
                当前显存已溢出！试试把上方量化按钮切到 <strong>INT4</strong>，或者把模型换为 <strong>Biz-7B / Pro-14B</strong> 即可瞬间解除 OOM！
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Real-World Home PC Local LLM Compatibility Checker + Ollama Commands */}
      <div className="pixel-panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-white">
              💻 现实工具箱：我家电脑 / 显卡能跑什么本地开源大模型？（含真实 Ollama 命令）
            </h2>
            <p className="text-[11px] text-slate-400">
              点选你现实中的电脑或服务器配置，用真实 INT4 量化显存公式一键查出能装哪些离线开源大模型与预估吐字速度！
            </p>
          </div>
          <span className="font-mono text-xs text-cyan-300">
            可用显存：{homeCompat.device.vramGB} GB · 带宽 {homeCompat.device.bandwidthGBs} GB/s
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {REAL_HOME_DEVICES.map((dev) => (
            <button
              key={dev.id}
              type="button"
              onClick={() => setHomeDeviceId(dev.id)}
              className={`px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                homeDeviceId === dev.id ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              {dev.name}
            </button>
          ))}
        </div>

        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-5">
          {homeCompat.rows.map((row) => {
            const ok = row.status !== '显存不足 (OOM)';
            return (
              <div
                key={row.modelName}
                className={`flex flex-col justify-between space-y-2 p-3 text-xs ${
                  row.status === '畅快丝滑'
                    ? 'pixel-panel-emerald'
                    : row.status === '刚好能跑'
                    ? 'pixel-panel-amber'
                    : 'pixel-panel-dark opacity-55'
                }`}
              >
                <div>
                  <div className="font-black text-white">{row.modelName}</div>
                  <div className="mt-1 font-mono text-[11px] text-slate-300">
                    约需 {row.requiredInt4GB} GB
                  </div>
                  <div
                    className={`mt-1 font-mono text-[11px] font-black ${
                      row.status === '畅快丝滑'
                        ? 'text-emerald-300'
                        : row.status === '刚好能跑'
                        ? 'text-amber-300'
                        : 'text-rose-400'
                    }`}
                  >
                    {row.status} {ok ? `· ~${row.estimatedTps} tok/s` : ''}
                  </div>
                </div>

                {ok && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(row.ollamaCmd);
                      setCopiedCmd(row.ollamaCmd);
                      setTimeout(() => setCopiedCmd(null), 1600);
                    }}
                    className="pixel-btn w-full py-1 font-mono text-[10px] font-bold text-cyan-200 cursor-pointer"
                  >
                    {copiedCmd === row.ollamaCmd ? '✓ 已复制命令!' : `📋 ${row.ollamaCmd}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Wave 29: Real-World AI Energy, Electricity Bill & Everyday Analogy Calculator */}
      <div className="pixel-panel-emerald space-y-3 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-black text-emerald-200">
              <Zap className="h-4 w-4 text-amber-300" />
              ⚡ 算力能耗与电费真相换算器（问 AI 一次到底耗几度电？）
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-300">
              网传“问一次 AI 就喝干一瓶矿泉水”是真的吗？切场景拉次数，用手机充电、烧热水、吹空调算清真实耗电与家用电费！
            </p>
          </div>
          <div className="flex items-center gap-1.5 font-mono">
            {[1, 50, 100, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setEnergyCount(preset)}
                className={`px-2 py-1 text-[11px] font-black cursor-pointer ${
                  energyCount === preset ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                {preset} 次
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {AI_WORKLOAD_ENERGY_SPECS.map((spec) => {
            const active = spec.id === energyKind;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => setEnergyKind(spec.id)}
                className={`border-2 p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-amber-300 bg-slate-900'
                    : 'border-slate-700 bg-slate-950/75 hover:border-emerald-400/50'
                }`}
              >
                <div className="font-black text-white">{spec.name}</div>
                <div className="mt-1 font-mono text-[10px] font-bold text-cyan-300">{spec.badge}</div>
              </button>
            );
          })}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">总耗电量 ({energyImpact.count} 次)</div>
            <div className="font-mono mt-0.5 text-base font-black text-amber-300">
              {energyImpact.totalWh >= 1000
                ? `${energyImpact.totalKwh} 度 (kWh)`
                : `${energyImpact.totalWh} Wh`}
            </div>
            <div className="text-[10px] text-emerald-300">
              约合民用电费 ¥{energyImpact.homeElectricityBillRmb.toFixed(3)}
            </div>
          </div>
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">📱 等效智能手机满充</div>
            <div className="font-mono mt-0.5 text-base font-black text-cyan-300">
              {energyImpact.phoneCharges} 次
            </div>
            <div className="text-[10px] text-slate-400">按 15 Wh / 台估算</div>
          </div>
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">🫖 等效烧开 300mL 热水</div>
            <div className="font-mono mt-0.5 text-base font-black text-emerald-300">
              {energyImpact.cupsWaterBoiled} 杯
            </div>
            <div className="text-[10px] text-slate-400">或空调运行 {energyImpact.acMinutes} 分钟</div>
          </div>
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">💧 机房冷却蒸发 &amp; 碳排</div>
            <div className="font-mono mt-0.5 text-base font-black text-violet-300">
              {energyImpact.waterBottles500ml} 瓶水
            </div>
            <div className="text-[10px] text-slate-400">碳排 ≈ {energyImpact.co2Grams} g CO₂</div>
          </div>
        </div>

        <div className="border-l-2 border-emerald-400 bg-slate-950/70 px-3 py-1.5 text-[11px] text-emerald-100">
          💡 <strong>科普真相：</strong>
          {energyImpact.workload.plainNote}
        </div>
      </div>
    </div>
  );
};
