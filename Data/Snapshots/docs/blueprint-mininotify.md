# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN — MiniNotify (Omnichannel Notification Hub Enterprise)

> **Phạm vi phân tích:** Kiểm toán toàn bộ mã nguồn thực tế tại `MiniNotify` (đọc trực tiếp 100% file trong `Models/`, `Data/`, `Controllers/`, `Services/`, `Views/`, `clientapp/src/`, `MiniNotify.Tests/`, `Program.cs`, `MiniNotify.csproj`, `Dockerfile`) và đối chiếu chuẩn SaaS Omnichannel Notification Enterprise tại Việt Nam năm 2026 (chuẩn công nghiệp **SAP Event/Notification Hub, Zalo OA/ZNS Gateway, Viettel/VNPT Brandname Hub, AWS Pinpoint/SES, SendGrid, Novu Enterprise**).
> **Hành lang pháp lý tham chiếu:** **Nghị định 91/2020/NĐ-CP** (Chống tin nhắn rác, thư điện tử rác), **Nghị định 13/2023/NĐ-CP** & **Luật Bảo vệ Dữ liệu Cá nhân 2025/2026**, **Luật Giao dịch Điện tử 2023**, quy chuẩn **Zalo ZNS API v2**, **Brandname SMS Nhà mạng VN**, và **Nghị định 70/2025 / Thông tư 32/2025** (khi phát hành hóa đơn/chứng từ điện tử qua thông báo).
> **Kiến trúc mục tiêu:** **100% Pure React SPA (`clientapp/`) + .NET 8 Web API & Background Outbox Workers**, chạy bền vững trên **PostgreSQL / SQLite**, tối ưu bộ nhớ cho **Render Free 512MB RAM** (`PdfSharpCore` + `ClosedXML`). Tuyệt đối không tồn tại Razor View (`.cshtml`), HTML tĩnh hay `<iframe>`.

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ SÂU NGHIỆP VỤ

### 1.1 Kiểm kê chính xác tài sản mã nguồn hiện tại (`MiniNotify`)

Qua đọc và kiểm đếm trực tiếp trên toàn bộ codebase `MiniNotify`:

| Thành phần kiến trúc | Số lượng thực tế | Chi tiết kiểm kê chính xác từ mã nguồn |
|---|---:|---|
| **EF Core Entities (`DbSet<T>`)** | **3** | Khai báo trong `Data/AppDbContext.cs` và `Models/Entities.cs`: `Org` (4 trường), `Template` (9 trường), `Notification` (17 trường). Kèm 2 Enum: `Channel` (`Email=0, Sms=1, Zalo=2, Push=3, Webhook=4`) và `NotiStatus` (`Queued=0, Sent=1, Delivered=2, Failed=3`) cùng interface `IOrgOwned`. |
| **REST / JSON API Endpoints** | **21** | **7** Minimal API trong `Program.cs` (`GET /healthz`, `GET /api/summary`, `POST /api/send`, `POST /api/delivery/callback`, `POST /api/orgs/register`, `POST /api/import/templates`, `POST /api/import/notifications`) + **10** action trong `Controllers/ApiV1Controller.cs` + **4** action trong `Controllers/ExportController.cs`. |
| **Legacy MVC Controllers & Razor Views** | **5 / 8** | `Controllers/Controllers.cs` vẫn ánh xạ **5 MVC Controller** (`HomeController`, `LegacyController`, `TemplateController`, `NotificationController`, `OrgController` với 12 action route `/Legacy/Index`, `/Template/*`, `/Notification/*`, `/Org/*`) và giữ nguyên **8 file `.cshtml`** trong `Views/` (`_ViewImports`, `_ViewStart`, `Shared/_Layout`, `Home/Index`, `Notification/Index`, `Notification/Detail`, `Org/Index`, `Template/Index`) + gói `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniNotify.csproj:15`. |
| **Màn hình React SPA (`clientapp/src/App.jsx`)** | **4** | Đúng **4 route chính** trên React Router (`/` `Dashboard`, `/notifications` `Notifications`, `/templates` `Templates`, `/send` `Send`) + 2 ngăn kéo chi tiết (`NotificationDetailDrawer`, `TemplateDrawer`) + 1 hộp thoại `Ctrl+K`. **Hoàn toàn thiếu màn hình `Org` trong React SPA** (chỉ còn sót ở Razor `/Org`). |
| **Dữ liệu Seed (`Data/Seeder.cs`)** | **1 / 17 / 27** | 1 `Org` (`Demo Thông báo`, ApiKey `demo-notify`), **17** `Template` mẫu cross-app (`QinvoiceLite`, `MiniSign`, `MiniWMS`, `MiniBooking`, `MiniCare`, `MiniForm`, `MiniHR`, `MiniStamp`, `MiniHTC`) và **27** `Notification` log mẫu. |
| **Export Engine (`Services/NotifyExportService.cs`)** | **2** | **ClosedXML `0.104.2`** xuất `.xlsx` (2 sheet Nhật ký & Mẫu + Universal table) và **QuestPDF `2024.12.3`** xuất `.pdf` (font `DejaVu Sans` cài trong `Dockerfile`). Chưa chuyển sang **`PdfSharpCore`** thuần managed + cờ giới hạn GC cho Render Free 512MB. |
| **Automated Tests (`MiniNotify.Tests/`)** | **11** | 8 `[Fact]` trong `NotifyServiceTests.cs` và 3 `[Fact]` trong `ExportServiceTests.cs`. |

### 1.2 Kiểm kê chi tiết từng thực thể và màn hình hiện hữu

1. **`Org` (`Models/Entities.cs:8-14`):** Chỉ gồm `Id`, `Name`, `ApiKey`, `CreatedAt`. Thiếu toàn bộ thông tin doanh nghiệp, gói cước, số dư ví/hạn mức, cấu hình tốc độ TPS, chính sách che PII, ngày lưu trữ, danh sách IP hợp lệ và cơ chế xoay vòng khóa.
2. **`Template` (`Models/Entities.cs:17-28`):** Chỉ gồm `Id`, `OrgId`, `Code`, `Name`, `Channel`, `Subject`, `Body`, `Active`, `CreatedAt`. Không phân loại mục đích (`OTP/Transactional/Marketing`), không có `ExternalTemplateId` của Zalo ZNS hay SMS Brandname, không có quy trình phê duyệt, không có versioning, không có mẫu dự phòng (`FallbackTemplateId`), không giới hạn thời gian sống OTP (`TtlSeconds`).
3. **`Notification` (`Models/Entities.cs:31-50`):** Gồm `Id`, `OrgId`, `TemplateId`, `TemplateName`, `Channel`, `ToAddress`, `Subject`, `Body`, `Status`, `Provider`, `ResultCode`, `Error`, `RetryCount`, `RetryLogsJson`, `SentAt`, `DeliveredAt`, `CreatedAt`. Thiếu `IdempotencyKey`, `CorrelationId`, `CampaignId`, `ProviderMessageId`, `ParentNotificationId`, `PriorityLane`, `ScheduledAt`, `ExpiresAt`, `NextRetryAt`, `ReadAt`, `SegmentsCount`, `UnitCostVnd`, `UnitPriceVnd`, `SourceAppCode`.
4. **4 màn hình React SPA (`clientapp/src/App.jsx:210-669`):**
   - `Dashboard` (`/`): 4 thẻ KPI tổng hợp toàn thời gian + 2 biểu đồ SVG ngang đơn giản + 8 dòng gần nhất. Thiếu lọc khoảng ngày, thiếu xu hướng thời gian, thiếu latency P50/P95, thiếu chi phí VNĐ.
   - `Notifications` (`/notifications`): Chỉ có 2 dropdown `Kênh` và `Trạng thái`; gọi `NotificationsAsync` trả tối đa 500 bản ghi ra 1 bảng phẳng **không phân trang `15/25/50`**, **không có ô tìm kiếm SĐT/Email/Nội dung/Lỗi**, **không có lọc theo ngày/Nhà cung cấp/Mã mẫu**.
   - `Templates` (`/templates`): Hiển thị toàn bộ danh sách mẫu trên 1 bảng **không tìm kiếm, không phân trang, không có nút Xóa/Lưu trữ**, `TemplateDrawer` chỉ sửa 5 trường cơ bản mà không có xem trước giao diện ZNS/SMS/Email hay đếm phân đoạn GSM-7/UCS-2.
   - `Send` (`/send`): 3 tab (`Gửi trực tiếp`, `Gửi theo mẫu`, `Gửi hàng loạt`). Tab Batch là ô `<textarea>` thô nhận tối đa 200 địa chỉ, **chỉ truyền được 1 cục JSON `data` tĩnh dùng chung cho tất cả người nhận** (không hỗ trợ upload CSV/Excel có biến cá nhân hóa theo từng dòng).

