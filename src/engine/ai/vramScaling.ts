export type QuantizationLevel = 'FP16' | 'INT8' | 'INT4';

export interface ModelSpec {
  id: string;
  name: string;
  paramsB: number;
  nLayers: number;
  nKvHeads: number;
  headDim: number;
  baseQuality: number; // 0..100
}

export interface GpuClusterSpec {
  id: string;
  name: string;
  vramGB: number;
  fp16Tflops: number;
  memoryBandwidthGBs: number;
  purchaseCostRmb: number;
  weeklyPowerAndOpsRmb: number;
}

export interface VramDeployInput {
  model: ModelSpec;
  gpu: GpuClusterSpec;
  quantization: QuantizationLevel;
  contextLength: number; // tokens, e.g., 2048..32768
  batchSize: number; // concurrent requests, e.g., 1..32
  cloudApiPricePer1MTokensRmb: number;
  weeklyMillionTokens: number;
}

export interface VramBreakdown {
  weightsGB: number;
  kvCacheGB: number;
  activationsGB: number;
  totalRequiredGB: number;
  availableVramGB: number;
  utilizationPct: number;
  isOom: boolean;
  effectiveQualityScore: number;
  estimatedTps: number;
  selfHostWeeklyCostRmb: number;
  cloudApiWeeklyCostRmb: number;
  selfHostSavesMoney: boolean;
  breakEvenWeeklyMillionTokens: number;
}

export interface ScalingPoint {
  paramsB: number;
  dataTrillionTokens: number;
  tokensPerParam: number;
  predictedLoss: number;
  isChinchillaOptimal: boolean;
}

export const MODEL_SPECS: ModelSpec[] = [
  { id: 'm-1.5b', name: 'Lite-1.5B 轻量微模', paramsB: 1.5, nLayers: 28, nKvHeads: 2, headDim: 128, baseQuality: 64 },
  { id: 'm-7b', name: 'Biz-7B 行业主力', paramsB: 7.2, nLayers: 32, nKvHeads: 8, headDim: 128, baseQuality: 80 },
  { id: 'm-14b', name: 'Pro-14B 企业推理', paramsB: 14.8, nLayers: 40, nKvHeads: 8, headDim: 128, baseQuality: 88 },
  { id: 'm-32b', name: 'Ultra-32B 旗舰闭环', paramsB: 32.5, nLayers: 64, nKvHeads: 8, headDim: 128, baseQuality: 94 },
  { id: 'm-70b', name: 'Titan-70B 巨无霸', paramsB: 70.6, nLayers: 80, nKvHeads: 8, headDim: 128, baseQuality: 98 },
];

export const GPU_CLUSTERS: GpuClusterSpec[] = [
  {
    id: 'gpu-4090-1',
    name: '1× RTX 4090 (24GB)',
    vramGB: 24,
    fp16Tflops: 165,
    memoryBandwidthGBs: 1008,
    purchaseCostRmb: 16000,
    weeklyPowerAndOpsRmb: 650,
  },
  {
    id: 'gpu-4090-2',
    name: '2× RTX 4090 (48GB)',
    vramGB: 48,
    fp16Tflops: 330,
    memoryBandwidthGBs: 2016,
    purchaseCostRmb: 34000,
    weeklyPowerAndOpsRmb: 1350,
  },
  {
    id: 'gpu-a100-1',
    name: '1× A100 80GB 算力卡',
    vramGB: 80,
    fp16Tflops: 312,
    memoryBandwidthGBs: 2039,
    purchaseCostRmb: 88000,
    weeklyPowerAndOpsRmb: 2400,
  },
  {
    id: 'gpu-h100-2',
    name: '2× H100 80GB 集群 (160GB)',
    vramGB: 160,
    fp16Tflops: 1978,
    memoryBandwidthGBs: 6700,
    purchaseCostRmb: 280000,
    weeklyPowerAndOpsRmb: 6800,
  },
];

const QUANT_META: Record<QuantizationLevel, { bytesPerParam: number; kvBytes: number; qualityDrop: number }> = {
  FP16: { bytesPerParam: 2.0, kvBytes: 2.0, qualityDrop: 0 },
  INT8: { bytesPerParam: 1.05, kvBytes: 1.0, qualityDrop: 1.5 },
  INT4: { bytesPerParam: 0.56, kvBytes: 1.0, qualityDrop: 4.2 },
};

/**
 * Computes realistic LLM inference VRAM footprint (weights + GQA KV Cache + activations)
 * and unit-economics comparison against Cloud API.
 */
