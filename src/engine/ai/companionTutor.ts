import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { GIANT_MODEL_PROFILES } from '@/engine/game/modelRadar';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { GIFT_CATALOG, getNextGuidedQuest } from '@/engine/game/stardewLife';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import type { GameState, LabId, ViewMode, WorldSceneId } from '@/engine/game/types';

export interface TutorReply {
  text: string;
  actionLabel?: string;
  targetScene?: WorldSceneId;
  targetView?: ViewMode;
  targetLab?: LabId;
  source: 'offline_engine' | 'live_llm';
}

export const TUTOR_QUICK_PROMPTS: string[] = [
  '🔍 诊断我当前公司账单与下一步最赚策略',
  '💡 大白话解释：什么是 Token、幻觉和 RAG？',
  '🧥 老黄、梁文锋和马斯克各自最爱什么礼物？',
  '💰 现实和游戏里：买 4090 本地部署 vs 调云 API 怎么选？',
  '🚀 怎么解锁成为全球第 15 家 AI 模型厂商？',
  '🔒 普通人和小公司怎么安全用 AI 不泄露隐私？',
];

export function answerTutorQuestionOffline(rawQuery: string, gs: GameState): TutorReply {
  const q = rawQuery.trim().toLowerCase();
  const botName = gs.botCustomName || '小像素 Bot';
  const preview = previewWeeklyEconomics(gs);

  // 1. Live Save Financial & Next-Step Diagnosis
  if (
    q.includes('诊断') ||
    q.includes('亏钱') ||
    q.includes('赚钱') ||
    q.includes('账单') ||
    q.includes('下一步') ||
    q.includes('怎么玩')
  ) {
    const issues: string[] = [];
    if (preview.oomPenaltyRmb > 0) {
      issues.push(
        `🚨 当前显卡显存溢出（OOM），每周白白赔偿 ¥${preview.oomPenaltyRmb.toLocaleString()}！快去 Lab 3 开 INT4 量化或降并发！`
      );
    }
    if (preview.hallucinationPenaltyRmb > 500) {
      issues.push(
        `⚠️ 当前幻觉率 ${preview.effectiveHallucinationPct}%，每周赔付 ¥${preview.hallucinationPenaltyRmb.toLocaleString()}！推荐立刻去 Lab 0 降温度或 Lab 2 语料排毒。`
      );
    }
    if (gs.stack.deployMode === 'cloud_api' && preview.apiOrComputeCostRmb > 2500) {
      issues.push(
        `💸 本周云 API 花费 ¥${preview.apiOrComputeCostRmb.toLocaleString()}（当前通道：${preview.activeProviderName}）。去「交易所 → 现货路由」切换到 DeepSeek/豆包等低价通道，或攒钱买 4090！`
      );
    }
    const nextQuest = getNextGuidedQuest(gs);
    const diagText = [
      `【${botName} · 实时存档体检报告（第 ${gs.week} 周）】`,
      `• 现金：¥${gs.cashRmb.toLocaleString()} ｜ 算力积分：${gs.computeCredits}⚡ ｜ 预计本周净利：${preview.netProfitRmb >= 0 ? '+' : ''}¥${preview.netProfitRmb.toLocaleString()}`,
      issues.length > 0 ? issues.join('\n') : '✅ 当前无 OOM 或高幻觉失血，财务结构非常健康！',
      `📌 当前最推荐下一步：${nextQuest.title} —— ${nextQuest.detail}`,
    ].join('\n');

    return {
      text: diagText,
      actionLabel: nextQuest.actionLabel,
      targetScene: nextQuest.targetScene,
      targetView: nextQuest.targetView,
      source: 'offline_engine',
    };
  }

  // 2. Founder Gift Preferences & Founder Lookup
  if (q.includes('礼物') || q.includes('好感') || q.includes('送什么') || q.includes('最爱')) {
    const mentioned = ALL_COMPANIES.filter(
      (c) =>
        q.includes(c.npcName.toLowerCase()) ||
        q.includes(c.shortName.toLowerCase()) ||
        q.includes(c.id.toLowerCase()) ||
        (c.id === 'nvidia' && (q.includes('老黄') || q.includes('英伟达'))) ||
        (c.id === 'deepseek' && q.includes('梁')) ||
        (c.id === 'xai' && q.includes('马斯克')) ||
        (c.id === 'kimi' && q.includes('杨'))
    );
    const targets = mentioned.length > 0 ? mentioned : ALL_COMPANIES.filter((c) => ['nvidia', 'deepseek', 'xai', 'anthropic', 'kimi'].includes(c.id));
    const lines = targets.map((c) => {
      const loved = GIFT_CATALOG.filter((g) => g.lovedBy.includes(c.id))
        .map((g) => `${g.emoji}${g.name}(¥${g.priceRmb})`)
        .join(' / ');
      return `• ${c.npcName} (${c.shortName})：最爱 ${loved}`;
    });
    return {
      text: `🎁 掌门人最爱礼物速查（去「星光 AI 咖啡馆」吧台购买，送出最爱立涨 ♥+2 + 80⚡，满 5♥ 解锁永久被动祝福！）：\n${lines.join('\n')}`,
      actionLabel: '☕ 去星光咖啡馆买礼物',
      targetScene: 'starlight_cafe',
      source: 'offline_engine',
    };
  }

  // 3. 15th Giant Endgame Unlock
  if (q.includes('15') || q.includes('十五') || q.includes('自研') || q.includes('arena') || q.includes('ipo')) {
    const labsDone = Object.values(gs.completedLabs).filter(Boolean).length;
    return {
      text: `🚀 成为全球第 15 家 AI 模型厂商（冲击 Chatbot Arena #1）只需满足中后期门槛：\n1) 拥有至少 1 张自有显卡且无 OOM（当前拥有 ${gs.stack.ownedGpuIds.length} 张）；\n2) 通关至少 2 个 CS336 原理实验台（当前 ${labsDone}/6）并完成基础业务积累；\n3) 去「全球智算交易所 → 自研巨头与谈判」页，定名发布你的旗舰模型，还能选开源/闭源路线和实时定价抢份额！`,
      actionLabel: '📈 打开全球交易所',
      targetView: 'market',
      source: 'offline_engine',
    };
  }

  // 4. Local GPU (4090) vs Cloud API Economics
  if (q.includes('4090') || q.includes('买卡') || q.includes('显卡') || q.includes('api') || q.includes('划算')) {
    return {
      text: `💰 买显卡本地部署 vs 调云端 API 怎么选？记住这条黄金分水岭：\n• **起步低并发阶段**：直接用云 API（如 DeepSeek / 豆包 / 通义）按量付费最省钱，零折旧压力。\n• **高频调用或强隐私场景**：找皮衣老黄买 RTX 4090/A100（可用⚡积分抵现高达 50%！），再去 Lab 3 开启 **INT4 量化**，把每百万 Token 边际成本压到极低，闲时还能并网出租回血！`,
      actionLabel: '🔬 去 Lab 3 算显存回本账',
      targetLab: 'lab3',
      source: 'offline_engine',
    };
  }

  // 5. Privacy & Everyday Safety
  if (q.includes('隐私') || q.includes('安全') || q.includes('泄') || q.includes('诈骗') || q.includes('注入')) {
    return {
      text: `🔒 普通人与小微企业安全用 AI 三条铁律：\n1) 身份证号、合同金额、财务流水务必**先脱敏**再发公网聊天框，或用开源模型本地离线部署；\n2) 医疗/法律回答一定要核实权威出处，警惕 AI 一本正经编造（幻觉）；\n3) 给 Agent 接外部工具（MCP）必须开独立防注入护栏与最小权限！去 Lab 5 可以亲手实战防 1 元注入攻击。`,
      actionLabel: '🛡️ 去 Lab 5 红队演练',
      targetLab: 'lab5',
      source: 'offline_engine',
    };
  }

  // 6. Specific AI Giant Lookup
  const matchedCompany = ALL_COMPANIES.find(
    (c) =>
      q.includes(c.npcName.toLowerCase()) ||
      q.includes(c.shortName.toLowerCase()) ||
      q.includes(c.id.toLowerCase())
  );
  if (matchedCompany) {
    const prof = GIANT_MODEL_PROFILES[matchedCompany.id];
    return {
      text: `🏢 【${matchedCompany.name} · 掌门人 ${matchedCompany.npcName}】\n• 代表模型：${prof.flagshipExample}（${prof.openWeight ? '开源可自部署' : '闭源托管旗舰'}）\n• 最适合干什么：${prof.bestForPlainCn}\n• 避坑提醒：${prof.watchOutPlainCn}`,
      actionLabel: `🚪 拜访 ${matchedCompany.shortName}`,
      targetScene: matchedCompany.id,
      source: 'offline_engine',
    };
  }

  // 7. Match against AI Codex Terms (Token, Hallucination, RAG, BPE, Quantization, RLHF, GRPO, MCP...)
  const codexHits = CODEX_ENTRIES.filter((entry) => {
    const haystack = `${entry.term} ${entry.enTerm} ${entry.id} ${entry.plainSummary}`.toLowerCase();
    return (
      q.split(/[\s，。？！、,?!]+/).some((tok) => tok.length >= 2 && haystack.includes(tok)) ||
      (q.includes('幻觉') && entry.id === 'hallucination') ||
      (q.includes('token') && entry.id === 'token') ||
      (q.includes('rag') && entry.id === 'rag') ||
      (q.includes('量化') && entry.id === 'quantization') ||
      (q.includes('kv') && entry.id === 'kv_cache')
    );
  });

  if (codexHits.length > 0) {
    const top = codexHits.slice(0, 2);
    const body = top
      .map(
        (e) =>
          `📘 **${e.term} (${e.enTerm})**\n• 30秒人话：${e.plainSummary}\n• 底层原理：${e.deepPrinciple}\n• 赚钱价值：${e.businessImpact}`
      )
      .join('\n\n');
    return {
      text: body,
      source: 'offline_engine',
    };
  }

  // 8. Friendly Default Guidance
  const nextQuest = getNextGuidedQuest(gs);
  return {
    text: `嗨！我是你的随身 AI 科普伴侣「${botName}」！你可以直接问我：\n• “诊断我当前账单” —— 我会读你的实时财报抓出亏钱元凶\n• “什么是 Token / 幻觉 / INT4 / MCP / GRPO？” —— 30 秒大白话秒懂\n• “老黄 / 梁文锋 / 马斯克最爱什么礼物？” —— 速查 5♥ 满好感攻略\n• “买 4090 还是用云 API？” —— 算清真实商业账\n\n📌 顺便提醒当前推荐目标：${nextQuest.title}！`,
    actionLabel: nextQuest.actionLabel,
    targetScene: nextQuest.targetScene,
    targetView: nextQuest.targetView,
    source: 'offline_engine',
  };
}

