import React, { useMemo } from "react";
import { AudioLines, Brain, Gauge, MessagesSquare, Mic2 } from "lucide-react";

/** One Gemini 3.8 Live prebuilt voice, enriched with Vietnamese timbre/warmth material. */
export interface VoiceCatalogVoice {
  /** Gemini prebuilt voice name, e.g. "Aoede", "Charon", "Puck". */
  name: string;
  /** Vietnamese timbre tags shown as chips in the studio picker. */
  tags: string[];
  /** Perceived warmth on a 1 (cool/sharp) .. 5 (very warm) scale. */
  warmth: number;
  /** Vietnamese one-line character description. */
  description: string;
}

/** A voice texture/style preset that steers the Live model persona. */
export interface VoiceCatalogTexture {
  id:
    | "warm_partner"
    | "sharp_strategist"
    | "storyteller"
    | "founder_energy"
    | "minimal_focus"
    | "red_team_critic";
  /** Vietnamese display label, e.g. "Ấm áp Đồng hành". */
  label: string;
  /** Persona instruction folded into the Live system instruction. */
  instruction: string;
}

export type VoiceTextureId = VoiceCatalogTexture["id"];

/** Live model variants offered by the Wave 1A+1B voice studio. */
export interface LiveVoiceModelOption {
  id: "gemini-3.8-live" | "gemini-3.8-live-extended-thinking";
  label: string;
  hint: string;
}

export interface VoiceStudioSettings {
  /** Selected Gemini prebuilt voice name. */
  voiceName: string;
  /** Selected texture/style preset id. */
  textureId: VoiceTextureId;
  /** Selected Live model id. */
  modelId: LiveVoiceModelOption["id"];
  /** Allow barge-in: user speech interrupts model playback. */
  bargeIn: boolean;
  /** Speech rate multiplier (0.5 .. 1.5). */
  speechRate: number;
}

export const DEFAULT_VOICE_STUDIO_SETTINGS: VoiceStudioSettings = {
  voiceName: "Puck",
  textureId: "warm_partner",
  modelId: "gemini-3.8-live",
  bargeIn: true,
  speechRate: 1.05,
};

/** Built-in catalog for the 8 Gemini 3.8 Live voices (clean fallback when the API catalog is unreachable). */
export const GEMINI_LIVE_VOICES: VoiceCatalogVoice[] = [
  {
    name: "Aoede",
    tags: ["Sáng & thoáng", "Ấm vừa", "Nữ mềm mại"],
    warmth: 4,
    description: "Giọng nữ sáng, thoáng, dễ nghe lâu — hợp trò chuyện hằng ngày.",
  },
  {
    name: "Charon",
    tags: ["Trầm & rõ chữ", "Điềm tĩnh", "Nam trung tính"],
    warmth: 3,
    description: "Giọng nam trầm, phát âm rõ ràng — hợp đọc báo cáo, hướng dẫn.",
  },
  {
    name: "Fenrir",
    tags: ["Nội lực & sôi nổi", "Sắc nét", "Nam mạnh mẽ"],
    warmth: 2,
    description: "Giọng nam đầy năng lượng, dứt khoát — hợp cổ vũ, điều phối nhanh.",
  },
  {
    name: "Kore",
    tags: ["Chắc & dứt khoát", "Tin cậy", "Nữ chuyên nghiệp"],
    warmth: 3,
    description: "Giọng nữ vững vàng, tự tin — hợp cố vấn chiến lược, điều hành.",
  },
  {
    name: "Puck",
    tags: ["Linh hoạt & vui tươi", "Gần gũi", "Nam trẻ trung"],
    warmth: 5,
    description: "Giọng nam trẻ trung, thân thiện — người bạn đồng hành ấm áp nhất.",
  },
  {
    name: "Leda",
    tags: ["Trẻ trung & nhẹ nhàng", "Trong trẻo", "Nữ tươi sáng"],
    warmth: 5,
    description: "Giọng nữ trẻ, nhẹ và tươi — hợp kể chuyện, dẫn dắt thân mật.",
  },
  {
    name: "Orus",
    tags: ["Trầm ấm & vững chãi", "Uy tín", "Nam trưởng thành"],
    warmth: 4,
    description: "Giọng nam trưởng thành, ấm và uy tín — hợp cố vấn, thuyết trình.",
  },
  {
    name: "Zephyr",
    tags: ["Rõ ràng & tươi sáng", "Trung tính", "Giọng sáng"],
    warmth: 3,
    description: "Giọng sáng, trung tính, dễ hiểu — hợp tóm tắt ngắn gọn, thông báo.",
  },
];

