import React, { useMemo, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { useAiosAdapter } from '../state/AiosAdapterContext';
import { useControlCenter } from '../state/ControlCenterContext';
import { useA2AProtocol } from '../state/A2AProtocolContext';
import { SystemThreeBandPage } from '../components/system/SystemThreeBandPage';
import { RadarBridgeTelemetry } from '../components/system/RadarBridgeTelemetry';
import { RadarSessionsLocksPanel } from '../components/system/RadarSessionsLocksPanel';
import {
  SelfHealthA2aIncidentsPane,
  SelfHealthHotspotsList,
  SelfHealthProbesTable,
} from '../components/system/SelfHealthProbesTable';
import { SystemHealthOverviewMatrix } from '../components/system/SystemHealthOverviewMatrix';
import { buildSystemHealthModel, type HealthRadarTab } from '../components/system/systemHealthModel';
import { CircuitProbePanel } from './CircuitProbePanel';

export const M16SelfHealthContract: React.FC = () => {
  const { diagnosticReport, config, connectionBadge, runFullSelfCheck, isProbing } = useAiosAdapter();
  const { snapshot, selectEntity, refreshSnapshot, isRefreshing } = useControlCenter();
  const { dataset: a2a, retryDlq } = useA2AProtocol();

  const [activeTab, setActiveTab] = useState<HealthRadarTab>(() => {
    try {
      const v = sessionStorage.getItem('ronsho_radar_initial_tab');
      if (v) {
        sessionStorage.removeItem('ronsho_radar_initial_tab');
        if (['BRIDGE_TELEMETRY', 'PROBES', 'FLEET_LOCKS', 'CIRCUIT_PROBE', 'A2A_INCIDENTS'].includes(v)) {
          return v as HealthRadarTab;
        }
      }
    } catch {
      /* ignore */
    }
    // Tab 1 default: Core SRE Telemetry (Latency, Uptime, Kill Switch, AI Efficiency)
    return 'BRIDGE_TELEMETRY';
  });

  const probes = diagnosticReport.button_probes ?? [];

  const healthModel = useMemo(
    () =>
      buildSystemHealthModel({
        services: snapshot.services,
        incidents: snapshot.incidents,
        sessions: snapshot.sessions,
        locks: snapshot.locks,
        buttonProbes: probes,
        tasks: a2a.tasks,
        dlq: a2a.dlq,
        isBridgeReachable: diagnosticReport.bridge_reachable,
      }),
    [snapshot.services, snapshot.incidents, snapshot.sessions, snapshot.locks, probes, a2a.tasks, a2a.dlq, diagnosticReport.bridge_reachable]
  );

  const { kpis, layers, diagnosis, alerts, alertCounts } = healthModel;

  const apiValueDisplay =
    kpis.apiSimulated === kpis.apiTotal && kpis.apiTotal > 0
      ? `${kpis.apiTotal} mô phỏng`
      : `${kpis.apiHealthy}/${kpis.apiTotal} đạt`;

  const apiHintDisplay =
    kpis.apiSimulated === kpis.apiTotal && kpis.apiTotal > 0
      ? 'Chưa nối Bridge · Tách riêng mẫu mô phỏng'
      : `${config.mode} · ${connectionBadge} · ${kpis.apiBroken} lỗi/khóa`;

  return (
    <SystemThreeBandPage
      testId="module-m16-self-health"
      code="SYS-05"
      topModel="System Control"
      title="Giám sát Sức khỏe Hệ thống"
      subtitle="Giám sát 4 lớp độc lập: Dịch vụ nền & Uptime, Hợp đồng API/Nút bấm, Phiên AI & Khóa tệp, Sự cố & Hàng đợi lỗi (DLQ)."
      headerActions={
        <>
          <button
            type="button"
            onClick={() => void refreshSnapshot()}
            disabled={isRefreshing}
            className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[12px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Làm mới trạng thái</span>
          </button>
          <button
            type="button"
            onClick={() => void runFullSelfCheck()}
            disabled={isProbing}
            className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <ShieldAlert className={`w-3.5 h-3.5 ${isProbing ? 'animate-pulse' : ''}`} />
            <span>Chạy kiểm tra sức khỏe</span>
          </button>
        </>
      }
      kpis={[
        {
          label: 'Dịch vụ Trực tuyến (Services)',
          value: `${kpis.onlineServices}/${kpis.totalServices}`,
          tone:
            kpis.onlineServices === kpis.totalServices
              ? 'success'
              : kpis.serviceUptimePct < 70
                ? 'critical'
                : 'warning',
          hint: `Độ ổn định ${kpis.serviceUptimePct}% · ${kpis.totalServices - kpis.onlineServices} dịch vụ gián đoạn`,
          active: activeTab === 'BRIDGE_TELEMETRY',
          onClick: () => setActiveTab('BRIDGE_TELEMETRY'),
        },
        {
          label: 'Hợp đồng API & Nút bấm',
          value: apiValueDisplay,
          tone:
            kpis.apiSimulated === kpis.apiTotal
              ? 'neutral'
              : kpis.apiBroken > 0
                ? 'warning'
                : 'success',
          hint: apiHintDisplay,
          active: activeTab === 'PROBES',
          onClick: () => setActiveTab('PROBES'),
        },
        {
          label: 'Phiên AI & Khóa Tệp',
          value: `${kpis.onlineSessions}/${kpis.totalSessions} phiên`,
          tone: kpis.conflictLocks > 0 ? 'critical' : kpis.degradedSessions > 0 ? 'warning' : 'nominal',
          hint: `${kpis.activeLocks} khóa đang giữ · ${kpis.conflictLocks} xung đột`,
          active: activeTab === 'FLEET_LOCKS',
          onClick: () => setActiveTab('FLEET_LOCKS'),
        },
        {
          label: 'Sự cố Mở & Hàng đợi DLQ',
          value: `${kpis.openIncidents} sự cố · ${kpis.dlqCount} DLQ`,
          tone: kpis.p0Incidents > 0 || kpis.dlqCount > 0 ? 'critical' : kpis.openIncidents > 0 ? 'warning' : 'success',
          hint: `${kpis.p0Incidents} mức P0 · ${a2a.agents.length} tác nhân theo dõi nhịp tim`,
          active: activeTab === 'A2A_INCIDENTS',
          onClick: () => setActiveTab('A2A_INCIDENTS'),
        },
      ]}
      radarChart={
        <SystemHealthOverviewMatrix
          layers={layers}
          diagnosis={diagnosis}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />
      }
      reviewTitle="Cảnh báo & Sự cố Cần xử lý ngay"
      reviewCount={alertCounts.all}
      reviewEmptyText="Toàn bộ dịch vụ nền, điểm kiểm tra API, phiên AI, khóa tệp và hàng đợi DLQ đều đang ổn định."
      reviewContent={
        <SelfHealthHotspotsList
          alerts={alerts}
          alertCounts={alertCounts}
          onSelect={(sel) => selectEntity(sel, true)}
          onRetryDlq={(id) => void retryDlq(id)}
          onJumpTab={setActiveTab}
        />
      }
      detailTitle="Chi tiết Giám sát Vận hành"
      detailActions={
        <div
          role="tablist"
          aria-label="Chi tiết Giám sát Vận hành"
          className="inline-flex flex-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11.5px]"
        >
          {([
            ['BRIDGE_TELEMETRY', 'Độ trễ, Uptime & Hiệu suất'],
            ['PROBES', `Kiểm tra API & Nút bấm (${probes.length})`],
            ['FLEET_LOCKS', `Phiên AI & Khóa Tệp (${snapshot.sessions.length + snapshot.locks.length})`],
            ['CIRCUIT_PROBE', 'Kiểm thử Chủ động (Probes)'],
            ['A2A_INCIDENTS', `Sự cố & Nhịp tim (${kpis.openIncidents + a2a.dlq.length})`],
          ] as [HealthRadarTab, string][]).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      }
      detailContent={
        activeTab === 'BRIDGE_TELEMETRY' ? (
          <RadarBridgeTelemetry />
        ) : activeTab === 'PROBES' ? (
          <SelfHealthProbesTable report={diagnosticReport} probes={probes} />
        ) : activeTab === 'FLEET_LOCKS' ? (
          <RadarSessionsLocksPanel />
        ) : activeTab === 'CIRCUIT_PROBE' ? (
          <CircuitProbePanel />
        ) : (
          <SelfHealthA2aIncidentsPane
            agents={a2a.agents}
            incidents={snapshot.incidents}
            dlqItems={a2a.dlq}
            onInspectIncident={(id) => selectEntity({ type: 'INCIDENT', id }, true)}
            onRetryDlq={(id) => void retryDlq(id)}
          />
        )
      }
    />
  );
};
