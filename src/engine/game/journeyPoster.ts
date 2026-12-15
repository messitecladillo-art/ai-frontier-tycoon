import { ACHIEVEMENT_CATALOG } from './achievements';
import { computeAiLiteracyRank } from './aiLiteracyQuiz';
import { previewWeeklyEconomics } from './economyEngine';
import { computePerfectionReport } from './perfectionTracker';
import { CODEX_ENTRIES } from './scenarios';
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
  codexCount: number;
  codexTotal: number;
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
    codexCount: gs.unlockedCodexIds.length,
    codexTotal: CODEX_ENTRIES.length,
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
    `◆ 14 大厂实战：${data.completedAppsCount}/14 关  |  CS336 实验台：${data.completedLabsCount}/6 座  |  AI 百科：${data.codexCount}/${data.codexTotal}`,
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
    `算力纪元：AI 全球智算漫游记 (v30.0) · ${data.routeLabel} · PERSONAL EDITION`,
    W / 2,
    H - 36
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a self-contained, zero-dependency retro-pixel HTML chronicle page
 * that players can double-click offline or share with friends/teachers.
 */
export function buildStandaloneHtmlChronicle(gs: GameState): string {
  const data = buildJourneyPosterData(gs);
  const perfection = computePerfectionReport(gs);
  const rowsHtml = perfection.rows
    .map(
      (r) => `
      <div class="pill">
        <div class="pill-head"><span>${escapeHtml(r.label)}</span><strong>${r.current}/${r.target} (${r.pct}%)</strong></div>
        <div class="bar"><div class="fill" style="width:${r.pct}%"></div></div>
      </div>`
    )
    .join('');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>《算力纪元》纪念册 · ${escapeHtml(data.companyName)}</title>
<style>
  body{margin:0;background:#090d1a;color:#e2e8f0;font-family:"Microsoft YaHei","Noto Sans SC",monospace;padding:24px;}
  .wrap{max-width:860px;margin:0 auto;border:3px solid #f59e0b;background:#111831;padding:28px;box-shadow:0 18px 50px rgba(0,0,0,.6);}
  .banner{background:#f59e0b;color:#090d1a;text-align:center;font-weight:900;font-size:24px;padding:12px;letter-spacing:2px;}
  .sub{text-align:center;color:#38bdf8;font-size:13px;margin:10px 0 20px;font-weight:700;}
  h1{text-align:center;color:#fff;font-size:22px;margin:0 0 8px;}
  .grid4{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:20px 0;}
  .card{border:2px solid #334155;background:#0a0f22;padding:14px;text-align:center;}
  .card .k{font-size:12px;color:#94a3b8;}
  .card .v{font-size:18px;font-weight:900;color:#fbbf24;margin-top:6px;}
  .section{border:1px solid #334155;background:#0a0f22;padding:16px;margin-top:16px;}
  .section h2{margin:0 0 10px;font-size:15px;color:#38bdf8;}
  .perf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;}
  .pill{border:1px solid #1e293b;background:#0f172a;padding:10px;font-size:12px;}
  .pill-head{display:flex;justify-content:space-between;margin-bottom:6px;}
  .bar{height:8px;background:#020617;border:1px solid #334155;}
  .fill{height:100%;background:linear-gradient(90deg,#22d3ee,#34d399,#fbbf24);}
  .quote{margin-top:20px;text-align:center;font-style:italic;color:#94a3b8;font-size:12px;}
</style>
</head>
<body>
  <div class="wrap">
    <div class="banner">《智算时代周刊》 · 个人 AI 漫游典藏纪念册</div>
    <div class="sub">${escapeHtml(data.issueTag)}</div>
    <h1>${escapeHtml(data.headline)}</h1>
    <div class="sub" style="color:#fde68a;margin-top:4px;">${escapeHtml(data.subHeadline)}</div>

    <div class="grid4">
      <div class="card"><div class="k">公司投后估值</div><div class="v">¥${(data.valuationRmb / 10000).toFixed(1)} 万</div></div>
      <div class="card"><div class="k">账面现金储备</div><div class="v" style="color:#34d399;">¥${Math.round(data.cashRmb).toLocaleString()}</div></div>
      <div class="card"><div class="k">AI 认知段位</div><div class="v" style="color:#38bdf8;">${escapeHtml(data.literacyBadge)} (${data.literacyScore}/100)</div></div>
      <div class="card"><div class="k">星露谷完美度</div><div class="v" style="color:#f472b6;">${perfection.totalPct}%</div></div>
    </div>

    <div class="section">
      <h2>★ 核心成果与挚友圈</h2>
      <p style="margin:6px 0;font-size:13px;color:#fde047;"><strong>旗舰成果：</strong>${escapeHtml(data.ownModelLine)}</p>
      <p style="margin:6px 0;font-size:13px;color:#a7f3d0;"><strong>学习深度：</strong>14 大厂实战 ${data.completedAppsCount}/14 · 总部馆藏打卡 ${(gs.inspectedExhibitIds ?? []).length}/14 · CS336 实验台 ${data.completedLabsCount}/6 · AI 百科 ${data.codexCount}/${data.codexTotal} · 记忆信物 ${data.mementosCount}/14</p>
      <p style="margin:6px 0;font-size:13px;color:#93c5fd;"><strong>星屿社交档案：</strong>小镇相片 ${gs.comms?.photos?.length ?? 0} 张 · 线下赴约 ${(gs.comms?.appointments ?? []).filter((a) => a.status === 'met').length} 次 · 协作者团队 ${gs.comms?.team?.length ?? 0} 人 · 交付项目 ${(gs.comms?.projects ?? []).filter((p) => p.status === 'delivered').length} 项${(gs.comms?.flags ?? []).includes('antiscam-win') ? ' · 🛡️ 已获 AI 反诈先锋认证' : ''}</p>
      <p style="margin:6px 0;font-size:13px;color:#fda4af;"><strong>智算挚友：</strong>${escapeHtml(data.bestFriends.join(' · '))}</p>
    </div>

    <div class="section">
      <h2>⭐ 算力纪元 8 维完美度档案（${escapeHtml(perfection.tierTitle)}）</h2>
      <div class="perf-grid">${rowsHtml}</div>
    </div>

    <div class="quote">“真正的 AI 时代不属于高墙之内，而属于每一个好奇、敢试、亲手点亮算力的普通人。”<br/>—— 《算力纪元：AI 全球智算漫游记》 (${new Date().toISOString().slice(0, 10)})</div>
  </div>
</body>
</html>`;
}
