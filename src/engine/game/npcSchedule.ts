import type { CompanyId, WorldSceneId } from './types';
import { getTimePeriod } from '@/engine/world/rpgSceneRenderer';

export interface CafeCrossoverScene {
  id: string;
  title: string;
  participants: [CompanyId, CompanyId];
  tablePos: { x: number; y: number };
  dialogueLines: Array<{ speakerId: CompanyId; text: string }>;
  insightTakeaway: string;
  rewardCredits: number;
}

export interface TownFestivalDef {
  id: string;
  weekMod: number; // Triggers on Weeks 3, 6, 9, 12 (and repeats in Endless!)
  title: string;
  subtitle: string;
  bannerColor: string;
  hostIds: CompanyId[];
  stageSpeech: string;
  rewardCashRmb: number;
  rewardCredits: number;
  rewardReputation: number;
}

export const CAFE_CROSSOVERS: CafeCrossoverScene[] = [
  {
    id: 'cafe-jensen-liang',
    title: '算力卖水人 × 极客效率派：杰文斯悖论夜谈',
    participants: ['nvidia', 'deepseek'],
    tablePos: { x: 205, y: 248 },
    dialogueLines: [
      {
        speakerId: 'nvidia',
        text: '梁总，你用 MoE 和 MLA 把推理成本砍掉八成，华尔街那帮人还以为我的显卡要卖不动了，哈哈！',
      },
      {
        speakerId: 'deepseek',
        text: '他们忘了一个百年经济学规律——杰文斯悖论。当百万 Token 跌破几块钱，原本用不起 AI 的千行百业都会冲进来，总算力需求反而暴涨。',
      },
      {
        speakerId: 'nvidia',
        text: '说得好！敬第一性原理一杯美式——算力越高效，整个 AI 文明的蛋糕就越大！',
      },
    ],
    insightTakeaway: '算法省算力 ≠ 芯片没需求：单价越便宜，总调用洪峰反而越猛（杰文斯悖论）。',
    rewardCredits: 120,
  },
  {
    id: 'cafe-sam-elon',
    title: '闭源旗舰 × 十万卡狂人：开源与超算之辩',
    participants: ['openai', 'xai'],
    tablePos: { x: 435, y: 252 },
    dialogueLines: [
      {
        speakerId: 'xai',
        text: '山姆，你当初公司名字里可是带着 Open 的！不过说真的，你们的慢思考推理确实逼得我们 122 天连夜把十万卡集群通了电。',
      },
      {
        speakerId: 'openai',
        text: '竞争让整个人类提前五年摸到了通用推理的门槛。不过等你们的液冷电站建完，别忘了普通人只关心谁的回答更靠谱、更不胡说八道。',
      },
    ],
    insightTakeaway: '巨头竞争的终局收益者永远是应用层开发者与普通用户——能力飞涨，价格狂跌。',
    rewardCredits: 120,
  },
  {
    id: 'cafe-yang-yan',
    title: '新生代双子星：长记忆与多模态的温度',
    participants: ['kimi', 'minimax'],
    tablePos: { x: 205, y: 248 },
    dialogueLines: [
      {
        speakerId: 'kimi',
        text: '做长上下文最动人的瞬间，是有考研学生留言说，熬夜啃不动三百页英文文献时，AI 像温柔的学长一样陪他逐段梳理完了。',
      },
      {
        speakerId: 'minimax',
        text: '同感！我们做声音和视频也是——当技术卸下高冷的公式面具，变成普通人随时能用上的温暖陪伴，才算真正普及了。',
      },
    ],
    insightTakeaway: '长上下文记忆 + 拟人视听交互，是 AI 从极客玩具走向大众日常的关键桥梁。',
    rewardCredits: 120,
  },
  {
    id: 'cafe-dario-zhipu',
    title: '安全宪章 × 政企落地：给 Agent 装上刹车片',
    participants: ['anthropic', 'zhipu'],
    tablePos: { x: 435, y: 252 },
    dialogueLines: [
      {
        speakerId: 'anthropic',
        text: '教授，现在大家都想让 Agent 自动查库、自动发邮件，但只要缺少 MCP 最小权限约束，一句提示词注入就能让它把价格改写成 1 元。',
      },
      {
        speakerId: 'zhipu',
        text: '没错。我们帮银行和制造企业部署时，第一条红线就是“数据不出内网 + 独立护栏校验 + 敏感操作人工复核”。',
      },
    ],
    insightTakeaway: '真实企业级 Agent = 标准 MCP 工具权限 + 独立安全护栏，二者缺一不可。',
    rewardCredits: 120,
  },
  {
    id: 'cafe-zhang-arthur',
    title: '极简产品哲学 × 欧洲端侧小钢炮',
    participants: ['doubao', 'mistral'],
    tablePos: { x: 320, y: 244 },
    dialogueLines: [
      {
        speakerId: 'mistral',
        text: '张，我很佩服你们把高并发推理延迟压到毫秒级，让亿万普通人零学习成本就能开口和 AI 聊天。',
      },
      {
        speakerId: 'doubao',
        text: '你们用小体积模型加 INT4 量化在本地守住隐私也很优雅——未来一定是“云端大模型 + 端侧小模型”无缝协同。',
      },
    ],
    insightTakeaway: '云端极致规模效应与本地端侧小钢炮并非零和博弈，而是互补的混合推理架构。',
    rewardCredits: 120,
  },
  {
    id: 'cafe-demis-zuck',
    title: '诺奖科学探索 × 全球开源底座：AI 的终极礼物',
    participants: ['deepmind', 'meta_hf'],
    tablePos: { x: 205, y: 248 },
    dialogueLines: [
      {
        speakerId: 'deepmind',
        text: '扎克，人们总以为 AI 只会写周报和聊天，但当我们用 AlphaFold 解开上亿个蛋白质三维结构时，人类攻克罕见病的进度一下快了几十年。',
      },
      {
        speakerId: 'meta_hf',
        text: '没错！所以我们把基座权重开源给全世界的大学和小实验室——只有当每个普通研究生也能在自家显卡上微调模型，科学奇迹才会遍地开花。',
      },
    ],
    insightTakeaway: 'AI 的终极价值不仅是商业效率，更是通过开源把科研与医疗突破的火种递给全人类。',
    rewardCredits: 120,
  },
  {
    id: 'cafe-qwen-stepfun',
    title: '全尺寸开源家族 × 多模态世界模型：看见与听懂世界',
    participants: ['qwen', 'stepfun'],
    tablePos: { x: 435, y: 252 },
    dialogueLines: [
      {
        speakerId: 'qwen',
        text: '姜博士，从能塞进手机的 1.5B 到企业集群的 72B，我们把每个尺寸都开源，就是为了让大家按需选车——买菜用小车，拉货才上重卡。',
      },
      {
        speakerId: 'stepfun',
        text: '太赞同了！下一步再把文字、音频频谱、图像和视频时空切片融进同一个多模态大脑，AI 就能真正看懂真实物理世界的规律与温度。',
      },
    ],
    insightTakeaway: '全尺寸开源模型按需选型 + 原生多模态统一理解，正让 AI 从屏幕文字走向真实物理世界。',
    rewardCredits: 120,
  },
];

