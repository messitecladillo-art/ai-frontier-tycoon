import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { communicationPatch } from '@/engine/game/communicationEvents';
import { communicationStorage } from '@/engine/game/communicationStorage';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { CURRENT_SAVE_SCHEMA_VERSION, migrateRawSavePayload } from '@/engine/game/saveMigrator';
import { sanitizeRestoredGameState } from '@/engine/game/saveSanitizer';
import type { GameState } from '@/engine/game/types';
import { createEconomySlice } from './slices/economySlice';
import { createLabsSlice } from './slices/labsSlice';
import { createLifeAndMetaSlice } from './slices/lifeAndMetaSlice';
import { createMarketSlice } from './slices/marketSlice';
import type { GameStore } from './slices/types';

export type { GameActions, GameStore } from './slices/types';

const safeMemoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return communicationStorage;
    }
  } catch {
    // Fallback to memory storage
  }
  return createJSONStorage<GameState>(() => safeMemoryStorage);
}

export const useGameStore = create<GameStore>()(
  persist(
    (write, get) => {
      // Route every clock, milestone, lab, quiz, stack, or market change through Star Isle sync.
      const set = (patch: Partial<GameState>) => {
        const before = get();
        const changed =
          patch.timeOfDayMinutes !== undefined ||
          patch.week !== undefined ||
          patch.stack !== undefined ||
          patch.market !== undefined ||
          patch.completedLabs !== undefined ||
          patch.answeredQuizIds !== undefined;
        if (changed && before.started && (!patch.comms || patch.comms === before.comms)) {
          const combined = { ...before, ...patch };
          write({ ...patch, ...communicationPatch(combined, { type: 'sync' }) });
        } else {
          write(patch);
        }
      };

      const ctx = { set, write, get };
      return {
        ...createInitialGameState('grad', false),
        ...createLifeAndMetaSlice(ctx),
        ...createEconomySlice(ctx),
        ...createMarketSlice(ctx),
        ...createLabsSlice(ctx),
      };
    },
    {
      name: 'ai-frontier-tycoon-v4-save',
      version: CURRENT_SAVE_SCHEMA_VERSION,
      storage: getSafeStorage(),
      migrate: (persistedState) => {
        const migrated = migrateRawSavePayload(persistedState);
        return (migrated ? migrated.snapshot : persistedState) as GameStore;
      },
      merge: (persistedState, currentState) => {
        const p = (persistedState as Partial<GameState>) ?? {};
        const clean = sanitizeRestoredGameState(p, currentState);
        return {
          ...currentState,
          ...clean,
        };
      },
    }
  )
);
