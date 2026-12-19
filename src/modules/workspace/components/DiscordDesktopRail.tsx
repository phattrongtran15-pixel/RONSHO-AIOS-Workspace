import React from "react";
import { Plus, MessageSquare } from "lucide-react";
import type { WorkspaceDescriptor } from "../contracts/harness";
import type { PrimaryNavView } from "./Sidebar";

interface DiscordDesktopRailProps {
  activeNav: PrimaryNavView;
  chatMode: "session" | "room";
  workspaces: WorkspaceDescriptor[];
  activeWorkspaceId: string;
  onSelectHome: () => void;
  onSelectAiRoom: () => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onNewSession: () => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/[\s_-]+/).filter(Boolean);
  if (parts.length === 0) return "WS";
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const DiscordDesktopRail: React.FC<DiscordDesktopRailProps> = ({
  activeNav,
  chatMode,
  workspaces,
  activeWorkspaceId,
  onSelectHome,
  onSelectAiRoom,
  onSelectWorkspace,
  onNewSession,
}) => {
  const homeActive = activeNav === "chat" && chatMode === "session";
  const roomActive = activeNav === "chat" && chatMode === "room";

  const railBtn = (active: boolean) =>
    `relative group w-11 h-11 flex items-center justify-center transition-all duration-150 ${
      active
        ? "rounded-2xl bg-[#FF790F] text-white shadow-md"
        : "rounded-[22px] hover:rounded-2xl bg-[#1A1C1A] hover:bg-[#FF790F] text-[#D4D1C5] hover:text-white"
    }`;

  return (
    <aside
      aria-label="Workspace server rail"
      className="hidden lg:flex flex-col items-center w-[66px] shrink-0 h-full py-3 gap-2.5 bg-[#080A09] border-r border-[#222222] select-none z-20"
    >
      {/* Home / Direct Messages */}
      <div className="relative flex items-center justify-center w-full">
        {homeActive && (
          <span className="absolute left-0 w-1 h-8 rounded-r-full bg-[#F3EEDF]" aria-hidden="true" />
        )}
        <button
          type="button"
          onClick={onSelectHome}
          title="RON-SHO Home · Direct Messages"
          aria-label="RON-SHO Home"
          className={railBtn(homeActive)}
        >
          <MessageSquare className="w-5 h-5" />
        </button>
      </div>

      <div className="w-7 h-[2px] rounded-full bg-[#242424]" />

      {/* Featured AI Room (R-aAR) */}
      <div className="relative flex items-center justify-center w-full">
        {roomActive && (
          <span className="absolute left-0 w-1 h-8 rounded-r-full bg-[#F3EEDF]" aria-hidden="true" />
        )}
        <button
          type="button"
          onClick={onSelectAiRoom}
          title="Ronsho-aios AI Room (Bot Room)"
          aria-label="Ronsho-aios AI Room"
          className={railBtn(roomActive)}
        >
          <span className="text-[11px] font-bold tracking-tight">R-aAR</span>
        </button>
      </div>

      {/* Workspaces */}
      <div className="flex-1 w-full overflow-y-auto no-scrollbar flex flex-col items-center gap-2 py-0.5">
        {workspaces.slice(0, 6).map((ws) => {
          const isCurrent = ws.workspace_id === activeWorkspaceId;
          return (
            <div key={ws.workspace_id} className="relative flex items-center justify-center w-full">
              {isCurrent && !homeActive && !roomActive && (
                <span className="absolute left-0 w-1 h-6 rounded-r-full bg-[#F3EEDF]" aria-hidden="true" />
              )}
              <button
                type="button"
                onClick={() => onSelectWorkspace(ws.workspace_id)}
                title={ws.name}
                aria-label={ws.name}
                className={`w-11 h-11 rounded-[22px] hover:rounded-2xl text-[11.5px] font-semibold transition-all border ${
                  isCurrent
                    ? "border-[#FF790F]/60 bg-[#1E1E1E] text-[#F3EEDF]"
                    : "border-transparent bg-[#141414] hover:bg-[#1E1E1E] text-[#9A9A9A] hover:text-[#F3EEDF]"
                }`}
              >
                {initials(ws.name)}
              </button>
            </div>
          );
        })}

        {/* Add / New Session */}
        <button
          type="button"
          onClick={onNewSession}
          title="Tạo phiên mới"
          aria-label="Tạo phiên mới"
          className="w-11 h-11 rounded-[22px] hover:rounded-2xl bg-[#141414] hover:bg-[#164E3F] text-[#87C9AB] flex items-center justify-center transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </aside>
  );
};
