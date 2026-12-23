import React, { useEffect, useState } from 'react';
import { Briefcase, Play, Plus, Radio, Save, ShieldAlert, Sliders, Trash2, Users } from 'lucide-react';
import { fetchBridge8001 } from '../../services/bridge8001Client';
import { computeLocalNextRoute } from '../workflows/multiAgentChannelModel';
import {
  BUSINESS_SCENARIO_PRESETS,
  PROVIDER_DEFAULT_MODELS,
  inferDefaultSeatConfig,
  type BusinessScenarioSpec,
  type LlmProviderId,
  type RoomMessage,
  type RoomSeatConfig,
} from './s12ScenarioModel';

const ROOM_STORAGE_KEY = 'ronsho_s12_room_turns_v1';
const SCENARIO_STORAGE_KEY = 'ronsho_s12_scenario_v2';

export const S12MultiAgentRoomPanel: React.FC = () => {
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

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchBridge8001('/api/v2/control-channel/schema'),
      fetchBridge8001<{
        stores?: {
          sessions?: Array<{ id?: string; scenario?: BusinessScenarioSpec; turns?: RoomMessage[] }>;
        };
      }>('/api/v2/chatbot/sync/pull'),
    ]).then(([schemaRes, pullRes]) => {
      if (!active) return;
      if (schemaRes.ok) setSchemaSource('LIVE_8001');
      const savedSession = pullRes.data?.stores?.sessions?.find((s) => s.id === 'S12-MULTI-AGENT-ROOM');
      if (savedSession?.scenario?.seats?.length) {
        setScenario(savedSession.scenario);
        localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(savedSession.scenario));
        if (!savedSession.turns?.length) {
          setNextActor(savedSession.scenario.seats[0].seatName);
        }
      }
      if (savedSession?.turns?.length && messages.length === 0) {
        setMessages(savedSession.turns);
      }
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
          sessions: [
            {
              id: 'S12-MULTI-AGENT-ROOM',
              roster: currentRoster,
              scenario: nextScenario,
              turns: nextList,
              updatedAt: new Date().toISOString(),
            },
          ],
          roles: nextScenario.seats.map((seat) => ({
            id: `S12-ROLE-${seat.seatName}`,
            ...seat,
            updatedAt: new Date().toISOString(),
          })),
          pipelines: [
            {
              id: nextScenario.id || 'S12-SCENARIO-ACTIVE',
              name: nextScenario.scenarioName,
              industry: nextScenario.industry,
              workflowGoal: nextScenario.workflowGoal,
              seatOrder: currentRoster,
              updatedAt: new Date().toISOString(),
            },
          ],
        },
      }),
    });
    const ok = Boolean(sync.ok && (sync.data?.upserted ?? 0) > 0);
    setSyncReceipt(ok ? `SYNCED :8001 (${sync.data?.upserted} bản ghi)` : `LOCAL (${sync.status || 'OFFLINE'})`);
    return ok;
  };

  const handleApplyPreset = async (presetId: string) => {
    const found = BUSINESS_SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setScenario(found);
    setNextActor(found.seats[0]?.seatName || 'AGY-1');
    await persistRoom(messages, found);
  };

  const handleUpdateSeat = (seatIdx: number, patch: Partial<RoomSeatConfig>) => {
    setScenario((prev) => ({
      ...prev,
      seats: prev.seats.map((s, idx) => (idx === seatIdx ? { ...s, ...patch } : s)),
    }));
  };

  const handleRemoveSeat = async (seatName: string) => {
    if (scenario.seats.length <= 1) return;
    const nextScenario: BusinessScenarioSpec = {
      ...scenario,
      seats: scenario.seats.filter((s) => s.seatName !== seatName),
    };
    setScenario(nextScenario);
    if (nextActor === seatName) {
      setNextActor(nextScenario.seats[0].seatName);
    }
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
      industryFocus: scenario.industry,
      provider: newAgentProvider,
      model: PROVIDER_DEFAULT_MODELS[newAgentProvider],
    };
    const nextScenario: BusinessScenarioSpec = {
      ...scenario,
      seats: [...scenario.seats, addedSeat],
    };
    setScenario(nextScenario);
    setNewAgentName('');
    setNewAgentRole('');
    await persistRoom(messages, nextScenario);
  };

  const handleSaveScenario = async () => {
    await persistRoom(messages, scenario);
  };

  const handleNextAiTurn = async () => {
    if (runningTurn) return;
    setRunningTurn(true);
    try {
      const actor = nextActor === 'RON' ? scenario.seats[0]?.seatName || 'AGY-1' : nextActor;
      const seatCfg = scenario.seats.find((s) => s.seatName === actor) || inferDefaultSeatConfig(actor);
      const turnInput = turn > 0 ? turn : 1;
      const apiRes = await fetchBridge8001<{
        next_turn?: number;
        next_cycle?: number;
        next_actor?: string;
      }>('/api/v2/control-channel/next-route', {
        method: 'POST',
        body: JSON.stringify({
          roster,
          sender: actor,
          state: 'DONE',
          current_turn: turnInput,
          current_cycle: cycle,
        }),
      });

      const localRoute = computeLocalNextRoute({
        roster,
        sender: actor,
        state: 'DONE',
        currentTurn: turnInput,
        currentCycle: cycle,
        e2eAutonomousMandate: false,
      });

      const nextTurnNum = apiRes.data?.next_turn ?? localRoute.nextTurn;
      const nextCycleNum = apiRes.data?.next_cycle ?? localRoute.nextCycle;
      const computedNext = apiRes.data?.next_actor ?? localRoute.nextActor;

      const roomContext = messages.slice(-6).map((m) => ({
        role: m.sender.includes('Anh Ron') ? 'user' : 'assistant',
        text: `[${m.sender}]: ${m.content}`,
      }));
      const llmMessages =
        roomContext.length > 0
          ? roomContext
          : [{ role: 'user', text: `Bắt đầu kịch bản "${scenario.scenarioName}" (${scenario.industry}) và báo cáo ngắn gọn cho #0 Anh Ron.` }];

      const llmRes = await fetchBridge8001<{
        provider?: string;
        model?: string;
        reply?: string;
        detail?: string;
      }>('/api/v2/chatbot/completions', {
        method: 'POST',
        timeoutMs: 25000,
        body: JSON.stringify({
          provider: seatCfg.provider,
          model: seatCfg.model,
          system_instruction:
            `Bạn là ghế ${actor} với vai trò "${seatCfg.roleTitle}" (chuyên môn: ${seatCfg.industryFocus}) ` +
            `trong kịch bản "${scenario.scenarioName}" (Ngành: ${scenario.industry}). ` +
            `Mục tiêu luồng nghiệp vụ: ${scenario.workflowGoal}. ` +
            `Hãy trả lời 1-2 câu tiếng Việt đúng vai trò này và bàn giao cho ${computedNext} theo luật: ${seatCfg.handoffRule}`,
          messages: llmMessages,
          allow_fallback: true,
        }),
      });

      const replyText = (llmRes.data?.reply || '').trim();
      const llmOk = Boolean(llmRes.ok && replyText);
      const actualProv = llmRes.data?.provider || seatCfg.provider;
      const actualModel = llmRes.data?.model || seatCfg.model;

      const entry: RoomMessage = {
        id: `rm-${Date.now()}`,
        turn: nextTurnNum,
        cycle: nextCycleNum,
        sender: `${actor} (${seatCfg.roleTitle})`,
        state: llmOk ? 'DONE' : 'BLOCKED',
        content: llmOk
          ? `[${actor} · ${actualProv}/${actualModel}] ${replyText}`
          : `[${actor} · LỖI LLM (${llmRes.status})]: ${llmRes.data?.detail || llmRes.error || 'Không nhận được phản hồi'}`,
        nextActor: computedNext,
        dbSynced: false,
      };
      const updated = [...messages, entry];
      const synced = llmOk ? await persistRoom(updated) : false;
      updated[updated.length - 1].dbSynced = synced;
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
    const text = directiveText.trim() || 'Cắt vòng chỉ đạo từ #0 Anh Ron';
    const nextCycleNum = cycle + 1;
    const resetNextActor = scenario.seats[0]?.seatName || 'AGY-1';

    await fetchBridge8001('/api/v2/control-channel/next-route', {
      method: 'POST',
      body: JSON.stringify({
        roster,
        sender: 'RON',
        state: 'DIRECTIVE',
        current_turn: 0,
        current_cycle: nextCycleNum,
      }),
    });

    const entry: RoomMessage = {
      id: `ron-${Date.now()}`,
      turn: 0,
      cycle: nextCycleNum,
      sender: '#0 Anh Ron',
      state: 'SOVEREIGN_INTERRUPT',
      content: text,
      nextActor: resetNextActor,
      dbSynced: false,
    };
    const updated = [...messages, entry];
    const synced = await persistRoom(updated);
    updated[updated.length - 1].dbSynced = synced;
    setMessages([...updated]);
    setTurn(0);
    setCycle(nextCycleNum);
    setNextActor(resetNextActor);
    setInterruptApplied(true);
    setDirectiveText('');
  };

  return (
    <section
      data-testid="s12-multi-agent-room"
      className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-2">
          <Users className="w-4 h-4 text-[var(--accent-primary)]" />
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
            Phòng họp Vòng tròn Đa AI (#0 Anh Ron)
          </h2>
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="s12-toggle-scenario-btn"
            onClick={() => setScenarioEditorOpen((v) => !v)}
            className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Sliders className="w-3 h-3 text-[var(--accent-primary)]" />
            <span>{scenarioEditorOpen ? 'Đóng Kịch bản' : 'Kịch bản & Vai trò'}</span>
          </button>
          <div data-testid="s12-turn-order" className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
            Vòng {cycle} · Lượt kế: #{roster.indexOf(nextActor) >= 0 ? roster.indexOf(nextActor) : 1} {nextActor}
          </div>
        </div>
      </header>

      {/* Active Business Scenario Banner */}
      <div className="px-3 py-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-2 min-w-0">
          <Briefcase className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
          <span className="font-semibold text-[var(--text-primary)] truncate">{scenario.scenarioName}</span>
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] font-mono-tech text-[10px] text-[var(--text-secondary)]">
            {scenario.industry}
          </span>
        </div>
        <select
          data-testid="s12-preset-select"
          aria-label="Chọn kịch bản nghiệp vụ mẫu"
          value={BUSINESS_SCENARIO_PRESETS.some((p) => p.id === scenario.id) ? scenario.id : ''}
          onChange={(e) => {
            if (e.target.value) void handleApplyPreset(e.target.value);
          }}
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
        >
          <option value="" disabled>Mẫu nghiệp vụ nhanh...</option>
          {BUSINESS_SCENARIO_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.scenarioName}</option>
          ))}
        </select>
      </div>

      {/* Expandable Custom Business Scenario & Per-Seat Role Builder */}
      {scenarioEditorOpen && (
        <div data-testid="s12-scenario-builder" className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] space-y-2.5 text-[11.5px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              data-testid="s12-scenario-name-input"
              value={scenario.scenarioName}
              onChange={(e) => setScenario((p) => ({ ...p, scenarioName: e.target.value, id: 'custom-scenario' }))}
              placeholder="Tên kịch bản nghiệp vụ..."
              className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
            <input
              data-testid="s12-scenario-industry-input"
              value={scenario.industry}
              onChange={(e) => setScenario((p) => ({ ...p, industry: e.target.value, id: 'custom-scenario' }))}
              placeholder="Ngành nghề (vd: Bán lẻ, Tài chính, AIOS...)"
              className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>
          <input
            data-testid="s12-scenario-goal-input"
            value={scenario.workflowGoal}
            onChange={(e) => setScenario((p) => ({ ...p, workflowGoal: e.target.value, id: 'custom-scenario' }))}
            placeholder="Mục tiêu luồng nghiệp vụ..."
            className="w-full h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          />

          <div className="space-y-1.5">
            {scenario.seats.map((seat, idx) => (
              <div key={seat.seatName} className="grid grid-cols-1 md:grid-cols-12 gap-1.5 items-center p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                <span className="md:col-span-2 font-mono-tech font-bold text-[11px]">#{idx + 1} {seat.seatName}</span>
                <input
                  value={seat.roleTitle}
                  onChange={(e) => handleUpdateSeat(idx, { roleTitle: e.target.value })}
                  placeholder="Vai trò trong luồng..."
                  className="md:col-span-4 h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                />
                <select
                  value={seat.provider}
                  onChange={(e) => {
                    const prov = e.target.value as LlmProviderId;
                    handleUpdateSeat(idx, { provider: prov, model: PROVIDER_DEFAULT_MODELS[prov] });
                  }}
                  className="md:col-span-2 h-7 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                >
                  <option value="gemini">Gemini</option>
                  <option value="groq">Groq</option>
                  <option value="cloudflare">Cloudflare</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
                <input
                  value={seat.handoffRule}
                  onChange={(e) => handleUpdateSeat(idx, { handoffRule: e.target.value })}
                  placeholder="Luật bàn giao..."
                  className="md:col-span-3 h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => void handleRemoveSeat(seat.seatName)}
                  disabled={scenario.seats.length <= 1}
                  title="Xóa ghế AI"
                  className="md:col-span-1 h-7 px-2 rounded border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--status-danger)] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              data-testid="s12-save-scenario-btn"
              onClick={() => void handleSaveScenario()}
              className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu kịch bản (:8001)</span>
            </button>
          </div>
        </div>
      )}

      {/* Roster Badges + Wired + Thêm AI */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-2.5 py-1 rounded-[var(--ui-radius-xs)] border border-[var(--accent-primary)] bg-[var(--bg-elevated)] font-mono-tech text-[11px] font-bold">
          #0 RON (Chủ tọa)
        </span>
        {scenario.seats.map((seat, idx) => (
          <span
            key={seat.seatName}
            title={`${seat.roleTitle} (${seat.provider}/${seat.model})`}
            className="px-2.5 py-1 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px]"
          >
            #{idx + 1} {seat.seatName} · {seat.roleTitle}
          </span>
        ))}
        <input
          data-testid="s12-add-agent-input"
          value={newAgentName}
          onChange={(e) => setNewAgentName(e.target.value)}
          placeholder="Tên AI (vd KILO-1)"
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] w-32"
        />
        <input
          data-testid="s12-add-role-input"
          value={newAgentRole}
          onChange={(e) => setNewAgentRole(e.target.value)}
          placeholder="Vai trò (vd Pháp chế)..."
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] w-36"
        />
        <select
          aria-label="Hãng LLM cho AI mới"
          value={newAgentProvider}
          onChange={(e) => setNewAgentProvider(e.target.value as LlmProviderId)}
          className="h-7 px-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px]"
        >
          <option value="openrouter">OpenRouter</option>
          <option value="gemini">Gemini</option>
          <option value="groq">Groq</option>
          <option value="cloudflare">Cloudflare</option>
        </select>
        <button
          type="button"
          data-testid="s12-add-agent-btn"
          onClick={() => void handleAddAgent()}
          className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Thêm AI</span>
        </button>
      </div>

      {interruptApplied && (
        <div
          data-testid="s12-ron-interrupt-badge"
          className="px-3 py-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--status-warn)] bg-[var(--bg-elevated)] font-mono-tech text-[11.5px] text-[var(--status-warn)] flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>#0 Anh Ron đã cắt vòng tức thì — Reset thứ tự: #0 -&gt; #1 -&gt; #2 (Cycle {cycle})</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          data-testid="s12-ron-interrupt-input"
          value={directiveText}
          onChange={(e) => setDirectiveText(e.target.value)}
          placeholder="#0 Anh Ron nhắn cắt vòng chỉ đạo..."
          className="flex-1 min-w-[200px] h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
        />
        <button
          type="button"
          data-testid="s12-ron-interrupt-btn"
          onClick={() => void handleRonInterrupt()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold text-[12px] cursor-pointer"
        >
          #0 Cắt vòng chỉ đạo
        </button>
        <button
          type="button"
          data-testid="s12-next-turn-btn"
          disabled={runningTurn}
          onClick={() => void handleNextAiTurn()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{runningTurn ? 'Đang gọi LLM...' : 'Chạy lượt AI kế tiếp'}</span>
        </button>
      </div>

      <div data-testid="s12-messages-log" className="max-h-72 overflow-y-auto space-y-1.5">
        {messages.map((m) => (
          <div
            key={m.id}
            className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]"
          >
            <div className="flex items-center justify-between font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              <span>
                Cycle {m.cycle} · Turn #{m.turn} · {m.sender} [{m.state}]
              </span>
              <span>Kế tiếp: {m.nextActor} · {m.dbSynced ? 'DB SAVED' : 'LOCAL'}</span>
            </div>
            <div className="mt-0.5 text-[var(--text-primary)]">{m.content}</div>
          </div>
        ))}
      </div>
    </section>
  );
};
