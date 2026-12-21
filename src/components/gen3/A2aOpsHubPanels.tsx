import React, { useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useA2AProtocol } from '../../state/A2AProtocolContext';
import { A2aFailoverRadarPanel } from './A2aFailoverRadarPanel';
import { SwarmCockpitPanel } from '../system/SwarmCockpitPanel';
import { RadarSessionsLocksPanel } from '../system/RadarSessionsLocksPanel';
import { RadarBridgeTelemetry } from '../system/RadarBridgeTelemetry';
import {
  SelfHealthA2aIncidentsPane,
  SelfHealthProbesTable,
} from '../system/SelfHealthProbesTable';
import { Sys08TouchpointMatrixPanel } from '../ops/Sys08TouchpointMatrixPanel';
import { CircuitProbePanel } from '../../modules/CircuitProbePanel';

export const A2aSwarmIncidentsHub: React.FC = () => {
  const { snapshot, selectEntity } = useControlCenter();
  const { dataset: a2a } = useA2AProtocol();
  const [sub, setSub] = useState<'FAILOVER' | 'SWARM' | 'INCIDENTS'>('FAILOVER');

  return (
    <div className="space-y-3" data-testid="a2a-swarm-incidents-hub">
      <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11.5px]">
        {(
          [
            ['FAILOVER', 'A2A Failover & Retry'],
            ['SWARM', 'Swarm Cockpit & Graph'],
            ['INCIDENTS', `A2A & Sự cố (${a2a.agents.length + snapshot.incidents.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`h-7 px-3 rounded-[var(--radius-sm)] cursor-pointer transition-colors ${
              sub === id
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === 'FAILOVER' ? (
        <A2aFailoverRadarPanel />
      ) : sub === 'SWARM' ? (
        <SwarmCockpitPanel />
      ) : (
        <SelfHealthA2aIncidentsPane
          agents={a2a.agents}
          incidents={snapshot.incidents}
          onInspectIncident={(id) => selectEntity({ type: 'INCIDENT', id }, true)}
        />
      )}
    </div>
  );
};

export const A2aFleetLocksHub: React.FC = () => {
  const [sub, setSub] = useState<'LOCKS' | 'MATRIX_4X8'>('LOCKS');

  return (
    <div className="space-y-3" data-testid="a2a-fleet-locks-hub">
      <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11.5px]">
        <button
          type="button"
          onClick={() => setSub('LOCKS')}
          className={`h-7 px-3 rounded-[var(--radius-sm)] cursor-pointer ${
            sub === 'LOCKS'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          AI &amp; Khóa tệp FCFS
        </button>
        <button
          type="button"
          onClick={() => setSub('MATRIX_4X8')}
          className={`h-7 px-3 rounded-[var(--radius-sm)] cursor-pointer ${
            sub === 'MATRIX_4X8'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Ma trận SYS-08 (4×8 &amp; 5 Trạm)
        </button>
      </div>

      {sub === 'LOCKS' ? <RadarSessionsLocksPanel /> : <Sys08TouchpointMatrixPanel />}
    </div>
  );
};

export const A2aPillarsTelemetryHub: React.FC = () => {
  const { diagnosticReport, runFullSelfCheck, isProbing } = useAiosAdapter();
  const { refreshSnapshot, isRefreshing } = useControlCenter();
  const [sub, setSub] = useState<'PROBES' | 'GATUS' | 'PULSE'>('PROBES');
  const probes = diagnosticReport.button_probes ?? [];

  return (
    <div className="space-y-3" data-testid="a2a-pillars-telemetry-hub">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11.5px]">
          {(
            [
              ['PROBES', `5-Trụ (${probes.length})`],
              ['GATUS', '4-Hop · Gatus · OEE'],
              ['PULSE', 'Bơm xung Mạch sống'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSub(id)}
              className={`h-7 px-3 rounded-[var(--radius-sm)] cursor-pointer transition-colors ${
                sub === id
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void refreshSnapshot()}
            disabled={isRefreshing}
            className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Quét cổng</span>
          </button>
          <button
            type="button"
            onClick={() => void runFullSelfCheck()}
            disabled={isProbing}
            className="h-7 px-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="w-3 h-3" />
            <span>Kiểm định 5-Trụ</span>
          </button>
        </div>
      </div>

      {sub === 'PROBES' ? (
        <SelfHealthProbesTable report={diagnosticReport} probes={probes} />
      ) : sub === 'GATUS' ? (
        <RadarBridgeTelemetry />
      ) : (
        <CircuitProbePanel />
      )}
    </div>
  );
};
