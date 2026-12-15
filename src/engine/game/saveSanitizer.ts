/**
 * Wave 23 (Phase DD): Cross-Version Legacy Save Sanitizer & Anti-Corruption Migrator.
 * Guarantees that importing any v1..v25 partial, legacy, or malformed JSON save
 * never produces NaN, Infinity, invalid scenes, or missing 14-giant market entries.
 */

import { COMPANY_SCENES } from './worldData';
import { restoreComms } from './communicationStorage';
import { migrateRawSavePayload } from './saveMigrator';
import { createInitialVirtualMarket, type VirtualMarketState } from './virtualMarket';
import type { CompanyId, GameState, WorldSceneId } from './types';

const STATIC_SCENES = new Set<string>([
  'home',
  'town_hub',
  'street_west',
  'street_east',
  'street_frontier',
  'starlight_cafe',
  'festival_plaza',
]);

export function isValidSceneId(scene: unknown): scene is WorldSceneId {
  if (typeof scene !== 'string') return false;
  return STATIC_SCENES.has(scene) || Object.hasOwn(COMPANY_SCENES, scene);
}

function finiteNumber(val: unknown, fallback: number, min?: number, max?: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  let out = val;
  if (min !== undefined) out = Math.max(min, out);
  if (max !== undefined) out = Math.min(max, out);
  return out;
}

function safeStringArray<T extends string = string>(val: unknown, fallback: T[]): T[] {
  if (!Array.isArray(val)) return fallback;
  return val.filter((item): item is T => typeof item === 'string');
}

function sanitizeVirtualMarket(rawMarket: unknown): VirtualMarketState {
  const fallback = createInitialVirtualMarket();
  if (!rawMarket || typeof rawMarket !== 'object') return fallback;
  const m = rawMarket as Partial<VirtualMarketState>;

  // Ensure all 14 giants always exist even when importing an ancient save with fewer companies
  const mergedCompanies = { ...fallback.companies };
  if (m.companies && typeof m.companies === 'object') {
    for (const cid of Object.keys(fallback.companies) as CompanyId[]) {
      const candidate = m.companies[cid];
      if (candidate && typeof candidate === 'object' && Number.isFinite(candidate.sharePriceRmb)) {
        mergedCompanies[cid] = {
          ...fallback.companies[cid],
          ...candidate,
          sharePriceRmb: Math.max(10, Math.round(candidate.sharePriceRmb)),
          priceHistory:
            Array.isArray(candidate.priceHistory) && candidate.priceHistory.length > 0
              ? candidate.priceHistory.filter((n) => typeof n === 'number' && Number.isFinite(n))
              : fallback.companies[cid].priceHistory,
        };
      }
    }
  }

  return {
    ...fallback,
    ...m,
    companies: mergedCompanies,
    portfolio: m.portfolio && typeof m.portfolio === 'object' ? m.portfolio : {},
    shortPositions: m.shortPositions && typeof m.shortPositions === 'object' ? m.shortPositions : {},
    gpuFutures: Array.isArray(m.gpuFutures) ? m.gpuFutures : [],
    datacenterRegion:
      m.datacenterRegion === 'west' || m.datacenterRegion === 'east' || m.datacenterRegion === 'frontier'
        ? m.datacenterRegion
        : 'east',
    globalComputeIndex: finiteNumber(m.globalComputeIndex, fallback.globalComputeIndex, 20, 600),
    tokenPriceIndexRmb: finiteNumber(m.tokenPriceIndexRmb, fallback.tokenPriceIndexRmb, 1, 200),
    gpuSpotMultiplier: finiteNumber(m.gpuSpotMultiplier, fallback.gpuSpotMultiplier, 0.3, 4),
    realizedTradingProfitRmb: finiteNumber(m.realizedTradingProfitRmb, 0),
    capital: {
      ...fallback.capital,
      ...(m.capital && typeof m.capital === 'object' ? m.capital : {}),
    },
    ownModel: {
      ...fallback.ownModel,
      ...(m.ownModel && typeof m.ownModel === 'object' ? m.ownModel : {}),
    },
    negotiation: {
      ...fallback.negotiation,
      ...(m.negotiation && typeof m.negotiation === 'object' ? m.negotiation : {}),
    },
    chronicle: Array.isArray(m.chronicle) ? m.chronicle : fallback.chronicle,
  };
}

export function validateSavePayload(raw: unknown): { ok: boolean; reason?: string } {
  const migrated = migrateRawSavePayload(raw);
  if (!migrated) {
    return { ok: false, reason: '存档 JSON 格式无效（必须为对象）' };
  }
  const obj = migrated.snapshot as Record<string, unknown>;
  if (typeof obj.week !== 'number' || !Number.isFinite(obj.week) || obj.week < 1) {
    return { ok: false, reason: '存档周数无效（week 必须为正整数）' };
  }
  if (typeof obj.cashRmb !== 'number' || !Number.isFinite(obj.cashRmb)) {
    return { ok: false, reason: '存档现金字段无效（cashRmb 不能为 NaN 或非数字）' };
  }
  return { ok: true };
}


