import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  INITIAL_WORKSPACE_CHAT,
  type SnapshotChatMessage,
} from '../fixtures/realSnapshot';

export type SplitWorkspaceTab = 'chat' | 'blocknote' | 'routing' | 'topology' | 'waves';
export type SplitPresentationMode = 'split' | 'drawer';

export interface SplitContextPayload {
  tab?: SplitWorkspaceTab;
  title?: string;
  prompt?: string;
  modelId?: string;
  autoSend?: boolean;
}

interface UnifiedSplitContextValue {
  open: boolean;
  presentationMode: SplitPresentationMode;
  activeTab: SplitWorkspaceTab;
  contextTitle: string | null;
  pendingPrompt: string | null;
  selectedModelId: string;
  messages: SnapshotChatMessage[];
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  setPresentationMode: (mode: SplitPresentationMode) => void;
  setActiveTab: (tab: SplitWorkspaceTab) => void;
  setSelectedModelId: (modelId: string) => void;
  openWithContext: (payload: SplitContextPayload) => void;
  consumePendingPrompt: () => void;
  appendMessage: (msg: SnapshotChatMessage) => void;
  clearContextTitle: () => void;
}

const UnifiedSplitContext = createContext<UnifiedSplitContextValue | null>(null);

export const UnifiedSplitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [presentationMode, setPresentationMode] = useState<SplitPresentationMode>('split');
  const [activeTab, setActiveTab] = useState<SplitWorkspaceTab>('chat');
  const [contextTitle, setContextTitle] = useState<string | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>('ronsho-model-01');
  const [messages, setMessages] = useState<SnapshotChatMessage[]>(INITIAL_WORKSPACE_CHAT);

  const toggleOpen = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const openWithContext = useCallback((payload: SplitContextPayload) => {
    if (payload.tab) setActiveTab(payload.tab);
    if (payload.title !== undefined) setContextTitle(payload.title || null);
    if (payload.modelId) setSelectedModelId(payload.modelId);
    if (payload.prompt) setPendingPrompt(payload.prompt);
    setOpen(true);
  }, []);

  const consumePendingPrompt = useCallback(() => {
    setPendingPrompt(null);
  }, []);

  const appendMessage = useCallback((msg: SnapshotChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const clearContextTitle = useCallback(() => {
    setContextTitle(null);
  }, []);

  const value = useMemo<UnifiedSplitContextValue>(
    () => ({
      open,
      presentationMode,
      activeTab,
      contextTitle,
      pendingPrompt,
      selectedModelId,
      messages,
      setOpen,
      toggleOpen,
      setPresentationMode,
      setActiveTab,
      setSelectedModelId,
      openWithContext,
      consumePendingPrompt,
      appendMessage,
      clearContextTitle,
    }),
    [
      open,
      presentationMode,
      activeTab,
      contextTitle,
      pendingPrompt,
      selectedModelId,
      messages,
      toggleOpen,
      openWithContext,
      consumePendingPrompt,
      appendMessage,
      clearContextTitle,
    ]
  );

  return (
    <UnifiedSplitContext.Provider value={value}>
      {children}
    </UnifiedSplitContext.Provider>
  );
};

export function useUnifiedSplit(): UnifiedSplitContextValue {
  const ctx = useContext(UnifiedSplitContext);
  if (!ctx) {
    throw new Error('useUnifiedSplit must be used inside UnifiedSplitProvider');
  }
  return ctx;
}