### 1.3 Điểm Trưởng thành Nghiệp vụ (**Business Maturity Score: `2.4 / 10`**)

| Trục đánh giá | Điểm | Đánh giá thực chất từ mã nguồn |
|---|---:|---|
| 1. Động cơ gửi tin thực tế & Đa nhà cung cấp | **1.5 / 10** | `NotifyService.Dispatch` (`Services/NotifyService.cs:112-142`) hoàn toàn là mock đồng bộ: **0 lệnh gửi SMTP, 0 API Zalo ZNS, 0 Brandname SMS, 0 FCM, thậm chí 0 `HttpClient.PostAsync` cho Webhook**. Chỉ kiểm Regex rồi tự gán `Status = Sent`. |
| 2. Máy trạng thái, Hàng đợi Bất đồng bộ & Retry/Fallback | **2.0 / 10** | Chỉ có 4 trạng thái (`Queued/Sent/Delivered/Failed`), không bao giờ lưu hàng đợi `Queued` thật khi gọi API, không có Background Worker, không retry backoff tự động, không Dead-Letter Queue, không Auto-Fallback `ZNS → SMS`, không hết hạn OTP. |
| 3. Quản trị Mẫu tin & Chuẩn hóa ZNS / Brandname | **2.5 / 10** | Không có duyệt mẫu 4 mắt (`Draft → Pending → Approved`), không có `ZnsTemplateId` & lược đồ biến bắt buộc của Zalo, không đếm segment SMS tiếng Việt có dấu (70 ký tự) vs không dấu (160 ký tự), không quản lý phiên bản mẫu. |
| 4. Hệ thống Danh mục Master Data & Đa Tenant | **2.0 / 10** | Mất hoàn toàn màn hình `Org` trên React SPA; thiếu 100% các danh mục cốt lõi: `ProviderAccount`, `ChannelTariff`, `ChannelRoutingRule`, `SuppressionList`, `ConsentRecord`, `SourceApplication`, `AudienceSegment`, `Campaign`. |
| 5. Bảo mật, RBAC & Tuân thủ Pháp luật VN 2026 | **1.5 / 10** | **Lỗ hổng nghiêm trọng:** `POST /api/delivery/callback` (`Program.cs:72-76`) không xác thực (IDOR giả mạo trạng thái bằng `{ "id": 1 }`), `/api/v1/*` không kiểm RBAC/SSO, thiếu `UseForwardedHeaders`, lộ nguyên văn OTP/lương trong DB & Excel/PDF, vắng bóng kiểm soát DNC & khung giờ `22:00–07:00` (NĐ 91/2020/NĐ-CP). |
| 6. Tính cước, Ví tín dụng & Đối soát Tài chính | **0.5 / 10** | Chưa có bất kỳ bảng giá, số dư ví, tạm giữ cước, hạn mức tháng hay báo cáo đối soát công nợ nhà mạng nào. |
| 7. Báo cáo Quản trị, SLA & Phân tích BI | **2.5 / 10** | Chỉ có 4 con số đếm tổng quát. Không đo lường MTTD P50/P95, không tách SLA OTP (`< 5s`), không thống kê taxonomy mã lỗi (`-124`, `550`, `410`), không đối soát chi phí tiết kiệm được từ ZNS so với SMS. |
| 8. Kiến trúc Thuần React SPA & Tích hợp Hệ sinh thái | **5.5 / 10** | React SPA có giao diện sạch và xuất ClosedXML/QuestPDF trên thanh công cụ đầu trang, nhưng vẫn tồn dư **8 file `.cshtml`**, 4 MVC Controller và gói `Razor.RuntimeCompilation`; chưa có Event Bus / Callback ngược về các app nguồn. |

---

### 1.4 Chẩn đoán thẳng thắn 8 lỗ hổng chí mạng khiến nghiệp vụ hiện tại quá nông

1. **`Dispatch()` chỉ là một hàm giả lập Regex dài 30 dòng (`Services/NotifyService.cs:112-142`):**
   - Bất kỳ email nào khớp `^[^@\s]+@[^@\s]+\.[^@\s]+$` đều tự động chuyển sang `Sent (200)` và gán chuỗi tĩnh `Provider = "SMTP"`.
   - `IsPhone()` (`Services/NotifyService.cs:251-255`) chỉ đếm độ dài `9..11` chữ số: nhập `"000000000"` hoặc `"123456789"` vẫn thành công! Không nhận diện đầu số nhà mạng Việt Nam (`03x/05x/07x/08x/09x` ↔ `+84`) để phân luồng cước Viettel/Mobi/Vina.
   - Kênh `Webhook` đã viết hàm `IsSafeWebhookUrl()` chống SSRF, nhưng ngay sau khi trả về `true` thì **không hề gửi HTTP request thật nào**, lập tức gán `Status = NotiStatus.Sent`, `ResultCode = "200"`.
2. **Đứt gãy dây chuyền Giao nhận — Chết cứng khi Zalo lỗi & Gửi lại OTP đã hết hạn (`Seeder.cs:115`, `NotifyService.cs:144-164`):**
   - Chính trong `Seeder.cs:115`, bản ghi `ZNS_COD_CONFIRM` gửi tới `0988776655` gặp mã lỗi `-124` (*"Thuê bao chưa kích hoạt Zalo cá nhân"*) và đứng chết ở trạng thái `Failed`. Trong vận hành e-Commerce/Logistics Việt Nam, đơn COD giá trị lớn không gửi được tin xác nhận sẽ làm tăng vọt tỷ lệ hoàn đơn nếu thiếu cơ chế **Auto-Fallback sang SMS Brandname**.
   - Các mẫu OTP (`OTP`, `SMS_OTP_MINISIGN`) ghi rõ hiệu lực `3–5 phút`, nhưng `Notification` không có trường `ExpiresAt`. Nhân viên hoặc API bấm `Retry` sau đó vài giờ vẫn đẩy lại mã OTP cũ vô giá trị.
3. **`SendBatchAsync` đồng bộ gây nghẽn, không cá nhân hóa được (`Services/NotifyService.cs:85-99`):**
   - Giới hạn cứng `.Take(200)` trong 1 request HTTP, lặp `foreach` và `SaveChangesAsync()` 2 lần cho mỗi người nhận (= 400 roundtrips SQL đồng bộ!).
   - Chỉ nhận một object `Dictionary<string, string>? data` dùng chung cho cả danh sách — bất khả thi để gửi thông báo công nợ, lịch bảo dưỡng hay phiếu lương cá nhân hóa từng người từ tệp CSV/Excel.
4. **Lỗ hổng Bảo mật & Idempotency cấp độ sản phẩm Production (`Program.cs:36-76`):**
   - `POST /api/delivery/callback` nhận `{ "id": 123 }` **không có bất kỳ khóa HMAC, Bearer Token hay đối chiếu `ProviderMessageId`**, cho phép bất kỳ bên ngoài nào giả mạo trạng thái `Delivered`.
   - Middleware tại `Program.cs:36-48` mặc định rơi về `TenantContext.DefaultOrgId` khi thiếu header/cookie và toàn bộ `/api/v1/*` không gắn RBAC/SSO; thiếu `Idempotency-Key` khiến các app nguồn như `QinvoiceLite` hoặc cổng thanh toán VietQR có nguy cơ bắn trùng 2–3 lần cùng 1 tin SMS/Email khi rớt mạng.
5. **Con số 0 về Giá vốn Viễn thông, Đếm phân đoạn SMS & Kiểm soát Ví Tenant:**
   - Không phân biệt ký tự GSM-7 (160 ký tự/tin) với Unicode tiếng Việt có dấu UCS-2 (70 ký tự/tin, từ tin thứ 2 là 67 ký tự/tin): một tin nhắn SMS tiếng Việt có dấu dài 145 ký tự thực tế bị nhà mạng tính tiền **3 SMS (~1.800–2.400đ)** thay vì 1 SMS!
   - Không có ví tín dụng (`CreditBalance`), không khóa gửi khi hết tiền hay khi app nguồn bị lỗi vòng lặp vô hạn.
