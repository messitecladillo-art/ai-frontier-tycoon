import type { CompanyId } from '@/engine/game/types';

export type GearSlot = 'weapon' | 'core' | 'armor' | 'boots' | 'accessory' | 'emblem';

export type GearRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';

export interface GearRarityMeta {
  id: GearRarity;
  label: string;
  color: string;
  borderClass: string;
  bgClass: string;
  beamColor: string;
  statScale: number;
  dismantleShards: number;
}

export const GEAR_RARITY_META: Record<GearRarity, GearRarityMeta> = {
  common: {
    id: 'common',
    label: '普通',
    color: '#e2e8f0',
    borderClass: 'border-slate-500/70',
    bgClass: 'bg-slate-900/75',
    beamColor: 'rgba(226, 232, 240, 0.72)',
    statScale: 1.0,
    dismantleShards: 12,
  },
  uncommon: {
    id: 'uncommon',
    label: '精良',
    color: '#38bdf8',
    borderClass: 'border-sky-400/80',
    bgClass: 'bg-sky-950/50',
    beamColor: 'rgba(56, 189, 248, 0.85)',
    statScale: 1.25,
    dismantleShards: 28,
  },
  rare: {
    id: 'rare',
    label: '稀有',
    color: '#c084fc',
    borderClass: 'border-purple-400/85',
    bgClass: 'bg-purple-950/55',
    beamColor: 'rgba(192, 132, 252, 0.9)',
    statScale: 1.55,
    dismantleShards: 55,
  },
  epic: {
    id: 'epic',
    label: '史诗',
    color: '#fb923c',
    borderClass: 'border-amber-400/95',
    bgClass: 'bg-amber-950/55',
    beamColor: 'rgba(251, 146, 60, 0.96)',
    statScale: 1.95,
    dismantleShards: 120,
  },
  mythic: {
    id: 'mythic',
    label: '神话',
    color: '#fb7185',
    borderClass: 'border-rose-400 ring-1 ring-amber-300/75',
    bgClass: 'bg-gradient-to-br from-rose-950/75 via-amber-950/60 to-purple-950/75',
    beamColor: 'rgba(251, 113, 133, 1)',
    statScale: 2.45,
    dismantleShards: 260,
  },
};

export const GEAR_SLOT_LABELS: Record<GearSlot, string> = {
  weapon: '主武器',
  core: '算力核',
  armor: '护甲',
  boots: '战靴',
  accessory: '饰品',
  emblem: '大厂徽章',
};

export interface GearActiveSkill {
  id: string;
  name: string;
  desc: string;
  cooldownSec: number;
  vfxColor: string;
  effect:
    | 'cuda_wave'
    | 'moe_burst'
    | 'o1_star'
    | 'aegis_cleanse'
    | 'alpha_counter'
    | 'swarm_nova'
    | 'flame_nova'
    | 'sonic_pulse';
}

export interface GearStats {
  atk?: number;
  def?: number;
  maxHp?: number;
  maxMp?: number;
  critPct?: number;
  critDmgPct?: number;
  speedPct?: number;
  cdrPct?: number;
  mpSavePct?: number;
  lifestealPct?: number;
}

export interface EquipmentTemplate {
  id: string;
  companyId: CompanyId;
  companyBadge: string;
  name: string;
  slot: GearSlot;
  defaultRarity: GearRarity;
  icon: string;
  accentColor: string;
  lore: string;
  /** Signature trait reflecting the AI company's real architectural identity */
  traitName: string;
  traitDesc: string;
  baseStats: GearStats;
  /** Optional equippable active gear skill triggered by [H] in real-time combat! */
  activeSkill?: GearActiveSkill;
  /** Forge cost in Open-Source Forge Shards */
  forgeShardsCost: number;
}

export interface CompanySetBonus {
  companyId: CompanyId;
  setName: string;
  accentColor: string;
  bonus2Desc: string;
  bonus2Stats: GearStats;
}

export interface SoulEnchantCardDef {
  id: string;
  companyId: CompanyId;
  name: string;
  title: string;
  rarity: 'epic' | 'legendary' | 'mythic';
  accentColor: string;
  icon: string;
  stats: GearStats;
  loreTag: string;
}

export interface OwnedGearItem {
  uid: string;
  templateId: string;
  rarity: GearRarity;
  enhanceLevel: number; // +0 .. +12
  bonusTrait?: { label: string; stat: keyof GearStats; value: number };
  enchantCardId?: string;
}

