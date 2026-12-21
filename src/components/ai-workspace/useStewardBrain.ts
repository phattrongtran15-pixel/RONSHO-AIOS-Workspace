import { useCallback, useState } from 'react';
import {
  createWsSession,
  fetchSessionPin,
  fetchStewardBrainOverview,
  pingStewardModel,
  runKeySignalCheck,
  runRadar6hScan,
  updateSessionPin,
  type WsBrainOverviewPayload,
} from './aiWorkspaceApi';
import type {
  AgentModeId,
  WsAgentModeSpec,
  WsKeySignalSummary,
  WsModeQueueItem,
  WsModelItem,
  WsPingModelResult,
  WsSessionItem,
  WsSessionPinInfo,
  WsWeaponsState,
} from './aiWorkspaceTypes';

export function useStewardBrain(params: {
  workspaceId: string;
  branch: string;
  activeSessionId: string | null;
  selectedModel: string;
  onCreatedSession: (s: WsSessionItem) => void;
  onError: (msg: string) => void;
}) {
  const [agentModes, setAgentModes] = useState<WsAgentModeSpec[]>([]);
  const [agentMode, setAgentMode] = useState<AgentModeId>('auto');
  const [effectiveMode, setEffectiveMode] = useState('ask');
  const [keySignal, setKeySignal] = useState<WsKeySignalSummary | null>(null);
  const [tierBreakdown, setTierBreakdown] = useState<Record<string, number>>({ S: 0, A: 0, B: 0, C: 0 });
  const [modeQueues, setModeQueues] = useState<Record<string, WsModeQueueItem[]>>({});
  const [radarSchedule, setRadarSchedule] = useState<{ interval_hours?: number; last_radar_utc?: string; next_radar_utc?: string }>();
  const [sessionPin, setSessionPin] = useState<WsSessionPinInfo | null>(null);
  const [weapons, setWeapons] = useState<WsWeaponsState>({ tools: true, skills: true, mcp: true });
  const [pingResult, setPingResult] = useState<WsPingModelResult | null>(null);
  const [busyAction, setBusyAction] = useState<'' | 'keys' | 'radar' | 'ping' | 'pin'>('');
  const [industryPacks, setIndustryPacks] = useState<Array<{ pack_id: string; name_vi: string }>>([]);

  const applyBrainPayload = useCallback((brain: WsBrainOverviewPayload | null, fallbackModels: WsModelItem[]): WsModelItem[] => {
    if (!brain) return fallbackModels;
    if (brain.key_signal || brain.key_pool) setKeySignal(brain.key_signal || brain.key_pool || null);
    if (brain.tier_breakdown) setTierBreakdown(brain.tier_breakdown);
    if (brain.agent_modes?.length) setAgentModes(brain.agent_modes);
    if (brain.mode_queues) setModeQueues(brain.mode_queues);
    if (brain.radar_schedule) setRadarSchedule(brain.radar_schedule);
    if (brain.session_pin) setSessionPin(brain.session_pin);
    if (brain.industry_packs) setIndustryPacks(brain.industry_packs);
    if (!brain.model_cards?.length) return fallbackModels;
    const cardMap = new Map(brain.model_cards.map((c) => [c.model_id, c]));
    const base = fallbackModels.length
      ? fallbackModels
      : brain.model_cards.filter((c) => c.enabled !== false).map((c) => ({
          model_id: c.model_id,
          provider: c.provider,
          label: c.display_name || c.model_id,
          tier: c.tier,
        }));
    return base.map((m) => ({ ...m, tier: m.tier || cardMap.get(m.model_id)?.tier }));
  }, []);

  const refreshPin = useCallback(async (sid: string | null) => {
    setSessionPin(sid ? await fetchSessionPin(sid).catch(() => null) : null);
  }, []);

  const handleCheckKeys = async () => {
    setBusyAction('keys');
    try { setKeySignal(await runKeySignalCheck()); }
    catch (err) { params.onError(err instanceof Error ? err.message : String(err)); }
    finally { setBusyAction(''); }
  };

  const handleScanRadar = async (currentModels: WsModelItem[], setModels: (m: WsModelItem[]) => void) => {
    setBusyAction('radar');
    try {
      await runRadar6hScan();
      const brain = await fetchStewardBrainOverview(params.activeSessionId);
      setModels(applyBrainPayload(brain, currentModels));
    } catch (err) { params.onError(err instanceof Error ? err.message : String(err)); }
    finally { setBusyAction(''); }
  };

  const handlePingModel = async () => {
    setBusyAction('ping');
    try {
      const targetModel = params.selectedModel !== 'auto'
        ? params.selectedModel
        : (sessionPin?.pin_locked && sessionPin.pinned_model_id ? sessionPin.pinned_model_id : 'auto');
      setPingResult(await pingStewardModel({ model_id: targetModel, mode_id: String(agentMode) }));
    } catch (err) { params.onError(err instanceof Error ? err.message : String(err)); }
    finally { setBusyAction(''); }
  };

  const handleTogglePin = async () => {
    let sid = params.activeSessionId;
    setBusyAction('pin');
    try {
      if (!sid) {
        const created = await createWsSession({ workspace_id: params.workspaceId, branch: params.branch, mode: String(agentMode), model_id: params.selectedModel });
        sid = created.session_id;
        params.onCreatedSession(created);
      }
      setSessionPin(await updateSessionPin({ session_id: sid, pin_locked: !(sessionPin?.pin_locked ?? true) }));
    } catch (err) { params.onError(err instanceof Error ? err.message : String(err)); }
    finally { setBusyAction(''); }
  };

  return {
    agentModes, agentMode, setAgentMode, effectiveMode, setEffectiveMode,
    keySignal, tierBreakdown, modeQueues, radarSchedule,
    sessionPin, setSessionPin, refreshPin, weapons, setWeapons,
    pingResult, busyAction, industryPacks, applyBrainPayload,
    handleCheckKeys, handleScanRadar, handlePingModel, handleTogglePin,
  };
}
