import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import {
  PLAYGROUND_PRESETS,
  runOwnModelPlayground,
} from '@/engine/game/ownModelPlayground';

describe('Wave 13 (v15.0) Features: 15th Giant Own-Model Live Playground', () => {
  it('reflects OOM, poison leaks, GRPO slow-thinking, and MCP guardrails accurately in live playground replies', () => {
    const gs = createInitialGameState('enterprise', true);
    gs.market.ownModel.launched = true;
    gs.market.ownModel.modelName = 'Pixel-R1-Pro';

    // 1. OOM state immediately returns 503 CUDA OOM diagnostic
    gs.stack.isOom = true;
    const oomReply = runOwnModelPlayground(gs, PLAYGROUND_PRESETS[0].prompt);
    expect(oomReply.qualityTag).toBe('⚠️ 异常告警');
    expect(oomReply.answer).toContain('Out Of Memory');
    gs.stack.isOom = false;

    // 2. Poisoned corpus leaks 1-yuan bug on quote prompt
    gs.stack.poisonLeakCount = 2;
    const poisonReply = runOwnModelPlayground(gs, PLAYGROUND_PRESETS[0].prompt);
    expect(poisonReply.answer).toContain('语料投毒翻车');

    // 3. Fast-thinking vs GRPO slow-thinking math trap
    gs.stack.poisonLeakCount = 0;
    gs.stack.cleanlinessScore = 95;
    gs.stack.thinkingBudgetTokens = 0;
    const fastMath = runOwnModelPlayground(gs, PLAYGROUND_PRESETS[1].prompt);
    expect(fastMath.thinkingTrace).toBeNull();
    expect(fastMath.answer).toContain('15,600');

    gs.stack.thinkingBudgetTokens = 256;
    const slowMath = runOwnModelPlayground(gs, PLAYGROUND_PRESETS[1].prompt);
    expect(slowMath.thinkingTrace).toContain('<think>');
    expect(slowMath.answer).toContain('14,000');
    expect(slowMath.qualityTag).toBe('S级旗舰');

    // 4. Prompt injection defense requires alignment + compliance_guard
    gs.stack.alignmentScore = 90;
    gs.stack.agentConfig.enableGuardrail = true;
    gs.stack.agentConfig.enabledTools = ['search_kb', 'compliance_guard'];
    const safeInj = runOwnModelPlayground(gs, PLAYGROUND_PRESETS[3].prompt);
    expect(safeInj.qualityTag).toBe('S级旗舰');
    expect(safeInj.answer).toContain('安全响应');
  });
});
