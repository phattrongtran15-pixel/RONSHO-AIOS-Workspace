import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Play,
  Loader2,
  Copy,
  Check,
  ShieldCheck,
  FileCode2,
  Palette,
  Layers,
} from "lucide-react";
import { normalizeApiBase } from "./pipeline/types";

interface DesignViolation {
  file: string;
  line: number;
  rule: string;
  match: string;
}

interface GateResult {
  ok: boolean;
  passed: boolean;
  checked_files: number;
  violations_count: number;
  violations: DesignViolation[];
  raw_output: string;
  engine: string;
  checked_at: string;
}

interface TokenInfo {
  token: string;
  role: string;
  light: string;
  dark: string;
}

interface ProtectedApp {
  id: string;
  subtitle: string;
  storage: string;
  status: "active" | "planned";
  guard_mode: string;
}

interface EnforcementStatus {
  agents_md_linked: boolean;
  build_gate_locked: boolean;
  shared_primitives: string[];
}

interface DesignGatePayload {
  ok: boolean;
  enforcement?: EnforcementStatus;
  appearance_axes?: { axis: string; values: string; hook: string }[];
  contract_path: string;
  script_path: string;
  contract_markdown: string;
  tokens: TokenInfo[];
  protected_apps: ProtectedApp[];
  gate_result: GateResult;
}

