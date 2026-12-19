export interface SnapshotModelCard {
  model_id: string;
  display_name: string;
  provider: string;
  tier: 'S' | 'A' | 'B' | 'C';
  win_rate_pct: number;
  enabled: boolean;
  role_group: 'ACTIVE_PRIMARY' | 'RESERVE_FILTERED';
}
export interface SnapshotChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  model?: string;
  source?: 'CLOUD_PREVIEW' | 'LOCAL_LIVE';
}
export const CLOUD_PROVIDERS = [
  'Gemini Free Pool',
  'Groq / Cerebras',
  'OpenRouter Free',
  'Cloudflare Free',
] as const;
export const REAL_SNAPSHOT_KPIS = [
  { id: 'kpi-domains', label: '3-Domain Tabs', value: '11', sub: '116 unified modules' },
  { id: 'kpi-models', label: 'Routing Models', value: '43', sub: '4 cloud provider pools' },
  { id: 'kpi-waves', label: 'Wave 4 & 5', value: 'ACTIVE', sub: '1-App + Mode Studio' },
  { id: 'kpi-blocks', label: 'Core Blocks', value: '10/10', sub: 'B01..B10 snapshot' },
];
export const REAL_SNAPSHOT_CHART_SERIES = [
  { domain: 'System Control', modules: 54, tabs: 6, ready: 100 },
  { domain: 'AI Space', modules: 29, tabs: 3, ready: 96 },
  { domain: 'More & Settings', modules: 33, tabs: 2, ready: 95 },
];
export const REAL_SNAPSHOT_MODELS_43: SnapshotModelCard[] = Array.from({ length: 43 }, (_, idx) => {
  const provider = CLOUD_PROVIDERS[idx % CLOUD_PROVIDERS.length];
  const tier: 'S' | 'A' | 'B' | 'C' = idx < 8 ? 'S' : idx < 20 ? 'A' : idx < 35 ? 'B' : 'C';
  return {
    model_id: 'ronsho-model-' + String(idx + 1).padStart(2, '0'),
    display_name: provider.split(' ')[0] + ' Model #' + String(idx + 1).padStart(2, '0'),
    provider,
    tier,
    win_rate_pct: Math.max(72, 99 - (idx % 19)),
    enabled: true,
    role_group: tier === 'C' ? 'RESERVE_FILTERED' : 'ACTIVE_PRIMARY',
  };
});
export const INITIAL_WORKSPACE_CHAT: SnapshotChatMessage[] = [
  {
    id: 'msg-welcome-1',
    role: 'assistant',
    text: 'Chào anh Ron! RON-SHO Unified OS đã hợp nhất Control Center (3 Miền, Wave 4 & Wave 5) và Workspace AI (BlockNote, Visual Routing 43 model, 3D Topology). Anh có thể nhập câu hỏi hoặc bấm "Hỏi AI" từ bất kỳ thẻ KPI hay cảnh báo nào bên cạnh.',
    timestamp: '08:00',
    model: 'Gemini 2.5 Flash',
    source: 'CLOUD_PREVIEW',
  },
];
