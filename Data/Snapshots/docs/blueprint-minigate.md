# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN — MINIGATE
## Nền tảng API Gateway, MobileGate Hub, Tích hợp Đối tác, Rate-Limiting & Telemetry Chuẩn Doanh Nghiệp

> **Đối tượng đánh giá**: Ứng dụng `MiniGate` (thư mục nguồn hiện tại + đối chiếu dự án gốc `2019.9.MobileGate`).  
> **Phạm vi kiểm toán**: Đọc trực tiếp toàn bộ mã nguồn `Program.cs`, `MiniGate.csproj`, `Dockerfile`, `Data/AppDbContext.cs`, `Data/Seeder.cs`, `Models/*.cs`, `Services/*.cs`, `Controllers/*.cs`, `Views/**/*.cshtml`, `wwwroot/**/*.html`, `clientapp/src/**/*`, `MiniGate.Tests/*.cs` và đối chiếu với các dự án tầng nghiệp vụ (`*.MobileGate.Biz`, `*.MobileGate.Biz.Web`, `*.MobileGate.Biz.Service`) trong bộ nguồn `2019.9.MobileGate`.  
> **Kiến trúc mục tiêu**: **100% Pure React SPA (`clientapp/` → `wwwroot/`) + .NET 8**, bỏ hoàn toàn Razor View `.cshtml` và HTML tĩnh, xuất báo cáo `.xlsx` (`ClosedXML`), `.pdf` (`PdfSharpCore` + `DejaVu Sans`, chống OOM Render Free 512MB), `.xml` chuẩn **TT78 2.1.0 + XAdES-BES + Hilo CQT**, tuân thủ pháp luật Việt Nam 2026.

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN THẲNG THẮN (CURRENT STATE & BRUTAL DIAGNOSIS)

### 1.1. Bức tranh Kiểm đếm Chính xác từ Mã nguồn

Qua kiểm đếm trực tiếp toàn bộ tệp mã nguồn trong repository `MiniGate` và `2019.9.MobileGate`, hiện trạng thực tế của `MiniGate` như sau:

| Thành phần Kiến trúc | Số liệu Thực tế | Chi tiết Định lượng Kiểm chứng từ Mã nguồn |
|---|---:|---|
| **Thực thể DB (`Data/AppDbContext.cs`)** | **265 `DbSet`** | **4** bảng Core Gateway (`Org` [4 cột], `GwRoute` [8 cột], `ApiClient` [7 cột], `RequestLog` [11 cột]) + **261** bảng nghiệp vụ MobileGate trải qua **12 Wave** (`Master/Network/Seq`: 8 bảng; `Inventory`: 23; `InBrand`: 9; `EQR/QRBrand`: 25; `iGoss`: 23; `DMS`: 30; `QContract`: 19; `Qinvoice/Approvals/Sys`: 27; `ETemNN/Auth/News/InvTemp`: 22; `LQDMS/MasterServer/PrdCenter`: 35; `Wave 7`: 10; `Wave 8`: 5; `Wave 9`: 3; `Wave 10`: 6; `Wave 11`: 2; `Wave 12`: 14). |
| **Lớp Model & DTO (`Models/*.cs`)** | **580 class/record** | 265 entity lưu trữ + 315 DTO/mã lỗi (`MobileGateCompatDtos.cs`, `MobileGateWave3..12Dtos.cs`). |
| **Controllers & Actions (`Controllers/*.cs`)** | **85 file / 92 class / 850 `[Http*]`** | `ApiV1Controller` (26 REST actions), `ExportController` (2), `EmailContentController` (2), `Controllers.cs` (15 MVC actions Gateway) + 79 controller nghiệp vụ MobileGate tương thích `POST /{Controller}/{Action}`. |
| **Minimal API (`Program.cs`)** | **5 route** | `/gw/{**path}`, `/healthz`, `/favicon.ico`, `POST /api/orgs/register`, `GET /api/bi/summary`. |
| **Màn hình React SPA (`clientapp/src/App.jsx`)** | **16 route / 15 component trang** | Chia 5 phân hệ topbar (`Tổng quan`, `Cổng kết nối & API`, `Kho & Tem truy xuất`, `Thương mại & Hóa đơn`, `Quản trị & Hệ thống`) trên 6 file JSX (`DashboardPage`, `GatewayPages`, `InventoryPage`, `InBrandEqrPages`, `CommercePages`, `CrmSystemPages`) chứa 28 tab con. |
| **Razor Views tồn dư (`Views/**/*.cshtml`)** | **90 file `.cshtml`** | **VI PHẠM NGHIÊM TRỌNG SPA**: Gồm `_Layout.cshtml`, `_ViewStart.cshtml`, `_ViewImports.cshtml` và **87** trang Razor đang được gọi bởi `[HttpGet] Index()` trong hầu hết Controller. |
| **HTML tĩnh tồn dư (`wwwroot/*.html`)** | **4 file `.html`** | Ngoài `wwwroot/index.html` (React shell), tồn tại **3 file HTML UI tĩnh**: `wwwroot/bi.html`, `wwwroot/screens/index.html`, `wwwroot/screens/email_guidoitac.html` — còn đang được gắn link trực tiếp trên `DashboardPage.jsx` và `QContractPage`. |
| **Kiểm thử tự động (`MiniGate.Tests/*.cs`)** | **60 test cases** | Phân bổ trên 14 file (`Wave1And2Tests` .. `Wave12Tests`, `GateAdminServiceTests`, `ExportServiceTests`, `RemainingScreens1to1Tests`). |
| **Đối chiếu Legacy `2019.9.MobileGate`** | **77 / 97 controller gốc** | Hệ thống gốc có **97** Web API controllers, **47** file xử lý nghiệp vụ tầng `Biz*TVAN`, **78** `ClientService` HTTP wrappers. **20 controller gốc chưa được port tách biệt**, gồm **15 controller `OS_PrdCenter_*`** (đồng bộ Product Center), `OSDMS_TVAN_InvoiceInvoiceController`, `OS_MstSvPrdCenter_MstSvSysUserController`, `OS_InvoiceInvoiceTempcontroller`, `AccountController`, `ValuesController`. |

#### Thống kê Phân bổ 12 Wave & Độ phủ Giao diện Hiện tại

| Nhóm / Wave trong `MiniGate` | Số bảng DB | Controller chính & Số action | Trạng thái trên React SPA hiện tại |
|---|---:|---|---|
| **Core Gateway** (`Program.cs`, `GatewayService`, `ApiV1Controller`) | 4 | `ApiV1Controller` (26), `ExportController` (2), `Controllers.cs` (15) | Có 6 màn hình (`DashboardPage`, `RoutesPage`, `ClientsPage`, `LogsPage`, `PlaygroundPage`, `OrgsPage`) nhưng cực kỳ mỏng. |
| **Master & Network/Seq** | 8 | Rải rác trong `Inventory`, `Seq`, `MstSvMstNetwork` | Không có màn hình CRUD cho `MstInventory`, `MstProduct`, `MstCustomer`, `MstDevice`, `MstSvNetwork`, `SeqCounter`. |
| **Cụm 1: Inventory (Kho)** | 23 | `InventoryController` (43) | `InventoryPage` (5 tab: Nhập, Xuất, Kiểm kho, Điều chuyển, Tồn kho) — thiếu nút Export từng màn & FEFO. |
| **Cụm 2: InBrand (Tem QR)** | 9 | `InBrandController` (45) | `InBrandPage` (4 tab) — có ghép thùng, PIN BH, Block, Tem hỏng; thiếu in tem & thống kê hoàn trả. |
| **Wave 2: EQR & QRBrand** | 25 | `EQRController` (48), `QRBrandController` (28), `MstNNTController` (17), `QinvoiceController` (15) | `EqrTracePage` (2 tab đầu), `QinvoicePage` (2 tab), `MasterDataPage` (tab NNT quá sơ sài). Thiếu bảng đổi điểm `ExchangePoint`, cấu hình `ModeSupporterConfig`. |
| **Wave 3: iGoss, DMS, QContract** | 72 | `iGossController` (54), `DMSController` (35), `QContractController` (25) | `IgossPage` (3 tab), `DmsPage` (4 tab), `QContractPage` (1 màn + link HTML tĩnh `email_guidoitac.html`). |
| **Wave 4: Approvals, SysUser/Modules** | 27 | `ApprovalsController` (11), `SysUser` (11), `SysModules` (9), `RptSvSysUser` (9), `InvoiceInvoiceInput` (4) | `ApprovalsPage` + 3 tab sơ sài trong `MasterDataPage`. Thiếu màn hình cấu hình `MstTemplate`, `TplSignFlow`, `SysAccess` Matrix, `InvoiceLicense`. |
| **Wave 5: ETemNN, Auth, InBrandApp, News, InvTemp** | 22 | `ETemNNController` (31), `InBrandAppController` (12), `InvoiceTempGroup` (9), `InvoiceTempInvoice` (7), `InternalNews` (5), Controller xác thực legacy (21 action — mang tên thương hiệu cũ cần đổi tên) | Chỉ có 1 tab `ETemNN` trong `EqrTracePage`. **Mất trắng trên React UI**: `InBrandApp`, `InternalNews`, `InvoiceTempGroup/Invoice`, `MstUserBlackList`, `MstCTE/KDE/Farm/GLN`. |
| **Wave 6: LQDMS, MasterServer, PrdCenter, InvoiceCF** | 35 | `LQDMSController` (75), `MasterServerController` (9), `MstProvince` (9), `MstDistrict` (9), `MstGovTaxID` (9), `MGProductCenter` (3)... | Chỉ lấy Deal từ `LQDMS` và Brand/Dealer trong `MasterDataPage`. **Mất trắng trên React UI**: `OrderPD`, `CommissionPolicy`, `CmsCommissionPmt`, `CmsDebtPmt`, `RptDebtSum*`, `MasterServer`, `PrdBOM/Attribute`, `MstWard/Area`. |
| **Wave 7–12: OSInos, Report, RptSv, Catalog** | 40 | `OSInosController` (16), `InvoiceInvoiceController` (33), `RptSvInosLicOrderCommission` (7), `ReportServer` (6), `Report` (4), `Msg` (12), `INOS` (7), `Email` (3), `File` (4)... | **Mất trắng hoàn toàn trên React SPA** (chỉ có 18 endpoint mẫu đưa vào `ApiHubPage` để POST JSON thô!). Toàn bộ báo cáo `ReportController` (`BC26/AC`, `Summary01`), `OSInos`, `RptSvCommission`, `Msg`, `Email` **chỉ tồn tại ở Razor View**! |

---

### 1.2. Đánh giá Độ trưởng thành Nghiệp vụ (Business Maturity Score): **3.8 / 10**

| Trụ cột Nghiệp vụ | Điểm (/10) | Chẩn đoán Cốt lõi |
|---|---:|---|
| 1. Core API Gateway, Routing & Resilience | **2.5** | `GatewayProxy` chỉ forward đơn tuyến 1-1; không Upstream Pool, không Load Balancing, không Health Probe, không Circuit Breaker, không Retry/Timeout Budget, không Idempotency. |
| 2. Rate-Limiting, Quota & Partner Lifecycle | **2.0** | `RateLimiter` in-memory `ConcurrentDictionary` (bay sạch khi container restart); `ApiClient` chỉ có 7 cột; không Partner KYC, không Plan/Quota ngày-tháng, không Scope ACL theo Route, không Grace Rotation. |
| 3. Telemetry, Metering, Billing & BI | **3.0** | `RequestLog` 11 cột, ghi đồng bộ trên hot-path và nuốt lỗi (`catch {}`); không tính P50/P95/P99; API MobileGate không ghi Telemetry; không có Engine tính cước & đối soát hoa hồng trên UI. |
| 4. React SPA Purity & Export Readiness | **3.5** | Có topbar Export Excel/PDF nhưng vướng **90 `.cshtml` + 3 `.html` tĩnh** gắn link trên React; dùng `QuestPDF` (SkiaSharp native dễ OOM 512MB); thiếu nút Export tại các màn hình con & thiếu **XML TT78 2.1.0 + Hilo**. |
| 5. Master Data Completeness (1:1) | **2.5** | React chỉ hiển thị 9 tab Master sơ sài (3–5 cột/bảng, không Sửa, fix 12 dòng/trang); hàng loạt Master 14–76 cột (`MstProduct`, `MstCustomer`, `MstInventory`, `MstDevice`, `MstSvNetwork`, `MstPrdPrice`...) bị bỏ rơi. |
| 6. Cross-Module Orchestration & State Machine | **4.5** | Duyệt đơn DMS không giữ/xuất kho; xuất kho không sinh hóa đơn; phát hành hóa đơn không sinh XML TT78/đẩy Hilo; ký hợp đồng không kiểm OTP/SHA-256; duyệt workflow bỏ qua thứ tự bước `Idx`. |
| 7. Security, RBAC Enforcement & Compliance | **3.0** | Có 9 bảng phân quyền nhưng **0 endpoint kiểm tra quyền thực thi**; mật khẩu plaintext; hardcode token & credentials trong `api.js`; global `OrgId` filter bị vô hiệu trên MobileGate APIs; còn vết chuỗi thương hiệu & tiền tố legacy cũ. |
| **Điểm Trưởng thành Tổng hợp** | **3.8 / 10** | **Kết luận thẳng thắn**: `MiniGate` hiện tại giống một **"bộ sưu tập API tương thích nằm trên lớp proxy thử nghiệm"** hơn là một hệ thống Enterprise API Gateway & Hub hoàn chỉnh. |