6. **Thiếu hoàn toàn lá chắn Tuân thủ Nghị định 91/2020/NĐ-CP & Nghị định 13/2023/NĐ-CP (Luật BVDLCN 2025/2026):**
   - Thiếu `SuppressionList`: email đã báo Hard Bounce `550` (`Seeder.cs:139`) hoặc FCM token hết hạn `410 NotRegistered` (`Seeder.cs:159`) vẫn cho phép gửi đi gửi lại.
   - Thiếu lọc Danh sách Không quảng cáo (**DNC**), thiếu tự động hoãn tin quảng cáo ngoài khung giờ `07:00–22:00`, thiếu bảng lưu vết `ConsentRecord`.
   - Hiển thị nguyên văn OTP (`482910`), lương tháng (`23.420.000đ`), MST, SĐT trong `Notification.Body` và xuất trần trụi ra file Excel/PDF cho mọi người dùng xem.
7. **Tồn dư kiến trúc Razor (`.cshtml`) & Thiếu chuẩn Pagination/Filter trên React SPA:**
   - Vẫn còn **8 file `.cshtml`**, 4 MVC Controller (`Legacy`, `Template`, `Notification`, `Org`) và package `Razor.RuntimeCompilation`.
   - Màn hình quản lý `Org` không có trong React SPA; màn hình `/notifications` đổ 500 dòng không phân trang `15/25/50`, không tìm kiếm chữ, không lọc ngày.
8. **Chưa có Bus Sự kiện & Đóng vòng phản hồi ngược về Hệ sinh thái:**
   - Dù 17 mẫu seed gắn với 8 ứng dụng (`QinvoiceLite`, `MiniSign`, `MiniWMS`, `MiniBooking`, `MiniCare`, `MiniForm`, `MiniHR`, `MiniStamp`), `MiniNotify` thiếu danh mục `SourceApplication` và hàng đợi `OutboundWebhookDelivery` để báo ngược khi email hóa đơn bị trả lại `550` hoặc khách hàng bấm từ chối nhận tin.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END)

### 2.1 Sơ đồ Luồng Vận hành Tổng thể & Điều phối Đa kênh (`flowchart TD`)

```mermaid
flowchart TD
    A["1. Điểm vào: API / Event Bus App nguồn / Campaign Scheduler / SPA UI"] --> B{"Gate 1: Xác thực, RBAC & Idempotency"}
    B -->|"Sai Key / Vượt TPS / Thiếu quyền"| B1["Từ chối 401/403/429 & Ghi AuditLog"]
    B -->|"Trùng X-Idempotency-Key (15 phút)"| B2["Trả về ID Notification cũ (Chống gửi đúp)"]
    B -->|"Hợp lệ"| C{"Gate 2: Kiểm tra Mẫu, Compliance NĐ 91 & Suppression"}

    C -->|"Mẫu chưa Approved / Inactive"| C1["Từ chối 422: Mẫu chưa kích hoạt"]
    C -->|"Dính Suppression / DNC / Hard Bounce"| C2["Chuyển SUPPRESSED + Ghi lý do + Không trừ ví"]
    C -->|"Tin Marketing khung 22:00 - 07:00"| C3["Chuyển SCHEDULED -> Hẹn 07:05 sáng hôm sau"]
    C -->|"Đạt điều kiện phát"| D{"Gate 3: Tính Segment/Cước dự kiến & Tạm giữ Ví"}

    D -->|"Số dư khả dụng / Quota không đủ"| D1["Chặn gửi + Alert TenantOwner & Finance"]
    D -->|"Tạm giữ thành công (CreditHold)"| E["Đẩy Outbox Queue (QUEUED) theo Lane P0 OTP / P1 Giao dịch / P2 Bulk"]

    E --> F["Worker Lock (PROCESSING) + Chọn Gateway theo RoutingRule & Circuit Breaker"]
    F --> G["Adapter NCC thật: Zalo ZNS / Brandname SMS / AWS SES-SMTP / FCM-APNs / Webhook HMAC"]

    G -->|"HTTP 2xx - NCC tiếp nhận"| H["Chuyển SENT + Lưu ProviderMsgId -> Chờ Signed Callback"]
    H -->|"Callback Delivered / Read"| I["Chốt DELIVERED / READ + Quyết toán ví + Bắn Webhook App nguồn"]
    H -->|"Quá SLA đối soát"| H1["Active Polling API NCC -> Cập nhật hoặc Cảnh báo SLA"]

    G -->|"Lỗi tạm thời: 429 / 503 / 504 Timeout"| J{"Kiểm tra Retry Budget & OTP TTL"}
    J -->|"Quá ExpiresAt (OTP hết hạn)"| J1["Chuyển EXPIRED + Hoàn tạm giữ ví + Dừng Retry"]
    J -->|"Còn lượt Retry"| J2["Chuyển RETRY_WAIT (Backoff 30s -> 2m -> 10m -> 30m) + Đổi Backup Gateway"]
    J2 --> F

    G -->|"Lỗi từ chối kênh mềm: Zalo -124 / -108 hoặc Push 410"| K{"Có luật Auto-Fallback hợp lệ?"}
    K -->|"Có (VD: ZNS -> Brandname SMS)"| K1["Đánh dấu REROUTED + Sinh tin con Fallback (ParentId) qua Gate 2/3"]
    K -->|"Không / Đã thử kênh cuối"| L

    J -->|"Vượt MaxRetries"| L["Chuyển DEAD_LETTER + Hoàn Hold (nếu NCC không tính cước)"]
    G -->|"Lỗi cứng: 550 Hard Bounce / Sai SĐT"| L
    L --> M["Tự động ghi Hard Bounce vào SuppressionList + Alert Ops + Callback lỗi về App nguồn"]
```

### 2.2 Bộ Máy Trạng thái Chuẩn Enterprise (3 State Machines)

#### A. Máy trạng thái Vòng đời Thông báo (`NotiStatus` — 13 trạng thái)

| Giá trị | Trạng thái | Ý nghĩa vận hành | Chuyển tiếp hợp lệ | Xử lý Ví & SLA |
|---:|---|---|---|---|
| `0` | `Draft` | Bản nháp xem trước / chiến dịch chưa phát | → `Scheduled`, `Queued`, `Cancelled` | Không giữ tiền |
| `1` | `Scheduled` | Hẹn giờ hoặc bị hoãn bởi khung giờ cấm `22:00–07:00` (NĐ 91) | → `Queued`, `Suppressed`, `Cancelled` | Chỉ giữ tiền khi tới giờ `Queued` |
| `2` | `Queued` | Đã qua toàn bộ Gate bảo mật/tuân thủ, nằm trong Outbox theo Lane `P0/P1/P2` | → `Processing`, `Expired`, `Cancelled` | Đã tạo bút toán `Hold` |
| `3` | `Processing` | Worker đã chiếm lock độc quyền và đang gọi API nhà cung cấp | → `Sent`, `RetryWait`, `Rerouted`, `DeadLetter`, `Expired` | Đang chờ phản hồi đồng bộ |
| `4` | `Sent` | Nhà cung cấp đã tiếp nhận và cấp `ProviderMessageId` | → `Delivered`, `Read`, `DeadLetter` | Chờ callback xác nhận giao nhận |
| `5` | `Delivered` | Thiết bị / Hộp thư người nhận đã nhận thành công | → `Read` | Chuyển `Hold → Charge` quyết toán |
| `6` | `Read` | Người nhận đã mở Email / đọc ZNS / nhấn link CTA | Trạng thái đích cuối | Ghi nhận Conversion/Engagement |
| `7` | `RetryWait` | Gặp lỗi mạng/quá tải tạm thời (`429/502/503/504`), đợi `NextRetryAt` | → `Processing`, `Expired`, `DeadLetter`, `Cancelled` | Giữ nguyên `Hold` |
| `8` | `Rerouted` | Kênh chính từ chối mềm (`Zalo -124`, `Push 410`) và đã sinh tin con kênh phụ | Trạng thái đóng của tin cha | Hoàn `Hold` tin cha; tin con giữ cước kênh mới |
| `9` | `Suppressed` | Bị chặn tự động bởi `DNC / Opt-out / Hard Bounce / Thiếu Consent` | Trạng thái đóng | **0đ** chi phí |
| `10` | `Expired` | Quá hạn `ExpiresAt` (VD: OTP 3–5 phút) trước khi gửi được | Trạng thái đóng | Hoàn `100% Hold`, cấm gửi trễ |
| `11` | `DeadLetter` | Thất bại vĩnh viễn (lỗi cứng `550`, hết số lần retry, hết fallback) | → `Queued` (chỉ khi Ops xử lý tay) | Hoàn `Hold` (nếu NCC không tính cước); báo app nguồn |
| `12` | `Cancelled` | Bị hủy bởi người vận hành hoặc do dừng chiến dịch khẩn cấp | Trạng thái đóng | Hoàn `100% Hold` |

