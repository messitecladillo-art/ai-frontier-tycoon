import React from 'react';
import { Coffee, Compass, Globe, Home, Rocket, Sparkles, Train, X } from 'lucide-react';
import {
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
} from '@/engine/game/worldData';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import type { GameState, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

const AiEcosystemGraph = React.lazy(() =>
  import('./AiEcosystemGraph').then((m) => ({ default: m.AiEcosystemGraph }))
);

interface FastTravelMapModalProps {
  open: boolean;
  gameState: GameState;
  hasActiveUnclaimedFestival: boolean;
  onClose: () => void;
  onJumpScene: (scene: WorldSceneId) => void;
  onOpenMarket: () => void;
}

export const FastTravelMapModal: React.FC<FastTravelMapModalProps> = ({
  open,
  gameState,
  hasActiveUnclaimedFestival,
  onClose,
  onJumpScene,
  onOpenMarket,
}) => {
  const [mapViewMode, setMapViewMode] = React.useState<'grid' | 'graph'>('grid');

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const jump = (scene: WorldSceneId) => {
    onClose();
    onJumpScene(scene);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel max-h-[88vh] w-full max-w-5xl overflow-y-auto p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-black text-white">全球智算三区快轨地图 &amp; AI 产业链星图</h3>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMapViewMode('grid')}
                className={`px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  mapViewMode === 'grid' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                }`}
              >
                🗺️ 三区快轨
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('graph')}
                className={`px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  mapViewMode === 'graph' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                🕸️ 产业链星图
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn p-1 text-slate-300 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => jump('home')}
            className="pixel-btn-cyan flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer"
          >
            <Home className="h-4 w-4" /> 温馨小窝基地
          </button>
          <button
            type="button"
            onClick={() => jump('starlight_cafe')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-200 cursor-pointer"
          >
            <Coffee className="h-4 w-4 text-amber-400" /> 星光 AI 咖啡馆（全员夜谈）
          </button>
          <button
            type="button"
            onClick={() => jump('festival_plaza')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer ${
              hasActiveUnclaimedFestival ? 'pixel-btn-amber' : 'pixel-btn text-emerald-200'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              中央智算喷泉广场
              {hasActiveUnclaimedFestival ? ' 🎉庆典中!' : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => jump('street_west')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-300 cursor-pointer"
          >
            <Train className="h-4 w-4" /> 西区·硅谷算力大道 (5)
          </button>
          <button
            type="button"
            onClick={() => jump('street_east')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-300 cursor-pointer"
          >
            <Train className="h-4 w-4" /> 东区·国产智算大道 (5)
          </button>
          <button
            type="button"
            onClick={() => jump('street_frontier')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-300 cursor-pointer"
          >
            <Rocket className="h-4 w-4" /> 先锋区·超算多模态港 (4)
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMarket();
            }}
            className="pixel-btn-amber flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer"
          >
            <Globe className="h-4 w-4" /> 全球智算虚拟交易所
          </button>
        </div>

        {mapViewMode === 'graph' ? (
          <React.Suspense
            fallback={<div className="py-12 text-center text-xs text-cyan-300">正在加载星图...</div>}
          >
            <AiEcosystemGraph gameState={gameState} onJumpScene={jump} />
          </React.Suspense>
        ) : (
          [
            { title: '西区 · 硅谷算力大道', list: WEST_COMPANIES, cls: 'text-sky-300' },
            { title: '东区 · 东方智算大道', list: EAST_COMPANIES, cls: 'text-amber-300' },
            { title: '先锋区 · 超算与多模态港', list: FRONTIER_COMPANIES, cls: 'text-teal-300' },
          ].map((group) => (
            <div key={group.title} className="mb-3">
              <div className={`mb-1.5 text-xs font-black ${group.cls}`}>{group.title}</div>
              <div className="grid gap-2 sm:grid-cols-5">
                {group.list.map((c) => {
                  const done = gameState.completedAppTaskIds.includes(c.appTask.id);
                  const hearts = gameState.friendship[c.id] ?? 0;
                  const exhibitDone = (gameState.inspectedExhibitIds ?? []).includes(
                    HQ_EXHIBITS[c.id].id
                  );
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => jump(c.id)}
                      className={`flex flex-col items-center p-2 text-center cursor-pointer ${
                        done ? 'pixel-panel-emerald' : 'pixel-panel-dark hover:border-cyan-400'
                      }`}
                    >
                      <PixelSpritePortrait character={c.npcSprite} size={46} animateWalk />
                      <div className="mt-1 text-xs font-black text-white">{c.shortName}</div>
                      <div className="text-[10px] text-slate-400">{c.npcName}</div>
                      <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1 text-[10px]">
                        <span className={done ? 'text-emerald-300' : 'text-amber-300'}>
                          {done ? '✓ 已通关' : '! 待委托'}
                        </span>
                        <span className={exhibitDone ? 'text-cyan-300' : 'text-amber-200/80'}>
                          {exhibitDone ? '🏛️✓' : '✨展品'}
                        </span>
                        {hearts > 0 && <span className="text-rose-400">{hearts}♥</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
