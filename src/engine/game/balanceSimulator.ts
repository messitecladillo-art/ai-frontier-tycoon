/**
 * Headless Monte Carlo Economy & Progression Balance Simulator.
 * Runs complete multi-week playthroughs across 4 player archetypes without a browser
 * to verify zero softlocks, balanced route curves, and sane inflation envelopes.
 */

import { advanceWeekPure, createInitialGameState } from './economyEngine';
import { createSeededRng } from './seededRng';
import { GPU_CLUSTERS } from '@/engine/ai/vramScaling';
import { ALL_COMPANIES, calculateJensenGpuQuote } from './worldData';
import { CONTRACT_CATALOG } from './scenarios';
import type { CareerRoute, GameState } from './types';

export type PlayerArchetype =
  | 'casual_literacy'
  | 'steady_founder'
  | 'wallstreet_trader'
  | 'idle_stress';

export interface SimRunSummary {
  archetype: PlayerArchetype;
  route: CareerRoute;
  seed: number;
  outcome: GameState['gameOutcome'];
  finalWeek: number;
  finalCashRmb: number;
  finalCredits: number;
  gpusOwned: number;
  tasksCompleted: number;
  firstGpuWeek: number | null;
  peakCashRmb: number;
  minCashRmb: number;
}

export interface ArchetypeAggregate {
  archetype: PlayerArchetype;
  route: CareerRoute;
  runs: number;
  victoryRatePct: number;
  bankruptRatePct: number;
  medianFinalCashRmb: number;
  p10FinalCashRmb: number;
  p90FinalCashRmb: number;
  medianFirstGpuWeek: number | null;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

/**
 * Executes a single headless playthrough for up to `maxSimWeeks`.
 */
export function simulateSingleRun(
  route: CareerRoute,
  archetype: PlayerArchetype,
  seed: number,
  maxSimWeeks = 12
): SimRunSummary {
  const rng = createSeededRng(`${route}:${archetype}:${seed}`);
  let gs = createInitialGameState(route, true);
  let firstGpuWeek: number | null = null;
  let peakCash = gs.cashRmb;
  let minCash = gs.cashRmb;

  for (let step = 0; step < maxSimWeeks; step++) {
    if (gs.gameOutcome !== 'playing') break;

    if (archetype !== 'idle_stress') {
      // Complete 1-2 company application tasks per week depending on archetype
      const tasksPerWeek = archetype === 'casual_literacy' ? 1 : 2;
      let doneThisWeek = 0;
      for (const comp of ALL_COMPANIES) {
        if (doneThisWeek >= tasksPerWeek) break;
        if (gs.completedAppTaskIds.includes(comp.appTask.id)) continue;
        gs = {
          ...gs,
          cashRmb: gs.cashRmb + comp.appTask.rewardCashRmb,
          computeCredits: gs.computeCredits + comp.appTask.rewardCredits,
          reputation: Math.min(100, gs.reputation + comp.appTask.rewardReputation),
          completedAppTaskIds: [...gs.completedAppTaskIds, comp.appTask.id],
        };
        doneThisWeek += 1;
      }

      // Accept eligible contracts once week, GPU private deploy, and labs unlock them
      for (const contract of CONTRACT_CATALOG) {
        if (gs.activeContractIds.includes(contract.id)) continue;
        if (gs.activeContractIds.length >= (archetype === 'casual_literacy' ? 2 : 3)) break;
        const canPrivate = gs.stack.deployMode === 'local_gpu' && !gs.stack.isOom;
        const canClean = gs.completedLabs.lab2 || gs.stack.poisonLeakCount === 0;
        const canAgent = gs.completedLabs.lab5;
        if (
          gs.week >= contract.minWeek &&
          (contract.routeFilter === 'both' || contract.routeFilter === route) &&
          (!contract.requiresPrivateDeploy || canPrivate) &&
          (!contract.requiresCleanData || canClean) &&
          (!contract.requiresAgentPassed || canAgent) &&
          (!contract.requiresAppTaskId || gs.completedAppTaskIds.includes(contract.requiresAppTaskId))
        ) {
          gs = { ...gs, activeContractIds: [...gs.activeContractIds, contract.id] };
        }
      }

      // Buy first affordable GPU at Jensen's shop when cash + credits cover it
      if (gs.stack.ownedGpuIds.length < (archetype === 'casual_literacy' ? 1 : 2)) {
        const gpu = GPU_CLUSTERS.find((g) => !gs.stack.ownedGpuIds.includes(g.id));
        if (gpu) {
          const quote = calculateJensenGpuQuote(
            gpu.purchaseCostRmb,
            gs.computeCredits,
            gs.gpuDiscountUnlocked,
            gs.market.gpuSpotMultiplier
          );
          if (gs.cashRmb - quote.finalCashRmb >= 4500) {
            gs = {
              ...gs,
              cashRmb: gs.cashRmb - quote.finalCashRmb,
              computeCredits: Math.max(0, gs.computeCredits - quote.usableCredits),
              stack: {
                ...gs.stack,
                ownedGpuIds: [...gs.stack.ownedGpuIds, gpu.id],
                deployMode: 'local_gpu',
                quantization: 'INT4',
              },
            };
            if (firstGpuWeek === null) firstGpuWeek = gs.week;
          }
        }
      }

      // Steady founders & traders also complete labs over time
      if (archetype !== 'casual_literacy' && gs.week >= 2 && !gs.completedLabs.lab2) {
        gs = {
          ...gs,
          cashRmb: gs.cashRmb + 8000,
          computeCredits: gs.computeCredits + 300,
          completedLabs: { ...gs.completedLabs, lab2: true },
          stack: {
            ...gs.stack,
            poisonLeakCount: 0,
            cleanlinessScore: 95,
            dataHallucinationBase: 0.05,
            ragEnabled: true,
          },
        };
      }
      if (archetype !== 'casual_literacy' && gs.week >= 4 && !gs.completedLabs.lab3) {
        gs = {
          ...gs,
          cashRmb: gs.cashRmb + 12000,
          computeCredits: gs.computeCredits + 450,
          gpuDiscountUnlocked: true,
          completedLabs: { ...gs.completedLabs, lab3: true },
        };
      }
      if (archetype === 'wallstreet_trader' && gs.week >= 7 && !gs.completedLabs.lab5) {
        gs = {
          ...gs,
          cashRmb: gs.cashRmb + 25000,
          completedLabs: { ...gs.completedLabs, lab5: true },
        };
      }

      // Wall-street archetype actively buys/sells top momentum AI stocks
      if (archetype === 'wallstreet_trader' && gs.cashRmb > 25000) {
        const candidates = Object.values(gs.market.companies);
        const pick = candidates[Math.floor(rng() * candidates.length)];
        if (pick && pick.sharePriceRmb > 0) {
          const spend = Math.floor(gs.cashRmb * 0.25);
          const shares = Math.floor(spend / pick.sharePriceRmb);
          if (shares > 0) {
            const existing = gs.market.portfolio[pick.companyId];
            const totalShares = (existing?.shares ?? 0) + shares;
            const avgCost = Math.round(
              ((existing?.shares ?? 0) * (existing?.avgCostRmb ?? pick.sharePriceRmb) +
                shares * pick.sharePriceRmb) /
                totalShares
            );
            gs = {
              ...gs,
              cashRmb: gs.cashRmb - shares * pick.sharePriceRmb,
              market: {
                ...gs.market,
                portfolio: {
                  ...gs.market.portfolio,
                  [pick.companyId]: {
                    companyId: pick.companyId,
                    shares: totalShares,
                    avgCostRmb: avgCost,
                  },
                },
              },
            };
          }
        }
      }
    }

    gs = advanceWeekPure(gs);
    peakCash = Math.max(peakCash, gs.cashRmb);
    minCash = Math.min(minCash, gs.cashRmb);
  }

  return {
    archetype,
    route,
    seed,
    outcome: gs.gameOutcome,
    finalWeek: gs.week,
    finalCashRmb: gs.cashRmb,
    finalCredits: gs.computeCredits,
    gpusOwned: gs.stack.ownedGpuIds.length,
    tasksCompleted: gs.completedAppTaskIds.length,
    firstGpuWeek,
    peakCashRmb: peakCash,
    minCashRmb: minCash,
  };
}

export function runMonteCarloBalanceAudit(
  route: CareerRoute,
  archetype: PlayerArchetype,
  runs = 25,
  maxSimWeeks = 12
): ArchetypeAggregate {
  const summaries: SimRunSummary[] = [];
  for (let i = 1; i <= runs; i++) {
    summaries.push(simulateSingleRun(route, archetype, i * 101 + 7, maxSimWeeks));
  }
  const cashes = summaries.map((s) => s.finalCashRmb).sort((a, b) => a - b);
  const gpuWeeks = summaries
    .map((s) => s.firstGpuWeek)
    .filter((w): w is number => w !== null)
    .sort((a, b) => a - b);

  const victories = summaries.filter((s) => s.outcome === 'victory').length;
  const bankrupts = summaries.filter((s) => s.outcome === 'bankrupt').length;

  return {
    archetype,
    route,
    runs,
    victoryRatePct: Math.round((victories / runs) * 100),
    bankruptRatePct: Math.round((bankrupts / runs) * 100),
    medianFinalCashRmb: percentile(cashes, 0.5),
    p10FinalCashRmb: percentile(cashes, 0.1),
    p90FinalCashRmb: percentile(cashes, 0.9),
    medianFirstGpuWeek: gpuWeeks.length > 0 ? percentile(gpuWeeks, 0.5) : null,
  };
}
