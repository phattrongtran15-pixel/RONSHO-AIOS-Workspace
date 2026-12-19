import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Compass, Eye, EyeOff, GitBranch, RefreshCw, ShieldAlert } from 'lucide-react';
import { SimulationModeBanner } from './common/SimulationModeBanner';
import { createSimulatedHygieneStatus, resolveSimulatedHygieneGuide } from '../data/sandboxSimulationData';

interface BinSeedIconProps { eyesClosed?: boolean; status?: 'IDLE' | 'ACTIVE' | 'ALERT'; size?: number; }

export const BinSeedIcon: React.FC<BinSeedIconProps> = ({ eyesClosed = false, status = 'IDLE', size = 18 }) => {
  const stroke = status === 'ALERT' ? '#F85149' : status === 'ACTIVE' ? '#3FB950' : '#FF7A00';
  return (
    <svg width={size} height={size} viewBox='0 0 24 24' fill='none' aria-hidden='true' className='shrink-0'>
      <path d='M12 2.5C7.4 2.5 4.2 6.8 4.2 12.2C4.2 17.6 7.5 21.5 12 21.5C16.5 21.5 19.8 17.6 19.8 12.2C19.8 6.8 16.6 2.5 12 2.5Z' fill='#12161B' stroke={stroke} strokeWidth='1.8' />
      <path d='M12 5.2C9.1 7.6 8.2 10.6 9.1 13.4' stroke='#C9A227' strokeWidth='1.3' strokeLinecap='round' opacity='0.75' />
      {eyesClosed ? (<g stroke='#E6EDF3' strokeWidth='1.6' strokeLinecap='round'><line x1='8' y1='12' x2='10.5' y2='12' /><line x1='13.5' y1='12' x2='16' y2='12' /></g>) : (<g><circle cx='9.4' cy='11.8' r='1.35' fill='#E6EDF3' /><circle cx='14.6' cy='11.8' r='1.35' fill='#E6EDF3' /></g>)}
    </svg>
  );
};

interface BinStatusPayload {
  ok?: boolean;
  bin?: { name?: string; title_vi?: string; title_en?: string };
  pipeline?: Array<{ step_id: string; order: number; title_vi: string; enabled: boolean }>;
  ld_patterns?: Array<{ pattern_id: string; intent_label: string; action_route: string; repeat_count: number; status: string }>;
  docs?: { total_registered?: number; total_actual?: number; orphan_docs?: string[] };
  graph?: { nodes?: Array<{ node_id: string; node_type: string; title: string; status: string }>; edges?: Array<{ edge_id: string; source_id: string; target_id: string; relation_type: string }>; rounds?: Array<{ round_code: string; round_label_vi: string; scope: string; summary?: Record<string, unknown> }>; };
  proposals?: Array<{ proposal_id: string; asset_path: string; risk_color: string; issue_code: string; quality_score: number; status: string; reason_vi: string; }>;
  eyes?: { eyes_closed?: boolean; reason?: string; interval_sec?: number };
  pulses?: Array<{ pulse_id: string; status: string; summary_vi: string; created_at_utc: string }>;
  error?: string;
}

interface BinGuidePayload { ok?: boolean; route?: { mod: string; code: string; title_vi: string; next_vi: string }; ld_pattern?: { pattern_id: string; repeat_count: number; status: string }; }
interface BinGuardianPanelProps { onNavigateModule?: (moduleId: string) => void; }
const MONO = { fontFamily: 'var(--font-mono)' };

const RISK_FILTER_LABELS: Record<'ALL' | 'GREEN' | 'YELLOW' | 'RED', string> = {
  ALL: 'Tất cả',
  GREEN: 'Rủi ro Thấp',
  YELLOW: 'Trung bình',
  RED: 'Rủi ro Cao',
};

const RISK_ROW_LABELS: Record<string, string> = {
  GREEN: 'THẤP',
  YELLOW: 'TRUNG BÌNH',
  RED: 'CAO',
};

