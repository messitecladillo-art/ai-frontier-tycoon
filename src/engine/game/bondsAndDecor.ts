import type { CompanyId, GameState } from './types';

export interface FounderHeart5Bond {
  companyId: CompanyId;
  title: string;
  perkLabel: string;
  memoryTitle: string;
  memoryQuote: string;
  effect: {
    apiDiscountPct?: number;
    gpuPowerDiscountPct?: number;
    hallucinationReducePct?: number;
    weeklyCreditsBonus?: number;
    weeklyCashBonus?: number;
    reputationGainBonus?: number;
  };
}

export const HEART5_BONDS: Record<CompanyId, FounderHeart5Bond> = {
  nvidia: {
    companyId: 'nvidia',
    title: '皮衣战友 · 并行算力祝福',
    perkLabel: '本地显卡电费 -12% · 每周 +50⚡',
    memoryTitle: 'Denny’s 餐厅餐巾纸上的芯片梦',
    memoryQuote:
      '“当年我们差 30 天就发不出工资了，但我依然相信每一束光都可以并行计算。今天看到你把算力带给普通人，我觉得那件黑皮衣穿得太值了。”',
    effect: { gpuPowerDiscountPct: 12, weeklyCreditsBonus: 50 },
  },
  openai: {
    companyId: 'openai',
    title: '星门同行者 · 通用推理祝福',
    perkLabel: '每周合同营收额外 +¥800 · 声誉加成',
    memoryTitle: '通宵上线 ChatGPT 的那个清晨',
    memoryQuote:
      '“最初上线时我们以为只有几万个极客会试玩，没想到全世界的学生、医生和厨师涌了进来——技术最动人的时刻，就是它不再只属于实验室。”',
    effect: { weeklyCashBonus: 800, reputationGainBonus: 1 },
  },
  anthropic: {
    companyId: 'anthropic',
    title: '安全宪章守夜人',
    perkLabel: '全业务幻觉率永久 -2.5%',
    memoryTitle: '给超级智能写下第一条温柔底线',
    memoryQuote:
      '“快很容易，难的是在全行业狂飙时停下来问一句：如果普通人的家人完全信任了这个回答，它真的经得起考验吗？感谢你一直和我们站在一边。”',
    effect: { hallucinationReducePct: 2.5 },
  },
  deepmind: {
    companyId: 'deepmind',
    title: '科学探索同盟',
    perkLabel: '每周 +80⚡ · 幻觉率 -1.0%',
    memoryTitle: 'AlphaGo 第 37 手之后的深夜',
    memoryQuote:
      '“落子那一刻棋室鸦雀无声——后来我们用同样的好奇心解开了蛋白质折叠。希望你的模型也能帮更多人打开未知世界的大门。”',
    effect: { weeklyCreditsBonus: 80, hallucinationReducePct: 1.0 },
  },
  meta_hf: {
    companyId: 'meta_hf',
    title: '开源火炬传递者',
    perkLabel: '云 API 成本 -6% · 每周 +¥500 社区赞助',
    memoryTitle: '按下开源权重发布键的那一秒',
    memoryQuote:
      '“把最顶尖的权重开放给全球每一个大学生和小工作室，历史一定会证明：开放生态的创造力永远胜过封闭高墙！”',
    effect: { apiDiscountPct: 6, weeklyCashBonus: 500 },
  },
  deepseek: {
    companyId: 'deepseek',
    title: '第一性原理极客盟友',
    perkLabel: '全网云 API 成本永久 -10%',
    memoryTitle: '杭州雨夜机房里的 MoE 灵感',
    memoryQuote:
      '“我们从没觉得算力少就不能做世界级创新——把每一行 CUDA 算子、每一份 KV-Cache 压榨到极致，就是工程师最浪漫的反击。”',
    effect: { apiDiscountPct: 10 },
  },
  qwen: {
    companyId: 'qwen',
    title: '千问开源生态伙伴',
    perkLabel: '本地显卡电费 -8% · 每周 +60⚡',
    memoryTitle: '从 0.5B 到 72B 全尺寸普惠的初心',
    memoryQuote:
      '“大企业有集群，普通学生只有一台笔记本——所以我们坚持做全尺寸开源全家桶，让每个人的桌面都能跑起顺手的中文大模型。”',
    effect: { gpuPowerDiscountPct: 8, weeklyCreditsBonus: 60 },
  },
  kimi: {
    companyId: 'kimi',
    title: '长夜记忆共鸣者',
    perkLabel: '每周 +¥600 · 幻觉率 -1.2%',
    memoryTitle: '摇滚吉他弦与 200 万字上下文',
    memoryQuote:
      '“写歌和做大模型一样，都在对抗遗忘。希望我们的长记忆能帮每一个熬夜啃论文、写方案的普通人少掉一点头发。”',
    effect: { weeklyCashBonus: 600, hallucinationReducePct: 1.2 },
  },
  zhipu: {
    companyId: 'zhipu',
    title: '产学研信赖顾问',
    perkLabel: '每周政企红利 +¥750 · 声誉加成',
    memoryTitle: '清华园老实验楼亮到天明的灯',
    memoryQuote:
      '“从实验室论文到医院和工厂里的稳健系统，靠的不是浮躁口号，而是一代代工程师啃下来的扎实底座。”',
    effect: { weeklyCashBonus: 750, reputationGainBonus: 1 },
  },
  doubao: {
    companyId: 'doubao',
    title: '极简国民产品共创者',
    perkLabel: '云 API 成本 -7% · 每周 +¥500',
    memoryTitle: '把百万用户的等待延迟压进眨眼之间',
    memoryQuote:
      '“普通人不需要知道什么是 Transformer——只要开口说话就能立刻得到靠谱帮助，技术就算真正长进了生活里。”',
    effect: { apiDiscountPct: 7, weeklyCashBonus: 500 },
  },
  xai: {
    companyId: 'xai',
    title: '十万卡超算极速搭档',
    perkLabel: '本地显卡电费 -10% · 每周 +70⚡',
    memoryTitle: '122 天点亮孟菲斯超算机房的狂欢',
    memoryQuote:
      '“别人都说绝不可能在四个月内建好液冷超算，但第一性原理只问物理定律允许不允许。保持这份无畏，继续向前冲！”',
    effect: { gpuPowerDiscountPct: 10, weeklyCreditsBonus: 70 },
  },
  mistral: {
    companyId: 'mistral',
    title: '塞纳河畔精巧工程盟友',
    perkLabel: '云 API 成本 -6% · 每周 +55⚡',
    memoryTitle: '巴黎咖啡馆餐桌上的轻量化草图',
    memoryQuote:
      '“优雅从来不等于臃肿。把强悍推理装进轻巧的端侧模型里，让每一台普通电脑都拥有隐私与主权。”',
    effect: { apiDiscountPct: 6, weeklyCreditsBonus: 55 },
  },
  minimax: {
    companyId: 'minimax',
    title: '视听共情艺术伙伴',
    perkLabel: '每周创意溢价 +¥700 · 声誉加成',
    memoryTitle: '当 AI 第一次用温暖的声音安慰深夜的旅人',
    memoryQuote:
      '“世界不只由冷冰冰的表格构成，还有声音、画面和故事。愿你的产品既有硬核实力，又有打动人心的温度。”',
    effect: { weeklyCashBonus: 700, reputationGainBonus: 1 },
  },
  stepfun: {
    companyId: 'stepfun',
    title: '多模态星辰探索伙伴',
    perkLabel: '每周 +75⚡ · 幻觉率 -1.0%',
    memoryTitle: '把文字、视觉与推理织进同一张神经网络',
    memoryQuote:
      '“人类认识世界从来是眼耳脑并用的。当多模态真正融会贯通，普通人只要拍张照就能请 AI 解决身边难题！”',
    effect: { weeklyCreditsBonus: 75, hallucinationReducePct: 1.0 },
  },
};

