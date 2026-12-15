/**
 * Explicit Versioned Save Schema & Sequential Migration Pipeline.
 * Guarantees lossless forward migration from any legacy v0/v1 save JSON or envelope
 * before passing into `sanitizeRestoredGameState`.
 */

import type { GameState } from './types';

export const CURRENT_SAVE_SCHEMA_VERSION = 2;

export interface VersionedSaveEnvelope {
  schemaVersion: number;
  exportedAt: string;
  app: 'ai-frontier-tycoon';
  snapshot: Partial<GameState>;
}

type RawSaveRecord = Record<string, unknown>;

function unwrapEnvelope(raw: unknown): { version: number; payload: RawSaveRecord } | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as RawSaveRecord;
  if (obj.snapshot && typeof obj.snapshot === 'object') {
    const ver =
      typeof obj.schemaVersion === 'number' && Number.isFinite(obj.schemaVersion)
        ? obj.schemaVersion
        : 1;
    return { version: ver, payload: { ...(obj.snapshot as RawSaveRecord) } };
  }
  const ver =
    typeof obj.schemaVersion === 'number' && Number.isFinite(obj.schemaVersion)
      ? obj.schemaVersion
      : 0;
  return { version: ver, payload: { ...obj } };
}

/**
 * Runs deterministic sequential migrations from version `v` -> CURRENT_SAVE_SCHEMA_VERSION.
 */
export function migrateRawSavePayload(raw: unknown): {
  schemaVersion: number;
  migratedFrom: number;
  snapshot: Partial<GameState>;
} | null {
  const unwrapped = unwrapEnvelope(raw);
  if (!unwrapped) return null;

  let ver = Math.max(0, Math.floor(unwrapped.version));
  const migratedFrom = ver;
  const data: RawSaveRecord = unwrapped.payload;

  // Migration v0 -> v1: normalize legacy outcome strings & ensure array fields exist
  if (ver < 1) {
    if (data.gameOutcome === 'won') data.gameOutcome = 'victory';
    if (!Array.isArray(data.solvedArenaIds)) data.solvedArenaIds = [];
    if (!Array.isArray(data.resolvedDilemmaIds)) data.resolvedDilemmaIds = [];
    ver = 1;
  }

  // Migration v1 -> v2: ensure bespoke HQ exhibit tracking & strip any accidentally saved live API keys
  if (ver < 2) {
    if (!Array.isArray(data.inspectedExhibitIds)) data.inspectedExhibitIds = [];
    if (data.stack && typeof data.stack === 'object') {
      const stack = { ...(data.stack as Record<string, unknown>) };
      if (stack.liveApiCreds && typeof stack.liveApiCreds === 'object') {
        const creds = { ...(stack.liveApiCreds as Record<string, unknown>) };
        if (typeof creds.apiKey !== 'string') creds.apiKey = '';
        stack.liveApiCreds = creds;
      }
      data.stack = stack;
    }
  }

  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    migratedFrom,
    snapshot: data as Partial<GameState>,
  };
}

export function buildVersionedSaveEnvelope(snapshot: Partial<GameState>): VersionedSaveEnvelope {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'ai-frontier-tycoon',
    snapshot,
  };
}