export const BinGuardianPanel: React.FC<BinGuardianPanelProps> = ({ onNavigateModule }) => {
  const [data, setData] = useState<BinStatusPayload | null>(null);
  const [isSimulated, setIsSimulated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [guideQuery, setGuideQuery] = useState('kiểm tra tài sản cách ly và đồ thị tri thức');
  const [guideRes, setGuideRes] = useState<BinGuidePayload | null>(null);
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'GREEN' | 'YELLOW' | 'RED'>('ALL');

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 3500);
  };

  const loadStatus = async () => {
    setError(null);
    try {
      const res = await fetch('/api/bin/status', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setData(createSimulatedHygieneStatus());
        setIsSimulated(true);
        return;
      }
      const json = (await res.json()) as BinStatusPayload;
      if (!res.ok || json.ok === false) { setError(json.error || ('HTTP ' + String(res.status))); return; }
      setData(json);
      setIsSimulated(false);
    } catch {
      setData(createSimulatedHygieneStatus());
      setIsSimulated(true);
      setError(null);
    }
  };
  useEffect(() => { void loadStatus(); }, []);

  const applySimulatedAction = (label: string) => {
    const nowIso = new Date().toISOString();
    setData((prev) => {
      const base = prev ?? createSimulatedHygieneStatus();
      if (label === 'eyes') {
        const nextClosed = !Boolean(base.eyes?.eyes_closed);
        flashNotice(nextClosed ? 'Đã tạm dừng chu kỳ quét định kỳ (mô phỏng).' : 'Đã bật lại chu kỳ quét định kỳ 20s (mô phỏng).');
        return {
          ...base,
          eyes: { ...(base.eyes ?? { interval_sec: 20 }), eyes_closed: nextClosed, reason: nextClosed ? 'PAUSED_IN_SANDBOX' : 'SCHEDULED_ACTIVE' },
        };
      }
      if (label === 'story') {
        flashNotice('Đã đồng bộ Tri thức & Đồ thị mô phỏng hoàn tất.');
        return {
          ...base,
          pulses: [
            { pulse_id: `SIM-SYNC-${Date.now()}`, status: 'OK', summary_vi: 'Đồng bộ 4 vòng đồ thị tri thức & liên kết mô-đun hoàn tất.', created_at_utc: nowIso },
            ...(base.pulses ?? []),
          ].slice(0, 6),
        };
      }
      flashNotice('Đã hoàn tất quét dọn dẹp & kiểm kê tài sản (mô phỏng).');
      return {
        ...base,
        pulses: [
          { pulse_id: `SIM-SCAN-${Date.now()}`, status: 'OK', summary_vi: 'Quét định kỳ 2.115 tài sản · phân loại đề xuất theo 3 mức rủi ro.', created_at_utc: nowIso },
          ...(base.pulses ?? []),
        ].slice(0, 6),
      };
    });
  };

  const runAction = async (label: string, routePath: string, body: Record<string, unknown> = {}) => {
    setBusy(label); setError(null);
    try {
      if (isSimulated) {
        await new Promise((resolve) => window.setTimeout(resolve, 160));
        applySimulatedAction(label);
        return;
      }
      const res = await fetch(routePath, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setIsSimulated(true);
        applySimulatedAction(label);
        return;
      }
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok || json.ok === false) setError(String(json.error || ('HTTP ' + String(res.status))));
      else await loadStatus();
    } catch {
      setIsSimulated(true);
      applySimulatedAction(label);
    } finally { setBusy(null); }
  };

  const runGuide = async () => {
    setBusy('guide'); setError(null);
    try {
      if (isSimulated) {
        await new Promise((resolve) => window.setTimeout(resolve, 120));
        const resSim = resolveSimulatedHygieneGuide(guideQuery);
        setGuideRes(resSim);
        flashNotice(`Đã định tuyến nhanh tới ${resSim.route.code} — ${resSim.route.title_vi}`);
        return;
      }
      const res = await fetch('/api/bin/guide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: guideQuery }) });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setIsSimulated(true);
        const resSim = resolveSimulatedHygieneGuide(guideQuery);
        setGuideRes(resSim);
        flashNotice(`Đã định tuyến nhanh tới ${resSim.route.code} — ${resSim.route.title_vi}`);
        return;
      }
      setGuideRes((await res.json()) as BinGuidePayload);
      await loadStatus();
    } catch {
      setIsSimulated(true);
      const resSim = resolveSimulatedHygieneGuide(guideQuery);
      setGuideRes(resSim);
    } finally { setBusy(null); }
  };

  const docs = data?.docs || {};
  const graph = data?.graph || {};
  const proposals = data?.proposals || [];
  const rounds = graph.rounds || [];
  const pipeline = data?.pipeline || [];
  const eyesClosed = Boolean(data?.eyes?.eyes_closed);
  const filteredProposals = riskFilter === 'ALL' ? proposals : proposals.filter((x) => x.risk_color === riskFilter);
  const orphansCount = (docs.orphan_docs || []).length;

  return (
    <div className='space-y-3.5 text-[var(--text-primary)]'>
      {isSimulated && <SimulationModeBanner scopeLabel='Cách ly Tệp & Dọn dẹp Hệ thống (System Hygiene)' />}
      <div className='rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2.5 min-w-0'>
          <BinSeedIcon eyesClosed={eyesClosed} status={error ? 'ALERT' : busy ? 'ACTIVE' : 'IDLE'} size={22} />
          <div className='min-w-0'>
            <div className='font-semibold text-[13.5px] truncate'>Cách ly Tệp &amp; Dọn dẹp Hệ thống (System Hygiene)</div>
            <div className='text-[11px] text-[var(--text-secondary)] truncate' style={MONO}>Tài liệu: {docs.total_registered ?? 0}/{docs.total_actual ?? 0} (Chưa đăng ký: {orphansCount}) · Đồ thị Tri thức: {(graph.nodes || []).length} nút / {(graph.edges || []).length} liên kết · Đề xuất dọn dẹp: {proposals.length}</div>
          </div>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <button type='button' disabled={busy !== null} onClick={() => void runAction('eyes', '/api/bin/eyes', { eyes_closed: !eyesClosed, reason: 'RON_UI_TOGGLE' })} className='h-7 px-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer'>{eyesClosed ? <Eye className='w-3.5 h-3.5 text-amber-400' /> : <EyeOff className='w-3.5 h-3.5 opacity-80' />}<span>{eyesClosed ? 'Bật quét định kỳ' : 'Tạm dừng quét định kỳ'}</span></button>
          <button type='button' disabled={busy !== null} onClick={() => void runAction('story', '/api/bin/story/rebuild')} className='h-7 px-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer'><GitBranch className='w-3.5 h-3.5 text-[var(--accent-kicker)]' /><span>{busy === 'story' ? 'Đang đồng bộ...' : 'Đồng bộ Tri thức & Đồ thị'}</span></button>
          <button type='button' disabled={busy !== null} onClick={() => void runAction('scan', '/api/bin/hygiene/scan')} className='h-7 px-3 rounded-sm bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer'><RefreshCw className={'w-3.5 h-3.5 ' + (busy === 'scan' ? 'animate-spin' : '')} /><span>{busy === 'scan' ? 'Đang quét...' : 'Chạy Quét Dọn dẹp'}</span></button>
        </div>
      </div>
      {notice && (<div role='status' className='rounded-sm border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-[11.5px] text-emerald-300'>{notice}</div>)}
      {error && (<div className='rounded-sm border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11.5px] text-red-400 flex items-center gap-2'><ShieldAlert className='w-4 h-4 shrink-0' /><span>{error}</span></div>)}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-3'>
        <div className='rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2.5'>
          <div className='flex items-center justify-between'><span className='text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent-kicker)]' style={MONO}>Điều hướng Nhanh theo Mục tiêu</span><span className='text-[10.5px] text-[var(--text-muted)]' style={MONO}>{data?.ld_patterns?.length ?? 0} mẫu định tuyến</span></div>
          <div className='flex gap-2'><input value={guideQuery} onChange={(e) => setGuideQuery(e.target.value)} placeholder='Nhập mục tiêu (vd: duyệt việc, giám sát khóa tệp, tài sản, phân tích hội thoại...)' className='flex-1 h-8 px-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12px] text-[var(--text-primary)]' /><button type='button' disabled={busy !== null} onClick={() => void runGuide()} className='h-8 px-3 rounded-sm border border-[var(--accent-primary)]/50 bg-[var(--bg-elevated)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer'><Compass className='w-3.5 h-3.5 text-[var(--accent-kicker)]' /><span>Điều hướng</span></button></div>
          {guideRes?.route && (<div className='rounded-sm border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] p-2.5 flex items-center justify-between gap-2 text-[11.5px]'><div className='min-w-0'><div>Đích đề xuất: <strong className='text-[var(--accent-kicker)]'>{guideRes.route.code}</strong> — {guideRes.route.title_vi}</div><div className='text-[11px] text-[var(--text-secondary)]'>{guideRes.route.next_vi} · Tần suất <strong style={MONO}>{guideRes.ld_pattern?.repeat_count ?? 1}x</strong> ({guideRes.ld_pattern?.status})</div></div>{onNavigateModule && (<button type='button' onClick={() => onNavigateModule(guideRes.route?.mod || 'M08_ARCHITECTURE')} className='h-7 px-2.5 rounded-sm bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer'><span>Mở</span><ArrowUpRight className='w-3.5 h-3.5' /></button>)}</div>)}
          <div className='space-y-1 pt-1'>{pipeline.map((st) => (<div key={st.step_id} className='flex items-center justify-between text-[11px] px-2 py-1 rounded-sm bg-[var(--bg-surface)]'><span><strong className='text-[var(--accent-kicker)] mr-1.5' style={MONO}>{st.order}.</strong>{st.title_vi}</span><span className='text-[10px] text-emerald-400' style={MONO}>{st.enabled ? 'BẬT' : 'TẮT'}</span></div>))}</div>
        </div>
        <div className='rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2.5'>
          <div className='flex items-center justify-between'><span className='text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent-kicker)]' style={MONO}>Chu kỳ Đồng bộ &amp; Giám sát Định kỳ</span><span className='text-[10.5px] text-[var(--text-muted)]' style={MONO}>{eyesClosed ? 'ĐANG TẠM DỪNG' : ('CHU KỲ ' + String(data?.eyes?.interval_sec ?? 20) + 's')}</span></div>
          <div className='space-y-1.5'>{rounds.map((r) => (<div key={r.round_code} className='rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px]'><div className='flex items-center justify-between gap-2'><span className='font-semibold'>{r.round_label_vi}</span><span className='text-[10px] text-[var(--accent-kicker)]' style={MONO}>{r.round_code}</span></div><div className='text-[10.5px] text-[var(--text-secondary)] truncate' style={MONO}>{r.scope} · {JSON.stringify(r.summary || {})}</div></div>))}</div>
        </div>
      </div>
      <div className='rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2.5'>
        <div className='flex flex-wrap items-center justify-between gap-2'><span className='text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent-kicker)]' style={MONO}>Danh sách Đề xuất Dọn dẹp theo Mức Rủi ro ({filteredProposals.length}/{proposals.length})</span><div className='inline-flex gap-1 text-[10.5px]' style={MONO}>{(['ALL', 'GREEN', 'YELLOW', 'RED'] as const).map((col) => (<button key={col} type='button' onClick={() => setRiskFilter(col)} className={'px-2 py-0.5 rounded-sm border cursor-pointer ' + (riskFilter === col ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-bold' : 'border-[var(--border-hairline)] text-[var(--text-secondary)]')}>{RISK_FILTER_LABELS[col]}</button>))}</div></div>
        <div className='max-h-[260px] overflow-auto border border-[var(--border-hairline)] rounded-sm'><table className='w-full text-left border-collapse text-[11.5px]'><thead className='sticky top-0 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[10px] uppercase' style={MONO}><tr><th className='py-2 px-2.5'>Mức rủi ro</th><th className='py-2 px-2.5'>Đường dẫn tài sản</th><th className='py-2 px-2.5'>Mã vấn đề</th><th className='py-2 px-2.5'>Điểm</th><th className='py-2 px-2.5'>Trạng thái</th></tr></thead><tbody className='divide-y divide-[var(--border-hairline)]'>{filteredProposals.slice(0, 25).map((item) => (<tr key={item.proposal_id} className='hover:bg-[var(--bg-hover)]'><td className='py-1.5 px-2.5 font-bold' style={MONO}><span className={item.risk_color === 'RED' ? 'text-red-400' : item.risk_color === 'GREEN' ? 'text-emerald-400' : 'text-amber-400'}>{RISK_ROW_LABELS[item.risk_color] || item.risk_color}</span></td><td className='py-1.5 px-2.5' style={MONO}>{item.asset_path}</td><td className='py-1.5 px-2.5 text-[var(--text-secondary)]' style={MONO}>{item.issue_code}</td><td className='py-1.5 px-2.5' style={MONO}>{item.quality_score}</td><td className='py-1.5 px-2.5' style={MONO}>{item.status}</td></tr>))}{filteredProposals.length === 0 && (<tr><td colSpan={5} className='py-4 text-center text-[var(--text-muted)]'>Không có đề xuất nào trong nhóm lọc hiện tại.</td></tr>)}</tbody></table></div>
      </div>
    </div>
  );
};
