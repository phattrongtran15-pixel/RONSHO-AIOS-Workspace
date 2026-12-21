import type { AgentProfileConfig } from '../data/aiPlatform';

export const MAX_ACTIVE_BOTS = 100;
export const MAX_BOT_NAME_LENGTH = 100;

export function createOperationId(prefix = 'op'): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${ts}-${rand}`;
}

/**
 * Atomic idempotency & double-click guard (`OPS-BOT-01`, `OPS-CLI-MCP-05`).
 */
export class OperationGuard {
  private readonly inFlight = new Set<string>();
  private readonly completed = new Set<string>();

  begin(opId: string): boolean {
    const key = opId.trim();
    if (!key || this.inFlight.has(key) || this.completed.has(key)) {
      return false;
    }
    this.inFlight.add(key);
    return true;
  }

  complete(opId: string): void {
    const key = opId.trim();
    if (!key) return;
    this.inFlight.delete(key);
    this.completed.add(key);
  }

  rollback(opId: string): void {
    const key = opId.trim();
    if (!key) return;
    this.inFlight.delete(key);
    this.completed.delete(key);
  }
}

function normalizeSlash(p: string): string {
  return p.trim().replace(/\\/g, '/').replace(/\/+$/, '');
}

function hasTraversal(p: string): boolean {
  return /(^|\/)\.\.(\/|$)/.test(p.replace(/\\/g, '/'));
}

export function sanitizeFolderList(folders: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of folders) {
    const trimmed = normalizeSlash(String(raw ?? ''));
    if (!trimmed || hasTraversal(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

export interface FolderSandboxResult {
  ok: boolean;
  normalizedWorkspace: string;
  allowed: string[];
  excluded: string[];
  violations: string[];
}

export function validateFolderSandbox(
  workspacePath: string,
  additionalFolders: string[],
  excludedFolders: string[]
): FolderSandboxResult {
  const violations: string[] = [];
  const normWsRaw = normalizeSlash(workspacePath);

  if (!normWsRaw || hasTraversal(workspacePath)) {
    violations.push('WORKSPACE_PATH_INVALID_OR_TRAVERSAL');
  }
  for (const f of additionalFolders) {
    if (hasTraversal(f)) violations.push(`ADDITIONAL_FOLDER_TRAVERSAL:${f}`);
  }
  for (const f of excludedFolders) {
    if (hasTraversal(f)) violations.push(`EXCLUDED_FOLDER_TRAVERSAL:${f}`);
  }

  const excluded = sanitizeFolderList(excludedFolders);
  const candidates = sanitizeFolderList([normWsRaw, ...additionalFolders]);

  const isExcluded = (target: string): boolean =>
    excluded.some((ex) => target === ex || target.startsWith(`${ex}/`));

  const allowed = candidates.filter((dir) => !isExcluded(dir));
  if (normWsRaw && isExcluded(normWsRaw)) {
    violations.push('WORKSPACE_EXCLUDED_BY_POLICY');
  }

  return {
    ok: violations.length === 0,
    normalizedWorkspace: normWsRaw,
    allowed,
    excluded,
    violations,
  };
}

export interface SkillAdditionVerdict {
  ok: boolean;
  preserved: boolean;
  reason: 'USER_OWNED_SKILL_PRESERVED' | 'INVALID_SKILL_NAME' | null;
}

export function validateSkillAddition(
  skillName: string,
  existingSkills: Array<{ name: string; managedMarker: boolean }>
): SkillAdditionVerdict {
  const clean = skillName.trim();
  if (!clean) {
    return { ok: false, preserved: false, reason: 'INVALID_SKILL_NAME' };
  }
  const existing = existingSkills.find(
    (s) => s.name.trim().toLowerCase() === clean.toLowerCase()
  );
  if (existing && !existing.managedMarker) {
    return { ok: false, preserved: true, reason: 'USER_OWNED_SKILL_PRESERVED' };
  }
  return { ok: true, preserved: false, reason: null };
}

export function enforceBotSafetyInvariants(agent: AgentProfileConfig): AgentProfileConfig {
  const workspaceAccess: 'workspace' | 'full' =
    agent.workspaceAccess === 'full' ? 'full' : 'workspace';
  const computerUse = workspaceAccess === 'workspace' ? false : Boolean(agent.computerUse);
  const defaultAutoApprove = computerUse ? false : Boolean(agent.defaultAutoApprove);
  const mcpOptIn = agent.mcpOptIn === true;
  const reasoningEffort: 'low' | 'medium' | 'high' =
    agent.reasoningEffort === 'low' || agent.reasoningEffort === 'high'
      ? agent.reasoningEffort
      : 'medium';

  const cleanName = agent.name.trim().slice(0, MAX_BOT_NAME_LENGTH) || 'Agent';
  const backupModels = Array.from(
    new Set((agent.backupModels || []).map((m) => m.trim()).filter(Boolean))
  );

  return {
    ...agent,
    name: cleanName,
    workspaceAccess,
    computerUse,
    defaultAutoApprove,
    mcpOptIn,
    reasoningEffort,
    backupModels,
    additionalFolders: sanitizeFolderList(agent.additionalFolders || []),
    excludedFolders: sanitizeFolderList(agent.excludedFolders || []),
  };
}

export interface NewBotInput {
  name: string;
  role?: string;
  primaryModelId?: string | null;
  fallbackModelId?: string | null;
  providerId?: string | null;
  backupModels?: string[];
  workspaceAccess?: 'workspace' | 'full';
  computerUse?: boolean;
  reasoningEffort?: 'low' | 'medium' | 'high';
}

function slugifyName(name: string): string {
  const ascii = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (ascii || 'custom').slice(0, 20);
}

function randomShortHex(): string {
  return Math.random().toString(36).slice(2, 8);
}

export type ProvisionResult =
  | { ok: true; agent: AgentProfileConfig }
  | { ok: false; error: string };

export function buildNewBotAgentProfile(
  input: NewBotInput,
  existingAgents: AgentProfileConfig[]
): ProvisionResult {
  const activeCount = existingAgents.filter((a) => a.enabled).length;
  if (activeCount >= MAX_ACTIVE_BOTS) {
    return {
      ok: false,
      error: `Đạt trần tối đa ${MAX_ACTIVE_BOTS} Bot hoạt động trên Host (OPS-BOT-01).`,
    };
  }
  const trimmedName = (input.name || '').trim();
  if (!trimmedName) {
    return { ok: false, error: 'Tên Bot không được để trống.' };
  }
  if (trimmedName.length > MAX_BOT_NAME_LENGTH) {
    return {
      ok: false,
      error: `Tên Bot không được vượt quá ${MAX_BOT_NAME_LENGTH} ký tự (OPS-BOT-01).`,
    };
  }

  const slug = slugifyName(trimmedName);
  const rand = randomShortHex();
  const id = `bot-${slug}-${rand}`;
  const avatarSeed = `seed-${randomShortHex()}`;
  const rootThreadId = `ron-thread-${randomShortHex()}`;
  const workspacePath = `Agents/${id}/`;

  const draft: AgentProfileConfig = {
    id,
    name: trimmedName,
    role: (input.role || '').trim() || 'Domain Specialist',
    personality: 'concise_operator',
    instructions:
      'Tuân thủ Operation Contract SSOT v1.1, đối chứng Evidence trước khi kết luận và báo rõ Next Action.',
    primaryModelId: input.primaryModelId ?? null,
    fallbackModelId: input.fallbackModelId ?? null,
    providerId: input.providerId ?? null,
    runtimeType: 'server_steward',
    availableTools: ['self_health_audit'],
    availableSkills: ['audit-health', 'verify-expected'],
    knowledgeSources: ['AIOS.db Snapshot'],
    contextScope: 'Isolated Workspace',
    memoryPolicy: 'read_write_pinned',
    authorityScope: 'T1_READ',
    automationTriggers: [],
    maxRequestsPerHour: 60,
    enabled: true,
    avatarSeed,
    rootThreadId,
    workspaceAccess: input.workspaceAccess ?? 'workspace',
    workspacePath,
    additionalFolders: [],
    excludedFolders: [],
    computerUse: Boolean(input.computerUse),
    defaultAutoApprove: false,
    backupModels: input.backupModels || [],
    reasoningEffort: input.reasoningEffort ?? 'medium',
    mcpOptIn: false,
  };

  return { ok: true, agent: enforceBotSafetyInvariants(draft) };
}

export function buildDuplicatedAgentProfile(
  source: AgentProfileConfig,
  existingAgents: AgentProfileConfig[]
): ProvisionResult {
  const activeCount = existingAgents.filter((a) => a.enabled).length;
  if (activeCount >= MAX_ACTIVE_BOTS) {
    return {
      ok: false,
      error: `Đạt trần tối đa ${MAX_ACTIVE_BOTS} Bot hoạt động trên Host (OPS-BOT-01).`,
    };
  }

  const baseName = `${source.name.trim()} (Copy)`.slice(0, MAX_BOT_NAME_LENGTH);
  const slug = slugifyName(source.name);
  const rand = randomShortHex();
  const newId = `bot-${slug}-${rand}`;
  const newWorkspacePath = `Agents/${newId}/`;
  const oldWsPrefix = normalizeSlash(source.workspacePath || '');

  const remappedExcluded = (source.excludedFolders || []).map((folder) => {
    const norm = normalizeSlash(folder);
    if (oldWsPrefix && (norm === oldWsPrefix || norm.startsWith(`${oldWsPrefix}/`))) {
      const suffix = norm.slice(oldWsPrefix.length).replace(/^\/+/, '');
      return suffix ? `${newWorkspacePath}${suffix}` : newWorkspacePath.replace(/\/+$/, '');
    }
    return norm;
  });

  const cloned: AgentProfileConfig = {
    ...source,
    id: newId,
    name: baseName,
    avatarSeed: source.avatarSeed || `seed-${randomShortHex()}`,
    rootThreadId: `ron-thread-${randomShortHex()}`,
    workspacePath: newWorkspacePath,
    excludedFolders: remappedExcluded,
    backupModels: [...(source.backupModels || [])],
    availableTools: [...source.availableTools],
    availableSkills: [...source.availableSkills],
    knowledgeSources: [...source.knowledgeSources],
    automationTriggers: [...source.automationTriggers],
    enabled: true,
  };

  return { ok: true, agent: enforceBotSafetyInvariants(cloned) };
}
