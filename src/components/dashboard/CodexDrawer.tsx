import React from 'react';
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Copy,
  Cpu,
  Download,
  Lock,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  AI_LITERACY_QUIZ,
  computeAiLiteracyRank,
  type QuizCategory,
} from '@/engine/game/aiLiteracyQuiz';
import {
  rankModelsForUseCase,
  REAL_WORLD_USE_CASES,
  type RealWorldUseCaseId,
} from '@/engine/game/modelRadar';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { GameState, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface CodexDrawerProps {
  open: boolean;
  unlockedIds: string[];
  gameState: GameState;
  onAnswerQuiz: (questionId: string, rewardCredits: number) => { firstTime: boolean };
  onJumpScene?: (scene: WorldSceneId) => void;
  onClose: () => void;
}

type HubTab = 'codex' | 'quiz' | 'selector' | 'diploma';

export const CodexDrawer: React.FC<CodexDrawerProps> = ({
  open,
  unlockedIds,
  gameState,
  onAnswerQuiz,
  onJumpScene,
  onClose,
}) => {
  const [hubTab, setHubTab] = React.useState<HubTab>('codex');
  const [filterTier, setFilterTier] = React.useState<'ALL' | '应用层必懂' | '原理层深潜'>('ALL');
  const [quizCat, setQuizCat] = React.useState<'ALL' | QuizCategory>('ALL');
  const [useCaseId, setUseCaseId] = React.useState<RealWorldUseCaseId>('everyday_family');
  const [pickedByQ, setPickedByQ] = React.useState<Record<string, number>>({});
  const [copied, setCopied] = React.useState(false);
  const diplomaCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const rank = computeAiLiteracyRank(gameState);
  const answeredIds = gameState.answeredQuizIds ?? [];
  const completedLabsCount = Object.values(gameState.completedLabs).filter(Boolean).length;

  // Render crisp handcrafted Pixel AI Literacy Diploma onto Canvas whenever diploma tab is active
  React.useEffect(() => {
    if (!open || hubTab !== 'diploma') return;
    const canvas = diplomaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 960;
    const H = 540;
    ctx.imageSmoothingEnabled = false;

    // Deep starry parchment-midnight background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0b1024');
    grad.addColorStop(0.55, '#131b38');
    grad.addColorStop(1, '#0c1328');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle pixel stars
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    for (let i = 0; i < 42; i++) {
      const sx = (i * 113 + 31) % W;
      const sy = (i * 67 + 19) % H;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }

    // Ornate double pixel border
    ctx.strokeStyle = rank.accentColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, W - 60, H - 60);

    // Corner pixel diamonds
    [
      [30, 30],
      [W - 30, 30],
      [30, H - 30],
      [W - 30, H - 30],
    ].forEach(([cx, cy]) => {
      ctx.fillStyle = rank.accentColor;
      ctx.fillRect(cx - 6, cy - 6, 12, 12);
    });

    // Header badge
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px "FusionPixelZH", monospace';
    ctx.fillText('TOKEN & SILICON PIXEL RPG // AI LITERACY CERTIFICATE', W / 2, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText('《算力纪元》AI 全栈认知通关荣誉证书', W / 2, 122);

    // Recipient
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText('兹授予工作室 / 探索者', W / 2, 168);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 30px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText(`「 ${gameState.companyName} 」`, W / 2, 210);

    // Rank Ribbon
    ctx.fillStyle = `${rank.accentColor}26`;
    ctx.fillRect(W / 2 - 260, 232, 520, 48);
    ctx.strokeStyle = rank.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 260, 232, 520, 48);
    ctx.fillStyle = rank.accentColor;
    ctx.font = 'bold 20px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText(`★ ${rank.badge} · ${rank.title} (${rank.score}/100) ★`, W / 2, 263);

    // 4 Stat Pillars
    const stats = [
      { label: '点亮 AI 词条', val: `${unlockedIds.length} / ${CODEX_ENTRIES.length}`, color: '#38bdf8' },
      { label: '防坑测验答对', val: `${answeredIds.length} / ${AI_LITERACY_QUIZ.length}`, color: '#34d399' },
      { label: 'CS336 原理台', val: `${completedLabsCount} / 6`, color: '#c084fc' },
      { label: '大厂信物收集', val: `${gameState.unlockedMementos.length} / 14`, color: '#fbbf24' },
    ];
    stats.forEach((st, i) => {
      const boxW = 196;
      const gap = 18;
      const startX = (W - (boxW * 4 + gap * 3)) / 2;
      const bx = startX + i * (boxW + gap);
      const by = 308;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(bx, by, boxW, 82);
      ctx.strokeStyle = `${st.color}88`;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, 82);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px "FusionPixelZH", "Noto Sans SC", sans-serif';
      ctx.fillText(st.label, bx + boxW / 2, by + 28);
      ctx.fillStyle = st.color;
      ctx.font = 'bold 24px "FusionPixelZH", monospace';
      ctx.fillText(st.val, bx + boxW / 2, by + 62);
    });

    // Footer quote & metadata
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText(
      '“AI 本不该是少数精英的魔法黑盒——它只是数学、算力与人类智慧搭出的温暖积木。”',
      W / 2,
      442
    );

    ctx.fillStyle = '#64748b';
    ctx.font = '13px "FusionPixelZH", monospace';
    const arenaStr = gameState.market.ownModel.launched
      ? `第 15 大厂商已发布 (${gameState.market.ownModel.modelName} · Arena #${gameState.market.ownModel.arenaRank})`
      : `探索进度：第 ${gameState.week} 周 · 账面现金 ¥${gameState.cashRmb.toLocaleString()}`;
    ctx.fillText(`${arenaStr}  |  签发日期：${new Date().toISOString().slice(0, 10)}`, W / 2, 482);
  }, [open, hubTab, gameState, rank, unlockedIds.length, answeredIds.length, completedLabsCount]);

  if (!open) return null;

  const entries = CODEX_ENTRIES.filter((e) => filterTier === 'ALL' || e.tier === filterTier);
  const quizList = AI_LITERACY_QUIZ.filter((q) => quizCat === 'ALL' || q.category === quizCat);

  const buildMarkdownNotes = () => {
    const unlocked = CODEX_ENTRIES.filter((e) => unlockedIds.includes(e.id));
    const lines = [
      '# 《算力纪元：AI 全球智算漫游记》个人 AI 学习笔记',
      `> 当前 AI 认知段位：${rank.badge} · ${rank.title} (${rank.score}/100)`,
      `> 已解锁 ${unlocked.length} / ${CODEX_ENTRIES.length} 个核心 AI 词条 · 答对 ${answeredIds.length} / ${AI_LITERACY_QUIZ.length} 道防坑实战题`,
      '',
      ...unlocked.flatMap((e) => [
        `## ${e.term} (${e.enTerm}) · [${e.tier} | ${e.cs336Tag}]`,
        `- **30秒人话**：${e.plainSummary}`,
        `- **底层原理**：${e.deepPrinciple}`,
        `- **赚钱与实战价值**：${e.businessImpact}`,
        '',
      ]),
    ];
    return lines.join('\n');
  };

  const handleCopyNotes = () => {
    navigator.clipboard?.writeText(buildMarkdownNotes());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadNotes = () => {
    const blob = new Blob([buildMarkdownNotes()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-ai-study-notes.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadDiploma = () => {
    const canvas = diplomaCanvasRef.current;
    if (!canvas) return;
    pixelSfx.cameraShutter();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-diploma-lv${rank.level}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="pixel-panel flex h-full w-full max-w-2xl flex-col border-y-0 border-r-0">
        {/* Header + AI Literacy Rank Meter */}
        <div className="border-b-2 border-[#2a355c] bg-[#101426] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-base font-black text-white">
                  AI 认知普及中心 · 百科 × 防坑闯关 × 像素证书
                </h2>
                <p className="text-xs text-slate-400">
                  当前段位：<span style={{ color: rank.accentColor }} className="font-black">{rank.badge} · {rank.title}</span> ({rank.score}/100)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3-Tab Switcher */}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setHubTab('codex')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'codex' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>AI 图鉴 ({unlockedIds.length}/{CODEX_ENTRIES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('quiz')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'quiz' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              <span>防坑闯关 ({answeredIds.length}/{AI_LITERACY_QUIZ.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('selector')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'selector' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>14 大模型现实选型</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('diploma')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'diploma' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>生成像素证书 PNG</span>
            </button>
          </div>
        </div>

        {/* ================= TAB 1: CODEX ENCYCLOPEDIA ================= */}
        {hubTab === 'codex' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#12172b] px-4 py-2.5">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', '应用层必懂', '原理层深潜'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setFilterTier(tier)}
                    className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      filterTier === tier
                        ? tier === '原理层深潜'
                          ? 'bg-violet-600 text-white'
                          : 'bg-cyan-600 text-white'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tier === 'ALL' ? '全部词条' : tier}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyNotes}
                  className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-cyan-200 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copied ? '已复制' : '复制笔记'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadNotes}
                  className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-amber-200 cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>导出 .md</span>
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {entries.map((entry) => {
                const unlocked = unlockedIds.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className={`p-3.5 ${
                      unlocked
                        ? 'pixel-panel-dark'
                        : 'border-2 border-dashed border-slate-800 bg-[#0c1020]/60 opacity-65'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {unlocked ? (
                          <Sparkles className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-slate-500" />
                        )}
                        <h3 className="text-sm font-black text-white">{entry.term}</h3>
                        <span className="font-mono text-[11px] text-cyan-400">{entry.enTerm}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold ${
                            entry.tier === '应用层必懂'
                              ? 'bg-cyan-950 text-cyan-300'
                              : 'bg-violet-950 text-violet-300'
                          }`}
                        >
                          {entry.tier}
                        </span>
                        <span className="bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                          {entry.cs336Tag}
                        </span>
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                        <div className="border-l-2 border-cyan-400 pl-2.5 text-slate-200">
                          <span className="font-bold text-cyan-300">30秒人话：</span>
                          {entry.plainSummary}
                        </div>
                        <div className="border-l-2 border-violet-400 pl-2.5 text-slate-300">
                          <span className="inline-flex items-center gap-1 font-bold text-violet-300">
                            <Cpu className="h-3 w-3" /> 底层机制：
                          </span>
                          {entry.deepPrinciple}
                        </div>
                        <div className="border-l-2 border-amber-400 pl-2.5 text-amber-100/90">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                            <TrendingUp className="h-3 w-3" /> 赚钱与实战价值：
                          </span>
                          {entry.businessImpact}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        尚未解锁 —— 去对应大厂完成应用任务或深潜「{entry.cs336Tag}」实验台即可点亮。
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ================= TAB 2: INTERACTIVE AI LITERACY QUIZ ================= */}
        {hubTab === 'quiz' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#12172b] px-4 py-2.5">
              {(['ALL', '应用与提示词', '防幻觉与反诈', '算力与商业', 'CS336 原理直觉'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setQuizCat(cat)}
                    className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      quizCat === cat
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat === 'ALL' ? '全部 16 题' : cat}
                  </button>
                )
              )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {quizList.map((q, idx) => {
                const solved = answeredIds.includes(q.id);
                const picked = pickedByQ[q.id];
                const isWrong = picked !== undefined && picked !== q.correctIndex;
                const showExplain = solved || picked !== undefined;

                return (
                  <div
                    key={q.id}
                    className={`p-3.5 ${solved ? 'pixel-panel-emerald' : 'pixel-panel-dark'}`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
                      <span className="bg-slate-800 px-1.5 py-0.5 font-bold text-cyan-300">
                        #{idx + 1} · {q.category}
                      </span>
                      <span className={solved ? 'font-black text-emerald-300' : 'text-amber-300'}>
                        {solved ? '✓ 已答对 (+35⚡已入账)' : `答对奖励 +${q.rewardCredits}⚡`}
                      </span>
                    </div>

                    <div className="text-xs font-black leading-relaxed text-white">{q.question}</div>

                    <div className="mt-2.5 space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const isCorrectOpt = optIdx === q.correctIndex;
                        const isPicked = picked === optIdx;
                        let cls = 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-cyan-400';
                        if (solved && isCorrectOpt) {
                          cls = 'border-emerald-400 bg-emerald-950/60 text-emerald-100 font-bold';
                        } else if (isPicked && !isCorrectOpt) {
                          cls = 'border-rose-400 bg-rose-950/60 text-rose-200';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              setPickedByQ((prev) => ({ ...prev, [q.id]: optIdx }));
                              if (optIdx === q.correctIndex) {
                                onAnswerQuiz(q.id, q.rewardCredits);
                              } else {
                                pixelSfx.error();
                              }
                            }}
                            className={`flex w-full items-center gap-2 border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${cls}`}
                          >
                            <span className="font-mono text-[10px] text-slate-400">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span className="flex-1">{opt}</span>
                            {solved && isCorrectOpt && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            )}
                            {isPicked && !isCorrectOpt && (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {showExplain && (
                      <div
                        className={`mt-2.5 border-l-2 pl-2.5 text-[11px] leading-relaxed ${
                          isWrong
                            ? 'border-rose-400 text-rose-100/90'
                            : 'border-emerald-400 text-emerald-100/90'
                        }`}
                      >
                        <span className="font-black">
                          {isWrong ? '再想想哦 · 人话解析：' : '💡 30 秒人话解析：'}
                        </span>
                        {q.plainExplanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ================= TAB 3: 14-GIANT REAL-WORLD AI MODEL SELECTOR ================= */}
        {hubTab === 'selector' && (() => {
          const activeCase =
            REAL_WORLD_USE_CASES.find((u) => u.id === useCaseId) ?? REAL_WORLD_USE_CASES[0];
          const ranked = rankModelsForUseCase(useCaseId);
          return (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="pixel-panel-dark p-3 text-xs">
                <div className="font-black text-cyan-300">
                  现实生活到底该选哪家 AI？点选你的真实需求，立刻匹配 Top 推荐：
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {REAL_WORLD_USE_CASES.map((uc) => (
                    <button
                      key={uc.id}
                      type="button"
                      onClick={() => setUseCaseId(uc.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                        useCaseId === uc.id
                          ? 'pixel-btn-amber'
                          : 'pixel-btn text-slate-300 hover:text-white'
                      }`}
                    >
                      {uc.emoji} {uc.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-300">
                  当前匹配维度：{activeCase.desc}
                </p>
              </div>

              <div className="space-y-2.5">
                {ranked.map((row, idx) => {
                  const comp = COMPANY_SCENES[row.companyId];
                  const isTop3 = idx < 3;
                  return (
                    <div
                      key={row.companyId}
                      className={`flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center ${
                        isTop3 ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                      }`}
                    >
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={`font-pixel flex h-7 w-7 items-center justify-center text-xs font-black ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx < 3
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <PixelSpritePortrait character={comp.npcSprite} size={46} animateWalk={isTop3} />
                      </div>

                      <div className="min-w-0 flex-1 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-white">{comp.shortName}</span>
                            <span className="text-[10px] text-cyan-300">
                              {row.profile.flagshipExample}
                            </span>
                            {row.profile.openWeight && (
                              <span className="bg-emerald-950 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                开源可自部署
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs font-black text-amber-300">
                            匹配度 {row.matchScore}%
                          </span>
                        </div>

                        <p className="mt-1 text-[11px] text-slate-200">
                          <strong className="text-emerald-300">最适合：</strong>
                          {row.profile.bestForPlainCn}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          <strong className="text-amber-300">避坑提醒：</strong>
                          {row.profile.watchOutPlainCn}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
                          <span>
                            推理 {row.profile.scores.reasoning} · 长文 {row.profile.scores.longContext} · 代码{' '}
                            {row.profile.scores.coding} · 多模态 {row.profile.scores.multimodal} · 性价比{' '}
                            {row.profile.scores.valueForMoney}
                          </span>
                          {onJumpScene && (
                            <button
                              type="button"
                              onClick={() => {
                                onJumpScene(row.companyId);
                                onClose();
                              }}
                              className="pixel-btn-cyan px-2 py-0.5 text-[10px] font-black cursor-pointer"
                            >
                              去拜访 {comp.npcName} →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ================= TAB 4: PIXEL AI LITERACY DIPLOMA POSTER ================= */}
        {hubTab === 'diploma' && (
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="pixel-panel-dark p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-white">当前 AI 认知段位进度</span>
                <span className="font-mono font-black" style={{ color: rank.accentColor }}>
                  {rank.score} / {rank.maxScore}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full border border-slate-700 bg-slate-950">
                <div
                  className="h-full transition-all"
                  style={{ width: `${rank.score}%`, backgroundColor: rank.accentColor }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-300">{rank.nextHint}</p>
            </div>

            <div className="pixel-panel-amber p-2">
              <canvas
                ref={diplomaCanvasRef}
                width={960}
                height={540}
                className="pixelated block w-full rounded"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                证书随你的图鉴、闯关答题、CS336 实验台与 14 信物实时升级！
              </span>
              <button
                type="button"
                onClick={handleDownloadDiploma}
                className="pixel-btn-amber flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>📸 下载高清像素证书 (960×540 PNG)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