---

### 1.3. Phân tích Chuyên sâu 7 Nhóm Khuyết tật Cốt tử

1. **Lớp Gateway Proxy & Rate-Limiting quá mỏng (`Services/GatewayService.cs`)**:
   - **Một tuyến = Một URL chết**: `GwRoute` chỉ lưu đúng 1 chuỗi `UpstreamBaseUrl`. Khi một microservice đích (ví dụ `minireconcile` hoặc `minigeo` trên Render Free) ngủ đông hoặc gặp lỗi `502/503`, `GatewayProxy` không có Pool dự phòng, không có Circuit Breaker để cô lập lỗi dây chuyền, cũng không tự retry các lệnh `GET` an toàn.
   - **In-Memory RateLimiter dễ vỡ**: `ConcurrentDictionary<string, int>` lưu key `clientId:yyyyMMddHHmm` không dùng được với `RedisCache` (`StackExchange.Redis` đã có sẵn trong `FleetObs.cs` nhưng bị bỏ phí). Thuật toán Fixed Window gây bùng nổ gấp đôi lưu lượng ở giao điểm chuyển phút; thiếu Burst Token Bucket, thiếu Quota Ngày/Tháng, thiếu trả header chuẩn `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`.
   - **Thiếu Scope ACL theo Route**: Trong `GatewayProxy.InvokeAsync:44-59`, chỉ cần `client != null && client.IsActive`, API Key đó được phép gọi **toàn bộ mọi tuyến** của Org. Không có cơ chế phân quyền `Client A` chỉ gọi `/gw/wms/*` (GET) còn `Client B` chỉ gọi `/gw/invoice/*` (POST).
   - **Thiếu Webhook Outbox & Idempotency**: Không có bảng lưu `Idempotency-Key` để chống trừ tiền/tạo đơn trùng khi đối tác bị timeout mạng và retry; không có hệ thống Webhook Outbox ký HMAC-SHA256 và Dead-Letter Queue (DLQ) cho đối tác.

2. **Telemetry & Ghi nhận Dữ liệu Thiếu Chiều sâu Vận hành**:
   - `GatewayProxy` gọi `await db.SaveChangesAsync()` **đồng bộ trên mỗi HTTP request** để ghi vào `RequestLog`, lại bọc `try { ... } catch { }` nuốt im mọi ngoại lệ DB! Điều này vừa làm chậm tail-latency của Gateway khi DB bận, vừa làm mất log âm thầm khi connection pool nghẽn.
   - `RequestLog` thiếu `CorrelationId` lưu DB, thiếu `ClientIp`, `RequestBytes`, `ResponseBytes`, `UpstreamLatencyMs`, `GatewayOverheadMs`, `ErrorCategory`, `IsBillable`.
   - 850 action của các controller MobileGate (`/DMS/*`, `/Inventory/*`, `/Qinvoice/*`, `/QContract/*`...) **không hề ghi vào `RequestLog`** (trái ngược với `2019.9.MobileGate` luôn ghi `ProcessBizReq_OutSide` / `ProcessBizReturn_OutSide` kèm `Tid` và `ErrorCode`).
   - `/api/bi/summary` chỉ trả `AVG` và `MAX` latency — hoàn toàn mù thông tin về **P50 / P95 / P99** và **Error Budget SLA**.

3. **Lỗ hổng An ninh, Multi-Tenant & Quản trị Định danh**:
   - **Hardcoded Credentials trên Trình duyệt**: `clientapp/src/api.js` (dòng 3, 84–88) nhúng sẵn chuỗi token demo và cặp `GwUserCode / GwPassword` mặc định gửi ra mạng ở mọi lệnh `mgPost`.
   - **Mật khẩu Plaintext**: Controller xác thực legacy (`u.Password != pwd`), `MasterServerController` (`user.UserPassword != uPass`), `SysUserController`, `QContractController`, `QinvoiceController` đều so sánh mật khẩu thô không băm/muối; `OSInosUser` chỉ mã hóa Base64 có thể giải mã ngược.
   - **Vô hiệu hóa Multi-Tenant trên 80+ Controller**: Middleware trong `Program.cs:60-75` chỉ lấy `ITenantContext.OrgId` từ `X-Api-Key` hoặc cookie `org_key`. Toàn bộ controller MobileGate chỉ đọc `Authorization: Bearer ...` → `tenant.OrgId` mặc định rơi về `DefaultOrgId` (`...0001`), khiến dữ liệu của các tenant mới tạo trên `OrgsPage` bị trộn lẫn hoặc không thấy dữ liệu khi gọi API nghiệp vụ.
   - **Bảng Phân quyền Trang trí**: Hệ thống có 9 bảng RBAC (`SysGroup`, `SysUserInGroup`, `SysObject`, `SysAccess`, `InosPermission`...), nhưng kiểm tra toàn codebase cho thấy **0 controller nào kiểm tra quyền** trước khi thực hiện hành vi nhạy cảm (duyệt chi, ký hợp đồng, hủy hóa đơn, xóa NNT, xoay API key).
   - **Lộ Raw API Key & Vết thương hiệu cũ**: `ClientsPage` và `OrgsPage` hiển thị toàn bộ API Key thô trên bảng; `Seeder.cs`, `ContractEmailTemplateService.cs`, `App.jsx` (CSS class `.e*ore-*`) và tên controller auth vẫn còn vướng từ khóa thương hiệu/hệ thống cũ cần làm sạch tuyệt đối.

4. **Vi phạm Pure React SPA & Nguy cơ OOM trên Render Free 512MB**:
   - Vẫn còn **90 file `.cshtml`** trong `Views/` và **3 file `.html` tĩnh** trong `wwwroot/` (`bi.html`, `screens/index.html`, `screens/email_guidoitac.html`), thậm chí được gắn link ngay tại `DashboardPage.jsx` và `QContractPage`.
   - `MiniGate.csproj` đang dùng `QuestPDF 2024.12.3` (phụ thuộc native `SkiaSharp` tốn RAM cao) và `Dockerfile` chưa có `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`, giới hạn heap hiện để `0x16000000` (352MB — quá sát trần 512MB của Render Free).

5. **Thiếu Máy Trạng thái Nghiêm ngặt & Đứt gãy Liên phân hệ**:
   - **Approvals**: `ProcessWorkflowDecisionAsync` cho phép duyệt bước bất kỳ mà không kiểm tra bước trước (`Idx - 1`) đã `APPROVE` hay chưa khi loại quy trình là `SEQUENTIAL`; không có `SlaHours` / quá hạn / escalation / callback chứng từ gốc.
   - **QContract**: `WA_Contract_Sign` ký mà không xác minh OTP trong `ContractContractChannelOTP`, không kiểm tra chữ ký `DocumentSha256Hash` toàn vẹn văn bản.
   - **Qinvoice / Tax**: Dù có 46 action ở `QinvoiceController` + `InvoiceInvoiceController`, hệ thống **hoàn toàn thiếu bộ sinh XML TT78 2.1.0**, thiếu đọc số thành chữ tiếng Việt `<TgTTTBChu>`, thiếu ký số `XAdES-BES`, thiếu đẩy Hilo/TCT, và **bỏ quên màn hình Báo cáo Thuế BC26/AC** (`ReportController`) ở ngoài React SPA.
   - **DMS ↔ WMS ↔ InBrand**: Duyệt đơn `SO/DL` không giữ tồn (`QtyBlockOK`), không sinh phiếu xuất `InvFInventoryOut`, không kiểm tra hạn mức nợ `CreditLimit`; hệ thống thiếu toàn bộ **15 API đồng bộ `OS_PrdCenter_*`** từ dự án gốc `2019.9.MobileGate`.

6. **Thiếu Nặng nề các Màn hình Master Data 1:1 & Báo cáo Quản trị**:
   - `MasterDataPage.jsx` chỉ gộp 9 tab rút gọn (hiển thị 3–5 cột, thiếu nút Sửa ở 6/9 tab, thiếu phân trang `15/25/50`, thiếu nút Export riêng).
   - Các Master cốt lõi như `MstProduct` (52 cột), `MstCustomer` (60 cột), `MstInventory` (19 cột), `MstDevice` (14 cột), `MstSvNetwork` (17 cột), `MstPrdPrice` (24 cột), `MstCommissionPolicy` (27 cột), `MstTemplate` (19 cột), `MstCTE/KDE/Farm/GLN`, `SysAccess` Matrix **không có bất kỳ màn hình quản trị nào trên React SPA**.

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

### 2.1. Sơ đồ Luồng Tổng thể API Gateway, Rate-Limit, Circuit Breaker & Event Hub

```mermaid
flowchart TD
    A["Đối tác / Ứng dụng Mobile / Dịch vụ Nội bộ"] --> B["Ingress Pipeline: Gán X-Correlation-Id & Tách IP, Token, Tenant"]
    B --> C{"Định tuyến Tuyến (/gw/{prefix}/* hoặc /api/hub/*)"}
    C -- "Không khớp tuyến / Tuyến đang tắt" --> R404["Trả HTTP 404 + Đẩy Telemetry (NO_ROUTE)"]
    C -- "Tuyến hợp lệ" --> D{"Cổng Bảo mật: IP Allowlist, Blacklist & Xác thực"}
    D -- "IP bị chặn / User Blacklist" --> R403A["Trả HTTP 403 IP_OR_USER_BLOCKED + Ghi Security Anomaly"]
    D -- "Sai ApiKey / Key hết hạn / Sai JWT / Sai HMAC" --> R401["Trả HTTP 401 UNAUTHORIZED + Tăng bộ đếm cảnh báo"]
    D -- "Hợp lệ & Đã xác định Tenant OrgId" --> E{"Kiểm tra Scope ACL & RBAC (ClientRouteScope + SysAccess)"}
    E -- "Không có quyền Prefix / Method / Action" --> R403B["Trả HTTP 403 FORBIDDEN + Ghi Audit Log"]
    E -- "Đủ quyền truy cập" --> F{"Distributed Rate-Limit & Quota (Redis Token Bucket + Hạn mức Ngày/Tháng)"}
    F -- "Vượt Burst hoặc Hết Quota không cho Overage" --> R429["Trả HTTP 429 + Headers X-RateLimit-* & Retry-After"]
    F -- "Còn Quota / Cho phép Overage tính phí" --> G{"Kiểm tra Idempotency-Key (POST/PUT/PATCH)"}
    G -- "Trùng Key đã hoàn tất" --> RReplay["Trả lại Response đã lưu (X-Idempotent-Replay: true)"]
    G -- "Key đang xử lý song song" --> R409["Trả HTTP 409 CONFLICT_IN_FLIGHT"]
    G -- "Request mới" --> H{"Circuit Breaker & Chọn Upstream Khỏe trong Pool"}
    H -- "Mạch OPEN (Upstream đang lỗi)" --> H1{"Có Cache Dự phòng hoặc Chế độ Bảo trì?"}
    H1 -- "Có Cache" --> RCache["Trả HTTP 200 Stale-While-Error (Degraded Mode)"]
    H1 -- "Không" --> R503["Trả HTTP 503 CIRCUIT_OPEN + Mở GwIncident SLA"]
    H -- "CLOSED / HALF-OPEN (Weighted / Failover LB)" --> I["Transform Header/Path + Chuyển tiếp Upstream (Timeout Budget)"]
    I --> J{"Kết quả Upstream / Ngoại lệ"}
    J -- "5xx / Timeout & Còn lượt Retry & An toàn Idempotent" --> I
    J -- "5xx / Timeout Hết Retry" --> K["Ghi nhận lỗi -> Kích hoạt OPEN nếu vượt ngưỡng + Cảnh báo SRE"]
    K --> R502["Trả HTTP 502/504 + Telemetry Lỗi"]
    J -- "2xx / 3xx / 4xx Nghiệp vụ" --> L["Đóng lại Half-Open nếu đang Probe + Gắn X-RateLimit-* & X-Gateway-Route"]
    L --> M["Channel Telemetry Bất đồng bộ (Buffer -> Rollup DB + OpenSearch)"]
    M --> N["Cập nhật Usage Ledger & Tính Cước Overage"]
    M --> O{"Có Sự kiện Nghiệp vụ Hub Phát sinh?"}
    O -- "Có" --> P["Transactional Outbox -> Worker Ký HMAC-SHA256 & Bắn Webhook"]
    P -- "HTTP 2xx" --> P1["Đánh dấu DELIVERED"]
    P -- "Lỗi đủ 5 lần Retry" --> P2["Chuyển Dead-Letter Queue (DLQ) + Tạo Ticket iGoss"]
```