#### B. Máy trạng thái Phê duyệt & Phiên bản Mẫu (`TemplateApprovalStatus` — 6 trạng thái)
- `Draft` (Soạn thảo bởi `TemplateDesigner`) → `PendingReview` (Chờ kiểm duyệt nội bộ theo nguyên tắc 4-eyes) → `ProviderPending` (Đẩy API đăng ký lên Zalo ZNS / Nhà mạng duyệt Brandname) → `Active` (Đã gắn `ExternalTemplateId`, được phép gọi gửi) | `Rejected` (Trả lại kèm lý do) → `Deprecated` (Khóa gửi mới, giữ snapshot đối chiếu lịch sử).
- **Quy tắc Versioning bất biến:** Mọi chỉnh sửa trên mẫu `Active` phải tạo bản nháp `Version + 1`; các log `Notification` cũ luôn tham chiếu đúng `TemplateVersionId` tại thời điểm gửi.

#### C. Máy trạng thái Chiến dịch Gửi hàng loạt (`CampaignStatus` — 8 trạng thái)
- `Draft` → `Validating` (Chuẩn hóa địa chỉ, trừ danh sách `Suppression`, tính cước dự kiến toàn lô) → `PendingApproval` (Bắt buộc duyệt nếu `TotalTarget > 1.000` hoặc `EstimatedCost > 2.000.000đ`) → `Scheduled` → `Running` (Worker chia lô 500 tin/lần, điều tiết theo `ThrottlePerMin`) ↔ `Paused` → `Completed` / `CompletedWithErrors` / `Cancelled`.

### 2.3 Xử lý Ngoại lệ & Tình huống Nghiệp vụ Thực tế (Edge Cases)

1. **Ngoại lệ Zalo ZNS không gửi được (`-124`, `-108`, `-114`) → Auto-Fallback SMS Brandname:**
   - Với mẫu giao dịch quan trọng (`ZNS_COD_CONFIRM`, `ZNS_DELIVERED_QR`, `ZNS_WARRANTY_ACT`), nếu Zalo API trả `-124` (thuê bao chưa có Zalo) hoặc `-108` (chặn tin từ OA): hệ thống tra `ChannelRoutingRule`, đánh dấu tin ZNS cha là `Rerouted`, tự động tạo tin con `Channel = Sms` trỏ tới `FallbackTemplateId` (đã tối ưu nội dung không dấu GSM-7), kiểm tra `Suppression` của kênh SMS và phát qua Lane `P1`.
2. **Ngoại lệ OTP hết hạn (`TTL Expiry`) & Chống Bão OTP (`SMS Pumping`):**
   - Tin thuộc nhóm `OTP` đi Lane `P0_Realtime` với `ExpiresAt = CreatedAt + TtlSeconds` (`180s`–`300s`). Nếu bị nghẽn quá `ExpiresAt`, Worker chuyển thẳng sang `Expired` thay vì gửi trễ. Đồng thời áp dụng giới hạn `5 OTP / 10 phút / SĐT` để chặn tấn công đốt cước SMS.
3. **Ngoại lệ Khung giờ cấm Nghị định 91 (`22:00–07:00`):**
   - Mọi tin `Category == Marketing` phát sinh từ `22:00` đến `06:59` (giờ `Asia/Ho_Chi_Minh`) tự động chuyển sang `Scheduled` vào `07:05` sáng hôm sau. Tin `Transactional / OTP / SystemAlert` mang cờ `BypassQuietHours = true` vẫn chạy 24/7.
4. **Ngoại lệ Hard Bounce (`550`), FCM `410` & Phản hồi Từ chối (`TC` / `Unsubscribe`):**
   - Webhook inbound nhận `550 5.1.1` hoặc `410 NotRegistered` hoặc keyword hủy `TC` lập tức chèn vào `SuppressionEntries` (không cho bất kỳ chiến dịch nào gửi lại nữa) và bắn Outbound Webhook `suppression.added` báo ngược về `QinvoiceLite`/`MiniCare`.
5. **Ngoại lệ Đứt kết nối Nhà cung cấp (Circuit Breaker & Backup Gateway):**
   - Khi `Viettel SMS` lỗi `5xx` hoặc Timeout >= 5 lần/60s, Circuit Breaker mở `Open` 5 phút và chuyển luồng sang `VNPT/eSMS` dự phòng; chênh lệch đơn giá cước được hạch toán tự động theo biểu phí của nhà cung cấp dự phòng khi chốt `WalletTransaction`.
6. **Ngoại lệ Dừng khẩn cấp Chiến dịch (`Emergency Campaign Abort`):**
   - Bấm `Hủy chiến dịch` khi đang chạy dở sẽ atomic-update toàn bộ tin con đang ở `Scheduled/Queued` sang `Cancelled` và hoàn trả ngay số dư `CreditHold` chưa dùng về ví Tenant.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% PURE REACT SPA)

Toàn bộ **8 file `.cshtml`** và **4 Legacy MVC Controller** phải bị loại bỏ hoàn toàn. Toàn bộ **12 màn hình Master Data & Vận hành chuyên sâu** dưới đây được dựng **100% bằng React SPA**, bố trí rõ ràng theo nhóm trong Sidebar (có ô lọc nhanh menu), và **mỗi màn hình bắt buộc đạt đủ 4 chuẩn**:
1. Đầy đủ cột nghiệp vụ thật 1:1 (không cắt cụt 3–4 cột stub).
2. CRUD thật xuống PostgreSQL/SQLite có Toast & Validate đầy đủ.
3. Tìm kiếm + Lọc đa chiều + **Phân trang bắt buộc (`15 / 25 / 50` dòng/trang**, hiển thị `Trang X / Y · Tổng N bản ghi`).
4. Nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên thanh công cụ màn hình (cũng như luôn cố định trên thanh công cụ đầu trang chủ).

### 3.1 Nhóm Hạ tầng, Cổng gửi & Định tuyến

