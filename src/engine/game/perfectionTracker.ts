import { ACHIEVEMENT_CATALOG } from './achievements';
import { AI_LITERACY_QUIZ } from './aiLiteracyQuiz';
import { ARENA_BATTLE_CASES } from './arenaBattle';
import { STUDIO_DECOR_CATALOG } from './bondsAndDecor';
import { ALL_COMPANIES } from './worldData';
import type { GameState } from './types';

export interface PerfectionCategoryRow {
  id: string;
  label: string;
  current: number;
  target: number;
  weightPct: number;
  pct: number;
}

export interface PerfectionReport {
  totalPct: number;
  tierTitle: string;
  tierColor: string;
  rows: PerfectionCategoryRow[];
}

export function computePerfectionReport(gs: GameState): PerfectionReport {
  const appsDone = ALL_COMPANIES.filter((c) =>
    gs.completedAppTaskIds.includes(c.appTask.id)
  ).length;
  const labsDone = Object.values(gs.completedLabs).filter(Boolean).length;
  const totalHearts = ALL_COMPANIES.reduce((s, c) => s + Math.min(5, gs.friendship[c.id] ?? 0), 0);
  const mementosDone = gs.unlockedMementos.length;
  const quizDone = Math.min(AI_LITERACY_QUIZ.length, (gs.answeredQuizIds ?? []).length);
  const arenaDone = Math.min(ARENA_BATTLE_CASES.length, (gs.solvedArenaIds ?? []).length);
  const lifePoints = (gs.ownedDecorIds ?? []).length + ((gs.botEvolutionTier ?? 1) - 1);
  const lifeTarget = STUDIO_DECOR_CATALOG.length + 2; // 6 decors + 2 bot evolutions
  const achDone = Math.min(ACHIEVEMENT_CATALOG.length, (gs.unlockedAchievementIds ?? []).length);

  const defs: Array<{ id: string; label: string; current: number; target: number; weightPct: number }> = [
    { id: 'apps', label: '14 大厂实战委托', current: appsDone, target: ALL_COMPANIES.length, weightPct: 15 },
    { id: 'labs', label: 'CS336 六大真算实验台', current: labsDone, target: 6, weightPct: 20 },
    { id: 'hearts', label: '14 掌门人满心羁绊', current: totalHearts, target: ALL_COMPANIES.length * 5, weightPct: 15 },
    { id: 'mementos', label: '14 件记忆信物典藏', current: mementosDone, target: 14, weightPct: 10 },
    { id: 'quiz', label: '20 题 AI 防坑反诈', current: quizDone, target: AI_LITERACY_QUIZ.length, weightPct: 15 },
    { id: 'arena', label: `${ARENA_BATTLE_CASES.length} 场盲测擂台裁判`, current: arenaDone, target: ARENA_BATTLE_CASES.length, weightPct: 10 },
    { id: 'life', label: '温馨装潢 & Bot 进化', current: lifePoints, target: lifeTarget, weightPct: 10 },
    { id: 'ach', label: `${ACHIEVEMENT_CATALOG.length} 项成就奖杯墙`, current: achDone, target: ACHIEVEMENT_CATALOG.length, weightPct: 5 },
  ];

  const rows: PerfectionCategoryRow[] = defs.map((d) => ({
    ...d,
    pct: Math.min(100, Math.round((d.current / Math.max(1, d.target)) * 100)),
  }));

  const weighted = rows.reduce((sum, r) => sum + (r.current / Math.max(1, r.target)) * r.weightPct, 0);
  const totalPct = Math.min(100, Math.round(weighted));

  let tierTitle = '🌱 智算小镇初行者';
  let tierColor = '#94a3b8';
  if (totalPct >= 100) {
    tierTitle = '👑 100% 算力纪元完美造物主（真·星露谷山顶传奇！）';
    tierColor = '#fbbf24';
  } else if (totalPct >= 75) {
    tierTitle = '✨ 准奇点全栈宗师（距 100% 完美仅一步之遥！）';
    tierColor = '#34d399';
  } else if (totalPct >= 50) {
    tierTitle = '🚀 东西方智算架构师（征程过半！）';
    tierColor = '#38bdf8';
  } else if (totalPct >= 25) {
    tierTitle = '⚡ AI 漫游进阶先锋';
    tierColor = '#c084fc';
  }

  return { totalPct, tierTitle, tierColor, rows };
}
