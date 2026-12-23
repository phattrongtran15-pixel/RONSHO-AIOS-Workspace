/**
 * Vietnamese Natural-Language -> OpenBot 9-Node Workflow Auto-Builder (Wave 2)
 * Compiles plain Vietnamese operational intent into a valid 9-Node WorkflowGraph
 * with mandatory Approval Gate support when write/release/report intent is detected.
 */

import type { WorkflowEdge, WorkflowGraph, WorkflowNode } from './workflowModel';

interface ParsedIntent {
  title: string;
  triggerLabel: string;
  triggerSubtitle: string;
  schedule: string;
  needsCondition: boolean;
  needsApproval: boolean;
  needsVisionOrTool: boolean;
  outputLabel: string;
  outputTarget: string;
}

function detectSchedule(text: string): { label: string; subtitle: string; cron: string } {
  const lower = text.toLowerCase();
  const hourMatch = lower.match(/(\d{1,2})\s*(?:h|giờ)/);
  if (hourMatch) {
    const hh = Math.min(23, Math.max(0, Number(hourMatch[1])));
    return {
      label: `Lịch định kỳ ${String(hh).padStart(2, '0')}:00`,
      subtitle: `Cron hàng ngày · ${String(hh).padStart(2, '0')}:00`,
      cron: `0 ${hh} * * *`,
    };
  }
  if (/(mỗi ngày|hàng ngày|sáng|tối|định kỳ|cron|lịch)/.test(lower)) {
    return {
      label: 'Kích hoạt theo lịch',
      subtitle: 'Cron tự động · 08:00 hàng ngày',
      cron: '0 8 * * *',
    };
  }
  if (/(webhook|github|issue|pr|tin nhắn|khi có)/.test(lower)) {
    return {
      label: 'Sự kiện Webhook / Kênh',
      subtitle: 'Tự kích hoạt khi có sự kiện mới',
      cron: 'event:webhook',
    };
  }
  return {
    label: 'Lệnh tiếng Việt từ Anh Ron',
    subtitle: 'Kích hoạt theo yêu cầu (1-chạm)',
    cron: 'manual',
  };
}

function parseVietnameseIntent(rawPrompt: string): ParsedIntent {
  const clean = rawPrompt.trim().replace(/\s+/g, ' ');
  const lower = clean.toLowerCase();
  const sched = detectSchedule(clean);

  const needsCondition = /(nếu|kiểm tra|đối chiếu|lọc|lỗi|trôi|drift|phát hiện|so sánh)/.test(lower);
  const needsApproval =
    /(duyệt|chốt|phê duyệt|dừng|chờ|merge|xóa|đẩy|triển khai|gửi|xuất|báo cáo)/.test(lower);
  const needsVisionOrTool =
    /(ảnh|màn hình|vision|quét|recon|github|db|chat|lịch sử|tệp|mcp|trinh sát)/.test(lower);

  const shortName =
    clean.length > 44 ? `${clean.slice(0, 42).trim()}…` : clean || 'Quy trình Tự động Gen 3';

  let outputLabel = 'Xuất Kết quả & Lưu Sổ cái';
  let outputTarget = 'library:auto-flow-report.md';
  if (/(báo cáo|report|pdf|tổng hợp)/.test(lower)) {
    outputLabel = 'Xuất Báo cáo + Biên lai SHA-256';
    outputTarget = 'library:executive-report.md';
  } else if (/(github|pr|issue)/.test(lower)) {
    outputLabel = 'Cập nhật GitHub Issue / PR';
    outputTarget = 'github:RON-AIOS#67';
  } else if (/(luật|rule|governance|chính sách)/.test(lower)) {
    outputLabel = 'Đề xuất Luật CANDIDATE_SHADOW';
    outputTarget = 'governance:gen3_compiler';
  }

  return {
    title: `Auto-Flow · ${shortName}`,
    triggerLabel: sched.label,
    triggerSubtitle: sched.subtitle,
    schedule: sched.cron,
    needsCondition,
    needsApproval,
    needsVisionOrTool,
    outputLabel,
    outputTarget,
  };
}

