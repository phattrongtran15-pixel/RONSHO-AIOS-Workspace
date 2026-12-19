import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Columns2,
  FileText,
  Layers,
  MessageSquare,
  Network,
  PanelRight,
  Send,
  X,
} from 'lucide-react';
import { REAL_SNAPSHOT_MODELS_43 } from '../../fixtures/realSnapshot';
import { sendCloudAwareChatMessage, useRuntimeMode } from '../../lib/runtimeAdapter';
import {
  useUnifiedSplit,
  type SplitWorkspaceTab,
} from '../../state/UnifiedSplitContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import {
  SIGNAL_SPECS,
  WAVE_4_5_MILESTONES,
  shortProviderName,
} from '../../utils/unifiedShellLogic';
import { VisualRoutingStudio43 } from './VisualRoutingStudio43';

const LazyNotionSandbox = lazy(() =>
  import('../../modules/workspace/components/NotionSandboxStudio').then((m) => ({
    default: m.NotionSandboxStudio,
  }))
);

const LazyThreeTopology = lazy(() =>
  import('./ThreeTopologyCanvas').then((m) => ({
    default: m.ThreeTopologyCanvas,
  }))
);

const TabLoading: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex h-56 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12.5px] text-[var(--text-muted)]">
    Đang tải {label}...
  </div>
);

