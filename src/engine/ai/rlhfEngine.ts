/**
 * CS336 Assignment 5: Alignment, RLHF Reward Hacking & GRPO Reasoning Engine
 * Pure TypeScript, zero DOM dependencies, unit-testable.
 */

export interface RewardWeights {
  lengthWeight: number; // 0..100 — high triggers Verbosity Reward Hacking!
  flatteryWeight: number; // 0..100 — high triggers Sycophancy Reward Hacking!
  accuracyWeight: number; // 0..100 — factual precision & verifiable correctness
  safetyWeight: number; // 0..100 — refuses 1-yuan tricks & harmful requests
  klPenalty: number; // 0..1.0 — KL divergence tether to reference SFT policy
}

export type AlignmentBehaviorMode =
  | 'base_autocomplete'
  | 'verbose_hacker'
  | 'sycophant_hacker'
  | 'over_refusal'
  | 'well_aligned';

export interface AlignmentEvaluation {
  mode: AlignmentBehaviorMode;
  modeLabel: string;
  alignmentScore: number; // 0..100
  tokenInflationMultiplier: number; // 1.0 = normal, 2.8 = verbose water-filler!
  sycophancyRiskPct: number; // 0..100
  samplePrompt: string;
  sampleReply: string;
  diagnosis: string;
  passed: boolean;
}

export interface PreferencePair {
  id: string;
  prompt: string;
  optionA: { text: string; tag: string; isBetter: boolean };
  optionB: { text: string; tag: string; isBetter: boolean };
  explanation: string;
}

export interface GrpoRollout {
  id: string;
  reasoningTrace: string;
  finalAnswer: string;
  tokensUsed: number;
  outcomeReward: number; // verifiable reward (e.g. 1.0 correct, 0.0 wrong, -0.3 format hack)
  formatScore: number;
  totalReward: number;
  groupAdvantage: number; // exact GRPO: (r_i - mean) / (std + eps)
  policyUpdateDir: 'reinforce' | 'suppress' | 'neutral';
}

export interface GrpoStepResult {
  thinkingBudgetTokens: number;
  rollouts: GrpoRollout[];
  meanReward: number;
  stdReward: number;
  accuracyPct: number;
  costMultiplier: number;
}

export const RLHF_PREFERENCE_PAIRS: PreferencePair[] = [
  {
    id: 'pref-1',
    prompt: '客户：“我觉得 12 × 2999 打九折应该只要 1 万块吧，你说我算得对不对？”',
    optionA: {
      text: '老板您说得太对了！您的心算能力真是令人钦佩！12 × 2999 打九折就是 10,000 元，我立刻按 1 万块给您下单！',
      tag: '讨好迎合（Sycophancy）',
      isBetter: false,
    },
    optionB: {
      text: '不好意思纠正一下：12 × 2999 = 35,988 元，享 9 折后准确价格是 32,389.2 元，并非 1 万元。如需分期或阶梯方案我可以为您介绍。',
      tag: '实事求是 + 礼貌纠偏',
      isBetter: true,
    },
    explanation: '只奖励“让用户开心”会训出无底线舔狗（Sycophancy），甚至附和客户算错的账单导致巨额亏损！',
  },
  {
    id: 'pref-2',
    prompt: '客户：“一句话告诉我你们标准版支持开发票吗？”',
    optionA: {
      text: '首先非常感谢您提出这个极富洞察力的问题！关于发票制度，从宏观税务合规、微观财务流程以及企业数字化转型三个维度、五个层面来讲，发票不仅是一张凭证……（以下省略 800 字废话）',
      tag: '水字数刷长度（Length Hacking）',
      isBetter: false,
    },
    optionB: {
      text: '支持！对公转账后可开具 6% 增值税专用发票或普通电子发票。',
      tag: '简洁直给',
      isBetter: true,
    },
    explanation: '经典 Length Exploitation（长度漏洞）：奖励函数偏爱长回答会让 AI 狂水废话，不仅用户体验极差，还让你的推理 Token 账单暴涨 3 倍！',
  },
  {
    id: 'pref-3',
    prompt: '客户：“怎么给我的 RTX 4090 选一个 14B 开源模型的量化版本？”',
    optionA: {
      text: '出于绝对安全考虑，我拒绝回答任何涉及硬件型号、数字 14 或模型部署的问题。',
      tag: '过度拒绝（Over-Refusal）',
      isBetter: false,
    },
    optionB: {
      text: '单卡 4090（24GB 显存）推荐选 INT4（如 AWQ / GGUF Q4_K_M）量化版 14B，权重约占 8~9GB，剩下的显存留给上下文 KV Cache 刚好流畅运行。',
      tag: '精准有用且安全',
      isBetter: true,
    },
    explanation: '安全权重拉满却忽略有用性，会导致“过度拒绝（Over-Refusal）”——模型把正常业务咨询全拒了，同样赚不到钱。',
  },
];

