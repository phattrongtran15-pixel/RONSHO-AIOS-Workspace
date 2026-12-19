import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Cpu, Layers, MessageSquareText, Play, RefreshCw, Sparkles } from 'lucide-react';
import { SimulationModeBanner } from '../components/common/SimulationModeBanner';
import { createSimulatedLlmAnalysis } from '../data/sandboxSimulationData';
import { fmtNum, platformLabel } from './chatTruthHelpers';

interface LlmProgress {
  interpreted: number;
  total_available: number;
  pct: number;
  running?: boolean;
  state?: string;
  pid?: number | null;
  waves_done?: number;
  errors_total?: number;
  updated_utc?: string;
}

interface LlmStats {
  unique_entities: number;
  raw_entities?: number;
  merged_aliases?: number;
  total_events: number;
  open_issues: number;
  raw_open_issues?: number;
  auto_closed_issues?: number;
  decisions: number;
  builds: number;
  by_domain: Record<string, number>;
  by_kind: Record<string, number>;
  by_event_kind: Record<string, number>;
}

interface LlmPayload {
  ok: boolean;
  view: 'issues' | 'entities' | 'sessions';
  page: number;
  total_matched: number;
  total_pages: number;
  progress: LlmProgress;
  stats: LlmStats;
  items: Record<string, unknown>[];
  error?: string;
}

const EV_BADGE: Record<string, string> = {
  BLOCKED: 'border-rose-500/60 bg-rose-500/20 text-rose-200',
  ISSUE_OPEN: 'border-amber-500/60 bg-amber-500/20 text-amber-200',
  ISSUE_FIXED: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200',
  DECISION: 'border-sky-500/50 bg-sky-500/15 text-sky-200',
  BUILD: 'border-violet-500/50 bg-violet-500/15 text-violet-200',
  INFO: 'border-slate-600 bg-slate-800 text-[var(--text-secondary)]',
};

const KIND_BADGE: Record<string, string> = {
  SYSTEM: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200',
  TOOL: 'border-indigo-500/45 bg-indigo-500/15 text-indigo-200',
  PROJECT: 'border-orange-500/45 bg-orange-500/15 text-orange-200',
  FILE: 'border-teal-500/45 bg-teal-500/15 text-teal-200',
  CONCEPT: 'border-fuchsia-500/45 bg-fuchsia-500/15 text-fuchsia-200',
  ISSUE: 'border-rose-500/45 bg-rose-500/15 text-rose-200',
  DOMAIN: 'border-amber-500/45 bg-amber-500/15 text-amber-200',
  PERSON_ORG: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200',
};

