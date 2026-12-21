# PLAYBOOK VẬN HÀNH NHÓM, GỌI AGENT XUYÊN ID & 6 SHEET FRONTEND (OPENBOT v0.92.0 ↔ RON-SHO)

> **Phương pháp kiểm chứng:** Bóc tách tĩnh trực tiếp từ `C:\Users\phatt\AppData\Local\Programs\OpenBot\resources\app.asar` (`out/main/index.js`, `out/preload/index.cjs`, `out/renderer/assets/*`) + `C:\Users\phatt\AppData\Roaming\OpenBot\openbot.db?mode=ro` + Thực chiến UI/CDP `:9229` (đã dọn sạch nhóm thử nghiệm `CHANNELS_FINAL: []` và tắt sạch tiến trình `REMAINING_PROCS=0`, `state: "clean"`).

---

## PHẦN 1 — TẠO NHÓM (GROUP CHAT / CHANNEL) & THƯ MỤC SIDEBAR (`FOLDERS` / `ALL` / `UNREAD`)

### 1.1. Bảng SQLite & Tệp Lưu Trữ Thật (`openbot.db` + JSON Sidecar)

#### A. Nhóm Chat / Multi-Agent Room (`projection_channel_*`)
Trong `openbot.db`, OpenBot mô hình hóa phòng Nhóm là **Channel** theo kiến trúc CQRS (`orchestration_events` ghi sự kiện -> chiếu sang bảng `projection_channel_*`):

| Bảng SQLite (`openbot.db`) | Cột khóa & Trường cốt lõi | Vai trò thực tế |
| :--- | :--- | :--- |
| **`projection_channels`** | `channel_id PK`, `channel_json` (`name`, `title`, `instructions`, **`members: [{agentId}]`**, **`leadAgentId`**, `archived`, `revision`, `createdAt`) | Danh sách phòng Nhóm & thành viên (`members[]`), xác định `leadAgentId` mặc định. |
| **`projection_channel_tasks`** | `task_id PK`, `channel_id FK`, `task_json` (`ownerAgentId`, `parentTaskId`, `rootTaskId`, `requestMessageId`, `state`, `dependencies[]`, `revision`) | Cây công việc trong Nhóm: phân biệt task gốc (`parentTaskId = null`) và subtask con (`heldSubtasks`). |
| **`projection_channel_assignments`** | `assignment_id PK`, `channel_id FK`, `task_id FK`, `delivery_id UNIQUE`, `assignment_json` (`state`, `awaitedTaskIds[]`) | Gắn từng lượt chạy (`delivery_id`) của một Agent thành viên với `task_id` cụ thể. |
| **`projection_channel_contexts`** | `PK(channel_id, agent_id)`, `thread_id UNIQUE FK -> projection_threads`, `session_id`, `through_sequence`, `summary_version` | **Mỗi Agent trong Nhóm giữ 1 `thread_id` ngữ cảnh riêng** để không lẫn session LLM với Agent khác. |
| **`projection_channel_messages`** | `PK(channel_id, message_id)`, `sequence`, `message_json` (`author`, `text`, `replyToMessageId`, `attachments`, `turnId`) | Lịch sử tin nhắn chung của cả phòng Nhóm theo thứ tự `sequence`. |
| **`projection_channel_reads`** | `PK(channel_id, member_id)`, `through_sequence` | Theo dõi vị trí đã đọc của từng thành viên (`Unread` badge của Nhóm). |
| **`projection_channel_memories`** | `memory_id PK`, `channel_id FK`, `normalized_text`, `origin ('automatic'\|'manual')`, `UNIQUE(channel_id, normalized_text)` | Ký ức dùng chung cấp Nhóm (khác ký ức riêng của từng Agent trong `projection_agent_memories`). |
| **`projection_channel_summaries`** | `channel_id PK`, `version`, `through_sequence`, `text` | Bản tóm tắt ngữ cảnh chung khi nén (`Compact context`). |
| **`projection_channel_routines`** & **`_routine_runs`** | `routine_id PK`, `limit_policy ('wait'\|'skip')`, `missed_policy ('skip'\|'run-once')`, `status` | Lịch chạy tự động cấp phòng Nhóm. |

