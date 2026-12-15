import { describe, expect, it } from 'vitest';
import {
  BOT_EVOLUTION_TIERS,
  computeLifeAndBondBonuses,
  HEART5_BONDS,
  STUDIO_DECOR_CATALOG,
} from '@/engine/game/bondsAndDecor';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { useGameStore } from '@/store/gameStore';

describe('Phase F: 14-Founder 5-Heart Bonds, Cozy Studio Decor, Cat Turing & 3-Tier Bot Evolution', () => {
  it('defines complete 5-heart memory vignettes and passive perks for all 14 AI giants', () => {
    expect(STUDIO_DECOR_CATALOG.length).toBe(6);
    for (const c of ALL_COMPANIES) {
      const bond = HEART5_BONDS[c.id];
      expect(bond).toBeDefined();
      expect(bond.memoryQuote.length).toBeGreaterThan(20);
      expect(bond.perkLabel.length).toBeGreaterThan(5);
    }
  });

  it('activates 5-heart founder blessings directly inside weekly unit economics', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '羁绊经济社');
    store.getState().finishCutscene();

    const baseEcon = previewWeeklyEconomics(store.getState());

    // Reach 5 hearts with DeepSeek (-10% API), Anthropic (-2.5% hallucination), OpenAI (+¥800/wk)
    store.setState({
      friendship: {
        deepseek: 5,
        anthropic: 5,
        openai: 5,
      },
    });

    const bonuses = computeLifeAndBondBonuses(store.getState());
    expect(bonuses.activeBondIds.length).toBe(3);
    expect(bonuses.apiDiscountPct).toBe(10);
    expect(bonuses.hallucinationReducePct).toBe(2.5);
    expect(bonuses.weeklyCashBonusRmb).toBe(800);

    const boostedEcon = previewWeeklyEconomics(store.getState());
    expect(boostedEcon.apiOrComputeCostRmb).toBeLessThanOrEqual(baseEcon.apiOrComputeCostRmb);
    expect(boostedEcon.effectiveHallucinationPct).toBeLessThan(baseEcon.effectiveHallucinationPct);
    expect(boostedEcon.eventBonusRmb).toBeGreaterThanOrEqual(baseEcon.eventBonusRmb + 800);
  });

  it('supports purchasing Pixel Cat Turing, Hydro Greenhouse, and evolving/renaming Companion Bot', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '橘猫图灵阁');
    store.getState().finishCutscene();

    // Buy Pixel Cat Turing and pet daily
    expect(store.getState().buyStudioDecor('orange_cat_turing').ok).toBe(true);
    expect(store.getState().buyStudioDecor('orange_cat_turing').ok).toBe(false); // idempotent
    const creditsBeforeCat = store.getState().computeCredits;
    store.getState().petStudioCat();
    expect(store.getState().pettedCatToday).toBe(true);
    expect(store.getState().computeCredits).toBe(creditsBeforeCat + 20);

    // Buy Hydro Greenhouse -> watering plant grants +30⚡ bonus
    expect(store.getState().buyStudioDecor('hydro_greenhouse').ok).toBe(true);
    const creditsBeforeWater = store.getState().computeCredits;
    store.getState().waterStudioPlant();
    expect(store.getState().computeCredits).toBe(creditsBeforeWater + 30);

    // Evolve Bot V1 -> V2 -> V3 and custom rename
    store.getState().renameCompanionBot('星光图灵号');
    expect(store.getState().botCustomName).toBe('星光图灵号');

    expect(store.getState().evolveCompanionBot().ok).toBe(true);
    expect(store.getState().botEvolutionTier).toBe(2);
    expect(store.getState().evolveCompanionBot().ok).toBe(true);
    expect(store.getState().botEvolutionTier).toBe(3);
    expect(store.getState().evolveCompanionBot().ok).toBe(false); // maxed

    const creditsBeforePet = store.getState().computeCredits;
    store.getState().petCompanionBot();
    expect(store.getState().computeCredits).toBe(
      creditsBeforePet + BOT_EVOLUTION_TIERS[3].dailyPetCredits
    );
  });
});
