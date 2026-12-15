import type { CharacterSpriteId } from '@/engine/game/types';
import { drawPixelSprite, RPG_H, RPG_W } from '@/engine/world/rpgSceneRenderer';
import {
  EQUIPMENT_BY_ID,
  GEAR_RARITY_META,
  rollEquipmentDrop,
  type OwnedGearItem,
} from './equipmentCatalog';
import type { DungeonStageDef } from './factionsAndDungeons';
import { RPG_CLASSES, type SkillSlotKey } from './rpgClasses';
import type { HeroCombatProfile } from './rpgCombatStore';

export const ARENA_MIN_X = 36;
export const ARENA_MAX_X = RPG_W - 36;
export const ARENA_MIN_Y = 148;
export const ARENA_MAX_Y = RPG_H - 36;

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
  telegraph?: {
    x: number;
    y: number;
    radius: number;
    elapsed: number;
    duration: number;
    damage: number;
    color: string;
  };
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
    | 'cutin_flash';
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
  waveIndex: number; // 0..waves.length-1 then waves.length = BOSS!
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
  comboStep: number;
  comboCount: number;
  maxCombo: number;
  comboTimerSec: number;
  hitFlashSec: number;
  attackAnimSec: number;

  skillCds: Record<SkillSlotKey, number>;
  gearSkillCd: number;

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

const MOB_SPECS: Record<
  'miner_mech' | 'scraper_bot' | 'hallucination_tome' | 'poison_spider' | 'voice_assassin' | 'redteam_trooper',
  { name: string; hp: number; atk: number; speed: number; color: string; accent: string; radius: number }
> = {
  miner_mech: { name: '矿卡僵尸机甲', hp: 220, atk: 20, speed: 56, color: '#f97316', accent: '#fde047', radius: 17 },
  scraper_bot: { name: '盗版爬虫无人机', hp: 150, atk: 16, speed: 74, color: '#fb923c', accent: '#38bdf8', radius: 14 },
  hallucination_tome: { name: '胡说魔导书', hp: 200, atk: 24, speed: 62, color: '#c084fc', accent: '#f472b6', radius: 15 },
  poison_spider: { name: '数据投毒蛛', hp: 185, atk: 22, speed: 84, color: '#a855f7', accent: '#4ade80', radius: 14 },
  voice_assassin: { name: '声纹伪造刺客', hp: 215, atk: 28, speed: 98, color: '#f43f5e', accent: '#38bdf8', radius: 15 },
  redteam_trooper: { name: '越狱红队突击兵', hp: 290, atk: 30, speed: 72, color: '#e11d48', accent: '#fbbf24', radius: 17 },
};

function spawnWaveUnits(session: CombatSessionState) {
  const tierScale = 1 + (session.stage.difficultyTier - 1) * 0.32;
  const isBossWave = session.waveIndex >= session.stage.waves.length;

  if (!isBossWave) {
    const wave = session.stage.waves[session.waveIndex];
    session.waveBannerText = `STAGE ${session.waveIndex + 1} / ${session.stage.waves.length + 1} · 清理敌对据点`;
    session.waveBannerSec = 2.0;

    let idx = 0;
    for (const entry of wave.enemies) {
      const spec = MOB_SPECS[entry.kind];
      for (let i = 0; i < entry.count; i++) {
        idx++;
        const x = 440 + ((idx * 47) % 150);
        const y = 166 + ((idx * 37) % 130);
        session.units.push({
          id: `mob_${session.nextId++}`,
          kind: entry.kind,
          name: spec.name,
          allegiance: 'hostile',
          x,
          y,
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
          attackCd: 0.9 + (idx % 3) * 0.45,
          neutralHitsTaken: 0,
          supportCd: 0,
        });
      }
    }

    // Spawn 1 living Neutral Faction unit on Wave 1 (protect for extra rep; hit 3x -> turns hostile!)
    if (session.waveIndex === 0) {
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
        supportCd: 2.2,
      });
    }
  } else {
    const b = session.stage.boss;
    session.waveBannerText = `⚠️ WARNING · BOSS 降临：${b.name}！`;
    session.waveBannerSec = 2.8;
    session.shakeMag = Math.max(session.shakeMag, 8);
    session.units.push({
      id: b.id,
      kind: 'boss',
      name: `${b.name} · ${b.title}`,
      allegiance: 'hostile',
      x: 510,
      y: 232,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      hp: b.maxHp,
      maxHp: b.maxHp,
      atk: b.atk,
      speed: 54,
      radius: 28,
      color: b.color,
      accent: b.accent,
      facing: 1,
      hitFlashSec: 0,
      stunSec: 0,
      attackCd: 1.8,
      neutralHitsTaken: 0,
      supportCd: 0,
    });
  }
}