---

### 2.2. Sơ đồ Luồng Liên hoàn Order-to-Cash, Truy xuất Nguồn gốc & Hóa đơn TT78/Hilo

```mermaid
flowchart TD
    S1["LQDMS Deal (MstCustomerPotential: CONFIRMED)"] --> S2["Lập Đơn Hàng DMS (OrdOrderSO / OrdOrderDL: PENDING)"]
    S2 --> S3{"Kiểm tra Hạn mức Tín dụng & Công nợ Quá hạn"}
    S3 -- "Vượt CreditLimit / Nợ quá hạn" --> S4["Chuyển Approvals Đa tầng (WAIT_CREDIT_APPROVAL)"]
    S4 -- "REJECT" --> S4R["Hủy đơn / Khóa giao dịch nợ"]
    S4 -- "APPROVE" --> S5["Duyệt Đơn Hàng (OrderStatus = APPROVE)"]
    S3 -- "Đủ điều kiện tín dụng" --> S5
    S5 --> S6["Giữ chỗ Tồn kho (QtyBlockOK += Qty) & Tạo Phiếu xuất dự thảo (FEFO)"]
    S6 --> S7["Thủ kho PDA Quét Lot / Serial / Tem QR (InBrand MapIDInBox)"]
    S7 --> S8["Duyệt Xuất kho (InvFInventoryOut: APPROVE) -> Trừ tồn OK & Ghi ETemNN Event"]
    S8 --> S9["Tạo Dự thảo Qinvoice (InvoiceInvoice) + Tính Thuế & Tổng tiền bằng chữ"]
    S9 --> S10["Cấp số Liên tục (ALLOCATED) -> Sinh XML TT78 2.1.0 & Kiểm định 12 Tiêu chí"]
    S10 --> S11["Ký số XAdES-BES (ISSUED) -> Đẩy Hilo CQT & Nhận MaCQT"]
    S11 --> S12["Tính Hoa hồng Đại lý (RptSvCommission) + Khớp Thanh toán (PmtPaymentOrder)"]
    S12 --> S13["Ghi Outbox Event -> Bắn Webhook HMAC ra Hệ thống Đối tác"]
```

---

### 2.3. Đặc tả Chi tiết 6 Luồng Nghiệp vụ & Máy Trạng thái (State Machines)

#### A. Luồng 1: Partner Onboarding, KYC & Vòng đời API Key (`GwPartner`, `ApiClient`)
- **Mục tiêu**: Kiểm soát chặt chẽ từ lúc đối tác đăng ký Sandbox đến khi được cấp phép gọi Production, xoay vòng khóa không downtime và thu hồi khẩn cấp khi có sự cố rò rỉ.
- **Máy trạng thái `ApiClient.Status`**:

| Trạng thái Hiện tại | Trạng thái Đích | Điều kiện Bảo vệ (Guard) & Quyền | Tác vụ Hệ thống (Side-Effects) |
|---|---|---|---|
| `(Mới)` | `DRAFT` | User có quyền `PARTNER_MANAGE` | Tạo hồ sơ `GwPartner` (gắn `TaxCode` NNT) & `ApiClient` gắn `GwApiPlan`. |
| `DRAFT` | `SANDBOX` | `Partner.KycStatus` hợp lệ cơ bản | Sinh key `gk_sbx_<random32>`, băm `SHA-256` lưu `KeyHash`, trả plaintext **1 lần duy nhất**, chỉ gán Scope route môi trường `STAGING/SANDBOX`. |
| `SANDBOX` | `PENDING_APPROVAL` | `Partner.KycStatus == VERIFIED` & Đã chọn Route Scope | Khởi tạo bản ghi `ApprvApproval` gửi nhóm `Partner Manager` + `Security`. |
| `PENDING_APPROVAL` | `ACTIVE` | Workflow `Approvals` hoàn tất `APPROVE` | Sinh key `gk_live_<random32>`, gắn `ExpiresAt` (mặc định +365 ngày), đồng bộ ngay vào Redis Cache, gửi Email kích hoạt cho `TechnicalEmail`. |
| `ACTIVE` | `ROTATING` | Admin/Partner chủ động bấm "Xoay vòng Key" | Sinh key mới + sinh `PrevKeyHash` giữ hiệu lực key cũ đến `GraceRotationUntil` (mặc định +48h). |
| `ROTATING` | `ACTIVE` | Hết hạn `GraceRotationUntil` hoặc Partner xác nhận cắt key cũ | Xóa `PrevKeyHash`, vô hiệu hóa vĩnh viễn key cũ trên Redis Pub/Sub. |
| `ACTIVE` | `SUSPENDED` | Admin/Finance khóa hoặc vượt hạn mức nợ quá 15 ngày | Cờ chặn tức thì tại `GatewayProxy` (trả `403 CLIENT_SUSPENDED`), giữ nguyên cấu hình để mở lại sau. |
| `ACTIVE` / `SUSPENDED` | `REVOKED` | Rò rỉ key hoặc thanh lý hợp đồng (Không thể hoàn tác) | Vô hiệu hóa vĩnh viễn key trên toàn bộ node qua Redis Pub/Sub, ghi Audit Trail bắt buộc. |

#### B. Luồng 2: Định tuyến Upstream Pool, Health Probe & Circuit Breaker (`GwRoute`, `GwRouteUpstream`)
- **Máy trạng thái Tuyến (`GwRoute.LifecycleStatus`)**: `DRAFT` → `STAGING` → `CANARY` (chia % trọng số traffic giữa upstream cũ/mới) → `ACTIVE` → `MAINTENANCE` (bật trang thông báo bảo trì có lịch, trả `503` kèm `Retry-After`) → `DEPRECATED` (tự động gắn HTTP Response Header `Deprecation: true` và `Sunset: <YYYY-MM-DD>` trước khi ngưng) → `RETIRED`.
- **Máy trạng thái Ngắt mạch (`GwRouteUpstream.CircuitState`)**:
  - `CLOSED` → `OPEN`: Khi trong cửa sổ trượt 60 giây có tổng request $\ge 5$ và tỷ lệ lỗi (`5xx`, `502`, `504`, `Timeout`) $\ge 50\%$. Mọi request tiếp theo bị ngắt ngay (fail-fast) sang Upstream dự phòng (nếu có) hoặc trả `503 CIRCUIT_OPEN` trong `CircuitBreakSeconds` (mặc định 30s).
  - `OPEN` → `HALF_OPEN`: Khi hết `CircuitBreakSeconds`, cho phép tối đa `3` request thăm dò.
  - `HALF_OPEN` → `CLOSED`: Cả 3 request thăm dò trả về `< 500`.
  - `HALF_OPEN` → `OPEN`: Bất kỳ request thăm dò nào gặp `5xx`/Timeout (tăng gấp đôi thời gian chờ `BreakSeconds` tối đa 300s và mở sự cố `GwIncident`).

#### C. Luồng 3: Distributed Rate-Limiting, Quota Metering & Hạch toán Cước API
- **Cơ chế 2 tầng trên Redis (`StackExchange.Redis` Lua Script)**:
  - **Tầng 1 (Burst Protection)**: Token Bucket theo giây (`RateLimitPerSec`, `BurstCapacity`) chống DDoS/spike tức thời.
  - **Tầng 2 (Sustained & Billing Quota)**: Sliding Window theo phút (`RateLimitPerMin` hoặc `RateLimitOverridePerMin` theo Route) + Bộ đếm `DailyQuota` & `MonthlyQuota`.
  - **Response Headers chuẩn hóa trên mọi phản hồi `/gw/*`**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `X-Quota-Monthly-Remaining`.
- **Xử lý Vượt hạn mức**:
  - Nếu `AllowOverage == false` → Chặn ngay `429 TOO_MANY_REQUESTS` + `Retry-After`.
  - Nếu `AllowOverage == true` → Cho đi qua, gắn `RequestLog.IsBillable = true`, `IsOverage = true`, áp dụng `OverageUnitPriceVnd` từ `GwApiPlan`, phát cảnh báo ở ngưỡng 80% / 95% / 100%.

#### D. Luồng 4: Event Bus, Webhook Outbox & Dead-Letter Queue (DLQ)
- **Đảm bảo "At-least-once delivery"**:
  - Khi các nghiệp vụ xảy ra (`qinvoice.issued`, `vinacontract.signed`, `dms.order.approved`, `wms.out.approved`, `inbrand.warranty.activated`, `gateway.circuit.opened`, `gateway.quota.threshold`), sự kiện được insert vào `GwOutboxEvent` trong **cùng transaction DB** với dữ liệu gốc.
  - Background Worker đọc `GwOutboxEvent` → tạo `GwWebhookDelivery` cho từng `GwWebhookSubscription` khớp mẫu `EventPattern`.
  - Ký payload JSON bằng `HMAC-SHA256(SigningSecret, timestamp + "." + body)` gửi vào header `X-MiniGate-Signature: t=...,v1=...`.
  - Retry tối đa 5 lần theo backoff (`1m, 5m, 15m, 1h, 6h`). Thất bại lần 5 → chuyển `DEAD_LETTER`, ghi `GwIncident` và hiển thị trên màn hình `WebhooksPage` để SRE/Đối tác kiểm tra HTTP body lỗi và bấm **Replay**.

#### E. Luồng 5: Hóa đơn Điện tử TT78 2.1.0, XAdES-BES & Hilo CQT (`Qinvoice` / `InvoiceInvoice`)
- **Máy trạng thái Nâng cấp (`InvoiceInvoice.InvoiceStatus`)**:
  - `DRAFT` → `PENDING` (đã tính đủ tiền hàng, chiết khấu, VAT từng dòng và kiểm tra tổng cộng)
  - `PENDING` → `ALLOCATED` (cấp số liên tục theo dải `(OrgId, MST, FormNo, Sign)` có khóa đồng thời `Serializable`/`RowLock` tránh trùng/nhảy số)
  - `ALLOCATED` → `ISSUED` (sinh XML TT78 2.1.0 đủ `<TgTTTBChu>` & `<NMua>` → kiểm định **12 tiêu chí TT78** → ký số `XAdES-BES` → trừ bản quyền `InvoiceLicense.Qty`)
  - `ISSUED` → `HILO_SENT` → `CQT_ACCEPTED` (nhận `MaCQT` từ Hilo/TCT) hoặc `CQT_REJECTED` (cho phép lập biên bản xử lý sai sót)
  - **Nghiệp vụ Sửa sai / Hủy / Hoàn trả**:
    - Chỉ `PENDING` / `ALLOCATED` chưa gửi CQT mới được `CANCELED` nội bộ.
    - Đã `ISSUED` / `CQT_ACCEPTED`: **Cấm xóa/sửa trực tiếp**, bắt buộc tạo hóa đơn mới liên kết `SourceInvoiceCode` với `InvoiceAdjType = "ADJUST"` (Điều chỉnh tăng/giảm) hoặc `"REPLACE"` (Thay thế) hoặc Gửi Thông báo sai sót mẫu `04/SS-HĐĐT`.

#### F. Luồng 6: Quy trình Trình ký (`Approvals`) & Hợp đồng Điện tử (`QContract`)
- **Approvals**: Tách rõ `SEQUENTIAL` (chỉ bước có `Idx` nhỏ nhất đang `PENDING` mới được phép Duyệt/Từ chối — chặn triệt để việc bước 2 nhảy cóc bước 1), `PARALLEL_ALL`, `PARALLEL_ANY`. Hỗ trợ `DelegatedToUserCode` (ủy quyền khi nghỉ phép) và `DueAtUTC` + Auto-Escalation.
- **QContract**: `DRAFT` → `WAITCHECK` (tính `DocumentSha256Hash`) → `APPROVED` (tất cả Checker duyệt theo thứ tự) → `SIGNING` (gửi Email/SMS OTP 6 số TTL 5 phút vào `ContractContractChannelOTP`, đối soát OTP + khóa sau 5 lần sai) → `SIGNED` → `FINISHED` (khóa bất biến nội dung, bắn Webhook & thông báo).

---

### 2.4. Bảng Xử lý Ngoại lệ & Tình huống Biên (Exception & Edge-Case Handling Matrix)