export interface StudioDecorItem {
  id:
    | 'orange_cat_turing'
    | 'espresso_machine'
    | 'fairy_vinyl_corner'
    | 'hydro_greenhouse'
    | 'dual_ticker_wall'
    | 'matcha_tea_table';
  name: string;
  emoji: string;
  priceRmb: number;
  effectText: string;
  description: string;
}

export const STUDIO_DECOR_CATALOG: StudioDecorItem[] = [
  {
    id: 'orange_cat_turing',
    name: '像素橘猫「图灵」',
    emoji: '🐱',
    priceRmb: 1800,
    effectText: '实体入住地毯打呼噜 · 每日撸猫 +15精力 & +20⚡',
    description: '收养一只爱趴在显卡暖风口打盹的胖橘猫，基地瞬间充满星露谷烟火气！',
  },
  {
    id: 'fairy_vinyl_corner',
    name: '暖光串灯与黑胶唱机',
    emoji: '💡',
    priceRmb: 1600,
    effectText: '基地墙面点亮暖光灯串 · 每周声誉 +2 & 客户好感 +¥400',
    description: '《去月球》氛围拉满，深夜写代码听黑胶也不再孤单。',
  },
  {
    id: 'hydro_greenhouse',
    name: '窗台水培绿植架',
    emoji: '🪴',
    priceRmb: 2200,
    effectText: '每日浇花升级为 +25 精力 & 额外产出 +30⚡',
    description: '把窗台小龟背竹升级成迷你生态绿植架，满室清新。',
  },
  {
    id: 'espresso_machine',
    name: '复古意式浓缩咖啡机',
    emoji: '☕',
    priceRmb: 2400,
    effectText: '每周清晨自动附赠 +45⚡ 灵感算力积分',
    description: '不出门也能在工作室现磨拿铁，桌角升起像素热气！',
  },
  {
    id: 'matcha_tea_table',
    name: '江南青瓷手冲茶席',
    emoji: '🍵',
    priceRmb: 2800,
    effectText: '沉心静气 · 全业务幻觉率永久额外 -1.5%',
    description: '一盏清茶配代码复盘，大幅减少上线前的低级失误。',
  },
  {
    id: 'dual_ticker_wall',
    name: '霓虹双联算力行情灯带',
    emoji: '📟',
    priceRmb: 3200,
    effectText: '量化套利加乘 · 每周额外收益 +¥900',
    description: '24 小时实时追踪全球 GPU 与 Token 价差，捕捉微秒套利红利。',
  },
];