export function calculateVramBreakdown(input: VramDeployInput): VramBreakdown {
  const q = QUANT_META[input.quantization];
  const weightsGB = input.model.paramsB * q.bytesPerParam;

  // KV Cache bytes = 2 (K & V) * nLayers * nKvHeads * headDim * contextLength * batchSize * kvBytes
  const kvBytesTotal =
    2 *
    input.model.nLayers *
    input.model.nKvHeads *
    input.model.headDim *
    input.contextLength *
    input.batchSize *
    q.kvBytes;
  const kvCacheGB = kvBytesTotal / 1e9;

  // Runtime framework + CUDA context + intermediate activations buffer
  const activationsGB = 1.1 + 0.08 * input.model.paramsB + 0.06 * input.batchSize;

  const totalRequiredGB = weightsGB + kvCacheGB + activationsGB;
  const availableVramGB = input.gpu.vramGB;
  const utilizationPct = Number(((totalRequiredGB / availableVramGB) * 100).toFixed(1));
  const isOom = totalRequiredGB > availableVramGB;

  // Memory-bandwidth bound decode throughput estimate (tokens/s across batch)
  const rawPerStreamTps = (input.gpu.memoryBandwidthGBs * 0.62) / Math.max(0.5, weightsGB);
  const batchEfficiency = Math.pow(input.batchSize, 0.72);
  const estimatedTps = isOom ? 0 : Number((rawPerStreamTps * batchEfficiency).toFixed(1));

  // Weekly amortized capex (52-week straight line) + power/ops
  const weeklyAmortized = input.gpu.purchaseCostRmb / 52;
  const selfHostWeeklyCostRmb = Number((weeklyAmortized + input.gpu.weeklyPowerAndOpsRmb).toFixed(0));
  const cloudApiWeeklyCostRmb = Number(
    (input.weeklyMillionTokens * input.cloudApiPricePer1MTokensRmb).toFixed(0)
  );
  const breakEvenWeeklyMillionTokens = Number(
    (selfHostWeeklyCostRmb / Math.max(1, input.cloudApiPricePer1MTokensRmb)).toFixed(1)
  );

  return {
    weightsGB: Number(weightsGB.toFixed(2)),
    kvCacheGB: Number(kvCacheGB.toFixed(2)),
    activationsGB: Number(activationsGB.toFixed(2)),
    totalRequiredGB: Number(totalRequiredGB.toFixed(2)),
    availableVramGB,
    utilizationPct,
    isOom,
    effectiveQualityScore: Number(Math.max(40, input.model.baseQuality - q.qualityDrop).toFixed(1)),
    estimatedTps,
    selfHostWeeklyCostRmb,
    cloudApiWeeklyCostRmb,
    selfHostSavesMoney: !isOom && selfHostWeeklyCostRmb < cloudApiWeeklyCostRmb,
    breakEvenWeeklyMillionTokens,
  };
}

/**
 * Hoffmann et al. (2022) Chinchilla Scaling Law:
 * L(N, D) = E + A / N^alpha + B / D^beta
 * where N = raw parameter count, D = raw training token count.
 */
export function computeChinchillaLoss(paramsBillions: number, dataTrillionTokens: number): number {
  const N = Math.max(1e6, paramsBillions * 1e9);
  const D = Math.max(1e7, dataTrillionTokens * 1e12);
  const E = 1.69;
  const A = 406.4;
  const B = 410.7;
  const alpha = 0.34;
  const beta = 0.28;
  return Number((E + A / Math.pow(N, alpha) + B / Math.pow(D, beta)).toFixed(4));
}

/**
 * Generates an IsoFLOP frontier for a fixed compute budget C (in FLOPs, e.g. 1e21).
 * Using C = 6 * N * D => D = C / (6 * N).
 */
export function generateIsoFlopFrontier(computeBudgetFlops = 6e21): ScalingPoint[] {
  const paramMultipliersB = [0.5, 1.0, 2.0, 4.0, 7.0, 12.0, 20.0, 35.0, 60.0];
  const rawPoints = paramMultipliersB.map((paramsB) => {
    const N = paramsB * 1e9;
    const D = computeBudgetFlops / (6 * N);
    const dataTrillionTokens = D / 1e12;
    const tokensPerParam = D / N;
    const predictedLoss = computeChinchillaLoss(paramsB, dataTrillionTokens);
    return {
      paramsB,
      dataTrillionTokens: Number(dataTrillionTokens.toFixed(4)),
      tokensPerParam: Number(tokensPerParam.toFixed(1)),
      predictedLoss,
      isChinchillaOptimal: false,
    };
  });

  let bestIdx = 0;
  for (let i = 1; i < rawPoints.length; i++) {
    if (rawPoints[i].predictedLoss < rawPoints[bestIdx].predictedLoss) {
      bestIdx = i;
    }
  }
  rawPoints[bestIdx].isChinchillaOptimal = true;
  return rawPoints;
}

export interface MoeComparisonResult {
  totalParamsB: number;
  activeParamsB: number;
  activeFractionPct: number;
  denseFlopsPerTokenG: number;
  moeFlopsPerTokenG: number;
  speedupRatio: number;
  apiCostReductionPct: number;
  vramNote: string;
}

/**
 * Compares a Dense Transformer against a Mixture-of-Experts (MoE) sparse architecture
 * (e.g., DeepSeek-V3 / Mixtral) with identical total parameter capacity.
 */
