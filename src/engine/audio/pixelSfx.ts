// Procedural Web Audio API Soundscape Engine (v3.5):
// - Warm feedback-delay hall echo bus for nostalgic To-the-Moon piano & lo-fi cafe chords
// - 9 adaptive BGM tracks:
//   1. 'piano'          (To the Moon inspired warm Rhodes/piano arpeggio + pad in D major / B minor)
//   2. 'town'           (Stardew Valley inspired sunlit pentatonic marimba/flute breeze)
//   3. 'cafe'           (Cozy late-night Rhodes jazz 7th chord progression for Starlight AI Cafe)
//   4. 'festival'       (Upbeat celebratory chiptune bells/brass for Week 3/6/9/12 Plaza Festivals)
//   5. 'lab'            (Soft lo-fi synth arpeggio for Exchange & CS336 Labs)
//   6. 'stargaze'       (Celestial music-box lullaby for late-night AI study sessions)
//   7. 'combat_dungeon' (138 BPM DNF/MegaMan/Castlevania driving minor-key synth-rock + chiptune drums)
//   8. 'combat_boss'    (162 BPM Boss Sanctuary harmonic-minor chiptune metal + brassy power chords)
//   9. 'combat_boss_p2' (176 BPM Boss Phase-2 Enrage Overdrive: double-time arps + chromatic climaxes)
// - Procedural gentle rain ambience (low-passed soft pink noise with smooth gain fade)
// - Rich 8-bit/16-bit interactive & combat SFX + independent master BGM/SFX volume controls

import { loadPlayerPrefs, savePlayerPrefs } from '@/engine/game/playerPrefs';

export type BgmTrackId =
  | 'none'
  | 'piano'
  | 'town'
  | 'cafe'
  | 'festival'
  | 'lab'
  | 'stargaze'
  | 'combat_dungeon'
  | 'combat_boss'
  | 'combat_boss_p2';

let audioCtx: AudioContext | null = null;
let bgmBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let reverbSend: GainNode | null = null;
let rainGain: GainNode | null = null;
let rainSource: AudioBufferSourceNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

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

// Lazily cached 1.0s crisp white-noise buffer shared across combat drums & combat SFX
function ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 1.0));
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

// Filtered noise burst routed through sfxBus for crisp metallic slashes, impacts & blasts
function playSfxNoise(
  durationSec: number,
  gainVal: number,
  delaySec = 0,
  filterType: BiquadFilterType = 'bandpass',
  freqStart = 2000,
  freqEnd?: number,
  q = 1.2
) {
  if (sfxMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || !sfxBus) return;

  const dur = Math.max(0.015, durationSec);
  const now = ctx.currentTime + delaySec;
  const src = ctx.createBufferSource();
  src.buffer = ensureNoiseBuffer(ctx);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, now);
  filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
  if (freqEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), now + Math.min(0.008, dur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(sfxBus);
  src.start(now, Math.random() * 0.35);
  src.stop(now + dur + 0.02);
}

// Punchy 8-bit/16-bit combat synth voice (lead/arp/bass) routed cleanly through bgmBus
function playCombatVoice(
  freq: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
  cutoffStartHz: number,
  cutoffEndHz: number,
  options?: { detuneCents?: number; filterQ?: number; sendEcho?: boolean }
) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const dur = Math.max(0.025, durationSec);
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), now);
  if (options?.detuneCents) {
    osc.detune.setValueAtTime(options.detuneCents, now);
  }

  filter.type = 'lowpass';
  filter.Q.setValueAtTime(options?.filterQ ?? 1.1, now);
  filter.frequency.setValueAtTime(Math.max(80, cutoffStartHz), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffEndHz), now + dur);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, peakGain), now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(bgmBus);
  if (options?.sendEcho && reverbSend) {
    gain.connect(reverbSend);
  }
  osc.start(now);
  osc.stop(now + dur + 0.025);
}

// Dark brassy 16-bit power-chord stab (root + 5th + octave detuned sawtooth) routed through bgmBus
function playCombatPowerChord(
  chord: readonly [number, number, number],
  durationSec: number,
  peakGain: number
) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const dur = Math.max(0.06, durationSec);
  const now = ctx.currentTime;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(2.2, now);
  filter.frequency.setValueAtTime(2800, now);
  filter.frequency.exponentialRampToValueAtTime(620, now + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, peakGain), now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  filter.connect(gain);
  gain.connect(bgmBus);
  if (reverbSend) {
    gain.connect(reverbSend);
  }

  const detunes = [-5, 4, -2];
  for (let i = 0; i < chord.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(chord[i], now);
    osc.detune.setValueAtTime(detunes[i] ?? 0, now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }
}

