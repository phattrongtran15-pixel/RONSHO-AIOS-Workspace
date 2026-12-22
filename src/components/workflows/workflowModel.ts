export type OpenBotWorkflowNodeKind =
  | 'prompt'
  | 'asset'
  | 'llm'
  | 'agent'
  | 'image'
  | 'trigger'
  | 'condition'
  | 'approval'
  | 'output';

export type WorkflowNodeKind = OpenBotWorkflowNodeKind | 'tool';

export const OPENBOT_9_NODE_KINDS: readonly OpenBotWorkflowNodeKind[] = [
  'prompt',
  'asset',
  'llm',
  'agent',
  'image',
  'trigger',
  'condition',
  'approval',
  'output',
];

export interface WorkflowNode {
  id: string;
  kind: WorkflowNodeKind;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  config: {
    model?: string;
    agentId?: string;
    prompt?: string;
    schedule?: string;
    toolName?: string;
    outputTarget?: string;
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface WorkflowGraph {
  id: string;
  name: string;
  description: string;
  category: string;
  updatedAt: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface WorkflowRunLog {
  nodeId: string;
  label: string;
  status: 'idle' | 'running' | 'done' | 'error';
  durationMs: number;
  summary: string;
}

export const WORKFLOW_NODE_WIDTH = 210;
export const WORKFLOW_NODE_HEIGHT = 90;

export const WORKFLOW_TEMPLATES: readonly WorkflowGraph[] = [
  {
    id: 'tpl-daily-brief',
    name: 'Daily Executive Brief',
    description: 'Tổng hợp báo cáo điều hành 08:00 mỗi ngày từ AIOS.db, lọc 3 việc cần Anh Ron duyệt và xuất bản tóm tắt.',
    category: 'Điều hành',
    updatedAt: '2026-12-20T08:00:00Z',
    nodes: [
      {
        id: 'n-trig',
        kind: 'trigger',
        label: 'Lịch 08:00 sáng',
        subtitle: 'Cron · Mỗi ngày làm việc',
        x: 32,
        y: 190,
        config: { schedule: '0 8 * * 1-5' },
      },
      {
        id: 'n-agent',
        kind: 'agent',
        label: 'Atlas · Điều phối',
        subtitle: 'Đọc hàng đợi phê duyệt & SLA',
        x: 280,
        y: 96,
        config: { agentId: 'atlas', prompt: 'Thu thập các mục P0, hóa đơn quá hạn và mốc hoàn thành tuần này.' },
      },
      {
        id: 'n-llm',
        kind: 'llm',
        label: 'Tổng hợp Chiến lược',
        subtitle: 'Auto-Pick 6-Slot · Tier S',
        x: 530,
        y: 96,
        config: { model: 'auto', prompt: 'Tóm tắt 3 việc quan trọng nhất cần Anh Ron phê duyệt hôm nay.' },
      },
      {
        id: 'n-tool',
        kind: 'tool',
        label: 'Thủ vệ Bin · Hindsight',
        subtitle: 'Truy xuất bối cảnh 7 ngày qua',
        x: 530,
        y: 280,
        config: { toolName: 'hindsight.recall', prompt: 'Đối chiếu quyết định tuần trước tránh lặp lại.' },
      },
      {
        id: 'n-out',
        kind: 'output',
        label: 'Xuất Bản Tin Điều Hành',
        subtitle: 'Gửi Chat Space + Library MD',
        x: 780,
        y: 190,
        config: { outputTarget: 'chat:atlas + library:daily-brief.md' },
      },
    ],
    edges: [
      { id: 'e-1', source: 'n-trig', target: 'n-agent' },
      { id: 'e-2', source: 'n-agent', target: 'n-llm' },
      { id: 'e-3', source: 'n-agent', target: 'n-tool' },
      { id: 'e-4', source: 'n-llm', target: 'n-out' },
      { id: 'e-5', source: 'n-tool', target: 'n-out' },
    ],
  },
  {
    id: 'tpl-deep-research',
    name: 'Deep Research',
    description: 'Scout thu thập tín hiệu thị trường đa nguồn, kiểm chứng bảng giá và vẽ sơ đồ Mermaid so sánh.',
    category: 'Nghiên cứu',
    updatedAt: '2026-12-20T09:15:00Z',
    nodes: [
      {
        id: 'r-trig',
        kind: 'trigger',
        label: 'Yêu cầu Nghiên cứu',
        subtitle: 'Webhook / Chat Slash /research',
        x: 44,
        y: 190,
        config: { schedule: 'manual' },
      },
      {
        id: 'r-agent',
        kind: 'agent',
        label: 'Scout · Nghiên cứu',
        subtitle: 'Tách 3 nhánh tìm kiếm song song',
        x: 330,
        y: 190,
        config: { agentId: 'scout', prompt: 'Khảo sát 5 đối thủ chính và cập nhật thay đổi bảng giá.' },
      },
      {
        id: 'r-llm',
        kind: 'llm',
        label: 'Phân tích & Chấm điểm',
        subtitle: 'Council 3 AI · Kiểm chéo',
        x: 620,
        y: 100,
        config: { model: 'gemini-2.5-pro', prompt: 'Lập bảng ma trận ưu nhược điểm có trích dẫn nguồn.' },
      },
      {
        id: 'r-tool',
        kind: 'tool',
        label: 'Sinh Biểu Đồ & Bảng',
        subtitle: 'CSV + Mermaid Architecture',
        x: 620,
        y: 280,
        config: { toolName: 'librarian.diagram' },
      },
      {
        id: 'r-out',
        kind: 'output',
        label: 'Lưu Hồ Sơ Library',
        subtitle: 'Export pricing-sources.pdf & MD',
        x: 910,
        y: 190,
        config: { outputTarget: 'library:research-dossier.md' },
      },
    ],
    edges: [
      { id: 're-1', source: 'r-trig', target: 'r-agent' },
      { id: 're-2', source: 'r-agent', target: 'r-llm' },
      { id: 're-3', source: 'r-agent', target: 'r-tool' },
      { id: 're-4', source: 'r-llm', target: 'r-out' },
      { id: 're-5', source: 'r-tool', target: 'r-out' },
    ],
  },
  {
    id: 'tpl-launch-multi-agent',
    name: 'Launch Plan Multi-Agent',
    description: 'Điều phối đồng thời Atlas, Forge, Pulse và Scout cho chiến dịch ra mắt sản phẩm Thứ Sáu.',
    category: 'Ra mắt',
    updatedAt: '2026-12-20T10:00:00Z',
    nodes: [
      {
        id: 'l-trig',
        kind: 'trigger',
        label: 'Kích hoạt Chiến dịch',
        subtitle: 'Kênh #launch · Thứ Sáu 10:00',
        x: 44,
        y: 190,
        config: { schedule: 'on_command' },
      },
      {
        id: 'l-agent',
        kind: 'agent',
        label: 'Atlas · Team Lead',
        subtitle: 'Chia 5 đầu việc cho đội nhóm',
        x: 330,
        y: 105,
        config: { agentId: 'atlas', prompt: 'Phân công banner, bài blog, mạng xã hội và bản tin.' },
      },
      {
        id: 'l-llm',
        kind: 'llm',
        label: 'Pulse · Soạn Nội dung',
        subtitle: 'Blog · X · Newsletter copy',
        x: 620,
        y: 105,
        config: { model: 'auto', prompt: 'Viết thông cáo ra mắt ngắn gọn, đúng giọng RON-SHO.' },
      },
      {
        id: 'l-tool',
        kind: 'tool',
        label: 'Forge · Visual Banner',
        subtitle: 'Sinh ảnh bìa & kiểm tra PR #412',
        x: 620,
        y: 285,
        config: { toolName: 'image.render_banner' },
      },
      {
        id: 'l-out',
        kind: 'output',
        label: 'Bình chọn & Lên lịch',
        subtitle: 'Gửi Poll A/B/D cho Anh Ron duyệt',
        x: 910,
        y: 190,
        config: { outputTarget: 'chat:launch-poll' },
      },
    ],
    edges: [
      { id: 'le-1', source: 'l-trig', target: 'l-agent' },
      { id: 'le-2', source: 'l-agent', target: 'l-llm' },
      { id: 'le-3', source: 'l-agent', target: 'l-tool' },
      { id: 'le-4', source: 'l-llm', target: 'l-out' },
      { id: 'le-5', source: 'l-tool', target: 'l-out' },
    ],
  },
  {
    id: 'tpl-gp07-verify',
    name: 'GP-07 Code Verify',
    description: 'Quy trình kiểm định độc lập GP-07: tách nhà xây dựng và nhà kiểm định khác họ Model.',
    category: 'Kiểm định',
    updatedAt: '2026-12-20T10:30:00Z',
    nodes: [
      {
        id: 'g-trig',
        kind: 'trigger',
        label: 'Git Commit / PR',
        subtitle: 'Nhánh master · Diff > 20 dòng',
        x: 44,
        y: 190,
        config: { schedule: 'git_push' },
      },
      {
        id: 'g-agent',
        kind: 'agent',
        label: 'Forge · Đóng gói Diff',
        subtitle: 'Thu thập AST & Design Gate',
        x: 330,
        y: 190,
        config: { agentId: 'forge', prompt: 'Kiểm tra vi phạm CSS Token, TypeScript và API contract.' },
      },
      {
        id: 'g-llm',
        kind: 'llm',
        label: 'Đấu trường GP-07',
        subtitle: 'Cross-Family Verifier',
        x: 620,
        y: 190,
        config: { model: 'arena_gp07', prompt: 'Phản biện độc lập, gắn nhãn VERIFIED hoặc HOLD_REWORK.' },
      },
      {
        id: 'g-out',
        kind: 'output',
        label: 'Biên bản Bằng chứng',
        subtitle: 'Ghi A2A Verdict & chờ Anh Ron',
        x: 910,
        y: 190,
        config: { outputTarget: 'a2a:verdicts' },
      },
    ],
    edges: [
      { id: 'ge-1', source: 'g-trig', target: 'g-agent' },
      { id: 'ge-2', source: 'g-agent', target: 'g-llm' },
      { id: 'ge-3', source: 'g-llm', target: 'g-out' },
    ],
  },
  {
    id: 'tpl-bin-memory-distill',
    name: 'Thủ vệ Bin Memory Distill',
    description: 'Chưng cất trí nhớ dài hạn Hindsight 4 tầng (Fact -> Experience -> Mental Model -> Insight).',
    category: 'Trí nhớ',
    updatedAt: '2026-12-20T11:00:00Z',
    nodes: [
      {
        id: 'b-trig',
        kind: 'trigger',
        label: 'Cuối phiên Chat',
        subtitle: 'Hindsight Auto-Reflect Trigger',
        x: 44,
        y: 190,
        config: { schedule: 'on_session_idle' },
      },
      {
        id: 'b-agent',
        kind: 'agent',
        label: 'Thủ vệ Bin',
        subtitle: 'Lọc sự thật & loại nhiễu log',
        x: 330,
        y: 190,
        config: { agentId: 'thu-ve-bin', prompt: 'Tách dữ kiện xác thực có bằng chứng từ hội thoại.' },
      },
      {
        id: 'b-tool',
        kind: 'tool',
        label: 'Hindsight Retain',
        subtitle: 'POST /api/hindsight/retain',
        x: 620,
        y: 105,
        config: { toolName: 'hindsight.retain' },
      },
      {
        id: 'b-llm',
        kind: 'llm',
        label: 'Reflect Mental Model',
        subtitle: 'POST /api/hindsight/reflect',
        x: 620,
        y: 285,
        config: { model: 'auto', prompt: 'Cập nhật mô hình tư duy và quy tắc ưu tiên.' },
      },
      {
        id: 'b-out',
        kind: 'output',
        label: 'Cập nhật Hindsight DB',
        subtitle: 'Hiển thị Memory: +1 saved',
        x: 910,
        y: 190,
        config: { outputTarget: 'hindsight:mental_model' },
      },
    ],
    edges: [
      { id: 'be-1', source: 'b-trig', target: 'b-agent' },
      { id: 'be-2', source: 'b-agent', target: 'b-tool' },
      { id: 'be-3', source: 'b-agent', target: 'b-llm' },
      { id: 'be-4', source: 'b-tool', target: 'b-out' },
      { id: 'be-5', source: 'b-llm', target: 'b-out' },
    ],
  },
];

export function computeBezierPath(source: WorkflowNode, target: WorkflowNode): string {
  const x1 = source.x + WORKFLOW_NODE_WIDTH;
  const y1 = source.y + WORKFLOW_NODE_HEIGHT / 2;
  const x2 = target.x;
  const y2 = target.y + WORKFLOW_NODE_HEIGHT / 2;
  const dx = Math.max(60, Math.abs(x2 - x1) * 0.48);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export function exportWorkflowToOpenBotJson(graph: WorkflowGraph): string {
  const payload = {
    schema: 'ronsho.openbot.workflow/v1',
    compatibleWith: ['n8n', 'openbot', 'ronsho-pipelines'],
    id: graph.id,
    name: graph.name,
    description: graph.description,
    category: graph.category,
    updatedAt: graph.updatedAt,
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      name: n.label,
      type: `ronsho.${n.kind}`,
      subtitle: n.subtitle,
      position: [Math.round(n.x), Math.round(n.y)],
      parameters: n.config,
    })),
    connections: graph.edges.map((e) => ({
      id: e.id,
      from: e.source,
      to: e.target,
      label: e.label ?? '',
    })),
  };
  return JSON.stringify(payload, null, 2);
}

function mapRawNodeKind(rawType: unknown): WorkflowNodeKind {
  const s = String(rawType ?? '').toLowerCase();
  if (s.includes('prompt')) return 'prompt';
  if (s.includes('asset')) return 'asset';
  if (s.includes('image')) return 'image';
  if (s.includes('condition') || s.includes('branch') || s.includes('if')) return 'condition';
  if (s.includes('approval') || s.includes('gate')) return 'approval';
  if (s.includes('trigger') || s.includes('cron') || s.includes('webhook')) return 'trigger';
  if (s.includes('agent')) return 'agent';
  if (s.includes('llm') || s.includes('openai') || s.includes('gemini') || s.includes('anthropic')) return 'llm';
  if (s.includes('output') || s.includes('respond') || s.includes('export')) return 'output';
  return 'tool';
}

export function importWorkflowFromJson(rawText: string): { ok: true; graph: WorkflowGraph } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Tệp JSON phải là một đối tượng workflow hợp lệ.' };
    }
    const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
    if (rawNodes.length === 0) {
      return { ok: false, error: 'Workflow không có danh sách nodes.' };
    }

    const nodes: WorkflowNode[] = rawNodes.map((item, idx) => {
      const rec = item as Record<string, unknown>;
      const pos = Array.isArray(rec.position) ? rec.position : null;
      const x = typeof rec.x === 'number' ? rec.x : pos && typeof pos[0] === 'number' ? pos[0] : 60 + idx * 260;
      const y = typeof rec.y === 'number' ? rec.y : pos && typeof pos[1] === 'number' ? pos[1] : 180;
      const kind = mapRawNodeKind(rec.kind ?? rec.type);
      const id = String(rec.id || rec.name || `node-${idx + 1}`);
      const label = String(rec.label || rec.name || `Bước ${idx + 1}`);
      const subtitle = String(rec.subtitle || rec.type || kind.toUpperCase());
      const params = (rec.config ?? rec.parameters ?? {}) as WorkflowNode['config'];
      return { id, kind, label, subtitle, x, y, config: params };
    });

    const nodeIds = new Set(nodes.map((n) => n.id));
    const edges: WorkflowEdge[] = [];

    if (Array.isArray(parsed.edges)) {
      parsed.edges.forEach((e, idx) => {
        const rec = e as Record<string, unknown>;
        const source = String(rec.source || rec.from || '');
        const target = String(rec.target || rec.to || '');
        if (nodeIds.has(source) && nodeIds.has(target)) {
          edges.push({ id: String(rec.id || `edge-${idx + 1}`), source, target });
        }
      });
    } else if (Array.isArray(parsed.connections)) {
      parsed.connections.forEach((c, idx) => {
        const rec = c as Record<string, unknown>;
        const source = String(rec.from || rec.source || '');
        const target = String(rec.to || rec.target || '');
        if (nodeIds.has(source) && nodeIds.has(target)) {
          edges.push({ id: String(rec.id || `edge-${idx + 1}`), source, target });
        }
      });
    } else if (parsed.connections && typeof parsed.connections === 'object') {
      // n8n native connections map: { [sourceName]: { main: [[{ node: targetName }]] } }
      const nameToId = new Map(nodes.map((n) => [n.label, n.id]));
      Object.entries(parsed.connections as Record<string, unknown>).forEach(([srcName, connObj]) => {
        const srcId = nameToId.get(srcName) ?? (nodeIds.has(srcName) ? srcName : '');
        const main = (connObj as { main?: Array<Array<{ node?: string }>> })?.main;
        if (!srcId || !Array.isArray(main)) return;
        main.forEach((branch) => {
          if (!Array.isArray(branch)) return;
          branch.forEach((hop) => {
            const tgtName = String(hop?.node || '');
            const tgtId = nameToId.get(tgtName) ?? (nodeIds.has(tgtName) ? tgtName : '');
            if (tgtId) {
              edges.push({ id: `n8n-${srcId}-${tgtId}-${edges.length}`, source: srcId, target: tgtId });
            }
          });
        });
      });
    }

    return {
      ok: true,
      graph: {
        id: String(parsed.id || `wf-${Date.now().toString(36)}`),
        name: String(parsed.name || 'Imported Workflow'),
        description: String(parsed.description || 'Quy trình nhập từ định dạng OpenBot / n8n JSON.'),
        category: String(parsed.category || 'Tùy chỉnh'),
        updatedAt: new Date().toISOString(),
        nodes,
        edges,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Lỗi cú pháp JSON: ${err.message}` : 'Không thể phân tích JSON workflow.',
    };
  }
}

export function createBlankWorkflow(name = 'Quy trình mới'): WorkflowGraph {
  const id = `wf-${Date.now().toString(36)}`;
  return {
    id,
    name,
    description: 'Quy trình tự động hóa khởi tạo mới — bấm chọn từng nút để cấu hình.',
    category: 'Tùy chỉnh',
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: `${id}-trigger`,
        kind: 'trigger',
        label: 'Trigger',
        subtitle: 'Khi có lệnh hoặc lịch chạy',
        x: 60,
        y: 190,
        config: { schedule: 'manual' },
      },
      {
        id: `${id}-agent`,
        kind: 'agent',
        label: 'Atlas · Điều phối',
        subtitle: 'Phân tích yêu cầu đầu vào',
        x: 360,
        y: 190,
        config: { agentId: 'atlas', prompt: 'Phân tích ngữ cảnh và lập kế hoạch thực thi.' },
      },
      {
        id: `${id}-output`,
        kind: 'output',
        label: 'Output',
        subtitle: 'Trả kết quả về Chat Space',
        x: 660,
        y: 190,
        config: { outputTarget: 'chat:active' },
      },
    ],
    edges: [
      { id: `${id}-e1`, source: `${id}-trigger`, target: `${id}-agent` },
      { id: `${id}-e2`, source: `${id}-agent`, target: `${id}-output` },
    ],
  };
}
