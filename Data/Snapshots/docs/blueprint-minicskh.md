# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ CHUYÊN SÂU — MINICSKH (VINACORE CSKH 360°)

> **Phạm vi kiểm toán mã nguồn (Read-Only)**: Mã nguồn ứng dụng `MiniCSKH` (đối chiếu cấu trúc kế thừa đã port trong `Models/`, `Services/`, `Controllers/`, `Data/AppDbContext.cs`, `Views/` và `clientapp/src/`).  
> **Miền nghiệp vụ (Domain)**: Chăm sóc Khách hàng 360° (Customer 360°), Tổng đài & Hội thoại Đa kênh (CTI / ACD / Zalo OA / Email / Live Chat / WebRTC Video), Tiếp nhận & Điều phối Phiếu hỗ trợ cam kết SLA (eTicket V20), Chiến dịch Outbound & Khảo sát Hài lòng (CSAT / NPS).  
> **Kiến trúc mục tiêu bắt buộc**: **100% Pure React SPA** (`clientapp/` -> `wwwroot/index.html`) + **.NET 8 Web API** + **PostgreSQL / SQLite** + **SignalR** + **ClosedXML (`.xlsx`)** + **PdfSharpCore (`.pdf` thuần managed C#, font `DejaVu Sans`, chống OOM trên Render Free 512MB)** — xóa bỏ hoàn toàn Razor `.cshtml` và HTML tĩnh.

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN TÀN KHỐC (BRUTAL CODEBASE AUDIT)

### 1.1. Số liệu Kiểm đếm Chính xác từ Mã nguồn (`MiniCSKH`)

Mọi số liệu dưới đây được kiểm đếm trực tiếp từ cây mã nguồn hiện hữu (không ước lượng):

| Thành phần hệ thống | Số lượng thực tế | Bằng chứng cấu trúc trong kho mã nguồn |
| --- | ---: | --- |
| **Thực thể CSDL (`DbSet<T>`)** | **302** | Đếm chính xác trong `Data/AppDbContext.cs` trải trên **68 tệp** thuộc `Models/`. Trong đó tồn tại **2 hệ thống dữ liệu song song chưa hợp nhất**: cụm MVP (`Models/Entities.cs`: `Ticket`, `TicketComment`, `CallLog`, `SurveyResponse`, `Campaign`, `KbArticle`, `Agent`) và cụm port `SkyCS` (`SkyCs.cs`, `EtTicket.cs` và 11 Wave mở rộng tới `SerRo`, `CarCar`, `PrdProductId`, `PmtPaymentOrder`, `CcQueue`, `ZaloWhEvent`, `Rpt*`). |
| **Controllers Backend** | **151** | Gồm **72 API Controller** (`Controllers/Api*.cs` chứa **973** attribute `[HttpGet/HttpPost/HttpPut/Patch/Delete]`) và **79 MVC Controller** kế thừa (như `PortalController.cs`, `CallController.cs`, `HomeController.cs`, `EtTicketController.cs`, `MstSlaController.cs`...) vẫn đang được map qua `app.MapControllerRoute(...)` trong `Program.cs:217`. |
| **Razor Views (`.cshtml`) còn sót** | **98** | Vẫn nằm trong `Views/` (gồm `Views/Portal/*.cshtml` [4 file], `Views/Call/WebRtc.cshtml`, `Views/Home/Index.cshtml`, `Views/EtTicket/*.cshtml` [3], `Views/Conversation/*.cshtml` [3], và 85 view danh mục/báo cáo khác). `clientapp/src/App.jsx:65` vẫn link thẳng `/Call/WebRtc` và `App.jsx:300,413` vẫn mở `/Portal` sang Razor `.cshtml`! |
| **Màn hình React SPA (`clientapp/src/pages/`)** | **10** | Gồm 10 component trang thực tế: `LoginPage.jsx`, `DashboardPage.jsx`, `EticketsPage.jsx` (2 tab: eTicket V20 & Phiếu nhanh), `CustomersPage.jsx` (+ `Customer360Modal`), `CallsConversationsPage.jsx` (3 tab: Tổng đài CTI, Hội thoại, Công việc & SLA), `MeetingRoomPage.jsx`, `CampaignsSurveysPage.jsx` (4 tab: Chiến dịch, Khảo sát eTicket, Mẫu khảo sát & Cuộc gọi, Zalo OA & Email), `KbCenterPage.jsx`, `ReportsHubPage.jsx`, `GenericModulePage.jsx`. |
| **Phân hệ Metadata Generic & Báo cáo** | **210 + 34** | `clientapp/src/data/catalogRegistry.js` (16.320 dòng) định nghĩa **210 phân hệ** đổ chung vào **1 màn `GenericModulePage.jsx`**; `reportsCatalog.js` định nghĩa **34 báo cáo** (+ `kpi-sla`) đổ chung vào **1 màn `ReportsHubPage.jsx`**. 3 nhóm route API (`ApiAttachSurveyFileController`, `ApiEtMetaColumnController`, `ApiNotifyIntegrationMapController` gốc) không map trực tiếp chuẩn hóa. |
| **Tầng Dịch vụ (`Services/*.cs`)** | **73** | Tệp trong `Services/`. Có **0** `BackgroundService` / `IHostedService` / `PeriodicTimer`. Chỉ có **1** nơi dùng `HttpClient` là `FleetObs.cs` (telemetry nội bộ), **0** chỗ gọi `SmtpClient`/MailKit hoặc Zalo ZNS API thật. |
| **Bảo vệ Phân quyền (`[Authorize]`)** | **0 / 151** | Kết quả quét 151 controller trong `Controllers/*.cs`: **0 controller có `[Authorize]`**. Duy nhất `/api/whoami` tại `Program.cs:172` có `.RequireAuthorization()`. |
| **Vệ sinh Thương hiệu & Vận hành Render** | **86 + QuestPDF** | Phát hiện **86 dòng CSS/JSX** còn mang tiền tố class legacy (`App.jsx`: 37, `styles.css`: 49); `MiniCSKH.csproj:21` dùng **`QuestPDF 2024.12.3`** (`libSkiaSharp` native memory) thay vì **`PdfSharpCore`** thuần managed C#; `Program.cs` thiếu `app.UseForwardedHeaders(...)` cho proxy Render; `Dockerfile` thiếu `DOTNET_PROCESSOR_COUNT=1` và `DOTNET_TieredPGO=0`. |

---

### 1.2. Điểm Trưởng thành Nghiệp vụ Hiện tại: **`3.4 / 10`** — Chẩn đoán Thẳng thắn 8 Lỗ hổng Chết người

`MiniCSKH` hiện giống một **"bảo tàng lược đồ 302 bảng" được bọc lớp CRUD mỏng**, hơn là một hệ thống CSKH vận hành cấp doanh nghiệp. Tám điểm gãy nghiêm trọng nhất được chứng minh trực tiếp qua code:

#### Lỗ hổng 1 — Toàn bộ API Mở toang (0% RBAC Enforcement) & Đứt gãy Danh tính Người thao tác
1. **Không có bất kỳ `[Authorize]` nào trên 151 Controller**: Mọi endpoint từ `DELETE /api/v1/etickets/{id}?force=true` (`ApiEtTicketController.cs:276`), CRUD `SysUser`/`SysAccess`/`SysGroup`, sửa `MstSla`, đến `GET /api/v1/export/cskh.xlsx` (`ExportController.cs:13`) đều cho phép truy cập không cần xác thực hoặc không kiểm tra vai trò!
2. **Bảng phân quyền RBAC chỉ để trưng bày**: `SysAccess`, `SysObject`, `SysModule`, `SysGroup`, `SysAbilityViewEticket`, `SysAbilityViewCustomer`, `SysAbilityViewCall` có đầy đủ CRUD ở `SysAccessService.cs` & `SysUserGroupService.cs`, nhưng **không có bất kỳ middleware/filter nào đọc các bảng này để chặn hành vi hoặc lọc phạm vi dữ liệu**.
3. **Danh tính Audit bị giả mạo âm thầm (`"agent@cskh.vn"`)**: `ApiAuthController.cs:46` phát hành cookie mã hóa tên `cskh_user` qua `DataProtection`, nhưng `Program.cs:106` chỉ cấu hình `AddJwtBearer` mà **không đăng ký Cookie Authentication Handler** cho `cskh_user`. Do đó `HttpContext.User.Identity.Name` luôn `null` trên mọi request từ SPA -> `ApiEtTicketController.CurrentUser()` (`ApiEtTicketController.cs:16-17`) luôn rơi vào fallback `"agent@cskh.vn"`, và `ApiSkyCsController.cs:77` gán cứng `r.CurrentUserId ?? 1`. Toàn bộ vết `CreateBy`, `LUBy`, `CloseBy`, `LogLUBy` trong DB đều sai người thật!
4. **Mật khẩu mặc định & Quick-Login phơi bày**: `AuthSessionService.cs:121` mặc định `MINICSKH_ADMIN_PASSWORD ?? "123456"` và `LoginPage.jsx:101-105` gắn sẵn 3 nút đăng nhập 1 chạm kèm mật khẩu cứng ngay trên màn hình Login sản xuất.

#### Lỗ hổng 2 — Vòng đời eTicket Thiếu Máy trạng thái, Phê duyệt & Ngoại lệ (Pseudo-State Machine)
1. **Nhảy cóc và đảo ngược trạng thái tự do**: `EtTicketService.ChangeStatusAsync` (`EtTicketService.cs:623-667`) chỉ kiểm tra trạng thái có nằm trong mảng `ValidStatuses` (8 chuỗi) rồi gán thẳng `t.TicketStatus = st`. Hậu quả:
   - Có thể chuyển thẳng `NEW -> CLOSED` bỏ qua `PROCESSING` và `SOLVED`.
   - Có thể chuyển ngược `CLOSED -> NEW` hoặc `CANCEL -> SOLVED` mà không qua bước Reopen có lý do và không cần Quản lý duyệt.
   - `ChangeStatusAsync` **thậm chí bỏ sót guard khóa `CLOSED/CANCEL`** vốn có trong `UpdateAsync` (`EtTicketService.cs:501`).
2. **Đóng phiếu không cần bằng chứng / mã nguyên nhân**: Cho phép bấm `SOLVED` hoặc `CLOSED` trên phiếu rỗng chưa có bất kỳ trao đổi nào với khách, không có `ResolutionCode` (mã giải pháp), `RootCauseCode` (nguyên nhân gốc), không có phê duyệt Maker-Checker khi phiếu liên quan bồi hoàn tài chính/hủy hóa đơn/lệnh sửa chữa.
3. **Đứt gãy giữa eTicket V20 và Khảo sát CSAT**: `EtTicketService.ChangeStatusAsync` khi chuyển sang `SOLVED`/`CLOSED` **không tạo phiếu khảo sát** (`SurveyResponse` hay `EtTicketCpnSurvey`). Chỉ có hàm legacy `TicketService.ChangeStatusAsync` (`TicketService.cs:113`) tạo `SurveyResponse`!
4. **Hợp nhất/Tách phiếu thiếu khả năng Hoàn tác (Unmerge)**: `MergeAsync` (`EtTicketService.cs:984`) chuyển thẳng `m.TicketID = target.TicketID` và đóng vĩnh viễn phiếu nguồn mà không lưu `OriginalTicketID` -> nếu Agent gộp nhầm phiếu cùng khách hàng, không thể tách trả nguyên trạng tin nhắn/tệp về phiếu cũ.

#### Lỗ hổng 3 — Động cơ SLA Giả (Wall-Clock Thô) & Bỏ rơi Quy tắc Tự động Phân bổ / Nhắc việc
1. **Tính SLA sai bản chất nghiệp vụ**: `EtTicketService.ApplyStatusTimestamps` (`EtTicketService.cs:681`) và `CalcProcessTimeAsync` (`EtTicketService.cs:712`) tính `ProcessTime = (now - created).TotalMinutes`. Sai ở 4 điểm:
   - **Không trừ giờ nghỉ & ngày lễ**: Bảng `BizHour`, `MstSlaWorkingDay`, `MstSlaWorkDay` tồn tại trong DB nhưng không được `EtTicketService` đụng tới. Ticket tạo lúc 17:25 thứ Sáu, sáng thứ Hai 08:05 xử lý -> hệ thống báo tốn `3.760 phút` và phạt Breach SLA dù thực tế chỉ mất `10 phút` làm việc!
   - **Không tạm dừng đồng hồ khi `ONHOLD` / `PENDING`**: Khi chuyển `ONHOLD` (chờ khách cung cấp MST/ảnh lỗi) hoặc `PENDING` (chờ đối tác vận chuyển/ngân hàng), đồng hồ SLA vẫn chạy rầm rầm, đổ oan vi phạm lên Agent.
   - **Không đo `EveryResTime` (SLA phản hồi tiếp theo)**: Chỉ tính `FirstResTime` một lần duy nhất (`EtTicketService.cs:768`), khách nhắn lần 2, lần 3 bị bỏ quên 2 ngày cũng không bị tính vi phạm `EveryResTime`.
   - **Gán `SLAID` thủ công**: `EtTicketsPage.jsx:240` gán cứng `slaid: '1'`; `CreateByEuAsync` (`EtTicketService.cs:452`) lấy `Slas.OrderBy(s => s.Id).FirstOrDefaultAsync()`. Các bảng quy tắc điều kiện `MstSlaTicketType`, `MstSlaTicketCustomType`, `MstSlaCustomerGroupCn`, `ANDConditionDetails`, `ORConditionDetails` hoàn toàn bị bỏ không!
2. **Quy tắc Phân bổ & Nhắc việc chết lâm sàng**: `EstablishWorkflowService.cs` quản lý 4 bảng `MstEstablishAllocateETicket`, `SysUserAutoAssignTicket`, `MstEstablishRemindETicket`, `MstEstablishReceiveNotifyETicket` nhưng **không có bất kỳ dòng code nào ở `EtTicketService`, `TicketService` hay `BackgroundService` đọc chúng**. `CreateByEuAsync` dòng 451 lấy bừa `Agents.OrderBy(a => a.Id).FirstOrDefaultAsync()`, còn `PortalController.cs:67` gán cứng `"ha@cskh.vn"`!
3. **Không có `BackgroundService` giám sát tự động**: Có **0** worker chạy nền. Hệ thống không tự cảnh báo khi SLA đạt 75%/90%, không tự leo thang sang Supervisor/L2, không tự đóng ticket `SOLVED` sau 72h, không gửi nhắc việc `EtTicketRemindWork`.

#### Lỗ hổng 4 — Tổng đài ACD, CTI, Zalo OA, Email & WebRTC Chỉ là Mô phỏng Rời rạc
1. **CTI Screen-pop rơi về hệ thống Ticket cũ**: `CallsConversationsPage.jsx:77` gọi `/api/v1/cti/inbound-call` -> `TicketService.HandleInboundCallAsync` (`TicketService.cs:263`) tạo phiếu trong bảng **`Ticket` cũ** và **`CallLog` cũ**; với `EtTicket` V20 nó chỉ *tìm kiếm* xem có phiếu mở không (`EtTickets.Where(...)` dòng 294), nếu là khách mới gọi đến thì **KHÔNG tạo `EtTicket` mới** và **KHÔNG ghi vào `CallCall` / `CallCallBizRef`**!
2. **Hàng đợi tổng đài (`CcQueue`, `CcqAgent`, `CcqMember`, `CcqNumber`) là vỏ trống**: Không có trạng thái sẵn sàng của Agent (`READY / BUSY / ACW / BREAK`), không có thuật toán điều phối `Strategy` (`RINGALL`, `FEWESTCALLS`, `LEASTRECENT`, `RRMEMORY`), không có Sticky Agent (`AgentPriorityDays`), không có Auto-Ticket cho cuộc gọi nhỡ (`FlagAllMissedCall`).
3. **Gửi Zalo ZNS & Email Batch không gửi thật và thiếu kiểm soát Spam**:
   - `CpnSurveyZaloService.ApproveAndSendZaloCampaignAsync` (`CpnSurveyZaloService.cs:555-573`) chỉ kiểm tra `VnPhoneRegex().IsMatch(d.CustomerPhone)` rồi tự điền `FlagSentSuccess = true`, `TrackingId = TRK_...` — **0 HTTP call tới Zalo API, 0 trừ quota, 0 kiểm DNC/giờ cấm**.
   - `EmailBatchService.SendBatchAsync` (`EmailBatchService.cs:133-149`) đổi thẳng `item.Status = "SENT"` — **0 SMTP/API call, 0 merge template, 0 xử lý bounce/unsubscribe**.
   - `ZaloWhEvent` & `WhCallSupplierLog` & `WhMailSupplierLog` lưu log thụ động, không kiểm chữ ký HMAC, không đẩy tin nhắn vào `Conversation` hay mở lại `EtTicket` đang chờ khách.
4. **WebRTC (`MeetingRoomPage.jsx` & `WebRtcSignalingHub.cs`)**: Dùng `ConcurrentDictionary` trong RAM đơn node (mất phòng khi restart), không có TURN server cho mạng doanh nghiệp sau NAT/Firewall, không có mã PIN bảo vệ phòng, không lưu CDR (`CallCall`) hay link gắn sang `EtTicket`.

#### Lỗ hổng 5 — Hồ sơ Khách hàng 360° & Dữ liệu Master Phân mảnh Nghiêm trọng
1. **Khách hàng 360° thiếu 70+ trường cốt lõi & mất 5 chiều dữ liệu**: `CustomersPage.jsx` thao tác trên `MstCustomer` (chỉ có `CustomerCode, CustomerName, Phone, Email, Address, Status`), tách rời hoàn toàn khỏi `MstCustomerV20` (có `MST`, `GovIDCardNo`, `CustomerType`, `CustomerGrpCode`, `CustomerSourceCode`, `Province/District/Ward`, `BankAccountNo`, `UserCodeOwner`, `FlagDealer/Supplier/EndUser`...). `Get360Async` (`MstCustomerService.cs:139`) không nạp `CarCar`, `SerRo`, `PrdProductId`, `PmtPaymentOrder`, `CpnCampaignCustomer`, `ZaloChatMessage`.
2. **Vi phạm chuẩn Master UI tại `GenericModulePage.jsx`**:
   - Dòng 68 cắt bớt cột bằng `keys.slice(0, 8)` -> mất hàng loạt cột nghiệp vụ quan trọng trên các màn hình nhiều cột (`MstCustomerV20`, `MstSla`, `CcQueue`, `PrdProductId`, `PmtPaymentOrder`, `SysUser`).
   - Dòng 186 cố định `pageSize={15}` -> thiếu chọn `15 / 25 / 50` dòng/trang.
   - Dòng 107 **chỉ có nút `Xuất CSV`, thiếu hoàn toàn `Xuất Excel (.xlsx)` & `In / Tải PDF`**.
   - Trong `catalogRegistry.js`: có **42 phân hệ chỉ có `<= 3` trường**, **7 phân hệ có `0` trường** (`mst-sys-config`, `customer-dynamic-field`, `image-private-config`, `notify-integration-map-user-notify`, `seq-common`, `seq-msg-id`, `sys-ability-view-call`), **75/210 phân hệ không cho sửa (`canEdit: false`)**, và **0 ràng buộc FK thực** trong `AppDbContext.cs` cho toàn bộ cụm SkyCS (`AppDbContext.cs:419`).

#### Lỗ hổng 6 — Báo cáo Quản trị & BI là "Báo cáo Chết" (Static Snapshots + Raw JSON)
1. **Trang chủ Báo cáo in JSON thô**: `ReportsHubPage.jsx:161-163` kết xuất báo cáo tổng hợp `kpi-sla` bằng `<pre>{JSON.stringify(kpi, null, 2)}</pre>`.
2. **Toàn bộ 34 báo cáo trong `REPORTS_CATALOG` không phản ánh vận hành thực tế**: `EticketSlaReportService.cs`, `CallCampaignReportService.cs`, `ExtendedAnalyticsRptService.cs`, `CampaignCreditRptExtService.cs` chỉ đọc/chèn dữ liệu tĩnh từ các bảng `Rpt_*` (`RptEtTicketSynthesis`, `RptEtTicketKpiAgent`, `RptMissedCall`, v.v.). Nếu Agent đóng 100 ticket hoặc nhỡ 20 cuộc gọi hôm nay, **34 báo cáo này hoàn toàn không thay đổi**!
3. **Thiếu 100% Báo cáo Tài chính – Vận hành – Tuân thủ**: Chưa có Cost-per-Ticket, SLA Credit/Penalty Exposure, Doanh thu RO/Bảo hành từ CSKH, NPS & Detractor Recovery, FCR, ACD Service Level 80/20, Backlog Aging Matrix, Audit PII.

#### Lỗ hổng 7 — Chưa Tuân thủ Kiến trúc Pure React SPA & Nguy cơ OOM trên Render Free
1. **Còn tồn tại 98 Razor `.cshtml` và 79 MVC Controller**: Vi phạm tuyệt đối nguyên tắc 100% Pure React SPA; thậm chí `App.jsx` vẫn dẫn link trực tiếp sang `/Portal` (Razor) và `/Call/WebRtc` (Razor).
2. **Dùng `QuestPDF` thay vì `PdfSharpCore`**: `CskhExportService.cs:6` nạp `QuestPDF` (phụ thuộc `libSkiaSharp` unmanaged memory), dễ gây container crash OOM `502/503` trên Render Free 512MB khi in PDF nhiều luồng liên tiếp.
3. **Thiếu `UseForwardedHeaders` & tồn dư CSS prefix cũ**: 86 dòng trong `App.jsx` & `styles.css` vẫn dùng tên class tiền tố legacy.

#### Lỗ hổng 8 — Khoảng trống Tuân thủ Pháp luật Việt Nam 2026
1. **Luật Bảo vệ Dữ liệu Cá nhân (hiệu lực 2026) & NĐ 13/2023/NĐ-CP**: Phơi trần `GovIDCardNo` / `IdentityPaper`, `AccountNumber`, `CustomerPhoneNo` không che giấu; không có `CustomerConsentLog`; không có luồng DSR (xem/xuất/ẩn danh dữ liệu theo yêu cầu trong 72h); không có `SysPiiAuditLog` ghi ai đã xem hoặc xuất Excel/PDF thông tin khách hàng.
2. **Nghị định 91/2020/NĐ-CP**: Không có danh sách Do-Not-Call (`MstDncBlacklist`), không chặn gửi tin Zalo/Email/Call ngoài khung giờ 07:00–22:00.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END ENTERPRISE FLOWS)

