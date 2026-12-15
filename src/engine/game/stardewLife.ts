import type { CompanyId, GameState, ViewMode, WorldSceneId } from './types';
import { getActiveTownFestival } from './npcSchedule';
import { COMPANY_SCENES } from './worldData';

export type GiftId =
  | 'leather_balm'
  | 'preprint_notebook'
  | 'espresso_beans'
  | 'rock_guitar_pick'
  | 'bjj_belt_charm'
  | 'starship_model'
  | 'jiangnan_tea'
  | 'vinyl_synth_lp';

export interface GiftItemDef {
  id: GiftId;
  name: string;
  emoji: string;
  priceRmb: number;
  description: string;
  lovedBy: CompanyId[];
  accentColor: string;
}

export const CAFE_ESPRESSO_PRICE_RMB = 180;
export const CAFE_ESPRESSO_STAMINA = 38;

export const GIFT_CATALOG: GiftItemDef[] = [
  {
    id: 'leather_balm',
    name: '手工黑皮衣养护膏',
    emoji: '🧥',
    priceRmb: 680,
    description: '硅谷高定皮革保养礼盒，让发布会战袍十年如新。',
    lovedBy: ['nvidia', 'xai'],
    accentColor: '#84cc16',
  },
  {
    id: 'preprint_notebook',
    name: '预印本架构推导手稿本',
    emoji: '📘',
    priceRmb: 480,
    description: '高克重网格纸 + 钢笔套装，极客学者深夜画注意力的最爱。',
    lovedBy: ['deepseek', 'deepmind', 'zhipu'],
    accentColor: '#38bdf8',
  },
  {
    id: 'espresso_beans',
    name: '埃塞俄比亚手冲单品豆',
    emoji: '☕',
    priceRmb: 360,
    description: '星光咖啡馆自烘浅焙豆，带柑橘与茉莉尾韵。',
    lovedBy: ['anthropic', 'openai', 'mistral'],
    accentColor: '#f59e0b',
  },
  {
    id: 'rock_guitar_pick',
    name: '复古摇滚乐队吉他拨片',
    emoji: '🎸',
    priceRmb: 320,
    description: '纪念地下摇滚年代的限量金属拨片，满载少年热血。',
    lovedBy: ['kimi', 'minimax'],
    accentColor: '#a855f7',
  },
  {
    id: 'bjj_belt_charm',
    name: '巴西柔术刺绣挂件',
    emoji: '🥋',
    priceRmb: 420,
    description: '致敬晨练格斗与极客体能管理的小巧布艺挂饰。',
    lovedBy: ['meta_hf', 'doubao'],
    accentColor: '#3b82f6',
  },
  {
    id: 'starship_model',
    name: '合金星舰桌面模型',
    emoji: '🚀',
    priceRmb: 880,
    description: '不锈钢蚀刻桌面摆件，象征第一性原理与火星野望。',
    lovedBy: ['xai', 'stepfun', 'nvidia'],
    accentColor: '#e2e8f0',
  },
  {
    id: 'jiangnan_tea',
    name: '明前西湖龙井像素礼盒',
    emoji: '🍵',
    priceRmb: 520,
    description: '江南春茶头采嫩芽，配青瓷茶杯，清香醒神。',
    lovedBy: ['qwen', 'deepseek', 'zhipu'],
    accentColor: '#10b981',
  },
  {
    id: 'vinyl_synth_lp',
    name: '复古合成器黑胶唱片',
    emoji: '💿',
    priceRmb: 450,
    description: '温暖模拟波形录制的 12 寸彩胶，听觉与多模态灵感源泉。',
    lovedBy: ['minimax', 'openai', 'stepfun'],
    accentColor: '#f43f5e',
  },
];

export const GIFT_BY_ID: Record<GiftId, GiftItemDef> = Object.fromEntries(
  GIFT_CATALOG.map((g) => [g.id, g])
) as Record<GiftId, GiftItemDef>;

