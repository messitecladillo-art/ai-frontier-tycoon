import React from 'react';
import { Film, Heart, Sparkles, X } from 'lucide-react';
import { OFFICE_MEMENTOS, STORY_CUTSCENES } from '@/engine/game/storyData';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import type { GameState, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface MemoryAlbumModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onJumpScene: (scene: WorldSceneId) => void;
  onReplayCutscene: (cutsceneId: string) => void;
}

export const MemoryAlbumModal: React.FC<MemoryAlbumModalProps> = ({
  open,
  gameState,
  onClose,
  onJumpScene,
  onReplayCutscene,
}) => {
  if (!open) return null;

  const totalHearts = Object.values(gameState.friendship).reduce((s, v) => s + (v ?? 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#101528] p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">
                记忆信物相册 &amp; 14 位掌门人羁绊手账
              </h2>
              <p className="text-xs text-slate-400">
                已收集实体陈列信物 {gameState.unlockedMementos.length}/14 · 总好友好感度 {totalHearts} ♥
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          {/* Replayable To-the-Moon Cutscenes */}
          <div className="pixel-panel-dark p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-black text-amber-300">
              <Film className="h-4 w-4" />
              <span>已解锁故事章节（随时重温《去月球》式剧情过场）</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.values(STORY_CUTSCENES).map((cs) => {
                const seen = gameState.seenCutsceneIds.includes(cs.id) || cs.id === 'prologue';
                return (
                  <button
                    key={cs.id}
                    type="button"
                    disabled={!seen}
                    onClick={() => {
                      onClose();
                      onReplayCutscene(cs.id);
                    }}
                    className={`p-2.5 text-left text-xs cursor-pointer ${
                      seen ? 'pixel-panel-cyan hover:border-amber-300' : 'border border-slate-800 bg-slate-950 opacity-50'
                    }`}
                  >
                    <div className="font-pixel text-[9px] text-amber-300">{cs.chapterTag}</div>
                    <div className="mt-0.5 font-black text-white">{seen ? cs.title : '？？？待触发剧情'}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 14 Founders & Memory Mementos Grid */}
          <div className="grid gap-3 md:grid-cols-2">
            {ALL_COMPANIES.map((c) => {
              const unlocked = gameState.unlockedMementos.includes(c.id);
              const hearts = gameState.friendship[c.id] ?? 0;
              const memento = OFFICE_MEMENTOS[c.id];
              return (
                <div
                  key={c.id}
                  className={`flex items-start gap-3 p-3 ${
                    unlocked ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                  }`}
                >
                  <div className="pixel-panel-dark flex h-16 w-16 shrink-0 items-center justify-center">
                    <PixelSpritePortrait character={c.npcSprite} size={58} animateWalk={unlocked} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div>
                        <span className="text-xs font-black text-white">{c.npcName}</span>
                        <span className="ml-1.5 text-[10px]" style={{ color: c.accentColor }}>
                          {c.shortName}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Heart
                            key={i}
                            className={`h-3 w-3 ${
                              i < hearts ? 'fill-rose-400 text-rose-400' : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {unlocked ? (
                      <>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className="inline-block h-2.5 w-2.5"
                            style={{ backgroundColor: memento.color }}
                          />
                          <span className="text-xs font-black text-amber-300">{memento.name}</span>
                        </div>
                        <p className="mt-1 text-[11px] italic leading-relaxed text-emerald-100/90">
                          {memento.memoryQuote}
                        </p>
                      </>
                    ) : (
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>完成「{c.shortName}」委托解锁专属陈列信物</span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpScene(c.id);
                          }}
                          className="pixel-btn-cyan shrink-0 px-2 py-0.5 text-[10px] font-black cursor-pointer"
                        >
                          去拜访
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
