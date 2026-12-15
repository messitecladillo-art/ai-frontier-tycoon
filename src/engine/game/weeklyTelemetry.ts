import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import type { GameState, LabId, WeeklyFinancialReport, WorldSceneId } from './types';
import { ALL_COMPANIES } from './worldData';

export interface StrategicAdviceItem {
  id: string;
  priority: 'critical' | 'opportunity' | 'explore';
  badge: string;
  title: string;
  detail: string;
  targetLab?: LabId;
  targetScene?: WorldSceneId;
}

/**
 * Generates up to 2 concrete, data-driven next-week strategic recommendations
 * based on the player's actual financial report, AI stack health, and exploration progress.
 */
export function buildNextWeekStrategicAdvice(
  gs: GameState,
  report: WeeklyFinancialReport | null
): StrategicAdviceItem[] {
  const tips: StrategicAdviceItem[] = [];

  if (gs.stack.isOom || (report && report.oomPenaltyRmb > 0)) {
    tips.push({
      id: 'fix-oom',
      priority: 'critical',
      badge: '止血优先级 #1',
      title: '立即解决显卡 OOM 爆格，停掉事故赔付',
      detail: '前往 Lab 3 开启 INT4 量化压缩显存（立省约 72%），或到绿厂算力找老黄升级大显存卡。',
      targetLab: 'lab3',
    });
  }

  if (
    (report && report.hallucinationPenaltyRmb >= 600) ||
    (gs.stack.poisonLeakCount > 0 && !gs.completedLabs.lab2)
  ) {
    tips.push({
      id: 'fix-hallucination',
      priority: 'critical',
      badge: '降幻觉提口碑',
      title: '清除训练集投毒语料 + 压低采样温度',
      detail: `当前幻觉/投毒正在吞噬利润与声誉；通关 Lab 2 清洗语料并开启 RAG 溯源，或在 Lab 0 降低 Temperature。`,
      targetLab: gs.completedLabs.lab0 ? 'lab2' : 'lab0',
    });
  }

  if (
    gs.stack.deployMode === 'cloud_api' &&
    report &&
    report.apiOrComputeCostRmb >= 1800 &&
    gs.cashRmb >= 14000
  ) {
    tips.push({
      id: 'buy-local-gpu',
      priority: 'opportunity',
      badge: '降本增效拐点',
      title: '本周云端 API 账单偏高，已达“买卡回本线”',
      detail: `本周 API 支出 ¥${report.apiOrComputeCostRmb.toLocaleString()}；去西区绿厂找皮衣老黄抱回 RTX 4090，电费成本直降且可夜间并网出租赚外快！`,
      targetScene: 'nvidia',
    });
  }

  if (gs.cashRmb < 4000 && gs.activeContractIds.length < 2) {
    tips.push({
      id: 'cash-boost',
      priority: 'critical',
      badge: '现金流补血',
      title: '先做大厂委托与公告栏悬赏稳住现金流',
      detail: '去三大街区拜访未通关的 AI 掌门人拿实战委托奖金，或在电脑工作台玩一局 GPU 散热微操（+¥1,200）。',
      targetScene: 'street_east',
    });
  }

  const unvisitedExhibit = ALL_COMPANIES.find(
    (c) => !(gs.inspectedExhibitIds ?? []).includes(HQ_EXHIBITS[c.id].id)
  );
  if (tips.length < 2 && unvisitedExhibit) {
    tips.push({
      id: `visit-exhibit-${unvisitedExhibit.id}`,
      priority: 'explore',
      badge: '博物馆打卡 +35⚡',
      title: `顺路探访「${unvisitedExhibit.shortName}」打卡专属馆藏`,
      detail: `已收集 ${(gs.inspectedExhibitIds ?? []).length}/14 座总部展品，去「${HQ_EXHIBITS[unvisitedExhibit.id].hallTitle}」免费拿 +35⚡ 积分并点亮关联百科！`,
      targetScene: unvisitedExhibit.id,
    });
  }

  const nextLab = (['lab0', 'lab1', 'lab2', 'lab3', 'lab4', 'lab5'] as LabId[]).find(
    (id) => !gs.completedLabs[id]
  );
  if (tips.length < 2 && nextLab) {
    tips.push({
      id: `next-lab-${nextLab}`,
      priority: 'opportunity',
      badge: 'CS336 永久 Buff',
      title: `推进 ${nextLab.toUpperCase()} 原理实验台解锁永久加成`,
      detail: '每通关一座实验台都能永久降低推理成本或抬升 Arena Elo，为发布自研第 15 巨头铺路。',
      targetLab: nextLab,
    });
  }

  if (tips.length < 2 && !gs.market.ownModel.launched && Object.values(gs.completedLabs).filter(Boolean).length >= 4) {
    tips.push({
      id: 'launch-own-model',
      priority: 'opportunity',
      badge: '终局里程碑',
      title: '进军全球交易所发布你的第 15 座自研旗舰大模型！',
      detail: '你的底层原理栈已成熟，去交易所点击「自研模型冲榜」即可向 Chatbot Arena #1 发起冲击！',
    });
  }

  return tips.slice(0, 2);
}

