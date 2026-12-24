import type { Locale } from '../../i18n/translations';
import type { ChannelState } from '../workflows/multiAgentChannelModel';

export type LlmProviderId = 'gemini' | 'groq' | 'cloudflare' | 'openrouter';

export type S12FilterSortMode =
  | 'ALL_ORDER'
  | 'SORT_NAME'
  | 'SORT_PROVIDER'
  | 'FILTER_GEMINI'
  | 'FILTER_GROQ'
  | 'FILTER_CLOUDFLARE'
  | 'FILTER_OPENROUTER';

export interface RoomSeatConfig {
  seatName: string;
  roleTitle: string;
  roleTitleEn?: string;
  industryFocus: string;
  industryFocusEn?: string;
  provider: LlmProviderId;
  model: string;
  handoffRule: string;
  handoffRuleEn?: string;
}

export interface BusinessScenarioSpec {
  id: string;
  scenarioName: string;
  scenarioNameEn?: string;
  industry: string;
  industryEn?: string;
  workflowGoal: string;
  workflowGoalEn?: string;
  seats: RoomSeatConfig[];
}

export interface RoomMessage {
  id: string;
  turn: number;
  cycle: number;
  sender: string;
  state: ChannelState | 'SOVEREIGN_INTERRUPT';
  content: string;
  nextActor: string;
  dbSynced: boolean;
}

export const PROVIDER_DEFAULT_MODELS: Record<LlmProviderId, string> = {
  gemini: 'gemini-3.5-flash-lite',
  groq: 'openai/gpt-oss-120b',
  cloudflare: '@cf/meta/llama-3.1-8b-instruct',
  openrouter: 'openrouter/free',
};

export const BUSINESS_SCENARIO_PRESETS: BusinessScenarioSpec[] = [
  {
    id: 'preset-tech-gp07',
    scenarioName: 'Kỹ thuật Hệ thống & Kiểm định GP-07',
    scenarioNameEn: 'System Engineering & GP-07 QA',
    industry: 'AIOS Backend & UI',
    industryEn: 'AIOS Backend & UI',
    workflowGoal: 'Phân tích nguyên nhân gốc, sửa lỗi sạch và kiểm định chéo GP-07 trước khi trình #0 Anh Ron.',
    workflowGoalEn: 'Isolate root cause, patch cleanly without regression, and cross-verify GP-07 before #0 Ron.',
    seats: [
      {
        seatName: 'AGY-1',
        roleTitle: 'Kiến trúc & Thi công',
        roleTitleEn: 'Architecture & Builder',
        industryFocus: 'AIOS Core & UI',
        industryFocusEn: 'AIOS Core & UI',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        handoffRule: 'Nêu tệp chạm, hợp đồng API rồi chuyển kiểm định.',
        handoffRuleEn: 'List modified files and API contracts, then hand off for QA.',
      },
      {
        seatName: 'CODEX-1',
        roleTitle: 'Kiểm định Độc lập GP-07',
        roleTitleEn: 'GP-07 Independent QA',
        industryFocus: 'QA & Regression',
        industryFocusEn: 'QA & Regression',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        handoffRule: 'Đối chiếu test, tìm lỗ hổng và phản hồi PASS/REWORK.',
        handoffRuleEn: 'Verify tests, surface edge regressions, and return PASS or REWORK.',
      },
    ],
  },
  {
    id: 'preset-sales-cskh',
    scenarioName: 'Kinh doanh & Chăm sóc Khách hàng',
    scenarioNameEn: 'Sales & Customer Operations',
    industry: 'Thương mại & CSKH',
    industryEn: 'Sales & Support',
    workflowGoal: 'Phân loại nhu cầu khách, đề xuất báo giá và chốt SLA xử lý trong 24h.',
    workflowGoalEn: 'Qualify buyer demand, draft proposal, and lock 24h delivery SLA.',
    seats: [
      {
        seatName: 'SALES-1',
        roleTitle: 'Tư vấn & Báo giá',
        roleTitleEn: 'Solutions & Pricing',
        industryFocus: 'B2B Sales',
        industryFocusEn: 'B2B Sales',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        handoffRule: 'Tóm tắt nhu cầu và chuyển Vận hành chốt tiến độ.',
        handoffRuleEn: 'Summarize buyer scope and hand off to Ops for delivery SLA.',
      },
      {
        seatName: 'OPS-1',
        roleTitle: 'Điều phối & SLA',
        roleTitleEn: 'Delivery & SLA',
        industryFocus: 'Operations',
        industryFocusEn: 'Operations',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        handoffRule: 'Xác nhận năng lực đáp ứng, mốc giao và chuyển QA.',
        handoffRuleEn: 'Confirm capacity, timeline, and hand off to QA.',
      },
      {
        seatName: 'QA-1',
        roleTitle: 'Kiểm soát Trải nghiệm',
        roleTitleEn: 'Customer Quality Guard',
        industryFocus: 'Customer Success',
        industryFocusEn: 'Customer Success',
        provider: 'cloudflare',
        model: '@cf/meta/llama-3.1-8b-instruct',
        handoffRule: 'Chốt checklist hài lòng trước khi báo cáo #0 Anh Ron.',
        handoffRuleEn: 'Sign satisfaction checklist before presenting to #0 Ron.',
      },
    ],
  },
  {
    id: 'preset-risk-compliance',
    scenarioName: 'Kiểm soát Rủi ro & Pháp chế',
    scenarioNameEn: 'Risk & Compliance Governance',
    industry: 'Tài chính & Quản trị',
    industryEn: 'Finance & Governance',
    workflowGoal: 'Thẩm định rủi ro đa chiều, đối chiếu luật nội bộ và chốt kiểm soát trước triển khai.',
    workflowGoalEn: 'Assess multi-axis risk, check internal policy, and lock controls before release.',
    seats: [
      {
        seatName: 'ANALYST-1',
        roleTitle: 'Phân tích Rủi ro',
        roleTitleEn: 'Risk Analyst',
        industryFocus: 'Risk Analytics',
        industryFocusEn: 'Risk Analytics',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        handoffRule: 'Định lượng rủi ro P0/P1 và chuyển Kiểm toán.',
        handoffRuleEn: 'Quantify P0/P1 exposure and hand off to Audit.',
      },
      {
        seatName: 'AUDIT-1',
        roleTitle: 'Kiểm toán Bằng chứng',
        roleTitleEn: 'Evidence Auditor',
        industryFocus: 'Internal Audit',
        industryFocusEn: 'Internal Audit',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        handoffRule: 'Xác thực chứng từ, nêu lỗ hổng và chuyển Pháp chế.',
        handoffRuleEn: 'Verify receipts, flag gaps, and hand off to Policy.',
      },
      {
        seatName: 'POLICY-1',
        roleTitle: 'Đối chiếu Pháp chế',
        roleTitleEn: 'Compliance Counsel',
        industryFocus: 'Governance',
        industryFocusEn: 'Governance',
        provider: 'openrouter',
        model: 'openrouter/free',
        handoffRule: 'Kết luận tuân thủ và trình #0 Anh Ron ký chốt.',
        handoffRuleEn: 'Issue compliance verdict for #0 Ron final approval.',
      },
    ],
  },
];

