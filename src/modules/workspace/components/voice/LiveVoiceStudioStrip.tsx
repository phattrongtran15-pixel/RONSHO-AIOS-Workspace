import React from "react";
import { Cpu, Globe } from "lucide-react";
import type { ModelDescriptor } from "../../contracts/harness";
import {
  VoiceStudioControls,
  type VoiceCatalogTexture,
  type VoiceCatalogVoice,
  type VoiceStudioSettings,
} from "./VoiceStudioControls";

interface LiveVoiceStudioStripProps {
  groupedModels: Array<[string, ModelDescriptor[]]>;
  modelId: string;
  onModelChange: (modelId: string) => void;
  lang: "vi-VN" | "en-US";
  onLangChange: (nextLang: "vi-VN" | "en-US") => void;
  liveTransportMode: "gemini_live" | "hybrid_fallback";
  selectedVoiceURI: string;
  onSelectedVoiceURIChange: (uri: string) => void;
  filteredVoices: SpeechSynthesisVoice[];
  rate: number;
  onRateChange: (rate: number) => void;
  autoLoop: boolean;
  onAutoLoopChange: (enabled: boolean) => void;
  studioSettings: VoiceStudioSettings;
  onStudioChange: (patch: Partial<VoiceStudioSettings>) => void;
  catalogVoices: VoiceCatalogVoice[];
  catalogTextures: VoiceCatalogTexture[];
}

export const LiveVoiceStudioStrip: React.FC<LiveVoiceStudioStripProps> = ({
  groupedModels,
  modelId,
  onModelChange,
  lang,
  onLangChange,
  liveTransportMode,
  selectedVoiceURI,
  onSelectedVoiceURIChange,
  filteredVoices,
  rate,
  onRateChange,
  autoLoop,
  onAutoLoopChange,
  studioSettings,
  onStudioChange,
  catalogVoices,
  catalogTextures,
}) => {
  return (
    <div
      data-testid="live-voice-studio-panel"
      className="px-4 py-3 border-b border-[#222426] bg-[#111315]/95 max-h-[42vh] overflow-y-auto shrink-0"
    >
      <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className="text-[10.5px] font-medium text-[#9A9E96] inline-flex items-center gap-1">
            <Cpu className="w-3 h-3 text-[#FF790F]" />
            Model LLM (Live)
          </span>
          <select
            value={modelId}
            onChange={(e) => onModelChange(e.target.value)}
            data-testid="live-voice-model-select"
            className="h-9 rounded-lg border border-[#2C2F32] bg-[#181A1C] px-2.5 text-xs text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
          >
            {groupedModels.map(([provider, list]) => (
              <optgroup key={provider} label={provider}>
                {list.map((m) => (
                  <option key={m.model_id} value={m.model_id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[10.5px] font-medium text-[#9A9E96] inline-flex items-center gap-1">
            <Globe className="w-3 h-3 text-[#87C9AB]" />
            Ngôn ngữ &amp; Giọng đọc
          </span>
          <div className="flex items-center gap-1.5">
            <select
              value={lang}
              onChange={(e) => onLangChange(e.target.value as "vi-VN" | "en-US")}
              data-testid="live-voice-lang-select"
              className={`h-9 rounded-lg border border-[#2C2F32] bg-[#181A1C] px-2 text-xs text-[#F3EEDF] focus:outline-none focus:border-[#87C9AB] ${
                liveTransportMode === "gemini_live" ? "flex-1 min-w-0" : "w-24 shrink-0"
              }`}
            >
              <option value="vi-VN">Tiếng Việt</option>
              <option value="en-US">English</option>
            </select>
            {liveTransportMode === "gemini_live" ? (
              <span className="h-9 flex items-center px-2.5 rounded-lg border border-[#87C9AB]/30 bg-[#164E3F]/30 text-[11px] text-[#A9DFC2] truncate">
                Gemini: {studioSettings.voiceName}
              </span>
            ) : (
              <select
                value={selectedVoiceURI}
                onChange={(e) => onSelectedVoiceURIChange(e.target.value)}
                data-testid="live-voice-preset-select"
                className="h-9 flex-1 min-w-0 rounded-lg border border-[#2C2F32] bg-[#181A1C] px-2 text-xs text-[#F3EEDF] focus:outline-none focus:border-[#87C9AB]"
              >
                <option value="">Giọng trình duyệt (dự phòng)</option>
                {filteredVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </label>

        <div className="flex flex-col gap-1">
          <span className="text-[10.5px] font-medium text-[#9A9E96] flex items-center justify-between">
            <span>Tốc độ: {rate.toFixed(2)}x</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#D4D6D0]">
              <input
                type="checkbox"
                checked={autoLoop}
                onChange={(e) => onAutoLoopChange(e.target.checked)}
                className="accent-[#FF790F] rounded"
              />
              <span>Rảnh tay (Auto-loop)</span>
            </label>
          </span>
          <div className="h-9 rounded-lg border border-[#2C2F32] bg-[#181A1C] px-2.5 flex items-center gap-2">
            {[0.85, 1.0, 1.15, 1.3].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onRateChange(preset)}
                className={`flex-1 h-6 rounded text-[11px] font-mono transition-colors ${
                  Math.abs(rate - preset) < 0.06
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

      <div className="max-w-4xl mx-auto mt-3 pt-3 border-t border-[#222426]">
        <VoiceStudioControls
          value={studioSettings}
          onChange={onStudioChange}
          catalogVoices={catalogVoices}
          catalogTextures={catalogTextures}
        />
      </div>
    </div>
  );
};
