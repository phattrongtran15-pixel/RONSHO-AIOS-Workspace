import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUp,
  Check,
  ChevronDown,
  CornerDownRight,
  FileText,
  FolderOpen,
  Grid,
  MessageSquarePlus,
  Mic,
  Pin,
  Plus,
  Search,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import type { RSCustomIconName } from '../icons/rsIconTypes';
import type { AiExecutionMode } from './aiWorkspaceTypes';
import { isBtwCommandDraft } from './chatFlowUtils';

export interface ComposerModelOption {
  id: string;
  label: string;
  shortLabel?: string;
}

interface PillComposerProps {
  agentName: string;
  mentionCandidates?: Array<{ id: string; name: string; role?: string }>;
  draft: string;
  onDraftChange: (v: string) => void;
  execMode: AiExecutionMode;
  onExecModeChange: (m: AiExecutionMode) => void;
  selectedModel: string;
  modelOptions: ComposerModelOption[];
  onSelectModel: (modelId: string) => void;
  pinLocked?: boolean;
  onTogglePin?: () => void;
  isRunning: boolean;
  killSwitchLocked: boolean;
  autoRollEnabled: boolean;
  onToggleAutoRoll: () => void;
  btwOpen: boolean;
  onOpenBtw: (initialQuestion?: string) => void;
  onSend: (overridePrompt?: string) => void;
  onStop: () => void;
  onOpenWorkflows: () => void;
  onOpenNoteSoul: () => void;
  onOpenMoreTools: () => void;
  onOpenLibrary?: () => void;
  onOpenRoutingDrawer?: () => void;
  onNewSession?: () => void;
  routingSummary?: string;
  onSaveMemoryQuick: () => void;
}

const MODE_OPTIONS: Array<{
  id: AiExecutionMode;
  label: string;
  short: string;
  hint: string;
  icon: RSCustomIconName;
}> = [
  {
    id: 'single',
    label: '1 AI trực tiếp',
    short: 'Auto',
    hint: 'Định tuyến thông minh cho hội thoại thường ngày',
    icon: 'orchestration/smart-route',
  },
  {
    id: 'council_3',
    label: 'Hội đồng 3 AI',
    short: 'Hội đồng 3',
    hint: '3 góc nhìn song song, tổng hợp nhất quán',
    icon: 'orchestration/council-3',
  },
  {
    id: 'council_5',
    label: 'Hội đồng 5 AI',
    short: 'Hội đồng 5',
    hint: 'Phân tích chiến lược đa chiều',
    icon: 'orchestration/council-5',
  },
  {
    id: 'arena_gp07',
    label: 'Kiểm định GP-07',
    short: 'GP-07',
    hint: 'Đối chiếu chéo độc lập trước khi kết luận',
    icon: 'governance/gp07-shield',
  },
  {
    id: 'pipeline',
    label: 'Pipeline chuyên sâu',
    short: 'Pipeline',
    hint: 'Thực thi theo chuỗi nhiều bước',
    icon: 'orchestration/pipeline',
  },
];

function compactModelName(label: string): string {
  if (/auto/i.test(label)) return 'Auto';
  const base = label.split('·')[0].trim();
  return base.length > 14 ? `${base.slice(0, 13)}…` : base;
}

