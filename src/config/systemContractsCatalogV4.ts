/**
 * RON-SHO AIOS — Canonical 8-Contract 3-Tier Architecture & Inherited Design Registry (v4.1)
 * Synchronized 1:1 with docs/contracts/RONSHO_SYSTEM_DESIGN_CONTRACTS_V4.json.
 */

export type ContractTierId =
  | 'TIER_1_DATA_FORMULA_STORAGE'
  | 'TIER_2_API_AUTHORITY_ISOLATION'
  | 'TIER_3_TOKENS_CHARTS_ACCEPTANCE';

export type OperationalPipeState =
  | 'LIVE_DB'
  | 'STREAMING_SSE'
  | 'RETRYING'
  | 'SHADOW_RO'
  | 'CIRCUIT_OPEN'
  | 'FROZEN_423'
  | 'OFFLINE';

export type SemanticDomainState =
  | 'NOMINAL'
  | 'DRIFT_DETECTED'
  | 'HOLD_GATE'
  | 'BLOCKED'
  | 'DONE_UNVERIFIED'
  | 'GP07_VERIFIED'
  | 'T4_ACCEPTED'
  | 'VERIFIED_EMPTY'
  | 'SANDBOX_SIMULATED'
  | 'UNKNOWN';

export type RuntimeFormulaEvalState =
  | 'EVAL_LIVE_COMPLETE'
  | 'EVAL_PARTIAL_DEGRADED'
  | 'EVAL_ZERO_DENOMINATOR'
  | 'EVAL_STALE_SNAPSHOT'
  | 'EVAL_SIMULATED';

export interface StateCodeSpec<T extends string = string> {
  code: T;
  meaningVi: string;
}

export interface FormulaContractSpec {
  metricId: string;
  screenCode: string;
  labelVi: string;
  numerator: string;
  denominator: string;
  exclusions: string[];
  scaleMode: 'LINEAR' | 'BALANCED_SQRT' | 'RATIO_100';
  zeroDenominatorFallback: 'NO_DATA (—)';
  thresholdsVi: string;
}

export interface SystemDesignContractEntry {
  id: 'C-01' | 'C-02' | 'C-03' | 'C-04' | 'C-05' | 'C-06' | 'C-07' | 'C-08';
  tier: ContractTierId;
  tierLabelVi: string;
  titleVi: string;
  ownerBlocks: string[];
  b07LedgerTables: string[];
  transportMechanism: string;
  inputSchemaSummary: string[];
  outputSchemaAndExit: string[];
  stateAndFormulaRules: string[];
  persistenceAndCacheRules: string[];
  enforcementGate: string;
}

export interface InheritedDesignContractCluster {
  clusterId: 'INH-01' | 'INH-02' | 'INH-03' | 'INH-04';
  code: string;
  titleVi: string;
  sourceRef: string;
  rulesVi: string[];
  verificationGate: string;
}

export interface ActiveAiFleetContractSpec {
  policyId: string;
  primaryFreeVerifier: string;
  secondaryFallbackVerifier: string;
  leadOrchestrator: string;
  activePlatforms: string[];
  retiredPlatforms: string[];
  retiredActiveSeats: number;
  retiredRuleVi: string;
  localProxyTopology: {
    workspaceDevPort: number;
    bridgePort: number;
    controlCenterPort: number;
    workspaceApiPort: number;
    localhostDefaultMode: 'LIVE';
  };
}

