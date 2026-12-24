import React, { useMemo, useState } from 'react';
import { ArrowUpRight, FolderOpen, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useControlCenter } from '../state/ControlCenterContext';
import { useA2AProtocol } from '../state/A2AProtocolContext';
import { CircuitProbePanel } from './CircuitProbePanel';
import { CodeTopologyMap } from './CodeTopologyMap';
import { BinGuardianPanel } from '../components/BinGuardianPanel';
import { RadarBridgeTelemetry } from '../components/system/RadarBridgeTelemetry';
import { RadarSessionsLocksPanel } from '../components/system/RadarSessionsLocksPanel';
import { SelfHealthA2aIncidentsPane } from '../components/system/SelfHealthProbesTable';
import { ArchMcpBridgeDossier } from '../components/system/ArchMcpBridgeDossier';
import { ArchBootstrapPanel } from '../components/system/ArchBootstrapPanel';
import { AiNoteSoulTab } from '../components/ai-workspace/AiNoteSoulTab';
import { AiMoreToolsTab } from '../components/ai-workspace/AiMoreToolsTab';
import { useAiWorkspaceNavigation } from '../components/ai-workspace/aiWorkspaceStore';
import { ArchReferenceDossierView } from '../components/architecture/ArchReferenceDossierView';
import { GovernanceRuleScannerPage } from '../components/gen3/GovernanceRuleScannerPage';
import { BinGen3CockpitPanel } from '../components/gen3/BinGen3CockpitPanel';
import { BinThreeDomainGraphPanel } from '../components/gen3/BinThreeDomainGraphPanel';
import { Gen3ThreeBoxesPanel } from '../components/gen3/Gen3ThreeBoxesPanel';
import type { ModuleId } from '../types/controlCenter';

export type MoreSubReportId =
  | 'M07_VERIFICATION'
  | 'M05_SAFETY_LOCKS'
  | 'M06_RUNTIME_OPS'
  | 'M12_A2A_INSPECTOR'
  | 'SUB_CIRCUIT_PROBE'
  | 'SUB_CODE_TOPOLOGY'
  | 'SUB_MCP_BRIDGE'
  | 'SUB_BIN_GUARDIAN'
  | 'SUB_AI_NOTE_SOUL'
  | 'SUB_AI_MORE_TOOLS'
  | 'SUB_LIVING_ARCH_V2'
  | 'SUB_GOVERNANCE_RULES';

interface SubReportMeta {
  code: string;
  title: string;
  titleEn: string;
  subtitle: string;
  subtitleEn: string;
  originLabel: string;
  originLabelEn: string;
  originModule: ModuleId;
}

