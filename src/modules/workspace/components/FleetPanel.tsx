import React, { useCallback, useEffect, useState } from "react";
import { OctagonX, Play, RefreshCw, Shield, Terminal, Globe, Search } from "lucide-react";

interface FleetBranch {
  role: string;
  name: string;
  allow_write: boolean;
  allowed_tools: string[];
  status: string;
  summary: string;
  artifacts: string[];
  latency_ms: number;
  model_id: string;
}

interface FleetRun {
  fleet_id: string;
  goal: string;
  roles: string[];
  status: string;
  started_at_utc: string;
  finished_at_utc: string | null;
  aborted: boolean;
  branches: FleetBranch[];
  orchestrator_summary: string;
}

const ROLE_OPTIONS = [
  {
    id: "researcher",
    label: "Researcher",
    desc: "Chỉ đọc + Tìm web/Vault",
    badge: "Read-Only",
    icon: Search,
  },
  {
    id: "builder",
    label: "Builder",
    desc: "Sửa code (auto-backup) + Test",
    badge: "Write + B03",
    icon: Terminal,
  },
  {
    id: "browser",
    label: "Browser",
    desc: "Playwright / Chrome CDP",
    badge: "MCP Browser",
    icon: Globe,
  },
] as const;

export const FleetPanel: React.FC = () => {
  const [goal, setGoal] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([
    "researcher",
    "builder",
    "browser",
  ]);
  const [runs, setRuns] = useState<FleetRun[]>([]);
  const [runningCount, setRunningCount] = useState(0);
  const [dispatching, setDispatching] = useState(false);
  const [aborting, setAborting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/workspace/fleet/runs?limit=8");
      if (!res.ok) return;
      const data = await res.json();
      setRuns(Array.isArray(data.runs) ? data.runs : []);
      setRunningCount(Number(data.running_count || 0));
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    if (runningCount <= 0) return;
    const timer = window.setInterval(loadRuns, 2200);
    return () => window.clearInterval(timer);
  }, [runningCount, loadRuns]);

  const toggleRole = (roleId: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleId)
        ? prev.length > 1
          ? prev.filter((r) => r !== roleId)
          : prev
        : [...prev, roleId]
    );
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = goal.trim();
    if (!clean || dispatching) return;
    setDispatching(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/workspace/fleet/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: clean, roles: selectedRoles }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(data.error || "Không thể giao việc song song.");
      } else {
        setGoal("");
        setFeedback(`Đã phân bổ ${selectedRoles.length} vai trò song song (${data.run?.fleet_id || ""}).`);
        await loadRuns();
      }
    } catch {
      setFeedback("Lỗi kết nối tới backend Fleet Orchestrator.");
    } finally {
      setDispatching(false);
    }
  };

  const handleAbortAll = async () => {
    setAborting(true);
    try {
      const res = await fetch("/api/v1/workspace/fleet/abort-all", { method: "POST" });
      const data = await res.json();
      setFeedback(`Dừng khẩn cấp: đã ngắt ${data.aborted_count ?? 0} phiên đang chạy.`);
      await loadRuns();
    } catch {
      setFeedback("Không thể gửi lệnh dừng khẩn cấp.");
    } finally {
      setAborting(false);
    }
  };

  const handleAbortRun = async (fleetId: string) => {
    try {
      await fetch(`/api/v1/workspace/fleet/runs/${encodeURIComponent(fleetId)}/abort`, {
        method: "POST",
      });
      await loadRuns();
    } catch {
      // ignore
    }
  };

  return (
    <section className="rounded-xl border border-[#30332E] bg-[#101211] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#30332E]/70 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#F3EEDF]">
              Phân thân Đa tác nhân (3-Role Parallel Fleet)
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-[#164E3F]/50 border border-[#87C9AB]/40 text-[#87C9AB] text-[10px] font-mono font-semibold">
              {runningCount}/3 RUNNING
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#A8ACA3]">
            Orchestrator giao việc song song tối đa 3 vai trò độc lập và gom bản tóm tắt gọn về luồng chính.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRuns}
            className="h-8 px-2.5 rounded-lg border border-[#30332E] bg-[#080A09] text-[#A8ACA3] hover:text-[#F3EEDF] text-xs inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Làm mới
          </button>
          <button
            type="button"
            onClick={handleAbortAll}
            disabled={aborting}
            className="h-8 px-3 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] border border-[#F87171]/50 text-[#FEE2E2] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <OctagonX className="w-3.5 h-3.5" />
            Dừng khẩn cấp
          </button>
        </div>
      </div>

      {/* 3 Role Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {ROLE_OPTIONS.map((role) => {
          const Icon = role.icon;
          const active = selectedRoles.includes(role.id);
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => toggleRole(role.id)}
              aria-pressed={active}
              className={`text-left rounded-lg border p-3 transition-colors ${
                active
                  ? "border-[#FF790F]/70 bg-[#FF790F]/10"
                  : "border-[#30332E] bg-[#080A09] opacity-65 hover:opacity-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3EEDF]">
                  <Icon className="w-3.5 h-3.5 text-[#FF790F]" />
                  {role.label}
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#1A1C1A] text-[#A8ACA3]">
                  {role.badge}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#A8ACA3]">{role.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Dispatch Form */}
      <form onSubmit={handleDispatch} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Nhập mục tiêu giao song song (VD: Kiểm tra sức khỏe server :8791, quét file test và chụp trang chính)..."
          className="flex-1 h-9 px-3 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]"
        />
        <button
          type="submit"
          disabled={dispatching || !goal.trim()}
          className="h-9 px-4 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-50 text-[#080A09] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {dispatching ? "Đang giao..." : `Giao ${selectedRoles.length} vai trò`}
        </button>
      </form>

      {feedback && (
        <div className="text-[11.5px] font-mono text-[#87C9AB] bg-[#080A09] border border-[#30332E] rounded-lg px-3 py-2">
          {feedback}
        </div>
      )}

      {/* Recent Parallel Runs */}
      {runs.length > 0 && (
        <div className="space-y-3 pt-1">
          {runs.slice(0, 3).map((run) => (
            <div
              key={run.fleet_id}
              className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[10.5px] text-[#82877D] mr-2">
                    {run.fleet_id}
                  </span>
                  <span className="text-xs font-medium text-[#F3EEDF]">{run.goal}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                      run.status === "DONE"
                        ? "bg-[#164E3F]/50 text-[#87C9AB]"
                        : run.status === "ABORTED"
                        ? "bg-[#7F1D1D]/50 text-[#FCA5A5]"
                        : "bg-[#FF790F]/20 text-[#FF790F]"
                    }`}
                  >
                    {run.status}
                  </span>
                  {run.status === "RUNNING" && (
                    <button
                      type="button"
                      onClick={() => handleAbortRun(run.fleet_id)}
                      className="px-2 py-0.5 rounded bg-[#7F1D1D] text-[#FEE2E2] text-[10px] font-semibold"
                    >
                      Dừng
                    </button>
                  )}
                </div>
              </div>

              {run.orchestrator_summary && (
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-[#DFDCD0] bg-[#101211] border border-[#30332E]/70 rounded-md p-2.5">
                  {run.orchestrator_summary}
                </pre>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {run.branches.map((b) => (
                  <div
                    key={`${run.fleet_id}-${b.role}`}
                    className="rounded-md border border-[#30332E]/80 bg-[#101211] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#F3EEDF] inline-flex items-center gap-1">
                        <Shield className="w-3 h-3 text-[#87C9AB]" />
                        {b.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#82877D]">
                        {b.status} · {b.latency_ms}ms
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A8ACA3] leading-snug">{b.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