#### B. Trạng thái Chưa Đọc (`Unread`) & Chat Con / Thread
- **Chat 1-1 & Chat Con:** Lưu tại `projection_threads` (`thread_id`, `agent_id`, `active_turn_id`) và `projection_agent_threads` (`origin: 'user'|'agent'`, `branch_source_thread_id`, `branch_source_message_id`, `workflow_id`, `routine_id`).
- **Đánh dấu đã đọc / chưa đọc:**
  - `projection_thread_reads(thread_id, member_id, through_message_id)` + `projection_thread_read_baselines(thread_id, through_message_id)`.
  - Chat trực tiếp thành viên: `projection_direct_threads` + `projection_direct_reads(thread_id, member_id, last_read_sequence)`.
  - Nhóm: `projection_channel_reads(channel_id, member_id, through_sequence)`.

#### C. Thư mục Phân Nhóm Sidebar (`Folders` / `All` / `Edit tabs`)
- **Không có bảng `projection_folders` trong `openbot.db`!** Toàn bộ bố cục thư mục & ghim Sidebar lưu tại tệp JSON cấu hình trong `%APPDATA%\OpenBot\`:
  - **`openbot-sidebar-layout-v1.json`** (quản lý bởi `SIDEBAR_FOLDERS_CAPABILITY = "sidebar-folders-v1"`, route `/v1/sidebar-folders`, `/v1/sidebar-folders/actions`; giới hạn cứng `SECTION_LIMIT = 100` thư mục, `NAME_LIMIT = 40` ký tự, `CHAT_LIMIT = 10000` gắn kết).
  - **`openbot-sidebar-pins-v1.json`** (ghim đầu danh sách).
  - Ngoài ra có **`openbot-library-folders-v1.json`** và **`openbot-workflow-folders-v1.json`** cho Library và Workflows.
- Tab lọc nhanh trên UI (`Sidebar`): **`All`** · **`Unread`** · **`Edit tabs`** (`sidebar.tabs.edit`) · **`Filter chats`** (`sidebar.filter.button`) · Nút **`+`** (`New agent, channel or folder`).

### 1.2. Kênh IPC, Luồng UI Tạo Nhóm & Thuật Toán Chọn Agent Trả Lời

#### A. Kênh IPC Thật (`out/preload/index.cjs` -> `out/main/index.js`)
- `agent:channels:list` (`listChannels`) · `agent:channels:read` (`readChannel`)
- `agent:channels:command` (`channelCommand`: `send`, `create`, `add-member`, `remove-member`, `set-retry`, `retry-now`, `pause-retry`, `read`)
- `agent:channels:delete` (`deleteChannel(channelId)`) · `agent:channels:delete-message` · `agent:channels:set-image`
- `agent:channels:clear-context` · `agent:channels:delete-history` · `agent:channels:compact-context`
- `agent:channel-memories:*`, `agent:channel-routines:*`, `agent:channel-folders:*`
- `agent:list-conversation-reads` · `agent:mark-conversation-read` · `agent:mark-conversation-unread`

#### B. Luồng UI Tạo Nhóm & Quản Trị Thành Viên (đã kiểm chứng trên CDP `:9229`)
1. Bấm nút **`+`** (`aria-label="New agent, channel or folder"`) -> hiện menu 3 mục: `New agent` | `New channel` | `New folder` (*ảnh `g01_sidebar_plus_menu.png`*).
2. Chọn **`New channel`** -> mở hộp thoại nhập tên Nhóm (`Ex: Project Falcon`), ô `Search agents` và checkbox chọn nhiều Agent thành viên -> bấm **`Create`** (*ảnh `g02_new_channel_modal.png`, `g02b_new_channel_filled.png`*).
3. Vào phòng Nhóm mới tạo (*ảnh `g06_group_chat_room.png`*), bấm tên Nhóm trên thanh tiêu đề để mở drawer **`Channel settings`** (*ảnh `g09_group_settings_drawer.png`*): thêm/bớt thành viên (`Add member` / `Remove`), bật `Keep memories in this channel`, `Folders`, `Compact context`, `Delete history`, `Delete channel`.

#### C. Cơ Chế Quyết Định Agent Nào Trả Lời Trong Nhóm (`#recipients` — `out/main/index.js @9394210`)
Khi người dùng gửi tin nhắn (`command.type === "send"`), hàm `this.#recipients(eligible, text, command.recipientAgentId)` quyết định danh sách Agent nhận task theo đúng thứ tự ưu tiên sau:
1. **`recipientAgentId` tường minh** (nếu người dùng trả lời trực tiếp vào tin nhắn của 1 Agent hoặc chọn đích danh).
2. **`leadingAddress(text)` — Mention có cấu trúc ở đầu/trong tin:** Phân tích thẻ `@[Tên Agent](agent:<agent_id>)` (hoặc `@everyone` để đánh thức toàn bộ `eligible` members).
3. **`#typedAddress(eligible, text)` — Fallback gõ tay `@TênAgent`:** Nếu không có thẻ cấu trúc, quét chuỗi `@Tên` theo khớp tiền tố không phân biệt hoa thường, **tên dài nhất khớp trước** (chỉ nhận nếu khớp duy nhất 1 thành viên).
4. **Suy luận tiếp nối (`continues` / `repliedMember` / `leadAgentId`):**
   - Nếu trả lời vào tin nhắn cũ của Agent X (`replyToMessageId`) -> giao cho `repliedMember` (Agent X).
   - Nếu đang có 1 task `running` do chính user đó mở và tin nhắn bắt đầu bằng từ nối (`also`, `instead`, `actually`, `continue`, `resume`, `yes`, `no`...) hoặc `steersWhenBusy(running) === true` -> **steer** thẳng vào Agent đang chạy đó.
   - Nếu không có `@mention` nào -> `recipients[0] ?? null` -> định tuyến về **`leadAgentId`** của Nhóm (trong `CHANNEL_ASSIGNMENT_LEAD`, các thành viên còn lại **giữ nguyên trạng thái rảnh `idle`**, không tự nhảy vào trả lời trừ khi được gán việc!).
