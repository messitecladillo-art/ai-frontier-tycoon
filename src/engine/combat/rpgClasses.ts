export type RpgClassId =
  | 'compute_blademaster'
  | 'prompt_archmage'
  | 'agent_summoner'
  | 'alignment_paladin';

export type SkillSlotKey = 'U' | 'I' | 'O' | 'L';

export type SkillVfxKind =
  | 'triple_slash'
  | 'blink_dash'
  | 'ground_slam'
  | 'orbital_blade_rain'
  | 'missile_barrage'
  | 'gravity_vortex'
  | 'chain_lightning'
  | 'singularity_collapse'
  | 'deploy_turret'
  | 'butterfly_swarm'
  | 'resonance_shield'
  | 'mech_carpet_bomb'
  | 'aegis_dome'
  | 'shield_charge'
  | 'holy_pillars'
  | 'alignment_sanctuary';

export interface ClassSkillDef {
  id: string;
  key: SkillSlotKey;
  name: string;
  subtitle: string;
  description: string;
  vfxKind: SkillVfxKind;
  mpCost: number;
  cooldownSec: number;
  damageMultiplier: number;
  rangePx: number;
  accentColor: string;
  secondaryColor: string;
  isUltimate?: boolean;
  /** Special combat mechanic tags */
  tags: Array<'knockback' | 'pull' | 'stun' | 'shield' | 'heal' | 'summon' | 'iframe' | 'interrupt'>;
}

export interface RpgClassDef {
  id: RpgClassId;
  name: string;
  enTitle: string;
  archetype: string;
  roleTag: string;
  accentColor: string;
  secondaryColor: string;
  summary: string;
  passiveName: string;
  passiveDesc: string;
  basicAttackName: string;
  basicAttackStyle: 'melee_blade' | 'ranged_bolt' | 'command_laser' | 'heavy_hammer';
  baseStats: {
    maxHp: number;
    maxMp: number;
    atk: number;
    def: number;
    critPct: number;
    critDmgPct: number;
    speed: number;
  };
  skills: [ClassSkillDef, ClassSkillDef, ClassSkillDef, ClassSkillDef];
}

