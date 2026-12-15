import { computeHallucinationRisk, computeSamplingDistribution, INFERENCE_SCENARIOS } from '@/engine/ai/inferenceSim';
import { calculateVramBreakdown, GPU_CLUSTERS, MODEL_SPECS } from '@/engine/ai/vramScaling';
import { computeLifeAndBondBonuses } from './bondsAndDecor';
import { pickWeeklyIndustryEvent } from './industryEvents';
import { CONTRACT_CATALOG, CRISIS_QUESTS, ROUTE_PROFILES } from './scenarios';
import type { AIStackState, CareerRoute, CompanyId, GameState, WeeklyFinancialReport } from './types';
import {
  computePlayerValuation,
  computeWeeklyPortfolioDividend,
  createInitialVirtualMarket,
  evaluateOwnModelPerformance,
  getActiveApiProviderSpec,
  getActivePolicyShock,
  getEffectiveRegionPowerMultiplier,
  REGIONAL_PROFILES,
  SHORT_WEEKLY_BORROW_RATE,
  stepVirtualMarketWeek,
  type VirtualMarketState,
} from './virtualMarket';
import { ALL_COMPANIES } from './worldData';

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

    temperature: 1.25,
    topP: 0.96,
    maxContextTokens: 135,
    protectSystemPrompt: false,
    bpeCharsPerToken: 1.0,
    bpeMergesDone: 0,
    miniModelLoss: 3.65,
    miniModelTrainedSteps: 0,
    apiDiscountPct: 0,
    alignmentScore: 45,
    thinkingBudgetTokens: 0,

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

import { createComms } from './communications';

export function createInitialGameState(route: CareerRoute = 'grad', started = false): GameState {
  const profile = ROUTE_PROFILES[route];
  return {
    started,
    comms: createComms(),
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
    sfxMuted: false,
    bgmMuted: false,

    timeOfDayMinutes: 510, // 08:30 crisp morning
    stamina: 100,
    wateredPlantToday: false,
    pettedBotToday: false,
    friendship: {},
    chattedThisWeekIds: [],
    unlockedMementos: [],
    seenCutsceneIds: [],
    activeCutsceneId: null,
    claimedFestivalWeeks: [],
    seenCafeCrossoverIds: [],
    claimedMailIds: [],
    giftInventory: {},
    giftedThisWeekIds: [],
    answeredQuizIds: [],
    completedBulletinIds: [],
    ownedDecorIds: [],
    botEvolutionTier: 1,
    botCustomName: '小像素 Bot',
    pettedCatToday: false,
    unlockedAchievementIds: [],
    resolvedDilemmaIds: [],
    solvedArenaIds: [],
    inspectedExhibitIds: [],

    stack: createInitialStack(),
    market: createInitialVirtualMarket(),
    activeContractIds: [...profile.startingContractIds],
    completedLabs: {
      lab0: false,
      lab1: false,
      lab2: false,
      lab3: false,
      lab4: false,
      lab5: false,
    },
    resolvedQuestIds: [],
    unlockedCodexIds: ['token', 'open_vs_closed', 'unit_economics', 'hallucination', 'prompt_engineering'],
    financialHistory: [],
    activeView: 'world',
    activeCrisisModalId: null,
    pendingWeeklyReportWeek: null,
    endlessMode: false,
    latestToast: null,
    gameOutcome: 'playing',
  };
}

export function getEffectiveCloudApiPrice(
  stack: AIStackState,
  week = 1,
  market?: VirtualMarketState,
  completedAppTaskIds: string[] = []
): number {
  const discount = Math.min(0.6, Math.max(0, stack.apiDiscountPct / 100));
  if (market) {
    const provider = getActiveApiProviderSpec(market);
    const completedCompanyVip =
      provider.companyId &&
      ALL_COMPANIES.some(
        (c) => c.id === provider.companyId && completedAppTaskIds.includes(c.appTask.id)
      );
    const vipMult = completedCompanyVip ? 0.9 : 1.0;
    // Week 1 default cloud_standard keeps exact baseline ¥18/1M; dynamic providers follow real spot quotes
    return Number((provider.spotPricePer1MTokensRmb * (1 - discount) * vipMult).toFixed(2));
  }
  const evt = pickWeeklyIndustryEvent(week);
  const evtMult = evt ? evt.apiPriceMultiplier : 1.0;
  return Number((BASE_CLOUD_API_PRICE_PER_1M_TOKENS_RMB * (1 - discount) * evtMult).toFixed(2));
}

