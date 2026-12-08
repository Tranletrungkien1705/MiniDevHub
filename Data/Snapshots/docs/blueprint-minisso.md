# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP TOÀN DIỆN — MiniSSO
**Hệ thống Định danh Tập trung (OIDC/OAuth2 IdP), Quản trị Tổ chức/Đại lý (Multi-Tenant), Thương mại hóa Bản quyền SaaS & Quản trị Phiên/MFA Doanh nghiệp**

> **Phạm vi phân tích:** Kiểm kê và chẩn đoán trực tiếp 100% mã nguồn thực tế tại repository `MiniSSO` (`Domain/Entities.cs`, `Data/`, `Controllers/`, `Services/`, `Program.cs`, `Views/`, `clientapp/src/`, `MiniSSO.csproj`, `Dockerfile`, `MiniSSO.Tests/`). Tuyệt đối không suy đoán.  
> **Chuẩn đối chiếu Enterprise 2026:** Keycloak / Okta / Microsoft Entra ID / Auth0 / SAP Cloud Identity Services kết hợp chuẩn vận hành SaaS B2B Việt Nam (MISA ID, Base Account, Sapo/KiotViet SSO) và khung pháp lý Việt Nam 2026 (Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15 hiệu lực 01/01/2026, Nghị định 13/2023/NĐ-CP, Luật An ninh mạng & NĐ 53/2022/NĐ-CP, Luật Giao dịch Điện tử 20/2023/QH15, Thông tư 78/2021/TT-BTC & NĐ 70/2025/NĐ-CP).  
> **Kiến trúc đích bắt buộc:** **100% Pure React SPA** (`clientapp/` build ra `wwwroot/`) + **.NET 8 Web API & OIDC Core** (xóa bỏ hoàn toàn Razor `.cshtml`, cấm HTML tĩnh/iframe nhúng UI).

---

