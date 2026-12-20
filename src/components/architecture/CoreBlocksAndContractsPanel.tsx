import React, { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calculator, Database, FileCheck2, GitMerge, Layers, ShieldCheck } from 'lucide-react';
import {
  ACTIVE_AI_FLEET_CONTRACT,
  CANONICAL_SYSTEM_FORMULAS,
  EIGHT_CANONICAL_CONTRACTS,
  INHERITED_DESIGN_CONTRACTS,
  RUNTIME_STATE_TAXONOMY,
  type ContractTierId,
} from '../../config/systemContractsCatalogV4';
import { GEN2_CONTRACT_BASELINES, GEN2_MODULES, GEN2_SSOT_FILES, GROUP_COLOR, GROUP_LABEL, type CoreGroup } from './archSpecData';
import type { CanaryStepItem } from '../../modules/TenCoreCanaryPanel';
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  RECHARTS_LABEL_STYLE,
  RECHARTS_TOOLTIP_CONTENT_STYLE,
  RECHARTS_TOOLTIP_ITEM_STYLE,
  RECHARTS_TOOLTIP_LABEL_STYLE,
  RECHARTS_Y_TICK,
} from '../../utils/rechartsTheme';

export interface CoreBlockSnapshotItem {
  id: string;
  name: string;
  facade?: string;
  pythonFiles: number;
  comparison: string;
  boxContractPresent?: boolean;
  astParse?: boolean;
}

export type CorePanelSectionId = 'CONTRACTS_8' | 'INHERITED_4' | 'STATES_FORMULAS' | 'BLOCKS_10';

interface Props {
  blocks: readonly CoreBlockSnapshotItem[];
  canaryByBlock: Record<string, CanaryStepItem>;
  driftedBlockIds: Set<string>;
  onSelectBlock: (blockId: string) => void;
  onOpenCanaryInTrace: (blockId: string) => void;
  onOpenBlockInGraph?: (blockId: string) => void;
  initialSection?: CorePanelSectionId;
}

const TIER_FILTERS: Array<{ id: 'ALL' | ContractTierId; label: string }> = [
  { id: 'ALL', label: 'Tất cả (8)' },
  { id: 'TIER_1_DATA_FORMULA_STORAGE', label: 'Tầng 1 · Dữ liệu & Đệm (3)' },
  { id: 'TIER_2_API_AUTHORITY_ISOLATION', label: 'Tầng 2 · API & Đóng hộp (2)' },
  { id: 'TIER_3_TOKENS_CHARTS_ACCEPTANCE', label: 'Tầng 3 · Token & Gate (3)' },
];

