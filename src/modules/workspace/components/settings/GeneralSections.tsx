import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Globe,
  Info,
  Keyboard,
  LayoutGrid,
  Monitor,
  Bell,
  Moon,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sun,
} from "lucide-react";
import type { HarnessMode } from "../../contracts/harness";
import { resolveHarnessBaseUrl } from "../../contracts/harness";
import { buildQrMatrix } from "../../utils/qrMatrix";
import {
  DARK_THEME_PRESETS,
  FONT_FAMILY_OPTIONS,
  LIGHT_THEME_PRESETS,
  type ContrastLevel,
  type FontFamilyChoice,
  type FontSizePx,
  type ThemeMode,
  type ThemePaletteColors,
  type WorkspacePreferences,
} from "./types";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
      checked
        ? "bg-[#164E3F] border-[#87C9AB]/60"
        : "bg-[#E2DFD5] dark:bg-[#1A1C1A] border-[#C9C5B9] dark:border-[#30332E]"
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
        checked
          ? "translate-x-[18px] bg-[#87C9AB]"
          : "translate-x-[2px] bg-[#7A7E76] dark:bg-[#82877D]"
      }`}
    />
  </button>
);

/* ── 1. Harness & Connection ─────────────────────────────────────────────── */

interface HarnessSectionProps {
  draftMode: HarnessMode;
  onChangeMode: (mode: HarnessMode) => void;
  draftBaseUrl: string;
  onChangeBaseUrl: (url: string) => void;
  activeEpoch: string;
  sessionsCount: number;
  workspacesCount: number;
  preferences?: WorkspacePreferences;
  onUpdatePreferences?: (patch: Partial<WorkspacePreferences>) => void;
}

export const HarnessSection: React.FC<HarnessSectionProps> = ({
  draftMode,
  onChangeMode,
  draftBaseUrl,
  onChangeBaseUrl,
  activeEpoch,
  sessionsCount,
  workspacesCount,
  preferences,
  onUpdatePreferences,
}) => {
  const resolvedPreview = resolveHarnessBaseUrl(draftBaseUrl);

  return (
    <div className="space-y-4">
      {/* Workspace Interface Layout & Input Box (Group A) */}
      {preferences && onUpdatePreferences && (
        <>
          <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-3.5 h-3.5 text-[#FF790F]" />
              <div>
                <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                  Interface Layout
                </h3>
                <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                  Switch between focused Knowledge Work (wide chat, inspector hidden) and full Software Engineering (3-column diff &amp; tools).
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: "knowledge",
                    title: "Knowledge Work",
                    desc: "Clean chat-first workspace without side diff inspector",
                  },
                  {
                    id: "engineering",
                    title: "Software Engineering",
                    desc: "Full 3-column layout with Changes, Terminal & Inspector",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({ interfaceLayout: opt.id })
                  }
                  className={`text-left rounded-lg border px-3 py-2.5 transition-colors ${
                    preferences.interfaceLayout === opt.id
                      ? "border-[#FF790F] bg-[#FFF3E6] dark:bg-[#24160B] text-[#111312] dark:text-[#F3EEDF]"
                      : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#4A4E48] dark:text-[#A8ACA3] hover:border-[#82877D]"
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.title}</div>
                  <div className="text-[10.5px] opacity-80 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
            <div className="px-4 py-2.5 flex items-center gap-2">
              <Send className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                Input Box
              </h3>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                  Send message
                </div>
                <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                  Choose whether Enter sends immediately or requires Ctrl+Enter.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#141715] p-0.5 shrink-0">
                {(
                  [
                    { id: "enter", label: "Enter" },
                    { id: "ctrl+enter", label: "Ctrl+Enter" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ sendKey: opt.id })}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      preferences.sendKey === opt.id
                        ? "bg-white dark:bg-[#232623] text-[#111312] dark:text-[#F3EEDF] shadow-xs"
                        : "text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                  Queued messages
                </div>
                <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                  How to handle follow-up prompts submitted while the agent is busy.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#141715] p-0.5 shrink-0">
                {(
                  [
                    { id: "queue", label: "Queue" },
                    { id: "immediate", label: "Send Immediately" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({ queuedMessageMode: opt.id })
                    }
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      preferences.queuedMessageMode === opt.id
                        ? "bg-white dark:bg-[#232623] text-[#111312] dark:text-[#F3EEDF] shadow-xs"
                        : "text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Execution Mode Card */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div>
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Harness Execution Mode
            </h3>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D] mt-0.5">
              Route all workspace calls through the headless HarnessClient contract.
            </p>
          </div>
          <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
            VITE_HARNESS_MODE
          </span>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]"
          role="radiogroup"
          aria-label="Harness execution mode"
        >
          <button
            type="button"
            role="radio"
            aria-checked={draftMode === "mock"}
            onClick={() => onChangeMode("mock")}
            className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              draftMode === "mock"
                ? "bg-[#FEF3C7] dark:bg-[#221A0E] border border-[#D97706]/50 dark:border-[#6B4A16] text-[#92400E] dark:text-[#F5B942]"
                : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] dark:bg-[#F5B942]" aria-hidden="true" />
            MOCK (Local Simulator)
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={draftMode === "live"}
            onClick={() => onChangeMode("live")}
            className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              draftMode === "live"
                ? "bg-[#164E3F] border border-[#87C9AB]/50 text-[#F3EEDF] dark:text-[#87C9AB]"
                : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#87C9AB]" aria-hidden="true" />
            LIVE (HttpHarnessClient)
          </button>
        </div>
      </div>

      {/* Base URL Card */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <label
            htmlFor="harness-base-url-input"
            className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]"
          >
            Harness Base URL
          </label>
          <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
            VITE_HARNESS_BASE_URL
          </span>
        </div>

        <input
          id="harness-base-url-input"
          type="text"
          value={draftBaseUrl}
          onChange={(e) => onChangeBaseUrl(e.target.value)}
          placeholder="Blank for same-origin proxy, or http://127.0.0.1:8791"
          className="w-full h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] placeholder:text-[#7A7E76] dark:placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#6E736B] dark:text-[#82877D]">
          <span className="truncate">
            Resolved Endpoint:{" "}
            <span className="text-[#111312] dark:text-[#A8ACA3] font-medium">
              {resolvedPreview}
            </span>
          </span>
          {draftBaseUrl && (
            <button
              type="button"
              onClick={() => onChangeBaseUrl("")}
              className="inline-flex items-center gap-1 text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Same-origin
            </button>
          )}
        </div>
      </div>

      {/* AIOS.db Status + App Version Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              <Database className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              AIOS.db Status
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#164E3F] dark:text-[#87C9AB]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#164E3F] dark:bg-[#87C9AB]" />
              WAL Healthy
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-y-1.5 text-[11px] font-mono">
            <dt className="text-[#6E736B] dark:text-[#82877D]">Active Epoch</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF] tabular-nums">
              {activeEpoch}
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Indexed Sessions</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF] tabular-nums">
              {sessionsCount} runs
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Workspaces</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF] tabular-nums">
              {workspacesCount} repos
            </dd>
          </dl>
        </div>

        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              <Info className="w-3.5 h-3.5 text-[#FF790F]" />
              App Version
            </span>
            <span className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] tabular-nums">
              v0.1.0-w1a
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-y-1.5 text-[11px] font-mono">
            <dt className="text-[#6E736B] dark:text-[#82877D]">Release</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF]">
              Wave 1A MVP
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Contract</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF]">
              /api/v1/workspace
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Frontend LLM</dt>
            <dd className="text-right text-[#164E3F] dark:text-[#87C9AB]">
              Zero-SDK Headless
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
};

/* ── 2. Remote & Mobile ──────────────────────────────────────────────────── */

interface RemoteMobileSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

interface LiveRemoteStatus {
  ok: boolean;
  online: boolean;
  device_name: string;
  tailscale_url: string;
  tailscale_ips: string[];
  serve_active: boolean;
  serve_target: string;
}

export const RemoteMobileSection: React.FC<RemoteMobileSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  const [copied, setCopied] = useState(false);
  const [liveStatus, setLiveStatus] = useState<LiveRemoteStatus | null>(null);
  const [togglingServe, setTogglingServe] = useState(false);
  const [serveNotice, setServeNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/workspace/remote-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LiveRemoteStatus | null) => {
        if (cancelled || !data) return;
        setLiveStatus(data);
        const current = preferences.deviceName.trim();
        const liveHost = data.tailscale_url
          .replace(/^https?:\/\//i, "")
          .replace(/\/+$/, "");
        if (
          liveHost &&
          (!current || current === "ronsho-workstation.tail9a2f.ts.net")
        ) {
          onUpdatePreferences({ deviceName: liveHost });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const fallbackHost =
    liveStatus?.tailscale_url
      ?.replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "") || "ronaios.tailf358c7.ts.net:8452";
  const rawName = preferences.deviceName.trim();
  const sanitizedHost =
    (rawName && rawName !== "ronsho-workstation.tail9a2f.ts.net"
      ? rawName.replace(/^https?:\/\//i, "").replace(/\/+$/, "")
      : fallbackHost);
  const tailscaleUrl = `https://${sanitizedHost}`;

  const qrMatrix = useMemo(() => buildQrMatrix(tailscaleUrl), [tailscaleUrl]);
  const qrSize = qrMatrix.length;
  const qrQuietZone = 2;
  const qrViewBoxSize = qrSize + qrQuietZone * 2;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(tailscaleUrl);
    } catch {
      // Clipboard fallback in restricted iframe
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleToggleTailscaleServe = async (next: boolean) => {
    onUpdatePreferences({ tailscaleEnabled: next });
    setTogglingServe(true);
    setServeNotice(null);
    try {
      const resp = await fetch("/api/v1/workspace/remote-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next, device_name: sanitizedHost }),
      });
      if (resp.ok) {
        const payload = (await resp.json()) as LiveRemoteStatus & {
          cli_applied?: boolean;
          cli_detail?: string;
        };
        setLiveStatus(payload);
        setServeNotice(
          payload.serve_active
            ? `Tailscale Serve đang mở tại ${payload.tailscale_url}`
            : payload.cli_detail
            ? `Đã lưu cấu hình (${payload.cli_detail.slice(0, 90)})`
            : next
            ? "Đã bật chế độ phục vụ Tailnet."
            : "Đã tắt Tailscale Serve cho phiên này."
        );
      }
    } catch {
      setServeNotice("Đã lưu cấu hình cục bộ (server offline).");
    } finally {
      setTogglingServe(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tailscale Remote Control Toggle */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Globe className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Tailscale Remote Control
            </h3>
            {liveStatus?.online && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB] border border-[#164E3F]/30">
                LIVE · {liveStatus.tailscale_ips?.[0] ?? "TAILNET"}
              </span>
            )}
            {liveStatus?.serve_active && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold bg-[#FF790F]/15 text-[#FF790F] border border-[#FF790F]/30">
                SERVE ON
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
            Serve RON-SHO Workspace over your private Tailnet with SSE keep-alive framing for mobile devices.
          </p>
          {serveNotice && (
            <p className="text-[10.5px] font-mono text-[#164E3F] dark:text-[#87C9AB] pt-0.5">
              {serveNotice}
            </p>
          )}
        </div>
        <div className="relative inline-flex items-center gap-2 shrink-0">
          {togglingServe && (
            <span className="text-[10px] font-mono text-[#82877D]">Syncing…</span>
          )}
          <ToggleSwitch
            checked={preferences.tailscaleEnabled}
            onChange={(next) => void handleToggleTailscaleServe(next)}
            ariaLabel="Toggle Tailscale Remote Control"
          />
        </div>
      </div>

      {/* Device Name & Copyable URL + Real Scannable ISO/IEC 18004 SVG QR Code */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 grid grid-cols-1 md:grid-cols-[1fr_188px] gap-5 items-start">
        <div className="space-y-4 min-w-0">
          <div className="space-y-1.5">
            <label
              htmlFor="tailscale-device-name"
              className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]"
            >
              Tailscale Device Name
            </label>
            <input
              id="tailscale-device-name"
              type="text"
              value={sanitizedHost}
              onChange={(e) =>
                onUpdatePreferences({ deviceName: e.target.value })
              }
              placeholder="ronaios.tailf358c7.ts.net:8452"
              className="w-full h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block">
              Copyable Tailscale URL
            </span>
            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#164E3F] dark:text-[#87C9AB] flex items-center truncate">
                {tailscaleUrl}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="h-9 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#1A1C1A] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#5B6059] dark:text-[#82877D]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB] shrink-0" />
            <span>
              {liveStatus?.serve_active
                ? `Live WireGuard Tailnet · Proxy → ${liveStatus.serve_target} · ISO QR (${qrSize}×${qrSize})`
                : preferences.tailscaleEnabled
                  ? `Encrypted WireGuard tunnel · X-Accel-Buffering: no active · ISO QR (${qrSize}×${qrSize})`
                  : "Remote access paused · Localhost loopback only"}
            </span>
          </div>
        </div>

        {/* Real Scannable ISO/IEC 18004 SVG QR Code Card */}
        <div className="mx-auto md:mx-0 w-fit flex flex-col items-center gap-2 rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] p-3">
          <div
            className={`p-2 rounded-lg bg-white border border-[#30332E]/20 transition-opacity ${
              preferences.tailscaleEnabled ? "opacity-100" : "opacity-45"
            }`}
          >
            <svg
              role="img"
              aria-label={`Tailscale QR code for ${tailscaleUrl}`}
              viewBox={`0 0 ${qrViewBoxSize} ${qrViewBoxSize}`}
              width="140"
              height="140"
              shapeRendering="crispEdges"
              className="block"
            >
              <rect width={qrViewBoxSize} height={qrViewBoxSize} fill="#FFFFFF" />
              {qrMatrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + qrQuietZone}
                      y={r + qrQuietZone}
                      width={1}
                      height={1}
                      fill="#080A09"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#555A53] dark:text-[#A8ACA3]">
            <Smartphone className="w-3 h-3 text-[#FF790F]" />
            Scan on Mobile
          </span>
        </div>
      </div>
    </div>
  );
};

/* ── 3. Appearance ───────────────────────────────────────────────────────── */

interface AppearanceSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

const FONT_SIZE_OPTIONS: FontSizePx[] = [13, 14, 15, 16];

export const AppearanceSection: React.FC<AppearanceSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  const [codePreviewOpen, setCodePreviewOpen] = useState(true);

  const systemPrefersDark =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true;

  const resolvedDark =
    preferences.themeMode === "dark" ||
    (preferences.themeMode === "system" && systemPrefersDark);

  const activePresets = resolvedDark ? DARK_THEME_PRESETS : LIGHT_THEME_PRESETS;
  const activePresetId = resolvedDark
    ? preferences.darkPreset
    : preferences.lightPreset;
  const activeColors: ThemePaletteColors = resolvedDark
    ? preferences.customDarkColors
    : preferences.customLightColors;

  const handleThemeModeChange = (mode: ThemeMode) => {
    const nextDark =
      mode === "dark" || (mode === "system" && systemPrefersDark);
    onUpdatePreferences({
      themeMode: mode,
      theme: nextDark ? "obsidian" : "swiss-print",
    });
  };

  const handlePresetChange = (presetId: string) => {
    const found = activePresets.find((p) => p.id === presetId);
    if (!found) return;
    if (resolvedDark) {
      onUpdatePreferences({
        darkPreset: found.id,
        customDarkColors: { ...found.colors },
      });
    } else {
      onUpdatePreferences({
        lightPreset: found.id,
        customLightColors: { ...found.colors },
      });
    }
  };

  const handleColorChange = (
    key: keyof ThemePaletteColors,
    value: string
  ) => {
    const nextColors: ThemePaletteColors = { ...activeColors, [key]: value };
    if (resolvedDark) {
      onUpdatePreferences({ customDarkColors: nextColors });
    } else {
      onUpdatePreferences({ customLightColors: nextColors });
    }
  };

  const handleResetPalette = () => {
    const defaultPreset = activePresets[0];
    if (resolvedDark) {
      onUpdatePreferences({
        darkPreset: defaultPreset.id,
        customDarkColors: { ...defaultPreset.colors },
      });
    } else {
      onUpdatePreferences({
        lightPreset: defaultPreset.id,
        customLightColors: { ...defaultPreset.colors },
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Chat — Conversation Steps */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[#555A53] dark:text-[#A8ACA3]">
          Chat
        </div>
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] px-4 py-3 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Conversation steps
            </h3>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
              Choose how much step &amp; tool detail is expanded during a conversation.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#141715] p-0.5 shrink-0">
            {(["default", "verbose"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onUpdatePreferences({ conversationSteps: opt })}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors capitalize ${
                  preferences.conversationSteps === opt
                    ? "bg-white dark:bg-[#232623] text-[#111312] dark:text-[#F3EEDF] shadow-xs"
                    : "text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Appearance Core Controls */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[#555A53] dark:text-[#A8ACA3]">
          Appearance
        </div>

        {/* 2 Visual Quick Theme Cards (matching Control Center) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-1">
          <button
            type="button"
            data-testid="theme-card-obsidian"
            onClick={() => handleThemeModeChange("dark")}
            className={`text-left rounded-xl border p-3.5 transition-all ${
              resolvedDark
                ? "border-[#FF790F] bg-[#1C120A] text-[#F3EEDF] shadow-xs"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] text-[#111312] dark:text-[#A8ACA3] hover:border-[#82877D]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">1. Dark · Obsidian</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1C1E1C] border border-[#3E423C]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF790F]" />
              </span>
            </div>
            <p className="text-[11px] opacity-80 mt-1 leading-snug">
              Deep obsidian canvas for low-light focus with crisp orange &amp; emerald highlights.
            </p>
          </button>

          <button
            type="button"
            data-testid="theme-card-daylight"
            onClick={() => handleThemeModeChange("light")}
            className={`text-left rounded-xl border p-3.5 transition-all ${
              !resolvedDark
                ? "border-[#FF790F] bg-[#FFF8F1] text-[#111312] shadow-xs"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] text-[#111312] dark:text-[#A8ACA3] hover:border-[#82877D]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">2. Light · Work Command</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F4F2EC] border border-[#C9C5B9]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
              </span>
            </div>
            <p className="text-[11px] opacity-80 mt-1 leading-snug">
              Crisp daylight Work Command palette optimized for daytime reading &amp; long sessions.
            </p>
          </button>
        </div>

        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
          {/* Theme 3-mode */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
              Theme
            </span>
            <div
              className="inline-flex rounded-full border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#141715] p-0.5"
              role="radiogroup"
              aria-label="Theme mode"
            >
              {(
                [
                  { id: "system", label: "System", icon: Monitor },
                  { id: "light", label: "Light", icon: Sun },
                  { id: "dark", label: "Dark", icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={preferences.themeMode === id}
                  aria-label={label}
                  title={label}
                  onClick={() => handleThemeModeChange(id)}
                  className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                    preferences.themeMode === id
                      ? "bg-white dark:bg-[#232623] text-[#111312] dark:text-[#F3EEDF] shadow-xs"
                      : "text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Contrast */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
              Contrast
            </span>
            <div className="inline-flex rounded-full border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#141715] p-0.5">
              {(["default", "strong"] as ContrastLevel[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onUpdatePreferences({ contrast: level })}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize transition-colors ${
                    preferences.contrast === level
                      ? "bg-white dark:bg-[#232623] text-[#111312] dark:text-[#F3EEDF] shadow-xs"
                      : "text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Font */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
              Font
            </span>
            <select
              aria-label="Font family"
              value={preferences.fontFamily}
              onChange={(e) =>
                onUpdatePreferences({
                  fontFamily: e.target.value as FontFamilyChoice,
                })
              }
              className="h-8 px-3 rounded-full bg-[#F4F2EC] dark:bg-[#141715] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            >
              {FONT_FAMILY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Font size */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
              Font size
            </span>
            <select
              aria-label="Font size"
              value={preferences.fontSizePx}
              onChange={(e) =>
                onUpdatePreferences({
                  fontSizePx: Number(e.target.value) as FontSizePx,
                })
              }
              className="h-8 px-3 rounded-full bg-[#F4F2EC] dark:bg-[#141715] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            >
              {FONT_SIZE_OPTIONS.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}px
                </option>
              ))}
            </select>
          </div>

          {/* Compact Density */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Compact Density
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Tighten sidebar rows, session lists, and message spacing.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.compactDensity}
              onChange={(next) => onUpdatePreferences({ compactDensity: next })}
              ariaLabel="Toggle compact density"
            />
          </div>
        </div>
      </div>

      {/* Active Dark / Light Theme Presets & Color Pickers */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[#555A53] dark:text-[#A8ACA3]">
          {resolvedDark ? "Dark Theme" : "Light Theme"}
        </div>
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
          {/* Preset selector + Reset */}
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
              Preset
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetPalette}
                title="Reset theme colors to default"
                aria-label="Reset theme preset"
                className="p-1.5 rounded-full text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[#F4F2EC] dark:hover:bg-[#1A1C1A] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <select
                aria-label="Theme preset"
                value={activePresetId}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="h-8 px-3 rounded-full bg-[#F4F2EC] dark:bg-[#141715] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              >
                {activePresets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Background / Foreground / Accent Pickers */}
          {(
            [
              { key: "background", label: "Background" },
              { key: "foreground", label: "Foreground" },
              { key: "accent", label: "Accent" },
            ] as const
          ).map(({ key, label }) => (
            <div
              key={key}
              className="px-4 py-2.5 flex items-center justify-between gap-3"
            >
              <span className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                {label}
              </span>
              <div className="inline-flex items-center gap-2 h-8 px-2.5 rounded-full bg-[#F4F2EC] dark:bg-[#141715] border border-[#D4D1C7] dark:border-[#30332E]">
                <input
                  type="color"
                  aria-label={`${label} color picker`}
                  value={activeColors[key]}
                  onChange={(e) => handleColorChange(key, e.target.value)}
                  className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <input
                  type="text"
                  aria-label={`${label} hex value`}
                  value={activeColors[key].toUpperCase()}
                  onChange={(e) => {
                    const v = e.target.value.trim();
                    if (/^#[0-9a-fA-F]{0,6}$/.test(v)) {
                      handleColorChange(key, v);
                    }
                  }}
                  className="w-16 bg-transparent font-mono text-[11px] text-[#111312] dark:text-[#F3EEDF] focus:outline-none"
                />
              </div>
            </div>
          ))}

          {/* Live Code Preview */}
          <div className="px-4 py-3 space-y-2">
            <button
              type="button"
              onClick={() => setCodePreviewOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5B6059] dark:text-[#82877D] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
            >
              <span>Code Preview</span>
              {codePreviewOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
            {codePreviewOpen && (
              <pre
                style={{
                  backgroundColor: activeColors.background,
                  color: activeColors.foreground,
                }}
                className="rounded-lg border border-[#D4D1C7] dark:border-[#30332E] p-3 font-mono text-[11.5px] leading-relaxed overflow-x-auto"
              >
                <code>
                  <span className="opacity-55">{"// Greet a user by name\n"}</span>
                  <span style={{ color: activeColors.accent }}>const</span>{" "}
                  <span>greet</span> = (<span>name</span>:{" "}
                  <span style={{ color: activeColors.accent }}>string</span>) =&gt; {"{\n"}
                  {"  "}
                  <span style={{ color: activeColors.accent }}>return</span>{" "}
                  <span>{"`Hello, ${name}!`"}</span>
                  {";\n};"}
                </code>
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── 4. Shortcuts & Notifications ────────────────────────────────────────── */

const SHORTCUTS_LIST = [
  { keys: ["⌘", "K"], action: "Create a new workspace session" },
  { keys: ["Enter"], action: "Submit prompt to active harness run" },
  { keys: ["Shift", "Enter"], action: "Insert newline inside composer" },
  { keys: ["@"], action: "Open workspace file mention popover" },
  { keys: ["/"], action: "Invoke sovereign skill or /compact command" },
  { keys: ["Esc"], action: "Close Settings Center or active popover" },
];

interface ShortcutsNotificationsSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const ShortcutsNotificationsSection: React.FC<
  ShortcutsNotificationsSectionProps
> = ({ preferences, onUpdatePreferences }) => {
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/workspace/notifications/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.preferences) {
          onUpdatePreferences(d.preferences);
        }
      })
      .catch(() => {});
  }, []);

  const syncNotifPatch = (patch: Partial<WorkspacePreferences>) => {
    onUpdatePreferences(patch);
    void fetch("/api/v1/workspace/notifications/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  };

  const handleTestBrowserNotification = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifStatus("Trình duyệt hiện tại không hỗ trợ Web Notification API.");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
    }
    if (perm === "granted") {
      new Notification("RON-SHO Workspace · Live Alert", {
        body: "Thông báo trình duyệt đã kết nối thành công với Harness.",
      });
      setNotifStatus("Đã cấp quyền & phát thông báo thử thành công.");
    } else {
      setNotifStatus("Quyền thông báo đang bị chặn trong cài đặt trình duyệt.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Keyboard Shortcuts */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D4D1C7] dark:border-[#30332E] flex items-center gap-2">
          <Keyboard className="w-3.5 h-3.5 text-[#FF790F]" />
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Keyboard Shortcuts
          </h3>
        </div>
        <div className="divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
          {SHORTCUTS_LIST.map((item) => (
            <div
              key={item.action}
              className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-[#4A4E48] dark:text-[#A8ACA3]">
                {item.action}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-1.5 py-0.5 rounded bg-[#F4F2EC] dark:bg-[#1A1C1A] border border-[#D4D1C7] dark:border-[#30332E] font-mono text-[10.5px] text-[#111312] dark:text-[#F3EEDF]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Alert Toggles */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D4D1C7] dark:border-[#30332E] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Alert Notifications
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void handleTestBrowserNotification()}
            className="h-7 px-2.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#1A1C1A] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-[11px] font-medium text-[#111312] dark:text-[#F3EEDF] transition-colors"
          >
            Gửi thông báo thử
          </button>
        </div>
        {notifStatus && (
          <div className="px-4 py-2 text-[11px] font-mono text-[#164E3F] dark:text-[#87C9AB] bg-[#F4F2EC]/60 dark:bg-[#141715] border-b border-[#E5E2D9] dark:border-[#30332E]/60">
            {notifStatus}
          </div>
        )}
        <div className="divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Run completion notice
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Notify when long-running Plan or Audit SSE streams finish.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.notifyRunComplete}
              onChange={(next) => syncNotifPatch({ notifyRunComplete: next })}
              ariaLabel="Toggle run completion notifications"
            />
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Quota failover warning (&lt;20%)
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Surface an inline indicator whenever Auto Quota Saver fails over between free pools.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.notifyQuotaFailover}
              onChange={(next) => syncNotifPatch({ notifyQuotaFailover: next })}
              ariaLabel="Toggle quota failover notifications"
            />
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Background task updates
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Alert when scheduled 24/7 recipes complete in the Right Inspector.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.notifyBackgroundTask}
              onChange={(next) => syncNotifPatch({ notifyBackgroundTask: next })}
              ariaLabel="Toggle background task notifications"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
