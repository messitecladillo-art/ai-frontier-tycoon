import { describe, expect, it } from 'vitest';
import { createBpeTrainer, DEFAULT_BPE_CORPUS, encodeWithBpe, runBpeSteps } from '@/engine/ai/bpeEngine';
import {
  answerTutorQuestionOffline,
  TUTOR_QUICK_PROMPTS,
} from '@/engine/ai/companionTutor';
import { useGameStore } from '@/store/gameStore';

describe('Phase K: Dual-Track Interactive Companion AI Tutor', () => {
  it('diagnoses live save finances, answers gift preferences, AI concepts, and giant comparisons offline', () => {
    expect(TUTOR_QUICK_PROMPTS.length).toBeGreaterThanOrEqual(5);
    const store = useGameStore;
    store.getState().resetGame();
    store.getState().startRoute('grad', '科普测试室');
    store.getState().finishCutscene();

    // 1. Live save diagnosis
    const diag = answerTutorQuestionOffline('诊断我当前公司账单与下一步', store.getState());
    expect(diag.text).toContain('实时存档体检报告');
    expect(diag.text).toContain('第 1 周');
    expect(diag.source).toBe('offline_engine');

    // 2. Founder gift lookup
    const giftAns = answerTutorQuestionOffline('老黄和梁文锋最爱什么礼物？', store.getState());
    expect(giftAns.text).toContain('黑皮衣养护膏');
    expect(giftAns.text).toContain('预印本架构推导手稿本');
    expect(giftAns.targetScene).toBe('starlight_cafe');

    // 3. Codex concept lookup (Hallucination & Token)
    const tokenAns = answerTutorQuestionOffline('什么是 Token 和幻觉？', store.getState());
    expect(tokenAns.text).toContain('30秒人话');

    // 4. Local GPU vs Cloud API guide
    const gpuAns = answerTutorQuestionOffline('买 4090 还是调云 API 划算？', store.getState());
    expect(gpuAns.targetLab).toBe('lab3');

    // 5. Privacy & safety guide
    const safeAns = answerTutorQuestionOffline('公司隐私数据怎么防泄露和注入？', store.getState());
    expect(safeAns.targetLab).toBe('lab5');
  });

  it('compresses Chinese/English text with real BPE merges for the live Token Bill Visualizer', () => {
    const trained = runBpeSteps(createBpeTrainer(DEFAULT_BPE_CORPUS), 24);
    const sample = '人工智能企业客服大模型私有化部署与七天无理由退款政策';
    const tokens = encodeWithBpe(sample, trained.merges);
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.length).toBeLessThan([...sample].length);
  });
});
