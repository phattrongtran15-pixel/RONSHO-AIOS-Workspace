# SỔ TAY VẬN HÀNH RON-SHO OS & OPENBOT (KÈM ẢNH THỰC CHIẾN v1.1)

> **Dành cho Thuyền trưởng Ron & Toàn thể 8 Nhà AI:** Sổ tay trực quan từng bước kèm **29 ảnh chụp màn hình thật** từ đợt trinh sát thực chiến OpenBot `v0.92.0` (`CDP :9229`, `trace.ndjson`, `resources.ndjson`), giúp nhìn đúng màn hình là làm được ngay.
> **Hợp đồng gốc:** [`OPERATION_CONTRACT.md`](../OPERATION_CONTRACT.md) · [`OPERATION_CONTRACT_V1.json`](./contracts/OPERATION_CONTRACT_V1.json) · [`DESIGN_CONTRACT.md`](../DESIGN_CONTRACT.md).

---

## PHẦN 1 — BỨC TRANH TỔNG QUAN & 2 CỤC NỔI ĐẶC SẢN

### 1.1. Màn hình chính, Chọn Model & Side Panel
Màn hình chính gồm **thanh Sidebar chọn Agent/Thread bên trái**, **vùng Chat ở giữa**, và **Side Panel bên phải** để mở song song file/tài liệu mà không rời hội thoại:

![Giao diện chính OpenBot và khung chat](./assets/openbot_handbook/01_main_window.png)

![Bảng chọn Model theo nhà cung cấp (OpenCode, Gemini, Ollama)](./assets/openbot_handbook/04_model_picker.png)

![Side Panel mở tài liệu & ngữ cảnh bên phải](./assets/openbot_handbook/07_side_panel.png)

### 1.2. Hai cục nổi 2 phía (`Agent Dock` & `Dynamic Island`) + Cách bật/tắt
- **`Agent Dock` (Cục nổi cạnh màn hình — `704×640`):** Bám mép phải có avatar Bot & nút `+`, bấm vào để chat nhanh với bất kỳ Agent nào mà không phải chuyển cửa sổ chính.
- **`Dynamic Island` (Đảo kính mờ trên cùng):** Luôn nổi gọn báo Agent nào đang suy nghĩ, chờ duyệt hay có tin mới; cấu hình bật/tắt độc lập trong **Settings -> Agent dock / Dynamic Island**.

![Cục nổi Agent Dock bám mép màn hình](./assets/openbot_handbook/02_agent_dock.png)

![Cục nổi Dynamic Island trên cùng màn hình](./assets/openbot_handbook/03_dynamic_island.png)

![Cấu hình bật/tắt và kích thước Dynamic Island](./assets/openbot_handbook/16_settings_dynamic_island.png)

![Cấu hình Agent Dock và phím tắt hỏi màn hình](./assets/openbot_handbook/17_settings_agent_dock.png)

---

## PHẦN 2 — QUY TRÌNH TẠO BOT MỚI, TẠO/NHÂN BẢN AGENT & PHÂN QUYỀN (`OPS-BOT-01` & `OPS-AGT-02`)

### 2.1. Phân biệt 3 thao tác (Cấm dùng nhầm)
1. **Mở Chat Con (`CHILD_CHAT`):** Tạo nhánh hội thoại mới trên **cùng một Bot**, kế thừa đủ 9 Điểm SYS-08, **`0` tạo thư mục mới**.
2. **Tạo Bot / Agent Mới (`NEW_AGENT`):** Đẻ thực thể độc lập có thư mục riêng `Agents/<id>/`, ký ức riêng, avatar riêng và giới hạn quyền riêng.
3. **Nhân Bản Agent (`DUPLICATE_AGENT`):** Sao chép sạch cấu hình Model, Backup Models, Thư mục, Voice vào staged workspace rồi đổi tên nguyên tử, giữ nguyên `avatarSeed`.