export const COMPANY_SET_BONUSES: Record<CompanyId, CompanySetBonus> = {
  nvidia: {
    companyId: 'nvidia',
    setName: '绿厂·算力霸权套',
    accentColor: '#84cc16',
    bonus2Desc: '2件套：暴击率 +14%，技能冷却 -15%，暴击伤害 +25%',
    bonus2Stats: { critPct: 14, cdrPct: 15, critDmgPct: 25 },
  },
  deepseek: {
    companyId: 'deepseek',
    setName: '深度求索·稀疏极致套',
    accentColor: '#60a5fa',
    bonus2Desc: '2件套：全技能耗蓝 -32%，攻击 +22，冷却 -12%',
    bonus2Stats: { mpSavePct: 32, atk: 22, cdrPct: 12 },
  },
  openai: {
    companyId: 'openai',
    setName: '星门·涌现奇点套',
    accentColor: '#10b981',
    bonus2Desc: '2件套：攻击 +28，暴击伤害 +35%，最大蓝量 +50',
    bonus2Stats: { atk: 28, critDmgPct: 35, maxMp: 50 },
  },
  anthropic: {
    companyId: 'anthropic',
    setName: '宪章·人类对齐套',
    accentColor: '#f59e0b',
    bonus2Desc: '2件套：最大生命 +180，防御 +20，攻击吸血 +8%',
    bonus2Stats: { maxHp: 180, def: 20, lifestealPct: 8 },
  },
  deepmind: {
    companyId: 'deepmind',
    setName: '深思·神之一手套',
    accentColor: '#38bdf8',
    bonus2Desc: '2件套：暴击率 +16%，移速 +16%，暴击伤害 +30%',
    bonus2Stats: { critPct: 16, speedPct: 16, critDmgPct: 30 },
  },
  meta_hf: {
    companyId: 'meta_hf',
    setName: '羊驼·开源共同体套',
    accentColor: '#0ea5e9',
    bonus2Desc: '2件套：最大生命 +130，攻击 +20，吸血 +6%',
    bonus2Stats: { maxHp: 130, atk: 20, lifestealPct: 6 },
  },
  qwen: {
    companyId: 'qwen',
    setName: '通义·全尺寸云阵套',
    accentColor: '#fb923c',
    bonus2Desc: '2件套：移速 +18%，冷却 -14%，攻击 +18',
    bonus2Stats: { speedPct: 18, cdrPct: 14, atk: 18 },
  },
  kimi: {
    companyId: 'kimi',
    setName: '月之暗面·百万星河套',
    accentColor: '#a78bfa',
    bonus2Desc: '2件套：最大蓝量 +90，技能冷却 -16%，攻击 +20',
    bonus2Stats: { maxMp: 90, cdrPct: 16, atk: 20 },
  },
  zhipu: {
    companyId: 'zhipu',
    setName: '智谱·双语基座套',
    accentColor: '#2dd4bf',
    bonus2Desc: '2件套：攻防全能 +18 攻击、+16 防御、+110 生命',
    bonus2Stats: { atk: 18, def: 16, maxHp: 110 },
  },
  doubao: {
    companyId: 'doubao',
    setName: '火山·全民极速套',
    accentColor: '#f43f5e',
    bonus2Desc: '2件套：移速 +20%，暴击率 +12%，耗蓝 -18%',
    bonus2Stats: { speedPct: 20, critPct: 12, mpSavePct: 18 },
  },
  xai: {
    companyId: 'xai',
    setName: '巨像·十万卡工业套',
    accentColor: '#e2e8f0',
    bonus2Desc: '2件套：暴力攻击 +34，最大生命 +120',
    bonus2Stats: { atk: 34, maxHp: 120 },
  },
  mistral: {
    companyId: 'mistral',
    setName: '巴黎·左岸炽焰套',
    accentColor: '#fb7185',
    bonus2Desc: '2件套：暴击率 +18%，移速 +18%，冷却 -12%',
    bonus2Stats: { critPct: 18, speedPct: 18, cdrPct: 12 },
  },
  minimax: {
    companyId: 'minimax',
    setName: '海螺·音画共振套',
    accentColor: '#ec4899',
    bonus2Desc: '2件套：攻击 +22，吸血 +9%，最大蓝量 +50',
    bonus2Stats: { atk: 22, lifestealPct: 9, maxMp: 50 },
  },
  stepfun: {
    companyId: 'stepfun',
    setName: '阶跃·星象多模态套',
    accentColor: '#818cf8',
    bonus2Desc: '2件套：暴击伤害 +40%，攻击 +24，防御 +12',
    bonus2Stats: { critDmgPct: 40, atk: 24, def: 12 },
  },
};

