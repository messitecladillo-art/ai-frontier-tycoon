/**
 * Wave 33 (Phase DK): Wall-Street AI Black Swan Portfolio Stress Tester.
 * Runs non-destructive scenario shocks against the player's REAL live portfolio,
 * short positions, GPU futures, and cash buffer to teach portfolio hedging & AI supply-chain risk.
 */

import type { MarketCamp, VirtualMarketState } from './virtualMarket';

export type BlackSwanScenarioId =
  | 'open_source_shock'
  | 'chip_embargo_hbm'
  | 'ai_capex_winter'
  | 'power_grid_crunch'
  | 'mcp_agent_supercycle';

export interface BlackSwanScenarioDef {
  id: BlackSwanScenarioId;
  title: string;
  badge: string;
  accent: string;
  headline: string;
  campShocksPct: Record<MarketCamp, number>;
  gpuFutureShockPct: number;
  hedgingLesson: string;
}

export const BLACK_SWAN_SCENARIOS: BlackSwanScenarioDef[] = [
  {
    id: 'open_source_shock',
    title: '⚡ 开源核弹：新 MoE 推理成本再降 90%',
    badge: '结构分化冲击',
    accent: '#38bdf8',
    headline: '顶级开源权重免费发布，闭源高价 API 承压回调，开源先驱与下游多模态/Agent 暴涨！',
    campShocksPct: {
      compute: 8,
      closed_frontier: -18,
      open_weight: 22,
      multimodal_agent: 16,
    },
    gpuFutureShockPct: 6,
    hedgingLesson: '不要把全部筹码押在单一闭源阵营；配置开源权重 + 下游应用或适度对冲可化危为机！',
  },
  {
    id: 'chip_embargo_hbm',
    title: '🚢 HBM 高带宽显存断供 & 出口管制升级',
    badge: '硬件供应链震荡',
    accent: '#f59e0b',
    headline: '先进封装产能告急，GPU 现货与算力期货飙升 +35%，算力卖水人与自主替代路线领涨！',
    campShocksPct: {
      compute: 18,
      closed_frontier: -10,
      open_weight: 14,
      multimodal_agent: -8,
    },
    gpuFutureShockPct: 35,
    hedgingLesson: '持有 GPU 算力多头期货或自有显卡资产，在供应链涨价危机中就是最强天然看涨期权！',
  },
  {
    id: 'ai_capex_winter',
    title: '❄️ 华尔街 AI 资本开支寒冬（全板块回撤）',
    badge: '极端系统性风险',
    accent: '#fb7185',
    headline: '云巨头宣布下调年度 CapEx 预期，全市场风险偏好骤降，14 巨头普跌 16%~26%！',
    campShocksPct: {
      compute: -26,
      closed_frontier: -22,
      open_weight: -16,
      multimodal_agent: -20,
    },
    gpuFutureShockPct: -20,
    hedgingLesson: '保留 ≥20% 现金安全垫 + 少量高估值标的融券空单对冲，才能在熊市底部笑着抄底！',
  },
  {
    id: 'power_grid_crunch',
    title: '🔋 欧美电网限电 + 工业电价翻倍',
    badge: '能源与算力博弈',
    accent: '#a855f7',
    headline: '超大规模耗电中心面临绿电瓶颈，高能效开源小模型与低电价区域受益！',
    campShocksPct: {
      compute: -12,
      closed_frontier: -14,
      open_weight: 15,
      multimodal_agent: 6,
    },
    gpuFutureShockPct: -8,
    hedgingLesson: 'AI 算力的尽头是电力！把机房迁往绿电低电价区域 + 布局高能效开源生态可逆势获利。',
  },
  {
    id: 'mcp_agent_supercycle',
    title: '🤖 国民级 MCP Agent 全面爆发（超级牛市）',
    badge: '全行业狂飙',
    accent: '#34d399',
    headline: '亿级个人与企业 Agent 接入真实工作流，算力、闭源、开源与多模态齐飞！注意空单爆仓风险！',
    campShocksPct: {
      compute: 24,
      closed_frontier: 20,
      open_weight: 26,
      multimodal_agent: 32,
    },
    gpuFutureShockPct: 28,
    hedgingLesson: '超级牛市中切忌逆势裸奔重仓做空——空单亏损理论上没有上限，必须及时止损！',
  },
];

