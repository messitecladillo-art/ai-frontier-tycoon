import React from 'react';
import {
  Flame,
  Gem,
  Hammer,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  computeItemEffectiveStats,
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  GEAR_RARITY_META,
  GEAR_SLOT_LABELS,
  SOUL_CARD_BY_ID,
  SOUL_ENCHANT_CARDS,
  type GearSlot,
  type GearStats,
  type SoulEnchantCardDef,
} from '@/engine/combat/equipmentCatalog';
import {
  createEndlessSpireStage,
  DUNGEON_STAGES,
  getActiveSpireModifier,
  getFactionStanding,
  HOSTILE_FACTIONS,
  NEUTRAL_FACTIONS,
  type DungeonStageDef,
  type NeutralFactionId,
} from '@/engine/combat/factionsAndDungeons';
import { ALL_RPG_CLASS_LIST, RPG_CLASSES } from '@/engine/combat/rpgClasses';
import { computeHeroCombatProfile, useRpgCombatStore } from '@/engine/combat/rpgCombatStore';
import { getActiveOutfitId, getOutfitDef } from '@/engine/game/playerWardrobe';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';
import { useGameStore } from '@/store/gameStore';
import { DungeonCombatArena } from './DungeonCombatArena';

interface DungeonAndGearHubModalProps {
  open: boolean;
  initialTab?: 'dungeons' | 'armory' | 'classes' | 'factions';
  onClose: () => void;
}

const ALL_SLOTS: GearSlot[] = ['weapon', 'core', 'armor', 'boots', 'accessory', 'emblem'];

const SOUL_RARITY_META: Record<
  SoulEnchantCardDef['rarity'],
  { label: string; color: string; badgeBg: string }
> = {
  epic: { label: '史诗', color: '#fb923c', badgeBg: 'rgba(251, 146, 60, 0.2)' },
  legendary: { label: '传说', color: '#facc15', badgeBg: 'rgba(250, 204, 21, 0.2)' },
  mythic: { label: '神话', color: '#fb7185', badgeBg: 'rgba(251, 113, 133, 0.22)' },
};

function formatSoulStatsCompact(stats: GearStats): string {
  const parts: string[] = [];
  if (stats.atk) parts.push(`ATK+${stats.atk}`);
  if (stats.def) parts.push(`DEF+${stats.def}`);
  if (stats.maxHp) parts.push(`HP+${stats.maxHp}`);
  if (stats.maxMp) parts.push(`MP+${stats.maxMp}`);
  if (stats.critPct) parts.push(`暴+${stats.critPct}%`);
  if (stats.critDmgPct) parts.push(`爆伤+${stats.critDmgPct}%`);
  if (stats.speedPct) parts.push(`速+${stats.speedPct}%`);
  if (stats.cdrPct) parts.push(`CD-${stats.cdrPct}%`);
  if (stats.mpSavePct) parts.push(`省蓝-${stats.mpSavePct}%`);
  if (stats.lifestealPct) parts.push(`吸血+${stats.lifestealPct}%`);
  return parts.join(' · ');
}

