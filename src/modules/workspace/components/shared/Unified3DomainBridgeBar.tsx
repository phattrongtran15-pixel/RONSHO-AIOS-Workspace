import React from "react";
import {
  Cpu,
  ExternalLink,
  Layers,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { PrimaryNavView } from "../Sidebar";

export type UnifiedDomainId = "system-control" | "ai-space" | "more";

interface Unified3DomainBridgeBarProps {
  activeNav: PrimaryNavView;
  onSelectNav: (nav: PrimaryNavView) => void;
  onOpenSettings: () => void;
  controlCenterUrl?: string;
}

const DOMAIN_DEFS: Array<{
  id: UnifiedDomainId;
  label: string;
  tabCount: number;
  navMatch: PrimaryNavView[];
  defaultNav: PrimaryNavView;
}> = [
  {
    id: "system-control",
    label: "System Control",
    tabCount: 6,
    navMatch: ["arsenal", "cockpit", "automations"],
    defaultNav: "arsenal",
  },
  {
    id: "ai-space",
    label: "AI Space",
    tabCount: 3,
    navMatch: ["chat", "pipeline-chat", "five-layers", "memory", "agent-behavior"],
    defaultNav: "chat",
  },
  {
    id: "more",
    label: "More",
    tabCount: 2,
    navMatch: ["more", "spaces", "plan", "notes", "plugins"],
    defaultNav: "more",
  },
];

function resolveDomain(activeNav: PrimaryNavView): UnifiedDomainId {
  const hit = DOMAIN_DEFS.find((d) => d.navMatch.includes(activeNav));
  return hit ? hit.id : "ai-space";
}

function DomainIcon({ id }: { id: UnifiedDomainId }) {
  if (id === "system-control") return <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  if (id === "ai-space") return <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  return <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
}

export const Unified3DomainBridgeBar: React.FC<Unified3DomainBridgeBarProps> = ({
  activeNav,
  onSelectNav,
  onOpenSettings,
  controlCenterUrl = "http://127.0.0.1:3000",
}) => {
  const activeDomain = resolveDomain(activeNav);

  return (
    <div
      data-testid="unified-3domain-bridge-bar"
      className="hidden md:flex items-center justify-between gap-2 px-4 py-1.5 border-b border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text)] text-xs shrink-0 overflow-x-auto"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="inline-flex items-center gap-1 font-medium text-[var(--rs-text-muted)] pr-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[var(--rs-accent)]" aria-hidden="true" />
          <span>3 Miền</span>
        </span>
        {DOMAIN_DEFS.map((domain) => {
          const active = activeDomain === domain.id;
          return (
            <button
              key={domain.id}
              type="button"
              onClick={() => onSelectNav(domain.defaultNav)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors shrink-0 ${
                active
                  ? "border-[var(--rs-accent)] bg-[var(--rs-subtle)] text-[var(--rs-text)] font-semibold"
                  : "border-[var(--rs-border)] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)]"
              }`}
            >
              <DomainIcon id={domain.id} />
              <span>{domain.label}</span>
              <span className="text-[11px] text-[var(--rs-text-muted)]">({domain.tabCount})</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onSelectNav("arsenal")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--rs-border)] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)]"
          title="Mở System Arsenal (SC-05)"
        >
          <Wrench className="w-3 h-3" aria-hidden="true" />
          <span>Arsenal</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--rs-border)] text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)]"
          title="Mở Settings Hợp nhất (MR-02 · 22 mục)"
        >
          <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
          <span>Settings (22)</span>
        </button>
        <a
          href={controlCenterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--rs-border)] text-[var(--rs-accent)] hover:bg-[var(--rs-hover)]"
          title="Mở Control Center (:3000)"
        >
          <span>Control :3000</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
};