export interface StressTestReport {
  scenario: BlackSwanScenarioDef;
  baselineNetWorthRmb: number;
  longDeltaRmb: number;
  shortDeltaRmb: number;
  futuresDeltaRmb: number;
  totalShockPnlRmb: number;
  projectedNetWorthRmb: number;
  drawdownPct: number;
  resilienceGrade: 'S 顶级对冲' | 'A 稳健防御' | 'B 适中抗压' | 'C 波动较大' | 'D 高危裸奔';
  actionableAdvice: string;
}

export function runPortfolioStressTest(
  market: VirtualMarketState,
  cashRmb: number,
  scenarioId: BlackSwanScenarioId
): StressTestReport {
  const scenario =
    BLACK_SWAN_SCENARIOS.find((s) => s.id === scenarioId) ?? BLACK_SWAN_SCENARIOS[0];

  let longValue = 0;
  let longDelta = 0;
  for (const [cid, pos] of Object.entries(market.portfolio)) {
    if (!pos || pos.shares <= 0) continue;
    const asset = market.companies[cid as keyof typeof market.companies];
    if (!asset) continue;
    const mv = asset.sharePriceRmb * pos.shares;
    const shockRate = (scenario.campShocksPct[asset.camp] ?? 0) / 100;
    longValue += mv;
    longDelta += mv * shockRate;
  }

  let shortCollateral = 0;
  let shortDelta = 0;
  for (const [cid, pos] of Object.entries(market.shortPositions)) {
    if (!pos || pos.shares <= 0) continue;
    const asset = market.companies[cid as keyof typeof market.companies];
    if (!asset) continue;
    const notional = asset.sharePriceRmb * pos.shares;
    const shockRate = (scenario.campShocksPct[asset.camp] ?? 0) / 100;
    shortCollateral += pos.collateralRmb;
    // Short gains when stock falls, loses when stock rises
    shortDelta += -notional * shockRate;
  }

  let futuresMargin = 0;
  let futuresDelta = 0;
  for (const fut of market.gpuFutures) {
    const quote = market.gpuQuotes.find((q) => q.gpuId === fut.gpuId);
    const spot = quote?.spotPriceRmb ?? fut.strikePriceRmb;
    const notional = spot * fut.contracts;
    futuresMargin += fut.marginLockedRmb;
    futuresDelta += notional * (scenario.gpuFutureShockPct / 100);
  }

  const baselineNetWorthRmb = Math.max(
    1,
    Math.round(cashRmb + longValue + shortCollateral + futuresMargin)
  );
  const totalShockPnlRmb = Math.round(longDelta + shortDelta + futuresDelta);
  const projectedNetWorthRmb = Math.max(0, baselineNetWorthRmb + totalShockPnlRmb);
  const drawdownPct = Number(((totalShockPnlRmb / baselineNetWorthRmb) * 100).toFixed(1));

  let resilienceGrade: StressTestReport['resilienceGrade'] = 'B 适中抗压';
  if (drawdownPct >= 5) resilienceGrade = 'S 顶级对冲';
  else if (drawdownPct >= -4) resilienceGrade = 'A 稳健防御';
  else if (drawdownPct >= -12) resilienceGrade = 'B 适中抗压';
  else if (drawdownPct >= -22) resilienceGrade = 'C 波动较大';
  else resilienceGrade = 'D 高危裸奔';

  const actionableAdvice =
    longValue === 0 && shortCollateral === 0 && futuresMargin === 0
      ? '当前你 100% 持有现金，完全免疫二级市场波动；可先定投 1 份 AI 主题 ETF 体验分散配置的抗震威力！'
      : drawdownPct >= 0
      ? `你的持仓结构在「${scenario.title.split('：')[0]}」下反而逆势赚取 +¥${totalShockPnlRmb.toLocaleString()}，对冲布局非常漂亮！`
      : `若该黑天鹅来袭，你的总净值预计回撤 ${Math.abs(drawdownPct)}%。${scenario.hedgingLesson}`;

  return {
    scenario,
    baselineNetWorthRmb,
    longDeltaRmb: Math.round(longDelta),
    shortDeltaRmb: Math.round(shortDelta),
    futuresDeltaRmb: Math.round(futuresDelta),
    totalShockPnlRmb,
    projectedNetWorthRmb,
    drawdownPct,
    resilienceGrade,
    actionableAdvice,
  };
}