// Synthesized chiptune kick drum (rapid pitched sine drop + short click) routed through bgmBus
function playBgmKick(peakGain = 0.09, startHz = 152) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(startHz, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.088);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  osc.connect(gain);
  gain.connect(bgmBus);
  osc.start(now);
  osc.stop(now + 0.125);

  // Crisp transient beater click so kick punches through laptop speakers
  const click = ctx.createOscillator();
  const clickGain = ctx.createGain();
  click.type = 'triangle';
  click.frequency.setValueAtTime(340, now);
  click.frequency.exponentialRampToValueAtTime(90, now + 0.018);
  clickGain.gain.setValueAtTime(peakGain * 0.42, now);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
  click.connect(clickGain);
  clickGain.connect(bgmBus);
  click.start(now);
  click.stop(now + 0.028);
}

// Synthesized 16-bit snare drum (pitched triangle body + crisp filtered noise burst) via bgmBus
function playBgmSnare(peakGain = 0.062, toneHz = 198) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const now = ctx.currentTime;
  // Tonal punch body
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(toneHz, now);
  body.frequency.exponentialRampToValueAtTime(92, now + 0.055);
  bodyGain.gain.setValueAtTime(peakGain * 0.65, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  body.connect(bodyGain);
  bodyGain.connect(bgmBus);
  body.start(now);
  body.stop(now + 0.08);

  // Snare wire noise burst
  const src = ctx.createBufferSource();
  src.buffer = ensureNoiseBuffer(ctx);
  src.loop = true;
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(2550, now);
  hp.Q.setValueAtTime(0.9, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.linearRampToValueAtTime(peakGain, now + 0.003);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

  src.connect(hp);
  hp.connect(noiseGain);
  noiseGain.connect(bgmBus);
  src.start(now, Math.random() * 0.35);
  src.stop(now + 0.12);
}

// Synthesized chiptune hi-hat / cymbal accent (high-passed noise burst) routed through bgmBus
function playBgmHihat(open = false, peakGain = 0.028) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const now = ctx.currentTime;
  const dur = open ? 0.115 : 0.032;
  const src = ctx.createBufferSource();
  src.buffer = ensureNoiseBuffer(ctx);
  src.loop = true;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(open ? 6400 : 7800, now);
  hp.Q.setValueAtTime(1.1, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(hp);
  hp.connect(gain);
  gain.connect(bgmBus);
  src.start(now, Math.random() * 0.35);
  src.stop(now + dur + 0.015);
}

// Synthesized chiptune tom drum for intense boss bar-end fills, routed through bgmBus
function playBgmTom(startHz: number, peakGain = 0.06) {
  if (bgmMuted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || ctx.state !== 'running' || !bgmBus) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(startHz, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(55, startHz * 0.46), now + 0.085);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

  osc.connect(gain);
  gain.connect(bgmBus);
  osc.start(now);
  osc.stop(now + 0.11);
}

// 1. Original To-the-Moon-style nostalgic hopeful D major / B minor piano arpeggio (Hz)
const PIANO_MELODY = [
  587.33,
  440.0,
  369.99,
  440.0, // D5 A4 F#4 A4 (D)
  659.25,
  440.0,
  369.99,
  440.0,
  493.88,
  369.99,
  293.66,
  369.99, // B4 F#4 D4 F#4 (Bm)
  554.37,
  440.0,
  369.99,
  440.0,
  587.33,
  493.88,
  392.0,
  493.88, // D5 B4 G4 B4 (G)
  659.25,
  587.33,
  493.88,
  440.0,
  440.0,
  369.99,
  329.63,
  369.99, // A4 F#4 E4 F#4 (A)
  554.37,
  440.0,
  329.63,
  440.0,
];
const PIANO_BASS = [146.83, 146.83, 123.47, 123.47, 196.0, 196.0, 110.0, 110.0];

// 2. Original Stardew-style cozy pentatonic sunlit town breeze
const TOWN_MELODY = [
  523.25, 0, 659.25, 587.33, 523.25, 440.0, 392.0, 0, 440.0, 523.25, 587.33, 0, 659.25, 587.33, 523.25,
  0, 783.99, 0, 659.25, 587.33, 523.25, 0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 523.25, 0, 0, 0,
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
  659.25, 0, 587.33, 523.25, 0, 440.0, 523.25, 0, 493.88, 0, 440.0, 392.0, 0, 329.63, 392.0, 0,
];

// 4. Upbeat Stardew-style Plaza Festival celebratory melody
const FESTIVAL_MELODY = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 1046.5,
  0, 880.0, 783.99,
];
const FESTIVAL_BASS = [130.81, 196.0, 174.61, 196.0];

// 5. Soft lo-fi synth arpeggio for Exchange / CS336 Labs
const LAB_MELODY = [
  261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0, 220.0, 261.63, 329.63, 440.0, 329.63,
  261.63, 246.94, 329.63,
];