5. **Đa người nhận (`recipients.length > 1`):** `recipients[0]` giữ task chính (`task`), `recipients.slice(1)` mỗi Agent được tạo 1 task song song (`others = recipients.slice(1).map(agentId => this.newTask(...))`).

---

## PHẦN 2 — GỌI AGENT TRẢ LỜI XUYÊN ID (`@mention`, `send_message`, `agent_waits`, `wake_delivery_id`, `Shared/Transfers`)

### 2.1. Công Cụ & Cú Pháp Thực Thi Xuyên ID

#### A. Phía UI (`@mention` Picker — `chat-tag-references.ts`)
- Khi gõ **`@`** trong khung soạn thảo (1-1 hoặc Group Chat), trình chọn mở ra danh sách `Agent` / `Skill` / `MCP` / `Quote` / `Thread` (*ảnh `g05_at_mention_picker.png`*, *`g07_group_at_mention_picker.png`*).
- Chọn Agent sẽ chèn marker chuẩn theo `CHAT_TAG_REFERENCE_PATTERN`:
  `@[Tên Agent](agent:<agent-id>)` (ví dụ `@[Personal Organizer](agent:agent-44d77773-025e-4191-981b-8a6522fb3a95)`).

#### B. Phía Backend Khi Agent A Gọi Agent B (2 Hệ Tool Tách Biệt)
1. **Ngoài Nhóm (Agent-to-Agent qua Mailbox — `OpenBotToolRouter.#sendMessage @7649262`):**
   - `openbot.list_agents`: Trả về `id, name, title, description, status ('working'|'queued'|'ready'), queuedMessages, turnStartedAt, waitingFor, openWaits`.
   - `openbot.send_message`:
     - Schema: `{ recipientAgentIds: string[1..32], text: string, paths?: string[0..10], replyToMessageId?: string|null, expectsReply?: boolean }`.
     - **Chặn tự gửi cho mình:** `if (recipientValues.includes(senderAgentId)) throw Error("An agent cannot message itself.")`.
     - Khi **`expectsReply: true`** (mặc định cho giao việc): Agent A **kết thúc lượt (`end turn`)**, hệ thống đẩy tin vào `projection_mailbox_messages` + `projection_deliveries` và gọi `#steerDeliveries()` -> `#drain.scheduleDrain(recipientAgentId)` để đánh thức Agent B. Khi Agent B trả lời (`replyToMessageId`, `expectsReply: false`), OpenBot tự đánh thức Agent A ở một turn mới.
     - Ngoài ra có: `openbot.interrupt_agent`, `openbot.start_task`, `openbot.message_task`, `openbot.close_task`.
