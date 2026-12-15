import { GPU_CLUSTERS } from '@/engine/ai/vramScaling';
import { pickWeeklyIndustryEvent } from './industryEvents';
import type { CompanyId } from './types';

export type MarketCamp = 'compute' | 'closed_frontier' | 'open_weight' | 'multimodal_agent';

export type ApiProviderId = 'cloud_standard' | 'openai' | 'anthropic' | 'deepseek' | 'qwen' | 'kimi';

export type RegionId = 'east' | 'west' | 'frontier';

export type FundingRoundId = 'angel' | 'pre_a' | 'series_a' | 'ipo';

export interface WorldEpochDef {
  index: number;
  code: string;
  title: string;
  timeframe: string;
  headline: string;
  lore: string;
  supplyChainLesson: string;
  computeBias: number;
  tokenPriceBias: number;
  openSourceTargetPct: number;
  demandHeatBias: number;
}

export interface ApiProviderMarketSpec {
  id: ApiProviderId;
  companyId?: CompanyId;
  name: string;
  modelTag: string;
  camp: 'balanced' | 'closed' | 'open';
  basePricePer1MTokensRmb: number;
  spotPricePer1MTokensRmb: number;
  weeklyChangePct: number;
  arenaElo: number;
  hallucinationDelta: number;
  latencyMs: number;
  marketSharePct: number;
  note: string;
}

export interface GpuMarketQuote {
  gpuId: string;
  name: string;
  vramGB: number;
  basePriceRmb: number;
  spotPriceRmb: number;
  resaleValueRmb: number;
  weeklyChangePct: number;
  hourlyCloudRentRmb: number;
  weeklyIdleLeaseYieldRmb: number;
  supplyStatus: '紧缺抢购' | '供需平衡' | '渠道促销';
}

export interface CompanyMarketAsset {
  companyId: CompanyId;
  ticker: string;
  name: string;
  region: '西区硅谷' | '东区国产' | '先锋超算';
  camp: MarketCamp;
  campLabel: string;
  sharePriceRmb: number;
  prevSharePriceRmb: number;
  weeklyChangePct: number;
  valuationBillionUsd: number;
  priceHistory: number[];
  driverTag: string;
  catalystNote: string;
}

export interface SectorDemandHeat {
  id: 'consumer_video' | 'dev_agent' | 'finance_legal' | 'sovereign_private';
  name: string;
  heatMultiplier: number;
  weeklyChangePct: number;
  summary: string;
}

export interface MarketChronicleEntry {
  week: number;
  epochTitle: string;
  headline: string;
  supplyChainTrace: string;
  computeDeltaPct: number;
  tokenDeltaPct: number;
  topGainerTicker: string;
  topGainerPct: number;
  topLoserTicker: string;
  topLoserPct: number;
}

export interface PortfolioHolding {
  shares: number;
  avgCostRmb: number;
}

export interface ShortPosition {
  shares: number;
  entryPriceRmb: number;
  collateralRmb: number; // 100% cash collateral locked at entry
}

export interface GpuFutureContract {
  id: string;
  gpuId: string;
  gpuName: string;
  contracts: number; // number of GPU units locked
  strikePriceRmb: number;
  marginLockedRmb: number; // 25% margin per contract
  openedWeek: number;
  expiryWeek: number; // openedWeek + 4
}

export interface RegionalMacroProfile {
  id: RegionId;
  name: string;
  hubLabel: string;
  electricityRmbPerKwh: number;
  powerOpsMultiplier: number; // scales local GPU weekly power/ops
  gpuImportMultiplier: number; // scales local spot purchase cost
  complianceRevenueBonusPct: number; // extra revenue on clean/private deployments
  carbonTaxRmbPerGpu: number;
  pros: string;
  cons: string;
}

export interface RegionalPolicyShock {
  id: string;
  region: RegionId | 'global';
  tag: '能源补贴' | '出口管制' | '主权碳税' | '电网告急' | '央行放水';
  headline: string;
  detail: string;
  powerMultiplierDelta: Record<RegionId, number>;
  gpuSpotDeltaPct: number;
  valuationMultipleDelta: number;
  loanRateMultiplier: number;
  privateRevenueBonusPct: number;
  campShock: Partial<Record<MarketCamp, number>>;
}

export interface FundingRoundSpec {
  id: FundingRoundId;
  title: string;
  investorName: string;
  investorRole: string;
  raiseCashRmb: number;
  dilutionPct: number;
  minValuationRmb: number;
  minTasksOrLabs: number;
  pitchHook: string;
  perkLabel: string;
}

export interface CapitalMarketState {
  founderEquityPct: number; // starts 100%
  completedRounds: FundingRoundId[];
  totalRaisedRmb: number;
  gpuLoanPrincipalRmb: number;
  weeklyLoanInterestRate: number; // baseline 0.025 (2.5%/wk)
  ipoCompleted: boolean;
  valuationHistoryRmb: number[];
}

export interface NextWeekForecastSignal {
  confidencePct: number;
  headline: string;
  expectedWinners: string;
  expectedPressured: string;
  suggestedPlay: string;
}

export interface AiQuantSignal {
  id: string;
  priority: 'high' | 'medium' | 'info';
  category: '路由套利' | '多空对冲' | '算力期货' | '跨区能源' | '资本融资';
  title: string;
  rationale: string;
  actionHint: string;
}

export type OwnModelStrategy = 'closed_api' | 'open_weight';

export interface OwnModelState {
  launched: boolean;
  modelName: string;
  strategy: OwnModelStrategy;
  pricePer1MTokensRmb: number; // player sets public API price ¥2..¥35
  arenaElo: number;
  arenaRank: number; // 1..7 on live global leaderboard
  marketSharePct: number; // 0..32%
  githubStars: number;
  weeklyPublicTokensM: number;
  weeklyPublicRevenueRmb: number;
  weeklyServeCostRmb: number;
  capacityOverloaded: boolean;
  launchedWeek: number | null;
}

export interface NegotiationPerksState {
  vcDilutionDiscountPct: number; // 0..5% off next VC round dilution
  jensenExtraDiscountPct: number; // 0..8% extra off Jensen GPU shop
  vcLeverageScore: number; // 0..100
  jensenLeverageScore: number; // 0..100
  lastSummary: string | null;
}

export interface MidLateUnlockStatus {
  negotiationUnlocked: boolean;
  negotiationReason: string;
  ownModelUnlocked: boolean;
  ownModelChecklist: Array<{ label: string; done: boolean }>;
  currentPhaseLabel: '前期 · 探索与存活' | '中期 · 资本与谈判' | '后期 · 成为第 15 家 AI 巨头';
}

export interface ArenaLeaderboardRow {
  rank: number;
  id: string;
  name: string;
  vendor: string;
  elo: number;
  pricePer1MRmb: number;
  marketSharePct: number;
  campLabel: string;
  isPlayer?: boolean;
}

export interface VirtualMarketState {
  epochIndex: number;
  globalComputeIndex: number;
  tokenPriceIndexRmb: number;
  openSourceSharePct: number;
  regulationPressure: number;
  jevonsDemandMultiplier: number;
  gpuSpotMultiplier: number;
  activeApiProviderId: ApiProviderId;
  leaseIdleGpu: boolean;
  datacenterRegion: RegionId;
  activePolicyId: string | null;
  apiProviders: ApiProviderMarketSpec[];
  gpuQuotes: GpuMarketQuote[];
  companies: Record<CompanyId, CompanyMarketAsset>;
  sectors: SectorDemandHeat[];
  portfolio: Partial<Record<CompanyId, PortfolioHolding>>;
  shortPositions: Partial<Record<CompanyId, ShortPosition>>;
  gpuFutures: GpuFutureContract[];
  capital: CapitalMarketState;
  ownModel: OwnModelState;
  negotiation: NegotiationPerksState;
  realizedTradingProfitRmb: number;
  chronicle: MarketChronicleEntry[];
}

export const MARKET_TX_FEE_RATE = 0.002; // 0.2% brokerage fee
export const SHORT_WEEKLY_BORROW_RATE = 0.012; // 1.2%/wk stock borrow fee
export const GPU_FUTURE_MARGIN_RATE = 0.25; // 25% futures initial margin
export const REGION_MIGRATION_FEE_RMB = 1500;

export const REGIONAL_PROFILES: Record<RegionId, RegionalMacroProfile> = {
  east: {
    id: 'east',
    name: '东区 · 东数西算绿电枢纽',
    hubLabel: '杭州 / 贵安绿电',
    electricityRmbPerKwh: 0.48,
    powerOpsMultiplier: 0.68,
    gpuImportMultiplier: 1.08,
    complianceRevenueBonusPct: 4,
    carbonTaxRmbPerGpu: 0,
    pros: '工业绿电仅 ¥0.48/度（机柜电费直降 32%），国产开源生态补贴丰厚。',
    cons: '受高端算力出口管制影响，顶级 A100/H100 现货常带溢价。',
  },
  west: {
    id: 'west',
    name: '西区 · 硅谷算力走廊',
    hubLabel: '加州 / 德州超算',
    electricityRmbPerKwh: 1.32,
    powerOpsMultiplier: 1.24,
    gpuImportMultiplier: 0.96,
    complianceRevenueBonusPct: 6,
    carbonTaxRmbPerGpu: 120,
    pros: '买卡渠道最顺畅（GPU 现货 -4%），出海高客单商业氛围浓厚。',
    cons: '硅谷变电站电力紧缺、电费昂贵（机柜运维 +24%）。',
  },
  frontier: {
    id: 'frontier',
    name: '先锋区 · 欧洲主权水电冷算中心',
    hubLabel: '巴黎 / 北欧水电',
    electricityRmbPerKwh: 0.66,
    powerOpsMultiplier: 0.82,
    gpuImportMultiplier: 1.02,
    complianceRevenueBonusPct: 16,
    carbonTaxRmbPerGpu: 80,
    pros: '北欧水电自然散热省电，且 AI Act 主权合规溢价使私有/干净模型营收 +16%！',
    cons: '未做合规清洗的模型可能吃监管罚单，另收轻量级碳排放税。',
  },
};

