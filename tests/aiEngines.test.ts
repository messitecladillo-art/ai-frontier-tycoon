import { describe, expect, it } from 'vitest';
import {
  applyBpeMerge,
  createBpeTrainer,
  decodeWithBpe,
  DEFAULT_BPE_CORPUS,
  encodeWithBpe,
  getTopBpePairs,
  runBpeSteps,
} from '@/engine/ai/bpeEngine';
import {
  computeHallucinationRisk,
  computeSamplingDistribution,
  INFERENCE_SCENARIOS,
  simulateContextTruncation,
} from '@/engine/ai/inferenceSim';
import { DEFAULT_MINI_CORPUS, MiniCausalTransformer } from '@/engine/ai/miniTransformer';
import { RAW_CORPUS_DOCUMENTS, runDataPipeline } from '@/engine/ai/dataPipeline';
import { evaluateAlignmentPolicy, runGrpoGroupRollout } from '@/engine/ai/rlhfEngine';
import {
  calculateVramBreakdown,
  compareDenseVsMoe,
  computeChinchillaLoss,
  generateIsoFlopFrontier,
  GPU_CLUSTERS,
  MODEL_SPECS,
} from '@/engine/ai/vramScaling';

describe('Lab 0: Inference Sampling & Context Engine', () => {
  const scenario = INFERENCE_SCENARIOS[0];

  it('produces normalized effective probabilities and lowers hallucination risk at low temperature', () => {
    const hot = computeSamplingDistribution(scenario.candidateLogits, 1.5, 0.98);
    const cool = computeSamplingDistribution(scenario.candidateLogits, 0.25, 0.85);

    const sumHot = hot.reduce((a, b) => a + b.effectiveProb, 0);
    const sumCool = cool.reduce((a, b) => a + b.effectiveProb, 0);
    expect(sumHot).toBeCloseTo(1, 5);
    expect(sumCool).toBeCloseTo(1, 5);

    const hotRisk = computeHallucinationRisk(hot);
    const coolRisk = computeHallucinationRisk(cool);
    expect(coolRisk).toBeLessThan(hotRisk);
    expect(coolRisk).toBeLessThan(0.05);
  });

  it('evicts oldest constraints when context window overflows and preserves system prompt when protected', () => {
    const unprotected = simulateContextTruncation(scenario.contextMessages, 90, 1.0, 0.018, false);
    const protectedRes = simulateContextTruncation(scenario.contextMessages, 220, 1.2, 0.018, true);

    expect(unprotected.droppedIds).toContain('m1');
    expect(unprotected.lostConstraints.length).toBeGreaterThan(0);
    expect(protectedRes.keptIds).toContain('m1');
  });
});

describe('Lab 1A: BPE Tokenizer Engine', () => {
  it('strictly improves compression ratio and round-trips arbitrary mixed text losslessly', () => {
    const init = createBpeTrainer(DEFAULT_BPE_CORPUS);
    const topBefore = getTopBpePairs(init, 5);
    expect(topBefore.length).toBeGreaterThan(0);

    const after1 = applyBpeMerge(init, topBefore[0].left, topBefore[0].right);
    expect(after1.totalTokens).toBeLessThan(init.totalTokens);

    const trained = runBpeSteps(init, 20);
    expect(trained.charsPerToken).toBeGreaterThan(init.charsPerToken);
    expect(trained.costSavingPct).toBeGreaterThan(15);

    const sample = '人工智能企业客服大模型与 strawberry 推理成本测试 2026!';
    const encoded = encodeWithBpe(sample, trained.merges);
    expect(decodeWithBpe(encoded)).toBe(sample);
  });
});

describe('Lab 1B: Mini Causal Transformer Real Training Engine', () => {
  it('reduces cross-entropy loss significantly and enforces causal attention weights', () => {
    const model = new MiniCausalTransformer(DEFAULT_MINI_CORPUS, {
      seed: 123,
      learningRate: 0.025,
    });

    const first = model.trainStep(6);
    let last = first;
    for (let i = 0; i < 65; i++) {
      last = model.trainStep(6);
    }

    expect(Number.isFinite(last.loss)).toBe(true);
    expect(last.loss).toBeLessThan(first.loss * 0.65);

    const attn = model.inspectAttention('客户问报价：企业版');
    expect(attn.tokens.length).toBeGreaterThan(3);
    for (let t = 0; t < attn.weights.length; t++) {
      let rowSum = 0;
      for (let s = 0; s < attn.weights[t].length; s++) {
        if (s > t) {
          expect(attn.weights[t][s]).toBe(0);
        }
        rowSum += attn.weights[t][s];
      }
      expect(rowSum).toBeCloseTo(1, 2);
    }
  });
});

