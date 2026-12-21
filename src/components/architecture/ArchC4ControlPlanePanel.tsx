import React, { useEffect, useState } from 'react';
import { Check, Copy, FileText, RefreshCw } from 'lucide-react';

interface HandoffSnapshot {
  ok: boolean;
  exists: boolean;
  rel_path?: string;
  file_sha256?: string;
  word_count?: number;
  line_count?: number;
  content?: string;
  error?: string;
}

export const ArchC4ControlPlanePanel: React.FC = () => {
  const [handoff, setHandoff] = useState<HandoffSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [err, setErr] = useState<string>('');

  const loadHandoff = () => {
    setLoading(true);
    setErr('');
    fetch('/api/architecture/handoff-1page')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((res: HandoffSnapshot) => {
        if (res?.ok) setHandoff(res);
        else setErr(res?.error ?? 'Could not load 1-page architecture handoff');
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  };

  const syncHandoff = () => {
    setSyncing(true);
    setErr('');
    fetch('/api/architecture/handoff-1page/refresh', { method: 'POST' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Sync HTTP ${r.status}`))))
      .then((res: { ok?: boolean; snapshot?: HandoffSnapshot }) => {
        if (res?.snapshot) setHandoff(res.snapshot);
        else loadHandoff();
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)))
      .finally(() => setSyncing(false));
  };

  const copyHandoff = () => {
    if (!handoff?.content) return;
    navigator.clipboard?.writeText(handoff.content).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  useEffect(() => {
    loadHandoff();
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--border-hairline)] rounded-sm p-3 bg-[var(--surface-1)]">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[var(--accent-primary)]" />
          <div>
            <div className="text-xs font-bold tracking-wide uppercase">
              Bản Đồ Hệ Thống 1 Trang Trao Tay AI (0-Token Living Handoff)
            </div>
            <div className="text-[11px] font-mono text-[var(--text-secondary)]">
              {handoff?.rel_path ?? 'docs/ARCHITECTURE_HANDOFF_1PAGE.md'} ·{' '}
              {handoff?.word_count ?? 0} từ · {handoff?.line_count ?? 0} dòng · SHA{' '}
              {(handoff?.file_sha256 ?? '').slice(0, 12) || 'N/A'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyHandoff}
            disabled={!handoff?.content}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border border-[var(--border-strong)] rounded-sm cursor-pointer disabled:opacity-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Đã copy' : 'Copy Markdown'}</span>
          </button>
          <button
            type="button"
            onClick={syncHandoff}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border border-[var(--border-strong)] rounded-sm cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Đang quét 0-Token...' : 'Sync 1-Page'}</span>
          </button>
          <button
            type="button"
            onClick={loadHandoff}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border border-[var(--border-strong)] rounded-sm cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>
        </div>
      </div>

      {err && (
        <div className="p-3 text-xs border border-red-500/40 bg-red-500/10 text-red-300 rounded-sm">
          {err}
        </div>
      )}

      <pre className="p-3.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--surface-1)] text-[11px] font-mono whitespace-pre-wrap overflow-x-auto max-h-[620px] overflow-y-auto leading-relaxed">
        {handoff?.content ?? (loading ? 'Đang tải bản đồ 1 trang sống...' : 'Chưa có dữ liệu.')}
      </pre>
    </div>
  );
};
