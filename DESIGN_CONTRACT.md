# RON-SHO CONTROL CENTER & AI CHAT SPACE — DESIGN CONTRACT (SSOT v1.0)

> Phạm vi: Toàn bộ giao diện trong `products/ronsho-control-center/src/**` trên cả 8 AI Homes.
> 4 Luật Bất Biến: `Reuse Before Build` · `Zero Hardcoded Hex` · `Progressive Disclosure` · `Operational Preservation (:8791 & :8001)`.

## 1. Hệ Token Ngữ Nghĩa & 4 Bộ Áo (`src/index.css`)
- **4 Skin chuẩn (`data-skin`):** `studio-soft-dark` (mặc định Obsidian), `paper-daylight`, `swiss-editorial`, `obsidian-high-contrast`.
- **Phân tầng bề mặt:** Dùng độ sáng bề mặt thay vì đóng nhiều khung viền: `--bg-canvas` → `--bg-surface` → `--bg-elevated` → `--bg-hover`; viền mảnh 1px dùng `--border-hairline` (nhấn mạnh dùng `--border-strong`).
- **Bộ biến ngữ nghĩa bắt buộc:** `--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--bg-hover`, `--border-hairline`, `--border-strong`, `--text-primary`, `--text-secondary`, `--text-muted`, `--accent-primary`, `--status-ok`, `--status-warn`, `--status-danger`, `--status-unknown`.
- **Cấm mã màu cứng:** Tuyệt đối cấm gõ Hex (`#...`) hoặc lớp Tailwind thô (`bg-red-500/...`, `border-red-500/...`, `border-amber-500/...`, `border-orange-500/...`, `bg-[#...]`, `text-[#...]`, `border-[#...]`) trong tệp `.tsx`.
- **Kỷ luật màu nhấn:** `--accent-primary` chỉ dùng tối đa `1–2` điểm neo thị giác mỗi màn hình (CTA chính hoặc chấm trạng thái).
- **Typography:** `Plus Jakarta Sans` cho văn bản điều hành; `JetBrains Mono` kèm `tabular-nums` cho số liệu KPI, mã ID, port và SHA-256 (`min >= 11px`).

## 2. Danh Mục Linh Kiện & Icon Bắt Buộc Tái Sử Dụng
- **10 Primitives bắt buộc (`src/components/ui/studioPrimitives.tsx`):** `StatusPill`, `PageHeader`, `MetricCard`, `MetricStrip`, `UnderlineTabs`, `SectionPanel`, `AlertBanner`, `SignalBarChart`, `CleanListRow`, `TopologyLayout`. Cấm tự vẽ thẻ KPI, thanh Tab, hay biểu đồ mới bên ngoài khi linh kiện chung đã đáp ứng.
- **Hệ Icon chuẩn (`src/components/icons/RSIcon.tsx`):** Dùng `<RSIcon name="<namespace>/<glyph>" />` với 50 biểu tượng chuyên biệt thuộc 5 nhóm (`agent`, `orchestration`, `governance`, `knowledge`, `system`), `12` alias đặc trưng và fallback sang `@phosphor-icons/react`. Cấm dùng icon `Sparkles` chung chung trên thanh Shell và khung nhập Chat.

## 3. Chuẩn Giao Diện Agentic AI & Trung Thực Dữ Liệu (`AG-UI` / `A2UI` / `DC-01`)
- **Single-Pill Composer (`PillComposer.tsx`):** Giữ đúng 1 viên thuốc gọn gàng; ẩn cài đặt định tuyến nâng cao vào `ChatRoutingDrawer`, cấm thêm thanh toolbar thứ hai nổi trên ô nhập hoặc copy hướng dẫn cú pháp `/btw` dài dòng.
- **Thinking Stream (`AiCommTab.tsx`):** Luồng suy luận mặc định thu gọn 1 dòng (`defaultOpen={false}`), bấm vào mới mở chi tiết.
- **Trung thực trạng thái (`docs/DATA_CONTRACT.json`):** Phân tách rõ `OK`, `DEGRADED`, `NO_DATA` ("Chưa có mẫu"), `QUERY_ERROR` và `UNKNOWN` ("—"). Cấm ép dữ liệu rỗng/lỗi về `0`; cấm lộ chuỗi kỹ thuật thô (`NO_DATA · —`, `⚠ INCIDENT ·`) ra mặt tiền; thông báo lỗi phải nêu đủ 3 phần: chuyện gì xảy ra, nguyên nhân, bước khôi phục tiếp theo.
- **Bảo toàn vận hành:** Không làm đứt các đầu cuối sống `:8791` (Workspace SSE), `:8001` (MCP Bridge), `:3002` (Control Center), và bảo toàn nguyên vẹn `firebase-applet-config.json`.

