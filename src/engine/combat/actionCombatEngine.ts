import {
  EQUIPMENT_BY_ID,
  GEAR_RARITY_META,
  rollEquipmentDrop,
  type OwnedGearItem,
} from './equipmentCatalog';
import { NEUTRAL_FACTIONS, type DungeonStageDef } from './factionsAndDungeons';
import { RPG_CLASSES, type SkillSlotKey } from './rpgClasses';
import type { HeroCombatProfile } from './rpgCombatStore';
import { RPG_H, RPG_W } from '@/engine/world/rpgSceneRenderer';

export { renderCombatArenaFrame, type CombatArtAssets } from './combatVfxRenderer';

export const ARENA_MIN_X = 36;
export const ARENA_MAX_X = RPG_W - 36;
export const ARENA_MIN_Y = 148;
export const ARENA_MAX_Y = RPG_H - 36;

export type StyleRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export type WeaponSwingKind = 'down' | 'up' | 'cross' | 'finisher' | 'cast' | 'command' | 'slam';

export interface TelegraphCircle {
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
  damage: number;
  color: string;
}

export interface BossLaserState {
  y: number;
  elapsed: number;
  warnDuration: number;
  fireDuration: number;
  damage: number;
  color: string;
  sweepVy: number;
  lastHitTick: number;
}

export interface AimLineState {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  elapsed: number;
  duration: number;
  color: string;
}

export interface CombatantUnit {
  id: string;
  kind:
    | 'miner_mech'
    | 'scraper_bot'
    | 'hallucination_tome'
    | 'poison_spider'
    | 'voice_assassin'
    | 'redteam_trooper'
    | 'boss'
    | 'neutral_unit';
  name: string;
  allegiance: 'hostile' | 'neutral' | 'provoked';
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number; // height off ground for DNF juggle/launch physics!
  vz: number;
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  radius: number;
  color: string;
  accent: string;
  facing: 0 | 1;
  hitFlashSec: number;
  stunSec: number;
  attackCd: number;
  /** Boss / elite crimson telegraph warning circle */
  telegraph?: TelegraphCircle;
  /** Phase-2 multi-circle crimson telegraph barrage */
  secondaryTelegraphs?: TelegraphCircle[];
  /** Horizontal sweeping plasma laser beam (Boss pattern) */
  bossLaser?: BossLaserState;
  /** Ranged mob glowing sightline before shooting */
  aimLine?: AimLineState;
  /** Melee mob 0.45s amber windup flash before lunging */
  windupSec?: number;
  windupMaxSec?: number;
  lungeVx?: number;
  lungeVy?: number;
  /** Assassin shadow-step flank teleport cooldown */
  teleportCd?: number;
  /** Room 2 Neutral Rescue target marker */
  isRescueTarget?: boolean;
  /** Boss 2-Phase Enrage & Stagger/Break Bar */
  bossPhase?: 1 | 2;
  bossStagger?: number;
  bossMaxStagger?: number;
  bossBreakSec?: number;
  bossPatternIdx?: number;
  /** Neutral unit provocation tracker (3 accidental hits -> flips hostile!) */
  neutralHitsTaken: number;
  supportCd: number;
}

export interface CombatProjectile {
  id: number;
  from: 'player' | 'enemy' | 'ally';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  coreColor: string;
  life: number;
  pierce: boolean;
  homing: boolean;
  shape?: 'orb' | 'blade_wave' | 'star' | 'laser';
  hitIds: Set<string>;
}

export interface CombatSummon {
  id: number;
  kind: 'turret' | 'butterfly' | 'orbital_mech';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  fireCd: number;
  damage: number;
  color: string;
  accent: string;
  angle?: number;
  muzzleFlashSec?: number;
}

export interface CombatVfx {
  id: number;
  kind:
    | 'slash_arc'
    | 'ring_wave'
    | 'vortex'
    | 'lightning_bolt'
    | 'sky_beam'
    | 'sanctuary_hex'
    | 'afterimage'
    | 'particle'
    | 'cutin_flash'
    | 'ground_scorch'
    | 'laser_tracer';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  vx?: number;
  vy?: number;
  radius?: number;
  angle?: number;
  facing?: 0 | 1;
  color: string;
  color2?: string;
  life: number;
  maxLife: number;
  pullStrength?: number;
  tickDamage?: number;
  tickCd?: number;
  label?: string;
  seed?: number;
  width?: number;
  thickness?: number;
}

export interface FloatingDamageNumber {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  crit: boolean;
  life: number;
  maxLife: number;
}

export interface DroppedLootBeacon {
  id: string;
  x: number;
  y: number;
  item: OwnedGearItem;
  bornAt: number;
}

export interface CombatSessionState {
  stage: DungeonStageDef;
  profile: HeroCombatProfile;
  neutralStandingFriendly: boolean;
  phase: 'fighting' | 'victory' | 'defeat';
  /** Synced with roomIndex for full HUD/legacy compatibility */
  waveIndex: number;
  /** True DNF Multi-Room Dungeon Flow: 0 (Room 1) -> 1 (Room 2 + Rescue) -> 2 (Boss Sanctuary) */
  roomIndex: number;
  roomCleared: boolean;
  goGateOpen: boolean;
  roomTransitionFlashSec: number;
  neutralRescued: boolean;

  waveBannerText: string;
  waveBannerSec: number;

  // Hero state
  px: number;
  py: number;
  facing: 0 | 1;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  shield: number;
  invulnSec: number;
  dashSec: number;
  dashVx: number;
  dashVy: number;
  dashCd: number;
  basicCd: number;
  comboStep: number; // 0 -> 1 -> 2 -> 3
  lastComboStep: number;
  comboStringResetSec: number;
  comboCount: number;
  maxCombo: number;
  comboTimerSec: number;
  hitFlashSec: number;
  attackAnimSec: number;
  attackAnimMaxSec: number;
  weaponSwingKind: WeaponSwingKind;
  weaponColor: string;
  totalHitsDealt: number;
  blademasterHeatStacks: number;

  // DNF Style Rank System (D..SSS -> up to +25% DMG)
  styleRank: StyleRank;
  styleScore: number;
  styleDecayDelaySec: number;
  styleRankFlashSec: number;

  skillCds: Record<SkillSlotKey, number>;
  gearSkillCd: number;
  /** Neutral Faction [R] Ally Reinforcement Strike Cooldown */
  allyStrikeCd: number;
  setProcCds: Record<string, number>;

  // Juice & Camera FX
  hitstopSec: number;
  shakeMag: number;
  cutinSec: number;
  cutinTitle: string;
  cutinColor: string;
  elapsedSec: number;
  kills: number;
  neutralProvokedCount: number;

  units: CombatantUnit[];
  projectiles: CombatProjectile[];
  summons: CombatSummon[];
  vfx: CombatVfx[];
  floaters: FloatingDamageNumber[];
  lootBeacons: DroppedLootBeacon[];
  collectedLoot: OwnedGearItem[];
  nextId: number;
}

const STYLE_TIERS: Array<{
  rank: StyleRank;
  minScore: number;
  dmgBonusPct: number;
  label: string;
  color: string;
}> = [
  { rank: 'D', minScore: 0, dmgBonusPct: 0, label: 'DRAFT', color: '#94a3b8' },
  { rank: 'C', minScore: 60, dmgBonusPct: 4, label: 'COMPUTE', color: '#38bdf8' },
  { rank: 'B', minScore: 140, dmgBonusPct: 8, label: 'BRUTAL', color: '#4ade80' },
  { rank: 'A', minScore: 240, dmgBonusPct: 12, label: 'ALIGNED', color: '#c084fc' },
  { rank: 'S', minScore: 360, dmgBonusPct: 16, label: 'SAVAGE!', color: '#facc15' },
  { rank: 'SS', minScore: 490, dmgBonusPct: 20, label: 'SINGULARITY!!', color: '#fb923c' },
  { rank: 'SSS', minScore: 630, dmgBonusPct: 25, label: 'SUPERCOMPUTING!!!', color: '#fb7185' },
];

export function computeStyleRank(score: number): {
  rank: StyleRank;
  dmgBonusPct: number;
  label: string;
  color: string;
  nextThreshold: number;
  progress: number;
} {
  const clamped = Math.max(0, score);
  let idx = 0;
  for (let i = STYLE_TIERS.length - 1; i >= 0; i--) {
    if (clamped >= STYLE_TIERS[i].minScore) {
      idx = i;
      break;
    }
  }
  const cur = STYLE_TIERS[idx];
  const next = STYLE_TIERS[idx + 1];
  const nextThreshold = next ? next.minScore : 760;
  const progress = next
    ? Math.max(0, Math.min(1, (clamped - cur.minScore) / (next.minScore - cur.minScore)))
    : 1;
  return {
    rank: cur.rank,
    dmgBonusPct: cur.dmgBonusPct,
    label: cur.label,
    color: cur.color,
    nextThreshold,
    progress,
  };
}

function addStyleScore(s: CombatSessionState, delta: number) {
  const prevRank = s.styleRank;
  s.styleScore = Math.max(0, Math.min(760, s.styleScore + delta));
  if (delta > 0) {
    s.styleDecayDelaySec = Math.max(s.styleDecayDelaySec, 2.35);
  }
  const info = computeStyleRank(s.styleScore);
  s.styleRank = info.rank;
  const prevIdx = STYLE_TIERS.findIndex((t) => t.rank === prevRank);
  const nextIdx = STYLE_TIERS.findIndex((t) => t.rank === info.rank);
  if (nextIdx > prevIdx) {
    s.styleRankFlashSec = 0.35;
  }
}

const MOB_SPECS: Record<
  'miner_mech' | 'scraper_bot' | 'hallucination_tome' | 'poison_spider' | 'voice_assassin' | 'redteam_trooper',
  { name: string; hp: number; atk: number; speed: number; color: string; accent: string; radius: number }
> = {
  miner_mech: { name: '矿卡僵尸机甲', hp: 220, atk: 20, speed: 58, color: '#f97316', accent: '#fde047', radius: 17 },
  scraper_bot: { name: '盗版爬虫无人机', hp: 150, atk: 16, speed: 74, color: '#fb923c', accent: '#38bdf8', radius: 14 },
  hallucination_tome: { name: '胡说魔导书', hp: 200, atk: 24, speed: 62, color: '#c084fc', accent: '#f472b6', radius: 15 },
  poison_spider: { name: '数据投毒蛛', hp: 185, atk: 22, speed: 88, color: '#a855f7', accent: '#4ade80', radius: 14 },
  voice_assassin: { name: '声纹伪造刺客', hp: 215, atk: 28, speed: 102, color: '#f43f5e', accent: '#38bdf8', radius: 15 },
  redteam_trooper: { name: '越狱红队突击兵', hp: 290, atk: 30, speed: 74, color: '#e11d48', accent: '#fbbf24', radius: 17 },
};

function spawnScorchCrater(s: CombatSessionState, x: number, y: number, radius: number, color: string) {
  const scorches = s.vfx.filter((v) => v.kind === 'ground_scorch');
  if (scorches.length >= 14) {
    const oldest = scorches[0];
    s.vfx = s.vfx.filter((v) => v.id !== oldest.id);
  }
  const id = s.nextId++;
  s.vfx.push({
    id,
    kind: 'ground_scorch',
    x: Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, x)),
    y: Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, y)),
    radius,
    color,
    life: 5.8,
    maxLife: 5.8,
    seed: id * 17 + Math.round(x),
  });
}

function addParticles(
  s: CombatSessionState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 105
) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.55;
    const spd = speed * (0.45 + Math.random() * 0.9);
    s.vfx.push({
      id: s.nextId++,
      kind: 'particle',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 24,
      radius: 2 + Math.random() * 2.4,
      color,
      life: 0.26 + Math.random() * 0.26,
      maxLife: 0.52,
    });
  }
}

