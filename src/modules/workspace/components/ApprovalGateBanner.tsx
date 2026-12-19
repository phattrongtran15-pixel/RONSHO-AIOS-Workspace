import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, ShieldAlert, X } from "lucide-react";

export interface ApprovalGateTicket {
  gate_id: string;
  session_id: string;
  permission_mode: string;
  tool_name: string;
  risk_level: string;
  action_summary: string;
  args_json: string;
  status: string;
  decision_comment?: string;
  created_at_utc: string;
  resolved_at_utc?: string;
}

interface ApprovalGateBannerProps {
  sessionId: string | null;
  isRunning: boolean;
  onResolved?: (gate: ApprovalGateTicket, decision: "APPROVED" | "REJECTED") => void;
}

function riskBadgeClass(risk: string): string {
  const r = (risk || "").toUpperCase();
  if (r === "CRITICAL" || r === "HIGH") {
    return "border-rose-500/40 bg-rose-500/15 text-rose-300";
  }
  if (r === "MEDIUM") {
    return "border-amber-500/40 bg-amber-500/15 text-amber-300";
  }
  return "border-sky-500/40 bg-sky-500/15 text-sky-300";
}

function formatArgsPreview(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw || "{}"), null, 2);
  } catch {
    return raw || "{}";
  }
}

export function ApprovalGateBanner({
  sessionId,
  isRunning,
  onResolved,
}: ApprovalGateBannerProps) {
  const [gates, setGates] = useState<ApprovalGateTicket[]>([]);
  const [busyGateId, setBusyGateId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/workspace/approval-gates?status=AWAITING_APPROVAL");
      if (!res.ok) return;
      const data = await res.json();
      const rows: ApprovalGateTicket[] = Array.isArray(data?.gates) ? data.gates : [];
      const filtered = sessionId
        ? rows.filter((g) => !g.session_id || g.session_id === sessionId)
        : rows;
      setGates(filtered);
    } catch {
      // ignore transient network errors
    }
  }, [sessionId]);

  useEffect(() => {
    void fetchPending();
    const timer = window.setInterval(() => void fetchPending(), isRunning ? 3000 : 10000);
    return () => window.clearInterval(timer);
  }, [fetchPending, isRunning]);

  const handleResolve = useCallback(
    async (gate: ApprovalGateTicket, decision: "approve" | "reject") => {
      setBusyGateId(gate.gate_id);
      try {
        const comment = (comments[gate.gate_id] || "").trim();
        const res = await fetch(
          `/api/v1/workspace/approval-gates/${encodeURIComponent(gate.gate_id)}/resolve`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ decision, comment }),
          }
        );
        const data = await res.json();
        if (res.ok && data?.ok) {
          const finalStatus = decision === "approve" ? "APPROVED" : "REJECTED";
          setGates((prev) => prev.filter((item) => item.gate_id !== gate.gate_id));
          setNotice(
            `${decision === "approve" ? "Đã duyệt" : "Đã từ chối"} ${gate.tool_name} (${gate.gate_id})`
          );
          window.setTimeout(() => setNotice(null), 3500);
          onResolved?.(gate, finalStatus);
        }
      } finally {
        setBusyGateId(null);
      }
    },
    [comments, onResolved]
  );

  if (gates.length === 0 && !notice) return null;

  return (
    <div className="mx-auto mb-2 w-full max-w-3xl space-y-2 px-3">
      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          {notice}
        </div>
      )}
      {gates.map((gate) => {
        const isBusy = busyGateId === gate.gate_id;
        const expanded = !!expandedIds[gate.gate_id];
        return (
          <div
            key={gate.gate_id}
            className="rounded-2xl border border-amber-500/35 bg-[#19191C] p-3 shadow-lg"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold text-[#F2F2F5]">
                      Chờ duyệt: <code className="text-amber-300">{gate.tool_name}</code>
                    </span>
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${riskBadgeClass(
                        gate.risk_level
                      )}`}
                    >
                      {gate.risk_level}
                    </span>
                    <span className="rounded-md border border-[#2C2C32] bg-[#222227] px-1.5 py-0.5 text-[10px] text-[#A0A0AA]">
                      {gate.permission_mode}
                    </span>
                    <span className="text-[10px] text-[#787882]">{gate.gate_id}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#D4D4DC]">{gate.action_summary}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleResolve(gate, "approve")}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-600/30 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Duyệt
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleResolve(gate, "reject")}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-600/15 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-600/25 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Từ chối
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIds((prev) => ({ ...prev, [gate.gate_id]: !expanded }))
                  }
                  className="rounded-lg border border-[#2B2B31] bg-[#212126] p-1 text-[#A0A0AA] hover:text-[#F2F2F5]"
                  title="Xem tham số lệnh"
                >
                  {expanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
            {expanded && (
              <div className="mt-2.5 space-y-2 border-t border-[#26262C] pt-2">
                <pre className="max-h-36 overflow-auto rounded-lg bg-[#111114] p-2 text-[11px] text-[#B8B8C4]">
                  {formatArgsPreview(gate.args_json)}
                </pre>
                <input
                  type="text"
                  value={comments[gate.gate_id] || ""}
                  onChange={(e) =>
                    setComments((prev) => ({ ...prev, [gate.gate_id]: e.target.value }))
                  }
                  placeholder="Ghi chú quyết định (tùy chọn)..."
                  className="w-full rounded-lg border border-[#2B2B31] bg-[#121215] px-2.5 py-1.5 text-xs text-[#E4E4EC] placeholder-[#6E6E78] focus:border-amber-500/50 focus:outline-none"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
