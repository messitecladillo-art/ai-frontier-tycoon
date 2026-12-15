import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isValidSceneId } from '@/engine/game/saveSanitizer';
import { TOWN_HUB_MAP } from '@/engine/world/maps/townHubMap';
import {
  buildWalkableGrid,
  findGridPath,
  getAllMapColliders,
  isPositionBlocked,
  moveWithSlidingCollision,
} from '@/engine/world/tilemapPhysics';
import { ALL_BUILDING_ART_IDS } from '@/engine/world/tilemapTypes';

describe('2D Open World Tilemap Engine, A* Bridge Pathfinding & Town Hub Assets', () => {
  const colliders = getAllMapColliders(TOWN_HUB_MAP);
  const grid = buildWalkableGrid(TOWN_HUB_MAP);

  it('recognizes town_hub as a valid scene and ships all 9 transparent building sprites + archipelago map', () => {
    expect(isValidSceneId('town_hub')).toBe(true);
    const buildingsDir = path.resolve(process.cwd(), 'public', 'buildings');
    const scenesDir = path.resolve(process.cwd(), 'public', 'scenes');

    for (const id of ALL_BUILDING_ART_IDS) {
      expect(fs.existsSync(path.join(buildingsDir, `${id}.png`))).toBe(true);
      expect(fs.existsSync(path.join(buildingsDir, `${id}.webp`))).toBe(true);
    }
    expect(fs.existsSync(path.join(scenesDir, 'overworld_archipelago.png'))).toBe(true);
    expect(fs.existsSync(path.join(scenesDir, 'overworld_archipelago.webp'))).toBe(true);
  });

  it('enforces Sliding AABB collision against solid canal water and building footprints', () => {
    // Center of Home building footprint is blocked
    expect(isPositionBlocked(TOWN_HUB_MAP, 288, 260, colliders)).toBe(true);
    // Open water canal (row 23 -> y=752, col 18 -> x=592) is blocked
    expect(isPositionBlocked(TOWN_HUB_MAP, 592, 752, colliders)).toBe(true);
    // Wooden bridge across the canal (col 25 -> x=816, y=752) is walkable!
    expect(isPositionBlocked(TOWN_HUB_MAP, 816, 752, colliders)).toBe(false);

    // Sliding collision against canal bank preserves horizontal movement while stopping vertical entry
    const startX = 592;
    const startY = 724;
    expect(isPositionBlocked(TOWN_HUB_MAP, startX, startY, colliders)).toBe(false);
    const moved = moveWithSlidingCollision(TOWN_HUB_MAP, startX, startY, 10, 24, colliders);
    expect(moved.x).toBeGreaterThan(startX);
    expect(moved.y).toBe(startY);
  });

  it('A* pathfinds cleanly from north plaza across the wooden bridge to south Maglev Station', () => {
    const startX = 800;
    const startY = 632; // North of canal (Central Fountain Plaza)
    const goalX = 1232;
    const goalY = 980; // South of canal (Maglev Express Station forecourt)

    const path = findGridPath(TOWN_HUB_MAP, grid, startX, startY, goalX, goalY);
    expect(path.length).toBeGreaterThan(10);
    // Every single waypoint along the A* route must be strictly walkable (zero water/wall clipping!)
    for (const wp of path) {
      expect(isPositionBlocked(TOWN_HUB_MAP, wp.x, wp.y, colliders)).toBe(false);
    }
    // Must cross through the canal Y band (736..800) via one of the wooden bridges!
    const crossedCanal = path.some((wp) => wp.y >= 736 && wp.y <= 800);
    expect(crossedCanal).toBe(true);
  });
});