function createMobUnit(
  s: CombatSessionState,
  kind: keyof typeof MOB_SPECS,
  x: number,
  y: number,
  tierScale: number,
  cdOffset: number
): CombatantUnit {
  const spec = MOB_SPECS[kind];
  return {
    id: `mob_${s.nextId++}`,
    kind,
    name: spec.name,
    allegiance: 'hostile',
    x: Math.max(ARENA_MIN_X + 20, Math.min(ARENA_MAX_X - 18, x)),
    y: Math.max(ARENA_MIN_Y + 8, Math.min(ARENA_MAX_Y - 8, y)),
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    hp: Math.round(spec.hp * tierScale),
    maxHp: Math.round(spec.hp * tierScale),
    atk: Math.round(spec.atk * tierScale),
    speed: spec.speed,
    radius: spec.radius,
    color: spec.color,
    accent: spec.accent,
    facing: 1,
    hitFlashSec: 0,
    stunSec: 0,
    attackCd: 0.85 + cdOffset,
    teleportCd: kind === 'voice_assassin' ? 2.2 + cdOffset : undefined,
    neutralHitsTaken: 0,
    supportCd: 0,
  };
}

function spawnRoomUnits(session: CombatSessionState) {
  const tierScale = 1 + (session.stage.difficultyTier - 1) * 0.32;
  const isBossRoom = session.roomIndex >= session.stage.waves.length;

  if (!isBossRoom) {
    const wave = session.stage.waves[session.roomIndex];
    session.waveBannerText =
      session.roomIndex === 0
        ? `ROOM 1 / ${session.stage.waves.length + 1} · 前哨清剿（勿误伤中立侦察单位）`
        : `ROOM 2 / ${session.stage.waves.length + 1} · 营救被困中立阵营小队！`;
    session.waveBannerSec = 2.4;

    let idx = 0;
    for (const entry of wave.enemies) {
      for (let i = 0; i < entry.count; i++) {
        idx++;
        const x = 405 + ((idx * 53) % 180);
        const y = 164 + ((idx * 41) % 134);
        session.units.push(createMobUnit(session, entry.kind, x, y, tierScale, (idx % 3) * 0.42));
      }
    }

    // Room 1: Neutral Patrol Drone (preserves test invariant & teaches neutral diplomacy)
    // Room 2: Neutral Rescue Target trapped in center-right (clearing Room 2 unprovoked rescues & buffs!)
    if (session.roomIndex === 0) {
      session.units.push({
        id: `neutral_${session.nextId++}`,
        kind: 'neutral_unit',
        name: session.stage.neutralUnitLabel,
        allegiance: 'neutral',
        x: 240,
        y: 235,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        hp: 420,
        maxHp: 420,
        atk: 26,
        speed: 55,
        radius: 16,
        color: '#facc15',
        accent: '#38bdf8',
        facing: 0,
        hitFlashSec: 0,
        stunSec: 0,
        attackCd: 1.5,
        neutralHitsTaken: 0,
        supportCd: 2.0,
      });
    } else if (session.roomIndex === 1 && session.neutralProvokedCount === 0) {
      session.units.push({
        id: `neutral_rescue_${session.nextId++}`,
        kind: 'neutral_unit',
        name: `${session.stage.neutralUnitLabel} (待援)`,
        allegiance: 'neutral',
        isRescueTarget: true,
        x: 342,
        y: 230,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        hp: 520,
        maxHp: 520,
        atk: 30,
        speed: 44,
        radius: 16,
        color: '#34d399',
        accent: '#fde047',
        facing: 0,
        hitFlashSec: 0,
        stunSec: 0,
        attackCd: 1.4,
        neutralHitsTaken: 0,
        supportCd: 1.8,
      });
    }
  } else {
    const b = session.stage.boss;
    session.waveBannerText = `⚠️ BOSS SANCTUARY · 领主降临：${b.name}！`;
    session.waveBannerSec = 2.8;
    session.shakeMag = Math.max(session.shakeMag, 9);
    const maxStagger = Math.max(240, Math.round(b.maxHp * 0.28));
    session.units.push({
      id: b.id,
      kind: 'boss',
      name: `${b.name} · ${b.title}`,
      allegiance: 'hostile',
      x: 505,
      y: 232,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      hp: b.maxHp,
      maxHp: b.maxHp,
      atk: b.atk,
      speed: 56,
      radius: 28,
      color: b.color,
      accent: b.accent,
      facing: 1,
      hitFlashSec: 0,
      stunSec: 0,
      attackCd: 1.65,
      bossPhase: 1,
      bossStagger: 0,
      bossMaxStagger: maxStagger,
      bossBreakSec: 0,
      bossPatternIdx: 0,
      neutralHitsTaken: 0,
      supportCd: 0,
    });
    spawnScorchCrater(session, 505, 232, 54, b.color);
    session.vfx.push({
      id: session.nextId++,
      kind: 'ring_wave',
      x: 505,
      y: 232,
      radius: 145,
      color: b.color,
      color2: b.accent,
      life: 0.55,
      maxLife: 0.55,
    });
  }
}

export function createCombatSession(
  stage: DungeonStageDef,
  profile: HeroCombatProfile,
  neutralStandingFriendly: boolean
): CombatSessionState {
  const cls = RPG_CLASSES[profile.classId];
  const weaponColor =
    profile.activeGearSkill?.vfxColor ??
    profile.activeSetBonuses[0]?.accentColor ??
    cls.accentColor;

  const session: CombatSessionState = {
    stage,
    profile,
    neutralStandingFriendly,
    phase: 'fighting',
    waveIndex: 0,
    roomIndex: 0,
    roomCleared: false,
    goGateOpen: false,
    roomTransitionFlashSec: 0,
    neutralRescued: false,
    waveBannerText: '',
    waveBannerSec: 0,
    px: 112,
    py: 238,
    facing: 0,
    hp: profile.maxHp,
    maxHp: profile.maxHp,
    mp: profile.maxMp,
    maxMp: profile.maxMp,
    shield: 0,
    invulnSec: 0.45,
    dashSec: 0,
    dashVx: 0,
    dashVy: 0,
    dashCd: 0,
    basicCd: 0,
    comboStep: 0,
    lastComboStep: 0,
    comboStringResetSec: 0,
    comboCount: 0,
    maxCombo: 0,
    comboTimerSec: 0,
    hitFlashSec: 0,
    attackAnimSec: 0,
    attackAnimMaxSec: 0.22,
    weaponSwingKind: 'down',
    weaponColor,
    totalHitsDealt: 0,
    blademasterHeatStacks: 0,
    styleRank: 'D',
    styleScore: 0,
    styleDecayDelaySec: 0,
    styleRankFlashSec: 0,
    skillCds: { U: 0, I: 0, O: 0, L: 0 },
    gearSkillCd: 0,
    allyStrikeCd: 0,
    setProcCds: {},
    hitstopSec: 0,
    shakeMag: 0,
    cutinSec: 0,
    cutinTitle: '',
    cutinColor: '#38bdf8',
    elapsedSec: 0,
    kills: 0,
    neutralProvokedCount: 0,
    units: [],
    projectiles: [],
    summons: [],
    vfx: [],
    floaters: [],
    lootBeacons: [],
    collectedLoot: [],
    nextId: 1,
  };
  spawnRoomUnits(session);
  return session;
}

export function advanceToNextRoomIfReady(s: CombatSessionState): boolean {
  if (s.phase !== 'fighting' || !s.goGateOpen) return false;
  if (s.roomIndex >= s.stage.waves.length) return false;

  // Never lose floor drops when crossing through the GO gate!
  collectNearbyLoot(s, 9999);

  s.roomIndex += 1;
  s.waveIndex = s.roomIndex;
  s.roomCleared = false;
  s.goGateOpen = false;
  s.roomTransitionFlashSec = 0.45;

  // Reposition hero smoothly at left dungeon doorway
  s.px = 86;
  s.py = 236;
  s.facing = 0;
  s.invulnSec = Math.max(s.invulnSec, 0.75);
  s.dashSec = 0;

  // Clear stale room entities while carrying active turrets forward cleanly
  s.units = [];
  s.projectiles = [];
  s.vfx = [];
  s.summons = s.summons
    .filter((sm) => sm.kind === 'turret' && sm.life > 1.2)
    .map((sm, idx) => ({ ...sm, x: 120 + idx * 36, y: 214 + idx * 44 }));

  spawnRoomUnits(s);
  return true;
}

function addBossStagger(s: CombatSessionState, u: CombatantUnit, amount: number) {
  if (u.kind !== 'boss' || u.hp <= 0 || !u.bossMaxStagger) return;
  if ((u.bossBreakSec ?? 0) > 0) return;

  u.bossStagger = (u.bossStagger ?? 0) + amount;
  if (u.bossStagger >= u.bossMaxStagger) {
    u.bossStagger = 0;
    u.bossBreakSec = 2.6;
    u.stunSec = Math.max(u.stunSec, 2.6);
    u.telegraph = undefined;
    u.secondaryTelegraphs = undefined;
    u.bossLaser = undefined;
    s.hitstopSec = Math.max(s.hitstopSec, 0.075);
    s.shakeMag = Math.max(s.shakeMag, 8.5);
    addStyleScore(s, 120);
    s.vfx.push({
      id: s.nextId++,
      kind: 'ring_wave',
      x: u.x,
      y: u.y,
      radius: 130,
      color: '#22d3ee',
      color2: '#fde047',
      life: 0.52,
      maxLife: 0.52,
    });
    spawnScorchCrater(s, u.x, u.y, 44, '#22d3ee');
    addParticles(s, u.x, u.y - 26, '#fde047', 22, 165);
    s.floaters.push({
      id: s.nextId++,
      x: u.x,
      y: u.y - 68,
      text: '💥 BREAK 破防! (1.5× 易伤)',
      color: '#22d3ee',
      crit: true,
      life: 1.5,
      maxLife: 1.5,
    });
  }
}

function checkBossPhase2Enrage(s: CombatSessionState, u: CombatantUnit) {
  if (u.kind !== 'boss' || u.hp <= 0 || u.bossPhase !== 1) return;
  if (u.hp <= u.maxHp * 0.5) {
    u.bossPhase = 2;
    u.speed = Math.round(u.speed * 1.24);
    u.attackCd = Math.min(u.attackCd, 0.85);
    s.hitstopSec = Math.max(s.hitstopSec, 0.08);
    s.shakeMag = Math.max(s.shakeMag, 10.5);
    s.waveBannerText = `⚠️ 狂暴二阶段 · 算力过载！${s.stage.boss.name} 进入终极模式！`;
    s.waveBannerSec = 2.8;
    spawnScorchCrater(s, u.x, u.y, 64, '#f43f5e');
    s.vfx.push({
      id: s.nextId++,
      kind: 'ring_wave',
      x: u.x,
      y: u.y,
      radius: 180,
      color: '#f43f5e',
      color2: '#fde047',
      life: 0.62,
      maxLife: 0.62,
    });
    addParticles(s, u.x, u.y - 28, '#f43f5e', 26, 175);
    s.floaters.push({
      id: s.nextId++,
      x: u.x,
      y: u.y - 74,
      text: '⚠️ 狂暴二阶段 · 算力过载!',
      color: '#fde047',
      crit: true,
      life: 1.6,
      maxLife: 1.6,
    });
  }
}