/** 28 signature branded items spanning ALL 14 Global AI Giants (2 per company = full 14 set bonuses!) */
export const EQUIPMENT_CATALOG: EquipmentTemplate[] = [
  // 1. NVIDIA
  {
    id: 'nv_cuda_blade',
    companyId: 'nvidia',
    companyBadge: 'NVIDIA',
    name: 'CUDA 翠绿液冷光刃',
    slot: 'weapon',
    defaultRarity: 'mythic',
    icon: '⚔️',
    accentColor: '#84cc16',
    lore: '以 H200 晶圆碎片锻造的液冷粒子剑，挥舞时拖曳并行计算绿焰。',
    traitName: '显存带宽超频',
    traitDesc: '高额攻暴加成，装备主动技可斩出穿透翠绿 CUDA 剑气波。',
    baseStats: { atk: 34, critPct: 12, critDmgPct: 22 },
    activeSkill: {
      id: 'gear_cuda_wave',
      name: 'CUDA 翠焰剑波',
      desc: '斩出一道超宽穿透绿焰剑气并回复 15 蓝量。',
      cooldownSec: 7,
      vfxColor: '#84cc16',
      effect: 'cuda_wave',
    },
    forgeShardsCost: 220,
  },
  {
    id: 'nv_leather_jacket',
    companyId: 'nvidia',
    companyBadge: 'NVIDIA',
    name: '老黄招牌黑皮衣战甲',
    slot: 'armor',
    defaultRarity: 'epic',
    icon: '🧥',
    accentColor: '#84cc16',
    lore: 'GTC 发布会同款鳄鱼纹皮衣，内衬隐形液冷导管，越打越冷静。',
    traitName: '发布会气场',
    traitDesc: '大幅提升生命与防御，并缩减技能冷却。',
    baseStats: { maxHp: 145, def: 18, cdrPct: 10 },
    forgeShardsCost: 140,
  },

  // 2. DeepSeek
  {
    id: 'ds_moe_katana',
    companyId: 'deepseek',
    companyBadge: 'DeepSeek',
    name: '西湖青竹 MoE 稀疏轻剑',
    slot: 'weapon',
    defaultRarity: 'mythic',
    icon: '🎋',
    accentColor: '#60a5fa',
    lore: '每次挥砍仅唤醒 8 位专家中的 2 位，极致轻盈却迸发满额暴击。',
    traitName: '稀疏路由节流',
    traitDesc: '技能耗蓝 -22%，装备技能释放水墨青竹三连剑气并回蓝！',
    baseStats: { atk: 31, critPct: 14, mpSavePct: 22 },
    activeSkill: {
      id: 'gear_moe_burst',
      name: '稀疏专家齐鸣',
      desc: '瞬间恢复 45 点蓝量并向四周爆射青蓝水墨刃！',
      cooldownSec: 8,
      vfxColor: '#60a5fa',
      effect: 'moe_burst',
    },
    forgeShardsCost: 210,
  },
  {
    id: 'ds_mla_jade',
    companyId: 'deepseek',
    companyBadge: 'DeepSeek',
    name: 'MLA 低秩压缩玉佩',
    slot: 'accessory',
    defaultRarity: 'epic',
    icon: '💠',
    accentColor: '#60a5fa',
    lore: '把庞大 KV Cache 压缩进一枚温润青玉，行云流水零卡顿。',
    traitName: '显存极致压缩',
    traitDesc: '缩减冷却 12% 并大幅提升蓝量上限。',
    baseStats: { maxMp: 65, cdrPct: 12, atk: 12 },
    forgeShardsCost: 135,
  },

  // 3. OpenAI
  {
    id: 'oai_stargate_staff',
    companyId: 'openai',
    companyBadge: 'OpenAI',
    name: '星门涌现权杖',
    slot: 'weapon',
    defaultRarity: 'mythic',
    icon: '🪄',
    accentColor: '#10b981',
    lore: '折射着旧金山玻璃星门之环的法杖，遵循 Scaling Law 释放指数级能量。',
    traitName: '涌现奇点',
    traitDesc: '超高攻击与暴伤，装备技能引爆星门真伤新星。',
    baseStats: { atk: 36, critDmgPct: 30, maxMp: 40 },
    activeSkill: {
      id: 'gear_o1_star',
      name: '星门慢思考爆星',
      desc: '召唤必爆星芒轰击前方大范围敌怪。',
      cooldownSec: 9,
      vfxColor: '#10b981',
      effect: 'o1_star',
    },
    forgeShardsCost: 230,
  },
  {
    id: 'oai_o1_core',
    companyId: 'openai',
    companyBadge: 'OpenAI',
    name: 'o1 慢思考黄金怀表核',
    slot: 'core',
    defaultRarity: 'epic',
    icon: '⏱️',
    accentColor: '#10b981',
    lore: '多想十秒钟，胜过乱敲一千字。',
    traitName: '测试时算力增幅',
    traitDesc: '显著强化暴击率与暴击伤害。',
    baseStats: { atk: 18, critPct: 10, critDmgPct: 24 },
    forgeShardsCost: 145,
  },

  // 4. Anthropic
  {
    id: 'anth_constitution_armor',
    companyId: 'anthropic',
    companyBadge: 'Anthropic',
    name: '宪法对齐黄金圣甲',
    slot: 'armor',
    defaultRarity: 'mythic',
    icon: '🛡️',
    accentColor: '#f59e0b',
    lore: '镌刻三原色对齐准则的暖铜金甲，抵御一切红队越狱侵蚀。',
    traitName: '安全护栏反制',
    traitDesc: '超高双抗与吸血，装备技能开启瞬间净化护盾！',
    baseStats: { maxHp: 210, def: 26, lifestealPct: 6 },
    activeSkill: {
      id: 'gear_aegis_cleanse',
      name: '宪法光幕庇护',
      desc: '立即回复 20% 生命并张开强力护盾弹开周围敌人。',
      cooldownSec: 10,
      vfxColor: '#f59e0b',
      effect: 'aegis_cleanse',
    },
    forgeShardsCost: 220,
  },
  {
    id: 'anth_claude_emblem',
    companyId: 'anthropic',
    companyBadge: 'Anthropic',
    name: '宪章书房铜纹徽章',
    slot: 'emblem',
    defaultRarity: 'rare',
    icon: '📜',
    accentColor: '#f59e0b',
    lore: '带着淡淡咖啡与红木清香的安全守护者印记。',
    traitName: '稳健推演',
    traitDesc: '提升生命、防御与回蓝效率。',
    baseStats: { maxHp: 95, def: 12, mpSavePct: 10 },
    forgeShardsCost: 80,
  },

  // 5. DeepMind
  {
    id: 'dm_alphago_core',
    companyId: 'deepmind',
    companyBadge: 'DeepMind',
    name: 'AlphaGo 第37手棋盘核',
    slot: 'core',
    defaultRarity: 'mythic',
    icon: '⚫',
    accentColor: '#38bdf8',
    lore: '凝聚围棋神之一手与强化学习树搜索智慧的量子核心。',
    traitName: '蒙特卡洛预判',
    traitDesc: '大幅提升暴击与攻速，主动技发动神之一手反击波！',
    baseStats: { atk: 24, critPct: 15, critDmgPct: 28 },
    activeSkill: {
      id: 'gear_alpha_counter',
      name: '第37手·天元雷击',
      desc: '锁定血量最高敌怪落下精准天蓝真伤棋雷！',
      cooldownSec: 8,
      vfxColor: '#38bdf8',
      effect: 'alpha_counter',
    },
    forgeShardsCost: 215,
  },
  {
    id: 'dm_alphafold_boots',
    companyId: 'deepmind',
    companyBadge: 'DeepMind',
    name: 'AlphaFold 螺旋疾风靴',
    slot: 'boots',
    defaultRarity: 'epic',
    icon: '🧬',
    accentColor: '#38bdf8',
    lore: '以蛋白质三维折叠几何编织的超轻战靴。',
    traitName: '空间折叠步法',
    traitDesc: '显著提升移速与技能冷却缩减。',
    baseStats: { speedPct: 22, cdrPct: 10, maxHp: 65 },
    forgeShardsCost: 130,
  },

  // 6. Meta
  {
    id: 'meta_llama_hammer',
    companyId: 'meta_hf',
    companyBadge: 'Meta',
    name: '羊驼开源重锤',
    slot: 'weapon',
    defaultRarity: 'epic',
    icon: '🔨',
    accentColor: '#0ea5e9',
    lore: '把闭源高墙一锤砸穿的极客重器，每一击都震落开源星火。',
    traitName: '权重自由解放',
    traitDesc: '扎实攻击与生命吸血，续航极佳。',
    baseStats: { atk: 27, maxHp: 90, lifestealPct: 7 },
    forgeShardsCost: 130,
  },
  {
    id: 'meta_geek_vest',
    companyId: 'meta_hf',
    companyBadge: 'Meta',
    name: '门洛帕克涂鸦极客甲',
    slot: 'armor',
    defaultRarity: 'rare',
    icon: '🦺',
    accentColor: '#0ea5e9',
    lore: '印满开源许可证徽章的潮流防冲击背心。',
    traitName: '社区共建护盾',
    traitDesc: '提供可靠防暴与机动能力。',
    baseStats: { maxHp: 110, def: 14, speedPct: 8 },
    forgeShardsCost: 75,
  },

  // 7. Qwen
  {
    id: 'qwen_omni_blade',
    companyId: 'qwen',
    companyBadge: '通义千问',
    name: '通义全尺寸百变刃',
    slot: 'weapon',
    defaultRarity: 'epic',
    icon: '🗡️',
    accentColor: '#fb923c',
    lore: '可在 0.5B 轻匕与 72B 重刃之间自由切换的东方云纹名剑。',
    traitName: '全尺寸弹性切换',
    traitDesc: '兼顾攻击、移速与技能极速。',
    baseStats: { atk: 26, speedPct: 12, cdrPct: 10 },
    activeSkill: {
      id: 'gear_qwen_flame',
      name: '通义云纹烈焰环',
      desc: '以自身为中心爆开暖橙云纹火焰波震退周围敌群！',
      cooldownSec: 7.5,
      vfxColor: '#fb923c',
      effect: 'flame_nova',
    },
    forgeShardsCost: 140,
  },
  {
    id: 'qwen_cloud_boots',
    companyId: 'qwen',
    companyBadge: '通义千问',
    name: '杭州云城踏风靴',
    slot: 'boots',
    defaultRarity: 'rare',
    icon: '👟',
    accentColor: '#fb923c',
    lore: '轻快如钱塘江风，走位躲 Boss 红圈如履平地。',
    traitName: '云端弹性加速',
    traitDesc: '移速 +18%，耗蓝降低 10%。',
    baseStats: { speedPct: 18, mpSavePct: 10, def: 8 },
    forgeShardsCost: 75,
  },

  // 8. Kimi
  {
    id: 'kimi_galaxy_scroll',
    companyId: 'kimi',
    companyBadge: 'Kimi',
    name: '百万字星河长卷',
    slot: 'accessory',
    defaultRarity: 'epic',
    icon: '🌙',
    accentColor: '#a78bfa',
    lore: '摊开即是一片吞吐两百万字记忆的浩瀚暗夜星河。',
    traitName: '超长上下文续航',
    traitDesc: '大幅扩张最大蓝量并缩减冷却。',
    baseStats: { maxMp: 85, cdrPct: 14, critPct: 8 },
    forgeShardsCost: 145,
  },
  {
    id: 'kimi_moon_cloak',
    companyId: 'kimi',
    companyBadge: 'Kimi',
    name: '月之暗面观星斗篷',
    slot: 'armor',
    defaultRarity: 'rare',
    icon: '🧥',
    accentColor: '#a78bfa',
    lore: '星芒织就的轻盈法袍，在夜战中熠熠生辉。',
    traitName: '月影静谧',
    traitDesc: '增加血蓝与移速。',
    baseStats: { maxHp: 95, maxMp: 45, def: 11, speedPct: 8 },
    forgeShardsCost: 80,
  },

  // 9. Zhipu
  {
    id: 'zhipu_glm_core',
    companyId: 'zhipu',
    companyBadge: '智谱清言',
    name: 'GLM 双语基座法核',
    slot: 'core',
    defaultRarity: 'rare',
    icon: '📘',
    accentColor: '#2dd4bf',
    lore: '清华园百年学术积淀凝结的青蓝双语晶体核心。',
    traitName: '学术基座稳态',
    traitDesc: '均衡提升攻击、血量与冷却缩减。',
    baseStats: { atk: 17, maxHp: 75, cdrPct: 9 },
    forgeShardsCost: 80,
  },
  {
    id: 'zhipu_academy_emblem',
    companyId: 'zhipu',
    companyBadge: '智谱清言',
    name: '清华园青砖徽章',
    slot: 'emblem',
    defaultRarity: 'uncommon',
    icon: '🏛️',
    accentColor: '#2dd4bf',
    lore: '初出茅庐的学院派 AI 工程师人手一枚的起点护符。',
    traitName: '扎实基本功',
    traitDesc: '攻防血量全面补强。',
    baseStats: { atk: 10, def: 10, maxHp: 70 },
    forgeShardsCost: 45,
  },

  // 10. Doubao
  {
    id: 'doubao_volcano_cannon',
    companyId: 'doubao',
    companyBadge: '火山豆包',
    name: '火山多模态音画炮',
    slot: 'weapon',
    defaultRarity: 'rare',
    icon: '🎬',
    accentColor: '#f43f5e',
    lore: '高并发零延迟发射音画光束的内容创作利器。',
    traitName: '高并发洪流',
    traitDesc: '极高暴击与轻快出手手感。',
    baseStats: { atk: 24, critPct: 11, speedPct: 10 },
    forgeShardsCost: 85,
  },
  {
    id: 'doubao_stream_boots',
    companyId: 'doubao',
    companyBadge: '火山豆包',
    name: '流式吐字轻步靴',
    slot: 'boots',
    defaultRarity: 'uncommon',
    icon: '⚡',
    accentColor: '#f43f5e',
    lore: '首字延迟低至毫秒级，闪避手感同样丝滑。',
    traitName: '低延迟步频',
    traitDesc: '移速 +15%，蓝耗 -8%。',
    baseStats: { speedPct: 15, mpSavePct: 8, maxHp: 45 },
    forgeShardsCost: 45,
  },

  // 11. xAI
  {
    id: 'xai_colossus_core',
    companyId: 'xai',
    companyBadge: 'xAI',
    name: 'Colossus 十万卡推进核',
    slot: 'core',
    defaultRarity: 'mythic',
    icon: '🚀',
    accentColor: '#e2e8f0',
    lore: '孟菲斯超算中心 122 天极限建成的星舰级暴烈算力炉心。',
    traitName: '暴力美学',
    traitDesc: '全游戏最高单件攻击核，主动技召唤轨道蜂群轰炸！',
    baseStats: { atk: 32, critDmgPct: 26, maxHp: 85 },
    activeSkill: {
      id: 'gear_xai_swarm',
      name: '星舰轨道离子轰击',
      desc: '呼叫卫星对全场敌怪降下银蓝轰炸光束！',
      cooldownSec: 9.5,
      vfxColor: '#38bdf8',
      effect: 'swarm_nova',
    },
    forgeShardsCost: 225,
  },
  {
    id: 'xai_steel_armor',
    companyId: 'xai',
    companyBadge: 'xAI',
    name: '星舰不锈钢重甲',
    slot: 'armor',
    defaultRarity: 'epic',
    icon: '🛸',
    accentColor: '#e2e8f0',
    lore: '能扛住火箭尾焰冲击的冷轧钢护甲。',
    traitName: '工业装甲',
    traitDesc: '高额生命与硬减伤防御。',
    baseStats: { maxHp: 170, def: 22, atk: 10 },
    forgeShardsCost: 140,
  },

  // 12. Mistral
  {
    id: 'mistral_flame_dagger',
    companyId: 'mistral',
    companyBadge: 'Mistral',
    name: '巴黎左岸炽焰短剑',
    slot: 'weapon',
    defaultRarity: 'epic',
    icon: '🔥',
    accentColor: '#fb7185',
    lore: '欧洲开源小钢炮的象征，小巧玲珑却暴击如烈火。',
    traitName: '轻量化致命暴击',
    traitDesc: '暴击率 +16%，闪避与走位极快。',
    baseStats: { atk: 25, critPct: 16, speedPct: 12 },
    activeSkill: {
      id: 'gear_mistral_nova',
      name: '左岸烈焰旋风',
      desc: '爆发玫瑰赤焰环灼烧并击退四周敌怪！',
      cooldownSec: 7,
      vfxColor: '#fb7185',
      effect: 'flame_nova',
    },
    forgeShardsCost: 140,
  },
  {
    id: 'mistral_seine_boots',
    companyId: 'mistral',
    companyBadge: 'Mistral',
    name: '塞纳自由风舞靴',
    slot: 'boots',
    defaultRarity: 'rare',
    icon: '👢',
    accentColor: '#fb7185',
    lore: '巴黎黄昏石板路上的轻灵舞步。',
    traitName: '灵动迅捷',
    traitDesc: '移速 +19%，暴击 +6%。',
    baseStats: { speedPct: 19, critPct: 6, cdrPct: 6 },
    forgeShardsCost: 80,
  },

  // 13. MiniMax
  {
    id: 'mm_sonic_ring',
    companyId: 'minimax',
    companyBadge: 'MiniMax',
    name: '海螺声纹共振环',
    slot: 'accessory',
    defaultRarity: 'epic',
    icon: '🐚',
    accentColor: '#ec4899',
    lore: '封装千万种人类情感声线的粉色霓虹声学指环。',
    traitName: '高保真音浪吸血',
    traitDesc: '提供攻击、吸血与音浪脉冲主动技！',
    baseStats: { atk: 18, lifestealPct: 8, maxMp: 50 },
    activeSkill: {
      id: 'gear_mm_sonic',
      name: '霓虹海螺音爆',
      desc: '向外扩散粉紫声波环眩晕并重创四周敌怪！',
      cooldownSec: 8,
      vfxColor: '#ec4899',
      effect: 'sonic_pulse',
    },
    forgeShardsCost: 140,
  },
  {
    id: 'mm_studio_emblem',
    companyId: 'minimax',
    companyBadge: 'MiniMax',
    name: '海螺音影徽章',
    slot: 'emblem',
    defaultRarity: 'rare',
    icon: '🎵',
    accentColor: '#ec4899',
    lore: '音乐海洋录音棚颁发的金唱片勋章。',
    traitName: '节奏律动',
    traitDesc: '缩减技能冷却并提升暴击。',
    baseStats: { critPct: 8, cdrPct: 10, maxHp: 70 },
    forgeShardsCost: 80,
  },

  // 14. StepFun
  {
    id: 'sf_astrolabe_core',
    companyId: 'stepfun',
    companyBadge: '阶跃星辰',
    name: '星象穹顶观测核心',
    slot: 'core',
    defaultRarity: 'epic',
    icon: '🌌',
    accentColor: '#818cf8',
    lore: '以多模态世界理解星图雕琢的深蓝星象仪。',
    traitName: '星辰洞察',
    traitDesc: '暴击伤害 +32%，洞察 Boss 弱点！',
    baseStats: { atk: 22, critDmgPct: 32, critPct: 8 },
    forgeShardsCost: 150,
  },
  {
    id: 'sf_nebula_emblem',
    companyId: 'stepfun',
    companyBadge: '阶跃星辰',
    name: '阶跃星云徽章',
    slot: 'emblem',
    defaultRarity: 'rare',
    icon: '✨',
    accentColor: '#818cf8',
    lore: '仰望多模态星空的探索者佩章。',
    traitName: '跨模态共振',
    traitDesc: '提升攻击、防御与蓝量上限。',
    baseStats: { atk: 14, def: 10, maxMp: 55 },
    forgeShardsCost: 85,
  },
];

