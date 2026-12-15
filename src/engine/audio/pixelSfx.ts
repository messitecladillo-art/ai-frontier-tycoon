/**
 * Zero-dependency procedural 8-bit Chiptune Web Audio Synthesizer for Pixel RPG feel.
 * Gracefully no-ops in non-browser environments (Node/Vitest) or when muted.
 */

let audioCtx: AudioContext | null = null;
let sfxMuted = false;

export function setSfxMuted(muted: boolean): void {
  sfxMuted = muted;
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

function getCtx(): AudioContext | null {
  if (sfxMuted || typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'square',
  gainPeak = 0.06,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export const pixelSfx = {
  step: () => {
    playTone(170 + Math.random() * 25, 0.04, 'triangle', 0.03);
  },
  door: () => {
    playTone(392, 0.07, 'square', 0.045, 0);
    playTone(523.25, 0.1, 'square', 0.05, 0.06);
  },
  coin: () => {
    playTone(987.77, 0.07, 'square', 0.055, 0);
    playTone(1318.51, 0.16, 'square', 0.055, 0.065);
  },
  error: () => {
    playTone(190, 0.12, 'sawtooth', 0.05, 0);
    playTone(140, 0.16, 'sawtooth', 0.05, 0.1);
  },
  levelUp: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => playTone(n, 0.11, 'square', 0.055, idx * 0.075));
  },
  trainPulse: () => {
    playTone(320 + Math.random() * 140, 0.035, 'triangle', 0.025);
  },
};
