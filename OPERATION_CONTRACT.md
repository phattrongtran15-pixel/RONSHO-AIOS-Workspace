# RON-SHO OS — HỢP ĐỒNG VẬN HÀNH CHUẨN OPENBOT & AIOS (OPERATION CONTRACT SSOT v1.0)

> **Phạm vi:** Toàn bộ cơ chế tạo Bot, tạo/nhân bản Agent, quy tắc Thêm tài nguyên, Giỏ Áo Mới & quy trình vận hành trên `RONSHO-AIOS-Workspace` (`:3001`) đồng bộ chuẩn `OpenBot v0.92.0` + `RON-SHO Gen 3`.
> **Bản máy đọc khóa cổng:** [`docs/contracts/OPERATION_CONTRACT_V1.json`](./docs/contracts/OPERATION_CONTRACT_V1.json) · **Sổ tay thực hành:** [`docs/OPERATIONS_HANDBOOK.md`](./docs/OPERATIONS_HANDBOOK.md) · **Hợp đồng Giao diện:** [`DESIGN_CONTRACT.md`](./DESIGN_CONTRACT.md).

---

## ĐIỀU 1 — NGUYÊN TẮC TẠO BOT MỚI (`OPS-BOT-01`)
1. **Định danh bất biến & Tách hạt giống Avatar:** Mỗi Bot có mã duy nhất `bot-<uuid>` / `agent-<uuid>`, luồng hội thoại gốc `ron-thread-<uuid>`, và trường `avatarSeed` tách rời khỏi ID (để khi nâng cấp/di trú không bị đổi gương mặt đại diện).
2. **Hàng đợi tạo tuần tự & Hoàn tác nguyên tử:** Mọi lệnh tạo Bot phải đi qua **Semaphore Queue + `operationId` chống bấm đúp**. Tạo thư mục `Agents/<bot_id>/` trước khi ghi Sổ cái; **nếu ghi DB lỗi -> tự động xóa sạch thư mục vừa tạo** (`0` thư mục mồ côi).
3. **Cô lập Workspace & Quyền thực thi (`access`):**
   - `access = "workspace"`: Bắt buộc tắt quyền điều khiển máy (`computerUse = false`); chỉ được ghi trong `[workspacePath, Shared/Transfers, ...additionalFolders]` trừ `excludedFolders`.
   - `access = "full"`: Cho phép thao tác toàn vùng nhưng vẫn chịu khóa `excludedFolders` và tường lửa `B03`.
4. **Trần số lượng & Hồ sơ tối thiểu:** Tối đa `100` Bot hoạt động trên một Host; tên `<= 100` ký tự; bắt buộc đủ `provider`, `model`, `reasoningEffort`, `memory`, `backupModels[]`.

---

## ĐIỀU 2 — NGUYÊN TẮC TẠO & ĐIỀU PHỐI AGENT MỚI (`OPS-AGT-02`)
1. **Tách rạch ròi 3 chế độ (Cấm nhập nhằng):**
   - **`Mở Chat Con` (`CHILD_CHAT`):** Tạo nhánh hội thoại mới trên cùng một Bot, kế thừa đủ 9 Điểm SYS-08, **không tạo thư mục mới**.
   - **`Tạo Agent Mới` (`NEW_AGENT`):** Cấp mới hoàn toàn định danh, `workspacePath` riêng, bộ nhớ riêng và khóa `B06`.
   - **`Nhân Bản Agent` (`DUPLICATE_AGENT`):** Kiểm tra `operationId` chống trùng; dựng thư mục tạm `.ron-stage`; map lại đường dẫn `excludedFolders` từ thư mục cũ sang thư mục mới; giữ `avatarSeed`, `chatColor`, `backupModels`.
