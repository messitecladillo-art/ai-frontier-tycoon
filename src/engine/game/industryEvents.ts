export interface IndustryNewsEvent {
  id: string;
  headline: string;
  subline: string;
  tag: '价格冲击' | '硬件波动' | '生态标准' | '安全热搜' | '开源红利';
  apiPriceMultiplier: number; // e.g., 0.55 means cloud API 45% cheaper this week
  gpuShopMultiplier: number; // e.g., 1.15 means shortage surge, 0.90 means flash sale
  hallucinationPenaltyMultiplier: number; // e.g., 1.5 when public scrutinizes AI mistakes
  agentRevenueBonusPct: number; // e.g., +20% when MCP standard trends
  localGpuBonusRmb: number; // direct weekly bonus if player owns local GPU
}

export const INDUSTRY_EVENTS: IndustryNewsEvent[] = [
  {
    id: 'evt-price-war',
    headline: '🔥 突发头条：国产开源推理模型打响 API 价格战，云端 Token 暴降 45%！',
    subline: '受益于 MoE 稀疏激活与算法革新，本周所有云端 API 账单直降 45%，冷启动小团队喜大普奔！',
    tag: '价格冲击',
    apiPriceMultiplier: 0.55,
    gpuShopMultiplier: 1.0,
    hallucinationPenaltyMultiplier: 1.0,
    agentRevenueBonusPct: 0,
    localGpuBonusRmb: 0,
  },
  {
    id: 'evt-mcp-boom',
    headline: '🔌 行业标准落地：MCP 工具协议一统江湖，会调工具的 Agent 订单暴涨！',
    subline: '企业客户纷纷要求 AI 接入内部数据库与计算工具：挂载 ≥2 个工具槽的 Agent 本周营收 +20%！',
    tag: '生态标准',
    apiPriceMultiplier: 1.0,
    gpuShopMultiplier: 1.0,
    hallucinationPenaltyMultiplier: 1.0,
    agentRevenueBonusPct: 20,
    localGpuBonusRmb: 0,
  },
  {
    id: 'evt-gpu-shortage',
    headline: '⚡ 算力告急：超算集群扫货十万张卡，本周显卡现货溢价 12%！',
    subline: '绿厂门口排起长队！还没买卡的玩家可以先靠云端 API 过渡，或去 Lab 3 拿 85 折券对冲涨价。',
    tag: '硬件波动',
    apiPriceMultiplier: 1.05,
    gpuShopMultiplier: 1.12,
    hallucinationPenaltyMultiplier: 1.0,
    agentRevenueBonusPct: 0,
    localGpuBonusRmb: 2500,
  },
  {
    id: 'evt-1yuan-scandal',
    headline: '🚨 全网热搜：某竞品客服 AI 被网友用提示词注入骗出“1元买车”！',
    subline: '甲方本周对模型胡说八道极度敏感（幻觉赔付 ×1.4），但拥有护栏与对齐认证的团队声誉大涨！',
    tag: '安全热搜',
    apiPriceMultiplier: 1.0,
    gpuShopMultiplier: 1.0,
    hallucinationPenaltyMultiplier: 1.4,
    agentRevenueBonusPct: 5,
    localGpuBonusRmb: 0,
  },
  {
    id: 'evt-openweight-drop',
    headline: '🐋 开源狂欢：顶流开源社区深夜连发 14B 神级中文权重，本地跑出旗舰体验！',
    subline: '自有本地显卡机柜的玩家本周白捡开源红利，额外斩获 +¥4,500 定制部署溢价！',
    tag: '开源红利',
    apiPriceMultiplier: 0.9,
    gpuShopMultiplier: 0.92,
    hallucinationPenaltyMultiplier: 0.9,
    agentRevenueBonusPct: 0,
    localGpuBonusRmb: 4500,
  },
  {
    id: 'evt-multimodal-viral',
    headline: '🎬 全民破圈：AI 音视频与多模态漫剧引爆短视频平台，流量变现加速！',
    subline: '多模态内容与智能体托管需求激增，本周全线 Agent 自动化交付额外 +15% 收益！',
    tag: '生态标准',
    apiPriceMultiplier: 0.95,
    gpuShopMultiplier: 1.0,
    hallucinationPenaltyMultiplier: 1.0,
    agentRevenueBonusPct: 15,
    localGpuBonusRmb: 1500,
  },
];

export function pickWeeklyIndustryEvent(week: number): IndustryNewsEvent | null {
  if (week <= 1) return null;
  const idx = (week - 2) % INDUSTRY_EVENTS.length;
  return INDUSTRY_EVENTS[idx];
}
