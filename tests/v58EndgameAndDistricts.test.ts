import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { pixelSfx, setBgmTrack } from '@/engine/audio/pixelSfx';
import {
  SOUL_ENCHANT_CARDS,
} from '@/engine/combat/equipmentCatalog';
import {
  createEndlessSpireStage,
  ENDLESS_SPIRE_MODIFIERS,
  getActiveSpireModifier,
} from '@/engine/combat/factionsAndDungeons';
import { computeHeroCombatProfile, useRpgCombatStore } from '@/engine/combat/rpgCombatStore';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { DISTRICT_MAPS } from '@/engine/world/maps/districtMaps';
import { buildWalkableGrid, findGridPath } from '@/engine/world/tilemapPhysics';

describe('v58.0.0 — 3 Full 2D AI Giant Districts, 14 Soul Cards, Trait Reforge, Endless Spire & Combat Audio', () => {
  beforeEach(() => {
    useRpgCombatStore.getState().resetCombatProgress();
  });

  it('provides 3 full 2D walkable district tilemaps covering all 14 AI giant HQ portals with A* reachability', () => {
    const maps = [
      DISTRICT_MAPS.street_west,
      DISTRICT_MAPS.street_east,
      DISTRICT_MAPS.street_frontier,
    ];
    const discoveredCompanyPortals = new Set<string>();

    for (const m of maps) {
      expect(m.cols).toBeGreaterThanOrEqual(40);
      expect(m.rows).toBeGreaterThanOrEqual(24);
      const grid = buildWalkableGrid(m);

      // Every portal & pickup must be reachable via 8-dir A* from defaultSpawn
      for (const p of m.portals) {
        if (p.kind === 'scene' && p.targetScene && ALL_COMPANIES.some((c) => c.id === p.targetScene)) {
          discoveredCompanyPortals.add(p.targetScene);
        }
        const route = findGridPath(m, grid, m.defaultSpawn.x, m.defaultSpawn.y, p.x, p.y);
        expect(route.length, `Unreachable portal ${p.id} in ${m.id}`).toBeGreaterThan(0);
      }

      // Every district has a Maglev return portal to town_hub and an outdoor dungeon rift!
      expect(m.portals.some((p) => p.kind === 'scene' && p.targetScene === 'town_hub')).toBe(true);
      expect(m.portals.some((p) => p.kind === 'dungeon')).toBe(true);
    }

    // All 14 AI giants are physically walkable across the 3 2D districts!
    expect(discoveredCompanyPortals.size).toBe(14);
  });

  it('ships all 3 regional 32-bit transparent HQ building sprites and the Orbital Space Elevator arena in PNG + WebP', () => {
    const pub = path.resolve(process.cwd(), 'public');
    const checks = [
      'buildings/hq_silicon.png',
      'buildings/hq_silicon.webp',
      'buildings/hq_jiangnan.png',
      'buildings/hq_jiangnan.webp',
      'buildings/hq_frontier.png',
      'buildings/hq_frontier.webp',
      'combat/dungeon_bg_tower.png',
      'combat/dungeon_bg_tower.webp',
    ];
    for (const rel of checks) {
      const full = path.join(pub, rel);
      expect(fs.existsSync(full), `Missing v58 art asset ${rel}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(1024);
    }
  });

  it('supports 14-giant Boss Soul Enchant Cards, Abyssal Trait Reforge, and Deep Compute Endless Spire scaling', () => {
    // 100% parity across all 14 AI giants
    expect(SOUL_ENCHANT_CARDS.length).toBe(14);
    for (const comp of ALL_COMPANIES) {
      expect(SOUL_ENCHANT_CARDS.some((c) => c.companyId === comp.id)).toBe(true);
    }

    const store = useRpgCombatStore.getState();
    const weaponUid = store.equipped.weapon!;
    const beforePower = computeHeroCombatProfile(useRpgCombatStore.getState()).powerScore;

    // Socket starter NVIDIA Soul Card onto equipped weapon -> power increases!
    const sock = useRpgCombatStore.getState().socketSoulCard(weaponUid, 'soul_nvidia');
    expect(sock.ok).toBe(true);
    const afterSocketPower = computeHeroCombatProfile(useRpgCombatStore.getState()).powerScore;
    expect(afterSocketPower).toBeGreaterThan(beforePower);

    // Unsocket restores card back to inventory
    const unsock = useRpgCombatStore.getState().unsocketSoulCard(weaponUid);
    expect(unsock.ok).toBe(true);
    expect(useRpgCombatStore.getState().ownedSoulCards.soul_nvidia).toBeGreaterThanOrEqual(1);

    // Abyssal Trait Reforge consumes 30 forgeShards and produces a fresh trait
    const shardsBefore = useRpgCombatStore.getState().forgeShards;
    const ref = useRpgCombatStore.getState().reforgeItemTrait(weaponUid);
    expect(ref.ok && ref.newTrait).toBeTruthy();
    expect(useRpgCombatStore.getState().forgeShards).toBe(shardsBefore - 30);

    // Endless Spire dynamic scaling & rotating weekly modifiers
    expect(ENDLESS_SPIRE_MODIFIERS.length).toBeGreaterThanOrEqual(4);
    const mod1 = getActiveSpireModifier(1);
    expect(mod1.name.length).toBeGreaterThan(2);

    const f1 = createEndlessSpireStage(1, 1);
    const f4 = createEndlessSpireStage(4, 1);
    expect(f1.spireFloor).toBe(1);
    expect(f4.spireFloor).toBe(4);
    expect(f4.boss.maxHp).toBeGreaterThan(f1.boss.maxHp);
    expect(f4.boss.id).toBe('boss_singularity_mecha');

    useRpgCombatStore.getState().recordDungeonResult({
      dungeonId: f1.id,
      victory: true,
      kills: 15,
      maxCombo: 24,
      shardsGained: 95,
      faction: f1.neutralFaction,
      repDelta: 45,
      loot: [],
      spireFloor: 1,
      soulCardDropId: 'soul_deepseek',
    });
    expect(useRpgCombatStore.getState().highestSpireFloor).toBe(1);
    expect(useRpgCombatStore.getState().ownedSoulCards.soul_deepseek).toBeGreaterThanOrEqual(1);
  });

  it('runs procedural combat BGM tracks and 7 combat/reforge SFX methods safely in SSR/Node', () => {
    expect(() => {
      setBgmTrack('combat_dungeon');
      setBgmTrack('combat_boss');
      setBgmTrack('combat_boss_p2');
      setBgmTrack('none');
      pixelSfx.slash(0);
      pixelSfx.slash(3);
      pixelSfx.heavyCrit();
      pixelSfx.bossBreak();
      pixelSfx.laserWarn();
      pixelSfx.portalWarp();
      pixelSfx.allyStrike();
      pixelSfx.reforgeSparkle();
    }).not.toThrow();
  });
});