### 2.1. Sơ đồ Luồng Vận hành Hợp nhất End-to-End (`flowchart TD`)

```mermaid
flowchart TD
    IN["1. Tiếp nhận Đa kênh: Hotline CTI, WebRTC Video, Zalo OA, Email, Portal SPA"] --> SEC["2. Xác thực & Chuẩn hóa: HMAC Webhook / Idempotency / Rate Limit"]
    SEC --> ID{"3. Định danh Khách hàng 360"}
    ID -- "Đã có hồ sơ" --> C360["Nạp MstCustomerV20 + Tài sản CarCar / PrdProductId + Lịch sử RO & Thanh toán"]
    ID -- "Khách mới" --> CNEW["Tạo MstCustomerV20 + Ghi Consent mặc định (NĐ 13/2023)"]
    CNEW --> C360

    C360 --> ROUTE{"4. Phân luồng Kênh"}
    ROUTE -- "Thoại Inbound" --> ACD["ACD Queue Engine: Sticky Agent -> Strategy (CcQueue) -> Agent READY"]
    ACD -- "Nhấc máy" --> POP["CTI Screen-pop + Ghi CDR CallCall + Liên kết/Tạo eTicket"]
    ACD -- "Nhỡ / Bỏ cuộc" --> MISS["Auto-Ticket MISSED_CALL + Hẹn Callback SLA 15 phút"]

    ROUTE -- "Zalo / Email / Chat / Portal" --> CONV["Hội thoại Conversation + Sinh hoặc Nối eTicket V20"]
    POP --> ENGINE["5. Động cơ Tự động: MapTicketTypeDept + AllocateEven + Gắn MstSla + Lịch Nghỉ lễ"]
    MISS --> ENGINE
    CONV --> ENGINE

    ENGINE --> ST_OPEN["Trạng thái: NEW -> ASSIGNED -> PROCESSING"]
    ST_OPEN --> HOLD{"6. Tạm dừng / Chuyển cấp / Duyệt?"}
    HOLD -- "Chờ Khách hoặc Đối tác" --> ST_HOLD["ONHOLD_CUSTOMER / ONHOLD_3RD (Pause đồng hồ SLA + Nhắc tự động)"]
    ST_HOLD -- "Khách phản hồi qua Webhook" --> ST_OPEN
    HOLD -- "Vượt cấp L2 hoặc Bồi hoàn / Hủy" --> ST_APP["ESCALATED_L2 / PENDING_APPROVAL (Maker-Checker)"]
    ST_APP -- "Từ chối duyệt" --> ST_OPEN
    ST_APP -- "Đã duyệt Tài chính / Kỹ thuật" --> CROSS["Liên thông SerRo (Sửa chữa) / PmtPaymentOrder (Thu-Chi/Hoàn tiền)"]
    CROSS --> ST_OPEN

    ST_OPEN -- "Worker 60s quét mốc SLA" --> SLA_MON["Mốc 75% Cảnh báo | Mốc 90% Auto-Escalate | Mốc 100% Vi phạm & Sổ Phạt"]
    SLA_MON --> ST_OPEN

    ST_OPEN -- "Nhập ResolutionCode + RootCause" --> ST_SOLVED["SOLVED (Kích hoạt Auto-Close 72h + Gửi Khảo sát CSAT / NPS)"]
    ST_SOLVED -- "Khách khiếu nại lại" --> ST_REOPEN["REOPENED (Reset SLA khẩn 50% + Ghi nhận FCR=false)"]
    ST_REOPEN --> ST_OPEN
    ST_SOLVED -- "Khách xác nhận / Hết 72h" --> ST_CLOSED["CLOSED (Khóa bất biến + Chốt sổ KPI & Cost-per-Ticket)"]

    ST_SOLVED --> FB{"7. Kết quả CSAT / NPS?"}
    FB -- "1-2 Sao hoặc NPS 0-6 (Detractor)" --> RECOV["Detractor Recovery: Tự sinh Ticket Khiếu nại URGENT (SLA 2h) cho Supervisor"]
    FB -- "4-5 Sao hoặc NPS 9-10 (Promoter)" --> BI["Cập nhật Realtime BI Dashboard & KPI Chuyên viên"]
```

