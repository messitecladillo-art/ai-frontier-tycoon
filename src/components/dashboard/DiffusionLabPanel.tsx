import React from 'react';
import { Palette, Play, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import {
  computeDiffusionSchedule,
  DIFFUSION_PRESET_ARTS,
  renderDiffusionStepToCanvas,
} from '@/engine/ai/diffusionSim';
import { withBase } from '@/engine/world/assetUrl';

const CANVAS_W = 320;
const CANVAS_H = 180;

export const DiffusionLabPanel: React.FC = () => {
  const [presetId, setPresetId] = React.useState(DIFFUSION_PRESET_ARTS[0].id);
  const [step, setStep] = React.useState(0);
  const [cfgScale, setCfgScale] = React.useState(7.5);
  const [seed, setSeed] = React.useState(42);
  const [playing, setPlaying] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const cleanDataRef = React.useRef<ImageData | null>(null);
  const [artReady, setArtReady] = React.useState(false);

  const preset =
    DIFFUSION_PRESET_ARTS.find((p) => p.id === presetId) ?? DIFFUSION_PRESET_ARTS[0];
  const metrics = React.useMemo(() => computeDiffusionSchedule(step, 50, cfgScale), [step, cfgScale]);

  // Load selected pixel scene and cache its 320x180 clean RGBA pixels
  React.useEffect(() => {
    setArtReady(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = withBase(preset.sceneSrc);
    img.onload = () => {
      const off = document.createElement('canvas');
      off.width = CANVAS_W;
      off.height = CANVAS_H;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
      cleanDataRef.current = octx.getImageData(0, 0, CANVAS_W, CANVAS_H);
      setArtReady(true);
    };
  }, [preset.sceneSrc]);

  // Render exact DDPM denoising pixel frame whenever step / cfg / seed / art changes
  React.useEffect(() => {
    if (!artReady || !cleanDataRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    renderDiffusionStepToCanvas(ctx, cleanDataRef.current, metrics, seed);
  }, [artReady, metrics, seed]);

  // Smooth 50-step live denoising animation
  React.useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStep((prev) => {
        if (prev >= 50) {
          setPlaying(false);
          return 50;
        }
        return prev + 1;
      });
    }, 75);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
      <div className="pixel-panel-dark space-y-2 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-black text-amber-300">
            <Palette className="h-4 w-4 text-pink-400" />
            🎨 AI 画图 / 生视频底层揭秘：Diffusion 扩散去噪显微镜
          </span>
          <span className="font-mono text-[10px] text-cyan-300">
            x_t = √ᾱ_t · x_0 + √(1-ᾱ_t) · ε
          </span>
        </div>
        <p className="leading-relaxed text-slate-300">
          Midjourney、Sora、可灵和 Nano Banana 并不是“从网上拼贴素材”——它们从一团纯雪花高斯噪点出发，对照你的提示词，通过几十步<strong>反向去噪 (Denoising)</strong> 把潜空间里的像素一步步雕刻显影！
        </p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {DIFFUSION_PRESET_ARTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setPresetId(item.id);
                setStep(0);
              }}
              className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                presetId === item.id ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Diffusion Pixel Viewport */}
      <div className="pixel-panel-cyan space-y-2.5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-mono text-cyan-200">Prompt: “{preset.prompt}”</span>
          <span className="font-mono font-black text-amber-300">
            Step {metrics.step} / {metrics.totalSteps} ({metrics.progressPct}%)
          </span>
        </div>

        <div className="relative overflow-hidden border-2 border-slate-700 bg-[#060913]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="pixelated block w-full"
          />
          {!artReady && (
            <div className="absolute inset-0 flex items-center justify-center text-cyan-300">
              正在初始化高斯噪声潜空间...
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-emerald-300">{metrics.stageLabel}</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (step >= 50) setStep(0);
                setPlaying((v) => !v);
              }}
              className="pixel-btn-emerald flex items-center gap-1 px-3 py-1.5 text-xs font-black cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{playing ? '暂停去噪' : '▶ 播放 50 步实时显影'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStep(0);
                setSeed((s) => s + 17);
              }}
              className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 换随机种子 (Seed #{seed})
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Controls: Denoising Steps + CFG Guidance Scale */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="pixel-panel-dark space-y-2 p-3">
          <div className="flex justify-between">
            <span className="flex items-center gap-1 font-bold text-white">
              <Sliders className="h-3.5 w-3.5 text-cyan-400" /> 去噪步数 (Denoising Steps)
            </span>
            <span className="font-mono font-black text-cyan-300">{step} / 50</span>
          </div>
          <input
            type="range"
            min={0}
            max={50}
            step={1}
            value={step}
            onChange={(e) => {
              setPlaying(false);
              setStep(Number(e.target.value));
            }}
            className="lab-slider w-full"
          />
          <div className="flex justify-between font-mono text-[10px] text-slate-400">
            <span>信号权重 √ᾱ={(metrics.signalWeight * 100).toFixed(0)}%</span>
            <span>剩余噪声 √(1-ᾱ)={(metrics.noiseWeight * 100).toFixed(0)}%</span>
          </div>
        </div>

        <div className="pixel-panel-dark space-y-2 p-3">
          <div className="flex justify-between">
            <span className="flex items-center gap-1 font-bold text-white">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> CFG 提示词听话度
            </span>
            <span className="font-mono font-black text-amber-300">{cfgScale.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={1.0}
            max={16.0}
            step={0.5}
            value={cfgScale}
            onChange={(e) => setCfgScale(Number(e.target.value))}
            className="lab-slider w-full"
          />
          <div className="text-[10px] leading-snug text-amber-100">{metrics.cfgDiagnosis}</div>
        </div>
      </div>
    </div>
  );
};
