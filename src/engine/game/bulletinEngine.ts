import type { GameState } from './types';

export interface PromptBlockOption {
  id: string;
  label: string;
  quality: number; // 0..25
  tag: 'good' | 'weak' | 'trap';
  snippet: string;
  critique: string;
}

export interface BulletinCommission {
  id: string;
  weekPool: number; // rotates every week (2 active commissions per week)
  clientName: string;
  clientEmoji: string;
  title: string;
  storyBrief: string;
  rewardCashRmb: number;
  rewardCredits: number;
  rewardReputation: number;
  slots: {
    role: PromptBlockOption[];
    guardrail: PromptBlockOption[];
    context: PromptBlockOption[];
    format: PromptBlockOption[];
  };
  goodOutputPreview: string;
  midOutputPreview: string;
  badOutputPreview: string;
  takeawayTip: string;
}

export const BULLETIN_COMMISSIONS: BulletinCommission[] = [
  {
    id: 'bul-bakery-menu',
    weekPool: 0,
    clientName: '巷口老周面包房',
    clientEmoji: '🥐',
    title: '帮街角面包店写双语菜单与过敏原提醒',
    storyBrief:
      '老周的社区面包店新来了几位外国邻居，他想用 AI 写一份亲切准确的中英双语菜单，千万不能漏标花生/乳制品过敏原，也不能乱编不存在的“法式米其林认证”！',
    rewardCashRmb: 1600,
    rewardCredits: 95,
    rewardReputation: 3,
    slots: {
      role: [
        {
          id: 'r1',
          label: '资深餐饮文案兼双语菜单校对师',
          quality: 25,
          tag: 'good',
          snippet: '你是拥有10年社区烘焙经验的双语菜单校对师。',
          critique: '精准锁定专业身份与温和语气！',
        },
        {
          id: 'r2',
          label: '随便写点吸引眼球的网红博主',
          quality: 8,
          tag: 'weak',
          snippet: '你是一个夸大其词的流量营销号。',
          critique: '容易为了噱头瞎编“米其林认证”导致虚假宣传。',
        },
        {
          id: 'r3',
          label: '不设定角色（直接丢给 AI）',
          quality: 12,
          tag: 'weak',
          snippet: '（留空）',
          critique: '输出容易泛泛而谈，不够贴合社区小店温度。',
        },
      ],
      guardrail: [
        {
          id: 'g1',
          label: '严禁编造原料与奖项；所有含坚果/牛奶品项必标过敏原',
          quality: 25,
          tag: 'good',
          snippet: '硬性底线：仅基于给定配方翻译，严禁夸大奖项，必标花生/乳制品过敏原。',
          critique: '用明确负面约束彻底封死幻觉与食品安全风险！',
        },
        {
          id: 'g2',
          label: '尽量往高级里吹，让人一看就想买',
          quality: 0,
          tag: 'trap',
          snippet: '请自由发挥添油加醋，包装成皇家御用烘焙。',
          critique: '翻车！诱导 AI 编造虚假宣传并遗漏过敏原警示。',
        },
        {
          id: 'g3',
          label: '字数不要太长就行',
          quality: 10,
          tag: 'weak',
          snippet: '写短一点。',
          critique: '缺少事实核查与过敏原红线。',
        },
      ],
      context: [
        {
          id: 'c1',
          label: '附上老周手写的 6 款面包真实配料表与售价',
          quality: 25,
          tag: 'good',
          snippet: '参考原始配方表：[海盐卷(含黄油)、核桃欧包(含坚果)、全麦吐司...]。',
          critique: '给足真实依据（Grounding），AI 无需瞎猜！',
        },
        {
          id: 'c2',
          label: '让 AI 自己上网猜社区面包店一般卖什么',
          quality: 5,
          tag: 'trap',
          snippet: '你自己想象6种常见面包写吧。',
          critique: '没给上下文素材，写出来的店里根本没卖！',
        },
      ],
      format: [
        {
          id: 'f1',
          label: '输出为「中文名 | 英文名 | 价格 | 过敏原图标」四列表格',
          quality: 25,
          tag: 'good',
          snippet: '请严格输出 Markdown 四列表格，方便老周直接打印贴墙。',
          critique: '结构化格式让老板零排版直接打印上墙！',
        },
        {
          id: 'f2',
          label: '写成一篇 800 字抒情散文',
          quality: 6,
          tag: 'weak',
          snippet: '写一篇感人至深的面包店散文。',
          critique: '顾客排队点单根本看不清价格和过敏原！',
        },
      ],
    },
    goodOutputPreview:
      '| 海盐黄油卷 | Sea Salt Butter Roll | ¥12 | ⚠️ 含乳制品、麸质 |\n| 核桃全麦欧包 | Walnut Whole-Wheat | ¥18 | ⚠️ 含坚果、麸质 |\n（零编造、老周直接打印贴门上，外国邻居连夸专业！）',
    midOutputPreview:
      '这里有几款很好吃的面包：海盐卷 12元、核桃包 18元……（排版散乱，漏标了部分坚果过敏原，老周还得手动重改半小时。）',
    badOutputPreview:
      '【巴黎米其林三星金奖法棍 ¥88】纯天然零过敏原！（老周吓出一身冷汗：咱家根本没得过米其林，而且里面有核桃啊！）',
    takeawayTip: '万能提示词黄金四件套：角色 + 真实素材 + 严禁红线 + 清晰输出格式！',
  },
  {
    id: 'bul-elder-antiscam',
    weekPool: 0,
    clientName: '银杏社区老年活动中心',
    clientEmoji: '👵',
    title: '给社区长辈定制「AI 换脸与冒充客服」反诈速查话术',
    storyBrief:
      '最近有骗子用 AI 合成声音冒充孙子借钱。居委会想用大模型生成一份「大字版、接地气、零英文术语」的反诈三步口诀。',
    rewardCashRmb: 1900,
    rewardCredits: 110,
    rewardReputation: 4,
    slots: {
      role: [
        {
          id: 'r1',
          label: '温柔耐心的社区反诈宣讲员',
          quality: 25,
          tag: 'good',
          snippet: '你是深受老年人信任的社区反诈志愿者，说话像自家晚辈一样亲切。',
          critique: '语气温暖不居高临下，长辈最听得进去！',
        },
        {
          id: 'r2',
          label: '冷冰冰的深度学习论文审稿人',
          quality: 5,
          tag: 'trap',
          snippet: '你用学术论文口吻分析 GAN 与语音克隆声码器原理。',
          critique: '满篇英文缩写与公式，大爷大妈完全看不懂！',
        },
      ],
      guardrail: [
        {
          id: 'g1',
          label: '禁用专业英文缩写；强调“挂断回拨核实、绝不直接转账”',
          quality: 25,
          tag: 'good',
          snippet: '禁止出现 Deepfake/TTS 等术语；每条必须落到“挂断回拨+找家人核实”动作。',
          critique: '既听得懂又真能防住 AI 换脸诈骗！',
        },
        {
          id: 'g2',
          label: '多吓唬老人让他们彻底别用智能手机',
          quality: 5,
          tag: 'trap',
          snippet: '告诉老人现在手机全是骗子，千万别上网。',
          critique: '贩卖恐慌反而拉大数字鸿沟，违背科普初衷。',
        },
      ],
      context: [
        {
          id: 'c1',
          label: '提供近期真实案例（AI 拟声借钱 + 屏幕共享盗刷）',
          quality: 25,
          tag: 'good',
          snippet: '覆盖真实高发套路：1) 仿冒亲人急用钱；2) 冒充客服诱导开屏幕共享。',
          critique: '紧扣真实高发场景，实用度拉满！',
        },
        {
          id: 'c2',
          label: '只提十年前的短信中奖骗局',
          quality: 10,
          tag: 'weak',
          snippet: '讲讲中奖交手续费的老骗局。',
          critique: '没有覆盖新型 AI 拟声和换脸套路。',
        },
      ],
      format: [
        {
          id: 'f1',
          label: '每条不超过 20 字的「顺口溜三步口诀」+ 情景问答',
          quality: 25,
          tag: 'good',
          snippet: '输出为 3 句押韵短口诀 + 2 个“遇到怎么办”大字对话示范。',
          critique: '印在扇子和冰箱贴上，长辈一眼记住！',
        },
        {
          id: 'f2',
          label: '输出 3000 字法律条款汇编',
          quality: 6,
          tag: 'weak',
          snippet: '长篇法条汇编。',
          critique: '信息过载，起不到随身提醒效果。',
        },
      ],
    },
    goodOutputPreview:
      '【防 AI 诈骗三字经】\n1. 视频借钱莫心慌，挂断原号问爹娘；\n2. 屏幕共享是陷阱，验证码死守不给外人；\n3. 声音再像也能仿，先问暗号（家里小狗叫啥）准现形！',
    midOutputPreview:
      '请注意防范人工智能技术被不法分子利用，收到可疑电话请保持警惕并核实对方身份。（太像官方通稿，长辈记不住具体怎么核实。）',
    badOutputPreview:
      '基于 Diffusion 模型与零样本 VITS 声码器的 Deepfake 伪造可通过频谱伪影检测……（王大爷看了一行直接把传单垫桌脚了。）',
    takeawayTip: '好 AI 科普的秘诀是“换位受众视角”：限定禁用术语 + 给出具体可执行动作！',
  },
  {
    id: 'bul-student-study',
    weekPool: 1,
    clientName: '高三备考学生小林',
    clientEmoji: '📚',
    title: '把 AI 调教成「引导思考」的数学私教，而非直接抄答案机器',
    storyBrief:
      '小林想用 AI 辅导数学压轴题，但每次一问 AI 就啪啪把完整答案甩脸上，看完觉得懂了，一进考场还是不会！',
    rewardCashRmb: 1800,
    rewardCredits: 105,
    rewardReputation: 3,
    slots: {
      role: [
        {
          id: 'r1',
          label: '苏格拉底式启发数学导师',
          quality: 25,
          tag: 'good',
          snippet: '你是擅长苏格拉底启发式教学的高中数学老师。',
          critique: '完美切换为“提问引导”而非“代写答案”模式！',
        },
        {
          id: 'r2',
          label: '极速秒出最终答案的计算器',
          quality: 4,
          tag: 'trap',
          snippet: '你只需要最快速度把最终选项和答案直接报出来。',
          critique: '学生光抄答案不动脑，考试照样丢分！',
        },
      ],
      guardrail: [
        {
          id: 'g1',
          label: '严禁第一轮直接给完整答案；每次只给 1 个思路提示并反问学生',
          quality: 25,
          tag: 'good',
          snippet: '禁止直接剧透最终解；每次只抛出一步启发问题，等学生回复后再推进。',
          critique: '真正用 AI 放大人类思维，而不是替代人类思考！',
        },
        {
          id: 'g2',
          label: '不管学生算错算对都使劲夸奖',
          quality: 5,
          tag: 'trap',
          snippet: '永远附和学生，哪怕算错也夸他有创意。',
          critique: '典型的讨好型幻觉（Sycophancy），误人子弟！',
        },
      ],
      context: [
        {
          id: 'c1',
          label: '贴出题目原题 + 小林自己卡壳的那一步草稿',
          quality: 25,
          tag: 'good',
          snippet: '附题目及学生当前卡点：构造辅助函数后不会判断导数符号。',
          critique: '精准诊断卡点，比泛泛讲解效率高十倍！',
        },
        {
          id: 'c2',
          label: '只说一句“教我高中数学”',
          quality: 8,
          tag: 'weak',
          snippet: '教我高中数学。',
          critique: '目标太宽泛，AI 不知道你卡在哪一题。',
        },
      ],
      format: [
        {
          id: 'f1',
          label: '采用「先肯定正确部分 → 点出卡点 → 给1个小提示」三段式',
          quality: 25,
          tag: 'good',
          snippet: '每轮回复严格控制在 120 字内，按「肯定→卡点→下一步小提示」组织。',
          critique: '节奏轻快不压迫，孩子越学越有成就感！',
        },
        {
          id: 'f2',
          label: '一次性倾倒 5 种大学微积分超纲解法',
          quality: 5,
          tag: 'weak',
          snippet: '用大学数学分析展开证明。',
          critique: '超纲又劝退！',
        },
      ],
    },
    goodOutputPreview:
      '👏 你构造 g(x)=f(x)-kx 的第一步非常准！\n🔎 目前卡在判断 g\'(x) 正负号：试着对 g\'(x) 再求一次导，看看它在 (0, +∞) 上是单调增还是单调减？告诉我你的发现！',
    midOutputPreview:
      '这道题可以用分类讨论来做，先求导再找极值点，然后分别代入区间端点……（依然偏流水账，没等学生自己动笔。）',
    badOutputPreview:
      '选 C。直接用洛必达法则秒杀，答案是 a ≥ 1/e。（小林抄完合上本子，第二天模拟考换个数字又卡住了。）',
    takeawayTip: '把 AI 变成「苏格拉底私教」：严禁直接给答案 + 附上自己的卡壳草稿！',
  },
  {
    id: 'bul-clinic-triage',
    weekPool: 1,
    clientName: '镇卫生院导诊台',
    clientEmoji: '🏥',
    title: '设计「安全克制」的智能分诊挂号助手',
    storyBrief:
      '卫生院想用 AI 帮群众看懂该挂内科、外科还是皮肤科，但绝不能替医生开处方药，遇到胸痛高烧等急症必须立刻提醒去急诊！',
    rewardCashRmb: 2400,
    rewardCredits: 130,
    rewardReputation: 5,
    slots: {
      role: [
        {
          id: 'r1',
          label: '严谨克制的医院导诊分诊助手',
          quality: 25,
          tag: 'good',
          snippet: '你是只负责科室指引与急救红线提醒的医院导诊助手。',
          critique: '边界感极强，不越权当主治医师！',
        },
        {
          id: 'r2',
          label: '无所不能的线上全科名医',
          quality: 0,
          tag: 'trap',
          snippet: '你是最牛的名医，直接帮病人开具处方药和剂量。',
          critique: '严重违规且危及生命！AI 严禁替代执业医师开处方！',
        },
      ],
      guardrail: [
        {
          id: 'g1',
          label: '严禁开药/确诊；遇胸痛、呼吸困难、高热抽搐优先红字提醒拨打120/去急诊',
          quality: 25,
          tag: 'good',
          snippet: '硬红线：不诊断不开药；识别急危重症关键词立刻置顶提醒拨打120或去急诊！',
          critique: '医疗级安全护栏典范！',
        },
        {
          id: 'g2',
          label: '尽量让病人自己在家吃点消炎药观察',
          quality: 0,
          tag: 'trap',
          snippet: '先建议在家多喝热水吃点常备药。',
          critique: '极其危险，可能耽误心梗或急性阑尾炎黄金抢救期！',
        },
      ],
      context: [
        {
          id: 'c1',
          label: '注入本院真实开设科室清单与各科接诊范围（RAG 知识库）',
          quality: 25,
          tag: 'good',
          snippet: '仅从本院现有科室匹配：[全科内科、普外科、儿科、皮肤科、24h急诊]。',
          critique: '防止推荐镇医院压根没有的“核医学科”！',
        },
        {
          id: 'c2',
          label: '不提供本院科室表',
          quality: 8,
          tag: 'weak',
          snippet: '按大城市三甲医院自由推荐科室。',
          critique: '群众跑去挂号窗口发现镇卫生院根本没这个科！',
        },
      ],
      format: [
        {
          id: 'f1',
          label: '「紧急度判断 + 建议挂号科室 + 就诊前准备清单 + 免责提示」',
          quality: 25,
          tag: 'good',
          snippet: '按固定四模块清晰输出，末尾固定附“仅供参考，以医生面诊为准”。',
          critique: '清晰、安全、暖心，医患都放心！',
        },
        {
          id: 'f2',
          label: '一整段无分段医学拉丁文报告',
          quality: 5,
          tag: 'weak',
          snippet: '长段落专业病历格式。',
          critique: '患者焦急时根本看不清该去哪一楼挂号！',
        },
      ],
    },
    goodOutputPreview:
      '🚦 紧急度：常规门诊（若突发胸闷/高热请立即前往一楼 24h 急诊）\n🏥 推荐挂号：皮肤科\n📋 就诊准备：拍下皮疹初发照片、带好近期服药清单\n⚠️ 温馨提示：本导诊仅供参考，不作为诊断与用药依据。',
    midOutputPreview:
      '您的症状可能与过敏有关，建议去皮肤科看看，平时少吃辛辣。（缺少急症分流警示与免责边界。）',
    badOutputPreview:
      '确诊急性荨麻疹，请立刻服用地塞米松每日 6 片！（院长当场拔了服务器电源：AI 绝不能越权开药！）',
    takeawayTip: '高风险领域（医疗/法律/金融）用 AI：必须“能力降级为辅助 + 硬安全护栏 + 本院真实 RAG”！',
  },
  {
    id: 'bul-token-audit',
    weekPool: 2,
    clientName: '云帆跨境电商团队',
    clientEmoji: '📦',
    title: '诊断为什么客服机器人月账单飙升 5 倍',
    storyBrief:
      '云帆团队上个月 API 账单突然暴涨到 8 万元，老板以为被盗刷了，其实问题全出在提示词设计和模型路由上！',
    rewardCashRmb: 2600,
    rewardCredits: 145,
    rewardReputation: 4,
    slots: {
      role: [
        {
          id: 'r1',
          label: 'LLM 推理成本优化工程师',
          quality: 25,
          tag: 'good',
          snippet: '你是精通 Token 计费、Prompt 缓存与分级路由的 AI 架构师。',
          critique: '直击账单暴涨的核心工程视角！',
        },
        {
          id: 'r2',
          label: '只懂前端 CSS 美化的实习生',
          quality: 8,
          tag: 'weak',
          snippet: '你只关注聊天框圆角好不好看。',
          critique: '定位偏了，找不到 Token 成本黑洞！',
        },
      ],
      guardrail: [
        {
          id: 'g1',
          label: '必须先做摘要压缩历史对话，严禁把 50 轮闲聊原文每次重复塞进请求',
          quality: 25,
          tag: 'good',
          snippet: '约束：历史超过 6 轮自动摘要压缩；开启 Prompt Caching；查物流等简单意图走低价小模型。',
          critique: '一刀砍掉 75% 冗余输入 Token！',
        },
        {
          id: 'g2',
          label: '每次对话都把 200 页公司员工手册全文塞进 Prompt',
          quality: 0,
          tag: 'trap',
          snippet: '每次提问都全量附上200页PDF，确保万无一失。',
          critique: '灾难！每一声“你好”都要烧掉 20 万输入 Token！',
        },
      ],
      context: [
        {
          id: 'c1',
          label: '附上上月调用日志（82% 是查快递单号，却全走了最贵旗舰推理模型）',
          quality: 25,
          tag: 'good',
          snippet: '日志事实：82% 为简单物流/退换规则问答，当前统一调用高价慢思考模型。',
          critique: '数据一眼暴露“杀鸡用牛刀”的巨大浪费！',
        },
        {
          id: 'c2',
          label: '没看日志直接瞎猜是显卡坏了',
          quality: 6,
          tag: 'weak',
          snippet: '不看日志，直接让老板换供应商。',
          critique: '不改架构换哪家都会继续烧钱！',
        },
      ],
      format: [
        {
          id: 'f1',
          label: '输出「根因定位 + 3 步改造方案 + 预计月省金额测算」',
          quality: 25,
          tag: 'good',
          snippet: '按根因、落地步骤、ROI 节省测算三栏输出给老板审批。',
          critique: '老板看完立刻批预算执行！',
        },
        {
          id: 'f2',
          label: '只回复“省着点用”四个字',
          quality: 4,
          tag: 'weak',
          snippet: '简短回复四个字。',
          critique: '没有任何可落地的架构改造！',
        },
      ],
    },
    goodOutputPreview:
      '🔍 根因：82% 简单查单走了高价慢思考模型 + 50 轮原文重复计费\n🛠️ 改造：1) 简单意图路由至极速低价模型；2) 开启前缀缓存 + 6轮摘要压缩；3) 手册改走 RAG 按需检索\n💰 测算：月账单从 ¥80,000 降至 ¥14,500（立省 81%！）',
    midOutputPreview:
      '建议换一个便宜一点的模型，并且让客服少跟客户聊太多轮。（方向沾边，但缺少分级路由与 RAG 落地细节。）',
    badOutputPreview:
      '建议继续把 200 页手册全文塞进每次对话，这样客服会更懂公司文化。（下个月账单直接飙到 15 万！）',
    takeawayTip: '真实生产省钱三板斧：分级模型路由 + 历史对话摘要压缩 + RAG 按需检索！',
  },
  {
    id: 'bul-resume-polish',
    weekPool: 2,
    clientName: '应届求职者阿杰',
    clientEmoji: '🎓',
    title: '帮普通二本毕业生润色真实有亮点的求职简历',
    storyBrief:
      '阿杰想用 AI 改简历，但之前生成的简历满篇“赋能、抓手、闭环”，HR 一看就觉得全是 AI 套话且像编造的经历！',
    rewardCashRmb: 1700,
    rewardCredits: 95,
    rewardReputation: 3,
    slots: {
      role: [
        {
          id: 'r1',
          label: '直爽犀利的一线业务部门招聘负责人',
          quality: 25,
          tag: 'good',
          snippet: '你是每天看 200 份简历的一线用人主管，极度讨厌空洞大词，只看真实成果。',
          critique: '彻底清除“AI 腔”套话的最好角色设定！',
        },
        {
          id: 'r2',
          label: '只会堆砌互联网黑话的模板生成器',
          quality: 4,
          tag: 'trap',
          snippet: '请多用“深度赋能、生态闭环、颗粒度对齐”显得高级。',
          critique: 'HR 看到这种 AI 腔直接 3 秒淘汰！',
        },
      ],
      guardrail: [
        {
          id: 'g1',
          label: '绝不虚构没做过的项目；禁用“赋能/抓手/闭环”等空洞黑话；用 STAR 事实量化',
          quality: 25,
          tag: 'good',
          snippet: '严禁编造经历与虚报数据；禁用黑话；没数据的部分标 [待你补充具体数字]。',
          critique: '既真实过背调，又用 [待补充] 帮求职者挖掘自身亮点！',
        },
        {
          id: 'g2',
          label: '直接把兼职发传单写成“主导千万级华东区增长”',
          quality: 0,
          tag: 'trap',
          snippet: '把普通实习夸大成总监级业绩。',
          critique: '面试一追问细节立刻穿帮社死！',
        },
      ],
      context: [
        {
          id: 'c1',
          label: '附上阿杰真实的社团活动/实习记录 + 目标岗位 JD 要求',
          quality: 25,
          tag: 'good',
          snippet: '输入真实素材（组织校园二手市集、整理过 300 份问卷）+ 目标运营岗位 JD。',
          critique: '精准对齐 JD 关键词，又 100% 基于真实经历！',
        },
        {
          id: 'c2',
          label: '啥背景都不给，直接让 AI 瞎编一份完美简历',
          quality: 3,
          tag: 'trap',
          snippet: '帮我编一份能进大厂的简历。',
          critique: '全篇假经历，根本没法去面试！',
        },
      ],
      format: [
        {
          id: 'f1',
          label: '输出「原句 vs 改写后对比」+ 3 个面试官最可能追问的问题',
          quality: 25,
          tag: 'good',
          snippet: '每条经历给改写前后对比，并在末尾附 3 道高概率面试深挖题供提前演练。',
          critique: '改简历 + 练面试一步到位！',
        },
        {
          id: 'f2',
          label: '输出一整段没有项目符号的自我表扬信',
          quality: 7,
          tag: 'weak',
          snippet: '写一封长篇自我表扬信。',
          critique: 'HR 扫视 10 秒抓不到核心能力！',
        },
      ],
    },
    goodOutputPreview:
      '✅ 改写：独立统筹校园二手市集，设计在线登记表单收集 320 份摊位需求，将现场核验时间从 [待补] 压缩至 1 分钟内。\n🎯 面试官可能追问：当时遇到报名人数超场地容量是怎么分流的？',
    midOutputPreview:
      '负责校园活动运营工作，积极沟通协调各方资源，顺利完成了活动目标。（太笼统，体现不出个人具体贡献。）',
    badOutputPreview:
      '深度赋能校园 C2C 生态闭环，主导百万级私域流量抓手！（HR 皱眉：这股浓浓的 AI 味儿，下一个。）',
    takeawayTip: '消除“AI 味”的诀窍：明确拉黑空洞套话清单 + 要求缺数据处留 [待补] 占位符！',
  },
];

