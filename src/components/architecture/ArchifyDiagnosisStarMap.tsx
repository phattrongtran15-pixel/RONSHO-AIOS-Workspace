import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, ShieldAlert } from 'lucide-react';
import {
  buildArchifyDiagnosisStarMap,
  type StarMapModuleNode,
} from './archifyStudioEngine';
import type { LiveArchifyAuditReport } from './archifyLiveEngine';
import type { LivingArchRepoModel } from './livingArchRepoModel';

interface ArchifyDiagnosisStarMapProps {
  repoModel: LivingArchRepoModel;
  audit: LiveArchifyAuditReport;
  onJumpFolder: (folderName: string) => void;
}

const CX = 250;
const CY = 230;
const RING_R = 152;
const LABEL_R = 178;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

export const ArchifyDiagnosisStarMap: React.FC<ArchifyDiagnosisStarMapProps> = ({
  repoModel,
  audit,
  onJumpFolder,
}) => {
  const starMap = useMemo(
    () => buildArchifyDiagnosisStarMap(repoModel, audit),
    [repoModel, audit]
  );

  const [focusedModuleId, setFocusedModuleId] = useState<string | null>(
    starMap.modules[0]?.id ?? null
  );

  const moduleById = useMemo(
    () => new Map(starMap.modules.map((m) => [m.id, m])),
    [starMap.modules]
  );

  const sortedCoupling = useMemo(
    () =>
      [...starMap.modules].sort(
        (a, b) => b.totalCoupling - a.totalCoupling || b.misplacedCount - a.misplacedCount
      ),
    [starMap.modules]
  );

  const activeModule: StarMapModuleNode | null = focusedModuleId
    ? moduleById.get(focusedModuleId) ?? null
    : null;

  return (
    <div
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3"
      data-testid="archify-diagnosis-star-map"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div>
          <div className="font-mono-tech text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent-kicker)]">
            ARCHIFY ARCHITECTURE DIAGNOSIS · DEPENDENCY STAR MAP
          </div>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)] mt-0.5">
            Bản đồ Sao Phụ thuộc &amp; Chẩn đoán Ghép nối (Coupling · Fan-In / Fan-Out) trên Kho Thực
          </h3>
          <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
            Hiển thị 14 phân khu trọng yếu nhất trong 33 thư mục gốc RON-SHO AIOS. Bấm vào bất kỳ phân khu nào trên vòng tròn để soi đường dây phụ thuộc vào/ra và sai lệch quy hoạch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10.5px]">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Ổn định
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Cần rà soát
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Nhiều tệp sai vị trí
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left: Interactive Radial SVG Dependency Star Map (Screenshot 5 contract) */}
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[#060908] p-3 flex flex-col items-center justify-between">
          <svg
            viewBox="0 0 500 460"
            className="w-full max-w-[540px] h-auto select-none"
            role="img"
            aria-label="Dependency Star Map RON-SHO AIOS"
          >
            {/* Outer subtle reference rings */}
            <circle cx={CX} cy={CY} r={RING_R} fill="none" stroke="#1e2d27" strokeWidth="1.2" strokeDasharray="3 4" />
            <circle cx={CX} cy={CY} r={RING_R * 0.62} fill="none" stroke="#15201c" strokeWidth="1" />
            <circle cx={CX} cy={CY} r={26} fill="#0c1310" stroke="#293a33" strokeWidth="1" />
            <text
              x={CX}
              y={CY - 3}
              textAnchor="middle"
              fill="#FF790F"
              fontSize="10"
              fontFamily="ui-monospace, monospace"
              fontWeight="700"
            >
              RON-SHO
            </text>
            <text
              x={CX}
              y={CY + 10}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="8.5"
              fontFamily="ui-monospace, monospace"
            >
              {starMap.chords.length} LINKS
            </text>

            {/* Curved Dependency Chords */}
            {starMap.chords.map((ch) => {
              const s = moduleById.get(ch.sourceId);
              const t = moduleById.get(ch.targetId);
              if (!s || !t) return null;

              const p1 = polar(s.angleDeg, RING_R - 8);
              const p2 = polar(t.angleDeg, RING_R - 8);
              const isRelated =
                !focusedModuleId ||
                ch.sourceId === focusedModuleId ||
                ch.targetId === focusedModuleId;

              const stroke =
                ch.kind === 'MIGRATION_DEBT'
                  ? '#fb7185'
                  : ch.kind === 'DATA_FLOW'
                    ? '#00E5FF'
                    : ch.kind === 'GOVERNANCE'
                      ? '#c084fc'
                      : '#34d399';

              return (
                <path
                  key={ch.id}
                  d={`M ${p1.x} ${p1.y} Q ${CX} ${CY} ${p2.x} ${p2.y}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isRelated ? Math.min(3.2, 1.3 + Math.log10(ch.weight + 1)) : 0.9}
                  strokeOpacity={isRelated ? 0.88 : 0.14}
                  strokeDasharray={ch.kind === 'MIGRATION_DEBT' ? '4 3' : undefined}
                />
              );
            })}

            {/* Radial Module Nodes + Labels */}
            {starMap.modules.map((m) => {
              const pt = polar(m.angleDeg, RING_R);
              const lp = polar(m.angleDeg, LABEL_R);
              const isSel = focusedModuleId === m.id;
              const isConnected =
                !focusedModuleId ||
                isSel ||
                starMap.chords.some(
                  (c) =>
                    (c.sourceId === focusedModuleId && c.targetId === m.id) ||
                    (c.targetId === focusedModuleId && c.sourceId === m.id)
                );

              const fill =
                m.health === 'FAIL'
                  ? '#fb7185'
                  : m.health === 'WARN'
                    ? '#fbbf24'
                    : '#34d399';

              const anchor: 'start' | 'end' | 'middle' =
                lp.x > CX + 18 ? 'start' : lp.x < CX - 18 ? 'end' : 'middle';

              const shortName =
                m.folderName.length > 18 ? `${m.folderName.slice(0, 16)}…` : m.folderName;

              return (
                <g
                  key={m.id}
                  className="cursor-pointer"
                  onClick={() => setFocusedModuleId((cur) => (cur === m.id ? null : m.id))}
                  opacity={isConnected ? 1 : 0.3}
                >
                  {isSel && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={13}
                      fill="none"
                      stroke="#FF790F"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={Math.min(10, 5.5 + Math.log10(m.assetCount + 1) * 1.6)}
                    fill={fill}
                    stroke="#060908"
                    strokeWidth="2"
                  />
                  <text
                    x={lp.x}
                    y={lp.y + 3}
                    textAnchor={anchor}
                    fill={isSel ? '#FF790F' : '#F3EEDF'}
                    fontSize="9.5"
                    fontFamily="ui-monospace, monospace"
                    fontWeight={isSel ? '700' : '500'}
                  >
                    {shortName}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Active Module Quick Footer */}
          {activeModule && (
            <div className="w-full rounded-lg border border-white/10 bg-[#0D1310] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div>
                <span className="font-mono-tech font-bold text-[#FF790F]">
                  {activeModule.folderName}/
                </span>
                <span className="mx-1.5 text-slate-500">·</span>
                <span className="text-slate-300">{activeModule.roleVi}</span>
                <span className="mx-1.5 text-slate-500">·</span>
                <span className="font-mono-tech text-cyan-300">
                  Fan-In {activeModule.fanIn} / Fan-Out {activeModule.fanOut}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onJumpFolder(activeModule.folderName)}
                className="text-emerald-300 hover:text-emerald-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Mở trong C4</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Architecture Diagnosis Panel (Totals + Findings + Modules by Coupling) */}
        <div className="lg:col-span-5 space-y-3">
          {/* TOTALS */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              TOTALS · QUY MÔ KHO THỰC
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {[
                ['Tệp kho', starMap.totals.files.toLocaleString()],
                ['Liên kết', String(starMap.totals.dependencies)],
                ['Mô-đun lõi', String(starMap.totals.coreBlocks)],
                ['Thư mục gốc', String(starMap.totals.modules)],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 px-2"
                >
                  <div className="font-mono-tech text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                    {v}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">{k}</div>
                </div>
              ))}
            </div>
          </div>

          {/* FINDINGS */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2">
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              FINDINGS · PHÁT HIỆN CHẨN ĐOÁN ({starMap.findings.length})
            </div>
            <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
              {starMap.findings.map((f) => (
                <div
                  key={f.id}
                  className={`rounded-lg border px-2.5 py-2 text-[11px] flex items-start gap-2 ${
                    f.severity === 'FAIL'
                      ? 'border-rose-500/40 bg-rose-500/8'
                      : 'border-amber-500/35 bg-amber-500/8'
                  }`}
                >
                  {f.severity === 'FAIL' ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text-primary)]">
                      <span className="font-mono-tech text-[10.5px] mr-1">{f.id}</span>
                      {f.titleVi}
                    </div>
                    <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      {f.detailVi}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MODULES BY COUPLING (FAN-IN / FAN-OUT) */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2">
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              MODULES BY COUPLING · FAN-IN / FAN-OUT
            </div>
            <div className="overflow-x-auto max-h-[210px] overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-[var(--bg-surface)] text-[10px] font-mono-tech text-[var(--text-muted)] border-b border-[var(--border-hairline)]">
                  <tr>
                    <th className="py-1 pr-2">Phân khu</th>
                    <th className="py-1 px-1.5 text-right">Tệp</th>
                    <th className="py-1 px-1.5 text-right">Fan-In</th>
                    <th className="py-1 px-1.5 text-right">Fan-Out</th>
                    <th className="py-1 pl-1.5 text-right">Lệch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tech">
                  {sortedCoupling.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => setFocusedModuleId(m.id)}
                      className={`cursor-pointer transition-colors ${
                        focusedModuleId === m.id
                          ? 'bg-[#FF790F]/15 text-[#F3EEDF]'
                          : 'hover:bg-white/5 text-[var(--text-secondary)]'
                      }`}
                    >
                      <td className="py-1.5 pr-2 font-semibold text-[var(--text-primary)] truncate max-w-[155px]">
                        {m.folderName}/
                      </td>
                      <td className="py-1.5 px-1.5 text-right tabular-nums">{m.assetCount}</td>
                      <td className="py-1.5 px-1.5 text-right tabular-nums text-sky-300">
                        {m.fanIn}
                      </td>
                      <td className="py-1.5 px-1.5 text-right tabular-nums text-emerald-300">
                        {m.fanOut}
                      </td>
                      <td
                        className={`py-1.5 pl-1.5 text-right tabular-nums font-bold ${
                          m.misplacedCount >= 35
                            ? 'text-rose-400'
                            : m.misplacedCount > 0
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {m.misplacedCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
