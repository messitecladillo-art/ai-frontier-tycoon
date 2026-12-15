import { ACHIEVEMENT_CATALOG } from './achievements';
import { computeAiLiteracyRank } from './aiLiteracyQuiz';
import { previewWeeklyEconomics } from './economyEngine';
import { computePlayerValuation } from './virtualMarket';
import { ALL_COMPANIES } from './worldData';
import type { GameState } from './types';

export interface JourneyPosterData {
  issueTag: string;
  companyName: string;
  routeLabel: string;
  week: number;
  headline: string;
  subHeadline: string;
  cashRmb: number;
  valuationRmb: number;
  literacyBadge: string;
  literacyTitle: string;
  literacyScore: number;
  completedAppsCount: number;
  completedLabsCount: number;
  mementosCount: number;
  achievementsCount: number;
  achievementsTotal: number;
  botName: string;
  botTier: 1 | 2 | 3;
  ownModelLine: string;
  bestFriends: string[];
}

export function buildJourneyPosterData(gs: GameState): JourneyPosterData {
  const rank = computeAiLiteracyRank(gs);
  const preview = previewWeeklyEconomics(gs);
  const completedLabsCount = Object.values(gs.completedLabs).filter(Boolean).length;
  const val = computePlayerValuation({
    weeklyRevenueRmb: preview.revenueRmb,
    cashRmb: gs.cashRmb,
    ownedGpuIds: gs.stack.ownedGpuIds,
    completedTasksCount: gs.completedAppTaskIds.length,
    completedLabsCount,
    reputation: gs.reputation,
    market: gs.market,
  });

  const bestFriends = ALL_COMPANIES.filter((c) => (gs.friendship[c.id] ?? 0) >= 3)
    .sort((a, b) => (gs.friendship[b.id] ?? 0) - (gs.friendship[a.id] ?? 0))
    .slice(0, 5)
    .map((c) => `${c.npcName}(${'♥'.repeat(gs.friendship[c.id] ?? 0)})`);

  const ownModelLine = gs.market.ownModel.launched
    ? `第 15 巨头「${gs.market.ownModel.modelName}」· Arena #${gs.market.ownModel.arenaRank} (Elo ${gs.market.ownModel.arenaElo})`
    : `算力栈：${gs.stack.ownedGpuIds.length} 张自研 GPU · 幻觉率 ${preview.effectiveHallucinationPct}%`;

  const headline = gs.market.ownModel.launched
    ? `从零到世界第 15 巨头！「${gs.companyName}」改写全球智算版图`
    : gs.market.capital.ipoCompleted
    ? `敲钟上市！「${gs.companyName}」估值突破 ¥${(val.totalValuationRmb / 10000).toFixed(1)} 万`
    : `算力纪元封面人物：「${gs.companyName}」穿越 AI 浪潮实录`;

  const subHeadline =
    gs.route === 'grad'
      ? `应届大学毕业生逆袭记 · 第 ${gs.week} 周 · 与「${gs.botCustomName || '小像素 Bot'}」并肩同行`
      : `AI 创业掌舵人风云录 · 第 ${gs.week} 周 · 与「${gs.botCustomName || '小像素 Bot'}」共铸帝国`;

  return {
    issueTag: `THE COMPUTE CHRONICLE · ISSUE #00${gs.week} · SPECIAL EDITION`,
    companyName: gs.companyName,
    routeLabel: gs.route === 'grad' ? '应届生追梦路线' : 'AI 创业掌舵路线',
    week: gs.week,
    headline,
    subHeadline,
    cashRmb: gs.cashRmb,
    valuationRmb: val.totalValuationRmb,
    literacyBadge: rank.badge,
    literacyTitle: rank.title,
    literacyScore: rank.score,
    completedAppsCount: gs.completedAppTaskIds.length,
    completedLabsCount,
    mementosCount: gs.unlockedMementos.length,
    achievementsCount: (gs.unlockedAchievementIds ?? []).length,
    achievementsTotal: ACHIEVEMENT_CATALOG.length,
    botName: gs.botCustomName || '小像素 Bot',
    botTier: gs.botEvolutionTier ?? 1,
    ownModelLine,
    bestFriends: bestFriends.length > 0 ? bestFriends : ['仍在广结良缘中 · 去咖啡馆喝杯手冲吧'],
  };
}

