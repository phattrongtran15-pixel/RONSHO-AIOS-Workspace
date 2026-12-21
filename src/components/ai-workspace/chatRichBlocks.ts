import type { AiExecutionMode, WsChatMessage } from './aiWorkspaceTypes';

export type AgentAvatarTone = 'atlas' | 'bin' | 'forge' | 'pulse' | 'scout' | 'group';

export interface StudioAgentChannel {
  id: string;
  name: string;
  role: string;
  group: 'Launch' | 'Research';
  tone: AgentAvatarTone;
  preview: string;
  timeLabel: string;
  unread: number;
  isGroup?: boolean;
  memberCount?: number;
  defaultModel: string;
  systemHint: string;
}

export interface PlanChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface SubAgentRunItem {
  id: string;
  title: string;
  outcome: string;
  durationLabel: string;
  status: 'done' | 'running' | 'error';
}

export interface PollChoiceItem {
  key: 'A' | 'B' | 'C' | 'D';
  label: string;
  detail?: string;
}

export interface RichTurnExtras {
  timestampLabel?: string;
  planChecklist?: {
    title: string;
    items: PlanChecklistItem[];
  };
  subAgents?: {
    summaryLabel: string;
    totalDone: number;
    durationLabel: string;
    agentGroupLabel?: string;
    items: SubAgentRunItem[];
  };
  poll?: {
    id: string;
    question: string;
    choices: PollChoiceItem[];
    selectedKeys?: Array<'A' | 'B' | 'C' | 'D'>;
  };
  telemetryPill?: {
    stepsCount: number;
    memorySavedCount: number;
    durationLabel: string;
    memorySummary?: string;
    stepsDetail: Array<{ title: string; status: string; durationMs: number }>;
  };
}

export type RichChatMessage = WsChatMessage & {
  rich?: RichTurnExtras;
};

export const STUDIO_AGENT_CHANNELS: readonly StudioAgentChannel[] = [
  {
    id: 'launch-group',
    name: 'launch',
    role: 'Launch',
    group: 'Launch',
    tone: 'group',
    preview: 'Không có đối thủ nào ra mắt vào Thứ Sáu...',
    timeLabel: '01:56',
    unread: 0,
    isGroup: true,
    memberCount: 3,
    defaultModel: 'auto',
    systemHint: 'Kênh điều phối đa tác nhân cho kế hoạch ra mắt sản phẩm.',
  },
  {
    id: 'atlas',
    name: 'Atlas',
    role: 'Team lead',
    group: 'Launch',
    tone: 'atlas',
    preview: 'Ba việc cần Anh Ron duyệt hôm nay...',
    timeLabel: '01:09',
    unread: 2,
    defaultModel: 'auto',
    systemHint: 'Trưởng nhóm điều phối chiến lược, phân rã mục tiêu và tổng hợp báo cáo.',
  },
  {
    id: 'thu-ve-bin',
    name: 'Thủ vệ Bin',
    role: 'Hindsight',
    group: 'Launch',
    tone: 'bin',
    preview: 'Đã lưu 1 ký ức dài hạn mới từ phiên kiểm định...',
    timeLabel: '01:28',
    unread: 1,
    defaultModel: 'auto',
    systemHint: 'Người gác cổng trí nhớ vĩnh viễn 4 tầng (Fact, Experience, Mental Model, Insight).',
  },
  {
    id: 'forge',
    name: 'Forge',
    role: 'Builder',
    group: 'Launch',
    tone: 'forge',
    preview: 'PR #412 đã sẵn sàng: bảng giá & kiểm định GP-07...',
    timeLabel: '01:37',
    unread: 1,
    defaultModel: 'auto',
    systemHint: 'Kỹ sư thi công mã nguồn, kiểm thử tự động và bảo vệ hợp đồng thiết kế.',
  },
  {
    id: 'pulse',
    name: 'Pulse',
    role: 'Signals',
    group: 'Launch',
    tone: 'pulse',
    preview: 'Lượt nhắc về đội ngũ AI Agent tăng 34%...',
    timeLabel: '01:45',
    unread: 1,
    defaultModel: 'auto',
    systemHint: 'Chuyên gia tín hiệu truyền thông, nội dung ra mắt và phản hồi khách hàng.',
  },
  {
    id: 'scout',
    name: 'Scout',
    role: 'Research',
    group: 'Research',
    tone: 'scout',
    preview: 'Hai đối thủ vừa thay đổi bảng giá tuần này...',
    timeLabel: '01:25',
    unread: 1,
    defaultModel: 'auto',
    systemHint: 'Trinh sát nghiên cứu sâu, kiểm chứng nguồn và lập ma trận đối thủ.',
  },
];

