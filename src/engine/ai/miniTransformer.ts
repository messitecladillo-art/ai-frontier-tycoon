/**
 * Genuine browser-native Mini Causal Transformer (CS336 Assignment 1 core):
 * Token Embedding + Positional Embedding + Pre-RMSNorm + Causal Self-Attention
 * + Pre-RMSNorm FFN (ReLU) + Final RMSNorm + LM Head + Analytical Backprop + AdamW.
 *
 * Runs ~2-4ms per step in JS using Float32Array for real-time interactive training.
 */

export interface MiniTransformerConfig {
  blockSize: number;
  dModel: number;
  dFfn: number;
  learningRate: number;
  weightDecay: number;
  seed: number;
}

export interface AttentionSnapshot {
  tokens: string[];
  weights: number[][]; // [T][T], causal lower-triangular, each row sums to 1
}

export interface TrainingStepMetrics {
  step: number;
  loss: number;
  perplexity: number;
  sampleOutput: string;
}

export const DEFAULT_MINI_CORPUS = [
  '客户问报价：企业版年费2999元，支持私有部署。',
  '客户问报价：个人版年费299元，包含基础模型。',
  '客户问退款：7天内未使用支持全额退款。',
  '客户问发票：支持开具增值税专用发票。',
  '客户问安全：本地部署确保企业数据不出内网。',
  '客户问部署：单卡4090通过INT4量化即可流畅运行。',
].join('\n');

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ParamTensor {
  data: Float32Array;
  grad: Float32Array;
  m: Float32Array;
  v: Float32Array;
  decay: boolean;
}

function makeParam(size: number, scale: number, rng: () => number, decay = true): ParamTensor {
  const data = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    // Approximate Gaussian via Box-Muller
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    data[i] = z * scale;
  }
  return {
    data,
    grad: new Float32Array(size),
    m: new Float32Array(size),
    v: new Float32Array(size),
    decay,
  };
}

function makeOnes(size: number): ParamTensor {
  const data = new Float32Array(size);
  data.fill(1);
  return {
    data,
    grad: new Float32Array(size),
    m: new Float32Array(size),
    v: new Float32Array(size),
    decay: false,
  };
}

function makeZeros(size: number): ParamTensor {
  return {
    data: new Float32Array(size),
    grad: new Float32Array(size),
    m: new Float32Array(size),
    v: new Float32Array(size),
    decay: false,
  };
}

const RMS_EPS = 1e-5;

function rmsNormForward(
  x: Float32Array,
  g: Float32Array,
  T: number,
  D: number
): { out: Float32Array; xHat: Float32Array; invRms: Float32Array } {
  const out = new Float32Array(T * D);
  const xHat = new Float32Array(T * D);
  const invRms = new Float32Array(T);
  for (let t = 0; t < T; t++) {
    const off = t * D;
    let ss = 0;
    for (let d = 0; d < D; d++) {
      const v = x[off + d];
      ss += v * v;
    }
    const inv = 1 / Math.sqrt(ss / D + RMS_EPS);
    invRms[t] = inv;
    for (let d = 0; d < D; d++) {
      const h = x[off + d] * inv;
      xHat[off + d] = h;
      out[off + d] = h * g[d];
    }
  }
  return { out, xHat, invRms };
}

function rmsNormBackward(
  dy: Float32Array,
  xHat: Float32Array,
  invRms: Float32Array,
  g: Float32Array,
  dg: Float32Array,
  T: number,
  D: number
): Float32Array {
  const dx = new Float32Array(T * D);
  for (let t = 0; t < T; t++) {
    const off = t * D;
    let dot = 0;
    for (let d = 0; d < D; d++) {
      const dyv = dy[off + d];
      const h = xHat[off + d];
      dg[d] += dyv * h;
      dot += dyv * g[d] * h;
    }
    const meanDot = dot / D;
    const inv = invRms[t];
    for (let d = 0; d < D; d++) {
      const dxHat = dy[off + d] * g[d];
      dx[off + d] = inv * (dxHat - xHat[off + d] * meanDot);
    }
  }
  return dx;
}

