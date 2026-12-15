import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { buildStandaloneHtmlChronicle } from '@/engine/game/journeyPoster';

describe('Wave 19 (v21.0) Features: PWA Assets & Standalone Offline HTML Chronicle Exporter', () => {
  it('ships valid PWA webmanifest and pixel GPU SVG favicon in public/', () => {
    const pub = path.resolve(process.cwd(), 'public');
    const manifestPath = path.join(pub, 'manifest.webmanifest');
    const faviconPath = path.join(pub, 'favicon.svg');

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(faviconPath)).toBe(true);

    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    expect(parsed.display).toBe('standalone');
    expect(parsed.icons[0].src).toBe('./favicon.svg');
  });

  it('builds a safe XSS-escaped self-contained offline HTML chronicle page', () => {
    const gs = createInitialGameState('grad', true);
    gs.companyName = '<script>alert(1)</script>星海算力';
    const html = buildStandaloneHtmlChronicle(gs);

    expect(html).toContain('<!doctype html>');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;星海算力');
    expect(html).toContain('算力纪元 8 维完美度档案');
  });
});