export function createCombatSession(
  stage: DungeonStageDef,
  profile: HeroCombatProfile,
  neutralStandingFriendly: boolean
): CombatSessionState {
  const session: CombatSessionState = {
    stage,
    profile,
    neutralStandingFriendly,
    phase: 'fighting',
    waveIndex: 0,
    waveBannerText: '',
    waveBannerSec: 0,
    px: 118,
    py: 238,
    facing: 0,
    hp: profile.maxHp,
    maxHp: profile.maxHp,
    mp: profile.maxMp,
    maxMp: profile.maxMp,
    shield: 0,
    invulnSec: 0.4,
    dashSec: 0,
    dashVx: 0,
    dashVy: 0,
    dashCd: 0,
    basicCd: 0,
    comboStep: 0,
    comboCount: 0,
    maxCombo: 0,
    comboTimerSec: 0,
    hitFlashSec: 0,
    attackAnimSec: 0,
    skillCds: { U: 0, I: 0, O: 0, L: 0 },
    gearSkillCd: 0,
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
  spawnWaveUnits(session);
  return session;
}

function addParticles(
  s: CombatSessionState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 95
) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const spd = speed * (0.45 + Math.random() * 0.85);
    s.vfx.push({
      id: s.nextId++,
      kind: 'particle',
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 20,
      radius: 2 + Math.random() * 2.5,
      color,
      life: 0.28 + Math.random() * 0.24,
      maxLife: 0.52,
    });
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

  const isCrit = Math.random() * 100 < s.profile.critPct;
  const comboBoost = 1 + Math.min(0.35, s.comboCount * 0.015);
  const finalDmg = Math.max(
    1,
    Math.round(rawDmg * comboBoost * (isCrit ? s.profile.critDmgPct / 100 : 1))
  );

  u.hp = Math.max(0, u.hp - finalDmg);
  u.hitFlashSec = 0.12;
  if (opts.knockbackX) u.vx += opts.knockbackX * (u.kind === 'boss' ? 0.25 : 1);
  if (opts.launchZ && u.kind !== 'boss') u.vz = Math.max(u.vz, opts.launchZ);
  if (opts.stunSec) u.stunSec = Math.max(u.stunSec, opts.stunSec * (u.kind === 'boss' ? 0.5 : 1));

  // Interrupt Boss telegraph!
  if (opts.interrupt && u.telegraph) {
    u.telegraph = undefined;
    u.stunSec = Math.max(u.stunSec, 1.8);
    s.floaters.push({
      id: s.nextId++,
      x: u.x,
      y: u.y - 52,
      text: '⚡ 打断蓄力!',
      color: '#38bdf8',
      crit: true,
      life: 1.1,
      maxLife: 1.1,
    });
  }

  // Lifesteal & Combo counter
  if (s.profile.lifestealPct > 0) {
    const heal = Math.max(1, Math.round((finalDmg * s.profile.lifestealPct) / 100));
    s.hp = Math.min(s.maxHp, s.hp + heal);
  }
  s.comboCount += 1;
  s.maxCombo = Math.max(s.maxCombo, s.comboCount);
  s.comboTimerSec = 3.2;

  if (isCrit) {
    s.hitstopSec = Math.max(s.hitstopSec, 0.032);
    s.shakeMag = Math.max(s.shakeMag, 3.2);
  }

  addParticles(s, u.x, u.y - 16 - u.z, opts.color ?? (isCrit ? '#fde047' : '#ffffff'), isCrit ? 8 : 5);
  s.floaters.push({
    id: s.nextId++,
    x: u.x + (Math.random() - 0.5) * 18,
    y: u.y - 32 - u.z,
    text: isCrit ? `💥${finalDmg}` : `${finalDmg}`,
    color: isCrit ? '#fde047' : opts.color ?? '#ffffff',
    crit: isCrit,
    life: 0.75,
    maxLife: 0.75,
  });

  // Kill & DNF Light-Beam Equipment Drop!
  if (u.hp <= 0) {
    s.kills += 1;
    s.mp = Math.min(s.maxMp, s.mp + 10);
    s.hitstopSec = Math.max(s.hitstopSec, u.kind === 'boss' ? 0.1 : 0.04);
    s.shakeMag = Math.max(s.shakeMag, u.kind === 'boss' ? 11 : 4.5);
    addParticles(s, u.x, u.y - 16, u.accent, u.kind === 'boss' ? 28 : 14, u.kind === 'boss' ? 170 : 110);

    const dropChance = u.kind === 'boss' ? 1.0 : 0.34;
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
          x: Math.max(ARENA_MIN_X + 18, Math.min(ARENA_MAX_X - 18, u.x + (d === 0 ? -16 : 22))),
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
  s.comboStep = (s.comboStep + 1) % 3;
  const dir = s.facing === 0 ? 1 : -1;
  s.attackAnimSec = 0.18;

  if (cls.basicAttackStyle === 'melee_blade' || cls.basicAttackStyle === 'heavy_hammer') {
    const isHammer = cls.basicAttackStyle === 'heavy_hammer';
    s.basicCd = isHammer ? 0.34 : 0.24;
    const range = isHammer ? 78 : 74;
    const mult = s.comboStep === 2 ? 1.45 : 1.0;

    s.vfx.push({
      id: s.nextId++,
      kind: 'slash_arc',
      x: s.px + dir * 26,
      y: s.py - 20,
      radius: isHammer ? 46 : 42,
      facing: s.facing,
      angle: s.comboStep === 1 ? -0.35 : 0.15,
      color: cls.accentColor,
      color2: cls.secondaryColor,
      life: 0.22,
      maxLife: 0.22,
    });

    for (const u of s.units) {
      if (u.hp <= 0) continue;
      const dx = (u.x - s.px) * dir;
      const dy = Math.abs(u.y - s.py);
      if (dx >= -14 && dx <= range && dy <= 42) {
        damageUnit(s, u, s.profile.atk * mult, {
          knockbackX: dir * (s.comboStep === 2 ? 120 : 45),
          launchZ: s.comboStep === 2 ? 115 : 0,
          color: cls.accentColor,
          allowHitNeutral: true,
        });
      }
    }

    // 3rd hit of Blademaster fires a crisp CUDA sword wave!
    if (!isHammer && s.comboStep === 2) {
      s.projectiles.push({
        id: s.nextId++,
        from: 'player',
        x: s.px + dir * 24,
        y: s.py - 18,
        vx: dir * 320,
        vy: 0,
        radius: 14,
        damage: s.profile.atk * 1.1,
        color: cls.accentColor,
        coreColor: '#ffffff',
        life: 0.55,
        pierce: true,
        homing: false,
        hitIds: new Set(),
      });
    }
  } else {
    // Ranged Archmage bolts or Summoner laser pulse
    s.basicCd = 0.26;
    const count = s.comboStep === 2 ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - 1) * 0.18;
      s.projectiles.push({
        id: s.nextId++,
        from: 'player',
        x: s.px + dir * 20,
        y: s.py - 22,
        vx: dir * Math.cos(spread) * 330,
        vy: Math.sin(spread) * 190,
        radius: 8,
        damage: s.profile.atk * (count === 3 ? 0.72 : 1.05),
        color: cls.accentColor,
        coreColor: cls.secondaryColor,
        life: 0.95,
        pierce: false,
        homing: cls.basicAttackStyle === 'ranged_bolt',
        hitIds: new Set(),
      });
    }
  }
}

