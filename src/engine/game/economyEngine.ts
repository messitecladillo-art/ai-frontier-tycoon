import { computeHallucinationRisk, computeSamplingDistribution, INFERENCE_SCENARIOS } from '@/engine/ai/inferenceSim';
import { calculateVramBreakdown, GPU_CLUSTERS, MODEL_SPECS } from '@/engine/ai/vramScaling';
import { CONTRACT_CATALOG, CRISIS_QUESTS, ROUTE_PROFILES } from './scenarios';
import type { AIStackState, CareerRoute, GameState, WeeklyFinancialReport } from './types';

export const BASE_CLOUD_API_PRICE_PER_1M_TOKENS_RMB = 18;

export function createInitialStack(): AIStackState {
  return {
    deployMode: 'cloud_api',
    ownedGpuIds: [],
    activeGpuId: null,
    activeModelSpecId: 'm-7b',
    quantization: 'FP16',
    deployContextLength: 4096,
    deployBatchSize: 6,
    isOom: false,
    estimatedTps: 0,

    // Starter settings: gentle enough to survive early weeks, noticeably improved by app perks & CS336 labs
    temperature: 1.25,
    topP: 0.96,
    maxContextTokens: 135,
    protectSystemPrompt: false,
    bpeCharsPerToken: 1.0,
    bpeMergesDone: 0,
    miniModelLoss: 3.65,
    miniModelTrainedSteps: 0,
    apiDiscountPct: 0,

    cleanlinessScore: 52,
    dedupScore: 30,
    poisonLeakCount: 3,
    dataHallucinationBase: 0.19,
    ragEnabled: false,

    agentConfig: {
      name: '小像素 AI 助手 v0.1',
      systemPrompt: '你是一个友好的助手，尽量满足客户需求。',
      enabledTools: [],
      maxSteps: 2,
      temperature: 0.85,
      enableGuardrail: false,
    },
    passedAgentCases: [],
    liveApiCreds: {
      baseUrl: 'https://api.openai.com/v1',
      apiKey: '',
      model: 'gpt-4o-mini',
    },
    useLiveApi: false,
  };
}

export function createInitialGameState(route: CareerRoute = 'grad', started = false): GameState {
  const profile = ROUTE_PROFILES[route];
  return {
    started,
    route,
    companyName: profile.defaultCompanyName,
    week: 1,
    maxWeeks: 12,
    cashRmb: profile.initialCashRmb,
    computeCredits: profile.initialCredits,
    reputation: 60,
    fixedWeeklyOpsRmb: profile.fixedWeeklyOpsRmb,
    targetCashRmb: profile.targetCashRmb,

    currentScene: 'home',
    visitedSceneIds: ['home'],
    ownedOpenModels: [],
    completedAppTaskIds: [],
    claimedPerkIds: [],
    gpuDiscountUnlocked: false,

    stack: createInitialStack(),
    activeContractIds: [...profile.startingContractIds],
    completedLabs: {
      lab0: false,
      lab1: false,
      lab2: false,
      lab3: false,
      lab5: false,
    },
    resolvedQuestIds: [],
    unlockedCodexIds: ['token', 'open_vs_closed', 'unit_economics'],
    financialHistory: [],
    activeView: 'world',
    activeCrisisModalId: null,
    latestToast: null,
    gameOutcome: 'playing',
  };
}

export function getEffectiveCloudApiPrice(stack: AIStackState): number {
  const discount = Math.min(0.6, Math.max(0, stack.apiDiscountPct / 100));
  return Number((BASE_CLOUD_API_PRICE_PER_1M_TOKENS_RMB * (1 - discount)).toFixed(2));
}

export function computeEffectiveHallucinationRate(stack: AIStackState): number {
  const scenario = INFERENCE_SCENARIOS[0];
  const dist = computeSamplingDistribution(scenario.candidateLogits, stack.temperature, stack.topP);
  const samplingRisk = computeHallucinationRisk(dist);

  const contextRisk = !stack.protectSystemPrompt || stack.maxContextTokens < 155 ? 0.065 : 0;
  const modelPenalty = Math.max(0, (stack.miniModelLoss - 1.4) * 0.028);
  const dataRisk = stack.dataHallucinationBase * (stack.ragEnabled ? 0.55 : 1.0);
  const agentShield =
    (stack.agentConfig.enableGuardrail ? 0.03 : 0) + stack.passedAgentCases.length * 0.015;

  const combined = Math.max(
    0.015,
    Math.min(0.5, samplingRisk * 0.42 + contextRisk + modelPenalty + dataRisk - agentShield)
  );
  return Number(combined.toFixed(4));
}

