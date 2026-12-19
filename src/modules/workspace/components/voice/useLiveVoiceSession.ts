import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WorkspaceMessage } from "../../contracts/harness";
import { AudioRecorder } from "../../utils/liveAudio/audio-recorder";
import { AudioStreamer } from "../../utils/liveAudio/audio-streamer";
import { audioContext } from "../../utils/liveAudio/audio-utils";
import type { GeminiLiveBridgeHandle } from "../../utils/liveAudio/geminiLiveBridge";
import {
  DEFAULT_VOICE_STUDIO_SETTINGS,
  type VoiceCatalogTexture,
  type VoiceCatalogVoice,
  type VoiceStudioSettings,
} from "./VoiceStudioControls";
import type { VoiceJob } from "./AsyncVoiceJobsDock";
import { openGeminiLiveBridge } from "./liveVoiceTransport";
import {
  createBrowserSpeechRec,
  isSpeechRecognitionSupported,
  loadVoiceCatalogFromApi,
  primeBrowserSpeechSynthesis,
  stripMarkdownForSpeech,
  type SpeechRecInstance,
} from "./voiceSpeechUtils";

interface UseLiveVoiceSessionArgs {
  open: boolean;
  isRunning: boolean;
  latestAssistantMessage: WorkspaceMessage | null;
  onSendPrompt: (text: string) => void;
}

