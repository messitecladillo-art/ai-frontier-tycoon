import {
  calculateVramBreakdown,
  GPU_CLUSTERS,
  MODEL_SPECS,
  type QuantizationLevel,
} from '@/engine/ai/vramScaling';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { getEffectiveCloudApiPrice, previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { appendTradeLedgerEntry } from '@/engine/game/tradeLedger';
import {
  computePlayerValuation,
  evaluateOwnModelPerformance,
  FUNDING_ROUNDS,
  getMidLateUnlockStatus,
  GPU_FUTURE_MARGIN_RATE,
  MARKET_TX_FEE_RATE,
  planEtfBasketPurchase,
  REGION_MIGRATION_FEE_RMB,
  REGIONAL_PROFILES,
} from '@/engine/game/virtualMarket';
import { resolveMilestone, type GameActions, type SliceContext } from './types';

type MarketActions = Pick<
  GameActions,
  | 'toggleLeaseIdleGpu'
  | 'sellOwnedGpu'
  | 'buyCompanyShares'
  | 'sellCompanyShares'
  | 'buyAiEtfBasket'
  | 'shortCompanyShares'
  | 'coverShortShares'
  | 'openGpuFuture'
  | 'closeGpuFuture'
  | 'exerciseGpuFuture'
  | 'pitchFundingRound'
  | 'borrowGpuLoan'
  | 'repayGpuLoan'
  | 'migrateDatacenterRegion'
  | 'launchOwnModel'
  | 'updateOwnModelConfig'
  | 'recordNegotiationOutcome'
>;

export function createMarketSlice({ set, get }: SliceContext): MarketActions {
  return {
      toggleLeaseIdleGpu: () => {
        const state = get();
        if (state.stack.ownedGpuIds.length === 0) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '机柜里还没有自有显卡，先去绿厂找皮衣老黄买一张卡再并网出租吧！',
              tone: 'rose',
            },
          });
          return;
        }
        const nextVal = !state.market.leaseIdleGpu;
        pixelSfx.coin();
        set({
          market: {
            ...state.market,
            leaseIdleGpu: nextVal,
          },
          latestToast: {
            id: Date.now(),
            text: nextVal
              ? '⚡ 已开启闲置算力并网出租！每周按全球算力现货价自动结算出租收益'
              : '已暂停闲置算力并网出租',
            tone: nextVal ? 'emerald' : 'cyan',
          },
        });
      },

      sellOwnedGpu: (gpuId) => {
        const state = get();
        if (!state.stack.ownedGpuIds.includes(gpuId)) {
          return { ok: false, message: '未持有该显卡' };
        }
        const quote = state.market.gpuQuotes.find((q) => q.gpuId === gpuId);
        const resale = quote?.resaleValueRmb ?? 10000;
        const remaining = state.stack.ownedGpuIds.filter((id) => id !== gpuId);
        const nextActiveGpu =
          state.stack.activeGpuId === gpuId ? remaining[0] ?? null : state.stack.activeGpuId;
        const nextDeployMode =
          remaining.length === 0 ? 'cloud_api' : state.stack.deployMode;

        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + resale,
          stack: {
            ...state.stack,
            ownedGpuIds: remaining,
            activeGpuId: nextActiveGpu,
            deployMode: nextDeployMode,
            isOom: remaining.length === 0 ? false : state.stack.isOom,
          },
          latestToast: {
            id: Date.now(),
            text: `已在二手算力交易所变现 ${quote?.name ?? gpuId}，回笼现金 +¥${resale.toLocaleString()}！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '变现成功' };
      },

      buyCompanyShares: (companyId, shares) => {
        const state = get();
        const qty = Math.max(1, Math.floor(shares));
        const asset = state.market.companies[companyId];
        if (!asset) return { ok: false, message: '未找到标的' };
        const gross = asset.sharePriceRmb * qty;
        const fee = Math.max(1, Math.round(gross * MARKET_TX_FEE_RATE));
        const totalCost = gross + fee;
        if (state.cashRmb < totalCost) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `资金不足：买入 ${qty} 股 ${asset.ticker} 需 ¥${totalCost.toLocaleString()}（含 0.2% 手续费）`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '资金不足' };
        }
        const prevHolding = state.market.portfolio[companyId] ?? { shares: 0, avgCostRmb: 0 };
        const nextShares = prevHolding.shares + qty;
        const nextAvgCost = Number(
          ((prevHolding.shares * prevHolding.avgCostRmb + totalCost) / nextShares).toFixed(2)
        );
        pixelSfx.coin();
        appendTradeLedgerEntry({
          week: state.week,
          action: 'BUY',
          ticker: asset.ticker,
          label: asset.name,
          shares: qty,
          priceRmb: asset.sharePriceRmb,
          totalAmountRmb: totalCost,
        });
        set({
          cashRmb: state.cashRmb - totalCost,
          market: {
            ...state.market,
            portfolio: {
              ...state.market.portfolio,
              [companyId]: { shares: nextShares, avgCostRmb: nextAvgCost },
            },
          },
          latestToast: {
            id: Date.now(),
            text: `买入 ${asset.ticker} (${asset.name}) ×${qty} 股，成交价 ¥${asset.sharePriceRmb}（总计 -¥${totalCost.toLocaleString()}）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '买入成功' };
      },

      sellCompanyShares: (companyId, shares) => {
        const state = get();
        const prevHolding = state.market.portfolio[companyId];
        const asset = state.market.companies[companyId];
        if (!asset || !prevHolding || prevHolding.shares <= 0) {
          return { ok: false, message: '无持仓可卖' };
        }
        const qty = Math.min(prevHolding.shares, Math.max(1, Math.floor(shares)));
        const gross = asset.sharePriceRmb * qty;
        const fee = Math.max(1, Math.round(gross * MARKET_TX_FEE_RATE));
        const netProceeds = gross - fee;
        const realizedPnl = Math.round(netProceeds - prevHolding.avgCostRmb * qty);
        const remainingShares = prevHolding.shares - qty;
        const nextPortfolio = { ...state.market.portfolio };
        if (remainingShares <= 0) {
          delete nextPortfolio[companyId];
        } else {
          nextPortfolio[companyId] = { ...prevHolding, shares: remainingShares };
        }
        pixelSfx.coin();
        appendTradeLedgerEntry({
          week: state.week,
          action: 'SELL',
          ticker: asset.ticker,
          label: asset.name,
          shares: qty,
          priceRmb: asset.sharePriceRmb,
          totalAmountRmb: netProceeds,
          realizedPnlRmb: realizedPnl,
        });
        set({
          cashRmb: state.cashRmb + netProceeds,
          market: {
            ...state.market,
            portfolio: nextPortfolio,
            realizedTradingProfitRmb: state.market.realizedTradingProfitRmb + realizedPnl,
          },
          latestToast: {
            id: Date.now(),
            text: `卖出 ${asset.ticker} ×${qty} 股回款 +¥${netProceeds.toLocaleString()}（本笔盈亏 ${realizedPnl >= 0 ? '+' : ''}¥${realizedPnl.toLocaleString()}）`,
            tone: realizedPnl >= 0 ? 'amber' : 'rose',
          },
        });
        return { ok: true, message: '卖出成功' };
      },

      buyAiEtfBasket: (etfId, budgetRmb) => {
        const state = get();
        const plan = planEtfBasketPurchase(state.market, etfId, budgetRmb);
        if (!plan.ok || !plan.etf) {
          pixelSfx.error();
          set({ latestToast: { id: Date.now(), text: plan.message, tone: 'rose' } });
          return { ok: false, message: plan.message };
        }
        if (state.cashRmb < plan.totalCostRmb) {
          pixelSfx.error();
          const msg = `现金不足：申购 ${plan.etf.name} 需 ¥${plan.totalCostRmb.toLocaleString()}`;
          set({ latestToast: { id: Date.now(), text: msg, tone: 'rose' } });
          return { ok: false, message: msg };
        }
        const nextPortfolio = { ...state.market.portfolio };
        for (const ord of plan.orders) {
          const prev = nextPortfolio[ord.companyId];
          const prevShares = prev?.shares ?? 0;
          const nextShares = prevShares + ord.shares;
          const totalCost = prevShares * (prev?.avgCostRmb ?? 0) + ord.grossRmb;
          nextPortfolio[ord.companyId] = {
            shares: nextShares,
            avgCostRmb: Number((totalCost / nextShares).toFixed(2)),
          };
        }
        pixelSfx.levelUp();
        appendTradeLedgerEntry({
          week: state.week,
          action: 'ETF',
          ticker: plan.etf.ticker,
          label: plan.etf.name,
          shares: plan.totalShares,
          priceRmb: Math.round(plan.totalCostRmb / Math.max(1, plan.totalShares)),
          totalAmountRmb: plan.totalCostRmb,
        });
        set({
          cashRmb: state.cashRmb - plan.totalCostRmb,
          market: {
            ...state.market,
            portfolio: nextPortfolio,
          },
          latestToast: {
            id: Date.now(),
            text: `🧺 一键申购「${plan.etf.name}」(${plan.etf.ticker}) 成功！配置 ${plan.orders.length} 家成分股共 ${plan.totalShares} 股，实付 ¥${plan.totalCostRmb.toLocaleString()}`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: plan.message };
      },

      shortCompanyShares: (companyId, shares) => {
        const state = get();
        const qty = Math.max(1, Math.floor(shares));
        const asset = state.market.companies[companyId];
        if (!asset) return { ok: false, message: '未找到标的' };
        const collateralNeeded = asset.sharePriceRmb * qty;
        const fee = Math.max(1, Math.round(collateralNeeded * MARKET_TX_FEE_RATE));
        const totalRequired = collateralNeeded + fee;
        if (state.cashRmb < totalRequired) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `保证金不足：融券做空 ${qty} 股 ${asset.ticker} 需全额冻结 ¥${totalRequired.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '保证金不足' };
        }
        const prev = state.market.shortPositions[companyId];
        const nextShares = (prev?.shares ?? 0) + qty;
        const nextCollateral = (prev?.collateralRmb ?? 0) + collateralNeeded;
        const nextEntry = Number((nextCollateral / nextShares).toFixed(2));
        pixelSfx.door();
        appendTradeLedgerEntry({
          week: state.week,
          action: 'SHORT',
          ticker: asset.ticker,
          label: `${asset.name} (做空)`,
          shares: qty,
          priceRmb: asset.sharePriceRmb,
          totalAmountRmb: totalRequired,
        });
        set({
          cashRmb: state.cashRmb - totalRequired,
          market: {
            ...state.market,
            shortPositions: {
              ...state.market.shortPositions,
              [companyId]: {
                shares: nextShares,
                entryPriceRmb: nextEntry,
                collateralRmb: nextCollateral,
              },
            },
          },
          latestToast: {
            id: Date.now(),
            text: `做空建仓 ${asset.ticker} ×${qty} 股（均价 ¥${asset.sharePriceRmb}，冻结保证金 ¥${collateralNeeded.toLocaleString()}）`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '做空建仓成功' };
      },

      coverShortShares: (companyId, shares) => {
        const state = get();
        const pos = state.market.shortPositions[companyId];
        const asset = state.market.companies[companyId];
        if (!asset || !pos || pos.shares <= 0) {
          return { ok: false, message: '无空单可平' };
        }
        const qty = Math.min(pos.shares, Math.max(1, Math.floor(shares)));
        const proportion = qty / pos.shares;
        const releasedCollateral = Math.round(pos.collateralRmb * proportion);
        const grossPnl = Math.round((pos.entryPriceRmb - asset.sharePriceRmb) * qty);
        const fee = Math.max(1, Math.round(asset.sharePriceRmb * qty * MARKET_TX_FEE_RATE));
        const netPnl = grossPnl - fee;
        const payout = Math.max(0, releasedCollateral + netPnl);

        const remainingShares = pos.shares - qty;
        const nextShorts = { ...state.market.shortPositions };
        if (remainingShares <= 0) {
          delete nextShorts[companyId];
        } else {
          nextShorts[companyId] = {
            ...pos,
            shares: remainingShares,
            collateralRmb: pos.collateralRmb - releasedCollateral,
          };
        }
        pixelSfx.coin();
        appendTradeLedgerEntry({
          week: state.week,
          action: 'COVER',
          ticker: asset.ticker,
          label: `${asset.name} (平空)`,
          shares: qty,
          priceRmb: asset.sharePriceRmb,
          totalAmountRmb: payout,
          realizedPnlRmb: netPnl,
        });
        set({
          cashRmb: state.cashRmb + payout,
          market: {
            ...state.market,
            shortPositions: nextShorts,
            realizedTradingProfitRmb: state.market.realizedTradingProfitRmb + netPnl,
          },
          latestToast: {
            id: Date.now(),
            text: `平空 ${asset.ticker} ×${qty} 股，释放资金 +¥${payout.toLocaleString()}（净盈亏 ${netPnl >= 0 ? '+' : ''}¥${netPnl.toLocaleString()}）`,
            tone: netPnl >= 0 ? 'emerald' : 'rose',
          },
        });
        return { ok: true, message: '平空成功' };
      },

      openGpuFuture: (gpuId, contracts) => {
        const state = get();
        const qty = Math.max(1, Math.floor(contracts));
        const quote = state.market.gpuQuotes.find((g) => g.gpuId === gpuId);
        if (!quote) return { ok: false, message: '未找到显卡合约' };
        const notional = quote.spotPriceRmb * qty;
        const margin = Math.round(notional * GPU_FUTURE_MARGIN_RATE);
        const fee = Math.max(20, Math.round(notional * MARKET_TX_FEE_RATE));
        const totalUpfront = margin + fee;
        if (state.cashRmb < totalUpfront) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `保证金不足：开仓 ${quote.name} ×${qty} 手需 25% 保证金 ¥${totalUpfront.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '保证金不足' };
        }
        const contract = {
          id: `fut-${gpuId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          gpuId,
          gpuName: quote.name,
          contracts: qty,
          strikePriceRmb: quote.spotPriceRmb,
          marginLockedRmb: margin,
          openedWeek: state.week,
          expiryWeek: Math.min(state.maxWeeks + 1, state.week + 4),
        };
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - totalUpfront,
          market: {
            ...state.market,
            gpuFutures: [...state.market.gpuFutures, contract],
          },
          latestToast: {
            id: Date.now(),
            text: `📜 算力期货开仓成功：锁价 ¥${quote.spotPriceRmb.toLocaleString()} 买多 ${quote.name} ×${qty} 手（保证金 ¥${margin.toLocaleString()}）`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '期货开仓成功' };
      },

      closeGpuFuture: (futureId) => {
        const state = get();
        const fut = state.market.gpuFutures.find((f) => f.id === futureId);
        if (!fut) return { ok: false, message: '未找到期货合约' };
        const quote = state.market.gpuQuotes.find((g) => g.gpuId === fut.gpuId);
        const spot = quote?.spotPriceRmb ?? fut.strikePriceRmb;
        const pnl = Math.round((spot - fut.strikePriceRmb) * fut.contracts);
        const payout = Math.max(0, fut.marginLockedRmb + pnl);
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + payout,
          market: {
            ...state.market,
            gpuFutures: state.market.gpuFutures.filter((f) => f.id !== futureId),
            realizedTradingProfitRmb: state.market.realizedTradingProfitRmb + pnl,
          },
          latestToast: {
            id: Date.now(),
            text: `算力期货平仓：返还 ¥${payout.toLocaleString()}（盈亏 ${pnl >= 0 ? '+' : ''}¥${pnl.toLocaleString()}）`,
            tone: pnl >= 0 ? 'emerald' : 'rose',
          },
        });
        return { ok: true, message: '平仓成功' };
      },

      exerciseGpuFuture: (futureId) => {
        const state = get();
        const fut = state.market.gpuFutures.find((f) => f.id === futureId);
        if (!fut) return { ok: false, message: '未找到期货合约' };
        const gpu = GPU_CLUSTERS.find((g) => g.id === fut.gpuId);
        if (!gpu) return { ok: false, message: '无效显卡' };
        if (state.stack.ownedGpuIds.includes(fut.gpuId)) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '机柜已拥有该型号显卡，建议点击「现金平仓」赚取价差！',
              tone: 'amber',
            },
          });
          return { ok: false, message: '已持有该显卡' };
        }
        const remainingBalance = Math.max(0, fut.strikePriceRmb - fut.marginLockedRmb);
        if (state.cashRmb < remainingBalance) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `行权尾款不足：按锁定价 ¥${fut.strikePriceRmb.toLocaleString()} 提货还需补齐 ¥${remainingBalance.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '尾款不足' };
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
          cloudApiPricePer1MTokensRmb: getEffectiveCloudApiPrice(state.stack, state.week, state.market),
          weeklyMillionTokens: 50,
        });
        const milestonePatch = resolveMilestone(state, 'quest-buy-gpu');
        const cashBase = milestonePatch.cashRmb ?? state.cashRmb;
        pixelSfx.levelUp();
        set({
          ...milestonePatch,
          cashRmb: cashBase - remainingBalance,
          stack: {
            ...state.stack,
            ownedGpuIds: [...state.stack.ownedGpuIds, fut.gpuId],
            activeGpuId: fut.gpuId,
            deployMode: 'local_gpu',
            quantization: nextQuant,
            isOom: vramCheck.isOom,
            estimatedTps: vramCheck.estimatedTps,
          },
          market: {
            ...state.market,
            gpuFutures: state.market.gpuFutures.filter((f) => f.id !== futureId),
          },
          latestToast: {
            id: Date.now(),
            text: `🎉 期货实物交割成功！无视现货涨价，按锁定价 ¥${fut.strikePriceRmb.toLocaleString()} 提走 ${gpu.name}！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '实物交割成功' };
      },

      pitchFundingRound: (roundId) => {
        const state = get();
        const spec = FUNDING_ROUNDS.find((r) => r.id === roundId);
        if (!spec) return { ok: false, message: '未找到该轮次' };
        if (state.market.capital.completedRounds.includes(roundId)) {
          return { ok: false, message: '该轮次已完成融资' };
        }
        const preview = previewWeeklyEconomics(state);
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const val = computePlayerValuation({
          weeklyRevenueRmb: preview.revenueRmb,
          cashRmb: state.cashRmb,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedTasksCount: state.completedAppTaskIds.length,
          completedLabsCount,
          reputation: state.reputation,
          market: state.market,
        });
        const milestones = state.completedAppTaskIds.length + completedLabsCount;
        if (val.totalValuationRmb < spec.minValuationRmb || milestones < spec.minTasksOrLabs) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `尚未达标：需估值 ≥¥${spec.minValuationRmb.toLocaleString()} 且任务+实验 ≥${spec.minTasksOrLabs}（当前估值 ¥${val.totalValuationRmb.toLocaleString()}，进度 ${milestones}）`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '未达到融资门槛' };
        }
        const negotiatedDilutionCut = state.market.negotiation?.vcDilutionDiscountPct ?? 0;
        const effectiveDilutionPct = Math.max(4, spec.dilutionPct - negotiatedDilutionCut);
        const nextEquity = Math.max(
          20,
          Number(((state.market.capital.founderEquityPct * (100 - effectiveDilutionPct)) / 100).toFixed(1))
        );
        const repBonus = roundId === 'ipo' ? 15 : roundId === 'series_a' ? 10 : roundId === 'pre_a' ? 8 : 5;
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + spec.raiseCashRmb,
          reputation: Math.min(100, state.reputation + repBonus),
          market: {
            ...state.market,
            capital: {
              ...state.market.capital,
              founderEquityPct: nextEquity,
              completedRounds: [...state.market.capital.completedRounds, roundId],
              totalRaisedRmb: state.market.capital.totalRaisedRmb + spec.raiseCashRmb,
              ipoCompleted: state.market.capital.ipoCompleted || roundId === 'ipo',
            },
            negotiation: {
              ...state.market.negotiation,
              vcDilutionDiscountPct: 0,
              vcLeverageScore: 25,
            },
          },
          latestToast: {
            id: Date.now(),
            text: `🦄 恭喜完成「${spec.title}」！到账 +¥${spec.raiseCashRmb.toLocaleString()}（实际稀释 ${effectiveDilutionPct}%${
              negotiatedDilutionCut > 0 ? `，谈判省回 ${negotiatedDilutionCut}% 股权！` : ''
            }，持股 ${nextEquity}%）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '融资交割成功' };
      },

      borrowGpuLoan: (amountRmb) => {
        const state = get();
        const amt = Math.max(5000, Math.round(amountRmb));
        const preview = previewWeeklyEconomics(state);
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const val = computePlayerValuation({
          weeklyRevenueRmb: preview.revenueRmb,
          cashRmb: state.cashRmb,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedTasksCount: state.completedAppTaskIds.length,
          completedLabsCount,
          reputation: state.reputation,
          market: state.market,
        });
        const remainingLimit = Math.max(0, val.maxGpuLoanLimitRmb - state.market.capital.gpuLoanPrincipalRmb);
        if (amt > remainingLimit) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `授信额度不足：当前最高还可借 ¥${remainingLimit.toLocaleString()}（买显卡或通关 Lab 可提额）`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '超过授信额度' };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb + amt,
          market: {
            ...state.market,
            capital: {
              ...state.market.capital,
              gpuLoanPrincipalRmb: state.market.capital.gpuLoanPrincipalRmb + amt,
            },
          },
          latestToast: {
            id: Date.now(),
            text: `🏦 算力抵押贷放款 +¥${amt.toLocaleString()}（当前周息 ${(state.market.capital.weeklyLoanInterestRate * 100).toFixed(1)}%）`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '借款成功' };
      },

      repayGpuLoan: (amountRmb) => {
        const state = get();
        const principal = state.market.capital.gpuLoanPrincipalRmb;
        if (principal <= 0) return { ok: false, message: '当前无负债' };
        const repay = Math.min(principal, Math.min(state.cashRmb, Math.max(1000, Math.round(amountRmb))));
        if (repay <= 0) {
          pixelSfx.error();
          return { ok: false, message: '现金不足以还款' };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - repay,
          market: {
            ...state.market,
            capital: {
              ...state.market.capital,
              gpuLoanPrincipalRmb: principal - repay,
            },
          },
          latestToast: {
            id: Date.now(),
            text: `已归还算力贷 ¥${repay.toLocaleString()}（剩余负债 ¥${(principal - repay).toLocaleString()}）`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '还款成功' };
      },

      migrateDatacenterRegion: (region) => {
        const state = get();
        if (state.market.datacenterRegion === region) {
          return { ok: false, message: '机房已在该大区' };
        }
        if (state.cashRmb < REGION_MIGRATION_FEE_RMB) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: `迁机房资金不足：跨区迁移需一次性工程费 ¥${REGION_MIGRATION_FEE_RMB.toLocaleString()}`,
              tone: 'rose',
            },
          });
          return { ok: false, message: '现金不足' };
        }
        pixelSfx.door();
        set({
          cashRmb: state.cashRmb - REGION_MIGRATION_FEE_RMB,
          market: {
            ...state.market,
            datacenterRegion: region,
          },
          latestToast: {
            id: Date.now(),
            text: `🌍 机柜已迁至「${REGIONAL_PROFILES[region].name}」！最新电费与主权合规规则即刻生效`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '迁移成功' };
      },

      launchOwnModel: ({ modelName, strategy, pricePer1MTokensRmb }) => {
        const state = get();
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const unlock = getMidLateUnlockStatus({
          week: state.week,
          ownedGpuIds: state.stack.ownedGpuIds,
          isOom: state.stack.isOom,
          completedTasksCount: state.completedAppTaskIds.length,
          completedLabsCount,
          completedRoundsCount: state.market.capital.completedRounds.length,
          ownModelLaunched: state.market.ownModel.launched,
        });
        if (!unlock.ownModelUnlocked) {
          pixelSfx.error();
          set({
            latestToast: {
              id: Date.now(),
              text: '尚未达到中后期发布门槛：需自有未OOM显卡 + ≥2原理实验台(或6大厂任务) + 第5周(或完成首轮融资)！',
              tone: 'rose',
            },
          });
          return { ok: false, message: '尚未达到中后期门槛' };
        }

        const cleanName = modelName.trim() || 'Pixel-R1-Pro';
        const clampedPrice = Number(Math.max(2, Math.min(35, pricePer1MTokensRmb)).toFixed(1));
        const draftOwn = {
          ...state.market.ownModel,
          launched: true,
          modelName: cleanName,
          strategy,
          pricePer1MTokensRmb: clampedPrice,
          launchedWeek: state.week,
        };
        const perf = evaluateOwnModelPerformance({
          ownModel: draftOwn,
          market: state.market,
          miniModelLoss: state.stack.miniModelLoss,
          bpeCharsPerToken: state.stack.bpeCharsPerToken,
          cleanlinessScore: state.stack.cleanlinessScore,
          poisonLeakCount: state.stack.poisonLeakCount,
          alignmentScore: state.stack.alignmentScore,
          thinkingBudgetTokens: state.stack.thinkingBudgetTokens,
          activeModelSpecId: state.stack.activeModelSpecId,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedLabsCount,
          ownedOpenModelsCount: state.ownedOpenModels.length,
          reputation: Math.min(100, state.reputation + 10),
          isOom: state.stack.isOom,
        });

        pixelSfx.levelUp();
        const triggerFinaleScene = !state.seenCutsceneIds.includes('giant_15th_launched');
        set({
          reputation: Math.min(100, state.reputation + 10),
          activeCutsceneId: triggerFinaleScene ? 'giant_15th_launched' : state.activeCutsceneId,
          market: {
            ...state.market,
            ownModel: {
              ...draftOwn,
              arenaElo: perf.arenaElo,
              arenaRank: perf.arenaRank,
              marketSharePct: perf.marketSharePct,
              githubStars: perf.githubStars,
              weeklyPublicTokensM: perf.weeklyPublicTokensM,
              weeklyPublicRevenueRmb: perf.weeklyPublicRevenueRmb,
              weeklyServeCostRmb: perf.weeklyServeCostRmb,
              capacityOverloaded: perf.capacityOverloaded,
            },
            chronicle: [
              {
                week: state.week,
                epochTitle: '第 15 大厂商入局',
                headline: `🏆 震撼全球：「${state.companyName}」正式发布 ${cleanName}（${
                  strategy === 'open_weight' ? '开源权重' : '闭源 API'
                }），空降 Chatbot Arena #${perf.arenaRank}（Elo ${perf.arenaElo}）！`,
                supplyChainTrace: `对外定价 ¥${clampedPrice}/1M → 抢占全球 ${perf.marketSharePct}% 份额 → 预计周 API 创收 ¥${perf.weeklyPublicRevenueRmb.toLocaleString()}`,
                computeDeltaPct: 0,
                tokenDeltaPct: 0,
                topGainerTicker: 'YOU',
                topGainerPct: 100,
                topLoserTicker: 'OAI',
                topLoserPct: -3,
              },
              ...state.market.chronicle,
            ].slice(0, 14),
          },
          latestToast: {
            id: Date.now(),
            text: `🏆 恭喜跻身全球第 15 家 AI 巨头！「${cleanName}」空降 Arena #${perf.arenaRank} (Elo ${perf.arenaElo})！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '发布成功' };
      },

      updateOwnModelConfig: (patch) => {
        const state = get();
        const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
        const nextOwn = {
          ...state.market.ownModel,
          modelName: patch.modelName !== undefined ? patch.modelName.trim() || state.market.ownModel.modelName : state.market.ownModel.modelName,
          strategy: patch.strategy ?? state.market.ownModel.strategy,
          pricePer1MTokensRmb:
            patch.pricePer1MTokensRmb !== undefined
              ? Number(Math.max(2, Math.min(35, patch.pricePer1MTokensRmb)).toFixed(1))
              : state.market.ownModel.pricePer1MTokensRmb,
        };
        const perf = evaluateOwnModelPerformance({
          ownModel: nextOwn,
          market: state.market,
          miniModelLoss: state.stack.miniModelLoss,
          bpeCharsPerToken: state.stack.bpeCharsPerToken,
          cleanlinessScore: state.stack.cleanlinessScore,
          poisonLeakCount: state.stack.poisonLeakCount,
          alignmentScore: state.stack.alignmentScore,
          thinkingBudgetTokens: state.stack.thinkingBudgetTokens,
          activeModelSpecId: state.stack.activeModelSpecId,
          ownedGpuIds: state.stack.ownedGpuIds,
          completedLabsCount,
          ownedOpenModelsCount: state.ownedOpenModels.length,
          reputation: state.reputation,
          isOom: state.stack.isOom,
        });
        pixelSfx.door();
        set({
          market: {
            ...state.market,
            ownModel: {
              ...nextOwn,
              arenaElo: perf.arenaElo,
              arenaRank: perf.arenaRank,
              marketSharePct: perf.marketSharePct,
              githubStars: perf.githubStars,
              weeklyPublicTokensM: perf.weeklyPublicTokensM,
              weeklyPublicRevenueRmb: perf.weeklyPublicRevenueRmb,
              weeklyServeCostRmb: perf.weeklyServeCostRmb,
              capacityOverloaded: perf.capacityOverloaded,
            },
          },
        });
      },

      recordNegotiationOutcome: ({
        target,
        scoreDelta,
        vcDilutionDiscountPct,
        jensenExtraDiscountPct,
        summary,
      }) => {
        const state = get();
        const prev = state.market.negotiation;
        if (target === 'vc_investor') {
          const nextScore = Math.max(0, Math.min(100, prev.vcLeverageScore + scoreDelta));
          const bestDiscount = Math.max(prev.vcDilutionDiscountPct, vcDilutionDiscountPct);
          if (bestDiscount > prev.vcDilutionDiscountPct) pixelSfx.coin();
          set({
            market: {
              ...state.market,
              negotiation: {
                ...prev,
                vcLeverageScore: nextScore,
                vcDilutionDiscountPct: bestDiscount,
                lastSummary: summary,
              },
            },
          });
        } else {
          const nextScore = Math.max(0, Math.min(100, prev.jensenLeverageScore + scoreDelta));
          const bestExtra = Math.max(prev.jensenExtraDiscountPct, jensenExtraDiscountPct);
          if (bestExtra > prev.jensenExtraDiscountPct) pixelSfx.coin();
          set({
            market: {
              ...state.market,
              negotiation: {
                ...prev,
                jensenLeverageScore: nextScore,
                jensenExtraDiscountPct: bestExtra,
                lastSummary: summary,
              },
            },
          });
        }
      },

      // ======================== Principle Layer CS336 Lab Write-backs ========================
  };
}