export const RUNTIME_STATE_TAXONOMY: {
  operationalPipeStates: readonly StateCodeSpec<OperationalPipeState>[];
  semanticDomainStates: readonly StateCodeSpec<SemanticDomainState>[];
  runtimeFormulaStates: readonly StateCodeSpec<RuntimeFormulaEvalState>[];
} = {
  "operationalPipeStates": [
    {
      "code": "LIVE_DB",
      "meaningVi": "Kết nối trực tiếp sổ cái B07 SQLite WAL trong ngưỡng SLA <= 250ms"
    },
    {
      "code": "STREAMING_SSE",
      "meaningVi": "Luồng sự kiện thời gian thực đang mở từ :8001 hoặc :8791"
    },
    {
      "code": "RETRYING",
      "meaningVi": "Đang thử kết nối lại có giới hạn thời gian chờ và chống gửi trùng"
    },
    {
      "code": "SHADOW_RO",
      "meaningVi": "Cầu dao B07 chuyển sang bản chiếu chỉ-đọc, tạm khóa thao tác ghi"
    },
    {
      "code": "CIRCUIT_OPEN",
      "meaningVi": "Ngắt mạch trạm con bị lỗi để cô lập, không làm sập toàn trang"
    },
    {
      "code": "FROZEN_423",
      "meaningVi": "Đóng băng khẩn cấp qua Kill-Switch HTTP 423, chặn lệnh ghi/chạy thử"
    },
    {
      "code": "OFFLINE",
      "meaningVi": "Mất kết nối dịch vụ cục bộ, chuyển sang bản chụp tĩnh hoặc mô phỏng"
    }
  ],
  "semanticDomainStates": [
    {
      "code": "NOMINAL",
      "meaningVi": "Dữ liệu thực tế nằm trong ngưỡng chuẩn vận hành"
    },
    {
      "code": "DRIFT_DETECTED",
      "meaningVi": "Phát hiện lệch mã băm BOX_CONTRACT, sai vị trí B09 hoặc lệch tên miền"
    },
    {
      "code": "HOLD_GATE",
      "meaningVi": "Tạm giữ tại cổng kiểm soát do thiếu điều kiện hoặc chờ làm lại"
    },
    {
      "code": "BLOCKED",
      "meaningVi": "Bị chặn cứng bởi tường lửa chính sách B03 hoặc thiếu Work ID / Lease"
    },
    {
      "code": "DONE_UNVERIFIED",
      "meaningVi": "Tác nhân xây dựng báo hoàn tất (trần của AI), đang chờ kiểm định chéo"
    },
    {
      "code": "GP07_VERIFIED",
      "meaningVi": "Đã có biên lai VRF-* từ tác nhân kiểm định khác họ mô hình"
    },
    {
      "code": "T4_ACCEPTED",
      "meaningVi": "Đã được anh Ron ký nghiệm thu chủ quyền T4"
    },
    {
      "code": "VERIFIED_EMPTY",
      "meaningVi": "Sổ cái B07 đang sống và xác nhận chính xác có 0 bản ghi tồn đọng"
    },
    {
      "code": "SANDBOX_SIMULATED",
      "meaningVi": "Dữ liệu kịch bản mẫu minh họa khi chưa nối máy chủ cục bộ"
    },
    {
      "code": "UNKNOWN",
      "meaningVi": "Chưa đủ căn cứ đo thực tế — hiển thị dấu gạch ngang (—), không ép về 0"
    }
  ],
  "runtimeFormulaStates": [
    {
      "code": "EVAL_LIVE_COMPLETE",
      "meaningVi": "Công thức tính đủ tử số và mẫu số từ nguồn B07 tươi"
    },
    {
      "code": "EVAL_PARTIAL_DEGRADED",
      "meaningVi": "Một trạm thành phần bị trễ; hiển thị kết quả kèm cờ báo thiếu nguồn con"
    },
    {
      "code": "EVAL_ZERO_DENOMINATOR",
      "meaningVi": "Mẫu số thực bằng 0 -> trả về NO_DATA (—), tránh chia 0 hoặc báo % ảo"
    },
    {
      "code": "EVAL_STALE_SNAPSHOT",
      "meaningVi": "Công thức tính trên bản chụp L2 đã quá tuổi tươi quy định"
    },
    {
      "code": "EVAL_SIMULATED",
      "meaningVi": "Công thức chạy trên tập mẫu mô phỏng, tách riêng khỏi mẫu khỏe thật"
    }
  ]
};

