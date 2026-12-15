import React from 'react';
import { Flame, Hammer, Shield, Swords, Trash2, Users, X, Zap } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  computeItemEffectiveStats,
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  GEAR_RARITY_META,
  GEAR_SLOT_LABELS,
  type GearSlot,
} from '@/engine/combat/equipmentCatalog';
import {
  DUNGEON_STAGES,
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
import { DungeonCombatArena } from './DungeonCombatArena';

interface DungeonAndGearHubModalProps {
  open: boolean;
  initialTab?: 'dungeons' | 'armory' | 'classes' | 'factions';
  onClose: () => void;
}

const ALL_SLOTS: GearSlot[] = ['weapon', 'core', 'armor', 'boots', 'accessory', 'emblem'];

export const DungeonAndGearHubModal: React.FC<DungeonAndGearHubModalProps> = ({
  open,
  initialTab = 'dungeons',
  onClose,
}) => {
  const store = useRpgCombatStore();
  const [tab, setTab] = React.useState<'dungeons' | 'armory' | 'classes' | 'factions'>(initialTab);
  const [armorySub, setArmorySub] = React.useState<'bag' | 'forge'>('bag');
  const [activeDungeon, setActiveDungeon] = React.useState<DungeonStageDef | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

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

  if (!open) return null;

  if (activeDungeon) {
    return (
      <DungeonCombatArena
        stage={activeDungeon}
        onExit={() => setActiveDungeon(null)}
        onOpenArmory={() => {
          setActiveDungeon(null);
          setTab('armory');
        }}
      />
    );
  }

  const cls = RPG_CLASSES[store.classId];
  const playerSpriteId = getOutfitDef(getActiveOutfitId()).spriteId;
  const equippedSet = new Set(Object.values(store.equipped).filter(Boolean));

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
                      ATK {profile.atk} / DEF {profile.def} / HP {profile.maxHp} / 暴击{' '}
                      {profile.critPct}%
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
                已通关 {store.clearedDungeonIds.length}/4 · 最高连击 {store.highestCombo} HIT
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
                          <div className="mt-0.5 text-[10px] text-slate-300">
                            Boss：{st.boss.name}
                          </div>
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
                      onClick={() => setActiveDungeon(st)}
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
                            <div className="text-[9px] text-slate-300">
                              {tpl.companyBadge} · {tpl.traitName}
                            </div>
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
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-amber-300">ATK {profile.atk}</div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-sky-300">DEF {profile.def}</div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-emerald-300">HP {profile.maxHp}</div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-rose-300">暴击 {profile.critPct}%</div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-purple-300">爆伤 {profile.critDmgPct}%</div>
                  <div className="rounded bg-slate-950/75 px-2 py-1 text-cyan-300">冷却 -{profile.cdrPct}%</div>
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
              </div>
            </div>

            {/* Right 7 cols: Bag (Equip/Enhance/Dismantle) OR 14-Giant Forge */}
            <div className="lg:col-span-7">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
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
                <span className="font-mono text-[11px] text-cyan-300">
                  核心：{store.forgeShards}
                </span>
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
                            <span className="rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-slate-300">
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
                            {st.cdrPct > 0 && <span>CD-{st.cdrPct}%</span>}
                            {st.speedPct > 0 && <span>速+{st.speedPct}%</span>}
                          </div>
                          {item.bonusTrait && (
                            <div className="mt-0.5 text-[10px] text-amber-200">
                              ✦ 附加词条：{item.bonusTrait.label} +{item.bonusTrait.value}
                            </div>
                          )}
                        </div>

                        <div className="mt-2 flex items-center gap-1.5">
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
                                if (r.ok) showToast(`已分解，获得 +${r.shardsGained} 锻造核心`);
                              }}
                              title="分解换取锻造核心"
                              className="pixel-btn p-1 text-slate-400 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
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
                        <span className="ml-2 font-mono text-[10px] text-slate-400">
                          {c.enTitle}
                        </span>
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
                        <div className="mt-1.5 text-[10px] text-amber-200">
                          {def.exaltedRewardDesc}
                        </div>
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
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      爪牙：{hf.mobs.join(' · ')}
                    </div>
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
