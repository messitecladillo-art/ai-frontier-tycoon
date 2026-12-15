// Procedural Web Audio API Soundscape Engine (v3.0):
// - Warm feedback-delay hall echo bus for nostalgic To-the-Moon piano & lo-fi cafe chords
// - 5 adaptive BGM tracks:
//   1. 'piano'    (To the Moon inspired warm Rhodes/piano arpeggio + pad in D major / B minor)
//   2. 'town'     (Stardew Valley inspired sunlit pentatonic marimba/flute breeze)
//   3. 'cafe'     (Cozy late-night Rhodes jazz 7th chord progression for Starlight AI Cafe)
//   4. 'festival' (Upbeat celebratory chiptune bells/brass for Week 3/6/9/12 Plaza Festivals)
//   5. 'lab'      (Soft lo-fi synth arpeggio for Exchange & CS336 Labs)
// - Procedural gentle rain ambience (low-passed soft pink noise with smooth gain fade)
// - Rich 8-bit/16-bit interactive SFX + independent master BGM/SFX volume controls

import { loadPlayerPrefs, savePlayerPrefs } from '@/engine/game/playerPrefs';

export type BgmTrackId = 'none' | 'piano' | 'town' | 'cafe' | 'festival' | 'lab' | 'stargaze';

let audioCtx: AudioContext | null = null;
let bgmBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let reverbSend: GainNode | null = null;
let rainGain: GainNode | null = null;
let rainSource: AudioBufferSourceNode | null = null;

const bootPrefs = loadPlayerPrefs();
let sfxMuted = false;
let bgmMuted = false;
let bgmVolume = bootPrefs.bgmVolume;
let sfxVolume = bootPrefs.sfxVolume;
let bgmDucking = 1;
let rainActive = false;

let currentTrack: BgmTrackId = 'none';
let jukeboxOverride: BgmTrackId | null = null;
let rainOverride: boolean | null = null;
let bgmTimer: number | null = null;
let bgmStep = 0;

function ensureAudioGraph(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();

    // Master BGM & SFX gain buses
    bgmBus = audioCtx.createGain();
    bgmBus.gain.value = bgmMuted ? 0 : bgmVolume;
    bgmBus.connect(audioCtx.destination);

    sfxBus = audioCtx.createGain();
    sfxBus.gain.value = sfxMuted ? 0 : sfxVolume;
    sfxBus.connect(audioCtx.destination);

    // Warm hall feedback-delay reverb send for nostalgic piano & cafe warmth
    reverbSend = audioCtx.createGain();
    reverbSend.gain.value = 0.34;
    const delay = audioCtx.createDelay(1.0);
    delay.delayTime.value = 0.24;
    const feedback = audioCtx.createGain();
    feedback.gain.value = 0.26;
    const damp = audioCtx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1550;

    reverbSend.connect(delay);
    delay.connect(damp);
    damp.connect(bgmBus);
    damp.connect(feedback);
    feedback.connect(delay);
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function updateBusGains() {
  const effectiveBgm = bgmMuted ? 0 : bgmVolume * bgmDucking;
  if (audioCtx && bgmBus) {
    bgmBus.gain.setTargetAtTime(effectiveBgm, audioCtx.currentTime, 0.08);
  }
  if (audioCtx && sfxBus) {
    sfxBus.gain.setTargetAtTime(sfxMuted ? 0 : sfxVolume, audioCtx.currentTime, 0.02);
  }
  if (audioCtx && rainGain) {
    const targetRain = !bgmMuted && rainActive ? 0.032 * effectiveBgm : 0.0001;
    rainGain.gain.setTargetAtTime(targetRain, audioCtx.currentTime, 0.35);
  }
}

function ensureRainLoop() {
  const ctx = ensureAudioGraph();
  if (!ctx || !bgmBus || rainSource) return;

  // Generate 2.5 seconds of soft pink-ish rain noise buffer
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 2.5);
  const buf = ctx.createBuffer(1, length, sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.06) * 0.45;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 920;
  filter.Q.value = 0.65;

  rainGain = ctx.createGain();
  rainGain.gain.value = 0.0001;

  src.connect(filter);
  filter.connect(rainGain);
  rainGain.connect(ctx.destination);
  src.start();
  rainSource = src;
}

