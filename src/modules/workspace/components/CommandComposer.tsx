import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Square,
  ChevronDown,
  Lock,
  Cpu,
  Brain,
  Compass,
  FileCode2,
  Sparkles,
  Check,
  Paperclip,
  Mic,
  MicOff,
  X,
  Plus,
  Minimize2,
  Bot,
  SlidersHorizontal,
  MessageSquare,
  ListChecks,
  Hammer,
  ShieldAlert,
  Users,
  AudioLines,
  Volume2,
  VolumeX,
  Eye,
  Shield,
  ShieldCheck,
  Folder,
  AtSign,
  Slash,
  Globe,
  HardDrive,
} from "lucide-react";
import { MobileBottomSheet } from "./MobileBottomSheet";
import type { SessionUploadItem } from "./RightInspector";
import type { SessionTelemetry } from "../utils/workspaceTelemetry";
import { matchBotMentions } from "../utils/workspaceShellData";
import type {
  FocusMode,
  ModelDescriptor,
  PermissionMode,
  ProviderGroup,
  ProviderQuota,
  SovereignMode,
  ThinkingBudget,
} from "../contracts/harness";

interface CommandComposerProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  chatMode: "session" | "room";
  mode: SovereignMode;
  onModeChange: (mode: SovereignMode) => void;
  permissionMode?: PermissionMode;
  onPermissionModeChange?: (pm: PermissionMode) => void;
  modelId: string;
  onModelChange: (modelId: string) => void;
  thinkingBudget: ThinkingBudget;
  onThinkingBudgetChange: (budget: ThinkingBudget) => void;
  focusMode: FocusMode;
  onFocusModeChange: (focus: FocusMode) => void;
  executionMode?: "single" | "council" | "gp07_arena";
  onExecutionModeChange?: (m: "single" | "council" | "gp07_arena") => void;
  parallelCount?: number;
  onParallelCountChange?: (n: number) => void;
  industryPackId?: string;
  onIndustryPackIdChange?: (id: string) => void;
  models: ModelDescriptor[];
  quotaStatus: ProviderQuota[];
  workspaceFiles: string[];
  uploads: SessionUploadItem[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => void;
  onRemoveUpload: (id: string) => void;
  isRunning: boolean;
  activeBranch: string;
  sessionTelemetry: SessionTelemetry;
  compactedRecently: boolean;
  onCompactContext: () => void;
  onSubmit: () => void;
  onStop: () => void;
  sendKey?: "enter" | "ctrl+enter";
  onOpenMobileContextSheet?: () => void;
  onOpenLiveVoice?: () => void;
  contextBar?: React.ReactNode;
  showContextBar?: boolean;
}

const MODE_OPTIONS: Array<{
  id: SovereignMode;
  label: string;
  description: string;
  locked: boolean;
}> = [
  {
    id: "ask",
    label: "Ask",
    description: "Direct Q&A, code explanation, and architecture checks",
    locked: false,
  },
  {
    id: "plan",
    label: "Plan",
    description: "Structured step-by-step execution plans before edits",
    locked: false,
  },
  {
    id: "build",
    label: "Build",
    description: "Autonomous patch application & verification",
    locked: true,
  },
  {
    id: "audit",
    label: "Audit",
    description: "Security & invariant review across diffs",
    locked: true,
  },
  {
    id: "council",
    label: "Council",
    description: "Multi-provider consensus deliberation",
    locked: true,
  },
];

const PROVIDER_GROUPS: Array<Exclude<ProviderGroup, "Auto">> = [
  "Gemini Free Pool",
  "OpenRouter Free",
  "Groq / Cerebras",
  "Local Offline",
];

