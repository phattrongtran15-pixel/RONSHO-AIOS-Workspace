import React, { useState } from 'react';
import { Copy, Check, Send, RotateCcw } from 'lucide-react';

interface Sys08FormV2PanelProps {
  onSubmitted: () => void;
}

const TRIGGERS = [
  { code: 'SESSION_BOOT_1X', desc: '1 lần mở ca (Điểm 1–4)' },
  { code: 'EVERY_TURN', desc: 'Mọi lượt chat' },
  { code: 'ON_TOOL_CALL', desc: 'Khi gọi công cụ (Điểm 5–6)' },
  { code: 'ON_TURN_END_90S', desc: 'Cuối lượt / nghỉ 90s (Điểm 7)' },
  { code: 'ON_ERR_OR_SHIFT_END', desc: 'Lỗi / chốt ca (Điểm 8)' },
  { code: 'ON_STOP_ATTEMPT', desc: 'Khi định dừng (Điểm 9)' },
] as const;

const ADAPTERS = [
  { code: 'OS_IDE_HOOK', fn: 'adapt_os_hook()', tone: 'text-[var(--status-ok)]' },
  { code: 'MCP_BRIDGE_8001', fn: 'adapt_mcp_gate()', tone: 'text-[var(--status-ok)]' },
  { code: 'CLI_WRAPPER', fn: 'adapt_cli_wrap()', tone: 'text-[var(--status-ok)]' },
  { code: 'HTTP_A2A_API', fn: 'adapt_a2a_http()', tone: 'text-[var(--data-cyan)]' },
  { code: 'BROWSER_DOM_EXT', fn: 'adapt_dom_beacon()', tone: 'text-[var(--accent-kicker)]' },
  { code: 'STATIC_OR_SPOOL', fn: 'adapt_file_spool()', tone: 'text-[var(--status-warn)]' },
  { code: 'PROMPT_OR_NONE', fn: 'adapt_soft_or_none()', tone: 'text-[var(--status-danger)]' },
] as const;

const BLANK_V2_TEMPLATE = JSON.stringify(
  {
    card_id: 'CUSTOM_AI_AGENT',
    display_name: 'Tên Nhà AI (Web / IDE / CLI / Mobile)',
    ai_home: 'CUSTOM_HOME',
    model_family: 'OPENWEIGHT',
    lane_default: 'E3_WORK',
    config_location: '.agents/hooks.json',
    zones: {
      D1_BOOT_CHECKIN: {
        socket: 'MCP_BRIDGE_8001',
        location_file: 'runtime/bootstrap/bootstrap_service.py',
        trigger_condition: 'SESSION_BOOT_1X',
        blind_scope: 'Chưa gắn hook nếu chạy ngoài workspace',
        calls_per_turn: 1,
        est_tokens: 90,
        hard_enforced: true,
      },
    },
  },
  null,
  2
);

export const Sys08FormV2Panel: React.FC<Sys08FormV2PanelProps> = ({ onSubmitted }) => {
  const [rawJson, setRawJson] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleCopyTemplate = () => {
    void navigator.clipboard?.writeText(BLANK_V2_TEMPLATE);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = async () => {
    setResultMsg(null);
    const trimmed = rawJson.trim();
    if (!trimmed) {
      setResultMsg({ ok: false, text: 'Vui lòng dán JSON V2 của Thẻ Cha trước khi nạp.' });
      return;
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(trimmed) as Record<string, unknown>;
    } catch (e) {
      setResultMsg({
        ok: false,
        text: `JSON không hợp lệ: ${e instanceof Error ? e.message : 'Lỗi cú pháp'}`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/a2a/sys08/cards/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        throw new Error(String(json.detail || json.error || `HTTP ${res.status}`));
      }
      setResultMsg({
        ok: true,
        text: `Đã nạp Thẻ Cha lên :8001 (${String(json.card_id || parsed.card_id || 'OK')}) — đang làm mới ma trận 9 Điểm.`,
      });
      onSubmitted();
    } catch (e) {
      setResultMsg({
        ok: false,
        text: `Nạp thẻ thất bại: ${e instanceof Error ? e.message : 'Lỗi kết nối :8001'}`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3" data-testid="sys08-form-v2-panel">
      {/* Reference strip: 6 Trigger Conditions & 7 Adapters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="text-[11px] font-mono-tech font-semibold uppercase tracking-wider text-[var(--accent-kicker)] mb-2">
            6 Nhịp Kích Hoạt Chuẩn (TRIGGER_CONDITION)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
            {TRIGGERS.map((t) => (
              <div
                key={t.code}
                className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1.5"
              >
                <span className="font-mono-tech font-semibold text-[var(--data-cyan)]">
                  {t.code}
                </span>
                <span className="text-[var(--text-muted)]"> · {t.desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="text-[11px] font-mono-tech font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            7 Đầu Mối Cơ Chế (Socket Adapters)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10.5px]">
            {ADAPTERS.map((a) => (
              <div
                key={a.code}
                className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1.5"
              >
                <div className={`font-mono-tech font-bold truncate ${a.tone}`}>{a.code}</div>
                <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                  {a.fn}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dual panes: Template + Live Submit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[var(--text-primary)]">
              Mẫu JSON V2 (RON_SHO_9ZONE_STANDARD_V2)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRawJson(BLANK_V2_TEMPLATE)}
                className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Điền mẫu vào ô
              </button>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-[var(--status-ok)]" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Đã chép' : 'Chép mẫu'}</span>
              </button>
            </div>
          </div>
          <pre className="flex-1 max-h-[260px] overflow-auto rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 font-mono-tech text-[10.5px] text-[var(--text-secondary)] leading-relaxed">
            {BLANK_V2_TEMPLATE}
          </pre>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[var(--text-primary)]">
              Ô Thu Thập Thẻ Cha (Nạp thẳng :8001)
            </span>
            <button
              type="button"
              onClick={() => {
                setRawJson('');
                setResultMsg(null);
              }}
              className="h-7 px-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa</span>
            </button>
          </div>
          <textarea
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder="Dán JSON V2 của Nhà AI (IDE / Web / Mobile / CLI) vào đây để nạp trực tiếp vào AIOS.db qua /a2a/sys08/cards/submit..."
            rows={10}
            className="w-full flex-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 font-mono-tech text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
          {resultMsg && (
            <div
              className={`rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-[11.5px] ${
                resultMsg.ok
                  ? 'border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                  : 'border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
              }`}
            >
              {resultMsg.text}
            </div>
          )}
          <div className="flex items-center justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="h-8 px-3.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:brightness-105 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Đang nạp :8001...' : 'Nạp Thẻ Cha Lên :8001'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
