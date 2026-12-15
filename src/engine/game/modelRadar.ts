import type { CompanyId } from './types';

export type RealWorldUseCaseId =
  | 'everyday_family'
  | 'long_docs'
  | 'coding_math'
  | 'private_local'
  | 'multimedia_voice'
  | 'agent_work';

export interface RealWorldUseCaseSpec {
  id: RealWorldUseCaseId;
  emoji: string;
  label: string;
  desc: string;
  weights: {
    reasoning: number;
    longContext: number;
    coding: number;
    multimodal: number;
    valueForMoney: number;
    openBonus: number;
  };
}

export interface GiantModelProfile {
  companyId: CompanyId;
  flagshipExample: string;
  openWeight: boolean;
  scores: {
    reasoning: number; // 1..100
    longContext: number;
    coding: number;
    multimodal: number;
    valueForMoney: number;
  };
  bestForPlainCn: string;
  watchOutPlainCn: string;
}

export const REAL_WORLD_USE_CASES: RealWorldUseCaseSpec[] = [
  {
    id: 'everyday_family',
    emoji: '👨‍👩‍👧',
    label: '日常问答 & 给爸妈科普',
    desc: '零门槛开口即用、响应快、性价比高且中文接地气。',
    weights: { reasoning: 0.2, longContext: 0.15, coding: 0.05, multimodal: 0.25, valueForMoney: 0.35, openBonus: 0 },
  },
  {
    id: 'long_docs',
    emoji: '📚',
    label: '读 300 页论文 / 审合同',
    desc: '需要超大上下文记忆窗，绝不漏读中间关键条款。',
    weights: { reasoning: 0.25, longContext: 0.5, coding: 0.05, multimodal: 0.1, valueForMoney: 0.1, openBonus: 0 },
  },
  {
    id: 'coding_math',
    emoji: '💻',
    label: '写代码 / 数学慢思考推理',
    desc: '强调严密逻辑推理、代码重构与极低低级错误率。',
    weights: { reasoning: 0.4, longContext: 0.1, coding: 0.4, multimodal: 0.0, valueForMoney: 0.1, openBonus: 0 },
  },
  {
    id: 'private_local',
    emoji: '🔒',
    label: '开源免费 & 本地隐私部署',
    desc: '数据不出公司/自家电脑，支持 INT4 量化在自有显卡运行。',
    weights: { reasoning: 0.2, longContext: 0.1, coding: 0.2, multimodal: 0.05, valueForMoney: 0.2, openBonus: 25 },
  },
  {
    id: 'multimedia_voice',
    emoji: '🎬',
    label: '视频 / 语音陪伴 / 多模态创作',
    desc: '擅长原生音视频生成、识图识屏与自然情感对话。',
    weights: { reasoning: 0.1, longContext: 0.1, coding: 0.0, multimodal: 0.65, valueForMoney: 0.15, openBonus: 0 },
  },
  {
    id: 'agent_work',
    emoji: '🤖',
    label: '自动办公 Agent & MCP 工具',
    desc: '强指令遵循、稳定调工具且抗提示词注入安全度高。',
    weights: { reasoning: 0.35, longContext: 0.2, coding: 0.3, multimodal: 0.05, valueForMoney: 0.1, openBonus: 0 },
  },
];

