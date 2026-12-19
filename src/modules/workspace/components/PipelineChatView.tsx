import React, { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Layers, SlidersHorizontal } from "lucide-react";
import { WorkspaceComposer } from "./shared";
import { PipelineArtifactsPanel } from "./pipeline/PipelineArtifactsPanel";
import { PipelineFlowBar } from "./pipeline/PipelineFlowBar";
import { PipelineRunbookPanel } from "./pipeline/PipelineRunbookPanel";
import { PipelineStepsDrawer } from "./pipeline/PipelineStepsDrawer";
import { PipelineTimeline } from "./pipeline/PipelineTimeline";
import {
  PIPELINE_REFRESH_EVENT,
  PipelineArtifact,
  PipelineMessage,
  PipelineProject,
  PipelineSession,
  PipelineStateResponse,
  PipelineStep,
  normalizeApiBase,
} from "./pipeline/types";

interface PipelineChatViewProps {
  baseUrl: string;
  selectedPipelineId?: string | null;
  selectedSessionId?: string | null;
  onSessionChange?: (
    pipelineId: string,
    sessionId: string,
    pipelineName?: string,
    sessionTitle?: string
  ) => void;
}

export const PipelineChatView: React.FC<PipelineChatViewProps> = ({
  baseUrl,
  selectedPipelineId,
  selectedSessionId,
  onSessionChange,
}) => {
  const apiBase = normalizeApiBase(baseUrl);
  const [pipelines, setPipelines] = useState<PipelineProject[]>([]);
  const [sessions, setSessions] = useState<PipelineSession[]>([]);
  const [activePipelineId, setActivePipelineId] = useState<string | null>(selectedPipelineId || null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(selectedSessionId || null);
  const [steps, setSteps] = useState<PipelineStep[]>([]);
  const [messages, setMessages] = useState<PipelineMessage[]>([]);
  const [artifacts, setArtifacts] = useState<PipelineArtifact[]>([]);
  const [centerTab, setCenterTab] = useState<"chat" | "runbook" | "artifacts">("chat");
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingStep, setEditingStep] = useState<Partial<PipelineStep> | null>(null);
  const [input, setInput] = useState("");
  const [running, setRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const loadState = useCallback(
    async (pid?: string | null, sid?: string | null) => {
      const params = new URLSearchParams();
      if (pid) params.set("pipeline_id", pid);
      if (sid) params.set("session_id", sid);
      const q = params.toString() ? `?${params.toString()}` : "";
      const res = await fetch(`${apiBase}/api/v1/workspace/pipelines${q}`);
      if (!res.ok) return;
      const data: PipelineStateResponse = await res.json();
      if (!data?.ok) return;
      const nextPipes = data.pipelines || [];
      const nextSessions = data.sessions || [];
      setPipelines(nextPipes);
      setSessions(nextSessions);
      setActivePipelineId(data.active_pipeline_id);
      setActiveSessionId(data.active_session_id);
      setSteps(data.steps || []);
      setMessages(data.messages || []);
      setArtifacts(data.artifacts || []);
      if (data.active_pipeline_id && data.active_session_id && onSessionChange) {
        const pObj = nextPipes.find((p) => p.id === data.active_pipeline_id);
        const sObj = nextSessions.find((s) => s.id === data.active_session_id);
        onSessionChange(data.active_pipeline_id, data.active_session_id, pObj?.name, sObj?.title);
      }
    },
    [apiBase, onSessionChange]
  );

  useEffect(() => {
    loadState(selectedPipelineId, selectedSessionId);
  }, [selectedPipelineId, selectedSessionId, loadState]);

  const postJson = async (path: string, body: Record<string, unknown>, signal?: AbortSignal) => {
    const res = await fetch(`${apiBase}/api/v1/workspace/pipelines/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify(body),
    });
    return res.json();
  };

  const notifySidebar = () => window.dispatchEvent(new Event(PIPELINE_REFRESH_EVENT));
  const activePipeline = pipelines.find((p) => p.id === activePipelineId) || null;
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  const handleSend = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? input).trim();
    if (!text || running || !activePipelineId || !activeSessionId) return;
    setInput("");
    setCenterTab("chat");
    setRunning(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await postJson(
        "send",
        { pipeline_id: activePipelineId, session_id: activeSessionId, prompt: text },
        ctrl.signal
      );
      await loadState(activePipelineId, activeSessionId);
      notifySidebar();
    } catch {
      // aborted or transient network error
    } finally {
      abortRef.current = null;
      setRunning(false);
    }
  };

  return (
    <div className="h-full w-full flex bg-[var(--rs-canvas)] text-[var(--rs-text)] overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <header className="px-6 py-2.5 border-b border-[var(--rs-border)] bg-[var(--rs-surface)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 text-xs text-[var(--rs-text-muted)]">
            <span className="truncate font-medium text-[var(--rs-text)]">
              {activePipeline ? `${activePipeline.icon} ${activePipeline.name}` : "Pipeline Chat"}
            </span>
            {activePipeline?.description && (
              <span className="hidden md:inline truncate text-[var(--rs-text-muted)]">
                · {activePipeline.description}
              </span>
            )}
            {activeSession && !activePipeline?.description && (
              <span className="hidden sm:inline truncate text-[var(--rs-text-muted)]">/ {activeSession.title}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCenterTab(centerTab === "runbook" ? "chat" : "runbook")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                centerTab === "runbook"
                  ? "bg-[#FF790F]/15 border-[#FF790F]/40 text-[#FF790F]"
                  : "bg-[var(--rs-subtle)] border-[var(--rs-border)] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-elevated)]"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Runbook
            </button>
            <button
              type="button"
              onClick={() => setCenterTab(centerTab === "artifacts" ? "chat" : "artifacts")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                centerTab === "artifacts"
                  ? "bg-[#FF790F]/15 border-[#FF790F]/40 text-[#FF790F]"
                  : "bg-[var(--rs-subtle)] border-[var(--rs-border)] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-elevated)]"
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Artifacts ({artifacts.length})
            </button>
            <button
              type="button"
              onClick={() => setShowDrawer((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showDrawer
                  ? "bg-[#FF790F] border-[#FF790F] text-black"
                  : "bg-[var(--rs-subtle)] border-[var(--rs-border)] text-[var(--rs-text)] hover:bg-[var(--rs-elevated)]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Đội hình ({steps.filter((s) => s.enabled).length})
            </button>
          </div>
        </header>

        <PipelineFlowBar
          steps={steps}
          running={running}
          onClickStep={(step) => {
            setEditingStep(step);
            setShowDrawer(true);
          }}
        />

        {centerTab === "runbook" ? (
          <PipelineRunbookPanel
            pipeline={activePipeline}
            onSaveRunbook={async (rb) => {
              if (!activePipelineId) return;
              await postJson("runbook", { pipeline_id: activePipelineId, runbook_md: rb });
              await loadState(activePipelineId, activeSessionId);
            }}
            onClose={() => setCenterTab("chat")}
          />
        ) : centerTab === "artifacts" ? (
          <PipelineArtifactsPanel
            artifacts={artifacts}
            onVote={async (aid) => {
              await postJson("artifacts/vote", { artifact_id: aid, delta: 1 });
              await loadState(activePipelineId, activeSessionId);
            }}
          />
        ) : (
          <PipelineTimeline
            pipeline={activePipeline}
            messages={messages}
            running={running}
            onPickStarter={(p) => handleSend(p)}
          />
        )}

        <WorkspaceComposer
          value={input}
          onChange={setInput}
          onSend={() => handleSend()}
          onStop={() => {
            abortRef.current?.abort();
            setRunning(false);
          }}
          running={running}
          placeholder="Nhập đề bài để chạy chuỗi 1 → N, hoặc gõ @handle để gọi riêng 1 bước..."
          sendLabel="Chạy chuỗi"
          leftMeta={
            <>
              <span>Pipeline · {steps.filter((s) => s.enabled).length} bước bật</span>
              {steps.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setInput((prev) => `${prev ? prev + " " : ""}@${s.handle} `)}
                  className="px-2 py-0.5 rounded-md bg-[var(--rs-subtle)] hover:bg-[var(--rs-elevated)] text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
                >
                  @{s.handle}
                </button>
              ))}
            </>
          }
        />
      </div>

      {showDrawer && (
        <PipelineStepsDrawer
          steps={steps}
          onClose={() => setShowDrawer(false)}
          onSaveStep={async (step) => {
            if (!activePipelineId) return;
            await postJson("steps/upsert", { ...step, pipeline_id: activePipelineId });
            await loadState(activePipelineId, activeSessionId);
          }}
          onDeleteStep={async (sid) => {
            if (!activePipelineId) return;
            await postJson("steps/delete", { pipeline_id: activePipelineId, step_id: sid });
            await loadState(activePipelineId, activeSessionId);
          }}
          onReorderSteps={async (orderedIds) => {
            if (!activePipelineId) return;
            await postJson("steps/reorder", { pipeline_id: activePipelineId, ordered_ids: orderedIds });
            await loadState(activePipelineId, activeSessionId);
          }}
          editingStep={editingStep}
          setEditingStep={setEditingStep}
        />
      )}
    </div>
  );
};

export default PipelineChatView;
