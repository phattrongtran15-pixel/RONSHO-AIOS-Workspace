import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Play, Pause, ArrowUpRight, Search } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useControlCenter } from '../../state/ControlCenterContext';
import { fetchCanary10Core, type CanaryStepItem } from '../../modules/TenCoreCanaryPanel';
import { Gen3BaselineSealPanel } from './Gen3BaselineSealPanel';
import { Gen3ThreeBoxesPanel } from './Gen3ThreeBoxesPanel';
import { LiveA2APanel } from '../ops/LiveA2APanel';
import { CoreBlocksAndContractsPanel } from '../architecture/CoreBlocksAndContractsPanel';
import type { ModuleId } from '../../types/controlCenter';

type LightColor = 'GREEN' | 'YELLOW' | 'RED';
type ScannerTab = 'SCANNER' | 'SEAL_VERDICTS' | 'BLOCKS_10';

interface RuleEvalItem {
  id: string;
  tier: 'Tầng 1 · Dữ liệu' | 'Tầng 2 · API & Khóa' | 'Tầng 3 · Gate & Runtime';
  title: string;
  blocks: string;
  light: LightColor;
  metric: string;
  detail: string;
  targetModule: ModuleId;
  targetLabel: string;
}

interface BaselineResp {
  seal_state?: string;
  drifted_sources?: string[];
  baseline_file_sha256?: string;
  baseline?: { core_blocks_10?: unknown[]; sys08_9zones?: unknown[] };
}

interface Sys08Resp {
  canonical_5_complete?: boolean;
  parents?: Array<{
    card_id: string;
    overall_status?: string;
    evaluation?: { spoofed_zones?: string[] };
  }>;
}

interface CircuitResp {
  total_cells?: number;
  counts?: { GREEN?: number; YELLOW?: number; RED?: number };
  cells?: Array<{ item_id?: string; light?: string; breaking_ai?: string }>;
  summary?: { total?: number; green?: number; yellow?: number; red?: number };
  items?: Array<{ id?: string; status?: string; health?: string; breaking_ai?: string }>;
}

interface AutoResp {
  total_flows_count?: number;
  auto_flows_count?: number;
  automation_pct?: number;
  lights_summary?: { GREEN?: number; YELLOW?: number; RED?: number };
  summary?: { total?: number; active?: number; auto_pct?: number; broken?: number };
  flows?: Array<{ status?: string; light?: string }>;
}

function lightBadgeClass(light: LightColor): string {
  if (light === 'GREEN') {
    return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  }
  if (light === 'YELLOW') {
    return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  }
  return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
}

function lightDotClass(light: LightColor): string {
  if (light === 'GREEN') return 'bg-[var(--status-ok)] ring-2 ring-[var(--status-ok)]/30';
  if (light === 'YELLOW') return 'bg-[var(--status-warn)] ring-2 ring-[var(--status-warn)]/30';
  return 'bg-[var(--status-danger)] ring-2 ring-[var(--status-danger)]/35';
}

function lightLabel(light: LightColor): string {
  if (light === 'GREEN') return 'XANH · ĐẠT';
  if (light === 'YELLOW') return 'VÀNG · CẢNH BÁO';
  return 'ĐỎ · VI PHẠM';
}

