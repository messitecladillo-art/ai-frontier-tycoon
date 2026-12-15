import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { CAFE_CROSSOVERS } from '@/engine/game/npcSchedule';
import { getUnlockedMailboxLetters, MAILBOX_LETTERS } from '@/engine/game/stardewLife';
import { ALL_COMPANIES } from '@/engine/game/worldData';

describe('Wave 31 (v33.0): 14/14 Full-Roster Cafe Crossovers & 12-Letter Stardew Mailbox', () => {
  it('covers 100% of all 14 global AI founders across 7 Starlight AI Cafe crossover night talks', () => {
    expect(CAFE_CROSSOVERS.length).toBe(7);
    const seenFounders = new Set<string>();
    for (const scene of CAFE_CROSSOVERS) {
      scene.participants.forEach((cid) => seenFounders.add(cid));
      expect(scene.dialogueLines.length).toBeGreaterThanOrEqual(2);
      expect(scene.insightTakeaway.length).toBeGreaterThan(10);
    }
    const missing = ALL_COMPANIES.map((c) => c.id).filter((id) => !seenFounders.has(id));
    expect(missing).toEqual([]);
  });

  it('delivers 12 Stardew Mailbox letters including Family Anti-Scam & CS336 Alumni milestones', () => {
    expect(MAILBOX_LETTERS.length).toBe(12);
    const ids = new Set(MAILBOX_LETTERS.map((m) => m.id));
    expect(ids.size).toBe(12);

    const gs = createInitialGameState('grad', true);
    expect(getUnlockedMailboxLetters(gs).map((m) => m.id)).not.toContain('mail-parents-antiscam');
    expect(getUnlockedMailboxLetters(gs).map((m) => m.id)).not.toContain('mail-cs336-alumni');

    gs.unlockedCodexIds.push('voice_cloning');
    gs.completedLabs = {
      lab0: true,
      lab1: true,
      lab2: true,
      lab3: true,
      lab4: false,
      lab5: false,
    };
    const unlockedIds = getUnlockedMailboxLetters(gs).map((m) => m.id);
    expect(unlockedIds).toContain('mail-parents-antiscam');
    expect(unlockedIds).toContain('mail-cs336-alumni');
  });
});
