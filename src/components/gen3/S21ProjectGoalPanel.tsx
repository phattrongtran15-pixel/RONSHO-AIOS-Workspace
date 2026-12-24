import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FolderGit2, RotateCcw } from 'lucide-react';
import { S21CreateGoalForm } from './S21CreateGoalForm';
import {
  DEFAULT_PROJECT_RECORD,
  computeAcceptProgressPct,
  createProjectGoalOnBridge,
  dispatchReworkTicketOnBridge,
  loadLiveProjectsFromBridge,
  validateProjectGoalForm,
  type ProjectGoalInput,
  type ProjectGoalRecord,
} from './s21ProjectGoalHelpers';

export const S21ProjectGoalPanel: React.FC = () => {
  const [projects, setProjects] = useState<ProjectGoalRecord[]>([DEFAULT_PROJECT_RECORD]);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_PROJECT_RECORD.id);
  const [form, setForm] = useState<ProjectGoalInput>({
    code: '',
    name: '',
    goal: '',
    fgOutput: '',
    kpi: '',
    leadtime: '24h',
    repoPath: 'C:\\Users\\phatt\\RONSHO-AIOS-Workspace',
    worktreePath: 'C:\\wt\\fg1_ui',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [reworkTickets, setReworkTickets] = useState<Array<{ rwkId: string; note: string; synced: boolean }>>([]);

  useEffect(() => {
    let active = true;
    void loadLiveProjectsFromBridge().then((list) => {
      if (active && list.length > 0) {
        setProjects(list);
        setSelectedId(list[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const current = projects.find((p) => p.id === selectedId) || projects[0];
  const progressPct = computeAcceptProgressPct(current.criteria);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProjectGoalForm(form);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      setSaveBanner(null);
      return;
    }
    const created = await createProjectGoalOnBridge(form);
    setProjects((prev) => [created.record, ...prev]);
    setSelectedId(created.record.id);
    setSaveBanner(`Đã lưu ${created.record.id} (${created.via})`);
    setForm({ ...form, code: '', name: '', goal: '', fgOutput: '', kpi: '' });
  };

  const handleAcceptCriterion = (criterionId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== current.id
          ? p
          : {
              ...p,
              criteria: p.criteria.map((c) =>
                c.id === criterionId ? { ...c, status: 'ACCEPT', rwkId: null } : c
              ),
            }
      )
    );
  };

  const handleReworkCriterion = async (criterionId: string) => {
    const target = current.criteria.find((c) => c.id === criterionId);
    const note = target?.reworkNote.trim() || 'Thiếu tiêu chí nghiệm thu';
    const { rwkId, synced } = await dispatchReworkTicketOnBridge(current.id, criterionId, note);
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== current.id
          ? p
          : {
              ...p,
              criteria: p.criteria.map((c) =>
                c.id === criterionId ? { ...c, status: 'REWORK', rwkId } : c
              ),
            }
      )
    );
    setReworkTickets((prev) => [{ rwkId, note, synced }, ...prev.filter((x) => x.rwkId !== rwkId)]);
  };

  const updateReworkNote = (criterionId: string, note: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== current.id
          ? p
          : {
              ...p,
              criteria: p.criteria.map((c) => (c.id === criterionId ? { ...c, reworkNote: note } : c)),
            }
      )
    );
  };

  const toggleArtifactExists = (path: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== current.id
          ? p
          : {
              ...p,
              artifacts: p.artifacts.map((a) => (a.path === path ? { ...a, exists: !a.exists } : a)),
            }
      )
    );
  };

  return (
    <div data-testid="s21-project-goal-panel" className="space-y-4">
      <S21CreateGoalForm
        form={form}
        formErrors={formErrors}
        saveBanner={saveBanner}
        onChange={setForm}
        onSubmit={(e) => void handleSaveProject(e)}
      />

      <section className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <select
              aria-label="Chọn Project"
              value={current.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-9 sm:h-8 px-2.5 max-w-full rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[12px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.name}
                </option>
              ))}
            </select>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)] break-all sm:break-normal">
              FG: {current.fgOutput} · KPI: {current.kpi}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold">Tiến độ (tính thuần từ ACCEPT):</span>
            <span data-testid="s21-progress-pct" className="font-mono-tech text-[14px] font-bold text-[var(--accent-primary)]">
              {progressPct}%
            </span>
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-hairline)]">
          <div className="h-full bg-[var(--status-ok)] transition-all" style={{ width: `${progressPct}%` }} />
        </div>

        <div data-testid="s21-qc-tree" className="space-y-2">
          {current.criteria.map((c) => (
            <div
              key={c.id}
              data-testid={`s21-qc-row-${c.id}`}
              className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-[220px]">
                <span
                  data-testid={`s21-qc-status-${c.id}`}
                  className={`font-mono-tech text-[10.5px] font-bold px-2 py-0.5 rounded ${
                    c.status === 'ACCEPT'
                      ? 'text-[var(--status-ok)] bg-[var(--bg-elevated)]'
                      : c.status === 'REWORK'
                        ? 'text-[var(--status-danger)] bg-[var(--bg-elevated)]'
                        : 'text-[var(--text-muted)] bg-[var(--bg-surface)]'
                  }`}
                >
                  {c.status}
                </span>
                <span className="text-[12.5px] font-medium">
                  {c.id} · {c.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  data-testid={`s21-rework-note-${c.id}`}
                  value={c.reworkNote}
                  onChange={(e) => updateReworkNote(c.id, e.target.value)}
                  placeholder="Ghi chú Rework..."
                  className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] w-40"
                />
                <button
                  type="button"
                  data-testid={`s21-btn-accept-${c.id}`}
                  onClick={() => handleAcceptCriterion(c.id)}
                  className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--status-ok)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>ACCEPT</span>
                </button>
                <button
                  type="button"
                  data-testid={`s21-btn-rework-${c.id}`}
                  onClick={() => void handleReworkCriterion(c.id)}
                  className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--status-danger)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>REWORK</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {reworkTickets.length > 0 && (
          <div data-testid="s21-rework-list" className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-tech text-[11px] space-y-1">
            <div className="font-bold text-[var(--status-danger)]">PHIẾU SỬA ĐÃ ĐẨY VỀ THỢ:</div>
            {reworkTickets.map((t) => (
              <div key={t.rwkId}>
                {t.rwkId} · {t.note} ({t.synced ? 'B07 LIVE' : 'LOCAL'})
              </div>
            ))}
          </div>
        )}
      </section>

      <section
        data-testid="s21-git-artifacts"
        className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <FolderGit2 className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Kho Git, Worktree &amp; Tệp Thành phẩm</span>
          </span>
          <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
            {current.worktreePath} · HEAD {current.commitHash}
          </span>
        </div>
        {current.artifacts.map((art) => (
          <div
            key={art.path}
            className="p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] flex flex-wrap items-center justify-between gap-2"
          >
            <span>{art.path}</span>
            <div className="flex items-center gap-2">
              {!art.exists ? (
                <span
                  data-testid="s21-artifact-missing-badge"
                  className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--status-danger)] font-bold inline-flex items-center gap-1"
                >
                  <AlertTriangle className="w-3 h-3" />
                  MISSING
                </span>
              ) : (
                <span className="text-[var(--status-ok)] font-bold">PRESENT ({art.commitHash})</span>
              )}
              <button
                type="button"
                onClick={() => toggleArtifactExists(art.path)}
                className="px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer"
              >
                Kiểm tra tệp
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
