import type { ModuleId } from '../types/controlCenter';
import { RUNBOOK_P1_P3, type SheetRunbookSpec } from './sheetRunbookDataP1P3';
import { RUNBOOK_P4_P6 } from './sheetRunbookDataP4P6';

export type { SheetRunbookSpec, SheetValueTier } from './sheetRunbookDataP1P3';

export const ALL_SHEET_RUNBOOKS: readonly SheetRunbookSpec[] = [
  ...RUNBOOK_P1_P3,
  ...RUNBOOK_P4_P6,
];

const RUNBOOK_BY_MODULE = new Map<ModuleId, SheetRunbookSpec>(
  ALL_SHEET_RUNBOOKS.map((s) => [s.moduleId, s])
);

const ALIAS_MODULE_TO_CANONICAL: Partial<Record<ModuleId, ModuleId>> = {
  M02_DECISIONS: 'M03_WORK',
  M04_AI_FLEET: 'M16_SELF_HEALTH',
  M05_SAFETY_LOCKS: 'M16_SELF_HEALTH',
  M06_RUNTIME_OPS: 'M16_SELF_HEALTH',
  M10_KNOWLEDGE: 'M23_LIBRARY',
  M12_A2A_INSPECTOR: 'M14_AGENT_LIVE_TRACE',
  M13_A2A_FLEET_COMMAND: 'M14_AGENT_LIVE_TRACE',
  M18_AI_NOTES: 'WS_BLOCKNOTE',
  SUB_CIRCUIT_PROBE: 'M16_SELF_HEALTH',
  SUB_CODE_TOPOLOGY: 'M08_ARCHITECTURE',
  SUB_LIVING_ARCH_V2: 'M08_ARCHITECTURE',
  SUB_MCP_BRIDGE: 'M21_SYSTEM_ARSENAL',
  SUB_AI_MORE_TOOLS: 'M21_SYSTEM_ARSENAL',
  SUB_BIN_GUARDIAN: 'M09_ASSETS',
  CMD_WORK: 'M03_WORK',
  SUB_AI_NOTE_SOUL: 'M17_AI_STEWARD',
  M11_REPORTS: 'M01_EXECUTIVE',
};

export function getSheetRunbook(moduleId: ModuleId): SheetRunbookSpec {
  const direct = RUNBOOK_BY_MODULE.get(moduleId);
  if (direct) return direct;
  const canonical = ALIAS_MODULE_TO_CANONICAL[moduleId];
  if (canonical && RUNBOOK_BY_MODULE.has(canonical)) {
    return RUNBOOK_BY_MODULE.get(canonical)!;
  }
  return ALL_SHEET_RUNBOOKS[0];
}

export const ZERO_WASTE_AUDIT_SUMMARY = {
  totalSheets: ALL_SHEET_RUNBOOKS.length,
  coreDailyCount: ALL_SHEET_RUNBOOKS.filter((s) => s.valueTier === 'CORE_DAILY').length,
  onDemandCount: ALL_SHEET_RUNBOOKS.filter((s) => s.valueTier === 'ON_DEMAND_OPS').length,
  mergeCandidateCount: ALL_SHEET_RUNBOOKS.filter((s) => s.valueTier === 'MERGE_CANDIDATE').length,
  mergeCandidates: ALL_SHEET_RUNBOOKS.filter((s) => s.valueTier === 'MERGE_CANDIDATE').map((s) => ({
    sheetId: s.sheetId,
    moduleId: s.moduleId,
    titleEn: s.titleEn,
    noteVi: s.auditNoteVi,
    noteEn: s.auditNoteEn,
  })),
} as const;