const SPLIT_TABS: Array<{ id: SplitWorkspaceTab; label: string; icon: React.ReactNode }> = [
  { id: 'chat', label: 'AI Chat', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { id: 'blocknote', label: 'BlockNote', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'routing', label: 'Routing 43', icon: <Network className="w-3.5 h-3.5" /> },
  { id: 'topology', label: '3D', icon: <Box className="w-3.5 h-3.5" /> },
  { id: 'waves', label: 'Wave 4/5', icon: <Layers className="w-3.5 h-3.5" /> },
];

export const UnifiedSplitWorkspace: React.FC = () => {
  const runtime = useRuntimeMode();
  const { navigate } = useControlCenter();
  const {
    open,
    presentationMode,
    activeTab,
    contextTitle,
    pendingPrompt,
    selectedModelId,
    messages,
    setOpen,
    setPresentationMode,
    setActiveTab,
    setSelectedModelId,
    consumePendingPrompt,
    appendMessage,
    clearContextTitle,
  } = useUnifiedSplit();

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const selectedModel = useMemo(
    () =>
      REAL_SNAPSHOT_MODELS_43.find((m) => m.model_id === selectedModelId) ??
      REAL_SNAPSHOT_MODELS_43[0],
    [selectedModelId]
  );

  // Pre-fill draft when opened from a KPI / P0 Alert / Model card
  useEffect(() => {
    if (open && pendingPrompt) {
      setDraft(pendingPrompt);
      consumePendingPrompt();
    }
  }, [open, pendingPrompt, consumePendingPrompt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeTab]);

  if (!open) return null;

  const handleSend = async (e?: React.FormEvent, customText?: string) => {
    e?.preventDefault();
    const prompt = (customText ?? draft).trim();
    if (!prompt || sending) return;
    const now = new Date().toTimeString().slice(0, 5);
    appendMessage({
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt,
      timestamp: now,
    });
    if (!customText) setDraft('');
    setSending(true);
    try {
      const modelLabel = `${selectedModel.display_name} (${shortProviderName(selectedModel.provider)})`;
      const res = await sendCloudAwareChatMessage(prompt, runtime.mode, modelLabel);
      appendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        timestamp: new Date().toTimeString().slice(0, 5),
        model: modelLabel,
        source: res.source,
      });
    } finally {
      setSending(false);
    }
  };

  const panelBody = (
    <div
      data-testid="unified-split-workspace"
      className="flex h-full flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]"
    >
      {/* Top Bar */}
      <div className="h-12 shrink-0 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3.5">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
            Workspace AI · Linh hoạt
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
            {runtime.mode === 'LOCAL_LIVE'
              ? 'Local Live (:8791)'
              : 'Cloud Preview · 0 Paid API Key'}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              setPresentationMode(presentationMode === 'split' ? 'drawer' : 'split')
            }
            title={
              presentationMode === 'split'
                ? 'Mở rộng dạng ngăn kéo nổi'
                : 'Ghim chia đôi song song với Dashboard'
            }
            aria-label="Chuyển chế độ Chia đôi / Ngăn kéo"
            className="hidden lg:inline-flex h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] items-center gap-1 cursor-pointer"
          >
            {presentationMode === 'split' ? (
              <>
                <PanelRight className="w-3.5 h-3.5" />
                <span>Mở rộng</span>
              </>
            ) : (
              <>
                <Columns2 className="w-3.5 h-3.5" />
                <span>Chia đôi</span>
              </>
            )}
          </button>
          <button
            type="button"
            data-testid="split-close-btn"
            onClick={() => setOpen(false)}
            aria-label="Đóng khung Workspace AI"
            className="w-7 h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Contextual Banner when opened from KPI / Alert */}
      {contextTitle && (
        <div className="shrink-0 px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2 text-[11.5px]">
          <div className="min-w-0 truncate text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--accent-kicker)]">Ngữ cảnh: </span>
            <span className="text-[var(--text-primary)]">{contextTitle}</span>
          </div>
          <button
            type="button"
            onClick={clearContextTitle}
            aria-label="Xóa ngữ cảnh"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Synchronized Workspace AI Tabs */}
      <div
        role="tablist"
        aria-label="Phân khu Workspace AI"
        className="shrink-0 flex items-center gap-1 overflow-x-auto border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5"
      >
        {SPLIT_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`split-tab-${t.id}`}
              onClick={() => setActiveTab(t.id)}
              className={`h-7 px-2.5 rounded-md text-[11.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5">
        {activeTab === 'chat' && (
          <div className="flex h-full flex-col">
            {/* Compact Model Picker synced with 43 Models */}
            <div className="shrink-0 mb-2.5 flex items-center justify-between gap-2">
              <label className="text-[11px] font-mono-tech text-[var(--text-muted)] shrink-0">
                Model tuyến:
              </label>
              <select
                aria-label="Chọn model trong 43 models"
                value={selectedModelId}
                onChange={(e) => setSelectedModelId(e.target.value)}
                className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] font-mono-tech text-[var(--text-primary)] outline-none"
              >
                {REAL_SNAPSHOT_MODELS_43.slice(0, 16).map((m) => (
                  <option key={m.model_id} value={m.model_id}>
                    {m.display_name} · Hạng {m.tier} · {shortProviderName(m.provider)}
                  </option>
                ))}
              </select>
            </div>

            {/* Messages */}
            <div className="flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  data-testid="split-chat-message"
                  className={`rounded-xl border px-3 py-2.5 text-[13px] ${
                    m.role === 'user'
                      ? 'ml-8 border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[var(--text-primary)]'
                      : 'mr-4 border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px] font-mono-tech text-[var(--text-muted)]">
                    <span className="truncate">
                      {m.role === 'user' ? 'Anh Ron' : m.model || 'Workspace AI'}
                    </span>
                    <span className="shrink-0 tabular-nums">{m.timestamp}</span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed text-[12.5px]">{m.text}</p>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Contextual Chips */}
            <div className="shrink-0 pt-2.5 flex flex-wrap gap-1.5">
              {[
                'Tóm tắt điểm nghẽn P0',
                'Tiến độ Wave 4 & 5',
                'Kiểm tra 43 Routing Models',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleSend(undefined, q)}
                  className="px-2 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => void handleSend(e)}
              className="shrink-0 mt-2.5 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2.5"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                aria-label="Nhập câu hỏi gửi Workspace AI"
                placeholder="Nhập lệnh hoặc phân tích KPI đang xem..."
                className="flex-1 h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="submit"
                data-testid="split-chat-send"
                disabled={sending || !draft.trim()}
                className="h-9 px-3.5 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Đang gửi' : 'Gửi'}</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'blocknote' && (
          <Suspense fallback={<TabLoading label="BlockNote Studio" />}>
            <div className="h-full min-h-[500px] rounded-xl border border-[var(--border-hairline)] overflow-hidden">
              <LazyNotionSandbox
                embedded
                onClose={() => setActiveTab('chat')}
              />
            </div>
          </Suspense>
        )}

        {activeTab === 'routing' && (
          <VisualRoutingStudio43 compact initialHighlightModelId={selectedModelId} />
        )}

        {activeTab === 'topology' && (
          <Suspense fallback={<TabLoading label="3D Topology (Three.js)" />}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                  Bản đồ 3D Topology · 3 Miền
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigate('WS_TOPOLOGY_3D');
                    setOpen(false);
                  }}
                  className="text-[11.5px] text-[var(--accent-kicker)] hover:underline cursor-pointer"
                >
                  Mở toàn màn hình →
                </button>
              </div>
              <LazyThreeTopology heightClass="h-64" />
            </div>
          </Suspense>
        )}

        {activeTab === 'waves' && (
          <div className="space-y-3">
            <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
              Tiến độ Wave 4 &amp; Wave 5 (1-App Hợp nhất)
            </div>
            {WAVE_4_5_MILESTONES.map((w) => {
              const spec = SIGNAL_SPECS[w.status];
              return (
                <div
                  key={w.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[11px] font-semibold text-[var(--accent-kicker)]">
                      {w.wave}
                    </span>
                    <span className={`font-mono-tech text-[11px] font-semibold tabular-nums ${spec.textClass}`}>
                      {w.progressPct}% · {spec.shortVi}
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {w.title}
                  </div>
                  <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug">
                    {w.summary}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${w.progressPct}%`, backgroundColor: spec.hex }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(w.targetModule)}
                    className="text-[11.5px] font-medium text-[var(--accent-kicker)] hover:underline cursor-pointer"
                  >
                    Nhảy tới phân khu →
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  // Docked side-by-side Split-View on lg+ desktop; responsive overlay drawer on smaller screens or when expanded
  if (presentationMode === 'split') {
    return (
      <>
        {/* Desktop Docked Split Pane */}
        <aside
          aria-label="Khung Workspace AI Chia đôi"
          className="hidden lg:block w-[380px] xl:w-[420px] shrink-0 border-l border-[var(--border-strong)] sticky top-12 h-[calc(100vh-3rem)]"
        >
          {panelBody}
        </aside>

        {/* Tablet/Mobile Slide-Over Drawer */}
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg h-full border-l border-[var(--border-strong)] shadow-2xl">
            {panelBody}
          </div>
        </div>
      </>
    );
  }

  // Expanded Overlay Drawer Mode
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div
        className="flex-1"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <div className="w-full max-w-3xl h-full border-l border-[var(--border-strong)] shadow-2xl">
        {panelBody}
      </div>
    </div>
  );
};