function triggerCompanySetProcsOnHit(
  s: CombatSessionState,
  target: CombatantUnit,
  isCrit: boolean
) {
  if (s.profile.activeSetBonuses.length === 0) return;

  for (const bonus of s.profile.activeSetBonuses) {
    const cid = bonus.companyId;
    const cd = s.setProcCds[cid] ?? 0;

    // 1. NVIDIA 2pc: Critical hits arc emerald CUDA chain lightning to nearby hostiles!
    if (cid === 'nvidia') {
      if (isCrit && cd <= 0) {
        s.setProcCds[cid] = 0.85;
        const others = s.units
          .filter((o) => o.id !== target.id && o.hp > 0 && o.allegiance !== 'neutral')
          .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))
          .slice(0, 2);
        let fromX = target.x;
        let fromY = target.y - 20;
        const targets = others.length > 0 ? others : [target];
        for (const arcT of targets) {
          s.vfx.push({
            id: s.nextId++,
            kind: 'lightning_bolt',
            x: fromX,
            y: fromY,
            x2: arcT.x,
            y2: arcT.y - 20,
            color: '#84cc16',
            color2: '#d9f99d',
            life: 0.36,
            maxLife: 0.36,
          });
          damageUnit(s, arcT, s.profile.atk * 0.68, {
            color: '#84cc16',
            stagger: 14,
            fromProc: true,
          });
          fromX = arcT.x;
          fromY = arcT.y - 20;
        }
        s.floaters.push({
          id: s.nextId++,
          x: target.x,
          y: target.y - 54,
          text: '⚡ CUDA 超频连电!',
          color: '#a3e635',
          crit: true,
          life: 0.95,
          maxLife: 0.95,
        });
      }
      continue;
    }

    // 2. DeepSeek 2pc: Every 4th hit spawns an ink-blue MoE Phantom Echo blade wave!
    if (cid === 'deepseek') {
      if (s.totalHitsDealt % 4 === 0 && cd <= 0) {
        s.setProcCds[cid] = 0.4;
        const dir = s.facing === 0 ? 1 : -1;
        s.mp = Math.min(s.maxMp, s.mp + 6);
        s.vfx.push({
          id: s.nextId++,
          kind: 'afterimage',
          x: s.px + dir * 18,
          y: s.py,
          facing: s.facing,
          color: '#60a5fa',
          life: 0.35,
          maxLife: 0.35,
        });
        s.projectiles.push({
          id: s.nextId++,
          from: 'player',
          x: s.px + dir * 24,
          y: s.py - 20,
          vx: dir * 340,
          vy: 0,
          radius: 18,
          damage: s.profile.atk * 0.95,
          color: '#60a5fa',
          coreColor: '#e0f2fe',
          life: 0.65,
          pierce: true,
          homing: false,
          shape: 'blade_wave',
          hitIds: new Set(),
        });
        s.floaters.push({
          id: s.nextId++,
          x: s.px,
          y: s.py - 56,
          text: '🎋 MoE 稀疏残影!',
          color: '#93c5fd',
          crit: true,
          life: 0.95,
          maxLife: 0.95,
        });
      }
      continue;
    }

    // Skip Anthropic (triggers on hurtPlayer) and DeepMind (triggers on Perfect Dodge)
    if (cid === 'anthropic' || cid === 'deepmind') continue;

    // 3. All other 10 AI giant 2pc sets: periodic signature elemental burst!
    if (cd <= 0 && s.totalHitsDealt % 4 === 0) {
      s.setProcCds[cid] = 2.1;
      const fxColor = bonus.accentColor;
      const procLabels: Partial<Record<typeof cid, string>> = {
        openai: '🌟 星门涌现新星!',
        meta_hf: '🦙 开源权重共鸣!',
        qwen: '🔥 通义云纹烈焰!',
        kimi: '🌙 百万星河折射!',
        zhipu: '📘 双语基座护印!',
        doubao: '⚡ 火山极速追击!',
        xai: '🚀 巨像轨道离子!',
        mistral: '🔥 左岸炽焰暴裂!',
        minimax: '🐚 海螺声波震荡!',
        stepfun: '🌌 星象弱点洞察!',
      };

      if (cid === 'xai') {
        s.vfx.push({
          id: s.nextId++,
          kind: 'sky_beam',
          x: target.x,
          y: target.y,
          radius: 26,
          color: '#38bdf8',
          color2: '#e2e8f0',
          life: 0.45,
          maxLife: 0.45,
        });
        spawnScorchCrater(s, target.x, target.y, 28, '#38bdf8');
      } else if (cid === 'kimi') {
        s.mp = Math.min(s.maxMp, s.mp + 10);
        s.projectiles.push({
          id: s.nextId++,
          from: 'player',
          x: s.px,
          y: s.py - 26,
          vx: (s.facing === 0 ? 1 : -1) * 260,
          vy: -40,
          radius: 9,
          damage: s.profile.atk * 0.9,
          color: '#a78bfa',
          coreColor: '#ffffff',
          life: 1.1,
          pierce: false,
          homing: true,
          shape: 'star',
          hitIds: new Set(),
        });
      } else {
        s.vfx.push({
          id: s.nextId++,
          kind: 'ring_wave',
          x: target.x,
          y: target.y,
          radius: 78,
          color: fxColor,
          color2: '#ffffff',
          life: 0.38,
          maxLife: 0.38,
        });
      }

      if (cid === 'meta_hf') {
        s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.04));
      } else if (cid === 'zhipu') {
        s.shield = Math.min(s.maxHp * 0.6, s.shield + Math.round(s.maxHp * 0.06));
      }

      damageUnit(s, target, s.profile.atk * 0.8, {
        color: fxColor,
        stunSec: cid === 'minimax' ? 0.55 : 0,
        stagger: cid === 'stepfun' ? 42 : 18,
        fromProc: true,
      });
      addParticles(s, target.x, target.y - 16, fxColor, 8, 120);
      s.floaters.push({
        id: s.nextId++,
        x: target.x,
        y: target.y - 54,
        text: procLabels[cid] ?? `✦ ${bonus.setName}!`,
        color: fxColor,
        crit: true,
        life: 0.95,
        maxLife: 0.95,
      });
    }
  }
}

function damageUnit(
  s: CombatSessionState,
  u: CombatantUnit,
  rawDmg: number,
  opts: {
    knockbackX?: number;
    launchZ?: number;
    stunSec?: number;
    interrupt?: boolean;
    color?: string;
    allowHitNeutral?: boolean;
    stagger?: number;
    forceCrit?: boolean;
    styleGain?: number;
    fromProc?: boolean;
  } = {}
) {
  if (u.hp <= 0) return;

  // Neutral provocation mechanic: accidental hits warn & flip neutral -> hostile at 3 hits!
  if (u.allegiance === 'neutral') {
    if (!opts.allowHitNeutral) return;
    u.neutralHitsTaken += 1;
    u.hitFlashSec = 0.14;
    if (u.neutralHitsTaken >= 3) {
      u.allegiance = 'provoked';
      u.isRescueTarget = false;
      u.color = '#f43f5e';
      s.neutralProvokedCount += 1;
      s.floaters.push({
        id: s.nextId++,
        x: u.x,
        y: u.y - 36,
        text: '⚠️ 中立激怒·转为敌对!',
        color: '#fb7185',
        crit: true,
        life: 1.2,
        maxLife: 1.2,
      });
    } else {
      s.floaters.push({
        id: s.nextId++,
        x: u.x,
        y: u.y - 32,
        text: `中立警告 (${u.neutralHitsTaken}/3)`,
        color: '#fde047',
        crit: false,
        life: 0.8,
        maxLife: 0.8,
      });
    }
    return;
  }

  // Class Passives & Style Rank & Boss BREAK Multiplier!
  const styleInfo = computeStyleRank(s.styleScore);
  const styleMult = 1 + styleInfo.dmgBonusPct / 100;
  const breakMult = u.kind === 'boss' && (u.bossBreakSec ?? 0) > 0 ? 1.5 : 1.0;
  const archmageControlBonus =
    s.profile.classId === 'prompt_archmage' && (u.stunSec > 0 || u.z > 4) ? 1.22 : 1.0;

  // Blademaster passive: every 3 hits stacks Heat Overload (+28% max crit dmg, +15% atk speed)
  if (!opts.fromProc && s.profile.classId === 'compute_blademaster') {
    if ((s.totalHitsDealt + 1) % 3 === 0) {
      s.blademasterHeatStacks = Math.min(4, s.blademasterHeatStacks + 1);
    }
  }
  const extraCritDmg = s.profile.classId === 'compute_blademaster' ? s.blademasterHeatStacks * 7 : 0;

  const isCrit = opts.forceCrit ? true : Math.random() * 100 < s.profile.critPct;
  const comboBoost = 1 + Math.min(0.32, s.comboCount * 0.012);
  const finalDmg = Math.max(
    1,
    Math.round(
      rawDmg *
        comboBoost *
        styleMult *
        breakMult *
        archmageControlBonus *
        (isCrit ? (s.profile.critDmgPct + extraCritDmg) / 100 : 1)
    )
  );

  u.hp = Math.max(0, u.hp - finalDmg);
  u.hitFlashSec = 0.13;
  if (opts.knockbackX) u.vx += opts.knockbackX * (u.kind === 'boss' ? 0.22 : 1);
  if (opts.launchZ && u.kind !== 'boss') u.vz = Math.max(u.vz, opts.launchZ);
  if (opts.stunSec) u.stunSec = Math.max(u.stunSec, opts.stunSec * (u.kind === 'boss' ? 0.45 : 1));

  // Interrupt Boss / Elite telegraph OR sweeping plasma laser!
  const hadDangerCast = Boolean(u.telegraph || u.secondaryTelegraphs?.length || u.bossLaser);
  if (opts.interrupt && hadDangerCast) {
    u.telegraph = undefined;
    u.secondaryTelegraphs = undefined;
    u.bossLaser = undefined;
    u.stunSec = Math.max(u.stunSec, 1.8);
    addStyleScore(s, 95);
    addBossStagger(s, u, 85);
    s.hitstopSec = Math.max(s.hitstopSec, 0.055);
    s.floaters.push({
      id: s.nextId++,
      x: u.x,
      y: u.y - 54,
      text: '⚡ 打断蓄力!',
      color: '#38bdf8',
      crit: true,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  // Boss Stagger Accumulation & Phase-2 Enrage Trigger
  if (u.kind === 'boss' && u.hp > 0) {
    const baseStagger = opts.stagger ?? 14;
    addBossStagger(s, u, Math.round(baseStagger * (isCrit ? 1.3 : 1)));
    checkBossPhase2Enrage(s, u);
  }

  // Lifesteal, Combo counter, & Style Rank progression
  if (s.profile.lifestealPct > 0) {
    const heal = Math.max(1, Math.round((finalDmg * s.profile.lifestealPct) / 100));
    s.hp = Math.min(s.maxHp, s.hp + heal);
  }
  s.comboCount += 1;
  s.maxCombo = Math.max(s.maxCombo, s.comboCount);
  s.comboTimerSec = 3.4;

  if (!opts.fromProc) {
    s.totalHitsDealt += 1;
    addStyleScore(s, opts.styleGain ?? (isCrit ? 11 : 7));
  }

  if (isCrit) {
    s.hitstopSec = Math.max(s.hitstopSec, 0.032);
    s.shakeMag = Math.max(s.shakeMag, 3.4);
  }

  addParticles(s, u.x, u.y - 16 - u.z, opts.color ?? (isCrit ? '#fde047' : '#ffffff'), isCrit ? 9 : 5, isCrit ? 125 : 95);
  s.floaters.push({
    id: s.nextId++,
    x: u.x + (Math.random() - 0.5) * 20,
    y: u.y - 32 - u.z,
    text: breakMult > 1 ? `⚡${finalDmg}!` : isCrit ? `💥${finalDmg}` : `${finalDmg}`,
    color: breakMult > 1 ? '#22d3ee' : isCrit ? '#fde047' : opts.color ?? '#ffffff',
    crit: isCrit || breakMult > 1,
    life: 0.78,
    maxLife: 0.78,
  });

  // 14-AI-Giant Set Bonus Live Combat Procs!
  if (!opts.fromProc && u.hp > 0) {
    triggerCompanySetProcsOnHit(s, u, isCrit);
  }

  // Kill & DNF Light-Beam Equipment Drop!
  if (u.hp <= 0) {
    s.kills += 1;
    s.mp = Math.min(s.maxMp, s.mp + 10);
    addStyleScore(s, u.kind === 'boss' ? 150 : 24);
    s.hitstopSec = Math.max(s.hitstopSec, u.kind === 'boss' ? 0.11 : 0.042);
    s.shakeMag = Math.max(s.shakeMag, u.kind === 'boss' ? 12 : 4.8);
    spawnScorchCrater(s, u.x, u.y, u.kind === 'boss' ? 56 : 24, u.accent);
    addParticles(s, u.x, u.y - 16, u.accent, u.kind === 'boss' ? 32 : 14, u.kind === 'boss' ? 185 : 115);

    const dropChance = u.kind === 'boss' ? 1.0 : 0.36;
    if (Math.random() <= dropChance) {
      const dropCount = u.kind === 'boss' ? 2 : 1;
      for (let d = 0; d < dropCount; d++) {
        const item = rollEquipmentDrop(
          s.stage.dropCompanies,
          s.stage.difficultyTier,
          s.elapsedSec * 17 + s.kills * 31 + d * 13 + Math.random() * 100
        );
        s.lootBeacons.push({
          id: item.uid,
          x: Math.max(ARENA_MIN_X + 18, Math.min(ARENA_MAX_X - 18, u.x + (d === 0 ? -18 : 22))),
          y: Math.max(ARENA_MIN_Y + 12, Math.min(ARENA_MAX_Y - 12, u.y + (d === 0 ? 4 : -6))),
          item,
          bornAt: s.elapsedSec,
        });
      }
    }
  }
}

export function triggerBasicAttack(s: CombatSessionState) {
  if (s.phase !== 'fighting' || s.basicCd > 0) return;
  const cls = RPG_CLASSES[s.profile.classId];
  const step = s.comboStep; // 0 -> 1 -> 2 -> 3
  s.lastComboStep = step;
  s.comboStep = (step + 1) % 4;
  s.comboStringResetSec = 1.15;

  const dir = s.facing === 0 ? 1 : -1;
  const heatAtkSpeed =
    s.profile.classId === 'compute_blademaster' ? 1 - s.blademasterHeatStacks * 0.038 : 1;
  const summonAtkSpeed =
    s.profile.classId === 'agent_summoner' ? Math.max(0.72, 1 - s.summons.length * 0.08) : 1;
  const speedScale = heatAtkSpeed * summonAtkSpeed;

  if (cls.basicAttackStyle === 'melee_blade' || cls.basicAttackStyle === 'heavy_hammer') {
    const isHammer = cls.basicAttackStyle === 'heavy_hammer';
    const isFinisher = step === 3;
    const isCross = step === 2;

    // Weighty forward lunge per combo step (+6 -> +8 -> +10 -> +14 px!)
    const lungePx = [6, 8, 10, 14][step] ?? 8;
    s.px = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + dir * lungePx));

    const swingKinds: WeaponSwingKind[] = ['down', 'up', 'cross', 'finisher'];
    s.weaponSwingKind = swingKinds[step] ?? 'down';
    const animDur = isFinisher ? 0.28 : isHammer ? 0.24 : 0.19;
    s.attackAnimSec = animDur;
    s.attackAnimMaxSec = animDur;

    const baseCd = isHammer ? (isFinisher ? 0.42 : 0.3) : isFinisher ? 0.32 : 0.21;
    s.basicCd = Math.max(0.14, baseCd * speedScale);

    const range = (isHammer ? 82 : 78) + (isFinisher ? 16 : 0);
    const mult = [1.0, 1.1, 1.28, 1.68][step] ?? 1.0;

    // Distinct Tapered Crescent Blade Ribbons per step!
    if (isCross) {
      // Cross-X Twin Slash!
      for (const ang of [-0.52, 0.52]) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'slash_arc',
          x: s.px + dir * 28,
          y: s.py - 20,
          radius: isHammer ? 48 : 46,
          facing: s.facing,
          angle: ang,
          thickness: 15,
          color: s.weaponColor,
          color2: cls.secondaryColor,
          life: 0.24,
          maxLife: 0.24,
        });
      }
    } else {
      const slashAng = step === 0 ? -0.45 : step === 1 ? 0.48 : 0.05;
      s.vfx.push({
        id: s.nextId++,
        kind: 'slash_arc',
        x: s.px + dir * (isFinisher ? 34 : 26),
        y: s.py - 20,
        radius: (isHammer ? 48 : 45) + (isFinisher ? 14 : 0),
        facing: s.facing,
        angle: slashAng,
        thickness: isFinisher ? 22 : 16,
        color: s.weaponColor,
        color2: isFinisher ? '#fef08a' : cls.secondaryColor,
        life: isFinisher ? 0.3 : 0.22,
        maxLife: isFinisher ? 0.3 : 0.22,
      });
    }

    if (isFinisher) {
      s.shakeMag = Math.max(s.shakeMag, 5.2);
      s.hitstopSec = Math.max(s.hitstopSec, 0.036);
      const impactX = Math.max(ARENA_MIN_X + 10, Math.min(ARENA_MAX_X - 10, s.px + dir * 48));
      spawnScorchCrater(s, impactX, s.py, isHammer ? 36 : 30, s.weaponColor);
      s.vfx.push({
        id: s.nextId++,
        kind: 'ring_wave',
        x: impactX,
        y: s.py,
        radius: isHammer ? 92 : 76,
        color: s.weaponColor,
        color2: '#fef08a',
        life: 0.36,
        maxLife: 0.36,
      });
    }

    let hitAny = false;
    for (const u of s.units) {
      if (u.hp <= 0) continue;
      const dx = (u.x - s.px) * dir;
      const dy = Math.abs(u.y - s.py);
      if (dx >= -18 && dx <= range && dy <= (isFinisher ? 54 : 44)) {
        hitAny = true;
        damageUnit(s, u, s.profile.atk * mult, {
          knockbackX: dir * (isFinisher ? 142 : isCross ? 68 : 42),
          launchZ: isFinisher ? 158 : step === 1 ? 52 : 0,
          stunSec: isFinisher && isHammer ? 0.55 : 0,
          stagger: isFinisher ? 26 : 12,
          styleGain: isFinisher ? 15 : 8,
          color: s.weaponColor,
          allowHitNeutral: true,
        });
      }
    }
    if (hitAny && !isFinisher) {
      s.hitstopSec = Math.max(s.hitstopSec, 0.016);
    }

    // 4th-hit Finisher of Blademaster unleashes a blazing piercing CUDA Crescent Wave!
    if (!isHammer && isFinisher) {
      s.projectiles.push({
        id: s.nextId++,
        from: 'player',
        x: s.px + dir * 28,
        y: s.py - 18,
        vx: dir * 355,
        vy: 0,
        radius: 18,
        damage: s.profile.atk * 1.25,
        color: s.weaponColor,
        coreColor: '#ffffff',
        life: 0.65,
        pierce: true,
        homing: false,
        shape: 'blade_wave',
        hitIds: new Set(),
      });
    }
  } else {
    // Ranged Archmage Starlight Staff or Summoner Holo-Gauntlets 4-hit combo string!
    const isArchmage = cls.basicAttackStyle === 'ranged_bolt';
    const isFinisher = step === 3;
    const lungePx = [3, 5, 6, 9][step] ?? 4;
    s.px = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + dir * lungePx));

    s.weaponSwingKind = isArchmage ? 'cast' : 'command';
    s.attackAnimSec = isFinisher ? 0.26 : 0.19;
    s.attackAnimMaxSec = s.attackAnimSec;
    s.basicCd = Math.max(0.16, (isFinisher ? 0.32 : 0.24) * speedScale);

    const counts = [1, 2, 3, 5];
    const count = counts[step] ?? 1;
    const dmgScale = [1.05, 0.68, 0.56, 0.46][step] ?? 1;

    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * (isFinisher ? 0.16 : 0.14);
      s.projectiles.push({
        id: s.nextId++,
        from: 'player',
        x: s.px + dir * 22,
        y: s.py - 22,
        vx: dir * Math.cos(spread) * (isFinisher ? 360 : 335),
        vy: Math.sin(spread) * 195,
        radius: isFinisher && i === Math.floor(count / 2) ? 12 : 8,
        damage: s.profile.atk * dmgScale,
        color: s.weaponColor,
        coreColor: cls.secondaryColor,
        life: 0.98,
        pierce: isFinisher && i === Math.floor(count / 2),
        homing: isArchmage,
        shape: isArchmage ? 'star' : 'laser',
        hitIds: new Set(),
      });
    }

    if (isFinisher) {
      s.vfx.push({
        id: s.nextId++,
        kind: 'ring_wave',
        x: s.px + dir * 24,
        y: s.py - 12,
        radius: 54,
        color: s.weaponColor,
        color2: cls.secondaryColor,
        life: 0.28,
        maxLife: 0.28,
      });
      // Finisher air-juggle push if an enemy is crowding close
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - s.px, u.y - s.py) <= 78) {
          damageUnit(s, u, s.profile.atk * 0.65, {
            knockbackX: dir * 95,
            launchZ: 105,
            stagger: 16,
            color: s.weaponColor,
          });
        }
      }
    }
  }
}

