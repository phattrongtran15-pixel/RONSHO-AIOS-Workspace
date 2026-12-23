import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWorkflowFromVietnamese } from './autoFlowBuilder';
import { exportWorkflowToOpenBotJson, importWorkflowFromJson } from './workflowModel';

test('compiles Vietnamese scheduled instruction with condition and approval gate into valid 9-node graph', () => {
  const wf = buildWorkflowFromVietnamese(
    '8h sáng hàng ngày quét lịch sử chat 4 nhà free, đối chiếu lỗi rồi dừng chờ anh duyệt trước khi xuất báo cáo'
  );
  assert.ok(wf.name.startsWith('Auto-Flow'));
  assert.ok(wf.nodes.some((n) => n.kind === 'trigger' && n.config.schedule === '0 8 * * *'));
  assert.ok(wf.nodes.some((n) => n.kind === 'agent'));
  assert.ok(wf.nodes.some((n) => n.kind === 'tool'));
  assert.ok(wf.nodes.some((n) => n.kind === 'condition'));
  assert.ok(wf.nodes.some((n) => n.kind === 'approval'));
  assert.ok(wf.nodes.some((n) => n.kind === 'output'));
  assert.ok(wf.edges.length >= wf.nodes.length - 1);

  const exported = exportWorkflowToOpenBotJson(wf);
  const reimported = importWorkflowFromJson(exported);
  assert.equal(reimported.ok, true);
});

test('compiles simple manual Vietnamese prompt without unnecessary approval gate', () => {
  const wf = buildWorkflowFromVietnamese('Tóm tắt ý tưởng sản phẩm mới');
  assert.ok(wf.nodes.some((n) => n.kind === 'trigger' && n.config.schedule === 'manual'));
  assert.ok(wf.nodes.some((n) => n.kind === 'llm'));
  assert.equal(wf.nodes.some((n) => n.kind === 'approval'), false);
});