### 2.2. Các bước thực hiện trên màn hình
1. Bấm nút **`+` (Tạo mới)** để mở menu phân loại: `New agent` (Tạo Agent mới) · `New channel` (Tạo kênh nhóm đa Agent) · `New folder` (Gom thư mục).
2. Chọn từ mẫu có sẵn (`Personal Organizer`, `Shopping Scout`, `Writing Partner`, `Learning Coach`) hoặc tạo trống từ đầu.

![Menu tạo mới Agent, Channel và Folder](./assets/openbot_handbook/05_new_menu.png)

![Modal Tạo Agent Mới với các mẫu khởi tạo sẵn](./assets/openbot_handbook/05b_create_agent_modal.png)

3. Mở **Agent Settings** cấu hình 3 lớp cốt lõi:
   - **Cơ bản & Model:** Đặt tên (`<= 100` ký tự), mô tả vai trò, Model chính và **bắt buộc gài `backupModels[]` ở chế độ Tự động chuyển làn (Auto-Fallback)** để không bị đứng khi model chính bị chặn vùng hay hết quota.
   - **Advanced (`OPS-CLI-MCP-05`):** Bật `Local scripts` chỉ khi cần điều khiển Agent này qua CLI `openbot-cli`.
   - **Permissions (`OPS-BOT-01`):** Mặc định khóa quyền ở mức **`workspace`** (`Agents/<id>/` + `Shared/Transfers`), **tắt `defaultAutoApprove` khi có `Computer Use`**, luôn kiểm tra danh sách thư mục loại trừ (`excludedFolders`).

![Cài đặt hồ sơ và Model của từng Agent](./assets/openbot_handbook/06_agent_settings.png)

![Tab Advanced bật/tắt Local scripts và tùy chọn nâng cao](./assets/openbot_handbook/06b_agent_advanced.png)

![Tab Permissions khóa quyền ghi thư mục và Computer Use](./assets/openbot_handbook/06c_agent_permissions.png)

---

## PHẦN 3 — NGUYÊN TẮC THÊM TÀI NGUYÊN OPENBOT (`OPS-ADD-03`)

### 3.1. Thêm Workflows (9 Node FSM) & Quản lý Threads Song Song
- **Workflow (`9-Node FSM`):** Chỉ lắp từ 9 loại Node chuẩn (`Trigger`, `Prompt`, `Asset`, `LLM`, `Agent`, `Image`, `Condition`, `Approval`, `Output`). Luồng mới tạo mặc định ở trạng thái **`paused`**; chọn rõ chế độ chống đè (`skip / queue / parallel 2..10`).
- **Threads & Usage:** Theo dõi đồng thời các luồng **`Needs you`** (chờ anh Ron bấm duyệt) · **`Working`** · **`Waiting`** (ngủ chờ `0` CPU/`0` token qua `agent_waits`) và kiểm soát hạn mức dùng thật trong tab **Usage**.

![Trình dựng Workflow đa bước Trigger đến Output](./assets/openbot_handbook/08_workflows.png)

![Danh sách Threads đa tác vụ Needs you, Working, Waiting](./assets/openbot_handbook/09_threads.png)

![Bảng theo dõi hạn mức và chi phí sử dụng Usage](./assets/openbot_handbook/10_usage.png)

### 3.2. Thêm Tài Nguyên Trong Library, Marketplace & Server (Skills · Memory · Routines · MCP)
- **Thêm Skill & Channel tích hợp:** Qua `Library` và `Marketplace` (Slack, Discord, Telegram, WhatsApp, 1Password, Bitwarden); hệ thống kiểm tra **`Ownership Marker`** trước khi ghi để **không bao giờ ghi đè skill tự viết của anh**.
- **Thêm Ký ức (`Memory`):** Tự động chưng cất (mặc định mỗi 20 turns) hoặc thêm tay, khử trùng lặp `UNIQUE(agent_id, normalized_text)`, cho phép bật/tắt từng mẩu ký ức.
- **Thêm Routine & Browser Profile:** Routine bắt buộc khai báo `limit_policy (wait/skip)`, `missed_policy (skip/run-once)` và lịch chạy; Browser Profiles tách màu và Proxy riêng cho từng Bot.