export const RPG_CLASSES: Record<RpgClassId, RpgClassDef> = {
  compute_blademaster: {
    id: 'compute_blademaster',
    name: '算力剑圣',
    enTitle: 'CUDA Blademaster',
    archetype: '近战高速连斩 · 破甲爆发',
    roleTag: '高机动近战',
    accentColor: '#84cc16',
    secondaryColor: '#22d3ee',
    summary: '以液冷光刃驾驭并行计算之力，类似 DNF 剑魂 / 龙斗士剑豪：高速三段斩、残影瞬步与全屏翠绿激光剑阵！',
    passiveName: '显存超频连斩',
    passiveDesc: '每命中 3 次叠 1 层「热能过载」，最高 +28% 暴击伤害与 +15% 攻速。',
    basicAttackName: 'CUDA 弧光三连斩',
    basicAttackStyle: 'melee_blade',
    baseStats: {
      maxHp: 560,
      maxMp: 160,
      atk: 46,
      def: 20,
      critPct: 22,
      critDmgPct: 165,
      speed: 192,
    },
    skills: [
      {
        id: 'bm_triple_slash',
        key: 'U',
        name: 'CUDA 破军三连斩',
        subtitle: '高速月牙连斩 + 剑气击退',
        description: '向前快速突进挥出三道翠绿十字弧光剑气，最后一段释放穿透电磁波击退敌人。',
        vfxKind: 'triple_slash',
        mpCost: 22,
        cooldownSec: 4.0,
        damageMultiplier: 2.35,
        rangePx: 118,
        accentColor: '#84cc16',
        secondaryColor: '#bef264',
        tags: ['knockback'],
      },
      {
        id: 'bm_nvlink_dash',
        key: 'I',
        name: 'NVLink 瞬步残影',
        subtitle: '无敌穿刺 + 四重青色残影',
        description: '化作高速互联数据流穿越前方敌群，留存四道青绿残影，0.45 秒无敌并斩击路径所有敌人。',
        vfxKind: 'blink_dash',
        mpCost: 20,
        cooldownSec: 5.5,
        damageMultiplier: 1.9,
        rangePx: 175,
        accentColor: '#22d3ee',
        secondaryColor: '#a5f3fc',
        tags: ['iframe'],
      },
      {
        id: 'bm_tensor_slam',
        key: 'O',
        name: 'Tensor 核爆裂地',
        subtitle: '范围震地 + 击飞眩晕',
        description: '高跃蓄力以张量巨刃重劈地面，撕裂环形翠焰冲击波并令周围敌怪眩晕 1.4 秒。',
        vfxKind: 'ground_slam',
        mpCost: 34,
        cooldownSec: 8.0,
        damageMultiplier: 3.1,
        rangePx: 132,
        accentColor: '#4ade80',
        secondaryColor: '#fef08a',
        tags: ['stun', 'knockback'],
      },
      {
        id: 'bm_blackwell_ult',
        key: 'L',
        name: '万卡齐鸣·黑井超载',
        subtitle: '终极奥义 · 全屏天降剑阵',
        description: '解放十万卡集群算力！全屏降下 12 道翠绿液冷激光剑阵并引发超载大爆炸，伴随强力顿帧与震屏！',
        vfxKind: 'orbital_blade_rain',
        mpCost: 65,
        cooldownSec: 18.0,
        damageMultiplier: 5.4,
        rangePx: 420,
        accentColor: '#a3e635',
        secondaryColor: '#38bdf8',
        isUltimate: true,
        tags: ['stun', 'interrupt'],
      },
    ],
  },

  prompt_archmage: {
    id: 'prompt_archmage',
    name: '提示词魔导',
    enTitle: 'Prompt Archmage',
    archetype: '远程奥术弹幕 · 聚怪控场',
    roleTag: '元素范围法核',
    accentColor: '#c084fc',
    secondaryColor: '#fbbf24',
    summary: '操控百万字上下文与注意力权重矩阵的星辰法师：引力法阵聚怪、冰霜思维链折射与星海黑洞坍缩！',
    passiveName: '上下文共鸣',
    passiveDesc: '每次释放技能回复 8 点蓝量，且对处于减速/聚拢状态的敌人额外造成 22% 伤害。',
    basicAttackName: 'Token 星辰连弹',
    basicAttackStyle: 'ranged_bolt',
    baseStats: {
      maxHp: 460,
      maxMp: 240,
      atk: 50,
      def: 14,
      critPct: 24,
      critDmgPct: 175,
      speed: 178,
    },
    skills: [
      {
        id: 'am_token_barrage',
        key: 'U',
        name: 'Token 洪流齐射',
        subtitle: '7 发追踪星辰飞弹',
        description: '瞬间展开奥术编排阵，扇形齐射 7 枚高速追踪紫金 Token 星弹穿透敌群。',
        vfxKind: 'missile_barrage',
        mpCost: 24,
        cooldownSec: 3.8,
        damageMultiplier: 2.2,
        rangePx: 290,
        accentColor: '#c084fc',
        secondaryColor: '#fde047',
        tags: [],
      },
      {
        id: 'am_attention_vortex',
        key: 'I',
        name: 'Attention 聚能引力阵',
        subtitle: '六芒星法阵强力聚怪 + 持续灼烧',
        description: '在前方地面召唤旋转金紫注意力法阵，持续 3.5 秒将大范围敌怪拉向中心并高频灼烧！',
        vfxKind: 'gravity_vortex',
        mpCost: 32,
        cooldownSec: 7.5,
        damageMultiplier: 2.75,
        rangePx: 185,
        accentColor: '#f59e0b',
        secondaryColor: '#e879f9',
        tags: ['pull'],
      },
      {
        id: 'am_cot_lightning',
        key: 'O',
        name: '思维链冰霜雷链',
        subtitle: '5 次连锁折射电弧 + 冻结减速',
        description: '发射一道极寒推理电弧，在敌群之间高速弹跳 5 次造成高额连锁雷伤并眩晕。',
        vfxKind: 'chain_lightning',
        mpCost: 30,
        cooldownSec: 6.5,
        damageMultiplier: 2.9,
        rangePx: 270,
        accentColor: '#38bdf8',
        secondaryColor: '#e0f2fe',
        tags: ['stun'],
      },
      {
        id: 'am_context_singularity',
        key: 'L',
        name: '百万上下文·星海坍缩',
        subtitle: '终极奥义 · 奇点黑洞超新星',
        description: '展开吞噬天际的紫金星云黑洞，强行牵引全场敌人后引爆超新星光柱！',
        vfxKind: 'singularity_collapse',
        mpCost: 70,
        cooldownSec: 18.0,
        damageMultiplier: 5.8,
        rangePx: 440,
        accentColor: '#a855f7',
        secondaryColor: '#facc15',
        isUltimate: true,
        tags: ['pull', 'stun', 'interrupt'],
      },
    ],
  },

  agent_summoner: {
    id: 'agent_summoner',
    name: 'Agent 机甲师',
    enTitle: 'Swarm Summoner',
    archetype: '炮台阵地 · 多模态蜂群协同',
    roleTag: '召唤阵地大师',
    accentColor: '#22d3ee',
    secondaryColor: '#f472b6',
    summary: '运筹多智能体编排的机械召唤师：部署自动索敌 RAG 激光炮台、释放多模态追踪光蝶与轨道机甲地毯轰炸！',
    passiveName: '多智能体蜂群协同',
    passiveDesc: '场上每活跃 1 个炮台或召唤物，自身获得 +8% 攻速与 +6% 伤害减免。',
    basicAttackName: '指令激光脉冲',
    basicAttackStyle: 'command_laser',
    baseStats: {
      maxHp: 510,
      maxMp: 210,
      atk: 43,
      def: 18,
      critPct: 18,
      critDmgPct: 160,
      speed: 184,
    },
    skills: [
      {
        id: 'as_rag_turret',
        key: 'U',
        name: '部署 RAG 激光炮台',
        subtitle: '10 秒自动索敌高频射击',
        description: '在身旁部署一台悬浮检索激光炮台，自动锁定最近敌怪高频发射青蓝射线（最多同时存在 2 台）。',
        vfxKind: 'deploy_turret',
        mpCost: 26,
        cooldownSec: 5.0,
        damageMultiplier: 1.45,
        rangePx: 260,
        accentColor: '#22d3ee',
        secondaryColor: '#67e8f9',
        tags: ['summon'],
      },
      {
        id: 'as_multimodal_butterflies',
        key: 'I',
        name: '多模态幻影蝶群',
        subtitle: '5 只追踪光蝶环绕爆破',
        description: '召唤 5 只融合音视频波纹的霓虹幻影光蝶，自动追猎全场敌怪并在命中时引爆范围声浪！',
        vfxKind: 'butterfly_swarm',
        mpCost: 28,
        cooldownSec: 6.0,
        damageMultiplier: 2.6,
        rangePx: 300,
        accentColor: '#f472b6',
        secondaryColor: '#38bdf8',
        tags: ['summon'],
      },
      {
        id: 'as_toolcall_matrix',
        key: 'O',
        name: 'Tool-Call 矩阵护盾',
        subtitle: '全员加速 + 能量护盾 + 回血',
        description: '激活工具调用编排光环：立即获得 22% 最大生命护盾、回复 12% 血量并震退贴脸敌怪。',
        vfxKind: 'resonance_shield',
        mpCost: 30,
        cooldownSec: 9.0,
        damageMultiplier: 1.6,
        rangePx: 140,
        accentColor: '#34d399',
        secondaryColor: '#fde047',
        tags: ['shield', 'heal', 'knockback'],
      },
      {
        id: 'as_swarm_bombard',
        key: 'L',
        name: '群智涌现·轨道蜂群轰炸',
        subtitle: '终极奥义 · 4 机甲齐射轰炸',
        description: '呼叫 4 台轨道 AI 机甲空降排阵，发射 8 道毁灭性青金离子炮束覆盖全场！',
        vfxKind: 'mech_carpet_bomb',
        mpCost: 68,
        cooldownSec: 18.0,
        damageMultiplier: 5.5,
        rangePx: 440,
        accentColor: '#06b6d4',
        secondaryColor: '#fb7185',
        isUltimate: true,
        tags: ['summon', 'stun', 'interrupt'],
      },
    ],
  },

  alignment_paladin: {
    id: 'alignment_paladin',
    name: '对齐圣骑士',
    enTitle: 'Alignment Paladin',
    archetype: '圣盾反伤 · 打断 Boss 蓄力',
    roleTag: '守护反击战神',
    accentColor: '#fbbf24',
    secondaryColor: '#38bdf8',
    summary: '手执宪法圣盾与 RLHF 圣锤的钢铁守护者：护盾弹反、强制打断 Boss 红圈必杀、天降圣光裁决柱！',
    passiveName: '宪法不屈意志',
    passiveDesc: '受击时反弹 20% 伤害给攻击者，且每次受击回复 6 点蓝量，免疫幻觉混乱。',
    basicAttackName: 'RLHF 圣锤三连击',
    basicAttackStyle: 'heavy_hammer',
    baseStats: {
      maxHp: 690,
      maxMp: 175,
      atk: 42,
      def: 32,
      critPct: 16,
      critDmgPct: 155,
      speed: 174,
    },
    skills: [
      {
        id: 'ap_aegis_dome',
        key: 'U',
        name: '宪法金钟护盾',
        subtitle: '高额护盾 + 周围震退',
        description: '展开炽金神圣结界获得 28% 最大生命护盾，同时释放金色冲击波击退贴身敌人。',
        vfxKind: 'aegis_dome',
        mpCost: 24,
        cooldownSec: 6.5,
        damageMultiplier: 1.85,
        rangePx: 135,
        accentColor: '#fbbf24',
        secondaryColor: '#fef9c3',
        tags: ['shield', 'knockback'],
      },
      {
        id: 'ap_redteam_charge',
        key: 'I',
        name: '红队反制冲锋',
        subtitle: '举盾冲撞 + 强打断 Boss 蓄力',
        description: '高举对齐圣盾高速冲锋撞碎防线，强制打断敌方红圈蓄力并附加 2.0 秒重度眩晕！',
        vfxKind: 'shield_charge',
        mpCost: 22,
        cooldownSec: 5.5,
        damageMultiplier: 2.3,
        rangePx: 170,
        accentColor: '#38bdf8',
        secondaryColor: '#fbbf24',
        tags: ['stun', 'interrupt', 'iframe'],
      },
      {
        id: 'ap_rlhf_pillars',
        key: 'O',
        name: 'RLHF 圣光裁决',
        subtitle: '3 道天降圣光柱 + 恢复 22% HP',
        description: '呼唤三道贯通天地的金色对齐光柱裁决前方敌人，同时治愈自身 22% 最大生命值！',
        vfxKind: 'holy_pillars',
        mpCost: 34,
        cooldownSec: 8.5,
        damageMultiplier: 2.95,
        rangePx: 210,
        accentColor: '#fde047',
        secondaryColor: '#34d399',
        tags: ['heal', 'stun'],
      },
      {
        id: 'ap_sanctuary_ult',
        key: 'L',
        name: '人类对齐·绝对零度结界',
        subtitle: '终极奥义 · 全屏神圣法阵无敌净化',
        description: '张开笼罩全场的旋转六芒星对齐圣域：赋予 3 秒超强护盾与无敌，持续以金色雷光净化所有敌对失控体！',
        vfxKind: 'alignment_sanctuary',
        mpCost: 65,
        cooldownSec: 18.0,
        damageMultiplier: 5.1,
        rangePx: 440,
        accentColor: '#f59e0b',
        secondaryColor: '#38bdf8',
        isUltimate: true,
        tags: ['shield', 'heal', 'stun', 'interrupt'],
      },
    ],
  },
};

export const ALL_RPG_CLASS_LIST: RpgClassDef[] = Object.values(RPG_CLASSES);