---

### 2.2. Máy Trạng thái & Quy tắc Chuyển đổi eTicket V20 (State Machine Specification)

Mọi thay đổi trạng thái qua API (`PATCH /api/v1/etickets/{id}/transition`) bắt buộc đi qua `IEtTicketStateMachine`. Không cho phép `PUT` trực tiếp ghi đè cột `TicketStatus`.

| Trạng thái hiện tại | Trạng thái đích hợp lệ | Vai trò thực hiện | Guard & Dữ liệu bắt buộc | Side-effects (Đồng hồ SLA, Thông báo, Tích hợp) |
| --- | --- | --- | --- | --- |
| `NEW` | `ASSIGNED` | System / Supervisor / Agent (Claim) | Có `DepartmentCode` và `AgentCode` hợp lệ đang `FlagActive='1'`. | Ghi `EtTicketSlaLedger(START)`, tính `FirstResponseDueUtc` & `ResolutionDueUtc` theo lịch làm việc `MstSlaWorkingDay`. |
| `NEW` | `CANCELLED` | Supervisor / Admin | Bắt buộc `CancelReasonCode` (`SPAM` / `DUPLICATE` / `TEST`). Nếu khác `SPAM` cần ghi `ApproverCode`. | Dừng mọi đồng hồ SLA, đánh dấu `ExcludeFromKpi = true` nếu là `SPAM`. |
| `ASSIGNED` | `PROCESSING` | PIC Agent / Specialist L2 | Phải có bản ghi tiếp nhận hoặc phản hồi đầu tiên. | Nếu có phản hồi công khai (`IsPublicToCustomer=true`), chốt `FirstResTime` (tính theo phút làm việc) và kiểm tra đạt/vượt `FirstResTime`. |
| `PROCESSING` | `ONHOLD_CUSTOMER` | PIC Agent / Specialist L2 | Phải gửi kèm tối thiểu 1 tin nhắn công khai hỏi khách + nhập `ResumeExpectedAt`. | Ghi `EtTicketSlaLedger(PAUSE)` -> lưu `SlaPauseStartedUtc`. Đặt lịch nhắc KH sau 24h và 48h. |
| `PROCESSING` | `ONHOLD_3RD` | PIC Agent / Specialist L2 | Chọn `ThirdPartyRefCode` (Hãng/Vận chuyển/Ngân hàng/RO `SerRo`) + `ResumeExpectedAt`. | Ghi `EtTicketSlaLedger(PAUSE)`, mở `Work` theo dõi đối tác có hạn riêng. |
| `ONHOLD_CUSTOMER` / `ONHOLD_3RD` | `PROCESSING` | System (Webhook) / Agent | Khi có tin nhắn đến mới hoặc cập nhật từ `SerRo`. | Ghi `EtTicketSlaLedger(RESUME)`, cộng `PausedMinutes` vào `SlaPausedMinutes` và **tịnh tiến `ResolutionDueUtc`**. |
| `ONHOLD_CUSTOMER` | `CLOSED` | System (`AutoCloseWorker`) | Quá 72 giờ làm việc sau 2 lần nhắc khách không phản hồi. | Ghi `CloseBy = SYSTEM_NO_RESPONSE`, đóng hội thoại liên quan. |
| `PROCESSING` | `ESCALATED_L2` | PIC Agent / System (90% SLA) | Chọn `EscalationReasonCode` + `TargetDepartmentCode` cấp L2. | Tăng `EscalationLevel`, ghi `*Previous`, lưu `TransferCount++`, gửi thông báo cho Trưởng nhóm L2 & `MstEstablishReceiveNotifyETicket`. |
| `PROCESSING` / `ESCALATED_L2` | `PENDING_APPROVAL` | Agent / L2 / Supervisor | Khi tạo yêu cầu bồi hoàn SLA (`CompensationAmountVnd > 0`), hủy hóa đơn, hoàn tiền RO, hoặc xin hủy phiếu đã xử lý dở. | Tạo bản ghi `EtTicketApprovals(PENDING)`, tạm dừng đồng hồ xử lý Agent, kích hoạt SLA duyệt của `Finance_CS` / `CS_Director`. |
| `PENDING_APPROVAL` | `PROCESSING` / `SOLVED` | `Supervisor` / `Finance_CS` / `CS_Director` | Bắt buộc `Creator != Approver`. Nếu duyệt chi > 0 -> sinh `PmtPaymentOrder(APPROVED)`. Nếu từ chối -> bắt buộc `ApproverNote`. | Nối lại đồng hồ SLA cho Agent hoàn tất thông báo kết quả tới khách. |
| `PROCESSING` / `ESCALATED_L2` | `SOLVED` | PIC Agent / L2 | Bắt buộc `ResolutionCode` + `RootCauseCode` + tối thiểu 1 phản hồi xử lý cho khách + tệp biên bản (nếu loại `WARRANTY`/`COMPLAINT`). | Chốt `ProcessTime` thực tế (trừ giờ nghỉ & thời gian Pause), tự động sinh link khảo sát CSAT/NPS (`/survey/:token`) gửi qua ZNS/Email, đặt mốc `AutoCloseAt = +72h` làm việc. |
| `SOLVED` | `REOPENED` | Khách hàng (Portal/Zalo) / Agent / Supervisor | Trong vòng 72h (hoặc theo chính sách) nếu KH phản hồi chưa thỏa mãn. | Tăng `ReopenCount++`, đặt `FirstContactResolved = false`, cấp lại SLA khẩn = 50% `ResolutionTime` chuẩn. |
| `SOLVED` | `CLOSED` | System (Auto-Close 72h) / Khách xác nhận | Hết thời gian chờ hoặc khách bấm "Xác nhận đã xong". | Chốt bất biến ticket, ghi `RptDailySnapshots` delta (Chi phí + KPI). |
| `CLOSED` / `CANCELLED` | `REOPENED` | **Chỉ Supervisor / CS_Director / Admin** | Phải qua `EtTicketApprovals(REOPEN_CLOSED)` có lý do mở lại bắt buộc (`ReopenReason`). | Mọi thao tác sửa/xóa trực tiếp khác trên `CLOSED`/`CANCELLED` đều trả `409 Conflict`. |

---

### 2.3. Chi tiết các Luồng Liên thông Nghiệp vụ Khác

#### Luồng 2: ACD Queue & CTI Screen-pop -> Auto-Ticket Hợp nhất
1. **Quản lý Trạng thái Trực (Agent Presence State Machine)**:
   - `OFFLINE` -> `READY` (đăng nhập ca & mở Softphone/WebRTC) -> `RINGING` (hàng đợi `CcQueue` đổ chuông tối đa `AgentTimeout` giây) -> `INCALL` (đang đàm thoại) -> `ACW_WRAPUP` (After-Call Work 45 giây để gắn Tag/Outcome/eTicket) -> tự động về `READY` hoặc chuyển `BREAK` (có `BreakReason`: Nghỉ trưa / Đào tạo / Họp).
2. **Thuật toán Định tuyến Cuộc gọi (`CcQueue.Strategy`)**:
   - Bước 1 (**Customer Lookup**): Tra `MstCustomerPhone` -> `MstCustomerV20` trong `50ms`. Nếu VIP (`CustomerGrpCode = VIP/DIAMOND`), đẩy vào hàng đợi ưu tiên `InWorkPriorityLevel` cao nhất.
   - Bước 2 (**Sticky Agent Check**): Nếu `AgentPriorityDays > 0` và khách có `EtTicket` đang mở hoặc cuộc gọi trong N ngày gần đây với Agent X đang `READY`, định tuyến ưu tiên cho Agent X trước `AgentTimeout`.
   - Bước 3 (**Strategy Dispatch**): Không có Sticky -> chọn trong `CcqMember` đang `READY` theo cấu hình `Strategy` (`FEWESTCALLS`: ít cuộc nhất trong ca; `LEASTRECENT`: rảnh lâu nhất; `RRMEMORY`: xoay vòng có nhớ vị trí; `RINGALL`: rung đồng loạt).
   - Bước 4 (**Overflow & Missed Call Recovery**): Hết `TotalTimeout` chưa ai nhấc -> chuyển `FailOverDest` (Queue dự phòng hoặc Lời nhắn thoại). Nếu cuộc gọi rớt (`ABANDONED` > 5 giây) -> tự sinh **eTicket `MISSED_CALL`** gán Agent theo `MstEstablishAllocateETicket(FlagAllMissedCall)` với hạn gọi lại **15 phút**.
3. **Thống nhất CDR & Ticket**: Mọi cuộc gọi Inbound/Outbound/WebRTC Video đều ghi 1 bản ghi chuẩn vào `CallCall` + liên kết `CallCallBizRef` sang **`EtTicket.TicketID`** (ngừng tạo bản ghi vào bảng `Ticket` & `CallLog` cũ).

#### Luồng 3: Chiến dịch Outbound, Zalo OA/ZNS, Email Batch & Cứu hộ Khách hàng (Detractor Recovery)
1. **Vòng đời Chiến dịch (`CpnCampaign` / `CpnZaloCampaign` / `EmailBatchSendEmail`)**:
   `DRAFT` -> `PENDING_APPROVAL` (kiểm tra danh sách, mẫu ZNS được duyệt bởi Zalo, chi phí dự kiến) -> `APPROVED` -> `SCHEDULED` -> `RUNNING` <-> `PAUSED` -> `COMPLETED` / `CANCELLED`.
2. **Pre-Dispatch Compliance Gate (Bắt buộc trước mọi tin gửi đi)**:
   - Kiểm tra `MstDncBlacklist` (từ chối nhận tin/cuộc gọi).
   - Kiểm tra `CustomerConsentLog` (có đồng ý nhận tin CSKH/Marketing không).
   - Kiểm tra **Giờ cấm NĐ 91/2020 (22:00 – 07:00 giờ VN)**: Nếu rơi vào giờ cấm, tự động hoãn sang 07:05 sáng hôm sau (trừ tin OTP/cảnh báo sự cố giao dịch).
   - Kiểm tra **Frequency Capping**: Không gửi quá 1 tin khảo sát / khách trong 72h để tránh spam.
3. **Closed-Loop Survey & Detractor Recovery**:
   - Khách chấm điểm qua Link công khai React SPA (`/survey/:token`), Zalo ZNS hoặc IVR.
   - Hệ thống tự động lưu vào `EtTicketCpnSurvey` + cập nhật điểm hài lòng trên `CpnSurveyTicket` & `EtTicket`.
   - **Nếu điểm CSAT `1–2★` hoặc NPS `0–6` (Detractor)**: Hệ thống tự động sinh **eTicket `COMPLAINT` (`Priority = URGENT`, `SLA = 120 phút`)** mang mã `REC-{TicketID}`, gắn tên Agent xử lý trước đó để **Supervisor** gọi điện xin lỗi và xử lý triệt để; sau khi đóng ticket cứu hộ, gửi khảo sát tái đánh giá để đo **Detractor Recovery Rate**.