export const TOWN_FESTIVALS: TownFestivalDef[] = [
  {
    id: 'fest-opensource',
    weekMod: 3,
    title: '🐋 全球开源黑客松之夜',
    subtitle: 'Week 3 喷泉广场盛典 · 开源先驱齐聚广场分享权重与代码！',
    bannerColor: '#38bdf8',
    hostIds: ['deepseek', 'qwen', 'meta_hf', 'mistral'],
    stageSpeech:
      '今晚广场属于每一位热爱开源的普通人！不需要上亿美金，只要懂架构、懂数据，每个人都能在自己的小桌子上点亮智能火花！',
    rewardCashRmb: 6500,
    rewardCredits: 400,
    rewardReputation: 8,
  },
  {
    id: 'fest-compute-expo',
    weekMod: 6,
    title: '⚡ 硅谷 × 东方全球算力博览会',
    subtitle: 'Week 6 喷泉广场盛典 · 皮衣老黄与马斯克同台揭秘十万卡液冷集群！',
    bannerColor: '#84cc16',
    hostIds: ['nvidia', 'xai', 'doubao', 'openai'],
    stageSpeech:
      '从单张 4090 到十万卡集群，算力正像百年前的电力一样，从实验室走向千家万户！收下这份博览会算力津贴吧！',
    rewardCashRmb: 11000,
    rewardCredits: 550,
    rewardReputation: 10,
  },
  {
    id: 'fest-safety-summit',
    weekMod: 9,
    title: '🛡️ 全球 AI 对齐与 MCP 安全峰会',
    subtitle: 'Week 9 喷泉广场盛典 · 探索零幻觉、防注入与温柔对齐之道！',
    bannerColor: '#fb923c',
    hostIds: ['anthropic', 'deepmind', 'zhipu', 'stepfun'],
    stageSpeech:
      '只有当普通人的父母、医生和老师都能毫无顾忌地信任 AI，技术革命才算真正成功！感谢你一直坚持做靠谱、有温度的 AI！',
    rewardCashRmb: 15000,
    rewardCredits: 650,
    rewardReputation: 12,
  },
  {
    id: 'fest-annual-gala',
    weekMod: 12,
    title: '🏆 智算纪元年度群星盛典',
    subtitle: 'Week 12 喷泉广场终章庆典 · 全球 14 位掌门人齐聚为你的工作室喝彩！',
    bannerColor: '#fbbf24',
    hostIds: ['nvidia', 'openai', 'deepseek', 'anthropic', 'kimi', 'minimax'],
    stageSpeech:
      '从城中村那个下着雨的小房间一路走到今天，你不仅学会了 AI，更把 AI 的门槛亲手拆给普通人看——今晚，敬每一位不甘平庸的追梦人！',
    rewardCashRmb: 25000,
    rewardCredits: 900,
    rewardReputation: 15,
  },
];

