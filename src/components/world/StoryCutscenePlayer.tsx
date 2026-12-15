import React from 'react';
import { FastForward, Sparkles } from 'lucide-react';
import { ensureAudioUnlocked, pixelSfx, setBgmTrack } from '@/engine/audio/pixelSfx';
import { STORY_CUTSCENES } from '@/engine/game/storyData';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface StoryCutscenePlayerProps {
  cutsceneId: string | null;
  onFinish: () => void;
}

export const StoryCutscenePlayer: React.FC<StoryCutscenePlayerProps> = ({
  cutsceneId,
  onFinish,
}) => {
  const scene = cutsceneId ? STORY_CUTSCENES[cutsceneId] : null;
  const [beatIdx, setBeatIdx] = React.useState(0);
  const [visibleChars, setVisibleChars] = React.useState(0);

  React.useEffect(() => {
    setBeatIdx(0);
    setVisibleChars(0);
    if (cutsceneId) {
      setBgmTrack('piano');
    }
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
      if (idx % 3 === 0) {
        pixelSfx.voiceBlip(beat.voicePitchHz ?? 400);
      }
      if (idx >= beat.text.length) {
        window.clearInterval(timer);
      }
    }, 34);
    return () => window.clearInterval(timer);
  }, [beat]);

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
        onFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAdvance, onFinish, scene]);

  if (!scene || !beat) return null;

  const moodBg: Record<typeof beat.mood, string> = {
    rainy_room: 'from-[#090d1f] via-[#171b36] to-[#1e1a2e]',
    garage_glow: 'from-[#061514] via-[#0e2624] to-[#132036]',
    dawn_rooftop: 'from-[#1a2245] via-[#4a3763] to-[#c97e62]',
    starry_arena: 'from-[#130f2e] via-[#3a224f] to-[#b5664c]',
  };

  return (
    <div
      onClick={handleAdvance}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col justify-between bg-black"
    >
      {/* Top Cinema Letterbox Bar */}
      <div className="flex h-14 items-center justify-between px-6">
        <div className="flex items-center gap-2 text-xs">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span className="font-pixel text-[11px] text-amber-300">{scene.chapterTag}</span>
          <span className="hidden text-slate-400 sm:inline">· {scene.title}</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFinish();
          }}
          className="pixel-btn flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
        >
          <FastForward className="h-3 w-3" />
          <span>跳过剧情 (ESC)</span>
        </button>
      </div>

      {/* Atmospheric Center Pixel Stage */}
      <div
        className={`relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center overflow-hidden border-y-2 border-slate-800 bg-gradient-to-b px-6 ${moodBg[beat.mood]}`}
      >
        {/* Ambient stars / rain visual texture */}
        <div className="pointer-events-none absolute inset-0 opacity-30">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className="absolute bg-amber-200"
              style={{
                width: beat.mood === 'rainy_room' ? '1px' : '3px',
                height: beat.mood === 'rainy_room' ? '16px' : '3px',
                left: `${(i * 19 + 7) % 94}%`,
                top: `${(i * 23 + 9) % 80}%`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 mb-5 text-center">
          <div className="text-xl font-black tracking-wide text-white sm:text-2xl">
            {scene.title}
          </div>
          <div className="mt-1 text-xs text-slate-300/80">{scene.subtitle}</div>
        </div>

        {/* Animated Pixel Characters Stage */}
        <div className="relative z-10 flex items-end justify-center gap-10 py-6">
          <div className="relative flex flex-col items-center">
            {beat.sprite === 'founder' && beat.emote && (
              <span className="animate-pixel-bob mb-1 border-2 border-amber-300 bg-slate-950 px-2 py-0.5 text-xs font-black text-amber-300">
                {beat.emote}
              </span>
            )}
            <PixelSpritePortrait character="founder" size={84} animateWalk={beat.sprite === 'founder'} />
          </div>

          <div className="relative flex flex-col items-center">
            {beat.sprite === 'agent_bot' && beat.emote && (
              <span className="animate-pixel-bob mb-1 border-2 border-cyan-300 bg-slate-950 px-2 py-0.5 text-xs font-black text-cyan-300">
                {beat.emote}
              </span>
            )}
            <PixelSpritePortrait
              character="agent_bot"
              size={84}
              animateWalk={beat.sprite === 'agent_bot'}
              facing="left"
            />
          </div>

          {beat.sprite && beat.sprite !== 'founder' && beat.sprite !== 'agent_bot' && (
            <div className="relative flex flex-col items-center">
              {beat.emote && (
                <span className="animate-pixel-bob mb-1 border-2 border-emerald-300 bg-slate-950 px-2 py-0.5 text-xs font-black text-emerald-300">
                  {beat.emote}
                </span>
              )}
              <PixelSpritePortrait character={beat.sprite} size={84} animateWalk facing="left" />
            </div>
          )}
        </div>
      </div>

      {/* Bottom To-the-Moon Typewriter Narrative Box */}
      <div className="mx-auto w-full max-w-4xl px-4 py-5">
        <div className="pixel-panel-cyan relative min-h-[126px] p-4">
          <div className="mb-2 flex items-center justify-between">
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
            {!isDoneTyping && <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-cyan-300" />}
          </p>

          <div className="mt-2 text-right font-mono text-[11px] text-amber-300">
            {isDoneTyping ? '▼ 点击屏幕或按 Space 继续' : '点击立即显示全文'}
          </div>
        </div>
      </div>
    </div>
  );
};
