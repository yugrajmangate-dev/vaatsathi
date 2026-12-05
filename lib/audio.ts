// Voice in: Web Audio → 16 kHz mono 16-bit WAV (one path for Android Chrome and iPhone Safari).
// MediaRecorder is not used: Safari records audio/mp4, which Gemini does not accept (PLAN.md §2).
// Voice out: the same AudioContext plays the TTS WAV, so iOS allows playback after the first tap.

let ctx: AudioContext | null = null;

/** Call inside a user gesture (tap) so iOS unlocks audio. */
export function audioContext(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export const MAX_SECONDS = 15;
const TARGET_RATE = 16_000;

export interface Recorder {
  stop: () => Promise<Blob>; // WAV
  cancel: () => void;
}

export async function startRecording(onLevel: (level: number, seconds: number) => void): Promise<Recorder> {
  const ac = audioContext();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const source = ac.createMediaStreamSource(stream);
  const proc = ac.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  let samples = 0;
  const maxSamples = MAX_SECONDS * ac.sampleRate;

  proc.onaudioprocess = (e) => {
    if (samples >= maxSamples) return;
    const input = e.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(input));
    samples += input.length;
    let sum = 0;
    for (let i = 0; i < input.length; i += 8) sum += input[i] * input[i];
    onLevel(Math.min(1, Math.sqrt(sum / (input.length / 8)) * 4), samples / ac.sampleRate);
  };
  source.connect(proc);
  proc.connect(ac.destination); // required for onaudioprocess to fire in Safari

  const cleanup = () => {
    proc.onaudioprocess = null;
    try {
      source.disconnect();
      proc.disconnect();
    } catch {}
    stream.getTracks().forEach((t) => t.stop());
  };

  return {
    cancel: cleanup,
    stop: async () => {
      cleanup();
      const merged = new Float32Array(samples);
      let off = 0;
      for (const c of chunks) {
        merged.set(c.subarray(0, Math.min(c.length, samples - off)), off);
        off += c.length;
        if (off >= samples) break;
      }
      return encodeWav(downsample(merged, ac.sampleRate, TARGET_RATE), TARGET_RATE);
    },
  };
}

function downsample(buf: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return buf;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(buf.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(buf.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += buf[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(samples: Float32Array, rate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

let current: AudioBufferSourceNode | null = null;

export function stopPlayback() {
  try {
    current?.stop();
  } catch {}
  current = null;
}

/** Plays a WAV through the unlocked AudioContext. Resolves when finished. */
export async function playWav(data: ArrayBuffer): Promise<void> {
  const ac = audioContext();
  const buf = await ac.decodeAudioData(data.slice(0));
  stopPlayback();
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(ac.destination);
  current = src;
  await new Promise<void>((resolve) => {
    src.onended = () => resolve();
    src.start();
  });
}