const THINKING_OPTIONS: Array<{ id: ThinkingBudget; label: string }> = [
  { id: "off", label: "Off" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Med" },
  { id: "high", label: "High" },
];

const FOCUS_OPTIONS: Array<{ id: FocusMode; label: string }> = [
  { id: "internal", label: "Internal" },
  { id: "web", label: "Web" },
  { id: "hybrid", label: "Hybrid" },
  { id: "deep_research", label: "Deep Research" },
];

const WORKSPACE_SKILLS = [
  { command: "/deep-research", detail: "Mass-info parallel web research across 6 engines + full-page read" },
  { command: "/plan-contract", detail: "Generate Wave 1A execution plan" },
  { command: "/audit-failover", detail: "Inspect provider quota fallback ladder" },
  { command: "/trace-sse", detail: "Verify SSE framing & keep-alive comments" },
  { command: "/summarize-work", detail: "Summarize active work_id state" },
];

export const CommandComposer: React.FC<CommandComposerProps> = ({
  prompt,
  onPromptChange,
  chatMode,
  mode,
  onModeChange,
  permissionMode,
  onPermissionModeChange,
  modelId,
  onModelChange,
  thinkingBudget,
  onThinkingBudgetChange,
  focusMode,
  onFocusModeChange,
  executionMode = "single",
  onExecutionModeChange,
  parallelCount = 3,
  onParallelCountChange,
  industryPackId = "auto",
  onIndustryPackIdChange,
  models,
  quotaStatus,
  workspaceFiles,
  uploads,
  fileInputRef,
  onUploadFiles,
  onRemoveUpload,
  isRunning,
  activeBranch,
  sessionTelemetry,
  compactedRecently,
  onCompactContext,
  onSubmit,
  onStop,
  sendKey = "enter",
  onOpenMobileContextSheet,
  onOpenLiveVoice,
  contextBar,
  showContextBar = true,
}) => {
  const [openMenu, setOpenMenu] = useState<
    "plus" | "mode" | "model" | "thinking" | "focus" | null
  >(null);
  const [mobileSheet, setMobileSheet] = useState<"plus" | "mode" | "model" | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const [voiceSpeakerOn, setVoiceSpeakerOn] = useState(true);
  const [voiceSpeed, setVoiceSpeed] = useState<number>(1.0);
  const [routingStatus, setRoutingStatus] = useState<{ mode: string; count: number } | null>(null);
  const [industryPacks, setIndustryPacks] = useState<Array<{ pack_id: string; name_vi: string; disc_code: string; enabled: boolean }>>([]);
  useEffect(() => { fetch("/api/v1/workspace/brain/industry-packs").then((r) => r.ok ? r.json() : null).then((d) => { if (Array.isArray(d?.packs)) setIndustryPacks(d.packs.filter((x: any) => x.enabled)); }).catch(() => {}); }, []);
  const [localPermissionPreset, setLocalPermissionPreset] = useState<PermissionMode>(
    () => (mode === "ask" ? "review" : mode === "plan" ? "default" : "turbo")
  );
  const permissionPreset: PermissionMode = permissionMode ?? localPermissionPreset;
  const setPermissionPreset = (next: PermissionMode) => {
    setLocalPermissionPreset(next);
    onPermissionModeChange?.(next);
  };
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceNote(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRecognitionCtor =
      win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setIsListening(true);
      setVoiceNote("Voice capture armed (SpeechRecognition unavailable in this browser)");
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = "vi-VN";
      recognition.interimResults = true;
      const basePrompt = prompt ? `${prompt.trimEnd()} ` : "";
      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const t = event.results[i]?.[0]?.transcript?.trim();
          if (t) parts.push(t);
        }
        const transcript = parts.join(" ").trim();
        if (transcript) {
          onPromptChange(`${basePrompt}${transcript}`);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNote(null);
      };
      recognition.onend = () => {
        setIsListening(false);
        setVoiceNote(null);
      };
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceNote("Đang nghe (vi-VN)...");
    } catch {
      setIsListening(false);
      setVoiceNote(null);
    }
  };

  // Auto-resize textarea cleanly between 44px and 180px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(180, Math.max(44, el.scrollHeight))}px`;
  }, [prompt]);

  // Fetch routing status once on mount (silently ignored on error)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/v1/workspace/routing/status");
        if (!res.ok) throw new Error("routing status failed");
        const data = await res.json();
        if (!cancelled) {
          setRoutingStatus({
            mode: String(data.mode ?? "unknown"),
            count: Number(data.count ?? 0),
          });
        }
      } catch {
        // silently ignored
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close menus on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openMenu]);

  // Detect active @ bot/file mention or / skill trigger at end of prompt
  const mentionMatch = prompt.match(/(?:^|\s)@([\w./-]*)$/);
  const skillMatch = !mentionMatch ? prompt.match(/(?:^|\s)\/([\w-]*)$/) : null;

  const filteredBots =
    chatMode === "room" && mentionMatch ? matchBotMentions(prompt) : [];

  const filteredFiles = mentionMatch
    ? workspaceFiles
        .filter((f) =>
          f.toLowerCase().includes((mentionMatch[1] ?? "").toLowerCase())
        )
        .slice(0, 5)
    : [];

  const filteredSkills = skillMatch
    ? WORKSPACE_SKILLS.filter((s) =>
        s.command.toLowerCase().includes(`/${(skillMatch[1] ?? "").toLowerCase()}`)
      )
    : [];

  const insertCompletion = (replacement: string, triggerChar: "@" | "/") => {
    const pattern = triggerChar === "@" ? /@[\w./-]*$/ : /\/[\w-]*$/;
    const next = prompt.replace(pattern, `${replacement} `);
    onPromptChange(next);
    textareaRef.current?.focus();
  };

  const activeModel = models.find((m) => m.model_id === modelId) ?? models[0];
  const autoModel = models.find((m) => m.is_auto || m.model_id === "auto");

  const getQuotaForProvider = (provider: Exclude<ProviderGroup, "Auto">) =>
    quotaStatus.find((q) => q.provider === provider);

  const avgRemoteQuota = Math.round(
    quotaStatus
      .filter((q) => q.provider !== "Local Offline")
      .reduce((acc, q) => acc + q.remaining_pct, 0) /
      Math.max(1, quotaStatus.filter((q) => q.provider !== "Local Offline").length)
  );

  const activeModeLabel =
    MODE_OPTIONS.find((m) => m.id === mode)?.label ?? "Ask";
  const activeThinkingLabel =
    THINKING_OPTIONS.find((t) => t.id === thinkingBudget)?.label ?? "Med";
  const activeFocusLabel =
    FOCUS_OPTIONS.find((f) => f.id === focusMode)?.label ?? "Internal";

  const canSend = prompt.trim().length > 0 && !isRunning;

  return (
    <div ref={composerRef} className="shrink-0 px-3 sm:px-5 pt-1 pb-1.5 sm:pb-2 bg-[#101010]">
      <div className="max-w-[960px] mx-auto relative">
        {/* @ Bot/File Mention or / Skill Inline Popover */}
        {(filteredBots.length > 0 ||
          filteredFiles.length > 0 ||
          filteredSkills.length > 0) && (
          <div
            role="listbox"
            aria-label={
              filteredBots.length > 0
                ? "Bot mentions"
                : filteredFiles.length > 0
                ? "File mentions"
                : "Workspace skills"
            }
            className="absolute left-0 right-0 bottom-full mb-2 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1.5 shadow-2xl z-30 space-y-1.5"
          >
            {filteredBots.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-mono text-[#FF790F]">
                  Bot Room Specialists (@bot)
                </div>
                {filteredBots.map((bot) => (
                  <button
                    key={bot.handle}
                    type="button"
                    onClick={() => insertCompletion(bot.handle, "@")}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-[#101211] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Bot className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                      <span className="font-mono font-semibold text-[#F3EEDF]">
                        {bot.handle}
                      </span>
                      <span className="text-[#A8ACA3] truncate">{bot.role}</span>
                    </span>
                    <span className="font-mono text-[10.5px] text-[#87C9AB] shrink-0">
                      {bot.model}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {filteredFiles.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-mono text-[#82877D]">
                  Workspace files (@)
                </div>
                {filteredFiles.map((file) => (
                  <button
                    key={file}
                    type="button"
                    onClick={() => insertCompletion(`@${file}`, "@")}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-mono text-[#F3EEDF] hover:bg-[#101211] flex items-center gap-2 transition-colors"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                    <span className="truncate">{file}</span>
                  </button>
                ))}
              </div>
            )}

            {filteredSkills.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-mono text-[#82877D]">
                  Workspace skills (/)
                </div>
                {filteredSkills.map((skill) => (
                  <button
                    key={skill.command}
                    type="button"
                    onClick={() => insertCompletion(skill.command, "/")}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-[#101211] flex items-center justify-between gap-3 transition-colors"
                  >
                    <span className="font-mono text-[#FF790F] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {skill.command}
                    </span>
                    <span className="text-[#82877D] truncate">{skill.detail}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Composer Container (Antigravity 2-Tier Outer Shell + Inner Input Card) */}
        <div className="rounded-[22px] border border-[#262626] bg-[#121212] p-1 shadow-xl">
          {contextBar && showContextBar && (
            <div className="hidden sm:block px-1.5 pt-1 pb-1.5">{contextBar}</div>
          )}

          {voiceModeOpen && (
            <div className="mb-1.5 px-3 py-2 rounded-[16px] border border-[#2C2C2C] bg-[#181818] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-6 w-6 rounded-full bg-[#ECECEC] text-[#101010] inline-flex items-center justify-center shrink-0">
                  <AudioLines className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-medium text-[#E8E8E8]">RON-SHO Voice</span>
                <span className="text-[10.5px] font-mono text-[#87C9AB]">
                  {isListening ? "Đang nghe..." : "Sẵn sàng"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  title={isListening ? "Tắt mic" : "Bật mic"}
                  className={`h-7 w-7 rounded-full inline-flex items-center justify-center transition-colors ${
                    isListening
                      ? "bg-[#24160B] text-[#FF790F] border border-[#FF790F]/40"
                      : "bg-[#242424] text-[#CCCCCC] hover:text-white"
                  }`}
                >
                  {isListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceSpeakerOn((v) => !v)}
                  title={voiceSpeakerOn ? "Tắt loa" : "Bật loa"}
                  className="h-7 w-7 rounded-full bg-[#242424] text-[#CCCCCC] hover:text-white inline-flex items-center justify-center transition-colors"
                >
                  {voiceSpeakerOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <label className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-mono text-[#9A9A9A] px-1">
                  <span>{voiceSpeed.toFixed(2)}x</span>
                  <input
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.25"
                    value={voiceSpeed}
                    onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                    aria-label="Voice speed"
                    className="w-16 accent-[#FF790F] cursor-pointer"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) toggleVoiceInput();
                    setVoiceModeOpen(false);
                  }}
                  className="h-7 px-2.5 rounded-full bg-[#DC2626] hover:bg-[#EF4444] text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <X className="w-3 h-3" />
                  End
                </button>
              </div>
            </div>
          )}

          <div
            onDragOver={(e) => {
              if (e.dataTransfer?.types?.includes("Files")) {
                e.preventDefault();
              }
            }}
            onDrop={(e) => {
              if (e.dataTransfer?.files?.length) {
                e.preventDefault();
                onUploadFiles(e.dataTransfer.files);
              }
            }}
            className="rounded-[18px] border border-[#2C2C2C] bg-[#181818] focus-within:border-[#444444] transition-colors"
          >
          {/* Hidden file input shared with Right Inspector Uploads */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.txt,.md,.ts,.tsx,.js,.json,.py,.go,.rs,.yaml,.yml,.pdf"
            aria-label="Upload files"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = "";
              }
            }}
          />

          {/* Attached uploads strip */}
          {uploads.length > 0 && (
            <div data-testid="composer-uploads-strip" className="px-3 pt-2.5 flex flex-wrap items-center gap-1.5">
              {uploads.map((item) => (
                <span
                  key={item.id}
                  data-testid="composer-upload-item"
                  className="inline-flex items-center gap-1.5 pl-1.5 pr-1 py-0.5 rounded-lg border border-[#30332E] bg-[#080A09] text-[11px] font-mono text-[#DFDCD0]"
                >
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="w-7 h-7 rounded object-cover shrink-0"
                    />
                  ) : (
                    <Paperclip className="w-3 h-3 text-[#87C9AB] ml-0.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="max-w-[140px] truncate">{item.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveUpload(item.id)}
                    aria-label={`Remove attachment ${item.name}`}
                    className="h-4 w-4 inline-flex items-center justify-center rounded hover:bg-[#1A1C1A] text-[#82877D] hover:text-[#F3EEDF]"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Voice dictation status */}
          {voiceNote && (
            <div className="px-3.5 pt-2 flex items-center justify-between gap-2 text-[11px] font-mono text-[#FF790F]">
              <span>{voiceNote}</span>
              <button
                type="button"
                onClick={toggleVoiceInput}
                className="text-[#A8ACA3] hover:text-[#F3EEDF]"
              >
                Stop mic
              </button>
            </div>
          )}

          {/* Auto-resizing Textarea */}
          <div className="px-3 sm:px-3.5 pt-2 pb-0.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onPaste={(e) => {
                const items = Array.from(e.clipboardData?.items ?? []);
                let pastedFiles = items
                  .filter((item) => item.kind === "file")
                  .map((item) => item.getAsFile())
                  .filter((file): file is File => file !== null);
                if (pastedFiles.length === 0 && e.clipboardData?.files?.length) {
                  pastedFiles = Array.from(e.clipboardData.files);
                }
                if (pastedFiles.length > 0) {
                  const dt = new DataTransfer();
                  const stamp = Date.now();
                  pastedFiles.forEach((f, idx) => {
                    const ext = (f.type.split("/")[1] || "png").replace(/[^a-z0-9]/gi, "") || "png";
                    const normalized =
                      !f.name || f.name === "image.png"
                        ? new File([f], `pasted-image-${stamp}-${idx}.${ext}`, {
                            type: f.type || "image/png",
                          })
                        : f;
                    dt.items.add(normalized);
                  });
                  onUploadFiles(dt.files);
                  if (!e.clipboardData?.getData("text/plain")) {
                    e.preventDefault();
                  }
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  if (filteredBots.length > 0) {
                    e.preventDefault();
                    insertCompletion(filteredBots[0].handle, "@");
                    return;
                  }
                  if (filteredFiles.length > 0) {
                    e.preventDefault();
                    insertCompletion(`@${filteredFiles[0]}`, "@");
                    return;
                  }
                  if (filteredSkills.length > 0) {
                    e.preventDefault();
                    insertCompletion(filteredSkills[0].command, "/");
                    return;
                  }
                  const shouldSubmit =
                    sendKey === "ctrl+enter" ? e.ctrlKey || e.metaKey : true;
                  if (shouldSubmit && canSend) {
                    e.preventDefault();
                    onSubmit();
                  }
                }
              }}
              placeholder={
                chatMode === "room"
                  ? "Message Bot Room… (@ to mention, / for actions)"
                  : "Ask anything, @ to mention, / for actions"
              }
              aria-label="Command prompt"
              className="w-full resize-none bg-transparent text-[14px] sm:text-[14.5px] leading-relaxed text-[#E8E8E8] placeholder:text-[#767676] focus:outline-none max-h-[180px]"
            />
          </div>

              {/* Stage B: Compact Execution Topology (1 AI / Council 3-5 / GP-07 Arena) + Lazy Industry Pack strip */}
          <div data-testid="composer-stageb-bar" className="px-3 pt-2 pb-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
            <div className="inline-flex items-center rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-0.5 gap-0.5">
              {(["single:1 AI","council3:Hội đồng 3","council5:Hội đồng 5","arena:Đấu trường GP-07"]).map((item) => { const [k, lbl] = item.split(":"); const active = (k === "single" && (executionMode ?? "single") === "single") || (k === "council3" && executionMode === "council" && (parallelCount ?? 3) <= 3) || (k === "council5" && executionMode === "council" && (parallelCount ?? 3) >= 5) || (k === "arena" && executionMode === "gp07_arena"); return (<button key={k} type="button" onClick={() => { if (k === "single") { onExecutionModeChange?.("single"); } else if (k === "council3") { onExecutionModeChange?.("council"); onParallelCountChange?.(3); } else if (k === "council5") { onExecutionModeChange?.("council"); onParallelCountChange?.(5); } else { onExecutionModeChange?.("gp07_arena"); onParallelCountChange?.(3); } }} className={`px-2 py-0.5 rounded-md transition-colors ${active ? "bg-[#FF790F] text-[#080A09] font-semibold" : "text-[var(--rs-text-secondary)] hover:text-[var(--rs-text)]"}`}>{lbl}</button>); })}
            </div>
            <select aria-label="Gói Ngành (Industry Pack)" value={industryPackId ?? "auto"} onChange={(e) => onIndustryPackIdChange?.(e.target.value)} className="h-6 px-2 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] text-[10.5px] text-[var(--rs-text-secondary)] max-w-[190px]">
              <option value="auto">Ngành: Tự động</option>
              <option value="none">Ngành: Tắt</option>
              {industryPacks.map((pk) => (<option key={pk.pack_id} value={pk.pack_id}>{pk.name_vi} (DISC {pk.disc_code})</option>))}
            </select>
          </div>
      {/* MOBILE Control Bar (Antigravity minimalist single row: + | Orchestrator Model ∨ | Mic | Send) */}
          <div className="sm:hidden px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileSheet("plus")}
                aria-label="Actions, attach, mode, focus & thinking"
                className="h-9 w-9 rounded-full hover:bg-[#242424] active:bg-[#2A2A2A] text-[#B8B8B8] inline-flex items-center justify-center shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMobileSheet("model")}
                aria-label={`Orchestrator model: ${activeModel?.label ?? modelId}`}
                className="h-9 px-2 rounded-xl hover:bg-[#222222] active:bg-[#262626] text-[13px] inline-flex items-center gap-1.5 min-w-0 transition-colors"
              >
                <span className="font-medium text-[#E8E8E8] shrink-0">
                  Orchestrator
                </span>
                <span className="text-[#8E8E8E] truncate">
                  {activeModel?.is_auto || modelId === "auto"
                    ? "Auto"
                    : activeModel?.label ?? modelId}
                </span>
                <ChevronDown
                  className="w-3.5 h-3.5 text-[#767676] shrink-0"
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-pressed={isListening}
                aria-label={isListening ? "Stop voice input" : "Voice dictation"}
                className={`h-9 w-9 rounded-full inline-flex items-center justify-center transition-colors ${
                  isListening
                    ? "bg-[#24160B] text-[#FF790F]"
                    : "text-[#9A9A9A] hover:text-[#E8E8E8] active:bg-[#242424]"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {isRunning ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop active run"
                  className="h-9 w-9 rounded-full bg-[#DC2626] active:bg-[#EF4444] text-white inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </button>
              ) : canSend ? (
                <button
                  type="button"
                  onClick={onSubmit}
                  aria-label="Send command"
                  className="h-9 w-9 rounded-full bg-[#ECECEC] active:bg-white text-[#101010] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : onOpenLiveVoice ? (
                <button
                  type="button"
                  onClick={onOpenLiveVoice}
                  data-testid="mobile-composer-live-voice-btn"
                  aria-label="Live Voice"
                  title="Live Voice (Studio)"
                  className="relative h-9 w-9 rounded-full bg-[#ECECEC] active:bg-white text-[#101010] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <AudioLines className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-label="Send command"
                  className="h-9 w-9 rounded-full bg-[#242424] text-[#666666] cursor-not-allowed inline-flex items-center justify-center shrink-0"
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* DESKTOP Control Bar (Antigravity calm single row: + popover, Orchestrator · Model | Mode, Mic, Send) */}
          <div className="hidden sm:flex px-3 pb-2.5 pt-1 items-center justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0">
              {/* 1. "+" Quick Actions & Context Popover (Attach, Focus incl. Deep Research, Thinking, /compact) */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "plus" ? null : "plus")
                  }
                  aria-haspopup="menu"
                  aria-expanded={openMenu === "plus"}
                  aria-label="Attachments, Focus Mode, Thinking & Context actions"
                  title="Attach files, Focus Mode (Deep Research), Thinking & /compact"
                  className={`h-7 w-7 rounded-lg inline-flex items-center justify-center transition-colors ${
                    openMenu === "plus"
                      ? "bg-[#242424] text-[#E8E8E8]"
                      : "text-[#9A9A9A] hover:text-[#E8E8E8] hover:bg-[#242424]"
                  }`}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>

                {openMenu === "plus" && (
                  <div
                    role="menu"
                    aria-label="Add Context & Composer options"
                    className="absolute left-0 bottom-full mb-2 w-72 rounded-xl border border-[#2A2A2A] bg-[#161616] p-2 shadow-2xl z-40 space-y-2"
                  >
                    <div className="px-2 pt-0.5 text-[10px] font-mono uppercase tracking-wider text-[#767676]">
                      Add Context
                    </div>
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          fileInputRef.current?.click();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#E8E8E8] hover:bg-[#242424] flex items-center justify-between transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Paperclip className="w-3.5 h-3.5 text-[#9A9A9A]" />
                          <span>Files</span>
                        </span>
                        <span className="text-[10px] font-mono text-[#767676]">Upload</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onPromptChange(`${prompt ? prompt.trimEnd() + " " : ""}@`);
                          textareaRef.current?.focus();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#E8E8E8] hover:bg-[#242424] flex items-center justify-between transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Folder className="w-3.5 h-3.5 text-[#9A9A9A]" />
                          <span>Folder / Workspace</span>
                        </span>
                        <span className="text-[10px] font-mono text-[#767676]">@path</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onPromptChange(`${prompt ? prompt.trimEnd() + " " : ""}@`);
                          textareaRef.current?.focus();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#E8E8E8] hover:bg-[#242424] flex items-center justify-between transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <AtSign className="w-3.5 h-3.5 text-[#9A9A9A]" />
                          <span>Mentions</span>
                        </span>
                        <span className="text-[10px] font-mono text-[#767676]">@</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onPromptChange(`${prompt ? prompt.trimEnd() + " " : ""}/`);
                          textareaRef.current?.focus();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#E8E8E8] hover:bg-[#242424] flex items-center justify-between transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Slash className="w-3.5 h-3.5 text-[#9A9A9A]" />
                          <span>Actions</span>
                        </span>
                        <span className="text-[10px] font-mono text-[#767676]">/</span>
                      </button>

                      <button
                        type="button"
                        disabled
                        title="Browser context chưa nối trực tiếp (MOCK)"
                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#8A8A8A] opacity-70 cursor-not-allowed flex items-center justify-between"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Globe className="w-3.5 h-3.5 text-[#767676]" />
                          <span>Browser</span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-mono font-bold tracking-wider">
                          MOCK
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled
                        title="Google Drive context chưa nối trực tiếp (MOCK)"
                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#8A8A8A] opacity-70 cursor-not-allowed flex items-center justify-between"
                      >
                        <span className="inline-flex items-center gap-2">
                          <HardDrive className="w-3.5 h-3.5 text-[#767676]" />
                          <span>Drive</span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-mono font-bold tracking-wider">
                          MOCK
                        </span>
                      </button>
                    </div>

                    <div className="border-t border-[#242424]" />

                    {/* Focus Mode (Internal / Web / Deep Research / Hybrid) */}
                    <div className="px-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-[#767676] px-1">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Compass className="w-3 h-3" />
                          Focus Mode
                        </span>
                        <span className="font-mono text-[#9A9A9A]">{activeFocusLabel}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {FOCUS_OPTIONS.map((opt) => {
                          const selected = focusMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                onFocusModeChange(opt.id);
                                setOpenMenu(null);
                              }}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium text-left flex items-center justify-between transition-colors ${
                                selected
                                  ? "bg-[#242424] text-[#E8E8E8] border border-[#3A3A3A]"
                                  : "text-[#9A9A9A] hover:bg-[#1E1E1E] hover:text-[#E8E8E8] border border-transparent"
                              }`}
                            >
                              <span className="truncate">{opt.label}</span>
                              {selected && <Check className="w-3 h-3 text-[#87C9AB] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Thinking Budget */}
                    <div className="px-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-[#767676] px-1">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Brain className="w-3 h-3" />
                          Thinking Budget
                        </span>
                        <span className="font-mono text-[#9A9A9A]">{activeThinkingLabel}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {THINKING_OPTIONS.map((opt) => {
                          const selected = thinkingBudget === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                onThinkingBudgetChange(opt.id);
                                setOpenMenu(null);
                              }}
                              className={`py-1 rounded-md text-[11px] font-medium text-center transition-colors ${
                                selected
                                  ? "bg-[#242424] text-[#E8E8E8] border border-[#3A3A3A]"
                                  : "text-[#9A9A9A] hover:bg-[#1E1E1E] hover:text-[#E8E8E8] border border-transparent"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-[#242424]" />

                    {/* Context Telemetry + /compact */}
                    <div className="px-1.5 py-1 flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-[#9A9A9A] tabular-nums">
                        Context {sessionTelemetry.contextPct}% · {sessionTelemetry.costDisplay}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onCompactContext();
                          setOpenMenu(null);
                        }}
                        className={`px-2 py-0.5 rounded-md border text-[10.5px] inline-flex items-center gap-1 transition-colors ${
                          compactedRecently
                            ? "bg-[#164E3F]/40 border-[#87C9AB]/50 text-[#87C9AB]"
                            : "bg-[#1E1E1E] border-[#2E2E2E] text-[#E8E8E8] hover:bg-[#2A2A2A]"
                        }`}
                      >
                        <Minimize2 className="w-2.5 h-2.5" />
                        <span>{compactedRecently ? "Compacted" : "/compact"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Antigravity-style "Orchestrator · <Model> ∨" Picker */}
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "model" ? null : "model")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "model"}
                  aria-label={`Model: ${activeModel?.label ?? modelId}`}
                  className="h-7 px-2 rounded-lg hover:bg-[#242424] text-xs inline-flex items-center gap-1.5 whitespace-nowrap max-w-[300px] transition-colors"
                >
                  <span className="text-[#9A9A9A] font-medium">Orchestrator</span>
                  <span className="text-[#E8E8E8] font-medium truncate">
                    {activeModel?.label ?? modelId}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-[#87C9AB] shrink-0">
                    {avgRemoteQuota}%
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#767676] shrink-0" aria-hidden="true" />
                </button>

                {openMenu === "model" && (
                  <div
                    role="listbox"
                    aria-label="Select model"
                    className="absolute left-0 bottom-full mb-2 w-80 max-h-[340px] overflow-y-auto rounded-xl border border-[#2A2A2A] bg-[#161616] p-2 shadow-2xl z-40 space-y-2"
                  >
                    {/* Auto (Quota Saver) pinned at top */}
                    {autoModel && (
                      <button
                        type="button"
                        role="option"
                        aria-selected={modelId === autoModel.model_id}
                        onClick={() => {
                          onModelChange(autoModel.model_id);
                          setOpenMenu(null);
                        }}
                        className={`w-full p-2.5 rounded-lg border text-left transition-colors ${
                          modelId === autoModel.model_id
                            ? "bg-[#164E3F]/30 border-[#87C9AB]/50"
                            : "bg-[#101010] border-[#262626] hover:border-[#3A3A3A]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#E8E8E8] inline-flex items-center gap-1.5 min-w-0 truncate">
                            <span className="truncate">{autoModel.label}</span>
                            {modelId === autoModel.model_id && (
                              <Check className="w-3 h-3 text-[#87C9AB] shrink-0" />
                            )}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#87C9AB] shrink-0">
                            Pool {avgRemoteQuota}%
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                          {autoModel.tagline}
                        </p>
                      </button>
                    )}

                    {/* 4 Provider Groups */}
                    {PROVIDER_GROUPS.map((group) => {
                      const groupModels = models.filter(
                        (m) => m.provider === group
                      );
                      const quota = getQuotaForProvider(group);
                      return (
                        <div key={group} className="space-y-1">
                          <div className="px-2 pt-1 flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-medium text-[#767676] truncate">
                              {group}
                            </span>
                            {quota && (
                              <span
                                className={`font-mono tabular-nums shrink-0 ${
                                  quota.remaining_pct <= 20
                                    ? "text-[#F5B942]"
                                    : "text-[#87C9AB]"
                                }`}
                              >
                                {quota.remaining_pct}% left
                              </span>
                            )}
                          </div>

                          {groupModels.map((item) => {
                            const selected = item.model_id === modelId;
                            return (
                              <button
                                key={item.model_id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  onModelChange(item.model_id);
                                  setOpenMenu(null);
                                }}
                                className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                                  selected
                                    ? "bg-[#242424] text-[#E8E8E8]"
                                    : "text-[#CCCCCC] hover:bg-[#1E1E1E]"
                                }`}
                              >
                                <span className="text-xs truncate inline-flex items-center gap-1.5 min-w-0">
                                  <span className="truncate">{item.label}</span>
                                  {selected && (
                                    <Check className="w-3 h-3 text-[#FF790F] shrink-0" />
                                  )}
                                </span>
                                <span className="text-[10.5px] font-mono text-[#767676] shrink-0">
                                  {item.context_window}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Subtle active Focus badge (only visible when Focus != internal, e.g. Deep Research) */}
              {focusMode !== "internal" && (
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === "plus" ? null : "plus")}
                  title="Change Focus Mode"
                  className="h-6 px-2 rounded-full bg-[#1E1E1E] border border-[#2E2E2E] text-[10.5px] font-medium text-[#87C9AB] hover:text-[#E8E8E8] inline-flex items-center gap-1 transition-colors shrink-0"
                >
                  <Compass className="w-3 h-3" />
                  <span>{activeFocusLabel}</span>
                </button>
              )}
            </div>

            {/* Right: Local Permissions (Request Review / Default / Auto / Turbo) + Mic + Voice Mode / Send / Stop */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Antigravity-style Local Permissions Picker */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "mode" ? null : "mode")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "mode"}
                  aria-label={`Local permissions: ${permissionPreset}`}
                  className="h-7 px-2 rounded-lg hover:bg-[#242424] text-xs font-medium text-[#9A9A9A] hover:text-[#E8E8E8] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  {permissionPreset === "review" ? (
                    <Eye className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" aria-hidden="true" />
                  ) : permissionPreset === "turbo" ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-[#FF790F] shrink-0" aria-hidden="true" />
                  ) : permissionPreset === "auto" ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" aria-hidden="true" />
                  ) : (
                    <Shield className="w-3.5 h-3.5 text-[#767676] shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {permissionPreset === "review"
                      ? "Request Review"
                      : permissionPreset === "default"
                        ? "Default"
                        : permissionPreset === "auto"
                          ? "Auto"
                          : "Turbo"}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#767676] shrink-0" aria-hidden="true" />
                </button>

                {openMenu === "mode" && (
                  <div
                    role="listbox"
                    aria-label="Local Permissions"
                    className="absolute right-0 bottom-full mb-2 w-72 max-h-[55vh] overflow-y-auto rounded-xl border border-[#2A2A2A] bg-[#161616] p-1.5 shadow-2xl z-40"
                  >
                    <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#767676]">
                      Local Permissions
                    </div>
                    {[
                      {
                        key: "review" as const,
                        label: "Request Review",
                        targetMode: "ask" as SovereignMode,
                        desc: "Luôn hỏi duyệt trước khi sửa tệp hoặc chạy lệnh.",
                        icon: <Eye className="w-3.5 h-3.5 text-[#87C9AB]" />,
                      },
                      {
                        key: "default" as const,
                        label: "Default",
                        targetMode: "plan" as SovereignMode,
                        desc: "Lập kế hoạch chi tiết, hỏi khi gặp tác vụ rủi ro.",
                        icon: <Shield className="w-3.5 h-3.5 text-[#9A9A9A]" />,
                      },
                      {
                        key: "auto" as const,
                        label: "Auto",
                        targetMode: "plan" as SovereignMode,
                        desc: "Tự động phân tích & đề xuất vá lỗi an toàn.",
                        icon: <ShieldCheck className="w-3.5 h-3.5 text-[#87C9AB]" />,
                      },
                      {
                        key: "turbo" as const,
                        label: "Turbo",
                        targetMode: "build" as SovereignMode,
                        desc: "Tốc độ tối đa cho luồng thực thi & biên dịch.",
                        icon: <ShieldAlert className="w-3.5 h-3.5 text-[#FF790F]" />,
                      },
                    ].map((opt) => {
                      const selected = permissionPreset === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setPermissionPreset(opt.key);
                            onModeChange(opt.targetMode);
                            setOpenMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left transition-colors ${
                            selected
                              ? "bg-[#242424] text-[#E8E8E8]"
                              : "hover:bg-[#1E1E1E] text-[#CCCCCC]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium inline-flex items-center gap-2">
                              {opt.icon}
                              <span>{opt.label}</span>
                            </span>
                            {selected && (
                              <Check className="w-3.5 h-3.5 text-[#FF790F]" />
                            )}
                          </div>
                          <p className="mt-0.5 pl-5 text-[11px] text-[#767676] leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Voice / Mic */}
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-pressed={isListening}
                aria-label={isListening ? "Stop voice input" : "Toggle voice input"}
                title={isListening ? "Stop voice input" : "Voice dictation"}
                className={`h-7 w-7 inline-flex items-center justify-center rounded-full transition-colors shrink-0 ${
                  isListening
                    ? "bg-[#24160B] text-[#FF790F]"
                    : "text-[#9A9A9A] hover:text-[#E8E8E8] hover:bg-[#242424]"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-3.5 h-3.5" />
                ) : (
                  <Mic className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Circular High-Contrast Stop / Send / Live Voice Button */}
              {isRunning ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop active run"
                  title="Stop active run"
                  className="h-8 w-8 rounded-full bg-[#DC2626] hover:bg-[#EF4444] text-white inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                </button>
              ) : canSend ? (
                <button
                  type="button"
                  onClick={onSubmit}
                  aria-label="Send command"
                  title="Send command"
                  className="h-8 w-8 rounded-full bg-[#ECECEC] hover:bg-white text-[#101010] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : onOpenLiveVoice ? (
                <button
                  type="button"
                  onClick={onOpenLiveVoice}
                  data-testid="composer-live-voice-btn"
                  aria-label="Live Voice"
                  title="Live Voice (Studio)"
                  className="relative h-8 w-8 rounded-full bg-[#ECECEC] hover:bg-white text-[#101010] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <AudioLines className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : null}
              {routingStatus && (
                <span className="ml-1 px-2 py-0.5 rounded-full border border-[#2E3235] bg-[#151719]/80 text-[10px] font-mono text-[#87C9AB] shrink-0 whitespace-nowrap">
                  Free Verified · {routingStatus.count}
                </span>
              )}
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* MOBILE NATIVE BOTTOM SHEET: + Actions (Attach, Mode, Focus, Thinking, Context) */}
      <MobileBottomSheet
        open={mobileSheet === "plus"}
        title="Actions & Controls"
        subtitle="Attach files, switch mode, focus, or thinking depth"
        onClose={() => setMobileSheet(null)}
      >
        <div className="space-y-4 pb-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileSheet(null);
                fileInputRef.current?.click();
              }}
              className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] active:bg-[#222222] text-left"
            >
              <Paperclip className="w-4 h-4 text-[#B8B8B8] shrink-0" />
              <span className="text-[13px] font-medium text-[#E8E8E8] truncate">
                Attach file
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileSheet("mode")}
              className="flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A] active:bg-[#222222] text-left"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="w-4 h-4 text-[#B8B8B8] shrink-0" />
                <span className="text-[13px] font-medium text-[#E8E8E8] truncate">
                  Mode: {MODE_OPTIONS.find((m) => m.id === mode)?.label || mode}
                </span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#7A7A7A] shrink-0" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8A8A8A] px-0.5">
              <Compass className="w-3.5 h-3.5" />
              <span>Focus &amp; Research</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FOCUS_OPTIONS.map((opt) => {
                const active = opt.id === focusMode;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onFocusModeChange(opt.id);
                      setMobileSheet(null);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-[12.5px] font-medium text-left flex items-center justify-between transition-colors ${
                      active
                        ? "bg-[#24160B] border-[#FF790F]/50 text-[#FFB370]"
                        : "bg-[#171717] border-[#262626] text-[#C8C8C8] active:bg-[#1E1E1E]"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8A8A8A] px-0.5">
              <Brain className="w-3.5 h-3.5" />
              <span>Thinking Depth</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {THINKING_OPTIONS.map((opt) => {
                const active = opt.id === thinkingBudget;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onThinkingBudgetChange(opt.id);
                      setMobileSheet(null);
                    }}
                    className={`py-2 rounded-xl border text-[12px] font-mono text-center transition-colors ${
                      active
                        ? "bg-[#24160B] border-[#FF790F]/50 text-[#FFB370]"
                        : "bg-[#171717] border-[#262626] text-[#B8B8B8] active:bg-[#1E1E1E]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {onOpenMobileContextSheet && (
            <button
              type="button"
              onClick={() => {
                setMobileSheet(null);
                onOpenMobileContextSheet();
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171717] border border-[#262626] active:bg-[#1E1E1E] flex items-center justify-between text-[12.5px] text-[#C8C8C8]"
            >
              <span>Workspace &amp; Branch ({activeBranch})</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#7A7A7A]" />
            </button>
          )}
        </div>
      </MobileBottomSheet>

      {/* MOBILE NATIVE BOTTOM SHEET: Select mode */}
      <MobileBottomSheet
        open={mobileSheet === "mode"}
        title="Select mode"
        subtitle="Choose how RON-SHO Harness executes this run"
        onClose={() => setMobileSheet(null)}
      >
        <div className="divide-y divide-[#222522]">
          {MODE_OPTIONS.map((opt) => {
            const selected = opt.id === mode;
            const Icon =
              opt.id === "ask"
                ? MessageSquare
                : opt.id === "plan"
                ? ListChecks
                : opt.id === "build"
                ? Hammer
                : opt.id === "audit"
                ? ShieldAlert
                : Users;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={opt.locked}
                onClick={() => {
                  if (!opt.locked) {
                    onModeChange(opt.id);
                    setMobileSheet(null);
                  }
                }}
                className={`w-full py-3.5 px-1 text-left flex items-start gap-3 transition-colors ${
                  opt.locked
                    ? "opacity-50 cursor-not-allowed"
                    : "active:bg-[#1A1C1A] rounded-xl"
                }`}
              >
                <div
                  className={`mt-0.5 w-8 h-8 rounded-xl border inline-flex items-center justify-center shrink-0 ${
                    selected
                      ? "bg-[#24160B] border-[#FF790F]/50 text-[#FF790F]"
                      : "bg-[#191C1A] border-[#2A2D28] text-[#A8ACA3]"
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#F3EEDF]">
                      {opt.label}
                    </span>
                    {opt.locked ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#82877D]">
                        <Lock className="w-3 h-3" />
                        Wave 2+
                      </span>
                    ) : selected ? (
                      <Check className="w-4 h-4 text-[#FF790F] shrink-0" />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#82877D] leading-snug">
                    {opt.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>

      {/* MOBILE NATIVE BOTTOM SHEET: Select model */}
      <MobileBottomSheet
        open={mobileSheet === "model"}
        title="Select model"
        subtitle="Free-tier provider pools with automatic quota failover"
        onClose={() => setMobileSheet(null)}
      >
        <div className="space-y-4">
          {autoModel && (
            <button
              type="button"
              onClick={() => {
                onModelChange(autoModel.model_id);
                setMobileSheet(null);
              }}
              className={`w-full p-3.5 rounded-2xl border text-left transition-colors ${
                modelId === autoModel.model_id
                  ? "bg-[#164E3F]/30 border-[#87C9AB]/50"
                  : "bg-[#181B19] border-[#2A2D28]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-semibold text-[#F3EEDF] inline-flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#87C9AB]" aria-hidden="true" />
                  <span>{autoModel.label}</span>
                </span>
                <span className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums text-[#87C9AB]">
                  Pool {avgRemoteQuota}%
                  {modelId === autoModel.model_id && (
                    <Check className="w-4 h-4 text-[#87C9AB]" />
                  )}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#A8ACA3] leading-snug">
                {autoModel.tagline}
              </p>
            </button>
          )}

          {PROVIDER_GROUPS.map((group) => {
            const groupModels = models.filter((m) => m.provider === group);
            const quota = getQuotaForProvider(group);
            return (
              <div key={group} className="space-y-1.5">
                <div className="px-1 flex items-center justify-between text-[11px] font-mono">
                  <span className="uppercase tracking-wider text-[#82877D]">
                    {group}
                  </span>
                  {quota && (
                    <span
                      className={`tabular-nums ${
                        quota.remaining_pct <= 20
                          ? "text-[#F5B942]"
                          : "text-[#87C9AB]"
                      }`}
                    >
                      {quota.remaining_pct}% left
                    </span>
                  )}
                </div>
                <div className="rounded-2xl border border-[#252824] bg-[#161917] divide-y divide-[#222522] overflow-hidden">
                  {groupModels.map((item) => {
                    const selected = item.model_id === modelId;
                    return (
                      <button
                        key={item.model_id}
                        type="button"
                        onClick={() => {
                          onModelChange(item.model_id);
                          setMobileSheet(null);
                        }}
                        className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                          selected ? "bg-[#1D211E]" : "active:bg-[#1A1C1A]"
                        }`}
                      >
                        <span className="text-[13px] font-medium text-[#F3EEDF] truncate">
                          {item.label}
                        </span>
                        <span className="inline-flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-mono text-[#82877D]">
                            {item.context_window}
                          </span>
                          {selected && (
                            <Check className="w-4 h-4 text-[#FF790F]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </MobileBottomSheet>
    </div>
  );
};
