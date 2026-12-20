import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, FileCheck2, GitBranch, Layers, Radio, Wrench } from 'lucide-react';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import { ArchAiOsBlueprint, type BlueprintMetrics } from './ArchAiOsBlueprint';
import { ArchDependencyGraphPanel, type GraphEdgeMode } from './ArchDependencyGraphPanel';
import { GEN2_CONTRACT_BASELINES, GEN2_SSOT_FILES } from './archSpecData';
import { ArchMcpBridgeDossier } from '../system/ArchMcpBridgeDossier';
import { ArchBootstrapPanel } from '../system/ArchBootstrapPanel';
import { fetchCanary10Core, type CanaryStepItem } from '../../modules/TenCoreCanaryPanel';
import type { ArchitectureGraphPayload } from '../../data/systemArchitectureInventory';
import type { UnifiedAssetCatalogPayload } from '../assets/unifiedAssetTypes';

type RefDossierTab = 'BLUEPRINT' | 'MCP_BRIDGE' | 'BOOTSTRAP' | 'CORE_14_GRAPH';

export const ArchReferenceDossierView: React.FC = () => {
  const { snapshot, selectEntity, navigate } = useControlCenter();
  const { config } = useAiosAdapter();

  const [activeTab, setActiveTab] = useState<RefDossierTab>(() => {
    try {
      const v = sessionStorage.getItem('ronsho_arch_initial_tab');
      if (v) {
        sessionStorage.removeItem('ronsho_arch_initial_tab');
        if (v === 'MCP_BRIDGE' || v === 'BRIDGE_AI') return 'MCP_BRIDGE';
        if (v === 'BOOTSTRAP') return 'BOOTSTRAP';
        if (v === 'CORE_14_GRAPH') return 'CORE_14_GRAPH';
      }
    } catch {
      // ignore storage errors
    }
    return 'BLUEPRINT';
  });

  const [graphData, setGraphData] = useState<ArchitectureGraphPayload | null>(null);
  const [catalog, setCatalog] = useState<UnifiedAssetCatalogPayload | null>(null);
  const [canaryByBlock, setCanaryByBlock] = useState<Record<string, CanaryStepItem>>({});
  const [selectedGraphBlock, setSelectedGraphBlock] = useState<string>('ALL');
  const [edgeMode, setEdgeMode] = useState<GraphEdgeMode>('AST');

  const blocks = snapshot.blocks ?? [];

  useEffect(() => {
    let alive = true;
    void fetchCanary10Core().then((d) => {
      if (!alive || !d?.steps) return;
      const next: Record<string, CanaryStepItem> = {};
      for (const s of d.steps) next[s.block_id] = s;
      setCanaryByBlock(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (config.mode === 'MOCK') {
      setGraphData(null);
      return;
    }
    fetch('/api/system/architecture-graph')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ArchitectureGraphPayload | null) => {
        if (alive && d?.ok) setGraphData(d);
      })
      .catch(() => {});
    fetch(`/unified_asset_catalog.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: UnifiedAssetCatalogPayload | null) => {
        if (alive && d?.ok) setCatalog(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [config.mode]);

  const driftedBlockIds = useMemo(
    () => new Set(blocks.filter((b) => b.comparison === 'DRIFT' || !b.boxContractPresent || !b.astParse).map((b) => b.id)),
    [blocks]
  );

  const canaryValues = useMemo(() => Object.values(canaryByBlock), [canaryByBlock]);
  const canaryPassed = useMemo(() => canaryValues.filter((s) => s.ok).length, [canaryValues]);
  const cycleCount = graphData?.core_block_mutual_cycles?.length ?? 0;

  const metrics = useMemo<BlueprintMetrics>(
    () => ({
      aiSurfaces: graphData?.live_inventory?.ai_surfaces ?? 10,
      productsCount: catalog?.summary?.products_total ?? graphData?.live_inventory?.products_count ?? 9,
      coreModules: graphData?.live_inventory?.core_modules ?? blocks.length,
      corePyFiles:
        catalog?.summary?.core_py_files ??
        graphData?.live_inventory?.core_py_files ??
        blocks.reduce((a, b) => a + (b.pythonFiles || 0), 0),
      toolsTotal: catalog?.summary?.tools_total ?? 55,
      skillsSsot: catalog?.summary?.skills_ssot_disk ?? graphData?.live_inventory?.skills_ssot ?? 80,
      flowsTotal: catalog?.summary?.flows_total ?? 35,
      dbAssetsTotal: catalog?.summary?.db_assets_total ?? 2115,
      misplacedAssets: catalog?.summary?.placement_counts?.MISPLACED_RECOMMEND_MOVE ?? 0,
      registryValid: catalog?.summary?.registry_valid ?? graphData?.live_inventory?.master_cards_valid ?? 20,
      registryTotal: catalog?.summary?.registry_total ?? graphData?.live_inventory?.master_cards_total ?? 20,
      astEdges: graphData?.ast_edges?.length ?? 27,
      sopEdges: graphData?.sop_edges?.length ?? 21,
      mutualCycles: cycleCount,
      onlineServices: snapshot.services.filter((s) => s.semanticStatus === 'ONLINE').length,
      totalServices: snapshot.services.length,
      canaryPassed,
      canaryTotal: canaryValues.length,
    }),
    [graphData, catalog, blocks, cycleCount, snapshot.services, canaryPassed, canaryValues.length]
  );

  const openBlockDetail = (bid: string) => {
    const blk = blocks.find((b) => b.id.toUpperCase() === bid.toUpperCase());
    if (blk) selectEntity({ type: 'BLOCK', id: blk.id }, true);
  };

  return (
    <div data-testid="arch-reference-dossier-view" className="space-y-4">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Hồ sơ Tham chiếu Kiến trúc 4 Tầng & MCP" className="flex flex-wrap items-center gap-1">
          {([
            ['BLUEPRINT', '1. Sơ đồ 4 Tầng + 2 Ray Dọc', Layers],
            ['MCP_BRIDGE', '2. Hồ sơ Cổng MCP Đa phiên (:8001)', Radio],
            ['BOOTSTRAP', '3. Tích hợp 6 Nhóm Công cụ Kỹ thuật', Wrench],
            ['CORE_14_GRAPH', '4. Đồ thị 14 Nút & 13 Quy chuẩn Nền', GitBranch],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`h-8 px-3 rounded-lg border text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => navigate('M08_ARCHITECTURE')}
          className="h-8 px-3 rounded-lg border border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/10 text-[var(--accent-kicker)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Mở Kiến trúc Sống & 8 Hợp đồng (SYS-07)</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {activeTab === 'BLUEPRINT' && (
        <ArchAiOsBlueprint
          metrics={metrics}
          canaryByBlock={canaryByBlock}
          driftedBlockIds={driftedBlockIds}
          onSelectBlock={openBlockDetail}
          onInspectBlockGraph={(bid) => {
            setSelectedGraphBlock(bid);
            setActiveTab('CORE_14_GRAPH');
          }}
          onNavigateModule={navigate}
          onOpenContracts={() => {
            try {
              sessionStorage.setItem('ronsho_arch_initial_tab', 'CONTRACTS');
            } catch {}
            navigate('M08_ARCHITECTURE');
          }}
          onOpenBridge={() => setActiveTab('MCP_BRIDGE')}
        />
      )}

      {activeTab === 'MCP_BRIDGE' && <ArchMcpBridgeDossier />}

      {activeTab === 'BOOTSTRAP' && <ArchBootstrapPanel />}

      {activeTab === 'CORE_14_GRAPH' && (
        <div className="space-y-3.5">
          <ArchDependencyGraphPanel
            graphData={graphData}
            isMockMode={config.mode === 'MOCK'}
            selectedBlock={selectedGraphBlock}
            onSelectBlock={setSelectedGraphBlock}
            edgeMode={edgeMode}
            onChangeEdgeMode={setEdgeMode}
          />
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2 text-[11.5px]">
            <div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--accent-kicker)] inline-flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>13 Quy chuẩn Nền Gen-2 & {GEN2_SSOT_FILES.length} Tệp Hiến pháp SSOT</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
              {GEN2_CONTRACT_BASELINES.map((cb) => (
                <div key={cb.code} className="px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                  <strong className="font-mono-tech text-[var(--accent-kicker)] mr-1.5">{cb.code} ({cb.scope}):</strong>
                  <span className="text-[var(--text-secondary)]">{cb.rule}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