| # | Màn hình / Route SPA | Bảng DB & Cột đầy đủ + Khóa ngoại (FK) | Nghiệp vụ & Thao tác đặc thù |
|---:|---|---|---|
| **1** | **Tổ chức & API Keys**<br>`/master/orgs`<br>*(Thay thế Razor `/Org` đang thiếu ở React)* | **`Orgs`**: `Id` (PK Guid), `Code` (Unique), `Name`, `TaxCode`, `PlanTier` (`Starter/Business/Enterprise`), `Status` (`Active/Suspended`), `CreditBalanceVnd`, `CreditHoldVnd`, `MonthlyQuotaCount`, `MonthlyUsedCount`, `LowBalanceThresholdVnd`, `RateLimitPerSec`, `PiiMaskingEnabled` (bool), `RetentionDays` (int), `WebhookCallbackUrl`, `CreatedAt`.<br>**`OrgApiKeys`**: `Id` (PK), `OrgId` (FK → `Orgs`), `KeyName`, `KeyPrefix`, `KeyHash` (SHA-256), `ScopesCsv`, `IpAllowListCsv`, `LastUsedAt`, `ExpiresAt`, `Active`. | Tạo/Chuyển Tenant đang thao tác; Cấp/Thu hồi/Xoay vòng `API Key` (chỉ hiển thị secret 1 lần khi tạo); cấu hình IP Allowlist & chính sách che PII. |
| **2** | **Nhà cung cấp & Cổng kết nối**<br>`/master/providers` | **`ProviderAccounts`**: `Id` (PK), `OrgId` (FK → `Orgs`), `Code`, `Name`, `Channel` (Enum), `ProviderType` (`ZaloOA`, `AwsSes`, `Smtp`, `SendGrid`, `ViettelSms`, `VnptSms`, `FptSms`, `Esms`, `FcmV1`, `Apns`, `HttpWebhook`), `SenderIdentity` (Brandname / OA Id / From Email), `EndpointBaseUrl`, `AuthMode`, `CredentialsCiphertext` (AES-256-GCM), `CallbackSecretCiphertext`, `Priority` (int), `WeightPct` (int), `MaxTps` (int), `TimeoutMs` (int), `CircuitState` (`Closed/Open/HalfOpen`), `SuccessRate24h`, `IsDefault`, `Active`, `UpdatedAt`. | CRUD cấu hình kết nối thật; **Nút "Kiểm tra kết nối / Gửi tin Probe"**; **Nút "Reset Circuit Breaker"**; mask 100% secret khi đọc & xuất file. |
| **3** | **Bảng giá & Biểu phí Viễn thông**<br>`/master/tariffs` | **`ChannelTariffs`**: `Id` (PK), `OrgId` (FK nullable), `ProviderId` (FK → `ProviderAccounts`), `Channel`, `MessageType` (`OTP/CSKH/Marketing/ZnsStd/ZnsOtp/ZnsEval/Email/Push`), `TelcoCarrier` (`All/Viettel/Mobifone/Vinaphone/Vietnamobile`), `BillingUnit` (`PerSegment/PerDelivered/PerAccepted`), `UnitCostVnd` (giá vốn), `UnitPriceVnd` (giá thu tenant), `VatRatePct`, `EffectiveFrom`, `EffectiveTo`, `Active`. | Quản lý bảng giá theo từng nhà mạng & loại tin (giá OTP ≠ CSKH ≠ QC); tự động tính chi phí tạm giữ & biên lợi nhuận. |
| **4** | **Luật Định tuyến & Fallback**<br>`/master/routing-rules` | **`ChannelRoutingRules`**: `Id` (PK), `OrgId` (FK), `Code`, `Name`, `SourceAppCode` (`*` hoặc mã app), `Category` (`OTP/Transactional/Marketing`), `PriorityOrder`, `PrimaryChannel`, `PrimaryProviderId` (FK), `FallbackChannel`, `FallbackProviderId` (FK nullable), `FallbackTemplateId` (FK nullable), `FallbackErrorCodesCsv`, `MaxRetries`, `RetryDelaysSecCsv`, `PriorityLane` (`P0_Realtime/P1_Normal/P2_Bulk`), `EnforceQuietHours`, `QuietStartHour`, `QuietEndHour`, `Active`. | Thiết lập luật gửi ưu tiên & tự động chuyển kênh (VD: ZNS `-124` → SMS Brandname; Viettel timeout → VNPT). |

### 3.2 Nhóm Nội dung Mẫu, Danh bạ & Tuân thủ Pháp luật

| # | Màn hình / Route SPA | Bảng DB & Cột đầy đủ + Khóa ngoại (FK) | Nghiệp vụ & Thao tác đặc thù |
|---:|---|---|---|
| **5** | **Quản trị Mẫu & Phiên bản ZNS/Brandname**<br>`/templates`<br>*(Nâng cấp từ màn hình thô hiện tại)* | **`Templates` (Mở rộng)**: Thêm `Category`, `Locale`, `Version`, `ApprovalStatus` (`Draft/PendingReview/ProviderPending/Active/Rejected/Deprecated`), `ExternalTemplateId` (ZNS Template ID), `ProviderId` (FK), `FallbackTemplateId` (FK self-ref), `TtlSeconds` (OTP), `VariablesSchemaJson`, `SampleDataJson`, `MaskFieldsCsv`, `RequiresConsent`, `IsAdLabeled` (`[QC]`), `ApprovedBy`, `ApprovedAt`, `RejectionReason`, `UpdatedAt`.<br>**`TemplateVersions`**: `Id` (PK), `TemplateId` (FK), `Version`, `Subject`, `Body`, `ChangedBy`, `CreatedAt`. | Phân trang `15/25/50`, tìm kiếm & lọc trạng thái duyệt; nút **Trình duyệt / Phê duyệt (4-eyes)**, **Xóa/Lưu trữ**; **Live Preview card Zalo ZNS / Email / Bộ đếm ký tự SMS GSM-7 (160) & Tiếng Việt UCS-2 (70)**. |
| **6** | **Danh sách Chặn & DNC**<br>`/master/suppressions` | **`SuppressionEntries`**: `Id` (PK), `OrgId` (FK), `Channel`, `AddressNormalized` (E.164 / lowercase email / token), `Reason` (`DncNational`, `UserOptOut`, `HardBounce550`, `SpamComplaint`, `TokenInvalid410`, `ManualBlock`), `Scope` (`AllMessages`, `MarketingOnly`), `SourceCode`, `SourceNotificationId` (FK nullable), `Notes`, `ExpiresAt`, `CreatedBy`, `CreatedAt`. | Import CSV Danh sách Không quảng cáo (DNC Bộ TT&TT); thêm/gỡ chặn (bắt buộc nhập lý do & ghi `AuditLog`). |
| **7** | **Nhật ký Đồng ý (Consent Ledger)**<br>`/master/consents` | **`ConsentRecords`**: `Id` (PK), `OrgId` (FK), `RecipientKey`, `Channel`, `Purpose` (`Marketing/Affiliate/ServiceReminder`), `Status` (`OptedIn/OptedOut`), `CollectionMethod`, `ProofReference`, `ClientIp`, `ConsentedAt`, `RevokedAt`, `UpdatedAt`. | Tra cứu bằng chứng đồng ý nhận tin theo Nghị định 13/2023 & NĐ 91/2020; thu hồi đồng ý 1 chạm tự đồng bộ sang `SuppressionEntries`. |
| **8** | **Danh bạ & Phân khúc Khách hàng**<br>`/master/audiences` | **`AudienceSegments`**: `Id` (PK), `OrgId` (FK), `Code`, `Name`, `SegmentType` (`StaticList/DynamicFilter`), `FilterCriteriaJson`, `TotalContacts`, `ReachableZaloCount`, `ReachableSmsCount`, `LastEvaluatedAt`, `Active`.<br>**`AudienceContacts`**: `Id` (PK), `OrgId` (FK), `SegmentId` (FK), `ExternalCustomerCode`, `FullName`, `PhoneE164`, `Email`, `ZaloUserId`, `FcmToken`, `PreferredChannel`, `CustomAttributesJson`, `TagsCsv`, `UpdatedAt`. | Upload CSV/Excel tạo phân khúc có sẵn biến cá nhân hóa (`{{name}}`, `{{plateNo}}`, `{{debt}}`) phục vụ gửi chiến dịch hàng loạt thật. |

### 3.3 Nhóm Vận hành, Tài chính & Hệ thống

