import fs from 'node:fs';
import path from 'node:path';
import { resolveOpenBotVaultRoot } from './openbotBotStore.ts';

export const SIDEBAR_SECTION_LIMIT = 100;
export const SIDEBAR_NAME_LIMIT = 40;
export const SIDEBAR_CHAT_LIMIT = 10000;
export const MAX_CHANNEL_REPLIES_PER_REQUEST = 2;
export const CHAT_TAG_REFERENCE_PATTERN = /@\[([^\]]+)\]\(agent:([^)]+)\)/g;

export interface ChannelMember { agentId: string; name: string; role?: string }
export type RecipientMode = 'explicit' | 'everyone' | 'mention' | 'reply' | 'lead';
export interface RecipientResolution { recipientIds: string[]; idleIds: string[]; mode: RecipientMode }

export interface OpenBotChannelMessage {
  messageId: string; channelId: string; requestId: string;
  senderType: 'user' | 'agent' | 'system'; senderId: string; senderName: string;
  text: string; recipientIds: string[]; idleIds: string[]; routingMode: RecipientMode;
  transferId?: string; createdAtUtc: string;
}

export interface OpenBotChannelRecord {
  id: string; name: string; members: ChannelMember[]; leadAgentId: string;
  contexts: Record<string, { threadId: string }>; messages: OpenBotChannelMessage[];
  unreadCount: number; maxRepliesPerRequest: number; createdAtUtc: string; updatedAtUtc: string;
}

export interface OpenBotAgentWait {
  waitId: string; fromAgentId: string; toAgentId: string; channelId: string | null;
  reason: string; createdAtUtc: string; wokenAtUtc: string | null; wakeDeliveryId: string | null;
}

export interface SidebarFolderSection { id: string; name: string; chatIds: string[] }
export interface SidebarLayoutConfig { version: 1; sections: SidebarFolderSection[] }

export function resolveChannelRecipients(
  channel: Pick<OpenBotChannelRecord, 'members' | 'leadAgentId'>,
  text: string,
  explicitRecipientId?: string | null,
  repliedToAgentId?: string | null
): RecipientResolution {
  const memberIds = channel.members.map((m) => m.agentId);
  const idleExcluding = (activeIds: string[]) => memberIds.filter((id) => !activeIds.includes(id));

  if (explicitRecipientId && memberIds.includes(explicitRecipientId)) {
    return { recipientIds: [explicitRecipientId], idleIds: idleExcluding([explicitRecipientId]), mode: 'explicit' };
  }
  if (/^@everyone(?:\s|$)/i.test(text.trim())) {
    return { recipientIds: [...memberIds], idleIds: [], mode: 'everyone' };
  }

  const tagRegex = new RegExp(CHAT_TAG_REFERENCE_PATTERN.source, 'g');
  const taggedIds: string[] = [];
  for (let m = tagRegex.exec(text); m !== null; m = tagRegex.exec(text)) {
    const id = m[2]?.trim();
    if (id && memberIds.includes(id) && !taggedIds.includes(id)) taggedIds.push(id);
  }
  if (taggedIds.length > 0) {
    return { recipientIds: taggedIds, idleIds: idleExcluding(taggedIds), mode: 'mention' };
  }

  const lower = text.toLowerCase();
  const sortedMembers = [...channel.members].sort((a, b) => b.name.length - a.name.length);
  for (const mem of sortedMembers) {
    if (lower.includes(`@${mem.name.toLowerCase()}`)) {
      return { recipientIds: [mem.agentId], idleIds: idleExcluding([mem.agentId]), mode: 'mention' };
    }
  }
  if (repliedToAgentId && memberIds.includes(repliedToAgentId)) {
    return { recipientIds: [repliedToAgentId], idleIds: idleExcluding([repliedToAgentId]), mode: 'reply' };
  }

  const fallback = memberIds.includes(channel.leadAgentId) ? channel.leadAgentId : memberIds[0];
  const finalIds = fallback ? [fallback] : [];
  return { recipientIds: finalIds, idleIds: idleExcluding(finalIds), mode: 'lead' };
}