export function setSfxMuted(muted: boolean) {
  sfxMuted = muted;
  updateBusGains();
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function setBgmMuted(muted: boolean) {
  bgmMuted = muted;
  updateBusGains();
  if (muted) {
    stopBgmLoop();
  } else if (currentTrack !== 'none') {
    startBgmLoop();
  }
}

export function isBgmMuted(): boolean {
  return bgmMuted;
}

export function setBgmVolume(vol: number, persist = true) {
  bgmVolume = Math.max(0, Math.min(1, vol));
  if (persist) savePlayerPrefs({ bgmVolume });
  updateBusGains();
}

export function getBgmVolume(): number {
  return bgmVolume;
}

export function setSfxVolume(vol: number, persist = true) {
  sfxVolume = Math.max(0, Math.min(1, vol));
  if (persist) savePlayerPrefs({ sfxVolume });
  updateBusGains();
}

export function getSfxVolume(): number {
  return sfxVolume;
}

/**
 * Smoothly ducks BGM & rain volume (e.g. during incoming phone calls or emotional dialogues).
 * factor in [0.1, 1.0]; 1.0 = normal full level.
 */
export function setBgmDucking(factor: number) {
  bgmDucking = Math.max(0.1, Math.min(1, factor));
  updateBusGains();
}

export function getBgmDucking(): number {
  return bgmDucking;
}

export function getCurrentBgmTrack(): BgmTrackId {
  return currentTrack;
}

export function setRainAmbience(active: boolean) {
  rainActive = rainOverride !== null ? rainOverride : active;
  if (rainActive && typeof window !== 'undefined' && audioCtx && audioCtx.state === 'running') {
    ensureRainLoop();
  }
  updateBusGains();
}

export function setRainOverride(override: boolean | null) {
  rainOverride = override;
  if (override !== null) {
    rainActive = override;
    if (override && typeof window !== 'undefined' && audioCtx && audioCtx.state === 'running') {
      ensureRainLoop();
    }
    updateBusGains();
  }
}

export function getRainOverride(): boolean | null {
  return rainOverride;
}

export function setJukeboxOverride(track: BgmTrackId | null) {
  jukeboxOverride = track;
  if (track !== null) {
    applyBgmTrackImmediate(track);
  }
}

export function getJukeboxOverride(): BgmTrackId | null {
  return jukeboxOverride;
}

export function isRainAmbienceActive(): boolean {
  return rainActive;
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
  const ctx = ensureAudioGraph();
  if (!ctx || !sfxBus) return;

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
  gain.connect(sfxBus);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

// Warm low-passed electric piano / marimba / Rhodes note routed through subtle hall echo
function playBgmNote(
  freq: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
  cutoffHz = 1450,
  sendToEcho = true
) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoffHz, now);
  filter.frequency.exponentialRampToValueAtTime(360, now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.024);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(bgmBus);
  if (sendToEcho && reverbSend) {
    gain.connect(reverbSend);
  }
  osc.start(now);
  osc.stop(now + durationSec + 0.05);
}

// 1. Original To-the-Moon-style nostalgic hopeful D major / B minor piano arpeggio (Hz)
const PIANO_MELODY = [
  587.33, 440.0, 369.99, 440.0, // D5 A4 F#4 A4 (D)
  659.25, 440.0, 369.99, 440.0,
  493.88, 369.99, 293.66, 369.99, // B4 F#4 D4 F#4 (Bm)
  554.37, 440.0, 369.99, 440.0,
  587.33, 493.88, 392.0, 493.88, // D5 B4 G4 B4 (G)
  659.25, 587.33, 493.88, 440.0,
  440.0, 369.99, 329.63, 369.99, // A4 F#4 E4 F#4 (A)
  554.37, 440.0, 329.63, 440.0,
];
const PIANO_BASS = [146.83, 146.83, 123.47, 123.47, 196.0, 196.0, 110.0, 110.0];

// 2. Original Stardew-style cozy pentatonic sunlit town breeze
const TOWN_MELODY = [
  523.25, 0, 659.25, 587.33, 523.25, 440.0, 392.0, 0,
  440.0, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 0,
  783.99, 0, 659.25, 587.33, 523.25, 0, 440.0, 523.25,
  587.33, 523.25, 440.0, 392.0, 523.25, 0, 0, 0,
];
const TOWN_BASS = [130.81, 196.0, 174.61, 196.0, 130.81, 164.81, 146.83, 196.0];

// 3. Cozy late-night Rhodes jazz 7th chords for Starlight AI Cafe (Dm9 -> G13 -> Cmaj9 -> A7)
const CAFE_CHORDS: number[][] = [
  [293.66, 349.23, 440.0, 523.25], // Dm7
  [246.94, 349.23, 392.0, 493.88], // G7
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 277.18, 329.63, 392.0], // A7
];
const CAFE_MELODY = [
  659.25, 0, 587.33, 523.25, 0, 440.0, 523.25, 0,
  493.88, 0, 440.0, 392.0, 0, 329.63, 392.0, 0,
];

// 4. Upbeat Stardew-style Plaza Festival celebratory melody
const FESTIVAL_MELODY = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
  523.25, 587.33, 659.25, 783.99, 1046.5, 0, 880.0, 783.99,
];
const FESTIVAL_BASS = [130.81, 196.0, 174.61, 196.0];

// 5. Soft lo-fi synth arpeggio for Exchange / CS336 Labs
const LAB_MELODY = [
  261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0,
  220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 246.94, 329.63,
];

