import React from 'react';
import { CheckCircle2, Clapperboard, Eye, Pause, Play, ShieldAlert, XCircle } from 'lucide-react';
import {
  computeVideoFrameMetrics,
  VIDEO_FAKE_DRILLS,
  VIDEO_SCENE_SPECS,
  type VideoSceneId,
} from '@/engine/ai/videoWorldSim';
import { pixelSfx } from '@/engine/audio/pixelSfx';

export const VideoWorldLabPanel: React.FC = () => {
  const [sceneId, setSceneId] = React.useState<VideoSceneId>('water_pour');
  const [consistency, setConsistency] = React.useState<number>(0.32);
  const [frameIdx, setFrameIdx] = React.useState<number>(0);
  const [playing, setPlaying] = React.useState<boolean>(true);
  const [showPatchGrid, setShowPatchGrid] = React.useState<boolean>(true);
  const [pickedByDrill, setPickedByDrill] = React.useState<Record<string, number>>({});
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const spec = VIDEO_SCENE_SPECS.find((s) => s.id === sceneId) ?? VIDEO_SCENE_SPECS[0];
  const metrics = computeVideoFrameMetrics(sceneId, frameIdx, consistency);

  React.useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setFrameIdx((f) => (f + 1) % 8);
    }, 320);
    return () => window.clearInterval(timer);
  }, [playing]);

  // Render live 8-frame DiT Spacetime simulation on Canvas
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const m = computeVideoFrameMetrics(sceneId, frameIdx, consistency);
    const drift = m.morphOffset;
    const unstable = consistency < 0.65;

    // Dark studio backdrop
    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, W, H);

    // Subtle tabletop / floor
    ctx.fillStyle = '#141c33';
    ctx.fillRect(0, H - 56, W, 56);
    ctx.fillStyle = '#253152';
    ctx.fillRect(0, H - 56, W, 3);

    if (sceneId === 'water_pour') {
      // Pitcher pouring from upper-left
      ctx.save();
      ctx.translate(145 + drift * 0.35, 62);
      ctx.rotate(-0.45 + drift * 0.015);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-26, -16, 48, 32);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-18, -6, 34, 16);
      ctx.restore();

      // Glass cup on table
      const cupX = 210 + (unstable ? drift * 0.5 : 0);
      const cupY = 122;
      const cupW = 62;
      const cupH = 74;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(cupX, cupY, cupW, cupH);

      // Liquid inside cup
      const fillH = Math.round(cupH * m.waterLevelRatio);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.fillRect(cupX + 2, cupY + cupH - fillH, cupW - 4, fillH - 2);

      // Pouring stream (breaks & floats sideways when consistency is low!)
      ctx.fillStyle = '#7dd3fc';
      for (let seg = 0; seg < 6; seg++) {
        const sy = 76 + seg * 16;
        const sx = 180 + seg * 9 + (unstable ? Math.sin(frameIdx + seg) * drift * 1.4 : 0);
        if (unstable && seg === 2) continue; // broken floating water glitch!
        ctx.fillRect(sx, sy, 8, 15);
      }
      if (unstable) {
        ctx.fillStyle = '#fda4af';
        ctx.font = 'bold 10px "FusionPixelZH", monospace';
        ctx.fillText('⚠ 流体断裂 / 反重力悬空破绽', 292, 92);
      }
    } else if (sceneId === 'hand_coffee') {
      // Ceramic mug
      const mugX = 205;
      const mugY = 104;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(mugX, mugY, 64, 78);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.strokeRect(mugX + 62, mugY + 16, 18, 38);
      // Warm steam
      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.fillRect(mugX + 18, mugY - 18 - (frameIdx % 3) * 4, 4, 14);
      ctx.fillRect(mugX + 38, mugY - 24 - ((frameIdx + 1) % 3) * 4, 4, 16);

      // Palm + Dynamic fingers (morphs between 4/5/6 fingers when temporal consistency is low!)
      ctx.fillStyle = '#fdba74';
      ctx.fillRect(mugX - 42, mugY + 22, 42, 46);
      for (let fi = 0; fi < m.fingerCount; fi++) {
        const fy = mugY + 14 + fi * 11 + (unstable ? Math.sin(frameIdx + fi) * 3.5 : 0);
        const fLen = 30 + (unstable && fi === m.fingerCount - 1 ? Math.abs(drift) * 1.4 : 0);
        ctx.fillStyle = fi >= 5 ? '#fb7185' : '#fed7aa';
        ctx.fillRect(mugX - 6, fy, fLen, 8);
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 1;
        ctx.strokeRect(mugX - 6, fy, fLen, 8);
      }

      ctx.font = 'bold 11px "FusionPixelZH", monospace';
      ctx.fillStyle = m.fingerCount === 5 ? '#34d399' : '#fb7185';
      ctx.fillText(
        m.fingerCount === 5
          ? '✓ 当前帧：5 根手指结构稳定'
          : `⚠ 穿模破绽：当前帧手指异变为 ${m.fingerCount} 根！`,
        298,
        118
      );
    } else {
      // Night street neon signboard (text melts/scrambles when consistency is low)
      const panX = 110 + frameIdx * 10;
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(panX, 54, 178, 56);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.strokeRect(panX, 54, 178, 56);

      const garbled = ['算#智■拉面', '筭力拉@麺', '智算#拉面', '算力口■面'];
      const signText = consistency >= 0.7 ? '智算深夜拉面' : garbled[frameIdx % garbled.length];
      ctx.font = 'bold 20px "FusionPixelZH", sans-serif';
      ctx.fillStyle = consistency >= 0.7 ? '#f0abfc' : '#fb7185';
      ctx.fillText(signText, panX + 20 + (unstable ? drift * 0.45 : 0), 89);

      // Street reflection below
      ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
      ctx.fillRect(panX + (unstable ? -drift * 2.2 : 0), H - 44, 170, 14);
      if (unstable) {
        ctx.font = 'bold 10px "FusionPixelZH", monospace';
        ctx.fillStyle = '#fda4af';
        ctx.fillText('⚠ 招牌汉字逐帧乱码 + 倒影错位', 18, 152);
      }
    }

    // Optional DiT Spacetime Patch Grid Overlay!
    if (showPatchGrid) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }
    }

    // Top HUD telemetry bar on Canvas
    ctx.fillStyle = 'rgba(8, 12, 24, 0.88)';
    ctx.fillRect(8, 8, W - 16, 22);
    ctx.font = 'bold 10px "FusionPixelZH", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`FRAME ${frameIdx + 1}/8`, 14, 22);
    ctx.fillStyle = m.physicsScore >= 75 ? '#34d399' : '#fb7185';
    ctx.fillText(`物理一致性 ${m.physicsScore}/100`, 108, 22);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`3D 时空切片 ${m.spacetimePatchesCount} Patches`, 246, 22);
  }, [sceneId, frameIdx, consistency, showPatchGrid]);

  const solvedDrills = VIDEO_FAKE_DRILLS.filter(
    (d) => pickedByDrill[d.id] === d.correctIdx
  ).length;

  return (
    <div className="space-y-4">
      <div className="border-2 border-violet-500/45 bg-violet-950/20 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-black text-violet-200">
              <Clapperboard className="h-4 w-4 text-violet-300" />
              AI 视频生成 (DiT 时空切片) & 物理世界模型显微镜
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              AI 生成视频并不是“把照片一张张画出来拼成 PPT”，而是先通过 <strong className="text-cyan-300">3D VAE 把时间和画面压缩成时空方块 (Spacetime Patches)</strong>，再由 DiT 全局注意力统一去噪！拉动下方滑杆，亲眼看时间注意力强弱如何决定物理穿模！
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                pixelSfx.voiceBlip(540);
                setPlaying((p) => !p);
              }}
              className="pixel-btn-cyan flex items-center gap-1 px-2.5 py-1.5 text-xs font-black cursor-pointer"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playing ? '暂停逐帧看' : '继续循环'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                pixelSfx.voiceBlip(480);
                setShowPatchGrid((v) => !v);
              }}
              className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{showPatchGrid ? '隐藏 Patch 网格' : '显示时空切片网格'}</span>
            </button>
          </div>
        </div>

        {/* 3 Scenario Selector */}
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {VIDEO_SCENE_SPECS.map((s) => {
            const active = s.id === sceneId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  pixelSfx.voiceBlip(560);
                  setSceneId(s.id);
                }}
                className={`border-2 p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-amber-300 bg-slate-900'
                    : 'border-slate-700 bg-slate-950/75 hover:border-slate-500'
                }`}
              >
                <div className="text-xs font-black text-white">{s.title}</div>
                <div
                  className="mt-1 inline-block px-1.5 py-0.5 text-[10px] font-black text-slate-950"
                  style={{ backgroundColor: s.accent }}
                >
                  {s.badge}
                </div>
              </button>
            );
          })}
        </div>

        {/* Temporal Consistency Control Slider + 8-Frame Stepper */}
        <div className="mt-3 border border-slate-700 bg-slate-950/90 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-black text-amber-300">
              🎚️ DiT 时间注意力锁定度 (Temporal Consistency)：{Math.round(consistency * 100)}%
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              穿模风险：<strong className={metrics.artifactRiskPct > 35 ? 'text-rose-400' : 'text-emerald-400'}>{metrics.artifactRiskPct}%</strong>
            </span>
          </div>
          <input
            type="range"
            min={0.15}
            max={1}
            step={0.05}
            value={consistency}
            onChange={(e) => setConsistency(Number(e.target.value))}
            className="mt-1.5 w-full accent-cyan-400"
          />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>← 0.15 早期帧间失忆（穿模/6根手指/招牌变外星字）</span>
            <span>1.00 世界模型物理锁定（流畅连贯） →</span>
          </div>

          <div className="mt-2.5 flex items-center gap-1">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIdx(i);
                }}
                className={`flex-1 border py-1 font-mono text-[10px] font-black cursor-pointer ${
                  frameIdx === i
                    ? 'border-cyan-300 bg-cyan-500/30 text-white'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                F{i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Canvas + Principle Explanations */}
        <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_1fr]">
          <div className="border-2 border-slate-700 bg-[#070b18] p-2">
            <canvas
              ref={canvasRef}
              width={512}
              height={224}
              className="w-full rounded border border-slate-800"
            />
          </div>
          <div className="flex flex-col justify-between space-y-2.5 border-2 border-slate-700 bg-slate-950/85 p-3">
            <div>
              <div className="text-[11px] font-black text-amber-300">💬 为什么会这样？</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{spec.plainPrinciple}</p>
            </div>
            <div className="border-t border-slate-800 pt-2">
              <div className="text-[11px] font-black text-rose-300">🔍 肉眼识破假视频口诀</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {spec.glitchExplanation}
              </p>
            </div>
            <div className="border-t border-slate-800 pt-2 text-[10px] text-cyan-300">
              🌍 现实代表技术：{spec.realModelRefs}
            </div>
          </div>
        </div>
      </div>

      {/* 3-Question Fake Video Detection Drills */}
      <div className="border-2 border-cyan-500/45 bg-slate-950/90 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-black text-cyan-300">
            <ShieldAlert className="h-4 w-4" />
            👁️ 5 秒识破 AI 假视频（防谣言 / 防名人带货坑）实战演练
          </div>
          <span className="border border-emerald-500/40 bg-emerald-950/50 px-2 py-0.5 text-[11px] font-black text-emerald-300">
            已鉴伪 {solvedDrills} / {VIDEO_FAKE_DRILLS.length}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {VIDEO_FAKE_DRILLS.map((d, idx) => {
            const picked = pickedByDrill[d.id];
            const answered = picked !== undefined;
            const isRight = picked === d.correctIdx;
            return (
              <div key={d.id} className="border border-slate-700 bg-slate-900/90 p-3">
                <div className="text-[11px] font-black text-amber-300">
                  鉴伪题 #{idx + 1} · 观察提示：{d.clue}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-100">{d.headline}</p>
                <div className="mt-2 grid gap-1.5">
                  {d.options.map((opt, oi) => {
                    let cls = 'border-slate-700 bg-slate-950 text-slate-200 hover:border-cyan-400';
                    if (answered) {
                      if (oi === d.correctIdx) cls = 'border-emerald-400 bg-emerald-950/70 text-emerald-200';
                      else if (oi === picked) cls = 'border-rose-400 bg-rose-950/70 text-rose-200';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setPickedByDrill((prev) => ({ ...prev, [d.id]: oi }));
                          if (oi === d.correctIdx) pixelSfx.coin();
                          else pixelSfx.error();
                        }}
                        className={`flex items-start gap-2 border px-2.5 py-2 text-left text-[11px] font-bold transition cursor-pointer ${cls}`}
                      >
                        <span className="shrink-0 font-mono">{String.fromCharCode(65 + oi)}.</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div
                    className={`mt-2 flex items-start gap-1.5 border p-2 text-[11px] leading-relaxed ${
                      isRight
                        ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                        : 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                    }`}
                  >
                    {isRight ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                    )}
                    <span>{d.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
