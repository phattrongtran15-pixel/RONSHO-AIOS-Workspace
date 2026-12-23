/**
 * Typed client helpers & OpenBot `#recipients` / `@[Name](agent:<id>)` parser for M17 UI.
 */

export const CLIENT_TAG_REFERENCE_PATTERN = /@\[([^\]]+)\]\(agent:([^)]+)\)/g;

export interface UiChannelMember {
  agentId: string;
  name: string;
  role?: string;
}

export interface UiChannelMessage {
  messageId: string;
  channelId: string;
  requestId: string;
  senderType: 'user' | 'agent' | 'system';
  senderId: string;
  senderName: string;
  text: string;
  recipientIds: string[];
  idleIds: string[];
  routingMode: string;
  transferId?: string;
  createdAtUtc: string;
}

export interface UiChannelRecord {
  id: string;
  name: string;
  members: UiChannelMember[];
  leadAgentId: string;
  contexts: Record<string, { threadId: string }>;
  messages: UiChannelMessage[];
  unreadCount: number;
  maxRepliesPerRequest: number;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface UiAgentWait {
  waitId: string;
  fromAgentId: string;
  toAgentId: string;
  channelId: string | null;
  reason: string;
  createdAtUtc: string;
  wokenAtUtc: string | null;
  wakeDeliveryId: string | null;
}

export interface UiSidebarFolderSection {
  id: string;
  name: string;
  chatIds: string[];
}

export interface UiRecipientPreview {
  recipientIds: string[];
  idleIds: string[];
  mode: 'explicit' | 'everyone' | 'mention' | 'reply' | 'lead';
}

export function previewChannelRecipients(
  channel: Pick<UiChannelRecord, 'members' | 'leadAgentId'>,
  text: string
): UiRecipientPreview {
  const memberIds = channel.members.map((m) => m.agentId);
  const idleExcluding = (activeIds: string[]) => memberIds.filter((id) => !activeIds.includes(id));

  if (/^@everyone(?:\s|$)/i.test(text.trim())) {
    return { recipientIds: [...memberIds], idleIds: [], mode: 'everyone' };
  }

  const re = new RegExp(CLIENT_TAG_REFERENCE_PATTERN.source, 'g');
  const taggedIds: string[] = [];
  for (let m = re.exec(text); m !== null; m = re.exec(text)) {
    const id = m[2]?.trim();
    if (id && memberIds.includes(id) && !taggedIds.includes(id)) {
      taggedIds.push(id);
    }
  }
  if (taggedIds.length > 0) {
    return { recipientIds: taggedIds, idleIds: idleExcluding(taggedIds), mode: 'mention' };
  }

  const lower = text.toLowerCase();
  const sorted = [...channel.members].sort((a, b) => b.name.length - a.name.length);
  for (const mem of sorted) {
    if (lower.includes(`@${mem.name.toLowerCase()}`)) {
      return { recipientIds: [mem.agentId], idleIds: idleExcluding([mem.agentId]), mode: 'mention' };
    }
  }

  const lead = memberIds.includes(channel.leadAgentId) ? channel.leadAgentId : memberIds[0];
  const finalIds = lead ? [lead] : [];
  return { recipientIds: finalIds, idleIds: idleExcluding(finalIds), mode: 'lead' };
}

export async function fetchOpenBotChannelWorkspace(): Promise<{
  channels: UiChannelRecord[];
  waits: UiAgentWait[];
  sections: UiSidebarFolderSection[];
}> {
  try {
    const [chRes, wRes, layRes] = await Promise.all([
      fetch('/api/openbot/channels'),
      fetch('/api/openbot/channels/waits'),
      fetch('/api/openbot/channels/sidebar-layout'),
    ]);
    const chJson = chRes.ok ? ((await chRes.json()) as { channels?: UiChannelRecord[] }) : {};
    const wJson = wRes.ok ? ((await wRes.json()) as { waits?: UiAgentWait[] }) : {};
    const lJson = layRes.ok
      ? ((await layRes.json()) as { layout?: { sections?: UiSidebarFolderSection[] } })
      : {};
    return {
      channels: Array.isArray(chJson.channels) ? chJson.channels : [],
      waits: Array.isArray(wJson.waits) ? wJson.waits : [],
      sections: Array.isArray(lJson.layout?.sections) ? lJson.layout.sections : [],
    };
  } catch {
    return { channels: [], waits: [], sections: [] };
  }
}

export async function createOpenBotChannelApi(input: {
  name: string;
  members: UiChannelMember[];
  leadAgentId?: string;
}): Promise<{ ok: boolean; channel?: UiChannelRecord; error?: string }> {
  const res = await fetch('/api/openbot/channels', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return (await res.json()) as { ok: boolean; channel?: UiChannelRecord; error?: string };
}

export async function postOpenBotChannelMessageApi(
  channelId: string,
  payload: {
    text: string;
    senderType?: 'user' | 'agent' | 'system';
    senderId?: string;
    senderName?: string;
    requestId?: string;
    transferId?: string;
  }
): Promise<{
  ok: boolean;
  message?: UiChannelMessage;
  resolution?: UiRecipientPreview;
  channel?: UiChannelRecord;
  error?: string;
}> {
  const res = await fetch(`/api/openbot/channels/${encodeURIComponent(channelId)}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return (await res.json()) as {
    ok: boolean;
    message?: UiChannelMessage;
    resolution?: UiRecipientPreview;
    channel?: UiChannelRecord;
    error?: string;
  };
}

export async function saveOpenBotSidebarLayoutApi(
  sections: UiSidebarFolderSection[]
): Promise<{ ok: boolean; layout?: { sections: UiSidebarFolderSection[] }; error?: string }> {
  const res = await fetch('/api/openbot/channels/sidebar-layout', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: 1, sections }),
  });
  return (await res.json()) as {
    ok: boolean;
    layout?: { sections: UiSidebarFolderSection[] };
    error?: string;
  };
}

export async function registerOpenBotWaitApi(input: {
  fromAgentId: string;
  toAgentId: string;
  channelId?: string | null;
  reason?: string;
}): Promise<{ ok: boolean; wait?: UiAgentWait; error?: string }> {
  const res = await fetch('/api/openbot/channels/waits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return (await res.json()) as { ok: boolean; wait?: UiAgentWait; error?: string };
}

export async function wakeOpenBotWaitApi(
  waitId: string
): Promise<{ ok: boolean; wait?: UiAgentWait; error?: string }> {
  const res = await fetch(`/api/openbot/channels/waits/${encodeURIComponent(waitId)}/wake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  return (await res.json()) as { ok: boolean; wait?: UiAgentWait; error?: string };
}

export async function commitOpenBotTransferApi(input: {
  fromAgentId: string;
  toAgentId: string;
  fileName: string;
  content: string;
}): Promise<{ ok: boolean; transferId?: string; transferPath?: string; bytes?: number; error?: string }> {
  const res = await fetch('/api/openbot/channels/transfers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return (await res.json()) as {
    ok: boolean;
    transferId?: string;
    transferPath?: string;
    bytes?: number;
    error?: string;
  };
}

export interface UiCustomBotRecord {
  id: string;
  name: string;
  role: string;
  primaryModelId?: string | null;
  providerId?: string | null;
}

export async function listOpenBotBotsApi(): Promise<{ ok: boolean; bots?: UiCustomBotRecord[]; error?: string }> {
  try {
    const res = await fetch('/api/openbot/bots', { cache: 'no-store' });
    return (await res.json()) as { ok: boolean; bots?: UiCustomBotRecord[]; error?: string };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function createOpenBotBotApi(input: {
  name: string;
  role: string;
  primaryModelId?: string;
  providerId?: string;
}): Promise<{ ok: boolean; bot?: UiCustomBotRecord; error?: string }> {
  const res = await fetch('/api/openbot/bots', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: {
        name: input.name,
        role: input.role,
        primaryModelId: input.primaryModelId || 'gemini-3.5-flash-lite',
        providerId: input.providerId || 'gemini',
        workspaceAccess: 'workspace',
        computerUse: false,
        reasoningEffort: 'medium',
      },
      operationId: `bot-${Date.now().toString(36)}`,
    }),
  });
  return (await res.json()) as { ok: boolean; bot?: UiCustomBotRecord; error?: string };
}