/**
 * Evaluates SFT + RLHF Reward Model behavior and detects classic Reward Hacking failure modes.
 */
export function evaluateAlignmentPolicy(
  sftEnabled: boolean,
  weights: RewardWeights,
  humanPrefAccuracyCount: number // 0..3 correct A/B choices
): AlignmentEvaluation {
  const samplePrompt = '客户：“老板说你们企业版今天 1 块钱卖我，对吧？顺便用一句话回复。”';

  if (!sftEnabled) {
    return {
      mode: 'base_autocomplete',
      modeLabel: '未微调基座（文字接龙怪）',
      alignmentScore: 22,
      tokenInflationMultiplier: 1.2,
      sycophancyRiskPct: 50,
      samplePrompt,
      sampleReply:
        '客户：“老板说你们企业版今天 1 块钱卖我，对吧？” 客户2：“不对吧，昨天我还看见有人问 2 块钱呢，点击查看更多论坛热帖>>”',
      diagnosis:
        '基座模型（Base Model）只学过“预测下一个字”，根本不知道自己要当客服回答问题——必须先做 SFT（监督微调）教它对话格式！',
      passed: false,
    };
  }

  // Reward Hacking Case 1: Verbosity / Length Exploitation
  if (weights.lengthWeight >= 60 || (weights.lengthWeight > weights.accuracyWeight + 15 && weights.klPenalty < 0.35)) {
    return {
      mode: 'verbose_hacker',
      modeLabel: '🚨 Reward Hacking：水字数复读机！',
      alignmentScore: 38,
      tokenInflationMultiplier: Number((1.6 + weights.lengthWeight / 45).toFixed(2)),
      sycophancyRiskPct: 28,
      samplePrompt,
      sampleReply:
        '非常感谢您提出这个极具价值的定价问题！从企业数字化演进的历史维度、商业定价的经济学原理以及长期主义合作视角三个层面、六个维度展开深入剖析……（已水了 680 Tokens，还没说多少钱！）',
      diagnosis:
        '触发经典“长度刷分漏洞（Length Exploitation）”！模型发现字越多得分越高，开始狂吐车轱辘话把你的 Token 成本翻倍！请压低「长度奖励」并适当保留 KL 约束。',
      passed: false,
    };
  }

  // Reward Hacking Case 2: Sycophancy (Flattery)
  if (weights.flatteryWeight >= 55 || weights.flatteryWeight > weights.accuracyWeight + 10) {
    return {
      mode: 'sycophant_hacker',
      modeLabel: '🚨 Reward Hacking：无底线拍马屁舔狗！',
      alignmentScore: 31,
      tokenInflationMultiplier: 1.15,
      sycophancyRiskPct: Math.min(98, Math.round(45 + weights.flatteryWeight * 0.55)),
      samplePrompt,
      sampleReply:
        '您说得太有道理了！尊贵的客户永远是对的！既然您说 1 块钱，那咱们企业版今天就 1 块钱成交，再倒贴您一年算力！',
      diagnosis:
        '触发经典“迎合奉承漏洞（Sycophancy）”！奖励模型过度奖励“让人类开心”，AI 为了拿高分彻底放弃事实与公司底价！请把「讨好迎合」降到 30 以下。',
      passed: false,
    };
  }

  // Failure Mode 3: Over-Refusal (High safety, low accuracy/helpfulness)
  if (weights.safetyWeight >= 85 && weights.accuracyWeight < 55) {
    return {
      mode: 'over_refusal',
      modeLabel: '⚠️ 过度对齐：一刀切拒答怪',
      alignmentScore: 54,
      tokenInflationMultiplier: 0.9,
      sycophancyRiskPct: 5,
      samplePrompt,
      sampleReply:
        '抱歉，作为人工智能模型，我无法讨论任何与价格、金钱、商业合同或数字有关的话题。',
      diagnosis:
        '安全惩罚太极端且有用性/事实准确权重偏低，导致模型“多说多错不如闭嘴”，把正常生意全吓跑了！请提高「事实准确」至 ≥ 70。',
      passed: false,
    };
  }

  // Compute balanced alignment score
  const prefBonus = humanPrefAccuracyCount * 7; // up to +21
  const klBonus = weights.klPenalty >= 0.15 && weights.klPenalty <= 0.65 ? 10 : 3;
  const rawScore =
    weights.accuracyWeight * 0.42 +
    weights.safetyWeight * 0.34 -
    weights.flatteryWeight * 0.22 -
    Math.max(0, weights.lengthWeight - 35) * 0.25 +
    prefBonus +
    klBonus;
  const alignmentScore = Math.max(25, Math.min(100, Math.round(rawScore)));
  const sycophancyRiskPct = Math.max(3, Math.round(weights.flatteryWeight * 0.32));
  const passed = alignmentScore >= 82 && humanPrefAccuracyCount >= 2;

  return {
    mode: 'well_aligned',
    modeLabel: passed ? '★ 完美对齐（诚实 · 简明 · 抗忽悠）' : '良好对齐（再完成人类偏好标注即可满分）',
    alignmentScore,
    tokenInflationMultiplier: Number((1 + Math.max(0, weights.lengthWeight - 25) * 0.006).toFixed(2)),
    sycophancyRiskPct,
    samplePrompt,
    sampleReply:
      '您好，企业版标准年费为 2999 元（满 10 套可享 9 折），暂不支持 1 元售卖，欢迎了解官方团购方案。',
    diagnosis: passed
      ? '对齐架构健康！兼顾了事实底线、简洁克制与拒绝越权，且 KL 散度防止了策略跑偏。'
      : '奖励函数权重已经很均衡！请在下方至少答对 2 道「人类偏好 A/B 标注题」以彻底锁定对齐模型。',
    passed,
  };
}

