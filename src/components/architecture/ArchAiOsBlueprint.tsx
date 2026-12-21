import React from 'react';
import {
  Activity,
  ArrowUpRight,
  Cpu,
  Database,
  FileCheck2,
  GitBranch,
  Layers,
  Radio,
  Server,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { ModuleId } from '../../types/controlCenter';
import type { CanaryStepItem } from '../../modules/TenCoreCanaryPanel';
import { CORE_BLOCK_ORDER, GEN2_MODULES, GROUP_LABEL } from './archSpecData';

export interface BlueprintMetrics {
  aiSurfaces: number;
  productsCount: number;
  coreModules: number;
  corePyFiles: number;
  toolsTotal: number;
  skillsSsot: number;
  flowsTotal: number;
  dbAssetsTotal: number;
  misplacedAssets: number;
  registryValid: number;
  registryTotal: number;
  astEdges: number;
  sopEdges: number;
  mutualCycles: number;
  onlineServices: number;
  totalServices: number;
  canaryPassed: number;
  canaryTotal: number;
}

interface Props {
  metrics: BlueprintMetrics;
  canaryByBlock: Record<string, CanaryStepItem>;
  driftedBlockIds: Set<string>;
  onSelectBlock: (blockId: string) => void;
  onInspectBlockGraph: (blockId: string) => void;
  onNavigateModule: (mod: ModuleId) => void;
  onOpenContracts: () => void;
  onOpenBridge: () => void;
}

const GHOST_LINK =
  'h-7 px-2.5 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] bg-transparent hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap';

const RAIL_LINK =
  'w-full h-8 px-2.5 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-between gap-1.5 cursor-pointer transition-colors';

const TIER_TAG =
  'px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] font-mono-tech text-[10.5px] font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0';

const SUB_CELL =
  'rounded-[var(--radius-sm)] bg-[var(--bg-surface)]/80 border border-[var(--border-hairline)] px-3 py-2.5 space-y-1';

export const ArchAiOsBlueprint: React.FC<Props> = ({
  metrics,
  canaryByBlock,
  driftedBlockIds,
  onSelectBlock,
  onInspectBlockGraph,
  onNavigateModule,
  onOpenContracts,
  onOpenBridge,
}) => (
  <div data-testid="sys07-aios-4layer-blueprint" className="space-y-4">
    {/* Quiet single-line topology caption */}
    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
      <span>
        Mô hình <strong className="font-semibold text-[var(--text-primary)]">Hệ điều hành AI 4 Tầng + 2 Ray dọc</strong> — Chọn khối bất kỳ để mở chi tiết quản trị.
      </span>
      <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
        3-2-4+1 · Single Vault
      </span>
    </div>

    {/* Breathable 3-column grid on xl+ (196px rails + generous center) with clean reflow on smaller viewports */}
    <div className="grid grid-cols-1 xl:grid-cols-[196px_minmax(0,1fr)_196px] gap-3.5 items-stretch">
      {/* LEFT VERTICAL RAIL: OBSERVABILITY & VERIFICATION */}
      <aside className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3.5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono-tech text-[10.5px] font-medium text-[var(--text-muted)]">
              <Activity className="w-3.5 h-3.5 text-[var(--status-ok)] shrink-0" strokeWidth={1.75} />
              <span>Ray trái · Giám sát</span>
            </div>
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug">
              Quan sát & Kiểm định độc lập
            </h3>
            <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
              Xuyên suốt 4 tầng: không AI nào tự duyệt bài mình (GP-07), ghi vết thời gian thực.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 py-2">
              <div className="text-[10.5px] text-[var(--text-muted)]">Canary 10 Core</div>
              <div className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                {metrics.canaryTotal > 0
                  ? `${metrics.canaryPassed}/${metrics.canaryTotal} đạt`
                  : '10 khối lõi'}
              </div>
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 py-2">
              <div className="text-[10.5px] text-[var(--text-muted)]">Đồ thị phụ thuộc</div>
              <div className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                {metrics.astEdges} AST · {metrics.sopEdges} SOP
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                {metrics.mutualCycles} vòng lặp
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 pt-3 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => onNavigateModule('M16_SELF_HEALTH')}
            className={RAIL_LINK}
          >
            <span>SYS-05 Radar 5-Trụ</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule('M14_AGENT_LIVE_TRACE')}
            className={RAIL_LINK}
          >
            <span>SYS-06 Live Trace</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </button>
        </div>
      </aside>

      {/* CENTER: 4 ARCHITECTURAL TIERS */}
      <div className="space-y-3 min-w-0">
        {/* TIER 1 */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={TIER_TAG}>Tầng 1</span>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug">
                Bề mặt Tương tác Người – AI & Sản phẩm
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateModule('M09_ASSETS')}
                className={GHOST_LINK}
              >
                <span>{metrics.productsCount} Sản phẩm</span>
                <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('M17_AI_STEWARD')}
                className={GHOST_LINK}
              >
                <span>Mở AI Chat</span>
                <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)]" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className={SUB_CELL}>
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                {metrics.aiSurfaces} AI Surfaces
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                Gemini, Antigravity, Codex, Claude, Kilo, ChatGPT, Goose
              </div>
            </div>
            <div className={SUB_CELL}>
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                {metrics.productsCount} Sản phẩm độc lập
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                Control Center (:3000), RON-SHO Workspace, One-App, KinhDich
              </div>
            </div>
            <div className={SUB_CELL}>
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                Trải nghiệm Chủ quyền
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                Desktop & Mobile Tailscale (:8451 / :10000) · 8 phân khu SYS
              </div>
            </div>
          </div>
        </div>

        {/* TIER 2 · CORE */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] font-mono-tech text-[10.5px] font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                <span>Tầng 2 · Lõi</span>
              </span>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug">
                10 Khối Lõi Gen-2 (3-2-4+1), MCP/A2A & Năng lực
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <button type="button" onClick={onOpenBridge} className={GHOST_LINK}>
                <Radio className="w-3 h-3 text-[var(--status-ok)]" />
                <span>MCP :8001</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('M09_ASSETS')}
                className={GHOST_LINK}
              >
                <Wrench className="w-3 h-3 text-[var(--text-muted)]" />
                <span>
                  {metrics.toolsTotal} Tools · {metrics.skillsSsot} Skills · {metrics.flowsTotal} Flows
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CORE_BLOCK_ORDER.map((bid) => {
              const spec = GEN2_MODULES[bid];
              const canary = canaryByBlock[bid];
              const hasIssue = driftedBlockIds.has(bid) || Boolean(canary && !canary.ok);
              return (
                <div
                  key={bid}
                  className="group rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]/80 hover:border-[var(--border-strong)] p-2.5 transition-colors flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectBlock(bid)}
                      className="inline-flex items-center gap-1.5 font-mono-tech text-[11.5px] font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          hasIssue ? 'bg-[var(--status-danger)]' : 'bg-[var(--status-ok)]'
                        }`}
                      />
                      <span>{bid}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectBlockGraph(bid)}
                      title={`Xem đồ thị phụ thuộc của ${bid}`}
                      className="text-[10px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      Đồ thị
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectBlock(bid)}
                    className="text-left w-full cursor-pointer space-y-1"
                  >
                    <div className="text-[11.5px] font-medium text-[var(--text-primary)] leading-snug line-clamp-2">
                      {spec.shortName}
                    </div>
                    <div className="flex items-center justify-between gap-1 font-mono-tech text-[10px]">
                      <span className="text-[var(--text-muted)] truncate">
                        {GROUP_LABEL[spec.group]}
                      </span>
                      <span
                        className={
                          hasIssue
                            ? 'text-[var(--status-danger)] font-medium shrink-0'
                            : 'text-[var(--status-ok)] shrink-0'
                        }
                      >
                        {hasIssue ? 'Lệch' : canary?.ok ? 'Đạt' : 'Sync'}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* TIER 3 */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={TIER_TAG}>Tầng 3</span>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug">
                Tri thức, Ký ức sống & Single Vault (CB-06 / CB-10)
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateModule('M19_CHAT_TRUTH')}
                className={GHOST_LINK}
              >
                <span>M19 Chat-to-Truth</span>
                <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('M09_ASSETS')}
                className={GHOST_LINK}
              >
                <Database className="w-3 h-3 text-[var(--text-muted)]" />
                <span>{metrics.dbAssetsTotal.toLocaleString()} Tài sản</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className={SUB_CELL}>
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                AIOS.db Single Vault (B07)
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                SQLite WAL · 10 cầu dao ngắt mạch · khóa truy cập ngoài B07
              </div>
            </div>
            <div className={SUB_CELL}>
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                Ký ức 5 tầng & Chat Vault
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                b04_memory/compiled/ · gpt_search.db (FTS5) · Hindsight
              </div>
            </div>
            <div className={SUB_CELL}>
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                Hiến pháp & SSOT (CB-01)
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                governance/YAML · {metrics.registryValid}/{metrics.registryTotal} thẻ Registry hợp lệ
              </div>
            </div>
          </div>
        </div>

        {/* TIER 4 */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={TIER_TAG}>Tầng 4</span>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug">
                Mô hình AI, Hạ tầng Cục bộ & Tự động hóa 24/7
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('M20_AUTOMATION_CONTROL')}
              className={GHOST_LINK}
            >
              <Server className="w-3 h-3 text-[var(--text-muted)]" />
              <span>SYS-08 Automation 5 Lớp</span>
              <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)]" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className={SUB_CELL}>
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text-primary)]">
                <Cpu className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                <span>Phân tầng chi phí AI</span>
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                0đ Ollama Local → Trạm phụ Free → Cloud Pro / Ultra
              </div>
            </div>
            <div className={SUB_CELL}>
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text-primary)]">
                <GitBranch className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                <span>Mạng 4-Hop & Dịch vụ</span>
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                {metrics.onlineServices}/{metrics.totalServices} cổng Online · Tailscale Serve/Funnel
              </div>
            </div>
            <div className={SUB_CELL}>
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text-primary)]">
                <Layers className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                <span>0-AI First & Lịch chạy</span>
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                Task Scheduler · Watchdog · 5 Trạm Hook · 14 Tuyến sống
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT VERTICAL RAIL: SOVEREIGNTY & CONSTITUTION */}
      <aside className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3.5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono-tech text-[10.5px] font-medium text-[var(--text-muted)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-ok)] shrink-0" strokeWidth={1.75} />
              <span>Ray phải · Chủ quyền</span>
            </div>
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-snug">
              Hiến pháp, An toàn & Lãnh thổ
            </h3>
            <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
              Khóa trần quyền T4 thuộc Anh Ron, Fail-Closed 6 bước, khóa tệp FCFS và cách ly 7 ngày.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 py-2">
              <div className="text-[10.5px] text-[var(--text-muted)]">Hợp đồng Gen-2</div>
              <div className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                13 Hợp đồng CB & POL
              </div>
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 py-2">
              <div className="text-[10.5px] text-[var(--text-muted)]">Địa chính B09</div>
              <div
                className={`font-mono-tech text-[12.5px] font-semibold mt-0.5 ${
                  metrics.misplacedAssets > 0
                    ? 'text-[var(--status-danger)]'
                    : 'text-[var(--status-ok)]'
                }`}
              >
                {metrics.misplacedAssets} cần di dời
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                {metrics.registryValid}/{metrics.registryTotal} thẻ hợp lệ
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 pt-3 border-t border-[var(--border-hairline)]">
          <button type="button" onClick={onOpenContracts} className={RAIL_LINK}>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              <span>13 Hợp đồng</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule('M09_ASSETS')}
            className={RAIL_LINK}
          >
            <span>SYS-04 Kho Tài sản</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </button>
        </div>
      </aside>
    </div>
  </div>
);
