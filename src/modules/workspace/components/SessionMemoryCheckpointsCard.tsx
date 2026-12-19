import React, { useEffect, useState } from "react";
import { Brain, Check, GitCommitHorizontal, RefreshCw, Save } from "lucide-react";
import type { WorkspaceSession } from "../contracts/harness";

interface GraphCheckpointItem {
  checkpoint_id: string;
  run_id: string;
  session_id: string;
  node_name: string;
  step_index: number;
  status: string;
  payload: Record<string, unknown>;
  created_at_utc: string;
}

interface SessionMemoryCheckpointsCardProps {
  activeSession: WorkspaceSession | null;
  resolvedBaseUrl: string;
  harnessMode: string;
}

export const SessionMemoryCheckpointsCard: React.FC<SessionMemoryCheckpointsCardProps> = ({
  activeSession,
  resolvedBaseUrl,
  harnessMode,
}) => {
  const [summaryDraft, setSummaryDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [checkpoints, setCheckpoints] = useState<GraphCheckpointItem[]>([]);
  const [loadingCp, setLoadingCp] = useState(false);

  const sessionId = activeSession?.session_id ?? null;

  useEffect(() => {
    setSummaryDraft(activeSession?.auto_summary ?? "");
    setSavedToast(false);
  }, [sessionId, activeSession?.auto_summary]);

  const fetchCheckpoints = async () => {
    if (!sessionId || harnessMode !== "live") {
      setCheckpoints([]);
      return;
    }
    setLoadingCp(true);
    try {
      const res = await fetch(
        `${resolvedBaseUrl}/api/v1/workspace/sessions/${encodeURIComponent(sessionId)}/checkpoints`
      );
      if (res.ok) {
        const data = await res.json();
        setCheckpoints(Array.isArray(data.checkpoints) ? data.checkpoints : []);
      }
    } catch {
      // ignore network error in offline mode
    } finally {
      setLoadingCp(false);
    }
  };

  useEffect(() => {
    void fetchCheckpoints();
  }, [sessionId, resolvedBaseUrl, harnessMode]);

  const handleSaveSummary = async () => {
    if (!sessionId || harnessMode !== "live") return;
    setSaving(true);
    try {
      const res = await fetch(
        `${resolvedBaseUrl}/api/v1/workspace/sessions/${encodeURIComponent(sessionId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ auto_summary: summaryDraft }),
        }
      );
      if (res.ok) {
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!activeSession) return null;

  return (
    <div className="space-y-3">
      {/* Editable Rolling Session Memory */}
      <div className="rounded-xl border border-[#262626] bg-[#141615] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8ACA3]">
            <Brain className="w-3.5 h-3.5 text-[#FF790F]" />
            <span>Bộ nhớ phiên (Auto-Summary)</span>
          </div>
          <button
            type="button"
            disabled={saving || harnessMode !== "live"}
            onClick={() => void handleSaveSummary()}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#1A1C1A] border border-[#30332E] text-[#E8E8E8] hover:border-[#FF790F] disabled:opacity-50"
          >
            {savedToast ? (
              <>
                <Check className="w-3 h-3 text-[#22C55E]" />
                <span>Đã lưu</span>
              </>
            ) : (
              <>
                <Save className="w-3 h-3" />
                <span>{saving ? "Đang lưu…" : "Lưu"}</span>
              </>
            )}
          </button>
        </div>
        <textarea
          value={summaryDraft}
          onChange={(e) => setSummaryDraft(e.target.value)}
          rows={3}
          placeholder="Tóm tắt cuốn chiếu đầu phiên (tự cập nhật sau mỗi lượt chat, anh có thể chỉnh tay bất cứ lúc nào)…"
          aria-label="Session auto summary"
          className="w-full rounded-lg bg-[#0D100F] border border-[#262626] p-2 text-[11.5px] leading-relaxed text-[#E8E8E8] placeholder:text-[#767676] focus:outline-none focus:border-[#FF790F]/70 resize-y"
        />
      </div>

      {/* Layer-5 Graph Checkpoints */}
      <div className="rounded-xl border border-[#262626] bg-[#141615] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8ACA3]">
            <GitCommitHorizontal className="w-3.5 h-3.5 text-[#87C9AB]" />
            <span>Graph Checkpoints ({checkpoints.length})</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchCheckpoints()}
            aria-label="Refresh graph checkpoints"
            className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#E8E8E8] hover:bg-[#1A1C1A]"
          >
            <RefreshCw className={`w-3 h-3 ${loadingCp ? "animate-spin" : ""}`} />
          </button>
        </div>
        {checkpoints.length === 0 ? (
          <p className="text-[11px] text-[#767676]">
            Chưa có checkpoint nào cho phiên này (sẽ tự ghi ở mỗi lượt chạy AI).
          </p>
        ) : (
          <ul className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {checkpoints.slice(0, 12).map((cp) => (
              <li
                key={cp.checkpoint_id}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-[#0D100F] border border-[#242424] text-[11px]"
              >
                <span className="font-mono text-[#E8E8E8] truncate">
                  #{cp.step_index} · {cp.node_name}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[#87C9AB]">
                  {cp.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
