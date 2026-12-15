import { describe, expect, it } from 'vitest';
import {
  computeDiffusionSchedule,
  DIFFUSION_PRESET_ARTS,
} from '@/engine/ai/diffusionSim';

describe('Wave 14 (v16.0) Features: DDPM Cosine Diffusion Denoising Microscope', () => {
  it('monotonically increases signal weight and decreases noise weight from Step 0 to Step 50', () => {
    expect(DIFFUSION_PRESET_ARTS.length).toBe(4);
    const s0 = computeDiffusionSchedule(0, 50, 7.5);
    const s25 = computeDiffusionSchedule(25, 50, 7.5);
    const s50 = computeDiffusionSchedule(50, 50, 7.5);

    expect(s0.signalWeight).toBe(0);
    expect(s0.noiseWeight).toBe(1);
    expect(s25.signalWeight).toBeGreaterThan(0.5);
    expect(s25.noiseWeight).toBeGreaterThan(0.5);
    expect(s50.signalWeight).toBe(1);
    expect(s50.noiseWeight).toBe(0);
  });

  it('diagnoses low CFG washout, sweet-spot CFG, and extreme CFG oversaturation accurately', () => {
    const low = computeDiffusionSchedule(50, 50, 2.0);
    const sweet = computeDiffusionSchedule(50, 50, 7.5);
    const high = computeDiffusionSchedule(50, 50, 15.0);

    expect(low.cfgDiagnosis).toContain('过低');
    expect(sweet.cfgDiagnosis).toContain('黄金区间');
    expect(high.cfgDiagnosis).toContain('过高');
  });
});
