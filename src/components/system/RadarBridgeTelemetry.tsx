import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ExternalLink,
  Film,
  Lock,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  fetchBridgePulse,
  fetchWireLog,
  postKillSwitch,
  type BridgePulseResponse,
  type WireLogEntry,
} from '../../adapters/bridgeOpsClient';
import { useControlCenter } from '../../state/ControlCenterContext';
import { SimulationModeBanner } from '../common/SimulationModeBanner';
import {
  SIMULATED_UPTIME_ENDPOINTS,
  SIMULATED_WIRE_LOG,
  createSimulatedBridgePulse,
} from '../../data/sandboxSimulationData';

export const RadarBridgeTelemetry: React.FC = () => {
  const { navigate } = useControlCenter();
  const [pulse, setPulse] = useState<BridgePulseResponse | null>(null);
  const [uptimeEndpoints, setUptimeEndpoints] = useState<Array<{ name: string; ok: boolean; latency?: string }>>([]);
  const [wireEntries, setWireEntries] = useState<WireLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSimulated, setIsSimulated] = useState(false);
  const [killBusy, setKillBusy] = useState(false);
  const [killConfirm, setKillConfirm] = useState(false);
  const [killNotice, setKillNotice] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, w, gRes] = await Promise.all([
        fetchBridgePulse(),
        fetchWireLog(20),
        fetch('/health/gatus-status', { cache: 'no-store' })
          .then(async (r) => {
            const ct = r.headers.get('content-type') ?? '';
            return r.ok && ct.includes('application/json') ? r.json() : null;
          })
          .catch(() => null),
      ]);
      setPulse(p);
      setWireEntries(w.entries ?? []);
      setIsSimulated(false);
      if (gRes && Array.isArray(gRes.endpoints)) {
        setUptimeEndpoints(
          gRes.endpoints.map((ep: Record<string, unknown>) => ({
            name: String(ep.name ?? ep.key ?? 'Service'),
            ok: Boolean(ep.ok ?? ep.success ?? ep.status === 'UP'),
            latency: ep.latency_ms != null ? `${ep.latency_ms}ms` : undefined,
          }))
        );
      } else {
        setUptimeEndpoints([...SIMULATED_UPTIME_ENDPOINTS]);
      }
    } catch {
      setPulse((prev) => {
        const sim = createSimulatedBridgePulse();
        if (prev?.kill_switch) {
          return { ...sim, kill_switch: prev.kill_switch };
        }
        return sim;
      });
      setUptimeEndpoints([...SIMULATED_UPTIME_ENDPOINTS]);
      setWireEntries([...SIMULATED_WIRE_LOG]);
      setIsSimulated(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleToggleKillSwitch = async () => {
    if (!pulse) return;
    const nextEnabled = !pulse.kill_switch.enabled;
    if (nextEnabled && !killConfirm) {
      setKillConfirm(true);
      return;
    }
    setKillBusy(true);
    setKillConfirm(false);
    setKillNotice(null);
    try {
      if (isSimulated) {
        const nowIso = new Date().toISOString();
        setPulse((prev) =>
          prev
            ? {
                ...prev,
                kill_switch: {
                  enabled: nextEnabled,
                  status: nextEnabled ? 'LOCKED' : 'OPEN',
                  reason: nextEnabled ? 'LOCKED_SIMULATED_PREVIEW' : 'RESUMED_SIMULATED_PREVIEW',
                  updated_at: nowIso,
                },
              }
            : prev
        );
        setKillNotice(
          nextEnabled
            ? 'Đã kích hoạt Chốt Ngắt Khẩn cấp (Chế độ Mô phỏng) — toàn bộ thao tác ghi sẽ tạm khóa.'
            : 'Đã mở lại hệ thống bình thường (Chế độ Mô phỏng).'
        );
        return;
      }
      const res = await postKillSwitch(
        nextEnabled,
        nextEnabled ? 'LOCKED_BY_RON_CONTROL_CENTER' : 'RESUMED_BY_RON_CONTROL_CENTER'
      );
      if (res.ok) {
        await loadAll();
      }
    } finally {
      setKillBusy(false);
    }
  };

  const dual = pulse?.latest_dual_probe;
  const oeeList = pulse?.multi_ai_oee_24h ?? [];
  const incidents = pulse?.recent_incidents ?? [];
  const isLocked = Boolean(pulse?.kill_switch?.enabled);

  return (
    <div className="space-y-4">
      {isSimulated && (
        <SimulationModeBanner
          description="Đang hiển thị số liệu mô phỏng độ trễ mạng, Uptime dịch vụ, hiệu suất AI 24h và nhật ký API Gateway để minh họa giao diện vận hành khi chưa nối máy chủ nội bộ."
        />
      )}

      {/* Row 1: Kill Switch + Network Latency + Uptime Endpoints */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            data-testid="telemetry-killswitch-badge"
            className={`px-3 py-1.5 rounded-lg border text-[12px] font-bold inline-flex items-center gap-2 ${
              isLocked
                ? 'border-red-500/50 bg-red-500/15 text-red-400'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
            }`}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>{isLocked ? 'CHỐT NGẮT KHẨN CẤP: ĐANG KHÓA' : 'AN TOÀN HỆ THỐNG: HOẠT ĐỘNG'}</span>
          </div>

          {dual && (
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-mono-tech text-[var(--text-secondary)]">
              <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                Độ trễ Mạng: <strong className="text-emerald-400">{dual.diagnosis}</strong>
              </span>
              <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                API Nội bộ <strong>{dual.local_ms}ms</strong>
              </span>
              <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                Mạng VPN/Mesh <strong>{dual.tailscale_ms}ms</strong>
              </span>
            </div>
          )}

          {pulse && (
            <span className="text-[11.5px] font-mono-tech text-[var(--text-muted)]">
              Đang xử lý: {pulse.in_flight_count} · Tắc nghẽn: {pulse.stuck_count} · Tab trình duyệt: {pulse.browser_tabs_active}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="telemetry-killswitch-toggle"
            onClick={() => void handleToggleKillSwitch()}
            disabled={killBusy}
            className={`h-8 px-3 rounded-lg border text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
              isLocked
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                : killConfirm
                  ? 'border-red-500 bg-red-600 text-white'
                  : 'border-red-500/45 bg-red-500/10 text-red-400 hover:bg-red-500/20'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>
              {isLocked
                ? 'Mở khóa hệ thống'
                : killConfirm
                  ? 'Bấm lần nữa để xác nhận khóa'
                  : 'Chốt Ngắt Khẩn cấp'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('M14_AGENT_LIVE_TRACE')}
            className="h-8 px-3 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[var(--accent-kicker)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--accent-primary)]/20"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Mở Nhật ký Truy vết</span>
          </button>

          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            aria-label="Làm mới số liệu hạ tầng"
            className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {uptimeEndpoints.length > 0 && (
          <div className="w-full flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <span className="text-[10.5px] font-mono-tech uppercase text-[var(--text-muted)] font-bold">
              Uptime Dịch vụ:
            </span>
            {uptimeEndpoints.map((ep) => (
              <span
                key={ep.name}
                className={`px-2 py-0.5 rounded border font-mono-tech text-[10.5px] font-bold inline-flex items-center gap-1.5 ${
                  ep.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                    : 'border-red-500/40 bg-red-500/10 text-red-400'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {ep.name}
                {ep.latency ? ` (${ep.latency})` : ''}
              </span>
            ))}
          </div>
        )}
      </div>

      {killNotice && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-300">
          {killNotice}
        </div>
      )}

      {/* Row 2: 24h AI Efficiency + Incident Captures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--text-primary)]">
              <Radio className="w-4 h-4 text-[var(--accent-kicker)]" />
              <span>Hiệu suất Xử lý 24h theo Nền tảng AI</span>
            </div>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {oeeList.length} nền tảng
            </span>
          </div>
          <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
            {oeeList.length === 0 ? (
              <div className="text-[12px] text-[var(--text-muted)] py-4 text-center">
                Chưa có dữ liệu hiệu suất 24h.
              </div>
            ) : (
              oeeList.map((row) => (
                <div
                  key={row.platform}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
                >
                  <div className="flex items-center justify-between text-[12px] mb-1">
                    <span className="font-semibold text-[var(--text-primary)]">{row.platform}</span>
                    <span className="font-mono-tech text-[11.5px] text-emerald-400 font-bold">
                      {row.success_rate_pct}% · {row.ok_calls}/{row.total_calls} · {row.avg_ms}ms
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.min(100, Math.max(2, row.success_rate_pct))}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--text-primary)]">
              <Film className="w-4 h-4 text-amber-400" />
              <span>Ảnh chụp Sự cố Hệ thống (Incident Captures)</span>
            </div>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {incidents.length} bản ghi
            </span>
          </div>
          <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
            {incidents.length === 0 ? (
              <div className="text-[12px] text-[var(--text-muted)] py-4 text-center">
                Không có sự cố nào được ghi nhận gần đây.
              </div>
            ) : (
              incidents.slice(0, 8).map((inc) =>
                isSimulated ? (
                  <div
                    key={inc.incident_id}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                        {inc.reason} · {inc.size_kb} KB
                      </div>
                      <div className="text-[11px] font-mono-tech text-[var(--text-muted)] truncate">
                        {inc.detail || inc.filename}
                      </div>
                    </div>
                    <span className="font-mono-tech text-[10px] text-amber-400 shrink-0">MẪU</span>
                  </div>
                ) : (
                  <a
                    key={inc.incident_id}
                    href={`/health/incidents/${encodeURIComponent(inc.filename)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                        {inc.reason} · {inc.size_kb} KB
                      </div>
                      <div className="text-[11px] font-mono-tech text-[var(--text-muted)] truncate">
                        {inc.detail || inc.filename}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  </a>
                )
              )
            )}
          </div>
        </div>
      </div>

      {/* Row 3: API Gateway Request Log */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--text-primary)]">
            <Terminal className="w-4 h-4 text-sky-400" />
            <span>Nhật ký Yêu cầu Gateway (API Request Log)</span>
          </div>
          <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
            {wireEntries.length} dòng
          </span>
        </div>
        <div className="max-h-[220px] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <table className="w-full text-left border-collapse text-[11.5px] font-mono-tech">
            <thead className="sticky top-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
              <tr>
                <th className="py-1.5 px-2.5">Giờ VN</th>
                <th className="py-1.5 px-2.5">Nguồn AI</th>
                <th className="py-1.5 px-2.5">Công cụ / API</th>
                <th className="py-1.5 px-2.5">HTTP</th>
                <th className="py-1.5 px-2.5">Độ trễ</th>
                <th className="py-1.5 px-2.5">Tóm tắt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {wireEntries.map((e, idx) => (
                <tr key={`${e.ts_vn}-${idx}`} className="hover:bg-[var(--bg-hover)]">
                  <td className="py-1.5 px-2.5 whitespace-nowrap text-[var(--text-muted)]">{e.ts_vn}</td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap text-[var(--text-primary)]">{e.client_platform}</td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap text-sky-400">{e.tool_name || e.path}</td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap">
                    <span className={e.http_status >= 400 ? 'text-red-400' : 'text-emerald-400'}>
                      {e.http_status}
                    </span>
                  </td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap text-[var(--text-muted)]">{e.latency_ms}ms</td>
                  <td className="py-1.5 px-2.5 text-[var(--text-secondary)] truncate max-w-[360px]">
                    {e.action_summary || e.stage}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
