import type { LiveApiCredentials } from './agentRuntime';

export type NegotiationTarget = 'vc_investor' | 'jensen_gpu';

export interface NegotiationTurn {
  round: number;
  speaker: 'player' | 'counterparty';
  text: string;
  moodDelta?: number;
  leverageTag?: string;
}

export interface PlayerNegotiationSnapshot {
  companyName: string;
  week: number;
  reputation: number;
  weeklyRevenueRmb: number;
  valuationRmb: number;
  ownedGpuCount: number;
  completedTasksCount: number;
  completedLabsCount: number;
  hallucinationPct: number;
  hasZeroPoison: boolean;
  hasAlignmentPass: boolean;
  hasVramPass: boolean;
  datacenterRegion: string;
}

export interface NegotiationEvalResult {
  replyText: string;
  leverageScoreDelta: number; // -15 .. +35
  leverageTag: string;
  grantedVcDilutionDiscountPct: number; // 0 .. 5
  grantedJensenExtraDiscountPct: number; // 0 .. 10
  isLiveLlm: boolean;
}

export interface NegotiationQuickPitch {
  id: string;
  label: string;
  text: string;
  target: NegotiationTarget;
}

export const NEGOTIATION_QUICK_PITCHES: NegotiationQuickPitch[] = [
  {
    id: 'vc-arr-moat',
    target: 'vc_investor',
    label: '亮出 ARR 与低幻觉护城河',
    text: '我们已跑通真实商业合同，且完成了语料排毒与 RLHF 对齐，把幻觉率压到极低水平，希望把本轮稀释比例再压低 4%！',
  },
  {
    id: 'vc-open-compute',
    target: 'vc_investor',
    label: '强调自有显卡 + 绿电高毛利',
    text: '我们已经自建 GPU 机柜并利用低电价区优化单位经济模型，不是纯套壳项目，请给头部技术团队的估值溢价！',
  },
  {
    id: 'vc-bluff',
    target: 'vc_investor',
    label: '强硬施压（高风险话术）',
    text: '别家一线基金排着队想投我们，你们不降稀释比例我们明天就签隔壁竞品 TS！',
  },
  {
    id: 'jensen-bulk',
    target: 'jensen_gpu',
    label: '用 CS336 显存量化实力谈大客价',
    text: '老黄，我们打通了 INT4 量化与 KV-Cache 显存优化，未来还要扩建 A100/H100 集群，能不能给个生态标杆战略折上折？',
  },
  {
    id: 'jensen-ecosystem',
    target: 'jensen_gpu',
    label: '承诺做 CUDA 开源示范案例',
    text: '我们正在冲刺全球 Chatbot Arena 榜单，买下你的卡会直接对外公开 CUDA 推理基准，帮绿厂带货，再让 8% 吧！',
  },
  {
    id: 'jensen-lowball',
    target: 'jensen_gpu',
    label: '威胁改用别家芯片（容易激怒老黄）',
    text: '你这卡卖太贵了，不打对折我直接全切去别家云端不买卡了！',
  },
];

