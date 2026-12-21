import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AgentProfileConfig } from '../src/data/aiPlatform.ts';
import {
  buildDuplicatedAgentProfile,
  buildNewBotAgentProfile,
  enforceBotSafetyInvariants,
  type NewBotInput,
} from '../src/utils/openbotProvisioning.ts';

export interface OpenBotPhysicalRecord extends AgentProfileConfig {
  physicalDir: string;
  physicalDirExists: boolean;
}

export interface OpenBotOperationEntry {
  botId: string;
  kind: 'create' | 'duplicate';
  atUtc: string;
}

export interface OpenBotCqrsEvent {
  eventId: string;
  type: 'BOT_CREATED' | 'BOT_DUPLICATED' | 'BOT_UPDATED' | 'BOT_DELETED' | 'SKILL_PRESERVED';
  botId: string;
  operationId?: string;
  timestampUtc: string;
  detail: string;
}

export function resolveOpenBotVaultRoot(overrideDir?: string): string {
  if (overrideDir && overrideDir.trim()) return path.resolve(overrideDir.trim());
  const envDir = process.env.RONSHO_BOT_VAULT_DIR;
  if (envDir && envDir.trim()) return path.resolve(envDir.trim());
  const base = process.env.LOCALAPPDATA || os.homedir();
  return path.join(base, 'RON_AIOS_VAULT', 'openbot_agents');
}

export class OpenBotBotStore {
  public readonly vaultRoot: string;
  public readonly agentsDir: string;
  public readonly stageDir: string;
  public readonly sharedTransfersDir: string;
  public readonly registryFile: string;
  public readonly operationsFile: string;
  public readonly eventsFile: string;
  public injectRegistryWriteFailure?: () => boolean;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(vaultRootOverride?: string) {
    this.vaultRoot = resolveOpenBotVaultRoot(vaultRootOverride);
    this.agentsDir = path.join(this.vaultRoot, 'Agents');
    this.stageDir = path.join(this.vaultRoot, '.ron-stage');
    this.sharedTransfersDir = path.join(this.vaultRoot, 'Shared', 'Transfers');
    this.registryFile = path.join(this.vaultRoot, 'registry.json');
    this.operationsFile = path.join(this.vaultRoot, 'operations.json');
    this.eventsFile = path.join(this.vaultRoot, 'events.jsonl');
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private ensureDirs(): void {
    fs.mkdirSync(this.agentsDir, { recursive: true });
    fs.mkdirSync(this.stageDir, { recursive: true });
    fs.mkdirSync(this.sharedTransfersDir, { recursive: true });
  }

  private readJson<T>(filePath: string, fallback: T): T {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      const raw = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private writeJsonAtomic(filePath: string, data: unknown): void {
    if (filePath === this.registryFile && this.injectRegistryWriteFailure?.()) {
      throw new Error('INJECTED_REGISTRY_WRITE_FAILURE');
    }
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  private appendEvent(ev: Omit<OpenBotCqrsEvent, 'eventId' | 'timestampUtc'>): void {
    const entry: OpenBotCqrsEvent = {
      eventId: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampUtc: new Date().toISOString(),
      ...ev,
    };
    fs.appendFileSync(this.eventsFile, `${JSON.stringify(entry)}\n`, 'utf8');
  }

  private readRegistry(): AgentProfileConfig[] {
    const data = this.readJson<{ agents?: AgentProfileConfig[] }>(this.registryFile, { agents: [] });
    return Array.isArray(data.agents) ? data.agents : [];
  }

  private readOperations(): Record<string, OpenBotOperationEntry> {
    return this.readJson<Record<string, OpenBotOperationEntry>>(this.operationsFile, {});
  }

  private toPhysicalRecord(bot: AgentProfileConfig): OpenBotPhysicalRecord {
    const physicalDir = path.join(this.agentsDir, bot.id);
    return {
      ...bot,
      physicalDir,
      physicalDirExists: fs.existsSync(physicalDir),
    };
  }

  listBots(): {
    vaultRoot: string;
    sharedTransfersDir: string;
    bots: OpenBotPhysicalRecord[];
  } {
    this.ensureDirs();
    const bots = this.readRegistry().map((b) => this.toPhysicalRecord(b));
    return {
      vaultRoot: this.vaultRoot,
      sharedTransfersDir: this.sharedTransfersDir,
      bots,
    };
  }

  listEvents(limit = 50): OpenBotCqrsEvent[] {
    this.ensureDirs();
    if (!fs.existsSync(this.eventsFile)) return [];
    const lines = fs
      .readFileSync(this.eventsFile, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean);
    const slice = lines.slice(-Math.max(1, Math.min(limit, 200)));
    const events: OpenBotCqrsEvent[] = [];
    for (const line of slice.reverse()) {
      try {
        events.push(JSON.parse(line) as OpenBotCqrsEvent);
      } catch {
        // skip malformed line
      }
    }
    return events;
  }

  createBot(
    input: NewBotInput,
    operationId: string
  ): Promise<{ ok: boolean; idempotent?: boolean; bot?: OpenBotPhysicalRecord; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const opKey = (operationId || '').trim();
      if (!opKey) {
        return { ok: false, error: 'Thiếu operationId chống trùng (OPS-BOT-01).' };
      }
      const ops = this.readOperations();
      const existingAgents = this.readRegistry();
      const priorOp = ops[opKey];
      if (priorOp) {
        const found = existingAgents.find((a) => a.id === priorOp.botId);
        if (found) {
          return { ok: true, idempotent: true, bot: this.toPhysicalRecord(found) };
        }
      }

      const built = buildNewBotAgentProfile(input, existingAgents);
      if (!built.ok) {
        return { ok: false, error: built.error };
      }

      const bot = built.agent;
      const botDir = path.join(this.agentsDir, bot.id);
      const skillsDir = path.join(botDir, 'skills');

      try {
        fs.mkdirSync(skillsDir, { recursive: true });
        this.writeJsonAtomic(path.join(botDir, 'bot.json'), bot);
        this.writeJsonAtomic(path.join(botDir, 'memory.json'), {
          schema: 'openbot.agent_memory/v1',
          agentId: bot.id,
          entries: [],
        });

        const nextAgents = [...existingAgents, bot];
        this.writeJsonAtomic(this.registryFile, {
          schema: 'ronsho.openbot_vault/v1',
          updatedAtUtc: new Date().toISOString(),
          agents: nextAgents,
        });

        ops[opKey] = { botId: bot.id, kind: 'create', atUtc: new Date().toISOString() };
        this.writeJsonAtomic(this.operationsFile, ops);
        this.appendEvent({
          type: 'BOT_CREATED',
          botId: bot.id,
          operationId: opKey,
          detail: `Created physical workspace Agents/${bot.id}/`,
        });

        return { ok: true, idempotent: false, bot: this.toPhysicalRecord(bot) };
      } catch (err) {
        fs.rmSync(botDir, { recursive: true, force: true });
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Atomic rollback executed on createBot',
        };
      }
    });
  }

