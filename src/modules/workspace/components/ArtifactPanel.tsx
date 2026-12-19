import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  GitCompare,
  RotateCcw,
  Sparkles,
  Send,
  FileText,
} from "lucide-react";
import {
  computeSimpleLineDiff,
  INITIAL_ARTIFACT_VERSIONS,
  type ArtifactVersion,
} from "../utils/workspaceShellData";

interface ArtifactPanelProps {
  onAskAiToEdit: (selectedText: string, instruction: string) => void;
}

export const ArtifactPanel: React.FC<ArtifactPanelProps> = ({
  onAskAiToEdit,
}) => {
  const [versions] = useState<ArtifactVersion[]>(INITIAL_ARTIFACT_VERSIONS);
  const [activeVersion, setActiveVersion] = useState<"v1" | "v2" | "v3">("v3");
  const [headVersion, setHeadVersion] = useState<"v1" | "v2" | "v3">("v3");
  const [compareDiff, setCompareDiff] = useState(false);
  const [rollbackNotice, setRollbackNotice] = useState<string | null>(null);
  const [selectedSnippet, setSelectedSnippet] = useState<string>("");
  const [editInstruction, setEditInstruction] = useState<string>("");
  const previewRef = useRef<HTMLDivElement | null>(null);

  const currentIndex = versions.findIndex((v) => v.version === activeVersion);
  const currentArtifact = versions[currentIndex] ?? versions[versions.length - 1];
  const previousArtifact =
    currentIndex > 0 ? versions[currentIndex - 1] : versions[0];

  const diffLines = useMemo(
    () =>
      compareDiff
        ? computeSimpleLineDiff(
            previousArtifact.content,
            currentArtifact.content
          )
        : [],
    [compareDiff, previousArtifact.content, currentArtifact.content]
  );

  const captureSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (
      text.length >= 3 &&
      previewRef.current &&
      previewRef.current.contains(sel.anchorNode)
    ) {
      setSelectedSnippet(text.slice(0, 180));
    }
  };

  const handleRollback = () => {
    setHeadVersion(activeVersion);
    setRollbackNotice(`Active head restored to ${activeVersion}`);
    window.setTimeout(() => setRollbackNotice(null), 2200);
  };

  const handleSubmitSelectionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const snippet = selectedSnippet || currentArtifact.content.split("\n")[0];
    const instr =
      editInstruction.trim() || "Tighten wording and verify SSE invariants";
    onAskAiToEdit(snippet, instr);
    setSelectedSnippet("");
    setEditInstruction("");
  };

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Artifact Toolbar: v1/v2/v3 Switcher + Compare Diff + Rollback */}
      <div className="p-2.5 border-b border-[#30332E] bg-[#0B0D0C] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3EEDF] truncate">
            <FileText className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
            <span className="truncate">{currentArtifact.label}</span>
          </span>

          {/* v1 / v2 / v3 switcher */}
          <div
            role="group"
            aria-label="Artifact versions"
            className="inline-flex rounded-md border border-[#30332E] bg-[#080A09] p-0.5 shrink-0"
          >
            {versions.map((ver) => (
              <button
                key={ver.version}
                type="button"
                onClick={() => setActiveVersion(ver.version)}
                aria-pressed={activeVersion === ver.version}
                className={`h-6 px-2 rounded text-[10.5px] font-mono transition-colors ${
                  activeVersion === ver.version
                    ? "bg-[#FF790F] text-[#080A09] font-semibold"
                    : "text-[#A8ACA3] hover:text-[#F3EEDF]"
                }`}
              >
                {ver.version}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-mono text-[#82877D]">
            Head: <span className="text-[#87C9AB]">{headVersion}</span> ·{" "}
            {currentArtifact.timestamp}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompareDiff((prev) => !prev)}
              aria-pressed={compareDiff}
              className={`h-6 px-2 rounded border text-[10.5px] font-mono inline-flex items-center gap-1 transition-colors ${
                compareDiff
                  ? "bg-[#164E3F]/60 border-[#87C9AB]/50 text-[#87C9AB]"
                  : "bg-[#101211] border-[#30332E] text-[#A8ACA3] hover:text-[#F3EEDF]"
              }`}
            >
              <GitCompare className="w-3 h-3" />
              Compare Diff
            </button>

            <button
              type="button"
              disabled={activeVersion === headVersion}
              onClick={handleRollback}
              className="h-6 px-2 rounded border border-[#30332E] bg-[#101211] hover:bg-[#1A1C1A] disabled:opacity-40 text-[10.5px] font-mono text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Rollback
            </button>
          </div>
        </div>

        {rollbackNotice && (
          <div className="rounded-md border border-[#87C9AB]/40 bg-[#164E3F]/30 px-2.5 py-1 text-[11px] font-mono text-[#87C9AB] inline-flex items-center gap-1.5">
            <Check className="w-3 h-3" />
            {rollbackNotice}
          </div>
        )}
      </div>

      {/* Inline Selection "Ask AI to edit" Toolbar */}
      {selectedSnippet && (
        <form
          onSubmit={handleSubmitSelectionEdit}
          aria-label="Ask AI to edit selection"
          className="p-2.5 border-b border-[#FF790F]/45 bg-[#1B130B] space-y-2 shrink-0"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-[#FF790F] inline-flex items-center gap-1 font-semibold">
              <Sparkles className="w-3 h-3" />
              Ask AI to edit selection
            </span>
            <button
              type="button"
              onClick={() => setSelectedSnippet("")}
              className="text-[10.5px] text-[#82877D] hover:text-[#F3EEDF]"
            >
              Dismiss
            </button>
          </div>
          <div className="text-[10.5px] font-mono text-[#A8ACA3] bg-[#080A09] border border-[#30332E] rounded px-2 py-1 truncate">
            &ldquo;{selectedSnippet}&rdquo;
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={editInstruction}
              onChange={(e) => setEditInstruction(e.target.value)}
              placeholder="Describe edit (e.g. add timeout field)..."
              aria-label="Edit instruction"
              className="flex-1 min-w-0 h-7 px-2 rounded bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <button
              type="submit"
              className="h-7 px-2.5 rounded bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <Send className="w-3 h-3" />
              Edit
            </button>
          </div>
        </form>
      )}

      {/* Live Preview or Compare Diff Body */}
      <div
        ref={previewRef}
        onMouseUp={captureSelection}
        onKeyUp={captureSelection}
        className="flex-1 overflow-y-auto p-3 bg-[#080A09]"
      >
        {compareDiff ? (
          <div className="space-y-2">
            <div className="text-[10.5px] font-mono text-[#82877D]">
              Diff: {previousArtifact.version} → {currentArtifact.version}
            </div>
            <div className="rounded-lg border border-[#30332E] bg-[#0B0D0C] p-2.5 font-mono text-[11px] leading-relaxed space-y-0.5 overflow-x-auto">
              {diffLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.kind === "add"
                      ? "bg-[#164E3F]/30 text-[#87C9AB] px-1.5 rounded-xs"
                      : line.kind === "del"
                      ? "bg-[#7F1D1D]/28 text-[#FCA5A5] px-1.5 rounded-xs"
                      : "text-[#A8ACA3] px-1.5"
                  }
                >
                  {line.kind === "add" ? "+ " : line.kind === "del" ? "- " : "  "}
                  {line.text || " "}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[11px] text-[#82877D]">
              {currentArtifact.summary} — highlight any text below for{" "}
              <span className="text-[#FF790F]">Ask AI to edit</span>.
            </p>
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#30332E] bg-[#101211] p-3 font-mono text-[11.5px] leading-relaxed text-[#E5E1D4] select-text">
              {currentArtifact.content}
            </pre>

            {!selectedSnippet && (
              <button
                type="button"
                onClick={() =>
                  setSelectedSnippet(
                    currentArtifact.content.split("\n")[4] ||
                      currentArtifact.label
                  )
                }
                className="h-7 px-2.5 rounded-md border border-[#FF790F]/40 bg-[#24160B] hover:bg-[#301D0E] text-[11px] font-mono text-[#FF790F] inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                Ask AI to edit
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
