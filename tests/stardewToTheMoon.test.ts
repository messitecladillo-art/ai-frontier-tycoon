import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CAFE_CROSSOVERS,
  getActiveCafeCrossovers,
  getActiveTownFestival,
  getPlazaVisitors,
  getSceneDisplayTitle,
  TOWN_FESTIVALS,
} from '@/engine/game/npcSchedule';
import { FOUNDER_STORIES, OFFICE_MEMENTOS, STORY_CUTSCENES } from '@/engine/game/storyData';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import {
  ALL_SCENE_ART_IDS,
  formatGameClock,
  getTimePeriod,
  STREET_DOOR_X,
} from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';

function readPngSize(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Stardew Valley × To the Moon Core RPG Narrative, Daily Rhythm & Collectibles', () => {
  it('defines complete 6-act choreographed cutscenes, story profiles and 14 physical office mementos', () => {
    const requiredActs = [
      'prologue',
      'act1_first_smile',
      'first_gpu',
      'act3_rainy_crisis',
      'first_model_trained',
      'giant_15th_launched',
    ];
    for (const actId of requiredActs) {
      const cs = STORY_CUTSCENES[actId];
      expect(cs).toBeDefined();
      expect(cs.beats.length).toBeGreaterThanOrEqual(2);
      for (const beat of cs.beats) {
        expect(beat.scene).toBeTruthy();
        expect(beat.actors.length).toBeGreaterThanOrEqual(2);
      }
    }

    for (const c of ALL_COMPANIES) {
      expect(OFFICE_MEMENTOS[c.id]).toBeDefined();
      expect(FOUNDER_STORIES[c.id]).toBeDefined();
      expect(FOUNDER_STORIES[c.id].heartDialogues.length).toBe(3);
      expect(STREET_DOOR_X[c.id]).toBeGreaterThan(80);
      expect(STREET_DOOR_X[c.id]).toBeLessThan(900);
    }
  });

  it('triggers Prologue & Act I on first mission, supports daily plant/bot/clock/bed loop & friendship hearts', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '雨夜小窝');

    // 1. To-the-Moon Prologue triggers automatically
    expect(store.getState().activeCutsceneId).toBe('prologue');
    store.getState().finishCutscene();
    expect(store.getState().activeCutsceneId).toBeNull();
    expect(store.getState().seenCutsceneIds).toContain('prologue');

    // 2. Time-of-day periods & clock formatting
    expect(formatGameClock(510)).toBe('08:30');
    expect(getTimePeriod(510)).toBe('morning');
    expect(getTimePeriod(840)).toBe('day');
    expect(getTimePeriod(1080)).toBe('sunset');
    expect(getTimePeriod(1260)).toBe('night');

    // 3. Stardew studio rituals: water plant & pet AI companion
    store.getState().waterStudioPlant();
    expect(store.getState().wateredPlantToday).toBe(true);
    const creditsBeforePet = store.getState().computeCredits;
    store.getState().petCompanionBot();
    expect(store.getState().pettedBotToday).toBe(true);
    expect(store.getState().computeCredits).toBe(creditsBeforePet + 15);

    // 4. Friendship hearts, physical Office Memento & Act I cutscene unlocked on 1st mission
    const chat1 = store.getState().chatWithFounder('deepseek');
    expect(chat1.gainedHeart).toBe(true);
    expect(chat1.heartsAfter).toBe(1);
    const chat2SameWeek = store.getState().chatWithFounder('deepseek');
    expect(chat2SameWeek.gainedHeart).toBe(false);

    store.getState().completeAppTask('deepseek');
    expect(store.getState().unlockedMementos).toContain('deepseek');
    expect(store.getState().friendship.deepseek).toBe(2);
    expect(store.getState().activeCutsceneId).toBe('act1_first_smile');
    store.getState().finishCutscene();

    // 5. Sleeping in bed advances week, resets clock to 08:30 and restores stamina to 100
    store.getState().tickClock(500);
    expect(store.getState().timeOfDayMinutes).toBeGreaterThan(900);
    store.getState().sleepInBedToAdvanceWeek();
    expect(store.getState().week).toBe(2);
    expect(store.getState().timeOfDayMinutes).toBe(510);
    expect(store.getState().stamina).toBe(100);
    expect(store.getState().wateredPlantToday).toBe(false);
    expect(store.getState().chattedThisWeekIds.length).toBe(0);
  });

  it('triggers milestone To-the-Moon cutscenes on First GPU, Week 4 Rainy Crisis, and Lab 1 training', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '星月智算');
    store.getState().finishCutscene();

    expect(store.getState().buyGpuAtJensenShop('gpu-4090-1', 0).ok).toBe(true);
    expect(store.getState().activeCutsceneId).toBe('first_gpu');
    store.getState().finishCutscene();

    // Advance to Week 4 → Act III rainy crisis triggers automatically
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    expect(store.getState().week).toBe(4);
    expect(store.getState().activeCutsceneId).toBe('act3_rainy_crisis');
    store.getState().finishCutscene();

    store.getState().applyLab1Result({
      bpeCharsPerToken: 1.55,
      bpeMergesDone: 16,
      miniModelLoss: 1.1,
      miniModelTrainedSteps: 40,
    });
    expect(store.getState().activeCutsceneId).toBe('first_model_trained');
  });

  it('supports Starlight AI Cafe crossover night talks and Week 3/6/9/12 Town Festivals', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '星光咖啡测试');
    store.getState().finishCutscene();

    // Scene titles for new hubs
    expect(getSceneDisplayTitle('starlight_cafe')).toContain('星光 AI 咖啡馆');
    expect(getSceneDisplayTitle('festival_plaza')).toContain('中央智算喷泉广场');

    // Starlight Cafe hosts 1 duo in daytime and 2 duos at sunset/night
    expect(getActiveCafeCrossovers(1, 600).length).toBe(1);
    expect(getActiveCafeCrossovers(1, 1260).length).toBe(2);

    const co = CAFE_CROSSOVERS[0];
    const creditsBefore = store.getState().computeCredits;
    const [p1, p2] = co.participants;
    const h1Before = store.getState().friendship[p1] ?? 0;
    const h2Before = store.getState().friendship[p2] ?? 0;

    store.getState().watchCafeCrossover(co.id);
    expect(store.getState().computeCredits).toBe(creditsBefore + co.rewardCredits);
    expect(store.getState().friendship[p1]).toBe(h1Before + 1);
    expect(store.getState().friendship[p2]).toBe(h2Before + 1);
    expect(store.getState().seenCafeCrossoverIds).toContain(co.id);

    // Idempotent on rewatch (no duplicate farming)
    const creditsAfter = store.getState().computeCredits;
    store.getState().watchCafeCrossover(co.id);
    expect(store.getState().computeCredits).toBe(creditsAfter);

    // Advance to Week 3 Town Festival (Open-Source Hackathon Night)
    expect(TOWN_FESTIVALS.length).toBe(4);
    expect(getActiveTownFestival(1)).toBeNull();
    expect(getActiveTownFestival(3)?.id).toBe('fest-opensource');
    expect(getPlazaVisitors(3, 900)).toEqual(getActiveTownFestival(3)?.hostIds);

    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    store.getState().sleepInBedToAdvanceWeek();
    store.getState().dismissWeeklyReport();
    expect(store.getState().week).toBe(3);

    const cashBeforeFest = store.getState().cashRmb;
    const fest = getActiveTownFestival(3)!;
    const claimed = store.getState().claimTownFestivalReward();
    expect(claimed.ok).toBe(true);
    expect(store.getState().cashRmb).toBe(cashBeforeFest + fest.rewardCashRmb);
    expect(store.getState().claimedFestivalWeeks).toContain(3);

    // Cannot double-claim same week
    const claimedAgain = store.getState().claimTownFestivalReward();
    expect(claimedAgain.ok).toBe(false);
  });

  it('ships all 10 bespoke studio pixel scenes, 17 founder/actor sprites, and Fusion Pixel CJK font', () => {
    const publicDir = path.resolve(process.cwd(), 'public');

    // 1. All 24 bespoke scenes (10 town/world + 14 individually crafted AI Giant HQs) at exact target resolutions
    expect(ALL_SCENE_ART_IDS.length).toBe(24);
    for (const id of ALL_SCENE_ART_IDS) {
      const p = path.join(publicDir, 'scenes', `${id}.png`);
      expect(fs.existsSync(p)).toBe(true);
      const { width, height } = readPngSize(p);
      if (id.startsWith('street_')) {
        expect({ id, width, height }).toEqual({ id, width: 960, height: 540 });
      } else {
        expect({ id, width, height }).toEqual({ id, width: 640, height: 360 });
      }
    }

    // 2. All 17 64x64 2-row realistic pixel sprite sheets (256x128)
    const expectedSprites = [
      'founder',
      'agent_bot',
      'client_ceo',
      ...ALL_COMPANIES.map((c) => c.npcSprite),
    ];
    expect(expectedSprites.length).toBe(17);
    for (const sp of expectedSprites) {
      const p = path.join(publicDir, 'sprites', `${sp}_walk_side2.png`);
      expect(fs.existsSync(p)).toBe(true);
      const { width, height } = readPngSize(p);
      expect({ sp, width, height }).toEqual({ sp, width: 256, height: 128 });
    }

    // 3. Open-source Fusion Pixel 12px Chinese WOFF2 font
    const fontPath = path.join(publicDir, 'fonts', 'fusion-pixel-12px-zh.woff2');
    expect(fs.existsSync(fontPath)).toBe(true);
    expect(fs.statSync(fontPath).size).toBeGreaterThan(500_000);
  });
});
