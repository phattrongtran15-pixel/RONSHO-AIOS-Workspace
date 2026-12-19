import React, { useEffect, useState } from "react";
import { Check, Volume2, VolumeX, Play, Square, Sliders } from "lucide-react";
import {
  BUILTIN_THEMES,
  FONT_STACKS,
  type AgentBuilderState,
  type BgPatternId,
  type FontStyleId,
} from "../utils/agentBuilderStore";
import {
  AMBIENT_MOODS,
  getAmbientAudioState,
  setAmbientVolume,
  startAmbientAudio,
  stopAmbientAudio,
  subscribeAmbientAudio,
  toggleAmbientAudio,
  type AmbientMoodId,
} from "../utils/agentAmbientAudio";

interface AgentThemeTabProps {
  state: AgentBuilderState;
  onCommit: (updater: (prev: AgentBuilderState) => AgentBuilderState) => void;
}

const BG_PATTERNS: Array<{ id: BgPatternId; label: string }> = [
  { id: "none", label: "Phẳng tối giản" },
  { id: "glow", label: "Ánh sáng nhẹ" },
  { id: "dots", label: "Chấm lưới" },
  { id: "aurora", label: "Cực quang" },
];

const MUSIC_MOODS = AMBIENT_MOODS.filter((m) => m.id !== "off").map((m) =>
  m.id === "nature" ? { ...m, label: "Mưa & Quán cà phê" } : m
);

