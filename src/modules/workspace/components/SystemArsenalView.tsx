import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Cpu,
  Database,
  RefreshCw,
  Search,
  Sparkles,
  Wrench,
  Layers,
  Copy,
  Check,
  Radio,
  ShieldCheck,
  Terminal,
  Play,
  Loader2,
  Zap,
  History,
} from "lucide-react";
import { LazyCapabilitiesTab } from "./LazyCapabilitiesTab";
import { LazySkillCatalogTab } from "./LazySkillCatalogTab";
import { AppChangelogTab } from "./AppChangelogTab";
import { DesignGateTab } from "./DesignGateTab";

const PLAYGROUND_DEFAULTS: Record<string, Record<string, unknown>> = {
  load_skill: { name: "" },
  local_file_reader: { path: "AGENTS.md", start_line: 1, end_line: 15 },
  vault_search: { query: "RON-SHO", db: "all", limit: 5 },
  db_schema: { db: "aios" },
  db_query: {
    db: "aios",
    sql: "SELECT name FROM sqlite_master WHERE type='table' LIMIT 10",
    limit: 10,
  },
  browser_status: {},
  browser_interact: {
    url: "https://example.com",
    actions: [{ type: "scroll", y: 120 }],
    use_cdp: false,
  },
  gworkspace_status: {},
};

interface CapabilityTool {
  name: string;
  category: string;
  tier: string;
  mode: string;
  signature: string;
  description: string;
}

interface CapabilitySkill {
  slug: string;
  name: string;
  description: string;
  path: string;
}

interface CapabilityDb {
  alias: string;
  label: string;
  online: boolean;
  path: string;
  size_mb: number;
}

interface CapabilityInfra {
  name: string;
  endpoint: string;
  online: boolean;
  detail: string;
}

interface CapabilityFeature {
  id: string;
  name: string;
  route: string;
  status: "LIVE" | "MOCK";
  detail: string;
}

interface CapabilitiesPayload {
  ok: boolean;
  generated_at_utc: string;
  summary: {
    total_tools: number;
    tier1_tools: number;
    always_on_prompt_tools?: number;
    prompt_tool_ceiling?: number;
    prompt_tokens_est?: number;
    prompt_tokens_budget?: number;
    aios_active_tools_count?: number;
    total_skills: number;
    dbs_online: number;
    live_features: number;
    mock_features: number;
  };
  tier2_lazy_bridge?: {
    mcp_bridge_online?: boolean;
    aios_active_tools_count?: number;
  };
  tools: CapabilityTool[];
  skills: CapabilitySkill[];
  databases: CapabilityDb[];
  infra: CapabilityInfra[];
  providers_ready: Record<string, boolean>;
  features: CapabilityFeature[];
}

export type ArsenalTab = "tools" | "lazy" | "skills" | "infra" | "features" | "updates" | "design";

interface SystemArsenalViewProps {
  baseUrl: string;
  initialTab?: ArsenalTab;
  onUsePromptInChat?: (prompt: string) => void;
}

