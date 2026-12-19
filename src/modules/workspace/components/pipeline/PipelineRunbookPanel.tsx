import React, { useEffect, useState } from "react";
import { BookOpen, Check, Edit3, Save, X } from "lucide-react";
import { PipelineProject } from "./types";

interface PipelineRunbookPanelProps {
  pipeline: PipelineProject | null;
  onSaveRunbook: (runbookMd: string) => Promise<void>;
  onClose: () => void;
}

export const PipelineRunbookPanel: React.FC<PipelineRunbookPanelProps> = ({
  pipeline,
  onSaveRunbook,
  onClose,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(pipeline?.runbook_md || "");
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDraft(pipeline?.runbook_md || "");
    setEditing(false);
  }, [pipeline?.id, pipeline?.runbook_md]);

  if (!pipeline) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveRunbook(draft);
      setEditing(false);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 max-w-4xl mx-auto w-full">
      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--rs-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF790F]/15 border border-[#FF790F]/30 flex items-center justify-center text-[#FF790F]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--rs-text)]">
                Runbook · {pipeline.name}
              </h2>
              <p className="text-xs text-[var(--rs-text-muted)]">
                Hướng dẫn quy trình vận hành chuẩn của Project này
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedFlag && (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <Check className="w-3.5 h-3.5" /> Đã lưu
              </span>
            )}
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(pipeline.runbook_md || "");
                    setEditing(false);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)] border border-[var(--rs-border)]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FF790F] text-black hover:bg-[#ff8c32] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Đang lưu..." : "Lưu Runbook"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--rs-text)] hover:bg-[var(--rs-elevated)] border border-[var(--rs-border-strong)]"
              >
                <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Quay lại hội thoại"
              className="p-1.5 rounded-lg text-[var(--rs-text-muted)] hover:text-[var(--rs-text)] hover:bg-[var(--rs-hover)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-5">
          {editing ? (
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={18}
              placeholder="Viết hướng dẫn vận hành (Mục tiêu, Đầu vào chuẩn, Quy trình 1 → N, Tiêu chí nghiệm thu, Xử lý sự cố)..."
              className="w-full rounded-xl bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] p-4 text-sm text-[var(--rs-text)] font-mono leading-relaxed focus:outline-none focus:border-[#FF790F]/60"
            />
          ) : (
            <div className="space-y-3 text-sm text-[var(--rs-text-secondary)] leading-relaxed whitespace-pre-wrap">
              {(pipeline.runbook_md || "Chưa có Runbook cho dự án này.").split("\n").map((line, i) => {
                if (line.startsWith("# ")) {
                  return (
                    <h3 key={i} className="text-lg font-bold text-[var(--rs-text)] pt-1">
                      {line.slice(2)}
                    </h3>
                  );
                }
                if (line.startsWith("## ")) {
                  return (
                    <h4 key={i} className="text-sm font-semibold text-[#FF790F] pt-3">
                      {line.slice(3)}
                    </h4>
                  );
                }
                if (line.startsWith("- ") || /^\d+\.\s/.test(line)) {
                  return (
                    <div key={i} className="pl-3 text-[var(--rs-text-secondary)]">
                      {line}
                    </div>
                  );
                }
                return line.trim() ? <p key={i}>{line}</p> : <div key={i} className="h-1" />;
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
