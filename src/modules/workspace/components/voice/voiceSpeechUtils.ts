import type { VoiceCatalogTexture, VoiceCatalogVoice, VoiceTextureId } from "./VoiceStudioControls";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

export interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: {
    resultIndex: number;
    results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
  }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const VALID_TEXTURE_IDS: VoiceTextureId[] = [
  "warm_partner", "sharp_strategist", "storyteller",
  "founder_energy", "minimal_focus", "red_team_critic",
];

export function stripMarkdownForSpeech(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/```[\s\S]*?```/g, " (đoạn mã) ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>-]+/g, " ")
    .replace(/\|/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecInstance) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecInstance;
    webkitSpeechRecognition?: new () => SpeechRecInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function primeBrowserSpeechSynthesis(speakerOn: boolean): void {
  if (!speakerOn || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.resume();
    const warm = new SpeechSynthesisUtterance(" ");
    warm.volume = 0;
    warm.rate = 2;
    window.speechSynthesis.speak(warm);
  } catch {
    // ignore autoplay unlock errors
  }
}

export async function loadVoiceCatalogFromApi(): Promise<{
  voices: VoiceCatalogVoice[];
  textures: VoiceCatalogTexture[];
} | null> {
  try {
    const res = await fetch("/api/v1/workspace/voice/catalog");
    if (!res.ok) return null;
    const data = await res.json();
    const rawVoices = Array.isArray(data?.voices) ? data.voices : [];
    const voices: VoiceCatalogVoice[] = rawVoices.map((v: Record<string, unknown>) => ({
      name: String(v.voice_name ?? v.name ?? "Unknown"),
      tags: Array.isArray(v.tags) ? (v.tags as string[]) : [],
      warmth: v.warmth === "cao" ? 5 : v.warmth === "trung binh" ? 3 : Number(v.warmth) || 3,
      description: String(v.description ?? v.vi_label ?? ""),
    }));
    const rawTextures = Array.isArray(data?.textures) ? data.textures : [];
    const textures: VoiceCatalogTexture[] = rawTextures
      .filter((t: Record<string, unknown>) => VALID_TEXTURE_IDS.includes(String(t.texture_id ?? t.id) as VoiceTextureId))
      .map((t: Record<string, unknown>) => ({
        id: String(t.texture_id ?? t.id) as VoiceTextureId,
        label: String(t.label ?? t.texture_id ?? t.id ?? "Texture"),
        instruction: String(t.system_style_prompt ?? t.instruction ?? ""),
      }));
    return { voices, textures };
  } catch {
    return null;
  }
}

export function createBrowserSpeechRec(opts: {
  lang: string;
  finalBufferRef: { current: string };
  setInterimText: (v: string) => void;
  setStatusNotice: (v: string | null) => void;
  setIsListening: (v: boolean) => void;
  clearSilenceTimer: () => void;
  scheduleAutoSubmit: (combined: string) => void;
  onSubmit: (text: string) => void;
  clearRecognitionRef: () => void;
}): SpeechRecInstance | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = opts.lang;
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (event) => {
    let interim = "";
    let finalChunk = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res?.[0]?.transcript ?? "";
      if (res?.isFinal) finalChunk += text + " ";
      else interim += text;
    }
    if (finalChunk.trim()) opts.finalBufferRef.current = `${opts.finalBufferRef.current} ${finalChunk}`.trim();
    const combined = `${opts.finalBufferRef.current} ${interim}`.trim();
    opts.setInterimText(combined);
    opts.clearSilenceTimer();
    if (combined.length > 0) opts.scheduleAutoSubmit(combined);
  };
  rec.onerror = (ev) => {
    const err = ev?.error || "unknown";
    if (err === "not-allowed" || err === "service-not-allowed") {
      opts.setStatusNotice("Chưa được cấp quyền Micro. Anh hãy bật quyền Mic trong trình duyệt.");
    } else if (err !== "no-speech" && err !== "aborted") {
      opts.setStatusNotice(`Lỗi nhận diện giọng nói (${err}). Chạm Mic để thử lại.`);
    }
    opts.setIsListening(false);
  };
  rec.onend = () => {
    opts.setIsListening(false);
    opts.clearRecognitionRef();
    if (opts.finalBufferRef.current.trim()) opts.onSubmit(opts.finalBufferRef.current);
  };
  return rec;
}
