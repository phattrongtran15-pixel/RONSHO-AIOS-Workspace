import type {
  BootstrapResponse,
  CancelRunResponse,
  CreateSessionPayload,
  HarnessClient,
  HarnessEvent,
  ListSessionsParams,
  PatchSessionPayload,
  RunRequest,
  WorkspaceMessage,
  WorkspaceSession,
} from "../contracts/harness";
import { resolveHarnessBaseUrl } from "../contracts/harness";
import { createSseParser } from "../utils/sseParser";

export class HttpHarnessClient implements HarnessClient {
  readonly mode = "live" as const;
  readonly baseUrl: string;

  constructor(rawBaseUrl?: string) {
    this.baseUrl = resolveHarnessBaseUrl(rawBaseUrl);
  }

  async getBootstrap(): Promise<BootstrapResponse> {
    return this.requestJson<BootstrapResponse>("/bootstrap", {
      method: "GET",
    });
  }

  async listSessions(params: ListSessionsParams = {}): Promise<WorkspaceSession[]> {
    const search = new URLSearchParams();
    if (params.q && params.q.trim()) {
      search.set("q", params.q.trim());
    }
    if (params.saved) {
      search.set("saved", "true");
    }
    if (params.workspace_id) {
      search.set("workspace_id", params.workspace_id);
    }

    const suffix = search.toString() ? `?${search.toString()}` : "";
    return this.requestJson<WorkspaceSession[]>(`/sessions${suffix}`, {
      method: "GET",
    });
  }

  async createSession(payload: CreateSessionPayload): Promise<WorkspaceSession> {
    return this.requestJson<WorkspaceSession>("/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async patchSession(
    sessionId: string,
    payload: PatchSessionPayload
  ): Promise<WorkspaceSession> {
    return this.requestJson<WorkspaceSession>(
      `/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  }

  async duplicateSession(sessionId: string): Promise<WorkspaceSession> {
    return this.requestJson<WorkspaceSession>(
      `/sessions/${encodeURIComponent(sessionId)}/duplicate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  async forkSession(
    sessionId: string,
    messageId: string
  ): Promise<WorkspaceSession> {
    return this.requestJson<WorkspaceSession>(
      `/sessions/${encodeURIComponent(sessionId)}/fork`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message_id: messageId }),
      }
    );
  }

  async listMessages(sessionId: string): Promise<WorkspaceMessage[]> {
    return this.requestJson<WorkspaceMessage[]>(
      `/sessions/${encodeURIComponent(sessionId)}/messages`,
      {
        method: "GET",
      }
    );
  }

  async startRun(
    sessionId: string,
    request: RunRequest,
    onEvent: (event: HarnessEvent) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/sessions/${encodeURIComponent(sessionId)}/runs`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify(request),
        signal,
      }
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => response.statusText);
      throw new Error(`Harness run failed (${response.status}): ${detail || response.statusText}`);
    }

    if (!response.body) {
      throw new Error("Harness SSE response did not include a readable body stream.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    const parser = createSseParser();

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }
        const chunk = decoder.decode(value, { stream: true });
        const events = parser.push(chunk);
        for (const event of events) {
          onEvent(event);
        }
      }

      const trailing = decoder.decode();
      if (trailing) {
        for (const event of parser.push(trailing)) {
          onEvent(event);
        }
      }
      for (const event of parser.flush()) {
        onEvent(event);
      }
    } finally {
      reader.releaseLock();
    }
  }

  async cancelRun(runIdOrClientRunId: string): Promise<CancelRunResponse> {
    return this.requestJson<CancelRunResponse>(
      `/runs/${encodeURIComponent(runIdOrClientRunId)}/cancel`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const method = (init.method || "GET").toUpperCase();
    const isRetryableMethod = method === "GET" || method === "HEAD";
    const retryDelaysMs = isRetryableMethod ? [0, 450, 1000, 1800] : [0];
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < retryDelaysMs.length; attempt += 1) {
      if (retryDelaysMs[attempt] > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
      }
      try {
        const response = await fetch(`${this.baseUrl}${path}`, init);
        if (response.ok) {
          return (await response.json()) as T;
        }
        const rawDetail = await response.text().catch(() => "");
        const detail = (rawDetail || response.statusText || "").trim();
        const isTransientGateway =
          response.status === 502 || response.status === 503 || response.status === 504;
        const fallbackReason = isTransientGateway
          ? "Backend đang khởi động lại hoặc quá tải tạm thời (Bad Gateway)"
          : `HTTP ${response.status}`;
        lastError = new Error(
          `Harness API error (${response.status}): ${detail || fallbackReason}`
        );
        if (isRetryableMethod && isTransientGateway && attempt < retryDelaysMs.length - 1) {
          continue;
        }
        throw lastError;
      } catch (err) {
        if (err instanceof Error && err.message.startsWith("Harness API error (")) {
          if (attempt === retryDelaysMs.length - 1 || !isRetryableMethod) {
            throw err;
          }
          lastError = err;
          continue;
        }
        lastError =
          err instanceof Error
            ? err
            : new Error("Unable to reach Workspace Harness backend.");
        if (isRetryableMethod && attempt < retryDelaysMs.length - 1) {
          continue;
        }
        throw lastError;
      }
    }
    throw lastError ?? new Error("Harness API request failed.");
  }
}
