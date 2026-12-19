import React, { useEffect, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import { MarkdownRenderer } from "../MarkdownRenderer";

export const ChangelogSection: React.FC = () => {
  const [content, setContent] = useState<string>("");
  const [filePath, setFilePath] = useState<string>("products/ronsho_workspace/CHANGELOG.md");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const loadChangelog = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/workspace/changelog");
      if (!res.ok) {
        setError(`Could not load changelog (HTTP ${res.status})`);
      } else {
        const data = await res.json();
        setContent(String(data?.content || ""));
        if (data?.path) setFilePath(String(data.path));
      }
    } catch {
      setError("Network error loading CHANGELOG.md");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadChangelog();
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <History className="w-4 h-4 text-[#FF790F] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Step-by-Step Upgrade Log
            </div>
            <div className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D] truncate">
              {filePath}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadChangelog()}
          disabled={loading}
          className="h-7 px-2.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#141715] hover:bg-[#E5E2D9] dark:hover:bg-[#1A1C1A] text-[11px] font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 sm:p-5">
        {loading ? (
          <div className="text-xs font-mono text-[#6E736B] dark:text-[#82877D]">
            Loading upgrade changelog...
          </div>
        ) : error ? (
          <div className="text-xs font-mono text-[#D97706] dark:text-[#F5B942]">
            {error}
          </div>
        ) : (
          <div className="prose-sm max-w-none text-[#111312] dark:text-[#DFDCD0]">
            <MarkdownRenderer content={content} />
          </div>
        )}
      </div>
    </div>
  );
};
