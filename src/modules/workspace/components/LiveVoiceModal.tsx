import React, { useEffect, useMemo, useState } from "react";
import { Mic, MicOff, PhoneOff, Square, Volume2, VolumeX } from "lucide-react";
import type { ModelDescriptor, WorkspaceMessage } from "../contracts/harness";
import { LiveVoiceHeader } from "./voice/LiveVoiceHeader";
import { LiveVoiceStage } from "./voice/LiveVoiceStage";
import { LiveVoiceStudioStrip } from "./voice/LiveVoiceStudioStrip";
import { useLiveVoiceSession } from "./voice/useLiveVoiceSession";
import type { VoiceState } from "./voice/voiceSpeechUtils";

interface LiveVoiceModalProps {
  open: boolean;
  onClose: () => void;
  models: ModelDescriptor[];
  modelId: string;
  onModelChange: (modelId: string) => void;
  messages: WorkspaceMessage[];
  isRunning: boolean;
  onSendPrompt: (text: string) => void;
  onStopRun: () => void;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({
  open,
  onClose,
  models,
  modelId,
  onModelChange,
  messages,
  isRunning,
  onSendPrompt,
  onStopRun,
}) => {
  const [studioPanelOpen, setStudioPanelOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 640 : false
  );
  const [fallbackInput, setFallbackInput] = useState("");

  const groupedModels = useMemo(() => {
    const groups = new Map<string, ModelDescriptor[]>();
    for (const m of models) {
      const key = m.provider || "Other";
      const arr = groups.get(key) ?? [];
      arr.push(m);
      groups.set(key, arr);
    }
    return Array.from(groups.entries());
  }, [models]);

  const activeModel = useMemo(
    () => models.find((m) => m.model_id === modelId) ?? models[0],
    [models, modelId]
  );

  const latestAssistantMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i];
    }
    return null;
  }, [messages]);

  const voice = useLiveVoiceSession({
    open,
    isRunning,
    latestAssistantMessage,
    onSendPrompt,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const voiceState: VoiceState = isRunning
    ? "thinking"
    : voice.isSpeaking
      ? "speaking"
      : voice.isListening
        ? "listening"
        : "idle";

  const stateLabel =
    voiceState === "listening"
      ? "Đang nghe..."
      : voiceState === "thinking"
        ? "AI đang trả lời..."
        : voiceState === "speaking"
          ? "Đang phát giọng nói..."
          : "Chạm Mic để bắt đầu nói";

  const orbClasses =
    voiceState === "listening"
      ? "from-[#10B981] via-[#34D399] to-[#059669] shadow-[0_0_70px_rgba(16,185,129,0.45)] scale-105"
      : voiceState === "thinking"
        ? "from-[#FF790F] via-[#F59E0B] to-[#EA580C] shadow-[0_0_70px_rgba(255,121,15,0.45)] animate-pulse"
        : voiceState === "speaking"
          ? "from-[#6366F1] via-[#38BDF8] to-[#8B5CF6] shadow-[0_0_80px_rgba(99,102,241,0.5)] scale-110"
          : "from-[#27272A] via-[#3F3F46] to-[#18181B] shadow-[0_0_40px_rgba(0,0,0,0.45)]";

  const handleCloseModal = () => {
    voice.stopListening();
    voice.stopSpeaking();
    voice.closeLiveBridge();
    onClose();
  };

  const handlePrimaryOrbAction = () => {
    if (voiceState === "thinking") {
      onStopRun();
      return;
    }
    if (voiceState === "speaking") {
      if (voice.studioSettings.bargeIn) {
        voice.stopSpeaking();
        void voice.startListening();
      }
      return;
    }
    if (voiceState === "listening") {
      const pending = (voice.finalBufferRef.current || voice.interimText).trim();
      if (pending) voice.submitVoiceTranscript(pending);
      else voice.stopListening();
      return;
    }
    void voice.startListening();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="RON-SHO Live Voice Studio"
      data-testid="live-voice-modal"
      className="fixed inset-0 z-50 w-full max-w-[100vw] overflow-hidden bg-[#0B0C0D]/95 backdrop-blur-xl flex flex-col text-[#F3EEDF]"
    >
      <LiveVoiceHeader
        liveTransportMode={voice.liveTransportMode}
        activeModel={activeModel}
        modelId={modelId}
        studioPanelOpen={studioPanelOpen}
        onReconnect={() => void voice.initLiveVoiceSession(voice.studioSettings, true)}
        onToggleStudio={() => setStudioPanelOpen((v) => !v)}
        onClose={handleCloseModal}
      />

      {studioPanelOpen && (
        <LiveVoiceStudioStrip
          groupedModels={groupedModels}
          modelId={modelId}
          onModelChange={onModelChange}
          lang={voice.lang}
          onLangChange={(nextLang) => {
            voice.setLang(nextLang);
            voice.setSelectedVoiceURI("");
          }}
          liveTransportMode={voice.liveTransportMode}
          selectedVoiceURI={voice.selectedVoiceURI}
          onSelectedVoiceURIChange={voice.setSelectedVoiceURI}
          filteredVoices={voice.filteredVoices}
          rate={voice.rate}
          onRateChange={voice.setRate}
          autoLoop={voice.autoLoop}
          onAutoLoopChange={voice.setAutoLoop}
          studioSettings={voice.studioSettings}
          onStudioChange={voice.handleStudioChange}
          catalogVoices={voice.catalogVoices}
          catalogTextures={voice.catalogTextures}
        />
      )}

      <LiveVoiceStage
        open={open}
        voiceState={voiceState}
        stateLabel={stateLabel}
        orbClasses={orbClasses}
        statusNotice={voice.statusNotice}
        interimText={voice.interimText}
        lastHeardText={voice.lastHeardText}
        isRunning={isRunning}
        liveReplyText={voice.liveReplyText}
        latestAssistantMessage={latestAssistantMessage}
        activeModel={activeModel}
        modelId={modelId}
        speechSupported={voice.speechSupported}
        fallbackInput={fallbackInput}
        studioSettings={voice.studioSettings}
        onFallbackInputChange={setFallbackInput}
        onPrimaryOrbAction={handlePrimaryOrbAction}
        onReplayLast={voice.speakText}
        onSubmitText={voice.submitVoiceTranscript}
        onAsyncJobDone={voice.handleAsyncJobDone}
      />

      <div className="px-4 py-3.5 sm:py-4 border-t border-[#222426] bg-[#101214]/90 shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => {
              if (voice.speakerOn) voice.stopSpeaking();
              voice.setSpeakerOn((v) => !v);
            }}
            aria-label={voice.speakerOn ? "Tắt loa" : "Bật loa"}
            title={voice.speakerOn ? "Tắt loa" : "Bật loa"}
            className={`h-12 w-12 rounded-full border inline-flex items-center justify-center transition-colors ${
              voice.speakerOn
                ? "border-[#2D3033] bg-[#1A1D20] text-[#E8E8E8] hover:bg-[#24282C]"
                : "border-[#F59E0B]/40 bg-[#24160B] text-[#F59E0B]"
            }`}
          >
            {voice.speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={handlePrimaryOrbAction}
            aria-label={voice.isListening ? "Dừng nghe" : "Bắt đầu nói"}
            data-testid="live-voice-mic-btn"
            className={`h-16 w-16 rounded-full inline-flex items-center justify-center transition-all shadow-lg ${
              voiceState === "listening"
                ? "bg-[#10B981] text-[#081510]"
                : voiceState === "thinking"
                  ? "bg-[#FF790F] text-[#101010]"
                  : "bg-[#F3EEDF] text-[#101010] hover:bg-white"
            }`}
          >
            {voiceState === "thinking" ? (
              <Square className="w-6 h-6 fill-current" />
            ) : voiceState === "listening" ? (
              <MicOff className="w-6 h-6" />
            ) : (
              <Mic className="w-6 h-6" />
            )}
          </button>

          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Kết thúc phiên Live Voice"
            title="Kết thúc Live Voice"
            className="h-12 w-12 rounded-full bg-[#DC2626] hover:bg-[#EF4444] text-white inline-flex items-center justify-center transition-colors"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