#### Luồng 4: Liên thông Hậu mãi Bảo hành (`PrdProductId` / `CarCar`), Lệnh Sửa chữa (`SerRo`) & Tài chính (`PmtPaymentOrder`)
1. Khi tiếp nhận `EtTicket` thuộc nhóm `WARRANTY` / `INCIDENT` / `BILLING`, Agent tra cứu trực tiếp trên Drawer 360°:
   - **Tài sản/Xe**: Kiểm tra số Serial `PrdProductId.ProductID` hoặc Biển số/VIN `CarCar.PlateNo`, xác minh tự động `WarrantyExpiredDate >= Today`.
   - **Khởi tạo Lệnh Sửa chữa (`SerRo`)**: Bấm "Tạo Lệnh Dịch vụ (RO)" ngay từ `EtTicket`, chọn phụ tùng (`SerRoProductPart`) và công thợ (`SerRoProductService`), hệ thống tự tính thành tiền + thuế VAT (`MstVatRate`) và giữ ticket ở trạng thái `ONHOLD_3RD` (`ThirdPartyRefCode = RONoSys`) cho đến khi RO hoàn thành.
   - **Thu phí / Bồi hoàn SLA (`PmtPaymentOrder`)**: Nếu phát sinh thu phí ngoài bảo hành hoặc chi bồi hoàn vi phạm SLA -> tạo `PmtPaymentOrder` (`DRAFT` -> `PENDING_APPROVAL` -> `APPROVED` -> `PAID` / `VOIDED`). Nếu hủy lệnh đã thu tiền, bắt buộc tạo lệnh hoàn tiền đối ứng (`REVERSAL`), cấm xóa/sửa trực tiếp số tiền cũ.

#### Luồng 5: Cổng Tự phục vụ Khách hàng (100% Pure React SPA `/portal` thay thế Razor `.cshtml`)
- Loại bỏ hoàn toàn `Views/Portal/*.cshtml` và `Views/Call/WebRtc.cshtml`.
- Tạo 4 route công khai trong `clientapp/src/App.jsx` (không cần đăng nhập Agent, bảo vệ bằng Rate Limit + Turnstile/OTP SĐT khi tra cứu lịch sử):
  1. `/portal`: Trang chủ Cổng Hỗ trợ (Tìm kiếm Tri thức KB đa danh mục theo `KbPostShareType = PUBLIC_PORTAL`, đánh giá bài viết Hữu ích/Chưa hữu ích).
  2. `/portal/new-ticket`: Form gửi yêu cầu hỗ trợ tự phục vụ, tự gắn `MapTicketTypeDepartment` + `MstEstablishAllocateETicket` + `MstSla`, trả về mã `ET...` + Link theo dõi.
  3. `/portal/track`: Tra cứu tiến độ phiếu theo `TicketID` + xác thực 4 số cuối SĐT/OTP, cho phép khách phản hồi bổ sung thông tin (tự mở lại `ONHOLD_CUSTOMER -> PROCESSING`) hoặc bấm "Xác nhận đã giải quyết" (`SOLVED -> CLOSED`).
  4. `/survey/:token`: Trang đánh giá CSAT/NPS trực quan (1–5 sao, NPS 0–10, bộ câu hỏi từ `StSurveyQuestions`).

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1, CRUD, PHÂN TRANG 15/25/50, EXCEL/PDF)

### 3.1. Nâng cấp Bắt buộc cho Nền tảng `GenericModulePage.jsx` & Thanh công cụ Toàn hệ thống
Khắc phục triệt để các lỗi đang tồn tại trong `clientapp/src/pages/GenericModulePage.jsx` (`slice(0,8)`, `pageSize=15` cố định, chỉ xuất CSV):
1. **Đầy đủ 100% cột 1:1**: Gỡ bỏ `keys.slice(0, 8)`. Hiển thị mặc định toàn bộ cột nghiệp vụ thật của bảng (cột khóa ghim trái, bảng cuộn ngang mượt, kèm nút **Cấu hình cột hiển thị** lưu vào `ConfigViewETColumn`).
2. **Phân trang chuẩn `15 / 25 / 50` dòng/trang**: Thêm bộ chọn `<select>` `15 | 25 | 50` trên `Pager` tại `UiKit.jsx` cho toàn bộ 10 trang chính + 210 màn Master + 35 màn Báo cáo, hiển thị `Trang X / Y · Tổng N bản ghi`.
3. **Xuất Excel (`.xlsx`) & In / Tải PDF (`.pdf`) trên MỌI màn hình**:
   - Đảm bảo nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** luôn hiện ở thanh công cụ đầu trang chủ (`App.jsx` subbar + `DashboardPage.jsx`) **VÀ** ngay trên toolbar của `GenericModulePage.jsx`, `EticketsPage.jsx`, `CustomersPage.jsx`, `CallsConversationsPage.jsx`, `CampaignsSurveysPage.jsx`, `KbCenterPage.jsx`, `ReportsHubPage.jsx`.
   - Backend PDF chuyển 100% sang **`PdfSharpCore`** dùng font **`DejaVu Sans`** (`Dockerfile` cài `fonts-dejavu-core`) để xuất chuẩn tiếng Việt và `0 MB` native heap.
4. **Hoàn thiện 42 Module Mỏng (`<= 3` trường) & 7 Module Rỗng (`0` trường) trong `catalogRegistry.js`**: Không để bất kỳ màn hình nào chỉ có 0–3 cột `Mã / Tên / Trạng thái`.

### 3.2. Danh sách Các Màn hình Master Data Cốt lõi Bắt buộc (Full 1:1 Columns + FKs + CRUD)