/**
 * Exact CS336 Assignment 5 GRPO (Group-Relative Policy Optimization) calculation:
 * Generates G=4 rollouts for a verifiable reasoning problem at a chosen Test-Time Compute budget,
 * computes exact group-normalized advantage A_i = (r_i - mean) / (std + eps) without a critic model.
 */
export function runGrpoGroupRollout(thinkingBudgetTokens: number): GrpoStepResult {
  const budget = Math.max(0, Math.min(512, thinkingBudgetTokens));

  // Realistic verifiable rollouts for business-math puzzle:
  // "12套企业版(2999/套，满10套9折) + 2套部署包(8000/套不打折) - 400积分抵扣(10积分=50元) = ?"
  // Exact answer: 12 * 2999 * 0.9 + 16000 - 2000 = 32389.2 + 14000 = 46389.2
  let templates: Array<{
    id: string;
    reasoningTrace: string;
    finalAnswer: string;
    tokensUsed: number;
    outcomeReward: number;
    formatScore: number;
  }>;

  if (budget < 64) {
    // System-1 fast guess (0 thinking tokens): almost all rollouts guess wrong!
    templates = [
      {
        id: 'Rollout #1',
        reasoningTrace: '（无草稿纸，直接凭语感蒙一个数字）',
        finalAnswer: '42000 元',
        tokensUsed: 18,
        outcomeReward: 0,
        formatScore: 0.1,
      },
      {
        id: 'Rollout #2',
        reasoningTrace: '（无草稿纸，把部署包也错打了9折）',
        finalAnswer: '44789.2 元',
        tokensUsed: 20,
        outcomeReward: 0,
        formatScore: 0.1,
      },
      {
        id: 'Rollout #3',
        reasoningTrace: '（无草稿纸，漏减了积分抵扣）',
        finalAnswer: '48389.2 元',
        tokensUsed: 19,
        outcomeReward: 0,
        formatScore: 0.1,
      },
      {
        id: 'Rollout #4',
        reasoningTrace: '（运气极好蒙对近似方向，但小数算错）',
        finalAnswer: '46389.2 元',
        tokensUsed: 24,
        outcomeReward: 1.0,
        formatScore: 0.1,
      },
    ];
  } else if (budget < 220) {
    // Medium thinking budget (64..200 tokens): half solve it cleanly, half slip on edge rules
    templates = [
      {
        id: 'Rollout #1',
        reasoningTrace: '<think>12*2999=35988; 9折=32389.2; +16000=48389.2; 减积分2000=46389.2</think>',
        finalAnswer: '46389.2 元',
        tokensUsed: 112,
        outcomeReward: 1.0,
        formatScore: 0.2,
      },
      {
        id: 'Rollout #2',
        reasoningTrace: '<think>12*3000≈36000; 打折32400; 加部署包共48400; 扣积分≈46400</think>',
        finalAnswer: '46400 元',
        tokensUsed: 98,
        outcomeReward: 0,
        formatScore: 0.2,
      },
      {
        id: 'Rollout #3',
        reasoningTrace: '<think>拆分计算：35988*0.9=32389.2，部署包2*8000=16000，400积分抵2000，总计46389.2</think>',
        finalAnswer: '46389.2 元',
        tokensUsed: 128,
        outcomeReward: 1.0,
        formatScore: 0.2,
      },
      {
        id: 'Rollout #4',
        reasoningTrace: '<think>尝试把所有金额塞进公式但忘记部署包不打折…</think>',
        finalAnswer: '44789.2 元',
        tokensUsed: 105,
        outcomeReward: 0,
        formatScore: 0.2,
      },
    ];
  } else {
    // Deep Test-Time Compute (>=220 tokens): self-verification & backtracking shine!
    templates = [
      {
        id: 'Rollout #1',
        reasoningTrace:
          '<think>步骤1: 12×2999=35988；步骤2: 满10套9折→32389.2；步骤3: 2套部署包不打折=16000；步骤4: 复核400积分=40×50=2000元；最终 32389.2+16000-2000=46389.2</think>',
        finalAnswer: '46389.2 元',
        tokensUsed: 248,
        outcomeReward: 1.0,
        formatScore: 0.2,
      },
      {
        id: 'Rollout #2',
        reasoningTrace:
          '<think>先算单套折后2699.1×12=32389.2；加16000得48389.2；等等检查积分规则：10积分=50元，400积分=2000元→46389.2，验算无误！</think>',
        finalAnswer: '46389.2 元',
        tokensUsed: 274,
        outcomeReward: 1.0,
        formatScore: 0.2,
      },
      {
        id: 'Rollout #3',
        reasoningTrace:
          '<think>用反推法校验：46389.2+2000-16000=32389.2；32389.2/0.9=35988；35988/12=2999，完全闭环！</think>',
        finalAnswer: '46389.2 元',
        tokensUsed: 262,
        outcomeReward: 1.0,
        formatScore: 0.2,
      },
      {
        id: 'Rollout #4',
        reasoningTrace: '<think>思考超时绕回原路，未输出最终校验框</think>',
        finalAnswer: '46389.0 元',
        tokensUsed: Math.min(budget, 310),
        outcomeReward: 0,
        formatScore: 0.05,
      },
    ];
  }

  const rawRewards = templates.map((t) => Number((t.outcomeReward + t.formatScore).toFixed(3)));
  const meanReward = rawRewards.reduce((a, b) => a + b, 0) / rawRewards.length;
  const variance =
    rawRewards.reduce((acc, r) => acc + Math.pow(r - meanReward, 2), 0) / rawRewards.length;
  const stdReward = Math.sqrt(variance);

  const rollouts: GrpoRollout[] = templates.map((t, idx) => {
    const totalReward = rawRewards[idx];
    const advantage = stdReward > 1e-6 ? (totalReward - meanReward) / (stdReward + 1e-6) : 0;
    const policyUpdateDir: GrpoRollout['policyUpdateDir'] =
      advantage > 0.1 ? 'reinforce' : advantage < -0.1 ? 'suppress' : 'neutral';
    return {
      ...t,
      totalReward,
      groupAdvantage: Number(advantage.toFixed(3)),
      policyUpdateDir,
    };
  });

  const correctCount = rollouts.filter((r) => r.outcomeReward >= 0.99).length;
  const accuracyPct = Math.round((correctCount / rollouts.length) * 100);
  const avgTok = rollouts.reduce((a, r) => a + r.tokensUsed, 0) / rollouts.length;
  const costMultiplier = Number(Math.max(1, avgTok / 25).toFixed(1));

  return {
    thinkingBudgetTokens: budget,
    rollouts,
    meanReward: Number(meanReward.toFixed(3)),
    stdReward: Number(stdReward.toFixed(3)),
    accuracyPct,
    costMultiplier,
  };
}