export function triggerDodgeDash(s: CombatSessionState) {
  if (s.phase !== 'fighting' || s.dashCd > 0) return;
  const dir = s.facing === 0 ? 1 : -1;
  s.dashSec = 0.22;
  s.invulnSec = Math.max(s.invulnSec, 0.44);
  s.dashCd = Math.max(0.72, 1.32 * (1 - s.profile.cdrPct / 100));
  s.dashVx = dir * 405;
  s.dashVy = 0;

  // Check Perfect Dodge: inside any Boss/Enemy telegraph circle, Boss sweeping laser lane, or close enemy projectile!
  const insideTelegraph = s.units.some((u) => {
    if (u.telegraph && Math.hypot(s.px - u.telegraph.x, s.py - u.telegraph.y) <= u.telegraph.radius + 16) {
      return true;
    }
    if (
      u.secondaryTelegraphs?.some(
        (st) => Math.hypot(s.px - st.x, s.py - st.y) <= st.radius + 16
      )
    ) {
      return true;
    }
    if (u.bossLaser && Math.abs(s.py - u.bossLaser.y) <= 26) {
      return true;
    }
    if ((u.windupSec ?? 0) > 0 && Math.hypot(s.px - u.x, s.py - u.y) <= u.radius + 52) {
      return true;
    }
    return false;
  });
  const nearEnemyProjectile = s.projectiles.some(
    (p) => p.from === 'enemy' && Math.hypot(p.x - s.px, p.y - (s.py - 18)) <= 44
  );
  const perfect = insideTelegraph || nearEnemyProjectile;

  if (perfect) {
    s.mp = Math.min(s.maxMp, s.mp + 26);
    s.hitstopSec = Math.max(s.hitstopSec, 0.055);
    addStyleScore(s, 75);
    s.vfx.push({
      id: s.nextId++,
      kind: 'ring_wave',
      x: s.px,
      y: s.py,
      radius: 72,
      color: '#22d3ee',
      color2: '#ffffff',
      life: 0.34,
      maxLife: 0.34,
    });
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 54,
      text: '⚡ 极限闪避 +26 MP!',
      color: '#22d3ee',
      crit: true,
      life: 1.05,
      maxLife: 1.05,
    });

    // DeepMind 2pc Set Bonus Live Combat Proc: Perfect Dodge fires automatic cyan Counter-Beam!
    if (s.profile.activeSetBonuses.some((b) => b.companyId === 'deepmind')) {
      const target = s.units
        .filter((u) => u.hp > 0 && u.allegiance !== 'neutral')
        .sort((a, b) => Math.hypot(a.x - s.px, a.y - s.py) - Math.hypot(b.x - s.px, b.y - s.py))[0];
      if (target) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'laser_tracer',
          x: s.px,
          y: s.py - 22,
          x2: target.x,
          y2: target.y - 20,
          width: 10,
          color: '#38bdf8',
          life: 0.32,
          maxLife: 0.32,
        });
        s.vfx.push({
          id: s.nextId++,
          kind: 'lightning_bolt',
          x: s.px,
          y: s.py - 22,
          x2: target.x,
          y2: target.y - 20,
          color: '#38bdf8',
          color2: '#ffffff',
          life: 0.38,
          maxLife: 0.38,
        });
        spawnScorchCrater(s, target.x, target.y, 32, '#38bdf8');
        damageUnit(s, target, s.profile.atk * 2.4, {
          forceCrit: true,
          stunSec: 0.9,
          interrupt: true,
          stagger: 55,
          color: '#38bdf8',
          fromProc: true,
        });
        s.floaters.push({
          id: s.nextId++,
          x: target.x,
          y: target.y - 62,
          text: '⚫ 神之一手反击!',
          color: '#38bdf8',
          crit: true,
          life: 1.15,
          maxLife: 1.15,
        });
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    s.vfx.push({
      id: s.nextId++,
      kind: 'afterimage',
      x: s.px + dir * i * 16,
      y: s.py,
      facing: s.facing,
      color: perfect ? '#22d3ee' : '#38bdf8',
      life: 0.34 - i * 0.04,
      maxLife: 0.34,
    });
  }
}

