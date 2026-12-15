import React from 'react';
import { ArrowRight, Award, Radio, Shield, Sparkles, Swords, X } from 'lucide-react';
import {
  getCurrentBgmTrack,
  pixelSfx,
  setBgmTrack,
  type BgmTrackId,
} from '@/engine/audio/pixelSfx';
import { getActiveOutfitId, getOutfitDef } from '@/engine/game/playerWardrobe';
import type { CharacterSpriteId } from '@/engine/game/types';
import { getCachedImageAsset, preloadImageAsset } from '@/engine/world/assetPreloader';
import { RPG_H, RPG_W } from '@/engine/world/rpgSceneRenderer';
import {
  advanceToNextRoomIfReady,
  collectNearbyLoot,
  createCombatSession,
  renderCombatArenaFrame,
  stepCombatSimulation,
  triggerBasicAttack,
  triggerClassSkill,
  triggerDodgeDash,
  triggerEquippedGearSkill,
  triggerFactionAllyStrike,
  type CombatArtAssets,
  type CombatSessionState,
  type StyleRank,
} from '@/engine/combat/actionCombatEngine';
import {
  EQUIPMENT_BY_ID,
  GEAR_RARITY_META,
  rollSoulCardDrop,
  type OwnedGearItem,
  type SoulEnchantCardDef,
} from '@/engine/combat/equipmentCatalog';
import {
  getFactionStanding,
  NEUTRAL_FACTIONS,
  type DungeonStageDef,
} from '@/engine/combat/factionsAndDungeons';
import { RPG_CLASSES, type SkillSlotKey } from '@/engine/combat/rpgClasses';
import { computeHeroCombatProfile, useRpgCombatStore } from '@/engine/combat/rpgCombatStore';
import { useGameStore } from '@/store/gameStore';

interface DungeonCombatArenaProps {
  stage: DungeonStageDef;
  onExit: () => void;
  onOpenArmory: () => void;
}