export function useLiveVoiceSession({
  open,
  isRunning,
  latestAssistantMessage,
  onSendPrompt,
}: UseLiveVoiceSessionArgs) {
  const [lang, setLang] = useState<"vi-VN" | "en-US">("vi-VN");
  const [speakerOn, setSpeakerOn] = useState(true);
  const [autoLoop, setAutoLoop] = useState(true);
  const [rate, setRate] = useState(1.05);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [lastHeardText, setLastHeardText] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [liveReplyText, setLiveReplyText] = useState("");
  const [studioSettings, setStudioSettings] = useState<VoiceStudioSettings>(DEFAULT_VOICE_STUDIO_SETTINGS);
  const [catalogVoices, setCatalogVoices] = useState<VoiceCatalogVoice[]>([]);
  const [catalogTextures, setCatalogTextures] = useState<VoiceCatalogTexture[]>([]);
  const [liveTransportMode, setLiveTransportMode] = useState<"gemini_live" | "hybrid_fallback">("hybrid_fallback");

  const recognitionRef = useRef<SpeechRecInstance | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const finalBufferRef = useRef("");
  const wasRunningRef = useRef(false);
  const lastSpokenMsgIdRef = useRef<string | null>(null);
  const mountedOpenRef = useRef(open);
  const audioRecorderRef = useRef<AudioRecorder | null>(null);
  const audioStreamerRef = useRef<AudioStreamer | null>(null);
  const liveBridgeRef = useRef<GeminiLiveBridgeHandle | null>(null);
  const liveConnectPromiseRef = useRef<Promise<"gemini_live" | "hybrid_fallback"> | null>(null);
  const liveTransportModeRef = useRef<"gemini_live" | "hybrid_fallback">("hybrid_fallback");
  const speakerOnRef = useRef(speakerOn);

  mountedOpenRef.current = open;
  liveTransportModeRef.current = liveTransportMode;
  speakerOnRef.current = speakerOn;
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => setAvailableVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const filteredVoices = useMemo(() => {
    const prefix = lang.split("-")[0].toLowerCase();
    const matched = availableVoices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    return matched.length > 0 ? matched : availableVoices.slice(0, 12);
  }, [availableVoices, lang]);

  const ensureAudioStreamer = useCallback(async (): Promise<AudioStreamer | null> => {
    if (audioStreamerRef.current) {
      try { await audioStreamerRef.current.resume(); } catch { /* ignore */ }
      return audioStreamerRef.current;
    }
    try {
      const ctx = await audioContext({ id: "ronsho-live-out", sampleRate: 24000 });
      const streamer = new AudioStreamer(ctx);
      streamer.onComplete = () => setIsSpeaking(false);
      audioStreamerRef.current = streamer;
      await streamer.resume();
      return streamer;
    } catch {
      return null;
    }
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    try { audioRecorderRef.current?.stop(); } catch { /* ignore */ }
    audioRecorderRef.current = null;
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    recognitionRef.current = null;
    setIsListening(false);
  }, [clearSilenceTimer]);

  const stopSpeaking = useCallback(() => {
    try { audioStreamerRef.current?.stop(); } catch { /* ignore */ }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    setIsSpeaking(false);
  }, []);

  const closeLiveBridge = useCallback(() => {
    try { liveBridgeRef.current?.close(); } catch { /* ignore */ }
    liveBridgeRef.current = null;
  }, []);

  const submitVoiceTranscript = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      finalBufferRef.current = "";
      setInterimText("");
      setLastHeardText(cleaned);
      setStatusNotice(null);
      stopListening();
      if (liveBridgeRef.current && liveTransportModeRef.current === "gemini_live") {
        setLiveReplyText("");
        liveBridgeRef.current.sendText(cleaned);
        return;
      }
      primeBrowserSpeechSynthesis(speakerOnRef.current);
      onSendPrompt(cleaned);
    },
    [onSendPrompt, stopListening]
  );

  const initLiveVoiceSessionRef = useRef<
    (overrideSettings?: VoiceStudioSettings, forceReconnect?: boolean) => Promise<"gemini_live" | "hybrid_fallback">
  >(async () => "hybrid_fallback");

  const startListening = useCallback(async () => {
    if (!mountedOpenRef.current) return;
    if (studioSettings.bargeIn) stopSpeaking();
    const modeNow = await initLiveVoiceSessionRef.current();
    if (modeNow === "gemini_live" && liveBridgeRef.current) {
      try {
        await ensureAudioStreamer();
        stopListening();
        setLastHeardText("");
        setLiveReplyText("");
        setStatusNotice(null);
        const rec = new AudioRecorder(16000);
        rec.on("data", (b64: string) => liveBridgeRef.current?.sendAudioBase64(b64));
        audioRecorderRef.current = rec;
        await rec.start();
        setIsListening(true);
        return;
      } catch {
        setStatusNotice("Không mở được micro PCM 16kHz, chuyển sang chế độ dự phòng.");
      }
    }
    stopListening();
    finalBufferRef.current = "";
    setInterimText("");
    setStatusNotice(null);
    const rec = createBrowserSpeechRec({
      lang, finalBufferRef, setInterimText, setStatusNotice, setIsListening, clearSilenceTimer,
      scheduleAutoSubmit: (combined) => {
        silenceTimerRef.current = window.setTimeout(() => {
          const toSend = (finalBufferRef.current || combined).trim();
          if (toSend) submitVoiceTranscript(toSend);
        }, 1350);
      },
      onSubmit: submitVoiceTranscript,
      clearRecognitionRef: () => { recognitionRef.current = null; },
    });
    if (!rec) {
      setStatusNotice("Trình duyệt này chưa hỗ trợ Web Speech API. Anh có thể gõ nhanh bên dưới để AI trả lời bằng giọng nói.");
      return;
    }
    try {
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setStatusNotice("Không thể khởi động Micro. Anh kiểm tra quyền micro của trình duyệt.");
      setIsListening(false);
    }
  }, [clearSilenceTimer, ensureAudioStreamer, lang, stopListening, stopSpeaking, studioSettings.bargeIn, submitVoiceTranscript]);

  const speakText = useCallback(
    (text: string) => {
      if (!speakerOn || typeof window === "undefined" || !("speechSynthesis" in window)) {
        if (autoLoop && mountedOpenRef.current && speechSupported) window.setTimeout(() => void startListening(), 300);
        return;
      }
      const clean = stripMarkdownForSpeech(text);
      if (!clean) return;
      stopSpeaking();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = lang;
      utter.rate = rate;
      const chosen = selectedVoiceURI ? availableVoices.find((v) => v.voiceURI === selectedVoiceURI) : filteredVoices[0];
      if (chosen) utter.voice = chosen;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => {
        setIsSpeaking(false);
        if (autoLoop && mountedOpenRef.current && speechSupported) window.setTimeout(() => void startListening(), 350);
      };
      utter.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utter);
    },
    [autoLoop, availableVoices, filteredVoices, lang, rate, selectedVoiceURI, speakerOn, speechSupported, startListening, stopSpeaking]
  );

  const initLiveVoiceSession = useCallback(
    async (overrideSettings?: VoiceStudioSettings, forceReconnect = false): Promise<"gemini_live" | "hybrid_fallback"> => {
      if (forceReconnect) closeLiveBridge();
      else {
        if (liveBridgeRef.current) return "gemini_live";
        if (liveConnectPromiseRef.current) return liveConnectPromiseRef.current;
      }
      const active = overrideSettings ?? studioSettings;
      let promise: Promise<"gemini_live" | "hybrid_fallback"> | null = null;
      promise = (async (): Promise<"gemini_live" | "hybrid_fallback"> => {
        try {
          const handle = await openGeminiLiveBridge({
            active, lang, catalogTextures,
            isMountedOpen: () => mountedOpenRef.current,
            isSpeakerOn: () => speakerOnRef.current,
            ensureAudioStreamer,
            getLiveBridge: () => liveBridgeRef.current,
            setIsSpeaking, setLastHeardText, setLiveReplyText, setStatusNotice,
            onTransportOpen: () => { liveTransportModeRef.current = "gemini_live"; setLiveTransportMode("gemini_live"); setStatusNotice(null); },
            onTransportDrop: (msg) => {
              liveBridgeRef.current = null;
              liveTransportModeRef.current = "hybrid_fallback";
              if (mountedOpenRef.current) { setLiveTransportMode("hybrid_fallback"); if (msg) setStatusNotice(msg); }
            },
          });
          if (!mountedOpenRef.current) { handle.close(); return "hybrid_fallback"; }
          liveBridgeRef.current = handle;
          liveTransportModeRef.current = "gemini_live";
          setLiveTransportMode("gemini_live");
          setStatusNotice(null);
          return "gemini_live";
        } catch (err) {
          liveTransportModeRef.current = "hybrid_fallback";
          setLiveTransportMode("hybrid_fallback");
          setStatusNotice(`Chưa nối được Gemini Live (${err instanceof Error ? err.message : String(err || "unknown")}) — đang dùng Hybrid Voice.`);
          return "hybrid_fallback";
        } finally {
          if (liveConnectPromiseRef.current === promise) liveConnectPromiseRef.current = null;
        }
      })();
      liveConnectPromiseRef.current = promise;
      return promise;
    },
    [catalogTextures, closeLiveBridge, ensureAudioStreamer, lang, studioSettings]
  );

  initLiveVoiceSessionRef.current = initLiveVoiceSession;

  const handleStudioChange = useCallback((patch: Partial<VoiceStudioSettings>) => {
    const nextSettings: VoiceStudioSettings = { ...studioSettings, ...patch };
    setStudioSettings(nextSettings);
    if (patch.speechRate !== undefined) setRate(patch.speechRate);
    if (patch.voiceName !== undefined || patch.textureId !== undefined || patch.modelId !== undefined) {
      setStatusNotice(`Đang chuyển sang giọng ${nextSettings.voiceName} (${nextSettings.modelId})...`);
      void initLiveVoiceSessionRef.current(nextSettings, true);
    }
  }, [studioSettings]);

  const handleAsyncJobDone = useCallback((job: VoiceJob) => {
    const msg = `Việc ${job.kind === "render" ? "render" : "nghiên cứu"} "${job.title}" đã hoàn tất, em đã ghim sẵn trên màn hình cho anh Ron rồi ạ.`;
    if (liveBridgeRef.current && liveTransportModeRef.current === "gemini_live") {
      liveBridgeRef.current.sendText(`[Hệ thống báo việc nền xong] ${msg} Hãy thông báo ngắn gọn bằng giọng nói cho anh Ron.`);
    } else {
      speakText(msg);
    }
  }, [speakText]);

  useEffect(() => {
    if (open) {
      lastSpokenMsgIdRef.current = latestAssistantMessage?.message_id ?? null;
      wasRunningRef.current = isRunning;
      void initLiveVoiceSessionRef.current();
      void loadVoiceCatalogFromApi().then((cat) => {
        if (cat) { setCatalogVoices(cat.voices); setCatalogTextures(cat.textures); }
      });
    } else {
      stopListening(); stopSpeaking(); closeLiveBridge();
      setInterimText(""); setLiveReplyText(""); setStatusNotice(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    setStudioSettings((prev) => (prev.speechRate !== rate ? { ...prev, speechRate: rate } : prev));
  }, [rate]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOnline = () => {
      if (mountedOpenRef.current) { setStatusNotice("Mạng đã khôi phục — đang kết nối lại..."); void initLiveVoiceSessionRef.current(); }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (wasRunningRef.current && !isRunning && latestAssistantMessage?.content?.trim()) {
      if (latestAssistantMessage.message_id !== lastSpokenMsgIdRef.current) {
        lastSpokenMsgIdRef.current = latestAssistantMessage.message_id;
        speakText(latestAssistantMessage.content);
      }
    }
    wasRunningRef.current = isRunning;
  }, [open, isRunning, latestAssistantMessage, speakText]);

  return {
    lang, setLang, speakerOn, setSpeakerOn, autoLoop, setAutoLoop, rate, setRate,
    selectedVoiceURI, setSelectedVoiceURI, filteredVoices, speechSupported,
    isListening, isSpeaking, interimText, lastHeardText, statusNotice, liveReplyText,
    studioSettings, catalogVoices, catalogTextures, liveTransportMode,
    finalBufferRef, startListening, stopListening, stopSpeaking, speakText,
    closeLiveBridge, submitVoiceTranscript, initLiveVoiceSession, handleStudioChange, handleAsyncJobDone,
  };
}