export function buildSeedConversationForAgent(agentId: string): RichChatMessage[] {
  if (agentId === 'thu-ve-bin') {
    return [
      {
        message_id: 'bin-u-1',
        role: 'user',
        content: 'Kiểm tra lại các quy tắc bất biến của RON-SHO và chưng cất trí nhớ phiên làm việc hôm nay.',
        rich: { timestampLabel: 'Hôm nay 14:20' },
      },
      {
        message_id: 'bin-a-1',
        role: 'assistant',
        provider: 'Thủ vệ Bin',
        model_id: 'Hindsight · 4-Layer Memory',
        status: 'DONE',
        latency_ms: 1420,
        reasoning_trace: [
          'Đối chiếu yêu cầu kiểm tra bất biến RON-SHO với hồ sơ trí nhớ 4 tầng hiện hành.',
          'Quét lại danh sách endpoint trong BACKEND_API_CONTRACT.md (:3001, :8791, :8001) để chắc chắn không có thay đổi phá vỡ hợp đồng.',
          'Phân tách các bản ghi Fact (42 mục) và Experience (19 mục), loại bỏ các dòng log tự động trùng lặp.',
          'Kiểm tra độ tin cậy chỉ mục BM25 0-token: toàn bộ 12 Insight đạt ngưỡng truy hồi tức thì.',
          'Chuẩn bị sơ đồ luồng đồng bộ /api/hindsight/retain gọn gàng cho Anh Ron rà soát.',
        ].join('\n'),
        content: [
          '## Hồ sơ Trí nhớ Vĩnh viễn (Hindsight)',
          'Đã đối chiếu **4 tầng trí nhớ** trong phiên hiện tại. Không phát hiện mâu thuẫn hợp đồng API.',
          '',
          '| Tầng trí nhớ | Bản ghi | Trạng thái xác thực |',
          '| :--- | :--- | :--- |',
          '| Fact (Sự kiện gốc) | 42 | ✓ Đã xác thực |',
          '| Experience (Kinh nghiệm) | 19 | ✓ Đã đồng bộ |',
          '| Mental Model (Mô hình tư duy) | 8 | ✓ Đã phản chiếu |',
          '| Insight (Đúc kết) | 12 | ✓ Sẵn sàng truy hồi |',
          '',
          '```mermaid',
          'graph LR',
          '  A[Phiên Chat :8791] --> B[Thủ vệ Bin · Lọc nhiễu]',
          '  B --> C[POST /api/hindsight/retain]',
          '  C --> D[Mental Model Digest]',
          '```',
        ].join('\n'),
        rich: {
          planChecklist: {
            title: 'Chưng cất trí nhớ phiên làm việc',
            items: [
              { id: 'b1', label: 'Quét sự kiện xác thực từ nhật ký phiên', done: true },
              { id: 'b2', label: 'Loại bỏ các dòng log tự động gây nhiễu', done: true },
              { id: 'b3', label: 'Cập nhật chỉ mục truy hồi BM25 0-token', done: true },
            ],
          },
          telemetryPill: {
            stepsCount: 3,
            memorySavedCount: 1,
            durationLabel: '1.4s',
            memorySummary: 'Đã ghi 1 Fact mới vào /api/hindsight/retain (confidence 0.96).',
            stepsDetail: [
              { title: 'GET /api/hindsight/summary', status: 'done', durationMs: 120 },
              { title: 'BM25 Deduplication Check', status: 'done', durationMs: 310 },
              { title: 'POST /api/hindsight/retain', status: 'done', durationMs: 990 },
            ],
          },
        },
      },
    ];
  }

  // Default rich conversation (Atlas / launch / Forge / Pulse / Scout) matching Reference 01 & 02
  return [
    {
      message_id: `${agentId}-u-1`,
      role: 'user',
      content: 'Lập kế hoạch ra mắt Thứ Sáu cùng cả đội: banner, bài công bố và các kênh mạng xã hội.',
      rich: { timestampLabel: 'Hôm nay 14:44' },
    },
    {
      message_id: `${agentId}-a-1`,
      role: 'assistant',
      provider: 'Atlas · Team lead',
      model_id: 'Auto-Pick 6-Slot · High',
      status: 'DONE',
      latency_ms: 13000,
      reasoning_trace: [
        'Đọc mục tiêu chiến dịch ra mắt Thứ Sáu: cần đồng bộ 3 đầu việc — banner, bài công bố và lịch mạng xã hội.',
        'Gọi Scout rà soát lịch phát hành của các đối thủ tuần này: không có sự kiện trùng khung sáng Thứ Sáu.',
        'Rút kinh nghiệm từ 3 biên bản tổng kết gần nhất: lần trước bài X bị trễ 15 phút do chờ chốt tiêu đề phụ.',
        'Phân công Forge hoàn thiện PR #412 kèm bộ banner chuẩn tỷ lệ desktop & mobile.',
        'Phân công Pulse chuẩn bị sẵn chuỗi bài Blog, X và bản tin Newsletter để hẹn giờ trước 09:30.',
        'Đề xuất khung giờ phát hành tối ưu 10:00 sáng Thứ Sáu và tạo thẻ chọn nhanh để Anh Ron chốt kênh ưu tiên.',
        'Gửi bản tóm tắt quyết định khung giờ sang Thủ vệ Bin để ghi nhớ dài hạn cho các đợt phát hành sau.',
      ].join('\n'),
      content: [
        '## Kế hoạch ra mắt Thứ Sáu',
        'Cả đội đã sẵn sàng. Không có đối thủ nào ra mắt vào Thứ Sáu, nên chúng ta giữ nguyên khung **10:00 sáng**.',
        '',
        '| Kênh phát hành | Nội dung | Hình ảnh | Lên lịch |',
        '| :--- | :--- | :--- | :--- |',
        '| Blog và changelog | ✓ | ✓ | ✓ |',
        '| X (Twitter) | ✓ | ✓ | ✓ |',
        '| Newsletter | ✓ | ✓ | ✓ |',
        '',
        '```mermaid',
        'graph LR',
        '  A[Scout: Kiểm tra thị trường] --> B[Forge: Dựng banner & PR #412]',
        '  B --> C[Pulse: Lên lịch Blog · X · Mail]',
        '  C --> D[Atlas: Chốt khung giờ 10:00]',
        '```',
      ].join('\n'),
      rich: {
        planChecklist: {
          title: 'Kế hoạch Thứ Sáu, chia đều cho cả đội.',
          items: [
            { id: 'p1', label: 'Kiểm tra lịch ra mắt đối thủ tuần này', done: true },
            { id: 'p2', label: 'Thiết kế banner chiến dịch ra mắt', done: true },
            { id: 'p3', label: 'Soạn bài công bố và nội dung mạng xã hội', done: true },
            { id: 'p4', label: 'Chọn danh sách kênh phát hành ưu tiên', done: true },
            { id: 'p5', label: 'Gửi kế hoạch tổng hợp cho Anh Ron duyệt', done: true },
          ],
        },
        subAgents: {
          summaryLabel: 'Đã chạy 2 subagent',
          totalDone: 2,
          durationLabel: '2s',
          agentGroupLabel: '4 tin nhắn cùng 3 tác nhân · 02:44',
          items: [
            {
              id: 'sa-1',
              title: 'Đọc lại 3 biên bản tổng kết ra mắt gần nhất',
              outcome: 'Hai trong ba lần trước đăng mạng xã hội trễ 15 phút — lần này đã cài hẹn giờ trước.',
              durationLabel: '2s',
              status: 'done',
            },
            {
              id: 'sa-2',
              title: 'Thu thập các điểm nghẽn đang mở trước giờ phát hành',
              outcome: 'Còn 1 điểm cần chốt: câu tiêu đề phụ trên banner chính.',
              durationLabel: '2s',
              status: 'done',
            },
          ],
        },
        poll: {
          id: `poll-${agentId}-channels`,
          question: 'Chiến dịch ra mắt nên ưu tiên những kênh nào?',
          choices: [
            { key: 'A', label: 'Blog và changelog', detail: 'Tài liệu gốc + ghi chú phiên bản v4' },
            { key: 'B', label: 'X (Twitter)', detail: 'Chuỗi bài ngắn kèm ảnh sản phẩm' },
            { key: 'C', label: 'Cộng đồng Discord / Zalo', detail: 'Gửi trực tiếp nhóm người dùng sớm' },
            { key: 'D', label: 'Newsletter', detail: 'Bản tin tổng hợp gửi lúc 10:00' },
          ],
          selectedKeys: ['A', 'B', 'D'],
        },
        telemetryPill: {
          stepsCount: 3,
          memorySavedCount: 1,
          durationLabel: '13s',
          memorySummary: 'Thủ vệ Bin đã lưu quyết định khung giờ 10:00 Thứ Sáu vào Hindsight.',
          stepsDetail: [
            { title: 'Scout · Market calendar scan', status: 'done', durationMs: 1850 },
            { title: 'Forge · PR #412 asset check', status: 'done', durationMs: 2140 },
            { title: 'Thủ vệ Bin · /api/hindsight/retain', status: 'done', durationMs: 410 },
          ],
        },
      },
    },
  ];
}