export async function askLiveTutorApi(query: string, gs: GameState): Promise<TutorReply> {
  const creds = gs.stack.liveApiCreds;
  if (!creds?.apiKey?.trim()) {
    return answerTutorQuestionOffline(query, gs);
  }
  const preview = previewWeeklyEconomics(gs);
  const sysPrompt = `你是像素游戏《算力纪元：AI 全球智算漫游记》里的随身 AI 科普伴侣「${gs.botCustomName || '小像素 Bot'}」。用温暖、简洁的简体中文大白话回答玩家的 AI 科普或经营问题（控制在 180 字以内）。玩家当前进度：第 ${gs.week} 周，现金 ¥${gs.cashRmb}，积分 ${gs.computeCredits}⚡，周净利 ¥${preview.netProfitRmb}，幻觉率 ${preview.effectiveHallucinationPct}%，拥有显卡 ${gs.stack.ownedGpuIds.length} 张。`;

  try {
    const endpoint = `${creds.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${creds.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: creds.model || 'gpt-4o-mini',
        temperature: 0.5,
        messages: [
          { role: 'system', content: sysPrompt },
          { role: 'user', content: query },
        ],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error('Empty response');
    return { text: content, source: 'live_llm' };
  } catch {
    const fallback = answerTutorQuestionOffline(query, gs);
    return {
      ...fallback,
      text: `（真 API 连接超时，已自动切回本地智能导师引擎）\n\n${fallback.text}`,
    };
  }
}