const SUB_REPORT_META: Record<MoreSubReportId, SubReportMeta> = {
  M07_VERIFICATION: { code: 'QA-LEDGER', title: 'Trạm Kiểm Định Độc Lập GP-07', titleEn: 'GP-07 Independent QA Station', subtitle: 'Biên lai kiểm định chéo và trạng thái sẵn sàng chốt.', subtitleEn: 'Cross-family QA receipts and acceptance readiness.', originLabel: 'Cổng Duyệt', originLabelEn: 'Work Gate', originModule: 'M03_WORK' },
  M05_SAFETY_LOCKS: { code: 'LOCKS', title: 'Phiên AI & Khóa Tệp Độc Quyền', titleEn: 'AI Sessions & File Locks', subtitle: 'Phiên đang kết nối và khóa tệp FCFS.', subtitleEn: 'Active AI sessions and FCFS file locks.', originLabel: 'Sức khỏe', originLabelEn: 'System Health', originModule: 'M16_SELF_HEALTH' },
  M06_RUNTIME_OPS: { code: 'UPTIME-OPS', title: 'Hạ Tầng Mạng & Uptime', titleEn: 'Network & Runtime Ops', subtitle: 'Độ trễ API đa chặng và cổng dịch vụ.', subtitleEn: 'Multi-hop API latency and live services.', originLabel: 'Sức khỏe', originLabelEn: 'System Health', originModule: 'M16_SELF_HEALTH' },
  M12_A2A_INSPECTOR: { code: 'AGENTS-DLQ', title: 'Liên Kết Tác Nhân & DLQ', titleEn: 'Agent Links & DLQ', subtitle: 'Đội hình A2A, hàng đợi lỗi DLQ và sự cố.', subtitleEn: 'A2A agent fleet, DLQ queue and incidents.', originLabel: 'Sức khỏe', originLabelEn: 'System Health', originModule: 'M16_SELF_HEALTH' },
  SUB_CIRCUIT_PROBE: { code: 'PROBES', title: 'Kiểm Thử Chủ Động (Probes)', titleEn: 'Synthetic Health Probes', subtitle: 'Kiểm thử tự động hóa, 10 Khối và Cấu hình.', subtitleEn: '3-layer synthetic probes across core blocks.', originLabel: 'Sức khỏe', originLabelEn: 'System Health', originModule: 'M16_SELF_HEALTH' },
  SUB_CODE_TOPOLOGY: { code: 'CODE-DEPS', title: 'Bản Đồ Phụ Thuộc Mã Nguồn', titleEn: 'Code Dependency Map', subtitle: 'Đồ thị phụ thuộc AST, API và DB.', subtitleEn: 'AST, API and DB dependency graph.', originLabel: 'Kiến trúc', originLabelEn: 'Architecture', originModule: 'M08_ARCHITECTURE' },
  SUB_MCP_BRIDGE: { code: 'MCP-GW', title: 'Cổng Kết Nối MCP Đa Phiên', titleEn: 'MCP Gateway & Integrations', subtitle: 'Hồ sơ Cổng MCP và 6 nhóm công cụ.', subtitleEn: 'Multi-session MCP gateway and tools.', originLabel: 'Kiến trúc', originLabelEn: 'Architecture', originModule: 'M08_ARCHITECTURE' },
  SUB_BIN_GUARDIAN: { code: 'HYGIENE', title: 'Cách Ly & Dọn Dẹp B09', titleEn: 'B09 Quarantine & Hygiene', subtitle: 'Vùng cách ly 7 ngày và rà soát tệp.', subtitleEn: '7-day quarantine and territory hygiene.', originLabel: 'Kiến trúc', originLabelEn: 'Architecture', originModule: 'M08_ARCHITECTURE' },
  SUB_AI_NOTE_SOUL: { code: 'AI-MEMORY', title: 'Bộ Nhớ & Nhân Cách AI 5 Tầng', titleEn: '5-Layer AI Memory & Soul', subtitle: 'Tri thức truyền thừa và nguyên tắc vận hành.', subtitleEn: 'Lineage memory and AI operating rules.', originLabel: 'Trợ lý AI', originLabelEn: 'AI Chat', originModule: 'M17_AI_STEWARD' },
  SUB_AI_MORE_TOOLS: { code: 'AI-TOOLS', title: 'Tiện Ích AI Mở Rộng', titleEn: 'Extended AI Utilities', subtitle: 'Keys · Pipeline · Spaces · Fleet · Plugins.', subtitleEn: 'Keys · Pipeline · Spaces · Fleet · Plugins.', originLabel: 'Trợ lý AI', originLabelEn: 'AI Chat', originModule: 'M17_AI_STEWARD' },
  SUB_LIVING_ARCH_V2: { code: 'ARCH-REF', title: 'Hồ Sơ Kiến Trúc 4 Tầng & MCP', titleEn: '4-Layer Architecture & MCP', subtitle: 'Sơ đồ AIOS 4 Tầng + 2 Ray & cổng :8001.', subtitleEn: '4-layer + 2-rail blueprint and :8001 MCP.', originLabel: 'Kiến trúc', originLabelEn: 'Architecture', originModule: 'M08_ARCHITECTURE' },
  SUB_GOVERNANCE_RULES: { code: 'GOV-SCAN', title: 'Máy Quét Tuân Thủ Rule', titleEn: 'Governance Rule Scanner', subtitle: 'Quét Xanh-Vàng-Đỏ 8 Hợp đồng & Gen 3.', subtitleEn: 'Live Green-Yellow-Red compliance scan.', originLabel: 'Kiến trúc', originLabelEn: 'Architecture', originModule: 'M08_ARCHITECTURE' },
};