export const EQUIPMENT_BY_ID: Record<string, EquipmentTemplate> = Object.fromEntries(
  EQUIPMENT_CATALOG.map((item) => [item.id, item])
);

/** 14 unique collectible Boss Soul Enchant Cards (1 per global AI giant!) */
export const SOUL_ENCHANT_CARDS: SoulEnchantCardDef[] = [
  {
    id: 'soul_nvidia',
    companyId: 'nvidia',
    name: '皮衣老黄·CUDA 战魂卡',
    title: '绿厂算力霸权之魂',
    rarity: 'epic',
    accentColor: '#84cc16',
    icon: '💚',
    stats: { atk: 14, critPct: 7, critDmgPct: 16 },
    loreTag: '显卡买得越多，暴击省得越多',
  },
  {
    id: 'soul_openai',
    companyId: 'openai',
    name: '星门山姆·涌现奇点魂',
    title: 'AGI 慢思考缩放之魂',
    rarity: 'mythic',
    accentColor: '#10b981',
    icon: '🌀',
    stats: { atk: 24, critDmgPct: 28, maxMp: 40 },
    loreTag: 'Scaling Law 指数级涌现压制',
  },
  {
    id: 'soul_anthropic',
    companyId: 'anthropic',
    name: '达里奥·宪章圣盾魂',
    title: '人类对齐安全护栏之魂',
    rarity: 'mythic',
    accentColor: '#f59e0b',
    icon: '🛡️',
    stats: { maxHp: 140, def: 18, lifestealPct: 6 },
    loreTag: '红队越狱免疫 · 稳健护盾回血',
  },
  {
    id: 'soul_deepmind',
    companyId: 'deepmind',
    name: '德米斯·第37手棋魂',
    title: 'Transformer 神之一手之魂',
    rarity: 'mythic',
    accentColor: '#38bdf8',
    icon: '⚫',
    stats: { atk: 18, critPct: 11, critDmgPct: 24 },
    loreTag: '蒙特卡洛深搜 · 必中要害',
  },
  {
    id: 'soul_meta_hf',
    companyId: 'meta_hf',
    name: '小扎·羊驼开源星火魂',
    title: '权重自由共同体之魂',
    rarity: 'epic',
    accentColor: '#0ea5e9',
    icon: '🦙',
    stats: { atk: 12, maxHp: 95, lifestealPct: 5 },
    loreTag: '开源社区共建 · 持久续航吸血',
  },
  {
    id: 'soul_deepseek',
    companyId: 'deepseek',
    name: '梁总·鲸鱼 MoE 稀疏魂',
    title: 'GRPO 极致性价比之魂',
    rarity: 'mythic',
    accentColor: '#60a5fa',
    icon: '🐋',
    stats: { atk: 20, mpSavePct: 20, cdrPct: 11 },
    loreTag: '稀疏路由降耗 · 技能无限连发',
  },
  {
    id: 'soul_qwen',
    companyId: 'qwen',
    name: '千问·云栈全尺寸魂',
    title: '东方中文词表百变之魂',
    rarity: 'legendary',
    accentColor: '#fb923c',
    icon: '☁️',
    stats: { atk: 16, speedPct: 12, cdrPct: 9 },
    loreTag: '0.5B 到 MoE 随心切换疾速走位',
  },
  {
    id: 'soul_kimi',
    companyId: 'kimi',
    name: '杨总·百万星河记忆魂',
    title: '月之暗面超长上下文之魂',
    rarity: 'legendary',
    accentColor: '#a78bfa',
    icon: '🌙',
    stats: { maxMp: 75, cdrPct: 12, critPct: 7 },
    loreTag: '200 万字无损记忆 · 蓝海滔滔',
  },
  {
    id: 'soul_zhipu',
    companyId: 'zhipu',
    name: '清言·GLM 智能体魂',
    title: '清华园产学研全栈之魂',
    rarity: 'epic',
    accentColor: '#2dd4bf',
    icon: '📘',
    stats: { atk: 13, def: 12, maxHp: 80 },
    loreTag: '工具调用全能基座 · 攻防兼备',
  },
  {
    id: 'soul_doubao',
    companyId: 'doubao',
    name: '火山·高并发音画魂',
    title: '国民级极速弹性之魂',
    rarity: 'epic',
    accentColor: '#f43f5e',
    icon: '🌋',
    stats: { speedPct: 14, critPct: 8, mpSavePct: 12 },
    loreTag: '毫秒首字吐出 · 闪避极速流',
  },
  {
    id: 'soul_xai',
    companyId: 'xai',
    name: '马老板·十万卡巨像魂',
    title: '星舰液冷暴力超算之魂',
    rarity: 'legendary',
    accentColor: '#e2e8f0',
    icon: '🚀',
    stats: { atk: 26, maxHp: 90, critDmgPct: 15 },
    loreTag: '122 天极限狂暴面板碾压',
  },
  {
    id: 'soul_mistral',
    companyId: 'mistral',
    name: '亚瑟·左岸炽焰钢炮魂',
    title: '欧洲主权开源精炼之魂',
    rarity: 'epic',
    accentColor: '#fb7185',
    icon: '🔥',
    stats: { atk: 14, critPct: 9, speedPct: 10 },
    loreTag: '轻巧高频致命暴击 · 优雅走位',
  },
  {
    id: 'soul_minimax',
    companyId: 'minimax',
    name: '闫总·海螺音浪共振魂',
    title: '稀宇科技全模态声纹之魂',
    rarity: 'legendary',
    accentColor: '#ec4899',
    icon: '🐚',
    stats: { atk: 16, lifestealPct: 7, maxMp: 45 },
    loreTag: '高保真声纹虹吸 · 越战越勇',
  },
  {
    id: 'soul_stepfun',
    companyId: 'stepfun',
    name: '姜博士·阶跃星图魂',
    title: '多模态慢思考星象之魂',
    rarity: 'legendary',
    accentColor: '#818cf8',
    icon: '🌌',
    stats: { atk: 17, critDmgPct: 26, def: 10 },
    loreTag: '草稿纸推演弱点 · 爆伤破防',
  },
];

