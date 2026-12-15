import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { buildJourneyPosterData } from '@/engine/game/journeyPoster';
import { buildPolaroidMeta } from '@/engine/world/polaroidSnapshot';

describe('Wave 17 (v19.0) Quality Gate: Cross-Platform Zero-Tofu Canvas Exports', () => {
  it('ensures Polaroid stamp & caption text contain zero high-plane color emojis that render as tofu boxes on pixel fonts', () => {
    const gs = createInitialGameState('grad', true);
    gs.companyName = '清风算力社';
    gs.botCustomName = '小青 Bot';
    gs.week = 4;

    const meta = buildPolaroidMeta(gs);
    const hasHighPlaneEmoji = /[\u{1F300}-\u{1FAFF}]/u;
    expect(hasHighPlaneEmoji.test(meta.stampText)).toBe(false);
    expect(hasHighPlaneEmoji.test(meta.captionLine)).toBe(false);
    expect(meta.stampText).toContain('[W4]');

    const poster = buildJourneyPosterData(gs);
    expect(poster.companyName).toBe('清风算力社');
    expect(poster.issueTag).toContain('ISSUE #004');
  });
});
