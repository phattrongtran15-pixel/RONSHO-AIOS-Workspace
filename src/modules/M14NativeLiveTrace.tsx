import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CalendarRange,
  Download,
  ExternalLink,
  FolderKanban,
  Layers,
  List,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useControlCenter } from '../state/ControlCenterContext';
import {
  LiveTraceDetailDrawer,
  computeCollisions,
  extractTarget,
  fmtTime,
  resolvePlatform,
  shortAuth,
  shortId,
  type TraceRecord,
} from '../components/system/LiveTraceDetailDrawer';
import { LiveTraceWorkloadHub, type WorkloadReviewMode } from '../components/system/LiveTraceWorkloadHub';
import {
  TenCoreCanaryPanel,
  fetchCanary10Core,
  runCanary10Core,
  type TenCoreCanaryData,
} from './TenCoreCanaryPanel';
import { SimulationModeBanner } from '../components/common/SimulationModeBanner';
import { createSimulatedLiveTraces } from '../data/sandboxSimulationData';
import {
  ACTIVE_TRACE_PLATFORM_FILTERS,
  normalizeCanonicalTraceRecord,
} from '../components/system/traceSchemaContract';

interface PendingApproval {
  trace_id: string;
  tool_name?: string;
  reason?: string;
  target_path?: string;
  rationale?: string;
  args_preview?: string;
}

interface LessonItem {
  lesson_id: string;
  tool_name?: string;
  hit_count?: number;
  summary?: string;
  suggested_rule?: string;
  status?: string;
}

const PLATFORMS = ACTIVE_TRACE_PLATFORM_FILTERS;

type StatusFilter = 'ALL' | 'RUNNING' | 'ERROR' | 'BLOCKED';

