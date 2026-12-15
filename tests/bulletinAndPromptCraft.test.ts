import { describe, expect, it } from 'vitest';
import {
  BULLETIN_COMMISSIONS,
  evaluatePromptCraft,
  getPendingBulletinCount,
  getWeeklyBulletinCommissions,
} from '@/engine/game/bulletinEngine';
import { useGameStore } from '@/store/gameStore';

describe('Phase E: Stardew Town Bulletin Board & Interactive 4-Slot Prompt-Craft Mini-Game', () => {
  it('rotates 2 commissions per week and scores good vs trap prompt assemblies accurately', () => {
    expect(BULLETIN_COMMISSIONS.length).toBe(6);
    expect(getWeeklyBulletinCommissions(1).length).toBe(2);
    expect(getWeeklyBulletinCommissions(2).length).toBe(2);
    expect(getWeeklyBulletinCommissions(3).length).toBe(2);

    for (const c of BULLETIN_COMMISSIONS) {
      const goodEval = evaluatePromptCraft(c, {
        role: c.slots.role[0].id,
        guardrail: c.slots.guardrail[0].id,
        context: c.slots.context[0].id,
        format: c.slots.format[0].id,
      });
      expect(goodEval.score).toBe(100);
      expect(goodEval.passed).toBe(true);
      expect(goodEval.previewText).toBe(c.goodOutputPreview);

      // Picking a trap option always fails
      const trapGuardrail = c.slots.guardrail.find((o) => o.tag === 'trap');
      if (trapGuardrail) {
        const badEval = evaluatePromptCraft(c, {
          role: c.slots.role[0].id,
          guardrail: trapGuardrail.id,
          context: c.slots.context[0].id,
          format: c.slots.format[0].id,
        });
        expect(badEval.passed).toBe(false);
      }
    }
  });

  it('rewards cash, compute credits & reputation idempotently per week and refreshes next week', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '悬赏小站');
    store.getState().finishCutscene();

    expect(getPendingBulletinCount(store.getState())).toBe(2);
    const w1Items = getWeeklyBulletinCommissions(1);
    const cashBefore = store.getState().cashRmb;
    const creditsBefore = store.getState().computeCredits;

    expect(store.getState().completeBulletinCommission(w1Items[0].id).ok).toBe(true);
    expect(store.getState().cashRmb).toBe(cashBefore + w1Items[0].rewardCashRmb);
    expect(store.getState().computeCredits).toBe(creditsBefore + w1Items[0].rewardCredits);
    expect(getPendingBulletinCount(store.getState())).toBe(1);

    // Same week duplicate blocked
    expect(store.getState().completeBulletinCommission(w1Items[0].id).ok).toBe(false);

    // Week 2 rotates in 2 fresh pending commissions
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    expect(getPendingBulletinCount(store.getState())).toBe(2);
  });
});
