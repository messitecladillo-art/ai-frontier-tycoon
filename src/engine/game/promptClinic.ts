/**
 * Wave 22 (Phase BZ): Interactive Prompt X-Ray Clinic ("为什么我的提问总换来 AI 废话？")
 * Lets everyday users toggle 4 surgical prompt upgrades and compare live score + before/after AI outputs.
 */

export interface PromptUpgradeSwitches {
  role: boolean; // + 角色与受众视角
  context: boolean; // + 背景与具体素材
  format: boolean; // + 输出结构与字数
  guardrail: boolean; // + 反面红线 / 禁止编造
}

export interface PromptClinicCase {
  id: string;
  category: '职场提效' | '求职学习' | '生活防坑' | '自媒体/代码';
  title: string;
  badPrompt: string;
  badAiReply: string;
  diagnosis: string;
  fragments: {
    role: string;
    context: string;
    format: string;
    guardrail: string;
  };
  goodAiReply: string;
}

export const PROMPT_CLINIC_CASES: PromptClinicCase[] = [
  {
    id: 'weekly_report',
    category: '职场提效',
    title: '写周报：告别假大空“赋能抓手”',
    badPrompt: '帮我写一份这周的工作周报。',
    badAiReply:
      '本周我围绕部门核心战略，深入推进各项业务落地，积极赋能跨团队协作，取得了阶段性显著成果，下周将继续聚焦重点难点，再创佳绩……（全是废话，领导一看就知道是 AI 糊弄的！）',
    diagnosis: '没有给 AI 你的真实工作内容、受众是谁和字数结构，AI 只能用最高概率的“职场空话模板”凑字数。',
    fragments: {
      role: '请你担任资深互联网运营总监，帮我给直属老板写一份干练的周报。',
      context: '本周我实际完成了：1) 上线新品活动页，转化率从 2.1% 升到 3.4%；2) 复盘了 15 条客诉，定位出物流短信延迟问题。',
      format: '按「本周量化成果（3 条以内）/ 暴露问题与方案 / 下周重点」三段输出，总字数控制在 220 字内。',
      guardrail: '严禁使用“赋能、抓手、闭环、显著成效”等空洞套话，严禁编造我没有提供的数据。',
    },
    goodAiReply:
      '【本周量化成果】\n1. 新品活动页如期上线，页面转化率由 2.1% 提升至 3.4%（+1.3pp）。\n2. 梳理 15 条近期客诉，锁定核心痛点为物流节点短信延迟。\n【问题与方案】已联系技术排查短信通道队列，预计下周二前修复。\n【下周重点】跟进短信延迟修复验收，并启动老客复购券 A/B 测试。',
  },
  {
    id: 'resume_polish',
    category: '求职学习',
    title: '改简历：从流水账变成 STAR 亮眼战绩',
    badPrompt: '帮我把这段简历改得更好看一点：我负责公众号运营，每天发文章。',
    badAiReply:
      '负责公司官方新媒体矩阵全链路运营，统筹内容生态建设，极大提升了品牌曝光度与用户粘性。（空泛拔高，面试官一追问数据立刻露馅！）',
    diagnosis: '只说“改好看一点”，AI 会疯狂堆砌华丽形容词；必须要求用 STAR 法则，并把缺失的数据留出 [待填空] 占位符！',
    fragments: {
      role: '请你扮演大厂 HR 招聘负责人，帮应届生润色简历中的实习经历。',
      context: '我的真实经历：在校园/实习期负责公众号日更 3 个月，写过 2 篇阅读量破 5000 的干货推文，整理过读者选题表。',
      format: '改写成 2 条符合「动词 + 具体做法 + 量化结果」STAR 结构的简历 bullet，每条不超过 45 字。',
      guardrail: '不要杜撰我没做过的 KPI；如果缺转化率等数据，请用【待补充：具体数字】标出来提醒我。',
    },
    goodAiReply:
      '• 主导公众号 3 个月高频内容运营，搭建读者需求选题库，独立产出 2 篇 5000+ 阅读干货爆文。\n• 优化推文标题与排版节奏，带动单篇平均打开率提升【待补充：X%】、累计新增精准关注【待补充：X 人】。',
  },
  {
    id: 'contract_audit',
    category: '生活防坑',
    title: '查租房合同：精准揪出隐藏霸王条款',
    badPrompt: '帮我看看这个租房合同有没有问题。',
    badAiReply:
      '这是一份比较标准的房屋租赁合同，建议您仔细核对租金金额、租期和押金退还方式，并在签字前确认房东身份。（正确的废话，没帮你揪出具体陷阱！）',
    diagnosis: '没有给 AI 明确的审查视角（租客利益优先）和风险清单，AI 就会四平八稳地打太极。',
    fragments: {
      role: '请你作为专注租客维权的法务顾问，逐条排查租房合同中的隐蔽坑点。',
      context: '条款摘录：“租期内任意自然损耗维修费由乙方承担；提前退租押金全扣且需另赔 2 个月违约金；房东提前 7 天通知即可收回房屋。”',
      format: '输出「高危红灯条款 / 潜在损失 / 可直接发给中介的温和修改话术」三栏清单。',
      guardrail: '只分析我贴出的条款，明确标注“本建议仅供风险提示，重大纠纷请咨询执业律师”，禁止自行编造法条编号。',
    },
    goodAiReply:
      '🔴 高危坑 1：「自然损耗由租客承担」→ 老化漏水/家电寿命到期本应房东负责。\n💬 谈判话术：“自然老化损耗建议按惯例由房东维修，人为损坏我方承担，咱把这句写清楚双方都安心。”\n🔴 高危坑 2：「单方 7 天收房却要求租客赔 2 月违约金」→ 权责严重不对等，应改为双方违约赔付对等。\n⚠️ 注：以上为常见风险排查参考，涉及大额纠纷请咨询执业律师。',
  },
  {
    id: 'teach_kid',
    category: '求职学习',
    title: '给孩子讲题：启发思考而不是直接甩答案',
    badPrompt: '给孩子讲一下什么是鸡兔同笼，或者直接把这道题做出来。',
    badAiReply:
      '设鸡有 x 只，兔有 y 只，列二元一次方程组 x+y=35, 2x+4y=94，解得 x=23, y=12。（直接甩初中方程，小学四年级孩子完全听懵，还养成了抄答案习惯！）',
    diagnosis: '没有限定孩子的年级认知水平，也没禁止直接给最终答案，AI 默认按成人最高效解题模式输出。',
    fragments: {
      role: '请你扮演温柔幽默的小学四年级数学特级教师，擅长用故事启发孩子思考。',
      context: '题目：笼子里有鸡和兔共 10 个头、28 条腿。孩子还没学过设未知数 x。',
      format: '用“吹口哨抬脚法”分 3 步讲透，每步只说 2 句大白话，并在最后留 1 道超简单小思考题让孩子回答。',
      guardrail: '绝对不要使用方程 x/y，不要一口气直接说出最终几只鸡几只兔，引导孩子自己算出来。',
    },
    goodAiReply:
      '🐥 第 1 步：想象你吹了一声哨子，让笼子里所有小动物都抬起 2 条腿！\n🐇 第 2 步：10 只小动物一共抬起了 20 条腿，地上还剩几条腿呢？（28 - 20 = 8 条！）\n💡 第 3 步：鸡只有 2 条腿已经一屁股坐地上了，地上剩下的 8 条腿全是谁的呀？每只兔子还剩 2 条腿在地上，你猜猜有几只兔子？',
  },
  {
    id: 'xiaohongshu_copy',
    category: '自媒体/代码',
    title: '写探店/种草文案：去除腻味营销腔',
    badPrompt: '帮我写一篇小红书咖啡店探店爆款文案。',
    badAiReply:
      '家人们谁懂啊！！宝藏神仙咖啡馆被我挖到了！！绝绝子yyds，一口惊艳味蕾，赶紧冲！！（千篇一律的 AI 营销味，读者 0.5 秒就划走了！）',
    diagnosis: '没有给真实细节体验和禁用词，AI 会召唤全网最泛滥的网红口癖。',
    fragments: {
      role: '请你用“挑剔但真诚的本地生活老饕”口吻写一篇真实探店笔记。',
      context: '真实体验：老城区巷子里的社区小店，手冲耶加雪菲 28 元酸度干净；缺点是只有 4 张桌子，周末要排队 20 分钟。',
      format: '给出 3 个克制吸睛的标题 + 150 字正文（包含 2 个真实优点 + 1 个客观缺点避坑提示）。',
      guardrail: '严禁出现“家人们谁懂、绝绝子、yyds、天花板、冲就完了”等油腻营销词！',
    },
    goodAiReply:
      '标题候选：1) 藏在老巷里的 28 元手冲：好喝，但周末真的没座  2) 不吹不黑，这家 4 张桌的社区咖啡凭啥回头客不断\n正文：路过顺手点了一杯 28 元水洗耶加雪菲，入口柑橘酸干净利落，尾韵没有焦苦味，性价比在市区很能打。但提前说个劝退点：店里只有 4 张小桌，周末下午基本要等 20 分钟，更推荐工作日顺路打包带走。',
  },
  {
    id: 'debug_code',
    category: '自媒体/代码',
    title: '排代码报错：一次定位根因而不是瞎猜',
    badPrompt: '我的 Python 代码报错了，帮我修一下。',
    badAiReply:
      'Python 报错有很多常见原因，可能是缩进错误、包没安装或者拼写错误，请检查一下您的代码。（没有贴报错栈和环境，AI 只能盲人摸象！）',
    diagnosis: '排错提问的黄金铁三角是「目标预期 + 完整报错信息 + 最小复现代码」，缺一不可。',
    fragments: {
      role: '请你作为精通 Python 与工程排错的资深后端工程师。',
      context: '环境 Python 3.11，在读取 UTF-8 中文 CSV 时报错：`UnicodeDecodeError: gbk codec can\'t decode byte 0x80`（Windows 系统）。',
      format: '按「一句话根因 → 1 行修复代码 → 为什么只在 Windows 触发」三步回答。',
      guardrail: '不要重写我整份脚本，也不要给出过时的 Python 2 写法。',
    },
    goodAiReply:
      '🔍 根因：Windows 上 Python 的 `open()` 默认按系统本地编码 GBK 打开文件，碰到 UTF-8 中文就会炸。\n✅ 修复：`with open("data.csv", "r", encoding="utf-8-sig") as f:`（带 `-sig` 还能顺手吃掉 Excel 导出的 BOM 头）。\n💡 原因：macOS/Linux 默认编码是 UTF-8，所以同一份代码往往“在同事电脑上好好的，到你 Windows 上就报错”。',
  },
];

