export type SubTab = 'chessboard' | 'governance' | 'channel' | 'llm' | 'sessions' | 'truth' | 'dictionary' | 'stream' | 'audit';

export const fmtNum = (n: unknown) => Number(n || 0).toLocaleString('vi-VN');

export function platformLabel(p: string): string {
  const key = (p || '').trim().toLowerCase();
  const labels: Record<string, string> = {
    chatgpt: 'ChatGPT Web',
    chatgpt_web: 'ChatGPT Web',
    gemini: 'Gemini Web',
    gemini_web: 'Gemini Web',
    ai_studio: 'AI Studio',
    antigravity: 'Antigravity IDE',
    antigravity_exec: 'Antigravity IDE',
    kilo_cli: 'Kilo CLI',
    kilo: 'Kilo CLI',
    goose_cli: 'Goose CLI',
    goose: 'Goose CLI',
    codex_cli: 'Codex CLI',
    codex: 'Codex CLI',
    claude_code: 'Claude Code',
    claude: 'Claude Code',
    opencode_cli: 'OpenCode CLI',
    opencode: 'OpenCode CLI',
    gemini_cli: 'Gemini CLI',
    notion: 'Notion',
    head_of_matrix: 'Head of Matrix',
  };
  return labels[key] || p || 'Khác';
}

