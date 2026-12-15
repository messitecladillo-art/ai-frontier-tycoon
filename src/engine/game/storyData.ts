import type { CharacterSpriteId, CompanyId } from './types';

export interface CutsceneBeat {
  speakerName: string;
  speakerRole: string;
  sprite?: CharacterSpriteId;
  text: string;
  emote?: '!' | '?' | '♥' | '💡' | '...';
  mood: 'rainy_room' | 'garage_glow' | 'dawn_rooftop' | 'starry_arena';
  voicePitchHz?: number;
}

export interface StoryCutscene {
  id: string;
  chapterTag: string;
  title: string;
  subtitle: string;
  beats: CutsceneBeat[];
}

export interface OfficeMemento {
  companyId: CompanyId;
  name: string;
  shortTag: string;
  glyph: string;
  color: string;
  shelfSlot: number; // 0..13 physical placement inside Home Studio!
  memoryQuote: string;
  originNote: string;
}

export interface FounderStoryProfile {
  companyId: CompanyId;
  voicePitchHz: number;
  dailyIdleQuotes: string[];
  heartDialogues: [string, string, string]; // unlocked at Hearts 1, 2, 3+
  favoriteTopic: string;
}

export const STORY_CUTSCENES: Record<string, StoryCutscene> = {
  prologue: {
    id: 'prologue',
    chapterTag: 'PROLOGUE · 雨夜的微光',
    title: '写给不想被时代抛下的每一个普通人',
    subtitle: '致敬《去月球》与《星露谷物语》—— 一段拆开 AI 黑盒的温暖漫游',
    beats: [
      {
        speakerName: '旁白',
        speakerRole: '2026 年 · 初春雨夜',
        text: '雨点敲打着城中村狭小的窗玻璃。你的手机屏幕亮起，是老家母亲发来的一条 12 秒语音。',
        mood: 'rainy_room',
        voicePitchHz: 320,
      },
      {
        speakerName: '母亲的微信语音',
        speakerRole: '来自千里之外的牵挂',
        text: '“孩子，村里诊所和县里办事都说要上什么大模型 AI 了……电视里讲得玄乎其玄，妈怕自己老了学不会，也怕你在大城市太辛苦。”',
        emote: '...',
        mood: 'rainy_room',
        voicePitchHz: 380,
      },
      {
        speakerName: '你（主角）',
        speakerRole: '桌前微光',
        sprite: 'founder',
        text: '朋友圈里一半人在贩卖焦虑，另一半人在花 9999 元买割韭菜课。可 AI 本不该是少数精英的魔法黑盒——它只是数学、算力和人类智慧搭起来的积木。',
        emote: '💡',
        mood: 'rainy_room',
        voicePitchHz: 460,
      },
      {
        speakerName: '小像素 Bot',
        speakerRole: '老笔记本里亮起的伴侣精灵',
        sprite: 'agent_bot',
        text: '滴——检测到未完成的梦想！主人，外面三大街区住着全球 14 位最前沿的 AI 掌门人。我们一起走出去，从第一句提示词、第一张显卡开始，把真正的 AI 带给普通人吧！',
        emote: '♥',
        mood: 'rainy_room',
        voicePitchHz: 620,
      },
    ],
  },
  first_gpu: {
    id: 'first_gpu',
    chapterTag: 'CHAPTER II · 第一块发光的硅片',
    title: '当风扇在深夜第一次呼啸起来',
    subtitle: '纪念你靠双手攒下积分、从皮衣老黄手里抱回人生第一张显卡的夜晚',
    beats: [
      {
        speakerName: '皮衣老黄',
        speakerRole: '绿厂算力帝国掌门人',
        sprite: 'npc_jensen',
        text: '哈哈，看着那张亮起绿灯的显卡了吧？当年我们从一家快倒闭的小图形芯片厂起步时，没人相信并行计算能点亮今天的人工智能。',
        emote: '💡',
        mood: 'garage_glow',
        voicePitchHz: 290,
      },
      {
        speakerName: '你（主角）',
        speakerRole: '极客算力车库',
        sprite: 'founder',
        text: '拔掉网线，开源权重就在我自己的 24GB 显存里一个字一个字地吐了出来……原来“大模型”并不遥远，它就真切地呼吸在我的桌边。',
        emote: '♥',
        mood: 'garage_glow',
        voicePitchHz: 460,
      },
      {
        speakerName: '小像素 Bot',
        speakerRole: 'AI 伴侣精灵',
        sprite: 'agent_bot',
        text: '机柜散热正常！主人，我们已经跨过新手门槛，全球交易所的大佬谈判室正在向你敞开大门！',
        emote: '!',
        mood: 'garage_glow',
        voicePitchHz: 620,
      },
    ],
  },
  first_model_trained: {
    id: 'first_model_trained',
    chapterTag: 'CHAPTER III · 破壳而出的第一个词元',
    title: '它不再只是矩阵，它听懂了你',
    subtitle: '纪念你在 CS336 Lab 1 亲手跑通反向传播、见证 Loss 断崖下降的瞬间',
    beats: [
      {
        speakerName: '小像素 Bot',
        speakerRole: 'AI 伴侣精灵',
        sprite: 'agent_bot',
        text: '从随机乱码 Loss 3.65，一步步降到清晰完整的句子……主人，刚刚那几百行 Float32Array 梯度更新，可是完全在你自己浏览器里真刀真枪算出来的！',
        emote: '♥',
        mood: 'dawn_rooftop',
        voicePitchHz: 620,
      },
      {
        speakerName: '你（主角）',
        speakerRole: '天台晨光',
        sprite: 'founder',
        text: '原来没有玄学，没有魔法。只有词表、注意力、干净的数据和温柔的对齐。当你看穿了它的底层原理，就再也不会对这个时代感到恐惧。',
        emote: '💡',
        mood: 'dawn_rooftop',
        voicePitchHz: 460,
      },
    ],
  },
  giant_15th_launched: {
    id: 'giant_15th_launched',
    chapterTag: 'FINALE · 第十五座星辰',
    title: '从城中村雨夜，到世界之巅',
    subtitle: '当你的自研模型登上全球 Chatbot Arena 榜单的那一刻',
    beats: [
      {
        speakerName: '旁白',
        speakerRole: '黄昏天台 · 俯瞰三大智算街区',
        text: '夕阳把西区硅谷、东区江南与先锋海港染成一片琥珀色。大屏幕上，原本只有 14 个名字的全球模型天梯榜，亮起了第 15 个来自你的代号。',
        mood: 'starry_arena',
        voicePitchHz: 320,
      },
      {
        speakerName: '你（主角）',
        speakerRole: '全球第 15 家 AI 巨头掌舵人',
        sprite: 'founder',
        text: '我给老家发了条新链接——这次不需要懂 Prompt，不需要懂 Token，不需要花一分冤枉钱，妈妈点开就能像聊天一样用上最温柔可靠的 AI。',
        emote: '♥',
        mood: 'starry_arena',
        voicePitchHz: 460,
      },
      {
        speakerName: '小像素 Bot',
        speakerRole: '永远陪你漫游的 AI 伴侣',
        sprite: 'agent_bot',
        text: '恭喜你，主人！无论接下来是冲刺 Arena #1、敲钟 IPO，还是在无尽沙盒里继续探索，我都一直在这里陪着你！',
        emote: '♥',
        mood: 'starry_arena',
        voicePitchHz: 620,
      },
    ],
  },
};

