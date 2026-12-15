import { GPU_CLUSTERS } from '@/engine/ai/vramScaling';
import { pickWeeklyIndustryEvent } from './industryEvents';
import type { CompanyId } from './types';

export type MarketCamp = 'compute' | 'closed_frontier' | 'open_weight' | 'multimodal_agent';

export type ApiProviderId = 'cloud_standard' | 'openai' | 'anthropic' | 'deepseek' | 'qwen' | 'kimi';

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
  hallucinationDelta: number; // negative reduces hallucination rate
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
  heatMultiplier: number; // 0.80 .. 1.45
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

export interface VirtualMarketState {
  epochIndex: number;
  globalComputeIndex: number; // baseline 100
  tokenPriceIndexRmb: number; // weighted market average ¥/1M tokens
  openSourceSharePct: number; // 28..72%
  regulationPressure: number; // 0..100
  jevonsDemandMultiplier: number; // 0.90..1.42
  gpuSpotMultiplier: number; // synchronized with Jensen shop & resale
  activeApiProviderId: ApiProviderId;
  leaseIdleGpu: boolean;
  apiProviders: ApiProviderMarketSpec[];
  gpuQuotes: GpuMarketQuote[];
  companies: Record<CompanyId, CompanyMarketAsset>;
  sectors: SectorDemandHeat[];
  portfolio: Partial<Record<CompanyId, PortfolioHolding>>;
  realizedTradingProfitRmb: number;
  chronicle: MarketChronicleEntry[];
}

export const MARKET_TX_FEE_RATE = 0.002; // 0.2% realistic brokerage fee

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
  return (x - Math.floor(x)) * 2 - 1; // -1 .. +1
}