// 6. Celestial Music-Box lullaby for late-night AI study sessions (G major / E minor)
const STARGAZE_MELODY = [
  783.99, 987.77, 1174.66, 987.77, 659.25, 987.77, 1174.66, 0, 739.99, 880.0, 1174.66, 880.0, 659.25,
  783.99, 987.77, 0,
];

// Equal-temperament pitch table (Hz) for precision 8-bit/16-bit combat scores
const NOTE = {
  E2: 82.41,
  F2: 87.31,
  Fs2: 92.5,
  G2: 98.0,
  Gs2: 103.83,
  A2: 110.0,
  As2: 116.54,
  B2: 123.47,
  C3: 130.81,
  Cs3: 138.59,
  D3: 146.83,
  Ds3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Gs3: 207.65,
  A3: 220.0,
  As3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Ds4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  As4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Ds5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  Gs5: 830.61,
  A5: 880.0,
  As5: 932.33,
  B5: 987.77,
  C6: 1046.5,
  Cs6: 1108.73,
  D6: 1174.66,
  Ds6: 1244.51,
  E6: 1318.51,
  F6: 1396.91,
  Fs6: 1479.98,
  G6: 1567.98,
} as const;

// 7. Combat Dungeon (138 BPM, E minor: Em -> C -> D -> Bm/B7)
// DNF / MegaMan / Castlevania-inspired driving minor-key synth-rock (64 x 16th-note steps)
const COMBAT_DUNGEON_LEAD: number[] = [
  NOTE.E5,
  0,
  NOTE.G5,
  NOTE.A5,
  NOTE.B5,
  0,
  NOTE.A5,
  NOTE.G5,
  NOTE.E5,
  NOTE.G5,
  NOTE.B5,
  0,
  NOTE.D6,
  NOTE.C6,
  NOTE.B5,
  NOTE.A5,
  NOTE.G5,
  0,
  NOTE.E5,
  NOTE.G5,
  NOTE.C6,
  0,
  NOTE.B5,
  NOTE.A5,
  NOTE.G5,
  0,
  NOTE.E5,
  NOTE.D5,
  NOTE.E5,
  NOTE.G5,
  NOTE.A5,
  0,
  NOTE.Fs5,
  0,
  NOTE.A5,
  NOTE.B5,
  NOTE.A5,
  NOTE.Fs5,
  NOTE.D5,
  NOTE.Fs5,
  NOTE.A5,
  0,
  NOTE.D6,
  NOTE.C6,
  NOTE.B5,
  NOTE.A5,
  NOTE.G5,
  NOTE.Fs5,
  NOTE.B5,
  0,
  NOTE.Fs5,
  NOTE.B5,
  NOTE.Ds5,
  NOTE.Fs5,
  NOTE.B5,
  NOTE.A5,
  NOTE.G5,
  NOTE.Fs5,
  NOTE.E5,
  NOTE.Ds5,
  NOTE.Fs5,
  NOTE.A5,
  NOTE.B5,
  0,
];
const COMBAT_DUNGEON_BASS: number[] = [
  NOTE.E2,
  0,
  NOTE.E3,
  0,
  NOTE.E2,
  NOTE.E3,
  NOTE.E2,
  0,
  NOTE.E2,
  0,
  NOTE.E3,
  0,
  NOTE.E2,
  NOTE.G2,
  NOTE.A2,
  NOTE.B2,
  NOTE.C3,
  0,
  NOTE.C4,
  0,
  NOTE.C3,
  NOTE.C4,
  NOTE.C3,
  0,
  NOTE.C3,
  0,
  NOTE.C4,
  0,
  NOTE.C3,
  NOTE.B2,
  NOTE.A2,
  NOTE.G2,
  NOTE.D3,
  0,
  NOTE.D4,
  0,
  NOTE.D3,
  NOTE.D4,
  NOTE.D3,
  0,
  NOTE.D3,
  0,
  NOTE.D4,
  0,
  NOTE.D3,
  NOTE.C3,
  NOTE.B2,
  NOTE.A2,
  NOTE.B2,
  0,
  NOTE.B3,
  0,
  NOTE.B2,
  NOTE.B3,
  NOTE.B2,
  0,
  NOTE.B2,
  0,
  NOTE.Ds3,
  0,
  NOTE.Fs3,
  NOTE.E3,
  NOTE.Ds3,
  NOTE.B2,
];
const COMBAT_DUNGEON_ARPS: readonly (readonly number[])[] = [
  [NOTE.E4, NOTE.G4, NOTE.B4, NOTE.E5],
  [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5],
  [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5],
  [NOTE.B3, NOTE.Ds4, NOTE.Fs4, NOTE.B4],
];