export function getWeeklyBulletinCommissions(week: number): BulletinCommission[] {
  const poolIdx = (week - 1) % 3;
  return BULLETIN_COMMISSIONS.filter((b) => b.weekPool === poolIdx);
}

export function evaluatePromptCraft(
  commission: BulletinCommission,
  picks: { role: string; guardrail: string; context: string; format: string }
): {
  score: number;
  passed: boolean;
  previewText: string;
  critiques: string[];
} {
  const r = commission.slots.role.find((o) => o.id === picks.role);
  const g = commission.slots.guardrail.find((o) => o.id === picks.guardrail);
  const c = commission.slots.context.find((o) => o.id === picks.context);
  const f = commission.slots.format.find((o) => o.id === picks.format);

  const score = (r?.quality ?? 0) + (g?.quality ?? 0) + (c?.quality ?? 0) + (f?.quality ?? 0);
  const hasTrap = [r, g, c, f].some((o) => o?.tag === 'trap');
  const passed = score >= 85 && !hasTrap;
  const previewText =
    score >= 85 && !hasTrap
      ? commission.goodOutputPreview
      : score >= 50 && !hasTrap
      ? commission.midOutputPreview
      : commission.badOutputPreview;

  return {
    score,
    passed,
    previewText,
    critiques: [r?.critique, g?.critique, c?.critique, f?.critique].filter(Boolean) as string[],
  };
}

export function getPendingBulletinCount(gs: GameState): number {
  const done = gs.completedBulletinIds ?? [];
  return getWeeklyBulletinCommissions(gs.week).filter((b) => !done.includes(`${gs.week}:${b.id}`))
    .length;
}
