import type { CharacterSpriteId, GameState } from './types';

export type WardrobeOutfitId =
  | 'classic_founder'
  | 'enterprise_ceo'
  | 'jensen_leather'
  | 'deepseek_scholar'
  | 'sam_visionary'
  | 'elon_mars_jacket'
  | 'kimi_moonshot_coat'
  | 'dario_safety_blazer'
  | 'cyber_starlight';

export interface WardrobeOutfitDef {
  id: WardrobeOutfitId;
  name: string;
  spriteId: CharacterSpriteId;
  auraColor: string | null;
  tagline: string;
  unlockHint: string;
  isUnlocked: (gs: GameState) => boolean;
}

const STORAGE_KEY = 'ai-frontier-wardrobe-v1';
export const WARDROBE_EVENT = 'ai-wardrobe-change';

export const WARDROBE_OUTFITS: WardrobeOutfitDef[] = [
  {
    id: 'classic_founder',
    name: '极客初心连帽衫',
    spriteId: 'founder',
    auraColor: null,
    tagline: '大学刚毕业或初创最经典的舒适穿搭，轻装走遍全球智算小镇。',
    unlockHint: '初始解锁',
    isUnlocked: () => true,
  },
  {
    id: 'enterprise_ceo',
    name: '智算掌舵人正装',
    spriteId: 'client_ceo',
    auraColor: '#fbbf24',
    tagline: '自带气场与琥珀星光脚环，见 VC 路演与大客户谈判气势拉满！',
    unlockHint: '初始解锁',
    isUnlocked: () => true,
  },
  {
    id: 'jensen_leather',
    name: '绿厂老黄同款皮衣',
    spriteId: 'npc_jensen',
    auraColor: '#84cc16',
    tagline: '买卡越多省越多！自带 NVIDIA CUDA 翠绿算力光环。',
    unlockHint: '解锁条件：持有任意 GPU 显卡 或 老黄好感 ≥ 3♥',
    isUnlocked: (gs) => gs.stack.ownedGpuIds.length > 0 || (gs.friendship.nvidia ?? 0) >= 3,
  },
  {
    id: 'deepseek_scholar',
    name: '江南开源极客风',
    spriteId: 'npc_deepseek',
    auraColor: '#38bdf8',
    tagline: '低成本高智慧的东区架构师风范，自带幽蓝 MoE 稀疏光环。',
    unlockHint: '解锁条件：梁文锋好感 ≥ 3♥ 或完成 DeepSeek 实战任务',
    isUnlocked: (gs) =>
      (gs.friendship.deepseek ?? 0) >= 3 ||
      gs.completedAppTaskIds.some((id) => id.includes('deepseek')),
  },
  {
    id: 'sam_visionary',
    name: '硅谷星门远见者',
    spriteId: 'npc_sam',
    auraColor: '#e2e8f0',
    tagline: '硅谷前沿掌门联名穿搭，自带星门银白光晕。',
    unlockHint: '解锁条件：山姆好感 ≥ 3♥ 或完成 OpenAI 实战任务',
    isUnlocked: (gs) =>
      (gs.friendship.openai ?? 0) >= 3 ||
      gs.completedAppTaskIds.some((id) => id.includes('openai')),
  },
  {
    id: 'elon_mars_jacket',
    name: '超算飞行员战衣',
    spriteId: 'npc_elon',
    auraColor: '#f8fafc',
    tagline: '第一性原理十万卡集群气场，自带星舰冷银光环。',
    unlockHint: '解锁条件：马斯克好感 ≥ 3♥ 或完成 xAI 实战任务',
    isUnlocked: (gs) =>
      (gs.friendship.xai ?? 0) >= 3 ||
      gs.completedAppTaskIds.some((id) => id.includes('xai')),
  },
  {
    id: 'kimi_moonshot_coat',
    name: '月之暗面长文风衣',
    spriteId: 'npc_kimi',
    auraColor: '#a855f7',
    tagline: '两百万字超长上下文漫游范儿，自带星月紫光晕。',
    unlockHint: '解锁条件：杨植麟好感 ≥ 3♥ 或完成 Kimi 实战任务',
    isUnlocked: (gs) =>
      (gs.friendship.kimi ?? 0) >= 3 ||
      gs.completedAppTaskIds.some((id) => id.includes('kimi')),
  },
  {
    id: 'dario_safety_blazer',
    name: '宪法对齐极简西装',
    spriteId: 'npc_dario',
    auraColor: '#fb923c',
    tagline: '代码与安全对齐双修学者穿搭，自带暖橘护栏光环。',
    unlockHint: '解锁条件：达里奥好感 ≥ 3♥ 或完成 Anthropic 实战任务',
    isUnlocked: (gs) =>
      (gs.friendship.anthropic ?? 0) >= 3 ||
      gs.completedAppTaskIds.some((id) => id.includes('anthropic')),
  },
  {
    id: 'cyber_starlight',
    name: 'CS336 星辰奇点披风',
    spriteId: 'founder',
    auraColor: '#f59e0b',
    tagline: '给亲手打通硬核底层原理的真·架构师，金色双星环环绕！',
    unlockHint: '解锁条件：通关 ≥ 3 座 CS336 原理实验台',
    isUnlocked: (gs) => Object.values(gs.completedLabs).filter(Boolean).length >= 3,
  },
];

export function getOutfitDef(id: WardrobeOutfitId): WardrobeOutfitDef {
  return WARDROBE_OUTFITS.find((o) => o.id === id) ?? WARDROBE_OUTFITS[0];
}

export function getActiveOutfitId(): WardrobeOutfitId {
  if (typeof window === 'undefined') return 'classic_founder';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) as WardrobeOutfitId | null;
    if (saved && WARDROBE_OUTFITS.some((o) => o.id === saved)) return saved;
  } catch {
    // ignore
  }
  return 'classic_founder';
}

export function setActiveOutfitId(id: WardrobeOutfitId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
    window.dispatchEvent(new Event(WARDROBE_EVENT));
  } catch {
    // ignore
  }
}