// 8. Combat Boss Sanctuary (162 BPM, D harmonic minor: Dm -> Bb -> Gm/A7 -> A7)
// Dramatic chiptune metal/rock with heroic harmonic-minor lead & brassy power chords
const COMBAT_BOSS_LEAD: number[] = [
  NOTE.D5,
  NOTE.F5,
  NOTE.A5,
  NOTE.D6,
  NOTE.Cs6,
  NOTE.A5,
  NOTE.F5,
  NOTE.A5,
  NOTE.D5,
  NOTE.E5,
  NOTE.F5,
  NOTE.G5,
  NOTE.A5,
  0,
  NOTE.A5,
  NOTE.G5,
  NOTE.F5,
  0,
  NOTE.D5,
  NOTE.F5,
  NOTE.As5,
  NOTE.A5,
  NOTE.G5,
  NOTE.F5,
  NOTE.D5,
  NOTE.F5,
  NOTE.As5,
  NOTE.D6,
  NOTE.C6,
  NOTE.As5,
  NOTE.A5,
  NOTE.G5,
  NOTE.G5,
  NOTE.As5,
  NOTE.D6,
  NOTE.As5,
  NOTE.G5,
  NOTE.F5,
  NOTE.E5,
  NOTE.G5,
  NOTE.A5,
  NOTE.G5,
  NOTE.F5,
  NOTE.E5,
  NOTE.Cs5,
  NOTE.E5,
  NOTE.G5,
  NOTE.A5,
  NOTE.A5,
  NOTE.G5,
  NOTE.F5,
  NOTE.E5,
  NOTE.F5,
  NOTE.G5,
  NOTE.A5,
  NOTE.As5,
  NOTE.Cs6,
  NOTE.A5,
  NOTE.E5,
  NOTE.A5,
  NOTE.Cs6,
  NOTE.E6,
  NOTE.D6,
  NOTE.Cs6,
];
const COMBAT_BOSS_BASS: number[] = [
  NOTE.D3,
  NOTE.D3,
  NOTE.D4,
  NOTE.D3,
  NOTE.D3,
  NOTE.D3,
  NOTE.F3,
  NOTE.D3,
  NOTE.D3,
  NOTE.D3,
  NOTE.A3,
  NOTE.D3,
  NOTE.D3,
  NOTE.C3,
  NOTE.As2,
  NOTE.A2,
  NOTE.As2,
  NOTE.As2,
  NOTE.As3,
  NOTE.As2,
  NOTE.As2,
  NOTE.As2,
  NOTE.D3,
  NOTE.As2,
  NOTE.As2,
  NOTE.As2,
  NOTE.F3,
  NOTE.As2,
  NOTE.As2,
  NOTE.A2,
  NOTE.G2,
  NOTE.F2,
  NOTE.G2,
  NOTE.G2,
  NOTE.G3,
  NOTE.G2,
  NOTE.G2,
  NOTE.G2,
  NOTE.As2,
  NOTE.G2,
  NOTE.A2,
  NOTE.A2,
  NOTE.A3,
  NOTE.A2,
  NOTE.A2,
  NOTE.G2,
  NOTE.F2,
  NOTE.E2,
  NOTE.A2,
  NOTE.A2,
  NOTE.A3,
  NOTE.A2,
  NOTE.A2,
  NOTE.A2,
  NOTE.Cs3,
  NOTE.A2,
  NOTE.A2,
  NOTE.A2,
  NOTE.E3,
  NOTE.A2,
  NOTE.A2,
  NOTE.As2,
  NOTE.Cs3,
  NOTE.A2,
];
const COMBAT_BOSS_POWER_CHORDS: readonly (readonly [number, number, number])[] = [
  [NOTE.D3, NOTE.A3, NOTE.D4],
  [NOTE.As2, NOTE.F3, NOTE.As3],
  [NOTE.G2, NOTE.D3, NOTE.G3],
  [NOTE.A2, NOTE.E3, NOTE.A3],
];