| Tình huống Ngoại lệ / Biên | Nguy cơ Nếu Không Xử lý | Cơ chế Xử lý Chuẩn Enterprise trên `MiniGate` |
|---|---|---|
| **1. Redis bị mất kết nối hoặc timeout** | Toàn bộ Gateway dừng hoạt động (`500`) vì không kiểm tra được Rate-Limit. | Tự động chuyển sang **Degraded Local Token Bucket** (`IMemoryCache` chia hạn mức theo `limit / activeInstances`), gắn header `X-RateLimit-Mode: degraded` và bắn cảnh báo SRE sau 30s. |
| **2. Đối tác retry `POST` do rớt mạng** | Trùng đơn hàng DMS, trừ tiền 2 lần (`PmtPaymentOrder`), cấp 2 số hóa đơn. | Middleware bắt buộc `Idempotency-Key` cho các route `RequireIdempotency = true`: lưu `RequestHash` + `Response` trong 24h; nếu key trùng nhưng `RequestHash` khác → trả `422 IDEMPOTENCY_PAYLOAD_MISMATCH`; nếu đang xử lý song song → `409`. |
| **3. Upstream Render Free đang Cold-Start (15–30s)** | Request đầu tiên timeout 30s trả `502`, gây nhảy Circuit Breaker oan. | Cấu hình `WarmupProbe` định kỳ mỗi 5 phút tới route ưu tiên; phân biệt `Timeout` lúc connect vs `5xx` và cho phép `RetryCount = 1` đối với `GET` hoặc request có `Idempotency-Key` sang upstream dự phòng. |
| **4. Kho xuất hết hàng tại thời điểm duyệt đơn DMS** | Dẫn đến âm tồn kho hoặc kẹt đơn hàng không biết lý do. | Dùng cơ chế **Giữ chỗ (`QtyBlockOK`)** ngay khi duyệt đơn `APPROVE` trong transaction khóa dòng `(InvCode, ProductCode)`. Nếu không đủ tồn khả dụng (`QtyAvailOK < Qty`) → trả mã lỗi chi tiết từng SKU thiếu hoặc tự chuyển sang trạng thái `BACKORDER_WAIT`. |
| **5. Hai nhân viên cùng bấm cấp số Hóa đơn một lúc** | Trùng `InvoiceNo` hoặc nhảy cóc số hóa đơn vi phạm NĐ 123/TT78. | Tách `SeqCounter` theo khóa `(OrgId, MST, FormNo, Sign)` và dùng transaction lock ở mức DB (`UPDATE ... RETURNING` trên PostgreSQL / transaction lock trên SQLite) đảm bảo cấp số tuần tự tuyệt đối. |
| **6. Lộ API Key Production của Đối tác lớn** | Kẻ xấu dùng key vét cạn quota hoặc sửa dữ liệu trong lúc đối tác chưa kịp đổi code. | Cung cấp nút **Emergency Revoke** (hiệu lực <50ms qua Redis Pub/Sub) VÀ chế độ **Rotate with Grace Period** (chỉ định IP mới dùng key mới, khóa IP lạ trên key cũ trong 24h). |
| **7. Hủy / Rollback nửa chừng trong luồng liên phân hệ** | Duyệt đơn thành công nhưng bước sinh phiếu xuất hoặc hóa đơn lỗi → dữ liệu mồ côi. | Toàn bộ thao tác chuyển trạng thái chính + ghi `GwOutboxEvent` nằm chung trong **1 ACID DB Transaction**; các bước nối tiếp (đẩy Hilo CQT, bắn Webhook) chạy qua Outbox bất đồng bộ có cơ chế bù trừ (`Compensating Action` / `DLQ`). |
| **8. In PDF hàng loạt trên Render Free 512MB** | `QuestPDF` (SkiaSharp) ăn quá 352MB làm container OOM Crash (`502/503`). | Dùng **`PdfSharpCore`** thuần managed C# (0 MB native SkiaSharp), giới hạn kích thước trang xuất PDF (tối đa 500 dòng/PDF, nhiều hơn tự chia file hoặc đề xuất `.xlsx`), ép `DOTNET_GCHeapHardLimit=0x10000000` (256MB). |

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 COLUMNS, CRUD, PAGINATION 15/25/50, EXCEL/PDF)

### 3.1. Tiêu chuẩn Cứng cho Toàn bộ Màn hình Master Data trên React SPA
1. **100% Pure React Component**: Xây dựng bộ render chuẩn `<MasterDataWorkspace />` + các trang chuyên biệt trong `clientapp/src/pages/masters/`. Tuyệt đối không dùng Razor `.cshtml`, HTML tĩnh hay `<iframe>`.
2. **Đủ 100% Cột Nghiệp vụ 1:1**: Mọi trường trên bảng DB gốc (14 → 76 cột) đều hiển thị ở Modal Chi tiết / Form Thêm-Sửa (chia nhóm Tab/Accordion gọn gàng) và các cột chính hiển thị ngay trên lưới bảng.
3. **CRUD Thật xuống DB + Ràng buộc Toàn vẹn**: Thêm, Sửa, Khóa/Xóa mềm (`FlagActive = 0`, chặn xóa cứng nếu đang được tham chiếu ở bảng chứng từ), Popup Picker cho mọi khóa ngoại (FK), Toast báo kết quả rõ ràng.
4. **Tìm kiếm, Lọc & Phân trang Chuẩn**: Thanh tìm kiếm theo mã/tên + bộ lọc Trạng thái/Phân loại + chọn kích thước trang **`15 / 25 / 50` dòng/trang** (hiện `Trang X / Y · Tổng N bản ghi`).
5. **Xuất File Tại chỗ**: Trên mọi màn hình Master đều có 2 nút **`Xuất Excel (.xlsx)`** (`ClosedXML`) và **`In / Tải PDF`** (`PdfSharpCore`) xuất đúng tập dữ liệu theo bộ lọc hiện tại.

### 3.2. Danh sách Chi tiết 22 Màn hình Master Data Bắt buộc (Cột DB & Khóa ngoại)

#### Nhóm A — Master Hạ tầng Gateway & Đối tác Tích hợp (6 màn hình)

| # | Tên Màn hình & Route React | Bảng DB & Khóa ngoại (FK) | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1) | Tình trạng Hiện tại |
|---:|---|---|---|---|
| **1** | **Đối tác Tích hợp** (`/masters/partners`) | `GwPartner`<br>FK: `OrgId -> Org`, `TaxCode -> MstNNT` | `Id`, `OrgId`, `PartnerCode` (Unique), `PartnerName`, `TaxCode`, `PartnerType` (`ERP/POS/BANK/CARRIER/DEALER`), `Tier` (`BRONZE/SILVER/GOLD/ENTERPRISE`), `KycStatus` (`PENDING/VERIFIED/REJECTED`), `KycVerifiedBy`, `KycVerifiedAt`, `TechnicalEmail`, `EmergencyPhone`, `BillingEmail`, `WebhookBaseUrl`, `ContractRef`, `CreditLimit`, `FlagActive`, `CreatedAt`. | **Thiếu hoàn toàn** |
| **2** | **Gói Cước & Hạn mức API** (`/masters/api-plans`) | `GwApiPlan`<br>FK: `SupportSlaCode -> GwSlaPolicy` | `Id`, `OrgId`, `PlanCode` (Unique), `PlanName`, `RateLimitPerSec`, `RateLimitPerMin`, `BurstCapacity`, `DailyQuota`, `MonthlyQuota`, `MonthlyBaseFeeVnd`, `OverageUnitPriceVnd`, `AllowOverage` (bool), `MaxRoutesAllowed`, `MaxClientsAllowed`, `SupportSlaCode`, `Description`, `FlagActive`. | **Thiếu hoàn toàn** |
| **3** | **Tuyến Định tuyến & Upstream Pool** (`/routes`) | `GwRoute` + `GwRouteUpstream`<br>FK: `SlaPolicyCode -> GwSlaPolicy` | **GwRoute**: `Id`, `OrgId`, `RouteCode`, `Name`, `Prefix`, `UpstreamBaseUrl`, `HttpMethodsAllowed`, `LoadBalancePolicy`, `AuthMode` (`NONE/API_KEY/JWT/HMAC/MTLS`), `RequireAuth`, `RequireIdempotency`, `MaxPayloadBytes`, `TimeoutSeconds`, `RetryCount`, `CircuitThreshold`, `CircuitBreakSeconds`, `RateLimitOverridePerMin`, `SlaPolicyCode`, `LifecycleStatus`, `Version`, `SunsetDate`, `IsActive`.<br>**GwRouteUpstream**: `Id`, `RouteId`, `UpstreamUrl`, `Weight`, `Priority`, `HealthCheckPath`, `HealthStatus`, `CircuitState`, `LastLatencyMs`, `LastCheckedAt`. | **Rất mỏng** (hiện chỉ có 7/22 cột, chưa có Upstream Pool) |
| **4** | **API Client, Scope & IP Rules** (`/clients`) | `ApiClient` + `GwClientRouteScope` + `GwIpRule`<br>FK: `PartnerId`, `PlanCode`, `RouteId` | **ApiClient**: `Id`, `OrgId`, `ClientCode`, `PartnerId`, `PlanCode`, `Name`, `Environment` (`SANDBOX/PROD`), `KeyPrefix`, `KeyLast4`, `KeyHash` (ẩn), `AuthType`, `AllowedIpCidrs`, `RateLimitPerMin`, `DailyQuota`, `MonthlyQuota`, `Status`, `ExpiresAt`, `GraceRotationUntil`, `ApprovedBy`, `IsActive`, `CreatedAt`.<br>**GwClientRouteScope**: `ClientId`, `RouteId`, `AllowedMethods`, `CustomRateLimitPerMin`, `FlagActive`. | **Rất mỏng & Lộ key** (hiện 6 cột, lộ raw `ApiKey`, thiếu Scope/Plan/Status) |
| **5** | **Chính sách SLA & Webhook** (`/masters/sla-webhooks`) | `GwSlaPolicy` + `GwWebhookSubscription`<br>FK: `EscalationGroupCode -> SysGroup`, `PartnerId` | **GwSlaPolicy**: `SlaCode`, `SlaName`, `TargetAvailabilityPct`, `P95TargetMs`, `P99TargetMs`, `MaxErrorRatePct`, `PenaltyPerBreachPct`, `EscalationGroupCode`, `FlagActive`.<br>**GwWebhookSubscription**: `SubscriptionCode`, `PartnerId`, `EventPattern`, `TargetUrl`, `SigningSecretEnc` (masked), `MaxRetries`, `TimeoutMs`, `CircuitStatus`, `FlagActive`. | **Thiếu hoàn toàn** |
| **6** | **Mạng & Hệ thống Ngoài** (`/masters/networks`) | `MstSvNetwork` (17 cột), `MstSvOrgInNetwork`, `MapNetworkSysOutSide`, `MQMstNetwork`<br>FK: `MST -> MstNNT` | `NetworkID`, `NetworkName`, `GroupNetworkID`, `MST`, `CoreAddr`, `PingAddr`, `XSysAddr`, `DBUrlAddr` (masked), `WSUrlAddr`, `WSUrlAddrNew`, `DefaultVersion`, `MinVersion`, `FlagActive`, `LogLUDTimeUTC`, `LogLUBy` + mapping `OrgIDSln` & `SysOSCode` (`TVAN`, `PRDCENTER`, `3A`). | **Thiếu trên React** (chỉ có Razor) |

#### Nhóm B — Master Doanh nghiệp, Pháp lý Thuế & Đại lý (5 màn hình)

