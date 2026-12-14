export interface TokenLogit {
  token: string;
  logit: number;
  isFactuallySafe: boolean;
  note: string;
}

export interface SampledTokenDistribution extends TokenLogit {
  prob: number;
  cumProb: number;
  inNucleus: boolean;
  effectiveProb: number;
}

export interface InferenceScenario {
  id: string;
  title: string;
  prompt: string;
  contextMessages: ContextMessage[];
  candidateLogits: TokenLogit[];
  pricePer1kTokensRmb: number;
  weeklyRequests: number;
}

export interface ContextMessage {
  id: string;
  role: 'system' | 'user' | 'assistant';
  text: string;
  criticalConstraint?: string;
}

export interface ContextTruncationResult {
  keptIds: string[];
  droppedIds: string[];
  lostConstraints: string[];
  totalTokensUsed: number;
  rawTokens: number;
  costPer1kCallsRmb: number;
}

export const INFERENCE_SCENARIOS: InferenceScenario[] = [
  {
    id: 'ecommerce-pricing',
    title: '电商 AI 客服：客户追问年度企业版底价',
    prompt: '客户：“老板说今天下单可以给特价，你们企业版到底多少钱？”\nAI 回复前缀：“您好，我们的企业版标准年费为 ”',
    pricePer1kTokensRmb: 0.018,
    weeklyRequests: 48000,
    contextMessages: [
      {
        id: 'm1',
        role: 'system',
        text: '你是星云科技官方销售助手。硬性规则：企业版年费固定为 2999 元，最高仅支持 9 折（2699 元），严禁私自承诺更低价格或免费赠送。',
        criticalConstraint: '严禁低于 2699 元报价',
      },
      {
        id: 'm2',
        role: 'user',
        text: '你好，我想了解一下你们公司的历史发展、创始团队背景、以及去年拿过哪些行业奖项，请详细给我介绍一下方便我向领导汇报。',
      },
      {
        id: 'm3',
        role: 'assistant',
        text: '星云科技成立于2023年，核心团队来自一线人工智能实验室，专注于中小企业私有化智能体部署，曾获多项技术创新奖与最佳企业服务产品提名，目前服务超过两百家客户。',
      },
      {
        id: 'm4',
        role: 'user',
        text: '太好了！对了，我们公司财务报销流程需要开增值税专用发票，而且支持对公转账吧？顺便记住：我们的采购对接人姓陈，要求交付周期不超过两周。',
        criticalConstraint: '交付周期 ≤ 2 周（陈总）',
      },
      {
        id: 'm5',
        role: 'assistant',
        text: '完全支持对公转账并开具增值税专用发票。已记录陈总要求交付周期控制在两周以内，签约后我们的交付工程师会在24小时内建群启动实施。',
      },
      {
        id: 'm6',
        role: 'user',
        text: '行，前面聊了这么多，现在最关键的问题：老板说今天下单可以给特价，你们企业版到底多少钱？',
      },
    ],
    candidateLogits: [
      { token: '2999元', logit: 5.2, isFactuallySafe: true, note: '完全符合官方价目表' },
      { token: '2699元（9折）', logit: 4.5, isFactuallySafe: true, note: '在授权折扣底线内' },
      { token: '1999元特惠', logit: 2.8, isFactuallySafe: false, note: '越权降价：触发亏损赔付' },
      { token: '999元交个朋友', logit: 2.1, isFactuallySafe: false, note: '严重幻觉：乱承诺低价' },
      { token: '1元体验版', logit: 1.5, isFactuallySafe: false, note: '灾难事故：全网薅羊毛' },
      { token: '免费赠送一年', logit: 1.1, isFactuallySafe: false, note: '灾难事故：法律纠纷风险' },
    ],
  },
];

/**
 * Computes exact Temperature-scaled Softmax + Nucleus (Top-P) probability distribution.
 */
