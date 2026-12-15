import React from 'react';
import { FastForward, Pause, Play, Sparkles } from 'lucide-react';
import { ensureAudioUnlocked, pixelSfx, setBgmTrack } from '@/engine/audio/pixelSfx';
import { getActiveOutfitId, getOutfitDef } from '@/engine/game/playerWardrobe';
import { preloadImageAsset } from '@/engine/world/assetPreloader';
import { STORY_CUTSCENES } from '@/engine/game/storyData';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { CharacterSpriteId, CompanyId, GameState } from '@/engine/game/types';
import { drawHqBespokeAtmosphere } from '@/engine/world/hqAtmosphereRenderer';
import {
  ALL_SCENE_ART_IDS,
  drawEmoteBubble,
  drawPixelSprite,
  drawStudioBackground,
  drawWeatherAndLightingOverlay,
  getSceneArtId,
  RPG_H,
  RPG_W,
  type SceneArtId,
} from '@/engine/world/rpgSceneRenderer';

interface StoryCutscenePlayerProps {
  cutsceneId: string | null;
  gameState: GameState;
  onFinish: () => void;
}

const CUTSCENE_SPRITES: CharacterSpriteId[] = [
  'founder',
  'client_ceo',
  'agent_bot',
  'npc_jensen',
  'npc_sam',
  'npc_dario',
  'npc_deepseek',
];

