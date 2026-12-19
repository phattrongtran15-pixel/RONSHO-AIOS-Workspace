import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, CloudUpload, Radar, RefreshCw, ShieldAlert } from "lucide-react";
import { SystemAdvisorDossierBox } from "./SystemAdvisorDossierBox";

interface FaultItem {
  ring_id?: string;
  ring_title?: string;
  code: string;
  severity: string;
  detail: string;
  support_target: string;
}

interface PanoramaRadarData {
  generated_at_utc?: string;
  overall_status?: string;
  five_layer_assignment?: {
    mission_summary?: string;
  };
  rings?: {
    ring1_self_app?: { status: string; metrics: Record<string, any> };
    ring2_mother_aios?: { status: string; metrics: Record<string, any> };
    ring3_eight_ai_homes?: { status: string; metrics: Record<string, any> };
    ring4_host_pc_shield?: { status: string; metrics: Record<string, any> };
  };
  priority_support_queue?: FaultItem[];
  destinations?: {
    vault_outbox?: string;
    google_drive_packs?: string | null;
  };
}

function statusPillClass(st?: string): string {
  if (st === "CRITICAL") {
    return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40";
  }
  if (st === "DEGRADED") {
    return "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40";
  }
  return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40";
}

export const PanoramaFourRingCard: React.FC<{ highlightedLayer?: string }> = ({ highlightedLayer }) => {
  const [radar, setRadar] = useState<PanoramaRadarData | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncNote, setSyncNote] = useState<string>("");

  const loadRadar = useCallback(async (refresh = false) => {
    setBusy(true);
    try {
      const url = refresh ? "/api/v1/workspace/panorama-radar/refresh" : "/api/v1/workspace/panorama-radar";
      const res = await fetch(url);
      if (res.ok) {
        const payload = await res.json();
        setRadar(payload.radar || payload);
      }
    } catch {
      // Non-fatal in offline preview
    } finally {
      setBusy(false);
    }
  }, []);

  const handlePublishNotebookLM = async () => {
    setBusy(true);
    setSyncNote("");
    try {
      const res = await fetch("/api/v1/workspace/panorama-radar/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fast: false }),
      });
      if (res.ok) {
        const payload = await res.json();
        if (payload.radar) setRadar(payload.radar);
        const count = Array.isArray(payload.targets_written) ? payload.targets_written.length : 0;
        setSyncNote(`Đã đồng bộ ${count} bản sang Kho Lạnh & Google Drive (NotebookLM)`);
      }
    } catch {
      setSyncNote("Không kết nối được cổng xuất bản cục bộ");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void loadRadar(false);
  }, [loadRadar]);

  const r1 = radar?.rings?.ring1_self_app;
  const r2 = radar?.rings?.ring2_mother_aios;
  const r3 = radar?.rings?.ring3_eight_ai_homes;
  const r4 = radar?.rings?.ring4_host_pc_shield;
  const queue = (radar?.priority_support_queue || []).slice(0, 4);
  const emphasized = highlightedLayer === "context" || highlightedLayer === "loop";

  return (
    <div
      data-testid="panorama-four-ring-card"
      className={`rounded-xl border p-4 space-y-3 transition-all bg-white dark:bg-[#141715] ${
        emphasized
          ? "border-sky-500/70 dark:border-sky-400/60 ring-1 ring-sky-500/30"
          : "border-[#D4D1C7] dark:border-[#2A2D28]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Radar className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <h5 className="text-xs font-semibold uppercase tracking-wider text-[#111312] dark:text-[#F3EEDF]">
              Ý Thức Nhiệm Vụ &amp; Bản Đồ Radar 4 Vòng Đồng Tâm (Lớp 2 Context × Lớp 4 Loop)
            </h5>
            {radar?.overall_status && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${statusPillClass(radar.overall_status)}`}>
                {radar.overall_status}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#4A4E48] dark:text-[#A8ACA3] leading-snug">
            {radar?.five_layer_assignment?.mission_summary ||
              "Tự nhận thức sức khỏe chính RONSHO-App, hỗ trợ Hệ điều hành mẹ System_AIOS, giám sát 8 Nhà AI và canh gác an toàn chống virus máy trạm."}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadRadar(true)}
            className="px-2.5 py-1 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-[11px] font-medium text-[#2E322D] dark:text-[#D5D8CF] hover:bg-[#ECE9E0] dark:hover:bg-[#1D201D] inline-flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${busy ? "animate-spin" : ""}`} />
            <span>Quét 4 Vòng</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePublishNotebookLM()}
            className="px-2.5 py-1 rounded-lg bg-[#164E3F] text-[#F3EEDF] hover:brightness-110 text-[11px] font-medium inline-flex items-center gap-1"
          >
            <CloudUpload className="w-3 h-3" />
            <span>Nạp NotebookLM</span>
          </button>
        </div>
      </div>

      {syncNote && (
        <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
          {syncNote}
        </div>
      )}

      {/* 4 Concentric Rings Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
        <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF]">Vòng 1 · Chính Nó</span>
            <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border ${statusPillClass(r1?.status)}`}>
              {r1?.status || "SCAN"}
            </span>
          </div>
          <p className="font-mono text-[10.5px] text-[#5B6059] dark:text-[#9A9E96]">
            {r1?.metrics?.frontend_components_count ?? "?"} giao diện · {r1?.metrics?.backend_modules_count ?? "?"} module · Mock: {r1?.metrics?.mock_tagged_components_count ?? "?"}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF]">Vòng 2 · System_AIOS</span>
            <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border ${statusPillClass(r2?.status)}`}>
              {r2?.status || "SCAN"}
            </span>
          </div>
          <p className="font-mono text-[10.5px] text-[#5B6059] dark:text-[#9A9E96]">
            10 Khối: {r2?.metrics?.one_click_verify_passed ?? "?"}/{r2?.metrics?.one_click_verify_total ?? "?"} · Dịch vụ: {r2?.metrics?.services_listening ?? "?"}/{r2?.metrics?.services_total ?? "?"}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF]">Vòng 3 · 8 Nhà AI</span>
            <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border ${statusPillClass(r3?.status)}`}>
              {r3?.status || "SCAN"}
            </span>
          </div>
          <p className="font-mono text-[10.5px] text-[#5B6059] dark:text-[#9A9E96]">
            Sẵn sàng: {r3?.metrics?.homes_ready ?? "?"}/{r3?.metrics?.homes_total ?? 8} · Khóa Quota: {r3?.metrics?.quota_killswitch_locked ? "BẬT" : "KHÔNG"}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF]">Vòng 4 · Máy &amp; Virus</span>
            <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border ${statusPillClass(r4?.status)}`}>
              {r4?.status || "SCAN"}
            </span>
          </div>
          <p className="font-mono text-[10.5px] text-[#5B6059] dark:text-[#9A9E96]">
            Defender: {r4?.metrics?.defender_realtime_on ? "BẬT" : "TẮT"} · Đe dọa: {r4?.metrics?.defender_threats_count ?? 0} · Ổ C: {r4?.metrics?.disk_c_free_gb ?? "?"}GB
          </p>
        </div>
      </div>

      {/* Priority Support Queue */}
      {queue.length > 0 ? (
        <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-2.5 space-y-1.5">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5B6059] dark:text-[#9A9E96] flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-[#FF790F]" />
            <span>Tọa độ cần hỗ trợ ưu tiên (Lớp 3 Harness khóa cổng CF19 trước khi can thiệp sâu)</span>
          </div>
          <div className="space-y-1">
            {queue.map((f) => (
              <div key={f.code} className="text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-t border-[#E6E3DA] dark:border-[#1E211E] pt-1">
                <span className="text-[#2E322D] dark:text-[#D5D8CF] inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3 h-3 text-[#FF790F] shrink-0" />
                  <strong className="font-mono text-[10px]">[{f.severity}]</strong> {f.detail}
                </span>
                <span className="font-mono text-[10px] text-sky-700 dark:text-sky-400 shrink-0 truncate max-w-[260px]">
                  {f.support_target}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        radar && (
          <div className="text-[11px] text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Cả 4 Vòng đang xanh sạch — không có cảnh báo cần cứu hộ.</span>
          </div>
        )
      )}

      <SystemAdvisorDossierBox />
    </div>
  );
};
