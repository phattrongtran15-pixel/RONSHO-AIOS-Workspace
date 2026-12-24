import React, { lazy } from 'react';
import type { ModuleId } from '../types/controlCenter';
import { S51ExecutiveAndReportsHost } from '../modules/S51ExecutiveAndReportsHost';

const S22UnifiedWorkHost = lazy(() =>
  import('../modules/S22UnifiedWorkHost').then((m) => ({ default: m.S22UnifiedWorkHost }))
);
const M08LivingArchitecture = lazy(() =>
  import('../modules/M08LivingArchitecture').then((m) => ({ default: m.M08LivingArchitecture }))
);
const M09AssetControl = lazy(() =>
  import('../modules/M09AssetControl').then((m) => ({ default: m.M09AssetControl }))
);
const M10KnowledgeWorkspace = lazy(() =>
  import('../modules/M10KnowledgeWorkspace').then((m) => ({ default: m.M10KnowledgeWorkspace }))
);
const M11ReportStudio = lazy(() =>
  import('../modules/M11ReportStudio').then((m) => ({ default: m.M11ReportStudio }))
);
const M14NativeLiveTrace = lazy(() =>
  import('../modules/M14NativeLiveTrace').then((m) => ({ default: m.M14NativeLiveTrace }))
);
const S21ProjectGoalHost = lazy(() =>
  import('../modules/S21ProjectGoalHost').then((m) => ({ default: m.S21ProjectGoalHost }))
);
const M16SelfHealthContract = lazy(() =>
  import('../modules/M16SelfHealthContract').then((m) => ({ default: m.M16SelfHealthContract }))
);
const M19ChatTruthDomino = lazy(() =>
  import('../modules/M19ChatTruthDomino').then((m) => ({ default: m.M19ChatTruthDomino }))
);
const M20AutomationControl = lazy(() =>
  import('../modules/M20AutomationControl').then((m) => ({ default: m.M20AutomationControl }))
);
const M21SystemArsenal = lazy(() =>
  import('../modules/M21SystemArsenal').then((m) => ({ default: m.M21SystemArsenal }))
);
const S32WorkflowBridgeHost = lazy(() =>
  import('../modules/S32WorkflowBridgeHost').then((m) => ({ default: m.S32WorkflowBridgeHost }))
);
const S13AutoFlowExportHost = lazy(() =>
  import('../modules/S13AutoFlowExportHost').then((m) => ({ default: m.S13AutoFlowExportHost }))
);
const M17AiSteward = lazy(() =>
  import('../modules/M17AiSteward').then((m) => ({ default: m.M17AiSteward }))
);
const LiveAutoRoutingStudio = lazy(() =>
  import('../components/studio/LiveAutoRoutingStudio').then((m) => ({
    default: m.LiveAutoRoutingStudio,
  }))
);
const WsBlockNotePage = lazy(() =>
  import('../modules/WsBlockNotePage').then((m) => ({ default: m.WsBlockNotePage }))
);
const M18AiNotes = lazy(() =>
  import('../modules/M18AiNotes').then((m) => ({ default: m.M18AiNotes }))
);
const MoreSubReportHost = lazy(() =>
  import('../modules/MoreSubReportHost').then((m) => ({ default: m.MoreSubReportHost }))
);

export const WorkspaceModuleSwitch: React.FC<{ activeModule: ModuleId }> = ({ activeModule }) => {
  switch (activeModule) {
    case 'M01_EXECUTIVE':
      return <S51ExecutiveAndReportsHost initialTab="OVERVIEW" />;
    case 'M02_DECISIONS':
    case 'M03_WORK':
      return <S22UnifiedWorkHost initialTab="BOARD" />;
    case 'M07_VERIFICATION':
      return <MoreSubReportHost reportId="M07_VERIFICATION" />;
    case 'M09_ASSETS':
      return <M09AssetControl />;
    case 'M04_AI_FLEET':
    case 'M05_SAFETY_LOCKS':
      return <MoreSubReportHost reportId="M05_SAFETY_LOCKS" />;
    case 'M06_RUNTIME_OPS':
      return <MoreSubReportHost reportId="M06_RUNTIME_OPS" />;
    case 'M12_A2A_INSPECTOR':
    case 'M13_A2A_FLEET_COMMAND':
      return <MoreSubReportHost reportId="M12_A2A_INSPECTOR" />;
    case 'M16_SELF_HEALTH':
      return <M16SelfHealthContract />;
    case 'M14_AGENT_LIVE_TRACE':
    case 'CMD_TRACES':
      return <M14NativeLiveTrace />;
    case 'CMD_WORK':
      return <S22UnifiedWorkHost initialTab="DISPATCH" />;
    case 'CMD_SESSIONS':
    case 'CMD_HEALTH':
      return <M16SelfHealthContract />;
    case 'CMD_AI_GUIDE':
    case 'M08_ARCHITECTURE':
      return <M08LivingArchitecture />;
    case 'M20_AUTOMATION_CONTROL':
      return <M20AutomationControl />;
    case 'M21_SYSTEM_ARSENAL':
      return <M21SystemArsenal />;
    case 'M22_WORKFLOWS':
      return <S32WorkflowBridgeHost />;
    case 'M23_LIBRARY':
      return <S13AutoFlowExportHost />;
    case 'M10_KNOWLEDGE':
      return <M10KnowledgeWorkspace />;
    case 'M11_REPORTS':
      return <S51ExecutiveAndReportsHost initialTab="REPORTS" />;
    case 'M15_PROJECT_HUB':
      return <S21ProjectGoalHost />;
    case 'M19_CHAT_TRUTH':
      return <M19ChatTruthDomino />;
    case 'M17_AI_STEWARD':
      return <M17AiSteward />;
    case 'M18_AI_NOTES':
      return <M18AiNotes />;
    case 'WS_ROUTING_43':
      return <LiveAutoRoutingStudio />;
    case 'WS_BLOCKNOTE':
      return <WsBlockNotePage />;
    case 'SUB_CIRCUIT_PROBE':
    case 'SUB_CODE_TOPOLOGY':
    case 'SUB_MCP_BRIDGE':
    case 'SUB_BIN_GUARDIAN':
    case 'SUB_AI_NOTE_SOUL':
    case 'SUB_AI_MORE_TOOLS':
    case 'SUB_LIVING_ARCH_V2':
    case 'SUB_GOVERNANCE_RULES':
      return <MoreSubReportHost reportId={activeModule} />;
    default:
      return <S51ExecutiveAndReportsHost initialTab="OVERVIEW" />;
  }
};
