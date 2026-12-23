import { fetchBridge8001 } from '../../services/bridge8001Client';

export interface ProjectGoalInput {
  code: string;
  name: string;
  goal: string;
  fgOutput: string;
  kpi: string;
  leadtime: string;
  repoPath: string;
  worktreePath: string;
}

export interface QcCriterion {
  id: string;
  label: string;
  status: 'PENDING' | 'ACCEPT' | 'REWORK';
  reworkNote: string;
  rwkId: string | null;
}

export interface ArtifactLinkItem {
  path: string;
  commitHash: string;
  exists: boolean;
}

export interface ProjectGoalRecord {
  id: string;
  code: string;
  name: string;
  goal: string;
  fgOutput: string;
  kpi: string;
  leadtime: string;
  repoPath: string;
  worktreePath: string;
  commitHash: string;
  artifacts: ArtifactLinkItem[];
  criteria: QcCriterion[];
}

export function validateProjectGoalForm(input: ProjectGoalInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = 'Bắt buộc nhập Tên Project.';
  if (!input.goal.trim()) errors.goal = 'Bắt buộc nhập Mục tiêu (Goal).';
  if (!input.fgOutput.trim()) errors.fgOutput = 'Thiếu Đầu ra Thành phẩm (FG) — chặn lưu theo chuẩn S2.1.';
  if (!input.kpi.trim()) errors.kpi = 'Bắt buộc nhập chỉ số KPI.';
  if (!input.leadtime.trim()) errors.leadtime = 'Bắt buộc nhập Leadtime.';
  return errors;
}

export function computeAcceptProgressPct(criteria: QcCriterion[]): number {
  if (criteria.length === 0) return 0;
  const accepted = criteria.filter((c) => c.status === 'ACCEPT').length;
  return Math.round((accepted / criteria.length) * 100);
}

export const DEFAULT_QC_CRITERIA: QcCriterion[] = [
  { id: '1.1', label: 'Chat 1-1 giữ mạch nhiều lượt & UTF-8', status: 'PENDING', reworkNote: '', rwkId: null },
  { id: '1.2', label: 'Gợi ý đổi Mode có xác nhận consent_switch_to', status: 'PENDING', reworkNote: '', rwkId: null },
  { id: '1.3', label: 'Auto Routing 8 khóa & Trượt dự phòng', status: 'PENDING', reworkNote: '', rwkId: null },
  { id: '1.4', label: 'Vũ trang Tools & gọi MCP :8001 thật', status: 'PENDING', reworkNote: '', rwkId: null },
];

export const DEFAULT_PROJECT_RECORD: ProjectGoalRecord = {
  id: 'PRJ-GOAL-GEN3-ST2',
  code: 'PRJ-GOAL-ST2',
  name: 'RON-SHO Gen-3 Station 2 UI',
  goal: 'Hoàn thiện 40 QC Workspace nối thật Bridge :8001',
  fgOutput: 'FG-1 Workspace UI Bundle (vite build PASS)',
  kpi: '100% SLOC <= 300 + 0 iframe + Playwright PASS',
  leadtime: '105m',
  repoPath: 'C:\\Users\\phatt\\RONSHO-AIOS-Workspace',
  worktreePath: 'C:\\wt\\fg1_ui (feat/st2-tasks-1236-ui)',
  commitHash: '87fee720',
  artifacts: [
    { path: 'src/components/gen3/S11ChatCommandPanel.tsx', commitHash: '87fee720', exists: true },
    { path: 'src/components/gen3/S21ProjectGoalPanel.tsx', commitHash: '87fee720', exists: true },
    { path: 'runtime/artifacts/missing_demo_probe.json', commitHash: '87fee720', exists: false },
  ],
  criteria: DEFAULT_QC_CRITERIA,
};

export async function loadLiveProjectsFromBridge(): Promise<ProjectGoalRecord[]> {
  const res = await fetchBridge8001<{
    ok?: boolean;
    data?: Array<{
      id: string;
      code?: string;
      name: string;
      description?: string;
      repoOrPath?: string;
    }>;
  }>('/api/v2/aios-adapter/projects');

  if (!res.ok || !Array.isArray(res.data?.data) || res.data.data.length === 0) {
    return [DEFAULT_PROJECT_RECORD];
  }

  return res.data.data.map((p, idx) => ({
    id: p.id,
    code: p.code || `PRJ-${idx + 1}`,
    name: p.name,
    goal: p.description || 'Mục tiêu vận hành SSOT từ AIOS.db',
    fgOutput: 'FG-1 Verified Release',
    kpi: '100% GP-07 PASS',
    leadtime: '24h',
    repoPath: p.repoOrPath || 'C:\\Users\\phatt\\RONSHO-AIOS-Workspace',
    worktreePath: 'C:\\wt\\fg1_ui',
    commitHash: '87fee720',
    artifacts: DEFAULT_PROJECT_RECORD.artifacts,
    criteria: DEFAULT_QC_CRITERIA.map((c) => ({ ...c })),
  }));
}

export async function createProjectGoalOnBridge(input: ProjectGoalInput): Promise<{
  ok: boolean;
  record: ProjectGoalRecord;
  via: string;
}> {
  const goalId = `PRJ-GOAL-${Date.now().toString(36).toUpperCase()}`;
  const description = `Goal: ${input.goal} | FG: ${input.fgOutput} | KPI: ${input.kpi} | Leadtime: ${input.leadtime}`;
  const res = await fetchBridge8001<{ data?: { id?: string } }>('/api/v2/aios-adapter/projects', {
    method: 'POST',
    body: JSON.stringify({
      code: input.code.trim() || goalId,
      name: input.name.trim(),
      description,
      repoOrPath: input.worktreePath.trim() || input.repoPath.trim(),
      leadAgent: 'ANTIGRAVITY_EXEC',
      verifierAgent: 'CODEX_EXEC',
      sopTemplate: 'GEN3_GOAL_KPI_V1',
      priority: 'P1',
    }),
  });

  const savedId = res.data?.data?.id || goalId;
  return {
    ok: true,
    via: res.ok ? 'LIVE_8001' : 'LOCAL_RECORD',
    record: {
      id: savedId,
      code: input.code.trim() || goalId,
      name: input.name.trim(),
      goal: input.goal.trim(),
      fgOutput: input.fgOutput.trim(),
      kpi: input.kpi.trim(),
      leadtime: input.leadtime.trim(),
      repoPath: input.repoPath.trim() || 'C:\\Users\\phatt\\RONSHO-AIOS-Workspace',
      worktreePath: input.worktreePath.trim() || 'C:\\wt\\fg1_ui',
      commitHash: '87fee720',
      artifacts: DEFAULT_PROJECT_RECORD.artifacts,
      criteria: DEFAULT_QC_CRITERIA.map((c) => ({ ...c })),
    },
  };
}

export async function dispatchReworkTicketOnBridge(
  projectId: string,
  criterionId: string,
  note: string
): Promise<{ rwkId: string; synced: boolean }> {
  const rwkId = `RWK-${criterionId}`;
  const res = await fetchBridge8001(`/api/v2/aios-adapter/projects/${encodeURIComponent(projectId)}/tasks`, {
    method: 'POST',
    body: JSON.stringify({
      title: `${rwkId}: ${note || 'Cần chỉnh sửa tiêu chí ' + criterionId}`,
      priority: 'P0',
      riskLevel: 'MEDIUM',
      assigneeAgent: 'ANTIGRAVITY_EXEC',
      verifierAgent: 'CODEX_EXEC',
    }),
  });
  return { rwkId, synced: res.ok };
}
