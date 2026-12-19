import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Loader2, Play, Power, RefreshCw, Search, Server, Terminal, Zap } from "lucide-react";

interface McpServerInfo {
  server_id: string;
  transport: string;
  url: string;
  enabled: boolean;
}

interface LazyCapabilityRow {
  name: string;
  source: string;
  server_id: string;
  status: string;
  description: string;
}

interface LazyListResponse {
  ok: boolean;
  total_matched: number;
  returned: number;
  aios_active_count: number;
  mcp_entries_count: number;
  has_bridge_token?: boolean;
  mcp_servers_detail?: McpServerInfo[];
  capabilities: LazyCapabilityRow[];
}

interface LazyCapabilitiesTabProps {
  baseUrl: string;
  promptTokensEst?: number;
  promptTokensBudget?: number;
  alwaysOnCount?: number;
  promptCeiling?: number;
  mcpBridgeOnline?: boolean;
  onUsePromptInChat?: (prompt: string) => void;
  onRefreshParent?: () => void;
}

export const LazyCapabilitiesTab: React.FC<LazyCapabilitiesTabProps> = ({
  baseUrl,
  promptTokensEst = 0,
  promptTokensBudget = 2500,
  alwaysOnCount = 8,
  promptCeiling = 10,
  mcpBridgeOnline = false,
  onUsePromptInChat,
  onRefreshParent,
}) => {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | "aios" | "mcp">("all");
  const [data, setData] = useState<LazyListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [invokingName, setInvokingName] = useState<string | null>(null);
  const [invokeResults, setInvokeResults] = useState<Record<string, string>>({});
  const [showTokenBox, setShowTokenBox] = useState(false);
  const [tokenInput, setTokenInput] = useState("");
  const [tokenStatus, setTokenStatus] = useState<string | null>(null);

  const loadLazy = useCallback(async () => {
    setLoading(true);
    try {
      const url = `${baseUrl}/capabilities/lazy?q=${encodeURIComponent(query)}&source=${source}&limit=60`;
      const res = await fetch(url);
      if (res.ok) {
        setData((await res.json()) as LazyListResponse);
      }
    } finally {
      setLoading(false);
    }
  }, [baseUrl, query, source]);

  useEffect(() => {
    void loadLazy();
  }, [loadLazy]);

  const handleToggleServer = async (srv: McpServerInfo) => {
    setTogglingId(srv.server_id);
    try {
      await fetch(`${baseUrl}/capabilities/mcp-servers/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ server_id: srv.server_id, enabled: !srv.enabled }),
      });
      await loadLazy();
      onRefreshParent?.();
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveToken = async (clear = false) => {
    setTokenStatus(null);
    const res = await fetch(`${baseUrl}/capabilities/mcp-servers/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: clear ? "" : tokenInput }),
    });
    if (res.ok) {
      setTokenInput("");
      setTokenStatus(clear ? "Đã xóa Bridge Token." : "Đã lưu Bridge Token bảo mật (write-only).");
      await loadLazy();
      onRefreshParent?.();
    }
  };

  const handleInspectOrInvoke = async (row: LazyCapabilityRow) => {
    setInvokingName(row.name);
    try {
      const res = await fetch(`${baseUrl}/capabilities/invoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: row.name,
          fetch_schema_only: row.source === "mcp_server",
        }),
      });
      const json = await res.json();
      setInvokeResults((prev) => ({
        ...prev,
        [row.name]: JSON.stringify(json, null, 2).slice(0, 1400),
      }));
    } finally {
      setInvokingName(null);
    }
  };

  const pct = Math.min(100, Math.round((promptTokensEst / Math.max(1, promptTokensBudget)) * 100));

  return (
    <div className="space-y-4">
      {/* Token Budget & Bridge Telemetry Bar */}
      <div className="rounded-xl bg-[#101210] border border-[#222522] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Zap className="w-4 h-4 text-[#FF790F]" />
            <span>Nạp Lười Tầng 2 · Ngân sách Prompt & MCP Bridge</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="px-2 py-0.5 rounded bg-[#1A1D1A] text-[#E8E8E8]">
              {alwaysOnCount}/{promptCeiling} Tools thường trực
            </span>
            <span className="px-2 py-0.5 rounded bg-[#164E3F]/50 text-[#87C9AB]">
              {promptTokensEst} / {promptTokensBudget} tok ({pct}%)
            </span>
          </div>
        </div>
        <div className="w-full h-1.5 rounded-full bg-[#1C1F1C] overflow-hidden">
          <div className="h-full bg-[#87C9AB] transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* MCP Servers Panel + Bridge Auth */}
      <div className="rounded-xl bg-[#101210] border border-[#222522] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Server className="w-4 h-4 text-[#60A5FA]" />
            <span>MCP Servers ({data?.mcp_servers_detail?.length ?? 0})</span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                mcpBridgeOnline ? "bg-[#164E3F]/60 text-[#87C9AB]" : "bg-[#3A1E1E] text-[#FCA5A5]"
              }`}
            >
              :8001 {mcpBridgeOnline ? "ONLINE" : "OFFLINE"}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#1A1D1A] text-[#A9AEA5]">
              Auth: {data?.has_bridge_token ? "TOKEN SET" : "NO TOKEN"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowTokenBox((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#181B18] border border-[#2B2F2B] hover:border-[#FF790F]/60 text-[11px] text-[#E8E8E8]"
          >
            <KeyRound className="w-3 h-3 text-[#FF790F]" />
            <span>Cấu hình Bridge Token</span>
          </button>
        </div>

        {showTokenBox && (
          <div className="rounded-lg bg-[#0B0D0C] border border-[#252825] p-2.5 flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Dán Bearer Token cho RON-SHO MCP Bridge (:8001)..."
              className="flex-1 min-w-[220px] h-8 px-2.5 rounded bg-[#121512] border border-[#2A2D2A] text-xs text-[#F3EEDF]"
            />
            <button
              type="button"
              onClick={() => void handleSaveToken(false)}
              className="px-3 h-8 rounded bg-[#FF790F] text-[#080A09] text-xs font-semibold"
            >
              Lưu Token
            </button>
            <button
              type="button"
              onClick={() => void handleSaveToken(true)}
              className="px-2.5 h-8 rounded bg-[#1C1F1C] text-[#FCA5A5] text-xs"
            >
              Xóa
            </button>
            {tokenStatus && <span className="w-full text-[11px] text-[#87C9AB]">{tokenStatus}</span>}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(data?.mcp_servers_detail ?? []).map((srv) => (
            <div
              key={srv.server_id}
              className="rounded-lg bg-[#0C0E0D] border border-[#222522] px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono font-semibold truncate">{srv.server_id}</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] uppercase font-mono bg-[#1A1D1A] text-[#9A9F96]">
                    {srv.transport}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#7E847B] truncate">
                  {srv.url || "local stdio"}
                </div>
              </div>
              <button
                type="button"
                disabled={togglingId === srv.server_id}
                onClick={() => void handleToggleServer(srv)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                  srv.enabled
                    ? "bg-[#164E3F]/50 text-[#87C9AB] border-[#2A6F5B]"
                    : "bg-[#1A1C1A] text-[#7E847B] border-[#2C2F2C]"
                }`}
              >
                <Power className="w-3 h-3" />
                <span>{srv.enabled ? "BẬT" : "TẮT"}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Bar + Lazy Capabilities List */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-[#101210] p-1 border border-[#222522] gap-1 text-xs">
          {(
            [
              { id: "all", label: `Tất cả (${data?.total_matched ?? 0})` },
              { id: "aios", label: `AIOS.db ACTIVE (${data?.aios_active_count ?? 27})` },
              { id: "mcp", label: `MCP (${data?.mcp_entries_count ?? 0})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSource(f.id)}
              className={`px-2.5 py-1 rounded ${
                source === f.id ? "bg-[#242724] text-[#F3EEDF]" : "text-[#8E938B]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#767676] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm capability nạp lười..."
              className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#101210] border border-[#252825] text-xs text-[#F3EEDF]"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadLazy()}
            className="h-8 px-2.5 rounded-lg bg-[#161816] border border-[#2C2F2C] text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {(data?.capabilities ?? []).map((row) => (
          <div
            key={`${row.server_id}:${row.name}`}
            className="rounded-xl bg-[#101210] border border-[#222522] p-3 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-semibold text-[#F3EEDF]">{row.name}</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#1A1D1A] text-[#87C9AB]">
                    {row.server_id}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#1F1B14] text-[#FBBF24]">
                    {row.status}
                  </span>
                </div>
                <p className="text-xs text-[#9A9F96] mt-0.5 truncate">{row.description}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={invokingName === row.name}
                  onClick={() => void handleInspectOrInvoke(row)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#181B18] border border-[#2E322E] hover:border-[#87C9AB] text-[11px] text-[#E8E8E8]"
                >
                  {invokingName === row.name ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Play className="w-3 h-3 text-[#87C9AB]" />
                  )}
                  <span>Nạp Schema / Kiểm tra</span>
                </button>
                {onUsePromptInChat && (
                  <button
                    type="button"
                    onClick={() =>
                      onUsePromptInChat(`Dùng invoke_capability cho "${row.name}" để kiểm tra giúp anh.`)
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1B1712] border border-[#4A3218] text-[11px] text-[#FF9B4A]"
                  >
                    <Terminal className="w-3 h-3" />
                    <span>Chat</span>
                  </button>
                )}
              </div>
            </div>
            {invokeResults[row.name] && (
              <pre className="rounded-lg bg-[#080A09] border border-[#222522] p-2.5 text-[11px] font-mono text-[#C9D1C7] overflow-x-auto max-h-48">
                {invokeResults[row.name]}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