/** Built-in catalog for the 6 voice textures/styles (clean fallback). */
export const VOICE_TEXTURES: VoiceCatalogTexture[] = [
  {
    id: "warm_partner",
    label: "Ấm áp Đồng hành",
    instruction:
      "Speak Vietnamese like a warm, attentive partner: gentle pace, supportive tone, short natural sentences, always acknowledge what the user just said before answering.",
  },
  {
    id: "sharp_strategist",
    label: "Chuyên gia Chiến lược",
    instruction:
      "Speak Vietnamese like a sharp strategist: precise, structured, numbers-first. Lead with the conclusion, then the trade-offs, then the single recommended next step.",
  },
  {
    id: "storyteller",
    label: "Kể chuyện Truyền cảm",
    instruction:
      "Speak Vietnamese like a compelling storyteller: vivid but concise imagery, emotional beats, end with a memorable closing line.",
  },
  {
    id: "founder_energy",
    label: "Năng lượng Khởi nghiệp",
    instruction:
      "Speak Vietnamese with founder energy: upbeat, decisive, action-oriented. Turn every answer into one concrete move the user can take now.",
  },
  {
    id: "minimal_focus",
    label: "Tối giản Tập trung",
    instruction:
      "Speak Vietnamese minimally and focused: the fewest words that still answer completely. No filler, no pleasantries, calm steady pace.",
  },
  {
    id: "red_team_critic",
    label: "Phản biện Sắc bén",
    instruction:
      "Speak Vietnamese like a respectful red-team critic: challenge assumptions directly, name the weakest point, propose the falsification test. Sharp but never rude.",
  },
];

/** The two Live model variants offered in the studio toggle. */
export const LIVE_VOICE_MODELS: LiveVoiceModelOption[] = [
  {
    id: "gemini-3.8-live",
    label: "gemini-3.8-live",
    hint: "Độ trễ thấp, đối thoại tức thời",
  },
  {
    id: "gemini-3.8-live-extended-thinking",
    label: "gemini-3.8-live-extended-thinking",
    hint: "Suy luận sâu hơn cho câu hỏi khó",
  },
];

export interface VoiceStudioControlsProps {
  value: VoiceStudioSettings;
  onChange: (patch: Partial<VoiceStudioSettings>) => void;
  /** Optional voices coming from GET /api/v1/workspace/voice/catalog (merged over built-ins). */
  catalogVoices?: VoiceCatalogVoice[];
  /** Optional textures coming from GET /api/v1/workspace/voice/catalog (merged over built-ins). */
  catalogTextures?: VoiceCatalogTexture[];
  disabled?: boolean;
  "data-testid"?: string;
}

function mergeVoices(catalog?: VoiceCatalogVoice[]): VoiceCatalogVoice[] {
  if (!catalog || catalog.length === 0) return GEMINI_LIVE_VOICES;
  const byName = new Map(GEMINI_LIVE_VOICES.map((v) => [v.name.toLowerCase(), v]));
  const merged = catalog.map((entry) => {
    const builtin = byName.get(entry.name.toLowerCase());
    return {
      name: entry.name,
      tags: entry.tags?.length ? entry.tags : builtin?.tags ?? [],
      warmth: entry.warmth || builtin?.warmth || 3,
      description: entry.description || builtin?.description || "",
    };
  });
  // Keep every built-in voice reachable even if the catalog omits one.
  const seen = new Set(merged.map((v) => v.name.toLowerCase()));
  for (const voice of GEMINI_LIVE_VOICES) {
    if (!seen.has(voice.name.toLowerCase())) merged.push(voice);
  }
  return merged;
}

