import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CompanyId } from '@/engine/game/types';
import {
  COMPANY_SET_BONUSES,
  computeItemEffectiveStats,
  EQUIPMENT_BY_ID,
  GEAR_RARITY_META,
  type CompanySetBonus,
  type GearActiveSkill,
  type GearRarity,
  type GearSlot,
  type OwnedGearItem,
} from './equipmentCatalog';
import { NEUTRAL_FACTIONS, type NeutralFactionId } from './factionsAndDungeons';
import { RPG_CLASSES, type RpgClassId } from './rpgClasses';

export interface HeroCombatProfile {
  classId: RpgClassId;
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  critPct: number;
  critDmgPct: number;
  speed: number;
  cdrPct: number;
  mpSavePct: number;
  lifestealPct: number;
  powerScore: number;
  activeSetBonuses: CompanySetBonus[];
  activeGearSkill: GearActiveSkill | null;
}

export interface RpgCombatState {
  classId: RpgClassId;
  forgeShards: number;
  inventory: OwnedGearItem[];
  equipped: Partial<Record<GearSlot, string>>;
  factionRep: Record<NeutralFactionId, number>;
  claimedExaltedFactions: NeutralFactionId[];
  clearedDungeonIds: string[];
  totalKills: number;
  highestCombo: number;

  setClass: (id: RpgClassId) => void;
  equipItem: (uid: string) => void;
  unequipSlot: (slot: GearSlot) => void;
  enhanceItem: (uid: string) => { ok: boolean; msg: string };
  dismantleItem: (uid: string) => { ok: boolean; shardsGained: number };
  forgeEquipment: (templateId: string) => { ok: boolean; msg: string; item?: OwnedGearItem };
  addLootItems: (items: OwnedGearItem[], bonusShards?: number) => void;
  adjustFactionRep: (faction: NeutralFactionId, delta: number) => void;
  donateShardsToFaction: (faction: NeutralFactionId) => { ok: boolean; msg: string };
  claimExaltedReward: (faction: NeutralFactionId) => { ok: boolean; msg: string };
  recordDungeonResult: (opts: {
    dungeonId: string;
    victory: boolean;
    kills: number;
    maxCombo: number;
    shardsGained: number;
    faction: NeutralFactionId;
    repDelta: number;
    loot: OwnedGearItem[];
  }) => void;
  resetCombatProgress: () => void;
}

const STARTER_INVENTORY: OwnedGearItem[] = [
  {
    uid: 'starter_qwen_blade',
    templateId: 'qwen_omni_blade',
    rarity: 'rare',
    enhanceLevel: 1,
    bonusTrait: { label: '闪电走位', stat: 'speedPct', value: 6 },
  },
  {
    uid: 'starter_zhipu_emblem',
    templateId: 'zhipu_academy_emblem',
    rarity: 'uncommon',
    enhanceLevel: 0,
  },
  {
    uid: 'starter_doubao_boots',
    templateId: 'doubao_stream_boots',
    rarity: 'uncommon',
    enhanceLevel: 0,
  },
  {
    uid: 'starter_nv_jacket',
    templateId: 'nv_leather_jacket',
    rarity: 'rare',
    enhanceLevel: 0,
    bonusTrait: { label: '液冷急促', stat: 'cdrPct', value: 5 },
  },
];

const INITIAL_STATE = {
  classId: 'compute_blademaster' as RpgClassId,
  forgeShards: 180,
  inventory: STARTER_INVENTORY,
  equipped: {
    weapon: 'starter_qwen_blade',
    armor: 'starter_nv_jacket',
    boots: 'starter_doubao_boots',
    emblem: 'starter_zhipu_emblem',
  } as Partial<Record<GearSlot, string>>,
  factionRep: {
    open_source_guild: 60,
    compute_syndicate: 45,
    alignment_council: 50,
  } as Record<NeutralFactionId, number>,
  claimedExaltedFactions: [] as NeutralFactionId[],
  clearedDungeonIds: [] as string[],
  totalKills: 0,
  highestCombo: 0,
};

