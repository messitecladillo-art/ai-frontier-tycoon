import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { AgentConfig, LiveApiCredentials } from '@/engine/ai/agentRuntime';
import { calculateVramBreakdown, GPU_CLUSTERS, MODEL_SPECS, type QuantizationLevel } from '@/engine/ai/vramScaling';
import { pixelSfx, setBgmMuted, setSfxMuted } from '@/engine/audio/pixelSfx';
import { findNewlyUnlockedAchievements } from '@/engine/game/achievements';
import { AI_TERM_PUZZLES, scoreTermChallengeReward } from '@/engine/game/aiTermChallenge';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import {
  BOT_EVOLUTION_TIERS,
  STUDIO_DECOR_CATALOG,
  type StudioDecorItem,
} from '@/engine/game/bondsAndDecor';
import { BULLETIN_COMMISSIONS } from '@/engine/game/bulletinEngine';
import { MORAL_DILEMMA_EVENTS } from '@/engine/game/dilemmaEvents';
import { CAFE_CROSSOVERS, getActiveTownFestival } from '@/engine/game/npcSchedule';
import {
  CAFE_ESPRESSO_PRICE_RMB,
  CAFE_ESPRESSO_STAMINA,
  evaluateGiftReaction,
  GIFT_BY_ID,
  MAILBOX_LETTERS,
  type GiftId,
} from '@/engine/game/stardewLife';
import { OFFICE_MEMENTOS } from '@/engine/game/storyData';
import {
  advanceWeekPure,
  createInitialGameState,
  getEffectiveCloudApiPrice,
  previewWeeklyEconomics,
} from '@/engine/game/economyEngine';
import { pickWeeklyIndustryEvent } from '@/engine/game/industryEvents';
import { CONTRACT_CATALOG, CRISIS_QUESTS } from '@/engine/game/scenarios';
import { calculateJensenGpuQuote, COMPANY_SCENES } from '@/engine/game/worldData';
import {
  computePlayerValuation,
  createInitialVirtualMarket,
  evaluateOwnModelPerformance,
  FUNDING_ROUNDS,
  getMidLateUnlockStatus,
  GPU_FUTURE_MARGIN_RATE,
  MARKET_TX_FEE_RATE,
  planEtfBasketPurchase,
  REGION_MIGRATION_FEE_RMB,
  REGIONAL_PROFILES,
  type AiEtfId,
  type ApiProviderId,
  type FundingRoundId,
  type OwnModelStrategy,
  type RegionId,
} from '@/engine/game/virtualMarket';
import type { CareerRoute, CompanyId, GameState, LabId, ViewMode, WorldSceneId } from '@/engine/game/types';

interface GameActions {
  startRoute: (route: CareerRoute, customName?: string, classroomSandbox?: boolean) => void;
  resetGame: () => void;
  continueEndlessMode: () => void;
  dismissWeeklyReport: () => void;
  toggleSfxMute: () => void;
  toggleBgmMute: () => void;

  // Stardew × To the Moon Life & Story Actions
  tickClock: (deltaMinutes: number) => void;
  waterStudioPlant: () => void;
  petCompanionBot: () => void;
  chatWithFounder: (companyId: CompanyId) => { heartsAfter: number; gainedHeart: boolean };
  triggerCutscene: (cutsceneId: string) => void;
  finishCutscene: () => void;
  sleepInBedToAdvanceWeek: () => void;
  claimTownFestivalReward: () => { ok: boolean; message: string };
  watchCafeCrossover: (crossoverId: string) => { ok: boolean; firstTime: boolean };
  claimMailboxLetter: (letterId: string) => { ok: boolean; message: string };
  buyGiftAtCafe: (giftId: GiftId) => { ok: boolean; message: string };
  drinkCafeEspresso: () => { ok: boolean; message: string };
  giveGiftToFounder: (
    companyId: CompanyId,
    giftId: GiftId
  ) => { ok: boolean; tier?: 'loved' | 'liked'; reactionLine: string; heartsAfter: number };
  recordQuizAnswer: (questionId: string, rewardCredits: number) => { firstTime: boolean };
  completeBulletinCommission: (commissionId: string) => { ok: boolean; message: string };
  claimTermPuzzleReward: (
    puzzleId: string,
    cluesRevealed: 1 | 2 | 3
  ) => { ok: boolean; message: string };
  claimGpuCoolingReward: (tokensServedK: number) => { ok: boolean; message: string };
  buyStudioDecor: (decorId: StudioDecorItem['id']) => { ok: boolean; message: string };
  evolveCompanionBot: () => { ok: boolean; message: string };
  renameCompanionBot: (name: string) => void;
  petStudioCat: () => void;
  syncAchievements: () => string[];
  resolveMoralDilemma: (dilemmaId: string, choiceId: string) => { ok: boolean; message: string };
  solveArenaBattle: (caseId: string) => { ok: boolean; message: string };
  importSaveState: (raw: Partial<GameState>) => { ok: boolean; message: string };
  setActiveView: (view: ViewMode) => void;
  enterScene: (scene: WorldSceneId) => void;
  dismissCrisisModal: () => void;
  advanceWeek: () => void;

  completeAppTask: (companyId: CompanyId) => void;
  claimCompanyPerk: (companyId: CompanyId) => void;
  buyGpuAtJensenShop: (gpuId: string, creditsToSpend: number) => { ok: boolean; message: string };

  toggleContract: (contractId: string) => void;
  setDeployMode: (mode: 'cloud_api' | 'local_gpu') => void;
  unlockCodex: (ids: string[]) => void;

  // Virtual AI Market Actions (Spot, Shorts, GPU Futures, VC Capital & Geopolitics)
  setApiProvider: (providerId: ApiProviderId) => void;
  toggleLeaseIdleGpu: () => void;
  sellOwnedGpu: (gpuId: string) => { ok: boolean; message: string };
  buyCompanyShares: (companyId: CompanyId, shares: number) => { ok: boolean; message: string };
  buyAiEtfBasket: (etfId: AiEtfId, budgetRmb: number) => { ok: boolean; message: string };
  sellCompanyShares: (companyId: CompanyId, shares: number) => { ok: boolean; message: string };
  shortCompanyShares: (companyId: CompanyId, shares: number) => { ok: boolean; message: string };
  coverShortShares: (companyId: CompanyId, shares: number) => { ok: boolean; message: string };
  openGpuFuture: (gpuId: string, contracts: number) => { ok: boolean; message: string };
  closeGpuFuture: (futureId: string) => { ok: boolean; message: string };
  exerciseGpuFuture: (futureId: string) => { ok: boolean; message: string };
  pitchFundingRound: (roundId: FundingRoundId) => { ok: boolean; message: string };
  borrowGpuLoan: (amountRmb: number) => { ok: boolean; message: string };
  repayGpuLoan: (amountRmb: number) => { ok: boolean; message: string };
  migrateDatacenterRegion: (region: RegionId) => { ok: boolean; message: string };

  // V7 Mid/Late-Game: 15th Global AI Vendor & Dynamic Negotiation Perks
  launchOwnModel: (params: {
    modelName: string;
    strategy: OwnModelStrategy;
    pricePer1MTokensRmb: number;
  }) => { ok: boolean; message: string };
  updateOwnModelConfig: (patch: {
    modelName?: string;
    strategy?: OwnModelStrategy;
    pricePer1MTokensRmb?: number;
  }) => void;
  recordNegotiationOutcome: (params: {
    target: 'vc_investor' | 'jensen_gpu';
    scoreDelta: number;
    vcDilutionDiscountPct: number;
    jensenExtraDiscountPct: number;
    summary: string;
  }) => void;

  applyLab0Result: (params: {
    temperature: number;
    topP: number;
    maxContextTokens: number;
    protectSystemPrompt: boolean;
    hallucinationRisk: number;
  }) => void;

  applyLab1Result: (params: {
    bpeCharsPerToken: number;
    bpeMergesDone: number;
    miniModelLoss: number;
    miniModelTrainedSteps: number;
  }) => void;

  applyLab2Result: (params: {
    cleanlinessScore: number;
    dedupScore: number;
    poisonLeakCount: number;
    predictedHallucinationRate: number;
    retrainedLoss?: number;
  }) => void;

  applyLab3Result: (params: {
    activeModelSpecId: string;
    activeGpuId: string | null;
    quantization: QuantizationLevel;
    deployContextLength: number;
    deployBatchSize: number;
    isOom: boolean;
    estimatedTps: number;
    switchToLocal: boolean;
  }) => void;

  applyLab4Result: (params: {
    alignmentScore: number;
    thinkingBudgetTokens: number;
    passed: boolean;
  }) => void;

  applyLab5Result: (params: {
    agentConfig: AgentConfig;
    passedCaseIds: string[];
    useLiveApi: boolean;
    liveApiCreds: LiveApiCredentials;
  }) => void;
}

function mergeUnique<T>(existing: T[], incoming: T[]): T[] {
  const set = new Set(existing);
  incoming.forEach((item) => set.add(item));
  return Array.from(set);
}

function resolveMilestone(
  state: GameState,
  questId: string,
  extraLabDone?: LabId
): Partial<GameState> {
  const quest = CRISIS_QUESTS.find((q) => q.id === questId);
  const already = state.resolvedQuestIds.includes(questId);
  const patch: Partial<GameState> = {};

  if (extraLabDone) {
    patch.completedLabs = { ...state.completedLabs, [extraLabDone]: true };
  }
  if (quest && !already) {
    patch.cashRmb = state.cashRmb + quest.bountyRmb;
    patch.computeCredits = state.computeCredits + quest.creditsBonus;
    patch.reputation = Math.min(100, state.reputation + quest.reputationBonus);
    patch.resolvedQuestIds = [...state.resolvedQuestIds, questId];
    if (state.activeCrisisModalId === questId) {
      patch.activeCrisisModalId = null;
    }
  }
  return patch;
}

const safeMemoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function getSafeStorage(): StateStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Fallback to memory storage
  }
  return safeMemoryStorage;
}

