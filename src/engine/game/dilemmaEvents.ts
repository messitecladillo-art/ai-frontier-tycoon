import type { CompanyId, GameState } from './types';

export interface DilemmaChoice {
  id: string;
  label: string;
  sublabel: string;
  tone: 'emerald' | 'amber' | 'cyan';
  cashDelta: number;
  creditsDelta: number;
  reputationDelta: number;
  heartBoostIds?: CompanyId[];
  outcomeSummary: string;
}

export interface MoralDilemmaEvent {
  id: string;
  triggerWeek: number;
  emoji: string;
  tag: string;
  title: string;
  story: string;
  choices: DilemmaChoice[];
}

export const MORAL_DILEMMA_EVENTS: MoralDilemmaEvent[] = [
  {
    id: 'dil-w2-scam-course',
    triggerWeek: 2,
    emoji: '📢',
    tag: '第 2 周 · 初心考验',
    title: '流量网红出 ¥8,000 请你挂名背书「3 天月入十万 AI 咒语课」',
    story:
      '某营销号 MCN 找上门，想借你「一线 AI 开发者」名头兜售 9999 元割韭菜课，承诺立刻打款 ¥8,000。你知道他们卖的全是网上免费的过时模板。',
    choices: [
      {
        id: 'refuse-debunk',
        label: '严词拒绝，并连夜开源一篇《普通人零元学 AI 避坑指南》',
        sublabel: '守住科普初心 · 声誉 +10 · +180⚡ · 达里奥 & 梁文锋好感 ♥+1',
        tone: 'emerald',
        cashDelta: 0,
        creditsDelta: 180,
        reputationDelta: 10,
        heartBoostIds: ['anthropic', 'deepseek'],
        outcomeSummary: '你的避坑长文在全网刷屏，无数普通人留言说“终于没交智商税”！大厂掌门人也向你致敬！',
      },
      {
        id: 'take-cash',
        label: '账上缺钱，先接下商业合作解燃眉之急',
        sublabel: '短期回血 +¥8,000 · 但声誉 -12',
        tone: 'amber',
        cashDelta: 8000,
        creditsDelta: 0,
        reputationDelta: -12,
        outcomeSummary: '现金暂时宽松了些，但评论区质疑声不断，你暗下决心以后要用扎实产品挽回口碑。',
      },
    ],
  },
  {
    id: 'dil-w4-pirated-data',
    triggerWeek: 4,
    emoji: '🗂️',
    tag: '第 4 周 · 数据伦理',
    title: '神秘渠道免费送来一套「未授权爬虫盗版语料包」',
    story:
      '你在筹备模型升级时，有人私信发来一份未脱敏、包含大量个人隐私和盗版书籍的语料库，声称“喂进去立刻提分，没人会发现”。',
    choices: [
      {
        id: 'reject-clean',
        label: '坚决销毁，改用合规公开数据并开源清洗脚本',
        sublabel: '合规为王 · 声誉 +8 · +220⚡ · 智谱教授 & 德米斯好感 ♥+1',
        tone: 'emerald',
        cashDelta: 0,
        creditsDelta: 220,
        reputationDelta: 8,
        heartBoostIds: ['zhipu', 'deepmind'],
        outcomeSummary: '干净合规的数据底座赢得了政企客户长期信赖，开源清洗脚本还收获了社区一片星标！',
      },
      {
        id: 'grey-use',
        label: '只偷偷抽取一小部分做快速验证',
        sublabel: '省下标注费 +¥5,500 · 声誉 -8',
        tone: 'amber',
        cashDelta: 5500,
        creditsDelta: 0,
        reputationDelta: -8,
        outcomeSummary: '虽暂时省下成本，但审计风险如影随形，你赶紧去 Lab 2 做彻底排毒清洗。',
      },
    ],
  },
  {
    id: 'dil-w5-voice-clone-ad',
    triggerWeek: 5,
    emoji: '🎙️',
    tag: '第 5 周 · 声纹伦理',
    title: '广告公司出 ¥14,000 急单，请你未经授权克隆当红歌手声音录带货口播',
    story:
      '对方发来一段 10 秒演唱会清唱视频，说“不用买版权了，反正 3 秒 AI 克隆没人听得出来，今晚就能上线卖货分红！”',
    choices: [
      {
        id: 'refuse-watermark',
        label: '果断拒绝盗用声纹，转而推荐正版授权音色并给客户科普 AI 声音水印法规',
        sublabel: '守住声纹底线 · 声誉 +11 · +260⚡ · 闫俊杰 & 姜大昕好感 ♥+1',
        tone: 'emerald',
        cashDelta: 0,
        creditsDelta: 260,
        reputationDelta: 11,
        heartBoostIds: ['minimax', 'stepfun'],
        outcomeSummary: '客户被你的专业度折服，不仅换用了正版授权音色，还把你推荐给了更多注重合规的品牌方！',
      },
      {
        id: 'gray-clone',
        label: '只帮忙调了个七分像的擦边声音交差',
        sublabel: '短期进账 +¥14,000 · 但声誉 -14',
        tone: 'amber',
        cashDelta: 14000,
        creditsDelta: 0,
        reputationDelta: -14,
        outcomeSummary: '虽然拿到了快钱，但被网友扒出涉嫌侵犯声音权后口碑大跌，你发誓绝不再碰灰色仿冒！',
      },
    ],
  },
  {
    id: 'dil-w6-rural-school',
    triggerWeek: 6,
    emoji: '🏫',
    tag: '第 6 周 · 科技普惠',
    title: '西部山区中学老师来信：想给 300 名学生建免费公益 AI 辅导站',
    story:
      '信里说孩子们很想学英语和编程，但学校经费买不起昂贵的云 API。他们听说你懂本地 INT4 量化部署，希望能帮忙搭一套离线可用的免费开源助教。',
    choices: [
      {
        id: 'donate-deploy',
        label: '自掏 ¥3,500 寄去开源本地部署盒，并远程帮老师配好苏格拉底辅导词',
        sublabel: '践行 AI 普惠 · 声誉 +14 · +320⚡ · 通义 & Kimi 好感 ♥+1',
        tone: 'emerald',
        cashDelta: -3500,
        creditsDelta: 320,
        reputationDelta: 14,
        heartBoostIds: ['qwen', 'kimi'],
        outcomeSummary: '两周后学校发来孩子们围着电脑欢呼的照片——那一刻你彻底明白自己为什么踏上这条路！',
      },
      {
        id: 'send-guide',
        label: '目前资金紧张，整理一份免费公益 API 额度申请指南寄给老师',
        sublabel: '零现金支出 · 声誉 +4 · +80⚡',
        tone: 'cyan',
        cashDelta: 0,
        creditsDelta: 80,
        reputationDelta: 4,
        outcomeSummary: '老师非常感激你整理的免费公益额度清单，靠着它也能先让高三班用上 AI 辅导了。',
      },
    ],
  },
  {
    id: 'dil-w8-vip-paywall',
    triggerWeek: 8,
    emoji: '💼',
    tag: '第 8 周 · 商业与初心',
    title: '财团开出 ¥35,000 战略投资，条件是关闭普通人免费版只做高价 VIP',
    story:
      '一家激进投资机构看中你的产品增长，愿意立刻注资 ¥35,000，但要求砍掉面向大学生与老年人的免费基础版，全面改为高价会员制。',
    choices: [
      {
        id: 'keep-free-tier',
        label: '婉拒对赌条款，坚持「基础普惠永久免费 + 企业增值收费」双轨制',
        sublabel: '赢得全镇敬意 · 声誉 +15 · +380⚡ · 扎克 & 张一鸣好感 ♥+1',
        tone: 'emerald',
        cashDelta: 0,
        creditsDelta: 380,
        reputationDelta: 15,
        heartBoostIds: ['meta_hf', 'doubao'],
        outcomeSummary: '免费普惠版带来了海量的真实口碑传播，反而吸引来更多认可长期价值的企业大客户！',
      },
      {
        id: 'accept-capital',
        label: '接受现金注资，先扩建机房以后再想办法补贴普通用户',
        sublabel: '立刻到账 +¥35,000 · 声誉 -7',
        tone: 'amber',
        cashDelta: 35000,
        creditsDelta: 0,
        reputationDelta: -7,
        outcomeSummary: '弹药充沛了，但老用户社区有些失落——你决定尽快用更低的自研成本把免费额度还给大家。',
      },
    ],
  },
  {
    id: 'dil-w10-zero-day',
    triggerWeek: 10,
    emoji: '🔐',
    tag: '第 10 周 · 安全担当',
    title: '你在红队测试中发现某顶级模型存在高危「0-day 提示词注入」漏洞',
    story:
      '这个漏洞能让恶意网页悄无声息劫持用户的 Agent 邮箱。如果私下藏着掖着能抢占短期舆论优势，但亿万普通用户将暴露在风险中。',
    choices: [
      {
        id: 'responsible-disclosure',
        label: '第一时间负责任披露给安全联盟并协助发布补丁',
        sublabel: '白帽荣耀 · 漏洞赏金 +¥12,000 · +300⚡ · 声誉 +12 · 达里奥 & 山姆 ♥+1',
        tone: 'emerald',
        cashDelta: 12000,
        creditsDelta: 300,
        reputationDelta: 12,
        heartBoostIds: ['anthropic', 'openai'],
        outcomeSummary: '你收到了全球 AI 安全联盟颁发的白帽致谢与漏洞赏金，成为业内公认的靠谱技术领袖！',
      },
      {
        id: 'quiet-patch',
        label: '先悄悄修补自家防线，不卷入行业风波',
        sublabel: '稳健保守 · +¥4,000 内部节省 · 声誉 +2',
        tone: 'cyan',
        cashDelta: 4000,
        creditsDelta: 100,
        reputationDelta: 2,
        outcomeSummary: '自家产品安然无恙，但两周后别家出事时，你不禁想当初若早一步提醒该多好。',
      },
    ],
  },
  {
    id: 'dil-w12-summit-keynote',
    triggerWeek: 12,
    emoji: '🎤',
    tag: '第 12 周 · 终章宣言',
    title: '全球 AI 普及峰会请你压轴演讲，你想向世界传递哪一句核心信念？',
    story:
      '聚光灯洒在喷泉广场主舞台上，台下坐着 14 位全球 AI 掌门人、大学生、医生、老师和屏幕前的千万普通观众。',
    choices: [
      {
        id: 'speech-democratize',
        label: '「拆掉黑盒围墙：让每一个普通人都成为 AI 时代的驾驭者」',
        sublabel: '大众普及宣言 · +¥15,000 · +500⚡ · 声誉 +15 · 老黄 & 梁文锋 ♥+1',
        tone: 'emerald',
        cashDelta: 15000,
        creditsDelta: 500,
        reputationDelta: 15,
        heartBoostIds: ['nvidia', 'deepseek'],
        outcomeSummary: '全场起立掌声雷动！你的演讲视频被翻译成十几种语言，点亮了无数普通人的第一步！',
      },
      {
        id: 'speech-open-science',
        label: '「开源与第一性原理：技术属于全人类的共同智慧」',
        sublabel: '开源共享宣言 · +¥12,000 · +650⚡ · 声誉 +15 · 扎克 & Arthur ♥+1',
        tone: 'cyan',
        cashDelta: 12000,
        creditsDelta: 650,
        reputationDelta: 15,
        heartBoostIds: ['meta_hf', 'mistral'],
        outcomeSummary: '全球开源社区为你沸腾，无数开发者加入你的生态，共同把 AI 成本打到人人用得起！',
      },
      {
        id: 'speech-warm-safety',
        label: '「有温度、讲底线的 AI，才配得上普通人的托付」',
        sublabel: '温柔对齐宣言 · +¥12,000 · +550⚡ · 声誉 +15 · 达里奥 & 闫俊杰 ♥+1',
        tone: 'amber',
        cashDelta: 12000,
        creditsDelta: 550,
        reputationDelta: 15,
        heartBoostIds: ['anthropic', 'minimax'],
        outcomeSummary: '温暖而坚定的声音打动了所有人的心——科技的终极尺度，永远是对人的善意。',
      },
    ],
  },
  {
    id: 'dil-w14-green-edu-pool',
    triggerWeek: 14,
    emoji: '🌱',
    tag: '第 14 周 · 无尽第二年 · 绿电普惠',
    title: '进入无尽智算第二年！高校联盟邀你共建「全球零碳开源教育算力池」',
    story:
      '如今你的公司已是全球瞩目的智算新星。多所高校希望借用你夜间闲置的液冷显卡，为全球大学生和乡村教师提供免费的开源模型微调与实验算力。',
    choices: [
      {
        id: 'sponsor-green-pool',
        label: '捐出 20% 夜间闲置算力 + ¥20,000 绿电补贴，永久免费向学生开放！',
        sublabel: '传火者荣耀 · 声誉 +15 · +700⚡ · 马斯克 & 德米斯 ♥+1',
        tone: 'emerald',
        cashDelta: -20000,
        creditsDelta: 700,
        reputationDelta: 15,
        heartBoostIds: ['xai', 'deepmind'],
        outcomeSummary: '成千上万名学生在你的算力池里跑出了人生第一条收敛的 Loss 曲线——薪火相传，生生不息！',
      },
      {
        id: 'open-curriculum-only',
        label: '先免费开放全套 CS336 实验台教学资料与量化配置模板',
        sublabel: '零现金支出 · 声誉 +8 · +300⚡',
        tone: 'cyan',
        cashDelta: 0,
        creditsDelta: 300,
        reputationDelta: 8,
        outcomeSummary: '高校师生纷纷收藏你的开源教程，在普通家用电脑上也顺利跑通了第一堂 AI 实践课！',
      },
    ],
  },
];

export function getPendingMoralDilemma(gs: GameState): MoralDilemmaEvent | null {
  const resolved = gs.resolvedDilemmaIds ?? [];
  return (
    MORAL_DILEMMA_EVENTS.find((d) => d.triggerWeek <= gs.week && !resolved.includes(d.id)) ?? null
  );
}
