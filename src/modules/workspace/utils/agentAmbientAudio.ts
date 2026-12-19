export type AmbientMoodId = "off" | "epic" | "immersive" | "relax" | "focus" | "nature";

export interface AmbientMoodOption {
  id: AmbientMoodId;
  label: string;
  desc: string;
}

export const AMBIENT_MOODS: AmbientMoodOption[] = [
  { id: "off", label: "Tắt", desc: "Im lặng hoàn toàn" },
  { id: "epic", label: "Hào hùng", desc: "Hợp âm điện ảnh, nhịp trống trầm" },
  { id: "immersive", label: "Cuốn hút", desc: "Synth Lo-Fi huyền ảo, sâu lắng" },
  { id: "relax", label: "Thư giãn", desc: "Sóng ấm dịu nhẹ, thả lỏng tâm trí" },
  { id: "focus", label: "Tập trung", desc: "Nền ấm chống ồn & sóng tập trung" },
  { id: "nature", label: "Mưa & Café", desc: "Tiếng mưa nhẹ & không gian quán ấm" },
];

const STORAGE_KEY = "ronsho_ambient_audio_v1";

interface AmbientState {
  mood: AmbientMoodId;
  playing: boolean;
  volume: number;
}

let state: AmbientState = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AmbientState>;
      return {
        mood: parsed.mood && parsed.mood !== "off" ? parsed.mood : "focus",
        playing: false,
        volume: typeof parsed.volume === "number" ? Math.max(0.05, Math.min(1, parsed.volume)) : 0.35,
      };
    }
  } catch {
    // ignore
  }
  return { mood: "focus", playing: false, volume: 0.35 };
})();

type Listener = (s: AmbientState) => void;
const listeners = new Set<Listener>();

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let activeNodes: AudioNode[] = [];
let pulseTimer: number | null = null;

function notify() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mood: state.mood, volume: state.volume }));
  } catch {
    // ignore
  }
  listeners.forEach((fn) => fn({ ...state }));
}

export function getAmbientAudioState(): AmbientState {
  return { ...state };
}

export function subscribeAmbientAudio(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function clearGraph() {
  if (pulseTimer !== null) {
    window.clearInterval(pulseTimer);
    pulseTimer = null;
  }
  activeNodes.forEach((n) => {
    try {
      if ("stop" in n && typeof (n as OscillatorNode).stop === "function") {
        (n as OscillatorNode).stop();
      }
      n.disconnect();
    } catch {
      // ignore
    }
  });
  activeNodes = [];
}

function createNoiseBuffer(audioCtx: AudioContext, brown: boolean): AudioBuffer {
  const length = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    } else {
      last = 0.96 * last + 0.04 * white;
      data[i] = last * 2.2;
    }
  }
  return buffer;
}

function addPad(audioCtx: AudioContext, dest: AudioNode, freqs: number[], type: OscillatorType, gainAmt: number, cutoff: number) {
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const g = audioCtx.createGain();
  g.gain.value = gainAmt;
  filter.connect(g);
  g.connect(dest);
  activeNodes.push(filter, g);

  freqs.forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 4;
    osc.connect(filter);
    osc.start();
    activeNodes.push(osc);
  });
}

export function stopAmbientAudio(): void {
  clearGraph();
  state = { ...state, playing: false };
  notify();
}

export function setAmbientVolume(volume: number): void {
  const clamped = Math.max(0.05, Math.min(1, volume));
  state = { ...state, volume: clamped };
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(clamped * 0.45, ctx.currentTime, 0.08);
  }
  notify();
}

export function startAmbientAudio(mood: AmbientMoodId, volume?: number): void {
  if (mood === "off") {
    state = { ...state, mood: "off", playing: false };
    clearGraph();
    notify();
    return;
  }
  if (typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  if (!ctx) {
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  clearGraph();
  const nextVol = typeof volume === "number" ? Math.max(0.05, Math.min(1, volume)) : state.volume;
  masterGain!.gain.setTargetAtTime(nextVol * 0.45, ctx.currentTime, 0.12);

  if (mood === "epic") {
    addPad(ctx, masterGain!, [65.41, 98.0, 130.81, 196.0], "sawtooth", 0.22, 420);
    pulseTimer = window.setInterval(() => {
      if (!ctx || !masterGain) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(92, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.35);
      g.gain.setValueAtTime(0.32, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(g);
      g.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.48);
    }, 1600);
  } else if (mood === "immersive") {
    addPad(ctx, masterGain!, [110, 164.81, 196, 246.94], "triangle", 0.26, 680);
    const notes = [220, 261.63, 329.63, 392, 329.63, 293.66];
    let step = 0;
    pulseTimer = window.setInterval(() => {
      if (!ctx || !masterGain) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = notes[step++ % notes.length];
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
      osc.connect(g);
      g.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + 1.15);
    }, 900);
  } else if (mood === "relax") {
    addPad(ctx, masterGain!, [174.61, 220, 261.63, 329.63], "sine", 0.24, 520);
  } else if (mood === "focus") {
    addPad(ctx, masterGain!, [130.81, 196.0, 293.66], "sine", 0.16, 380);
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, true);
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = 0.28;
    src.connect(g);
    g.connect(masterGain!);
    src.start();
    activeNodes.push(src, g);
  } else if (mood === "nature") {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, false);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 950;
    filter.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.value = 0.36;
    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain!);
    src.start();
    activeNodes.push(src, filter, g);
    addPad(ctx, masterGain!, [146.83, 220.0], "sine", 0.1, 320);
  }

  state = { mood, playing: true, volume: nextVol };
  notify();
}

export function toggleAmbientAudio(): void {
  if (state.playing) {
    stopAmbientAudio();
  } else {
    startAmbientAudio(state.mood === "off" ? "focus" : state.mood);
  }
}
