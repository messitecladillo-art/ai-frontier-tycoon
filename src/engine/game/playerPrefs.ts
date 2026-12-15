/**
 * Unified persistent player preferences (volumes, accessibility, HUD mode, difficulty).
 * Stored independently from campaign saves so preferences survive reloads and new games.
 */

export type DifficultyPreset = 'casual' | 'standard' | 'hardcore';

export interface PlayerPrefs {
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  largeText: boolean;
  reducedMotion: boolean;
  progressiveHud: boolean;
  difficulty: DifficultyPreset;
}

const PREFS_KEY = 'ai-frontier-prefs-v1';
const LEGACY_LARGE_TEXT_KEY = 'ai-frontier-large-text';

export const PLAYER_PREFS_EVENT = 'ai-player-prefs-change';

const DEFAULT_PREFS: PlayerPrefs = {
  bgmVolume: 0.75,
  sfxVolume: 0.85,
  largeText: false,
  reducedMotion: false,
  progressiveHud: true,
  difficulty: 'standard',
};

function clamp01(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function parseDifficulty(value: unknown): DifficultyPreset {
  if (value === 'casual' || value === 'standard' || value === 'hardcore') return value;
  return 'standard';
}

export function loadPlayerPrefs(): PlayerPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    const legacyLarge = window.localStorage.getItem(LEGACY_LARGE_TEXT_KEY) === '1';
    if (!raw) {
      return { ...DEFAULT_PREFS, largeText: legacyLarge };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    return {
      bgmVolume: clamp01(parsed.bgmVolume, DEFAULT_PREFS.bgmVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_PREFS.sfxVolume),
      largeText: typeof parsed.largeText === 'boolean' ? parsed.largeText : legacyLarge,
      reducedMotion: Boolean(parsed.reducedMotion),
      progressiveHud:
        typeof parsed.progressiveHud === 'boolean'
          ? parsed.progressiveHud
          : DEFAULT_PREFS.progressiveHud,
      difficulty: parseDifficulty(parsed.difficulty),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function applyDocumentPrefs(prefs: PlayerPrefs): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('large-text-mode', prefs.largeText);
  document.documentElement.classList.toggle('reduced-motion-mode', prefs.reducedMotion);
}

export function savePlayerPrefs(patch: Partial<PlayerPrefs>): PlayerPrefs {
  const prev = loadPlayerPrefs();
  const next: PlayerPrefs = {
    bgmVolume: clamp01(patch.bgmVolume ?? prev.bgmVolume, prev.bgmVolume),
    sfxVolume: clamp01(patch.sfxVolume ?? prev.sfxVolume, prev.sfxVolume),
    largeText: typeof patch.largeText === 'boolean' ? patch.largeText : prev.largeText,
    reducedMotion:
      typeof patch.reducedMotion === 'boolean' ? patch.reducedMotion : prev.reducedMotion,
    progressiveHud:
      typeof patch.progressiveHud === 'boolean' ? patch.progressiveHud : prev.progressiveHud,
    difficulty: patch.difficulty ? parseDifficulty(patch.difficulty) : prev.difficulty,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      window.localStorage.setItem(LEGACY_LARGE_TEXT_KEY, next.largeText ? '1' : '0');
    } catch {
      // ignore storage quota errors for lightweight prefs
    }
    applyDocumentPrefs(next);
    window.dispatchEvent(new CustomEvent<PlayerPrefs>(PLAYER_PREFS_EVENT, { detail: next }));
  }
  return next;
}

export function subscribePlayerPrefs(listener: (prefs: PlayerPrefs) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<PlayerPrefs>;
    listener(custom.detail ?? loadPlayerPrefs());
  };
  window.addEventListener(PLAYER_PREFS_EVENT, handler);
  return () => window.removeEventListener(PLAYER_PREFS_EVENT, handler);
}
