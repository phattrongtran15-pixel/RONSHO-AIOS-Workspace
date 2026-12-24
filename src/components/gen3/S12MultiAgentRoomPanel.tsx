import React, { useEffect, useMemo, useState } from 'react';
import { Play, Radio, ShieldAlert, Users } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { fetchBridge8001 } from '../../services/bridge8001Client';
import { computeLocalNextRoute } from '../workflows/multiAgentChannelModel';
import {
  BUSINESS_SCENARIO_PRESETS,
  PROVIDER_DEFAULT_MODELS,
  getLocalizedScenarioText,
  getLocalizedSeatRole,
  inferDefaultSeatConfig,
  type BusinessScenarioSpec,
  type LlmProviderId,
  type RoomMessage,
  type RoomSeatConfig,
  type S12FilterSortMode,
} from './s12ScenarioModel';
import { S12RosterBar, S12ScenarioBuilderCard } from './S12ScenarioBuilderCard';

const ROOM_STORAGE_KEY = 'ronsho_s12_room_turns_v1';
const SCENARIO_STORAGE_KEY = 'ronsho_s12_scenario_v2';

export const S12MultiAgentRoomPanel: React.FC = () => {
  const { locale, bi } = useI18n();
  const [scenario, setScenario] = useState<BusinessScenarioSpec>(() => {
    try {
      const raw = localStorage.getItem(SCENARIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BusinessScenarioSpec;
        if (parsed?.seats?.length > 0) return parsed;
      }
    } catch {
      // use preset 0
    }
    return BUSINESS_SCENARIO_PRESETS[0];
  });
  const [turn, setTurn] = useState(0);
  const [cycle, setCycle] = useState(1);
  const [nextActor, setNextActor] = useState(() => BUSINESS_SCENARIO_PRESETS[0].seats[0].seatName);
  const [interruptApplied, setInterruptApplied] = useState(false);
  const [directiveText, setDirectiveText] = useState('');
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentRole, setNewAgentRole] = useState('');
  const [newAgentProvider, setNewAgentProvider] = useState<LlmProviderId>('openrouter');
  const [filterSortMode, setFilterSortMode] = useState<S12FilterSortMode>('ALL_ORDER');
  const [seatQuery, setSeatQuery] = useState('');
  const [addAiOpen, setAddAiOpen] = useState(false);
  const [scenarioEditorOpen, setScenarioEditorOpen] = useState(false);
  const [runningTurn, setRunningTurn] = useState(false);
  const [syncReceipt, setSyncReceipt] = useState<string | null>(null);
  const [schemaSource, setSchemaSource] = useState<'LIVE_8001' | 'LOCAL'>('LOCAL');
  const [messages, setMessages] = useState<RoomMessage[]>(() => {
    try {
      const raw = localStorage.getItem(ROOM_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as RoomMessage[]) : [];
    } catch {
      return [];
    }
  });

  const roster = ['RON', ...scenario.seats.map((s) => s.seatName)];

  const visibleSeats = useMemo(() => {
    let list = [...scenario.seats];
    const q = seatQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.seatName.toLowerCase().includes(q) ||
          getLocalizedSeatRole(s, locale).toLowerCase().includes(q) ||
          s.provider.toLowerCase().includes(q)
      );
    }
    if (filterSortMode === 'FILTER_GEMINI') list = list.filter((s) => s.provider === 'gemini');
    if (filterSortMode === 'FILTER_GROQ') list = list.filter((s) => s.provider === 'groq');
    if (filterSortMode === 'FILTER_CLOUDFLARE') list = list.filter((s) => s.provider === 'cloudflare');
    if (filterSortMode === 'FILTER_OPENROUTER') list = list.filter((s) => s.provider === 'openrouter');
    if (filterSortMode === 'SORT_NAME') list.sort((a, b) => a.seatName.localeCompare(b.seatName));
    if (filterSortMode === 'SORT_PROVIDER') {
      list.sort((a, b) => a.provider.localeCompare(b.provider) || a.seatName.localeCompare(b.seatName));
    }
    return list;
  }, [scenario.seats, filterSortMode, seatQuery, locale]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchBridge8001('/api/v2/control-channel/schema'),
      fetchBridge8001<{
        stores?: { sessions?: Array<{ id?: string; scenario?: BusinessScenarioSpec; turns?: RoomMessage[] }> };
      }>('/api/v2/chatbot/sync/pull'),
    ]).then(([schemaRes, pullRes]) => {
      if (!active) return;
      if (schemaRes.ok) setSchemaSource('LIVE_8001');
      const savedSession = pullRes.data?.stores?.sessions?.find((s) => s.id === 'S12-MULTI-AGENT-ROOM');
      if (savedSession?.scenario?.seats?.length) {
        setScenario(savedSession.scenario);
        localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(savedSession.scenario));
        if (!savedSession.turns?.length) setNextActor(savedSession.scenario.seats[0].seatName);
      }
      if (savedSession?.turns?.length && messages.length === 0) setMessages(savedSession.turns);
    });
    return () => {
      active = false;
    };
  }, []);

  const persistRoom = async (nextList: RoomMessage[], nextScenario: BusinessScenarioSpec = scenario) => {
    localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(nextList));
    localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(nextScenario));
    const currentRoster = ['RON', ...nextScenario.seats.map((s) => s.seatName)];
    const sync = await fetchBridge8001<{ upserted?: number }>('/api/v2/chatbot/sync/push', {
      method: 'POST',
      timeoutMs: 12000,
      body: JSON.stringify({
        device_id: 'ronsho-workspace-s12',
        stores: {
          sessions: [{ id: 'S12-MULTI-AGENT-ROOM', roster: currentRoster, scenario: nextScenario, turns: nextList, updatedAt: new Date().toISOString() }],
          roles: nextScenario.seats.map((seat) => ({ id: `S12-ROLE-${seat.seatName}`, ...seat, updatedAt: new Date().toISOString() })),
          pipelines: [{ id: nextScenario.id || 'S12-SCENARIO-ACTIVE', name: nextScenario.scenarioName, industry: nextScenario.industry, workflowGoal: nextScenario.workflowGoal, seatOrder: currentRoster, updatedAt: new Date().toISOString() }],
        },
      }),
    });
    const ok = Boolean(sync.ok && (sync.data?.upserted ?? 0) > 0);
    setSyncReceipt(ok ? `SYNCED :8001 (${sync.data?.upserted} ${bi('bản ghi', 'records')})` : `LOCAL (${sync.status || 'OFFLINE'})`);
    return ok;
  };

  const handleApplyPreset = async (presetId: string) => {
    const found = BUSINESS_SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setScenario(found);
    setNextActor(found.seats[0]?.seatName || 'AGY-1');
    await persistRoom(messages, found);
  };

  const handleResetPreset = async () => {
    const basePreset = BUSINESS_SCENARIO_PRESETS.find((p) => p.id === scenario.id) ?? BUSINESS_SCENARIO_PRESETS[0];
    setScenario(basePreset);
    setFilterSortMode('ALL_ORDER');
    setSeatQuery('');
    setNextActor(basePreset.seats[0]?.seatName || 'AGY-1');
    await persistRoom(messages, basePreset);
  };

  const handleUpdateSeat = (seatIdx: number, patch: Partial<RoomSeatConfig>) => {
    setScenario((prev) => ({ ...prev, seats: prev.seats.map((s, idx) => (idx === seatIdx ? { ...s, ...patch } : s)) }));
  };

  const handleRemoveSeat = async (seatName: string) => {
    if (scenario.seats.length <= 1) return;
    const nextScenario: BusinessScenarioSpec = { ...scenario, seats: scenario.seats.filter((s) => s.seatName !== seatName) };
    setScenario(nextScenario);
    if (nextActor === seatName) setNextActor(nextScenario.seats[0].seatName);
    await persistRoom(messages, nextScenario);
  };

  const handleAddAgent = async () => {
    const clean = newAgentName.trim().toUpperCase().replace(/\s+/g, '-');
    if (!clean || roster.includes(clean)) return;
    const baseCfg = inferDefaultSeatConfig(clean);
    const addedSeat: RoomSeatConfig = {
      ...baseCfg,
      seatName: clean,
      roleTitle: newAgentRole.trim() || baseCfg.roleTitle,
      roleTitleEn: newAgentRole.trim() || baseCfg.roleTitleEn,
      industryFocus: scenario.industry,
      industryFocusEn: scenario.industryEn || scenario.industry,
      provider: newAgentProvider,
      model: PROVIDER_DEFAULT_MODELS[newAgentProvider],
    };
    const nextScenario: BusinessScenarioSpec = { ...scenario, seats: [...scenario.seats, addedSeat] };
    setScenario(nextScenario);
    setNewAgentName('');
    setNewAgentRole('');
    setAddAiOpen(false);
    await persistRoom(messages, nextScenario);
  };

  const handleNextAiTurn = async () => {
    if (runningTurn) return;
    setRunningTurn(true);
    try {
      const actor = nextActor === 'RON' ? scenario.seats[0]?.seatName || 'AGY-1' : nextActor;
      const seatCfg = scenario.seats.find((s) => s.seatName === actor) || inferDefaultSeatConfig(actor);
      const turnInput = turn > 0 ? turn : 1;
      const apiRes = await fetchBridge8001<{ next_turn?: number; next_cycle?: number; next_actor?: string }>(
        '/api/v2/control-channel/next-route',
        { method: 'POST', body: JSON.stringify({ roster, sender: actor, state: 'DONE', current_turn: turnInput, current_cycle: cycle }) }
      );
      const localRoute = computeLocalNextRoute({ roster, sender: actor, state: 'DONE', currentTurn: turnInput, currentCycle: cycle, e2eAutonomousMandate: false });
      const nextTurnNum = apiRes.data?.next_turn ?? localRoute.nextTurn;
      const nextCycleNum = apiRes.data?.next_cycle ?? localRoute.nextCycle;
      const computedNext = apiRes.data?.next_actor ?? localRoute.nextActor;
      const loc = getLocalizedScenarioText(scenario, locale);
      const seatRole = getLocalizedSeatRole(seatCfg, locale);
      const roomContext = messages.slice(-6).map((m) => ({ role: m.sender.includes('Ron') ? 'user' : 'assistant', text: `[${m.sender}]: ${m.content}` }));
      const llmMessages = roomContext.length > 0 ? roomContext : [{
        role: 'user',
        text: locale === 'en'
          ? `Start scenario "${loc.name}" (${loc.industry}) and give a concise brief to #0 Ron.`
          : `Bắt đầu kịch bản "${loc.name}" (${loc.industry}) và báo cáo ngắn cho #0 Anh Ron.`,
      }];
      const systemInstruction = locale === 'en'
        ? `You are seat ${actor} acting as "${seatRole}" in "${loc.name}" (${loc.industry}). Goal: ${loc.goal}. Reply in 1-2 concise English sentences and hand off to ${computedNext}.`
        : `Bạn là ghế ${actor} vai trò "${seatRole}" trong "${loc.name}" (${loc.industry}). Mục tiêu: ${loc.goal}. Trả lời 1-2 câu tiếng Việt súc tích và bàn giao cho ${computedNext}.`;
      const llmRes = await fetchBridge8001<{ provider?: string; model?: string; reply?: string; detail?: string }>('/api/v2/chatbot/completions', {
        method: 'POST',
        timeoutMs: 25000,
        body: JSON.stringify({ provider: seatCfg.provider, model: seatCfg.model, system_instruction: systemInstruction, messages: llmMessages, allow_fallback: true }),
      });
      const replyText = (llmRes.data?.reply || '').trim();
      const llmOk = Boolean(llmRes.ok && replyText);
      const entry: RoomMessage = {
        id: `rm-${Date.now()}`,
        turn: nextTurnNum,
        cycle: nextCycleNum,
        sender: `${actor} (${seatRole})`,
        state: llmOk ? 'DONE' : 'BLOCKED',
        content: llmOk
          ? `[${actor} · ${llmRes.data?.provider || seatCfg.provider}/${llmRes.data?.model || seatCfg.model}] ${replyText}`
          : `[${actor} · LLM ERROR (${llmRes.status})]: ${llmRes.data?.detail || llmRes.error || bi('Không có phản hồi', 'No response')}`,
        nextActor: computedNext,
        dbSynced: false,
      };
      const updated = [...messages, entry];
      updated[updated.length - 1].dbSynced = llmOk ? await persistRoom(updated) : false;
      setMessages([...updated]);
      setTurn(nextTurnNum);
      setCycle(nextCycleNum);
      setNextActor(computedNext);
      setInterruptApplied(false);
    } finally {
      setRunningTurn(false);
    }
  };

  const handleRonInterrupt = async () => {
    const text = directiveText.trim() || bi('Cắt vòng chỉ đạo từ #0 Anh Ron', 'Sovereign interrupt from #0 Ron');
    const nextCycleNum = cycle + 1;
    const resetNextActor = scenario.seats[0]?.seatName || 'AGY-1';
    await fetchBridge8001('/api/v2/control-channel/next-route', {
      method: 'POST',
      body: JSON.stringify({ roster, sender: 'RON', state: 'DIRECTIVE', current_turn: 0, current_cycle: nextCycleNum }),
    });
    const entry: RoomMessage = { id: `ron-${Date.now()}`, turn: 0, cycle: nextCycleNum, sender: bi('#0 Anh Ron', '#0 Ron'), state: 'SOVEREIGN_INTERRUPT', content: text, nextActor: resetNextActor, dbSynced: false };
    const updated = [...messages, entry];
    updated[updated.length - 1].dbSynced = await persistRoom(updated);
    setMessages([...updated]);
    setTurn(0);
    setCycle(nextCycleNum);
    setNextActor(resetNextActor);
    setInterruptApplied(true);
    setDirectiveText('');
  };

  return (
    <section data-testid="s12-multi-agent-room" className="p-3.5 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-2">
          <Users className="w-4 h-4 text-[var(--accent-primary)]" />
          <h2 className="text-[14.5px] font-bold text-[var(--text-primary)]">{bi('Phòng họp Đa AI (#0 Anh Ron)', 'Multi-Agent Room (#0 Ron)')}</h2>
          <span className="font-mono-tech text-[10.5px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
            <Radio className="w-3 h-3 inline mr-1 text-[var(--status-ok)]" />
            {schemaSource}
          </span>
          {syncReceipt && (
            <span data-testid="s12-sync-receipt" className="font-mono-tech text-[10.5px] px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
              {syncReceipt}
            </span>
          )}
        </div>
        <div data-testid="s12-turn-order" className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
          {bi('Vòng', 'Cycle')} {cycle} · {bi('Lượt kế', 'Next')}: #{roster.indexOf(nextActor) >= 0 ? roster.indexOf(nextActor) : 1} {nextActor}
        </div>
      </header>

      <S12ScenarioBuilderCard
        scenario={scenario}
        scenarioEditorOpen={scenarioEditorOpen}
        addAiOpen={addAiOpen}
        filterSortMode={filterSortMode}
        seatQuery={seatQuery}
        onFilterSortChange={setFilterSortMode}
        onSeatQueryChange={setSeatQuery}
        onToggleAddAi={() => setAddAiOpen((v) => !v)}
        onToggleScenarioEditor={() => setScenarioEditorOpen((v) => !v)}
        onResetPreset={() => void handleResetPreset()}
        onChangeScenario={setScenario}
        onApplyPreset={(id) => void handleApplyPreset(id)}
        onUpdateSeat={handleUpdateSeat}
        onRemoveSeat={(name) => void handleRemoveSeat(name)}
        onSaveScenario={() => void persistRoom(messages, scenario)}
      />

      <S12RosterBar
        seats={visibleSeats}
        totalSeatsCount={scenario.seats.length}
        addAiOpen={addAiOpen}
        newAgentName={newAgentName}
        newAgentRole={newAgentRole}
        newAgentProvider={newAgentProvider}
        onNameChange={setNewAgentName}
        onRoleChange={setNewAgentRole}
        onProviderChange={setNewAgentProvider}
        onAddAgent={() => void handleAddAgent()}
        onRemoveSeat={(name) => void handleRemoveSeat(name)}
      />

      {interruptApplied && (
        <div data-testid="s12-ron-interrupt-badge" className="px-3 py-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--status-warn)] bg-[var(--bg-elevated)] font-mono-tech text-[11.5px] text-[var(--status-warn)] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" />
          <span>{bi(`#0 Anh Ron đã cắt vòng — Cycle ${cycle}`, `#0 Ron interrupted round — Cycle ${cycle}`)}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <input data-testid="s12-ron-interrupt-input" value={directiveText} onChange={(e) => setDirectiveText(e.target.value)} placeholder={bi('#0 Anh Ron nhắn cắt vòng chỉ đạo...', '#0 Ron directive to interrupt round...')} className="flex-1 min-w-[200px] h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]" />
        <button type="button" data-testid="s12-ron-interrupt-btn" onClick={() => void handleRonInterrupt()} className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold text-[12px] cursor-pointer">{bi('#0 Cắt vòng chỉ đạo', '#0 Interrupt Round')}</button>
        <button type="button" data-testid="s12-next-turn-btn" disabled={runningTurn} onClick={() => void handleNextAiTurn()} className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50">
          <Play className="w-3.5 h-3.5" />
          <span>{runningTurn ? bi('Đang gọi LLM...', 'Calling LLM...') : bi('Chạy lượt AI kế tiếp', 'Run Next AI Turn')}</span>
        </button>
      </div>

      <div data-testid="s12-messages-log" className="max-h-72 overflow-y-auto space-y-1.5">
        {messages.map((m) => (
          <div key={m.id} className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]">
            <div className="flex items-center justify-between font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              <span>{bi('Vòng', 'Cycle')} {m.cycle} · #{m.turn} · {m.sender} [{m.state}]</span>
              <span>{bi('Kế', 'Next')}: {m.nextActor} · {m.dbSynced ? 'DB SAVED' : 'LOCAL'}</span>
            </div>
            <div className="mt-0.5 text-[var(--text-primary)]">{m.content}</div>
          </div>
        ))}
      </div>
    </section>
  );
};
