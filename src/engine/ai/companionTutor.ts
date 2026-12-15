import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { getSessionApiKey } from '@/engine/ai/llmGateway';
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
  '🎙️ 3秒 AI 克隆声音诈骗与假视频怎么防？',
  '🩺 为什么我问 AI 总换来废话？怎么写好提示词？',
  '🧥 老黄、梁文锋和马斯克各自最爱什么礼物？',
  '💰 现实和游戏里：买 4090 / 本地跑 Ollama vs 云 API 怎么选？',
  '🚀 怎么解锁成为全球第 15 家 AI 模型厂商？',
  '🔒 普通人和小公司怎么安全用 AI 不泄露隐私？',
];

export function answerTutorQuestionOffline(rawQuery: string, gs: GameState): TutorReply {
  const q = rawQuery.trim().toLowerCase();
  const botName = gs.botCustomName || '小像素 Bot';
  const preview = previewWeeklyEconomics(gs);

  // 0. Star Isle Devices, Appointments, Collaborators & HQ Exhibits (prioritized before generic 怎么玩)
  if (
    q.includes('手机') ||
    q.includes('电脑') ||
    q.includes('星屿') ||
    q.includes('约会') ||
    q.includes('赴约') ||
    q.includes('招聘') ||
    q.includes('协作者') ||
    q.includes('拍照')
  ) {
    const metCount = (gs.comms?.appointments ?? []).filter((a) => a.status === 'met').length;
    const teamCount = gs.comms?.team?.length ?? 0;
    const photoCount = gs.comms?.photos?.length ?? 0;
    return {
      text: `📱 【星屿通讯与小镇生活指南】\n• 按 Q 掏出星屿手机（聊天/生活圈/相机/来电反诈），按 F 打开星屿电脑（协作项目/AI 工作流/GPU 散热/视频会议）；\n• 接受日历邀约后，在约定时间前往对应街区即可看到好友实景赴约；\n• 当前星屿进度：已拍 ${photoCount} 张照片 · 线下赴约 ${metCount} 次 · 团队协作者 ${teamCount} 人。`,
      source: 'offline_engine',
    };
  }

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

  // 4. Local GPU (4090) / Ollama vs Cloud API Economics
  if (
    q.includes('4090') ||
    q.includes('买卡') ||
    q.includes('显卡') ||
    q.includes('api') ||
    q.includes('划算') ||
    q.includes('ollama') ||
    q.includes('本地')
  ) {
    return {
      text: `💰 买显卡本地部署 (Ollama) vs 调云端 API 怎么选？记住这条黄金分水岭：\n• **起步低并发阶段**：直接用云 API（如 DeepSeek / 豆包 / 通义）按量付费最省钱，零折旧压力。\n• **高频调用或强隐私场景**：现实中用 16GB Mac 或 RTX 4060/4090 + **Ollama** 就能离线跑 Qwen/DeepSeek 7B~32B（INT4 量化）；游戏里找老黄买卡并在 Lab 3 开 INT4 量化，边际成本暴降还能并网出租！`,
      actionLabel: '🔬 去 Lab 3 算显存与 Ollama 速查',
      targetLab: 'lab3',
      source: 'offline_engine',
    };
  }

  // 4b. Voice Cloning Anti-Scam & Fake Video Detection
  if (
    q.includes('声音') ||
    q.includes('语音') ||
    q.includes('克隆') ||
    q.includes('换脸') ||
    q.includes('假视频') ||
    q.includes('sora') ||
    q.includes('可灵') ||
    q.includes('诈骗')
  ) {
    return {
      text: `🛡️ 2025–2026 防 AI 克隆语音 & 假视频保命四铁律：\n1) **3 秒就能克隆熟人声纹**：陌生号码哭着借钱，立刻挂断用原通讯录回拨并核对**家庭私密暗语**！\n2) **AI 换脸视频核验**：让对方侧头并用手指在脸前快速挥动，观察五官边缘是否撕裂卡顿；\n3) **5 秒识破 AI 假新闻/名人带货**：死盯背景招牌汉字是否扭曲乱码、手指是否变 6 根！\n👉 打开底部「AI 普及中心」可亲手体验【语音反诈实验室】与【视频世界模型显微镜】！`,
      source: 'offline_engine',
    };
  }

  // 4c. Prompt X-Ray Clinic ("Why does AI give fluff?")
  if (q.includes('提示词') || q.includes('prompt') || q.includes('废话') || q.includes('提问')) {
    return {
      text: `🩺 告别“AI 假大空废话”的四步手术法：\n1) **给角色**：告诉它扮演谁、写给谁看；\n2) **喂素材**：贴出你的真实数据/经历，别让它空手胡编；\n3) **定格式**：明确分点结构与字数上限；\n4) **划红线**：明令禁止“赋能/抓手/绝绝子”并要求缺数据标出【待填空】！\n👉 打开「AI 普及中心 → 提示词急诊室 & 12 模板」，亲自拨动 4 枚手术开关看评分从 20 飙到 96！`,
      source: 'offline_engine',
    };
  }

  // 4d. Diffusion Image Gen & Embedding Vector Space
  if (q.includes('画图') || q.includes('画画') || q.includes('diffusion') || q.includes('扩散')) {
    return {
      text: `🎨 AI 画图不是偷素材拼贴！它用的是 **扩散模型 (Diffusion / DDPM)**：从一团纯雪花噪点出发，根据你的文字提示词反复“减去噪点”，50 步后雕刻出清晰画面；CFG 引导太高反而会过饱和烧焦！去「AI 普及中心 → AI 画图原理」可亲手拉动去噪步数看显影！`,
      source: 'offline_engine',
    };
  }

  if (q.includes('向量') || q.includes('embedding') || q.includes('余弦')) {
    return {
      text: `🌌 **词向量 (Embedding)** 就是 AI 给每个词分配的高维星空坐标：意思越近的词夹角余弦 cos(u,v) 越接近 1，甚至能做真数学加减法（如 国王 - 男人 + 女人 ≈ 女王），这也是 RAG 语义检索的数学引擎！去「AI 普及中心 → 词向量空间」可亲自连线体验！`,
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
      (q.includes('kv') && entry.id === 'vram_kvcache') ||
      (q.includes('moe') && entry.id === 'deepseek_moe') ||
      (q.includes('mcp') && entry.id === 'mcp_protocol')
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
  const resolvedKey = getSessionApiKey() || creds?.apiKey?.trim() || '';
  const isLocalOllama = Boolean(creds?.baseUrl?.includes('localhost:11434'));
  if (!resolvedKey && !isLocalOllama) {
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
        ...(resolvedKey ? { Authorization: `Bearer ${resolvedKey}` } : {}),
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
