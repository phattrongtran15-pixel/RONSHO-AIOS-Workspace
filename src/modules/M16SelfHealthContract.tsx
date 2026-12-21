import React, { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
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
import { SignalBarChart, type SignalBarDatum } from '../components/ui/studioPrimitives';
import { CircuitProbePanel } from './CircuitProbePanel';
import { Sys08ParentCardsPanel } from '../components/gen3/Sys08ParentCardsPanel';
import { CircuitPanelMatrix } from '../components/gen3/CircuitPanelMatrix';

type TopHealthView = 'CIRCUIT_MATRIX' | 'SYS08_CARDS' | 'HEALTH_5PILLAR';

type RadarTab =
  | 'PROBES'
  | 'CIRCUIT_PROBE'
  | 'FLEET_LOCKS'
  | 'A2A_INCIDENTS'
  | 'BRIDGE_TELEMETRY';

const HEALTH_SUB_TABS: readonly RadarTab[] = [
  'PROBES',
  'CIRCUIT_PROBE',
  'FLEET_LOCKS',
  'A2A_INCIDENTS',
  'BRIDGE_TELEMETRY',
];

function readInitialM16Target(): { top: TopHealthView; sub: RadarTab } {
  try {
    const v = sessionStorage.getItem('ronsho_radar_initial_tab');
    if (v) {
      sessionStorage.removeItem('ronsho_radar_initial_tab');
      if (v === 'SYS08_CARDS') return { top: 'SYS08_CARDS', sub: 'PROBES' };
      if (v === 'CIRCUIT_MATRIX') return { top: 'CIRCUIT_MATRIX', sub: 'PROBES' };
      if (HEALTH_SUB_TABS.includes(v as RadarTab)) {
        return { top: 'HEALTH_5PILLAR', sub: v as RadarTab };
      }
    }
  } catch {
    /* ignore */
  }
  return { top: 'CIRCUIT_MATRIX', sub: 'PROBES' };
}

interface RadarDatum extends SignalBarDatum {
  tab: RadarTab;
}

export const M16SelfHealthContract: React.FC = () => {
  const { diagnosticReport, config, runFullSelfCheck, isProbing } = useAiosAdapter();
  const { snapshot, selectEntity, refreshSnapshot, isRefreshing } = useControlCenter();
  const { dataset: a2a, retryDlq } = useA2AProtocol();
  const [initialTarget] = useState(() => readInitialM16Target());
  const [topView, setTopView] = useState<TopHealthView>(initialTarget.top);
  const [activeTab, setActiveTab] = useState<RadarTab>(initialTarget.sub);

  const probes = diagnosticReport.button_probes ?? [];
  const realSampleCount = diagnosticReport.real_sample_count ?? 0;
  const mockSimulatedCount = diagnosticReport.mock_simulated_count ?? 0;
  const hasRealSamples = realSampleCount > 0;
  const brokenProbes = useMemo(
    () => probes.filter((p) => p.health === 'SICK' || p.health === 'DEGRADED'),
    [probes]
  );
  const onlineServices = snapshot.services.filter((s) => s.semanticStatus === 'ONLINE').length;
  const degradedServices = useMemo(
    () =>
      snapshot.services.filter(
        (s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'ERROR_404'
      ),
    [snapshot.services]
  );
  const openIncidents = useMemo(
    () => snapshot.incidents.filter((i) => i.status !== 'MITIGATED'),
    [snapshot.incidents]
  );
  const sessions = snapshot.sessions;
  const onlineSessions = sessions.filter((s) => s.status === 'ONLINE').length;
  const degradedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'DEGRADED' || !s.bindingVerified),
    [sessions]
  );
  const locks = snapshot.locks;
  const activeLocks = locks.filter((l) => l.status === 'ACTIVE').length;
  const conflictLocks = useMemo(
    () => locks.filter((l) => l.status === 'CONFLICT_REJECTED'),
    [locks]
  );
  const dlqItems = a2a.dlq;
  const infraIssueCount = openIncidents.length + degradedServices.length;

  const chartData = useMemo<RadarDatum[]>(
    () => [
      {
        name: '5-Trụ thật',
        count: hasRealSamples ? diagnosticReport.healthy_count : 0,
        color: 'var(--status-ok)',
        tab: 'PROBES',
      },
      {
        name: 'Mô phỏng',
        count: mockSimulatedCount,
        color: 'var(--status-unknown)',
        tab: 'PROBES',
      },
      {
        name: '5-Trụ lỗi',
        count: brokenProbes.length,
        color: 'var(--status-warn)',
        tab: 'PROBES',
      },
      {
        name: 'Sự cố / Cổng',
        count: infraIssueCount,
        color: 'var(--status-danger)',
        tab: 'BRIDGE_TELEMETRY',
      },
      {
        name: 'AI Online',
        count: onlineSessions,
        color: 'var(--data-cyan)',
        tab: 'FLEET_LOCKS',
      },
      {
        name: 'A2A DLQ',
        count: dlqItems.length,
        color: 'var(--accent-kicker)',
        tab: 'A2A_INCIDENTS',
      },
    ],
    [
      hasRealSamples,
      diagnosticReport.healthy_count,
      mockSimulatedCount,
      brokenProbes.length,
      infraIssueCount,
      onlineSessions,
      dlqItems.length,
    ]
  );

  const totalAlerts =
    brokenProbes.length +
    openIncidents.length +
    degradedServices.length +
    degradedSessions.length +
    conflictLocks.length +
    dlqItems.length;

  const pillarValueDisplay = hasRealSamples
    ? `${diagnosticReport.healthy_count}/${realSampleCount}`
    : 'Chưa có mẫu';
  const pillarHintDisplay = hasRealSamples
    ? `${config.mode} · ${mockSimulatedCount} mô phỏng tách riêng`
    : `0 mẫu thật · ${mockSimulatedCount} mô phỏng tách riêng`;

  const topSwitcher = (
    <div className="w-full max-w-[1400px] mx-auto px-4 md:px-7 pt-4">
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--accent-kicker)]">
            SYS-05
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
            Giám sát Hệ thống, Cầu Dao 1-1 &amp; 9 Điểm SYS-08
          </span>
        </div>
        <div
          role="tablist"
          aria-label="Phân khu Giám sát Hệ thống"
          className="flex items-center gap-1 overflow-x-auto whitespace-nowrap max-w-full"
        >
          {(
            [
              ['CIRCUIT_MATRIX', 'Cầu Dao 1-1 (54)'],
              ['SYS08_CARDS', '9 Điểm SYS-08 (5)'],
              ['HEALTH_5PILLAR', 'Sức khỏe 5-Trụ & Radar'],
            ] as [TopHealthView, string][]
          ).map(([id, label]) => {
            const active = topView === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTopView(id)}
                className={`relative h-8 px-3 rounded-[var(--radius-sm)] text-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-medium'
                }`}
              >
                {label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-2.5 right-2.5 h-[2px] rounded-full bg-[var(--accent-primary)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (topView !== 'HEALTH_5PILLAR') {
    return (
      <div
        data-testid="module-m16-self-health"
        className="w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-28 md:pb-24"
      >
        {topSwitcher}
        <div className="w-full max-w-[1400px] mx-auto px-4 md:px-7 pt-4">
          {topView === 'CIRCUIT_MATRIX' ? <CircuitPanelMatrix /> : <Sys08ParentCardsPanel />}
        </div>
      </div>
    );
  }

  return (
    <div data-testid="module-m16-self-health" className="w-full bg-[var(--bg-canvas)]">
      {topSwitcher}
      <SystemThreeBandPage
        testId="module-m16-5pillar-band"
        code="SYS-05"
        topModel="Control System"
        title="Giám sát Hệ thống"
        subtitle="5 trụ sức khỏe, cổng dịch vụ, khóa tệp FCFS và hàng đợi A2A DLQ."
      headerActions={
        <>
          <button
            type="button"
            onClick={() => void refreshSnapshot()}
            disabled={isRefreshing}
            className="h-8 px-3 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-transparent hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            <span>Quét cổng</span>
          </button>
          <button
            type="button"
            onClick={() => void runFullSelfCheck()}
            disabled={isProbing}
            className="h-8 px-3.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] hover:brightness-105 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${isProbing ? 'animate-pulse' : ''}`} strokeWidth={1.85} />
            <span>Kiểm định 5-Trụ</span>
          </button>
        </>
      }
      kpis={[
        {
          label: 'Sức khỏe 5-Trụ (Mẫu thật)',
          value: pillarValueDisplay,
          tone: !hasRealSamples
            ? 'neutral'
            : diagnosticReport.sick_count > 0
              ? 'critical'
              : diagnosticReport.degraded_count > 0
                ? 'warning'
                : 'nominal',
          hint: pillarHintDisplay,
          active: activeTab === 'PROBES',
          onClick: () => setActiveTab('PROBES'),
        },
        {
          label: 'Sự cố & Cổng lỗi',
          value: infraIssueCount,
          tone: infraIssueCount > 0 ? 'critical' : 'nominal',
          hint: `${onlineServices}/${snapshot.services.length} cổng đang online`,
          active: activeTab === 'BRIDGE_TELEMETRY',
          onClick: () => setActiveTab('BRIDGE_TELEMETRY'),
        },
        {
          label: 'Đội AI & Khóa FCFS',
          value: `${onlineSessions} AI`,
          tone:
            conflictLocks.length > 0 || degradedSessions.length > 0 ? 'warning' : 'nominal',
          hint: `${activeLocks} khóa active · ${conflictLocks.length} xung đột`,
          active: activeTab === 'FLEET_LOCKS',
          onClick: () => setActiveTab('FLEET_LOCKS'),
        },
        {
          label: 'Hàng đợi A2A DLQ',
          value: dlqItems.length,
          tone: dlqItems.length > 0 ? 'critical' : 'nominal',
          hint: `${a2a.agents.length} agents · ${a2a.tasks.length} tasks`,
          active: activeTab === 'A2A_INCIDENTS',
          onClick: () => setActiveTab('A2A_INCIDENTS'),
        },
      ]}
      radarChart={
        <div className="space-y-3" data-testid="sys05-signal-radar">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Radar tín hiệu 3 giây
              </h2>
              <span className="text-[12px] text-[var(--text-muted)]">
                Tách riêng mẫu thật và mô phỏng
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-mono-tech text-[var(--text-muted)] tabular-nums">
              <span>Mẫu thật: {realSampleCount}</span>
              <span aria-hidden="true">·</span>
              <span>Mô phỏng: {mockSimulatedCount}</span>
              <span aria-hidden="true">·</span>
              <span>Tổng cảnh báo: {totalAlerts}</span>
            </div>
          </div>

          <SignalBarChart
            data={chartData}
            height={196}
            onBarClick={(datum) => {
              const found = chartData.find((d) => d.name === datum.name);
              if (found) setActiveTab(found.tab);
            }}
          />
        </div>
      }
      reviewTitle="Điểm nóng cảnh báo & sự cố cần xử lý"
      reviewCount={totalAlerts}
      reviewEmptyText="Toàn bộ 5-Trụ, cổng Runtime, đội AI, khóa FCFS và hàng đợi A2A đều ổn định."
      reviewContent={
        <SelfHealthHotspotsList
          openIncidents={openIncidents}
          degradedServices={degradedServices}
          dlqItems={dlqItems}
          brokenProbes={brokenProbes}
          degradedSessions={degradedSessions}
          conflictLocks={conflictLocks}
          onSelect={(sel) => selectEntity(sel, true)}
          onRetryDlq={(id) => void retryDlq(id)}
        />
      }
      detailTitle="Sổ giám sát Radar chi tiết"
      detailActions={
        <div
          role="tablist"
          aria-label="Sổ giám sát Radar chi tiết"
          className="flex items-center gap-1 overflow-x-auto whitespace-nowrap max-w-full"
        >
          {(
            [
              ['PROBES', `5-Trụ (${probes.length})`],
              ['FLEET_LOCKS', `AI & Khóa tệp (${sessions.length + locks.length})`],
              ['A2A_INCIDENTS', `A2A & Sự cố (${a2a.agents.length + snapshot.incidents.length})`],
              ['BRIDGE_TELEMETRY', '4-Hop · Gatus · OEE'],
              ['CIRCUIT_PROBE', 'Bơm xung Mạch sống'],
            ] as [RadarTab, string][]
          ).map(([id, lbl]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`relative px-3 pb-3 pt-1 text-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                }`}
              >
                {lbl}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[var(--accent-primary)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      }
      detailContent={
        activeTab === 'CIRCUIT_PROBE' ? (
          <CircuitProbePanel />
        ) : activeTab === 'BRIDGE_TELEMETRY' ? (
          <RadarBridgeTelemetry />
        ) : activeTab === 'FLEET_LOCKS' ? (
          <RadarSessionsLocksPanel />
        ) : activeTab === 'PROBES' ? (
          <SelfHealthProbesTable report={diagnosticReport} probes={probes} />
        ) : (
          <SelfHealthA2aIncidentsPane
            agents={a2a.agents}
            incidents={snapshot.incidents}
            onInspectIncident={(id) => selectEntity({ type: 'INCIDENT', id }, true)}
          />
        )
      }
    />
    </div>
  );
};
