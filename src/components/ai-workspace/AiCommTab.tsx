import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  PanelLeft,
  PanelRight,
  Plus,
  X,
} from 'lucide-react';
import {
  cancelWsRun,
  createWsSession,
  fetchStewardBrainOverview,
  fetchWsJson,
  listWsMessages,
  listWsSessions,
  loadWorkspaceBootstrap,
  runParallelCouncilOrArena,
  streamWsSessionRun,
} from './aiWorkspaceApi';
import { notifyAiSessionsUpdated, type AiWorkspaceNavState } from './aiWorkspaceStore';
import type {
  AiExecutionMode,
  WsChatMessage,
  WsModeSuggestion,
  WsModelItem,
  WsProjectItem,
  WsSessionItem,
  WsSessionPinInfo,
} from './aiWorkspaceTypes';
import { useStewardBrain } from './useStewardBrain';
import {
  buildOfflinePreviewReply,
  buildSeedConversationForAgent,
  STUDIO_AGENT_CHANNELS,
  type RichChatMessage,
  type StudioAgentChannel,
} from './chatRichBlocks';
import {
  buildBtwOfflineReply,
  isNearStreamBottom,
  parseSlashCommand,
  splitRollingChunks,
  splitThinkingLines,
} from './chatFlowUtils';
import { AgentAvatar } from './AgentAvatar';
import { BtwSideChatPanel, type BtwSideMessage } from './BtwSideChatPanel';
import { ChatAgentsSidebar } from './ChatAgentsSidebar';
import { ChatRoutingDrawer } from './ChatRoutingDrawer';
import { PillComposer } from './PillComposer';
import {
  InteractivePollCard,
  PlanChecklistCard,
  SubAgentsCard,
  TelemetryMemoryPill,
  ThinkingStream,
} from './RichTurnBlocks';
import { StewardMarkdown } from '../steward/StewardMarkdown';
import { useControlCenter } from '../../state/ControlCenterContext';
import {
  commitOpenBotTransferApi,
  createOpenBotBotApi,
  createOpenBotChannelApi,
  fetchOpenBotChannelWorkspace,
  listOpenBotBotsApi,
  postOpenBotChannelMessageApi,
  previewChannelRecipients,
  registerOpenBotWaitApi,
  saveOpenBotSidebarLayoutApi,
  wakeOpenBotWaitApi,
  type UiAgentWait,
  type UiChannelRecord,
  type UiCustomBotRecord,
  type UiSidebarFolderSection,
} from './openbotChannelClient';

interface AiCommTabProps {
  navState: AiWorkspaceNavState;
  onUpdateNav: (patch: Partial<AiWorkspaceNavState>) => void;
  onOpenNoteSoul: () => void;
  onOpenMoreTools: () => void;
}

const DEFAULT_MODEL_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'auto', label: 'Auto-Pick 6-Slot · High' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro · Strategic' },
  { id: 'claude-opus-4', label: 'Claude Opus · Deep Verify' },
  { id: 'gpt-4o', label: 'GPT-4o · Multimodal' },
];