| # | Màn hình / Route SPA | Bảng DB & Cột đầy đủ + Khóa ngoại (FK) | Nghiệp vụ & Thao tác đặc thù |
|---:|---|---|---|
| **9** | **Chiến dịch Gửi hàng loạt**<br>`/campaigns`<br>*(Nâng cấp từ tab Batch)* | **`Campaigns`**: `Id` (PK), `OrgId` (FK), `Code`, `Name`, `TemplateId` (FK), `SegmentId` (FK nullable), `RoutingRuleId` (FK), `Channel`, `Status`, `ScheduledAt`, `StartedAt`, `CompletedAt`, `ThrottlePerMin`, `TotalTarget`, `SuppressedCount`, `QueuedCount`, `SentCount`, `DeliveredCount`, `FailedCount`, `ReroutedCount`, `EstimatedCostVnd`, `ActualCostVnd`, `CreatedBy`, `ApprovedBy`. | Wizard 4 bước: Chọn Mẫu → Chọn Segment / Upload CSV map cột biến → Chạy Dry-Run ước tính DNC & cước VNĐ → Phê duyệt & Theo dõi tiến độ `%` live, Tạm dừng/Hủy khẩn cấp. |
| **10** | **Trung tâm Giám sát Nhật ký & DLQ**<br>`/notifications` & `/ops/dlq`<br>*(Nâng cấp mạnh màn hình hiện tại)* | Sử dụng **`Notifications` (Mở rộng)** + **`OutboundWebhookDeliveries`**. | Phân trang `15/25/50`, tìm kiếm đa trường, lọc khoảng ngày/NCC/Mẫu/Chiến dịch; che PII mặc định + nút `Giải mã PII` (ghi `AuditLog`); **Bulk Retry / Bulk Cancel** trên Dead-Letter Queue. |
| **11** | **Ứng dụng Hệ sinh thái & Outbound Webhooks**<br>`/master/apps` | **`SourceApplications`**: `Id` (PK), `OrgId` (FK), `AppCode` (`QINVOICELITE`, `MINISIGN`, `MINIWMS`, `MINIBOOKING`, `MINICARE`, `MINIFORM`, `MINIHR`, `MINISTAMP`, `DROPSHIPOPS`), `AppName`, `WebhookEndpointUrl`, `WebhookSecretCiphertext`, `SubscribedEventsCsv`, `DefaultPriorityLane`, `DailyQuotaLimit`, `Active`.<br>**`OutboundWebhookDeliveries`**: `Id` (PK), `SourceAppId` (FK), `EventType`, `PayloadJson`, `HttpStatus`, `LatencyMs`, `RetryCount`, `Status`, `CreatedAt`. | Đăng ký app vệ tinh trong hệ sinh thái; xem trạng thái đẩy callback HMAC về các app nguồn; bắn lại event webhook lỗi. |
| **12** | **Ví Tín dụng & Đối soát Cước**<br>`/finance/ledger` | **`WalletTransactions`**: `Id` (PK), `OrgId` (FK), `TxnCode`, `TxnType` (`TopUp/Hold/Charge/Refund/QuotaGrant/Adjustment`), `NotificationId` (FK nullable), `CampaignId` (FK nullable), `ProviderId` (FK nullable), `Channel`, `SegmentsCount`, `AmountVnd`, `BalanceBefore`, `BalanceAfter`, `ExternalInvoiceRef`, `Note`, `CreatedBy`, `CreatedAt`. | Nạp tiền ví Tenant, đối soát từng bút toán `Hold/Charge/Refund` theo từng tin nhắn, gắn số hóa đơn VAT từ `QinvoiceLite`. |
| **13** | **Phân quyền RBAC & Nhật ký Kiểm toán**<br>`/system/rbac`, `/system/audit-logs` | **`SystemUserRoles`**: `Id` (PK), `OrgId` (FK), `UserId`, `Email`, `FullName`, `RoleCode`, `CanUnmaskPii`, `Active`, `AssignedAt`.<br>**`AuditLogs`**: `Id` (PK), `OrgId` (FK), `ActorUser`, `ActorRole`, `Action`, `EntityName`, `EntityId`, `BeforeJson`, `AfterJson`, `IpAddress`, `CorrelationId`, `CreatedAt`. | Phân vai trò người dùng; tra cứu không thể xóa/sửa toàn bộ hành vi nhạy cảm (giải mã OTP/Lương, sửa giá, xoay API Key, gỡ DNC). |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Phân hệ **`Báo cáo & BI` (`/reports`)** quy tụ 5 báo cáo chuyên sâu với bộ lọc đồng bộ (`Khoảng ngày`, `Org/Tenant`, `App nguồn`, `Kênh`, `NCC`, `Chiến dịch`), hỗ trợ **Drill-down** nhấp trực tiếp xuống danh sách tin chi tiết, và nút **`Xuất Excel (.xlsx)` (nhiều sheet chuẩn công thức)** + **`In / Tải PDF` (`PdfSharpCore` tiếng Việt rõ nét)**.

### 4.1 Bảng Thiết kế 5 Báo cáo Quản trị & Công thức Tính toán Chính xác

| # | Báo cáo | Công thức KPI chuẩn xác | Biểu đồ & Drill-down |
|---:|---|---|---|
| **1** | **Hiệu suất Giao nhận Đa kênh & SLA (`Delivery Funnel & Latency`)** | - `Attempted = Total − Suppressed − Cancelled`<br>- `Acceptance Rate (%) = (Sent + Delivered + Read) / Attempted × 100`<br>- `True Delivery Rate (%) = (Delivered + Read) / Attempted × 100`<br>- `Engagement Rate (%) = Read / (Delivered + Read) × 100`<br>- `Fallback Rescue Rate (%) = Fallback_Delivered / Primary_Rerouted × 100`<br>- `MTTD = AVG(DeliveredAt − QueuedAt)` kèm phân vị `P50 / P95 / P99`<br>- `OTP SLA Pass (%) = Count(Category='OTP' AND (DeliveredAt − CreatedAt) ≤ 5s) / Count(Category='OTP') × 100` | - **Stacked Area Chart** lưu lượng Delivered/Failed/Rerouted theo ngày.<br>- **Funnel Chart** 5 tầng chuyển đổi.<br>- **Bảng SLA P50/P95/P99** từng kênh (click vào ô trễ SLA để mở danh sách tin > 5s). |
| **2** | **Chi phí Cước Viễn thông, Doanh thu & Tiết kiệm ZNS (`Telco Cost & Margin BI`)** | - `SMS Segments`: GSM-7 (`Len ≤ 160 ? 1 : Ceil(Len / 153.0)`); UCS-2 có dấu (`Len ≤ 70 ? 1 : Ceil(Len / 67.0)`)<br>- `Provider Cost (Vốn) = ∑ (SegmentsCount × UnitCostVnd)`<br>- `Tenant Billed (Doanh thu) = ∑ (SegmentsCount × UnitPriceVnd)`<br>- `Gross Margin (VND) = Tenant Billed − Provider Cost` (`Margin % = Margin / Tenant Billed × 100`)<br>- `Wasted Cost = ∑ (UnitCostVnd WHERE Status IN (DeadLetter, Expired) AND ProviderCharged = true)`<br>- `ZNS Cost Savings = Count(ZNS_Delivered) × (AvgSmsUnitPrice − AvgZnsUnitPrice)` | - **Combo Bar + Line Chart:** Sản lượng vs Chi phí & Doanh thu VNĐ 30 ngày.<br>- **Donut Chart:** Tỷ trọng chi phí theo Kênh & Nhà mạng (`Viettel/Mobi/Vina/Zalo/SES`).<br>- **Bảng Đối soát Công nợ NCC** xuất bảng kê đối chiếu hóa đơn nhà mạng cuối tháng. |
| **3** | **Phân tích Lỗi, Độ tin cậy NCC & DLQ (`Error Taxonomy & Provider Health`)** | - `Email Hard Bounce Rate (%) = Bounce_550 / Email_Attempted × 100` (**Cảnh báo đỏ > 2.0%** tránh tụt IP reputation)<br>- `Zalo Unreachable Rate (%) = Error_-124 / Zalo_Attempted × 100`<br>- `Provider Health Score = 100 − ((Errors_5xx + Timeouts) / Total_Sent × 100) − (AvgLatencySec × 0.5)`<br>- `DLQ Backlog Rate (%) = Unresolved_DeadLetter / Total_DeadLetter × 100` | - **Pareto Chart (Top 10 mã lỗi):** `-124`, `550`, `410`, `504`, `429`, `DNC-91`.<br>- **Heatmap** lỗi theo khung giờ (0–23h) x Nhà cung cấp.<br>- Drill-down 1 chạm xuất danh sách Email/SĐT chết gửi CSKH làm sạch hồ sơ. |
| **4** | **Hiệu quả Chiến dịch & Quy bổ App Hệ sinh thái (`Campaign & App Attribution`)** | - Nhóm theo từng `SourceAppCode` (`QinvoiceLite`, `MiniSign`, `MiniWMS`, `MiniBooking`, `MiniCare`, `MiniHR`, `MiniSales`) và `Campaign`:<br>- `Cost Per Delivered (CPD) = ActualCostVnd / DeliveredCount`<br>- `Delivery Uplift via Fallback (%) = (Delivered + FallbackDelivered − PrimaryDelivered) / PrimaryAttempted × 100` | - **Grouped Bar Chart** so sánh Sản lượng, Tỷ lệ thành công & Chi phí giữa các App nguồn.<br>- Bảng chi tiết từng Chiến dịch (Target, Suppressed, Delivered, Rerouted, CPD). |
| **5** | **Tuân thủ Pháp luật VN 2026 & Kiểm toán Bảo mật (`Compliance & Audit BI`)** | - `Opt-Out Rate (%) = New_OptOuts / Promo_Delivered × 100` (**Ngưỡng cảnh báo > 0.5%**)<br>- `DNC Blocked Count = Count(Reason = 'DncNational')`<br>- `Quiet-Hours Deferred = Count(DeferredByQuietHours = true)`<br>- `PII Unmask Events = Count(AuditLog WHERE Action = 'UnmaskPii')` | - Bảng tổng hợp chặn vi phạm NĐ 91/2020.<br>- Bảng kiểm toán các lần giải mã PII & xuất báo cáo dữ liệu nhạy cảm theo NĐ 13/2023. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1 Ma trận Quyền hạn Chi tiết (6 Vai trò Người dùng + 1 Token Ứng dụng)

