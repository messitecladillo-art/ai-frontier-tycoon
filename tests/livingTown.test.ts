import { describe, expect, it, vi } from 'vitest';
import {
  drawLivingTownBackgroundLife,
  drawLivingTownForegroundLife,
  drawSceneEntranceBanner,
} from '@/engine/world/livingTownRenderer';
import type { WorldSceneId } from '@/engine/game/types';

function createMockCtx() {
  const grad = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((t: string) => ({ width: t.length * 8 })),
    createRadialGradient: vi.fn(() => grad),
    createLinearGradient: vi.fn(() => grad),
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
}

describe('v42.0 Living Town Pedestrians, Autonomous Bots, Harbor Life & Scene Banners', () => {
  it('renders living background & foreground town life cleanly across all 5 town scenes (day, night & reducedMotion)', () => {
    const scenes: WorldSceneId[] = [
      'street_west',
      'street_east',
      'street_frontier',
      'starlight_cafe',
      'festival_plaza',
    ];
    for (const s of scenes) {
      const dayCtx = createMockCtx();
      drawLivingTownBackgroundLife(dayCtx, s, 40, 12345, 620, false);
      drawLivingTownForegroundLife(dayCtx, s, 40, 12345, 620, false, {});
      expect((dayCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);

      const nightCtx = createMockCtx();
      drawLivingTownBackgroundLife(nightCtx, s, 0, 12345, 1320, false);
      drawLivingTownForegroundLife(nightCtx, s, 0, 12345, 1320, false, {});
      expect((nightCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);

      const reducedCtx = createMockCtx();
      drawLivingTownBackgroundLife(reducedCtx, s, 0, 999999, 1320, true);
      drawLivingTownForegroundLife(reducedCtx, s, 0, 999999, 1320, true, {});
    }
  });

  it('draws cinematic scene entrance banner within 2.4s window and becomes no-op after expiry', () => {
    const activeCtx = createMockCtx();
    drawSceneEntranceBanner(activeCtx, '西区 · 硅谷算力大道', 'NVIDIA · OpenAI', '#38bdf8', 500, false);
    expect((activeCtx.fillText as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2);

    const expiredCtx = createMockCtx();
    drawSceneEntranceBanner(expiredCtx, '西区 · 硅谷算力大道', 'NVIDIA · OpenAI', '#38bdf8', 3000, false);
    expect((expiredCtx.fillText as ReturnType<typeof vi.fn>).mock.calls.length).toBe(0);
  });
});