export const CANONICAL_SYSTEM_FORMULAS: readonly FormulaContractSpec[] = [{"metricId": "FML-SYS02-ACTIVE-SLA", "screenCode": "SYS-02 / SYS-03", "labelVi": "Tỷ lệ Công việc Đúng hạn SLA & Phân tách Hàng đợi", "numerator": "Số Work đang mở có tuổi chờ <= ngưỡng SLA theo mức ưu tiên P0/P1/P2", "denominator": "Tổng Work đang hoạt động trong work_register (loại trừ CANCELLED & auto-bind ẩn)", "exclusions": ["verifier_role_queue (VRQ)", "a2a_dlq", "CANCELLED", "MOCK_FIXTURE"], "scaleMode": "BALANCED_SQRT", "zeroDenominatorFallback": "NO_DATA (—)", "thresholdsVi": "Xanh >= 95% · Vàng 80%–94% · Đỏ < 80% hoặc có P0 bị BLOCKED"}, {"metricId": "FML-SYS04-B09-PLACEMENT", "screenCode": "SYS-04", "labelVi": "Tỷ lệ Quy hoạch Đúng vị trí Chuẩn B09 & Trọn vẹn Sản phẩm", "numerator": "CORRECTLY_PLACED + CANONICAL_PLACED có chữ ký SHA-256 hợp lệ", "denominator": "Tổng tài sản định danh trong AIOS.db thuộc phạm vi bộ lọc loại trừ hiện hành", "exclusions": ["Các phân nhóm người dùng chủ động loại trừ qua AssetExclusionFilter"], "scaleMode": "RATIO_100", "zeroDenominatorFallback": "NO_DATA (—)", "thresholdsVi": "Xanh khi 0 mục MISPLACED P0 · Vàng khi còn mục UNKNOWN/thiếu hash · Đỏ khi có P0 sai vùng"}, {"metricId": "FML-SYS05-4LAYER-STABILITY", "screenCode": "SYS-05", "labelVi": "Độ ổn định 4 Lớp Sức khỏe Hệ thống (0–100%)", "numerator": "Số điểm đo khỏe thật (Services Online / Probes thật đạt / Phiên không xung đột / 0 P0 DLQ)", "denominator": "Tổng mẫu đo thực tế của từng lớp độc lập (tách riêng hoàn toàn mẫu MOCK_SIMULATED)", "exclusions": ["MOCK_SIMULATED probes (hiển thị nhãn Mô phỏng riêng, không cộng vào tử/mẫu thật)"], "scaleMode": "RATIO_100", "zeroDenominatorFallback": "NO_DATA (—)", "thresholdsVi": "Xanh >= 95% · Vàng 70%–94% · Đỏ < 70% hoặc có xung đột khóa FCFS / P0 Incident"}, {"metricId": "FML-SYS07-ARCH-COMPLIANCE", "screenCode": "SYS-07", "labelVi": "Độ Tuân thủ Kiến trúc Sống, Khớp Hash 10 Khối & Điểm Hội tụ Repo", "numerator": "Số luật Archify đạt + số khối lõi B01–B10 khớp tiền tố SHA-256 BOX_CONTRACT & 0 vòng lặp cấm", "denominator": "Tổng luật kiểm định thực thi + 10 khối lõi chuẩn 3-2-4+1", "exclusions": ["Thư mục lưu trữ lạnh ngoài phạm vi quét sản xuất (90_ARCHIVE, quarantine)"], "scaleMode": "RATIO_100", "zeroDenominatorFallback": "NO_DATA (—)", "thresholdsVi": "Xanh khi 0 khối DRIFT & 0 vòng lặp AST · Đỏ ngay khi phát hiện Mutual Cycle > 0 hoặc lệch Hash"}];

