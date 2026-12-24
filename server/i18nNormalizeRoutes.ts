import crypto from 'node:crypto';
import fs from 'node:fs';
import { Router } from 'express';

const HAS_VI_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

const GLOSSARY: Array<{ vi: string; en: string; header_en: string }> = [
  { vi: 'Hội thoại AI', en: 'AI Chat', header_en: 'AI Chat' },
  { vi: 'Phòng họp Đa AI', en: 'Multi-Agent Room', header_en: 'Multi-Agent Room' },
  { vi: 'Tài liệu & Quy trình', en: 'Documents & SOPs', header_en: 'Documents & SOPs' },
  { vi: 'Dự án & Sản phẩm', en: 'Projects & Products', header_en: 'Projects & Products' },
  { vi: 'Bảng Công việc', en: 'Task Board', header_en: 'Task Board' },
  { vi: 'Điều phối Công việc', en: 'Task Dispatch', header_en: 'Task Dispatch' },
  { vi: 'Kiểm định Chất lượng', en: 'Quality Assurance', header_en: 'Quality Assurance' },
  { vi: 'Định tuyến Mô hình', en: 'Model Routing', header_en: 'Model Routing' },
  { vi: 'Tạo Tự động hóa', en: 'Automation Builder', header_en: 'Automation Builder' },
  { vi: 'Lịch chạy Tự động', en: 'Scheduled Jobs', header_en: 'Scheduled Jobs' },
  { vi: 'Nhật ký Thực thi', en: 'Execution Trace', header_en: 'Execution Trace' },
  { vi: 'Biên dịch Quy tắc', en: 'Rules Compiler', header_en: 'Rules Compiler' },
  { vi: 'Bộ nhớ & Ngữ cảnh', en: 'Memory & Context', header_en: 'Memory & Context' },
  { vi: 'Quét Tuân thủ', en: 'Compliance Scanner', header_en: 'Compliance Scanner' },
  { vi: 'Tổng quan Điều hành', en: 'Executive Dashboard', header_en: 'Executive Dashboard' },
  { vi: 'Sức khỏe Hệ thống', en: 'System Health', header_en: 'System Health' },
  { vi: 'Kiến trúc Hệ thống', en: 'System Architecture', header_en: 'System Architecture' },
  { vi: 'Công cụ & Tích hợp', en: 'Tools & Integrations', header_en: 'Tools & Integrations' },
  { vi: 'Quản trị Tài sản', en: 'Asset Inventory', header_en: 'Asset Inventory' },
  { vi: 'Báo cáo & Xuất tệp', en: 'Reports & Exports', header_en: 'Reports & Exports' },
  { vi: 'Tiện ích AI Mở rộng', en: 'Extended AI Tools', header_en: 'Extended AI Tools' },
  { vi: 'Kiểm tra trạng thái', en: 'Status check', header_en: 'Status Check' },
  { vi: 'Chạy tiếp', en: 'Resume', header_en: 'Action' },
  { vi: 'Tạm giữ', en: 'Pause', header_en: 'Action' },
  { vi: 'Đóng/Hủy', en: 'Cancel', header_en: 'Action' },
  { vi: 'Kiểm tra trạng thái hệ thống hàng ngày', en: 'Daily system health check', header_en: 'Daily System Health Check' },
  { vi: 'Báo cáo sức khỏe hệ thống hàng ngày', en: 'Daily system health report', header_en: 'Daily System Health Report' },
  { vi: 'Báo cáo trạng thái hệ thống hàng ngày', en: 'Daily system status report', header_en: 'Daily System Status Report' },
];

const TOKEN_PAIRS: Array<[RegExp, string, string]> = [
  [/kiểm tra/gi, 'check', 'kiểm tra'],
  [/trạng thái/gi, 'status', 'trạng thái'],
  [/hệ thống/gi, 'system', 'hệ thống'],
  [/báo cáo/gi, 'report', 'báo cáo'],
  [/mỗi sáng/gi, 'every morning', 'mỗi sáng'],
  [/hàng ngày/gi, 'daily', 'hàng ngày'],
  [/tự động/gi, 'automated', 'tự động'],
  [/quy trình/gi, 'workflow', 'quy trình'],
  [/cảnh báo/gi, 'alert', 'cảnh báo'],
  [/gửi/gi, 'send', 'gửi'],
  [/tạo mới/gi, 'create', 'tạo mới'],
];

export interface NormalizedRecord {
  ok: true;
  source_text: string;
  detected_lang: 'vi' | 'en';
  vi: string;
  en: string;
  header_en: string;
  domain: string;
  tier: 'cache' | 'glossary' | 'llm' | 'deterministic';
}

const memCache = new Map<string, NormalizedRecord>();