export interface BotEvolutionDef {
  tier: 1 | 2 | 3;
  name: string;
  upgradeCostRmb: number;
  dailyPetCredits: number;
  weeklyAutoIncomeRmb: number;
  auraDesc: string;
}

export const BOT_EVOLUTION_TIERS: Record<1 | 2 | 3, BotEvolutionDef> = {
  1: {
    tier: 1,
    name: 'V1 · 初心像素核',
    upgradeCostRmb: 0,
    dailyPetCredits: 15,
    weeklyAutoIncomeRmb: 0,
    auraDesc: '从旧笔记本里跳出的陪伴小精灵，每日抚摸 +15⚡。',
  },
  2: {
    tier: 2,
    name: 'V2 · 银翼智算核',
    upgradeCostRmb: 4500,
    dailyPetCredits: 45,
    weeklyAutoIncomeRmb: 600,
    auraDesc: '脚下点亮冰蓝全息星环！每日抚摸 +45⚡，且每周自动跑脚本创收 +¥600！',
  },
  3: {
    tier: 3,
    name: 'V3 · 星辰奇点核',
    upgradeCostRmb: 12000,
    dailyPetCredits: 95,
    weeklyAutoIncomeRmb: 1800,
    auraDesc: '环绕金色星辰轨道粒子！每日抚摸 +95⚡，且每周自动维护开源插件创收 +¥1,800！',
  },
};

export interface AggregatedLifeBonuses {
  activeBondIds: CompanyId[];
  apiDiscountPct: number;
  gpuPowerDiscountPct: number;
  hallucinationReducePct: number;
  weeklyCreditsBonus: number;
  weeklyCashBonusRmb: number;
  weeklyReputationBonus: number;
}

export function computeLifeAndBondBonuses(gs: GameState): AggregatedLifeBonuses {
  let apiDiscountPct = 0;
  let gpuPowerDiscountPct = 0;
  let hallucinationReducePct = 0;
  let weeklyCreditsBonus = 0;
  let weeklyCashBonusRmb = 0;
  let weeklyReputationBonus = 0;
  const activeBondIds: CompanyId[] = [];

  for (const [cid, hearts] of Object.entries(gs.friendship) as Array<[CompanyId, number]>) {
    if ((hearts ?? 0) >= 5 && HEART5_BONDS[cid]) {
      activeBondIds.push(cid);
      const eff = HEART5_BONDS[cid].effect;
      apiDiscountPct += eff.apiDiscountPct ?? 0;
      gpuPowerDiscountPct += eff.gpuPowerDiscountPct ?? 0;
      hallucinationReducePct += eff.hallucinationReducePct ?? 0;
      weeklyCreditsBonus += eff.weeklyCreditsBonus ?? 0;
      weeklyCashBonusRmb += eff.weeklyCashBonus ?? 0;
      weeklyReputationBonus += eff.reputationGainBonus ?? 0;
    }
  }

  const decors = gs.ownedDecorIds ?? [];
  if (decors.includes('espresso_machine')) weeklyCreditsBonus += 45;
  if (decors.includes('fairy_vinyl_corner')) {
    weeklyReputationBonus += 2;
    weeklyCashBonusRmb += 400;
  }
  if (decors.includes('dual_ticker_wall')) weeklyCashBonusRmb += 900;
  if (decors.includes('matcha_tea_table')) hallucinationReducePct += 1.5;

  const botTier = gs.botEvolutionTier ?? 1;
  weeklyCashBonusRmb += BOT_EVOLUTION_TIERS[botTier].weeklyAutoIncomeRmb;

  return {
    activeBondIds,
    apiDiscountPct: Math.min(35, apiDiscountPct),
    gpuPowerDiscountPct: Math.min(35, gpuPowerDiscountPct),
    hallucinationReducePct: Number(Math.min(8, hallucinationReducePct).toFixed(2)),
    weeklyCreditsBonus,
    weeklyCashBonusRmb,
    weeklyReputationBonus,
  };
}