2. **CQRS & Ngủ Chờ 0-Token (`agent_waits`):** Thay đổi trạng thái ghi theo dòng sự kiện nối tiếp (`orchestration_events` + `command_receipts`), UI chỉ đọc qua bảng chiếu (`projection_*`). Agent A giao việc cho Agent B phải nghỉ ở trạng thái `agent_waits` (`0` CPU / `0` Token) tới khi nhận biên lai đánh thức `wake_delivery_id`.
3. **Phân quyền kiểm định `GP-07`:** Builder chỉ được chốt tối đa `DONE`; một AI khác họ ký `VERIFIED`; quyền `ACCEPTED` thuộc duy nhất Thuyền trưởng Ron.

---

## ĐIỀU 3 — NGUYÊN TẮC THÊM CỦA OPENBOT (`OPS-ADD-03`)
1. **Thêm Skill (`ManagedSkillService`):** Kiểm tra **Ownership Marker** trước khi ghi. Nếu thư mục đích đã có Skill do người dùng tự tạo (không mang marker hệ thống), **bảo toàn nguyên vẹn không ghi đè** và ghi log cảnh báo; đo token/chi phí thực theo từng lần nạp (`skill_loads`).
2. **Thêm Ký Ức (`agent_memories`):** Phân tách `origin: automatic | manual`, khử trùng lặp bằng `UNIQUE(agent_id, normalized_text)`, cho phép khóa phạm vi theo `site` và bật/tắt đưa vào ngữ cảnh (`memory_selections`).
3. **Thêm Thư Mục & Loại Trừ (`folders`):** Luôn chuẩn hóa `realpath` chống symlink thoát hộp cát; **`excludedFolders` luôn có độ ưu tiên cao hơn `allowed_folders`**.
4. **Thêm Routine & Workflow (`9-Node FSM`):**
   - Routine bắt buộc khai báo `limit_policy (wait | skip)`, `missed_policy (skip | run-once)` và `run_in (chat | thread)`.
   - Workflow chỉ dùng **9 loại Node chuẩn**: `prompt`, `asset`, `llm`, `agent`, `image`, `trigger`, `condition` (`yes/no`), `approval`, `output`; **6 trạng thái FSM**: `running -> approval -> stopping -> done | failed | stopped`; **3 chế độ song song**: `skip | queue | parallel (2..10)`; có snapshot phiên bản `workflow_versions` (`auto | restore | run`).
5. **Trao đổi Tệp Liên Bot:** Đi qua cầu chung `Shared/Transfers/`, **cấm Bot này ghi thẳng vào `workspacePath` của Bot khác**.

---

## ĐIỀU 4 — HỢP ĐỒNG THAY ÁO & "GIỎ ÁO MỚI ĐẸP" (`OPS-SKIN-04`)
1. **Hệ 12 Màu Ngữ Nghĩa Chuẩn OpenBot:** Mọi bộ áo (Skin) trong Giỏ Áo bắt buộc khai báo đủ 12 khe chuẩn (`canvas`, `frame`, `sidebar`, `surface`, `text`, `textMuted`, `border`, `accent`, `accentForeground`, `success`, `warning`, `danger`) + thang bề mặt Obsidian 6 bậc (`#0d0d0d` -> `#2a2a2a`).
2. **2 Lớp Hoàn Thiện & Chuyển Động Mượt:** Hỗ trợ chuyển mượt giữa **Obsidian Phẳng** và **Window Glass (`blur(24px)`)**, Sliding Tabs chuẩn `250ms cubic-bezier(0.22, 1, 0.36, 1)`.
3. **2 Cục Nổi Đặc Sản OpenBot:** **`RonAgentEdgeDock`** (menu chọn nhanh/tạo/nhân bản Agent & mini chat) và **`RonDynamicIsland`** (viên thuốc kính mờ hiện nhịp sống `:8001` / `GP-07` thay nút FAB đè chữ).

---

## ĐIỀU 5 — CỔNG KIỂM TỰ ĐỘNG BẮT BUỘC
Mọi thay đổi trước khi đóng gói/bàn giao phải vượt qua đồng thời: `npm run check:design`, `npm run check:ops`, `npm run lint` và `npm run build`.
