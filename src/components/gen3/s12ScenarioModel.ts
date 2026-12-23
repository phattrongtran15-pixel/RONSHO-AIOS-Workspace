import type { ChannelState } from '../workflows/multiAgentChannelModel';

export type LlmProviderId = 'gemini' | 'groq' | 'cloudflare' | 'openrouter';

export interface RoomSeatConfig {
  seatName: string;
  roleTitle: string;
  industryFocus: string;
  provider: LlmProviderId;
  model: string;
  handoffRule: string;
}

export interface BusinessScenarioSpec {
  id: string;
  scenarioName: string;
  industry: string;
  workflowGoal: string;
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
    industry: 'Công nghệ / AIOS Backend & UI',
    workflowGoal: 'Phân tích nguyên nhân gốc, sửa lỗi sạch không hồi quy và kiểm định chéo GP-07 trước khi trình #0 Anh Ron.',
    seats: [
      {
        seatName: 'AGY-1',
        roleTitle: 'Kiến trúc & Thi công Backend/UI',
        industryFocus: 'AIOS Core & Workspace',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        handoffRule: 'Nêu rõ tệp chạm, hợp đồng API rồi bàn giao kiểm định.',
      },
      {
        seatName: 'CODEX-1',
        roleTitle: 'Trọng tài Kiểm định Độc lập GP-07',
        industryFocus: 'QA & Regression Security',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        handoffRule: 'Đối chiếu test, tìm lỗ hổng cạnh biên và phản hồi PASS/REWORK.',
      },
    ],
  },
  {
    id: 'preset-sales-cskh',
    scenarioName: 'Vận hành Kinh doanh & Chăm sóc Khách hàng',
    industry: 'Thương mại / Bán lẻ & CSKH',
    workflowGoal: 'Phân loại nhu cầu khách hàng, đề xuất báo giá/giải pháp và chốt cam kết SLA xử lý trong 24h.',
    seats: [
      {
        seatName: 'SALES-1',
        roleTitle: 'Tư vấn Giải pháp & Báo giá',
        industryFocus: 'B2B Sales',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        handoffRule: 'Tóm tắt nhu cầu khách và chuyển khối Vận hành chốt tiến độ.',
      },
      {
        seatName: 'OPS-1',
        roleTitle: 'Điều phối Giao hàng & SLA',
        industryFocus: 'Operations & Logistics',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        handoffRule: 'Xác nhận năng lực đáp ứng, mốc thời gian và bàn giao QA.',
      },
      {
        seatName: 'QA-1',
        roleTitle: 'Kiểm soát Trải nghiệm & Rủi ro CSKH',
        industryFocus: 'Customer Success',
        provider: 'cloudflare',
        model: '@cf/meta/llama-3.1-8b-instruct',
        handoffRule: 'Chốt checklist hài lòng trước khi báo cáo #0 Anh Ron.',
      },
    ],
  },
  {
    id: 'preset-risk-compliance',
    scenarioName: 'Kiểm soát Rủi ro & Tuân thủ Quy chuẩn',
    industry: 'Tài chính / Quản trị Doanh nghiệp',
    workflowGoal: 'Thẩm định rủi ro đa chiều, đối chiếu luật nội bộ và xuất quyết định kiểm soát trước khi phê duyệt chi/triển khai.',
    seats: [
      {
        seatName: 'ANALYST-1',
        roleTitle: 'Phân tích Số liệu & Điểm nghẽn Rủi ro',
        industryFocus: 'Risk Analytics',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        handoffRule: 'Định lượng rủi ro P0/P1 và chuyển Kiểm toán chéo.',
      },
      {
        seatName: 'AUDIT-1',
        roleTitle: 'Kiểm toán Độc lập & Bằng chứng',
        industryFocus: 'Internal Audit',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        handoffRule: 'Xác thực chứng từ, nêu lỗ hổng còn sót và chuyển Pháp chế.',
      },
      {
        seatName: 'POLICY-1',
        roleTitle: 'Đối chiếu Hợp đồng & Pháp chế',
        industryFocus: 'Governance & Compliance',
        provider: 'openrouter',
        model: 'openrouter/free',
        handoffRule: 'Kết luận tuân thủ và trình #0 Anh Ron ký chốt cuối.',
      },
    ],
  },
];

export function inferDefaultSeatConfig(seatName: string): RoomSeatConfig {
  const s = seatName.trim().toUpperCase();
  if (s.includes('CODEX') || s.includes('GROQ') || s.includes('OPS') || s.includes('ANALYST')) {
    return {
      seatName: s,
      roleTitle: 'Chuyên gia Phân tích & Kiểm định',
      industryFocus: 'Đa ngành',
      provider: 'groq',
      model: PROVIDER_DEFAULT_MODELS.groq,
      handoffRule: 'Phản biện ngắn gọn và bàn giao lượt kế tiếp.',
    };
  }
  if (s.includes('KILO') || s.includes('OPENROUTER') || s.includes('POLICY')) {
    return {
      seatName: s,
      roleTitle: 'Chuyên gia Đối chiếu & Pháp chế',
      industryFocus: 'Đa ngành',
      provider: 'openrouter',
      model: PROVIDER_DEFAULT_MODELS.openrouter,
      handoffRule: 'Kiểm tra tính nhất quán và bàn giao tiếp.',
    };
  }
  if (s.includes('AGY') || s.includes('GEMINI') || s.includes('SALES') || s.includes('AUDIT')) {
    return {
      seatName: s,
      roleTitle: 'Điều phối & Thi công Nghiệp vụ',
      industryFocus: 'Đa ngành',
      provider: 'gemini',
      model: PROVIDER_DEFAULT_MODELS.gemini,
      handoffRule: 'Đề xuất phương án cụ thể và chuyển người kế.',
    };
  }
  return {
    seatName: s,
    roleTitle: 'Thành viên Nghiệp vụ Đa AI',
    industryFocus: 'Đa ngành',
    provider: 'cloudflare',
    model: PROVIDER_DEFAULT_MODELS.cloudflare,
    handoffRule: 'Bổ sung góc nhìn thực thi và chuyển tiếp.',
  };
}