export const GIANT_MODEL_PROFILES: Record<CompanyId, GiantModelProfile> = {
  nvidia: {
    companyId: 'nvidia',
    flagshipExample: 'CUDA + TensorRT-LLM + Nemotron',
    openWeight: true,
    scores: { reasoning: 76, longContext: 78, coding: 80, multimodal: 74, valueForMoney: 82 },
    bestForPlainCn: '底层算力基座与推理加速：所有大模型训练和私有部署的“发电厂”。',
    watchOutPlainCn: '直接面向普通消费者的聊天产品较少，主要是买显卡或云算力时选它。',
  },
  openai: {
    companyId: 'openai',
    flagshipExample: 'GPT / o-Series 推理旗舰',
    openWeight: false,
    scores: { reasoning: 96, longContext: 88, coding: 94, multimodal: 93, valueForMoney: 74 },
    bestForPlainCn: '综合全能天花板：复杂推理、创意写作、语音视频交互与生态插件最齐全。',
    watchOutPlainCn: '旗舰版 API 与订阅费较高，常规简单任务全走旗舰容易烧预算。',
  },
  anthropic: {
    companyId: 'anthropic',
    flagshipExample: 'Claude 旗舰 + MCP 生态',
    openWeight: false,
    scores: { reasoning: 95, longContext: 92, coding: 98, multimodal: 84, valueForMoney: 72 },
    bestForPlainCn: '写代码、审长文与构建安全可靠 MCP Agent 的顶级之选，文风自然少 AI 腔。',
    watchOutPlainCn: '单价偏贵且对合规与安全边界审查严格。',
  },
  deepmind: {
    companyId: 'deepmind',
    flagshipExample: 'Gemini Pro / Flash 原生多模态',
    openWeight: false,
    scores: { reasoning: 94, longContext: 99, coding: 92, multimodal: 97, valueForMoney: 88 },
    bestForPlainCn: '超长百万级上下文 + 原生看视频/听音频/读整本 PDF 的神级选手。',
    watchOutPlainCn: '需要熟悉系统提示词约束，避免输出过于发散。',
  },
  meta_hf: {
    companyId: 'meta_hf',
    flagshipExample: 'Llama 开源权重全家桶',
    openWeight: true,
    scores: { reasoning: 84, longContext: 85, coding: 84, multimodal: 80, valueForMoney: 95 },
    bestForPlainCn: '全球开源基石：社区微调工具链最全，英文与国际化私有化部署极省心。',
    watchOutPlainCn: '纯中文语境的细腻度略逊于头部国产开源模型。',
  },
  deepseek: {
    companyId: 'deepseek',
    flagshipExample: 'DeepSeek-V3 / R1 (MoE + GRPO)',
    openWeight: true,
    scores: { reasoning: 95, longContext: 86, coding: 94, multimodal: 68, valueForMoney: 99 },
    bestForPlainCn: '极致性价比与开源慢思考之王！数学、代码、深度分析与中文推理表现惊艳。',
    watchOutPlainCn: '原生图像/视频生成能力偏弱，适合搭配多模态模型互补使用。',
  },
  qwen: {
    companyId: 'qwen',
    flagshipExample: 'Qwen 开源全尺寸 (0.5B~72B+)',
    openWeight: true,
    scores: { reasoning: 89, longContext: 88, coding: 91, multimodal: 88, valueForMoney: 96 },
    bestForPlainCn: '国产开源全家桶标杆：从笔记本能跑的小尺寸到企业旗舰全覆盖，中文与代码俱佳。',
    watchOutPlainCn: '子型号众多（Coder/VL/Max），选型前先看清自己要文字、代码还是识图。',
  },
  kimi: {
    companyId: 'kimi',
    flagshipExample: 'Kimi 超长上下文与联网研报',
    openWeight: true,
    scores: { reasoning: 88, longContext: 97, coding: 85, multimodal: 80, valueForMoney: 91 },
    bestForPlainCn: '啃几百页财报、学术论文、合同审阅与联网整合资料的超级学习助手。',
    watchOutPlainCn: '极长文档提问时记得指明关注章节，回答会更精准。',
  },
  zhipu: {
    companyId: 'zhipu',
    flagshipExample: 'GLM 全栈政企与代码 Agent',
    openWeight: true,
    scores: { reasoning: 86, longContext: 88, coding: 89, multimodal: 85, valueForMoney: 90 },
    bestForPlainCn: '国产产学研代表，政企私有化合规部署、工具调用与自动化办公落地稳健。',
    watchOutPlainCn: '复杂创意写作建议多给风格参考样例。',
  },
  doubao: {
    companyId: 'doubao',
    flagshipExample: '豆包高并发极速国民助手',
    openWeight: false,
    scores: { reasoning: 85, longContext: 84, coding: 83, multimodal: 92, valueForMoney: 97 },
    bestForPlainCn: '响应飞快、语音对话自然、API 价格极低——非常适合推荐给父母日常问答与语音陪聊！',
    watchOutPlainCn: '超硬核长链路算法推理建议切换深度思考模式或专业代码模型。',
  },
  xai: {
    companyId: 'xai',
    flagshipExample: 'Grok 实时热点与超算推理',
    openWeight: true,
    scores: { reasoning: 91, longContext: 86, coding: 88, multimodal: 84, valueForMoney: 80 },
    bestForPlainCn: '实时追踪全球前沿资讯与科技动态、风格直率犀利且算力演进极快。',
    watchOutPlainCn: '语气偏幽默直接，正式公文场景需在提示词里收紧风格。',
  },
  mistral: {
    companyId: 'mistral',
    flagshipExample: 'Mistral / Mixtral 端侧小钢炮',
    openWeight: true,
    scores: { reasoning: 83, longContext: 82, coding: 86, multimodal: 76, valueForMoney: 94 },
    bestForPlainCn: '轻量高效与欧洲合规典范：小显存笔记本本地跑代码补全和隐私总结极流畅。',
    watchOutPlainCn: '中文长篇诗词或本土俗语不如国产模型地道。',
  },
  minimax: {
    companyId: 'minimax',
    flagshipExample: 'MiniMax 语音 + 海螺视频多模态',
    openWeight: true,
    scores: { reasoning: 84, longContext: 90, coding: 84, multimodal: 96, valueForMoney: 91 },
    bestForPlainCn: '视听多模态王者！高拟真情感语音合成、有声内容与 AI 视频创作极出彩。',
    watchOutPlainCn: '纯金融审计等严谨数值计算建议配合计算器工具使用。',
  },
  stepfun: {
    companyId: 'stepfun',
    flagshipExample: 'Step 阶跃多模态统一模型',
    openWeight: true,
    scores: { reasoning: 86, longContext: 86, coding: 84, multimodal: 94, valueForMoney: 90 },
    bestForPlainCn: '看图识字、复杂视觉理解、语音交互与多模态推理均衡发展的国产先锋。',
    watchOutPlainCn: '在纯命令行长代码仓库重构场景可搭配专项编程模型。',
  },
};