export const EIGHT_CANONICAL_CONTRACTS: readonly SystemDesignContractEntry[] = [{"id": "C-01", "tier": "TIER_1_DATA_FORMULA_STORAGE", "tierLabelVi": "Tầng 1 · Mạch Dữ liệu, Công thức & Lưu trữ", "titleVi": "Hợp đồng Tuyến Trạm B01–B10 & Phong bì Tích hợp B07", "ownerBlocks": ["B01", "B02", "B03", "B06", "B07", "B08", "B09", "B10"], "b07LedgerTables": ["STATE (T01..T06: work_register, sessions, file_lock_registry)", "QUEUE (T07..T10: verifier_role_queue, ready_queue, a2a_dlq)", "GOALS (T11..T14) · MEMORIES (T15..T20) · LOGS_USAGE (T21..T26) · QUARANTINE (T27..T28)"], "transportMechanism": "RONSHO_DATA_ENVELOPE_V1: INLINE (<= 64KB) | CLAIM_CHECK (> 64KB gửi vé URI + SHA-256) | B07 Read-Only Views", "inputSchemaSummary": ["Bắt buộc: work_id (làn ghi), trace_id, from_block, to_block, authority_mode, khung lọc thời gian/miền", "Gói sai schema bị chặn trước khi vào trạm và đẩy về runtime/logs/schema_failures/<block_id>"], "outputSchemaAndExit": ["Đính kèm provenance (trạm phát, bảng B07 gốc, payload_sha256, captured_at_utc)", "3 trạng thái Flow Exit: COMPLETED (có readback) | HALTED_FAIL_CLOSED (kèm rollback_status) | PAUSED_AWAITING_SOVEREIGN"], "stateAndFormulaRules": ["Mỗi bảng biểu trên UI khai báo rõ trạm phát và bảng T01..T28 đối ứng, không đọc bảng mồ côi"], "persistenceAndCacheRules": ["Chỉ B07 mở kết nối ghi trực tiếp vào AIOS.db; các khối B01..B10 không gọi chéo SQLite"], "enforcementGate": "B03 Pre-Action Schema Gate & B07 Hybrid-C Data Broker Check"}, {"id": "C-02", "tier": "TIER_1_DATA_FORMULA_STORAGE", "tierLabelVi": "Tầng 1 · Mạch Dữ liệu, Công thức & Lưu trữ", "titleVi": "Hợp đồng Trạng thái Kép & Công thức Thời điểm Vận hành", "ownerBlocks": ["B03", "B07", "B08", "B10"], "b07LedgerTables": ["T01:work_register", "T07:verifier_role_queue", "T21:execution_traces", "T25:health_probes"], "transportMechanism": "Envelope Header (Operational State) tách biệt khỏi Payload Body (Semantic State + Formula Eval State)", "inputSchemaSummary": ["Nhận tập bản ghi thô đã gắn cờ nguồn (aios_db | static_snapshot | sandbox_simulated) và bộ lọc đang chọn"], "outputSchemaAndExit": ["Trả về giá trị đã tính kèm mã công thức metricId, trạng thái đường ống, trạng thái ngữ nghĩa và trạng thái công thức"], "stateAndFormulaRules": ["Tách 7 Trạng thái Vận hành (LIVE_DB..OFFLINE) khỏi 10 Trạng thái Ngữ nghĩa (NOMINAL..UNKNOWN)", "Gắn 5 Trạng thái Công thức lúc chạy: EVAL_LIVE_COMPLETE | EVAL_PARTIAL_DEGRADED | EVAL_ZERO_DENOMINATOR | EVAL_STALE_SNAPSHOT | EVAL_SIMULATED"], "persistenceAndCacheRules": ["Khi mẫu số bằng 0 (EVAL_ZERO_DENOMINATOR), hiển thị NO_DATA (—), không ép null/unknown thành số 0"], "enforcementGate": "TruthGuard Formula Unit Tests (systemHealthModel.test.ts & assetGovernanceUtils.test.ts)"}, {"id": "C-03", "tier": "TIER_1_DATA_FORMULA_STORAGE", "tierLabelVi": "Tầng 1 · Mạch Dữ liệu, Công thức & Lưu trữ", "titleVi": "Hợp đồng Lưu trữ Vật lý WAL/Pre-Journal & Bộ nhớ đệm 3 Tầng", "ownerBlocks": ["B04", "B07", "B09"], "b07LedgerTables": ["AIOS.db WAL", "journal/*.wal (Pre-Journal)", "T16:memory_chunks_fts", "T27:quarantine_ledger"], "transportMechanism": "ACID WAL Single-Writer + Write-Ahead Pre-Journal + 3-Tier Cache (L1 RAM -> L2 Snapshot JSON -> L3 Browser)", "inputSchemaSummary": ["Yêu cầu ghi phải kèm lease_id, fencing_token hiện hành và mã băm nội dung trước khi ghi"], "outputSchemaAndExit": ["Biên nhận commit_receipt + readback_sha256 + tín hiệu hủy đệm khi system_epoch tăng"], "stateAndFormulaRules": ["Tuổi bản chụp (Snapshot Age) vượt ngưỡng tươi phải tự động chuyển nhãn sang STALE kèm last_good_read_utc"], "persistenceAndCacheRules": ["Vật lý: AIOS.db đặt tại RON_AIOS_VAULT ngoài Git; tệp xuất B04/B09 gắn SHA-256 + hạn lưu TTL T0..T3 + cách ly 7 ngày", "Đệm L1 hủy theo Epoch/Fencing; Đệm L2 phục vụ xem dự phòng chỉ-đọc; Đệm L3 trình duyệt không lưu quyền GP-07 / ACCEPTED / Lease"], "enforcementGate": "B07 Read-Back Hash Verification & B04 NTFS Read-Only Memory Seal"}, {"id": "C-04", "tier": "TIER_2_API_AUTHORITY_ISOLATION", "tierLabelVi": "Tầng 2 · Giao tiếp API, Quyền & Đóng hộp", "titleVi": "Hợp đồng Cổng Proxy API & Trần Thẩm quyền GP-07", "ownerBlocks": ["B01", "B02", "B06", "B08"], "b07LedgerTables": ["T03:leases", "T06:sovereign_decision_ledger", "T08:work_verifications"], "transportMechanism": "3-Port Same-Origin Express Proxy (:3001/:3000 -> :8001 Bridge, :3000 Control Center & :8791 Workspace · Default LIVE on localhost)", "inputSchemaSummary": ["Header định danh phiên, mã WRK do máy chủ cấp (giao diện không tự sinh WRK-*), không gửi SQL thô"], "outputSchemaAndExit": ["Phân tách 4 nấc biên nhận: Executed (HTTP 200) != Read-Back != GP-07 VERIFIED (VRF-*) != Ron ACCEPTED (T4)"], "stateAndFormulaRules": ["Khi /health/kill-switch bật HTTP 423 hoặc nguồn STALE/SIMULATED, khóa cứng các nút ghi và chạy thử công cụ"], "persistenceAndCacheRules": ["Mọi quyết định T4 và biên lai GP-07 phải đọc trực tiếp từ sổ cái B07 sau khi ghi"], "enforcementGate": "GP-07 Cross-Family Verifier Gate & HTTP 423 Fail-Closed Guard"}, {"id": "C-05", "tier": "TIER_2_API_AUTHORITY_ISOLATION", "tierLabelVi": "Tầng 2 · Giao tiếp API, Quyền & Đóng hộp", "titleVi": "Hợp đồng Đóng hộp 10 Khối lõi & Vệ sinh Tài sản B09", "ownerBlocks": ["B03", "B08", "B09"], "b07LedgerTables": ["T26:asset_registry", "T27:bin_quarantine_proposals"], "transportMechanism": "Static AST Dependency Audit + BOX_CONTRACT.json + ASSET_ID_CARD.json + BIN System Guardian", "inputSchemaSummary": ["Cây mã nguồn core/b01..b10, products/* và danh mục unified_asset_catalog.json"], "outputSchemaAndExit": ["Báo cáo khối khớp/lệch mã băm, danh sách vòng lặp phụ thuộc cấm (Mutual Cycles) và đề xuất cách ly theo màu rủi ro"], "stateAndFormulaRules": ["Tuân thủ POL-SLOC-01 (vùng tối ưu 60–350 dòng, trần cứng 600 dòng/tệp, <= 60 dòng/hàm); không tạo Block 11"], "persistenceAndCacheRules": ["Tệp mồ côi hoặc đặt sai vùng chuyển qua khu cách ly 7 ngày có biên bản trước khi dọn sạch"], "enforcementGate": "Archify Rule Engine & B09 Zero-Orphan Territory Scanner"}, {"id": "C-06", "tier": "TIER_3_TOKENS_CHARTS_ACCEPTANCE", "tierLabelVi": "Tầng 3 · Hiển thị, Biểu đồ & Nghiệm thu", "titleVi": "Hợp đồng Token Sáng/Tối & Khung Đáp ứng Đa màn hình", "ownerBlocks": ["B01", "B05"], "b07LedgerTables": ["ui_preferences (:8791 / MR-02 Settings 22 mục)"], "transportMechanism": "100% Semantic CSS Variables (ronshoTokens.css) · 0% Iframe · 4 Trục Appearance", "inputSchemaSummary": ["Thứ tự ưu tiên cấu hình: Policy > Session > Project > User > Default trên 22 mục cài đặt"], "outputSchemaAndExit": ["Dark Obsidian (#101010 / #151515 / #1E1E1E / #FF790F) & Light Work Command (#F4F2EC / #FFFFFF / #C2410C)", "1 Sidebar trái 3 miền duy nhất; đáp ứng 4 dải màn hình (390px, 768px, 1440px, 2560px); vùng chạm >= 44px"], "stateAndFormulaRules": ["4 trạng thái khung bắt buộc: EMPTY (thu gọn <= 48px), SPARSE_1_2 (căn giữa), DENSE (phân trang <= 50 dòng), STALE_ERROR"], "persistenceAndCacheRules": ["Tùy chọn giao diện đồng bộ qua /api/v1/workspace/ui-preferences và đệm L3 localStorage"], "enforcementGate": "Live CSS Token Reader & Responsive Viewport Check (0px tràn ngang)"}, {"id": "C-07", "tier": "TIER_3_TOKENS_CHARTS_ACCEPTANCE", "tierLabelVi": "Tầng 3 · Hiển thị, Biểu đồ & Nghiệm thu", "titleVi": "Hợp đồng Ngữ nghĩa Biểu đồ & Kết luận Hành động Máy", "ownerBlocks": ["B05", "B08"], "b07LedgerTables": ["Ánh xạ trực tiếp từ kết quả công thức C-02"], "transportMechanism": "Recharts Theme Tokens + tabular-nums + Deterministic Machine Conclusion Footer", "inputSchemaSummary": ["Chuỗi dữ liệu đã chuẩn hóa cùng đơn vị đo từ C-02"], "outputSchemaAndExit": ["Cơ cấu tổng 100% không chồng chéo -> Donut có khung chú giải cố định chiều cao (như SYS-04)", "Sức khỏe đa lớp độc lập -> Thanh ngang quy chuẩn 0–100% (như SYS-05); Tiến độ kích hoạt -> Cột chồng Active/Inactive (như SYS-08)"], "stateAndFormulaRules": ["Tránh dùng biểu đồ cột so sánh các nhóm khác đơn vị đo; mỗi cụm biểu đồ đi kèm khung kết luận hành động ưu tiên"], "persistenceAndCacheRules": ["Bấm vào lát cắt hoặc thanh biểu đồ phải lọc trực tiếp xuống bảng sổ cái bên dưới"], "enforcementGate": "Chart-to-Formula Semantic Review & Interactive Drill-Down Test"}, {"id": "C-08", "tier": "TIER_3_TOKENS_CHARTS_ACCEPTANCE", "tierLabelVi": "Tầng 3 · Hiển thị, Biểu đồ & Nghiệm thu", "titleVi": "Hợp đồng Nghiệm thu 4 Cổng & Chống Lệch Số Liên Tầng", "ownerBlocks": ["B08", "B10"], "b07LedgerTables": ["T08:work_verifications", "T19:defect_pattern_ledger"], "transportMechanism": "4 Release Gates (Product -> Playbook -> Acceptance GP-04 -> Consistency SHA-256) + 13 Ca TC-01..TC-13", "inputSchemaSummary": ["Gói mã nguồn sau thi công, bộ test đơn vị/tích hợp và kết quả chụp DOM thực tế"], "outputSchemaAndExit": ["Biên lai kiểm định độc lập VRF-* khi khớp số liệu giữa huy hiệu thanh vỏ/công cụ với bảng chi tiết bên trong"], "stateAndFormulaRules": ["Đèn/nút trên thanh công cụ (ví dụ Đăng kiểm 10 Khối ở SYS-06) đọc cùng một biến trạng thái với bảng chi tiết"], "persistenceAndCacheRules": ["Mọi tệp sửa đổi phải đọc đối chiếu lại SHA-256 và đạt mã thoát 0 trên tsc + unit test + vite build"], "enforcementGate": "tsc --noEmit + node --test + vite build + KILO_EXEC GP-07 Primary Free Verifier (CODEX_EXEC Fallback)"}];

