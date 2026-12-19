import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Signal,
  SignalHigh,
  SignalZero,
  Square,
  Wifi,
  X,
  XCircle,
} from "lucide-react";

export type VoiceJobKind = "research" | "render";
export type VoiceJobStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED";

/** Normalized async background voice job (flexible backend payloads are mapped into this shape). */
export interface VoiceJob {
  jobId: string;
  kind: VoiceJobKind;
  status: VoiceJobStatus;
  title: string;
  prompt: string;
  /** Human-readable result text, when the backend provides one. */
  resultText: string;
  /** Primary artifact URL (image/audio/document), when finished. */
  artifactUrl: string;
  artifactType: string;
  error: string;
  createdAt: string;
  updatedAt: string;
}

export interface AsyncVoiceJobsDockProps {
  /** Poll + render only while true (e.g. Live Voice modal is open). */
  enabled?: boolean;
  /** Fired once when a job transitions into DONE after having been seen running/queued. */
  onJobDone?: (job: VoiceJob) => void;
  /** Extra context fields merged into every dispatch payload (voice, texture, model...). */
  jobContext?: Record<string, string | number | boolean>;
  "data-testid"?: string;
}

const JOBS_URL = "/api/v1/workspace/voice/jobs";
const POLL_INTERVAL_MS = 4000;

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function pickString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function normalizeStatus(raw: string): VoiceJobStatus {
  const upper = raw.trim().toUpperCase();
  if (upper === "DONE" || upper === "COMPLETE" || upper === "COMPLETED" || upper === "SUCCEEDED" || upper === "SUCCESS") return "DONE";
  if (upper === "FAILED" || upper === "ERROR" || upper === "FAILURE") return "FAILED";
  if (upper === "RUNNING" || upper === "PROCESSING" || upper === "IN_PROGRESS" || upper === "IN PROCESS") return "RUNNING";
  return "QUEUED";
}

function normalizeKind(raw: string): VoiceJobKind {
  return raw.trim().toLowerCase().includes("render") ? "render" : "research";
}

/** Map one raw backend job record into the normalized VoiceJob shape. */
export function normalizeVoiceJob(raw: unknown): VoiceJob | null {
  const record = asRecord(raw);
  const jobId = pickString(record, ["job_id", "jobId", "id"]);
  if (!jobId) return null;

  const artifactRecord = asRecord(record.artifact);
  const resultRecord = asRecord(record.result);
  const artifacts = Array.isArray(record.artifacts) ? record.artifacts : [];
  const firstArtifact = artifacts.length > 0 ? asRecord(artifacts[0]) : {};

  const artifactUrl = pickString(record, [
    "artifact_url",
    "artifactUrl",
    "output_url",
    "result_url",
    "file_url",
    "download_url",
  ]) || pickString(artifactRecord, ["url", "download_url", "file_url"]) ||
    pickString(firstArtifact, ["url", "download_url", "file_url"]) ||
    pickString(resultRecord, ["url", "artifact_url", "download_url"]);

  const prompt = pickString(record, ["prompt", "input", "query", "request"]);
  const kind = normalizeKind(pickString(record, ["kind", "type", "job_type"]));

  return {
    jobId,
    kind,
    status: normalizeStatus(pickString(record, ["status", "state"])),
    title: pickString(record, ["title", "name"]) || prompt || (kind === "render" ? "Render nền" : "Nghiên cứu nền"),
    prompt,
    resultText: pickString(record, ["result_text", "resultText", "output_text", "outputText", "summary", "text"]) ||
      pickString(resultRecord, ["text", "summary", "content"]) ||
      (typeof record.result === "string" ? record.result : ""),
    artifactUrl,
    artifactType: pickString(record, ["artifact_type", "artifactType"]) ||
      pickString(artifactRecord, ["type", "mime_type", "mimeType"]) ||
      pickString(firstArtifact, ["type", "mime_type", "mimeType"]),
    error: pickString(record, ["error", "error_message", "failure_reason"]),
    createdAt: pickString(record, ["created_at", "createdAt", "created"]),
    updatedAt: pickString(record, ["updated_at", "updatedAt", "updated", "finished_at", "completed_at"]),
  };
}