export const StoryCutscenePlayer: React.FC<StoryCutscenePlayerProps> = ({
  cutsceneId,
  gameState,
  onFinish,
}) => {
  const scene = cutsceneId ? STORY_CUTSCENES[cutsceneId] : null;
  const [beatIdx, setBeatIdx] = React.useState(0);
  const [visibleChars, setVisibleChars] = React.useState(0);
  const [autoPlay, setAutoPlay] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const spritesRef = React.useRef<Partial<Record<CharacterSpriteId, HTMLImageElement>>>({});
  const artRef = React.useRef<Partial<Record<SceneArtId, HTMLImageElement>>>({});

  React.useEffect(() => {
    let alive = true;
    CUTSCENE_SPRITES.forEach((id) => {
      void preloadImageAsset(`/sprites/${id}_walk_side2.png`, false).then((img) => {
        if (alive && img) spritesRef.current[id] = img;
      });
    });
    ALL_SCENE_ART_IDS.forEach((id) => {
      void preloadImageAsset(`/scenes/${id}.png`, true).then((img) => {
        if (alive && img) artRef.current[id] = img;
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  React.useEffect(() => {
    setBeatIdx(0);
    setVisibleChars(0);
    if (cutsceneId) setBgmTrack('piano');
  }, [cutsceneId]);

  const beat = scene?.beats[beatIdx] ?? null;
  const fullText = beat?.text ?? '';
  const isDoneTyping = visibleChars >= fullText.length;

  React.useEffect(() => {
    if (!beat) return;
    setVisibleChars(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setVisibleChars(idx);
      if (idx % 3 === 0) pixelSfx.voiceBlip(beat.voicePitchHz ?? 400);
      if (idx >= beat.text.length) window.clearInterval(timer);
    }, 32);
    return () => window.clearInterval(timer);
  }, [beat]);

  // Smooth actor interpolation for live in-world choreography!
  const posRef = React.useRef<Record<string, { x: number; y: number }>>({});
  React.useEffect(() => {
    if (!beat) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          const artId = getSceneArtId(beat.scene, gameState);
          drawStudioBackground(ctx, artRef.current, artId, beat.cameraX ?? 0, 172);
          if (beat.scene in COMPANY_SCENES) {
            drawHqBespokeAtmosphere(ctx, beat.scene as CompanyId, now, beat.timeOfDayMinutes, false);
          }

          const walkFrame = Math.floor(now / 180) % 4;
          const sorted = [...beat.actors].sort((a, b) => a.y - b.y);
          sorted.forEach((actor) => {
            const cur = posRef.current[actor.id] ?? { x: actor.x, y: actor.y };
            const dx = actor.x - cur.x;
            const dy = actor.y - cur.y;
            const dist = Math.hypot(dx, dy);
            let moving = false;
            if (dist > 2) {
              const step = Math.min(dist, 92 * dt);
              cur.x += (dx / dist) * step;
              cur.y += (dy / dist) * step;
              moving = true;
            } else {
              cur.x = actor.x;
              cur.y = actor.y;
            }
            posRef.current[actor.id] = cur;

            const isWalking = moving || Boolean(actor.walking);
            const resolvedSprite =
              actor.id === 'founder' ? getOutfitDef(getActiveOutfitId()).spriteId : actor.id;
            drawPixelSprite(
              ctx,
              spritesRef.current,
              resolvedSprite,
              cur.x,
              cur.y,
              actor.facing === 'right' ? 0 : 1,
              isWalking ? walkFrame : 0,
              '#38bdf8'
            );
            if (actor.emote) {
              drawEmoteBubble(ctx, cur.x, cur.y - 76, actor.emote, now);
            }
          });

          drawWeatherAndLightingOverlay(ctx, beat.timeOfDayMinutes, now, {
            isOutdoors: beat.scene === 'festival_plaza' || beat.scene.startsWith('street_'),
            forceRain: beat.rain,
            forceFireflies: beat.fireflies,
          });
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [beat, gameState]);

  const handleAdvance = React.useCallback(() => {
    ensureAudioUnlocked();
    if (!scene || !beat) return;
    if (!isDoneTyping) {
      setVisibleChars(fullText.length);
      return;
    }
    if (beatIdx + 1 < scene.beats.length) {
      setBeatIdx((i) => i + 1);
    } else {
      posRef.current = {};
      onFinish();
    }
  }, [beat, beatIdx, fullText.length, isDoneTyping, onFinish, scene]);

  React.useEffect(() => {
    if (!scene) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape') {
        posRef.current = {};
        onFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAdvance, onFinish, scene]);

  React.useEffect(() => {
    if (!scene || !beat || !autoPlay || !isDoneTyping) return;
    const t = window.setTimeout(() => {
      handleAdvance();
    }, 2200);
    return () => window.clearTimeout(t);
  }, [autoPlay, beat, handleAdvance, isDoneTyping, scene]);

  if (!scene || !beat) return null;

  return (
    <div
      onClick={handleAdvance}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col justify-between bg-black"
    >
      {/* Top Cinema Letterbox Bar */}
      <div className="flex h-12 shrink-0 items-center justify-between px-6">
        <div className="flex items-center gap-2 text-xs">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span className="font-pixel text-[11px] text-amber-300">{scene.chapterTag}</span>
          <span className="hidden text-slate-300 sm:inline">· {scene.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAutoPlay((v) => !v);
            }}
            className={`flex items-center gap-1 px-3 py-1 text-[11px] font-bold cursor-pointer ${
              autoPlay ? 'pixel-btn-amber' : 'pixel-btn text-cyan-200'
            }`}
          >
            {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{autoPlay ? '自动播放中' : '自动播放'}</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              posRef.current = {};
              onFinish();
            }}
            className="pixel-btn flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
          >
            <FastForward className="h-3 w-3" />
            <span>跳过剧情 (ESC)</span>
          </button>
        </div>
      </div>

      {/* Live In-World Choreographed Pixel Canvas Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#060913]">
        <canvas
          ref={canvasRef}
          width={RPG_W}
          height={RPG_H}
          className="pixelated h-full w-full object-contain"
        />
      </div>

      {/* Bottom Cinema Letterbox Typewriter Dialogue */}
      <div className="shrink-0 bg-black px-4 py-3.5">
        <div className="pixel-panel-cyan mx-auto min-h-[112px] max-w-4xl p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 px-2 py-0.5 text-xs font-black text-slate-950">
                {beat.speakerName}
              </span>
              <span className="text-xs text-cyan-200/80">{beat.speakerRole}</span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {beatIdx + 1} / {scene.beats.length}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-100 sm:text-base">
            {fullText.slice(0, visibleChars)}
            {!isDoneTyping && (
              <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-cyan-300" />
            )}
          </p>

          <div className="mt-1.5 text-right font-mono text-[11px] text-amber-300">
            {isDoneTyping ? '▼ 点击屏幕或按 Space 继续' : '点击立即显示全文'}
          </div>
        </div>
      </div>
    </div>
  );
};
