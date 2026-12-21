# SỔ TAY VẬN HÀNH RON-SHO OS (OPERATIONS HANDBOOK v1.0)

> **Dành cho Thuyền trưởng Ron & Toàn thể 8 Nhà AI:** Đọc đúng tài liệu này để nắm trọn cách **Tạo Bot Mới**, **Tạo/Nhân bản Agent**, **Thêm Tài Nguyên OpenBot**, **Thay Áo trong Giỏ Áo Mới** và **Vận hành Hằng ngày 3–5 Phút**.
> **Hợp đồng gốc:** [`OPERATION_CONTRACT.md`](../OPERATION_CONTRACT.md) · [`OPERATION_CONTRACT_V1.json`](./contracts/OPERATION_CONTRACT_V1.json) · [`DESIGN_CONTRACT.md`](../DESIGN_CONTRACT.md).

---

## PHẦN 1 — NHỊP VẬN HÀNH HẰNG NGÀY (3–5 PHÚT, KHÔNG MỞ TERMINAL)

| Thời điểm | Việc anh Ron cần làm | Hệ thống tự lo phía sau |
| :--- | :--- | :--- |
| **Đầu ngày (1 phút)** | Mở [http://localhost:3001/](http://localhost:3001/). Nhìn thanh **Gen 3 Live** đầu trang `SYS-01` hoặc **Dynamic Island** góc nổi: thấy xanh `Bridge :8001`, `Cầu Dao 1-1`, `9 Điểm SYS-08` là chạy ngay. | Watchdog giữ nhịp khóa `B06`, kiểm sức khỏe `10 Core Blocks`, nạp sẵn B04 Soul Capsule. |
| **Khi giao việc trong ngày** | Dùng **`RonAgentEdgeDock`** (hoặc Space Chat `M17`) chọn đúng Bot/Agent chuyên môn, hoặc gõ tự nhiên để `6-Slot Auto-Router` chọn model tối ưu Quota. | Lỗi/hết quota tự chuyển làn `Codex -> Kilo Free -> Goose`; Agent chờ nhau qua `agent_waits` tốn `0` token. |
| **Khi nghiệm thu & Chốt** | Kiểm tra `SYS-02` (Duyệt việc) hoặc F5 phân khu tương ứng, bấm **`ACCEPTED`** (duy nhất chủ quyền của anh Ron). | AI Builder dừng ở `DONE` + SHA-256; AI khác họ ký `VERIFIED` (`GP-07`) trước khi trình anh duyệt. |
| **Cuối ngày (10 giây)** | Kiểm tra `SYS-08` (Automation 23 luồng), đẩy Git nếu có bản mới đã `ACCEPTED`. | Cron `23:00` tự nén backup `AIOS.db` (giữ 7 bản) & cô lập tệp rác 7 ngày (`B09`). |

---

## PHẦN 2 — QUY TRÌNH TẠO BOT MỚI & TẠO / NHÂN BẢN AGENT CHUẨN OPENBOT

### 1. Khi nào dùng **Mở Chat Con** vs **Tạo Bot / Agent Mới** vs **Nhân Bản**?
- **Dùng `Mở Chat Con` (`CHILD_CHAT`):** Khi cùng một lĩnh vực/nhân vật đó (ví dụ Thủ vệ Bin hoặc Dev Frontend), anh muốn hỏi một đầu việc mới tách lịch sử chat cho gọn mà **vẫn giữ nguyên bộ nhớ, kỹ năng và thư mục** -> `0` tạo thư mục mới, kế thừa sẵn `9 Điểm SYS-08`.
- **Dùng `Tạo Bot / Agent Mới` (`NEW_AGENT`):** Khi muốn đẻ một chuyên gia có **tính cách, tên gọi, thư mục riêng (`Agents/<id>/`), ký ức riêng và giới hạn quyền riêng** (ví dụ: `Kế toán Thuế`, `Reviewer Bảo Mật`, `Trợ lý Nội dung`).
- **Dùng `Nhân Bản Agent` (`DUPLICATE_AGENT`):** Khi đã nuôi một Bot thật khôn (đủ Skill, Memory, Backup Models, Giọng nói, Quyền thư mục) và muốn tách thành một "bản sao" làm nhánh việc khác mà không làm rối bản gốc.

### 2. Checklist Bắt Buộc Khi Tạo Bot / Agent Mới (`OPS-BOT-01` & `OPS-AGT-02`)
1. **Tên & Mô tả rõ vai trò:** Tên ngắn gọn (`<= 100` ký tự), mô tả nói rõ "nó sở hữu gì và không được chạm gì".
2. **Chọn Mức Quyền (`access`) ngay từ đầu:**
   - **An toàn (`workspace` — Khuyên dùng mặc định):** Chỉ ghi trong thư mục riêng của Bot + `Shared/Transfers`; tự động tắt quyền điều khiển chuột/màn hình (`computerUse = false`).
   - **Toàn quyền (`full`):** Chỉ bật cho Agent hệ thống tin cậy; vẫn bị chặn bởi `excludedFolders` và tường lửa `B03`.
3. **Cấu hình Model chính + Model dự phòng (`backupModels`):** Luôn gài sẵn tối thiểu 1 model dự phòng để tự chuyển làn khi hết hạn mức.
4. **Cơ chế an toàn tự động (Chống rác):** Mọi lệnh tạo đi qua hàng đợi tuần tự kèm khóa chống bấm đúp; nếu bước lưu Sổ cái lỗi, hệ thống **xóa ngay thư mục mới tạo** để không sinh thư mục ma.

---

## PHẦN 3 — NGUYÊN TẮC THÊM TÀI NGUYÊN OPENBOT (`OPS-ADD-03`)

| Hạng mục muốn "Thêm" | Cách làm đúng chuẩn | Rào chắn bảo vệ tự động |
| :--- | :--- | :--- |
| **Thêm Skill mới** | Gắn vào `.agents/skills/<slug>/SKILL.md` kèm `SKILL_CARD.json`. | **Ownership Marker Check:** Nếu đã có Skill tự viết của anh không mang dấu hệ thống -> **cấm ghi đè**, báo cảnh báo giữ nguyên file gốc. |
| **Thêm Ký ức (`Memory`)** | Ghi tự động sau phiên hoặc thêm tay (`manual`), có thể gắn giới hạn theo tên miền (`site`). | Tự chuẩn hóa chữ thường/khoảng trắng để **không lưu trùng (`UNIQUE`)**; cho phép tắt từng dòng ký ức mà không cần xóa. |
| **Thêm Thư mục làm việc** | Gắn thêm `additionalFolders` vào hồ sơ Agent hoặc gắn `excludedFolders` để khóa vùng cấm. | Kiểm tra `realpath` chống symlink thoát hộp cát; **`excludedFolders` luôn thắng** quyền cho phép. |
| **Thêm Routine (Việc định kỳ)** | Khai báo lịch chạy + chọn **`limit_policy` (`wait`/`skip`)**, **`missed_policy` (`skip`/`run-once`)** và chạy ở `chat` hay `thread`. | Ngăn tình trạng cùng 1 việc bị bắn chồng 5 lần khi máy vừa ngủ dậy mất mạng. |
| **Thêm Workflow (Luồng Node)** | Lắp từ **9 loại Node chuẩn**: `Trigger`, `Prompt`, `Asset`, `LLM`, `Agent`, `Image`, `Condition (Yes/No)`, `Approval`, `Output`. | Tự chụp bản lưu (`workflow_versions`) trước mỗi lần chạy; khóa chống đè (`skip / queue / parallel 2..10`) và khử trùng lặp webhook/mail qua `dedup_key`. |
| **Trao đổi file giữa 2 Bot** | Thả file vào vùng chung **`Shared/Transfers/`**. | Cấm Bot A tự ý mở ghi trực tiếp vào thư mục riêng của Bot B. |

---

## PHẦN 4 — SỬ DỤNG "GIỎ ÁO MỚI ĐẸP" & 2 CỤC NỔI OPENBOT (`OPS-SKIN-04`)

1. **Mở Giỏ Áo (`Cài đặt -> Giao diện / Giỏ Áo Mới`):**
   - Chọn nhanh bộ áo chuẩn **OpenBot** (`OpenBot Obsidian`, `OpenBot Glass`, `OpenBot Midnight`) hoặc các bộ áo **RON-SHO** (`Obsidian Signal`, `Arctic Cobalt`, `Emerald Terminal`, `Swiss Monochrome`, `Sakura Rose`, `Royal Violet`, `Cyber Mint`, `Sunset Coral`, `Warm Editorial`), đổi **Sáng / Tối / Theo hệ thống**.
   - Bật/tắt chế độ **Kính Mờ (`Window Glass`)** và tùy chỉnh **12 khe màu ngữ nghĩa** chuẩn OpenBot (`Canvas`, `Frame`, `Sidebar`, `Surface`, `Text`, `Accent`, `Status...`) — tự lưu bền vững theo hồ sơ.
2. **Dùng 2 Cục Nổi 2 Bên:**
   - **Cục Chọn & Chat Agent (`RonAgentEdgeDock`):** Bấm avatar góc nổi để đổi Bot/Agent trong 1 giây, mở nhanh Chat Con hay Tạo Agent mới mà không mất màn hình đang xem.
   - **Đảo Trạng Thái Kính Mờ (`RonDynamicIsland`):** Xem nhịp `:8001` / `GP-07` / số Agent đang chạy trên một viên thuốc gọn nhẹ (không còn nút cam đè lên bảng số liệu).

---

## PHẦN 5 — XỬ LÝ SỰ CỐ NHANH (TROUBLESHOOTING)

| Tình huống gặp phải | Cách xử lý 1 chạm |
| :--- | :--- |
| Thấy nút/ô chuyển **ĐỎ** ở `Cầu Dao 1-1` (`SYS-05`) | Đọc ngay 3 cột **`breaking_ai · work_id · commit_sha`** trên hàng sự cố để biết chính xác AI nào và commit nào vừa làm đứt. |
| Giao diện báo lỗi **mất `:8001` hoặc `:8791`** | Không tự chế số `0`: kiểm tra khung thông báo 3 phần (Chuyện gì xảy ra · Tại sao · Nút thử lại) hoặc khởi động lại Task `RON-AIOS-Bridge-8001-User`. |
| Cần kiểm tra hợp đồng trước khi giao AI code tiếp | Chạy `npm run check:design` + `npm run check:ops` + `npm run lint` + `npm run build` trong thư mục `RONSHO-AIOS-Workspace`. |
