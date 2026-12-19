import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Check,
  ChevronDown,
  Copy,
  FileJson,
  Pencil,
  X,
} from "lucide-react";
import type { WorkspaceMessage, WorkspaceSession } from "../contracts/harness";
import { computeMessageUsage, formatCompactTokens } from "./MessageUsagePopover";

interface SessionMenuModalProps {
  activeSession: WorkspaceSession | undefined;
  activeEpoch: string;
  messages: WorkspaceMessage[];
  onRenameSession?: (sessionId: string, title: string) => void;
  onDuplicateSession?: (sessionId: string) => void;
}

export const SessionMenuControl: React.FC<SessionMenuModalProps> = ({
  activeSession,
  activeEpoch,
  messages,
  onRenameSession,
  onDuplicateSession,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [modalMode, setModalMode] = useState<"json" | "interactions" | null>(
    null
  );
  const [copiedJson, setCopiedJson] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [menuOpen]);

  const titleText = activeSession?.title ?? "New Session";

  const startRename = () => {
    setMenuOpen(false);
    setDraftTitle(titleText);
    setRenaming(true);
  };

  const commitRename = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftTitle.trim();
    if (cleaned && activeSession && onRenameSession) {
      onRenameSession(activeSession.session_id, cleaned);
    }
    setRenaming(false);
  };

  const sessionJsonPayload = JSON.stringify(
    {
      session: activeSession ?? null,
      epoch: activeEpoch,
      message_count: messages.length,
      messages,
    },
    null,
    2
  );

  const assistantRuns = messages.filter((m) => m.role === "assistant");

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(sessionJsonPayload);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1600);
    } catch {
      // clipboard fallback
    }
  };

  return (
    <>
      <div ref={menuRef} className="relative flex items-center gap-2 min-w-0">
        {renaming ? (
          <form onSubmit={commitRename} className="flex items-center gap-1">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              autoFocus
              aria-label="Session title"
              className="h-6 w-44 px-2 rounded bg-[#080A09] border border-[#FF790F]/70 text-[11px] font-mono text-[#F3EEDF] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Save session title"
              className="h-6 px-1.5 rounded bg-[#FF790F] text-[#080A09] text-[10.5px] font-semibold"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setRenaming(false)}
              aria-label="Cancel rename"
              className="h-6 px-1 rounded text-[#82877D] hover:text-[#F3EEDF]"
            >
              <X className="w-3 h-3" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Session options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="h-6 px-2 rounded-md text-[11px] font-mono text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] inline-flex items-center gap-1 max-w-[240px] transition-colors"
          >
            <span className="truncate">{titleText}</span>
            <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" />
          </button>
        )}

        <span className="hidden md:inline text-[11px] font-mono text-[#82877D]">
          ·
        </span>
        <span className="hidden md:inline text-[11px] font-mono text-[#82877D] tabular-nums shrink-0">
          {activeSession?.work_id ?? activeEpoch}
        </span>

        {menuOpen && (
          <div
            role="menu"
            aria-label="Session menu"
            className="absolute right-0 top-full mt-1.5 z-40 w-56 rounded-xl border border-[#30332E] bg-[#141615] shadow-2xl py-1.5"
          >
            <button
              type="button"
              role="menuitem"
              disabled={!activeSession || !onRenameSession}
              onClick={startRename}
              className="w-full px-3 py-1.5 text-left text-[12px] text-[#DFDCD0] hover:bg-[#1E211F] disabled:opacity-40 flex items-center gap-2.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5 text-[#82877D]" />
              <span>Rename session</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!activeSession || !onDuplicateSession}
              onClick={() => {
                setMenuOpen(false);
                if (activeSession && onDuplicateSession) {
                  onDuplicateSession(activeSession.session_id);
                }
              }}
              className="w-full px-3 py-1.5 text-left text-[12px] text-[#DFDCD0] hover:bg-[#1E211F] disabled:opacity-40 flex items-center gap-2.5 transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-[#82877D]" />
              <span>Duplicate session</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setModalMode("json");
              }}
              className="w-full px-3 py-1.5 text-left text-[12px] text-[#DFDCD0] hover:bg-[#1E211F] flex items-center gap-2.5 transition-colors"
            >
              <FileJson className="w-3.5 h-3.5 text-[#82877D]" />
              <span>View session JSON</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setModalMode("interactions");
              }}
              className="w-full px-3 py-1.5 text-left text-[12px] text-[#DFDCD0] hover:bg-[#1E211F] flex items-center gap-2.5 transition-colors"
            >
              <Activity className="w-3.5 h-3.5 text-[#82877D]" />
              <span>View recent model interactions</span>
            </button>
          </div>
        )}
      </div>

      {/* Modal: View Session JSON or Recent Model Interactions */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            modalMode === "json"
              ? "Session JSON"
              : "Recent model interactions"
          }
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[80vh] rounded-2xl border border-[#30332E] bg-[#101211] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#30332E] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {modalMode === "json" ? (
                  <FileJson className="w-4 h-4 text-[#FF790F]" />
                ) : (
                  <Activity className="w-4 h-4 text-[#87C9AB]" />
                )}
                <h2 className="text-sm font-semibold text-[#F3EEDF]">
                  {modalMode === "json"
                    ? `Session JSON — ${titleText}`
                    : `Recent Model Interactions (${assistantRuns.length})`}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                {modalMode === "json" && (
                  <button
                    type="button"
                    onClick={() => void copyJson()}
                    className="h-7 px-2.5 rounded-md border border-[#30332E] bg-[#181B19] text-[11px] font-mono text-[#DFDCD0] hover:text-[#F3EEDF] inline-flex items-center gap-1"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#87C9AB]" />
                        <span className="text-[#87C9AB]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  aria-label="Close modal"
                  className="h-7 w-7 rounded-md text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-4">
              {modalMode === "json" ? (
                <pre className="text-[11.5px] font-mono text-[#D6D3C7] whitespace-pre-wrap break-words bg-[#080A09] border border-[#30332E] rounded-xl p-3">
                  {sessionJsonPayload}
                </pre>
              ) : assistantRuns.length === 0 ? (
                <p className="text-xs text-[#82877D] text-center py-8">
                  No model interactions recorded in this session yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-[#30332E] text-[#82877D]">
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Provider / Model</th>
                        <th className="py-2 pr-3">In / Out</th>
                        <th className="py-2 pr-3">Speed</th>
                        <th className="py-2 pr-3">Time</th>
                        <th className="py-2 pr-3">Cost</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252824]">
                      {assistantRuns.map((run, idx) => {
                        const u = computeMessageUsage(run);
                        return (
                          <tr key={run.message_id} className="text-[#DFDCD0]">
                            <td className="py-2 pr-3 text-[#82877D]">
                              {idx + 1}
                            </td>
                            <td className="py-2 pr-3">
                              <div className="text-[#F3EEDF]">
                                {run.model_id || "auto"}
                              </div>
                              <div className="text-[10px] text-[#82877D]">
                                {run.provider || "Harness"}
                              </div>
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              {formatCompactTokens(u.inputTokens)} /{" "}
                              {formatCompactTokens(u.outputTokens)}
                            </td>
                            <td className="py-2 pr-3 tabular-nums text-[#87C9AB]">
                              {u.speedTokPerSec.toFixed(1)} tok/s
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              {u.totalTimeSec.toFixed(1)}s
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              ${u.costUsd.toFixed(2)}
                            </td>
                            <td className="py-2">
                              <span
                                className={
                                  run.status === "DONE"
                                    ? "text-[#87C9AB]"
                                    : "text-[#FF790F]"
                                }
                              >
                                {run.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
