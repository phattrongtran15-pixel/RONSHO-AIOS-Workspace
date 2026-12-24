import React, { useCallback, useEffect, useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';

interface BinPrinciple { code: string; title_vi: string; rule: string; }
interface BinCaseLayer { layer: number; code: string; title_vi: string; }
interface BinCadence { cadence_id: string; order: number; interval_sec: number; title_vi: string; owner: string; enabled: boolean; }

interface BinFrameworkPayload {
  ok?: boolean;
  immutable_core_lock?: boolean;
  framework_sha256?: string;
  principles_count?: number;
  case_loop_layers_count?: number;
  operating_cadences_count?: number;
  cognitive_principles_12?: BinPrinciple[];
  case_loop_8_layers?: BinCaseLayer[];
  operating_cadences_6?: BinCadence[];
}

interface BinResourcesPayload {
  ok?: boolean;
  fabric_ready?: boolean;
  space_chat_m17?: { online?: boolean; port?: number; providers_count?: number; routable_models_pool_target?: number; };
  skills_catalog?: { disk_skills_count?: number; uer_skills_count?: number; skill_registry_count?: number; };
  bridge_8001?: { online?: boolean; port?: number; bridge_file_sha256_16?: string; front_door_tools_count?: number; route_mission_adapters_count?: number; };
}

interface BinWorkflowReceipt {
  receipt_id: string;
  workflow_id: string;
  domain: string;
  title_vi: string;
  execution_lane: string;
  provider: string;
  output_sha256: string;
}

export const BinGen3CockpitPanel: React.FC<{ onWorkflowCompleted?: () => void }> = ({
  onWorkflowCompleted,
}) => {
  const [fw, setFw] = useState<BinFrameworkPayload | null>(null);
  const [resFabric, setResFabric] = useState<BinResourcesPayload | null>(null);
  const [receipts, setReceipts] = useState<BinWorkflowReceipt[]>([]);
  const [loading, setLoading] = useState(false);
  const [runningMode, setRunningMode] = useState<'FAST' | 'M17' | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<'PRINCIPLES' | 'CADENCES' | 'LAYERS'>('PRINCIPLES');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const [fwRes, fabRes] = await Promise.all([
        fetch('/api/v2/bin/framework', { cache: 'no-store' }),
        fetch('/api/v2/bin/resources?probe_http=true', { cache: 'no-store' }),
      ]);
      if (!fwRes.ok) throw new Error(`Framework HTTP ${fwRes.status}`);
      if (!fabRes.ok) throw new Error(`Resources HTTP ${fabRes.status}`);
      setFw((await fwRes.json()) as BinFrameworkPayload);
      setResFabric((await fabRes.json()) as BinResourcesPayload);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Lỗi kết nối BIN Bridge :8001');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const triggerWorkflows = async (probeHttp: boolean) => {
    setRunningMode(probeHttp ? 'M17' : 'FAST');
    setErrMsg(null);
    try {
      const res = await fetch('/api/v2/bin/workflows/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ probe_http: probeHttp }),
      });
      if (!res.ok) throw new Error(`Workflow HTTP ${res.status}`);
      const json = (await res.json()) as { receipts?: BinWorkflowReceipt[] };
      if (Array.isArray(json.receipts)) setReceipts(json.receipts);
      onWorkflowCompleted?.();
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Lỗi chạy luồng BIN AI');
    } finally {
      setRunningMode(null);
    }
  };

  const m17 = resFabric?.space_chat_m17;
  const skills = resFabric?.skills_catalog;
  const bridge = resFabric?.bridge_8001;

  return (
    <section
      data-testid="bin-gen3-cockpit-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <RSIcon name="system/arsenal" size={15} state="idle" />
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
            BIN AI Gen 3 · Khung Tư Duy R1–R12 &amp; Nguồn Lực Hợp Nhất
          </h3>
          <span
            className={`px-2 py-0.5 rounded border font-mono-tech text-[10.5px] font-bold ${
              fw?.immutable_core_lock
                ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40'
                : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40'
            }`}
          >
            {fw?.immutable_core_lock ? 'CORE LOCKED · R1-R12' : 'CHỜ TẢI'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={runningMode !== null}
            onClick={() => void triggerWorkflows(false)}
            data-testid="bin-run-fast-workflows-btn"
            className="h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--accent-primary)]/50 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RSIcon name="governance/heartbeat" size={14} state="idle" />
            <span>{runningMode === 'FAST' ? 'Đang ghi...' : 'Chạy 2 Luồng (0-Token)'}</span>
          </button>
          <button
            type="button"
            disabled={runningMode !== null}
            onClick={() => void triggerWorkflows(true)}
            data-testid="bin-run-m17-workflows-btn"
            className="h-8 px-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runningMode === 'M17' ? 'Đang suy luận M17...' : 'Chạy Luồng Thật M17'}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
            className="h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {errMsg && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
          {errMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11.5px]">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Khung Nhận Thức BIN</div>
          <div className="mt-0.5 font-mono-tech text-[15px] font-bold text-[var(--text-primary)]">
            {fw?.principles_count ?? 12} R · {fw?.case_loop_layers_count ?? 8} Lớp · {fw?.operating_cadences_count ?? 6} Nhịp
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-secondary)] truncate">
            SHA: {(fw?.framework_sha256 || '').slice(0, 16) || '—'}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Space Chat M17 (:{m17?.port ?? 8791})</div>
          <div className="mt-0.5 font-mono-tech text-[15px] font-bold text-[var(--text-primary)]">
            {m17?.online ? 'ONLINE' : 'STANDBY'} · {m17?.providers_count ?? 4} Hãng
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
            Bể {m17?.routable_models_pool_target ?? 88} model · K3 tách về B09
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Kho Kỹ Năng Hợp Nhất</div>
          <div className="mt-0.5 font-mono-tech text-[15px] font-bold text-[var(--text-primary)]">
            {skills?.disk_skills_count ?? 0} Đĩa · {skills?.uer_skills_count ?? 0} UER
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
            Registry: {skills?.skill_registry_count ?? 0} gói vật lý/logic
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">MCP Bridge (:{bridge?.port ?? 8001})</div>
          <div className="mt-0.5 font-mono-tech text-[15px] font-bold text-[var(--status-ok)]">
            {bridge?.front_door_tools_count ?? 18} Tools · {bridge?.route_mission_adapters_count ?? 45} Adapters
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
            Bridge SHA: {bridge?.bridge_file_sha256_16 || '—'}
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Chi tiết Khung BIN AI Gen 3"
        className="flex items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-[var(--border-hairline)] pb-1.5 text-[11.5px]"
      >
        {(
          [
            ['PRINCIPLES', `12 Nguyên tắc Cứng (${fw?.principles_count ?? 12})`],
            ['CADENCES', `6 Nhịp Vận hành (${fw?.operating_cadences_count ?? 6})`],
            ['LAYERS', `8 Lớp Case-Loop (${fw?.case_loop_layers_count ?? 8})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={viewTab === id}
            onClick={() => setViewTab(id)}
            className={`h-7 px-2.5 rounded-[var(--radius-sm)] cursor-pointer shrink-0 ${
              viewTab === id
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {viewTab === 'PRINCIPLES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[210px] overflow-y-auto pr-1">
          {(fw?.cognitive_principles_12 || []).map((p) => (
            <div key={p.code} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11.5px]">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono-tech font-bold text-[var(--accent-kicker)]">{p.code} · {p.title_vi}</span>
                <RSIcon name="ui/lock" size={12} state="idle" tone="live" />
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] line-clamp-2">{p.rule}</div>
            </div>
          ))}
        </div>
      )}

      {viewTab === 'CADENCES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {(fw?.operating_cadences_6 || []).map((c) => (
            <div key={c.cadence_id} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">{c.title_vi}</span>
                <span className="font-mono-tech text-[10px] text-[var(--status-ok)]">{c.interval_sec}s</span>
              </div>
              <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">{c.cadence_id} · {c.owner}</div>
            </div>
          ))}
        </div>
      )}

      {viewTab === 'LAYERS' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {(fw?.case_loop_8_layers || []).map((l) => (
            <div key={l.code} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11.5px]">
              <div className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">L{l.layer} · {l.code}</div>
              <div className="mt-0.5 text-[11px] text-[var(--text-primary)]">{l.title_vi}</div>
            </div>
          ))}
        </div>
      )}

      {receipts.length > 0 && (
        <div
          data-testid="bin-workflow-receipts-box"
          className="rounded-lg border border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] p-2.5 space-y-2"
        >
          <div className="flex items-center gap-1.5 font-mono-tech text-[11px] font-bold text-[var(--status-ok)]">
            <RSIcon name="governance/gp07-shield" size={14} state="idle" tone="live" />
            <span>Biên lai Luồng Nghiệp vụ Thật qua Block B07 ({receipts.length} biên lai)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {receipts.map((r) => (
              <div key={r.receipt_id} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-2 font-mono-tech">
                  <strong className="text-[var(--accent-kicker)]">{r.receipt_id}</strong>
                  <span className="text-[var(--status-ok)]">{r.domain}</span>
                </div>
                <div className="font-semibold text-[var(--text-primary)] mt-0.5">{r.title_vi}</div>
                <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                  {r.execution_lane} · {r.provider} · SHA {r.output_sha256.slice(0, 12)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