export function getEpochForWeek(week: number): WorldEpochDef {
  if (week <= 3) return WORLD_EPOCHS[0];
  if (week <= 6) return WORLD_EPOCHS[1];
  if (week <= 9) return WORLD_EPOCHS[2];
  return WORLD_EPOCHS[3];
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
    // Idle leasing ~28% spare off-peak hours * 168h/week ≈ 47h/week net after platform cut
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
    apiProviders,
    gpuQuotes,
    companies,
    sectors,
    portfolio: {},
    realizedTradingProfitRmb: 0,
    chronicle: [
      {
        week: 1,
        epochTitle: WORLD_EPOCHS[0].title,
        headline: '🌐 全球智算交易所正式鸣锣开盘：14 大 AI 巨头同台竞技，算力纪元开启！',
        supplyChainTrace: '上游显卡高景气 → 云端闭源 API 保持溢价 → 开源社区蓄势待发。',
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
} {
  let totalMarketValueRmb = 0;
  let totalCostBasisRmb = 0;
  let holdingCount = 0;
  for (const [cid, holding] of Object.entries(market.portfolio)) {
    if (!holding || holding.shares <= 0) continue;
    const asset = market.companies[cid as CompanyId];
    if (!asset) continue;
    holdingCount += 1;
    totalMarketValueRmb += Math.round(asset.sharePriceRmb * holding.shares);
    totalCostBasisRmb += Math.round(holding.avgCostRmb * holding.shares);
  }
  return {
    totalMarketValueRmb,
    totalCostBasisRmb,
    unrealizedPnlRmb: totalMarketValueRmb - totalCostBasisRmb,
    holdingCount,
  };
}

export function stepVirtualMarketWeek(
  prev: VirtualMarketState,
  nextWeek: number,
  context: {
    completedCompanies: CompanyId[];
    ownedOpenModelsCount: number;
    playerLocalGpuActive: boolean;
  }
): VirtualMarketState {
  const epoch = getEpochForWeek(nextWeek);
  const evt = pickWeeklyIndustryEvent(nextWeek);

  // Macro shock impulses from industry event + epoch drift
  let computeShock = (epoch.computeBias - 1.0) * 0.45;
  let openSourceShock = (epoch.openSourceTargetPct - prev.openSourceSharePct) * 0.008;
  let agentShock = (epoch.demandHeatBias - 1.0) * 0.4;
  let safetyShock = nextWeek >= 6 ? 0.04 : 0.01;
  let tokenShock = evt ? evt.apiPriceMultiplier - 1.0 : -0.03;

  if (evt?.id === 'evt-price-war') {
    openSourceShock += 0.12;
    computeShock += 0.04; // Jevons paradox: cheaper inference boosts total GPU demand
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

  // Player ecosystem nudge (realistic small-scale feedback)
  openSourceShock += Math.min(0.03, context.ownedOpenModelsCount * 0.006);

  const nextComputeIndex = Number(
    Math.max(
      76,
      Math.min(148, prev.globalComputeIndex * (1 + computeShock * 0.55) + deterministicWave(nextWeek * 3.1) * 2.4)
    ).toFixed(1)
  );
  const computeDeltaPct = Number(
    (((nextComputeIndex - prev.globalComputeIndex) / prev.globalComputeIndex) * 100).toFixed(1)
  );

  // GPU spot multiplier combines event shock + global compute tightness
  const rawGpuMult = (evt ? evt.gpuShopMultiplier : 1.0) * (0.65 + (nextComputeIndex / 100) * 0.35);
  const gpuSpotMultiplier = Number(Math.max(0.8, Math.min(1.38, rawGpuMult)).toFixed(2));
  const gpuQuotes = buildGpuQuotes(gpuSpotMultiplier, prev.gpuQuotes);

  const openSourceSharePct = Math.round(
    Math.max(24, Math.min(74, prev.openSourceSharePct + openSourceShock * 32))
  );
  const regulationPressure = Math.round(
    Math.max(20, Math.min(95, prev.regulationPressure + safetyShock * 42 + (evt?.id === 'evt-1yuan-scandal' ? 12 : -2)))
  );

  // Update 6 API providers spot prices & market shares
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

  // Normalize API market share to 100%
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

  // Jevons Paradox: cheaper tokens boost downstream aggregate AI demand!
  const jevonsDemandMultiplier = Number(
    Math.max(0.92, Math.min(1.38, 1 + Math.max(0, (15 - nextTokenIndex) / 38) + (epoch.demandHeatBias - 1) * 0.5)).toFixed(2)
  );

  // Update 14 AI Companies Equity Prices & Valuations
  const companies = {} as Record<CompanyId, CompanyMarketAsset>;
  let topGainer = { ticker: 'NVDA', pct: -999 };
  let topLoser = { ticker: 'OAI', pct: 999 };

  for (let i = 0; i < SEED_COMPANIES.length; i++) {
    const cfg = SEED_COMPANIES[i];
    const old = prev.companies[cfg.companyId];
    const playerBoost = context.completedCompanies.includes(cfg.companyId) ? 0.015 : 0;
    const idiosyncratic = deterministicWave(nextWeek * 13.7 + i * 5.3) * 0.032;

    const rawReturn =
      cfg.betaCompute * computeShock * 0.72 +
      cfg.betaOpenSource * openSourceShock * 0.85 +
      cfg.betaAgent * agentShock * 0.65 +
      cfg.betaSafety * safetyShock * 0.55 +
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
      driverTag =
        cfg.camp === 'closed_frontier' ? '价格战毛利承压' : '估值短期回调';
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

  // Update 4 Demand Sectors
  const sectorTargets: Record<SectorDemandHeat['id'], { mult: number; summary: string }> = {
    consumer_video: {
      mult: Number(Math.min(1.42, Math.max(0.85, jevonsDemandMultiplier + (evt?.id === 'evt-multimodal-viral' ? 0.16 : 0))).toFixed(2)),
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

  const trace = [
    `上游算力指数 ${nextComputeIndex} (${computeDeltaPct >= 0 ? '+' : ''}${computeDeltaPct}%)`,
    `中游 Token 均价 ¥${nextTokenIndex}/1M (${tokenDeltaPct >= 0 ? '+' : ''}${tokenDeltaPct}%)`,
    `杰文斯需求倍率 ${jevonsDemandMultiplier}x`,
    `领涨 ${topGainer.ticker} (${topGainer.pct >= 0 ? '+' : ''}${topGainer.pct}%)`,
  ].join(' → ');

  const chronicleEntry: MarketChronicleEntry = {
    week: nextWeek,
    epochTitle: epoch.title,
    headline: evt ? evt.headline : `📡 ${epoch.code} 推进：${epoch.headline}`,
    supplyChainTrace: trace,
    computeDeltaPct,
    tokenDeltaPct,
    topGainerTicker: topGainer.ticker,
    topGainerPct: topGainer.pct,
    topLoserTicker: topLoser.ticker,
    topLoserPct: topLoser.pct,
  };

  return {
    ...prev,
    epochIndex: epoch.index,
    globalComputeIndex: nextComputeIndex,
    tokenPriceIndexRmb: nextTokenIndex,
    openSourceSharePct,
    regulationPressure,
    jevonsDemandMultiplier,
    gpuSpotMultiplier,
    apiProviders,
    gpuQuotes,
    companies,
    sectors,
    chronicle: [chronicleEntry, ...prev.chronicle].slice(0, 14),
  };
}
