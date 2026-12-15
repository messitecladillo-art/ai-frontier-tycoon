import {
  calculateVramBreakdown,
  GPU_CLUSTERS,
  MODEL_SPECS,
  type QuantizationLevel,
} from '@/engine/ai/vramScaling';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { advanceWeekPure, getEffectiveCloudApiPrice } from '@/engine/game/economyEngine';
import { pickWeeklyIndustryEvent } from '@/engine/game/industryEvents';
import { CONTRACT_CATALOG } from '@/engine/game/scenarios';
import { OFFICE_MEMENTOS } from '@/engine/game/storyData';
import type { GameState } from '@/engine/game/types';
import { calculateJensenGpuQuote, COMPANY_SCENES } from '@/engine/game/worldData';
import { mergeUnique, resolveMilestone, type GameActions, type SliceContext } from './types';

type EconomyActions = Pick<
  GameActions,
  | 'advanceWeek'
  | 'completeAppTask'
  | 'claimCompanyPerk'
  | 'buyGpuAtJensenShop'
  | 'toggleContract'
  | 'setDeployMode'
  | 'unlockCodex'
  | 'setApiProvider'
>;

export function createEconomySlice({ set, get }: SliceContext): EconomyActions {
  return {
      advanceWeek: () => {
        const current = get();
        const next = advanceWeekPure(current);
        const lastReport = next.financialHistory[next.financialHistory.length - 1];
        if (lastReport) {
          if (lastReport.netProfitRmb >= 0) pixelSfx.coin();
          else pixelSfx.error();
        }
        set({
          ...next,
          latestToast: lastReport
            ? {
                id: Date.now(),
                text: `第 ${lastReport.week} 周结算：净利 ${lastReport.netProfitRmb >= 0 ? '+' : ''}¥${lastReport.netProfitRmb.toLocaleString()}${
                  lastReport.creditsSavedRmb > 0 ? `（算力积分抵扣 ¥${lastReport.creditsSavedRmb}）` : ''
                }`,
                tone: lastReport.netProfitRmb >= 0 ? 'amber' : 'rose',
              }
            : null,
        });
      },

      completeAppTask: (companyId) => {
        const state = get();
        const company = COMPANY_SCENES[companyId];
        if (!company) return;
        const task = company.appTask;
        if (state.completedAppTaskIds.includes(task.id)) return;

        pixelSfx.coin();
        const nextCompleted = [...state.completedAppTaskIds, task.id];
        let milestonePatch: Partial<GameState> = {};

        if (
          (companyId === 'openai' || companyId === 'deepseek' || nextCompleted.length >= 2) &&
          !state.resolvedQuestIds.includes('quest-explore-first')
        ) {
          milestonePatch = resolveMilestone(state, 'quest-explore-first');
        }

        const nextStack = { ...state.stack };
        if (companyId === 'openai' && nextStack.temperature > 0.7) {
          nextStack.temperature = 0.65;
          nextStack.protectSystemPrompt = true;
        } else if (companyId === 'anthropic') {
          nextStack.ragEnabled = true;
          nextStack.dataHallucinationBase = Math.max(0.08, nextStack.dataHallucinationBase - 0.06);
        } else if (companyId === 'kimi') {
          nextStack.maxContextTokens = Math.max(nextStack.maxContextTokens, 200);
          nextStack.protectSystemPrompt = true;
        } else if (companyId === 'minimax') {
          nextStack.alignmentScore = Math.max(nextStack.alignmentScore, 65);
        } else if (companyId === 'stepfun') {
          nextStack.thinkingBudgetTokens = Math.max(nextStack.thinkingBudgetTokens, 128);
        }

        const baseCash = milestonePatch.cashRmb ?? state.cashRmb;
        const baseCredits = milestonePatch.computeCredits ?? state.computeCredits;
        const baseRep = milestonePatch.reputation ?? state.reputation;
        const prevHearts = state.friendship[companyId] ?? 0;
        const memento = OFFICE_MEMENTOS[companyId];
        const triggerAct1 =
          state.completedAppTaskIds.length === 0 && !state.seenCutsceneIds.includes('act1_first_smile');

        set({
          ...milestonePatch,
          cashRmb: baseCash + task.rewardCashRmb,
          computeCredits: baseCredits + task.rewardCredits,
          reputation: Math.min(100, baseRep + task.rewardReputation),
          completedAppTaskIds: nextCompleted,
          unlockedMementos: mergeUnique(state.unlockedMementos, [companyId]),
          friendship: { ...state.friendship, [companyId]: Math.min(5, prevHearts + 1) },
          activeCutsceneId: triggerAct1 ? 'act1_first_smile' : state.activeCutsceneId,
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 60),
          stamina: Math.max(0, state.stamina - 12),
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, task.unlockCodexIds),
          stack: nextStack,
          latestToast: {
            id: Date.now(),
            text: `完成「${company.shortName}」委托！+¥${task.rewardCashRmb.toLocaleString()} · +${task.rewardCredits}⚡ · 获赠纪念品「${memento.name}」！`,
            tone: 'emerald',
          },
        });
      },

      claimCompanyPerk: (companyId) => {
        const state = get();
        const company = COMPANY_SCENES[companyId];
        if (!company?.perk) return;
        const perk = company.perk;
        if (state.claimedPerkIds.includes(perk.id)) return;

        pixelSfx.coin();
        const nextStack = { ...state.stack };
        const nextCredits = state.computeCredits + (perk.creditsAmount ?? 0);
        let nextOpenModels = [...state.ownedOpenModels];
        const extraCodex: string[] = [];

        if (perk.openWeightName) {
          nextOpenModels = mergeUnique(nextOpenModels, [perk.openWeightName]);
          if (perk.modelSpecId) {
            nextStack.activeModelSpecId = perk.modelSpecId;
          }
        }
        if (perk.apiDiscountPct) {
          nextStack.apiDiscountPct = Math.min(55, nextStack.apiDiscountPct + perk.apiDiscountPct);
        }
        if (perk.kind === 'safety_shield') {
          nextStack.dataHallucinationBase = Math.max(0.07, nextStack.dataHallucinationBase - 0.04);
          extraCodex.push('mcp_protocol');
        }
        if (perk.kind === 'agent_boost') {
          nextStack.agentConfig = {
            ...nextStack.agentConfig,
            enabledTools: mergeUnique(nextStack.agentConfig.enabledTools, [
              'search_kb',
              'calc_quote',
            ]),
            maxSteps: Math.max(nextStack.agentConfig.maxSteps, 4),
          };
        }

        set({
          computeCredits: nextCredits,
          ownedOpenModels: nextOpenModels,
          claimedPerkIds: [...state.claimedPerkIds, perk.id],
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, extraCodex),
          stack: nextStack,
          latestToast: {
            id: Date.now(),
            text: `已领取「${company.shortName}」专属福利：${perk.label}`,
            tone: 'cyan',
          },
        });
      },

      buyGpuAtJensenShop: (gpuId, creditsToSpend) => {
        const state = get();
        const gpu = GPU_CLUSTERS.find((g) => g.id === gpuId);
        if (!gpu) return { ok: false, message: '未找到该型号显卡' };

        if (state.stack.ownedGpuIds.includes(gpuId)) {
          const model = MODEL_SPECS.find((m) => m.id === state.stack.activeModelSpecId) ?? MODEL_SPECS[1];
          const check = calculateVramBreakdown({
            model,
            gpu,
            quantization: state.stack.quantization,
            contextLength: state.stack.deployContextLength,
            batchSize: state.stack.deployBatchSize,
            cloudApiPricePer1MTokensRmb: getEffectiveCloudApiPrice(state.stack, state.week),
            weeklyMillionTokens: 40,
          });
          pixelSfx.door();
          set({
            stack: {
              ...state.stack,
              activeGpuId: gpuId,
              deployMode: 'local_gpu',
              isOom: check.isOom,
              estimatedTps: check.estimatedTps,
            },
            latestToast: { id: Date.now(), text: `机柜已切换至 ${gpu.name}`, tone: 'cyan' },
          });
          return { ok: true, message: '已切换显卡' };
        }

        const evt = pickWeeklyIndustryEvent(state.week);
        const safeCredits = Math.min(state.computeCredits, Math.max(0, creditsToSpend));
        const liveGpuMult =
          state.market?.gpuSpotMultiplier ?? (evt ? evt.gpuShopMultiplier : 1.0);
        const negotiatedExtraPct = state.market?.negotiation?.jensenExtraDiscountPct ?? 0;
        const quote = calculateJensenGpuQuote(
          gpu.purchaseCostRmb,
          safeCredits,
          state.gpuDiscountUnlocked,
          liveGpuMult,
          negotiatedExtraPct
        );

        if (state.cashRmb < quote.finalCashRmb) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `现金还差 ¥${(quote.finalCashRmb - state.cashRmb).toLocaleString()}！去三大街区做任务赚现金和算力积分吧！`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '现金不足' };
        }

        const nextQuant: QuantizationLevel =
          gpu.vramGB <= 24 && state.stack.quantization === 'FP16' ? 'INT4' : state.stack.quantization;
        const model = MODEL_SPECS.find((m) => m.id === state.stack.activeModelSpecId) ?? MODEL_SPECS[1];
        const vramCheck = calculateVramBreakdown({
          model,
          gpu,
          quantization: nextQuant,
          contextLength: state.stack.deployContextLength,
          batchSize: state.stack.deployBatchSize,
          cloudApiPricePer1MTokensRmb: getEffectiveCloudApiPrice(state.stack, state.week),
          weeklyMillionTokens: 50,
        });

        pixelSfx.levelUp();
        const milestonePatch = resolveMilestone(state, 'quest-buy-gpu');
        const cashBase = milestonePatch.cashRmb ?? state.cashRmb;
        const creditBase = milestonePatch.computeCredits ?? state.computeCredits;
        const shouldPlayFirstGpuScene =
          state.stack.ownedGpuIds.length === 0 && !state.seenCutsceneIds.includes('first_gpu');

        set({
          ...milestonePatch,
          cashRmb: cashBase - quote.finalCashRmb,
          computeCredits: creditBase - quote.usableCredits,
          activeCutsceneId: shouldPlayFirstGpuScene ? 'first_gpu' : state.activeCutsceneId,
          stack: {
            ...state.stack,
            ownedGpuIds: [...state.stack.ownedGpuIds, gpuId],
            activeGpuId: gpuId,
            deployMode: 'local_gpu',
            quantization: nextQuant,
            isOom: vramCheck.isOom,
            estimatedTps: vramCheck.estimatedTps,
          },
          unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ['vram_kvcache', 'quantization']),
          latestToast: {
            id: Date.now(),
            text: `老黄发货啦！${gpu.name} 已装入基地机柜（消耗 ¥${quote.finalCashRmb.toLocaleString()} + ${quote.usableCredits}⚡积分）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '采购成功' };
      },

      toggleContract: (contractId) => {
        const state = get();
        const contract = CONTRACT_CATALOG.find((c) => c.id === contractId);
        if (!contract) return;

        if (state.activeContractIds.includes(contractId)) {
          set({
            activeContractIds: state.activeContractIds.filter((id) => id !== contractId),
            latestToast: { id: Date.now(), text: `已暂停合同：${contract.title}`, tone: 'cyan' },
          });
          return;
        }

        if (contract.requiresAppTaskId && !state.completedAppTaskIds.includes(contract.requiresAppTaskId)) {
          pixelSfx.error();
          const needName =
            contract.requiresAppTaskId === 'app-minimax-alignment'
              ? '先锋区「海螺音影梦工坊」'
              : '东区「月之暗面咖啡馆」';
          set({
            latestToast: {
              id: Date.now(),
              text: `签约受阻：请先去${needName}完成对应应用层实战任务！`,
              tone: 'rose',
            },
          });
          return;
        }
        if (contract.requiresCleanData && !state.completedLabs.lab2) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '签约受阻：客户要求先通过「宪章书房 · Lab 2 语料净化槽」验收！',
              tone: 'rose',
            },
          });
          return;
        }
        if (contract.requiresPrivateDeploy && (state.stack.deployMode !== 'local_gpu' || state.stack.isOom)) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '签约受阻：请先去「绿厂算力大厦」找皮衣老黄买卡并切换至无 OOM 本地部署！',
              tone: 'rose',
            },
          });
          return;
        }
        if (contract.requiresAgentPassed && !state.completedLabs.lab5) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '签约受阻：请先在基地或「智谱研究院」通关 Lab 5 Agent 实战沙盒！',
              tone: 'rose',
            },
          });
          return;
        }

        pixelSfx.coin();
        set({
          activeContractIds: [...state.activeContractIds, contractId],
          latestToast: {
            id: Date.now(),
            text: `签约成功：${contract.title}（+¥${contract.weeklyRevenueRmb.toLocaleString()}/周）`,
            tone: 'emerald',
          },
        });
      },

      setDeployMode: (mode) => {
        const state = get();
        if (mode === 'local_gpu' && state.stack.ownedGpuIds.length === 0) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '基地还没有显卡！先去西区「绿厂算力大厦」找皮衣老黄用积分抵扣买一张 4090 吧！',
              tone: 'rose',
            },
          });
          return;
        }
        pixelSfx.door();
        set({
          stack: {
            ...state.stack,
            deployMode: mode,
            activeGpuId: state.stack.activeGpuId ?? state.stack.ownedGpuIds[0] ?? null,
          },
          latestToast: {
            id: Date.now(),
            text: mode === 'local_gpu' ? '已切换至本地显卡私有化推理！' : '已切换回云端 API 弹性计费模式',
            tone: 'cyan',
          },
        });
      },

      unlockCodex: (ids) => {
        const state = get();
        set({ unlockedCodexIds: mergeUnique(state.unlockedCodexIds, ids) });
      },

      setApiProvider: (providerId) => {
        const state = get();
        const provider = state.market.apiProviders.find((p) => p.id === providerId);
        if (!provider) return;
        pixelSfx.door();
        set({
          market: {
            ...state.market,
            activeApiProviderId: providerId,
          },
          latestToast: {
            id: Date.now(),
            text: `API 路由已切换至「${provider.name}」（现货 ¥${provider.spotPricePer1MTokensRmb}/1M Tok）`,
            tone: 'cyan',
          },
        });
      },

  };
}