export function triggerDodgeDash(s: CombatSessionState) {
  if (s.phase !== 'fighting' || s.dashCd > 0) return;
  const dir = s.facing === 0 ? 1 : -1;
  s.dashSec = 0.22;
  s.invulnSec = Math.max(s.invulnSec, 0.42);
  s.dashCd = Math.max(0.75, 1.35 * (1 - s.profile.cdrPct / 100));
  s.dashVx = dir * 390;
  s.dashVy = 0;

  // Check if dodging inside any active Boss/Enemy telegraph -> PERFECT DODGE!
  const perfect = s.units.some(
    (u) =>
      u.telegraph &&
      Math.hypot(s.px - u.telegraph.x, s.py - u.telegraph.y) <= u.telegraph.radius + 14
  );
  if (perfect) {
    s.mp = Math.min(s.maxMp, s.mp + 24);
    s.hitstopSec = 0.05;
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 54,
      text: '⚡ 极限闪避 +24 MP!',
      color: '#22d3ee',
      crit: true,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  for (let i = 0; i < 4; i++) {
    s.vfx.push({
      id: s.nextId++,
      kind: 'afterimage',
      x: s.px + dir * i * 16,
      y: s.py,
      facing: s.facing,
      color: '#38bdf8',
      life: 0.32 - i * 0.04,
      maxLife: 0.32,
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
  // Archmage passive restores 8 MP on cast
  if (s.profile.classId === 'prompt_archmage') {
    s.mp = Math.min(s.maxMp, s.mp + 8);
  }
  s.skillCds[key] = Math.max(1.2, skill.cooldownSec * (1 - s.profile.cdrPct / 100));
  s.attackAnimSec = 0.28;

  const dir = s.facing === 0 ? 1 : -1;
  const dmg = s.profile.atk * skill.damageMultiplier;
  const hasInterrupt = skill.tags.includes('interrupt');

  if (skill.isUltimate) {
    s.cutinSec = 0.95;
    s.cutinTitle = `${cls.name} · ${skill.name}!!`;
    s.cutinColor = skill.accentColor;
    s.hitstopSec = 0.08;
    s.shakeMag = 11;
    s.invulnSec = Math.max(s.invulnSec, 0.9);
  }

  switch (skill.vfxKind) {
    case 'triple_slash': {
      for (let i = 0; i < 3; i++) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'slash_arc',
          x: s.px + dir * (28 + i * 24),
          y: s.py - 20,
          radius: 48 + i * 6,
          facing: s.facing,
          angle: (i - 1) * 0.4,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.34,
          maxLife: 0.34,
        });
      }
      s.px = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, s.px + dir * 48));
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral') {
          const dx = (u.x - (s.px - dir * 24)) * dir;
          if (dx >= -25 && dx <= skill.rangePx + 20 && Math.abs(u.y - s.py) <= 58) {
            damageUnit(s, u, dmg, { knockbackX: dir * 130, launchZ: 120, color: skill.accentColor });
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
      s.invulnSec = Math.max(s.invulnSec, 0.55);
      for (let i = 0; i < 5; i++) {
        s.vfx.push({
          id: s.nextId++,
          kind: 'afterimage',
          x: startX + ((endX - startX) * i) / 4,
          y: s.py,
          facing: s.facing,
          color: skill.accentColor,
          life: 0.42,
          maxLife: 0.42,
        });
      }
      const lo = Math.min(startX, endX) - 24;
      const hi = Math.max(startX, endX) + 24;
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral' && u.x >= lo && u.x <= hi && Math.abs(u.y - s.py) <= 52) {
          damageUnit(s, u, dmg, {
            knockbackX: dir * 110,
            stunSec: skill.tags.includes('stun') ? 2.0 : 0.4,
            interrupt: hasInterrupt,
            color: skill.accentColor,
          });
        }
      }
      break;
    }

    case 'ground_slam': {
      s.shakeMag = Math.max(s.shakeMag, 7);
      s.vfx.push({
        id: s.nextId++,
        kind: 'ring_wave',
        x: s.px + dir * 20,
        y: s.py,
        radius: skill.rangePx,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: 0.46,
        maxLife: 0.46,
      });
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - s.px, u.y - s.py) <= skill.rangePx) {
          damageUnit(s, u, dmg, { knockbackX: (u.x >= s.px ? 1 : -1) * 95, launchZ: 150, stunSec: 1.4, color: skill.accentColor });
        }
      }
      break;
    }

    case 'orbital_blade_rain':
    case 'mech_carpet_bomb': {
      const count = skill.vfxKind === 'orbital_blade_rain' ? 10 : 8;
      for (let i = 0; i < count; i++) {
        const bx = 95 + i * ((RPG_W - 190) / (count - 1));
        const by = 182 + ((i * 53) % 105);
        s.vfx.push({
          id: s.nextId++,
          kind: 'sky_beam',
          x: bx,
          y: by,
          radius: 34,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.72,
          maxLife: 0.72,
        });
      }
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral') {
          damageUnit(s, u, dmg, { launchZ: 140, stunSec: 1.5, interrupt: true, color: skill.accentColor });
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
          vx: dir * Math.cos(spread) * 310,
          vy: Math.sin(spread) * 210,
          radius: 9,
          damage: dmg * 0.34,
          color: skill.accentColor,
          coreColor: skill.secondaryColor,
          life: 1.35,
          pierce: false,
          homing: true,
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
        radius: isUlt ? 150 : 96,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: isUlt ? 2.6 : 3.4,
        maxLife: isUlt ? 2.6 : 3.4,
        pullStrength: isUlt ? 155 : 95,
        tickDamage: dmg * (isUlt ? 0.32 : 0.22),
        tickCd: 0.1,
      });
      if (isUlt) {
        for (const u of s.units) {
          if (u.hp > 0 && u.allegiance !== 'neutral') {
            damageUnit(s, u, dmg * 0.55, { stunSec: 1.6, interrupt: true, color: skill.secondaryColor });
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
      let prevY = s.py - 22;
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
          life: 0.42,
          maxLife: 0.42,
        });
        damageUnit(s, target, dmg * 0.85, { stunSec: 1.2, color: skill.accentColor });
        prevX = target.x;
        prevY = target.y - 20;
      }
      break;
    }

    case 'deploy_turret': {
      // Keep max 2 active turrets
      const turrets = s.summons.filter((sm) => sm.kind === 'turret');
      if (turrets.length >= 2) {
        const oldest = turrets[0];
        s.summons = s.summons.filter((sm) => sm.id !== oldest.id);
      }
      s.summons.push({
        id: s.nextId++,
        kind: 'turret',
        x: Math.max(ARENA_MIN_X + 20, Math.min(ARENA_MAX_X - 20, s.px + dir * 32)),
        y: s.py,
        vx: 0,
        vy: 0,
        life: 10.5,
        maxLife: 10.5,
        fireCd: 0.25,
        damage: s.profile.atk * 0.85,
        color: skill.accentColor,
        accent: skill.secondaryColor,
      });
      addParticles(s, s.px + dir * 32, s.py - 16, skill.accentColor, 10);
      break;
    }

    case 'butterfly_swarm': {
      for (let i = 0; i < 5; i++) {
        const ang = (Math.PI * 2 * i) / 5;
        s.summons.push({
          id: s.nextId++,
          kind: 'butterfly',
          x: s.px + Math.cos(ang) * 24,
          y: s.py - 18 + Math.sin(ang) * 16,
          vx: Math.cos(ang) * 80,
          vy: Math.sin(ang) * 60,
          life: 5.5,
          maxLife: 5.5,
          fireCd: 0,
          damage: dmg * 0.45,
          color: skill.accentColor,
          accent: skill.secondaryColor,
        });
      }
      break;
    }

    case 'resonance_shield':
    case 'aegis_dome': {
      const shieldAmt = Math.round(s.maxHp * (skill.vfxKind === 'aegis_dome' ? 0.28 : 0.22));
      s.shield = Math.min(s.maxHp * 0.6, s.shield + shieldAmt);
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
          damageUnit(s, u, dmg, { knockbackX: (u.x >= s.px ? 1 : -1) * 145, color: skill.accentColor });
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
          radius: 42,
          color: skill.accentColor,
          color2: skill.secondaryColor,
          life: 0.62,
          maxLife: 0.62,
        });
        for (const u of s.units) {
          if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - px, u.y - s.py) <= 58) {
            damageUnit(s, u, dmg * 0.85, { stunSec: 1.1, color: skill.accentColor });
          }
        }
      }
      break;
    }

    case 'alignment_sanctuary': {
      s.invulnSec = Math.max(s.invulnSec, 3.0);
      s.shield = Math.min(s.maxHp * 0.7, s.shield + Math.round(s.maxHp * 0.35));
      s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.24));
      s.vfx.push({
        id: s.nextId++,
        kind: 'sanctuary_hex',
        x: RPG_W / 2,
        y: 232,
        radius: 210,
        color: skill.accentColor,
        color2: skill.secondaryColor,
        life: 3.0,
        maxLife: 3.0,
      });
      for (const u of s.units) {
        if (u.hp > 0 && u.allegiance !== 'neutral') {
          damageUnit(s, u, dmg, { stunSec: 2.0, interrupt: true, color: skill.accentColor });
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
    s.shield = Math.min(s.maxHp * 0.6, s.shield + Math.round(s.maxHp * 0.25));
    s.vfx.push({ id: s.nextId++, kind: 'ring_wave', x: s.px, y: s.py, radius: 135, color: gs.vfxColor, life: 0.45, maxLife: 0.45 });
  } else if (gs.effect === 'moe_burst') {
    s.mp = Math.min(s.maxMp, s.mp + 45);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      s.projectiles.push({
        id: s.nextId++,
        from: 'player',
        x: s.px,
        y: s.py - 18,
        vx: Math.cos(a) * 280,
        vy: Math.sin(a) * 200,
        radius: 10,
        damage: s.profile.atk * 1.6,
        color: gs.vfxColor,
        coreColor: '#ffffff',
        life: 0.7,
        pierce: true,
        homing: false,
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
      vx: dir * 360,
      vy: 0,
      radius: 26,
      damage: s.profile.atk * 2.5,
      color: gs.vfxColor,
      coreColor: '#ecfccb',
      life: 0.85,
      pierce: true,
      homing: false,
      hitIds: new Set(),
    });
  } else {
    s.vfx.push({ id: s.nextId++, kind: 'ring_wave', x: s.px, y: s.py, radius: 170, color: gs.vfxColor, life: 0.5, maxLife: 0.5 });
    for (const u of s.units) {
      if (u.hp > 0 && u.allegiance !== 'neutral' && Math.hypot(u.x - s.px, u.y - s.py) <= 185) {
        damageUnit(s, u, s.profile.atk * 2.4, { stunSec: 1.0, interrupt: true, color: gs.vfxColor });
      }
    }
  }
  return true;
}

