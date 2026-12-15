import { beforeEach, describe, expect, it } from 'vitest';
import {
  advanceToNextRoomIfReady,
  computeStyleRank,
  createCombatSession,
  stepCombatSimulation,
  triggerBasicAttack,
  triggerClassSkill,
  triggerDodgeDash,
  triggerEquippedGearSkill,
  triggerFactionAllyStrike,
} from '@/engine/combat/actionCombatEngine';
import {
  COMPANY_SET_BONUSES,
  EQUIPMENT_CATALOG,
} from '@/engine/combat/equipmentCatalog';
import {
  DUNGEON_STAGES,
  getFactionStanding,
  HOSTILE_FACTIONS,
  NEUTRAL_FACTIONS,
} from '@/engine/combat/factionsAndDungeons';
import { ALL_RPG_CLASS_LIST, RPG_CLASSES } from '@/engine/combat/rpgClasses';
import { computeHeroCombatProfile, useRpgCombatStore } from '@/engine/combat/rpgCombatStore';
import { ALL_COMPANIES } from '@/engine/game/worldData';

describe('DNF × Dragon Fighter Action-RPG: 4 Classes, 14-Giant Gear, Factions & Live Combat Engine', () => {
  beforeEach(() => {
    useRpgCombatStore.getState().resetCombatProgress();
  });

  it('ships 4 distinct AI classes with 4 unique skills each and full 14-AI-giant branded gear sets (28 items)', () => {
    expect(ALL_RPG_CLASS_LIST.length).toBe(4);
    for (const c of ALL_RPG_CLASS_LIST) {
      expect(c.skills.length).toBe(4);
      expect(c.skills.some((s) => s.isUltimate)).toBe(true);
    }

    // Verify 100% parity across all 14 AI companies: every company has >=2 branded items + a 2-piece set bonus!
    expect(EQUIPMENT_CATALOG.length).toBe(28);
    for (const comp of ALL_COMPANIES) {
      const items = EQUIPMENT_CATALOG.filter((e) => e.companyId === comp.id);
      expect(items.length).toBeGreaterThanOrEqual(2);
      expect(COMPANY_SET_BONUSES[comp.id]).toBeDefined();
    }
    expect(Object.keys(NEUTRAL_FACTIONS).length).toBe(3);
    expect(Object.keys(HOSTILE_FACTIONS).length).toBe(3);
    expect(DUNGEON_STAGES.length).toBe(4);
  });

  it('computes 2-piece company set bonuses, +0..+12 enhancement scaling, forging, and neutral faction exalted rewards', () => {
    const store = useRpgCombatStore.getState();
    const before = computeHeroCombatProfile(store);

    // Grant shards, forge both NVIDIA items, equip them, and verify the NVIDIA 2-piece set bonus activates!
    useRpgCombatStore.setState({ forgeShards: 1000 });
    const f1 = useRpgCombatStore.getState().forgeEquipment('nv_cuda_blade');
    expect(f1.ok && f1.item).toBeTruthy();
    useRpgCombatStore.getState().equipItem(f1.item!.uid);

    // Enhance newly forged blade to +2
    const enh1 = useRpgCombatStore.getState().enhanceItem(f1.item!.uid);
    const enh2 = useRpgCombatStore.getState().enhanceItem(f1.item!.uid);
    expect(enh1.ok && enh2.ok).toBe(true);

    const after = computeHeroCombatProfile(useRpgCombatStore.getState());
    expect(after.powerScore).toBeGreaterThan(before.powerScore);
    expect(after.activeSetBonuses.some((b) => b.companyId === 'nvidia')).toBe(true);
    expect(after.activeGearSkill?.id).toBe('gear_cuda_wave');

    // Neutral faction reputation progression -> Exalted Mythic reward
    useRpgCombatStore.getState().adjustFactionRep('open_source_guild', 500);
    expect(getFactionStanding(useRpgCombatStore.getState().factionRep.open_source_guild).standing).toBe('exalted');
    const claim = useRpgCombatStore.getState().claimExaltedReward('open_source_guild');
    expect(claim.ok).toBe(true);
  });

  it('executes real-time combat skills, dodge i-frames, neutral provocation, and Boss telegraph interruption cleanly', () => {
    const st = useRpgCombatStore.getState();
    st.setClass('alignment_paladin');
    const profile = computeHeroCombatProfile(useRpgCombatStore.getState());
    const session = createCombatSession(DUNGEON_STAGES[0], profile, true);

    expect(session.units.some((u) => u.allegiance === 'hostile')).toBe(true);
    expect(session.units.some((u) => u.allegiance === 'neutral')).toBe(true);

    // Exercise basic attack, dodge dash, class skills, and equipped gear skill cleanly across frames
    triggerDodgeDash(session);
    expect(session.invulnSec).toBeGreaterThan(0);
    expect(triggerClassSkill(session, 'U')).toBe(true);
    expect(session.shield).toBeGreaterThan(0);

    // Move hero right next to neutral unit and test 3-hit neutral provocation flip -> 'provoked'!
    const neutral = session.units.find((u) => u.allegiance === 'neutral')!;
    session.px = neutral.x - 24;
    session.py = neutral.y;
    session.facing = 0;
    for (let i = 0; i < 3; i++) {
      session.basicCd = 0;
      triggerBasicAttack(session);
    }
    expect(neutral.allegiance).toBe('provoked');
    expect(session.neutralProvokedCount).toBe(1);

    // Test Boss telegraph shatter via Paladin's [I] Red-Team Charge (interrupt tag!)
    const mob = session.units.find((u) => u.allegiance === 'hostile')!;
    mob.x = session.px + 60;
    mob.y = session.py;
    mob.telegraph = { x: session.px, y: session.py, radius: 55, elapsed: 0.2, duration: 1.2, damage: 40, color: '#f43f5e' };
    session.mp = session.maxMp;
    expect(triggerClassSkill(session, 'I')).toBe(true);
    expect(mob.telegraph).toBeUndefined();

    // Trigger gear skill [H] & ultimate [L], step simulation frames
    triggerEquippedGearSkill(session);
    expect(triggerClassSkill(session, 'L')).toBe(true);
    expect(session.cutinSec).toBeGreaterThan(0);
    for (let f = 0; f < 30; f++) {
      stepCombatSimulation(session, 0.03, { left: false, right: true, up: false, down: false });
    }
    expect(Number.isFinite(session.hp)).toBe(true);
    expect(RPG_CLASSES.compute_blademaster.skills.length).toBe(4);
  });

  it('supports DNF 3-room GO gate progression, 4-hit combo + Style Rank D..SSS, Boss Phase-2 enrage, and [R] neutral ally strike', () => {
    const profile = computeHeroCombatProfile(useRpgCombatStore.getState());
    const session = createCombatSession(DUNGEON_STAGES[0], profile, true);

    expect(session.roomIndex).toBe(0);
    expect(session.goGateOpen).toBe(false);
    expect(computeStyleRank(0).rank).toBe('D');
    expect(computeStyleRank(700).rank).toBe('SSS');

    // Trigger [R] Neutral Faction Ally Reinforcement Strike before provoking neutrals
    session.hp = Math.round(session.maxHp * 0.6);
    expect(triggerFactionAllyStrike(session)).toBe(true);
    expect(session.allyStrikeCd).toBeGreaterThan(0);
    expect(session.hp).toBeGreaterThan(Math.round(session.maxHp * 0.6));

    // Clear Room 1 hostiles -> GO gate opens -> transition to Room 2 -> clear Room 2 -> enter Boss Room 3!
    for (const u of session.units) {
      if (u.allegiance === 'hostile') u.hp = 0;
    }
    for (let i = 0; i < 4; i++) {
      stepCombatSimulation(session, 0.05, { left: false, right: false, up: false, down: false });
    }
    expect(session.goGateOpen).toBe(true);
    expect(advanceToNextRoomIfReady(session)).toBe(true);
    expect(session.roomIndex).toBe(1);

    for (const u of session.units) {
      if (u.allegiance === 'hostile') u.hp = 0;
    }
    for (let i = 0; i < 4; i++) {
      stepCombatSimulation(session, 0.05, { left: false, right: false, up: false, down: false });
    }
    expect(session.goGateOpen).toBe(true);
    expect(advanceToNextRoomIfReady(session)).toBe(true);
    expect(session.roomIndex).toBe(2);

    // Boss spawns in Room 3 with Stagger bar & transitions to Phase 2 Enrage when struck below 50% HP
    const boss = session.units.find((u) => u.kind === 'boss')!;
    expect(boss).toBeDefined();
    expect(boss.bossMaxStagger).toBeGreaterThan(0);
    boss.hp = Math.round(boss.maxHp * 0.45);
    session.px = boss.x - 42;
    session.py = boss.y;
    session.facing = 0;
    session.basicCd = 0;
    triggerBasicAttack(session);
    expect(boss.bossStagger ?? 0).toBeGreaterThan(0);
    expect(boss.bossPhase).toBe(2);
  });
});