export const CoreBlocksAndContractsPanel: React.FC<Props> = ({
  blocks,
  canaryByBlock,
  driftedBlockIds,
  onSelectBlock,
  onOpenCanaryInTrace,
  onOpenBlockInGraph,
  initialSection = 'CONTRACTS_8',
}) => {
  const [section, setSection] = useState<CorePanelSectionId>(initialSection);
  const [tierFilter, setTierFilter] = useState<'ALL' | ContractTierId>('ALL');
  useEffect(() => setSection(initialSection), [initialSection]);

  const filteredContracts = useMemo(
    () => EIGHT_CANONICAL_CONTRACTS.filter((c) => tierFilter === 'ALL' || c.tier === tierFilter),
    [tierFilter]
  );
  const chartData = useMemo(
    () =>
      blocks.map((b) => {
        const g: CoreGroup = GEN2_MODULES[b.id]?.group ?? 'FUNCTIONAL';
        return { name: b.id, files: b.pythonFiles, group: GROUP_LABEL[g], color: driftedBlockIds.has(b.id) ? '#F87171' : GROUP_COLOR[g] };
      }),
    [blocks, driftedBlockIds]
  );

  return (
    <section data-testid="core-blocks-and-contracts-panel" className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div role="tablist" aria-label="Bộ Hợp đồng v4.1 & Đăng kiểm 10 Khối" className="flex flex-wrap items-center gap-1">
          {([
            ['CONTRACTS_8', 'Bộ 8 Hợp đồng 3 Tầng (C-01..08)', ShieldCheck],
            ['INHERITED_4', '4 Cụm Kế thừa & Đội AI (INH-01..04)', GitMerge],
            ['STATES_FORMULAS', 'Trạng thái Kép (7×10×5) & 4 Công thức', Calculator],
            ['BLOCKS_10', `Đăng kiểm 10 Khối Lõi (${blocks.length})`, Layers],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={section === id} onClick={() => setSection(id)} className={`h-8 px-3 rounded-lg border text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${section === id ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" /><span>{label}</span>
            </button>
          ))}
        </div>
        <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">SSOT v4.1: docs/contracts/RONSHO_SYSTEM_DESIGN_CONTRACTS_V4.json</span>
      </div>

      {section === 'CONTRACTS_8' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] text-[var(--text-secondary)]">Khóa tuyến B01–B10 qua B07, Proxy 3 cổng (:8001 + :3000 + :8791 · LIVE mặc định trên localhost) và KILO_EXEC GP-07 Primary.</span>
            <div className="flex flex-wrap gap-1">
              {TIER_FILTERS.map((tf) => (
                <button key={tf.id} type="button" onClick={() => setTierFilter(tf.id)} className={`h-7 px-2.5 rounded-md font-mono-tech text-[10.5px] border cursor-pointer ${tierFilter === tf.id ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)] font-bold' : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'}`}>{tf.label}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {filteredContracts.map((c) => (
              <div key={c.id} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5 text-[11.5px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">{c.id} · {c.tierLabelVi}</span>
                  <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">{c.ownerBlocks.join(' · ')}</span>
                </div>
                <div className="text-[13px] font-bold text-[var(--text-primary)]">{c.titleVi}</div>
                <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Sổ cái B07:</strong> {c.b07LedgerTables.join(' | ')}</div>
                <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Vận chuyển:</strong> {c.transportMechanism}</div>
                <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Luật & Đệm:</strong> {c.stateAndFormulaRules[0]} · {c.persistenceAndCacheRules[0]}</div>
                <div className="pt-1 border-t border-[var(--border-hairline)] font-mono-tech text-[10px] text-[var(--text-muted)]">Gate: {c.enforcementGate}</div>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
            <span className="font-mono-tech font-bold text-[var(--accent-kicker)] inline-flex items-center gap-1 mr-1"><FileCheck2 className="w-3.5 h-3.5" /><span>{GEN2_CONTRACT_BASELINES.length} Quy chuẩn Gen-2 & {GEN2_SSOT_FILES.length} SSOT:</span></span>
            {GEN2_SSOT_FILES.map((f) => (<span key={f} className="px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tech text-[var(--text-secondary)]">{f}</span>))}
          </div>
        </div>
      )}

      {section === 'INHERITED_4' && (
        <div className="space-y-3" data-testid="sys07-inherited-contracts-tab">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <div>
              <strong className="font-mono-tech text-[var(--accent-kicker)]">{ACTIVE_AI_FLEET_CONTRACT.policyId}:</strong>{' '}
              <span className="text-[var(--text-primary)]">GP-07 Primary = <strong>{ACTIVE_AI_FLEET_CONTRACT.primaryFreeVerifier}</strong> · Fallback = <strong>{ACTIVE_AI_FLEET_CONTRACT.secondaryFallbackVerifier}</strong> · Đội hình sống ({ACTIVE_AI_FLEET_CONTRACT.activePlatforms.length}): {ACTIVE_AI_FLEET_CONTRACT.activePlatforms.join(', ')}</span>
            </div>
            <span className="px-2 py-0.5 rounded border border-rose-500/40 bg-rose-500/10 font-mono-tech text-[10.5px] font-bold text-rose-400">Retired: {ACTIVE_AI_FLEET_CONTRACT.retiredPlatforms.join(', ')} ({ACTIVE_AI_FLEET_CONTRACT.retiredActiveSeats} ghế)</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {INHERITED_DESIGN_CONTRACTS.map((ic) => (
              <div key={ic.clusterId} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5 text-[11.5px]">
                <div className="flex items-center justify-between gap-2 font-mono-tech text-[10.5px]"><span className="font-bold text-[var(--accent-kicker)]">{ic.clusterId} · {ic.code}</span><span className="text-[var(--text-muted)] truncate">{ic.sourceRef}</span></div>
                <div className="text-[13px] font-bold text-[var(--text-primary)]">{ic.titleVi}</div>
                <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">{ic.rulesVi.map((r) => (<li key={r}>{r}</li>))}</ul>
                <div className="pt-1 border-t border-[var(--border-hairline)] font-mono-tech text-[10px] text-[var(--status-ok)]">Gate: {ic.verificationGate}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'STATES_FORMULAS' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 text-[11.5px]">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5"><div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--accent-kicker)]">7 Trạng thái Đường ống Vận hành</div>{RUNTIME_STATE_TAXONOMY.operationalPipeStates.map((s) => (<div key={s.code} className="text-[var(--text-secondary)]"><strong className="font-mono-tech text-[var(--text-primary)]">{s.code}:</strong> {s.meaningVi}</div>))}</div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5"><div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--accent-kicker)]">10 Trạng thái Ngữ nghĩa Nghiệp vụ</div>{RUNTIME_STATE_TAXONOMY.semanticDomainStates.map((s) => (<div key={s.code} className="text-[var(--text-secondary)]"><strong className="font-mono-tech text-[var(--text-primary)]">{s.code}:</strong> {s.meaningVi}</div>))}</div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5"><div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--accent-kicker)]">5 Trạng thái Công thức Lúc chạy</div>{RUNTIME_STATE_TAXONOMY.runtimeFormulaStates.map((s) => (<div key={s.code} className="text-[var(--text-secondary)]"><strong className="font-mono-tech text-[var(--text-primary)]">{s.code}:</strong> {s.meaningVi}</div>))}</div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {CANONICAL_SYSTEM_FORMULAS.map((f) => (
              <div key={f.metricId} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1 text-[11.5px]">
                <div className="flex items-center justify-between gap-2 font-mono-tech text-[10.5px]"><span className="font-bold text-[var(--accent-kicker)]">{f.metricId}</span><span className="text-[var(--text-muted)]">{f.screenCode} · {f.scaleMode} · Zero → {f.zeroDenominatorFallback}</span></div>
                <div className="font-bold text-[var(--text-primary)]">{f.labelVi}</div>
                <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Tử / Mẫu:</strong> ({f.numerator}) / ({f.denominator})</div>
                <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Ngưỡng:</strong> {f.thresholdsVi}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'BLOCKS_10' && (
        <div className="space-y-3">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <strong className="text-[var(--text-primary)] inline-flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-[var(--accent-primary)]" /><span>Phân bổ tệp Python & Khớp mã băm BOX_CONTRACT 10 Khối lõi Gen-2 (3-2-4+1)</span></strong>
              <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">Bấm cột hoặc dòng để soi chi tiết Khối</span>
            </div>
            <div className="h-[165px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={RECHARTS_GRID_STROKE} />
                  <XAxis dataKey="name" tick={RECHARTS_AXIS_TICK} axisLine={{ stroke: RECHARTS_GRID_STROKE }} tickLine={false} />
                  <YAxis tick={RECHARTS_Y_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: 'var(--bg-hover)' }} contentStyle={RECHARTS_TOOLTIP_CONTENT_STYLE} labelStyle={RECHARTS_TOOLTIP_LABEL_STYLE} itemStyle={RECHARTS_TOOLTIP_ITEM_STYLE} />
                  <Bar dataKey="files" name="Tệp .py" radius={[3, 3, 0, 0]} className="cursor-pointer" onClick={(e) => { if (e?.name) onSelectBlock(String(e.name)); }}>
                    <LabelList dataKey="files" position="top" style={RECHARTS_LABEL_STYLE} />
                    {chartData.map((d) => (<Cell key={d.name} fill={d.color} />))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="max-h-[360px] overflow-auto border border-[var(--border-hairline)] rounded-lg">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                <tr><th className="py-2 px-3">Khối</th><th className="py-2 px-3">Nhóm</th><th className="py-2 px-3">Trách nhiệm & Thư mục</th><th className="py-2 px-3">.py</th><th className="py-2 px-3">Hash</th><th className="py-2 px-3">Canary</th>{onOpenBlockInGraph && <th className="py-2 px-3 text-right">Đồ thị</th>}</tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {blocks.map((b) => {
                  const spec = GEN2_MODULES[b.id];
                  const g: CoreGroup = spec?.group ?? 'FUNCTIONAL';
                  const can = canaryByBlock[b.id];
                  return (
                    <tr key={b.id} onClick={() => onSelectBlock(b.id)} className="hover:bg-[var(--bg-hover)] cursor-pointer">
                      <td className="py-2 px-3 font-mono-tech font-bold text-[var(--accent-kicker)]">{b.id}</td>
                      <td className="py-2 px-3"><span className="px-2 py-0.5 rounded font-mono-tech text-[10px] font-semibold text-white" style={{ backgroundColor: GROUP_COLOR[g] }}>{GROUP_LABEL[g]}</span></td>
                      <td className="py-2 px-3"><div className="font-medium text-[var(--text-primary)]">{spec?.responsibility ?? b.name}</div><div className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">{spec?.path ?? b.facade}</div></td>
                      <td className="py-2 px-3 font-mono-tech tabular-nums">{b.pythonFiles}</td>
                      <td className="py-2 px-3 font-mono-tech"><span className={b.comparison === 'DRIFT' ? 'text-[var(--data-coral)] font-bold' : 'text-[var(--status-ok)] font-semibold'}>{b.comparison}</span></td>
                      <td className="py-2 px-3 font-mono-tech">{can ? (<button type="button" onClick={(e) => { e.stopPropagation(); onOpenCanaryInTrace(b.id); }} className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${can.ok ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400' : 'border-rose-500/40 bg-rose-500/12 text-rose-400'}`}>{can.status || (can.ok ? 'ĐẠT' : 'LỖI')}</button>) : '—'}</td>
                      {onOpenBlockInGraph && (<td className="py-2 px-3 text-right"><button type="button" onClick={(e) => { e.stopPropagation(); onOpenBlockInGraph(b.id); }} className="px-2 py-0.5 rounded border border-[var(--border-strong)] font-mono-tech text-[10px] font-semibold cursor-pointer">Soi AST</button></td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