export interface PromptClinicEvaluation {
  score: number;
  grade: '废话盲盒' | '及格可用' | '职场高手' | '大师级精准指令';
  assembledPrompt: string;
  activeCount: number;
  missingTips: string[];
}

export function evaluatePromptClinic(
  clinicCase: PromptClinicCase,
  switches: PromptUpgradeSwitches
): PromptClinicEvaluation {
  const parts: string[] = [];
  const missingTips: string[] = [];
  let score = 20;

  if (switches.role) {
    parts.push(`【角色】${clinicCase.fragments.role}`);
    score += 18;
  } else {
    missingTips.push('缺少角色/受众视角（AI 不知道该用什么口吻说话）');
  }

  if (switches.context) {
    parts.push(`【背景】${clinicCase.fragments.context}`);
    score += 24;
  } else {
    missingTips.push('缺少具体事实素材（AI 只能胡编空话凑字数）');
  }

  if (switches.format) {
    parts.push(`【格式】${clinicCase.fragments.format}`);
    score += 18;
  } else {
    missingTips.push('缺少结构与字数限制（AI 容易长篇大论）');
  }

  if (switches.guardrail) {
    parts.push(`【红线】${clinicCase.fragments.guardrail}`);
    score += 16;
  } else {
    missingTips.push('缺少反面约束（容易出现套话或幻觉编造）');
  }

  const activeCount = [switches.role, switches.context, switches.format, switches.guardrail].filter(
    Boolean
  ).length;

  const assembledPrompt =
    activeCount === 0 ? clinicCase.badPrompt : parts.join('\n');

  const grade: PromptClinicEvaluation['grade'] =
    score >= 90
      ? '大师级精准指令'
      : score >= 70
      ? '职场高手'
      : score >= 45
      ? '及格可用'
      : '废话盲盒';

  return {
    score,
    grade,
    assembledPrompt,
    activeCount,
    missingTips,
  };
}
