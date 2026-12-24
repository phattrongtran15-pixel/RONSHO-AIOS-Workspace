import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Webhook } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

interface SpaceWebhook {
  webhook_id: string;
  space_id: string;
  name: string;
  target_url: string;
  events: string[];
  secret_preview: string;
  enabled: boolean;
  last_status: string;
  last_tested_at: string;
  created_at: string;
}

export const SpaceWebhookManager: React.FC<{ spaceId?: string }> = ({ spaceId = 'default' }) => {
  const { bi } = useI18n();
  const [items, setItems] = useState<SpaceWebhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [eventsText, setEventsText] = useState('message.created,task.completed');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/workspace/webhooks?space_id=${encodeURIComponent(spaceId)}`);
      const data = await res.json();
      if (res.ok && data?.ok) {
        setItems(Array.isArray(data.webhooks) ? data.webhooks : []);
      }
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [spaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetUrl.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/workspace/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          target_url: targetUrl.trim(),
          space_id: spaceId,
          events: eventsText
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setFeedback(bi(`Tạo lỗi: ${data?.error || res.status}`, `Create failed: ${data?.error || res.status}`));
        return;
      }
      setName('');
      setTargetUrl('');
      setFeedback(bi(`Đã tạo webhook ${data.webhook.webhook_id}`, `Created webhook ${data.webhook.webhook_id}`));
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTest = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/workspace/webhooks/${encodeURIComponent(id)}/test`, { method: 'POST' });
      const data = await res.json();
      setFeedback(
        data?.ok
          ? bi(`Ping ${id}: ${data.last_status} (HMAC ${data.signature_preview})`, `Ping ${id}: ${data.last_status} (HMAC ${data.signature_preview})`)
          : bi(`Ping lỗi: ${data?.error || res.status}`, `Ping failed: ${data?.error || res.status}`)
      );
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/workspace/webhooks/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (data?.ok) {
        setFeedback(bi(`Đã xóa webhook ${id}`, `Deleted webhook ${id}`));
        await load();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3" data-testid="space-webhook-manager">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Webhook className="w-4 h-4 text-[var(--accent-primary)]" />
          <h4 className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            {bi('AIOSpace Webhooks (Ký HMAC-SHA256)', 'AIOSpace Webhooks (HMAC-SHA256 Signed)')}
          </h4>
        </div>
        <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">
          {items.length} {bi('đăng ký', 'registered')}
        </span>
      </div>

      <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={bi('Tên webhook (VD: Slack Ops)', 'Webhook name (e.g. Slack Ops)')}
          data-testid="webhook-name-input"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
        />
        <input
          type="url"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          placeholder="https://example.com/hook"
          data-testid="webhook-url-input"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px] font-mono-tech text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] sm:col-span-2"
        />
        <button
          type="submit"
          disabled={submitting || !name.trim() || !targetUrl.trim()}
          data-testid="webhook-create-btn"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-black hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {submitting ? bi('Đang tạo...', 'Creating...') : bi('Tạo Webhook', 'Create Webhook')}
        </button>
        <input
          type="text"
          value={eventsText}
          onChange={(e) => setEventsText(e.target.value)}
          placeholder="message.created,task.completed"
          data-testid="webhook-events-input"
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-mono-tech text-[var(--text-muted)] sm:col-span-4"
        />
      </form>

      {feedback && (
        <div className="rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-2.5 py-1.5 text-[11px] font-mono-tech text-[var(--text-primary)]" data-testid="webhook-feedback">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="text-[11px] text-[var(--text-muted)]">{bi('Đang tải webhooks...', 'Loading webhooks...')}</div>
      ) : items.length === 0 ? (
        <div className="text-[11px] text-[var(--text-muted)] italic">
          {bi('Chưa có webhook nào trong không gian này.', 'No webhooks registered in this space yet.')}
        </div>
      ) : (
        <div className="space-y-1.5">
          {items.map((wh) => (
            <div
              key={wh.webhook_id}
              data-testid={`webhook-row-${wh.webhook_id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[11.5px]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                  <span>{wh.name}</span>
                  <span className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[9.5px] font-mono-tech text-[var(--text-muted)]">
                    {wh.last_status}
                  </span>
                  <span className="text-[9.5px] font-mono-tech text-[var(--text-muted)]">{wh.secret_preview}</span>
                </div>
                <div className="truncate text-[10.5px] font-mono-tech text-[var(--text-muted)]">{wh.target_url}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId === wh.webhook_id}
                  onClick={() => void handleTest(wh.webhook_id)}
                  data-testid={`webhook-test-${wh.webhook_id}`}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[10.5px] font-medium hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  {bi('Test Ping', 'Test Ping')}
                </button>
                <button
                  type="button"
                  disabled={busyId === wh.webhook_id}
                  onClick={() => void handleDelete(wh.webhook_id)}
                  data-testid={`webhook-delete-${wh.webhook_id}`}
                  className="rounded border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-2 py-1 text-[10.5px] font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/20 cursor-pointer"
                >
                  {bi('Xóa', 'Delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
