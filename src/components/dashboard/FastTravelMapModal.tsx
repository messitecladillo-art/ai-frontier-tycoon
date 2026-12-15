import React from 'react';
import { Coffee, Compass, Globe, Home, Map as MapIcon, Rocket, Sparkles, Train, X } from 'lucide-react';
import {
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
  type CompanySceneDef,
} from '@/engine/game/worldData';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { withBase } from '@/engine/world/assetUrl';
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

type IslandKey = 'hub' | 'west' | 'east' | 'frontier';

function getCurrentIsland(scene: WorldSceneId): IslandKey {
  if (scene === 'street_west' || WEST_COMPANIES.some((c) => c.id === scene)) return 'west';
  if (scene === 'street_east' || EAST_COMPANIES.some((c) => c.id === scene)) return 'east';
  if (scene === 'street_frontier' || FRONTIER_COMPANIES.some((c) => c.id === scene)) return 'frontier';
  return 'hub';
}

export const FastTravelMapModal: React.FC<FastTravelMapModalProps> = ({
  open,
  gameState,
  hasActiveUnclaimedFestival,
  onClose,
  onJumpScene,
  onOpenMarket,
}) => {
  const [mapViewMode, setMapViewMode] = React.useState<'archipelago' | 'grid' | 'graph'>('archipelago');
  const [selectedIsland, setSelectedIsland] = React.useState<IslandKey>(() =>
    getCurrentIsland(gameState.currentScene)
  );
  const [mapImgFallback, setMapImgFallback] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setSelectedIsland(getCurrentIsland(gameState.currentScene));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, gameState.currentScene]);

  if (!open) return null;

  const jump = (scene: WorldSceneId) => {
    onClose();
    onJumpScene(scene);
  };

  const currentIsland = getCurrentIsland(gameState.currentScene);

  const avgDelta = (list: CompanySceneDef[]) => {
    const vals = list
      .map((c) => gameState.market?.companies?.[c.id]?.weeklyChangePct)
      .filter((n): n is number => typeof n === 'number');
    if (vals.length === 0) return 0;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  const completedIn = (list: CompanySceneDef[]) =>
    list.filter((c) => gameState.completedAppTaskIds.includes(c.appTask.id)).length;

  const westHeat = avgDelta(WEST_COMPANIES);
  const eastHeat = avgDelta(EAST_COMPANIES);
  const frontierHeat = avgDelta(FRONTIER_COMPANIES);

  const islandDefs: Array<{
    key: IslandKey;
    title: string;
    subtitle: string;
    scene: WorldSceneId;
    left: string;
    top: string;
    accent: string;
    badge: string;
    companies?: CompanySceneDef[];
  }> = [
    {
      key: 'hub',
      title: '星屿智算中心镇',
      subtitle: '2D 开放小镇 · 小窝 / 喷泉广场 / 咖啡馆 / 二手显卡摊 / 交易所',
      scene: 'town_hub',
      left: '39%',
      top: '67%',
      accent: 'border-amber-300 bg-[#1a150b]/92 text-amber-200',
      badge: hasActiveUnclaimedFestival ? '🎉 庆典中' : '2D 自由漫游',
    },
    {
      key: 'west',
      title: '西区 · 硅谷算力半岛',
      subtitle: 'NVIDIA · OpenAI · Anthropic · DeepMind · Meta',
      scene: 'street_west',
      left: '22%',
      top: '31%',
      accent: 'border-sky-300 bg-[#0b1729]/92 text-sky-200',
      badge: `${completedIn(WEST_COMPANIES)}/5 · ${westHeat >= 0 ? '+' : ''}${westHeat}%`,
      companies: WEST_COMPANIES,
    },
    {
      key: 'east',
      title: '东区 · 江南智算水乡',
      subtitle: 'DeepSeek · 通义千问 · Kimi · 智谱 · 豆包',
      scene: 'street_east',
      left: '69%',
      top: '27%',
      accent: 'border-amber-400 bg-[#1e1509]/92 text-amber-200',
      badge: `${completedIn(EAST_COMPANIES)}/5 · ${eastHeat >= 0 ? '+' : ''}${eastHeat}%`,
      companies: EAST_COMPANIES,
    },
    {
      key: 'frontier',
      title: '先锋区 · 塞纳星港群岛',
      subtitle: 'xAI · Mistral · MiniMax · 阶跃星辰',
      scene: 'street_frontier',
      left: '81%',
      top: '72%',
      accent: 'border-teal-300 bg-[#081d22]/92 text-teal-200',
      badge: `${completedIn(FRONTIER_COMPANIES)}/4 · ${frontierHeat >= 0 ? '+' : ''}${frontierHeat}%`,
      companies: FRONTIER_COMPANIES,
    },
  ];

  const activeIslandDef = islandDefs.find((d) => d.key === selectedIsland) ?? islandDefs[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-4 backdrop-blur-sm">
      <div className="pixel-panel max-h-[92vh] w-full max-w-5xl overflow-y-auto p-3.5 sm:p-4">
        {/* Header Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-black text-white">星屿全球智算群岛 · 活态世界大地图</h3>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setMapViewMode('archipelago')}
                className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  mapViewMode === 'archipelago' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                <MapIcon className="h-3 w-3" /> 活态群岛大地图
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('grid')}
                className={`px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  mapViewMode === 'grid' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                }`}
              >
                🗺️ 三区快轨列表
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('graph')}
                className={`px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  mapViewMode === 'graph' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                }`}
              >
                🕸️ 产业链星图
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭地图"
            className="pixel-btn p-1 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Living 32-Bit Archipelago Overworld Map View */}
        {mapViewMode === 'archipelago' ? (
          <div className="space-y-3">
            <div className="relative mx-auto aspect-[16/9] max-h-[54vh] w-full max-w-[820px] overflow-hidden rounded-xs border-2 border-cyan-400/45 bg-[#0e3958] shadow-2xl">
              <img
                src={withBase(
                  mapImgFallback
                    ? '/scenes/overworld_archipelago.png'
                    : '/scenes/overworld_archipelago.webp'
                )}
                alt="星屿全球智算群岛 32-bit 像素大地图"
                onError={() => setMapImgFallback(true)}
                className="pixelated h-full w-full object-cover"
              />

              {/* Subtle Top/Bottom Vignette & Animated Maglev Rail Pulses */}
              <svg
                viewBox="0 0 1000 562"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {/* Glowing pulse trains riding the 3 cross-sea maglev bridges */}
                <circle r="5" fill="#fde047" opacity="0.95">
                  <animateMotion
                    dur="4.8s"
                    repeatCount="indefinite"
                    path="M 455 292 L 265 198 L 455 292"
                  />
                </circle>
                <circle r="5" fill="#38bdf8" opacity="0.95">
                  <animateMotion
                    dur="4.2s"
                    repeatCount="indefinite"
                    path="M 520 292 L 668 208 L 520 292"
                  />
                </circle>
                <circle r="5" fill="#2dd4bf" opacity="0.95">
                  <animateMotion
                    dur="5.2s"
                    repeatCount="indefinite"
                    path="M 538 332 L 732 428 L 538 332"
                  />
                </circle>
              </svg>

              {/* Top-left World Telemetry Pill */}
              <div className="rpg-hud-glass pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap items-center gap-2 rounded-xs px-2.5 py-1 text-[11px]">
                <span className="font-black text-amber-300">W{gameState.week}</span>
                <span className="text-slate-500">|</span>
                <span className="text-cyan-200">
                  算力指数 {Math.round(gameState.market?.globalComputeIndex ?? 100)}
                </span>
                <span className="text-slate-500">|</span>
                <span className="text-emerald-300">点击任意岛屿查看详情或直接乘快轨出发</span>
              </div>

              {/* 4 Interactive Glowing Island Pins */}
              {islandDefs.map((isl) => {
                const isSelected = selectedIsland === isl.key;
                const isHere = currentIsland === isl.key;
                return (
                  <button
                    key={isl.key}
                    type="button"
                    onClick={() => setSelectedIsland(isl.key)}
                    onDoubleClick={() => jump(isl.scene)}
                    style={{ left: isl.left, top: isl.top }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-xs border-2 px-2.5 py-1 text-left shadow-2xl backdrop-blur-sm transition-all cursor-pointer ${
                      isl.accent
                    } ${
                      isSelected
                        ? 'z-20 scale-105 ring-2 ring-amber-300/90'
                        : 'z-10 opacity-92 hover:scale-105 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {isHere && (
                        <span
                          className="inline-block h-2 w-2 animate-ping rounded-full bg-emerald-400"
                          title="你当前在此区域"
                        />
                      )}
                      <span className="whitespace-nowrap text-xs font-black text-white">
                        {isl.title}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-mono font-bold">{isl.badge}</span>
                      {isHere && (
                        <span className="rounded-xs bg-emerald-400/20 px-1 text-[9px] font-bold text-emerald-300">
                          当前位置
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Island Action Bar & Direct Landmarks */}
            <div className="rpg-hud-glass rounded-xs p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/60 pb-2">
                <div>
                  <div className="text-sm font-black text-white">{activeIslandDef.title}</div>
                  <div className="text-[11px] text-slate-300">{activeIslandDef.subtitle}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => jump(activeIslandDef.scene)}
                    className="pixel-btn-amber flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer"
                  >
                    <Train className="h-3.5 w-3.5" />
                    <span>
                      {activeIslandDef.key === 'hub' ? '踏入 2D 开放中心镇' : `乘快轨前往 ${activeIslandDef.title}`}
                    </span>
                  </button>
                  {activeIslandDef.key === 'hub' && (
                    <>
                      <button
                        type="button"
                        onClick={() => jump('home')}
                        className="pixel-btn-cyan flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <Home className="h-3.5 w-3.5" /> 回小窝
                      </button>
                      <button
                        type="button"
                        onClick={() => jump('starlight_cafe')}
                        className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
                      >
                        <Coffee className="h-3.5 w-3.5 text-amber-400" /> 咖啡馆
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMarket();
                        }}
                        className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-cyan-200 cursor-pointer"
                      >
                        <Globe className="h-3.5 w-3.5 text-cyan-400" /> 交易所
                      </button>
                    </>
                  )}
                </div>
              </div>

              {activeIslandDef.companies ? (
                <div className="mt-2.5 grid gap-2 sm:grid-cols-5">
                  {activeIslandDef.companies.map((c) => {
                    const done = gameState.completedAppTaskIds.includes(c.appTask.id);
                    const exhibitDone = (gameState.inspectedExhibitIds ?? []).includes(
                      HQ_EXHIBITS[c.id].id
                    );
                    const chg = gameState.market?.companies?.[c.id]?.weeklyChangePct ?? 0;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => jump(c.id)}
                        className={`flex items-center gap-2 rounded-xs border p-2 text-left transition-all cursor-pointer ${
                          done
                            ? 'border-emerald-500/50 bg-emerald-950/35 hover:border-emerald-300'
                            : 'border-slate-700/75 bg-slate-950/65 hover:border-cyan-400'
                        }`}
                      >
                        <PixelSpritePortrait character={c.npcSprite} size={36} animateWalk />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white">{c.shortName}</div>
                          <div className="text-[10px] text-slate-400">{c.npcName}</div>
                          <div className="flex items-center gap-1.5 font-mono text-[9px]">
                            <span className={chg >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                              {chg >= 0 ? '+' : ''}
                              {chg}%
                            </span>
                            <span className={exhibitDone ? 'text-cyan-300' : 'text-amber-300'}>
                              {exhibitDone ? '🏛️✓' : '✨展品'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-2.5 grid gap-2 sm:grid-cols-4 text-[11px]">
                  <button
                    type="button"
                    onClick={() => jump('town_hub')}
                    className="pixel-panel-dark p-2 text-left hover:border-cyan-400 cursor-pointer"
                  >
                    <div className="font-black text-sky-300">🏘️ 2D 开放中心镇</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      推门漫步、跨桥逛华强北二手卡摊、河畔拾取芯片
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => jump('festival_plaza')}
                    className="pixel-panel-dark p-2 text-left hover:border-emerald-400 cursor-pointer"
                  >
                    <div className="font-black text-emerald-300">⛲ 中央喷泉广场</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      季度 AI 开源庆典、悬赏公告栏、盲测擂台赛
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => jump('starlight_cafe')}
                    className="pixel-panel-dark p-2 text-left hover:border-amber-400 cursor-pointer"
                  >
                    <div className="font-black text-amber-300">☕ 星光 AI 咖啡馆</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      旁听跨厂掌门人夜谈、买手冲提神与最爱礼物
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMarket();
                    }}
                    className="pixel-panel-dark p-2 text-left hover:border-cyan-400 cursor-pointer"
                  >
                    <div className="font-black text-cyan-300">📈 全球智算交易所</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      14 大厂多空股、GPU 期货、跨区迁机与自研 IPO
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : mapViewMode === 'graph' ? (
          <React.Suspense
            fallback={<div className="py-12 text-center text-xs text-cyan-300">正在加载星图...</div>}
          >
            <AiEcosystemGraph gameState={gameState} onJumpScene={jump} />
          </React.Suspense>
        ) : (
          <div>
            <div className="mb-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => jump('town_hub')}
                className="pixel-btn-amber flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer"
              >
                <MapIcon className="h-4 w-4" /> 2D 星屿中心镇
              </button>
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
                <Coffee className="h-4 w-4 text-amber-400" /> 星光 AI 咖啡馆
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
            </div>

            {[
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