## MỤC LỤC
1. [Phần 1: Hiện trạng Thực tế & Chẩn đoán Toàn diện (Codebase Audit & Brutal Gap Analysis)](#phần-1-hiện-trạng-thực-tế--chẩn-đoán-toàn-diện)
2. [Phần 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi, Máy Trạng thái & Xử lý Ngoại lệ](#phần-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Phần 3: Hệ thống 14 Màn hình Master Data Bắt buộc (1:1 Columns, CRUD, Phân trang 15/25/50, Export)](#phần-3-hệ-thống-14-màn-hình-master-data-bắt-buộc)
4. [Phần 4: Hệ thống 8 Báo cáo Quản trị, Doanh thu SaaS & Phân tích BI (KPIs, Công thức, Drill-down)](#phần-4-hệ-thống-8-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Phần 5: Ma trận Quyền hạn (RBAC), 10 Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026](#phần-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Phần 6: Lộ trình Nâng cấp Kỹ thuật Chi tiết (DB Schema Delta, API, React SPA — Wave 1/2/3)](#phần-6-lộ-trình-nâng-cấp-kỹ-thuật)

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN TOÀN DIỆN

### 1.1. Kiểm kê Chính xác Mã nguồn Hiện có (Observed Inventory)

Kết quả đọc trực tiếp toàn bộ tập tin mã nguồn `MiniSSO`:

#### A. Thực thể Dữ liệu (`Domain/Entities.cs` & `Data/AppDbContext.cs`) — Đúng `7` bảng
| STT | Entity / DbSet | Thuộc tính Hiện tại | Index / Ràng buộc | Đánh giá Kỹ thuật Thực tế |
|---|---|---|---|---|
| 1 | `AppUser` (`Users`) | `Id` (Guid), `Email`, `PasswordHash`, `FullName`, `Roles` (csv), `Tenant` (`string?`), `IsActive`, `CreatedAt` | Unique Index `Email`; `Ignore(RoleList)` | Thiếu hoàn toàn `TenantId` FK, `Phone`, `Status` (máy trạng thái), MFA, Lockout, lịch sử mật khẩu, `LastLoginAt`, `LastLoginIp`. |
| 2 | `Client` (`Clients`) | `Id` (Guid), `ClientId`, `ClientSecretHash` (`string?`), `Name`, `RedirectUris` (csv), `AllowedGrants` (csv), `AllowedScopes` (csv), `RequirePkce`, `IsActive`, `CreatedAt` | Unique Index `ClientId`; `Ignore(Redirects/Grants/Scopes)` | Thiếu `OwnerTenantId`, `PostLogoutRedirectUris`, `BackChannelLogoutUri`, `AccessTokenTtlSec`, cơ chế xoay secret 2 lớp, phân loại `ClientType`. |
| 3 | `RefreshToken` (`RefreshTokens`) | `Id` (Guid), `Token`, `UserId`, `ClientId`, `Scope`, `ExpiresAt`, `Revoked` | Unique Index `Token` | **Nguy hiểm:** Lưu token dạng **plaintext** trong DB thay vì SHA-256 hash; không có `FamilyId`, `SessionId`, `DeviceFingerprint`, `RevokedReason`. |
| 4 | `AuthCode` (`AuthCodes`) | `Id` (Guid), `Code`, `ClientId`, `UserId`, `RedirectUri`, `Scope`, `CodeChallenge`, `CodeChallengeMethod`, `ExpiresAt`, `Consumed` | Unique Index `Code` | Lưu `Code` plaintext; thiếu `Nonce`, `Acr`, `AuthTime`, `SessionId` để đưa chuẩn xác vào `IdToken`. |
| 5 | `SigningKey` (`SigningKeys`) | `Id` (int), `Kid`, `PrivateKeyPkcs8`, `CreatedAt`, `IsActive` | PK `Id` | `SigningKeyStore` chỉ nạp đúng **1** khóa `FirstOrDefaultAsync(k => k.IsActive)`; chưa có trạng thái xoay khóa không gián đoạn (`PendingPublish` / `VerifyOnly` / `Retired`). |
| 6 | `AppLicense` (`Licenses`) | `Id` (Guid), `LicenseKey`, `OwnerName`, `IsActive`, `CreatedAt`, `ExpiresAt` | Unique Index `LicenseKey` | **Rất sơ khai:** Không có `TenantId`, `PlanId`, `MaxSeats`, `AllowedAppSlugs`, `AllowedHosts`, `GraceDays`, `ContractNo`; lưu key plaintext. |
| 7 | `LicenseCheckLog` (`LicenseCheckLogs`) | `Id` (long), `LicenseKey`, `AppSlug`, `InstanceHost`, `RemoteIp`, `Result`, `Message`, `CheckedAt` | PK `Id` | Không có khóa ngoại `LicenseId`/`TenantId`, thiếu `ReportedSeats`, `AlertFlag`, không có màn hình UI nào tiêu thụ endpoint xem log này. |

#### B. Hệ thống API & Endpoint (`Controllers/` & `Program.cs`)
- **API JSON cho React SPA (`12` endpoints dưới `/api/v1/*`):**
  - `Controllers/ApiV1Controller.cs` (`10` endpoints — **KHÔNG CÓ `[Authorize]`**):
    1. `GET /api/v1/dashboard` (cache 20s trong Redis qua `ICache`, trả về `Users`, `ActiveUsers`, `Clients`, `ActiveTokens`, `Issuer`)
    2. `GET /api/v1/users` (trả về toàn bộ user không phân trang, không lọc!)
    3. `POST /api/v1/users` (tạo user tối thiểu không validate độ mạnh mật khẩu)
    4. `POST /api/v1/users/{id:guid}/toggle` (chỉ đảo cờ `IsActive`)
    5. `GET /api/v1/clients` (trả về toàn bộ client không phân trang!)
    6. `POST /api/v1/clients` (tạo client tối thiểu)
    7. `POST /api/v1/clients/{id:guid}/toggle` (chỉ đảo cờ `IsActive`)
    8. `POST /api/v1/license/check` (public unauthenticated cho fleet app gọi lúc startup)
    9. `GET /api/v1/license/logs` (lọc `appSlug`, `take` max 500 — **chưa được bất kỳ màn hình UI nào gọi**)
    10. `GET /api/v1/oidc-info` (trả về 6 URL OIDC tĩnh)
  - `Controllers/ExportController.cs` (`2` endpoints — **KHÔNG CÓ `[Authorize]`**):
    11. `GET /api/v1/export/sso.xlsx` (`ClosedXML` 4 worksheets: `Ứng dụng Liên kết`, `Người dùng (Đã che)`, `Tình trạng Bản quyền`, `Audit Bản quyền`)
    12. `GET /api/v1/export/sso.pdf` (`QuestPDF` A4 PDF với `DejaVu Sans` trên Linux)
- **Endpoint Giao thức OIDC/OAuth2 & Hạ tầng (`8` endpoints tại `Program.cs` & `OAuthController`):**
  - `GET /healthz`, `GET /portal`, `GET /customer` (kèm redirect `/index.html`, `/portal.html`, `/customer.html`)
  - `GET /.well-known/openid-configuration`, `GET /.well-known/jwks.json`
  - `POST /oauth/token` (`authorization_code`, `refresh_token`, `password`, `client_credentials`)
  - `GET /oauth/userinfo` (Bearer JWT)
  - `GET /oauth/authorize` & `POST /oauth/authorize` (Render Razor View `Views/OAuth/Consent.cshtml`!)
- **Legacy MVC Controllers (`7` actions vẫn tồn tại trong `AuthControllers.cs` & `AdminControllers.cs`):**
  - `AccountController`: `GET/POST /Account/Login`, `POST /Account/Logout` (dùng Razor `Views/Account/Login.cshtml`)
  - `LegacyController`: `/Legacy/Index` (dùng `Views/Home/Index.cshtml`)
  - `UserController`: `/User/Index`, `/User/Create`, `/User/Toggle` (có `[Authorize]`, dùng `Views/User/Index.cshtml`)
  - `ClientController`: `/Client/Index`, `/Client/Create`, `/Client/Toggle` (có `[Authorize]`, dùng `Views/Client/Index.cshtml`)

#### C. Màn hình Giao diện Hiện có (`clientapp/src/` & `Views/`)
- **React SPA (`clientapp/src/App.jsx` — Đúng `6` route màn hình):**
  1. `/` (`Dashboard`): 3 thẻ KPI (`Người dùng`, `Client OAuth`, `Refresh token đang dùng`) + thẻ Issuer.
  2. `/users` (`Users`): Bảng phẳng + Modal `+ Thêm user` + nút `Khóa/Mở`.
  3. `/clients` (`Clients`): Bảng phẳng + Modal `+ Thêm client` + nút `Bật/Tắt`.
  4. `/oidc` (`Oidc`): Bảng chỉ đọc 6 endpoint + đoạn lệnh ví dụ `password grant`.
  5. `/portal` (`PortalPage.jsx`): Cổng 18 ứng dụng hardcode trong mảng JS `DEFAULT_APPS`, lưu đè URL bằng `localStorage` (`vinacore_cloud_portal_urls_v1`), kiểm tra trạng thái bằng `fetch(..., { mode: 'no-cors' })`.
  6. `/customer` (`CustomerPortalPage.jsx`): Cổng khách hàng tự phục vụ với 7 thẻ tiện ích trỏ ra URL ngoài + 4 tab tra cứu, lưu URL vào `localStorage`.
- **Razor `.cshtml` UI (`5` view UI + `1` layout vẫn đang tồn tại & hoạt động):**
  - `Views/Account/Login.cshtml` (**đang chạy trực tiếp** khi OIDC `/oauth/authorize` chuyển hướng chưa đăng nhập!), `Views/OAuth/Consent.cshtml` (**đang chạy trực tiếp** tại `/oauth/authorize`!), `Views/Home/Index.cshtml`, `Views/User/Index.cshtml`, `Views/Client/Index.cshtml`, `Views/Shared/_Layout.cshtml`.

#### D. Kiểm định Tự động Hiện có (`MiniSSO.Tests/`)
- Chỉ có **9 unit/service tests** trong 2 file (`ExportServiceTests.cs`: 2 tests kiểm tra magic bytes `PK` / `%PDF-` và che secret/hash; `PasswordHasherTests.cs`: 7 tests về PBKDF2-SHA256 + NFC + parse CSV).
- **Hoàn toàn chưa có test** cho `AuthService`, `TokenService`, `ApiV1Controller`, `OAuthController` hay luồng PKCE/Refresh/Security.

---

### 1.2. Đánh giá Độ trưởng thành Nghiệp vụ (Business Maturity Score: `2.3 / 10`)

| # | Trụ cột Đánh giá (Enterprise Benchmark) | Điểm (/10) | Bằng chứng Cụ thể từ Mã nguồn Hiện tại |
|---|---|---|---|
| 1 | **Chuẩn Giao thức OIDC / OAuth2** | **4.0** | Có Discovery, JWKS, RSA-256 JWT, 4 grant cơ bản. Thiếu `Revoke`, `Introspect`, `Logout (RP & Back-Channel)`, `PAR`, `Nonce`, `UserConsent` memory, Key Rotation. |
| 2 | **Bảo mật Xác thực & Phòng vệ API** | **1.0** | `ApiV1Controller` & `ExportController` **KHÔNG CÓ `[Authorize]`**; `RefreshGrant`/`AuthCodeGrant` bỏ qua kiểm tra `u.IsActive`; lưu token plaintext; zero MFA, zero Lockout, zero Rate Limit. |
| 3 | **Kiến trúc 100% Pure React SPA** | **3.5** | Admin/Portal đã chạy React SPA + có nút Excel/PDF trên header; nhưng luồng Login (`/Account/Login`) & Consent (`/oauth/authorize`) vẫn là Razor `.cshtml` tải Bootstrap & Google Fonts CDN ngoài. |
| 4 | **Multi-Tenancy & Cô lập Tổ chức** | **1.0** | `ApiV1Controller.cs` dòng 10 ghi rõ *"Không multi-tenant (IdP toàn cục)"*; `AppUser.Tenant` là text tự do, không cô lập dữ liệu hay phân quyền app theo Tenant. |
| 5 | **Quản trị Bản quyền & Thương mại SaaS** | **1.5** | `AppLicense` & `LicenseCheckLog` chỉ là 2 bảng thô dưới DB và API startup; **không có bất kỳ màn hình UI nào**, không gói cước, không giới hạn Seat, không doanh thu MRR/ARR hay HĐĐT. |
| 6 | **Quy trình Vận hành & Máy Trạng thái** | **0.5** | Chỉ có cờ boolean `IsActive` (`true/false`). Không có vòng đời mời user, khóa brute-force, gia hạn/ân hạn bản quyền, JIT Break-Glass hay Maker-Checker. |
| 7 | **Màn hình Master Data & UX Enterprise** | **2.0** | Chỉ có 2 bảng CRUD siêu mỏng (`Users`, `Clients`), thiếu Sửa/Xóa/Tìm kiếm/Lọc/Phân trang `15/25/50`; vắng mặt **12 bảng Master Data thiết yếu**. |
| 8 | **Báo cáo BI & Tuân thủ Pháp luật VN 2026** | **2.0** | Đã có `SsoExportService` che Email/Key (`MaskEmail`, `MaskKey`) và xuất Excel/PDF thật; nhưng thiếu báo cáo BI, thiếu Audit Log bất biến 24 tháng, thiếu DSAR (Luật BVDLCN 2025/2026). |
| — | **ĐIỂM TRƯỞNG THÀNH TỔNG THỂ** | **2.3 / 10** | **Prototype OIDC tối thiểu — Chưa thể đưa vào vận hành thương mại hoặc phục vụ đa doanh nghiệp (Multi-Tenant B2B).** |

---

### 1.3. Chẩn đoán Tàn khốc — 10 Lỗ hổng Chết người Hiện tại

1. **[LỖ HỔNG AN NINH CẤP ĐỘ ĐỎ] Toàn bộ Admin REST API mở cửa tự do không cần Đăng nhập:**
   - Trong khi `UserController` và `ClientController` (MVC cũ) có `[Authorize]`, thì `ApiV1Controller` (`Controllers/ApiV1Controller.cs`) và `ExportController` (`Controllers/ExportController.cs`) **hoàn toàn không có `[Authorize]` hay kiểm tra Role**.
   - Bất kỳ ai ngoài Internet chỉ cần gửi `POST /api/v1/users` với `roles: "Admin"` là tạo được tài khoản quản trị tối cao, hoặc gọi `POST /api/v1/users/{id}/toggle` để khóa toàn bộ người dùng thật, hoặc tải `GET /api/v1/export/sso.xlsx` lấy toàn bộ danh sách khách hàng và log hệ thống.
2. **[LỖ HỔNG NGHIỆP VỤ TOKEN] Khóa tài khoản nhưng Refresh Token vẫn sống suốt 30 ngày & Không phát hiện Đánh cắp Token:**
   - Trong `Services/AuthService.cs`: `AuthCodeGrant` (dòng 70) và `RefreshGrant` (dòng 81) dùng `await db.Users.FirstAsync(u => u.Id == ...)` **mà không kiểm tra `u.IsActive`**. Khi nhân sự nghỉ việc bị Admin khóa tài khoản trên UI (`ToggleUser`), mọi `RefreshToken` đã cấp trước đó vẫn đổi được Access Token mới hợp lệ trong suốt 30 ngày (`TokenService.RefreshDays = 30`)!
   - `RefreshToken.Token` và `AuthCode.Code` lưu **plaintext** trong bảng DB. Khi `RefreshGrant` xoay token (`row.Revoked = true`), hệ thống không ghi `FamilyId` nên nếu kẻ tấn công đánh cắp và phát lại token cũ, MiniSSO chỉ trả `invalid_grant` mà **không thu hồi token mới hợp pháp của nạn nhân** (vi phạm chuẩn RFC 9700 Refresh Token Reuse Detection).
3. **[LỖ HỔNG OIDC PROTOCOL] Chấp nhận Scope Tùy biến, Thiếu PKCE S256 Enforcement & Thiếu Global Logout:**
   - `OAuthController.Authorize` không đối chiếu tham số `scope` gửi lên với `client.AllowedScopes`. Ở bước `POST /oauth/authorize` (`Consent`), server nhận `scope` thẳng từ form trình duyệt mà không lọc lại qua allowlist; tương tự `AuthService.PasswordGrant` (dòng 90) tin tưởng hoàn toàn `f["scope"]`.
   - `OAuthController.Authorize` bỏ qua `nonce`, `prompt`, `max_age`, `acr_values`; `TokenService.IssueIdToken` thiếu `nonce`, `auth_time`, `acr`, `amr`, `at_hash`.
   - `AuthService.VerifyPkce` (dòng 117–125) chấp nhận `code_challenge_method=plain` (yếu, dễ bị đánh cắp nếu chặn đọc được code).
   - Thiếu hoàn toàn `POST /oauth/revoke`, `POST /oauth/introspect`, và `GET/POST /oauth/logout` (Back-Channel Logout), khiến việc đăng xuất chỉ có tác dụng cục bộ ở 1 app.
   - Thiếu bảng `UserConsent` ghi nhớ quyền đã cấp -> người dùng bị bắt bấm "Cho phép" lại ở mọi phiên đăng nhập.
4. **[VI PHẠM KIẾN TRÚC 100% REACT SPA & LỘ MẬT KHẨU MẪU TRÊN UI]:**
   - Luồng đăng nhập (`/Account/Login`) và cấp quyền (`/oauth/authorize`) vẫn render bằng **Razor `.cshtml`** (`Login.cshtml`, `Consent.cshtml`) tải script/font từ `cdn.jsdelivr.net` và `fonts.googleapis.com`.
   - Nghiêm trọng hơn: `Views/Account/Login.cshtml` (dòng 36–38) in công khai tài khoản và mật khẩu mẫu dạng plaintext (`admin@minisso.dev`, `sales@minisso.dev`, `dealer@minisso.dev` kèm mật khẩu mặc định); `Views/Home/Index.cshtml` (dòng 19) in trực tiếp `client_secret` mẫu trong ví dụ `curl`; và `PortalPage.jsx` (dòng 25, 106, 124, 133) liệt kê mật khẩu mẫu của các app khác ngay trên trang công khai `/portal`!
5. **[KHÔNG MULTI-TENANT] Rủi ro Đăng nhập Chéo Tổ chức (Cross-Tenant Access):**
   - `AppUser.Tenant` chỉ là chuỗi tự do (`"Demo"`, `"DongDo"`). Không có bảng `Tenants`, không có gán ứng dụng nào thuộc quyền sử dụng của Tenant nào. Bất kỳ user thuộc đại lý `Demo` cũng có thể thực hiện luồng OAuth vào tất cả các `Client` trong fleet nếu app downstream không tự chặn thủ công.
6. **[HỆ THỐNG BẢN QUYỀN LÀ ĐOẠN CỤT] Không UI Quản trị, Không Giới hạn Seat, Không Kinh doanh:**
   - Có bảng `Licenses` & `LicenseCheckLogs` và endpoint `POST /api/v1/license/check` + `GET /api/v1/license/logs`, nhưng trên React SPA **không có màn hình nào quản lý License hay xem Log**.
   - `AppLicense` thiếu gói cước (`LicensePlan`), thiếu giới hạn số User (`MaxSeats`), thiếu danh sách ứng dụng được phép chạy (`AllowedAppSlugs`), thiếu liên kết hợp đồng/hóa đơn GTGT TT78, và cơ chế `check` chưa có chữ ký chống giả mạo hay cơ chế ân hạn `GracePeriod`.
7. **[THIẾU PHÒNG VỆ XÁC THỰC] Zero MFA, Zero Lockout, Zero Password Policy, Zero Session Control:**
   - Hoàn toàn không có Xác thực đa yếu tố (`TOTP`, `WebAuthn/Passkey`, `OTP Email`), không khóa tài khoản khi đoán sai mật khẩu liên tiếp (`Brute-force`), không theo dõi thiết bị/IP/phiên đăng nhập (`UserSession`), không có luồng Quên mật khẩu / Tự phục vụ đổi mật khẩu / Mời người dùng qua email.
8. **[MÀN HÌNH MASTER DATA SIÊU MỎNG] Thiếu 12/14 Danh mục & Thiếu Chuẩn Bảng Doanh nghiệp:**
   - Màn `Users` và `Clients` thiếu toàn bộ tính năng Sửa (`PUT`), Xóa mềm, Đổi vai trò bằng giao diện chọn, Xoay secret, Tìm kiếm từ khóa, Bộ lọc Tenant/Trạng thái, và Phân trang (`15 / 25 / 50` dòng/trang).
   - Toàn bộ 12 danh mục cốt lõi khác (`Tenants`, `Roles`, `Permissions`, `UserRoleAssignments`, `OAuthScopes`, `LicensePlans`, `Subscriptions/Licenses`, `LicenseCheckLogs`, `ConditionalAccessPolicies`, `SigningKeys`, `UserSessions`, `EcosystemApps`, `GovernanceRequests`) đều vắng bóng trên UI.
9. **[TRỐNG RỖNG BÁO CÁO QUẢN TRỊ & BI] Chỉ Đếm Tổng Số Thủ Công:**
   - `Dashboard` chỉ trả về 3 con số đếm phẳng (`Users`, `Clients`, `ActiveTokens`). Thiếu biểu đồ xu hướng đăng nhập, tỷ lệ lỗi/tấn công brute-force, tỷ lệ phủ MFA, doanh thu định kỳ `MRR/ARR/NRR`, cảnh báo sử dụng vượt Seat hoặc chạy trên Host lạ (`Shadow Instance`).
   - `PortalPage.jsx` kiểm tra sức khỏe 18 app bằng `fetch(..., { mode: 'no-cors' })` từ trình duyệt nên không đọc được HTTP status thật (`500`/`502`/`404` vẫn báo "Sẵn sàng" màu xanh!) và lưu đè URL vào `localStorage` cục bộ thay vì DB.
10. **[RỦI RO VẬN HÀNH & PHÁP LÝ VN 2026]:**
    - `MiniSSO.csproj` (dòng 22) đang dùng `QuestPDF` (phụ thuộc thư viện native SkiaSharp dễ tăng bộ nhớ đột biến trên container giới hạn 512MB tại Render Free so với **`PdfSharpCore`** thuần managed C#).
    - `Dockerfile` chưa cấu hình `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0` và `DOTNET_GCHeapHardLimit=0x10000000` (hiện đang đặt `0x16000000` = 352MB, khá sát ngưỡng 512MB khi cộng thêm native/OS heap).
    - Chưa có `SecurityAuditLog` bất biến (lưu 24 tháng theo NĐ 53/2022/NĐ-CP) và chưa có quy trình Consent chi tiết + DSAR Xuất/Xóa-Ẩn danh hóa dữ liệu cá nhân theo **Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15 (hiệu lực 01/01/2026)**.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể End-to-End

```mermaid
flowchart TD
    START["Yeu cau Truy cap / Khoi tao Ung dung / Quan tri IAM"] --> ROUTE{"Phan loai Luong Nghiep vu"}

    ROUTE -->|"Luong 1: OIDC Login + PKCE"| AUTH_REQ["GET /oauth/authorize hoac POST /oauth/par"]
    AUTH_REQ --> VALIDATE_CLIENT{"Kiem tra Client, RedirectUri, S256, AllowedScopes"}
    VALIDATE_CLIENT -->|"Khong hop le"| ERR_CLIENT["Tra loi invalid_client / invalid_scope + AuditLog"]
    VALIDATE_CLIENT -->|"Hop le"| RISK_ENGINE["Conditional Access & Risk Engine: IP, Geo, Role"]
    RISK_ENGINE -->|"IP bi chan / Vi pham Policy"| ERR_POLICY["403 Access Denied by Policy + Canh bao SOC"]
    RISK_ENGINE -->|"Dat dieu kien"| LOGIN_UI["React /login: Xac thuc Mat khau + Dem sai Brute-Force"]
    LOGIN_UI -->|"Sai >= 5 lan"| LOCK_USER["Chuyen trang thai LockedBruteForce 15 phut + Email"]
    LOGIN_UI -->|"Dung mat khau"| MFA_CHECK{"Can Step-up MFA?"}
    MFA_CHECK -->|"Co: Admin / Policy / Thiet bi la"| MFA_UI["React /mfa: TOTP RFC6238 / Passkey / Email OTP"]
    MFA_CHECK -->|"Khong"| ENTITLEMENT
    MFA_UI -->|"Dung MFA"| ENTITLEMENT{"Kiem tra Tenant.Status & App Entitlement"}
    ENTITLEMENT -->|"Tenant Suspended hoac Chua mua App"| ERR_TENANT["403 App Not Entitled / Tenant Suspended"]
    ENTITLEMENT -->|"Hop le"| CONSENT_CHK{"Da co UserConsent cho Scope nay?"}
    CONSENT_CHK -->|"Chua"| CONSENT_UI["React /consent: Hien thi Scope Tieng Viet + Luu ConsentLog"]
    CONSENT_CHK -->|"Roi / FirstParty"| ISSUE_CODE["Cap AuthCode SHA-256 + Tao UserSession"]
    CONSENT_UI -->|"Dong y"| ISSUE_CODE
    ISSUE_CODE --> TOKEN_EXCHANGE["POST /oauth/token: Cap Access JWT + ID Token + Refresh Family"]

    ROUTE -->|"Luong 2: Refresh & Global SLO"| REFRESH_REQ["POST /oauth/token grant_type=refresh_token"]
    REFRESH_REQ --> CHECK_ACTIVE{"User.Active & Tenant.Active & Session.Active?"}
    CHECK_ACTIVE -->|"Bi khoa / Dinh chi"| REJECT_RT["Tu choi invalid_grant + Huy Session"]
    CHECK_ACTIVE -->|"Token da Revoked truoc do"| REUSE_ATTACK["PHAT HIEN REUSE: Huy ca TokenFamily + Kill Session + Alert"]
    CHECK_ACTIVE -->|"Hop le"| ROTATE_RT["Thu hoi token cu + Cap token moi cung FamilyId"]
    ROTATE_RT --> GLOBAL_SLO["Dang xuat Toan cuc / Force Logout"]
    GLOBAL_SLO --> BACKCHANNEL["Huy Redis JTI + Day Back-Channel Logout Webhook toi Fleet"]

    ROUTE -->|"Luong 3 & 4: Tenant & Ban quyen SaaS"| ONBOARD["Tao Tenant + Xac minh DNS TXT + Chon Goi LicensePlan"]
    ONBOARD --> CONTRACT_INV["Ky Hop dong MiniContract + Xuat HDDT TT78 QinvoiceLite"]
    CONTRACT_INV --> LICENSE_ISSUE["Phat hanh LicenseKey SHA-256 + Cap Quota MaxSeats & AppSlugs"]
    LICENSE_ISSUE --> FLEET_CHK["App Fleet goi POST /api/v1/license/check + HMAC"]
    FLEET_CHK -->|"Vuot Seat hoac Het han qua Grace 7d"| SUSP_LIC["Chuyen Suspended + Chan cap Token moi cho Tenant"]
    FLEET_CHK -->|"Hop le hoac GracePeriod"| TELEMETRY_OK["Cap nhat Telemetry + Tra canh bao han/seat ve App"]

    ROUTE -->|"Luong 5, 6, 7: JIT, Key Rotation & PDPD"| GOV_REQ["Tao Yeu cau JIT Role / Rotate JWKS / DSAR Export-Erasure"]
    GOV_REQ --> MAKER_CHECKER{"Duyet 2 lop Maker-Checker + MFA?"}
    MAKER_CHECKER -->|"Tu choi"| GOV_REJ["Dong phieu + Ghi AuditLog"]
    MAKER_CHECKER -->|"Duyet"| EXEC_GOV["Cap Role tam expiresAt / Xoay Key 2 pha / An danh hoa PII"]
    EXEC_GOV --> AUTO_REAP["Worker Auto-Revoke khi het han + Luu Hash-Chain Audit 24 thang"]
```

---

### 2.2. Đặc tả Chi tiết 8 Luồng Nghiệp vụ Cốt lõi (Entry → Middle → Reverse/Exception)

#### Luồng 1: Xác thực OIDC/OAuth2 Đa yếu tố + PKCE S256 + Conditional Access
- **Entry (Điểm vào):** Ứng dụng trong hệ sinh thái (`MiniDMS`, `MiniHTC`, `MiniWMS`, `QinvoiceLite`, `MiniService`...) gọi `GET /oauth/authorize` (hoặc `POST /oauth/par` trước để ẩn tham số nhạy cảm) kèm `client_id`, `redirect_uri`, `scope`, `state`, `nonce`, `code_challenge`, `code_challenge_method=S256`.
- **Middle (Xử lý Lõi):**
  1. **Client & Scope Gate:** Kiểm tra `Client.Status == Active`, đối khớp chính xác `redirect_uri` (exact string match, không wildcard), tách danh sách `scope` và chỉ giữ phần giao với `Client.AllowedScopes` (nếu không còn `openid` hoặc có scope cấm -> trả lỗi `invalid_scope`). Ép buộc `code_challenge_method == "S256"` khi `RequirePkce == true`.
  2. **Conditional Access & Risk Scoring:** Đánh giá `ConditionalAccessPolicies` theo thứ tự `Priority`: kiểm tra IP CIDR của người dùng, phát hiện đổi quốc gia/IP bất thường, kiểm tra trạng thái `User.Status` và `LockoutEndUtc`.
  3. **React Authentication (`/login` & `/mfa`):** Nếu chưa có cookie phiên `minisso.sid` hợp lệ (hoặc client gửi `prompt=login`, hoặc phiên quá `max_age`):
     - Xác thực Email + Password (PBKDF2-SHA256 100k vòng), đếm số lần sai để khóa tự động khi đạt ngưỡng `MaxFailedAttempts` (mặc định 5 lần / 15 phút).
     - Nếu `MustChangePassword == true` (tài khoản mới mời hoặc vừa reset) -> ép đổi mật khẩu đạt Policy trước khi đi tiếp.
     - **Step-up MFA:** Bắt buộc xác minh `TOTP`, `WebAuthn Passkey`, hoặc `Backup Code` nếu user đã bật MFA, hoặc role nằm trong nhóm nhạy cảm (`Admin`, `SecurityOfficer`, `BillingAdmin`), hoặc Policy yêu cầu.
  4. **Tenant & App Entitlement Gate:** Kiểm tra `Tenant.Status` phải thuộc `Active` hoặc `GracePeriod`, đồng thời kiểm tra `AppLicense.AllowedAppSlugs` của Tenant đó có chứa `Client.AppSlug` hay không và User có ít nhất 1 `UserRoleAssignment` hiệu lực trên Client/Tenant.
  5. **Consent Memory (`/consent`):** Kiểm tra bảng `UserConsents(UserId, ClientId, ScopesHash)`. Nếu `Client.IsFirstParty == true` hoặc user đã đồng ý đủ các scope này trước đó -> bỏ qua màn hình hỏi quyền. Ngược lại, hiển thị React `/consent` giải thích rõ từng quyền bằng tiếng Việt (lấy từ `OAuthScopes`) và ghi nhận `UserConsent` + `ConsentVersion` theo chuẩn NĐ 13/2023/NĐ-CP.
  6. **Cấp Code & Session:** Tạo `UserSession` mới (lưu IP, User-Agent, DeviceFingerprint, `MfaMethodUsed`, `AcrLevel`), tạo `AuthCode` (lưu SHA-256 hash vào DB, TTL 120s, gắn `Nonce` & `SessionId`), redirect về `redirect_uri?code=...&state=...`.
  7. **Đổi Token (`POST /oauth/token`):** Xác thực `ClientSecret` (hỗ trợ secret hiện tại hoặc secret cũ đang trong grace window), xác thực PKCE `S256`, **kiểm tra lại `User.Status == Active` và `Tenant.Status != Suspended`**, phát hành `AccessToken` (JWT RS256 15 phút), `IdToken` (chứa `nonce`, `auth_time`, `acr`, `amr`, `at_hash`, `tenant_id`, `tenant_code`, `roles`), và `RefreshToken` (lưu SHA-256 hash, gắn `FamilyId` & `SessionId`).
- **Reverse / Exception (Hoàn tác & Ngoại lệ):**
  - Nếu người dùng bấm "Từ chối" tại `/consent` -> redirect về `redirect_uri?error=access_denied&state=...` và ghi `SecurityAuditLog`.
  - Nếu một `AuthCode` đã `Consumed == true` bị gửi lại ở `/oauth/token` (dấu hiệu bị đánh cắp code) -> **thu hồi ngay lập tức toàn bộ `RefreshToken` và `UserSession` được sinh ra từ `AuthCode` đó** (RFC 6749 §4.1.2).

#### Luồng 2: Vòng đời Refresh Token, Chống Reuse Attack & Global Single Logout (Back-Channel SLO)
- **Entry:** Client app gửi `POST /oauth/token` (`grant_type=refresh_token`), hoặc gọi `POST /oauth/revoke`, hoặc người dùng/Admin bấm Đăng xuất tại `GET/POST /oauth/logout` hay nút "Thu hồi Phiên".
- **Middle:**
  1. **Kiểm tra Trạng thái Toàn chuỗi:** Băm SHA-256 `refresh_token`, truy vấn `RefreshTokens` join `Users`, `Tenants`, `UserSessions`. Nếu `User.Status != Active`, `Tenant.Status == Suspended`, hoặc `UserSession.Status != Active` -> **từ chối ngay** (`invalid_grant`) và thu hồi toàn bộ family.
  2. **Refresh Token Reuse Detection:** Nếu token tìm thấy trong DB có `Revoked == true`: hệ thống xác định đây là **tấn công phát lại token đã xoay vòng**. Ngay lập tức cập nhật `Revoked = true, RevokedReason = 'ReuseDetected'` cho **toàn bộ token cùng `FamilyId`**, đóng `UserSession`, đưa `jti` vào Redis Blacklist, và bắn cảnh báo khẩn cấp mức `CRITICAL`.
  3. **Xoay Token Hợp lệ:** Đánh dấu token cũ `Revoked = true`, `ReplacedByTokenHash = newHash`, sinh token mới cùng `FamilyId` và `SessionId`.
  4. **Global Single Logout (SLO):** Khi User đăng xuất ở MiniSSO hoặc Admin khóa User / thu hồi phiên -> đóng `UserSession`, thu hồi toàn bộ `RefreshToken` của phiên đó, đưa `jti`/UserId vào Redis Revocation Cache (TTL = 15 phút), và tạo bản ghi `WebhookDelivery` gửi `logout_token` (JWT ký bằng `SigningKey` chứa `sid` + `sub` theo chuẩn OIDC Back-Channel Logout 1.0) tới `BackChannelLogoutUri` của mọi ứng dụng Client mà User đã đăng nhập trong phiên đó.
- **Reverse:** Nếu app vệ tinh đang down/sleep khiến Back-Channel Logout trả lỗi HTTP `5xx`/timeout -> `WebhookDelivery` tự động xếp hàng retry backoff (10s, 30s, 2m, 10m, 30m) tối đa 5 lần và đánh dấu cảnh báo trên màn hình `UserSessions`.

#### Luồng 3: Onboarding Tenant Doanh nghiệp B2B, Xác minh Domain & Provisioning Liên thông
- **Entry:** Đội ngũ Kinh doanh/Admin tạo mới `Tenant` hoặc Khách hàng đăng ký gói dùng thử (`Trial 14 ngày`).
- **Middle:**
  1. Tạo `Tenant` (`TenantCode`, `Name`, `TaxCode` MST 10/13 số, `Status = PendingVerification`). Sinh mã xác minh DNS TXT (`minisso-domain-verify=<token>`).
  2. Khi Tenant gắn bản ghi TXT hoặc được Admin xác thực thủ công -> chuyển `VerifiedDomains`, kích hoạt tính năng **Home Realm Discovery (HRD)** (khi nhân viên nhập email `@congty.vn` trên màn `/login`, giao diện tự nhận diện logo/tên Tenant và áp dụng chính sách SSO/MFA riêng của Tenant đó).
  3. Gắn `LicensePlan` -> tạo `Subscription` -> tự động ánh xạ các `Client` được phép truy cập.
  4. Tạo tài khoản `TenantAdmin` đầu tiên ở trạng thái `Invited` -> gửi token kích hoạt 1 lần (hiệu lực 24h) -> User tự đặt mật khẩu và thiết lập TOTP/Passkey.
  5. Bắn Webhook `tenant.provisioned` và `user.created` tới các ứng dụng trong hệ sinh thái (`MiniGate`, `MiniDMS`, `MiniWMS`, `QinvoiceLite`...) để khởi tạo workspace tương ứng.
- **Reverse:** Nếu lời mời quá hạn 24h -> token vô hiệu hóa, `TenantAdmin` có thể bấm "Gửi lại lời mời". Nếu hết Trial 14 ngày không nâng cấp -> chuyển `Subscription.Status = Expired`, đóng quyền truy cập ứng dụng nhưng giữ nguyên cấu hình Tenant thêm 30 ngày chờ gia hạn.

#### Luồng 4: Thương mại hóa Bản quyền SaaS, Liên thông Hợp đồng/HĐĐT TT78 & Fleet Heartbeat Enforcement
- **Entry:** Giao dịch bán/gia hạn gói bản quyền Tenant trên MiniSSO hoặc sự kiện khởi động/heartbeat từ các app trong fleet gọi `POST /api/v1/license/check`.
- **Middle:**
  1. **Tạo Gói & Hợp đồng (`Subscriptions` + `AppLicenses`):** Chọn `TenantId`, `PlanId`, số `MaxSeats`, danh sách `AllowedAppSlugs`, danh sách `AllowedHosts` (tùy chọn khóa theo domain/host thực tế). Hệ thống sinh `LicenseKey` ngẫu nhiên chuẩn mật mã (hiện toàn văn **duy nhất 1 lần**, lưu SHA-256 hash + `KeyPrefix` vào DB).
  2. **Tích hợp Ký Hợp đồng & Xuất HĐĐT TT78 (Cross-App Handoff):**
     - Bấm **"Tạo Hợp đồng Điện tử"**: MiniSSO gọi API `MiniContract` (dùng M2M `client_credentials`) truyền thông tin Tenant, MST, giá trị gói -> nhận `ContractNo` và link ký số/OTP.
     - Bấm **"Xuất Hóa đơn TT78"**: MiniSSO gọi API `QinvoiceLite` truyền chi tiết dòng cước + tiền thuê bao + thuế GTGT -> nhận `InvoiceNo`, `CqtCode` và lưu vào `Subscription.QInvoiceRef`.
  3. **Kiểm thực Runtime (`POST /api/v1/license/check`):**
     - Payload nhận: `{ licenseKey, appSlug, instanceHost, activeUserCount, timestamp, signature }`.
     - Xác minh chữ ký HMAC (hoặc cho phép fallback chế độ tương thích ngược có gắn cảnh báo `UnverifiedSignature` trong giai đoạn chuyển đổi).
     - Kiểm tra: Key tồn tại & chưa `Revoked`, `appSlug` có trong `AllowedAppSlugs`, `instanceHost` khớp `AllowedHosts` (nếu có cấu hình; nếu lạ -> gắn cờ `ShadowHostAlert`), so sánh `activeUserCount` với `MaxSeats`.
     - Đọc cấu hình License từ **Redis Cache (TTL 5 phút)** để đạt độ trễ `< 20ms`; đẩy ghi `LicenseCheckLog` qua hàng đợi bất đồng bộ để không làm nghẽn lúc 18 app cùng khởi động.
  4. **Ân hạn & Khóa Tự động:** Hết `ExpiresAt` -> vào `GracePeriod` 7 ngày (trả `valid: true, status: "grace", daysRemaining` để app con hiện cảnh báo gia hạn mà không làm đứt nghiệp vụ sản xuất). Hết 7 ngày ân hạn -> chuyển `Suspended`, trả `valid: false` và chặn cấp Token mới.
- **Reverse:** Nếu nghi ngờ lộ `LicenseKey` -> bấm **Thu hồi & Cấp lại (Revoke & Re-issue)**; key cũ chuyển `Revoked` vĩnh viễn không thể khôi phục, key mới giữ nguyên ngày hết hạn và hợp đồng.

#### Luồng 5: Yêu cầu & Phê duyệt Quyền Đặc quyền Tạm thời (JIT Access / Break-Glass)
- **Entry:** Kỹ thuật viên/Vận hành cần nâng quyền tạm thời (`SuperAdmin`, `SecurityOfficer`, hoặc quyền truy cập hỗ trợ Tenant cụ thể) để xử lý sự cố.
- **Middle:**
  1. Tạo `GovernanceRequest(RequestType = JIT_Role)` điền `TargetRoleId`, `TargetTenantId`, `RequestedDurationMin` (15–240 phút), `TicketRef` (liên kết ticket `MiniCSKH`), và lý do chi tiết.
  2. Hệ thống gửi thông báo duyệt tới `SecurityOfficer` hoặc `TenantAdmin`. **Chặn tuyệt đối người tạo tự duyệt** (`RequesterUserId != ApproverUserId`).
  3. Người duyệt xem chi tiết ticket, xác thực **Step-up MFA** rồi bấm Phê duyệt -> sinh bản ghi `UserRoleAssignment(GrantType = JIT_Temporary, ExpiresAtUtc = Now + Duration)` và ghi `SecurityAuditLog`.
- **Reverse:** Worker chạy mỗi 60 giây tự động quét các assignment hết hạn -> chuyển `Expired`, thu hồi quyền và bắn Back-Channel Logout buộc phiên làm việc quay về quyền thông thường.

#### Luồng 6: Xoay vòng Khóa Ký JWT Không Gián đoạn (Zero-Downtime JWKS Rotation) & Secret Client
- **Entry:** Lịch tự động 90 ngày hoặc Security Officer kích hoạt xoay khóa trên màn hình `SigningKeys` / `Clients`.
- **Middle:**
  1. Sinh cặp khóa RSA-2048/ES256 mới ở trạng thái `PendingPublish`. Endpoint `/.well-known/jwks.json` trả về **cả mảng `keys`**: khóa đang ký (`ActiveSigning`) + khóa mới (`PendingPublish`) + khóa vừa thay (`VerifyOnly`).
  2. Sau cửa sổ làm nóng cache (mặc định 24 giờ, hoặc Admin chọn kích hoạt ngay sau 5 phút nếu cần), chuyển khóa mới thành `ActiveSigning`, khóa cũ thành `VerifyOnly`. Mọi JWT đã phát hành trước đó vẫn được toàn bộ fleet xác minh hợp lệ cho đến khi hết TTL 15 phút.
  3. Sau 24 giờ ở `VerifyOnly` -> khóa cũ chuyển `Retired` và rút khỏi JWKS.
  4. Tương tự, khi xoay `ClientSecret` ở màn `Clients`: đẩy `ClientSecretHash` hiện tại sang `PreviousClientSecretHash` với `PreviousSecretExpiresAt = Now + 7 ngày`, tạo secret mới (hiển thị **1 lần duy nhất**) để team DevOps cập nhật dần trên các service mà không gây downtime `invalid_client`.
- **Reverse:** Trong sự cố khẩn cấp (lộ Private Key hoặc lộ Client Secret), Security Officer chọn **"Thu hồi Khẩn cấp Ngay lập tức"**: khóa/secret cũ chuyển `EmergencyRevoked`, bị loại khỏi JWKS & xác thực ngay lập tức, đồng thời đóng mọi phiên/token liên quan.

#### Luồng 7: Tự phục vụ Người dùng & Thực thi Quyền Chủ thể Dữ liệu (PDPD 2025/2026 DSAR)
- **Entry:** Người dùng cuối vào trang `/profile` để tự quản lý bảo mật cá nhân hoặc gửi yêu cầu DSAR theo Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15.
- **Middle:**
  1. Quản lý tài khoản cá nhân: Đổi mật khẩu (chặn trùng 5 mật khẩu gần nhất), bật/tắt `TOTP` bằng mã QR, đăng ký `Passkey WebAuthn`, tải `10 Backup Recovery Codes` (lưu hash, xem 1 lần), xem danh sách thiết bị đang đăng nhập và bấm "Đăng xuất khỏi thiết bị này / Đăng xuất mọi thiết bị".
  2. **DSAR Export (Quyền được cung cấp dữ liệu):** Tạo yêu cầu xuất toàn bộ hồ sơ định danh, lịch sử Consent và lịch sử đăng nhập cá nhân ra tệp JSON/PDF (có đếm ngược SLA <= 72 giờ).
  3. **DSAR Erasure (Quyền yêu cầu xóa dữ liệu):** Tạo `GovernanceRequest(RequestType = PDPD_Erasure)` -> DPO / `TenantAdmin` kiểm tra điều kiện tiên quyết (không còn hợp đồng tài chính/ủy quyền ký số đang hiệu lực).
- **Reverse / Exception (Xử lý xung đột Luật BVDLCN và Luật An ninh mạng 24 tháng):**
  - Không xóa vật lý (`DELETE`) bản ghi user vì sẽ phá vỡ toàn vẹn khóa ngoại của `SecurityAuditLogs` bắt buộc lưu 24 tháng theo NĐ 53/2022/NĐ-CP.
  - Thay vào đó thực thi **Cryptographic Anonymization**: thay `Email = "anon_<sha256_prefix>@anonymized.local"`, xóa trắng `FullName`, `Phone`, `PasswordHash`, xóa toàn bộ `UserMfaMethods` & `UserConsents`, thu hồi mọi `UserSessions`/`RefreshTokens`, đánh dấu `Status = Anonymized` và `AnonymizedAt = UtcNow`.

#### Luồng 8: Cổng Ứng dụng Thống nhất (`/portal`) & Cổng Dịch vụ Khách hàng (`/customer`)
- **Entry:** Người dùng nội bộ truy cập `/portal` hoặc khách hàng bên ngoài truy cập `/customer`.
- **Middle:**
  1. **Thay thế hoàn toàn hardcode & `localStorage` tại `/portal`:** Danh sách 18+ app được tải từ bảng DB `EcosystemApps` qua `GET /api/v1/ecosystem-apps`.
  2. **Lọc theo Quyền & Bản quyền:** Người dùng chỉ nhìn thấy các ứng dụng mà `Tenant` của họ có `Subscription` hợp lệ và `Role` của họ được phép truy cập. Gỡ bỏ triệt để dòng `TK / Truy cập: <email>/<mật khẩu mẫu>` khỏi giao diện.
  3. **Backend Health Poller (Thay thế `no-cors` giả):** Worker phía server ping `/healthz` từng app mỗi 60 giây và lưu trạng thái HTTP code + `LatencyMs` thật vào Redis -> `/portal` hiển thị chính xác `Online (42ms)` / `Degraded` / `Offline` thay vì `no-cors` luôn báo xanh.
  4. Cổng `/customer` giữ tách biệt với khu vực quản trị, chỉ hiển thị các ứng dụng có `PortalScope IN ('Customer', 'Both')` và điều hướng công khai qua tham số an toàn có Rate Limiting.

---

### 2.3. Hệ thống 5 Máy Trạng thái Bắt buộc (State Machines)

| Đối tượng | Tập Trạng thái (Enum) | Ma trận Chuyển Trạng thái Hợp lệ & Guard | Hành động Tự động & Reverse Path |
|---|---|---|---|
| **1. `AppUser.Status`** | `Invited`<br>`PendingMfa`<br>`Active`<br>`LockedBruteForce`<br>`SuspendedAdmin`<br>`SuspendedDormant`<br>`Offboarding`<br>`Anonymized` | `Invited` → `PendingMfa` / `Active` (Token kích hoạt hợp lệ <= 24h)<br>`PendingMfa` → `Active` (Thiết lập xong MFA)<br>`Active` ↔ `LockedBruteForce` (`FailedCount >= 5` / Hết 15p hoặc Admin mở)<br>`Active` ↔ `SuspendedAdmin` (Admin khóa có lý do)<br>`Active` ↔ `SuspendedDormant` (Worker > 97 ngày không login)<br>`Active`/`Suspended*` → `Offboarding` → `Anonymized` (Duyệt DSAR/Offboard) | Mọi chuyển đổi sang `Locked*`/`Suspended*`/`Offboarding`/`Anonymized` **bắt buộc** thu hồi toàn bộ `UserSessions` + `RefreshTokens`, thêm Redis blacklist và phát Back-Channel Logout. `Anonymized` là trạng thái cuối không thể đảo ngược. |
| **2. `Subscription.Status`** | `Trial`<br>`PendingPayment`<br>`Active`<br>`QuotaWarning`<br>`GracePeriod`<br>`Suspended`<br>`Terminated` | `Trial` → `Active` (Có thanh toán/HĐĐT) hoặc `Suspended` (Hết 14 ngày)<br>`PendingPayment` → `Active` (Xác nhận thu tiền/HĐĐT)<br>`Active` ↔ `QuotaWarning` (`ActiveSeats >= 85%`)<br>`Active`/`QuotaWarning` → `GracePeriod` (Quá `ExpiresAt` <= 7 ngày)<br>`GracePeriod` → `Active` (Gia hạn) hoặc `Suspended` (Quá 7 ngày ân hạn)<br>`Suspended` → `Active` (Gia hạn trong 30d) hoặc `Terminated` (> 30d) | Khi vào `Suspended`: chặn cấp mới Access/Refresh Token cho mọi user của Tenant (ngoại trừ `TenantAdmin` đăng nhập vào trang thanh toán gia hạn). |
| **3. `AppLicense.Status`** | `Draft`<br>`Issued`<br>`Bound`<br>`ExpiringSoon`<br>`Grace`<br>`Expired`<br>`Revoked` | `Draft` → `Issued` (Khi kích hoạt hợp đồng)<br>`Issued` → `Bound` (Lần `/license/check` hợp lệ đầu tiên ghi nhận `InstanceHost`)<br>`Bound` → `ExpiringSoon` (Còn <= 15 ngày) → `Grace` (Quá hạn <= 7 ngày) → `Expired`<br>Mọi trạng thái → `Revoked` (Thu hồi khẩn cấp, có lý do) | `Revoked` là trạng thái đóng vĩnh viễn không thể mở lại key cũ; muốn tiếp tục phải chạy luồng **Re-issue** sinh Key hash mới. |
| **4. `UserSession & RefreshToken.Status`** | `Active`<br>`StepUpVerified`<br>`Rotated`<br>`Expired`<br>`RevokedLogout`<br>`Compromised` | `Active` → `StepUpVerified` (Xác minh MFA thành công)<br>`Active`/`StepUpVerified` → `Rotated` (Khi xoay refresh token cùng `FamilyId`)<br>`Rotated` bị gửi lại → `Compromised` (Hủy cả `FamilyId`)<br>`Active`/`StepUpVerified` → `RevokedLogout` (User/Admin đăng xuất) | `Compromised` tự động kích hoạt khóa tạm phiên hiện hành, đẩy cảnh báo SOC và bắn Back-Channel Logout toàn fleet. |
| **5. `SigningKey.State`** | `PendingPublish`<br>`ActiveSigning`<br>`VerifyOnly`<br>`Retired`<br>`EmergencyRevoked` | `PendingPublish` (JWKS 24h) → `ActiveSigning`<br>`ActiveSigning` → `VerifyOnly` (Giữ trên JWKS 24h để verify token cũ) → `Retired`<br>`PendingPublish`/`ActiveSigning`/`VerifyOnly` → `EmergencyRevoked` | `EmergencyRevoked` loại bỏ tức thì khóa khỏi JWKS và vô hiệu hóa toàn bộ phiên liên quan. |

---

### 2.4. Xử lý Ngoại lệ, Edge Cases & Giao tiếp Liên ứng dụng

1. **Xử lý Độ trễ Thu hồi Access Token (JWT Stateless vs Instant Revocation):**
   - Giảm TTL mặc định của `AccessToken` từ `60 phút` hiện nay (`TokenService.AccessMinutes = 60`) xuống `15 phút` (`900 giây`).
   - Khi thu hồi phiên khẩn cấp, MiniSSO ghi `revoked:jti:<id>` và `revoked:user:<id>:after=<unix_ts>` vào Redis dùng chung + bắn Back-Channel Logout webhook tới `MiniGate`, `MiniDMS`, `MiniHTC`, `MiniWMS`, `QinvoiceLite` để app downstream chặn trong `< 1 giây`.
2. **Bảo vệ Endpoint `/api/v1/license/check` trước Bão Cold-Start của 36 App:**
   - Khi toàn bộ hệ sinh thái khởi động cùng lúc trên Render, endpoint này phải đọc thông tin License từ Redis (`TTL 5 phút`) trước khi query PostgreSQL, đồng thời đẩy ghi nhận `LicenseCheckLog` qua `Channel<LicenseCheckLog>` (Background Writer ghi lô 50 dòng/lần hoặc mỗi 2 giây) để không bao giờ gây nghẽn thread pool hay cạn kiệt kết nối DB Neon.
3. **Chống Lỗi Lệch Đồng hồ (Clock Skew) & Múi giờ Việt Nam (`UTC+7`):**
   - Toàn bộ DB lưu chuẩn `UTC` (`DateTimeOffset` / `timestamp with time zone`), validation JWT cho phép `ClockSkew = 60s`, TOTP chấp nhận sai số `±1 bước (30 giây)`. Giao diện React và báo cáo PDF/Excel định dạng hiển thị múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, `dd/MM/yyyy HH:mm`) ghi chú rõ múi giờ.
4. **Hành vi Graceful Degradation khi Redis mất kết nối:**
   - Nếu `REDIS_URL` bị ngắt tạm thời: `ICache` không ném exception làm sập `Dashboard` hoặc `LicenseCheck`, tự rơi xuống đọc DB + `IMemoryCache` nội bộ. Tuy nhiên `RefreshToken` và `UserSession` luôn ghi đồng bộ vào PostgreSQL làm nguồn dữ liệu gốc.
5. **Giao tiếp Liên ứng dụng (Cross-App Handoff Ecosystem):**
   - **MiniSSO ↔ MiniGate:** MiniGate dùng `/.well-known/jwks.json` xác thực JWT và kiểm tra Redis blacklist `jti` cho toàn bộ API Gateway.
   - **MiniSSO ↔ MiniContract:** Phát sinh hợp đồng SaaS điện tử tự động khi Tenant nâng cấp gói Enterprise.
   - **MiniSSO ↔ QinvoiceLite:** Đẩy dữ liệu đơn bản quyền SaaS sang QinvoiceLite phát hành Hóa đơn GTGT TT78 (ký XAdES-BES + mã CQT), đồng bộ ngược `InvoiceCqtCode` về `Subscriptions`.
   - **MiniSSO ↔ MiniCSKH:** Gắn `TicketRef` của MiniCSKH vào phiếu `GovernanceRequest` (JIT Break-Glass) và gửi cảnh báo sự cố đăng nhập cho đội CSKH.

---

## PHẦN 3: HỆ THỐNG 14 MÀN HÌNH MASTER DATA BẮT BUỘC

**Quy chuẩn Bắt buộc trên React SPA cho Mọi Màn hình Master Data:**
- **Hiển thị đầy đủ trên Sidebar trái:** Chia theo 4 nhóm nghiệp vụ rõ ràng + **ô lọc nhanh menu** trên đầu Sidebar.
- **Toolbar Chuẩn trên Mọi Bảng Master:**
  - Ô tìm kiếm nhanh (debounce 300ms theo mã, tên, email, IP, key prefix).
  - Bộ lọc chọn (`Tenant`, `Trạng thái`, `Khoảng ngày`).
  - Nút **`+ Thêm mới`** (hoặc hành động đặc thù như `Xoay khóa`, `Mời hàng loạt`).
  - Nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** ngay trên thanh công cụ màn hình đó (ngoài 2 nút cố định trên Header trang chủ).
- **Phân trang Bắt buộc:** Hỗ trợ chọn kích thước **`15 / 25 / 50` dòng/trang**, hiển thị dòng trạng thái `Trang X / Y · Tổng N bản ghi`. Không bao giờ đổ tràn bảng dài hàng trăm dòng.
- **CRUD Thật xuống PostgreSQL / SQLite:** Thêm, Xem chi tiết (Drawer đa tab), Sửa, Xóa mềm / Vô hiệu hóa có nhập lý do bắt buộc, Validate đầy đủ, Toast thông báo kết quả rõ ràng.

### Danh mục 14 Màn hình Master Data Đầy đủ 1:1

#### MST-01: Tổ chức / Đại lý (`Tenants`) — *Nhóm Định danh* *(MỚI — Hiện thiếu hoàn toàn)*
- **Bảng DB & Khóa ngoại:** `Tenants` (`PlanId` FK -> `LicensePlans`).
- **Cột 1:1 trên Bảng & Form:**
  1. `TenantCode` (Mã định danh duy nhất, VD `DONGDO`, `VINACORE`)
  2. `Name` (Tên pháp lý doanh nghiệp / đại lý)
  3. `TaxCode` (Mã số thuế 10 hoặc 13 số chuẩn VN, dùng liên thông xuất HĐĐT)
  4. `TenantType` (`Doanh nghiệp`, `Đại lý`, `Nội bộ`, `Đối tác`)
  5. `VerifiedDomains` (Danh sách tên miền đã xác minh DNS TXT, VD `dongdo.vn`)
  6. `DnsVerifyToken` & `DnsVerifyStatus` (`Đã xác minh` / `Chờ DNS`)
  7. `PlanName` & `UsedSeats / MaxSeats` (VD `42 / 50`)
  8. `PrimaryAdminEmail` & `Phone`
  9. `Status` (`PendingVerification` / `Active` / `GracePeriod` / `Suspended` / `Terminated`)
  10. `CreatedAt`
- **Nghiệp vụ CRUD:** Tạo Tenant, Sửa thông tin pháp lý/MST, Thêm domain & Bấm "Kiểm tra bản ghi DNS TXT", Đình chỉ / Khôi phục Tenant (khi đình chỉ tự động khóa token toàn bộ user thuộc Tenant).

#### MST-02: Người dùng Định danh (`AppUsers`) — *Nhóm Định danh* *(NÂNG CẤP TỪ MÀN USERS SƠ KHAI)*
- **Bảng DB & Khóa ngoại:** `Users` (`TenantId` FK -> `Tenants`).
- **Cột 1:1 trên Bảng & Form:**
  1. `UserCode` (Mã nhân sự / mã định danh)
  2. `Email` (Unique, lowercase)
  3. `Phone` (SĐT chuẩn VN `09x/03x/07x/08x/05x`)
  4. `FullName`
  5. `TenantName` (Liên kết tới `Tenants`, lọc theo Tenant)
  6. `Department` & `JobTitle` (Phòng ban / Chức danh)
  7. `RolesSummary` (Badge vai trò từ `UserRoleAssignments`, không còn gõ CSV tự do)
  8. `MfaStatus` (`TOTP`, `Passkey`, `Chưa bật`)
  9. `Status` (`Invited` / `PendingMfa` / `Active` / `LockedBruteForce` / `SuspendedAdmin` / `SuspendedDormant` / `Offboarding` / `Anonymized`)
  10. `FailedLoginCount` & `LockoutEndUtc`
  11. `LastLoginAt` & `LastLoginIp`
  12. `CreatedAt`
- **Nghiệp vụ CRUD:** Thêm mới hoặc **Gửi Email Mời Kích hoạt (Invite)**, Import CSV hàng loạt (kiểm tra Seat quota trước khi lưu), Sửa thông tin, Đổi Tenant/Phòng ban, Đặt lại mật khẩu + ép đổi lần đầu, Mở khóa Brute-force, Thu hồi toàn bộ phiên, Xóa mềm / Ẩn danh hóa DSAR.

#### MST-03: Vai trò & Ma trận Quyền (`Roles & Permissions`) — *Nhóm Phân quyền* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `Roles`, `Permissions`, `RolePermissions` (`TenantId` FK nullable = Global).
- **Cột 1:1 trên Bảng & Form:**
  1. `RoleCode` (VD `SSO_ADMIN`, `DMS_SALE_MGR`, `QINVOICE_ACCOUNTANT`)
  2. `RoleName` (Tên tiếng Việt rõ nghĩa)
  3. `ScopeNamespace` (Phân hệ áp dụng: `minisso`, `minidms`, `miniwms`, `qinvoicelite`...)
  4. `TenantScope` (`Toàn hệ thống` hoặc tên `Tenant` sở hữu)
  5. `PermissionCount` (Số quyền hạn được tích chọn)
  6. `RequireMfa` (Bắt buộc có MFA mới được kích hoạt Role này)
  7. `MaxSessionMinutes` (Giới hạn thời lượng phiên tối đa cho Role nhạy cảm)
  8. `IsSystem` (Khóa không cho xóa vai trò hệ thống)
  9. `IsActive` & `UpdatedAt`
- **Nghiệp vụ CRUD:** Thêm/Sửa Role với cây tích chọn Permissions phân theo từng App; Nhân bản (Clone) Role; Chặn xóa nếu đang có User gán Role đó.

#### MST-04: Phân quyền & Hiệu lực Tạm thời (`UserRoleAssignments`) — *Nhóm Phân quyền* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `UserRoleAssignments` (`UserId` FK -> `Users`, `RoleId` FK -> `Roles`, `ClientId` FK nullable -> `Clients`, `ApprovedByUserId` FK -> `Users`).
- **Cột 1:1 trên Bảng & Form:**
  1. `UserEmail` & `FullName`
  2. `TenantName`
  3. `RoleCode` & `RoleName`
  4. `TargetClientName` (`Tất cả App thuộc Tenant` hoặc cụ thể 1 App như `QinvoiceLite`)
  5. `GrantType` (`Vĩnh viễn` / `JIT Tạm thời`)
  6. `StartsAtUtc` & `ExpiresAtUtc` (Bắt buộc nếu là JIT)
  7. `TicketRef` & `ApproverEmail`
  8. `Status` (`Active` / `Expired` / `Revoked`)
- **Nghiệp vụ CRUD:** Gán Role cho User theo từng App hoặc toàn Tenant; Tạo yêu cầu JIT chuyển sang luồng Maker-Checker; Thu hồi quyền tức thì kèm Back-Channel Logout.

#### MST-05: Ứng dụng OAuth2 / OIDC (`Clients`) — *Nhóm OIDC & Ứng dụng* *(NÂNG CẤP TỪ MÀN CLIENTS SƠ KHAI)*
- **Bảng DB & Khóa ngoại:** `Clients` (`OwnerTenantId` FK nullable -> `Tenants`).
- **Cột 1:1 trên Bảng & Form:**
  1. `ClientId` (Unique)
  2. `Name` (Tên ứng dụng)
  3. `AppCategory` (`Auto & Đại lý`, `Kho & Cung ứng`, `Tài chính & HĐĐT`, `CRM`, `Hạ tầng`)
  4. `ClientType` (`SPA_PKCE`, `Confidential_Web`, `M2M_Service`, `Mobile_Native`)
  5. `RedirectUris` (Danh sách đa dòng có validate HTTPS / localhost)
  6. `PostLogoutRedirectUris` & `BackChannelLogoutUri`
  7. `AllowedGrants` & `AllowedScopes` (Chọn từ `OAuthScopes`)
  8. `RequirePkce` (Mặc định ép `S256`) & `RequireConsent` & `IsFirstParty`
  9. `AccessTokenTtlSec` (VD `900`s) & `RefreshTokenTtlDays` (VD `30`d)
  10. `SecretStatus` (`Public`, `Confidential - Có Secret`, `Đang xoay Dual-Secret tới ngày...`)
  11. `Status` (`Active` / `Disabled` / `Archived`)
- **Nghiệp vụ CRUD:** Tạo mới, Sửa URI/Scopes/Grants/TTL (điều mà bản hiện tại không làm được!), **Xoay Client Secret có Grace Window 7 ngày** (hiển thị Secret mới 1 lần kèm nút Copy), Bật/Tắt, Xóa mềm.

#### MST-06: Định nghĩa Scope & Ánh xạ Claim (`OAuthScopes`) — *Nhóm OIDC & Ứng dụng* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `OAuthScopes`, `ClaimMappings`.
- **Cột 1:1 trên Bảng & Form:**
  1. `ScopeName` (VD `openid`, `profile`, `email`, `roles`, `tenant`, `api`, `invoice:sign`)
  2. `DisplayNameVi` (Tên hiển thị thân thiện trên màn hình Consent)
  3. `DescriptionVi` (Giải thích rõ cho người dùng hiểu app sẽ đọc gì)
  4. `MappedClaims` (Danh sách JWT claim được nhúng khi có scope này: `sub`, `tenant_id`, `tenant_code`, `tax_code`, `role`, `apps`)
  5. `SensitivityLevel` (`Standard` / `Sensitive_PII` / `Privileged`)
  6. `RequireConsent` & `IsDefault` & `IsActive`
- **Nghiệp vụ CRUD:** Quản trị danh mục Scope & Claim động; đảm bảo không cho `Client` tự ý xin claim nhạy cảm nếu chưa được cấp phép.

#### MST-07: Gói Cước Bản quyền SaaS (`LicensePlans`) — *Nhóm Thương mại & Bản quyền* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `LicensePlans` (Root thương mại).
- **Cột 1:1 trên Bảng & Form:**
  1. `PlanCode` (VD `STARTER-2026`, `PRO-FLEET`, `ENTERPRISE-UNL`)
  2. `PlanName`
  3. `BillingCycle` (`Monthly` / `Annual` / `Perpetual`)
  4. `BasePriceVnd` (Định dạng tiền tệ VNĐ)
  5. `IncludedSeats` (Số user mặc định trong gói)
  6. `OveragePricePerSeatVnd` (Đơn giá tính thêm/user/tháng khi vượt Seat)
  7. `MaxClients` & `IncludedAppSlugs` (Tích chọn các app được mở khóa)
  8. `SlaUptimePercent` (VD `99.9%`) & `GraceDays` (VD `7`)
  9. `IsActive` & `CreatedAt`
- **Nghiệp vụ CRUD:** Thêm/Sửa/Ngừng kinh doanh gói cước; không cho sửa giá hồi tố lên các hợp đồng đang hiệu lực (chỉ áp dụng cho chu kỳ gia hạn mới).

#### MST-08: Hợp đồng & Bản quyền Tenant (`Subscriptions & AppLicenses`) — *Nhóm Thương mại & Bản quyền* *(CÓ ENTITY NHƯNG MẤT HÚT UI)*
- **Bảng DB & Khóa ngoại:** `Subscriptions`, `Licenses` (`TenantId` FK -> `Tenants`, `PlanId` FK -> `LicensePlans`).
- **Cột 1:1 trên Bảng & Form:**
  1. `ContractNo` (Mã hợp đồng, VD `HD-2026-0018`)
  2. `LicenseKeyMasked` + `KeyPrefix` (VD `FLET-****-8A2F`, toàn văn chỉ hiện 1 lần khi cấp/xoay)
  3. `TenantName` & `PlanName`
  4. `AllowedAppSlugs` (Badge các app được cấp phép)
  5. `UsedSeats / MaxSeats` (Progress bar cảnh báo vàng `>=85%`, đỏ `>=100%`)
  6. `AllowedHosts` (Domain/Host hợp lệ được phép chạy license)
  7. `BillingAmountVnd` & `BillingStatus` (`Unpaid` / `Paid` / `Overdue`)
  8. `QInvoiceCqtCode` (Mã hóa đơn TT78 trả về từ `QinvoiceLite`) & `MiniContractStatus`
  9. `StartsAt`, `ExpiresAt`, `GraceDays`, `AutoRenew`
  10. `LicenseStatus` (`Draft` / `Issued` / `Bound` / `ExpiringSoon` / `Grace` / `Expired` / `Revoked`)
- **Nghiệp vụ CRUD:** Cấp mới License, Gia hạn hợp đồng, Nâng cấp Seat tức thì, Thu hồi & Cấp lại Key (Revoke & Re-issue), Nút thao tác nhanh **"Ký HĐ MiniContract"** & **"Xuất HĐĐT TT78 QinvoiceLite"**.

#### MST-09: Nhật ký Kiểm tra Bản quyền (`LicenseCheckLogs`) — *Nhóm Thương mại & Bản quyền* *(CÓ API NHƯNG MẤT HÚT UI)*
- **Bảng DB & Khóa ngoại:** `LicenseCheckLogs` (`LicenseId` FK -> `Licenses`, `TenantId` FK -> `Tenants`).
- **Cột 1:1 trên Bảng:**
  1. `CheckedAt` (Múi giờ VN `dd/MM/yyyy HH:mm:ss`)
  2. `AppSlug` (`minidms`, `minihtc`, `miniwms`, `qinvoicelite`...)
  3. `TenantName` & `LicenseKeyMasked`
  4. `InstanceHost` & `RemoteIp`
  5. `ReportedSeats` (Số lượng user đang hoạt động tại app vệ tinh gửi về)
  6. `LatencyMs`
  7. `Result` (`Hợp lệ` / `Ân hạn` / `Từ chối`)
  8. `AlertFlag` (`Normal` / `ShadowHost` / `OverSeat` / `Expired` / `BadSignature`)
  9. `Message`
- **Nghiệp vụ:** Chỉ đọc (Immutable), lọc nâng cao theo `AlertFlag`, `AppSlug`, `TenantId`, ngày kiểm tra; phân trang `15/25/50`; bấm vào `ShadowHost` để thêm Host vào whitelist hoặc thu hồi key.

#### MST-10: Chính sách Bảo mật & Conditional Access (`ConditionalAccessPolicies`) — *Nhóm An ninh & Phiên* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `ConditionalAccessPolicies` (`TenantId` FK nullable).
- **Cột 1:1 trên Bảng & Form:**
  1. `Priority` (Số thứ tự đánh giá từ nhỏ đến lớn)
  2. `PolicyName`
  3. `TenantScope` (`Toàn cục` hoặc `Tenant`)
  4. `TargetRoles` & `TargetClientIds`
  5. `RequireMfa` (`Always` / `AdminOnly` / `UntrustedIp` / `Off`)
  6. `AllowedIpCidrs` & `BlockedCountries`
  7. `MinPasswordLength` (mặc định `10`), `PasswordHistoryCount` (`5`), `PasswordExpiryDays` (`90`)
  8. `MaxFailedAttempts` (`5`), `LockoutMinutes` (`15`)
  9. `MaxConcurrentSessions` (`3`) & `IdleTimeoutMinutes` (`30`)
  10. `IsActive` & `UpdatedAt`
- **Nghiệp vụ CRUD:** Thêm/Sửa/Sắp xếp ưu tiên Policy, Chế độ "Dry-Run (Report-Only)" kiểm thử trước khi ép chặn thật để tránh tự khóa Admin.

#### MST-11: Khóa Ký JWT & Chứng thư Số (`SigningKeys`) — *Nhóm An ninh & Phiên* *(CÓ ENTITY NHƯNG MẤT HÚT UI)*
- **Bảng DB & Khóa ngoại:** `SigningKeys`.
- **Cột 1:1 trên Bảng:**
  1. `Kid` (Key ID ngắn gọn)
  2. `Algorithm` (`RS256` / `ES256`) & `KeySize` (`2048` / `4096`)
  3. `State` (`PendingPublish` / `ActiveSigning` / `VerifyOnly` / `Retired` / `EmergencyRevoked`)
  4. `PublicKeyThumbprint` (SHA-256)
  5. `CreatedAt`, `ActivatedAt`, `RotatedAt`, `ExpiresAt`
- **Nghiệp vụ CRUD:** Xem chi tiết Public Key JWK/PEM, Nút **"Chuẩn bị Khóa Mới (PendingPublish)"**, **"Chuyển thành Khóa Ký Chính (Promote)"**, **"Thu hồi Khẩn cấp"**. Không bao giờ hiển thị hoặc xuất `PrivateKeyPkcs8` qua API/Export.

#### MST-12: Phiên Đăng nhập & Thiết bị Tin cậy (`UserSessions & MfaDevices`) — *Nhóm An ninh & Phiên* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `UserSessions`, `UserMfaMethods`, `RefreshTokens` (`UserId` FK, `TenantId` FK).
- **Cột 1:1 trên Bảng:**
  1. `SessionId` (Rút gọn)
  2. `UserEmail` & `TenantName`
  3. `ClientAppsJoined` (Danh sách các app con đang dùng chung phiên SSO này)
  4. `DeviceOsBrowser` & `DeviceFingerprint`
  5. `IpAddress` & `GeoLocation`
  6. `MfaMethodUsed` (`WebAuthn Passkey`, `TOTP`, `Email OTP`, `None`) & `AcrLevel` (`loa1` / `loa2`)
  7. `CreatedAt`, `LastActivityAt`, `ExpiresAt`
  8. `Status` (`Active` / `StepUpVerified` / `RevokedLogout` / `Compromised`)
  9. `BackChannelLogoutStatus` (`NotRequired` / `Delivered` / `PendingRetry` / `Failed`)
- **Nghiệp vụ:** Theo dõi phiên sống toàn hệ thống, nút **"Thu hồi Phiên này"** và **"Kill toàn bộ phiên của User/Tenant"**, xem thiết bị MFA đã đăng ký của User và nút "Reset MFA" (khi nhân viên mất điện thoại, yêu cầu xác minh danh tính).

#### MST-13: Danh mục Ứng dụng Hệ sinh thái (`EcosystemApps`) — *Nhóm Hệ sinh thái* *(THAY THẾ HARDCODE JS)*
- **Bảng DB & Khóa ngoại:** `EcosystemApps` (`ClientId` FK nullable -> `Clients`).
- **Cột 1:1 trên Bảng & Form:**
  1. `AppSlug` (Unique, VD `minidms`, `minihtc`, `qinvoicelite`)
  2. `AppName` & `Category` (`auto`, `supply`, `finance`, `crm`, `infra`, `dropship`, `macro`)
  3. `LinkedClientId` (FK nối sang `Clients`)
  4. `PublicUrl` & `HealthPath` (`/healthz` hoặc `/api/v1/health`)
  5. `PortalScope` (`InternalPortal` / `CustomerPortal` / `Both`)
  6. `RequireLicenseCheck` (`true/false`)
  7. `LastHealthStatus` (`Healthy` / `Degraded` / `Down`) & `LastLatencyMs` & `LastCheckedAt`
  8. `SortOrder` & `IsActive`
- **Nghiệp vụ CRUD:** Loại bỏ hoàn toàn mảng `DEFAULT_APPS` và `localStorage` trong `PortalPage.jsx` / `CustomerPortalPage.jsx`; cho phép Admin cấu hình URL chuẩn ngay trên DB, tự động kích hoạt Health Check nền từ Backend.

#### MST-14: Yêu cầu Phê duyệt JIT & DSAR (`GovernanceRequests`) — *Nhóm Quản trị & Tuân thủ* *(MỚI)*
- **Bảng DB & Khóa ngoại:** `GovernanceRequests` (`RequesterUserId` FK, `ApproverUserId` FK, `TenantId` FK).
- **Cột 1:1 trên Bảng & Form:**
  1. `RequestCode` (VD `GOV-2026-0042`)
  2. `RequestType` (`JIT_Role`, `Client_Onboarding`, `PDPD_Export`, `PDPD_Erasure`)
  3. `RequesterEmail` & `TenantName`
  4. `TargetSummary` (Role / Client / User mục tiêu)
  5. `Justification` & `TicketRef`
  6. `RequestedDurationMin` (cho JIT)
  7. `SlaDeadlineAt` (Đếm ngược `72h` với DSAR)
  8. `ApproverEmail` & `DecidedAt`
  9. `Status` (`Pending` / `Approved` / `Rejected` / `Executed` / `Expired`)
- **Nghiệp vụ CRUD:** Gửi yêu cầu, Phê duyệt / Từ chối với ràng buộc Maker-Checker + Step-up MFA, Tự động thực thi khi duyệt (gán Role có hạn dùng hoặc xuất/ẩn danh hóa dữ liệu DSAR).

---

## PHẦN 4: HỆ THỐNG 8 BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

### 4.1. Tháp Chỉ số Điều hành Trang chủ (Executive Control Tower KPIs)

Thay thế 3 thẻ số thô ở `Dashboard` bằng 6 thẻ KPI động có bộ lọc `Tenant` + `7 ngày / 30 ngày / 90 ngày` + mũi tên biến động so với kỳ trước:

1. **Tỷ lệ Xác thực Thành công (Auth Success Rate):**
   $$\text{Auth Success Rate (\%)} = \frac{N_{\text{Login\_Success}}}{N_{\text{Login\_Success}} + N_{\text{Login\_Failed}}} \times 100$$
2. **Tỷ lệ Phủ Bảo mật Đa yếu tố (MFA Coverage Rate):**
   $$\text{MFA Coverage (\%)} = \frac{\text{ActiveUsers}_{\text{MfaEnabled}}}{\text{ActiveUsers}_{\text{Total}}} \times 100$$
3. **Doanh thu Định kỳ Hàng tháng (Monthly Recurring Revenue — MRR):**
   $$\text{MRR} = \sum \text{MonthlySub} + \sum \frac{\text{AnnualSub}}{12} + \sum \left(\max(0, \text{ActiveSeats} - \text{IncludedSeats}) \times \text{OveragePrice}\right)$$
4. **Hiệu suất Khai thác Seat Bản quyền (Seat Utilization):**
   $$\text{Seat Utilization (\%)} = \frac{\sum \text{ActiveUsersInActiveTenants}}{\sum \text{MaxSeatsInActiveLicenses}} \times 100$$
5. **Sự cố An ninh Nghiêm trọng (Critical Security Alerts 24h):** Tổng số `TokenReuseDetected` + `BruteForceLockout` + `ShadowHostDetected`.
6. **Sức khỏe Hệ sinh thái OIDC (Fleet Availability SLA):**
   $$\text{Fleet SLA (\%)} = \frac{\text{HealthyAppChecks}}{\text{TotalAppChecks}} \times 100$$

---

### 4.2. Chi tiết 8 Báo cáo BI Bắt buộc (Kèm Công thức, Biểu đồ & Drill-down)

#### RPT-01: Báo cáo Lưu lượng Xác thực & Hiệu năng OIDC (`Auth Traffic & Token Latency`)
- **Công thức & Chỉ số:**
  - Tổng lượt cấp Token theo `GrantType` (`authorization_code`, `refresh_token`, `client_credentials`, `password`).
  - **Tỷ lệ Grant cũ cần loại bỏ:** $\text{Legacy Password Grant (\%)} = \frac{\text{PasswordTokens}}{\text{TotalTokens}} \times 100$ (mục tiêu giảm dần về `0%`).
  - **Độ trễ cấp Token P50 / P95 (ms)** và tỷ lệ lỗi theo mã (`invalid_grant`, `invalid_client`, `access_denied`, `policy_blocked`).
- **Trực quan & Drill-down:** Biểu đồ đường đa trục (Thành công vs Thất bại theo giờ/ngày) + Biểu đồ Donut phân bổ GrantType. Bấm vào từng `ClientId` để xem chi tiết lỗi Redirect URI hoặc PKCE sai.
- **Xuất file:** Excel nhiều sheet + PDF A4 Landscape.

#### RPT-02: Báo cáo Doanh thu Bản quyền SaaS & Đối soát HĐĐT (`SaaS Revenue MRR / ARR / NRR`)
- **Công thức & Chỉ số:**
  - $\text{ARR} = \text{MRR} \times 12$
  - $\text{ARPU (Doanh thu TB / Tenant)} = \frac{\text{MRR}}{\text{ActivePayingTenants}}$
  - **Tỷ lệ Giữ chân Doanh thu Ròng (Net Revenue Retention — NRR):**
    $$\text{NRR (\%)} = \frac{\text{MRR}_{\text{đầu kỳ}} + \text{MRR}_{\text{Expansion/Seat thêm}} - \text{MRR}_{\text{Contraction}} - \text{MRR}_{\text{Churn}}}{\text{MRR}_{\text{đầu kỳ}}} \times 100$$
  - **Tỷ lệ Chuyển đổi Dùng thử (Trial Conversion Rate):** $\frac{\text{ConvertedTenants}}{\text{ExpiredTrials}} \times 100$.
- **Trực quan & Drill-down:** Biểu đồ Waterfall biến động MRR theo tháng + Bảng đối soát công nợ từng Hợp đồng & trạng thái đã xuất Hóa đơn điện tử TT78 bên `QinvoiceLite` (`Đã có mã CQT` / `Chờ xuất`).
- **Xuất file:** Excel kế toán chuẩn số tiền VNĐ + PDF điều hành.

#### RPT-03: Báo cáo Tuân thủ Bản quyền & Telemetry Fleet (`License Compliance & Fleet Telemetry`)
- **Công thức & Chỉ số:**
  - $\text{Seat Usage (\%)} = \frac{\text{ActiveSeats}}{\text{MaxSeats}} \times 100$ theo từng Tenant.
  - Đếm số lần phát hiện **Shadow Instance** (`InstanceHost` hoặc `RemoteIp` không nằm trong `AllowedHosts`), số lần app chạy trong `GracePeriod`, và tỷ lệ từ chối bản quyền.
- **Trực quan & Drill-down:** Heatmap 30 ngày (`AppSlug` × `Ngày`) hiển thị tần suất gọi `/license/check`; Danh sách Top Tenant sắp hết hạn trong 30 ngày (ưu tiên chăm sóc gia hạn).
- **Xuất file:** Excel chi tiết log + PDF biên bản đối soát bản quyền.

#### RPT-04: Báo cáo Giám sát An ninh & Bất thường Xác thực (`Security Anomaly & Threat Intel`)
- **Công thức & Chỉ số:**
  - Tỷ lệ tài khoản bị khóa do Brute-force, Top 10 IP/ASN có tần suất thất bại cao nhất, số chuỗi `RefreshTokenFamily` bị đánh dấu `Compromised` do Reuse Attack, số phiên đăng nhập từ quốc gia/IP bất thường (Impossible Travel).
  - **Tỷ lệ Phiên Đặc quyền không MFA:** $\frac{\text{AdminLoginsWithoutMfa}}{\text{TotalAdminLogins}} \times 100$ (yêu cầu = `0%`).
- **Trực quan & Drill-down:** Biểu đồ cột xếp hạng IP tấn công + Timeline cảnh báo trực tiếp. Bấm vào sự kiện -> mở Drawer khóa IP hoặc Kill toàn bộ phiên của User nạn nhân.
- **Xuất file:** Excel SOC + PDF báo cáo sự cố an ninh.

#### RPT-05: Báo cáo Rà soát Phân quyền & Tài khoản Ngủ đông (`Access Entitlement & Privilege Review`)
- **Công thức & Chỉ số:**
  - **Tỷ lệ Tài khoản Ngủ đông (Dormant Rate):** $\frac{\text{ActiveUsers không login > 90 ngày}}{\text{ActiveUsers}} \times 100$ -> tính ra **Chi phí Seat Lãng phí** $= \text{DormantUsers} \times \text{SeatUnitPrice}$.
  - Danh sách tài khoản có từ 2 vai trò đặc quyền trở lên hoặc quyền JIT vừa hết hạn / sắp hết hạn.
- **Trực quan & Drill-down:** Bảng ma trận `User × Tenant × App × Role × LastLoginAt`; Tích chọn hàng loạt bấm **"Thu hồi / Ngủ đông"** để thu hồi quyền & giải phóng Seat bản quyền ngay.
- **Xuất file:** Excel rà soát định kỳ + PDF ký duyệt kiểm toán nội bộ.

#### RPT-06: Báo cáo Tuân thủ Bảo vệ Dữ liệu Cá nhân (`PDPD 2025/2026 & Consent Report`)
- **Công thức & Chỉ số:**
  - **Tỷ lệ Đáp ứng DSAR Đúng hạn (<= 72 giờ):** $\text{DSAR SLA (\%)} = \frac{\text{Requests hoàn thành} \le 72\text{h}}{\text{Tổng DSAR đến hạn}} \times 100$.
  - **Tỷ lệ Phủ Consent Phiên bản 2026:** $\frac{\text{Users đồng ý Consent hiện hành}}{\text{Total Active Users}} \times 100$.
  - Thống kê số lượng tài khoản đã `Anonymized` và lịch sử xuất dữ liệu có PII.
- **Trực quan & Drill-down:** Biểu đồ tiến độ xử lý DSAR + Bảng theo dõi từng phiếu sắp chạm ngưỡng 72h.
- **Xuất file:** Excel + PDF hồ sơ giải trình thanh tra DPO.

#### RPT-07: Báo cáo Sức khỏe Hệ sinh thái & SLA Ứng dụng (`Ecosystem Availability & OIDC Health`)
- **Công thức & Chỉ số:**
  - $\text{App Uptime (\%)} = \frac{\text{SuccessfulHealthChecks}}{\text{TotalHealthChecks}} \times 100$ (theo 18+ app trong `EcosystemApps`).
  - `Latency P50 / P95 (ms)`, tỷ lệ giao nhận thành công của Webhook Back-Channel Logout ($\frac{\text{DeliveredWebhooks}}{\text{TotalWebhooks}} \times 100$).
- **Trực quan & Drill-down:** Bảng SLA từng ứng dụng kèm Sparkline latency 24h + Log chi tiết các webhook đang kẹt cần xử lý.
- **Xuất file:** Excel vận hành + PDF SLA tháng.

#### RPT-08: Sổ cái Kiểm toán Bất biến (`Immutable Audit Ledger`)
- **Công thức & Cơ chế Toàn vẹn:**
  - Kiểm chứng toán học chuỗi băm toàn bảng: $\text{RowHash}_n = \text{SHA256}(\text{RowHash}_{n-1} \,\|\, \text{ActorId} \,\|\, \text{Action} \,\|\, \text{TargetId} \,\|\, \text{PayloadJson} \,\|\, \text{CreatedAtUtc})$.
  - Nếu có bất kỳ thao tác sửa/xóa chui dưới DB làm gãy chuỗi, báo cáo tự động gắn cờ **TAMPER DETECTED** tại đúng vị trí bản ghi bị can thiệp.
- **Trực quan & Drill-down:** Tìm kiếm tức thì theo `X-Correlation-Id` (truy vết xuyên suốt các app vệ tinh), `ActorEmail`, `Action`, `TenantId`, `From–To`.
- **Xuất file:** Excel đối soát + PDF lưu trữ 24 tháng theo NĐ 53/2022/NĐ-CP.

### 4.3. Chuẩn hóa Công nghệ Xuất File (`.xlsx` & `.pdf`) trên Render Free 512MB
- **Nút Xuất hiển thị ở 2 nơi bắt buộc:** Ngay trên Header chính của toàn ứng dụng (nhìn thấy trong 1 giây đầu khi mở web) **VÀ** trên thanh công cụ của từng màn hình Master / Báo cáo.
- **Tối ưu RAM & Chống OOM:** Thay thế `QuestPDF` (native SkiaSharp) trong `Services/SsoExportService.cs` và `MiniSSO.csproj` bằng **`PdfSharpCore`** (thuần managed C#, `0 MB` native heap) dùng font Unicode `DejaVu Sans` (`fonts-dejavu-core`) + cấu hình `Dockerfile`:
  `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000` (256MB ceiling), `DOTNET_TieredPGO=0`.
- **An toàn Dữ liệu:** Bắt buộc `[Authorize]` cho `ExportController`; luôn che PII bằng `MaskEmail` / `MaskKey` khi xuất đại trà; chỉ cho phép xuất đầy đủ thông tin cá nhân trong luồng `DSAR Export` có phê duyệt và ghi log.

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Quyền hạn RBAC 7 Vai trò Chuẩn Doanh nghiệp

| Nhóm Tài nguyên / Hành động | `SuperAdmin` (Chủ nền tảng) | `SecurityOfficer` (An ninh & DPO) | `BillingAdmin` (Kinh doanh & Kế toán) | `TenantAdmin` (Quản trị Tổ chức) | `TenantAuditor` (Kiểm toán Tổ chức) | `SupportOperator` (Vận hành CSKH) | `EndUser` (Người dùng cuối) |
|---|---|---|---|---|---|---|---|
| `Tenants` (Tạo/Sửa/Đình chỉ/DNS) | Toàn quyền | Xem + Đình chỉ khẩn | Xem + Tạo Tenant mới | Sửa hồ sơ Tenant mình | Xem Tenant mình | Xem | Không |
| `AppUsers` (CRUD/Invite/Lock/Reset) | Toàn quyền | Khóa khẩn cấp + Duyệt DSAR | Xem (đếm Seat) | CRUD trong Tenant mình | Xem trong Tenant mình | Mở khóa Brute-force + Gửi lại Invite | Tự sửa Profile, MK, MFA của mình |
| `Clients` & `OAuthScopes` | Toàn quyền + Rotate Secret | Xem + Thu hồi Client sự cố | Không | Xem App đã cấp cho Tenant | Xem | Xem | Xem trên Consent của mình |
| `Roles` & `UserRoleAssignments` | CRUD Role + Gán Role | **Duyệt phiếu JIT (Checker)** | Không | Gán Role nội bộ Tenant | Xem ma trận quyền Tenant | **Đề xuất JIT (Maker)** | Xem quyền của mình |
| `LicensePlans` & `AppLicenses` | CRUD + Revoke | Xem | **Toàn quyền CRUD + Gia hạn + Xuất HĐĐT** | Xem Hợp đồng/Seat của Tenant | Xem | Xem tình trạng hạn dùng | Không |
| `SigningKeys` & `Policies` | Xem | **Toàn quyền Rotate JWKS & Policy** | Không | Cấu hình MFA/IP cho Tenant mình | Xem Policy Tenant | Xem | Không |
| `UserSessions` & `BackChannel SLO` | Kill phiên toàn hệ thống | Kill phiên toàn hệ thống | Không | Kill phiên thuộc Tenant mình | Xem phiên Tenant | Kill 1 phiên khi có Ticket | Kill thiết bị của chính mình |
| `GovernanceRequests` (JIT & DSAR) | Dự phòng (Maker-Checker) | **Duyệt JIT & DSAR (Checker)** | Không | Duyệt DSAR của nhân viên Tenant | Xem lịch sử duyệt | Tạo phiếu hỗ trợ user | Tự tạo phiếu DSAR Export/Erasure |
| `BI Reports` & `SecurityAuditLogs` | RPT-01..08 (Toàn cục) | RPT-01, 04, 05, 06, 08 | RPT-02, RPT-03 | RPT-01, 03..08 (Phạm vi Tenant) | RPT-01..08 (Chỉ đọc Tenant) | RPT-07 | Lịch sử đăng nhập của mình |

> **Nguyên tắc Maker-Checker Cứng:** Người đề xuất cấp quyền `JIT`, xoay `SigningKey`, đình chỉ `Tenant` hoặc xử lý `DSAR` bị chặn tuyệt đối không thể tự duyệt phiếu của mình (`RequesterUserId != ApproverUserId`).

---

### 5.2. 10 Quy tắc Tự động hóa (Background Workers & Event Engine)

| Mã Rule | Tên Quy tắc & Cơ chế Kích hoạt | Điều kiện Kích hoạt (Trigger) | Hành động Tự động & Bảo toàn |
|---|---|---|---|
| **AUTO-01** | **Auto-Lockout Brute-Force** *(Realtime)* | `FailedLoginCount >= MaxFailedAttempts` (mặc định 5 lần / 15 phút) | Chuyển `User.Status = LockedBruteForce`, đặt `LockoutEndUtc = Now + 15m` (lần 2 trong 24h -> 60m), gửi cảnh báo email cho User và SOC. |
| **AUTO-02** | **Refresh Token Reuse Kill-Switch** *(Realtime)* | `RefreshToken` đã `Revoked == true` bị gửi lại tới `/oauth/token` | Thu hồi toàn bộ token cùng `FamilyId`, đóng `UserSession`, đưa `jti` vào Redis blacklist, phát Back-Channel Logout và tạo cảnh báo `CRITICAL`. |
| **AUTO-03** | **Automated JWKS Key Rotation** *(Worker 1h/lần)* | Khóa `ActiveSigning` đạt tuổi `89 ngày` | Sinh khóa mới trạng thái `PendingPublish` (JWKS công bố song song 24h), đến ngày `90` tự chuyển sang `ActiveSigning` và khóa cũ sang `VerifyOnly` 24h trước khi `Retired`. |
| **AUTO-04** | **JIT Privilege Expiration Reaper** *(Worker 60s/lần)* | `UserRoleAssignment` có `GrantType == JIT_Temporary` và `ExpiresAtUtc <= UtcNow` | Chuyển assignment sang `Expired`, thu hồi quyền và bắn Back-Channel Logout ép app con cập nhật lại token mới. |
| **AUTO-05** | **License Expiry & Grace Escalator** *(Worker 1h/lần)* | `ExpiresAt` của License/Subscription chạm các mốc `T-30d`, `T-7d`, `T+0`, `T+GraceDays` | Gửi thông báo gia hạn kèm link thanh toán; vào `GracePeriod` 7 ngày khi quá hạn; quá 7 ngày tự chuyển `Suspended` và ngắt quyền đăng nhập Tenant. |
| **AUTO-06** | **Seat Quota Guard & Overage Meter** *(Event + Hàng ngày)* | Tạo user mới hoặc nhận `ReportedSeats` từ `/license/check` | Mức `85%` -> chuyển `QuotaWarning` & báo Billing; `100%` -> chặn tạo thêm user nếu Hard-Cap hoặc tính dòng Overage vào hóa đơn kỳ cuối tháng. |
| **AUTO-07** | **Dormant Account Sweeper** *(Worker 01:00 UTC)* | `User.Status == Active` và `LastLoginAt < Now - 90 ngày` | T+90 ngày gửi email nhắc nhở; T+97 ngày không đăng nhập -> tự chuyển `SuspendedDormant`, thu hồi phiên và giải phóng Seat bản quyền. |
| **AUTO-08** | **Back-Channel Webhook Retry Outbox** *(Worker 15s/lần)* | `WebhookDelivery` có `Status == Pending` và `NextRetryAt <= UtcNow` | Gửi HTTP POST ký HMAC-SHA256 kèm backoff `10s -> 30s -> 2m -> 10m -> 30m`; sau 5 lần thất bại đánh dấu `DeadLetter` và cảnh báo trên UI. |
| **AUTO-09** | **Fleet Health & Latency Poller** *(Worker 60s/lần)* | Đếm chu kỳ 60 giây trên `EcosystemApps` đang bật | Backend chủ động ping `/healthz` từng app trong fleet (timeout 8s), ghi nhận HTTP Status thật + Latency P95 vào Redis cho `/portal`. |
| **AUTO-10** | **PDPD DSAR Watchdog & Token Purger** *(Worker 15m + 02:00 UTC)* | Phiếu DSAR sắp quá `48h/72h` hoặc `AuthCode`/`RefreshToken` quá hạn lưu giữ | Cảnh báo DPO/Admin xử lý phiếu DSAR trước hạn 72h; dọn `AuthCodes` > 1h và `RefreshTokens` hết hạn > 30 ngày giữ nhẹ PostgreSQL Neon. |

---

### 5.3. Khung Tuân thủ Pháp luật Việt Nam 2026 & An ninh Hệ thống

1. **Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15 (hiệu lực 01/01/2026) & Nghị định 13/2023/NĐ-CP:**
   - **Consent Chi tiết & Minh bạch:** Màn hình React `/consent` bắt buộc hiển thị rõ mục đích thu thập từng dữ liệu (`Scope`) bằng tiếng Việt, lưu phiên bản đồng ý vào `UserConsents` (có ngày giờ, IP, App nhận dữ liệu).
   - **Quyền Rút lại & Xóa Dữ liệu (DSAR):** Người dùng tự rút lại quyền cấp cho từng Client App hoặc gửi phiếu yêu cầu xuất/xóa dữ liệu cá nhân ngay trên `/profile`. Hệ thống cam kết SLA xử lý `<= 72 giờ` và dùng **Cryptographic Anonymization** để vừa xóa sạch PII vừa bảo toàn sổ cái kiểm toán.
   - **Bảo vệ PII trong Xuất khẩu Dữ liệu:** Mặc định che `Email` (`ad***@minisso.dev`), `LicenseKey` (`FLET****2026`), tuyệt đối không xuất mật khẩu/secret/hash trong mọi file `.xlsx` và `.pdf` (`ExportServiceTests` kiểm định tự động).
2. **Luật An ninh mạng 2018 & Nghị định 53/2022/NĐ-CP:**
   - Lưu trữ nhật ký xác thực và nhật ký quản trị (`SecurityAuditLogs`) tối thiểu **24 tháng**, định dạng Append-Only nối chuỗi `PrevHash -> RowHash`.
   - Cấu hình chuẩn `ForwardedHeadersOptions` để ghi nhận chính xác địa chỉ IP thật của người dùng cuối đằng sau lớp Proxy/Load Balancer.
3. **Luật Giao dịch Điện tử 20/2023/QH15 & Thông tư 78/2021/TT-BTC / NĐ 70/2025/NĐ-CP:**
   - Phân tách mức độ tin cậy xác thực trong JWT (`acr = "loa1"` chỉ mật khẩu vs `acr = "loa2"` đã xác thực MFA/Passkey) giúp `MiniContract` áp dụng đúng điều kiện pháp lý khi ký hợp đồng từ xa.
   - Đẩy dữ liệu thanh toán gói bản quyền sang `QinvoiceLite` để phát hành Hóa đơn GTGT TT78 có ký số XAdES-BES và truyền nhận mã CQT hợp lệ.
4. **Chuẩn Bảo mật Hiện đại (OAuth 2.1 & OWASP ASVS):**
   - Áp dụng **Rate Limiting** (`System.Threading.RateLimiting`) theo IP + Email trên `/api/v1/auth/login`, `/oauth/token`, `/api/v1/auth/forgot-password` và `/api/v1/license/check`.
   - Thiết lập chính sách HTTP Security Headers: `Content-Security-Policy` (cấm inline script lạ), `X-Frame-Options: DENY` (chống Clickjacking màn Login/Consent), `Strict-Transport-Security`, Cookie `HttpOnly; Secure; SameSite=Lax`.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (SPECIFICATION CHO BUILDERS)

### 6.1. Thiết kế Bổ sung DB Schema (PostgreSQL Schema `minisso` & SQLite)

#### A. Bảng Lõi Hiện hữu Cần Mở rộng (`ALTER TABLE` / EF Core Migration)
- **`Users`:** Thêm `UserCode`, `Phone`, `TenantId` (`uuid? FK`), `Department`, `JobTitle`, `Status` (`varchar(30)`), `MfaEnabled`, `FailedLoginCount`, `LockoutEndUtc`, `MustChangePassword`, `PasswordUpdatedAt`, `LastLoginAt`, `LastLoginIp`, `AnonymizedAt`. (Tạo Index: `(TenantId, Status)`, `(Email)` unique).
- **`Clients`:** Thêm `OwnerTenantId` (`uuid? FK`), `AppCategory`, `ClientType`, `PostLogoutRedirectUris`, `BackChannelLogoutUri`, `RequireConsent`, `IsFirstParty`, `AccessTokenTtlSec`, `RefreshTokenTtlDays`, `PreviousClientSecretHash`, `PreviousSecretExpiresAt`, `Status`.
- **`RefreshTokens`:** Đổi `Token` -> `TokenHash` (`char(64)` unique), thêm `TokenPrefix`, `FamilyId` (`uuid` indexed), `SessionId` (`uuid FK`), `ReplacedByTokenHash`, `RevokedReason`, `RevokedAt`.
- **`AuthCodes`:** Đổi `Code` -> `CodeHash` (`char(64)` unique), thêm `Nonce`, `SessionId`, `AuthTime`, `Acr`.
- **`SigningKeys`:** Thêm `Algorithm`, `KeySize`, `PublicKeyPem`, `State`, `ActivatedAt`, `RotatedAt`, `ExpiresAt`.
- **`Licenses`:** Đổi `LicenseKey` -> `LicenseKeyHash` (`char(64)` unique), thêm `KeyPrefix`, `TenantId` (`uuid FK`), `PlanId` (`uuid FK`), `SubscriptionId` (`uuid FK`), `AllowedAppSlugs`, `MaxSeats`, `AllowedHosts`, `GraceDays`, `Status`, `RevokedReason`.
- **`LicenseCheckLogs`:** Thêm `LicenseId` (`uuid? FK`), `TenantId` (`uuid?`), `ReportedSeats`, `AlertFlag`, `LatencyMs`.

#### B. 17 Bảng Mới Bắt buộc
1. `Tenants` (`Id`, `TenantCode` unique, `Name`, `TaxCode`, `TenantType`, `VerifiedDomains`, `DnsVerifyToken`, `Status`, `CreatedAt`)
2. `Roles` (`Id`, `TenantId?`, `Code`, `Name`, `ScopeNamespace`, `RequireMfa`, `MaxSessionMinutes`, `IsSystem`, `IsActive`)
3. `Permissions` (`Id`, `Code` unique, `Name`, `ModuleGroup`, `Description`)
4. `RolePermissions` (`RoleId` FK, `PermissionId` FK — Composite PK)
5. `UserRoleAssignments` (`Id`, `UserId` FK, `RoleId` FK, `ClientId?` FK, `GrantType`, `StartsAtUtc`, `ExpiresAtUtc?`, `ApprovedByUserId?`, `TicketRef`, `Status`)
6. `OAuthScopes` (`Id`, `ScopeName` unique, `DisplayNameVi`, `DescriptionVi`, `MappedClaimsJson`, `SensitivityLevel`, `IsDefault`, `RequireConsent`, `IsActive`)
7. `UserConsents` (`Id`, `UserId` FK, `ClientId` FK, `ScopesGranted`, `ConsentVersion`, `GrantedAt`, `IpAddress`, `RevokedAt?`)
8. `UserSessions` (`Id`, `UserId` FK, `TenantId?` FK, `DeviceFingerprint`, `DeviceOsBrowser`, `IpAddress`, `GeoLocation`, `MfaMethodUsed`, `AcrLevel`, `ClientIdsJoinedJson`, `CreatedAt`, `LastActivityAt`, `ExpiresAt`, `Status`)
9. `UserMfaMethods` (`Id`, `UserId` FK, `MethodType` (`TOTP`/`WebAuthn`/`BackupCode`), `CredentialId`, `SecretProtected` (DataProtection encrypted), `FriendlyName`, `IsVerified`, `LastUsedAt`, `CreatedAt`)
10. `UserPasswordHistories` (`Id`, `UserId` FK, `PasswordHash`, `CreatedAt`)
11. `LicensePlans` (`Id`, `PlanCode` unique, `PlanName`, `BillingCycle`, `BasePriceVnd`, `IncludedSeats`, `OveragePricePerSeatVnd`, `MaxClients`, `IncludedAppSlugs`, `SlaPercent`, `GraceDays`, `IsActive`)
12. `Subscriptions` (`Id`, `ContractNo` unique, `TenantId` FK, `PlanId` FK, `AmountVnd`, `BillingStatus`, `MiniContractRef`, `QInvoiceCqtCode`, `StartsAt`, `ExpiresAt`, `AutoRenew`, `Status`)
13. `ConditionalAccessPolicies` (`Id`, `TenantId?` FK, `Priority`, `PolicyName`, `TargetRolesCsv`, `TargetClientsCsv`, `RequireMfaMode`, `AllowedIpCidrs`, `BlockedCountries`, `MinPasswordLength`, `PasswordExpiryDays`, `MaxFailedAttempts`, `LockoutMinutes`, `MaxConcurrentSessions`, `IsDryRun`, `IsActive`)
14. `EcosystemApps` (`Id`, `AppSlug` unique, `ClientId?` FK, `Name`, `Category`, `PublicUrl`, `HealthPath`, `PortalScope`, `RequireLicenseCheck`, `LastHealthStatus`, `LastLatencyMs`, `LastCheckedAt`, `SortOrder`, `IsActive`)
15. `GovernanceRequests` (`Id`, `RequestCode` unique, `RequestType`, `RequesterUserId` FK, `TenantId?` FK, `TargetEntityType`, `TargetEntityId`, `PayloadJson`, `Justification`, `TicketRef`, `RequestedDurationMin`, `SlaDeadlineAt`, `ApproverUserId?` FK, `DecisionNote`, `DecidedAt?`, `Status`, `CreatedAt`)
16. `SecurityAuditLogs` (`Id` bigint identity, `CorrelationId`, `TenantId?`, `ActorUserId?`, `ActorEmail`, `Action`, `TargetType`, `TargetId`, `IpAddress`, `UserAgent`, `Severity`, `PayloadJson`, `PrevHash`, `RowHash`, `CreatedAtUtc`)
17. `DirectoryWebhooks` & `WebhookDeliveries` (`Id`, `TenantId?`, `ClientId?`, `EventType`, `TargetUrl`, `SigningSecretProtected`, `PayloadJson`, `AttemptCount`, `HttpStatusCode?`, `NextRetryAt?`, `Status`, `CreatedAt`)

---

### 6.2. Danh sách API Endpoints Bắt buộc

- **Cụm Xác thực & Giao thức OIDC (Public có Rate Limit):**
  - `POST /api/v1/auth/login` (trả về `{ status: "ok" | "mfa_required" | "password_change_required", challengeToken }`)
  - `POST /api/v1/auth/mfa/verify` (xác minh TOTP / WebAuthn assertion / Backup code)
  - `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` & `POST /api/v1/auth/activate-invite`
  - `GET /api/v1/auth/consent-context?tx=...` & `POST /api/v1/auth/consent` (trả `redirectUrl` kèm `code` & `state`)
  - `POST /oauth/par` (Pushed Authorization Request RFC 9126)
  - `POST /oauth/revoke` (RFC 7009), `POST /oauth/introspect` (RFC 7662), `GET|POST /oauth/logout` (RP-Initiated SLO)
- **Cụm Self-Service (`/api/v1/me/*` — `[Authorize]`):**
  - `GET /api/v1/me`, `PUT /api/v1/me/password`, `GET|POST|DELETE /api/v1/me/mfa/*`, `GET|DELETE /api/v1/me/sessions/{id}`, `POST /api/v1/me/dsar/export`, `POST /api/v1/me/dsar/erasure`
- **Cụm Master Data CRUD (`[Authorize]` + Permission Check + Phân trang `?page=1&pageSize=25&q=&tenantId=&status=`):**
  - `/api/v1/tenants` (+ `/{id}/verify-dns`, `/{id}/status`)
  - `/api/v1/users` (+ `/{id}` PUT/DELETE, `/invite`, `/bulk-import`, `/{id}/reset-password`, `/{id}/unlock`, `/{id}/kill-sessions`)
  - `/api/v1/roles`, `/api/v1/permissions`, `/api/v1/assignments` (+ `/{id}/revoke`)
  - `/api/v1/clients` (+ `/{id}` PUT/DELETE, `/{id}/rotate-secret`)
  - `/api/v1/scopes`, `/api/v1/plans`, `/api/v1/subscriptions` (+ `/{id}/issue-invoice`, `/{id}/issue-contract`)
  - `/api/v1/licenses` (+ `/{id}/renew`, `/{id}/revoke-reissue`), `POST /api/v1/license/check`, `GET /api/v1/license/logs`
  - `/api/v1/policies`, `/api/v1/signing-keys` (+ `/prepare`, `/{id}/promote`, `/{id}/revoke`)
  - `/api/v1/sessions` (+ `/{id}/revoke`, `/revoke-all`)
  - `/api/v1/ecosystem-apps` (+ `/health-snapshot`)
  - `/api/v1/requests` (+ `/{id}/approve`, `/{id}/reject`)
- **Cụm Báo cáo BI & Export (`[Authorize]`):**
  - `GET /api/v1/reports/{auth-traffic | revenue-mrr | license-compliance | security-anomalies | privilege-matrix | pdpd | ecosystem-health | audit-logs}`
  - `GET /api/v1/export/{reportType}.xlsx` & `.pdf` (hỗ trợ `?tenantId=&from=&to=`)

---

### 6.3. Kiến trúc 100% Pure React SPA (`clientapp/src/`)

1. **Dọn sạch Razor UI & Legacy Code:**
   - Xóa toàn bộ thư mục `Views/` (`Account/Login.cshtml`, `OAuth/Consent.cshtml`, `Home/Index.cshtml`, `User/Index.cshtml`, `Client/Index.cshtml`, `Shared/_Layout.cshtml`).
   - Xóa `LegacyController`, `UserController`, `ClientController` trong `Controllers/AdminControllers.cs` & `AuthControllers.cs`.
   - Gỡ bỏ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniSSO.csproj`, đổi `AddControllersWithViews()` thành `AddControllers()`.
   - Cập nhật `OAuthController.Authorize` trả về redirect sang React SPA routes `/login` hoặc `/consent` với transaction token ngắn hạn thay vì `View("Consent")`.
2. **Tổ chức Module Frontend (`clientapp/src/`):**
   - `components/AppShell.jsx`: Sidebar trái 5 nhóm + ô lọc nhanh menu + Topbar cố định nút **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**, bộ chọn nhanh `Tenant` và menu Hồ sơ cá nhân (`/profile`).
   - `components/DataTable.jsx`: Bảng chuẩn doanh nghiệp tái sử dụng (Search + Multi-Filter + Sort + Phân trang `15 / 25 / 50` dòng/trang + Toolbar Export Excel/PDF), tối ưu không tràn ngang ở `1440×900`.
   - `pages/auth/`: `LoginPage.jsx` (hỗ trợ Home Realm Discovery theo domain email, không lộ mật khẩu mẫu), `MfaChallengePage.jsx`, `ConsentPage.jsx`, `ForgotPasswordPage.jsx`, `ActivateInvitePage.jsx`.
   - `pages/masters/`: 14 màn hình Master Data tương ứng `MST-01` đến `MST-14`.
   - `pages/reports/`: `DashboardControlTower.jsx` + 8 trang Báo cáo BI (`RPT-01` đến `RPT-08`) có biểu đồ SVG/Chart nhẹ, drill-down và Export.
   - `pages/PortalPage.jsx` & `pages/CustomerPortalPage.jsx`: Nối DB `EcosystemApps` thật, bỏ `localStorage` & `no-cors` fetch giả, bỏ hoàn toàn ghi chú tài khoản/mật khẩu demo.

---

### 6.4. Lộ trình Thực thi 3 Làn sóng (Wave 1 / Wave 2 / Wave 3)

| Wave | Thời gian | Đầu việc Kỹ thuật Cụ thể | Tiêu chuẩn Hoàn thành (Verification Gate) |
|---|---|---|---|
| **Wave 1: Vá Khẩn Bảo mật, 100% React SPA & Core Multi-Tenant** | Tuần 1–2 | 1. Gắn `[Authorize]` + Role Policy lên toàn bộ `ApiV1Controller` & `ExportController`.<br>2. Xây React `LoginPage` & `ConsentPage`; xóa 100% file `.cshtml` và xóa mật khẩu mẫu khỏi giao diện.<br>3. Vá `AuthService`: check `IsActive` khi `RefreshGrant`/`AuthCodeGrant`, băm SHA-256 `RefreshToken`/`AuthCode`, check allowlist `AllowedScopes`, ép PKCE `S256`.<br>4. Tạo bảng `Tenants` + nâng cấp `Users`, `Clients`, `Licenses`, `LicenseCheckLogs` đầy đủ cột, CRUD, Search, Filter, Phân trang `15/25/50`.<br>5. Đổi `QuestPDF` sang `PdfSharpCore` + cập nhật `Dockerfile` GC ceiling (`0x10000000`). | - `0` file `.cshtml`, `0` iframe, `0` thông tin đăng nhập mẫu.<br>- Chưa login gọi `/api/v1/users` hoặc `/api/v1/export/*` trả `401 Unauthorized`.<br>- Khóa user là `refresh_token` lập tức trả `invalid_grant`.<br>- `dotnet test` (bổ sung unit/integration test cho `AuthService` & `ApiV1Controller`) pass 100%; Live Chrome `1440×900` sạch lỗi. |
| **Wave 2: MFA, Session Governance, Thương mại Bản quyền & Workers** | Tuần 3–4 | 1. Triển khai `UserMfaMethods` (TOTP QR, Passkey WebAuthn, 10 Backup Codes) + Lockout + Rate Limiting.<br>2. Triển khai `UserSessions`, `RefreshToken.FamilyId` (Reuse Attack Detection), `/oauth/revoke`, `/oauth/introspect`, `/oauth/logout` + **Back-Channel Logout Outbox**.<br>3. Xây dựng `LicensePlans`, `Subscriptions`, Seat Quota, Grace 7 ngày, HMAC `/license/check` + liên kết API `MiniContract` & `QinvoiceLite` (TT78).<br>4. Thay `PortalPage` bằng DB `EcosystemApps` + Backend Health Poller 60s.<br>5. Chạy nền các Background Worker xoay khóa JWKS, thu hồi hết hạn License, dọn token. | - Test tự động Reuse Token: hủy trọn chuỗi Family & đóng Session.<br>- Đăng xuất ở MiniSSO đẩy Back-Channel Logout thành công tới app con.<br>- Xuất hóa đơn gói bản quyền sang `QinvoiceLite` ra XML TT78 hợp lệ.<br>- Toàn bộ 14/14 Master Data hoạt động CRUD thật xuống PostgreSQL Neon. |
| **Wave 3: Zero-Trust Conditional Access, JIT Maker-Checker, BI & PDPD 2026** | Tuần 5–6 | 1. Triển khai `ConditionalAccessPolicies` (IP CIDR, Role MFA, Max Sessions, Dry-run mode).<br>2. Triển khai `GovernanceRequests` với phê duyệt 2 lớp Maker-Checker cho **JIT Break-Glass Role** & **DSAR (Export/Anonymize <= 72h)**.<br>3. Hoàn thiện đủ 8 trang Báo cáo BI (`RPT-01..08`) + Export Excel/PDF động có tham số lọc.<br>4. Hoàn thiện `SecurityAuditLogs` nối chuỗi `PrevHash -> RowHash` + công cụ kiểm tra toàn vẹn sổ cái.<br>5. Tối ưu hiệu năng Cold-start Render Free & chạy quét kiểm định toàn diện 8 tiêu chí Live Chrome `1440×900`. | - Maker-Checker chặn cứng hành vi tự duyệt.<br>- Anonymize user xóa sạch PII nhưng toàn vẹn chuỗi băm Audit Log 100%.<br>- In PDF liên tiếp 10 lần trên Render Free 512MB RAM ổn định không OOM (`502/503`), `0 console error`, `0 HTTP >= 400`, `0` từ khóa thương hiệu cũ. |

---

### 6.5. Hợp đồng Payload Chuẩn cho Builder Thực thi Ngay

#### A. Hợp đồng Kiểm thực Bản quyền Nâng cấp (`POST /api/v1/license/check`)
- **Request:**
```json
{
  "licenseKey": "VNC-ENT-2026-XXXX",
  "appSlug": "minidms",
  "instanceHost": "minidms.company.vn",
  "activeUserCount": 38,
  "timestampUtc": "2026-12-08T05:15:00Z",
  "signature": "hmac_sha256_hex"
}
```
- **Response (`200 OK`):**
```json
{
  "valid": true,
  "status": "grace",
  "daysRemaining": 4,
  "tenantCode": "DONGDO",
  "planCode": "PRO-FLEET",
  "maxSeats": 50,
  "activeSeats": 38,
  "allowedApps": ["minidms", "miniservice", "miniwms", "qinvoicelite"],
  "alertFlag": "Normal",
  "warningBanner": "Bản quyền hết hạn sau 4 ngày ân hạn. Vui lòng gia hạn để tránh gián đoạn.",
  "checkedAtUtc": "2026-12-08T05:15:00Z"
}
```

#### B. Hợp đồng Khung PostgreSQL DDL Mẫu cho Bảng Trọng yếu (`schema minisso`)
```sql
CREATE TABLE IF NOT EXISTS minisso."Tenants" (
    "Id" uuid PRIMARY KEY,
    "TenantCode" varchar(40) NOT NULL UNIQUE,
    "Name" varchar(200) NOT NULL,
    "TaxCode" varchar(20) NULL,
    "TenantType" varchar(30) NOT NULL DEFAULT 'Enterprise',
    "VerifiedDomains" text NOT NULL DEFAULT '[]',
    "DnsVerifyToken" varchar(80) NOT NULL DEFAULT '',
    "Status" varchar(30) NOT NULL DEFAULT 'PendingVerification',
    "CreatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS minisso."UserSessions" (
    "Id" uuid PRIMARY KEY,
    "UserId" uuid NOT NULL REFERENCES minisso."Users"("Id"),
    "TenantId" uuid NULL REFERENCES minisso."Tenants"("Id"),
    "DeviceFingerprint" varchar(128) NOT NULL DEFAULT '',
    "DeviceOsBrowser" varchar(200) NOT NULL DEFAULT '',
    "IpAddress" varchar(64) NOT NULL DEFAULT '',
    "GeoLocation" varchar(100) NULL,
    "MfaMethodUsed" varchar(30) NOT NULL DEFAULT 'None',
    "AcrLevel" varchar(20) NOT NULL DEFAULT 'loa1',
    "ClientIdsJoinedJson" text NOT NULL DEFAULT '[]',
    "CreatedAt" timestamptz NOT NULL DEFAULT now(),
    "LastActivityAt" timestamptz NOT NULL DEFAULT now(),
    "ExpiresAt" timestamptz NOT NULL,
    "Status" varchar(30) NOT NULL DEFAULT 'Active'
);

CREATE TABLE IF NOT EXISTS minisso."SecurityAuditLogs" (
    "Id" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    "CorrelationId" varchar(64) NOT NULL,
    "TenantId" uuid NULL,
    "ActorUserId" uuid NULL,
    "ActorEmail" varchar(200) NOT NULL DEFAULT '',
    "Action" varchar(80) NOT NULL,
    "TargetType" varchar(80) NOT NULL,
    "TargetId" varchar(100) NOT NULL DEFAULT '',
    "IpAddress" varchar(64) NOT NULL DEFAULT '',
    "UserAgent" varchar(300) NOT NULL DEFAULT '',
    "Severity" varchar(20) NOT NULL DEFAULT 'INFO',
    "PayloadJson" text NOT NULL DEFAULT '{}',
    "PrevHash" char(64) NOT NULL,
    "RowHash" char(64) NOT NULL,
    "CreatedAtUtc" timestamptz NOT NULL DEFAULT now()
);
```

#### C. Cổng Kiểm định Bắt buộc Trước khi Báo "Done" (Release Gate)
1. **React SPA Build Sạch:** Xóa sạch `wwwroot/assets/index-*` cũ, chạy `npm run build` trong `clientapp/` -> `0` lỗi, `0` file `.cshtml` UI, `0` iframe HTML.
2. **Backend Build & Test:** `dotnet build -c Release -p:LangVersion=12.0` (`0` warning/error) & `dotnet test` (`100% PASS` gồm Security/OIDC/Export tests).
3. **Git & Bí mật:** `git status` sạch file tạm (`*.db`, log), `0` chuỗi thương hiệu cũ, `0` secret trong git hoặc phản hồi.
4. **Live Render Verification:** Xác nhận `/healthz` = `200 OK` tức thì, `GET /api/v1/export/*.xlsx` trả `PK`, `GET /api/v1/export/*.pdf` trả `%PDF-` tiếng Việt chuẩn font `DejaVu Sans`, không OOM 512MB khi in liên tiếp.
5. **Live Headless Chrome `1440×900`:** Không tràn ngang (`scrollWidth <= clientWidth`), nút `Xuất Excel (.xlsx)` & `In / Tải PDF` hiển thị ngay trên Header, đầy đủ 14/14 Master trên Sidebar, `0 console error`, `0 pageerror`, `0 HTTP >= 400`.

