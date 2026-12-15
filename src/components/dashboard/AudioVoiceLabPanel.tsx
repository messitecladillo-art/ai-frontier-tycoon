import React from 'react';
import { AudioWaveform, CheckCircle2, ShieldAlert, Volume2, XCircle } from 'lucide-react';
import {
  generateVoiceSpectrogram,
  VOICE_PROFILES,
  VOICE_SCAM_DRILLS,
  type VoiceProfileId,
} from '@/engine/ai/audioVoiceSim';
import { pixelSfx } from '@/engine/audio/pixelSfx';

function colorForEnergy(val: number, accentHex: string): string {
  // Thermal spectrogram palette: deep midnight -> violet/cyan -> bright amber/white
  if (val < 0.08) return '#070b18';
  if (val < 0.28) return '#1e1b4b';
  if (val < 0.5) return '#0e7490';
  if (val < 0.72) return accentHex;
  if (val < 0.88) return '#facc15';
  return '#fefce8';
}

export const AudioVoiceLabPanel: React.FC = () => {
  const [profileId, setProfileId] = React.useState<VoiceProfileId>('human_natural');
  const [playing, setPlaying] = React.useState(false);
  const [phase, setPhase] = React.useState(0);
  const [pickedByDrill, setPickedByDrill] = React.useState<Record<string, number>>({});
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const profile = VOICE_PROFILES.find((p) => p.id === profileId) ?? VOICE_PROFILES[0];

  // Gentle live scanning animation while playing preview
  React.useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPhase((p) => p + 0.35);
    }, 90);
    const stopTimer = window.setTimeout(() => setPlaying(false), 1650);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stopTimer);
    };
  }, [playing]);

  // Render real-time Waveform + Mel-Spectrogram Heatmap onto Canvas
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const spec = generateVoiceSpectrogram(profileId, 72, 24, phase);

    // Clear dark CRT acoustic analyzer backdrop
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, W, H);

    // Top Strip: Time-Domain Sound Waveform (y = 6..62)
    const waveTop = 8;
    const waveH = 54;
    const waveMid = waveTop + waveH / 2;
    ctx.fillStyle = '#0b1124';
    ctx.fillRect(8, waveTop, W - 16, waveH);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, waveMid);
    ctx.lineTo(W - 8, waveMid);
    ctx.stroke();

    ctx.strokeStyle = profile.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const stepX = (W - 24) / Math.max(1, spec.cols - 1);
    for (let c = 0; c < spec.cols; c++) {
      const x = 12 + c * stepX;
      const y = waveMid - spec.waveform[c] * (waveH * 0.44);
      if (c === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.font = 'bold 10px "FusionPixelZH", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('时域声波波形 (Waveform)', 14, waveTop + 13);
    ctx.fillStyle = profile.accent;
    ctx.fillText(profile.sampleRateLabel, W - 155, waveTop + 13);

    // Bottom Area: Mel-Spectrogram Heatmap (y = 70..220)
    const mapX = 12;
    const mapY = 72;
    const mapW = W - 24;
    const mapH = H - mapY - 18;
    const cellW = mapW / spec.cols;
    const cellH = mapH / spec.rows;

    for (let c = 0; c < spec.cols; c++) {
      for (let r = 0; r < spec.rows; r++) {
        const val = spec.energy[c * spec.rows + r];
        // Flip Y so low frequencies are at bottom, high frequencies at top
        const py = mapY + (spec.rows - 1 - r) * cellH;
        ctx.fillStyle = colorForEnergy(val, profile.accent);
        ctx.fillRect(mapX + c * cellW, py, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Highlight high-frequency cutoff line if below 0.85!
    if (profile.highFreqCutoffRatio < 0.85) {
      const cutY = mapY + (1 - profile.highFreqCutoffRatio) * mapH;
      ctx.strokeStyle = '#fb7185';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mapX, cutY);
      ctx.lineTo(mapX + mapW, cutY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(mapX + 6, Math.max(mapY + 2, cutY - 16), 218, 15);
      ctx.fillStyle = '#fda4af';
      ctx.fillText('⚠ 高频截断线：克隆/窄带语音常见断层', mapX + 10, Math.max(mapY + 13, cutY - 5));
    }

    // Axis legends
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 9px "FusionPixelZH", monospace';
    ctx.fillText('高频 16kHz (齿音/气音)', mapX + 4, mapY + 11);
    ctx.fillText('低频 100Hz (基频/共振峰 F1-F2)', mapX + 4, mapY + mapH - 4);
    ctx.fillStyle = '#64748b';
    ctx.fillText('时间轴 (梅尔频谱 Mel-Spectrogram · 亮色 = 能量强)', mapX, H - 5);
  }, [profileId, profile, phase]);

  // Synthesize brief illustrative Web Audio harmonic demonstration matching the selected profile
  const playAcousticDemo = () => {
    setPlaying(true);
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        pixelSfx.voiceBlip(560);
        return;
      }
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      profile.demoPitchHz.forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        // Human / Omni gets warmer triangle wave; clone/scam gets buzzier sawtooth/square timbre
        osc.type =
          profile.id === 'human_natural'
            ? 'triangle'
            : profile.id === 'realtime_omni'
            ? 'sine'
            : profile.id === 'clone_3sec'
            ? 'sawtooth'
            : 'square';

        const t0 = now + idx * 0.24;
        const dur = profile.id === 'human_natural' ? 0.2 : 0.23;
        osc.frequency.setValueAtTime(hz, t0);
        if (profile.id === 'human_natural' || profile.id === 'realtime_omni') {
          osc.frequency.exponentialRampToValueAtTime(hz * 1.04, t0 + dur * 0.6);
        }

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(
          profile.id === 'scam_noisy'
            ? 900
            : profile.id === 'clone_3sec'
            ? 1400
            : 3200,
          t0
        );

        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.06, t0 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      });
      window.setTimeout(() => {
        ctx.close().catch(() => {});
      }, 1700);
    } catch {
      pixelSfx.voiceBlip(560);
    }
  };

  const correctCount = VOICE_SCAM_DRILLS.filter(
    (d) => pickedByDrill[d.id] === d.correctIdx
  ).length;

  return (
    <div className="space-y-4">
      <div className="border-2 border-rose-500/45 bg-rose-950/20 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-black text-rose-200">
              <AudioWaveform className="h-4 w-4 text-rose-300" />
              多模态 AI 语音实验室 & 3 秒声音克隆反诈实战台
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              AI 是怎么“听懂”和“克隆”人声的？它先将声波切成<strong className="text-cyan-300">梅尔频谱图（把声音画成热力画）</strong>或<strong className="text-amber-300">离散 Audio Token</strong>，再用声码器还原。切换下方 4 种声学样本，肉眼看穿 3 秒 AI 克隆声音的高频断层！
            </p>
          </div>
          <button
            type="button"
            onClick={playAcousticDemo}
            className="pixel-btn-cyan flex items-center gap-1.5 px-3 py-2 text-xs font-black text-white cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
            {playing ? '正在合成声学特征…' : '🔊 试听频谱音色对比'}
          </button>
        </div>

        {/* 4 Acoustic Profile Switcher */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {VOICE_PROFILES.map((p) => {
            const active = p.id === profileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  pixelSfx.voiceBlip(560);
                  setProfileId(p.id);
                }}
                className={`border-2 p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-amber-300 bg-slate-900 shadow-[0_0_0_1px_rgba(251,191,36,0.4)]'
                    : 'border-slate-700 bg-slate-950/75 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black text-white">{p.name}</span>
                </div>
                <div
                  className="mt-1 inline-block px-1.5 py-0.5 text-[10px] font-black text-slate-950"
                  style={{ backgroundColor: p.accent }}
                >
                  {p.badge}
                </div>
              </button>
            );
          })}
        </div>

        {/* Canvas Spectrogram + Explanations */}
        <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_1fr]">
          <div className="border-2 border-slate-700 bg-[#050814] p-2">
            <canvas
              ref={canvasRef}
              width={540}
              height={226}
              className="w-full rounded border border-slate-800"
            />
          </div>
          <div className="flex flex-col justify-between space-y-2.5 border-2 border-slate-700 bg-slate-950/85 p-3">
            <div>
              <div className="text-[11px] font-black text-amber-300">💬 30 秒生活人话解读</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{profile.plainSummary}</p>
            </div>
            <div className="border-t border-slate-800 pt-2">
              <div className="text-[11px] font-black text-cyan-300">⚙️ 底层声学与 AI 原理</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {profile.technicalMechanism}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {profile.clueTags.map((tag) => (
                <span
                  key={tag}
                  className="border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-200"
                >
                  ◆ {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Scenario Family Anti-Voice-Cloning Drill */}
      <div className="border-2 border-amber-500/45 bg-slate-950/90 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-black text-amber-300">
            <ShieldAlert className="h-4 w-4" />
            🛡️ 听声辨真伪 · 家人防 AI 语音/换脸诈骗 4 关实战
          </div>
          <span className="border border-emerald-500/40 bg-emerald-950/50 px-2 py-0.5 text-[11px] font-black text-emerald-300">
            已通关 {correctCount} / {VOICE_SCAM_DRILLS.length}
          </span>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {VOICE_SCAM_DRILLS.map((drill, idx) => {
            const picked = pickedByDrill[drill.id];
            const answered = picked !== undefined;
            const isCorrect = picked === drill.correctIdx;
            return (
              <div
                key={drill.id}
                className="flex flex-col justify-between border border-slate-700 bg-slate-900/90 p-3"
              >
                <div>
                  <div className="text-[11px] font-black text-cyan-300">
                    场景 #{idx + 1} · 可疑线索：{drill.suspiciousClue}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-100">{drill.scenario}</p>
                  <div className="mt-2.5 space-y-1.5">
                    {drill.options.map((opt, oi) => {
                      const isPicked = picked === oi;
                      const isRightOpt = oi === drill.correctIdx;
                      let cls =
                        'border-slate-700 bg-slate-950 text-slate-200 hover:border-cyan-400';
                      if (answered) {
                        if (isRightOpt) {
                          cls = 'border-emerald-400 bg-emerald-950/70 text-emerald-200';
                        } else if (isPicked) {
                          cls = 'border-rose-400 bg-rose-950/70 text-rose-200';
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setPickedByDrill((prev) => ({ ...prev, [drill.id]: oi }));
                            if (oi === drill.correctIdx) pixelSfx.coin();
                            else pixelSfx.error();
                          }}
                          className={`flex w-full items-start gap-2 border px-2.5 py-2 text-left text-[11px] font-bold transition cursor-pointer ${cls}`}
                        >
                          <span className="mt-0.5 shrink-0 font-mono">
                            {String.fromCharCode(65 + oi)}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {answered && (
                  <div
                    className={`mt-2.5 flex items-start gap-1.5 border p-2 text-[11px] leading-relaxed ${
                      isCorrect
                        ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                        : 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                    )}
                    <span>{drill.explanation}</span>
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
