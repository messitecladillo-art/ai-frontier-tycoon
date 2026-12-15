import type { CompanyId } from '@/engine/game/types';

export interface HqExhibitDef {
  id: string;
  companyId: CompanyId;
  hallTitle: string;
  cityTag: string;
  /** Hotspot center on 640x360 canvas */
  x: number;
  y: number;
  rx: number;
  ry: number;
  tagLabel: string;
  title: string;
  subtitle: string;
  trivia: string;
  realWorldTakeaway: string;
  codexId: string;
  rewardCredits: number;
}

export const HQ_EXHIBITS: Record<CompanyId, HqExhibitDef> = {
  nvidia: {
    id: 'exhibit-nvidia-gb200',
    companyId: 'nvidia',
    hallTitle: '圣克拉拉 · GTC 液冷算力圣殿',
    cityTag: 'Santa Clara · CUDA & NVLink',
    x: 226,
    y: 238,
    rx: 46,
    ry: 32,
    tagLabel: '⚡ 瞻仰 GB200 液冷机柜 & 皮衣展柜',
    title: 'GB200 NVL72 液冷超算机柜 & 老黄招牌皮衣',
    subtitle: '72 颗 Blackwell GPU 通过 NVLink 织成一整块巨型大脑',
    trivia:
      '现代顶级大模型单卡根本装不下！NVLink 高速铜缆与全液冷排把整排机柜连成“一台超级 GPU”，让张量并行通信延迟压到微秒级，这也是为什么老黄常说“买得越多，省得越多”。',
    realWorldTakeaway:
      '选购显卡跑本地模型时，显存容量 (VRAM) 和显存带宽 (GB/s) 往往比单纯看核心频率更决定推理速度！',
    codexId: 'vram_kvcache',
    rewardCredits: 35,
  },
  openai: {
    id: 'exhibit-openai-stargate',
    companyId: 'openai',
    hallTitle: '旧金山 · 先锋大厦星门 Loft',
    cityTag: 'San Francisco · Stargate & Reasoning',
    x: 320,
    y: 236,
    rx: 50,
    ry: 32,
    tagLabel: '🌀 观察星门推理环与思维树白板',
    title: 'Stargate 星门神经网络环 & 测试时计算白板',
    subtitle: '从快思考直觉（System 1）迈向慢思考推理（System 2）',
    trivia:
      '过去大模型像“脱口秀演员”一口气蹦出答案；而推理模型会在吐出最终回答前，偷偷在草稿纸里推演、验算甚至自我推翻重来——这就是“测试时计算（Test-Time Compute）”的秘密。',
    realWorldTakeaway:
      '做复杂数学、代码或逻辑规划时，让模型“分步骤先列大纲再验证”，准确率通常比直接要答案高出一大截！',
    codexId: 'grpo_ttc',
    rewardCredits: 35,
  },
  anthropic: {
    id: 'exhibit-anthropic-charter',
    companyId: 'anthropic',
    hallTitle: '旧金山 · 宪法对齐书房',
    cityTag: 'San Francisco · Constitutional AI',
    x: 244,
    y: 238,
    rx: 46,
    ry: 32,
    tagLabel: '📜 翻阅宪法安全护栏棱镜台',
    title: 'Constitutional AI 宪法原则书架 & 安全护栏棱镜',
    subtitle: '与其靠人海战术逐条纠错，不如教模型用清晰原则自我审视',
    trivia:
      'Anthropic 把“有帮助、诚实、无害（HHH）”写进明文宪法，让 AI 自己按准则批评并改写草稿（RLAIF），同时用机械可解释性去像做脑部核磁共振一样透视神经网络内部激活特征。',
    realWorldTakeaway:
      '给企业部署 AI 客服或 Agent 时，一定要把“允许做什么、禁止做什么”写进 System Prompt 并加输出审计防线！',
    codexId: 'sft_rlhf',
    rewardCredits: 35,
  },
  deepmind: {
    id: 'exhibit-deepmind-alphafold',
    companyId: 'deepmind',
    hallTitle: '伦敦国王十字 · 科学殿堂中庭',
    cityTag: 'London · AlphaGo & AlphaFold',
    x: 242,
    y: 238,
    rx: 52,
    ry: 32,
    tagLabel: '🧬 端详 AlphaFold 蛋白全息 & 围棋盘',
    title: 'AlphaFold 3D 蛋白折叠全息柱 & 第 37 手围棋盘',
    subtitle: '从攻克人类千年棋艺，到预测地球上 2 亿种蛋白质三维结构',
    trivia:
      '2016 年第 37 手震惊世界棋坛，证明强化学习与蒙特卡洛树搜索能跳出人类既有定式；几年后，同一支团队把这套科学探索精神带进生命科学，摘下诺贝尔化学奖。',
    realWorldTakeaway:
      'AI 不只会聊天写文案，它在生物医药、新材料发现、天气预报等 AI for Science 领域正在加速基础科学突破！',
    codexId: 'attention',
    rewardCredits: 35,
  },
  meta_hf: {
    id: 'exhibit-meta-llama',
    companyId: 'meta_hf',
    hallTitle: '门洛帕克 · 开源黑客车库实验室',
    cityTag: 'Menlo Park · Open Weights & Llama',
    x: 248,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '🦙 检视开源羊驼墙与透明机架',
    title: 'Llama 开源权重马赛克墙 & 开放硬件实验台',
    subtitle: '把顶级模型权重交到全世界每一位开发者和研究者手里',
    trivia:
      '开源权重引爆了全球微调、量化（GGUF/AWQ）与端侧部署生态——哪怕只有一台普通笔记本，也能借助开源社区的接力优化跑起属于自己的私有 AI 助手。',
    realWorldTakeaway:
      '涉及个人隐私笔记或公司内部机密文档时，用开源权重 + 本地运行工具（如 Ollama）可以做到 100% 数据不出本机！',
    codexId: 'local_ollama',
    rewardCredits: 35,
  },
  deepseek: {
    id: 'exhibit-deepseek-moe',
    companyId: 'deepseek',
    hallTitle: '杭州西湖 · 江南墨韵智算厅',
    cityTag: 'Hangzhou · MoE & FP8 Efficiency',
    x: 244,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '🍵 品龙井茶观 MoE 水墨路由大屏',
    title: 'MoE 稀疏专家水墨流大屏 & 西湖龙井茶席',
    subtitle: '每次推理只唤醒最对口的少数专家，把算力效率榨到极致',
    trivia:
      '传统稠密模型回答“1+1 等于几”也要动用全部几百亿参数；而混合专家架构（MoE）+ MLA 显存压缩 + FP8 混合精度，让开源推理模型以极低成本打平闭源旗舰，震撼全球硅谷。',
    realWorldTakeaway:
      '评估 AI 产品性价比时，看每百万 Token 价格与缓存命中折扣，架构创新能把调用成本打掉一个数量级！',
    codexId: 'deepseek_moe',
    rewardCredits: 35,
  },
  qwen: {
    id: 'exhibit-qwen-cloud',
    companyId: 'qwen',
    hallTitle: '杭州云谷 · 通义开源殿堂',
    cityTag: 'Hangzhou · Qwen Open Ecosystem',
    x: 246,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '🌐 转动通义全尺寸开源星轨仪',
    title: '通义全尺寸模型族星轨地球仪（0.5B → 旗舰级）',
    subtitle: '小到手机端侧、大到云端代码与多模态全栈覆盖',
    trivia:
      '一个成熟的开源模型家族不会只做巨无霸：0.5B/3B 塞进手机和树莓派，7B/14B 跑在消费级显卡，72B+ 支撑云端复杂推理，让每一种硬件都能找到最合身的模型尺寸。',
    realWorldTakeaway:
      '日常使用别迷信“参数越大越好”，根据任务选对尺寸（简单摘要用小模型快又省，复杂工程再上旗舰）才是高手！',
    codexId: 'open_vs_closed',
    rewardCredits: 35,
  },
  kimi: {
    id: 'exhibit-kimi-moon-library',
    companyId: 'kimi',
    hallTitle: '北京知春路 · 月之暗面星空天文馆',
    cityTag: 'Beijing · 2M-Token Context Observatory',
    x: 244,
    y: 238,
    rx: 50,
    ry: 32,
    tagLabel: '🌙 仰望 200 万字星河记忆书架',
    title: '200 万汉字超长上下文星河书架 & 黄铜天文望远镜',
    subtitle: '像把整座图书馆摊开在桌面上，瞬间大海捞针',
    trivia:
      '早期模型上下文只有几千字，聊长了就会“失忆”；通过长序列注意力优化与 KV Cache 管理，现代模型能一次读完几本财报或整套代码库，精准定位关键条款。',
    realWorldTakeaway:
      '丢长合同/论文给 AI 审阅时，明确告诉它“引用原文页码/段落并标出存疑处”，能极大降低长文幻觉漏看！',
    codexId: 'context_window',
    rewardCredits: 35,
  },
  zhipu: {
    id: 'exhibit-zhipu-autoglm',
    companyId: 'zhipu',
    hallTitle: '北京清华园 · 智谱学术穹顶馆',
    cityTag: 'Beijing · GLM & AutoGLM Agents',
    x: 244,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '📱 体验 AutoGLM 终端智能体测试架',
    title: 'GLM 学术推导黑板 & AutoGLM 跨屏操作测试架',
    subtitle: '让 AI 从“只动嘴说建议”进化为“看懂屏幕帮你点完操作”',
    trivia:
      'GUI Agent 通过视觉识别手机或电脑屏幕按钮、规划多步操作并执行点击输入，把订票、填表、跨软件协作连成闭环——同时每一步涉及支付和隐私时必须交由人类确认授权。',
    realWorldTakeaway:
      '使用能够操作电脑/手机的 AI Agent 时，务必开启“敏感操作二次确认”护栏，绝不把支付密码交给自动化脚本！',
    codexId: 'react_agent',
    rewardCredits: 35,
  },
  doubao: {
    id: 'exhibit-doubao-volcano',
    companyId: 'doubao',
    hallTitle: '北京中关村 · 火山引擎多模态工坊',
    cityTag: 'Beijing · Multimodal & Realtime Voice',
    x: 246,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '🌋 观测火山棱镜核心与实时波形墙',
    title: '火山多模态棱镜核心 & 实时语音/生图工坊',
    subtitle: '把语音、图像、视频和亿级并发低延迟推理装进国民日常',
    trivia:
      '要让数亿普通人像刷短视频一样零门槛用上 AI，背后需要极致的高并发推理调度、秒级实时语音交互和极低单次调用成本——工程普及与算法突破同样决定胜负。',
    realWorldTakeaway:
      '把 AI 当成随身外语陪练或语音速记员，是零基础大众最快感受到 AI 提效的日常入口之一！',
    codexId: 'multimodal',
    rewardCredits: 35,
  },
  xai: {
    id: 'exhibit-xai-colossus',
    companyId: 'xai',
    hallTitle: '孟菲斯 · 巨人十万卡火星工厂',
    cityTag: 'Memphis · Colossus 100K+ Cluster',
    x: 246,
    y: 238,
    rx: 50,
    ry: 32,
    tagLabel: '🚀 考察巨人超算图腾 & 星舰模型',
    title: 'Colossus 十万卡超级集群图腾 & 不锈钢星舰模型',
    subtitle: '用第一性原理把数月基建工期压缩成极限工程冲刺',
    trivia:
      '当 GPU 集群扩展到十万卡规模，最大瓶颈不再只是芯片，而是变电站电力供给、巨型液冷散热与全光网络拓扑——算力的尽头实实在在连着物理世界的能源工程。',
    realWorldTakeaway:
      '看懂 AI 产业趋势不能只看软件新闻，还要关注电力基础设施、液冷散热与数据中心能耗等硬约束！',
    codexId: 'chinchilla',
    rewardCredits: 35,
  },
  mistral: {
    id: 'exhibit-mistral-atelier',
    companyId: 'mistral',
    hallTitle: '巴黎左岸 · 奥斯曼拱窗精品工坊',
    cityTag: 'Paris · Lean Open-Weight Craft',
    x: 246,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '🥐 逛巴黎浓缩咖啡吧 & 端侧小模型台',
    title: '左岸意式咖啡角 & 极致精简高能效小模型工作站',
    subtitle: '小团队、少参数也能凭借精妙架构与数据质量跑出惊人速度',
    trivia:
      'Mistral 证明了“小而美”的力量：通过滑动窗口注意力（SWA）与稀疏专家（Mixtral），用精悍的模型体积就能在端侧和欧洲合规私有云里飞速响应。',
    realWorldTakeaway:
      '在自己电脑跑离线 AI 时，优先选参数精简、量化友好的高效模型，响应速度和体验往往完胜硬塞超大卡顿模型！',
    codexId: 'quantization',
    rewardCredits: 35,
  },
  minimax: {
    id: 'exhibit-minimax-stage',
    companyId: 'minimax',
    hallTitle: '上海徐汇 · 霓虹声画多模态舞台',
    cityTag: 'Shanghai · Speech, Music & Hailuo Video',
    x: 246,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '🎙️ 试看声纹均衡器 & 海螺视频分镜墙',
    title: '高拟真语音合成舞台 & 海螺视频时空分镜墙',
    subtitle: 'AI 不仅能读懂文字，还能谱曲、演戏、开口说话并生成电影镜头',
    trivia:
      '只需 3 秒参考音频，现代零样本语音模型就能克隆出极像真人的音色与语气；这让有声书和影视配音效率暴涨，但也意味着“只凭声音转账”的时代已经彻底结束！',
    realWorldTakeaway:
      '接到疑似熟人/家人急催转账的语音或视频电话，务必挂断并用事先约定的家庭暗语回拨核实！',
    codexId: 'voice_cloning',
    rewardCredits: 35,
  },
  stepfun: {
    id: 'exhibit-stepfun-observatory',
    companyId: 'stepfun',
    hallTitle: '上海张江 · 星辰观测穹顶厅',
    cityTag: 'Shanghai · Multimodal World Observatory',
    x: 246,
    y: 238,
    rx: 48,
    ry: 32,
    tagLabel: '✨ 凝视多模态星象仪全息台',
    title: '多模态理解与生成一体星象仪',
    subtitle: '打通看图、听声、推理与视频生成的统一世界模型探索',
    trivia:
      '人类并不是把眼睛、耳朵和语言拆成 4 个孤立大脑来思考的；原生多模态大模型试图把文字、图像、语音、视频统一编码进同一个 Token 空间，向“理解物理常识的世界模型”迈进。',
    realWorldTakeaway:
      '遇到不懂的说明书、电路板或外语菜单，直接拍照发给多模态 AI 提问，往往比打字描述准确十倍！',
    codexId: 'dit_world_model',
    rewardCredits: 35,
  },
};