export const REGIONAL_POLICY_SHOCKS: RegionalPolicyShock[] = [
  {
    id: 'pol-east-green-power',
    region: 'east',
    tag: '能源补贴',
    headline: '⚡ 东数西算绿电直供补贴落地：东区机柜电费再降 30%，算力出租大涨！',
    detail: '东区机房运营电费大幅走低，且西部绿电节点接入全国算力网，本地显卡并网收益飙升！',
    powerMultiplierDelta: { east: -0.25, west: 0, frontier: 0 },
    gpuSpotDeltaPct: 0,
    valuationMultipleDelta: 0.6,
    loanRateMultiplier: 1.0,
    privateRevenueBonusPct: 5,
    campShock: { open_weight: 0.05, compute: 0.02 },
  },
  {
    id: 'pol-export-control',
    region: 'east',
    tag: '出口管制',
    headline: '🚧 高端算力出口管制升级：顶级显卡现货跳涨 +10%，国产算法优化概念暴走！',
    detail: '硬件买卡成本走高，持有 GPU 多头期货或二手卡的团队大赚；同时倒逼开源 MoE 与算力压缩巨头估值抬升。',
    powerMultiplierDelta: { east: 0, west: 0, frontier: 0 },
    gpuSpotDeltaPct: 10,
    valuationMultipleDelta: 0.2,
    loanRateMultiplier: 1.0,
    privateRevenueBonusPct: 4,
    campShock: { compute: 0.06, open_weight: 0.08, closed_frontier: -0.03 },
  },
  {
    id: 'pol-eu-ai-act',
    region: 'frontier',
    tag: '主权碳税',
    headline: '🌿 欧洲 AI Act 主权合规与碳税生效：先锋区私有部署溢价飙升 +18%！',
    detail: '欧盟强推数据主权与绿色算力标准：机房部署在先锋区且通过合规验收的团队享受超高政企溢价。',
    powerMultiplierDelta: { east: 0, west: 0.08, frontier: -0.05 },
    gpuSpotDeltaPct: 2,
    valuationMultipleDelta: 0.5,
    loanRateMultiplier: 1.0,
    privateRevenueBonusPct: 18,
    campShock: { open_weight: 0.04, closed_frontier: 0.03, multimodal_agent: 0.02 },
  },
  {
    id: 'pol-west-grid-crunch',
    region: 'west',
    tag: '电网告急',
    headline: '🔥 硅谷变电站电网告急预警：西区电价飙升 +30%，算力租赁溢价井喷！',
    detail: '十万卡集群抽干区域供电，西区本地机房电费暴涨；把机柜迁到东区或北欧水电中心立省大笔现金！',
    powerMultiplierDelta: { east: -0.05, west: 0.3, frontier: -0.08 },
    gpuSpotDeltaPct: 7,
    valuationMultipleDelta: -0.3,
    loanRateMultiplier: 1.1,
    privateRevenueBonusPct: 0,
    campShock: { compute: 0.09, closed_frontier: -0.04 },
  },
  {
    id: 'pol-rate-cut',
    region: 'global',
    tag: '央行放水',
    headline: '💸 全球科技流动性宽松：AI 独角兽估值倍数暴涨 +2.0x，算力贷利率腰斩！',
    detail: '一线 VC 基金弹药充足，现在是一级市场融资与申请低息算力贷买 H100 集群的黄金窗口！',
    powerMultiplierDelta: { east: 0, west: 0, frontier: 0 },
    gpuSpotDeltaPct: 3,
    valuationMultipleDelta: 2.0,
    loanRateMultiplier: 0.5,
    privateRevenueBonusPct: 6,
    campShock: { compute: 0.05, closed_frontier: 0.06, open_weight: 0.05, multimodal_agent: 0.07 },
  },
];

export const FUNDING_ROUNDS: FundingRoundSpec[] = [
  {
    id: 'angel',
    title: '天使轮 · 智算加速器',
    investorName: '陆奇 / YC 风格奇绩基金',
    investorRole: '早期技术伯乐',
    raiseCashRmb: 45000,
    dilutionPct: 12,
    minValuationRmb: 180000,
    minTasksOrLabs: 2,
    pitchHook: '验证了应用层落地能力或跑通首个原理实验台，拿第一笔机构弹药买卡扩张！',
    perkLabel: '注入 ¥45,000 现金 · 声誉 +5',
  },
  {
    id: 'pre_a',
    title: 'Pre-A 轮 · 一线科技风投',
    investorName: '红杉 / Benchmark 智算合伙人',
    investorRole: '成长期算力资本',
    raiseCashRmb: 120000,
    dilutionPct: 15,
    minValuationRmb: 650000,
    minTasksOrLabs: 5,
    pitchHook: '拥有稳定在途商业合同与清晰单位经济模型，直接融资上车 A100/双卡集群！',
    perkLabel: '注入 ¥120,000 现金 · 声誉 +8',
  },
  {
    id: 'series_a',
    title: 'A 轮 · 主权财富与算力战投',
    investorName: '全球主权 AI 战投联盟',
    investorRole: '重资产集群资本',
    raiseCashRmb: 280000,
    dilutionPct: 18,
    minValuationRmb: 1600000,
    minTasksOrLabs: 9,
    pitchHook: '跑通本地私有化部署与 Agent 编排壁垒，融资建 H100 机柜并在二级市场呼风唤雨！',
    perkLabel: '注入 ¥280,000 现金 · 声誉 +10',
  },
  {
    id: 'ipo',
    title: '全球智算独角兽 · 敲钟 IPO',
    investorName: '纳斯达克 & 科创板联合承销团',
    investorRole: '公开资本市场终局',
    raiseCashRmb: 600000,
    dilutionPct: 15,
    minValuationRmb: 3200000,
    minTasksOrLabs: 12,
    pitchHook: '跨越估值三百万门槛与超高市场口碑，敲响 AI 时代独角兽上市钟声！',
    perkLabel: '募资 ¥600,000 · 解锁「上市独角兽」徽章',
  },
];

export const WORLD_EPOCHS: WorldEpochDef[] = [
  {
    index: 0,
    code: 'EPOCH I',
    title: '算力荒蛮与百模大战期',
    timeframe: '2024 Q4 · W1~W3',
    headline: '万卡集群军备竞赛白热化，高端显卡一卡难求，闭源旗舰高价把持心智。',
    lore: '全球科技巨头豪掷千亿美元疯抢 GPU 机柜。应用层创业者面临昂贵云端 API 账单，但也正迎来第一波 AI 效率红利。',
    supplyChainLesson: '卖水人法则：大模型混战未分胜负时，上游芯片与算力基础设施最先享受超高溢价。',
    computeBias: 1.08,
    tokenPriceBias: 1.0,
    openSourceTargetPct: 30,
    demandHeatBias: 1.0,
  },
  {
    index: 1,
    code: 'EPOCH II',
    title: '开源奇点与推理价格战',
    timeframe: '2025 H1 · W4~W6',
    headline: '东区与开源社区 MoE 架构撕碎 Token 溢价，云端推理单价腰斩，杰文斯悖论爆发！',
    lore: '当开源权重追平闭源旗舰、百万 Token 跌破几块钱，原本用不起 AI 的中小企业蜂拥入场，全网总调用量反而暴涨 3 倍！',
    supplyChainLesson: '杰文斯悖论：单次推理变便宜并不会消灭算力需求，反而会引爆海量应用场景的调用洪峰。',
    computeBias: 1.02,
    tokenPriceBias: 0.68,
    openSourceTargetPct: 52,
    demandHeatBias: 1.15,
  },
  {
    index: 2,
    code: 'EPOCH III',
    title: '慢思考与 MCP 万物互联纪元',
    timeframe: '2025 H2 · W7~W9',
    headline: 'Test-Time Compute 推理期缩放与 MCP 协议普及，AI 从“聊天框”进化为“数字员工”。',
    lore: '企业不再为纯对话买单，而是重金采购带工具权限、低幻觉、可审计的 Agent 工作流；同时深度思考拉长了单次推理 Token 消耗。',
    supplyChainLesson: '价值链下移：模型底座逐渐水电化，真正高毛利流向懂业务数据、安全护栏与 MCP 编排的 Agent 层。',
    computeBias: 1.14,
    tokenPriceBias: 0.62,
    openSourceTargetPct: 60,
    demandHeatBias: 1.24,
  },
  {
    index: 3,
    code: 'EPOCH IV',
    title: '全球智算平权与 AGI 临界点',
    timeframe: '2026+ · W10~W12',
    headline: '全球智算网络像电网一样并网调度，私有化算力节点与超级个体百花齐放。',
    lore: '无论是一人公司还是跨国企业，都能按需混搭闭源旗舰、本地量化权重与跨厂商路由；掌握全栈规律的掌舵人迎来估值大爆发。',
    supplyChainLesson: '终局格局：云端大模型 + 边缘私有算力 + 多模型路由套利，成为 AI 时代的标配基建。',
    computeBias: 1.06,
    tokenPriceBias: 0.54,
    openSourceTargetPct: 68,
    demandHeatBias: 1.32,
  },
];

interface SeedCompanyConfig {
  companyId: CompanyId;
  ticker: string;
  name: string;
  region: '西区硅谷' | '东区国产' | '先锋超算';
  camp: MarketCamp;
  campLabel: string;
  basePriceRmb: number;
  baseValuationB: number;
  betaCompute: number;
  betaOpenSource: number;
  betaAgent: number;
  betaSafety: number;
  initialDriver: string;
}

