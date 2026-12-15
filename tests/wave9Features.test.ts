import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { buildPolaroidMeta } from '@/engine/world/polaroidSnapshot';
import { useGameStore } from '@/store/gameStore';

describe('Wave 9 (v11.0) Features: Polaroid Postcard, Classroom Tour Sandbox & GPU Cooling Reward', () => {
  it('builds rich localized Polaroid postcard metadata with season, clock, and bot name', () => {
    const gs = createInitialGameState('grad', true);
    gs.companyName = '星光学院';
    gs.botCustomName = '糯米 Bot';
    gs.currentScene = 'street_east';
    gs.week = 10; // Winter

    const meta = buildPolaroidMeta(gs);
    expect(meta.locationTitle).toContain('东区');
    expect(meta.stampText).toContain('W10');
    expect(meta.stampText).toContain('奇点瑞雪');
    expect(meta.captionLine).toContain('星光学院');
    expect(meta.captionLine).toContain('糯米 Bot');
    expect(meta.filename).toBe('ai-frontier-postcard-w10-street_east.png');
  });

  it('starts Zero-Pressure Classroom/Sandbox Tour Mode with generous budget, RTX 4090, and zero weekly burn', () => {
    const store = useGameStore.getState();
    store.startRoute('grad', '复旦AI科普班', true);
    const next = useGameStore.getState();

    expect(next.started).toBe(true);
    expect(next.companyName).toBe('复旦AI科普班');
    expect(next.cashRmb).toBe(500000);
    expect(next.computeCredits).toBe(2500);
    expect(next.fixedWeeklyOpsRmb).toBe(0);
    expect(next.endlessMode).toBe(true);
    expect(next.stack.ownedGpuIds).toContain('rtx-4090');
    expect(next.activeCutsceneId).toBeNull();
  });

  it('awards GPU cooling mini-game bonus once per week without duplicate farming', () => {
    const store = useGameStore.getState();
    store.startRoute('grad', '机房测试', false);
    const beforeCash = useGameStore.getState().cashRmb;
    const beforeCredits = useGameStore.getState().computeCredits;

    const first = useGameStore.getState().claimGpuCoolingReward(420);
    expect(first.ok).toBe(true);
    expect(useGameStore.getState().cashRmb).toBe(beforeCash + 1200);
    expect(useGameStore.getState().computeCredits).toBe(beforeCredits + 90);

    const second = useGameStore.getState().claimGpuCoolingReward(500);
    expect(second.ok).toBe(false);
    expect(useGameStore.getState().cashRmb).toBe(beforeCash + 1200);
  });
});