export function triggerClassSkill(s: CombatSessionState, key: SkillSlotKey): boolean {
  if (s.phase !== 'fighting') return false;
  const cls = RPG_CLASSES[s.profile.classId];
  const skill = cls.skills.find((sk) => sk.key === key);
  if (!skill) return false;
  if (s.skillCds[key] > 0) return false;

  const actualMp = Math.max(4, Math.round(skill.mpCost * (1 - s.profile.mpSavePct / 100)));
  if (s.mp < actualMp) {
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 48,
      text: '蓝量不足!',
      color: '#93c5fd',
      crit: false,
      life: 0.65,
      maxLife: 0.65,
    });
    return false;
  }

  s.mp -= actualMp;
  if (s.profile.classId === 'prompt_archmage') {
    s.mp = Math.min(s.maxMp, s.mp + 8);
  }
  s.skillCds[key] = Math.max(1.2, skill.cooldownSec * (1 - s.profile.cdrPct / 100));
  s.attackAnimSec = 0.3;
  s.attackAnimMaxSec = 0.3;
  s.weaponSwingKind = skill.isUltimate ? 'slam' : 'finisher';
  addStyleScore(s, skill.isUltimate ? 60 : 26);

  const dir = s.facing === 0 ? 1 : -1;
  const dmg = s.profile.atk * skill.damageMultiplier;
  const hasInterrupt = skill.tags.includes('interrupt');

  if (skill.isUltimate) {
    s.cutinSec = 0.95;
    s.cutinTitle = `${cls.name} · ${skill.name}!!`;
    s.cutinColor = skill.accentColor;
    s.hitstopSec = 0.085;
    s.shakeMag = 12;
    s.invulnSec = Math.max(s.invulnSec, 0.95);
  }

  switch (skill.vfxKind) {
    case 'triple_slash': {
      for (let i = 0; i < 3; i++) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'slash_arc',
          x: s.px + dir * (28 + i * 26),
          y: s.py - 20,
          radius: 50 + i * 7,
          facing: s.facing,
          angle: (i - 1) * 0.45,
          thickness: 18 + i * 2,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.36,
          maxLife: 0.36,
        });
      }
      s.px = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + dir * 52));
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral') {
          const dx = (u.x - (s.px - dir * 26)) * dir;
          if (dx >= -25 && dx <= skill.rangePx + 24 && Math.abs(u.y - s.py) <= 60) {
            damageUnit(s, u, dmg, {
              knockbackX: dir * 135,
              launchZ: 125,
              stagger: 42,
              color: skill.accentColor,
            });
          }
        }
      }
      break;
    }

    case 'blink_dash':
    case 'shield_charge': {
      const startX = s.px;
      const endX = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + dir * skill.rangePx));
      s.px = endX;
      s.invulnSec = Math.max(s.invulnSec, 0.58);
      for (let i = 0; i < 6; i++) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'afterimage',
          x: startX + ((endX - startX) * i) / 5,
          y: s.py,
          facing: s.facing,
          color: skill.accentColor,
          life: 0.44,
          maxLife: 0.44,
        });
      }
      s.vfx.push({
        id: s.nextId++,
        kind: 'laser_tracer',
        x: startX,
        y: s.py - 22,
        x2: endX,
        y2: s.py - 22,
        width: 8,
        color: skill.accentColor,
        life: 0.26,
        maxLife: 0.26,
      });
      const lo = Math.min(startX, endX) - 24;
      const hi = Math.max(startX, endX) + 24;
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral' && u.x >= lo && u.x <= hi && Math.abs(u.y - s.py) <= 54) {
          damageUnit(s, u, dmg, {
            knockbackX: dir * 115,
            stunSec: skill.tags.includes('stun') ? 2.0 : 0.45,
            interrupt: hasInterrupt,
            stagger: hasInterrupt ? 75 : 36,
            color: skill.accentColor,
          });
        }
      }
      break;
    }

    case 'ground_slam': {
      s.shakeMag = Math.max(s.shakeMag, 8);
      s.weaponSwingKind = 'slam';
      const slamX = Math.max(ARENA_MIN_X + 12, Math.min(ARENA_MAX_X - 12, s.px + dir * 24));
      spawnScorchCrater(s, slamX, s.py, 58, skill.accentColor);
      s.vfx.push({
        id: s.nextId++,
        kind: 'ring_wave',
        x: slamX,
        y: s.py,
        radius: skill.rangePx,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: 0.48,
        maxLife: 0.48,
      });
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - slamX, u.y - s.py) <= skill.rangePx) {
          damageUnit(s, u, dmg, {
            knockbackX: (u.x >= s.px ? 1 : -1) * 105,
            launchZ: 158,
            stunSec: 1.4,
            stagger: 58,
            color: skill.accentColor,
          });
        }
      }
      break;
    }

    case 'orbital_blade_rain':
    case 'mech_carpet_bomb': {
      const count = skill.vfxKind === 'orbital_blade_rain' ? 10 : 8;
      for (let i = 0; i < count; i++) {
        const bx = 85 + i * ((RPG_W - 170) / (count - 1));
        const by = 180 + ((i * 53) % 108);
        s.vfx.push({
          id: s.nextId++,
          kind: 'sky_beam',
          x: bx,
          y: by,
          radius: 36,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.76,
          maxLife: 0.76,
        });
        if (i % 2 === 0) {
          spawnScorchCrater(s, bx, by, 34, skill.accentColor);
        }
      }
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral') {
          damageUnit(s, u, dmg, {
            launchZ: 148,
            stunSec: 1.5,
            interrupt: true,
            stagger: 120,
            color: skill.accentColor,
          });
        }
      }
      break;
    }

    case 'missile_barrage': {
      for (let i = 0; i < 7; i++) {
        const spread = (i - 3) * 0.16;
        s.projectiles.push({
          id: s.nextId++,
          from: 'player',
          x: s.px + dir * 18,
          y: s.py - 22,
          vx: dir * Math.cos(spread) * 320,
          vy: Math.sin(spread) * 215,
          radius: 9,
          damage: dmg * 0.35,
          color: skill.accentColor,
          coreColor: skill.secondaryColor,
          life: 1.38,
          pierce: false,
          homing: true,
          shape: 'star',
          hitIds: new Set(),
        });
      }
      break;
    }

    case 'gravity_vortex':
    case 'singularity_collapse': {
      const isUlt = skill.vfxKind === 'singularity_collapse';
      const vx = Math.max(ARENA_MIN_X + 60, Math.min(ARENA_MAX_X - 60, s.px + dir * (isUlt ? 160 : 125)));
      const vy = s.py;
      s.vfx.push({
        id: s.nextId++,
        kind: 'vortex',
        x: vx,
        y: vy,
        radius: isUlt ? 155 : 98,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: isUlt ? 2.8 : 3.5,
        maxLife: isUlt ? 2.8 : 3.5,
        pullStrength: isUlt ? 165 : 102,
        tickDamage: dmg * (isUlt ? 0.32 : 0.23),
        tickCd: 0.1,
      });
      if (isUlt) {
        spawnScorchCrater(s, vx, vy, 70, skill.accentColor);
        for (const u of s.units) {
          if (u.hp > 0 && u.allegiance !== 'neutral') {
            damageUnit(s, u, dmg * 0.58, {
              stunSec: 1.6,
              interrupt: true,
              stagger: 120,
              color: skill.secondaryColor,
            });
          }
        }
      }
      break;
    }

    case 'chain_lightning': {
      const hostiles = s.units
        .filter((u) => u.hp > 0 && u.allegiance !== 'neutral')
        .sort((a, b) => Math.hypot(a.x - s.px, a.y - s.py) - Math.hypot(b.x - s.px, b.y - s.py))
        .slice(0, 5);
      let prevX = s.px;
      let prevY = s.py - 24;
      for (const target of hostiles) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'lightning_bolt',
          x: prevX,
          y: prevY,
          x2: target.x,
          y2: target.y - 20,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.46,
          maxLife: 0.46,
        });
        damageUnit(s, target, dmg * 0.88, { stunSec: 1.25, stagger: 48, color: skill.accentColor });
        prevX = target.x;
        prevY = target.y - 20;
      }
      break;
    }

    case 'deploy_turret': {
      const turrets = s.summons.filter((sm) => sm.kind === 'turret');
      if (turrets.length >= 2) {
        const oldest = turrets[0];
        s.summons = s.summons.filter((sm) => sm.id !== oldest.id);
      }
      const tx = Math.max(ARENA_MIN_X + 20, Math.min(ARENA_MAX_X - 20, s.px + dir * 34));
      s.summons.push({
        id: s.nextId++,
        kind: 'turret',
        x: tx,
        y: s.py,
        vx: 0,
        vy: 0,
        life: 11.0,
        maxLife: 11.0,
        fireCd: 0.2,
        damage: s.profile.atk * 0.88,
        color: skill.accentColor,
        accent: skill.secondaryColor,
        angle: dir === 1 ? 0 : Math.PI,
        muzzleFlashSec: 0,
      });
      addParticles(s, tx, s.py - 16, skill.accentColor, 12);
      break;
    }

    case 'butterfly_swarm': {
      for (let i = 0; i < 5; i++) {
        const ang = (Math.PI * 2 * i) / 5;
        s.summons.push({
          id: s.nextId++,
          kind: 'butterfly',
          x: s.px + Math.cos(ang) * 26,
          y: s.py - 18 + Math.sin(ang) * 16,
          vx: Math.cos(ang) * 85,
          vy: Math.sin(ang) * 65,
          life: 5.8,
          maxLife: 5.8,
          fireCd: 0,
          damage: dmg * 0.46,
          color: skill.accentColor,
          accent: skill.secondaryColor,
        });
      }
      break;
    }

    case 'resonance_shield':
    case 'aegis_dome': {
      const shieldAmt = Math.round(s.maxHp * (skill.vfxKind === 'aegis_dome' ? 0.28 : 0.22));
      s.shield = Math.min(s.maxHp * 0.65, s.shield + shieldAmt);
      if (skill.tags.includes('heal')) {
        s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.14));
      }
      s.vfx.push({
        id: s.nextId++,
        kind: 'ring_wave',
        x: s.px,
        y: s.py,
        radius: skill.rangePx,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: 0.48,
        maxLife: 0.48,
      });
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - s.px, u.y - s.py) <= skill.rangePx) {
          damageUnit(s, u, dmg, {
            knockbackX: (u.x >= s.px ? 1 : -1) * 150,
            stagger: 40,
            color: skill.accentColor,
          });
        }
      }
      break;
    }

    case 'holy_pillars': {
      s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.22));
      for (let i = 0; i < 3; i++) {
        const px = Math.max(ARENA_MIN_X + 30, Math.min(ARENA_MAX_X - 30, s.px + dir * (65 + i * 58)));
        s.vfx.push({
          id: s.nextId++,
          kind: 'sky_beam',
          x: px,
          y: s.py,
          radius: 44,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.64,
          maxLife: 0.64,
        });
        spawnScorchCrater(s, px, s.py, 32, skill.accentColor);
        for (const u of s.units) {
          if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - px, u.y - s.py) <= 60) {
            damageUnit(s, u, dmg * 0.85, { stunSec: 1.15, stagger: 48, color: skill.accentColor });
          }
        }
      }
      break;
    }

    case 'alignment_sanctuary': {
      s.invulnSec = Math.max(s.invulnSec, 3.0);
      s.shield = Math.min(s.maxHp * 0.72, s.shield + Math.round(s.maxHp * 0.35));
      s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.24));
      s.vfx.push({
        id: s.nextId++,
        kind: 'sanctuary_hex',
        x: RPG_W / 2,
        y: 232,
        radius: 215,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: 3.0,
        maxLife: 3.0,
      });
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral') {
          damageUnit(s, u, dmg, {
            stunSec: 2.0,
            interrupt: true,
            stagger: 120,
            color: skill.accentColor,
          });
        }
      }
      break;
    }
  }
  return true;
}