function hurtPlayer(s: CombatSessionState, rawDmg: number, attacker?: CombatantUnit) {
  if (s.invulnSec > 0 || s.phase !== 'fighting') return;
  const reduced = Math.max(4, Math.round(rawDmg - s.profile.def * 0.45));
  let remain = reduced;
  if (s.shield > 0) {
    const absorb = Math.min(s.shield, remain);
    s.shield -= absorb;
    remain -= absorb;
  }
  if (remain > 0) {
    s.hp = Math.max(0, s.hp - remain);
    s.hitFlashSec = 0.2;
    s.shakeMag = Math.max(s.shakeMag, 4.5);
    s.floaters.push({
      id: s.nextId++,
      x: s.px,
      y: s.py - 46,
      text: `-${remain}`,
      color: '#fb7185',
      crit: false,
      life: 0.75,
      maxLife: 0.75,
    });
  }
  // Paladin passive reflects 20% damage & restores 6 MP!
  if (s.profile.classId === 'alignment_paladin') {
    s.mp = Math.min(s.maxMp, s.mp + 6);
    if (attacker && attacker.hp > 0 && attacker.allegiance !== 'neutral') {
      damageUnit(s, attacker, Math.max(6, Math.round(rawDmg * 0.25)), { color: '#fbbf24' });
    }
  }
  s.invulnSec = 0.35;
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
  s.invulnSec = Math.max(0, s.invulnSec - dt);
  s.hitFlashSec = Math.max(0, s.hitFlashSec - dt);
  s.attackAnimSec = Math.max(0, s.attackAnimSec - dt);
  s.dashCd = Math.max(0, s.dashCd - dt);
  s.basicCd = Math.max(0, s.basicCd - dt);
  s.gearSkillCd = Math.max(0, s.gearSkillCd - dt);
  s.shakeMag = Math.max(0, s.shakeMag - dt * 24);
  s.mp = Math.min(s.maxMp, s.mp + 7.5 * dt);

  (['U', 'I', 'O', 'L'] as SkillSlotKey[]).forEach((k) => {
    s.skillCds[k] = Math.max(0, s.skillCds[k] - dt);
  });

  if (s.comboTimerSec > 0) {
    s.comboTimerSec -= dt;
    if (s.comboTimerSec <= 0) s.comboCount = 0;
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

  // Auto-pickup loot beacons when walking over them!
  collectNearbyLoot(s, 36);

  // Update Summons (RAG Turrets & Multimodal Butterflies)
  s.summons = s.summons.filter((sm) => {
    sm.life -= dt;
    if (sm.life <= 0) return false;
    const hostiles = s.units.filter((u) => u.hp > 0 && u.allegiance !== 'neutral');
    const target = hostiles.sort((a, b) => Math.hypot(a.x - sm.x, a.y - sm.y) - Math.hypot(b.x - sm.x, b.y - sm.y))[0];

    if (sm.kind === 'turret') {
      sm.fireCd -= dt;
      if (sm.fireCd <= 0 && target) {
        sm.fireCd = 0.55;
        const d = Math.max(1, Math.hypot(target.x - sm.x, target.y - sm.y));
        s.projectiles.push({
          id: s.nextId++,
          from: 'ally',
          x: sm.x,
          y: sm.y - 18,
          vx: ((target.x - sm.x) / d) * 340,
          vy: ((target.y - sm.y) / d) * 340,
          radius: 6,
          damage: sm.damage,
          color: sm.color,
          coreColor: '#ffffff',
          life: 0.9,
          pierce: false,
          homing: false,
          hitIds: new Set(),
        });
      }
    } else if (sm.kind === 'butterfly') {
      if (target) {
        const d = Math.max(1, Math.hypot(target.x - sm.x, target.y - sm.y));
        sm.vx += (((target.x - sm.x) / d) * 260 - sm.vx) * Math.min(1, 4.5 * dt);
        sm.vy += (((target.y - sm.y) / d) * 260 - sm.vy) * Math.min(1, 4.5 * dt);
        if (d < target.radius + 14) {
          damageUnit(s, target, sm.damage, { color: sm.color });
          addParticles(s, sm.x, sm.y, sm.accent, 8);
          return false;
        }
      }
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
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
            damageUnit(s, u, fx.tickDamage, { color: fx.color });
          }
        }
      }
      if (fx.tickCd <= 0) fx.tickCd = 0.42;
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
        p.vx += (((target.x - p.x) / d) * 320 - p.vx) * Math.min(1, 5.5 * dt);
        p.vy += (((target.y - p.y) / d) * 320 - p.vy) * Math.min(1, 5.5 * dt);
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.from === 'player' || p.from === 'ally') {
      for (const u of s.units) {
        if (u.hp <= 0 || u.allegiance === 'neutral' || p.hitIds.has(u.id)) continue;
        if (Math.hypot(u.x - p.x, u.y - 16 - p.y) <= u.radius + p.radius) {
          p.hitIds.add(u.id);
          damageUnit(s, u, p.damage, { color: p.color });
          if (!p.pierce) return false;
        }
      }
    } else if (Math.hypot(s.px - p.x, s.py - 18 - p.y) <= 18 + p.radius) {
      hurtPlayer(s, p.damage);
      return false;
    }
    return p.x >= -30 && p.x <= RPG_W + 30 && p.y >= 60 && p.y <= RPG_H + 30;
  });

  // Update Units (Hostile AI, Boss Red-Circle Telegraphs, & Neutral Unit Patrol/Support!)
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    u.hitFlashSec = Math.max(0, u.hitFlashSec - dt);
    u.stunSec = Math.max(0, u.stunSec - dt);

    // DNF Juggle Gravity & Knockback decay
    if (u.z > 0 || u.vz > 0) {
      u.z += u.vz * dt;
      u.vz -= 420 * dt;
      if (u.z <= 0) {
        u.z = 0;
        u.vz = 0;
      }
    }
    u.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, u.x + u.vx * dt));
    u.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, u.y + u.vy * dt));
    u.vx *= Math.max(0, 1 - 6.5 * dt);
    u.vy *= Math.max(0, 1 - 6.5 * dt);

    if (u.stunSec > 0) continue;

    // Neutral peaceful unit AI: patrols calmly; if friendly standing, shoots hostile mobs!
    if (u.allegiance === 'neutral') {
      const patrolX = 210 + Math.sin(s.elapsedSec * 0.7) * 90;
      u.facing = patrolX >= u.x ? 0 : 1;
      u.x += (patrolX - u.x) * Math.min(1, 1.4 * dt);
      if (s.neutralStandingFriendly) {
        u.supportCd -= dt;
        if (u.supportCd <= 0) {
          u.supportCd = 2.1;
          const enemy = s.units.find((e) => e.hp > 0 && e.allegiance === 'hostile');
          if (enemy) {
            const d = Math.max(1, Math.hypot(enemy.x - u.x, enemy.y - u.y));
            s.projectiles.push({
              id: s.nextId++,
              from: 'ally',
              x: u.x,
              y: u.y - 18,
              vx: ((enemy.x - u.x) / d) * 280,
              vy: ((enemy.y - u.y) / d) * 280,
              radius: 7,
              damage: u.atk,
              color: '#34d399',
              coreColor: '#ffffff',
              life: 1.1,
              pierce: false,
              homing: false,
              hitIds: new Set(),
            });
          }
        }
      }
      continue;
    }

    // Active Boss Telegraph Countdown -> Detonation!
    if (u.telegraph) {
      u.telegraph.elapsed += dt;
      if (u.telegraph.elapsed >= u.telegraph.duration) {
        const tg = u.telegraph;
        u.telegraph = undefined;
        s.shakeMag = Math.max(s.shakeMag, 8.5);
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
        addParticles(s, tg.x, tg.y, tg.color, 18, 145);
        if (Math.hypot(s.px - tg.x, s.py - tg.y) <= tg.radius + 10) {
          hurtPlayer(s, tg.damage, u);
        }
      }
      continue;
    }

    const dx = s.px - u.x;
    const dy = s.py - u.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    u.facing = dx >= 0 ? 0 : 1;
    u.attackCd -= dt;

    const isRanged = u.kind === 'hallucination_tome' || u.kind === 'scraper_bot';
    if (u.kind === 'boss') {
      if (dist > 85) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.72 * dt;
      }
      if (u.attackCd <= 0) {
        u.attackCd = 2.5;
        if (Math.random() < 0.62) {
          // Cast Boss Crimson Telegraph Zone right at player!
          u.telegraph = {
            x: s.px,
            y: s.py,
            radius: 62,
            elapsed: 0,
            duration: 1.15,
            damage: Math.round(u.atk * 1.45),
            color: u.color,
          };
        } else {
          // Radial 6-bullet boss fan!
          for (let i = 0; i < 6; i++) {
            const ang = Math.atan2(dy, dx) + (i - 2.5) * 0.28;
            s.projectiles.push({
              id: s.nextId++,
              from: 'enemy',
              x: u.x,
              y: u.y - 22,
              vx: Math.cos(ang) * 190,
              vy: Math.sin(ang) * 150,
              radius: 7,
              damage: Math.round(u.atk * 0.85),
              color: u.color,
              coreColor: u.accent,
              life: 2.0,
              pierce: false,
              homing: false,
              hitIds: new Set(),
            });
          }
        }
      }
    } else if (isRanged) {
      if (dist > 175) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.75 * dt;
      }
      if (u.attackCd <= 0) {
        u.attackCd = 2.1;
        s.projectiles.push({
          id: s.nextId++,
          from: 'enemy',
          x: u.x,
          y: u.y - 16,
          vx: (dx / dist) * 170,
          vy: (dy / dist) * 140,
          radius: 6,
          damage: u.atk,
          color: u.color,
          coreColor: '#ffffff',
          life: 2.1,
          pierce: false,
          homing: false,
          hitIds: new Set(),
        });
      }
    } else {
      if (dist > u.radius + 16) {
        u.x += (dx / dist) * u.speed * dt;
        u.y += (dy / dist) * u.speed * 0.75 * dt;
      } else if (u.attackCd <= 0) {
        u.attackCd = 1.25;
        hurtPlayer(s, u.atk, u);
      }
    }
  }

  // Cleanup dead units & advance wave / victory!
  s.units = s.units.filter((u) => u.hp > 0);
  const hostilesAlive = s.units.some((u) => u.allegiance !== 'neutral');
  if (!hostilesAlive) {
    if (s.waveIndex < s.stage.waves.length) {
      s.waveIndex += 1;
      spawnWaveUnits(s);
    } else {
      // Auto-collect any remaining floor loot on victory so players never miss a Mythic drop!
      collectNearbyLoot(s, 9999);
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

export interface CombatArtAssets {
  bg?: HTMLImageElement;
  mob_miner_mech?: HTMLImageElement;
  mob_hallucination_mage?: HTMLImageElement;
  mob_neutral_drone?: HTMLImageElement;
  boss_singularity_mecha?: HTMLImageElement;
}

function drawDetailedMob(
  ctx: CanvasRenderingContext2D,
  u: CombatantUnit,
  now: number,
  art?: CombatArtAssets
) {
  const sx = Math.round(u.x);
  const sy = Math.round(u.y - u.z);
  const bob = Math.round(Math.sin(now / 180 + u.x * 0.04) * 2.5);

  // Ground contact shadow stays anchored on arena floor y
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(sx, Math.round(u.y) - 1, u.radius * 1.15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const img =
    u.kind === 'boss'
      ? art?.boss_singularity_mecha
      : u.kind === 'neutral_unit'
      ? art?.mob_neutral_drone
      : u.kind === 'hallucination_tome' || u.kind === 'poison_spider' || u.kind === 'voice_assassin'
      ? art?.mob_hallucination_mage
      : art?.mob_miner_mech;

  const targetH = u.kind === 'boss' ? 116 : u.kind === 'neutral_unit' ? 46 : 58;
  let topY: number;

  if (img && img.complete && img.naturalWidth > 0) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = Math.round(targetH * aspect);
    const drawH = targetH;
    topY = sy - drawH + bob;

    ctx.save();
    // Neutral drone faces right natively; enemy sprites face left natively!
    const flipX =
      u.kind === 'neutral_unit' ? u.facing === 1 : u.facing === 0;
    ctx.translate(sx, Math.round(sy - drawH / 2 + bob));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);

    // Crisp additive white hit-flash & provoked crimson aura
    if (u.hitFlashSec > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.65;
      ctx.drawImage(img, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
    }
    ctx.restore();

    if (u.allegiance === 'provoked') {
      ctx.save();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(sx, Math.round(u.y) - 1, u.radius * 1.35, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    const bodyFill = u.hitFlashSec > 0 ? '#ffffff' : u.color;
    const r = u.radius;
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(sx - r - 1, sy - r * 2 - 4 + bob, r * 2 + 2, r * 2 + 4);
    ctx.fillStyle = bodyFill;
    ctx.fillRect(sx - r + 1, sy - r * 2 - 2 + bob, r * 2 - 2, r * 2);
    topY = sy - r * 2 - 6 + bob;
  }

  // Allegiance + HP Bar cleanly above sprite head
  const bw = u.kind === 'boss' ? 86 : 36;
  const by = Math.round(topY - 8);
  ctx.fillStyle = 'rgba(7, 10, 22, 0.88)';
  ctx.fillRect(sx - bw / 2 - 1, by - 1, bw + 2, 6);
  const ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle =
    u.allegiance === 'neutral' ? '#facc15' : u.kind === 'boss' ? '#f43f5e' : '#fb923c';
  ctx.fillRect(sx - bw / 2, by, Math.round(bw * ratio), 4);

  if (u.allegiance === 'neutral' || u.kind === 'boss') {
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4,7,18,0.85)';
    ctx.fillText(u.allegiance === 'neutral' ? '◆ 中立单位' : u.name, sx + 1, by - 5);
    ctx.fillStyle = u.allegiance === 'neutral' ? '#fef08a' : '#fda4af';
    ctx.fillText(u.allegiance === 'neutral' ? '◆ 中立单位' : u.name, sx, by - 6);
  }

  if (u.stunSec > 0) {
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.fillText('★ 眩晕', sx, by - 19);
  }
}

export function renderCombatArenaFrame(
  ctx: CanvasRenderingContext2D,
  s: CombatSessionState,
  sprites: Partial<Record<CharacterSpriteId, HTMLImageElement>>,
  playerSpriteId: CharacterSpriteId,
  now: number,
  art?: CombatArtAssets
) {
  ctx.save();
  if (s.shakeMag > 0.3) {
    const ox = (Math.random() - 0.5) * s.shakeMag * 2;
    const oy = (Math.random() - 0.5) * s.shakeMag * 2;
    ctx.translate(Math.round(ox), Math.round(oy));
  }

  // 1. Studio 32-bit Cyber-Compute Abyssal Cathedral Stage Backdrop + per-dungeon atmospheric tint
  if (art?.bg && art.bg.complete && art.bg.naturalWidth > 0) {
    ctx.drawImage(art.bg, 0, 0, RPG_W, RPG_H);
    // Subtle stage-specific atmosphere tint so all 4 dungeons have distinct mood
    ctx.fillStyle = s.stage.themeAccent;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(0, 0, RPG_W, RPG_H);
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = s.stage.themeBgTop;
    ctx.fillRect(0, 0, RPG_W, ARENA_MIN_Y - 12);
    ctx.fillStyle = s.stage.themeBgFloor;
    ctx.fillRect(0, ARENA_MIN_Y - 12, RPG_W, RPG_H - ARENA_MIN_Y + 12);
  }

  // 2. Ground Layer VFX: Boss Crimson Telegraphs, Gravity Vortices & Sanctuary Hexagrams
  for (const u of s.units) {
    if (!u.telegraph) continue;
    const tg = u.telegraph;
    const pct = Math.min(1, tg.elapsed / tg.duration);
    ctx.save();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
    ctx.beginPath();
    ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
    ctx.beginPath();
    ctx.arc(tg.x, tg.y, tg.radius * pct, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const fx of s.vfx) {
    const p = 1 - fx.life / fx.maxLife;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (fx.kind === 'vortex' && fx.radius) {
      const spin = now / 220;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius * (0.85 + Math.sin(now / 120) * 0.08), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = fx.color2 ?? '#fde047';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = spin + (i * Math.PI * 2) / 6;
        const rx = fx.x + Math.cos(a) * fx.radius * 0.72;
        const ry = fx.y + Math.sin(a) * fx.radius * 0.48;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (fx.kind === 'sanctuary_hex' && fx.radius) {
      ctx.globalAlpha = Math.min(1, fx.life);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
      ctx.stroke();
      const rot = now / 450;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = rot + tri * Math.PI + (i * Math.PI * 2) / 3;
          const rx = fx.x + Math.cos(a) * fx.radius * 0.85;
          const ry = fx.y + Math.sin(a) * fx.radius * 0.45;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();
      }
    } else if (fx.kind === 'ring_wave' && fx.radius) {
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4 * (1 - p) + 1;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, fx.radius * p, fx.radius * p * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. DNF Glowing Abyssal Light-Beam Loot Drops!
  for (const b of s.lootBeacons) {
    const rm = GEAR_RARITY_META[b.item.rarity];
    const tpl = EQUIPMENT_BY_ID[b.item.templateId];
    const pulse = 0.65 + ((Math.sin(now / 180 + b.x) + 1) / 2) * 0.35;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beamH = b.item.rarity === 'mythic' ? 140 : b.item.rarity === 'epic' ? 108 : 74;
    const grad = ctx.createLinearGradient(b.x, b.y - beamH, b.x, b.y);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, rm.beamColor);
    ctx.fillStyle = grad;
    ctx.globalAlpha = pulse;
    ctx.fillRect(Math.round(b.x - 9), Math.round(b.y - beamH), 18, beamH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - beamH * 0.7), 4, beamH * 0.7);
    ctx.restore();

    ctx.fillStyle = '#090d1a';
    ctx.fillRect(Math.round(b.x - 7), Math.round(b.y - 10), 14, 12);
    ctx.fillStyle = rm.color;
    ctx.fillRect(Math.round(b.x - 6), Math.round(b.y - 9), 12, 10);
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = rm.color;
    ctx.fillText(`[${rm.label}] ${tpl?.name ?? '装备'}`, b.x, b.y - 18);
  }

  // 4. Y-Sorted Actors (Units + Summons + Afterimages + Player)
  const drawList: Array<{ y: number; render: () => void }> = [];

  for (const fx of s.vfx) {
    if (fx.kind === 'afterimage') {
      drawList.push({
        y: fx.y - 1,
        render: () => {
          ctx.save();
          ctx.globalAlpha = (fx.life / fx.maxLife) * 0.52;
          drawPixelSprite(ctx, sprites, playerSpriteId, fx.x, fx.y, fx.facing ?? 0, 1, fx.color);
          ctx.restore();
        },
      });
    }
  }

  for (const u of s.units) {
    drawList.push({ y: u.y, render: () => drawDetailedMob(ctx, u, now, art) });
  }

  for (const sm of s.summons) {
    drawList.push({
      y: sm.y,
      render: () => {
        const sx = Math.round(sm.x);
        const sy = Math.round(sm.y);
        if (sm.kind === 'turret') {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx - 10, sy - 24, 20, 22);
          ctx.fillStyle = sm.color;
          ctx.fillRect(sx - 8, sy - 22, 16, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 3, sy - 19, 6, 4);
        } else {
          // Multimodal glowing butterfly
          const flap = Math.sin(now / 65 + sm.id) * 4;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = sm.color;
          ctx.fillRect(sx - 7, sy - 5 - flap * 0.5, 6, 8);
          ctx.fillRect(sx + 1, sy - 5 - flap * 0.5, 6, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 1, sy - 4, 2, 7);
          ctx.restore();
        }
      },
    });
  }

  const walkFrame = Math.floor(now / 140) % 4;
  drawList.push({
    y: s.py,
    render: () => {
      const cls = RPG_CLASSES[s.profile.classId];
      // Energy shield ring around hero
      if (s.shield > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.px, s.py - 24, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      if (s.invulnSec > 0 && Math.floor(now / 60) % 2 === 0) {
        ctx.globalAlpha = 0.65;
      }
      drawPixelSprite(
        ctx,
        sprites,
        playerSpriteId,
        Math.round(s.px),
        Math.round(s.py),
        s.facing,
        s.attackAnimSec > 0 ? 2 : walkFrame,
        cls.accentColor
      );
      ctx.restore();
    },
  });

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) item.render();

  // 5. Foreground High-Impact VFX (Crescent Blade Arcs, Lightning Chains, Sky Beams, Projectiles, Particles)
  for (const fx of s.vfx) {
    const p = 1 - fx.life / fx.maxLife;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (fx.kind === 'slash_arc' && fx.radius) {
      const dir = fx.facing === 0 ? 1 : -1;
      const base = dir === 1 ? 0 : Math.PI;
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 9 * (1 - p) + 2;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, base - 1.15 + (fx.angle ?? 0), base + 1.15 + (fx.angle ?? 0));
      ctx.stroke();
      ctx.strokeStyle = fx.color2 ?? '#ffffff';
      ctx.lineWidth = 3 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius - 4, base - 0.95 + (fx.angle ?? 0), base + 0.95 + (fx.angle ?? 0));
      ctx.stroke();
    } else if (fx.kind === 'lightning_bolt' && fx.x2 !== undefined && fx.y2 !== undefined) {
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx.x, fx.y);
      const midX = (fx.x + fx.x2) / 2 + (Math.random() - 0.5) * 24;
      const midY = (fx.y + fx.y2) / 2 + (Math.random() - 0.5) * 24;
      ctx.lineTo(midX, midY);
      ctx.lineTo(fx.x2, fx.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (fx.kind === 'sky_beam' && fx.radius) {
      const alpha = Math.sin((1 - p) * Math.PI);
      ctx.globalAlpha = Math.max(0, alpha * 0.92);
      const w = Math.max(4, (fx.radius * 0.42) * (1.15 - p * 0.55));
      // Soft outer energy aura gradient
      const beamGrad = ctx.createLinearGradient(fx.x - w, 0, fx.x + w, 0);
      beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
      beamGrad.addColorStop(0.5, fx.color);
      beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(Math.round(fx.x - w), 0, Math.round(w * 2), Math.round(fx.y));
      // Razor-sharp white-hot plasma blade core
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(fx.x - 1.5), 0, 3, Math.round(fx.y));
      // Glowing elliptical impact shockwave crater on floor!
      ctx.strokeStyle = fx.color2 ?? '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, w * (1.6 + p * 1.4), w * (0.6 + p * 0.5), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, w * 0.75, w * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.kind === 'particle') {
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = fx.color;
      const sz = fx.radius ?? 3;
      ctx.fillRect(Math.round(fx.x - sz / 2), Math.round(fx.y - sz / 2), Math.round(sz), Math.round(sz));
    }
    ctx.restore();
  }

  for (const pr of s.projectiles) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.coreColor;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Crisp Floating Damage & Crit Numbers + Combo Counter + Ultimate Cut-In Banner!
  for (const f of s.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 0.3);
    ctx.font = f.crit ? 'bold 14px "FusionPixelZH", monospace' : '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#040712';
    ctx.fillText(f.text, Math.round(f.x + 1), Math.round(f.y + 1));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    ctx.restore();
  }

  if (s.comboCount >= 2) {
    ctx.save();
    ctx.font = 'bold 16px "Silkscreen", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#040712';
    ctx.fillText(`${s.comboCount} HIT!`, RPG_W - 17, 79);
    ctx.fillStyle = s.comboCount >= 15 ? '#fb7185' : '#fde047';
    ctx.fillText(`${s.comboCount} HIT!`, RPG_W - 18, 78);
    ctx.restore();
  }

  if (s.waveBannerSec > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 24, 0.88)';
    ctx.fillRect(RPG_W / 2 - 175, 42, 350, 26);
    ctx.strokeStyle = s.stage.themeAccent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(RPG_W / 2 - 174.5, 42.5, 349, 25);
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(s.waveBannerText, RPG_W / 2, 55);
    ctx.restore();
  }

  if (s.cutinSec > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 18, 0.78)';
    ctx.fillRect(0, 66, RPG_W, 38);
    ctx.fillStyle = s.cutinColor;
    ctx.fillRect(0, 66, RPG_W, 2);
    ctx.fillRect(0, 102, RPG_W, 2);
    ctx.font = 'bold 16px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`⚡ ${s.cutinTitle}`, RPG_W / 2, 85);
    ctx.restore();
  }

  ctx.restore();
}
