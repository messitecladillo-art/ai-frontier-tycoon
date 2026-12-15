import React from 'react';
import { Award, CheckCircle2, Download, MapPin, Newspaper, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import {
  buildJourneyPosterData,
  buildStandaloneHtmlChronicle,
  renderJourneyPosterToCanvas,
} from '@/engine/game/journeyPoster';
import { computePerfectionReport } from '@/engine/game/perfectionTracker';
import {
  ALL_COMPANIES,
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
} from '@/engine/game/worldData';
import type { GameState, LabId, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface PassportModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onJumpScene: (scene: WorldSceneId) => void;
  onJumpLab: (lab: LabId) => void;
  onOpenCompare?: () => void;
}

export const PassportModal: React.FC<PassportModalProps> = ({
  open,
  gameState,
  onClose,
  onJumpScene,
  onJumpLab,
  onOpenCompare,
}) => {
  const [showPoster, setShowPoster] = React.useState(false);
  const posterCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const posterData = React.useMemo(() => buildJourneyPosterData(gameState), [gameState]);
  const perfection = React.useMemo(() => computePerfectionReport(gameState), [gameState]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open || !showPoster || !posterCanvasRef.current) return;
    renderJourneyPosterToCanvas(posterCanvasRef.current, posterData);
  }, [open, showPoster, posterData]);

  if (!open) return null;

  const handleDownloadPoster = () => {
    const canvas = posterCanvasRef.current;
    if (!canvas) return;
    pixelSfx.cameraShutter();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-weekly-issue-${gameState.week}.png`;
    a.click();
  };

  const handleDownloadHtmlChronicle = () => {
    pixelSfx.coin();
    const html = buildStandaloneHtmlChronicle(gameState);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-chronicle-w${gameState.week}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visitedCount = ALL_COMPANIES.filter((c) => gameState.visitedSceneIds.includes(c.id)).length;
  const doneAppCount = ALL_COMPANIES.filter((c) =>
    gameState.completedAppTaskIds.includes(c.appTask.id)
  ).length;
  const doneExhibitsCount = ALL_COMPANIES.filter((c) =>
    (gameState.inspectedExhibitIds ?? []).includes(HQ_EXHIBITS[c.id].id)
  ).length;
  const doneLabsCount = Object.values(gameState.completedLabs).filter(Boolean).length;

  const groups = [
    { title: '🌆 西区 · 硅谷算力大道 (5 大巨头)', list: WEST_COMPANIES },
    { title: '🏮 东区 · 东方智算大道 (5 大国产巨头)', list: EAST_COMPANIES },
    { title: '🚀 先锋区 · 超算与多模态大道 (4 大新星)', list: FRONTIER_COMPANIES },
  ];

  const labs: Array<{ id: LabId; title: string; cs336: string }> = [
    { id: 'lab0', title: 'Lab 0 · 采样黑盒', cs336: 'Decoding & Context' },
    { id: 'lab1', title: 'Lab 1 · BPE 与微模', cs336: 'CS336 A1 Basics' },
    { id: 'lab2', title: 'Lab 2 · 语料排毒', cs336: 'CS336 A4 Data' },
    { id: 'lab3', title: 'Lab 3 · 显存与缩放', cs336: 'CS336 A2 & A3' },
    { id: 'lab4', title: 'Lab 4 · RLHF & GRPO', cs336: 'CS336 A5 Alignment' },
    { id: 'lab5', title: 'Lab 5 · Agent 实战', cs336: 'ReAct & MCP' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#2a355c] bg-[#101426] p-4">
          <div className="flex items-center gap-2.5">
            <Award className="h-6 w-6 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">
                全球 AI 生态打卡护照 &amp; CS336 六维大师徽章墙
              </h2>
              <p className="text-xs text-slate-400">
                已拜访 {visitedCount}/14 大厂商 · 应用实战 {doneAppCount}/14 · 总部展品 {doneExhibitsCount}/14 · CS336 实验台 {doneLabsCount}/6
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenCompare && (
              <button
                type="button"
                onClick={onOpenCompare}
                className="pixel-btn-cyan flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer"
              >
                <Swords className="h-3.5 w-3.5" />
                <span>⚔️ 课堂 / 好友 PK</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPoster((v) => !v)}
              className="pixel-btn-amber flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer"
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span>{showPoster ? '返回打卡与成就墙' : '🗞️ 《智算时代周刊》封面海报'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {showPoster && (
            <div className="pixel-panel-amber space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-amber-200">
                    🗞️ 你的个人专属《智算时代周刊》封面纪念报 (960×540 PNG)
                  </h3>
                  <p className="text-xs text-slate-300">
                    实时汇集你的估值、14 巨头挚友、CS336 实验台徽章、自研第 15 巨头与小像素伴侣记忆！
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadHtmlChronicle}
                    className="pixel-btn-cyan flex items-center gap-1.5 px-3.5 py-2 text-xs font-black cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>🌐 导出离线纪念网页 (.html)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPoster}
                    className="pixel-btn-emerald flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>📸 一键保存高清纪念封面 PNG</span>
                  </button>
                </div>
              </div>
              <canvas
                ref={posterCanvasRef}
                width={960}
                height={540}
                className="pixelated block w-full border-2 border-amber-500/40"
              />
            </div>
          )}
          {/* Stardew-Style 100% Perfection Tracker */}
          <div className="pixel-panel-dark space-y-2.5 border-amber-500/45 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-black text-amber-300">
                  ⭐ 算力纪元 · 100% 完美度追踪器 (Perfection Tracker)
                </span>
                <div className="mt-0.5 text-[11px] font-bold" style={{ color: perfection.tierColor }}>
                  {perfection.tierTitle}
                </div>
              </div>
              <span className="font-mono text-lg font-black" style={{ color: perfection.tierColor }}>
                {perfection.totalPct}%
              </span>
            </div>
            <div className="h-2.5 w-full border border-slate-700 bg-slate-950">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400 transition-all"
                style={{ width: `${perfection.totalPct}%` }}
              />
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-4">
              {perfection.rows.map((r) => (
                <div
                  key={r.id}
                  className={`border px-2 py-1.5 text-[10px] ${
                    r.pct >= 100
                      ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-200'
                      : 'border-slate-800 bg-[#080d1a] text-slate-300'
                  }`}
                >
                  <div className="flex justify-between gap-1 font-bold">
                    <span className="truncate">{r.label}</span>
                    <span className="font-mono text-amber-300">
                      {r.current}/{r.target}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {(() => {
              const closestIncomplete = [...perfection.rows]
                .filter((r) => r.pct < 100)
                .sort((a, b) => b.pct - a.pct)[0];
              if (!closestIncomplete) {
                return (
                  <div className="border border-amber-400/60 bg-amber-950/35 px-2.5 py-1.5 text-[11px] font-black text-amber-200">
                    🏆 恭喜达成《算力纪元》100% 满贯传奇完美度！你已成为真正的智算时代领航者！
                  </div>
                );
              }
              return (
                <div className="flex items-center justify-between gap-2 border border-cyan-500/35 bg-cyan-950/25 px-2.5 py-1.5 text-[11px] text-cyan-200">
                  <span>
                    🎯 距离冲刺满贯最近维度：<strong className="text-white">{closestIncomplete.label}</strong>（当前 {closestIncomplete.current}/{closestIncomplete.target} · {closestIncomplete.pct}%）
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">按 ESC 退出</span>
                </div>
              );
            })()}
          </div>

          {/* 14 Global & China AI Giants Stamp Grid */}
          {groups.map((grp) => (
            <div key={grp.title}>
              <h3 className="mb-2 text-xs font-black text-cyan-300">{grp.title}</h3>
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-5">
                {grp.list.map((c) => {
                  const visited = gameState.visitedSceneIds.includes(c.id);
                  const appDone = gameState.completedAppTaskIds.includes(c.appTask.id);
                  const exhibitDone = (gameState.inspectedExhibitIds ?? []).includes(HQ_EXHIBITS[c.id].id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onJumpScene(c.id);
                        onClose();
                      }}
                      className={`flex flex-col items-center p-2.5 text-center transition-all cursor-pointer ${
                        appDone
                          ? 'pixel-panel-emerald'
                          : visited
                          ? 'pixel-panel-cyan'
                          : 'pixel-panel-dark opacity-75 hover:opacity-100'
                      }`}
                    >
                      <PixelSpritePortrait character={c.npcSprite} size={52} animateWalk={appDone} />
                      <div className="mt-1 text-xs font-black text-white">{c.shortName}</div>
                      <div className="text-[10px] text-slate-400">{c.npcName}</div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1 text-[10px] font-bold">
                        {appDone ? (
                          <span className="flex items-center gap-0.5 text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> 已盖章
                          </span>
                        ) : visited ? (
                          <span className="flex items-center gap-0.5 text-amber-300">
                            <MapPin className="h-3 w-3" /> 待做任务
                          </span>
                        ) : (
                          <span className="text-slate-500">点击瞬移拜访</span>
                        )}
                        <span
                          className={`px-1 text-[9px] ${
                            exhibitDone
                              ? 'bg-emerald-950/70 text-emerald-300'
                              : 'bg-amber-950/60 text-amber-300'
                          }`}
                        >
                          {exhibitDone ? '🏛️展品✓' : '✨展品'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* 6 CS336 Principle Mastery Medals */}
          <div className="border-t-2 border-slate-800 pt-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-black text-violet-300">
              <Sparkles className="h-4 w-4" /> Stanford CS336 × 现代 Agent 全栈原理勋章（共 6 枚）
            </h3>
            <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-6">
              {labs.map((lab) => {
                const done = gameState.completedLabs[lab.id];
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => {
                      onJumpLab(lab.id);
                      onClose();
                    }}
                    className={`p-2.5 text-center cursor-pointer ${
                      done ? 'pixel-panel-amber' : 'pixel-panel-dark hover:border-violet-400'
                    }`}
                  >
                    <div className="font-pixel text-[10px] text-cyan-300">{lab.id.toUpperCase()}</div>
                    <div className="mt-1 text-xs font-black text-white">{lab.title}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">{lab.cs336}</div>
                    <div
                      className={`mt-1.5 text-[10px] font-black ${
                        done ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {done ? '★ 大师徽章' : '点击进台'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          {/* 20 Steam-Style Pixel Achievements Showcase */}
          <div className="border-t-2 border-slate-800 pt-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-black text-amber-300">
              <Trophy className="h-4 w-4" /> 智算纪元荣誉成就墙 ({(gameState.unlockedAchievementIds ?? []).length} / {ACHIEVEMENT_CATALOG.length})
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
              {ACHIEVEMENT_CATALOG.map((ach) => {
                const earned = (gameState.unlockedAchievementIds ?? []).includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-2.5 text-xs ${
                      earned ? 'pixel-panel-emerald' : 'pixel-panel-dark opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base">{earned ? ach.emoji : '🔒'}</span>
                      <span className="font-mono text-[9px] text-amber-300">
                        {earned ? '★ 已达成' : `+${ach.rewardCredits}⚡`}
                      </span>
                    </div>
                    <div className="mt-1 font-black text-white">{ach.title}</div>
                    <div className="mt-0.5 text-[10px] leading-snug text-slate-300">
                      {ach.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