export const OFFICE_MEMENTOS: Record<CompanyId, OfficeMemento> = {
  nvidia: {
    companyId: 'nvidia',
    name: '老黄签名迷你皮衣显卡牌',
    shortTag: 'GPU牌',
    glyph: 'GPU',
    color: '#76b900',
    shelfSlot: 0,
    memoryQuote: '“显卡买得越多，算力省得越多——别忘了给显存留足 KV-Cache。”',
    originNote: '完成绿厂算力硬件选型任务获赠，现已摆在你的基地陈列架上。',
  },
  openai: {
    companyId: 'openai',
    name: '星门通用智能水晶球',
    shortTag: '星门球',
    glyph: 'AGI',
    color: '#e2e8f0',
    shelfSlot: 1,
    memoryQuote: '“把角色、目标和红线写清楚，AI 就能成为你最靠谱的副驾驶。”',
    originNote: '完成星门大厦简历实战单后，山姆送你的纪念桌面摆件。',
  },
  anthropic: {
    companyId: 'anthropic',
    name: '宪章安全铜铃与 MCP 插头',
    shortTag: 'MCP铃',
    glyph: 'MCP',
    color: '#fb923c',
    shelfSlot: 2,
    memoryQuote: '“能力是引擎，安全护栏是刹车——没有刹车的跑车不敢上路。”',
    originNote: '帮达里奥拦截 1 元购提示词注入后获得的荣誉信物。',
  },
  deepmind: {
    companyId: 'deepmind',
    name: '阿尔法围棋黑白玉子盒',
    shortTag: '围棋盒',
    glyph: 'GO',
    color: '#38bdf8',
    shelfSlot: 3,
    memoryQuote: '“从 19×19 的棋盘到蛋白质折叠，探索未知的边界从未停止。”',
    originNote: '德米斯赠予你的科学智能纪念棋盒。',
  },
  meta_hf: {
    companyId: 'meta_hf',
    name: '开源羊驼毛绒公仔',
    shortTag: '羊驼仔',
    glyph: 'OS',
    color: '#60a5fa',
    shelfSlot: 4,
    memoryQuote: '“让全世界每一个车库里的年轻人，都能免费下载最前沿的权重。”',
    originNote: '扎克在开源广场送你的社区徽章与毛绒羊驼。',
  },
  deepseek: {
    companyId: 'deepseek',
    name: '深度求索深海蓝鲸手办',
    shortTag: '蓝鲸',
    glyph: 'MoE',
    color: '#3b82f6',
    shelfSlot: 5,
    memoryQuote: '“与其迷信堆卡，不如回到第一性原理把架构和效率做到极致。”',
    originNote: '梁文锋送你的蓝鲸摆件，提醒你保持极客定力。',
  },
  qwen: {
    companyId: 'qwen',
    name: '通义全尺寸开源俄罗斯套娃',
    shortTag: '千问娃',
    glyph: 'QW',
    color: '#f59e0b',
    shelfSlot: 6,
    memoryQuote: '“从手机端 0.5B 到集群 72B，总有一款开源权重贴合你的业务。”',
    originNote: '通义架构师赠予的开源全家桶纪念套娃。',
  },
  kimi: {
    companyId: 'kimi',
    name: '月之暗面暖光弯月台灯',
    shortTag: '月亮灯',
    glyph: '2M',
    color: '#a78bfa',
    shelfSlot: 7,
    memoryQuote: '“哪怕是二十万字的晦涩年报，一束温柔的长上下文灯光也能照亮它。”',
    originNote: '杨植麟在咖啡馆角落送你的夜读月亮灯。',
  },
  zhipu: {
    companyId: 'zhipu',
    name: '清言智能体徽章镇纸',
    shortTag: '智谱章',
    glyph: 'GLM',
    color: '#818cf8',
    shelfSlot: 8,
    memoryQuote: '“让 AI 不仅会说话，更会安全地替人类操作真实世界的软件。”',
    originNote: '智谱教授赠予的产学研记忆镇纸。',
  },
  doubao: {
    companyId: 'doubao',
    name: '极简工牌与火山算力魔方',
    shortTag: '火山方',
    glyph: 'VOL',
    color: '#22d3ee',
    shelfSlot: 9,
    memoryQuote: '“技术只有走进几亿普通人的日常，才算真正改变了世界。”',
    originNote: '张同学送你的极简桌面魔方。',
  },
  xai: {
    companyId: 'xai',
    name: '巨像液冷迷你星舰模型',
    shortTag: '星舰',
    glyph: 'XAI',
    color: '#f8fafc',
    shelfSlot: 10,
    memoryQuote: '“理解宇宙的本质，从把十万张卡拼在一起的工程奇迹开始。”',
    originNote: '火箭马老板随手送你的金属星舰摆件。',
  },
  mistral: {
    companyId: 'mistral',
    name: '塞纳河开源风车音乐盒',
    shortTag: '风车盒',
    glyph: 'EU',
    color: '#f97316',
    shelfSlot: 11,
    memoryQuote: '“小而美的边缘权重，也能守住数据主权与优雅效率。”',
    originNote: '巴黎亚瑟赠予的法式风车纪念盒。',
  },
  minimax: {
    companyId: 'minimax',
    name: '海螺胶片黑胶唱片机',
    shortTag: '海螺盘',
    glyph: 'AV',
    color: '#fb7185',
    shelfSlot: 12,
    memoryQuote: '“声音与画面赋予 AI 温度，而好的对齐让这份温度不失真诚。”',
    originNote: '海螺闫总送你的复古多模态黑胶摆件。',
  },
  stepfun: {
    companyId: 'stepfun',
    name: '阶跃慢思考黄铜沙漏',
    shortTag: '沙漏',
    glyph: 'TTC',
    color: '#2dd4bf',
    shelfSlot: 13,
    memoryQuote: '“遇到难题先停下来多想十秒——人如此，AI 的测试时计算亦然。”',
    originNote: '阶跃姜博士赠予的慢思考纪念沙漏。',
  },
};

