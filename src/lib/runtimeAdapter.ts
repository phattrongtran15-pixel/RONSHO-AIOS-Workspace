import { useEffect, useState } from 'react';

export type RuntimeMode = 'CLOUD_PREVIEW' | 'LOCAL_LIVE';

export interface RuntimeProbeResult {
  mode: RuntimeMode;
  checkedAtIso: string;
  latencyMs: number | null;
  endpoint: string;
  reason: string;
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);
const DEFAULT_HARNESS_URL = 'http://127.0.0.1:8001';
const PING_TIMEOUT_MS = 12000;
const LOCAL_HARNESS_OPTIN_KEY = 'ronsho_local_harness_autoprobing';

type ProbeListener = (res: RuntimeProbeResult) => void;
const listeners = new Set<ProbeListener>();

function notifyListeners(result: RuntimeProbeResult) {
  listeners.forEach((fn) => fn(result));
}

export function isLocalHostname(): boolean {
  return typeof window !== 'undefined' && LOCAL_HOSTNAMES.has(window.location.hostname);
}

function getConfiguredHarnessEnv(): string | null {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_LOCAL_HARNESS_URL;
  return envUrl && envUrl.trim() ? envUrl.trim() : null;
}

export function getHarnessEndpoint(): string {
  return getConfiguredHarnessEnv() || DEFAULT_HARNESS_URL;
}

let cachedProbe: RuntimeProbeResult | null = null;
let inFlightProbe: Promise<RuntimeProbeResult> | null = null;

export async function probeRuntimeMode(force = false): Promise<RuntimeProbeResult> {
  if (cachedProbe && !force) return cachedProbe;
  if (inFlightProbe && !force) return inFlightProbe;

  const runProbe = async (): Promise<RuntimeProbeResult> => {
    const endpoint = getHarnessEndpoint();
    const checkedAtIso = new Date().toISOString();

    // On remote mobile/Tailscale/LAN origins, probe same-origin proxy endpoints instead of 127.0.0.1
    if (!isLocalHostname()) {
      for (const relPath of ['/api/v2/aios-adapter/health', '/api/health']) {
        const proxyCtrl = new AbortController();
        const proxyTimer = setTimeout(() => proxyCtrl.abort(), PING_TIMEOUT_MS);
        const tProxy = performance.now();
        try {
          const proxyRes = await fetch(relPath, {
            method: 'GET',
            signal: proxyCtrl.signal,
            cache: 'no-store',
          });
          const msProxy = Math.round(performance.now() - tProxy);
          if (proxyRes.ok) {
            cachedProbe = {
              mode: 'LOCAL_LIVE',
              checkedAtIso,
              latencyMs: msProxy,
              endpoint: window.location.origin,
              reason: `Local Live qua Proxy (${msProxy}ms).`,
            };
            notifyListeners(cachedProbe);
            return cachedProbe;
          }
        } catch {
          // try next relative proxy path
        } finally {
          clearTimeout(proxyTimer);
        }
      }
      cachedProbe = {
        mode: 'CLOUD_PREVIEW',
        checkedAtIso,
        latencyMs: null,
        endpoint: typeof window !== 'undefined' ? window.location.origin : endpoint,
        reason: 'Chế độ Cloud Preview đang kích hoạt — sử dụng Snapshot xác thực (0 lỗi kết nối :8001).',
      };
      notifyListeners(cachedProbe);
      return cachedProbe;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PING_TIMEOUT_MS);
    const t0 = performance.now();
    try {
      const res = await fetch(endpoint + '/health', {
        method: 'GET',
        signal: ctrl.signal,
        cache: 'no-store',
      });
      const ms = Math.round(performance.now() - t0);
      if (res.ok) {
        try {
          window.localStorage.setItem(LOCAL_HARNESS_OPTIN_KEY, '1');
        } catch {
          // ignore
        }
        cachedProbe = {
          mode: 'LOCAL_LIVE',
          checkedAtIso,
          latencyMs: ms,
          endpoint,
          reason: `Local Live :8001 đang trực tuyến (${ms}ms).`,
        };
      } else {
        cachedProbe = {
          mode: 'CLOUD_PREVIEW',
          checkedAtIso,
          latencyMs: ms,
          endpoint,
          reason: `Local Bridge HTTP ${res.status} — tự động giữ Cloud Preview Snapshot.`,
        };
      }
    } catch {
      try {
        window.localStorage.removeItem(LOCAL_HARNESS_OPTIN_KEY);
      } catch {
        // ignore
      }
      cachedProbe = {
        mode: 'CLOUD_PREVIEW',
        checkedAtIso,
        latencyMs: null,
        endpoint,
        reason: 'Backend :8001 chưa phản hồi — bấm Thử kết nối lại để đồng bộ Local Live.',
      };
    } finally {
      clearTimeout(timer);
    }
    notifyListeners(cachedProbe);
    return cachedProbe;
  };

  inFlightProbe = runProbe().finally(() => {
    inFlightProbe = null;
  });
  return inFlightProbe;
}

