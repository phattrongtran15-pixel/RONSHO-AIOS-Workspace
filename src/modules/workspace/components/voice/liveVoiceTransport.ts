import { connectGeminiLiveSession, type GeminiLiveBridgeHandle } from "../../utils/liveAudio/geminiLiveBridge";
import type { AudioStreamer } from "../../utils/liveAudio/audio-streamer";
import {
  VOICE_TEXTURES,
  type VoiceCatalogTexture,
  type VoiceStudioSettings,
  type VoiceTextureId,
} from "./VoiceStudioControls";

export function buildLiveSystemInstruction(
  lang: "vi-VN" | "en-US",
  textureId: VoiceTextureId,
  catalogTextures: VoiceCatalogTexture[]
): string {
  const texObj = (catalogTextures.length ? catalogTextures : VOICE_TEXTURES).find(
    (t) => t.id === textureId
  );
  const langInst =
    lang === "en-US"
      ? "Speak English naturally, clearly and concisely."
      : "Luôn phản hồi bằng tiếng Việt tự nhiên, truyền cảm, ngắt câu rõ ràng, xưng em và gọi anh Ron.";
  return [
    "Bạn là RON-SHO Live Voice — trợ lý đồng hành của Thuyền trưởng Ron.",
    langInst,
    texObj?.instruction || "",
    "Khi người dùng nhờ nghiên cứu hoặc render tài liệu/báo cáo, hãy gọi ngay tool NON_BLOCKING dispatch_async_research hoặc dispatch_async_render và tiếp tục trò chuyện bình thường không ngắt quãng.",
  ]
    .filter(Boolean)
    .join(" ");
}

export interface OpenGeminiLiveTransportParams {
  active: VoiceStudioSettings;
  lang: "vi-VN" | "en-US";
  catalogTextures: VoiceCatalogTexture[];
  isMountedOpen: () => boolean;
  isSpeakerOn: () => boolean;
  ensureAudioStreamer: () => Promise<AudioStreamer | null>;
  getLiveBridge: () => GeminiLiveBridgeHandle | null;
  setIsSpeaking: (v: boolean) => void;
  setLastHeardText: (fn: (prev: string) => string) => void;
  setLiveReplyText: (fn: (prev: string) => string) => void;
  setStatusNotice: (msg: string | null) => void;
  onTransportOpen: () => void;
  onTransportDrop: (msg: string | null) => void;
}

export async function openGeminiLiveBridge(
  params: OpenGeminiLiveTransportParams
): Promise<GeminiLiveBridgeHandle> {
  const res = await fetch("/api/v1/workspace/voice/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      voice_name: params.active.voiceName,
      texture_id: params.active.textureId,
      model_id: params.active.modelId,
      lang: params.lang,
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const token = data?.config?.ephemeral_token;
  if (!token) throw new Error("Không cấp được Ephemeral Token cho Gemini Live");

  const sysInst = buildLiveSystemInstruction(
    params.lang,
    params.active.textureId,
    params.catalogTextures
  );

  const handle = await connectGeminiLiveSession({
    ephemeralToken: String(token),
    modelId: params.active.modelId,
    voiceName: params.active.voiceName,
    systemInstruction: sysInst,
    onOpen: () => {
      if (params.isMountedOpen()) params.onTransportOpen();
    },
    onAudioChunk: (pcmBytes) => {
      if (!params.isMountedOpen() || !params.isSpeakerOn()) return;
      params.setIsSpeaking(true);
      void params.ensureAudioStreamer().then((s) => {
        if (params.isMountedOpen() && params.isSpeakerOn()) s?.addPCM16(pcmBytes);
      });
    },
    onInputTranscript: (txt) => {
      if (txt.trim()) params.setLastHeardText((p) => `${p} ${txt}`.trim().slice(-400));
    },
    onOutputTranscript: (txt) => {
      if (txt.trim()) params.setLiveReplyText((p) => `${p}${txt}`.slice(-1200));
    },
    onInterrupted: () => {
      void params.ensureAudioStreamer().then((s) => s?.stop());
      params.setIsSpeaking(false);
    },
    onToolCall: (calls) => {
      for (const fc of calls) {
        const kind = fc.name === "dispatch_async_render" ? "render" : "research";
        const qText = String(fc.args.query ?? fc.args.text ?? fc.args.title ?? "Tác vụ nền");
        void fetch("/api/v1/workspace/voice/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            prompt: qText,
            query: qText,
            text: qText,
            title: String(fc.args.title ?? qText.slice(0, 60)),
            format: String(fc.args.format ?? "markdown"),
          }),
        })
          .then((r) => r.json())
          .then((created) => {
            params.getLiveBridge()?.sendToolResponse(fc.id, fc.name, {
              ok: true,
              job_id: created?.job_id ?? "queued",
              status: "QUEUED",
              message: "Đã giao tiến trình nền song song, đang xử lý.",
            });
          })
          .catch(() =>
            params.getLiveBridge()?.sendToolResponse(fc.id, fc.name, {
              ok: false,
              error: "ASYNC_DISPATCH_FAILED",
            })
          );
      }
    },
    onClose: (reason) => {
      if (params.getLiveBridge() === handle) {
        params.onTransportDrop(reason ? `Gemini Live đóng phiên: ${reason}` : null);
      }
    },
    onError: (errMsg) => {
      if (params.getLiveBridge() === handle) {
        params.onTransportDrop(`Lỗi kết nối Gemini Live (${errMsg}), bấm Kết nối lại để thử.`);
      }
    },
  });

  return handle;
}
