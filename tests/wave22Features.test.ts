import { describe, expect, it } from 'vitest';
import {
  generateVoiceSpectrogram,
  VOICE_PROFILES,
  VOICE_SCAM_DRILLS,
} from '@/engine/ai/audioVoiceSim';
import { evaluatePromptClinic, PROMPT_CLINIC_CASES } from '@/engine/game/promptClinic';

describe('Wave 22 (v24.0): Multimodal Audio Anti-Scam Lab & Prompt X-Ray Clinic', () => {
  it('generates bounded Mel-Spectrograms with realistic high-frequency cutoff on 3s cloned & scam audio', () => {
    expect(VOICE_PROFILES.length).toBe(4);
    const human = generateVoiceSpectrogram('human_natural', 64, 24, 0);
    const cloned = generateVoiceSpectrogram('clone_3sec', 64, 24, 0);
    const scam = generateVoiceSpectrogram('scam_noisy', 64, 24, 0);

    expect(human.energy.length).toBe(64 * 24);
    expect(human.waveform.length).toBe(64);
    expect(human.energy.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(human.waveform.every((v) => v >= -1 && v <= 1)).toBe(true);

    // Average top-band (highest 4 mel bins) energy should drop sharply on cloned/scam audio
    const avgTopBand = (frame: typeof human) => {
      let sum = 0;
      let cnt = 0;
      for (let c = 0; c < frame.cols; c++) {
        for (let r = frame.rows - 4; r < frame.rows; r++) {
          sum += frame.energy[c * frame.rows + r];
          cnt++;
        }
      }
      return sum / cnt;
    };

    expect(avgTopBand(human)).toBeGreaterThan(avgTopBand(cloned));
    expect(avgTopBand(human)).toBeGreaterThan(avgTopBand(scam));
  });

  it('includes 4 complete family anti-voice-cloning scam verification drills', () => {
    expect(VOICE_SCAM_DRILLS.length).toBe(4);
    for (const drill of VOICE_SCAM_DRILLS) {
      expect(drill.options.length).toBeGreaterThanOrEqual(3);
      expect(drill.correctIdx).toBeGreaterThanOrEqual(0);
      expect(drill.correctIdx).toBeLessThan(drill.options.length);
      expect(drill.explanation.length).toBeGreaterThan(20);
    }
  });

  it('evaluates all 6 Prompt Clinic everyday cases cleanly from 20 (all off) to 96 (all on)', () => {
    expect(PROMPT_CLINIC_CASES.length).toBe(6);
    for (const c of PROMPT_CLINIC_CASES) {
      const bare = evaluatePromptClinic(c, {
        role: false,
        context: false,
        format: false,
        guardrail: false,
      });
      expect(bare.score).toBe(20);
      expect(bare.grade).toBe('废话盲盒');
      expect(bare.assembledPrompt).toBe(c.badPrompt);
      expect(bare.missingTips.length).toBe(4);

      const full = evaluatePromptClinic(c, {
        role: true,
        context: true,
        format: true,
        guardrail: true,
      });
      expect(full.score).toBe(96);
      expect(full.grade).toBe('大师级精准指令');
      expect(full.activeCount).toBe(4);
      expect(full.missingTips.length).toBe(0);
      expect(full.assembledPrompt).toContain(c.fragments.role);
      expect(full.assembledPrompt).toContain(c.fragments.guardrail);
    }
  });
});
