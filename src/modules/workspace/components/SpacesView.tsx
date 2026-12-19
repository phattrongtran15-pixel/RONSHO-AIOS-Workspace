import React, { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  FileCode2,
  FolderGit2,
  Pin,
  Plus,
  Shield,
} from "lucide-react";
import type { KnowledgeSpace } from "../utils/workspaceShellData";

interface SpacesViewProps {
  spaces: KnowledgeSpace[];
  onAddSpaceRule: (spaceId: string, rule: string) => void;
  onAskInSpace: (space: KnowledgeSpace) => void;
  onInsertFileMention: (filePath: string) => void;
}

export const SpacesView: React.FC<SpacesViewProps> = ({
  spaces,
  onAddSpaceRule,
  onAskInSpace,
  onInsertFileMention,
}) => {
  const [draftRuleBySpace, setDraftRuleBySpace] = useState<
    Record<string, string>
  >({});

  const handleSubmitRule = (e: React.FormEvent, spaceId: string) => {
    e.preventDefault();
    const text = (draftRuleBySpace[spaceId] ?? "").trim();
    if (!text) return;
    onAddSpaceRule(spaceId, text);
    setDraftRuleBySpace((prev) => ({ ...prev, [spaceId]: "" }));
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#30332E] pb-4">
          <div>
            <div className="text-[11px] font-mono text-[#87C9AB] inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Per-Project Knowledge Spaces
            </div>
            <h1 className="font-display text-xl font-semibold text-[#F3EEDF] mt-0.5">
              Spaces
            </h1>
            <p className="mt-1 text-xs text-[#A8ACA3]">
              Curated collections of pinned source documents and sovereign rules injected cleanly into scoped harness runs.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#82877D]">
            {spaces.length} active spaces
          </span>
        </div>

        <div className="space-y-4">
          {spaces.map((space) => (
            <section
              key={space.id}
              className="rounded-xl border border-[#30332E] bg-[#101211] p-4 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-semibold text-[#F3EEDF]">
                      {space.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#080A09] border border-[#30332E] font-mono text-[10.5px] text-[#87C9AB]">
                      <FolderGit2 className="w-3 h-3" />
                      {space.projectName}
                    </span>
                  </div>
                  <p className="text-xs text-[#A8ACA3] leading-relaxed">
                    {space.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onAskInSpace(space)}
                  className="h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  Ask in Space
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Pinned Source Docs */}
                <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#A8ACA3] inline-flex items-center gap-1.5">
                      <Pin className="w-3 h-3 text-[#FF790F]" />
                      Pinned Source Docs
                    </span>
                    <span className="font-mono tabular-nums text-[#82877D]">
                      {space.pinnedDocs.length}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {space.pinnedDocs.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => onInsertFileMention(doc.path)}
                        className="w-full px-2.5 py-1.5 rounded-md border border-[#30332E]/70 bg-[#101211] hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors group"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <FileCode2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                          <span className="text-xs text-[#F3EEDF] truncate">
                            {doc.title}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-[#82877D] group-hover:text-[#FF790F] shrink-0">
                          @{doc.path.split("/").pop()}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sovereign Space Rules */}
                <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#A8ACA3] inline-flex items-center gap-1.5">
                        <Shield className="w-3 h-3 text-[#87C9AB]" />
                        Space Guardrail Rules
                      </span>
                      <span className="font-mono tabular-nums text-[#82877D]">
                        {space.rules.length}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#DFDCD0]">
                      {space.rules.map((rule, idx) => (
                        <li
                          key={idx}
                          className="pl-2.5 border-l-2 border-[#164E3F] leading-snug"
                        >
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <form
                    onSubmit={(e) => handleSubmitRule(e, space.id)}
                    className="pt-2 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={draftRuleBySpace[space.id] ?? ""}
                      onChange={(e) =>
                        setDraftRuleBySpace((prev) => ({
                          ...prev,
                          [space.id]: e.target.value,
                        }))
                      }
                      placeholder="Add rule to this Space..."
                      aria-label={`Add rule to ${space.name}`}
                      className="flex-1 min-w-0 h-7 px-2.5 rounded-md bg-[#101211] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
                    />
                    <button
                      type="submit"
                      className="h-7 px-2 rounded-md border border-[#30332E] bg-[#1A1C1A] hover:bg-[#242824] text-[#F3EEDF] text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-3 h-3 text-[#FF790F]" />
                      Add
                    </button>
                  </form>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
