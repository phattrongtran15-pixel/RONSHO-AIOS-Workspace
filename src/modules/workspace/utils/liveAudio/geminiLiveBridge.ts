export interface LiveToolCallPayload {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface ConnectGeminiLiveParams {
  ephemeralToken: string;
  modelId: string;
  voiceName: string;
  systemInstruction: string;
  onAudioChunk: (pcmBytes: Uint8Array) => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onInterrupted?: () => void;
  onTurnComplete?: () => void;
  onToolCall?: (calls: LiveToolCallPayload[]) => void;
  onOpen?: () => void;
  onClose?: (reason?: string) => void;
  onError?: (err: string) => void;
}

export interface GeminiLiveBridgeHandle {
  sendAudioBase64: (base64Pcm16k: string) => void;
  sendText: (text: string) => void;
  sendToolResponse: (id: string, name: string, response: Record<string, unknown>) => void;
  close: () => void;
}

function decodeBase64Pcm(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function connectGeminiLiveSession(
  params: ConnectGeminiLiveParams
): Promise<GeminiLiveBridgeHandle> {
  const { GoogleGenAI, Modality, Behavior, Type } = await import("@google/genai");
  const ai = new GoogleGenAI({
    apiKey: params.ephemeralToken,
    httpOptions: { apiVersion: "v1alpha" },
  });

  const session = await ai.live.connect({
    model: params.modelId || "gemini-3.8-live",
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: params.voiceName || "Puck" },
        },
      },
      systemInstruction: {
        parts: [{ text: params.systemInstruction }],
      },
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      tools: [
        {
          functionDeclarations: [
            {
              name: "dispatch_async_research",
              description: "Chạy tác vụ nghiên cứu web/tài liệu ở chế độ nền không chờ đợi (NON_BLOCKING).",
              behavior: Behavior.NON_BLOCKING,
              parameters: {
                type: Type.OBJECT,
                properties: {
                  query: { type: Type.STRING, description: "Chủ đề hoặc câu hỏi cần nghiên cứu" },
                  title: { type: Type.STRING, description: "Tiêu đề ngắn gọn" },
                },
                required: ["query"],
              },
            },
            {
              name: "dispatch_async_render",
              description: "Render tài liệu/báo cáo Markdown hoặc HTML ở chế độ nền không chờ đợi (NON_BLOCKING).",
              behavior: Behavior.NON_BLOCKING,
              parameters: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING, description: "Nội dung hoặc yêu cầu render sản phẩm" },
                  title: { type: Type.STRING, description: "Tên sản phẩm" },
                  format: { type: Type.STRING, description: "markdown hoặc html" },
                },
                required: ["text"],
              },
            },
          ],
        },
      ],
    },
    callbacks: {
      onopen: () => {
        params.onOpen?.();
      },
      onmessage: (msg) => {
        const sc = msg.serverContent;
        if (sc?.interrupted) {
          params.onInterrupted?.();
        }
        if (sc?.inputTranscription?.text) {
          params.onInputTranscript?.(sc.inputTranscription.text);
        }
        if (sc?.outputTranscription?.text) {
          params.onOutputTranscript?.(sc.outputTranscription.text);
        }
        const parts = sc?.modelTurn?.parts;
        if (Array.isArray(parts)) {
          for (const part of parts) {
            const inline = part.inlineData;
            if (inline?.data && (!inline.mimeType || inline.mimeType.includes("audio"))) {
              params.onAudioChunk(decodeBase64Pcm(inline.data));
            }
          }
        }
        if (sc?.turnComplete) {
          params.onTurnComplete?.();
        }
        const calls = msg.toolCall?.functionCalls;
        if (Array.isArray(calls) && calls.length > 0) {
          params.onToolCall?.(
            calls.map((c) => ({
              id: String(c.id ?? ""),
              name: String(c.name ?? ""),
              args: (c.args as Record<string, unknown>) ?? {},
            }))
          );
        }
      },
      onerror: (ev) => {
        params.onError?.(ev?.message || "Gemini Live WebSocket error");
      },
      onclose: (ev) => {
        params.onClose?.(ev?.reason || "");
      },
    },
  });

  return {
    sendAudioBase64: (base64Pcm16k: string) => {
      try {
        session.sendRealtimeInput({
          audio: { data: base64Pcm16k, mimeType: "audio/pcm;rate=16000" },
        });
      } catch {
        // ignore send after close
      }
    },
    sendText: (text: string) => {
      try {
        session.sendRealtimeInput({ text });
      } catch {
        // ignore send after close
      }
    },
    sendToolResponse: (id: string, name: string, response: Record<string, unknown>) => {
      try {
        session.sendToolResponse({
          functionResponses: [{ id, name, response }],
        });
      } catch {
        // ignore send after close
      }
    },
    close: () => {
      try {
        session.close();
      } catch {
        // ignore close errors
      }
    },
  };
}
