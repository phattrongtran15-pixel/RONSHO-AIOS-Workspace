import type { HarnessEvent } from "../contracts/harness";

const VALID_EVENT_TYPES = new Set<HarnessEvent["type"]>([
  "run_started",
  "stage_event",
  "step_update",
  "tool_card",
  "workspace_action",
  "files_changed",
  "reasoning_delta",
  "message_delta",
  "source_chips",
  "quota_update",
  "run_completed",
]);

export interface ParsedSseFrame {
  eventName: string | null;
  data: string;
}

export interface SseStreamParser {
  push(chunk: string): HarnessEvent[];
  flush(): HarnessEvent[];
}

/**
 * Parses a raw SSE frame into a typed HarnessEvent.
 * Supports both named `event: <type>` frames and JSON objects with an embedded `type` property.
 */
export function parseHarnessEventFrame(frame: ParsedSseFrame): HarnessEvent | null {
  const payloadText = frame.data.trim();
  if (!payloadText || payloadText === "[DONE]") {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(payloadText);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const resolvedType =
    (typeof record.type === "string" && record.type) || frame.eventName || "";

  if (!VALID_EVENT_TYPES.has(resolvedType as HarnessEvent["type"])) {
    return null;
  }

  return {
    ...record,
    type: resolvedType,
  } as HarnessEvent;
}

/**
 * Stateful incremental SSE parser designed for ReadableStream chunk decoding.
 * - Ignores SSE comment lines starting with `:` (e.g. `: keep-alive`)
 * - Handles arbitrary chunk splits and both `\n` and `\r\n` line endings
 */
export function createSseParser(): SseStreamParser {
  let buffer = "";
  let currentEventName: string | null = null;
  let currentDataLines: string[] = [];

  const emitFrame = (events: HarnessEvent[]) => {
    if (currentDataLines.length === 0) {
      currentEventName = null;
      return;
    }

    const frame: ParsedSseFrame = {
      eventName: currentEventName,
      data: currentDataLines.join("\n"),
    };

    currentEventName = null;
    currentDataLines = [];

    const parsed = parseHarnessEventFrame(frame);
    if (parsed) {
      events.push(parsed);
    }
  };

  const processLine = (rawLine: string, events: HarnessEvent[]) => {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;

    // Blank line dispatches the accumulated SSE frame
    if (line === "") {
      emitFrame(events);
      return;
    }

    // Backend sends `: keep-alive` comments every 15s; ignore all SSE comment lines
    if (line.startsWith(":")) {
      return;
    }

    const colonIndex = line.indexOf(":");
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex);
    let value = colonIndex === -1 ? "" : line.slice(colonIndex + 1);
    if (value.startsWith(" ")) {
      value = value.slice(1);
    }

    if (field === "event") {
      currentEventName = value;
    } else if (field === "data") {
      currentDataLines.push(value);
    }
  };

  return {
    push(chunk: string): HarnessEvent[] {
      const events: HarnessEvent[] = [];
      buffer += chunk;

      let newlineIndex = buffer.indexOf("\n");
      while (newlineIndex !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        processLine(line, events);
        newlineIndex = buffer.indexOf("\n");
      }

      return events;
    },

    flush(): HarnessEvent[] {
      const events: HarnessEvent[] = [];
      if (buffer.length > 0) {
        processLine(buffer, events);
        buffer = "";
      }
      emitFrame(events);
      return events;
    },
  };
}