export function getActiveTownFestival(week: number): TownFestivalDef | null {
  const mod = ((week - 1) % 12) + 1;
  return TOWN_FESTIVALS.find((f) => f.weekMod === mod) ?? null;
}

export function getActiveCafeCrossovers(week: number, timeOfDayMinutes: number): CafeCrossoverScene[] {
  const period = getTimePeriod(timeOfDayMinutes);
  // Starlight Cafe hosts 1 duo in morning/day, and 2 lively crossover duos at sunset/night!
  const idx1 = (week - 1) % CAFE_CROSSOVERS.length;
  const idx2 = (week + 1) % CAFE_CROSSOVERS.length;
  if (period === 'sunset' || period === 'night') {
    const first = { ...CAFE_CROSSOVERS[idx1], tablePos: { x: 204, y: 248 } };
    const second = { ...CAFE_CROSSOVERS[idx2], tablePos: { x: 436, y: 248 } };
    return idx1 === idx2 ? [first] : [first, second];
  }
  return [{ ...CAFE_CROSSOVERS[idx1], tablePos: { x: 320, y: 244 } }];
}

export function getPlazaVisitors(week: number, timeOfDayMinutes: number): CompanyId[] {
  const fest = getActiveTownFestival(week);
  if (fest) return fest.hostIds;
  const period = getTimePeriod(timeOfDayMinutes);
  if (period === 'morning') return ['kimi', 'doubao'];
  if (period === 'day') return ['openai', 'deepseek', 'qwen'];
  if (period === 'sunset') return ['nvidia', 'anthropic', 'minimax'];
  return ['xai', 'mistral', 'stepfun'];
}

export function getSceneDisplayTitle(scene: WorldSceneId): string {
  if (scene === 'home') return '温馨小窝基地';
  if (scene === 'town_hub') return '星屿智算中心镇（2D 开放街区）';
  if (scene === 'street_west') return '西区 · 硅谷算力花园大道';
  if (scene === 'street_east') return '东区 · 江南智算文创长街';
  if (scene === 'street_frontier') return '先锋区 · 塞纳星港超算大道';
  if (scene === 'starlight_cafe') return '☕ 星光 AI 咖啡馆（全员夜谈沙龙）';
  if (scene === 'festival_plaza') return '⛲ 中央智算喷泉广场';
  return scene;
}
