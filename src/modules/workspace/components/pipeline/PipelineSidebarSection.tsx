import React, { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Folder, FolderPlus, Plus, Workflow } from "lucide-react";
import {
  PIPELINE_REFRESH_EVENT,
  PipelineProject,
  PipelineSession,
  formatShortTime,
  normalizeApiBase,
} from "./types";

const MAX_VISIBLE_PIPELINE_SESSIONS = 7;

interface PipelineSidebarSectionProps {
  baseUrl: string;
  activeView: string;
  activeSessionId?: string | null;
  onSelectSession: (
    pipelineId: string,
    sessionId: string,
    pipelineName?: string,
    sessionTitle?: string
  ) => void;
}

export const PipelineSidebarSection: React.FC<PipelineSidebarSectionProps> = ({
  baseUrl,
  activeView,
  activeSessionId,
  onSelectSession,
}) => {
  const apiBase = normalizeApiBase(baseUrl);
  const [expanded, setExpanded] = useState(true);
  const [openProjects, setOpenProjects] = useState<Record<string, boolean>>({});
  const [showAllMap, setShowAllMap] = useState<Record<string, boolean>>({});
  const [sessions, setSessions] = useState<PipelineSession[]>([]);
  const [pipelines, setPipelines] = useState<PipelineProject[]>([]);
  const [creatingPipe, setCreatingPipe] = useState(false);
  const [newPipeName, setNewPipeName] = useState("");
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/api/v1/workspace/pipelines`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        const listPipes: PipelineProject[] = Array.isArray(data.pipelines) ? data.pipelines : [];
        const listSess: PipelineSession[] = Array.isArray(data.sessions) ? data.sessions : [];
        setPipelines(listPipes);
        setSessions(listSess);
        setOpenProjects((prev) => {
          if (Object.keys(prev).length > 0 || listPipes.length === 0) return prev;
          return { [listPipes[0].id]: true };
        });
      }
    } catch {
      // silent sidebar poll error
    }
  }, [apiBase]);

  useEffect(() => {
    loadList();
    const handler = () => loadList();
    window.addEventListener(PIPELINE_REFRESH_EVENT, handler);
    return () => window.removeEventListener(PIPELINE_REFRESH_EVENT, handler);
  }, [loadList]);

  const handleCreatePipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPipeName.trim();
    if (!name || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/v1/workspace/pipelines/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description: "Chuỗi chuyên gia 1 → N" }),
      });
      const created = await res.json();
      if (created?.ok && created.pipeline_id && created.session_id) {
        setNewPipeName("");
        setCreatingPipe(false);
        setOpenProjects((prev) => ({ ...prev, [created.pipeline_id]: true }));
        await loadList();
        onSelectSession(created.pipeline_id, created.session_id, name, "Phiên #1");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSession = async (e: React.MouseEvent, pipe: PipelineProject) => {
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/v1/workspace/pipelines/sessions/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipeline_id: pipe.id, title: "" }),
      });
      const created = await res.json();
      if (created?.ok && created.session_id) {
        setOpenProjects((prev) => ({ ...prev, [pipe.id]: true }));
        await loadList();
        onSelectSession(pipe.id, created.session_id, pipe.name, created.title || "Phiên mới");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-3 px-2 select-none" aria-label="Pipeline Projects">
      <div
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer text-xs font-medium text-[var(--rs-text-muted)] hover:text-[var(--rs-text)] hover:bg-[var(--rs-subtle)] transition-colors"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {expanded ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
          <Workflow className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
          <span className="truncate font-semibold tracking-tight text-[var(--rs-text)]">Pipeline</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] text-[var(--rs-text-muted)] tabular-nums">{sessions.length}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(true);
              setCreatingPipe((v) => !v);
            }}
            title="Tạo Project Pipeline mới"
            className="p-0.5 rounded hover:bg-[var(--rs-hover)] text-[var(--rs-text-muted)] hover:text-[#FF790F] transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded && creatingPipe && (
        <form onSubmit={handleCreatePipeline} className="mt-1.5 px-1.5 flex items-center gap-1">
          <input
            autoFocus
            value={newPipeName}
            onChange={(e) => setNewPipeName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setCreatingPipe(false);
                setNewPipeName("");
              }
            }}
            placeholder="Tên Project Pipeline..."
            className="flex-1 min-w-0 px-2 py-1 rounded-md bg-[var(--rs-surface)] border border-[#FF790F]/40 text-xs text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !newPipeName.trim()}
            className="px-2 py-1 rounded-md bg-[#FF790F] text-black text-[11px] font-semibold disabled:opacity-40"
          >
            Tạo
          </button>
        </form>
      )}

      {expanded && (
        <div className="mt-1 space-y-1 pl-1">
          {pipelines.length === 0 ? (
            <div className="px-3 py-2 text-[11px] text-[var(--rs-text-muted)]">Chưa có Project Pipeline</div>
          ) : (
            pipelines.map((pipe) => {
              const pipeSessions = sessions.filter((s) => s.pipeline_id === pipe.id);
              const isOpen = openProjects[pipe.id] ?? false;
              const showAll = showAllMap[pipe.id] ?? false;
              const visible = showAll
                ? pipeSessions
                : pipeSessions.slice(0, MAX_VISIBLE_PIPELINE_SESSIONS);
              const hiddenCount = Math.max(0, pipeSessions.length - MAX_VISIBLE_PIPELINE_SESSIONS);

              return (
                <div key={pipe.id}>
                  <div
                    onClick={() =>
                      setOpenProjects((prev) => ({ ...prev, [pipe.id]: !isOpen }))
                    }
                    className="group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer text-[12.5px] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)] transition-colors"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-3 h-3 text-[var(--rs-text-muted)] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3 h-3 text-[var(--rs-text-muted)] shrink-0" />
                      )}
                      <Folder className="w-3.5 h-3.5 text-[var(--rs-text-muted)] shrink-0" />
                      <span className="truncate font-medium">{pipe.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11px] text-[var(--rs-text-muted)] tabular-nums">{pipeSessions.length}</span>
                      <button
                        type="button"
                        onClick={(e) => handleCreateSession(e, pipe)}
                        disabled={busy}
                        title={`Tạo phiên mới trong ${pipe.name}`}
                        className="p-0.5 rounded opacity-70 group-hover:opacity-100 hover:bg-[var(--rs-hover)] text-[var(--rs-text-muted)] hover:text-[#FF790F] transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-0.5 space-y-0.5 pl-4">
                      {visible.map((s) => {
                        const isSelected = activeView === "pipeline-chat" && activeSessionId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onSelectSession(s.pipeline_id, s.id, pipe.name, s.title)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[12px] transition-colors ${
                              isSelected
                                ? "bg-[#FF790F]/15 text-[var(--rs-text)] border border-[#FF790F]/30"
                                : "text-[var(--rs-text-muted)] hover:text-[var(--rs-text)] hover:bg-[var(--rs-hover)] border border-transparent"
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#FF790F] shrink-0" />}
                              <span className="truncate">{s.title}</span>
                            </span>
                            <span className="text-[10.5px] text-[var(--rs-text-muted)] shrink-0 tabular-nums">
                              {formatShortTime(s.updated_at)}
                            </span>
                          </button>
                        );
                      })}
                      {hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowAllMap((prev) => ({ ...prev, [pipe.id]: !showAll }))
                          }
                          className="w-full text-left px-2.5 py-1 text-[11px] text-[var(--rs-text-muted)] hover:text-[#FF790F] transition-colors"
                        >
                          {showAll ? "Thu gọn" : `More (${hiddenCount})`}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};