function mergeTextures(catalog?: VoiceCatalogTexture[]): VoiceCatalogTexture[] {
  if (!catalog || catalog.length === 0) return VOICE_TEXTURES;
  const byId = new Map(VOICE_TEXTURES.map((t) => [t.id, t]));
  const merged = catalog
    .map((entry) => {
      const builtin = byId.get(entry.id);
      if (!builtin && !entry.label) return null;
      return {
        id: entry.id,
        label: entry.label || builtin?.label || entry.id,
        instruction: entry.instruction || builtin?.instruction || "",
      } as VoiceCatalogTexture;
    })
    .filter((t): t is VoiceCatalogTexture => t !== null);
  const seen = new Set(merged.map((t) => t.id));
  for (const texture of VOICE_TEXTURES) {
    if (!seen.has(texture.id)) merged.push(texture);
  }
  return merged;
}

function WarmthMeter({ warmth }: { warmth: number }) {
  const filled = Math.max(1, Math.min(5, Math.round(warmth)));
  return (
    <span
      className="inline-flex items-center gap-0.5 shrink-0"
      role="img"
      aria-label={`Độ ấm giọng ${filled}/5`}
      title={`Độ ấm giọng ${filled}/5`}
    >
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className={`h-1.5 w-1.5 rounded-full ${step <= filled ? "bg-[#FF790F]" : "bg-[#2E3235]"}`}
        />
      ))}
    </span>
  );
}

/**
 * Rich voice-materials studio controls for the Gemini 3.8 Live voice:
 * 8-voice picker with Vietnamese timbre/warmth tags, 6 texture presets,
 * Live model toggle, barge-in switch and a speech-rate slider.
 */