export function triggerEquippedGearSkill(s: CombatSessionState): boolean {
  const gs = s.profile.activeGearSkill;
  if (s.phase !== 'fighting' || !gs || s.gearSkillCd > 0) return false;
  s.gearSkillCd = Math.max(2.5, gs.cooldownSec * (1 - s.profile.cdrPct / 100));
  const dir = s.facing === 0 ? 1 : -1;
  addStyleScore(s, 35);

  s.floaters.push({
    id: s.nextId++,
    x: s.px,
    y: s.py - 56,
    text: `✦ 装备技·${gs.name}`,
    color: gs.vfxColor,
    crit: true,
    life: 1.0,
    maxLife: 1.0,
  });

  if (gs.effect === 'aegis_cleanse') {
    s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.2));
    s.shield = Math.min(s.maxHp * 0.65, s.shield + Math.round(s.maxHp * 0.25));
    s.vfx.push({
      id: s.nextId++,
      kind: 'ring_wave',
      x: s.px,
      y: s.py,
      radius: 140,
      color: gs.vfxColor,
      color2: '#fef08a',
      life: 0.45,
      maxLife: 0.45,
    });
  } else if (gs.effect === 'moe_burst') {
    s.mp = Math.min(s.maxMp, s.mp + 45);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      s.projectiles.push({
        id: s.nextId++,
        from: 'player',
        x: s.px,
        y: s.py - 18,
        vx: Math.cos(a) * 290,
        vy: Math.sin(a) * 205,
        radius: 12,
        damage: s.profile.atk * 1.65,
        color: gs.vfxColor,
        coreColor: '#ffffff',
        life: 0.72,
        pierce: true,
        homing: false,
        shape: 'blade_wave',
        hitIds: new Set(),
      });
    }
  } else if (gs.effect === 'cuda_wave') {
    s.mp = Math.min(s.maxMp, s.mp + 15);
    s.projectiles.push({
      id: s.nextId++,
      from: 'player',
      x: s.px + dir * 24,
      y: s.py - 18,
      vx: dir * 375,
      vy: 0,
      radius: 26,
      damage: s.profile.atk * 2.55,
      color: gs.vfxColor,
      coreColor: '#ecfccb',
      life: 0.88,
      pierce: true,
      homing: false,
      shape: 'blade_wave',
      hitIds: new Set(),
    });
  } else {
    spawnScorchCrater(s, s.px, s.py, 52, gs.vfxColor);
    s.vfx.push({
      id: s.nextId++,
      kind: 'ring_wave',
      x: s.px,
      y: s.py,
      radius: 175,
      color: gs.vfxColor,
      color2: '#ffffff',
      life: 0.5,
      maxLife: 0.5,
    });
    for (const u of s.units) {
      if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - s.px, u.y - s.py) <= 190) {
        damageUnit(s, u, s.profile.atk * 2.45, {
          stunSec: 1.0,
          interrupt: true,
          stagger: 60,
          color: gs.vfxColor,
        });
      }
    }
  }
  return true;
}

/** Neutral Faction [R] Ally Reinforcement Strike: aerial drone volley + team heal! */
export function triggerFactionAllyStrike(s: CombatSessionState): boolean {
  if (s.phase !== 'fighting' || s.allyStrikeCd > 0) return false;
  const faction = NEUTRAL_FACTIONS[s.stage.neutralFaction];

  if (s.neutralProvokedCount > 0) {
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 56,
      text: `⚠️ 「${faction.name}」已交恶 · 拒绝支援!`,
      color: '#fb7185',
      crit: true,
      life: 1.2,
      maxLife: 1.2,
    });
    return false;
  }

  const baseCd = s.neutralStandingFriendly ? 12.5 : 16.0;
  s.allyStrikeCd = Math.max(8, baseCd * (1 - s.profile.cdrPct / 100));
  addStyleScore(s, 40);

  // Team Healing Pulse (+15% HP, or +20% HP when friendly standing!)
  const healPct = s.neutralStandingFriendly ? 20 : 15;
  const healAmt = Math.round((s.maxHp * healPct) / 100);
  s.hp = Math.min(s.maxHp, s.hp + healAmt);
  s.vfx.push({
    id: s.nextId++,
    kind: 'ring_wave',
    x: s.px,
    y: s.py,
    radius: 115,
    color: '#34d399',
    color2: '#fde047',
    life: 0.52,
    maxLife: 0.52,
  });

  // Summon 3 sweeping aerial orbital ally drones across the sky!
  for (let i = 0; i < 3; i++) {
    s.summons.push({
      id: s.nextId++,
      kind: 'orbital_mech',
      x: -24 - i * 48,
      y: 74 + i * 20,
      vx: 270,
      vy: 0,
      life: 2.9,
      maxLife: 2.9,
      fireCd: 0.16 + i * 0.12,
      damage: s.profile.atk * 0.72,
      color: faction.accentColor,
      accent: '#fde047',
    });
  }

  // Immediate 5-beam aerial support saturation volley across hostiles!
  const hostiles = s.units.filter((u) => u.hp > 0 && u.allegiance !== 'neutral');
  for (let i = 0; i < 5; i++) {
    const t = hostiles[i % Math.max(1, hostiles.length)];
    const bx = t ? t.x + (i - 2) * 14 : 180 + i * 90;
    const by = t ? t.y : 228 + (i % 2 === 0 ? -18 : 18);
    s.vfx.push({
      id: s.nextId++,
      kind: 'sky_beam',
      x: bx,
      y: by,
      radius: 30,
      color: faction.accentColor,
      color2: '#fde047',
      life: 0.62,
      maxLife: 0.62,
    });
    spawnScorchCrater(s, bx, by, 30, faction.accentColor);
  }

  for (const u of hostiles) {
    damageUnit(s, u, s.profile.atk * 1.9, {
      launchZ: 110,
      stunSec: 1.0,
      interrupt: true,
      stagger: 65,
      color: faction.accentColor,
    });
  }

  s.shakeMag = Math.max(s.shakeMag, 7.5);
  s.floaters.push({
    id: s.nextId++,
    x: s.px,
    y: s.py - 60,
    text: `📡 ${faction.name} 空中支援 +${healPct}% HP!`,
    color: '#34d399',
    crit: true,
    life: 1.35,
    maxLife: 1.35,
  });
  return true;
}

function hurtPlayer(s: CombatSessionState, rawDmg: number, attacker?: CombatantUnit) {
  if (s.invulnSec > 0 || s.phase !== 'fighting') return;

  // Summoner passive: +6% damage reduction per active summon
  const summonDr =
    s.profile.classId === 'agent_summoner' ? Math.min(0.3, s.summons.length * 0.06) : 0;
  const reduced = Math.max(4, Math.round((rawDmg - s.profile.def * 0.45) * (1 - summonDr)));
  let remain = reduced;
  if (s.shield > 0) {
    const absorb = Math.min(s.shield, remain);
    s.shield -= absorb;
    remain -= absorb;
  }
  if (remain > 0) {
    s.hp = Math.max(0, s.hp - remain);
    s.hitFlashSec = 0.22;
    s.shakeMag = Math.max(s.shakeMag, 4.8);
    // Taking unshielded HP damage drops Style Rank score!
    addStyleScore(s, -85);
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 46,
      text: `-${remain}`,
      color: '#fb7185',
      crit: false,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  // Anthropic 2pc Set Bonus Live Combat Proc: Taking damage triggers golden Constitutional Retaliation Shockwave!
  if (
    s.profile.activeSetBonuses.some((b) => b.companyId === 'anthropic') &&
    (s.setProcCds.anthropic ?? 0) <= 0
  ) {
    s.setProcCds.anthropic = 1.6;
    s.shield = Math.min(s.maxHp * 0.65, s.shield + Math.round(s.maxHp * 0.06));
    spawnScorchCrater(s, s.px, s.py, 42, '#f59e0b');
    s.vfx.push({
      id: s.nextId++,
      kind: 'ring_wave',
      x: s.px,
      y: s.py,
      radius: 128,
      color: '#f59e0b',
      color2: '#fef08a',
      life: 0.45,
      maxLife: 0.45,
    });
    for (const u of s.units) {
      if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - s.px, u.y - s.py) <= 132) {
        damageUnit(s, u, s.profile.atk * 1.15, {
          knockbackX: (u.x >= s.px ? 1 : -1) * 125,
          stunSec: 0.5,
          stagger: 32,
          color: '#f59e0b',
          fromProc: true,
        });
      }
    }
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 60,
      text: '🛡️ 宪法反震!',
      color: '#fbbf24',
      crit: true,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  // Paladin passive reflects 25% damage & restores 6 MP!
  if (s.profile.classId === 'alignment_paladin') {
    s.mp = Math.min(s.maxMp, s.mp + 6);
    if (attacker && attacker.hp > 0 && attacker.allegiance !== 'neutral') {
      damageUnit(s, attacker, Math.max(6, Math.round(rawDmg * 0.25)), {
        color: '#fbbf24',
        fromProc: true,
      });
    }
  }
  s.invulnSec = 0.36;
  if (s.hp <= 0) {
    s.phase = 'defeat';
  }
}

export function collectNearbyLoot(s: CombatSessionState, magnetRadius = 46): number {
  let count = 0;
  s.lootBeacons = s.lootBeacons.filter((b) => {
    if (Math.hypot(b.x - s.px, b.y - s.py) <= magnetRadius) {
      s.collectedLoot.push(b.item);
      const tpl = EQUIPMENT_BY_ID[b.item.templateId];
      const rm = GEAR_RARITY_META[b.item.rarity];
      s.floaters.push({
        id: s.nextId++,
        x: b.x,
        y: b.y - 26,
        text: `✦ [${rm.label}] ${tpl?.name ?? '装备'}`,
        color: rm.color,
        crit: b.item.rarity === 'epic' || b.item.rarity === 'mythic',
        life: 1.4,
        maxLife: 1.4,
      });
      count += 1;
      return false;
    }
    return true;
  });
  return count;
}

function detonateTelegraph(s: CombatSessionState, u: CombatantUnit, tg: TelegraphCircle) {
  s.shakeMag = Math.max(s.shakeMag, 8.5);
  spawnScorchCrater(s, tg.x, tg.y, Math.round(tg.radius * 0.72), tg.color);
  s.vfx.push({
    id: s.nextId++,
    kind: 'ring_wave',
    x: tg.x,
    y: tg.y,
    radius: tg.radius,
    color: tg.color,
    color2: '#fef08a',
    life: 0.45,
    maxLife: 0.45,
  });
  addParticles(s, tg.x, tg.y, tg.color, 18, 150);
  if (Math.hypot(s.px - tg.x, s.py - tg.y) <= tg.radius + 10) {
    hurtPlayer(s, tg.damage, u);
  }
}