export function parseModelMeta(rawModel: string): { known: boolean; name: string; reasoning: string | null } {
  const cleaned = (rawModel || '').trim().replace(/^models\//i, '');
  const low = cleaned.toLowerCase();
  if (!cleaned || low === 'gemini-web' || low === 'gemini-aistudio' || low === 'unknown') {
    return { known: false, name: 'Chưa rõ trong DB', reasoning: null };
  }
  let reasoning: string | null = null;
  let base = cleaned;
  if (low.includes('thinking')) {
    reasoning = 'Thinking';
    base = cleaned.replace(/-?thinking/i, '');
  } else if (low.endsWith('-pro')) {
    reasoning = 'Pro';
    base = cleaned.replace(/-pro$/i, '');
  } else if (low.includes('instant')) {
    reasoning = 'Instant';
    base = cleaned.replace(/-?instant/i, '');
  } else if (low.includes('mini')) {
    reasoning = 'Mini';
  }
  return { known: true, name: base || cleaned, reasoning };
}

export function formatDateAndAge(bucket: string): { dateStr: string; ageStr: string } {
  if (!bucket || bucket.length < 10) return { dateStr: '—', ageStr: '—' };
  const datePart = bucket.slice(0, 10);
  const hourPart = bucket.length >= 13 ? bucket.slice(11, 13) : '';
  const [y, m, d] = datePart.split('-');
  const dateStr = y && m && d ? `${d}/${m}/${y}${hourPart ? ` · ${hourPart}h` : ''}` : bucket;
  const parsed = new Date(`${datePart}T${hourPart || '00'}:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return { dateStr, ageStr: '—' };
  const diffDays = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 86_400_000));
  const ageStr = diffDays === 0 ? 'Hôm nay' : `${diffDays} ngày`;
  return { dateStr, ageStr };
}

export function dominoBadge(kind: string): { cls: string; label: string; short: string } {
  switch ((kind || '').toUpperCase()) {
    case 'SUPERSEDES':
      return { cls: 'bg-orange-500/15 text-orange-300 border-orange-500/40', label: 'Thay thế trực tiếp (SUPERSEDES)', short: 'Thay thế' };
    case 'REINFORCES':
      return { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', label: 'Hội tụ / Củng cố (REINFORCES)', short: 'Hội tụ' };
    case 'EXTENDS':
      return { cls: 'bg-teal-500/15 text-teal-300 border-teal-500/40', label: 'Mở rộng / Kế thừa (EXTENDS)', short: 'Mở rộng' };
    case 'CONTRADICTS':
      return { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40', label: 'Mâu thuẫn trạng thái (CONTRADICTS)', short: 'Mâu thuẫn' };
    case 'ANTAGONIZES':
      return { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40', label: 'Đối kháng trực diện (ANTAGONIZES)', short: 'Đối kháng' };
    case 'CASCADES_TO':
      return { cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40', label: 'Lan truyền Domino / Cánh bướm (CASCADES_TO)', short: 'Lan truyền' };
    default:
      return { cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35', label: 'Đồng thuận (CONSISTENT)', short: 'Đồng thuận' };
  }
}

export const TAB_GUIDE: Record<SubTab, string> = {
  chessboard: 'Bản đồ Tri thức Hội thoại: 10 Mô-đun Lõi & Trụ cột, Kho Ý tưởng 4 Trạng thái và Sổ Quy tắc & Mâu thuẫn. Phân tích Phụ thuộc Mã nguồn đã chuyển sang SYS-07; Kiểm thử Chủ động đã chuyển sang SYS-05.',
  governance: 'Bộ Biên dịch Luật Máy Gen 3: Biến tuyên ngôn chat thành luật thực thi (CANDIDATE_SHADOW -> ENFORCED) phủ 100% AI theo RON-SHO Standard để tiến tới Zero-Memory.',
  channel: 'Kênh Điều phối Multi-Agent (#67): Mở rộng vòng xoay #0 RON + 2..20 AI Agents, tự động chuyển làn DEADLOCK_HANDOFF và giám sát trực tiếp nối mạch 10/10 Core Blocks (:8001).',
  llm: 'Phân tích Ngữ nghĩa AI: Đọc kho lịch sử hội thoại, tự động gộp chủ thể trùng lặp và tự đóng các sự cố đã được xử lý.',
  sessions: 'Danh sách phiên hội thoại kèm ngày trao đổi, số lượt tương tác, mô hình AI thực tế và mã công việc liên kết từ SYS-02.',
  truth: 'Trạng thái Hiện hành: Mỗi thực thể hiển thị 1 dòng đại diện trạng thái đang hiệu lực, công việc xử lý và số lần thay đổi.',
  stream: 'Dòng sự kiện & Tương tác Liên đới: Theo dõi quan hệ thay thế, củng cố, mở rộng hoặc mâu thuẫn dưới dạng Bảng, Thẻ hoặc Đồ thị.',
  dictionary: 'Từ điển Thực thể 3 Chiều: Quản lý chuẩn hóa tên gọi, gộp thực thể trùng lặp và phát hiện lệch trạng thái.',
  audit: 'Nhật ký Thay đổi (Audit Diff): Sổ cái tự ghi mọi lần cập nhật hoặc vô hiệu hóa quy tắc cũ.',
};

export interface EntityTypeFacet {
  type: string;
  code: string;
  count: number;
}

export function entityTypeBadge(code: string): { cls: string; code: string } {
  const c = (code || 'GEN').toUpperCase();
  switch (c) {
    case 'ARCH': return { cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40', code: 'ARCH' };
    case 'INFRA': return { cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40', code: 'INFRA' };
    case 'QA': return { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', code: 'QA' };
    case 'LAW': return { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40', code: 'LAW' };
    case 'OPS': return { cls: 'bg-sky-500/15 text-sky-300 border-sky-500/40', code: 'OPS' };
    case 'PRJ': return { cls: 'bg-orange-500/15 text-orange-300 border-orange-500/40', code: 'PRJ' };
    case 'SOP': return { cls: 'bg-violet-500/15 text-violet-300 border-violet-500/40', code: 'SOP' };
    case 'MOD': return { cls: 'bg-teal-500/15 text-teal-300 border-teal-500/40', code: 'MOD' };
    case 'FLOW': return { cls: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40', code: 'FLOW' };
    case 'ISS': case 'DEF': return { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40', code: c };
    default: return { cls: 'bg-slate-700/60 text-slate-300 border-slate-600/60', code: c };
  }
}

export function stateBadge(state: string): { cls: string; label: string } {
  switch ((state || '').toUpperCase()) {
    case 'LIVE_VERIFIED': case 'ACCEPTED': return { cls: 'border-teal-400/50 bg-teal-500/15 text-teal-200', label: 'Đã kiểm chứng' };
    case 'ACTIVE': return { cls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300', label: 'Đang chạy' };
    case 'ACTIVE_UNVERIFIED': return { cls: 'border-sky-500/40 bg-sky-500/15 text-sky-200', label: 'Chưa kiểm chứng' };
    case 'HOLD': case 'BLOCKED': return { cls: 'border-amber-500/45 bg-amber-500/15 text-amber-300', label: 'Tạm khóa (HOLD)' };
    case 'NEEDS_TRIAGE': return { cls: 'border-rose-500/50 bg-rose-500/15 text-rose-300', label: 'Cần xử lý' };
    case 'ROLLED_BACK': case 'RETIRED': return { cls: 'border-slate-600 bg-slate-800 text-slate-400', label: 'Đã thu hồi' };
    default: return { cls: 'border-slate-600 bg-slate-800 text-slate-300', label: state || '—' };
  }
}
