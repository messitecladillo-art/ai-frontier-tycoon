import type { GameState } from './types';
import { hasUsedPeerChallenge } from './snapshotShare';

export type AchievementCategory = '探索漫游' | '资本算力' | 'CS336 原理' | '小镇温情';

export interface AchievementDef {
  id: string;
  title: string;
  emoji: string;
  category: AchievementCategory;
  description: string;
  rewardCredits: number;
  check: (gs: GameState) => boolean;
}

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  {
    id: 'ach-first-task',
    title: '破冰者',
    emoji: '🚀',
    category: '探索漫游',
    description: '完成首位全球 AI 巨头的应用实战委托。',
    rewardCredits: 50,
    check: (gs) => gs.completedAppTaskIds.length >= 1,
  },
  {
    id: 'ach-all-14-tasks',
    title: '全球智算满贯',
    emoji: '🌍',
    category: '探索漫游',
    description: '通关西区、东区、先锋区全部 14 家大厂实战委托。',
    rewardCredits: 200,
    check: (gs) => gs.completedAppTaskIds.length >= 14,
  },
  {
    id: 'ach-bulletin-pro',
    title: '提示词匠人',
    emoji: '📋',
    category: '探索漫游',
    description: '在智算小镇公告栏交付至少 2 次生活实战提示词悬赏。',
    rewardCredits: 60,
    check: (gs) => (gs.completedBulletinIds ?? []).length >= 2,
  },
  {
    id: 'ach-quiz-master',
    title: 'AI 反诈达人',
    emoji: '🧠',
    category: '探索漫游',
    description: '在 AI 认知防坑闯关中答对至少 8 道实景题。',
    rewardCredits: 80,
    check: (gs) => (gs.answeredQuizIds ?? []).length >= 8,
  },
  {
    id: 'ach-codex-scholar',
    title: 'AI 全民百科通',
    emoji: '📘',
    category: '探索漫游',
    description: '在 30 词条 AI 百科中累计点亮至少 15 个核心概念。',
    rewardCredits: 80,
    check: (gs) => gs.unlockedCodexIds.length >= 15,
  },
  {
    id: 'ach-multi-modal-guard',
    title: '全民防诈火眼金睛',
    emoji: '👁️',
    category: '探索漫游',
    description: '探索声纹克隆与假视频鉴伪实验室（或答对 ≥ 15 道防坑题），练就 AI 时代防骗绝技！',
    rewardCredits: 100,
    check: (gs) =>
      (gs.unlockedCodexIds.includes('voice_cloning') &&
        gs.unlockedCodexIds.includes('dit_world_model')) ||
      (gs.answeredQuizIds ?? []).length >= 15,
  },
  {
    id: 'ach-phone-antiscam',
    title: '电话反诈先锋',
    emoji: '📞',
    category: '探索漫游',
    description: '在星屿手机实战来电中，冷静识破 3 秒 AI 声音克隆诈骗！',
    rewardCredits: 120,
    check: (gs) => (gs.comms?.flags ?? []).includes('antiscam-win'),
  },
  {
    id: 'ach-hq-curator',
    title: 'AI 博物策展人',
    emoji: '🏛️',
    category: '探索漫游',
    description: '探访并打卡至少 7 座不同全球 AI 巨头总部的专属馆藏展品。',
    rewardCredits: 100,
    check: (gs) => (gs.inspectedExhibitIds ?? []).length >= 7,
  },
  {
    id: 'ach-first-gpu',
    title: '午夜绿灯',
    emoji: '🟢',
    category: '资本算力',
    description: '从皮衣老黄手里抱回属于自己的人生第一张显卡。',
    rewardCredits: 60,
    check: (gs) => gs.stack.ownedGpuIds.length >= 1,
  },
  {
    id: 'ach-h100-owner',
    title: '硅基算力霸主',
    emoji: '⚡',
    category: '资本算力',
    description: '拥有至少 2 套自有显卡或顶级 H100 集群。',
    rewardCredits: 120,
    check: (gs) =>
      gs.stack.ownedGpuIds.length >= 2 ||
      gs.stack.ownedGpuIds.some((id) => id.includes('h100') || id.includes('a100')),
  },
  {
    id: 'ach-vc-funded',
    title: '独角兽起航',
    emoji: '🦄',
    category: '资本算力',
    description: '在全球智算交易所成功完成首轮 VC 机构融资。',
    rewardCredits: 100,
    check: (gs) => gs.market.capital.completedRounds.length >= 1,
  },
  {
    id: 'ach-15th-giant',
    title: '第十五座星辰',
    emoji: '🌟',
    category: '资本算力',
    description: '正式发布你自己的旗舰大模型，跻身全球 Chatbot Arena 榜单！',
    rewardCredits: 250,
    check: (gs) => gs.market.ownModel.launched,
  },
  {
    id: 'ach-millionaire',
    title: '百万现金流帝国',
    emoji: '💰',
    category: '资本算力',
    description: '公司账面现金突破 ¥1,000,000！',
    rewardCredits: 200,
    check: (gs) => gs.cashRmb >= 1_000_000,
  },
  {
    id: 'ach-market-tycoon',
    title: '华尔街智算大鳄',
    emoji: '📈',
    category: '资本算力',
    description: '在虚拟智算交易所累计落袋交易利润 ≥ ¥50,000 或同时持有 ≥ 3 家 AI 巨头股权！',
    rewardCredits: 120,
    check: (gs) =>
      gs.market.realizedTradingProfitRmb >= 50_000 ||
      Object.values(gs.market.portfolio).filter((p) => (p?.shares ?? 0) > 0).length >= 3,
  },
  {
    id: 'ach-star-isle-team',
    title: '星屿梦之队',
    emoji: '🤝',
    category: '资本算力',
    description: '在星屿通讯招募至少 2 位小镇协作者并成功交付 1 个协作项目。',
    rewardCredits: 100,
    check: (gs) =>
      (gs.comms?.team?.length ?? 0) >= 2 &&
      (gs.comms?.projects ?? []).some((p) => p.status === 'delivered'),
  },
  {
    id: 'ach-lab0-decode',
    title: '概率轮盘掌舵手',
    emoji: '🎲',
    category: 'CS336 原理',
    description: '通关 Lab 0 推理采样黑盒与上下文记忆保护。',
    rewardCredits: 50,
    check: (gs) => gs.completedLabs.lab0,
  },
  {
    id: 'ach-lab1-train',
    title: '破壳词元',
    emoji: '🧬',
    category: 'CS336 原理',
    description: '通关 Lab 1，在浏览器里亲手跑通 BPE 与微型 Transformer 反向传播。',
    rewardCredits: 80,
    check: (gs) => gs.completedLabs.lab1,
  },
  {
    id: 'ach-lab2-clean',
    title: '净水炼丹师',
    emoji: '🧪',
    category: 'CS336 原理',
    description: '通关 Lab 2 工业级语料清洗、去重与 1 元毒样本排雷。',
    rewardCredits: 80,
    check: (gs) => gs.completedLabs.lab2,
  },
  {
    id: 'ach-lab3-quant',
    title: '显存魔术师',
    emoji: '🧊',
    category: 'CS336 原理',
    description: '通关 Lab 3 INT4 量化部署与 Chinchilla 算力缩放律。',
    rewardCredits: 80,
    check: (gs) => gs.completedLabs.lab3,
  },
  {
    id: 'ach-lab4-align',
    title: '温柔驯化师',
    emoji: '🛡️',
    category: 'CS336 原理',
    description: '通关 Lab 4 RLHF 防拍马屁对齐与 GRPO 慢思考推理。',
    rewardCredits: 80,
    check: (gs) => gs.completedLabs.lab4,
  },
  {
    id: 'ach-lab5-agent',
    title: 'MCP 指挥官',
    emoji: '🤖',
    category: 'CS336 原理',
    description: '通关 Lab 5 ReAct Agent 工具链与红队防提示词注入考题。',
    rewardCredits: 100,
    check: (gs) => gs.completedLabs.lab5,
  },
  {
    id: 'ach-all-6-labs',
    title: 'Stanford CS336 荣誉学者',
    emoji: '🎓',
    category: 'CS336 原理',
    description: '全通全部 6 大 CS336 底层原理真算实验台！',
    rewardCredits: 250,
    check: (gs) => Object.values(gs.completedLabs).every(Boolean),
  },
  {
    id: 'ach-cafe-regular',
    title: '星光夜谈客',
    emoji: '☕',
    category: '小镇温情',
    description: '在星光 AI 咖啡馆旁听至少一次跨大厂大佬夜谈。',
    rewardCredits: 50,
    check: (gs) => gs.seenCafeCrossoverIds.length >= 1,
  },
  {
    id: 'ach-festival-star',
    title: '喷泉广场之星',
    emoji: '🎉',
    category: '小镇温情',
    description: '参加并领取一次中央智算喷泉广场季度盛典津贴。',
    rewardCredits: 60,
    check: (gs) => gs.claimedFestivalWeeks.length >= 1,
  },
  {
    id: 'ach-cat-lover',
    title: '图灵的铲屎官',
    emoji: '🐱',
    category: '小镇温情',
    description: '为温馨小窝收养可爱的像素橘猫「图灵」。',
    rewardCredits: 50,
    check: (gs) => (gs.ownedDecorIds ?? []).includes('orange_cat_turing'),
  },
  {
    id: 'ach-first-5heart',
    title: '五心挚友羁绊',
    emoji: '💖',
    category: '小镇温情',
    description: '与任意一位 AI 巨头掌门人达到 5♥ 满好感并激活专属祝福！',
    rewardCredits: 120,
    check: (gs) => Object.values(gs.friendship).some((h) => (h ?? 0) >= 5),
  },
  {
    id: 'ach-cozy-sanctuary',
    title: '星露谷满分温馨小窝',
    emoji: '🏡',
    category: '小镇温情',
    description: '添置 ≥ 4 件实景装潢并将小像素 Bot 进化至 LV.3 终极星辰形态！',
    rewardCredits: 150,
    check: (gs) => (gs.ownedDecorIds ?? []).length >= 4 && (gs.botEvolutionTier ?? 1) >= 3,
  },
  {
    id: 'ach-star-isle-photo',
    title: '小镇摄影师',
    emoji: '📸',
    category: '小镇温情',
    description: '用星屿相机拍下小镇风景或合影留念，记录属于你的智算时光。',
    rewardCredits: 60,
    check: (gs) => (gs.comms?.photos ?? []).some((p) => p.id.startsWith('pic-')),
  },
  {
    id: 'ach-star-isle-meet',
    title: '如约而至',
    emoji: '🗓️',
    category: '小镇温情',
    description: '响应星屿日历邀约，亲赴小镇街角与一位好友线下见面。',
    rewardCredits: 80,
    check: (gs) => (gs.comms?.appointments ?? []).some((a) => a.status === 'met'),
  },
  {
    id: 'ach-peer-challenger',
    title: '以赛促学共进者',
    emoji: '⚔️',
    category: '小镇温情',
    description: '生成个人 PK 分享快照或导入同学/标杆成绩单，参与课堂六维交流对比！',
    rewardCredits: 60,
    check: () => hasUsedPeerChallenge(),
  },
];

export function findNewlyUnlockedAchievements(gs: GameState): AchievementDef[] {
  const already = new Set(gs.unlockedAchievementIds ?? []);
  return ACHIEVEMENT_CATALOG.filter((a) => !already.has(a.id) && a.check(gs));
}
