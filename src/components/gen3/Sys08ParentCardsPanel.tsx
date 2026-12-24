import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Play, Pause, Search } from 'lucide-react';
import { Sys08FormV2Panel } from './Sys08FormV2Panel';
import { Sys08DiscoveryBoardPanel } from './Sys08DiscoveryBoardPanel';

interface ZoneSpec {
  socket?: string;
  location_file?: string;
  trigger_condition?: string;
  blind_scope?: string;
  calls_per_turn?: number;
  est_tokens?: number;
  hard_enforced?: boolean;
}

interface ZoneVerdict {
  zone_id?: string;
  verdict?: string;
  policy_code?: string;
  physical_verified?: boolean;
  socket?: string;
  trigger_condition?: string;
  est_tokens?: number;
  declared_path?: string;
  sha256?: string;
}

interface ParentCardRow {
  card_id: string;
  display_name?: string;
  ai_home?: string;
  model_family?: string;
  lane_default?: string;
  config_location?: string;
  card_sha256?: string;
  allow_card?: boolean;
  overall_status?: string;
  total_tokens_est?: number | null;
  unique_active_files?: number | null;
  zones?: Record<string, ZoneSpec>;
  evaluation?: {
    session_state?: string;
    overall_status?: string;
    counts?: { pass?: number; warn?: number; deferred?: number; fail?: number };
    spoofed_zones?: string[];
    zone_verdicts?: Record<string, ZoneVerdict>;
  };
}

interface TelemetryHomeRow {
  ai_home: string;
  axes?: Record<string, { signal?: string; note?: string }>;
}

interface Sys08CardsPayload {
  parents_count?: number;
  canonical_5_complete?: boolean;
  parents?: ParentCardRow[];
}

interface Sys08TelemetryPayload {
  measured_at_utc?: string;
  matrix?: TelemetryHomeRow[];
}

type DotTone = 'GREEN' | 'YELLOW' | 'RED' | 'GRAY';
type ViewTab = 'MATRIX' | 'DISCOVERY' | 'FORM_V2';
type DensityMode = 'FULL_3ROWS' | 'DOTS_ONLY';

interface PointCell {
  key: string;
  order: number;
  label: string;
  tone: DotTone;
  mechanism: string;
  filePath: string;
  quotaLabel: string;
  trigger: string;
  blindScope: string;
  policyCode: string;
  physicalVerified?: boolean;
  sha256?: string;
}

interface UnifiedAiRow {
  id: string;
  title: string;
  platformTag: string;
  laneTag: string;
  sourceKind: 'PARENT_CARD' | 'TELEMETRY_HOME';
  sessionState: string;
  totalTokens: number | null;
  uniqueFiles: number | null;
  cardSha256?: string;
  points: PointCell[];
  greenCount: number;
  activeCount: number;
}

const NINE_POINTS = [
  { key: 'D1_BOOT_CHECKIN', order: 1, label: 'Khởi động', axis: 'AX1_IDENTITY_ISOLATION' },
  { key: 'D2_MEMORY_WAKEUP', order: 2, label: 'Nạp bộ nhớ', axis: 'AX2_WAKEUP_MEMORY' },
  { key: 'D3_DEMAND_CLASSIFY', order: 3, label: 'Nạp kinh nghiệm', axis: 'AX2_WAKEUP_MEMORY' },
  { key: 'D4_SKILL_TOOL_ROUTE', order: 4, label: 'Nạp vũ khí', axis: 'AX3_LANE_RULES_TOOLS' },
  { key: 'D5_PRE_TOOL_FIREWALL', order: 5, label: 'Trước lệnh', axis: 'AX3_LANE_RULES_TOOLS' },
  { key: 'D6_POST_TOOL_RECEIPT', order: 6, label: 'Sau lệnh', axis: 'AX3_LANE_RULES_TOOLS' },
  { key: 'D7_TURN_HANDOFF', order: 7, label: 'Handoff lượt', axis: 'AX4_CLOSE_SYNC_GP07' },
  { key: 'D8_CASE_LOOP_DISTILL', order: 8, label: 'Case-Loop', axis: 'AX4_CLOSE_SYNC_GP07' },
  { key: 'D9_ANTI_PREMATURE_STOP', order: 9, label: 'Chống Stop', axis: 'AX4_CLOSE_SYNC_GP07' },
] as const;