| # | Tên Màn hình & Route React | Bảng DB & Khóa ngoại (FK) | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1) | Tình trạng Hiện tại |
|---:|---|---|---|---|
| **7** | **Doanh nghiệp NNT** (`/masters/nnt`) | `MstNNT` (76 thuộc tính)<br>FK: `DLCode`, `ProvinceCode`, `DistrictCode`, `GovTaxID`, `NNTType`, `BizType/Field/Size` | `MST`, `OrgID`, `NNTFullName`, `MSTParent`, `MSTBUCode`, `MSTLevel`, `NNTType`, `DLCode`, `ProvinceCode`, `DistrictCode`, `GovTaxID`, `NNTAddress`, `NNTMobile`, `NNTPhone`, `NNTFax`, `PresentBy`, `BusinessRegNo`, `NNTPosition`, `PresentIDNo`, `PresentIDType`, `ContactName`, `ContactPhone`, `ContactEmail`, `Website`, `CANumber`, `CAOrg`, `CAEffDTimeUTCStart`, `CAEffDTimeUTCEnd`, `PackageCode`, `AccNo`, `AccHolder`, `BankName`, `BizType`, `BizFieldCode`, `BizSizeCode`, `RegisterStatus`, `TCTStatus`, `QtyLicense`, `FlagActive`. | **Sơ sài** (chỉ hiện 4/76 cột, không có form Sửa) |
| **8** | **Đại lý & Chiết khấu** (`/masters/dealers`) | `MstDealer` (22 cột) + `MapDealerDiscount`<br>FK: `ProvinceCode -> MstProvince` | `DLCode`, `DLCodeParent`, `NetworkID`, `DLBUCode`, `DLBUPattern`, `DLLevel`, `ProvinceCode`, `DLName`, `DLType`, `DLAddress`, `DLPresentBy`, `DLGovIDNumber`, `DLEmail`, `DLPhoneNo`, `count_MST`, `FlagActive`, `LogLUDTimeUTC`, `LogLUBy` + sub-table `DiscountCode` từ `MapDealerDiscount`. | **Thiếu 18/22 cột, không Sửa/Xóa** |
| **9** | **Khách hàng Hóa đơn NNT** (`/masters/customer-nnt`) | `MstCustomerNNT` (31 cột) + `MstCustomerNNTType`<br>FK: `MST -> MstNNT`, `ProvinceCode`, `DistrictCode`, `GovIDType` | `CustomerNNTCode`, `MST`, `NetworkID`, `AccCenterCode`, `CustomerNNTName`, `CustomerNNTType`, `CustomerMST`, `CustomerNNTAddress`, `CustomerNNTEmail`, `CustomerNNTPhone`, `CustomerNNTFax`, `ContactName`, `ContactPhone`, `ContactEmail`, `CustomerNNTBuyerName`, `BankAccountNo`, `BankName`, `GovIDType`, `GovIDNumber`, `ProvinceCode`, `DistrictCode`, `FlagActive`. | **Thiếu hoàn toàn trên React** |
| **10** | **Phòng ban & Thương hiệu** (`/masters/org-units`) | `MstDepartment` (11 cột) + `MstBrand`<br>FK: `MST -> MstNNT`, `DepartmentCodeParent` | `DepartmentCode`, `DepartmentCodeParent`, `DepartmentBUCode`, `DepartmentLevel`, `MST`, `DepartmentName`, `FlagActive` + `BrandCode`, `BrandName`, `FlagActive`. | **Thiếu 8/11 cột & không Sửa/Xóa** |
| **11** | **Địa giới Hành chính & Thuế/TT** (`/masters/geo-tax`) | `MstCountry`, `MstArea`, `MstProvince`, `MstDistrict`, `MstWard`, `MstGovTaxID`, `MstGovIDType`, `MstVATRate`, `MstPaymentMethods`, `MstNNTType`, `MstInvoiceNNTType` | Mỗi danh mục là **1 sub-tab CRUD đầy đủ** (không gộp chung 1 bảng `catalog` read-only như hiện nay!): đủ mã cha-con (`CountryCode -> AreaCode -> ProvinceCode -> DistrictCode -> WardCode`), `GovTaxID/GovTaxName/ProvinceCode`, `VATRateCode/VATRate/VATDesc`, `PaymentMethodCode/Name`, hỗ trợ cập nhật đơn vị hành chính 2025–2026. | **Quá mỏng** (tab `catalog` gộp chung, 0 CRUD) |

#### Nhóm C — Master Kho, Sản phẩm, Khách hàng, Thiết bị & Truy xuất (5 màn hình)

| # | Tên Màn hình & Route React | Bảng DB & Khóa ngoại (FK) | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1) | Tình trạng Hiện tại |
|---:|---|---|---|---|
| **12** | **Sản phẩm, BOM & Thuộc tính** (`/masters/products`) | `MstProduct` (52 cột), `MstProductGroup`, `MstProductType`, `PrdBOM`, `PrdAttribute`<br>FK: `BrandCode`, `ProductGrpCode`, `VATRateCode` | `ProductCode`, `ProductCodeUser`, `ProductName`, `ProductNameEN`, `ProductBarCode`, `ProductLevelSys`, `ProductCodeRoot/Base`, `BrandCode`, `ProductType`, `ProductGrpCode`, `UnitCode`, `ValConvert`, `FlagSerial`, `FlagLot`, `FlagBuy`, `FlagSell`, `UPBuy`, `UPSell`, `QtyMinSt`, `QtyMaxSt`, `QtyEffSt`, `VATRateCode`, `mvat_VATRate`, `ProductStd`, `ProductExpiry`, `ProductQuyCach`, `ProductOrigin`, `FlagActive` + Tab BOM (`PrdBOM`) + Thuộc tính (`PrdAttribute`). | **Thiếu hoàn toàn màn hình CRUD** |
| **13** | **Kho hàng & Loại Nhập/Xuất** (`/masters/warehouses`) | `MstInventory` (19 cột), `MstInvInType`, `MstInvOutType`<br>FK: `InvCodeParent` | `InvCode`, `InvCodeParent`, `InvBUCode`, `InvLevel`, `InvLevelType`, `InvType`, `InvName`, `InvAddress`, `InvContactName`, `InvContactPhone`, `InvContactEmail`, `FlagIn_Out`, `FlagActive`, `Remark` + Sub-tabs `InvInType`/`InvOutType` (`FlagStatistic`). | **Thiếu hoàn toàn màn hình CRUD** |
| **14** | **Khách hàng, NCC & Đối tác DMS** (`/masters/customers`) | `MstCustomer` (60 cột), `MstCustomerGroup/Type/Source`, `MstPartner` (22 cột)<br>FK: `Province/District/Ward`, `AreaCode` | `CustomerCodeSys`, `CustomerCode`, `CustomerName`, `CustomerNameEN`, `CustomerType`, `CustomerGrpCode`, `CustomerSourceCode`, `CustomerPhoneNo`, `CustomerMobilePhone`, `CustomerEmail`, `CustomerAddress`, `MST`, `GovIDType`, `GovIDNumber`, `ProvinceCode`, `DistrictCode`, `WardCode`, `AreaCode`, `FlagDealer`, `FlagSupplier`, `FlagEndUser`, `BankAccNo`, `BankName`, `FlagActive`. | **Thiếu hoàn toàn màn hình CRUD** |
| **15** | **Thiết bị PDA/POS & Phiên bản App** (`/masters/devices`) | `MstDevice` (14 cột) + `MstNotifyUpdVersion`<br>FK: `NetworkID -> MstSvNetwork` | `DeviceID`, `DeviceCode`, `DeviceName`, `NetworkID`, `OrgID`, `OSVersion`, `AppVersion`, `DeviceDescription`, `FlagActive`, `Remark`, `LogLUDTimeUTC` + `NotifyNo`, `AppType`, `Version`, `FlagForceUpdate`, `UrlDownload`. | **Thiếu hoàn toàn trên React** |
| **16** | **Chuẩn Truy xuất ETemNN & Đánh giá** (`/masters/traceability`) | `MstCTE`, `MstKDE`, `CteKde`, `MstFarm`, `MstGLN`, `MstOrgIDMapGLN`, `MstRatingStandard` | `CTECode/Name`, `KDECode/Name/DataType`, ánh xạ `CteKde`, `FarmCode/Name/ProvinceCode/CertificationNo`, `GLNCode/Name/GPSLat/GPSLong`, `OrgID -> GLNCode`, `RateStandardNo/Name/MaxPoint`. | **Thiếu hoàn toàn trên React** |

#### Nhóm D — Master Thương mại, Hóa đơn, Trình ký & Bảo mật/SaaS (6 màn hình)

| # | Tên Màn hình & Route React | Bảng DB & Khóa ngoại (FK) | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1) | Tình trạng Hiện tại |
|---:|---|---|---|---|
| **17** | **Bảng giá & Chính sách Hoa hồng** (`/masters/pricing-commission`) | `MstPrdPrice` (24 cột + Dtl + 4 bảng Scope), `MstCommissionPolicy` (27 cột + Dtl), `MstOrderType`, `MstPromotionMainType/PrmType` | `PrdPriceCode`, `PrdPriceName`, `EffDateStart`, `EffDateEnd`, `FlagCommon`, `FlagScopeBranch/User/CusType/OrderCreate`, chi tiết giá theo SKU + Chính sách hoa hồng (`CmsPolicyCodeSys`, `CmsPolicyType`, `CmsPolicyName`, tỷ lệ % cho 5 vai trò `Presenter1/2/Telesale/Consultants/Implementer`). | **Thiếu màn hình CRUD** |
| **18** | **Mẫu Hóa đơn, Ký hiệu & Bản quyền HĐĐT** (`/masters/invoice-templates`) | `InvoiceTempGroup`, `InvoiceTempInvoice`, `InvoiceLicense`, `InvoiceCustomField`, `InvoiceDtlCustomField`, `MstInvoiceType` | `InvoiceTGroupCode/Name/TTType`, `TInvoiceCode`, `MST`, `InvoiceType`, `FormNo`, `Sign`, `StartInvoiceNo`, `EndInvoiceNo`, `CurInvoiceNo`, `RegisterDTimeUTC`, `InvoiceLicense` (`TotalQty`, `TotalQtyUsed`, `Qty` còn lại), Trường tùy biến động Header/Detail. | **Thiếu hoàn toàn trên React** |
| **19** | **Loại Hợp đồng, Tỷ giá & Mẫu Trình ký** (`/masters/contracts-templates`) | `MstContractType`, `MstCurrencyEx`, `MstTemplate` (19 cột) + `TplDynamicField` + `TplSignFlow` + `TplSignFlowUser`, `MstApprovalType`, `MstDataType` | `ContractType/Name`, `CurrencyCode/Name/BuyRate/SellRate/TransferRate`, `TplCodeSys`, `CatTplType`, `TplCode`, `TplName`, `TplDesc`, `FlagESign`, `FlagAttachFile`, `TplDynamicFields` (`FieldCode`, `DataType`, `IsRequired`), `TplSignFlows` (`Idx`, `ApprovalType`, `UserCode`, `SlaHours`). | **Thiếu hoàn toàn trên React** |
| **20** | **Tài khoản, Nhóm quyền & Ma trận RBAC** (`/masters/rbac`) | `SysUserAccount` (39 cột), `SysGroup`, `SysUserInGroup`, `SysModules`, `SysObject`, `SysObjectInModules`, `SysSolution`, `SysAccess`, `InosPermission` | Đủ 39 cột `SysUserAccount` (`UserCode`, `UserName`, `EMail`, `PhoneNo`, `MST`, `DepartmentCode`, `Position`, `FlagSysAdmin/DLAdmin/NNTAdmin/SaleAdmin`, `FlagActive`) + **Bảng Ma trận `SysAccess`** tick chọn quyền `(GroupCode × Module × ObjectCode)` + gán `SysUserInGroup`. | **Rất mỏng** (thiếu 34/39 cột User & thiếu Ma trận `SysAccess`) |
| **21** | **Danh sách Đen & Chặn Truy cập** (`/masters/security-blacklist`) | `MstUserBlackList` + `GwIpRule` | `UserCode`, `NetworkID`, `ProviderCode`, `UserName`, `PhoneNo`, `EMail`, `UUID`, `Reason`, `FlagActive` + `GwIpRule` (`RuleType: ALLOW/DENY`, `Cidr`, `ClientId`, `ExpiresAt`). | **Thiếu hoàn toàn trên React** |
| **22** | **Gói SaaS Inos, Mã Giảm giá, Bộ đếm Seq & Danh mục iGoss** (`/masters/saas-system`) | `OSInosPackage`, `OSInosDiscountCode`, `SeqCounter`, `IgossConvType/Status/Priority/Channel/Source/Team/WorkFlow`, `MstCategoryNews/InternalNews` | Quản trị gói SaaS (`Name`, `Price`, `Subscription`, `IsDiscountable`), mã giảm giá (`Code`, `RemainQty`, `DiscountAmount`, hiệu lực), `SeqCounter` (`SequenceType`, `Prefix`, `CurrentVal`), cấu hình SLA ticket `iGoss` & bảng tin nội bộ. | **Thiếu hoàn toàn trên React** |

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI (KPIs, FORMULAS, CHARTS, DRILL-DOWN, EXCEL/PDF)

### 4.1. Kiến trúc Phân tích Dữ liệu & Kết xuất
- **Tách tải truy vấn BI**: Thay vì chạy `Count()` / `Average()` trên bảng `RequestLog` raw mỗi lần mở dashboard, sử dụng bảng tổng hợp **`GwTelemetryRollupHourly`** (cập nhật mỗi 5–15 phút bởi Background Worker) để tính chính xác **P50 / P95 / P99 Latency**, RPS, Bandwidth và Error Budget tức thì (<30ms).
- **Công cụ Xuất File Chuẩn Enterprise**:
  - **Excel (`.xlsx`)**: `ClosedXML`, xuất nhiều sheet có FreezePane, auto-fit cột, định dạng số/tiền tệ `#,##0` chuẩn Việt Nam, lọc theo bộ tiêu chí hiện hành trên màn hình.
  - **PDF (`.pdf`)**: Chuyển sang **`PdfSharpCore`** thuần managed C# + font `DejaVu Sans` (`libfontconfig1 fonts-dejavu-core` trong Dockerfile), **0 MB SkiaSharp** để đảm bảo không bao giờ OOM trên Render Free 512MB khi người dùng xuất liên tiếp.
  - **XML Hóa đơn (`Qinvoice`)**: Sinh chuẩn **TT78 2.1.0**, có modal kiểm định **12 tiêu chí** và đẩy UAT **Hilo CQT**.