![Thư viện tài nguyên Library](./assets/openbot_handbook/11_library.png)

![Chợ tích hợp Apps, Agents và Skills trên Marketplace](./assets/openbot_handbook/12_marketplace.png)

![Cài đặt chung hệ thống General Settings](./assets/openbot_handbook/14_settings_main.png)

![Trạng thái Computer Use trên Windows](./assets/openbot_handbook/18_settings_computer_use.png)

![Khu vực Local Server Settings tổng quan](./assets/openbot_handbook/19_settings_local_server.png)

![Menu quản trị Local Server](./assets/openbot_handbook/21_local_server_menu.png)

![Quản trị Providers và quét CLI cục bộ](./assets/openbot_handbook/22_server_providers.png)

![Cổng cấp quyền MCP Access theo SHA-256 Grant](./assets/openbot_handbook/23_server_mcp.png)

![Quản trị Memory tự động và Skill Learning](./assets/openbot_handbook/24_server_memory.png)

![Quản trị Browser Profiles & Proxies độc lập theo Bot](./assets/openbot_handbook/25_server_browser_profiles.png)

![Lịch chạy Routines Calendar tổng hợp](./assets/openbot_handbook/26_server_routines.png)

![Quản trị Remote Desktop và giới hạn phiên](./assets/openbot_handbook/27_server_remote_desktop.png)

![Khu vực Experimental: CRM và Background Compaction](./assets/openbot_handbook/28_server_experimental.png)

---

## PHẦN 4 — SỬ DỤNG "GIỎ ÁO MỚI ĐẸP" & ĐỔI GIAO DIỆN (`OPS-SKIN-04`)

1. Vào **`Settings -> Appearance`**:
   - Chọn chế độ **Light / Dark / System**.
   - Chọn màu **Logo**, **Chat background / Bubble color**, và bộ font **Interface / Code**.
   - Tại **`RON-SHO OS (:3001)` (Đợt 2)**, Giỏ Áo hỗ trợ đủ **12 khe màu ngữ nghĩa chuẩn OpenBot** (`canvas`, `frame`, `sidebar`, `surface`, `text`, `textMuted`, `border`, `accent`, `accentForeground`, `success`, `warning`, `danger`), thang Obsidian 6 bậc và chế độ **Kính Mờ (`Window Glass`)**.

![Cài đặt Appearance và Giỏ Áo giao diện OpenBot](./assets/openbot_handbook/15_settings_appearance.png)

---

## PHẦN 5 — ĐIỀU KIỆN TIÊN QUYẾT CLI/MCP & XỬ LÝ 7 LỖI THỰC ĐỊA TRÊN MÁY ANH RON

### 5.1. Điều kiện tiên quyết để gọi CLI & MCP từ ngoài (`OPS-CLI-MCP-05`)
- **Dùng `openbot-cli.mjs`:** Phải bật **`Local scripts` = ON** trong tab `Advanced` của ít nhất 1 Agent thì thư mục `%APPDATA%\OpenBot\automation\{url, token}` mới được sinh ra (nếu chưa bật, CLI sẽ thoát với mã `exitCode = 5`).
- **Dùng `openbot-mcp.mjs` (`http://127.0.0.1:28418/mcp`):** Chạy `openbot-mcp grant <tên_app> <agent-id>...` để sinh token `0o600` + tệp policy hash **SHA-256**, sau đó **khởi động lại OpenBot** để nạp quyền.