export const SOUL_CARD_BY_ID: Record<string, SoulEnchantCardDef> = Object.fromEntries(
  SOUL_ENCHANT_CARDS.map((card) => [card.id, card])
);

const RANDOM_BONUS_POOL: Array<{ label: string; stat: keyof GearStats; base: number }> = [
  { label: '狂暴算力', stat: 'atk', base: 6 },
  { label: '精准命中', stat: 'critPct', base: 4 },
  { label: '超频爆伤', stat: 'critDmgPct', base: 10 },
  { label: '液冷急促', stat: 'cdrPct', base: 5 },
  { label: '生命虹吸', stat: 'lifestealPct', base: 3 },
  { label: '厚重机箱', stat: 'maxHp', base: 45 },
  { label: '闪电走位', stat: 'speedPct', base: 6 },
];

const REFORGE_BONUS_POOL: Array<{ label: string; stat: keyof GearStats; base: number }> = [
  { label: '深渊狂暴算力', stat: 'atk', base: 8 },
  { label: '奇点精准锁定', stat: 'critPct', base: 5 },
  { label: '超频核爆增幅', stat: 'critDmgPct', base: 12 },
  { label: '液冷极致急促', stat: 'cdrPct', base: 6 },
  { label: '纳米生命虹吸', stat: 'lifestealPct', base: 3.5 },
  { label: '钛金算力机箱', stat: 'maxHp', base: 55 },
  { label: '光速相位步频', stat: 'speedPct', base: 7 },
  { label: '量子稀疏节流', stat: 'mpSavePct', base: 8 },
  { label: '金刚对齐装甲', stat: 'def', base: 7 },
];