### 4.2. Đặc tả 8 Báo cáo Quản trị, Vận hành & Tài chính Bắt buộc

#### Báo cáo 1: Báo cáo Lưu lượng & Hiệu năng Telemetry Cổng API (`/reports/telemetry`)
- **Công thức KPI chuẩn xác**:
  - `TotalRequests = COUNT(RequestLog)` theo `(OrgId, RouteId, ClientId, Window)`
  - `PeakRPS = MAX(RequestsPerMinute / 60.0)`
  - `P50 / P95 / P99 LatencyMs`: Tính bách phân vị thứ 50, 95, 99 trên tập `LatencyMs` (không dùng `AVG` đơn lẻ).
  - `GatewayOverheadMs = AVG(LatencyMs - UpstreamLatencyMs)` (đo độ trễ do chính lớp proxy/auth/rate-limit gây ra).
  - `ErrorRatePct = (COUNT(StatusCode >= 400) * 100.0) / MAX(1, TotalRequests)`
  - `ServerError5xxPct = (COUNT(StatusCode >= 500) * 100.0) / MAX(1, TotalRequests)`
  - `BandwidthMB = SUM(RequestBytes + ResponseBytes) / 1048576.0`
- **Biểu đồ & Drill-down**:
  - Line Chart đa chuỗi: `P50 vs P95 vs P99 Latency (ms)` theo giờ/ngày.
  - Stacked Bar Chart: Lưu lượng `2xx / 4xx / 5xx` theo `Route` và theo giờ trong ngày.
  - **Drill-down**: Click vào bất kỳ điểm thời gian hoặc tuyến nào → chuyển sang `LogsPage` đã lọc sẵn `(Route, TimeWindow, StatusClass)` kèm xem chi tiết `CorrelationId`, `UpstreamUrl`, `ClientIp`.
- **Excel/PDF**: Sheet 1: KPI Tổng hợp; Sheet 2: Hiệu năng P50/P95/P99 theo Tuyến; Sheet 3: Top 20 Endpoint chậm nhất (`Path`).

#### Báo cáo 2: Báo cáo Tuân thủ SLA, Error Budget & Sự cố Upstream (`/reports/sla`)
- **Công thức KPI chuẩn xác**:
  - `AvailabilityPct = (1.0 - (COUNT(StatusCode IN (500,502,503,504)) * 1.0 / MAX(1, ValidRequests))) * 100.0`
  - `ErrorBudgetAllowed = (100.0 - TargetAvailabilityPct) / 100.0 * TotalRequests`
  - `ErrorBudgetBurnPct = (COUNT(Errors5xx) * 100.0) / MAX(1, ErrorBudgetAllowed)`
  - `MTTR_Minutes = AVG(TIMESTAMPDIFF(MINUTE, GwIncident.OpenedAt, GwIncident.ResolvedAt))`
  - `SlaBreachFlag = (AvailabilityPct < TargetAvailabilityPct) OR (P95LatencyMs > P95TargetMs)`
- **Biểu đồ & Drill-down**:
  - Bullet Chart so sánh `Availability thực tế` vs `Target SLA (99.9%)` và `P95 thực tế` vs `P95 Target (ms)` cho từng tuyến.
  - Timeline hiển thị các khoảng thời gian `CircuitState = OPEN` của `GwRouteUpstream`.
  - **Drill-down**: Click vào thanh Tuyến vi phạm SLA → liệt kê chi tiết các `GwIncident` + `RequestLog` lỗi 5xx trong thời điểm sự cố.
- **Excel/PDF**: Báo cáo Biên bản Nghiệm thu SLA hàng tháng gửi Đối tác (kèm phần trăm khấu trừ/phạt nếu có vi phạm `PenaltyPerBreachPct`).

#### Báo cáo 3: Báo cáo Doanh thu Metering API, Quota Overage & Bản quyền SaaS (`/reports/revenue-billing`)
- **Công thức KPI chuẩn xác**:
  - `BaseSubscriptionRevenue = SUM(GwApiPlan.MonthlyBaseFeeVnd)` của các `ApiClient` `ACTIVE` thuộc `GwPartner` trong kỳ.
  - `BillableCalls = COUNT(RequestLog WHERE IsBillable = true AND StatusCode < 500)` (không tính tiền khách hàng khi Gateway/Upstream lỗi `5xx`!).
  - `OverageCalls = MAX(0, BillableCalls - GwApiPlan.MonthlyQuota)`
  - `OverageRevenue = OverageCalls * GwApiPlan.OverageUnitPriceVnd`
  - `SaasLicenseRevenue = SUM(OSInosLicOrder.TotalCost)` với `Status IN ('Approved', 'PAID')`
  - `TotalGrossRevenue = BaseSubscriptionRevenue + OverageRevenue + SaasLicenseRevenue`
  - `ARPU = TotalGrossRevenue / MAX(1, ActivePayingPartners)`
- **Biểu đồ & Drill-down**:
  - Stacked Column Chart theo tháng: `Thuê bao API` + `Cước Overage` + `Bản quyền OSInos`.
  - Donut Chart tỷ trọng doanh thu theo `Tier` đối tác (`Enterprise / Gold / Silver / Bronze`).
  - **Drill-down**: Click vào 1 đối tác → xem bảng kê `GwUsageMonthly` từng `ApiClient` và liên kết sang Hóa đơn điện tử `InvoiceInvoice` đã phát hành.
- **Excel/PDF**: Bảng kê Chi tiết Cước API & Phí Vượt hạn mức theo Đối tác (chuẩn đối soát kế toán).

#### Báo cáo 4: Báo cáo Hoa hồng Đại lý & Công nợ Đối tác (`/reports/commission-debt`)
- **Công thức KPI chuẩn xác**:
  - `NetOrderSales = SUM(OrdOrderSO.TotalValReceivables + OrdOrderDL.TotalValReceivables - OrdOrderSR.TotalValReceivables)` (`OrderStatus = 'APPROVE'`)
  - `CollectedAmount = SUM(PmtPaymentOrder.PmtVal WHERE PmtStatus = 'PROCESSED')`
  - `OutstandingDebt = MAX(0, NetOrderSales - CollectedAmount)`
  - `OverdueDebt = SUM(TotalValRemain WHERE DueDate < Today)`
  - `TotalCommission = SUM(CommissionPresenter1 + CommissionPresenter2 + CommissionTelesale + CommissionConsultants + CommissionImplementer)` trên `RptSvInosLicOrderCommission` (`InosLicPaymentStatuses = 'PAID'`)
  - `CommissionRatioPct = (TotalCommission * 100.0) / MAX(1, SUM(InosLicOrderTotalCost))`
- **Biểu đồ & Drill-down**:
  - Aging Bucket Bar Chart phân tuổi nợ (`0-30 ngày`, `31-60 ngày`, `61-90 ngày`, `> 90 ngày`).
  - Horizontal Bar Chart Top 10 Đại lý (`MstDealer`) theo Doanh số & Hoa hồng thực nhận.
  - **Drill-down**: Click vào Đại lý → xem danh sách đơn hàng `OrdOrderDL`, chứng từ thu tiền `PmtPaymentOrder`, phiếu chi hoa hồng `CmsCommissionPmt` và công nợ `RptDebtSumOfPartner`.

#### Báo cáo 5: Báo cáo An ninh Cổng API, Bất thường Xác thực & Chặn Tấn công (`/reports/security`)
- **Công thức KPI chuẩn xác**:
  - `AuthRejectionCount = COUNT(RequestLog WHERE StatusCode IN (401, 403))`
  - `RateLimitBlockedCount = COUNT(RequestLog WHERE StatusCode = 429)`
  - `SuspiciousIpCount = COUNT(DISTINCT ClientIp HAVING COUNT(StatusCode IN (401,403,429)) >= 20 IN 5m)`
  - `ExpiredOrAgingKeysCount = COUNT(ApiClient WHERE Status = 'ACTIVE' AND (ExpiresAt <= Now+30d OR LastRotatedAt <= Now-90d))`
- **Biểu đồ & Drill-down**:
  - Timeline mật độ `401 / 403 / 429` theo giờ (phát hiện tấn công Brute-Force/Dò API Key).
  - Bảng Top IP & Top Client bị chặn nhiều nhất + nút hành động trực tiếp: **Block IP (`GwIpRule`)** hoặc **Suspend Client**.

#### Báo cáo 6: Báo cáo Webhook Delivery, Tỷ lệ Thành công & DLQ (`/reports/webhooks`)
- **Công thức KPI chuẩn xác**:
  - `WebhookSuccessRatePct = (COUNT(Status = 'DELIVERED') * 100.0) / MAX(1, COUNT(AllDeliveries))`
  - `FirstAttemptSuccessPct = (COUNT(Status = 'DELIVERED' AND AttemptCount = 1) * 100.0) / MAX(1, COUNT(AllDeliveries))`
  - `DlqBacklogCount = COUNT(GwWebhookDelivery WHERE Status = 'DEAD_LETTER')`
  - `AvgWebhookLatencyMs = AVG(LastDurationMs)`
- **Biểu đồ & Drill-down**:
  - Stacked Column: `Delivered / Retrying / DeadLetter` theo từng `EventType` (`qinvoice.issued`, `vinacontract.signed`, `dms.order.approved`).
  - **Drill-down**: Click vào `DEAD_LETTER` → xem `PayloadJson` + `LastResponseBody` + nút **Replay Đơn lẻ / Replay Hàng loạt**.

#### Báo cáo 7: Báo cáo Thuế & Hóa đơn Điện tử Chuẩn TT78 (`BC26/AC` & Bảng kê Đầu ra/Vào) (`/reports/tax-invoices`)
- **Công thức KPI chuẩn xác (kết nối dữ liệu thực của `ReportController` lên React SPA)**:
  - **BC26/AC (`WA_Rpt_InvoiceInvoice_ResultUsed`)**:
    - `K1_TonDauKy = (EndNo - StartNo + 1) - UsedBeforePeriod`
    - `K2_SuDung = COUNT(InvoiceStatus = 'ISSUED')`
    - `K2_XoaBo = COUNT(InvoiceStatus = 'DELETED')`
    - `K2_Huy = COUNT(InvoiceStatus IN ('CANCELED','CANCEL'))`
    - `K3_TonCuoiKy = K1_TonDauKy - (K2_SuDung + K2_XoaBo + K2_Huy)`
  - **Bảng kê Hóa đơn Bán ra (`WA_Rpt_InvoiceSummary_01`)**:
    - Tổng hợp `TotalValInvoice` (chưa VAT), `TotalValVAT` chia theo `VATRate` (`0%, 5%, 8%, 10%, KCT`), `TotalValPmt` theo từng `(MST, FormNo, Sign, Month)`.
  - **Đối soát Đầu ra - Đầu vào & Hilo CQT**:
    - `OutputVAT = SUM(InvoiceInvoice.TotalValVAT WHERE Status IN ('ISSUED','CQT_ACCEPTED'))`
    - `InputVAT = SUM(InvoiceInvoiceInput.TotalValVAT WHERE Status = 'VALID')`
    - `NetVatPayable = MAX(0, OutputVAT - InputVAT)`
    - `TctSyncRatePct = (COUNT(HiloSyncStatus = 'CQT_ACCEPTED') * 100.0) / MAX(1, COUNT(IssuedInvoices))`
- **Biểu đồ & Drill-down**:
  - Donut Chart trạng thái Hilo/CQT; Stacked Bar Doanh thu & VAT hàng tháng.
  - **Drill-down**: Click số hóa đơn → mở Modal **Xem XML TT78 2.1.0 + Kiểm định 12 tiêu chí + Đẩy Hilo CQT** + Tải `.xml` / `.pdf`.

#### Báo cáo 8: Báo cáo Kho, Tem InBrand & Truy xuất Nguồn gốc (`/reports/supply-trace`)
- **Công thức KPI chuẩn xác**:
  - `InventoryValue = SUM(InvInventoryBalance.QtyTotalOK * MstProduct.UPBuy)`
  - `StockoutSkuCount = COUNT(Balance WHERE QtyAvailOK <= MstProduct.QtyMinSt)`
  - `ExpiringLotQty30d = SUM(InvInventoryBalanceLot.QtyAvailOK WHERE ExpiredDate <= Today + 30d)`
  - `BrokenStampRatePct = (SUM(BrokenStampQty) * 100.0) / MAX(1, SUM(InvGenTimes.Qty))`
  - `WarrantyActivationRatePct = (COUNT(InvInventoryVerifiedID WHERE WarrantyDateStart != '') * 100.0) / MAX(1, COUNT(FlagSales = '1'))`
- **Biểu đồ & Drill-down**:
  - Funnel Chart: `Tem phát hành -> Nhập kho -> Ghép thùng -> Xuất bán -> Kích hoạt bảo hành PIN`.
  - Bảng cảnh báo Lô cận hạn FEFO & SKU dưới mức tồn tối thiểu `QtyMinSt`.
  - **Drill-down**: Click `IDNo` hoặc `LotNo` → mở chuỗi truy vết sự kiện `ETemNN` (`EventEvent`) theo `GLN`.

