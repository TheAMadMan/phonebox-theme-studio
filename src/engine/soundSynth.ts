import { SoundSlot, SoundSlotSpec, SynthPresetId } from './recipe';

export interface SynthPresetInfo {
  id: SynthPresetId;
  label: string;
  description: string;
  defaultPitch: number;
  defaultDecay: number;
}

export const SYNTH_PRESETS: readonly SynthPresetInfo[] = [
  { id: 'mechanical-click', label: 'Mechanical Click', description: 'Crisp tactile key switch', defaultPitch: 1.0, defaultDecay: 0.25 },
  { id: 'soft-wood', label: 'Soft Wood', description: 'Warm hollow knock', defaultPitch: 0.9, defaultDecay: 0.3 },
  { id: 'glass-chime', label: 'Glass Chime', description: 'Bright harmonic bell', defaultPitch: 1.0, defaultDecay: 0.6 },
  { id: 'brass-ping', label: 'Brass Ping', description: 'Metallic studio ring', defaultPitch: 1.0, defaultDecay: 0.55 },
  { id: 'retro-blip', label: 'Retro Blip', description: '8-bit square chirp', defaultPitch: 1.0, defaultDecay: 0.35 },
  { id: 'guild-horn', label: 'Guild Chord', description: 'Warm heroic fifth', defaultPitch: 1.0, defaultDecay: 0.85 },
  { id: 'minimal-sine', label: 'Minimal Sine', description: 'Clean subtle pip', defaultPitch: 1.0, defaultDecay: 0.28 },
  { id: 'warm-thock', label: 'Warm Thock', description: 'Deep damped press', defaultPitch: 0.85, defaultDecay: 0.3 },
];

const SAMPLE_RATE = 22050;

export function encodeWavMono16(samples: Float32Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

function slotBaseDuration(slot: SoundSlot, decay: number): number {
  const d = Math.max(0.1, Math.min(1.0, decay));
  switch (slot) {
    case 'tap':
      return 0.04 + d * 0.1;
    case 'page':
      return 0.08 + d * 0.18;
    case 'notify':
      return 0.18 + d * 0.35;
    case 'finish':
      return 0.28 + d * 0.52;
    case 'approval':
      return 0.3 + d * 0.55;
  }
}

// Deterministic pseudo-random noise so WAV exports are reproducible.
function seededNoise(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function renderTone(
  samples: Float32Array,
  startSec: number,
  durSec: number,
  freqStart: number,
  freqEnd: number,
  amp: number,
  wave: 'sine' | 'triangle' | 'square',
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= samples.length) continue;
    const t = i / len;
    const freq = freqStart + (freqEnd - freqStart) * t;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const attack = Math.min(1, i / Math.max(1, SAMPLE_RATE * 0.004));
    const env = attack * Math.pow(1 - t, 1.8);
    let val = 0;
    if (wave === 'sine') val = Math.sin(phase);
    else if (wave === 'triangle') val = (2 / Math.PI) * Math.asin(Math.sin(phase));
    else val = Math.sin(phase) >= 0 ? 0.65 : -0.65;
    samples[idx] += val * env * amp;
  }
}

