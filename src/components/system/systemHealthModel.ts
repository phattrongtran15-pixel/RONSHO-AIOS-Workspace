import type { ButtonHealthProbeResult } from '../../adapters/aiosAdapter';
import type { A2ADlqItem, A2ATaskRecord } from '../../types/a2a';
import type { AISession, FileLockRecord, RuntimeIncident, RuntimeService } from '../../types/controlCenter';

export type HealthRadarTab =
  | 'BRIDGE_TELEMETRY'
  | 'PROBES'
  | 'FLEET_LOCKS'
  | 'CIRCUIT_PROBE'
  | 'A2A_INCIDENTS';

export type HealthAlertSeverity = 'P0' | 'P1' | 'WARN';

export interface SystemHealthLayerRow {
  id: 'SERVICES' | 'API_PROBES' | 'SESSIONS_LOCKS' | 'QUEUE_DLQ';
  label: string;
  shortLabel: string;
  targetTab: HealthRadarTab;
  totalCount: number;
  healthyCount: number;
  warningCount: number;
  criticalCount: number;
  simulatedCount: number;
  /** 0-100 stability percentage when live/snapshot data is measurable; null if purely simulated */
  stabilityPct: number | null;
  statusTone: 'nominal' | 'warning' | 'critical' | 'simulated';
  summaryText: string;
}

export interface SystemHealthActionItem {
  id: string;
  priority: HealthAlertSeverity;
  title: string;
  detail: string;
  targetTab: HealthRadarTab;
  ctaLabel: string;
}

export interface SystemHealthDiagnosis {
  verdict: 'CRITICAL' | 'WARNING' | 'NOMINAL';
  verdictLabel: string;
  headline: string;
  summary: string;
  overallLivePct: number | null;
  hasSimulatedApiProbes: boolean;
  actions: SystemHealthActionItem[];
}

export interface SystemHealthAlertItem {
  id: string;
  severity: HealthAlertSeverity;
  category: 'INCIDENT' | 'SERVICE' | 'DLQ' | 'API_PROBE' | 'SESSION' | 'LOCK';
  badge: string;
  title: string;
  detail: string;
  targetTab: HealthRadarTab;
  entityType?: 'INCIDENT' | 'SERVICE' | 'SESSION' | 'LOCK';
  entityId?: string;
  dlqId?: string;
  latencyText?: string;
}

export interface SystemHealthSnapshotInput {
  services: RuntimeService[];
  incidents: RuntimeIncident[];
  sessions: AISession[];
  locks: FileLockRecord[];
  buttonProbes: ButtonHealthProbeResult[];
  tasks: A2ATaskRecord[];
  dlq: A2ADlqItem[];
  isBridgeReachable: boolean;
}

export interface SystemHealthComputedModel {
  kpis: {
    onlineServices: number;
    totalServices: number;
    serviceUptimePct: number;
    apiTotal: number;
    apiHealthy: number;
    apiBroken: number;
    apiSimulated: number;
    onlineSessions: number;
    totalSessions: number;
    activeLocks: number;
    conflictLocks: number;
    degradedSessions: number;
    openIncidents: number;
    p0Incidents: number;
    dlqCount: number;
  };
  layers: SystemHealthLayerRow[];
  diagnosis: SystemHealthDiagnosis;
  alerts: SystemHealthAlertItem[];
  alertCounts: {
    all: number;
    p0: number;
    p1: number;
    warn: number;
  };
}

function clampPct(num: number, denom: number): number {
  if (denom <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((num / denom) * 100)));
}

function classifyIncidentSeverity(sev: string | undefined): HealthAlertSeverity {
  const norm = (sev ?? '').toUpperCase();
  if (norm === 'P0' || norm === 'CRITICAL') return 'P0';
  if (norm === 'P1' || norm === 'HIGH') return 'P1';
  return 'WARN';
}

/**
 * Pure SRE health aggregation engine for SYS-05.
 * Guarantees:
 * - Zero double-counting between Services and Incidents.
 * - Strict 1:1 count parity for UI Button API Contracts (never mixes workflow count into button count).
 * - Uniform 0-100% stability measurement across all 4 health layers.
 * - Transparent separation of simulated API probes (never coerced into 100% live pass).
 */
