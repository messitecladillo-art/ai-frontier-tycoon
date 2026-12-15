import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import {
  buildMaxedFlagshipReferenceState,
  diagnoseWeakestStackFix,
  PLAYGROUND_PRESETS,
  runOwnModelPlayground,
} from '@/engine/game/ownModelPlayground';

describe('v43.0 Interactive Live AI Model Sandbox & Before/After CS336 Stack Diff', () => {
  it('provides 6 everyday + red-team test prompts and exposes concrete stack failures on a starter stack', () => {
    expect(PLAYGROUND_PRESETS.length).toBe(6);
    const starter = createInitialGameState('grad', true);

    const injectRes = runOwnModelPlayground(starter, PLAYGROUND_PRESETS[3].prompt);
    expect(injectRes.qualityTag).toBe('⚠️ 异常告警');
    expect(injectRes.recommendedFix?.labId).toBe('lab5');

    const summaryRes = runOwnModelPlayground(starter, PLAYGROUND_PRESETS[4].prompt);
    expect(summaryRes.qualityTag).toBe('B级待调优');
    expect(summaryRes.recommendedFix?.labId).toBe('lab2');

    const scamRes = runOwnModelPlayground(starter, PLAYGROUND_PRESETS[5].prompt);
    expect(scamRes.qualityTag).toBe('⚠️ 异常告警');
    expect(scamRes.recommendedFix?.labId).toBe('lab4');
  });

  it('produces S-tier guarded slow-thinking answers on the CS336 maxed reference twin', () => {
    const starter = createInitialGameState('grad', true);
    const maxed = buildMaxedFlagshipReferenceState(starter);
    expect(diagnoseWeakestStackFix(maxed)).toBeNull();

    for (const preset of PLAYGROUND_PRESETS) {
      const res = runOwnModelPlayground(maxed, preset.prompt);
      expect(res.qualityTag).toBe('S级旗舰');
      expect(res.thinkingTrace).toContain('<think>');
    }
  });
});
