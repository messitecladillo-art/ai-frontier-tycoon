import { describe, expect, it } from 'vitest';
import {
  getCurrentBgmTrack,
  getJukeboxOverride,
  pixelSfx,
  setBgmTrack,
  setJukeboxOverride,
} from '@/engine/audio/pixelSfx';

describe('Wave 20 (v22.0) Features: 6th Stargaze Music-Box Track & Focus Bell Audio', () => {
  it('supports locking and releasing the 6th bonus stargaze track cleanly', () => {
    setJukeboxOverride('stargaze');
    expect(getJukeboxOverride()).toBe('stargaze');
    expect(getCurrentBgmTrack()).toBe('stargaze');

    // Scene track switches respect locked stargaze jukebox override
    setBgmTrack('town');
    expect(getCurrentBgmTrack()).toBe('stargaze');

    // Focus bell chime executes cleanly even in headless node test env
    expect(() => pixelSfx.focusBell()).not.toThrow();

    // Release override back to adaptive switching
    setJukeboxOverride(null);
    expect(getJukeboxOverride()).toBeNull();
    setBgmTrack('piano');
    expect(getCurrentBgmTrack()).toBe('piano');
  });
});