/** Normalize a GET /voice/jobs payload: accepts a bare array or `{ jobs: [...] }` wrappers. */
export function normalizeVoiceJobs(payload: unknown): VoiceJob[] {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(asRecord(payload).jobs)
      ? (asRecord(payload).jobs as unknown[])
      : Array.isArray(asRecord(payload).items)
        ? (asRecord(payload).items as unknown[])
        : Array.isArray(asRecord(payload).data)
          ? (asRecord(payload).data as unknown[])
          : [];
  return list
    .map((entry) => normalizeVoiceJob(entry))
    .filter((job): job is VoiceJob => job !== null);
}

function statusBadge(status: VoiceJobStatus): { label: string; className: string } {
  switch (status) {
    case "DONE":
      return { label: "DONE", className: "bg-[#164E3F]/60 text-[#87C9AB] border-[#87C9AB]/40" };
    case "RUNNING":
      return { label: "RUNNING", className: "bg-[#24160B] text-[#FFB370] border-[#FF790F]/40" };
    case "FAILED":
      return { label: "FAILED", className: "bg-[#DC2626]/20 text-[#FCA5A5] border-[#DC2626]/50" };
    default:
      return { label: "QUEUED", className: "bg-[#1E2124] text-[#B8BCB4] border-[#3A3E42]" };
  }
}

function formatTime(raw: string): string {
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "";
  }
}

function artifactKindOf(job: VoiceJob): "image" | "audio" | "video" | "document" | "link" {
  const hint = `${job.artifactType} ${job.artifactUrl}`.toLowerCase();
  if (hint.includes("image") || /\.(png|jpe?g|gif|webp|svg)(\?|$)/.test(hint)) return "image";
  if (hint.includes("audio") || /\.(mp3|wav|ogg|m4a|webm)(\?|$)/.test(hint) && !hint.includes("video")) return "audio";
  if (hint.includes("video") || /\.(mp4|webm|mov)(\?|$)/.test(hint)) return "video";
  if (hint.includes("pdf") || hint.includes("document") || /\.(pdf|docx?|md|txt)(\?|$)/.test(hint)) return "document";
  return job.artifactUrl ? "link" : "document";
}

interface NetworkSnapshot {
  online: boolean;
  effectiveType: string;
  downlinkMbps: number | null;
}

function readNetworkSnapshot(): NetworkSnapshot {
  if (typeof navigator === "undefined") return { online: true, effectiveType: "", downlinkMbps: null };
  const conn = (navigator as Navigator & {
    connection?: { effectiveType?: string; downlink?: number; saveData?: boolean };
  }).connection;
  return {
    online: navigator.onLine,
    effectiveType: (conn?.effectiveType ?? "").toLowerCase(),
    downlinkMbps: typeof conn?.downlink === "number" ? conn.downlink : null,
  };
}

/**
 * Parallel background voice jobs dock: polls GET /voice/jobs, offers 1-tap
 * Research/Render dispatch (POST /voice/jobs), per-job cancel, an artifact
 * preview drawer, and a live 4G/5G reconnect status indicator.
 */
