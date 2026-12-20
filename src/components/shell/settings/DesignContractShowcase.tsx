import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Database, GitMerge, Layers, Monitor, ShieldCheck, Smartphone } from 'lucide-react';
import {
  DESIGN_BAN_RULES,
  FIVE_V01_AUDIT_POINTS,
  LIVE_CSS_TOKEN_SPECS,
  RON_AIOS_BRAND_TITLE,
  RON_AIOS_DESIGN_VERSION,
  SETTINGS_SCOPE_PRECEDENCE,
  THIRTEEN_ACCEPTANCE_CASES,
  THREE_DOMAIN_CONCEPT_MAP,
  buildAiContractCopyText,
} from '../../../config/designContractSpec';
import {
  ACTIVE_AI_FLEET_CONTRACT,
  EIGHT_CANONICAL_CONTRACTS,
  INHERITED_DESIGN_CONTRACTS,
  type ContractTierId,
} from '../../../config/systemContractsCatalogV4';
import { useSettings } from '../../../state/SettingsContext';
import { DesignGatePanel } from './DesignGatePanel';
import { PANEL_BUTTON_CLASS, PANEL_INPUT_CLASS, PANEL_PRIMARY_BUTTON_CLASS } from './SettingsPanelFrame';

const TIER_TABS: Array<{ id: 'ALL' | ContractTierId; label: string }> = [
  { id: 'ALL', label: 'Tất cả (8)' },
  { id: 'TIER_1_DATA_FORMULA_STORAGE', label: 'Tầng 1 · Dữ liệu, Công thức & Đệm (3)' },
  { id: 'TIER_2_API_AUTHORITY_ISOLATION', label: 'Tầng 2 · API, GP-07 & Đóng hộp (2)' },
  { id: 'TIER_3_TOKENS_CHARTS_ACCEPTANCE', label: 'Tầng 3 · Token, Biểu đồ & Gate (3)' },
];