export const SystemArsenalView: React.FC<SystemArsenalViewProps> = ({
  baseUrl,
  initialTab,
  onUsePromptInChat,
}) => {
  const [data, setData] = useState<CapabilitiesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ArsenalTab>(initialTab ?? "tools");

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab]);
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openPlaygroundTool, setOpenPlaygroundTool] = useState<string | null>(null);
  const [playgroundArgsMap, setPlaygroundArgsMap] = useState<Record<string, string>>({});
  const [playgroundLoading, setPlaygroundLoading] = useState<string | null>(null);
  const [playgroundResults, setPlaygroundResults] = useState<
    Record<string, { ok: boolean; elapsed_ms?: number; output: string }>
  >({});

  const togglePlayground = (toolName: string) => {
    if (openPlaygroundTool === toolName) {
      setOpenPlaygroundTool(null);
      return;
    }
    setOpenPlaygroundTool(toolName);
    setPlaygroundArgsMap((prev) => {
      if (prev[toolName] !== undefined) return prev;
      const def = PLAYGROUND_DEFAULTS[toolName] ?? {};
      return { ...prev, [toolName]: JSON.stringify(def, null, 2) };
    });
  };

  const handleRunPlayground = async (toolName: string) => {
    setPlaygroundLoading(toolName);
    try {
      const rawText = playgroundArgsMap[toolName] ?? "{}";
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        setPlaygroundResults((prev) => ({
          ...prev,
          [toolName]: { ok: false, output: "Lỗi JSON tham số: vui lòng kiểm tra lại cú pháp JSON." },
        }));
        return;
      }
      const res = await fetch(`${baseUrl}/tools/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: toolName, args: parsedArgs }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        elapsed_ms?: number;
        result?: unknown;
        error?: string;
      };
      const pretty = JSON.stringify(json.result ?? json.error ?? json, null, 2);
      setPlaygroundResults((prev) => ({
        ...prev,
        [toolName]: {
          ok: Boolean(json.ok),
          elapsed_ms: json.elapsed_ms,
          output: pretty.length > 3500 ? `${pretty.slice(0, 3500)}\n... (đã rút gọn)` : pretty,
        },
      }));
    } catch (err) {
      setPlaygroundResults((prev) => ({
        ...prev,
        [toolName]: {
          ok: false,
          output: err instanceof Error ? err.message : "Không thể kết nối API chạy thử.",
        },
      }));
    } finally {
      setPlaygroundLoading(null);
    }
  };

  const loadCapabilities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${baseUrl}/capabilities`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as CapabilitiesPayload;
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh mục System Arsenal."
      );
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    void loadCapabilities();
  }, [loadCapabilities]);

  const handleCopy = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const q = query.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    if (!data) return [];
    if (!q) return data.tools;
    return data.tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tier.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [data, q]);

  const filteredSkills = useMemo(() => {
    if (!data) return [];
    if (!q) return data.skills;
    return data.skills.filter(
      (s) =>
        s.slug.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
  }, [data, q]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 sm:px-6 py-4 sm:py-5 bg-[#080A09] text-[#F3EEDF]">
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#222422] pb-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <ShieldCheck className="w-5 h-5 text-[#FF790F] shrink-0" />
              <h1 className="text-lg font-semibold tracking-tight">
                System Arsenal
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#164E3F]/60 text-[#87C9AB] border border-[#2A6F5B] whitespace-nowrap">
                /arsenal · LIVE
              </span>
            </div>
            <p className="text-xs text-[#9A9F96] leading-relaxed">
              Toàn bộ công cụ AI (kể cả Tầng 1), kỹ năng đã cài, kho Vault SQLite và hạ tầng đang chạy thật trên RON-SHO Workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadCapabilities()}
            disabled={loading}
            className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161816] border border-[#2C2F2C] hover:border-[#FF790F]/60 text-xs text-[#E8E8E8] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-[#7F1D1D] bg-[#220E0E] px-3.5 py-2.5 text-xs text-[#FCA5A5]">
            Lỗi tải System Arsenal: {error}
          </div>
        )}

        {/* Summary KPI Strip */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-[#101210] border border-[#222522] p-3">
              <div className="text-[11px] text-[#8E938B] flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-[#FF790F]" />
                <span>AI Tools đang nối</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-semibold">{data.summary.total_tools}</span>
                <span className="text-[11px] text-[#87C9AB]">
                  +{data.summary.tier1_tools} Tầng 1
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-[#101210] border border-[#222522] p-3">
              <div className="text-[11px] text-[#8E938B] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#87C9AB]" />
                <span>Skills đã cài</span>
              </div>
              <div className="mt-1 text-xl font-semibold">{data.summary.total_skills}</div>
            </div>
            <div className="rounded-xl bg-[#101210] border border-[#222522] p-3">
              <div className="text-[11px] text-[#8E938B] flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Vault SQLite Online</span>
              </div>
              <div className="mt-1 text-xl font-semibold">
                {data.summary.dbs_online}/{data.databases.length}
              </div>
            </div>
            <div className="rounded-xl bg-[#101210] border border-[#222522] p-3">
              <div className="text-[11px] text-[#8E938B] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#C084FC]" />
                <span>Tính năng hệ thống</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-semibold">{data.summary.live_features} LIVE</span>
                <span className="text-[11px] text-[#FCA5A5]">
                  {data.summary.mock_features} MOCK
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Sub-tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex w-full sm:w-auto overflow-x-auto items-center rounded-xl bg-[#101210] p-1 border border-[#222522] gap-1">
            {(
              [
                { id: "tools", label: `AI Tools (${data?.summary.total_tools ?? 0})`, icon: Wrench },
                { id: "lazy", label: `Lazy MCP (${data?.summary.aios_active_tools_count ?? 27})`, icon: Zap },
                { id: "skills", label: `Skills (${data?.summary.total_skills ?? 0})`, icon: Sparkles },
                { id: "infra", label: "Vault & Infra", icon: Cpu },
                { id: "features", label: "Tính năng", icon: Layers },
                { id: "updates", label: "Cập nhật App", icon: History },
                { id: "design", label: "Design Gate", icon: ShieldCheck },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? "bg-[#242724] text-[#F3EEDF]"
                      : "text-[#8E938B] hover:text-[#E8E8E8]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {(tab === "tools" || tab === "skills") && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#767676] absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === "tools" ? "Lọc tool, nhóm, TIER-1..." : "Tìm skill theo tên..."}
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#101210] border border-[#252825] text-xs text-[#F3EEDF] placeholder:text-[#6B7068] focus:outline-none focus:border-[#FF790F]/60"
              />
            </div>
          )}
        </div>

        {/* Tab 1: AI Tools */}
        {data && tab === "tools" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredTools.map((tool) => {
              const isTier1 = tool.tier === "TIER-1";
              const snippet = `<tool_call>{"tool":"${tool.name}","args":{}}</tool_call>`;
              return (
                <div
                  key={tool.name}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isTier1
                      ? "bg-[#141714] border-[#FF790F]/45"
                      : "bg-[#101210] border-[#222522]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-[#F3EEDF]">
                          {tool.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono uppercase ${
                            isTier1
                              ? "bg-[#FF790F]/20 text-[#FFB36B] border border-[#FF790F]/40"
                              : "bg-[#1C1F1C] text-[#9A9F96]"
                          }`}
                        >
                          {tool.tier}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono ${
                            tool.mode === "READ"
                              ? "bg-[#164E3F]/50 text-[#87C9AB]"
                              : "bg-[#3A2814] text-[#FDBA74]"
                          }`}
                        >
                          {tool.mode}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-[#7E847B] mt-0.5">
                        {tool.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {tool.name in PLAYGROUND_DEFAULTS && (
                        <button
                          type="button"
                          onClick={() => togglePlayground(tool.name)}
                          className={`h-7 px-2 inline-flex items-center gap-1 rounded-md border text-[10.5px] font-medium transition-colors ${
                            openPlaygroundTool === tool.name
                              ? "bg-[#FF790F]/20 border-[#FF790F]/50 text-[#FFB36B]"
                              : "bg-[#164E3F]/35 border-[#87C9AB]/35 text-[#87C9AB] hover:bg-[#164E3F]/60"
                          }`}
                        >
                          <Play className="w-3 h-3" />
                          <span>Chạy thử</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(tool.name, snippet)}
                        title="Sao chép cú pháp gọi tool"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md bg-[#181B18] border border-[#2A2D2A] text-[#9A9F96] hover:text-[#F3EEDF]"
                      >
                        {copiedKey === tool.name ? (
                          <Check className="w-3.5 h-3.5 text-[#87C9AB]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#C6C9C1] mt-2 leading-relaxed">
                    {tool.description}
                  </p>
                  <div className="mt-2 px-2 py-1 rounded bg-[#0A0C0A] border border-[#1D201D] font-mono text-[10.5px] text-[#8E938B] truncate">
                    {tool.signature}
                  </div>
                  {openPlaygroundTool === tool.name && (
                    <div className="mt-3 pt-3 border-t border-[#222522] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono text-[#8E938B]">
                          Tham số JSON (chỉ đọc · an toàn GP-04)
                        </span>
                        <button
                          type="button"
                          disabled={playgroundLoading === tool.name}
                          onClick={() => void handleRunPlayground(tool.name)}
                          className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-md bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-50 text-[#080A09] text-[11px] font-semibold"
                        >
                          {playgroundLoading === tool.name ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span>Chạy ngay</span>
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={playgroundArgsMap[tool.name] ?? "{}"}
                        onChange={(e) =>
                          setPlaygroundArgsMap((prev) => ({
                            ...prev,
                            [tool.name]: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg bg-[#080A08] border border-[#2A2D2A] p-2 font-mono text-[11px] text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]/60"
                      />
                      {playgroundResults[tool.name] && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10.5px] font-mono">
                            <span
                              className={
                                playgroundResults[tool.name].ok
                                  ? "text-[#87C9AB]"
                                  : "text-[#FCA5A5]"
                              }
                            >
                              {playgroundResults[tool.name].ok ? "OK" : "ERROR"}
                            </span>
                            {playgroundResults[tool.name].elapsed_ms !== undefined && (
                              <span className="text-[#7E847B]">
                                {playgroundResults[tool.name].elapsed_ms}ms
                              </span>
                            )}
                          </div>
                          <pre className="max-h-56 overflow-auto rounded-lg bg-[#070907] border border-[#1E221E] p-2.5 font-mono text-[10.5px] text-[#D7DBD2] whitespace-pre-wrap break-words">
                            {playgroundResults[tool.name].output}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Skills (Lazy Skill Catalog) */}
        {data && tab === "skills" && (<LazySkillCatalogTab onUsePromptInChat={onUsePromptInChat} />)}

        {/* Tab 3: Vault & Infra */}
        {data && tab === "infra" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {data.databases.map((db) => (
                <div
                  key={db.alias}
                  className="rounded-xl bg-[#101210] border border-[#222522] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{db.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                        db.online
                          ? "bg-[#164E3F]/60 text-[#87C9AB]"
                          : "bg-[#451A1A] text-[#FCA5A5]"
                      }`}
                    >
                      {db.online ? `ONLINE · ${db.size_mb} MB` : "OFFLINE"}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-mono text-[#8E938B] break-all">
                    {db.path}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {data.infra.map((inf) => (
                <div
                  key={inf.name}
                  className="rounded-xl bg-[#101210] border border-[#222522] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Radio
                        className={`w-3.5 h-3.5 ${
                          inf.online ? "text-[#87C9AB]" : "text-[#EF4444]"
                        }`}
                      />
                      <span>{inf.name}</span>
                    </div>
                    <div className="text-[10.5px] font-mono text-[#8E938B] truncate mt-0.5">
                      {inf.endpoint}
                    </div>
                    <div className="text-[11px] text-[#767B73] mt-0.5">{inf.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono shrink-0 ${
                      inf.online
                        ? "bg-[#164E3F]/60 text-[#87C9AB]"
                        : "bg-[#451A1A] text-[#FCA5A5]"
                    }`}
                  >
                    {inf.online ? "UP" : "DOWN"}
                  </span>
                </div>
              ))}
            </div>

            {Object.keys(data.providers_ready || {}).length > 0 && (
              <div className="rounded-xl bg-[#101210] border border-[#222522] p-3.5">
                <div className="text-xs font-semibold mb-2">LLM Providers Readiness</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(data.providers_ready).map(([prov, ok]) => (
                    <span
                      key={prov}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                        ok
                          ? "bg-[#164E3F]/40 border-[#2A6F5B] text-[#87C9AB]"
                          : "bg-[#1A1C1A] border-[#2C2F2C] text-[#7A7F77]"
                      }`}
                    >
                      {prov}: {ok ? "READY" : "OFF"}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Features */}
        {data && tab === "features" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {data.features.map((feat) => (
              <div
                key={feat.id}
                className="rounded-xl bg-[#101210] border border-[#222522] p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">{feat.name}</span>
                    <span className="font-mono text-[10px] text-[#7E847B]">
                      {feat.route}
                    </span>
                  </div>
                  <p className="text-xs text-[#A9AEA5]">{feat.detail}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0 ${
                    feat.status === "LIVE"
                      ? "bg-[#164E3F]/60 text-[#87C9AB]"
                      : "bg-[#DC2626]/25 text-[#FCA5A5] border border-[#DC2626]/50"
                  }`}
                >
                  {feat.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {data && tab === "lazy" && (
          <LazyCapabilitiesTab
            baseUrl={baseUrl}
            promptTokensEst={data.summary.prompt_tokens_est}
            promptTokensBudget={data.summary.prompt_tokens_budget}
            alwaysOnCount={data.summary.always_on_prompt_tools}
            promptCeiling={data.summary.prompt_tool_ceiling}
            mcpBridgeOnline={data.tier2_lazy_bridge?.mcp_bridge_online}
            onUsePromptInChat={onUsePromptInChat}
            onRefreshParent={() => void loadCapabilities()}
          />
        )}

        {tab === "updates" && <AppChangelogTab baseUrl={baseUrl} />}
        {tab === "design" && <DesignGateTab baseUrl={baseUrl} />}
      </div>
    </div>
  );
};
