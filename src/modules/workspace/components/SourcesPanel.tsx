import React, { useEffect, useMemo, useState } from "react";
import { Database, Globe, FileCode2, ExternalLink } from "lucide-react";
import type { SourceChip } from "../contracts/harness";
import { buildRankedSources } from "../utils/workspaceShellData";

interface SourcesPanelProps {
  sessionSources: SourceChip[];
  highlightedSourceTitle: string | null;
  onInsertFileMention: (filePath: string) => void;
}

export const SourcesPanel: React.FC<SourcesPanelProps> = ({
  sessionSources,
  highlightedSourceTitle,
  onInsertFileMention,
}) => {
  const [originFilter, setOriginFilter] = useState<"All" | "Internal" | "Web">(
    "All"
  );
  const [radarSources, setRadarSources] = useState<SourceChip[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/workspace/panorama-radar")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (active && payload && Array.isArray(payload.pinned_sources)) {
          setRadarSources(payload.pinned_sources as SourceChip[]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const ranked = useMemo(
    () => buildRankedSources([...radarSources, ...sessionSources]),
    [radarSources, sessionSources]
  );

  const internalList = ranked.filter((r) => r.origin === "Internal");
  const webList = ranked.filter((r) => r.origin === "Web");

  const showInternal = originFilter === "All" || originFilter === "Internal";
  const showWeb = originFilter === "All" || originFilter === "Web";

  return (
    <div className="p-3 space-y-3">
      {/* Filter Pills: All / Internal / Web */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter source origin"
          className="inline-flex rounded-lg border border-[#30332E] bg-[#080A09] p-0.5"
        >
          {(["All", "Internal", "Web"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setOriginFilter(opt)}
              aria-pressed={originFilter === opt}
              className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors ${
                originFilter === opt
                  ? "bg-[#1A1C1A] text-[#F3EEDF]"
                  : "text-[#82877D] hover:text-[#DFDCD0]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <span className="font-mono text-[10.5px] tabular-nums text-[#82877D]">
          {ranked.length} ranked
        </span>
      </div>

      {/* Internal Sources */}
      {showInternal && (
        <section aria-label="Internal workspace sources" className="space-y-1.5">
          <div className="px-0.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#87C9AB] inline-flex items-center gap-1.5">
              <Database className="w-3 h-3" />
              Internal Sources
            </span>
            <span className="font-mono tabular-nums text-[#82877D]">
              {internalList.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {internalList.map((src) => {
              const highlighted = highlightedSourceTitle === src.title;
              return (
                <div
                  key={src.id}
                  className={`rounded-lg border p-2.5 space-y-1 transition-colors ${
                    highlighted
                      ? "border-[#FF790F] bg-[#1E150D]"
                      : "border-[#30332E] bg-[#080A09]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="px-1 py-0.5 rounded bg-[#164E3F]/60 border border-[#87C9AB]/40 font-mono text-[10px] font-semibold text-[#87C9AB] tabular-nums shrink-0">
                        [{src.rank}]
                      </span>
                      <FileCode2 className="w-3 h-3 text-[#87C9AB] shrink-0" />
                      <span className="font-mono text-[11px] font-medium text-[#F3EEDF] truncate">
                        {src.title}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[#82877D] shrink-0">
                      {src.score}%
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A8ACA3] leading-snug">
                    {src.snippet}
                  </p>
                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-mono text-[#82877D]">
                    <span className="truncate">{src.location}</span>
                    <button
                      type="button"
                      onClick={() => onInsertFileMention(src.title)}
                      className="text-[#FF790F] hover:underline shrink-0 ml-2"
                    >
                      Cite @
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Web Sources */}
      {showWeb && (
        <section aria-label="Web citations" className="space-y-1.5 pt-1">
          <div className="px-0.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#FF790F] inline-flex items-center gap-1.5">
              <Globe className="w-3 h-3" />
              Web Sources
            </span>
            <span className="font-mono tabular-nums text-[#82877D]">
              {webList.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {webList.map((src) => {
              const highlighted = highlightedSourceTitle === src.title;
              return (
                <div
                  key={src.id}
                  className={`rounded-lg border p-2.5 space-y-1 transition-colors ${
                    highlighted
                      ? "border-[#FF790F] bg-[#1E150D]"
                      : "border-[#30332E] bg-[#080A09]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="px-1 py-0.5 rounded bg-[#24160B] border border-[#FF790F]/45 font-mono text-[10px] font-semibold text-[#FF790F] tabular-nums shrink-0">
                        [{src.rank}]
                      </span>
                      <span className="text-[11.5px] font-medium text-[#F3EEDF] truncate">
                        {src.title}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[#82877D] shrink-0">
                      {src.score}%
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A8ACA3] leading-snug">
                    {src.snippet}
                  </p>
                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-mono text-[#82877D]">
                    <span className="truncate">{src.location}</span>
                    <ExternalLink className="w-3 h-3 text-[#82877D] shrink-0 ml-2" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