export class MiniCausalTransformer {
  readonly config: MiniTransformerConfig;
  readonly vocab: string[];
  readonly charToId: Map<string, number>;
  readonly corpusIds: number[];

  private rng: () => number;
  private stepCount = 0;

  // Learnable weights
  private wte: ParamTensor; // [V, D]
  private wpe: ParamTensor; // [blockSize, D]
  private g1: ParamTensor; // [D]
  private wq: ParamTensor; // [D, D]
  private wk: ParamTensor; // [D, D]
  private wv: ParamTensor; // [D, D]
  private wo: ParamTensor; // [D, D]
  private g2: ParamTensor; // [D]
  private w1: ParamTensor; // [D, F]
  private b1: ParamTensor; // [F]
  private w2: ParamTensor; // [F, D]
  private b2: ParamTensor; // [D]
  private g3: ParamTensor; // [D]
  private wlm: ParamTensor; // [D, V]
  private blm: ParamTensor; // [V]
  private allParams: ParamTensor[];

  constructor(corpusText: string, partialConfig?: Partial<MiniTransformerConfig>) {
    this.config = {
      blockSize: 16,
      dModel: 20,
      dFfn: 40,
      learningRate: 0.018,
      weightDecay: 0.002,
      seed: 42,
      ...partialConfig,
    };
    this.rng = createMulberry32(this.config.seed);

    const chars = Array.from(new Set(Array.from(corpusText)));
    if (chars.length < 2) {
      chars.push(' ', '\n');
    }
    this.vocab = chars;
    this.charToId = new Map(chars.map((c, i) => [c, i]));
    this.corpusIds = Array.from(corpusText).map((c) => this.charToId.get(c) ?? 0);

    const V = this.vocab.length;
    const D = this.config.dModel;
    const F = this.config.dFfn;
    const B = this.config.blockSize;

    const sD = 1 / Math.sqrt(D);
    const sF = 1 / Math.sqrt(F);

    this.wte = makeParam(V * D, 0.2, this.rng, false);
    this.wpe = makeParam(B * D, 0.1, this.rng, false);
    this.g1 = makeOnes(D);
    this.wq = makeParam(D * D, sD, this.rng);
    this.wk = makeParam(D * D, sD, this.rng);
    this.wv = makeParam(D * D, sD, this.rng);
    this.wo = makeParam(D * D, sD * 0.5, this.rng);
    this.g2 = makeOnes(D);
    this.w1 = makeParam(D * F, sD, this.rng);
    this.b1 = makeZeros(F);
    this.w2 = makeParam(F * D, sF * 0.5, this.rng);
    this.b2 = makeZeros(D);
    this.g3 = makeOnes(D);
    this.wlm = makeParam(D * V, sD, this.rng);
    this.blm = makeZeros(V);

    this.allParams = [
      this.wte,
      this.wpe,
      this.g1,
      this.wq,
      this.wk,
      this.wv,
      this.wo,
      this.g2,
      this.w1,
      this.b1,
      this.w2,
      this.b2,
      this.g3,
      this.wlm,
      this.blm,
    ];
  }

  get paramCount(): number {
    return this.allParams.reduce((acc, p) => acc + p.data.length, 0);
  }

  get currentStep(): number {
    return this.stepCount;
  }

