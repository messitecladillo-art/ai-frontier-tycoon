import type { AgentConfig, LiveApiCredentials } from '@/engine/ai/agentRuntime';
import type { QuantizationLevel } from '@/engine/ai/vramScaling';
import type { CommAction } from '@/components/comms/types';
import type { StudioDecorItem } from '@/engine/game/bondsAndDecor';
import type { GiftId } from '@/engine/game/stardewLife';
import { CRISIS_QUESTS } from '@/engine/game/scenarios';
import type {
  AiEtfId,
  ApiProviderId,
  FundingRoundId,
  OwnModelStrategy,
  RegionId,
} from '@/engine/game/virtualMarket';
import type {
  CareerRoute,
  CompanyId,
  GameState,
  LabId,
  ViewMode,
  WorldSceneId,
} from '@/engine/game/types';

export interface GameActions {
  startRoute: (route: CareerRoute, customName?: string, classroomSandbox?: boolean) => void;
  resetGame: () => void;
  continueEndlessMode: () => void;
  dismissWeeklyReport: () => void;
  toggleSfxMute: () => void;
  toggleBgmMute: () => void;

  // Stardew × To the Moon Life & Story Actions
  tickClock: (deltaMinutes: number) => void;
  communicate: (action: CommAction) => void;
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
  inspectHqExhibit: (companyId: CompanyId) => { firstTime: boolean; rewardCredits: number };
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

export type GameStore = GameState & GameActions;

export interface SliceContext {
  set: (patch: Partial<GameState>) => void;
  write: (patch: Partial<GameState>) => void;
  get: () => GameStore;
}

export function mergeUnique<T>(existing: T[], incoming: T[]): T[] {
  const set = new Set(existing);
  incoming.forEach((item) => set.add(item));
  return Array.from(set);
}

export function resolveMilestone(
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