export function renderJourneyPosterToCanvas(canvas: HTMLCanvasElement, data: JourneyPosterData): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  // Vintage dark-gold magazine cover paper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1022');
  bg.addColorStop(0.55, '#111831');
  bg.addColorStop(1, '#090d1b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer double gold editorial border
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // Masthead banner
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(34, 34, W - 68, 54);
  ctx.fillStyle = '#090d1a';
  ctx.font = 'bold 28px "FusionPixelZH", "Noto Sans SC", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('《 智 算 时 代 周 刊 》 · AI FRONTIER WEEKLY', W / 2, 58);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(data.issueTag, W / 2, 102);

  // Main Cover Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "FusionPixelZH", "Noto Sans SC", monospace';
  ctx.fillText(data.headline.slice(0, 32), W / 2, 144);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 13px "FusionPixelZH", "Noto Sans SC", monospace';
  ctx.fillText(data.subHeadline, W / 2, 174);

  // 4 Key Stat Cards
  const cards = [
    { label: '公司投后估值', value: `¥${(data.valuationRmb / 10000).toFixed(1)} 万`, color: '#fbbf24' },
    { label: '账面现金储备', value: `¥${Math.round(data.cashRmb).toLocaleString()}`, color: '#34d399' },
    { label: 'AI 认知段位', value: `${data.literacyBadge} (${data.literacyScore}/100)`, color: '#38bdf8' },
    { label: '成就与信物', value: `${data.achievementsCount}/${data.achievementsTotal} · ${data.mementosCount}/14信物`, color: '#f472b6' },
  ];
  const cardW = 206;
  const startX = 44;
  cards.forEach((c, i) => {
    const cx = startX + i * (cardW + 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(cx, 200, cardW, 74);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, 200, cardW, 74);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px "FusionPixelZH", "Noto Sans SC", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, cx + cardW / 2, 222);
    ctx.fillStyle = c.color;
    ctx.font = 'bold 16px "FusionPixelZH", "Noto Sans SC", monospace';
    ctx.fillText(c.value, cx + cardW / 2, 250);
  });

  // Lower Feature Box: Tech Stack, CS336 Badges, Companion & Founder Bonds
  ctx.fillStyle = 'rgba(9, 14, 30, 0.92)';
  ctx.fillRect(44, 294, W - 88, 178);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 294, W - 88, 178);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 15px "FusionPixelZH", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`★ 旗舰成果：${data.ownModelLine}`, 64, 326);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 13px "FusionPixelZH", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `◆ 14 大厂实战：${data.completedAppsCount}/14 关  |  Stanford CS336 实验台通关：${data.completedLabsCount}/6 座`,
    64,
    360
  );

  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(
    `◆ 伴侣进化：「${data.botName}」LV.${data.botTier}  |  认知头衔：${data.literacyTitle}`,
    64,
    394
  );

  ctx.fillStyle = '#fda4af';
  ctx.fillText(`♥ 智算挚友圈：${data.bestFriends.join('  ·  ')}`, 64, 428);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'italic 12px "FusionPixelZH", "Noto Sans SC", monospace';
  ctx.fillText(
    '“真正的 AI 时代不属于高墙之内，而属于每一个好奇、敢试、亲手点亮算力的普通人。”',
    64,
    458
  );

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(
    `算力纪元：AI 全球智算漫游记 (v10.0) · ${data.routeLabel} · PERSONAL EDITION`,
    W / 2,
    H - 36
  );
}
