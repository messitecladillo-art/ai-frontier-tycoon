import type { AgentConfig, LiveApiCredentials } from '@/engine/ai/agentRuntime';
import type { QuantizationLevel } from '@/engine/ai/vramScaling';
import type { VirtualMarketState } from './virtualMarket';

export type CareerRoute = 'grad' | 'enterprise';
export type LabId = 'lab0' | 'lab1' | 'lab2' | 'lab3' | 'lab4' | 'lab5';
export type ViewMode = 'world' | 'market' | LabId;

export type CompanyId =
  | 'nvidia'
  | 'openai'
  | 'anthropic'
  | 'deepmind'
  | 'meta_hf'
  | 'deepseek'
  | 'qwen'
  | 'kimi'
  | 'zhipu'
  | 'doubao'
  | 'xai'
  | 'mistral'
  | 'minimax'
  | 'stepfun';

export type WorldSceneId =
  | 'home'
  | 'town_hub'
  | 'street_west'
  | 'street_east'
  | 'street_frontier'
  | 'starlight_cafe'
  | 'festival_plaza'
  | CompanyId;

export type CharacterSpriteId =
  | 'founder'
  | 'agent_bot'
  | 'client_ceo'
  | 'npc_jensen'
  | 'npc_sam'
  | 'npc_dario'
  | 'npc_demis'
  | 'npc_zuck'
  | 'npc_deepseek'
  | 'npc_qwen'
  | 'npc_kimi'
  | 'npc_zhipu'
  | 'npc_doubao'
  | 'npc_elon'
  | 'npc_mistral'
  | 'npc_minimax'
  | 'npc_stepfun';

export interface ContractSpec {
  id: string;
  title: string;
  clientName: string;
  routeFilter: CareerRoute | 'both';
  minWeek: number;
  weeklyRevenueRmb: number;
  weeklyRequests: number;
  avgCharsPerRequest: number;
  requiresPrivateDeploy?: boolean;
  requiresCleanData?: boolean;
  requiresAgentPassed?: boolean;
  requiresAppTaskId?: string;
  hallucinationSensitivity: number;
  description: string;
}

export interface CrisisQuest {
  id: string;
  title: string;
  triggerWeek: number;
  targetScene: WorldSceneId;
  targetLab?: LabId;
  severity: 'warning' | 'critical';
  headline: string;
  symptom: string;
  goalText: string;
  bountyRmb: number;
  creditsBonus: number;
  reputationBonus: number;
}

export interface WeeklyFinancialReport {
  week: number;
  revenueRmb: number;
  apiOrComputeCostRmb: number;
  creditsSavedRmb: number;
  fixedOpsCostRmb: number;
  hallucinationPenaltyRmb: number;
  oomPenaltyRmb: number;
  eventBonusRmb: number;
  gpuLeaseIncomeRmb?: number;
  regionalBonusRmb?: number;
  financingCostRmb?: number;
  ownModelRevenueRmb?: number;
  activeProviderName?: string;
  netProfitRmb: number;
  cashAfterRmb: number;
  totalMillionTokens: number;
  effectiveHallucinationPct: number;
  events: string[];
}

export interface CodexEntry {
  id: string;
  term: string;
  enTerm: string;
  tier: '应用层必懂' | '原理层深潜';
  layer: 'L1 硬件算力' | 'L2 模型原理' | 'L3 数据知识' | 'L4 Agent 编排' | 'L5 商业生态';
  cs336Tag: string;
  plainSummary: string;
  deepPrinciple: string;
  businessImpact: string;
}

export interface AIStackState {
  // L1 Hardware & Deploy
  deployMode: 'cloud_api' | 'local_gpu';
  ownedGpuIds: string[];
  activeGpuId: string | null;
  activeModelSpecId: string;
  quantization: QuantizationLevel;
  deployContextLength: number;
  deployBatchSize: number;
  isOom: boolean;
  estimatedTps: number;

  // L2 Model & CS336 Basics + Alignment (A5)
  temperature: number;
  topP: number;
  maxContextTokens: number;
  protectSystemPrompt: boolean;
  bpeCharsPerToken: number;
  bpeMergesDone: number;
  miniModelLoss: number;
  miniModelTrainedSteps: number;
  apiDiscountPct: number;
  alignmentScore: number; // 0..100 from Lab 4 RLHF / GRPO
  thinkingBudgetTokens: number; // GRPO Test-Time Compute budget

  // L3 Data & RAG
  cleanlinessScore: number;
  dedupScore: number;
  poisonLeakCount: number;
  dataHallucinationBase: number;
  ragEnabled: boolean;

  // L4 Agent
  agentConfig: AgentConfig;
  passedAgentCases: string[];
  liveApiCreds: LiveApiCredentials;
  useLiveApi: boolean;
}

export interface GameState {
  comms: import('@/components/comms/types').CommsState;
  started: boolean;
  route: CareerRoute;
  companyName: string;
  week: number;
  maxWeeks: number;
  cashRmb: number;
  computeCredits: number;
  reputation: number;
  fixedWeeklyOpsRmb: number;
  targetCashRmb: number;

  currentScene: WorldSceneId;
  visitedSceneIds: WorldSceneId[];
  ownedOpenModels: string[];
  completedAppTaskIds: string[];
  claimedPerkIds: string[];
  gpuDiscountUnlocked: boolean;
  sfxMuted: boolean;
  bgmMuted: boolean;

  // Stardew × To the Moon Narrative, Daily Rhythm & Collectibles
  timeOfDayMinutes: number; // 480 (08:00) .. 1410 (23:30)
  stamina: number; // 0 .. 100
  wateredPlantToday: boolean;
  pettedBotToday: boolean;
  friendship: Partial<Record<CompanyId, number>>; // 0 .. 5 hearts
  chattedThisWeekIds: CompanyId[];
  unlockedMementos: CompanyId[];
  seenCutsceneIds: string[];
  activeCutsceneId: string | null;
  claimedFestivalWeeks: number[];
  seenCafeCrossoverIds: string[];
  claimedMailIds: string[];
  giftInventory: Partial<Record<string, number>>;
  giftedThisWeekIds: CompanyId[];
  answeredQuizIds: string[];
  completedBulletinIds: string[];
  ownedDecorIds: string[];
  botEvolutionTier: 1 | 2 | 3;
  botCustomName: string;
  pettedCatToday: boolean;
  unlockedAchievementIds: string[];
  resolvedDilemmaIds: string[];
  solvedArenaIds: string[];
  inspectedExhibitIds?: string[];

  stack: AIStackState;
  market: VirtualMarketState;
  activeContractIds: string[];
  completedLabs: Record<LabId, boolean>;
  resolvedQuestIds: string[];
  unlockedCodexIds: string[];
  financialHistory: WeeklyFinancialReport[];
  activeView: ViewMode;
  activeCrisisModalId: string | null;
  pendingWeeklyReportWeek: number | null;
  endlessMode: boolean;
  latestToast: { id: number; text: string; tone: 'cyan' | 'amber' | 'emerald' | 'rose' } | null;
  gameOutcome: 'playing' | 'victory' | 'bankrupt';
}