const StandaloneGp07View: React.FC = () => {
  const { bi } = useI18n();
  const { snapshot, selectEntity } = useControlCenter();
  const [dedup, setDedup] = useState(true);

  const verifications = useMemo(() => {
    const raw = snapshot.verifications ?? [];
    if (!dedup) return raw;
    const seen = new Set<string>();
    return raw.filter((v) => {
      if (seen.has(v.workId)) return false;
      seen.add(v.workId);
      return true;
    });
  }, [snapshot.verifications, dedup]);

  const verifiedWithoutReceipt = useMemo(() => {
    const withReceipt = new Set((snapshot.verifications ?? []).map((v) => v.workId));
    return snapshot.works.filter((w) => w.state === 'VERIFIED' && !withReceipt.has(w.id));
  }, [snapshot.works, snapshot.verifications]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)]">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>
            Tổng biên lai hiển thị: <strong className="text-[var(--text-primary)]">{verifications.length}</strong> · Chờ biên lai độc lập:{' '}
            <strong className="text-amber-400">{verifiedWithoutReceipt.length}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDedup((v) => !v)}
          className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
        >
          {dedup ? 'Đang gom theo Work (Bấm để hiện tất cả)' : 'Đang hiện tất cả (Bấm để gom)'}
        </button>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12.5px]">
          <thead className="bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] font-mono-tech text-[10.5px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="py-2.5 px-3">Mã Biên lai</th>
              <th className="py-2.5 px-3">Công việc (Work ID)</th>
              <th className="py-2.5 px-3">Người thực thi</th>
              <th className="py-2.5 px-3">Trọng tài độc lập</th>
              <th className="py-2.5 px-3">Kết luận</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {verifications.length === 0 && verifiedWithoutReceipt.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                  Chưa có biên lai kiểm định chất lượng độc lập nào trong bản Snapshot hiện tại.
                </td>
              </tr>
            ) : (
              <>
                {verifications.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => selectEntity({ type: 'WORK', id: v.workId }, true)}
                    className="hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono-tech text-[11.5px] text-[var(--text-muted)]">{v.id}</td>
                    <td className="py-2.5 px-3 font-mono-tech font-semibold text-[var(--accent-kicker)]">{v.workId}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{v.builderActor}</td>
                    <td className="py-2.5 px-3 text-[var(--text-primary)]">{v.verifierActor}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono-tech text-[11px] font-semibold text-emerald-400">{v.verdict}</span>
                    </td>
                  </tr>
                ))}
                {verifiedWithoutReceipt.map((w) => (
                  <tr
                    key={w.id}
                    onClick={() => selectEntity({ type: 'WORK', id: w.id }, true)}
                    className="hover:bg-[var(--bg-hover)] cursor-pointer bg-amber-500/5"
                  >
                    <td className="py-2.5 px-3 font-mono-tech text-[11px] text-amber-400">CHƯA CÓ BIÊN LAI</td>
                    <td className="py-2.5 px-3 font-mono-tech font-semibold text-[var(--text-primary)]">{w.id}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{w.ownerActorId}</td>
                    <td className="py-2.5 px-3 text-amber-300">Cần Verifier khác họ</td>
                    <td className="py-2.5 px-3 font-mono-tech text-[11px] text-amber-400">VERIFIED</td>
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const StandaloneMcpBridgeView: React.FC = () => {
  const [view, setView] = useState<'MCP_BRIDGE' | 'BOOTSTRAP'>('MCP_BRIDGE');
  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[12px]">
        <button
          type="button"
          onClick={() => setView('MCP_BRIDGE')}
          className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
            view === 'MCP_BRIDGE'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Hồ sơ Cổng Kết nối MCP Đa phiên
        </button>
        <button
          type="button"
          onClick={() => setView('BOOTSTRAP')}
          className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
            view === 'BOOTSTRAP'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Tích hợp 6 Nhóm Công cụ Kỹ thuật
        </button>
      </div>
      {view === 'MCP_BRIDGE' ? <ArchMcpBridgeDossier /> : <ArchBootstrapPanel />}
    </div>
  );
};

const StandaloneAiMoreToolsView: React.FC = () => {
  const { pinnedIds, navState, togglePin, navigateTab } = useAiWorkspaceNavigation();
  return (
    <AiMoreToolsTab
      pinnedIds={pinnedIds}
      activeTool={navState.activeTool}
      onTogglePin={togglePin}
      onOpenTool={(toolId) => navigateTab('more', toolId)}
    />
  );
};

export const MoreSubReportHost: React.FC<{ reportId: MoreSubReportId }> = ({ reportId }) => {
  const { bi } = useI18n();
  const { snapshot, selectEntity, navigate } = useControlCenter();
  const { dataset: a2a } = useA2AProtocol();
  const meta = SUB_REPORT_META[reportId];

  const renderBody = () => {
    switch (reportId) {
      case 'M07_VERIFICATION':
        return <StandaloneGp07View />;
      case 'M05_SAFETY_LOCKS':
        return <RadarSessionsLocksPanel />;
      case 'M06_RUNTIME_OPS':
        return <RadarBridgeTelemetry />;
      case 'M12_A2A_INSPECTOR':
        return (
          <SelfHealthA2aIncidentsPane
            agents={a2a.agents}
            incidents={snapshot.incidents}
            onInspectIncident={(id) => selectEntity({ type: 'INCIDENT', id }, true)}
          />
        );
      case 'SUB_CIRCUIT_PROBE':
        return <CircuitProbePanel />;
      case 'SUB_CODE_TOPOLOGY':
        return <CodeTopologyMap />;
      case 'SUB_MCP_BRIDGE':
        return <StandaloneMcpBridgeView />;
      case 'SUB_BIN_GUARDIAN':
        return (
          <div className="space-y-4">
            <BinGen3CockpitPanel />
            <BinThreeDomainGraphPanel />
            <Gen3ThreeBoxesPanel />
            <BinGuardianPanel onNavigateModule={(mod) => navigate(mod as ModuleId)} />
          </div>
        );
      case 'SUB_AI_NOTE_SOUL':
        return <AiNoteSoulTab />;
      case 'SUB_AI_MORE_TOOLS':
        return <StandaloneAiMoreToolsView />;
      case 'SUB_LIVING_ARCH_V2':
        return <ArchReferenceDossierView />;
      case 'SUB_GOVERNANCE_RULES':
        return <GovernanceRuleScannerPage />;
    }
  };

  const isFullWidthReport =
    reportId === 'SUB_LIVING_ARCH_V2' || reportId === 'SUB_GOVERNANCE_RULES';

  return (
    <div
      data-testid={`more-subreport-${reportId}`}
      className={
        isFullWidthReport
          ? 'w-full max-w-none px-3 sm:px-5 py-3 space-y-3'
          : 'max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4'
      }
    >
      <header className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] text-[var(--accent-kicker)]">
            <span className="inline-flex items-center gap-1 font-bold">
              <FolderOpen className="w-3.5 h-3.5" />
              {meta.code}
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-muted)]">{bi(meta.originLabel, meta.originLabelEn)}</span>
          </div>
          <h1 className="mt-0.5 font-display text-[19px] sm:text-[21px] font-semibold tracking-tight text-[var(--text-primary)]">
            {bi(meta.title, meta.titleEn)}
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)]">{bi(meta.subtitle, meta.subtitleEn)}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate(meta.originModule)}
          className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <span>{bi(meta.originLabel, meta.originLabelEn)}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
        </button>
      </header>

      <section className="min-w-0">{renderBody()}</section>
    </div>
  );
};
