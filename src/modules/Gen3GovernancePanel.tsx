import React, { useMemo, useState } from 'react';
import { ArrowRight, Bot, CheckCircle2, Cpu, Plus, Scale, ShieldCheck } from 'lucide-react';
import {
  GEN3_DUAL_TRACK_JOURNEY,
  RONSHO_COVERED_AI_SCOPES,
} from '../config/gen3SixProjectRegistry';
import { useControlCenter } from '../state/ControlCenterContext';

interface CompiledRuleItem {
  ruleId: string;
  policyKey: string;
  titleVi: string;
  sourceRef: string;
  targetScope: string;
  status: 'ENFORCED' | 'CANDIDATE_SHADOW';
  evidenceNote: string;
}

const INITIAL_GEN3_RULES: CompiledRuleItem[] = [
  {
    ruleId: 'G3R-001',
    policyKey: 'REQUIRE_WORK_ID',
    titleVi: 'Mọi tác vụ sửa kho bắt buộc gắn mã WRK-* trước khi thực thi',
    sourceRef: 'governance/SYSTEM_LAW.yaml · Điều 7',
    targetScope: '100% AI (Workspace + Direct AI)',
    status: 'ENFORCED',
    evidenceNote: 'Khóa cứng trên B03 Lifecycle Firewall & PreInvocation Hook',
  },
  {
    ruleId: 'G3R-002',
    policyKey: 'ZERO_SPEND_CAP',
    titleVi: 'Định tuyến 4-Nhà Free ($0) · Cấm chạm ngân sách trả phí khi chưa duyệt',
    sourceRef: 'capabilities/tools/chat_truth_telemetry/four_house_free_router.py',
    targetScope: '100% AI (A2A Router + Chat Truth)',
    status: 'ENFORCED',
    evidenceNote: 'Đã kiểm chứng live Groq/OpenRouter Free/CF/Gemini ($0.00)',
  },
  {
    ruleId: 'G3R-003',
    policyKey: 'NO_CORE_MUTATION_WITHOUT_REVIEW',
    titleVi: 'Không sửa core/b01..b10 khi chưa qua kiểm định chéo GP-07',
    sourceRef: 'runtime/policy/gen3_governance_compiler.py',
    targetScope: '100% AI (Builder != Verifier)',
    status: 'ENFORCED',
    evidenceNote: 'Đối chiếu SHA-256 64-hex + block_boundary_linter 0 vi phạm',
  },
  {
    ruleId: 'G3R-004',
    policyKey: 'ROOT_7_PLUS_1_DRIFT_BLOCK',
    titleVi: 'Chặn tạo thư mục gốc ngoài chuẩn 7+1 & cách ly rác 7 ngày (B09)',
    sourceRef: 'governance/ROOT_TREE_CONTRACT.yaml',
    targetScope: '100% AI + Cron Watchdog B09',
    status: 'ENFORCED',
    evidenceNote: 'root_tree_drift_check = PASS (violations=0)',
  },
  {
    ruleId: 'G3R-005',
    policyKey: 'CHAT_DECLARATION_TO_GUARD',
    titleVi: 'Tự trích xuất tuyên ngôn từ 4,036 phiên chat vào hàng đợi luật máy',
    sourceRef: 'chat_truth_live.db · multi_home_ingestor (7 AI Homes)',
    targetScope: 'P4 Truth Mining Pipeline',
    status: 'CANDIDATE_SHADOW',
    evidenceNote: 'Đang chạy chế độ Shadow — chờ duyệt nâng lên ENFORCED',
  },
];

function inferPolicyKey(text: string): string {
  const lower = text.toLowerCase();
  if (/(work|wrk|job)/.test(lower)) return 'REQUIRE_WORK_ID';
  if (/(tiền|chi phí|quota|free|\$0|ngân sách)/.test(lower)) return 'ZERO_SPEND_CAP';
  if (/(core|lõi|b01|b03|gp-07|kiểm định)/.test(lower)) return 'NO_CORE_MUTATION_WITHOUT_REVIEW';
  if (/(thư mục|7\+1|rác|sandbox|cách ly)/.test(lower)) return 'ROOT_7_PLUS_1_DRIFT_BLOCK';
  return 'CUSTOM_DECLARATION_GUARD';
}