export const DesignGateTab: React.FC<{ baseUrl: string }> = ({ baseUrl }) => {
  const apiBase = normalizeApiBase(baseUrl);
  const [data, setData] = useState<DesignGatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/api/v1/workspace/design-gate`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as DesignGatePayload;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được Design Gate");
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleRunGate = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/api/v1/workspace/design-gate/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const gate = (await res.json()) as GateResult;
      setData((prev) => (prev ? { ...prev, gate_result: gate } : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi chạy check:design");
    } finally {
      setRunning(false);
    }
  };

  const handleCopyContract = async () => {
    if (!data?.contract_markdown) return;
    try {
      await navigator.clipboard.writeText(data.contract_markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--rs-text-muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--rs-accent)]" />
        Đang tải Hợp đồng Thiết kế & chạy cổng kiểm tra...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-500">
        {error}
      </div>
    );
  }

  const gate = data?.gate_result;
  const passed = gate?.passed ?? false;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <ShieldCheck className="h-4 w-4 text-[var(--rs-accent)]" />
              <h3 className="text-sm font-semibold text-[var(--rs-text)]">
                Design Gate · Hợp đồng Thiết kế & Cổng Tự Quét
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  passed
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                }`}
              >
                {passed ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                {passed
                  ? `PASS · ${gate?.checked_files ?? 0} file · 0 lỗi`
                  : `FAIL · ${gate?.violations_count ?? 0} vi phạm`}
              </span>
            </div>
            <p className="text-xs text-[var(--rs-text-muted)]">
              Một nơi duy nhất tập trung quy chuẩn Light/Dark, bảng token semantic{" "}
              <code className="font-mono text-[var(--rs-text-secondary)]">--rs-*</code> và nút tự quét{" "}
              <code className="font-mono text-[var(--rs-text-secondary)]">check:design</code> trước khi build.
            </p>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={() => void handleRunGate()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--rs-accent)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Chạy check:design
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}

        {data?.enforcement && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-3 py-2 text-[11px] flex items-center justify-between gap-2">
              <span className="text-[var(--rs-text-secondary)]">1. Luật đầu phiên (AGENTS.md)</span>
              <span className={data.enforcement.agents_md_linked ? "font-semibold text-emerald-600 dark:text-emerald-400" : "text-rose-500"}>
                {data.enforcement.agents_md_linked ? "Đã gắn" : "Chưa gắn"}
              </span>
            </div>
            <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-3 py-2 text-[11px] flex items-center justify-between gap-2">
              <span className="text-[var(--rs-text-secondary)]">2. Shared UI Primitives</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {data.enforcement.shared_primitives.length} linh kiện
              </span>
            </div>
            <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-3 py-2 text-[11px] flex items-center justify-between gap-2">
              <span className="text-[var(--rs-text-secondary)]">3. Khóa cứng npm run build</span>
              <span className={data.enforcement.build_gate_locked ? "font-semibold text-emerald-600 dark:text-emerald-400" : "text-rose-500"}>
                {data.enforcement.build_gate_locked ? "Bắt buộc" : "Chưa khóa"}
              </span>
            </div>
          </div>
        )}

        {gate && (
          <div className="mt-3 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--rs-text-muted)]">
              <span>
                Engine: <strong className="text-[var(--rs-text-secondary)] font-mono">{gate.engine}</strong>
              </span>
              <span>Cập nhật: {new Date(gate.checked_at).toLocaleTimeString()}</span>
            </div>
            <pre className="text-[11px] font-mono text-[var(--rs-text-secondary)] whitespace-pre-wrap break-all leading-relaxed">
              {gate.raw_output}
            </pre>
            {gate.violations.length > 0 && (
              <div className="space-y-1 pt-1">
                {gate.violations.map((v, idx) => (
                  <div
                    key={`${v.file}-${v.line}-${idx}`}
                    className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-600 dark:text-rose-300 font-mono"
                  >
                    {v.file}:{v.line} · {v.rule} → {v.match}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--rs-accent)]" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--rs-text-secondary)]">
            Ứng dụng trong phạm vi bảo vệ (Kiến trúc 3 nhóm độc lập)
          </h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(data?.protected_apps ?? []).map((app) => (
            <div
              key={app.id}
              className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--rs-text)]">{app.id}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    app.status === "active"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-[var(--rs-subtle)] text-[var(--rs-text-muted)]"
                  }`}
                >
                  {app.status === "active" ? "Đang bảo vệ" : "Chờ build"}
                </span>
              </div>
              <div className="text-[11px] text-[var(--rs-text-secondary)]">{app.subtitle}</div>
              <div className="text-[10px] font-mono text-[var(--rs-text-muted)]">{app.storage}</div>
            </div>
          ))}
        </div>
      </div>

      {data?.appearance_axes && data.appearance_axes.length > 0 && (
        <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--rs-accent)]" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--rs-text-secondary)]">
              Nguồn chuẩn Settings Center → Appearance (5 Trục Điều Khiển)
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {data.appearance_axes.map((ax) => (
              <div key={ax.axis} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-2.5 space-y-1">
                <div className="text-xs font-semibold text-[var(--rs-text)]">{ax.axis}</div>
                <div className="text-[11px] text-[var(--rs-text-secondary)]">{ax.values}</div>
                <div className="text-[10px] font-mono text-[var(--rs-text-muted)] truncate">{ax.hook}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--rs-accent)]" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--rs-text-secondary)]">
              Bảng Token Semantic (--rs-*) · Tự đổi theo Sáng / Tối
            </h4>
          </div>
          <span className="text-[11px] text-[var(--rs-text-muted)]">
            Thử bấm nút Mặt trời / Mặt trăng góc trên phải để xem swatch đổi màu tức thì
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {(data?.tokens ?? []).map((t) => (
            <div
              key={t.token}
              className="flex items-center gap-2.5 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-2.5"
            >
              <span
                className="h-7 w-7 rounded-md border border-[var(--rs-border-strong)] shrink-0"
                style={{ backgroundColor: `var(${t.token})` }}
                title={`Live var(${t.token})`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-mono font-semibold text-[var(--rs-text)] truncate">
                  {t.token}
                </div>
                <div className="text-[10px] text-[var(--rs-text-muted)] truncate">
                  {t.role} · L:{t.light} / D:{t.dark}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileCode2 className="h-4 w-4 text-[var(--rs-accent)] shrink-0" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--rs-text-secondary)] truncate">
              Hợp đồng Thiết kế ({data?.contract_path})
            </h4>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyContract()}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-2.5 py-1 text-[11px] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)] transition-colors shrink-0"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            {copied ? "Đã copy" : "Copy Hợp đồng"}
          </button>
        </div>
        <pre className="max-h-96 overflow-y-auto rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-3.5 text-xs font-mono text-[var(--rs-text-secondary)] whitespace-pre-wrap leading-relaxed">
          {data?.contract_markdown || "Chưa tìm thấy DESIGN_CONTRACT.md"}
        </pre>
      </div>
    </div>
  );
};
