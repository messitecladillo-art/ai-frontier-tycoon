// Procedural Web Audio API Engine:
// - Cozy 8-bit / 16-bit SFX (footsteps, voice blips, heart-up, sleep chime, coin, door)
// - Adaptive BGM tracks:
//   1. 'piano' (To the Moon inspired warm electric-piano arpeggio in D major / B minor)
//   2. 'town'  (Stardew Valley inspired cozy sunlit marimba/flute pentatonic breeze)
//   3. 'lab'   (Soft lo-fi synth arpeggio for Exchange & CS336 Labs)

export type BgmTrackId = 'none' | 'piano' | 'town' | 'lab';

let audioCtx: AudioContext | null = null;
let sfxMuted = false;
let bgmMuted = false;
let currentTrack: BgmTrackId = 'none';
let bgmTimer: number | null = null;
let bgmStep = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSfxMuted(muted: boolean) {
  sfxMuted = muted;
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function setBgmMuted(muted: boolean) {
  bgmMuted = muted;
  if (muted) {
    stopBgmLoop();
  } else if (currentTrack !== 'none') {
    startBgmLoop();
  }
}

export function isBgmMuted(): boolean {
  return bgmMuted;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'square',
  gainVal = 0.06,
  delaySec = 0,
  freqEnd?: number
) {
  if (sfxMuted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

// Warm low-passed electric piano / marimba note for BGM
function playBgmNote(
  freq: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
  cutoffHz = 1400
) {
  if (bgmMuted) return;
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoffHz, now);
  filter.frequency.exponentialRampToValueAtTime(380, now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.05);
}

// Original To-the-Moon-style melancholic hopeful D major / B minor piano arpeggio (Hz)
const PIANO_MELODY = [
  587.33, 440.0, 369.99, 440.0, // D5 A4 F#4 A4 (D)
  659.25, 440.0, 369.99, 440.0, // E5 A4 F#4 A4
  493.88, 369.99, 293.66, 369.99, // B4 F#4 D4 F#4 (Bm)
  554.37, 440.0, 369.99, 440.0, // C#5 A4 F#4 A4
  587.33, 493.88, 392.0, 493.88, // D5 B4 G4 B4 (G)
  659.25, 587.33, 493.88, 440.0, // E5 D5 B4 A4
  440.0, 369.99, 329.63, 369.99, // A4 F#4 E4 F#4 (A)
  554.37, 440.0, 329.63, 440.0, // C#5 A4 E4 A4
];
const PIANO_BASS = [146.83, 146.83, 123.47, 123.47, 196.0, 196.0, 110.0, 110.0];

// Original Stardew-style cozy pentatonic sunlit town breeze
const TOWN_MELODY = [
  523.25, 0, 659.25, 587.33, 523.25, 440.0, 392.0, 0,
  440.0, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 0,
  783.99, 0, 659.25, 587.33, 523.25, 0, 440.0, 523.25,
  587.33, 523.25, 440.0, 392.0, 523.25, 0, 0, 0,
];
const TOWN_BASS = [130.81, 196.0, 174.61, 196.0, 130.81, 164.81, 146.83, 196.0];

// Soft lo-fi synth arpeggio for Exchange / CS336 Labs
const LAB_MELODY = [
  261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0,
  220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 246.94, 329.63,
];

function stopBgmLoop() {
  if (bgmTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function startBgmLoop() {
  if (typeof window === 'undefined' || bgmMuted || currentTrack === 'none') return;
  stopBgmLoop();

  const stepMs = currentTrack === 'piano' ? 430 : currentTrack === 'town' ? 270 : 320;
  bgmTimer = window.setInterval(() => {
    if (bgmMuted || currentTrack === 'none') return;
    if (currentTrack === 'piano') {
      const idx = bgmStep % PIANO_MELODY.length;
      const note = PIANO_MELODY[idx];
      playBgmNote(note, 1.35, 'triangle', 0.032, 1300);
      playBgmNote(note * 0.5, 1.1, 'sine', 0.015, 700);
      if (idx % 4 === 0) {
        const b = PIANO_BASS[Math.floor(idx / 4) % PIANO_BASS.length];
        playBgmNote(b, 1.9, 'sine', 0.028, 420);
      }
    } else if (currentTrack === 'town') {
      const idx = bgmStep % TOWN_MELODY.length;
      const note = TOWN_MELODY[idx];
      if (note > 0) {
        playBgmNote(note, 0.42, 'triangle', 0.026, 1700);
      }
      if (idx % 4 === 0) {
        const b = TOWN_BASS[Math.floor(idx / 4) % TOWN_BASS.length];
        playBgmNote(b, 0.75, 'sine', 0.022, 480);
      }
    } else if (currentTrack === 'lab') {
      const idx = bgmStep % LAB_MELODY.length;
      playBgmNote(LAB_MELODY[idx], 0.52, 'sine', 0.022, 1100);
    }
    bgmStep += 1;
  }, stepMs);
}

export function setBgmTrack(track: BgmTrackId) {
  if (currentTrack === track && bgmTimer !== null) return;
  currentTrack = track;
  bgmStep = 0;
  if (track === 'none' || bgmMuted) {
    stopBgmLoop();
  } else {
    startBgmLoop();
  }
}

export function ensureAudioUnlocked() {
  const ctx = getCtx();
  if (ctx && ctx.state === 'running' && !bgmMuted && currentTrack !== 'none' && bgmTimer === null) {
    startBgmLoop();
  }
}

export const pixelSfx = {
  coin() {
    playTone(987.77, 0.07, 'square', 0.05, 0);
    playTone(1318.51, 0.16, 'square', 0.055, 0.07);
  },
  heartUp() {
    playTone(587.33, 0.09, 'triangle', 0.06, 0);
    playTone(739.99, 0.09, 'triangle', 0.06, 0.08);
    playTone(880.0, 0.18, 'triangle', 0.065, 0.16);
  },
  sleepLullaby() {
    playTone(587.33, 0.25, 'sine', 0.05, 0);
    playTone(493.88, 0.25, 'sine', 0.05, 0.22);
    playTone(440.0, 0.3, 'sine', 0.05, 0.44);
    playTone(369.99, 0.45, 'sine', 0.055, 0.7);
  },
  waterPlant() {
    playTone(420, 0.08, 'sine', 0.04, 0, 660);
    playTone(540, 0.1, 'sine', 0.04, 0.08, 820);
  },
  levelUp() {
    playTone(523.25, 0.09, 'square', 0.05, 0);
    playTone(659.25, 0.09, 'square', 0.05, 0.08);
    playTone(783.99, 0.09, 'square', 0.05, 0.16);
    playTone(1046.5, 0.22, 'square', 0.055, 0.24);
  },
  door() {
    playTone(330, 0.06, 'triangle', 0.05, 0, 440);
  },
  error() {
    playTone(220, 0.12, 'sawtooth', 0.05, 0, 150);
    playTone(165, 0.18, 'sawtooth', 0.05, 0.11, 110);
  },
  step() {
    playTone(150, 0.03, 'triangle', 0.022, 0, 95);
  },
  trainPulse() {
    playTone(440, 0.05, 'triangle', 0.04, 0, 580);
  },
  voiceBlip(pitchHz = 440) {
    playTone(pitchHz, 0.035, 'triangle', 0.026, 0, pitchHz * 1.04);
  },
};
