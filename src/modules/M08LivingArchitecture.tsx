import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Database, Eye, GitBranch, Layers, Radio, ShieldCheck } from 'lucide-react';
import { useControlCenter } from '../state/ControlCenterContext';
import { LivingArchWorkbenchV2 } from './LivingArchWorkbenchV2';
import { CodeTopologyMap } from './CodeTopologyMap';
import { ChatTruthExportBar } from './ChatTruthExportBar';
import { BinGuardianPanel, BinSeedIcon } from '../components/BinGuardianPanel';
import {
  CoreBlocksAndContractsPanel,
  type CorePanelSectionId,
} from '../components/architecture/CoreBlocksAndContractsPanel';
import { GEN2_MODULES } from '../components/architecture/archSpecData';
import { fetchCanary10Core, type CanaryStepItem } from './TenCoreCanaryPanel';
import { Gen3BaselineSealPanel } from '../components/gen3/Gen3BaselineSealPanel';

type Sys07ViewMode = 'LIVING_AND_CONTRACTS' | 'CODE_TOPOLOGY' | 'BIN_HYGIENE';

export const M08LivingArchitecture: React.FC = () => {
  const { snapshot, selectEntity, navigate } = useControlCenter();
  const [viewMode, setViewMode] = useState<Sys07ViewMode>('LIVING_AND_CONTRACTS');
  const [contractSection, setContractSection] = useState<CorePanelSectionId>('CONTRACTS_8');
  const [canaryByBlock, setCanaryByBlock] = useState<Record<string, CanaryStepItem>>({});

  const blocks = snapshot.blocks ?? [];

  useEffect(() => {
    try {
      const v = sessionStorage.getItem('ronsho_arch_initial_tab');
      if (!v) return;
      if (v === 'MCP_BRIDGE' || v === 'BOOTSTRAP' || v === 'BRIDGE_AI') {
        navigate('SUB_LIVING_ARCH_V2');
        return;
      }
      sessionStorage.removeItem('ronsho_arch_initial_tab');
      if (v === 'CODE_TOPOLOGY' || v === 'GRAPH') setViewMode('CODE_TOPOLOGY');
      else if (v === 'BIN') setViewMode('BIN_HYGIENE');
      else if (v === 'MODULES') {
        setViewMode('LIVING_AND_CONTRACTS');
        setContractSection('BLOCKS_10');
      } else if (v === 'CONTRACTS') {
        setViewMode('LIVING_AND_CONTRACTS');
        setContractSection('CONTRACTS_8');
      }
    } catch {
      // ignore storage errors
    }
  }, [navigate]);

  useEffect(() => {
    let alive = true;
    void fetchCanary10Core().then((d) => {
      if (!alive || !d?.steps) return;
      const m: Record<string, CanaryStepItem> = {};
      for (const s of d.steps) m[s.block_id] = s;
      setCanaryByBlock(m);
    });
    return () => {
      alive = false;
    };
  }, []);

  const issueBlocks = useMemo(
    () => blocks.filter((b) => b.comparison === 'DRIFT' || !b.boxContractPresent || !b.astParse),
    [blocks]
  );
  const driftedBlockIds = useMemo(() => new Set(issueBlocks.map((b) => b.id)), [issueBlocks]);
  const matchCount = blocks.filter((b) => b.comparison === 'MATCH_PREFIX').length;

  const openBlockDetail = (bid: string) => {
    const blk = blocks.find((b) => b.id.toUpperCase() === bid.toUpperCase());
    if (blk) selectEntity({ type: 'BLOCK', id: blk.id }, true);
  };

  const openCanaryInTrace = (blockId: string) => {
    try {
      sessionStorage.setItem('ronsho_focus_canary_block', blockId);
    } catch {}
    navigate('M14_AGENT_LIVE_TRACE');
  };

  const openCircuitProbeInRadar = () => {
    try {
      sessionStorage.setItem('ronsho_radar_initial_tab', 'CIRCUIT_PROBE');
    } catch {}
    navigate('M16_SELF_HEALTH');
  };

  return (
    <div
      data-testid="module-m08-architecture"
      className="w-full min-h-[calc(100dvh-3.2rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 md:pb-8"
    >
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 md:sticky md:top-12 md:z-20 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 md:px-7 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono-tech text-[10.5px] uppercase tracking-[0.1em] text-[var(--accent-kicker)]">
              <span className="px-1.5 py-0.5 rounded border border-[var(--accent-primary)]/40 font-bold">SYS-07</span>
              <span>SYSTEM CONTROL · KIẾN TRÚC SỐNG C4 & BỘ 8 HỢP ĐỒNG 3 TẦNG (v4.0)</span>
            </div>
            <h1 className="mt-0.5 font-display text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
              Kiến trúc Sống & Hợp đồng Hệ thống
            </h1>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Bản đồ C4 · File Graph · Archify · Repo Graph, 8 Hợp đồng (C-01..C-08) & 10 Khối B01–B10 ({matchCount}/{blocks.length}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('SUB_LIVING_ARCH_V2')}
              className="h-8 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
              <span>Hồ sơ 4 Tầng & MCP → MORE-16</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('M09_ASSETS')}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--accent-kicker)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Tài sản → SYS-04</span>
            </button>
            <button
              type="button"
              onClick={openCircuitProbeInRadar}
              className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Probes → SYS-05</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-4 md:px-7 py-4 space-y-4">
        {issueBlocks.length > 0 && (
          <section className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 space-y-2">
            <div className="flex items-center gap-2 font-mono-tech text-[11px] font-bold uppercase text-[var(--data-coral)]">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Cảnh báo lệch mã băm BOX_CONTRACT ({issueBlocks.length} khối)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {issueBlocks.map((b) => (
                <div key={b.id} className="rounded-lg border border-rose-500/35 bg-[var(--bg-surface)] px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-[12px]">
                    <span className="font-mono-tech font-bold text-[var(--data-coral)] mr-1.5">{b.id}</span>
                    <span className="font-medium">{b.name}</span>
                    <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)] truncate">
                      {GEN2_MODULES[b.id]?.path ?? b.facade} · {b.comparison}
                    </div>
                  </div>
                  <button type="button" onClick={() => openBlockDetail(b.id)} className="h-7 px-2.5 rounded border border-[var(--border-strong)] text-[11px] inline-flex items-center gap-1 shrink-0 cursor-pointer">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Chi tiết →</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="Chế độ điều hành Kiến trúc Sống SYS-07" className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[12px] overflow-x-auto whitespace-nowrap max-w-full">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'LIVING_AND_CONTRACTS'}
              onClick={() => setViewMode('LIVING_AND_CONTRACTS')}
              className={`px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'LIVING_AND_CONTRACTS'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Kiến trúc Sống (C4 · Graph · Archify) & 8 Hợp đồng</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'CODE_TOPOLOGY'}
              onClick={() => setViewMode('CODE_TOPOLOGY')}
              className={`px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'CODE_TOPOLOGY'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Bản đồ Phụ thuộc AST · API · DB</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'BIN_HYGIENE'}
              onClick={() => setViewMode('BIN_HYGIENE')}
              className={`px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'BIN_HYGIENE'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BinSeedIcon size={13} />
              <span>Cách ly & Vệ sinh B09</span>
            </button>
          </div>
          <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
            HEAD: {snapshot.meta.gitHead ? snapshot.meta.gitHead.slice(0, 8) : '—'} · {snapshot.meta.version}
          </span>
        </div>

        {viewMode === 'LIVING_AND_CONTRACTS' && (
          <div className="space-y-4">
            <LivingArchWorkbenchV2 />
            <Gen3BaselineSealPanel />
            <CoreBlocksAndContractsPanel
              blocks={blocks}
              canaryByBlock={canaryByBlock}
              driftedBlockIds={driftedBlockIds}
              onSelectBlock={openBlockDetail}
              onOpenCanaryInTrace={openCanaryInTrace}
              onOpenBlockInGraph={() => setViewMode('CODE_TOPOLOGY')}
              initialSection={contractSection}
            />
          </div>
        )}

        {viewMode === 'CODE_TOPOLOGY' && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[13px] text-[var(--text-primary)]">Bản đồ Phụ thuộc Mã nguồn & Bán kính Ảnh hưởng (AST · API · DB)</strong>
              <ChatTruthExportBar mode="arch" />
            </div>
            <CodeTopologyMap />
          </div>
        )}

        {viewMode === 'BIN_HYGIENE' && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
            <BinGuardianPanel onNavigateModule={(mod) => navigate(mod as Parameters<typeof navigate>[0])} />
          </div>
        )}
      </div>
    </div>
  );
};