export function rankModelsForUseCase(useCaseId: RealWorldUseCaseId): Array<{
  companyId: CompanyId;
  matchScore: number;
  profile: GiantModelProfile;
}> {
  const spec = REAL_WORLD_USE_CASES.find((u) => u.id === useCaseId) ?? REAL_WORLD_USE_CASES[0];
  const w = spec.weights;
  const rows = (Object.keys(GIANT_MODEL_PROFILES) as CompanyId[]).map((cid) => {
    const profile = GIANT_MODEL_PROFILES[cid];
    const s = profile.scores;
    const raw =
      s.reasoning * w.reasoning +
      s.longContext * w.longContext +
      s.coding * w.coding +
      s.multimodal * w.multimodal +
      s.valueForMoney * w.valueForMoney +
      (profile.openWeight ? w.openBonus : 0);
    return {
      companyId: cid,
      matchScore: Math.min(99, Math.round(raw)),
      profile,
    };
  });
  return rows.sort((a, b) => b.matchScore - a.matchScore);
}

export interface VendorAxisComparison {
  axisKey: keyof GiantModelProfile['scores'];
  label: string;
  scoreA: number;
  scoreB: number;
  winner: 'A' | 'B' | 'tie';
}

export interface HeadToHeadComparison {
  a: GiantModelProfile;
  b: GiantModelProfile;
  axes: VendorAxisComparison[];
  verdict: string;
}

export function compareTwoAiVendors(idA: CompanyId, idB: CompanyId): HeadToHeadComparison {
  const a = GIANT_MODEL_PROFILES[idA];
  const b = GIANT_MODEL_PROFILES[idB];
  const axisDefs: Array<{ key: keyof GiantModelProfile['scores']; label: string }> = [
    { key: 'reasoning', label: '🧠 推理深度' },
    { key: 'coding', label: '💻 代码与工具' },
    { key: 'longContext', label: '📑 长文档记忆' },
    { key: 'multimodal', label: '🎨 音视频多模态' },
    { key: 'valueForMoney', label: '💰 性价比/省钱' },
  ];

  const axes: VendorAxisComparison[] = axisDefs.map(({ key, label }) => {
    const scoreA = a.scores[key];
    const scoreB = b.scores[key];
    return {
      axisKey: key,
      label,
      scoreA,
      scoreB,
      winner: scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'tie',
    };
  });

  const winsA = axes.filter((x) => x.winner === 'A').map((x) => x.label);
  const winsB = axes.filter((x) => x.winner === 'B').map((x) => x.label);

  const verdict =
    idA === idB
      ? `你在拿同一家厂商自己跟自己比啦！换另一个对手看看吧。`
      : `若侧重 ${winsA.length > 0 ? winsA.slice(0, 2).join('、') : '均衡体验'}，选【${a.flagshipExample}】；若侧重 ${winsB.length > 0 ? winsB.slice(0, 2).join('、') : '生态互补'}，选【${b.flagshipExample}】！${a.openWeight && !b.openWeight ? '此外前者支持开源本地私有化部署。' : !a.openWeight && b.openWeight ? '此外后者支持开源本地私有化部署。' : ''}`;

  return { a, b, axes, verdict };
}
