import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bot, Wrench } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { RSIcon } from '../icons/RSIcon';
import { S11ComposerFooter } from './S11ComposerFooter';
import {
  EIGHT_KEY_POOL,
  GEN3_CHAT_MODES,
  createS11WorkTicket,
  detectModeSuggestion,
  dispatchLiveChatCompletion,
  exportS11Csv,
  exportS11Html,
  parseMultiInputFile,
  type ChatTurnItem,
  type Gen3ChatMode,
  type ModeSuggestion,
  type ParsedAttachment,
} from './s1ChatHelpers';

const STORAGE_TURNS_KEY = 'ronsho_s11_turns_v1';

export const S11ChatCommandPanel: React.FC = () => {
  const { locale, bi } = useI18n();
  const [sessionId] = useState(() => `S11-${Date.now().toString(36)}`);
  const [sessionTitle, setSessionTitle] = useState<string>('');
  const [sessionTopicTag, setSessionTopicTag] = useState<string>('');
  const [bots, setBots] = useState<Array<{ id: string; name: string; role?: string }>>([
    { id: 'ronsho-steward', name: 'RON-SHO Steward', role: 'Orchestrator' },
  ]);
  const [activeBotId, setActiveBotId] = useState<string>('ronsho-steward');

  useEffect(() => {
    let alive = true;
    fetch('/api/openbot/bots')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d?.bots || !Array.isArray(d.bots) || d.bots.length === 0) return;
        const list = d.bots.map((b: Record<string, unknown>) => ({
          id: String(b.id || b.bot_id || 'ronsho-steward'),
          name: String(b.name || b.title || b.id || 'RON-SHO Bot'),
          role: b.role ? String(b.role) : undefined,
        }));
        setBots(list);
        setActiveBotId((prev) => (list.some((x: { id: string }) => x.id === prev) ? prev : list[0].id));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const activeBot = bots.find((b) => b.id === activeBotId) ?? bots[0];
  const [mode, setMode] = useState<Gen3ChatMode>('AUTO');
  const [systemPrompt, setSystemPrompt] = useState(
    'Trợ lý RON-SHO chuẩn SSOT: trả lời UTF-8 chính xác, giữ mạch đa lượt, gọi công cụ thật.'
  );
  const [showPromptBox, setShowPromptBox] = useState(false);
  const [pinnedIdx, setPinnedIdx] = useState(0);
  const [simulateFault, setSimulateFault] = useState(false);
  const [turns, setTurns] = useState<ChatTurnItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_TURNS_KEY) || '[]') as ChatTurnItem[]; }
    catch { return []; }
  });
  const [draft, setDraft] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [modeSuggestion, setModeSuggestion] = useState<ModeSuggestion | null>(null);
  const [attachments, setAttachments] = useState<ParsedAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [exportReceipt, setExportReceipt] = useState<string | null>(null);

  const pinnedSlot = EIGHT_KEY_POOL[pinnedIdx] || EIGHT_KEY_POOL[0];
  const fallbackSlot = EIGHT_KEY_POOL[(pinnedIdx + 1) % EIGHT_KEY_POOL.length];

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const parsed = await Promise.all(Array.from(files).map((f) => parseMultiInputFile(f)));
    setAttachments((prev) => [...prev, ...parsed]);
  };

  const handleAddUrl = (cleanUrl: string) => {
    setAttachments((prev) => [...prev, { id: `url-${Date.now()}`, name: cleanUrl, kind: 'DOC', sizeBytes: cleanUrl.length, summaryVi: `URL ngữ cảnh: ${cleanUrl}` }]);
  };

  const handleSend = async (overridePrompt?: string, consentMode?: Gen3ChatMode) => {
    const text = (overridePrompt ?? draft).trim();
    if (!text || sending) return;
    const effectiveMode = consentMode || mode;
    if (consentMode) {
      setMode(consentMode);
      setModeSuggestion(null);
    } else {
      const sug = detectModeSuggestion(mode, text);
      setModeSuggestion(sug && sug.confidence >= 0.66 ? sug : null);
      setLastPrompt(text);
    }

    const userTurn: ChatTurnItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      mode: effectiveMode,
      modelUsed: pinnedSlot.model,
      slotId: pinnedSlot.slotId,
      attachments: attachments.length ? [...attachments] : undefined,
      dbSynced: true,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...turns, userTurn];
    setTurns(nextHistory);
    if (!overridePrompt) setDraft('');
    setSending(true);

    if (!sessionTitle) {
      void fetch('/api/chat/auto-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, locale }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res: { ok?: boolean; title?: string; topic_tag?: string } | null) => {
          if (res?.ok && res.title) {
            setSessionTitle(res.title);
            if (res.topic_tag) setSessionTopicTag(res.topic_tag);
          }
        })
        .catch(() => { /* keep silent if title service unavailable */ });
    }

    try {
      const res = await dispatchLiveChatCompletion({
        sessionId,
        history: turns,
        userText: text,
        mode: effectiveMode,
        systemPrompt,
        slot: pinnedSlot,
        fallbackSlot,
        simulatePinFault: simulateFault,
        consentSwitchTo: consentMode,
        attachments,
      });
      const aiTurn: ChatTurnItem = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        mode: effectiveMode,
        modelUsed: res.usedSlot.model,
        slotId: res.usedSlot.slotId,
        failoverUsed: res.failoverUsed,
        toolCard: res.toolCard,
        dbSynced: res.dbSynced,
        timestamp: new Date().toISOString(),
      };
      const updated = [...nextHistory, aiTurn];
      setTurns(updated);
      localStorage.setItem(STORAGE_TURNS_KEY, JSON.stringify(updated.slice(-24)));
      setAttachments([]);
    } finally {
      setSending(false);
    }
  };

  const handleQuickExportCsv = async () => {
    setExportReceipt(await exportS11Csv(sessionId, mode, turns.length));
  };

  const handleQuickExportHtml = async () => {
    setExportReceipt(await exportS11Html(sessionId, turns));
  };

  const handleCreateWrk = async () => {
    setExportReceipt(await createS11WorkTicket(mode, turns.length));
  };

  return (
    <section
      data-testid="s11-chat-command-panel"
      className="h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden"
    >
      <header className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            data-testid="s11-mode-select"
            aria-label={bi('Chọn chế độ AI', 'Select AI Mode')}
            value={mode}
            onChange={(e) => setMode(e.target.value as Gen3ChatMode)}
            className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-mono-tech text-[11.5px] text-[var(--text-primary)]"
          >
            {GEN3_CHAT_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setShowPromptBox((v) => !v)}
            className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] cursor-pointer"
          >
            {bi('Câu lệnh hệ thống', 'System Prompt')}
          </button>
          <span
            data-testid="s11-model-pin-badge"
            className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono-tech text-[11px]"
          >
            <RSIcon name="orchestration/smart-route" size={14} state="idle" />
            <span>KV Pin: {pinnedSlot.slotId} · {pinnedSlot.model}</span>
          </span>
          {sessionTitle && (
            <span
              data-testid="s11-auto-title-badge"
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--accent-primary)]/40 bg-[var(--bg-canvas)] text-[11.5px] font-semibold text-[var(--text-primary)]"
            >
              <span className="truncate max-w-[220px]">{sessionTitle}</span>
              {sessionTopicTag && (
                <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-kicker)]">
                  {sessionTopicTag}
                </span>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="s11-simulate-key-fault"
            onClick={() => setSimulateFault((v) => !v)}
            className={`h-8 px-2.5 rounded-[var(--ui-radius-xs)] border font-mono-tech text-[11px] cursor-pointer ${
              simulateFault
                ? 'border-[var(--status-warn)] bg-[var(--bg-elevated)] text-[var(--status-warn)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
            }`}
          >
            {simulateFault ? bi(`Ngắt ${pinnedSlot.slotId} -> ${fallbackSlot.slotId}`, `Fault ${pinnedSlot.slotId} -> ${fallbackSlot.slotId}`) : bi('Thử trượt khóa', 'Test Failover')}
          </button>
          <button
            type="button"
            onClick={() => setPinnedIdx((i) => (i + 1) % EIGHT_KEY_POOL.length)}
            className="h-8 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] cursor-pointer"
          >
            {bi('Đổi Slot', 'Slot')} ({pinnedIdx + 1}/8)
          </button>
          <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
            B07: {turns.length}
          </span>
        </div>
      </header>

      <div
        data-testid="s11-active-bot-banner"
        className="px-3.5 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
          <span className="text-[var(--text-muted)]">{bi('Đang chat với:', 'Chatting with:')}</span>
          <strong className="text-[var(--text-primary)] truncate" data-testid="s11-active-bot-name">
            {activeBot.name}
          </strong>
          {activeBot.role && (
            <span className="hidden sm:inline font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
              {activeBot.role}
            </span>
          )}
        </div>
        <select
          data-testid="s11-bot-select"
          aria-label={bi('Chọn Bot hội thoại', 'Select Chat Bot')}
          value={activeBotId}
          onChange={(e) => setActiveBotId(e.target.value)}
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-primary)]"
        >
          {bots.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {showPromptBox && (
        <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
          <textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            rows={2}
            className="w-full p-2 rounded-[var(--ui-radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12px]"
          />
        </div>
      )}

      {modeSuggestion && (
        <div
          data-testid="s11-mode-consent-card"
          className="px-3.5 py-2 border-b border-[var(--border-strong)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2 text-[12px]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0" />
            <span>
              {bi('Đề xuất chuyển Mode:', 'Suggested Mode:')} <strong>{modeSuggestion.suggestedLabelVi}</strong> ({Math.round(modeSuggestion.confidence * 100)}%)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="s11-consent-switch-btn"
              onClick={() => void handleSend(lastPrompt, modeSuggestion.suggestedMode)}
              className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold cursor-pointer"
            >
              {bi(`Chuyển (${modeSuggestion.suggestedMode})`, `Switch (${modeSuggestion.suggestedMode})`)}
            </button>
            <button
              type="button"
              onClick={() => setModeSuggestion(null)}
              className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer"
            >
              {bi(`Giữ ${mode}`, `Keep ${mode}`)}
            </button>
          </div>
        </div>
      )}

      <div data-testid="s11-message-list" className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {turns.length === 0 ? (
          <div className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[12.5px] text-[var(--text-secondary)]">
            {bi('Sẵn sàng hội thoại 1-1 (:8001) · 8 khóa / 4 hãng LLM.', '1-1 Chat ready (:8001) · 8 keys across 4 LLM vendors.')}
          </div>
        ) : (
          turns.map((turn) => (
            <article
              key={turn.id}
              className={`p-3 rounded-[var(--ui-radius)] border ${
                turn.role === 'user'
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] ml-6'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] mr-6'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono-tech text-[var(--text-muted)] mb-1">
                <span>
                  {turn.role === 'user' ? bi('Anh Ron', 'Ron') : `${activeBot.name} (${turn.slotId} · ${turn.modelUsed})`} · {turn.mode}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {turn.failoverUsed && (
                    <span data-testid="s11-failover-badge" className="text-[var(--status-warn)] font-bold">
                      FAILOVER + CONTINUITY BUFFER
                    </span>
                  )}
                  <span>{turn.dbSynced ? 'B07 SAVED' : 'LOCAL BUFFER'}</span>
                </span>
              </div>
              <div className="text-[13px] whitespace-pre-wrap">{turn.content}</div>
              {turn.toolCard && (
                <div
                  data-testid="s11-mcp-tool-card"
                  className="mt-2 p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] flex flex-wrap items-center gap-2"
                >
                  <Wrench className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <strong>{turn.toolCard.toolName}</strong>
                  <span>HTTP {turn.toolCard.status} · {turn.toolCard.latencyMs}ms</span>
                  <span className="text-[var(--status-ok)]">{turn.toolCard.summary}</span>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      <S11ComposerFooter
        draft={draft}
        sending={sending}
        attachments={attachments}
        exportReceipt={exportReceipt}
        onDraftChange={setDraft}
        onFiles={handleFiles}
        onAddUrl={handleAddUrl}
        onSend={() => void handleSend()}
        onExportCsv={() => void handleQuickExportCsv()}
        onExportHtml={() => void handleQuickExportHtml()}
        onCreateWrk={() => void handleCreateWrk()}
      />
    </section>
  );
};
