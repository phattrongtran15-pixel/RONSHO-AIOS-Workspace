import React, { useCallback, useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Chrome,
  ExternalLink,
  FlaskConical,
  Globe,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

interface GWorkspacePluginInfo {
  installed: boolean;
  authenticated: boolean;
  binary_path: string | null;
  auth_status: string;
  auth_message?: string;
  login_command?: string | null;
}

interface GWorkspaceStatusPayload {
  ok: boolean;
  installed_count: number;
  authenticated_count: number;
  total_services: number;
  antigravity_dir?: string;
  plugins: Record<string, GWorkspacePluginInfo>;
}

const SERVICE_META: Array<{ key: string; label: string; testHint: string }> = [
  { key: "gdrive", label: "Google Drive", testHint: "Đọc 3 file gần nhất" },
  { key: "gdocs", label: "Google Docs", testHint: "Kiểm tra quyền Docs" },
  { key: "gsheets", label: "Google Sheets", testHint: "Kiểm tra quyền Sheets" },
  { key: "gslides", label: "Google Slides", testHint: "Kiểm tra quyền Slides" },
  { key: "gmail", label: "Gmail", testHint: "Đọc danh sách nhãn" },
  { key: "gcalendar", label: "Google Calendar", testHint: "Đọc lịch hôm nay" },
];

export const GoogleWorkspacePanel: React.FC = () => {
  const [status, setStatus] = useState<GWorkspaceStatusPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [busySvc, setBusySvc] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [testOutput, setTestOutput] = useState<{ service: string; ok: boolean; text: string } | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch("/api/v1/workspace/gworkspace/status");
      const data = (await resp.json()) as GWorkspaceStatusPayload;
      if (data && data.ok) {
        setStatus(data);
      }
    } catch (err) {
      setNotice({ kind: "err", text: `Không đọc được trạng thái Google Workspace: ${String(err)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleLogin = async (service: string) => {
    setBusySvc(`login:${service}`);
    setNotice(null);
    try {
      const resp = await fetch("/api/v1/workspace/gworkspace/auth-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service }),
      });
      const data = (await resp.json()) as { ok?: boolean; message?: string; error?: string };
      if (data.ok) {
        setNotice({
          kind: "ok",
          text:
            data.message ||
            `Đã mở cửa sổ Google OAuth cho ${service} trên máy chủ. Xong anh bấm "Kiểm tra lại".`,
        });
      } else {
        setNotice({ kind: "err", text: data.error || `Không thể mở đăng nhập cho ${service}.` });
      }
    } catch (err) {
      setNotice({ kind: "err", text: `Lỗi gọi auth-login: ${String(err)}` });
    } finally {
      setBusySvc(null);
    }
  };

  const handleSmokeTest = async (service: string) => {
    setBusySvc(`test:${service}`);
    setTestOutput(null);
    try {
      const resp = await fetch("/api/v1/workspace/gworkspace/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service }),
      });
      const data = (await resp.json()) as { ok?: boolean; output?: string; error?: string };
      setTestOutput({
        service,
        ok: Boolean(data.ok),
        text: (data.output || data.error || "Không có phản hồi.").slice(0, 900),
      });
    } catch (err) {
      setTestOutput({ service, ok: false, text: `Lỗi test ${service}: ${String(err)}` });
    } finally {
      setBusySvc(null);
    }
  };

  const authCount = status?.authenticated_count ?? 0;
  const totalCount = status?.total_services ?? 6;

  return (
    <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Globe className="w-4 h-4 text-[#FF790F] shrink-0" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Google Workspace (Antigravity CLI)
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                authCount > 0
                  ? "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]"
                  : "bg-[#FF790F]/15 text-[#B45309] dark:text-[#FDBA74]"
              }`}
            >
              {authCount}/{totalCount} đã đăng nhập
            </span>
          </div>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
            Tái sử dụng 6 plugin Google đã cài sẵn trên máy chủ. Bấm Đăng nhập để mở OAuth rồi bấm Kiểm tra lại.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void fetchStatus()}
          className="h-8 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#161917] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors shrink-0"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Kiểm tra kết nối
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-lg px-3 py-2 text-[11.5px] ${
            notice.kind === "ok"
              ? "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]"
              : "bg-[#FEE2E2] dark:bg-[#220E0E] text-[#991B1B] dark:text-[#FCA5A5]"
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {SERVICE_META.map(({ key, label, testHint }) => {
          const info = status?.plugins?.[key];
          const isAuth = Boolean(info?.authenticated);
          const isInstalled = Boolean(info?.installed);
          const loginBusy = busySvc === `login:${key}`;
          const testBusy = busySvc === `test:${key}`;

          return (
            <div
              key={key}
              className="rounded-lg border border-[#E5E2D9] dark:border-[#262A26] bg-[#FAF9F5] dark:bg-[#121513] p-3 flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] truncate">
                    {label}
                  </div>
                  <div className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D] truncate">
                    {key} · {testHint}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 ${
                    isAuth
                      ? "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]"
                      : isInstalled
                      ? "bg-[#FEF3C7] dark:bg-[#291E0B] text-[#92400E] dark:text-[#FCD34D]"
                      : "bg-[#FEE2E2] dark:bg-[#220E0E] text-[#991B1B] dark:text-[#FCA5A5]"
                  }`}
                >
                  {isAuth ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <ShieldAlert className="w-3 h-3" />
                  )}
                  {isAuth ? "Sẵn sàng" : isInstalled ? "Cần đăng nhập" : "Chưa cài"}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!isInstalled || loginBusy}
                  onClick={() => void handleLogin(key)}
                  className="flex-1 h-7 px-2.5 rounded-md bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-45 text-[#080A09] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  {loginBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <LogIn className="w-3 h-3" />}
                  {isAuth ? "Đăng nhập lại" : "Đăng nhập"}
                </button>
                <button
                  type="button"
                  disabled={!isInstalled || testBusy}
                  onClick={() => void handleSmokeTest(key)}
                  className="h-7 px-2.5 rounded-md border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#1A1D1B] hover:bg-[#E7E4DA] dark:hover:bg-[#252926] disabled:opacity-45 text-[11px] font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1 transition-colors"
                >
                  {testBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <FlaskConical className="w-3 h-3" />}
                  Test
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {testOutput && (
        <div
          className={`rounded-lg border p-3 space-y-1 ${
            testOutput.ok
              ? "border-[#164E3F]/30 bg-[#164E3F]/5"
              : "border-[#DC2626]/30 bg-[#FEE2E2]/40 dark:bg-[#220E0E]/60"
          }`}
        >
          <div className="text-[11px] font-mono font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Kết quả Test [{testOutput.service}] · {testOutput.ok ? "OK" : "CẦN ĐĂNG NHẬP / LỖI"}
          </div>
          <pre className="text-[10.5px] font-mono whitespace-pre-wrap break-words max-h-36 overflow-y-auto text-[#3F443E] dark:text-[#C8CCC2]">
            {testOutput.text}
          </pre>
        </div>
      )}
    </div>
  );
};

interface BrowserStatusPayload {
  ok: boolean;
  ready: boolean;
  active_engine: string;
  chrome_path: string | null;
  edge_path: string | null;
  cdp_port: number;
  cdp_up: boolean;
  cdp_browser: string | null;
  cdp_tabs_count: number;
  playwright_py: boolean;
}

interface CaptureResultPayload {
  ok: boolean;
  engine?: string;
  url?: string;
  title?: string;
  window_size?: string;
  duration_ms?: number;
  screenshot_path?: string;
  screenshot_bytes?: number;
  screenshot_data_url?: string;
  text_excerpt?: string;
  error?: string;
}

export const BrowserEnginePanel: React.FC<{ defaultViewport: "desktop" | "mobile" }> = ({
  defaultViewport,
}) => {
  const [status, setStatus] = useState<BrowserStatusPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [cdpBusy, setCdpBusy] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [targetUrl, setTargetUrl] = useState("http://127.0.0.1:8791/");
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [capture, setCapture] = useState<CaptureResultPayload | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch("/api/v1/workspace/browser/status");
      const data = (await resp.json()) as BrowserStatusPayload;
      if (data && data.ok) setStatus(data);
    } catch (err) {
      setNotice({ kind: "err", text: `Không đọc được trạng thái trình duyệt: ${String(err)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleLaunchCdp = async () => {
    setCdpBusy(true);
    setNotice(null);
    try {
      const resp = await fetch("/api/v1/workspace/browser/launch-cdp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ port: 9333, url: targetUrl }),
      });
      const data = (await resp.json()) as { ok?: boolean; message?: string; error?: string };
      setNotice({
        kind: data.ok ? "ok" : "err",
        text: data.message || data.error || "Đã gửi lệnh bật Chrome CDP.",
      });
      await fetchStatus();
    } catch (err) {
      setNotice({ kind: "err", text: `Lỗi bật Chrome CDP: ${String(err)}` });
    } finally {
      setCdpBusy(false);
    }
  };

  const handleCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) return;
    setCapturing(true);
    setNotice(null);
    try {
      const resp = await fetch("/api/v1/workspace/browser/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: targetUrl.trim(),
          viewport: defaultViewport,
          wait_ms: 1800,
        }),
      });
      const data = (await resp.json()) as CaptureResultPayload;
      setCapture(data);
      if (!data.ok) {
        setNotice({ kind: "err", text: data.error || "Chụp màn hình thất bại." });
      }
    } catch (err) {
      setNotice({ kind: "err", text: `Lỗi chụp trang: ${String(err)}` });
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Chrome className="w-4 h-4 text-[#FF790F] shrink-0" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Trình duyệt &amp; Chụp màn hình (Chrome DevTools / Headless)
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                status?.ready
                  ? "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]"
                  : "bg-[#FEE2E2] dark:bg-[#220E0E] text-[#991B1B] dark:text-[#FCA5A5]"
              }`}
            >
              {status?.ready ? status.active_engine : "Chưa sẵn sàng"}
            </span>
          </div>
          <p className="text-[11px] font-mono text-[#5B6059] dark:text-[#82877D]">
            CDP :9333 {status?.cdp_up ? `LIVE (${status.cdp_tabs_count} tab)` : "OFF"} ·{" "}
            Chrome {status?.chrome_path ? "OK" : "—"} · Edge {status?.edge_path ? "OK" : "—"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={cdpBusy || !status?.ready}
            onClick={() => void handleLaunchCdp()}
            className="h-8 px-2.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#161917] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-[11px] font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors"
          >
            {cdpBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
            Bật CDP :9333
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchStatus()}
            className="h-8 w-8 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#161917] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-[#111312] dark:text-[#F3EEDF] inline-flex items-center justify-center transition-colors"
            aria-label="Kiểm tra lại trạng thái trình duyệt"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg px-3 py-2 text-[11.5px] ${
            notice.kind === "ok"
              ? "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]"
              : "bg-[#FEE2E2] dark:bg-[#220E0E] text-[#991B1B] dark:text-[#FCA5A5]"
          }`}
        >
          {notice.text}
        </div>
      )}

      <form onSubmit={(e) => void handleCapture(e)} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          placeholder="https://example.com hoặc http://127.0.0.1:8791/"
          aria-label="URL cần chụp màn hình"
          className="flex-1 h-9 px-3 rounded-lg bg-[#FAF9F5] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
        />
        <button
          type="submit"
          disabled={capturing || !status?.ready}
          className="h-9 px-3.5 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-45 text-[#080A09] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
        >
          {capturing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
          Chụp &amp; Đọc thử ({defaultViewport === "mobile" ? "Mobile" : "Desktop"})
        </button>
      </form>

      {capture && capture.ok && (
        <div className="rounded-lg border border-[#E5E2D9] dark:border-[#262A26] bg-[#FAF9F5] dark:bg-[#121513] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5B6059] dark:text-[#A8ACA3]">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF] truncate">
              {capture.title || capture.url}
            </span>
            <span className="shrink-0">
              {capture.engine} · {capture.window_size} · {capture.duration_ms}ms ·{" "}
              {Math.round((capture.screenshot_bytes || 0) / 1024)} KB
            </span>
          </div>
          {capture.screenshot_data_url && (
            <div className="rounded-lg overflow-hidden border border-[#D4D1C7] dark:border-[#30332E] bg-black/5">
              <img
                src={capture.screenshot_data_url}
                alt={`Screenshot of ${capture.url || "page"}`}
                className="w-full max-h-72 object-contain bg-[#080A09]"
              />
            </div>
          )}
          {capture.text_excerpt && (
            <p className="text-[11px] text-[#4A4E48] dark:text-[#A8ACA3] line-clamp-4 font-mono">
              {capture.text_excerpt}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