export function computeHeroCombatProfile(state: {
  classId: RpgClassId;
  inventory: OwnedGearItem[];
  equipped: Partial<Record<GearSlot, string>>;
}): HeroCombatProfile {
  const cls = RPG_CLASSES[state.classId];
  let maxHp = cls.baseStats.maxHp;
  let maxMp = cls.baseStats.maxMp;
  let atk = cls.baseStats.atk;
  let def = cls.baseStats.def;
  let critPct = cls.baseStats.critPct;
  let critDmgPct = cls.baseStats.critDmgPct;
  let speedPct = 0;
  let cdrPct = 0;
  let mpSavePct = 0;
  let lifestealPct = 0;

  const companyCounts: Partial<Record<CompanyId, number>> = {};
  let activeGearSkill: GearActiveSkill | null = null;

  const equippedUids = Object.values(state.equipped).filter((v): v is string => Boolean(v));
  for (const uid of equippedUids) {
    const item = state.inventory.find((i) => i.uid === uid);
    if (!item) continue;
    const tpl = EQUIPMENT_BY_ID[item.templateId];
    if (!tpl) continue;
    const st = computeItemEffectiveStats(item);
    maxHp += st.maxHp;
    maxMp += st.maxMp;
    atk += st.atk;
    def += st.def;
    critPct += st.critPct;
    critDmgPct += st.critDmgPct;
    speedPct += st.speedPct;
    cdrPct += st.cdrPct;
    mpSavePct += st.mpSavePct;
    lifestealPct += st.lifestealPct;

    companyCounts[tpl.companyId] = (companyCounts[tpl.companyId] ?? 0) + 1;
    if (tpl.activeSkill && (!activeGearSkill || tpl.slot === 'weapon')) {
      activeGearSkill = tpl.activeSkill;
    }
  }

  const activeSetBonuses: CompanySetBonus[] = [];
  for (const [cid, count] of Object.entries(companyCounts) as Array<[CompanyId, number]>) {
    if (count >= 2) {
      const bonus = COMPANY_SET_BONUSES[cid];
      if (bonus) {
        activeSetBonuses.push(bonus);
        const bs = bonus.bonus2Stats;
        maxHp += bs.maxHp ?? 0;
        maxMp += bs.maxMp ?? 0;
        atk += bs.atk ?? 0;
        def += bs.def ?? 0;
        critPct += bs.critPct ?? 0;
        critDmgPct += bs.critDmgPct ?? 0;
        speedPct += bs.speedPct ?? 0;
        cdrPct += bs.cdrPct ?? 0;
        mpSavePct += bs.mpSavePct ?? 0;
        lifestealPct += bs.lifestealPct ?? 0;
      }
    }
  }

  critPct = Math.min(85, critPct);
  cdrPct = Math.min(45, cdrPct);
  mpSavePct = Math.min(55, mpSavePct);
  lifestealPct = Math.min(35, lifestealPct);
  const speed = Math.round(cls.baseStats.speed * (1 + Math.min(60, speedPct) / 100));

  const powerScore = Math.round(
    atk * 4.2 +
      def * 2.8 +
      maxHp * 0.22 +
      maxMp * 0.35 +
      critPct * 3.5 +
      (critDmgPct - 100) * 1.4 +
      cdrPct * 2.8 +
      lifestealPct * 4.0 +
      activeSetBonuses.length * 65
  );

  return {
    classId: state.classId,
    maxHp,
    maxMp,
    atk,
    def,
    critPct,
    critDmgPct,
    speed,
    cdrPct,
    mpSavePct,
    lifestealPct,
    powerScore,
    activeSetBonuses,
    activeGearSkill,
  };
}