const REFORGE_RARITY_SCALE: Record<GearRarity, number> = {
  common: 1.0,
  uncommon: 1.25,
  rare: 1.55,
  epic: 2.0,
  mythic: 2.6,
};

export function rerollGearBonusTrait(
  rarity: GearRarity,
  currentTrait?: OwnedGearItem['bonusTrait']
): NonNullable<OwnedGearItem['bonusTrait']> {
  const candidates = currentTrait
    ? REFORGE_BONUS_POOL.filter((entry) => entry.stat !== currentTrait.stat)
    : REFORGE_BONUS_POOL;
  const pool = candidates.length > 0 ? candidates : REFORGE_BONUS_POOL;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const variance = 0.95 + Math.random() * 0.25;
  const value = Math.max(1, Math.round(pick.base * REFORGE_RARITY_SCALE[rarity] * variance));
  return {
    label: pick.label,
    stat: pick.stat,
    value,
  };
}

export function rollSoulCardDrop(companyPool: CompanyId[], seedNum?: number): SoulEnchantCardDef {
  const candidates =
    companyPool.length > 0
      ? SOUL_ENCHANT_CARDS.filter((card) => companyPool.includes(card.companyId))
      : SOUL_ENCHANT_CARDS;
  const pool = candidates.length > 0 ? candidates : SOUL_ENCHANT_CARDS;
  const idx =
    seedNum !== undefined
      ? Math.abs(Math.floor(seedNum * 73)) % pool.length
      : Math.floor(Math.random() * pool.length);
  return pool[idx];
}