export const VoiceStudioControls: React.FC<VoiceStudioControlsProps> = ({
  value,
  onChange,
  catalogVoices,
  catalogTextures,
  disabled = false,
  "data-testid": testId = "voice-studio-controls",
}) => {
  const voices = useMemo(() => mergeVoices(catalogVoices), [catalogVoices]);
  const textures = useMemo(() => mergeTextures(catalogTextures), [catalogTextures]);

  return (
    <div data-testid={testId} className="space-y-3">
      {/* ── Gemini voice picker (rich cards) ─────────────────────────────── */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-medium text-[#9A9E96]">
          <Mic2 className="w-3 h-3 text-[#FF790F]" aria-hidden="true" />
          <span>Giọng Gemini 3.8 Live — chất giọng &amp; độ ấm</span>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Chọn giọng Gemini Live">
          {voices.map((voice) => {
            const selected = value.voiceName.toLowerCase() === voice.name.toLowerCase();
            return (
              <button
                key={voice.name}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                data-testid={`voice-card-${voice.name}`}
                onClick={() => onChange({ voiceName: voice.name })}
                title={voice.description || voice.name}
                className={`min-w-0 rounded-xl border px-2.5 py-2 text-left transition-colors disabled:opacity-50 ${
                  selected
                    ? "border-[#FF790F]/60 bg-[#24160B] text-[#FFB370]"
                    : "border-[#2A2C2E] bg-[#151719] text-[#C9CDC6] hover:border-[#3D4045] hover:text-white"
                }`}
              >
                <span className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                    <AudioLines className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{voice.name}</span>
                  </span>
                  <WarmthMeter warmth={voice.warmth} />
                </span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {voice.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-full px-1.5 py-px text-[9px] leading-tight ${
                        selected ? "bg-[#FF790F]/15 text-[#FFB370]" : "bg-[#1E2124] text-[#8E938B]"
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </span>
                {voice.description && (
                  <span className="mt-1 block text-[10px] leading-snug text-[#8E938B]">
                    {voice.description}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Texture / style picker ───────────────────────────────────────── */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-medium text-[#9A9E96]">
          <MessagesSquare className="w-3 h-3 text-[#87C9AB]" aria-hidden="true" />
          <span>Chất giọng / Phong cách (texture)</span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Chọn phong cách giọng nói">
          {textures.map((texture) => {
            const selected = value.textureId === texture.id;
            return (
              <button
                key={texture.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                data-testid={`voice-texture-${texture.id}`}
                title={texture.instruction || texture.label}
                onClick={() => onChange({ textureId: texture.id })}
                className={`h-7 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                  selected
                    ? "border-[#87C9AB]/60 bg-[#164E3F]/50 text-[#A9DFC2]"
                    : "border-[#2A2C2E] bg-[#151719] text-[#B8BCB4] hover:text-white hover:border-[#3D4045]"
                }`}
              >
                {texture.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Model toggle + barge-in + speech rate ────────────────────────── */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-medium text-[#9A9E96]">
            <Brain className="w-3 h-3 text-[#FF790F]" aria-hidden="true" />
            <span>Model Live</span>
          </div>
          <div
            className="grid w-full grid-cols-1 sm:grid-cols-2 gap-1 rounded-lg border border-[#2C2F32] bg-[#181A1C] p-1"
            role="radiogroup"
            aria-label="Chọn model Gemini Live"
          >
            {LIVE_VOICE_MODELS.map((model) => {
              const selected = value.modelId === model.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  data-testid={`voice-live-model-${model.id}`}
                  onClick={() => onChange({ modelId: model.id })}
                  className={`rounded-md px-2 py-1.5 text-left transition-colors disabled:opacity-50 ${
                    selected ? "bg-[#FF790F] text-[#101010]" : "text-[#9A9E96] hover:text-white"
                  }`}
                >
                  <span className="block truncate font-mono text-[11px] font-semibold">{model.label}</span>
                  <span className={`block truncate text-[9.5px] ${selected ? "text-[#101010]/70" : "text-[#767A74]"}`}>
                    {model.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={value.bargeIn}
            disabled={disabled}
            data-testid="voice-barge-in-toggle"
            onClick={() => onChange({ bargeIn: !value.bargeIn })}
            title="Barge-in: anh nói chen vào để ngắt giọng AI ngay"
            className={`inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
              value.bargeIn
                ? "border-[#FF790F]/50 bg-[#24160B] text-[#FFB370]"
                : "border-[#2A2C2E] bg-[#151719] text-[#9A9E96] hover:text-white"
            }`}
          >
            <span
              className={`relative h-4 w-7 rounded-full transition-colors ${value.bargeIn ? "bg-[#FF790F]" : "bg-[#33373B]"}`}
              aria-hidden="true"
            >
              <span
                className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${value.bargeIn ? "left-3.5" : "left-0.5"}`}
              />
            </span>
            <span>Nói chen ngang</span>
          </button>
        </div>
      </div>

      {/* ── Speech rate slider ───────────────────────────────────────────── */}
      <div>
        <div className="mb-1 flex items-center justify-between text-[10.5px] font-medium text-[#9A9E96]">
          <span className="inline-flex items-center gap-1.5">
            <Gauge className="w-3 h-3 text-[#87C9AB]" aria-hidden="true" />
            Tốc độ đọc
          </span>
          <span data-testid="voice-speech-rate-value" className="font-mono tabular-nums text-[#D4D6D0]">
            {value.speechRate.toFixed(2)}x
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            disabled={disabled}
            value={value.speechRate}
            data-testid="voice-speech-rate-slider"
            aria-label="Tốc độ đọc giọng nói"
            onChange={(e) => onChange({ speechRate: parseFloat(e.target.value) })}
            className="h-8 flex-1 cursor-pointer accent-[#FF790F] disabled:opacity-50"
          />
          {[0.85, 1.0, 1.15, 1.3].map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              data-testid={`voice-speech-rate-preset-${preset}`}
              onClick={() => onChange({ speechRate: preset })}
              className={`h-6 w-11 shrink-0 rounded text-[10.5px] font-mono transition-colors disabled:opacity-50 ${
                Math.abs(value.speechRate - preset) < 0.03
                  ? "bg-[#FF790F] text-[#101010] font-semibold"
                  : "text-[#9A9E96] hover:text-white hover:bg-[#24272A]"
              }`}
            >
              {preset}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VoiceStudioControls;