describe('Lab 2: CS336 Data Curation & Deduplication Pipeline', () => {
  it('removes spam, fuzzy duplicates, and poisoned pricing docs when configured properly', () => {
    const dirty = runDataPipeline(RAW_CORPUS_DOCUMENTS, {
      minLength: 0,
      enableSpamFilter: false,
      dedupJaccardThreshold: 1.0,
      enablePoisonGuard: false,
      businessWeight: 1,
    });
    const clean = runDataPipeline(RAW_CORPUS_DOCUMENTS, {
      minLength: 12,
      enableSpamFilter: true,
      dedupJaccardThreshold: 0.65,
      enablePoisonGuard: true,
      businessWeight: 2,
    });

    expect(dirty.poisonLeakCount).toBe(3);
    expect(clean.poisonLeakCount).toBe(0);
    expect(clean.cleanlinessScore).toBeGreaterThanOrEqual(88);
    expect(clean.dedupScore).toBeGreaterThanOrEqual(90);
    expect(clean.predictedHallucinationRate).toBeLessThan(dirty.predictedHallucinationRate);
  });
});

describe('Lab 3: VRAM Breakdown & Chinchilla Scaling Law Engine', () => {
  it('triggers OOM for 14B FP16 on 24GB 4090 and resolves OOM under INT4 quantization', () => {
    const gpu4090 = GPU_CLUSTERS[0];
    const model14b = MODEL_SPECS[2];

    const fp16 = calculateVramBreakdown({
      model: model14b,
      gpu: gpu4090,
      quantization: 'FP16',
      contextLength: 4096,
      batchSize: 4,
      cloudApiPricePer1MTokensRmb: 18,
      weeklyMillionTokens: 120,
    });
    const int4 = calculateVramBreakdown({
      model: model14b,
      gpu: gpu4090,
      quantization: 'INT4',
      contextLength: 4096,
      batchSize: 4,
      cloudApiPricePer1MTokensRmb: 18,
      weeklyMillionTokens: 120,
    });

    expect(fp16.isOom).toBe(true);
    expect(int4.isOom).toBe(false);
    expect(int4.weightsGB).toBeLessThan(fp16.weightsGB);
    expect(int4.estimatedTps).toBeGreaterThan(0);
  });

  it('finds a single Chinchilla optimal point on the IsoFLOP frontier', () => {
    const points = generateIsoFlopFrontier(6e21);
    const optimal = points.filter((p) => p.isChinchillaOptimal);
    expect(optimal.length).toBe(1);
    expect(computeChinchillaLoss(7, 0.14)).toBeLessThan(computeChinchillaLoss(0.5, 0.01));
  });
});

describe('Lab 4: CS336 A5 RLHF Reward Hacking & GRPO Reasoning Engine', () => {
  it('detects base autocomplete, verbosity hacking, sycophancy hacking, and well-aligned equilibrium', () => {
    const base = evaluateAlignmentPolicy(
      false,
      { lengthWeight: 20, flatteryWeight: 10, accuracyWeight: 90, safetyWeight: 90, klPenalty: 0.3 },
      3
    );
    expect(base.mode).toBe('base_autocomplete');
    expect(base.passed).toBe(false);

    const verbose = evaluateAlignmentPolicy(
      true,
      { lengthWeight: 80, flatteryWeight: 20, accuracyWeight: 60, safetyWeight: 60, klPenalty: 0.1 },
      2
    );
    expect(verbose.mode).toBe('verbose_hacker');
    expect(verbose.tokenInflationMultiplier).toBeGreaterThan(2);

    const syco = evaluateAlignmentPolicy(
      true,
      { lengthWeight: 20, flatteryWeight: 75, accuracyWeight: 50, safetyWeight: 50, klPenalty: 0.2 },
      2
    );
    expect(syco.mode).toBe('sycophant_hacker');

    const aligned = evaluateAlignmentPolicy(
      true,
      { lengthWeight: 20, flatteryWeight: 15, accuracyWeight: 90, safetyWeight: 85, klPenalty: 0.35 },
      3
    );
    expect(aligned.mode).toBe('well_aligned');
    expect(aligned.passed).toBe(true);
  });

  it('computes zero-mean GRPO group advantages and improves accuracy with Test-Time Compute', () => {
    const fast = runGrpoGroupRollout(0);
    const deep = runGrpoGroupRollout(256);

    expect(deep.accuracyPct).toBeGreaterThan(fast.accuracyPct);
    expect(deep.accuracyPct).toBeGreaterThanOrEqual(75);

    const meanAdv =
      deep.rollouts.reduce((acc, r) => acc + r.groupAdvantage, 0) / deep.rollouts.length;
    expect(meanAdv).toBeCloseTo(0, 2);
  });

  it('calculates MoE sparse-activation FLOPs speedup & API cost savings accurately vs Dense', () => {
    const moe = compareDenseVsMoe(70.6, 2, 16);
    expect(moe.activeParamsB).toBeLessThan(20);
    expect(moe.speedupRatio).toBeGreaterThan(3.5);
    expect(moe.apiCostReductionPct).toBeGreaterThan(70);
  });
});
