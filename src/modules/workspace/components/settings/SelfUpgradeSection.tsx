import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  FileCode2,
  Loader2,
  Play,
  Radar,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";

interface DoctrineStep {
  id: string;
  label: string;
  desc: string;
}

interface SelfUpgradeProposal {
  id: string;
  title: string;
  category: string;
  risk: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  evidence: string[];
  target_files: string[];
  plan_steps: string[];
  status: "PROPOSED" | "APPROVED" | "DISMISSED";
  decided_at?: string | null;
  decided_by?: string | null;
  execution_prompt: string;
}

interface SelfUpgradeHistoryItem {
  timestamp: string;
  event: string;
  status: string;
  title?: string;
  proposal_id?: string;
  builder_model?: string;
  verifier_model?: string;
  elapsed_ms?: number;
}

interface SelfUpgradeStatus {
  last_scan_at: string | null;
  scan_elapsed_ms?: number;
  metrics: {
    mock_markers_count: number;
    backend_compile_ok: boolean;
    frontend_build_fresh: boolean;
    oversized_files_count: number;
    proposals_total: number;
    proposals_approved: number;
  };
  proposals: SelfUpgradeProposal[];
  weapons_ready?: string[];
  history?: SelfUpgradeHistoryItem[];
  doctrine: {
    name: string;
    mandatory: boolean;
    steps: DoctrineStep[];
  };
}

interface SelfUpgradeSectionProps {
  onDispatchApprovedPrompt?: (executionPrompt: string) => void;
}

const RISK_STYLE: Record<string, string> = {
  LOW: "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB] border-[#164E3F]/30",
  MEDIUM: "bg-[#FEF3C7] dark:bg-[#2A1D0B] text-[#B45309] dark:text-[#F5B942] border-[#F59E0B]/30",
  HIGH: "bg-[#FEE2E2] dark:bg-[#2B0F12] text-[#B91C1C] dark:text-[#F87171] border-[#EF4444]/30",
};