export const M14NativeLiveTrace: React.FC = () => {
  const { snapshot, selectEntity } = useControlCenter();
  const [canaryData, setCanaryData] = useState<TenCoreCanaryData | null>(null);
  const [canaryRunning, setCanaryRunning] = useState(false);
  const [focusedCanaryBlock, setFocusedCanaryBlock] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('ronsho_focus_canary_block');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;
    void fetchCanary10Core().then((d) => {
      if (active && d) setCanaryData(d);
    });
    return () => {
      active = false;
    };
  }, []);

  const workLookup = useMemo(() => {
    const m = new Map<string, { title?: string; status?: string; owner?: string }>();
    for (const w of snapshot.works ?? []) {
      if (w?.id) { const r = w as unknown as Record<string, unknown>; m.set(w.id, { title: w.title, status: String(r.state ?? r.status ?? ""), owner: String(r.assignedAgent ?? r.owner ?? "") }); }
    }
    return m;
  }, [snapshot.works]);
  const [items, setItems] = useState<TraceRecord[]>([]);
  const [totalInDb, setTotalInDb] = useState(0);
  const [loadedOffset, setLoadedOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [sseState, setSseState] = useState<'LIVE' | 'PAUSED' | 'RECONNECTING' | 'SIMULATED'>('LIVE');
  const [isSimulated, setIsSimulated] = useState(false);
  const [liveBackendReady, setLiveBackendReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const [loading, setLoading] = useState(true);
  const [gateMode, setGateMode] = useState<string>('OFF');
  const [locksCount, setLocksCount] = useState<number>(0);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
  const [lessonsOpen, setLessonsOpen] = useState(false);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Unified 4-Tab Mode (3 Workload Views + 14-Column Detail Feed) & Compact Filter Drawer
  const [tabMode, setTabMode] = useState<WorkloadReviewMode | 'FEED'>('WORK_SPLIT');
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);
  const [platFilter, setPlatFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [onlyAnomalies, setOnlyAnomalies] = useState<boolean>(false);
  const [workFilter, setWorkFilter] = useState<string>('ALL');
  const [chatFilter, setChatFilter] = useState<string>('ALL');
  const [envFilter, setEnvFilter] = useState<string>('ALL');
  const [actFilter, setActFilter] = useState<string>('ALL');
  const [sinceDays, setSinceDays] = useState<number>(0);
  const [query, setQuery] = useState<string>('');
  const [zones, setZones] = useState(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    return isMobile ? { z1: false, z2: false, z3: true } : { z1: true, z2: true, z3: true };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let wasMobile = window.innerWidth < 768;
    const onResize = () => {
      const isNowWide = window.innerWidth >= 768;
      if (wasMobile && isNowWide) {
        setZones((prev) => (!prev.z1 && !prev.z2 ? { z1: true, z2: true, z3: true } : prev));
      }
      wasMobile = !isNowWide;
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 3000);
  }, []);

  const handleRunCanary = useCallback(async () => {
    setCanaryRunning(true);
    try {
      const fresh = await runCanary10Core();
      if (fresh) {
        setCanaryData(fresh);
        flash(`Kiểm tra 10 Mô-đun Lõi: ${fresh.passed}/${fresh.total} ĐẠT (${fresh.clean_pct}%)`);
      }
    } catch (err) {
      flash(`Lỗi kiểm tra 10 Mô-đun Lõi: ${String(err)}`);
    } finally {
      setCanaryRunning(false);
    }
  }, [flash]);

  const handleCopy = useCallback(
    (txt: string, label: string) => {
      try {
        void navigator.clipboard.writeText(String(txt || ''));
      } catch {
        // ignore clipboard denial
      }
      flash(`Đã sao chép ${label}`);
    },
    [flash]
  );

  const applySimulatedTraces = useCallback(() => {
    const sim = createSimulatedLiveTraces().map(
      (r) => normalizeCanonicalTraceRecord(r as unknown as Record<string, unknown>) as unknown as TraceRecord
    );
    setItems(sim);
    setLoadedOffset(sim.length);
    setTotalInDb(sim.length);
    setHasMore(false);
    setLocksCount(3);
    setIsSimulated(true);
    setLiveBackendReady(false);
    setSseState('SIMULATED');
  }, []);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    try {
      const qs = `?limit=150&offset=0${sinceDays > 0 ? `&since_days=${sinceDays}` : ''}`;
      const [rTraces, rGate, rLocks] = await Promise.all([
        fetch(`/traces/recent${qs}`, { cache: 'no-store' }),
        fetch('/traces/gate', { cache: 'no-store' }).catch(() => null),
        fetch('/traces/locks', { cache: 'no-store' }).catch(() => null),
      ]);
      const tracesCt = rTraces.headers.get('content-type') || '';
      if (!rTraces.ok || !tracesCt.includes('application/json')) {
        applySimulatedTraces();
        return;
      }
      const j = (await rTraces.json()) as {
        entries?: TraceRecord[];
        total_in_db?: number;
        has_more?: boolean;
      };
      const list = (j.entries ?? []).map(
        (r) => normalizeCanonicalTraceRecord(r as unknown as Record<string, unknown>) as unknown as TraceRecord
      );
      setItems(list);
      setLoadedOffset(list.length);
      setTotalInDb(Number(j.total_in_db ?? list.length));
      setHasMore(Boolean(j.has_more));
      setIsSimulated(false);
      setLiveBackendReady(true);
      if (rGate && rGate.ok && (rGate.headers.get('content-type') || '').includes('application/json')) {
        const g = (await rGate.json()) as { mode?: string; pending?: PendingApproval[] };
        setGateMode(g.mode || 'OFF');
        if (Array.isArray(g.pending)) setPendingApprovals(g.pending);
      }
      if (rLocks && rLocks.ok && (rLocks.headers.get('content-type') || '').includes('application/json')) {
        const l = (await rLocks.json()) as { count?: number };
        setLocksCount(Number(l.count ?? 0));
      }
    } catch {
      applySimulatedTraces();
    } finally {
      setLoading(false);
    }
  }, [sinceDays, applySimulatedTraces]);

  const handleLoadMore = async (step: number) => {
    if (loadingMore || isSimulated) return;
    setLoadingMore(true);
    try {
      const lim = Math.max(1, Math.min(step, 500));
      const qs = `?limit=${lim}&offset=${loadedOffset}${sinceDays > 0 ? `&since_days=${sinceDays}` : ''}`;
      const r = await fetch(`/traces/recent${qs}`, { cache: 'no-store' });
      if (r.ok && (r.headers.get('content-type') || '').includes('application/json')) {
        const j = (await r.json()) as {
          entries?: TraceRecord[];
          total_in_db?: number;
          has_more?: boolean;
        };
        const incoming = (j.entries ?? []).map(
          (r) => normalizeCanonicalTraceRecord(r as unknown as Record<string, unknown>) as unknown as TraceRecord
        );
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.trace_id));
          const merged = [...prev];
          for (const it of incoming) {
            if (!seen.has(it.trace_id)) {
              seen.add(it.trace_id);
              merged.push(it);
            }
          }
          return merged;
        });
        setLoadedOffset((o) => o + incoming.length);
        if (j.total_in_db != null) setTotalInDb(Number(j.total_in_db));
        setHasMore(Boolean(j.has_more) && incoming.length > 0);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  useEffect(() => {
    if (!liveBackendReady || isSimulated) return;
    let es: EventSource | null = null;
    let retryTimer: number | null = null;
    let retryDelayMs = 2000;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      es = new EventSource('/traces/stream');
      es.onopen = () => {
        retryDelayMs = 2000;
        setSseState(pausedRef.current ? 'PAUSED' : 'LIVE');
      };
      es.onerror = () => {
        setSseState('RECONNECTING');
        es?.close();
        es = null;
        if (disposed) return;
        const delay = retryDelayMs;
        retryDelayMs = Math.min(30000, retryDelayMs * 2);
        retryTimer = window.setTimeout(async () => {
          if (disposed) return;
          try {
            const ks = await fetch('/health/kill-switch', { cache: 'no-store' });
            if (ks.status === 423) {
              setSseState('PAUSED');
              return;
            }
          } catch {
            // Bridge restarting — continue backoff reconnect
          }
          connect();
        }, delay);
      };
      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as TraceRecord & { event?: string };
          if (data.event === 'approval_required') {
            setPendingApprovals((prev) => [
              ...prev.filter((p) => p.trace_id !== data.trace_id),
              data as PendingApproval,
            ]);
            return;
          }
          if (data.event === 'approval_resolved') {
            setPendingApprovals((prev) => prev.filter((p) => p.trace_id !== data.trace_id));
            return;
          }
          if (pausedRef.current || !data.trace_id) return;
          const normSse = normalizeCanonicalTraceRecord(
            data as unknown as Record<string, unknown>
          ) as unknown as TraceRecord;
          setItems((prev) => {
            const idx = prev.findIndex((x) => x.trace_id === normSse.trace_id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = normalizeCanonicalTraceRecord(
                { ...copy[idx], ...normSse } as unknown as Record<string, unknown>
              ) as unknown as TraceRecord;
              return copy;
            }
            setTotalInDb((c) => Math.max(c + 1, prev.length + 1));
            setLoadedOffset((o) => o + 1);
            return [normSse, ...prev];
          });
        } catch {
          // ignore malformed sse packet
        }
      };
    };

    connect();
    return () => {
      disposed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      es?.close();
    };
  }, [liveBackendReady, isSimulated]);

  const stats = useMemo(() => {
    let run = 0;
    let ok = 0;
    let errOnly = 0;
    let blkOnly = 0;
    let anomTotal = 0;
    const platCounts: Record<string, number> = { ALL: items.length };

    for (const it of items) {
      const st = String(it.status || '').toUpperCase();
      if (st === 'RUNNING') run++;
      else if (st === 'SUCCESS' || st === 'OK') ok++;
      else if (st === 'BLOCKED') blkOnly++;
      else errOnly++;

      if (Array.isArray(it.anomalies) && it.anomalies.length > 0) anomTotal++;
      const p = resolvePlatform(it);
      platCounts[p] = (platCounts[p] || 0) + 1;
    }

    return {
      total: items.length,
      ok,
      run,
      errOnly,
      blkOnly,
      errTotal: errOnly + blkOnly,
      anomTotal,
      platCounts,
    };
  }, [items]);

  const collisions = useMemo(() => computeCollisions(items), [items]);

  const envOptions = useMemo(
    () => Array.from(new Set(items.map((x) => String(x.env || 'CLI').toUpperCase()))).sort(),
    [items]
  );
  const actOptions = useMemo(
    () => Array.from(new Set(items.map((x) => String(x.action_type || 'OPS').toUpperCase()))).sort(),
    [items]
  );

  const filteredForOverall = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      const st = String(it.status || '').toUpperCase();
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'ERROR' && st !== 'ERROR' && !st.includes('ERR') && !st.includes('FAIL')) return false;
        if (statusFilter === 'BLOCKED' && st !== 'BLOCKED' && !st.includes('DENY')) return false;
        if (statusFilter === 'RUNNING' && st !== 'RUNNING') return false;
      }
      if (onlyAnomalies && !(Array.isArray(it.anomalies) && it.anomalies.length > 0)) return false;
      if (platFilter !== 'ALL' && resolvePlatform(it) !== platFilter) return false;
      if (envFilter !== 'ALL' && String(it.env || 'CLI').toUpperCase() !== envFilter) return false;
      if (actFilter !== 'ALL' && String(it.action_type || 'OPS').toUpperCase() !== actFilter) return false;
      if (workFilter !== 'ALL' && String(it.work_id || '') !== workFilter) return false;
      if (q) {
        const aCodes = (it.anomalies ?? []).map((x) => x.code).join(' ');
        const hay = `${resolvePlatform(it)} ${it.env || ''} ${it.actor_id || ''} ${it.platform_chat_id || ''} ${it.chat_name || ''} ${it.platform_chat_title || ''} ${it.id_ai || ''} ${it.authority || ''} ${it.action_type || ''} ${it.tool_name || ''} ${extractTarget(it)} ${it.work_id || ''} ${it.status || ''} ${aCodes} ${it.rationale || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, onlyAnomalies, platFilter, envFilter, actFilter, workFilter, query]);

  const filtered = useMemo(() => {
    if (chatFilter === 'ALL') return filteredForOverall;
    return filteredForOverall.filter(
      (it) => String(it.id_ai || it.session_id || it.platform_chat_id || 'UNBOUND') === chatFilter
    );
  }, [filteredForOverall, chatFilter]);

  const handleToggleGate = async () => {
    const next = gateMode === 'ARMED' ? 'OFF' : 'ARMED';
    if (isSimulated) {
      setGateMode(next);
      flash(`Cổng phê duyệt (mô phỏng): ${next === 'ARMED' ? 'BẬT' : 'TẮT'}`);
      return;
    }
    try {
      const r = await fetch('/traces/gate/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: next }),
      });
      if (r.ok) {
        setGateMode(next);
        flash(`Cổng phê duyệt: ${next === 'ARMED' ? 'BẬT' : 'TẮT'}`);
      }
    } catch {
      setGateMode(next);
      flash(`Cổng phê duyệt (mô phỏng): ${next === 'ARMED' ? 'BẬT' : 'TẮT'}`);
    }
  };

  const loadLessons = useCallback(async () => {
    if (isSimulated) {
      setLessons([
        {
          lesson_id: 'LSN-SIM-01',
          tool_name: 'model_route_select',
          hit_count: 4,
          suggested_rule: 'Tự chuyển sang Pool dự phòng khi HTTP 429 lặp lại quá 2 lần trong 60 giây.',
          status: 'CANDIDATE',
        },
        {
          lesson_id: 'LSN-SIM-02',
          tool_name: 'file_lock_acquire',
          hit_count: 6,
          suggested_rule: 'Tự động giải phóng khóa tệp nếu tác nhân không gửi heartbeat sau 90 giây.',
          status: 'PROMOTED',
        },
      ]);
      return;
    }
    try {
      const r = await fetch('/traces/lessons?limit=25', { cache: 'no-store' });
      if (r.ok && (r.headers.get('content-type') || '').includes('application/json')) {
        const j = (await r.json()) as { lessons?: LessonItem[] };
        setLessons(j.lessons ?? []);
      }
    } catch {
      setLessons([]);
    }
  }, [isSimulated]);

  const handleToggleLessons = async () => {
    const next = !lessonsOpen;
    setLessonsOpen(next);
    if (next) await loadLessons();
  };

  const handleLessonAction = async (lessonId: string, action: 'PROMOTE' | 'DISMISS') => {
    if (isSimulated) {
      setLessons((prev) =>
        action === 'DISMISS'
          ? prev.filter((l) => l.lesson_id !== lessonId)
          : prev.map((l) => (l.lesson_id === lessonId ? { ...l, status: 'PROMOTED' } : l))
      );
      flash(`Đã ${action === 'PROMOTE' ? 'áp dụng quy tắc' : 'bỏ qua'} bài học ${lessonId} (mô phỏng).`);
      return;
    }
    const r = await fetch(`/traces/lessons/${encodeURIComponent(lessonId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (r.ok) {
      flash(`Đã ${action === 'PROMOTE' ? 'áp dụng quy tắc' : 'bỏ qua'} bài học ${lessonId}`);
      await loadLessons();
    }
  };

  const handleDecideApproval = async (traceId: string, decision: 'APPROVE' | 'DENY') => {
    if (!isSimulated) {
      await fetch(`/traces/approval/${encodeURIComponent(traceId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, note: 'DECIDED_FROM_3000' }),
      });
    }
    setPendingApprovals((prev) => prev.filter((p) => p.trace_id !== traceId));
    flash(`Đã gửi quyết định ${decision === 'APPROVE' ? 'PHÊ DUYỆT' : 'TỪ CHỐI'} cho ${shortId(traceId)}`);
  };

  const handleRollback = async (traceId: string) => {
    if (isSimulated) {
      flash(`Mô phỏng khôi phục checkpoint cho ${shortId(traceId)} (chỉ áp dụng khi nối máy chủ cục bộ).`);
      return;
    }
    const r = await fetch(`/traces/rollback/${encodeURIComponent(traceId)}`, { method: 'POST' });
    const j = (await r.json().catch(() => ({}))) as { status?: string; error?: string; detail?: string };
    flash(j.status === 'SUCCESS' ? 'Đã khôi phục checkpoint thành công.' : `Lỗi khôi phục: ${j.error || j.detail || r.status}`);
  };

  const handleExportCsv = () => {
    const cols = ['started_at', 'ai_platform', 'env', 'platform_chat_id', 'chat_name', 'session_id', 'ronsho_actor', 'authority', 'status', 'action_type', 'tool_name', 'target_path', 'work_id', 'duration_ms'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
    const lines = [cols.join(',')];
    filtered.forEach((it) => {
      lines.push(
        [
          it.started_at,
          resolvePlatform(it),
          it.env || 'CLI',
          it.platform_chat_id || '',
          it.chat_name || it.platform_chat_title || '',
          it.id_ai || 'UNBOUND',
          it.ronsho_actor || '',
          it.authority || '',
          it.status || '',
          it.action_type || '',
          it.tool_name || '',
          extractTarget(it),
          it.work_id || '',
          it.duration_ms != null ? Math.round(it.duration_ms) : '',
        ]
          .map(esc)
          .join(',')
      );
    });
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ronsho_live_trace_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash(`Đã xuất ${filtered.length} dòng CSV.`);
  };

  const remainingInDb = Math.max(0, Math.max(totalInDb, items.length) - items.length);
  const colSpanTotal = (zones.z1 ? 4 : 0) + (zones.z2 ? 3 : 0) + (zones.z3 ? 7 : 0);
  const canaryHasFail =
    canaryData != null && ((canaryData.failed ?? 0) > 0 || canaryData.steps.some((s) => !s.ok));
  const canaryBtnToneClass = !canaryData
    ? 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
    : canaryHasFail
      ? 'border-rose-500/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400'
      : 'border-emerald-500/45 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400';
  const canaryBadgeSuffix = canaryData ? ` (${canaryData.passed}/${canaryData.total})` : '';

  return (
    <section
      data-testid="module-m14-native-live-trace"
      className="flex flex-col w-full min-h-[calc(100dvh-5.2rem)] lg:h-[calc(100dvh-5.2rem)] pb-20 lg:pb-0 gap-2 lg:overflow-hidden"
    >
      {/* COMPACT 2-ROW CONTROL BAR (UNIFIED 4 TABS + INLINE FILTERS + COLLAPSIBLE ADVANCED DRAWER) */}
      <div className="shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 space-y-1.5">
        {/* ROW 1: SSE + 4 UNIFIED VIEW TABS + OPS ACTIONS */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 min-w-0">
            <div className="flex items-center justify-between gap-1.5 sm:contents">
              <span
                title="Trạng thái kết nối luồng sự kiện"
                className="inline-flex items-center gap-1 px-1.5 h-6 rounded border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[var(--accent-kicker)] font-mono-tech text-[10px] font-bold shrink-0"
              >
                <Activity className={`w-3 h-3 ${sseState === 'LIVE' ? 'animate-pulse' : ''}`} />
                <span>{sseState === 'LIVE' ? 'LIVE' : sseState === 'SIMULATED' ? 'MÔ PHỎNG' : sseState === 'PAUSED' ? 'TẠM DỪNG' : 'MẤT KẾT NỐI'}</span>
              </span>

              <div className="flex lg:hidden items-center gap-1">
                <button
                  type="button"
                  data-compact-touch="true"
                  onClick={() => void handleRunCanary()}
                  disabled={canaryRunning}
                  className={`h-6 px-2 rounded border ${canaryBtnToneClass} text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap`}
                >
                  <Activity className={`w-3 h-3 ${canaryRunning ? 'animate-spin' : ''}`} />
                  <span>{canaryRunning ? 'Đang kiểm tra...' : `Kiểm tra 10 Mô-đun Lõi${canaryBadgeSuffix}`}</span>
                </button>
                <button
                  type="button"
                  data-compact-touch="true"
                  onClick={() => void loadRecent()}
                  disabled={loading}
                  className="h-6 w-6 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center justify-center cursor-pointer"
                  title="Tải lại"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  data-compact-touch="true"
                  onClick={() => setFiltersOpen((v) => !v)}
                  className={`h-6 px-2 rounded border font-mono-tech text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    filtersOpen || envFilter !== 'ALL' || actFilter !== 'ALL' || sinceDays > 0
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Lọc</span>
                </button>
              </div>
            </div>

            {/* 4 UNIFIED TABS (HIDDEN ON MOBILE — REPLACED BY COMPACT DROPDOWN; INLINE ON DESKTOP) */}
            <div className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 gap-0.5 font-mono-tech text-[10px] font-bold w-auto">
              <button
                type="button"
                data-compact-touch="true"
                onClick={() => setTabMode('WORK_SPLIT')}
                className={`h-6 px-1.5 sm:px-2 rounded inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  tabMode === 'WORK_SPLIT'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FolderKanban className="w-3 h-3 hidden sm:inline shrink-0" />
                <span className="truncate">Theo Tác vụ</span>
              </button>
              <button
                type="button"
                data-compact-touch="true"
                onClick={() => setTabMode('WORK_GANTT')}
                className={`h-6 px-1.5 sm:px-2 rounded inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  tabMode === 'WORK_GANTT'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CalendarRange className="w-3 h-3 hidden sm:inline shrink-0" />
                <span className="truncate">Tiến độ (Gantt)</span>
              </button>
              <button
                type="button"
                data-compact-touch="true"
                onClick={() => setTabMode('LAYERS_3')}
                className={`h-6 px-1.5 sm:px-2 rounded inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  tabMode === 'LAYERS_3'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers className="w-3 h-3 hidden sm:inline shrink-0" />
                <span className="truncate">3 Tầng AI</span>
              </button>
              <button
                type="button"
                data-compact-touch="true"
                onClick={() => setTabMode('FEED')}
                className={`h-6 px-1.5 sm:px-2 rounded inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  tabMode === 'FEED'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List className="w-3 h-3 hidden sm:inline shrink-0" />
                <span className="truncate">Nhật ký Chi tiết</span>
              </button>
            </div>

            <span className="hidden md:inline-flex items-center gap-1 font-mono-tech text-[10px] text-[var(--text-muted)] px-1">
              <strong className="text-[var(--text-primary)]">{filtered.length}</strong>/{totalInDb}
            </span>
          </div>

          {/* RIGHT OPS CONTROLS (DESKTOP INLINE; MOBILE TUCKED INTO COLLAPSIBLE DRAWER) */}
          <div className="hidden lg:flex items-center gap-1 shrink-0 whitespace-nowrap">
            <button
              type="button"
              data-compact-touch="true"
              onClick={() => void handleToggleGate()}
              title="Cổng phê duyệt an toàn trước khi thực thi"
              className={`h-6 px-1.5 rounded border font-mono-tech text-[10px] font-bold cursor-pointer ${
                gateMode === 'ARMED'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 text-[var(--accent-kicker)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
              }`}
            >
              DUYỆT:{gateMode === 'ARMED' ? 'BẬT' : 'TẮT'}
            </button>
            <button
              type="button"
              data-compact-touch="true"
              onClick={() => void handleToggleLessons()}
              className={`h-6 px-1.5 rounded border font-mono-tech text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                lessonsOpen
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span className="hidden xl:inline">BÀI HỌC</span>
            </button>
            <span
              title="Số khóa tệp độc quyền đang giữ"
              className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[10px] text-[var(--text-secondary)] inline-flex items-center gap-1"
            >
              <Lock className="w-3 h-3" />
              <span>{locksCount}</span>
            </span>
            <button
              type="button"
              data-compact-touch="true"
              onClick={() => {
                const next = !paused;
                setPaused(next);
                setSseState(isSimulated ? 'SIMULATED' : next ? 'PAUSED' : 'LIVE');
              }}
              className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              title={paused ? 'Tiếp tục luồng sự kiện' : 'Tạm dừng luồng sự kiện'}
            >
              {paused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-amber-400" />}
              <span className="hidden xl:inline">{paused ? 'Tiếp tục' : 'Tạm dừng'}</span>
            </button>
            <button
              type="button"
              data-compact-touch="true"
              onClick={() => void handleRunCanary()}
              disabled={canaryRunning}
              className={`h-6 px-2 rounded border ${canaryBtnToneClass} text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50`}
              title="Chạy kiểm tra sức khỏe 10 Mô-đun Lõi (B01–B10)"
            >
              <Activity className={`w-3 h-3 ${canaryRunning ? 'animate-spin' : ''}`} />
              <span>{canaryRunning ? 'Đang kiểm tra...' : `10 Mô-đun Lõi${canaryBadgeSuffix}`}</span>
            </button>
            <button
              type="button"
              data-compact-touch="true"
              onClick={handleExportCsv}
              className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              title="Xuất CSV"
            >
              <Download className="w-3 h-3" />
              <span className="hidden xl:inline">CSV</span>
            </button>
            <button
              type="button"
              data-compact-touch="true"
              onClick={() => void loadRecent()}
              disabled={loading}
              className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[10.5px] inline-flex items-center cursor-pointer"
              title="Tải lại"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <a
              href="/traces/ui"
              target="_blank"
              rel="noopener noreferrer"
              title="Mở bản độc lập :8001/traces/ui"
              className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[10.5px] inline-flex items-center"
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* ROW 2: SEARCH + COMPACT AI SELECT + STATUS/ANOMALY KPI FILTERS + ADVANCED FILTER TOGGLE */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5">
          <div className="relative w-full sm:w-[220px]">
            <Search className="w-3 h-3 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input type="search" data-compact-touch="true" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm công cụ, tệp, phiên, WRK..." className="w-full h-7 sm:h-6 pl-6 pr-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
          </div>
          <div className="grid grid-cols-3 gap-1.5 w-full sm:hidden">
            <select aria-label="Chọn góc nhìn" data-compact-touch="true" value={tabMode} onChange={(e) => setTabMode(e.target.value as 'WORK_SPLIT' | 'WORK_GANTT' | 'LAYERS_3' | 'FEED')} className="w-full h-7 px-1.5 rounded border border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/10 font-mono-tech text-[10px] font-bold text-[var(--accent-kicker)] cursor-pointer truncate"><option value="WORK_SPLIT">Xem: Theo Tác vụ</option><option value="WORK_GANTT">Xem: Tiến độ (Gantt)</option><option value="LAYERS_3">Xem: 3 Tầng AI</option><option value="FEED">Xem: Nhật ký Chi tiết</option></select>
            <select aria-label="Lọc theo AI" data-compact-touch="true" value={platFilter} onChange={(e) => setPlatFilter(e.target.value)} className={`w-full h-7 px-1.5 rounded border font-mono-tech text-[10px] font-bold cursor-pointer truncate ${platFilter !== 'ALL' ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-primary)]/12 text-[var(--accent-kicker)]' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'}`}>{PLATFORMS.map((p) => { const cnt = stats.platCounts[p.key] || 0; return (<option key={p.key} value={p.key}>{p.key === 'ALL' ? `AI: Tất cả (${cnt})` : `${p.label} (${cnt})`}</option>); })}</select>
            <select aria-label="Lọc theo trạng thái" data-compact-touch="true" value={onlyAnomalies ? 'ANOMALIES' : statusFilter} onChange={(e) => { const v = e.target.value; if (v === 'ANOMALIES') { setStatusFilter('ALL'); setOnlyAnomalies(true); } else { setOnlyAnomalies(false); setStatusFilter(v as 'ALL' | 'RUNNING' | 'ERROR' | 'BLOCKED'); } }} className={`w-full h-7 px-1.5 rounded border font-mono-tech text-[10px] font-bold cursor-pointer truncate ${onlyAnomalies || statusFilter !== 'ALL' ? 'border-red-500/50 bg-red-500/12 text-red-300' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'}`}><option value="ALL">TT: Tất cả ({stats.ok})</option><option value="RUNNING">TT: Chạy ({stats.run})</option><option value="ERROR">TT: Lỗi ({stats.errOnly})</option><option value="BLOCKED">TT: Chặn ({stats.blkOnly})</option><option value="ANOMALIES">TT: Cảnh báo (!{stats.anomTotal})</option></select>
          </div>
          <select aria-label="Lọc theo AI (Desktop)" data-compact-touch="true" value={platFilter} onChange={(e) => setPlatFilter(e.target.value)} className="hidden sm:inline-block h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[10px] font-bold text-[var(--text-primary)] cursor-pointer" >{PLATFORMS.map((p) => { const cnt = stats.platCounts[p.key] || 0; return (<option key={p.key} value={p.key}>{p.key === 'ALL' ? `AI: Tất cả (${cnt})` : `${p.label} (${cnt})`}</option>); })}</select>
          <div className="hidden sm:inline-flex items-center gap-1">
            {([['ALL','Tất cả',stats.ok],['RUNNING','Chạy',stats.run],['ERROR','Lỗi',stats.errOnly],['BLOCKED','Chặn',stats.blkOnly]] as const).map(([stKey, lbl, cnt]) => { const active = statusFilter === stKey && !onlyAnomalies; return (<button key={stKey} type="button" data-compact-touch="true" onClick={() => { setOnlyAnomalies(false); setStatusFilter(stKey); }} className={`h-6 px-1.5 rounded font-mono-tech text-[10px] font-bold cursor-pointer whitespace-nowrap text-center ${active ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : stKey === 'ALL' ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-400' : cnt > 0 ? (stKey === 'RUNNING' ? 'border border-amber-500/40 bg-amber-500/10 text-amber-400' : 'border border-red-500/40 bg-red-500/10 text-red-400') : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'}`}>{lbl} {cnt}</button>); })}
            <button type="button" data-compact-touch="true" onClick={() => setOnlyAnomalies((v) => !v)} className={`h-6 px-1.5 rounded font-mono-tech text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${onlyAnomalies ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : stats.anomTotal > 0 ? 'border border-red-500/45 bg-red-500/10 text-red-400' : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'}`} title="Chỉ hiện các dòng có cảnh báo bất thường"><AlertTriangle className="w-3 h-3 shrink-0" /><span>!{stats.anomTotal}</span></button>
          </div>
          {workFilter !== 'ALL' && (<button type="button" data-compact-touch="true" onClick={() => setWorkFilter('ALL')} className="h-6 px-2 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"><span>TÁC VỤ: {shortId(workFilter, 12)}</span><X className="w-3 h-3" /></button>)}
          {chatFilter !== 'ALL' && (<button type="button" data-compact-touch="true" onClick={() => setChatFilter('ALL')} className="h-6 px-2 rounded bg-sky-500/20 border border-sky-500/50 text-sky-400 font-mono-tech text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"><span>PHIÊN: {shortId(chatFilter, 14)}</span><X className="w-3 h-3" /></button>)}
          <div className="inline-flex items-center gap-1 sm:ml-auto">
            {tabMode === 'FEED' && ([['z1','1.AI'],['z2','2.Định danh'],['z3','3.Thực thi']] as const).map(([zk, lbl]) => (<button key={zk} type="button" data-compact-touch="true" onClick={() => setZones((prev) => ({ ...prev, [zk]: !prev[zk] }))} className={`h-6 px-1.5 rounded border text-[10px] font-bold cursor-pointer ${zones[zk] ? 'border-sky-500/45 bg-sky-500/15 text-sky-400' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'}`}>{lbl}</button>))}
            <button type="button" data-compact-touch="true" onClick={() => setFiltersOpen((v) => !v)} className={`hidden lg:inline-flex h-6 px-2 rounded border font-mono-tech text-[10px] font-bold items-center gap-1 cursor-pointer ${filtersOpen || envFilter !== 'ALL' || actFilter !== 'ALL' || sinceDays > 0 ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`} title="Mở bộ lọc nâng cao (Môi trường, Hành động, Thời gian)"><SlidersHorizontal className="w-3 h-3" /><span>Bộ lọc</span>{(envFilter !== 'ALL' ? 1 : 0) + (actFilter !== 'ALL' ? 1 : 0) + (sinceDays > 0 ? 1 : 0) > 0 && (<span className="px-1 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[9px]">{(envFilter !== 'ALL' ? 1 : 0) + (actFilter !== 'ALL' ? 1 : 0) + (sinceDays > 0 ? 1 : 0)}</span>)}</button>
          </div>
        </div>

        {/* COLLAPSIBLE ADVANCED FILTERS DRAWER (ONLY WHEN EXPANDED) */}
        {filtersOpen && (
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
            <div className="grid grid-cols-3 lg:hidden gap-1.5">
              <button type="button" data-compact-touch="true" onClick={() => void handleToggleGate()} className={`h-6 px-2 rounded border font-mono-tech text-[10px] font-bold cursor-pointer ${gateMode === 'ARMED' ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 text-[var(--accent-kicker)]' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'}`}>CỔNG DUYỆT: {gateMode === 'ARMED' ? 'BẬT' : 'TẮT'}</button>
              <button type="button" data-compact-touch="true" onClick={() => void handleToggleLessons()} className={`h-6 px-2 rounded border font-mono-tech text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${lessonsOpen ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'}`}><BookOpen className="w-3 h-3" /><span>Bài học</span></button>
              <span className="h-6 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[10px] text-[var(--text-secondary)] inline-flex items-center gap-1"><Lock className="w-3 h-3" /><span>Khóa: {locksCount}</span></span>
              <button type="button" data-compact-touch="true" onClick={() => { const next = !paused; setPaused(next); setSseState(isSimulated ? 'SIMULATED' : next ? 'PAUSED' : 'LIVE'); }} className="h-6 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer">{paused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-amber-400" />}<span>{paused ? 'Tiếp tục' : 'Tạm dừng'}</span></button>
              <button type="button" data-compact-touch="true" onClick={handleExportCsv} className="h-6 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"><Download className="w-3 h-3" /><span>Xuất CSV</span></button>
              <a href="/traces/ui" target="_blank" rel="noopener noreferrer" className="h-6 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10px] font-semibold inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" /><span>Bản gốc</span></a>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="hidden md:flex md:flex-wrap items-center gap-1 w-auto">
                {PLATFORMS.map((p) => { const cnt = stats.platCounts[p.key] || 0; const active = platFilter === p.key; return (<button key={p.key} type="button" data-compact-touch="true" onClick={() => setPlatFilter(p.key)} className={`h-6 px-2 rounded font-mono-tech text-[10px] font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${active ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>{p.label} <span className="opacity-75">{cnt}</span></button>); })}
              </div>
              <div className="grid grid-cols-3 sm:flex items-center gap-1.5 w-full sm:w-auto sm:ml-auto">
                <select data-compact-touch="true" value={envFilter} onChange={(e) => setEnvFilter(e.target.value)} className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10.5px] text-[var(--text-primary)]"><option value="ALL">ENV: Tất cả</option>{envOptions.map((e) => (<option key={e} value={e}>{e}</option>))}</select>
                <select data-compact-touch="true" value={actFilter} onChange={(e) => setActFilter(e.target.value)} className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10.5px] text-[var(--text-primary)]"><option value="ALL">ACT: Tất cả</option>{actOptions.map((a) => (<option key={a} value={a}>{a}</option>))}</select>
                <select data-compact-touch="true" value={sinceDays} onChange={(e) => setSinceDays(Number(e.target.value))} className="h-6 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[10.5px] text-[var(--text-primary)]"><option value={0}>Thời gian: Tất cả</option><option value={1}>24 giờ qua</option><option value={3}>3 ngày</option><option value={7}>7 ngày</option></select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SIMULATION BANNER / NOTICE / APPROVALS / LESSONS */}
      {isSimulated && <SimulationModeBanner compact scopeLabel="Nhật ký Truy vết Thực thi (Live Trace)" />}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="shrink-0 px-3 py-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[11.5px] text-[var(--text-primary)]"
        >
          {notice}
        </div>
      )}

      <TenCoreCanaryPanel
        data={canaryData}
        focusedBlockId={focusedCanaryBlock}
        onClearFocus={() => {
          setFocusedCanaryBlock(null);
          try {
            sessionStorage.removeItem('ronsho_focus_canary_block');
          } catch {
            // ignore
          }
        }}
      />

      {pendingApprovals.length > 0 && (
        <div className="shrink-0 space-y-1.5">
          {pendingApprovals.map((p) => (
            <div
              key={p.trace_id}
              className="rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 text-[var(--accent-kicker)] shrink-0" />
                <span className="font-mono-tech font-bold truncate">
                  CHỜ DUYỆT: {p.tool_name} · {p.target_path || p.reason || 'high_risk'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleDecideApproval(p.trace_id, 'APPROVE')}
                  className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[10.5px] font-bold cursor-pointer"
                >
                  APPROVE
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecideApproval(p.trace_id, 'DENY')}
                  className="px-2.5 py-1 rounded bg-red-600 text-white text-[10.5px] font-bold cursor-pointer"
                >
                  DENY
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {lessonsOpen && (
        <div className="shrink-0 max-h-[180px] overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 space-y-1.5 text-[11px]">
          <div className="font-bold text-[var(--text-primary)]">
            Bài học Rút ra từ Thực thi (Operational Lessons · {lessons.length})
          </div>
          {lessons.length === 0 ? (
            <div className="text-[var(--text-muted)]">Chưa có ứng viên bài học mới.</div>
          ) : (
            lessons.map((l) => {
              const st = String(l.status || 'CANDIDATE').toUpperCase();
              return (
                <div
                  key={l.lesson_id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono-tech text-[9.5px] font-bold ${
                        st === 'PROMOTED'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {st}
                    </span>
                    <strong className="font-mono-tech text-[var(--accent-kicker)] shrink-0">
                      {l.tool_name} ({l.hit_count ?? 1}x)
                    </strong>
                    <span className="text-[var(--text-secondary)] truncate">
                      {l.suggested_rule || l.summary || l.lesson_id}
                    </span>
                  </div>
                  {st === 'CANDIDATE' && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleLessonAction(l.lesson_id, 'PROMOTE')}
                        className="px-2 py-0.5 rounded bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 font-mono-tech text-[10px] font-bold cursor-pointer"
                      >
                        PROMOTE
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleLessonAction(l.lesson_id, 'DISMISS')}
                        className="px-2 py-0.5 rounded bg-red-600/15 border border-red-500/40 text-red-400 font-mono-tech text-[10px] font-bold cursor-pointer"
                      >
                        DISMISS
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* CONTROL WORKLOAD (3 REVIEW MODES: WORK SPLIT / WORK GANTT / 3 LAYERS) vs 14-COLUMN TRACE TABLE */}
      {tabMode !== 'FEED' ? (
        <LiveTraceWorkloadHub
          items={filteredForOverall}
          reviewMode={tabMode}
          onChangeReviewMode={(m) => setTabMode(m)}
          workLookup={workLookup}
          selectedPlatform={platFilter}
          selectedWorkId={workFilter}
          selectedChatId={chatFilter}
          onSelectPlatform={(p) => setPlatFilter(p)}
          onSelectWork={(wid) => setWorkFilter(wid)}
          onSelectChat={(cid) => setChatFilter(cid)}
          onOpenFeedForWork={(wid) => {
            setWorkFilter(wid);
            setChatFilter('ALL');
            setTabMode('FEED');
          }}
          onOpenFeedForPlatform={(p) => {
            setPlatFilter(p);
            setChatFilter('ALL');
            setTabMode('FEED');
          }}
          onOpenFeedForChat={(plat, cid) => {
            setPlatFilter(plat);
            setChatFilter(cid);
            setTabMode('FEED');
          }}
          onInspectWork={(wid) => selectEntity({ type: 'WORK', id: wid }, true)}
          onCopy={handleCopy}
          onFlash={flash}
        />
      ) : (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead className="sticky top-0 z-10">
              {/* 3-ZONE GROUP HEADER ROW */}
              <tr className="font-mono-tech text-[9.5px] font-bold uppercase tracking-wider border-b border-[var(--border-hairline)]">
                {zones.z1 && (
                  <th colSpan={4} className="py-1 px-2.5 bg-sky-500/15 text-sky-400 border-r border-[var(--border-hairline)]">
                    1. Nền tảng &amp; Phiên AI
                  </th>
                )}
                {zones.z2 && (
                  <th colSpan={3} className="py-1 px-2 bg-amber-500/15 text-amber-400 border-r border-[var(--border-hairline)]">
                    2. Định danh &amp; Quyền hạn
                  </th>
                )}
                {zones.z3 && (
                  <th colSpan={7} className="py-1 px-2 bg-emerald-500/15 text-emerald-400">
                    3. Chi tiết Thực thi
                  </th>
                )}
              </tr>
              {/* 14 COLUMN HEADERS */}
              <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-strong)] text-[10px] font-mono-tech uppercase text-[var(--text-muted)]">
                {zones.z1 && (
                  <>
                    <th className="py-1.5 px-2.5">AI</th>
                    <th className="py-1.5 px-2">ENV</th>
                    <th className="py-1.5 px-2" title="Mã luồng hội thoại trên nền tảng AI hoặc phong bì MSG-* A2A">Thread / Msg ID</th>
                    <th className="py-1.5 px-2 border-r border-[var(--border-hairline)]">Chat Name</th>
                  </>
                )}
                {zones.z2 && (
                  <>
                    <th className="py-1.5 px-2" title="Mã phiên RON-SHO (AI-CHAT-* / UNBOUND) & Vai trò thực thi">Phiên / Vai trò</th>
                    <th className="py-1.5 px-2">Quyền</th>
                    <th className="py-1.5 px-2 border-r border-[var(--border-hairline)]">Tools</th>
                  </>
                )}
                {zones.z3 && (
                  <>
                    <th className="py-1.5 px-2">Status</th>
                    <th className="py-1.5 px-2">ACT</th>
                    <th className="py-1.5 px-2">Tool</th>
                    <th className="py-1.5 px-2">Target</th>
                    <th className="py-1.5 px-2">Work ID</th>
                    <th className="py-1.5 px-2 text-right">MS</th>
                    <th className="py-1.5 px-2.5 text-right">Giờ</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(1, colSpanTotal)} className="py-8 text-center text-[var(--text-muted)]">
                    Không có bản ghi phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filtered.map((it) => {
                  const plat = resolvePlatform(it);
                  const isOpen = expandedId === it.trace_id;
                  const stUp = String(it.status || 'OK').toUpperCase();
                  const ok = stUp.includes('SUCC') || stUp === 'OK';
                  const isErr = stUp.includes('ERR') || stUp.includes('BLOCK') || stUp.includes('DENY');
                  const stCls = isErr
                    ? 'bg-red-500/15 text-red-400 border-red-500/35'
                    : ok
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-400 border-amber-500/35';

                  const threadOrMsgId = it.platform_chat_id || '';
                  const sessionLabel = it.id_ai || 'UNBOUND';
                  const roleLabel = it.ronsho_actor || '';
                  const toolsArr = Array.isArray(it.allowed_tools) ? it.allowed_tools : [];
                  const toolsShort = toolsArr.length > 0 ? `${toolsArr.length} tools` : it.tools_used_count ? `${it.tools_used_count}` : '—';
                  const anoms = Array.isArray(it.anomalies) ? it.anomalies : [];
                  const hasErrAnom = anoms.some((a) => a.severity === 'ERR');
                  const isCol = collisions.has(it.trace_id);
                  const actUp = String(it.action_type || 'OPS').toUpperCase();
                  const tgt = extractTarget(it);

                  return (
                    <React.Fragment key={it.trace_id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : it.trace_id)}
                        className={`cursor-pointer transition-colors ${isOpen ? 'bg-[var(--bg-elevated)]/80' : 'hover:bg-[var(--bg-hover)]'}`}
                      >
                        {zones.z1 && (
                          <>
                            <td className="py-1.5 px-2.5 font-mono-tech font-bold text-sky-400 whitespace-nowrap">
                              {plat}
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] text-[var(--text-secondary)] whitespace-nowrap">
                              {String(it.env || 'CLI').toUpperCase()}
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] max-w-[120px] truncate" title={threadOrMsgId || 'Phiên CLI cục bộ không có Thread URL'}>
                              {threadOrMsgId ? (
                                <span className="text-[var(--text-secondary)]">{shortId(threadOrMsgId, 13)}</span>
                              ) : (
                                <span className="text-[var(--text-muted)]">—</span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 text-[var(--text-primary)] max-w-[155px] truncate border-r border-[var(--border-hairline)]">
                              {it.chat_name || it.platform_chat_title || '—'}
                            </td>
                          </>
                        )}
                        {zones.z2 && (
                          <>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] whitespace-nowrap" title={`${sessionLabel}${roleLabel ? ` · ${roleLabel}` : ''}`}>
                              <span className={sessionLabel === 'UNBOUND' ? 'text-[var(--text-muted)]' : 'text-amber-400 font-semibold'}>
                                {shortId(sessionLabel, 12)}
                              </span>
                              {roleLabel && (
                                <span className="ml-1 px-1 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[9px] text-[var(--text-secondary)]">
                                  {roleLabel.replace(/_EXEC$/, '')}
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] text-[var(--text-secondary)] whitespace-nowrap" title={it.authority || ''}>
                              {shortAuth(it.authority)}
                            </td>
                            <td
                              className="py-1.5 px-2 font-mono-tech text-[10px] text-[var(--text-muted)] whitespace-nowrap border-r border-[var(--border-hairline)]"
                              title={toolsArr.join(', ') || it.allowed_tools_summary || ''}
                            >
                              {toolsShort}
                            </td>
                          </>
                        )}
                        {zones.z3 && (
                          <>
                            <td className="py-1.5 px-2 whitespace-nowrap">
                              <span className={`px-1.5 py-0.5 rounded border font-mono-tech text-[9.5px] font-bold ${stCls}`}>
                                {it.status || 'OK'}
                              </span>
                              {anoms.length > 0 && (
                                <span
                                  title={anoms.map((a) => `${a.code}: ${a.detail || ''}`).join(' | ')}
                                  className={`ml-1 px-1 py-0.5 rounded border font-mono-tech text-[9px] font-bold ${
                                    hasErrAnom
                                      ? 'bg-red-500/20 text-red-400 border-red-500/45'
                                      : 'bg-amber-500/20 text-amber-400 border-amber-500/45'
                                  }`}
                                >
                                  !{anoms.length}
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => setActFilter((cur) => (cur === actUp ? 'ALL' : actUp))}
                                title="Bấm để lọc nhanh theo loại hành động"
                                className="px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] font-mono-tech text-[9.5px] font-bold text-[var(--accent-kicker)] cursor-pointer"
                              >
                                {actUp}
                              </button>
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech font-semibold text-[var(--text-primary)] max-w-[155px] truncate">
                              <span>{it.tool_name || '-'}</span>
                              {isCol && (
                                <span
                                  title="Đụng file với AI khác trong vòng 10 phút"
                                  className="ml-1 px-1 py-0.5 rounded bg-amber-500 text-black font-mono-tech text-[8.5px] font-extrabold"
                                >
                                  COL
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] text-[var(--text-secondary)] max-w-[170px] truncate" title={tgt}>
                              {tgt || '—'}
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              {it.work_id ? (
                                <button
                                  type="button"
                                  onClick={() => setWorkFilter((cur) => (cur === it.work_id ? 'ALL' : it.work_id!))}
                                  title={`Bấm để lọc Job ${it.work_id}`}
                                  className="text-sky-400 hover:underline cursor-pointer"
                                >
                                  {shortId(it.work_id, 12)}
                                </button>
                              ) : (
                                <span className="text-[var(--text-muted)]">—</span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 font-mono-tech text-[10px] text-[var(--text-muted)] text-right whitespace-nowrap">
                              {it.duration_ms != null ? `${Math.round(it.duration_ms)}ms` : '—'}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono-tech text-[10px] text-[var(--text-muted)] text-right whitespace-nowrap">
                              {fmtTime(it.started_at)}
                            </td>
                          </>
                        )}
                      </tr>

                      {isOpen && (
                        <tr className="bg-[var(--bg-canvas)]">
                          <td colSpan={Math.max(1, colSpanTotal)} className="p-3">
                            <LiveTraceDetailDrawer
                              item={it}
                              zones={{ z1: true, z2: true, z3: true }}
                              onCopy={handleCopy}
                              onFilterWork={(wid) => setWorkFilter((cur) => (cur === wid ? 'ALL' : wid))}
                              onInspectWork={(wid) => selectEntity({ type: 'WORK', id: wid }, true)}
                              onRollback={(tid) => void handleRollback(tid)}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGER BAR: LOAD MORE (+150 / +500) */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 font-mono-tech text-[10.5px]">
          <span className="text-[var(--text-muted)]">
            Đang hiện <strong className="text-[var(--text-primary)]">{filtered.length}</strong> dòng (đã nạp{' '}
            <strong className="text-[var(--text-primary)]">{items.length}</strong> /{' '}
            <strong className="text-[var(--text-primary)]">{Math.max(totalInDb, items.length)}</strong> bản ghi trong AIOS.db)
          </span>
          <div className="flex items-center gap-1.5">
            {loadingMore ? (
              <span className="text-[var(--accent-kicker)]">Đang tải thêm từ AIOS.db...</span>
            ) : hasMore || remainingInDb > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => void handleLoadMore(150)}
                  className="h-6 px-2.5 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-bold cursor-pointer"
                >
                  TẢI THÊM (+150)
                </button>
                <button
                  type="button"
                  onClick={() => void handleLoadMore(500)}
                  className="h-6 px-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold cursor-pointer"
                >
                  TẢI +500 (CÒN {remainingInDb})
                </button>
              </>
            ) : (
              <span className="px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-emerald-400">
                ✓ ĐÃ NẠP HẾT LỊCH SỬ
              </span>
            )}
          </div>
        </div>
      </div>
      )}
    </section>
  );
};
