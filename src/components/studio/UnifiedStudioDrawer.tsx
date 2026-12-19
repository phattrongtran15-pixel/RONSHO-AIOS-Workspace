import React, { Suspense, lazy, useMemo, useState } from 'react';
import { X, Layers, MessageSquare, Network, FileText, Box, Send, Search } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import {
  CLOUD_PROVIDERS,
  INITIAL_WORKSPACE_CHAT,
  REAL_SNAPSHOT_CHART_SERIES,
  REAL_SNAPSHOT_KPIS,
  REAL_SNAPSHOT_MODELS_43,
  type SnapshotChatMessage,
} from '../../fixtures/realSnapshot';
import { sendCloudAwareChatMessage, useRuntimeMode } from '../../lib/runtimeAdapter';

const LazyNotionSandbox = lazy(() =>
  import('../../modules/workspace/components/NotionSandboxStudio').then((m) => ({
    default: m.NotionSandboxStudio,
  }))
);
const LazyThreeTopology = lazy(() =>
  import('./ThreeTopologyCanvas').then((m) => ({ default: m.ThreeTopologyCanvas }))
);

type StudioTab = 'snapshot' | 'chat' | 'routing' | 'blocknote' | 'topology';

interface UnifiedStudioDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TabLoading: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex h-64 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900/60 text-sm text-slate-300">
    Loading {label}...
  </div>
);

export const UnifiedStudioDrawer: React.FC<UnifiedStudioDrawerProps> = ({ open, onClose }) => {
  const runtime = useRuntimeMode();
  const [tab, setTab] = useState<StudioTab>('snapshot');
  const [messages, setMessages] = useState<SnapshotChatMessage[]>(INITIAL_WORKSPACE_CHAT);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [modelSearch, setModelSearch] = useState('');

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    return REAL_SNAPSHOT_MODELS_43.filter((m) => {
      if (providerFilter !== 'ALL' && m.provider !== providerFilter) return false;
      if (!q) return true;
      return m.display_name.toLowerCase().includes(q) || m.model_id.toLowerCase().includes(q);
    });
  }, [providerFilter, modelSearch]);

  if (!open) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = draft.trim();
    if (!prompt || sending) return;
    const now = new Date().toTimeString().slice(0, 5);
    setMessages((prev) => [...prev, { id: 'u-' + Date.now(), role: 'user', text: prompt, timestamp: now }]);
    setDraft('');
    setSending(true);
    try {
      const res = await sendCloudAwareChatMessage(prompt, runtime.mode);
      setMessages((prev) => [
        ...prev,
        {
          id: 'a-' + Date.now(),
          role: 'assistant',
          text: res.reply,
          timestamp: new Date().toTimeString().slice(0, 5),
          model: 'Gemini 2.5 Flash',
          source: res.source,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'snapshot', label: '3 Mien Snapshot', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'chat', label: 'Workspace Chat', icon: <MessageSquare className="h-3.5 w-3.5" /> },
    { id: 'routing', label: 'Routing 43 Model', icon: <Network className="h-3.5 w-3.5" /> },
    { id: 'blocknote', label: 'BlockNote', icon: <FileText className="h-3.5 w-3.5" /> },
    { id: 'topology', label: '3D Topology', icon: <Box className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-4xl flex-col border-l border-slate-700/70 bg-slate-950 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">RON-SHO Workspace AI Studio</h2>
            <p className="text-xs text-slate-400">
              Mode: {runtime.mode === 'LOCAL_LIVE' ? 'Local Live (:8791)' : 'Cloud Preview (Snapshot)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Workspace AI Studio"
            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-slate-900/50 px-4 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                tab === t.id
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'snapshot' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {REAL_SNAPSHOT_KPIS.map((kpi) => (
                  <div key={kpi.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                    <div className="text-[11px] text-slate-400">{kpi.label}</div>
                    <div className="mt-1 text-xl font-bold text-emerald-300">{kpi.value}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{kpi.sub}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="mb-3 text-xs font-semibold text-slate-200">
                  Phan bo Module & Do san sang 3 Mien (Wave 4 & 5)
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={REAL_SNAPSHOT_CHART_SERIES}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="domain" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 12 }} />
                      <Bar dataKey="modules" name="Modules" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="ready" name="Ready %" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === 'chat' && (
            <div className="flex h-[calc(100vh-170px)] flex-col">
              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                      m.role === 'user'
                        ? 'ml-10 border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
                        : 'mr-10 border-slate-800 bg-slate-900/80 text-slate-200'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{m.role === 'user' ? 'Anh Ron' : m.model || 'Workspace AI'}</span>
                      <span>{m.timestamp}</span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSend} className="mt-3 flex gap-2 border-t border-slate-800 pt-3">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Nhap tin nhan thu nghiem luong Workspace Chat..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sending ? 'Sending...' : 'Gui'}
                </button>
              </form>
            </div>
          )}

          {tab === 'routing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', ...CLOUD_PROVIDERS] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProviderFilter(p)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      providerFilter === p
                        ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                        : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <div className="relative ml-auto min-w-[180px]">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder="Loc model..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredModels.map((m) => (
                  <div key={m.model_id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-100">{m.display_name}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        Tier {m.tier}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">{m.provider}</div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-emerald-300">Win {m.win_rate_pct}%</span>
                      <span className="text-slate-500">{m.role_group === 'ACTIVE_PRIMARY' ? 'Primary' : 'Reserve'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'blocknote' && (
            <Suspense fallback={<TabLoading label="BlockNote Editor" />}>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2">
                <LazyNotionSandbox onClose={() => setTab('snapshot')} />
              </div>
            </Suspense>
          )}

          {tab === 'topology' && (
            <Suspense fallback={<TabLoading label="Three.js 3D Topology" />}>
              <LazyThreeTopology />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
};