function mapVerdictToTone(v?: string): DotTone {
  const s = (v || '').toUpperCase();
  if (s === 'PASS' || s === 'GREEN' || s === 'OK') return 'GREEN';
  if (s === 'WARN' || s === 'YELLOW' || s === 'SOFT') return 'YELLOW';
  if (s === 'FAIL' || s === 'RED' || s === 'BLOCKED' || s === 'SPOOF') return 'RED';
  return 'GRAY';
}

function dotClass(tone: DotTone): string {
  if (tone === 'GREEN') return 'bg-[var(--status-ok)] ring-2 ring-[var(--status-ok)]/25';
  if (tone === 'YELLOW') return 'bg-[var(--status-warn)] ring-2 ring-[var(--status-warn)]/25';
  if (tone === 'RED') return 'bg-[var(--status-danger)] ring-2 ring-[var(--status-danger)]/25';
  return 'bg-[var(--text-muted)]/55';
}

function cellSurfaceClass(tone: DotTone, selected: boolean): string {
  const ring = selected ? 'ring-1 ring-[var(--accent-primary)] border-[var(--accent-primary)]' : '';
  if (tone === 'GREEN') return `border-[var(--status-ok)]/25 bg-[var(--status-ok-bg)]/45 ${ring}`;
  if (tone === 'YELLOW') return `border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)]/55 ${ring}`;
  if (tone === 'RED') return `border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)]/55 ${ring}`;
  return `border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 ${ring}`;
}

function shortFile(path?: string): string {
  if (!path) return '—';
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] || path;
}

