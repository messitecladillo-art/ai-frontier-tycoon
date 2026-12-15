import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { TASK_ROUTER_SCENARIOS } from '@/engine/game/aiTaskRouterGame';
import { PLAYGROUND_PRESETS } from '@/engine/game/ownModelPlayground';
import { CURATED_BENCHMARK_RIVALS } from '@/engine/game/snapshotShare';
import { AI_JARGON_DECODER } from '@/engine/game/weeklyTelemetry';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { HQ_ATMOSPHERE_PROFILES } from '@/engine/world/hqAtmosphereRenderer';

describe('v50.0 Golden Master Complete Parity & Asset Gate', () => {
  it('verifies 100% parity across all 14 AI giants: PNG + WebP HQ interiors, exhibits, and living atmosphere profiles', () => {
    const scenesDir = path.resolve(process.cwd(), 'public', 'scenes');
    expect(ALL_COMPANIES.length).toBe(14);
    for (const c of ALL_COMPANIES) {
      expect(fs.existsSync(path.join(scenesDir, `hq_${c.id}.png`))).toBe(true);
      expect(fs.existsSync(path.join(scenesDir, `hq_${c.id}.webp`))).toBe(true);
      expect(HQ_EXHIBITS[c.id]).toBeDefined();
      expect(HQ_ATMOSPHERE_PROFILES[c.id]).toBeDefined();
    }
  });

  it('verifies v50 flagship content pillars and PWA service worker cache version are aligned', () => {
    expect(ACHIEVEMENT_CATALOG.length).toBe(30);
    expect(TASK_ROUTER_SCENARIOS.length).toBe(8);
    expect(PLAYGROUND_PRESETS.length).toBe(6);
    expect(AI_JARGON_DECODER.length).toBe(12);
    expect(CURATED_BENCHMARK_RIVALS.length).toBe(4);

    const swSrc = fs.readFileSync(path.resolve(process.cwd(), 'public', 'sw.js'), 'utf-8');
    expect(swSrc).toContain('ai-frontier-tycoon-cache-v50');
  });
});
