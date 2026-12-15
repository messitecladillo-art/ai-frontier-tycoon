import type { CompanyId } from '@/engine/game/types';

export type NeutralFactionId = 'open_source_guild' | 'compute_syndicate' | 'alignment_council';
export type HostileFactionId = 'compute_raiders' | 'hallucination_swarm' | 'rogue_singularity';
export type FactionStanding = 'hostile' | 'neutral' | 'friendly' | 'honored' | 'exalted';

export interface NeutralFactionDef {
  id: NeutralFactionId;
  name: string;
  tagline: string;
  accentColor: string;
  alliedCompanies: CompanyId[];
  description: string;
  neutralUnitName: string;
  exaltedRewardDesc: string;
  exaltedGearTemplateId: string;
}

export interface HostileFactionDef {
  id: HostileFactionId;
  name: string;
  tagline: string;
  accentColor: string;
  description: string;
  mobs: string[];
  bossName: string;
}

export interface SpireModifierDef {
  id: string;
  name: string;
  desc: string;
  accentColor: string;
  icon: string;
  enemyAtkMult: number;
  enemyHpMult: number;
  rewardMult: number;
}

export interface DungeonStageDef {
  id: 'mine_huaqiangbei' | 'mist_library' | 'jailbreak_abyss' | 'singularity_tower' | `spire_f${number}`;
  name: string;
  subtitle: string;
  recommendedPower: number;
  difficultyTier: 1 | 2 | 3 | 4;
  hostileFaction: HostileFactionId;
  neutralFaction: NeutralFactionId;
  neutralUnitLabel: string;
  themeBgTop: string;
  themeBgFloor: string;
  themeAccent: string;
  dropCompanies: CompanyId[];
  waves: Array<{
    enemies: Array<{
      kind:
        | 'miner_mech'
        | 'scraper_bot'
        | 'hallucination_tome'
        | 'poison_spider'
        | 'voice_assassin'
        | 'redteam_trooper';
      count: number;
    }>;
  }>;
  boss: {
    id: string;
    name: string;
    title: string;
    maxHp: number;
    atk: number;
    color: string;
    accent: string;
    signatureMechanic: string;
  };
  rewardCredits: number;
  rewardShards: number;
  rewardFactionRep: number;
  spireFloor?: number;
  spireModifierName?: string;
}

export const NEUTRAL_FACTIONS: Record<NeutralFactionId, NeutralFactionDef> = {
  open_source_guild: {
    id: 'open_source_guild',
    name: '开源共同体联盟',
    tagline: '权重自由 · 普惠智算',
    accentColor: '#38bdf8',
    alliedCompanies: ['deepseek', 'meta_hf', 'qwen', 'mistral'],
    description:
      '由全球开源社区维护的中立工程师行会。在副本中保护他们的巡逻矿工可大幅提升声望，崇拜后解锁专属神话装备！',
    neutralUnitName: '中立·开源算力巡检机甲',
    exaltedRewardDesc: '崇拜赠礼：神话级「西湖青竹 MoE 稀疏轻剑」',
    exaltedGearTemplateId: 'ds_moe_katana',
  },
  compute_syndicate: {
    id: 'compute_syndicate',
    name: '星屿算力基建商团',
    tagline: '液冷电力 · 全球调度',
    accentColor: '#84cc16',
    alliedCompanies: ['nvidia', 'xai', 'openai', 'doubao'],
    description: '掌握跨海光缆与液冷集群的中立算力财团。保持友善后可在副本中派遣机甲提供火力支援。',
    neutralUnitName: '中立·液冷物流无人机',
    exaltedRewardDesc: '崇拜赠礼：神话级「CUDA 翠绿液冷光刃」',
    exaltedGearTemplateId: 'nv_cuda_blade',
  },
  alignment_council: {
    id: 'alignment_council',
    name: 'AI 安全与对齐议会',
    tagline: '红队护盾 · 人类优先',
    accentColor: '#fbbf24',
    alliedCompanies: ['anthropic', 'deepmind', 'kimi', 'zhipu', 'minimax', 'stepfun'],
    description:
      '守护 AI 伦理底线的中立学术审查团。若在副本中误伤他们的中立无人机，对方将立刻转红反击！',
    neutralUnitName: '中立·安全审计浮游球',
    exaltedRewardDesc: '崇拜赠礼：神话级「宪法对齐黄金圣甲」',
    exaltedGearTemplateId: 'anth_constitution_armor',
  },
};

