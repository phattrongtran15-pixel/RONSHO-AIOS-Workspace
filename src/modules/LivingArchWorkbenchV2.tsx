import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { GitBranch, Layers, Network, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  buildLivingArchRepoModel,
  type LivingArchCatalogInput,
} from '../components/architecture/livingArchRepoModel';
import { LivingArchC4Explorer } from '../components/architecture/LivingArchC4Explorer';
import { LivingArchLiveFileGraph } from '../components/architecture/LivingArchLiveFileGraph';
import { LivingArchArchifyPanel } from '../components/architecture/LivingArchArchifyPanel';
import { LivingArchRepoGraphPanel } from '../components/architecture/LivingArchRepoGraphPanel';
import type { ExtendedCatalogInput } from '../components/architecture/liveRepoFileGraphModel';
import {
  runLiveArchifyAudit,
  type AutomationControlSnapshot,
  type ProactiveAuditSnapshot,
} from '../components/architecture/archifyLiveEngine';

type ArchWorkbenchTab = 'C4_EXPLORER' | 'FILE_GRAPH' | 'ARCHIFY' | 'REPO_GRAPH';

export const LivingArchWorkbenchV2: React.FC = () => {
  const [catalog, setCatalog] = useState<LivingArchCatalogInput | null>(null);
  const [automation, setAutomation] = useState<AutomationControlSnapshot | null>(null);
  const [proactiveAudit, setProactiveAudit] = useState<ProactiveAuditSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ArchWorkbenchTab>('C4_EXPLORER');
  const [focusedFolder, setFocusedFolder] = useState<string | null>(null);

  const loadAllLiveSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    const ts = Date.now();
    try {
      const [catRes, autoRes, auditRes] = await Promise.all([
        fetch(`/unified_asset_catalog.json?t=${ts}`, { cache: 'no-store' }),
        fetch(`/automation_control_latest.json?t=${ts}`, { cache: 'no-store' }).catch(() => null),
        fetch(`/proactive_audit_latest.json?t=${ts}`, { cache: 'no-store' }).catch(() => null),
      ]);

      if (!catRes.ok) throw new Error(`HTTP ${catRes.status}`);
      const catJson = (await catRes.json()) as LivingArchCatalogInput & { ok?: boolean };
      if (!catJson || !Array.isArray(catJson.assets)) {
        throw new Error('Dữ liệu danh mục kho kiến trúc không hợp lệ');
      }
      setCatalog(catJson);

      if (autoRes && autoRes.ok) {
        try {
          const autoJson = (await autoRes.json()) as AutomationControlSnapshot;
          setAutomation(autoJson);
        } catch {
          setAutomation(null);
        }
      }

      if (auditRes && auditRes.ok) {
        try {
          const auditJson = (await auditRes.json()) as ProactiveAuditSnapshot;
          setProactiveAudit(auditJson);
        } catch {
          setProactiveAudit(null);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể nạp danh mục kiến trúc kho');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllLiveSources();
  }, [loadAllLiveSources]);

  const model = useMemo(() => (catalog ? buildLivingArchRepoModel(catalog) : null), [catalog]);

  const liveAudit = useMemo(
    () =>
      catalog && model
        ? runLiveArchifyAudit({
            catalog,
            repoModel: model,
            automation,
            proactiveAudit,
          })
        : null,
    [catalog, model, automation, proactiveAudit]
  );

  const handleJumpToC4Folder = (folderName: string) => {
    setFocusedFolder(folderName);
    setActiveTab('C4_EXPLORER');
  };

  const handleJumpToRepoGraph = (folderName: string) => {
    setFocusedFolder(folderName);
    setActiveTab('REPO_GRAPH');
  };

  if (loading && !model) {
    return (
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-[12.5px] text-[var(--text-secondary)]">
        Đang dựng bản đồ Kiến trúc Sống C4, Đồ thị Kho, Archify &amp; Repo Graph từ 3 nguồn dữ liệu thực...
      </div>
    );
  }

  if (error || !model || !liveAudit || !catalog) {
    return (
      <div className="rounded-xl border border-[var(--status-danger)]/40 bg-[var(--bg-surface)] p-6 space-y-3">
        <div className="text-[13px] font-semibold text-[var(--status-danger)]">
          Không thể nạp dữ liệu Kiến trúc Sống: {error || 'Dữ liệu trống'}
        </div>
        <button
          type="button"
          onClick={() => void loadAllLiveSources()}
          className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold cursor-pointer"
        >
          Thử nạp lại
        </button>
      </div>
    );
  }

  const topHub = model.convergenceHubs[0];

  return (
    <div className="space-y-4" data-testid="living-arch-workbench-v2">
      {/* 4 Executive Architecture KPI Cards (100% Live Grounded) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => setActiveTab('C4_EXPLORER')}
          className={`text-left rounded-xl border bg-[var(--bg-surface)] p-3 transition-colors cursor-pointer ${
            activeTab === 'C4_EXPLORER'
              ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="text-[11px] text-[var(--text-muted)]">Cây Thư mục C4 (Kho Sống)</div>
          <div className="mt-0.5 text-[20px] font-semibold tabular-nums text-[var(--text-primary)]">
            {model.stats.topLevelFolderCount} gốc · {model.stats.totalSubfolderCount} con
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
            {model.stats.pathedAssets.toLocaleString()} tệp có đường dẫn · {model.stats.coreBlockCount} mô-đun lõi
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('FILE_GRAPH')}
          className={`text-left rounded-xl border bg-[var(--bg-surface)] p-3 transition-colors cursor-pointer ${
            activeTab === 'FILE_GRAPH'
              ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="text-[11px] text-[var(--text-muted)]">Đồ thị Liên kết &amp; AST Thực</div>
          <div className="mt-0.5 text-[20px] font-semibold tabular-nums text-sky-400">
            {model.stats.flowCount} Flows · {model.stats.toolCount} Tools
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
            {model.stats.skillCount} kỹ năng · {liveAudit.routeAudits.length} tuyến SSOT · 6 cụm AIOS.db
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ARCHIFY')}
          className={`text-left rounded-xl border bg-[var(--bg-surface)] p-3 transition-colors cursor-pointer ${
            activeTab === 'ARCHIFY'
              ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="text-[11px] text-[var(--text-muted)]">Archify · Kiểm định Thực</div>
          <div
            className={`mt-0.5 text-[20px] font-semibold tabular-nums ${
              liveAudit.summary.rulesFail > 0
                ? 'text-rose-400'
                : liveAudit.summary.rulesWarn > 0
                  ? 'text-[var(--status-warn)]'
                  : 'text-[var(--status-ok)]'
            }`}
          >
            {liveAudit.summary.rulesPass}/{liveAudit.rules.length} luật đạt
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
            {liveAudit.routeAudits.length} tuyến thực · {liveAudit.summary.verificationPass}/{liveAudit.summary.verificationTotal} GP-07 PASS
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('REPO_GRAPH')}
          className={`text-left rounded-xl border bg-[var(--bg-surface)] p-3 transition-colors cursor-pointer ${
            activeTab === 'REPO_GRAPH'
              ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
          }`}
        >
          <div className="text-[11px] text-[var(--text-muted)]">Repo Graph · Tâm Hội tụ &amp; AI</div>
          <div
            title={topHub ? `${topHub.folderName}/` : undefined}
            className="mt-1 font-mono-tech text-[15px] sm:text-[17px] font-semibold tabular-nums text-[var(--accent-kicker)] truncate"
          >
            {topHub ? `${topHub.folderName}/` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
            {topHub
              ? `Điểm ${topHub.convergenceScore} · 4 chuẩn xuất AI (CLAUDE/XML/MCP)`
              : 'Phân tích hội tụ quan hệ'}
          </div>
        </button>
      </div>

      {/* Main Unified 4-Pillar Architecture Tab Bar */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
          <div
            role="tablist"
            aria-label="4 Trụ cột Kiến trúc Sống"
            className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]"
          >
            {([
              ['C4_EXPLORER', '1. Bản đồ C4 & Cây Thư mục', Layers],
              ['FILE_GRAPH', '2. Đồ thị Liên kết & AST (Graph)', Network],
              ['ARCHIFY', '3. Archify · Kiểm định Thực & GP-07', ShieldCheck],
              ['REPO_GRAPH', '4. Repo Graph & Context Baseline AI', GitBranch],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  activeTab === id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadAllLiveSources()}
            disabled={loading}
            className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Đồng bộ 3 nguồn kho</span>
          </button>
        </div>

        {/* Active Pillar Body */}
        <div>
          {activeTab === 'C4_EXPLORER' && (
            <LivingArchC4Explorer
              key={focusedFolder ?? 'root'}
              model={model}
              initialFocusFolder={focusedFolder}
              onJumpRepoGraph={handleJumpToRepoGraph}
            />
          )}

          {activeTab === 'FILE_GRAPH' && (
            <LivingArchLiveFileGraph
              catalog={catalog as ExtendedCatalogInput}
              automation={automation}
              onJumpC4Folder={handleJumpToC4Folder}
            />
          )}

          {activeTab === 'ARCHIFY' && (
            <LivingArchArchifyPanel
              catalog={catalog}
              model={model}
              automation={automation}
              audit={liveAudit}
              onJumpFolder={handleJumpToC4Folder}
              onResyncAll={loadAllLiveSources}
            />
          )}

          {activeTab === 'REPO_GRAPH' && (
            <LivingArchRepoGraphPanel
              key={focusedFolder ?? 'hub'}
              catalog={catalog}
              model={model}
              audit={liveAudit}
              focusedFolder={focusedFolder}
              onJumpFolder={handleJumpToC4Folder}
            />
          )}
        </div>
      </div>
    </div>
  );
};
