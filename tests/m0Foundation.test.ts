import { describe, expect, it } from 'vitest';
import {
  getBgmDucking,
  getBgmVolume,
  getSfxVolume,
  setBgmDucking,
  setBgmVolume,
  setSfxVolume,
} from '@/engine/audio/pixelSfx';
import { canonicalizeAssetSrc, withBase } from '@/engine/world/assetUrl';

describe('M0 Foundation: Asset URL resolution & Audio Mixer', () => {
  it('resolves asset paths cleanly for both relative/subpath hosts and data URLs', () => {
    expect(withBase('/scenes/home_lv1.png')).toMatch(/scenes\/home_lv1\.png$/);
    expect(withBase('sprites/founder_walk_side2.png')).toMatch(/sprites\/founder_walk_side2\.png$/);
    expect(withBase('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(withBase('https://example.com/a.png')).toBe('https://example.com/a.png');

    expect(canonicalizeAssetSrc('/ai-frontier-tycoon/scenes/home_lv1.png')).toBe(
      '/scenes/home_lv1.png'
    );
    expect(canonicalizeAssetSrc('scenes/moon_east.svg')).toBe('/scenes/moon_east.svg');
    expect(canonicalizeAssetSrc('data:image/png;base64,xyz')).toBe('data:image/png;base64,xyz');
  });

  it('clamps BGM/SFX volume and supports smooth BGM auto-ducking', () => {
    setBgmVolume(0.42, false);
    setSfxVolume(0.65, false);
    expect(getBgmVolume()).toBeCloseTo(0.42, 4);
    expect(getSfxVolume()).toBeCloseTo(0.65, 4);

    setBgmVolume(2.5, false);
    setSfxVolume(-1, false);
    expect(getBgmVolume()).toBe(1);
    expect(getSfxVolume()).toBe(0);

    setBgmDucking(0.28);
    expect(getBgmDucking()).toBeCloseTo(0.28, 4);
    setBgmDucking(1.0);
    expect(getBgmDucking()).toBe(1);

    // Restore sensible defaults
    setBgmVolume(0.75, false);
    setSfxVolume(0.85, false);
  });
});