export const SelfUpgradeSection: React.FC<SelfUpgradeSectionProps> = ({
  onDispatchApprovedPrompt,
}) => {
  const [data, setData] = useState<SelfUpgradeStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [verifyingBuild, setVerifyingBuild] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVerifyBuild = async () => {
    setVerifyingBuild(true);
    setError(null);
    setVerifyNotice(null);
    try {
      const res = await fetch("/api/v1/workspace/self-upgrade/verify-build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ run_frontend_build: true }),
      });
      const json = (await res.json()) as { ok?: boolean; status?: string; elapsed_ms?: number; backend_files_checked?: number };
      setVerifyNotice(
        json.ok
          ? `BUILD GREEN · ${json.backend_files_checked ?? 0} file backend + vite build PASS (${json.elapsed_ms ?? 0}ms)`
          : `BUILD FAILED (${json.status ?? res.status})`
      );
      void loadStatus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kiểm định build thất bại");
    } finally {
      setVerifyingBuild(false);
    }
  };

  const handleApproveAndRun = async (prop: SelfUpgradeProposal) => {
    setBusyId(prop.id);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/workspace/self-upgrade/proposals/${encodeURIComponent(prop.id)}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision: "APPROVED" }),
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        ok: boolean;
        proposal?: SelfUpgradeProposal;
        state?: SelfUpgradeStatus;
      };
      if (json.state) setData(json.state);
      const nextPrompt = json.proposal?.execution_prompt ?? prop.execution_prompt;
      if (onDispatchApprovedPrompt && nextPrompt) {
        onDispatchApprovedPrompt(nextPrompt);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể duyệt & giao thi công");
    } finally {
      setBusyId(null);
    }
  };

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/workspace/self-upgrade/status");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData((await res.json()) as SelfUpgradeStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể tải trạng thái tự quét");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleScan = async () => {
    setScanning(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/workspace/self-upgrade/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData((await res.json()) as SelfUpgradeStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Quét thất bại");
    } finally {
      setScanning(false);
    }
  };

  const handleDecide = async (
    proposalId: string,
    decision: "APPROVED" | "DISMISSED" | "PROPOSED"
  ) => {
    setBusyId(proposalId);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/workspace/self-upgrade/proposals/${encodeURIComponent(proposalId)}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision }),
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { ok: boolean; state?: SelfUpgradeStatus };
      if (json.state) setData(json.state);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể lưu quyết định");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mandatory Doctrine Banner */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radar className="w-4 h-4 text-[#FF790F]" />
            <div>
              <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                Quy trình bắt buộc: Tự cường hóa kiến trúc vận hành
              </h3>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                App tự quét mã nguồn &amp; sức khỏe hệ thống (chỉ đọc), sinh đề xuất kèm bằng chứng — chỉ thi công khi Ron bấm Duyệt.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleVerifyBuild()}
              disabled={verifyingBuild}
              className="h-8 px-2.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] hover:bg-[#F4F2EC] dark:hover:bg-[#171A18] disabled:opacity-60 text-[#111312] dark:text-[#F3EEDF] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              {verifyingBuild ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#164E3F] dark:text-[#87C9AB]" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              )}
              {verifyingBuild ? "Đang kiểm..." : "Kiểm định Build"}
            </button>
            <button
              type="button"
              onClick={() => void handleScan()}
              disabled={scanning}
              className="h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#EA6B08] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              {scanning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {scanning ? "Đang quét..." : "Quét App Ngay"}
            </button>
          </div>
        </div>

        {/* Tier-1 Self-Strengthening Arsenal Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D] mr-1">
            VŨ KHÍ TẦNG 1:
          </span>
          {[
            "verify_and_rollback",
            "safe_reload_workspace",
            "build_dispatch",
            "gp07_verify",
          ].map((w) => (
            <span
              key={w}
              className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#164E3F]/12 text-[#164E3F] dark:bg-[#164E3F]/25 dark:text-[#87C9AB] border border-[#164E3F]/25"
            >
              ● {w}
            </span>
          ))}
        </div>

        {verifyNotice && (
          <div className="rounded-lg border border-[#164E3F]/30 bg-[#164E3F]/10 px-3 py-1.5 text-[11px] font-mono text-[#164E3F] dark:text-[#87C9AB]">
            {verifyNotice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
          {(data?.doctrine?.steps ?? []).map((step) => (
            <div
              key={step.id}
              title={step.desc}
              className="rounded-lg border border-[#E5E2D9] dark:border-[#242723] bg-[#F4F2EC] dark:bg-[#111412] px-2.5 py-2"
            >
              <div className="text-[10.5px] font-semibold text-[#111312] dark:text-[#F3EEDF] leading-tight">
                {step.label}
              </div>
              <div className="text-[10px] text-[#5B6059] dark:text-[#82877D] mt-0.5 line-clamp-2">
                {step.desc}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Metrics Strip */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] px-3 py-2">
            <div className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D]">MỐC MOCK CÒN LẠI</div>
            <div className="text-base font-semibold font-mono text-[#D93025] dark:text-[#F87171]">
              {data.metrics.mock_markers_count}
            </div>
          </div>
          <div className="rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] px-3 py-2">
            <div className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D]">BACKEND COMPILE</div>
            <div className="text-xs font-semibold font-mono mt-1 text-[#164E3F] dark:text-[#87C9AB]">
              {data.metrics.backend_compile_ok ? "PASS · 0 LỖI" : "CÓ LỖI"}
            </div>
          </div>
          <div className="rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] px-3 py-2">
            <div className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D]">BUNDLE DIST</div>
            <div className="text-xs font-semibold font-mono mt-1 text-[#164E3F] dark:text-[#87C9AB]">
              {data.metrics.frontend_build_fresh ? "ĐỒNG BỘ" : "CẦN BUILD LẠI"}
            </div>
          </div>
          <div className="rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] px-3 py-2">
            <div className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D]">ĐỀ XUẤT / ĐÃ DUYỆT</div>
            <div className="text-base font-semibold font-mono text-[#111312] dark:text-[#F3EEDF]">
              {data.metrics.proposals_total} / <span className="text-[#FF790F]">{data.metrics.proposals_approved}</span>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#EF4444]/40 bg-[#FEE2E2]/40 dark:bg-[#2B0F12] px-3 py-2 text-xs text-[#B91C1C] dark:text-[#F87171]">
          {error}
        </div>
      )}

      {/* Proposal Queue */}
      {loading ? (
        <div className="py-8 text-center text-xs text-[#6E736B] dark:text-[#82877D]">
          Đang tải danh sách đề xuất...
        </div>
      ) : (
        <div className="space-y-2.5">
          {(data?.proposals ?? []).map((prop) => {
            const isBusy = busyId === prop.id;
            return (
              <div
                key={prop.id}
                className={`rounded-xl border p-3.5 space-y-2.5 transition-opacity ${
                  prop.status === "DISMISSED"
                    ? "border-[#D4D1C7]/60 dark:border-[#242723] bg-[#F4F2EC]/60 dark:bg-[#0A0C0B] opacity-60"
                    : prop.status === "APPROVED"
                      ? "border-[#164E3F]/60 dark:border-[#87C9AB]/40 bg-white dark:bg-[#0D1311]"
                      : "border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold border ${
                          RISK_STYLE[prop.risk] ?? RISK_STYLE.MEDIUM
                        }`}
                      >
                        {prop.risk}
                      </span>
                      <span className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D]">
                        {prop.category}
                      </span>
                      {prop.status === "APPROVED" && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold bg-[#164E3F] text-[#F3EEDF]">
                          <ShieldCheck className="w-3 h-3" /> RON ĐÃ DUYỆT
                        </span>
                      )}
                      {prop.status === "DISMISSED" && (
                        <span className="px-1.5 py-0.5 rounded text-[9.5px] font-mono bg-[#E2DFD5] dark:bg-[#1E211E] text-[#6E736B]">
                          ĐÃ BỎ QUA
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                      {prop.title}
                    </h4>
                    <p className="text-[11px] text-[#5B6059] dark:text-[#A8ACA3]">
                      {prop.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {prop.status !== "APPROVED" ? (
                      <>
                        {onDispatchApprovedPrompt && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleApproveAndRun(prop)}
                            className="h-7 px-2.5 rounded-lg bg-[#FF790F] hover:bg-[#EA6B08] text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                          >
                            <Play className="w-3 h-3" />
                            Duyệt &amp; Thi công
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecide(prop.id, "APPROVED")}
                          className="h-7 px-2.5 rounded-lg bg-[#164E3F] hover:bg-[#1B604E] text-[#F3EEDF] text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Chỉ duyệt
                        </button>
                      </>
                    ) : (
                      onDispatchApprovedPrompt && (
                        <button
                          type="button"
                          onClick={() => onDispatchApprovedPrompt(prop.execution_prompt)}
                          className="h-7 px-2.5 rounded-lg bg-[#FF790F] hover:bg-[#EA6B08] text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          Chạy trong Chat
                        </button>
                      )
                    )}
                    {prop.status !== "DISMISSED" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecide(prop.id, "DISMISSED")}
                        className="h-7 px-2 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-[11px] text-[#5B6059] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Bỏ qua
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecide(prop.id, "PROPOSED")}
                        className="h-7 px-2 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-[11px] text-[#5B6059] dark:text-[#A8ACA3]"
                      >
                        Mở lại
                      </button>
                    )}
                  </div>
                </div>

                {/* Physical file:line evidence */}
                {prop.evidence.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {prop.evidence.map((ev) => (
                      <span
                        key={ev}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F4F2EC] dark:bg-[#141715] border border-[#E5E2D9] dark:border-[#242723] text-[10px] font-mono text-[#4A4E48] dark:text-[#A8ACA3]"
                      >
                        <FileCode2 className="w-3 h-3 text-[#FF790F] shrink-0" />
                        {ev}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upgrade & Verification History Ledger */}
      {(data?.history?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-3.5 space-y-2">
          <div className="text-[10.5px] font-mono font-semibold text-[#6E736B] dark:text-[#82877D]">
            LỊCH SỬ NÂNG CẤP &amp; KIỂM ĐỊNH GẦN NHẤT
          </div>
          <div className="space-y-1">
            {(data?.history ?? []).slice(0, 6).map((h, i) => (
              <div
                key={`${h.timestamp}-${i}`}
                className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-[#E5E2D9]/60 dark:border-[#242723]/60 last:border-b-0"
              >
                <div className="min-w-0 truncate text-[#111312] dark:text-[#F3EEDF]">
                  <span className="font-mono text-[10px] text-[#FF790F] mr-1.5">{h.event}</span>
                  <span>{h.title || h.proposal_id || (h.verifier_model ? `${h.builder_model} → ${h.verifier_model}` : "")}</span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#6E736B] dark:text-[#82877D]">
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
