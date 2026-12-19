import React, { useEffect, useState } from "react";
import {
  Brain,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wifi,
  XCircle,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  SovereignMode,
  ThinkingBudget,
} from "../../contracts/harness";
import type {
  CustomGatewayProvider,
  MemoryPreferenceItem,
  WorkspacePreferences,
} from "./types";
import { ToggleSwitch } from "./GeneralSections";

const CORE_PROVIDER_META: Record<
  string,
  { envVar: string; maskedKey: string; badge: string }
> = {
  "Gemini Free Pool": {
    envVar: "GEMINI_POOL_KEY",
    maskedKey: "••••4a9c",
    badge: "Daemon Managed",
  },
  "OpenRouter Free": {
    envVar: "OPENROUTER_FREE_KEY",
    maskedKey: "••••8f1e",
    badge: "Daemon Managed",
  },
  "Groq / Cerebras": {
    envVar: "GROQ_CEREBRAS_KEY",
    maskedKey: "••••c20b",
    badge: "Daemon Managed",
  },
};

/* ── 5. AI Providers ─────────────────────────────────────────────────────── */

interface AiProvidersSectionProps {
  quotaStatus: ProviderQuota[];
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const AiProvidersSection: React.FC<AiProvidersSectionProps> = ({
  quotaStatus,
  preferences,
  onUpdatePreferences,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEndpoint, setNewEndpoint] = useState("http://127.0.0.1:8791/v1/custom");
  const [newEnvVar, setNewEnvVar] = useState("RONSHO_PROVIDER_KEY");

  const coreThree = quotaStatus.filter((q) => q.provider !== "Local Offline");

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const created: CustomGatewayProvider = {
      id: `gw-${Date.now().toString(36)}`,
      name: trimmedName,
      endpointUrl: newEndpoint.trim() || "http://127.0.0.1:8791/v1/proxy",
      envVarName:
        newEnvVar.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_") ||
        "RONSHO_CUSTOM_KEY",
      resetWindow: "Custom Pool",
      remainingPct: 100,
    };
    onUpdatePreferences({
      customProviders: [...preferences.customProviders, created],
    });
    setNewName("");
    setShowAddForm(false);
  };

