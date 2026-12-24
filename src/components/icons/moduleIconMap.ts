import type { RSCustomIconName } from './rsIconTypes';
import type { ModuleId } from '../../types/controlCenter';

export const MODULE_RS_ICON: Record<ModuleId, RSCustomIconName> = {
  M01_EXECUTIVE: 'system/control-center',
  M02_DECISIONS: 'governance/evidence-receipt',
  M03_WORK: 'governance/evidence-receipt',
  M04_AI_FLEET: 'agent/squad',
  M05_SAFETY_LOCKS: 'orchestration/fcfs-lock',
  M06_RUNTIME_OPS: 'system/db-wal',
  M07_VERIFICATION: 'governance/gp07-shield',
  M08_ARCHITECTURE: 'knowledge/living-graph',
  M09_ASSETS: 'knowledge/asset-registry',
  M10_KNOWLEDGE: 'knowledge/notebook',
  M11_REPORTS: 'knowledge/report-studio',
  M12_A2A_INSPECTOR: 'orchestration/a2a-envelope',
  M13_A2A_FLEET_COMMAND: 'orchestration/a2a-envelope',
  M14_AGENT_LIVE_TRACE: 'system/sse-stream',
  M15_PROJECT_HUB: 'system/workspace',
  M16_SELF_HEALTH: 'governance/heartbeat',
  M17_AI_STEWARD: 'agent/atlas',
  M18_AI_NOTES: 'knowledge/citation-source',
  M19_CHAT_TRUTH: 'knowledge/chat-truth',
  M20_AUTOMATION_CONTROL: 'orchestration/rolling-wave',
  M21_SYSTEM_ARSENAL: 'system/arsenal',
  M22_WORKFLOWS: 'orchestration/pipeline',
  M23_LIBRARY: 'knowledge/asset-registry',
  CMD_WORK: 'orchestration/pipeline',
  CMD_SESSIONS: 'agent/presence-live',
  CMD_HEALTH: 'governance/heartbeat',
  CMD_TRACES: 'system/sse-stream',
  CMD_AI_GUIDE: 'knowledge/living-graph',
  WS_ROUTING_43: 'orchestration/smart-route',
  WS_BLOCKNOTE: 'knowledge/notebook',
  SUB_CIRCUIT_PROBE: 'agent/pulse',
  SUB_CODE_TOPOLOGY: 'orchestration/dag-graph',
  SUB_MCP_BRIDGE: 'system/mcp-bridge',
  SUB_BIN_GUARDIAN: 'agent/bin-guardian',
  SUB_AI_NOTE_SOUL: 'knowledge/memory-vault',
  SUB_AI_MORE_TOOLS: 'system/skill-gateway',
  SUB_LIVING_ARCH_V2: 'governance/box-contract',
  SUB_GOVERNANCE_RULES: 'governance/box-contract',
};

export function getModuleRSIcon(moduleId: ModuleId): RSCustomIconName {
  return MODULE_RS_ICON[moduleId] ?? 'system/control-center';
}
