import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, Plus, RefreshCw, ShieldAlert } from "lucide-react";

interface AutomationRunLog {
  run_id: string;
  recipe_id: string;
  recipe_name: string;
  trigger: string;
  status: string;
  attempt: number;
  max_retries: number;
  quota_pct: number;
  summary: string;
  error: string;
  elapsed_ms: number;
  started_at_utc: string;
  finished_at_utc: string;
}

interface SchedulerStatus {
  running?: boolean;
  tick_sec?: number;
  tick_count?: number;
  runs_executed?: number;
  last_tick_utc?: string | null;
}

interface AutoSchedulerPanelProps {
  onRecipeCreated?: () => void;
}

export const AutoSchedulerPanel: React.FC<AutoSchedulerPanelProps> = ({
  onRecipeCreated,
}) => {
  const [name, setName] = useState("");
  const [scheduleType, setScheduleType] = useState<"cron" | "once">("cron");
  const [cronExpr, setCronExpr] = useState("*/15 * * * *");
  const [runAtLocal, setRunAtLocal] = useState("");
  const [maxRetries, setMaxRetries] = useState(2);
  const [minQuotaPct, setMinQuotaPct] = useState(15);
  const [promptText, setPromptText] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [runs, setRuns] = useState<AutomationRunLog[]>([]);
  const [scheduler, setScheduler] = useState<SchedulerStatus>({});

  const loadRunLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/workspace/automations/runs?limit=20");
      if (!res.ok) return;
      const data = await res.json();
      setRuns(Array.isArray(data.runs) ? data.runs : []);
      setScheduler(data.scheduler || {});
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    loadRunLogs();
  }, [loadRunLogs]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || saving) return;
    if (scheduleType === "once" && !runAtLocal) {
      setNotice("Vui lòng chọn thời điểm chạy cho lịch 1 lần.");
      return;
    }
    setSaving(true);
    setNotice(null);
    const runAtUtc =
      scheduleType === "once" && runAtLocal ? new Date(runAtLocal).toISOString() : "";
    const payload = {
      id: `auto-${Date.now().toString(36)}`,
      name: cleanName,
      schedule_type: scheduleType,
      cron_expr: scheduleType === "cron" ? cronExpr.trim() : "",
      run_at_utc: runAtUtc,
      schedule:
        scheduleType === "cron"
          ? `cron: ${cronExpr.trim()}`
          : `once: ${runAtLocal.replace("T", " ")}`,
      workspace: "System_AIOS",
      enabled: true,
      lastRun: "chưa chạy",
      max_retries: maxRetries,
      min_quota_pct: minQuotaPct,
      prompt: promptText.trim() || `Chạy kiểm tra tự động cho ${cleanName}`,
    };

    try {
      const res = await fetch("/api/v1/workspace/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setNotice("Không thể lưu lịch vào SQLite.");
      } else {
        setName("");
        setPromptText("");
        setNotice(`Đã lưu lịch '${cleanName}' vào SQLite AIOS.db (tự phục hồi khi khởi động lại).`);
        onRecipeCreated?.();
        await loadRunLogs();
      }
    } catch {
      setNotice("Lỗi kết nối tới bộ lập lịch nền.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* Real SQLite Scheduler Create Card */}
      <div className="rounded-xl border border-[#30332E] bg-[#101211] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30332E]/70 pb-2.5">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#FF790F]" />
            <h2 className="text-sm font-semibold text-[#F3EEDF]">
              Bộ lập lịch nền SQLite (Cron 5 trường &amp; Hẹn giờ 1 lần)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#164E3F]/50 border border-[#87C9AB]/40 text-[#87C9AB] text-[10px] font-mono">
            LIVE SQLite · tick {scheduler.tick_count ?? 0} · runs {scheduler.runs_executed ?? 0}
          </span>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên lịch chạy (VD: Quét quota mỗi 15 phút)"
            className="h-9 px-3 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D]"
          />

          <div className="flex gap-2">
            <select
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value as "cron" | "once")}
              className="h-9 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF]"
            >
              <option value="cron">Định kỳ (Cron 5 trường)</option>
              <option value="once">Hẹn giờ 1 lần (Once)</option>
            </select>

            {scheduleType === "cron" ? (
              <input
                type="text"
                value={cronExpr}
                onChange={(e) => setCronExpr(e.target.value)}
                placeholder="*/15 * * * *"
                className="flex-1 h-9 px-3 rounded-lg bg-[#080A09] border border-[#30332E] font-mono text-xs text-[#F3EEDF]"
              />
            ) : (
              <input
                type="datetime-local"
                value={runAtLocal}
                onChange={(e) => setRunAtLocal(e.target.value)}
                className="flex-1 h-9 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] font-mono text-xs text-[#F3EEDF]"
              />
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-[#A8ACA3]">
            <label className="flex items-center gap-1.5">
              Retry tối đa:
              <input
                type="number"
                min={0}
                max={5}
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
                className="w-14 h-8 px-2 rounded bg-[#080A09] border border-[#30332E] text-[#F3EEDF]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF790F]" />
              Tự ngắt khi quota &lt;
              <input
                type="number"
                min={0}
                max={100}
                value={minQuotaPct}
                onChange={(e) => setMinQuotaPct(Number(e.target.value))}
                className="w-14 h-8 px-2 rounded bg-[#080A09] border border-[#30332E] text-[#F3EEDF]"
              />
              %
            </label>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Ghi chú / lệnh kiểm tra..."
              className="flex-1 h-9 px-3 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D]"
            />
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="h-9 px-3.5 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-50 text-[#080A09] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Lưu lịch
            </button>
          </div>
        </form>

        {notice && (
          <div className="text-[11.5px] font-mono text-[#87C9AB] bg-[#080A09] border border-[#30332E] rounded-lg px-3 py-1.5">
            {notice}
          </div>
        )}
      </div>

      {/* SQLite Run History Table */}
      <div className="rounded-xl border border-[#30332E] bg-[#101211] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#A8ACA3]">
            Nhật ký lượt chạy thật (SQLite ws_automation_runs)
          </span>
          <button
            type="button"
            onClick={loadRunLogs}
            className="h-7 px-2.5 rounded-lg border border-[#30332E] bg-[#080A09] text-[#A8ACA3] hover:text-[#F3EEDF] text-[11px] inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Làm mới log
          </button>
        </div>

        {runs.length === 0 ? (
          <p className="text-xs text-[#82877D] font-mono py-2">
            Chưa có lượt chạy nào được ghi nhận. Bấm Run Now trên 1 recipe để ghi nhật ký SQLite.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px] font-mono">
              <thead>
                <tr className="border-b border-[#30332E] text-[#82877D]">
                  <th className="py-1.5 pr-3">Lịch chạy</th>
                  <th className="py-1.5 pr-3">Trạng thái</th>
                  <th className="py-1.5 pr-3">Retry</th>
                  <th className="py-1.5 pr-3">Quota</th>
                  <th className="py-1.5">Tóm tắt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30332E]/50">
                {runs.slice(0, 12).map((r) => (
                  <tr key={r.run_id}>
                    <td className="py-1.5 pr-3 text-[#F3EEDF] whitespace-nowrap">
                      {r.recipe_name}
                    </td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          r.status === "OK"
                            ? "bg-[#164E3F]/50 text-[#87C9AB]"
                            : r.status === "SKIPPED_LOW_QUOTA"
                            ? "bg-[#78350F]/50 text-[#FCD34D]"
                            : "bg-[#7F1D1D]/50 text-[#FCA5A5]"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 text-[#A8ACA3] whitespace-nowrap">
                      {r.attempt}/{r.max_retries + 1}
                    </td>
                    <td className="py-1.5 pr-3 text-[#A8ACA3] whitespace-nowrap">
                      {r.quota_pct}%
                    </td>
                    <td className="py-1.5 text-[#A8ACA3] max-w-xs truncate" title={r.summary}>
                      {r.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