export const ACTIVE_AI_FLEET_CONTRACT: ActiveAiFleetContractSpec = {
  "policyId": "RON_A2A_DYNAMIC_MODEL_POLICY_V2",
  "primaryFreeVerifier": "KILO_EXEC",
  "secondaryFallbackVerifier": "CODEX_EXEC",
  "leadOrchestrator": "GEMINI_EXEC",
  "activePlatforms": [
    "GEMINI",
    "KILO",
    "ANTIGRAVITY",
    "GPT",
    "CODEX",
    "GOOSE",
    "OPENCLAW",
    "OPENCODE",
    "HERMES"
  ],
  "retiredPlatforms": [
    "CLAUDE"
  ],
  "retiredActiveSeats": 0,
  "retiredRuleVi": "Claude đã ngừng vận hành hoàn toàn (0 ghế active); cấm gán nhãn runtime, bộ lọc hoặc dữ liệu mẫu Claude ảo.",
  "localProxyTopology": {
    "workspaceDevPort": 3001,
    "bridgePort": 8001,
    "controlCenterPort": 3000,
    "workspaceApiPort": 8791,
    "localhostDefaultMode": "LIVE"
  }
};

export const INHERITED_DESIGN_CONTRACTS: readonly InheritedDesignContractCluster[] = [{"clusterId": "INH-01", "code": "DESIGN_CONTRACT_V1_2_5AXES", "titleVi": "Design Contract v1.2 · Chuẩn 1_Chat, 5 Trục Appearance & 3 Tầng Cưỡng chế", "sourceRef": "DESIGN_CONTRACT.md v1.2 (workflows/workspace_design_contract)", "rulesVi": ["Trang chuẩn tham chiếu: 1_Chat (WorkspaceChatModule); Obsidian Dark (#101010/#151515/#1E1E1E) & Light (#F4F2EC/#FFFFFF).", "Đủ 5 trục Appearance: Theme, Contrast (Default / Strong), Font (Plus Jakarta Sans + JetBrains Mono), Font size, Compact Density.", "Cấm phông Georgia, cấm bảng màu rêu cũ @untitledstyle3, cấm dùng Cam Tín hiệu #FF790F cho huy hiệu thẩm quyền/đã xác thực, cấm họa tiết Kinh Dịch trong @ronsho_aios.", "3 tầng cưỡng chế: AGENTS.md + 4 Shared Primitives + lệnh kiểm định tự động check:design."], "verificationGate": "DesignGatePanel + Live CSS Token Reader + check:design"}, {"clusterId": "INH-02", "code": "SHEET_AND_TRACE_SCHEMA_CONTRACT", "titleVi": "Hợp đồng Khóa Cột Báo cáo, Bảng tính INDEX/MATCH & 14 Cột Live Trace", "sourceRef": "Tab 4 Sheet_Schema_Contract (FLD-01..20) & SYS-06 3-Zone Trace Audit", "rulesVi": ["Sheet Schema: Ép kiểu đầu vào (FLD-01..20) + truy xuất đầu ra theo tên cột INDEX/MATCH (OUT-01..06, 0 chữ cái cột cứng).", "4 cổng hậu đồng bộ (GATE-S1..S4): khớp header 1:1, 0 chuỗi lẫn trong ô số, 0% <= tỷ lệ <= 100%, lệch đọc lại SQLite <= 0.1.", "Live Trace 14 cột 3 vùng: Vùng 1 Nhà AI (AI, ENV, Thread/Msg ID = platform_chat_id, Chat Name) · Vùng 2 Nhà RON-SHO (Phiên/Vai trò = session_id + ronsho_actor, chặn tiền tố trc_* rơi vào ID_AI -> UNBOUND, Quyền, Tools) · Vùng 3 Thực thi (Status, ACT, Tool, Target, Work ID, MS, Giờ).", "Chống nhiễm chuỗi con: phân giải hãng AI chỉ đọc ai_platform/client_source/ronsho_actor, tuyệt đối không quét target_path hay chat_name."], "verificationGate": "traceSchemaContract.ts + GATE-S1..S4 Schema Oracles"}, {"clusterId": "INH-03", "code": "A2A_KILO_PRIMARY_ACTIVE_FLEET", "titleVi": "Hợp đồng Đội hình AI Sống & KILO_EXEC Giám định viên GP-07 Chính", "sourceRef": "RON_A2A_DYNAMIC_MODEL_POLICY_V2 (MSG-A95AB223306D)", "rulesVi": ["KILO_EXEC là Giám định viên GP-07 miễn phí chính (Primary Free Verifier); CODEX_EXEC là tuyến dự phòng (Secondary Fallback).", "Claude đã off hoàn toàn (0 ghế vận hành); dẹp sạch nhãn CLAUDE/cld-sre-01 khỏi bộ lọc, dropdown và dữ liệu mô phỏng.", "4 tuyến A2A công khai trên :8001: GET /a2a/agent-cards, GET /.well-known/agent-card.json, GET /a2a/inbox, POST /a2a/verify/dispatch kèm SSE Monitor & Kill Tree."], "verificationGate": "GP-07 Cross-Family Check + Active Fleet Zero-Claude Test"}, {"clusterId": "INH-04", "code": "LIVING_ARCH_C4_1PAGE_REDLINES", "titleVi": "3 Lằn ranh Đỏ Case-Loop v4.0 (RL-3CHAT-01..03) & Bàn giao Kiến trúc 1 Trang", "sourceRef": "Case-Loop v4.0 Red Lines & ARCHITECTURE_HANDOFF_1PAGE.md", "rulesVi": ["RL-3CHAT-01: Cấm thẻ chữ C4 tĩnh không tương tác; SYS-07 bắt buộc dùng sơ đồ C4/Graph phóng to, kéo thả và bấm mở mã nguồn.", "RL-3CHAT-02: Mọi dọn dẹp tệp bắt buộc qua khu cách ly 7 ngày tại ổ D (D:\\RON_AIOS_QUARANTINE* kèm RESTORE.ps1 và biên bản).", "RL-3CHAT-03: Cấm đoán mò cờ CLI hoặc nhãn DOM khi chưa đọc trực tiếp; duy trì bản bàn giao sống 1 trang 0-token (/api/architecture/handoff-1page)."], "verificationGate": "SYS-07 Interactive Graph + SOP-07 Quarantine Ledger"}];
