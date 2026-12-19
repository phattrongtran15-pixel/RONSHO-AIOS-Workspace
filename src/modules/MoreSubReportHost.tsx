import React, { useMemo, useState } from 'react';
import { ArrowUpRight, FolderOpen, ShieldCheck } from 'lucide-react';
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
  | 'SUB_AI_MORE_TOOLS';

interface SubReportMeta {
  code: string;
  title: string;
  subtitle: string;
  originLabel: string;
  originModule: ModuleId;
}

const SUB_REPORT_META: Record<MoreSubReportId, SubReportMeta> = {
  M07_VERIFICATION: {
    code: 'MORE-GP07',
    title: 'Kiểm định Độc lập GP-07',
    subtitle: 'Sổ biên lai xác minh độc lập (khác họ AI thực thi) và các công việc đã VERIFIED chờ biên lai.',
    originLabel: 'Công việc & Phê duyệt',
    originModule: 'M03_WORK',
  },
  M05_SAFETY_LOCKS: {
    code: 'MORE-LOCK',
    title: 'Phiên AI & Khóa File FCFS',
    subtitle: 'Danh sách phiên AI đang kết nối, trạng thái khóa tệp ưu tiên đến trước (FCFS) và xung đột khóa.',
    originLabel: 'Giám sát Hệ thống (5-Trụ)',
    originModule: 'M16_SELF_HEALTH',
  },
  M06_RUNTIME_OPS: {
    code: 'MORE-4HOP',
    title: 'Hạ tầng 4-Hop · Gatus · OEE',
    subtitle: 'Giám sát đường truyền 4 chặng, trạng thái cổng Gatus và hiệu suất vận hành OEE 24 giờ.',
    originLabel: 'Giám sát Hệ thống (5-Trụ)',
    originModule: 'M16_SELF_HEALTH',
  },
  M12_A2A_INSPECTOR: {
    code: 'MORE-A2A',
    title: 'A2A Protocol & Sự cố',
    subtitle: 'Đội tác nhân A2A, hàng đợi thư lỗi (DLQ) và danh sách sự cố hạ tầng đang mở.',
    originLabel: 'Giám sát Hệ thống (5-Trụ)',
    originModule: 'M16_SELF_HEALTH',
  },
  SUB_CIRCUIT_PROBE: {
    code: 'MORE-PROBE',
    title: 'Bơm xung Mạch sống (Circuit Probe)',
    subtitle: 'Kiểm thử chủ động 3 chế độ: Automation thật/giả, tuyến 10 khối lõi và hợp đồng BOX_CONTRACT.',
    originLabel: 'Giám sát Hệ thống (5-Trụ)',
    originModule: 'M16_SELF_HEALTH',
  },
  SUB_CODE_TOPOLOGY: {
    code: 'MORE-AST',
    title: 'Mạch Source Code (AST · API · DB)',
    subtitle: 'Bản đồ phụ thuộc mã nguồn, tuyến API, bảng dữ liệu và bán kính ảnh hưởng (Blast Radius).',
    originLabel: 'Kiến trúc Hệ thống',
    originModule: 'M08_ARCHITECTURE',
  },
  SUB_MCP_BRIDGE: {
    code: 'MORE-MCP',
    title: 'Cầu nối MCP & Công cụ Kỹ thuật AI',
    subtitle: 'Hồ sơ cầu nối MCP đa phiên (cổng :8001) và góc nhìn nạp ngữ cảnh 6 công cụ kỹ thuật.',
    originLabel: 'Kiến trúc Hệ thống',
    originModule: 'M08_ARCHITECTURE',
  },
  SUB_BIN_GUARDIAN: {
    code: 'MORE-BIN',
    title: 'Thủ vệ BIN (Bin Guardian)',
    subtitle: 'Giám sát khu vực cách ly tệp, kiểm định rác an toàn và nhật ký bảo vệ thư mục hệ thống.',
    originLabel: 'Kiến trúc Hệ thống',
    originModule: 'M08_ARCHITECTURE',
  },
  SUB_AI_NOTE_SOUL: {
    code: 'MORE-SOUL',
    title: 'Note & Soul 5-Tầng (AI)',
    subtitle: 'Sổ tay tri thức AI 5 tầng ngữ cảnh và cấu hình linh hồn/nguyên tắc vận hành cho trợ lý.',
    originLabel: 'AI Chat & Steward',
    originModule: 'M17_AI_STEWARD',
  },
  SUB_AI_MORE_TOOLS: {
    code: 'MORE-AI9',
    title: 'Kho 9 Công cụ AI Mở rộng',
    subtitle: 'Định tuyến 8 Key · Pipeline Chat · Spaces · Plan · Auto 24/7 · Fleet · Plugins · Changelog · Design Contract.',
    originLabel: 'AI Chat & Steward',
    originModule: 'M17_AI_STEWARD',
  },
};

const StandaloneGp07View: React.FC = () => {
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
                  Chưa có biên lai kiểm định GP-07 nào trong bản Snapshot hiện tại.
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
          Hồ sơ Cầu nối MCP Đa phiên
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
          Góc nhìn AI & 6 Công cụ Kỹ thuật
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
        return <BinGuardianPanel onNavigateModule={(mod) => navigate(mod as ModuleId)} />;
      case 'SUB_AI_NOTE_SOUL':
        return <AiNoteSoulTab />;
      case 'SUB_AI_MORE_TOOLS':
        return <StandaloneAiMoreToolsView />;
    }
  };

  return (
    <div data-testid={`more-subreport-${reportId}`} className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
      <header className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] text-[var(--accent-kicker)]">
            <span className="inline-flex items-center gap-1 font-bold">
              <FolderOpen className="w-3.5 h-3.5" />
              MORE
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span>{meta.code}</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-muted)]">Tách từ: {meta.originLabel}</span>
          </div>
          <h1 className="mt-0.5 font-display text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            {meta.title}
          </h1>
          <p className="text-[12.5px] text-[var(--text-secondary)]">{meta.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate(meta.originModule)}
          className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <span>Mở trang gốc ({meta.originLabel})</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
        </button>
      </header>

      <section className="min-w-0">{renderBody()}</section>
    </div>
  );
};
