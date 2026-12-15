export interface DiffusionStepMetrics {
  step: number;
  totalSteps: number;
  progressPct: number;
  signalWeight: number; // sqrt(alpha_bar_t) in [0..1]
  noiseWeight: number; // sqrt(1 - alpha_bar_t) in [0..1]
  cfgScale: number;
  cfgDiagnosis: string;
  stageLabel: string;
}

export interface DiffusionPresetArt {
  id: string;
  label: string;
  prompt: string;
  sceneSrc: string;
}

export const DIFFUSION_PRESET_ARTS: DiffusionPresetArt[] = [
  {
    id: 'plaza',
    label: '⛲ 喷泉广场盛典',
    prompt: '16-bit pixel art town fountain festival, sakura petals, warm lanterns, cozy RPG',
    sceneSrc: '/scenes/plaza_festival.png',
  },
  {
    id: 'home3',
    label: '🌅 落日液冷总部',
    prompt: 'golden sunset skyline window, high-tech server rack, cozy studio rug, pixel art',
    sceneSrc: '/scenes/home_lv3.png',
  },
  {
    id: 'cafe',
    label: '☕ 星光 AI 咖啡馆',
    prompt: 'warm candlelit midnight coffee shop, espresso bar, wooden booths, 16-bit pixel art',
    sceneSrc: '/scenes/interior_cafe.png',
  },
  {
    id: 'compute',
    label: '🟢 绿厂超算殿堂',
    prompt: 'emerald neon GPU supercomputer cluster hall, glowing racks, sci-fi pixel art',
    sceneSrc: '/scenes/interior_compute.png',
  },
];

/**
 * Computes cosine-schedule DDPM reverse denoising weights at step s in [0..totalSteps].
 * Step 0 = pure Gaussian noise (alpha_bar = 0); Step totalSteps = clean target image (alpha_bar = 1).
 */
export function computeDiffusionSchedule(
  step: number,
  totalSteps = 50,
  cfgScale = 7.5
): DiffusionStepMetrics {
  const safeTotal = Math.max(1, totalSteps);
  const clampedStep = Math.max(0, Math.min(safeTotal, step));
  const frac = clampedStep / safeTotal; // 0 (pure noise) -> 1 (clean)
  // Cosine noise schedule: smooth emergence of low-frequency layout first, crisp details last
  const alphaBar = Math.pow(Math.sin((frac * Math.PI) / 2), 2);
  const signalWeight = Number(Math.sqrt(alphaBar).toFixed(3));
  const noiseWeight = Number(Math.sqrt(Math.max(0, 1 - alphaBar)).toFixed(3));

  let stageLabel = 'Step 0 · 纯高斯雪花噪点（潜空间起点）';
  if (frac > 0 && frac < 0.28) {
    stageLabel = '早期去噪 · 决定整体构图与冷暖色调大块';
  } else if (frac >= 0.28 && frac < 0.72) {
    stageLabel = '中期去噪 · 建筑轮廓、门窗与主体结构涌现';
  } else if (frac >= 0.72 && frac < 1) {
    stageLabel = '精细雕琢 · 高频纹理、灯光反光与锐利像素边缘';
  } else if (frac >= 1) {
    stageLabel = '去噪完成 · 高清成图输出（并非从图库拼接！）';
  }

  let cfgDiagnosis = '✅ 黄金区间 (CFG 6~9)：既精准听懂你的提示词，又保持画面自然柔和！';
  if (cfgScale < 3.5) {
    cfgDiagnosis = '🌫️ CFG 过低 (<3.5)：模型太放飞自由，容易忽略提示词细节、画面偏灰发虚。';
  } else if (cfgScale > 11.5) {
    cfgDiagnosis = '🔥 CFG 过高 (>11.5)：过度强迫对齐提示词，出现经典的“高对比过饱和烧焦伪影”！';
  }

  return {
    step: clampedStep,
    totalSteps: safeTotal,
    progressPct: Math.round(frac * 100),
    signalWeight,
    noiseWeight,
    cfgScale,
    cfgDiagnosis,
    stageLabel,
  };
}

/**
 * Deterministic fast hash for repeatable spatial Gaussian-like noise per pixel so dragging the
 * slider forward and backward smoothly denoises the SAME noise field (authentic reverse SDE/ODE feel!).
 */
function deterministicNoise(idx: number, seed: number): number {
  let x = (idx * 374761393 + seed * 668265263) | 0;
  x = (x ^ (x >> 13)) * 1274126177;
  const u1 = ((x ^ (x >> 16)) >>> 0) / 4294967295;
  const u2 = ((((x * 1664525 + 1013904223) | 0) >>> 0) / 4294967295);
  // Sum of two uniforms centered at 0 approximating bell curve in [-1, 1]
  return u1 + u2 - 1.0;
}

export function renderDiffusionStepToCanvas(
  ctx: CanvasRenderingContext2D,
  cleanImageData: ImageData,
  metrics: DiffusionStepMetrics,
  seed = 42
): void {
  const { width, height, data } = cleanImageData;
  const out = ctx.createImageData(width, height);
  const dst = out.data;

  const sW = metrics.signalWeight;
  const nW = metrics.noiseWeight;
  // CFG contrast/saturation effect: low CFG washes out toward mid-gray; extreme CFG fries contrast
  const cfgContrast =
    metrics.cfgScale < 4
      ? 0.55 + (metrics.cfgScale / 4) * 0.45
      : metrics.cfgScale > 10.5
      ? 1 + (metrics.cfgScale - 10.5) * 0.16
      : 1.0;

  for (let i = 0; i < data.length; i += 4) {
    const pxIdx = i >> 2;
    const nr = deterministicNoise(pxIdx * 3, seed) * 145 + 128;
    const ng = deterministicNoise(pxIdx * 3 + 1, seed) * 145 + 128;
    const nb = deterministicNoise(pxIdx * 3 + 2, seed) * 145 + 128;

    let r = data[i] * sW + nr * nW;
    let g = data[i + 1] * sW + ng * nW;
    let b = data[i + 2] * sW + nb * nW;

    // Apply CFG contrast curve around midpoint 128
    r = (r - 128) * cfgContrast + 128;
    g = (g - 128) * cfgContrast + 128;
    b = (b - 128) * cfgContrast + 128;

    dst[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    dst[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    dst[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    dst[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}