export function getLocalizedScenarioText(scenario: BusinessScenarioSpec, locale: Locale) {
  return {
    name: locale === 'en' ? scenario.scenarioNameEn || scenario.scenarioName : scenario.scenarioName,
    industry: locale === 'en' ? scenario.industryEn || scenario.industry : scenario.industry,
    goal: locale === 'en' ? scenario.workflowGoalEn || scenario.workflowGoal : scenario.workflowGoal,
  };
}

export function getLocalizedSeatRole(seat: RoomSeatConfig, locale: Locale): string {
  return locale === 'en' ? seat.roleTitleEn || seat.roleTitle : seat.roleTitle;
}

export function inferDefaultSeatConfig(seatName: string): RoomSeatConfig {
  const s = seatName.trim().toUpperCase();
  if (s.includes('CODEX') || s.includes('GROQ') || s.includes('OPS') || s.includes('ANALYST')) {
    return {
      seatName: s,
      roleTitle: 'Phân tích & Kiểm định',
      roleTitleEn: 'Analysis & QA',
      industryFocus: 'Đa ngành',
      industryFocusEn: 'Multi-Domain',
      provider: 'groq',
      model: PROVIDER_DEFAULT_MODELS.groq,
      handoffRule: 'Phản biện ngắn gọn và bàn giao lượt kế.',
      handoffRuleEn: 'Give concise review and pass next turn.',
    };
  }
  if (s.includes('KILO') || s.includes('OPENROUTER') || s.includes('POLICY')) {
    return {
      seatName: s,
      roleTitle: 'Đối chiếu & Pháp chế',
      roleTitleEn: 'Compliance Review',
      industryFocus: 'Đa ngành',
      industryFocusEn: 'Multi-Domain',
      provider: 'openrouter',
      model: PROVIDER_DEFAULT_MODELS.openrouter,
      handoffRule: 'Kiểm tra nhất quán và chuyển tiếp.',
      handoffRuleEn: 'Check consistency and hand off.',
    };
  }
  if (s.includes('AGY') || s.includes('GEMINI') || s.includes('SALES') || s.includes('AUDIT')) {
    return {
      seatName: s,
      roleTitle: 'Điều phối & Thi công',
      roleTitleEn: 'Lead Builder',
      industryFocus: 'Đa ngành',
      industryFocusEn: 'Multi-Domain',
      provider: 'gemini',
      model: PROVIDER_DEFAULT_MODELS.gemini,
      handoffRule: 'Đề xuất phương án và chuyển người kế.',
      handoffRuleEn: 'Propose plan and hand off next.',
    };
  }
  return {
    seatName: s,
    roleTitle: 'Thành viên Đa AI',
    roleTitleEn: 'AI Participant',
    industryFocus: 'Đa ngành',
    industryFocusEn: 'Multi-Domain',
    provider: 'cloudflare',
    model: PROVIDER_DEFAULT_MODELS.cloudflare,
    handoffRule: 'Bổ sung góc nhìn và chuyển tiếp.',
    handoffRuleEn: 'Add perspective and pass turn.',
  };
}
