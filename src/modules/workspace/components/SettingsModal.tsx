import React, { useEffect, useMemo, useState } from "react";
import {
  Brain,
  Check,
  Compass,
  Cpu,
  FolderGit2,
  Globe,
  History,
  Keyboard,
  Layers,
  Palette,
  Plug,
  Radar,
  Search,
  Server,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import type { McpPluginEntry } from "./CockpitViews";
import { filterSettingsNavItems } from "../utils/qrMatrix";
import {
  SETTINGS_GROUPS,
  SETTINGS_NAV_ITEMS,
  type SettingsSectionId,
  type WorkspacePreferences,
} from "./settings/types";
import {
  AppearanceSection,
  HarnessSection,
  RemoteMobileSection,
  ShortcutsNotificationsSection,
} from "./settings/GeneralSections";
import {
  AgentBehaviorSection,
  AiProvidersSection,
  LocalServerSection,
  PersonalMemorySection,
} from "./settings/AiHarnessSections";
import {
  BrowserSection,
  PluginsMcpSection,
  ProjectsSection,
} from "./settings/WorkspacesSections";
import { ChangelogSection } from "./settings/ChangelogSection";
import { FiveLayerSection } from "./settings/FiveLayerSection";
import { SelfUpgradeSection } from "./settings/SelfUpgradeSection";

interface SettingsModalProps {
  open: boolean;
  initialSection?: SettingsSectionId;
  onClose: () => void;
  harnessMode: HarnessMode;
  rawBaseUrl: string;
  quotaStatus: ProviderQuota[];
  activeEpoch: string;
  workspaces: WorkspaceDescriptor[];
  sessions: WorkspaceSession[];
  plugins: McpPluginEntry[];
  preferences: WorkspacePreferences;
  onTogglePlugin: (id: string) => void;
  onUpdateWorkspaceBranch: (workspaceId: string, branch: string) => void;
  onAddWorkspace?: (repoPath: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  onCloneWorkspace?: (gitUrl: string, destDir?: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteWorkspace?: (workspaceId: string) => Promise<void>;
  onDispatchApprovedPrompt?: (executionPrompt: string) => void;
  onPreviewAppearance: (prefs: WorkspacePreferences) => void;
  onApplySettings: (payload: {
    mode: HarnessMode;
    rawBaseUrl: string;
    preferences: WorkspacePreferences;
  }) => void;
}

const SECTION_ICONS: Record<SettingsSectionId, React.ReactNode> = {
  harness: <Server className="w-3.5 h-3.5 shrink-0" />,
  remote: <Globe className="w-3.5 h-3.5 shrink-0" />,
  appearance: <Palette className="w-3.5 h-3.5 shrink-0" />,
  shortcuts: <Keyboard className="w-3.5 h-3.5 shrink-0" />,
  "self-upgrade": <Radar className="w-3.5 h-3.5 shrink-0" />,
  providers: <Sparkles className="w-3.5 h-3.5 shrink-0" />,
  "local-server": <Cpu className="w-3.5 h-3.5 shrink-0" />,
  "agent-behavior": <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />,
  "five-layers": <Layers className="w-3.5 h-3.5 shrink-0" />,
  memory: <Brain className="w-3.5 h-3.5 shrink-0" />,
  projects: <FolderGit2 className="w-3.5 h-3.5 shrink-0" />,
  plugins: <Plug className="w-3.5 h-3.5 shrink-0" />,
  browser: <Compass className="w-3.5 h-3.5 shrink-0" />,
  changelog: <History className="w-3.5 h-3.5 shrink-0" />,
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialSection,
  onClose,
  harnessMode,
  rawBaseUrl,
  quotaStatus,
  activeEpoch,
  workspaces,
  sessions,
  plugins,
  preferences,
  onTogglePlugin,
  onUpdateWorkspaceBranch,
  onAddWorkspace,
  onCloneWorkspace,
  onDeleteWorkspace,
  onPreviewAppearance,
  onApplySettings,
  onDispatchApprovedPrompt,
}) => {
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>(initialSection ?? "harness");
  const [searchQuery, setSearchQuery] = useState("");
  const [liveProfile, setLiveProfile] = useState({ username: "User", role_label: "Workspace Owner" });

  useEffect(() => {
    if (!open) return;
    fetch("/api/v1/workspace/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.username) {
          setLiveProfile({ username: String(d.username), role_label: String(d.role_label || "Workspace Owner") });
        }
      })
      .catch(() => {});
  }, [open]);
  const [draftMode, setDraftMode] = useState<HarnessMode>(harnessMode);
  const [draftBaseUrl, setDraftBaseUrl] = useState<string>(rawBaseUrl);
  const [draftPreferences, setDraftPreferences] =
    useState<WorkspacePreferences>(preferences);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialSection) {
        setActiveSection(initialSection);
      }
      setDraftMode(harnessMode);
      setDraftBaseUrl(rawBaseUrl);
      setDraftPreferences(preferences);
      setSearchQuery("");
      setSavedNotice(false);
    }
  }, [open, initialSection, harnessMode, rawBaseUrl, preferences]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onPreviewAppearance(preferences);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, onPreviewAppearance, preferences]);

  const filteredNavItems = useMemo(() => {
    const matched = filterSettingsNavItems(SETTINGS_NAV_ITEMS, searchQuery);
    if (searchQuery.trim()) return matched;
    return matched.filter(
      (item) => !item.movedToMore || item.id === activeSection
    );
  }, [searchQuery, activeSection]);

  // If the current active section is filtered out by search, snap to first visible match
  useEffect(() => {
    if (
      searchQuery.trim() &&
      filteredNavItems.length > 0 &&
      !filteredNavItems.some((item) => item.id === activeSection)
    ) {
      setActiveSection(filteredNavItems[0].id);
    }
  }, [searchQuery, filteredNavItems, activeSection]);

  if (!open) return null;

  const activeMeta =
    SETTINGS_NAV_ITEMS.find((item) => item.id === activeSection) ??
    SETTINGS_NAV_ITEMS[0];

  const handleUpdateDraftPreferences = (
    patch: Partial<WorkspacePreferences>
  ) => {
    setSavedNotice(false);
    setDraftPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (
        patch.theme !== undefined ||
        patch.themeMode !== undefined ||
        patch.contrast !== undefined ||
        patch.fontFamily !== undefined ||
        patch.fontSizePx !== undefined ||
        patch.darkPreset !== undefined ||
        patch.lightPreset !== undefined ||
        patch.customDarkColors !== undefined ||
        patch.customLightColors !== undefined ||
        patch.compactDensity !== undefined
      ) {
        onPreviewAppearance(next);
      }
      return next;
    });
  };

  const hasHarnessChanges =
    draftMode !== harnessMode || draftBaseUrl.trim() !== rawBaseUrl.trim();
  const hasPreferenceChanges =
    JSON.stringify(draftPreferences) !== JSON.stringify(preferences);
  const hasChanges = hasHarnessChanges || hasPreferenceChanges;

  const handleCancelClose = () => {
    onPreviewAppearance(preferences);
    onClose();
  };

  const handleApply = () => {
    onApplySettings({
      mode: draftMode,
      rawBaseUrl: draftBaseUrl.trim(),
      preferences: draftPreferences,
    });
    setSavedNotice(true);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80"
        onClick={handleCancelClose}
        aria-hidden="true"
      />

      {/* Full-Size 2-Column Split-Pane Settings Center Modal */}
      <div className="relative z-10 w-full max-w-5xl h-[92dvh] sm:h-[82vh] max-h-[820px] rounded-2xl border border-[#D4D1C7] dark:border-[#30332E] bg-[var(--rs-canvas)] text-[#111312] dark:text-[#F3EEDF] shadow-2xl overflow-hidden flex flex-col md:flex-row">
        {/* LEFT NAVIGATION PANE (240px fixed on desktop) */}
        <aside className="w-full md:w-[240px] shrink-0 border-b md:border-b-0 md:border-r border-[#D4D1C7] dark:border-[#30332E] bg-[var(--rs-elevated)] flex flex-col">
          {/* Top Brand + Search Settings Input */}
          <div className="p-3 border-b border-[#D4D1C7] dark:border-[#30332E] space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div>
                <h2
                  id="settings-modal-title"
                  className="font-display text-xs font-semibold tracking-tight text-[#111312] dark:text-[#F3EEDF]"
                >
                  Settings Center
                </h2>
                <p className="text-[10px] font-mono text-[#6E736B] dark:text-[#82877D]">
                  RON-SHO · {draftMode.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelClose}
                aria-label="Close settings"
                className="md:hidden h-7 w-7 inline-flex items-center justify-center rounded-lg text-[#555A53] dark:text-[#A8ACA3] hover:bg-[var(--rs-hover)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#7A7E76] dark:text-[#82877D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                aria-label="Search settings"
                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[var(--rs-surface)] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF] placeholder:text-[#7A7E76] dark:placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]"
              />
            </div>

            {/* Compact mobile section switcher (< md) */}
            <div className="md:hidden">
              <select
                aria-label="Select settings section"
                value={activeSection}
                onChange={(e) =>
                  setActiveSection(e.target.value as SettingsSectionId)
                }
                className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-medium text-[#111312] dark:text-[#F3EEDF]"
              >
                {SETTINGS_GROUPS.map((group) => {
                  const groupItems = filteredNavItems.filter(
                    (i) => i.group === group
                  );
                  if (groupItems.length === 0) return null;
                  return (
                    <optgroup key={group} label={group}>
                      {groupItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Desktop Grouped Navigation Menu */}
          <nav
            aria-label="Settings navigation"
            className="hidden md:block flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
          >
            {filteredNavItems.length === 0 ? (
              <div className="px-2 py-6 text-center text-[11.5px] text-[#6E736B] dark:text-[#82877D]">
                No matching settings for &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              SETTINGS_GROUPS.map((group) => {
                const items = filteredNavItems.filter((i) => i.group === group);
                if (items.length === 0) return null;
                return (
                  <div key={group} className="space-y-1">
                    <div className="px-2 text-[10px] font-mono font-semibold tracking-wider text-[#6E736B] dark:text-[#82877D]">
                      {group}
                    </div>
                    <div className="space-y-0.5">
                      {items.map((item) => {
                        const isActive = item.id === activeSection;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveSection(item.id)}
                            aria-current={isActive ? "page" : undefined}
                            className={`relative w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center gap-2 transition-colors ${
                              isActive
                                ? "bg-[var(--rs-surface)] text-[#111312] dark:text-[#F3EEDF] border border-[#D4D1C7] dark:border-[#30332E] shadow-xs"
                                : "text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[var(--rs-hover)] border border-transparent"
                            }`}
                          >
                            <span
                              className={
                                isActive
                                  ? "text-[#FF790F]"
                                  : "text-[#6E736B] dark:text-[#82877D]"
                              }
                            >
                              {SECTION_ICONS[item.id]}
                            </span>
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </nav>

          {/* Bottom Pinned User Identity Badge */}
          <div className="hidden md:flex items-center gap-2.5 px-3 py-3 border-t border-[#D4D1C7] dark:border-[#30332E] bg-[var(--rs-subtle)]">
            <div
              className="h-8 w-8 rounded-lg bg-emerald-900 border border-[#87C9AB]/40 text-[#87C9AB] font-display text-xs font-bold inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              TR
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] truncate">
                {liveProfile.username}
              </div>
              <div className="text-[10px] font-mono text-[#164E3F] dark:text-[#87C9AB] truncate">
                {liveProfile.role_label}
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT CONTENT PANE (Scrollable) */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--rs-canvas)]">
          {/* Section Header */}
          <header className="px-4 sm:px-6 py-3 sm:py-4 border-b border-[#D4D1C7] dark:border-[#30332E] flex items-start justify-between gap-3 sm:gap-4 shrink-0">
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold tracking-wider text-[#FF790F]">
                {activeMeta.group}
              </div>
              <h3 className="font-display text-sm sm:text-base font-semibold text-[#111312] dark:text-[#F3EEDF] mt-0.5">
                {activeMeta.label}
              </h3>
              <p className="text-[11.5px] sm:text-xs text-[#5B6059] dark:text-[#82877D] mt-0.5 leading-snug">
                {activeMeta.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCancelClose}
              aria-label="Close settings modal"
              className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[var(--rs-hover)] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {/* Active Section Content */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
            {activeSection === "harness" && (
              <HarnessSection
                draftMode={draftMode}
                onChangeMode={(m) => {
                  setSavedNotice(false);
                  setDraftMode(m);
                }}
                draftBaseUrl={draftBaseUrl}
                onChangeBaseUrl={(url) => {
                  setSavedNotice(false);
                  setDraftBaseUrl(url);
                }}
                activeEpoch={activeEpoch}
                sessionsCount={sessions.length}
                workspacesCount={workspaces.length}
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "remote" && (
              <RemoteMobileSection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "appearance" && (
              <AppearanceSection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "shortcuts" && (
              <ShortcutsNotificationsSection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "providers" && (
              <AiProvidersSection
                quotaStatus={quotaStatus}
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "local-server" && (
              <LocalServerSection
                harnessMode={draftMode}
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "agent-behavior" && (
              <AgentBehaviorSection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "memory" && (
              <PersonalMemorySection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
                onProfileSaved={setLiveProfile}
              />
            )}

            {activeSection === "five-layers" && (
              <FiveLayerSection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "projects" && (
              <ProjectsSection
                workspaces={workspaces}
                sessions={sessions}
                onUpdateWorkspaceBranch={onUpdateWorkspaceBranch}
                onAddWorkspace={onAddWorkspace}
                onCloneWorkspace={onCloneWorkspace}
                onDeleteWorkspace={onDeleteWorkspace}
              />
            )}

            {activeSection === "plugins" && (
              <PluginsMcpSection
                plugins={plugins}
                onTogglePlugin={onTogglePlugin}
              />
            )}

            {activeSection === "browser" && (
              <BrowserSection
                preferences={draftPreferences}
                onUpdatePreferences={handleUpdateDraftPreferences}
              />
            )}

            {activeSection === "self-upgrade" && (
              <SelfUpgradeSection
                onDispatchApprovedPrompt={onDispatchApprovedPrompt}
              />
            )}

            {activeSection === "changelog" && <ChangelogSection />}
          </div>

          {/* Sticky Footer with Apply Changes / Close */}
          <footer className="px-4 sm:px-6 py-2.5 sm:py-3 border-t border-[#D4D1C7] dark:border-[#30332E] bg-[var(--rs-elevated)] flex items-center justify-between gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0 text-[10.5px] sm:text-[11px] font-mono text-[#5B6059] dark:text-[#82877D]">
              <span className="md:hidden text-[#164E3F] dark:text-[#87C9AB] truncate">
                Ron · SOVEREIGN
              </span>
              <span className="hidden md:inline truncate">
                {savedNotice
                  ? "Settings synchronized."
                  : hasChanges
                  ? "Unsaved changes ready to apply."
                  : `All settings synced · ${activeEpoch}`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCancelClose}
                className="h-8 px-3 sm:px-3.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[var(--rs-surface)] hover:bg-[#E5E2D9] dark:hover:bg-[#232623] text-xs font-medium text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] transition-colors whitespace-nowrap"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={!hasChanges}
                className={`h-8 px-3 sm:px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  hasChanges
                    ? "bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09]"
                    : "bg-[var(--rs-subtle)] text-[#7A7E76] dark:text-[#82877D] border border-[#D4D1C7] dark:border-[#30332E] cursor-not-allowed"
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                Apply Changes
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