export function computeItemEffectiveStats(item: OwnedGearItem): Required<GearStats> {
  const tpl = EQUIPMENT_BY_ID[item.templateId];
  const scale = GEAR_RARITY_META[item.rarity].statScale * (1 + item.enhanceLevel * 0.12);
  const out: Required<GearStats> = {
    atk: 0,
    def: 0,
    maxHp: 0,
    maxMp: 0,
    critPct: 0,
    critDmgPct: 0,
    speedPct: 0,
    cdrPct: 0,
    mpSavePct: 0,
    lifestealPct: 0,
  };
  if (!tpl) return out;
  const b = tpl.baseStats;
  out.atk = Math.round((b.atk ?? 0) * scale);
  out.def = Math.round((b.def ?? 0) * scale);
  out.maxHp = Math.round((b.maxHp ?? 0) * scale);
  out.maxMp = Math.round((b.maxMp ?? 0) * scale);
  out.critPct = Math.round((b.critPct ?? 0) * (1 + item.enhanceLevel * 0.05));
  out.critDmgPct = Math.round((b.critDmgPct ?? 0) * (1 + item.enhanceLevel * 0.06));
  out.speedPct = Math.round((b.speedPct ?? 0) * (1 + item.enhanceLevel * 0.03));
  out.cdrPct = Math.round((b.cdrPct ?? 0) * (1 + item.enhanceLevel * 0.04));
  out.mpSavePct = Math.round((b.mpSavePct ?? 0) * (1 + item.enhanceLevel * 0.04));
  out.lifestealPct = Math.round((b.lifestealPct ?? 0) * (1 + item.enhanceLevel * 0.04));

  if (item.bonusTrait) {
    out[item.bonusTrait.stat] += item.bonusTrait.value;
  }

  if (item.enchantCardId) {
    const card = SOUL_CARD_BY_ID[item.enchantCardId];
    if (card) {
      const cs = card.stats;
      out.atk += cs.atk ?? 0;
      out.def += cs.def ?? 0;
      out.maxHp += cs.maxHp ?? 0;
      out.maxMp += cs.maxMp ?? 0;
      out.critPct += cs.critPct ?? 0;
      out.critDmgPct += cs.critDmgPct ?? 0;
      out.speedPct += cs.speedPct ?? 0;
      out.cdrPct += cs.cdrPct ?? 0;
      out.mpSavePct += cs.mpSavePct ?? 0;
      out.lifestealPct += cs.lifestealPct ?? 0;
    }
  }
  return out;
}