  duplicateBot(
    sourceId: string,
    operationId: string,
    fallbackSource?: AgentProfileConfig
  ): Promise<{ ok: boolean; idempotent?: boolean; bot?: OpenBotPhysicalRecord; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const opKey = (operationId || '').trim();
      if (!opKey) {
        return { ok: false, error: 'Thiếu operationId chống trùng (OPS-AGT-02).' };
      }
      const ops = this.readOperations();
      const existingAgents = this.readRegistry();
      const priorOp = ops[opKey];
      if (priorOp) {
        const found = existingAgents.find((a) => a.id === priorOp.botId);
        if (found) {
          return { ok: true, idempotent: true, bot: this.toPhysicalRecord(found) };
        }
      }

      const source = existingAgents.find((a) => a.id === sourceId) || fallbackSource;
      if (!source) {
        return { ok: false, error: `Không tìm thấy Bot nguồn "${sourceId}" trong Vault.` };
      }

      const dup = buildDuplicatedAgentProfile(source, existingAgents);
      if (!dup.ok) {
        return { ok: false, error: dup.error };
      }

      const cloned = dup.agent;
      const sourceDir = path.join(this.agentsDir, source.id);
      const stageBotDir = path.join(this.stageDir, cloned.id);
      const targetBotDir = path.join(this.agentsDir, cloned.id);

      try {
        fs.rmSync(stageBotDir, { recursive: true, force: true });
        if (fs.existsSync(sourceDir)) {
          fs.cpSync(sourceDir, stageBotDir, { recursive: true });
        } else {
          fs.mkdirSync(path.join(stageBotDir, 'skills'), { recursive: true });
        }
        this.writeJsonAtomic(path.join(stageBotDir, 'bot.json'), cloned);
        fs.renameSync(stageBotDir, targetBotDir);

        const nextAgents = [...existingAgents, cloned];
        this.writeJsonAtomic(this.registryFile, {
          schema: 'ronsho.openbot_vault/v1',
          updatedAtUtc: new Date().toISOString(),
          agents: nextAgents,
        });

        ops[opKey] = { botId: cloned.id, kind: 'duplicate', atUtc: new Date().toISOString() };
        this.writeJsonAtomic(this.operationsFile, ops);
        this.appendEvent({
          type: 'BOT_DUPLICATED',
          botId: cloned.id,
          operationId: opKey,
          detail: `Duplicated from ${source.id} via .ron-stage`,
        });

        return { ok: true, idempotent: false, bot: this.toPhysicalRecord(cloned) };
      } catch (err) {
        fs.rmSync(stageBotDir, { recursive: true, force: true });
        fs.rmSync(targetBotDir, { recursive: true, force: true });
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Atomic rollback executed on duplicateBot',
        };
      }
    });
  }

  updateBot(
    botId: string,
    patch: Partial<AgentProfileConfig>
  ): Promise<{ ok: boolean; bot?: OpenBotPhysicalRecord; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const agents = this.readRegistry();
      const idx = agents.findIndex((a) => a.id === botId);
      if (idx < 0) {
        return { ok: false, error: `Không tìm thấy Bot "${botId}" trong Vault.` };
      }
      const updated = enforceBotSafetyInvariants({ ...agents[idx], ...patch, id: botId });
      const nextAgents = agents.map((a, i) => (i === idx ? updated : a));

      const botDir = path.join(this.agentsDir, botId);
      fs.mkdirSync(botDir, { recursive: true });
      this.writeJsonAtomic(path.join(botDir, 'bot.json'), updated);
      this.writeJsonAtomic(this.registryFile, {
        schema: 'ronsho.openbot_vault/v1',
        updatedAtUtc: new Date().toISOString(),
        agents: nextAgents,
      });
      this.appendEvent({
        type: 'BOT_UPDATED',
        botId,
        detail: `Updated safety & profile settings`,
      });
      return { ok: true, bot: this.toPhysicalRecord(updated) };
    });
  }

  deleteBot(botId: string): Promise<{ ok: boolean; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const agents = this.readRegistry();
      if (agents.length <= 1) {
        return { ok: false, error: 'Phải giữ lại tối thiểu 1 Bot trong Vault.' };
      }
      const nextAgents = agents.filter((a) => a.id !== botId);
      if (nextAgents.length === agents.length) {
        return { ok: false, error: `Không tìm thấy Bot "${botId}".` };
      }
      this.writeJsonAtomic(this.registryFile, {
        schema: 'ronsho.openbot_vault/v1',
        updatedAtUtc: new Date().toISOString(),
        agents: nextAgents,
      });
      fs.rmSync(path.join(this.agentsDir, botId), { recursive: true, force: true });
      this.appendEvent({
        type: 'BOT_DELETED',
        botId,
        detail: `Removed physical workspace Agents/${botId}/`,
      });
      return { ok: true };
    });
  }

  installManagedSkill(
    botId: string,
    skillName: string,
    skillContent: string
  ): Promise<{ ok: boolean; preserved?: boolean; reason?: string; path?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const cleanName = skillName.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
      if (!cleanName) {
        return { ok: false, preserved: false, reason: 'INVALID_SKILL_NAME' };
      }
      const skillDir = path.join(this.agentsDir, botId, 'skills', cleanName);
      const markerFile = path.join(skillDir, '.ronsho-managed');
      if (fs.existsSync(skillDir) && !fs.existsSync(markerFile)) {
        this.appendEvent({
          type: 'SKILL_PRESERVED',
          botId,
          detail: `Preserved user-owned skill ${cleanName} without marker`,
        });
        return { ok: false, preserved: true, reason: 'USER_OWNED_SKILL_PRESERVED' };
      }
      fs.mkdirSync(skillDir, { recursive: true });
      fs.writeFileSync(path.join(skillDir, 'SKILL.md'), skillContent, 'utf8');
      this.writeJsonAtomic(markerFile, {
        managedBy: 'ronsho-openbot',
        installedAtUtc: new Date().toISOString(),
      });
      return { ok: true, preserved: false, path: skillDir };
    });
  }
}