export function evaluateOfflineNegotiation(
  target: NegotiationTarget,
  playerMessage: string,
  snap: PlayerNegotiationSnapshot,
  currentScore: number
): NegotiationEvalResult {
  const msg = playerMessage.toLowerCase();
  let delta = 4;
  const reasons: string[] = [];

  const mentionsDataSafety = /排毒|清洗|幻觉|对齐|rlhf|grpo|安全|合规|lab\s*2|lab\s*4/.test(msg);
  const mentionsHardwareVram = /显卡|gpu|vram|量化|int4|kv|集群|算力|绿电|机柜|a100|h100|4090|cuda/.test(msg);
  const mentionsRevenue = /营收|合同|arr|毛利|盈利|客户|现金流|估值|生态|arena|榜单/.test(msg);
  const isBluffOrHostile = /威胁|对折|滚|别家|隔壁|不买|太贵|坑/.test(msg);

  if (target === 'vc_investor') {
    if (mentionsDataSafety) {
      if (snap.hasZeroPoison || snap.hasAlignmentPass || snap.hallucinationPct <= 10) {
        delta += 18;
        reasons.push('真实安全对齐护城河核验通过');
      } else {
        delta -= 6;
        reasons.push('DD 尽调发现幻觉/语料尚未达标，吹牛被识破');
      }
    }
    if (mentionsHardwareVram) {
      if (snap.ownedGpuCount >= 1 || snap.hasVramPass) {
        delta += 16;
        reasons.push('重资产算力壁垒与显存优化能力加分');
      } else {
        delta += 2;
        reasons.push('尚未购卡落地，投资人持观望态度');
      }
    }
    if (mentionsRevenue) {
      if (snap.weeklyRevenueRmb >= 12000 || snap.completedTasksCount >= 4) {
        delta += 15;
        reasons.push('商业化现金流与大厂履历扎实');
      } else {
        delta += 4;
        reasons.push('早期商业数据尚可');
      }
    }
    if (isBluffOrHostile) {
      if (snap.reputation >= 80 && snap.valuationRmb >= 600000) {
        delta += 12;
        reasons.push('强议价地位逼迫基金让步');
      } else {
        delta -= 12;
        reasons.push('筹码不足强硬施压引发反感');
      }
    }

    const nextScore = Math.max(0, Math.min(100, currentScore + delta));
    const vcDiscount = nextScore >= 75 ? 5 : nextScore >= 55 ? 3 : nextScore >= 35 ? 2 : 0;

    let replyText: string;
    if (delta >= 15) {
      replyText = `「${snap.companyName}」这组硬核底牌确实漂亮（${reasons.join('；')}）！投委会同意让步：下一轮机构融资股权稀释直接减免 ${vcDiscount}%！`;
    } else if (delta > 0) {
      replyText = `逻辑听起来不错（${reasons.join('；') || '基础面稳健'}），但想压低稀释比例，最好再拿出你的真实 Lab 工程成果、低幻觉数据或自有显卡算力指标！`;
    } else {
      replyText = `等等，我们刚做完技术尽调（${reasons.join('；')}）——投资人只认真实数据不吃画饼，请拿真实业绩或技术壁垒再谈！`;
    }

    return {
      replyText,
      leverageScoreDelta: delta,
      leverageTag: reasons[0] ?? '常规磋商',
      grantedVcDilutionDiscountPct: vcDiscount,
      grantedJensenExtraDiscountPct: 0,
      isLiveLlm: false,
    };
  }

  // target === 'jensen_gpu'
  if (mentionsHardwareVram) {
    if (snap.hasVramPass || snap.ownedGpuCount >= 1) {
      delta += 20;
      reasons.push('真懂显存与 CUDA 工程，老黄龙颜大悦');
    } else {
      delta += 8;
      reasons.push('展示出算力规划诚意');
    }
  }
  if (mentionsRevenue) {
    if (snap.completedTasksCount >= 4 || snap.reputation >= 72) {
      delta += 15;
      reasons.push('头部生态示范效应打动绿厂');
    } else {
      delta += 5;
      reasons.push('有潜力成为未来大客户');
    }
  }
  if (isBluffOrHostile) {
    delta -= 10;
    reasons.push('质疑皮衣定价引发老黄调侃');
  }

  const nextScore = Math.max(0, Math.min(100, currentScore + delta));
  const jensenExtra = nextScore >= 75 ? 8 : nextScore >= 52 ? 5 : nextScore >= 35 ? 3 : 0;

  let replyText: string;
  if (delta >= 15) {
    replyText = `哈哈，真懂行的架构师（${reasons.join('；')}）！The more you buy, the more you save——我特批给你额外 ${jensenExtra}% 战略大客折上折（可与 Lab 3 85 折叠加）！`;
  } else if (delta > 0) {
    replyText = `有点意思（${reasons.join('；') || '诚意不错'}）。但我这皮衣从来不白降价——告诉我你的显存量化实力或未来集群生态计划，我就再让点利！`;
  } else {
    replyText = `兄弟，全硅谷都在排队等我的 H100 呢（${reasons.join('；')}）！威胁我可拿不到折扣，拿出你的工程实力和生态价值来换！`;
  }

  return {
    replyText,
    leverageScoreDelta: delta,
    leverageTag: reasons[0] ?? '硬件议价',
    grantedVcDilutionDiscountPct: 0,
    grantedJensenExtraDiscountPct: jensenExtra,
    isLiveLlm: false,
  };
}

export async function runLiveOrOfflineNegotiation(params: {
  target: NegotiationTarget;
  playerMessage: string;
  snap: PlayerNegotiationSnapshot;
  currentScore: number;
  useLiveApi: boolean;
  liveApiCreds: LiveApiCredentials;
}): Promise<NegotiationEvalResult> {
  const offline = evaluateOfflineNegotiation(
    params.target,
    params.playerMessage,
    params.snap,
    params.currentScore
  );

  if (!params.useLiveApi || !params.liveApiCreds.apiKey.trim()) {
    return offline;
  }

  try {
    const endpoint = `${params.liveApiCreds.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const persona =
      params.target === 'vc_investor'
        ? '你是一线科技 VC 合伙人，正在和 AI 创业公司 CEO 谈判融资稀释比例，犀利专业、重视真实数据。'
        : '你是英伟达皮衣老黄，幽默自信，口头禅是 The more you buy, the more you save，正在谈 GPU 战略采购折扣。';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.liveApiCreds.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: params.liveApiCreds.model || 'gpt-4o-mini',
        temperature: 0.6,
        max_tokens: 180,
        messages: [
          {
            role: 'system',
            content: `${persona} 玩家真实数据：公司=${params.snap.companyName}，周营收=¥${params.snap.weeklyRevenueRmb}，估值=¥${params.snap.valuationRmb}，自有GPU=${params.snap.ownedGpuCount}台，幻觉率=${params.snap.hallucinationPct}%，通关Lab=${params.snap.completedLabsCount}/6。请用2-3句简短中文回应玩家谈判，既要核对真实数据又要给出明确态度（本次系统已评估让利幅度：VC稀释减免${offline.grantedVcDilutionDiscountPct}% / 老黄额外折扣${offline.grantedJensenExtraDiscountPct}%）。`,
          },
          { role: 'user', content: params.playerMessage },
        ],
      }),
    });

    if (!res.ok) return offline;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return offline;

    return {
      ...offline,
      replyText: content,
      isLiveLlm: true,
    };
  } catch {
    return offline;
  }
}