export const AgentThemeTab: React.FC<AgentThemeTabProps> = ({ state, onCommit }) => {
  const [showCustom, setShowCustom] = useState(state.customTheme.enabled);
  const [audio, setAudio] = useState(() => getAmbientAudioState());

  useEffect(() => {
    return subscribeAmbientAudio(setAudio);
  }, []);

  const selectTheme = (presetId: string) => {
    const preset = BUILTIN_THEMES.find((t) => t.id === presetId);
    if (!preset) return;
    onCommit((p) => ({
      ...p,
      themeId: preset.id,
      customTheme: {
        ...p.customTheme,
        enabled: false,
        canvas: preset.canvas,
        surface: preset.surface,
        accent: preset.accent,
      },
    }));
  };

  const updateCustom = (patch: Partial<AgentBuilderState["customTheme"]>) => {
    onCommit((p) => ({
      ...p,
      customTheme: { ...p.customTheme, enabled: true, ...patch },
    }));
  };

  const handleMoodClick = (moodId: AmbientMoodId) => {
    startAmbientAudio(moodId, audio.volume);
  };

  return (
    <div className="space-y-4">
      {/* 12 Built-in Themes */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[#F3EEDF]">
            12 bộ giao diện mặc định (Tối & Sáng)
          </h2>
          <span className="rs-agent-badge px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold">
            12 THEMES
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {BUILTIN_THEMES.map((preset) => {
            const active = !state.customTheme.enabled && state.themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectTheme(preset.id)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "border-[#FF790F] bg-[#1E1712] ring-1 ring-[#FF790F]/50"
                    : "border-[#282C28] bg-[#121513] hover:border-[#3E443E]"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/20"
                      style={{ backgroundColor: preset.canvas }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/20"
                      style={{ backgroundColor: preset.surface }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/20"
                      style={{ backgroundColor: preset.accent }}
                    />
                  </div>
                  {active ? (
                    <Check className="w-3.5 h-3.5 text-[#FFB870] shrink-0" />
                  ) : (
                    <span className="text-[9.5px] uppercase text-[#9EA49B]">
                      {preset.mode === "dark" ? "Tối" : "Sáng"}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-[12px] font-semibold text-[#F3EEDF] truncate">
                  {preset.name}
                </div>
                <div className="text-[10.5px] text-[#9EA49B] truncate">{preset.tagline}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* More Custom */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-3">
        <button
          type="button"
          onClick={() => setShowCustom((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#F3EEDF]">
            <Sliders className="w-4 h-4 text-[#FFB870]" />
            More Custom (Màu sắc · 4 Font · 4 Họa tiết nền)
          </span>
          <span className="rs-agent-badge px-2 py-0.5 rounded-full text-[10px] font-semibold">
            {showCustom ? "Thu gọn" : "Mở rộng"}
          </span>
        </button>

        {showCustom && (
          <div className="space-y-3.5 pt-1 border-t border-[#242824]">
            {/* 3 Color Pickers */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: "canvas", label: "Màu nền" },
                  { key: "surface", label: "Màu thẻ" },
                  { key: "accent", label: "Màu nhấn" },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex flex-col gap-1 p-2 rounded-xl border border-[#282C28] bg-[#0B0D0C] text-[11px] text-[#D4D1C5]"
                >
                  <span className="truncate">{item.label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={state.customTheme[item.key]}
                      onChange={(e) => updateCustom({ [item.key]: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                    />
                    <span className="text-[10px] font-mono text-[#9EA49B] truncate">
                      {state.customTheme[item.key]}
                    </span>
                  </div>
                </label>
              ))}
            </div>

            {/* 4 Fonts */}
            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-[#D4D1C5]">4 Font chữ</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(FONT_STACKS) as FontStyleId[]).map((fid) => {
                  const active = state.customTheme.font === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => updateCustom({ font: fid })}
                      style={{ fontFamily: FONT_STACKS[fid].css }}
                      className={`px-3 py-2 rounded-xl border text-[12px] text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#FF790F] bg-[#1E1712] text-[#F3EEDF]"
                          : "border-[#282C28] bg-[#0B0D0C] text-[#C5C8C0] hover:border-[#3E443E]"
                      }`}
                    >
                      {FONT_STACKS[fid].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Patterns */}
            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-[#D4D1C5]">4 Họa tiết nền</div>
              <div className="grid grid-cols-2 gap-2">
                {BG_PATTERNS.map((pat) => {
                  const active = state.customTheme.pattern === pat.id;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => updateCustom({ pattern: pat.id })}
                      className={`px-3 py-2 rounded-xl border text-[12px] text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#FF790F] bg-[#1E1712] text-[#F3EEDF]"
                          : "border-[#282C28] bg-[#0B0D0C] text-[#C5C8C0] hover:border-[#3E443E]"
                      }`}
                    >
                      {pat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Ambient Music 5 Moods */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#F3EEDF]">
            {audio.playing ? (
              <Volume2 className="w-4 h-4 text-[#FFB870]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#9EA49B]" />
            )}
            Nhạc nền 5 mood
          </div>
          <button
            type="button"
            onClick={() => (audio.playing ? stopAmbientAudio() : toggleAmbientAudio())}
            className="px-3 py-1.5 rounded-xl border border-[#FF790F] bg-[#1E1712] text-[#FFB870] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {audio.playing ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {audio.playing ? "Tắt nhạc" : "Bật nhạc"}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {MUSIC_MOODS.map((m) => {
            const active = audio.playing && audio.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleMoodClick(m.id)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "border-[#FF790F] bg-[#1E1712] text-[#F3EEDF]"
                    : "border-[#282C28] bg-[#0B0D0C] text-[#C5C8C0] hover:border-[#3E443E]"
                }`}
              >
                <div className="text-[12px] font-semibold truncate">{m.label}</div>
                <div className="text-[10px] text-[#9EA49B] line-clamp-1">{m.desc}</div>
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-3 text-[11.5px] text-[#D4D1C5]">
          <span className="shrink-0">Âm lượng</span>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(audio.volume * 100)}
            onChange={(e) => setAmbientVolume(Number(e.target.value) / 100)}
            className="flex-1 accent-[#FF790F]"
          />
          <span className="w-9 text-right font-mono text-[11px] text-[#FFB870]">
            {Math.round(audio.volume * 100)}%
          </span>
        </label>
      </section>
    </div>
  );
};