// 9. Combat Boss Phase-2 Enrage Overdrive (176 BPM, F# minor -> Chromatic Climax)
// Blistering double-time arpeggios, chromatic overdrive runs & pounding snare/kick cadence
const COMBAT_BOSS_P2_LEAD: number[] = [
  NOTE.Fs5,
  0,
  NOTE.Cs6,
  NOTE.B5,
  NOTE.A5,
  NOTE.Gs5,
  NOTE.Fs5,
  NOTE.A5,
  NOTE.Cs6,
  0,
  NOTE.E6,
  NOTE.D6,
  NOTE.Cs6,
  NOTE.B5,
  NOTE.A5,
  NOTE.Gs5,
  NOTE.A5,
  NOTE.Fs5,
  NOTE.A5,
  NOTE.D6,
  NOTE.Cs6,
  NOTE.A5,
  NOTE.Fs5,
  NOTE.A5,
  NOTE.B5,
  NOTE.Gs5,
  NOTE.B5,
  NOTE.E6,
  NOTE.Ds6,
  NOTE.B5,
  NOTE.Gs5,
  NOTE.B5,
  NOTE.Cs6,
  0,
  NOTE.Gs5,
  NOTE.F5,
  NOTE.Gs5,
  NOTE.Cs6,
  NOTE.B5,
  NOTE.A5,
  NOTE.B5,
  NOTE.Fs5,
  NOTE.D5,
  NOTE.Fs5,
  NOTE.B5,
  NOTE.Cs6,
  NOTE.D6,
  NOTE.B5,
  NOTE.Cs6,
  NOTE.D6,
  NOTE.Ds6,
  NOTE.E6,
  NOTE.F6,
  NOTE.E6,
  NOTE.Ds6,
  NOTE.E6,
  NOTE.F6,
  NOTE.Fs6,
  NOTE.G6,
  NOTE.Fs6,
  NOTE.F6,
  NOTE.E6,
  NOTE.Ds6,
  NOTE.F6,
];
const COMBAT_BOSS_P2_BASS: number[] = [
  NOTE.Fs2,
  NOTE.Fs3,
  NOTE.Fs2,
  NOTE.Fs3,
  NOTE.Fs2,
  NOTE.A2,
  NOTE.Cs3,
  NOTE.Fs3,
  NOTE.Fs2,
  NOTE.Fs3,
  NOTE.Fs2,
  NOTE.Fs3,
  NOTE.Fs2,
  NOTE.Gs2,
  NOTE.A2,
  NOTE.B2,
  NOTE.D3,
  NOTE.D4,
  NOTE.D3,
  NOTE.A2,
  NOTE.D3,
  NOTE.Fs3,
  NOTE.A3,
  NOTE.D3,
  NOTE.E3,
  NOTE.E4,
  NOTE.E3,
  NOTE.B2,
  NOTE.E3,
  NOTE.Gs3,
  NOTE.B3,
  NOTE.E3,
  NOTE.Cs3,
  NOTE.Cs4,
  NOTE.Cs3,
  NOTE.Gs2,
  NOTE.Cs3,
  NOTE.F3,
  NOTE.Gs3,
  NOTE.Cs3,
  NOTE.B2,
  NOTE.B3,
  NOTE.B2,
  NOTE.Fs2,
  NOTE.B2,
  NOTE.D3,
  NOTE.Fs3,
  NOTE.B2,
  NOTE.Cs3,
  NOTE.Cs3,
  NOTE.D3,
  NOTE.D3,
  NOTE.Ds3,
  NOTE.Ds3,
  NOTE.E3,
  NOTE.E3,
  NOTE.F3,
  NOTE.F3,
  NOTE.Fs3,
  NOTE.Fs3,
  NOTE.G3,
  NOTE.Fs3,
  NOTE.F3,
  NOTE.Cs3,
];
const COMBAT_BOSS_P2_ARPS: readonly (readonly number[])[] = [
  [NOTE.Fs4, NOTE.A4, NOTE.Cs5, NOTE.Fs5],
  [NOTE.A4, NOTE.Cs5, NOTE.Fs5, NOTE.A5],
  [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5],
  [NOTE.E4, NOTE.Gs4, NOTE.B4, NOTE.E5],
  [NOTE.Cs4, NOTE.F4, NOTE.Gs4, NOTE.Cs5],
  [NOTE.B3, NOTE.D4, NOTE.Fs4, NOTE.B4],
  [NOTE.Cs4, NOTE.E4, NOTE.G4, NOTE.As4],
  [NOTE.D4, NOTE.F4, NOTE.Gs4, NOTE.B4],
];
const COMBAT_BOSS_P2_POWER_CHORDS: readonly (readonly [number, number, number])[] = [
  [NOTE.Fs2, NOTE.Cs3, NOTE.Fs3],
  [NOTE.Fs2, NOTE.Cs3, NOTE.Fs3],
  [NOTE.D3, NOTE.A3, NOTE.D4],
  [NOTE.E3, NOTE.B3, NOTE.E4],
  [NOTE.Cs3, NOTE.Gs3, NOTE.Cs4],
  [NOTE.B2, NOTE.Fs3, NOTE.B3],
  [NOTE.Cs3, NOTE.G3, NOTE.Cs4],
  [NOTE.F3, NOTE.B3, NOTE.F4],
];