| Mã | Tên Màn hình Master (Vị trí Sidebar) | Thực thể DB & FK liên kết | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1) | CRUD / Validate / Khóa bảo vệ |
| --- | --- | --- | --- | --- |
| **M01** | **Khách hàng 360° V20 & Định danh Đa kênh** *(3. Khách hàng & Liên hệ)* | `MstCustomerV20`, `MstCustomerPhone`, `MstCustomerEmail`, `MstCustomerGovId`, `MstCustomerContact`, `CustomerConsentLogs` · FK: `MstCustomerGroup`, `MstCustomerType`, `MstCustomerSource`, `MstProvince/District/Ward/Area`, `MstGovIdType`, `SysUser` | `CustomerCodeSys`, `CustomerCode`, `CustomerName`, `CustomerNameEN`, `CustomerType`, `CustomerGrpCode`, `CustomerSourceCode`, `CustomerPhoneNo`, `CustomerMobilePhone`, `CustomerEmail`, `CustomerGender`, `CustomerDateOfBirth`, `ProvinceCode`, `DistrictCode`, `WardCode`, `AreaCode`, `CustomerAddress`, `GovIDType`, `GovIDCardNo` (masked), `GovIDCardDate`, `GovIDCardPlace`, `MST`/`TaxCode`, `BankCode`, `BankName`, `BankAccountNo` (masked), `RepresentName`, `RepresentPosition`, `UserCodeOwner`, `InvoiceOrgName`, `InvoiceEmailSend`, `FlagDealer/Supplier/EndUser/Shipper/Bank/Insurance`, `FlagActive`. | CRUD đầy đủ + Tab con Đa SĐT/Email/Liên hệ/Consent + Import `.xlsx` kiểm tra trùng SĐT/MST + Chặn xóa nếu đã có `EtTicket`/`SerRo`/`PmtPaymentOrder` (chỉ cho Ngưng hoạt động hoặc Anonymize DSR). |
| **M02** | **Chính sách SLA, Lịch làm việc & Ngày lễ** *(2. eTicket, SLA & Quy trình)* | `MstSla`, `MstSlaTicketType`, `MstSlaTicketCustomType`, `MstSlaCustomerGroupCn`, `MstSlaWorkingDay`, `MstSlaHolidays` · FK: `MstTicketType`, `MstCustomerGroup`, `BizHour` | `SLAID`, `SLALevel`, `SLADesc`, `FirstResTime` (phút), `EveryResTime` (phút), `ResolutionTime` (phút), `WarningThresholdPct` (75%), `EscalateThresholdPct` (90%), `PenaltyRatePerHourVnd`, `AutoCloseAfterSolvedHours`, `FlagAllTicketType`, `FlagAllTicketCustomType`, `FlagAllCustomerCN/DN`, `ANDConditionDetails`, `ORConditionDetails`, `SLAStatus`. Tab con: Loại Ticket, Nhóm KH, Khung giờ T2–CN (`WorkingDTimeFrom/To`), Lịch nghỉ lễ VN. | CRUD Master-Detail + Ràng buộc `FirstResTime <= EveryResTime <= ResolutionTime` + Công cụ "Mô phỏng tính Deadline" kiểm thử ngay trên UI + Chặn xóa nếu `DTimeUsed` đã phát sinh. |
| **M03** | **Quy tắc Phân bổ Tự động & Cảnh báo / Leo thang eTicket** *(2. eTicket, SLA & Quy trình)* | `MstEstablishAllocateETicket`, `SysUserAutoAssignTicket`, `MapTicketTypeDepartment`, `MstEstablishRemindETicket`, `MstEstablishReceiveNotifyETicket` · FK: `MstDepartment`, `MstTicketType`, `SysUser` | `AllocateETCode`, `DepartmentCode`, `TicketType`, `TicketPriority`, `AllocationMode` (`ROUND_ROBIN/LEAST_LOADED/FIXED/SKILL`), `FlagAllocateEven`, `FlagAssignAgent`, `AgentCode`, `FlagAllMissedCall`, `MaxConcurrentTickets`, `EscalateToDeptCode`, `EscalateToAgentCode`, `FlagNotifySystem/Email/SMS/Zalo`, `SubFormCodeEmail/SMS/Zalo`, `FlagActive`, `Remark`. | CRUD Master-Detail (chọn nhiều Agent vào pool auto-assign, cấu hình template nhắc việc) + Validate tồn tại phòng ban/Agent active + Export Excel/PDF. |
| **M04** | **Phân loại Ticket, Mã Giải pháp, Nguyên nhân & Ma trận Trạng thái** *(2. eTicket & 12. Danh mục)* | `MstTicketType`, `MstTicketCustomType`, `MstTicketTypeMapCustom`, `MstTicketStatus`, `MstTicketPriority`, `MstTicketSource`, `MstTicketResolutionCodes` · FK: `MstDepartment`, `MstSla` | `TicketType`, `TicketTypeName`, `CustomerTicketTypeName`, `AgentTicketTypeName`, `DefaultDepartmentCode`, `DefaultSLAID`, `TicketCustomType`, `TicketStatus`, `StatusCategory`, `AllowedNextStatuses`, `TicketPriority`, `PriorityWeight`, `ColorHex`, `ResolutionCode`, `ResolutionName`, `RequireRootCause`, `RequireAttachment`, `FlagActive`. | CRUD đầy đủ + Không cho xóa Trạng thái/Loại đang gắn trên `EtTicket` + Export Excel/PDF. |
| **M05** | **Tổng đài ACD, Hàng đợi (`CcQueue`), Agent Extension & Đầu số** *(5. Tổng đài & Âm thanh)* | `CcQueue`, `CcqAgent`, `CcqMember`, `CcqNumber`, `OrgCallConfig`, `MstChannelCall` · FK: `Team`, `SysUser`, `CcqNumber` | `QueueId`, `Alias`, `Description`, `CalloutNumber`, `Strategy` (`RINGALL/FEWESTCALLS/LEASTRECENT/RRMEMORY`), `TotalTimeout`, `AgentTimeout`, `AgentPriorityDays`, `InWorkPriorityLevel`, `JoinEmpty`, `FailOverDest`, `AudioMOH`, `AudioBusy`, `WebhookUrl`, `IsActive`, `IsPublic`. Tab con `CcqMember`: `AgentId`, `ExtId`, `ExtIdMobile`, `AllowCallout`, `PresenceStatus`, `Penalty`, `MaxWrapUpSec`. | CRUD + Kiểm tra trùng `ExtId` & `NumberId` + Trạng thái live hàng đợi + Export Excel/PDF. |
| **M06** | **Kênh Tương tác Đa kênh, Zalo OA, ZNS Template, Email SMTP & Webhook** *(4. OmniChannel & 11. Tích hợp)* | `MstOa`, `ZaloOaConfig`, `ZaloTemplateDtlRec`, `MstChannelEmailConfig`, `MstChannelSms`, `MstReceptionChannel`, `MstContactChannel`, `MstSubmissionFormMessage`, `MstSubmissionFormZns` | `OAID`/`ZaloId`, `OAName`, `AccessToken` (masked), `WebhookSecret` (masked), `SmtpHost/Port/UseSsl/FromEmail`, `SmsProviderCode/BrandName`, `TemplateId`, `TemplateName`, `TemplateTag`, `ListParamsJson`, `Price`, `ApplyTemplateQuota`, `Timeout`, `Status`, `IsActive`. | CRUD + Nút "Kiểm tra kết nối" + Che bí mật `AccessToken`/`Secret` khi đọc về UI + Validate JSON tham số ZNS. |
| **M07** | **Nhân sự, Nhóm Quyền, Ma trận Chức năng (`SysAccess`) & Phạm vi Dữ liệu** *(9. Hệ thống & Phân quyền)* | `SysUser`, `SysGroup`, `SysUserInGroup`, `SysModule`, `SysObject`, `SysAccess`, `SysAbilityViewEticket`, `SysAbilityViewCustomer`, `SysAbilityViewCall`, `SysUserCks` · FK: `MstDepartment`, `CcqAgent` | `UserCode`, `UserName`, `EMail`, `PhoneNo`, `DepartmentCode`, `Position`, `AgentTier`, `ExtId`, `FlagSysAdmin`, `FlagDLAdmin`, `FlagNNTAdmin`, `FlagActive`. Bảng ma trận quyền: `GroupCode`, `ObjectCode`, `CanView`, `CanCreate`, `CanUpdate`, `CanDelete`, `CanExport`, `CanApprove`, `CanUnmaskPii`, `DataScope` (`OWN/TEAM/DEPT/ALL`), `ViewCallScope`, `ViewTicketScope`. | CRUD + Đổi mật khẩu PBKDF2 / Khóa tài khoản ngay lập tức + Chống tự xóa tài khoản Admin cuối cùng + Ghi Audit Log mỗi lần đổi quyền. |
| **M08** | **Sản phẩm, Serial Bảo hành, Hồ sơ Xe (`CarCar`) & Đại lý / Phụ tùng** *(7. Sản phẩm, Xe & RO)* | `MstProductGroup`, `MstSpec`, `MstSpecPrice`, `PrdProductId`, `PrdBom`, `CarCar`, `MstDealer`, `MstBrand`, `MstModel`, `MstUnit` · FK: `MstCustomerV20`, `MstVatRate` | `SpecCode`, `SpecName`, `BrandCode`, `ModelCode`, `UnitCode`, `UPBuy`, `UPSell`, `VATRateCode`, `WarrantyDuration`, `ProductID` (Serial), `LOTNo`, `BuyDate`, `WarrantyStartDate`, `WarrantyExpiredDate`, `Buyer` (FK `CustomerCodeSys`), `PlateNoSys`, `PlateNo`, `VIN`, `EngineNo`, `ColorName`, `WarrantyDate`, `DealerCode`, `FlagActive`. | CRUD đầy đủ + Tự động tính `WarrantyExpiredDate = WarrantyStartDate + WarrantyDuration` + Import Excel hàng loạt + Export Excel/PDF. |
| **M09** | **Kho Tri thức (KB), Danh mục & Phê duyệt Xuất bản** *(6. Tri thức & Tin tức)* | `KbCategory`, `KbPost`, `KbPostCategory`, `KbPostShareType`, `HstKbPost`, `EltsKbPostIndex` · FK: `KbCategory`, `SysUser` | `PostId`, `Title`, `Summary`, `Content`, `CategoryCode`, `ShareType` (`INTERNAL/PUBLIC_PORTAL/VIP`), `ApprovalStatus` (`DRAFT/REVIEW/APPROVED/ARCHIVED`), `VersionNo`, `EffectiveFrom`, `EffectiveTo`, `ApprovedBy`, `ApprovedAt`, `ViewCount`, `HelpfulUpCount`, `HelpfulDownCount`, `Tags`, `FlagActive`. | CRUD + Lưu snapshot lịch sử vào `HstKbPost` mỗi lần xuất bản + Chỉ bài `APPROVED & PUBLIC_PORTAL` mới hiển thị trên `/portal`. |
| **M10** | **Tài chính CSKH, Chính sách Bồi hoàn SLA, Thuế VAT & Phương thức Thanh toán** *(10. Hóa đơn, Thuế & Thanh toán)* | `MstVatRate`, `MstPaymentTerm`, `MstPaymentMethod`, `MstPmtMethodType`, `MstCurrencyEx`, `MstFund`, `MstTemplate`, `OsInvoiceInvoiceTemp` | `VATRateCode`, `VATRate`, `PaymentTermCode`, `DueDays`, `PaymentMethodCode`, `PaymentMethodName`, `PmtMethodType`, `CurrencyCode`, `ExchangeRate`, `FundCode`, `FundName`, `TplCodeSys`, `MaxAutoApproveRefundVnd`, `FlagActive`. | CRUD + Kiểm tra hợp lệ tỷ giá `> 0`, thuế suất `0–100%` + Chặn xóa nếu đã gắn trên `PmtPaymentOrder`. |
| **M11** | **Bộ Tiêu chí QA Cuộc gọi (`SvImp*`) & Ngân hàng Câu hỏi Khảo sát** *(4 & 5)* | `SvImpSvImprv`, `SvImpSvImprvCallTalkTime`, `SvImpSvImprvHonorific`, `MstSvImprvItem`, `MstSvImprvItemType`, `StSurveyForm`, `StSurveyQuestions`, `MstSatisfactionRating` | `SvImprvCodeSys`, `SvImprvName`, `SvImprvItType`, `WeightPct`, `WordDesc`, `QtyStd`, `FlagIsRequire`, `TalkTimeMinValue`, `TalkTimeMaxValue`, `Score`, `FrmSurveyCode`, `FrmSurveyName`, `QuestionCode`, `QuestionText`, `AnswerType` (`STAR_1_5/NPS_0_10/YES_NO/CHOICE/TEXT`), `IsRequired`, `DetractorCutoff`, `FlagActive`. | CRUD Master-Detail + Validate tổng trọng số tiêu chí QA = 100% + Không sửa `FrmSurveyCode` nếu đã phát sinh trả lời (chỉ nhân bản phiên bản mới). |
| **M12** | **Danh sách Miễn trừ Liên hệ (DNC / Opt-out), Chính sách Lưu trữ & Hệ thống** *(12 & Tuân thủ mới)* | `MstDncBlacklists`, `MstSysConfig`, `MstParamPrivate`, `SeqCommon`, `SeqMsgId`, `MstDataRetentionPolicies` | `DncId`, `Channel` (`ALL/CALL/ZALO/SMS/EMAIL`), `ContactValue`, `CustomerCodeSys`, `Reason`, `OptOutSource`, `OptOutAtUtc`, `ExpiresAtUtc`, `FlagCurrency`, `FlagUPVAT`, `SequenceType`, `Param_Prefix`, `Param_Postfix`, `SequenceAmount`, `RetentionDaysAudio`, `RetentionDaysPii`, `FlagActive`. | CRUD đầy đủ (lấp 100% các màn 0 trường như `mst-sys-config`, `seq-common`, `seq-msg-id`) + Import danh sách DNC + Audit mọi thay đổi cấu hình. |

### 3.3. Lấp Đầy 7 Phân hệ Rỗng (`0` trường) & Nhóm Phân hệ Mỏng (`<= 3` trường) trong `catalogRegistry.js`

Kiểm toán tệp `clientapp/src/data/catalogRegistry.js` cho thấy có **7 module 0 trường** và **35 module chỉ có 1–3 trường** (tổng **42 module mỏng**), khiến `GenericModulePage.jsx` hiển thị form trống hoặc thiếu cột nghiêm trọng dù bảng CSDL gốc có 6–11 cột. Bắt buộc ánh xạ lại 1:1 theo các thuộc tính thực tế trong `Models/`:

| Module ID (`catalogRegistry.js`) | Thực thể DB (`AppDbContext`) | Số trường UI hiện có | Cột thực tế trong Model C# cần bổ sung đủ 1:1 | Hành động chuẩn hóa UI |
| --- | --- | :---: | --- | --- |
| `mst-sys-config` | `MstSysConfig` | **0** | `NetworkID`, `FlagCurrency`, `FlagSupportUPDiffer`, `FlagUPVAT`, `FlagColmnConfig`, `FlagOrderInvBalanceZero`, `FlagInventoryIntergration`, `LogLUDTimeUTC`, `LogLUBy` | Mở form Switch cấu hình hệ thống + khóa `TenantAdmin` + ghi Audit Log. |
| `customer-dynamic-field` | `CustomerDynamicField` | **0** | `SrcOrgID`, `NetworkID`, `Detail` (JSON schema trường động), `FlagActive`, `LogLUDTimeUTC`, `LogLUBy` | Xây trình thiết kế JSON trường động (Text/Number/Date/Select) liên kết `MdMetaColumn`. |
| `image-private-config` | `MstImagePrivateConfig` | **0** | `NetworkID`, `JsonListImage` (danh sách cấu hình ảnh riêng / watermark / logo) | Cho phép Upload/Preview ảnh JSON, bỏ màn hình trống. |
| `notify-integration-map-user-notify` | `MapUserInNotifyType` | **0** | `UserCode` (Popup `sysUser`), `NotifyType` (`EMAIL/ZALO/SYSTEM/SMS`), `FlagNotify` (bool), `LogLUDTimeUTC`, `LogLUBy` | Dựng bảng Ma trận Bật/Tắt kênh nhận thông báo theo nhân viên. |
| `seq-common` | `SeqCommon` | **0** | `SequenceType`, `Param_Prefix`, `Param_Postfix`, `SequenceAmount` (long) | Hiển thị tiền tố/hậu tố/bộ đếm hiện tại + nút cấp thử `Next` có khóa an toàn. |
| `seq-msg-id` | `SeqMsgId` | **0** | `MsgPrefix`, `CurrentSeq` (long), `LastMsgId`, `LogLUDTimeUTC` | Chỉ cho `TenantAdmin` xem/chỉnh tiền tố sinh mã tin nhắn, cấm reset lùi số. |
| `sys-ability-view-call` | `SysAbilityViewCall` | **0** | `GroupCode` (FK `SysGroup`), `NetworkID`, `FlagViewUserAction`, `FlagViewDepartment`, `FlagViewCompany`, `FlagViewAll` | Nhúng thành tab trực tiếp trong **M07 Ma trận Quyền hạn RBAC**. |
| `sys-access` | `SysAccess` | **2** | `GroupCode`, `ObjectCode` + bổ sung `CanView/Create/Update/Delete/Export/Approve/CanUnmaskPii`, `DataScope` | Nâng cấp từ bảng 2 cột lên Ma trận Checkbox Phân quyền đầy đủ. |
| `call-biz-ref` | `CallCallBizRef` | **3** | `CallId` (FK `CallCall`), `BizRefCode` (FK `EtTicket`/`SerRo`), `BizType`, `LogLUDTimeUTC`, `LogLUBy` | Tích hợp trực tiếp vào `CallDetailModal` & `EticketDetailModal`. |
| `config-survey-form-et` | `ConfigSurveyFormET` | **1** | `FrmSurveyCode` (FK `StSurveyForm`), `TicketType`, `DepartmentCode`, `AutoSendDelayMinutes`, `ChannelPriority`, `FlagActive` | Mở rộng mapping mẫu khảo sát theo từng loại Ticket thay vì 1 mẫu duy nhất. |
| `sla-customer-group-cn`, `sla-ticket-custom-type` | `MstSlaCustomerGroupCn`, `MstSlaTicketCustomType` | **3** | `SLAID`, `CustomerGrpCode` / `TicketCustomType`, `OrgID`, `NetworkID`, `FlagActive` | Gộp thành tab con trong màn hình **M02 Chính sách SLA**. |
| `org-call`, `igoss-org-call` | `OrgCallConfig`, `IGossOrgCall` | **3** | `SrcOrgCallId`, `Name`, `IsNetwork`, `DomainSip`, `ProviderCode`, `FlagActive` | Gộp thành cấu hình Trunk/SIP trong **M05 Trung tâm Tổng đài**. |
| `mst-country`, `mst-nnt-type`, `mst-partner-type`, `mst-product-type`, `mst-pmt-method-type` | Các bảng danh mục `Mst*` tương ứng | **3** | Đủ cột `Code`, `Name`, `ShortName`, `Description`, `SortOrder`, `FlagActive`, `LogLUDTimeUTC`, `LogLUBy` | Bật `canEdit: true`, chuẩn hóa 15/25/50 dòng & Xuất Excel/PDF. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