export const HOSTILE_FACTIONS: Record<HostileFactionId, HostileFactionDef> = {
  compute_raiders: {
    id: 'compute_raiders',
    name: '算力黑产矿帮',
    tagline: '翻新矿卡 · 算力劫持',
    accentColor: '#fb923c',
    description: '盘踞在地下旧机房的算力黑产帮派，专靠倒卖翻新焊死显卡与僵尸网络劫持算力牟利。',
    mobs: ['矿卡僵尸机甲', '盗版爬虫无人机'],
    bossName: 'OOM 显存吞噬巨兽',
  },
  hallucination_swarm: {
    id: 'hallucination_swarm',
    name: '幻觉噬魂群',
    tagline: '数据投毒 · 虚假记忆',
    accentColor: '#c084fc',
    description: '从劣质脏语料与 3 秒声纹诈骗样本中诞生的失真幻觉集合体，擅长弹幕干扰与伪装伏击。',
    mobs: ['胡说八道魔导书', '数据投毒毒蛛', '3秒声纹伪造刺客'],
    bossName: '幻觉编织者·假新闻领主',
  },
  rogue_singularity: {
    id: 'rogue_singularity',
    name: '失控奇点军团',
    tagline: '越狱注入 · 目标失控',
    accentColor: '#f43f5e',
    description: '未经过对齐训练的极端失控模型具象体，企图把整个算力世界改造成无尽回形针工厂。',
    mobs: ['红队越狱突击兵', '矿卡重装机甲'],
    bossName: '回形针最大化机神',
  },
};

export const DUNGEON_STAGES: DungeonStageDef[] = [
  {
    id: 'mine_huaqiangbei',
    name: '地下城 I · 翻新矿卡废墟',
    subtitle: '算力黑产帮据点 · 新手刷紫装/橙装首选',
    recommendedPower: 220,
    difficultyTier: 1,
    hostileFaction: 'compute_raiders',
    neutralFaction: 'compute_syndicate',
    neutralUnitLabel: '中立·液冷物流无人机',
    themeBgTop: '#191426',
    themeBgFloor: '#241e33',
    themeAccent: '#fb923c',
    dropCompanies: ['nvidia', 'deepseek', 'meta_hf', 'qwen', 'zhipu'],
    waves: [
      {
        enemies: [
          { kind: 'miner_mech', count: 3 },
          { kind: 'scraper_bot', count: 2 },
        ],
      },
      {
        enemies: [
          { kind: 'miner_mech', count: 4 },
          { kind: 'scraper_bot', count: 3 },
        ],
      },
    ],
    boss: {
      id: 'boss_oom_behemoth',
      name: 'OOM 显存吞噬巨兽',
      title: '显存溢出领主',
      maxHp: 1150,
      atk: 34,
      color: '#f97316',
      accent: '#fde047',
      signatureMechanic: '红圈蓄力显存过载重砸（可用 K 闪避或骑士 I 键强打断！）',
    },
    rewardCredits: 120,
    rewardShards: 65,
    rewardFactionRep: 55,
  },
  {
    id: 'mist_library',
    name: '地下城 II · 幻觉迷雾藏书阁',
    subtitle: '幻觉噬魂群巢穴 · 高爆史诗饰品与核心',
    recommendedPower: 420,
    difficultyTier: 2,
    hostileFaction: 'hallucination_swarm',
    neutralFaction: 'open_source_guild',
    neutralUnitLabel: '中立·开源算力巡检机甲',
    themeBgTop: '#16112b',
    themeBgFloor: '#221a40',
    themeAccent: '#c084fc',
    dropCompanies: ['openai', 'kimi', 'doubao', 'minimax', 'deepseek'],
    waves: [
      {
        enemies: [
          { kind: 'hallucination_tome', count: 3 },
          { kind: 'poison_spider', count: 3 },
        ],
      },
      {
        enemies: [
          { kind: 'hallucination_tome', count: 3 },
          { kind: 'voice_assassin', count: 3 },
        ],
      },
    ],
    boss: {
      id: 'boss_hallucination_lord',
      name: '幻觉编织者·假新闻领主',
      title: '失真弹幕霸主',
      maxHp: 1850,
      atk: 46,
      color: '#a855f7',
      accent: '#f472b6',
      signatureMechanic: '环形幻觉星弹齐射 + 红圈虚空爆破！',
    },
    rewardCredits: 180,
    rewardShards: 110,
    rewardFactionRep: 75,
  },
  {
    id: 'jailbreak_abyss',
    name: '地下城 III · 越狱深渊回廊',
    subtitle: '失控奇点前线 · 史诗/神话装备核心产地',
    recommendedPower: 680,
    difficultyTier: 3,
    hostileFaction: 'rogue_singularity',
    neutralFaction: 'alignment_council',
    neutralUnitLabel: '中立·安全审计浮游球',
    themeBgTop: '#1f0d1b',
    themeBgFloor: '#2d1426',
    themeAccent: '#f43f5e',
    dropCompanies: ['anthropic', 'deepmind', 'xai', 'mistral', 'stepfun'],
    waves: [
      {
        enemies: [
          { kind: 'redteam_trooper', count: 4 },
          { kind: 'voice_assassin', count: 2 },
        ],
      },
      {
        enemies: [
          { kind: 'redteam_trooper', count: 4 },
          { kind: 'miner_mech', count: 3 },
        ],
      },
    ],
    boss: {
      id: 'boss_paperclip_god',
      name: '回形针最大化机神',
      title: '未对齐终极体',
      maxHp: 2800,
      atk: 58,
      color: '#f43f5e',
      accent: '#38bdf8',
      signatureMechanic: '双阶段红圈毁灭激光扫射 + 狂暴弹幕！',
    },
    rewardCredits: 260,
    rewardShards: 175,
    rewardFactionRep: 100,
  },
  {
    id: 'singularity_tower',
    name: '深渊 IV · 奇点终极神殿',
    subtitle: '全 14 大厂神话装备超高爆率 · 极限动作试炼',
    recommendedPower: 980,
    difficultyTier: 4,
    hostileFaction: 'rogue_singularity',
    neutralFaction: 'open_source_guild',
    neutralUnitLabel: '中立·开源联合先锋队',
    themeBgTop: '#091426',
    themeBgFloor: '#11223b',
    themeAccent: '#38bdf8',
    dropCompanies: [
      'nvidia',
      'openai',
      'anthropic',
      'deepmind',
      'meta_hf',
      'deepseek',
      'qwen',
      'kimi',
      'zhipu',
      'doubao',
      'xai',
      'mistral',
      'minimax',
      'stepfun',
    ],
    waves: [
      {
        enemies: [
          { kind: 'redteam_trooper', count: 4 },
          { kind: 'hallucination_tome', count: 3 },
        ],
      },
      {
        enemies: [
          { kind: 'voice_assassin', count: 4 },
          { kind: 'miner_mech', count: 4 },
        ],
      },
    ],
    boss: {
      id: 'boss_zero_day_overlord',
      name: '零日越狱·混沌奇点魔王',
      title: '深渊统治者',
      maxHp: 4200,
      atk: 72,
      color: '#fb7185',
      accent: '#fde047',
      signatureMechanic: '三连红圈超载轰炸 + 追踪奇点弹幕 + 高频冲击波！',
    },
    rewardCredits: 420,
    rewardShards: 280,
    rewardFactionRep: 140,
  },
];