export const AiCommTab: React.FC<AiCommTabProps> = ({
  navState,
  onUpdateNav,
  onOpenNoteSoul,
  onOpenMoreTools,
}) => {
  const { navigate } = useControlCenter();

  const [online, setOnline] = useState(false);
  const [noAiAvailable, setNoAiAvailable] = useState(false);
  const [killSwitchLocked, setKillSwitchLocked] = useState(false);
  const [workspaces, setWorkspaces] = useState<WsProjectItem[]>([]);
  const [models, setModels] = useState<WsModelItem[]>([]);
  const [pipelines, setPipelines] = useState<Array<{ pipeline_id: string; name: string }>>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState('');
  const [sessions, setSessions] = useState<WsSessionItem[]>([]);

  // Studio Agent Tabs & Per-Agent Conversation Store
  const [activeAgentId, setActiveAgentId] = useState<string>('atlas');
  const [openAgentTabs, setOpenAgentTabs] = useState<string[]>(['atlas']);
  const [agentMessagesMap, setAgentMessagesMap] = useState<Record<string, RichChatMessage[]>>(() => ({
    atlas: buildSeedConversationForAgent('atlas'),
    'thu-ve-bin': buildSeedConversationForAgent('thu-ve-bin'),
  }));
  const [unreadByAgent, setUnreadByAgent] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    STUDIO_AGENT_CHANNELS.forEach((ch) => {
      map[ch.id] = ch.id === 'atlas' ? 0 : ch.unread;
    });
    return map;
  });

  // Live backend session messages (when user explicitly selects a :8791 session)
  const [liveMessages, setLiveMessages] = useState<RichChatMessage[] | null>(null);

  const [execMode, setExecMode] = useState<AiExecutionMode>('single');
  const [industryPackId, setIndustryPackId] = useState('auto');
  const [selectedModel, setSelectedModel] = useState('auto');
  const [modeSuggestion, setModeSuggestion] = useState<WsModeSuggestion | null>(null);
  const [draft, setDraft] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [hindsightBanner, setHindsightBanner] = useState<string | null>(null);

  // Clean Simple-but-Strong Shell Panel Toggles
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [routingDrawerOpen, setRoutingDrawerOpen] = useState(false);

  // Rolling Chat state (smart auto-follow + pause when reading history)
  const [autoRollEnabled, setAutoRollEnabled] = useState(true);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [hasUnseenRollingDelta, setHasUnseenRollingDelta] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);

  // OpenBot Group Channels, Sidebar Folders, Custom Bots & `agent_waits`
  const [channels, setChannels] = useState<UiChannelRecord[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [agentWaits, setAgentWaits] = useState<UiAgentWait[]>([]);
  const [customFolders, setCustomFolders] = useState<UiSidebarFolderSection[]>([]);
  const [customBots, setCustomBots] = useState<UiCustomBotRecord[]>([]);

  // Ephemeral /btw Side-Question Chat state (isolated from main thread)
  const [btwOpen, setBtwOpen] = useState(false);
  const [btwMessages, setBtwMessages] = useState<BtwSideMessage[]>([]);
  const [btwStreaming, setBtwStreaming] = useState(false);
  const btwTimersRef = useRef<number[]>([]);
  const mainRollingTimersRef = useRef<number[]>([]);

  const activeRunRef = useRef<{ runId: string; clientRunId: string; abort: AbortController } | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeAgent: StudioAgentChannel = useMemo(() => {
    const builtIn = STUDIO_AGENT_CHANNELS.find((c) => c.id === activeAgentId);
    if (builtIn) return builtIn;
    const custom = customBots.find((b) => b.id === activeAgentId);
    if (custom) {
      return {
        id: custom.id,
        name: custom.name,
        role: custom.role,
        group: 'Launch',
        tone: 'atlas',
        timeLabel: 'LIVE',
        unread: 0,
        preview: custom.primaryModelId || 'OpenBot Vault',
        defaultModel: custom.primaryModelId || 'gemini-3.5-flash-lite',
        systemHint: `Bạn là Bot ${custom.name} (${custom.role}) trong RONSHO-AIOS.`,
      };
    }
    return STUDIO_AGENT_CHANNELS[1];
  }, [activeAgentId, customBots]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? null,
    [channels, activeChannelId]
  );

  const activeRecipientPreview = useMemo(
    () => (activeChannel ? previewChannelRecipients(activeChannel, draft) : null),
    [activeChannel, draft]
  );

  const mentionCandidates = useMemo(() => {
    if (activeChannel) {
      return activeChannel.members.map((m) => ({
        id: m.agentId,
        name: m.name,
        role: m.role,
      }));
    }
    return STUDIO_AGENT_CHANNELS.map((c) => ({ id: c.id, name: c.name, role: c.role }));
  }, [activeChannel]);

  const messages: RichChatMessage[] = useMemo(() => {
    if (activeChannel) {
      return activeChannel.messages.map((m) => ({
        message_id: m.messageId,
        role: m.senderType === 'user' ? 'user' : 'assistant',
        content: m.text,
        rich: {
          timestampLabel: `${m.senderName} · Đích: ${m.recipientIds.join(', ')}${m.idleIds.length > 0 ? ` · Idle: ${m.idleIds.join(', ')}` : ''}`,
        },
      }));
    }
    if (liveMessages && liveMessages.length > 0) return liveMessages;
    return agentMessagesMap[activeAgentId] ?? buildSeedConversationForAgent(activeAgentId);
  }, [activeChannel, liveMessages, agentMessagesMap, activeAgentId]);

  const steward = useStewardBrain({
    workspaceId: navState.workspaceId,
    branch: navState.branch,
    activeSessionId: navState.activeSessionId,
    selectedModel,
    onCreatedSession: (s) => {
      setSessions((prev) => [s, ...prev]);
      onUpdateNav({ activeSessionId: s.session_id });
      notifyAiSessionsUpdated();
    },
    onError: setErrorText,
  });

  const loadMessagesFor = useCallback(
    async (sid: string | null) => {
      if (!sid || !online) {
        setLiveMessages(null);
        return;
      }
      const fetched = await listWsMessages(sid).catch(() => []);
      setLiveMessages(fetched.length > 0 ? (fetched as RichChatMessage[]) : null);
      await steward.refreshPin(sid);
    },
    [online, steward.refreshPin]
  );

  const reloadChannelWorkspace = useCallback(async () => {
    const [ws, botsRes] = await Promise.all([fetchOpenBotChannelWorkspace(), listOpenBotBotsApi()]);
    setChannels(ws.channels);
    setAgentWaits(ws.waits);
    setCustomFolders(ws.sections);
    if (botsRes.ok && Array.isArray(botsRes.bots)) {
      setCustomBots(botsRes.bots);
    }
  }, []);

  const bootstrapAll = useCallback(async () => {
    void reloadChannelWorkspace();
    const boot = await loadWorkspaceBootstrap();
    setOnline(boot.online);
    setNoAiAvailable(boot.noAiAvailable);
    setKillSwitchLocked(boot.killSwitchLocked);
    setWorkspaces(boot.workspaces);
    if (!boot.online) {
      setModels([]);
      return;
    }
    const [sessList, brain, pipeData] = await Promise.all([
      listWsSessions(navState.workspaceId).catch(() => []),
      fetchStewardBrainOverview(navState.activeSessionId).catch(() => null),
      fetchWsJson<{ pipelines?: Array<{ pipeline_id: string; name: string }> }>(
        '/api/v1/workspace/pipelines'
      ).catch(() => null),
    ]);
    setSessions(sessList);
    setModels(steward.applyBrainPayload(brain, boot.models));
    const pList = pipeData?.pipelines ?? [];
    setPipelines(pList);
    if (pList[0] && !selectedPipelineId) setSelectedPipelineId(pList[0].pipeline_id);
    const targetSid =
      navState.activeSessionId && sessList.some((s) => s.session_id === navState.activeSessionId)
        ? navState.activeSessionId
        : sessList[0]?.session_id ?? null;
    if (targetSid !== navState.activeSessionId) onUpdateNav({ activeSessionId: targetSid });
    if (targetSid) {
      const fetched = await listWsMessages(targetSid).catch(() => []);
      if (fetched.length > 0) setLiveMessages(fetched as RichChatMessage[]);
    }
  }, [
    steward.applyBrainPayload,
    navState.activeSessionId,
    navState.workspaceId,
    onUpdateNav,
    selectedPipelineId,
  ]);

  useEffect(() => {
    void bootstrapAll();
  }, [bootstrapAll]);

  useEffect(() => {
    void loadMessagesFor(navState.activeSessionId);
  }, [navState.activeSessionId, loadMessagesFor]);

  const clearMainRollingTimers = useCallback(() => {
    mainRollingTimersRef.current.forEach((id) => window.clearTimeout(id));
    mainRollingTimersRef.current = [];
  }, []);

  const clearBtwTimers = useCallback(() => {
    btwTimersRef.current.forEach((id) => window.clearTimeout(id));
    btwTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearMainRollingTimers();
      clearBtwTimers();
    };
  }, [clearMainRollingTimers, clearBtwTimers]);

  const scrollToBottom = useCallback((smooth = true) => {
    setUserScrolledUp(false);
    setHasUnseenRollingDelta(false);
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    } else {
      bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }
  }, []);

  const scrollToTop = useCallback(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const prevMsgCountRef = useRef<number>(messages.length);
  const prevAgentRef = useRef<string>(activeAgentId);
  const lastMsgSignature = useMemo(() => {
    const last = messages[messages.length - 1];
    if (!last) return '';
    return `${last.message_id}:${last.content?.length ?? 0}:${last.reasoning_trace?.length ?? 0}`;
  }, [messages]);

  useEffect(() => {
    if (prevAgentRef.current !== activeAgentId) {
      prevAgentRef.current = activeAgentId;
      prevMsgCountRef.current = messages.length;
      setUserScrolledUp(false);
      setHasUnseenRollingDelta(false);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      return;
    }

    const grew = messages.length > prevMsgCountRef.current || Boolean(streamingMsgId) || isRunning;
    prevMsgCountRef.current = messages.length;
    if (!grew) return;

    if (autoRollEnabled && !userScrolledUp) {
      window.requestAnimationFrame(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        el.scrollTo({
          top: el.scrollHeight,
          behavior: streamingMsgId ? 'auto' : 'smooth',
        });
      });
    } else if (userScrolledUp) {
      setHasUnseenRollingDelta(true);
    }
  }, [messages.length, lastMsgSignature, activeAgentId, autoRollEnabled, userScrolledUp, streamingMsgId, isRunning]);

  const handleSelectAgent = (agent: StudioAgentChannel) => {
    setLiveMessages(null);
    setActiveAgentId(agent.id);
    setOpenAgentTabs((prev) => (prev.includes(agent.id) ? prev : [...prev, agent.id]));
    setAgentMessagesMap((prev) =>
      prev[agent.id] ? prev : { ...prev, [agent.id]: buildSeedConversationForAgent(agent.id) }
    );
    setUnreadByAgent((prev) => ({ ...prev, [agent.id]: 0 }));
    setMobileSidebarOpen(false);
    setErrorText(null);
  };

  const handleNewChat = async () => {
    setErrorText(null);
    setModeSuggestion(null);
    setLiveMessages(null);
    setAgentMessagesMap((prev) => ({
      ...prev,
      [activeAgentId]: [
        {
          message_id: `sys-welcome-${Date.now()}`,
          role: 'assistant',
          provider: `${activeAgent.name} · ${activeAgent.role}`,
          model_id: selectedModel === 'auto' ? 'Auto-Pick 6-Slot' : selectedModel,
          status: 'DONE',
          content: `Bắt đầu phiên làm việc mới cùng **${activeAgent.name}**. ${activeAgent.systemHint}`,
          rich: {
            telemetryPill: {
              stepsCount: 1,
              memorySavedCount: 0,
              durationLabel: '0.1s',
              memorySummary: 'Sẵn sàng ghi nhớ qua Thủ vệ Bin (/api/hindsight/retain).',
              stepsDetail: [{ title: 'Khởi tạo bối cảnh phiên mới', status: 'done', durationMs: 90 }],
            },
          },
        },
      ],
    }));

    if (online) {
      try {
        const created = await createWsSession({
          workspace_id: navState.workspaceId,
          branch: navState.branch,
          mode: String(steward.agentMode),
          model_id: selectedModel,
        });
        setSessions((prev) => [created, ...prev]);
        onUpdateNav({ activeSessionId: created.session_id });
        steward.setSessionPin(null);
        notifyAiSessionsUpdated();
      } catch {
        /* keep local clean session */
      }
    }
  };

  const handleRetainMemory = async (summaryText: string) => {
    try {
      const resp = await fetch('/api/hindsight/retain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: summaryText,
          source: `chat:${activeAgent.id}`,
          workspace_id: navState.workspaceId,
          tags: ['chat-space', activeAgent.id],
        }),
      });
      if (resp.ok) {
        setHindsightBanner('Thủ vệ Bin đã lưu ký ức vào /api/hindsight/retain.');
        window.setTimeout(() => setHindsightBanner(null), 3200);
        return;
      }
      throw new Error(`HTTP ${resp.status}`);
    } catch {
      setHindsightBanner('Đã xếp hàng lưu ký ức vào Thủ vệ Bin (chế độ xem trước offline).');
      window.setTimeout(() => setHindsightBanner(null), 3200);
    }
  };

  const handleStop = async () => {
    clearMainRollingTimers();
    setStreamingMsgId(null);
    const cur = activeRunRef.current;
    if (cur) {
      cur.abort.abort();
      await cancelWsRun(cur.runId || cur.clientRunId).catch(() => {});
    }
    setIsRunning(false);
  };

  const handleStopBtw = () => {
    clearBtwTimers();
    setBtwStreaming(false);
    setBtwMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  };

  const handleSendBtw = async (question: string) => {
    const cleanQ = question.trim();
    if (!cleanQ) return;
    clearBtwTimers();
    setBtwOpen(true);
    setRoutingDrawerOpen(false);

    const userMsg: BtwSideMessage = {
      id: `btw-u-${Date.now()}`,
      role: 'user',
      content: cleanQ,
    };
    const asstId = `btw-a-${Date.now() + 1}`;
    const mainTopic =
      messages.find((m) => m.role === 'user')?.content || activeAgent.preview || activeAgent.name;

    setBtwMessages((prev) => [
      ...prev,
      userMsg,
      { id: asstId, role: 'assistant', content: '', thinking: '', streaming: true },
    ]);
    setBtwStreaming(true);

    const streamBtwReveal = (thinkingText: string, answerText: string) => {
      const thoughtLines = splitThinkingLines(thinkingText);
      const answerChunks = splitRollingChunks(answerText, 4);
      let elapsed = 80;

      thoughtLines.forEach((line, idx) => {
        const tid = window.setTimeout(() => {
          setBtwMessages((prev) =>
            prev.map((m) =>
              m.id === asstId
                ? { ...m, thinking: idx === 0 ? line : `${m.thinking ?? ''}\n${line}` }
                : m
            )
          );
        }, elapsed);
        btwTimersRef.current.push(tid);
        elapsed += 120;
      });

      answerChunks.forEach((chunk) => {
        const tid = window.setTimeout(() => {
          setBtwMessages((prev) =>
            prev.map((m) => (m.id === asstId ? { ...m, content: `${m.content}${chunk}` } : m))
          );
        }, elapsed);
        btwTimersRef.current.push(tid);
        elapsed += 28;
      });

      const doneTid = window.setTimeout(() => {
        setBtwMessages((prev) =>
          prev.map((m) => (m.id === asstId ? { ...m, streaming: false } : m))
        );
        setBtwStreaming(false);
      }, elapsed + 40);
      btwTimersRef.current.push(doneTid);
    };

    // Try real backend quick steward chat when reachable, fallback gracefully when offline
    if (online && !noAiAvailable && !killSwitchLocked) {
      try {
        const res = await fetch('/api/steward/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `[Hỏi nhanh /btw · không lưu vào luồng chính · tác nhân ${activeAgent.name} · chủ đề: ${mainTopic.slice(0, 120)}]\n${cleanQ}`,
            history: btwMessages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { reply?: string; thinking?: string };
          if (data.reply) {
            streamBtwReveal(
              data.thinking ||
                `Đọc nhanh ngữ cảnh ${activeAgent.name}.\nTrả lời trực tiếp câu hỏi bên lề không ảnh hưởng phiên chính.`,
              data.reply
            );
            return;
          }
        }
      } catch {
        // Fall through cleanly to offline preview reply
      }
    }

    const fallback = buildBtwOfflineReply({
      question: cleanQ,
      agentName: activeAgent.name,
      mainTopicHint: mainTopic,
    });
    streamBtwReveal(fallback.thinking, fallback.answer);
  };

  const handleOpenBtw = (initialQuestion?: string) => {
    setBtwOpen(true);
    setRoutingDrawerOpen(false);
    if (initialQuestion && initialQuestion.trim()) {
      void handleSendBtw(initialQuestion);
    }
  };

  const appendLocalMessages = (newMsgs: RichChatMessage[]) => {
    if (liveMessages && liveMessages.length > 0) {
      setLiveMessages((prev) => [...(prev ?? []), ...newMsgs]);
      return;
    }
    setAgentMessagesMap((prev) => {
      const current = prev[activeAgentId] ?? buildSeedConversationForAgent(activeAgentId);
      return { ...prev, [activeAgentId]: [...current, ...newMsgs] };
    });
  };

  const updateLastAssistantMessage = (
    asstMsgId: string,
    updater: (m: RichChatMessage) => RichChatMessage
  ) => {
    if (liveMessages && liveMessages.length > 0) {
      setLiveMessages((prev) =>
        (prev ?? []).map((m) => (m.message_id === asstMsgId ? updater(m) : m))
      );
      return;
    }
    setAgentMessagesMap((prev) => {
      const current = prev[activeAgentId] ?? [];
      return {
        ...prev,
        [activeAgentId]: current.map((m) => (m.message_id === asstMsgId ? updater(m) : m)),
      };
    });
  };

  const handleSend = async (overridePrompt?: string, consentSwitchTo?: string) => {
    const text = (overridePrompt ?? draft).trim();
    if (!text) return;

    // Intercept `/btw` slash command even while main chat is busy!
    const slash = parseSlashCommand(text);
    if (slash.type === 'btw') {
      if (!overridePrompt) setDraft('');
      handleOpenBtw(slash.question);
      return;
    }

    if (isRunning) return;
    setErrorText(null);
    setModeSuggestion(null);
    if (killSwitchLocked) {
      setErrorText('KILL_SWITCH_423: Đang đóng băng khẩn cấp (HTTP 423) — mọi lệnh chạy AI bị khóa.');
      return;
    }
    if (!overridePrompt) setDraft('');
    setLastPrompt(text);

    // Route through OpenBot Group Channel store (`/api/openbot/channels`) when Group Chat is active
    if (activeChannel) {
      const reqId = `req-${Date.now().toString(36)}`;
      const res = await postOpenBotChannelMessageApi(activeChannel.id, {
        text,
        senderType: 'user',
        senderId: 'ron-sovereign',
        senderName: 'Anh Ron',
        requestId: reqId,
      });
      if (res.ok && res.channel && res.resolution) {
        const targetNames = res.resolution.recipientIds
          .map((id) => activeChannel.members.find((m) => m.agentId === id)?.name || id)
          .join(', ');
        await postOpenBotChannelMessageApi(activeChannel.id, {
          text: `Đã nhận lệnh theo chế độ **${res.resolution.mode}** -> Đích trả lời: **${targetNames}** (thành viên khác giữ trạng thái \`idle\` 0 tốn token).`,
          senderType: 'agent',
          senderId: res.resolution.recipientIds[0] || activeChannel.leadAgentId,
          senderName: targetNames || activeChannel.leadAgentId,
          requestId: reqId,
        });
        await reloadChannelWorkspace();
      } else if (res.error) {
        setErrorText(res.error);
      }
      return;
    }
    if (consentSwitchTo) steward.setAgentMode(consentSwitchTo);
    setUserScrolledUp(false);
    setHasUnseenRollingDelta(false);

    const timeNow = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Graceful Offline Preview Fallback with smooth Rolling Chat & Thinking stream
    if (!online || noAiAvailable) {
      clearMainRollingTimers();
      const userMsg: RichChatMessage = {
        message_id: `u-demo-${Date.now()}`,
        role: 'user',
        content: text,
        rich: { timestampLabel: `Hôm nay ${timeNow}` },
      };
      const fullReply = buildOfflinePreviewReply({
        agent: activeAgent,
        prompt: text,
        execMode,
        selectedModel,
      });
      const asstId = fullReply.message_id;
      const streamingStub: RichChatMessage = {
        ...fullReply,
        status: 'STREAMING',
        reasoning_trace: '',
        content: '',
        rich: {
          planChecklist: fullReply.rich?.planChecklist,
          subAgents: fullReply.rich?.subAgents,
        },
      };
      appendLocalMessages([userMsg, streamingStub]);
      setIsRunning(true);
      setStreamingMsgId(asstId);

      const thoughtLines = splitThinkingLines(fullReply.reasoning_trace || '');
      const contentChunks = splitRollingChunks(fullReply.content, 5);
      let elapsed = 90;

      thoughtLines.forEach((line, idx) => {
        const tid = window.setTimeout(() => {
          updateLastAssistantMessage(asstId, (m) => ({
            ...m,
            reasoning_trace: idx === 0 ? line : `${m.reasoning_trace || ''}\n${line}`,
          }));
        }, elapsed);
        mainRollingTimersRef.current.push(tid);
        elapsed += 140;
      });

      contentChunks.forEach((chunk) => {
        const tid = window.setTimeout(() => {
          updateLastAssistantMessage(asstId, (m) => ({
            ...m,
            content: `${m.content}${chunk}`,
          }));
        }, elapsed);
        mainRollingTimersRef.current.push(tid);
        elapsed += 24;
      });

      const finishTid = window.setTimeout(() => {
        updateLastAssistantMessage(asstId, (m) => ({
          ...m,
          status: 'DONE',
          rich: fullReply.rich,
        }));
        setStreamingMsgId(null);
        setIsRunning(false);
      }, elapsed + 40);
      mainRollingTimersRef.current.push(finishTid);
      return;
    }

    // Real Backend Execution (:8791) — 100% preserved
    let sid = navState.activeSessionId;
    try {
      if (!sid) {
        const created = await createWsSession({
          workspace_id: navState.workspaceId,
          branch: navState.branch,
          mode: consentSwitchTo || String(steward.agentMode),
          model_id: selectedModel,
        });
        sid = created.session_id;
        setSessions((prev) => [created, ...prev]);
        onUpdateNav({ activeSessionId: sid });
        notifyAiSessionsUpdated();
      }
      const userMsgId = `u-${Date.now()}`;
      const asstMsgId = `a-${Date.now()}`;
      appendLocalMessages([
        { message_id: userMsgId, role: 'user', content: text, rich: { timestampLabel: `Hôm nay ${timeNow}` } },
        { message_id: asstMsgId, role: 'assistant', content: '', reasoning_trace: '', tool_cards: [] },
      ]);
      setIsRunning(true);

      if (execMode === 'pipeline') {
        if (!selectedPipelineId) throw new Error('Chưa chọn Pipeline Chuyên Gia.');
        const pSess = await fetchWsJson<{ session?: { session_id?: string }; session_id?: string }>(
          '/api/v1/workspace/pipelines/sessions/create',
          { method: 'POST', body: JSON.stringify({ pipeline_id: selectedPipelineId, title: text.slice(0, 48) }) }
        );
        const psid = pSess.session?.session_id || pSess.session_id || sid;
        const pRes = await fetchWsJson<{
          final_output?: string;
          output?: string;
          steps?: Array<{ step_name?: string; output?: string }>;
        }>('/api/v1/workspace/pipelines/send', {
          method: 'POST',
          body: JSON.stringify({ pipeline_id: selectedPipelineId, session_id: psid, prompt: text }),
        });
        const rendered =
          pRes.final_output ||
          pRes.output ||
          (pRes.steps ?? []).map((s) => `### ${s.step_name || 'Step'}\n${s.output || ''}`).join('\n\n') ||
          'Hoàn tất Pipeline.';
        updateLastAssistantMessage(asstMsgId, (m) => ({
          ...m,
          content: rendered,
          provider: 'Pipeline Engine',
          status: 'DONE',
        }));
        return;
      }

      if (execMode === 'council_3' || execMode === 'council_5' || execMode === 'arena_gp07') {
        const parRes = await runParallelCouncilOrArena({
          session_id: sid,
          prompt: text,
          execution_mode: execMode === 'arena_gp07' ? 'arena_gp07' : 'council',
          parallel_count: execMode === 'council_5' ? 5 : 3,
          industry_pack_id: industryPackId,
        });
        const synth = String(
          parRes.synthesis || parRes.final_answer || parRes.summary || JSON.stringify(parRes, null, 2)
        );
        updateLastAssistantMessage(asstMsgId, (m) => ({
          ...m,
          content: synth,
          provider: execMode.toUpperCase(),
          parallel_branches: Array.isArray(parRes.branches)
            ? (parRes.branches as WsChatMessage['parallel_branches'])
            : undefined,
          status: 'DONE',
        }));
        return;
      }

      const clientRunId = `cr-${Date.now().toString(36)}`;
      const abort = new AbortController();
      activeRunRef.current = { runId: '', clientRunId, abort };
      await streamWsSessionRun(
        sid,
        {
          prompt: text,
          client_run_id: clientRunId,
          workspace_id: navState.workspaceId,
          branch: navState.branch,
          mode: consentSwitchTo || String(steward.agentMode),
          consent_switch_to: consentSwitchTo || '',
          weapons: steward.weapons,
          model_id: selectedModel,
          industry_pack_id: industryPackId,
        },
        (ev) => {
          const t = String(ev.type || '');
          if (t === 'run_started') {
            if (activeRunRef.current) activeRunRef.current.runId = String(ev.run_id || '');
            updateLastAssistantMessage(asstMsgId, (m) => ({
              ...m,
              provider: String(ev.provider || ''),
              model_id: String(ev.model_id || ''),
            }));
          } else if (t === 'mode_routed') {
            const act = String(ev.active_mode || 'ask');
            steward.setEffectiveMode(act);
            updateLastAssistantMessage(asstMsgId, (m) => ({
              ...m,
              provider: String(ev.provider || m.provider || ''),
              model_id: String(ev.model_id || m.model_id || ''),
              tier: String(ev.tier || ''),
              active_mode: act,
              mode_label_vi: String(ev.mode_label_vi || act),
              route_source: String(ev.source || ''),
              route_confidence: Number(ev.confidence || 1),
              slot_rank: Number(ev.slot_rank || 0),
              pin_state: String(ev.pin_state || ''),
              continuity_hydrated: Boolean(ev.continuity_hydrated),
            }));
          } else if (t === 'mode_suggestion') {
            setModeSuggestion({
              run_id: String(ev.run_id || ''),
              current_mode: String(ev.current_mode || ''),
              current_label_vi: String(ev.current_label_vi || ''),
              suggested_mode: String(ev.suggested_mode || ''),
              suggested_label_vi: String(ev.suggested_label_vi || ''),
              confidence: Number(ev.confidence || 0.8),
              detector: String(ev.detector || ''),
              reason_vi: String(ev.reason_vi || ''),
            });
          } else if (t === 'reasoning_delta') {
            updateLastAssistantMessage(asstMsgId, (m) => ({
              ...m,
              reasoning_trace: `${m.reasoning_trace || ''}${String(ev.delta || '')}`,
            }));
          } else if (t === 'message_delta') {
            updateLastAssistantMessage(asstMsgId, (m) => ({
              ...m,
              content: `${m.content}${String(ev.delta || '')}`,
            }));
          } else if (t === 'tool_card') {
            updateLastAssistantMessage(asstMsgId, (m) => ({
              ...m,
              tool_cards: [
                ...(m.tool_cards ?? []),
                {
                  title: String(ev.title || 'Tool'),
                  status: String(ev.status || 'done'),
                  duration_ms: Number(ev.duration_ms || 0),
                },
              ],
            }));
          } else if (t === 'run_completed') {
            if (ev.session_pin && typeof ev.session_pin === 'object') {
              steward.setSessionPin(ev.session_pin as WsSessionPinInfo);
            }
            const nextTitle =
              typeof ev.session_title === 'string' && ev.session_title.trim()
                ? ev.session_title.trim()
                : null;
            if (nextTitle) {
              setSessions((prev) =>
                prev.map((s) => (s.session_id === sid ? { ...s, title: nextTitle } : s))
              );
            }
            updateLastAssistantMessage(asstMsgId, (m) => ({
              ...m,
              status: String(ev.status || 'DONE'),
              latency_ms: Number(ev.latency_ms || 0),
            }));
            notifyAiSessionsUpdated();
            window.setTimeout(() => {
              void listWsSessions(navState.workspaceId)
                .then((fresh) => {
                  if (fresh.length > 0) setSessions(fresh);
                })
                .catch(() => {});
            }, 3500);
          }
        },
        abort.signal
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setErrorText(err instanceof Error ? err.message : String(err));
      }
    } finally {
      activeRunRef.current = null;
      setIsRunning(false);
    }
  };

  const modelOptions = useMemo(() => {
    if (models.length > 0) {
      return [
        { id: 'auto', label: 'Auto-Pick 6-Slot · High', shortLabel: 'Auto' },
        ...models.map((m) => ({ id: m.model_id, label: m.label || m.model_id })),
      ];
    }
    return DEFAULT_MODEL_OPTIONS;
  }, [models]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const nearBottom = isNearStreamBottom({
      scrollHeight: el.scrollHeight,
      scrollTop: el.scrollTop,
      clientHeight: el.clientHeight,
      thresholdPx: 96,
    });
    setUserScrolledUp(!nearBottom);
    setShowScrollBottom(!nearBottom);
    setShowScrollTop(el.scrollTop > 320);
    if (nearBottom) {
      setHasUnseenRollingDelta(false);
    }
  };

  return (
    <div
      data-testid="ai-comm-tab"
      className="flex h-full w-full min-w-0 bg-[var(--bg-canvas)] overflow-hidden relative"
    >
      {/* Desktop Collapsible & Resizable Agents/Channels Sidebar */}
      {sidebarOpen && (
        <div className="hidden md:flex h-full shrink-0">
          <ChatAgentsSidebar
            activeAgentId={activeAgentId}
            onSelectAgent={(ch) => {
              setActiveChannelId(null);
              handleSelectAgent(ch);
            }}
            channels={channels}
            activeChannelId={activeChannelId}
            onSelectChannel={(ch) => setActiveChannelId(ch.id)}
            onCreateChannel={async (input) => {
              const res = await createOpenBotChannelApi(input);
              if (res.ok && res.channel) {
                await reloadChannelWorkspace();
                setActiveChannelId(res.channel.id);
                setHindsightBanner(`Đã tạo Nhóm "${res.channel.name}" (${res.channel.members.length} Agent)`);
              } else if (res.error) {
                setErrorText(res.error);
              }
            }}
            customFolders={customFolders}
            onCreateFolder={async (name) => {
              const next = [...customFolders, { id: `sec-${Date.now().toString(36)}`, name, chatIds: [] }];
              const res = await saveOpenBotSidebarLayoutApi(next);
              if (res.ok && res.layout) {
                setCustomFolders(res.layout.sections);
              } else if (res.error) {
                setErrorText(res.error);
              }
            }}
            sessions={sessions}
            activeSessionId={navState.activeSessionId}
            onSelectSession={(sid) => onUpdateNav({ activeSessionId: sid })}
            onNewChat={() => {
              setActiveChannelId(null);
              void handleNewChat();
            }}
            customBots={customBots}
            onCreateBot={async (botInput) => {
              const res = await createOpenBotBotApi(botInput);
              if (res.ok && res.bot) {
                await reloadChannelWorkspace();
                setActiveChannelId(null);
                setActiveAgentId(res.bot.id);
                setOpenAgentTabs((prev) => (prev.includes(res.bot!.id) ? prev : [...prev, res.bot!.id]));
                setHindsightBanner(`Đã tạo Bot "${res.bot.name}" (${res.bot.role}) vào kho OpenBot Vault.`);
              } else if (res.error) {
                setErrorText(res.error);
              }
            }}
            unreadByAgent={unreadByAgent}
            resizable
            onCollapse={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Mobile Slide-Over Agents Sidebar */}
      {mobileSidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[var(--bg-canvas)]/70 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">
            <ChatAgentsSidebar
              activeAgentId={activeAgentId}
              onSelectAgent={handleSelectAgent}
              sessions={sessions}
              activeSessionId={navState.activeSessionId}
              onSelectSession={(sid) => {
                onUpdateNav({ activeSessionId: sid });
                setMobileSidebarOpen(false);
              }}
              onNewChat={() => {
                setMobileSidebarOpen(false);
                void handleNewChat();
              }}
              unreadByAgent={unreadByAgent}
            />
          </div>
        </div>
      )}

      {/* Center Chat Workspace (85%+ height belongs to stream & pill composer) */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Single 44px TopBar matching reference_ui/01 — tuned cleanly down to 360px Galaxy S21 */}
        <header
          data-testid="chat-topbar"
          className="h-11 shrink-0 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] px-2 sm:px-2.5 flex items-center justify-between gap-1.5 sm:gap-2"
        >
          {/* Left: Sidebar Toggle + Active Agent Tabs + New Tab */}
          <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              data-testid="chat-toggle-sidebar-btn"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileSidebarOpen((v) => !v);
                } else {
                  setSidebarOpen((v) => !v);
                }
              }}
              title="Đóng mở danh sách tác nhân"
              aria-label="Đóng mở danh sách tác nhân"
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>

            {openAgentTabs.map((tabId) => {
              const ch =
                STUDIO_AGENT_CHANNELS.find((c) => c.id === tabId) ?? STUDIO_AGENT_CHANNELS[1];
              const isCurrent = tabId === activeAgentId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => handleSelectAgent(ch)}
                  className={`h-8 px-2 sm:px-2.5 rounded-[var(--radius-sm)] inline-flex items-center gap-1.5 sm:gap-2 shrink-0 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent'
                  }`}
                >
                  <AgentAvatar tone={ch.tone} size="xs" />
                  <span className="text-[12.5px] font-semibold whitespace-nowrap">{ch.name}</span>
                  <span className="hidden md:inline text-[11.5px] text-[var(--text-muted)] whitespace-nowrap">
                    · {ch.role}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => void handleNewChat()}
              title="Tạo phiên chat mới"
              aria-label="Tạo phiên chat mới"
              className="hidden sm:inline-flex w-7 h-7 rounded-[var(--radius-xs)] items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Right: Quiet micro status dot + Settings Drawer Toggle (Max 3-Control Rule) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              data-testid="chat-session-status-dot"
              title={
                killSwitchLocked
                  ? 'Kill-Switch 423 đang kích hoạt'
                  : online
                    ? 'Đang kết nối trực tiếp :8001'
                    : 'Chế độ xem trước ngoại tuyến'
              }
              className="w-7 h-7 inline-flex items-center justify-center"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  killSwitchLocked
                    ? 'bg-[var(--status-danger)]'
                    : online
                      ? 'bg-[var(--status-ok)]'
                      : 'bg-[var(--text-muted)]/60'
                }`}
              />
            </span>

            <button
              type="button"
              data-testid="chat-routing-drawer-toggle"
              onClick={() => setRoutingDrawerOpen((v) => !v)}
              title="Cấu hình phiên (Workspace, Git, 8-Key, MCP :8001)"
              aria-label="Mở cấu hình phiên"
              className={`w-8 h-8 sm:w-7 sm:h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center transition-colors cursor-pointer ${
                routingDrawerOpen
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <PanelRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        {/* Active Group Channel Bar (`#recipients`, `agent_waits`, `Shared/Transfers`) */}
        {activeChannel && (
          <div className="px-3.5 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-semibold text-[var(--text-primary)]">{activeChannel.name}</span>
              <span className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)]">
                Lead: {activeChannel.members.find((m) => m.agentId === activeChannel.leadAgentId)?.name || activeChannel.leadAgentId}
              </span>
              {activeRecipientPreview && (
                <span className="font-mono-tech text-[10.5px] text-[var(--text-secondary)]">
                  Đích nhận: {activeRecipientPreview.recipientIds.join(', ')} ({activeRecipientPreview.mode})
                  {activeRecipientPreview.idleIds.length > 0 ? ` · Idle: ${activeRecipientPreview.idleIds.join(', ')}` : ''}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {agentWaits.filter((w) => !w.wokenAtUtc).slice(0, 1).map((w) => (
                <button
                  key={w.waitId}
                  type="button"
                  onClick={() => void wakeOpenBotWaitApi(w.waitId).then(() => reloadChannelWorkspace())}
                  className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--accent-primary)] text-[11px] font-medium text-[var(--accent-primary)] cursor-pointer"
                >
                  Đánh thức {w.fromAgentId}
                </button>
              ))}
              {activeChannel.members.length >= 2 && (
                <button
                  type="button"
                  onClick={() =>
                    void registerOpenBotWaitApi({
                      fromAgentId: activeChannel.leadAgentId,
                      toAgentId: activeChannel.members.find((m) => m.agentId !== activeChannel.leadAgentId)?.agentId || activeChannel.leadAgentId,
                      channelId: activeChannel.id,
                      reason: 'Cross-agent wait',
                    }).then(() => reloadChannelWorkspace())
                  }
                  className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-secondary)] cursor-pointer"
                >
                  Ngủ chờ 0-tok ({agentWaits.filter((w) => !w.wokenAtUtc).length})
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void commitOpenBotTransferApi({
                    fromAgentId: activeChannel.leadAgentId,
                    toAgentId: activeChannel.members.find((m) => m.agentId !== activeChannel.leadAgentId)?.agentId || activeChannel.leadAgentId,
                    fileName: `handoff-${Date.now().toString(36)}.md`,
                    content: `# Shared Transfer from ${activeChannel.name}`,
                  }).then((r) => {
                    if (r.ok && r.transferId) {
                      setHindsightBanner(`Đã gửi tệp qua Shared/Transfers/${r.transferId}/`);
                    }
                  })
                }
                className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] cursor-pointer"
              >
                Gửi Shared/Transfers
              </button>
            </div>
          </div>
        )}

        {/* Subtle Non-Intrusive Feedback Banners */}
        {hindsightBanner && (
          <div className="px-4 py-1.5 bg-[var(--status-ok-bg)] border-b border-[var(--border-hairline)] text-[12px] text-[var(--status-ok)] flex items-center justify-between">
            <span>{hindsightBanner}</span>
            <button
              type="button"
              onClick={() => setHindsightBanner(null)}
              aria-label="Đóng thông báo"
              className="cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorText && (
          <div className="px-4 py-2 bg-[var(--status-danger-bg)] border-b border-[var(--status-danger)] text-[12px] text-[var(--status-danger)] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorText}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorText(null)}
              aria-label="Đóng cảnh báo"
              className="cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {modeSuggestion && (
          <div className="px-4 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span className="text-[var(--text-secondary)]">
              Đề xuất chuyển sang chế độ{' '}
              <strong className="text-[var(--text-primary)]">{modeSuggestion.suggested_label_vi}</strong>:{' '}
              {modeSuggestion.reason_vi}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleSend(lastPrompt, modeSuggestion.suggested_mode)}
                className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold cursor-pointer"
              >
                Chuyển &amp; chạy lại
              </button>
              <button
                type="button"
                onClick={() => setModeSuggestion(null)}
                className="h-7 px-2 rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Bỏ qua
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable Rich Chat Stream (relative wrapper keeps scroll-to-bottom cleanly anchored above composer) */}
        <div className="flex-1 min-h-0 relative flex flex-col">
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            data-testid="chat-stream-scroll"
            className="flex-1 overflow-y-auto px-3 sm:px-6 pt-4 pb-8"
          >
            <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.message_id} className="space-y-2">
                    {msg.rich?.timestampLabel && (
                      <div className="text-center text-[11.5px] text-[var(--text-muted)]">
                        {msg.rich.timestampLabel}
                      </div>
                    )}
                    <div className="flex justify-end">
                      <div
                        data-testid="chat-user-bubble"
                        className="max-w-[85%] sm:max-w-[78%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[var(--accent-bubble)] text-[var(--accent-bubble-ink)] text-[13.5px] font-medium leading-relaxed break-words"
                      >
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              }

              // Derive Telemetry & Memory Pill even for real streamed messages
              const derivedTelemetry = msg.rich?.telemetryPill ?? {
                stepsCount: Math.max(1, (msg.tool_cards?.length ?? 0) + 1),
                memorySavedCount: msg.continuity_hydrated ? 1 : 0,
                durationLabel: msg.latency_ms
                  ? `${(msg.latency_ms / 1000).toFixed(1)}s`
                  : '1.2s',
                memorySummary: msg.provider
                  ? `${msg.provider}${msg.model_id ? ` · ${msg.model_id}` : ''}`
                  : 'Phản hồi đã hoàn tất và sẵn sàng lưu vào Thủ vệ Bin.',
                stepsDetail:
                  msg.tool_cards && msg.tool_cards.length > 0
                    ? msg.tool_cards.map((tc) => ({
                        title: tc.title,
                        status: tc.status || 'done',
                        durationMs: tc.duration_ms ?? 180,
                      }))
                    : [
                        {
                          title: msg.model_id || 'Workspace Model Route',
                          status: msg.status || 'done',
                          durationMs: msg.latency_ms || 640,
                        },
                      ],
              };

              return (
                <div
                  key={msg.message_id}
                  data-testid="chat-assistant-turn"
                  className="space-y-3"
                >
                  {/* 0. Ultra-Light Borderless Scrollable Thinking Stream (collapsed single-line by default) */}
                  {msg.reasoning_trace && (
                    <ThinkingStream
                      trace={msg.reasoning_trace}
                      isStreaming={streamingMsgId === msg.message_id || msg.status === 'STREAMING'}
                      durationLabel={msg.rich?.telemetryPill?.durationLabel}
                      defaultOpen={false}
                    />
                  )}

                  {/* 1. Collapsible Plan Checklist Card */}
                  {msg.rich?.planChecklist && (
                    <PlanChecklistCard plan={msg.rich.planChecklist} />
                  )}

                  {/* 2. Collapsible Sub-Agent Card */}
                  {msg.rich?.subAgents && <SubAgentsCard subAgents={msg.rich.subAgents} />}

                  {/* 3. Interactive Poll / Decision Card */}
                  {msg.rich?.poll && <InteractivePollCard poll={msg.rich.poll} />}

                  {/* 4. Compact 1-line Telemetry & Permanent Memory Pill */}
                  {msg.status !== 'STREAMING' && (
                    <TelemetryMemoryPill
                      telemetry={derivedTelemetry}
                      onSaveMemory={() =>
                        handleRetainMemory(msg.content.slice(0, 320))
                      }
                    />
                  )}

                  {/* 5. Main Structured Response Card (Markdown Tables + Mermaid Viewer) */}
                  {msg.content && (
                    <div className="p-4 sm:p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                      <StewardMarkdown content={msg.content} />
                    </div>
                  )}

                  {/* Optional Parallel Branches (Council / GP-07) */}
                  {msg.parallel_branches && msg.parallel_branches.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {msg.parallel_branches.map((br, idx) => (
                        <div
                          key={`${br.branch_id ?? idx}`}
                          className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5"
                        >
                          <div className="text-[11.5px] font-mono-tech font-semibold text-[var(--accent-kicker)]">
                            {br.provider || br.model_id || `Nhánh #${idx + 1}`}
                          </div>
                          <StewardMarkdown content={br.output || ''} compact />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
              <div ref={bottomRef} />
            </div>
          </div>

          {/* Floating Rolling Chat Controls (jump to top / resume rolling to latest) */}
          {(showScrollBottom || showScrollTop) && (
            <div className="absolute bottom-3 right-4 flex items-center gap-1.5 z-20">
              {showScrollTop && (
                <button
                  type="button"
                  onClick={scrollToTop}
                  title="Cuộn lên đầu hội thoại"
                  aria-label="Cuộn lên đầu hội thoại"
                  className="w-8 h-8 rounded-full bg-[var(--bg-elevated)]/95 border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shadow-md inline-flex items-center justify-center cursor-pointer backdrop-blur-xs"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              )}
              {showScrollBottom && (
                <button
                  type="button"
                  data-testid="rolling-resume-btn"
                  onClick={() => scrollToBottom(true)}
                  aria-label="Cuộn xuống tin nhắn mới nhất"
                  className="h-8 px-3 rounded-full bg-[var(--bg-elevated)]/95 border border-[var(--border-strong)] text-[var(--text-primary)] shadow-lg inline-flex items-center gap-1.5 text-[11.5px] font-medium hover:bg-[var(--bg-hover)] cursor-pointer backdrop-blur-xs"
                >
                  {(hasUnseenRollingDelta || isRunning) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-ok)] animate-pulse" />
                  )}
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>{hasUnseenRollingDelta || isRunning ? 'Theo dòng mới' : 'Cuối dòng'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Single-Pill Gemini-style Composer */}
        <PillComposer
          agentName={activeChannel ? activeChannel.name : activeAgent.name}
          mentionCandidates={mentionCandidates}
          draft={draft}
          onDraftChange={setDraft}
          execMode={execMode}
          onExecModeChange={setExecMode}
          selectedModel={selectedModel}
          modelOptions={modelOptions}
          onSelectModel={setSelectedModel}
          pinLocked={Boolean(steward.sessionPin?.pin_locked)}
          onTogglePin={() => void steward.handleTogglePin()}
          isRunning={isRunning}
          killSwitchLocked={killSwitchLocked}
          autoRollEnabled={autoRollEnabled}
          onToggleAutoRoll={() => {
            setAutoRollEnabled((prev) => {
              const next = !prev;
              if (next) scrollToBottom(true);
              return next;
            });
          }}
          btwOpen={btwOpen}
          onOpenBtw={(q) => handleOpenBtw(q)}
          onSend={(ovr) => void handleSend(ovr)}
          onStop={() => void handleStop()}
          onOpenWorkflows={() => navigate('M22_WORKFLOWS')}
          onOpenLibrary={() => navigate('M23_LIBRARY')}
          onOpenRoutingDrawer={() => setRoutingDrawerOpen(true)}
          onNewSession={() => void handleNewChat()}
          routingSummary={`${navState.workspaceId} · ${steward.keySignal?.ready_keys ?? 0}/${steward.keySignal?.total_keys ?? 8} Key`}
          onOpenNoteSoul={onOpenNoteSoul}
          onOpenMoreTools={onOpenMoreTools}
          onSaveMemoryQuick={() =>
            void handleRetainMemory(
              draft.trim() || messages[messages.length - 1]?.content?.slice(0, 280) || 'Ghi nhớ phiên làm việc'
            )
          }
        />
      </div>

      {/* Ephemeral /btw Side-Question Sub-Chat Panel */}
      <BtwSideChatPanel
        open={btwOpen}
        agentName={activeAgent.name}
        mainTopicHint={messages.find((m) => m.role === 'user')?.content}
        messages={btwMessages}
        isStreaming={btwStreaming}
        onClose={() => setBtwOpen(false)}
        onClear={() => {
          handleStopBtw();
          setBtwMessages([]);
        }}
        onSend={(q) => void handleSendBtw(q)}
        onStop={handleStopBtw}
        onInsertToMain={(snippet) => {
          setDraft((prev) => (prev ? `${prev}\n\n${snippet}` : snippet));
          setBtwOpen(false);
        }}
      />

      {/* Collapsible Right Settings & Routing Drawer */}
      <ChatRoutingDrawer
        open={routingDrawerOpen}
        onClose={() => setRoutingDrawerOpen(false)}
        online={online}
        noAiAvailable={noAiAvailable}
        killSwitchLocked={killSwitchLocked}
        workspaces={workspaces}
        workspaceId={navState.workspaceId}
        branch={navState.branch}
        onWorkspaceChange={(wsId, br) =>
          onUpdateNav({ workspaceId: wsId, branch: br, activeSessionId: null })
        }
        onBranchChange={(br) => onUpdateNav({ branch: br })}
        agentMode={steward.agentMode}
        effectiveMode={steward.effectiveMode}
        onAgentModeChange={steward.setAgentMode}
        agentModes={steward.agentModes}
        industryPackId={industryPackId}
        onIndustryChange={setIndustryPackId}
        industryPacks={steward.industryPacks}
        pipelines={pipelines}
        selectedPipelineId={selectedPipelineId}
        onSelectPipeline={setSelectedPipelineId}
        keySignal={steward.keySignal}
        tierBreakdown={steward.tierBreakdown}
        modeQueues={steward.modeQueues}
        radarSchedule={steward.radarSchedule}
        sessionPin={steward.sessionPin}
        weapons={steward.weapons}
        pingResult={steward.pingResult}
        busyAction={steward.busyAction}
        onCheckKeys={() => void steward.handleCheckKeys()}
        onScanRadar={() => void steward.handleScanRadar(models, setModels)}
        onPingModel={() => void steward.handlePingModel()}
        onTogglePin={() => void steward.handleTogglePin()}
        onToggleWeapon={(k) => steward.setWeapons((w) => ({ ...w, [k]: !w[k] }))}
        onOpenNoteSoul={onOpenNoteSoul}
        onOpenMoreTools={onOpenMoreTools}
      />
    </div>
  );
};