### 4.1. Kiến trúc Động cơ Báo cáo Mới (`Analytics Engine`)
1. **Xóa bỏ màn JSON thô**: Thay `<pre>{JSON.stringify(kpi, null, 2)}</pre>` ở `ReportsHubPage.jsx:161` bằng **Dashboard Phân tích Đa tầng** (KPI Cards + Biểu đồ SVG + Bảng chi tiết có phân trang `15/25/50` + Drill-down).
2. **Chuyển 34 Báo cáo Kế thừa (`REPORTS_CATALOG`) từ đọc bảng tĩnh `Rpt_*` sang Tính toán Động Thời gian thực**:
   - Mọi báo cáo `RPT_ET_*`, `RPT_CALL_*`, `RPT_CPN_*`, `RPT_MISSED_CALL`, `RPT_TICKET_*` phải truy vấn trực tiếp từ `EtTickets`, `EtTicketSlaLedgers`, `CallCalls`, `Conversations`, `CpnCampaignCustomers`, `EtTicketCpnSurveys`, `SvImpAudioAnalysisDtls` theo tham số chuẩn bắt buộc: `FromDate`, `ToDate`, `DepartmentCode`, `TeamId`, `AgentCode`, `ChannelId`, `TicketType`, `CustomerGrpCode`.
   - Bảng `RptDailySnapshots` được cập nhật hằng đêm (và bất đồng bộ khi đóng ticket) phục vụ truy vấn dài hạn (6–12 tháng) dưới 300ms.
3. **Xuất Excel (`.xlsx`) & PDF (`.pdf`) chuẩn Enterprise**: Mọi báo cáo đều xuất được bảng tổng hợp + chi tiết bằng `ClosedXML` (định dạng tiền `#,##0 ₫`, tỷ lệ `0.0%`, ngày `dd/MM/yyyy`) và `PdfSharpCore` (`DejaVu Sans`).

### 4.2. Ánh xạ Lại 34 Báo cáo Kế thừa (`REPORTS_CATALOG`) sang Truy vấn Động Thực tế
- **Báo cáo Tồn đọng & Rủi ro**: `RPT_ET_OVERDUE`, `RPT_ET_KPI_SLA`, `RPT_ET_RISK_COORDINATE`, `RPT_ET_VOLATILITY`, `RPT_ET_SEND_ORG`, `RPT_ET_SLA_ORG`, `RPT_CRITERIA_ORG_NOT_RELATE`, `RPT_CRITERIA_ORG_VIOLATED`, `RPT_TICKET_RECEPTION` -> Tính từ `EtTickets` + `EtTicketSlaLedgers` + `EtTicketTransitionLogs` (thống kê số lần chuyển đơn vị, tỷ lệ trễ theo đơn vị tạo vs đơn vị xử lý, phân rã nguyên nhân quá hạn).
- **Báo cáo Tổng đài & Chất lượng Âm thanh**: `RPT_CALL_HISTORY`, `RPT_CALL_HISTORY_AGENT`, `RPT_CALL_SUMMARY`, `RPT_MISSED_CALL`, `RPT_CALL_WITHOUT_RECORD`, `RPT_CALL_ANALYSIS_HONORIFIC`, `RPT_CALL_ANALYSIS_TIME` -> Tính trực tiếp từ `CallCalls` + `SvImpAudioAnalysisDtls` + `SvImpSvImprvHonorifics` (không dùng snapshot chết `RptCallHistories` / `RptMissedCalls`).
- **Báo cáo Chiến dịch, Khảo sát & Tín dụng**: `RPT_CAMPAIGN_AGENT`, `RPT_CAMPAIGN_RESULT_CALL`, `RPT_CAMPAIGN_STATISTIC_CALL`, `RPT_CPN_FEEDBACK`, `RPT_CPN_SUMMARY_RESULT`, `RPT_CPN_SUMMARY_STATUS`, `RPT_CPN_SURVEY_RESULT`, `RPT_CREDIT_FUND_TICKET`, `RPT_CREDIT_FUND_USER`, `RPT_CRITERIA_CREDIT_CALL`, `RPT_CRITERIA_CREDIT_ETICKET` -> Tính trực tiếp từ `CpnCampaignCustomers`, `CpnZaloCampaignDtls`, `EtTicketCpnSurveys`, `PmtPaymentOrders`.
- **Báo cáo Tổng hợp Đa chiều**: `RPT_ET_SYNTHESIS`, `RPT_ET_KPI_AGENT`, `RPT_ET_DETAIL`, `RPT_ET_CUSTOM_TYPE`, `RPT_ET_TYPE_HO`, `RPT_TICKET_TYPE_SYNTHESIS`, `RPT_CRITERIA_ETICKET`, `kpi-sla` -> Tổng hợp động theo kỳ Ngày/Tuần/Tháng/Quý, có biểu đồ cột/đường/donut và drill-down từng ticket.

### 4.3. Chi tiết 10 Báo cáo Quản trị, Doanh thu, Vận hành & Tuân thủ Bắt buộc (`BI-01` -> `BI-10`)

| Mã | Tên Báo cáo | Chỉ số & Công thức Toán học Chính xác | Trực quan hóa & Drill-down |
| --- | --- | --- | --- |
| **BI-01** | **Chi phí Vận hành CSKH & Giá thành / Phiếu (`Cost-per-Ticket / Cost-per-Contact`)** | • `TongChiPhiCSKH = LuongNhanVienCa + CuocViễnThong(Sum(CallCall.TalkTime * DonGiaPhut)) + ChiPhiZNS_SMS(Sum(ZaloTemplate.Price * QtySuccess)) + TienBoiHoanSLA`<br>• `CostPerTicket = TongChiPhiCSKH / SoTicketDaGiaiQuyet`<br>• `CostPerContact = TongChiPhiCSKH / (TongCuocGoi + TongHoiThoai + TongEmail)` | **Biểu đồ Cột chồng (Stacked Bar)** cơ cấu 4 loại chi phí theo Tháng/Phòng ban + **Line Chart** xu hướng `CostPerTicket`. Drill-down -> từng chiến dịch/ticket tốn chi phí cao nhất. |
| **BI-02** | **Kiểm soát Vi phạm SLA & Rủi ro Phạt Hợp đồng (`SLA Breach & Credit Exposure`)** | • `TyLeDatSLA% = (SoTicketCoEffectiveProcess <= ResolutionTime && EffectiveFirstRes <= FirstResTime) / TongTicketDong * 100`<br>• `DuPhongPhatSLA_VND = Sum(Max(0, EffectiveHours - ResolutionHours) * MstSla.PenaltyRatePerHourVnd)`<br>• `ThucChiBoiHoan_VND = Sum(PmtPaymentOrder.PmtVal where OrderSysType='SLA_COMPENSATION' && PmtStatus='PAID')` | **Heatmap** `(Hạng SLA x Loại Ticket)` + **Gauge % Đạt SLA**. Drill-down -> Danh sách Ticket vi phạm kèm `EtTicketSlaLedgers` (làm rõ thời gian Pause vs thời gian làm việc thực). |
| **BI-03** | **Doanh thu Hậu mãi, Lệnh Sửa chữa (`SerRo`) & Giữ chân Khách hàng (`Retention Revenue`)** | • `DoanhThuRO_TuCSKH = Sum(SerRoPart.Amount + SerRoService.Amount where TicketID != null && ROStatus='PAID')`<br>• `TyLeChuyenDoiRO% = (SoTicketTaoRO / TongTicketBaoHanh_SuCo) * 100`<br>• `SaveRate% = (SoKhachHuyGiaHanDuocGiuLai / TongTicketRuiRoRoiBo) * 100` | **Combo Chart** (Số lượng Ticket -> RO vs Doanh thu VND theo Tháng/Đại lý). Drill-down -> Hồ sơ `SerRo`, `CarCar`, `PmtPaymentOrder`. |
| **BI-04** | **Chỉ số NPS, CSAT Đa kênh & Cứu hộ Khách hàng Không hài lòng (`Detractor Recovery`)** | • `NPS = ((%Promoter[9-10]) - (%Detractor[0-6])) * 100`<br>• `CSAT% = (SoDanhGia >= 4_Sao / TongDanhGia) * 100`<br>• `TyLeCuuHoDetractor% = (SoTicketKhieuNaiNongDaDongCoKhaoSatLai >= 4_Sao / TongTicketDetractor) * 100` | **Diverging Bar** (`Detractor / Passive / Promoter`) theo Agent & Kênh + **Funnel Cứu hộ**. Drill-down -> Danh sách phản hồi 1–2★ và Ticket cứu hộ tương ứng. |
| **BI-05** | **Hiệu suất Tổng đài ACD, Service Level 80/20 & Cuộc gọi Nhỡ** | • `ServiceLevel_80_20% = (CuocGoiNheMayTrong20Giay / TongCuocGoiVaoHangDoi) * 100`<br>• `AbandonRate% = (CuocGoiNhoSau5Giay / TongCuocGoiVaoHangDoi) * 100`<br>• `ASA = Avg(WaitTime)` · `AHT = Avg(TalkTime + HoldTime + AcwSeconds)`<br>• `Occupancy% = Sum(TalkTime + AcwSeconds) / Sum(ThoiGianTrangThaiREADY_INCALL_ACW) * 100` | **Area Chart theo khung giờ 00–23h** (Cường độ gọi vs Tỷ lệ rớt) + **Bảng xếp hạng Hàng đợi (`CcQueue`)**. Drill-down -> Chi tiết từng CDR `CallCall` & ticket Callback 15 phút. |
| **BI-06** | **Tỷ lệ Giải quyết Lần đầu (`FCR`) & Tỷ lệ Mở lại Phiếu (`Reopen Rate`)** | • `FCR% = (SoTicketDongKhongReopen_KhongChuyenPhong_ToiDa2LuotPhanHoi / TongTicketDaGiaiQuyet) * 100`<br>• `ReopenRate% = (SoTicketCoReopenCount > 0 / TongTicketDaDong) * 100` | **Horizontal Bar** theo Loại sự cố & Kênh + **Scatter Plot** (`AHT` vs `FCR` theo từng Agent). Drill-down -> Các phiếu bị mở lại nhiều lần. |
| **BI-07** | **Phễu Chuyển đổi Chiến dịch Outbound & ROI Zalo ZNS / Email** | • `DeliveryRate% = (QtyDelivered / QtySent) * 100`<br>• `ResponseRate% = (QtyRespond / QtyDelivered) * 100`<br>• `CostPerResponse = (TongChiPhiZNS + ChiPhiGoiRa) / Max(1, QtyRespond)`<br>• `OptOutRate% = (SoLuotChanDNC / QtySent) * 100` | **Conversion Funnel** (`Mục tiêu -> Hợp lệ -> Đã gửi -> Đã nhận -> Phản hồi -> Hài lòng`) so sánh đa kênh `CALL / ZNS / EMAIL`. Drill-down -> `CpnZaloCampaignDtl` / `CpnCampaignCustomer`. |
| **BI-08** | **Kiểm soát Chất lượng Phục vụ & QA Audio (`Speech & Script Quality`)** | • `QaScore = Sum(DiemTieuChi * TrongSo%)` trên `SvImpAudioAnalysisDtl`<br>• `HonorificPassRate% = (CuocGoiDatTuXungHoChuan / TongCuocGoiPhanTich) * 100`<br>• `CallWithoutRecordRate% = (CuocGoiThieuFileGhiAm / TongCuocGoiKetNoi) * 100` | **Radar Chart** 5 tiêu chí QA theo Nhóm/Agent + **Cảnh báo cuộc gọi mất ghi âm**. Drill-down -> Chi tiết phân tích lời thoại & file audio. |
| **BI-09** | **Phân tích Tồn đọng Theo Tuổi (`Backlog Aging`) & Nút thắt Chuyển phòng ban** | • Phân rã Ticket chưa đóng theo 5 xô tuổi: `0–4h`, `4–24h`, `1–3 ngày`, `3–7 ngày`, `>7 ngày`.<br>• `PingPongRate% = (SoTicketChuyenPhong >= 3Lan / TongTicket) * 100`<br>• `HoldTimeRatio% = Sum(SlaPausedMinutes) / Sum(TotalWallClockMinutes) * 100` | **Stacked Aging Bar** theo Phòng ban + **Ma trận Chuyển tiếp (`DeptPrevious -> DeptCurrent`)** tìm nút cổ chai. Drill-down -> Ticket tồn lâu nhất. |
| **BI-10** | **Báo cáo Tuân thủ Pháp luật Dữ liệu Cá nhân (PII Audit), DSR & Chống Spam (NĐ 91)** | • `PiiUnmaskCount = Count(SysPiiAuditLog where Action='UNMASK_PII')`<br>• `BulkExportCount = Count(SysPiiAuditLog where Action='EXPORT_DATA')`<br>• `DsrOnTimeRate% = (SoYeuCauDSRHoanThanh <= 72h / TongYeuCauDSR) * 100`<br>• `SpamPreventedCount = Count(BlockedByDnc + BlockedByQuietHours)` | **Bảng Giám sát Bất thường** (cảnh báo Agent xuất > 100 KH/ngày) + **Timeline yêu cầu DSR 72h**. Drill-down -> Log `SysPiiAuditLog` & `MstDncBlacklists`. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC Chi tiết (Áp đặt qua `[RequirePermission]` + `SysAbilityView*`)