2. **Trong Nhóm (`CHANNEL_TOOL_DEFINITIONS @4944131`):**
   - **Cấm dùng `openbot.send_message` để gọi đồng đội trong Nhóm** (trong Channel, `openbot.send_message` chỉ được truyền `recipientAgentIds: [senderAgentId]` để ghi chú về chat chính của mình).
   - Thay vào đó phải dùng bộ Channel Tools:
     - `channel_assign`: Giao subtask cho thành viên khác (Agent giao vẫn làm chủ task cha, kết thúc lượt để chờ).
     - `channel_transfer`: Chuyển toàn bộ quyền chủ trì task sang thành viên khác và dừng làm.
     - `channel_reply`: Trả lời ngắn trực tiếp vào `messageId` của thành viên khác để hỏi/xác nhận (giới hạn **tối đa 2 lần `channel_reply`** cho mỗi request; trong turn trả lời `isReplyTask`, các tool `channel_assign`/`channel_transfer`/`channel_reply` bị từ chối để tránh vòng lặp vô hạn!).
     - `channel_result`: Chốt kết quả cuối cùng ra phòng chat chung (chỉ cho phép gọi sau khi mọi `task.dependencies` đã `settled` hoặc `cancelled`).
     - `channel_history`, `channel_cancel`, `channel_remember`, `channel_forget_memory`, `channel_add_member`.

### 2.2. Vòng Đời Ngủ 0-Token & Đánh Thức (`agent_waits` -> `wake_delivery_id`)
1. **Ghi sổ sự kiện CQRS:** Mọi lệnh giao việc/tạo delivery đi qua `orchestration_command_receipts` (chống trùng `command_id`) -> ghi tuần tự vào `orchestration_events` (`sequence AUTOINCREMENT`, `aggregate_type`, `aggregate_id`, `event_type`, `payload_json`) -> cập nhật đồng bộ sang bảng chiếu `projection_mailbox_messages`, `projection_deliveries`, `projection_queue_state`, `projection_mailbox_idempotency`.
2. **Mở phiếu chờ 0-Token (`AgentWaits.#awaitEvent` — `src/backend/agent-waits/agent-waits.ts`):**
   - Khi Agent A cần chờ sự kiện bất đồng bộ (routine / webhook / tác vụ dài), Agent A gọi `openbot.await_event({ note, routineId? })` -> ghi vào bảng **`agent_waits`**:
     `wait_id, agent_id, request_delivery_id, request_text, note, routine_id, created_at, woken_at=NULL, wake_delivery_id=NULL`.
   - Sau đó **Agent A kết thúc turn ngay (`0` CPU, `0` Token polling)** — luật hệ thống nghiêm cấm dùng `wait_agent` của provider để poll chờ.
   - Các tool kiểm soát chờ đi kèm: `openbot.list_waits` và `openbot.close_wait`.
