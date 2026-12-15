import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { getOutfitDef, WARDROBE_OUTFITS } from '@/engine/game/playerWardrobe';

describe('Wave 27 (v29.0): 9-Slot Symmetric Pixel Wardrobe & Unlock Progression', () => {
  it('provides 9 unique outfits (3x3 symmetric grid) with valid unlock gating for new founder collabs', () => {
    expect(WARDROBE_OUTFITS.length).toBe(9);
    const ids = new Set(WARDROBE_OUTFITS.map((o) => o.id));
    expect(ids.size).toBe(9);

    const fresh = createInitialGameState('grad', true);
    expect(getOutfitDef('elon_mars_jacket').isUnlocked(fresh)).toBe(false);
    expect(getOutfitDef('kimi_moonshot_coat').isUnlocked(fresh)).toBe(false);
    expect(getOutfitDef('dario_safety_blazer').isUnlocked(fresh)).toBe(false);

    fresh.friendship.xai = 3;
    fresh.friendship.kimi = 3;
    fresh.friendship.anthropic = 3;
    expect(getOutfitDef('elon_mars_jacket').isUnlocked(fresh)).toBe(true);
    expect(getOutfitDef('kimi_moonshot_coat').isUnlocked(fresh)).toBe(true);
    expect(getOutfitDef('dario_safety_blazer').isUnlocked(fresh)).toBe(true);
  });
});
