import { describe, expect, it } from 'vitest';
import {
  computeVideoFrameMetrics,
  VIDEO_FAKE_DRILLS,
  VIDEO_SCENE_SPECS,
} from '@/engine/ai/videoWorldSim';

describe('Wave 24 (v26.0): 10th Modern AI Pillar — DiT Video & World Model Lab', () => {
  it('computes realistic temporal consistency physics scores and finger-count stability', () => {
    expect(VIDEO_SCENE_SPECS.length).toBe(3);

    // High consistency (0.95) locks fingers to 5 across all 8 frames and scores >= 85 physics
    for (let f = 0; f < 8; f++) {
      const stable = computeVideoFrameMetrics('hand_coffee', f, 0.95);
      expect(stable.fingerCount).toBe(5);
      expect(stable.physicsScore).toBeGreaterThanOrEqual(85);
      expect(stable.artifactRiskPct).toBeLessThanOrEqual(15);
      expect(stable.spacetimePatchesCount).toBeGreaterThan(800);
    }

    // Low consistency (0.2) produces high artifact risk and finger morphing on at least one frame
    const lowFrames = Array.from({ length: 8 }, (_, f) =>
      computeVideoFrameMetrics('hand_coffee', f, 0.2)
    );
    expect(lowFrames.some((m) => m.fingerCount !== 5)).toBe(true);
    expect(lowFrames.every((m) => m.artifactRiskPct >= 45)).toBe(true);
  });

  it('provides 3 valid 5-second AI fake video detection drills', () => {
    expect(VIDEO_FAKE_DRILLS.length).toBe(3);
    for (const d of VIDEO_FAKE_DRILLS) {
      expect(d.options.length).toBe(3);
      expect(d.correctIdx).toBeGreaterThanOrEqual(0);
      expect(d.correctIdx).toBeLessThan(d.options.length);
      expect(d.explanation.length).toBeGreaterThan(20);
    }
  });
});