export interface JargonCard {
  term: string;
  plainCn: string;
  analogy: string;
  labId: LabId;
}

export const AI_JARGON_DECODER: JargonCard[] = [
  {
    term: 'Token (词元)',
    plainCn: '大模型阅读与计费的最小文字积木',
    analogy: '就像按“字块”算邮费——中文里 1 个常用词约 1~2 个 Token，算力账单全按百万 Token 结算。',
    labId: 'lab1',
  },
  {
    term: 'Temperature (温度)',
    plainCn: '控制 AI 回答“老实”还是“放飞”的旋钮',
    analogy: '低温 (0.1) 像严谨会计永远选最稳妥的词；高温 (1.2) 像微醺诗人脑洞大开但也更容易胡说。',
    labId: 'lab0',
  },
  {
    term: 'BPE 分词',
    plainCn: '把高频相邻字词合并压缩成词表的算法',
    analogy: '把常用成语打包成 1 个快递箱，句子变短、理解更快、API 账单直接打折！',
    labId: 'lab1',
  },
  {
    term: 'Attention (注意力)',
    plainCn: '让每个词主动回头找上下文关键线索的机制',
    analogy: '读到“它太卡了”时，大脑瞬间用高光笔把“它”和前文的“老笔记本”连起来。',
    labId: 'lab1',
  },
  {
    term: 'RAG (检索增强)',
    plainCn: '考试前让 AI 先翻你给的真实笔记再作答',
    analogy: '把闭卷默写变成开卷查书，大幅减少大模型“凭空编造合同条文”的幻觉。',
    labId: 'lab2',
  },
  {
    term: '数据投毒 (Poisoning)',
    plainCn: '在训练语料里混入恶意虚假文本带偏模型',
    analogy: '如果教材里被人偷偷印了“全站 1 元包邮”，AI 学完就会一本正经把公司亏破产。',
    labId: 'lab2',
  },
  {
    term: 'VRAM & KV-Cache',
    plainCn: '显卡装模型权重 + 聊天记忆草稿的专属桌台',
    analogy: '书桌太小就会爆格（OOM）；聊得越长，桌面堆的 KV-Cache 记忆便签纸就越厚！',
    labId: 'lab3',
  },
  {
    term: 'INT4 量化',
    plainCn: '把模型参数从高精度小数压成轻量整数',
    analogy: '像把蓬松羽绒服放进真空压缩袋——体积缩小近 75%，24GB 4090 也能塞下 32B 模型！',
    labId: 'lab3',
  },
  {
    term: 'MoE (稀疏混合专家)',
    plainCn: '每次回答只唤醒最对口的少数“专家子网络”',
    analogy: '医院里有 16 位专科医生，看牙只叫牙医出诊，省下 70%+ 计算量却保有满级智商。',
    labId: 'lab3',
  },
  {
    term: 'RLHF (人类反馈对齐)',
    plainCn: '用人类好坏打分教 AI 既诚实又有礼貌',
    analogy: '防止模型为了讨好你而“拍马屁胡编”（Reward Hacking），守住安全与诚实底线。',
    labId: 'lab4',
  },
  {
    term: 'GRPO 慢思考',
    plainCn: '回答前先在隐藏草稿纸里多步推理与自查',
    analogy: '遇到复杂算账题不脱口而出，先列式验算一遍，发现算错还能自己划掉重写！',
    labId: 'lab4',
  },
  {
    term: 'ReAct & MCP',
    plainCn: '让 AI 边思考边调用外部工具干活的统一接口',
    analogy: '给只有大脑的聊天框装上 USB-C 通用接口，能查库、写代码、发邮件，但必须配防注入护栏。',
    labId: 'lab5',
  },
];