export function stepCombatSimulation(
  s: CombatSessionState,
  dtRaw: number,
  input: { left: boolean; right: boolean; up: boolean; down: boolean }
) {
  const dt = Math.min(0.05, dtRaw);
  if (s.phase !== 'fighting') return;

  if (s.hitstopSec > 0) {
    s.hitstopSec = Math.max(0, s.hitstopSec - dt);
    return;
  }

  s.elapsedSec += dt;
  s.waveBannerSec = Math.max(0, s.waveBannerSec - dt);
  s.cutinSec = Math.max(0, s.cutinSec - dt);
  s.roomTransitionFlashSec = Math.max(0, s.roomTransitionFlashSec - dt);
  s.invulnSec = Math.max(0, s.invulnSec - dt);
  s.hitFlashSec = Math.max(0, s.hitFlashSec - dt);
  s.attackAnimSec = Math.max(0, s.attackAnimSec - dt);
  s.dashCd = Math.max(0, s.dashCd - dt);
  s.basicCd = Math.max(0, s.basicCd - dt);
  s.gearSkillCd = Math.max(0, s.gearSkillCd - dt);
  s.allyStrikeCd = Math.max(0, s.allyStrikeCd - dt);
  s.styleRankFlashSec = Math.max(0, s.styleRankFlashSec - dt);
  s.shakeMag = Math.max(0, s.shakeMag - dt * 24);
  s.mp = Math.min(s.maxMp, s.mp + 7.5 * dt);

  for (const key of Object.keys(s.setProcCds)) {
    s.setProcCds[key] = Math.max(0, s.setProcCds[key] - dt);
  }

  (['U', 'I', 'O', 'L'] as SkillSlotKey[]).forEach((k) => {
    s.skillCds[k] = Math.max(0, s.skillCds[k] - dt);
  });

  if (s.comboStringResetSec > 0) {
    s.comboStringResetSec -= dt;
    if (s.comboStringResetSec <= 0) s.comboStep = 0;
  }

  if (s.comboTimerSec > 0) {
    s.comboTimerSec -= dt;
    if (s.comboTimerSec <= 0) {
      s.comboCount = 0;
      s.blademasterHeatStacks = 0;
    }
  }

  // Smooth Style Rank slow decay when idle
  if (s.styleDecayDelaySec > 0) {
    s.styleDecayDelaySec = Math.max(0, s.styleDecayDelaySec - dt);
  } else if (s.styleScore > 0) {
    const decayRate = s.styleScore >= 360 ? 22 : 12;
    s.styleScore = Math.max(0, s.styleScore - decayRate * dt);
    s.styleRank = computeStyleRank(s.styleScore).rank;
  }

  // Player Movement / Dash
  if (s.dashSec > 0) {
    s.dashSec = Math.max(0, s.dashSec - dt);
    s.px = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + s.dashVx * dt));
    s.py = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, s.py + s.dashVy * dt));
  } else {
    let dx = 0;
    let dy = 0;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const m = Math.hypot(dx, dy);
      s.px = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + (dx / m) * s.profile.speed * dt));
      s.py = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, s.py + (dy / m) * s.profile.speed * 0.78 * dt));
      if (dx !== 0) s.facing = dx > 0 ? 0 : 1;
    }
  }

  // True DNF Multi-Room Gate Traversal: walk right into the glowing GO -> portal!
  if (s.goGateOpen && s.px >= RPG_W - 74) {
    advanceToNextRoomIfReady(s);
    return;
  }

  // Auto-pickup loot beacons when walking over them!
  collectNearbyLoot(s, 38);

  // Update Summons (RAG Turrets, Multimodal Butterflies, & Aerial Orbital Support Drones)
  s.summons = s.summons.filter((sm) => {
    sm.life -= dt;
    if (sm.life <= 0) return false;
    if (sm.muzzleFlashSec) sm.muzzleFlashSec = Math.max(0, sm.muzzleFlashSec - dt);

    const hostiles = s.units.filter((u) => u.hp > 0 && u.allegiance !== 'neutral');
    const target = hostiles.sort(
      (a, b) => Math.hypot(a.x - sm.x, a.y - sm.y) - Math.hypot(b.x - sm.x, b.y - sm.y)
    )[0];

    if (sm.kind === 'turret') {
      if (target) {
        sm.angle = Math.atan2(target.y - 16 - (sm.y - 17), target.x - sm.x);
      }
      sm.fireCd -= dt;
      if (sm.fireCd <= 0 && target) {
        sm.fireCd = 0.52;
        sm.muzzleFlashSec = 0.12;
        const barrelX = sm.x + Math.cos(sm.angle ?? 0) * 16;
        const barrelY = sm.y - 17 + Math.sin(sm.angle ?? 0) * 16;
        // Solid glowing laser tracer beam!
        s.vfx.push({
          id: s.nextId++,
          kind: 'laser_tracer',
          x: barrelX,
          y: barrelY,
          x2: target.x,
          y2: target.y - 18,
          width: 4,
          color: sm.color,
          life: 0.14,
          maxLife: 0.14,
        });
        const d = Math.max(1, Math.hypot(target.x - sm.x, target.y - sm.y));
        s.projectiles.push({
          id: s.nextId++,
          from: 'ally',
          x: barrelX,
          y: barrelY,
          vx: ((target.x - sm.x) / d) * 380,
          vy: ((target.y - sm.y) / d) * 380,
          radius: 6,
          damage: sm.damage,
          color: sm.color,
          coreColor: '#ffffff',
          life: 0.85,
          pierce: false,
          homing: false,
          shape: 'laser',
          hitIds: new Set(),
        });
      }
    } else if (sm.kind === 'butterfly') {
      // Emit subtle fairy-neon wing dust trails!
      if (Math.random() < 0.35) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'particle',
          x: sm.x,
          y: sm.y,
          vx: -sm.vx * 0.12 + (Math.random() - 0.5) * 20,
          vy: -12 + (Math.random() - 0.5) * 16,
          radius: 2,
          color: sm.accent,
          life: 0.24,
          maxLife: 0.24,
        });
      }
      if (target) {
        const d = Math.max(1, Math.hypot(target.x - sm.x, target.y - sm.y));
        sm.vx += (((target.x - sm.x) / d) * 270 - sm.vx) * Math.min(1, 4.8 * dt);
        sm.vy += (((target.y - sm.y) / d) * 270 - sm.vy) * Math.min(1, 4.8 * dt);
        if (d < target.radius + 14) {
          damageUnit(s, target, sm.damage, { color: sm.color, stagger: 12 });
          addParticles(s, sm.x, sm.y, sm.accent, 9);
          return false;
        }
      }
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
    } else if (sm.kind === 'orbital_mech') {
      sm.x += sm.vx * dt;
      sm.fireCd -= dt;
      if (sm.fireCd <= 0 && target && sm.x > 16 && sm.x < RPG_W - 16) {
        sm.fireCd = 0.26;
        s.vfx.push({
          id: s.nextId++,
          kind: 'laser_tracer',
          x: sm.x,
          y: sm.y + 8,
          x2: target.x,
          y2: target.y - 18,
          width: 5,
          color: sm.color,
          life: 0.18,
          maxLife: 0.18,
        });
        damageUnit(s, target, sm.damage, { color: sm.color, stagger: 14, fromProc: true });
      }
      if (sm.x > RPG_W + 70) return false;
    }
    return true;
  });

  // Update VFX (including persistent gravity vortex pull + tick damage!)
  s.vfx = s.vfx.filter((fx) => {
    fx.life -= dt;
    if (fx.life <= 0) return false;
    if (fx.kind === 'particle') {
      fx.x += (fx.vx ?? 0) * dt;
      fx.y += (fx.vy ?? 0) * dt;
      fx.vy = (fx.vy ?? 0) + 180 * dt;
    } else if (fx.kind === 'vortex' && fx.radius) {
      fx.tickCd = (fx.tickCd ?? 0) - dt;
      for (const u of s.units) {
        if (u.hp <= 0 || u.allegiance === 'neutral') continue;
        const d = Math.hypot(fx.x - u.x, fx.y - u.y);
        if (d <= fx.radius) {
          if (d > 8 && fx.pullStrength) {
            const pull = fx.pullStrength * (u.kind === 'boss' ? 0.35 : 1) * dt;
            u.x += ((fx.x - u.x) / d) * pull;
            u.y += ((fx.y - u.y) / d) * pull;
          }
          if (fx.tickCd <= 0 && fx.tickDamage) {
            damageUnit(s, u, fx.tickDamage, { color: fx.color, stagger: 10 });
          }
        }
      }
      if (fx.tickCd <= 0) fx.tickCd = 0.4;
    }
    return true;
  });

  // Update Projectiles
  s.projectiles = s.projectiles.filter((p) => {
    p.life -= dt;
    if (p.life <= 0) return false;
    if (p.homing && p.from === 'player') {
      const target = s.units
        .filter((u) => u.hp > 0 && u.allegiance !== 'neutral' && !p.hitIds.has(u.id))
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (target) {
        const d = Math.max(1, Math.hypot(target.x - p.x, target.y - p.y));
        p.vx += (((target.x - p.x) / d) * 335 - p.vx) * Math.min(1, 5.8 * dt);
        p.vy += (((target.y - p.y) / d) * 335 - p.vy) * Math.min(1, 5.8 * dt);
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.from === 'player' || p.from === 'ally') {
      for (const u of s.units) {
        if (u.hp <= 0 || u.allegiance === 'neutral' || p.hitIds.has(u.id)) continue;
        if (Math.hypot(u.x - p.x, u.y - 16 - p.y) <= u.radius + p.radius) {
          p.hitIds.add(u.id);
          damageUnit(s, u, p.damage, { color: p.color, stagger: p.pierce ? 18 : 10 });
          if (!p.pierce) return false;
        }
      }
    } else if (Math.hypot(s.px - p.x, s.py - 18 - p.y) <= 18 + p.radius) {
      hurtPlayer(s, p.damage);
      return false;
    }
    return p.x >= -36 && p.x <= RPG_W + 36 && p.y >= 54 && p.y <= RPG_H + 36;
  });

  // Update Units (Distinct Mob AI + 2-Phase Bosses + Neutral Patrol/Rescue!)
  const spawnedReinforcements: CombatantUnit[] = [];
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    u.hitFlashSec = Math.max(0, u.hitFlashSec - dt);
    u.stunSec = Math.max(0, u.stunSec - dt);
    if (u.bossBreakSec && u.bossBreakSec > 0) {
      u.bossBreakSec = Math.max(0, u.bossBreakSec - dt);
    }

    // DNF Juggle Gravity & Knockback decay
    if (u.z > 0 || u.vz > 0) {
      u.z += u.vz * dt;
      u.vz -= 430 * dt;
      if (u.z <= 0) {
        u.z = 0;
        u.vz = 0;
      }
    }
    u.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, u.x + u.vx * dt));
    u.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, u.y + u.vy * dt));
    u.vx *= Math.max(0, 1 - 6.5 * dt);
    u.vy *= Math.max(0, 1 - 6.5 * dt);

    if (u.stunSec > 0) {
      u.windupSec = 0;
      u.aimLine = undefined;
      continue;
    }

    // Neutral peaceful / rescue unit AI
    if (u.allegiance === 'neutral') {
      const anchorX = u.isRescueTarget ? 342 : 210;
      const patrolX = anchorX + Math.sin(s.elapsedSec * 0.7) * (u.isRescueTarget ? 36 : 86);
      u.facing = patrolX >= u.x ? 0 : 1;
      u.x += (patrolX - u.x) * Math.min(1, 1.4 * dt);
      if (s.neutralStandingFriendly || u.isRescueTarget) {
        u.supportCd -= dt;
        if (u.supportCd <= 0) {
          u.supportCd = 2.0;
          const enemy = s.units.find((e) => e.hp > 0 && e.allegiance === 'hostile');
          if (enemy) {
            const d = Math.max(1, Math.hypot(enemy.x - u.x, enemy.y - u.y));
            s.projectiles.push({
              id: s.nextId++,
              from: 'ally',
              x: u.x,
              y: u.y - 18,
              vx: ((enemy.x - u.x) / d) * 290,
              vy: ((enemy.y - u.y) / d) * 290,
              radius: 7,
              damage: u.atk,
              color: '#34d399',
              coreColor: '#ffffff',
              life: 1.1,
              pierce: false,
              homing: false,
              shape: 'laser',
              hitIds: new Set(),
            });
          }
        }
      }
      continue;
    }

    // Active Boss Sweeping Plasma Laser Beam!
    if (u.bossLaser) {
      const laser = u.bossLaser;
      laser.elapsed += dt;
      if (laser.elapsed >= laser.warnDuration) {
        // Firing & slowly sweeping vertically across arena lane!
        laser.y = Math.max(ARENA_MIN_Y + 12, Math.min(ARENA_MAX_Y - 12, laser.y + laser.sweepVy * dt));
        s.shakeMag = Math.max(s.shakeMag, 4.2);
        if (Math.random() < 0.55) {
          addParticles(s, 40 + Math.random() * (RPG_W - 80), laser.y, laser.color, 2, 120);
        }
        if (laser.elapsed - laser.lastHitTick >= 0.24) {
          laser.lastHitTick = laser.elapsed;
          if (Math.abs(s.py - laser.y) <= 22) {
            hurtPlayer(s, laser.damage, u);
          }
        }
      }
      if (laser.elapsed >= laser.warnDuration + laser.fireDuration) {
        spawnScorchCrater(s, RPG_W * 0.38, laser.y, 40, laser.color);
        u.bossLaser = undefined;
      }
      continue;
    }

    // Active Telegraph Circle Countdown -> Detonation (primary + Phase-2 secondary barrage!)
    let telegraphActive = false;
    if (u.telegraph) {
      telegraphActive = true;
      u.telegraph.elapsed += dt;
      if (u.telegraph.elapsed >= u.telegraph.duration) {
        const tg = u.telegraph;
        u.telegraph = undefined;
        detonateTelegraph(s, u, tg);
      }
    }
    if (u.secondaryTelegraphs && u.secondaryTelegraphs.length > 0) {
      telegraphActive = true;
      const keep: TelegraphCircle[] = [];
      for (const st of u.secondaryTelegraphs) {
        st.elapsed += dt;
        if (st.elapsed >= st.duration) {
          detonateTelegraph(s, u, st);
        } else {
          keep.push(st);
        }
      }
      u.secondaryTelegraphs = keep.length > 0 ? keep : undefined;
    }
    if (telegraphActive) continue;

    // Ranged Mob Aim Line Countdown -> Fire!
    if (u.aimLine) {
      u.aimLine.elapsed += dt;
      u.aimLine.x1 = u.x;
      u.aimLine.y1 = u.y - 16;
      if (u.aimLine.elapsed >= u.aimLine.duration) {
        const ax = u.aimLine.x2 - u.x;
        const ay = u.aimLine.y2 - (u.y - 16);
        const ad = Math.max(1, Math.hypot(ax, ay));
        u.aimLine = undefined;
        if (u.kind === 'hallucination_tome') {
          for (const spread of [-0.14, 0.14]) {
            const ang = Math.atan2(ay, ax) + spread;
            s.projectiles.push({
              id: s.nextId++,
              from: 'enemy',
              x: u.x,
              y: u.y - 16,
              vx: Math.cos(ang) * 185,
              vy: Math.sin(ang) * 155,
              radius: 6,
              damage: u.atk,
              color: u.color,
              coreColor: '#ffffff',
              life: 2.1,
              pierce: false,
              homing: false,
              shape: 'star',
              hitIds: new Set(),
            });
          }
        } else {
          s.projectiles.push({
            id: s.nextId++,
            from: 'enemy',
            x: u.x,
            y: u.y - 16,
            vx: (ax / ad) * 210,
            vy: (ay / ad) * 180,
            radius: 6,
            damage: u.atk,
            color: u.color,
            coreColor: '#ffffff',
            life: 2.1,
            pierce: false,
            homing: false,
            shape: 'laser',
            hitIds: new Set(),
          });
        }
      }
      continue;
    }

    // Melee Mob 0.45s Amber Windup Flash -> Lunge Strike!
    if ((u.windupSec ?? 0) > 0) {
      u.windupSec = Math.max(0, (u.windupSec ?? 0) - dt);
      if (u.windupSec <= 0) {
        u.vx += u.lungeVx ?? 0;
        u.vy += u.lungeVy ?? 0;
        const strikeDist = Math.hypot(s.px - u.x, s.py - u.y);
        if (strikeDist <= u.radius + 36) {
          hurtPlayer(s, u.atk, u);
        }
        addParticles(s, u.x, u.y - 12, '#fbbf24', 6, 85);
      }
      continue;
    }

    const dx = s.px - u.x;
    const dy = s.py - u.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    u.facing = dx >= 0 ? 0 : 1;
    u.attackCd -= dt;

    if (u.kind === 'boss') {
      if (dist > 95) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.74 * dt;
      }
      if (u.attackCd <= 0) {
        const isP2 = u.bossPhase === 2;
        u.attackCd = isP2 ? 1.85 : 2.4;
        const pat = (u.bossPatternIdx ?? 0) % 3;
        u.bossPatternIdx = pat + 1;

        if (pat === 0) {
          // Pattern 1: Multi-Circle Crimson Telegraph Barrage!
          u.telegraph = {
            x: s.px,
            y: s.py,
            radius: isP2 ? 66 : 60,
            elapsed: 0,
            duration: isP2 ? 1.0 : 1.15,
            damage: Math.round(u.atk * 1.45),
            color: u.color,
          };
          if (isP2) {
            u.secondaryTelegraphs = [
              {
                x: Math.max(ARENA_MIN_X + 40, Math.min(ARENA_MAX_X - 40, s.px - 96)),
                y: Math.max(ARENA_MIN_Y + 20, Math.min(ARENA_MAX_Y - 20, s.py - 34)),
                radius: 56,
                elapsed: 0,
                duration: 1.25,
                damage: Math.round(u.atk * 1.35),
                color: u.color,
              },
              {
                x: Math.max(ARENA_MIN_X + 40, Math.min(ARENA_MAX_X - 40, s.px + 96)),
                y: Math.max(ARENA_MIN_Y + 20, Math.min(ARENA_MAX_Y - 20, s.py + 34)),
                radius: 56,
                elapsed: 0,
                duration: 1.4,
                damage: Math.round(u.atk * 1.35),
                color: u.color,
              },
            ];
          }
        } else if (pat === 1) {
          // Pattern 2: Horizontal Sweeping Plasma Laser Beam (dodge vertically with W/S!)
          const sweepDir = s.py > (ARENA_MIN_Y + ARENA_MAX_Y) / 2 ? -1 : 1;
          u.bossLaser = {
            y: Math.max(ARENA_MIN_Y + 18, Math.min(ARENA_MAX_Y - 18, s.py)),
            elapsed: 0,
            warnDuration: isP2 ? 0.85 : 0.95,
            fireDuration: 0.85,
            damage: Math.round(u.atk * 0.95),
            color: u.color,
            sweepVy: sweepDir * (isP2 ? 32 : 20),
            lastHitTick: 0,
          };
        } else {
          // Pattern 3: Spiral Bullet Hell Fan with clean dodge gaps (+ 2 reinforcements in Phase 2!)
          const orbCount = isP2 ? 9 : 6;
          for (let i = 0; i < orbCount; i++) {
            const ang = Math.atan2(dy, dx) + (i - (orbCount - 1) / 2) * (isP2 ? 0.24 : 0.3);
            s.projectiles.push({
              id: s.nextId++,
              from: 'enemy',
              x: u.x,
              y: u.y - 24,
              vx: Math.cos(ang) * (isP2 ? 205 : 185),
              vy: Math.sin(ang) * (isP2 ? 162 : 148),
              radius: 7,
              damage: Math.round(u.atk * 0.85),
              color: u.color,
              coreColor: u.accent,
              life: 2.2,
              pierce: false,
              homing: false,
              shape: 'star',
              hitIds: new Set(),
            });
          }

          if (isP2) {
            const nonBossHostiles = s.units.filter((e) => e.hp > 0 && e.kind !== 'boss' && e.allegiance !== 'neutral').length;
            if (nonBossHostiles < 2) {
              const tierScale = 1 + (s.stage.difficultyTier - 1) * 0.26;
              const mobKind = s.stage.waves[0]?.enemies[0]?.kind ?? 'miner_mech';
              spawnedReinforcements.push(
                createMobUnit(s, mobKind, u.x - 56, Math.max(ARENA_MIN_Y + 18, u.y - 44), tierScale, 0.7),
                createMobUnit(s, mobKind, u.x - 56, Math.min(ARENA_MAX_Y - 18, u.y + 44), tierScale, 1.0)
              );
              s.floaters.push({
                id: s.nextId++,
                x: u.x,
                y: u.y - 62,
                text: '⚠️ 召唤增援部队!',
                color: '#fda4af',
                crit: true,
                life: 1.1,
                maxLife: 1.1,
              });
            }
          }
        }
      }
    } else if (u.kind === 'hallucination_tome' || u.kind === 'scraper_bot') {
      // Ranged Mobs: maintain distance + lock glowing aimLine before firing!
      if (dist > 180) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.75 * dt;
      } else if (dist < 105) {
        u.x -= (dx / dist) * u.speed * 0.55 * dt;
      }
      if (u.attackCd <= 0) {
        u.attackCd = 2.2;
        u.aimLine = {
          x1: u.x,
          y1: u.y - 16,
          x2: s.px,
          y2: s.py - 16,
          elapsed: 0,
          duration: 0.55,
          color: u.accent,
        };
      }
    } else if (u.kind === 'voice_assassin') {
      // Voice Assassin: flank shadow-step teleport behind player + quick windup slash!
      u.teleportCd = Math.max(0, (u.teleportCd ?? 2.4) - dt);
      if (u.teleportCd <= 0 && dist > 68) {
        u.teleportCd = 4.2;
        addParticles(s, u.x, u.y - 16, '#f43f5e', 10, 120);
        const behindX = Math.max(ARENA_MIN_X + 18, Math.min(ARENA_MAX_X - 18, s.px - (s.facing === 0 ? 1 : -1) * 44));
        const behindY = Math.max(ARENA_MIN_Y + 12, Math.min(ARENA_MAX_Y - 12, s.py + (Math.random() - 0.5) * 28));
        s.vfx.push({
          id: s.nextId++,
          kind: 'laser_tracer',
          x: u.x,
          y: u.y - 16,
          x2: behindX,
          y2: behindY - 16,
          width: 4,
          color: '#f43f5e',
          life: 0.24,
          maxLife: 0.24,
        });
        u.x = behindX;
        u.y = behindY;
        addParticles(s, u.x, u.y - 16, '#38bdf8', 10, 115);
        u.windupSec = 0.38;
        u.windupMaxSec = 0.38;
        const ndx = s.px - u.x;
        const ndy = s.py - u.y;
        const nd = Math.max(1, Math.hypot(ndx, ndy));
        u.lungeVx = (ndx / nd) * 190;
        u.lungeVy = (ndy / nd) * 140;
        u.attackCd = 1.5;
      } else if (dist > u.radius + 22) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.78 * dt;
      } else if (u.attackCd <= 0) {
        u.attackCd = 1.35;
        u.windupSec = 0.38;
        u.windupMaxSec = 0.38;
        u.lungeVx = (dx / dist) * 175;
        u.lungeVy = (dy / dist) * 130;
      }
    } else if (u.kind === 'poison_spider') {
      // Agile zigzag rusher + mid-range corrosive orb spit + snappy windup pounce
      const zig = Math.sin(s.elapsedSec * 5 + u.radius) * 45;
      if (dist > 95 && dist < 175 && u.attackCd <= 0) {
        u.attackCd = 2.0;
        s.projectiles.push({
          id: s.nextId++,
          from: 'enemy',
          x: u.x,
          y: u.y - 12,
          vx: (dx / dist) * 195,
          vy: (dy / dist) * 165,
          radius: 6,
          damage: Math.round(u.atk * 0.85),
          color: '#4ade80',
          coreColor: '#d9f99d',
          life: 1.8,
          pierce: false,
          homing: false,
          shape: 'orb',
          hitIds: new Set(),
        });
      } else if (dist > u.radius + 20) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += ((dy / dist) * u.speed * 0.75 + zig * 0.5) * dt;
      } else if (u.attackCd <= 0) {
        u.attackCd = 1.35;
        u.windupSec = 0.35;
        u.windupMaxSec = 0.35;
        u.lungeVx = (dx / dist) * 165;
        u.lungeVy = (dy / dist) * 120;
      }
    } else {
      // Melee Bruisers (miner_mech, redteam_trooper, provoked units): 0.45s amber windup flash -> lunge!
      if (dist > u.radius + 32) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.75 * dt;
      } else if (u.attackCd <= 0) {
        u.attackCd = u.kind === 'redteam_trooper' ? 1.55 : 1.4;
        u.windupSec = 0.45;
        u.windupMaxSec = 0.45;
        u.lungeVx = (dx / dist) * 210;
        u.lungeVy = (dy / dist) * 145;
      }
    }
  }

  if (spawnedReinforcements.length > 0) {
    s.units.push(...spawnedReinforcements);
  }

  // Cleanup dead units & Handle True Multi-Room Gate Unlock / Victory!
  s.units = s.units.filter((u) => u.hp > 0);
  const hostilesAlive = s.units.some((u) => u.allegiance !== 'neutral');
  if (!hostilesAlive) {
    if (s.roomIndex < s.stage.waves.length) {
      if (!s.goGateOpen) {
        s.roomCleared = true;
        s.goGateOpen = true;

        // Room 2 Neutral Rescue Celebration!
        const rescuedUnit = s.units.find((u) => u.isRescueTarget && u.allegiance === 'neutral');
        if (rescuedUnit && !s.neutralRescued) {
          s.neutralRescued = true;
          const healAmt = Math.round(s.maxHp * 0.18);
          s.hp = Math.min(s.maxHp, s.hp + healAmt);
          s.allyStrikeCd = 0;
          addStyleScore(s, 70);
          s.vfx.push({
            id: s.nextId++,
            kind: 'ring_wave',
            x: rescuedUnit.x,
            y: rescuedUnit.y,
            radius: 120,
            color: '#34d399',
            color2: '#fde047',
            life: 0.55,
            maxLife: 0.55,
          });
          s.floaters.push({
            id: s.nextId++,
            x: rescuedUnit.x,
            y: rescuedUnit.y - 44,
            text: '🤝 营救成功! +18% HP & [R] 支援充能!',
            color: '#6ee7b7',
            crit: true,
            life: 1.6,
            maxLife: 1.6,
          });
        }

        s.waveBannerText =
          s.roomIndex + 1 >= s.stage.waves.length
            ? '🔥 房间清空！向右穿过 [BOSS ➔] 领主圣殿传送门（或按 F）'
            : `✨ 房间 ${s.roomIndex + 1} 清空！向右穿过 [GO ➔] 传送门（或按 F）`;
        s.waveBannerSec = 2.8;
      }
    } else {
      // Boss Sanctuary Cleared -> Victory!
      collectNearbyLoot(s, 9999);
      s.roomCleared = true;
      s.phase = 'victory';
    }
  }

  // Update Floaters
  s.floaters = s.floaters.filter((f) => {
    f.life -= dt;
    f.y -= 32 * dt;
    return f.life > 0;
  });
}
