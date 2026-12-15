import { computeAiLiteracyRank } from './aiLiteracyQuiz';
import type { GameState } from './types';

export type RealWorldPersonaId =
  | 'student'
  | 'office_pro'
  | 'indie_dev'
  | 'smb_boss'
  | 'family_beginner';

export interface GrowthBlueprintSpec {
  id: RealWorldPersonaId;
  emoji: string;
  label: string;
  tagline: string;
  freeToolStack: string[];
  weeks: Array<{ weekLabel: string; goal: string; action: string }>;
  antiScamRules: string[];
}

export const REAL_WORLD_BLUEPRINTS: Record<RealWorldPersonaId, GrowthBlueprintSpec> = {
  student: {
    id: 'student',
    emoji: '🎓',
    label: '大学生 / 考研学术',
    tagline: '用 AI 当苏格拉底私教、读百页英文论文、练口语与写实验报告，拒绝无脑抄袭',
    freeToolStack: [
      'Kimi / DeepSeek-R1（免费读长 PDF 论文与推导数学步骤）',
      '通义千问 Qwen（中文文献综述与双语精译）',
      '豆包语音（免费练雅思/四六级英语口语陪练）',
    ],
    weeks: [
      {
        weekLabel: '第 1 周 · 提问觉醒',
        goal: '告别一句话随手问，掌握「角色 + 约束 + 分步讲透」三段式提问',
        action: '挑 1 门最难的专业课，用“别直接给答案，一步步启发我”让 AI 陪你做 5 道错题。',
      },
      {
        weekLabel: '第 2 周 · 长文档研读',
        goal: '把 30 页 PDF 论文拆成结构化笔记 + 批判性追问',
        action: '上传论文后强制要求“每条结论必须注明原页码/章节，没写明就说不知道”。',
      },
      {
        weekLabel: '第 3 周 · 开源本地化尝鲜',
        goal: '在自己笔记本上用 Ollama 跑通 Qwen2.5-7B 离线私有模型',
        action: '参考 Lab 3 现实硬件速查器，体验断网也能跑 AI 的底层原理！',
      },
      {
        weekLabel: '第 4 周 · 搭出个人学习小 Agent',
        goal: '用 Lab 5 导出的 Python 模板搭一个自动整理课程笔记的小助手',
        action: '把错题本建成小型知识库（RAG），开启期末/考研复习外挂！',
      },
    ],
    antiScamRules: [
      '绝不花几千块买“保过 AI 提示词速成班”——所有好提示词本质都是把需求讲清楚！',
      '论文引用务必核对原文出处，严防 AI 幻觉编造不存在的文献！',
      '不要让 AI 全文代写毕业论文，而是让它做审稿人挑刺与润色逻辑。',
    ],
  },
  office_pro: {
    id: 'office_pro',
    emoji: '💼',
    label: '职场办公 / 运营文案',
    tagline: '周报、PPT 大纲、Excel 公式、会议纪要与竞品调研效率翻 3 倍',
    freeToolStack: [
      'DeepSeek / 通义千问（高质感公文、复盘与 Excel 公式生成）',
      'Kimi（一口气吃下 10 份行业研报提炼对比表格）',
      'MiniMax / 豆包（活动短视频脚本、配音与脑暴灵感）',
    ],
    weeks: [
      {
        weekLabel: '第 1 周 · 去 AI 腔写作',
        goal: '用「禁用词清单 + 附带 2 篇自己过往文章」让 AI 学会你的真实口吻',
        action: '把本周周报改写为「数据成果 + 风险预警 + 下周排期」一页纸结构。',
      },
      {
        weekLabel: '第 2 周 · 表格与会议自动化',
        goal: '不再手写复杂 VLOOKUP/透视表，让 AI 生成并解释每一步公式',
        action: '把脱敏后的 30 分钟会议录音转写文本喂给 AI，10 秒产出责任人与 DDL 表。',
      },
      {
        weekLabel: '第 3 周 · 建立个人提示词资产库',
        goal: '沉淀 5 个高频复用模板（发邮件、写活动方案、客户异议话术）',
        action: '直接从游戏「AI 普及中心 → 12 套生活提示词」复制并微调成你的行业版！',
      },
      {
        weekLabel: '第 4 周 · 多模型协同工作流',
        goal: '用慢思考模型定逻辑，用快模型润色文案，用计算器/表格核对数字',
        action: '做到“绝不上传公司未脱敏客户手机号与机密合同”的安全红线！',
      },
    ],
    antiScamRules: [
      '公司涉密财报与客户隐私先脱敏再发云端 AI，或优先用企业内网私有化部署。',
      '数据统计必须人工复核原表，防止大模型心算出错导致汇报事故。',
      '把省下来的时间投入跨部门沟通与业务判断，这才是 AI 替代不了的护城河。',
    ],
  },
  indie_dev: {
    id: 'indie_dev',
    emoji: '💻',
    label: '独立开发 / 程序员',
    tagline: '掌握 Claude/DeepSeek 结对编程、RAG、MCP 工具链与开源推理优化',
    freeToolStack: [
      'Claude / DeepSeek-Coder（架构设计与复杂 Bug 定位）',
      'Ollama / vLLM（本地 INT4 量化部署 Qwen2.5-Coder / DeepSeek-R1）',
      'OpenAI SDK + MCP 协议（一套代码无缝切换国内外全部模型）',
    ],
    weeks: [
      {
        weekLabel: '第 1 周 · Token 与成本精细化',
        goal: '用上下文裁剪 + Prompt Caching + 路由分层砍掉 70% API 账单',
        action: '简单分类走低价小模型，复杂推理走慢思考/旗舰模型。',
      },
      {
        weekLabel: '第 2 周 · 亲手写一个端到端 RAG',
        goal: '切分文档 + 向量检索 + 引用溯源 + 拒绝回答未知问题',
        action: '参考 Lab 2 Mini-RAG 与数据排毒流程，建立回归评测集。',
      },
      {
        weekLabel: '第 3 周 · 接入 MCP 与防提示词注入',
        goal: '下载 Lab 5 导出的 my_agent.py，挂上真实数据库/Webhook 工具',
        action: '严格隔离系统指令与外部不可信文本，敏感写操作强制二次确认。',
      },
      {
        weekLabel: '第 4 周 · 原理深潜与微调评估',
        goal: '通关全 6 座 CS336 实验台，理解 BPE / RoPE / KV-Cache / MoE / GRPO',
        action: '先用 Prompt + RAG 跑通业务闭环，确认有 ROI 再考虑 LoRA 微调！',
      },
    ],
    antiScamRules: [
      'AI 写的代码必须有自动化单元测试兜底，绝不闭眼上线生产库！',
      '不要一上来就花大钱微调训练——90% 工程问题靠 RAG + 好提示词 + 工具调用解决。',
      '所有 API Key 走环境变量，严禁写死在前端代码仓库里！',
    ],
  },
  smb_boss: {
    id: 'smb_boss',
    emoji: '🏢',
    label: '中小企业老板 / 创业者',
    tagline: '算清 AI 单位经济账（ROI），用小成本落地真提效，绝不当算力冤大头',
    freeToolStack: [
      'DeepSeek / 豆包 / 通义 API（每百万 Token 仅需 ¥2~¥6，远低于人工）',
      '单卡 RTX 4090 / 私有知识库 RAG（保障客户资料不出公司大门）',
      '企业微信 / 飞书 + MCP 轻量自动化机器人',
    ],
    weeks: [
      {
        weekLabel: '第 1 周 · 算清痛点与 ROI',
        goal: '列出公司最重复耗时的 3 个环节（客服、报价单、售后分类）',
        action: '先用云端 API 花 ¥100 测出真实效果，再决定要不要买显卡自建！',
      },
      {
        weekLabel: '第 2 周 · 知识库化与防翻车护栏',
        goal: '把产品价格表与退换货红线做成官方知识库，禁止 AI 擅自承诺折扣',
        action: '把客服模型的 Temperature 锁定在 0.1~0.2，彻底杜绝“1元买车”事故。',
      },
      {
        weekLabel: '第 3 周 · 团队全员 AI 扫盲',
        goal: '让销售、财务、行政用本作「自由科普游学模式」1 小时玩懂 AI 边界',
        action: '设立内部“每月 AI 提效奖”，奖励把流程跑顺的一线员工。',
      },
      {
        weekLabel: '第 4 周 · 渐进私有化升级',
        goal: '当月度 API 账单超过 ¥4,000 或涉及敏感客户数据时再评估购卡',
        action: '参考 Lab 3 盈亏平衡表，用 INT4 量化最大化单卡并发收益！',
      },
    ],
    antiScamRules: [
      '警惕任何收 30 万号称“给您从头训练公司专属大模型”的外包——绝大多数只需 RAG！',
      '拒绝盲目囤卡：算力硬件贬值快，先验证业务现金流再按需扩机柜。',
      '永远保留人类终审节点，特别是报价、合同签约与财务打款环节。',
    ],
  },
  family_beginner: {
    id: 'family_beginner',
    emoji: '🏡',
    label: '银发长辈 / 零基础大众',
    tagline: '像跟热心邻家小孩聊天一样用 AI，查菜谱、看体检单、防电信诈骗！',
    freeToolStack: [
      '豆包 / 腾讯元宝 / Kimi 手机 App（免费、能直接按住说普通话！）',
      '微信语音转文字配合 AI 帮忙写祝福语、查旅游路线',
    ],
    weeks: [
      {
        weekLabel: '第 1 周 · 开口聊起来',
        goal: '学会直接按语音键问生活小事：今晚做什么菜、空调怎么除湿',
        action: '把 AI 当成耐心无限的百科助手，听不懂就说“请用大白话再讲简单点”。',
      },
      {
        weekLabel: '第 2 周 · 健康科普与出游管家',
        goal: '拍下体检单箭头指标请 AI 解释名词，再带着问题去正规医院看医生',
        action: '规划一次 3 天周边慢游，要求“每天步行不超过 5000 步、推荐清淡餐馆”。',
      },
      {
        weekLabel: '第 3 周 · 练就 AI 反诈火眼金睛',
        goal: '记住：如今 AI 3 秒就能模仿亲人声音甚至实时换脸视频！',
        action: '和家人约定一个“家庭暗语”，凡是视频/电话急着要转钱，必先挂断回拨核实！',
      },
      {
        weekLabel: '第 4 周 · 享受创作乐趣',
        goal: '让 AI 帮自己把人生故事整理成回忆录、写首给孙辈的像素小诗',
        action: 'AI 不可怕，它是人人免费可用的新时代老花镜和笔记本！',
      },
    ],
    antiScamRules: [
      'AI 不能替代医生开处方药！身体不适务必去正规医院挂号面诊。',
      '凡是宣称“AI 稳赚炒股神器”“花 2980 学 AI 躺赚月入十万”的直播间，100% 是骗局！',
      '遇到亲友视频突然借钱，请对方摸下鼻子侧脸并挂断重拨原手机号确认。',
    ],
  },
};

export function exportBlueprintMarkdown(
  personaId: RealWorldPersonaId,
  gs: GameState
): string {
  const spec = REAL_WORLD_BLUEPRINTS[personaId];
  const rank = computeAiLiteracyRank(gs);
  return [
    `# 我的 30 天现实 AI 实战成长路线图（${spec.emoji} ${spec.label}）`,
    `> 生成自《算力纪元：AI 全球智算漫游记》 · 玩家「${gs.companyName}」 · 当前认知段位：${rank.badge} ${rank.title} (${rank.score}/100)`,
    '',
    `## 核心目标`,
    spec.tagline,
    '',
    `## 零门槛免费主力工具栈`,
    ...spec.freeToolStack.map((t) => `- ${t}`),
    '',
    `## 4 周行动里程碑`,
    ...spec.weeks.flatMap((w) => [`### ${w.weekLabel}`, `- **目标**：${w.goal}`, `- **本周动手**：${w.action}`, '']),
    `## 防坑反诈三铁律`,
    ...spec.antiScamRules.map((r, i) => `${i + 1}. ${r}`),
  ].join('\n');
}
