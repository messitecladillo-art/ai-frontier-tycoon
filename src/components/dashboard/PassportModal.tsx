import React from 'react';
import { Award, CheckCircle2, MapPin, Sparkles, Trophy, X } from 'lucide-react';
import { ACHIEVEMENT_CATALOG } from '@/engine/game/achievements';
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
}

export const PassportModal: React.FC<PassportModalProps> = ({
  open,
  gameState,
  onClose,
  onJumpScene,
  onJumpLab,
}) => {
  if (!open) return null;

  const visitedCount = ALL_COMPANIES.filter((c) => gameState.visitedSceneIds.includes(c.id)).length;
  const doneAppCount = ALL_COMPANIES.filter((c) =>
    gameState.completedAppTaskIds.includes(c.appTask.id)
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
                已拜访 {visitedCount}/14 大厂商 · 完成应用实战 {doneAppCount}/14 · 深潜 CS336 实验台 {doneLabsCount}/6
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

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {/* 14 Global & China AI Giants Stamp Grid */}
          {groups.map((grp) => (
            <div key={grp.title}>
              <h3 className="mb-2 text-xs font-black text-cyan-300">{grp.title}</h3>
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-5">
                {grp.list.map((c) => {
                  const visited = gameState.visitedSceneIds.includes(c.id);
                  const appDone = gameState.completedAppTaskIds.includes(c.appTask.id);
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
                      <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold">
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