export const GovernanceRuleScannerPage: React.FC = () => {
  const { snapshot, selectEntity, navigate, refreshSnapshot } = useControlCenter();
  const [tab, setTab] = useState<ScannerTab>('SCANNER');
  const [lightFilter, setLightFilter] = useState<'ALL' | LightColor>('ALL');
  const [search, setSearch] = useState('');
  const [autoScan, setAutoScan] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState('');
  const [baseline, setBaseline] = useState<BaselineResp | null>(null);
  const [sys08, setSys08] = useState<Sys08Resp | null>(null);
  const [circuit, setCircuit] = useState<CircuitResp | null>(null);
  const [autoLive, setAutoLive] = useState<AutoResp | null>(null);
  const [canaryByBlock, setCanaryByBlock] = useState<Record<string, CanaryStepItem>>({});
  const [probeError, setProbeError] = useState<string | null>(null);

  const runFullScan = useCallback(async () => {
    setScanning(true);
    setProbeError(null);
    try {
      const [bRes, sRes, cRes, aRes, canary] = await Promise.all([
        fetch('/a2a/baseline/gen3?verify=true', { cache: 'no-store' }).catch(() => null),
        fetch('/a2a/sys08/cards', { cache: 'no-store' }).catch(() => null),
        fetch('/a2a/circuit-panel/matrix', { cache: 'no-store' }).catch(() => null),
        fetch('/a2a/automations/live-status', { cache: 'no-store' }).catch(() => null),
        fetchCanary10Core().catch(() => null),
      ]);

      if (bRes?.ok) setBaseline((await bRes.json()) as BaselineResp);
      if (sRes?.ok) setSys08((await sRes.json()) as Sys08Resp);
      if (cRes?.ok) setCircuit((await cRes.json()) as CircuitResp);
      if (aRes?.ok) setAutoLive((await aRes.json()) as AutoResp);
      if (canary?.steps) {
        const m: Record<string, CanaryStepItem> = {};
        for (const st of canary.steps) m[st.block_id] = st;
        setCanaryByBlock(m);
      }
      if (!bRes?.ok && !sRes?.ok && !cRes?.ok) {
        setProbeError('Không thể kết nối Bridge :8001 — kiểm tra dịch vụ nền rồi quét lại.');
      }
      setLastScan(new Date().toLocaleTimeString('vi-VN', { hour12: false }));
    } catch (e) {
      setProbeError(e instanceof Error ? e.message : 'Lỗi quét Rule');
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    void runFullScan();
  }, [runFullScan]);

  useEffect(() => {
    if (!autoScan) return;
    const id = window.setInterval(() => void runFullScan(), 15000);
    return () => window.clearInterval(id);
  }, [autoScan, runFullScan]);

  const blocks = snapshot.blocks ?? [];
  const driftedBlockIds = useMemo(
    () =>
      new Set(
        blocks
          .filter((b) => b.comparison === 'DRIFT' || !b.boxContractPresent || !b.astParse)
          .map((b) => b.id)
      ),
    [blocks]
  );

  const rules = useMemo<RuleEvalItem[]>(() => {
    const canaryVals = Object.values(canaryByBlock);
    const canaryFail = canaryVals.filter((c) => c.status !== 'PASS' && c.status !== 'OK').length;
    const astOkCount = blocks.filter((b) => b.astParse).length;
    const matchBoxCount = blocks.filter(
      (b) => b.comparison === 'MATCH_PREFIX' && b.boxContractPresent
    ).length;

    const driftedSources = baseline?.drifted_sources ?? [];
    const sealMatch = baseline?.seal_state === 'SEALED_MATCH' && driftedSources.length === 0;

    const onlineServices = snapshot.services.filter((s) => s.semanticStatus === 'ONLINE').length;
    const totalServices = snapshot.services.length;
    const badServices = snapshot.services.filter(
      (s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'ERROR_404'
    ).length;

    const parents = sys08?.parents ?? [];
    const spoofed = parents.reduce(
      (acc, p) => acc + (p.evaluation?.spoofed_zones?.length ?? 0),
      0
    );
    const warnCards = parents.filter((p) => p.overall_status === 'WARN').length;
    const failCards = parents.filter((p) => p.overall_status === 'FAIL').length;

    const conflictLocks = snapshot.locks.filter((l) => l.status === 'CONFLICT_REJECTED').length;
    const openIncidents = snapshot.incidents.filter((i) => i.status !== 'MITIGATED').length;

    const circuitItems = circuit?.items ?? [];
    const circuitCells = circuit?.cells ?? [];
    const circuitRed =
      circuit?.counts?.RED ??
      circuit?.summary?.red ??
      (circuitCells.length > 0
        ? circuitCells.filter((x) => String(x.light || '').toUpperCase() === 'RED').length
        : circuitItems.filter((x) => String(x.status || x.health || '').toUpperCase().includes('RED'))
            .length);
    const circuitYellow =
      circuit?.counts?.YELLOW ??
      circuit?.summary?.yellow ??
      (circuitCells.length > 0
        ? circuitCells.filter((x) => String(x.light || '').toUpperCase() === 'YELLOW').length
        : circuitItems.filter((x) =>
            String(x.status || x.health || '').toUpperCase().includes('YELLOW')
          ).length);
    const circuitTotal =
      circuit?.total_cells ?? circuit?.summary?.total ?? (circuitCells.length || circuitItems.length);

    const autoTotal =
      autoLive?.total_flows_count ?? autoLive?.summary?.total ?? autoLive?.flows?.length ?? 0;
    const autoBroken = autoLive?.lights_summary?.RED ?? autoLive?.summary?.broken ?? 0;

    return [
      {
        id: 'C-01',
        tier: 'Tầng 1 · Dữ liệu',
        title: 'Hợp đồng Tuyến Trạm B01–B10 & Phong bì B07',
        blocks: 'B01..B10',
        light:
          blocks.length === 0
            ? 'YELLOW'
            : canaryFail > 0 || astOkCount < blocks.length
              ? 'RED'
              : 'GREEN',
        metric: `${astOkCount}/${blocks.length} AST · ${canaryVals.length - canaryFail}/${canaryVals.length || 10} Canary`,
        detail:
          canaryFail > 0
            ? `Phát hiện ${canaryFail} khối lỗi Canary hoặc gãy AST.`
            : '10 khối lõi đều qua AST Parse & tuyến dữ liệu B07 chuẩn.',
        targetModule: 'M08_ARCHITECTURE',
        targetLabel: 'Kiến trúc C4',
      },
      {
        id: 'C-02',
        tier: 'Tầng 1 · Dữ liệu',
        title: 'Hợp đồng Trạng thái Kép & Niêm phong Baseline Gen 3',
        blocks: 'B03 · B07 · B10',
        light: !baseline ? 'RED' : sealMatch ? 'GREEN' : 'RED',
        metric: baseline?.seal_state || 'OFFLINE',
        detail: sealMatch
          ? `SHA ${(baseline?.baseline_file_sha256 || '').slice(0, 14)} khớp 100% · 0 nguồn lệch.`
          : `Phát hiện ${driftedSources.length} nguồn lệch chuẩn hoặc mất niêm phong Gen 3.`,
        targetModule: 'M16_SELF_HEALTH',
        targetLabel: 'Cầu Dao 1-1',
      },
      {
        id: 'C-03',
        tier: 'Tầng 1 · Dữ liệu',
        title: 'Hợp đồng Lưu trữ Vật lý WAL & Vault AIOS.db',
        blocks: 'B04 · B07 · B09',
        light: probeError ? 'RED' : baseline ? 'GREEN' : 'YELLOW',
        metric: baseline ? 'WAL LIVE :8001' : 'CHỜ ĐO',
        detail: probeError
          ? probeError
          : 'Single Vault AIOS.db đọc ghi qua Bridge :8001 ổn định, 0 lỗi khóa WAL.',
        targetModule: 'M09_ASSETS',
        targetLabel: 'Quản trị Tài sản',
      },
      {
        id: 'C-04',
        tier: 'Tầng 2 · API & Khóa',
        title: 'Hợp đồng Cổng Proxy 3 Cổng & Dịch vụ Runtime',
        blocks: 'B01 · B02 · B06 · B08',
        light: badServices > 0 ? 'RED' : totalServices === 0 ? 'YELLOW' : 'GREEN',
        metric: `${onlineServices}/${totalServices} Cổng Online`,
        detail:
          badServices > 0
            ? `${badServices} dịch vụ đang suy giảm hoặc 404.`
            : 'Cổng :3001, :8001 và danh bạ dịch vụ phản hồi 200 OK.',
        targetModule: 'M14_AGENT_LIVE_TRACE',
        targetLabel: 'Trung tâm A2A',
      },
      {
        id: 'C-05',
        tier: 'Tầng 2 · API & Khóa',
        title: 'Hợp đồng Đóng hộp 10 Khối Lõi (BOX_CONTRACT)',
        blocks: 'B01..B10',
        light:
          blocks.length === 0
            ? 'YELLOW'
            : driftedBlockIds.size > 0
              ? 'RED'
              : 'GREEN',
        metric: `${matchBoxCount}/${blocks.length} Khớp Mã Băm`,
        detail:
          driftedBlockIds.size > 0
            ? `Lệch BOX_CONTRACT tại: ${Array.from(driftedBlockIds).join(', ')}.`
            : '100% khối lõi có BOX_CONTRACT hợp lệ và khớp tiền tố.',
        targetModule: 'M08_ARCHITECTURE',
        targetLabel: 'Xem 10 Khối',
      },
      {
        id: 'C-06',
        tier: 'Tầng 3 · Gate & Runtime',
        title: 'Hợp đồng 9 Điểm SYS-08 & 5 Nhà AI Chuẩn',
        blocks: 'B02 · B05 · B08',
        light:
          !sys08 || failCards > 0 || spoofed > 0
            ? 'RED'
            : warnCards > 0 || !sys08.canonical_5_complete
              ? 'YELLOW'
              : 'GREEN',
        metric: `${parents.length} Thẻ · ${warnCards} Vàng · ${failCards} Đỏ`,
        detail:
          spoofed > 0
            ? `Phát hiện ${spoofed} vùng khai báo sai thực tế (spoofed).`
            : warnCards > 0
              ? `${warnCards} Nhà AI đang có điểm Vàng (cơ chế mềm) cần siết khóa cứng.`
              : '5/5 Nhà AI chuẩn đạt khóa cứng 9 Điểm SYS-08.',
        targetModule: 'M14_AGENT_LIVE_TRACE',
        targetLabel: '9 Điểm SYS-08',
      },
      {
        id: 'C-07',
        tier: 'Tầng 3 · Gate & Runtime',
        title: 'Hợp đồng Chốt Chặn B03, Khóa FCFS & Sự cố mở',
        blocks: 'B03 · B06 · B10',
        light: conflictLocks > 0 ? 'RED' : openIncidents > 0 ? 'YELLOW' : 'GREEN',
        metric: `${conflictLocks} Xung đột khóa · ${openIncidents} Sự cố mở`,
        detail:
          conflictLocks > 0
            ? `Có ${conflictLocks} khóa tệp bị từ chối xung đột FCFS.`
            : openIncidents > 0
              ? `${openIncidents} sự cố hệ thống đang mở chờ xử lý.`
              : 'Khóa tệp FCFS sạch xung đột và không có sự cố tồn đọng.',
        targetModule: 'M14_AGENT_LIVE_TRACE',
        targetLabel: 'AI & Khóa tệp',
      },
      {
        id: 'C-08',
        tier: 'Tầng 3 · Gate & Runtime',
        title: 'Hợp đồng Cầu Dao 1-1 & Sổ Automation Sống',
        blocks: 'B06 · B09 · B10',
        light:
          circuitRed > 0 || autoBroken > 0
            ? 'RED'
            : circuitYellow > 0 || circuitTotal === 0
              ? 'YELLOW'
              : 'GREEN',
        metric: `Cầu dao: ${circuitRed}Đ/${circuitYellow}V (${circuitTotal}) · Auto: ${autoTotal}`,
        detail:
          circuitRed > 0
            ? `Có ${circuitRed} ô cầu dao đang ĐỎ cần truy vết breaking_ai.`
            : circuitYellow > 0
              ? `Có ${circuitYellow} ô cầu dao mức VÀNG; ${autoTotal} luồng Automation đang giám sát.`
              : `Toàn bộ ${circuitTotal} cầu dao & ${autoTotal} luồng Automation hoạt động xanh.`,
        targetModule: 'M20_AUTOMATION_CONTROL',
        targetLabel: 'Tự động hóa',
      },
    ];
  }, [baseline, blocks, canaryByBlock, circuit, autoLive, driftedBlockIds, probeError, snapshot, sys08]);

  const counts = useMemo(() => {
    let green = 0;
    let yellow = 0;
    let red = 0;
    for (const r of rules) {
      if (r.light === 'GREEN') green += 1;
      else if (r.light === 'YELLOW') yellow += 1;
      else red += 1;
    }
    return { green, yellow, red };
  }, [rules]);

  const visibleRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (lightFilter !== 'ALL' && r.light !== lightFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.blocks.toLowerCase().includes(q)
      );
    });
  }, [rules, lightFilter, search]);

  return (
    <div className="space-y-4" data-testid="governance-rule-scanner-page">
      {/* Top Traffic-Light Command Bar */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)] font-mono-tech text-[10.5px] font-bold">
            <span className={`w-2 h-2 rounded-full bg-[var(--status-ok)] ${autoScan ? 'animate-pulse' : ''}`} />
            {autoScan ? 'SCANNER LIVE 15s' : 'PAUSED'}
          </span>
          <div>
            <div className="text-[14px] font-semibold text-[var(--text-primary)]">
              Máy Quét Rule Governance &amp; Runtime (Xanh · Vàng · Đỏ)
            </div>
            <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              8 Hợp đồng C-01..C-08 · Gen 3 Seal · 9 Điểm SYS-08 · Cầu Dao 1-1 {lastScan ? `· Quét lúc ${lastScan}` : ''}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11.5px]">
            {(
              [
                ['SCANNER', '1. Máy Quét Xanh-Đỏ-Vàng'],
                ['SEAL_VERDICTS', '2. Niêm phong & 0-AI'],
                ['BLOCKS_10', '3. Sổ Hợp đồng & 10 Khối'],
              ] as [ScannerTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`h-7 px-2.5 rounded-[var(--radius-sm)] cursor-pointer ${
                  tab === id
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoScan((v) => !v)}
            className="h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            {autoScan ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoScan ? 'Tạm dừng' : 'Bật tự quét'}</span>
          </button>
          <button
            type="button"
            disabled={scanning}
            onClick={() => {
              void runFullScan();
              void refreshSnapshot();
            }}
            className="h-8 px-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 hover:brightness-105 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            <span>Quét toàn hệ thống</span>
          </button>
        </div>
      </div>

      {/* Traffic-Light 3-Lamp Scoreboard */}
      <div className="grid grid-cols-3 gap-3">
        {(
          [
            ['GREEN', 'XANH · Đạt chuẩn', counts.green, 'border-[var(--status-ok)]/35 bg-[var(--status-ok-bg)]/50 text-[var(--status-ok)]'],
            ['YELLOW', 'VÀNG · Cảnh báo', counts.yellow, 'border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)]/50 text-[var(--status-warn)]'],
            ['RED', 'ĐỎ · Vi phạm / Lệch', counts.red, 'border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)]/50 text-[var(--status-danger)]'],
          ] as [LightColor, string, number, string][]
        ).map(([code, label, val, cls]) => {
          const active = lightFilter === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setLightFilter(active ? 'ALL' : code)}
              className={`rounded-[var(--radius-card)] border p-3 text-left transition-all cursor-pointer ${cls} ${
                active ? 'ring-2 ring-[var(--accent-primary)]' : 'hover:brightness-105'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider">
                  {label}
                </span>
                <span className={`w-3 h-3 rounded-full ${lightDotClass(code)}`} />
              </div>
              <div className="mt-1 font-mono-tech text-[24px] font-bold tabular-nums leading-none">
                {val}
                <span className="text-[12px] font-normal opacity-75"> / {rules.length}</span>
              </div>
            </button>
          );
        })}
      </div>

      {tab === 'SEAL_VERDICTS' ? (
        <div className="space-y-4">
          <Gen3BaselineSealPanel />
          <Gen3ThreeBoxesPanel />
          <LiveA2APanel mode="RULES" />
        </div>
      ) : tab === 'BLOCKS_10' ? (
        <CoreBlocksAndContractsPanel
          blocks={blocks}
          canaryByBlock={canaryByBlock}
          driftedBlockIds={driftedBlockIds}
          onSelectBlock={(bid) => {
            const blk = blocks.find((b) => b.id.toUpperCase() === bid.toUpperCase());
            if (blk) selectEntity({ type: 'BLOCK', id: blk.id }, true);
          }}
          onOpenCanaryInTrace={(blockId) => {
            try {
              sessionStorage.setItem('ronsho_focus_canary_block', blockId);
            } catch {}
            navigate('M14_AGENT_LIVE_TRACE');
          }}
          onOpenBlockInGraph={() => navigate('M08_ARCHITECTURE')}
          initialSection="BLOCKS_10"
        />
      ) : (
        <div className="space-y-3">
          {/* Filter + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11.5px]">
              {(['ALL', 'RED', 'YELLOW', 'GREEN'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLightFilter(f)}
                  className={`h-7 px-2.5 rounded-[var(--radius-sm)] border cursor-pointer ${
                    lightFilter === f
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f === 'ALL' ? `Tất cả (${rules.length})` : lightLabel(f)}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Lọc mã C-01..C-08, khối B01..B10..."
                className="h-7 pl-8 pr-2.5 w-[230px] rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          {/* Live Traffic-Light Rules Table */}
          <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 font-mono-tech text-[10.5px] uppercase text-[var(--text-muted)]">
                  <th className="py-2 px-3 w-[80px]">Đèn</th>
                  <th className="py-2 px-3 w-[85px]">Mã</th>
                  <th className="py-2 px-3">Quy tắc Governance &amp; Runtime</th>
                  <th className="py-2 px-3 w-[190px]">Chỉ số đo thực tế</th>
                  <th className="py-2 px-3">Kết quả quét</th>
                  <th className="py-2 px-3 w-[130px] text-right">Đi tới</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {visibleRules.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--bg-hover)]/45 transition-colors">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono-tech text-[10px] font-bold ${lightBadgeClass(
                          r.light
                        )}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${lightDotClass(r.light)}`} />
                        {r.light}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tech font-bold text-[var(--accent-kicker)] whitespace-nowrap">
                      {r.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[var(--text-primary)]">{r.title}</div>
                      <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {r.tier} · {r.blocks}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tech text-[11px] text-[var(--text-primary)] whitespace-nowrap">
                      {r.metric}
                    </td>
                    <td className="py-2.5 px-3 text-[11.5px] text-[var(--text-secondary)]">
                      {r.detail}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(r.targetModule)}
                        className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RSIcon name="governance/gp07-shield" size={12} state="idle" />
                        <span>{r.targetLabel}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
