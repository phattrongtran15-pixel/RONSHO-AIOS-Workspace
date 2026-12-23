import React, { Suspense, useEffect, useRef } from 'react';
import { Minimize2 } from 'lucide-react';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { SettingsProvider, useSettings } from './state/SettingsContext';
import { AuthProvider } from './state/AuthContext';
import { ControlCenterProvider, getModuleMeta, useControlCenter } from './state/ControlCenterContext';
import { getCanonicalModuleIndex } from './data/moduleTaxonomy';
import {
  getPageTransitionClassName,
  getPageTransitionDurationMs,
  getTransitionPreset,
  resolveEffectiveTransition,
  type TransitionDirection,
} from './state/pageTransitions';
import { CommandBar } from './components/shell/CommandBar';
import { SidebarNav } from './components/shell/SidebarNav';
import { InspectorPanel } from './components/shell/InspectorPanel';
import { MobileBottomNav } from './components/shell/MobileBottomNav';
import { SettingsWorkspace } from './components/shell/SettingsWorkspace';
import { AccessibilityShortcutsOverlay } from './components/shell/AccessibilityShortcutsOverlay';
import { CommandPaletteModal } from './components/shell/CommandPaletteModal';
import { SnapshotImportModal } from './components/shell/SnapshotImportModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { StaleBanner } from './components/ui/Primitives';
import { A2AProtocolProvider } from './state/A2AProtocolContext';
import { AiosAdapterProvider } from './state/AiosAdapterContext';
import { StewardProvider } from './state/StewardContext';
import { UnifiedSplitProvider } from './state/UnifiedSplitContext';
import { UnifiedSplitWorkspace } from './components/studio/UnifiedSplitWorkspace';
import { ContextualSelectionBar } from './components/steward/ContextualSelectionBar';
import { RonAgentEdgeDock } from './components/shell/RonAgentEdgeDock';
import { RonDynamicIsland } from './components/shell/RonDynamicIsland';
import { WorkspaceModuleSwitch } from './routes/WorkspaceModuleSwitch';