export function buildWorkflowFromVietnamese(rawPrompt: string): WorkflowGraph {
  const clean = rawPrompt.trim();
  const intent = parseVietnameseIntent(clean);
  const uid = `af-${Date.now().toString(36)}`;
  const nodes: WorkflowNode[] = [];
  const edges: WorkflowEdge[] = [];

  let cursorX = 36;
  const centerY = 176;
  const stepX = 258;

  const pushNode = (node: WorkflowNode) => {
    nodes.push(node);
  };
  const link = (source: string, target: string, label?: string) => {
    edges.push({ id: `${uid}-e-${edges.length + 1}`, source, target, label });
  };

  // 1. Trigger node
  const trigId = `${uid}-trigger`;
  pushNode({
    id: trigId,
    kind: 'trigger',
    label: intent.triggerLabel,
    subtitle: intent.triggerSubtitle,
    x: cursorX,
    y: centerY,
    config: { schedule: intent.schedule, prompt: clean },
  });
  cursorX += stepX;

  // 2. Agent / Tool intake node
  const agentId = `${uid}-agent`;
  pushNode({
    id: agentId,
    kind: 'agent',
    label: 'Điều phối A2A (4-Nhà $0)',
    subtitle: 'Groq · OpenRouter Free · CF · Gemini',
    x: cursorX,
    y: intent.needsVisionOrTool ? centerY - 72 : centerY,
    config: {
      agentId: 'ron-a2a-router',
      model: 'four_house_free_router',
      prompt: clean,
    },
  });
  link(trigId, agentId, 'Nhận lệnh');

  let prevMergeSources: string[] = [agentId];

  if (intent.needsVisionOrTool) {
    const toolId = `${uid}-tool`;
    pushNode({
      id: toolId,
      kind: 'tool',
      label: 'Quét Dữ liệu / Recon B02',
      subtitle: 'Chat Truth · Vision Map · MCP :8001',
      x: cursorX,
      y: centerY + 86,
      config: { toolName: 'ronsho.recon_and_telemetry', prompt: clean },
    });
    link(trigId, toolId, 'Thu bằng chứng');
    prevMergeSources = [agentId, toolId];
  }
  cursorX += stepX;

  // 3. LLM synthesis or Condition check
  const llmId = `${uid}-llm`;
  pushNode({
    id: llmId,
    kind: intent.needsCondition ? 'condition' : 'llm',
    label: intent.needsCondition ? 'Kiểm chéo & Soi Lệch' : 'Hội đồng LLM Tổng hợp',
    subtitle: intent.needsCondition
      ? 'Đối chiếu Tuyên ngôn ↔ Vật chất'
      : 'Phản biện đa nhà · Giữ ngân sách $0',
    x: cursorX,
    y: centerY,
    config: { model: 'auto-free-4house', prompt: clean },
  });
  for (const src of prevMergeSources) {
    link(src, llmId);
  }
  let lastId = llmId;
  cursorX += stepX;

  // 4. Approval gate (Fail-closed human checkpoint)
  if (intent.needsApproval) {
    const approvalId = `${uid}-approval`;
    pushNode({
      id: approvalId,
      kind: 'approval',
      label: 'Cổng Duyệt Chủ quyền',
      subtitle: 'Dừng chờ xác nhận · GP-07 SHA-256',
      x: cursorX,
      y: centerY,
      config: { prompt: 'Kiểm tra bằng chứng & bấm Chấp thuận trước khi chốt.' },
    });
    link(lastId, approvalId, 'Chờ duyệt');
    lastId = approvalId;
    cursorX += stepX;
  }

  // 5. Output node
  const outId = `${uid}-output`;
  pushNode({
    id: outId,
    kind: 'output',
    label: intent.outputLabel,
    subtitle: intent.outputTarget,
    x: cursorX,
    y: centerY,
    config: { outputTarget: intent.outputTarget },
  });
  link(lastId, outId, 'Hoàn tất');

  return {
    id: uid,
    name: intent.title,
    description: `Tự động dựng từ lệnh tiếng Việt: "${clean}"`,
    category: 'Auto-Flow Gen 3',
    updatedAt: new Date().toISOString(),
    nodes,
    edges,
  };
}
