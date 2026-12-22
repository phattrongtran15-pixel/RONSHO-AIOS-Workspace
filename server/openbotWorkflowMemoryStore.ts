import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { OpenBotBotStore, resolveOpenBotVaultRoot } from './openbotBotStore';

export const OPENBOT_CANONICAL_NODE_KINDS = [
  'prompt', 'asset', 'llm', 'agent', 'image', 'trigger', 'condition', 'approval', 'output',
] as const;
export type OpenBotNodeKind = (typeof OPENBOT_CANONICAL_NODE_KINDS)[number];
export const OPENBOT_FSM_STATES = ['running', 'approval', 'stopping', 'done', 'failed', 'stopped'] as const;
export type OpenBotFsmState = (typeof OPENBOT_FSM_STATES)[number];
export type ConcurrencyMode = 'skip' | 'queue' | 'parallel';
export type VersionReason = 'auto' | 'restore' | 'run';
export type RoutineLimitPolicy = 'wait' | 'skip';
export type RoutineMissedPolicy = 'skip' | 'run-once';
export type RoutineRunIn = 'chat' | 'thread';
export type MemoryOrigin = 'automatic' | 'manual';

export interface OpenBotWorkflowNode { id: string; kind: OpenBotNodeKind; title: string; config?: Record<string, unknown>; }
export interface OpenBotWorkflowEdge { id: string; from: string; to: string; conditionLabel?: string; }
export interface WorkflowConcurrency { mode: ConcurrencyMode; maxParallel: number; }
export interface OpenBotWorkflowRecord {
  id: string; name: string; description: string; fsmState: OpenBotFsmState;
  concurrency: WorkflowConcurrency; nodes: OpenBotWorkflowNode[]; edges: OpenBotWorkflowEdge[];
  activeVersionId: string; updatedAt: string;
}
export interface WorkflowVersionRecord {
  id: string; workflowId: string; reason: VersionReason; note: string; createdAt: string;
  snapshot: { name: string; description: string; concurrency: WorkflowConcurrency; nodes: OpenBotWorkflowNode[]; edges: OpenBotWorkflowEdge[]; };
}
export interface OpenBotRoutineRecord {
  id: string; workflowId: string; name: string; scheduleExpr: string; enabled: boolean;
  limitPolicy: RoutineLimitPolicy; missedPolicy: RoutineMissedPolicy; runIn: RoutineRunIn;
  activeRuns: number; lastStatus: string; lastRunAt: string | null; updatedAt: string;
}
export interface AgentMemoryRecord {
  id: string; agentId: string; text: string; normalizedText: string;
  origin: MemoryOrigin; site: string; selected: boolean; createdAt: string; updatedAt: string;
}

const VALID_FSM_TRANSITIONS: Record<OpenBotFsmState, OpenBotFsmState[]> = {
  running: ['approval', 'stopping', 'done', 'failed', 'stopped'],
  approval: ['running', 'stopping', 'failed', 'stopped'],
  stopping: ['stopped', 'done', 'failed'],
  done: ['running'],
  failed: ['running', 'stopped'],
  stopped: ['running'],
};