export const DungeonCombatArena: React.FC<DungeonCombatArenaProps> = ({
  stage,
  onExit,
  onOpenArmory,
}) => {
  const combatState = useRpgCombatStore();
  const profile = React.useMemo(
    () =>
      computeHeroCombatProfile({
        classId: combatState.classId,
        inventory: combatState.inventory,
        equipped: combatState.equipped,
      }),
    [combatState.classId, combatState.inventory, combatState.equipped]
  );

  const neutralRep = combatState.factionRep[stage.neutralFaction] ?? 0;
  const standing = getFactionStanding(neutralRep);
  const neutralFriendly = standing.standing === 'friendly' || standing.standing === 'honored' || standing.standing === 'exalted';

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const sessionRef = React.useRef<CombatSessionState>(
    createCombatSession(stage, profile, neutralFriendly)
  );
  const keysRef = React.useRef({ left: false, right: false, up: false, down: false });
  const spritesRef = React.useRef<Partial<Record<CharacterSpriteId, HTMLImageElement>>>({});
  const combatArtRef = React.useRef<CombatArtAssets>({});
  const playerSpriteId = React.useMemo(() => getOutfitDef(getActiveOutfitId()).spriteId, []);
  const recordedRef = React.useRef(false);
  const activeCombatTrackRef = React.useRef<BgmTrackId>('combat_dungeon');
  const bossBreakPlayedRef = React.useRef(false);

  // Switch seamlessly into procedural 8-bit DNF combat rock BGM & restore overworld track on exit
  React.useEffect(() => {
    const prevTrack = getCurrentBgmTrack();
    activeCombatTrackRef.current = 'combat_dungeon';
    setBgmTrack('combat_dungeon');
    return () => {
      setBgmTrack(prevTrack);
    };
  }, []);

  const [hud, setHud] = React.useState({
    hp: profile.maxHp,
    maxHp: profile.maxHp,
    mp: profile.maxMp,
    maxMp: profile.maxMp,
    shield: 0,
    phase: 'fighting' as 'fighting' | 'victory' | 'defeat',
    room: 1,
    totalRooms: stage.waves.length + 1,
    goGateOpen: false,
    styleRank: 'D' as StyleRank,
    neutralProvoked: false,
    kills: 0,
    maxCombo: 0,
    lootCount: 0,
    cds: { U: 0, I: 0, O: 0, L: 0, K: 0, H: 0, R: 0 },
  });
  const [resultLoot, setResultLoot] = React.useState<OwnedGearItem[]>([]);
  const [resultSoulCard, setResultSoulCard] = React.useState<SoulEnchantCardDef | null>(null);
  const [repDeltaSummary, setRepDeltaSummary] = React.useState(0);

  // Preload player sprite + studio 32-bit combat arena backdrop & mob/boss sprites (WebP-first)
  React.useEffect(() => {
    let alive = true;
    const key = `/sprites/${playerSpriteId}_walk_side2.png`;
    const cached = getCachedImageAsset(key);
    if (cached) {
      spritesRef.current[playerSpriteId] = cached;
    } else {
      void preloadImageAsset(key, false).then((img) => {
        if (alive && img) spritesRef.current[playerSpriteId] = img;
      });
    }

    const artEntries: Array<[keyof CombatArtAssets, string]> = [
      ['bg', '/combat/dungeon_bg_abyss.png'],
      ['bg_mine', '/combat/dungeon_bg_mine.png'],
      ['bg_library', '/combat/dungeon_bg_library.png'],
      ['bg_abyss', '/combat/dungeon_bg_abyss.png'],
      ['bg_tower', '/combat/dungeon_bg_tower.png'],
      ['mob_miner_mech', '/combat/mob_miner_mech.png'],
      ['mob_hallucination_mage', '/combat/mob_hallucination_mage.png'],
      ['mob_neutral_drone', '/combat/mob_neutral_drone.png'],
      ['boss_oom_behemoth', '/combat/boss_oom_behemoth.png'],
      ['boss_hallucination_lord', '/combat/boss_hallucination_lord.png'],
      ['boss_paperclip_god', '/combat/boss_paperclip_god.png'],
      ['boss_singularity_mecha', '/combat/boss_singularity_mecha.png'],
    ];
    artEntries.forEach(([slot, path]) => {
      const hit = getCachedImageAsset(path);
      if (hit) {
        combatArtRef.current[slot] = hit;
        return;
      }
      void preloadImageAsset(path, true).then((img) => {
        if (alive && img) combatArtRef.current[slot] = img;
      });
    });

    return () => {
      alive = false;
    };
  }, [playerSpriteId]);

  // Keyboard bindings: WASD + J (Attack) + K (Dodge) + U/I/O/L (Skills) + H (Gear Skill) + E (Loot)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        onExit();
        return;
      }
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = true;
      else if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = true;
      else if (k === 'w' || e.key === 'ArrowUp') keysRef.current.up = true;
      else if (k === 's' || e.key === 'ArrowDown') keysRef.current.down = true;
      else if (k === 'j' || e.key === ' ') {
        e.preventDefault();
        triggerBasicAttack(sessionRef.current);
        pixelSfx.slash(sessionRef.current.lastComboStep);
      } else if (k === 'k' || k === 'shift') {
        e.preventDefault();
        triggerDodgeDash(sessionRef.current);
        pixelSfx.door();
      } else if (k === 'u' || k === 'i' || k === 'o' || k === 'l') {
        e.preventDefault();
        const fired = triggerClassSkill(sessionRef.current, k.toUpperCase() as SkillSlotKey);
        if (fired) {
          if (k === 'l') pixelSfx.heavyCrit();
          else pixelSfx.slash(2);
        }
      } else if (k === 'h') {
        e.preventDefault();
        const fired = triggerEquippedGearSkill(sessionRef.current);
        if (fired) pixelSfx.heavyCrit();
      } else if (k === 'r') {
        e.preventDefault();
        const fired = triggerFactionAllyStrike(sessionRef.current);
        if (fired) pixelSfx.allyStrike();
      } else if (k === 'f') {
        if (sessionRef.current.goGateOpen) {
          e.preventDefault();
          if (advanceToNextRoomIfReady(sessionRef.current)) pixelSfx.portalWarp();
        }
      } else if (k === 'e') {
        e.preventDefault();
        const picked = collectNearbyLoot(sessionRef.current, 160);
        if (picked > 0) {
          pixelSfx.coin();
        } else if (sessionRef.current.goGateOpen && sessionRef.current.lootBeacons.length === 0) {
          if (advanceToNextRoomIfReady(sessionRef.current)) pixelSfx.portalWarp();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = false;
      else if (k === 'w' || e.key === 'ArrowUp') keysRef.current.up = false;
      else if (k === 's' || e.key === 'ArrowDown') keysRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onExit]);

  // 60 FPS Combat Loop
  React.useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = sessionRef.current;

      stepCombatSimulation(s, dt, keysRef.current);

      // Dynamic Combat Music State Machine (Dungeon 138 BPM -> Boss 162 BPM -> Phase-2 Enrage 176 BPM!)
      const activeBoss = s.units.find((u) => u.kind === 'boss' && u.hp > 0);
      if (s.phase === 'fighting') {
        const desiredTrack: BgmTrackId = activeBoss
          ? activeBoss.bossPhase === 2
            ? 'combat_boss_p2'
            : 'combat_boss'
          : 'combat_dungeon';
        if (desiredTrack !== activeCombatTrackRef.current) {
          activeCombatTrackRef.current = desiredTrack;
          setBgmTrack(desiredTrack);
        }
        if (activeBoss && (activeBoss.bossBreakSec ?? 0) > 2.3 && !bossBreakPlayedRef.current) {
          bossBreakPlayedRef.current = true;
          pixelSfx.bossBreak();
        } else if (!activeBoss || (activeBoss.bossBreakSec ?? 0) <= 0.1) {
          bossBreakPlayedRef.current = false;
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          renderCombatArenaFrame(ctx, s, spritesRef.current, playerSpriteId, now, combatArtRef.current);
        }
      }

      if (s.phase !== 'fighting' && !recordedRef.current) {
        recordedRef.current = true;
        const victory = s.phase === 'victory';
        const protectedNeutralBonus = victory && s.neutralProvokedCount === 0 ? 40 : 0;
        const repDelta =
          (victory ? stage.rewardFactionRep : 10) +
          protectedNeutralBonus -
          s.neutralProvokedCount * 35;
        const shardsGained = victory ? stage.rewardShards : Math.round(stage.rewardShards * 0.25);
        const droppedCard =
          victory && (stage.spireFloor || Math.random() < 0.6)
            ? rollSoulCardDrop(stage.dropCompanies)
            : null;

        setResultLoot([...s.collectedLoot]);
        setResultSoulCard(droppedCard);
        setRepDeltaSummary(repDelta);

        useRpgCombatStore.getState().recordDungeonResult({
          dungeonId: stage.id,
          victory,
          kills: s.kills,
          maxCombo: s.maxCombo,
          shardsGained,
          faction: stage.neutralFaction,
          repDelta,
          loot: s.collectedLoot,
          spireFloor: stage.spireFloor,
          soulCardDropId: droppedCard?.id,
        });
        if (victory) {
          pixelSfx.levelUp();
          useGameStore.setState((gs) => ({
            computeCredits: gs.computeCredits + stage.rewardCredits,
            toastMessage: `⚔️ 通关「${stage.name}」！+${stage.rewardCredits}⚡ · +${shardsGained} 锻造核心 · 掉落 ${s.collectedLoot.length} 件装备${droppedCard ? ` · 💎 灵魂卡「${droppedCard.name}」` : ''}`,
          }));
        }
      }

      if (now - lastHudSync > 85 || s.phase !== 'fighting') {
        lastHudSync = now;
        setHud({
          hp: Math.round(s.hp),
          maxHp: s.maxHp,
          mp: Math.round(s.mp),
          maxMp: s.maxMp,
          shield: Math.round(s.shield),
          phase: s.phase,
          room: Math.min(stage.waves.length + 1, s.roomIndex + 1),
          totalRooms: stage.waves.length + 1,
          goGateOpen: s.goGateOpen,
          styleRank: s.styleRank,
          neutralProvoked: s.neutralProvokedCount > 0,
          kills: s.kills,
          maxCombo: s.maxCombo,
          lootCount: s.collectedLoot.length,
          cds: {
            U: Number(s.skillCds.U.toFixed(1)),
            I: Number(s.skillCds.I.toFixed(1)),
            O: Number(s.skillCds.O.toFixed(1)),
            L: Number(s.skillCds.L.toFixed(1)),
            K: Number(s.dashCd.toFixed(1)),
            H: Number(s.gearSkillCd.toFixed(1)),
            R: Number(s.allyStrikeCd.toFixed(1)),
          },
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playerSpriteId, stage]);

  const cls = RPG_CLASSES[profile.classId];

  const handleRestart = () => {
    recordedRef.current = false;
    setResultLoot([]);
    setResultSoulCard(null);
    sessionRef.current = createCombatSession(stage, profile, neutralFriendly);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#050812]">
      {/* Top Combat HUD */}
      <div className="rpg-hud-glass flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 px-3 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black" style={{ color: cls.accentColor }}>
                {cls.name}
              </span>
              <span className="rounded-xs bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                战力 {profile.powerScore}
              </span>
              <span className="text-[11px] font-bold text-slate-300">{stage.name}</span>
              {stage.spireModifierName && (
                <span className="rounded-xs border border-fuchsia-400/50 bg-fuchsia-950/60 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-200">
                  🌌 {stage.spireModifierName}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-rose-300">HP</span>
                <div className="h-2.5 w-32 overflow-hidden rounded-xs border border-slate-600 bg-slate-950">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-emerald-400 transition-all"
                    style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-white">
                  {hud.hp}/{hud.maxHp}
                  {hud.shield > 0 && <span className="ml-1 text-amber-300">(+{hud.shield}盾)</span>}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-sky-300">MP</span>
                <div className="h-2.5 w-24 overflow-hidden rounded-xs border border-slate-600 bg-slate-950">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all"
                    style={{ width: `${Math.max(0, (hud.mp / hud.maxMp) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-cyan-200">
                  {hud.mp}/{hud.maxMp}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-xs border border-slate-700 bg-slate-900/80 px-2 py-1 font-mono text-[11px] text-amber-200">
            {hud.room >= hud.totalRooms ? 'BOSS 房' : `房间 ${hud.room}/${hud.totalRooms}`} · 评价{' '}
            <b className="text-rose-300">{hud.styleRank}</b> · 击杀 {hud.kills} · 掉落 {hud.lootCount}
          </span>
          {profile.activeSetBonuses.length > 0 && (
            <span className="hidden rounded-xs border border-emerald-400/40 bg-emerald-950/45 px-2 py-1 text-[10px] font-bold text-emerald-200 lg:inline">
              套装激活：{profile.activeSetBonuses.map((b) => b.setName).join(' · ')}
            </span>
          )}
          <span className="hidden rounded-xs border border-amber-400/35 bg-amber-950/35 px-2 py-1 text-[10px] text-amber-200 md:inline">
            中立：{NEUTRAL_FACTIONS[stage.neutralFaction].name} ({standing.label})
          </span>
          <button
            type="button"
            onClick={onExit}
            className="pixel-btn flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> 撤出副本
          </button>
        </div>
      </div>

      {/* Live 60 FPS DNF Action Canvas */}
      <div className="relative flex-1 overflow-hidden bg-[#060913]">
        <canvas
          ref={canvasRef}
          data-combat-canvas="true"
          width={RPG_W}
          height={RPG_H}
          className="pixelated mx-auto block h-full w-full object-contain"
        />

        {/* DNF Room Clear GO ➔ Quick Transition Pill (also walkable via right portal!) */}
        {hud.phase === 'fighting' && hud.goGateOpen && (
          <button
            type="button"
            onClick={() => {
              if (advanceToNextRoomIfReady(sessionRef.current)) pixelSfx.door();
            }}
            className="pixel-btn-amber absolute top-1/2 right-4 z-10 flex -translate-y-1/2 items-center gap-1.5 px-3.5 py-2 text-xs font-black shadow-2xl animate-pulse cursor-pointer"
          >
            <span>{hud.room + 1 >= hud.totalRooms ? '决战 BOSS 房' : 'GO · 下一房间'} [F]</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {/* Victory / Defeat Overlay */}
        {hud.phase !== 'fighting' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/78 p-4 backdrop-blur-xs">
            <div className="pixel-panel-amber w-full max-w-xl p-5 text-center">
              <div className="mb-1 flex items-center justify-center gap-2 text-lg font-black text-white">
                {hud.phase === 'victory' ? (
                  <>
                    <Award className="h-6 w-6 text-amber-400" />
                    <span className="text-amber-300">地下城通关 · 凯旋而归！</span>
                  </>
                ) : (
                  <>
                    <Shield className="h-6 w-6 text-rose-400" />
                    <span className="text-rose-300">算力耗尽 · 战略撤退</span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-300">
                总击杀 <b className="text-white">{hud.kills}</b> · 最高连击{' '}
                <b className="text-amber-300">{hud.maxCombo} HIT</b> · 阵营声望变化{' '}
                <b className={repDeltaSummary >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                  {repDeltaSummary >= 0 ? `+${repDeltaSummary}` : repDeltaSummary}
                </b>
              </p>

              {/* Dropped 14-Giant Branded Gear Cards */}
              <div className="mt-3 rounded-xs border border-slate-700/70 bg-slate-950/75 p-3 text-left">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> 本次副本掉落战利品（已自动入包）
                </div>
                {resultSoulCard && (
                  <div
                    className="mb-2 flex items-center justify-between gap-2 rounded-xs border px-2.5 py-1.5 text-xs"
                    style={{
                      borderColor: `${resultSoulCard.accentColor}99`,
                      backgroundColor: `${resultSoulCard.accentColor}1c`,
                    }}
                  >
                    <span className="font-black text-white">
                      {resultSoulCard.icon} 💎 掉落灵魂附魔卡：{resultSoulCard.name}
                    </span>
                    <span className="font-mono text-[10px] text-amber-200">
                      可前往军械库镶嵌！
                    </span>
                  </div>
                )}
                {resultLoot.length === 0 ? (
                  <div className="text-xs text-slate-400">
                    获得开源锻造核心，可在军械库中定向锻造 14 大厂专属神装！
                  </div>
                ) : (
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {resultLoot.map((item) => {
                      const tpl = EQUIPMENT_BY_ID[item.templateId];
                      const rm = GEAR_RARITY_META[item.rarity];
                      return (
                        <div
                          key={item.uid}
                          className={`rounded-xs border px-2.5 py-1.5 text-xs ${rm.borderClass} ${rm.bgClass}`}
                        >
                          <div className="flex items-center justify-between gap-1 font-black">
                            <span style={{ color: rm.color }}>
                              {tpl?.icon} [{rm.label}] {tpl?.name}
                            </span>
                            <span className="text-[10px] text-slate-300">{tpl?.companyBadge}</span>
                          </div>
                          {item.bonusTrait && (
                            <div className="mt-0.5 text-[10px] text-cyan-200">
                              词条：{item.bonusTrait.label} +{item.bonusTrait.value}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="pixel-btn-amber flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
                >
                  <Swords className="h-4 w-4" /> 再次挑战
                </button>
                <button
                  type="button"
                  onClick={onOpenArmory}
                  className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
                >
                  打开军械库穿戴 / 强化装备
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="pixel-btn px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  返回开放世界
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom DNF Skill Bar (Keyboard + Mouse Clickable) */}
      <div className="rpg-hud-glass flex flex-wrap items-center justify-center gap-2 border-t border-slate-700/70 px-3 py-2">
        <button
          type="button"
          onClick={() => triggerBasicAttack(sessionRef.current)}
          className="pixel-btn flex flex-col items-center px-3 py-1 text-xs cursor-pointer"
        >
          <span className="font-mono text-[10px] text-amber-300">[J / Space]</span>
          <span className="font-black text-white">{cls.basicAttackName}</span>
        </button>

        <button
          type="button"
          onClick={() => triggerDodgeDash(sessionRef.current)}
          className="pixel-btn flex flex-col items-center px-3 py-1 text-xs cursor-pointer"
        >
          <span className="font-mono text-[10px] text-cyan-300">
            [K] {hud.cds.K > 0 ? `${hud.cds.K}s` : '就绪'}
          </span>
          <span className="font-black text-cyan-100">无敌闪避</span>
        </button>

        {cls.skills.map((sk) => {
          const cd = hud.cds[sk.key];
          return (
            <button
              key={sk.id}
              type="button"
              onClick={() => triggerClassSkill(sessionRef.current, sk.key)}
              disabled={cd > 0}
              className={`relative flex flex-col items-center rounded-xs border px-3 py-1 text-xs transition-all cursor-pointer ${
                sk.isUltimate
                  ? 'border-amber-400 bg-gradient-to-b from-amber-900/70 to-rose-950/80 hover:border-amber-200'
                  : 'border-slate-600 bg-slate-900/85 hover:border-cyan-400'
              } disabled:opacity-55`}
            >
              <span className="font-mono text-[10px]" style={{ color: sk.accentColor }}>
                [{sk.key}] {cd > 0 ? `${cd}s` : `${sk.mpCost}MP`}
              </span>
              <span className="font-black text-white">{sk.name}</span>
            </button>
          );
        })}

        {profile.activeGearSkill && (
          <button
            type="button"
            onClick={() => {
              if (triggerEquippedGearSkill(sessionRef.current)) pixelSfx.coin();
            }}
            disabled={hud.cds.H > 0}
            className="flex flex-col items-center rounded-xs border border-emerald-400/80 bg-emerald-950/60 px-3 py-1 text-xs hover:border-emerald-200 disabled:opacity-55 cursor-pointer"
          >
            <span className="font-mono text-[10px] text-emerald-300">
              [H 装备技] {hud.cds.H > 0 ? `${hud.cds.H}s` : '就绪'}
            </span>
            <span className="font-black text-white">{profile.activeGearSkill.name}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (triggerFactionAllyStrike(sessionRef.current)) pixelSfx.levelUp();
          }}
          disabled={hud.cds.R > 0 || hud.neutralProvoked}
          title={
            hud.neutralProvoked
              ? '已激怒中立阵营，无法呼叫轨道援军'
              : `召唤「${NEUTRAL_FACTIONS[stage.neutralFaction].name}」3架轨道无人机轰炸+群体回血`
          }
          className="flex flex-col items-center rounded-xs border border-amber-400/80 bg-amber-950/55 px-3 py-1 text-xs hover:border-amber-200 disabled:opacity-45 cursor-pointer"
        >
          <span className="flex items-center gap-1 font-mono text-[10px] text-amber-300">
            <Radio className="h-3 w-3" />
            [R 援军] {hud.neutralProvoked ? '已反目' : hud.cds.R > 0 ? `${hud.cds.R}s` : '就绪'}
          </span>
          <span className="font-black text-amber-100">阵营轨道支援</span>
        </button>

        <div className="hidden pl-2 font-mono text-[10px] text-slate-400 xl:block">
          [WASD] 走位 · [J] 4段连击 · [K] 闪避 · [U/I/O/L] 技能 · [R] 援军 · [E] 吸装
        </div>
      </div>
    </div>
  );
};
