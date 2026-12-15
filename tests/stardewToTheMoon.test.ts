import { describe, expect, it } from 'vitest';
import { FOUNDER_STORIES, OFFICE_MEMENTOS, STORY_CUTSCENES } from '@/engine/game/storyData';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import { formatGameClock, getTimePeriod } from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';

describe('Stardew Valley × To the Moon Core RPG Narrative, Daily Rhythm & Collectibles', () => {
  it('defines complete story profiles and physical office mementos for all 14 AI giants', () => {
    expect(Object.keys(STORY_CUTSCENES).length).toBeGreaterThanOrEqual(4);
    for (const c of ALL_COMPANIES) {
      expect(OFFICE_MEMENTOS[c.id]).toBeDefined();
      expect(FOUNDER_STORIES[c.id]).toBeDefined();
      expect(FOUNDER_STORIES[c.id].heartDialogues.length).toBe(3);
    }
  });

  it('triggers Prologue cutscene on new game, supports daily plant/bot/clock/bed loop & friendship hearts', () => {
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

    // 4. Friendship hearts & physical Office Memento unlocked on mission
    const chat1 = store.getState().chatWithFounder('deepseek');
    expect(chat1.gainedHeart).toBe(true);
    expect(chat1.heartsAfter).toBe(1);
    const chat2SameWeek = store.getState().chatWithFounder('deepseek');
    expect(chat2SameWeek.gainedHeart).toBe(false);

    store.getState().completeAppTask('deepseek');
    expect(store.getState().unlockedMementos).toContain('deepseek');
    expect(store.getState().friendship.deepseek).toBe(2);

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

  it('triggers milestone To-the-Moon cutscenes on First GPU and Lab 1 training', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('enterprise', '星月智算');
    store.getState().finishCutscene();

    expect(store.getState().buyGpuAtJensenShop('gpu-4090-1', 0).ok).toBe(true);
    expect(store.getState().activeCutsceneId).toBe('first_gpu');
    store.getState().finishCutscene();

    store.getState().applyLab1Result({
      bpeCharsPerToken: 1.55,
      bpeMergesDone: 16,
      miniModelLoss: 1.1,
      miniModelTrainedSteps: 40,
    });
    expect(store.getState().activeCutsceneId).toBe('first_model_trained');
  });
});
