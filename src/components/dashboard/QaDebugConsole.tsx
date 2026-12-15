import React from 'react';
import { Bug, FastForward, MapPin, RefreshCw, Sparkles, X, Zap } from 'lucide-react';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import type { WorldSceneId } from '@/engine/game/types';
import { getLoadedAssetCount } from '@/engine/world/assetPreloader';
import { useGameStore } from '@/store/gameStore';

const STATIC_SCENES: Array<{ id: WorldSceneId; label: string }> = [
  { id: 'home', label: '温馨基地' },
  { id: 'town_hub', label: '2D中心镇' },
  { id: 'street_west', label: '西区硅谷' },
  { id: 'street_east', label: '东区江南' },
  { id: 'street_frontier', label: '先锋海港' },
  { id: 'starlight_cafe', label: '星光咖啡馆' },
  { id: 'festival_plaza', label: '中央广场' },
];

export const QaDebugConsole: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [fps, setFps] = React.useState(60);
  const [storageKb, setStorageKb] = React.useState(0);

  React.useEffect(() => {
    if (!open) return;
    let frames = 0;
    let last = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      frames += 1;
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    try {
      let bytes = 0;
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k) bytes += (window.localStorage.getItem(k) ?? '').length * 2;
      }
      setStorageKb(Math.round(bytes / 1024));
    } catch {
      setStorageKb(0);
    }

    return () => cancelAnimationFrame(rafId);
  }, [open]);

  if (!open) return null;

  const gs = useGameStore.getState();

  return (
    <div className="fixed right-3 top-14 z-[95] w-80 max-w-[92vw] pixel-panel-cyan bg-[#0a1022]/96 p-3 text-[11px] text-slate-100 shadow-2xl">
      <div className="mb-2 flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
        <div className="flex items-center gap-1.5 font-black text-cyan-300">
          <Bug className="h-4 w-4" />
          <span>QA 开发者调试台 (?debug=1 / F9)</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="pixel-btn p-1 text-slate-300 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Live Engine Telemetry */}
      <div className="mb-2.5 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
        <div className="pixel-panel-dark p-1.5 text-center">
          <div className="text-slate-400">FPS</div>
          <div className="font-black text-emerald-300">{fps}</div>
        </div>
        <div className="pixel-panel-dark p-1.5 text-center">
          <div className="text-slate-400">LS 占用</div>
          <div className="font-black text-amber-300">{storageKb} KB</div>
        </div>
        <div className="pixel-panel-dark p-1.5 text-center">
          <div className="text-slate-400">已缓存图</div>
          <div className="font-black text-cyan-300">{getLoadedAssetCount()}</div>
        </div>
      </div>

      {/* Resource & Progression Injectors */}
      <div className="mb-2.5 space-y-1.5">
        <div className="font-bold text-amber-300">⚡ 进度与经济快捷注入</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() =>
              useGameStore.setState((s) => ({
                cashRmb: s.cashRmb + 50_000,
                computeCredits: s.computeCredits + 500,
              }))
            }
            className="pixel-btn-emerald flex items-center justify-center gap-1 py-1 font-bold cursor-pointer"
          >
            <Zap className="h-3 w-3" /> +¥50k & +500⚡
          </button>
          <button
            type="button"
            onClick={() => useGameStore.getState().advanceWeek()}
            className="pixel-btn-amber flex items-center justify-center gap-1 py-1 font-bold cursor-pointer"
          >
            <FastForward className="h-3 w-3" /> 推进 +1 周 (W{gs.week})
          </button>
          <button
            type="button"
            onClick={() =>
              useGameStore.setState({
                timeOfDayMinutes: gs.timeOfDayMinutes >= 1170 ? 540 : 1260,
              })
            }
            className="pixel-btn flex items-center justify-center gap-1 py-1 font-bold cursor-pointer"
          >
            <Sparkles className="h-3 w-3" /> 切换日/夜
          </button>
          <button
            type="button"
            onClick={() => {
              useGameStore.getState().communicate({ type: 'triggerScamCall' });
            }}
            className="pixel-btn-cyan flex items-center justify-center gap-1 py-1 font-bold cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" /> 触发反诈来电
          </button>
        </div>
      </div>

      {/* Instant Teleport to Town & All 14 Bespoke HQ Interiors */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1 font-bold text-cyan-300">
          <MapPin className="h-3.5 w-3.5" /> 瞬移任意场景 / 14 座总部内景
        </div>
        <div className="flex flex-wrap gap-1">
          {STATIC_SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => useGameStore.getState().enterScene(s.id)}
              className="pixel-btn px-1.5 py-0.5 text-[10px] cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="grid max-h-36 grid-cols-2 gap-1 overflow-y-auto pt-1">
          {ALL_COMPANIES.map((c) => (
            <button
              key={c.id}
              type="button"
              data-qa-teleport={c.id}
              onClick={() => useGameStore.getState().enterScene(c.id)}
              className="pixel-btn truncate px-1.5 py-1 text-left text-[10px] cursor-pointer"
              style={{ borderColor: c.accentColor }}
            >
              {c.shortName} · {c.npcName}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