function stepCombatDungeon(step: number) {
  const idx = step % COMBAT_DUNGEON_LEAD.length;
  const bar = Math.floor(idx / 16);
  const beat = idx % 16;

  // Driving hero square-wave 16th-note melody
  const lead = COMBAT_DUNGEON_LEAD[idx];
  if (lead > 0) {
    const isAccent = beat % 4 === 0;
    playCombatVoice(lead, isAccent ? 0.21 : 0.145, 'square', isAccent ? 0.036 : 0.029, 3600, 1300, {
      sendEcho: isAccent,
    });
  }

  // Punchy triangle/sawtooth octave bassline
  const bass = COMBAT_DUNGEON_BASS[idx];
  if (bass > 0) {
    const isOctavePop = beat === 2 || beat === 5 || beat === 10;
    playCombatVoice(
      bass,
      isOctavePop ? 0.12 : 0.18,
      isOctavePop ? 'sawtooth' : 'triangle',
      isOctavePop ? 0.034 : 0.048,
      isOctavePop ? 1450 : 880,
      260,
      { filterQ: 1.7 }
    );
  }

  // Crisp rhythmic arpeggio sparkle on off-beat 8ths
  if (beat % 2 === 1) {
    const chord = COMBAT_DUNGEON_ARPS[bar % COMBAT_DUNGEON_ARPS.length];
    const arpNote = chord[Math.floor(beat / 2) % chord.length];
    playCombatVoice(arpNote, 0.095, 'square', 0.015, 2900, 950);
  }

  // Driving synth-rock chiptune drum kit
  if (
    beat === 0 ||
    beat === 6 ||
    beat === 8 ||
    beat === 10 ||
    (beat === 14 && (bar === 1 || bar === 3))
  ) {
    playBgmKick(0.088, 150);
  }
  if (beat === 4 || beat === 12 || (bar === 3 && (beat === 14 || beat === 15))) {
    playBgmSnare(0.058, 196);
  }
  if (bar === 3 && (beat === 10 || beat === 11 || beat === 13)) {
    playBgmTom(beat === 10 ? 250 : beat === 11 ? 195 : 145, 0.055);
  }
  if (beat === 0) {
    playBgmHihat(true, 0.03);
  } else if (beat === 14 && (bar === 0 || bar === 2)) {
    playBgmHihat(true, 0.026);
  } else if (beat % 2 === 0 || beat === 3 || beat === 7 || beat === 11) {
    playBgmHihat(false, beat % 2 === 0 ? 0.024 : 0.015);
  }
}

function stepCombatBoss(step: number) {
  const idx = step % COMBAT_BOSS_LEAD.length;
  const bar = Math.floor(idx / 16);
  const beat = idx % 16;

  // Rapid heroic harmonic-minor lead (crisp square + slight detuned saw edge on accents)
  const lead = COMBAT_BOSS_LEAD[idx];
  if (lead > 0) {
    const isAccent = beat % 4 === 0 || (bar === 3 && beat >= 12);
    playCombatVoice(lead, isAccent ? 0.18 : 0.125, 'square', isAccent ? 0.036 : 0.03, 4200, 1450, {
      sendEcho: isAccent,
    });
    if (isAccent) {
      playCombatVoice(lead, 0.14, 'sawtooth', 0.015, 3400, 1100, { detuneCents: 6 });
    }
  }

  // Aggressive driving double-time bass
  const bass = COMBAT_BOSS_BASS[idx];
  if (bass > 0) {
    const isGallopAccent = beat % 4 === 0 || beat % 4 === 2;
    playCombatVoice(
      bass,
      0.11,
      isGallopAccent ? 'sawtooth' : 'triangle',
      isGallopAccent ? 0.038 : 0.044,
      isGallopAccent ? 1350 : 780,
      240,
      { filterQ: 1.9 }
    );
  }

  // Dark brassy power-chord hits
  const hitChord = bar === 3 ? beat % 4 === 0 : beat === 0 || beat === 6 || beat === 12;
  if (hitChord) {
    const chord =
      bar === 2 && beat === 12
        ? COMBAT_BOSS_POWER_CHORDS[3]
        : COMBAT_BOSS_POWER_CHORDS[bar % COMBAT_BOSS_POWER_CHORDS.length];
    playCombatPowerChord(chord, bar === 3 ? 0.24 : 0.29, 0.022);
  }

  // Intense boss metal drums + bar-end drum fills
  if (beat === 0 || beat === 2 || beat === 6 || beat === 8 || beat === 10 || beat === 14) {
    playBgmKick(0.095, 160);
  }
  if (
    beat === 4 ||
    beat === 12 ||
    (bar === 1 && beat === 15) ||
    (bar === 3 && (beat === 14 || beat === 15))
  ) {
    playBgmSnare(0.064, 204);
  }
  if (bar === 1 && (beat === 13 || beat === 14)) {
    playBgmTom(beat === 13 ? 265 : 190, 0.058);
  } else if (bar === 3 && beat >= 10 && beat <= 13) {
    const tomPitches = [290, 235, 185, 138];
    playBgmTom(tomPitches[beat - 10], 0.062);
  }
  if (beat === 0) {
    playBgmHihat(true, 0.034);
  } else if (beat % 2 === 0 && !(bar === 3 && beat >= 10)) {
    playBgmHihat(beat === 14 && bar !== 1, 0.025);
  }
}