const LOVED_REACTIONS: Partial<Record<CompanyId, string>> = {
  nvidia: '哈哈！你居然看出了我最在意皮衣的光泽度！这礼盒太懂行了，来，这份额外算力积分算我请客！',
  openai: '这味道太棒了——每次发新模型通宵前我都要靠一杯手冲撑着。谢谢你，年轻人，继续保持好奇心！',
  anthropic: '细腻又克制的风味，就像我们打磨安全护栏一样。收下这份算力津贴，愿你的 AI 始终温和可靠！',
  deepmind: '好漂亮的网格手稿本！很多改变世界的灵感，最初都只是纸页边缘的一行小字。非常感谢你！',
  meta_hf: '太酷了！刚结束早上柔术训练就收到这个，开源社区就喜欢你这样懂生活又硬核的伙伴！',
  deepseek: '清雅实在，没有多余噱头——和你做工程的风格一模一样。我们一起把效率和开源推到极致！',
  qwen: '正宗明前龙井！泡一壶好茶再看训练 Loss 曲线，连梯度爆炸都变得温柔了，多谢多谢！',
  kimi: '哇，居然是复古摇滚拨片！你连我大学玩乐队的事都知道？有空来听我弹一段，顺便聊聊超长上下文！',
  zhipu: '好茶配好本，做学问和做产业都需要这份沉得住气的定力。你这朋友我交定了！',
  doubao: '简单、实用、直击要害的礼物，我最欣赏这种少说废话多办实事的品味！',
  xai: '不锈钢机身、第一性原理美学！等十万卡集群全部满载运转，给你留一块最快的推理节点！',
  mistral: '巴黎街头最懂咖啡的烘培手艺！谢谢你，让我们一起把轻巧高效的模型带给全世界！',
  minimax: '这张黑胶的声场太迷人了，听完立刻有新的多模态语音合成灵感——太谢谢你的用心了！',
  stepfun: '太合我心意了！追求多模态统一和探索星辰大海本质上是一回事，加油！',
};

export interface GiftReactionResult {
  tier: 'loved' | 'liked';
  heartsDelta: number;
  creditsBonus: number;
  reactionLine: string;
}

export function evaluateGiftReaction(companyId: CompanyId, giftId: GiftId): GiftReactionResult {
  const gift = GIFT_BY_ID[giftId];
  const isLoved = gift.lovedBy.includes(companyId);
  if (isLoved) {
    return {
      tier: 'loved',
      heartsDelta: 2,
      creditsBonus: 80,
      reactionLine:
        LOVED_REACTIONS[companyId] ??
        `天呐，「${gift.name}」正是我最喜欢的！你太有心了！`,
    };
  }
  const comp = COMPANY_SCENES[companyId];
  return {
    tier: 'liked',
    heartsDelta: 1,
    creditsBonus: 30,
    reactionLine: `谢谢你送的「${gift.name}」！${comp.shortName} 随时欢迎你来交流，这份小心意我收下了！`,
  };
}

export interface MailboxLetter {
  id: string;
  senderName: string;
  senderRole: string;
  senderEmoji: string;
  subject: string;
  body: string[];
  rewardCashRmb?: number;
  rewardCredits?: number;
  rewardGiftId?: GiftId;
  condition: (gs: GameState) => boolean;
}

