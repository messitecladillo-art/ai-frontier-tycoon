import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIFFUSION_PRESET_ARTS } from '@/engine/ai/diffusionSim';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { STUDIO_DECOR_CATALOG } from '@/engine/game/bondsAndDecor';
import { BULLETIN_COMMISSIONS } from '@/engine/game/bulletinEngine';
import { CONTACTS, DEFAULT_PROJECTS } from '@/engine/game/communications';
import { MORAL_DILEMMA_EVENTS } from '@/engine/game/dilemmaEvents';
import { CAFE_CROSSOVERS, TOWN_FESTIVALS } from '@/engine/game/npcSchedule';
import { WARDROBE_OUTFITS } from '@/engine/game/playerWardrobe';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { GIFT_CATALOG, MAILBOX_LETTERS } from '@/engine/game/stardewLife';
import { FOUNDER_STORIES, OFFICE_MEMENTOS, STORY_CUTSCENES } from '@/engine/game/storyData';
import { ALL_COMPANIES, COMPANY_SCENES } from '@/engine/game/worldData';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { ALL_SCENE_ART_IDS } from '@/engine/world/rpgSceneRenderer';
import type { CharacterSpriteId, LabId } from '@/engine/game/types';

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const ALL_SPRITE_IDS: CharacterSpriteId[] = [
  'founder',
  'agent_bot',
  'client_ceo',
  'npc_jensen',
  'npc_sam',
  'npc_dario',
  'npc_demis',
  'npc_zuck',
  'npc_deepseek',
  'npc_qwen',
  'npc_kimi',
  'npc_zhipu',
  'npc_doubao',
  'npc_elon',
  'npc_mistral',
  'npc_minimax',
  'npc_stepfun',
];

const VALID_LAB_IDS: Set<LabId> = new Set(['lab0', 'lab1', 'lab2', 'lab3', 'lab4', 'lab5']);

describe('Content Graph & Asset Integrity Auditor', () => {
  it('ensures every static scene, sprite, font, SVG, and PWA manifest asset exists on disk', () => {
    for (const artId of ALL_SCENE_ART_IDS) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, 'scenes', `${artId}.png`))).toBe(true);
    }
    for (const spriteId of ALL_SPRITE_IDS) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, 'sprites', `${spriteId}_walk_side2.png`))).toBe(true);
    }
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'scenes', 'moon_east.svg'))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'scenes', 'moon_west.svg'))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'fonts', 'fusion-pixel-12px-zh.woff2'))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'favicon.svg'))).toBe(true);
    expect(fs.existsSync(path.join(PUBLIC_DIR, 'manifest.webmanifest'))).toBe(true);

    for (const preset of DIFFUSION_PRESET_ARTS) {
      const rel = preset.sceneSrc.replace(/^\/+/, '');
      expect(fs.existsSync(path.join(PUBLIC_DIR, rel))).toBe(true);
    }
  });

  it('ensures index.html has zero China-blocking external CDN font stylesheets', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
    expect(html).toContain('./fonts/fusion-pixel-12px-zh.woff2');
  });

  it('verifies cross-references across all 14 companies, founders, labs, sprites, and stories', () => {
    const spriteSet = new Set(ALL_SPRITE_IDS);
    expect(ALL_COMPANIES.length).toBe(14);
    for (const c of ALL_COMPANIES) {
      expect(COMPANY_SCENES[c.id]).toBeDefined();
      expect(VALID_LAB_IDS.has(c.linkedLabId)).toBe(true);
      expect(spriteSet.has(c.npcSprite)).toBe(true);
      expect(FOUNDER_STORIES[c.id]).toBeDefined();
      expect(HQ_EXHIBITS[c.id]).toBeDefined();
    }
    const codexSet = new Set(CODEX_ENTRIES.map((e) => e.id));
    const hallTitles = new Set<string>();
    for (const ex of Object.values(HQ_EXHIBITS)) {
      expect(codexSet.has(ex.codexId), `missing codexId ${ex.codexId}`).toBe(true);
      hallTitles.add(ex.hallTitle);
    }
    expect(hallTitles.size).toBe(14);
  });

  it('verifies unique IDs and valid foreign keys across codex, achievements, wardrobe, comms, and world events', () => {
    const checkUnique = (items: Array<{ id: string }>, label: string) => {
      const ids = items.map((i) => i.id);
      expect(new Set(ids).size, `duplicate IDs in ${label}`).toBe(ids.length);
    };

    checkUnique(CODEX_ENTRIES, 'CODEX_ENTRIES');
    checkUnique(ACHIEVEMENT_CATALOG, 'ACHIEVEMENT_CATALOG');
    checkUnique(WARDROBE_OUTFITS, 'WARDROBE_OUTFITS');
    expect(Object.keys(OFFICE_MEMENTOS).length).toBe(14);
    checkUnique(MAILBOX_LETTERS, 'MAILBOX_LETTERS');
    checkUnique(GIFT_CATALOG, 'GIFT_CATALOG');
    checkUnique(CAFE_CROSSOVERS, 'CAFE_CROSSOVERS');
    checkUnique(BULLETIN_COMMISSIONS, 'BULLETIN_COMMISSIONS');
    checkUnique(STUDIO_DECOR_CATALOG, 'STUDIO_DECOR_CATALOG');
    checkUnique(ARENA_BATTLE_CASES, 'ARENA_BATTLE_CASES');
    checkUnique(MORAL_DILEMMA_EVENTS, 'MORAL_DILEMMA_EVENTS');
    checkUnique(CONTACTS, 'CONTACTS');
    checkUnique(DEFAULT_PROJECTS, 'DEFAULT_PROJECTS');

    const companySet = new Set(ALL_COMPANIES.map((c) => c.id));
    const spriteSet = new Set(ALL_SPRITE_IDS);

    for (const outfit of WARDROBE_OUTFITS) {
      expect(spriteSet.has(outfit.spriteId)).toBe(true);
    }
    for (const co of CAFE_CROSSOVERS) {
      expect(companySet.has(co.participants[0])).toBe(true);
      expect(companySet.has(co.participants[1])).toBe(true);
    }
    for (const fest of TOWN_FESTIVALS) {
      for (const host of fest.hostIds) {
        expect(companySet.has(host)).toBe(true);
      }
    }
    expect(Object.keys(STORY_CUTSCENES).length).toBeGreaterThanOrEqual(4);
  });
});
