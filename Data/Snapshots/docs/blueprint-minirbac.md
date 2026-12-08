# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN — MINIRBAC
## Nền tảng Quản trị Phân quyền RBAC/ABAC Tập trung, Ma trận Đa tổ chức (Multi-Tenant), Kiểm soát Xung đột Quyền (SoD), Yêu cầu Truy cập (IGA) & Kiểm toán Tuân thủ Chuẩn Doanh nghiệp Việt Nam 2026

> **Đối tượng đánh giá**: Ứng dụng `MiniRBAC` (thư mục mã nguồn hiện tại — kiểm toán Read-Only 100%).  
> **Phạm vi kiểm toán mã nguồn thực tế**: Đọc trực tiếp toàn bộ tệp mã nguồn trong repository gồm `MiniRBAC.csproj`, `Dockerfile`, `Program.cs`, `Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/DbUtil.cs`, `Data/TenantContext.cs`, `Data/Seeder.cs`, `Services/RbacService.cs`, `Services/ExportService.cs`, `Services/FleetObs.cs`, `wwwroot/index.html` và bộ kiểm thử `MiniRBAC.Tests/*.cs`.  
> **Chuẩn đối sánh Doanh nghiệp 2026**: Kiến trúc IAM/IGA & Policy Engine chuẩn doanh nghiệp (SAP GRC Access Control, Odoo Security Groups & Record Rules, MISA AMIS System Admin, Base.vn Org & Access, AWS IAM / OPA ABAC) và hệ thống pháp lý Việt Nam 2026 (Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân số 91/2025/QH15 hiệu lực 01/01/2026, Luật An toàn thông tin mạng, Nghị định 53/2022/NĐ-CP, Nghị định 70/2025/NĐ-CP & Thông tư 78/2021/TT-BTC, Luật Kế toán VAS, ISO/IEC 27001:2022).  
> **Kiến trúc đích bắt buộc**: **100% Pure React SPA (`clientapp/` Vite + React + TypeScript → `wwwroot/`) + .NET 8**, xuất báo cáo `.xlsx` (`ClosedXML`) và `.pdf` (`PdfSharpCore` thuần managed C# + font `DejaVu Sans`, chống OOM Render Free 512MB). Tuyệt đối không dùng HTML/JS thuần, Razor `.cshtml` hay `<iframe>`, không có bất kỳ dấu vết thương hiệu cũ.

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN THẲNG THẮN (CURRENT STATE & BRUTAL DIAGNOSIS)

### 1.1. Bức tranh Kiểm đếm Chính xác từ Mã nguồn

Qua đọc trực tiếp toàn bộ mã nguồn hiện hữu của `MiniRBAC` (không suy đoán), quy mô kỹ thuật thực tế của hệ thống hiện rất nhỏ và mỏng:

| Thành phần Kiến trúc | Số liệu Thực tế | Chi tiết Định lượng Kiểm chứng trực tiếp từ Mã nguồn |
|---|---:|---|
| **Thực thể DB (`Models/Entities.cs`, `Data/AppDbContext.cs`)** | **6 `DbSet` (29 cột)** | `Org` (4 cột: `Id`, `Name`, `ApiKey`, `CreatedAt`), `Role` (4 cột: `Id`, `OrgId`, `Code`, `Name`), `Permission` (5 cột: `Id`, `OrgId`, `Code`, `Name`, `Module`), `RolePermission` (4 cột: `Id`, `OrgId`, `RoleCode`, `PermissionCode`), `UserRole` (4 cột: `Id`, `OrgId`, `UserKey`, `RoleCode`), `RbacAuditLog` (8 cột: `Id`, `OrgId`, `Action`, `Actor`, `Target`, `Detail`, `Allowed`, `CreatedAt`). **0 khóa ngoại (`HasForeignKey`)**, **0 bảng ABAC/SoD/Request/Workflow/Review/User**. |
| **DTO / Record (`Program.cs`, `Services/RbacService.cs`)** | **6 record** | `CodeNameDto`, `GrantDto`, `AssignDto` (`RbacService.cs:7-9`) và `LoginDto`, `RegisterOrgDto`, `ImportUserRoleDto` (`Program.cs:336-338`). |
| **API Routes (`Program.cs`)** | **29 Minimal API routes** | Auth/Session (4: `GET /api/auth/config`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`), Identity/Health (2: `GET /api/whoami`, `GET /healthz`), Dashboard (1: `GET /api/dashboard`), Roles (4: `POST/GET /api/roles`, `GET/DELETE /api/roles/{roleCode}`), Permissions (3: `POST/GET /api/permissions`, `DELETE /api/permissions/{permCode}`), Matrix/Grant (3: `GET /api/matrix`, `POST /api/roles/{roleCode}/grant|revoke`), Users/Check (5: `GET /api/users`, `POST /api/users/{userKey}/assign|unassign`, `GET /api/users/{userKey}/permissions`, `GET /api/check`), Audit (1: `GET /api/audit-logs`), Export (2: `/api/v1/export/rbac.xlsx`, `/api/v1/export/rbac-matrix.pdf`), Orgs & Import (4: `GET /api/orgs`, `POST /api/orgs/register`, `POST /api/import/roles`, `POST /api/import/userroles`). |
| **Services (`Services/*.cs`)** | **3 file / 4 class** | `RbacService` (315 dòng), `RbacExportService` (509 dòng — dùng `ClosedXML` + `QuestPDF 2024.12.3`), `FleetObs` + `RedisCache` + `CorrelationMiddleware` (94 dòng — `ICache` đã đăng ký DI nhưng **không hề được `RbacService` gọi**). |
| **Frontend UI (`wwwroot/index.html`)** | **0 màn hình React / 8 tab HTML+JS tĩnh** | **KHÔNG CÓ thư mục `clientapp/`**. Toàn bộ giao diện là **1 file HTML/JS thuần (`wwwroot/index.html`, 1.358 dòng, 88.884 bytes)** tự render bằng nối chuỗi `document.getElementById('app').innerHTML = ...`. Chia 4 nhóm topbar (`Tổng quan`, `Vai trò & Ma trận`, `Người dùng & Kiểm tra`, `Nhật ký & Tổ chức`), **8 tab**, **4 drawer**, **4 modal tạo mới**, **1 modal đăng nhập**, **1 Command Palette (`Ctrl+K`)**. |
| **Dữ liệu Seed (`Data/Seeder.cs`)** | **1 Org, 8 Roles, 28 Permissions, 17 Users (19 UserRoles), 18 AuditLogs** | Org mặc định `VinaCore Demo` (`apiKey: demo-rbac`), 8 vai trò (`ADMIN`, `DEALER`, `SALES`, `ACCOUNTANT`, `WAREHOUSE`, `SERVICE_MGR`, `WARRANTY_SPEC`, `AUDITOR`), 28 quyền trên 9 phân hệ (`Vehicle`: 4, `Parts`: 4, `Sales`: 4, `Finance`: 3, `Service`: 3, `Warranty`: 2, `Form`: 4, `HR`: 2, `System`: 2), 19 lượt gán cho 17 `UserKey` (chú thích dòng 114 ghi 16 nhưng đếm thực tế là 17 email duy nhất), 18 log mẫu. |
| **Kiểm thử Tự động (`MiniRBAC.Tests/*.cs`)** | **6 test cases (2 file)** | `RbacServiceTests.cs` (4 tests mức service trên SQLite in-memory), `ExportTests.cs` (2 tests check magic bytes `PK` và `%PDF-`). **0 integration test HTTP API**, **0 test bảo mật/Tenant/SoD/ABAC**. |

#### Kiểm đếm Chi tiết 8 Tab UI Hiện có trong `wwwroot/index.html`

| Tab UI (`state.tab`) | API Gọi | Tìm kiếm / Lọc | Phân trang `15/25/50` | CRUD Thực tế | Nút Export tại màn hình | Khiếm khuyết Kỹ thuật & Nghiệp vụ Trực tiếp |
|---|---|---|---|---|---|---|
| `dashboard` | `GET /api/dashboard` | Không | Không (fix 10 log) | Xem drawer audit | Có Excel + PDF | Chỉ đếm tổng số đơn giản + 2 biểu đồ SVG; thiếu P50/P95/P99, SoD Risk, PII Exposure, SLA phê duyệt, Billing/Quota. |
| `roles` | `GET/POST/DELETE /api/roles` | Lọc client `roleQ` | **Không** | Tạo + Xóa; **thiếu Sửa** | Có Excel + PDF | Chỉ 4 cột (`Mã`, `Tên`, `Số quyền`, `Người dùng`); không có vai trò cha, loại vai trò, hạn mức duyệt tiền, chủ sở hữu; gõ ô lọc bị mất focus vì `render()` ghi đè toàn DOM (`index.html:1116`). |
| `permissions` | `GET/POST/DELETE /api/permissions` | Lọc `permModule`, `permQ` | **Không** | Tạo + Xóa; **thiếu Sửa** | **THIẾU CẢ 2 NÚT** | Chỉ 4 cột (`Mã`, `Mô tả`, `Phân hệ`, `Vai trò`); không phân loại dữ liệu PII, không `AppCode` nguồn, không `RiskScore`. |
| `matrix` | `GET /api/matrix`, `grant`, `revoke` | Lọc `matrixModule` | **Không** | Click toggle 1 chạm | Có Excel + PDF | Cấp/thu hồi trực tiếp không hỏi xác nhận, không kiểm SoD, không phân trang cột/dòng; PDF bị cắt cứng tối đa 10 vai trò (`ExportService.cs:311`). |
| `users` | `GET /api/users`, `assign`, `unassign` | Lọc `userQ` | **Không** | Gán / Gỡ Role | Có Excel + PDF | Không có danh bạ nhân sự (chỉ group `UserRole`); không có phòng ban, chi nhánh, trạng thái làm việc, ngày hết hạn quyền JIT. |
| `checker` | `GET /api/check` | Datalist đơn | N/A | Chạy check phẳng | **THIẾU** | Chỉ kiểm `(user, permission)` phẳng; thiếu ngữ cảnh ABAC (Chi nhánh, Số tiền, IP, Giờ, Chủ sở hữu bản ghi) và cây giải trình quyết định. |
| `audit` | `GET /api/audit-logs` | Lọc `auditAction`, `auditQ` | **Không** (`limit <= 200`) | Read-only drawer | **THIẾU CẢ 2 NÚT** | Không lọc theo ngày giờ, Actor, kết quả ALLOW/DENY; PDF cắt cứng 15 dòng (`ExportService.cs:210`); thiếu hash chain chống sửa dữ liệu DB. |
| `orgs` | `GET /api/orgs`, `POST /api/orgs/register` | Không | **Không** | Tạo + Chuyển Org; **thiếu Sửa / Xoay Key** | **THIẾU** | **Hiển thị nguyên văn `ApiKey` thô** của toàn bộ Tenant cho mọi user đăng nhập; tạo Org không yêu cầu token xác thực. |

---

### 1.2. Đánh giá Độ trưởng thành Nghiệp vụ (Business Maturity Score): **2.2 / 10**

| Trụ cột Nghiệp vụ | Điểm (/10) | Chẩn đoán Thẳng thắn từ Mã nguồn |
|---|---:|---|
| 1. Kiến trúc Pure React SPA & Render 512MB | **1.5** | **Vi phạm chuẩn Pure React SPA**: hoàn toàn không có `clientapp/`, 100% UI viết bằng HTML/JS thuần trong `wwwroot/index.html` (`1.358` dòng `innerHTML`). `MiniRBAC.csproj` vẫn dùng `QuestPDF 2024.12.3` (native SkiaSharp dễ OOM 512MB) thay vì `PdfSharpCore`; `Dockerfile` thiếu các cờ tiết kiệm RAM `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`. |
| 2. Động cơ RBAC/ABAC & Data Scope | **2.0** | Chỉ hỗ trợ mô hình **RBAC phẳng ALLOW nhị phân** (`User -> Role -> Permission`). **0% ABAC**, **0% Role Hierarchy** (kế thừa vai trò), **0% Explicit DENY**, **0% Org Scope** (chỉ định quyền theo chi nhánh/kho/phòng ban). |
| 3. Vòng đời IGA (Access Request, JIT, Break-Glass, Recertification, JML) | **0.5** | Không có phiếu yêu cầu cấp quyền (`AccessRequest`), không luồng phê duyệt đa cấp, không quyền tạm thời có hạn (`ValidTo`), không chế độ khẩn cấp (`Break-Glass`), không chiến dịch rà soát định kỳ (`AccessReview`), không luồng nhân sự Joiner/Mover/Leaver. |
| 4. Kiểm soát Xung đột Quyền (SoD) & Tuân thủ VN 2026 | **1.5** | Câu chữ NĐ 13/2023/NĐ-CP chỉ nằm ở tiêu đề PDF (`ExportService.cs:248, 415`); thực tế trong DB **0 bảng SoD**, dữ liệu mẫu tự vi phạm SoD (`an.nguyen@vinacore.vn` giữ cả `SALES` + `SERVICE_MGR`; `ACCOUNTANT` gộp cả lập hóa đơn VAT, duyệt giải ngân và chạy bảng lương), không phân loại PII. |
| 5. An ninh, Cô lập Multi-Tenant & Self-RBAC | **1.5** | **Lỗ hổng bảo mật cấp độ nghiêm trọng**: `POST /api/orgs/register` không có `.RequireAuthorization()`; `GET /api/orgs` lộ toàn bộ `ApiKey` thô của mọi tổ chức; middleware `X-Api-Key` cho phép người dùng bất kỳ chuyển sang Tenant khác mà không kiểm tra tư cách thành viên JWT; **0% Self-RBAC** trên toàn bộ 29 API. |
| 6. Hệ thống Master Data 1:1 & Phân trang | **2.5** | Chỉ có 4 màn hình gần giống Master (`roles`, `permissions`, `users`, `orgs`) nhưng thiếu cột nghiệp vụ, thiếu form Edit, thiếu phân trang `15/25/50`, thiếu hơn **10 danh mục Master cốt lõi** (Ứng dụng, API Key, Scope cây đơn vị, User Directory, ABAC Policy, SoD Rule, Mitigation, Workflow). |
| 7. Phân phối Policy, Caching, Telemetry & BI | **2.5** | `RedisCache` (`FleetObs.cs`) bị bỏ không; mỗi lệnh `GET /api/check` chạy truy vấn SQL trực tiếp + `SaveChangesAsync()` ghi log đồng bộ; thiếu Webhook đẩy invalidate cache sang 35 ứng dụng; thiếu 7/8 báo cáo rủi ro, tuân thủ và doanh thu SaaS. |
| **Điểm Trưởng thành Tổng hợp** | **2.2 / 10** | **Kết luận thẳng thắn**: `MiniRBAC` hiện tại mới là **bản demo CRUD 6 bảng kèm 1 file HTML/JS tĩnh**, tuyệt đối chưa thể làm bộ não phân quyền RBAC/ABAC và kiểm toán tuân thủ cho hệ sinh thái doanh nghiệp. |

---

### 1.3. Chẩn đoán Sâu 8 Khuyết tật Cốt tử

1. **Lỗ hổng An ninh Multi-Tenant & Leo thang Đặc quyền (`Program.cs:199-211, 220-332`)**:
   - **Tạo Tenant tự do không xác thực (`Program.cs:326-332`)**: `POST /api/orgs/register` là endpoint duy nhất trong cụm nghiệp vụ quên gắn `.RequireAuthorization()`, cho phép bất kỳ ai tạo rác vô hạn bản ghi `Org`.
   - **Chiếm quyền Cross-Tenant chỉ bằng 2 bước**: Endpoint `GET /api/orgs` (`Program.cs:293-298`) cho phép mọi tài khoản đã đăng nhập (kể cả `DEALER` hay `AUDITOR`) đọc toàn bộ danh sách `Org` kèm **plaintext `ApiKey`** (`o.ApiKey`). Sau đó middleware tại dòng `199-211` mù quáng gán `ITenantContext.OrgId = org.Id` chỉ dựa vào header `X-Api-Key` hoặc cookie `org_key` mà **không hề kiểm tra xem `ClaimsPrincipal` có thuộc `Org` đó hay không**.
   - **Hoàn toàn không có Self-RBAC**: Tất cả 22 route quản trị (`/api/roles`, `/api/permissions`, `/api/roles/{code}/grant`, `/api/users/{key}/assign`, `/api/import/userroles`) chỉ gọi `.RequireAuthorization()` (chỉ cần JWT hợp lệ là qua). Một tài khoản đại lý hoặc nhân viên bình thường chỉ cần gửi `POST /api/users/me/assign` với `{"roleCode":"ADMIN"}` là tự phong làm `ADMIN` toàn hệ thống!
2. **Kiến trúc UI sai chuẩn & Lỗi Trải nghiệm Cơ bản (`wwwroot/index.html`)**:
   - Toàn bộ ứng dụng nằm trong `wwwroot/index.html` không phải React SPA. Không có `clientapp/`, không có component tái sử dụng, không có Vite bundling.
   - Cơ chế `render()` ghi đè toàn bộ `#app` ở mỗi sự kiện `oninput` (`index.html:1116`), khiến người dùng gõ 1 ký tự vào ô tìm kiếm (`roleQ`, `permQ`, `userQ`, `auditQ`) là bị mất tiêu điểm con trỏ (`focus`), không thể gõ liền mạch.
   - 4 màn hình (`permissions`, `checker`, `audit`, `orgs`) thiếu nút `Xuất Excel (.xlsx)` & `In / Tải PDF`; 100% bảng thiếu phân trang `15 / 25 / 50`.
3. **Thắt cổ chai Hiệu năng trên Đường nóng `GET /api/check` (`RbacService.cs:210-221`)**:
   - Mặc dù `FleetObs.cs` đã tích hợp sẵn `ICache` (`StackExchange.Redis`), `RbacService` hoàn toàn không dùng cache. Mỗi lần bất kỳ ứng dụng vệ tinh nào gọi `GET /api/check`, `MiniRBAC` thực hiện 2 truy vấn DB (`UserRoles`, `RolePermissions`) và **1 lệnh `INSERT` đồng bộ `RbacAuditLog` + `SaveChangesAsync()`**. Dưới tải thực tế của 36 app, bảng `RbacAuditLogs` tăng hàng triệu dòng mỗi tuần và nhanh chóng làm nghẽn connection pool PostgreSQL.
   - Hàm `ListUsersAsync()` (`RbacService.cs:223-236`) tải **toàn bộ** `UserRoles` và `RolePermissions` của Org lên RAM rồi `GroupBy` trên C# — sẽ gây cạn kiệt RAM 512MB khi Org có vài nghìn người dùng.
4. **Không có Thực thể ABAC Policy Engine (Attribute-Based Access Control)**:
   - Không thể kiểm soát các kịch bản thực tế tối thiểu của ERP/SaaS Việt Nam 2026:
     - *Giới hạn hạn mức duyệt*: Nhân viên kinh doanh duyệt giảm giá tối đa 3%, Trưởng phòng tối đa 8%, Giám đốc không giới hạn.
     - *Giới hạn phạm vi dữ liệu*: Quản lý xưởng `SERVICE_MGR` chỉ đóng RO của chi nhánh mình phụ trách, không đóng được RO của chi nhánh khác.
     - *Giới hạn môi trường & chống tự duyệt*: Chỉ duyệt chi ngân hàng từ IP văn phòng/VPN trong khung giờ `07:30–19:00` và `resource.createdBy != actor`.
     - *Explicit DENY*: Không có quy tắc phủ quyết tuyệt đối khi phát hiện thiết bị lạ hoặc tài khoản trong thời gian kiểm tra an ninh.
5. **Thiếu Máy Trạng thái Phê duyệt & Rủi ro Xung đột Quyền SoD**:
   - Không có `AccessRequest`, không có quy trình Maker–Checker 4 mắt. Mọi thao tác gán quyền hoặc tick trên Ma trận có hiệu lực tức thời, không lưu lý do nghiệp vụ, không có thời hạn tự thu hồi (JIT), không có Break-Glass cho sự cố khẩn cấp.
   - Bản thân dữ liệu mẫu `Seeder.cs` gộp quyền tạo chứng từ, ký phát hành hóa đơn VAT, duyệt chi và tính lương vào cùng 1 vai trò `ACCOUNTANT` — vi phạm trực diện nguyên tắc tách bạch nhiệm vụ kế toán (SoD).
6. **Thiếu Thực thể Người dùng (`IdentityUser`), Cây Đơn vị (`OrgScopeUnit`) & Vòng đời JML**:
   - `UserRole.UserKey` là chuỗi trần không khóa ngoại; không có trạng thái `OFFBOARDED`/`SUSPENDED`. Khi nhân viên nghỉ việc trên `MiniHR`/`MiniSSO`, quyền trên `MiniRBAC` vẫn còn hiệu lực cho đến khi quản trị viên nhớ ra để gỡ tay.
7. **Không có Quản trị Ứng dụng Vệ tinh & Phân phối Chính sách (Manifest & Webhook)**:
   - Quyền nghiệp vụ của các ứng dụng (`Vehicle`, `Parts`, `Service`, `Warranty`, `Form`, `HR`) đang bị hardcode trong `Seeder.cs` thay vì cho phép từng app đăng ký Manifest chuẩn, đồng bộ phiên bản và nhận sự kiện vô hiệu cache tức thời qua Redis PubSub / Webhook HMAC.
8. **Thiếu Toàn bộ Lớp Báo cáo Quản trị, Rủi ro, Tuân thủ & Doanh thu SaaS**:
   - Chỉ có 1 báo cáo tổng hợp chung (`ExportRbacMatrixPdfAsync` bị cắt tối đa 10 Role và 15 Audit Log). Hoàn toàn thiếu báo cáo SoD, báo cáo tiếp cận dữ liệu cá nhân PII theo NĐ 13/2023 & Luật BVDLCN 2026, báo cáo quyền thừa không dùng 90 ngày, báo cáo hiệu suất SLA phê duyệt, báo cáo P50/P95/P99 PDP và báo cáo chiết tính cước/hạn mức đa tổ chức (Tenant Revenue & Overage Metering).

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END BUSINESS FLOWS & STATE MACHINES)

### 2.1. Sơ đồ Luồng Tổng thể Kiến trúc RBAC/ABAC, SoD & IGA

```mermaid
flowchart TD
    IN["Yêu cầu từ Người dùng hoặc 35 Ứng dụng Vệ tinh (MiniHTC, MiniAccounting, QinvoiceLite, MiniGate)"] --> TYP{"Phân loại Luồng Xử lý"}

    TYP -- "A. Đánh giá Quyền Runtime (PDP API)" --> A1["Xác thực ApiClientKey (SHA-256) / JWT + Ràng buộc Tenant OrgId"]
    A1 --> A2{"Kiểm tra Policy Snapshot Cache (Redis L2 + Memory L1)"}
    A2 -- "Cache Hit" --> A4
    A2 -- "Cache Miss" --> A3["Nạp cây Kế thừa Role + JIT còn hạn + OrgScope + Luật ABAC"]
    A3 --> A4{"Động cơ Đánh giá Đa tầng (Policy Decision Engine)"}
    A4 -- "User Inactive hoặc Khớp Explicit DENY" --> R_DENY["Trả DENY + Mã Rule + Lý do chi tiết"]
    A4 -- "Thiếu quyền RBAC hoặc Sai OrgScope" --> R_DENY
    A4 -- "Đạt RBAC + Đạt Scope + Đạt Điều kiện ABAC (IP, Giờ, Hạn mức, Không tự duyệt)" --> R_ALLOW["Trả ALLOW + Obligations (Che PII / Bắt MFA / Ghi lý do)"]
    R_DENY --> CH_AUD["Đẩy Bounded Channel Async (Ghi Audit Lô + Bộ đếm Anomaly)"]
    R_ALLOW --> CH_AUD

    TYP -- "B. Yêu cầu Cấp quyền & Phê duyệt (IGA Workflow)" --> B1["Tạo Phiếu Yêu cầu (DRAFT -> SUBMITTED): Chọn Role, Scope, Thời hạn JIT, Lý do"]
    B1 --> B2{"Quét trước Xung đột Quyền (SoD Pre-Check)"}
    B2 -- "Xung đột HARD_BLOCK" --> B_SOD["Chuyển luồng Ngoại lệ SoD (Bắt buộc Biện pháp Bù đắp + Compliance duyệt)"]
    B2 -- "Không xung đột hoặc SOFT_WARN" --> B3["Luồng Phê duyệt SLA (L1 Quản lý -> L2 Chủ sở hữu Role -> L3 DPO nếu PII)"]
    B_SOD --> B3
    B3 -- "Quá SLA bước (24h/48h)" --> B_ESC["Tự động Escalate lên Cấp trên / Security Lead"]
    B_ESC --> B3
    B3 -- "Từ chối (REJECTED) hoặc Rút phiếu (CANCELLED)" --> B_END["Đóng phiếu & Ghi nhận Audit Log bất biến"]
    B3 -- "Duyệt đủ cấp (APPROVED)" --> B4["Cấp quyền tự động (PROVISIONED): Ghi UserRoleAssignment + ValidToUtc"]
    B4 --> PUB["Tăng PolicyEpoch Redis + Bắn Webhook HMAC Invalidate Cache"]

    TYP -- "C. Khẩn cấp (Break-Glass), Rà soát Định kỳ & JML" --> C1{"Nghiệp vụ Quản trị Đặc biệt"}
    C1 -- "Break-Glass P1" --> BG1["Kiểm tra Ticket Sự cố + MFA -> Cấp quyền Tối đa 4h (ACTIVE_EMERGENCY)"]
    BG1 --> BG2["Hết giờ tự Thu hồi (AUTO_EXPIRED) -> Bắt buộc Hậu kiểm trong 24h"]
    C1 -- "Recertification (Quý)" --> RV1["Tạo Chiến dịch Rà soát -> Chủ quản Duyệt KEEP / REVOKE / DOWNGRADE"]
    RV1 -- "Quá hạn Chiến dịch" --> RV2["Tự động Thu hồi quyền nhạy cảm chưa xác nhận + Xuất PDF Ký số"]
    C1 -- "Sự kiện JML từ MiniHR/MiniSSO" --> JML["Leaver: Thu hồi 100% quyền ngay | Mover: Lên lịch gỡ Scope cũ sau 48h"]
    JML --> PUB
```

---

### 2.2. Đặc tả 6 Luồng Nghiệp vụ & Bảng Máy Trạng thái Chi tiết

#### Luồng 1: Động cơ Đánh giá Chính sách Runtime Hybrid RBAC + Scope + ABAC (`PolicyDecisionService`)
* **Mục tiêu**: Hỗ trợ đồng thời kiểm tra đơn (`POST /api/v1/pdp/evaluate`), kiểm tra tương thích ngược (`GET /api/check`) và kiểm tra hàng loạt (`POST /api/v1/pdp/evaluate-batch` — tối đa 100 quyền/lần cho SPA của các app vệ tinh).
* **Quy trình Đánh giá 5 tầng (Fail-Fast & Zero-Trust Default Deny)**:
  1. **Tầng 1 — Xác thực Chủ thể & Tổ chức**: Đọc `TenantOrg.Status` và `IdentityUser.Status`. Nếu tổ chức bị `SUSPENDED` hoặc người dùng ở trạng thái `OFFBOARDED` / `SUSPENDED` → trả ngay `DENY` (`SUBJECT_OR_TENANT_INACTIVE`).
  2. **Tầng 2 — Explicit DENY Override**: Đánh giá mọi `AbacPolicyRule` có `Effect == "DENY"` đang hiệu lực khớp `(AppCode, PermissionCode)`. Bất kỳ điều kiện nào khớp (VD: `env.ipCidr NOT IN org.vpnCidrs` đối với nhóm quyền `FINANCE.*`, hoặc đang trong danh sách khóa tạm `UserQuarantine`) → trả ngay `DENY` (`EXPLICIT_DENY_POLICY`), **thắng mọi `ALLOW` kể cả vai trò `ADMIN`**.
  3. **Tầng 3 — Mở rộng Cây Vai trò & Quyền Hạn mức JIT**: Thu thập mọi `UserRoleAssignment` có `Status == ACTIVE` và `ValidFromUtc <= UtcNow <= ValidToUtc`. Duyệt cây phân cấp `ParentRoleCode` (tối đa 5 cấp, chặn vòng lặp khi lưu Role) để tổng hợp tập `EffectiveRoles` và `EffectivePermissions`.
  4. **Tầng 4 — Đối chiếu Phạm vi Dữ liệu (`OrgScopeUnit`)**: Nếu `Permission.RequiresScope == true`, kiểm tra `Resource.ScopeUnitCode`:
     * Lấy `MaterializedPath` của `Resource.ScopeUnitCode` (VD: `/COMP_VN/REG_NORTH/SR_HANOI/`).
     * Hợp lệ nếu tồn tại `Assignment` cấp quyền đó có `ScopeUnitId == null` (toàn công ty) HOẶC `ResourcePath.StartsWith(AssignmentScopePath)`.
  5. **Tầng 5 — Biểu thức ABAC & Obligations**: Chạy bộ thông dịch an toàn (AST không dùng `eval`/`CSharpScript` tránh RCE) trên `ConditionDslJson`:
     * *Kiểm tra ngưỡng nghiệp vụ*: `resource.discountPct <= 5` hoặc `resource.amount <= role.maxApprovalAmountVnd`.
     * *Kiểm tra chống tự duyệt giao dịch*: `resource.createdBy != subject.userKey`.
     * *Kiểm tra khung giờ & mạng*: `env.localHourVN BETWEEN 7 AND 19` và `env.mfaVerified == true`.
     * *Trả kèm `Obligations`*: Nếu quyền gắn `SENSITIVE_PII`, đính kèm `{"maskFields": ["cccd", "phone", "bankNo"], "requireAuditReason": true}`.

#### Luồng 2: Yêu cầu Truy cập, SoD Pre-Check, Phê duyệt SLA & Cấp phát JIT (`AccessRequest`)
* **Bảng Chuyển đổi Trạng thái (State Machine)**:

| Trạng thái Hiện tại | Hành động / Sự kiện | Trạng thái Đích | Điều kiện Bảo vệ (Guard) & Quyền | Tác vụ Hệ thống (Side-Effects) |
|---|---|---|---|---|
| `(Mới)` | Tạo phiếu nháp | `DRAFT` | User đăng nhập (`END_USER_REQUESTER` hoặc `DEPT_MANAGER`) | Sinh `RequestNo` (`AR-YYYYMM-XXXX`), lưu đối tượng nhận quyền, Role, Scope, `DurationHours` (hoặc vĩnh viễn nếu được phép). |
| `DRAFT` | Nộp phiếu (`Submit`) | `SOD_REVIEW` hoặc `PENDING_L1` | Có `BusinessReason` tối thiểu 15 ký tự; `TargetUser.Status == ACTIVE` | Chạy **`SodPreCheck`**: nếu phát hiện xung đột `HARD_BLOCK` chưa có Mitigation → chặn hoặc chuyển `SOD_REVIEW` buộc chọn `MitigationId`; khởi tạo các bước `AccessRequestStep` và đặt `SlaDueAtUtc`. |
| `SOD_REVIEW` | Thẩm định SoD đạt | `PENDING_L1` | User có quyền `COMPLIANCE_AUDITOR` / `DPO_OFFICER` xác nhận `MitigationId` hợp lệ | Ghi nhận ngoại lệ SoD tạm thời gắn với `RequestId`, đẩy thông báo sang người duyệt L1. |
| `PENDING_L1` | Duyệt bước (`Approve`) | `PENDING_L2` hoặc `APPROVED` | `Actor == L1_MANAGER` và **`Actor != Requester && Actor != TargetUser`** | Cập nhật `Step[1].Decision = APPROVE`; nếu không có bước tiếp theo (quyền `LOW`) → chuyển thẳng `APPROVED`. |
| `PENDING_L1` / `PENDING_L2` | Quá `SlaDueAtUtc` | `ESCALATED` | Worker chạy mỗi 15 phút phát hiện `UtcNow > Step.SlaDueAtUtc` | Giữ trạng thái chờ duyệt nhưng gán lại người duyệt sang `EscalationTargetRole`, ghi Audit `AR.ESCALATED` và gửi cảnh báo. |
| `PENDING_L1` / `PENDING_L2` | Yêu cầu bổ sung | `CHANGES_REQUESTED` | Người duyệt nhập ghi chú yêu cầu làm rõ lý do/chứng từ | Cho phép người xin chỉnh sửa và nộp lại (`SUBMIT`). |
| `PENDING_L1` / `PENDING_L2` | Từ chối (`Reject`) | `REJECTED` | Người duyệt nhập `RejectReason` bắt buộc | Đóng phiếu, không cấp quyền, gửi thông báo cho `Requester`. |
| `DRAFT` / `PENDING_*` | Tự rút phiếu (`Cancel`) | `CANCELLED` | `Actor == RequesterUserKey` | Đóng phiếu, giải phóng hàng đợi duyệt. |
| `APPROVED` | Cấp phát tự động | `PROVISIONED` | Trong cùng ACID DB Transaction | Tạo `UserRoleAssignment` (`ValidFromUtc = UtcNow`, `ValidToUtc = DurationHours != null ? UtcNow + DurationHours : null`), tăng `OrgPolicyEpoch`, bắn Webhook `ACCESS_PROVISIONED`. |
| `PROVISIONED` | Hết hạn JIT | `EXPIRED` | `JitExpirationWorker` phát hiện `ValidToUtc <= UtcNow` | Đổi trạng thái Assignment & Request sang `EXPIRED`, xóa cache Redis, bắn Webhook `ACCESS_EXPIRED`. |
| `PROVISIONED` | Thu hồi khẩn cấp (`Revoke`) | `REVOKED` | Quản trị viên / Chủ quản có lý do thu hồi (VD: phát hiện sai sót/đổi nhiệm vụ) | Thu hồi tức thời Assignment (`Status = REVOKED`), vô hiệu phiên SSO/App nếu là quyền `CRITICAL`. |

#### Luồng 3: Truy cập Khẩn cấp (`BreakGlassSession`)
* **Máy trạng thái**: `REQUESTED` → `ACTIVE_EMERGENCY` → `AUTO_EXPIRED` → `POST_REVIEW_PENDING` → `AUDITED_CLOSED` (hoặc `VIOLATION_FLAGGED`).
* **Kiểm soát chặt chẽ**:
  * Yêu cầu bắt buộc: `IncidentTicketNo` (mã sự cố từ hệ thống ITSM/iGoss), `Reason`, xác thực lại MFA, giới hạn `DurationMinutes` tối đa `240 phút` (4 giờ).
  * Chỉ được áp dụng cho tập Role cho phép `AllowBreakGlass = true`.
  * Mọi lượt `PDP Evaluate` khi có phiên khẩn cấp đang bật đều ghi cờ `IsEmergency = true` vào Audit Log và gửi cảnh báo thời gian thực cho `IAM_SECURITY_ADMIN` + `COMPLIANCE_AUDITOR`.
  * Sau khi hết hạn tự động (hoặc thu hồi tay), hệ thống mở hạn **24 giờ** buộc `COMPLIANCE_AUDITOR` thực hiện hậu kiểm đối chiếu log thao tác với biên bản sự cố.

#### Luồng 4: Chiến dịch Rà soát Quyền Định kỳ (`AccessReviewCampaign`)
* **Máy trạng thái**: `DRAFT` → `IN_PROGRESS` → `REMINDER_SENT` → `COMPLETED` hoặc `CLOSED_WITH_AUTO_REVOKE`.
* **Quy trình vận hành**:
  1. Khởi tạo chiến dịch theo quý (`CRITICAL/HIGH/SENSITIVE_PII`) hoặc 6 tháng (`MEDIUM/LOW`), tự động chụp danh sách mọi `UserRoleAssignment` đang hiệu lực kèm số liệu thực tế từ `PermissionUsageStats` (VD: *"90 ngày qua dùng 0 lần"*, *"Đang vướng 1 xung đột SoD"*).
  2. Người rà soát (`DEPT_MANAGER` hoặc `ROLE_OWNER`) chọn quyết định từng dòng: `CERTIFY` (giữ nguyên), `REVOKE` (thu hồi ngay), hoặc `DOWNGRADE` (chuyển sang Role ít quyền hơn).
  3. Khi đóng chiến dịch: các mục `REVOKE`/`DOWNGRADE` thực thi ngay trong 1 transaction; các mục quá hạn chưa xử lý thuộc nhóm `HIGH/CRITICAL` sẽ tự động chuyển `AUTO_REVOKED` (hoặc tạm khóa theo cấu hình Org); xuất bộ hồ sơ PDF ký xác nhận 3 bên (Người rà soát – DPO – Kiểm toán nội bộ).

#### Luồng 5: Tự động hóa Vòng đời Nhân sự JML & Đồng bộ Liên ứng dụng
* **Joiner**: Tiếp nhận hồ sơ nhân sự mới từ `MiniHR`/`MiniSSO` → tra bảng `BirthrightMapping (DepartmentCode, JobTitle)` → tự tạo phiếu hoặc gán tự động vai trò cơ sở ở phạm vi phòng ban tương ứng.
* **Mover**: Khi đổi `PrimaryUnitId` hoặc `JobTitle`, quyền cũ thuộc `ScopeUnitId` cũ tự động gắn mốc thu hồi sau 48h bàn giao (`PENDING_REVOKE`); quản lý bộ phận mới nhận thông báo rà soát lại danh sách quyền.
* **Leaver**: Khi nhận sự kiện `OFFBOARDED` / `SUSPENDED` → thu hồi 100% `UserRoleAssignment`, hủy mọi `AccessRequest` đang chờ, đẩy sự kiện **`IDENTITY_REVOKED`** qua `WebhookOutboxEvents` tới `MiniSSO` (hủy token/session), `MiniGate` (thu hồi API key cá nhân) và các ứng dụng vệ tinh (`MiniHTC`, `MiniAccounting`, `QinvoiceLite`, `MiniWMS`).

#### Luồng 6: Phiên bản Hóa Chính sách, Mô phỏng "What-If" & Khôi phục (`PolicySnapshot`)
* Thay đổi trực tiếp trên Ma trận `RolePermission` hoặc `AbacPolicyRule` ở quy mô lớn (`>= 10` quyền hoặc động vào quyền `CRITICAL`) bắt buộc đi qua luồng: `DRAFT` → `SIMULATED` (hệ thống tính toán chính xác: *"Thay đổi này làm 14 user mất quyền `SERVICE.RO.CLOSE`, phát sinh 2 cảnh báo SoD mới"*) → `PUBLISHED` (tự động lưu `PolicySnapshot` có `ChecksumSha256`) → Hỗ trợ **1-Click Rollback** về bất kỳ `PolicySnapshot` nào trước đó nếu phát hiện lỗi cấu hình diện rộng.

---

### 2.3. Ma trận Xử lý Ngoại lệ & Tình huống Biên (Exception & Edge-Case Handling)

| Tình huống Ngoại lệ / Biên | Hậu quả Nếu Bỏ qua | Cơ chế Xử lý Chuẩn Enterprise trên `MiniRBAC` |
|---|---|---|
| **1. Redis mất kết nối hoặc lag mạng** | Toàn bộ 35 app gọi `/api/check` bị lỗi `500` hoặc sập theo dây chuyền. | `RbacCacheService` tự động fallback sang **`IMemoryCache` L1 TTL 15 giây** + đọc DB Read-Only; gắn header `X-Policy-Cache: fallback-l1` và bật cảnh báo SRE. |
| **2. Quản trị viên vô tình xóa hoặc gỡ quyền `RBAC.POLICY.MANAGE` của vai trò `ADMIN` cuối cùng** | Toàn bộ tổ chức bị tự khóa khỏi hệ thống (Self-Lockout), không ai vào sửa lại được ma trận. | **Lockout Guard**: Tầng `RbacService` chặn cứng thao tác xóa Role `ADMIN`, chặn thu hồi `RBAC.POLICY.MANAGE` hoặc gỡ người dùng cuối cùng khỏi vai trò quản trị hệ thống của Org (`409 LAST_ADMIN_PROTECTION`). |
| **3. Vòng lặp kế thừa Vai trò (`Role A -> Role B -> Role A`)** | Đệ quy tính quyền hiệu lực bị `StackOverflowException` làm sập container `.NET`. | Kiểm tra **DAG Cycle Detection (BFS)** trước khi lưu `ParentRoleCode`; giới hạn độ sâu cây kế thừa tối đa `5 tầng`. |
| **4. Nghẽn DB khi 35 app gửi 5.000 lệnh `CHECK/phút`** | Ghi đồng bộ `RbacAuditLog` làm cạn connection pool PostgreSQL và tăng tail-latency lên vài giây. | Tách đường ghi Audit của `CHECK` qua **`BoundedChannel` Async Batch Writer** (gom 100 bản ghi hoặc 500ms ghi 1 lệnh `INSERT` lô) + tổng hợp thống kê vào `PermissionUsageStats`; chỉ ghi Audit đồng bộ với các lệnh làm thay đổi chính sách (`GRANT`, `REVOKE`, `APPROVE`, `BREAK_GLASS`). |
| **5. Người duyệt vắng mặt / nghỉ phép khi phiếu `AccessRequest` đang chờ** | Phiếu xin quyền khẩn cho dự án bị treo vô thời hạn. | Hỗ trợ **`ApproverDelegation`** (ủy quyền duyệt theo khoảng ngày) và **`ApprovalSlaEscalationWorker`** tự động chuyển bước lên cấp quản lý kế tiếp khi quá `SlaHours`. |
| **6. Hai quản trị viên cùng sửa Ma trận / Phê duyệt 1 phiếu đồng thời** | Ghi đè cấu hình lẫn nhau hoặc cấp trùng 2 `UserRoleAssignment`. | Áp dụng **Optimistic Concurrency (`RowVersion` / `xmin`)** và khóa transaction trên cặp `(OrgId, UserKey, RoleCode, ScopeUnitId)` kèm Unique Index lọc theo trạng thái `ACTIVE`. |
| **7. Xoay vòng API Key cho ứng dụng Production đang chạy** | Cắt key cũ đột ngột khiến app vệ tinh bị `401` hàng loạt. | Cơ chế **Dual-Key Grace Rotation**: sinh `Key mới` đồng thời giữ hiệu lực `Key cũ` tới mốc `GraceUntilUtc` (24h–72h) để app kịp cập nhật biến môi trường không downtime. |
| **8. In PDF Ma trận lớn (> 50 Role / > 500 User) trên Render Free 512MB** | `QuestPDF` (SkiaSharp) tràn bộ nhớ gây crash `502/503`; bản hiện tại cắt bớt còn 10 Role làm sai sự thật kiểm toán. | Chuyển sang **`PdfSharpCore`** (thuần managed C#), tự động chia nhiều bảng ngang theo nhóm 8 Role/trang (không cắt mất dữ liệu) và giới hạn xuất PDF trực tuyến tối đa 2.000 dòng (lớn hơn khuyến nghị tải `.xlsx` streaming). |

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 COLUMNS, CRUD, PAGINATION 15/25/50, EXCEL/PDF)

Toàn bộ **12 màn hình Master Data** dưới đây phải hiển thị rõ ràng theo nhóm nghiệp vụ ngay trên **Sidebar React SPA** (có ô lọc nhanh danh mục). Mỗi màn hình **BẮT BUỘC** có:
1. Đủ 100% cột nghiệp vụ 1:1 (lưới hiển thị cột chính + Drawer/Modal Thêm–Sửa hiển thị đủ toàn bộ cột và FK Picker).
2. CRUD thật xuống PostgreSQL/SQLite có kiểm tra ràng buộc toàn vẹn (không xóa cứng bản ghi đang phát sinh lịch sử/chứng từ, dùng khóa mềm `IsActive = false`) và Toast báo kết quả.
3. Ô Tìm kiếm + Bộ lọc đa tiêu chí + **Phân trang chuẩn `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`).
4. Hai nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** ngay trên thanh công cụ đầu màn hình đó (cùng thanh công cụ trang chủ).

| # | Tên Màn hình Master & Route React | Bảng DB & Khóa ngoại (FK) | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1 Columns) | Tình trạng Hiện tại |
|---:|---|---|---|---|
| **1** | **Tổ chức & Thuê bao SaaS** (`/masters/orgs`) | `TenantOrgs` *(Nâng cấp `Orgs`)*<br>Không phụ thuộc bảng cha | `Id` (Guid PK), `OrgCode` (Unique), `Name`, `TaxCode` (MST), `PlanTier` (`STARTER \| GROWTH \| ENTERPRISE`), `MaxSeats` (int), `MonthlyApiQuota` (bigint), `MonthlyBaseFeeVnd` (decimal), `SsoTenantSlug`, `DpoName`, `DpoEmail`, `ComplianceProfile` (`VN_PDPL_2026 \| ISO27001`), `Status` (`TRIAL \| ACTIVE \| SUSPENDED`), `CreatedAtUtc`, `UpdatedAtUtc`. | **Rất mỏng & Lộ secret** (chỉ có 4 cột, lộ `ApiKey`, thiếu Sửa/Gói cước/DPO) |
| **2** | **Ứng dụng Vệ tinh & Manifest** (`/masters/apps`) | `RegisteredApps` *(Mới)*<br>FK: `OrgId -> TenantOrgs`, `OwnerUserKey -> IdentityUsers` | `Id` (PK), `OrgId`, `AppCode` (Unique: `MINIHTC`, `QINVOICELITE`...), `AppName`, `AppCategory` (`ERP \| TAX \| HRM \| GATEWAY \| OPS`), `BaseUrl`, `WebhookCallbackUrl`, `WebhookSecretHash` (ẩn), `ManifestVersion`, `LastManifestSyncUtc`, `HealthStatus` (`ONLINE \| DEGRADED \| OFFLINE`), `OwnerUserKey`, `IsActive`, `CreatedAtUtc`. | **Thiếu hoàn toàn** (đang hardcode tên app trong `Seeder.cs`) |
| **3** | **Khóa API Dịch vụ (API Keys)** (`/masters/api-keys`) | `ApiClientKeys` *(Tách từ `Org.ApiKey`)*<br>FK: `OrgId`, `AppId -> RegisteredApps` | `Id` (PK), `OrgId`, `AppId`, `KeyName`, `KeyPrefix` (`rbc_live_8a3f`), `KeyLast4`, `KeyHash` (SHA-256, không trả về UI), `AllowedScopes` (`pdp:check,matrix:read`), `IpAllowlistCidr`, `RateLimitPerMin`, `ExpiresAtUtc`, `GraceUntilUtc` (khi xoay vòng), `LastUsedAtUtc`, `Status` (`ACTIVE \| ROTATING \| REVOKED`), `CreatedBy`, `CreatedAtUtc`. | **Thiếu hoàn toàn** (đang dùng chung 1 `ApiKey` thô trên `Org`) |
| **4** | **Cơ cấu Tổ chức & Phạm vi Dữ liệu** (`/masters/scopes`) | `OrgScopeUnits` *(Mới)*<br>FK: `OrgId`, `ParentUnitId -> OrgScopeUnits`, `ManagerUserKey -> IdentityUsers` | `Id` (PK), `OrgId`, `UnitCode` (Unique), `UnitName`, `UnitType` (`COMPANY \| REGION \| BRANCH \| WAREHOUSE \| DEPARTMENT`), `ParentUnitId`, `MaterializedPath` (`/COMP_VN/HN/`), `CostCenterCode`, `ManagerUserKey`, `IsActive`, `CreatedAtUtc`. | **Thiếu hoàn toàn** (chưa phân quyền theo chi nhánh/kho) |
| **5** | **Danh bạ Định danh Người dùng** (`/masters/users-directory`) | `IdentityUsers` *(Mới)*<br>FK: `OrgId`, `PrimaryUnitId -> OrgScopeUnits`, `ManagerUserKey -> IdentityUsers` | `Id` (PK), `OrgId`, `UserKey` (Unique email/sub), `EmployeeCode`, `FullName`, `JobTitle`, `PrimaryUnitId`, `ManagerUserKey`, `EmploymentType` (`FULLTIME \| CONTRACTOR \| DEALER \| SERVICE_ACCT`), `ClearanceLevel` (`1..4`), `MfaEnabled`, `Status` (`ACTIVE \| ON_LEAVE \| SUSPENDED \| OFFBOARDED`), `LastLoginUtc`, `LastReviewedUtc`, `OffboardedAtUtc`. | **Thiếu hoàn toàn** (`UserRole` chỉ lưu chuỗi `UserKey` tự do) |
| **6** | **Danh mục Vai trò & Phân cấp** (`/masters/roles`) | `Roles` *(Nâng cấp từ 4 lên 15 cột)*<br>FK: `OrgId`, `ParentRoleCode -> Roles`, `OwnerUserKey -> IdentityUsers` | `Id` (PK), `OrgId`, `Code` (Unique), `Name`, `Description`, `RoleType` (`SYSTEM \| BUSINESS \| EMERGENCY_JIT`), `ParentRoleCode` (kế thừa DAG), `RiskLevel` (`LOW \| MEDIUM \| HIGH \| CRITICAL`), `MaxApprovalAmountVnd` (decimal?), `RequireMfaForAssign` (bool), `AllowBreakGlass` (bool), `MaxJitHours` (int?), `OwnerUserKey`, `IsReviewRequired` (bool), `IsActive`, `UpdatedAtUtc`. | **Rất mỏng** (chỉ 4 cột, thiếu Sửa, thiếu kế thừa, thiếu mức rủi ro) |
| **7** | **Danh mục Quyền Chức năng** (`/masters/permissions`) | `Permissions` *(Nâng cấp từ 5 lên 13 cột)*<br>FK: `OrgId`, `AppCode -> RegisteredApps` | `Id` (PK), `OrgId`, `Code` (Unique), `Name`, `Description`, `AppCode`, `Module`, `ResourceType` (`INVOICE \| RO \| ORDER \| PAYROLL \| USER \| POLICY`), `ActionVerb` (`VIEW \| CREATE \| UPDATE \| APPROVE \| SIGN \| EXPORT \| DELETE`), `DataClassification` (`PUBLIC \| INTERNAL \| BASIC_PII \| SENSITIVE_PII \| FINANCIAL_CRITICAL`), `RiskScore` (`1..100`), `RequiresScope` (bool), `IsActive`. | **Rất mỏng** (chỉ 5 cột, thiếu Sửa, thiếu Export, thiếu phân loại PII) |
| **8** | **Gán Vai trò Theo Phạm vi & Thời hạn** (`/masters/assignments`) | `UserRoleAssignments` *(Nâng cấp `UserRoles`)*<br>FK: `OrgId`, `UserKey -> IdentityUsers`, `RoleCode -> Roles`, `ScopeUnitId -> OrgScopeUnits`, `SourceRequestId -> AccessRequests` | `Id` (PK), `OrgId`, `UserKey`, `RoleCode`, `ScopeUnitId` (nullable = toàn Org), `AssignmentSource` (`DIRECT_ADMIN \| ACCESS_REQUEST \| JML_BIRTHRIGHT \| BREAK_GLASS`), `SourceRequestId`, `ValidFromUtc`, `ValidToUtc` (nullable = không giới hạn), `Status` (`ACTIVE \| PENDING_REVOKE \| EXPIRED \| REVOKED`), `GrantedBy`, `GrantReason`, `RevokedAtUtc`, `RevokedBy`, `CreatedAtUtc`. | **Rất mỏng** (chỉ có 4 cột phẳng không Scope, không JIT, không lý do) |
| **9** | **Kho Quy tắc Chính sách ABAC** (`/masters/abac-policies`) | `AbacPolicyRules` *(Mới)*<br>FK: `OrgId`, `AppCode -> RegisteredApps` | `Id` (PK), `OrgId`, `PolicyCode` (Unique), `PolicyName`, `Description`, `AppCode`, `TargetPermissionPattern` (VD: `FINANCE.*`), `Effect` (`DENY \| ALLOW`), `Priority` (int), `ConditionDslJson` (IP, Giờ, Phòng ban, Ngưỡng tiền, Chống tự duyệt), `ObligationsJson`, `EffectiveFromUtc`, `EffectiveToUtc`, `Status` (`DRAFT \| ACTIVE \| DISABLED`), `Version`, `CreatedBy`, `UpdatedAtUtc`. | **Thiếu hoàn toàn** (0% ABAC) |
| **10** | **Ma trận Quy tắc Xung đột (SoD)** (`/masters/sod-rules`) | `SodConflictRules` *(Mới)*<br>FK: `OrgId`, `DefaultMitigationId -> MitigatingControls` | `Id` (PK), `OrgId`, `RuleCode` (Unique), `RuleName`, `Description`, `ConflictType` (`PERM_PAIR \| ROLE_PAIR`), `LeftCode`, `RightCode`, `Severity` (`CRITICAL \| HIGH \| MEDIUM`), `EnforcementMode` (`HARD_BLOCK \| REQUIRE_MITIGATION \| WARN_ONLY`), `ComplianceRef` (`VAS \| TT78 \| ISO27001 \| PDPL_2026`), `DefaultMitigationId`, `IsActive`, `CreatedAtUtc`. | **Thiếu hoàn toàn** (0% kiểm soát xung đột SoD) |
| **11** | **Biện pháp Kiểm soát Bù đắp** (`/masters/mitigations`) | `MitigatingControls` *(Mới)*<br>FK: `OrgId`, `ControlOwnerKey -> IdentityUsers` | `Id` (PK), `OrgId`, `ControlCode` (Unique), `ControlName`, `Description`, `ControlMethod` (`DAILY_RECONCILIATION \| AUDIT_REVIEW \| DUAL_SIGN_OFF \| MANAGER_AUDIT`), `FrequencyDays` (int), `ControlOwnerKey`, `EvidenceRequirement`, `MaxExceptionDays` (int), `IsActive`, `CreatedAtUtc`. | **Thiếu hoàn toàn** |
| **12** | **Luồng Phê duyệt & Quy tắc JML** (`/masters/workflows`) | `ApprovalWorkflowDefs` & `BirthrightRules` *(Mới)*<br>FK: `OrgId`, `UnitId -> OrgScopeUnits`, `RoleCode -> Roles` | **Workflow**: `Id`, `OrgId`, `WorkflowCode`, `WorkflowName`, `TargetRiskLevel`, `TargetDataClass`, `StepsJson` (`L1 -> ROLE_OWNER -> DPO`), `SlaHoursPerStep`, `EscalationTargetRole`, `AutoRejectAfterHours`, `AllowSelfApprove` (cứng `false`), `IsActive`.<br>**Birthright**: `Id`, `OrgId`, `DepartmentUnitId`, `JobTitlePattern`, `RoleCode`, `ScopeMode` (`OWN_UNIT \| SUBTREE`), `IsActive`. | **Thiếu hoàn toàn** |

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI (KPIs, FORMULAS, CHARTS, DRILL-DOWN, EXCEL/PDF)

### 4.1. Nguyên tắc Kết xuất & Chống Quá tải
* Mọi báo cáo đọc dữ liệu từ bảng tổng hợp định kỳ (`PermissionUsageStats`, `TenantUsageMonthly`, `PdpTelemetryRollupHourly`) thay vì quét trực tiếp toàn bộ bảng `RbacAuditLogs` raw.
* Mỗi màn hình báo cáo đều có bộ lọc `(Từ ngày – Đến ngày, Ứng dụng, Đơn vị/Chi nhánh, Mức rủi ro)`, đồ thị tương tác **Drill-down** tới từng bản ghi cụ thể, và 2 nút **`Xuất Excel (.xlsx)`** (`ClosedXML`) + **`In / Tải PDF`** (`PdfSharpCore` + `DejaVu Sans`, ký xác nhận 3 bên: Người lập – DPO/Kiểm soát nội bộ – Lãnh đạo).

### 4.2. Đặc tả 8 Báo cáo Quản trị, Tuân thủ & Doanh thu Bắt buộc

#### Báo cáo 1: Dashboard Điều hành An ninh Phân quyền & Vệ sinh Truy cập (`/reports/hygiene-scorecard`)
* **KPI & Công thức Chính xác**:
  * `LeastPrivilegeIndexPct` = `(1 - (COUNT(UnusedAssignments90d) / MAX(1, COUNT(ActiveAssignments)))) × 100.0`
  * `ZeroTrustCoveragePct` = `(COUNT(Permissions WHERE RiskScore > 0 AND DataClassification != '') / MAX(1, COUNT(ActivePermissions))) × 100.0`
  * `MTTP_Hours` (Mean Time to Provision) = `AVG(TIMESTAMPDIFF(HOUR, SubmittedAtUtc, ProvisionedAtUtc))` trên các `AccessRequest` hoàn tất trong kỳ.
  * `MTTR_Leaver_Minutes` = `AVG(TIMESTAMPDIFF(MINUTE, IdentityUser.OffboardedAtUtc, Assignment.RevokedAtUtc))` (Mục tiêu SLA: `< 15 phút`).
  * `DirectAdminBypassPct` = `(COUNT(AssignmentSource == 'DIRECT_ADMIN' AND Role.RiskLevel IN ('HIGH','CRITICAL')) / MAX(1, COUNT(NewAssignments))) × 100.0` (Cảnh báo đỏ nếu `> 5%`).
* **Biểu đồ & Drill-down**: Gauge điểm Vệ sinh Truy cập (`0–100`), Stacked Column theo Phân hệ tách `CRITICAL/HIGH` vs `MEDIUM/LOW`; click cột để lọc danh sách `IdentityUsers` đang giữ quyền rủi ro cao.

#### Báo cáo 2: Báo cáo Rủi ro Xung đột Quyền SoD & Ngoại lệ Bù đắp (`/reports/sod-risk`)
* **KPI & Công thức Chính xác**:
  * `TotalActiveSodConflicts` = Số cặp `(UserKey, SodRuleId)` có quyền hiệu lực đồng thời cả `LeftCode` và `RightCode`.
  * `UnmitigatedCriticalCount` = `COUNT(ActiveSodConflicts WHERE Severity == 'CRITICAL' AND ActiveExceptionId IS NULL)` (Chuẩn kiểm toán = `0`).
  * `WeightedSodRiskScore` = `SUM(CASE Severity WHEN 'CRITICAL' THEN 10 WHEN 'HIGH' THEN 5 ELSE 2 END)` trên toàn bộ xung đột chưa có kiểm soát bù đắp.
  * `ExpiringMitigations14d` = Số `UserSodExceptions` hết hạn hoặc quá hạn nộp bằng chứng kiểm soát trong 14 ngày tới.
* **Biểu đồ & Drill-down**: Heatmap `Đơn vị/Phòng ban × Mức độ nghiêm trọng SoD`; bảng danh sách nhân sự vi phạm kèm nút **Thu hồi 1 chạm** hoặc **Mở phiếu Kiểm soát Bù đắp**.

#### Báo cáo 3: Báo cáo Kiểm soát Tiếp cận Dữ liệu Cá nhân (VN PDPL 2026 / NĐ 13/2023) (`/reports/pdpl-pii`)
* **KPI & Công thức Chính xác**:
  * `SensitivePiiHolders` = `COUNT(DISTINCT UserKey)` đang có quyền hiệu lực mang nhãn `SENSITIVE_PII` hoặc `BASIC_PII`.
  * `ExternalPiiExposureCount` = `COUNT(DISTINCT UserKey WHERE EmploymentType IN ('CONTRACTOR','DEALER') AND HasPiiPermission == true)` (cảnh báo rủi ro rò rỉ dữ liệu khách hàng qua đại lý/cộng tác viên).
  * `OverduePiiReviewCount` = `COUNT(PiiAssignments WHERE LastReviewedUtc IS NULL OR LastReviewedUtc < UtcNow - 90d)`.
  * `PiiOffHoursAccessCount` = `COUNT(AuditLogs WHERE DataClass == 'SENSITIVE_PII' AND Allowed == true AND (HourVN < 7 OR HourVN > 19))`.
* **Biểu đồ & Drill-down**: Treemap quyền PII theo Ứng dụng (`MiniCSKH`, `MiniHR`, `MiniInsurance`, `MiniDMS`) & Chi nhánh; nút xuất phụ lục PDF hồ sơ Đánh giá tác động xử lý dữ liệu cá nhân (DPIA).

#### Báo cáo 4: Báo cáo Quyền Thừa, Tài khoản Ngủ đông & Lãng phí Quyền (`/reports/dormant-unused`)
* **KPI & Công thức Chính xác**:
  * `UnusedEntitlementRatePct` = `(COUNT(ActiveUserPermissions WHERE AllowCount90d == 0) / MAX(1, COUNT(ActiveUserPermissions))) × 100.0`
  * `DormantPrivilegedUsers` = `COUNT(IdentityUsers WHERE Status == 'ACTIVE' AND HasHighOrCriticalRole == true AND LastLoginUtc < UtcNow - 30d)`
  * `ZombieOffboardedWithAccess` = `COUNT(DISTINCT UserKey WHERE IdentityUser.Status == 'OFFBOARDED' AND ActiveAssignments > 0)` (Phải luôn = `0`).
  * `EstimatedSeatWasteVnd` = `SUM(UnusedOrDormantSeats × OrgPlan.ExtraSeatPriceVnd)`
* **Biểu đồ & Drill-down**: Pareto Top 10 Role chứa nhiều quyền không sử dụng nhất; cho phép tích chọn nhiều dòng để khởi tạo ngay **Chiến dịch Thu hồi Quyền Thừa**.

#### Báo cáo 5: Báo cáo Hiệu suất Luồng Yêu cầu Truy cập & Điểm nghẽn SLA (`/reports/request-sla`)
* **KPI & Công thức Chính xác**:
  * `StepSlaCompliancePct` = `(COUNT(AccessRequestSteps WHERE DecidedAtUtc <= SlaDueAtUtc) / MAX(1, COUNT(CompletedSteps))) × 100.0`
  * `EscalationRatePct` = `(COUNT(AccessRequests WHERE WasEscalated == true) / MAX(1, COUNT(SubmittedRequests))) × 100.0`
  * `RejectionRatePct` = `(COUNT(AccessRequests WHERE Status == 'REJECTED') / MAX(1, COUNT(ClosedRequests))) × 100.0`
  * `AvgWaitHoursByApprover` = `AVG(TIMESTAMPDIFF(HOUR, StepCreatedAtUtc, DecidedAtUtc))` nhóm theo từng `ActorUserKey`.
* **Biểu đồ & Drill-down**: Horizontal Bar Chart Top 10 người duyệt có thời gian phản hồi chậm nhất; click vào người duyệt để xem các phiếu đang kẹt quá SLA.

#### Báo cáo 6: Báo cáo Hiệu năng PDP Runtime, Cache & Bất thường An ninh (`/reports/pdp-telemetry`)
* **KPI & Công thức Chính xác**:
  * `P50 / P95 / P99 LatencyMs` tính từ `PdpTelemetryRollupHourly` (đo thời gian xử lý của `PolicyDecisionService`).
  * `RedisCacheHitPct` = `(SUM(CacheHits) / MAX(1, SUM(TotalPdpChecks))) × 100.0` (Mục tiêu `>= 98%`).
  * `DenyRatioPct` = `(COUNT(Decision == 'DENY') / MAX(1, COUNT(TotalPdpChecks))) × 100.0`
  * `AnomalySpikeFactor` = `DenyCountLast15m / MAX(1.0, AvgDenyCount15mLast7d)` (Bật cảnh báo đỏ khi `>= 3.0x`).
* **Biểu đồ & Drill-down**: Dual-Axis Line Chart (`Lưu lượng Check/giờ` vs `P95 Latency` & `Tỷ lệ DENY`); bảng Top 10 `UserKey` và `AppCode` bị từ chối quyền nhiều nhất kèm đường link kiểm tra chi tiết từ `AuditLogs`.

#### Báo cáo 7: Báo cáo Doanh thu SaaS Multi-Tenant, Chiết tính Hạn mức & Chargeback (`/reports/tenant-billing`)
* **KPI & Công thức Chính xác**:
  * `MRR_Vnd` = `SUM(TenantOrgs.MonthlyBaseFeeVnd WHERE Status == 'ACTIVE')`
  * `ARR_Vnd` = `MRR_Vnd × 12`
  * `SeatOverageRevenueVnd` = `SUM(MAX(0, PeakActiveUsers - MaxSeats) × Plan.ExtraSeatFeeVnd)`
  * `ApiOverageRevenueVnd` = `SUM(CEILING(MAX(0, TotalPdpChecks - MonthlyApiQuota) / 100000.0) × Plan.OveragePer100kVnd)`
  * `TotalBillableRevenueVnd` = `MRR_Vnd + SeatOverageRevenueVnd + ApiOverageRevenueVnd`
  * `QuotaUtilizationPct` = `(TotalPdpChecks / MAX(1, MonthlyApiQuota)) × 100.0`
* **Biểu đồ & Drill-down**: Stacked Bar doanh thu theo gói cước (`STARTER / GROWTH / ENTERPRISE`) + Overage; danh sách Tenant chạm ngưỡng `85%–100%` quota để đội kinh doanh tư vấn nâng cấp hoặc đối soát hóa đơn sang `QinvoiceLite`/`MiniAccounting`.

#### Báo cáo 8: Hồ sơ Bằng chứng Kiểm toán Độc lập & Rà soát Định kỳ (`/reports/audit-evidence`)
* **KPI & Công thức Chính xác**:
  * `CampaignCompletionPct` = `(COUNT(Items WHERE Decision != 'PENDING') / MAX(1, COUNT(TotalItems))) × 100.0`
  * `RevocationRateInCampaignPct` = `(COUNT(Items WHERE Decision IN ('REVOKE','AUTO_REVOKED','DOWNGRADE')) / MAX(1, COUNT(DecidedItems))) × 100.0`
  * `AuditChainIntegrity` = Kết quả xác minh chuỗi băm SHA-256 (`SHA256(PrevHash + OrgId + Action + Actor + Target + Detail + CreatedAtUtc) == EntryHash`) trên toàn dải ID được kiểm tra (`VALID` / `TAMPER_DETECTED_AT_ID`).
* **Xuất File**: PDF Hồ sơ Nghiệm thu Kiểm toán Toàn vẹn (đầy đủ toàn bộ vai trò không bị cắt 10 cột như bản cũ) + Workbook Excel đa sheet.

---

## MỤC 5: MA TRẬN QUYỀN HẠN (SELF-RBAC ROLES), QUY TẮC TỰ ĐỘNG HÓA & KIỂM SOÁT TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Tự phân quyền Nội bộ cho `MiniRBAC` (Self-RBAC Governance Matrix)

Mọi endpoint của `MiniRBAC` phải được bảo vệ bởi chính hệ thống phân quyền của mình (thay vì chỉ `.RequireAuthorization()` lỏng lẻo như hiện tại). Ký hiệu: **V** (Xem), **C** (Tạo), **U** (Sửa), **D** (Xóa/Khóa), **A** (Duyệt/Thu hồi/Ký), **E** (Xuất Excel/PDF).

| Vai trò Nội bộ (`MiniRBAC`) | `TENANT_ORG` & Billing | `APP` & `API_KEY` | `ROLE`, `PERM`, `ABAC`, `SOD` | `MATRIX` & `ASSIGN` | `ACCESS_REQ` & `REVIEW` | `BREAK_GLASS` & `AUDIT` | `BI_REPORTS` |
|---|---|---|---|---|---|---|---|
| **1. `PLATFORM_OPERATOR`** | V, C, U, A, E (Toàn nền tảng) | V | V | — | — | V (Health/Chain Verify) | V, E (`Tenant Billing`) |
| **2. `IAM_SECURITY_ADMIN`** | V, U (`Dpo`, `SsoSlug` của Org) | V, C, U, A (Xoay/Thu hồi Key) | V, C, U, D (Qua Simulate nếu Critical) | V, C, U, A (Khóa gán nếu Role Critical chưa duyệt) | V, C (Nộp giùm), **Cấm tự duyệt** | V, A (Mở/Đóng Break-Glass), V Audit | V, E (Toàn Org) |
| **3. `POLICY_ARCHITECT`** | V | V (`Manifest`) | V, C, U (`Role`, `Perm`, `ABAC`, `SoD`) | V (Simulate What-If) | V (Thẩm định kỹ thuật) | V Audit Policy | V, E (`PDP Telemetry`, `SoD`) |
| **4. `ROLE_OWNER` / `DEPT_MANAGER`** | — | — | V (Role thuộc sở hữu) | V (Nhân sự đơn vị) | V, A (**Duyệt L1/L2 & Rà soát định kỳ**) | V Audit đơn vị | V, E (`SLA`, `Dormant` đơn vị) |
| **5. `DPO_OFFICER`** | V, U (`DpoProfile`) | — | V, U (Gắn nhãn `PII`, quy tắc NĐ 13) | V | V, A (**Đồng duyệt bắt buộc quyền `SENSITIVE_PII` & Ngoại lệ SoD**) | V, E (PII Audit) | V, E (`PDPL PII`, `Audit Evidence`) |
| **6. `COMPLIANCE_AUDITOR`** | V | V (Masked Secret) | V (Read-only) | V (Read-only) | V, A (**Hậu kiểm Break-Glass & SoD Mitigation**) | V, A (Verify Hash Chain), E (**Cấm Sửa/Xóa**) | V, E (Tất cả Báo cáo Tuân thủ) |
| **7. `SERVICE_INTEGRATOR`** | — | V (App của mình), C (Sync Manifest) | V (Của App mình) | — | — | Gọi `PDP /evaluate`, ghi log kiểm tra | V (`PDP Telemetry` App mình) |
| **8. `END_USER_REQUESTER`** | — | — | V (Danh mục được phép xin) | V (Quyền của bản thân) | V, C (Tạo & Rút phiếu bản thân) | V (Lịch sử của bản thân) | — |

> **Quy tắc Tách bạch Cứng (Self-SoD)**: Cấm 1 người trong cùng Org giữ đồng thời `IAM_SECURITY_ADMIN` và `COMPLIANCE_AUDITOR`. Mọi bảng `RbacAuditLogs` là **Append-Only** (tuyệt đối không tồn tại endpoint `PUT` hoặc `DELETE`).

### 5.2. Danh mục 10 Quy tắc Tự động hóa (Automation Rules Engine)

| Mã Rule | Tác nhân Kích hoạt (Trigger) | Điều kiện (Condition) | Hành động Tự động (Action) | SLA / Ngưỡng Kiểm soát |
|---|---|---|---|---|
| `RBAC-AUTO-01` | Job nền mỗi 60 giây | `UserRoleAssignment.ValidToUtc <= UtcNow` và `Status == ACTIVE` | Chuyển trạng thái → `EXPIRED`, ghi Audit `JIT.AUTO_EXPIRE`, tăng `OrgPolicyEpoch`, phát Webhook `ACCESS_EXPIRED`. | Độ trễ tối đa `< 60 giây`. |
| `RBAC-AUTO-02` | Job nền mỗi 60 giây | `BreakGlassSession.ExpiresAtUtc <= UtcNow` và `Status == ACTIVE_EMERGENCY` | Tự động thu hồi quyền khẩn cấp → `POST_REVIEW_PENDING`, gửi cảnh báo `COMPLIANCE_AUDITOR`. | Hạn hậu kiểm tối đa `24 giờ`. |
| `RBAC-AUTO-03` | Webhook JML `USER_OFFBOARDED` | `IdentityUser.Status == OFFBOARDED` hoặc `SUSPENDED` | Thu hồi 100% `UserRoleAssignment` đang `ACTIVE`, hủy toàn bộ `AccessRequest` đang chờ, phát Webhook `IDENTITY_REVOKED` tới `MiniSSO` & toàn hệ sinh thái. | SLA: `< 15 giây` (Real-time). |
| `RBAC-AUTO-04` | Webhook JML `USER_MOVED_DEPT` | `OldUnitId != NewUnitId` | Đánh dấu `PENDING_REVOKE` cho các Assignment gắn `ScopeUnitId = OldUnitId` với lịch thu hồi sau 48h bàn giao, gửi thông báo nhắc quản lý mới. | Ân hạn bàn giao `48 giờ`. |
| `RBAC-AUTO-05` | Job SLA mỗi 15 phút | `AccessRequestStep.Status == PENDING` và `UtcNow > SlaDueAtUtc` | Chuyển bước sang `ESCALATED`, chuyển quyền duyệt lên `EscalationTargetRole`, ghi log. Nếu quá `AutoRejectAfterHours` → đóng `EXPIRED`. | Nhắc trước hạn `4 giờ`. |
| `RBAC-AUTO-06` | Chiến dịch Rà soát đến hạn đóng | `Campaign.EndDateUtc <= UtcNow` và `Item.Decision == PENDING` với Role `HIGH/CRITICAL` | Tự động chuyển Item → `AUTO_REVOKED` và thu hồi Assignment tương ứng (Zero-Trust Default Deny). | Nhắc trước hạn `72h` và `24h`. |
| `RBAC-AUTO-07` | Bộ đếm Anomaly trên kênh Telemetry | `UserKey` phát sinh `>= 25` lần `DENY` trong `5 phút` trên quyền `CRITICAL/SENSITIVE_PII` | Tạo cảnh báo `SECURITY_ANOMALY`, tạm khóa khả năng tạo `BreakGlassSession`, gửi email/webhook báo `IAM_SECURITY_ADMIN`. | Cửa sổ trượt `5 phút`. |
| `RBAC-AUTO-08` | Mọi thay đổi Grant / Revoke / Assign / ABAC | Commit DB Transaction thành công | Tăng `OrgPolicyEpoch` trong Redis, bắn PubSub xóa cache L1 trên mọi instance API, ghi `WebhookOutboxEvents` ký `HMAC-SHA256`. | Đồng bộ `< 3 giây`. |
| `RBAC-AUTO-09` | Job hàng ngày `01:00 UTC` | `ApiClientKey.ExpiresAtUtc - UtcNow <= 7 ngày` hoặc `GraceUntilUtc <= UtcNow` | Cảnh báo xoay khóa tại mốc 7d/3d/24h; tự động chuyển khóa cũ hết hạn grace sang `REVOKED`. | Không để sót key quá hạn. |
| `RBAC-AUTO-10` | Sửa Ma trận hàng loạt / Import (`>= 10` mục) | Trước khi áp dụng Transaction cập nhật hàng loạt | Tự động chụp bản lưu `PolicySnapshot` có `ChecksumSha256` để sẵn sàng Rollback 1-click nếu có sự cố. | Giữ tối thiểu 50 Snapshot/Org. |

### 5.3. Bảng Đối chiếu Tuân thủ Pháp luật Việt Nam 2026 & Chuẩn Quốc tế

| Quy định Pháp luật / Tiêu chuẩn | Yêu cầu Trọng tâm | Ánh xạ Kiểm soát Kỹ thuật trong `MiniRBAC` |
|---|---|---|
| **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân số 91/2025/QH15** (hiệu lực từ 01/01/2026) | Phân loại dữ liệu cá nhân cơ bản & nhạy cảm; giới hạn quyền truy cập theo mục đích; vai trò DPO; ghi vết truy xuất dữ liệu cá nhân; đánh giá tác động định kỳ. | Thuộc tính `Permission.DataClassification` (`BASIC_PII`, `SENSITIVE_PII`); ABAC Obligations trả chỉ thị che mờ dữ liệu (Masking) hoặc bắt buộc nhập lý do; Luồng duyệt buộc `DPO_OFFICER` đồng duyệt quyền `SENSITIVE_PII`; Báo cáo PDPL/NĐ 13 xuất PDF phục vụ hồ sơ DPIA; lưu vết truy cập tối thiểu 36 tháng. |
| **Luật An toàn Thông tin mạng & Nghị định 53/2022/NĐ-CP** | Lưu trữ nhật ký xác thực, phân quyền, chống sửa xóa log, quản lý khóa kết nối an toàn. | Băm nối chuỗi `PrevHash -> EntryHash (SHA-256)` trên `RbacAuditLogs` kèm `CorrelationId`, `IpAddress`, `AppCode`; API Key chỉ lưu `SHA-256 KeyHash`; chặn truy cập từ IP ngoài VPN/giờ hành chính cho nhóm quyền tài chính/quản trị. |
| **Nghị định 70/2025/NĐ-CP, Thông tư 78/2021/TT-BTC & Luật Kế toán (VAS)** | Tách bạch quyền lập chứng từ, ký số phát hành hóa đơn điện tử, duyệt thu chi thanh toán, kiểm kê kho; chống gian lận nội bộ. | Bộ quy tắc SoD cài sẵn khi khởi tạo Tenant: tách `ACCOUNTANT` hiện tại thành vai trò lập chứng từ (`FINANCE_CLERK`) vs duyệt chi (`FINANCE_APPROVER`) vs ký hóa đơn (`INVOICE_SIGNER`) vs tính lương (`HR_PAYROLL_MGR`); ABAC khóa cứng `createdBy != approver`. |
| **ISO/IEC 27001:2022 (A.5.15, A.5.16, A.5.18, A.8.2, A.8.15)** | Least Privilege, Access Review định kỳ, Kiểm soát tài khoản đặc quyền, Đồng bộ đồng hồ & Nhật ký sự kiện. | Default Deny, thời hạn JIT, Break-Glass có hậu kiểm, chiến dịch Recertification quý, lưu timestamp UTC chuẩn (`DateTimeOffset.UtcNow`) kết hợp hiển thị `+07:00`, bảo vệ tuyệt đối bảng Audit (append-only). |

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB SCHEMA DELTA, API ENDPOINTS, REACT SPA PAGES — WAVE 1/2/3)

### 6.0. Yêu cầu Nền tảng Trước Khi Bắt đầu (Architecture Baseline Reset)

1. **Chuyển đổi 100% sang Pure React SPA (`clientapp/`)**:
   * Khởi tạo `clientapp/` (Vite 5 + React 18 + TypeScript + React Router), xóa bỏ hoàn toàn 1.358 dòng JS/HTML thuần trong `wwwroot/index.html` hiện tại; biên dịch Vite bundle ra `wwwroot/` (luôn xóa `wwwroot/assets/index-*` cũ trước `npm run build`).
   * **Cấm tuyệt đối** tạo file HTML con hay dùng `<iframe>`, `.cshtml`; đảm bảo `0` chuỗi tên thương hiệu cũ xuất hiện trên UI/PDF/Excel/Code.
2. **Thay `QuestPDF` bằng `PdfSharpCore` + Tối ưu Render Free 512MB**:
   * Gỡ `QuestPDF` khỏi `MiniRBAC.csproj`, dùng **`PdfSharpCore`** (thuần managed C#) + font `DejaVu Sans` (có sẵn trong `Dockerfile`) để tránh OOM từ native SkiaSharp.
   * Cập nhật `Dockerfile`: thêm `ENV DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`, build với `dotnet build -c Release -p:LangVersion=12.0`.
3. **Chặn 3 Lỗ hổng An ninh Ngay lập tức**:
   * Khóa `POST /api/orgs/register` (chỉ `PLATFORM_OPERATOR` được tạo Org).
   * Ràng buộc `ITenantContext.OrgId` với danh tính JWT (`tenant`/`IdentityUser`) trước khi chấp nhận `X-Api-Key` / `org_key`.
   * Băm `ApiClientKey` bằng `SHA-256`, xóa hoàn toàn việc trả raw `ApiKey` trong `GET /api/orgs`; áp dụng Self-RBAC policy lên toàn bộ 29+ endpoint.

---

### 6.1. Wave 1 — Nền tảng An ninh, Pure React SPA, Master Data 1:1, Phân cấp Vai trò & Data Scope (Tuần 1–2)

1. **DB Schema Delta (Wave 1)**:
   * Mở rộng `Orgs` (`OrgCode`, `TaxCode`, `PlanTier`, `MaxSeats`, `MonthlyApiQuota`, `MonthlyBaseFeeVnd`, `SsoTenantSlug`, `DpoName`, `DpoEmail`, `ComplianceProfile`, `Status`, `UpdatedAtUtc`).
   * Mở rộng `Roles` (+11 cột: `Description`, `RoleType`, `ParentRoleCode`, `RiskLevel`, `MaxApprovalAmountVnd`, `RequireMfaForAssign`, `AllowBreakGlass`, `MaxJitHours`, `OwnerUserKey`, `IsReviewRequired`, `IsActive`, `UpdatedAtUtc`).
   * Mở rộng `Permissions` (+8 cột: `Description`, `AppCode`, `ResourceType`, `ActionVerb`, `DataClassification`, `RiskScore`, `RequiresScope`, `IsActive`).
   * Nâng cấp `UserRoles` → `UserRoleAssignments` (+10 cột: `ScopeUnitId`, `AssignmentSource`, `SourceRequestId`, `ValidFromUtc`, `ValidToUtc`, `Status`, `GrantedBy`, `GrantReason`, `RevokedAtUtc`, `RevokedBy`, `CreatedAtUtc`).
   * Mở rộng `RbacAuditLogs` (+8 cột: `CorrelationId`, `ClientAppCode`, `IpAddress`, `BeforeJson`, `AfterJson`, `IsEmergency`, `PrevHash`, `EntryHash`, `CreatedAtUtc`).
   * Thêm 4 bảng mới: `RegisteredApps`, `ApiClientKeys`, `OrgScopeUnits`, `IdentityUsers` (bổ sung đầy đủ `HasForeignKey` + Unique Index lọc theo trạng thái).
2. **Backend Services & API Endpoints (Wave 1)**:
   * Xây dựng `RbacCacheService` (Redis L2 + Memory L1 fallback + `OrgPolicyEpoch`) & `AuditChannelWorker` (ghi lô `RbacAuditLogs` nối chuỗi Hash SHA-256).
   * Xây dựng `SelfRbacAuthorizationFilter` áp dụng lên mọi Minimal API endpoint.
   * CRUD + Phân trang (`?q=&page=1&pageSize=15|25|50`) + Sửa đầy đủ: `/api/v1/orgs`, `/api/v1/apps`, `/api/v1/apps/{code}/manifest`, `/api/v1/api-keys` (tạo/xoay khóa ân hạn/thu hồi), `/api/v1/scopes` + `/tree`, `/api/v1/users`, `PUT /api/v1/roles/{code}`, `PUT /api/v1/permissions/{code}`, `/api/v1/assignments`.
   * Chuẩn hóa `PdfSharpCore` + `ClosedXML` cho từng màn hình: `GET /api/v1/export/{roles|permissions|matrix|users|scopes|audits|orgs}.{xlsx|pdf}` (hỗ trợ lọc theo query hiện hành, không cắt cứng 10 Role hay 15 Audit Log).
3. **React SPA Pages (Wave 1)**:
   * Layout Enterprise `1440×900` (không tràn ngang), header chính có sẵn `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trang chủ + trên từng trang Master.
   * Thành phần dùng chung `<MasterDataGrid>` (tìm kiếm không mất focus, lọc đa cột, phân trang `15/25/50`, drawer chi tiết, modal Thêm/Sửa đủ cột FK).
   * Triển khai các trang: `DashboardPage`, `RolesPage`, `PermissionsPage`, `MatrixPage`, `ScopesPage`, `UsersDirectoryPage`, `AssignmentsPage`, `AppsKeysPage`, `OrgsPage`, `AuditLogsPage`.

---

### 6.2. Wave 2 — Động cơ ABAC, Ma trận SoD, Luồng Yêu cầu Truy cập (IGA) & Break-Glass (Tuần 3–4)

1. **DB Schema Delta (Wave 2)**:
   * Thêm 8 bảng mới: `AbacPolicyRules`, `SodConflictRules`, `MitigatingControls`, `UserSodExceptions`, `ApprovalWorkflowDefs`, `AccessRequests`, `AccessRequestSteps`, `BreakGlassSessions`.
   * Cập nhật `Seeder.cs` tách sạch `ACCOUNTANT` / `SALES` / `SERVICE_MGR` khỏi các cặp quyền xung đột, nạp sẵn bộ `SodConflictRules` chuẩn kế toán/kho/hóa đơn VN 2026 và mẫu `AbacPolicyRules`.
2. **Backend Services & API Endpoints (Wave 2)**:
   * **`PolicyDecisionService` (PDP)**: `POST /api/v1/pdp/evaluate` & `POST /api/v1/pdp/evaluate-batch` (đánh giá 5 tầng: Status → Explicit DENY → Role/Hierarchy/JIT → OrgScope → ABAC AST Expression + Obligations); nâng cấp `GET /api/check` dùng chung động cơ này.
   * **`SodEvaluationService`**: `GET/POST/PUT /api/v1/sod-rules`, `POST /api/v1/sod-rules/simulate`, `POST /api/v1/sod-rules/scan-org`, `GET/POST/PUT /api/v1/mitigations`, `GET/POST /api/v1/sod-exceptions`.
   * **`AccessRequestService` & Workers**: `GET/POST /api/v1/access-requests`, `/submit`, `/approve`, `/reject`, `/cancel`, `/revoke`; `GET/POST /api/v1/break-glass`, `/revoke`, `/post-review`; `JitExpirationWorker` (1 phút/lần) & `ApprovalSlaEscalationWorker` (15 phút/lần).
   * **ABAC Management**: `GET/POST/PUT/DELETE /api/v1/abac-policies`, `POST /api/v1/abac-policies/simulate`.
3. **React SPA Pages (Wave 2)**:
   * `PdpSimulatorPage` (nhập đầy đủ Subject + Resource + Environment JSON + cây giải trình quyết định từng bước).
   * `AbacPoliciesPage` (Rule Builder + Test Simulator ngay trong form).
   * `SodMatrixPage` & `MitigationsPage` (Quét vi phạm toàn công ty + xử lý ngoại lệ).
   * `AccessRequestsPage` (Tab `Tôi cần duyệt` / `Phiếu của tôi` / `Tất cả`, thanh tiến trình SLA, cảnh báo SoD tức thời khi chọn Role).
   * `BreakGlassPage` (Cấp cứu sự cố P1 có đồng hồ đếm ngược tự thu hồi & hàng đợi hậu kiểm 24h).

---

### 6.3. Wave 3 — Rà soát Định kỳ, JML HR/SSO, Webhook Outbox, Snapshot Rollback & 8 Báo cáo BI (Tuần 5–6)

1. **DB Schema Delta (Wave 3)**:
   * Thêm 6 bảng mới: `AccessReviewCampaigns`, `AccessReviewItems`, `PolicySnapshots`, `WebhookOutboxEvents`, `TenantUsageMonthly`, `PermissionUsageStats`, `PdpTelemetryRollupHourly`, `BirthrightRules`.
2. **Backend Services & API Endpoints (Wave 3)**:
   * **Recertification**: `GET/POST /api/v1/reviews/campaigns`, `POST .../decide`, `POST .../complete`, `GET .../evidence.pdf`.
   * **JML & Snapshot Rollback**: `POST /api/v1/jml/events` (tiếp nhận Joiner/Mover/Leaver từ `MiniSSO`/`MiniHR`), `GET /api/v1/snapshots`, `POST /api/v1/snapshots/{id}/rollback`.
   * **Webhook Outbox Dispatcher**: `WebhookOutboxWorker` (ký HMAC-SHA256, retry lũy tiến, đẩy DLQ) + `GET /api/v1/webhooks/outbox`, `POST .../retry`.
   * **8 Báo cáo BI & Audit Integrity**: `/api/v1/reports/{hygiene-scorecard|sod-risk|pdpl-pii|dormant-unused|request-sla|pdp-telemetry|tenant-billing|audit-evidence}` + xuất `.xlsx` & `.pdf`, `GET /api/v1/audit-logs/verify-chain`.
3. **React SPA Pages (Wave 3) & Mở rộng Kiểm thử**:
   * `AccessReviewsPage`, `PolicySnapshotsPage` (Diff & Rollback), `WebhookOutboxPage` (DLQ Replay), `BiReportsHubPage` (8 trang/tab báo cáo có biểu đồ tương tác drill-down + Export `.xlsx` / `.pdf`).
   * **Mở rộng `MiniRBAC.Tests`**: Tăng từ 6 test lên tối thiểu **60 test cases** (Integration test cô lập Tenant, chống tự nâng quyền Self-RBAC, ABAC Explicit DENY thắng ALLOW, DAG Cycle Detection, SoD Hard Block & Mitigation, JIT Auto-Expire, Hash Chain Tamper Detection, Xuất PDF `PdfSharpCore` tiếng Việt & Excel `ClosedXML`).

---

### 6.4. Cổng Kiểm định Nghiệm thu Go-Live (Mandatory 5-Gate Checklist)
1. **Pure React SPA**: Kiểm tra `wwwroot/` chỉ có duy nhất file `index.html` do Vite sinh ra và bundle `wwwroot/assets/index-*.js` đã dọn sạch file cũ; `0` file HTML UI tĩnh, `0` file `.cshtml`, `0` thẻ `<iframe>`; `npm run build` đạt **0 lỗi**.
2. **Backend Build & Test**: `dotnet build -c Release -p:LangVersion=12.0` → **0 lỗi**; `dotnet test` → **100% PASS** (đầy đủ unit + integration tests).
3. **An ninh & Vệ sinh Thương hiệu**: `0` chuỗi thương hiệu cũ trên toàn bộ UI/PDF/Excel/Log; `0` raw API Key/Secret lộ qua API hoặc log; `POST /api/orgs/register` và toàn bộ endpoint được Self-RBAC bảo vệ chặt chẽ.
4. **Kiểm tra Xuất File & RAM Render 512MB**: Gọi trực tiếp endpoint `.xlsx` (`PK`) và `.pdf` (`%PDF-`) trên Render Linux xác nhận font tiếng Việt `DejaVu Sans` không vỡ dấu và xuất 10 lần liên tiếp không OOM.
5. **Kiểm tra Headless Chrome `1440×900` Trực tiếp**: Xác nhận mọi trang `scrollWidth <= clientWidth` (không tràn ngang), `0 console error`, `0 pageerror`, `0 HTTP >= 400`, đủ 12 màn hình Master phân trang `15/25/50` và 8 báo cáo BI có nút Excel/PDF hiển thị ngay trên giao diện chính.
