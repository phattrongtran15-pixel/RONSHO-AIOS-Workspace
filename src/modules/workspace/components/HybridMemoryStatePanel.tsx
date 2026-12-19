import React, { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Sparkles } from "lucide-react";

interface MemoryStatePayload {
  snapshots_count: number;
  digests_count: number;
  snapshots: Array<{
    session_id: string;
    title: string;
    domain_tag: string;
    mode_id: string;
    turn_count: number;
    summary_engine: string;
    latest_conclusions: string;
    entities: string[];
  }>;
  digests: Array<{
    domain_tag: string;
    session_ids: string[];
    digest_text: string;
  }>;
}

export const HybridMemoryStatePanel: React.FC = () => {
  const [state, setState] = useState<MemoryStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch("/api/v1/workspace/brain/memory-state");
      if (!r.ok) {
        setErr(`Lỗi tải Trí nhớ 2 tầng (HTTP ${r.status})`);
        return;
      }
      setState(await r.json());
    } catch {
      setErr("Không kết nối được API Trí nhớ 2 tầng.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <section
      data-testid="hybrid-memory-state-card"
      className="rounded-2xl border border-[#D4D1C7] dark:border-[#242623] bg-white dark:bg-[#0C0E0D] p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#111312] dark:text-[#F3EEDF] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FF790F]" />
            <span>
              Tóm tắt 2 Tầng Lai &amp; Mục lục Con trỏ ({state?.snapshots_count ?? 0} phiên ·{" "}
              {state?.digests_count ?? 0} miền)
            </span>
          </h2>
          <p className="text-[11px] text-[#5B6059] dark:text-[#8E938A] mt-0.5">
            Tầng 1 tách thực thể Python (~5ms) + chốt ngữ nghĩa tiếng Anh ở nền; Tầng 2 tổng hợp xuyên phiên cùng miền (Zero Cross-Talk) + Kéo Bù recall_session.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="h-7 px-2.5 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] text-xs text-[#4A4E48] dark:text-[#A8ACA3] inline-flex items-center gap-1"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {err && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{err}</span>
          </span>
          <button
            type="button"
            onClick={() => void load()}
            className="underline font-semibold"
          >
            Thử lại
          </button>
        </div>
      )}

      {loading && !state && (
        <div className="text-xs font-mono text-[#6E736B] dark:text-[#82877D]">
          Đang đồng bộ Trí nhớ 2 tầng từ kho cục bộ...
        </div>
      )}

      {(state?.digests?.length ?? 0) > 0 && (
        <div className="space-y-1.5">
          {state?.digests.map((dg) => (
            <div
              key={dg.domain_tag}
              className="rounded-lg border border-[#FF790F]/35 bg-[#F4F2EC] dark:bg-[#141715] px-3 py-2 text-[11px]"
            >
              <div className="font-mono text-[10px] font-semibold text-[#D96200] dark:text-[#FF790F]">
                TẦNG 2 · MIỀN {dg.domain_tag} ({(dg.session_ids ?? []).length} phiên)
              </div>
              <div className="text-[#111312] dark:text-[#F3EEDF] mt-0.5">{dg.digest_text}</div>
            </div>
          ))}
        </div>
      )}

      {!loading && (state?.snapshots?.length ?? 0) === 0 ? (
        <p className="text-xs text-[#6E736B] dark:text-[#82877D]">
          Chưa có thẻ trạng thái phiên nào — chat 1 lượt để Broker tự tạo Tầng 1 và tổng hợp Tầng 2.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {(state?.snapshots ?? []).slice(0, 8).map((sn) => (
            <div
              key={sn.session_id}
              className="rounded-lg border border-[#D4D1C7] dark:border-[#242623] bg-[#F4F2EC] dark:bg-[#141715] p-2.5 text-[11px] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[#111312] dark:text-[#F3EEDF] truncate">
                  {sn.title || sn.session_id.slice(0, 10)}
                </strong>
                <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-white dark:bg-[#0C0E0D] border border-[#D4D1C7] dark:border-[#282B27] text-[#6E736B] dark:text-[#8E938A] shrink-0">
                  {sn.domain_tag} · L{sn.turn_count} · {sn.summary_engine}
                </span>
              </div>
              <div className="text-[#4A4E48] dark:text-[#A8ACA3] line-clamp-2">
                {sn.latest_conclusions}
              </div>
              {(sn.entities ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {sn.entities.slice(0, 6).map((e) => (
                    <span
                      key={e}
                      className="px-1.5 py-0.5 rounded bg-white dark:bg-[#0C0E0D] text-[9.5px] font-mono text-[#6E736B] dark:text-[#8E938A]"
                    >
                      {e}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