export function sanitizeRestoredGameState(
  raw: Partial<GameState> | null | undefined,
  base: GameState
): GameState {
  const migrated = migrateRawSavePayload(raw);
  const p = migrated ? migrated.snapshot : {};
  const mergedMarket = sanitizeVirtualMarket(p.market);

  const safeScene: WorldSceneId = isValidSceneId(p.currentScene) ? p.currentScene : base.currentScene;
  const safeBotTier = p.botEvolutionTier === 2 || p.botEvolutionTier === 3 ? p.botEvolutionTier : 1;

  const restored: GameState = {
    ...base,
    ...p,
    route: p.route === 'enterprise' ? 'enterprise' : p.route === 'grad' ? 'grad' : base.route,
    companyName:
      typeof p.companyName === 'string' && p.companyName.trim().length > 0
        ? p.companyName.trim().slice(0, 32)
        : base.companyName,
    week: Math.round(finiteNumber(p.week, base.week, 1, 999)),
    maxWeeks: Math.round(finiteNumber(p.maxWeeks, base.maxWeeks, 1, 999)),
    cashRmb: Math.round(finiteNumber(p.cashRmb, base.cashRmb, -10_000_000, 10_000_000_000)),
    computeCredits: Math.round(finiteNumber(p.computeCredits, base.computeCredits, 0, 10_000_000)),
    reputation: Math.round(finiteNumber(p.reputation, base.reputation, 0, 100)),
    fixedWeeklyOpsRmb: Math.round(finiteNumber(p.fixedWeeklyOpsRmb, base.fixedWeeklyOpsRmb, 0, 5_000_000)),
    targetCashRmb: Math.round(finiteNumber(p.targetCashRmb, base.targetCashRmb, 1000, 10_000_000_000)),
    currentScene: safeScene,
    visitedSceneIds: safeStringArray<WorldSceneId>(p.visitedSceneIds, base.visitedSceneIds).filter(
      isValidSceneId
    ),
    timeOfDayMinutes: Math.round(finiteNumber(p.timeOfDayMinutes, 510, 0, 1439)),
    stamina: Math.round(finiteNumber(p.stamina, 100, 0, 100)),
    wateredPlantToday: Boolean(p.wateredPlantToday),
    pettedBotToday: Boolean(p.pettedBotToday),
    pettedCatToday: Boolean(p.pettedCatToday),
    friendship: p.friendship && typeof p.friendship === 'object' ? p.friendship : {},
    chattedThisWeekIds: safeStringArray<CompanyId>(p.chattedThisWeekIds, []),
    giftedThisWeekIds: safeStringArray<CompanyId>(p.giftedThisWeekIds, []),
    unlockedMementos: safeStringArray<CompanyId>(p.unlockedMementos, []),
    seenCutsceneIds: safeStringArray(p.seenCutsceneIds, []),
    activeCutsceneId: null,
    pendingWeeklyReportWeek: null,
    claimedFestivalWeeks: Array.isArray(p.claimedFestivalWeeks)
      ? p.claimedFestivalWeeks.filter((w): w is number => typeof w === 'number' && Number.isFinite(w))
      : [],
    seenCafeCrossoverIds: safeStringArray(p.seenCafeCrossoverIds, []),
    claimedMailIds: safeStringArray(p.claimedMailIds, []),
    giftInventory: p.giftInventory && typeof p.giftInventory === 'object' ? p.giftInventory : {},
    answeredQuizIds: safeStringArray(p.answeredQuizIds, []),
    completedBulletinIds: safeStringArray(p.completedBulletinIds, []),
    ownedDecorIds: safeStringArray(p.ownedDecorIds, []),
    botEvolutionTier: safeBotTier,
    botCustomName:
      typeof p.botCustomName === 'string' && p.botCustomName.trim().length > 0
        ? p.botCustomName.trim().slice(0, 20)
        : '小像素 Bot',
    unlockedAchievementIds: safeStringArray(p.unlockedAchievementIds, []),
    resolvedDilemmaIds: safeStringArray(p.resolvedDilemmaIds, []),
    solvedArenaIds: safeStringArray(p.solvedArenaIds, []),
    inspectedExhibitIds: safeStringArray(p.inspectedExhibitIds, []),
    completedAppTaskIds: safeStringArray(p.completedAppTaskIds, []),
    claimedPerkIds: safeStringArray(p.claimedPerkIds, []),
    ownedOpenModels: safeStringArray(p.ownedOpenModels, []),
    activeContractIds: safeStringArray(p.activeContractIds, base.activeContractIds),
    resolvedQuestIds: safeStringArray(p.resolvedQuestIds, []),
    unlockedCodexIds: safeStringArray(p.unlockedCodexIds, base.unlockedCodexIds),
    completedLabs: {
      ...base.completedLabs,
      ...(p.completedLabs && typeof p.completedLabs === 'object' ? p.completedLabs : {}),
    },
    stack: {
      ...base.stack,
      ...(p.stack && typeof p.stack === 'object' ? p.stack : {}),
    },
    financialHistory: Array.isArray(p.financialHistory) ? p.financialHistory : [],
    endlessMode: Boolean(p.endlessMode),
    bgmMuted: Boolean(p.bgmMuted),
    gameOutcome:
      p.gameOutcome === 'victory' || p.gameOutcome === 'bankrupt' ? p.gameOutcome : 'playing',
    market: mergedMarket,
  };
  restored.comms = restoreComms(p.comms,restored);
  return restored;
}
