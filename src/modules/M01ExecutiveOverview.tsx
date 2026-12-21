import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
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
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Layers,
  MessageSquareText,
  RefreshCw,
} from 'lucide-react';
import { RSIcon } from '../components/icons/RSIcon';
import { useControlCenter } from '../state/ControlCenterContext';
import { useAiosAdapter } from '../state/AiosAdapterContext';
import { useA2AProtocol } from '../state/A2AProtocolContext';
import { useUnifiedSplit } from '../state/UnifiedSplitContext';
import { useRuntimeMode } from '../lib/runtimeAdapter';
import { ExecutiveThreeQuestionsPanel } from '../components/system/ExecutiveThreeQuestionsPanel';
import {
  buildExecutiveThreeQuestions,
  computeExecutiveWorkSplit,
  normalizeWorkState,
} from '../components/system/executiveReportModel';
import { formatNullableRatio, type AutomationSnapshotPayload } from '../components/automation/automationTypes';
import { REAL_SNAPSHOT_MODELS_43 } from '../fixtures/realSnapshot';
import {
  SIGNAL_SPECS,
  WAVE_4_5_MILESTONES,
  evaluateSystemSignal,
  type ExecutiveDomainFilter,
  type SignalSeverity,
} from '../utils/unifiedShellLogic';
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  RECHARTS_LABEL_STYLE,
  RECHARTS_TOOLTIP_CONTENT_STYLE,
  RECHARTS_TOOLTIP_ITEM_STYLE,
  RECHARTS_TOOLTIP_LABEL_STYLE,
  RECHARTS_Y_TICK,
  buildFolderChartSeries,
} from '../utils/rechartsTheme';
import type { ModuleId } from '../types/controlCenter';
import type { UnifiedAssetCatalogPayload } from '../components/assets/unifiedAssetTypes';

interface PulseCardItem {
  id: ModuleId;
  code: string;
  domain: Exclude<ExecutiveDomainFilter, 'ALL'>;
  title: string;
  metric: string;
  detail: string;
  status: string;
  severity: SignalSeverity;
}

const CLOSED_DECISION_STATES = new Set([
  'DECIDED',
  'APPROVED',
  'REJECTED',
  'ACCEPTED',
  'CLOSED',
  'DONE',
]);

const DOMAIN_FILTER_OPTIONS: { id: ExecutiveDomainFilter; label: string; short: string }[] = [
  { id: 'ALL', label: 'Tất cả 3 Thư mục', short: 'Tất cả' },
  { id: 'SYSTEM_CONTROL', label: 'System Control', short: 'System' },
  { id: 'AI_SPACE', label: 'Workspace AI', short: 'AI' },
  { id: 'MORE', label: 'More', short: 'More' },
];