export function compareDenseVsMoe(
  totalParamsB: number,
  activeExperts: number,
  totalExperts: number
): MoeComparisonResult {
  const safeTotal = Math.max(2, totalExperts);
  const safeActive = Math.max(1, Math.min(safeTotal, activeExperts));
  // Shared attention + embeddings (~12% always active) + sparse FFN experts (~88% split across experts)
  const activeFrac = 0.12 + 0.88 * (safeActive / safeTotal);
  const activeParamsB = Number((totalParamsB * activeFrac).toFixed(1));
  const denseFlopsPerTokenG = Number((2 * totalParamsB).toFixed(1));
  const moeFlopsPerTokenG = Number((2 * activeParamsB * 1.08).toFixed(1)); // ~8% router overhead
  const speedupRatio = Number((denseFlopsPerTokenG / Math.max(0.1, moeFlopsPerTokenG)).toFixed(2));
  const apiCostReductionPct = Math.round((1 - 1 / speedupRatio) * 100);

  return {
    totalParamsB,
    activeParamsB,
    activeFractionPct: Math.round(activeFrac * 100),
    denseFlopsPerTokenG,
    moeFlopsPerTokenG,
    speedupRatio,
    apiCostReductionPct: Math.max(0, apiCostReductionPct),
    vramNote: `注意：MoE 虽只需算 ${activeParamsB}B 活跃参数（提速 ${speedupRatio}×），但全部 ${totalParamsB}B 专家权重仍需常驻显存！`,
  };
}

export interface RealHomeDeviceSpec {
  id: string;
  name: string;
  vramGB: number;
  bandwidthGBs: number;
  tierLabel: string;
}

export const REAL_HOME_DEVICES: RealHomeDeviceSpec[] = [
  { id: 'rtx4060', name: 'RTX 4060 / 笔记本 8GB', vramGB: 8, bandwidthGBs: 272, tierLabel: '入门游戏本' },
  { id: 'mac16', name: 'MacBook M3/M4 16GB 统一内存', vramGB: 12, bandwidthGBs: 150, tierLabel: '轻薄办公本' },
  { id: 'rtx4090', name: '单卡 RTX 4090 / 5090 24GB', vramGB: 24, bandwidthGBs: 1008, tierLabel: '发烧旗舰桌面' },
  { id: 'mac64', name: 'Mac Studio M2/M4 Max 64GB', vramGB: 48, bandwidthGBs: 400, tierLabel: '静音工作站' },
  { id: 'a100_80', name: '企业单卡 A100 / H100 80GB', vramGB: 80, bandwidthGBs: 2039, tierLabel: '数据中心单卡' },
  { id: 'h100_x8', name: '8×H100 满血智算节点 640GB', vramGB: 640, bandwidthGBs: 26000, tierLabel: '巨头旗舰集群' },
];

export interface LocalModelCompatibilityRow {
  modelName: string;
  paramsB: number;
  requiredInt4GB: number;
  estimatedTps: number;
  status: '畅快丝滑' | '刚好能跑' | '显存不足 (OOM)';
  ollamaCmd: string;
}

const REAL_OPEN_MODELS = [
  { modelName: 'Qwen2.5-7B / DeepSeek-R1-8B', paramsB: 7.6, ollamaCmd: 'ollama run deepseek-r1:8b' },
  { modelName: 'Qwen2.5-14B / DeepSeek-R1-14B', paramsB: 14.8, ollamaCmd: 'ollama run qwen2.5:14b' },
  { modelName: 'QwQ-32B / DeepSeek-R1-32B', paramsB: 32.5, ollamaCmd: 'ollama run deepseek-r1:32b' },
  { modelName: 'Llama-3.3-70B / Qwen2.5-72B', paramsB: 70.6, ollamaCmd: 'ollama run llama3.3:70b' },
  { modelName: 'DeepSeek-V3 / R1 671B 满血版 (INT4)', paramsB: 671, ollamaCmd: 'ollama run deepseek-r1:671b' },
];

export function evaluateHomeDeviceLocalModels(deviceId: string): {
  device: RealHomeDeviceSpec;
  rows: LocalModelCompatibilityRow[];
} {
  const device = REAL_HOME_DEVICES.find((d) => d.id === deviceId) ?? REAL_HOME_DEVICES[0];
  const rows: LocalModelCompatibilityRow[] = REAL_OPEN_MODELS.map((m) => {
    // INT4 weights (~0.56 GB/B with quantization scales) + ~1.4 GB 4K KV-Cache + runtime overhead
    const requiredInt4GB = Number((m.paramsB * 0.56 + 1.4).toFixed(1));
    // Memory-bandwidth bound decode speed heuristic (for 671B MoE, active weights read per token is ~37B!)
    const effectiveActiveB = m.paramsB > 200 ? 37 : m.paramsB;
    const rawTps = Math.round((device.bandwidthGBs / (effectiveActiveB * 0.56)) * 0.65);
    const fitsClean = requiredInt4GB <= device.vramGB * 0.88;
    const fitsTight = requiredInt4GB <= device.vramGB;
    return {
      modelName: m.modelName,
      paramsB: m.paramsB,
      requiredInt4GB,
      estimatedTps: fitsTight ? Math.max(4, Math.min(240, rawTps)) : 0,
      status: fitsClean ? '畅快丝滑' : fitsTight ? '刚好能跑' : '显存不足 (OOM)',
      ollamaCmd: m.ollamaCmd,
    };
  });
  return { device, rows };
}