export const AsyncVoiceJobsDock: React.FC<AsyncVoiceJobsDockProps> = ({
  enabled = true,
  onJobDone,
  jobContext,
  "data-testid": testId = "async-voice-jobs-dock",
}) => {
  const [jobs, setJobs] = useState<VoiceJob[]>([]);
  const [dispatchText, setDispatchText] = useState("");
  const [dispatchingKind, setDispatchingKind] = useState<VoiceJobKind | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [network, setNetwork] = useState<NetworkSnapshot>(() => readNetworkSnapshot());
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string>("");
  const [failureCount, setFailureCount] = useState(0);

  const prevStatusRef = useRef<Map<string, VoiceJobStatus>>(new Map());
  const seenInitializedRef = useRef(false);
  const onJobDoneRef = useRef(onJobDone);
  onJobDoneRef.current = onJobDone;
  const jobContextRef = useRef(jobContext);
  jobContextRef.current = jobContext;
  const abortRef = useRef<AbortController | null>(null);

  const fetchJobs = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch(JOBS_URL, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload: unknown = await res.json();
      const next = normalizeVoiceJobs(payload);

      // Fire onJobDone only for transitions observed after the first snapshot,
      // so jobs that were already DONE before the dock mounted stay silent.
      if (seenInitializedRef.current) {
        for (const job of next) {
          const prev = prevStatusRef.current.get(job.jobId);
          if (prev && prev !== "DONE" && job.status === "DONE") {
            onJobDoneRef.current?.(job);
          }
        }
      }
      prevStatusRef.current = new Map(next.map((job) => [job.jobId, job.status]));
      seenInitializedRef.current = true;

      setJobs(next);
      setIsConnected(true);
      setFailureCount(0);
      setLastSyncAt(new Date().toLocaleTimeString("vi-VN"));
      setNetwork(readNetworkSnapshot());
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setIsConnected(false);
      setFailureCount((count) => count + 1);
      setNetwork(readNetworkSnapshot());
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void fetchJobs();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void fetchJobs();
    }, POLL_INTERVAL_MS);

    const onOnline = () => {
      setNetwork(readNetworkSnapshot());
      void fetchJobs();
    };
    const onOffline = () => setNetwork(readNetworkSnapshot());
    const onVisible = () => {
      if (document.visibilityState === "visible") void fetchJobs();
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
      abortRef.current?.abort();
    };
  }, [enabled, fetchJobs]);

  const dispatchJob = useCallback(
    async (kind: VoiceJobKind) => {
      const text =
        dispatchText.trim() ||
        (kind === "render"
          ? "Render bản nháp từ cuộc trò chuyện hiện tại"
          : "Nghiên cứu tổng hợp nhanh chủ đề đang trao đổi");
      setDispatchingKind(kind);
      setNotice(null);
      try {
        const res = await fetch(JOBS_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            prompt: text,
            input: text,
            title: text,
            ...(jobContextRef.current ?? {}),
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const created: unknown = await res.json().catch(() => ({}));
        const createdJob = normalizeVoiceJob(created) ?? normalizeVoiceJob(asRecord(created).job);
        if (createdJob) {
          prevStatusRef.current.set(createdJob.jobId, createdJob.status);
          setJobs((current) => {
            const rest = current.filter((job) => job.jobId !== createdJob.jobId);
            return [createdJob, ...rest].slice(0, 12);
          });
        }
        setNotice(kind === "render" ? "Đã giao việc Render nền — anh cứ nói tiếp, xong sẽ có thông báo." : "Đã giao việc Nghiên cứu nền — anh cứ nói tiếp, xong sẽ có thông báo.");
        setDispatchText("");
        window.setTimeout(() => void fetchJobs(), 400);
      } catch {
        setNotice("Chưa giao được việc nền (mạng/API lỗi). Anh thử lại sau vài giây.");
      } finally {
        setDispatchingKind(null);
      }
    },
    [dispatchText, fetchJobs]
  );

  const cancelJob = useCallback(
    async (jobId: string) => {
      setCancellingId(jobId);
      try {
        const res = await fetch(`${JOBS_URL}/${encodeURIComponent(jobId)}/cancel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setJobs((current) =>
          current.map((job) => (job.jobId === jobId ? { ...job, status: "FAILED" as VoiceJobStatus, error: job.error || "Đã hủy theo yêu cầu" } : job))
        );
        window.setTimeout(() => void fetchJobs(), 400);
      } catch {
        setNotice("Chưa hủy được việc nền này. Anh thử lại sau vài giây.");
      } finally {
        setCancellingId(null);
      }
    },
    [fetchJobs]
  );

  const selectedJob = jobs.find((job) => job.jobId === selectedJobId) ?? null;
  const activeCount = jobs.filter((job) => job.status === "QUEUED" || job.status === "RUNNING").length;

  // 4G/5G reconnect indicator: prefer the browser-reported effective type,
  // fall back to a neutral "4G/5G" label so the dock never claims a false 5G.
  const isSlowLink = network.effectiveType === "2g" || network.effectiveType === "3g" || network.effectiveType === "slow-2g";
  const linkLabel = network.effectiveType
    ? network.effectiveType.toUpperCase().replace("G", "G")
    : "4G/5G";
  const connectionOk = network.online && isConnected !== false;
  const connectionLabel = !network.online
    ? "Mất mạng — sẽ tự nối lại"
    : isConnected === false
      ? `Đang nối lại… (lỗi ${Math.max(1, failureCount)} lần)`
      : `${linkLabel}${network.downlinkMbps ? ` · ~${network.downlinkMbps} Mbps` : ""}${lastSyncAt ? ` · cập nhật ${lastSyncAt}` : ""}`;

  return (
    <section
      data-testid={testId}
      aria-label="Việc nền giọng nói (Nghiên cứu & Render)"
      className="w-full rounded-2xl border border-[#24282A] bg-[#121415]/90"
    >
      {/* Header: title + connection indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2124] px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#FF790F]/15 text-[#FF790F]">
            <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold text-[#E8E8E8]">Việc nền song song</span>
          <span className="rounded-full bg-[#1E2124] px-1.5 py-0.5 font-mono text-[10px] text-[#B8BCB4]">
            {activeCount} đang chạy
          </span>
        </div>

        <div
          data-testid="voice-connection-indicator"
          role="status"
          title={connectionOk ? "Kết nối realtime ổn định" : "Kết nối đang gián đoạn — dock tự thử lại"}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-mono ${
            connectionOk
              ? "border-[#87C9AB]/40 bg-[#164E3F]/40 text-[#87C9AB]"
              : "border-[#F59E0B]/50 bg-[#24160B] text-[#F5B942]"
          }`}
        >
          {connectionOk ? (
            isSlowLink ? (
              <Signal className="w-3 h-3" aria-hidden="true" />
            ) : (
              <SignalHigh className="w-3 h-3" aria-hidden="true" />
            )
          ) : (
            <SignalZero className="w-3 h-3 animate-pulse" aria-hidden="true" />
          )}
          <Wifi className="w-3 h-3" aria-hidden="true" />
          <span className="whitespace-nowrap">{connectionLabel}</span>
        </div>
      </div>

      {/* Quick 1-tap dispatch */}
      <form
        className="flex items-center gap-1.5 px-3.5 py-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          void dispatchJob("research");
        }}
      >
        <input
          type="text"
          value={dispatchText}
          onChange={(e) => setDispatchText(e.target.value)}
          data-testid="voice-job-dispatch-input"
          placeholder="Giao việc nền: điều anh muốn nghiên cứu / render…"
          aria-label="Nội dung việc nền cần giao"
          className="h-9 min-w-0 flex-1 rounded-full border border-[#2A2D30] bg-[#151719] px-3.5 text-xs text-[#F3EEDF] placeholder:text-[#767A74] focus:border-[#FF790F] focus:outline-none"
        />
        <button
          type="button"
          disabled={dispatchingKind !== null}
          data-testid="voice-job-dispatch-research-btn"
          onClick={() => void dispatchJob("research")}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#ECECEC] px-3 text-[11px] font-semibold text-[#101010] transition-opacity hover:bg-white disabled:opacity-40"
        >
          {dispatchingKind === "research" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Nghiên cứu</span>
        </button>
        <button
          type="button"
          disabled={dispatchingKind !== null}
          data-testid="voice-job-dispatch-render-btn"
          onClick={() => void dispatchJob("render")}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#FF790F]/50 bg-[#24160B] px-3 text-[11px] font-semibold text-[#FFB370] transition-colors hover:bg-[#2E1D0D] disabled:opacity-40"
        >
          {dispatchingKind === "render" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Render</span>
        </button>
        <button
          type="submit"
          aria-label="Giao việc nghiên cứu nền"
          className="hidden"
        >
          Giao việc
        </button>
      </form>

      {notice && (
        <p className="mx-3.5 mb-2 rounded-lg border border-[#2E3235] bg-[#151719] px-2.5 py-1.5 text-[11px] text-[#D4D6D0]" role="status">
          {notice}
        </p>
      )}

      {/* Job list */}
      <div className="max-h-56 space-y-1.5 overflow-y-auto px-3.5 pb-3">
        {jobs.length === 0 ? (
          <p data-testid="voice-jobs-empty" className="py-3 text-center text-[11px] text-[#767A74]">
            {isConnected === false
              ? "Chưa tải được danh sách việc nền — dock đang tự nối lại…"
              : "Chưa có việc nền nào. Gõ điều cần tra cứu rồi chạm Nghiên cứu / Render."}
          </p>
        ) : (
          jobs.map((job) => {
            const badge = statusBadge(job.status);
            const cancellable = job.status === "QUEUED" || job.status === "RUNNING";
            const selected = selectedJobId === job.jobId;
            return (
              <div
                key={job.jobId}
                data-testid={`voice-job-${job.jobId}`}
                data-status={job.status}
                data-kind={job.kind}
                className={`rounded-xl border px-2.5 py-2 transition-colors ${
                  selected ? "border-[#FF790F]/50 bg-[#181512]" : "border-[#222528] bg-[#151719]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedJobId(selected ? null : job.jobId)}
                    aria-expanded={selected}
                    data-testid={`voice-job-open-${job.jobId}`}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {job.status === "DONE" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#87C9AB]" aria-hidden="true" />
                    ) : job.status === "FAILED" ? (
                      <XCircle className="w-4 h-4 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
                    ) : job.status === "RUNNING" ? (
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#FFB370]" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="w-4 h-4 shrink-0 text-[#9A9E96]" aria-hidden="true" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-[#E8E8E8]">
                        {job.kind === "render" ? "Render" : "Nghiên cứu"} · {job.title}
                      </span>
                      <span className="block truncate font-mono text-[10px] text-[#767A74]">
                        {job.jobId}
                        {formatTime(job.updatedAt || job.createdAt) ? ` · ${formatTime(job.updatedAt || job.createdAt)}` : ""}
                      </span>
                    </span>
                  </button>
                  <span
                    data-testid={`voice-job-status-${job.jobId}`}
                    className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wide ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  {cancellable && (
                    <button
                      type="button"
                      disabled={cancellingId === job.jobId}
                      onClick={() => void cancelJob(job.jobId)}
                      aria-label={`Hủy việc nền ${job.jobId}`}
                      title="Hủy việc nền"
                      data-testid={`voice-job-cancel-${job.jobId}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DC2626]/40 bg-[#DC2626]/15 text-[#FCA5A5] transition-colors hover:bg-[#DC2626]/30 disabled:opacity-40"
                    >
                      {cancellingId === job.jobId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
                {job.status === "FAILED" && job.error && (
                  <p className="mt-1 flex items-start gap-1 text-[10.5px] text-[#FCA5A5]">
                    <AlertTriangle className="mt-px w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="line-clamp-2">{job.error}</span>
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Artifact output preview drawer */}
      {selectedJob && (
        <div
          data-testid="voice-artifact-drawer"
          className="border-t border-[#1E2124] px-3.5 py-3"
          role="region"
          aria-label="Xem kết quả việc nền"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-[#E8E8E8]">
              {selectedJob.kind === "render" ? "Kết quả Render" : "Kết quả Nghiên cứu"} · {selectedJob.title}
            </span>
            <span className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-bold ${statusBadge(selectedJob.status).className}`}>
              {statusBadge(selectedJob.status).label}
            </span>
            <button
              type="button"
              onClick={() => setSelectedJobId(null)}
              aria-label="Đóng ngăn xem kết quả"
              data-testid="voice-artifact-drawer-close"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#2E3235] text-[#9A9E96] hover:text-white"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {selectedJob.status !== "DONE" ? (
            <p className="text-[11px] text-[#9A9E96]">
              Việc đang ở trạng thái {statusBadge(selectedJob.status).label.toLowerCase()} — kết quả sẽ hiện tại đây khi xong,
              đồng thời AI sẽ phát loa thông báo.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedJob.resultText && (
                <p className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#222528] bg-[#0F1113] px-2.5 py-2 text-[11.5px] leading-relaxed text-[#D4D6D0]">
                  {selectedJob.resultText}
                </p>
              )}
              {selectedJob.artifactUrl &&
                (() => {
                  const kind = artifactKindOf(selectedJob);
                  if (kind === "image") {
                    return (
                      <img
                        src={selectedJob.artifactUrl}
                        alt={`Artifact của ${selectedJob.title}`}
                        data-testid="voice-artifact-image"
                        className="max-h-48 w-auto rounded-lg border border-[#222528] object-contain"
                      />
                    );
                  }
                  if (kind === "audio") {
                    return (
                      <audio
                        src={selectedJob.artifactUrl}
                        controls
                        data-testid="voice-artifact-audio"
                        className="w-full"
                      />
                    );
                  }
                  if (kind === "video") {
                    return (
                      <video
                        src={selectedJob.artifactUrl}
                        controls
                        data-testid="voice-artifact-video"
                        className="max-h-52 w-full rounded-lg border border-[#222528]"
                      />
                    );
                  }
                  return null;
                })()}
              {selectedJob.artifactUrl && (
                <a
                  href={selectedJob.artifactUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="voice-artifact-link"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#87C9AB] hover:text-[#A9DFC2]"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="max-w-[420px] truncate">Mở artifact đầy đủ</span>
                </a>
              )}
              {!selectedJob.resultText && !selectedJob.artifactUrl && (
                <p className="text-[11px] text-[#9A9E96]">Việc đã xong nhưng backend chưa trả nội dung/artifact để xem trước.</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default AsyncVoiceJobsDock;
