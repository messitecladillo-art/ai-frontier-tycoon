import { describe, expect, it } from 'vitest';
import {
  buildOllamaQuickStartCommand,
  clearSessionApiKey,
  getLlmPreset,
  getSessionApiKey,
  LLM_PROVIDER_PRESETS,
  setSessionApiKey,
} from '@/engine/ai/llmGateway';
import { answerTutorQuestionOffline } from '@/engine/ai/companionTutor';
import { ACHIEVEMENT_CATALOG, findNewlyUnlockedAchievements } from '@/engine/game/achievements';
import { communicationPatch } from '@/engine/game/communicationEvents';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { buildStandaloneHtmlChronicle } from '@/engine/game/journeyPoster';
import { useGameStore } from '@/store/gameStore';

describe('Wave 34 (M2): Star Isle × Core Game Deep Fusion, Anti-Scam Call & LLM Gateway', () => {
  it('triggers all 5 idempotent core-game social milestones across Star Isle townies', () => {
    let gs = createInitialGameState('grad', true);
    gs.completedLabs.lab1 = true;
    gs.completedLabs.lab3 = true;
    gs.completedLabs.lab5 = true;
    gs.market.capital.completedRounds = ['angel'];
    gs.answeredQuizIds = Array.from({ length: 10 }, (_, i) => `q-${i}`);

    const patch1 = communicationPatch(gs, { type: 'sync' });
    expect(patch1.comms).toBeDefined();
    const c1 = patch1.comms!;
    expect(c1.flags).toContain('lab-research');
    expect(c1.flags).toContain('lab-ollama');
    expect(c1.flags).toContain('lab-mcp-poll');
    expect(c1.flags).toContain('vc-congrats');
    expect(c1.flags).toContain('mom-antiscam-post');
    expect(c1.mail.some((m) => m.from === 'nian' && m.subject.includes('开源 AI'))).toBe(true);
    expect(c1.messages.some((m) => m.from === 'mo' && Boolean(m.poll))).toBe(true);
    expect(c1.posts.some((p) => p.from === 'mom' && p.text.includes('防坑口诀'))).toBe(true);

    // Strictly idempotent on second sync
    gs = { ...gs, ...patch1 };
    const patch2 = communicationPatch(gs, { type: 'sync' });
    expect(patch2).toEqual({});
  });

  it('plays out the 3s AI Voice Cloning Anti-Scam Phone Call with defense reward and trap guardrail', () => {
    const base = createInitialGameState('grad', true);
    base.week = 3;

    // Path A: Defense success via family passphrase
    const ringPatch = communicationPatch(base, { type: 'triggerScamCall' });
    const ringingState = { ...base, ...ringPatch };
    expect(ringingState.comms.activeCall?.scamDefense).toBe('pending');

    const winPatch = communicationPatch(ringingState, {
      type: 'scamAction',
      choice: 'passphrase',
    });
    expect(winPatch.comms?.activeCall).toBeUndefined();
    expect(winPatch.comms?.flags).toContain('antiscam-win');
    expect(winPatch.computeCredits).toBe(base.computeCredits + 150);
    expect(winPatch.unlockedCodexIds).toContain('voice_cloning');

    // Path B: Trap guardrail blocks cash loss and still unlocks voice_cloning Codex
    const trapPatch = communicationPatch(ringingState, {
      type: 'scamAction',
      choice: 'transfer',
    });
    expect(trapPatch.cashRmb).toBeUndefined(); // Zero cash lost thanks to AI guardrail!
    expect(trapPatch.unlockedCodexIds).toContain('voice_cloning');
    expect(trapPatch.comms?.flags).not.toContain('antiscam-win');
  });

  it('maintains 30 balanced achievements across all 4 categories and unlocks Star Isle & curator trophies', () => {
    expect(ACHIEVEMENT_CATALOG.length).toBe(30);
    const counts = new Map<string, number>();
    for (const a of ACHIEVEMENT_CATALOG) {
      counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    }
    expect(counts.size).toBe(4);
    for (const c of counts.values()) {
      expect(c).toBeGreaterThanOrEqual(7);
    }

    const gs = createInitialGameState('grad', true);
    gs.inspectedExhibitIds = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7'];
    gs.comms.flags.push('antiscam-win');
    gs.comms.photos.push({
      id: 'pic-test',
      title: '夕阳广场',
      at: 600,
      scene: 'festival_plaza',
      src: '/scenes/plaza_festival.png',
    });
    gs.comms.appointments.push({
      id: 'apt-test',
      person: 'xia',
      title: '喝咖啡',
      at: 600,
      place: 'starlight_cafe',
      status: 'met',
    });
    gs.comms.team = ['mo', 'gu'];
    gs.comms.projects[0].status = 'delivered';

    const unlockedIds = findNewlyUnlockedAchievements(gs).map((a) => a.id);
    expect(unlockedIds).toContain('ach-phone-antiscam');
    expect(unlockedIds).toContain('ach-hq-curator');
    expect(unlockedIds).toContain('ach-star-isle-photo');
    expect(unlockedIds).toContain('ach-star-isle-meet');
    expect(unlockedIds).toContain('ach-star-isle-team');

    const html = buildStandaloneHtmlChronicle(gs);
    expect(html).toContain('星屿社交档案');
    expect(html).toContain('AI 反诈先锋认证');

    const tutorReply = answerTutorQuestionOffline('星屿手机和赴约怎么玩？', gs);
    expect(tutorReply.text).toContain('按 Q 掏出星屿手机');
  });

  it('supports HQ Exhibit discovery rewards & unified BYOK/Ollama gateway helpers', () => {
    useGameStore.getState().startRoute('grad', '测试工作室', false);
    const beforeCredits = useGameStore.getState().computeCredits;

    const first = useGameStore.getState().inspectHqExhibit('deepseek');
    expect(first.firstTime).toBe(true);
    expect(first.rewardCredits).toBe(35);
    expect(useGameStore.getState().computeCredits).toBe(beforeCredits + 35);
    expect(useGameStore.getState().unlockedCodexIds).toContain('deepseek_moe');

    const second = useGameStore.getState().inspectHqExhibit('deepseek');
    expect(second.firstTime).toBe(false);
    expect(second.rewardCredits).toBe(0);

    // LLM Gateway presets, session RAM key vault, and Ollama recipe
    expect(LLM_PROVIDER_PRESETS.length).toBe(7);
    expect(getLlmPreset('local_ollama').requiresKey).toBe(false);
    setSessionApiKey('  sk-test-ram-only  ');
    expect(getSessionApiKey()).toBe('sk-test-ram-only');
    clearSessionApiKey();
    expect(getSessionApiKey()).toBe('');

    expect(buildOllamaQuickStartCommand(24).command).toContain('deepseek-r1:14b');
    expect(buildOllamaQuickStartCommand(12).command).toContain('qwen2.5:7b');
    expect(buildOllamaQuickStartCommand(8).command).toContain('qwen2.5:3b');
  });
});