async function readJsonOrDefault<T>(filePath: string, fallback: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(filePath, 'utf8')) as T; }
  catch (err) { if ((err as NodeJS.ErrnoException).code === 'ENOENT') return fallback; throw err; }
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${randomUUID().slice(0, 6)}.tmp`;
  await fs.writeFile(tmpPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await fs.rename(tmpPath, filePath);
}

export function normalizeMemoryText(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function validateConcurrency(input?: Partial<WorkflowConcurrency>): WorkflowConcurrency {
  const mode: ConcurrencyMode = input?.mode || 'skip';
  if (!['skip', 'queue', 'parallel'].includes(mode)) throw new Error(`Invalid concurrency mode: ${mode}`);
  const maxParallel = mode === 'parallel' ? Number(input?.maxParallel ?? 2) : 1;
  if (mode === 'parallel' && (!Number.isInteger(maxParallel) || maxParallel < 2 || maxParallel > 10)) {
    throw new Error('parallel maxParallel must be an integer between 2 and 10');
  }
  return { mode, maxParallel };
}

function validateNodes(nodes: OpenBotWorkflowNode[]): OpenBotWorkflowNode[] {
  const allowed = new Set<string>(OPENBOT_CANONICAL_NODE_KINDS);
  return nodes.map((node) => {
    if (!allowed.has(node.kind)) throw new Error(`Unsupported OpenBot node kind: ${String(node.kind)}`);
    return { id: String(node.id || randomUUID().slice(0, 8)), kind: node.kind, title: String(node.title || node.kind), config: node.config || {} };
  });
}

export class OpenBotWorkflowMemoryStore {
  readonly rootDir: string;
  private queue = Promise.resolve();
  private botStore: OpenBotBotStore;

  constructor(overrideRootDir?: string) {
    this.rootDir = resolveOpenBotVaultRoot(overrideRootDir);
    this.botStore = new OpenBotBotStore(this.rootDir);
  }

  private file(name: string): string { return path.join(this.rootDir, name); }
  private get workflowsPath(): string { return this.file('openbot-workflows-v1.json'); }
  private get versionsPath(): string { return this.file('openbot-workflow-versions-v1.json'); }
  private get routinesPath(): string { return this.file('openbot-routines-v1.json'); }
  private get memoriesPath(): string { return this.file('openbot-agent-memories-v1.json'); }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.then(() => undefined, () => undefined);
    return run;
  }

  async listWorkflows(): Promise<{ workflows: OpenBotWorkflowRecord[]; versions: WorkflowVersionRecord[] }> {
    return {
      workflows: await readJsonOrDefault<OpenBotWorkflowRecord[]>(this.workflowsPath, []),
      versions: await readJsonOrDefault<WorkflowVersionRecord[]>(this.versionsPath, []),
    };
  }

  async saveWorkflow(input: {
    id?: string; name: string; description?: string; concurrency?: Partial<WorkflowConcurrency>;
    nodes: OpenBotWorkflowNode[]; edges?: OpenBotWorkflowEdge[]; versionReason?: VersionReason; versionNote?: string;
  }): Promise<{ workflow: OpenBotWorkflowRecord; version: WorkflowVersionRecord }> {
    return this.enqueue(async () => {
      const name = String(input.name || '').trim();
      if (!name) throw new Error('Workflow name is required');
      const nodes = validateNodes(input.nodes || []);
      const edges = (input.edges || []).map((e) => ({ id: String(e.id || randomUUID().slice(0, 8)), from: e.from, to: e.to, conditionLabel: e.conditionLabel }));
      const concurrency = validateConcurrency(input.concurrency);
      const workflows = await readJsonOrDefault<OpenBotWorkflowRecord[]>(this.workflowsPath, []);
      const versions = await readJsonOrDefault<WorkflowVersionRecord[]>(this.versionsPath, []);
      const now = new Date().toISOString();
      const id = String(input.id || `wf-${randomUUID().slice(0, 8)}`);
      const existing = workflows.find((w) => w.id === id);
      const version: WorkflowVersionRecord = {
        id: `wfv-${randomUUID().slice(0, 8)}`, workflowId: id, reason: input.versionReason || 'auto',
        note: String(input.versionNote || (existing ? 'Auto snapshot on save' : 'Initial workflow snapshot')),
        snapshot: { name, description: String(input.description || ''), concurrency, nodes, edges }, createdAt: now,
      };
      const record: OpenBotWorkflowRecord = {
        id, name, description: String(input.description || ''), fsmState: existing ? existing.fsmState : 'stopped',
        concurrency, nodes, edges, activeVersionId: version.id, updatedAt: now,
      };
      await writeJsonAtomic(this.workflowsPath, existing ? workflows.map((w) => (w.id === id ? record : w)) : [record, ...workflows]);
      await writeJsonAtomic(this.versionsPath, [version, ...versions].slice(0, 200));
      return { workflow: record, version };
    });
  }

  async transitionFsm(workflowId: string, toState: OpenBotFsmState, note?: string): Promise<{ workflow: OpenBotWorkflowRecord; runVersion?: WorkflowVersionRecord }> {
    return this.enqueue(async () => {
      if (!OPENBOT_FSM_STATES.includes(toState)) throw new Error(`Invalid FSM state: ${String(toState)}`);
      const workflows = await readJsonOrDefault<OpenBotWorkflowRecord[]>(this.workflowsPath, []);
      const wf = workflows.find((w) => w.id === workflowId);
      if (!wf) throw new Error(`Workflow not found: ${workflowId}`);
      if (!(VALID_FSM_TRANSITIONS[wf.fsmState] || []).includes(toState)) throw new Error(`Invalid FSM transition: ${wf.fsmState} -> ${toState}`);
      const now = new Date().toISOString();
      let runVersion: WorkflowVersionRecord | undefined;
      if (toState === 'running') {
        const versions = await readJsonOrDefault<WorkflowVersionRecord[]>(this.versionsPath, []);
        runVersion = {
          id: `wfv-${randomUUID().slice(0, 8)}`, workflowId: wf.id, reason: 'run',
          note: note || `Run snapshot from ${wf.fsmState}`,
          snapshot: { name: wf.name, description: wf.description, concurrency: wf.concurrency, nodes: wf.nodes, edges: wf.edges },
          createdAt: now,
        };
        await writeJsonAtomic(this.versionsPath, [runVersion, ...versions].slice(0, 200));
      }
      const updated: OpenBotWorkflowRecord = { ...wf, fsmState: toState, activeVersionId: runVersion ? runVersion.id : wf.activeVersionId, updatedAt: now };
      await writeJsonAtomic(this.workflowsPath, workflows.map((w) => (w.id === workflowId ? updated : w)));
      return { workflow: updated, runVersion };
    });
  }

  async restoreVersion(workflowId: string, versionId: string): Promise<{ workflow: OpenBotWorkflowRecord; version: WorkflowVersionRecord }> {
    return this.enqueue(async () => {
      const workflows = await readJsonOrDefault<OpenBotWorkflowRecord[]>(this.workflowsPath, []);
      const versions = await readJsonOrDefault<WorkflowVersionRecord[]>(this.versionsPath, []);
      const wf = workflows.find((w) => w.id === workflowId);
      const target = versions.find((v) => v.workflowId === workflowId && v.id === versionId);
      if (!wf || !target) throw new Error(`Workflow or version not found: ${workflowId}/${versionId}`);
      const now = new Date().toISOString();
      const restoredVersion: WorkflowVersionRecord = {
        id: `wfv-${randomUUID().slice(0, 8)}`, workflowId, reason: 'restore',
        note: `Restored from ${target.id}`, snapshot: target.snapshot, createdAt: now,
      };
      const updated: OpenBotWorkflowRecord = { ...wf, ...target.snapshot, activeVersionId: restoredVersion.id, updatedAt: now };
      await writeJsonAtomic(this.workflowsPath, workflows.map((w) => (w.id === workflowId ? updated : w)));
      await writeJsonAtomic(this.versionsPath, [restoredVersion, ...versions].slice(0, 200));
      return { workflow: updated, version: restoredVersion };
    });
  }

  async listRoutines(): Promise<OpenBotRoutineRecord[]> {
    return readJsonOrDefault<OpenBotRoutineRecord[]>(this.routinesPath, []);
  }

  async saveRoutine(input: {
    id?: string; workflowId: string; name: string; scheduleExpr?: string; enabled?: boolean;
    limitPolicy?: RoutineLimitPolicy; missedPolicy?: RoutineMissedPolicy; runIn?: RoutineRunIn;
  }): Promise<OpenBotRoutineRecord> {
    return this.enqueue(async () => {
      const limitPolicy: RoutineLimitPolicy = input.limitPolicy || 'wait';
      const missedPolicy: RoutineMissedPolicy = input.missedPolicy || 'skip';
      const runIn: RoutineRunIn = input.runIn || 'thread';
      if (!['wait', 'skip'].includes(limitPolicy)) throw new Error(`Invalid limitPolicy: ${limitPolicy}`);
      if (!['skip', 'run-once'].includes(missedPolicy)) throw new Error(`Invalid missedPolicy: ${missedPolicy}`);
      if (!['chat', 'thread'].includes(runIn)) throw new Error(`Invalid runIn: ${runIn}`);
      const routines = await readJsonOrDefault<OpenBotRoutineRecord[]>(this.routinesPath, []);
      const now = new Date().toISOString();
      const id = String(input.id || `rtn-${randomUUID().slice(0, 8)}`);
      const existing = routines.find((r) => r.id === id);
      const next: OpenBotRoutineRecord = {
        id, workflowId: String(input.workflowId || '').trim(), name: String(input.name || 'Routine').trim(),
        scheduleExpr: String(input.scheduleExpr || '0 * * * *'), enabled: input.enabled ?? true,
        limitPolicy, missedPolicy, runIn, activeRuns: existing?.activeRuns ?? 0,
        lastStatus: existing?.lastStatus ?? 'IDLE', lastRunAt: existing?.lastRunAt ?? null, updatedAt: now,
      };
      await writeJsonAtomic(this.routinesPath, existing ? routines.map((r) => (r.id === id ? next : r)) : [next, ...routines]);
      return next;
    });
  }

  async triggerRoutine(routineId: string, opts?: { concurrentRunning?: boolean; missedTrigger?: boolean }): Promise<{ routine: OpenBotRoutineRecord; action: 'started' | 'queued' | 'skipped' }> {
    return this.enqueue(async () => {
      const routines = await readJsonOrDefault<OpenBotRoutineRecord[]>(this.routinesPath, []);
      const target = routines.find((r) => r.id === routineId);
      if (!target) throw new Error(`Routine not found: ${routineId}`);
      let action: 'started' | 'queued' | 'skipped' = 'started';
      if (opts?.missedTrigger && target.missedPolicy === 'skip') action = 'skipped';
      else if (opts?.concurrentRunning) action = target.limitPolicy === 'skip' ? 'skipped' : 'queued';
      const now = new Date().toISOString();
      const updated: OpenBotRoutineRecord = {
        ...target, activeRuns: action === 'started' ? target.activeRuns + 1 : target.activeRuns,
        lastStatus: action === 'started' ? `STARTED_${target.runIn.toUpperCase()}` : action === 'queued' ? 'QUEUED_WAIT' : 'SKIPPED_BY_POLICY',
        lastRunAt: action === 'started' ? now : target.lastRunAt, updatedAt: now,
      };
      await writeJsonAtomic(this.routinesPath, routines.map((r) => (r.id === routineId ? updated : r)));
      return { routine: updated, action };
    });
  }

  async listMemories(agentId?: string): Promise<AgentMemoryRecord[]> {
    const all = await readJsonOrDefault<AgentMemoryRecord[]>(this.memoriesPath, []);
    return agentId ? all.filter((m) => m.agentId === agentId) : all;
  }

  async upsertMemory(input: { agentId: string; text: string; origin?: MemoryOrigin; site?: string; selected?: boolean }): Promise<{ memory: AgentMemoryRecord; deduplicated: boolean }> {
    return this.enqueue(async () => {
      const agentId = String(input.agentId || '').trim();
      const text = String(input.text || '').trim();
      if (!agentId || !text) throw new Error('agentId and memory text are required');
      const normalizedText = normalizeMemoryText(text);
      const origin: MemoryOrigin = input.origin === 'automatic' ? 'automatic' : 'manual';
      const all = await readJsonOrDefault<AgentMemoryRecord[]>(this.memoriesPath, []);
      const now = new Date().toISOString();
      const existing = all.find((m) => m.agentId === agentId && m.normalizedText === normalizedText);
      if (existing) {
        const updated: AgentMemoryRecord = {
          ...existing, text, origin,
          site: input.site !== undefined ? input.site : existing.site,
          selected: input.selected !== undefined ? input.selected : existing.selected, updatedAt: now,
        };
        await writeJsonAtomic(this.memoriesPath, all.map((m) => (m.id === existing.id ? updated : m)));
        return { memory: updated, deduplicated: true };
      }
      const created: AgentMemoryRecord = {
        id: `mem-${randomUUID().slice(0, 8)}`, agentId, text, normalizedText, origin,
        site: String(input.site || 'workspace'), selected: input.selected ?? true, createdAt: now, updatedAt: now,
      };
      await writeJsonAtomic(this.memoriesPath, [created, ...all]);
      return { memory: created, deduplicated: false };
    });
  }

  async toggleMemorySelected(memoryId: string, selected?: boolean): Promise<AgentMemoryRecord> {
    return this.enqueue(async () => {
      const all = await readJsonOrDefault<AgentMemoryRecord[]>(this.memoriesPath, []);
      const target = all.find((m) => m.id === memoryId);
      if (!target) throw new Error(`Memory not found: ${memoryId}`);
      const updated: AgentMemoryRecord = { ...target, selected: selected ?? !target.selected, updatedAt: new Date().toISOString() };
      await writeJsonAtomic(this.memoriesPath, all.map((m) => (m.id === memoryId ? updated : m)));
      return updated;
    });
  }

  async deleteMemory(memoryId: string): Promise<boolean> {
    return this.enqueue(async () => {
      const all = await readJsonOrDefault<AgentMemoryRecord[]>(this.memoriesPath, []);
      const next = all.filter((m) => m.id !== memoryId);
      if (next.length === all.length) return false;
      await writeJsonAtomic(this.memoriesPath, next);
      return true;
    });
  }

  async installSkillForAgent(botId: string, skillName: string, skillContent: string) {
    return this.botStore.installManagedSkill(botId, skillName, skillContent);
  }
}
