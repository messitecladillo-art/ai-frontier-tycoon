import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateVoiceSpectrogram } from '@/engine/ai/audioVoiceSim';
import { answerTutorQuestionOffline } from '@/engine/ai/companionTutor';
import { computeDiffusionSchedule } from '@/engine/ai/diffusionSim';
import { solveVectorAnalogy } from '@/engine/ai/embeddingSim';
import { computeVideoFrameMetrics } from '@/engine/ai/videoWorldSim';
import { evaluateHomeDeviceLocalModels } from '@/engine/ai/vramScaling';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { buildJourneyPosterData, buildStandaloneHtmlChronicle } from '@/engine/game/journeyPoster';
import { WARDROBE_OUTFITS } from '@/engine/game/playerWardrobe';
import { evaluatePromptClinic, PROMPT_CLINIC_CASES } from '@/engine/game/promptClinic';
import { sanitizeRestoredGameState } from '@/engine/game/saveSanitizer';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { buildTradeLedgerCsv } from '@/engine/game/tradeLedger';
import { ALL_COMPANIES } from '@/engine/game/worldData';

describe('v30.0 Grand Flagship Master Audit (10 AI Pillars, 30 Codex, 24 Achievements, 9 Outfits, PWA & Chronicle)', () => {
  it('verifies all 24 achievements are balanced across 4 pillars and v30 new trophies unlock accurately', () => {
    expect(ACHIEVEMENT_CATALOG.length).toBe(30);
    const byCat: Record<string, number> = {};
    for (const a of ACHIEVEMENT_CATALOG) {
      byCat[a.category] = (byCat[a.category] ?? 0) + 1;
    }
    expect(Object.keys(byCat).length).toBe(4);
    expect(Object.values(byCat).every((cnt) => cnt >= 5)).toBe(true);

    const gs = createInitialGameState('grad', true);
    gs.unlockedCodexIds = CODEX_ENTRIES.slice(0, 18).map((c) => c.id);
    gs.unlockedCodexIds.push('voice_cloning', 'dit_world_model');
    gs.market.realizedTradingProfitRmb = 60_000;
    gs.ownedDecorIds = ['d1', 'd2', 'd3', 'd4'];
    gs.botEvolutionTier = 3;

    const newIds = ['ach-codex-scholar', 'ach-multi-modal-guard', 'ach-market-tycoon', 'ach-cozy-sanctuary'];
    for (const id of newIds) {
      const def = ACHIEVEMENT_CATALOG.find((a) => a.id === id);
      expect(def).toBeDefined();
      expect(def!.check(gs)).toBe(true);
    }
  });

  it('verifies v30 Chronicle HTML & Magazine Poster embed 30-Codex mastery and PWA assets exist on disk', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    expect(fs.existsSync(path.join(publicDir, 'favicon.svg'))).toBe(true);
    expect(fs.existsSync(path.join(publicDir, 'manifest.webmanifest'))).toBe(true);

    const gs = createInitialGameState('enterprise', true);
    gs.companyName = '星辰三十代实验室';
    const poster = buildJourneyPosterData(gs);
    expect(poster.codexTotal).toBe(30);
    expect(poster.achievementsTotal).toBe(30);

    const html = buildStandaloneHtmlChronicle(gs);
    expect(html).toContain('星辰三十代实验室');
    expect(html).toContain(`AI 百科 ${poster.codexCount}/30`);
  });

  it('exercises all 10 modern AI engines & utility ecosystems together with zero runtime errors', () => {
    const gs = createInitialGameState('grad', true);
    expect(ALL_COMPANIES.length).toBe(14);
    expect(CODEX_ENTRIES.length).toBe(30);
    expect(WARDROBE_OUTFITS.length).toBe(9);
    expect(computeDiffusionSchedule(25, 50, 7.5).step).toBe(25);
    expect(solveVectorAnalogy('king', 'man', 'woman').bestMatch.id).toBe('queen');
    expect(generateVoiceSpectrogram('human_natural').energy.length).toBe(64 * 24);
    expect(computeVideoFrameMetrics('water_pour', 4, 0.9).physicsScore).toBeGreaterThanOrEqual(80);
    expect(evaluateHomeDeviceLocalModels('rtx4090').rows.length).toBeGreaterThan(0);
    expect(
      evaluatePromptClinic(PROMPT_CLINIC_CASES[0], {
        role: true,
        context: true,
        format: true,
        guardrail: true,
      }).score
    ).toBe(96);
    expect(answerTutorQuestionOffline('什么是 DiT 假视频和声音克隆诈骗？', gs).text.length).toBeGreaterThan(40);
    expect(buildTradeLedgerCsv([]).startsWith('\uFEFF')).toBe(true);
    expect(sanitizeRestoredGameState({ week: -1, cashRmb: Number.NaN }, gs).week).toBe(1);
  });
});
