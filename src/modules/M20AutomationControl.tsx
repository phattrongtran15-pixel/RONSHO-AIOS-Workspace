import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { SystemThreeBandPage, type KpiCardItem } from '../components/system/SystemThreeBandPage';
import { formatNullableRatio, stateBadgeClass, stateLabelVi, type AutomationSnapshotPayload, type SheetTab } from '../components/automation/automationTypes';
import { WorkerCenterPanel } from '../components/automation/WorkerCenterPanel';
import { AutomationDetailSheets } from '../components/automation/AutomationDetailSheets';
import { Gen3LiveAutomationPanel } from '../components/gen3/Gen3LiveAutomationPanel';

type ExtendedSheetTab = SheetTab | 'GEN3_LIVE';
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  RECHARTS_LABEL_STYLE,
  RECHARTS_TOOLTIP_CONTENT_STYLE,
  RECHARTS_TOOLTIP_ITEM_STYLE,
  RECHARTS_TOOLTIP_LABEL_STYLE,
  RECHARTS_Y_TICK,
  buildAutomationLayerChartData,
} from '../utils/rechartsTheme';
export const M20AutomationControl: React.FC = () => {
  const [data, setData] = useState<AutomationSnapshotPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStaticFallback, setIsStaticFallback] = useState(false);
  const [activeTab, setActiveTab] = useState<ExtendedSheetTab>('GEN3_LIVE');
  const [gen3Auto, setGen3Auto] = useState<{
    total: number;
    auto: number;
    manual: number;
    pct: number;
    light?: string;
  } | null>(null);
  const [triggerFilter, setTriggerFilter] = useState<string>('ALL');
  const [routeQuery, setRouteQuery] = useState('');
  const loadSnapshot = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    const loadGen3Live = async () => {
      try {
        const r = await fetch('/a2a/automations/live-status', { cache: 'no-store' });
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) return;
        const j = (await r.json()) as {
          total_flows_count?: number;
          auto_flows_count?: number;
          manual_flows_count?: number;
          automation_pct?: number;
          overall_light?: string;
        };
        if (typeof j.total_flows_count === 'number' && typeof j.automation_pct === 'number') {
          setGen3Auto({
            total: j.total_flows_count,
            auto: j.auto_flows_count ?? 0,
            manual: j.manual_flows_count ?? 0,
            pct: j.automation_pct,
            light: j.overall_light,
          });
        }
      } catch {
        /* graceful fallback */
      }
    };
    void loadGen3Live();
    try {
      const url = forceRefresh ? '/api/system/automation-control?refresh=1' : '/api/system/automation-control';
      const resp = await fetch(url);
      const ct = resp.headers.get('content-type') || '';
      if (resp.ok && ct.includes('application/json')) {
        const json = (await resp.json()) as AutomationSnapshotPayload & { error?: string };
        if (json.ok === false) throw new Error(json.error || 'API returned error');
        setData(json); setIsStaticFallback(false); return;
      }
      const fbResp = await fetch(`/automation_control_latest.json?t=${Date.now()}`);
      if (!fbResp.ok) throw new Error(`HTTP ${resp.status} (API offline & fallback missing)`);
      setData((await fbResp.json()) as AutomationSnapshotPayload); setIsStaticFallback(true);
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); } finally { setLoading(false); setRefreshing(false); }
  }, []);
  useEffect(() => { void loadSnapshot(false); }, [loadSnapshot]);
  const workerCenter = data?.worker_center ?? data?.db_controls?.worker_center ?? null;
  const filteredRoutes = useMemo(() => {
    const routes = data?.routes ?? []; const q = routeQuery.trim().toLowerCase();
    return routes.filter((r) => (triggerFilter === 'ALL' || r.trigger_code === triggerFilter) && (!q || r.route_code.toLowerCase().includes(q) || r.name_vi.toLowerCase().includes(q) || r.owner_block.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q)));
  }, [data?.routes, triggerFilter, routeQuery]);
  const hotspots = useMemo(() => {
    if (!data) return [];
    const items: { id: string; level: 'WARN' | 'ERR'; title: string; detail: string }[] = [];
    for (const w of workerCenter?.workers ?? []) { if (w.status === 'DEGRADED' || w.status === 'QUERY_ERROR') items.push({ id: `wk-${w.worker_id}-${w.work_id}`, level: w.status === 'QUERY_ERROR' ? 'ERR' : 'WARN', title: `Worker cần chú ý: ${w.worker_id}`, detail: w.error_detail || w.evidence }); }
    if (workerCenter?.status === 'QUERY_ERROR') items.push({ id: 'wc-qerr', level: 'ERR', title: 'Lỗi truy vấn bảng Worker Center trong AIOS.db', detail: workerCenter.query_error || 'QUERY_ERROR' });
    for (const t of data.windows_tasks) {
      if (t.State === 'ERROR' || t.TaskName === 'QUERY_ERROR') items.push({ id: `qerr-${t.TaskName}`, level: 'ERR', title: 'Lỗi truy vấn Windows Task Scheduler', detail: t.error || 'QUERY_ERROR' });
      else if (t.State === 'Disabled') items.push({ id: `dis-${t.TaskName}`, level: 'WARN', title: `Windows Task đang tắt: ${t.TaskName}`, detail: `Lần chạy cuối: ${t.LastRun || 'Chưa ghi nhận'} · Mã: ${t.LastResult}` });
      else if (t.LastResult !== 0 && t.LastResult !== 267009) items.push({ id: `err-${t.TaskName}`, level: 'ERR', title: `Windows Task trả mã lỗi ${t.LastResult}: ${t.TaskName}`, detail: `Trạng thái: ${t.State} · Lần chạy cuối: ${t.LastRun || 'N/A'}` });
    }
    for (const d of data.daemons) { if (d.status !== 'ONLINE') items.push({ id: `dmn-${d.id}`, level: 'ERR', title: `Dịch vụ cổng :${d.port} đang OFFLINE (${d.name})`, detail: d.detail }); }
    for (const h of data.hooks) { if (!h.script_exists) items.push({ id: `hk-${h.station}-${h.script_path}`, level: 'ERR', title: `Thiếu script Hook ${h.station}`, detail: h.script_path || h.command }); }
    return items;
  }, [data, workerCenter]);
  const s = data?.summary;
  const wcSt = workerCenter?.status ?? s?.workers_status ?? 'NO_DATA';
  const kpis: KpiCardItem[] = [
    {
      label: 'Tự động hóa thật (CP-2.6)',
      value: gen3Auto ? `${gen3Auto.pct.toFixed(1)}%` : '—',
      hint: gen3Auto ? `${gen3Auto.auto} AUTO · ${gen3Auto.manual} MANUAL (${gen3Auto.total} luồng)` : 'Đang tải :8001...',
      tone: !gen3Auto ? 'neutral' : gen3Auto.light === 'RED' ? 'critical' : gen3Auto.light === 'YELLOW' ? 'warning' : 'nominal',
      onClick: () => setActiveTab('GEN3_LIVE'),
      active: activeTab === 'GEN3_LIVE',
    },
    { label: 'Trung tâm Worker (WK)', value: formatNullableRatio(s?.workers_active, s?.workers_total, wcSt), hint: s?.heartbeats_total != null ? `${s.heartbeats_total} nhịp tim · ${s.durable_flows_total ?? 0} luồng B10` : stateLabelVi(wcSt), tone: wcSt === 'OK' ? 'nominal' : wcSt === 'QUERY_ERROR' ? 'critical' : wcSt === 'DEGRADED' ? 'warning' : 'neutral', onClick: () => setActiveTab('WORKERS'), active: activeTab === 'WORKERS' },
    { label: 'Hook 5 Trạm 0-Token (HK)', value: s ? `${s.hooks_verified}/${s.hooks_total}` : '—', hint: 'Chặn & nạp ngữ cảnh tự động', tone: s && s.hooks_verified === s.hooks_total ? 'nominal' : 'critical', onClick: () => setActiveTab('HOOKS'), active: activeTab === 'HOOKS' },
    { label: 'Lịch Windows (CR)', value: formatNullableRatio(s?.windows_tasks_ready, s?.windows_tasks_total, s?.windows_tasks_status), hint: s?.windows_tasks_status === 'QUERY_ERROR' ? 'Lỗi truy vấn ScheduledTask' : s ? `${s.windows_tasks_disabled ?? 0} Disabled · ${s.windows_tasks_error ?? 0} lỗi` : 'Đang tải...', tone: s?.windows_tasks_status === 'QUERY_ERROR' ? 'critical' : s && ((s.windows_tasks_disabled ?? 0) > 0 || (s.windows_tasks_error ?? 0) > 0) ? 'warning' : 'nominal', onClick: () => setActiveTab('WINDOWS'), active: activeTab === 'WINDOWS' },
    { label: 'Dịch vụ & Tuyến SSOT', value: s ? `${s.daemons_online}/${s.daemons_total} LIVE` : '—', hint: s ? `${s.active_routes}/${s.total_routes} tuyến · ${s.verification_total ?? 0} biên lai GP-07` : 'Đang tải...', tone: s && s.daemons_online === s.daemons_total ? 'nominal' : 'warning', onClick: () => setActiveTab('ROUTES'), active: activeTab === 'ROUTES' },
  ];
  const layerChartData = useMemo(
    () => buildAutomationLayerChartData(data?.layers ?? []),
    [data?.layers]
  );
  const showWorkers = activeTab === 'ALL' || activeTab === 'WORKERS';
  const showHooks = activeTab === 'ALL' || activeTab === 'HOOKS';
  const showWindows = activeTab === 'ALL' || activeTab === 'WINDOWS';
  const showRoutes = activeTab === 'ALL' || activeTab === 'ROUTES';
  const showGuards = activeTab === 'ALL' || activeTab === 'GUARDS';
  return (
    <SystemThreeBandPage
      testId='module-m20-automation-control'
      code='SYS-08'
      topModel='System Control'
      title='Automation & Worker'
      subtitle='Giám sát 6 lớp: Worker, Hook 5 trạm, Lịch Windows, Dịch vụ và Tuyến.'
      headerActions={<div className='flex items-center gap-2'>{s?.overall_health && <span className={`px-2 py-0.5 rounded border font-mono-tech text-[10.5px] font-bold ${stateBadgeClass(s.overall_health)}`}>{s.overall_health}</span>}{data?.generated_at_utc && <span className='hidden sm:inline font-mono-tech text-[11px] text-[var(--rs-text-muted)]'>UTC {data.generated_at_utc.replace('T', ' ').replace('+00:00', '')}</span>}<button type='button' onClick={() => void loadSnapshot(true)} disabled={refreshing || loading} className='h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60'><RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /><span>Làm mới</span></button></div>}
      kpis={kpis}
      radarChart={
        <div className='space-y-3'>
          {isStaticFallback && (
            <div className='rounded-lg border border-[var(--border-hairline)] bg-[var(--status-warn-bg)] px-4 py-2.5 text-[12.5px] text-[var(--status-warn)] flex items-center gap-2'>
              <Clock className='w-4 h-4 shrink-0' />
              <span>Đang hiển thị bản chụp mới nhất — bấm Làm mới hoặc kiểm tra API cổng :3000.</span>
            </div>
          )}
          {error && (
            <div className='rounded-lg border border-[var(--border-hairline)] bg-[var(--status-danger-bg)] px-4 py-3 text-[13px] text-[var(--status-danger)] flex items-center gap-2'>
              <AlertTriangle className='w-4 h-4 shrink-0' />
              <span>Không lấy được dữ liệu Automation sống: {error}</span>
            </div>
          )}
          {layerChartData.length > 0 && (
            <div
              data-testid='m20-automation-layer-chart'
              className='rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2'
            >
              <div className='flex flex-wrap items-center justify-between gap-2 text-[11.5px]'>
                <strong className='text-[var(--text-primary)]'>
                  Biểu đồ 6 Lớp Kích hoạt Sống (Hoạt động vs Còn lại)
                </strong>
                <div className='flex items-center gap-3 text-[10.5px] text-[var(--text-muted)]'>
                  <span className='inline-flex items-center gap-1'>
                    <span className='w-2 h-2 rounded-sm bg-emerald-500' />
                    Đang chạy / Đạt
                  </span>
                  <span className='inline-flex items-center gap-1'>
                    <span className='w-2 h-2 rounded-sm bg-slate-500/45' />
                    Tắt / Chưa kích hoạt
                  </span>
                </div>
              </div>
              <div className='h-[155px] w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <ComposedChart data={layerChartData} margin={{ top: 20, right: 12, left: -18, bottom: 2 }}>
                    <CartesianGrid strokeDasharray='3 3' vertical={false} stroke={RECHARTS_GRID_STROKE} />
                    <XAxis
                      dataKey='label'
                      tick={RECHARTS_AXIS_TICK}
                      axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                      tickLine={false}
                      interval={0}
                    />
                    <YAxis tick={RECHARTS_Y_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: 'var(--bg-hover)' }}
                      contentStyle={RECHARTS_TOOLTIP_CONTENT_STYLE}
                      labelStyle={RECHARTS_TOOLTIP_LABEL_STYLE}
                      itemStyle={RECHARTS_TOOLTIP_ITEM_STYLE}
                    />
                    <Bar dataKey='active' stackId='layer' name='Hoạt động' maxBarSize={48}>
                      {layerChartData.map((entry) => (
                        <Cell key={entry.code} fill={entry.fill} />
                      ))}
                    </Bar>
                    <Bar
                      dataKey='inactive'
                      stackId='layer'
                      name='Chưa kích hoạt'
                      fill='rgba(148, 163, 184, 0.35)'
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    />
                    <Line
                      type='monotone'
                      dataKey='total'
                      stroke='none'
                      dot={false}
                      activeDot={false}
                      isAnimationActive={false}
                      legendType='none'
                      tooltipType='none'
                    >
                      <LabelList
                        dataKey='total'
                        position='top'
                        offset={6}
                        formatter={(v: unknown) => (Number(v) > 0 ? String(v) : '')}
                        style={RECHARTS_LABEL_STYLE}
                      />
                    </Line>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          {loading && !data && (
            <div className='py-6 text-center text-[13px] text-[var(--rs-text-muted)]'>
              Đang quét Worker Center, Hooks, Windows Tasks và AIOS.db...
            </div>
          )}
        </div>
      }
      reviewTitle='Điểm nóng Automation & Worker Center'
      reviewCount={hotspots.length}
      reviewEmptyText='Tất cả lớp Automation và Worker Center đều hoạt động ổn định.'
      reviewContent={<div className='space-y-2'>{hotspots.map((h) => (<div key={h.id} className='rounded-lg border border-[var(--rs-border)] bg-[var(--rs-canvas)] px-3 py-2 flex items-start justify-between gap-3'><div className='min-w-0'><div className='flex items-center gap-2'><span className={`px-1.5 py-0.5 rounded border font-mono-tech text-[10px] font-bold ${h.level === 'ERR' ? stateBadgeClass('ERROR') : stateBadgeClass('DEGRADED')}`}>{h.level}</span><span className='text-[13px] font-semibold text-[var(--rs-text)]'>{h.title}</span></div><p className='text-[12px] text-[var(--rs-text-muted)] mt-0.5'>{h.detail}</p></div></div>))}</div>}
      detailTitle='Bảng Kiểm Soát Chi Tiết (Worker Center & Live Sheet)'
      detailActions={
        <div
          role='tablist'
          aria-label='Chọn bảng chi tiết Automation'
          className='flex items-center gap-1 overflow-x-auto whitespace-nowrap max-w-full'
        >
          {(
            [
              ['GEN3_LIVE', `Sổ Automation Sống (${gen3Auto?.total ?? '—'})`],
              ['WORKERS', `Worker Center (${workerCenter?.workers.length ?? 0})`],
              ['HOOKS', 'Hook 5 Trạm'],
              ['WINDOWS', 'Lịch Windows'],
              ['ROUTES', `Tuyến (${filteredRoutes.length})`],
              ['GUARDS', 'Chốt & GP-07'],
              ['ALL', 'Tất cả'],
            ] as [ExtendedSheetTab, string][]
          ).map(([id, lbl]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type='button'
                role='tab'
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`relative px-3 pb-2.5 pt-1 text-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                }`}
              >
                {lbl}
                {active && (
                  <span
                    aria-hidden='true'
                    className='absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[var(--accent-primary)]'
                  />
                )}
              </button>
            );
          })}
        </div>
      }
      detailContent={<div className='space-y-6'>{(activeTab === 'GEN3_LIVE' || activeTab === 'ALL') && <Gen3LiveAutomationPanel />}{showWorkers && <WorkerCenterPanel workerCenter={workerCenter} />}<AutomationDetailSheets data={data} showHooks={showHooks} showWindows={showWindows} showRoutes={showRoutes} showGuards={showGuards} filteredRoutes={filteredRoutes} triggerFilter={triggerFilter} setTriggerFilter={setTriggerFilter} routeQuery={routeQuery} setRouteQuery={setRouteQuery} /></div>}
    />
  );
};
