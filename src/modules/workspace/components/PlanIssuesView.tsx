import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  FolderGit2,
  Layers,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import type { IssueStatus, WorkspaceIssue } from "../utils/workspaceShellData";

interface PlanIssuesViewProps {
  issues: WorkspaceIssue[];
  onCycleIssueStatus: (issueId: string) => void;
  onOpenIssueInChat: (issue: WorkspaceIssue) => void;
}

const STATUS_ORDER: IssueStatus[] = ["In Progress", "In Review", "Backlog", "Done"];

const STATUS_BADGE: Record<IssueStatus, string> = {
  "In Progress": "text-[#FF790F] bg-[#24160B] border-[#FF790F]/40",
  "In Review": "text-[#F5B942] bg-[#221A0E] border-[#6B4A16]",
  Backlog: "text-[#A8ACA3] bg-[#1A1C1A] border-[#30332E]",
  Done: "text-[#87C9AB] bg-[#164E3F]/50 border-[#87C9AB]/40",
};

export const PlanIssuesView: React.FC<PlanIssuesViewProps> = ({
  issues,
  onCycleIssueStatus,
  onOpenIssueInChat,
}) => {
  const [selectedProject, setSelectedProject] = useState<string>("ALL");
  const [selectedCycle, setSelectedCycle] = useState<string>("ALL");

  const projects = useMemo(
    () => Array.from(new Set(issues.map((i) => i.projectName))),
    [issues]
  );
  const cycles = useMemo(
    () => Array.from(new Set(issues.map((i) => i.cycle))),
    [issues]
  );

  const visibleIssues = useMemo(
    () =>
      issues.filter((iss) => {
        if (selectedProject !== "ALL" && iss.projectName !== selectedProject) {
          return false;
        }
        if (selectedCycle !== "ALL" && iss.cycle !== selectedCycle) {
          return false;
        }
        return true;
      }),
    [issues, selectedProject, selectedCycle]
  );

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Header: Project -> Cycle -> Issue hierarchy */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#30332E] pb-4">
          <div>
            <div className="text-[11px] font-mono text-[#FF790F] inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Project → Cycle → Issue
            </div>
            <h1 className="font-display text-xl font-semibold text-[#F3EEDF] mt-0.5">
              Plan &amp; Issues
            </h1>
            <p className="mt-1 text-xs text-[#A8ACA3]">
              Sovereign roadmap execution with Workspace Owner as Primary Assignee, AI Role-to-Model contributors, and explicit Handoff Cards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter issues by project"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-[#101211] border border-[#30332E] text-xs text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter issues by cycle"
              value={selectedCycle}
              onChange={(e) => setSelectedCycle(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-[#101211] border border-[#30332E] text-xs font-mono text-[#A8ACA3] focus:outline-none focus:border-[#FF790F]"
            >
              <option value="ALL">All Cycles</option>
              {cycles.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status-grouped Linear-style Board */}
        <div className="space-y-4">
          {STATUS_ORDER.map((status) => {
            const group = visibleIssues.filter((i) => i.status === status);
            if (group.length === 0) return null;

            return (
              <section key={status} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3EEDF]">
                    {status === "Done" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#87C9AB]" />
                    ) : status === "In Progress" ? (
                      <Clock className="w-3.5 h-3.5 text-[#FF790F]" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-[#82877D]" />
                    )}
                    {status}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#82877D]">
                    {group.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.map((issue) => (
                    <div
                      key={issue.id}
                      className="rounded-xl border border-[#30332E] bg-[#101211] p-3.5 sm:p-4 space-y-3"
                    >
                      {/* Top Row: Key + Title + Status/Priority */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="text-[#FF790F] font-semibold">
                              {issue.key}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#1A1C1A] border border-[#30332E] text-[#F3EEDF]">
                              {issue.priority}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#A8ACA3]">
                              <FolderGit2 className="w-3 h-3 text-[#82877D]" />
                              {issue.projectName}
                            </span>
                            <span className="text-[#82877D]">· {issue.cycle}</span>
                            <span className="text-[#82877D] tabular-nums">
                              · {issue.workId}
                            </span>
                          </div>
                          <h2 className="text-sm font-medium text-[#F3EEDF] leading-snug">
                            {issue.title}
                          </h2>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onCycleIssueStatus(issue.id)}
                            title="Advance issue status"
                            className={`h-7 px-2.5 rounded-md border font-mono text-[11px] font-medium transition-colors whitespace-nowrap ${
                              STATUS_BADGE[issue.status]
                            }`}
                          >
                            {issue.status}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenIssueInChat(issue)}
                            className="h-7 px-2.5 rounded-md border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-xs font-medium text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            Open
                            <ArrowUpRight className="w-3 h-3 text-[#FF790F]" />
                          </button>
                        </div>
                      </div>

                      {/* Primary Assignee + AI Contributors (Role-to-Model badges) */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#30332E]/60 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#164E3F]/40 border border-[#87C9AB]/35 text-[#87C9AB] font-medium">
                          <User className="w-3 h-3" />
                          Primary Assignee: {issue.primaryAssignee}
                        </span>

                        <span className="text-[#82877D] font-mono">
                          AI Contributors:
                        </span>

                        {issue.aiContributors.map((c) => (
                          <span
                            key={`${issue.id}-${c.role}-${c.model}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#080A09] border border-[#30332E] font-mono text-[10.5px]"
                          >
                            <Sparkles className="w-2.5 h-2.5 text-[#FF790F]" />
                            <span className="text-[#F3EEDF]">{c.role}</span>
                            <span className="text-[#82877D]">→</span>
                            <span className="text-[#87C9AB]">{c.model}</span>
                          </span>
                        ))}
                      </div>

                      {/* Handoff Card */}
                      {issue.handoff && (
                        <div className="rounded-lg border border-[#FF790F]/35 bg-[#16120D] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                              <span className="text-[#FF790F] font-semibold">
                                Handoff Card
                              </span>
                              <span className="text-[#A8ACA3]">
                                {issue.handoff.from}
                              </span>
                              <ArrowRight className="w-3 h-3 text-[#82877D]" />
                              <span className="text-[#87C9AB] font-medium">
                                {issue.handoff.to}
                              </span>
                            </div>
                            <p className="text-xs text-[#DFDCD0] leading-snug">
                              {issue.handoff.summary}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenIssueInChat(issue)}
                            className="h-7 px-3 rounded-md bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                          >
                            Accept Handoff
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