3. **Đánh thức chính xác (`RoutineScheduler.#wakeInRequestChat` & `AgentWaits.wakeForRun`):**
   - Khi điều kiện/routine kích hoạt và tạo `deliveryId` mới:
     1. `AgentWaits.wakeForRun(run, deliveryId, waitId, runTaskId)` tìm các `agent_waits` khớp `routineId` hoặc `waitId` mà chưa bị pending (`!isPending(wait.wakeDeliveryId)`).
     2. `AgentWaits.markWoken(agentId, waitIds, deliveryId)` cập nhật SQLite:
        `UPDATE agent_waits SET woken_at = ?, wake_delivery_id = ? WHERE agent_id = ? AND wait_id IN (...)`.
     3. Nếu lời chờ phát sinh từ một chat/task khác, `#wakeInRequestChat()` đánh thức đúng `requestChat` đó và gọi `this.#hooks.scheduleDrain(agent.id)` để đưa Agent A vào hàng đợi chạy tiếp đúng ngữ cảnh cũ.

### 2.3. Quy Tắc Cưỡng Chế Trao Đổi Tệp Qua `Shared/Transfers/`
Mã nguồn `out/main/index.js` (`@330526` & `@6735957`) cưỡng chế trao đổi tệp liên Bot bằng 3 lớp khóa cứng:
1. **Đường dẫn gốc trên đĩa:**
   - `AgentStore.#agentsRoot = C:\Users\phatt\OpenBot\Agents` (riêng từng Bot: `Agents\<agent-id>\`)
   - `AgentStore.#sharedRoot = C:\Users\phatt\OpenBot\Shared`
   - `AttachmentFiles.#transfersRoot = join(sharedRoot, "Transfers")` = **`C:\Users\phatt\OpenBot\Shared\Transfers\`**
2. **Tách vùng ghi (`workspaceWritableRoots` & `confinedWritesAllowed`):**
   - Tập thư mục được phép ghi của một Bot chỉ gồm: `[agent.workspacePath, sharedRoot, ...existingAgentFolders(agent)]` trừ `excludedFolders`.
   - `excludedFolders` luôn thắng mọi quyền cho phép (`!excluded.some(folder => isPathInside(folder, path))`) và đi qua `fixedRealPath` (chặn symlink vượt sandbox với giới hạn `MAX_LINKS = 40`).
   - Thư mục `Agents\<bot-B>\` bị chặn cứng ở mức chọn thư mục (`agentSettings.folders.protected`: không cho gắn thư mục chứa dữ liệu OpenBot hoặc file của Agent khác).
3. **Giao dịch chuyển tệp nguyên tử (`AttachmentFiles.commitMessageTransfer`):**
   - Khi Agent A gửi `paths[]` trong `openbot.send_message`, OpenBot tạo thư mục tạm `Shared/Transfers/.tmp-<transferId>/`, copy từng tệp bằng cờ **`COPYFILE_EXCL`** (chống ghi đè), kiểm tra `size > 0`, `<= MAX_FILE_BYTES`, tổng `<= MAX_TOTAL_BYTES`, rồi đổi tên nguyên tử sang **`Shared/Transfers/<transferId>/`** để Agent B đọc an toàn mà không chạm vào `workspacePath` của Agent A.

---

## PHẦN 3 — BẢN ĐỒ 6 SHEET FRONTEND (`RONSHO-AIOS-Workspace`) & KỊCH BẢN VẬN HÀNH E2E

### 3.1. Bản Đồ 6 Sheet Frontend (`SidebarNav.tsx -> Workspace AI`) Ánh Xạ Chuẩn OpenBot

| # | Sheet ID & Tên Trên `:3001` | Component Frontend (`RONSHO-AIOS-Workspace`) | Tương Ứng Trên OpenBot v0.92.0 & Bảng Dữ Liệu Gốc |
| :---: | :--- | :--- | :--- |
| **1** | **`M17_AI_STEWARD`** · Trợ lý AI & Hội thoại | `M17AiSteward.tsx` + `src/modules/workspace/App.tsx` (`Sidebar`, `MessageList`, `CommandComposer`, `RightInspector`, `RonAgentEdgeDock`) | Cửa sổ Chat 1-1 (`projection_threads`), Chat Nhóm (`projection_channels`), Side Question (`askSideQuestion`), `@mention` (`chat-tag-references`), `agent_waits`. |
| **2** | **`WS_ROUTING_43`** · Điều phối Mô hình AI (43) | `WorkspaceDocsShell` / Router Pool 43 model & 6-Slot Auto-Router | Model Picker & `backupModels[]` trên `projection_agents` + `providerRuntimes` (`providers.log`). |
| **3** | **`WS_BLOCKNOTE`** · Trình soạn thảo Tài liệu | `WsBlockNotePage.tsx` | Workspace files & Agent Instructions (`readAgentInstructions` / `saveAgentInstructions`) + `Shared/` notes. |
| **4** | **`M21_SYSTEM_ARSENAL`** · Kho Công cụ & Kỹ năng AI | `M21SystemArsenal.tsx` | `Library -> Skills` + `Marketplace` (`ManagedSkillService`, `agent_usage_skill_loads`, MCP `openbot-mcp.mjs`). |
| **5** | **`M22_WORKFLOWS`** · Quy trình trực quan (Workflows) | `M22WorkflowsStudio.tsx` | `Workflows` (`workflows`, `workflow_nodes`, `workflow_edges`, `workflow_runs`, `workflow_steps`, `workflow_versions`). |
| **6** | **`M23_LIBRARY`** · Thư viện hệ thống | `M23LibraryStudio.tsx` | `Library` (`projection_attachments`, `openbot-library-folders-v1.json`, `Shared/Transfers/<transferId>/`). |

### 3.2. 5 Kịch Bản Vận Hành E2E Liên Hoàn (Playbook)

1. **Kịch bản 1 — Khởi Tạo Bot Chuẩn (`NEW_AGENT`):**
   - Mở `+` -> `New agent` -> đặt tên, mô tả vai trò, chọn Model chính khả dụng + `backupModels[]` (bật Auto-Fallback), quyền `workspace` (tắt `Computer Use` mặc định). Hệ thống tạo `Agents/<agent-id>/`, ghi `projection_agents` với `avatarSeed` tách rời.
2. **Kịch bản 2 — Chat 1-1 & Chat Con / Side Question (`/btw`):**
   - Chat 1-1 ở thread gốc (`projection_threads`). Khi cần hỏi nhánh phụ không làm loãng ngữ cảnh chính, dùng **`New thread`** (Chat Con: `projection_agent_threads` chung `Agents/<id>/`) hoặc **Side Question** (`askSideQuestion` — đọc ngữ cảnh chat để trả lời nhưng **không ghi vào lịch sử chat** và không gọi tool).
3. **Kịch bản 3 — Tạo Nhóm 2–4 Bot & Phân Thư Mục Sidebar:**
   - Mở `+` -> `New channel` (*`g01` -> `g02` -> `g02b`*), đặt tên Nhóm, tick chọn 2–4 Bot (ví dụ `Architect`, `Builder`, `Reviewer`). Kéo/gắn Nhóm vào thư mục Sidebar (`openbot-sidebar-layout-v1.json`). Mở `Channel settings` (*`g09`*) xác nhận `leadAgentId` và bật `Keep memories in this channel`.
4. **Kịch bản 4 — Gọi Agent Trả Lời Xuyên ID (`@mention` / `send_message`) & Chuyển Tệp `Shared/Transfers/`:**
   - Trong Nhóm, người dùng gõ `@` (*`g07`*) chọn `@[Builder](agent:<id_B>)` kèm yêu cầu -> `#recipients` tạo task cho Builder trong `projection_channel_tasks` (các Bot khác giữ `idle`).
   - Nếu Builder cần Reviewer kiểm tra chéo ngoài Nhóm: Builder gọi `openbot.send_message({ recipientAgentIds: [id_Reviewer], text, paths: [filePath], expectsReply: true })` -> tệp được `commitMessageTransfer` copy vào `Shared/Transfers/<transferId>/` -> Builder kết thúc lượt (hoặc mở `await_event` chờ 0-token trong `agent_waits`) -> Reviewer xong trả lời với `replyToMessageId`, `expectsReply: false` -> OpenBot đánh thức Builder (`wake_delivery_id`) tổng hợp qua `channel_result`.
5. **Kịch bản 5 — Chạy Workflow 9-Node FSM & Chốt `ACCEPTED`:**
   - Trên `M22_WORKFLOWS` (hoặc `Workflows`), ghép luồng từ 9 loại Node chuẩn (`trigger -> prompt -> agent -> condition -> approval -> output`), chọn chế độ song song (`skip` | `queue` | `parallel 2..10`). Trước khi chạy, hệ thống chụp `workflow_versions` (`kind='run'`). Tới node `approval`, FSM dừng ở trạng thái `approval` chờ Thuyền trưởng Ron duyệt (`ACCEPTED`) rồi mới xuất `workflow_output_deliveries`.

### 3.3. Hai Sơ Đồ SequenceDiagram Chuẩn

#### Sơ đồ 1: Luồng Group Chat `@mention` & `channel_assign` / `channel_reply`
```mermaid
sequenceDiagram
    actor Ron as "Thuyen truong Ron"
    participant UI as "UI Channel Composer"
    participant ChSvc as "ChannelsService (main)"
    participant DB as "SQLite (projection_channel_*)"
    participant BotA as "Agent A (Lead / Mentioned)"
    participant BotB as "Agent B (Teammate)"

    Ron->>UI: "Go @AgentA giao viec trong Nhom"
    UI->>ChSvc: "IPC agent:channels:command (type: send)"
    ChSvc->>ChSvc: "#recipients(eligible, text, recipientAgentId)"
    ChSvc->>DB: "Ghi message + task + assignment (BotB van idle)"
    ChSvc->>BotA: "Khoi chay turn voi CHANNEL_ASSIGNMENT_LEAD"
    BotA->>ChSvc: "channel_assign / channel_reply -> BotB"
    ChSvc->>DB: "Tao subtask cho BotB (BotA end turn cho)"
    ChSvc->>BotB: "Cap 1 turn qua projection_channel_contexts"
    BotB->>ChSvc: "channel_result (hoac tra loi channel_reply)"
    ChSvc->>DB: "Cap nhat settled task & wake BotA"
    BotA->>ChSvc: "channel_result (tong hop cuoi)"
    ChSvc-->>UI: "Hien thi ket qua & cap nhat projection_channel_reads"
```

#### Sơ đồ 2: Luồng Cross-Agent `send_message` + `Shared/Transfers` + `agent_waits -> wake_delivery_id`
```mermaid
sequenceDiagram
    participant BotA as "Agent A"
    participant Router as "OpenBotToolRouter & Mailbox"
    participant FS as "Shared/Transfers/"
    participant DB as "SQLite (orchestration & agent_waits)"
    participant BotB as "Agent B"

    BotA->>Router: "openbot.send_message(recipient=[BotB], paths, expectsReply=true)"
    Router->>FS: "commitMessageTransfer(): copy .tmp -> Shared/Transfers/<id>/"
    Router->>DB: "Ghi orchestration_events + projection_deliveries"
    BotA->>Router: "openbot.await_event(note, routineId) (neu cho su kien dai)"
    Router->>DB: "INSERT agent_waits (woken_at=NULL, wake_delivery_id=NULL)"
    Note over BotA: "BotA ket thuc turn (Ngu 0-Token, 0-CPU)"
    Router->>BotB: "#steerDeliveries() -> scheduleDrain(BotB)"
    BotB->>FS: "Doc file an toan tu Shared/Transfers/<id>/"
    BotB->>Router: "send_message(replyToMessageId, expectsReply=false)"
    Router->>DB: "wakeForRun(): UPDATE agent_waits SET woken_at, wake_delivery_id"
    Router->>BotA: "#wakeInRequestChat() -> scheduleDrain(BotA) tinh day chay tiep"
```

---

## PHẦN 4 — BỘ 11 ẢNH CHỤP THỰC CHIẾN MỚI (`./assets/openbot_group_shots/`) & XÁC NHẬN VỆ SINH

Toàn bộ ảnh chụp thật từ OpenBot v0.92.0 (CDP `:9229`) đã lưu tại:
`./assets/openbot_group_shots/`

| Tệp ảnh PNG | Kích thước | SHA-256 (12 hex) | Nội dung minh họa thực tế |
| :--- | ---: | :--- | :--- |
| `g01_sidebar_plus_menu.png` | 169,304 B | `C7B9D2460BB4` | Menu nút `+`: `New agent`, `New channel`, `New folder` |
| `g02_new_channel_modal.png` | 190,765 B | `2CE305EB67D7` | Modal tạo Nhóm `New channel`, ô tìm kiếm & chọn Agent thành viên |
| `g02b_new_channel_filled.png` | 194,042 B | `8207A76D7C3A` | Điền tên `Team Room Demo` & tick chọn thành viên trước khi `Create` |
| `g03_new_folder_dialog.png` | 165,054 B | `77EAC2BD28DD` | Thao tác `New folder` tạo thư mục phân nhóm trên Sidebar |
| `g04_edit_tabs.png` | 164,481 B | `4285A691387E` | Giao diện `Edit tabs` quản lý tab `All` / `Unread` / thư mục |
| `g04b_filter_chats.png` | 177,890 B | `6EB128363684` | Bộ lọc `Filter chats` theo trạng thái chưa đọc / loại hội thoại |
| `g05_at_mention_picker.png` | 160,570 B | `AD7AA4E01C73` | Gõ `@` trong khung chat 1-1 kích hoạt menu chọn Agent/Skill/Tag |
| `g06_group_chat_room.png` | 97,963 B | `CE7001BC5166` | Phòng Nhóm `Team Room Demo` thực tế sau khi tạo |
| `g07_group_at_mention_picker.png` | 108,993 B | `2F0DD368D54C` | Gõ `@` trong phòng Nhóm hiện danh sách thành viên để gọi xuyên ID |
| `g08_group_side_panel.png` | 106,696 B | `049EFFDA6F47` | Side panel bên phải của phòng Nhóm |
| `g09_group_settings_drawer.png` | 164,442 B | `4D1E0FC2E2EF` | Drawer `Channel settings`: Memories, Routines, Folders, Members, History |

**Xác nhận dọn dẹp & đóng sạch sau thực chiến:**
- Nhóm thử nghiệm `Team Room Demo` (`c48f4aad-ac43-45c8-abe8-8ae4505dcab8`) đã được xóa qua `window.openbot.agent.deleteChannel(...)` -> kiểm tra lại `openbot.db?mode=ro`: `SELECT channel_id FROM projection_channels` = `[]` (trống).
- Tiến trình OpenBot sau khi kết thúc: **`REMAINING_PROCS=0`**, `openbot-run-marker-v1.json`: **`"state": "clean", "quitReason": "main_window_closed"`**.