## 4. Bố Cục Đáp Ứng 4 Dải Màn Hình & Khả Năng Truy Cập (`docs/RESPONSIVE_SPEC.json`)
- **Shell thống nhất:** Duy nhất 1 khung điều hướng trái (3 miền `SYS` / `AI` / `PRJ`, không spam badge, không `iframe`), TopBar 1 dòng `<= 48px`; FAB nổi trên desktop nhường chỗ bằng `md:hidden` và trang hệ thống chừa đệm đáy `pb-24`/`pb-28`.
- **Tab & Bảng rộng:** Thanh Tab (`role="tablist"`) cuộn ngang 1 dòng (`whitespace-nowrap`), cấm `flex-wrap` rớt dòng; bảng rộng bọc trong khung `overflow-x-auto` độc lập để giữ mượt từ Mobile `390×844`, Tablet `768×1024`, đến Desktop `1440×900`.
- **Truy cập:** Chiều cao vùng chạm tối thiểu `44px`; hỗ trợ đầy đủ điều hướng bàn phím và vòng nét focus trung tính rõ ràng.

## 5. Cổng Chặn Tự Động Trước Khi Bàn Giao
- Mọi tệp `.tsx` tạo mới hoặc chỉnh sửa trong `src/**` bắt buộc vượt qua:
  1. `npm run check:design` (chế độ Ratchet `G00..G13` + kiểm tra khớp `docs/UI_DESIGN_CONTRACT.schema.json`).
  2. `npm run lint` (`tsc --noEmit`, 0 lỗi).
  3. `npm run build` (đã khóa cứng `npm run check:design && vite build`).
  4. `git pre-commit` hook (`check:design --staged`) và kiểm định độc lập khác họ AI (`GP-07`) trước khi trình Thuyền trưởng Ron duyệt `ACCEPTED`.

## 6. Luật Tối Giản Chữ & Khóa Ratchet (`COPY_MINIMALISM` · `G14–G16`)
- **`G14-NO-PROSE-WALL`:** Cấm khối văn xuôi giải thích `> 95` ký tự hiện mặc định trên mặt tiền của các trang đã chuẩn hóa. Phần giải thích dài chuyển vào `title` tooltip, Drawer chi tiết hoặc khối thu gọn (`Progressive Disclosure`).
- **`G15-SUBTITLE-BUDGET`:** `PageHeader` tối đa `<= 6` từ tiêu đề và `0–1` dòng phụ đề `<= 65` ký tự (`<p>` mặt tiền `<= 75` ký tự); thẻ KPI chỉ gồm đúng **3 lớp**: Nhãn (`<= 4` từ) · Số lớn · 1 dòng phụ (`<= 36` ký tự).
- **`G16-NO-HELPER-BANNER`:** Cấm câu hướng dẫn thừa đầu bảng/biểu đồ (`"Bấm vào cột..."`, `"Nhấn cột để..."`, `"Biểu đồ đa chiều..."`, `"bấm cột để hỏi AI"`, `"Điều phối luồng công việc qua..."`); nhãn nút/tab gọn `1–3` từ (`<= 22` ký tự).
- **Khóa Ratchet (`COPY_CLEAN_MODULES`):** Từng trang sau khi Thuyền trưởng Ron duyệt gọn chữ được đưa vào `COPY_CLEAN_MODULES` trong `scripts/check-design.ts` để `npm run check:design` và `npm run build` chặn phình chữ vĩnh viễn.

## 7. Luật Bảo Vệ Khung Chat, Chống Trễ Cổng Cũ & Chống Trả Lời Giả (`G17–G19`)
- **`G17-NO-PILL-MULTILINE-BUBBLE`:** Cấm dùng `rounded-[var(--radius-pill)]` hoặc `rounded-full` trên `data-testid="chat-user-bubble"` (khung tin nhắn nhiều dòng bắt buộc dùng bo góc hộp `rounded-2xl rounded-tr-sm` để không biến thành hình tròn khổng lồ).
- **`G18-NO-STALE-8791-LABEL`:** Cấm hiển thị nhãn trạng thái cổng đã nghỉ hưu (`Phiên :8791`, `Local :8791`, `Offline :8791`, `OFFLINE :8791`, `LIVE :8791`, `Workspace :8791`) trên các thành phần giao diện đã chuẩn hóa sang `:8001`.
- **`G19-NO-SYNTHETIC-CHAT-ECHO`:** Cấm giữ chuỗi trả lời giả cục bộ (`"Đã tiếp nhận lượt trao đổi"`, `"Hoàn tất lượt #"`) trong các mô-đun Gen-3 Chat 1-1 và Phòng họp Đa AI.
- **Khóa Kiến trúc Liên kho (`tests/architecture_protection_gate.py`):** Bảo vệ cấu trúc `7+1`, đủ `10` Core Blocks (`B01..B10`), `0` import ngược từ `sandbox/`, khớp `1:1` giữa `PRODUCT_MANIFEST.json` và `6` Dự án × `20` Trang trong `gen3SixProjectRegistry.ts`.
