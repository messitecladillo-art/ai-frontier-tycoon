import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import {
  buildVersionedSaveEnvelope,
  CURRENT_SAVE_SCHEMA_VERSION,
  migrateRawSavePayload,
} from '@/engine/game/saveMigrator';
import { sanitizeRestoredGameState, validateSavePayload } from '@/engine/game/saveSanitizer';

describe('M1 Save Schema Migration Pipeline', () => {
  it('migrates legacy v0 raw saves including ancient won outcome and missing arrays', () => {
    const legacyRaw = {
      week: 7,
      cashRmb: 88000,
      gameOutcome: 'won',
      route: 'grad',
      companyName: '老版本小窝',
    };

    const migrated = migrateRawSavePayload(legacyRaw);
    expect(migrated).not.toBeNull();
    expect(migrated!.migratedFrom).toBe(0);
    expect(migrated!.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(migrated!.snapshot.gameOutcome).toBe('victory');
    expect(Array.isArray(migrated!.snapshot.inspectedExhibitIds)).toBe(true);

    const base = createInitialGameState('grad', true);
    const clean = sanitizeRestoredGameState(legacyRaw as never, base);
    expect(clean.gameOutcome).toBe('victory');
    expect(clean.week).toBe(7);
  });

  it('round-trips versioned save envelopes cleanly through validateSavePayload and sanitizeRestoredGameState', () => {
    const gs = createInitialGameState('enterprise', true);
    gs.week = 9;
    gs.cashRmb = 245000;
    gs.inspectedExhibitIds = ['exhibit-nvidia-gb200', 'exhibit-deepseek-moe'];

    const envelope = buildVersionedSaveEnvelope(gs);
    expect(envelope.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(validateSavePayload(envelope).ok).toBe(true);

    const restored = sanitizeRestoredGameState(envelope as never, createInitialGameState('enterprise', true));
    expect(restored.week).toBe(9);
    expect(restored.cashRmb).toBe(245000);
    expect(restored.inspectedExhibitIds).toEqual(['exhibit-nvidia-gb200', 'exhibit-deepseek-moe']);
  });
});