function readToken(): string | null {
  if (process.env.RON_BRIDGE_TOKEN?.trim()) return process.env.RON_BRIDGE_TOKEN.trim();
  try {
    return fs.readFileSync('C:\\Users\\phatt\\AppData\\Local\\RONAIOS\\ronaios_api_token.txt', 'utf8').trim() || null;
  } catch {
    return null;
  }
}

function toHeaderEn(enText: string): string {
  const words = enText.trim().split(/\s+/).filter(Boolean).slice(0, 5);
  return words.map((w) => (w.length > 1 ? w[0].toUpperCase() + w.slice(1) : w.toUpperCase())).join(' ') || 'Item';
}

async function callBridgeLlmNormalize(
  bridgeUrl: string,
  text: string,
  detected: 'vi' | 'en'
): Promise<{ vi: string; en: string; header_en: string } | null> {
  try {
    const token = readToken();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5500);
    const resp = await fetch(`${bridgeUrl.replace(/\/$/, '')}/api/v2/chatbot/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'Normalize input into corporate JSON ONLY: {"vi":"...","en":"...","header_en":"2-4 word English header"}. Keep numbers, ports (:8001), IDs verbatim.',
        messages: [{ role: 'user', text: `Source(${detected}): ${text.slice(0, 260)}` }],
        allow_fallback: true,
      }),
    });
    clearTimeout(t);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { reply?: string; text?: string };
    const raw = String(data.reply || data.text || '');
    const match = raw.match(/\{[\s\S]*?\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]) as { vi?: string; en?: string; header_en?: string };
    if (!parsed.vi || !parsed.en) return null;
    return {
      vi: String(parsed.vi).trim(),
      en: String(parsed.en).trim(),
      header_en: String(parsed.header_en || toHeaderEn(parsed.en)).trim(),
    };
  } catch {
    return null;
  }
}

async function normalizeOne(
  bridgeUrl: string,
  rawText: string,
  domain = 'body',
  allowLlm = true
): Promise<NormalizedRecord> {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  const key = crypto.createHash('sha256').update(`${domain}::${clean}`).digest('hex');
  const cached = memCache.get(key);
  if (cached) return { ...cached, tier: 'cache' };

  const detected: 'vi' | 'en' = HAS_VI_RE.test(clean) ? 'vi' : 'en';
  const low = clean.toLowerCase();
  const gloss = GLOSSARY.find((g) => g.vi.toLowerCase() === low || g.en.toLowerCase() === low);
  if (gloss) {
    const rec: NormalizedRecord = { ok: true, source_text: clean, detected_lang: detected, ...gloss, domain, tier: 'glossary' };
    memCache.set(key, rec);
    return rec;
  }

  let vi = clean;
  let en = clean;
  if (detected === 'vi') {
    for (const [re, enTok] of TOKEN_PAIRS) en = en.replace(re, enTok);
  } else {
    for (const [, enTok, viTok] of TOKEN_PAIRS) {
      vi = vi.replace(new RegExp(`\\b${enTok}\\b`, 'gi'), viTok);
    }
  }

  let tier: NormalizedRecord['tier'] = vi !== en ? 'glossary' : 'deterministic';
  if (allowLlm && (HAS_VI_RE.test(en) || vi === en)) {
    const llm = await callBridgeLlmNormalize(bridgeUrl, clean, detected);
    if (llm) {
      vi = llm.vi;
      en = llm.en;
      const rec: NormalizedRecord = {
        ok: true, source_text: clean, detected_lang: detected,
        vi, en, header_en: llm.header_en, domain, tier: 'llm',
      };
      memCache.set(key, rec);
      return rec;
    }
  }

  const fallbackRec: NormalizedRecord = {
    ok: true, source_text: clean, detected_lang: detected,
    vi, en, header_en: toHeaderEn(en), domain, tier,
  };
  memCache.set(key, fallbackRec);
  return fallbackRec;
}

export function createI18nNormalizeRouter(bridgeUrl: string): Router {
  const router = Router();

  router.get('/glossary', (_req, res) => {
    res.json({ ok: true, count: GLOSSARY.length, entries: GLOSSARY });
  });

  router.post('/normalize', async (req, res) => {
    const body = (req.body || {}) as { text?: string; texts?: string[]; domain?: string; use_llm?: boolean };
    const domain = String(body.domain || 'body');
    const allowLlm = body.use_llm !== false;
    if (Array.isArray(body.texts)) {
      const items = await Promise.all(body.texts.slice(0, 30).map((t) => normalizeOne(bridgeUrl, String(t || ''), domain, allowLlm)));
      res.json({ ok: true, count: items.length, items });
      return;
    }
    const single = await normalizeOne(bridgeUrl, String(body.text || ''), domain, allowLlm);
    res.json(single);
  });

  return router;
}
