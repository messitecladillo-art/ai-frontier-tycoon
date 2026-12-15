import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeDiffusionSchedule } from '@/engine/ai/diffusionSim';
import { solveVectorAnalogy } from '@/engine/ai/embeddingSim';
import { evaluateHomeDeviceLocalModels } from '@/engine/ai/vramScaling';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { AI_HISTORY_EXHIBITS } from '@/engine/game/aiHistoryMuseum';
import { AI_LITERACY_QUIZ } from '@/engine/game/aiLiteracyQuiz';
import { AI_TERM_PUZZLES } from '@/engine/game/aiTermChallenge';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { HEART5_BONDS } from '@/engine/game/bondsAndDecor';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { GIANT_MODEL_PROFILES } from '@/engine/game/modelRadar';
import { computePerfectionReport } from '@/engine/game/perfectionTracker';
import { FOUNDER_STORIES } from '@/engine/game/storyData';
import { AI_SECTOR_ETFS, createInitialVirtualMarket } from '@/engine/game/virtualMarket';
import { ALL_COMPANIES, COMPANY_SCENES } from '@/engine/game/worldData';
import { ALL_SCENE_ART_IDS } from '@/engine/world/rpgSceneRenderer';

describe('v20.0 Master Ecosystem Integrity Audit (All 8 AI Pillars, 14 Giants, Assets & Systems)', () => {
  it('verifies all 10 studio pixel scene PNGs, 17 sprite sheets, and Fusion Pixel ZH font exist on disk', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    expect(fs.existsSync(path.join(publicDir, 'fonts', 'fusion-pixel-12px-zh.woff2'))).toBe(true);
    for (const sceneId of ALL_SCENE_ART_IDS) {
      expect(fs.existsSync(path.join(publicDir, 'scenes', `${sceneId}.png`))).toBe(true);
    }
    const spriteFiles = fs
      .readdirSync(path.join(publicDir, 'sprites'))
      .filter((f) => f.endsWith('_walk_side2.png'));
    expect(spriteFiles.length).toBeGreaterThanOrEqual(17);
  });

  it('guarantees 100% cross-module parity across all 14 global AI companies', () => {
    const market = createInitialVirtualMarket();
    expect(ALL_COMPANIES.length).toBe(14);
    for (const c of ALL_COMPANIES) {
      expect(COMPANY_SCENES[c.id]).toBeDefined();
      expect(FOUNDER_STORIES[c.id]).toBeDefined();
      expect(HEART5_BONDS[c.id]).toBeDefined();
      expect(GIANT_MODEL_PROFILES[c.id]).toBeDefined();
      expect(market.companies[c.id]).toBeDefined();
    }
  });

  it('verifies all 8 mass-market AI literacy pillars & endgame ecosystems are wired and healthy', () => {
    expect(AI_LITERACY_QUIZ.length).toBe(20);
    expect(AI_HISTORY_EXHIBITS.length).toBe(12);
    expect(AI_TERM_PUZZLES.length).toBe(12);
    expect(ARENA_BATTLE_CASES.length).toBe(8);
    expect(ACHIEVEMENT_CATALOG.length).toBe(28);
    expect(AI_SECTOR_ETFS.length).toBe(4);

    // Real compute sanity across Embedding, Diffusion, Local Ollama Hardware, and Perfection
    expect(solveVectorAnalogy('king', 'man', 'woman').bestMatch.id).toBe('queen');
    expect(computeDiffusionSchedule(50, 50, 7.5).signalWeight).toBe(1);
    expect(evaluateHomeDeviceLocalModels('rtx4090').rows[0].status).toBe('畅快丝滑');
    expect(computePerfectionReport(createInitialGameState('grad', true)).rows.length).toBe(8);
  });
});
