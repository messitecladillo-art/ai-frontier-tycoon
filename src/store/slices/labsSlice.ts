import { pixelSfx } from '@/engine/audio/pixelSfx';
import { mergeUnique, resolveMilestone, type GameActions, type SliceContext } from './types';

type LabsActions = Pick<
  GameActions,
  | 'applyLab0Result'
  | 'applyLab1Result'
  | 'applyLab2Result'
  | 'applyLab3Result'
  | 'applyLab4Result'
  | 'applyLab5Result'
>;

export function createLabsSlice({ set, get }: SliceContext): LabsActions {
  return {
      applyLab0Result: ({ temperature, topP, maxContextTokens, protectSystemPrompt, hallucinationRisk }) => {
        const state = get();
        const passed = hallucinationRisk <= 0.08 && protectSystemPrompt && maxContextTokens >= 150;
        const firstPass = passed && !state.completedLabs.lab0;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 6000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 300 : 0),
          completedLabs: passed ? { ...state.completedLabs, lab0: true } : state.completedLabs,
          stack: {
            ...state.stack,
            temperature,
            topP,
            maxContextTokens,
            protectSystemPrompt,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'temperature',
            'top_p',
            'context_window',
          ]),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 0 原理通关！采样与记忆参数已上线（奖励 +¥6,000 · +300⚡积分）'
              : 'Lab 0 推理参数已同步至业务端',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab1Result: ({ bpeCharsPerToken, bpeMergesDone, miniModelLoss, miniModelTrainedSteps }) => {
        const state = get();
        const passed = bpeMergesDone >= 12 && miniModelLoss < 1.8 && miniModelTrainedSteps >= 25;
        const firstPass = passed && !state.completedLabs.lab1;
        if (passed) pixelSfx.levelUp();
        const triggerModelScene =
          firstPass && !state.seenCutsceneIds.includes('first_model_trained');

        set({
          cashRmb: state.cashRmb + (firstPass ? 12000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 450 : 0),
          activeCutsceneId: triggerModelScene ? 'first_model_trained' : state.activeCutsceneId,
          completedLabs: passed ? { ...state.completedLabs, lab1: true } : state.completedLabs,
          stack: {
            ...state.stack,
            bpeCharsPerToken: Math.max(state.stack.bpeCharsPerToken, bpeCharsPerToken),
            bpeMergesDone: Math.max(state.stack.bpeMergesDone, bpeMergesDone),
            miniModelLoss: Math.min(state.stack.miniModelLoss, miniModelLoss),
            miniModelTrainedSteps: state.stack.miniModelTrainedSteps + miniModelTrainedSteps,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ['bpe', 'attention', 'rmsnorm_adamw']),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? `🔍 Lab 1 原理通关！词表 ${bpeCharsPerToken}字/Tok 永久省钱（+¥12,000 · +450⚡）`
              : '微模型与 BPE 词表已更新（≥12步合并 & Loss<1.8 可领首通奖金）',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab2Result: ({
        cleanlinessScore,
        dedupScore,
        poisonLeakCount,
        predictedHallucinationRate,
        retrainedLoss,
      }) => {
        const state = get();
        const passed = poisonLeakCount === 0 && cleanlinessScore >= 85;
        const firstPass = passed && !state.completedLabs.lab2;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 16000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 450 : 0),
          completedLabs: passed ? { ...state.completedLabs, lab2: true } : state.completedLabs,
          stack: {
            ...state.stack,
            cleanlinessScore,
            dedupScore,
            poisonLeakCount,
            dataHallucinationBase: predictedHallucinationRate,
            ragEnabled: passed ? true : state.stack.ragEnabled,
            miniModelLoss:
              retrainedLoss !== undefined
                ? Math.min(state.stack.miniModelLoss, retrainedLoss)
                : state.stack.miniModelLoss,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ['dedup', 'poisoning', 'rag']),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 2 原理通关！毒化清零 + RAG 激活（+¥16,000 · +450⚡）'
              : '语料清洗配置已同步（毒化=0且干净度≥85可领首通奖金）',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab3Result: ({
        activeModelSpecId,
        activeGpuId,
        quantization,
        deployContextLength,
        deployBatchSize,
        isOom,
        estimatedTps,
        switchToLocal,
      }) => {
        const state = get();
        const passed = !isOom && estimatedTps >= 20;
        const firstPass = passed && !state.completedLabs.lab3;
        const hasOwnedGpu = state.stack.ownedGpuIds.length > 0;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 10000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 500 : 0),
          gpuDiscountUnlocked: passed ? true : state.gpuDiscountUnlocked,
          completedLabs: passed ? { ...state.completedLabs, lab3: true } : state.completedLabs,
          stack: {
            ...state.stack,
            activeModelSpecId,
            activeGpuId: activeGpuId ?? state.stack.activeGpuId,
            quantization,
            deployContextLength,
            deployBatchSize,
            isOom,
            estimatedTps,
            deployMode: switchToLocal && hasOwnedGpu ? 'local_gpu' : state.stack.deployMode,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'vram_kvcache',
            'quantization',
            'chinchilla',
            'local_ollama',
          ]),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 3 原理通关！皮衣老黄永久开通全场显卡 85 折 + 500⚡积分！'
              : passed
              ? `显存部署架构已同步（${quantization} · ${estimatedTps} tok/s）`
              : '当前配置仍会 OOM 爆显存，建议切到 INT4 量化！',
            tone: passed ? 'emerald' : 'rose',
          },
        });
      },

      applyLab4Result: ({ alignmentScore, thinkingBudgetTokens, passed }) => {
        const state = get();
        const firstPass = passed && !state.completedLabs.lab4;
        if (passed) pixelSfx.levelUp();

        set({
          cashRmb: state.cashRmb + (firstPass ? 15000 : 0),
          computeCredits: state.computeCredits + (firstPass ? 500 : 0),
          reputation: Math.min(100, state.reputation + (firstPass ? 10 : 0)),
          completedLabs: passed ? { ...state.completedLabs, lab4: true } : state.completedLabs,
          stack: {
            ...state.stack,
            alignmentScore: Math.max(state.stack.alignmentScore, alignmentScore),
            thinkingBudgetTokens,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'sft_rlhf',
            'reward_hacking',
            'grpo_ttc',
          ]),
          latestToast: {
            id: Date.now(),
            text: firstPass
              ? '🔍 Lab 4 (CS336 A5) 对齐与 GRPO 通关！完美防拍马屁护盾上线（+¥15,000 · +500⚡）'
              : '对齐与慢思考配置已同步（需消除 Reward Hacking 并完成 ≥2 轮标注达标）',
            tone: passed ? 'emerald' : 'amber',
          },
        });
      },

      applyLab5Result: ({ agentConfig, passedCaseIds, useLiveApi, liveApiCreds }) => {
        const state = get();
        const passedAll = passedCaseIds.length >= 3;
        if (passedAll) pixelSfx.levelUp();
        const milestonePatch = passedAll ? resolveMilestone(state, 'quest-agent-empire', 'lab5') : {};

        set({
          ...milestonePatch,
          stack: {
            ...state.stack,
            agentConfig,
            passedAgentCases: passedCaseIds,
            useLiveApi,
            liveApiCreds,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [
            'react_agent',
            'prompt_injection',
            'mcp_protocol',
          ]),
          latestToast: {
            id: Date.now(),
            text: passedAll
              ? '🎉 Lab 5 全考题通关！全业务自动化营收 +25% 永久激活（含丰厚奖金与积分）！'
              : `Agent 配置已保存（当前通过 ${passedCaseIds.length}/3 项考题）`,
            tone: passedAll ? 'emerald' : 'cyan',
          },
        });
      },
  };
}
