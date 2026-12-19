import type {
  BootstrapResponse,
  CancelRunResponse,
  CreateSessionPayload,
  HarnessClient,
  HarnessEvent,
  ListSessionsParams,
  ModelDescriptor,
  PatchSessionPayload,
  ProviderGroup,
  ProviderQuota,
  RunRequest,
  SourceChip,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "../contracts/harness";
import { resolveHarnessBaseUrl } from "../contracts/harness";

const SEED_WORKSPACES: WorkspaceDescriptor[] = [
  {
    workspace_id: "ws-ronsho-aios",
    name: "RONSHO-AIOS",
    repo_path: "~/src/ronsho-aios",
    default_branch: "wave-1a-mvp",
    branches: ["wave-1a-mvp", "main", "feat/sse-cancel", "ops/tailscale-proxy"],
    files: [
      "src/contracts/harness.ts",
      "src/clients/httpHarnessClient.ts",
      "src/clients/mockHarnessClient.ts",
      "daemon/router/quota_pool.go",
      "daemon/sse/stream_hub.go",
      "docs/wave-1a-spec.md",
    ],
  },
  {
    workspace_id: "ws-control-hub-v3",
    name: "Control Hub V3",
    repo_path: "~/src/control-hub-v3",
    default_branch: "main",
    branches: ["main", "feat/work-ledger", "fix/failover-backoff"],
    files: [
      "mesh/ledger/work_id.rs",
      "mesh/failover/circuit_breaker.rs",
      "config/providers.toml",
      "tests/cancel_race_test.rs",
    ],
  },
  {
    workspace_id: "ws-personal-ops",
    name: "Personal Ops",
    repo_path: "~/src/personal-ops",
    default_branch: "prod-gateway",
    branches: ["prod-gateway", "staging", "feat/mobile-viewport"],
    files: [
      "caddy/Caddyfile",
      "tailscale/acl-policy.hujson",
      "scripts/verify-sse-buffering.sh",
    ],
  },
];

const SEED_MODELS: ModelDescriptor[] = [
  {
    model_id: "auto",
    label: "Auto (Quota Saver)",
    provider: "Auto",
    context_window: "Dynamic",
    supports_thinking: true,
    is_auto: true,
    tagline: "Routes to highest remaining pool with automatic failover",
  },
  {
    model_id: "gemini-4-argon",
    label: "Gemini 2.5 Pro",
    provider: "Gemini Free Pool",
    context_window: "1M ctx",
    supports_thinking: true,
  },
  {
    model_id: "gemini-3.8-flash",
    label: "Gemini 2.5 Flash",
    provider: "Gemini Free Pool",
    context_window: "1M ctx",
    supports_thinking: true,
  },
  {
    model_id: "deepseek/deepseek-r1:free",
    label: "DeepSeek R1 Free",
    provider: "OpenRouter Free",
    context_window: "128K ctx",
    supports_thinking: true,
  },
  {
    model_id: "qwen/qwen3-coder:free",
    label: "Qwen3 Coder Free",
    provider: "OpenRouter Free",
    context_window: "256K ctx",
    supports_thinking: true,
  },
  {
    model_id: "llama-3.3-70b-versatile",
    label: "Llama 3.3 70B",
    provider: "Groq / Cerebras",
    context_window: "128K ctx",
    supports_thinking: false,
  },
  {
    model_id: "qwen-3-32b-cerebras",
    label: "Qwen 3 32B (Cerebras)",
    provider: "Groq / Cerebras",
    context_window: "128K ctx",
    supports_thinking: true,
  },
  {
    model_id: "ollama/qwen2.5-coder:14b",
    label: "Qwen 2.5 Coder 14B",
    provider: "Local Offline",
    context_window: "64K ctx",
    supports_thinking: false,
  },
  {
    model_id: "ollama/deepseek-r1:14b",
    label: "DeepSeek R1 14B Local",
    provider: "Local Offline",
    context_window: "64K ctx",
    supports_thinking: true,
  },
];

const SEED_QUOTA: ProviderQuota[] = [
  {
    provider: "Gemini Free Pool",
    remaining_pct: 84,
    reset_window: "Resets 00:00 UTC",
    status: "HEALTHY",
  },
  {
    provider: "OpenRouter Free",
    remaining_pct: 62,
    reset_window: "Resets in 4h 12m",
    status: "HEALTHY",
  },
  {
    provider: "Groq / Cerebras",
    remaining_pct: 91,
    reset_window: "Rolling 60m",
    status: "HEALTHY",
  },
  {
    provider: "Local Offline",
    remaining_pct: 100,
    reset_window: "Unmetered",
    status: "HEALTHY",
  },
];

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function createSeedSessions(): WorkspaceSession[] {
  return [
    {
      session_id: "sess-w1a-sse-contract",
      work_id: "WRK-2026-0418",
      title: "SSE Keep-Alive & Pre-Start Cancel Contract",
      workspace_id: "ws-ronsho-aios",
      branch: "wave-1a-mvp",
      mode: "plan",
      model_id: "auto",
      saved: true,
      status: "DONE",
      room_id: "room-alpha-01",
      created_at_utc: minutesAgoIso(18),
      updated_at_utc: minutesAgoIso(2),
    },
    {
      session_id: "sess-w1a-aios-router",
      work_id: "WRK-2026-0417",
      title: "Harness Quota Circuit Breaker Spec",
      workspace_id: "ws-ronsho-aios",
      branch: "feat/sse-cancel",
      mode: "ask",
      model_id: "gemini-3.8-flash",
      saved: false,
      status: "DONE",
      room_id: null,
      created_at_utc: minutesAgoIso(320),
      updated_at_utc: minutesAgoIso(240),
    },
    {
      session_id: "sess-w1a-failover",
      work_id: "WRK-2026-0419",
      title: "Quota Saver Failover Ladder Audit",
      workspace_id: "ws-control-hub-v3",
      branch: "main",
      mode: "ask",
      model_id: "gemini-4-argon",
      saved: false,
      status: "DONE",
      room_id: null,
      created_at_utc: minutesAgoIso(290),
      updated_at_utc: minutesAgoIso(245),
    },
    {
      session_id: "sess-w1a-tailscale",
      work_id: "WRK-2026-0420",
      title: "Caddy X-Accel-Buffering & Mobile Tailscale",
      workspace_id: "ws-personal-ops",
      branch: "prod-gateway",
      mode: "ask",
      model_id: "deepseek/deepseek-r1:free",
      saved: true,
      status: "IN_PROCESS",
      room_id: "room-edge-02",
      created_at_utc: minutesAgoIso(60 * 50),
      updated_at_utc: minutesAgoIso(60 * 48),
    },
  ];
}

function createSeedMessages(): Record<string, WorkspaceMessage[]> {
  return {
    "sess-w1a-sse-contract": [
      {
        message_id: "msg-001",
        session_id: "sess-w1a-sse-contract",
        run_id: null,
        role: "user",
        content:
          "Verify the cancellation race between `client_run_id` and `run_started` on `POST /sessions/:id/runs`.",
        reasoning_trace: null,
        sources: [],
        provider: null,
        model_id: null,
        latency_ms: null,
        tokens_out: null,
        status: "DONE",
        created_at_utc: "2026-12-08T14:12:12Z",
      },
      {
        message_id: "msg-002",
        session_id: "sess-w1a-sse-contract",
        run_id: "run-9821a",
        role: "assistant",
        content: `### Pre-Handshake Cancel Guarantee

To eliminate the window between user submission and server \`run_started\`, the frontend must generate \`client_run_id = crypto.randomUUID()\` synchronously before dispatching \`POST /sessions/:id/runs\`.

1. **Immediate UI Transition**: Switch the Send control to the red **Stop** button before awaiting headers.
2. **Dual-Action Cancel**: Clicking Stop executes both:
   - \`POST /api/v1/workspace/runs/\${activeRunId || clientRunId}/cancel\`
   - \`abortController.abort()\` on the active SSE \`fetch\` stream.
3. **Proxy Resilience**: Because the daemon emits \`: keep-alive\` every 15s with \`X-Accel-Buffering: no\`, the SSE parser silently discards any line prefixed with \`:\`.

\`\`\`ts
const targetRunId = activeRunId ?? clientRunId;
abortController.abort();
await harnessClient.cancelRun(targetRunId);
\`\`\`

This guarantees idempotent teardown even when Tailscale round-trip latency delays \`run_started\`.`,
        reasoning_trace:
          "Inspecting the Wave 1A SSE contract:\n- Client generates UUIDv4 before fetch()\n- Stop button binds to activeRunId || clientRunId\n- Backend cancel handler indexes both run_id and client_run_id in the active hub map\n- Verified `: keep-alive` frames do not corrupt buffered `data:` assembly.",
        sources: [
          {
            id: "src-1",
            title: "harness.ts",
            kind: "file",
            path: "src/contracts/harness.ts",
          },
          {
            id: "src-2",
            title: "stream_hub.go",
            kind: "file",
            path: "daemon/sse/stream_hub.go",
          },
        ],
        provider: "Gemini Free Pool",
        model_id: "gemini-4-argon",
        latency_ms: 1420,
        tokens_out: 196,
        status: "DONE",
        created_at_utc: "2026-12-08T14:12:15Z",
      },
    ],
    "sess-w1a-failover": [
      {
        message_id: "msg-003",
        session_id: "sess-w1a-failover",
        run_id: null,
        role: "user",
        content: "Summarize the provider fallback order when Gemini Free Pool drops below 15%.",
        reasoning_trace: null,
        sources: [],
        provider: null,
        model_id: null,
        latency_ms: null,
        tokens_out: null,
        status: "DONE",
        created_at_utc: "2026-12-08T14:40:10Z",
      },
      {
        message_id: "msg-004",
        session_id: "sess-w1a-failover",
        run_id: "run-9824b",
        role: "assistant",
        content: `When **Auto (Quota Saver)** detects a provider quota drop below \`15%\` or receives an upstream \`429\`, the harness steps deterministically across the four pools:

| Priority | Provider Pool | Target Role | Failover Condition |
| --- | --- | --- | --- |
| 1 | Gemini Free Pool | Long-context reasoning | \`remaining_pct < 15%\` or HTTP 429 |
| 2 | OpenRouter Free | Deep reasoning & code | Rate window exhausted |
| 3 | Groq / Cerebras | Low-latency fast turns | Token/min ceiling reached |
| 4 | Local Offline | Sovereign fallback | All remote pools unavailable |

Whenever a transition fires, the backend emits a \`quota_update\` SSE frame containing \`failover_from\` so the stream footer surfaces the exact handoff without interrupting token output.`,
        reasoning_trace:
          "Checking providers.toml fallback policy:\n1. Gemini Free Pool -> OpenRouter Free -> Groq/Cerebras -> Local Offline\n2. Confirming quota_update event payload includes provider, remaining_pct, and optional failover_from.",
        sources: [
          {
            id: "src-3",
            title: "providers.toml",
            kind: "file",
            path: "config/providers.toml",
          },
        ],
        provider: "OpenRouter Free",
        model_id: "deepseek/deepseek-r1:free",
        latency_ms: 1840,
        tokens_out: 162,
        status: "DONE",
        created_at_utc: "2026-12-08T14:40:14Z",
      },
    ],
    "sess-w1a-tailscale": [
      {
        message_id: "msg-005",
        session_id: "sess-w1a-tailscale",
        run_id: null,
        role: "user",
        content: "Check Caddy reverse proxy headers needed for unbuffered SSE over Tailscale HTTPS.",
        reasoning_trace: null,
        sources: [],
        provider: null,
        model_id: null,
        latency_ms: null,
        tokens_out: null,
        status: "DONE",
        created_at_utc: "2026-12-08T15:05:18Z",
      },
      {
        message_id: "msg-006",
        session_id: "sess-w1a-tailscale",
        run_id: "run-9829c",
        role: "assistant",
        content: `For smooth token-by-token delivery over Tailscale HTTPS, configure Caddy with explicit zero-interval flushing:

\`\`\`caddyfile
handle /api/v1/workspace/* {
  reverse_proxy 127.0.0.1:8791 {
    flush_interval -1
  }
}
\`\`\`

Keep the harness emitting \`X-Accel-Buffering: no\` and \`Cache-Control: no-cache\` alongside the 15-second \`: keep-alive\` comment pulse so mobile cellular handoffs do not drop idle streams.`,
        reasoning_trace:
          "Reviewing Caddyfile and nginx-compatible SSE headers. flush_interval -1 disables response buffering in Caddy v2; X-Accel-Buffering: no guards upstream proxies.",
        sources: [
          {
            id: "src-4",
            title: "Caddyfile",
            kind: "file",
            path: "caddy/Caddyfile",
          },
        ],
        provider: "OpenRouter Free",
        model_id: "deepseek/deepseek-r1:free",
        latency_ms: 1190,
        tokens_out: 114,
        status: "DONE",
        created_at_utc: "2026-12-08T15:05:21Z",
      },
    ],
  };
}

export interface MockHarnessOptions {
  baseUrl?: string;
  handshakeDelayMs?: number;
  chunkDelayMs?: number;
}

interface ActiveRunControl {
  cancelled: boolean;
  serverRunId: string;
  clientRunId: string;
}

export class MockHarnessClient implements HarnessClient {
  readonly mode = "mock" as const;
  readonly baseUrl: string;

  private workspaces: WorkspaceDescriptor[] = structuredClone(SEED_WORKSPACES);
  private models: ModelDescriptor[] = structuredClone(SEED_MODELS);
  private quotaStatus: ProviderQuota[] = structuredClone(SEED_QUOTA);
  private activeEpoch = "EPOCH-2026.12-W1A";
  private sessions: WorkspaceSession[] = createSeedSessions();
  private messagesBySession: Record<string, WorkspaceMessage[]> = createSeedMessages();
  private activeRuns = new Map<string, ActiveRunControl>();
  private cancelledIds = new Set<string>();
  private workCounter = 421;
  private handshakeDelayMs: number;
  private chunkDelayMs: number;

  constructor(options: MockHarnessOptions = {}) {
    this.baseUrl = resolveHarnessBaseUrl(options.baseUrl);
    this.handshakeDelayMs = options.handshakeDelayMs ?? 260;
    this.chunkDelayMs = options.chunkDelayMs ?? 85;
  }

  async getBootstrap(): Promise<BootstrapResponse> {
    return {
      workspaces: structuredClone(this.workspaces),
      models: structuredClone(this.models),
      quota_status: structuredClone(this.quotaStatus),
      active_epoch: this.activeEpoch,
    };
  }

  async listSessions(params: ListSessionsParams = {}): Promise<WorkspaceSession[]> {
    const query = (params.q ?? "").trim().toLowerCase();
    const filtered = this.sessions.filter((session) => {
      if (params.saved && !session.saved) {
        return false;
      }
      if (params.workspace_id && session.workspace_id !== params.workspace_id) {
        return false;
      }
      if (query) {
        const hay = `${session.title} ${session.work_id} ${session.branch} ${session.model_id}`.toLowerCase();
        if (!hay.includes(query)) {
          return false;
        }
      }
      return true;
    });

    return structuredClone(
      filtered.sort((a, b) => b.updated_at_utc.localeCompare(a.updated_at_utc))
    );
  }

  async createSession(payload: CreateSessionPayload): Promise<WorkspaceSession> {
    const now = new Date().toISOString();
    const workNumber = String(this.workCounter++).padStart(4, "0");
    const session: WorkspaceSession = {
      session_id: `sess-${crypto.randomUUID().slice(0, 8)}`,
      work_id: `WRK-2026-${workNumber}`,
      title: payload.title?.trim() || "Untitled Workspace Run",
      workspace_id: payload.workspace_id,
      branch: payload.branch,
      mode: payload.mode,
      model_id: payload.model_id,
      saved: false,
      status: "IN_PROCESS",
      room_id: null,
      created_at_utc: now,
      updated_at_utc: now,
    };
    this.sessions.unshift(session);
    this.messagesBySession[session.session_id] = [];
    return structuredClone(session);
  }

  async patchSession(
    sessionId: string,
    payload: PatchSessionPayload
  ): Promise<WorkspaceSession> {
    const idx = this.sessions.findIndex((s) => s.session_id === sessionId);
    if (idx === -1) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const current = this.sessions[idx];
    const updated: WorkspaceSession = {
      ...current,
      ...(payload.title !== undefined ? { title: payload.title.trim() || current.title } : {}),
      ...(payload.saved !== undefined ? { saved: payload.saved } : {}),
      ...(payload.mode !== undefined ? { mode: payload.mode } : {}),
      ...(payload.branch !== undefined ? { branch: payload.branch } : {}),
      ...(payload.model_id !== undefined ? { model_id: payload.model_id } : {}),
      updated_at_utc: new Date().toISOString(),
    };

    this.sessions[idx] = updated;
    return structuredClone(updated);
  }

  async listMessages(sessionId: string): Promise<WorkspaceMessage[]> {
    return structuredClone(this.messagesBySession[sessionId] ?? []);
  }

  async cancelRun(runIdOrClientRunId: string): Promise<CancelRunResponse> {
    this.cancelledIds.add(runIdOrClientRunId);
    const control = this.activeRuns.get(runIdOrClientRunId);
    if (control) {
      control.cancelled = true;
      return {
        run_id: control.serverRunId,
        status: "CANCELLED",
      };
    }

    return {
      run_id: runIdOrClientRunId,
      status: "CANCELLED",
    };
  }

  async startRun(
    sessionId: string,
    request: RunRequest,
    onEvent: (event: HarnessEvent) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const session = this.sessions.find((s) => s.session_id === sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const startedAt = Date.now();
    const serverRunId = `run-${crypto.randomUUID().slice(0, 8)}`;
    const control: ActiveRunControl = {
      cancelled: this.cancelledIds.has(request.client_run_id),
      serverRunId,
      clientRunId: request.client_run_id,
    };

    this.activeRuns.set(request.client_run_id, control);
    this.activeRuns.set(serverRunId, control);

    const onAbort = () => {
      control.cancelled = true;
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    const nowIso = new Date().toISOString();
    const userMsg: WorkspaceMessage = {
      message_id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      session_id: sessionId,
      run_id: null,
      role: "user",
      content: request.prompt,
      reasoning_trace: null,
      sources: [],
      provider: null,
      model_id: null,
      latency_ms: null,
      tokens_out: null,
      status: "DONE",
      created_at_utc: nowIso,
    };

    if (!this.messagesBySession[sessionId]) {
      this.messagesBySession[sessionId] = [];
    }
    this.messagesBySession[sessionId].push(userMsg);

    // Auto-title blank sessions from the first user prompt
    if (
      session.title === "Untitled Workspace Run" ||
      session.title === "New Session"
    ) {
      const compactTitle = request.prompt
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 52);
      session.title = compactTitle || session.title;
    }
    session.status = "IN_PROCESS";
    session.mode = request.mode;
    session.branch = request.branch;
    session.model_id = request.model_id;
    session.updated_at_utc = nowIso;

    const resolved = this.resolveModelAndProvider(request);
    const assistantMsg: WorkspaceMessage = {
      message_id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      session_id: sessionId,
      run_id: serverRunId,
      role: "assistant",
      content: "",
      reasoning_trace: request.thinking_budget === "off" ? null : "",
      sources: [],
      provider: resolved.provider,
      model_id: resolved.modelId,
      latency_ms: null,
      tokens_out: 0,
      status: "RUNNING",
      created_at_utc: new Date().toISOString(),
    };
    this.messagesBySession[sessionId].push(assistantMsg);

    const isCancelled = () => control.cancelled || Boolean(signal?.aborted);

    try {
      // Simulate pre-handshake latency so immediate Cancel before run_started is verifiable
      await this.sleep(this.handshakeDelayMs, signal);

      if (isCancelled()) {
        this.finalizeCancelled(session, assistantMsg, startedAt, onEvent, serverRunId);
        return;
      }

      onEvent({
        type: "run_started",
        run_id: serverRunId,
        client_run_id: request.client_run_id,
        work_id: session.work_id,
        provider: resolved.provider,
        model_id: resolved.modelId,
      });

      // Optional failover simulation on Auto or prompts mentioning failover/quota
      if (resolved.failoverFrom) {
        const nextQuota = this.decrementQuota(resolved.provider, 4);
        onEvent({
          type: "quota_update",
          provider: resolved.provider,
          remaining_pct: nextQuota,
          failover_from: resolved.failoverFrom,
        });
      }

      // Stream reasoning trace if thinking_budget !== "off"
      if (request.thinking_budget !== "off") {
        const reasoningChunks = this.buildReasoningChunks(request, session, resolved.provider);
        for (const delta of reasoningChunks) {
          await this.sleep(this.chunkDelayMs, signal);
          if (isCancelled()) {
            this.finalizeCancelled(session, assistantMsg, startedAt, onEvent, serverRunId);
            return;
          }
          assistantMsg.reasoning_trace = (assistantMsg.reasoning_trace ?? "") + delta;
          onEvent({
            type: "reasoning_delta",
            run_id: serverRunId,
            delta,
          });
        }
      }

      // Emit grounded source chips if focus_mode or prompt references workspace files
      const sources = this.buildSources(request);
      if (sources.length > 0) {
        assistantMsg.sources = sources;
        onEvent({
          type: "source_chips",
          run_id: serverRunId,
          sources,
        });
      }

      // Stream response Markdown chunks
      const responseChunks = this.buildResponseChunks(request, session, resolved);
      let tokensOut = 0;
      for (const delta of responseChunks) {
        await this.sleep(this.chunkDelayMs, signal);
        if (isCancelled()) {
          this.finalizeCancelled(session, assistantMsg, startedAt, onEvent, serverRunId);
          return;
        }
        assistantMsg.content += delta;
        tokensOut += Math.max(2, Math.round(delta.length / 4));
        onEvent({
          type: "message_delta",
          run_id: serverRunId,
          delta,
        });
      }

      const updatedQuota = this.decrementQuota(resolved.provider, 2);
      onEvent({
        type: "quota_update",
        provider: resolved.provider,
        remaining_pct: updatedQuota,
      });

      const latencyMs = Math.max(120, Date.now() - startedAt);
      assistantMsg.latency_ms = latencyMs;
      assistantMsg.tokens_out = tokensOut;
      assistantMsg.status = "DONE";
      session.status = "DONE";
      session.updated_at_utc = new Date().toISOString();

      onEvent({
        type: "run_completed",
        run_id: serverRunId,
        status: "DONE",
        latency_ms: latencyMs,
        tokens_out: tokensOut,
      });
    } finally {
      signal?.removeEventListener("abort", onAbort);
      this.activeRuns.delete(request.client_run_id);
      this.activeRuns.delete(serverRunId);
      this.cancelledIds.delete(request.client_run_id);
      this.cancelledIds.delete(serverRunId);
    }
  }

  private finalizeCancelled(
    session: WorkspaceSession,
    assistantMsg: WorkspaceMessage,
    startedAt: number,
    onEvent: (event: HarnessEvent) => void,
    serverRunId: string
  ) {
    const latencyMs = Math.max(20, Date.now() - startedAt);
    const tokensOut = Math.round(assistantMsg.content.length / 4);
    assistantMsg.status = "CANCELLED";
    assistantMsg.latency_ms = latencyMs;
    assistantMsg.tokens_out = tokensOut;
    session.status = "CANCELLED";
    session.updated_at_utc = new Date().toISOString();

    onEvent({
      type: "run_completed",
      run_id: serverRunId,
      status: "CANCELLED",
      latency_ms: latencyMs,
      tokens_out: tokensOut,
    });
  }

  private resolveModelAndProvider(request: RunRequest): {
    provider: Exclude<ProviderGroup, "Auto">;
    modelId: string;
    failoverFrom?: string;
  } {
    const lowerPrompt = request.prompt.toLowerCase();
    const forceFailover =
      lowerPrompt.includes("failover") ||
      lowerPrompt.includes("quota") ||
      (request.model_id === "auto" && this.sessions.length % 2 === 1);

    if (request.model_id === "auto") {
      if (forceFailover) {
        return {
          provider: "OpenRouter Free",
          modelId: "deepseek/deepseek-r1:free",
          failoverFrom: "Gemini Free Pool",
        };
      }
      return {
        provider: "Gemini Free Pool",
        modelId: "gemini-4-argon",
      };
    }

    const found = this.models.find((m) => m.model_id === request.model_id);
    if (found && found.provider !== "Auto") {
      return {
        provider: found.provider,
        modelId: found.model_id,
        ...(lowerPrompt.includes("failover")
          ? { failoverFrom: "Gemini Free Pool" }
          : {}),
      };
    }

    return {
      provider: "Gemini Free Pool",
      modelId: request.model_id,
    };
  }

  private decrementQuota(
    provider: Exclude<ProviderGroup, "Auto">,
    amount: number
  ): number {
    const entry = this.quotaStatus.find((q) => q.provider === provider);
    if (!entry) return 100;
    if (provider === "Local Offline") return 100;
    entry.remaining_pct = Math.max(5, entry.remaining_pct - amount);
    entry.status =
      entry.remaining_pct <= 15
        ? "DEGRADED"
        : entry.remaining_pct <= 5
        ? "EXHAUSTED"
        : "HEALTHY";
    return entry.remaining_pct;
  }

  private buildReasoningChunks(
    request: RunRequest,
    session: WorkspaceSession,
    provider: string
  ): string[] {
    const workspace = this.workspaces.find((w) => w.workspace_id === request.workspace_id);
    const wsName = workspace?.name ?? request.workspace_id;
    return [
      `Context locked: ${wsName} (${request.branch}) · work_id=${session.work_id}\n`,
      `Mode: ${request.mode.toUpperCase()} · Thinking budget: ${request.thinking_budget} · Focus: ${request.focus_mode ?? "internal"}\n`,
      `Routing via ${provider}. Validating headless contract boundaries and zero direct LLM SDK coupling.\n`,
      `Structuring actionable ${request.mode === "plan" ? "step-by-step execution plan" : "concise technical response"} with concrete verification hooks.`,
    ];
  }

  private buildSources(request: RunRequest): SourceChip[] {
    const workspace = this.workspaces.find((w) => w.workspace_id === request.workspace_id);
    if (!workspace) return [];

    // Check explicit @mentions in prompt
    const mentions = Array.from(request.prompt.matchAll(/@([\w./-]+)/g)).map(
      (m) => m[1]
    );
    if (mentions.length > 0) {
      return mentions.slice(0, 3).map((path, index) => ({
        id: `src-mention-${index}`,
        title: path.split("/").pop() || path,
        kind: "file" as const,
        path,
      }));
    }

    if (request.focus_mode === "web" || request.focus_mode === "hybrid") {
      return [
        {
          id: "src-ws-1",
          title: workspace.files[0]?.split("/").pop() ?? "harness.ts",
          kind: "file",
          path: workspace.files[0] ?? "src/contracts/harness.ts",
        },
        {
          id: "src-mem-2",
          title: "Wave 1A Contract Ledger",
          kind: "memory",
          path: `epoch/${this.activeEpoch}`,
        },
      ];
    }

    return [];
  }

  private buildResponseChunks(
    request: RunRequest,
    session: WorkspaceSession,
    resolved: { provider: string; modelId: string; failoverFrom?: string }
  ): string[] {
    const workspace = this.workspaces.find((w) => w.workspace_id === request.workspace_id);
    const wsName = workspace?.name ?? request.workspace_id;

    if (request.mode === "plan") {
      return [
        `### Execution Plan · \`${session.work_id}\`\n\n`,
        `Scoped to **${wsName}** on branch \`${request.branch}\` (${request.focus_mode ?? "internal"} focus).\n\n`,
        `1. **Contract Verification**: Confirm request payload for "${request.prompt.slice(0, 72)}" adheres to \`/api/v1/workspace\` headless routes.\n`,
        `2. **Execution Guardrails**: Keep cancellation keyed on \`client_run_id\` before \`run_started\`, and ensure \`: keep-alive\` SSE heartbeats pass cleanly through Tailscale.\n`,
        `3. **Verification Gate**: Run deterministic unit tests against the SSE parser and confirm live quota telemetry updates in **Work & Memory**.\n\n`,
        `\`\`\`bash\n# Verify SSE framing without proxy buffering\ncurl -N -H "Accept: text/event-stream" \\\n  "${this.baseUrl}/sessions/${session.session_id}/runs"\n\`\`\`\n`,
      ];
    }

    return [
      `Completed analysis for **${wsName}** (\`${request.branch}\`) under \`${session.work_id}\`.\n\n`,
      `Your prompt — *"${request.prompt.slice(0, 96)}"* — was processed through the headless harness using **${resolved.modelId}** (${resolved.provider}).\n\n`,
      `- **Contract Isolation**: Frontend communicates exclusively with \`HarnessClient\`; zero direct provider SDK calls.\n`,
      `- **Stream Integrity**: Incremental SSE decoder processes \`reasoning_delta\`, \`message_delta\`, \`quota_update\`, and \`run_completed\` frames while discarding \`: keep-alive\` comments.\n`,
      `- **Next Action**: Inspect live \`work_id\` metadata in the **Work & Memory** quick-dock drawer, or switch to **Plan** mode to break down implementation steps.\n`,
    ];
  }

  private sleep(ms: number, signal?: AbortSignal): Promise<void> {
    if (ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve();
        return;
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        resolve();
      };
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }
}