export const M01ExecutiveOverview: React.FC = () => {
  const { snapshot, navigate, selectEntity, refreshSnapshot, isRefreshing } = useControlCenter();
  const { diagnosticReport } = useAiosAdapter();
  const { dataset: a2a } = useA2AProtocol();
  const split = useUnifiedSplit();
  const isSplitDocked = split.open && split.presentationMode === 'split';
  const runtime = useRuntimeMode();

  const [domainFilter, setDomainFilter] = useState<ExecutiveDomainFilter>('ALL');
  const [assetCatalog, setAssetCatalog] = useState<UnifiedAssetCatalogPayload | null>(null);
  const [autoData, setAutoData] = useState<AutomationSnapshotPayload | null>(null);
  const [gen3Pulse, setGen3Pulse] = useState<{
    autoPct: number | null;
    autoCount: number | null;
    manualCount: number | null;
    circuitGreen: number | null;
    circuitTotal: number | null;
    circuitRed: number | null;
    sys08Cards: number | null;
  }>({
    autoPct: null,
    autoCount: null,
    manualCount: null,
    circuitGreen: null,
    circuitTotal: null,
    circuitRed: null,
    sys08Cards: null,
  });
  const [syncingExtra, setSyncingExtra] = useState(false);

  const loadUnifiedSignals = useCallback(async () => {
    setSyncingExtra(true);
    try {
      const fetchAuto = async (): Promise<AutomationSnapshotPayload | null> => {
        if (runtime.mode === 'LOCAL_LIVE') {
          try {
            const r = await fetch('/api/system/automation-control');
            const ct = r.headers.get('content-type') || '';
            if (r.ok && ct.includes('application/json')) {
              const j = (await r.json()) as AutomationSnapshotPayload & { ok?: boolean };
              if (j && j.ok !== false && j.summary) return j;
            }
          } catch {
            // Fall through to local static snapshot below
          }
        }
        const fb = await fetch(`/automation_control_latest.json?t=${Date.now()}`, {
          cache: 'no-store',
        });
        return fb.ok ? ((await fb.json()) as AutomationSnapshotPayload) : null;
      };

      const fetchJsonSafe = async <T,>(url: string): Promise<T | null> => {
        try {
          const r = await fetch(url, { cache: 'no-store' });
          const ct = r.headers.get('content-type') || '';
          if (!r.ok || !ct.includes('application/json')) return null;
          return (await r.json()) as T;
        } catch {
          return null;
        }
      };

      const [assetRes, autoRes, gen3AutoRes, matrixRes, sys08Res] = await Promise.allSettled([
        fetch(`/unified_asset_catalog.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) =>
          r.ok ? (r.json() as Promise<UnifiedAssetCatalogPayload>) : null
        ),
        fetchAuto(),
        fetchJsonSafe<{
          automation_pct?: number | null;
          auto_flows_count?: number | null;
          manual_flows_count?: number | null;
        }>('/a2a/automations/live-status'),
        fetchJsonSafe<{
          total_cells?: number | null;
          counts?: Record<string, number>;
        }>('/a2a/circuit-panel/matrix'),
        fetchJsonSafe<{
          parents_count?: number | null;
          parents?: unknown[];
        }>('/a2a/sys08/cards'),
      ]);
      if (assetRes.status === 'fulfilled' && assetRes.value?.ok) setAssetCatalog(assetRes.value);
      if (autoRes.status === 'fulfilled' && autoRes.value?.summary) setAutoData(autoRes.value);
      const gAuto = gen3AutoRes.status === 'fulfilled' ? gen3AutoRes.value : null;
      const gMat = matrixRes.status === 'fulfilled' ? matrixRes.value : null;
      const gSys08 = sys08Res.status === 'fulfilled' ? sys08Res.value : null;
      setGen3Pulse({
        autoPct: typeof gAuto?.automation_pct === 'number' ? gAuto.automation_pct : null,
        autoCount: typeof gAuto?.auto_flows_count === 'number' ? gAuto.auto_flows_count : null,
        manualCount: typeof gAuto?.manual_flows_count === 'number' ? gAuto.manual_flows_count : null,
        circuitGreen: typeof gMat?.counts?.GREEN === 'number' ? gMat.counts.GREEN : null,
        circuitTotal: typeof gMat?.total_cells === 'number' ? gMat.total_cells : null,
        circuitRed: typeof gMat?.counts?.RED === 'number' ? gMat.counts.RED : null,
        sys08Cards:
          typeof gSys08?.parents_count === 'number'
            ? gSys08.parents_count
            : Array.isArray(gSys08?.parents)
              ? gSys08.parents.length
              : null,
      });
    } finally {
      setSyncingExtra(false);
    }
  }, [runtime.mode]);

  useEffect(() => {
    void loadUnifiedSignals();
  }, [loadUnifiedSignals]);

  const handleFullSync = async () => {
    await Promise.allSettled([refreshSnapshot(), loadUnifiedSignals()]);
  };

  const p0Gaps = useMemo(
    () => snapshot.gaps.filter((g) => g.severity === 'P0'),
    [snapshot.gaps]
  );
  const openP0Decisions = useMemo(
    () =>
      snapshot.decisions.filter(
        (d) =>
          d.priority === 'P0' &&
          !CLOSED_DECISION_STATES.has(
            String((d as unknown as { status?: string }).status || '').toUpperCase()
          )
      ),
    [snapshot.decisions]
  );

  const onlineServices = useMemo(
    () => snapshot.services.filter((s) => s.semanticStatus === 'ONLINE').length,
    [snapshot.services]
  );
  const degradedServices = useMemo(
    () =>
      snapshot.services.filter(
        (s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'ERROR_404'
      ).length,
    [snapshot.services]
  );
  const driftedBlocks = useMemo(
    () => snapshot.blocks.filter((b) => b.comparison === 'DRIFT' || !b.boxContractPresent).length,
    [snapshot.blocks]
  );
  const matchedBlocks = snapshot.blocks.length - driftedBlocks;

  const assetSummary = assetCatalog?.summary ?? null;
  const autoSummary = autoData?.summary ?? null;
  const misplacedAssets = assetSummary?.placement_counts?.MISPLACED_RECOMMEND_MOVE ?? 0;

  const workSplit = useMemo(
    () => computeExecutiveWorkSplit(snapshot, autoData),
    [snapshot, autoData]
  );
  const activeWorksSet = useMemo(
    () =>
      new Set(
        snapshot.works
          .filter((w) =>
            ['IN_PROCESS', 'IN_PROGRESS', 'RUNNING'].includes(
              normalizeWorkState(w.rawState ?? w.state)
            )
          )
          .map((w) => w.id)
      ),
    [snapshot.works]
  );
  const runningActors = useMemo(
    () =>
      new Set(
        snapshot.sessions
          .filter(
            (s) =>
              s.status === 'ONLINE' &&
              s.workId &&
              activeWorksSet.has(s.workId) &&
              s.actorId &&
              s.actorId !== 'UNKNOWN'
          )
          .map((s) => s.actorId)
      ),
    [snapshot.sessions, activeWorksSet]
  );
  const onlineSessionsCount = useMemo(
    () => snapshot.sessions.filter((s) => s.status === 'ONLINE').length,
    [snapshot.sessions]
  );

  const infraIssues = degradedServices + diagnosticReport.sick_count + a2a.dlq.length;
  const signalEval = useMemo(
    () =>
      evaluateSystemSignal({
        degradedServices,
        sickDiagnostics: diagnosticReport.sick_count,
        a2aDlqCount: a2a.dlq.length,
        blockedWorks: workSplit.blockedCount,
        openP0Decisions: openP0Decisions.length,
        misplacedAssets,
      }),
    [
      degradedServices,
      diagnosticReport.sick_count,
      a2a.dlq.length,
      workSplit.blockedCount,
      openP0Decisions.length,
      misplacedAssets,
    ]
  );
  const activeSignalSpec = SIGNAL_SPECS[signalEval.severity];

  const waveAvgPct = useMemo(() => {
    const sum = WAVE_4_5_MILESTONES.reduce((acc, w) => acc + w.progressPct, 0);
    return Math.round(sum / WAVE_4_5_MILESTONES.length);
  }, []);

  const signalChart = useMemo(
    () => [
      {
        key: 'online',
        name: 'Cổng chạy',
        count: onlineServices,
        color: SIGNAL_SPECS.nominal.hex,
        prompt: `Kiểm tra trạng thái ${onlineServices}/${snapshot.services.length} cổng đang hoạt động và xác nhận không có dịch vụ suy giảm.`,
      },
      {
        key: 'degraded',
        name: 'Cổng lỗi',
        count: degradedServices,
        color: SIGNAL_SPECS.critical.hex,
        prompt: `Phân tích ${degradedServices} cổng lỗi/suy giảm và đề xuất phương án khắc phục ưu tiên.`,
      },
      {
        key: 'p0dec',
        name: 'Chờ duyệt T4',
        count: openP0Decisions.length,
        color: SIGNAL_SPECS.warning.hex,
        prompt: `Tóm tắt ${openP0Decisions.length} quyết định P0 đang chờ phê duyệt T4 và khuyến nghị thứ tự xử lý.`,
      },
      {
        key: 'p0gap',
        name: 'Lỗ hổng P0',
        count: p0Gaps.length,
        color: SIGNAL_SPECS.critical.hex,
        prompt: `Liệt kê ${p0Gaps.length} lỗ hổng P0 cần vá gấp và liên hệ ảnh hưởng tới 3 Miền.`,
      },
      {
        key: 'a2a',
        name: 'Lỗi A2A',
        count: a2a.dlq.length,
        color: a2a.dlq.length > 0 ? SIGNAL_SPECS.warning.hex : SIGNAL_SPECS.nominal.hex,
        prompt: `Kiểm tra ${a2a.dlq.length} thông điệp lỗi A2A DLQ trong hàng đợi giao tiếp tác nhân.`,
      },
    ],
    [
      onlineServices,
      snapshot.services.length,
      degradedServices,
      openP0Decisions.length,
      p0Gaps.length,
      a2a.dlq.length,
    ]
  );

  const domainChartData = useMemo(
    () => buildFolderChartSeries(domainFilter),
    [domainFilter]
  );

  const threeQuestions = useMemo(
    () =>
      buildExecutiveThreeQuestions({
        snapshot,
        autoData,
        workSplit,
        degradedServices,
        sickDiagnostics: diagnosticReport.sick_count,
        a2aDlqCount: a2a.dlq.length,
        misplacedAssets,
        runningActorsCount: runningActors.size,
      }),
    [
      snapshot,
      autoData,
      workSplit,
      degradedServices,
      diagnosticReport.sick_count,
      a2a.dlq.length,
      misplacedAssets,
      runningActors.size,
    ]
  );

  const highlights = useMemo(
    () =>
      [
        ...openP0Decisions.map((d) => ({
          id: `dec-${d.id}`,
          severity: 'warning' as SignalSeverity,
          badge: 'CHỜ DUYỆT T4 · P0',
          title: d.mission,
          summary: d.problem,
          aiPrompt: `Phân tích quyết định P0 "${d.mission}" (${d.problem}). Nêu rõ rủi ro, phương án khuyến nghị và bước phê duyệt tiếp theo cho anh Ron.`,
          onInspect: () => selectEntity({ type: 'DECISION', id: d.id }, true),
          onJump: () => navigate('M03_WORK'),
        })),
        ...p0Gaps.map((g) => ({
          id: `gap-${g.id}`,
          severity: 'critical' as SignalSeverity,
          badge: 'LỖ HỔNG HỆ THỐNG · P0',
          title: g.title,
          summary: g.summary,
          aiPrompt: `Chẩn đoán lỗ hổng P0 "${g.title}" (${g.summary}). Đề xuất kế hoạch khắc phục nhanh và kiểm tra ảnh hưởng liên miền.`,
          onInspect: () => selectEntity({ type: 'GAP', id: g.id }, true),
          onJump: () => navigate('M16_SELF_HEALTH'),
        })),
      ].slice(0, 6),
    [openP0Decisions, p0Gaps, selectEntity, navigate]
  );

  const wkRatio = formatNullableRatio(
    autoSummary?.workers_active,
    autoSummary?.workers_total,
    autoSummary?.workers_status
  );

  const kpiCards = useMemo(
    () => [
      {
        id: 'kpi-work',
        domain: 'SYSTEM_CONTROL' as const,
        label: 'Công việc Hiệu lực (T4)',
        value: workSplit.activeValid.toLocaleString('vi-VN'),
        severity: (workSplit.blockedCount > 0
          ? 'critical'
          : workSplit.needsRonCount > 0
            ? 'warning'
            : 'nominal') as SignalSeverity,
        hint: `${workSplit.blockedCount} bị chặn · ${workSplit.needsRonCount} chờ T4 · ${workSplit.openVerifierQueue} GP-07`,
        onOpen: () => navigate('M03_WORK'),
        aiContextTitle: 'KPI: Công việc Hiệu lực (T4)',
        aiPrompt: `Phân tích nhanh ${workSplit.activeValid} công việc hiệu lực (${workSplit.blockedCount} bị chặn, ${workSplit.needsRonCount} chờ duyệt T4, ${workSplit.openVerifierQueue} chờ GP-07) và đề xuất 3 hành động tháo gỡ điểm nghẽn.`,
      },
      {
        id: 'kpi-health',
        domain: 'SYSTEM_CONTROL' as const,
        label: 'Giám sát Sức khỏe Hệ thống',
        value: `${onlineServices}/${snapshot.services.length} dịch vụ`,
        severity: (infraIssues > 0 ? 'critical' : 'nominal') as SignalSeverity,
        hint: `${onlineSessionsCount} phiên · ${a2a.dlq.length} DLQ · ${matchedBlocks}/${snapshot.blocks.length} khối`,
        onOpen: () => navigate('M16_SELF_HEALTH'),
        aiContextTitle: 'KPI: Giám sát Sức khỏe Hệ thống',
        aiPrompt: `Báo cáo nhanh sức khỏe hệ thống: ${onlineServices}/${snapshot.services.length} dịch vụ hoạt động, ${degradedServices} dịch vụ lỗi, ${a2a.dlq.length} lỗi hàng đợi DLQ. Có điểm bất thường nào cần chú ý không?`,
      },
      {
        id: 'kpi-routing',
        domain: 'AI_SPACE' as const,
        label: 'Visual Routing Studio',
        value: `${REAL_SNAPSHOT_MODELS_43.length} model`,
        severity: 'nominal' as SignalSeverity,
        hint: `4 Pool Free · 5 chặng · Split-View`,
        onOpen: () => navigate('WS_ROUTING_43'),
        aiContextTitle: 'KPI: Visual Routing Studio (43 Model)',
        aiPrompt: `Giải thích cấu trúc định tuyến 43 model trên 4 Pool Cloud Free và gợi ý model tối ưu nhất hiện tại cho tác vụ Reasoning & Coding.`,
      },
      {
        id: 'kpi-wave',
        domain: 'SYSTEM_CONTROL' as const,
        label: 'Tài sản & Tiến độ Wave 4/5',
        value: `${waveAvgPct}%`,
        severity: (waveAvgPct >= 98 && misplacedAssets === 0 ? 'nominal' : 'warning') as SignalSeverity,
        hint: assetSummary
          ? `${assetSummary.db_assets_total.toLocaleString('vi-VN')} tài sản AIOS.db · ${misplacedAssets} cần dời`
          : `4/4 hạng mục chính đang chạy · Mode Studio & GP-07`,
        onOpen: () => navigate('M09_ASSETS'),
        aiContextTitle: 'KPI: Tài sản & Tiến độ Wave 4/5',
        aiPrompt: `Đánh giá tiến độ Wave 4 & Wave 5 (${waveAvgPct}% tổng thể) cùng danh mục tài sản AIOS.db (${misplacedAssets} cần dời) để đạt 100% nghiệm thu.`,
      },
    ],
    [
      workSplit,
      onlineServices,
      snapshot.services.length,
      infraIssues,
      onlineSessionsCount,
      a2a.dlq.length,
      matchedBlocks,
      snapshot.blocks.length,
      degradedServices,
      waveAvgPct,
      assetSummary,
      misplacedAssets,
      navigate,
    ]
  );

  const pulseCards: PulseCardItem[] = useMemo(
    () => [
      // ── SYSTEM CONTROL (7 báo cáo anh em của SYS-01: SYS-02 → SYS-08) ──
      {
        id: 'M03_WORK',
        code: 'SYS-02',
        domain: 'SYSTEM_CONTROL',
        title: 'Công việc & Phê duyệt',
        metric: `${workSplit.activeValid.toLocaleString('vi-VN')} hiệu lực · ${workSplit.openVerifierQueue} GP-07`,
        detail: `Loại trừ ${workSplit.archivedExcluded} hủy/thay thế · ${workSplit.needsRonCount} chờ T4`,
        status:
          workSplit.needsRonCount > 0 || openP0Decisions.length > 0
            ? 'Cần phê duyệt T4'
            : 'Ổn định',
        severity:
          workSplit.needsRonCount > 0 || openP0Decisions.length > 0 ? 'warning' : 'nominal',
      },
      {
        id: 'CMD_WORK',
        code: 'SYS-03',
        domain: 'SYSTEM_CONTROL',
        title: 'Điều độ & Biểu đồ Đa chiều',
        metric: `${activeWorksSet.size} đang chạy · ${workSplit.blockedCount} bị chặn`,
        detail: `${workSplit.holdCount} tạm giữ · ${workSplit.overdue24hCount} quá hạn 24h`,
        status: workSplit.blockedCount > 0 ? `${workSplit.blockedCount} việc bị chặn` : 'Ổn định',
        severity: workSplit.blockedCount > 0 ? 'critical' : 'nominal',
      },
      {
        id: 'M09_ASSETS',
        code: 'SYS-04',
        domain: 'SYSTEM_CONTROL',
        title: 'Quản trị Tài sản',
        metric: assetSummary
          ? `${assetSummary.db_assets_total.toLocaleString('vi-VN')} tài sản · ${assetSummary.tools_total} công cụ`
          : `${snapshot.assets.length} tài sản · Sổ B09`,
        detail: assetSummary
          ? `${assetSummary.skills_ssot_disk} kỹ năng SSOT · ${assetSummary.flows_active}/${assetSummary.flows_total} quy trình`
          : 'Đồng bộ từ Snapshot AIOS.db',
        status: misplacedAssets > 0 ? `${misplacedAssets} tài sản cần dời` : 'Ổn định',
        severity: misplacedAssets > 0 ? 'warning' : 'nominal',
      },
      {
        id: 'M16_SELF_HEALTH',
        code: 'SYS-05',
        domain: 'SYSTEM_CONTROL',
        title: 'Giám sát Sức khỏe Hệ thống',
        metric: `${onlineServices}/${snapshot.services.length} dịch vụ · ${onlineSessionsCount} AI`,
        detail: `${a2a.dlq.length} lỗi DLQ · ${diagnosticReport.healthy_count} kiểm tra đạt`,
        status: infraIssues > 0 ? `${infraIssues} sự cố hạ tầng` : 'Ổn định',
        severity: infraIssues > 0 ? 'critical' : 'nominal',
      },
      {
        id: 'M14_AGENT_LIVE_TRACE',
        code: 'SYS-06',
        domain: 'SYSTEM_CONTROL',
        title: 'Nhật ký Thực thi',
        metric: `${runningActors.size} AI khớp việc · ${snapshot.sessions.length} phiên`,
        detail: 'Theo dõi luồng xử lý SSE trực tiếp & xuất CSV kiểm toán',
        status: 'Ổn định',
        severity: 'nominal',
      },
      {
        id: 'M08_ARCHITECTURE',
        code: 'SYS-07',
        domain: 'SYSTEM_CONTROL',
        title: 'Kiến trúc Hệ thống',
        metric: `${matchedBlocks}/${snapshot.blocks.length} khối lõi · 13 Hợp đồng`,
        detail: 'Bản đồ 4 Tầng + 2 Ray · Đồ thị AST/SOP & Xuất C4',
        status: driftedBlocks > 0 ? `${driftedBlocks} khối lệch chuẩn` : 'Ổn định',
        severity: driftedBlocks > 0 ? 'warning' : 'nominal',
      },
      {
        id: 'M20_AUTOMATION_CONTROL',
        code: 'SYS-08',
        domain: 'SYSTEM_CONTROL',
        title: 'Automation & Worker',
        metric: autoSummary
          ? `Worker ${wkRatio} · ${autoSummary.hooks_verified}/${autoSummary.hooks_total} Hook`
          : '6 lớp tự động hóa',
        detail: autoSummary
          ? `${autoSummary.active_routes}/${autoSummary.total_routes} tuyến · ${autoSummary.heartbeats_total ?? '—'} nhịp tim`
          : 'Sẵn sàng giám sát Worker Center',
        status:
          autoSummary?.overall_health === 'QUERY_ERROR'
            ? 'Lỗi truy vấn'
            : autoSummary?.workers_status === 'DEGRADED'
              ? 'Cần kiểm tra'
              : 'Ổn định',
        severity:
          autoSummary?.overall_health === 'QUERY_ERROR'
            ? 'critical'
            : autoSummary?.workers_status === 'DEGRADED'
              ? 'warning'
              : 'nominal',
      },

      // ── WORKSPACE AI (5 báo cáo: AI-01 → AI-05) ──
      {
        id: 'M17_AI_STEWARD',
        code: 'AI-01',
        domain: 'AI_SPACE',
        title: 'AI Chat & Steward',
        metric: 'Đa Provider · Cloud Preview Free',
        detail: 'Khung trò chuyện trợ lý điều hành tích hợp ngữ cảnh hệ thống',
        status: 'Sẵn sàng',
        severity: 'nominal',
      },
      {
        id: 'WS_ROUTING_43',
        code: 'AI-02',
        domain: 'AI_SPACE',
        title: 'Routing Studio 43',
        metric: '43 model · 4 Cloud Pool Free',
        detail: 'Sơ đồ định tuyến 5 chặng · Lọc theo năng lực & trạng thái',
        status: 'Ổn định',
        severity: 'nominal',
      },
      {
        id: 'WS_BLOCKNOTE',
        code: 'AI-03',
        domain: 'AI_SPACE',
        title: 'BlockNote Studio',
        metric: 'Mantine 9 · Tách lớp Tailwind 4',
        detail: 'Ghi chú ngữ cảnh sống, bảng cấu trúc & AI hỗ trợ tức thì',
        status: 'Ổn định',
        severity: 'nominal',
      },
      {
        id: 'M21_SYSTEM_ARSENAL',
        code: 'AI-05',
        domain: 'AI_SPACE',
        title: 'System Arsenal',
        metric: assetSummary
          ? `${assetSummary.tools_total} công cụ · ${assetSummary.skills_ssot_disk} kỹ năng`
          : 'Kho vũ khí công cụ AI',
        detail: 'Tier-1/Core/Lazy MCP, Vault SQLite & kiểm chứng nguồn trung thực',
        status: 'Ổn định',
        severity: 'nominal',
      },

      // ── MORE (4 báo cáo chính + 11 báo cáo con tách độc lập trong cây thư mục) ──
      {
        id: 'M15_PROJECT_HUB',
        code: 'MORE-01',
        domain: 'MORE',
        title: 'Dự án Sống',
        metric: `${snapshot.workflows.length} quy trình · ${snapshot.knowledgeDocs.length} tài liệu`,
        detail: 'Theo dõi tiến độ liên phân khu, nạp JSON & hộp thư dự án',
        status: 'Ổn định',
        severity: 'nominal',
      },
      {
        id: 'M10_KNOWLEDGE',
        code: 'MORE-02',
        domain: 'MORE',
        title: 'Quy trình & SOP',
        metric: `${snapshot.knowledgeDocs.length} tài liệu chuẩn · 24 OW`,
        detail: 'Kho quy trình vận hành thực tế, hiến chương & hồ sơ bàn giao',
        status: 'Ổn định',
        severity: 'nominal',
      },
      {
        id: 'M11_REPORTS',
        code: 'MORE-03',
        domain: 'MORE',
        title: 'Xuất bản Báo cáo',
        metric: '7 chế độ báo cáo · 5 định dạng',
        detail: 'HTML · Markdown · CSV · JSON · PDF A4',
        status: 'Sẵn sàng',
        severity: 'nominal',
      },
      {
        id: 'M19_CHAT_TRUTH',
        code: 'MORE-04',
        domain: 'MORE',
        title: 'Chat-to-Truth & Domino',
        metric: '11 báo cáo con tách riêng ở More',
        detail: 'Khai khoáng tri thức ngữ nghĩa, bàn cờ Domino & sổ mâu thuẫn',
        status: 'Ổn định',
        severity: 'nominal',
      },
    ],
    [
      workSplit,
      openP0Decisions.length,
      activeWorksSet.size,
      onlineServices,
      snapshot.services.length,
      onlineSessionsCount,
      a2a.dlq.length,
      diagnosticReport.healthy_count,
      infraIssues,
      autoSummary,
      wkRatio,
      assetSummary,
      snapshot.assets.length,
      misplacedAssets,
      matchedBlocks,
      snapshot.blocks.length,
      driftedBlocks,
      snapshot.workflows.length,
      snapshot.knowledgeDocs.length,
      runningActors.size,
      snapshot.sessions.length,
    ]
  );

  const visiblePulseCards = useMemo(
    () =>
      domainFilter === 'ALL'
        ? pulseCards
        : pulseCards.filter((c) => c.domain === domainFilter),
    [pulseCards, domainFilter]
  );

  const visibleWaves = useMemo(
    () =>
      domainFilter === 'ALL'
        ? WAVE_4_5_MILESTONES
        : WAVE_4_5_MILESTONES.filter((w) => w.domain === domainFilter),
    [domainFilter]
  );

  return (
    <div
      data-testid="module-m01-executive"
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 md:pb-10 space-y-5"
    >
      {/* 1. EXECUTIVE HEADER + 3-SECOND SITUATIONAL COMMAND STRIP */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tech uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <span className="font-bold text-[var(--accent-kicker)]">SYS-01</span>
              <span>·</span>
              <span>System Control</span>
              <span>·</span>
              <span>3 Thư mục · 28 Báo cáo</span>
            </div>
            <h1 className="mt-1 text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
              Tổng quan Hệ thống
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Lọc theo Thư mục"
              data-testid="exec-domain-filter"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as ExecutiveDomainFilter)}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[12px] font-medium text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              {DOMAIN_FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => navigate('M11_REPORTS')}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>Xuất</span>
            </button>
            <button
              type="button"
              onClick={() => void handleFullSync()}
              disabled={isRefreshing || syncingExtra}
              className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] hover:opacity-90 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-opacity"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing || syncingExtra ? 'animate-spin' : ''}`}
              />
              <span>Đồng bộ</span>
            </button>
          </div>
        </div>

        {/* Gen 3 Live Pulse Strip (CP-2.2 · CP-2.3 · CP-2.6 · A2A/Swarm) */}
        <div
          data-testid="m01-gen3-live-strip"
          className="px-4 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center gap-2 overflow-x-auto whitespace-nowrap"
        >
          <span className="font-mono-tech text-[10.5px] uppercase tracking-[0.06em] text-[var(--text-muted)] shrink-0">
            Gen 3 Live
          </span>
          <button
            type="button"
            onClick={() => navigate('M20_AUTOMATION_CONTROL')}
            className="h-7 px-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-ok)]" />
            <span>Tự động hóa:</span>
            <strong className="font-mono-tech tabular-nums">
              {gen3Pulse.autoPct !== null ? `${gen3Pulse.autoPct.toFixed(2)}%` : '—'}
            </strong>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
              ({gen3Pulse.autoCount ?? '—'} Auto / {gen3Pulse.manualCount ?? '—'} Manual)
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.setItem('ronsho_radar_initial_tab', 'CIRCUIT_MATRIX');
              } catch {
                /* ignore */
              }
              navigate('M16_SELF_HEALTH');
            }}
            className="h-7 px-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                gen3Pulse.circuitRed !== null && gen3Pulse.circuitRed > 0
                  ? 'bg-[var(--status-danger)]'
                  : 'bg-[var(--status-ok)]'
              }`}
            />
            <span>Cầu Dao 1-1:</span>
            <strong className="font-mono-tech tabular-nums">
              {gen3Pulse.circuitGreen ?? '—'}/{gen3Pulse.circuitTotal ?? '—'}
            </strong>
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.setItem('ronsho_radar_initial_tab', 'SYS08_CARDS');
              } catch {
                /* ignore */
              }
              navigate('M16_SELF_HEALTH');
            }}
            className="h-7 px-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
            <span>9 Điểm SYS-08:</span>
            <strong className="font-mono-tech tabular-nums">
              {gen3Pulse.sys08Cards ?? '—'}/5 AI
            </strong>
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.setItem('ronsho_m14_initial_tab', 'A2A_FAILOVER');
              } catch {
                /* ignore */
              }
              navigate('M14_AGENT_LIVE_TRACE');
            }}
            className="h-7 px-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
            <span>A2A Failover &amp; Swarm</span>
          </button>
        </div>

        {/* 3-Second Situational Bar + Interactive 3-Domain Filter */}
        <div className="px-4 py-3 bg-[var(--bg-canvas)]/70 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {/* Standardized Semantic Status Indicator (Color + Icon + Text) */}
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${activeSignalSpec.bgClass} ${activeSignalSpec.borderClass} ${activeSignalSpec.textClass}`}
              >
                {signalEval.severity === 'nominal' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : signalEval.severity === 'warning' ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    data-testid="exec-health-score"
                    className={`text-[15px] font-bold font-mono-tech tabular-nums ${activeSignalSpec.textClass}`}
                  >
                    {signalEval.score}/100
                  </span>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${activeSignalSpec.textClass}`}
                  >
                    {activeSignalSpec.labelVi}
                  </span>
                </div>
                <div className="text-[12px] text-[var(--text-secondary)] leading-snug">
                  {signalEval.headlineVi}
                </div>
              </div>
            </div>

            <div className="hidden sm:block h-7 w-px bg-[var(--border-hairline)]" />

            {/* Compact 3-Second Metrics */}
            <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--text-secondary)]">
              <span>
                Điểm nghẽn:{' '}
                <strong
                  className={`font-mono-tech tabular-nums ${
                    signalEval.bottleneckCount > 0
                      ? 'text-amber-500 dark:text-amber-400'
                      : 'text-emerald-500 dark:text-emerald-400'
                  }`}
                >
                  {signalEval.bottleneckCount}
                </strong>
              </span>
              <span>
                Wave 4 & 5:{' '}
                <strong className="font-mono-tech tabular-nums text-[var(--text-primary)]">
                  {waveAvgPct}%
                </strong>
              </span>
              <span>
                Routing Pool:{' '}
                <strong className="font-mono-tech tabular-nums text-[var(--text-primary)]">
                  43 model · 4 Cloud
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE KPI STRIP (WITH CLICK-TO-AI-TRIAGE IN SPLIT-VIEW) */}
      <section
        aria-label="Chỉ số KPI điều hành"
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          isSplitDocked ? '2xl:grid-cols-4' : 'lg:grid-cols-4'
        } gap-4`}
      >
        {kpiCards.map((kpi) => {
          const spec = SIGNAL_SPECS[kpi.severity];
          const isDimmed = domainFilter !== 'ALL' && domainFilter !== kpi.domain;
          return (
            <div
              key={kpi.id}
              data-testid={kpi.id}
              className={`rounded-[var(--radius-card)] border bg-[var(--bg-surface)] p-4 transition-all flex flex-col justify-between gap-3 ${
                isDimmed
                  ? 'border-[var(--border-hairline)] opacity-55'
                  : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={kpi.onOpen}
                  className="text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <div className="text-[11.5px] text-[var(--text-muted)] font-medium truncate">
                    {kpi.label}
                  </div>
                  <div
                    className={`mt-1 text-[24px] font-bold font-mono-tech tabular-nums leading-none tracking-tight ${spec.textClass}`}
                  >
                    {kpi.value}
                  </div>
                </button>
                <span className={`text-[10.5px] font-semibold shrink-0 ${spec.textClass}`}>
                  {spec.shortVi}
                </span>
              </div>

              <div className="text-[11.5px] text-[var(--text-secondary)] leading-snug line-clamp-1">
                {kpi.hint}
              </div>

              <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={kpi.onOpen}
                  className="text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Chi tiết</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    split.openWithContext({
                      tab: 'chat',
                      title: kpi.aiContextTitle,
                      prompt: kpi.aiPrompt,
                    })
                  }
                  className="text-[11.5px] font-semibold text-[var(--accent-kicker)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RSIcon name="orchestration/smart-route" size={12} state="idle" />
                  <span>Hỏi AI</span>
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. VISUAL INTELLIGENCE CHARTS (3-DOMAIN READINESS + 3-SECOND SIGNAL RADAR) */}
      <section
        className={`grid grid-cols-1 ${
          isSplitDocked ? '2xl:grid-cols-12' : 'lg:grid-cols-12'
        } gap-3.5`}
      >
        {/* Left: 3-Folder Readiness & Report Count Multi-Dimensional ComposedChart */}
        <div
          className={`${
            isSplitDocked ? '2xl:col-span-7' : 'lg:col-span-7'
          } rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col`}
        >
          <div
            title="Bấm vào cột Thư mục để lọc toàn trang · Cột: % Sẵn sàng · Đường cam: Số báo cáo"
            className="flex flex-wrap items-center justify-between gap-2 mb-3"
          >
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Độ sẵn sàng 3 Thư mục
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Ổn định (≥98%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Theo dõi (&lt;98%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[var(--accent-primary)]" />
                Số báo cáo
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={domainChartData}
                margin={{ top: 20, right: 12, left: -12, bottom: 4 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  const row = Number.isInteger(idx) ? domainChartData[idx] : undefined;
                  if (row?.filterKey) {
                    setDomainFilter((prev) =>
                      prev === row.filterKey ? 'ALL' : row.filterKey
                    );
                  }
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={RECHARTS_GRID_STROKE}
                />
                <XAxis
                  dataKey="labelVi"
                  interval={0}
                  tick={RECHARTS_AXIS_TICK}
                  axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="pct"
                  domain={[0, 112]}
                  tickFormatter={(v) => `${v}%`}
                  tick={RECHARTS_Y_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="cnt"
                  orientation="right"
                  allowDecimals={false}
                  domain={[0, 18]}
                  tick={RECHARTS_Y_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-hover)' }}
                  contentStyle={RECHARTS_TOOLTIP_CONTENT_STYLE}
                  labelStyle={RECHARTS_TOOLTIP_LABEL_STYLE}
                  itemStyle={RECHARTS_TOOLTIP_ITEM_STYLE}
                  formatter={(value: unknown, name: unknown) => {
                    const label = String(name ?? '');
                    if (label.includes('sẵn sàng')) return [`${String(value)}%`, 'Độ sẵn sàng'];
                    return [`${String(value)} báo cáo`, 'Quy mô thư mục'];
                  }}
                />
                <Bar
                  yAxisId="pct"
                  dataKey="readyPct"
                  name="Độ sẵn sàng (%)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={54}
                  className="cursor-pointer"
                >
                  <LabelList
                    dataKey="readyPct"
                    position="top"
                    formatter={(v: unknown) => `${String(v)}%`}
                    style={RECHARTS_LABEL_STYLE}
                  />
                  {domainChartData.map((entry) => (
                    <Cell key={entry.folderId} fill={entry.fill} />
                  ))}
                </Bar>
                <Line
                  yAxisId="cnt"
                  type="monotone"
                  dataKey="reports"
                  name="Số báo cáo"
                  stroke="var(--accent-primary)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--accent-primary)', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: 'var(--accent-primary)' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: 3-Second Signal Radar (Click bar to triage in AI Split-View) */}
        <div
          className={`${
            isSplitDocked ? '2xl:col-span-5' : 'lg:col-span-5'
          } rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col`}
        >
          <div
            title="Xanh: Ổn định · Vàng: Chờ duyệt · Đỏ: Lỗi / Nghẽn (bấm cột để hỏi AI)"
            className="flex items-center justify-between gap-2 mb-3"
          >
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Radar Tín hiệu (3 Giây)
            </h2>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={signalChart}
                margin={{ top: 20, right: 8, left: -18, bottom: 4 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  const row = Number.isInteger(idx) ? signalChart[idx] : undefined;
                  if (row?.prompt) {
                    split.openWithContext({
                      tab: 'chat',
                      title: `Radar Tín hiệu: ${row.name}`,
                      prompt: row.prompt,
                    });
                  }
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={RECHARTS_GRID_STROKE}
                />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={RECHARTS_AXIS_TICK}
                  axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={RECHARTS_Y_TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-hover)' }}
                  contentStyle={RECHARTS_TOOLTIP_CONTENT_STYLE}
                  labelStyle={RECHARTS_TOOLTIP_LABEL_STYLE}
                  itemStyle={RECHARTS_TOOLTIP_ITEM_STYLE}
                />
                <Bar dataKey="count" name="Số lượng" radius={[6, 6, 0, 0]} maxBarSize={40} className="cursor-pointer">
                  <LabelList
                    dataKey="count"
                    position="top"
                    style={RECHARTS_LABEL_STYLE}
                  />
                  {signalChart.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 4. WAVE 4 & WAVE 5 PROGRESS + 7-STAGE WORK LIFECYCLE */}
      <section
        className={`grid grid-cols-1 ${
          isSplitDocked ? '2xl:grid-cols-12' : 'lg:grid-cols-12'
        } gap-3.5`}
      >
        {/* Wave 4 & 5 Milestones */}
        <div
          className={`${
            isSplitDocked ? '2xl:col-span-7' : 'lg:col-span-7'
          } rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--accent-kicker)]" />
              <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Tiến độ Wave 4 & Wave 5
              </h2>
            </div>
            <button
              type="button"
              onClick={() => split.openWithContext({ tab: 'waves', title: 'Wave 4 & Wave 5' })}
              className="text-[11.5px] font-semibold text-[var(--accent-kicker)] hover:underline cursor-pointer"
            >
              Bảng Wave ↗
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visibleWaves.map((w) => {
              const spec = SIGNAL_SPECS[w.status];
              return (
                <button
                  key={w.id}
                  type="button"
                  title={w.summary}
                  onClick={() => navigate(w.targetModule)}
                  className="text-left rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/50 p-3 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
                      {w.wave}
                    </span>
                    <span className={`font-mono-tech text-[11.5px] font-bold tabular-nums ${spec.textClass}`}>
                      {w.progressPct}% · {spec.shortVi}
                    </span>
                  </div>
                  <div className="mt-1 text-[13px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-kicker)] transition-colors truncate">
                    {w.title}
                  </div>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${w.progressPct}%`, backgroundColor: spec.hex }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 7-Stage Work Lifecycle */}
        <div
          className={`${
            isSplitDocked ? '2xl:col-span-5' : 'lg:col-span-5'
          } rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Vòng đời Công việc (7 chặng)
              </h2>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                Ẩn {workSplit.archivedExcluded.toLocaleString('vi-VN')} hủy
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('CMD_WORK')}
              className="text-[11.5px] font-semibold text-[var(--accent-kicker)] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Điều độ</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 xl:grid-cols-7 gap-1.5 my-auto">
            {workSplit.byStage.map((stage) => (
              <button
                key={stage.key}
                type="button"
                onClick={() => navigate('CMD_WORK')}
                className="text-left rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] px-2 py-2.5 transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-[var(--text-muted)] truncate">{stage.name}</div>
                <div
                  className="text-[18px] font-bold font-mono-tech tabular-nums mt-0.5 leading-none"
                  style={{ color: stage.color }}
                >
                  {stage.count}
                </div>
              </button>
            ))}
          </div>

          <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] text-[11.5px] text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>
              Hiệu lực: <strong className="text-[var(--text-primary)] tabular-nums">{workSplit.activeValid.toLocaleString('vi-VN')}</strong>
            </span>
            <span>
              Quá hạn 24h: <strong className="text-amber-500 tabular-nums">{workSplit.overdue24hCount}</strong> · GP-07: <strong className="text-[var(--text-primary)] tabular-nums">{workSplit.openVerifierQueue}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* 5. THREE EXECUTIVE QUESTIONS (DC-02) */}
      <section aria-label="Báo cáo 3 câu hỏi điều hành">
        <ExecutiveThreeQuestionsPanel
          cards={threeQuestions}
          workSplit={workSplit}
          onNavigate={navigate}
        />
      </section>

      {/* 6. P0 HOTSPOTS & BOTTLENECK QUEUE (WITH DIRECT AI SPLIT-VIEW TRIAGE) */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div
          title="Bấm Xử lý AI để mở Split-View cùng ngữ cảnh chi tiết"
          className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2"
        >
          <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
            Điểm nóng & Quyết định (P0)
          </h2>
          <span
            className={`font-mono-tech text-[11.5px] font-semibold ${
              highlights.length > 0
                ? 'text-red-500 dark:text-red-400'
                : 'text-emerald-500 dark:text-emerald-400'
            }`}
          >
            {highlights.length > 0 ? `${highlights.length} điểm nóng` : '0 điểm nóng'}
          </span>
        </div>

        <div className="p-3.5">
          {highlights.length === 0 ? (
            <div className="py-3.5 px-4 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-center gap-2.5 text-[12.5px] text-[var(--text-secondary)]">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>0 điểm nóng P0 · Hệ thống ổn định.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {highlights.map((item) => {
                const spec = SIGNAL_SPECS[item.severity];
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border ${spec.borderClass} bg-[var(--bg-canvas)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className={`flex items-center gap-1.5 text-[10.5px] font-mono-tech font-bold ${spec.textClass}`}>
                        {item.severity === 'critical' ? (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{item.badge}</span>
                      </div>
                      <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[12px] text-[var(--text-secondary)] line-clamp-1">
                        {item.summary}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          split.openWithContext({
                            tab: 'chat',
                            title: item.title,
                            prompt: item.aiPrompt,
                          })
                        }
                        className="h-7 px-2.5 rounded-md border border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/10 hover:bg-[var(--accent-primary)]/20 text-[11.5px] font-semibold text-[var(--accent-kicker)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquareText className="w-3.5 h-3.5" />
                        <span>Xử lý AI</span>
                      </button>
                      <button
                        type="button"
                        onClick={item.onInspect}
                        className="h-7 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11.5px] text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Xem thẻ</span>
                      </button>
                      <button
                        type="button"
                        onClick={item.onJump}
                        className="h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Mở trang</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 7. UNIFIED 3-FOLDER MODULE PULSE GRID */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
            Phân khu Trọng yếu ({visiblePulseCards.length})
          </h2>
          {domainFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setDomainFilter('ALL')}
              className="text-[11.5px] font-semibold text-[var(--accent-kicker)] hover:underline cursor-pointer"
            >
              Hiện tất cả
            </button>
          )}
        </div>

        <div
          data-testid="sys01-8-module-grid"
          className={`p-3.5 grid grid-cols-1 sm:grid-cols-2 ${
            split.open && split.presentationMode === 'split'
              ? 'lg:grid-cols-2 xl:grid-cols-3'
              : 'lg:grid-cols-3 xl:grid-cols-4'
          } gap-3`}
        >
          {visiblePulseCards.map((card) => {
            const spec = SIGNAL_SPECS[card.severity];
            return (
              <button
                key={card.id}
                type="button"
                title={card.detail}
                onClick={() => navigate(card.id)}
                className="text-left rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-hover)]/60 p-3.5 transition-colors cursor-pointer group flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">
                      {card.code}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-kicker)] transition-colors shrink-0" />
                  </div>
                  <div className="text-[13.5px] font-semibold text-[var(--text-primary)] leading-snug">
                    {card.title}
                  </div>
                  <div className="font-mono-tech text-[11.5px] text-[var(--text-primary)]/90 tabular-nums">
                    {card.metric}
                  </div>
                </div>
                <div
                  className={`pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] font-semibold ${spec.textClass}`}
                >
                  <span>{card.status}</span>
                  <span className="text-[10px] font-mono-tech text-[var(--text-muted)]">
                    {card.domain === 'AI_SPACE'
                      ? 'Workspace AI'
                      : card.domain === 'MORE'
                        ? 'More'
                        : 'System Control'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