export const useRpgCombatStore = create<RpgCombatState>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      setClass: (id) => set({ classId: id }),

      equipItem: (uid) => {
        const st = get();
        const item = st.inventory.find((i) => i.uid === uid);
        if (!item) return;
        const tpl = EQUIPMENT_BY_ID[item.templateId];
        if (!tpl) return;
        set({
          equipped: {
            ...st.equipped,
            [tpl.slot]: uid,
          },
        });
      },

      unequipSlot: (slot) => {
        const next = { ...get().equipped };
        delete next[slot];
        set({ equipped: next });
      },

      enhanceItem: (uid) => {
        const st = get();
        const item = st.inventory.find((i) => i.uid === uid);
        if (!item) return { ok: false, msg: '未找到该装备' };
        if (item.enhanceLevel >= 12) return { ok: false, msg: '已达到最高强化等级 +12！' };
        const cost = 25 + item.enhanceLevel * 22;
        if (st.forgeShards < cost) {
          return { ok: false, msg: `锻造核心不足（需 ${cost}，当前 ${st.forgeShards}）` };
        }
        const nextLevel = item.enhanceLevel + 1;
        set({
          forgeShards: st.forgeShards - cost,
          inventory: st.inventory.map((i) =>
            i.uid === uid ? { ...i, enhanceLevel: nextLevel } : i
          ),
        });
        const tpl = EQUIPMENT_BY_ID[item.templateId];
        return { ok: true, msg: `✨ ${tpl?.name ?? '装备'} 强化成功 → +${nextLevel}！` };
      },

      dismantleItem: (uid) => {
        const st = get();
        const item = st.inventory.find((i) => i.uid === uid);
        if (!item) return { ok: false, shardsGained: 0 };
        const equippedUids = new Set(Object.values(st.equipped));
        if (equippedUids.has(uid)) return { ok: false, shardsGained: 0 };
        const shards =
          GEAR_RARITY_META[item.rarity].dismantleShards + item.enhanceLevel * 12;
        set({
          forgeShards: st.forgeShards + shards,
          inventory: st.inventory.filter((i) => i.uid !== uid),
        });
        return { ok: true, shardsGained: shards };
      },

      forgeEquipment: (templateId) => {
        const st = get();
        const tpl = EQUIPMENT_BY_ID[templateId];
        if (!tpl) return { ok: false, msg: '装备图纸不存在' };
        if (st.forgeShards < tpl.forgeShardsCost) {
          return {
            ok: false,
            msg: `开源锻造核心不足（需 ${tpl.forgeShardsCost}，当前 ${st.forgeShards}）`,
          };
        }
        const crafted: OwnedGearItem = {
          uid: `forge_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`,
          templateId: tpl.id,
          rarity: tpl.defaultRarity,
          enhanceLevel: 0,
          bonusTrait:
            tpl.defaultRarity === 'mythic' || tpl.defaultRarity === 'epic'
              ? { label: '大厂精工', stat: 'atk', value: tpl.defaultRarity === 'mythic' ? 12 : 7 }
              : undefined,
        };
        set({
          forgeShards: st.forgeShards - tpl.forgeShardsCost,
          inventory: [crafted, ...st.inventory],
        });
        return {
          ok: true,
          msg: `🔨 成功锻造 [${GEAR_RARITY_META[crafted.rarity].label}] ${tpl.name}！`,
          item: crafted,
        };
      },

      addLootItems: (items, bonusShards = 0) => {
        set((s) => ({
          inventory: [...items, ...s.inventory].slice(0, 60),
          forgeShards: s.forgeShards + bonusShards,
        }));
      },

      adjustFactionRep: (faction, delta) => {
        set((s) => ({
          factionRep: {
            ...s.factionRep,
            [faction]: Math.max(-100, Math.min(600, (s.factionRep[faction] ?? 0) + delta)),
          },
        }));
      },

      donateShardsToFaction: (faction) => {
        const st = get();
        const cost = 40;
        if (st.forgeShards < cost) {
          return { ok: false, msg: `需要 ${cost} 锻造核心才可向阵营捐赠支援` };
        }
        const nextRep = Math.min(600, (st.factionRep[faction] ?? 0) + 65);
        set({
          forgeShards: st.forgeShards - cost,
          factionRep: { ...st.factionRep, [faction]: nextRep },
        });
        return {
          ok: true,
          msg: `🤝 已向「${NEUTRAL_FACTIONS[faction].name}」捐赠算力碎片，声望 +65（当前 ${nextRep}）`,
        };
      },

      claimExaltedReward: (faction) => {
        const st = get();
        if (st.claimedExaltedFactions.includes(faction)) {
          return { ok: false, msg: '该阵营崇拜神装已领取' };
        }
        if ((st.factionRep[faction] ?? 0) < 500) {
          return { ok: false, msg: '需先将阵营声望提升至 500（崇拜）' };
        }
        const def = NEUTRAL_FACTIONS[faction];
        const rewardItem: OwnedGearItem = {
          uid: `exalted_${faction}_${Date.now().toString(36)}`,
          templateId: def.exaltedGearTemplateId,
          rarity: 'mythic' as GearRarity,
          enhanceLevel: 3,
          bonusTrait: { label: '阵营崇拜加护', stat: 'critPct', value: 8 },
        };
        set({
          claimedExaltedFactions: [...st.claimedExaltedFactions, faction],
          inventory: [rewardItem, ...st.inventory],
        });
        return { ok: true, msg: `🏆 领取崇拜神话奖励：${def.exaltedRewardDesc}！` };
      },

      recordDungeonResult: ({
        dungeonId,
        victory,
        kills,
        maxCombo,
        shardsGained,
        faction,
        repDelta,
        loot,
      }) => {
        set((s) => ({
          clearedDungeonIds:
            victory && !s.clearedDungeonIds.includes(dungeonId)
              ? [...s.clearedDungeonIds, dungeonId]
              : s.clearedDungeonIds,
          totalKills: s.totalKills + kills,
          highestCombo: Math.max(s.highestCombo, maxCombo),
          forgeShards: s.forgeShards + shardsGained,
          factionRep: {
            ...s.factionRep,
            [faction]: Math.max(-100, Math.min(600, (s.factionRep[faction] ?? 0) + repDelta)),
          },
          inventory: [...loot, ...s.inventory].slice(0, 60),
        }));
      },

      resetCombatProgress: () => set({ ...INITIAL_STATE }),
    }),
    {
      name: 'ai-frontier-rpg-combat-v1',
    }
  )
);