  private forwardSequence(inputIds: number[]) {
    const T = inputIds.length;
    const D = this.config.dModel;
    const F = this.config.dFfn;
    const V = this.vocab.length;
    const invSqrtD = 1 / Math.sqrt(D);

    // 1. Embeddings: X = wte[tok] + wpe[pos]
    const X = new Float32Array(T * D);
    for (let t = 0; t < T; t++) {
      const id = inputIds[t];
      const tokOff = id * D;
      const posOff = t * D;
      for (let d = 0; d < D; d++) {
        X[posOff + d] = this.wte.data[tokOff + d] + this.wpe.data[posOff + d];
      }
    }

    // 2. Pre-RMSNorm 1
    const n1 = rmsNormForward(X, this.g1.data, T, D);

    // 3. Q, K, V projections: [T, D] @ [D, D]
    const Q = new Float32Array(T * D);
    const K = new Float32Array(T * D);
    const Val = new Float32Array(T * D);
    for (let t = 0; t < T; t++) {
      const xOff = t * D;
      for (let j = 0; j < D; j++) {
        let sq = 0;
        let sk = 0;
        let sv = 0;
        for (let i = 0; i < D; i++) {
          const xv = n1.out[xOff + i];
          const wIdx = i * D + j;
          sq += xv * this.wq.data[wIdx];
          sk += xv * this.wk.data[wIdx];
          sv += xv * this.wv.data[wIdx];
        }
        Q[xOff + j] = sq;
        K[xOff + j] = sk;
        Val[xOff + j] = sv;
      }
    }

    // 4. Causal Self-Attention weights A[T, T]
    const A = new Float32Array(T * T);
    for (let t = 0; t < T; t++) {
      let maxScore = -Infinity;
      const scores = new Float32Array(t + 1);
      for (let s = 0; s <= t; s++) {
        let dot = 0;
        for (let d = 0; d < D; d++) {
          dot += Q[t * D + d] * K[s * D + d];
        }
        const sc = dot * invSqrtD;
        scores[s] = sc;
        if (sc > maxScore) maxScore = sc;
      }
      let sumExp = 0;
      for (let s = 0; s <= t; s++) {
        const e = Math.exp(scores[s] - maxScore);
        A[t * T + s] = e;
        sumExp += e;
      }
      for (let s = 0; s <= t; s++) {
        A[t * T + s] /= sumExp;
      }
    }

    // 5. Context H_attn = A @ Val
    const Hattn = new Float32Array(T * D);
    for (let t = 0; t < T; t++) {
      for (let s = 0; s <= t; s++) {
        const w = A[t * T + s];
        const vOff = s * D;
        const hOff = t * D;
        for (let d = 0; d < D; d++) {
          Hattn[hOff + d] += w * Val[vOff + d];
        }
      }
    }

    // 6. Output projection O_attn = H_attn @ Wo + Residual R1 = X + O_attn
    const R1 = new Float32Array(T * D);
    for (let t = 0; t < T; t++) {
      const off = t * D;
      for (let j = 0; j < D; j++) {
        let sum = 0;
        for (let i = 0; i < D; i++) {
          sum += Hattn[off + i] * this.wo.data[i * D + j];
        }
        R1[off + j] = X[off + j] + sum;
      }
    }

    // 7. Pre-RMSNorm 2 + FFN
    const n2 = rmsNormForward(R1, this.g2.data, T, D);
    const preRelu = new Float32Array(T * F);
    const Hffn = new Float32Array(T * F);
    for (let t = 0; t < T; t++) {
      const xOff = t * D;
      const fOff = t * F;
      for (let j = 0; j < F; j++) {
        let sum = this.b1.data[j];
        for (let i = 0; i < D; i++) {
          sum += n2.out[xOff + i] * this.w1.data[i * F + j];
        }
        preRelu[fOff + j] = sum;
        Hffn[fOff + j] = sum > 0 ? sum : 0;
      }
    }

    // R2 = R1 + Hffn @ W2 + b2
    const R2 = new Float32Array(T * D);
    for (let t = 0; t < T; t++) {
      const fOff = t * F;
      const dOff = t * D;
      for (let j = 0; j < D; j++) {
        let sum = this.b2.data[j];
        for (let i = 0; i < F; i++) {
          sum += Hffn[fOff + i] * this.w2.data[i * D + j];
        }
        R2[dOff + j] = R1[dOff + j] + sum;
      }
    }

    // 8. Final RMSNorm 3 + LM Head logits [T, V]
    const n3 = rmsNormForward(R2, this.g3.data, T, D);
    const logits = new Float32Array(T * V);
    for (let t = 0; t < T; t++) {
      const dOff = t * D;
      const vOff = t * V;
      for (let v = 0; v < V; v++) {
        let sum = this.blm.data[v];
        for (let i = 0; i < D; i++) {
          sum += n3.out[dOff + i] * this.wlm.data[i * V + v];
        }
        logits[vOff + v] = sum;
      }
    }

    return { X, n1, Q, K, Val, A, Hattn, R1, n2, preRelu, Hffn, R2, n3, logits };
  }

