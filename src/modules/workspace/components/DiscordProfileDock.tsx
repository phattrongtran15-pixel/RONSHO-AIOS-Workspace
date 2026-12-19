import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Headphones,
  VolumeX,
  Settings,
  Check,
} from "lucide-react";
import {
  AMBIENT_MOODS,
  getAmbientAudioState,
  startAmbientAudio,
  subscribeAmbientAudio,
  toggleAmbientAudio,
} from "../utils/agentAmbientAudio";

interface DiscordProfileDockProps {
  onOpenSettings: () => void;
  onCloseMobile?: () => void;
}

const THOUGHT_KEY = "ronsho_shower_thought_v1";

export const DiscordProfileDock: React.FC<DiscordProfileDockProps> = ({
  onOpenSettings,
  onCloseMobile,
}) => {
  const [popupOpen, setPopupOpen] = useState(false);
  const [micMuted, setMicMuted] = useState(true);
  const [audio, setAudio] = useState(() => getAmbientAudioState());
  const [thought, setThought] = useState(() => {
    try {
      return localStorage.getItem(THOUGHT_KEY) || "";
    } catch {
      return "";
    }
  });
  const [editingThought, setEditingThought] = useState(false);
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => subscribeAmbientAudio(setAudio), []);

  useEffect(() => {
    if (!popupOpen) return;
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setPopupOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopupOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [popupOpen]);

  const activeMoodLabel =
    AMBIENT_MOODS.find((m) => m.id === audio.mood)?.label ?? "Nhạc nền";

  const saveThought = (val: string) => {
    setThought(val);
    try {
      localStorage.setItem(THOUGHT_KEY, val);
    } catch {
      // ignore
    }
  };

  return (
    <div ref={dockRef} className="relative p-2 border-t border-[#222222] shrink-0">
      {/* Discord-style Floating Profile Card Popup */}
      {popupOpen && (
        <div
          role="dialog"
          aria-label="Ronsho-aios Profile Card"
          className="absolute bottom-full left-2 right-2 mb-2 rounded-2xl border border-[#2A2D2A] bg-[#121413] shadow-2xl overflow-hidden z-50"
        >
          {/* Banner */}
          <div
            className="h-14 relative"
            style={{
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--rs-accent, #FF790F) 55%, #1E1E2E), #1E1B2E)",
            }}
          >
            {/* Status Bubble */}
            <div className="absolute right-2.5 bottom-2 max-w-[155px]">
              {editingThought ? (
                <div className="flex items-center gap-1 bg-[#121413] border border-[#FF790F]/60 rounded-full px-2 py-0.5">
                  <input
                    type="text"
                    value={thought}
                    onChange={(e) => saveThought(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditingThought(false);
                    }}
                    placeholder="Trạng thái nhanh..."
                    autoFocus
                    className="w-24 bg-transparent text-[10.5px] text-[#F3EEDF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingThought(false)}
                    className="text-[#87C9AB]"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingThought(true)}
                  className="px-2.5 py-1 rounded-full bg-[#121413]/90 border border-[#30332E] text-[10.5px] text-[#D4D1C5] truncate max-w-full hover:border-[#FF790F]/60"
                >
                  {thought.trim() ? thought : "+ Shower thought?"}
                </button>
              )}
            </div>
          </div>

          <div className="px-3.5 pb-3.5">
            {/* Overlapping Avatar */}
            <div className="-mt-7 mb-2 flex items-end justify-between">
              <div className="relative w-14 h-14 rounded-full bg-[#1C201D] border-4 border-[#121413] flex items-center justify-center text-base font-bold text-[#F3EEDF]">
                RS
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-[#121413]" />
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#1C201D] border border-[#30332E] text-[10px] font-mono font-semibold text-[#87C9AB]">
                ONLINE
              </span>
            </div>

            <div className="text-[14px] font-bold text-[#F3EEDF] leading-tight">
              Ronsho-aios
            </div>
            <div className="text-[11px] text-[#82877D]">
              Sovereign Workspace
            </div>

            {/* Quick Ambient Mood Strip */}
            <div className="mt-2.5 flex flex-wrap gap-1">
              {AMBIENT_MOODS.filter((m) => m.id !== "off").map((m) => {
                const active = audio.playing && audio.mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => startAmbientAudio(m.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] border transition-colors ${
                      active
                        ? "border-[#FF790F] bg-[#FF790F] text-white font-semibold"
                        : "border-[#2A2D28] bg-[#161817] text-[#9A9A9A] hover:text-[#F3EEDF]"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Profile Bar */}
      <div className="rounded-xl bg-[#101010] border border-[#242424] px-2 py-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPopupOpen((v) => !v)}
          className="flex-1 min-w-0 flex items-center gap-2 text-left rounded-lg px-1 py-0.5 hover:bg-[#1E1E1E] transition-colors"
          title="Mở thẻ Profile"
        >
          <div className="relative w-8 h-8 rounded-full bg-[#1F221F] border border-[#30332E] flex items-center justify-center text-[11px] font-bold text-[#F3EEDF] shrink-0">
            RS
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#101010]" />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#F3EEDF] truncate leading-tight">
              Ronsho-aios
            </div>
            <div className="text-[10px] text-[#82877D] truncate leading-tight">
              {audio.playing ? `♪ ${activeMoodLabel}` : "Online"}
            </div>
          </div>
        </button>

        {/* Mic, Headphones (Ambient Music), Settings */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setMicMuted((m) => !m)}
            title={micMuted ? "Bật Mic" : "Tắt Mic"}
            aria-label="Toggle Mic"
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors ${
              micMuted
                ? "text-[#EF4444] hover:bg-[#2A1212]"
                : "text-[#87C9AB] hover:bg-[#1E1E1E]"
            }`}
          >
            {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => toggleAmbientAudio()}
            title={audio.playing ? `Tắt nhạc nền (${activeMoodLabel})` : "Bật nhạc nền 5 mood"}
            aria-label="Toggle Ambient Music"
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors ${
              audio.playing
                ? "text-[#87C9AB] bg-[#164E3F]/50"
                : "text-[#9A9A9A] hover:text-[#F3EEDF] hover:bg-[#1E1E1E]"
            }`}
          >
            {audio.playing ? <Headphones className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile?.();
            }}
            title="Cài đặt (Harness · Quota)"
            aria-label="Open Settings"
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#9A9A9A] hover:text-[#F3EEDF] hover:bg-[#1E1E1E] transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