export function buildSystemHealthModel(input: SystemHealthSnapshotInput): SystemHealthComputedModel {
  const { services, incidents, sessions, locks, buttonProbes, tasks, dlq, isBridgeReachable } = input;

  // 1. Layer 1: Services & Daemons
  const onlineServices = services.filter((s) => s.semanticStatus === 'ONLINE').length;
  const criticalServicesList = services.filter(
    (s) => s.semanticStatus === 'ERROR_404' || s.semanticStatus === 'NOT_OBSERVED'
  );
  const warningServicesList = services.filter(
    (s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'SANDBOX_READ_ONLY'
  );
  const serviceUptimePct = clampPct(onlineServices, services.length);

  // 2. Layer 2: Button-to-API Contracts (exact 1:1 with buttonProbes, no workflow mixing)
  const apiSimulatedList = buttonProbes.filter(
    (p) => p.health === 'MOCK_SIMULATED' || p.truth_state === 'MOCK'
  );
  const apiLiveList = buttonProbes.filter(
    (p) => p.health !== 'MOCK_SIMULATED' && p.truth_state !== 'MOCK'
  );
  const apiHealthy = apiLiveList.filter((p) => p.health === 'HEALTHY').length;
  const apiWarning = apiLiveList.filter((p) => p.health === 'DEGRADED').length;
  const apiCritical = apiLiveList.filter((p) => p.health === 'SICK').length;
  const apiBrokenList = apiLiveList.filter((p) => p.health === 'SICK' || p.health === 'DEGRADED');
  const apiStabilityPct = apiLiveList.length > 0 ? clampPct(apiHealthy, apiLiveList.length) : null;

  // 3. Layer 3: Active AI Sessions & Exclusive File Locks
  const onlineSessions = sessions.filter((s) => s.status === 'ONLINE').length;
  const unverifiedSessionsCount = sessions.filter((s) => !s.bindingVerified).length;
  const degradedSessionsList = sessions.filter((s) => s.status === 'DEGRADED' || s.status === 'UNKNOWN');
  const activeLocks = locks.filter((l) => l.status === 'ACTIVE').length;
  const conflictLocksList = locks.filter((l) => l.status === 'CONFLICT_REJECTED');
  const healthyLocksCount = Math.max(0, locks.length - conflictLocksList.length);
  const sessionLockTotal = sessions.length + locks.length;
  const sessionLockHealthy = onlineSessions + healthyLocksCount;
  const sessionLockPct = clampPct(sessionLockHealthy, sessionLockTotal);

  // 4. Layer 4: Execution Queue & Dead Letter Queue (DLQ)
  const workingTasks = tasks.filter((t) => t.state === 'TASK_STATE_WORKING').length;
  const completedTasks = tasks.filter(
    (t) => t.state === 'TASK_STATE_COMPLETED' || t.state === 'VERIFIED' || t.state === 'ACCEPTED'
  ).length;
  const queueTotal = tasks.length + dlq.length;
  const queueHealthy = completedTasks + workingTasks;
  const queuePct = clampPct(queueHealthy, queueTotal);

  // Open Incidents (kept strictly distinct from service count)
  const openIncidentsList = incidents.filter((i) => i.status !== 'MITIGATED');
  const p0IncidentsCount = openIncidentsList.filter((i) => classifyIncidentSeverity(i.severity) === 'P0').length;

  const layers: SystemHealthLayerRow[] = [
    {
      id: 'SERVICES',
      label: '1. Dịch vụ & Tiến trình nền',
      shortLabel: 'Dịch vụ nền',
      targetTab: 'BRIDGE_TELEMETRY',
      totalCount: services.length,
      healthyCount: onlineServices,
      warningCount: warningServicesList.length,
      criticalCount: criticalServicesList.length,
      simulatedCount: 0,
      stabilityPct: services.length > 0 ? serviceUptimePct : null,
      statusTone:
        criticalServicesList.length > 0
          ? 'critical'
          : warningServicesList.length > 0
            ? 'warning'
            : 'nominal',
      summaryText: `${onlineServices}/${services.length} trực tuyến · ${criticalServicesList.length} lỗi · ${warningServicesList.length} giảm hiệu năng`,
    },
    {
      id: 'API_PROBES',
      label: '2. Nút thao tác & Hợp đồng API',
      shortLabel: 'API & Nút bấm',
      targetTab: 'PROBES',
      totalCount: buttonProbes.length,
      healthyCount: apiHealthy,
      warningCount: apiWarning,
      criticalCount: apiCritical,
      simulatedCount: apiSimulatedList.length,
      stabilityPct: apiStabilityPct,
      statusTone:
        apiLiveList.length === 0
          ? 'simulated'
          : apiCritical > 0
            ? 'critical'
            : apiWarning > 0
              ? 'warning'
              : 'nominal',
      summaryText:
        apiLiveList.length === 0
          ? `${apiSimulatedList.length}/${buttonProbes.length} hợp đồng ở chế độ mô phỏng (chưa nối Bridge cục bộ)`
          : `${apiHealthy}/${apiLiveList.length} đạt thực tế · ${apiCritical} khóa/lỗi · ${apiWarning} dự phòng`,
    },
    {
      id: 'SESSIONS_LOCKS',
      label: '3. Phiên AI & Khóa Tệp độc quyền',
      shortLabel: 'Phiên & Khóa',
      targetTab: 'FLEET_LOCKS',
      totalCount: sessionLockTotal,
      healthyCount: sessionLockHealthy,
      warningCount: degradedSessionsList.length + (unverifiedSessionsCount > 0 && degradedSessionsList.length === 0 ? 1 : 0),
      criticalCount: conflictLocksList.length,
      simulatedCount: 0,
      stabilityPct: sessionLockTotal > 0 ? sessionLockPct : 100,
      statusTone:
        conflictLocksList.length > 0
          ? 'critical'
          : degradedSessionsList.length > 0 || onlineSessions < sessions.length || unverifiedSessionsCount > 0
            ? 'warning'
            : 'nominal',
      summaryText:
        unverifiedSessionsCount > 0
          ? `${onlineSessions}/${sessions.length} phiên trực tuyến · ${unverifiedSessionsCount} chưa xác thực binding · ${conflictLocksList.length} xung đột khóa`
          : `${onlineSessions}/${sessions.length} phiên trực tuyến · ${activeLocks} khóa đang giữ · ${conflictLocksList.length} xung đột`,
    },
    {
      id: 'QUEUE_DLQ',
      label: '4. Độ tin cậy Tác vụ & Hàng đợi DLQ',
      shortLabel: 'Hàng đợi DLQ',
      targetTab: 'A2A_INCIDENTS',
      totalCount: queueTotal,
      healthyCount: completedTasks,
      warningCount: workingTasks,
      criticalCount: dlq.length,
      simulatedCount: 0,
      stabilityPct: queueTotal > 0 ? queuePct : 100,
      statusTone: dlq.length > 0 ? 'critical' : 'nominal',
      summaryText: `${completedTasks} hoàn tất · ${workingTasks} đang chạy · ${dlq.length} kẹt hàng đợi DLQ`,
    },
  ];

  // Build unified severity-grouped alert feed (deduplicated categories, ordered P0 -> P1 -> WARN)
  const alerts: SystemHealthAlertItem[] = [];

  for (const inc of openIncidentsList) {
    alerts.push({
      id: `inc-${inc.id}`,
      severity: classifyIncidentSeverity(inc.severity),
      category: 'INCIDENT',
      badge: `SỰ CỐ · ${inc.id}`,
      title: inc.title,
      detail: inc.rootCause,
      targetTab: 'A2A_INCIDENTS',
      entityType: 'INCIDENT',
      entityId: inc.id,
    });
  }

  for (const svc of [...criticalServicesList, ...warningServicesList]) {
    const isCritical = svc.semanticStatus === 'ERROR_404' || svc.semanticStatus === 'NOT_OBSERVED';
    alerts.push({
      id: `svc-${svc.id}`,
      severity: isCritical ? 'P1' : 'WARN',
      category: 'SERVICE',
      badge: `DỊCH VỤ :${svc.port} · ${svc.semanticStatus}`,
      title: svc.name,
      detail: svc.notes || svc.localProbe || 'Dịch vụ không phản hồi chuẩn HTTP 200.',
      targetTab: 'BRIDGE_TELEMETRY',
      entityType: 'SERVICE',
      entityId: svc.id,
    });
  }

  for (const item of dlq) {
    alerts.push({
      id: `dlq-${item.dlq_id}`,
      severity: 'P1',
      category: 'DLQ',
      badge: `DLQ · ${item.dlq_id}`,
      title: `${item.work_id} (${item.actor_id})`,
      detail: item.reason,
      targetTab: 'A2A_INCIDENTS',
      dlqId: item.dlq_id,
    });
  }

  for (const p of apiBrokenList) {
    alerts.push({
      id: `probe-${p.action_id}`,
      severity: p.health === 'SICK' ? 'P1' : 'WARN',
      category: 'API_PROBE',
      badge: `API · ${p.health}`,
      title: `${p.button_label} (${p.method} ${p.endpoint})`,
      detail: p.detail_vi,
      targetTab: 'PROBES',
      latencyText: p.latency_ms != null ? `${p.latency_ms}ms` : '—',
    });
  }

  for (const s of degradedSessionsList) {
    alerts.push({
      id: `sess-${s.id}`,
      severity: 'WARN',
      category: 'SESSION',
      badge: `PHIÊN · ${s.status}`,
      title: `${s.aiHome} · ${s.actorId}`,
      detail: !s.bindingVerified ? 'Chưa xác thực danh tính ràng buộc phiên.' : 'Phiên phản hồi chậm hoặc gián đoạn.',
      targetTab: 'FLEET_LOCKS',
      entityType: 'SESSION',
      entityId: s.id,
    });
  }

  for (const l of conflictLocksList) {
    alerts.push({
      id: `lock-${l.id}`,
      severity: 'P1',
      category: 'LOCK',
      badge: 'XUNG ĐỘT KHÓA',
      title: `${l.actorId} → ${l.scopePath}`,
      detail: 'Yêu cầu khóa tệp bị từ chối do trùng phạm vi đang có tác nhân khác giữ.',
      targetTab: 'FLEET_LOCKS',
      entityType: 'LOCK',
      entityId: l.id,
    });
  }

  const sevRank: Record<HealthAlertSeverity, number> = { P0: 0, P1: 1, WARN: 2 };
  alerts.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);

  const alertCounts = {
    all: alerts.length,
    p0: alerts.filter((a) => a.severity === 'P0').length,
    p1: alerts.filter((a) => a.severity === 'P1').length,
    warn: alerts.filter((a) => a.severity === 'WARN').length,
  };

  // Compute overall measurable live stability average across measurable layers
  const measurablePcts = layers
    .map((l) => l.stabilityPct)
    .filter((pct): pct is number => pct !== null);
  const overallLivePct =
    measurablePcts.length > 0
      ? Math.round(measurablePcts.reduce((sum, v) => sum + v, 0) / measurablePcts.length)
      : null;

  // Build concrete diagnostic actions
  const actions: SystemHealthActionItem[] = [];

  if (p0IncidentsCount > 0) {
    actions.push({
      id: 'act-resolve-p0',
      priority: 'P0',
      title: `Xử lý ngay ${p0IncidentsCount} sự cố mức P0 đang mở`,
      detail: 'Kiểm tra nguyên nhân gốc và nhật ký dịch vụ liên quan trước khi mở thao tác ghi diện rộng.',
      targetTab: 'A2A_INCIDENTS',
      ctaLabel: 'Mở Sự cố',
    });
  }

  if (criticalServicesList.length > 0 || warningServicesList.length > 0) {
    const downCount = criticalServicesList.length + warningServicesList.length;
    actions.push({
      id: 'act-restore-services',
      priority: criticalServicesList.length > 0 ? 'P1' : 'WARN',
      title: `Khôi phục ${downCount}/${services.length} dịch vụ nền đang lỗi hoặc giảm hiệu năng`,
      detail: `Hiện có ${onlineServices}/${services.length} dịch vụ trực tuyến. Kiểm tra cổng, Uptime 24h và Wire Log tại API Gateway.`,
      targetTab: 'BRIDGE_TELEMETRY',
      ctaLabel: 'Xem Uptime',
    });
  }

  if (dlq.length > 0) {
    actions.push({
      id: 'act-retry-dlq',
      priority: 'P1',
      title: `Đối soát & giao lại ${dlq.length} tác vụ kẹt trong hàng đợi DLQ`,
      detail: 'Các tác vụ quá hạn hoặc lỗi kết nối đã bị cách ly để tránh mất dữ liệu; cần kiểm tra lý do rồi bấm Giao lại.',
      targetTab: 'A2A_INCIDENTS',
      ctaLabel: 'Xử lý DLQ',
    });
  }

  if (conflictLocksList.length > 0 || degradedSessionsList.length > 0) {
    actions.push({
      id: 'act-clear-locks',
      priority: conflictLocksList.length > 0 ? 'P1' : 'WARN',
      title: `Rà soát ${conflictLocksList.length} xung đột khóa tệp & ${degradedSessionsList.length} phiên AI bất thường`,
      detail: 'Thu hồi khóa tệp quá hạn và xác thực lại phiên để tránh nghẽn luồng cộng tác đa tác nhân.',
      targetTab: 'FLEET_LOCKS',
      ctaLabel: 'Xem Phiên & Khóa',
    });
  }

  if (apiBrokenList.length > 0) {
    actions.push({
      id: 'act-fix-api-probes',
      priority: apiCritical > 0 ? 'P1' : 'WARN',
      title: `Sửa ${apiBrokenList.length}/${buttonProbes.length} nút thao tác đang bị khóa hoặc lỗi kết nối API`,
      detail: 'Kiểm tra quyền ghi và kết nối cổng API của từng nút để khôi phục thao tác đầy đủ.',
      targetTab: 'PROBES',
      ctaLabel: 'Xem 21 API',
    });
  } else if (apiLiveList.length === 0 && !isBridgeReachable) {
    actions.push({
      id: 'act-verify-live-probes',
      priority: 'WARN',
      title: `Kết nối Bridge cục bộ để đo thực tế ${buttonProbes.length} nút thao tác API`,
      detail: 'Hiện tại 21 hợp đồng nút bấm đang ở chế độ mô phỏng Cloud Preview — chưa khẳng định được trạng thái thực thi production.',
      targetTab: 'PROBES',
      ctaLabel: 'Xem 21 Hợp đồng',
    });
  }

  const verdict: SystemHealthDiagnosis['verdict'] =
    p0IncidentsCount > 0 || criticalServicesList.length > 0 || dlq.length > 0 || apiCritical > 0 || conflictLocksList.length > 0
      ? 'CRITICAL'
      : warningServicesList.length > 0 || openIncidentsList.length > 0 || degradedSessionsList.length > 0 || apiWarning > 0
        ? 'WARNING'
        : 'NOMINAL';

  const verdictLabel =
    verdict === 'CRITICAL'
      ? 'Cần can thiệp ngay'
      : verdict === 'WARNING'
        ? 'Cần theo dõi & xử lý'
        : 'Hệ thống ổn định';

  const headline =
    verdict === 'CRITICAL'
      ? `Phát hiện ${alertCounts.p0} cảnh báo P0 và ${alertCounts.p1} điểm lỗi P1 trên hạ tầng vận hành`
      : verdict === 'WARNING'
        ? `Không có lỗi nghiêm trọng P0/P1, còn ${alertCounts.warn} hạng mục cần tối ưu`
        : 'Toàn bộ dịch vụ nền, phiên AI, khóa tệp và hàng đợi đều hoạt động ổn định';

  const summary =
    apiLiveList.length === 0
      ? `Độ ổn định trung bình trên 3 lớp có dữ liệu đo đạt ${overallLivePct ?? 0}%. Lớp Kiểm tra 21 nút bấm API đang tách riêng ở chế độ Mô phỏng (Cloud Preview) để tránh báo xanh giả.`
      : `Độ ổn định tổng hợp trên cả 4 lớp đạt ${overallLivePct ?? 0}% (${onlineServices}/${services.length} dịch vụ UP · ${apiHealthy}/${apiLiveList.length} API đạt · ${dlq.length} lỗi DLQ).`;

  return {
    kpis: {
      onlineServices,
      totalServices: services.length,
      serviceUptimePct,
      apiTotal: buttonProbes.length,
      apiHealthy,
      apiBroken: apiBrokenList.length,
      apiSimulated: apiSimulatedList.length,
      onlineSessions,
      totalSessions: sessions.length,
      activeLocks,
      conflictLocks: conflictLocksList.length,
      degradedSessions: degradedSessionsList.length,
      openIncidents: openIncidentsList.length,
      p0Incidents: p0IncidentsCount,
      dlqCount: dlq.length,
    },
    layers,
    diagnosis: {
      verdict,
      verdictLabel,
      headline,
      summary,
      overallLivePct,
      hasSimulatedApiProbes: apiLiveList.length === 0 && apiSimulatedList.length > 0,
      actions,
    },
    alerts,
    alertCounts,
  };
}