export const MAILBOX_LETTERS: MailboxLetter[] = [
  {
    id: 'mail-mom-w1',
    senderName: '妈妈',
    senderRole: '千里之外的老家来信',
    senderEmoji: '💌',
    subject: '孩子，下雨天记得加件外套',
    body: [
      '刚给你转了点买热饭的钱，别总熬夜盯着电脑屏幕。',
      '昨天村口诊所小刘说，现在城里大家都在学什么 AI 工具，妈虽然不懂那些英文词，但相信你一定能把它变成帮普通人的好东西。',
      '慢慢来，累了就按时躺床上睡一觉。',
    ],
    rewardCashRmb: 500,
    condition: (gs) => gs.week >= 1,
  },
  {
    id: 'mail-jensen-w2',
    senderName: '皮衣老黄',
    senderRole: '绿厂算力帝国',
    senderEmoji: '🧥',
    subject: '给新邻居的一点算力体验券',
    body: [
      '听说你刚搬进智算小镇！我年轻时也在硅谷的 Denny’s 餐厅里画过第一个芯片草图。',
      '附上 150⚡ 算力积分——去西区和东区多拜访几位老朋友，攒够资金再来我店里抱一台 4090 回去！',
    ],
    rewardCredits: 150,
    condition: (gs) => gs.week >= 2,
  },
  {
    id: 'mail-fest-w3',
    senderName: '智算小镇广场委员会',
    senderRole: '季度盛典邀请函',
    senderEmoji: '🎉',
    subject: '本周喷泉广场举办「全球开源黑客松之夜」！',
    body: [
      '亲爱的新锐创始人：本周第 3 周，梁文锋、通义架构师、扎克与 Arthur 将齐聚中央喷泉广场舞台！',
      '顺路送你一包星光咖啡馆的手冲单品豆——送给喜欢的掌门人可以大幅提升好感度哦！记得去广场领盛典津贴！',
    ],
    rewardGiftId: 'espresso_beans',
    condition: (gs) => gs.week >= 3,
  },
  {
    id: 'mail-clinic-w4',
    senderName: '县医院值班医生小刘',
    senderRole: '一线医疗试跑反馈',
    senderEmoji: '🩺',
    subject: '关于昨晚的误判——别灰心，我们等你把安全护栏做好',
    body: [
      '昨晚多亏复核拦下了那条编造的剂量建议。我一点都不怪你，反而觉得能亲手直面“AI 幻觉”的开发者才最可靠。',
      '听说镇上的 Lab 2 语料清洗和 Lab 4 对齐实验室能彻底根治胡说八道，这 200⚡ 算我众筹支持你！',
    ],
    rewardCredits: 200,
    condition: (gs) => gs.week >= 4,
  },
  {
    id: 'mail-liang-w5',
    senderName: '梁文锋',
    senderRole: '深度求索',
    senderEmoji: '🐋',
    subject: '别迷信参数堆料，把手稿本送你',
    body: [
      '昨天看你路过东区江南长街，脚步匆匆。附上一本我常用的预印本手稿本。',
      '当全行业都在卷买卡预算时，静下心搞懂 Token 分词、显存 KV-Cache 和推理路由，小团队同样能四两拨千斤。',
    ],
    rewardGiftId: 'preprint_notebook',
    condition: (gs) => gs.week >= 5,
  },
  {
    id: 'mail-exchange-w6',
    senderName: '小像素首席量化官',
    senderRole: '全球智算交易所早报',
    senderEmoji: '📈',
    subject: '第 6 周算力博览会 + 跨区绿电套利提醒',
    body: [
      '主人！随着业务扩大，单靠打工接单已经不够啦——记得打开「全球智算交易所」看看 GPU 期货、6 路最低价 API 路由和西部绿电机房！',
      '顺手把上周帮你做市返佣的 ¥2,500 放信封里啦，别忘了去喷泉广场参加第 6 周算力博览会！',
    ],
    rewardCashRmb: 2500,
    condition: (gs) => gs.week >= 6,
  },
  {
    id: 'mail-dario-w8',
    senderName: '达里奥',
    senderRole: '人类安全学社',
    senderEmoji: '🛡️',
    subject: '给正在打造 Agent 的你的一封信',
    body: [
      '当你给 AI 接上工具（MCP）的那一刻，它就从“会说话的书”变成了“能动手的员工”。',
      '欢迎随时推开我店里的后门去 Lab 4 和 Lab 5 做安全演练，附上 300⚡ 算力资助！',
    ],
    rewardCredits: 300,
    condition: (gs) => gs.week >= 8,
  },
  {
    id: 'mail-mom-w10',
    senderName: '妈妈',
    senderRole: '老家的骄傲回信',
    senderEmoji: '🌸',
    subject: '邻居王姨都在夸你做的 AI 助手好用！',
    body: [
      '今天买菜回来，王姨拉着我问你做的医保政策问答小程序怎么收藏。听见大家说“原来 AI 也没那么吓人，还挺贴心”，妈比中了奖还开心！',
      '给你寄了盒明前龙井，有空送给帮你最多的大厂朋友尝尝吧！',
    ],
    rewardCashRmb: 1200,
    rewardGiftId: 'jiangnan_tea',
    condition: (gs) => gs.week >= 10,
  },
  {
    id: 'mail-first-gpu',
    senderName: '小像素 Bot',
    senderRole: '贴身 AI 伴侣',
    senderEmoji: '⚡',
    subject: '贺电：我们的第一张显卡顺利点亮！',
    body: [
      '主人！昨晚机柜风扇响起来的那一刻，我偷偷录了音存进记忆里！',
      '去交易所开启「闲置并网出租」或者去 Lab 3 开启 INT4 量化部署本地模型，每张显卡都会源源不断帮你赚钱哦！',
    ],
    rewardCredits: 180,
    condition: (gs) => gs.stack.ownedGpuIds.length > 0,
  },
  {
    id: 'mail-15th-giant',
    senderName: '全球 14 位 AI 掌门人联名',
    senderRole: '智算小镇最高荣誉贺电',
    senderEmoji: '🏆',
    subject: '欢迎你，全球第 15 家 AI 模型厂商！',
    body: [
      '从雨夜出租屋里的一台旧笔记本，到把自己的模型名字写上全球 Chatbot Arena 榜单——你做到了绝大多数人连想都不敢想的事。',
      '这是小镇联合颁发的创新奖金与算力大礼包。未来属于所有敢于掀开黑盒、把技术带给普通人的追梦者！',
    ],
    rewardCashRmb: 10000,
    rewardCredits: 500,
    condition: (gs) => gs.market.ownModel.launched,
  },
  {
    id: 'mail-parents-antiscam',
    senderName: '爸爸和妈妈',
    senderRole: '家庭反诈守护来信',
    senderEmoji: '🛡️',
    subject: '昨晚真接到陌生“你”的电话，多亏家庭暗语没上当！',
    body: [
      '孩子，今天必须好好夸夸你！昨晚有个陌生号打来，声音跟你一模一样说撞了人急要转三万块。',
      '幸好妈记得你教的「3 秒声音克隆」和咱们提前约好的家庭暗语——问他咱家第一只小狗叫什么，对面立刻心虚挂断了！',
      '爸妈把省下来的钱分一点给你买杯热咖啡，谢谢你把这么有用的 AI 知识讲给我们听！',
    ],
    rewardCashRmb: 880,
    rewardCredits: 120,
    condition: (gs) =>
      (gs.answeredQuizIds ?? []).length >= 6 || gs.unlockedCodexIds.includes('voice_cloning'),
  },
  {
    id: 'mail-cs336-alumni',
    senderName: 'CS336 开源助教团',
    senderRole: '斯坦福算力原理共读社',
    senderEmoji: '🎓',
    subject: '祝贺你打通 ≥ 4 座底层原理实验台！',
    body: [
      '从分词 BPE、反向传播、语料排毒、显存量化到 GRPO 慢思考与 MCP 智能体，绝大多数人终其一生只停留在聊天框表面，而你亲手拧开了引擎盖！',
      '送上 350⚡ 算力开源奖学金与预印本手稿本，期待你在 Chatbot Arena 见证属于自己的星辰！',
    ],
    rewardCredits: 350,
    rewardGiftId: 'preprint_notebook',
    condition: (gs) => Object.values(gs.completedLabs).filter(Boolean).length >= 4,
  },
];

