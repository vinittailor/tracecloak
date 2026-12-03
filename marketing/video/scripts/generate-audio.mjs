import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const OUT_DIR = path.resolve(import.meta.dirname, '..', 'public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
  console.log(`Generated ${filename} (${(numSamples / SAMPLE_RATE).toFixed(2)}s)`);
}

function makeRng(seedStart = 1337) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// 1. Warm Rhodes / Lo-Fi Tech-SaaS BGM (31.5s @ 105 BPM)
function generateBgm() {
  const durationSec = 31.5;
  const totalSamples = Math.floor(durationSec * SAMPLE_RATE);
  const samples = new Float32Array(totalSamples);
  const rand = makeRng(2026);

  // Lush Jazz/SaaS voicing: Dm9 -> Bbmaj7 -> Fmaj7 -> C6 (2.2857s per bar @ 105 BPM)
  const bpm = 105;
  const secPerBeat = 60 / bpm;
  const secPerBar = secPerBeat * 4;

  const chords = [
    [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
    [233.08, 293.66, 349.23, 440.0],         // Bbmaj7
    [174.61, 261.63, 329.63, 440.0],         // Fmaj7
    [261.63, 329.63, 392.0, 440.0],          // C6
  ];
  const roots = [73.42, 58.27, 87.31, 65.41]; // D2, Bb1, F2, C2

  let lpHat = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const beat = t / secPerBeat;
    const barIdx = Math.floor(t / secPerBar) % chords.length;
    const barTime = t % secPerBar;
    const beatTime = t % secPerBeat;
    const chord = chords[barIdx];
    const root = roots[barIdx];

    const fadeIn = Math.min(1, t / 0.6);
    const fadeOut = t > 28.5 ? Math.max(0, 1 - (t - 28.5) / 3.0) : 1;

    // Electric Piano (Rhodes-style): smooth attack + warm harmonics + gentle chorus detune
    const keyAttack = Math.min(1, barTime / 0.018);
    const keyDecay = Math.exp(-barTime * 0.85);
    let epiano = 0;
    for (let n = 0; n < chord.length; n++) {
      const f = chord[n];
      const stagger = Math.max(0, barTime - n * 0.022);
      const env = stagger > 0 ? Math.min(1, stagger / 0.015) * Math.exp(-stagger * 0.9) : 0;
      const tone =
        Math.sin(2 * Math.PI * f * t) * 0.65 +
        Math.sin(2 * Math.PI * (f + 1.2) * t) * 0.2 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.14 * Math.exp(-stagger * 4.5);
      epiano += tone * env * 0.11;
    }

    // Warm Sub-Bass (smooth 20ms attack, sustained)
    const bassAttack = Math.min(1, beatTime / 0.02);
    const bassEnv = bassAttack * Math.exp(-beatTime * 2.2);
    const bass =
      (Math.sin(2 * Math.PI * root * t) * 0.8 + Math.sin(2 * Math.PI * root * 2 * t) * 0.15) *
      bassEnv *
      0.28;

    // Soft Kick on beats 0 & 2, gentle brushed shaker/rim on beats 1 & 3 (starts at 4s)
    let drums = 0;
    if (t >= 3.8) {
      const beatInBar = Math.floor(beat) % 4;
      if (beatInBar === 0 || beatInBar === 2) {
        const kEnv = Math.exp(-beatTime * 16);
        const kFreq = 48 + 75 * Math.exp(-beatTime * 40);
        drums += Math.sin(2 * Math.PI * kFreq * beatTime) * kEnv * 0.26;
      }
      if ((beatInBar === 1 || beatInBar === 3) && beatTime < 0.045) {
        const n = rand() * 2 - 1;
        lpHat = lpHat * 0.5 + n * 0.5;
        const hpNoise = n - lpHat; // Crisp high-frequency brush
        drums += hpNoise * Math.exp(-beatTime * 75) * 0.11;
      }
    }

    // Soft tanh-like saturation for analog warmth
    const raw = (epiano * keyAttack * (0.6 + 0.4 * keyDecay) + bass + drums) * fadeIn * fadeOut;
    samples[i] = Math.tanh(raw * 0.9) * 0.72;
  }

  writeWav('bgm.wav', samples);
}

// 2. Real Tactile Mouse Click (45ms: crisp micro-transient + woody body + micro-release)
function generateClick() {
  const totalSamples = Math.floor(0.045 * SAMPLE_RATE);
  const samples = new Float32Array(totalSamples);
  const rand = makeRng(9001);

  let prev = 0;
  let bp = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const white = rand() * 2 - 1;
    // Bandpass-ish crisp transient
    const hp = white - prev;
    prev = white * 0.65;
    bp = bp * 0.55 + hp * 0.45;

    // Primary click down at t=0..12ms + subtle switch release at t=18..28ms
    const downEnv = Math.exp(-t * 420);
    const body = Math.sin(2 * Math.PI * 240 * t) * Math.exp(-t * 280) * 0.35;
    const upDt = t - 0.018;
    const upEnv = upDt > 0 ? Math.exp(-upDt * 520) * 0.45 : 0;

    samples[i] = (bp * (downEnv + upEnv) * 0.9 + body) * 0.85;
  }
  writeWav('click.wav', samples);
}

// 3. Smooth Airy UI Transition Whoosh (320ms swept resonant filter)
function generateWhoosh() {
  const dur = 0.32;
  const totalSamples = Math.floor(dur * SAMPLE_RATE);
  const samples = new Float32Array(totalSamples);
  const rand = makeRng(777);

  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const progress = t / dur;
    const noise = rand() * 2 - 1;

    // Smooth bell envelope
    const env = Math.pow(Math.sin(progress * Math.PI), 1.6);
    // Sweep cutoff up then down
    const cutoff = 0.03 + 0.16 * Math.sin(progress * Math.PI);
    lp1 += cutoff * (noise - lp1);
    lp2 += cutoff * (lp1 - lp2);

    samples[i] = lp2 * env * 1.1;
  }
  writeWav('whoosh.wav', samples);
}

generateBgm();
generateClick();
generateWhoosh();
