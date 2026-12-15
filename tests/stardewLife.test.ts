import { describe, expect, it } from 'vitest';
import {
  getBgmVolume,
  getCurrentBgmTrack,
  getJukeboxOverride,
  getRainOverride,
  getSfxVolume,
  isRainAmbienceActive,
  pixelSfx,
  setBgmTrack,
  setBgmVolume,
  setJukeboxOverride,
  setRainAmbience,
  setRainOverride,
  setSfxVolume,
} from '@/engine/audio/pixelSfx';
import {
  CAFE_ESPRESSO_PRICE_RMB,
  evaluateGiftReaction,
  GIFT_CATALOG,
  getNextGuidedQuest,
  getUnreadMailboxCount,
  MAILBOX_LETTERS,
} from '@/engine/game/stardewLife';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { useGameStore } from '@/store/gameStore';

describe('Phase A: Stardew Mailbox, Cafe Gift Shop, 14-Founder Loved Gifts & Guided Quest Compass', () => {
  it('guarantees every single one of the 14 AI founders has at least one Loved gift', () => {
    expect(GIFT_CATALOG.length).toBe(8);
    expect(MAILBOX_LETTERS.length).toBeGreaterThanOrEqual(10);
    for (const c of ALL_COMPANIES) {
      const lovedGifts = GIFT_CATALOG.filter((g) => g.lovedBy.includes(c.id));
      expect(lovedGifts.length, `${c.id} should have at least one loved gift`).toBeGreaterThanOrEqual(1);
      const reaction = evaluateGiftReaction(c.id, lovedGifts[0].id);
      expect(reaction.tier).toBe('loved');
      expect(reaction.heartsDelta).toBe(2);
      expect(reaction.creditsBonus).toBe(80);
    }
  });

  it('delivers Week 1 Mother letter, claims cash idempotently, and advances Guided Quest Compass', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '星露小筑');
    store.getState().finishCutscene();

    // Week 1 Mother letter is unread at start
    expect(getUnreadMailboxCount(store.getState())).toBe(1);
    const q1 = getNextGuidedQuest(store.getState());
    expect(q1.targetModal).toBe('mailbox');

    const cashBefore = store.getState().cashRmb;
    const claim1 = store.getState().claimMailboxLetter('mail-mom-w1');
    expect(claim1.ok).toBe(true);
    expect(store.getState().cashRmb).toBe(cashBefore + 500);
    expect(getUnreadMailboxCount(store.getState())).toBe(0);

    // Idempotent double claim blocked
    const claim2 = store.getState().claimMailboxLetter('mail-mom-w1');
    expect(claim2.ok).toBe(false);
    expect(store.getState().cashRmb).toBe(cashBefore + 500);

    // Guided Quest Compass now points to Stage 1 first company visit
    const q2 = getNextGuidedQuest(store.getState());
    expect(q2.targetScene).toBe('street_west');
  });

  it('supports Cafe Espresso stamina recovery and Loved Gift (+2 hearts, +80 credits) with weekly cap', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '咖啡极客社');
    store.getState().finishCutscene();

    // Spend some stamina via founder chat, then drink espresso at Starlight Cafe
    store.getState().chatWithFounder('nvidia');
    expect(store.getState().stamina).toBeLessThan(100);
    const cashBeforeCoffee = store.getState().cashRmb;
    expect(store.getState().drinkCafeEspresso().ok).toBe(true);
    expect(store.getState().cashRmb).toBe(cashBeforeCoffee - CAFE_ESPRESSO_PRICE_RMB);
    expect(store.getState().stamina).toBe(100);

    // Buy Jensen's loved leather jacket balm and gift it
    expect(store.getState().buyGiftAtCafe('leather_balm').ok).toBe(true);
    expect(store.getState().giftInventory.leather_balm).toBe(1);

    const creditsBeforeGift = store.getState().computeCredits;
    const heartsBeforeGift = store.getState().friendship.nvidia ?? 0;
    const res = store.getState().giveGiftToFounder('nvidia', 'leather_balm');
    expect(res.ok).toBe(true);
    expect(res.tier).toBe('loved');
    expect(store.getState().friendship.nvidia).toBe(heartsBeforeGift + 2);
    expect(store.getState().computeCredits).toBe(creditsBeforeGift + 80);
    expect(store.getState().giftInventory.leather_balm).toBeUndefined();

    // Weekly gift cap prevents gifting same founder twice in the same week
    store.getState().buyGiftAtCafe('starship_model');
    const secondTry = store.getState().giveGiftToFounder('nvidia', 'starship_model');
    expect(secondTry.ok).toBe(false);

    // Next week resets weekly gift limit
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    expect(store.getState().giftedThisWeekIds.length).toBe(0);
    const nextWeekGift = store.getState().giveGiftToFounder('nvidia', 'starship_model');
    expect(nextWeekGift.ok).toBe(true);
  });

  it('supports 5 adaptive BGM tracks, rain ambience, master volumes & bespoke SFX safely in headless mode', () => {
    setBgmVolume(1.5);
    expect(getBgmVolume()).toBe(1);
    setBgmVolume(-0.3);
    expect(getBgmVolume()).toBe(0);
    setBgmVolume(0.75);
    expect(getBgmVolume()).toBe(0.75);

    setSfxVolume(0.6);
    expect(getSfxVolume()).toBe(0.6);

    for (const track of ['piano', 'town', 'cafe', 'festival', 'lab', 'none'] as const) {
      setBgmTrack(track);
      expect(getCurrentBgmTrack()).toBe(track);
    }

    setRainAmbience(true);
    expect(isRainAmbienceActive()).toBe(true);
    setRainAmbience(false);
    expect(isRainAmbienceActive()).toBe(false);

    // Lo-Fi Jukebox track & rain manual override lock
    setJukeboxOverride('cafe');
    expect(getJukeboxOverride()).toBe('cafe');
    setBgmTrack('town');
    expect(getCurrentBgmTrack()).toBe('cafe');
    setJukeboxOverride(null);
    setRainOverride(true);
    expect(getRainOverride()).toBe(true);
    setRainAmbience(false);
    expect(isRainAmbienceActive()).toBe(true);
    setRainOverride(null);
    setRainAmbience(false);

    expect(() => {
      pixelSfx.letterOpen();
      pixelSfx.giftLoved();
      pixelSfx.festivalFanfare();
      pixelSfx.cameraShutter();
    }).not.toThrow();
  });

  it('safely validates and restores portable JSON save snapshots', () => {
    const store = useGameStore;
    store.getState().resetGame();

    // Invalid payload rejected safely
    const bad = store.getState().importSaveState({} as Record<string, unknown>);
    expect(bad.ok).toBe(false);

    // Valid snapshot restored cleanly
    const good = store.getState().importSaveState({
      route: 'enterprise',
      companyName: '云端漫游实验室',
      week: 7,
      cashRmb: 88888,
      computeCredits: 666,
      claimedMailIds: ['mail-mom-w1'],
      giftInventory: { jiangnan_tea: 2 },
      answeredQuizIds: ['q-prompt-clear', 'q-scam-9999'],
    });
    expect(good.ok).toBe(true);
    expect(store.getState().week).toBe(7);
    expect(store.getState().cashRmb).toBe(88888);
    expect(store.getState().companyName).toBe('云端漫游实验室');
    expect(store.getState().giftInventory.jiangnan_tea).toBe(2);
    expect(store.getState().answeredQuizIds.length).toBe(2);
  });
});