Hệ thống sử dụng 7 vai trò nội bộ (`SysGroup`) + 2 ngữ cảnh ngoài (`Portal_Guest`, `Webhook_Service`), tách bạch rạch ròi giữa quyền thao tác và phạm vi dữ liệu (`DataScope`):

| Quyền hạn (`ObjectCode` / Hành vi) | `Agent_L1` | `Specialist_L2` | `Supervisor` | `QA_Auditor` | `Finance_CS` | `CS_Director` | `TenantAdmin` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `ETICKET.VIEW` (Phạm vi dữ liệu) | Của mình + Team | Phòng L2 | Toàn Phòng/Team | Toàn bộ (Read-only) | Phiếu Billing/RO | Toàn bộ Org | Toàn bộ Org |
| `ETICKET.CREATE_EDIT_SOLVE` | Có | Có | Có | Không | Chỉ Billing | Có | Có |
| `ETICKET.ONHOLD_PAUSE_SLA` | Có | Có | Có | Không | Có | Có | Có |
| `ETICKET.MERGE` / `ETICKET.SPLIT` | Chỉ `SPLIT` | Chỉ `SPLIT` | **Có cả 2 + Unmerge** | Không | Không | Có | Có |
| `ETICKET.APPROVE_REOPEN_CANCEL` | Không | Không | **Có (trong Phòng)** | Không | Không | **Có** | **Có** |
| `CUSTOMER.VIEW_UNMASKED_PII` (CCCD/STK/SĐT đầy đủ) | **Che (`***`)** | Che (`***`) | Mở che (ghi Audit) | Che (`***`) | **Có (xác minh chi)** | Có (ghi Audit) | Có (ghi Audit) |
| `EXPORT.BULK_EXCEL_PDF` (`> 50 bản ghi`) | Cấm (chỉ Phiếu lẻ) | Cấm | **Có (giới hạn Phòng)** | Có (QA Report) | Có (Finance) | **Có (ghi Audit)** | **Có (ghi Audit)** |
| `CAMPAIGN.APPROVE_DISPATCH` (Zalo ZNS / Email) | Tạo nháp | Không | **Duyệt phát hành** | Không | Duyệt chi phí | **Có** | Có |
| `FINANCE.APPROVE_COMPENSATION_RO` | Đề xuất | Đề xuất | Duyệt `<= 500k đ` | Không | **Duyệt `<= 5M đ`** | **Duyệt `> 5M đ`** | **Cấm (SoD)** |
| `QA.SCORE_CALL_SURVEY` | Tự xem điểm | Không | Xem điểm Team | **Chấm & Kháng nghị** | Không | Xem tổng hợp | Không |
| `ADMIN.MASTER_SLA_QUEUE_CONFIG` | Chỉ đọc | Chỉ đọc | Đề xuất Rule | Chỉ đọc | Đọc VAT/Term | Duyệt SLA | **Toàn quyền** |
| `ADMIN.RBAC_USER_ACCESS` & `COMPLIANCE.DSR_ANONYMIZE` | Không | Không | Tiếp nhận DSR | Chỉ xem Audit | Kiểm công nợ DSR | Duyệt DSR | **Thực thi Anonymize** |

---

### 5.2. Danh mục 12 Quy tắc Tự động hóa Nghiệp vụ (`Automation Rules`)

1. **`AUTO-01` (Tự động Áp SLA & Phòng ban)**: Khi tạo `EtTicket` (từ Portal, Zalo, Email, CTI) chưa có `SLAID`/`DepartmentCode` -> tự tra `MapTicketTypeDepartment` + `MstSla*`, tính hạn `FirstResponseDueUtc` và `ResolutionDueUtc` theo lịch `MstSlaWorkingDay` + `MstSlaHolidays`.
2. **`AUTO-02` (Auto-Allocate Cân bằng tải)**: Khi `EtTicket` ở trạng thái `NEW` và `MstEstablishAllocateETicket.FlagActive = true` -> lọc nhân sự trong `SysUserAutoAssignTicket` đang `PresenceStatus = READY` và `CurrentOpenTickets < MaxConcurrentTickets`, chọn người tải thấp nhất (`Least-Loaded Round-Robin`), gán `ASSIGNED`.
3. **`AUTO-03` (Hồi phục Cuộc gọi Nhỡ -> Auto-Ticket)**: Khi `CallCall.State = ABANDONED` (> 5s) và `FlagAllMissedCall = true` -> kiểm tra khử trùng trong 30 phút -> sinh ngay `EtTicket` loại `MISSED_CALL` (Priority `HIGH`, SLA gọi lại `15 phút`), gắn `CallCallBizRef`.
4. **`AUTO-04` (Đánh thức Ticket & Nối lại SLA từ Webhook)**: Khi khách phản hồi qua Zalo OA / Email / Portal vào phiếu đang `ONHOLD_CUSTOMER` -> tự chuyển `PROCESSING`, ghi `EtTicketSlaLedger(RESUME)`, cộng `PausedMinutes` vào hạn xử lý.
5. **`AUTO-05` (Cảnh báo Sớm 75% SLA)**: `SlaEscalationHostedService` (60s/lần) phát hiện `SlaElapsedPct >= 75%` -> gửi thông báo SignalR & `Notification` in-app tới Agent phụ trách và người theo dõi (cờ `Warn75Sent` chống lặp).
6. **`AUTO-06` (Tự động Leo thang 90% SLA)**: Khi `SlaElapsedPct >= 90%` -> tự nâng `TicketPriority` lên 1 bậc, thêm `Supervisor` vào `EtTicketFollower`, tăng `EscalationLevel`, bắn tin khẩn qua Zalo/Email cho danh sách `MstEstablishReceiveNotifyETicket`.
7. **`AUTO-07` (Chốt Vi phạm 100% SLA & Khởi tạo Bồi hoàn)**: Khi vượt 100% SLA -> chốt `FlagOutOfDate = true`, ghi `EtTicketSlaLedger(BREACH100)`, nếu KH thuộc gói SLA có cam kết phạt -> sinh nháp đề nghị chi `EtTicketApprovals(COMPENSATION)` trình `Supervisor`/`Finance_CS`.
8. **`AUTO-08` (Phát hành Khảo sát Tự động sau Giải quyết)**: Khi `EtTicket` chuyển `SOLVED` -> tạo bản ghi `SurveyResponse` / `CpnSurveyTicket` với token một lần, xếp hàng đợi gửi link ZNS/Email sau 15 phút (tôn trọng DNC & Giờ cấm).
9. **`AUTO-09` (Nhắc nhở & Tự động Đóng `Auto-Close` 72h)**: Phiếu ở `SOLVED` hoặc `ONHOLD_CUSTOMER` quá 24h & 48h giờ làm việc -> tự gửi tin nhắc; quá 72h không có phản hồi mới -> tự chuyển `CLOSED` (`CloseBy = SYSTEM_AUTO`).
10. **`AUTO-10` (Detractor Recovery 1–2★ / NPS 0–6)**: Ngay khi khách gửi đánh giá xấu -> tự tạo eTicket `COMPLAINT` (`Priority = URGENT`, SLA = `120 phút`) gán thẳng cho `Supervisor` kèm tham chiếu Agent xử lý trước đó.
11. **`AUTO-11` (Hậu kiểm Cuộc gọi ACW)**: Khi kết thúc cuộc gọi WebRTC/VoIP -> ghi CDR vào `CallCall`, tự động chuyển trạng thái Agent sang `ACW_WRAPUP` 45 giây để hoàn tất ghi chú/ticket rồi tự trả về `READY`.
12. **`AUTO-12` (Xử lý Từ khóa Từ chối Opt-out)**: Khi webhook Zalo/SMS/Email nhận từ khóa `STOP`/`HỦY`/`TUCHOI` -> tự chèn vào `MstDncBlacklists`, ngừng mọi chiến dịch đang `PENDING` gửi cho liên hệ này và trả tin xác nhận.

---

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Khung Pháp lý / Chuẩn Kỹ thuật | Yêu cầu Bắt buộc Triển khai trong `MiniCSKH` |
| --- | --- |
| **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân (hiệu lực 2026)** | 1. **Che PII mặc định (`PiiMaskingHelper`)**: Mọi API trả về `MstCustomerV20`, `EtTicketCustomer`, `CallCall` tự động che `GovIDCardNo`, `IdentityPaper`, `AccountNumber`, `CustomerPhoneNo` (vd `090****567`) trừ khi người gọi có quyền `CUSTOMER.VIEW_UNMASKED_PII`.<br>2. **Sổ Đồng ý (`CustomerConsentLogs`)**: Ghi rõ mục đích (`CSKH`, `RECORDING`, `MARKETING`), IP thực (`X-Forwarded-For`), timestamp UTC.<br>3. **Quy trình DSR 72h (`DataSubjectRequests`)**: Tiếp nhận yêu cầu Trích xuất hoặc Xóa/Ẩn danh -> chạy job ẩn danh PII (`Anonymize`) trên `MstCustomerV20`, `EtTicket`, `CallCall` nhưng bảo toàn số liệu kế toán `PmtPaymentOrder`/`SerRo`.<br>4. **Audit Truy cập & Kết xuất (`SysPiiAuditLogs`)**: Mọi lần bấm "Hiện SĐT/CCCD", nghe file ghi âm, hay xuất Excel/PDF danh sách đều lưu vết `UserCode`, `IpAddress`, `RowCount`, `Reason`. |
| **Nghị định 91/2020/NĐ-CP (Chống Tin nhắn rác / Cuộc gọi rác)** | 1. **Pre-Dispatch DNC Check**: Khớp `MstDncBlacklists` trước mọi lượt gửi `CpnCampaign`, `CpnZaloCampaign`, `EmailBatchSendEmail`.<br>2. **Cấm Quấy rối Ngoài giờ (22:00 – 07:00 GMT+7)**: `ChannelDispatchWorker` tự động xếp lịch trễ sang 07:05 hôm sau đối với mọi tin Marketing/Khảo sát.<br>3. **Giới hạn Tần suất (Frequency Cap)**: Không gửi > 2 tin khảo sát/tuần cho cùng 1 số điện thoại. |
| **Luật An toàn Thông tin mạng, Giao dịch Điện tử 2023 & Render 512MB** | 1. **Chấm dứt lỗ hổng 0 `[Authorize]`**: Đăng ký ASP.NET Core `CookieAuthentication` cho cookie `cskh_user` + `JwtBearer` MiniSSO, gắn `[Authorize]` & `[RequirePermission]` cho 100% API Controller; tắt các nút quick-login demo khi `IsProduction()`.<br>2. **Bảo mật Webhook & Proxy**: Bắt buộc `HMAC-SHA256` + chống Replay (5 phút) cho Zalo/Call/Mail webhook; thêm `app.UseForwardedHeaders(...)` trong `Program.cs`.<br>3. **Chống OOM Render Free 512MB**: Thay thế `QuestPDF` (`libSkiaSharp`) bằng **`PdfSharpCore`** thuần managed C# (font `DejaVu Sans`), bổ sung `DOTNET_PROCESSOR_COUNT=1` và `DOTNET_TieredPGO=0` vào `Dockerfile`. |

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB DELTA, API ENDPOINTS, REACT SPA PAGES — WAVE 1 / 2 / 3)

### 6.1. Thay đổi Lược đồ CSDL Chi tiết (`AppDbContext` Schema Delta)

1. **Thêm 10 Thực thể Mới (DbSets mới)**:
   - `EtTicketSlaLedgers`, `EtTicketTransitionLogs`, `EtTicketApprovals` (lõi State Machine & SLA Pause/Escalation).
   - `MstTicketResolutionCodes`, `MstSlaHolidays` (danh mục chuẩn đóng phiếu & lịch lễ VN).
   - `CustomerConsentLogs`, `MstDncBlacklists`, `SysPiiAuditLogs`, `DataSubjectRequests` (tuân thủ NĐ 13/2023 & NĐ 91/2020).
   - `StSurveyQuestions` & `RptDailySnapshots` (chuẩn hóa khảo sát & tăng tốc BI).
