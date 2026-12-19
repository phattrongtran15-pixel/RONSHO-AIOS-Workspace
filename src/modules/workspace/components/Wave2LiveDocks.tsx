import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileCode2,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
  X,
} from "lucide-react";

interface TerminalResult {
  command: string;
  ok: boolean;
  status: string;
  exit_code?: number;
  duration_ms?: number;
  stdout: string;
  stderr: string;
  reason?: string;
}

const QUICK_CMDS = ["git status --short", "python --version", "git branch --show-current"];

export const LiveTerminalRunner: React.FC = () => {
  const [cmd, setCmd] = useState("git status --short");
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<TerminalResult[]>([]);

  const runCommand = async (targetCmd?: string) => {
    const actual = (targetCmd ?? cmd).trim();
    if (!actual || running) return;
    setRunning(true);
    try {
      const resp = await fetch("/api/v1/workspace/tools/terminal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: actual }),
      });
      const data = await resp.json();
      setHistory((prev) => [{ command: actual, ...data }, ...prev.slice(0, 9)]);
    } catch (err) {
      setHistory((prev) => [
        {
          command: actual,
          ok: false,
          status: "NETWORK_ERROR",
          stdout: "",
          stderr: err instanceof Error ? err.message : "Request failed",
        },
        ...prev.slice(0, 9),
      ]);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-2.5 pb-3 border-b border-[#30332E]">
      <div className="flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#F3EEDF]">
          <Terminal className="w-3.5 h-3.5 text-[#FF790F]" />
          Live Terminal (B03 Firewall)
        </span>
        <span className="font-mono text-[10px] text-[#87C9AB]">Wave 2</span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runCommand();
        }}
        className="flex items-center gap-1.5"
      >
        <input
          type="text"
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          placeholder="Run safe command (e.g. git status)..."
          aria-label="Live terminal command"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-[11px] font-mono text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]"
        />
        <button
          type="submit"
          disabled={running || !cmd.trim()}
          aria-label="Run terminal command"
          className="h-8 px-2.5 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-40 text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
        >
          {running ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Play className="w-3 h-3 fill-current" />
          )}
          Run
        </button>
      </form>

      <div className="flex flex-wrap gap-1">
        {QUICK_CMDS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              setCmd(q);
              void runCommand(q);
            }}
            className="px-2 py-0.5 rounded border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-[10px] font-mono text-[#A8ACA3] hover:text-[#F3EEDF]"
          >
            {q}
          </button>
        ))}
      </div>

      {history.length > 0 && (
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {history.map((item, idx) => {
            const blocked = item.status === "BLOCKED_BY_B03_FIREWALL";
            return (
              <div
                key={`${item.command}-${idx}`}
                className={`rounded-lg border p-2 text-[10.5px] font-mono space-y-1 ${
                  blocked
                    ? "border-[#EF4444]/60 bg-[#231010]"
                    : "border-[#30332E] bg-[#080A09]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F3EEDF] truncate">$ {item.command}</span>
                  <span
                    className={`shrink-0 ${
                      blocked
                        ? "text-[#F87171]"
                        : item.ok
                        ? "text-[#87C9AB]"
                        : "text-[#F5B942]"
                    }`}
                  >
                    {blocked ? (
                      <span className="inline-flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" />
                        B03 BLOCKED
                      </span>
                    ) : (
                      `${item.status}${item.duration_ms ? ` · ${item.duration_ms}ms` : ""}`
                    )}
                  </span>
                </div>
                {item.stdout && (
                  <pre className="text-[#D6D3C7] whitespace-pre-wrap break-words max-h-28 overflow-y-auto">
                    {item.stdout}
                  </pre>
                )}
                {item.stderr && (
                  <pre className="text-[#F87171] whitespace-pre-wrap break-words">
                    {item.stderr}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const LiveFileSearchAndReader: React.FC<{
  onInsertMention: (path: string) => void;
}> = ({ onInsertMention }) => {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<string[]>([]);
  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const resp = await fetch("/api/v1/workspace/tools/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });
      const data = await resp.json();
      setMatches((data.matches || []).map((m: { path: string }) => m.path));
    } catch {
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  const readFile = async (relPath: string) => {
    setPreviewPath(relPath);
    setPreviewContent("Loading...");
    try {
      const resp = await fetch("/api/v1/workspace/tools/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: relPath }),
      });
      const data = await resp.json();
      setPreviewContent(data.ok ? data.content : `Error: ${data.error}`);
    } catch {
      setPreviewContent("Failed to read file.");
    }
  };

  return (
    <div className="space-y-2 pb-2.5 border-b border-[#30332E]">
      <form onSubmit={runSearch} className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3 h-3 text-[#82877D] absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search real repo files..."
            aria-label="Search real repo files"
            className="w-full h-7 pl-7 pr-2 rounded-md bg-[#080A09] border border-[#30332E] text-[11px] font-mono text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-7 px-2 rounded-md border border-[#30332E] bg-[#181B19] text-[10.5px] font-mono text-[#DFDCD0] hover:text-[#F3EEDF]"
        >
          {loading ? "..." : "Find"}
        </button>
      </form>

      {matches.length > 0 && (
        <div className="space-y-1 max-h-36 overflow-y-auto">
          {matches.map((p) => (
            <div
              key={p}
              className="px-2 py-1 rounded border border-[#30332E] bg-[#080A09] flex items-center justify-between gap-1 text-[10.5px] font-mono"
            >
              <button
                type="button"
                onClick={() => onInsertMention(p)}
                className="truncate text-[#DFDCD0] hover:text-[#FF790F] inline-flex items-center gap-1.5 min-w-0"
              >
                <FileCode2 className="w-3 h-3 text-[#87C9AB] shrink-0" />
                <span className="truncate">{p}</span>
              </button>
              <button
                type="button"
                onClick={() => void readFile(p)}
                title="Read live file"
                className="p-1 rounded text-[#82877D] hover:text-[#F3EEDF] shrink-0"
              >
                <Eye className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {previewPath && (
        <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-2 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono">
            <span className="text-[#87C9AB] truncate">{previewPath}</span>
            <button
              type="button"
              onClick={() => setPreviewPath(null)}
              className="text-[#82877D] hover:text-[#F3EEDF]"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <pre className="text-[10px] font-mono text-[#C5C8BF] whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
            {previewContent}
          </pre>
        </div>
      )}
    </div>
  );
};

interface ApprovalRecord {
  approval_id: string;
  session_id: string;
  message_id: string;
  decision: string;
  comment: string;
  created_at_utc: string;
}

export const LiveApprovalsHistory: React.FC<{ sessionId?: string }> = ({
  sessionId,
}) => {
  const [items, setItems] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";
      const resp = await fetch(`/api/v1/workspace/approvals${qs}`);
      if (resp.ok) {
        setItems(await resp.json());
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [sessionId]);

  return (
    <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#F3EEDF]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#87C9AB]" />
          Sovereign Approvals Ledger (AIOS.db)
        </span>
        <button
          type="button"
          onClick={() => void load()}
          aria-label="Refresh approvals"
          className="text-[#82877D] hover:text-[#F3EEDF]"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-[#82877D]">
          No persisted Accept / Reject decisions yet.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {items.slice(0, 8).map((a) => (
            <div
              key={a.approval_id}
              className="rounded border border-[#252824] bg-[#101211] px-2 py-1.5 text-[10.5px] font-mono space-y-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={
                    a.decision === "ACCEPTED"
                      ? "text-[#87C9AB] font-semibold"
                      : "text-[#F87171] font-semibold"
                  }
                >
                  {a.decision}
                </span>
                <span className="text-[#82877D] text-[10px]">
                  {a.approval_id}
                </span>
              </div>
              {a.comment && (
                <div className="text-[#C5C8BF] truncate">{a.comment}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


export const LiveGrepAndMcpPanel: React.FC = () => {
  const [pattern, setPattern] = useState("ws_agents_roster");
  const [subpath, setSubpath] = useState("products/ronsho_workspace");
  const [grepHits, setGrepHits] = useState<{ path: string; line: number; text: string }[]>([]);
  const [grepMs, setGrepMs] = useState<number | null>(null);
  const [mcpStatus, setMcpStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const runGrep = async () => {
    setBusy(true);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/v1/workspace/tools/grep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pattern, path: subpath, max_matches: 12 }),
      });
      const data = await res.json();
      setGrepHits(Array.isArray(data.matches) ? data.matches : []);
      setGrepMs(Math.round(performance.now() - t0));
    } finally {
      setBusy(false);
    }
  };

  const probeMcp = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/v1/workspace/mcp/tools");
      const data = await res.json();
      const blocks = data.core_blocks_count ?? data.blocks ?? 10;
      const ram = data.ram_free_gb ?? data.system_ram?.free_gb ?? "?";
      setMcpStatus(`${data.status || "OK"} · ${blocks} Blocks · RAM free ${ram} GB`);
    } catch {
      setMcpStatus("MCP_UNREACHABLE");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#F3EEDF]">Grep (&lt;1s) &amp; MCP Bridge (:8001)</span>
        <button
          type="button"
          onClick={() => void probeMcp()}
          disabled={busy}
          className="rounded border border-[#164E3F] bg-[#164E3F]/30 px-2 py-0.5 text-[10px] text-[#87C9AB] hover:bg-[#164E3F]/60"
        >
          Probe :8001
        </button>
      </div>
      {mcpStatus && (
        <div className="rounded bg-[#101211] px-2 py-1 font-mono text-[10.5px] text-[#87C9AB]">
          {mcpStatus}
        </div>
      )}
      <div className="flex gap-1.5">
        <input
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Grep pattern..."
          className="flex-1 min-w-0 rounded border border-[#30332E] bg-[#101211] px-2 py-1 font-mono text-[11px] text-[#F3EEDF]"
        />
        <input
          value={subpath}
          onChange={(e) => setSubpath(e.target.value)}
          placeholder="Subpath..."
          className="w-28 rounded border border-[#30332E] bg-[#101211] px-2 py-1 font-mono text-[11px] text-[#A8ACA3]"
        />
        <button
          type="button"
          onClick={() => void runGrep()}
          disabled={busy}
          className="rounded bg-[#FF790F] px-2.5 py-1 text-[11px] font-semibold text-[#080A09]"
        >
          Grep
        </button>
      </div>
      {grepMs !== null && (
        <div className="text-[10px] font-mono text-[#82877D]">
          {grepHits.length} matches in {grepMs}ms
        </div>
      )}
      {grepHits.length > 0 && (
        <div className="max-h-32 overflow-y-auto space-y-1">
          {grepHits.slice(0, 8).map((h, i) => (
            <div key={i} className="truncate font-mono text-[10.5px] text-[#D6D9D2]">
              <span className="text-[#87C9AB]">{h.path}:{h.line}</span> {h.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
