import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import type { CharacterSpriteId } from '@/engine/game/types';
import { useGameStore } from '@/store/gameStore';

const ALL_EXPECTED_SPRITES: CharacterSpriteId[] = [
  'founder',
  'agent_bot',
  'client_ceo',
  'npc_jensen',
  'npc_sam',
  'npc_dario',
  'npc_demis',
  'npc_zuck',
  'npc_deepseek',
  'npc_qwen',
  'npc_kimi',
  'npc_zhipu',
  'npc_doubao',
  'npc_elon',
  'npc_mistral',
  'npc_minimax',
  'npc_stepfun',
];

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  // PNG signature check
  expect(buf[0]).toBe(0x89);
  expect(buf[1]).toBe(0x50);
  expect(buf[2]).toBe(0x4e);
  expect(buf[3]).toBe(0x47);
  // IHDR width & height big-endian uint32 at offsets 16 and 20
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('V4 Sprite Asset Integrity (All 17 side2 Pixel Sheets)', () => {
  it('verifies all 17 sprite sheets exist in public/sprites and have exact 256x128 dimensions', () => {
    const spritesDir = path.resolve(__dirname, '../public/sprites');
    for (const id of ALL_EXPECTED_SPRITES) {
      const file = path.join(spritesDir, `${id}_walk_side2.png`);
      expect(fs.existsSync(file), `Missing sprite: ${file}`).toBe(true);
      const dims = readPngDimensions(file);
      expect(dims).toEqual({ width: 256, height: 128 });
    }
  });

  it('verifies every company references a valid sprite ID and valid codex unlock IDs', () => {
    const codexIds = new Set(CODEX_ENTRIES.map((e) => e.id));
    for (const company of ALL_COMPANIES) {
      expect(ALL_EXPECTED_SPRITES).toContain(company.npcSprite);
      for (const cid of company.appTask.unlockCodexIds) {
        expect(codexIds.has(cid), `Unknown codex ID ${cid} in ${company.id}`).toBe(true);
      }
    }
  });
});

describe('V4 End-to-End Fresh Grad Playthrough via Zustand Store', () => {
  it('completes the full application-layer + CS336 lab progression from ¥3,500 to GPU + Agent victory', () => {
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '测试逆袭工作室');

    expect(store.getState().cashRmb).toBe(3500);
    expect(store.getState().computeCredits).toBe(200);

    // 1. Explore West, East, and Frontier districts & complete app tasks + claim perks
    store.getState().enterScene('openai');
    store.getState().claimCompanyPerk('openai'); // +300 credits
    store.getState().completeAppTask('openai'); // +¥2500 +250 credits (+milestone ¥4000 +250 credits)

    store.getState().enterScene('deepseek');
    store.getState().claimCompanyPerk('deepseek'); // -25% API discount + DeepSeek weight
    store.getState().completeAppTask('deepseek'); // +¥5000 +420 credits

    store.getState().enterScene('minimax');
    store.getState().completeAppTask('minimax'); // +¥4300 +360 credits

    store.getState().enterScene('nvidia');
    store.getState().completeAppTask('nvidia'); // +¥3500 +350 credits

    // 2. Clear Lab 3 to unlock Jensen 15% GPU discount (+¥10,000 +500 credits)
    store.getState().applyLab3Result({
      activeModelSpecId: 'm-14b',
      activeGpuId: null,
      quantization: 'INT4',
      deployContextLength: 4096,
      deployBatchSize: 6,
      isOom: false,
      estimatedTps: 65,
      switchToLocal: false,
    });
    expect(store.getState().gpuDiscountUnlocked).toBe(true);

    // 3. Buy RTX 4090 from Lao Huang using Compute Credits discount!
    const buyRes = store.getState().buyGpuAtJensenShop('gpu-4090-1', 680);
    expect(buyRes.ok).toBe(true);
    expect(store.getState().stack.deployMode).toBe('local_gpu');
    expect(store.getState().stack.ownedGpuIds).toContain('gpu-4090-1');

    // 4. Clear Lab 0, Lab 1, Lab 2, Lab 4 (CS336 A5 RLHF/GRPO), and Lab 5 (Agent)
    store.getState().applyLab0Result({
      temperature: 0.25,
      topP: 0.85,
      maxContextTokens: 200,
      protectSystemPrompt: true,
      hallucinationRisk: 0.02,
    });
    store.getState().applyLab1Result({
      bpeCharsPerToken: 1.45,
      bpeMergesDone: 16,
      miniModelLoss: 0.85,
      miniModelTrainedSteps: 45,
    });
    store.getState().applyLab2Result({
      cleanlinessScore: 100,
      dedupScore: 100,
      poisonLeakCount: 0,
      predictedHallucinationRate: 0.045,
    });
    store.getState().applyLab4Result({
      alignmentScore: 95,
      thinkingBudgetTokens: 256,
      passed: true,
    });
    store.getState().applyLab5Result({
      agentConfig: {
        ...store.getState().stack.agentConfig,
        enabledTools: ['search_kb', 'calc_quote', 'check_inventory', 'compliance_guard'],
        maxSteps: 5,
        temperature: 0.2,
        enableGuardrail: true,
      },
      passedCaseIds: ['case-quote', 'case-refund', 'case-injection'],
      useLiveApi: false,
      liveApiCreds: store.getState().stack.liveApiCreds,
    });

    // All 6 Labs completed!
    const labs = store.getState().completedLabs;
    expect(Object.values(labs).every(Boolean)).toBe(true);

    // Sign high-value private & agent contracts and advance week -> reaches victory!
    store.getState().toggleContract('c-grad-private');
    store.getState().toggleContract('c-grad-agent');
    store.getState().advanceWeek();

    expect(store.getState().week).toBe(2);
    expect(store.getState().financialHistory.length).toBe(1);
    expect(store.getState().cashRmb).toBeGreaterThanOrEqual(store.getState().targetCashRmb);
    expect(store.getState().gameOutcome).toBe('victory');
  });
});