export class OpenBotChannelStore {
  public readonly vaultRoot: string;
  public readonly channelsFile: string;
  public readonly waitsFile: string;
  public readonly sidebarLayoutFile: string;
  public readonly transfersDir: string;
  public readonly eventsFile: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(vaultRootOverride?: string) {
    this.vaultRoot = resolveOpenBotVaultRoot(vaultRootOverride);
    this.channelsFile = path.join(this.vaultRoot, 'channels.json');
    this.waitsFile = path.join(this.vaultRoot, 'agent_waits.json');
    this.sidebarLayoutFile = path.join(this.vaultRoot, 'openbot-sidebar-layout-v1.json');
    this.transfersDir = path.join(this.vaultRoot, 'Shared', 'Transfers');
    this.eventsFile = path.join(this.vaultRoot, 'events.jsonl');
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private ensureDirs(): void {
    fs.mkdirSync(this.vaultRoot, { recursive: true });
    fs.mkdirSync(this.transfersDir, { recursive: true });
  }

  private readJson<T>(filePath: string, fallback: T): T {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
    } catch {
      return fallback;
    }
  }

  private writeJsonAtomic(filePath: string, data: unknown): void {
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  private appendEvent(type: string, targetId: string, detail: string): void {
    const entry = {
      eventId: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      botId: targetId,
      timestampUtc: new Date().toISOString(),
      detail,
    };
    fs.appendFileSync(this.eventsFile, `${JSON.stringify(entry)}\n`, 'utf8');
  }

  listChannels(): OpenBotChannelRecord[] {
    this.ensureDirs();
    const data = this.readJson<{ channels?: OpenBotChannelRecord[] }>(this.channelsFile, {});
    return Array.isArray(data.channels) ? data.channels : [];
  }

  createChannel(input: {
    name: string;
    members: ChannelMember[];
    leadAgentId?: string;
  }): Promise<{ ok: boolean; channel?: OpenBotChannelRecord; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const name = String(input.name || '').trim().slice(0, 80);
      if (!name) return { ok: false, error: 'Tên Nhóm không được để trống.' };
      const members = (input.members || []).filter((m) => m.agentId && m.name);
      if (members.length < 1) return { ok: false, error: 'Nhóm cần tối thiểu 1 thành viên Agent.' };

      const id = `ch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const leadAgentId =
        input.leadAgentId && members.some((m) => m.agentId === input.leadAgentId)
          ? input.leadAgentId
          : members[0].agentId;

      const contexts: Record<string, { threadId: string }> = {};
      for (const mem of members) {
        contexts[mem.agentId] = { threadId: `ron-ch-${id}-${mem.agentId}-${Math.random().toString(36).slice(2, 7)}` };
      }

      const now = new Date().toISOString();
      const channel: OpenBotChannelRecord = {
        id,
        name,
        members,
        leadAgentId,
        contexts,
        messages: [],
        unreadCount: 0,
        maxRepliesPerRequest: MAX_CHANNEL_REPLIES_PER_REQUEST,
        createdAtUtc: now,
        updatedAtUtc: now,
      };
      this.writeJsonAtomic(this.channelsFile, { channels: [...this.listChannels(), channel] });
      this.appendEvent('CHANNEL_CREATED', id, `Created channel ${name} (lead=${leadAgentId})`);
      return { ok: true, channel };
    });
  }

  postChannelMessage(
    channelId: string,
    payload: {
      text: string;
      senderType?: 'user' | 'agent' | 'system';
      senderId?: string;
      senderName?: string;
      requestId?: string;
      explicitRecipientId?: string | null;
      repliedToAgentId?: string | null;
      transferId?: string;
    }
  ): Promise<{
    ok: boolean;
    message?: OpenBotChannelMessage;
    resolution?: RecipientResolution;
    channel?: OpenBotChannelRecord;
    error?: string;
  }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const channels = this.listChannels();
      const idx = channels.findIndex((c) => c.id === channelId);
      if (idx < 0) return { ok: false, error: `Không tìm thấy Nhóm "${channelId}".` };

      const channel = channels[idx];
      const text = String(payload.text || '').trim();
      if (!text) return { ok: false, error: 'Nội dung tin nhắn không được để trống.' };

      const senderType = payload.senderType || 'user';
      const requestId = (payload.requestId || `req-${Date.now().toString(36)}`).trim();
      if (senderType === 'agent') {
        const prior = channel.messages.filter((m) => m.requestId === requestId && m.senderType === 'agent').length;
        if (prior >= (channel.maxRepliesPerRequest || MAX_CHANNEL_REPLIES_PER_REQUEST)) {
          return { ok: false, error: 'MAX_CHANNEL_REPLIES_EXCEEDED' };
        }
      }

      const resolution = resolveChannelRecipients(channel, text, payload.explicitRecipientId, payload.repliedToAgentId);
      const message: OpenBotChannelMessage = {
        messageId: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        channelId,
        requestId,
        senderType,
        senderId: payload.senderId || 'ron-sovereign',
        senderName: payload.senderName || 'Anh Ron',
        text,
        recipientIds: resolution.recipientIds,
        idleIds: resolution.idleIds,
        routingMode: resolution.mode,
        transferId: payload.transferId,
        createdAtUtc: new Date().toISOString(),
      };
      const updated: OpenBotChannelRecord = {
        ...channel,
        messages: [...channel.messages, message],
        unreadCount: senderType === 'agent' ? channel.unreadCount + 1 : 0,
        updatedAtUtc: message.createdAtUtc,
      };
      channels[idx] = updated;
      this.writeJsonAtomic(this.channelsFile, { channels });
      this.appendEvent('CHANNEL_MESSAGE', channelId, `mode=${resolution.mode} recipients=${resolution.recipientIds.join(',')}`);
      return { ok: true, message, resolution, channel: updated };
    });
  }

  listAgentWaits(): OpenBotAgentWait[] {
    this.ensureDirs();
    const data = this.readJson<{ waits?: OpenBotAgentWait[] }>(this.waitsFile, {});
    return Array.isArray(data.waits) ? data.waits : [];
  }

  registerAgentWait(input: {
    fromAgentId: string;
    toAgentId: string;
    channelId?: string | null;
    reason?: string;
  }): Promise<{ ok: boolean; wait?: OpenBotAgentWait; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      if (!input.fromAgentId || !input.toAgentId || input.fromAgentId === input.toAgentId) {
        return { ok: false, error: 'INVALID_CROSS_AGENT_WAIT_TARGET' };
      }
      const wait: OpenBotAgentWait = {
        waitId: `wait-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        fromAgentId: input.fromAgentId,
        toAgentId: input.toAgentId,
        channelId: input.channelId ?? null,
        reason: String(input.reason || 'Awaiting cross-agent reply'),
        createdAtUtc: new Date().toISOString(),
        wokenAtUtc: null,
        wakeDeliveryId: null,
      };
      this.writeJsonAtomic(this.waitsFile, { waits: [...this.listAgentWaits(), wait] });
      this.appendEvent('AGENT_WAIT_REGISTERED', wait.waitId, `${wait.fromAgentId} -> ${wait.toAgentId}`);
      return { ok: true, wait };
    });
  }

  wakeAgentWait(waitId: string, wakeDeliveryId?: string): Promise<{ ok: boolean; wait?: OpenBotAgentWait; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const waits = this.listAgentWaits();
      const idx = waits.findIndex((w) => w.waitId === waitId);
      if (idx < 0) return { ok: false, error: `Wait "${waitId}" not found.` };
      const updated: OpenBotAgentWait = {
        ...waits[idx],
        wokenAtUtc: new Date().toISOString(),
        wakeDeliveryId: (wakeDeliveryId || '').trim() || `dlv-${Date.now().toString(36)}`,
      };
      waits[idx] = updated;
      this.writeJsonAtomic(this.waitsFile, { waits });
      this.appendEvent('AGENT_WAIT_WOKEN', waitId, `delivery=${updated.wakeDeliveryId}`);
      return { ok: true, wait: updated };
    });
  }

  commitMessageTransfer(input: {
    fromAgentId: string;
    toAgentId: string;
    fileName: string;
    content: string;
  }): Promise<{ ok: boolean; transferId?: string; transferPath?: string; bytes?: number; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const rawName = String(input.fileName || '').trim();
      if (!rawName || rawName.includes('..') || rawName.includes('/') || rawName.includes('\\')) {
        return { ok: false, error: 'INVALID_TRANSFER_FILENAME_TRAVERSAL' };
      }
      const safeName = path.basename(rawName);
      const transferId = `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const tmpDir = path.join(this.transfersDir, `.tmp-${transferId}`);
      const finalDir = path.join(this.transfersDir, transferId);
      try {
        fs.mkdirSync(tmpDir, { recursive: true });
        const tmpFile = path.join(tmpDir, safeName);
        fs.writeFileSync(tmpFile, String(input.content ?? ''), { encoding: 'utf8', flag: 'wx' });
        const stat = fs.statSync(tmpFile);
        this.writeJsonAtomic(path.join(tmpDir, 'manifest.json'), {
          transferId,
          fromAgentId: input.fromAgentId,
          toAgentId: input.toAgentId,
          fileName: safeName,
          bytes: stat.size,
          committedAtUtc: new Date().toISOString(),
        });
        fs.renameSync(tmpDir, finalDir);
        const transferPath = path.join(finalDir, safeName);
        this.appendEvent('TRANSFER_COMMITTED', transferId, `${input.fromAgentId}->${input.toAgentId}:${safeName}`);
        return { ok: true, transferId, transferPath, bytes: stat.size };
      } catch (err) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
        return { ok: false, error: err instanceof Error ? err.message : 'TRANSFER_FAILED' };
      }
    });
  }

  getSidebarLayout(): SidebarLayoutConfig {
    this.ensureDirs();
    const layout = this.readJson<SidebarLayoutConfig>(this.sidebarLayoutFile, { version: 1, sections: [] });
    return { version: 1, sections: Array.isArray(layout.sections) ? layout.sections : [] };
  }

  saveSidebarLayout(layout: SidebarLayoutConfig): Promise<{ ok: boolean; layout?: SidebarLayoutConfig; error?: string }> {
    return this.enqueue(async () => {
      this.ensureDirs();
      const sections = Array.isArray(layout.sections) ? layout.sections : [];
      if (sections.length > SIDEBAR_SECTION_LIMIT) {
        return { ok: false, error: `Vượt trần ${SIDEBAR_SECTION_LIMIT} thư mục Sidebar.` };
      }
      let totalChats = 0;
      for (const sec of sections) {
        const name = String(sec.name || '').trim();
        if (!name || name.length > SIDEBAR_NAME_LIMIT) {
          return { ok: false, error: `Tên thư mục phải từ 1..${SIDEBAR_NAME_LIMIT} ký tự.` };
        }
        totalChats += Array.isArray(sec.chatIds) ? sec.chatIds.length : 0;
      }
      if (totalChats > SIDEBAR_CHAT_LIMIT) {
        return { ok: false, error: `Vượt trần ${SIDEBAR_CHAT_LIMIT} mục chat trong Sidebar.` };
      }
      const normalized: SidebarLayoutConfig = {
        version: 1,
        sections: sections.map((s) => ({
          id: String(s.id || `sec-${Date.now().toString(36)}`),
          name: s.name.trim(),
          chatIds: Array.from(new Set(s.chatIds || [])),
        })),
      };
      this.writeJsonAtomic(this.sidebarLayoutFile, normalized);
      return { ok: true, layout: normalized };
    });
  }
}