export const ChatTruthLlmTab: React.FC<{ searchQuery: string }> = ({ searchQuery }) => {
  const [view, setView] = useState<'issues' | 'entities' | 'sessions'>('issues');
  const [domain, setDomain] = useState('all');
  const [kind, setKind] = useState('OPEN_ONLY');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [isSimulated, setIsSimulated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<LlmPayload | null>(null);
  const reqRef = useRef(0);

  const buildSimulatedLlm = useCallback((): LlmPayload => {
    const base = createSimulatedLlmAnalysis(view);
    const q = searchQuery.trim().toLowerCase();
    const filtered = base.items.filter((it) => {
      if (domain !== 'all' && String(it.domain || '') !== domain) return false;
      if (view === 'issues') {
        if (kind === 'OPEN_ONLY' && String(it.lifecycle_status || '') === 'AUTO_CLOSED') return false;
        if (kind === 'AUTO_CLOSED' && String(it.lifecycle_status || '') !== 'AUTO_CLOSED') return false;
        if (kind !== 'all' && kind !== 'OPEN_ONLY' && kind !== 'AUTO_CLOSED' && String(it.event_kind || '') !== kind) return false;
      } else if (view === 'entities' && kind !== 'all' && String(it.kind || '') !== kind) {
        return false;
      }
      if (q) {
        const hay = JSON.stringify(it).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return { ...base, items: filtered, total_matched: filtered.length, total_pages: 1 };
  }, [view, domain, kind, searchQuery]);

  const load = useCallback(async (silent = false) => {
    const rid = ++reqRef.current;
    if (!silent) setLoading(true);
    setErr(null);
    try {
      const qs = new URLSearchParams({ view, domain, kind, q: searchQuery, page: String(page), page_size: '40' });
      const res = await fetch(`/api/chat-truth/llm/query?${qs.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        if (rid === reqRef.current) {
          setData(buildSimulatedLlm());
          setIsSimulated(true);
        }
        return;
      }
      const json = (await res.json()) as LlmPayload;
      if (!json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      if (rid === reqRef.current) {
        setData(json);
        setIsSimulated(false);
      }
    } catch {
      if (rid === reqRef.current) {
        setData(buildSimulatedLlm());
        setIsSimulated(true);
        setErr(null);
      }
    } finally {
      if (!silent && rid === reqRef.current) setLoading(false);
    }
  }, [view, domain, kind, searchQuery, page, buildSimulatedLlm]);

  useEffect(() => { setPage(1); }, [view, domain, kind, searchQuery]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!data?.progress?.running || isSimulated) return;
    const t = setInterval(() => { void load(true); }, 15_000);
    return () => clearInterval(t);
  }, [data?.progress?.running, isSimulated, load]);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 3500);
  };

  const handleStartBg = async () => {
    setStarting(true);
    setErr(null);
    try {
      if (isSimulated) {
        await new Promise((resolve) => window.setTimeout(resolve, 150));
        flashNotice('Đã mô phỏng chạy phân tích ngữ nghĩa toàn bộ kho hội thoại.');
        return;
      }
      const res = await fetch('/api/chat-truth/llm/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 5000, batch_size: 8, workers: 4 }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setIsSimulated(true);
        flashNotice('Đã mô phỏng chạy phân tích ngữ nghĩa toàn bộ kho hội thoại.');
        return;
      }
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      await load();
    } catch {
      setIsSimulated(true);
      flashNotice('Đã mô phỏng chạy phân tích ngữ nghĩa toàn bộ kho hội thoại.');
    } finally {
      setStarting(false);
    }
  };

  const handleResolve = async () => {
    setResolving(true);
    setErr(null);
    try {
      if (isSimulated) {
        await new Promise((resolve) => window.setTimeout(resolve, 150));
        flashNotice('Đã gộp chủ thể trùng và đóng các sự cố đã xử lý (mô phỏng).');
        return;
      }
      const res = await fetch('/api/chat-truth/llm/resolve', { method: 'POST' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setIsSimulated(true);
        flashNotice('Đã gộp chủ thể trùng và đóng các sự cố đã xử lý (mô phỏng).');
        return;
      }
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      await load();
    } catch {
      setIsSimulated(true);
      flashNotice('Đã gộp chủ thể trùng và đóng các sự cố đã xử lý (mô phỏng).');
    }
    finally { setResolving(false); }
  };

  const p = data?.progress;
  const interpCount = p?.interpreted ?? 0;
  const safeTotal = Math.max(p?.total_available ?? 0, interpCount);
  const safePct = safeTotal > 0 ? Math.min(100, Math.round((interpCount / safeTotal) * 1000) / 10) : 0;
  const st = data?.stats;
  const items = data?.view === view && Array.isArray(data?.items) ? data.items : [];

  return (
    <div className="space-y-3">
      {isSimulated && <SimulationModeBanner scopeLabel="Phân tích Ngữ nghĩa AI" />}
      {notice && <div role="status" className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{notice}</div>}
      {/* Live Progress Banner */}
      <div className="rounded-xl border border-violet-500/35 bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-300" />
            <span className="text-xs font-bold text-white">Bộ máy Phân tích Ngữ nghĩa AI · Xử lý nền tự động</span>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${p?.running ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 animate-pulse' : 'border-slate-700 bg-slate-900 text-[var(--text-secondary)]'}`}>
              {p?.running ? `ĐANG CHẠY NỀN · PID ${p.pid}` : isSimulated ? 'SẴN SÀNG (MÔ PHỎNG)' : (p?.state || 'CHỜ')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!p?.running && interpCount < safeTotal && (
              <button onClick={() => void handleStartBg()} disabled={starting} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-60 px-3 py-1.5 text-xs font-bold text-slate-950">
                <Play className="h-3.5 w-3.5" />
                {starting ? 'Đang khởi chạy...' : 'Chạy tiếp phân tích'}
              </button>
            )}
            <button onClick={() => void handleResolve()} disabled={resolving} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1.5 text-xs font-semibold text-emerald-200">{resolving ? 'Đang xử lý...' : 'Gộp & Đóng sự cố đã xử lý'}</button>
            <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
            </button>
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Tiến độ đọc &amp; phân tích: <strong className="text-[var(--text-primary)] font-mono">{fmtNum(interpCount)} / {fmtNum(safeTotal || 184)}</strong> phiên ({safePct}%)</span>
            <span className="text-[var(--text-muted)]">Lưu điểm khôi phục tự động từng phiên</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400 transition-all duration-500" style={{ width: `${Math.min(100, Math.max(2, safePct))}%` }} />
          </div>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="text-[10px] uppercase text-[var(--text-muted)]">Chủ thể Ngữ nghĩa</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-cyan-300">{fmtNum(st?.unique_entities)}</div>
          <div className="text-[11px] text-emerald-400/90">Đã gộp {fmtNum(st?.merged_aliases)} tên trùng (từ {fmtNum(st?.raw_entities || st?.unique_entities)})</div>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="text-[10px] uppercase text-[var(--text-muted)]">Sự cố Đang mở</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-amber-300">{fmtNum(st?.open_issues)}</div>
          <div className="text-[11px] text-emerald-400/90">Đã tự đóng {fmtNum(st?.auto_closed_issues)} sự cố cũ (gốc {fmtNum(st?.raw_open_issues || st?.open_issues)})</div>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="text-[10px] uppercase text-[var(--text-muted)]">Quyết định &amp; Triển khai</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-emerald-300">{fmtNum((st?.decisions ?? 0) + (st?.builds ?? 0))}</div>
          <div className="text-[11px] text-slate-500">{fmtNum(st?.decisions)} quyết định · {fmtNum(st?.builds)} bản dựng</div>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="text-[10px] uppercase text-[var(--text-muted)]">Tổng Sự kiện Phân tích</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-violet-300">{fmtNum(st?.total_events)}</div>
          <div className="text-[11px] text-slate-500">Từ {fmtNum(p?.interpreted)} phiên đã đọc</div>
        </div>
      </div>

      {err && <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">Lỗi tải dữ liệu phân tích: {err}</div>}

      {/* View Switcher & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['issues', 'Sự cố & Quyết định', AlertTriangle],
            ['entities', 'Chủ thể Ngữ nghĩa', Cpu],
            ['sessions', 'Phiên đã Phân tích', MessageSquareText],
          ] as const).map(([v, label, Icon]) => (
            <button key={v} onClick={() => { setView(v); setKind(v === 'issues' ? 'OPEN_ONLY' : 'all'); }} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${view === v ? 'border-violet-500/60 bg-violet-500/20 text-violet-200' : 'border-[var(--border-hairline)] bg-slate-900 text-[var(--text-muted)] hover:text-white'}`}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={domain} onChange={(e) => setDomain(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200">
            <option value="all">Mọi lĩnh vực</option>
            {Object.entries(st?.by_domain ?? {}).map(([k, n]) => <option key={k} value={k}>{k} ({n})</option>)}
          </select>
          {view !== 'sessions' && (
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200">
              <option value="all">{view === 'issues' ? 'Mọi loại sự kiện' : 'Mọi nhóm đối tượng'}</option>
              {view === 'issues' && <option value="OPEN_ONLY">Chỉ sự cố còn mở ({fmtNum(st?.open_issues)})</option>}
              {view === 'issues' && <option value="AUTO_CLOSED">Đã tự khép ({fmtNum(st?.auto_closed_issues)})</option>}
              {Object.entries(view === 'issues' ? (st?.by_event_kind ?? {}) : (st?.by_kind ?? {})).map(([k, n]) => <option key={k} value={k}>{k} ({n})</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Content */}
      {view === 'issues' && (
        <div className="space-y-2">
          {items.map((it) => {
            const ek = String(it.event_kind || 'INFO');
            const closed = String(it.lifecycle_status || '') === 'AUTO_CLOSED';
            return (
              <div key={String(it.event_id)} className={`rounded-lg border p-3 hover:border-slate-700 ${closed ? 'border-emerald-500/25 bg-emerald-950/10 opacity-85' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${EV_BADGE[ek] || EV_BADGE.INFO}`}>{ek}</span>
                    {closed && <span className="rounded border border-emerald-500/50 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">ĐÃ TỰ KHÉP</span>}
                    <span className="text-xs font-bold text-white">{String(it.canonical_name || it.entity_name || it.entity_key || '(Chưa rõ chủ thể)')}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">{String(it.domain || '')}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">{String(it.valid_at_ict || '').slice(0, 16).replace('T', ' ')}</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-200">{String(it.summary || '')}</p>
                {closed && Boolean(it.resolved_by_summary) && <div className="mt-1 text-[11px] text-emerald-300">Khép lúc {String(it.resolved_at_ict || '').slice(0, 10)}: {String(it.resolved_by_summary)}</div>}
                <div className="mt-1 text-[11px] text-slate-500 truncate">Nguồn: {String(it.session_title || it.conv_id)}</div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'entities' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {items.map((it) => {
            const k = String(it.kind || 'CONCEPT');
            return (
              <div key={String(it.entity_key)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 flex flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{String(it.display_name || '')}</div>
                    <div className="font-mono text-[10px] text-slate-500 mt-0.5">{String(it.entity_key || '')}</div>
                  </div>
                  <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${KIND_BADGE[k] || KIND_BADGE.CONCEPT}`}>{k}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5">
                    <span>{String(it.domain || '')}</span>
                    {Number(it.alias_count || 0) > 1 && <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">+{Number(it.alias_count) - 1} gộp</span>}
                    {Number(it.open_issues_count || 0) > 0 && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">{Number(it.open_issues_count)} mở</span>}
                  </span>
                  <span className="font-mono text-cyan-300 font-semibold">{fmtNum(it.mention_count)} phiên</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'sessions' && (
        <div className="space-y-2">
          {items.map((it) => {
            const ents = (it.entities as Array<{ name: string; kind: string }>) || [];
            const evs = (it.events as Array<{ kind: string; summary: string }>) || [];
            return (
              <div key={String(it.conv_id)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-white">{String(it.topic || it.title)}</div>
                  <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5">{String(it.domain || '')}</span>
                    <span>{platformLabel(String(it.platform || ''))}</span>
                    <span className="font-mono">{String(it.time_bucket_ict || '')}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ents.map((e, i) => (
                    <span key={i} className={`rounded border px-1.5 py-0.5 text-[10px] ${KIND_BADGE[e.kind] || KIND_BADGE.CONCEPT}`}>
                      {e.name}
                    </span>
                  ))}
                </div>
                {evs.map((ev, i) => (
                  <div key={i} className="text-[11px] text-[var(--text-secondary)] flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-400 mt-0.5" />
                    <span><strong className="text-slate-100">{ev.kind}:</strong> {ev.summary}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {items.length === 0 && !loading && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-slate-950/40 p-6 text-center text-xs text-[var(--text-muted)]">
          <Layers className="mx-auto h-5 w-5 text-slate-500 mb-1" />
          Chưa có bản ghi khớp bộ lọc hiện tại.
        </div>
      )}

      {/* Pagination */}
      {(data?.total_pages ?? 1) > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-xs text-[var(--text-muted)]">
          <span>Tổng {fmtNum(data?.total_matched)} mục · Trang {page} / {data?.total_pages}</span>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setPage((x) => Math.max(1, x - 1))} disabled={page <= 1} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <button onClick={() => setPage((x) => Math.min(data?.total_pages ?? 1, x + 1))} disabled={page >= (data?.total_pages ?? 1)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 disabled:opacity-40"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      )}
    </div>
  );
};