export const PillComposer: React.FC<PillComposerProps> = ({
  agentName,
  mentionCandidates = [],
  draft,
  onDraftChange,
  execMode,
  onExecModeChange,
  selectedModel,
  modelOptions,
  onSelectModel,
  pinLocked = false,
  onTogglePin,
  isRunning,
  killSwitchLocked,
  autoRollEnabled,
  onToggleAutoRoll,
  btwOpen,
  onOpenBtw,
  onSend,
  onStop,
  onOpenWorkflows,
  onOpenNoteSoul,
  onOpenMoreTools,
  onOpenLibrary,
  onOpenRoutingDrawer,
  onNewSession,
  routingSummary,
  onSaveMemoryQuick,
}) => {
  const [plusOpen, setPlusOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [modelQuery, setModelQuery] = useState('');
  const [voiceActive, setVoiceActive] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredModelOptions = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return modelOptions;
    return modelOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.id.toLowerCase().includes(q)
    );
  }, [modelOptions, modelQuery]);

  useEffect(() => {
    if (!plusOpen && !modeMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) {
        setPlusOpen(false);
        setModeMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlusOpen(false);
        setModeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [plusOpen, modeMenuOpen]);

  // Auto-grow multi-line textarea smoothly
  useEffect(() => {
    const syncHeight = () => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    };
    syncHeight();
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, [draft]);

  const handleToggleVoice = () => {
    if (voiceActive) {
      setVoiceActive(false);
      return;
    }
    setVoiceActive(true);
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'vi-VN';
        rec.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript || '';
          if (transcript) {
            onDraftChange(draft ? `${draft} ${transcript}` : transcript);
          }
        };
        rec.onend = () => setVoiceActive(false);
        rec.onerror = () => setVoiceActive(false);
        rec.start();
        return;
      } catch {
        /* fallback visual toggle */
      }
    }
    window.setTimeout(() => setVoiceActive(false), 2600);
  };

  const insertSkillTemplate = (snippet: string) => {
    onDraftChange(draft ? `${draft}\n${snippet}` : snippet);
    setPlusOpen(false);
    textareaRef.current?.focus();
  };

  const hasText = draft.trim().length > 0;
  const isMultiLine = draft.includes('\n') || draft.length > 60;
  const showBtwHint = isBtwCommandDraft(draft);
  const isTaskIntent = execMode !== 'single';

  const mentionMatch = draft.match(/(^|\s)@([^\s@]*)$/);
  const filteredMentions = useMemo(() => {
    if (!mentionMatch || mentionCandidates.length === 0) return [];
    const q = (mentionMatch[2] || '').trim().toLowerCase();
    const base = [
      { id: 'everyone', name: 'everyone', role: 'Cả nhóm trả lời' },
      ...mentionCandidates,
    ];
    return q
      ? base.filter(
          (item) =>
            item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
        )
      : base;
  }, [mentionMatch, mentionCandidates]);

  const applyMentionPick = (pick: { id: string; name: string }) => {
    const token =
      pick.id === 'everyone' ? '@everyone ' : `@[${pick.name}](agent:${pick.id}) `;
    const replaced = draft.replace(/(^|\s)@([^\s@]*)$/, `$1${token}`);
    onDraftChange(replaced);
    textareaRef.current?.focus();
  };

  const activeModeObj = MODE_OPTIONS.find((m) => m.id === execMode) ?? MODE_OPTIONS[0];
  const activeModelObj = modelOptions.find((m) => m.id === selectedModel);
  const compactTriggerLabel =
    execMode !== 'single'
      ? activeModeObj.short
      : activeModelObj?.shortLabel || compactModelName(activeModelObj?.label || 'Auto');

  return (
    <div
      data-testid="chat-pill-composer"
      className="shrink-0 px-3 sm:px-6 pt-2.5 pb-3 sm:pb-4 bg-[var(--bg-canvas)]"
    >
      <div className="max-w-3xl mx-auto space-y-2.5" ref={shellRef}>
        {/* @mention Picker (`@[Name](agent:<id>)` + `@everyone`) */}
        {filteredMentions.length > 0 && (
          <div
            role="listbox"
            data-testid="composer-mention-picker"
            className="p-1.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl flex flex-wrap gap-1.5"
          >
            <span className="px-2 py-1 text-[10.5px] font-mono-tech text-[var(--text-muted)] self-center">
              Gọi xuyên ID (@):
            </span>
            {filteredMentions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyMentionPick(item)}
                className="px-2.5 py-1 rounded-[var(--radius-pill)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="font-semibold text-[var(--accent-primary)]">@{item.name}</span>
                {item.role && (
                  <span className="text-[10.5px] text-[var(--text-muted)]">{item.role}</span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Quiet contextual /btw slash-command bar — only appears when user actually types "/btw" */}
        {showBtwHint && (
          <button
            type="button"
            data-testid="composer-btw-hint"
            onClick={() => onSend()}
            className="w-full px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between gap-2 text-left text-[11.5px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <CornerDownRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.75} />
              <span className="font-mono-tech text-[var(--text-primary)] font-medium shrink-0">/btw</span>
              <span className="truncate font-light text-[var(--text-muted)]">
                Mở khung hỏi nhanh bên lề
              </span>
            </span>
            <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)] shrink-0">
              Enter ↵
            </span>
          </button>
        )}

        {/* SINGLE-PILL COMPOSER (Gemini-inspired Progressive Disclosure: max 4–5 clean elements on 1 row) */}
        <div
          data-testid="single-pill-bar"
          className={`relative flex items-end gap-1.5 px-2.5 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] focus-within:border-[var(--border-strong)] focus-within:bg-[var(--bg-elevated)]/70 transition-all duration-150 ${
            isMultiLine ? 'rounded-[20px]' : 'rounded-[var(--radius-pill)]'
          }`}
        >
          {/* 1. [ + ] Unified Actions Popover */}
          <button
            type="button"
            data-testid="composer-plus-trigger"
            onClick={() => {
              setModeMenuOpen(false);
              setPlusOpen((prev) => !prev);
            }}
            aria-label="Mở công cụ và lệnh nhanh"
            aria-expanded={plusOpen}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
          </button>

          {plusOpen && (
            <div
              role="menu"
              data-testid="composer-plus-menu"
              className="absolute left-0 bottom-13 w-64 max-w-[85vw] p-1.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl z-40 space-y-0.5"
            >
              <button
                type="button"
                data-testid="composer-btw-btn"
                onClick={() => {
                  setPlusOpen(false);
                  onOpenBtw();
                }}
                className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <CornerDownRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  <span>Hỏi nhanh bên lề</span>
                </span>
                <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                  {btwOpen ? 'Đang mở' : '/btw'}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSkillTemplate('Phân tích rủi ro kiến trúc và lập bảng đối chiếu GP-07 cho:')
                }
                className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
              >
                <RSIcon name="governance/gp07-shield" size={15} state="idle" />
                <span>Chèn kỹ năng GP-07</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlusOpen(false);
                  onSaveMemoryQuick();
                }}
                className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
              >
                <RSIcon name="knowledge/memory-vault" size={15} state="idle" tone="live" />
                <span>Lưu ký ức vào Thủ vệ Bin</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlusOpen(false);
                  onOpenWorkflows();
                }}
                className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
              >
                <RSIcon name="orchestration/pipeline" size={15} state="idle" />
                <span>Mở Xưởng Quy trình</span>
              </button>
              <div className="my-1 border-t border-[var(--border-hairline)]" />
              {onOpenRoutingDrawer && (
                <button
                  type="button"
                  data-testid="composer-open-routing-btn"
                  onClick={() => {
                    setPlusOpen(false);
                    onOpenRoutingDrawer();
                  }}
                  className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12px] text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span className="truncate font-medium">Cấu hình AI, Repo, 8-Key &amp; Queue</span>
                  </span>
                  {routingSummary && (
                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0 truncate max-w-[110px]">
                      {routingSummary}
                    </span>
                  )}
                </button>
              )}
              {onNewSession && (
                <button
                  type="button"
                  data-testid="composer-new-session-btn"
                  onClick={() => {
                    setPlusOpen(false);
                    onNewSession();
                  }}
                  className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Phiên trò chuyện mới</span>
                </button>
              )}
              {onOpenLibrary && (
                <button
                  type="button"
                  onClick={() => {
                    setPlusOpen(false);
                    onOpenLibrary();
                  }}
                  className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Thư viện hệ thống</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPlusOpen(false);
                  onOpenNoteSoul();
                }}
                className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Note &amp; Soul 5-Tầng</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlusOpen(false);
                  onOpenMoreTools();
                }}
                className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Kho công cụ mở rộng</span>
              </button>
            </div>
          )}

          {/* 2. Short, calm placeholder Input (2–4 words max) */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            data-testid="ai-comm-input"
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            disabled={killSwitchLocked}
            placeholder={
              killSwitchLocked ? 'Đang tạm khóa' : `Nhắn cho ${agentName}...`
            }
            aria-label={`Nhắn cho ${agentName}`}
            className="flex-1 min-w-0 max-h-[128px] py-2 px-1.5 bg-transparent text-[15px] sm:text-[14px] leading-[1.45] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:outline-none resize-none overflow-y-auto"
          />

          {/* 3. Unified [ Mode / Model ∨ ] Popover Trigger */}
          <div className="relative shrink-0">
            <button
              type="button"
              data-testid="composer-mode-model-trigger"
              onClick={() => {
                setPlusOpen(false);
                setModeMenuOpen((prev) => !prev);
              }}
              aria-expanded={modeMenuOpen}
              aria-label="Chọn chế độ và mô hình AI"
              className="h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <RSIcon
                name={activeModeObj.icon}
                size={15}
                state={modeMenuOpen || isTaskIntent ? 'active' : 'idle'}
                accentDot={isTaskIntent}
              />
              <span className="max-w-[96px] truncate">{compactTriggerLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.75} />
            </button>

            {modeMenuOpen && (
              <div
                role="menu"
                data-testid="composer-mode-model-menu"
                className="absolute right-0 bottom-12 w-72 max-w-[86vw] max-h-[min(74vh,460px)] flex flex-col p-2 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl z-40"
              >
                {/* Execution Mode Group */}
                <div className="shrink-0 space-y-0.5 pb-2">
                  <div className="px-2 py-1 text-[10.5px] font-medium text-[var(--text-muted)]">
                    Chế độ thực thi
                  </div>
                  {MODE_OPTIONS.map((m) => {
                    const active = execMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`composer-mode-${m.id}`}
                        onClick={() => {
                          onExecModeChange(m.id);
                          setModeMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <RSIcon
                            name={m.icon}
                            size={16}
                            state={active ? 'active' : 'idle'}
                          />
                          <span className="min-w-0">
                            <span className="block text-[12px] font-medium truncate">{m.label}</span>
                            <span className="block text-[10.5px] text-[var(--text-muted)] truncate">
                              {m.hint}
                            </span>
                          </span>
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5 text-[var(--text-primary)] shrink-0" strokeWidth={2} />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Model Selection Group (Compact Scrollable + Quick Search) */}
                <div className="min-h-0 flex-1 flex flex-col pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                  <div className="px-2 flex items-center justify-between gap-2 shrink-0">
                    <span className="text-[10.5px] font-medium text-[var(--text-muted)]">
                      Mô hình xử lý ({filteredModelOptions.length})
                    </span>
                  </div>
                  <div className="relative px-1 shrink-0">
                    <Search className="w-3 h-3 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={modelQuery}
                      onChange={(e) => setModelQuery(e.target.value)}
                      placeholder="Tìm model..."
                      aria-label="Tìm nhanh model"
                      className="w-full h-7 pl-7 pr-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
                    />
                  </div>
                  <div className="max-h-[200px] overflow-y-auto pr-0.5 space-y-0.5">
                    {filteredModelOptions.length === 0 ? (
                      <div className="px-2.5 py-2 text-[11.5px] text-[var(--text-muted)]">
                        Không thấy model phù hợp.
                      </div>
                    ) : (
                      filteredModelOptions.map((opt) => {
                        const active = selectedModel === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              onSelectModel(opt.id);
                              setModelQuery('');
                              setModeMenuOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left text-[12px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {active && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Session Preferences (Rolling Chat & Session Pin tucked neatly inside popover) */}
                <div className="shrink-0 mt-1.5 pt-2 border-t border-[var(--border-hairline)] space-y-0.5">
                  <button
                    type="button"
                    data-testid="composer-rolling-toggle"
                    onClick={onToggleAutoRoll}
                    aria-pressed={autoRollEnabled}
                    className="w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <ArrowDownToLine className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Tự cuộn theo dòng (Rolling)</span>
                    </span>
                    <span
                      className={`text-[10.5px] font-mono-tech ${
                        autoRollEnabled ? 'text-[var(--status-ok)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {autoRollEnabled ? 'Bật' : 'Tắt'}
                    </span>
                  </button>

                  {onTogglePin && (
                    <button
                      type="button"
                      onClick={onTogglePin}
                      aria-pressed={pinLocked}
                      className="w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Pin className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Ghim mô hình phiên</span>
                      </span>
                      <span
                        className={`text-[10.5px] font-mono-tech ${
                          pinLocked ? 'text-[var(--accent-kicker)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {pinLocked ? 'Đã ghim' : 'Tự động'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 4. Single Voice / Mic Trigger */}
          <button
            type="button"
            onClick={handleToggleVoice}
            title={voiceActive ? 'Đang nghe giọng nói...' : 'Nhập bằng giọng nói'}
            aria-label="Nhập bằng giọng nói"
            className={`w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              voiceActive
                ? 'bg-[var(--status-info-bg)] text-[var(--status-info)] animate-pulse'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Mic className="w-4 h-4" strokeWidth={1.75} />
          </button>

          {/* 5. Circular Send / Stop Button (only lights up when user types text or is streaming) */}
          {isRunning ? (
            <button
              type="button"
              data-testid="ai-comm-stop-btn"
              onClick={onStop}
              aria-label="Dừng phản hồi"
              className="w-9 h-9 rounded-full bg-[var(--status-danger)] text-[var(--accent-primary-ink)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="ai-comm-send-btn"
              onClick={() => onSend()}
              disabled={!hasText || killSwitchLocked}
              aria-label="Gửi tin nhắn"
              className={`h-9 rounded-full inline-flex items-center justify-center shrink-0 transition-all duration-150 ${
                hasText && !killSwitchLocked
                  ? 'w-9 bg-[var(--text-primary)] text-[var(--bg-canvas)] opacity-100 hover:opacity-90 cursor-pointer'
                  : 'w-0 overflow-hidden opacity-0 pointer-events-none'
              }`}
            >
              <ArrowUp className="w-4 h-4" strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