export function getUnlockedMailboxLetters(gs: GameState): MailboxLetter[] {
  return MAILBOX_LETTERS.filter((m) => m.condition(gs));
}

export function getUnreadMailboxCount(gs: GameState): number {
  const claimed = gs.claimedMailIds ?? [];
  return getUnlockedMailboxLetters(gs).filter((m) => !claimed.includes(m.id) && !gs.comms?.readLetters.includes(m.id)).length;
}

export interface GuidedQuestHint {
  stageTag: string;
  title: string;
  detail: string;
  actionLabel: string;
  targetScene?: WorldSceneId;
  targetView?: ViewMode;
  targetModal?: 'mailbox' | 'map' | 'workstation' | 'labs' | 'festival';
}

export function getNextGuidedQuest(gs: GameState): GuidedQuestHint {
  const unreadMail = getUnreadMailboxCount(gs);
  if (unreadMail > 0 && gs.week <= 2) {
    return {
      stageTag: '温馨起点',
      title: `查看门口信箱 (${unreadMail} 封未读来信)`,
      detail: '妈妈和老黄给你寄了起步心意，打开信箱领取现金与算力积分！',
      actionLabel: '📬 拆开信箱',
      targetModal: 'mailbox',
    };
  }

  const activeFest = getActiveTownFestival(gs.week);
  if (activeFest && !gs.claimedFestivalWeeks.includes(gs.week)) {
    return {
      stageTag: `第 ${gs.week} 周盛典`,
      title: `参加「${activeFest.title}」`,
      detail: '广场盛典限时开启，登台合影立领丰厚现金、算力积分与全员好感！',
      actionLabel: '⛲ 前往广场',
      targetScene: 'festival_plaza',
    };
  }

  if (gs.completedAppTaskIds.length === 0) {
    return {
      stageTag: 'STAGE 1 · 应用漫游',
      title: '拜访首位 AI 掌门人并完成实战委托',
      detail: '推荐先逛西区 OpenAI / 英伟达 或东区 DeepSeek，零公式学会 AI 应用并赚第一桶金！',
      actionLabel: '🌆 去西区大道',
      targetScene: 'street_west',
    };
  }

  if (gs.stack.ownedGpuIds.length === 0) {
    return {
      stageTag: 'STAGE 1 · 拥有算力',
      title: '找皮衣老黄买下人生第一张显卡',
      detail: '多做几家大厂任务攒现金 + 算力积分（⚡可直接抵现），去绿厂抱一台 RTX 4090 回家！',
      actionLabel: '🧥 去找皮衣老黄',
      targetScene: 'nvidia',
    };
  }

  if (gs.seenCafeCrossoverIds.length === 0) {
    return {
      stageTag: '小镇彩蛋',
      title: '去「星光 AI 咖啡馆」听大佬跨界夜谈',
      detail: '老黄、梁文锋、山姆、马斯克常在咖啡馆唠嗑，旁听得 +120⚡，还能在吧台买礼物送人！',
      actionLabel: '☕ 去星光咖啡馆',
      targetScene: 'starlight_cafe',
    };
  }

  const completedLabs = Object.values(gs.completedLabs).filter(Boolean).length;
  if (completedLabs < 2) {
    return {
      stageTag: 'STAGE 2 · 原理入门',
      title: `通关 CS336 原理实验台 (${completedLabs}/6)`,
      detail: '用真实代码看懂 BPE 分词、语料排毒与显存量化，彻底根治幻觉赔付并大幅降本！',
      actionLabel: '🔬 打开实验台',
      targetModal: 'labs',
    };
  }

  if (gs.market.capital.completedRounds.length === 0) {
    return {
      stageTag: 'STAGE 2 · 金融与资本',
      title: '前往交易所开启首轮融资或算力套利',
      detail: '切低价 API 路由、交易巨头股票/GPU 期货，并向 VC 路演融资扩大估值！',
      actionLabel: '📈 打开交易所',
      targetView: 'market',
    };
  }

  if (!gs.market.ownModel.launched) {
    return {
      stageTag: 'STAGE 3 · 跻身巨头',
      title: '发布自研旗舰大模型（成为第 15 大巨头）',
      detail: '已具备中后期算力与技术底盘，去交易所「自研巨头与谈判」页发布自己的大模型！',
      actionLabel: '🚀 去发布自研模型',
      targetView: 'market',
    };
  }

  if (gs.unlockedMementos.length < 14) {
    return {
      stageTag: '终极收藏',
      title: `集齐 14 件掌门人记忆信物 (${gs.unlockedMementos.length}/14)`,
      detail: '拜访尚未通关的大厂、在咖啡馆买最爱礼物拉满 5 颗心，冲击 Chatbot Arena #1 与敲钟 IPO！',
      actionLabel: '🗺️ 打开快轨地图',
      targetModal: 'map',
    };
  }

  return {
    stageTag: '传奇大师',
    title: '无尽智算沙盒 · 冲击 Arena #1 与全图鉴',
    detail: '你已集齐全部 14 件信物！继续冲刺全球盲测第一、敲钟上市或导出你的 AI 认知像素证书！',
    actionLabel: '📈 前往交易所',
    targetView: 'market',
  };
}