| Chức năng / Tài nguyên | `SystemAdmin` | `TenantOwner` | `OpsOperator` | `TemplateDesigner` | `ComplianceAuditor` | `FinanceAnalyst` | `AppClient (API Key)` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Quản trị Multi-Tenant (`Orgs`), Tạo/Xoay `API Key` | Toàn quyền | Org của mình | ✗ | ✗ | Chỉ xem | Chỉ xem | ✗ |
| Cấu hình `ProviderAccounts` & Test kết nối | Toàn quyền | Cấu hình Org | Xem / Test | ✗ | ✗ | ✗ | ✗ |
| Quản lý `Tariffs`, Nạp ví & Đối soát `Ledger` | Toàn quyền | Xem / Đề nghị nạp | ✗ | ✗ | Chỉ xem | **Toàn quyền** | ✗ |
| Soạn thảo / Tạo phiên bản mới `Templates` | ✓ | ✓ | ✗ | **✓** | ✗ | ✗ | Chỉ đọc |
| **Phê duyệt `Templates` (Four-Eyes)** & Đẩy duyệt ZNS | ✓ | **✓** | ✗ | **Cấm tự duyệt** | Duyệt tuân thủ | ✗ | ✗ |
| Gửi tin đơn lẻ / Chạy `Campaign` | ✓ | ✓ | ✓ | Gửi Sandbox | ✗ | ✗ | Theo `Scopes` |
| Phê duyệt `Campaign` quy mô lớn (> ngưỡng) | ✓ | **✓** | ✗ | ✗ | Duyệt DNC | Duyệt ngân sách | ✗ |
| Thao tác Retry / Hủy / Xử lý `Dead-Letter Queue` | ✓ | ✓ | **✓** | ✗ | Chỉ xem | ✗ | ✗ |
| Quản lý `SuppressionList` / Phê duyệt gỡ chặn | ✓ | Đề xuất | Xem | ✗ | **Duyệt / Gỡ chặn** | ✗ | Ghi Opt-out |
| **Giải mã PII (`OTP`, Lương, SĐT) & Export không che** | ✓ (ghi Audit) | ✓ (ghi Audit) | **Chỉ xem Masked** | ✗ | **✓ (ghi Audit)** | Xem hóa đơn cước | ✗ |
| Xem `AuditLogs` & Báo cáo Tuân thủ NĐ 91 / NĐ 13 | Toàn quyền | Org của mình | ✗ | ✗ | **Toàn quyền** | Báo cáo tài chính | ✗ |

### 5.2 8 Quy tắc Tự động hóa Vận hành (`Automation Rules Engine`)

1. **Exponential Backoff Retry + Jitter:** Các lỗi tạm thời (`429`, `502`, `503`, `504`, Timeout) tự động đặt lại lịch theo bậc `30s → 2m → 10m → 30m` (±15% jitter), tối đa 4 lần trước khi đẩy về `DeadLetter`.
2. **OTP Strict TTL & Anti-Pumping Shield:** Tự động gán `ExpiresAt` cho nhóm `OTP`; Worker hủy sang `Expired` nếu quá hạn; áp rate-limit tối đa 5 tin OTP / 10 phút / 1 số điện thoại để chống gian lận đốt cước SMS.
3. **Cross-Channel Auto-Fallback:** Tự động chuyển hướng `ZNS → Brandname SMS` khi Zalo trả mã `-124` / `-108` / `-114`; tự động chuyển `FCM Push → ZNS/SMS` khi gặp lỗi `410 NotRegistered` (nếu cấu hình bật Fallback).
4. **Adaptive Circuit Breaker:** Theo dõi cửa sổ trượt 20 tin/NCC; nếu tỷ lệ lỗi `5xx`/Timeout ≥ 30% (hoặc 5 lỗi liên tiếp), ngắt mạch `Open` 5 phút và chuyển sang NCC dự phòng kế tiếp.
5. **Quiet-Hours Auto-Scheduler (Nghị định 91):** Tự động đẩy các tin `Marketing` phát sinh trong khung `22:00–07:00` sang trạng thái `Scheduled` vào `07:05` sáng hôm sau.
6. **Auto-Suppression Hygiene:** Tự động chèn địa chỉ vào `SuppressionEntries` khi nhận Hard Bounce `550`, FCM `410`, hoặc từ khóa hủy `TC`/`STOP`; phát ngay Webhook `suppression.added` báo App nguồn.
7. **Wallet Guard & Low-Balance Alert:** Chặn phát sinh tin mới khi `CreditBalance - CreditHold < EstimatedCost`; tự động bắn Email/Push cảnh báo tới `TenantOwner` & `FinanceAnalyst` khi ví tụt dưới ngưỡng (`< 500.000đ` hoặc `< 10%` quota tháng).
8. **Auto-Redaction & Retention Cron (`02:00` sáng hàng ngày):** Che mã OTP trong `Notification.Body` sau `24 giờ`; tự động redaction nội dung nhạy cảm (`Phiếu lương`, `Hợp đồng`) sau `90 ngày` theo `Org.RetentionDays`.

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

- **Nghị định 91/2020/NĐ-CP (Chống tin nhắn rác, thư điện tử rác):**
  - Chặn tuyệt đối tin quảng cáo vào **Danh sách Không quảng cáo (DNC)** và thuê bao đã từ chối nhận tin (`Opt-out`).
  - Validator bắt buộc mẫu `Category == Marketing` phải gắn nhãn `[QC]` ở đầu nội dung và kèm cú pháp hướng dẫn từ chối (`Soạn TC gửi...` hoặc liên kết `Unsubscribe`).
  - Khóa cứng khung giờ gửi tin quảng cáo `07:00–22:00` theo múi giờ Việt Nam (`UTC+7`); lưu vết `ConsentRecords` tối thiểu 24 tháng phục vụ thanh tra.
- **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân 2025/2026:**
  - **PII Masking mặc định** trên toàn bộ màn hình danh sách, JSON API list và file xuất Excel/PDF (`0903***233`, `k***@dongdo.vn`, thay thế chuỗi số OTP & số tiền lương bằng `******`).
  - Muốn xem dữ liệu gốc phải có vai trò được cấp `CanUnmaskPii = true`, bấm nút `Giải mã (Unmask)` có xác nhận và **ghi nhận 100% vào `AuditLogs`** (ai xem, lúc nào, IP nào, lý do).
- **An toàn Thông tin & Zero-Trust API:**
  - Ký xác thực **Outbound Webhook** bằng `X-MiniNotify-Signature: t={unix},v1={HMAC_SHA256}` và bắt buộc xác thực **Inbound Delivery Callback** theo từng NCC (`HMAC` / `X-Zalo-Signature` + khớp `ProviderMessageId`), xóa bỏ hoàn toàn lỗ hổng IDOR hiện tại.
  - Nâng cấp hàm `IsSafeWebhookUrl` trong `NotifyService.cs` sang **DNS-resolved IP pinning** trong `SocketsHttpHandler.ConnectCallback` để chặn tuyệt đối tấn công **DNS Rebinding SSRF**.
  - Mã hóa `AES-256-GCM` toàn bộ mật khẩu SMTP, Zalo OA AppSecret/RefreshToken, SMS API Secret trong DB.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB DELTA · API · REACT SPA — WAVE 1 / 2 / 3)

### Wave 1: Dọn sạch Razor, Bảo mật Core, Pure React SPA & Compliance Guard (Tuần 1–2)

1. **Dọn dẹp Kiến trúc & Tối ưu RAM Render Free 512MB:**
   - **Xóa toàn bộ 8 file `.cshtml`** trong `Views/` và **4 Legacy MVC Controller** (`LegacyController`, `TemplateController`, `NotificationController`, `OrgController` trong `Controllers/Controllers.cs`); gỡ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` khỏi `MiniNotify.csproj`. Chỉ giữ `UseDefaultFiles` + `UseStaticFiles` + `MapFallbackToFile("index.html")`.
   - Thêm `app.UseForwardedHeaders(...)` trong `Program.cs`.
   - Chuyển đổi toàn bộ `Services/NotifyExportService.cs` từ `QuestPDF` sang **`PdfSharpCore`** (giữ nguyên `ClosedXML` cho `.xlsx`, font `DejaVu Sans` Linux) + thiết lập `Dockerfile`: `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