---

## MỤC 5: MA TRẬN QUYỀN HẠN (RBAC ROLES), QUY TẮC TỰ ĐỘNG HÓA & KIỂM SOÁT RỦI RO / PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền Thực thi RBAC (`SysGroup` + `SysObject` + `SysAccess`)

Hệ thống triển khai cơ chế kiểm tra quyền bắt buộc `PermissionGuardFilter` đọc từ `SysUserInGroup` → `SysAccess` (cache Redis 5 phút) trên cả `/api/v1/*` và `/{Controller}/{Action}`. Ký hiệu quyền: **V** (Xem), **C** (Tạo), **U** (Sửa), **D** (Xóa/Khóa), **A** (Duyệt/Ký/Thu hồi), **E** (Xuất Excel/PDF/XML).

| Vai trò (`SysGroup.GroupCode`) | `GW_ROUTE` & Upstream | `GW_CLIENT` & Partner | `GW_WEBHOOK` & Replay | `GW_LOG` & Telemetry | `MST_*` Master Data | `DMS / WMS / TRACE` | `QCONTRACT / QINVOICE` | `BILLING / RPT` | `SYS_RBAC` & IP Rule |
|---|---|---|---|---|---|---|---|---|---|
| **1. `SUPER_ADMIN`** (Chủ nền tảng) | V, C, U, D, A, E | V, C, U, D, A, E | V, C, U, D, A, E | V, E (Toàn hệ) | V, C, U, D, A, E | V, A, E | V, A, E | V, C, U, A, E | V, C, U, D, A, E |
| **2. `TENANT_ADMIN`** (Quản trị Tenant) | V, C, U, D, E (Trong Org) | V, C, U, D, A, E | V, C, U, D, A, E | V, E (Trong Org) | V, C, U, D, E | V, C, U, D, A, E | V, C, U, D, A, E | V, E | V, C, U, D (User Org) |
| **3. `GATEWAY_SRE`** (Kỹ thuật Vận hành) | V, C, U, A (Probe/Circuit), E | V (Masked), A (Emergency Suspend) | V, A (Replay DLQ), E | V, E (Full Telemetry) | V (`Network`, `Device`) | — | — | V (`Telemetry/SLA`) | V, C, U, D (`GwIpRule`, `BlackList`) |
| **4. `PARTNER_MGR`** (Quản lý Đối tác) | V, E | V, C, U (KYC, Sandbox, Rotate) | V, C, U | V (Của Partner) | V, C, U (`Partner`, `Dealer`, `Customer`) | V | V (`QContract` Đối tác) | V (`Plan`, `Webhook`) | — |
| **5. `FINANCE_CTRL`** (Kế toán & Công nợ) | — | V (Masked), A (Suspend Nợ) | — | V (`UsageRollup`) | V (`NNT`, `VAT`, `Price`, `Commission`) | V, A (`DMS/Pmt`) | V, C, U, A (Phát hành HĐ, XML/Hilo) | V, C, A, E (Chốt cước, Duyệt HH) | — |
| **6. `COMPLIANCE_AUDITOR`** (Kiểm toán/Thuế) | V, E | V (Audit KYC, Masked) | V | V, E (Audit Trail) | V (`NNT`, `InvTemp`) | V | V, E (Kiểm định XML TT78, Hash HĐ) | V, E (`BC26/AC`, Công nợ) | V (Audit RBAC) |
| **7. `WMS_TRACE_LEAD`** (Thủ kho & Truy xuất) | — | V (`Device` PDA) | — | V (Log PDA) | V, C, U (`Product`, `Inventory`, `Device`, `CTE/KDE`) | V, C, U, A, E (Kho, InBrand, EQR, ETemNN) | — | V, E (`Supply/Trace`) | — |
| **8. `PARTNER_VIEWER`** (Đối tác Tự phục vụ) | V (Route được cấp Scope) | V (Key của mình), C (Rotate Sandbox) | V, U (Endpoint của mình), A (Replay) | V, E (Log của mình) | — | V (Đơn của mình) | V, A (Ký OTP `QContract` của mình) | V, E (Cước & HĐ của mình) | Đổi mật khẩu/MFA cá nhân |

---

### 5.2. 10 Quy tắc Tự động hóa Vận hành (Automation Rules Engine)

1. **`RULE-01` (Circuit Breaker & Auto-Failover)**: Nếu Upstream nhận `>= 5` lỗi `5xx`/Timeout trong 60s (tỷ lệ lỗi `>= 50%`) → chuyển `CircuitState = OPEN` 30s, tự động định tuyến sang Upstream dự phòng (Priority tiếp theo), ghi `GwIncident` và bắn cảnh báo qua `InosNotification` + Webhook.
2. **`RULE-02` (Active Health Probe)**: Worker chạy mỗi 30 giây kiểm tra `HealthCheckPath` của từng `GwRouteUpstream` (dùng Jitter để tránh dồn kết nối); cập nhật `HealthStatus` (`HEALTHY / DEGRADED / DOWN`) và `LastLatencyMs`.
3. **`RULE-03` (Quota Threshold & Auto-Throttle)**: Đạt 80% / 95% / 100% hạn mức ngày hoặc tháng → gửi cảnh báo (1 lần/ngưỡng/chu kỳ). Nếu `AllowOverage = false` và đạt 100% → tự trả `429`. Nếu 1 IP bị lỗi `401/403` liên tiếp > 30 lần trong 5 phút → tự tạo `GwIpRule` tạm chặn 15 phút và cảnh báo `SecurityAnomaly`.
4. **`RULE-04` (API Key Expiry & Grace Auto-Revoke)**: Job hằng ngày nhắc trước 14 ngày & 3 ngày trước `ExpiresAt`; tự động thu hồi `PrevKeyHash` ngay khi quá mốc `GraceRotationUntil`.
5. **`RULE-05` (DMS Order → WMS Stock Reservation & FEFO Outbound)**: Khi `OrdOrderSO`/`OrdOrderDL` được `APPROVE` → tự động giữ tồn `InvInventoryBalance.QtyBlockOK += Qty` và sinh dự thảo `InvFInventoryOut` phân bổ sẵn lô theo hạn dùng gần nhất (`ExpiredDate ASC`).
6. **`RULE-06` (WMS Outbound → Qinvoice Draft & TT78/Hilo Dispatch)**: Khi `InvFInventoryOut` (`OUT_SALE`) được `APPROVE` → sinh dự thảo `InvoiceInvoice` (tự tính VAT & `<TgTTTBChu>`); khi `ISSUED` → sinh XML TT78 2.1.0, ký `XAdES-BES` và đẩy sang Hilo/CQT.
7. **`RULE-07` (Approval SLA Watchdog & Escalation)**: Mỗi 15 phút kiểm tra `ApprvApprovalWorkFlowUser` quá hạn `DueAtUTC` → nhắc lần 1; quá `2 × SLA` → tự động chuyển tiếp lên cấp quản lý (`EscalatedToUserCode`) và ghi lịch sử bất biến.
8. **`RULE-08` (Webhook Outbox Retry & Auto-Circuit Disable)**: Worker bắn webhook theo lịch lũy tiến `1m → 5m → 15m → 1h → 6h`; nếu fails đủ 5 lần → đẩy `DEAD_LETTER`; nếu subscription lỗi 100% trong 24h (>50 events) → tự tắt (`CIRCUIT_DISABLED`) và báo ticket `iGoss`.
9. **`RULE-09` (Monthly API Metering Billing & Auto-Invoice)**: Ngày 01 hằng tháng lúc `01:00 UTC`, chốt `GwUsageMonthly`, tính cước thuê bao + overage cho từng `GwPartner`, tự sinh hóa đơn `InvoiceInvoice` và gửi Email đối soát.
10. **`RULE-10` (Telemetry Rollup & Retention Purge)**: Mỗi 15 phút tổng hợp `RequestLog` sang `GwTelemetryRollupHourly` (kèm histogram P50/P95/P99); đẩy chi tiết sang OpenSearch (`fleet-events-*`); tự động nén/xóa `RequestLog` chi tiết cũ hơn 30 ngày để giữ DB nhẹ dưới giới hạn Render.

---

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Khía cạnh Pháp lý / An ninh | Quy định Áp dụng 2026 | Biện pháp Thiết kế & Kiểm soát Kỹ thuật trong `MiniGate` |
|---|---|---|
| **Hóa đơn Điện tử & Thuế** | - **Nghị định 123/2020/NĐ-CP**, **Nghị định 70/2025/NĐ-CP** (áp dụng xuyên suốt 2026) và **Thông tư 78/2021/TT-BTC**.<br>- Đầy đủ chuẩn dữ liệu **TT78 2.1.0**, trường `<TgTTTBChu>`, `<NMua>`, ký số **XAdES-BES**, truyền nhận CQT/T-VAN (**Hilo**). | - Xây dựng `Tt78XmlService` sinh XML 2.1.0 + hàm đọc số tiền VNĐ thành chữ chính xác + validator **12 tiêu chí TT78**.<br>- Bổ sung ký số `XAdES-BES` và đẩy thử nghiệm/chính thức **Hilo CQT** (`*.hilo.com.vn`), lưu `MaCQT` & nhật ký truyền nhận.<br>- Khóa cứng hóa đơn đã phát hành (cấm xóa/ghi đè, chỉ cho phép lập Hóa đơn Điều chỉnh / Thay thế liên kết `SourceInvoiceCode`).<br>- Hiển thị nút **`XML TT78 / Hilo`** ngay trên thanh công cụ chính & trên từng dòng của `QinvoicePage`. |
| **Hợp đồng Điện tử & Chữ ký số** | - **Luật Giao dịch điện tử 2023 (số 20/2023/QH15)**: đảm bảo toàn vẹn thông điệp dữ liệu và định danh người ký. | - Lưu `DocumentSha256Hash` của văn bản hợp đồng tại thời điểm phê duyệt & ký; đối soát hash khi tra cứu công khai.<br>- Bắt buộc xác thực **OTP 6 số** (`ContractContractChannelOTP`, TTL 5 phút, khóa sau 5 lần sai) hoặc chữ ký số CA trước khi chuyển trạng thái `SIGNED`.<br>- Nhật ký `ContractContractHistAction` chỉ cho phép ghi thêm (append-only), ghi kèm IP & Timestamp UTC. |
| **Bảo vệ Dữ liệu Cá nhân (PDPD) & An toàn Mạng** | - **Nghị định 13/2023/NĐ-CP** về Bảo vệ dữ liệu cá nhân.<br>- Bảo mật khóa API & dữ liệu định danh (`CCCD`, `SĐT`, `Email`, `Số tài khoản`). | - **Xóa sạch hardcoded secrets** khỏi `clientapp/src/api.js` và `Controllers/`.<br>- Chuyển toàn bộ mật khẩu người dùng sang **PBKDF2-HMAC-SHA256 / Argon2id** với salt ngẫu nhiên.<br>- Lưu API Key bằng **SHA-256 Hash**, chỉ hiện key gốc 1 lần khi cấp/xoay vòng; tự động che `MaskKey` ở mọi bảng UI, Export Excel/PDF và Log.<br>- Che dữ liệu nhạy cảm (`Authorization`, `X-Api-Key`, `Password`, `CCCD`) trước khi ghi Telemetry hoặc OpenSearch. |
| **Truy xuất Nguồn gốc Hàng hóa** | - **Thông tư 02/2024/TT-BKHCN** về quản lý truy xuất nguồn gốc sản phẩm, hàng hóa (`CTE`, `KDE`, `GLN`). | - Bắt buộc liên kết `EventEvent` với mã địa điểm `MstGLN`, mã sự kiện `MstCTE`, thuộc tính `CteKde` và vòng đời tem `InvInventoryVerifiedID`. |
| **Vệ sinh Thương hiệu & Vận hành Bền vững** | - Tuyệt đối **0** chuỗi tên hãng cũ hoặc tiền tố giao diện cũ trên Web, PDF, Excel, XML, Tiêu đề trình duyệt.<br>- Chống OOM Render Free 512MB. | - Chuẩn hóa 100% tên thương hiệu **VinaCore / MiniGate**, đổi sạch các tiền tố class CSS cũ và chuỗi email/tên công ty cũ trong `Seeder.cs` & Services.<br>- Thay `QuestPDF` bằng **`PdfSharpCore`** (`DejaVu Sans`) và tối ưu biến môi trường GC trong `Dockerfile`. |

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB SCHEMA DELTA, API ENDPOINTS, REACT SPA PAGES — WAVE 1/2/3)

Lộ trình được chia làm **3 Wave** tuần tự để đội kỹ thuật có thể triển khai, kiểm thử và nghiệm thu từng bước mà không làm đứt gãy hệ thống đang chạy.

