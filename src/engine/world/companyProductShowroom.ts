import type { CompanyId } from '@/engine/game/types';

export interface ProductShowcaseItem {
  id: string;
  name: string;
  category: string;
  releaseEra: string;
  tagline: string;
  plainIntro: string;
  specs: Array<{ label: string; value: string }>;
  useCases: string[];
  watchOut: string;
}

export type ShowroomDemoKind =
  | 'nvidia_gpu_rig'
  | 'openai_reasoning_slider'
  | 'anthropic_constitutional_guard'
  | 'deepmind_alphafold_viewer'
  | 'meta_local_privacy'
  | 'deepseek_moe_router'
  | 'qwen_size_matcher'
  | 'kimi_needle_haystack'
  | 'zhipu_autoglm_stepper'
  | 'doubao_duplex_voice'
  | 'xai_colossus_power'
  | 'mistral_swa_memory'
  | 'minimax_hailuo_director'
  | 'stepfun_multimodal_tokens';

export interface CompanyProductShowroom {
  companyId: CompanyId;
  showroomTitle: string;
  positioning: string;
  businessModelTag: string;
  accentColor: string;
  demoKind: ShowroomDemoKind;
  demoTitle: string;
  demoSubtitle: string;
  products: ProductShowcaseItem[];
}

export const COMPANY_PRODUCT_SHOWROOMS: Record<CompanyId, CompanyProductShowroom> = {
  nvidia: {
    companyId: 'nvidia',
    showroomTitle: 'NVIDIA 绿厂 · 全栈算力硬件与 CUDA 生态展厅',
    positioning: '全球 AI 时代「卖铲人」霸主：从消费级 RTX 到万卡液冷超算与 CUDA 软件护城河',
    businessModelTag: '算力芯片 + NVLink 网络 + CUDA 生态',
    accentColor: '#84cc16',
    demoKind: 'nvidia_gpu_rig',
    demoTitle: 'GB200 / H200 / RTX 4090 显存与吞吐实时装配算力台',
    demoSubtitle: '切换不同显卡、模型参数量与量化精度，直观看清显存爆不爆 (OOM) 与每秒吐字速度！',
    products: [
      {
        id: 'nv-gb200',
        name: 'Blackwell GB200 NVL72 液冷超算机柜',
        category: '数据中心旗舰超算',
        releaseEra: '2024–2025 旗舰',
        tagline: '72 颗 Blackwell GPU 通过 NVLink 铜缆融为「一整块巨型 GPU」',
        plainIntro:
          '训练万亿参数大模型时，卡与卡之间传数据往往比计算本身还慢。GB200 NVL72 直接把整排 72 张卡装进全液冷机柜并用超高速铜缆互联，让大厂推理吞吐暴涨数倍。',
        specs: [
          { label: '架构与互联', value: 'Blackwell + 5代 NVLink (1.8TB/s/卡)' },
          { label: '统一高带宽显存', value: '高达 30TB 快速共享内存池' },
          { label: '低精度推理', value: '原生支持 FP4 / FP8 张量核' },
          { label: '散热形态', value: '120kW 机柜级全液冷直冷' },
        ],
        useCases: ['万亿参数旗舰模型预训练', '超大并发长思考 (Test-Time Compute) 推理集群', '多模态世界模型训练'],
        watchOut: '单机柜造价数百万美元且极度依赖液冷与兆瓦级供电，只有云巨头与头部实验室买得起。',
      },
      {
        id: 'nv-h200',
        name: 'Hopper H100 / H200 Tensor Core GPU',
        category: 'AI 工业主力加速卡',
        releaseEra: '2023–2025 行业标杆',
        tagline: '点亮本轮生成式 AI 浪潮的「算力硬通货」',
        plainIntro:
          '全球几乎所有头部大模型都在 H100/H200 集群上训练出来。H200 升级为 141GB HBM3e 显存与 4.8TB/s 带宽，直接治好了大模型推理卡在「读权重太慢」的瓶颈。',
        specs: [
          { label: '显存容量', value: 'H100 80GB HBM3 / H200 141GB HBM3e' },
          { label: '显存带宽', value: '3.35 TB/s → 4.8 TB/s' },
          { label: '核心亮点', value: 'Transformer Engine 原生 FP8 加速' },
          { label: '单卡功耗', value: '700W SXM 模组' },
        ],
        useCases: ['企业级私有大模型推理部署', '70B 级别模型单卡/双卡高速并发', '云厂商按小时算力租赁'],
        watchOut: '受出口管制与供需波动影响，现货溢价高；中小企业日常应用直接调 API 往往比自购更划算。',
      },
      {
        id: 'nv-rtx4090',
        name: 'GeForce RTX 4090 / 5090 消费级旗舰',
        category: '个人本地 AI 神卡',
        releaseEra: '个人开发者首选',
        tagline: '普通人花一两万就能在卧室跑起 32B 私有 AI 的性价比之王',
        plainIntro:
          '虽然最初是游戏显卡，但凭借 24GB~32GB 大显存、约 1TB/s 高带宽和完整 CUDA 支持，成为全球独立开发者、大学生和小型工作室跑本地 Ollama、ComfyUI 生图的头号利器。',
        specs: [
          { label: '显存与带宽', value: '4090 24GB (1TB/s) / 5090 32GB GDDR7 (1.8TB/s)' },
          { label: '可跑本地模型', value: 'INT4 量化下流畅运行 14B~32B 大模型' },
          { label: '多模态创作', value: '秒级出图 FLUX / SDXL 与本地视频生成' },
          { label: '供电要求', value: '450W–575W 需配足额电源与散热风道' },
        ],
        useCases: ['隐私文档 100% 离线本地问答', '独立创作者 ComfyUI 生图与局部重绘', '个人微调 LoRA 风格模型'],
        watchOut: '24GB 显存放不下满血 70B/671B 模型，别盲目轻信“一张卡炼出 ChatGPT”的营销噱头。',
      },
      {
        id: 'nv-cuda',
        name: 'CUDA + TensorRT-LLM + NIM 软件栈',
        category: '开发生态与推理引擎',
        releaseEra: '2006 至今核心护城河',
        tagline: '比芯片本身更难被超越的「二十年软件护城河」',
        plainIntro:
          '硬件只是肌肉，CUDA 才是神经系统。全球几百万 AI 研究者和 PyTorch 底层算子默认优先为 CUDA 优化，TensorRT-LLM 则把大模型推理延迟再压低一半以上。',
        specs: [
          { label: '生态定位', value: 'GPU 并行计算编程平台与算子库' },
          { label: '推理优化', value: 'TensorRT-LLM 连续批处理 + FP8/INT4 核函数' },
          { label: '企业封装', value: 'NVIDIA NIM 一键容器化微服务部署' },
          { label: '学习门槛', value: '高层 PyTorch 零门槛调用，底层算子需 C++/PTX' },
        ],
        useCases: ['PyTorch 零修改 GPU 加速训练', '生产环境极限压榨推理吞吐', '数字孪生 Omniverse 物理仿真'],
        watchOut: '高度绑定绿厂生态导致迁移成本高，开源社区也在通过 Triton/ROCm 逐步降低单一依赖。',
      },
    ],
  },

  openai: {
    companyId: 'openai',
    showroomTitle: 'OpenAI 星门 · 通用大模型与慢思考推理展厅',
    positioning: '引爆全球通用 AI 浪潮的先锋实验室：从对话多模态 GPT 到慢思考推理 o 系列与 Sora 视频',
    businessModelTag: '闭源旗舰 API + ChatGPT 订阅生态',
    accentColor: '#10b981',
    demoKind: 'openai_reasoning_slider',
    demoTitle: 'GPT-4o 快思考 vs o3 慢思考「测试时算力」实时调节台',
    demoSubtitle: '拖动推理思考档位（Low / Medium / High），观察隐式思维草稿纸如何把难题准确率从 42% 拉到 97%！',
    products: [
      {
        id: 'oai-gpt4o',
        name: 'GPT-4o / GPT-4.5 全能原生多模态主力',
        category: '通用旗舰大模型',
        releaseEra: '2024–2025 全民标杆',
        tagline: '「o」代表 Omni：文字、语音、视觉与画图统一进同一个大脑',
        plainIntro:
          '日常工作中最顺手的全能助手：既能毫秒级响应自然语音通话，也能看懂截图、画图表、写文案与调用联网搜索，情商和中文表达流畅自然。',
        specs: [
          { label: '模态能力', value: '文本 + 视觉 + 原生端到端语音 + 原生生图' },
          { label: '上下文窗口', value: '128K Tokens（约 10 万字）' },
          { label: '响应特点', value: '极速首字延迟，适合高频互动与创作' },
          { label: '典型定位', value: 'System 1 直觉快思考全能主力' },
        ],
        useCases: ['日常办公写作与邮件润色', '拍照解题/识别报表图表', '外语口语实时对话练习'],
        watchOut: '面对多步严密数学证明或复杂算法边界条件时，直觉快思考容易「自信地胡说」，此时应切推理模型。',
      },
      {
        id: 'oai-o3',
        name: 'o1 / o3 / o4-mini 深度推理系列',
        category: '慢思考推理模型',
        releaseEra: '2024–2025 范式拐点',
        tagline: '先在草稿纸里验算推翻重来，再给出经得起推敲的答案',
        plainIntro:
          '通过大规模强化学习学会了「测试时思考」：回答前花几秒到几十秒拆解步骤、检查反例、甚至自主调用 Python 和搜索工具验证，在奥赛数学与博士级科研题上大幅领先传统模型。',
        specs: [
          { label: '核心范式', value: '强化学习 + 测试时计算 (Test-Time Compute)' },
          { label: '可调档位', value: 'reasoning_effort: low / medium / high' },
          { label: '工具结合', value: '思考过程中自主调用搜索、代码解释器与读图缩放' },
          { label: '擅长领域', value: '竞赛数学、系统架构设计、复杂 Bug 根因定位' },
        ],
        useCases: ['硬核编程与跨文件重构设计', '科研论文公式推导与实验方案审计', '复杂法务/财税逻辑交叉核验'],
        watchOut: '思考 Token 同样计费且等待时间更长；写一条朋友圈文案用 o3 属于「拿火箭送外卖」。',
      },
      {
        id: 'oai-sora',
        name: 'Sora 物理世界视频生成引擎',
        category: 'DiT 视频生成',
        releaseEra: '2024 里程碑发布',
        tagline: '把画面拆成时空补丁 (Spacetime Patches)，让 AI 学会镜头语言',
        plainIntro:
          '输入一段文字分镜或参考图，直接生成长达 20 秒、具备连贯运镜和光影反射的 1080p 影视级短片，并配套 Storyboard 分镜时间轴编辑功能。',
        specs: [
          { label: '核心架构', value: 'Diffusion Transformer (DiT) 时空补丁统一建模' },
          { label: '输出规格', value: '最高 1080p · 横屏/竖屏/方形灵活比例' },
          { label: '创作控制', value: 'Remix 风格改写 + Storyboard 逐帧关键帧控制' },
          { label: '行业影响', value: '重塑广告创意样片、概念短片与视觉原型制作' },
        ],
        useCases: ['品牌概念片快速出分镜样片', '科普动画与科幻场景可视化', '短视频创意视觉素材生成'],
        watchOut: '复杂人体交互、物理碰撞因果和手部细节仍可能穿帮，需多次抽卡与后期剪辑配合。',
      },
      {
        id: 'oai-deepresearch',
        name: 'Deep Research & Operator 智能体',
        category: '自主研究与浏览器 Agent',
        releaseEra: '2025 Agent 落地',
        tagline: '替你花 10 分钟翻遍上百个网页并交出一份带引用的深度行研报告',
        plainIntro:
          '不再只是「答一句话」，而是自己制定检索计划、读几十篇网页与 PDF、发现线索缺口再二次深挖，最终输出一份结构清晰、附带可核验来源链接的调研长文。',
        specs: [
          { label: '工作流形态', value: '自主多轮检索 → 交叉印证 → 结构化长报告' },
          { label: '单次耗时', value: '5–15 分钟异步后台深研' },
          { label: '执行能力', value: 'Operator 可在隔离云浏览器中点击表单与网页' },
          { label: '安全边界', value: '登录/支付/提交前强制交回人类接管' },
        ],
        useCases: ['竞品行业尽调与技术选型对比', '跨语种学术文献综述初稿', '购买决策参数全网横向比价'],
        watchOut: '务必点击文末引用链接抽查核心数字，避免二手自媒体噪音混入结论。',
      },
    ],
  },

  anthropic: {
    companyId: 'anthropic',
    showroomTitle: 'Anthropic 宪章 · 编程旗舰与安全对齐展厅',
    positioning: '以「宪法 AI 安全对齐」立命，同时凭借 Claude Code 与 MCP 协议成为全球工程师最爱编程助手',
    businessModelTag: '安全对齐旗舰模型 + 开发者 Agent 生态',
    accentColor: '#f59e0b',
    demoKind: 'anthropic_constitutional_guard',
    demoTitle: 'Constitutional AI 宪法护栏 & 红队攻击实时双审沙盒',
    demoSubtitle: '自由开关 3 条宪法安全原则，发送正常编程题与隐藏越狱指令，观察 Claude 如何做到「防攻击却不误杀正常需求」！',
    products: [
      {
        id: 'anth-claude37',
        name: 'Claude 3.7 / 4 Sonnet 混合推理主力',
        category: '编程与长文口碑之王',
        releaseEra: '2025 开发者首选',
        tagline: '同一模型同时支持「瞬时秒回」与「可控预算扩展思考」',
        plainIntro:
          '全球程序员与文字创作者公认「文风最不 AI 味、代码工程感最强」的模型家族：擅长整库级代码重构、前端审美排版、长文精准指令遵循。',
        specs: [
          { label: '推理模式', value: 'Hybrid Reasoning（标准瞬回 + 扩展思考可控 Token 预算）' },
          { label: '上下文窗口', value: '200K Tokens（长代码库稳定无退化）' },
          { label: '强项维度', value: 'SWE-bench 真实软件工程修复率常年第一梯队' },
          { label: '安全理念', value: 'Constitutional AI (HHH: Helpful, Honest, Harmless)' },
        ],
        useCases: ['复杂全栈项目代码生成与 Debug', '高质量中文/英文深度文章润色', '前端 UI 组件与可视化代码直出'],
        watchOut: 'API 单价相对偏高，高频调用记得启用 Prompt Caching（缓存命中可省高达 90% 费用）！',
      },
      {
        id: 'anth-claudecode',
        name: 'Claude Code 终端级自主编程智能体',
        category: 'Agentic Coding 工具',
        releaseEra: '2025 工程范式革新',
        tagline: '直接住进你命令行里的资深搭档：读库、改多文件、跑测试、提 PR 一气呵成',
        plainIntro:
          '不用再反复复制粘贴代码到网页聊天框——它直接理解整个 Git 仓库目录，自己搜文件、编辑多处代码、执行终端测试看到报错再自动修到全绿。',
        specs: [
          { label: '运行形态', value: '原生 CLI 终端智能体 + IDE 深度集成' },
          { label: '工具闭环', value: '读/改文件 + 执行 Shell/Git + 自动跑测验证' },
          { label: '记忆机制', value: 'CLAUDE.md 项目规范上下文持久化' },
          { label: '人工护栏', value: '高危命令与文件写入支持分权审批确认' },
        ],
        useCases: ['遗留老项目自动化重构与补单测', '快速排查跨模块联调 Bug', '从零搭建完整 Web / CLI 工程'],
        watchOut: '切勿在无版本控制目录盲目自动放行全部写命令，养成先 `git status` / 分支开发习惯。',
      },
      {
        id: 'anth-mcp',
        name: 'MCP (Model Context Protocol) 开放协议',
        category: 'AI 时代 USB-C 标准',
        releaseEra: '2024 末开源 · 2025 行业统一',
        tagline: '把大模型连向数据库、GitHub、本地文件与企业软件的通用插口',
        plainIntro:
          '过去每接入一个外部软件都要写一套胶水代码；Anthropic 开源的 MCP 就像 AI 世界的 Type-C 接口，只要写好一次 MCP Server，任何支持 MCP 的 AI 客户端都能即插即用！',
        specs: [
          { label: '协议定位', value: '开放标准客户端-服务端 JSON-RPC 通信协议' },
          { label: '三大原语', value: 'Tools（工具调用）/ Resources（只读数据）/ Prompts（模板）' },
          { label: '生态采纳', value: '已获 OpenAI、Google、主流 IDE 与千款开源插件共同支持' },
          { label: '开发价值', value: '一次封装企业内部能力，跨模型无缝复用' },
        ],
        useCases: ['给 AI 接入公司内部文档库/数据库', '连接 Figma/GitHub/浏览器自动联调', '搭建个人全能数字管家工作流'],
        watchOut: '安装第三方社区 MCP 插件前必须审查其文件与网络权限，防范恶意工具投毒（Tool Poisoning）。',
      },
      {
        id: 'anth-artifacts',
        name: 'Claude Artifacts 实时交互画布',
        category: '所见即所得交互产物',
        releaseEra: '2024 首创风靡全网',
        tagline: '让 AI 不只输出枯燥代码，而是直接在右侧跑出可点击的小应用与图表',
        plainIntro:
          '让你说一句“帮我做个房贷计算器或交互式流程图”，Claude 立刻在聊天窗旁渲染出可操作、可迭代、可一键分享的真实前端小工具。',
        specs: [
          { label: '支持格式', value: 'React 组件、SVG 矢量图、Mermaid 架构图、HTML 交互页' },
          { label: '教育价值', value: '零代码基础人群也能 30 秒生成交互课件与教学演示' },
          { label: '迭代体验', value: '版本历史回溯 + 局部自然语言微调' },
        ],
        useCases: ['制作互动教学演示器与小游戏原型', '把枯燥数据表一键变成美观仪表盘', '产品经理 5 分钟画高保真交互原型'],
        watchOut: '沙盒内无法直接访问外部私有后端，上线生产需导出代码并做好安全加固。',
      },
    ],
  },

  deepmind: {
    companyId: 'deepmind',
    showroomTitle: 'Google DeepMind · Gemini 原生多模态与诺奖 AI4Science 展厅',
    positioning: '唯一同时手握「诺贝尔奖级科学发现 AI」与「百万上下文原生多模态 Gemini」的传奇殿堂',
    businessModelTag: '基础科学突破 + 全生态原生多模态',
    accentColor: '#38bdf8',
    demoKind: 'deepmind_alphafold_viewer',
    demoTitle: 'AlphaFold 3 蛋白置信度 (pLDDT) 与 AlphaGo 第 37 手推演台',
    demoSubtitle: '点击蛋白质功能结构域查看诺奖级预测精度分布，或切换模拟 AlphaGo 惊艳世界的「第 37 手」胜率曲线！',
    products: [
      {
        id: 'dm-gemini25',
        name: 'Gemini 2.5 Pro / Flash 原生超长多模态',
        category: '百万上下文多模态旗舰',
        releaseEra: '2025 旗舰',
        tagline: '直接把 1 小时高清视频、整本 PDF 与整套代码库一口吞下',
        plainIntro:
          '从训练第一天起就把文字、图片、音频、视频原生融合在一起；拥有 100 万~200 万 Token 级超大窗口，Flash 版本更是以极低价格与极速响应成为高性价比首选。',
        specs: [
          { label: '原生多模态', value: '直接理解视频画面+音轨，无需拆帧转文字' },
          { label: '上下文长度', value: '1M–2M Tokens（约 1 小时视频或 3 万行代码）' },
          { label: '思考能力', value: '内置原生 Thinking 深度推理与高阶编程' },
          { label: '生态集成', value: '无缝打通 Google Search、Workspace 与 Android' },
        ],
        useCases: ['上传整段录屏/网课视频直接提取笔记与时间戳', '整仓库级代码审阅与架构梳理', '高性价比大批量多模态审核'],
        watchOut: '超长视频或大文件输入会消耗可观 Token，配合 Context Caching 重复提问可大幅降本。',
      },
      {
        id: 'dm-alphafold3',
        name: 'AlphaFold 3 生命分子结构预测引擎',
        category: '诺贝尔化学奖 · AI for Science',
        releaseEra: '2024 诺奖荣耀',
        tagline: '把人类需要数月 X 射线晶体学才能解出的蛋白质三维结构缩短到几分钟',
        plainIntro:
          '不仅能预测单个蛋白质折叠形态，AlphaFold 3 更进一步精准预测蛋白质与 DNA、RNA 及小分子药物的相互作用复合物，彻底改写新药研发与基础生物学研究范式。',
        specs: [
          { label: '核心突破', value: '基于扩散架构统一预测蛋白/核酸/配体三维复合物' },
          { label: '科学影响', value: '免费开放超 2 亿种蛋白质结构数据库，造福百万学者' },
          { label: '置信度指标', value: 'pLDDT (0–100) 逐残基精确标示可靠与无序区域' },
          { label: '学术荣誉', value: 'Demis Hassabis 与 John Jumper 斩获 2024 诺贝尔化学奖' },
        ],
        useCases: ['靶点药物分子对接与先导化合物筛选', '理解致病基因突变引起的结构变化', '合成生物学与新型环保酶设计'],
        watchOut: '高柔性无序区与动态构象变化仍需湿实验（冷冻电镜/NMR）最终验证，不能完全跳过实验室。',
      },
      {
        id: 'dm-alphago',
        name: 'AlphaGo / AlphaZero / AlphaGeometry',
        category: '强化学习与树搜索里程碑',
        releaseEra: '2016–2025 理性智能丰碑',
        tagline: '从攻克围棋「第 37 手」到冲击国际奥数金牌',
        plainIntro:
          '证明了「深度神经网络 + 蒙特卡洛树搜索 + 自我对弈强化学习」能够超越人类千年经验沉淀，如今这套思想已延伸至数学定理证明（AlphaProof）与芯片布线优化。',
        specs: [
          { label: '算法精髓', value: '策略网络 + 价值网络 + MCTS 树搜索自我博弈' },
          { label: '历史坐标', value: 'AlphaZero 零人类棋谱 24 小时自成围棋/象棋大师' },
          { label: '最新演进', value: 'AlphaProof + AlphaGeometry 达到 IMO 银牌级数学证明' },
        ],
        useCases: ['复杂组合优化与物流调度', '形式化数学证明与芯片物理版图设计', '启发当代大语言模型强化学习推理'],
        watchOut: '需要清晰可验证的规则或奖励信号（Verifiable Reward），开放式主观任务更需结合人类偏好。',
      },
      {
        id: 'dm-veo-notebooklm',
        name: 'NotebookLM & Veo 视频 / Genie 世界模型',
        category: '现象级科普学习与世界模型',
        releaseEra: '2024–2025 爆款生态',
        tagline: '把枯燥教材秒变双人播客，让一张静图变成可操控 3D 互动世界',
        plainIntro:
          'NotebookLM 是零基础大众和学生的神级学习器——丢进去十几篇论文或讲义，立刻严格依据原文生成问答、思维导图甚至极度逼真的双人 AI 播客对话！',
        specs: [
          { label: 'NotebookLM 核心', value: '严格源文档 RAG 溯源，极低幻觉 + Audio Overview 播客' },
          { label: 'Veo 视频引擎', value: '电影级物理镜头控制与 4K 写实生成' },
          { label: 'Genie 2', value: '可交互 3D 游戏环境生成世界模型' },
        ],
        useCases: ['期末复习把几十页 PPT 变通勤播客听懂', '团队共享项目知识库精准溯源问答', '影视创意预览与互动仿真'],
        watchOut: '播客形式易于理解但可能略过细节公式，核心考试考点仍需核对原文标注。',
      },
    ],
  },

  meta_hf: {
    companyId: 'meta_hf',
    showroomTitle: 'Meta · Llama 开源权重、PyTorch 与端侧 AI 展厅',
    positioning: '开源大模型运动的中流砥柱：用 Llama 权重 + PyTorch 框架武装全球数百万开发者',
    businessModelTag: '免费开放权重 + 开源基础设施生态',
    accentColor: '#0ea5e9',
    demoKind: 'meta_local_privacy',
    demoTitle: 'Llama 开源权重本地断网隐私部署 & 月费对比计算器',
    demoSubtitle: '切换模型体量与部署模式，直观算出数据 100% 不出本机的私有部署硬件门槛与月省费用！',
    products: [
      {
        id: 'meta-llama',
        name: 'Llama 3.1 / 3.3 / 4 开源权重家族',
        category: '全球开源基座标杆',
        releaseEra: '2023–2025 开源引爆者',
        tagline: '让个人笔记本与企业私有服务器都拥有免费可商用顶级大模型',
        plainIntro:
          '打破「顶级大模型只能被少数闭源公司垄断」的格局。Llama 涵盖 1B/3B 手机端、8B/70B 主力到最新 Llama 4 MoE 多模态架构，催生了 Ollama、vLLM、Hugging Face 上数十万个衍生微调模型。',
        specs: [
          { label: '尺寸矩阵', value: '1B/3B 端侧 · 8B/70B 密集 · Llama 4 Scout/Maverick MoE' },
          { label: '许可协议', value: '开放权重可商用（月活 7 亿以下免费）' },
          { label: '本地生态', value: '完美支持 Ollama / LM Studio / GGUF / vLLM' },
          { label: '数据主权', value: '支持完全断网内网部署，零数据外泄' },
        ],
        useCases: ['医院/律所/财务室 100% 本地保密问答', '垂直行业用自有数据 LoRA 深度微调', '高校教学与科研可复现实验'],
        watchOut: '原生中文文化语境有时略逊于国产模型，中文垂类场景常配合 DeepSeek/Qwen 或中文微调版使用。',
      },
      {
        id: 'meta-pytorch',
        name: 'PyTorch 深度学习框架',
        category: '全球 AI 科研与工程底座',
        releaseEra: '学术界 90%+ 事实标准',
        tagline: '几乎全世界每一篇前沿大模型论文背后的第一行 `import torch`',
        plainIntro:
          '以像写普通 Python 一样直观的动态计算图征服了全球高校与实验室（斯坦福 CS336 全程基于 PyTorch！），如今已捐赠给 Linux 基金会下的独立开源社区。',
        specs: [
          { label: '核心优势', value: '动态图极易调试 + `torch.compile` 编译器级提速' },
          { label: '分布式能力', value: 'FSDP / Tensor Parallel 支持万卡级大模型训练' },
          { label: '普及程度', value: '顶会论文与 Hugging Face 生态绝对主流底座' },
        ],
        useCases: ['高校 AI 课程从零手写 Transformer', '企业训练与微调定制深度学习模型', '跨芯片硬件后端统一适配'],
        watchOut: '初学者切忌死记底层 API，先搞懂张量形状 (Shape)、梯度反向传播与显存占用的物理直觉。',
      },
      {
        id: 'meta-sam2',
        name: 'SAM 2 (Segment Anything 2) 万物分割',
        category: '计算机视觉基础模型',
        releaseEra: '2024 视觉神作',
        tagline: '在照片或视频里随手点一下，毫秒级精准抠出任意移动物体',
        plainIntro:
          '把“通用大模型”范式成功带入视觉领域——无需重新训练，点一下猫、汽车或医学影像病灶，就能在整段视频中实时追踪并完美分离遮罩，剪辑和科研神器。',
        specs: [
          { label: '能力范围', value: '单图 + 实时视频跨帧目标分割与遮挡追踪' },
          { label: '开源协议', value: 'Apache 2.0 宽松开源可自由集成' },
          { label: '推理速度', value: '支持 44 FPS 实时流处理' },
        ],
        useCases: ['视频后期一键抠像换背景与打码', '自动驾驶/机器人视觉场景理解', '医学影像肿瘤与细胞自动标注'],
        watchOut: '极细发丝或半透明玻璃反光边界仍需配合专门 Alpha Matting 算法精修。',
      },
      {
        id: 'meta-glasses',
        name: 'Ray-Ban Meta AI 智能眼镜',
        category: '下一代随身多模态硬件',
        releaseEra: '2024–2025 爆款穿戴',
        tagline: '把 AI 的眼睛和耳朵装进一副只有几十克的时尚墨镜里',
        plainIntro:
          '出游看到陌生建筑、外语菜单或修水管时，不用掏手机直接问眼镜“我面前这个是什么/怎么翻译”，第一视角实时拍照语音解答，成为目前最出圈的消费级 AI 穿戴硬件。',
        specs: [
          { label: '交互形态', value: '第一视角 12MP 镜头 + 开放式定向音频 + 语音唤醒' },
          { label: '实时能力', value: '多模态识物、实时同声传译、免提直播录像' },
          { label: '产品启示', value: '外观先是好戴的普通眼镜，AI 无感融入日常' },
        ],
        useCases: ['出国旅游实时翻译路牌与菜单', '育儿/骑行/做饭解放双手第一视角拍摄', '视障人士环境语音辅助'],
        watchOut: '续航约数小时且需注意公共场所拍摄隐私礼仪（拍摄时前置 LED 提示灯会强制亮起）。',
      },
    ],
  },

  deepseek: {
    companyId: 'deepseek',
    showroomTitle: 'DeepSeek 深度求索 · 极致算法效率与开源推理展厅',
    positioning: '以「MLA 压缩 + MoE 稀疏专家 + 纯 RL 涌现」将大模型训练与调用成本砍掉一个数量级的杭州奇兵',
    businessModelTag: 'MIT 彻底开源 + 极致普惠低价 API',
    accentColor: '#60a5fa',
    demoKind: 'deepseek_moe_router',
    demoTitle: 'MoE 稀疏专家动态路由热力图 & MLA 省钱计算器',
    demoSubtitle: '点击不同问题，亲眼看 671B 巨型模型如何只唤醒 37B（5.5%）对口专家完成高效推理并把费用压到白菜价！',
    products: [
      {
        id: 'ds-r1',
        name: 'DeepSeek-R1 开源深度推理模型',
        category: '全球震动级开源推理',
        releaseEra: '2025.01 行业分水岭',
        tagline: '首次用 MIT 彻底开源协议把「慢思考推理能力」免费带给全世界',
        plainIntro:
          '向用户透明展示完整的中文/英文 `<think>` 思考心路历程——不仅能解奥数和写复杂工程代码，还会像人类一样自我反思「等等，我刚才漏算了边界情况」，同时还开源了 1.5B~70B 蒸馏小模型造福个人电脑！',
        specs: [
          { label: '核心创新', value: 'GRPO 组相对策略强化学习，无需昂贵过程标注即可涌现慢思考' },
          { label: '开源协议', value: 'MIT 许可证（允许商用、修改、蒸馏，零隐形限制）' },
          { label: '透明思维链', value: '完整展示推理草稿，极适合教学与审计纠错' },
          { label: '蒸馏家族', value: '1.5B / 7B / 8B / 14B / 32B / 70B 全档位端侧可跑' },
        ],
        useCases: ['中高考/考研数学与算法题思路拆解', '复杂商业方案多角度自我反驳推演', '低成本私有化部署推理大脑'],
        watchOut: '简单日常问答开深度思考会略显“过度纠结”，普通闲聊或快讯摘要切 V3 更快更爽。',
      },
      {
        id: 'ds-v3',
        name: 'DeepSeek-V3 (671B 总参 / 37B 激活 MoE)',
        category: '极致性价比通用基座',
        releaseEra: '2024.12 震撼硅谷',
        tagline: '用约 557 万美元训练算力预算跑出比肩闭源顶级旗舰的奇迹',
        plainIntro:
          '把「混合专家 MoE」+「MLA 多头潜在注意力」+「原生 FP8 混合精度训练」三箭齐发：总量 6710 亿参数博学多才，但每个字只激活 370 亿参数，又快又省电！',
        specs: [
          { label: '稀疏架构', value: '256 细粒度路由专家 + 共享专家，每 Token 仅激活 37B' },
          { label: '显存黑科技', value: 'MLA 将推理 KV Cache 显存占用压缩 90% 以上' },
          { label: '训练精度', value: '细粒度分块 FP8 原生稳定训练 + MTP 多 Token 预测' },
          { label: 'API 性价比', value: '缓存命中低至每百万 Token 亚元级，引爆全行业降价' },
        ],
        useCases: ['高并发企业客服/内容加工主力 API', '中文长文创作、古典诗词与技术写作', '代码补全与自动化文档生成'],
        watchOut: '满血 671B 原版需要多卡 H200/8×A100 或大容量统一内存设备才装得下，个人电脑建议跑蒸馏版或调官方 API。',
      },
      {
        id: 'ds-openweek',
        name: '开源周底层基础设施全家桶 (FlashMLA / DeepEP / 3FS)',
        category: '底层系统工程开源',
        releaseEra: '2025 开源周硬核馈赠',
        tagline: '不只开源模型权重，连压榨每一瓦 GPU 性能的底层核函数也全套开源',
        plainIntro:
          '连续五天把自家压箱底的注意力核函数 FlashMLA、跨机 MoE 通信库 DeepEP、FP8 矩阵乘 DeepGEMM 与高速并行文件系统 3FS 全部公开，惠及整个全球 AI 工程界。',
        specs: [
          { label: 'FlashMLA', value: 'Hopper 架构极致 MLA 解码核，逼近硬件内存带宽极限' },
          { label: 'DeepEP', value: '专为 MoE 全互联通信打造的高吞吐低延迟库' },
          { label: 'DualPipe', value: '计算与通信双向流水线重叠，大幅压榨集群空泡率' },
        ],
        useCases: ['云厂商与推理引擎 (vLLM / SGLang) 性能优化', '高校并行计算与系统工程顶级教材', '企业自建大规模集群降本提效'],
        watchOut: '属于硬核系统底层代码，普通应用开发者直接享受 vLLM/SGLang 集成后的加速红利即可。',
      },
    ],
  },

  qwen: {
    companyId: 'qwen',
    showroomTitle: '通义千问 Qwen · 全尺寸开源矩阵与多模态展厅',
    positioning: '全球 Hugging Face 衍生量登顶的开源巨无霸家族：0.5B 到 flagship 全覆盖，代码与视觉双绝',
    businessModelTag: '全尺寸开源生态 + 阿里云百炼全栈云服务',
    accentColor: '#fb923c',
    demoKind: 'qwen_size_matcher',
    demoTitle: '通义全尺寸 (0.5B → 72B) 硬件设备精准选型匹配器',
    demoSubtitle: '选中你手里现有的真实设备（手机 / 轻薄本 / 4090 / 企业服务器），一键匹配最流畅的 Qwen 尺寸与量化方案！',
    products: [
      {
        id: 'qwen-core',
        name: 'Qwen2.5 / Qwen3 全尺寸开源语言模型族',
        category: '全场景开源模型家族',
        releaseEra: '2024–2025 开源霸榜',
        tagline: '从小到 0.5B 塞进手机，到大到旗舰级 MoE 制霸云端，总有一款严丝合缝',
        plainIntro:
          '对中文与多语种支持极佳，更提供完整梯度尺寸（0.5B/1.5B/3B/7B/14B/32B/72B 及混合思考 Qwen3 系列），让每一位学生和工程师都能按自己显卡大小精准挑模型。',
        specs: [
          { label: '开源许可', value: '主力尺寸均采用宽松 Apache 2.0 协议可自由商用' },
          { label: '语言能力', value: '原生精通 29+ 种语言，中文理解与结构化 JSON 输出极稳' },
          { label: '特色架构', value: 'Qwen3 引入单模型快慢思考动态开关与轻量化 MoE' },
          { label: '社区地位', value: '全球开源衍生微调模型数量稳居前列' },
        ],
        useCases: ['个人电脑/树莓派离线私有助手', '中小企业客服与结构化数据抽取', '跨境多语种电商文案翻译'],
        watchOut: '选型要牢记「小尺寸做摘要分类、中大尺寸做复杂推理」，避免用 1.5B 硬扛复杂法律逻辑。',
      },
      {
        id: 'qwen-coder',
        name: 'Qwen2.5-Coder 开源代码专家系列',
        category: '专业编程模型',
        releaseEra: '2024–2025 程序员口碑神作',
        tagline: '32B 开源体积即可在真实编程基准上正面硬刚闭源旗舰',
        plainIntro:
          '经过数万亿高质量代码 Token 深度锤炼，精通 90+ 编程语言。搭配本地 Continue/Cline 插件，一张消费级显卡就能搭建免费无延迟的私人代码补全引擎。',
        specs: [
          { label: '全档位尺寸', value: '0.5B / 1.5B / 3B / 7B / 14B / 32B 覆盖补全到重构' },
          { label: '支持能力', value: '代码生成、FIM 光标中间补全、跨文件修复与单元测试' },
          { label: '部署友好', value: '7B 版普通轻薄本即可流畅做本地自动补全' },
        ],
        useCases: ['IDE 本地隐私代码实时补全（公司代码不出内网）', '快速生成 SQL、Python 数据清洗脚本', '自动排查报错日志与补齐注释'],
        watchOut: '涉及数据库迁移或核心安全鉴权代码时，依然必须做 Code Review 与自动化测试。',
      },
      {
        id: 'qwen-vl-omni',
        name: 'Qwen2.5-VL & Qwen-Omni 多模态视觉全能模型',
        category: '视觉文档与端到端多模态',
        releaseEra: '2025 视觉标杆',
        tagline: '不只看懂照片，还能精准框出屏幕按钮坐标并解析复杂票据图表',
        plainIntro:
          '支持动态分辨率读图和超长视频理解，对中文发票、合同扫描件、财报表格的 OCR 与结构化提取准确率惊人，还能直接驱动桌面/手机 GUI Agent 操作！',
        specs: [
          { label: '视觉绝技', value: '原生动态分辨率 + 精准目标边界框 (Bounding Box) 定位' },
          { label: 'Omni 版本', value: '统一处理文本、图像、音频、视频并实时语音输出' },
          { label: '工业价值', value: '替代传统脆弱 OCR 流水线，一张图直出结构化 JSON' },
        ],
        useCases: ['财务发票/体检单/合同拍照秒变 Excel 表格', '工厂质检与监控视频异常事件检索', '视障辅助与多模态智能硬件'],
        watchOut: '扫描件过暗或极度模糊时先做清晰度裁剪，能显著减少小数点识别误差。',
      },
      {
        id: 'qwen-wan',
        name: '通义万相 Wan2.1 开源视频生成大模型',
        category: '开源视频生成标杆',
        releaseEra: '2025 开源视频破圈',
        tagline: '连 8GB 消费级显卡都能在本地跑起电影质感开源视频模型',
        plainIntro:
          '同时开源 1.3B 轻量版与 14B 旗舰版，不仅动作物理连贯自然，更是首个原生能精准在视频画面里渲染出清晰中文字体的开源视频生成模型！',
        specs: [
          { label: '开源诚意', value: 'Apache 2.0 开源 1.3B（8GB 显存可跑）与 14B 旗舰' },
          { label: '独家亮点', value: '支持中英文动态文字渲染 + 文生/图生视频双模态' },
          { label: '生态集成', value: '第一时间适配 ComfyUI / Diffusers 创作者工作流' },
        ],
        useCases: ['电商商品图一键转动生成动态展示视频', '自媒体低成本制作高清视觉空镜', '本地隐私视频创意实验'],
        watchOut: '14B 高清长镜头单卡生成耗时较长，建议先用 1.3B 抽满意构图再上 14B 精渲。',
      },
    ],
  },

  kimi: {
    companyId: 'kimi',
    showroomTitle: '月之暗面 Kimi · 200 万字超长上下文与 k1.5 推理展厅',
    positioning: '率先引爆中文「长文本无损记忆」体验的现象级 AI 产品，并推出多模态强化学习推理 k1.5',
    businessModelTag: '国民级 C 端智能助手 + 长上下文 API',
    accentColor: '#a78bfa',
    demoKind: 'kimi_needle_haystack',
    demoTitle: '200 万字「大海捞针」超长上下文实时定位探测仪',
    demoSubtitle: '把上下文滑块一路推到 200 万汉字（相当于 4 部《三体》全集！），执行大海捞针检索精准揪出埋在 1,428 页的风险条款！',
    products: [
      {
        id: 'kimi-longctx',
        name: 'Kimi 智能助手（200 万汉字超长无损上下文）',
        category: '长文本研读标杆',
        releaseEra: '2024 破圈引爆全民长文',
        tagline: '一次丢进几十份财报、整本法律典籍或百页 PDF，瞬间精准溯源问答',
        plainIntro:
          '把 AI 从“只能聊三五句”直接带进“整座图书馆放进对话窗”的时代：金融分析师丢进招股书、大学生丢进几十篇英文文献、律师丢进合同附件，几秒就能跨文档对比找漏洞。',
        specs: [
          { label: '记忆容量', value: '最高支持 200 万汉字无损长上下文输入' },
          { label: '核心体验', value: '支持同时上传 50+ 份 PDF/Word/Excel/网页链接' },
          { label: '检索准确度', value: '超长文「大海捞针」关键信息召回率行业领先' },
          { label: '联网能力', value: '内置多源实时搜索与信源角标核验' },
        ],
        useCases: ['一键精读上市公司 300 页年报并提取风险项', '研究生批量综述 30 篇英文顶会 PDF', '长合同隐蔽霸王条款逐条排雷'],
        watchOut: '提问长文档时务必加上「请引用原文段落和页码」，防止模型凭记忆补全未出现内容。',
      },
      {
        id: 'kimi-k15',
        name: 'Kimi k1.5 多模态强化学习推理模型',
        category: '视觉+文本慢思考推理',
        releaseEra: '2025.01 重磅发布',
        tagline: '既能「看懂几何题图形与图表」，又能用长短思维链高效推理',
        plainIntro:
          '不仅支持纯文本数学推理，还能直接结合图像理解做多模态逻辑思考，并通过「长链转短链 (Long2Short)」技术在不掉准确率的前提下让回答更精炼省时。',
        specs: [
          { label: '推理特长', value: '原生图文混合深度推理（几何/物理/图表题强项）' },
          { label: '核心论文', value: '无需复杂蒙特卡洛树，靠极简长上下文 RL 扩展推理' },
          { label: '效率优化', value: 'Long2Short 蒸馏把冗长废话压缩为高密度思路' },
        ],
        useCases: ['拍照辅导带几何配图的理化生压轴题', '分析复杂柱状图/K线图并给出逻辑推演', '代码算法竞赛调试'],
        watchOut: '拍照上传手写题目时保持光线充足、字迹清晰，避免识别错符号导致全盘推偏。',
      },
      {
        id: 'kimi-explore',
        name: 'Kimi 探索版 & 学术/场景智能体 (Kimi+)',
        category: '深度研究与垂直助手',
        releaseEra: '2024–2025 产品矩阵',
        tagline: '替你自动拆解子问题、连续翻阅数百网页的个人研究助理',
        plainIntro:
          '当你抛出一个开放复杂问题，Kimi 探索版会自动规划多维度搜索路线、阅读数百个关联网页并交叉比对信息，还有 PPT 助手、论文改写、公文翻译等高频场景化工具。',
        specs: [
          { label: '搜索深度', value: '单次任务可自主阅读 500+ 网页并提炼结构化结论' },
          { label: '效率插件', value: '内置学术搜索、PPT 大纲生成与思维导图导出' },
          { label: '免费门槛', value: '零基础大众打开网页或 App 即可免费高频使用' },
        ],
        useCases: ['撰写行业调研报告与竞品对比表', '快速准备汇报 PPT 框架与论据', '跨语言搜集一手海外科技资讯'],
        watchOut: '联网内容可能包含营销软文，做重要决策前请点开参考来源确认权威度。',
      },
    ],
  },

  zhipu: {
    companyId: 'zhipu',
    showroomTitle: '智谱清言 Zhipu · GLM 双语基座与 AutoGLM 自主终端展厅',
    positioning: '源自清华计算机系的中国全栈大模型先行者：GLM 基座 + AutoGLM 替人操作手机电脑',
    businessModelTag: '开源/闭源双轨基座 + 终端 GUI Agent + 企业政企私有化',
    accentColor: '#2dd4bf',
    demoKind: 'zhipu_autoglm_stepper',
    demoTitle: 'AutoGLM 跨屏自主操作手机闭环 & 安全支付闸门步进台',
    demoSubtitle: '下达一条生活指令，逐步观察 AI 如何看懂屏幕图标、连点完成任务，并在最后付款前强制拉起「人类确认护栏」！',
    products: [
      {
        id: 'zp-autoglm',
        name: 'AutoGLM 自主操作手机 / 电脑智能体',
        category: 'Phone-Use / Computer-Use Agent',
        releaseEra: '2024 末惊艳演示 · 2025 沉思版升级',
        tagline: '让 AI 长出「眼睛和手指」，替你跨 App 点外卖、订机票、填报销单',
        plainIntro:
          '传统聊天机器人只能给你发一段攻略，而 AutoGLM 能直接看懂手机与电脑屏幕界面，连续规划数十步点击、滑动、输入与跳转操作，真正把复杂日常琐事跑成闭环。',
        specs: [
          { label: '交互机制', value: '屏幕视觉定位 + 多步规划 + 自主执行点击输入' },
          { label: '最新演进', value: 'AutoGLM 沉思结合深度研究与自主网页操控' },
          { label: '安全底线', value: '支付、密码、删库等敏感节点强制暂停交由人类接管' },
        ],
        useCases: ['跨多个电商/出行 App 自动比价筛选', '批量整理网页资料并填入在线表格', '辅助长辈完成复杂手机挂号/购票流程'],
        watchOut: '绝不可给任何自动操作脚本放开免密支付权限，务必保持关键动作人工点击确认！',
      },
      {
        id: 'zp-glm4',
        name: 'GLM-4 / GLM-4-Plus / 开源 GLM-4-9B 系列',
        category: '全栈中英双语基座',
        releaseEra: '清华系连续四代演进',
        tagline: '兼具开源科研透明度与政企级私有化部署稳定性的全能基座',
        plainIntro:
          '从早年开源爆款 ChatGLM-6B 陪伴无数国内开发者跑通第一台本地大模型，到如今支持超长上下文、函数调用与实时音视频通话的 GLM-4 全家桶。',
        specs: [
          { label: '开源贡献', value: 'GLM-4-9B / GLM-Z1 推理开源，低显存部署口碑极佳' },
          { label: '工具调用', value: '原生强项 Function Calling，精准对接企业业务 API' },
          { label: '安全合规', value: '完善私有化集群方案，广泛落地金融与政务场景' },
        ],
        useCases: ['企业内部知识库与业务系统 API 自动调度', '高校实验室低成本微调中文垂直模型', '中英双语学术翻译与公文校对'],
        watchOut: '接入企业业务系统 Function Calling 时务必给写操作接口做幂等校验与权限隔离。',
      },
      {
        id: 'zp-cogvideo',
        name: '清影 CogVideoX 视频生成 & CodeGeeX 编程助手',
        category: '开源视频与编程插件',
        releaseEra: '2024 开源标杆',
        tagline: '开源高清图生视频模型清影 + 陪伴百万国内程序员的免费编程插件',
        plainIntro:
          '清影不仅提供网页一键生成 10 秒 4K/60帧 AI 视频，更慷慨开源 CogVideoX 权重；CodeGeeX 则是国内最早普及到 VSCode/JetBrains 的免费多语种代码补全插件之一。',
        specs: [
          { label: 'CogVideoX', value: '3D 变分自编码器 + 专家 Transformer，开源生态活跃' },
          { label: '视频交互', value: '支持文生视频、图生视频与自动配乐音效' },
          { label: 'CodeGeeX', value: '支持 100+ 编程语言补全、代码翻译与一键注释' },
        ],
        useCases: ['把静态老照片或插画变成动态回忆短视频', '开源社区二次微调定制动漫/国风视频模型', '学生党零成本配置 IDE 智能代码补全'],
        watchOut: '图生视频时尽量给清晰主构图并明确描述镜头运动方向（如「镜头缓慢推进」），成片率更高。',
      },
    ],
  },

  doubao: {
    companyId: 'doubao',
    showroomTitle: '火山引擎 & 豆包 · 国民级多模态语音与 Coze 生态展厅',
    positioning: '把 AI 语音通话、即梦音画创作与 Coze 零代码智能体推向数亿大众的超级工程引擎',
    businessModelTag: '极低价高并发云推理 + 全民 C 端矩阵',
    accentColor: '#f43f5e',
    demoKind: 'doubao_duplex_voice',
    demoTitle: '全双工超低延迟实时语音打断 & 百万日活成本模拟器',
    demoSubtitle: '对比传统级联语音（2.8s 卡顿）与豆包端到端实时语音（0.32s 随时插话），点一下「中途插话」立刻感受工程差异！',
    products: [
      {
        id: 'db-voice',
        name: '豆包大模型 & 端到端实时情感语音通话',
        category: '国民级对话与语音伴侣',
        releaseEra: '中国月活领跑 C 端应用',
        tagline: '像打微信电话一样自然聊天：能听出你语气高低，还能随时插话打断！',
        plainIntro:
          '凭借极度拟真的中文口语停顿、笑声、情绪起伏与毫秒级响应，让不怎么打字的长辈和零基础大众也能靠“张嘴聊天”用上 AI 练英语、哄娃讲故事、查生活百科。',
        specs: [
          { label: '语音延迟', value: '端到端语音直出，延迟压至 ~320ms 支持全双工随时打断' },
          { label: '并发工程', value: '火山引擎支撑日均万亿级 Tokens 高并发弹性调度' },
          { label: '价格策略', value: '率先打响「厘时代」普惠价格，极适合大规模商业落地' },
        ],
        useCases: ['每天 10 分钟零社恐英文口语陪练', '通勤路上免提语音整理灵感与日程', '长辈手机语音生活咨询助手'],
        watchOut: '语音对话信息密度低于文字排版，做代码/合同精细校对时建议切回图文界面查看原文。',
      },
      {
        id: 'db-jimeng',
        name: '即梦 AI (Seedream 图像 & Seedance 视频)',
        category: '一站式中文音画创作工场',
        releaseEra: '2024–2025 爆款 AIGC 平台',
        tagline: '中文海报排版一绝，对东方美学与中文字体渲染极度友好',
        plainIntro:
          '创作者不用背复杂的英文咒语，直接用自然中文说“设计一张民国复古风咖啡海报，标题写星光夜谈”，即梦就能直接输出字形工整、构图高级的海报与丝滑分镜短片。',
        specs: [
          { label: 'Seedream 图像', value: '原生精准中文排版渲染 + 极强国风与商业摄影审美' },
          { label: 'Seedance 视频', value: '丝滑镜头运动控制、人物口型对口型与多镜头叙事' },
          { label: '一站式工作台', value: '集成智能画布、局部扩图、对口型与配乐剪辑' },
        ],
        useCases: ['自媒体封面/活动海报 1 分钟快速成稿', '国风绘本、短剧分镜与角色概念图制作', '电商视觉主图与模特换装'],
        watchOut: '商用海报前请仔细核对复杂生僻字笔画，并留意平台素材商用授权条款。',
      },
      {
        id: 'db-coze',
        name: '扣子 (Coze) 零代码 AI 智能体搭建平台',
        category: '全民 Agent 编排工坊',
        releaseEra: '零代码入门神器',
        tagline: '像搭乐高一样拖拽工作流，不懂编程 10 分钟也能做出自己的 AI 机器人',
        plainIntro:
          '提供上千款现成插件（查天气、读新闻、写飞书表格、生成播客），普通上班族和大学生用可视化节点连线就能把自己的工作经验封装成自动运行 Bot 并一键发布到微信/飞书/网页。',
        specs: [
          { label: '编排方式', value: '可视化 Workflow 拖拽 + 长期记忆 + 知识库 RAG' },
          { label: '插件商店', value: '内置搜索、图像、语音、表格与多平台 API 节点' },
          { label: '多端分发', value: '一键部署到飞书、微信客服、小程序与独立网页' },
        ],
        useCases: ['搭建班级/社团专属自动答疑机器人', '每天早上自动抓取行业早报并推送到群', '企业销售话术陪练与工单分类工作流'],
        watchOut: '复杂分支工作流要给每个节点设置明确兜底输出与最大循环次数，防止 Token 异常消耗。',
      },
    ],
  },

  xai: {
    companyId: 'xai',
    showroomTitle: 'xAI 孟菲斯 · Colossus 十万卡超算与 Grok 展厅',
    positioning: '用造火箭的第一性原理极限搞基建：122 天建成十万卡 Colossus 超算驱动实时 Grok',
    businessModelTag: '极限超算集群 + 实时全网信息流 Grok',
    accentColor: '#e2e8f0',
    demoKind: 'xai_colossus_power',
    demoTitle: 'Colossus 十万卡超算集群「电力 · 液冷 · 工期」工程调度台',
    demoSubtitle: '拖动 GPU 卡数（1万→20万卡）与液冷比例，亲手感受「AI 的尽头是电力与散热工程」的硬物理约束！',
    products: [
      {
        id: 'xai-colossus',
        name: 'Colossus 孟菲斯 100K → 200K 液冷超算集群',
        category: '地球级 AI 超算基础设施',
        releaseEra: '2024–2025 工程奇迹',
        tagline: '仅用 122 天点亮全球最大单体十万张 H100 液冷集群并火速翻倍至 20 万卡',
        plainIntro:
          '当行业普遍认为建十万卡数据中心要花两三年时，xAI 把液冷泵站、移动储能电池组与以太网 Spectrum-X 网络全部并行装配，硬生生跑出硬件工程极限速度。',
        specs: [
          { label: '集群规模', value: '首批 100,000 颗 H100 → 扩展至 200,000+ H100/H200' },
          { label: '电力吞吐', value: '峰值耗电超 150MW–300MW（相当于一座中型城市用电）' },
          { label: '网络架构', value: '基于 NVIDIA Spectrum-X 以太网实现超低拥塞率' },
          { label: '建设周期', value: '从空厂房到满载训练仅 122 天' },
        ],
        useCases: ['超大算力预训练与大规模强化学习', '验证十万卡级跨机同步容错与网络调度极限'],
        watchOut: '超大集群对变电站电网扩容、水冷环保与芯片失效率维护构成极严峻的物理挑战。',
      },
      {
        id: 'xai-grok3',
        name: 'Grok-3 旗舰推理模型（Think & DeepSearch）',
        category: '实时全网信息流大模型',
        releaseEra: '2025.02 发布',
        tagline: '直连全球实时动态舆情，兼具硬核数学推理与风趣直率表达',
        plainIntro:
          '依托 Colossus 十倍级算力训练而成，最大特色是与 X 平台实时数据深度打通——刚发生五分钟的突发科技发布会、股市异动或球赛战报，DeepSearch 能第一时间交叉汇总。',
        specs: [
          { label: '核心模式', value: 'Think 深度推理 + Big Brain 算力加码 + DeepSearch 实时深搜' },
          { label: '实时优势', value: '分钟级捕捉全网最新一手讨论与科技圈动态' },
          { label: '风格定位', value: '直率少说教、支持幽默模式与硬核科学推导' },
        ],
        useCases: ['第一时间追踪全球突发科技/财经事件脉络', '硬核物理、数学与游戏代码原型编写', '跨平台舆论情绪与多方观点速览'],
        watchOut: '社交媒体实时流谣言与情绪帖混杂，使用实时舆情总结时必须核对权威一手信源。',
      },
      {
        id: 'xai-aurora',
        name: 'Aurora 高写实多模态生图引擎',
        category: '自回归视觉生成',
        releaseEra: '2024 末上线',
        tagline: '具备极高光影写实度与灵活编辑能力的自回归图像模型',
        plainIntro:
          '不同于传统纯扩散模型，Aurora 采用自回归混合专家路线原生学习图文交错数据，在人像光影质感、金属反射与文字准确度上表现突出。',
        specs: [
          { label: '技术路线', value: '自回归多模态图像生成与指令编辑' },
          { label: '视觉特长', value: '极高照片级写实度与精确细节遵循' },
          { label: '生态集成', value: '原生接入 Grok 对话与 X 平台创作流' },
        ],
        useCases: ['新闻配图概念可视化', '工业产品外观写实渲染', '创意梗图与视觉故事创作'],
        watchOut: '高写实 AI 生成图极易被误当成真实新闻照片，发布时务必注明「AI 生成」水印！',
      },
    ],
  },

  mistral: {
    companyId: 'mistral',
    showroomTitle: 'Mistral 巴黎左岸 · 高能效小模型与欧洲开源展厅',
    positioning: '欧洲 AI 旗帜：几十人精锐团队靠滑动窗口注意力与稀疏专家，打造极致轻快、合规可控的精品模型',
    businessModelTag: '极致轻快开源模型 + 欧洲企业私有云',
    accentColor: '#fb7185',
    demoKind: 'mistral_swa_memory',
    demoTitle: '滑动窗口注意力 (SWA) 显存压缩矩阵可视化实验室',
    demoSubtitle: '切换「全连接 O(N²) 注意力」与「Mistral 滑动窗口注意力」，肉眼看懂它如何把长文 KV 显存直接砍掉 70%+！',
    products: [
      {
        id: 'mis-large-mixtral',
        name: 'Mixtral 8x7B / 8x22B & Mistral Large 2',
        category: '稀疏开源先驱与欧洲旗舰',
        releaseEra: '2023 开源 MoE 破冰者',
        tagline: '率先把开源 MoE 稀疏架构做成行业标配，让小团队也能撬动世界',
        plainIntro:
          'Mixtral 8x7B 首次向全球开发者证明了「47B 总参仅激活 13B」就能以飞快速度打败传统 70B 庞然大物；Mistral Large 2 则在多语种（英/法/德/西/中）和函数调用上极为精准。',
        specs: [
          { label: '开创意义', value: '率先推出 Apache 2.0 开源 MoE 标杆 Mixtral' },
          { label: '推理速度', value: 'Le Chat 平台结合专用推理芯片跑出每秒上千字 Flash Answers' },
          { label: '合规优势', value: '深度贴合欧盟 GDPR 与私有化本地部署要求' },
        ],
        useCases: ['欧洲多语种跨国业务客服与法务合同处理', '高吞吐低延迟企业私有化推理', '追求极速秒回的日常问答体验'],
        watchOut: '中文成语与本土网络热梗理解略逊于头部国产模型，适合偏重欧美多语种与代码场景。',
      },
      {
        id: 'mis-codestral',
        name: 'Codestral & Ministral 3B/8B 端侧小钢炮',
        category: '极速编程与离线端侧模型',
        releaseEra: '2024–2025 轻量标杆',
        tagline: '毫秒级代码自动补全，普通轻薄本也能离线飞起',
        plainIntro:
          'Codestral 专为 IDE 中间代码补全（Fill-in-the-Middle）极致打磨，敲键盘几乎零卡顿；Ministral 3B/8B 则是专为手机、汽车座舱与边缘设备设计的超低功耗离线智能引擎。',
        specs: [
          { label: 'Codestral', value: '精通 80+ 编程语言，FIM 补全速度与准确率双高' },
          { label: 'Ministral 3B/8B', value: '支持 128K 长窗口 + 滑动窗口注意力，端侧极省内存' },
          { label: 'Mistral OCR', value: '每秒解析 2,000 页复杂科研 PDF 公式与图表的专用文档引擎' },
        ],
        useCases: ['无网飞机/高铁上离线写代码补全', '把海量扫描 PDF 论文高速转成干净 Markdown 喂给 RAG', '车载与物联网设备端侧语音理解'],
        watchOut: '3B/8B 端侧模型知识储备有限，遇到冷门事实问题时应结合本地文档检索 (RAG) 使用。',
      },
      {
        id: 'mis-ocr-pixtral',
        name: 'Mistral OCR & Pixtral Large 多模态文档解析',
        category: '高精科研文档与图文理解',
        releaseEra: '2024 末–2025 生产力王牌',
        tagline: '每秒吞吐 2,000 页复杂论文公式与表格，开源多模态 RAG 最佳前哨',
        plainIntro:
          'Mistral OCR 专攻传统文字识别最头疼的双栏排布、LaTeX 复杂数学公式与跨页财报表格，能直接转出结构化 Markdown + 图表裁切；Pixtral Large（124B）则负责高分辨率图纸与多图联合推理。',
        specs: [
          { label: '文档吞吐', value: '单节点最高 ~2,000 页/分钟，精准还原 LaTeX 公式与多级表格' },
          { label: 'Pixtral Large', value: '124B 原生多模态，支持 128K 窗口内同时读入 30+ 高清图表' },
          { label: '私有合规', value: '支持企业内网自托管部署，敏感法务与科研文献零外泄' },
        ],
        useCases: ['把扫描版教材与 ArXiv 论文批量转成高质量 RAG 知识库', '跨国财报附注表格自动化抽取与核对', '工业图纸与复杂流程图结构化审查'],
        watchOut: 'OCR 极度依赖输入扫描件清晰度，手写潦草批注与严重倾斜拍照建议先做畸变校正再入库。',
      },
    ],
  },

  minimax: {
    companyId: 'minimax',
    showroomTitle: 'MiniMax 稀宇 · 海螺视频、拟真声纹与 400 万闪电注意力展厅',
    positioning: '全模态音画与情感交互领跑者：从海螺 AI 电影级视频、3 秒高拟真语音到开源 400 万上下文闪电架构',
    businessModelTag: '多模态视频语音 API + 全球情感互动应用',
    accentColor: '#ec4899',
    demoKind: 'minimax_hailuo_director',
    demoTitle: '海螺 AI 电影运镜导演台 & 声纹情感混音反诈实验室',
    demoSubtitle: '自由组合电影运镜指令与语音情绪风格，试听合成节律并直观理解「为什么 3 秒声音克隆必须防诈骗」！',
    products: [
      {
        id: 'mm-hailuo',
        name: '海螺 AI 视频 (Hailuo Video / T2V-01-Director)',
        category: '电影级运镜视频生成',
        releaseEra: '2024 末火遍全球影视圈',
        tagline: '真正听懂「推拉摇移环绕」专业导演运镜术语的 AI 摄影机',
        plainIntro:
          '凭极高的人物微表情张力、精准物理动作与「导演运镜控制」火爆海内外社交媒体，只需输入主体照片和运镜指令（如 `[推进, 左摇]`），即可拍出电影预告片级镜头！',
        specs: [
          { label: '导演模式', value: '支持 15+ 种电影级组合运镜指令精准控制构图' },
          { label: '人物一致性', value: 'Subject Reference 主体参考功能锁定同一主角跨镜头出镜' },
          { label: '画面质感', value: '微表情自然、动作幅度大且光影氛围感极强' },
        ],
        useCases: ['AI 微电影与短剧分镜连续角色拍摄', '产品广告动态镜头制作', '创意动画与 MV 视觉画面生成'],
        watchOut: '单次镜头约 6 秒，讲完整故事需要多段分镜拼接并配合统一色调与音频剪辑。',
      },
      {
        id: 'mm-speech',
        name: 'Speech-02 高拟真多语种语音 & Music-01 音乐生成',
        category: '零样本语音与全曲创作',
        releaseEra: '全球语音榜单常年领跑',
        tagline: '只需 3 秒参考音频即可高度还原音色情感，覆盖 30+ 语种与方言',
        plainIntro:
          '既能让有声书主播、游戏配音和跨国视频博主效率飙升，还能直接输入歌词生成带人声演唱和完整编曲的流行歌曲——同时也提醒大众：声音极易被克隆，转账务必核验暗语！',
        specs: [
          { label: '语音拟真度', value: '支持欢快/悲伤/惊讶/愤怒等精细情感控制与 3 秒音色复刻' },
          { label: '多语种覆盖', value: '中文普通话、粤语、英语、日语等 30+ 语种自然切换' },
          { label: '音乐生成', value: '支持纯器乐与带真情实感人声演唱的完整段落创作' },
        ],
        useCases: ['视频多语种自动配音出海', '有声小说多角色情感演绎', '独立游戏与短视频定制原创 BGM'],
        watchOut: '严禁未经授权克隆他人声音！日常接到疑似亲友语音急催汇款，立刻挂断核对家庭暗语。',
      },
      {
        id: 'mm-01',
        name: 'MiniMax-01 开源 400 万超长上下文闪电注意力模型',
        category: '线性注意力架构突破',
        releaseEra: '2025.01 架构革新开源',
        tagline: '大胆采用「闪电注意力 (Lightning Attention)」，把上下文干到 400 万 Token！',
        plainIntro:
          '传统 Transformer 序列越长算力呈平方级爆炸；MiniMax-01 把 87.5% 的层替换为线性复杂度闪电注意力 + 456B MoE（仅激活 45.9B）并全套开源，为超长记忆开辟全新技术路线。',
        specs: [
          { label: '架构突破', value: 'Lightning Attention 线性复杂度 + Softmax 混合架构' },
          { label: '惊人窗口', value: '支持高达 4,000,000 Tokens 超长序列推理' },
          { label: '开源规模', value: '456B 总参 / 45.9B 激活，同步开源视觉理解版' },
        ],
        useCases: ['整座代码库或超长连载小说全本一次性分析', '需要保持数百轮长期记忆的 AI 角色陪伴与剧本创作'],
        watchOut: '线性注意力在极端精准逐字复述上需结合混合 Softmax 层平衡，属于前沿演进方向。',
      },
    ],
  },

  stepfun: {
    companyId: 'stepfun',
    showroomTitle: '阶跃星辰 StepFun · 万亿 MoE 与原生多模态世界模型展厅',
    positioning: '锚定「多模态通往 AGI」路线：集齐文本万亿 MoE、开源视频、端到端语音与智能终端生态',
    businessModelTag: '全模态基础模型矩阵 + 开放终端合作生态',
    accentColor: '#818cf8',
    demoKind: 'stepfun_multimodal_tokens',
    demoTitle: '原生多模态统一 Token 空间 & 物理常识世界推演台',
    demoSubtitle: '自由点亮「文本 + 图像 + 语音 + 视频」多模态通道，观察它们如何被编码进同一个神经网络 Token 空间联合推理！',
    products: [
      {
        id: 'sf-step2',
        name: 'Step-2 万亿参数 MoE 语言模型 & 跃问助手',
        category: '万亿级语言基座',
        releaseEra: '国产最早落地万亿 MoE 之一',
        tagline: '深耕中文逻辑推理、文学创作与原生多模态识图解题',
        plainIntro:
          '从底层自研万亿参数稀疏混合专家架构，搭配面向大众的「跃问」App，支持拍照识万物、深度解题、长文总结以及多模态智能搜索。',
        specs: [
          { label: '参数规模', value: '万亿级总参数稀疏 MoE，知识广度与逻辑深度兼具' },
          { label: '中文底蕴', value: '中文文学润色、历史考据与多轮复杂对话流畅度优异' },
          { label: '终端生态', value: '与多家国产手机、智能汽车座舱深度落地多模态交互' },
        ],
        useCases: ['日常随手拍照识花草/古迹/复杂说明书', '深度文案撰写与多角度商业策划', '车载语音自然多模态指令交互'],
        watchOut: '拍照识图遇到反光金属铭牌或模糊小字时，凑近对焦拍清局部能大幅提升识别率。',
      },
      {
        id: 'sf-video',
        name: 'Step-Video-T2V (30B) & Step-Video-TI2V 开源视频模型',
        category: '大规模开源视频生成',
        releaseEra: '2025 开源重磅',
        tagline: '300 亿参数开源视频巨兽，原生支持高达 204 帧流畅电影级长镜头',
        plainIntro:
          '慷慨开源当时全球参数量领先的视频生成模型与视频直接偏好优化（Video-DPO）方案，在复杂运动规律、中国传统文化场景与高帧率连贯性上表现惊艳。',
        specs: [
          { label: '开源体量', value: '30B 参数 DiT 视频模型 + 深度压缩 3D-VAE (16×16×8)' },
          { label: '对齐创新', value: '引入 Video-DPO 人类美学偏好对齐显著减少画面畸变' },
          { label: '图生扩展', value: 'TI2V 版本支持灵活运动幅度控制与动漫/写实双风格' },
        ],
        useCases: ['影视与动画团队开源私有化视频生成管线', '学术界研究视频生成与物理世界建模的黄金基线'],
        watchOut: '30B 满血版显存需求高，个人创作者可优先使用云端镜像或等待社区量化蒸馏版本。',
      },
      {
        id: 'sf-audio',
        name: 'Step-Audio 开源端到端语音交互大模型',
        category: '开源实时语音大模型',
        releaseEra: '2025 开源生态',
        tagline: '130B 开源语音大脑：会说各地方言、会控制语速情绪、甚至能即兴 RAP 唱歌！',
        plainIntro:
          '把语音理解、思考推理与情感语音生成融为一体并全面开源，支持粤语/四川话等多种中文方言、情绪切换与低延迟实时对话，让开发者也能免费自建类 GPT-4o 语音体验。',
        specs: [
          { label: '核心架构', value: '双码本语音 Token 统一建模（语义 + 声学细节兼得）' },
          { label: '方言与情绪', value: '支持多方言、语速/音量/情绪细腻调控与韵律说唱' },
          { label: '开源价值', value: '填补行业高质量开源端到端中文语音大模型空白' },
        ],
        useCases: ['方言友好型客服与文旅导览数字人', '语音互动教育玩具与智能座舱', '实时情感播客与交互式有声剧'],
        watchOut: '嘈杂背景环境下建议配合前端硬件降噪麦克风阵列，避免误唤醒打断。',
      },
    ],
  },
};
