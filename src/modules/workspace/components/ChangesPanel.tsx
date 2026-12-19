import React, { useMemo, useState } from "react";
import { FileCode2, Folder, Search, X } from "lucide-react";
import {
  filterChangedFiles,
  parseUnifiedDiff,
  type DiffFileStatus,
  type ModifiedFileEntry,
} from "../utils/workspaceTelemetry";

interface ChangesPanelProps {
  modifiedFiles: ModifiedFileEntry[];
  selectedPath: string | null;
  onSelectPath: (path: string) => void;
}

const STATUS_BADGE_STYLES: Record<DiffFileStatus, string> = {
  M: "text-[#F5B942] bg-[#221A0E] border-[#6B4A16]",
  A: "text-[#87C9AB] bg-[#164E3F]/50 border-[#87C9AB]/40",
  D: "text-[#FCA5A5] bg-[#2A1212] border-[#7F1D1D]",
};

export const ChangesPanel: React.FC<ChangesPanelProps> = ({
  modifiedFiles,
  selectedPath,
  onSelectPath,
}) => {
  const [fileQuery, setFileQuery] = useState("");

  const filteredFiles = useMemo(
    () => filterChangedFiles(modifiedFiles, fileQuery),
    [modifiedFiles, fileQuery]
  );

  const activeFile =
    modifiedFiles.find((f) => f.path === selectedPath) ??
    filteredFiles[0] ??
    modifiedFiles[0];

  const diffRows = useMemo(
    () => (activeFile ? parseUnifiedDiff(activeFile.diffLines) : []),
    [activeFile]
  );

  // Group filtered files by directory for a clean Changed Files tree
  const groupedTree = useMemo(() => {
    const map = new Map<string, ModifiedFileEntry[]>();
    for (const file of filteredFiles) {
      const normalized = file.path.replace(/\/+$/, "");
      const idx = normalized.lastIndexOf("/");
      const dir = idx > 0 ? normalized.slice(0, idx) : ".";
      const existing = map.get(dir) ?? [];
      existing.push(file);
      map.set(dir, existing);
    }
    return Array.from(map.entries());
  }, [filteredFiles]);

  return (
    <div className="h-full flex flex-col xl:grid xl:grid-cols-[1fr_192px] min-h-0">
      {/* Left/Top: Line-by-line Unified Diff Viewer */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col border-b xl:border-b-0 xl:border-r border-[#30332E]">
        {activeFile ? (
          <>
            {/* Per-file header with status badge & -del +add summary */}
            <div className="px-3 py-2 border-b border-[#30332E] bg-[#0B0D0C] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold leading-none shrink-0 ${
                    STATUS_BADGE_STYLES[activeFile.status]
                  }`}
                >
                  {activeFile.status}
                </span>
                <span
                  title={activeFile.path}
                  className="font-mono text-[11px] font-medium text-[#F3EEDF] truncate"
                >
                  {activeFile.path}
                </span>
              </div>

              <span className="font-mono text-[11px] tabular-nums shrink-0 inline-flex items-center gap-1.5">
                <span className="text-[#F87171]">-{activeFile.deletions}</span>
                <span className="text-[#87C9AB]">+{activeFile.additions}</span>
              </span>
            </div>

            {/* Unified Diff Table with dual line numbers */}
            <div className="flex-1 overflow-auto bg-[#080A09] font-mono text-[11px] leading-[1.55]">
              <table className="w-full border-collapse">
                <tbody>
                  {diffRows.map((row, idx) => {
                    if (row.type === "hunk") {
                      return (
                        <tr
                          key={idx}
                          className="bg-[#141715] border-y border-[#30332E]/70 text-[#FF790F]"
                        >
                          <td
                            colSpan={3}
                            className="px-2.5 py-1 text-[10.5px] select-none"
                          >
                            {row.content}
                          </td>
                        </tr>
                      );
                    }

                    const rowClass =
                      row.type === "add"
                        ? "bg-[#164E3F]/30 text-[#D4F5E5]"
                        : row.type === "del"
                        ? "bg-[#7F1D1D]/28 text-[#FECACA]"
                        : "text-[#A8ACA3]";

                    const markerClass =
                      row.type === "add"
                        ? "text-[#87C9AB]"
                        : row.type === "del"
                        ? "text-[#F87171]"
                        : "text-[#4D524B]";

                    return (
                      <tr key={idx} className={rowClass}>
                        <td className="w-8 px-1.5 py-0.5 text-right text-[10px] text-[#6E736B] tabular-nums select-none border-r border-[#30332E]/50 align-top">
                          {row.oldLine ?? ""}
                        </td>
                        <td className="w-8 px-1.5 py-0.5 text-right text-[10px] text-[#6E736B] tabular-nums select-none border-r border-[#30332E]/50 align-top">
                          {row.newLine ?? ""}
                        </td>
                        <td className="px-2 py-0.5 whitespace-pre align-top">
                          <span
                            className={`inline-block w-3.5 select-none font-semibold ${markerClass}`}
                          >
                            {row.prefix}
                          </span>
                          <span>{row.content}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-4 text-xs text-[#82877D]">
            No modified files in this workspace.
          </div>
        )}
      </div>

      {/* Right/Bottom: Compact Changed Files Tree */}
      <div className="h-[195px] xl:h-full shrink-0 flex flex-col bg-[#0C0E0D] min-h-0">
        {/* Search files input */}
        <div className="p-2 border-b border-[#30332E] shrink-0">
          <div className="relative">
            <Search
              className="w-3 h-3 text-[#82877D] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={fileQuery}
              onChange={(e) => setFileQuery(e.target.value)}
              placeholder="Search files"
              aria-label="Search changed files"
              className="w-full h-7 pl-7 pr-6 rounded-md bg-[#080A09] border border-[#30332E] text-[11px] text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
            />
            {fileQuery && (
              <button
                type="button"
                onClick={() => setFileQuery("")}
                aria-label="Clear changed file search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#82877D] hover:text-[#F3EEDF]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Grouped Tree List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2.5">
          {groupedTree.length === 0 ? (
            <p className="px-1.5 py-2 text-[11px] text-[#82877D]">
              No files match &ldquo;{fileQuery}&rdquo;
            </p>
          ) : (
            groupedTree.map(([dir, files]) => (
              <div key={dir} className="space-y-0.5">
                <div className="px-1 flex items-center gap-1.5 text-[10px] font-mono text-[#82877D] truncate">
                  <Folder className="w-3 h-3 text-[#82877D] shrink-0" />
                  <span className="truncate">{dir}</span>
                </div>
                {files.map((file) => {
                  const isDir = file.path.endsWith("/");
                  const trimmed = file.path.replace(/\/+$/, "");
                  const baseName = trimmed.split("/").pop() || trimmed || file.path;
                  const fileName = isDir ? `${baseName}/` : baseName;
                  const isSelected = activeFile?.path === file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => onSelectPath(file.path)}
                      title={file.path}
                      className={`w-full pl-3 pr-1.5 py-1.5 rounded-md text-left flex items-center justify-between gap-1.5 transition-colors ${
                        isSelected
                          ? "bg-[#1A1C1A] border border-[#FF790F]/45 text-[#F3EEDF]"
                          : "border border-transparent text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#141715]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <FileCode2 className="w-3 h-3 text-[#82877D] shrink-0" />
                        <span className="font-mono text-[11px] truncate">
                          {fileName}
                        </span>
                      </span>
                      <span
                        className={`px-1 py-0.5 rounded border font-mono text-[9.5px] font-semibold leading-none shrink-0 ${
                          STATUS_BADGE_STYLES[file.status]
                        }`}
                      >
                        {file.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
