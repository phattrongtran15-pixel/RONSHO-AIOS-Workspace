import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Palette, Sliders, Bot, RotateCcw, Cloud } from "lucide-react";
import { AgentThemeTab } from "./AgentThemeTab";
import { AgentDiscTab } from "./AgentDiscTab";
import { AgentAssistantTab } from "./AgentAssistantTab";
import {
  DEFAULT_AGENT_BUILDER_STATE,
  applyAgentThemeToDom,
  fetchRemoteAgentProfile,
  loadAgentBuilderState,
  saveAgentBuilderState,
  syncRemoteAgentProfile,
  type AgentBuilderState,
} from "../utils/agentBuilderStore";
import { pushRemoteUiPrefs } from "../utils/uiPrefsSync";

type BuilderTab = "theme" | "disc" | "assistant";

const TABS: Array<{ id: BuilderTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "theme", label: "Giao diện", icon: Palette },
  { id: "disc", label: "DISC", icon: Sliders },
  { id: "assistant", label: "Trợ lý", icon: Bot },
];

export const BuildYourAgentView: React.FC = () => {
  const [state, setState] = useState<AgentBuilderState>(() => loadAgentBuilderState());
  const [tab, setTab] = useState<BuilderTab>("theme");
  const [syncState, setSyncState] = useState<"idle" | "saving" | "synced" | "offline">("idle");
  const syncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchRemoteAgentProfile().then(({ profile }) => {
      if (!active || !profile) return;
      setState(profile);
      saveAgentBuilderState(profile);
      applyAgentThemeToDom(profile);
      setSyncState("synced");
    });
    return () => {
      active = false;
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const commit = (updater: (prev: AgentBuilderState) => AgentBuilderState) => {
    setState((prev) => {
      const next = updater(prev);
      saveAgentBuilderState(next);
      applyAgentThemeToDom(next);
      setSyncState("saving");
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        void pushRemoteUiPrefs({ arch_style: next.archStyle });
        syncRemoteAgentProfile(next).then((ok) => {
          setSyncState(ok ? "synced" : "offline");
        });
      }, 450);
      return next;
    });
  };

  return (
    <div
      data-testid="build-your-agent-root"
      className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#080A09] text-[#F3EEDF]"
    >
      {/* Fixed Header + 3-Tab Bar (separated from scrollable area so mobile header never clips) */}
      <div className="shrink-0 border-b border-[#222622] bg-[#0B0D0C] px-3 sm:px-4 pt-3 pb-2.5">
        <div className="max-w-3xl mx-auto space-y-2.5">
          <header className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Sparkles className="w-4 h-4 text-[#FFB870] shrink-0" />
                <h1 className="text-[16px] sm:text-[18px] font-semibold tracking-tight text-[#F3EEDF]">
                  Build your Agent
                </h1>
                <span
                  data-testid="badge-soul-mate"
                  className="rs-agent-badge px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                >
                  SOUL MATE STUDIO
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#B8BDB4] italic">
                Build your soul mate to assist your life.
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {syncState !== "idle" && (
                <span
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-medium inline-flex items-center gap-1 ${
                    syncState === "synced"
                      ? "border-[#2D4D3D] bg-[#10221A] text-[#87C9AB]"
                      : syncState === "saving"
                      ? "rs-agent-badge"
                      : "border-[#3F2E2E] bg-[#1E1414] text-red-300"
                  }`}
                >
                  <Cloud className="w-3 h-3" />
                  <span className="hidden sm:inline">
                    {syncState === "synced"
                      ? "Đã đồng bộ"
                      : syncState === "saving"
                      ? "Đang lưu..."
                      : "Cục bộ"}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={() => commit(() => DEFAULT_AGENT_BUILDER_STATE)}
                className="h-7 px-2.5 rounded-lg border border-[#282C28] bg-[#121513] text-[11px] text-[#C5C8C0] hover:text-[#F3EEDF] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Mặc định</span>
              </button>
            </div>
          </header>

          {/* Fixed 3-Column Tab Bar (grid-cols-3, 0 overflow, 0 clipping on 390px) */}
          <div
            data-testid="agent-builder-tabs"
            className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#121513] border border-[#252824]"
            role="tablist"
          >
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  data-testid={`agent-tab-${item.id}`}
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`h-9 px-2 rounded-lg text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[#FF790F] text-[#0B0D0C] shadow-sm"
                      : "text-[#B8BDB4] hover:text-[#F3EEDF]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dedicated Scroll Region */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 sm:px-4 pt-3 pb-10">
        <div className="max-w-3xl mx-auto">
          {tab === "theme" && <AgentThemeTab state={state} onCommit={commit} />}
          {tab === "disc" && <AgentDiscTab state={state} onCommit={commit} />}
          {tab === "assistant" && <AgentAssistantTab state={state} onCommit={commit} />}
        </div>
      </div>
    </div>
  );
};