const SEED_COMPANIES: SeedCompanyConfig[] = [
  {
    companyId: 'nvidia',
    ticker: 'NVDA',
    name: '绿厂算力 (NVIDIA)',
    region: '西区硅谷',
    camp: 'compute',
    campLabel: '算力基建',
    basePriceRmb: 980,
    baseValuationB: 3250,
    betaCompute: 1.35,
    betaOpenSource: 0.15,
    betaAgent: 0.55,
    betaSafety: 0.05,
    initialDriver: '全球算力卖水人 · CUDA 护城河',
  },
  {
    companyId: 'openai',
    ticker: 'OAI',
    name: '星门模型 (OpenAI)',
    region: '西区硅谷',
    camp: 'closed_frontier',
    campLabel: '闭源旗舰',
    basePriceRmb: 720,
    baseValuationB: 300,
    betaCompute: -0.2,
    betaOpenSource: -0.75,
    betaAgent: 0.7,
    betaSafety: 0.2,
    initialDriver: '消费级心智第一 · 慢思考开创者',
  },
  {
    companyId: 'anthropic',
    ticker: 'ANTH',
    name: '宪章书房 (Anthropic)',
    region: '西区硅谷',
    camp: 'closed_frontier',
    campLabel: '闭源旗舰',
    basePriceRmb: 540,
    baseValuationB: 120,
    betaCompute: -0.15,
    betaOpenSource: -0.35,
    betaAgent: 0.95,
    betaSafety: 1.15,
    initialDriver: 'MCP 协议发起者 · 代码与安全标杆',
  },
  {
    companyId: 'deepmind',
    ticker: 'GDM',
    name: '深度科学 (DeepMind)',
    region: '西区硅谷',
    camp: 'closed_frontier',
    campLabel: '闭源旗舰',
    basePriceRmb: 640,
    baseValuationB: 420,
    betaCompute: 0.35,
    betaOpenSource: -0.2,
    betaAgent: 0.5,
    betaSafety: 0.45,
    initialDriver: '自研 TPU 垂直整合 · 原生多模态',
  },
  {
    companyId: 'meta_hf',
    ticker: 'META',
    name: '羊驼社区 (Meta/HF)',
    region: '西区硅谷',
    camp: 'open_weight',
    campLabel: '开源先驱',
    basePriceRmb: 480,
    baseValuationB: 1450,
    betaCompute: -0.1,
    betaOpenSource: 0.95,
    betaAgent: 0.45,
    betaSafety: 0.1,
    initialDriver: '开源权重标准 · 全球社区基座',
  },
  {
    companyId: 'deepseek',
    ticker: 'DSK',
    name: '深度求索 (DeepSeek)',
    region: '东区国产',
    camp: 'open_weight',
    campLabel: '开源先驱',
    basePriceRmb: 360,
    baseValuationB: 45,
    betaCompute: -0.05,
    betaOpenSource: 1.45,
    betaAgent: 0.65,
    betaSafety: 0.25,
    initialDriver: 'MoE + GRPO 极致算力性价比破局者',
  },
  {
    companyId: 'qwen',
    ticker: 'QWEN',
    name: '通义工坊 (Qwen)',
    region: '东区国产',
    camp: 'open_weight',
    campLabel: '开源先驱',
    basePriceRmb: 410,
    baseValuationB: 260,
    betaCompute: 0.25,
    betaOpenSource: 1.15,
    betaAgent: 0.7,
    betaSafety: 0.35,
    initialDriver: '全尺寸中文开源家族 · 云算一体',
  },
  {
    companyId: 'kimi',
    ticker: 'KIMI',
    name: '月之暗面 (Kimi)',
    region: '东区国产',
    camp: 'multimodal_agent',
    campLabel: '多模态与Agent',
    basePriceRmb: 260,
    baseValuationB: 12,
    betaCompute: -0.25,
    betaOpenSource: 0.2,
    betaAgent: 0.85,
    betaSafety: 0.2,
    initialDriver: '超长上下文与 C 端知识阅读心智',
  },
  {
    companyId: 'zhipu',
    ticker: 'ZHIP',
    name: '智谱清言 (Zhipu)',
    region: '东区国产',
    camp: 'multimodal_agent',
    campLabel: '多模态与Agent',
    basePriceRmb: 290,
    baseValuationB: 18,
    betaCompute: 0.1,
    betaOpenSource: 0.45,
    betaAgent: 1.05,
    betaSafety: 0.6,
    initialDriver: '政企私有化部署与 AutoGLM 智能体',
  },
  {
    companyId: 'doubao',
    ticker: 'BYTE',
    name: '豆包工场 (ByteDance)',
    region: '东区国产',
    camp: 'multimodal_agent',
    campLabel: '多模态与Agent',
    basePriceRmb: 520,
    baseValuationB: 310,
    betaCompute: 0.2,
    betaOpenSource: 0.3,
    betaAgent: 0.9,
    betaSafety: 0.15,
    initialDriver: '国民级流量入口 · 火山引擎高并发推理',
  },
  {
    companyId: 'xai',
    ticker: 'XAI',
    name: '星际算力 (xAI)',
    region: '先锋超算',
    camp: 'compute',
    campLabel: '算力基建',
    basePriceRmb: 460,
    baseValuationB: 95,
    betaCompute: 0.9,
    betaOpenSource: 0.1,
    betaAgent: 0.55,
    betaSafety: -0.15,
    initialDriver: '十万卡超算集群 · 实时信息流推理',
  },
  {
    companyId: 'mistral',
    ticker: 'MIST',
    name: '塞纳开源 (Mistral)',
    region: '先锋超算',
    camp: 'open_weight',
    campLabel: '开源先驱',
    basePriceRmb: 240,
    baseValuationB: 14,
    betaCompute: -0.1,
    betaOpenSource: 1.05,
    betaAgent: 0.45,
    betaSafety: 0.65,
    initialDriver: '欧洲主权 AI · 紧凑高效边缘权重',
  },
  {
    companyId: 'minimax',
    ticker: 'MMAX',
    name: '海螺音影 (MiniMax)',
    region: '先锋超算',
    camp: 'multimodal_agent',
    campLabel: '多模态与Agent',
    basePriceRmb: 250,
    baseValuationB: 10,
    betaCompute: -0.2,
    betaOpenSource: 0.35,
    betaAgent: 0.8,
    betaSafety: 0.25,
    initialDriver: '海螺视频 + 拟人语音全球破圈',
  },
  {
    companyId: 'stepfun',
    ticker: 'STEP',
    name: '阶跃星辰 (StepFun)',
    region: '先锋超算',
    camp: 'multimodal_agent',
    campLabel: '多模态与Agent',
    basePriceRmb: 230,
    baseValuationB: 9,
    betaCompute: 0.05,
    betaOpenSource: 0.5,
    betaAgent: 0.75,
    betaSafety: 0.3,
    initialDriver: '端到端多模态推理与智能终端生态',
  },
];

const SEED_API_PROVIDERS: Omit<ApiProviderMarketSpec, 'spotPricePer1MTokensRmb' | 'weeklyChangePct'>[] = [
  {
    id: 'cloud_standard',
    name: '默认聚合网关 (标准云)',
    modelTag: 'Balanced-Cloud-v1',
    camp: 'balanced',
    basePricePer1MTokensRmb: 18,
    arenaElo: 1285,
    hallucinationDelta: 0,
    latencyMs: 620,
    marketSharePct: 18,
    note: '开局默认免配置路由，价格平稳无惊喜，建议去交易所切换高性价比或高安全路由。',
  },
  {
    id: 'deepseek',
    companyId: 'deepseek',
    name: '深度求索直连 (DeepSeek)',
    modelTag: 'DeepSeek-V3 / R2',
    camp: 'open',
    basePricePer1MTokensRmb: 5.5,
    arenaElo: 1352,
    hallucinationDelta: -0.008,
    latencyMs: 540,
    marketSharePct: 24,
    note: '极致 MoE 性价比之王！价格不到闭源旗舰 1/4，是小微创业团队的救命省钱利器。',
  },
  {
    id: 'qwen',
    companyId: 'qwen',
    name: '通义千问直连 (Qwen)',
    modelTag: 'Qwen-Max / Plus',
    camp: 'open',
    basePricePer1MTokensRmb: 8.2,
    arenaElo: 1340,
    hallucinationDelta: -0.01,
    latencyMs: 420,
    marketSharePct: 19,
    note: '中文语境与工具调用极稳，延迟最低，适合高频电商与政务知识库。',
  },
  {
    id: 'kimi',
    companyId: 'kimi',
    name: '月之暗面直连 (Kimi)',
    modelTag: 'Kimi-Long-2M',
    camp: 'balanced',
    basePricePer1MTokensRmb: 10.8,
    arenaElo: 1330,
    hallucinationDelta: -0.012,
    latencyMs: 590,
    marketSharePct: 11,
    note: '长文档解析不丢头尾，合同审阅与长程记忆场景幻觉更低。',
  },
  {
    id: 'openai',
    companyId: 'openai',
    name: '星门旗舰直连 (OpenAI)',
    modelTag: 'GPT-5o / o3-mini',
    camp: 'closed',
    basePricePer1MTokensRmb: 23.5,
    arenaElo: 1368,
    hallucinationDelta: -0.015,
    latencyMs: 480,
    marketSharePct: 17,
    note: '通用综合能力顶尖、出海客户认牌子，但高频调用账单压力较大。',
  },
  {
    id: 'anthropic',
    companyId: 'anthropic',
    name: '宪章旗舰直连 (Claude)',
    modelTag: 'Claude-4-Sonnet',
    camp: 'closed',
    basePricePer1MTokensRmb: 27.0,
    arenaElo: 1378,
    hallucinationDelta: -0.026,
    latencyMs: 510,
    marketSharePct: 11,
    note: '全网最低幻觉率与最强代码/安全对齐，安全热搜周切过来可大幅避坑赔付！',
  },
];

