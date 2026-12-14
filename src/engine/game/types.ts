import type { AgentConfig, LiveApiCredentials } from '@/engine/ai/agentRuntime';
import type { QuantizationLevel } from '@/engine/ai/vramScaling';

export type CareerRoute = 'grad' | 'enterprise';
export type LabId = 'lab0' | 'lab1' | 'lab2' | 'lab3' | 'lab5';
export type ViewMode = 'world' | LabId;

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
  | 'doubao';

export type WorldSceneId = 'home' | 'street_west' | 'street_east' | CompanyId;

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
  | 'npc_doubao';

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

  // L2 Model & CS336 Basics
  temperature: number;
  topP: number;
  maxContextTokens: number;
  protectSystemPrompt: boolean;
  bpeCharsPerToken: number;
  bpeMergesDone: number;
  miniModelLoss: number;
  miniModelTrainedSteps: number;
  apiDiscountPct: number; // e.g., DeepSeek / Doubao / OpenGate perks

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
  started: boolean;
  route: CareerRoute;
  companyName: string;
  week: number;
  maxWeeks: number;
  cashRmb: number;
  computeCredits: number; // 算力积分 / Token 券（做任务赚取，抵扣老黄买显卡或云 API 账单）
  reputation: number; // 0..100
  fixedWeeklyOpsRmb: number;
  targetCashRmb: number;

  currentScene: WorldSceneId;
  visitedSceneIds: WorldSceneId[];
  ownedOpenModels: string[]; // 从开源厂商免费领走的开源权重 ID
  completedAppTaskIds: string[]; // 已完成的零门槛应用层任务
  claimedPerkIds: string[]; // 免费新手额度/礼包防重复领取
  gpuDiscountUnlocked: boolean; // Lab 3 通关解锁老黄 85 折

  stack: AIStackState;
  activeContractIds: string[];
  completedLabs: Record<LabId, boolean>;
  resolvedQuestIds: string[];
  unlockedCodexIds: string[];
  financialHistory: WeeklyFinancialReport[];
  activeView: ViewMode;
  activeCrisisModalId: string | null;
  latestToast: { id: number; text: string; tone: 'cyan' | 'amber' | 'emerald' | 'rose' } | null;
  gameOutcome: 'playing' | 'victory' | 'bankrupt';
}