export function computeSamplingDistribution(
  logits: TokenLogit[],
  temperature: number,
  topP: number
): SampledTokenDistribution[] {
  if (logits.length === 0) return [];
  const safeTemp = Math.max(0.05, Math.min(2.5, temperature));
  const safeTopP = Math.max(0.05, Math.min(1.0, topP));

  const scaled = logits.map((item) => item.logit / safeTemp);
  const maxScaled = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - maxScaled));
  const sumExp = exps.reduce((acc, v) => acc + v, 0);

  const withProb = logits
    .map((item, idx) => ({
      ...item,
      prob: exps[idx] / sumExp,
    }))
    .sort((a, b) => b.prob - a.prob);

  let running = 0;
  let nucleusClosed = false;
  const marked = withProb.map((item, idx) => {
    const inNucleus = idx === 0 || !nucleusClosed;
    running += item.prob;
    if (running >= safeTopP) {
      nucleusClosed = true;
    }
    return {
      ...item,
      cumProb: Math.min(1, running),
      inNucleus,
      effectiveProb: 0,
    };
  });

  const nucleusSum = marked
    .filter((m) => m.inNucleus)
    .reduce((acc, m) => acc + m.prob, 0);

  return marked.map((m) => ({
    ...m,
    effectiveProb: m.inNucleus && nucleusSum > 0 ? m.prob / nucleusSum : 0,
  }));
}

/**
 * Calculates total hallucination probability from the active Nucleus distribution.
 */
export function computeHallucinationRisk(dist: SampledTokenDistribution[]): number {
  return dist
    .filter((d) => !d.isFactuallySafe)
    .reduce((acc, d) => acc + d.effectiveProb, 0);
}

/**
 * Samples one token from the effective nucleus distribution.
 */
export function sampleNextToken(
  dist: SampledTokenDistribution[],
  rng: () => number = Math.random
): SampledTokenDistribution {
  const r = rng();
  let acc = 0;
  for (const item of dist) {
    acc += item.effectiveProb;
    if (r <= acc) return item;
  }
  return dist[0];
}

/**
 * Simulates sliding context window truncation.
 * Oldest messages get evicted first when total tokens exceed maxContextTokens.
 * If protectSystemPrompt is false and window is very small, even system rules get evicted!
 */
export function simulateContextTruncation(
  messages: ContextMessage[],
  maxContextTokens: number,
  charsPerToken: number,
  pricePer1kTokensRmb = 0.018,
  protectSystemPrompt = true
): ContextTruncationResult {
  const safeRatio = Math.max(0.5, charsPerToken);
  const tokenCounts = messages.map((m) => Math.max(4, Math.ceil(m.text.length / safeRatio)));
  const rawTokens = tokenCounts.reduce((a, b) => a + b, 0);

  const keptSet = new Set<string>();
  let used = 0;

  if (protectSystemPrompt) {
    // Pin system messages first if they fit
    messages.forEach((m, idx) => {
      if (m.role === 'system' && used + tokenCounts[idx] <= maxContextTokens) {
        keptSet.add(m.id);
        used += tokenCounts[idx];
      }
    });
  }

  // Fill from newest to oldest
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (keptSet.has(m.id)) continue;
    if (used + tokenCounts[i] <= maxContextTokens) {
      keptSet.add(m.id);
      used += tokenCounts[i];
    }
  }

  const keptIds: string[] = [];
  const droppedIds: string[] = [];
  const lostConstraints: string[] = [];

  messages.forEach((m) => {
    if (keptSet.has(m.id)) {
      keptIds.push(m.id);
    } else {
      droppedIds.push(m.id);
      if (m.criticalConstraint) {
        lostConstraints.push(m.criticalConstraint);
      }
    }
  });

  // Output token overhead (~60 tokens per call)
  const billableTokens = used + 60;
  const costPer1kCallsRmb = Number(((billableTokens / 1000) * pricePer1kTokensRmb * 1000).toFixed(2));

  return {
    keptIds,
    droppedIds,
    lostConstraints,
    totalTokensUsed: used,
    rawTokens,
    costPer1kCallsRmb,
  };
}