export const FOUNDER_STORIES: Record<CompanyId, FounderStoryProfile> = {
  nvidia: {
    companyId: 'nvidia',
    voicePitchHz: 290,
    dailyIdleQuotes: ['The more you buy, the more you save!', '显存带宽决定你的吐字速度！', '我的皮衣今天也很合身吧？'],
    heartDialogues: [
      '刚入行时别怕显存参数复杂——记住一条：模型权重加聊天缓存必须小于显卡 VRAM，不然立刻 OOM。',
      '1999 年我们发明 GPU 时只是为了打游戏，谁想到二十多年后它成了整个人类文明的新发电厂？坚持做难而正确的事吧。',
      '看你机柜越搭越像样，我真替你高兴！等你冲进全球前排，记得去谈判室找我拿老朋友战略价！',
    ],
    favoriteTopic: 'GPU 显存与并行计算',
  },
  openai: {
    companyId: 'openai',
    voicePitchHz: 420,
    dailyIdleQuotes: ['好提示词胜过千言万语。', '慢思考正在重塑推理边界。', '接上云 API，一分钟就能启动生意！'],
    heartDialogues: [
      '很多普通人第一次用 AI 觉得“不好用”，其实只是没告诉它角色、背景和禁止编造的红线。',
      '算力投入是指数级的，但技术普惠带来的社会生产力释放，最终会远远超过所有人的想象。',
      '你的小工作室成长速度太惊人了——记住，工具越强大，越要把用户体验做到像呼吸一样自然。',
    ],
    favoriteTopic: '通用智能与产品体验',
  },
  anthropic: {
    companyId: 'anthropic',
    voicePitchHz: 350,
    dailyIdleQuotes: ['安全护栏不是束缚，而是信任的基石。', '试试 MCP，像插 USB-C 一样接工具！', '干净语料比盲目堆料更重要。'],
    heartDialogues: [
      '我们写宪章、定 MCP 协议，是因为一旦 AI 开始替企业操作数据库，哪怕 1% 的越权都可能造成灾难。',
      '把“可解释性”做好，就像给黑盒装上透明玻璃——你去 Lab 2 亲手清过毒样本就懂我在担心什么了。',
      '很高兴在行业里遇到真正把用户安全放在赚钱之前的同行，以后合规大单放心交给你！',
    ],
    favoriteTopic: 'AI 安全对齐与 MCP 标准',
  },
  deepmind: {
    companyId: 'deepmind',
    voicePitchHz: 370,
    dailyIdleQuotes: ['AI for Science 才是终极浪漫。', '原生多模态能直接看懂世界。', '下盘棋吗？'],
    heartDialogues: [
      '我从小痴迷国际象棋和神经科学——对我来说，造 AI 最终是为了帮人类解开疾病、能源和材料的科学谜题。',
      '真正的跨模态不是把识别器和文字拼在一起，而是让模型像孩子一样同时用眼睛和耳朵理解世界。',
      '你既有工程落地能力又愿意沉心研究 CS336 底层原理，这种双修特质在这个浮躁时代太稀缺了！',
    ],
    favoriteTopic: '科学智能与多模态',
  },
  meta_hf: {
    companyId: 'meta_hf',
    voicePitchHz: 440,
    dailyIdleQuotes: ['开源权重改变世界！', '下载权重自己跑，数据永不出门。', '这副 AI 眼镜酷不酷？'],
    heartDialogues: [
      '如果最强的 AI 只掌握在两三家闭源公司手里，整个互联网的创新都会被锁死——开源是我们的解药。',
      '就像 Linux 支撑了整个现代互联网一样，开源大模型权重终将成为每个开发者触手可及的公共基建。',
      '看到你也开始在本地显卡上玩转开源权重，甚至准备开源自己的模型，这才是黑客精神的传承！',
    ],
    favoriteTopic: '开源生态与社区共建',
  },
  deepseek: {
    companyId: 'deepseek',
    voicePitchHz: 390,
    dailyIdleQuotes: ['用架构创新把算力成本打下来。', '纯强化学习也能涌现慢思考！', '低调做研究，代码会替我们说话。'],
    heartDialogues: [
      '大家总觉得没有十万张顶配卡就做不出好模型，但 MoE 稀疏激活、MLA 压缩和 GRPO 证明了算法效率同样威力无穷。',
      '开源把 Token 单价打下来之后，不是行业变小了，而是成千上万原本用不起 AI 的普通开发者终于能进场了。',
      '很高兴看到你去 Lab 1 和 Lab 4 亲手验证底层原理——中国年轻一代完全有能力做最硬核的原始创新！',
    ],
    favoriteTopic: '第一性原理与极客效率',
  },
  qwen: {
    companyId: 'qwen',
    voicePitchHz: 400,
    dailyIdleQuotes: ['中文语义与代码全尺寸开源！', '0.5B 到 72B 按需挑选。', '大厂黑马甲配咖啡，效率拉满。'],
    heartDialogues: [
      '中文分词效率直接关系到你的账单成本——词表没做好，同样一段话会多花一倍 Token！',
      '做开源最幸福的事，就是每天醒来看到全球几万个开发者基于你的权重做出你从未想过的暖心应用。',
      '等你的自研模型上线，欢迎一起推动开源社区的繁荣，大家把蛋糕做大才更有意思！',
    ],
    favoriteTopic: '中文开源模型与工程落地',
  },
  kimi: {
    companyId: 'kimi',
    voicePitchHz: 450,
    dailyIdleQuotes: ['把二十万字丢进来，我帮你看。', '长上下文是通往通用记忆的钥匙。', '喝杯手冲歇会儿？'],
    heartDialogues: [
      '人类记忆不是只记住最后两句话——拉长无损上下文窗口，是为了让 AI 真正陪你读完一整本书、记住整个项目。',
      '别小看普通人日常读研报、写论文的痛点，解决一个真实高频的小烦恼，就是伟大的产品起点。',
      '从你身上我看到当年刚从清华出来创业时的那股冲劲，继续保持好奇心吧！',
    ],
    favoriteTopic: '长上下文与个人知识库',
  },
  zhipu: {
    companyId: 'zhipu',
    voicePitchHz: 330,
    dailyIdleQuotes: ['从对话走向真正会干活的 Agent！', '产学研结合才能行稳致远。', '记得给工具调用加权限锁。'],
    heartDialogues: [
      '聊天只是第一幕，真正改变生产力的，是能自己查资料、算报表、操作软件的智能体（Agent）。',
      '给企业交付系统时，稳定、可控、数据合规永远比炫技更重要——这也是为什么私有化部署如此值钱。',
      '看到你通关了 Agent 实战沙盒，你现在已经具备带领一支全栈 AI 工程团队的素养了！',
    ],
    favoriteTopic: '智能体编排与政企落地',
  },
  doubao: {
    companyId: 'doubao',
    voicePitchHz: 395,
    dailyIdleQuotes: ['延迟、成本、体验，一个都不能松懈。', '先跑通最小闭环，再规模化扩张。', '保持平常心，延迟满足。'],
    heartDialogues: [
      '创业最忌讳第一天就重资产豪赌——先用低价弹性 API 验证真实需求，等调用量跨过拐点再建自有算力。',
      '把复杂的 AI 藏在极简的交互后面，让奶奶和小学生都能一秒上手，这才是真正的大众化普及。',
      '你的单位经济账算得越来越透彻了！懂得在云端、本地和交易所之间动态平衡，就已经赢过 90% 的创业者。',
    ],
    favoriteTopic: '大众化产品与极致规模效应',
  },
  xai: {
    companyId: 'xai',
    voicePitchHz: 360,
    dailyIdleQuotes: ['122 天点亮十万卡巨像集群！', '静态权重会过期，实时信息流才是王道！', '电力与散热才是硬核物理极限。'],
    heartDialogues: [
      '别用旧世界的审批思维限制自己——把物理定律当唯一约束，十万张液冷 GPU 也能在四个月内拔地而起。',
      '未来最值钱的不是算力芯片本身，而是能稳定喂饱超算集群的清洁电力和高速互联网络。',
      '哈，看你不仅买了卡还会跨区找绿电、玩算力期货，你骨子里也有点疯狂工程师的基因！',
    ],
    favoriteTopic: '超算工程与第一性物理约束',
  },
  mistral: {
    companyId: 'mistral',
    voicePitchHz: 410,
    dailyIdleQuotes: ['Bonjour！小体积也能打出越级性能。', '数据主权是企业信任的底线。', '优雅的量化就是艺术。'],
    heartDialogues: [
      '不是每家医院、律所都愿意把机密上传到公网——精巧高效的开源小钢炮加 INT4 量化，能完美守护隐私。',
      '欧洲水电数据中心和 AI Act 主权溢价，证明了绿色合规本身就是极强的商业护城河。',
      '很高兴在先锋区结识你！如果你把机柜迁到我们这边跑私有合规大单，利润会让你惊喜的。',
    ],
    favoriteTopic: '端侧量化与欧洲数据主权',
  },
  minimax: {
    companyId: 'minimax',
    voicePitchHz: 430,
    dailyIdleQuotes: ['让每个人都能一键拍出脑海里的电影！', '千万小心 RLHF 拍马屁翻车哦。', '声音里的情感最能打动人心。'],
    heartDialogues: [
      '很多人以为 AI 只是冰冷的办公表格，但当它能唱出温柔的歌、讲出动人的故事，普通人才真正爱上它。',
      '我们在调教拟人语音和对话时踩过无数 Reward Hacking 的坑——奖励函数写偏一毫米，AI 就会疯狂水字数。',
      '你做的 AI 既有硬核技术又有人情味，这正是下一代国民级应用最缺的灵魂！',
    ],
    favoriteTopic: '多模态视听与拟人对齐',
  },
  stepfun: {
    companyId: 'stepfun',
    voicePitchHz: 340,
    dailyIdleQuotes: ['给模型一张草稿纸，难题迎刃而解。', 'AI 正在走进手机和智能汽车座舱。', '慢思考就是测试时计算的魔力。'],
    heartDialogues: [
      '过去大家拼命扩大预训练规模，现在我们发现让模型在回答前多思考几百个 Token（Test-Time Compute），智力能再上一个台阶。',
      '端云协同会让每个人的随身设备都拥有贴身助手，不再需要时刻连着昂贵的大机房。',
      '非常欣赏你在 Lab 4 对 GRPO 的钻研！期待在 Chatbot Arena 榜单上看到你的名字与我们同台竞技！',
    ],
    favoriteTopic: '慢思考推理与端云协同',
  },
};