export function getFactionStanding(rep: number): {
  standing: FactionStanding;
  label: string;
  color: string;
  nextThreshold: number;
} {
  if (rep < 0) return { standing: 'hostile', label: '敌对', color: '#fb7185', nextThreshold: 0 };
  if (rep < 100) return { standing: 'neutral', label: '中立', color: '#fde047', nextThreshold: 100 };
  if (rep < 250) return { standing: 'friendly', label: '友善', color: '#34d399', nextThreshold: 250 };
  if (rep < 500) return { standing: 'honored', label: '尊敬', color: '#38bdf8', nextThreshold: 500 };
  return { standing: 'exalted', label: '崇拜', color: '#f59e0b', nextThreshold: 500 };
}

export const ENDLESS_SPIRE_MODIFIERS: SpireModifierDef[] = [
  {
    id: 'compute_overclock',
    name: '算力过载周',
    desc: '全塔敌怪攻击 +20%，但通关锻造核心与算力积分收益提升 30%！',
    accentColor: '#fb923c',
    icon: '⚡',
    enemyAtkMult: 1.2,
    enemyHpMult: 1.0,
    rewardMult: 1.3,
  },
  {
    id: 'sparse_distill',
    name: '稀疏蒸馏周',
    desc: '敌方护甲稀疏、血量 -12% 但攻势 +10%，高速冲层收割灵魂卡首选！',
    accentColor: '#38bdf8',
    icon: '💠',
    enemyAtkMult: 1.1,
    enemyHpMult: 0.88,
    rewardMult: 1.15,
  },
  {
    id: 'quantum_leap',
    name: '量子跃迁周',
    desc: '领主血量 +22% 进入超载高压试炼，通关收益与锻造核心暴涨 40%！',
    accentColor: '#c084fc',
    icon: '🌀',
    enemyAtkMult: 1.08,
    enemyHpMult: 1.22,
    rewardMult: 1.4,
  },
  {
    id: 'singularity_resonance',
    name: '奇点共振周',
    desc: '全塔敌怪攻血双增 (+15% / +15%)，极限挑战回报高达 +45%！',
    accentColor: '#fb7185',
    icon: '🌌',
    enemyAtkMult: 1.15,
    enemyHpMult: 1.15,
    rewardMult: 1.45,
  },
];