function stepCombatBossP2(step: number) {
  const idx = step % COMBAT_BOSS_P2_LEAD.length;
  const bar = Math.floor(idx / 16);
  const beat = idx % 16;
  const halfBar = Math.floor(idx / 8);

  // High-tension screaming lead + chromatic overdrive climax
  const lead = COMBAT_BOSS_P2_LEAD[idx];
  if (lead > 0) {
    const isClimax = bar === 3;
    const isAccent = beat % 4 === 0 || isClimax;
    playCombatVoice(lead, isClimax ? 0.11 : 0.145, 'square', isClimax ? 0.038 : 0.033, 4600, 1600, {
      sendEcho: beat % 4 === 0,
    });
    if (isAccent) {
      playCombatVoice(lead, 0.11, 'sawtooth', 0.016, 3800, 1300, { detuneCents: -7 });
    }
  }

  // Blistering double-time 16th-note arpeggios on EVERY step
  const arpBank = COMBAT_BOSS_P2_ARPS[halfBar % COMBAT_BOSS_P2_ARPS.length];
  const arpFreq = arpBank[idx % arpBank.length];
  playCombatVoice(arpFreq, 0.078, 'square', 0.018, 3400, 1200);

  // Relentless overdrive double-time bass
  const bass = COMBAT_BOSS_P2_BASS[idx];
  if (bass > 0) {
    const isHighStep = beat % 2 === 1;
    playCombatVoice(
      bass,
      0.095,
      isHighStep ? 'sawtooth' : 'triangle',
      isHighStep ? 0.034 : 0.048,
      isHighStep ? 1500 : 860,
      250,
      { filterQ: 2.0 }
    );
  }

  // Brassy power-chord overdrive accents
  const chordHit = bar === 3 ? beat % 4 === 0 : beat === 0 || beat === 8;
  if (chordHit) {
    const chord = COMBAT_BOSS_P2_POWER_CHORDS[halfBar % COMBAT_BOSS_P2_POWER_CHORDS.length];
    playCombatPowerChord(chord, bar === 3 ? 0.2 : 0.26, 0.02);
  }

  // Pounding speed-metal kick/snare cadence + Bar 4 accelerating overdrive roll
  if (bar < 3) {
    if (
      beat === 0 ||
      beat === 2 ||
      beat === 5 ||
      beat === 8 ||
      beat === 10 ||
      beat === 13 ||
      beat === 14
    ) {
      playBgmKick(0.096, 168);
    }
    if (beat === 4 || beat === 12 || beat === 15 || (bar === 1 && beat === 7)) {
      playBgmSnare(0.066, 212);
    }
    playBgmHihat(beat % 4 === 0, beat % 4 === 0 ? 0.032 : 0.02);
  } else {
    // Bar 4 Enrage Overdrive climax: relentless kick pulse + accelerating snare/tom cadence
    if (beat % 2 === 0) {
      playBgmKick(0.1, 174);
    }
    if (beat === 2 || beat === 6 || beat === 8 || beat === 10 || beat >= 12) {
      playBgmSnare(beat >= 12 ? 0.072 : 0.064, 216 + (beat >= 12 ? (beat - 12) * 14 : 0));
    }
    if (beat === 9 || beat === 11) {
      playBgmTom(beat === 9 ? 275 : 205, 0.062);
    }
    if (beat % 4 === 0) {
      playBgmHihat(true, 0.036);
    }
  }
}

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
    currentTrack === 'combat_boss_p2'
      ? 85 // 176 BPM 16th-note grid
      : currentTrack === 'combat_boss'
        ? 93 // 162 BPM 16th-note grid
        : currentTrack === 'combat_dungeon'
          ? 109 // 138 BPM 16th-note grid
          : currentTrack === 'piano'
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
    } else if (currentTrack === 'combat_dungeon') {
      stepCombatDungeon(bgmStep);
    } else if (currentTrack === 'combat_boss') {
      stepCombatBoss(bgmStep);
    } else if (currentTrack === 'combat_boss_p2') {
      stepCombatBossP2(bgmStep);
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
  // --- Action Combat & Forge SFX Helpers (all SSR/Node-safe) ---
  slash(comboStep = 1) {
    const step = Number.isFinite(comboStep) ? Math.max(1, Math.min(3, Math.floor(comboStep))) : 1;
    const mult = step === 3 ? 1.42 : step === 2 ? 1.18 : 1.0;
    // Crisp rising-pitch metallic blade whoosh
    playSfxNoise(0.085, step === 3 ? 0.09 : 0.068, 0, 'bandpass', 1100 * mult, 4600 * mult, 2.3);
    // Razor steel snap harmonic
    playTone(360 * mult, 0.055, 'sawtooth', 0.048, 0, 1280 * mult);
    playTone(720 * mult, 0.07, 'triangle', 0.04, 0.012, 1680 * mult);
    // Combo step 3 finisher: punchy impact sub-thump + bright steel harmonic ring
    if (step === 3) {
      playTone(155, 0.095, 'sine', 0.088, 0.015, 50);
      playTone(1318.51, 0.14, 'square', 0.042, 0.025, 1480);
      playTone(1975.53, 0.18, 'triangle', 0.045, 0.032);
    }
  },
  heavyCrit() {
    // Punchy sub-bass impact thump + crisp crack transient
    playTone(175, 0.14, 'sine', 0.11, 0, 42);
    playTone(260, 0.065, 'square', 0.055, 0, 110);
    playSfxNoise(0.05, 0.085, 0, 'bandpass', 1900, 420, 1.3);
    // Sparkling high major-9th chord chime
    playTone(1046.5, 0.18, 'triangle', 0.055, 0.02);
    playTone(1318.51, 0.2, 'sine', 0.052, 0.042);
    playTone(1567.98, 0.24, 'triangle', 0.055, 0.064);
    playTone(2093.0, 0.3, 'sine', 0.058, 0.088);
  },
  bossBreak() {
    // Dramatic glass-shatter noise sweep + deep shield collapse boom
    playSfxNoise(0.24, 0.105, 0, 'highpass', 5600, 1400, 1.2);
    playTone(145, 0.26, 'sine', 0.11, 0, 40);
    // Crystalline glass shard pings
    playTone(2637.02, 0.075, 'triangle', 0.045, 0.015, 1975.53);
    playTone(3135.96, 0.08, 'sine', 0.04, 0.035, 2349.32);
    playTone(2793.83, 0.09, 'triangle', 0.04, 0.06, 2093.0);
    // Heroic brass chord burst (D major triumphant fanfare stab)
    playTone(293.66, 0.4, 'sawtooth', 0.042, 0.075);
    playTone(440.0, 0.4, 'sawtooth', 0.042, 0.075);
    playTone(587.33, 0.42, 'sawtooth', 0.045, 0.08);
    playTone(739.99, 0.44, 'triangle', 0.052, 0.085);
    playTone(880.0, 0.48, 'triangle', 0.05, 0.09);
  },
  laserWarn() {
    // Escalating twin sci-fi plasma charge siren blips
    playTone(520, 0.11, 'sawtooth', 0.048, 0, 1180);
    playTone(260, 0.11, 'square', 0.032, 0, 590);
    playTone(780, 0.145, 'sawtooth', 0.056, 0.12, 1760);
    playTone(390, 0.145, 'square', 0.036, 0.12, 880);
    playSfxNoise(0.14, 0.045, 0.12, 'bandpass', 1200, 3600, 3.8);
  },
  portalWarp() {
    // Ascending crystalline dimensional whoosh
    playSfxNoise(0.34, 0.075, 0, 'bandpass', 380, 3600, 3.0);
    playTone(329.63, 0.18, 'sine', 0.045, 0, 659.25);
    playTone(493.88, 0.2, 'triangle', 0.048, 0.05, 987.77);
    playTone(659.25, 0.24, 'sine', 0.052, 0.1, 1318.51);
    playTone(987.77, 0.28, 'triangle', 0.05, 0.16, 1975.53);
  },
  allyStrike() {
    // Futuristic orbital lock-on triad
    playTone(880.0, 0.042, 'square', 0.044, 0);
    playTone(1174.66, 0.042, 'square', 0.046, 0.046);
    playTone(1567.98, 0.058, 'square', 0.052, 0.092);
    // Orbital beam descent + plasma detonation impact
    playTone(1960, 0.18, 'sawtooth', 0.058, 0.15, 240);
    playTone(165, 0.22, 'sine', 0.105, 0.16, 44);
    playSfxNoise(0.22, 0.09, 0.16, 'bandpass', 2800, 520, 1.4);
  },
  reforgeSparkle() {
    // Crisp RPG anvil clink (metallic noise snap + ringing inharmonic overtones)
    playSfxNoise(0.028, 0.075, 0, 'bandpass', 4200, 2600, 3.6);
    playTone(1479.98, 0.13, 'triangle', 0.058, 0, 1440);
    playTone(2190.0, 0.16, 'sine', 0.044, 0.004, 2140);
    playTone(3120.0, 0.11, 'sine', 0.032, 0.008);
    // Ascending magical harp shimmer (D Lydian / Maj9 cascade)
    playTone(587.33, 0.16, 'triangle', 0.048, 0.07);
    playTone(739.99, 0.17, 'sine', 0.048, 0.112);
    playTone(880.0, 0.19, 'triangle', 0.05, 0.154);
    playTone(1108.73, 0.21, 'sine', 0.05, 0.196);
    playTone(1174.66, 0.24, 'triangle', 0.052, 0.238);
    playTone(1479.98, 0.28, 'sine', 0.052, 0.28);
    playTone(1760.0, 0.34, 'triangle', 0.048, 0.322);
  },
};
