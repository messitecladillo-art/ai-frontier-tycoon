import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { GIANT_MODEL_PROFILES } from '@/engine/game/modelRadar';
import { computePerfectionReport } from '@/engine/game/perfectionTracker';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { ALL_COMPANIES } from '@/engine/game/worldData';

describe('Wave 26 (v28.0 — 100+ Tests Milestone): 30/30 Codex Reachability, 14-Founder Mentors & Perfection Gate', () => {
  it('proves 100% of all 30 CODEX_ENTRIES are legitimately unlockable with zero orphan cards', () => {
    const init = createInitialGameState('grad', true);
    const reachable = new Set<string>(init.unlockedCodexIds);

    // 14 company app tasks
    for (const c of ALL_COMPANIES) {
      for (const cid of c.appTask.unlockCodexIds) {
        reachable.add(cid);
      }
    }

    // Lab 0..5 completion unlocks (mirrors gameStore.ts)
    const labUnlocks = [
      'temperature',
      'top_p',
      'context_window',
      'bpe',
      'attention',
      'rmsnorm_adamw',
      'dedup',
      'poisoning',
      'rag',
      'vram_kvcache',
      'quantization',
      'chinchilla',
      'local_ollama',
      'sft_rlhf',
      'reward_hacking',
      'grpo_ttc',
      'react_agent',
      'prompt_injection',
      'mcp_protocol',
    ];
    labUnlocks.forEach((id) => reachable.add(id));

    // Codex interactive tabs auto-unlocks (mirrors CodexDrawer.tsx)
    const codexTabUnlocks = [
      'deepseek_moe',
      'multimodal',
      'token',
      'unit_economics',
      'prompt_engineering',
      'diffusion_cfg',
      'embedding_cosine',
      'voice_cloning',
      'dit_world_model',
    ];
    codexTabUnlocks.forEach((id) => reachable.add(id));

    const missing = CODEX_ENTRIES.map((e) => e.id).filter((id) => !reachable.has(id));
    expect(missing).toEqual([]);
    expect(CODEX_ENTRIES.length).toBe(30);
  });

  it('guarantees all 14 AI founders have real-world mentor advice in GIANT_MODEL_PROFILES', () => {
    expect(ALL_COMPANIES.length).toBe(14);
    for (const c of ALL_COMPANIES) {
      const prof = GIANT_MODEL_PROFILES[c.id];
      expect(prof).toBeDefined();
      expect(prof.flagshipExample.length).toBeGreaterThan(2);
      expect(prof.bestForPlainCn.length).toBeGreaterThan(8);
      expect(prof.watchOutPlainCn.length).toBeGreaterThan(8);
    }
  });

  it('verifies Perfection Tracker climbs cleanly from fresh start to 100% Legend', () => {
    const fresh = createInitialGameState('grad', true);
    const startPerf = computePerfectionReport(fresh);
    expect(startPerf.rows.length).toBe(8);
    expect(startPerf.totalPct).toBeLessThan(20);

    // Construct fully mastered state across all 8 dimensions
    const maxed = createInitialGameState('grad', true);
    maxed.completedAppTaskIds = ALL_COMPANIES.map((c) => c.appTask.id);
    maxed.completedLabs = {
      lab0: true,
      lab1: true,
      lab2: true,
      lab3: true,
      lab4: true,
      lab5: true,
    };
    ALL_COMPANIES.forEach((c) => {
      maxed.friendship[c.id] = 5;
    });
    maxed.unlockedMementos = ALL_COMPANIES.map((c) => c.id);
    maxed.answeredQuizIds = Array.from({ length: 20 }, (_, i) => `q_${i}`);
    maxed.solvedArenaIds = Array.from({ length: 6 }, (_, i) => `a_${i}`);
    maxed.ownedDecorIds = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'];
    maxed.botEvolutionTier = 3;
    maxed.unlockedAchievementIds = Array.from({ length: 20 }, (_, i) => `ach_${i}`);

    const endPerf = computePerfectionReport(maxed);
    expect(endPerf.totalPct).toBe(100);
    expect(endPerf.rows.every((r) => r.pct === 100)).toBe(true);
  });

  it('keeps initial state strictly valid with 5 starter Codex concepts unlocked for zero-jargon onboarding', () => {
    const gs = createInitialGameState('grad', true);
    expect(gs.unlockedCodexIds).toContain('token');
    expect(gs.unlockedCodexIds).toContain('hallucination');
    expect(gs.unlockedCodexIds).toContain('prompt_engineering');
    expect(gs.unlockedCodexIds.length).toBe(5);
  });
});