export function synthesizeSlotWav(slot: SoundSlot, spec: SoundSlotSpec): Uint8Array {
  const pitch = Math.max(0.5, Math.min(2.0, Number.isFinite(spec.pitch) ? spec.pitch : 1));
  const decay = Math.max(0.1, Math.min(1.0, Number.isFinite(spec.decay) ? spec.decay : 0.4));
  const volume = Math.max(0.05, Math.min(1.0, Number.isFinite(spec.volume) ? spec.volume : 0.65));
  const duration = slotBaseDuration(slot, decay);
  const totalSamples = Math.max(512, Math.floor(duration * SAMPLE_RATE));
  const samples = new Float32Array(totalSamples);
  const rand = seededNoise(slot.length * 919 + spec.preset.length * 131);

  switch (spec.preset) {
    case 'mechanical-click': {
      for (let i = 0; i < Math.min(totalSamples, Math.floor(0.018 * SAMPLE_RATE)); i++) {
        const env = Math.pow(1 - i / (0.018 * SAMPLE_RATE), 2.8);
        samples[i] += rand() * env * 0.65;
      }
      renderTone(samples, 0, duration * 0.8, 1280 * pitch, 340 * pitch, 0.55, 'triangle');
      if (slot === 'approval' || slot === 'finish') {
        renderTone(samples, duration * 0.35, duration * 0.55, 1520 * pitch, 1480 * pitch, 0.42, 'triangle');
      }
      break;
    }
    case 'soft-wood': {
      renderTone(samples, 0, duration * 0.9, 460 * pitch, 240 * pitch, 0.75, 'sine');
      renderTone(samples, 0, duration * 0.45, 920 * pitch, 640 * pitch, 0.25, 'triangle');
      if (slot === 'finish' || slot === 'approval') {
        renderTone(samples, duration * 0.38, duration * 0.52, 620 * pitch, 480 * pitch, 0.55, 'sine');
      }
      break;
    }
    case 'glass-chime': {
      renderTone(samples, 0, duration, 880 * pitch, 876 * pitch, 0.48, 'sine');
      renderTone(samples, 0, duration * 0.8, 1760 * pitch, 1752 * pitch, 0.24, 'sine');
      if (slot === 'finish' || slot === 'approval' || slot === 'notify') {
        renderTone(samples, duration * 0.24, duration * 0.76, 1318.5 * pitch, 1315 * pitch, 0.42, 'sine');
      }
      break;
    }
    case 'brass-ping': {
      renderTone(samples, 0, duration, 587.3 * pitch, 585 * pitch, 0.48, 'triangle');
      renderTone(samples, 0, duration * 0.75, 1174.6 * pitch, 1170 * pitch, 0.22, 'sine');
      if (slot === 'approval' || slot === 'finish') {
        renderTone(samples, duration * 0.28, duration * 0.72, 880 * pitch, 876 * pitch, 0.45, 'triangle');
      }
      break;
    }
    case 'retro-blip': {
      if (slot === 'tap' || slot === 'page') {
        renderTone(samples, 0, duration, 620 * pitch, 880 * pitch, 0.42, 'square');
      } else if (slot === 'approval') {
        renderTone(samples, 0, duration * 0.32, 520 * pitch, 520 * pitch, 0.36, 'square');
        renderTone(samples, duration * 0.34, duration * 0.32, 780 * pitch, 780 * pitch, 0.36, 'square');
        renderTone(samples, duration * 0.68, duration * 0.32, 1040 * pitch, 1040 * pitch, 0.36, 'square');
      } else {
        renderTone(samples, 0, duration * 0.45, 520 * pitch, 780 * pitch, 0.38, 'square');
        renderTone(samples, duration * 0.45, duration * 0.55, 780 * pitch, 1040 * pitch, 0.38, 'square');
      }
      break;
    }
    case 'guild-horn': {
      renderTone(samples, 0, duration, 293.7 * pitch, 293.7 * pitch, 0.38, 'triangle');
      renderTone(samples, duration * 0.08, duration * 0.92, 440 * pitch, 440 * pitch, 0.34, 'triangle');
      if (slot === 'finish' || slot === 'approval') {
        renderTone(samples, duration * 0.2, duration * 0.8, 587.3 * pitch, 587.3 * pitch, 0.3, 'sine');
      }
      break;
    }
    case 'warm-thock': {
      renderTone(samples, 0, duration * 0.85, 220 * pitch, 95 * pitch, 0.85, 'sine');
      for (let i = 0; i < Math.min(totalSamples, Math.floor(0.012 * SAMPLE_RATE)); i++) {
        samples[i] += rand() * Math.pow(1 - i / (0.012 * SAMPLE_RATE), 2.2) * 0.22;
      }
      break;
    }
    case 'minimal-sine':
    default: {
      const f1 = slot === 'tap' ? 760 : slot === 'page' ? 540 : slot === 'notify' ? 660 : 587.3;
      const f2 = slot === 'page' ? 420 : slot === 'finish' ? 880 : slot === 'approval' ? 987.7 : f1 * 0.96;
      renderTone(samples, 0, duration, f1 * pitch, f2 * pitch, 0.55, 'sine');
      break;
    }
  }

  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.001 ? (volume * 0.88) / peak : 0;
  for (let i = 0; i < samples.length; i++) {
    samples[i] *= scale;
  }

  return encodeWavMono16(samples, SAMPLE_RATE);
}