### 6.1. Wave 1 — Chuẩn hóa Pure React SPA, Chống OOM Render & Vệ sinh Bảo mật (Ưu tiên P0)

1. **DB Schema Delta (Wave 1)**:
   - Thêm bảng **`GwPartner`** (18 cột) và **`GwApiPlan`** (16 cột).
   - Mở rộng **`ApiClient`**: thêm `ClientCode`, `PartnerId`, `PlanCode`, `Environment`, `KeyPrefix`, `KeyLast4`, `KeyHash`, `AllowedIpCidrs`, `Status`, `ExpiresAt`, `GraceRotationUntil`, `ApprovedBy`.
   - Bổ sung cột `PasswordSalt`, `PasswordHash`, `MfaEnabled`, `LastLoginAt`, `FailedLoginAttempts` cho `SysUserAccount`, `InosUserProfile`, `MstSvSysUser`, `OSInosUser`.
   - Khắc phục `ITenantContext.OrgId`: phân giải đồng nhất `OrgId` từ JWT `org_id` claim, `ApiClient.OrgId`, Header `orgId` ánh xạ `Org`, hoặc cookie `org_key`.

2. **Backend & Hạ tầng (Wave 1)**:
   - **Xóa sạch 90 file `.cshtml` (`Views/`)**, bỏ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` khỏi `MiniGate.csproj`, đổi `AddControllersWithViews()` → `AddControllers()`.
   - **Xóa 3 file HTML tĩnh** (`wwwroot/bi.html`, `wwwroot/screens/index.html`, `wwwroot/screens/email_guidoitac.html`). Chuyển toàn bộ `[HttpGet] Index()` cũ ở các Controller MVC về redirect `/` hoặc xóa bỏ route Razor, giữ nguyên 100% endpoint `POST /{Controller}/{Action}` phục vụ SPA & đối tác.
   - **Thay `QuestPDF` → `PdfSharpCore`** trong `MiniGate.csproj` và `GatewayExportService.cs`; cập nhật `Dockerfile` thêm `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`, `DOTNET_GCHeapHardLimit=0x10000000`.
   - **Tạo `AuthController` (`/api/v1/auth/login`, `/logout`, `/session`, `/change-password`)** dùng `PBKDF2` + HttpOnly Cookie / OIDC MiniSSO; gỡ bỏ toàn bộ hardcoded tokens/passwords khỏi `clientapp/src/api.js`.
   - **Triển khai `RbacGuardFilter`** đọc `SysUserInGroup` + `SysAccess` và gắn lên các API quản trị & duyệt chứng từ.
   - **Làm sạch 100% từ khóa thương hiệu/hệ thống cũ** trong `Seeder.cs`, `ContractEmailTemplateService.cs`, `App.jsx`, `styles.css`, controllers.

3. **React SPA Pages (Wave 1)**:
   - Nâng cấp `UiKit.jsx`: `<Pagination>` hỗ trợ **`15 / 25 / 50` dòng/trang**; thêm `<ScreenExportBar />` (`Xuất Excel (.xlsx)` & `In / Tải PDF`) cho từng màn hình.
   - Tạo `FleetBiPage.jsx` (`/bi`) thay `wwwroot/bi.html`; nâng cấp Modal Email đối tác trong `QContractPage` dùng API `/api/v1/qcontract/partner-email-preview` và bỏ link sang `/screens/email_guidoitac.html` hay `/EmailContent/GuiDoiTac`.
   - Bổ sung màn hình `/login` & thanh trạng thái phiên thực.

---

### 6.2. Wave 2 — Control Plane API Gateway, Distributed Rate-Limit, Webhook & Master Data 1:1

1. **DB Schema Delta (Wave 2)**:
   - Mở rộng **`GwRoute`** (thêm 14 cột: `RouteCode`, `HttpMethodsAllowed`, `LoadBalancePolicy`, `AuthMode`, `RequireIdempotency`, `MaxPayloadBytes`, `RetryCount`, `CircuitThreshold`, `CircuitBreakSeconds`, `RateLimitOverridePerMin`, `SlaPolicyCode`, `LifecycleStatus`, `Version`, `SunsetDate`).
   - Thêm bảng **`GwRouteUpstream`**, **`GwClientRouteScope`**, **`GwSlaPolicy`**, **`GwIncident`**, **`GwIdempotencyRecord`**, **`GwOutboxEvent`**, **`GwWebhookSubscription`**, **`GwWebhookDelivery`**, **`GwIpRule`**, **`GwTelemetryRollupHourly`**.
   - Mở rộng **`RequestLog`** (thêm `CorrelationId`, `ClientId`, `ClientIp`, `UserAgent`, `RequestBytes`, `ResponseBytes`, `UpstreamLatencyMs`, `GatewayOverheadMs`, `RetryCount`, `ErrorCategory`, `IsBillable`, `IsOverage`, `BillingUnitPrice`).

2. **Backend Services & API Endpoints (Wave 2)**:
   - **`RedisRateLimiterService`**: Token Bucket + Sliding Window + Daily/Monthly Quota trên Redis Lua Script kèm fallback memory khi Redis offline.
   - **`CircuitBreakerRegistry` & `UpstreamLoadBalancer`**: Weighted/Failover LB + Active Health Probe Worker (30s) + Auto-Retry an toàn + `IdempotencyMiddleware`.
   - **`TelemetryChannelWorker` & `TelemetryActionFilter`**: Ghi log bất đồng bộ theo lô 100 bản ghi/2s cho cả `/gw/*` và `/{Ctrl}/{Action}`, tính rollup P50/P95/P99 vào `GwTelemetryRollupHourly`.
   - **`WebhookOutboxWorker`**: Transactional Outbox dispatcher ký `HMAC-SHA256`, backoff 5 lần, chuyển `DEAD_LETTER`.
   - **REST API Control Plane (`/api/v1/gateway/*`)**: Full CRUD + action cho `partners`, `plans`, `routes/{id}/upstreams`, `routes/{id}/probe`, `clients/{id}/scopes`, `clients/{id}/submit-approval`, `clients/{id}/suspend`, `clients/{id}/revoke`, `webhooks`, `webhooks/deliveries/{id}/replay`, `ip-rules`, `incidents`.
   - **REST API Master Data 1:1 (`/api/v1/masters/{entity}/*`)**: Full CRUD + search + filter + `pageSize=15|25|50` + `export.xlsx` + `export.pdf` cho toàn bộ **22 màn hình Master** (đặc biệt bổ sung CRUD cho `MstProduct`, `MstInventory`, `MstCustomer`, `MstDevice`, `MstSvNetwork`, `MstPrdPrice`, `MstCommissionPolicy`, `MstTemplate`, `MstCTE/KDE/Farm/GLN`, `InvoiceTempInvoice`, `SysAccess`, `MstUserBlackList`).

3. **React SPA Pages (Wave 2)**:
   - Tái cấu trúc `App.jsx` thành **6 Phân hệ Chuẩn**:
     - `PartnersPage.jsx`, `PlansPage.jsx`, `WebhooksPage.jsx`, `IncidentsPage.jsx`.
     - Nâng cấp `RoutesPage.jsx` (Upstream Pool, Health Probe, Circuit Breaker toggle) & `ClientsPage.jsx` (One-time Key Reveal, Grace Rotation, Scope ACL picker, IP Allowlist).
     - Xây dựng cụm trang Master 1:1: `MasterDataHubPage.jsx` (hỗ trợ đủ 22 Master screens với bảng cột 1:1, modal form theo nhóm field, phân trang 15/25/50, nút Export riêng) + `RbacMatrixPage.jsx` (Ma trận phân quyền động `SysGroup × SysObject`).

---

### 6.3. Wave 3 — Cross-Module Orchestration, XML TT78/Hilo, Product Center Sync & Billing BI

1. **DB Schema Delta (Wave 3)**:
   - Thêm **`GwBillingPeriod`** & **`GwUsageMonthly`** (hạch toán cước thuê bao + overage hàng tháng).
   - Mở rộng **`InvoiceInvoice`** (`XmlSignedPayload`, `Tt78CheckResultJson`, `MaCqt`, `HiloSyncStatus`, `HiloSyncAtUTC`, `HiloResponseMsg`, `AmountInWordsVN`).
   - Mở rộng **`ContractContract`** (`DocumentSha256Hash`, `RequireOtpSign`, `SignedCertSubject`, `SignedCertSerial`).
   - Mở rộng **`ApprvApprovalWorkFlowUser`** (`SlaHours`, `DueAtUTC`, `EscalatedToUserCode`, `DelegatedToUserCode`).
   - Thêm bảng đồng bộ Product Center (`PrdModel`, `PrdSpec`, `PrdSpecType1/2`, `PrdSpecPrice`, `PrdUnit`) thay thế 15 controller `OS_PrdCenter_*` chưa port.

2. **Backend Orchestration & Compliance (Wave 3)**:
   - **`Tt78XmlService` + `XadesSignService` + `HiloTvanClient`**: Sinh XML TT78 2.1.0, đọc `<TgTTTBChu>`, kiểm định 12 tiêu chí, ký XAdES-BES, đẩy Hilo UAT (`GET /api/v1/qinvoice/{code}/xml-tt78`, `POST .../validate-tt78`, `POST .../push-hilo`).
   - **`OrderToCashOrchestrator`**: Tự động nối `DMS Approve → WMS Reserve/Out (FEFO) → Invoice Draft/Issue → Webhook Outbox`.
   - **`ApprovalSlaWorker`**: Quét bước duyệt `SEQUENTIAL` đúng thứ tự `Idx`, gửi cảnh báo quá hạn SLA và auto-escalate, thực thi callback cập nhật chứng từ gốc.
   - **`BillingRollupWorker`**: Chốt cước cuối tháng + sinh hóa đơn điện tử phí API tự động.
   - **`ReportsController` (`/api/v1/reports/{reportCode}` + `.xlsx` + `.pdf`)**: Phục vụ 8 báo cáo BI (Telemetry P50/P95/P99, SLA & Error Budget, Doanh thu API & SaaS, Hoa hồng & Công nợ, An ninh Cổng, Webhook DLQ, Thuế BC26/AC & Bảng kê, Kho & Tem Truy xuất).

3. **React SPA Pages (Wave 3)**:
   - Bổ sung thanh nút **`XML TT78 / Hilo`** ngay đầu trang chủ `App.jsx` topbar (bên cạnh `Xuất Excel (.xlsx)` & `In / Tải PDF`), đầu trang `QinvoicePage.jsx` và trên từng dòng hóa đơn kèm Modal kiểm định 12 tiêu chí XML.
   - Bổ sung 5 trang Báo cáo & BI chuyên sâu: `TelemetrySlaReportPage`, `BillingRevenueReportPage`, `CommissionDebtReportPage`, `TaxBc26ReportPage` (nối `ReportController`), `SecurityWebhookReportPage`.
   - Nâng cấp `ApprovalsPage` (khóa thứ tự bước, đếm ngược SLA, ủy quyền) và `QContractPage` (xác thực OTP 6 số, hiển thị SHA-256 hash).

---

### 6.4. Cổng Nghiệm thu Go-Live Bắt buộc (Mandatory Verification Checklist)
1. **Pure React SPA**: Xác nhận thư mục `Views/` không còn tồn tại (`0` `.cshtml`), `wwwroot/` chỉ có duy nhất `index.html` (`0` static HTML UI khác), `0` thẻ `<iframe>`. Xóa sạch `wwwroot/assets/index-*` cũ trước `npm run build` → **0 lỗi**.
2. **Backend Build & Test**: `dotnet build -c Release -p:LangVersion=12.0` → **0 lỗi**; `dotnet test` → **100% PASS** (bao gồm 60 test cũ + bộ test mới cho Redis RateLimit, CircuitBreaker, Idempotency, RBAC, TT78 XML, Order-to-Cash, Billing).
3. **Brand & Security Hygiene**: Quét toàn repo và response API đảm bảo **0 chuỗi thương hiệu cũ**, **0 secrets/API keys raw** lộ trên lưới/log/export/Git.
4. **Live Export & Memory Check trên Render Linux**: Kiểm tra endpoint `.xlsx` (`PK`), `.pdf` (`%PDF-` đọc hiển thị chuẩn dấu tiếng Việt `DejaVu Sans`, in 10 lần liên tiếp RAM không quá 320MB), `.xml` (`<HDon` đạt 12/12 tiêu chí TT78 2.1.0 + Hilo).
5. **Live Headless Chrome (`1440×900`)**: Chụp và kiểm tra trực tiếp bằng mắt toàn bộ màn hình chính, xác nhận `scrollWidth <= clientWidth` (0 tràn ngang), `0 console error`, `0 pageerror`, `0 HTTP >= 400`, các nút `Xuất Excel (.xlsx)`, `In / Tải PDF`, `XML TT78 / Hilo` và đủ 22 màn hình Master hiện rõ ngay trên điều hướng.