export function computeEffectiveHallucinationRate(
  stack: AIStackState,
  market?: VirtualMarketState
): number {
  const scenario = INFERENCE_SCENARIOS[0];
  const dist = computeSamplingDistribution(scenario.candidateLogits, stack.temperature, stack.topP);
  const samplingRisk = computeHallucinationRisk(dist);

  const contextRisk = !stack.protectSystemPrompt || stack.maxContextTokens < 155 ? 0.065 : 0;
  const modelPenalty = Math.max(0, (stack.miniModelLoss - 1.4) * 0.028);
  const dataRisk = stack.dataHallucinationBase * (stack.ragEnabled ? 0.55 : 1.0);
  // Lab 4 Alignment & GRPO thinking budget actively suppresses sycophancy & reasoning slips
  const alignmentShield =
    Math.max(0, (stack.alignmentScore - 50) / 100) * 0.065 +
    (stack.thinkingBudgetTokens >= 128 ? 0.02 : 0);
  const agentShield =
    (stack.agentConfig.enableGuardrail ? 0.03 : 0) + stack.passedAgentCases.length * 0.015;
  const providerDelta =
    market && stack.deployMode === 'cloud_api' ? getActiveApiProviderSpec(market).hallucinationDelta : 0;

  const combined = Math.max(
    0.012,
    Math.min(
      0.5,
      samplingRisk * 0.42 +
        contextRisk +
        modelPenalty +
        dataRisk +
        providerDelta -
        agentShield -
        alignmentShield
    )
  );
  return Number(combined.toFixed(4));
}

