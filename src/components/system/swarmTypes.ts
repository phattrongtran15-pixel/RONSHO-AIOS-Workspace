export interface SwarmRun {
  swarm_id: string;
  title: string;
  topology_mode: string;
  coordinator_id: string;
  status: string;
  head_seq: number;
  brief_count: number;
  shared_prefix_hash: string | null;
  duration_seconds: number | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface SwarmMember {
  swarm_id: string;
  member_id: string;
  conversation_id: string | null;
  home_platform: string | null;
  assigned_role: string;
  stage_order: number;
  depends_on_member: string | null;
  current_phase: string | null;
  wake_mode: string | null;
  active_model: string | null;
  workspace_mode: string | null;
  active_activity: string | null;
  last_post_seq: number | null;
  last_post_preview: string | null;
  killed: number;
  updated_at_utc: string;
}

export interface SwarmBoardMsg {
  id: number;
  swarm_id: string;
  seq: number;
  from_actor: string;
  header_recipients_json: string | null;
  body_mentions_json: string | null;
  kind: string | null;
  content_payload: string;
  input_tokens: number | null;
  cache_read_tokens: number | null;
  output_tokens: number | null;
  cache_hit_ratio: number | null;
  evidence_sha256: string | null;
  request_id: string | null;
  as_of_utc: string;
}

export interface LeanStats {
  dbExists: boolean;
  primaryTable?: string;
  tables: string[];
  taskCount: number;
  recentTasks: Record<string, unknown>[];
}

export interface SwarmLeanOverview {
  ok: boolean;
  runs: SwarmRun[];
  membersBySwarm: Record<string, SwarmMember[]>;
  messagesBySwarm: Record<string, SwarmBoardMsg[]>;
  leanStats: LeanStats;
  generatedAtUtc: string;
  error?: string;
}
