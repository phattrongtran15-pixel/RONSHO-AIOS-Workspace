export type LibrarianLayer = "raw" | "wiki";
export type LibrarianStatus = "inbox" | "in_progress" | "distilled" | "canonical";
export type LibrarianPriority = "low" | "medium" | "high" | "critical";
export type LibrarianViewMode = "table" | "board" | "gallery" | "timeline" | "graph";

export interface LibrarianNote {
  note_id: string;
  slug: string;
  title: string;
  layer: LibrarianLayer;
  file_relpath: string;
  status: LibrarianStatus;
  category: string;
  project: string;
  priority: LibrarianPriority;
  tags: string[];
  relations: string[];
  due_date: string;
  source_url: string;
  summary: string;
  body_md: string;
  has_diagram: boolean;
  word_count: number;
  backlinks: string[];
  outgoing_links: string[];
  created_at: string;
  updated_at: string;
}

export interface LibrarianGraphNode {
  id: string;
  title: string;
  category: string;
  project: string;
  layer: LibrarianLayer;
  status: LibrarianStatus;
  has_diagram: boolean;
  degree: number;
}

export interface LibrarianGraphEdge {
  source: string;
  target: string;
  type: string;
}

export interface LibrarianProjectRollup {
  project: string;
  total: number;
  canonical: number;
  diagrams: number;
  links: number;
  words: number;
  completion_pct: number;
}

export interface LibrarianLogEntry {
  log_id: string;
  action: string;
  target_slug: string;
  detail: string;
  created_at: string;
}

export interface LibrarianBundle {
  ok: boolean;
  vault_root: string;
  stats: {
    total_notes: number;
    raw_count: number;
    wiki_count: number;
    diagram_count: number;
    total_links: number;
    orphan_count: number;
  };
  notes: LibrarianNote[];
  graph: {
    nodes: LibrarianGraphNode[];
    edges: LibrarianGraphEdge[];
  };
  project_rollups: LibrarianProjectRollup[];
  logs: LibrarianLogEntry[];
  librarian_rules_md: string;
}

export interface LibrarianResearchResult {
  ok: boolean;
  topic: string;
  angles: string[];
  local_hits: Array<{ slug: string; title: string; summary: string }>;
  sources: Array<{ title: string; url: string; snippet: string; engine: string }>;
  diagram: { ok: boolean; kind: string; node_count: number; mermaid: string; markdown_block: string };
  draft_md: string;
  saved_note: LibrarianNote | null;
}

export interface LibrarianLintResult {
  ok: boolean;
  health_score: number;
  total_notes: number;
  broken_links: Array<{ source: string; missing_target: string; type: string }>;
  orphans: Array<{ slug: string; title: string; layer: string }>;
  missing_metadata: Array<{ slug: string; title: string; issue: string }>;
  checked_at: string;
}

export async function fetchLibrarianBundle(): Promise<LibrarianBundle> {
  const res = await fetch("/api/v1/workspace/librarian/bundle");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function saveLibrarianNote(payload: Partial<LibrarianNote>): Promise<{ ok: boolean; note: LibrarianNote }> {
  const res = await fetch("/api/v1/workspace/librarian/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function deleteLibrarianNote(slug: string): Promise<{ ok: boolean; deleted_slug: string }> {
  const res = await fetch(`/api/v1/workspace/librarian/notes/${encodeURIComponent(slug)}`, { method: "DELETE" });
  return res.json();
}

export async function ingestToLibrarian(payload: {
  title?: string;
  content?: string;
  source_url?: string;
  project?: string;
  category?: string;
  tags?: string[];
  auto_diagram?: boolean;
}): Promise<{ ok: boolean; raw_note?: LibrarianNote; wiki_note?: LibrarianNote; error?: string }> {
  const res = await fetch("/api/v1/workspace/librarian/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function runLibrarianResearch(payload: {
  topic: string;
  project?: string;
  auto_save?: boolean;
}): Promise<LibrarianResearchResult> {
  const res = await fetch("/api/v1/workspace/librarian/research", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function generateDiagramApi(text: string, title?: string): Promise<{ ok: boolean; mermaid: string; markdown_block: string }> {
  const res = await fetch("/api/v1/workspace/librarian/diagram", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, title }),
  });
  return res.json();
}

export async function runLibrarianLint(): Promise<LibrarianLintResult> {
  const res = await fetch("/api/v1/workspace/librarian/lint", { method: "POST" });
  return res.json();
}

export type NoteFontStyle = "default" | "serif" | "mono";

export interface NotePageStyle {
  icon: string;
  cover: string;
  font: NoteFontStyle;
  favorite: boolean;
  locked: boolean;
}

export const DEFAULT_NOTE_STYLE: NotePageStyle = {
  icon: "🧭",
  cover: "",
  font: "default",
  favorite: false,
  locked: false,
};

export function loadNotePageStyle(slug: string): NotePageStyle {
  try {
    const raw = localStorage.getItem(`mark_note_style_${slug}`);
    if (raw) return { ...DEFAULT_NOTE_STYLE, ...JSON.parse(raw) };
  } catch {
    // ignore storage error
  }
  return { ...DEFAULT_NOTE_STYLE };
}

export function saveNotePageStyle(slug: string, style: NotePageStyle): void {
  try {
    localStorage.setItem(`mark_note_style_${slug}`, JSON.stringify(style));
  } catch {
    // ignore storage error
  }
}

export interface NoteAiReply {
  ok: boolean;
  action: string;
  provider: string;
  model_id: string;
  reply_md: string;
  error?: string;
}

export async function askLibrarianNoteAi(payload: {
  prompt?: string;
  action?: string;
  note_title: string;
  note_body: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<NoteAiReply> {
  const res = await fetch("/api/v1/workspace/librarian/ask-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}