const ControlCenterShell: React.FC = () => {
  const { t } = useI18n();
  const {
    snapshot,
    activeModule,
    focusMode,
    deepFocusMode,
    presentationMode,
    isRefreshing,
    navigate,
    setDeepFocusMode,
    refreshSnapshot,
    switchToDemoMode,
  } = useControlCenter();

  const { settings } = useSettings();
  const currentMeta = getModuleMeta(activeModule);
  const isSystemGridModule =
    activeModule === 'M01_EXECUTIVE' ||
    activeModule === 'M02_DECISIONS' ||
    activeModule === 'M03_WORK' ||
    activeModule === 'M07_VERIFICATION' ||
    activeModule === 'M09_ASSETS' ||
    activeModule === 'M04_AI_FLEET' ||
    activeModule === 'M05_SAFETY_LOCKS' ||
    activeModule === 'M06_RUNTIME_OPS' ||
    activeModule === 'M12_A2A_INSPECTOR' ||
    activeModule === 'M13_A2A_FLEET_COMMAND' ||
    activeModule === 'M16_SELF_HEALTH' ||
    activeModule === 'M08_ARCHITECTURE' ||
    activeModule === 'M20_AUTOMATION_CONTROL' ||
    activeModule === 'M21_SYSTEM_ARSENAL';

  const prevIndexRef = useRef<number>(getCanonicalModuleIndex(activeModule));
  const currentIndex = getCanonicalModuleIndex(activeModule);
  const direction: TransitionDirection =
    currentIndex < prevIndexRef.current ? 'backward' : 'forward';

  useEffect(() => {
    prevIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    document.documentElement.classList.toggle('sys-grid-proximity', isSystemGridModule);
    return () => {
      document.documentElement.classList.remove('sys-grid-proximity');
    };
  }, [isSystemGridModule]);

  const effectiveTx = resolveEffectiveTransition(settings.pageTransition, settings.reducedMotion);
  const txPreset = getTransitionPreset(effectiveTx);
  const txClass = getPageTransitionClassName(
    settings.pageTransition,
    direction,
    settings.reducedMotion
  );
  const txMs = getPageTransitionDurationMs(
    settings.pageTransition,
    settings.transitionSpeed,
    settings.reducedMotion
  );

  return (
    <div
      data-deep-focus={deepFocusMode ? 'on' : 'off'}
      className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip"
    >
      {/* Deep Focus Isolation Strip (Alt+Z) */}
      {deepFocusMode && (
        <div
          data-testid="deep-focus-bar"
          className="no-print sticky top-0 z-30 h-9 bg-[var(--bg-surface)] border-b border-[var(--border-strong)] px-4 sm:px-6 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[var(--accent-kicker)] shrink-0">
              {t('deepFocus.badge')}
            </span>
            <span className="font-mono-tech text-[11px] font-bold text-[var(--text-primary)] truncate">
              {currentMeta.code} · {t(`mod.${activeModule}.title`)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDeepFocusMode(false)}
            aria-label={t('deepFocus.exit')}
            className="h-6 px-2.5 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[10px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Minimize2 className="w-3 h-3" />
            <span>{t('deepFocus.exit')}</span>
          </button>
        </div>
      )}

      {/* Unified OS Shell: Single Collapsible Left Sidebar + Top CommandBar + Main/Split Workspace */}
      <div className="flex-1 flex min-w-0">
        {!deepFocusMode && !focusMode && !presentationMode && <SidebarNav />}

        <div className="flex-1 flex flex-col min-w-0">
          {!deepFocusMode && <CommandBar />}

          <div className="flex-1 flex min-w-0">
            <main className="flex-1 min-w-0 flex flex-col">
              <div
                className={`flex-1 w-full min-w-0 ${
                  deepFocusMode
                    ? 'max-w-none px-2 sm:px-3 pt-2 pb-2'
                    : activeModule === 'M17_AI_STEWARD'
                      ? 'max-w-none pb-0'
                      : activeModule === 'WS_ROUTING_43' ||
                        activeModule === 'WS_BLOCKNOTE' ||
                        activeModule === 'M22_WORKFLOWS' ||
                        activeModule === 'M23_LIBRARY' ||
                        activeModule === 'SUB_CIRCUIT_PROBE' ||
                        activeModule === 'SUB_CODE_TOPOLOGY' ||
                        activeModule === 'SUB_MCP_BRIDGE' ||
                        activeModule === 'SUB_BIN_GUARDIAN' ||
                        activeModule === 'SUB_AI_NOTE_SOUL' ||
                        activeModule === 'SUB_AI_MORE_TOOLS' ||
                        activeModule === 'SUB_LIVING_ARCH_V2' ||
                        activeModule === 'SUB_GOVERNANCE_RULES'
                        ? 'max-w-none pb-20 md:pb-6'
                        : isSystemGridModule
                          ? 'max-w-none px-3.5 pt-3 pb-24 md:px-5 md:pt-4 md:pb-8'
                          : 'max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 md:pb-10'
                }`}
              >
                {snapshot.meta.lastError && (
                  <div className="px-4 sm:px-6 pt-3">
                    <StaleBanner
                      message={snapshot.meta.lastError}
                      onRetry={() => void refreshSnapshot()}
                      onReturnDemo={switchToDemoMode}
                    />
                  </div>
                )}

                {isRefreshing && (
                  <div
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                    data-testid="background-refresh-indicator"
                    className="mx-4 sm:mx-6 mt-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tech text-[11px] text-[var(--text-secondary)]"
                  >
                    <span>Đang đồng bộ dữ liệu nền...</span>
                  </div>
                )}

                <div
                  key={activeModule}
                  data-testid="workspace-transition-stage"
                  data-transition={effectiveTx}
                  data-transition-speed={settings.transitionSpeed}
                  data-transition-dir={direction}
                  className={txClass}
                  style={
                    {
                      '--page-tx-duration': `${txMs}ms`,
                      '--page-tx-ease': txPreset.easing,
                    } as React.CSSProperties
                  }
                >
                  <ErrorBoundary
                    key={activeModule}
                    scope={`module:${activeModule}`}
                    onGoHome={() => navigate('M01_EXECUTIVE')}
                  >
                    <Suspense
                      fallback={
                        <div className="py-16 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
                          Đang tải phân khu...
                        </div>
                      }
                    >
                      <WorkspaceModuleSwitch activeModule={activeModule} />
                    </Suspense>
                  </ErrorBoundary>
                </div>
              </div>
            </main>

            {/* Flexible Side-by-Side Split-View / Context Drawer */}
            {!deepFocusMode && <UnifiedSplitWorkspace />}

            {/* Contextual Entity Inspector */}
            <InspectorPanel />
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      {!deepFocusMode && <MobileBottomNav />}

      {/* Global Overlays */}
      <RonDynamicIsland />
      <RonAgentEdgeDock />
      <ContextualSelectionBar />
      <SettingsWorkspace />
      <AccessibilityShortcutsOverlay />
      <CommandPaletteModal />
      <SnapshotImportModal />
    </div>
  );
};

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <SettingsProvider>
          <AiosAdapterProvider>
            <ControlCenterProvider>
              <A2AProtocolProvider>
                <StewardProvider>
                  <UnifiedSplitProvider>
                    <ControlCenterShell />
                  </UnifiedSplitProvider>
                </StewardProvider>
              </A2AProtocolProvider>
            </ControlCenterProvider>
          </AiosAdapterProvider>
        </SettingsProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