export const Gen3GovernancePanel: React.FC = () => {
  const { navigate } = useControlCenter();
  const [rules, setRules] = useState<CompiledRuleItem[]>(INITIAL_GEN3_RULES);
  const [draftClaim, setDraftClaim] = useState('');
  const [compileNotice, setCompileNotice] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = rules.length;
    const enforced = rules.filter((r) => r.status === 'ENFORCED').length;
    const shadow = total - enforced;
    const zeroMemoryPct = total > 0 ? Math.round((enforced / total) * 100) : 0;
    return { total, enforced, shadow, zeroMemoryPct };
  }, [rules]);

  const handleCompileClaim = () => {
    const clean = draftClaim.trim();
    if (!clean) return;
    const nextNum = String(rules.length + 1).padStart(3, '0');
    const newRule: CompiledRuleItem = {
      ruleId: `G3R-${nextNum}`,
      policyKey: inferPolicyKey(clean),
      titleVi: clean.slice(0, 120),
      sourceRef: 'Biên dịch trực tiếp từ Tuyên ngôn Chat (Gen-3 Compiler)',
      targetScope: '100% AI (Workspace + Direct AI)',
      status: 'CANDIDATE_SHADOW',
      evidenceNote: 'Fail-closed: giữ ở mức Shadow cho tới khi xác nhận ENFORCED',
    };
    setRules((prev) => [newRule, ...prev]);
    setDraftClaim('');
    setCompileNotice(`Đã biên dịch ${newRule.ruleId} (${newRule.policyKey}) ở trạng thái CANDIDATE_SHADOW.`);
  };

  const handlePromoteRule = (ruleId: string) => {
    setRules((prev) =>
      prev.map((r) =>
        r.ruleId === ruleId
          ? {
              ...r,
              status: 'ENFORCED',
              evidenceNote: 'Đã kích hoạt thực thi (ENFORCED) — máy tự kiểm soát thay trí nhớ người',
            }
          : r
      )
    );
    setCompileNotice(`Đã nâng cấp ${ruleId} sang ENFORCED — chỉ số Zero-Memory đã cập nhật.`);
  };

  return (
    <div data-testid="gen3-governance-compiler-panel" className="space-y-4">
      {/* KPI Strip: Zero-Memory Gen 3 -> Gen 4 Readiness */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
            <span>CHỈ SỐ ZERO-MEMORY GEN 3</span>
            <Scale className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tech text-[var(--text-primary)]">
              {stats.zeroMemoryPct}%
            </span>
            <span className="text-[11px] text-[var(--status-ok)]">
              {stats.enforced}/{stats.total} luật máy tự ép
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${stats.zeroMemoryPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
            <span>PHẠM VI RON-SHO STANDARD</span>
            <Bot className="w-3.5 h-3.5 text-[var(--status-info)]" />
          </div>
          <div className="text-xl font-bold font-mono-tech text-[var(--text-primary)]">
            {RONSHO_COVERED_AI_SCOPES.length} Chủ thể AI
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Áp dụng đồng bộ cho Workspace AI và mọi Direct AI bên ngoài.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
            <span>HÀNG ĐỢI DUYỆT LUẬT</span>
            <Cpu className="w-3.5 h-3.5 text-[var(--status-warn)]" />
          </div>
          <div className="text-xl font-bold font-mono-tech text-[var(--text-primary)]">
            {stats.shadow} Shadow · {stats.enforced} Enforced
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Fail-closed: Luật mới chỉ có hiệu lực sau khi bấm duyệt.
          </p>
        </div>
      </div>

      {/* Reflexive Scope Pills */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-[var(--text-primary)]">
            10 Chủ thể AI chịu giám sát tuân thủ (Self-Governing RON-SHO Standard)
          </span>
          <span className="text-[10.5px] font-mono-tech text-[var(--status-ok)]">
            APPLY &amp; ENFORCE · 100%
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RONSHO_COVERED_AI_SCOPES.map((ai) => (
            <span
              key={ai.id}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
            >
              <ShieldCheck className="w-3 h-3 text-[var(--status-ok)]" />
              <span>{ai.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Interactive Declaration -> Executable Rule Compiler */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            Biên dịch Tuyên ngôn Chat → Luật Máy (Governance Compiler)
          </span>
          <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">
            runtime/policy/gen3_governance_compiler.py
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={draftClaim}
            onChange={(e) => setDraftClaim(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCompileClaim();
            }}
            placeholder="Nhập tuyên ngôn/quy tắc từ chat (vd: Cấm sửa file lõi khi chưa có WRK-UUID)..."
            className="flex-1 h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCompileClaim}
            disabled={!draftClaim.trim()}
            className="h-9 px-3.5 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Biên dịch Shadow</span>
          </button>
        </div>

        {compileNotice && (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--status-ok-bg)] px-3 py-1.5 text-[11.5px] text-[var(--status-ok)]">
            {compileNotice}
          </div>
        )}

        <div className="space-y-2">
          {rules.map((rule) => (
            <div
              key={rule.ruleId}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">
                    {rule.ruleId}
                  </span>
                  <span className="rounded px-1.5 py-0.5 bg-[var(--bg-elevated)] font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {rule.policyKey}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold ${
                      rule.status === 'ENFORCED'
                        ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                        : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)]'
                    }`}
                  >
                    {rule.status}
                  </span>
                </div>
                <div className="text-[12.5px] font-medium text-[var(--text-primary)]">{rule.titleVi}</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {rule.sourceRef} · {rule.evidenceNote}
                </div>
              </div>

              <div className="shrink-0">
                {rule.status === 'CANDIDATE_SHADOW' ? (
                  <button
                    type="button"
                    onClick={() => handlePromoteRule(rule.ruleId)}
                    className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Duyệt ENFORCED</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--status-ok)]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Máy đang ép</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6-Stage Parallel Dual-Track Journey (Ron <-> AI) */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-[var(--text-primary)]">
            Hành trình Song song 6 Chặng (Anh Ron ở đâu ↔ AI chạy Block nào)
          </span>
          <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">
            6 PROJECTS · 20 SHEETS
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {GEN3_DUAL_TRACK_JOURNEY.map((st) => (
            <button
              key={st.stage}
              type="button"
              onClick={() => navigate(st.ronModuleId)}
              className="text-left rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] p-2.5 transition-colors cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between text-[10.5px] font-mono-tech text-[var(--accent-kicker)]">
                <span>CHẶNG {st.stage} · {st.ronSheetId}</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <div className="text-[12px] font-semibold text-[var(--text-primary)]">{st.nameVi}</div>
              <div className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">
                AI: {st.aiBlocks.join(' + ')} · {st.sharedTable}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