export const useGameStore = create<GameState & GameActions>()(
  persist(
    (set, get) => ({
      ...createInitialGameState('grad', false),

      startRoute: (route, customName, classroomSandbox = false) => {
        const next = createInitialGameState(route, true);
        if (customName && customName.trim()) {
          next.companyName = customName.trim();
        } else if (classroomSandbox) {
          next.companyName = 'AI 科普游学探索号';
        }
        if (classroomSandbox) {
          next.cashRmb = 500000;
          next.computeCredits = 2500;
          next.fixedWeeklyOpsRmb = 0;
          next.endlessMode = true;
          next.maxWeeks = 24;
          next.stack = {
            ...next.stack,
            ownedGpuIds: ['rtx-4090'],
            activeGpuId: 'rtx-4090',
          };
          next.activeCutsceneId = null;
          next.latestToast = {
            id: Date.now(),
            text: '🎓 已进入「自由科普游学模式」：¥50万游学经费 + 2500⚡ + 免费 RTX 4090 + 零破产压力，自由逛遍 14 大厂与 6 大 CS336 实验台！',
            tone: 'emerald',
          };
        } else {
          next.activeCutsceneId = 'prologue';
        }
        next.activeCrisisModalId = null;
        next.sfxMuted = get().sfxMuted;
        next.bgmMuted = get().bgmMuted;
        setSfxMuted(next.sfxMuted);
        setBgmMuted(next.bgmMuted);
        pixelSfx.levelUp();
        set(next);
      },

      resetGame: () => {
        const muted = get().sfxMuted;
        const bMuted = get().bgmMuted;
        set({ ...createInitialGameState('grad', false), sfxMuted: muted, bgmMuted: bMuted });
      },

      continueEndlessMode: () => {
        const state = get();
        pixelSfx.levelUp();
        set({
          endlessMode: true,
          gameOutcome: 'playing',
          pendingWeeklyReportWeek: null,
          maxWeeks: Math.max(state.maxWeeks, state.week + 12),
          latestToast: {
            id: Date.now(),
            text: '♾️ 已进入无尽智算沙盒模式！尽情冲刺 IPO、收购算力集群与 Chatbot Arena #1！',
            tone: 'amber',
          },
        });
      },

      dismissWeeklyReport: () => set({ pendingWeeklyReportWeek: null }),

      toggleSfxMute: () => {
        const nextMuted = !get().sfxMuted;
        setSfxMuted(nextMuted);
        if (!nextMuted) pixelSfx.coin();
        set({ sfxMuted: nextMuted });
      },

      toggleBgmMute: () => {
        const nextMuted = !get().bgmMuted;
        setBgmMuted(nextMuted);
        set({ bgmMuted: nextMuted });
      },

      tickClock: (deltaMinutes) => {
        const state = get();
        if (!state.started || state.activeCutsceneId || state.pendingWeeklyReportWeek !== null) {
          return;
        }
        const nextMin = Math.min(1410, state.timeOfDayMinutes + deltaMinutes);
        if (nextMin !== state.timeOfDayMinutes) {
          set({ timeOfDayMinutes: nextMin });
        }
      },

      waterStudioPlant: () => {
        const state = get();
        if (state.wateredPlantToday) {
          set({
            latestToast: {
              id: Date.now(),
              text: '🌿 窗台绿植今天已经浇过水啦，叶片油亮有精神！',
              tone: 'emerald',
            },
          });
          return;
        }
        pixelSfx.waterPlant();
        const hasHydro = (state.ownedDecorIds ?? []).includes('hydro_greenhouse');
        const staminaGain = hasHydro ? 25 : 12;
        const creditGain = hasHydro ? 30 : 0;
        set({
          wateredPlantToday: true,
          stamina: Math.min(100, state.stamina + staminaGain),
          computeCredits: state.computeCredits + creditGain,
          reputation: Math.min(100, state.reputation + 1),
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 15),
          latestToast: {
            id: Date.now(),
            text: hasHydro
              ? `🪴 给水培温室绿植浇了晨露！专注精力 +${staminaGain} · 生态灵感 +${creditGain}⚡`
              : '🌿 给龟背竹浇了晨露！专注精力 +12 · 心情愉悦（声誉 +1）',
            tone: 'emerald',
          },
        });
      },

      petCompanionBot: () => {
        const state = get();
        const botName = state.botCustomName || '小像素 Bot';
        const botTier = state.botEvolutionTier ?? 1;
        const petCredits = BOT_EVOLUTION_TIERS[botTier].dailyPetCredits;
        pixelSfx.heartUp();
        if (state.pettedBotToday) {
          set({
            latestToast: {
              id: Date.now(),
              text: `♥ ${botName} 开心得转了个圈：“主人，今天也要元气满满哦！”`,
              tone: 'cyan',
            },
          });
          return;
        }
        set({
          pettedBotToday: true,
          stamina: Math.min(100, state.stamina + 10),
          computeCredits: state.computeCredits + petCredits,
          latestToast: {
            id: Date.now(),
            text: `♥ 摸了摸 ${botName} (${BOT_EVOLUTION_TIERS[botTier].name})！精力 +10 · 整理出 +${petCredits}⚡ 算力积分！`,
            tone: 'cyan',
          },
        });
      },

      chatWithFounder: (companyId) => {
        const state = get();
        const prevHearts = state.friendship[companyId] ?? 0;
        const alreadyChatted = state.chattedThisWeekIds.includes(companyId);
        if (alreadyChatted || prevHearts >= 5) {
          return { heartsAfter: prevHearts, gainedHeart: false };
        }
        const nextHearts = Math.min(5, prevHearts + 1);
        pixelSfx.heartUp();
        set({
          friendship: { ...state.friendship, [companyId]: nextHearts },
          chattedThisWeekIds: [...state.chattedThisWeekIds, companyId],
          stamina: Math.max(0, state.stamina - 6),
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 35),
          reputation: Math.min(100, state.reputation + 1),
          latestToast: {
            id: Date.now(),
            text: `♥ 与「${COMPANY_SCENES[companyId].npcName}」深聊一番，好感度升至 ${nextHearts}/5 颗心！`,
            tone: 'amber',
          },
        });
        return { heartsAfter: nextHearts, gainedHeart: true };
      },

      triggerCutscene: (cutsceneId) => {
        set({ activeCutsceneId: cutsceneId });
      },

      finishCutscene: () => {
        const state = get();
        const cid = state.activeCutsceneId;
        if (!cid) return;
        set({
          activeCutsceneId: null,
          seenCutsceneIds: mergeUnique(state.seenCutsceneIds, [cid]),
        });
      },

      sleepInBedToAdvanceWeek: () => {
        pixelSfx.sleepLullaby();
        get().advanceWeek();
      },

      claimTownFestivalReward: () => {
        const state = get();
        const fest = getActiveTownFestival(state.week);
        if (!fest) return { ok: false, message: '本周非庆典周' };
        if (state.claimedFestivalWeeks.includes(state.week)) {
          return { ok: false, message: '本周庆典津贴已领取' };
        }
        pixelSfx.festivalFanfare();
        const nextFriendship = { ...state.friendship };
        for (const hid of fest.hostIds) {
          nextFriendship[hid] = Math.min(5, (nextFriendship[hid] ?? 0) + 1);
        }
        set({
          cashRmb: state.cashRmb + fest.rewardCashRmb,
          computeCredits: state.computeCredits + fest.rewardCredits,
          reputation: Math.min(100, state.reputation + fest.rewardReputation),
          friendship: nextFriendship,
          claimedFestivalWeeks: [...state.claimedFestivalWeeks, state.week],
          latestToast: {
            id: Date.now(),
            text: `🎉 参加「${fest.title}」！现金 +¥${fest.rewardCashRmb.toLocaleString()} · 积分 +${fest.rewardCredits}⚡ · 嘉宾好感全体 ♥+1！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '领取成功' };
      },

      watchCafeCrossover: (crossoverId) => {
        const state = get();
        const scene = CAFE_CROSSOVERS.find((c) => c.id === crossoverId);
        if (!scene) return { ok: false, firstTime: false };
        const firstTime = !state.seenCafeCrossoverIds.includes(crossoverId);
        if (!firstTime) return { ok: true, firstTime: false };
        pixelSfx.heartUp();
        const [p1, p2] = scene.participants;
        set({
          computeCredits: state.computeCredits + scene.rewardCredits,
          friendship: {
            ...state.friendship,
            [p1]: Math.min(5, (state.friendship[p1] ?? 0) + 1),
            [p2]: Math.min(5, (state.friendship[p2] ?? 0) + 1),
          },
          seenCafeCrossoverIds: [...state.seenCafeCrossoverIds, crossoverId],
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 30),
          latestToast: {
            id: Date.now(),
            text: `☕ 旁听咖啡馆夜谈获益匪浅！算力积分 +${scene.rewardCredits}⚡ · 两位掌门人好感 ♥+1！`,
            tone: 'cyan',
          },
        });
        return { ok: true, firstTime: true };
      },

      claimMailboxLetter: (letterId) => {
        const state = get();
        const mail = MAILBOX_LETTERS.find((m) => m.id === letterId);
        if (!mail || !mail.condition(state)) {
          return { ok: false, message: '该信件尚未寄达' };
        }
        if (state.claimedMailIds.includes(letterId)) {
          return { ok: false, message: '信件附件已查收' };
        }
        pixelSfx.letterOpen();
        const nextInv = { ...state.giftInventory };
        if (mail.rewardGiftId) {
          nextInv[mail.rewardGiftId] = (nextInv[mail.rewardGiftId] ?? 0) + 1;
        }
        const rewardParts: string[] = [];
        if (mail.rewardCashRmb) rewardParts.push(`+¥${mail.rewardCashRmb.toLocaleString()}`);
        if (mail.rewardCredits) rewardParts.push(`+${mail.rewardCredits}⚡`);
        if (mail.rewardGiftId) {
          const g = GIFT_BY_ID[mail.rewardGiftId];
          rewardParts.push(`${g.emoji}${g.name} ×1`);
        }
        set({
          cashRmb: state.cashRmb + (mail.rewardCashRmb ?? 0),
          computeCredits: state.computeCredits + (mail.rewardCredits ?? 0),
          giftInventory: nextInv,
          claimedMailIds: [...state.claimedMailIds, letterId],
          latestToast: {
            id: Date.now(),
            text: `📬 已收下「${mail.senderName}」的来信心意：${rewardParts.join(' · ')}`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '已查收' };
      },

      buyGiftAtCafe: (giftId) => {
        const state = get();
        const gift = GIFT_BY_ID[giftId];
        if (!gift) return { ok: false, message: '未找到礼物' };
        if (state.cashRmb < gift.priceRmb) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（需要 ¥${gift.priceRmb}）` };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - gift.priceRmb,
          giftInventory: {
            ...state.giftInventory,
            [giftId]: (state.giftInventory[giftId] ?? 0) + 1,
          },
          latestToast: {
            id: Date.now(),
            text: `🎁 购入「${gift.emoji} ${gift.name}」！去拜访大厂掌门人送礼可快速拉满好感！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '购买成功' };
      },

      drinkCafeEspresso: () => {
        const state = get();
        if (state.cashRmb < CAFE_ESPRESSO_PRICE_RMB) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（需要 ¥${CAFE_ESPRESSO_PRICE_RMB}）` };
        }
        pixelSfx.waterPlant();
        const nextStamina = Math.min(100, state.stamina + CAFE_ESPRESSO_STAMINA);
        set({
          cashRmb: state.cashRmb - CAFE_ESPRESSO_PRICE_RMB,
          stamina: nextStamina,
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 15),
          latestToast: {
            id: Date.now(),
            text: `☕ 喝下一杯星光手冲美式！精力恢复至 ${nextStamina}/100！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '提神成功' };
      },

      giveGiftToFounder: (companyId, giftId) => {
        const state = get();
        const ownedQty = state.giftInventory[giftId] ?? 0;
        const prevHearts = state.friendship[companyId] ?? 0;
        if (ownedQty <= 0) {
          return { ok: false, reactionLine: '背包里没有这件礼物，去星光咖啡馆吧台买一件吧！', heartsAfter: prevHearts };
        }
        if (state.giftedThisWeekIds.includes(companyId)) {
          return {
            ok: false,
            reactionLine: '这周已经送过他礼物啦，下周再来续缘吧！',
            heartsAfter: prevHearts,
          };
        }
        const reaction = evaluateGiftReaction(companyId, giftId);
        const nextHearts = Math.min(5, prevHearts + reaction.heartsDelta);
        const nextInv = { ...state.giftInventory, [giftId]: ownedQty - 1 };
        if ((nextInv[giftId] ?? 0) <= 0) delete nextInv[giftId];

        if (reaction.tier === 'loved') pixelSfx.giftLoved();
        else pixelSfx.heartUp();

        set({
          giftInventory: nextInv,
          friendship: { ...state.friendship, [companyId]: nextHearts },
          giftedThisWeekIds: [...state.giftedThisWeekIds, companyId],
          computeCredits: state.computeCredits + reaction.creditsBonus,
          reputation: Math.min(100, state.reputation + (reaction.tier === 'loved' ? 3 : 1)),
          latestToast: {
            id: Date.now(),
            text:
              reaction.tier === 'loved'
                ? `💖 命中「${COMPANY_SCENES[companyId].npcName}」最爱礼物！好感 +${reaction.heartsDelta}♥ (${nextHearts}/5) · 回赠 +${reaction.creditsBonus}⚡！`
                : `🎁 赠礼成功！好感 +1♥ (${nextHearts}/5) · 回赠 +${reaction.creditsBonus}⚡`,
            tone: reaction.tier === 'loved' ? 'amber' : 'emerald',
          },
        });
        return {
          ok: true,
          tier: reaction.tier,
          reactionLine: reaction.reactionLine,
          heartsAfter: nextHearts,
        };
      },

      recordQuizAnswer: (questionId, rewardCredits) => {
        const state = get();
        if (state.answeredQuizIds.includes(questionId)) {
          return { firstTime: false };
        }
        pixelSfx.coin();
        set({
          answeredQuizIds: [...state.answeredQuizIds, questionId],
          computeCredits: state.computeCredits + rewardCredits,
          reputation: Math.min(100, state.reputation + 1),
          latestToast: {
            id: Date.now(),
            text: `🧠 认知辟谣闯关答对！算力积分 +${rewardCredits}⚡`,
            tone: 'emerald',
          },
        });
        return { firstTime: true };
      },

      completeBulletinCommission: (commissionId) => {
        const state = get();
        const item = BULLETIN_COMMISSIONS.find((b) => b.id === commissionId);
        if (!item) return { ok: false, message: '未找到悬赏委托' };
        const key = `${state.week}:${commissionId}`;
        if ((state.completedBulletinIds ?? []).includes(key)) {
          return { ok: false, message: '本周已完成该公告栏委托' };
        }
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + item.rewardCashRmb,
          computeCredits: state.computeCredits + item.rewardCredits,
          reputation: Math.min(100, state.reputation + item.rewardReputation),
          stamina: Math.max(0, state.stamina - 10),
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 40),
          completedBulletinIds: [...(state.completedBulletinIds ?? []), key],
          latestToast: {
            id: Date.now(),
            text: `📋 完成小镇悬赏「${item.title}」！+¥${item.rewardCashRmb.toLocaleString()} · +${item.rewardCredits}⚡ · 声望 +${item.rewardReputation}`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '交付成功' };
      },

      claimTermPuzzleReward: (puzzleId, cluesRevealed) => {
        const state = get();
        const puzzle = AI_TERM_PUZZLES.find((p) => p.id === puzzleId);
        if (!puzzle) return { ok: false, message: '未找到谜题' };
        const key = `term:${state.week}:${puzzleId}`;
        if ((state.completedBulletinIds ?? []).includes(key)) {
          return { ok: false, message: '本周已破解过该术语谜题' };
        }
        const reward = scoreTermChallengeReward(cluesRevealed);
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + reward.cashRmb,
          computeCredits: state.computeCredits + reward.credits,
          reputation: Math.min(100, state.reputation + 1),
          completedBulletinIds: [...(state.completedBulletinIds ?? []), key],
          latestToast: {
            id: Date.now(),
            text: `🧩 猜中「${puzzle.answer}」！${reward.rankLabel} +¥${reward.cashRmb} · +${reward.credits}⚡`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '破谜领奖成功' };
      },

      claimGpuCoolingReward: (tokensServedK) => {
        const state = get();
        const key = `cool:${state.week}`;
        if ((state.completedBulletinIds ?? []).includes(key)) {
          return { ok: false, message: '本周已领取机房液冷运维津贴' };
        }
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + 1200,
          computeCredits: state.computeCredits + 90,
          reputation: Math.min(100, state.reputation + 1),
          completedBulletinIds: [...(state.completedBulletinIds ?? []), key],
          latestToast: {
            id: Date.now(),
            text: `❄️ 机房运维保卫战大捷（稳态输出 ${tokensServedK}K Tok）！赢得 +¥1,200 · +90⚡ 津贴！`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '领取成功' };
      },

      buyStudioDecor: (decorId) => {
        const state = get();
        const item = STUDIO_DECOR_CATALOG.find((d) => d.id === decorId);
        if (!item) return { ok: false, message: '未找到装潢物品' };
        if ((state.ownedDecorIds ?? []).includes(decorId)) {
          return { ok: false, message: '已购入该基地装潢' };
        }
        if (state.cashRmb < item.priceRmb) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（需 ¥${item.priceRmb.toLocaleString()}）` };
        }
        pixelSfx.giftLoved();
        set({
          cashRmb: state.cashRmb - item.priceRmb,
          ownedDecorIds: [...(state.ownedDecorIds ?? []), decorId],
          reputation: Math.min(100, state.reputation + 2),
          latestToast: {
            id: Date.now(),
            text: `🏡 已为温馨小窝添置「${item.emoji} ${item.name}」！效果已永久激活！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '添置成功' };
      },

      evolveCompanionBot: () => {
        const state = get();
        const curr = state.botEvolutionTier ?? 1;
        if (curr >= 3) return { ok: false, message: '已达最高星辰奇点形态' };
        const nextTier = (curr + 1) as 2 | 3;
        const spec = BOT_EVOLUTION_TIERS[nextTier];
        if (state.cashRmb < spec.upgradeCostRmb) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（升级需 ¥${spec.upgradeCostRmb.toLocaleString()}）` };
        }
        pixelSfx.festivalFanfare();
        set({
          cashRmb: state.cashRmb - spec.upgradeCostRmb,
          botEvolutionTier: nextTier,
          reputation: Math.min(100, state.reputation + 4),
          latestToast: {
            id: Date.now(),
            text: `✨ ${state.botCustomName || '小像素 Bot'} 成功进化为「${spec.name}」！每日抚摸 +${spec.dailyPetCredits}⚡ · 每周自动创收 +¥${spec.weeklyAutoIncomeRmb}！`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '进化成功' };
      },

      renameCompanionBot: (name) => {
        const clean = name.trim().slice(0, 12);
        if (!clean) return;
        pixelSfx.coin();
        set({
          botCustomName: clean,
          latestToast: {
            id: Date.now(),
            text: `🤖 已将你的 AI 伴侣命名为「${clean}」！`,
            tone: 'cyan',
          },
        });
      },

      petStudioCat: () => {
        const state = get();
        if (!(state.ownedDecorIds ?? []).includes('orange_cat_turing')) return;
        pixelSfx.heartUp();
        if (state.pettedCatToday) {
          set({
            latestToast: {
              id: Date.now(),
              text: '🐱 橘猫「图灵」翻了个肚皮发出呼噜声：“喵呜~”（今天已经撸过啦！）',
              tone: 'amber',
            },
          });
          return;
        }
        set({
          pettedCatToday: true,
          stamina: Math.min(100, state.stamina + 15),
          computeCredits: state.computeCredits + 20,
          latestToast: {
            id: Date.now(),
            text: '🐱 撸了撸胖橘猫「图灵」！瞬间治愈：精力 +15 · 踩键盘敲出 +20⚡！',
            tone: 'amber',
          },
        });
      },

      syncAchievements: () => {
        const state = get();
        if (!state.started) return [];
        const newly = findNewlyUnlockedAchievements(state);
        if (newly.length === 0) return [];
        const totalCredits = newly.reduce((s, a) => s + a.rewardCredits, 0);
        const titles = newly.map((a) => `${a.emoji}「${a.title}」`).join('、');
        pixelSfx.festivalFanfare();
        set({
          unlockedAchievementIds: [
            ...(state.unlockedAchievementIds ?? []),
            ...newly.map((a) => a.id),
          ],
          computeCredits: state.computeCredits + totalCredits,
          latestToast: {
            id: Date.now() + 3,
            text: `🏆 成就解锁：${titles}（奖励 +${totalCredits}⚡）`,
            tone: 'amber',
          },
        });
        return newly.map((a) => a.id);
      },

      resolveMoralDilemma: (dilemmaId, choiceId) => {
        const state = get();
        const ev = MORAL_DILEMMA_EVENTS.find((d) => d.id === dilemmaId);
        if (!ev) return { ok: false, message: '未找到抉择事件' };
        if ((state.resolvedDilemmaIds ?? []).includes(dilemmaId)) {
          return { ok: false, message: '已处理该抉择' };
        }
        const choice = ev.choices.find((c) => c.id === choiceId);
        if (!choice) return { ok: false, message: '无效选项' };

        const nextFriendship = { ...state.friendship };
        for (const cid of choice.heartBoostIds ?? []) {
          nextFriendship[cid] = Math.min(5, (nextFriendship[cid] ?? 0) + 1);
        }
        if (choice.reputationDelta >= 0) pixelSfx.giftLoved();
        else pixelSfx.coin();

        set({
          cashRmb: state.cashRmb + choice.cashDelta,
          computeCredits: state.computeCredits + choice.creditsDelta,
          reputation: Math.max(0, Math.min(100, state.reputation + choice.reputationDelta)),
          friendship: nextFriendship,
          resolvedDilemmaIds: [...(state.resolvedDilemmaIds ?? []), dilemmaId],
          latestToast: {
            id: Date.now(),
            text: `${ev.emoji} 已做出关键抉择：${choice.label}`,
            tone: choice.reputationDelta >= 0 ? 'emerald' : 'amber',
          },
        });
        return { ok: true, message: '已记录抉择' };
      },

      solveArenaBattle: (caseId) => {
        const state = get();
        const item = ARENA_BATTLE_CASES.find((c) => c.id === caseId);
        if (!item) return { ok: false, message: '未找到盲测场次' };
        if ((state.solvedArenaIds ?? []).includes(caseId)) {
          return { ok: false, message: '该场盲测已通关' };
        }
        pixelSfx.levelUp();
        const nextOwnModel = state.market.ownModel.launched
          ? {
              ...state.market.ownModel,
              arenaElo: state.market.ownModel.arenaElo + 12,
            }
          : state.market.ownModel;
        set({
          cashRmb: state.cashRmb + item.rewardCashRmb,
          computeCredits: state.computeCredits + item.rewardCredits,
          reputation: Math.min(100, state.reputation + 2),
          solvedArenaIds: [...(state.solvedArenaIds ?? []), caseId],
          market: { ...state.market, ownModel: nextOwnModel },
          latestToast: {
            id: Date.now(),
            text: `⚔️ 盲测裁决精准！+¥${item.rewardCashRmb} · +${item.rewardCredits}⚡${
              state.market.ownModel.launched ? ' · 自研模型 Arena Elo +12！' : ''
            }`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '裁决通关' };
      },

      importSaveState: (raw) => {
        if (!raw || typeof raw !== 'object' || typeof raw.week !== 'number' || typeof raw.cashRmb !== 'number') {
          return { ok: false, message: '存档 JSON 格式无效（缺少核心字段）' };
        }
        const base = createInitialGameState(raw.route === 'enterprise' ? 'enterprise' : 'grad', true);
        const fallbackMarket = createInitialVirtualMarket();
        const mergedMarket = raw.market?.companies
          ? {
              ...fallbackMarket,
              ...raw.market,
              shortPositions: raw.market.shortPositions ?? {},
              gpuFutures: raw.market.gpuFutures ?? [],
              datacenterRegion: raw.market.datacenterRegion ?? 'east',
              capital: { ...fallbackMarket.capital, ...(raw.market.capital ?? {}) },
              ownModel: { ...fallbackMarket.ownModel, ...(raw.market.ownModel ?? {}) },
              negotiation: { ...fallbackMarket.negotiation, ...(raw.market.negotiation ?? {}) },
            }
          : fallbackMarket;
        pixelSfx.levelUp();
        set({
          ...base,
          ...raw,
          started: true,
          activeView: 'world',
          pendingWeeklyReportWeek: null,
          activeCutsceneId: null,
          claimedMailIds: raw.claimedMailIds ?? [],
          giftInventory: raw.giftInventory ?? {},
          giftedThisWeekIds: raw.giftedThisWeekIds ?? [],
          answeredQuizIds: raw.answeredQuizIds ?? [],
          completedBulletinIds: raw.completedBulletinIds ?? [],
          ownedDecorIds: raw.ownedDecorIds ?? [],
          botEvolutionTier: raw.botEvolutionTier ?? 1,
          botCustomName: raw.botCustomName ?? '小像素 Bot',
          pettedCatToday: false,
          unlockedAchievementIds: raw.unlockedAchievementIds ?? [],
          resolvedDilemmaIds: raw.resolvedDilemmaIds ?? [],
          solvedArenaIds: raw.solvedArenaIds ?? [],
          claimedFestivalWeeks: raw.claimedFestivalWeeks ?? [],
          seenCafeCrossoverIds: raw.seenCafeCrossoverIds ?? [],
          market: mergedMarket,
          latestToast: {
            id: Date.now(),
            text: `💾 已成功恢复第 ${raw.week} 周存档「${raw.companyName ?? base.companyName}」！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '导入成功' };
      },

      setActiveView: (view) => {
        pixelSfx.door();
        set({ activeView: view });
      },

      enterScene: (scene) => {
        const state = get();
        if (state.currentScene !== scene) pixelSfx.door();
        set({
          activeView: 'world',
          currentScene: scene,
          visitedSceneIds: mergeUnique(state.visitedSceneIds, [scene]),
        });
      },

      dismissCrisisModal: () => set({ activeCrisisModalId: null }),

      advanceWeek: () => {
        const current = get();
        const next = advanceWeekPure(current);
        const lastReport = next.financialHistory[next.financialHistory.length - 1];
        if (lastReport) {
          if (lastReport.netProfitRmb >= 0) pixelSfx.coin();
          else pixelSfx.error();
        }
        set({
          ...next,
          latestToast: lastReport
            ? {
                id: Date.now(),
                text: `第 ${lastReport.week} 周结算：净利 ${lastReport.netProfitRmb >= 0 ? '+' : ''}¥${lastReport.netProfitRmb.toLocaleString()}${
                  lastReport.creditsSavedRmb > 0 ? `（算力积分抵扣 ¥${lastReport.creditsSavedRmb}）` : ''
                }`,
                tone: lastReport.netProfitRmb >= 0 ? 'amber' : 'rose',
              }
            : null,
        });
      },

      completeAppTask: (companyId) => {
        const state = get();
        const company = COMPANY_SCENES[companyId];
        if (!company) return;
        const task = company.appTask;
        if (state.completedAppTaskIds.includes(task.id)) return;

        pixelSfx.coin();
        const nextCompleted = [...state.completedAppTaskIds, task.id];
        let milestonePatch: Partial<GameState> = {};

        if (
          (companyId === 'openai' || companyId === 'deepseek' || nextCompleted.length >= 2) &&
          !state.resolvedQuestIds.includes('quest-explore-first')
        ) {
          milestonePatch = resolveMilestone(state, 'quest-explore-first');
        }

        const nextStack = { ...state.stack };
        if (companyId === 'openai' && nextStack.temperature > 0.7) {
          nextStack.temperature = 0.65;
          nextStack.protectSystemPrompt = true;
        } else if (companyId === 'anthropic') {
          nextStack.ragEnabled = true;
          nextStack.dataHallucinationBase = Math.max(0.08, nextStack.dataHallucinationBase - 0.06);
        } else if (companyId === 'kimi') {
          nextStack.maxContextTokens = Math.max(nextStack.maxContextTokens, 200);
          nextStack.protectSystemPrompt = true;
        } else if (companyId === 'minimax') {
          nextStack.alignmentScore = Math.max(nextStack.alignmentScore, 65);
        } else if (companyId === 'stepfun') {
          nextStack.thinkingBudgetTokens = Math.max(nextStack.thinkingBudgetTokens, 128);
        }

        const baseCash = milestonePatch.cashRmb ?? state.cashRmb;
        const baseCredits = milestonePatch.computeCredits ?? state.computeCredits;
        const baseRep = milestonePatch.reputation ?? state.reputation;
        const prevHearts = state.friendship[companyId] ?? 0;
        const memento = OFFICE_MEMENTOS[companyId];
        const triggerAct1 =
          state.completedAppTaskIds.length === 0 && !state.seenCutsceneIds.includes('act1_first_smile');

        set({
          ...milestonePatch,
          cashRmb: baseCash + task.rewardCashRmb,
          computeCredits: baseCredits + task.rewardCredits,
          reputation: Math.min(100, baseRep + task.rewardReputation),
          completedAppTaskIds: nextCompleted,
          unlockedMementos: mergeUnique(state.unlockedMementos, [companyId]),
          friendship: { ...state.friendship, [companyId]: Math.min(5, prevHearts + 1) },
          activeCutsceneId: triggerAct1 ? 'act1_first_smile' : state.activeCutsceneId,
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 60),
          stamina: Math.max(0, state.stamina - 12),
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, task.unlockCodexIds),
          stack: nextStack,
          latestToast: {
            id: Date.now(),
            text: `完成「${company.shortName}」委托！+¥${task.rewardCashRmb.toLocaleString()} · +${task.rewardCredits}⚡ · 获赠纪念品「${memento.name}」！`,
            tone: 'emerald',
          },
        });
      },

      claimCompanyPerk: (companyId) => {
        const state = get();
        const company = COMPANY_SCENES[companyId];
        if (!company?.perk) return;
        const perk = company.perk;
        if (state.claimedPerkIds.includes(perk.id)) return;

        pixelSfx.coin();
        const nextStack = { ...state.stack };
        const nextCredits = state.computeCredits + (perk.creditsAmount ?? 0);
        let nextOpenModels = [...state.ownedOpenModels];
        const extraCodex: string[] = [];

        if (perk.openWeightName) {
          nextOpenModels = mergeUnique(nextOpenModels, [perk.openWeightName]);
          if (perk.modelSpecId) {
            nextStack.activeModelSpecId = perk.modelSpecId;
          }
        }
        if (perk.apiDiscountPct) {
          nextStack.apiDiscountPct = Math.min(55, nextStack.apiDiscountPct + perk.apiDiscountPct);
        }
        if (perk.kind === 'safety_shield') {
          nextStack.dataHallucinationBase = Math.max(0.07, nextStack.dataHallucinationBase - 0.04);
          extraCodex.push('mcp_protocol');
        }
        if (perk.kind === 'agent_boost') {
          nextStack.agentConfig = {
            ...nextStack.agentConfig,
            enabledTools: mergeUnique(nextStack.agentConfig.enabledTools, [
              'search_kb',
              'calc_quote',
            ]),
            maxSteps: Math.max(nextStack.agentConfig.maxSteps, 4),
          };
        }

        set({
          computeCredits: nextCredits,
          ownedOpenModels: nextOpenModels,
          claimedPerkIds: [...state.claimedPerkIds, perk.id],
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, extraCodex),
          stack: nextStack,
          latestToast: {
            id: Date.now(),
            text: `已领取「${company.shortName}」专属福利：${perk.label}`,
            tone: 'cyan',
          },
        });
      },

      buyGpuAtJensenShop: (gpuId, creditsToSpend) => {
        const state = get();
        const gpu = GPU_CLUSTERS.find((g) => g.id === gpuId);
        if (!gpu) return { ok: false, message: '未找到该型号显卡' };

        if (state.stack.ownedGpuIds.includes(gpuId)) {
          const model = MODEL_SPECS.find((m) => m.id === state.stack.activeModelSpecId) ?? MODEL_SPECS[1];
          const check = calculateVramBreakdown({
            model,
            gpu,
            quantization: state.stack.quantization,
            contextLength: state.stack.deployContextLength,
            batchSize: state.stack.deployBatchSize,
            cloudApiPricePer1MTokensRmb: getEffectiveCloudApiPrice(state.stack, state.week),
            weeklyMillionTokens: 40,
          });
          pixelSfx.door();
          set({
            stack: {
              ...state.stack,
              activeGpuId: gpuId,
              deployMode: 'local_gpu',
              isOom: check.isOom,
              estimatedTps: check.estimatedTps,
            },
            latestToast: { id: Date.now(), text: `机柜已切换至 ${gpu.name}`, tone: 'cyan' },
          });
          return { ok: true, message: '已切换显卡' };
        }

        const evt = pickWeeklyIndustryEvent(state.week);
        const safeCredits = Math.min(state.computeCredits, Math.max(0, creditsToSpend));
        const liveGpuMult =
          state.market?.gpuSpotMultiplier ?? (evt ? evt.gpuShopMultiplier : 1.0);
        const negotiatedExtraPct = state.market?.negotiation?.jensenExtraDiscountPct ?? 0;
        const quote = calculateJensenGpuQuote(
          gpu.purchaseCostRmb,
          safeCredits,
          state.gpuDiscountUnlocked,
          liveGpuMult,
          negotiatedExtraPct
        );

        if (state.cashRmb < quote.finalCashRmb) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `现金还差 ¥${(quote.finalCashRmb - state.cashRmb).toLocaleString()}！去三大街区做任务赚现金和算力积分吧！`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '现金不足' };
        }

        const nextQuant: QuantizationLevel =
          gpu.vramGB <= 24 && state.stack.quantization === 'FP16' ? 'INT4' : state.stack.quantization;
        const model = MODEL_SPECS.find((m) => m.id === state.stack.activeModelSpecId) ?? MODEL_SPECS[1];
        const vramCheck = calculateVramBreakdown({
          model,
          gpu,
          quantization: nextQuant,
          contextLength: state.stack.deployContextLength,
          batchSize: state.stack.deployBatchSize,
          cloudApiPricePer1MTokensRmb: getEffectiveCloudApiPrice(state.stack, state.week),
          weeklyMillionTokens: 50,
        });

        pixelSfx.levelUp();
        const milestonePatch = resolveMilestone(state, 'quest-buy-gpu');
        const cashBase = milestonePatch.cashRmb ?? state.cashRmb;
        const creditBase = milestonePatch.computeCredits ?? state.computeCredits;
        const shouldPlayFirstGpuScene =
          state.stack.ownedGpuIds.length === 0 && !state.seenCutsceneIds.includes('first_gpu');

        set({
          ...milestonePatch,
          cashRmb: cashBase - quote.finalCashRmb,
          computeCredits: creditBase - quote.usableCredits,
          activeCutsceneId: shouldPlayFirstGpuScene ? 'first_gpu' : state.activeCutsceneId,
          stack: {
            ...state.stack,
            ownedGpuIds: [...state.stack.ownedGpuIds, gpuId],
            activeGpuId: gpuId,
            deployMode: 'local_gpu',
            quantization: nextQuant,
            isOom: vramCheck.isOom,
            estimatedTps: vramCheck.estimatedTps,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ['vram_kvcache', 'quantization']),
          latestToast: {
            id: Date.now(),
            text: `老黄发货啦！${gpu.name} 已装入基地机柜（消耗 ¥${quote.finalCashRmb.toLocaleString()} + ${quote.usableCredits}⚡积分）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '采购成功' };
      },

      toggleContract: (contractId) => {
        const state = get();
        const contract = CONTRACT_CATALOG.find((c) => c.id === contractId);
        if (!contract) return;

        if (state.activeContractIds.includes(contractId)) {
          set({
            activeContractIds: state.activeContractIds.filter((id) => id !== contractId),
            latestToast: { id: Date.now(), text: `已暂停合同：${contract.title}`, tone: 'cyan' },
          });
          return;
        }

        if (contract.requiresAppTaskId && !state.completedAppTaskIds.includes(contract.requiresAppTaskId)) {
          pixelSfx.error();
          const needName =
            contract.requiresAppTaskId === 'app-minimax-alignment'
              ? '先锋区「海螺音影梦工坊」'
              : '东区「月之暗面咖啡馆」';
          set({
            latestToast: {
              id: Date.now(),
              text: `签约受阻：请先去${needName}完成对应应用层实战任务！`,
              tone: 'rose',
            },
          });
          return;
        }
        if (contract.requiresCleanData && !state.completedLabs.lab2) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '签约受阻：客户要求先通过「宪章书房 · Lab 2 语料净化槽」验收！',
              tone: 'rose',
            },
          });
          return;
        }
        if (contract.requiresPrivateDeploy && (state.stack.deployMode !== 'local_gpu' || state.stack.isOom)) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '签约受阻：请先去「绿厂算力大厦」找皮衣老黄买卡并切换至无 OOM 本地部署！',
              tone: 'rose',
            },
          });
          return;
        }
        if (contract.requiresAgentPassed && !state.completedLabs.lab5) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '签约受阻：请先在基地或「智谱研究院」通关 Lab 5 Agent 实战沙盒！',
              tone: 'rose',
            },
          });
          return;
        }

        pixelSfx.coin();
        set({
          activeContractIds: [...state.activeContractIds, contractId],
          latestToast: {
            id: Date.now(),
            text: `签约成功：${contract.title}（+¥${contract.weeklyRevenueRmb.toLocaleString()}/周）`,
            tone: 'emerald',
          },
        });
      },

      setDeployMode: (mode) => {
        const state = get();
        if (mode === 'local_gpu' && state.stack.ownedGpuIds.length === 0) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '基地还没有显卡！先去西区「绿厂算力大厦」找皮衣老黄用积分抵扣买一张 4090 吧！',
              tone: 'rose',
            },
          });
          return;
        }
        pixelSfx.door();
        set({
          stack: {
            ...state.stack,
            deployMode: mode,
            activeGpuId: state.stack.activeGpuId ?? state.stack.ownedGpuIds[0] ?? null,
          },
          latestToast: {
            id: Date.now(),
            text: mode === 'local_gpu' ? '已切换至本地显卡私有化推理！' : '已切换回云端 API 弹性计费模式',
            tone: 'cyan',
          },
        });
      },

      unlockCodex: (ids) => {
        const state = get();
        set({ unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ids) });
      },

      setApiProvider: (providerId) => {
        const state = get();
        const provider = state.market.apiProviders.find((p) => p.id === providerId);
        if (!provider) return;
        pixelSfx.door();
        set({
          market: {
            ...state.market,
            activeApiProviderId: providerId,
          },
          latestToast: {
            id: Date.now(),
            text: `API 路由已切换至「${provider.name}」（现货 ¥${provider.spotPricePer1MTokensRmb}/1M Tok）`,
            tone: 'cyan',
          },
        });
      },

      toggleLeaseIdleGpu: () => {
        const state = get();
        if (state.stack.ownedGpuIds.length === 0) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '机柜里还没有自有显卡，先去绿厂找皮衣老黄买一张卡再并网出租吧！',
              tone: 'rose',
            },
          });
          return;
        }
        const nextVal = !state.market.leaseIdleGpu;
        pixelSfx.coin();
        set({
          market: {
            ...state.market,
            leaseIdleGpu: nextVal,
          },
          latestToast: {
            id: Date.now(),
            text: nextVal
              ? '⚡ 已开启闲置算力并网出租！每周按全球算力现货价自动结算出租收益'
              : '已暂停闲置算力并网出租',
            tone: nextVal ? 'emerald' : 'cyan',
          },
        });
      },

      sellOwnedGpu: (gpuId) => {
        const state = get();
        if (!state.stack.ownedGpuIds.includes(gpuId)) {
          return { ok: false, message: '未持有该显卡' };
        }
        const quote = state.market.gpuQuotes.find((q) => q.gpuId === gpuId);
        const resale = quote?.resaleValueRmb ?? 10000;
        const remaining = state.stack.ownedGpuIds.filter((id) => id !== gpuId);
        const nextActiveGpu =
          state.stack.activeGpuId === gpuId ? remaining[0] ?? null : state.stack.activeGpuId;
        const nextDeployMode =
          remaining.length === 0 ? 'cloud_api' : state.stack.deployMode;

        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + resale,
          stack: {
            ...state.stack,
            ownedGpuIds: remaining,
            activeGpuId: nextActiveGpu,
            deployMode: nextDeployMode,
            isOom: remaining.length === 0 ? false : state.stack.isOom,
          },
          latestToast: {
            id: Date.now(),
            text: `已在二手算力交易所变现 ${quote?.name ?? gpuId}，回笼现金 +¥${resale.toLocaleString()}！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '变现成功' };
      },

      buyCompanyShares: (companyId, shares) => {
        const state = get();
        const qty = Math.max(1, Math.floor(shares));
        const asset = state.market.companies[companyId];
        if (!asset) return { ok: false, message: '未找到标的' };
        const gross = asset.sharePriceRmb * qty;
        const fee = Math.max(1, Math.round(gross * MARKET_TX_FEE_RATE));
        const totalCost = gross + fee;
        if (state.cashRmb < totalCost) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `资金不足：买入 ${qty} 股 ${asset.ticker} 需 ¥${totalCost.toLocaleString()}（含 0.2% 手续费）`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '资金不足' };
        }
        const prevHolding = state.market.portfolio[companyId] ?? { shares: 0, avgCostRmb: 0 };
        const nextShares = prevHolding.shares + qty;
        const nextAvgCost = Number(
          ((prevHolding.shares * prevHolding.avgCostRmb + totalCost) / nextShares).toFixed(2)
        );
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - totalCost,
          market: {
            ...state.market,
            portfolio: {
              ...state.market.portfolio,
              [companyId]: { shares: nextShares, avgCostRmb: nextAvgCost },
            },
          },
          latestToast: {
            id: Date.now(),
            text: `买入 ${asset.ticker} (${asset.name}) ×${qty} 股，成交价 ¥${asset.sharePriceRmb}（总计 -¥${totalCost.toLocaleString()}）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '买入成功' };
      },

      sellCompanyShares: (companyId, shares) => {
        const state = get();
        const prevHolding = state.market.portfolio[companyId];
        const asset = state.market.companies[companyId];
        if (!asset || !prevHolding || prevHolding.shares <= 0) {
          return { ok: false, message: '无持仓可卖' };
        }
        const qty = Math.min(prevHolding.shares, Math.max(1, Math.floor(shares)));
        const gross = asset.sharePriceRmb * qty;
        const fee = Math.max(1, Math.round(gross * MARKET_TX_FEE_RATE));
        const netProceeds = gross - fee;
        const realizedPnl = Math.round(netProceeds - prevHolding.avgCostRmb * qty);
        const remainingShares = prevHolding.shares - qty;
        const nextPortfolio = { ...state.market.portfolio };
        if (remainingShares <= 0) {
          delete nextPortfolio[companyId];
        } else {
          nextPortfolio[companyId] = { ...prevHolding, shares: remainingShares };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + netProceeds,
          market: {
            ...state.market,
            portfolio: nextPortfolio,
            realizedTradingProfitRmb: state.market.realizedTradingProfitRmb + realizedPnl,
          },
          latestToast: {
            id: Date.now(),
            text: `卖出 ${asset.ticker} ×${qty} 股回款 +¥${netProceeds.toLocaleString()}（本笔盈亏 ${realizedPnl >= 0 ? '+' : ''}¥${realizedPnl.toLocaleString()}）`,
            tone: realizedPnl >= 0 ? 'amber' : 'rose',
          },
        });
        return { ok: true, message: '卖出成功' };
      },

      buyAiEtfBasket: (etfId, budgetRmb) => {
        const state = get();
        const plan = planEtfBasketPurchase(state.market, etfId, budgetRmb);
        if (!plan.ok || !plan.etf) {
          pixelSfx.error();
          set({ latestToast: { id: Date.now(), text: plan.message, tone: 'rose' } });
          return { ok: false, message: plan.message };
        }
        if (state.cashRmb < plan.totalCostRmb) {
          pixelSfx.error();
          const msg = `现金不足：申购 ${plan.etf.name} 需 ¥${plan.totalCostRmb.toLocaleString()}`;
          set({ latestToast: { id: Date.now(), text: msg, tone: 'rose' } });
          return { ok: false, message: msg };
        }
        const nextPortfolio = { ...state.market.portfolio };
        for (const ord of plan.orders) {
          const prev = nextPortfolio[ord.companyId];
          const prevShares = prev?.shares ?? 0;
          const nextShares = prevShares + ord.shares;
          const totalCost = prevShares * (prev?.avgCostRmb ?? 0) + ord.grossRmb;
          nextPortfolio[ord.companyId] = {
            shares: nextShares,
            avgCostRmb: Number((totalCost / nextShares).toFixed(2)),
          };
        }
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb - plan.totalCostRmb,
          market: {
            ...state.market,
            portfolio: nextPortfolio,
          },
          latestToast: {
            id: Date.now(),
            text: `🧺 一键申购「${plan.etf.name}」(${plan.etf.ticker}) 成功！配置 ${plan.orders.length} 家成分股共 ${plan.totalShares} 股，实付 ¥${plan.totalCostRmb.toLocaleString()}`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: plan.message };
      },

      shortCompanyShares: (companyId, shares) => {
        const state = get();
        const qty = Math.max(1, Math.floor(shares));
        const asset = state.market.companies[companyId];
        if (!asset) return { ok: false, message: '未找到标的' };
        const collateralNeeded = asset.sharePriceRmb * qty;
        const fee = Math.max(1, Math.round(collateralNeeded * MARKET_TX_FEE_RATE));
        const totalRequired = collateralNeeded + fee;
        if (state.cashRmb < totalRequired) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `保证金不足：融券做空 ${qty} 股 ${asset.ticker} 需全额冻结 ¥${totalRequired.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '保证金不足' };
        }
        const prev = state.market.shortPositions[companyId];
        const nextShares = (prev?.shares ?? 0) + qty;
        const nextCollateral = (prev?.collateralRmb ?? 0) + collateralNeeded;
        const nextEntry = Number((nextCollateral / nextShares).toFixed(2));
        pixelSfx.door();
        set({
          cashRmb: state.cashRmb - totalRequired,
          market: {
            ...state.market,
            shortPositions: {
              ...state.market.shortPositions,
              [companyId]: {
                shares: nextShares,
                entryPriceRmb: nextEntry,
                collateralRmb: nextCollateral,
              },
            },
          },
          latestToast: {
            id: Date.now(),
            text: `做空建仓 ${asset.ticker} ×${qty} 股（均价 ¥${asset.sharePriceRmb}，冻结保证金 ¥${collateralNeeded.toLocaleString()}）`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '做空建仓成功' };
      },

      coverShortShares: (companyId, shares) => {
        const state = get();
        const pos = state.market.shortPositions[companyId];
        const asset = state.market.companies[companyId];
        if (!asset || !pos || pos.shares <= 0) {
          return { ok: false, message: '无空单可平' };
        }
        const qty = Math.min(pos.shares, Math.max(1, Math.floor(shares)));
        const proportion = qty / pos.shares;
        const releasedCollateral = Math.round(pos.collateralRmb * proportion);
        const grossPnl = Math.round((pos.entryPriceRmb - asset.sharePriceRmb) * qty);
        const fee = Math.max(1, Math.round(asset.sharePriceRmb * qty * MARKET_TX_FEE_RATE));
        const netPnl = grossPnl - fee;
        const payout = Math.max(0, releasedCollateral + netPnl);

        const remainingShares = pos.shares - qty;
        const nextShorts = { ...state.market.shortPositions };
        if (remainingShares <= 0) {
          delete nextShorts[companyId];
        } else {
          nextShorts[companyId] = {
            ...pos,
            shares: remainingShares,
            collateralRmb: pos.collateralRmb - releasedCollateral,
          };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + payout,
          market: {
            ...state.market,
            shortPositions: nextShorts,
            realizedTradingProfitRmb: state.market.realizedTradingProfitRmb + netPnl,
          },
          latestToast: {
            id: Date.now(),
            text: `平空 ${asset.ticker} ×${qty} 股，释放资金 +¥${payout.toLocaleString()}（净盈亏 ${netPnl >= 0 ? '+' : ''}¥${netPnl.toLocaleString()}）`,
            tone: netPnl >= 0 ? 'emerald' : 'rose',
          },
        });
        return { ok: true, message: '平空成功' };
      },

      openGpuFuture: (gpuId, contracts) => {
        const state = get();
        const qty = Math.max(1, Math.floor(contracts));
        const quote = state.market.gpuQuotes.find((g) => g.gpuId === gpuId);
        if (!quote) return { ok: false, message: '未找到显卡合约' };
        const notional = quote.spotPriceRmb * qty;
        const margin = Math.round(notional * GPU_FUTURE_MARGIN_RATE);
        const fee = Math.max(20, Math.round(notional * MARKET_TX_FEE_RATE));
        const totalUpfront = margin + fee;
        if (state.cashRmb < totalUpfront) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `保证金不足：开仓 ${quote.name} ×${qty} 手需 25% 保证金 ¥${totalUpfront.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '保证金不足' };
        }
        const contract = {
          id: `fut-${gpuId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          gpuId,
          gpuName: quote.name,
          contracts: qty,
          strikePriceRmb: quote.spotPriceRmb,
          marginLockedRmb: margin,
          openedWeek: state.week,
          expiryWeek: Math.min(state.maxWeeks + 1, state.week + 4),
        };
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - totalUpfront,
          market: {
            ...state.market,
            gpuFutures: [...state.market.gpuFutures, contract],
          },
          latestToast: {
            id: Date.now(),
            text: `📜 算力期货开仓成功：锁价 ¥${quote.spotPriceRmb.toLocaleString()} 买多 ${quote.name} ×${qty} 手（保证金 ¥${margin.toLocaleString()}）`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '期货开仓成功' };
      },

      closeGpuFuture: (futureId) => {
        const state = get();
        const fut = state.market.gpuFutures.find((f) => f.id === futureId);
        if (!fut) return { ok: false, message: '未找到期货合约' };
        const quote = state.market.gpuQuotes.find((g) => g.gpuId === fut.gpuId);
        const spot = quote?.spotPriceRmb ?? fut.strikePriceRmb;
        const pnl = Math.round((spot - fut.strikePriceRmb) * fut.contracts);
        const payout = Math.max(0, fut.marginLockedRmb + pnl);
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + payout,
          market: {
            ...state.market,
            gpuFutures: state.market.gpuFutures.filter((f) => f.id !== futureId),
            realizedTradingProfitRmb: state.market.realizedTradingProfitRmb + pnl,
          },
          latestToast: {
            id: Date.now(),
            text: `算力期货平仓：返还 ¥${payout.toLocaleString()}（盈亏 ${pnl >= 0 ? '+' : ''}¥${pnl.toLocaleString()}）`,
            tone: pnl >= 0 ? 'emerald' : 'rose',
          },
        });
        return { ok: true, message: '平仓成功' };
      },

      exerciseGpuFuture: (futureId) => {
        const state = get();
        const fut = state.market.gpuFutures.find((f) => f.id === futureId);
        if (!fut) return { ok: false, message: '未找到期货合约' };
        const gpu = GPU_CLUSTERS.find((g) => g.id === fut.gpuId);
        if (!gpu) return { ok: false, message: '无效显卡' };
        if (state.stack.ownedGpuIds.includes(fut.gpuId)) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '机柜已拥有该型号显卡，建议点击「现金平仓」赚取价差！',
              tone: 'amber',
            },
          });
          return { ok: false, message: '已持有该显卡' };
        }
        const remainingBalance = Math.max(0, fut.strikePriceRmb - fut.marginLockedRmb);
        if (state.cashRmb < remainingBalance) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `行权尾款不足：按锁定价 ¥${fut.strikePriceRmb.toLocaleString()} 提货还需补齐 ¥${remainingBalance.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '尾款不足' };
        }
        const nextQuant: QuantizationLevel =
          gpu.vramGB <= 24 && state.stack.quantization === 'FP16' ? 'INT4' : state.stack.quantization;
        const model = MODEL_SPECS.find((m) => m.id === state.stack.activeModelSpecId) ?? MODEL_SPECS[1];
        const vramCheck = calculateVramBreakdown({
          model,
          gpu,
          quantization: nextQuant,
          contextLength: state.stack.deployContextLength,
          batchSize: state.stack.deployBatchSize,
          cloudApiPricePer1MTokensRmb: getEffectiveCloudApiPrice(state.stack, state.week, state.market),
          weeklyMillionTokens: 50,
        });
        const milestonePatch = resolveMilestone(state, 'quest-buy-gpu');
        const cashBase = milestonePatch.cashRmb ?? state.cashRmb;
        pixelSfx.levelUp();
        set({
          ...milestonePatch,
          cashRmb: cashBase - remainingBalance,
          stack: {
            ...state.stack,
            ownedGpuIds: [...state.stack.ownedGpuIds, fut.gpuId],
            activeGpuId: fut.gpuId,
            deployMode: 'local_gpu',
            quantization: nextQuant,
            isOom: vramCheck.isOom,
            estimatedTps: vramCheck.estimatedTps,
          },
          market: {
            ...state.market,
            gpuFutures: state.market.gpuFutures.filter((f) => f.id !== futureId),
          },
          latestToast: {
            id: Date.now(),
            text: `🎉 期货实物交割成功！无视现货涨价，按锁定价 ¥${fut.strikePriceRmb.toLocaleString()} 提走 ${gpu.name}！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '实物交割成功' };
      },

      pitchFundingRound: (roundId) => {
        const state = get();
        const spec = FUNDING_ROUNDS.find((r) => r.id === roundId);
        if (!spec) return { ok: false, message: '未找到该轮次' };
        if (state.market.capital.completedRounds.includes(roundId)) {
          return { ok: false, message: '该轮次已完成融资' };
        }
        const preview = previewWeeklyEconomics(state);
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const val = computePlayerValuation({
          weeklyRevenueRmb: preview.revenueRmb,
          cashRmb: state.cashRmb,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedTasksCount: state.completedAppTaskIds.length,
          completedLabsCount,
          reputation: state.reputation,
          market: state.market,
        });
        const milestones = state.completedAppTaskIds.length + completedLabsCount;
        if (val.totalValuationRmb < spec.minValuationRmb || milestones < spec.minTasksOrLabs) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `尚未达标：需估值 ≥¥${spec.minValuationRmb.toLocaleString()} 且任务+实验 ≥${spec.minTasksOrLabs}（当前估值 ¥${val.totalValuationRmb.toLocaleString()}，进度 ${milestones}）`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '未达到融资门槛' };
        }
        const negotiatedDilutionCut = state.market.negotiation?.vcDilutionDiscountPct ?? 0;
        const effectiveDilutionPct = Math.max(4, spec.dilutionPct - negotiatedDilutionCut);
        const nextEquity = Math.max(
          20,
          Number(((state.market.capital.founderEquityPct * (100 - effectiveDilutionPct)) / 100).toFixed(1))
        );
        const repBonus = roundId === 'ipo' ? 15 : roundId === 'series_a' ? 10 : roundId === 'pre_a' ? 8 : 5;
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + spec.raiseCashRmb,
          reputation: Math.min(100, state.reputation + repBonus),
          market: {
            ...state.market,
            capital: {
              ...state.market.capital,
              founderEquityPct: nextEquity,
              completedRounds: [...state.market.capital.completedRounds, roundId],
              totalRaisedRmb: state.market.capital.totalRaisedRmb + spec.raiseCashRmb,
              ipoCompleted: state.market.capital.ipoCompleted || roundId === 'ipo',
            },
            negotiation: {
              ...state.market.negotiation,
              vcDilutionDiscountPct: 0,
              vcLeverageScore: 25,
            },
          },
          latestToast: {
            id: Date.now(),
            text: `🦄 恭喜完成「${spec.title}」！到账 +¥${spec.raiseCashRmb.toLocaleString()}（实际稀释 ${effectiveDilutionPct}%${
              negotiatedDilutionCut > 0 ? `，谈判省回 ${negotiatedDilutionCut}% 股权！` : ''
            }，持股 ${nextEquity}%）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '融资交割成功' };
      },

      borrowGpuLoan: (amountRmb) => {
        const state = get();
        const amt = Math.max(5000, Math.round(amountRmb));
        const preview = previewWeeklyEconomics(state);
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const val = computePlayerValuation({
          weeklyRevenueRmb: preview.revenueRmb,
          cashRmb: state.cashRmb,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedTasksCount: state.completedAppTaskIds.length,
          completedLabsCount,
          reputation: state.reputation,
          market: state.market,
        });
        const remainingLimit = Math.max(0, val.maxGpuLoanLimitRmb - state.market.capital.gpuLoanPrincipalRmb);
        if (amt > remainingLimit) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `授信额度不足：当前最高还可借 ¥${remainingLimit.toLocaleString()}（买显卡或通关 Lab 可提额）`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '超过授信额度' };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + amt,
          market: {
            ...state.market,
            capital: {
              ...state.market.capital,
              gpuLoanPrincipalRmb: state.market.capital.gpuLoanPrincipalRmb + amt,
            },
          },
          latestToast: {
            id: Date.now(),
            text: `🏦 算力抵押贷放款 +¥${amt.toLocaleString()}（当前周息 ${(state.market.capital.weeklyLoanInterestRate * 100).toFixed(1)}%）`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '借款成功' };
      },

      repayGpuLoan: (amountRmb) => {
        const state = get();
        const principal = state.market.capital.gpuLoanPrincipalRmb;
        if (principal <= 0) return { ok: false, message: '当前无负债' };
        const repay = Math.min(principal, Math.min(state.cashRmb, Math.max(1000, Math.round(amountRmb))));
        if (repay <= 0) {
          pixelSfx.error();
          return { ok: false, message: '现金不足以还款' };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - repay,
          market: {
            ...state.market,
            capital: {
              ...state.market.capital,
              gpuLoanPrincipalRmb: principal - repay,
            },
          },
          latestToast: {
            id: Date.now(),
            text: `已归还算力贷 ¥${repay.toLocaleString()}（剩余负债 ¥${(principal - repay).toLocaleString()}）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '还款成功' };
      },

      migrateDatacenterRegion: (region) => {
        const state = get();
        if (state.market.datacenterRegion === region) {
          return { ok: false, message: '机房已在该大区' };
        }
        if (state.cashRmb < REGION_MIGRATION_FEE_RMB) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `迁机房资金不足：跨区迁移需一次性工程费 ¥${REGION_MIGRATION_FEE_RMB.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '现金不足' };
        }
        pixelSfx.door();
        set({
          cashRmb: state.cashRmb - REGION_MIGRATION_FEE_RMB,
          market: {
            ...state.market,
            datacenterRegion: region,
          },
          latestToast: {
            id: Date.now(),
            text: `🌍 机柜已迁至「${REGIONAL_PROFILES[region].name}」！最新电费与主权合规规则即刻生效`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '迁移成功' };
      },

      launchOwnModel: ({ modelName, strategy, pricePer1MTokensRmb }) => {
        const state = get();
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const unlock = getMidLateUnlockStatus({
          week: state.week,
          ownedGpuIds: state.stack.ownedGpuIds,
          isOom: state.stack.isOom,
          completedTasksCount: state.completedAppTaskIds.length,
          completedLabsCount,
          completedRoundsCount: state.market.capital.completedRounds.length,
          ownModelLaunched: state.market.ownModel.launched,
        });
        if (!unlock.ownModelUnlocked) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '尚未达到中后期发布门槛：需自有未OOM显卡 + ≥2原理实验台(或6大厂任务) + 第5周(或完成首轮融资)！',
              tone: 'rose',
            },
          });
          return { ok: false, message: '尚未达到中后期门槛' };
        }

        const cleanName = modelName.trim() || 'Pixel-R1-Pro';
        const clampedPrice = Number(Math.max(2, Math.min(35, pricePer1MTokensRmb)).toFixed(1));
        const draftOwn = {
          ...state.market.ownModel,
          launched: true,
          modelName: cleanName,
          strategy,
          pricePer1MTokensRmb: clampedPrice,
          launchedWeek: state.week,
        };
        const perf = evaluateOwnModelPerformance({
          ownModel: draftOwn,
          market: state.market,
          miniModelLoss: state.stack.miniModelLoss,
          bpeCharsPerToken: state.stack.bpeCharsPerToken,
          cleanlinessScore: state.stack.cleanlinessScore,
          poisonLeakCount: state.stack.poisonLeakCount,
          alignmentScore: state.stack.alignmentScore,
          thinkingBudgetTokens: state.stack.thinkingBudgetTokens,
          activeModelSpecId: state.stack.activeModelSpecId,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedLabsCount,
          ownedOpenModelsCount: state.ownedOpenModels.length,
          reputation: Math.min(100, state.reputation + 10),
          isOom: state.stack.isOom,
        });

        pixelSfx.levelUp();
        const triggerFinaleScene = !state.seenCutsceneIds.includes('giant_15th_launched');
        set({
          reputation: Math.min(100, state.reputation + 10),
          activeCutsceneId: triggerFinaleScene ? 'giant_15th_launched' : state.activeCutsceneId,
          market: {
            ...state.market,
            ownModel: {
              ...draftOwn,
              arenaElo: perf.arenaElo,
              arenaRank: perf.arenaRank,
              marketSharePct: perf.marketSharePct,
              githubStars: perf.githubStars,
              weeklyPublicTokensM: perf.weeklyPublicTokensM,
              weeklyPublicRevenueRmb: perf.weeklyPublicRevenueRmb,
              weeklyServeCostRmb: perf.weeklyServeCostRmb,
              capacityOverloaded: perf.capacityOverloaded,
            },
            chronicle: [
              {
                week: state.week,
                epochTitle: '第 15 大厂商入局',
                headline: `🏆 震撼全球：「${state.companyName}」正式发布 ${cleanName}（${
                  strategy === 'open_weight' ? '开源权重' : '闭源 API'
                }），空降 Chatbot Arena #${perf.arenaRank}（Elo ${perf.arenaElo}）！`,
                supplyChainTrace: `对外定价 ¥${clampedPrice}/1M → 抢占全球 ${perf.marketSharePct}% 份额 → 预计周 API 创收 ¥${perf.weeklyPublicRevenueRmb.toLocaleString()}`,
                computeDeltaPct: 0,
                tokenDeltaPct: 0,
                topGainerTicker: 'YOU',
                topGainerPct: 100,
                topLoserTicker: 'OAI',
                topLoserPct: -3,
              },
              ...state.market.chronicle,
            ].slice(0, 14),
          },
          latestToast: {
            id: Date.now(),
            text: `🏆 恭喜跻身全球第 15 家 AI 巨头！「${cleanName}」空降 Arena #${perf.arenaRank} (Elo ${perf.arenaElo})！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '发布成功' };
      },

      updateOwnModelConfig: (patch) => {
        const state = get();
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const nextOwn = {
          ...state.market.ownModel,
          modelName: patch.modelName !== undefined ? patch.modelName.trim() || state.market.ownModel.modelName : state.market.ownModel.modelName,
          strategy: patch.strategy ?? state.market.ownModel.strategy,
          pricePer1MTokensRmb:
            patch.pricePer1MTokensRmb !== undefined
              ? Number(Math.max(2, Math.min(35, patch.pricePer1MTokensRmb)).toFixed(1))
              : state.market.ownModel.pricePer1MTokensRmb,
        };
        const perf = evaluateOwnModelPerformance({
          ownModel: nextOwn,
          market: state.market,
          miniModelLoss: state.stack.miniModelLoss,
          bpeCharsPerToken: state.stack.bpeCharsPerToken,
          cleanlinessScore: state.stack.cleanlinessScore,
          poisonLeakCount: state.stack.poisonLeakCount,
          alignmentScore: state.stack.alignmentScore,
          thinkingBudgetTokens: state.stack.thinkingBudgetTokens,
          activeModelSpecId: state.stack.activeModelSpecId,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedLabsCount,
          ownedOpenModelsCount: state.ownedOpenModels.length,
          reputation: state.reputation,
          isOom: state.stack.isOom,
        });
        pixelSfx.door();
        set({
          market: {
            ...state.market,
            ownModel: {
              ...nextOwn,
              arenaElo: perf.arenaElo,
              arenaRank: perf.arenaRank,
              marketSharePct: perf.marketSharePct,
              githubStars: perf.githubStars,
              weeklyPublicTokensM: perf.weeklyPublicTokensM,
              weeklyPublicRevenueRmb: perf.weeklyPublicRevenueRmb,
              weeklyServeCostRmb: perf.weeklyServeCostRmb,
              capacityOverloaded: perf.capacityOverloaded,
            },
          },
        });
      },

      recordNegotiationOutcome: ({
        target,
        scoreDelta,
        vcDilutionDiscountPct,
        jensenExtraDiscountPct,
        summary,
      }) => {
        const state = get();
        const prev = state.market.negotiation;
        if (target === 'vc_investor') {
          const nextScore = Math.max(0, Math.min(100, prev.vcLeverageScore + scoreDelta));
          const bestDiscount = Math.max(prev.vcDilutionDiscountPct, vcDilutionDiscountPct);
          if (bestDiscount > prev.vcDilutionDiscountPct) pixelSfx.coin();
          set({
            market: {
              ...state.market,
              negotiation: {
                ...prev,
                vcLeverageScore: nextScore,
                vcDilutionDiscountPct: bestDiscount,
                lastSummary: summary,
              },
            },
          });
        } else {
          const nextScore = Math.max(0, Math.min(100, prev.jensenLeverageScore + scoreDelta));
          const bestExtra = Math.max(prev.jensenExtraDiscountPct, jensenExtraDiscountPct);
          if (bestExtra > prev.jensenExtraDiscountPct) pixelSfx.coin();
          set({
            market: {
              ...state.market,
              negotiation: {
                ...prev,
                jensenLeverageScore: nextScore,
                jensenExtraDiscountPct: bestExtra,
                lastSummary: summary,
              },
            },
          });
        }
      },

      // ======================== Principle Layer CS336 Lab Write-backs ========================
      applyLab0Result: ({ temperature, topP, maxContextTokens, protectSystemPrompt, hallucinationRisk }) => {
        const state = get();
        const passed = hallucinationRisk <= 0.08 && protectSystemPrompt && maxContextTokens >= 150;
        const firstPass = passed && !state.completedLabs.lab0;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 6000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 300 : 0),
          completedLabs: passed ? { ...state.completedLabs, lab0: true } : state.completedLabs,
          stack: {
            ...state.stack,
            temperature,
            topP,
            maxContextTokens,
            protectSystemPrompt,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'temperature',
            'top_p',
            'context_window',
          ]),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 0 原理通关！采样与记忆参数已上线（奖励 +¥6,000 · +300⚡积分）'
              : 'Lab 0 推理参数已同步至业务端',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab1Result: ({ bpeCharsPerToken, bpeMergesDone, miniModelLoss, miniModelTrainedSteps }) => {
        const state = get();
        const passed = bpeMergesDone >= 12 && miniModelLoss < 1.8 && miniModelTrainedSteps >= 25;
        const firstPass = passed && !state.completedLabs.lab1;
        if (passed) pixelSfx.levelUp();
        const triggerModelScene =
          firstPass && !state.seenCutsceneIds.includes('first_model_trained');

        set({
          cashRmb: state.cashRmb + (firstPass ? 12000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 450 : 0),
          activeCutsceneId: triggerModelScene ? 'first_model_trained' : state.activeCutsceneId,
          completedLabs: passed ? { ...state.completedLabs, lab1: true } : state.completedLabs,
          stack: {
            ...state.stack,
            bpeCharsPerToken: Math.max(state.stack.bpeCharsPerToken, bpeCharsPerToken),
            bpeMergesDone: Math.max(state.stack.bpeMergesDone, bpeMergesDone),
            miniModelLoss: Math.min(state.stack.miniModelLoss, miniModelLoss),
            miniModelTrainedSteps: state.stack.miniModelTrainedSteps + miniModelTrainedSteps,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ['bpe', 'attention', 'rmsnorm_adamw']),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? `🔍 Lab 1 原理通关！词表 ${bpeCharsPerToken}字/Tok 永久省钱（+¥12,000 · +450⚡）`
              : '微模型与 BPE 词表已更新（≥12步合并 & Loss<1.8 可领首通奖金）',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab2Result: ({
        cleanlinessScore,
        dedupScore,
        poisonLeakCount,
        predictedHallucinationRate,
        retrainedLoss,
      }) => {
        const state = get();
        const passed = poisonLeakCount === 0 && cleanlinessScore >= 85;
        const firstPass = passed && !state.completedLabs.lab2;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 16000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 450 : 0),
          completedLabs: passed ? { ...state.completedLabs, lab2: true } : state.completedLabs,
          stack: {
            ...state.stack,
            cleanlinessScore,
            dedupScore,
            poisonLeakCount,
            dataHallucinationBase: predictedHallucinationRate,
            ragEnabled: passed ? true : state.stack.ragEnabled,
            miniModelLoss:
              retrainedLoss !== undefined
                ? Math.min(state.stack.miniModelLoss, retrainedLoss)
                : state.stack.miniModelLoss,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ['dedup', 'poisoning']),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 2 原理通关！毒化清零 + RAG 激活（+¥16,000 · +450⚡）'
              : '语料清洗配置已同步（毒化=0且干净度≥85可领首通奖金）',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab3Result: ({
        activeModelSpecId,
        activeGpuId,
        quantization,
        deployContextLength,
        deployBatchSize,
        isOom,
        estimatedTps,
        switchToLocal,
      }) => {
        const state = get();
        const passed = !isOom && estimatedTps >= 20;
        const firstPass = passed && !state.completedLabs.lab3;
        const hasOwnedGpu = state.stack.ownedGpuIds.length > 0;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 10000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 500 : 0),
          gpuDiscountUnlocked: passed ? true : state.gpuDiscountUnlocked,
          completedLabs: passed ? { ...state.completedLabs, lab3: true } : state.completedLabs,
          stack: {
            ...state.stack,
            activeModelSpecId,
            activeGpuId: activeGpuId ?? state.stack.activeGpuId,
            quantization,
            deployContextLength,
            deployBatchSize,
            isOom,
            estimatedTps,
            deployMode: switchToLocal && hasOwnedGpu ? 'local_gpu' : state.stack.deployMode,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'vram_kvcache',
            'quantization',
            'chinchilla',
          ]),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 3 原理通关！皮衣老黄永久开通全场显卡 85 折 + 500⚡积分！'
              : passed
              ? `显存部署架构已同步（${quantization} · ${estimatedTps} tok/s）`
              : '当前配置仍会 OOM 爆显存，建议切到 INT4 量化！',
            tone: passed ? 'emerald' : 'rose',
          },
        });
      },

      applyLab4Result: ({ alignmentScore, thinkingBudgetTokens, passed }) => {
        const state = get();
        const firstPass = passed && !state.completedLabs.lab4;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 15000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 500 : 0),
          reputation: Math.min(100, state.reputation + (firstPass ? 10 : 0)),
          completedLabs: passed ? { ...state.completedLabs, lab4: true } : state.completedLabs,
          stack: {
            ...state.stack,
            alignmentScore: Math.max(state.stack.alignmentScore, alignmentScore),
            thinkingBudgetTokens,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'sft_rlhf',
            'reward_hacking',
            'grpo_ttc',
          ]),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 4 (CS336 A5) 对齐与 GRPO 通关！完美防拍马屁护盾上线（+¥15,000 · +500⚡）'
              : '对齐与慢思考配置已同步（需消除 Reward Hacking 并完成 ≥2 轮标注达标）',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab5Result: ({ agentConfig, passedCaseIds, useLiveApi, liveApiCreds }) => {
        const state = get();
        const passedAll = passedCaseIds.length >= 3;
        if (passedAll) pixelSfx.levelUp();
        const milestonePatch = passedAll ? resolveMilestone(state, 'quest-agent-empire', 'lab5') : {};

        set({
          ...milestonePatch,
          stack: {
            ...state.stack,
            agentConfig,
            passedAgentCases: passedCaseIds,
            useLiveApi,
            liveApiCreds,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'react_agent',
            'prompt_injection',
            'mcp_protocol',
          ]),
          latestToast: {
            id: Date.now(),
            text: passedAll
              ? '🎉 Lab 5 全考题通关！全业务自动化营收 +25% 永久激活（含丰厚奖金与积分）！'
              : `Agent 配置已保存（当前通过 ${passedCaseIds.length}/3 项考题）`,
            tone: passedAll ? 'emerald' : 'cyan',
          },
        });
      },
    }),
    {
      name: 'ai-frontier-tycoon-v4-save',
      storage: createJSONStorage(() => getSafeStorage()),
      merge: (persistedState, currentState) => {
        const p = (persistedState as Partial<GameState>) ?? {};
        const fallbackMarket = createInitialVirtualMarket();
        const mergedMarket = p.market?.companies
          ? {
              ...fallbackMarket,
              ...p.market,
              shortPositions: p.market.shortPositions ?? {},
              gpuFutures: p.market.gpuFutures ?? [],
              datacenterRegion: p.market.datacenterRegion ?? 'east',
              capital: {
                ...fallbackMarket.capital,
                ...(p.market.capital ?? {}),
              },
              ownModel: {
                ...fallbackMarket.ownModel,
                ...(p.market.ownModel ?? {}),
              },
              negotiation: {
                ...fallbackMarket.negotiation,
                ...(p.market.negotiation ?? {}),
              },
            }
          : fallbackMarket;
        return {
          ...currentState,
          ...p,
          endlessMode: p.endlessMode ?? false,
          pendingWeeklyReportWeek: null,
          bgmMuted: p.bgmMuted ?? false,
          timeOfDayMinutes: p.timeOfDayMinutes ?? 510,
          stamina: p.stamina ?? 100,
          wateredPlantToday: p.wateredPlantToday ?? false,
          pettedBotToday: p.pettedBotToday ?? false,
          friendship: p.friendship ?? {},
          chattedThisWeekIds: p.chattedThisWeekIds ?? [],
          unlockedMementos: p.unlockedMementos ?? [],
          seenCutsceneIds: p.seenCutsceneIds ?? [],
          activeCutsceneId: null,
          claimedFestivalWeeks: p.claimedFestivalWeeks ?? [],
          seenCafeCrossoverIds: p.seenCafeCrossoverIds ?? [],
          claimedMailIds: p.claimedMailIds ?? [],
          giftInventory: p.giftInventory ?? {},
          giftedThisWeekIds: p.giftedThisWeekIds ?? [],
          answeredQuizIds: p.answeredQuizIds ?? [],
          completedBulletinIds: p.completedBulletinIds ?? [],
          ownedDecorIds: p.ownedDecorIds ?? [],
          botEvolutionTier: p.botEvolutionTier ?? 1,
          botCustomName: p.botCustomName ?? '小像素 Bot',
          pettedCatToday: p.pettedCatToday ?? false,
          unlockedAchievementIds: p.unlockedAchievementIds ?? [],
          resolvedDilemmaIds: p.resolvedDilemmaIds ?? [],
          solvedArenaIds: p.solvedArenaIds ?? [],
          market: mergedMarket,
        };
      },
    }
  )
);
