import { describe, expect, it } from 'vitest';
import {
  findClickedHotspot,
  resolveHotspotClickMode,
  type HitTestableHotspot,
} from '@/engine/world/hotspotHitTest';
import { STREET_DOOR_X } from '@/engine/world/rpgSceneRenderer';

describe('Building & Scene Click Hitbox Precision', () => {
  const streetBuildings: HitTestableHotspot[] = [
    {
      id: 'company_deepseek',
      x: STREET_DOOR_X.deepseek,
      y: 240,
      rx: 32,
      ry: 20,
      clickBox: {
        left: STREET_DOOR_X.deepseek - 32,
        right: STREET_DOOR_X.deepseek + 32,
        top: 126,
        bottom: 226,
      },
      maxAutoTriggerDist: 105,
    },
    {
      id: 'company_qwen',
      x: STREET_DOOR_X.qwen,
      y: 240,
      rx: 32,
      ry: 20,
      clickBox: {
        left: STREET_DOOR_X.qwen - 32,
        right: STREET_DOOR_X.qwen + 32,
        top: 126,
        bottom: 226,
      },
      maxAutoTriggerDist: 105,
    },
  ];

  it('never matches buildings when clicking on the walkable brick sidewalk or between storefronts', () => {
    // Clicking sidewalk directly in front of DeepSeek (y >= 235) must be pure walk!
    expect(findClickedHotspot(streetBuildings, STREET_DOOR_X.deepseek, 240)).toBeNull();
    expect(findClickedHotspot(streetBuildings, STREET_DOOR_X.deepseek, 285)).toBeNull();
    expect(findClickedHotspot(streetBuildings, STREET_DOOR_X.qwen, 310)).toBeNull();
    // Clicking alley / side wall between DeepSeek (114) and Qwen (302) must be pure walk!
    expect(findClickedHotspot(streetBuildings, 210, 180)).toBeNull();
    expect(findClickedHotspot(streetBuildings, STREET_DOOR_X.qwen - 42, 180)).toBeNull();
  });

  it('matches strictly inside the storefront plaque and doorway bounds', () => {
    expect(findClickedHotspot(streetBuildings, STREET_DOOR_X.deepseek, 138)?.id).toBe('company_deepseek');
    expect(findClickedHotspot(streetBuildings, STREET_DOOR_X.qwen, 195)?.id).toBe('company_qwen');
  });

  it('prevents far-away clicks from auto-entering buildings while keeping doorstep entry responsive', () => {
    const qwen = streetBuildings[1];
    // Standing right in front of Qwen door -> enters immediately
    expect(resolveHotspotClickMode(qwen.x + 12, 244, qwen)).toBe('trigger_now');
    // Standing nearby (~70px away) -> walks up and enters smoothly
    expect(resolveHotspotClickMode(qwen.x - 68, 250, qwen)).toBe('walk_and_trigger');
    // Standing far away (~190px away at DeepSeek) -> walks to doorstep ONLY, does not suck player inside!
    expect(resolveHotspotClickMode(STREET_DOOR_X.deepseek, 266, qwen)).toBe('walk_only');
  });
});