export const DungeonAndGearHubModal: React.FC<DungeonAndGearHubModalProps> = ({
  open,
  initialTab = 'dungeons',
  onClose,
}) => {
  const store = useRpgCombatStore();
  const currentWeek = useGameStore((s) => s.week ?? 1);
  const highestSpireFloor = store.highestSpireFloor ?? 0;
  const maxSelectableFloor = highestSpireFloor + 1;

  const [tab, setTab] = React.useState<'dungeons' | 'armory' | 'classes' | 'factions'>(initialTab);
  const [armorySub, setArmorySub] = React.useState<'bag' | 'forge'>('bag');
  const [activeDungeon, setActiveDungeon] = React.useState<DungeonStageDef | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [selectedFloor, setSelectedFloor] = React.useState<number>(maxSelectableFloor);
  const [enchantDrawerUid, setEnchantDrawerUid] = React.useState<string | null>(null);
  const [soulLibraryOpen, setSoulLibraryOpen] = React.useState(false);

  const prevSpireSnapshotRef = React.useRef<{
    highest: number;
    cards: Record<string, number>;
  } | null>(null);

  React.useEffect(() => {
    setSelectedFloor((prev) => {
      if (prev > maxSelectableFloor) return maxSelectableFloor;
      if (prev < 1) return 1;
      return prev;
    });
  }, [maxSelectableFloor]);

  React.useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeDungeon) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, initialTab, activeDungeon, onClose]);

  const profile = React.useMemo(
    () =>
      computeHeroCombatProfile({
        classId: store.classId,
        inventory: store.inventory,
        equipped: store.equipped,
      }),
    [store.classId, store.inventory, store.equipped]
  );

  const activeModifier = React.useMemo(() => getActiveSpireModifier(currentWeek), [currentWeek]);
  const spirePreviewStage = React.useMemo(
    () => createEndlessSpireStage(selectedFloor, currentWeek),
    [selectedFloor, currentWeek]
  );

  const ownedSoulCards = React.useMemo(() => store.ownedSoulCards ?? {}, [store.ownedSoulCards]);

  const { collectedCardSpecies, totalSpareCards, ownedSpareCardsList } = React.useMemo(() => {
    const speciesSet = new Set<string>();
    let spareTotal = 0;
    const spareList: Array<{ card: SoulEnchantCardDef; count: number }> = [];
    for (const card of SOUL_ENCHANT_CARDS) {
      const cnt = ownedSoulCards[card.id] ?? 0;
      if (cnt > 0) {
        speciesSet.add(card.id);
        spareTotal += cnt;
        spareList.push({ card, count: cnt });
      }
    }
    for (const item of store.inventory) {
      if (item.enchantCardId && SOUL_CARD_BY_ID[item.enchantCardId]) {
        speciesSet.add(item.enchantCardId);
      }
    }
    return {
      collectedCardSpecies: speciesSet.size,
      totalSpareCards: spareTotal,
      ownedSpareCardsList: spareList,
    };
  }, [ownedSoulCards, store.inventory]);

  if (!open) return null;

  const launchDungeonStage = (stage: DungeonStageDef) => {
    if (stage.spireFloor !== undefined) {
      const snap = useRpgCombatStore.getState();
      prevSpireSnapshotRef.current = {
        highest: snap.highestSpireFloor ?? 0,
        cards: { ...(snap.ownedSoulCards ?? {}) },
      };
    } else {
      prevSpireSnapshotRef.current = null;
    }
    setActiveDungeon(stage);
  };

  const handleExitArena = (switchToArmory = false) => {
    const snap = prevSpireSnapshotRef.current;
    prevSpireSnapshotRef.current = null;
    if (snap) {
      const latest = useRpgCombatStore.getState();
      const latestHighest = latest.highestSpireFloor ?? 0;
      const latestCards = latest.ownedSoulCards ?? {};
      const gainedCards: string[] = [];
      for (const card of SOUL_ENCHANT_CARDS) {
        const diff = (latestCards[card.id] ?? 0) - (snap.cards[card.id] ?? 0);
        if (diff > 0) {
          gainedCards.push(`${card.icon} ${card.name}×${diff}`);
        }
      }
      if (latestHighest > snap.highest) {
        setSelectedFloor(latestHighest + 1);
      }
      if (gainedCards.length > 0 || latestHighest > snap.highest) {
        setFeedback(
          `🌌 无尽高塔凯旋！${
            latestHighest > snap.highest ? `突破最高纪录：第 ${latestHighest} 层！` : ''
          }${gainedCards.length > 0 ? ` 掉落灵魂附魔卡：${gainedCards.join('、')}` : ''}`
        );
      }
    }
    setActiveDungeon(null);
    if (switchToArmory) setTab('armory');
  };

  if (activeDungeon) {
    return (
      <DungeonCombatArena
        stage={activeDungeon}
        onExit={() => handleExitArena(false)}
        onOpenArmory={() => handleExitArena(true)}
      />
    );
  }

  const cls = RPG_CLASSES[store.classId];
  const playerSpriteId = getOutfitDef(getActiveOutfitId()).spriteId;
  const equippedSet = new Set(Object.values(store.equipped).filter(Boolean));
  const storyClearedCount = DUNGEON_STAGES.filter((d) => store.clearedDungeonIds.includes(d.id)).length;

  const showToast = (msg: string) => {
    setFeedback(msg);
    pixelSfx.coin();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-4 backdrop-blur-sm">
      <div className="pixel-panel max-h-[92vh] w-full max-w-6xl overflow-y-auto p-4">
        {/* Header */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Swords className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-black text-white">
              算力地下城 · 4 大职业 · 14 大厂神装 · 阵营声望
            </h3>
            <span className="rounded-xs bg-amber-400/20 px-2 py-0.5 font-mono text-[11px] font-black text-amber-300">
              战力 {profile.powerScore}
            </span>
            <span className="rounded-xs bg-cyan-400/15 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
              开源锻造核心：{store.forgeShards}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['dungeons', '⚔️ 地下城副本'],
                ['armory', '🎒 14大厂装备/锻造'],
                ['classes', '✨ 四大职业/技能'],
                ['factions', '🛡️ 中立与敌对阵营'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-2.5 py-1 text-xs font-black cursor-pointer ${
                  tab === k ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭地下城与装备面板"
              className="pixel-btn p-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mb-3 flex items-center justify-between rounded-xs border border-amber-400/50 bg-amber-950/45 px-3 py-1.5 text-xs font-bold text-amber-200">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* TAB 1: DUNGEON STAGES (DNF / 龙斗士) */}
        {tab === 'dungeons' && (
          <div className="space-y-3">
            <div className="rpg-hud-glass flex flex-wrap items-center justify-between gap-3 rounded-xs p-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xs border border-amber-400/45 bg-slate-950/80 p-1">
                  <PixelSpritePortrait character={playerSpriteId} size={46} animateWalk />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-black text-white">
                    <span style={{ color: cls.accentColor }}>{cls.name}</span>
                    <span className="text-slate-400">·</span>
                    <span>
                      ATK {profile.atk} / DEF {profile.def} / HP {profile.maxHp} / 暴击 {profile.critPct}
                      %
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    操作：<kbd className="rounded bg-slate-800 px-1">WASD</kbd> 走位躲红圈/激光 ·{' '}
                    <kbd className="rounded bg-slate-800 px-1">J</kbd> 四连击浮空 ·{' '}
                    <kbd className="rounded bg-slate-800 px-1">K</kbd> 无敌闪避 ·{' '}
                    <kbd className="rounded bg-slate-800 px-1">U I O L</kbd> 职业技能/奥义 ·{' '}
                    <kbd className="rounded bg-slate-800 px-1">H</kbd> 装备技 ·{' '}
                    <kbd className="rounded bg-slate-800 px-1">R</kbd> 阵营援军
                  </div>
                </div>
              </div>
              <div className="text-right font-mono text-[11px] text-cyan-300">
                主线通关 {storyClearedCount}/4 · 无尽高塔 第 {highestSpireFloor} 层 · 最高连击{' '}
                {store.highestCombo} HIT
              </div>
            </div>

            {/* Endless Compute Spire Endgame Card */}
            <div className="rounded-xs border-2 border-purple-400/75 bg-gradient-to-br from-indigo-950/90 via-purple-950/75 to-slate-950/95 p-3.5 shadow-[0_0_24px_rgba(168,85,247,0.22)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-black tracking-wide text-white">
                    🌌 无尽算力深渊高塔 · Endless Spire
                  </span>
                  <span className="rounded-xs border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-amber-200">
                    最高通关：第 {highestSpireFloor} 层
                  </span>
                  <span className="rounded-xs border border-fuchsia-400/50 bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-black text-fuchsia-200">
                    💎 必掉 1 张 14 大厂灵魂附魔卡
                  </span>
                </div>
                <span
                  className="rounded-xs border px-2 py-0.5 text-[10px] font-black"
                  style={{
                    borderColor: `${activeModifier.accentColor}88`,
                    backgroundColor: `${activeModifier.accentColor}22`,
                    color: activeModifier.accentColor,
                  }}
                >
                  {activeModifier.icon} 本周词缀（第 {currentWeek} 周）：{activeModifier.name}
                </span>
              </div>

              <div className="mt-1.5 text-[11px] text-purple-100/90">{activeModifier.desc}</div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-xs border border-purple-500/35 bg-slate-950/65 p-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Floor Stepper */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedFloor((f) => Math.max(1, f - 1))}
                      disabled={selectedFloor <= 1}
                      aria-label="降低挑战层数"
                      className="pixel-btn px-2 py-1 font-mono text-xs font-black text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="min-w-[92px] rounded-xs border border-purple-400/50 bg-purple-950/70 px-2.5 py-1 text-center font-mono text-xs font-black text-purple-100">
                      第 {selectedFloor} 层
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedFloor((f) => Math.min(maxSelectableFloor, f + 1))}
                      disabled={selectedFloor >= maxSelectableFloor}
                      aria-label="提升挑战层数"
                      className="pixel-btn px-2 py-1 font-mono text-xs font-black text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                    {maxSelectableFloor > 1 && (
                      <button
                        type="button"
                        onClick={() => setSelectedFloor(maxSelectableFloor)}
                        className="pixel-btn ml-1 px-2 py-1 text-[10px] font-bold text-cyan-200 cursor-pointer"
                      >
                        最新第 {maxSelectableFloor} 层
                      </button>
                    )}
                  </div>

                  {/* Boss & Rewards Preview */}
                  <div className="text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-black text-rose-300">
                        Boss：{spirePreviewStage.boss.name}
                      </span>
                      <span className="font-mono text-[10px] text-slate-300">
                        (HP {spirePreviewStage.boss.maxHp} · ATK {spirePreviewStage.boss.atk})
                      </span>
                      <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                        推荐战力 {spirePreviewStage.recommendedPower}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">
                      通关奖励：+{spirePreviewStage.rewardShards} 锻造核心 · +
                      {spirePreviewStage.rewardCredits}⚡ 算力积分 · 全 14 大厂神话池
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => launchDungeonStage(createEndlessSpireStage(selectedFloor, currentWeek))}
                  className="pixel-btn-amber flex shrink-0 items-center gap-1.5 px-4 py-2 text-xs font-black shadow-[0_0_16px_rgba(251,191,36,0.35)] cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" /> 挑战无尽高塔第 {selectedFloor} 层！
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {DUNGEON_STAGES.map((st) => {
                const cleared = store.clearedDungeonIds.includes(st.id);
                const hostile = HOSTILE_FACTIONS[st.hostileFaction];
                const neutral = NEUTRAL_FACTIONS[st.neutralFaction];
                return (
                  <div
                    key={st.id}
                    className="pixel-panel-dark flex flex-col justify-between p-3.5"
                    style={{ borderColor: `${st.themeAccent}88` }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-black text-white">{st.name}</div>
                        <span
                          className="rounded-xs px-2 py-0.5 font-mono text-[10px] font-black"
                          style={{
                            backgroundColor: `${st.themeAccent}22`,
                            color: st.themeAccent,
                          }}
                        >
                          推荐战力 {st.recommendedPower} {cleared ? '· ✓ 已首通' : ''}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-300">{st.subtitle}</div>

                      <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                        <div className="rounded-xs border border-rose-500/35 bg-rose-950/25 p-2">
                          <div className="font-black text-rose-300">敌对：{hostile.name}</div>
                          <div className="mt-0.5 text-[10px] text-slate-300">Boss：{st.boss.name}</div>
                        </div>
                        <div className="rounded-xs border border-amber-400/35 bg-amber-950/25 p-2">
                          <div className="font-black text-amber-200">中立：{neutral.name}</div>
                          <div className="mt-0.5 text-[10px] text-slate-300">
                            {st.neutralUnitLabel}（友善助战 / 误伤反目）
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 text-[10px] text-slate-400">
                        Boss 绝招：<span className="text-rose-200">{st.boss.signatureMechanic}</span>
                      </div>
                      <div className="mt-1 text-[10px] text-cyan-300">
                        掉落池：{st.dropCompanies.slice(0, 6).join(' / ').toUpperCase()}
                        {st.dropCompanies.length > 6 ? ' / 全 14 大厂神话' : ''} 专属装备 +{' '}
                        {st.rewardShards} 锻造核心
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => launchDungeonStage(st)}
                      className="pixel-btn-amber mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-black cursor-pointer"
                    >
                      <Swords className="h-4 w-4" /> 进入实时动作地下城！
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: 14-AI-GIANT EQUIPMENT, ENHANCEMENT & FORGE */}
        {tab === 'armory' && (
          <div className="grid gap-3 lg:grid-cols-12">
            {/* Left 5 cols: 6-Slot Hero Paperdoll + Derived Stats + Active Set Bonuses */}
            <div className="space-y-2.5 lg:col-span-5">
              <div className="pixel-panel-dark p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PixelSpritePortrait character={playerSpriteId} size={42} animateWalk />
                    <div>
                      <div className="text-xs font-black" style={{ color: cls.accentColor }}>
                        {cls.name} · 战力 {profile.powerScore}
                      </div>
                      <div className="text-[10px] text-slate-400">{cls.archetype}</div>
                    </div>
                  </div>
                </div>

                {/* 6 Equipment Slots */}
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_SLOTS.map((slot) => {
                    const uid = store.equipped[slot];
                    const item = uid ? store.inventory.find((i) => i.uid === uid) : null;
                    const tpl = item ? EQUIPMENT_BY_ID[item.templateId] : null;
                    const rm = item ? GEAR_RARITY_META[item.rarity] : null;
                    const enchantCard = item?.enchantCardId ? SOUL_CARD_BY_ID[item.enchantCardId] : null;
                    return (
                      <div
                        key={slot}
                        className={`rounded-xs border p-2 text-[11px] ${
                          rm ? `${rm.borderClass} ${rm.bgClass}` : 'border-slate-700/70 bg-slate-950/60'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[9px] text-slate-400">
                          <span>{GEAR_SLOT_LABELS[slot]}</span>
                          {item && (
                            <button
                              type="button"
                              onClick={() => store.unequipSlot(slot)}
                              className="text-slate-400 hover:text-rose-300 cursor-pointer"
                            >
                              卸下
                            </button>
                          )}
                        </div>
                        {item && tpl && rm ? (
                          <div className="mt-0.5">
                            <div className="truncate font-black" style={{ color: rm.color }}>
                              {tpl.icon} {tpl.name}
                              {item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : ''}
                            </div>
                            <div className="truncate text-[9px] text-slate-300">
                              {tpl.companyBadge} · {tpl.traitName}
                            </div>
                            {enchantCard && (
                              <div
                                className="mt-1 truncate rounded-xs border px-1.5 py-0.5 text-[9px] font-black shadow-[0_0_8px_rgba(192,132,252,0.28)]"
                                style={{
                                  borderColor: `${enchantCard.accentColor}88`,
                                  backgroundColor: `${enchantCard.accentColor}1e`,
                                  color: enchantCard.accentColor,
                                }}
                                title={`${enchantCard.title}：${formatSoulStatsCompact(enchantCard.stats)}`}
                              >
                                ✨ 附魔：{enchantCard.name}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="mt-1 text-[10px] text-slate-500">空槽位</div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Derived Combat Stats */}
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-amber-300">
                    ATK {profile.atk}
                  </div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-sky-300">DEF {profile.def}</div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-emerald-300">
                    HP {profile.maxHp}
                  </div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-rose-300">
                    暴击 {profile.critPct}%
                  </div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-purple-300">
                    爆伤 {profile.critDmgPct}%
                  </div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-cyan-300">
                    冷却 -{profile.cdrPct}%
                  </div>
                </div>

                {/* Active Gear Skill & Company 2-Piece Set Bonuses */}
                {profile.activeGearSkill && (
                  <div className="mt-2 rounded-xs border border-emerald-400/45 bg-emerald-950/35 px-2.5 py-1.5 text-[10px]">
                    <span className="font-black text-emerald-300">
                      [H] 装备主动技 · {profile.activeGearSkill.name}：
                    </span>
                    <span className="text-slate-200">{profile.activeGearSkill.desc}</span>
                  </div>
                )}

                {profile.activeSetBonuses.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {profile.activeSetBonuses.map((sb) => (
                      <div
                        key={sb.companyId}
                        className="rounded-xs border border-amber-400/50 bg-amber-950/35 px-2 py-1 text-[10px]"
                      >
                        <span className="font-black" style={{ color: sb.accentColor }}>
                          ✦ {sb.setName}：
                        </span>
                        <span className="text-amber-100">{sb.bonus2Desc}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Compact 14-Giant Soul Enchant Card Vault */}
                <div className="mt-2.5 rounded-xs border border-fuchsia-400/45 bg-fuchsia-950/25 p-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-black text-fuchsia-200">
                      <Gem className="h-3.5 w-3.5 text-fuchsia-300" />
                      <span>✨ 14大厂灵魂附魔卡库</span>
                      <span className="rounded bg-fuchsia-500/25 px-1.5 py-0.5 font-mono text-[9px] text-amber-200">
                        已收集 {collectedCardSpecies}/14 种
                      </span>
                      <span className="font-mono text-[9px] text-cyan-200">
                        空闲 {totalSpareCards} 张
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSoulLibraryOpen((v) => !v)}
                      className="text-[10px] font-bold text-fuchsia-300 hover:text-white cursor-pointer"
                    >
                      {soulLibraryOpen ? '收起图鉴 ▲' : '查看全部 14 张 ▼'}
                    </button>
                  </div>

                  {!soulLibraryOpen ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {ownedSpareCardsList.length > 0 ? (
                        ownedSpareCardsList.map(({ card, count }) => (
                          <span
                            key={card.id}
                            className="rounded-xs border px-1.5 py-0.5 text-[9px] font-bold"
                            style={{
                              borderColor: `${card.accentColor}66`,
                              backgroundColor: `${card.accentColor}1a`,
                              color: card.accentColor,
                            }}
                            title={`${card.title}（${formatSoulStatsCompact(card.stats)}）`}
                          >
                            {card.icon} {card.name} ×{count}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          当前无空闲附魔卡（已镶嵌卡可在右侧卸下，或挑战无尽高塔必掉新卡！）
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 grid max-h-40 grid-cols-2 gap-1 overflow-y-auto pr-0.5">
                      {SOUL_ENCHANT_CARDS.map((card) => {
                        const spare = ownedSoulCards[card.id] ?? 0;
                        const socketedCount = store.inventory.filter(
                          (item) => item.enchantCardId === card.id
                        ).length;
                        const ownedAny = spare > 0 || socketedCount > 0;
                        const srm = SOUL_RARITY_META[card.rarity];
                        return (
                          <div
                            key={card.id}
                            className={`rounded-xs border px-1.5 py-1 text-[9px] ${
                              ownedAny
                                ? 'border-fuchsia-400/45 bg-slate-950/80'
                                : 'border-slate-800 bg-slate-950/40 opacity-55'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 font-black">
                              <span
                                className="truncate"
                                style={{ color: ownedAny ? card.accentColor : '#94a3b8' }}
                              >
                                {card.icon} {card.name}
                              </span>
                              <span
                                className="shrink-0 rounded px-1 font-mono text-[8px]"
                                style={{ backgroundColor: srm.badgeBg, color: srm.color }}
                              >
                                {srm.label}
                              </span>
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[8px] text-cyan-200/90">
                              {formatSoulStatsCompact(card.stats)}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between text-[8px] text-slate-400">
                              <span className="truncate">{card.loreTag}</span>
                              <span className="shrink-0 font-mono text-amber-200">
                                {spare > 0 ? `空闲×${spare}` : ''}
                                {socketedCount > 0 ? ` 嵌×${socketedCount}` : ''}
                                {!ownedAny ? '未获取' : ''}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right 7 cols: Bag (Equip/Enhance/Reforge/Enchant/Dismantle) OR 14-Giant Forge */}
            <div className="lg:col-span-7">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setArmorySub('bag')}
                    className={`px-2.5 py-1 text-xs font-black cursor-pointer ${
                      armorySub === 'bag' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    🎒 装备背包 ({store.inventory.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setArmorySub('forge')}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs font-black cursor-pointer ${
                      armorySub === 'forge' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <Hammer className="h-3.5 w-3.5" /> 14 大厂定向锻造台 (28 件)
                  </button>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="rounded bg-fuchsia-500/20 px-1.5 py-0.5 font-bold text-fuchsia-200">
                    💎 灵魂卡 {collectedCardSpecies}/14 种
                  </span>
                  <span className="text-cyan-300">核心：{store.forgeShards}</span>
                </div>
              </div>

              {armorySub === 'bag' ? (
                <div className="grid max-h-[56vh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {store.inventory.map((item) => {
                    const tpl = EQUIPMENT_BY_ID[item.templateId];
                    if (!tpl) return null;
                    const rm = GEAR_RARITY_META[item.rarity];
                    const st = computeItemEffectiveStats(item);
                    const isEquipped = equippedSet.has(item.uid);
                    const enhanceCost = 25 + item.enhanceLevel * 22;
                    const enchantCard = item.enchantCardId ? SOUL_CARD_BY_ID[item.enchantCardId] : null;
                    const isDrawerOpen = enchantDrawerUid === item.uid;
                    return (
                      <div
                        key={item.uid}
                        className={`flex flex-col justify-between rounded-xs border p-2.5 text-xs ${rm.borderClass} ${rm.bgClass}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-black" style={{ color: rm.color }}>
                              {tpl.icon} [{rm.label}] {tpl.name}
                              {item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : ''}
                            </span>
                            <span className="shrink-0 rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-slate-300">
                              {tpl.companyBadge} · {GEAR_SLOT_LABELS[tpl.slot]}
                            </span>
                          </div>
                          <div className="mt-1 text-[10px] text-slate-300">
                            特性「{tpl.traitName}」：{tpl.traitDesc}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] text-cyan-200">
                            {st.atk > 0 && <span>ATK+{st.atk}</span>}
                            {st.def > 0 && <span>DEF+{st.def}</span>}
                            {st.maxHp > 0 && <span>HP+{st.maxHp}</span>}
                            {st.maxMp > 0 && <span>MP+{st.maxMp}</span>}
                            {st.critPct > 0 && <span>暴+{st.critPct}%</span>}
                            {st.critDmgPct > 0 && <span>爆伤+{st.critDmgPct}%</span>}
                            {st.cdrPct > 0 && <span>CD-{st.cdrPct}%</span>}
                            {st.speedPct > 0 && <span>速+{st.speedPct}%</span>}
                            {st.mpSavePct > 0 && <span>省蓝-{st.mpSavePct}%</span>}
                            {st.lifestealPct > 0 && <span>吸血+{st.lifestealPct}%</span>}
                          </div>
                          {item.bonusTrait && (
                            <div className="mt-0.5 text-[10px] text-amber-200">
                              ✦ 附加词条：{item.bonusTrait.label} +{item.bonusTrait.value}
                            </div>
                          )}
                          {enchantCard && (
                            <div
                              className="mt-1 inline-flex max-w-full flex-wrap items-center gap-1 rounded-xs border px-2 py-0.5 text-[10px] font-black shadow-[0_0_10px_rgba(232,121,249,0.28)]"
                              style={{
                                borderColor: `${enchantCard.accentColor}99`,
                                backgroundColor: `${enchantCard.accentColor}22`,
                                color: enchantCard.accentColor,
                              }}
                            >
                              <span>✨ 附魔：{enchantCard.name}</span>
                              <span className="font-mono text-[9px] text-slate-100/90">
                                ({formatSoulStatsCompact(enchantCard.stats)})
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Two-row compact action bar (zero clipping at 1280x720) */}
                        <div className="mt-2 space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                store.equipItem(item.uid);
                                showToast(`已装备 ${tpl.name}`);
                              }}
                              disabled={isEquipped}
                              className={`flex-1 py-1 text-[10px] font-black cursor-pointer ${
                                isEquipped ? 'pixel-btn text-emerald-300' : 'pixel-btn-cyan'
                              }`}
                            >
                              {isEquipped ? '✓ 已穿戴' : '穿戴'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const r = store.enhanceItem(item.uid);
                                showToast(r.msg);
                              }}
                              className="pixel-btn-amber flex items-center gap-0.5 px-2 py-1 text-[10px] font-black cursor-pointer"
                              title={`消耗 ${enhanceCost} 锻造核心强化至 +${item.enhanceLevel + 1}`}
                            >
                              <Flame className="h-3 w-3" /> +{item.enhanceLevel + 1} ({enhanceCost})
                            </button>
                            {!isEquipped && (
                              <button
                                type="button"
                                onClick={() => {
                                  const r = store.dismantleItem(item.uid);
                                  if (r.ok) {
                                    if (enchantDrawerUid === item.uid) setEnchantDrawerUid(null);
                                    showToast(`已分解，获得 +${r.shardsGained} 锻造核心`);
                                  }
                                }}
                                title="分解换取锻造核心（已附魔灵魂卡将自动返还）"
                                className="pixel-btn p-1 text-slate-400 hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const r = store.reforgeItemTrait(item.uid);
                                if (r.ok) pixelSfx.reforgeSparkle();
                                showToast(r.msg);
                              }}
                              className="pixel-btn flex flex-1 items-center justify-center gap-1 py-1 text-[10px] font-black text-amber-200 hover:text-white cursor-pointer"
                              title="消耗 30 锻造核心重洗高阶深渊词条（必换新属性！）"
                            >
                              <RefreshCw className="h-3 w-3" /> 洗炼词条 (30核)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEnchantDrawerUid((cur) => (cur === item.uid ? null : item.uid))
                              }
                              className={`flex flex-1 items-center justify-center gap-1 py-1 text-[10px] font-black cursor-pointer ${
                                isDrawerOpen
                                  ? 'pixel-btn-cyan'
                                  : enchantCard
                                    ? 'pixel-btn border-fuchsia-400/70 text-fuchsia-200'
                                    : 'pixel-btn text-fuchsia-200 hover:text-white'
                              }`}
                            >
                              <Gem className="h-3 w-3" /> {isDrawerOpen ? '收起附魔' : '💎 灵魂附魔'}
                            </button>
                          </div>

                          {/* Inline Soul Enchant Socketing Drawer */}
                          {isDrawerOpen && (
                            <div className="rounded-xs border border-fuchsia-400/55 bg-slate-950/90 p-2 text-[10px]">
                              <div className="flex items-center justify-between gap-1 border-b border-slate-800 pb-1">
                                <span className="font-black text-fuchsia-200">💎 14大厂灵魂附魔台</span>
                                {enchantCard && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const r = store.unsocketSoulCard(item.uid);
                                      showToast(r.msg);
                                    }}
                                    className="rounded border border-rose-400/50 bg-rose-950/50 px-1.5 py-0.5 text-[9px] font-black text-rose-200 hover:bg-rose-900/60 cursor-pointer"
                                  >
                                    卸下返还
                                  </button>
                                )}
                              </div>

                              {enchantCard && (
                                <div className="mt-1 text-[9px] text-slate-300">
                                  当前附魔：
                                  <span
                                    className="font-black"
                                    style={{ color: enchantCard.accentColor }}
                                  >
                                    {enchantCard.icon} {enchantCard.name}
                                  </span>
                                </div>
                              )}

                              {ownedSpareCardsList.length === 0 ? (
                                <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px] text-slate-400">
                                  <span>暂无空闲灵魂卡，通关无尽高塔必掉！</span>
                                  <button
                                    type="button"
                                    onClick={() => setTab('dungeons')}
                                    className="shrink-0 rounded border border-purple-400/50 bg-purple-950/60 px-1.5 py-0.5 font-bold text-purple-200 hover:text-white cursor-pointer"
                                  >
                                    去刷高塔
                                  </button>
                                </div>
                              ) : (
                                <div className="mt-1.5 max-h-32 space-y-1 overflow-y-auto pr-0.5">
                                  {ownedSpareCardsList.map(({ card, count }) => {
                                    const isSame = item.enchantCardId === card.id;
                                    const srm = SOUL_RARITY_META[card.rarity];
                                    return (
                                      <div
                                        key={card.id}
                                        className="flex items-center justify-between gap-1.5 rounded-xs border border-slate-800 bg-slate-900/85 px-1.5 py-1"
                                      >
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1 truncate font-black">
                                            <span style={{ color: card.accentColor }}>
                                              {card.icon} {card.name}
                                            </span>
                                            <span
                                              className="rounded px-1 text-[8px]"
                                              style={{
                                                backgroundColor: srm.badgeBg,
                                                color: srm.color,
                                              }}
                                            >
                                              {srm.label}
                                            </span>
                                            <span className="font-mono text-[9px] text-slate-300">
                                              ×{count}
                                            </span>
                                          </div>
                                          <div className="truncate font-mono text-[9px] text-cyan-200">
                                            {formatSoulStatsCompact(card.stats)}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          disabled={isSame}
                                          onClick={() => {
                                            const r = store.socketSoulCard(item.uid, card.id);
                                            if (r.ok) pixelSfx.reforgeSparkle();
                                            showToast(r.msg);
                                          }}
                                          className="pixel-btn-amber shrink-0 px-2 py-0.5 text-[9px] font-black disabled:opacity-40 cursor-pointer"
                                        >
                                          {isSame ? '已镶嵌' : enchantCard ? '替换' : '镶嵌'}
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid max-h-[56vh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {EQUIPMENT_CATALOG.map((tpl) => {
                    const rm = GEAR_RARITY_META[tpl.defaultRarity];
                    return (
                      <div
                        key={tpl.id}
                        className={`flex flex-col justify-between rounded-xs border p-2.5 text-xs ${rm.borderClass} ${rm.bgClass}`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-black" style={{ color: rm.color }}>
                              {tpl.icon} [{rm.label}] {tpl.name}
                            </span>
                            <span className="text-[10px] font-bold text-slate-300">
                              {tpl.companyBadge}
                            </span>
                          </div>
                          <div className="mt-1 text-[10px] text-slate-300">{tpl.lore}</div>
                          <div className="mt-1 text-[10px] text-amber-200">
                            特性：{tpl.traitName} · {GEAR_SLOT_LABELS[tpl.slot]}
                          </div>
                          {tpl.activeSkill && (
                            <div className="mt-0.5 text-[10px] text-emerald-300">
                              ✦ 装备技能：{tpl.activeSkill.name}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const r = store.forgeEquipment(tpl.id);
                            showToast(r.msg);
                          }}
                          className="pixel-btn-amber mt-2 flex items-center justify-center gap-1 py-1 text-[10px] font-black cursor-pointer"
                        >
                          <Hammer className="h-3 w-3" /> 定向锻造（{tpl.forgeShardsCost} 核心）
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: 4 AI PROFESSIONS & 16 SKILLS */}
        {tab === 'classes' && (
          <div className="grid gap-3 md:grid-cols-2">
            {ALL_RPG_CLASS_LIST.map((c) => {
              const active = store.classId === c.id;
              return (
                <div
                  key={c.id}
                  className={`flex flex-col justify-between rounded-xs border-2 p-3.5 ${
                    active
                      ? 'border-amber-400 bg-slate-900/90 shadow-lg'
                      : 'border-slate-700/80 bg-slate-950/75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-base font-black" style={{ color: c.accentColor }}>
                          {c.name}
                        </span>
                        <span className="ml-2 font-mono text-[10px] text-slate-400">{c.enTitle}</span>
                      </div>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                        {c.roleTag}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{c.summary}</p>
                    <div className="mt-2 rounded-xs bg-slate-950/80 px-2.5 py-1.5 text-[11px]">
                      <span className="font-black text-amber-300">被动 · {c.passiveName}：</span>
                      <span className="text-slate-200">{c.passiveDesc}</span>
                    </div>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {c.skills.map((sk) => (
                        <div
                          key={sk.id}
                          className="rounded-xs border border-slate-800 bg-slate-950/70 p-2 text-[10px]"
                        >
                          <div className="flex items-center justify-between font-black">
                            <span style={{ color: sk.accentColor }}>
                              [{sk.key}] {sk.name}
                            </span>
                            <span className="font-mono text-slate-400">
                              {sk.cooldownSec}s / {sk.mpCost}MP
                            </span>
                          </div>
                          <div className="mt-0.5 text-slate-300">{sk.subtitle}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      store.setClass(c.id);
                      showToast(`✨ 已切换职业为「${c.name}」！`);
                    }}
                    disabled={active}
                    className={`mt-3 w-full py-1.5 text-xs font-black cursor-pointer ${
                      active ? 'pixel-btn text-emerald-300' : 'pixel-btn-cyan'
                    }`}
                  >
                    {active ? '✓ 当前出战职业' : `切换为 ${c.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: NEUTRAL & HOSTILE FACTIONS */}
        {tab === 'factions' && (
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-amber-300">
                <Users className="h-4 w-4" /> 三大中立阵营（冷淡 → 友善助战 → 尊敬 → 崇拜领神话神装）
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {(Object.keys(NEUTRAL_FACTIONS) as NeutralFactionId[]).map((fid) => {
                  const def = NEUTRAL_FACTIONS[fid];
                  const rep = store.factionRep[fid] ?? 0;
                  const st = getFactionStanding(rep);
                  const claimed = store.claimedExaltedFactions.includes(fid);
                  const pct = Math.max(0, Math.min(100, (rep / 500) * 100));
                  return (
                    <div key={fid} className="pixel-panel-dark flex flex-col justify-between p-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black" style={{ color: def.accentColor }}>
                            {def.name}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-black"
                            style={{ backgroundColor: `${st.color}22`, color: st.color }}
                          >
                            {st.label} ({rep}/500)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-xs bg-slate-950">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: st.color }}
                          />
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                          {def.description}
                        </p>
                        <div className="mt-1.5 text-[10px] text-amber-200">{def.exaltedRewardDesc}</div>
                      </div>
                      <div className="mt-3 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const r = store.donateShardsToFaction(fid);
                            showToast(r.msg);
                          }}
                          className="pixel-btn-cyan flex-1 py-1 text-[10px] font-black cursor-pointer"
                        >
                          捐赠 40 核心 (+65声望)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const r = store.claimExaltedReward(fid);
                            showToast(r.msg);
                          }}
                          disabled={claimed || rep < 500}
                          className="pixel-btn-amber px-2.5 py-1 text-[10px] font-black disabled:opacity-45 cursor-pointer"
                        >
                          {claimed ? '已领' : '领神装'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-rose-300">
                <Shield className="h-4 w-4" /> 三大敌对黑产与失控势力档案
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {Object.values(HOSTILE_FACTIONS).map((hf) => (
                  <div
                    key={hf.id}
                    className="rounded-xs border border-rose-500/40 bg-rose-950/20 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black" style={{ color: hf.accentColor }}>
                        {hf.name}
                      </span>
                      <span className="text-[10px] text-rose-200">{hf.tagline}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{hf.description}</p>
                    <div className="mt-2 text-[10px] text-amber-200">
                      <Zap className="mr-1 inline h-3 w-3" />
                      首领 Boss：{hf.bossName}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">爪牙：{hf.mobs.join(' · ')}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