export const DesignContractShowcase: React.FC = () => {
  const { settings, resolvedTheme } = useSettings();
  const [liveValues, setLiveValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [tierFilter, setTierFilter] = useState<'ALL' | ContractTierId>('ALL');
  const [sampleInput, setSampleInput] = useState('WRK-01a2903c · KILO_EXEC GP-07 · tabular-nums 100%');

  const readLiveTokens = useCallback(() => {
    if (typeof window === 'undefined') return;
    const style = window.getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const item of LIVE_CSS_TOKEN_SPECS) {
      next[item.cssVar] = style.getPropertyValue(item.cssVar).trim() || '—';
    }
    setLiveValues(next);
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(readLiveTokens);
    return () => window.cancelAnimationFrame(raf);
  }, [readLiveTokens, resolvedTheme, settings.palette, settings.fontSizeScale, settings.layoutDensity]);

  const handleCopyContract = async () => {
    try {
      await navigator.clipboard?.writeText(buildAiContractCopyText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const filteredContracts = EIGHT_CANONICAL_CONTRACTS.filter((c) => tierFilter === 'ALL' || c.tier === tierFilter);

  return (
    <section data-testid="settings-panel-design-contract" className="p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4 min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
        <div className="space-y-1 min-w-0">
          <div className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--accent-kicker)] flex items-center gap-1.5 flex-wrap">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>SYSTEM & DESIGN CONTRACT SSOT · {RON_AIOS_DESIGN_VERSION}</span>
          </div>
          <h5 className="text-[14.5px] font-bold text-[var(--text-primary)] break-words">{RON_AIOS_BRAND_TITLE}</h5>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Nguồn chuẩn đồng bộ 8 Hợp đồng 3 Tầng (C-01..C-08), 4 Cụm Hợp đồng Kế thừa (INH-01..04), Đội hình AI Sống và 13 Ca Nghiệm thu.
          </p>
        </div>
        <button type="button" data-testid="copy-ai-contract-btn" onClick={() => void handleCopyContract()} className={PANEL_PRIMARY_BUTTON_CLASS}>
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Đã sao chép Hợp đồng v4.1' : 'Sao chép Contract cho AI'}</span>
        </button>
      </header>

      <div className="space-y-2.5" data-testid="eight-canonical-contracts-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--text-primary)] inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>1. Bộ 8 Hợp đồng Vận hành & Thiết kế 3 Tầng (B01–B10 → B07 → Giao diện)</span>
          </span>
          <div className="flex flex-wrap gap-1">
            {TIER_TABS.map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTierFilter(tb.id)}
                className={`h-7 px-2.5 font-mono-tech text-[10.5px] border cursor-pointer ${
                  tierFilter === tb.id
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-bold'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {filteredContracts.map((c) => (
            <div key={c.id} className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-1.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">{c.id} · {c.tierLabelVi}</span>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">{c.ownerBlocks.join(' · ')}</span>
              </div>
              <div className="text-[12.5px] font-bold text-[var(--text-primary)]">{c.titleVi}</div>
              <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Cơ chế & B07:</strong> {c.transportMechanism}</div>
              <div className="text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">Trạng thái & Lưu trữ:</strong> {c.stateAndFormulaRules[0]} · {c.persistenceAndCacheRules[0]}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]" data-testid="inherited-design-contracts-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--text-primary)] inline-flex items-center gap-1.5">
            <GitMerge className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>2. 4 Cụm Hợp đồng Kế thừa Liên Phiên & Đội hình AI Thực chiến ({ACTIVE_AI_FLEET_CONTRACT.policyId})</span>
          </span>
          <span className="font-mono-tech text-[10.5px] text-[var(--status-ok)]">
            GP-07 Primary: {ACTIVE_AI_FLEET_CONTRACT.primaryFreeVerifier} · Fallback: {ACTIVE_AI_FLEET_CONTRACT.secondaryFallbackVerifier} · Claude: OFF (0 ghế)
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {INHERITED_DESIGN_CONTRACTS.map((ic) => (
            <div key={ic.clusterId} className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-1.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                <span className="font-bold text-[var(--accent-kicker)]">{ic.clusterId} · {ic.code}</span>
                <span className="text-[var(--text-muted)] truncate">{ic.verificationGate}</span>
              </div>
              <div className="text-[12.5px] font-bold text-[var(--text-primary)]">{ic.titleVi}</div>
              <ul className="list-disc pl-4 space-y-0.5 text-[var(--text-secondary)]">
                {ic.rulesVi.map((r) => (<li key={r}>{r}</li>))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--text-primary)]">
            3. Tokens sống từ CSS Variables ({resolvedTheme.toUpperCase()} · {settings.palette})
          </span>
          <button type="button" onClick={readLiveTokens} className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)] underline cursor-pointer">Đọc lại biến CSS</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2" data-testid="design-contract-live-tokens">
          {LIVE_CSS_TOKEN_SPECS.map((tok) => (
            <div key={tok.cssVar} className="p-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 shrink-0 border border-[var(--border-strong)]" style={{ backgroundColor: `var(${tok.cssVar})` }} aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-mono-tech text-[10.5px] font-semibold text-[var(--text-primary)] truncate">{tok.cssVar}</div>
                <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                  {liveValues[tok.cssVar] || (resolvedTheme === 'dark' ? tok.expectedDark : tok.expectedLight)} · {tok.roleVi}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="font-mono-tech text-[11px] font-bold uppercase text-[var(--text-primary)]">4. Mẫu linh kiện chuẩn, Bản đồ 3 Miền & Thứ tự Ưu tiên MR-02</div>
        <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={PANEL_PRIMARY_BUTTON_CLASS}>Hành động chính</button>
              <button type="button" className={PANEL_BUTTON_CLASS}>Nút thứ cấp</button>
              <span className="px-2 py-1 font-mono-tech text-[10.5px] font-bold border border-[var(--status-ok)] text-[var(--status-ok)]">LIVE</span>
              <span className="px-2 py-1 font-mono-tech text-[10.5px] font-bold border border-[var(--status-warn)] text-[var(--status-warn)]">STALE</span>
              <span className="px-2 py-1 font-mono-tech text-[10.5px] font-bold border border-[var(--status-unknown)] text-[var(--text-muted)]">NO_DATA (—)</span>
              <span className="px-2 py-1 font-mono-tech text-[10.5px] font-bold border border-[var(--status-danger)] text-[var(--status-danger)]">QUERY_ERROR</span>
            </div>
            <div className="flex items-center gap-2 font-mono-tech text-[10.5px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--border-hairline)]"><Monitor className="w-3 h-3 text-[var(--accent-kicker)]" /> 1440×900</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--border-hairline)]"><Smartphone className="w-3 h-3 text-[var(--accent-kicker)]" /> 390×844 (44px)</span>
            </div>
          </div>
          <input type="text" value={sampleInput} onChange={(e) => setSampleInput(e.target.value)} aria-label="Mẫu ô nhập chuẩn JetBrains Mono" className={PANEL_INPUT_CLASS} />
          <div className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)]"><Layers className="w-3 h-3 inline mr-1" />MR-02 Scope Precedence: {SETTINGS_SCOPE_PRECEDENCE.join(' > ')}</div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11.5px] text-[var(--text-secondary)] list-disc pl-4">
            {DESIGN_BAN_RULES.map((rule) => (<li key={rule}>{rule}</li>))}
          </ul>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
            {THREE_DOMAIN_CONCEPT_MAP.map((d) => (
              <div key={d.code} className="p-2.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1">
                <div className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">{d.code}</div>
                <div className="text-[12px] font-bold text-[var(--text-primary)]">{d.name}</div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-snug">{d.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="font-mono-tech text-[11px] font-bold uppercase text-[var(--text-primary)]">5. 5 Điểm rà soát & 13 Ca Nghiệm thu Hợp đồng (RONSHO_FEATURE_TEST_CONTRACT_V1)</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {FIVE_V01_AUDIT_POINTS.map((a) => (
            <div key={a.id} className="px-2.5 py-1.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]">
              <span className="font-mono-tech font-bold text-[var(--accent-kicker)] mr-1.5">{a.id} · {a.title}:</span>
              <span className="text-[var(--text-secondary)]">{a.rule}</span>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto border border-[var(--border-hairline)]">
          <table className="w-full text-left border-collapse text-[11.5px]" data-testid="design-contract-13-cases-table">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
              <tr><th className="py-1.5 px-2.5">Mã</th><th className="py-1.5 px-2.5">Ca kiểm thử</th><th className="py-1.5 px-2.5">Kỳ vọng nghiệm thu Fail-Closed</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              {THIRTEEN_ACCEPTANCE_CASES.map((tc) => (
                <tr key={tc.id}>
                  <td className="py-1.5 px-2.5 font-mono-tech font-bold text-[var(--accent-kicker)] whitespace-nowrap">{tc.id}</td>
                  <td className="py-1.5 px-2.5 font-semibold text-[var(--text-primary)] whitespace-nowrap">{tc.name}</td>
                  <td className="py-1.5 px-2.5 text-[var(--text-secondary)]">{tc.expected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <DesignGatePanel />
    </section>
  );
};