  const handleRemoveCustomProvider = (id: string) => {
    onUpdatePreferences({
      customProviders: preferences.customProviders.filter((p) => p.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-[#5B6059] dark:text-[#82877D]">
          Keys remain sealed in the backend harness daemon; frontend displays masked env references only.
        </p>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          title="Custom Gateway UI đang ở chế độ Mock — chưa định tuyến qua ws_live_providers.py"
          className="relative h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add AI Provider
          <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 -rotate-6 inline-flex items-center px-1 py-[1px] rounded-[3px] bg-[#DC2626] text-white text-[7px] font-mono font-bold tracking-wider uppercase leading-none border border-[#FCA5A5]/70 shadow-sm">
            MOCK
          </span>
        </button>
      </div>

      {/* Inline Add Custom Gateway Form (Env Var reference only — zero raw secret input) */}
      {showAddForm && (
        <form
          onSubmit={handleAddProvider}
          className="rounded-xl border border-[#FF790F]/50 bg-[#FFF8F1] dark:bg-[#16120E] p-4 space-y-3"
        >
          <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Register Daemon-Managed Gateway
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Provider name (e.g. Together Pool)"
              aria-label="New provider name"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <input
              type="text"
              value={newEndpoint}
              onChange={(e) => setNewEndpoint(e.target.value)}
              placeholder="Gateway endpoint URL"
              aria-label="Gateway endpoint URL"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <input
              type="text"
              value={newEnvVar}
              onChange={(e) => setNewEnvVar(e.target.value)}
              placeholder="Daemon ENV var name"
              aria-label="Daemon environment variable name"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-7 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#4A4E48] dark:text-[#A8ACA3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-7 px-3 rounded-lg bg-[#164E3F] text-[#F3EEDF] text-xs font-semibold hover:bg-[#1B5E4C]"
            >
              Register Pool
            </button>
          </div>
        </form>
      )}

      {/* 4-Provider Cards (3 Sovereign Pools + Custom Gateway(s)) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coreThree.map((q) => {
          const meta = CORE_PROVIDER_META[q.provider] ?? {
            envVar: "HARNESS_POOL_KEY",
            maskedKey: "••••0000",
            badge: "Daemon Managed",
          };
          const isLow = q.remaining_pct <= 20;
          return (
            <div
              key={q.provider}
              className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                    {q.provider}
                  </h3>
                  <div className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] mt-0.5">
                    Reset: {q.reset_window}
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isLow
                      ? "text-[#D97706] dark:text-[#F5B942]"
                      : "text-[#164E3F] dark:text-[#87C9AB]"
                  }`}
                >
                  {q.remaining_pct}%
                </span>
              </div>

              {/* Live Quota Bar */}
              <div className="h-1.5 w-full rounded-full bg-[#E5E2D9] dark:bg-[#1A1C1A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isLow ? "bg-[#F5B942]" : "bg-[#164E3F] dark:bg-[#87C9AB]"
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(0, q.remaining_pct))}%`,
                  }}
                />
              </div>

              {/* Masked Env / Key Status */}
              <div className="pt-1 border-t border-[#ECE9E0] dark:border-[#30332E]/60 flex items-center justify-between gap-2 text-[10.5px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-[#555A53] dark:text-[#A8ACA3] truncate">
                  <KeyRound className="w-3 h-3 text-[#FF790F] shrink-0" />
                  <span className="truncate">
                    {meta.envVar} · {meta.maskedKey}
                  </span>
                </span>
                <span className="text-[#164E3F] dark:text-[#87C9AB] shrink-0">
                  {q.status}
                </span>
              </div>
            </div>
          );
        })}

        {preferences.customProviders.map((gw, idx) => (
          <div
            key={gw.id}
            className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] truncate">
                  {gw.name}
                </h3>
                <div className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] mt-0.5 truncate">
                  {gw.resetWindow} · {gw.endpointUrl}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-xs font-semibold tabular-nums text-[#164E3F] dark:text-[#87C9AB]">
                  {gw.remainingPct}%
                </span>
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomProvider(gw.id)}
                    aria-label={`Remove ${gw.name}`}
                    className="p-1 rounded text-[#6E736B] hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#E5E2D9] dark:bg-[#1A1C1A] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#164E3F] dark:bg-[#87C9AB]"
                style={{ width: `${gw.remainingPct}%` }}
              />
            </div>

            <div className="pt-1 border-t border-[#ECE9E0] dark:border-[#30332E]/60 flex items-center justify-between gap-2 text-[10.5px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#555A53] dark:text-[#A8ACA3] truncate">
                <KeyRound className="w-3 h-3 text-[#FF790F] shrink-0" />
                <span className="truncate">{gw.envVarName} · ••••proxy</span>
              </span>
              <span className="text-[#164E3F] dark:text-[#87C9AB] shrink-0">
                READY
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 6. Local Model Server ───────────────────────────────────────────────── */

const LOCAL_FALLBACK_MODELS = [
  { id: "local/deepseek-r1-8b", label: "local/deepseek-r1-8b (Recommended · 64K)" },
  { id: "ollama/qwen2.5-coder:14b", label: "ollama/qwen2.5-coder:14b (Code · 32K)" },
  { id: "lmstudio/llama-3.1-8b-instruct", label: "lmstudio/llama-3.1-8b-instruct (Fast · 128K)" },
  { id: "local/gemma-3-12b-it", label: "local/gemma-3-12b-it (Balanced · 128K)" },
];

interface LocalServerSectionProps {
  harnessMode: HarnessMode;
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const LocalServerSection: React.FC<LocalServerSectionProps> = ({
  harnessMode,
  preferences,
  onUpdatePreferences,
}) => {
  const [probeState, setProbeState] = useState<
    | { status: "idle" }
    | { status: "testing" }
    | { status: "ok"; detail: string }
    | { status: "error"; detail: string }
  >({ status: "idle" });

  const handleTestConnection = async () => {
    const target = preferences.localServerUrl.trim();
    if (!target) {
      setProbeState({ status: "error", detail: "Enter a local server URL first." });
      return;
    }

    setProbeState({ status: "testing" });

    if (harnessMode === "mock") {
      await new Promise((r) => setTimeout(r, 320));
      setProbeState({
        status: "ok",
        detail: `Mock loopback reachable · 18ms · 3 local models detected (${preferences.localFallbackModel})`,
      });
      return;
    }

    const started = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const clean = target.replace(/\/+$/, "");
      const res = await fetch(`${clean}/api/tags`, { signal: controller.signal });
      const elapsed = Math.round(performance.now() - started);
      if (!res.ok) {
        setProbeState({
          status: "error",
          detail: `Server responded HTTP ${res.status} (${elapsed}ms)`,
        });
      } else {
        setProbeState({
          status: "ok",
          detail: `Connected to ${clean} · ${elapsed}ms · Ready for offline fallback`,
        });
      }
    } catch {
      setProbeState({
        status: "error",
        detail: `No local daemon reachable at ${target}. Ensure Ollama or LM Studio is running.`,
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-[#FF790F]" />
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Ollama / LM Studio Endpoint
          </h3>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Local model server base URL"
            value={preferences.localServerUrl}
            onChange={(e) => {
              onUpdatePreferences({ localServerUrl: e.target.value });
              setProbeState({ status: "idle" });
            }}
            placeholder="http://127.0.0.1:11434"
            className="flex-1 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
          />
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={probeState.status === "testing"}
            className="h-9 px-3.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#1A1C1A] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
          >
            {probeState.status === "testing" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF790F]" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            )}
            Test Connection
          </button>
        </div>

        {probeState.status === "ok" && (
          <div className="rounded-lg border border-[#164E3F]/40 bg-[#164E3F]/10 dark:bg-[#164E3F]/25 px-3 py-2 text-[11.5px] font-mono text-[#164E3F] dark:text-[#87C9AB] flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{probeState.detail}</span>
          </div>
        )}

        {probeState.status === "error" && (
          <div className="rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#220E0E] px-3 py-2 text-[11.5px] font-mono text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-2">
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{probeState.detail}</span>
          </div>
        )}
      </div>

      {/* Fallback Model Selector */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
        <label
          htmlFor="local-fallback-model"
          className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block"
        >
          Local Fallback Model
        </label>
        <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
          Engaged automatically when all cloud free-tier quota pools hit exhaustion or Tailnet is offline.
        </p>
        <select
          id="local-fallback-model"
          value={preferences.localFallbackModel}
          onChange={(e) =>
            onUpdatePreferences({ localFallbackModel: e.target.value })
          }
          className="w-full h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
        >
          {LOCAL_FALLBACK_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

/* ── 7. Agent Behavior ───────────────────────────────────────────────────── */

const BUDGET_OPTIONS: { value: ThinkingBudget; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Med" },
  { value: "high", label: "High" },
];

interface AgentBehaviorSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const AgentBehaviorSection: React.FC<AgentBehaviorSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  return (
    <div className="space-y-4">
      {/* Default Mode & Thinking Budget */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block">
            Default Mode
          </span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]">
            {(["ask", "plan"] as SovereignMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdatePreferences({ defaultMode: m })}
                className={`h-8 rounded-md text-xs font-medium capitalize transition-colors ${
                  preferences.defaultMode === m
                    ? "bg-[#FF790F] text-[#080A09] font-semibold"
                    : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block">
            Default Thinking Budget
          </span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]">
            {BUDGET_OPTIONS.map((b) => (
              <button
                key={b.value}
                type="button"
                onClick={() =>
                  onUpdatePreferences({ defaultThinkingBudget: b.value })
                }
                className={`h-8 rounded-md text-xs font-medium transition-colors ${
                  preferences.defaultThinkingBudget === b.value
                    ? "bg-[#164E3F] text-[#F3EEDF] dark:text-[#87C9AB] font-semibold"
                    : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-compaction /compact Threshold */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF790F]" />
              Auto-compaction (<code className="font-mono">/compact</code>) Threshold
            </h3>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D] mt-0.5">
              Automatically summarize older turns into Work ID memory when context reaches this ceiling.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-[#FF790F]">
            {preferences.compactThresholdPct}%
          </span>
        </div>

        <input
          type="range"
          min={60}
          max={95}
          step={5}
          aria-label="Auto-compaction threshold percentage"
          value={preferences.compactThresholdPct}
          onChange={(e) =>
            onUpdatePreferences({
              compactThresholdPct: Number(e.target.value),
            })
          }
          className="w-full accent-[#FF790F] cursor-pointer"
        />
        <div className="flex justify-between text-[10.5px] font-mono tabular-nums text-[#6E736B] dark:text-[#82877D]">
          <span>60% (Aggressive)</span>
          <span>80% (Balanced)</span>
          <span>95% (Max Context)</span>
        </div>
      </div>

      {/* Approval Gate Guardrails */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Approval Gate Guardrails
            </h3>
          </div>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
            Require explicit Accept / RUN A1 confirmation before writing patches, running shell recipes, or modifying git branches.
          </p>
        </div>
        <ToggleSwitch
          checked={preferences.approvalGateEnabled}
          onChange={(next) =>
            onUpdatePreferences({ approvalGateEnabled: next })
          }
          ariaLabel="Toggle Approval Gate guardrails"
        />
      </div>
    </div>
  );
};

/* ── 8. Personal Memory ──────────────────────────────────────────────────── */

interface PersonalMemorySectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
  onProfileSaved?: (profile: { username: string; role_label: string }) => void;
}

interface LayerState {
  content: string;
  local_path: string;
  sync_status: string;
}

interface LinkedSourceItem {
  source_id: string;
  kind: string;
  label: string;
  ref: string;
  status: string;
  preview: string;
}

export const PersonalMemorySection: React.FC<PersonalMemorySectionProps> = ({
  onProfileSaved,
}) => {
  const [activeLayer, setActiveLayer] = useState<"soul" | "user" | "context">("user");
  const [syncBadge, setSyncBadge] = useState("Syncing AIOS.db...");
  const [username, setUsername] = useState("Ron");
  const [roleLabel, setRoleLabel] = useState("Workspace Owner");
  const [autoLearn, setAutoLearn] = useState(true);
  const [layers, setLayers] = useState<Record<"soul" | "user" | "context", LayerState>>({
    soul: { content: "", local_path: "", sync_status: "DB_ONLY" },
    user: { content: "", local_path: "", sync_status: "DB_ONLY" },
    context: { content: "", local_path: "", sync_status: "DB_ONLY" },
  });
  const [linkedSources, setLinkedSources] = useState<LinkedSourceItem[]>([]);
  const [srcKind, setSrcKind] = useState<"local" | "gdrive">("local");
  const [srcLabel, setSrcLabel] = useState("");
  const [srcRef, setSrcRef] = useState("");
  const [saveNotice, setSaveNotice] = useState("");

  const loadAll = async () => {
    try {
      const res = await fetch("/api/v1/workspace/memory/layers");
      if (!res.ok) { setSyncBadge(`Lỗi đồng bộ HTTP ${res.status}`); return; }
      const data = await res.json();
      if (data?.profile) {
        setUsername(String(data.profile.username || "User"));
        setRoleLabel(String(data.profile.role_label || "Workspace Owner"));
        setAutoLearn(Boolean(data.profile.auto_learn));
      }
      setLayers({
        soul: data.soul || { content: "", local_path: "", sync_status: "DB_ONLY" },
        user: data.user || { content: "", local_path: "", sync_status: "DB_ONLY" },
        context: data.context || { content: "", local_path: "", sync_status: "DB_ONLY" },
      });
      setLinkedSources(Array.isArray(data.linked_sources) ? data.linked_sources : []);
      setSyncBadge("AIOS.db LIVE Synced");
    } catch {
      setSyncBadge("Offline Preview");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flashNotice = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(""), 2400);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextUsername = username.trim() || "User";
    const nextRole = roleLabel.trim() || "Workspace Owner";
    try {
      const res = await fetch("/api/v1/workspace/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: nextUsername, role_label: nextRole, auto_learn: autoLearn }),
      });
      if (res.ok) {
        onProfileSaved?.({ username: nextUsername, role_label: nextRole });
        flashNotice("Saved user profile & Auto-Learn");
      } else {
        flashNotice(`Save failed (HTTP ${res.status})`);
      }
    } catch {
      flashNotice("Network error saving profile");
    }
  };

  const handleSaveLayer = async () => {
    const cur = layers[activeLayer];
    try {
      const res = await fetch("/api/v1/workspace/memory/layers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ layer: activeLayer, content: cur.content, local_path: cur.local_path }),
      });
      if (res.ok) {
        const updated = await res.json();
        setLayers((prev) => ({ ...prev, [activeLayer]: updated }));
        flashNotice(`Saved ${activeLayer.toUpperCase()} (${updated.sync_status})`);
      } else {
        flashNotice(`Layer save failed (HTTP ${res.status})`);
      }
    } catch {
      flashNotice("Network error saving layer");
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srcRef.trim()) {
      flashNotice("Please enter a local path or Drive URL");
      return;
    }
    try {
      const res = await fetch("/api/v1/workspace/memory/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: srcKind, label: srcLabel.trim() || srcRef.trim().slice(0, 36), ref: srcRef.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setSrcLabel("");
        setSrcRef("");
        await loadAll();
        flashNotice(`Mounted (${created.status || "OK"})`);
      } else {
        const errData = await res.json().catch(() => ({}));
        flashNotice(`Mount failed: ${errData.error || `HTTP ${res.status}`}`);
      }
    } catch {
      flashNotice("Network error mounting source");
    }
  };

  const handleDeleteSource = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/workspace/memory/sources/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        setLinkedSources((prev) => prev.filter((s) => s.source_id !== id));
        flashNotice("Removed linked source");
      } else {
        flashNotice(`Remove failed (HTTP ${res.status})`);
      }
    } catch {
      flashNotice("Network error removing source");
    }
  };

  const curLayer = layers[activeLayer];
  const layerMeta: Record<"soul" | "user" | "context", { title: string; hint: string; fileHint: string }> = {
    soul: {
      title: "1. Soul (SOUL.md)",
      hint: "Định nghĩa tính cách, giọng điệu và nguyên tắc cốt lõi của nền tảng AI.",
      fileHint: "e.g. <WORKSPACE_ROOT>\\governance\\SOUL.md",
    },
    user: {
      title: "2. User Profile (USER.md)",
      hint: "Hồ sơ & gu làm việc của bạn. Tự động học thêm sau mỗi phiên chat khi bật Auto-Learn.",
      fileHint: "e.g. <WORKSPACE_ROOT>\\governance\\users.md",
    },
    context: {
      title: "3. Context & Linked Sources",
      hint: "Ngữ cảnh làm việc hiện hành + gắn file Local (đồng bộ 2 chiều) hoặc link Google Drive / Docs.",
      fileHint: "Optional local context .md file path",
    },
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            <Brain className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
            User Identity &amp; Auto-Learn
          </span>
          <span className="text-[10.5px] font-mono text-[#164E3F] dark:text-[#87C9AB]">
            {saveNotice || syncBadge}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username (e.g. Ron)"
            aria-label="Username"
            className="h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF]"
          />
          <input
            type="text"
            value={roleLabel}
            onChange={(e) => setRoleLabel(e.target.value)}
            placeholder="Role (e.g. Workspace Owner)"
            aria-label="Role label"
            className="h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF]"
          />
          <div className="flex items-center justify-between gap-2 px-3 h-9 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]">
            <label className="text-xs text-[#111312] dark:text-[#F3EEDF] flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoLearn}
                onChange={(e) => setAutoLearn(e.target.checked)}
                className="accent-[#FF790F]"
              />
              Auto-Learn
            </label>
            <button
              type="submit"
              className="px-2.5 py-1 rounded bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-[11px] font-semibold"
            >
              Save
            </button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {(["soul", "user", "context"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveLayer(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              activeLayer === tab
                ? "bg-[#164E3F] text-[#F3EEDF] border-[#164E3F]"
                : "bg-white dark:bg-[#0C0E0D] text-[#4E534C] dark:text-[#A8ACA3] border-[#D4D1C7] dark:border-[#30332E]"
            }`}
          >
            {layerMeta[tab].title}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#555B54] dark:text-[#A8ACA3]">{layerMeta[activeLayer].hint}</p>
          <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]">
            {curLayer.sync_status}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={curLayer.local_path}
            onChange={(e) =>
              setLayers((prev) => ({
                ...prev,
                [activeLayer]: { ...prev[activeLayer], local_path: e.target.value },
              }))
            }
            placeholder={`2-Way Local File Path (${layerMeta[activeLayer].fileHint})`}
            className="flex-1 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF]"
          />
          <button
            type="button"
            onClick={handleSaveLayer}
            className="h-9 px-3.5 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold shrink-0"
          >
            Save &amp; Sync
          </button>
        </div>

        <textarea
          rows={5}
          value={curLayer.content}
          onChange={(e) =>
            setLayers((prev) => ({
              ...prev,
              [activeLayer]: { ...prev[activeLayer], content: e.target.value },
            }))
          }
          placeholder="Nhập nội dung instruction / hồ sơ tại đây..."
          className="w-full p-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
        />
      </div>

      {activeLayer === "context" && (
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
          <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Linked Local Files &amp; Google Drive / Docs Links
          </div>
          <form onSubmit={handleAddSource} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <select
              value={srcKind}
              onChange={(e) => setSrcKind(e.target.value as "local" | "gdrive")}
              className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF]"
            >
              <option value="local">Local File (2-Way)</option>
              <option value="gdrive">Google Drive / Docs</option>
            </select>
            <input
              type="text"
              value={srcLabel}
              onChange={(e) => setSrcLabel(e.target.value)}
              placeholder="Label (e.g. Project SOP)"
              className="sm:col-span-3 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF]"
            />
            <input
              type="text"
              value={srcRef}
              onChange={(e) => setSrcRef(e.target.value)}
              placeholder={srcKind === "local" ? "C:\\path\\to\\file.md" : "https://docs.google.com/document/d/..."}
              className="sm:col-span-4 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF]"
            />
            <button
              type="submit"
              className="sm:col-span-2 h-9 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Mount
            </button>
          </form>

          <div className="divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
            {linkedSources.length === 0 ? (
              <div className="py-3 text-xs text-[#6E736B] dark:text-[#82877D]">
                Chưa gắn nguồn ngoài nào. Bạn có thể trỏ file .md trên máy hoặc dán link Google Drive/Docs ở trên (hoặc dán trực tiếp link Drive ngay trong khung chat).
              </div>
            ) : (
              linkedSources.map((src) => (
                <div key={src.source_id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#164E3F]/20 text-[#164E3F] dark:text-[#87C9AB]">
                        {src.kind.toUpperCase()} · {src.status}
                      </span>
                      <span className="truncate">{src.label}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] truncate">
                      {src.ref}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSource(src.source_id)}
                    className="p-1.5 rounded-md text-[#6E736B] hover:text-[#DC2626]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
