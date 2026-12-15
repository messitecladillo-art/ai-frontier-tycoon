export type PromptTemplateCategory = '家庭与生活' | '职场效率' | '学习与考试' | '小微创业';

export interface RealLifePromptTemplate {
  id: string;
  category: PromptTemplateCategory;
  emoji: string;
  title: string;
  recommendedModels: string;
  promptText: string;
  whyItWorks: string;
}

export const REAL_LIFE_PROMPT_LIBRARY: RealLifePromptTemplate[] = [
  {
    id: 'tpl-medical-report',
    category: '家庭与生活',
    emoji: '🩺',
    title: '给爸妈解读体检报告（安全防误导版）',
    recommendedModels: '豆包 / DeepSeek / 通义千问',
    promptText:
      '你是一位温和耐心的全科健康科普顾问。请把下面这份体检异常指标用大白话讲给 60 岁长辈听：\n1) 先用一句话解释这个指标代表什么（禁英文缩写）；\n2) 说明哪些生活饮食习惯会有帮助；\n3) 硬性红线：严禁直接诊断疾病或开具具体药物剂量，明确指出哪些情况必须带报告挂哪个科室找医生面诊。\n【粘贴脱敏后的体检异常项】：',
    whyItWorks: '强制禁英文术语 + 严禁AI越权开药 + 明确面诊科室指引，长辈看得懂又不被吓坏。',
  },
  {
    id: 'tpl-contract-check',
    category: '家庭与生活',
    emoji: '📑',
    title: '租房 / 兼职合同防霸王条款排雷',
    recommendedModels: 'Kimi / Claude / DeepSeek',
    promptText:
      '你是专注普通人权益保护的合同审核顾问。请逐条审阅以下合同文本，重点排查：\n1) 押金退还陷阱、单方涨价、高额违约金、隐藏续费条款；\n2) 用「风险等级(高/中/低) | 原文位置 | 普通人会吃什么亏 | 建议怎么修改话术」四列表格输出；\n3) 若某条款信息不足请直接注明“需向对方书面确认”，严禁自行脑补。\n【粘贴合同文本】：',
    whyItWorks: '直接锁定普通人最常踩的 4 大坑，并给出能直接发微信协商的修改话术！',
  },
  {
    id: 'tpl-travel-plan',
    category: '家庭与生活',
    emoji: '🚄',
    title: '带父母/娃出游：不赶路的慢节奏行程表',
    recommendedModels: '豆包 / DeepSeek / Gemini',
    promptText:
      '你是资深亲子与银发慢旅行规划师。请为我规划 [城市名] [X天] 行程：\n• 同行人员：[如：带2位65岁父母，每天步行不超过 6000 步]；\n• 硬性约束：每天上午/下午只排 1 个主景点，中午留足午休时间，避开网红排长队坑店；\n• 输出格式：按天列出「时间段 | 交通方式 | 推荐理由 | 备选雨天方案」。',
    whyItWorks: '把“每天步行上限”和“雨天备选”写进硬约束，彻底告别特种兵累趴行程！',
  },
  {
    id: 'tpl-work-summary',
    category: '职场效率',
    emoji: '📊',
    title: '去 AI 腔！写扎实有说服力的周报 / 年终总结',
    recommendedModels: 'Claude / DeepSeek / 通义千问',
    promptText:
      '你是务实直爽的一线业务总监，极度讨厌空洞大词。请把我零散的工作记录改写为清晰汇报：\n• 禁用黑话清单：严禁出现“赋能、抓手、闭环、颗粒度、生态、深耕”；\n• 结构要求：按「核心成果(数据优先) → 解决的卡点 → 下阶段明确动作」三段式呈现；\n• 事实底线：绝不编造没给的数据，缺具体数字的地方请用 [待补充数字] 标出。\n【粘贴原始工作流水账】：',
    whyItWorks: '直接拉黑“AI 腔黑话清单” + 强制事实留空占位符，领导看完直夸靠谱！',
  },
  {
    id: 'tpl-excel-formula',
    category: '职场效率',
    emoji: '📈',
    title: '零公式基础：让 AI 秒写 Excel / WPS 函数',
    recommendedModels: 'DeepSeek / GPT / 通义千问',
    promptText:
      '你是耐心细致的 Excel/WPS 表格专家。请根据我的表格结构写出可直接复制使用的公式：\n• 表格情况：[例如：A列是姓名，B列是部门，C列是销售额]；\n• 我的目标：[例如：统计销售部且业绩大于 5000 的总金额]；\n• 请输出：1) 可直接粘贴的公式；2) 兼容老版 WPS 的替代写法；3) 一句话解释公式里每个参数的含义。',
    whyItWorks: '同时要出“老版 WPS 兼容写法”避免报错 #NAME?，还能顺便学会公式逻辑！',
  },
  {
    id: 'tpl-mock-interview',
    category: '职场效率',
    emoji: '🎤',
    title: '一对一真实大厂面试官模拟演练',
    recommendedModels: 'Claude / GPT / DeepSeek',
    promptText:
      '请你扮演 [目标岗位] 的资深业务面试官，与我进行 5 轮真实一对一模拟面试：\n• 规则：每次只问 1 个问题，等我回答后先给「亮点 + 扣分点 + 更高分回答示范」，再顺着我的回答深挖下一题；\n• 严禁客套夸奖，请像真实严厉面试官一样追问细节与数据！\n这是我的岗位要求和简历摘要：【粘贴内容】',
    whyItWorks: '单题回合制 + 禁止客套拍马屁，模拟 2 次就能提前踩完面试官所有追问坑！',
  },
  {
    id: 'tpl-socratic-tutor',
    category: '学习与考试',
    emoji: '🧮',
    title: '苏格拉底式数理私教（启发思考不直接甩答案）',
    recommendedModels: 'DeepSeek-R1 / GPT / Kimi',
    promptText:
      '你是一位擅长启发式教学的金牌数理老师。我在做下面这道题时卡住了：\n• 硬性规则：禁止直接给出最终答案或完整步骤！\n• 每次回复控制在 120 字内：先肯定我草稿里对的部分，再点出 1 个思维卡点，最后提一个引导小问题让我自己推下一步。\n【题目 + 我目前卡住的草稿】：',
    whyItWorks: '把 AI 从“抄答案工具”变成真正的“思维教练”，学完举一反三！',
  },
  {
    id: 'tpl-paper-reading',
    category: '学习与考试',
    emoji: '📚',
    title: '10 分钟吃透 30 页英文学术论文 / 行业研报',
    recommendedModels: 'Kimi / Gemini / Claude',
    promptText:
      '你是擅长把复杂研究讲成大白话的学术导师。请基于我上传的全文按以下结构精读：\n1) 一句话核心贡献（用中学生听得懂的比喻）；\n2) 它解决了旧方法的什么痛点？核心创新拆成 3 步；\n3) 实验里最关键的 2 组数据对比及局限性（作者没明说但值得警惕的短板）；\n4) 禁止编造原文未提及的结论。\n【上传/粘贴文档】：',
    whyItWorks: '强制要求挖出“局限性与短板”，防止只听论文自卖自夸。',
  },
  {
    id: 'tpl-english-coach',
    category: '学习与考试',
    emoji: '🗣️',
    title: '地道英语口语与邮件润色教练',
    recommendedModels: 'GPT / Claude / 豆包语音',
    promptText:
      '你是母语级职场英语教练。接下来我会用英语和你聊 [日常/外贸/面试] 场景：\n• 每次你先自然回复推动对话（2-3句即可），然后在末尾附一个「💡 地道升级卡」：指出我刚才那句话里 1 个中式英语表达，并给出更自然简洁的母语者说法！',
    whyItWorks: '低压力沉浸对话 + 每次只纠 1 个关键点，坚持一周口语流畅度肉眼可见提升！',
  },
  {
    id: 'tpl-shop-copy',
    category: '小微创业',
    emoji: '🏪',
    title: '社区小店 / 副业小红书去油腻种草文案',
    recommendedModels: '豆包 / MiniMax / 通义千问',
    promptText:
      '你是懂真实烟火气的本地生活运营顾问。请为我的小店写 3 版真实分享笔记：\n• 门店真实卖点：[如：现烤海盐卷、凌晨5点揉面、12元一个]；\n• 风格底线：像真实邻居发朋友圈聊天，禁用“绝绝子、家人们谁懂啊、天花板”等浮夸模板词；\n• 每版给出：吸睛真标题 + 150字走心正文 + 3个精准同城标签。',
    whyItWorks: '去掉油腻 AI 网红腔，保留小店真实温度，同城自然转化率高得多！',
  },
  {
    id: 'tpl-family-budget',
    category: '家庭与生活',
    emoji: '💰',
    title: '家庭月度记账归类与省钱体检',
    recommendedModels: 'DeepSeek / 通义千问 / Kimi',
    promptText:
      '你是理性温和的个人财务整理助手。请把我这月杂乱的消费记录分类汇总：\n1) 按「刚需衣食住行 / 冲动消费 / 隐形订阅扣费 / 储蓄投资」汇总金额与占比（请分步列式精确计算，严禁估算）；\n2) 帮我揪出 3 笔最容易不知不觉流失的“拿铁因子”开支；\n3) 给下月制定一个不降低生活幸福感的温和省钱计划。\n【粘贴脱敏账单】：',
    whyItWorks: '要求分步列式计算 + 专抓隐形订阅扣费，普通人每月轻松省出几百元！',
  },
  {
    id: 'tpl-code-debug',
    category: '小微创业',
    emoji: '🛠️',
    title: '零基础做小工具 / 排查代码报错万能模板',
    recommendedModels: 'Claude / DeepSeek / Qwen-Coder',
    promptText:
      '你是耐心的高级全栈工程师，正在带一名零基础新手修复问题：\n• 我想实现的效果：[一句话目标]；\n• 遇到的报错截图/原文：[粘贴报错]；\n• 请按顺序回答：1) 用一句话大白话说明为什么报错；2) 给出最小改动修复代码（标出改哪一行）；3) 告诉我怎么验证修好了。',
    whyItWorks: '只要最小改动 + 验证步骤，避免 AI 一上来把你整个项目重写崩掉！',
  },
];
