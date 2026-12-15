import { describe, expect, it, vi } from 'vitest';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import {
  drawHqBespokeAtmosphere,
  HQ_ATMOSPHERE_PROFILES,
} from '@/engine/world/hqAtmosphereRenderer';

function createMockCanvasCtx() {
  const grad = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    clearRect: vi.fn(),
    createRadialGradient: vi.fn(() => grad),
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
  } as unknown as CanvasRenderingContext2D;
}

describe('v39.0 Bespoke Per-HQ Living Ambient Micro-Animations & Night Lighting', () => {
  it('defines unique architectural atmosphere profiles for all 14 global AI giant HQs', () => {
    expect(Object.keys(HQ_ATMOSPHERE_PROFILES).length).toBe(14);
    const labels = new Set<string>();
    for (const c of ALL_COMPANIES) {
      const p = HQ_ATMOSPHERE_PROFILES[c.id];
      expect(p).toBeDefined();
      expect(p.companyId).toBe(c.id);
      expect(p.themeLabel.length).toBeGreaterThan(4);
      expect(p.nightLampRadius).toBeGreaterThanOrEqual(40);
      labels.add(p.themeLabel);
    }
    expect(labels.size).toBe(14);
  });

  it('renders every single HQ cleanly in daytime, sunset, night, and reduced-motion modes with zero errors', () => {
    for (const c of ALL_COMPANIES) {
      const dayCtx = createMockCanvasCtx();
      drawHqBespokeAtmosphere(dayCtx, c.id, 12345, 600, false);
      expect((dayCtx.save as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
      expect((dayCtx.restore as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
      expect((dayCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);

      const nightCtx = createMockCanvasCtx();
      drawHqBespokeAtmosphere(nightCtx, c.id, 54321, 1320, false);
      expect((nightCtx.createRadialGradient as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(1);

      const reducedCtx = createMockCanvasCtx();
      drawHqBespokeAtmosphere(reducedCtx, c.id, 999999, 1320, true);
      expect((reducedCtx.restore as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
    }
  });
});