export function buildOfflinePreviewReply(params: {
  agent: StudioAgentChannel;
  prompt: string;
  execMode: AiExecutionMode;
  selectedModel: string;
}): RichChatMessage {
  const modeLabel =
    params.execMode === 'council_3'
      ? 'Hội đồng 3 AI'
      : params.execMode === 'council_5'
        ? 'Hội đồng 5 AI'
        : params.execMode === 'arena_gp07'
          ? 'Đấu trường GP-07'
          : params.execMode === 'pipeline'
            ? 'Pipeline Chuyên gia'
            : '1 AI Trực tiếp';

  return {
    message_id: `a-demo-${Date.now()}`,
    role: 'assistant',
    provider: `${params.agent.name} · ${modeLabel}`,
    model_id: params.selectedModel === 'auto' ? 'Preview Fallback (Offline :8791)' : params.selectedModel,
    status: 'DONE',
    latency_ms: 840,
    reasoning_trace: [
      `Phân tích ý định từ yêu cầu gửi tới ${params.agent.name}: "${params.prompt.slice(0, 72)}${params.prompt.length > 72 ? '…' : ''}".`,
      `Áp dụng chế độ thực thi ${modeLabel} và đối chiếu bối cảnh luồng chat hiện tại.`,
      'Kiểm tra trạng thái cầu nối cục bộ :8791 / :8001 — chuyển mượt sang phản hồi xem trước không làm gián đoạn trải nghiệm.',
      'Cấu trúc lại các hạng mục hành động thành bảng ngắn gọn và danh sách bước kiểm tra.',
      'Chuẩn bị sẵn lựa chọn bước tiếp theo để Anh Ron có thể điều phối chỉ với một chạm.',
    ].join('\n'),
    content: [
      `Đã tiếp nhận yêu cầu cho **${params.agent.name}** ở chế độ **${modeLabel}**:`,
      `> ${params.prompt}`,
      '',
      '| Hạng mục kiểm tra | Trạng thái | Ghi chú |',
      '| :--- | :--- | :--- |',
      '| Hợp đồng Backend (:8791 / :8001) | Chế độ xem trước cục bộ | Tự động nối lại khi chạy local |',
      '| Ghi nhớ Hindsight (Thủ vệ Bin) | Đã xếp hàng | Sẵn sàng đồng bộ `/api/hindsight/retain` |',
      '| Đề xuất bước kế tiếp | Chờ Anh Ron xác nhận | Chọn phương án bên dưới để tiếp tục |',
    ].join('\n'),
    rich: {
      planChecklist: {
        title: `Phân rã nhanh cho "${params.prompt.slice(0, 42)}${params.prompt.length > 42 ? '...' : ''}"`,
        items: [
          { id: 'd1', label: 'Xác định bối cảnh dự án & nhánh hiện tại', done: true },
          { id: 'd2', label: `Định tuyến qua ${modeLabel}`, done: true },
          { id: 'd3', label: 'Đóng gói kết quả kèm đề xuất hành động', done: true },
        ],
      },
      subAgents:
        params.execMode !== 'single'
          ? {
              summaryLabel: `Đã chạy ${params.execMode === 'council_5' ? 5 : 2} subagent`,
              totalDone: params.execMode === 'council_5' ? 5 : 2,
              durationLabel: '1.2s',
              items: [
                {
                  id: 'sub-a',
                  title: 'Nhánh phản biện kiến trúc',
                  outcome: 'Không có xung đột với hợp đồng BACKEND_API_CONTRACT.md.',
                  durationLabel: '0.6s',
                  status: 'done',
                },
                {
                  id: 'sub-b',
                  title: 'Nhánh kiểm tra trí nhớ Thủ vệ Bin',
                  outcome: 'Đã đối chiếu ngữ cảnh phiên gần nhất.',
                  durationLabel: '0.6s',
                  status: 'done',
                },
              ],
            }
          : undefined,
      poll: {
        id: `poll-next-${Date.now()}`,
        question: 'Anh Ron muốn triển khai bước tiếp theo theo hướng nào?',
        choices: [
          { key: 'A', label: 'Lưu thành quy trình trong Workflows' },
          { key: 'B', label: 'Xuất hồ sơ Markdown vào Library' },
          { key: 'C', label: 'Chạy kiểm định độc lập GP-07' },
          { key: 'D', label: 'Ghi vào Trí nhớ vĩnh viễn Thủ vệ Bin' },
        ],
        selectedKeys: [],
      },
      telemetryPill: {
        stepsCount: 3,
        memorySavedCount: 1,
        durationLabel: '0.8s',
        memorySummary: 'Chế độ xem trước offline (chưa nối :8791) — giữ nguyên endpoint thật.',
        stepsDetail: [
          { title: 'Probe /api/v1/workspace/sessions', status: 'fallback', durationMs: 140 },
          { title: `Format ${modeLabel} plan`, status: 'done', durationMs: 390 },
          { title: 'Queue /api/hindsight/retain', status: 'queued', durationMs: 310 },
        ],
      },
    },
  };
}