export function rollEquipmentDrop(
  companyPool: CompanyId[],
  difficultyTier: 1 | 2 | 3 | 4,
  seedNum: number
): OwnedGearItem {
  const candidates = EQUIPMENT_CATALOG.filter((e) => companyPool.includes(e.companyId));
  const list = candidates.length > 0 ? candidates : EQUIPMENT_CATALOG;
  const tpl = list[Math.abs(Math.floor(seedNum * 97)) % list.length];

  // Roll rarity influenced by dungeon difficulty
  const r = Math.abs(Math.sin(seedNum * 12.9898) * 43758.5453) % 1;
  let rarity: GearRarity;
  if (difficultyTier === 1) {
    rarity = r > 0.88 ? 'epic' : r > 0.55 ? 'rare' : r > 0.2 ? 'uncommon' : 'common';
  } else if (difficultyTier === 2) {
    rarity = r > 0.92 ? 'mythic' : r > 0.62 ? 'epic' : r > 0.22 ? 'rare' : 'uncommon';
  } else if (difficultyTier === 3) {
    rarity = r > 0.78 ? 'mythic' : r > 0.35 ? 'epic' : 'rare';
  } else {
    rarity = r > 0.52 ? 'mythic' : 'epic';
  }

  const bonusPick = RANDOM_BONUS_POOL[Math.abs(Math.floor(seedNum * 31)) % RANDOM_BONUS_POOL.length];
  const bonusMult = rarity === 'mythic' ? 2 : rarity === 'epic' ? 1.5 : 1;

  return {
    uid: `gear_${Date.now().toString(36)}_${Math.floor(Math.random() * 99999)}`,
    templateId: tpl.id,
    rarity,
    enhanceLevel: 0,
    bonusTrait:
      rarity === 'common'
        ? undefined
        : {
            label: bonusPick.label,
            stat: bonusPick.stat,
            value: Math.round(bonusPick.base * bonusMult),
          },
  };
}