// 6. Celestial Music-Box lullaby for late-night AI study sessions (G major / E minor)
const STARGAZE_MELODY = [
  783.99, 987.77, 1174.66, 987.77,
  659.25, 987.77, 1174.66, 0,
  739.99, 880.0, 1174.66, 880.0,
  659.25, 783.99, 987.77, 0,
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

  const stepMs =
    currentTrack === 'piano'
      ? 430
      : currentTrack === 'stargaze'
      ? 460
      : currentTrack === 'cafe'
      ? 480
      : currentTrack === 'festival'
      ? 230
      : currentTrack === 'town'
      ? 270
      : 320;

  bgmTimer = window.setInterval(() => {
    if (bgmMuted || currentTrack === 'none') return;

    if (currentTrack === 'piano') {
      const idx = bgmStep % PIANO_MELODY.length;
      const note = PIANO_MELODY[idx];
      playBgmNote(note, 1.4, 'triangle', 0.032, 1350, true);
      playBgmNote(note * 0.5, 1.15, 'sine', 0.015, 700, true);
      if (idx % 4 === 0) {
        const b = PIANO_BASS[Math.floor(idx / 4) % PIANO_BASS.length];
        playBgmNote(b, 2.0, 'sine', 0.03, 420, false);
      }
    } else if (currentTrack === 'town') {
      const idx = bgmStep % TOWN_MELODY.length;
      const note = TOWN_MELODY[idx];
      if (note > 0) {
        playBgmNote(note, 0.42, 'triangle', 0.026, 1700, true);
      }
      if (idx % 4 === 0) {
        const b = TOWN_BASS[Math.floor(idx / 4) % TOWN_BASS.length];
        playBgmNote(b, 0.78, 'sine', 0.022, 480, false);
      }
    } else if (currentTrack === 'cafe') {
      const idx = bgmStep % CAFE_MELODY.length;
      if (idx % 4 === 0) {
        const chord = CAFE_CHORDS[Math.floor(idx / 4) % CAFE_CHORDS.length];
        chord.forEach((f) => playBgmNote(f, 1.7, 'sine', 0.014, 900, true));
      }
      const mel = CAFE_MELODY[idx];
      if (mel > 0) {
        playBgmNote(mel, 0.75, 'triangle', 0.02, 1150, true);
      }
    } else if (currentTrack === 'festival') {
      const idx = bgmStep % FESTIVAL_MELODY.length;
      const note = FESTIVAL_MELODY[idx];
      if (note > 0) {
        playBgmNote(note, 0.34, 'triangle', 0.028, 2100, true);
      }
      if (idx % 4 === 0) {
        const b = FESTIVAL_BASS[Math.floor(idx / 4) % FESTIVAL_BASS.length];
        playBgmNote(b, 0.55, 'sine', 0.024, 520, false);
      }
    } else if (currentTrack === 'lab') {
      const idx = bgmStep % LAB_MELODY.length;
      playBgmNote(LAB_MELODY[idx], 0.52, 'sine', 0.022, 1100, true);
    } else if (currentTrack === 'stargaze') {
      const idx = bgmStep % STARGAZE_MELODY.length;
      const note = STARGAZE_MELODY[idx];
      if (note > 0) {
        playBgmNote(note, 1.65, 'sine', 0.024, 2400, true);
        playBgmNote(note * 0.5, 1.9, 'triangle', 0.012, 820, true);
      }
    }

    bgmStep += 1;
  }, stepMs);
}

function applyBgmTrackImmediate(track: BgmTrackId) {
  if (currentTrack === track && bgmTimer !== null) return;
  currentTrack = track;
  bgmStep = 0;
  if (track === 'none' || bgmMuted) {
    stopBgmLoop();
  } else {
    startBgmLoop();
  }
}

export function setBgmTrack(track: BgmTrackId) {
  const effective = jukeboxOverride ?? track;
  applyBgmTrackImmediate(effective);
}

export function ensureAudioUnlocked() {
  const ctx = ensureAudioGraph();
  if (ctx && ctx.state === 'running') {
    if (rainActive && !rainSource) ensureRainLoop();
    updateBusGains();
    if (!bgmMuted && currentTrack !== 'none' && bgmTimer === null) {
      startBgmLoop();
    }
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
  giftLoved() {
    playTone(587.33, 0.08, 'triangle', 0.06, 0);
    playTone(739.99, 0.08, 'triangle', 0.06, 0.07);
    playTone(880.0, 0.09, 'triangle', 0.065, 0.14);
    playTone(1174.66, 0.24, 'triangle', 0.07, 0.21);
  },
  letterOpen() {
    playTone(523.25, 0.06, 'sine', 0.045, 0, 659.25);
    playTone(659.25, 0.09, 'triangle', 0.045, 0.06, 783.99);
  },
  festivalFanfare() {
    playTone(523.25, 0.09, 'triangle', 0.06, 0);
    playTone(659.25, 0.09, 'triangle', 0.06, 0.09);
    playTone(783.99, 0.09, 'triangle', 0.06, 0.18);
    playTone(1046.5, 0.28, 'triangle', 0.07, 0.27);
  },
  cameraShutter() {
    playTone(880, 0.04, 'square', 0.04, 0, 320);
    playTone(1320, 0.08, 'triangle', 0.045, 0.06);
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
  focusBell() {
    playTone(880.0, 0.35, 'sine', 0.06, 0);
    playTone(1318.51, 0.45, 'sine', 0.055, 0.14);
    playTone(1760.0, 0.65, 'triangle', 0.045, 0.28);
  },
};