function deterministicWave(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function getEpochForWeek(week: number): WorldEpochDef {
  if (week <= 3) return WORLD_EPOCHS[0];
  if (week <= 6) return WORLD_EPOCHS[1];
  if (week <= 9) return WORLD_EPOCHS[2];
  return WORLD_EPOCHS[3];
}

export function pickWeeklyPolicyShock(week: number): RegionalPolicyShock | null {
  if (week <= 1) return null;
  return REGIONAL_POLICY_SHOCKS[(week - 2) % REGIONAL_POLICY_SHOCKS.length];
}

export function getActivePolicyShock(market: VirtualMarketState): RegionalPolicyShock | null {
  if (!market.activePolicyId) return null;
  return REGIONAL_POLICY_SHOCKS.find((p) => p.id === market.activePolicyId) ?? null;
}

export function getEffectiveRegionPowerMultiplier(market: VirtualMarketState, region?: RegionId): number {
  const r = region ?? market.datacenterRegion ?? 'east';
  const base = REGIONAL_PROFILES[r].powerOpsMultiplier;
  const pol = getActivePolicyShock(market);
  const delta = pol ? pol.powerMultiplierDelta[r] ?? 0 : 0;
  return Number(Math.max(0.4, base + delta).toFixed(2));
}

export function getNextWeekForecast(currentWeek: number): NextWeekForecastSignal {
  const nextWeek = currentWeek + 1;
  const evt = pickWeeklyIndustryEvent(nextWeek);
  const pol = pickWeeklyPolicyShock(nextWeek);

  if (evt?.id === 'evt-price-war') {
    return {
      confidencePct: 86,
      headline: '供应链密探：东区顶流开源实验室即将深夜发布超低价 MoE 模型，API 价格战一触即发！',
      expectedWinners: 'DSK / QWEN / META（开源阵营暴走）',
      expectedPressured: 'OAI / ANTH（闭源高价毛利短期承压）',
      suggestedPlay: '可提前做多 DSK/QWEN、轻仓做空闭源高估值巨头，并切云端路由至 DeepSeek！',
    };
  }
  if (evt?.id === 'evt-gpu-shortage') {
    return {
      confidencePct: 89,
      headline: '台积电 CoWoS 封装排期告警：超算巨头正紧急扫货十万张 GPU，显卡现货与租赁将跳涨！',
      expectedWinners: 'NVDA / XAI / GPU 多头期货',
      expectedPressured: '高依赖昂贵算力的中游中小模型',
      suggestedPlay: '立刻开仓「GPU 算力多头期货」锁死采购价，做多 NVDA，并开启自有显卡并网出租！',
    };
  }
  if (evt?.id === 'evt-mcp-boom') {
    return {
      confidencePct: 84,
      headline: '开源协议社区风向：MCP 工具接口即将成为企业级 Agent 事实标准！',
      expectedWinners: 'ANTH / ZHIP / BYTE（Agent 与安全编排领跑）',
      expectedPressured: '缺乏工具调用能力的纯聊天包装',
      suggestedPlay: '提前布局 ANTH/ZHIP 多头，并确保你的 Agent 已挂载 ≥2 个 MCP 工具吃满 +20% 营收红利！',
    };
  }
  if (evt?.id === 'evt-1yuan-scandal') {
    return {
      confidencePct: 82,
      headline: '安全研究员私下披露：多家竞品 AI 客服存在高危提示词注入漏洞，全网安全热搜即将引爆！',
      expectedWinners: 'ANTH / ZHIP（安全对齐与合规护盾受追捧）',
      expectedPressured: 'XAI / 裸奔无护栏应用',
      suggestedPlay: '提前把 API 路由切到 Claude（-2.6% 幻觉护盾）并开启安全护栏，做多 ANTH！',
    };
  }
  if (evt?.id === 'evt-openweight-drop') {
    return {
      confidencePct: 87,
      headline: '开源社区传闻：新一轮 14B 旗舰开源权重即将刷榜，私有化显卡部署迎来黄金期！',
      expectedWinners: 'DSK / QWEN / MIST / 本地显卡机主',
      expectedPressured: '纯高价闭源云 API',
      suggestedPlay: '做多开源阵营，若尚未买卡可趁本周渠道回落用算力贷+积分拿下 4090/A100！',
    };
  }
  return {
    confidencePct: 81,
    headline: pol
      ? `地缘与能源前瞻：${pol.tag}信号升温（${pol.headline.slice(0, 26)}...）`
      : '全模态漫剧与端云协同需求持续爬坡，Agent 与推理算力景气度共振向上！',
    expectedWinners: 'MMAX / STEP / BYTE / NVDA',
    expectedPressured: '高电费地区低效机房',
    suggestedPlay: '检查机柜所在大区电费，灵活运用多空组合与低息算力贷放大净资产！',
  };
}

function buildGpuQuotes(
  gpuSpotMultiplier: number,
  prevQuotes?: GpuMarketQuote[]
): GpuMarketQuote[] {
  return GPU_CLUSTERS.map((gpu, idx) => {
    const tierScarcity = idx >= 2 ? 1 + (gpuSpotMultiplier - 1) * 1.25 : gpuSpotMultiplier;
    const spotPriceRmb = Math.round(gpu.purchaseCostRmb * tierScarcity);
    const prevSpot = prevQuotes?.find((q) => q.gpuId === gpu.id)?.spotPriceRmb ?? gpu.purchaseCostRmb;
    const weeklyChangePct = Number((((spotPriceRmb - prevSpot) / Math.max(1, prevSpot)) * 100).toFixed(1));
    const resaleValueRmb = Math.round(spotPriceRmb * 0.78);
    const baseHourly = gpu.vramGB <= 24 ? 2.8 : gpu.vramGB <= 48 ? 5.6 : gpu.vramGB <= 80 ? 14.5 : 26.0;
    const hourlyCloudRentRmb = Number((baseHourly * tierScarcity).toFixed(2));
    const weeklyIdleLeaseYieldRmb = Math.round(hourlyCloudRentRmb * 44);
    const supplyStatus: GpuMarketQuote['supplyStatus'] =
      tierScarcity >= 1.07 ? '紧缺抢购' : tierScarcity <= 0.94 ? '渠道促销' : '供需平衡';

    return {
      gpuId: gpu.id,
      name: gpu.name,
      vramGB: gpu.vramGB,
      basePriceRmb: gpu.purchaseCostRmb,
      spotPriceRmb,
      resaleValueRmb,
      weeklyChangePct,
      hourlyCloudRentRmb,
      weeklyIdleLeaseYieldRmb,
      supplyStatus,
    };
  });
}

export function createInitialVirtualMarket(): VirtualMarketState {
  const companies = {} as Record<CompanyId, CompanyMarketAsset>;
  for (const cfg of SEED_COMPANIES) {
    companies[cfg.companyId] = {
      companyId: cfg.companyId,
      ticker: cfg.ticker,
      name: cfg.name,
      region: cfg.region,
      camp: cfg.camp,
      campLabel: cfg.campLabel,
      sharePriceRmb: cfg.basePriceRmb,
      prevSharePriceRmb: cfg.basePriceRmb,
      weeklyChangePct: 0,
      valuationBillionUsd: cfg.baseValuationB,
      priceHistory: [cfg.basePriceRmb],
      driverTag: '基准开盘',
      catalystNote: cfg.initialDriver,
    };
  }

  const apiProviders: ApiProviderMarketSpec[] = SEED_API_PROVIDERS.map((p) => ({
    ...p,
    spotPricePer1MTokensRmb: p.basePricePer1MTokensRmb,
    weeklyChangePct: 0,
  }));

  const gpuQuotes = buildGpuQuotes(1.0);

  const sectors: SectorDemandHeat[] = [
    {
      id: 'consumer_video',
      name: '消费内容与多模态短视频',
      heatMultiplier: 1.04,
      weeklyChangePct: 0,
      summary: '图文/漫剧/播客需求稳步爬坡，对推理性价比极度敏感。',
    },
    {
      id: 'dev_agent',
      name: '企业软件与 Agent 编排',
      heatMultiplier: 1.06,
      weeklyChangePct: 0,
      summary: '自动化办公与编程工具热度领跑，MCP 标准化呼声高涨。',
    },
    {
      id: 'finance_legal',
      name: '金融法务与合规审核',
      heatMultiplier: 0.98,
      weeklyChangePct: 0,
      summary: '客单价高但容错率极低，严查幻觉与提示词越狱。',
    },
    {
      id: 'sovereign_private',
      name: '政务与本地私有化算力',
      heatMultiplier: 1.02,
      weeklyChangePct: 0,
      summary: '数据严禁出内网，偏爱本地 GPU + 开源量化模型部署。',
    },
  ];

  return {
    epochIndex: 0,
    globalComputeIndex: 100,
    tokenPriceIndexRmb: 14.8,
    openSourceSharePct: 30,
    regulationPressure: 38,
    jevonsDemandMultiplier: 1.0,
    gpuSpotMultiplier: 1.0,
    activeApiProviderId: 'cloud_standard',
    leaseIdleGpu: false,
    datacenterRegion: 'east',
    activePolicyId: null,
    apiProviders,
    gpuQuotes,
    companies,
    sectors,
    portfolio: {},
    shortPositions: {},
    gpuFutures: [],
    capital: {
      founderEquityPct: 100,
      completedRounds: [],
      totalRaisedRmb: 0,
      gpuLoanPrincipalRmb: 0,
      weeklyLoanInterestRate: 0.025,
      ipoCompleted: false,
      valuationHistoryRmb: [120000],
    },
    ownModel: {
      launched: false,
      modelName: 'Pixel-R1-Pro',
      strategy: 'open_weight',
      pricePer1MTokensRmb: 6.5,
      arenaElo: 1210,
      arenaRank: 7,
      marketSharePct: 0,
      githubStars: 0,
      weeklyPublicTokensM: 0,
      weeklyPublicRevenueRmb: 0,
      weeklyServeCostRmb: 0,
      capacityOverloaded: false,
      launchedWeek: null,
    },
    negotiation: {
      vcDilutionDiscountPct: 0,
      jensenExtraDiscountPct: 0,
      vcLeverageScore: 20,
      jensenLeverageScore: 20,
      lastSummary: null,
    },
    realizedTradingProfitRmb: 0,
    chronicle: [
      {
        week: 1,
        epochTitle: WORLD_EPOCHS[0].title,
        headline: '🌐 全球智算交易所正式鸣锣开盘：14 大 AI 巨头同台竞技，做多/做空/算力期货/一级融资全面上线！',
        supplyChainTrace: '上游显卡高景气 → 云端闭源 API 保持溢价 → 开源社区与三大算力大区暗流涌动。',
        computeDeltaPct: 0,
        tokenDeltaPct: 0,
        topGainerTicker: 'NVDA',
        topGainerPct: 0,
        topLoserTicker: 'OAI',
        topLoserPct: 0,
      },
    ],
  };
}

export function getActiveApiProviderSpec(market: VirtualMarketState): ApiProviderMarketSpec {
  return (
    market.apiProviders.find((p) => p.id === market.activeApiProviderId) ?? market.apiProviders[0]
  );
}

export function getGlobalAiMarketCapTrillionUsd(market: VirtualMarketState): number {
  const totalB = Object.values(market.companies).reduce((s, c) => s + c.valuationBillionUsd, 0);
  return Number((totalB / 1000).toFixed(2));
}

export function getPortfolioSummary(market: VirtualMarketState): {
  totalMarketValueRmb: number;
  totalCostBasisRmb: number;
  unrealizedPnlRmb: number;
  holdingCount: number;
  shortCollateralRmb: number;
  shortUnrealizedPnlRmb: number;
  shortCount: number;
  futuresMarginRmb: number;
  futuresUnrealizedPnlRmb: number;
  futuresCount: number;
} {
  let totalMarketValueRmb = 0;
  let totalCostBasisRmb = 0;
  let holdingCount = 0;
  for (const [cid, holding] of Object.entries(market.portfolio ?? {})) {
    if (!holding || holding.shares <= 0) continue;
    const asset = market.companies[cid as CompanyId];
    if (!asset) continue;
    holdingCount += 1;
    totalMarketValueRmb += Math.round(asset.sharePriceRmb * holding.shares);
    totalCostBasisRmb += Math.round(holding.avgCostRmb * holding.shares);
  }

  let shortCollateralRmb = 0;
  let shortUnrealizedPnlRmb = 0;
  let shortCount = 0;
  for (const [cid, pos] of Object.entries(market.shortPositions ?? {})) {
    if (!pos || pos.shares <= 0) continue;
    const asset = market.companies[cid as CompanyId];
    if (!asset) continue;
    shortCount += 1;
    shortCollateralRmb += pos.collateralRmb;
    shortUnrealizedPnlRmb += Math.round((pos.entryPriceRmb - asset.sharePriceRmb) * pos.shares);
  }

  let futuresMarginRmb = 0;
  let futuresUnrealizedPnlRmb = 0;
  const futures = market.gpuFutures ?? [];
  for (const fut of futures) {
    const q = market.gpuQuotes.find((g) => g.gpuId === fut.gpuId);
    const spot = q?.spotPriceRmb ?? fut.strikePriceRmb;
    futuresMarginRmb += fut.marginLockedRmb;
    futuresUnrealizedPnlRmb += Math.round((spot - fut.strikePriceRmb) * fut.contracts);
  }

  return {
    totalMarketValueRmb,
    totalCostBasisRmb,
    unrealizedPnlRmb: totalMarketValueRmb - totalCostBasisRmb,
    holdingCount,
    shortCollateralRmb,
    shortUnrealizedPnlRmb,
    shortCount,
    futuresMarginRmb,
    futuresUnrealizedPnlRmb,
    futuresCount: futures.length,
  };
}

export function computePlayerValuation(params: {
  weeklyRevenueRmb: number;
  cashRmb: number;
  ownedGpuIds: string[];
  completedTasksCount: number;
  completedLabsCount: number;
  reputation: number;
  market: VirtualMarketState;
}): {
  totalValuationRmb: number;
  arrMultiple: number;
  arrValueRmb: number;
  hardwareNavRmb: number;
  techIpPremiumRmb: number;
  founderStakeValueRmb: number;
  maxGpuLoanLimitRmb: number;
} {
  const pol = getActivePolicyShock(params.market);
  const ownModelBonusMult = params.market.ownModel?.launched
    ? params.market.ownModel.strategy === 'open_weight'
      ? 2.2
      : 1.5
    : 0;
  const baseMultiple =
    5.0 +
    params.market.epochIndex * 0.9 +
    params.completedLabsCount * 0.75 +
    ownModelBonusMult +
    (params.reputation - 50) * 0.04 +
    (pol ? pol.valuationMultipleDelta : 0);
  const arrMultiple = Number(Math.max(3.5, Math.min(16, baseMultiple)).toFixed(1));
  const annualizedArr = Math.max(0, params.weeklyRevenueRmb) * 52;
  const arrValueRmb = Math.round(annualizedArr * (arrMultiple / 10)); // scaled for 12-week game pacing

  let hardwareNavRmb = 0;
  for (const gid of params.ownedGpuIds) {
    const q = params.market.gpuQuotes.find((g) => g.gpuId === gid);
    hardwareNavRmb += q?.spotPriceRmb ?? 16000;
  }

  const techIpPremiumRmb =
    params.completedTasksCount * 42000 +
    params.completedLabsCount * 115000 +
    (params.market.ownModel?.launched ? Math.max(0, (params.market.ownModel.arenaElo - 1200) * 2800) : 0) +
    Math.max(0, params.reputation - 50) * 3500;

  const port = getPortfolioSummary(params.market);
  const debt = params.market.capital?.gpuLoanPrincipalRmb ?? 0;
  const liquidNet = Math.max(
    0,
    params.cashRmb + port.totalMarketValueRmb + port.shortCollateralRmb + port.futuresMarginRmb - debt
  );

  const totalValuationRmb = Math.max(
    100000,
    Math.round(arrValueRmb + hardwareNavRmb * 1.4 + techIpPremiumRmb + liquidNet)
  );
  const founderEquity = params.market.capital?.founderEquityPct ?? 100;
  const founderStakeValueRmb = Math.round((totalValuationRmb * founderEquity) / 100);
  const maxGpuLoanLimitRmb = Math.round(30000 + hardwareNavRmb * 0.8 + params.completedLabsCount * 15000);

  return {
    totalValuationRmb,
    arrMultiple,
    arrValueRmb,
    hardwareNavRmb,
    techIpPremiumRmb,
    founderStakeValueRmb,
    maxGpuLoanLimitRmb,
  };
}

export function generateAiMarketSignals(params: {
  week: number;
  cashRmb: number;
  ownedGpuIds: string[];
  deployMode: 'cloud_api' | 'local_gpu';
  completedTasksCount: number;
  completedLabsCount: number;
  valuationRmb: number;
  market: VirtualMarketState;
}): AiQuantSignal[] {
  const signals: AiQuantSignal[] = [];
  const { market } = params;
  const activeProv = getActiveApiProviderSpec(market);
  const cheapestProv = [...market.apiProviders].sort(
    (a, b) => a.spotPricePer1MTokensRmb - b.spotPricePer1MTokensRmb
  )[0];

  if (
    params.deployMode === 'cloud_api' &&
    cheapestProv &&
    activeProv.spotPricePer1MTokensRmb > cheapestProv.spotPricePer1MTokensRmb * 1.4
  ) {
    const savePct = Math.round(
      (1 - cheapestProv.spotPricePer1MTokensRmb / activeProv.spotPricePer1MTokensRmb) * 100
    );
    signals.push({
      id: 'sig-route-arb',
      priority: 'high',
      category: '路由套利',
      title: `切换至 ${cheapestProv.name} 立省 ${savePct}% 云端 Token 账单！`,
      rationale: `当前主力路由 ¥${activeProv.spotPricePer1MTokensRmb}/1M，而 ${cheapestProv.modelTag} 现货仅 ¥${cheapestProv.spotPricePer1MTokensRmb}/1M，且 Arena Elo 达 ${cheapestProv.arenaElo}。`,
      actionHint: '前往「Token 现货路由台」一键切换',
    });
  }

  const forecast = getNextWeekForecast(params.week);
  signals.push({
    id: 'sig-macro-hedge',
    priority: 'high',
    category: '多空对冲',
    title: `下周胜率 ${forecast.confidencePct}% 量化前瞻：${forecast.expectedWinners}`,
    rationale: `${forecast.headline} 承压标的：${forecast.expectedPressured}。`,
    actionHint: forecast.suggestedPlay,
  });

  if (params.ownedGpuIds.length > 0 && !market.leaseIdleGpu) {
    signals.push({
      id: 'sig-idle-lease',
      priority: 'high',
      category: '算力期货',
      title: '机柜显卡正在夜间空转！立即开启「闲置算力并网出租」躺赚租金',
      rationale: `当前全球算力指数 ${market.globalComputeIndex}，开启并网后自有显卡每周自动产出额外现金流。`,
      actionHint: '前往「算力期货与显卡现货」打开并网开关',
    });
  } else if (market.gpuFutures.length === 0 && market.globalComputeIndex >= 98) {
    signals.push({
      id: 'sig-gpu-future',
      priority: 'medium',
      category: '算力期货',
      title: '可用 25% 保证金开仓 4 周 GPU 算力多头期货对冲涨价',
      rationale: '万卡扫货或出口管制触发时，显卡现货常跳涨 10%~25%，持有期货既可锁价买卡也可直接平仓套利。',
      actionHint: '前往「算力期货」选择 RTX 4090 或 A100 锁价',
    });
  }

  const currentPower = getEffectiveRegionPowerMultiplier(market, market.datacenterRegion);
  const bestRegion = (['east', 'frontier', 'west'] as RegionId[]).sort(
    (a, b) => getEffectiveRegionPowerMultiplier(market, a) - getEffectiveRegionPowerMultiplier(market, b)
  )[0];
  if (
    params.ownedGpuIds.length > 0 &&
    bestRegion !== market.datacenterRegion &&
    currentPower - getEffectiveRegionPowerMultiplier(market, bestRegion) >= 0.2
  ) {
    signals.push({
      id: 'sig-energy-arb',
      priority: 'medium',
      category: '跨区能源',
      title: `跨区电费套利机会：迁往「${REGIONAL_PROFILES[bestRegion].name}」立降电费！`,
      rationale: `当前机房电费倍率 ×${currentPower}，目标大区仅 ×${getEffectiveRegionPowerMultiplier(market, bestRegion)}，迁移费仅 ¥${REGION_MIGRATION_FEE_RMB} 几周回本。`,
      actionHint: '前往「跨区地缘能源套利」一键迁移机柜',
    });
  }

  const nextRound = FUNDING_ROUNDS.find((r) => !market.capital.completedRounds.includes(r.id));
  if (
    nextRound &&
    params.valuationRmb >= nextRound.minValuationRmb &&
    params.completedTasksCount + params.completedLabsCount >= nextRound.minTasksOrLabs
  ) {
    signals.push({
      id: 'sig-vc-ready',
      priority: 'high',
      category: '资本融资',
      title: `已达到「${nextRound.title}」融资门槛！可立刻募资 +¥${nextRound.raiseCashRmb.toLocaleString()}`,
      rationale: `当前公司估值 ¥${params.valuationRmb.toLocaleString()}，${nextRound.investorName} 已亮绿灯。`,
      actionHint: '前往「一级融资与算力贷」签署 TS 交割',
    });
  }

  return signals;
}

export function getMidLateUnlockStatus(params: {
  week: number;
  ownedGpuIds: string[];
  isOom: boolean;
  completedTasksCount: number;
  completedLabsCount: number;
  completedRoundsCount: number;
  ownModelLaunched: boolean;
}): MidLateUnlockStatus {
  const negotiationUnlocked =
    params.week >= 4 ||
    params.ownedGpuIds.length >= 1 ||
    params.completedTasksCount >= 4 ||
    params.completedLabsCount >= 2;

  const hasHealthyGpu = params.ownedGpuIds.length >= 1 && !params.isOom;
  const hasTechDepth = params.completedLabsCount >= 2 || params.completedTasksCount >= 6;
  const hasMidStageMaturity = params.week >= 5 || params.completedRoundsCount >= 1;

  const ownModelUnlocked = hasHealthyGpu && hasTechDepth && hasMidStageMaturity;

  const currentPhaseLabel: MidLateUnlockStatus['currentPhaseLabel'] =
    params.ownModelLaunched || ownModelUnlocked
      ? '后期 · 成为第 15 家 AI 巨头'
      : negotiationUnlocked
      ? '中期 · 资本与谈判'
      : '前期 · 探索与存活';

  return {
    negotiationUnlocked,
    negotiationReason: negotiationUnlocked
      ? '已达到中期谈判资质，可与一线 VC 合伙人及皮衣老黄正面议价！'
      : '中期解锁条件（满足任意一条）：拥有 ≥1 张显卡 / 完成 ≥4 家大厂任务 / 通关 ≥2 个原理实验台 / 推进至第 4 周',
    ownModelUnlocked,
    ownModelChecklist: [
      {
        label: '拥有自有 GPU 机柜且显存未 OOM（需去绿厂买卡）',
        done: hasHealthyGpu,
      },
      {
        label: '具备模型研发深度（通关 ≥2 个 CS336 实验台 或 完成 ≥6 家大厂实战）',
        done: hasTechDepth,
      },
      {
        label: '进入中后期阶段（推进至第 5 周 或 完成至少 1 轮 VC 融资）',
        done: hasMidStageMaturity,
      },
    ],
    currentPhaseLabel,
  };
}

export function evaluateOwnModelPerformance(params: {
  ownModel: OwnModelState;
  market: VirtualMarketState;
  miniModelLoss: number;
  bpeCharsPerToken: number;
  cleanlinessScore: number;
  poisonLeakCount: number;
  alignmentScore: number;
  thinkingBudgetTokens: number;
  activeModelSpecId: string;
  ownedGpuIds: string[];
  completedLabsCount: number;
  ownedOpenModelsCount: number;
  reputation: number;
  isOom: boolean;
}): {
  arenaElo: number;
  arenaRank: number;
  marketSharePct: number;
  weeklyPublicTokensM: number;
  weeklyPublicRevenueRmb: number;
  weeklyServeCostRmb: number;
  capacityOverloaded: boolean;
  githubStars: number;
  leaderboard: ArenaLeaderboardRow[];
} {
  // Compute real Elo from player's actual CS336 Labs & Hardware investments
  const lab1Score = Math.max(
    0,
    Math.min(55, Math.round((3.65 - params.miniModelLoss) * 18 + (params.bpeCharsPerToken - 1.0) * 18))
  );
  const lab2Score = Math.max(
    0,
    Math.min(48, Math.round((params.cleanlinessScore - 50) * 0.65 + (params.poisonLeakCount === 0 ? 15 : -8)))
  );
  const modelScaleBonus =
    params.activeModelSpecId === 'm-70b'
      ? 42
      : params.activeModelSpecId === 'm-32b'
      ? 34
      : params.activeModelSpecId === 'm-14b'
      ? 24
      : 14;
  const gpuTierBonus = params.ownedGpuIds.some((g) => g.includes('h100'))
    ? 18
    : params.ownedGpuIds.some((g) => g.includes('a100'))
    ? 12
    : params.ownedGpuIds.length >= 2
    ? 9
    : params.ownedGpuIds.length === 1
    ? 5
    : 0;
  const lab4Score = Math.max(
    0,
    Math.min(58, Math.round((params.alignmentScore - 45) * 0.72 + (params.thinkingBudgetTokens >= 128 ? 20 : 0)))
  );
  const ecoBonus = Math.min(28, params.completedLabsCount * 4 + params.ownedOpenModelsCount * 2);

  const arenaElo = Math.round(
    Math.max(1180, Math.min(1425, 1185 + lab1Score + lab2Score + modelScaleBonus + gpuTierBonus + lab4Score + ecoBonus))
  );

  // Build competitive leaderboard against the 6 live market API providers
  const rivalRows: ArenaLeaderboardRow[] = params.market.apiProviders.map((p) => ({
    rank: 0,
    id: p.id,
    name: p.modelTag,
    vendor: p.name,
    elo: p.arenaElo,
    pricePer1MRmb: p.spotPricePer1MTokensRmb,
    marketSharePct: p.marketSharePct,
    campLabel: p.camp === 'open' ? '开源生态' : p.camp === 'closed' ? '闭源旗舰' : '均衡路由',
  }));

  let marketSharePct = 0;
  let weeklyPublicTokensM = 0;
  let weeklyPublicRevenueRmb = 0;
  let weeklyServeCostRmb = 0;
  let capacityOverloaded = false;
  let githubStars = params.ownModel.githubStars;

  if (params.ownModel.launched && !params.isOom && params.ownedGpuIds.length > 0) {
    // Utility = Elo attractiveness / Price attractiveness
    const price = Math.max(2, Math.min(35, params.ownModel.pricePer1MTokensRmb));
    const avgMarketPrice = Math.max(4, params.market.tokenPriceIndexRmb);
    const eloEdge = (arenaElo - 1320) / 14; // positive when beating mid-tier rivals
    const priceEdge = Math.max(-2.5, Math.min(3.5, (avgMarketPrice - price) / 4.5));
    const strategyReach = params.ownModel.strategy === 'open_weight' ? 1.2 : 0.95;
    const rawShare = (4.5 + eloEdge * 1.45 + priceEdge * 2.1 + (params.reputation - 60) * 0.08) * strategyReach;
    marketSharePct = Number(Math.max(1.2, Math.min(28.5, rawShare)).toFixed(1));

    // Total global public API volume scales with Jevons demand
    const totalGlobalDemandM = 2800 * params.market.jevonsDemandMultiplier;
    const rawTokensM = Math.round((totalGlobalDemandM * marketSharePct) / 100);

    // Hardware throughput cap based on owned GPU cluster tier
    let gpuCapM = 0;
    for (const gid of params.ownedGpuIds) {
      if (gid.includes('h100')) gpuCapM += 900;
      else if (gid.includes('a100')) gpuCapM += 480;
      else if (gid.includes('4090-2')) gpuCapM += 320;
      else gpuCapM += 180;
    }
    capacityOverloaded = rawTokensM > gpuCapM;
    weeklyPublicTokensM = Math.min(rawTokensM, gpuCapM);

    // Open-weight earns 72% direct API capture + enterprise private license royalties
    const directApiRev = Math.round(
      weeklyPublicTokensM * price * (params.ownModel.strategy === 'open_weight' ? 0.72 : 1.0)
    );
    const openWeightRoyalty =
      params.ownModel.strategy === 'open_weight'
        ? Math.round(Math.max(0, arenaElo - 1260) * 55 + marketSharePct * 220)
        : 0;
    weeklyPublicRevenueRmb = directApiRev + openWeightRoyalty;

    const regionPower = getEffectiveRegionPowerMultiplier(params.market);
    weeklyServeCostRmb = Math.round(weeklyPublicTokensM * 1.15 * regionPower);

    const starTarget =
      params.ownModel.strategy === 'open_weight'
        ? Math.round(Math.max(800, (arenaElo - 1150) * 420 + marketSharePct * 1800))
        : Math.round(Math.max(200, (arenaElo - 1150) * 90));
    githubStars = Math.max(params.ownModel.githubStars, starTarget);
  }

  const allRows: ArenaLeaderboardRow[] = [
    ...rivalRows,
    {
      rank: 0,
      id: 'player_own_model',
      name: params.ownModel.modelName,
      vendor: '★ 本公司自研旗舰（第 15 大厂商）',
      elo: arenaElo,
      pricePer1MRmb: params.ownModel.pricePer1MTokensRmb,
      marketSharePct,
      campLabel: params.ownModel.strategy === 'open_weight' ? '自研开源' : '自研闭源',
      isPlayer: true,
    },
  ].sort((a, b) => b.elo - a.elo);

  allRows.forEach((row, idx) => {
    row.rank = idx + 1;
  });
  const playerRow = allRows.find((r) => r.isPlayer);

  return {
    arenaElo,
    arenaRank: playerRow?.rank ?? 7,
    marketSharePct,
    weeklyPublicTokensM,
    weeklyPublicRevenueRmb,
    weeklyServeCostRmb,
    capacityOverloaded,
    githubStars,
    leaderboard: allRows,
  };
}

export function stepVirtualMarketWeek(
  prev: VirtualMarketState,
  nextWeek: number,
  context: {
    completedCompanies: CompanyId[];
    ownedOpenModelsCount: number;
    playerLocalGpuActive: boolean;
    playerValuationRmb?: number;
  }
): {
  nextMarket: VirtualMarketState;
  futuresSettlementCashRmb: number;
  shortMarginCallCashRmb: number;
  marketWireAlerts: string[];
} {
  const epoch = getEpochForWeek(nextWeek);
  const evt = pickWeeklyIndustryEvent(nextWeek);
  const pol = pickWeeklyPolicyShock(nextWeek);
  const wireAlerts: string[] = [];

  let computeShock = (epoch.computeBias - 1.0) * 0.45;
  let openSourceShock = (epoch.openSourceTargetPct - prev.openSourceSharePct) * 0.008;
  let agentShock = (epoch.demandHeatBias - 1.0) * 0.4;
  let safetyShock = nextWeek >= 6 ? 0.04 : 0.01;
  let tokenShock = evt ? evt.apiPriceMultiplier - 1.0 : -0.03;

  if (evt?.id === 'evt-price-war') {
    openSourceShock += 0.12;
    computeShock += 0.04;
    agentShock += 0.06;
  } else if (evt?.id === 'evt-gpu-shortage') {
    computeShock += 0.14;
    tokenShock += 0.04;
  } else if (evt?.id === 'evt-mcp-boom') {
    agentShock += 0.14;
    safetyShock += 0.05;
  } else if (evt?.id === 'evt-1yuan-scandal') {
    safetyShock += 0.16;
    agentShock -= 0.03;
  } else if (evt?.id === 'evt-openweight-drop') {
    openSourceShock += 0.14;
    computeShock -= 0.05;
  } else if (evt?.id === 'evt-multimodal-viral') {
    agentShock += 0.1;
    computeShock += 0.06;
  }

  if (pol) {
    computeShock += (pol.gpuSpotDeltaPct / 100) * 0.6;
    if (pol.tag === '主权碳税') safetyShock += 0.06;
    wireAlerts.push(`🌍 地缘/能源事件：${pol.headline}`);
  }

  openSourceShock += Math.min(0.03, context.ownedOpenModelsCount * 0.006);

  const nextComputeIndex = Number(
    Math.max(
      76,
      Math.min(155, prev.globalComputeIndex * (1 + computeShock * 0.55) + deterministicWave(nextWeek * 3.1) * 2.4)
    ).toFixed(1)
  );
  const computeDeltaPct = Number(
    (((nextComputeIndex - prev.globalComputeIndex) / prev.globalComputeIndex) * 100).toFixed(1)
  );

  const policyGpuMult = pol ? 1 + pol.gpuSpotDeltaPct / 100 : 1.0;
  const rawGpuMult =
    (evt ? evt.gpuShopMultiplier : 1.0) * policyGpuMult * (0.65 + (nextComputeIndex / 100) * 0.35);
  const gpuSpotMultiplier = Number(Math.max(0.8, Math.min(1.48, rawGpuMult)).toFixed(2));
  const gpuQuotes = buildGpuQuotes(gpuSpotMultiplier, prev.gpuQuotes);

  const openSourceSharePct = Math.round(
    Math.max(24, Math.min(74, prev.openSourceSharePct + openSourceShock * 32))
  );
  const regulationPressure = Math.round(
    Math.max(
      20,
      Math.min(
        95,
        prev.regulationPressure +
          safetyShock * 42 +
          (evt?.id === 'evt-1yuan-scandal' ? 12 : -2) +
          (pol?.tag === '主权碳税' ? 8 : 0)
      )
    )
  );

  const apiProviders: ApiProviderMarketSpec[] = prev.apiProviders.map((p, idx) => {
    const campPressure =
      p.camp === 'open'
        ? -0.055 - (openSourceSharePct - 30) * 0.0018
        : p.camp === 'closed'
        ? -0.025 + (evt?.id === 'evt-1yuan-scandal' ? 0.04 : 0)
        : -0.035;
    const wave = deterministicWave(nextWeek * 7 + idx * 1.9) * 0.025;
    const targetMult = Math.max(
      0.38,
      Math.min(1.22, epoch.tokenPriceBias * (1 + tokenShock * 0.45 + campPressure + wave))
    );
    const nextSpot = Number(Math.max(1.2, p.basePricePer1MTokensRmb * targetMult).toFixed(2));
    const changePct = Number((((nextSpot - p.spotPricePer1MTokensRmb) / p.spotPricePer1MTokensRmb) * 100).toFixed(1));

    let nextShare = p.marketSharePct;
    if (p.camp === 'open') nextShare += openSourceShock * 14;
    if (p.camp === 'closed') nextShare -= openSourceShock * 10;
    if (p.id === 'anthropic' && safetyShock > 0.08) nextShare += 2.2;
    nextShare = Math.max(5, Math.min(38, Number(nextShare.toFixed(1))));

    return {
      ...p,
      spotPricePer1MTokensRmb: nextSpot,
      weeklyChangePct: changePct,
      marketSharePct: nextShare,
    };
  });

  const totalShare = apiProviders.reduce((s, p) => s + p.marketSharePct, 0);
  for (const p of apiProviders) {
    p.marketSharePct = Number(((p.marketSharePct / totalShare) * 100).toFixed(1));
  }

  const nextTokenIndex = Number(
    apiProviders.reduce((s, p) => s + (p.spotPricePer1MTokensRmb * p.marketSharePct) / 100, 0).toFixed(2)
  );
  const tokenDeltaPct = Number(
    (((nextTokenIndex - prev.tokenPriceIndexRmb) / Math.max(0.1, prev.tokenPriceIndexRmb)) * 100).toFixed(1)
  );

  const jevonsDemandMultiplier = Number(
    Math.max(0.92, Math.min(1.38, 1 + Math.max(0, (15 - nextTokenIndex) / 38) + (epoch.demandHeatBias - 1) * 0.5)).toFixed(2)
  );

  const companies = {} as Record<CompanyId, CompanyMarketAsset>;
  let topGainer = { ticker: 'NVDA', pct: -999 };
  let topLoser = { ticker: 'OAI', pct: 999 };

  for (let i = 0; i < SEED_COMPANIES.length; i++) {
    const cfg = SEED_COMPANIES[i];
    const old = prev.companies[cfg.companyId];
    const playerBoost = context.completedCompanies.includes(cfg.companyId) ? 0.015 : 0;
    const polCampBoost = pol?.campShock?.[cfg.camp] ?? 0;
    const idiosyncratic = deterministicWave(nextWeek * 13.7 + i * 5.3) * 0.032;

    const rawReturn =
      cfg.betaCompute * computeShock * 0.72 +
      cfg.betaOpenSource * openSourceShock * 0.85 +
      cfg.betaAgent * agentShock * 0.65 +
      cfg.betaSafety * safetyShock * 0.55 +
      polCampBoost +
      playerBoost +
      idiosyncratic;

    const clampedReturn = Math.max(-0.18, Math.min(0.24, rawReturn));
    const nextPrice = Math.max(40, Math.round(old.sharePriceRmb * (1 + clampedReturn)));
    const actualPct = Number((((nextPrice - old.sharePriceRmb) / old.sharePriceRmb) * 100).toFixed(1));
    const nextVal = Number(Math.max(2, old.valuationBillionUsd * (1 + actualPct / 100)).toFixed(1));

    let driverTag = '稳健震荡';
    if (actualPct >= 6) {
      driverTag =
        cfg.camp === 'compute'
          ? '算力紧缺领涨'
          : cfg.camp === 'open_weight'
          ? '开源生态暴走'
          : '业务爆发领涨';
    } else if (actualPct <= -4) {
      driverTag = cfg.camp === 'closed_frontier' ? '价格战毛利承压' : '估值短期回调';
    } else if (actualPct > 1.5) {
      driverTag = '资金稳步流入';
    }

    companies[cfg.companyId] = {
      ...old,
      prevSharePriceRmb: old.sharePriceRmb,
      sharePriceRmb: nextPrice,
      weeklyChangePct: actualPct,
      valuationBillionUsd: nextVal,
      priceHistory: [...old.priceHistory.slice(-11), nextPrice],
      driverTag,
    };

    if (actualPct > topGainer.pct) topGainer = { ticker: cfg.ticker, pct: actualPct };
    if (actualPct < topLoser.pct) topLoser = { ticker: cfg.ticker, pct: actualPct };
  }

  // Auto-settle expired GPU futures contracts
  let futuresSettlementCashRmb = 0;
  let extraRealizedPnl = 0;
  const survivingFutures: GpuFutureContract[] = [];
  for (const fut of prev.gpuFutures ?? []) {
    if (nextWeek >= fut.expiryWeek) {
      const q = gpuQuotes.find((g) => g.gpuId === fut.gpuId);
      const spot = q?.spotPriceRmb ?? fut.strikePriceRmb;
      const pnl = Math.round((spot - fut.strikePriceRmb) * fut.contracts);
      const payout = Math.max(0, fut.marginLockedRmb + pnl);
      futuresSettlementCashRmb += payout;
      extraRealizedPnl += pnl;
      wireAlerts.push(
        `📜 算力期货到期交割：${fut.gpuName}×${fut.contracts}，返还保证金+盈亏 ¥${payout.toLocaleString()}（净盈亏 ${pnl >= 0 ? '+' : ''}¥${pnl.toLocaleString()}）`
      );
    } else {
      survivingFutures.push(fut);
    }
  }

  // Margin-call protection on short positions if loss exceeds 75% of collateral
  let shortMarginCallCashRmb = 0;
  const nextShorts: Partial<Record<CompanyId, ShortPosition>> = {};
  for (const [cid, pos] of Object.entries(prev.shortPositions ?? {})) {
    if (!pos || pos.shares <= 0) continue;
    const asset = companies[cid as CompanyId];
    const pnl = Math.round((pos.entryPriceRmb - asset.sharePriceRmb) * pos.shares);
    if (pnl <= -pos.collateralRmb * 0.75) {
      const returned = Math.max(0, pos.collateralRmb + pnl);
      shortMarginCallCashRmb += returned;
      extraRealizedPnl += pnl;
      wireAlerts.push(
        `🚨 强制平仓 (Margin Call)：${asset.ticker} 暴涨触发空头止损，退回残余保证金 ¥${returned.toLocaleString()}！`
      );
    } else {
      nextShorts[cid as CompanyId] = pos;
    }
  }

  const sectorTargets: Record<SectorDemandHeat['id'], { mult: number; summary: string }> = {
    consumer_video: {
      mult: Number(
        Math.min(1.42, Math.max(0.85, jevonsDemandMultiplier + (evt?.id === 'evt-multimodal-viral' ? 0.16 : 0))).toFixed(2)
      ),
      summary:
        evt?.id === 'evt-multimodal-viral'
          ? 'AI 漫剧与音视频爆款刷屏，C 端调用洪峰猛烈！'
          : 'Token 越便宜，内容与社媒副业订单越旺盛。',
    },
    dev_agent: {
      mult: Number(Math.min(1.45, Math.max(0.9, epoch.demandHeatBias + agentShock * 0.9)).toFixed(2)),
      summary:
        evt?.id === 'evt-mcp-boom'
          ? 'MCP 标准统一，能连数据库/工具的 Agent 客单价暴涨！'
          : '代码助手与企业自动化流程进入放量期。',
    },
    finance_legal: {
      mult: Number(Math.min(1.38, Math.max(0.82, 0.96 + safetyShock * 1.4)).toFixed(2)),
      summary:
        regulationPressure >= 55
          ? '监管审查趋严，零幻觉与对齐合规团队反而享受高溢价！'
          : '对 RAG 溯源与防提示词注入要求持续提高。',
    },
    sovereign_private: {
      mult: Number(
        Math.min(
          1.42,
          Math.max(0.88, 1.0 + (openSourceSharePct - 30) * 0.008 + (context.playerLocalGpuActive ? 0.04 : 0))
        ).toFixed(2)
      ),
      summary:
        openSourceSharePct >= 45
          ? '开源大模型追平闭源，政企内网买卡私有化部署需求大爆！'
          : '核心数据不出门成为大客户采购硬门槛。',
    },
  };

  const sectors: SectorDemandHeat[] = prev.sectors.map((sec) => {
    const target = sectorTargets[sec.id];
    const changePct = Number((((target.mult - sec.heatMultiplier) / sec.heatMultiplier) * 100).toFixed(1));
    return {
      ...sec,
      heatMultiplier: target.mult,
      weeklyChangePct: changePct,
      summary: target.summary,
    };
  });

  const nextLoanRate = Number((0.025 * (pol ? pol.loanRateMultiplier : 1.0)).toFixed(4));
  const nextValHistory = context.playerValuationRmb
    ? [...(prev.capital?.valuationHistoryRmb ?? [120000]).slice(-11), context.playerValuationRmb]
    : prev.capital?.valuationHistoryRmb ?? [120000];

  const trace = [
    `算力指数 ${nextComputeIndex} (${computeDeltaPct >= 0 ? '+' : ''}${computeDeltaPct}%)`,
    `Token ¥${nextTokenIndex}/1M (${tokenDeltaPct >= 0 ? '+' : ''}${tokenDeltaPct}%)`,
    pol ? `政策:${pol.tag}` : `需求 ${jevonsDemandMultiplier}x`,
    `领涨 ${topGainer.ticker} (${topGainer.pct >= 0 ? '+' : ''}${topGainer.pct}%)`,
  ].join(' → ');

  const chronicleEntry: MarketChronicleEntry = {
    week: nextWeek,
    epochTitle: epoch.title,
    headline: evt ? evt.headline : pol ? pol.headline : `📡 ${epoch.code} 推进：${epoch.headline}`,
    supplyChainTrace: trace,
    computeDeltaPct,
    tokenDeltaPct,
    topGainerTicker: topGainer.ticker,
    topGainerPct: topGainer.pct,
    topLoserTicker: topLoser.ticker,
    topLoserPct: topLoser.pct,
  };

  return {
    nextMarket: {
      ...prev,
      epochIndex: epoch.index,
      globalComputeIndex: nextComputeIndex,
      tokenPriceIndexRmb: nextTokenIndex,
      openSourceSharePct,
      regulationPressure,
      jevonsDemandMultiplier,
      gpuSpotMultiplier,
      activePolicyId: pol?.id ?? null,
      apiProviders,
      gpuQuotes,
      companies,
      sectors,
      shortPositions: nextShorts,
      gpuFutures: survivingFutures,
      capital: {
        ...(prev.capital ?? {
          founderEquityPct: 100,
          completedRounds: [],
          totalRaisedRmb: 0,
          gpuLoanPrincipalRmb: 0,
          weeklyLoanInterestRate: 0.025,
          ipoCompleted: false,
          valuationHistoryRmb: [120000],
        }),
        weeklyLoanInterestRate: nextLoanRate,
        valuationHistoryRmb: nextValHistory,
      },
      realizedTradingProfitRmb: prev.realizedTradingProfitRmb + extraRealizedPnl,
      chronicle: [chronicleEntry, ...prev.chronicle].slice(0, 14),
    },
    futuresSettlementCashRmb,
    shortMarginCallCashRmb,
    marketWireAlerts: wireAlerts,
  };
}

export type AiEtfId = 'etf_compute' | 'etf_open' | 'etf_closed' | 'etf_global14';

export interface AiSectorEtfDef {
  id: AiEtfId;
  ticker: string;
  name: string;
  tagline: string;
  accent: string;
  constituents: CompanyId[];
}

export const AI_SECTOR_ETFS: AiSectorEtfDef[] = [
  {
    id: 'etf_compute',
    ticker: 'GPUX',
    name: '算力卖水人 ETF',
    tagline: '重仓 GPU 芯片与十万卡超算底座，吃满全行业 CapEx 资本开支',
    accent: '#84cc16',
    constituents: ['nvidia', 'xai'],
  },
  {
    id: 'etf_open',
    ticker: 'OPEN',
    name: '开源平权联盟 ETF',
    tagline: '一键打包 DeepSeek / 通义千问 / Meta / Mistral，捕捉开源渗透率爆发',
    accent: '#38bdf8',
    constituents: ['deepseek', 'qwen', 'meta_hf', 'mistral'],
  },
  {
    id: 'etf_closed',
    ticker: 'APEX',
    name: '闭源前沿巨头 ETF',
    tagline: '聚焦 OpenAI / Anthropic / DeepMind，押注最强智能与企业级订阅壁垒',
    accent: '#f59e0b',
    constituents: ['openai', 'anthropic', 'deepmind'],
  },
  {
    id: 'etf_global14',
    ticker: 'AI14',
    name: '全球智算 14 强全市场 ETF',
    tagline: '极度分散！横跨东西方与先锋区 14 大巨头，闭眼分享 AI 时代总红利',
    accent: '#a78bfa',
    constituents: [
      'nvidia',
      'openai',
      'anthropic',
      'deepmind',
      'meta_hf',
      'deepseek',
      'qwen',
      'kimi',
      'zhipu',
      'doubao',
      'xai',
      'mistral',
      'minimax',
      'stepfun',
    ],
  },
];

export interface EtfBasketOrder {
  companyId: CompanyId;
  shares: number;
  unitPriceRmb: number;
  grossRmb: number;
}

export function planEtfBasketPurchase(
  market: VirtualMarketState,
  etfId: AiEtfId,
  budgetRmb: number
): {
  ok: boolean;
  etf: AiSectorEtfDef | null;
  orders: EtfBasketOrder[];
  totalGrossRmb: number;
  totalFeeRmb: number;
  totalCostRmb: number;
  totalShares: number;
  message: string;
} {
  const etf = AI_SECTOR_ETFS.find((e) => e.id === etfId) ?? null;
  if (!etf || budgetRmb <= 0) {
    return {
      ok: false,
      etf,
      orders: [],
      totalGrossRmb: 0,
      totalFeeRmb: 0,
      totalCostRmb: 0,
      totalShares: 0,
      message: '无效的 ETF 或申购预算',
    };
  }

  const netBudget = Math.floor(budgetRmb / (1 + MARKET_TX_FEE_RATE));
  const sliceBudget = netBudget / etf.constituents.length;
  const orders: EtfBasketOrder[] = [];
  let totalGrossRmb = 0;
  let totalShares = 0;

  for (const cid of etf.constituents) {
    const asset = market.companies[cid];
    if (!asset || asset.sharePriceRmb <= 0) continue;
    const shares = Math.floor(sliceBudget / asset.sharePriceRmb);
    if (shares <= 0) continue;
    const grossRmb = Math.round(shares * asset.sharePriceRmb);
    orders.push({ companyId: cid, shares, unitPriceRmb: asset.sharePriceRmb, grossRmb });
    totalGrossRmb += grossRmb;
    totalShares += shares;
  }

  if (orders.length === 0) {
    return {
      ok: false,
      etf,
      orders: [],
      totalGrossRmb: 0,
      totalFeeRmb: 0,
      totalCostRmb: 0,
      totalShares: 0,
      message: `当前申购额度 ¥${budgetRmb.toLocaleString()} 不足以买入该 ETF 成分股，请提高额度`,
    };
  }

  const totalFeeRmb = Math.max(1, Math.round(totalGrossRmb * MARKET_TX_FEE_RATE));
  const totalCostRmb = totalGrossRmb + totalFeeRmb;
  return {
    ok: true,
    etf,
    orders,
    totalGrossRmb,
    totalFeeRmb,
    totalCostRmb,
    totalShares,
    message: `已配置 ${etf.name}（${orders.length} 只成分股共 ${totalShares} 股）`,
  };
}

export function computeWeeklyPortfolioDividend(market: VirtualMarketState): {
  dividendRmb: number;
  payingCount: number;
} {
  let dividendRmb = 0;
  let payingCount = 0;
  for (const [cid, holding] of Object.entries(market.portfolio)) {
    if (!holding || holding.shares <= 0) continue;
    const asset = market.companies[cid as CompanyId];
    if (!asset) continue;
    // Healthy AI giants distribute a 0.8% weekly cash dividend to long-term holders
    const value = holding.shares * asset.sharePriceRmb;
    const yieldRate = asset.weeklyChangePct >= 0 ? 0.0085 : 0.004;
    const payout = Math.round(value * yieldRate);
    if (payout > 0) {
      dividendRmb += payout;
      payingCount += 1;
    }
  }
  return { dividendRmb, payingCount };
}