export function useRuntimeMode(): RuntimeProbeResult {
  const [state, setState] = useState<RuntimeProbeResult>(
    () =>
      cachedProbe ?? {
        mode: 'CLOUD_PREVIEW',
        checkedAtIso: new Date().toISOString(),
        latencyMs: null,
        endpoint: getHarnessEndpoint(),
        reason: 'Đang xác nhận chế độ vận hành...',
      }
  );
  useEffect(() => {
    let alive = true;
    const onUpdate: ProbeListener = (next) => {
      if (alive) setState(next);
    };
    listeners.add(onUpdate);
    void probeRuntimeMode().then((r) => {
      if (alive) setState(r);
    });
    return () => {
      alive = false;
      listeners.delete(onUpdate);
    };
  }, []);
  return state;
}

export async function sendCloudAwareChatMessage(
  prompt: string,
  mode: RuntimeMode,
  modelName = 'Gemini 2.5 Flash (Free Pool)'
): Promise<{ reply: string; latencyMs: number; source: RuntimeMode }> {
  const t0 = performance.now();
  if (mode === 'LOCAL_LIVE') {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 3000);
    try {
      const r = await fetch(getHarnessEndpoint() + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, model: modelName }),
        signal: c.signal,
      });
      if (r.ok) {
        const d = (await r.json()) as { reply?: string };
        return {
          reply: d.reply || 'Đã nhận phản hồi trực tiếp từ Local Harness.',
          latencyMs: Math.round(performance.now() - t0),
          source: 'LOCAL_LIVE',
        };
      }
    } catch {
      // fall through cleanly to Cloud Preview responder
    } finally {
      clearTimeout(t);
    }
  }

  await new Promise((res) => setTimeout(res, 180));
  const clean = prompt.trim();
  const lo = clean.toLowerCase();

  let reply =
    `[${modelName} · Cloud Preview]\n` +
    `Đã tiếp nhận yêu cầu: "${clean}".\n` +
    `• Trạng thái hiện tại: Cloud Preview Snapshot (không cần Paid API Key).\n` +
    `• Gợi ý thao tác nhanh: Mở tab Routing 43 để đổi tuyến model, hoặc mở BlockNote để lưu kết quả thành tài liệu khối.`;

  if (lo.includes('p0') || lo.includes('nghẽn') || lo.includes('cảnh báo') || lo.includes('duyệt') || lo.includes('t4')) {
    reply =
      `[${modelName} · Phân tích Điểm nghẽn & T4]\n` +
      `1. Hàng đợi phê duyệt T4 & Kiểm định GP-07 đang được phân tách sạch khỏi các việc đã hủy/thay thế.\n` +
      `2. Khuyến nghị ưu tiên: Xử lý các điểm nóng P0 trước, sau đó kiểm tra khóa file FCFS trong mục Giám sát 5-Trụ (SYS-05).\n` +
      `3. Có thể bấm "Mở trang" hoặc chuyển sang tab BlockNote bên cạnh để lập biên bản xử lý.`;
  } else if (lo.includes('wave') || lo.includes('kpi') || lo.includes('miền') || lo.includes('mien') || lo.includes('tổng quan')) {
    reply =
      `[${modelName} · Báo cáo 3 Miền & Wave 4/5]\n` +
      `• System Control: 6 tab (54 mô-đun) — Sẵn sàng 100%.\n` +
      `• AI Space: 3 tab (29 mô-đun · BlockNote + Routing 43 + 3D) — Sẵn sàng 96%.\n` +
      `• More & Dự án: 2 tab (33 hạng mục · Mode Studio & Settings) — Sẵn sàng 95%.\n` +
      `Wave 4 & Wave 5 đang hoạt động đồng bộ trên Unified OS Shell.`;
  } else if (lo.includes('model') || lo.includes('routing') || lo.includes('43') || lo.includes('gemini') || lo.includes('groq')) {
    reply =
      `[${modelName} · Visual Routing Studio 43 Models]\n` +
      `• Tổng 43 model phân bổ qua 4 Cloud Free Pools: Gemini Free Pool, Groq / Cerebras, OpenRouter Free, Cloudflare Free.\n` +
      `• Chuỗi dự phòng tự động ưu tiên chéo hãng (Cross-Provider Failover) đảm bảo không sập luồng khi 1 pool chạm hạn mức.\n` +
      `• Đang chạy giả lập Cloud Preview không tốn phí và không cần Paid API Key.`;
  } else if (lo.includes('blocknote') || lo.includes('note') || lo.includes('tóm tắt') || lo.includes('tài liệu')) {
    reply =
      `[${modelName} · Trợ lý Tài liệu BlockNote]\n` +
      `• Đã đọc cấu trúc trang tài liệu hiện tại (Mantine 9 + Tailwind 4 layer isolation).\n` +
      `• Đề xuất 3 hạng mục hành động:\n` +
      `  1. Chốt danh sách điểm nóng P0 tại Tổng quan Điều hành.\n` +
      `  2. Ghim model Tier S chủ lực trong Visual Routing Studio.\n` +
      `  3. Xuất bản báo cáo định kỳ HTML/PDF tại Studio Báo cáo.`;
  }

  return {
    reply,
    latencyMs: Math.round(performance.now() - t0),
    source: 'CLOUD_PREVIEW',
  };
}