export interface MermaidDiagramGraph {
  direction: 'LR' | 'TD';
  nodes: Array<{ id: string; label: string }>;
  edges: Array<{ from: string; to: string; label?: string }>;
}

/**
 * Lightweight, deterministic Mermaid flowchart parser for native SVG Preview
 * without external CDN dependencies or dangerouslySetInnerHTML.
 */
export function parseSimpleMermaidFlowchart(code: string): MermaidDiagramGraph {
  const lines = code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%'));

  let direction: 'LR' | 'TD' = 'LR';
  const nodeMap = new Map<string, string>();
  const edges: Array<{ from: string; to: string; label?: string }> = [];

  const registerNode = (rawToken: string): string => {
    const token = rawToken.trim();
    const bracketMatch = token.match(/^([A-Za-z0-9_-]+)\s*(?:\[(.*?)\]|\((.*?)\)|\{(.*?)\})$/);
    if (bracketMatch) {
      const id = bracketMatch[1];
      const label = (bracketMatch[2] ?? bracketMatch[3] ?? bracketMatch[4] ?? id).replace(/^["']|["']$/g, '').trim();
      nodeMap.set(id, label || id);
      return id;
    }
    const cleanId = token.replace(/[^A-Za-z0-9_-]/g, '') || `N${nodeMap.size + 1}`;
    if (!nodeMap.has(cleanId)) {
      nodeMap.set(cleanId, token);
    }
    return cleanId;
  };

  for (const line of lines) {
    const header = line.match(/^(?:graph|flowchart)\s+(LR|RL|TD|TB)/i);
    if (header) {
      const dir = header[1].toUpperCase();
      direction = dir === 'TD' || dir === 'TB' ? 'TD' : 'LR';
      continue;
    }
    const edgeMatch = line.match(/^(.+?)\s*--(?:>\s*|\|([^|]+)\|\s*-->|-->)\s*(.+)$/);
    if (edgeMatch) {
      const fromId = registerNode(edgeMatch[1]);
      const toId = registerNode(edgeMatch[3]);
      edges.push({ from: fromId, to: toId, label: edgeMatch[2]?.trim() });
    } else if (/^[A-Za-z0-9_-]+\s*[\[\(\{]/.test(line)) {
      registerNode(line);
    }
  }

  return {
    direction,
    nodes: Array.from(nodeMap.entries()).map(([id, label]) => ({ id, label })),
    edges,
  };
}