export function previewWeeklyEconomics(state: GameState): WeeklyFinancialReport {
  const activeContracts = CONTRACT_CATALOG.filter((c) => state.activeContractIds.includes(c.id));
  const evt = pickWeeklyIndustryEvent(state.week);

  const agentBoostMultiplier = state.completedLabs.lab5 ? 1.25 : 1.0;
  const appKnowledgeBoost = 1 + Math.min(0.28, state.completedAppTaskIds.length * 0.02);
  const marketDemandBoost = state.market ? state.market.jevonsDemandMultiplier : 1.0;
  const evtAgentBonus =
    evt && evt.agentRevenueBonusPct > 0 && state.stack.agentConfig.enabledTools.length >= 2
      ? 1 + evt.agentRevenueBonusPct / 100
      : 1.0;

  let revenueRmb = 0;
  let totalTokens = 0;
  let weightedHalluSensitivity = 0;

  for (const contract of activeContracts) {
    revenueRmb += Math.round(
      contract.weeklyRevenueRmb *
        agentBoostMultiplier *
        appKnowledgeBoost *
        evtAgentBonus *
        marketDemandBoost
    );
    const avgTokensPerReq =
      Math.ceil(contract.avgCharsPerRequest / Math.max(0.8, state.stack.bpeCharsPerToken)) +
      Math.min(state.stack.maxContextTokens, 260) * 0.42 +
      80;
    totalTokens += contract.weeklyRequests * avgTokensPerReq;
    weightedHalluSensitivity += contract.weeklyRevenueRmb * contract.hallucinationSensitivity;
  }

  const totalMillionTokens = Number((totalTokens / 1_000_000).toFixed(2));
  const effectiveHallu = computeEffectiveHallucinationRate(state.stack, state.market);
  const effectiveCloudPrice = getEffectiveCloudApiPrice(
    state.stack,
    state.week,
    state.market,
    state.completedAppTaskIds
  );
  const activeProviderName = state.market ? getActiveApiProviderSpec(state.market).name : '默认聚合网关';

  let apiOrComputeCostRmb: number;
  let creditsSavedRmb = 0;
  let oomPenaltyRmb = 0;
  let eventBonusRmb = 0;
  let gpuLeaseIncomeRmb = 0;
  let regionalBonusRmb = 0;
  let financingCostRmb = 0;
  let ownModelRevenueRmb = 0;
  const events: string[] = [];

  // Late-game 15th AI Vendor public API revenue & serving cost
  let ownModelServeCostRmb = 0;
  if (state.market?.ownModel?.launched) {
    const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
    const ownPerf = evaluateOwnModelPerformance({
      ownModel: state.market.ownModel,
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
    ownModelRevenueRmb = ownPerf.weeklyPublicRevenueRmb;
    ownModelServeCostRmb = ownPerf.weeklyServeCostRmb;
    revenueRmb += ownModelRevenueRmb;
    if (ownModelRevenueRmb > 0) {
      events.push(
        `🏆 第 15 大厂商自研模型「${state.market.ownModel.modelName}」(Arena #${ownPerf.arenaRank} · Elo ${ownPerf.arenaElo}) 对外 API 创收 +¥${ownModelRevenueRmb.toLocaleString()}（份额 ${ownPerf.marketSharePct}%）`
      );
    }
  }

  const activePolicy = state.market ? getActivePolicyShock(state.market) : null;
  const lifeBonus = computeLifeAndBondBonuses(state);
  const regionProfile = state.market
    ? REGIONAL_PROFILES[state.market.datacenterRegion ?? 'east']
    : REGIONAL_PROFILES.east;

  if (lifeBonus.weeklyCashBonusRmb > 0) {
    eventBonusRmb += lifeBonus.weeklyCashBonusRmb;
    events.push(
      `🏡 基地装潢 / Bot 副业与 5♥ 掌门人羁绊祝福：每周额外创收 +¥${lifeBonus.weeklyCashBonusRmb.toLocaleString()}`
    );
  }

  if (state.market) {
    const div = computeWeeklyPortfolioDividend(state.market);
    if (div.dividendRmb > 0) {
      eventBonusRmb += div.dividendRmb;
      events.push(
        `💰 智算股票 / ETF 长期持股现金分红（${div.payingCount} 家巨头派息）：+¥${div.dividendRmb.toLocaleString()}`
      );
    }
  }

  if (evt && evt.localGpuBonusRmb > 0 && state.stack.deployMode === 'local_gpu' && !state.stack.isOom) {
    eventBonusRmb += evt.localGpuBonusRmb;
    events.push(`📰 行业红利：本地显卡架构吃到本周头条红利 +¥${evt.localGpuBonusRmb.toLocaleString()}！`);
  }

  // Regional compliance / sovereignty revenue bonus on clean or private deployments
  if (
    state.market &&
    revenueRmb > 0 &&
    (state.stack.deployMode === 'local_gpu' || state.completedLabs.lab2)
  ) {
    const policyExtraPct =
      activePolicy &&
      (activePolicy.region === 'global' || activePolicy.region === state.market.datacenterRegion)
        ? activePolicy.privateRevenueBonusPct
        : 0;
    const totalRegionalPct =
      (state.market.datacenterRegion === 'frontier' ? regionProfile.complianceRevenueBonusPct : 0) +
      policyExtraPct;
    if (totalRegionalPct > 0) {
      regionalBonusRmb = Math.round((revenueRmb * totalRegionalPct) / 100);
      eventBonusRmb += regionalBonusRmb;
      events.push(
        `🌍 区域合规与政策溢价 (${regionProfile.hubLabel} +${totalRegionalPct}%)：+¥${regionalBonusRmb.toLocaleString()}`
      );
    }
  }

  // Idle GPU compute leasing to the global virtual compute grid
  if (state.market?.leaseIdleGpu && state.stack.ownedGpuIds.length > 0) {
    const greenLeaseBoost = activePolicy?.id === 'pol-east-green-power' && state.market.datacenterRegion === 'east' ? 1.25 : 1.0;
    for (const gid of state.stack.ownedGpuIds) {
      const quote = state.market.gpuQuotes.find((q) => q.gpuId === gid);
      if (!quote) continue;
      const isPrimaryActive = state.stack.deployMode === 'local_gpu' && state.stack.activeGpuId === gid;
      if (isPrimaryActive && state.stack.isOom) continue;
      const baseYield = isPrimaryActive
        ? quote.weeklyIdleLeaseYieldRmb
        : Math.round(quote.weeklyIdleLeaseYieldRmb * 2.1);
      gpuLeaseIncomeRmb += Math.round(baseYield * greenLeaseBoost);
    }
    if (gpuLeaseIncomeRmb > 0) {
      eventBonusRmb += gpuLeaseIncomeRmb;
      events.push(
        `⚡ 算力并网出租：自有显卡闲时接入全球算力交易所，额外创收 +¥${gpuLeaseIncomeRmb.toLocaleString()}！`
      );
    }
  }

  if (state.stack.deployMode === 'cloud_api') {
    const rawApiCost = Math.round(
      totalMillionTokens * effectiveCloudPrice * (1 - lifeBonus.apiDiscountPct / 100)
    );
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
    const powerMult =
      (state.market ? getEffectiveRegionPowerMultiplier(state.market) : 1.0) *
      (1 - lifeBonus.gpuPowerDiscountPct / 100);
    const carbonTax = regionProfile.carbonTaxRmbPerGpu * Math.max(1, state.stack.ownedGpuIds.length);
    apiOrComputeCostRmb =
      Math.round(vram.selfHostWeeklyCostRmb * powerMult) + carbonTax + ownModelServeCostRmb;
    if (vram.isOom) {
      oomPenaltyRmb = Math.round(revenueRmb * 0.42 + 2500);
      events.push(
        `⚠️ 显卡显存溢出 (OOM ${vram.totalRequiredGB}GB/${vram.availableVramGB}GB)，服务宕机赔偿 ¥${oomPenaltyRmb.toLocaleString()}！`
      );
    }
  }

  const evtHalluMult = evt ? evt.hallucinationPenaltyMultiplier : 1.0;
  const adjustedHallu = Math.max(0.015, effectiveHallu - lifeBonus.hallucinationReducePct / 100);
  const excessHallu = Math.max(0, adjustedHallu - 0.06);
  const hallucinationPenaltyRmb = Math.round(
    weightedHalluSensitivity * excessHallu * 0.85 * evtHalluMult
  );
  if (hallucinationPenaltyRmb > 400) {
    events.push(
      `🚨 模型幻觉率 ${(adjustedHallu * 100).toFixed(1)}%，客户退款扣款 ¥${hallucinationPenaltyRmb.toLocaleString()}`
    );
  } else if (revenueRmb > 0) {
    events.push('✅ 线上 AI 服务交付稳定，客户口碑持续上升！');
  }

  // Financing costs: GPU-backed credit interest + short-selling stock borrow fees
  if (state.market) {
    const loanPrincipal = state.market.capital?.gpuLoanPrincipalRmb ?? 0;
    const loanRate = state.market.capital?.weeklyLoanInterestRate ?? 0.025;
    const loanInterest = Math.round(loanPrincipal * loanRate);
    let shortBorrowFee = 0;
    for (const pos of Object.values(state.market.shortPositions ?? {})) {
      if (pos && pos.shares > 0) {
        shortBorrowFee += Math.round(pos.collateralRmb * SHORT_WEEKLY_BORROW_RATE);
      }
    }
    financingCostRmb = loanInterest + shortBorrowFee;
    if (financingCostRmb > 0) {
      events.push(
        `🏦 资本息费：算力贷利息 ¥${loanInterest.toLocaleString()} + 融券做空息 ¥${shortBorrowFee.toLocaleString()}`
      );
    }
  }

  const fixedOpsCostRmb = state.fixedWeeklyOpsRmb + financingCostRmb;
  const netProfitRmb =
    revenueRmb +
    eventBonusRmb -
    apiOrComputeCostRmb -
    fixedOpsCostRmb -
    hallucinationPenaltyRmb -
    oomPenaltyRmb;

  return {
    week: state.week,
    revenueRmb,
    apiOrComputeCostRmb,
    creditsSavedRmb,
    fixedOpsCostRmb,
    hallucinationPenaltyRmb,
    oomPenaltyRmb,
    eventBonusRmb,
    gpuLeaseIncomeRmb,
    regionalBonusRmb,
    financingCostRmb,
    ownModelRevenueRmb,
    activeProviderName,
    netProfitRmb,
    cashAfterRmb: state.cashRmb + netProfitRmb,
    totalMillionTokens,
    effectiveHallucinationPct: Number((adjustedHallu * 100).toFixed(1)),
    events,
  };
}

export function advanceWeekPure(state: GameState): GameState {
  if (state.gameOutcome !== 'playing') return state;

  const lifeBonus = computeLifeAndBondBonuses(state);
  const report = previewWeeklyEconomics(state);
  const nextCash = report.cashAfterRmb;
  const creditsSpentOnApi = Math.ceil(report.creditsSavedRmb / 5);
  const nextCredits = Math.max(
    0,
    state.computeCredits - creditsSpentOnApi + lifeBonus.weeklyCreditsBonus
  );
  const nextWeek = state.week + 1;

  let repDelta = lifeBonus.weeklyReputationBonus;
  if (report.oomPenaltyRmb > 0) repDelta -= 7;
  else if (report.effectiveHallucinationPct > 18) repDelta -= 4;
  else if (report.effectiveHallucinationPct <= 9 && report.revenueRmb > 0) repDelta += 4;
  if (state.completedLabs.lab4) repDelta += 1;

  const nextReputation = Math.max(0, Math.min(100, state.reputation + repDelta));

  const appMasteryVictory =
    !state.endlessMode &&
    nextCash >= state.targetCashRmb &&
    (state.completedLabs.lab5 ||
      (state.completedAppTaskIds.length >= 6 && state.stack.ownedGpuIds.length > 0));

  let gameOutcome: GameState['gameOutcome'] = 'playing';
  if (nextCash < -12000) {
    gameOutcome = 'bankrupt';
  } else if (appMasteryVictory) {
    gameOutcome = 'victory';
  } else if (!state.endlessMode && nextWeek > state.maxWeeks) {
    gameOutcome = nextCash >= state.targetCashRmb ? 'victory' : 'bankrupt';
  }

  const nextCrisis = CRISIS_QUESTS.find(
    (q) => q.triggerWeek <= nextWeek && !state.resolvedQuestIds.includes(q.id)
  );

  const completedCompanies: CompanyId[] = ALL_COMPANIES.filter((c) =>
    state.completedAppTaskIds.includes(c.appTask.id)
  ).map((c) => c.id);
  const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
  const valuationNow = state.market
    ? computePlayerValuation({
        weeklyRevenueRmb: report.revenueRmb,
        cashRmb: nextCash,
        ownedGpuIds: state.stack.ownedGpuIds,
        completedTasksCount: state.completedAppTaskIds.length,
        completedLabsCount,
        reputation: nextReputation,
        market: state.market,
      }).totalValuationRmb
    : 120000;

  const stepped = state.market
    ? stepVirtualMarketWeek(state.market, state.endlessMode ? nextWeek : Math.min(state.maxWeeks, nextWeek), {
        completedCompanies,
        ownedOpenModelsCount: state.ownedOpenModels.length,
        playerLocalGpuActive: state.stack.deployMode === 'local_gpu' && !state.stack.isOom,
        playerValuationRmb: valuationNow,
      })
    : {
        nextMarket: createInitialVirtualMarket(),
        futuresSettlementCashRmb: 0,
        shortMarginCallCashRmb: 0,
        marketWireAlerts: [],
      };

  const finalCash = nextCash + stepped.futuresSettlementCashRmb + stepped.shortMarginCallCashRmb;
  let updatedMarket = stepped.nextMarket;

  // Refresh live OwnModel Arena ranking & stats for next week
  if (updatedMarket.ownModel) {
    const perf = evaluateOwnModelPerformance({
      ownModel: updatedMarket.ownModel,
      market: updatedMarket,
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
      reputation: nextReputation,
      isOom: state.stack.isOom,
    });
    updatedMarket = {
      ...updatedMarket,
      openSourceSharePct:
        updatedMarket.ownModel.launched && updatedMarket.ownModel.strategy === 'open_weight'
          ? Math.min(78, updatedMarket.openSourceSharePct + 1)
          : updatedMarket.openSourceSharePct,
      ownModel: {
        ...updatedMarket.ownModel,
        arenaElo: perf.arenaElo,
        arenaRank: perf.arenaRank,
        marketSharePct: perf.marketSharePct,
        githubStars: perf.githubStars,
        weeklyPublicTokensM: perf.weeklyPublicTokensM,
        weeklyPublicRevenueRmb: perf.weeklyPublicRevenueRmb,
        weeklyServeCostRmb: perf.weeklyServeCostRmb,
        capacityOverloaded: perf.capacityOverloaded,
      },
    };
  }

  const enrichedReport: WeeklyFinancialReport = {
    ...report,
    cashAfterRmb: finalCash,
    events: [...report.events, ...stepped.marketWireAlerts],
  };

  const nextWeekClamped = state.endlessMode ? nextWeek : Math.min(state.maxWeeks, nextWeek);
  const triggerRainyCrisis =
    nextWeekClamped >= 4 &&
    !state.seenCutsceneIds.includes('act3_rainy_crisis') &&
    gameOutcome === 'playing';

  return {
    ...state,
    week: nextWeekClamped,
    cashRmb: finalCash,
    computeCredits: nextCredits,
    reputation: nextReputation,
    timeOfDayMinutes: 510, // Wake up refreshed at 08:30!
    stamina: 100,
    wateredPlantToday: false,
    pettedBotToday: false,
    pettedCatToday: false,
    chattedThisWeekIds: [],
    giftedThisWeekIds: [],
    market: updatedMarket,
    financialHistory: [...state.financialHistory, enrichedReport],
    activeCrisisModalId: gameOutcome === 'playing' && nextCrisis ? nextCrisis.id : null,
    activeCutsceneId: triggerRainyCrisis ? 'act3_rainy_crisis' : state.activeCutsceneId,
    pendingWeeklyReportWeek: enrichedReport.week,
    gameOutcome,
  };
}