2. **Mở rộng Thực thể Hiện hữu**:
   - `EtTicket`: bổ sung `ParentTicketID`, `MergedIntoTicketID`, `ResolutionCode`, `RootCauseCode`, `SlaPausedMinutes`, `SlaPauseStartedUtc`, `FirstResponseDueUtc`, `ResolutionDueUtc`, `EscalationLevel`, `ReopenCount`, `TransferCount`, `FirstContactResolved`, `CompensationAmountVnd`, `RoNoSys`, `PmtOrdNoSys`, `SlaWarningLevel`.
   - `EtTicketMessage`: bổ sung `OriginalTicketID` (hỗ trợ Unmerge), `IsPublicToCustomer`, `ExternalStatus`, `ExternalError`.
   - `CcqAgent`: bổ sung `PresenceStatus`, `BreakReason`, `LastStateChangedUtc`, `MaxConcurrentTickets`, `CurrentOpenTickets`.
   - `CallCall`: bổ sung `TicketID`, `AcwSeconds`, `RecordingConsentFlag`, `QualityScore`, `WebRtcRoomId`.
   - `MstSla`: bổ sung `WarningThresholdPct`, `EscalateThresholdPct`, `PenaltyRatePerHourVnd`, `AutoCloseAfterSolvedHours`.
   - `SysAccess`: bổ sung `CanView`, `CanCreate`, `CanUpdate`, `CanDelete`, `CanExport`, `CanApprove`, `CanUnmaskPii`, `DataScope`.
3. **Chiến lược Ràng buộc & Chỉ mục**: Tạo Composite Index `(OrgId, TicketStatus, ResolutionDueUtc)`, `(OrgId, CustomerCodeSys)`, `(OrgId, RemoteNumber)`, `(OrgId, Action, CreatedAtUtc)` trên PostgreSQL/SQLite; chuẩn hóa đồng bộ `Guid OrgId` thay cho chuỗi `OrgID` rời rạc khi truy vấn.

---

### 6.2. Kế hoạch Thực thi 3 Wave Cụ thể (API + Hosted Services + 100% Pure React SPA)

#### WAVE 1: Bảo mật, Di cư 100% Pure React SPA, Chống OOM & Lõi State Machine / SLA (Tuần 1–3)
- **Backend & Hạ tầng**:
  1. Thống nhất xác thực trong `Program.cs`: `AddAuthentication` hỗ trợ cả `JwtBearer` (MiniSSO) và Cookie `cskh_user` (`AuthSessionService`), thêm `app.UseForwardedHeaders(...)`; gắn `[Authorize]` + `[RequirePermission]` cho toàn bộ **72 `Api*.cs` Controller**; lấy đúng `UserCode` thật trong mọi Service (xóa `"agent@cskh.vn"`).
  2. Xây dựng **4 Service lõi + 1 Hosted Worker**:
     - `IEtTicketStateMachine`: `POST /api/v1/etickets/{ticketId}/transition`, `POST /api/v1/etickets/{ticketId}/unmerge`.
     - `ISlaCalendarEngine`: tính hạn `FirstResponseDueUtc` / `ResolutionDueUtc` theo `MstSlaWorkingDay` + `MstSlaHolidays` + cơ chế Pause/Resume (`EtTicketSlaLedgers`).
     - `ITicketAllocationEngine`: áp rule `MstEstablishAllocateETicket` & `SysUserAutoAssignTicket` trong `CreateAsync`, `CreateByEuAsync` và `Portal`.
     - `SlaEscalationHostedService` (`BackgroundService`, chu kỳ 60s): quét mốc 75% / 90% / 100% SLA và Auto-Close 72h.
  3. Di cư `CskhExportService` từ `QuestPDF` sang **`PdfSharpCore`** (`DejaVu Sans`), cập nhật `MiniCSKH.csproj` & `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`).
  4. Mở cụm API Portal & Survey công khai thuần JSON: `GET/POST /api/v1/portal/kb`, `POST /api/v1/portal/tickets`, `POST /api/v1/portal/tickets/track`, `GET/POST /api/v1/public/surveys/{token}`.
- **Frontend (100% Pure React SPA) & Dọn dẹp**:
  1. Tạo các trang React mới: `PortalHomePage.jsx` (`/portal`), `PortalTrackPage.jsx` (`/portal/track`), `PublicSurveyPage.jsx` (`/survey/:token`).
  2. Nâng cấp `EticketsPage.jsx`: thay `<select>` nhảy trạng thái tự do bằng các nút hành động hợp lệ theo State Machine, modal bắt buộc nhập `ResolutionCode` + `RootCauseCode` khi `SOLVED`, thanh đếm ngược SLA trực quan (tính cả trạng thái Tạm dừng `ONHOLD`), và nút Hoàn tác Gộp (`Unmerge`).
  3. **Xóa bỏ hoàn toàn 98 file `Views/*.cshtml` và 79 MVC Controller thừa** (chỉ giữ `wwwroot/index.html` nạp bundle React):
     - Cụ thể: gỡ bỏ `Views/Portal/*.cshtml` (4 file: `Index`, `Article`, `NewTicket`, `TicketCreated`), `Views/Call/{Index,WebRtc}.cshtml`, `Views/Home/Index.cshtml`, `Views/Shared/_Layout.cshtml`, `Views/EtTicket/*.cshtml` (3), `Views/Conversation/*.cshtml` (3), `Views/Ticket/*.cshtml` (3), `Views/Customer/*.cshtml` (2), `Views/Cpn*/*.cshtml` (7), `Views/Work/*.cshtml` (2), `Views/Sla/*.cshtml` (2), `Views/SysGroup/*.cshtml` (2), `Views/Kb/*.cshtml` (2), cùng 62 file `Index.cshtml` danh mục/báo cáo khác và toàn bộ 79 MVC Controller tương ứng (`PortalController`, `CallController` nhánh View, `LegacyController`, `EtTicketController`, `MstSlaController`, v.v.).
     - Sửa `Program.cs`: bỏ `AddControllersWithViews()` / `MapControllerRoute(...)`, chỉ dùng `AddControllers()` + `MapHub<WebRtcSignalingHub>("/hubs/webrtc")` + `MapFallbackToFile("index.html")`.
     - Sửa `App.jsx`: thay link `/Call/WebRtc` -> `/meeting`, thay link `/Portal` -> `/portal`.
  4. Đổi toàn bộ **86 dòng class CSS tiền tố cũ** trong `App.jsx` (37) & `styles.css` (49) sang tiền tố `vc-*` (VinaCore) và chuẩn hóa error code sang `ErrVinaCore.*`.

#### WAVE 2: Hoàn thiện Master Data 1:1, Khách hàng 360° Hợp nhất & Tổng đài / OmniChannel Thực chiến (Tuần 4–6)
- **Backend & Workers**:
  1. Hợp nhất bảng `Ticket` (legacy) sang `EtTicket` V20 (viết migration chuyển dữ liệu một lần và bỏ dần tab legacy); nâng cấp `POST /api/v1/cti/inbound-call` tạo/nối trực tiếp `EtTicket` + `CallCall` + `CallCallBizRef`.
  2. Xây dựng **ACD & Presence Engine**: `POST /api/v1/ccq/agents/presence` (`READY/BREAK/ACW_WRAPUP/OFFLINE`), `POST /api/v1/ccq/route-inbound` (chạy `CcQueue.Strategy` + `AgentPriorityDays` Sticky Agent + Auto-Ticket `MISSED_CALL`).
  3. Xây dựng `ChannelDispatchWorker` + `WebhookSecurityFilter` (kiểm HMAC-SHA256):
     - Kết nối `IZaloZnsClient` & `ISmtpEmailSender` có Pre-Dispatch Gate kiểm `MstDncBlacklists` + Giờ cấm 22h–07h.
     - Tự động đẩy tin webhook Zalo (`ZaloWhEvent`) & Email (`WhMailSupplierLog`) vào `Conversation` + `EtTicketMessage` và kích hoạt `AUTO-04` (mở lại phiếu đang chờ khách).
     - Tự động kích hoạt `AUTO-10` (**Detractor Recovery**) khi điểm CSAT `1–2★` hoặc NPS `0–6`.
  4. Mở API hợp nhất `Customer360V20` (`GET /api/v1/customers/{code}/360-full` trả về kèm `MstCustomerV20`, `CarCar`, `SerRo`, `PrdProductId`, `PmtPaymentOrder`, `CustomerConsentLogs` có che PII theo role) và API `POST /api/v1/etickets/{id}/link-ro`, `POST /api/v1/etickets/{id}/approvals`.
- **Frontend (React SPA)**:
  1. Nâng cấp `GenericModulePage.jsx` & `UiKit.jsx`: gỡ `.slice(0, 8)`, thêm phân trang **`15 / 25 / 50`**, gắn **`Xuất Excel (.xlsx)` & `In / Tải PDF`** lên toàn bộ 210 màn Master, bổ sung đầy đủ field cho 42 module mỏng & 7 module rỗng trong `catalogRegistry.js`.
  2. Xây dựng các trang/tab Master chuyên biệt: `SlaPolicyCenterPage.jsx` (M02+M03), `AcdQueueConfigPage.jsx` (M05), `RbacMatrixPage.jsx` (M07 ma trận checkbox + phạm vi xem), `ComplianceDncPage.jsx` (M12).
  3. Nâng cấp `CustomersPage.jsx` dùng đầy đủ 70+ trường `MstCustomerV20` & 7 tab 360°; gắn **Thanh Softphone / Agent Presence Bar** (`READY | INCALL | ACW | BREAK`) trên header toàn cục của `App.jsx`; nâng cấp `MeetingRoomPage.jsx` hỗ trợ TURN server, PIN phòng và tự động đẩy CDR/transcript vào `EtTicket`.

#### WAVE 3: Trung tâm BI Quản trị (35 Báo cáo Sống + 10 Báo cáo BI Chuyên sâu), Phê duyệt & Tuân thủ VN 2026 (Tuần 7–8)
- **Backend & Workers**:
  1. Xây dựng `IAnalyticsQueryService` & `RptDailySnapshotWorker`:
     - Chuyển toàn bộ **34 báo cáo `REPORTS_CATALOG`** sang tính toán động từ bảng giao dịch.
     - Bổ sung 10 endpoint `GET /api/v1/bi/cost-per-ticket` (`BI-01`) .. `GET /api/v1/bi/compliance-audit` (`BI-10`), kèm xuất `.xlsx` / `.pdf`.
  2. Xây dựng cụm API **Phê duyệt & Tuân thủ**:
     - `GET/POST /api/v1/approvals` (Maker-Checker duyệt bồi hoàn SLA, duyệt Reopen Closed, duyệt chi `PmtPaymentOrder`, duyệt Chiến dịch).
     - `GET/POST /api/v1/compliance/dsr` (yêu cầu Xem/Xuất/Anonymize PII trong 72h), `POST /api/v1/customers/{code}/unmask-pii` (mở che có ghi `SysPiiAuditLogs`).
- **Frontend (React SPA)**:
  1. Đại tu `ReportsHubPage.jsx`: xóa bỏ `<pre>{JSON.stringify}</pre>`, bổ sung Bộ lọc Ngày/Phòng ban/Agent/Kênh, 10 màn hình đồ thị tương tác `BI-01..BI-10`, phân trang `15/25/50`, Drill-down 1 chạm tới `EticketDetailModal` / `Customer360Modal` / `CallDetailModal`.
  2. Thêm 2 trang mới trên Navbar/Sidebar: `ApprovalsCenterPage.jsx` (Trung tâm Phê duyệt) và `ComplianceAuditPage.jsx` (Giám sát PII, DSR 72h & DNC).
  3. **Cổng Kiểm định Bắt buộc trước bàn giao**:
     - Xóa bundle cũ -> `npm run build` trong `clientapp/` (0 lỗi).
     - `dotnet build -c Release -p:LangVersion=12.0` (0 lỗi) + `dotnet test` (100% PASS toàn bộ test State Machine, SLA Pause/Holiday, RBAC, DNC/Quiet-Hours, Webhook HMAC, `PdfSharpCore` stress test).
     - Kiểm định Live URL trên Render + Headless Chrome `1440×900` (không tràn ngang, 0 console/HTTP error, 0 ký tự thương hiệu cũ, file `.xlsx` magic bytes `PK`, `.pdf` magic bytes `%PDF-` đọc rõ tiếng Việt).