  /**
   * Executes one full AdamW training step over a mini-batch of sequences.
   */
  trainStep(batchSize = 6): TrainingStepMetrics {
    const D = this.config.dModel;
    const F = this.config.dFfn;
    const V = this.vocab.length;
    const B = this.config.blockSize;
    const invSqrtD = 1 / Math.sqrt(D);

    // Zero gradients
    for (const p of this.allParams) {
      p.grad.fill(0);
    }

    const maxStart = Math.max(1, this.corpusIds.length - B - 1);
    const seqLen = Math.min(B, Math.max(2, this.corpusIds.length - 1));
    let totalLoss = 0;
    let totalTokens = 0;

    for (let b = 0; b < batchSize; b++) {
      const start = Math.floor(this.rng() * maxStart);
      const inputIds: number[] = [];
      const targetIds: number[] = [];
      for (let t = 0; t < seqLen; t++) {
        inputIds.push(this.corpusIds[(start + t) % this.corpusIds.length]);
        targetIds.push(this.corpusIds[(start + t + 1) % this.corpusIds.length]);
      }

      const T = inputIds.length;
      const cache = this.forwardSequence(inputIds);

      // Cross-entropy loss & dLogits
      const dLogits = new Float32Array(T * V);
      const invScale = 1 / (batchSize * T);

      for (let t = 0; t < T; t++) {
        const off = t * V;
        let maxL = -Infinity;
        for (let v = 0; v < V; v++) {
          if (cache.logits[off + v] > maxL) maxL = cache.logits[off + v];
        }
        let sumExp = 0;
        for (let v = 0; v < V; v++) {
          const e = Math.exp(cache.logits[off + v] - maxL);
          dLogits[off + v] = e;
          sumExp += e;
        }
        const target = targetIds[t];
        const targetProb = Math.max(1e-12, dLogits[off + target] / sumExp);
        totalLoss += -Math.log(targetProb);
        totalTokens += 1;

        for (let v = 0; v < V; v++) {
          const prob = dLogits[off + v] / sumExp;
          dLogits[off + v] = (prob - (v === target ? 1 : 0)) * invScale;
        }
      }

      // Backward LM Head
      const dN3 = new Float32Array(T * D);
      for (let t = 0; t < T; t++) {
        const dOff = t * D;
        const vOff = t * V;
        for (let v = 0; v < V; v++) {
          const dl = dLogits[vOff + v];
          this.blm.grad[v] += dl;
          for (let i = 0; i < D; i++) {
            this.wlm.grad[i * V + v] += cache.n3.out[dOff + i] * dl;
            dN3[dOff + i] += dl * this.wlm.data[i * V + v];
          }
        }
      }

      // Backward RMSNorm 3 -> dR2
      const dR2 = rmsNormBackward(
        dN3,
        cache.n3.xHat,
        cache.n3.invRms,
        this.g3.data,
        this.g3.grad,
        T,
        D
      );

      // Backward FFN W2, b2 -> dHffn, and residual into dR1
      const dR1 = new Float32Array(dR2); // Residual branch
      const dHffn = new Float32Array(T * F);
      for (let t = 0; t < T; t++) {
        const fOff = t * F;
        const dOff = t * D;
        for (let j = 0; j < D; j++) {
          const dr = dR2[dOff + j];
          this.b2.grad[j] += dr;
          for (let i = 0; i < F; i++) {
            this.w2.grad[i * D + j] += cache.Hffn[fOff + i] * dr;
            dHffn[fOff + i] += dr * this.w2.data[i * D + j];
          }
        }
      }

      // Backward ReLU + W1, b1 -> dN2
      const dN2 = new Float32Array(T * D);
      for (let t = 0; t < T; t++) {
        const dOff = t * D;
        const fOff = t * F;
        for (let j = 0; j < F; j++) {
          const df = cache.preRelu[fOff + j] > 0 ? dHffn[fOff + j] : 0;
          if (df === 0) continue;
          this.b1.grad[j] += df;
          for (let i = 0; i < D; i++) {
            this.w1.grad[i * F + j] += cache.n2.out[dOff + i] * df;
            dN2[dOff + i] += df * this.w1.data[i * F + j];
          }
        }
      }

      // Backward RMSNorm 2 -> add into dR1
      const dR1FromFfn = rmsNormBackward(
        dN2,
        cache.n2.xHat,
        cache.n2.invRms,
        this.g2.data,
        this.g2.grad,
        T,
        D
      );
      for (let i = 0; i < dR1.length; i++) {
        dR1[i] += dR1FromFfn[i];
      }

      // Backward Output projection Wo -> dHattn, and residual into dX
      const dX = new Float32Array(dR1);
      const dHattn = new Float32Array(T * D);
      for (let t = 0; t < T; t++) {
        const off = t * D;
        for (let j = 0; j < D; j++) {
          const dr = dR1[off + j];
          for (let i = 0; i < D; i++) {
            this.wo.grad[i * D + j] += cache.Hattn[off + i] * dr;
            dHattn[off + i] += dr * this.wo.data[i * D + j];
          }
        }
      }

      // Backward Hattn = A @ Val -> dA, dVal
      const dA = new Float32Array(T * T);
      const dVal = new Float32Array(T * D);
      for (let t = 0; t < T; t++) {
        for (let s = 0; s <= t; s++) {
          let dot = 0;
          const w = cache.A[t * T + s];
          for (let d = 0; d < D; d++) {
            dot += dHattn[t * D + d] * cache.Val[s * D + d];
            dVal[s * D + d] += w * dHattn[t * D + d];
          }
          dA[t * T + s] = dot;
        }
      }

      // Backward Causal Softmax -> dScores
      const dQ = new Float32Array(T * D);
      const dK = new Float32Array(T * D);
      for (let t = 0; t < T; t++) {
        let dot = 0;
        for (let s = 0; s <= t; s++) {
          dot += cache.A[t * T + s] * dA[t * T + s];
        }
        for (let s = 0; s <= t; s++) {
          const dScore = cache.A[t * T + s] * (dA[t * T + s] - dot) * invSqrtD;
          for (let d = 0; d < D; d++) {
            dQ[t * D + d] += dScore * cache.K[s * D + d];
            dK[s * D + d] += dScore * cache.Q[t * D + d];
          }
        }
      }

      // Backward Q, K, Val projections -> dN1
      const dN1 = new Float32Array(T * D);
      for (let t = 0; t < T; t++) {
        const off = t * D;
        for (let j = 0; j < D; j++) {
          const gq = dQ[off + j];
          const gk = dK[off + j];
          const gv = dVal[off + j];
          for (let i = 0; i < D; i++) {
            const xval = cache.n1.out[off + i];
            const wIdx = i * D + j;
            this.wq.grad[wIdx] += xval * gq;
            this.wk.grad[wIdx] += xval * gk;
            this.wv.grad[wIdx] += xval * gv;
            dN1[off + i] +=
              gq * this.wq.data[wIdx] +
              gk * this.wk.data[wIdx] +
              gv * this.wv.data[wIdx];
          }
        }
      }

      // Backward RMSNorm 1 -> add into dX
      const dXFromAttn = rmsNormBackward(
        dN1,
        cache.n1.xHat,
        cache.n1.invRms,
        this.g1.data,
        this.g1.grad,
        T,
        D
      );
      for (let i = 0; i < dX.length; i++) {
        dX[i] += dXFromAttn[i];
      }

      // Backward Embeddings
      for (let t = 0; t < T; t++) {
        const id = inputIds[t];
        const tokOff = id * D;
        const posOff = t * D;
        for (let d = 0; d < D; d++) {
          const g = dX[posOff + d];
          this.wte.grad[tokOff + d] += g;
          this.wpe.grad[posOff + d] += g;
        }
      }
    }

    // Global gradient norm clipping (maxNorm = 1.0)
    let gradSqNorm = 0;
    for (const p of this.allParams) {
      for (let i = 0; i < p.grad.length; i++) {
        gradSqNorm += p.grad[i] * p.grad[i];
      }
    }
    const gradNorm = Math.sqrt(gradSqNorm);
    const clipCoef = gradNorm > 1.0 ? 1.0 / (gradNorm + 1e-6) : 1.0;

    // AdamW update
    this.stepCount += 1;
    const beta1 = 0.9;
    const beta2 = 0.99;
    const eps = 1e-8;
    const lr = this.config.learningRate;
    const wd = this.config.weightDecay;
    const biasCorr1 = 1 - Math.pow(beta1, this.stepCount);
    const biasCorr2 = 1 - Math.pow(beta2, this.stepCount);

    for (const p of this.allParams) {
      for (let i = 0; i < p.data.length; i++) {
        const g = p.grad[i] * clipCoef;
        p.m[i] = beta1 * p.m[i] + (1 - beta1) * g;
        p.v[i] = beta2 * p.v[i] + (1 - beta2) * g * g;
        const mHat = p.m[i] / biasCorr1;
        const vHat = p.v[i] / biasCorr2;
        if (p.decay) {
          p.data[i] -= lr * wd * p.data[i];
        }
        p.data[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
      }
    }

    const avgLoss = totalTokens > 0 ? totalLoss / totalTokens : 0;
    return {
      step: this.stepCount,
      loss: Number(avgLoss.toFixed(4)),
      perplexity: Number(Math.exp(Math.min(10, avgLoss)).toFixed(2)),
      sampleOutput: this.generate('客户问报价：', 18, 0.7),
    };
  }

  /**
   * Autoregressive text generation from the live weights.
   */
  generate(prompt: string, maxNewTokens = 24, temperature = 0.75): string {
    const V = this.vocab.length;
    const B = this.config.blockSize;
    const safeTemp = Math.max(0.1, temperature);

    const ids: number[] = [];
    for (const ch of Array.from(prompt)) {
      const id = this.charToId.get(ch);
      if (id !== undefined) ids.push(id);
    }
    if (ids.length === 0) ids.push(0);

    const generated: string[] = [];
    for (let step = 0; step < maxNewTokens; step++) {
      const ctx = ids.slice(-B);
      const { logits } = this.forwardSequence(ctx);
      const lastOff = (ctx.length - 1) * V;

      let maxL = -Infinity;
      for (let v = 0; v < V; v++) {
        const scaled = logits[lastOff + v] / safeTemp;
        if (scaled > maxL) maxL = scaled;
      }
      const probs = new Float32Array(V);
      let sum = 0;
      for (let v = 0; v < V; v++) {
        const e = Math.exp(logits[lastOff + v] / safeTemp - maxL);
        probs[v] = e;
        sum += e;
      }
      let r = this.rng() * sum;
      let chosen = 0;
      for (let v = 0; v < V; v++) {
        r -= probs[v];
        if (r <= 0) {
          chosen = v;
          break;
        }
      }
      ids.push(chosen);
      const ch = this.vocab[chosen];
      generated.push(ch);
      if (ch === '\n' && step >= 6) break;
    }

    return prompt + generated.join('');
  }

  /**
   * Extracts exact causal attention matrix for visual beam rendering.
   */
  inspectAttention(text: string): AttentionSnapshot {
    const B = this.config.blockSize;
    const rawChars = Array.from(text).slice(0, B);
    const ids = rawChars.map((c) => this.charToId.get(c) ?? 0);
    if (ids.length === 0) {
      return { tokens: [], weights: [] };
    }
    const { A } = this.forwardSequence(ids);
    const T = ids.length;
    const weights: number[][] = [];
    for (let t = 0; t < T; t++) {
      const row: number[] = [];
      for (let s = 0; s < T; s++) {
        row.push(s <= t ? Number(A[t * T + s].toFixed(4)) : 0);
      }
      weights.push(row);
    }
    return { tokens: rawChars, weights };
  }
}
