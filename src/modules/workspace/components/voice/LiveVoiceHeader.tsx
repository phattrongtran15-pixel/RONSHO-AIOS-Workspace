import React from "react";
import { AudioLines, SlidersHorizontal, X } from "lucide-react";
import type { ModelDescriptor } from "../../contracts/harness";

interface LiveVoiceHeaderProps {
  liveTransportMode: "gemini_live" | "hybrid_fallback";
  activeModel?: ModelDescriptor;
  modelId: string;
  studioPanelOpen: boolean;
  onReconnect: () => void;
  onToggleStudio: () => void;
  onClose: () => void;
}

export const LiveVoiceHeader: React.FC<LiveVoiceHeaderProps> = ({
  liveTransportMode,
  activeModel,
  modelId,
  studioPanelOpen,
  onReconnect,
  onToggleStudio,
  onClose,
}) => {
  return (
    <div className="w-full max-w-full box-border px-3.5 sm:px-6 py-2.5 sm:py-3 border-b border-[#222426] shrink-0">
      <div className="flex items-start sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <span className="h-8 w-8 rounded-full bg-[#FF790F]/15 border border-[#FF790F]/40 text-[#FF790F] inline-flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
            <AudioLines className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-sm font-semibold tracking-tight text-[#F3EEDF] whitespace-nowrap">
                RON-SHO Live Voice
              </span>
              <span
                data-testid="live-voice-transport-badge"
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono uppercase border shrink-0 ${
                  liveTransportMode === "gemini_live"
                    ? "bg-[#164E3F]/60 text-[#87C9AB] border-[#87C9AB]/40"
                    : "bg-[#24160B] text-[#FFB370] border-[#FF790F]/35"
                }`}
              >
                {liveTransportMode === "gemini_live" ? "Gemini 3.8 Live · PCM 2-Chiều" : "Hybrid Voice"}
              </span>
              {liveTransportMode === "hybrid_fallback" && (
                <button
                  type="button"
                  onClick={onReconnect}
                  data-testid="live-voice-reconnect-btn"
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#FF790F]/20 text-[#FFB370] border border-[#FF790F]/45 hover:bg-[#FF790F]/30 transition-colors shrink-0"
                >
                  Kết nối lại Live
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#8E938B] truncate mt-0.5">
              {activeModel ? `${activeModel.label} · ${activeModel.provider}` : modelId}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleStudio}
            aria-label="Cấu hình Model & Giọng nói"
            data-testid="live-voice-studio-toggle"
            className={`h-9 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              studioPanelOpen
                ? "border-[#FF790F]/50 bg-[#24160B] text-[#FF790F]"
                : "border-[#2A2C2E] bg-[#16181A] text-[#B8BCB4] hover:text-white"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Model &amp; Voice</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Live Voice"
            data-testid="live-voice-close-btn"
            className="h-9 w-9 rounded-lg border border-[#2A2C2E] bg-[#16181A] text-[#A8ACA3] hover:text-white inline-flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
