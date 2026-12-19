import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  GitCommitHorizontal,
  GitBranch,
  RefreshCw,
  Search,
  Sparkles,
  Wrench,
  Layers,
  FileCode2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

interface ChangelogEntry {
  hash: string;
  short_hash: string;
  date_iso: string;
  author: string;
  subject: string;
  title: string;
  scope: string;
  category: "feat" | "fix" | "other";
  files: string[];
  file_count: number;
}

interface ChangelogPayload {
  ok: boolean;
  generated_at_utc: string;
  branch: string;
  summary: {
    total_updates: number;
    feat_count: number;
    fix_count: number;
    other_count: number;
    latest_hash: string;
    latest_date_iso: string;
    latest_title: string;
  };
  entries: ChangelogEntry[];
}

interface AppChangelogTabProps {
  baseUrl: string;
}

function formatCommitDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = Date.now();
  const diffMin = Math.max(0, Math.floor((now - d.getTime()) / 60000));
  let rel = "";
  if (diffMin < 1) rel = "vừa xong";
  else if (diffMin < 60) rel = `${diffMin}p trước`;
  else if (diffMin < 1440) rel = `${Math.floor(diffMin / 60)}g trước`;
  else rel = `${Math.floor(diffMin / 1440)} ngày trước`;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} ${hh}:${mi} · ${rel}`;
}

export const AppChangelogTab: React.FC<AppChangelogTabProps> = ({ baseUrl }) => {
  const [payload, setPayload] = useState<ChangelogPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<"all" | "feat" | "fix" | "other">("all");
  const [query, setQuery] = useState("");
  const [expandedHashes, setExpandedHashes] = useState<Record<string, boolean>>({});

  const loadChangelog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const normalized = (baseUrl || "/api/v1/workspace").replace(/\/+$/, "");
      const url = normalized.endsWith("/api/v1/workspace")
        ? `${normalized}/changelog?limit=100`
        : `${normalized}/api/v1/workspace/changelog?limit=100`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as ChangelogPayload;
      setPayload(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    void loadChangelog();
  }, [loadChangelog]);

  const filtered = useMemo(() => {
    const rows = payload?.entries ?? [];
    const q = query.trim().toLowerCase();
    return rows.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.short_hash.toLowerCase().includes(q) ||
        item.files.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [payload, category, query]);

  const toggleFiles = (hash: string) => {
    setExpandedHashes((prev) => ({ ...prev, [hash]: !prev[hash] }));
  };

  return (
    <div className="space-y-4">
      {/* Progress Overview Strip */}
      <div className="rounded-xl bg-[#101210] border border-[#222522] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <GitBranch className="w-4 h-4 text-[#FF790F] shrink-0" />
            <span className="text-xs font-semibold text-[#F3EEDF]">
              Tiến độ cập nhật RON-SHO Workspace
            </span>
            {payload?.branch && (
              <span className="px-2 py-0.5 rounded bg-[#181B18] border border-[#2A2D2A] text-[10.5px] font-mono text-[#A8ACA3]">
                {payload.branch}
              </span>
            )}
            {payload?.summary.latest_hash && (
              <span className="px-2 py-0.5 rounded bg-[#164E3F]/50 text-[10.5px] font-mono text-[#87C9AB]">
                HEAD {payload.summary.latest_hash}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void loadChangelog()}
            disabled={loading}
            className="h-7 px-2.5 rounded-lg bg-[#161816] hover:bg-[#1E211E] border border-[#2A2D2A] text-[11px] text-[#D4D1C5] inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>Đồng bộ Git</span>
          </button>
        </div>

        {payload && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg bg-[#141715] border border-[#222522] px-3 py-2">
              <div className="text-[10.5px] text-[#8E938B]">Tổng đợt cập nhật</div>
              <div className="text-lg font-semibold font-mono text-[#F3EEDF]">
                {payload.summary.total_updates}
              </div>
            </div>
            <div className="rounded-lg bg-[#141715] border border-[#222522] px-3 py-2">
              <div className="text-[10.5px] text-[#87C9AB]">Tính năng mới</div>
              <div className="text-lg font-semibold font-mono text-[#87C9AB]">
                {payload.summary.feat_count}
              </div>
            </div>
            <div className="rounded-lg bg-[#141715] border border-[#222522] px-3 py-2">
              <div className="text-[10.5px] text-[#FF9B42]">Sửa lỗi (Fix)</div>
              <div className="text-lg font-semibold font-mono text-[#FF9B42]">
                {payload.summary.fix_count}
              </div>
            </div>
            <div className="rounded-lg bg-[#141715] border border-[#222522] px-3 py-2">
              <div className="text-[10.5px] text-[#A8ACA3]">Cải tiến / Khác</div>
              <div className="text-lg font-semibold font-mono text-[#D4D1C5]">
                {payload.summary.other_count}
              </div>
            </div>
          </div>
        )}

        {payload?.summary.latest_title && (
          <div className="text-[11.5px] text-[#A8ACA3] flex items-center gap-1.5 truncate">
            <span className="text-[#FF790F] font-medium shrink-0">Mới nhất:</span>
            <span className="truncate text-[#E8E8E8]">{payload.summary.latest_title}</span>
            <span className="text-[10.5px] font-mono text-[#82877D] shrink-0">
              ({formatCommitDate(payload.summary.latest_date_iso)})
            </span>
          </div>
        )}
      </div>

      {/* Filter & Search bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { id: "all", label: `Tất cả (${payload?.summary.total_updates ?? 0})` },
              { id: "feat", label: `Tính năng (${payload?.summary.feat_count ?? 0})` },
              { id: "fix", label: `Sửa lỗi (${payload?.summary.fix_count ?? 0})` },
              { id: "other", label: `Khác (${payload?.summary.other_count ?? 0})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategory(f.id)}
              className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium transition-colors border ${
                category === f.id
                  ? "bg-[#242724] text-[#F3EEDF] border-[#383C38]"
                  : "bg-[#101210] text-[#8E938B] border-[#222522] hover:text-[#E8E8E8]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#767676] absolute left-2.5 top-2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm cập nhật, mã commit, file..."
            className="w-full h-7 pl-8 pr-3 rounded-lg bg-[#101210] border border-[#252825] text-xs text-[#F3EEDF] placeholder:text-[#6B7068] focus:outline-none focus:border-[#FF790F]/60"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#7F1D1D] bg-[#220E0E] px-3.5 py-2.5 text-xs text-[#FCA5A5]">
          Không tải được lịch sử cập nhật: {error}
        </div>
      )}

      {/* Timeline list */}
      {loading && !payload ? (
        <div className="rounded-xl border border-[#222522] bg-[#101210] p-6 text-center text-xs text-[#8E938B]">
          Đang đọc lịch sử cập nhật từ Git...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[#222522] bg-[#101210] p-6 text-center text-xs text-[#8E938B]">
          Không có bản cập nhật nào khớp bộ lọc.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((entry, idx) => {
            const isExpanded = !!expandedHashes[entry.hash];
            const badgeStyle =
              entry.category === "feat"
                ? "bg-[#164E3F]/60 text-[#87C9AB] border-[#1E6B56]/60"
                : entry.category === "fix"
                  ? "bg-[#FF790F]/15 text-[#FF9B42] border-[#FF790F]/35"
                  : "bg-[#1C1F1C] text-[#A8ACA3] border-[#2E322E]";
            const badgeLabel =
              entry.category === "feat"
                ? "Tính năng"
                : entry.category === "fix"
                  ? "Sửa lỗi"
                  : "Cải tiến";
            const BadgeIcon =
              entry.category === "feat"
                ? Sparkles
                : entry.category === "fix"
                  ? Wrench
                  : Layers;

            return (
              <div
                key={entry.hash}
                className="rounded-xl bg-[#101210] border border-[#222522] px-3.5 py-2.5 hover:border-[#323632] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {idx === 0 && category === "all" && !query && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FF790F] text-[#0B0D0C] text-[9.5px] font-bold uppercase tracking-wide">
                          Mới nhất
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium ${badgeStyle}`}
                      >
                        <BadgeIcon className="w-2.5 h-2.5" />
                        {badgeLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#9A9E96]">
                        <GitCommitHorizontal className="w-3 h-3 text-[#767676]" />
                        {entry.short_hash}
                      </span>
                      <span className="text-[10.5px] font-mono text-[#82877D]">
                        {formatCommitDate(entry.date_iso)}
                      </span>
                    </div>
                    <div className="text-[12.5px] font-medium text-[#F3EEDF] leading-snug">
                      {entry.title}
                    </div>
                  </div>

                  {entry.file_count > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleFiles(entry.hash)}
                      className="h-6 px-2 rounded bg-[#161816] hover:bg-[#1E211E] border border-[#262926] text-[10.5px] font-mono text-[#A8ACA3] inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <FileCode2 className="w-3 h-3 text-[#82877D]" />
                      <span>{entry.file_count} file</span>
                      {isExpanded ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>

                {isExpanded && entry.files.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[#1E211E] flex flex-wrap gap-1.5">
                    {entry.files.map((fp) => (
                      <span
                        key={fp}
                        className="px-2 py-0.5 rounded bg-[#141715] border border-[#242824] text-[10.5px] font-mono text-[#A8ACA3]"
                      >
                        {fp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