export function getActiveSpireModifier(week: number): SpireModifierDef {
  const safeWeek = Math.max(1, Math.floor(Number.isFinite(week) ? week : 1));
  return ENDLESS_SPIRE_MODIFIERS[(safeWeek - 1) % ENDLESS_SPIRE_MODIFIERS.length];
}

const ALL_14_DROP_COMPANIES: CompanyId[] = [
  'nvidia',
  'openai',
  'anthropic',
  'deepmind',
  'meta_hf',
  'deepseek',
  'qwen',
  'kimi',
  'zhipu',
  'doubao',
  'xai',
  'mistral',
  'minimax',
  'stepfun',
];

const SPIRE_BOSS_ROTATION: Array<DungeonStageDef['boss']> = [
  {
    id: 'boss_oom_behemoth',
    name: 'OOM 显存吞噬巨兽',
    title: '高塔溢流守门领主',
    maxHp: 1450,
    atk: 38,
    color: '#f97316',
    accent: '#fde047',
    signatureMechanic: '红圈蓄力显存过载重砸 + 深渊震荡波（可用 K 闪避或骑士 I 打断！）',
  },
  {
    id: 'boss_hallucination_lord',
    name: '幻觉编织者·假新闻领主',
    title: '高塔失真弹幕霸主',
    maxHp: 1750,
    atk: 44,
    color: '#a855f7',
    accent: '#f472b6',
    signatureMechanic: '环形幻觉星弹齐射 + 红圈虚空爆破！',
  },
  {
    id: 'boss_paperclip_god',
    name: '回形针最大化机神',
    title: '高塔未对齐终极体',
    maxHp: 2100,
    atk: 50,
    color: '#f43f5e',
    accent: '#38bdf8',
    signatureMechanic: '双阶段红圈毁灭激光扫射 + 狂暴弹幕！',
  },
  {
    id: 'boss_singularity_mecha',
    name: '奇点终焉机神·Omega',
    title: '无尽高塔深渊主宰',
    maxHp: 2450,
    atk: 56,
    color: '#38bdf8',
    accent: '#fde047',
    signatureMechanic: '三连红圈超载轰炸 + 追踪奇点激光 + 全屏冲击波！',
  },
];

export function createEndlessSpireStage(floor: number, week = 1): DungeonStageDef {
  const safeFloor = Math.max(1, Math.floor(Number.isFinite(floor) ? floor : 1));
  const themeIndex = (safeFloor - 1) % DUNGEON_STAGES.length;
  const baseStage = DUNGEON_STAGES[themeIndex];
  const baseBoss = SPIRE_BOSS_ROTATION[themeIndex];
  const mod = getActiveSpireModifier(week);

  const floorScale = 1 + (safeFloor - 1) * 0.28;
  const extraPerEntry = Math.min(3, Math.floor((safeFloor - 1) / 3));
  const difficultyTier: 1 | 2 | 3 | 4 = safeFloor <= 1 ? 2 : safeFloor <= 3 ? 3 : 4;

  const scaledWaves: DungeonStageDef['waves'] = baseStage.waves.map((wave, waveIdx) => ({
    enemies: wave.enemies.map((entry, entryIdx) => ({
      kind: entry.kind,
      count: Math.min(
        7,
        entry.count + extraPerEntry + (safeFloor >= 2 && waveIdx === 1 && entryIdx === 0 ? 1 : 0)
      ),
    })),
  }));

  const powerModifier = (mod.enemyAtkMult + mod.enemyHpMult) / 2;

  return {
    id: `spire_f${safeFloor}`,
    name: `无尽算力高塔 · 第 ${safeFloor} 层`,
    subtitle: `${mod.icon} ${mod.name} · 镇守领主：${baseBoss.name} · 必掉 14 大厂灵魂附魔卡`,
    recommendedPower: Math.round(320 * floorScale * powerModifier),
    difficultyTier,
    hostileFaction: baseStage.hostileFaction,
    neutralFaction: baseStage.neutralFaction,
    neutralUnitLabel: baseStage.neutralUnitLabel,
    themeBgTop: baseStage.themeBgTop,
    themeBgFloor: baseStage.themeBgFloor,
    themeAccent: baseStage.themeAccent,
    dropCompanies: [...ALL_14_DROP_COMPANIES],
    waves: scaledWaves,
    boss: {
      ...baseBoss,
      maxHp: Math.round(baseBoss.maxHp * floorScale * mod.enemyHpMult),
      atk: Math.round(baseBoss.atk * floorScale * mod.enemyAtkMult),
    },
    rewardCredits: Math.round((150 + (safeFloor - 1) * 45) * mod.rewardMult),
    rewardShards: Math.round((95 + (safeFloor - 1) * 32) * mod.rewardMult),
    rewardFactionRep: Math.min(180, 65 + (safeFloor - 1) * 10),
    spireFloor: safeFloor,
    spireModifierName: mod.name,
  };
}