2. **DB Schema Delta (Wave 1):**
   - Mở rộng `Orgs` (`Code`, `TaxCode`, `PlanTier`, `Status`, `RateLimitPerSec`, `PiiMaskingEnabled`, `RetentionDays`, `WebhookCallbackUrl`); thêm `OrgApiKeys`.
   - Mở rộng `Templates` (`Category`, `Locale`, `Version`, `ApprovalStatus`, `ExternalTemplateId`, `TtlSeconds`, `MaskFieldsCsv`, `RequiresConsent`, `IsAdLabeled`, `UpdatedAt`).
   - Mở rộng `Notifications` (`IdempotencyKey`, `CorrelationId`, `ProviderMessageId`, `ExpiresAt`, `MaskedBody`, `SourceAppCode`, `ReadAt`, `NextRetryAt`; nâng Enum `NotiStatus` lên 13 giá trị).
   - Thêm mới 4 bảng: `ProviderAccounts`, `SuppressionEntries`, `SystemUserRoles`, `AuditLogs`.
3. **API Wave 1:**
   - Gắn Middleware **SSO JWT + Scoped `X-Api-Key` + RBAC Filter** cho mọi endpoint `/api/v1/*`.
   - `GET/POST/PUT/DELETE /api/v1/orgs`, `POST /api/v1/orgs/{id}/keys/rotate`
   - `GET/POST/PUT /api/v1/providers`, `POST /api/v1/providers/{id}/test`, `POST /api/v1/providers/{id}/reset-circuit`
   - `GET/POST/DELETE /api/v1/suppressions`, `POST /api/v1/suppressions/import-dnc`
   - `GET /api/v1/notifications` hỗ trợ phân trang server-side (`page`, `pageSize=15|25|50`, `q`, `channel`, `status`, `provider`, `from`, `to`), `POST /api/v1/notifications/bulk-retry`, `POST /api/v1/notifications/{id}/unmask`.
   - `POST /api/v1/webhooks/inbound/{providerCode}` (thay thế `/api/delivery/callback` không bảo mật).
   - Hỗ trợ header `X-Idempotency-Key` trên `POST /api/send` & `/api/v1/send*`.
4. **React SPA Pages (Wave 1):**
   - Tái tổ chức Sidebar đa tầng có ô tìm nhanh menu; bổ sung 3 trang mới: **`Orgs & API Keys` (`/master/orgs`)**, **`Providers & Gateways` (`/master/providers`)**, **`Suppressions & DNC` (`/master/suppressions`)**, **`RBAC & Audit Logs` (`/system/rbac`, `/system/audit-logs`)**.
   - Nâng cấp `/notifications` và `/templates` có phân trang chuẩn `15/25/50`, tìm kiếm, lọc khoảng ngày, nút xóa/lưu trữ mẫu, bộ đếm ký tự GSM-7/UCS-2 & nút che/giải mã PII.

### Wave 2: Async Outbox Worker, Adapter Nhà cung cấp Thật, Ví Cước & Chiến dịch (Tuần 3–4)

1. **DB Schema Delta (Wave 2):**
   - Thêm 8 bảng: `ChannelTariffs`, `WalletTransactions`, `ChannelRoutingRules`, `TemplateVersions`, `ConsentRecords`, `AudienceSegments`, `AudienceContacts`, `Campaigns`.
   - Mở rộng `Orgs` (`CreditBalanceVnd`, `CreditHoldVnd`, `MonthlyQuotaCount`, `LowBalanceThresholdVnd`); mở rộng `Notifications` (`CampaignId`, `ParentNotificationId`, `RoutingRuleId`, `SegmentsCount`, `UnitCostVnd`, `UnitPriceVnd`, `ScheduledAt`).
2. **Backend Workers & Real Adapters (Wave 2):**
   - `OutboxDispatchWorker` (xử lý 3 lane `P0/P1/P2` bằng PostgreSQL `FOR UPDATE SKIP LOCKED` / SQLite lock + `CircuitBreakerRegistry`).
   - 5 Adapter thật: `ZaloZnsAdapter` (OAuth2 refresh token + ZNS API v2), `VnSmsBrandnameAdapter` (Viettel/VNPT/eSMS + GSM-7/UCS-2 segment calculator), `MailKitOrSesAdapter`, `FcmHttpV1Adapter`, `SignedWebhookAdapter` (HMAC-SHA256 + DNS-pinned SSRF guard).
   - `RetryAndFallbackWorker` (exponential backoff, kiểm tra OTP TTL, tự động fallback `ZNS → SMS`).
   - `QuietHoursSchedulerWorker` (xử lý tin `Scheduled` lúc `07:05`).
   - `WalletBillingService` (Hold → Charge/Refund atomic) & `CampaignOrchestratorService` (chunk 500 + throttling).
3. **API & React SPA Pages (Wave 2):**
   - Endpoints: `/api/v1/tariffs/*`, `/api/v1/routing-rules/*`, `/api/v1/wallet/*`, `/api/v1/consents/*`, `/api/v1/audiences/*`, `/api/v1/campaigns/*` (`validate`, `approve`, `start`, `pause`, `cancel`), `/api/v1/templates/{id}/submit|approve|reject|versions`.
   - React SPA mới: **`Campaigns Wizard` (`/campaigns`)** hỗ trợ upload CSV/Excel có biến động cá nhân hóa từng người nhận & ước tính cước trước khi chạy; **`Channel Tariffs` (`/master/tariffs`)**; **`Routing & Fallback Rules` (`/master/routing-rules`)**; **`Consent Ledger` (`/master/consents`)**; **`Audience Segments` (`/master/audiences`)**; **`Wallet & Billing Ledger` (`/finance/ledger`)**. Nâng cấp `TemplateDrawer` với Live Preview ZNS/SMS/Email và nút Phê duyệt 4-eyes.

### Wave 3: Hệ thống BI Quản trị, Event Bus Hệ sinh thái & Tự động hóa Tuân thủ (Tuần 5–6)

1. **DB Schema Delta (Wave 3):**
   - Thêm 5 bảng: `SourceApplications`, `OutboundWebhookDeliveries`, `DailyMetricSnapshots`, `RetentionPolicies`, `DeadLetterAlerts`.
2. **Backend Services & Ecosystem Event Bus (Wave 3):**
   - `POST /api/v1/events/ingest`: Chuẩn hóa sự kiện đẩy về từ toàn bộ hệ sinh thái:
     - `QinvoiceLite` (`invoice.issued`) → Email VAT kèm PDF/XML + ZNS thông báo; bounce `550` callback ngược về `QinvoiceLite`.
     - `MiniSign` (`contract.otp`) → SMS/ZNS Lane `P0` SLA `< 5s`.
     - `MiniWMS` (`stock.low`) → Push FCM kèm link phiếu nhập kho.
     - `MiniBooking` / `MiniCare` / `MiniStamp` (`service.remind`, `warranty.activated`) → ZNS nhắc lịch & kích hoạt bảo hành.
     - `MiniSales` / `DropshipOpsVN` (`order.cod_confirm`, `payment.vietqr_paid`) → ZNS xác nhận COD + tự fallback SMS khi `-124`.
     - `MiniHR` (`payroll.issued`) → Email phiếu lương bắt buộc `MaskPii = true` + tự động ẩn sau 90 ngày.
   - `OutboundWebhookWorker` (giao callback HMAC-SHA256 về app nguồn khi `delivered` / `dead_letter` / `suppression.added`).
   - `MetricsAggregationWorker` + `PiiRetentionPurgeWorker` (cron `02:00` che OTP sau 24h, ẩn dữ liệu hết hạn).
3. **API & React SPA Pages (Wave 3):**
   - Endpoints BI: `/api/v1/reports/delivery-funnel`, `/api/v1/reports/cost-margin`, `/api/v1/reports/error-taxonomy`, `/api/v1/reports/campaign-attribution`, `/api/v1/reports/compliance`, `/api/v1/apps/*`, `/api/v1/export/bi-suite.xlsx` & `.pdf`.
   - React SPA mới: **`Báo cáo Quản trị & BI` (`/reports`)** (5 tab báo cáo kèm biểu đồ, drill-down 1 chạm, xuất Excel/PDF); **`Ứng dụng Hệ sinh thái & Webhooks` (`/master/apps`)**; **`Dead-Letter Queue Workbench` (`/ops/dlq`)**.