### 5.2. Bảng xử lý 7 sự cố thật đã bắt được trên máy anh Ron
| # | Triệu chứng thực tế | Nguyên nhân gốc | Cách khắc phục dứt điểm |
| :---: | :--- | :--- | :--- |
| **1** | Chat `"Hi"` báo `OpenCode refused this free model. Some free models are not available in every country.` (`3` turns lỗi) | Model `OpenCode / Nemotron 3.5 Super VL Free` bị chặn vùng VN, còn `Backup models` đang để `Ask first`. | Đổi model sang **Gemini / Ollama / Kilo Free** khả dụng và chuyển `Backup models` sang **Auto-Fallback** (`OPS-BOT-01`). |
| **2** | Khởi động chậm, `hermes.exe` timeout `30s` rồi lần 2 mới lên ở `48s`; `codex 0.146.0` bị chặn (`<0.156.0`) | OpenBot quét 18+ provider CLI cùng lúc khi mở app; Codex trên máy cũ hơn bản tối thiểu `0.156.0`. | Nâng cấp `codex >= 0.156.0`, đăng nhập hoặc tắt các provider không dùng để bỏ quét thừa (`OPS-RUNTIME-06`). |
| **3** | Ngốn RAM tới `1,982 MB`, CPU `145%`, DOM `7,835 nodes`, giật `mainLoopMs = 652ms` | Bật đồng thời 3 cửa sổ Electron + quét CLI + chưa thu gọn DOM dài. | Tắt bớt helper khi không cần, dùng danh sách ảo hóa & cảnh báo khi `DOM > 5,000` hoặc `RSS > 1.5 GB`. |
| **4** | `defaultAutoApprove = true` + `Computer Use: ready` mặc định trên Windows | Windows không hỏi lại quyền màn hình; cấu hình mặc định thiên về tiện lợi. | Khóa `access = "workspace"` và tắt auto-approve cho mọi tác vụ ghi/chạy lệnh ngoài (`GP-07` fail-closed). |
| **5** | Lần mở sau cảnh báo `The previous run did not quit cleanly` | Tắt bằng `Kill Process` hoặc đóng sai cách làm `openbot-run-marker-v1.json` kẹt ở `state: "running"`. | Luôn đóng bằng **Menu Quit** hoặc đóng **Main Window** chính để chốt `state: "clean"` (`OPS-RUNTIME-06`). |
| **6** | `openbot-cli list` báo `exitCode = 5` hoặc MCP từ chối | Cơ chế opt-in mặc định tắt khi chưa bật `Local scripts` / chưa cấp `grant`. | Bật `Local scripts` hoặc chạy `openbot-mcp grant` rồi restart OpenBot (`OPS-CLI-MCP-05`). |
| **7** | Bản `0.93.0` đã tải sẵn (`stagedVersion`) nhưng chưa lên; `Host API` tắt | Updater chờ khởi động lại sạch; `Local server -> Host API` chưa cấu hình. | Chủ động thoát sạch mở lại lúc rảnh để lên bản mới, không cập nhật ngang giữa tác vụ. |

---

## PHẦN 6 — NHỊP VẬN HÀNH HẰNG NGÀY (3–5 PHÚT) & CHỐT QUYỀN `ACCEPTED`

- **Đầu ngày (1 phút):** Mở `:3001`, kiểm tra thanh **Gen 3 Live** (`Bridge :8001`, `Cầu Dao 1-1`, `9 Điểm SYS-08`) xanh toàn bộ.
- **Giao việc & Kiểm định (`GP-07`):** AI thi công chỉ được dừng ở **`DONE`** + mã băm SHA-256; AI khác họ ký **`VERIFIED`**; anh Ron xem trên `SYS-02` và bấm **`ACCEPTED`** (duy nhất chủ quyền `RON_HUMAN_SOVEREIGN`).
- **Kiểm hợp đồng trước khi sửa code:** Chạy `npm run check:design && npm run check:ops && npm run lint && npm run build`.

---

## CHƯƠNG 8 — ẢNH CHỤP THỰC CHIẾN TRÊN RON-SHO CONTROL CENTER (`:3001`)