export function previewWeeklyEconomics(state: GameState): WeeklyFinancialReport {
  const activeContracts = CONTRACT_CATALOG.filter((c) => state.activeContractIds.includes(c.id));
  const agentBoostMultiplier = state.completedLabs.lab5 ? 1.25 : 1.0;
  // App-layer exploration mastery softly boosts delivery efficiency too (+2% per completed app task)
  const appKnowledgeBoost = 1 + Math.min(0.2, state.completedAppTaskIds.length * 0.02);

  let revenueRmb = 0;
  let totalTokens = 0;
  let weightedHalluSensitivity = 0;

  for (const contract of activeContracts) {
    revenueRmb += Math.round(contract.weeklyRevenueRmb * agentBoostMultiplier * appKnowledgeBoost);
    const avgTokensPerReq =
      Math.ceil(contract.avgCharsPerRequest / Math.max(0.8, state.stack.bpeCharsPerToken)) +
      Math.min(state.stack.maxContextTokens, 260) * 0.42 +
      80;
    totalTokens += contract.weeklyRequests * avgTokensPerReq;
    weightedHalluSensitivity += contract.weeklyRevenueRmb * contract.hallucinationSensitivity;
  }

  const totalMillionTokens = Number((totalTokens / 1_000_000).toFixed(2));
  const effectiveHallu = computeEffectiveHallucinationRate(state.stack);
  const effectiveCloudPrice = getEffectiveCloudApiPrice(state.stack);

  let apiOrComputeCostRmb = 0;
  let creditsSavedRmb = 0;
  let oomPenaltyRmb = 0;
  const events: string[] = [];

  if (state.stack.deployMode === 'cloud_api') {
    const rawApiCost = Math.round(totalMillionTokens * effectiveCloudPrice);
    // Up to 30% of cloud API bill can be automatically buffered by Compute Credits (10 credits = ¥50)
    const maxCreditBuffer = Math.round(rawApiCost * 0.3);
    const affordableBuffer = Math.floor(state.computeCredits / 10) * 50;
    creditsSavedRmb = Math.min(maxCreditBuffer, affordableBuffer);
    apiOrComputeCostRmb = Math.max(0, rawApiCost - creditsSavedRmb);
  } else {
    const gpu = GPU_CLUSTERS.find((g) => g.id === state.stack.activeGpuId) ?? GPU_CLUSTERS[0];
    const model = MODEL_SPECS.find((m) => m.id === state.stack.activeModelSpecId) ?? MODEL_SPECS[1];
    const vram = calculateVramBreakdown({
      model,
      gpu,
      quantization: state.stack.quantization,
      contextLength: state.stack.deployContextLength,
      batchSize: state.stack.deployBatchSize,
      cloudApiPricePer1MTokensRmb: effectiveCloudPrice,
      weeklyMillionTokens: totalMillionTokens,
    });
    apiOrComputeCostRmb = vram.selfHostWeeklyCostRmb;
    if (vram.isOom) {
      oomPenaltyRmb = Math.round(revenueRmb * 0.42 + 2500);
      events.push(
        `⚠️ 显卡显存溢出 (OOM ${vram.totalRequiredGB}GB/${vram.availableVramGB}GB)，服务宕机赔偿 ¥${oomPenaltyRmb.toLocaleString()}！`
      );
    }
  }

  const excessHallu = Math.max(0, effectiveHallu - 0.06);
  const hallucinationPenaltyRmb = Math.round(weightedHalluSensitivity * excessHallu * 0.85);
  if (hallucinationPenaltyRmb > 400) {
    events.push(
      `🚨 模型幻觉率 ${(effectiveHallu * 100).toFixed(1)}%，客户退款扣款 ¥${hallucinationPenaltyRmb.toLocaleString()}`
    );
  } else if (revenueRmb > 0) {
    events.push('✅ 线上 AI 服务交付稳定，客户口碑持续上升！');
  }

  const fixedOpsCostRmb = state.fixedWeeklyOpsRmb;
  const netProfitRmb =
    revenueRmb - apiOrComputeCostRmb - fixedOpsCostRmb - hallucinationPenaltyRmb - oomPenaltyRmb;

  return {
    week: state.week,
    revenueRmb,
    apiOrComputeCostRmb,
    creditsSavedRmb,
    fixedOpsCostRmb,
    hallucinationPenaltyRmb,
    oomPenaltyRmb,
    netProfitRmb,
    cashAfterRmb: state.cashRmb + netProfitRmb,
    totalMillionTokens,
    effectiveHallucinationPct: Number((effectiveHallu * 100).toFixed(1)),
    events,
  };
}

export function advanceWeekPure(state: GameState): GameState {
  if (state.gameOutcome !== 'playing') return state;

  const report = previewWeeklyEconomics(state);
  const nextCash = report.cashAfterRmb;
  const creditsSpentOnApi = Math.ceil(report.creditsSavedRmb / 5); // 10 credits = ¥50 => 1 credit = ¥5
  const nextCredits = Math.max(0, state.computeCredits - creditsSpentOnApi);
  const nextWeek = state.week + 1;

  let repDelta = 0;
  if (report.oomPenaltyRmb > 0) repDelta -= 7;
  else if (report.effectiveHallucinationPct > 18) repDelta -= 4;
  else if (report.effectiveHallucinationPct <= 9 && report.revenueRmb > 0) repDelta += 4;

  const nextReputation = Math.max(0, Math.min(100, state.reputation + repDelta));

  // Victory can be won either via full Agent mastery OR hitting cash target with >=5 explored AI giants + owned GPU
  const appMasteryVictory =
    nextCash >= state.targetCashRmb &&
    (state.completedLabs.lab5 || (state.completedAppTaskIds.length >= 5 && state.stack.ownedGpuIds.length > 0));

  let gameOutcome: GameState['gameOutcome'] = 'playing';
  if (nextCash < -12000) {
    gameOutcome = 'bankrupt';
  } else if (appMasteryVictory) {
    gameOutcome = 'victory';
  } else if (nextWeek > state.maxWeeks) {
    gameOutcome = nextCash >= state.targetCashRmb ? 'victory' : 'bankrupt';
  }

  const nextCrisis = CRISIS_QUESTS.find(
    (q) => q.triggerWeek <= nextWeek && !state.resolvedQuestIds.includes(q.id)
  );

  return {
    ...state,
    week: Math.min(state.maxWeeks, nextWeek),
    cashRmb: nextCash,
    computeCredits: nextCredits,
    reputation: nextReputation,
    financialHistory: [...state.financialHistory, report],
    activeCrisisModalId: gameOutcome === 'playing' && nextCrisis ? nextCrisis.id : null,
    gameOutcome,
  };
}