export const Sys08ParentCardsPanel: React.FC = () => {
  const [tab, setTab] = useState<ViewTab>('MATRIX');
  const [density, setDensity] = useState<DensityMode>('FULL_3ROWS');
  const [autoLive, setAutoLive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [cardsData, setCardsData] = useState<Sys08CardsPayload | null>(null);
  const [teleData, setTeleData] = useState<Sys08TelemetryPayload | null>(null);
  const [lastSync, setLastSync] = useState<string>('');
  const [search, setSearch] = useState('');
  const [selectedCell, setSelectedCell] = useState<{ rowId: string; pointKey: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadLive = useCallback(async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const [cRes, tRes] = await Promise.all([
        fetch('/a2a/sys08/cards', { cache: 'no-store' }),
        fetch('/a2a/telemetry/sys08', { cache: 'no-store' }).catch(() => null),
      ]);
      if (!cRes.ok) throw new Error(`HTTP ${cRes.status}`);
      const cJson = (await cRes.json()) as Sys08CardsPayload;
      setCardsData(cJson);
      if (tRes && tRes.ok) {
        setTeleData((await tRes.json()) as Sys08TelemetryPayload);
      }
      setLastSync(new Date().toLocaleTimeString('vi-VN', { hour12: false }));
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Mất kết nối :8001');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLive();
  }, [loadLive]);

  useEffect(() => {
    if (!autoLive) return;
    const id = window.setInterval(() => void loadLive(), 10000);
    return () => window.clearInterval(id);
  }, [autoLive, loadLive]);

  const rows = useMemo<UnifiedAiRow[]>(() => {
    const out: UnifiedAiRow[] = [];
    const coveredHomes = new Set<string>();

    for (const p of cardsData?.parents || []) {
      const homeKey = (p.ai_home || p.card_id).toUpperCase();
      coveredHomes.add(homeKey);
      if (homeKey === 'GEMINI_WEB') {
        coveredHomes.add('GEMINI_TASK');
      }
      if (homeKey === 'CODEX') coveredHomes.add('CODEX_EXEC');
      if (homeKey === 'KILO') coveredHomes.add('KILO_EXEC');
      if (homeKey === 'GOOSE') coveredHomes.add('GOOSE_EXEC');

      const points: PointCell[] = NINE_POINTS.map((pt) => {
        const spec = p.zones?.[pt.key];
        const verd = p.evaluation?.zone_verdicts?.[pt.key];
        const tone = mapVerdictToTone(verd?.verdict);
        const mech = spec?.socket || verd?.socket || '—';
        const calls = spec?.calls_per_turn != null ? ` (${spec.calls_per_turn}x)` : '';
        const toks = spec?.est_tokens ?? verd?.est_tokens;
        return {
          key: pt.key,
          order: pt.order,
          label: pt.label,
          tone,
          mechanism: `${mech}${calls}`,
          filePath: shortFile(spec?.location_file || verd?.declared_path),
          quotaLabel: toks != null ? `${toks} tok` : tone === 'GRAY' ? '0 tok' : '—',
          trigger: spec?.trigger_condition || verd?.trigger_condition || '—',
          blindScope: spec?.blind_scope || '—',
          policyCode: verd?.policy_code || '—',
          physicalVerified: verd?.physical_verified,
          sha256: verd?.sha256,
        };
      });

      const greenCount = points.filter((x) => x.tone === 'GREEN').length;
      const activeCount = points.filter((x) => x.tone !== 'GRAY').length;
      out.push({
        id: p.card_id,
        title: p.display_name || p.card_id,
        platformTag: `${p.ai_home || 'AI'} · ${p.lane_default || 'E3_WORK'}`,
        laneTag: p.model_family || 'SYSTEM',
        sourceKind: 'PARENT_CARD',
        sessionState: p.evaluation?.session_state || 'ACTIVE',
        totalTokens: p.total_tokens_est ?? null,
        uniqueFiles: p.unique_active_files ?? null,
        cardSha256: p.card_sha256,
        points,
        greenCount,
        activeCount,
      });
    }

    for (const tm of teleData?.matrix || []) {
      const h = tm.ai_home.toUpperCase();
      if (coveredHomes.has(h)) continue;
      const points: PointCell[] = NINE_POINTS.map((pt) => {
        const ax = tm.axes?.[pt.axis];
        const tone = mapVerdictToTone(ax?.signal);
        return {
          key: pt.key,
          order: pt.order,
          label: pt.label,
          tone,
          mechanism: 'Live Telemetry 4-Trục',
          filePath: ax?.note || '—',
          quotaLabel: pt.axis.slice(0, 3),
          trigger: 'ON_TELEMETRY_PROBE',
          blindScope: 'Chưa nộp Thẻ Cha JSON V2 chi tiết 9 vùng',
          policyCode: 'TELEMETRY_4AXIS_LIVE',
        };
      });
      const greenCount = points.filter((x) => x.tone === 'GREEN').length;
      out.push({
        id: h,
        title: `${h} (Live Telemetry)`,
        platformTag: `${h} · Toàn hệ thống`,
        laneTag: 'TELEMETRY',
        sourceKind: 'TELEMETRY_HOME',
        sessionState: 'LIVE',
        totalTokens: null,
        uniqueFiles: null,
        points,
        greenCount,
        activeCount: 9,
      });
    }

    return out;
  }, [cardsData, teleData]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.points.some(
          (p) =>
            p.mechanism.toLowerCase().includes(q) ||
            p.filePath.toLowerCase().includes(q) ||
            p.blindScope.toLowerCase().includes(q)
        )
    );
  }, [rows, search]);

  const totalStats = useMemo(() => {
    let green = 0;
    let active = 0;
    for (const r of filteredRows) {
      green += r.greenCount;
      active += r.activeCount;
    }
    const pct = active > 0 ? Math.round((green / active) * 100) : 0;
    return { green, active, pct };
  }, [filteredRows]);

  const activeInspector = useMemo(() => {
    if (!selectedCell) return null;
    const row = rows.find((r) => r.id === selectedCell.rowId);
    const pt = row?.points.find((p) => p.key === selectedCell.pointKey);
    if (!row || !pt) return null;
    return { row, pt };
  }, [rows, selectedCell]);

  const handleTransition = async (cardId: string, nextState: string) => {
    setBusyId(cardId);
    setToast(null);
    try {
      const res = await fetch('/a2a/sys08/sessions/transition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card_id: cardId, target_state: nextState, reason: 'SYS-08 Live UI' }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setToast(`Đã chuyển ${cardId} → ${nextState}`);
      await loadLive();
    } catch (e) {
      setToast(`Lỗi chuyển trạng thái: ${e instanceof Error ? e.message : 'HTTP'}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3" data-testid="sys08-parent-cards-panel">
      {/* Top Bar: Title, Live Status, Mode Switcher, Search */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)] font-mono-tech text-[10px] font-bold">
            <span className={`w-1.5 h-1.5 rounded-full bg-[var(--status-ok)] ${autoLive ? 'animate-pulse' : ''}`} />
            {autoLive ? 'ONTIME 10s' : 'PAUSED'}
          </span>
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">
            1 Đường Thẳng 9 Điểm SYS-08 · Toàn Hệ Thống ({rows.length} Nhà AI)
          </span>
          <span className="font-mono-tech text-[11px] text-[var(--accent-kicker)] font-semibold tabular-nums">
            {totalStats.green}/{totalStats.active} Xanh ({totalStats.pct}%)
          </span>
          {lastSync && (
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">· {lastSync}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTab('MATRIX')}
              className={`h-6 px-2.5 rounded-[var(--radius-sm)] font-medium cursor-pointer ${
                tab === 'MATRIX'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              1. Đường Thẳng 9 Điểm
            </button>
            <button
              type="button"
              onClick={() => setTab('DISCOVERY')}
              className={`h-6 px-2.5 rounded-[var(--radius-sm)] font-medium cursor-pointer ${
                tab === 'DISCOVERY'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              2. Bảng Quét 40 AI (4 Làn)
            </button>
            <button
              type="button"
              onClick={() => setTab('FORM_V2')}
              className={`h-6 px-2.5 rounded-[var(--radius-sm)] font-medium cursor-pointer ${
                tab === 'FORM_V2'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              3. Form JSON V2 &amp; Nạp Thẻ
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoLive((v) => !v)}
            className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            {autoLive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{autoLive ? 'Tạm dừng' : 'Bật Live'}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadLive()}
            className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Quét ngay</span>
          </button>
        </div>
      </div>

      {errMsg && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
          Không tải được dữ liệu SYS-08 từ :8001 ({errMsg}). Kiểm tra Bridge :8001 rồi bấm Quét ngay.
        </div>
      )}

      {toast && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11.5px] text-[var(--text-primary)]">
          {toast}
        </div>
      )}

      {tab === 'DISCOVERY' ? (
        <Sys08DiscoveryBoardPanel />
      ) : tab === 'FORM_V2' ? (
        <Sys08FormV2Panel
          onSubmitted={() => {
            void loadLive();
            setTab('MATRIX');
          }}
        />
      ) : (
        <>
          {/* Filter + Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDensity('FULL_3ROWS')}
                  className={`h-6 px-2.5 rounded-[var(--radius-sm)] cursor-pointer ${
                    density === 'FULL_3ROWS'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Đường thẳng + Đủ 3 Dòng
                </button>
                <button
                  type="button"
                  onClick={() => setDensity('DOTS_ONLY')}
                  className={`h-6 px-2.5 rounded-[var(--radius-sm)] cursor-pointer ${
                    density === 'DOTS_ONLY'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Chỉ xem Đường thẳng Chấm Màu
                </button>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-ok)]" /> Xanh: Khóa cứng
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-warn)]" /> Vàng: Mềm/Cảnh báo
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-danger)]" /> Đỏ: Thiếu/Đứt
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--text-muted)]/60" /> Xám: Hoãn/Không dùng
                </span>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm AI, Hook, file, vùng mù..."
                className="h-7 pl-8 pr-2.5 w-[220px] rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          {/* 9-Point Straight-Line Matrix Table */}
          <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full min-w-[1160px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60">
                  <th className="py-2 px-3 w-[170px] align-top">
                    <div className="text-[11px] font-semibold text-[var(--text-primary)]">Từng Nhà AI</div>
                    <div className="text-[9.5px] text-[var(--text-muted)] font-normal mt-0.5">
                      1. Cơ chế · 2. File · 3. Quota
                    </div>
                  </th>
                  {NINE_POINTS.map((pt) => (
                    <th key={pt.key} className="py-2 px-1.5 text-center align-top">
                      <div className="font-mono-tech text-[10px] font-bold text-[var(--accent-kicker)]">
                        Điểm {pt.order}
                      </div>
                      <div className="text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        {pt.label}
                      </div>
                    </th>
                  ))}
                  <th className="py-2 px-2.5 w-[118px] text-right align-top">
                    <div className="text-[11px] font-semibold text-[var(--text-primary)]">Tổng Quota</div>
                    <div className="text-[9.5px] text-[var(--text-muted)] font-normal">Điểm Xanh</div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--bg-hover)]/40 transition-colors">
                    {/* Col 0: AI Identity */}
                    <td className="py-2.5 px-3 align-top">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${row.greenCount >= 7 ? 'bg-[var(--status-ok)]' : 'bg-[var(--status-warn)]'}`} />
                        <span className="font-mono-tech text-[11.5px] font-bold text-[var(--text-primary)] truncate">
                          {row.id}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5 truncate" title={row.title}>
                        {row.platformTag}
                      </div>
                      {density === 'FULL_3ROWS' && (
                        <div className="mt-1.5 space-y-0.5 text-[9.5px] text-[var(--text-muted)] font-mono-tech">
                          <div>1. Đầu mối cơ chế</div>
                          <div>2. File kích hoạt</div>
                          <div>3. Số lượng Quota</div>
                        </div>
                      )}
                    </td>

                    {/* Cols 1..9: Straight Horizontal Line + Dot + 3 Fixed Rows */}
                    {row.points.map((pt, idx) => {
                      const isSel = selectedCell?.rowId === row.id && selectedCell?.pointKey === pt.key;
                      return (
                        <td key={pt.key} className="py-2 px-1 align-top">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCell(isSel ? null : { rowId: row.id, pointKey: pt.key })
                            }
                            className={`w-full text-left rounded-[var(--radius-sm)] border p-1.5 transition-colors cursor-pointer ${cellSurfaceClass(
                              pt.tone,
                              isSel
                            )}`}
                          >
                            {/* Straight horizontal connecting line with dot */}
                            <div className="relative flex items-center justify-center h-5 mb-1">
                              <span
                                aria-hidden="true"
                                className={`absolute top-1/2 -translate-y-1/2 h-[2px] bg-[var(--border-strong)] ${
                                  idx === 0 ? 'left-1/2 -right-2' : idx === 8 ? '-left-2 right-1/2' : '-left-2 -right-2'
                                }`}
                              />
                              <span
                                className={`relative z-10 w-3 h-3 rounded-full border-2 border-[var(--bg-surface)] ${dotClass(
                                  pt.tone
                                )}`}
                              />
                            </div>

                            {density === 'FULL_3ROWS' && (
                              <div className="space-y-0.5 font-mono-tech text-[9.5px] leading-tight">
                                <div
                                  className="font-semibold text-[var(--text-primary)] truncate"
                                  title={pt.mechanism}
                                >
                                  {pt.mechanism}
                                </div>
                                <div
                                  className="text-[var(--text-secondary)] truncate"
                                  title={pt.filePath}
                                >
                                  {pt.filePath}
                                </div>
                                <div className="text-[var(--text-muted)] truncate">{pt.quotaLabel}</div>
                              </div>
                            )}
                          </button>
                        </td>
                      );
                    })}

                    {/* Col 10: Total Quota & Green Score */}
                    <td className="py-2.5 px-2.5 text-right align-top">
                      <div className="font-mono-tech text-[12px] font-bold text-[var(--status-ok)] tabular-nums">
                        {row.totalTokens != null ? `${row.totalTokens} tok` : 'Live 4T'}
                      </div>
                      <div className="font-mono-tech text-[10.5px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                        {row.greenCount}/{row.activeCount} Xanh
                      </div>
                      <div className="mt-1.5 w-full h-1.5 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--status-ok)]"
                          style={{
                            width: `${row.activeCount > 0 ? Math.round((row.greenCount / row.activeCount) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      {row.sourceKind === 'PARENT_CARD' && (
                        <div className="mt-1.5 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() =>
                              void handleTransition(
                                row.id,
                                row.sessionState === 'PAUSED' ? 'ACTIVE' : 'PAUSED'
                              )
                            }
                            className="px-1.5 py-0.5 rounded border border-[var(--border-hairline)] text-[9.5px] font-mono-tech text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
                          >
                            {row.sessionState === 'PAUSED' ? 'Resume' : 'Pause'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Selected Dot Inspector */}
          {activeInspector && (
            <div className="rounded-[var(--radius-card)] border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] p-3 text-[11.5px] space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-tech font-bold text-[var(--text-primary)]">
                  {activeInspector.row.id} · Điểm {activeInspector.pt.order}: {activeInspector.pt.label}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Đóng chi tiết
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 font-mono-tech text-[10.5px]">
                <div>
                  <span className="text-[var(--text-muted)]">Trigger: </span>
                  <span className="text-[var(--data-cyan)]">{activeInspector.pt.trigger}</span>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Policy: </span>
                  <span className="text-[var(--text-primary)]">{activeInspector.pt.policyCode}</span>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">File: </span>
                  <span className="text-[var(--text-secondary)]">{activeInspector.pt.filePath}</span>
                </div>
              </div>
              <div className="text-[11px]">
                <span className="text-[var(--text-muted)]">Vùng mù khai báo: </span>
                <span className="text-[var(--text-primary)]">{activeInspector.pt.blindScope}</span>
              </div>
              {activeInspector.pt.sha256 && (
                <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                  SHA-256: {activeInspector.pt.sha256}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