Toàn bộ cơ chế OpenBot từ **Đợt 2** (Giỏ Áo 12 Mẫu, Kính Mờ, Tùy biến 12 Khe Màu, `RonDynamicIsland`, `RonAgentEdgeDock`), **Đợt 3** (Tạo/Nhân bản Bot chuẩn `OPS-BOT-01..03`) và **Đợt 5** (Tạo Nhóm `Channels`, `@mention` xuyên ID, `agent_waits`, `Sidebar Folders`, `Shared/Transfers/` — xem chi tiết tại [`PLAYBOOK_E2E_6_SHEET.md`](./PLAYBOOK_E2E_6_SHEET.md)) đã chạy sống trên cổng `http://127.0.0.1:3001/`:

### 8.1. Màn hình chính với đủ 2 Cục Nổi OpenBot (không che khuất nội dung)
- **Đảo Động (`RonDynamicIsland`)** nằm gọn trên khe giữa thanh đỉnh; **`Ctrl+K` Command Palette** dời gọn sang cụm phải nên không xung đột chữ.
- **Cục Agent Cạnh Phải (`RonAgentEdgeDock`)** bám mép phải màn hình với nút Avatar Agent + nút `+`.

![Giao diện RON-SHO Control Center 3001 với 2 cục nổi OpenBot](./assets/ronsho_3001/01_shell_with_2_widgets.png)

### 8.2. Đảo Động Trạng Thái (`RonDynamicIsland` mở rộng)
- Hiển thị ngay trạng thái cầu `:8001` (`LIVE_AIOS_DB` / `LOCAL`), số việc chờ anh Ron, số phiên AI đang mở, Agent đang ghim và nút nhảy 1 chạm sang `SYS-05`, `SYS-06`, `M17`, `SYS-07`, `Giỏ Áo`.

![Đảo Động RonDynamicIsland mở rộng trên 3001](./assets/ronsho_3001/02_dynamic_island_open.png)

### 8.3. Cục Agent Cạnh Phải (`RonAgentEdgeDock` — Tách 3 chế độ `OPS-AGT-02`)
- Phân tách rạch ròi **`Chat Con` (`CHILD_CHAT`)**, **`Tạo Bot` (`NEW_AGENT`)** và **`Nhân bản` (`DUPLICATE_AGENT`)**, kèm danh sách chuyển nhanh Agent sống và ô giao việc tức thì vào `M17`.

![Cục Agent Edge Dock mở rộng với Chat Con, Tạo Bot và Nhân bản](./assets/ronsho_3001/03_agent_edge_dock_open.png)

### 8.4. Giỏ Áo 12 Mẫu, Kính Mờ 22px & Bộ Chỉnh 12 Khe Màu Ngữ Nghĩa (`OPS-SKIN-04`)
- Bao gồm 3 bộ áo chuẩn OpenBot (`OpenBot Obsidian`, `OpenBot Glass`, `OpenBot Midnight`) + 9 bộ áo Studio (`12` mẫu), công tắc **Kính mờ OpenBot (`Window Glass`)** và bảng tùy biến **12 khe màu CSS** trực tiếp theo thời gian thực.

![Cài đặt Giỏ Áo 12 Mẫu và Bảng Chỉnh 12 Khe Màu trên 3001](./assets/ronsho_3001/04_wardrobe_12_skins_palette.png)

### 8.5. Bộ Máy Tạo & Nhân Bản Bot Chuẩn OpenBot (`OPS-BOT-01..03`)
- Trang `05. Assistant & Agents` hiển thị đủ `avatarSeed`, `rootThreadId`, `workspacePath` tách biệt, phạm vi `Workspace Access`, `Reasoning Effort`, `Backup Models`, `Excluded Folders`, công tắc `Computer Use` (khóa `defaultAutoApprove = false`), `MCP / CLI Opt-In` (tắt mặc định) và nút **`Nhân bản Agent`**.

![Cấu hình Tạo và Nhân bản Agent chuẩn OpenBot trên 3001](./assets/ronsho_3001/05_agent_provisioning_ops.png)
