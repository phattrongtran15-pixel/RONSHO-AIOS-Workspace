import React from "react";
import { AudioLines, Mic, Send, Square, Volume2 } from "lucide-react";
import type { ModelDescriptor, WorkspaceMessage } from "../../contracts/harness";
import { AsyncVoiceJobsDock, type VoiceJob } from "./AsyncVoiceJobsDock";
import type { VoiceStudioSettings } from "./VoiceStudioControls";
import { stripMarkdownForSpeech, type VoiceState } from "./voiceSpeechUtils";

interface LiveVoiceStageProps {
  open: boolean;
  voiceState: VoiceState;
  stateLabel: string;
  orbClasses: string;
  statusNotice: string | null;
  interimText: string;
  lastHeardText: string;
  isRunning: boolean;
  liveReplyText: string;
  latestAssistantMessage: WorkspaceMessage | null;
  activeModel?: ModelDescriptor;
  modelId: string;
  speechSupported: boolean;
  fallbackInput: string;
  studioSettings: VoiceStudioSettings;
  onFallbackInputChange: (val: string) => void;
  onPrimaryOrbAction: () => void;
  onReplayLast: (text: string) => void;
  onSubmitText: (text: string) => void;
  onAsyncJobDone: (job: VoiceJob) => void;
}

export const LiveVoiceStage: React.FC<LiveVoiceStageProps> = ({
  open,
  voiceState,
  stateLabel,
  orbClasses,
  statusNotice,
  interimText,
  lastHeardText,
  isRunning,
  liveReplyText,
  latestAssistantMessage,
  activeModel,
  modelId,
  speechSupported,
  fallbackInput,
  studioSettings,
  onFallbackInputChange,
  onPrimaryOrbAction,
  onReplayLast,
  onSubmitText,
  onAsyncJobDone,
}) => {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-5">
      <div className="min-h-full w-full flex flex-col items-center justify-start sm:justify-center gap-5 pb-4">
        <button
          type="button"
          onClick={onPrimaryOrbAction}
          aria-label={stateLabel}
          data-testid="live-voice-orb"
          className={`relative shrink-0 aspect-square h-36 w-36 sm:h-44 sm:w-44 rounded-full bg-gradient-to-br ${orbClasses} flex items-center justify-center transition-all duration-300 active:scale-95 focus:outline-none`}
        >
          <span className="live-voice-orb-core h-24 w-24 sm:h-28 sm:w-28 rounded-full backdrop-blur-sm border border-white/25 flex items-center justify-center">
            {voiceState === "thinking" ? (
              <Square className="w-8 h-8 text-white fill-white" />
            ) : voiceState === "speaking" ? (
              <AudioLines className="w-10 h-10 text-white animate-pulse" />
            ) : voiceState === "listening" ? (
              <Mic className="w-10 h-10 text-white" />
            ) : (
              <Mic className="w-9 h-9 text-white" />
            )}
          </span>
        </button>

        <div className="text-center max-w-xl w-full space-y-2">
          <p className="text-sm font-medium text-[#E8E8E8]">{stateLabel}</p>
          {voiceState === "speaking" && (
            <p className="text-[11px] text-[#8E938B]">
              Chạm vào quả cầu để ngắt lời và nói tiếp ngay
            </p>
          )}
          {statusNotice && (
            <p className="text-xs text-[#F59E0B] bg-[#24160B]/80 border border-[#F59E0B]/30 rounded-lg px-3 py-1.5">
              {statusNotice}
            </p>
          )}
        </div>

        <div className="w-full max-w-xl space-y-2.5">
          {(interimText || lastHeardText) && (
            <div
              data-testid="live-voice-heard-card"
              className="rounded-xl border border-[#24282A] bg-[#141618] px-3.5 py-2.5"
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#87C9AB] mb-1">
                {interimText ? "Đang nghe anh nói" : "Anh vừa nói"}
              </div>
              <p className="text-xs sm:text-sm text-[#F3EEDF] leading-relaxed">
                {interimText || lastHeardText}
              </p>
            </div>
          )}

          {(isRunning || liveReplyText || latestAssistantMessage?.content) && (
            <div
              data-testid="live-voice-reply-card"
              className="rounded-xl border border-[#24282A] bg-[#141618]/80 px-3.5 py-2.5 max-h-44 overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#FF790F] truncate">
                  {isRunning
                    ? `Đang trả lời (${activeModel?.label ?? modelId})...`
                    : `Phản hồi gần nhất (${activeModel?.label ?? modelId})`}
                </span>
                {!isRunning && latestAssistantMessage?.content && (
                  <button
                    type="button"
                    onClick={() => onReplayLast(latestAssistantMessage.content)}
                    data-testid="live-voice-replay-btn"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#2E3235] bg-[#1A1D20] hover:bg-[#24282C] text-[10px] text-[#D4D6D0] hover:text-white shrink-0 transition-colors"
                  >
                    <Volume2 className="w-3 h-3 text-[#FF790F]" />
                    <span>Nghe lại</span>
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#D4D6D0] leading-relaxed whitespace-pre-wrap">
                {liveReplyText
                  ? liveReplyText
                  : latestAssistantMessage?.content
                    ? `${stripMarkdownForSpeech(latestAssistantMessage.content).slice(0, 520)}${
                        latestAssistantMessage.content.length > 520 ? "…" : ""
                      }`
                    : "Đang kết nối LLM & tổng hợp câu trả lời..."}
              </p>
            </div>
          )}
        </div>

        <AsyncVoiceJobsDock
          enabled={open}
          jobContext={{
            voice_name: studioSettings.voiceName,
            texture_id: studioSettings.textureId,
            model_id: studioSettings.modelId,
          }}
          onJobDone={onAsyncJobDone}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const textToSend = fallbackInput.trim();
            if (!textToSend || isRunning) return;
            onFallbackInputChange("");
            onSubmitText(textToSend);
          }}
          className="w-full max-w-xl flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={fallbackInput}
            onChange={(e) => onFallbackInputChange(e.target.value)}
            data-testid="live-voice-input"
            placeholder={
              speechSupported
                ? "Hoặc gõ nhanh tin nhắn để AI đọc lại..."
                : "Nhập câu hỏi để AI trả lời bằng giọng nói..."
            }
            className="flex-1 h-10 rounded-full border border-[#2A2D30] bg-[#151719] px-4 text-xs sm:text-sm text-[#F3EEDF] placeholder:text-[#767A74] focus:outline-none focus:border-[#FF790F]"
          />
          <button
            type="submit"
            disabled={!fallbackInput.trim() || isRunning}
            aria-label="Gửi tin nhắn giọng nói"
            data-testid="live-voice-send-btn"
            className="h-10 w-10 rounded-full bg-[#ECECEC] disabled:opacity-40 text-[#101010] inline-flex items-center justify-center shrink-0 transition-opacity"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
