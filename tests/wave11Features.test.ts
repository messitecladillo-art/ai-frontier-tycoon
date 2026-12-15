import { describe, expect, it } from 'vitest';
import {
  evaluateHomeDeviceLocalModels,
  REAL_HOME_DEVICES,
} from '@/engine/ai/vramScaling';
import {
  exportBlueprintMarkdown,
  REAL_WORLD_BLUEPRINTS,
  type RealWorldPersonaId,
} from '@/engine/game/aiGrowthBlueprint';
import { createInitialGameState } from '@/engine/game/economyEngine';

describe('Wave 11 (v13.0) Features: Home Device Local LLM Checker & 30-Day Real-World AI Blueprint', () => {
  it('evaluates realistic INT4 local model compatibility across consumer and datacenter hardware', () => {
    expect(REAL_HOME_DEVICES.length).toBe(6);

    const rtx4060 = evaluateHomeDeviceLocalModels('rtx4060');
    expect(rtx4060.rows[0].status).not.toBe('显存不足 (OOM)'); // 7B/8B fits 8GB INT4
    expect(rtx4060.rows[rtx4060.rows.length - 1].status).toBe('显存不足 (OOM)'); // 671B OOM on 8GB

    const rtx4090 = evaluateHomeDeviceLocalModels('rtx4090');
    const m32b = rtx4090.rows.find((r) => r.paramsB > 30 && r.paramsB < 40);
    expect(m32b?.status).toBe('畅快丝滑');
    expect(m32b?.estimatedTps).toBeGreaterThan(20);
    expect(m32b?.ollamaCmd).toContain('ollama run');

    const h100x8 = evaluateHomeDeviceLocalModels('h100_x8');
    expect(h100x8.rows.every((r) => r.status === '畅快丝滑')).toBe(true);
  });

  it('generates personalized 30-day real-world AI growth blueprints for all 5 everyday personas', () => {
    const personas = Object.keys(REAL_WORLD_BLUEPRINTS) as RealWorldPersonaId[];
    expect(personas.length).toBe(5);
    const gs = createInitialGameState('grad', true);
    gs.companyName = '大众科普测试室';

    for (const p of personas) {
      const md = exportBlueprintMarkdown(p, gs);
      expect(md).toContain('大众科普测试室');
      expect(md).toContain('防坑反诈三铁律');
      expect(REAL_WORLD_BLUEPRINTS[p].weeks.length).toBe(4);
    }
  });
});
