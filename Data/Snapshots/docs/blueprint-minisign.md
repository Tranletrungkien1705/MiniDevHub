# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN — MiniSign (VinaSign Enterprise PKI & Trust Hub)

> **Phạm vi kiểm toán:** Đọc và phân tích toàn bộ mã nguồn thực tế tại `MiniSign` (`MiniSign.csproj`, `Dockerfile`, `Program.cs`, `Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/TenantContext.cs`, `Data/DbUtil.cs`, `Data/Seeder.cs`, `Controllers/ApiV1Controller.cs`, `Controllers/Controllers.cs`, `Controllers/ExportController.cs`, `Services/SignService.cs`, `Services/SignExportService.cs`, `Services/FleetObs.cs`, `Services/Ui.cs`, `Views/**/*.cshtml`, `clientapp/src/*`, `MiniSign.Tests/*`).  
> **Chuẩn đối chiếu 2026:** **Luật Giao dịch điện tử 20/2023/QH15** (hiệu lực 01/07/2024), **Nghị định 23/2025/NĐ-CP** (Chữ ký điện tử & Dịch vụ tin cậy), **Nghị định 70/2025/NĐ-CP & Thông tư 32/2025/TT-BTC** (XAdES-BES 2.1.0 trên Hóa đơn điện tử), **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân 2025**, đối sánh thực tế với **MISA AMIS WeSign**, **VNPT eContract / SmartCA**, **Viettel vContract / MySign**, **FPT.eContract**, **DocuSign IAM**.  
> **Thương hiệu mục tiêu:** **VinaSign** (`VinaSign Enterprise PKI & Trust Gateway`).  
> **Kiến trúc mục tiêu:** **100% Pure React SPA (`clientapp/` — Vite + React) + .NET 8 Web API**, vận hành trên **PostgreSQL Neon / SQLite**, tối ưu bộ nhớ cho **Render Free 512MB RAM** (thuần managed **`PdfSharpCore`**, xóa bỏ native `QuestPDF`/SkiaSharp và toàn bộ Razor `.cshtml`).

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ SÂU NGHIỆP VỤ

### 1.1 Kiểm kê chính xác tài sản mã nguồn hiện tại (`MiniSign`)

Qua đọc và kiểm đếm trực tiếp từng dòng code trên toàn bộ codebase `MiniSign`:

| Thành phần kiến trúc | Số lượng thực tế | Chi tiết kiểm kê xác thực từ mã nguồn |
|---|---:|---|
| **EF Core Entities (`DbSet<T>`)** | **5** | Khai báo tại `Data/AppDbContext.cs:11-15` và `Models/Entities.cs:9-82`: `Org`, `Certificate`, `SignLog`, `SignEnvelope`, `EnvelopeSigner` (kèm 3 enum `CertStatus`, `EnvelopeStatus`, `SignerStatus`). Cả 5 bảng được seed trong `Data/Seeder.cs` (1 Org mặc định `Demo Ký số`, 9 CTS RSA-2048, 13 hồ sơ trình ký `HS-2026-001` và `HS-2026-DS01..12`, ≥ 18 bản ghi `SignLogs`). |
| **REST / JSON API Endpoints** | **22** | • **`ApiV1Controller.cs` (13 endpoints):** `GET dashboard`, `GET certs`, `POST certs`, `POST certs/{id}/revoke`, `POST sign`, `POST verify`, `GET signlogs`, `GET envelopes`, `GET envelopes/{id}`, `POST envelopes`, `POST envelopes/{id}/signers/{signerId}/send-otp`, `POST envelopes/{id}/signers/{signerId}/sign`, `POST envelopes/{id}/signers/{signerId}/reject`.<br>• **`ExportController.cs` (3 endpoints):** `GET /api/v1/export/sign.xlsx`, `GET /api/v1/export/sign.pdf`, `GET /api/v1/export/envelopes/{id}/certificate.pdf`.<br>• **`Program.cs` Minimal APIs (6 endpoints):** `GET /healthz`, `GET /api/summary`, `POST /api/sign`, `POST /api/verify`, `POST /api/orgs/register`, `POST /api/import/certs`. |
| **Legacy MVC Controllers & Actions** | **6 / 13** | Tồn tại song song trong `Controllers/Controllers.cs:9-112` qua `app.MapControllerRoute` (`Program.cs:98`): `HomeController` (`Index`), `LegacyController` (`Index`), `CertController` (`Index`, `Create`, `Revoke`, `Detail`), `SignController` (`Index`, `Do`), `VerifyController` (`Index`, `Do`), `OrgController` (`Index`, `Create`, `Switch`). |
| **React SPA Pages (`clientapp/src/App.jsx`)** | **6** | Toàn bộ giao diện React 18 dồn vào **1 file đơn lẻ 864 dòng** (`App.jsx`) gồm **6 routes**: `/` (`Dashboard`), `/envelopes` (`Envelopes`), `/certs` (`Certs`), `/sign` (`Sign`), `/verify` (`Verify`), `/logs` (`Logs`), kèm 2 Drawer (`EnvelopeDetailDrawer`, `SignLogDrawer`) và 1 Modal (`EnvelopeModal`). **Hoàn toàn thiếu màn hình `Orgs` trong React và thiếu toàn bộ Master Data.** |
| **Tồn đọng Razor Views (`.cshtml`)** | **9** | Nằm nguyên vẹn trong `Views/`: `_ViewImports.cshtml`, `_ViewStart.cshtml`, `Shared/_Layout.cshtml`, `Home/Index.cshtml`, `Cert/Index.cshtml`, `Cert/Detail.cshtml`, `Sign/Index.cshtml`, `Verify/Index.cshtml`, `Org/Index.cshtml`. Nghiệp vụ Multi-tenant (`Org`) hiện **chỉ có giao diện ở Razor `/Org`**! |
| **Export Engine & Hạ tầng RAM** | **2 thư viện** | `Services/SignExportService.cs` dùng `ClosedXML 0.104.2` (3 sheets Excel) và **`QuestPDF 2024.12.3`** (dựa trên native SkiaSharp). `Dockerfile` mới có `libfontconfig1 fonts-dejavu-core` nhưng **chưa cấu hình** `DOTNET_GCHeapHardLimit`, `DOTNET_GCServer=0`, `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`. |
| **Kiểm thử tự động (`MiniSign.Tests/`)** | **11** | `SignServiceTests.cs` (**7** unit tests) + `SignExportTests.cs` (**4** unit tests). |

### 1.2 Phân nhóm 5 thực thể hiện có & Luồng dữ liệu thực tế

1. **Tenant (`1`):** `Org` (`Id`, `Name`, `ApiKey`, `CreatedAt`) — Middleware tại `Program.cs:34-46` đọc header `X-Api-Key` hoặc cookie `org_key`, gán `ITenantContext.OrgId` (nếu thiếu fallback về `TenantContext.DefaultOrgId = dddddddd-...0001`, API key mặc định `"demo-sign"`). EF Core tự áp dụng `HasQueryFilter(x => x.OrgId == _orgId)` trên 4 bảng còn lại (`AppDbContext.cs:25,31,36,43`).
2. **Chứng thư số (`1`):** `Certificate` — tự sinh cặp khóa RSA 2048 (`RSA.Create(2048)`), lưu cả `PublicKeyPem` lẫn **`PrivateKeyPem` dạng plaintext**, chỉ có `Subject`, `Serial` (20 hex random), `Algorithm = "SHA256withRSA"`, `NotBefore`, `NotAfter`, `Status` (`Active/Revoked/Expired`).
3. **Nhật ký ký số (`1`):** `SignLog` — lưu `CertificateId`, `DocName`, `Hash` (SHA-256 hex), `Signature` (Base64 PKCS#1 v1.5), `ContentLength`, `CreatedAt`.
4. **Hồ sơ trình ký đa bước (`2`):** `SignEnvelope` + `EnvelopeSigner` — lưu nội dung tài liệu trực tiếp vào cột chuỗi `Content`, tạo danh sách người ký tuần tự `StepOrder = 1..N`, phát hành OTP 6 số (hạn 15 phút), ký từng bước gọi lại `SignAsync` và kết thúc ở `Completed` hoặc `Rejected`.

### 1.3 Điểm Trưởng thành Nghiệp vụ (**Business Maturity Score: `2.6 / 10`**)

| Trục đánh giá | Trọng số | Điểm | Đánh giá thực chất từ mã nguồn |
|---|---:|---:|---|
| 1. Chuẩn Mật mã PKI (XAdES-BES, PAdES-LTV, CAdES, TSA, OCSP) | 20% | **2.0 / 10** | Chỉ ký `RSA.SignData(..., Pkcs1)` trên chuỗi UTF-8 (`SignService.cs:78`). Hoàn toàn **không có XAdES-BES XMLDSig**, **không có PAdES nhúng PDF**, **không có X.509 ASN.1 certificate**, **không có RFC 3161 TSA**, và `VerifyAsync` bỏ qua trạng thái `Revoked`/`Expired`! |
| 2. Độ sâu Quy trình Trình ký & Xử lý Ngoại lệ | 15% | **2.5 / 10** | `EnvelopeStatus.Draft` bỏ không (`Entities.cs:6`). Modal UI khóa cứng tối đa 2 người ký tuần tự (`App.jsx:566-599`). Thiếu ký song song, hybrid, nhóm ký, ủy quyền, thu hồi hồ sơ, trả lại chỉnh sửa, gia hạn/hết hạn SLA, nhắc ký. |
| 3. Bảo mật Khóa riêng, OTP & Phân quyền RBAC | 20% | **1.0 / 10** | **Nghiêm trọng:** `PrivateKeyPem` lưu văn bản thuần trong DB (`Entities.cs:25`); `POST send-otp` trả thẳng `otp` về JSON response và hiển thị lên giao diện (`ApiV1Controller.cs:98`, `App.jsx:462`); **0/22 endpoint** có `[Authorize]` hay kiểm tra RBAC; không giới hạn thử sai OTP. |
| 4. Tuân thủ Pháp luật VN 2026 (Luật GDĐT 2023, NĐ 23/2025, NĐ 70/2025) | 15% | **1.5 / 10** | Thiếu phân cấp chữ ký pháp lý, thiếu eKYC/VNeID, thiếu Remote Signing CSC v2 (SmartCA/MySign/FPT-CA) & USB Token, thiếu XAdES-BES `PBan 2.1.0` cho hóa đơn điện tử, xác thực không kiểm tra thu hồi trước/sau thời điểm ký. |
| 5. Kiến trúc Thuần React SPA (Không Razor/HTML) & UX | 10% | **5.0 / 10** | 6 màn hình chính đã chạy React SPA (`App.jsx`), nhưng còn sót **9 file `.cshtml`** + **6 MVC controllers** (`Controllers.cs`) chưa gỡ bỏ (`Org` vẫn phụ thuộc Razor `/Org`). Giao diện thiếu tìm kiếm, lọc và phân trang `15/25/50`. |
| 6. Đầy đủ Master Data 1:1 | 10% | **2.0 / 10** | Thiếu hoàn toàn **12 bảng Master Data thiết yếu** (Danh bạ người ký, Nhà cung cấp CA, Mẫu tài liệu, Mẫu quy trình, Con dấu/Chữ ký ảnh, TSA Servers, Lý do từ chối/thu hồi, Mẫu thông báo, API Clients/Webhook, Gói cước/Quota...). |
| 7. Báo cáo Quản trị, Doanh thu, SLA & Tích hợp Hệ sinh thái | 10% | **2.5 / 10** | Dashboard chỉ có 4 KPI đếm số và 2 thanh SVG ngang. Thiếu báo cáo SLA/TAT, dự báo hết hạn CA, doanh thu/quota/OTP, Pareto từ chối, Webhook Outbox + HMAC + Idempotency cho `QinvoiceLite`/`MiniTVAN`/`MiniShowroom`/`MiniDMS`. |
| **Tổng điểm Trưởng thành (Weighted Average)** | **100%** | **2.6 / 10** | **Mức Lab / Proof-of-Concept PKI sơ khai — chưa thể vận hành Production hay thương mại hóa SaaS.** |

---

### 1.4 Chẩn đoán thẳng thắn 8 lỗ hổng chí mạng khiến nghiệp vụ hiện tại quá nông

1. **Lỗ hổng Bảo mật Chí mạng trên OTP & Lưu trữ Khóa riêng (`ApiV1Controller.cs:94-99`, `Entities.cs:25`, `App.jsx:462`):**
   - `Certificate.PrivateKeyPem` lưu khóa bí mật RSA-2048 dạng **plaintext PEM** ngay trong bảng `Certificates`. Trong môi trường multi-tenant dùng chung DB PostgreSQL schema `minisign`, một sự cố lộ backup hoặc quyền DB sẽ làm sụp đổ toàn bộ uy tín ký số của mọi doanh nghiệp thuê dịch vụ.
   - `ApiV1Controller.SendEnvelopeOtp` (`ApiV1Controller.cs:98`) trả trực tiếp trường `otp` trong JSON response (`return ok ? Ok(new { ok, msg, otp, otpExpiresAt = expiresAt, maskedEmail })`) và `App.jsx:462` in thẳng `"Mã OTP: ..."` lên Flash banner! Mặc dù `SignServiceTests.cs:147` có test kiểm tra `GET /envelopes` không lộ `otpCode`, nhưng bất kỳ người dùng ẩn danh nào chỉ cần gọi `POST .../send-otp` là lấy ngay được mã OTP của Giám đốc hoặc Đối tác để bấm ký thay!
   - Thêm 2 lỗi thiết kế nghiêm trọng trong `SignService.cs`: (a) `SignEnvelopeStepAsync` (`SignService.cs:207-212`) khi chuyển lượt sang bước kế tiếp chỉ gia hạn `next.OtpExpiresAt = DateTime.UtcNow.AddMinutes(15)` **mà không xoay vòng `next.OtpCode`** (làm mã OTP cũ từ nhiều ngày trước bất ngờ hợp lệ trở lại); (b) Không có bộ đếm `FailedOtpAttempts` / khóa brute-force, cho phép thử liên tiếp mã OTP 6 chữ số không giới hạn.

2. **Không có XAdES-BES, không có PAdES-LTV, không có X.509 ASN.1, không có TSA (`SignService.cs:42-102`):**
   - Tên miền ghi chuẩn `RSA/XAdES-BES/OTP`, nhưng toàn bộ codebase **không có bất kỳ dòng code nào xử lý XMLDSig/XAdES-BES** (`SignedXml`, `<Signature>`, `<xades:QualifyingProperties>`, `<xades:SigningCertificateV2>`, `Canonicalization`) hay ký file PDF (`PAdES` `/ByteRange`, AcroForm `/Sig`).
   - `CreateCertAsync` (`SignService.cs:45-56`) chỉ gọi `RSA.Create(2048)` thuần túy — **không tạo chứng thư X.509 thật** (`CertificateRequest`, `SubjectDN`, `IssuerDN`, `KeyUsage`, `ExtendedKeyUsage`, `CRL/OCSP AIA`), dẫn đến không thể dùng chứng thư của `MiniSign` để nhúng vào hóa đơn XML chuẩn Thông tư 32/2025/TT-BTC (`PBan 2.1.0`) hay mở xác minh trên Adobe Acrobat/eTax.

3. **Xác thực chữ ký (`VerifyAsync`) bỏ qua Thu hồi & Hết hạn — Nguy cơ Hợp pháp hóa Chữ ký Gian lận (`SignService.cs:87-102`):**
   - Hàm `VerifyAsync` gọi `rsa.VerifyData(...)` bằng `PublicKeyPem` và trả ngay `valid = ok`, **bất kể `Certificate.Status == CertStatus.Revoked` hay `DateTime.Today > Certificate.NotAfter`!**
   - Hệ quả thực tế: Nếu kẻ gian đánh cắp khóa và doanh nghiệp đã bấm **Thu hồi chứng thư** ngay sau đó, kẻ gian vẫn ký được tài liệu ngoại tuyến (hoặc dùng API trước đó) và cổng `/verify` vẫn báo màu xanh **"Chữ ký HỢP LỆ — toàn vẹn dữ liệu"**! Không có mốc thời gian TSA tin cậy (`TsaSignedAt`) và không có dấu mốc `RevokedAt` để đối chiếu thứ tự thời gian (`SignedAt < RevokedAt`).

4. **Mô hình Người ký bắt buộc dùng CTS nội bộ của Người gửi — Chết yểu ở kịch bản Ký Hợp đồng B2B/B2C (`SignService.cs:118-123`):**
   - `CreateEnvelopeAsync` kiểm tra từng `EnvelopeSigner` thông qua `db.Certificates.FirstOrDefaultAsync(c => c.Id == s.CertificateId)` — vốn bị `HasQueryFilter(x => x.OrgId == _orgId)` khóa chặt trong `Org` của người tạo!
   - Trong thực tế Việt Nam (hợp đồng mua bán xe `MiniShowroom`, hợp đồng đại lý `MiniDMS`, hợp đồng dịch vụ B2B), Bên A **không bao giờ nắm giữ khóa riêng hay chứng thư của Bên B**. Bên B phải được ký qua link bảo mật riêng (`/sign-portal/{token}`) bằng **Remote Signing (VNPT SmartCA / Viettel MySign / FPT.CA / MISA eSign)**, **USB Token qua Browser Signer Agent**, hoặc **eKYC CCCD gắn chip + SMS/ZNS OTP** (cấp One-time Cert).

5. **Quy trình Hồ sơ Trình ký quá nông — Thiếu Toàn bộ Vòng đời Vận hành (`Models/Entities.cs`, `App.jsx:446-602`):**
   - `EnvelopeStatus.Draft` nằm chết trong enum (`Entities.cs:6`), không có màn hình soạn thảo/lưu nháp/xem trước.
   - `EnvelopeModal` (`App.jsx:566-599`) gắn cứng 2 state `s1`, `s2` tuần tự — không hỗ trợ 3..N bước, không hỗ trợ **Ký song song (Parallel)**, **Ký hỗn hợp (Hybrid)**, **Nhóm ký thay thế (`AnyOneOfGroup`)**, **Phê duyệt không cần chữ ký số (`Approver`)**, hay **Đóng dấu pháp nhân (`Seal`)** và **Nhận bản sao (`CC`)**.
   - Thiếu hoàn toàn các hành động xử lý ngoại lệ bắt buộc: **Thu hồi hồ sơ (`Void/Recall`)**, **Ủy quyền ký (`Delegate`)**, **Trả lại chỉnh sửa (`Return for Correction`)**, **Gia hạn/Hết hạn tự động (`Expired`)**, và **Nhập lý do từ chối thực tế** (nút Từ chối tại `App.jsx:484` gán cứng chuỗi `"Từ chối phê duyệt hồ sơ"`).

6. **Không có Xác thực Người dùng, Không có RBAC, Chức năng `Org` vẫn mắc kẹt ở Razor (`Program.cs`, `Controllers.cs`):**
   - **0/22 endpoints** yêu cầu đăng nhập hay kiểm tra vai trò. Bất kỳ ai biết URL đều xem được toàn bộ hợp đồng nhạy cảm (`HS-2026-DS01..12`), xem mật mã hash, cấp CTS mới hoặc bấm thu hồi CTS đang phát hành hóa đơn của công ty.
   - Còn tồn đọng **9 file `.cshtml`** và **6 MVC Controller** (`Controllers.cs`), trong đó quản lý Tenant `Org` (`/Org`) chỉ có ở Razor mà chưa đưa sang React SPA.

7. **Thiếu Toàn bộ Master Data, Tìm kiếm, Lọc & Phân trang (`App.jsx`):**
   - Toàn bộ các bảng `Envelopes`, `Certs`, `Logs` không có thanh tìm kiếm, không có bộ lọc trạng thái/thời gian/chứng thư, không có phân trang **`15 / 25 / 50`** (`SignLogs` cắt cứng `.Take(300)` ở `SignService.cs:241`).
   - Thiếu toàn bộ 12 bảng Master Data thiết yếu cho vận hành doanh nghiệp (Danh bạ người ký, Nhà cung cấp CA, Mẫu tài liệu, Mẫu quy trình, Con dấu/Chữ ký ảnh, TSA Servers, Mã lý do chuẩn, Mẫu thông báo, API Clients/Webhook, Gói cước/Hạn mức).

8. **Thiếu Thương mại hóa SaaS (Quota/Billing), Webhook Đồng bộ & Chống OOM Render 512MB (`SignExportService.cs`, `Dockerfile`):**
   - Không có cơ chế đếm hạn mức ký (`Quota`), khóa API khi vượt gói, hay đối soát cước hàng tháng với `QinvoiceLite`.
   - Không có `WebhookOutbox` (Retry + HMAC-SHA256 + Dead-Letter Queue) để báo kết quả ký ngược lại cho `MiniShowroom`, `MiniDMS`, `DropshipOpsVN`, `MiniAccounting`.
   - `SignExportService.cs` đang dùng `QuestPDF` (kéo native SkiaSharp) và `Dockerfile` không có cờ giới hạn GC Heap, dễ gây sập OOM `502/503` trên container Render Free 512MB khi in PDF nhiều trang hoặc nhiều lượt đồng thời.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END)

### 2.1 Sơ đồ Luồng Tổng thể & Máy trạng thái VinaSign (`flowchart TD`)

```mermaid
flowchart TD
    A["1. Onboarding Tenant & CA Trust Store"] -->|"Cau hinh Org + Goi cuoc + Nha cung cap CA"| B["Kiem tra Kenh Ky: HSM Encrypted / Remote CA CSC / USB Token / eKYC"]
    B -->|"Cap hoac Import CTS X.509"| C{"Trang thai CTS & OCSP"}
    C -->|"Revoked / Expired"| C1["Chan ky + Canh bao gia han / Cap lai CTS"]
    C -->|"Active + OCSP Good"| D["2. Khoi tao Ho so: Upload PDF/XML hoac Chon Document Template"]

    D --> E["Luu Ban nhap DRAFT + Keo tha Vung ky PDF / XPath XML"]
    E --> F["Thiet lap Luong: Tuan tu / Song song / Hon hop + SLA + CC"]
    F -->|"Kiem tra Han muc Tenant Quota"| G{"Du han muc?"}
    G -->|"Het Quota"| G1["HTTP 402 Chan phat hanh + Thong bao nang goi"]
    G -->|"Du Quota"| H["Phat hanh: LOCK Noi dung SHA-256 + Tru tam giu Quota -> PENDING"]

    H --> I["Cap Magic Token + Gui Thong bao den Nhom Nguoi ky hien tai"]
    I --> J{"Xu ly tai Buoc ky"}

    J -->|"Het han SLA buoc"| K1["Auto Reminder T-24h -> Escalate Admin -> Qua han EXPIRED"]
    J -->|"Nguoi gui Thu hoi"| K2["VOIDED -> Hoan Quota chua dung + Huy Link ky + Push Webhook"]
    J -->|"Nguoi ky Uy quyen"| K3["DELEGATED -> Sinh Token moi + Luu vet Uy quyen"]
    J -->|"Tra lai Chinh sua"| K4["CORRECTION_REQUESTED -> Mo khoa Version v2"]
    J -->|"Tu choi kem Ly do"| K5["REJECTED -> Dung luong + Hoan Quota chua dung + Push Webhook"]

    J -->|"Nguoi ky Xac thuc OTP / RemoteCA / Token / eKYC"| L{"Kiem tra Bao mat & CTS luc ky"}
    L -->|"Sai OTP qua 5 lan"| L1["LOCKED 15 phut + Security Alert"]
    L -->|"CTS bi Thu hoi giua chung"| L2["Chan buoc ky + Bao Sender cap nhat CTS"]
    L -->|"Hop le 100%"| M["Thuc thi Ky so: XAdES-BES 2.1.0 / PAdES-LTV + RFC 3161 TSA"]

    M --> N{"Con buoc / Nhom ky ke tiep?"}
    N -->|"Con buoc cho"| I
    N -->|"Hoan tat tat ca"| O["COMPLETED: Dong goi PDF LTV + Audit Certificate + Gui CC"]

    O --> P["Ghi SignLog Bat bien + Chot tru Quota + Webhook HMAC sang App He sinh thai"]
    P --> Q["3. Cong Xac thuc Cong khai: Upload PDF/XML hoac Quet QR / Nhap Serial"]
    Q --> R["Xac minh Chu ky + Chuoi Root CA + OCSP tai Thoi diem TSA"]
    R --> S["Ket luan Phap ly: VALID / EXPIRED_AFTER_SIGN / REVOKED_BEFORE_SIGN / TAMPERED"]
```

### 2.2 Bộ 4 Máy trạng thái (State Machines) chuẩn Enterprise

#### A. Máy trạng thái Hồ sơ trình ký (`EnvelopeStatus` — 8 trạng thái)

| Trạng thái | Mã | Điều kiện chuyển trạng thái hợp lệ | Ràng buộc bất biến (Invariants) |
|---|---:|---|---|
| **Nháp (`Draft`)** | `0` | Khởi tạo từ Upload/Template; cho phép sửa nội dung, thay đổi tọa độ ký, thêm/xóa người ký, xóa mềm. Chuyển → `Pending` khi bấm Phát hành. | Chưa khóa hash nội dung; chưa trừ quota; chưa phát thông báo hay token. |
| **Đang trình ký (`Pending`)** | `1` | Chuyển từ `Draft` → `Pending`. Khóa cứng `OriginalContentHash` và `FileStorageKey`. | Cấm sửa file/nội dung gốc; chỉ cho phép Nhắc ký, Gia hạn deadline, Ủy quyền/Thay thế người chưa ký, hoặc Thu hồi (`Voided`). |
| **Hoàn tất (`Completed`)** | `2` | Tất cả `EnvelopeSigner` có vai trò `Approver`/`Signer`/`Seal` đạt trạng thái hợp lệ cuối (`Signed`/`Approved`/`Skipped` theo nhóm `AnyOne`). | Sinh file đích đã nhúng chữ ký + LTV DSS + `Audit Certificate PDF` có mã QR; khóa bất biến vĩnh viễn; gửi bản sao cho `CC`. |
| **Từ chối (`Rejected`)** | `3` | Bất kỳ `Signer`/`Approver` đang ở lượt `Pending` bấm Từ chối kèm `ReasonCodeId` + ghi chú tối thiểu 10 ký tự. | Chuyển toàn bộ các bước `Waiting`/`Pending` khác sang `Skipped`; vô hiệu hóa mọi `AccessToken`; phát Webhook `envelope.rejected`. |
| **Đã thu hồi (`Voided`)** | `4` | Chỉ `Sender` (chủ hồ sơ) hoặc `TenantAdmin` thu hồi khi trạng thái đang `Pending`, bắt buộc nhập lý do. | Thu hồi ngay lập tức mọi `AccessToken` & `OtpHash`; hoàn lại quota tạm giữ chưa ký; gửi email thông báo cho các bên đã/đang ký. |
| **Hết hạn (`Expired`)** | `5` | Background Job SLA (mỗi 15 phút) phát hiện `UtcNow > SignEnvelope.ExpiresAt` khi hồ sơ đang `Pending`. | Khóa cứng không cho ký bổ sung; cho phép `Sender` dùng thao tác **Nhân bản (`Clone`)** tạo hồ sơ mới kế thừa danh sách người ký. |
| **Yêu cầu sửa (`CorrectionRequested`)** | `6` | `Reviewer` hoặc `Signer` bấm "Trả lại sửa đổi" (thay vì hủy luôn) kèm danh sách điểm cần sửa. | Cho phép `Sender` upload bản `v2` (`ParentEnvelopeId = v1.Id`, `Version = 2`) và phát hành lại chu trình ký sạch; bản `v1` chuyển thành `Superseded`. |
| **Lỗi đóng gói (`Failed`)** | `7` | Lỗi TSA/HSM/Object Storage timeout ở pha đóng gói `Completed` cuối cùng sau khi hết retry. | Bảo lưu nguyên vẹn chữ ký từng bước đã thực hiện; đưa vào hàng đợi DLQ để Admin bấm **Re-finalize** không bắt người dùng ký lại. |

#### B. Máy trạng thái Người tham gia (`SignerStatus` — 7 trạng thái)
- `Waiting (0)`: Chờ các bước trước (`StepOrder` nhỏ hơn) hoàn tất.
- `Pending (1)`: Đang đến lượt ký, có `AccessToken` hợp lệ, sẵn sàng xác thực.
- `Signed (2)`: Đã ký/duyệt thành công, lưu `SignedAt`, `SignedIp`, `SignedUserAgent`, `TsaTimestampToken`, `AuthMethodUsed`.
- `Rejected (3)`: Đã từ chối kèm `ReasonCodeId` và `RejectReason`.
- `Delegated (4)`: Đã ủy quyền hợp pháp sang người thay thế (ghi rõ `DelegatedToName`, `DelegatedToEmail`, `DelegationNote` và sinh bản ghi `EnvelopeSigner` kế nhiệm cùng `StepOrder`).
- `Skipped (5)`: Bị bỏ qua (do thành viên khác trong nhóm `AnyOne` đã ký xong, hoặc do hồ sơ chuyển sang `Rejected`/`Voided`).
- `Locked (6)`: Khóa xác thực tạm thời 15 phút do nhập sai OTP/PIN >= 5 lần liên tiếp.

#### C. Máy trạng thái Chứng thư số (`CertificateStatus` — 5 trạng thái)
- `PendingVerification (0)` → `Active (1)` → `Suspended (2)` (tạm đình chỉ, có thể khôi phục `Active` bởi `CA_Operator` + `TenantAdmin`) | `Revoked (3)` (thu hồi vĩnh viễn theo mã RFC 5280, không thể khôi phục) | `Expired (4)` (quá `NotAfter`).

#### D. Máy trạng thái Giao dịch Ký API / Remote CA (`SigningJobStatus` — 6 trạng thái)
- `Queued` → `Hashing` → `AwaitingRemoteApproval` (chờ bấm xác nhận FaceID/PIN trên VNPT SmartCA / Viettel MySign trong 120s) → `Signing` → `Timestamping` → `Completed` | `Failed`.

---

### 2.3 Chi tiết 4 Luồng Nghiệp vụ Cốt lõi & Xử lý Ngoại lệ (Edge Cases)

#### Luồng 1: Tạo, Định tuyến & Ký Hồ sơ Đa chiều (PDF / XML / Template)
1. **Khởi tạo đa nguồn:**
   - **Từ File Upload:** Tải lên PDF (tối đa 25MB) hoặc XML hóa đơn/tờ khai; hệ thống tính ngay `OriginalFileSha256`, đếm số trang PDF để dựng canvas đặt hộp chữ ký.
   - **Từ Mẫu Tài liệu (`DocumentTemplate`):** Chọn mẫu có sẵn (VD: *Hợp đồng Mua bán Xe*, *Hợp đồng Đại lý*, *Hợp đồng KOC*), nhập dữ liệu biến trộn `{{TenDoiTac}}`, `{{MST}}`, `{{GiaTriHD}}` -> hệ thống tự render ra file PDF chuẩn và tự động đặt sẵn tọa độ các ô chữ ký tương ứng từng vai trò.
   - **Từ App Hệ sinh thái (API B2B):** `MiniShowroom`, `MiniDMS`, `DropshipOpsVN`, `MiniAccounting` đẩy payload tạo hồ sơ kèm `CallbackWebhookUrl` và `ExternalRefCode`.
2. **Thiết lập Định tuyến Linh hoạt:**
   - **Tuần tự (`Sequential`):** Bước 1 → Bước 2 → Bước 3.
   - **Song song (`Parallel`):** Tất cả người ký nhận link và ký cùng lúc; hỗ trợ Incremental PDF Update nên chữ ký của A và B không ghi đè lẫn nhau.
   - **Hỗn hợp (`Hybrid`):** Ví dụ Bước 1 (`Approver` Kế toán trưởng duyệt nội dung không cần CKS) → Bước 2 (Nhóm ký song song: Giám đốc Bên A ký đóng dấu + Đại diện Bên B ký) → Bước 3 (`CC` gửi bản hoàn tất cho Lưu trữ & Thuế).
   - **Nhóm ký thay thế (`Any-One-Of Group`):** Gán 2 Phó Giám đốc cùng `SigningGroupKey = "PGD"`; chỉ cần 1 trong 2 người ký xong là bước tự hoàn tất, người còn lại tự động chuyển `Skipped`.
3. **Ký tại Cổng Công khai Độc lập (`/sign-portal/{magicToken}`):**
   - Người ký ngoài tổ chức **không cần tài khoản đăng nhập hệ thống**, chỉ truy cập bằng `magicToken` ngẫu nhiên 256-bit (lưu `SHA-256(token)` trong DB).
   - Hiển thị tài liệu PDF trực quan kèm khung nhấp nháy tại đúng vị trí ký của mình.
   - **Lựa chọn 4 phương thức xác thực khi ký:**
     1. *Server HSM Key (Nội bộ):* Nhập OTP gửi về Email/SMS/ZNS (chỉ gửi qua kênh tin nhắn thật; response API chỉ trả `maskedEmail` = `h***@dongdo.vn`, **tuyệt đối không trả `otp`**).
     2. *Remote Signing (CSC v2 — VNPT SmartCA / Viettel MySign / FPT.CA):* Nhập tài khoản định danh CA → hệ thống gửi lệnh ký hash sang API CA → người ký bấm xác nhận sinh trắc học trên điện thoại → MiniSign nhận chữ ký X.509 nhúng vào PDF/XML.
     3. *USB Token (Local Agent WebSocket):* Trình duyệt kết nối `wss://127.0.0.1:9443` tới phần mềm nền VinaSign Token Agent đọc chứng thư trong USB Token đang cắm máy tính, ký hash ngay tại máy người dùng (Private Key không bao giờ lên mạng).
     4. *eKYC + OTP (Cá nhân / B2C):* Quét mặt + chụp CCCD gắn chip + OTP SMS → cấp chứng thư số dùng 1 lần (One-time Cert) hoặc chữ ký điện tử bảo đảm theo Điều 22 Luật GDĐT 2023.

#### Luồng 2: Động cơ Ký Số Chuẩn XAdES-BES 2.1.0 & PAdES-LTV (Cho Hóa đơn & Hợp đồng)
1. **XAdES-BES 2.1.0 cho XML (`QinvoiceLite`, `MiniTVAN`):**
   - Nhận tài liệu XML có node gốc `<HDon>` (`PBan 2.1.0`) hoặc thông điệp `<TDiep>`.
   - Chuẩn hóa canonicalization (`XmlDsigExcC14NTransform`), băm `SHA-256` tạo `<DigestValue>`.
   - Tạo cấu trúc XMLDSig `<Signature>` chuẩn chứa `<Object><xades:QualifyingProperties>`:
     - `<xades:SigningTime>` (định dạng ISO-8601 `yyyy-MM-ddTHH:mm:ss+07:00`).
     - `<xades:SigningCertificateV2>` chứa SHA-256 digest của X.509 Certificate và IssuerSerialV2.
     - Ký `<SignedInfo>` bằng `SHA256withRSA` (PKCS#1 v1.5 hoặc RSA-PSS).
     - Chèn trọn vẹn vào vị trí `<HDon><DSCKS><NBan>` (hoặc `<NMua>`).
     - Tùy chọn gọi **RFC 3161 TSA Server** lấy TimeStampToken gắn vào `<xades:UnsignedProperties><xades:SignatureTimeStamp>`.
2. **PAdES-BES / PAdES-LTV cho PDF:**
   - Dùng cơ chế **Incremental Update** (nối byte cuối file PDF) để thêm AcroForm Signature Field (`/FT /Sig`) + `/ByteRange` + chữ ký CMS/PKCS#7 (`ETSI.CAdES.detached`).
   - Vẽ khung chữ ký hiển thị tiếng Việt có dấu (font Unicode `DejaVu Sans` via `PdfSharpCore`), gồm: Ảnh con dấu/chữ ký tay, Họ tên người ký, Thời gian ký, Số Serial CTS, Mã QR trỏ thẳng tới `/verify?code=HS-...`.
   - Sau khi người ký cuối cùng ký xong: gọi RFC 3161 TSA gắn `Document Timestamp` và nhúng phản hồi OCSP + CRL vào PDF Dictionary `/DSS` (`/Certs`, `/OCSPs`, `/CRLs`) đạt chuẩn **LTV (Long-Term Validation)**.

#### Luồng 3: Cổng Xác thực Công khai Toàn diện (`/verify`)
- Cho phép 3 cách kiểm tra: **(1) Kéo-thả file `.pdf`**, **(2) Kéo-thả file `.xml`**, **(3) Tra cứu theo Mã hồ sơ / Số Serial CTS + Nội dung + Base64**.
- Trình tự kiểm tra 5 tầng:
  1. Kiểm tra toàn vẹn toán học từng vùng `/ByteRange` (PDF) hoặc `SignedInfo`/`Reference` (XML).
  2. Kiểm tra tính toàn vẹn nội dung sau ký (phát hiện sửa đổi dù chỉ 1 byte hay 1 dấu cách).
  3. Kiểm tra chuỗi tin cậy chứng thư (`Certificate Chain`) đối chiếu với kho `CaProviders` (Root/Intermediate CA được Bộ TT&TT cấp phép hoặc CA nội bộ đã đăng ký).
  4. Kiểm tra trạng thái thu hồi/hết hạn **tại thời điểm ký** (đối chiếu `TsaSignedAt` hoặc `SignLogs.CreatedAt` với `RevokedAt` và `[NotBefore, NotAfter]`):
     - Nếu `SignedAt >= RevokedAt` hoặc không có bằng chứng thời gian tin cậy trong khi CTS đã `Revoked` → trả về **`INVALID_REVOKED_BEFORE_SIGN`** (Chữ ký vô hiệu!).
     - Nếu `SignedAt < RevokedAt` (ký trước khi chứng thư bị thu hồi/hết hạn, có TSA xác nhận) → trả về **`VALID_WITH_HISTORICAL_TRUST`** kèm cảnh báo lịch sử.
  5. Xuất phiếu Kết quả Xác minh (`Verification Report PDF`) có chữ ký hệ thống.

#### Luồng 4: Xử lý Ngoại lệ, Thu hồi & Liên thông Hệ sinh thái
- **Ngoại lệ 1 — Chứng thư hết hạn hoặc bị thu hồi giữa lúc hồ sơ đang `Pending`:** Trigger `AUTO-08` khóa ngay bước ký gắn với chứng thư đó, thông báo cho `Sender` biết để đổi sang CTS hợp lệ khác hoặc cho phép người ký dùng Remote CA / USB Token của chính họ, **bảo toàn toàn bộ chữ ký của các bước trước**.
- **Ngoại lệ 2 — Chống Ký Trùng (`Idempotency`) & Chống Lệch Mã hóa UTF-8/BOM:** Mọi API ký nhận `Idempotency-Key` lưu trong Redis + DB `SignLogs.IdempotencyKey` (nếu gửi lại cùng key trong 24h sẽ trả nguyên kết quả chữ ký cũ, không trừ 2 lần quota); chuẩn hóa line-ending/BOM trước khi băm SHA-256 XML/Text.
- **Ngoại lệ 3 — Liên thông Cross-App:**
  - `QinvoiceLite` / `MiniTVAN` → gọi `POST /api/v2/sign/xml-xades` khi phát hành hóa đơn điện tử Thông tư 32/2025/TT-BTC (`PBan 2.1.0`).
  - `MiniShowroom` → đẩy hợp đồng mua bán xe 2 bên (Showroom ký HSM/Token + Khách mua xe ký eKYC OTP) và nhận Webhook `envelope.completed` để mở khóa bàn giao xe.
  - `MiniDMS` → gửi hợp đồng đại lý & biên bản đối chiếu công nợ định kỳ hàng tháng theo lô (`Bulk Send`).
  - `DropshipOpsVN` / `MiniAccounting` → ký hợp đồng KOC, ủy thác nhập khẩu, phiếu chi vượt ngưỡng phê duyệt.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% REACT SPA)

Mọi bảng danh mục dưới đây **BẮT BUỘC** đặt trực tiếp trên Sidebar phân nhóm nghiệp vụ của React SPA (`clientapp/`), **tuyệt đối không dùng Razor `.cshtml` hay HTML tĩnh**, và phải đảm bảo 4 tiêu chuẩn đồng nhất:
1. **Đầy đủ 100% cột nghiệp vụ 1:1** (không cắt gọn thành bảng 3–4 cột sơ sài).
2. **CRUD thật xuống PostgreSQL / SQLite** kèm validation từng trường & thông báo Toast.
3. **Tìm kiếm + Bộ lọc đa tiêu chí + Phân trang bắt buộc `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`).
4. **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên thanh công cụ mỗi màn hình** (ngoài 2 nút cố định ở Header trang chủ).

### Danh sách 12 Màn hình Master Data bắt buộc

#### 1. Quản lý Tổ chức & Không gian làm việc (`Orgs & Tenant Settings`) — *Hiện mới chỉ có ở Razor `/Org`*
- **Bảng DB:** `Orgs`
- **Cột đầy đủ 1:1:** `Id (UUID)`, `Code (string, unique)`, `Name (string, req)`, `TaxCode (MST, 10/14 ký tự)`, `LegalRepresentative (string)`, `Address (string)`, `PlanId (FK -> ServicePlans)`, `ApiKeyPrefix (chỉ hiện 12 ký tự đầu, không lộ full key sau lúc khởi tạo)`, `WebhookUrl (URL HTTPS)`, `OtpChannelDefault (Email/SMS/ZNS)`, `MaxUploadSizeMb (int)`, `Timezone (Asia/Ho_Chi_Minh)`, `IsActive (bool)`, `CreatedAt`.
- **Thao tác đặc thù:** Chuyển nhanh Tenant hiện tại (thay thế hoàn toàn Razor `/Org/Switch`), Cấp lại / Xoay vòng API Key (`Rotate Key` — hiển thị đúng 1 lần duy nhất trong modal copy), Kiểm tra kết nối Webhook (`Ping Test`).

#### 2. Kho Chứng thư số (`Certificates & Keys`) — *Nâng cấp từ màn hình hiện tại*
- **Bảng DB:** `Certificates`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `CaProviderId (FK -> CaProviders)`, `OwnerUserId (FK -> AppUsers)`, `SubjectDN (CN, O, MST)`, `TaxCode`, `Serial (unique)`, `ThumbprintSha256`, `KeyType (RSA-2048/RSA-4096/ECDSA-P256)`, `KeyStorageMode (HSM_Encrypted / RemoteCA_CSC / UsbToken_Metadata / OneTime_eKYC)`, `LegalLevel (Luật GDĐT 2023)`, `IssuerDN`, `NotBefore`, `NotAfter`, `DaysRemaining` (computed), `OcspUrl`, `CrlUrl`, `Status (Pending/Active/Suspended/Revoked/Expired)`, `RevokedAt`, `RevocationReasonCode`, `IsDefaultForSeal (bool)`, `SignCount (thống kê)`.
- **Bảo mật:** Cột `EncryptedPrivateKey` lưu dạng `AES-256-GCM` tại server, **tuyệt đối không xuất hiện trong API JSON hay file Excel/PDF**. Thêm nút Tạm đình chỉ (`Suspend`), Khôi phục (`Resume`), Thu hồi kèm lý do RFC 5280 (`Revoke`), Kiểm tra OCSP trực tiếp (`Check OCSP`), Import hàng loạt CSR/CER.

#### 3. Nhà cung cấp Dịch vụ Chứng thực Chữ ký số (`CA Providers & Trust Store`) — *Thiếu mới 100%*
- **Bảng DB:** `CaProviders`
- **Cột đầy đủ 1:1:** `Id`, `Code (VNPT_CA / VIETTEL_CA / FPT_CA / BKAV_CA / MISA_CA / NACENCOMM / INTERNAL_PKI)`, `Name`, `IntegrationProtocol (CSC_v2 / PKCS11_HSM / Local_HSM / WebSocket_Token)`, `ApiBaseUrl`, `OAuthTokenUrl`, `ClientId`, `ClientSecretEnc (masked)`, `RootCertSubject`, `RootCertThumbprint`, `IntermediateCertPem`, `OcspEndpoint`, `CrlCacheMinutes (int)`, `SupportsRemoteSigning (bool)`, `SupportsAutoTimestamp (bool)`, `IsActive (bool)`, `LastHealthCheckAt`.
- **Thao tác:** Test kết nối CSC v2 Sandbox/Production, Tải chuỗi Root/Intermediate CA (.crt/.pem) để phục vụ xác thực chuỗi tin cậy trên `/verify`.

#### 4. Danh bạ Người ký & Đối tác (`Signer Contacts`) — *Thiếu mới 100%*
- **Bảng DB:** `SignerContacts`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `ContactCode`, `FullName (req)`, `Email (req)`, `PhoneNumber`, `IdentityType (CCCD/Passport/MST)`, `IdentityNumberMasked` (`***456`, bản đầy đủ mã hóa DB), `CompanyName`, `TaxCode`, `JobTitle`, `ContactGroup (NoiBo / KhachHang / DaiLy / NhaCungCap)`, `DefaultAuthMethod (EmailOTP / SmsOTP / ZnsOTP / RemoteCA / UsbToken / eKYC)`, `DefaultCaProviderId (FK)`, `PreferredCertSerial`, `TotalEnvelopesSigned (int)`, `IsBlacklisted (bool)`, `CreatedAt`.
- **Thao tác:** Autocomplete danh bạ ngay khi tạo `Envelope`, Import danh bạ từ Excel/CSV (hỗ trợ gửi hợp đồng hàng loạt).

#### 5. Mẫu Tài liệu & Tọa độ Vùng ký (`Document Templates`) — *Thiếu mới 100%*
- **Bảng DB:** `DocumentTemplates`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `TemplateCode (unique per Org)`, `Name`, `Category (HopDongMuaBan / HopDongDaiLy / UyThacNK / BienBanDoiChieu / KOC_Booking / NDA / TaiChinh)`, `FileType (PDF / XML / Text)`, `FileStorageKey`, `PageCount`, `MergeFieldsCount` (parsed từ `{{...}}`), `SignatureSlotCount`, `DefaultWorkflowTemplateId (FK -> WorkflowTemplates)`, `DefaultExpiryDays (int)`, `Version (int)`, `UsageCount (int)`, `IsActive (bool)`, `CreatedByName`, `UpdatedAt`.
- **Thao tác:** Trình thiết kế trực quan kéo-thả tọa độ ký cho từng vai trò (`Bên A`, `Bên B`, `Kế toán trưởng`) trên trang PDF mẫu và khai báo biến trộn dữ liệu.

#### 6. Mẫu Quy trình Định tuyến Ký (`Workflow Templates`) — *Thiếu mới 100%*
- **Bảng DB:** `WorkflowTemplates` & `WorkflowTemplateSteps`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `Code`, `Name`, `RoutingMode (Sequential / Parallel / Hybrid)`, `StepCount`, `TotalSlaHours (int)`, `AutoReminderIntervalHours (int)`, `RequireReasonOnReject (bool)`, `AllowDelegation (bool)`, `NotifyCcOnComplete (bool)`, `IsActive (bool)`. Bảng con Step: `StepOrder`, `StepName`, `Role (Approver / Signer / Seal / CC)`, `SigningGroupKey`, `GroupCompletionRule (All / AnyOne)`, `DefaultAuthMethod`, `SlaHours`.

#### 7. Thư viện Con dấu & Chữ ký Ảnh (`Signature Stamps & Seals`) — *Thiếu mới 100%*
- **Bảng DB:** `SignatureStamps`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `OwnerUserId (FK nullable)`, `StampCode`, `Name`, `StampType (PersonalSignature / CorporateRedSeal / ApprovedStamp / Initials)`, `ImagePreview (SVG/PNG Base64)`, `DefaultWidthPt`, `DefaultHeightPt`, `RenderSignerName (bool)`, `RenderSigningTime (bool)`, `RenderCertSerial (bool)`, `RenderQrVerify (bool)`, `IsDefault (bool)`, `IsActive (bool)`, `CreatedAt`.

#### 8. Cụm Máy chủ Dấu thời gian (`TSA Timestamp Servers — RFC 3161`) — *Thiếu mới 100%*
- **Bảng DB:** `TsaServers`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK nullable)`, `Code`, `Name`, `TsaUrl`, `HashAlgorithm (SHA256 / SHA384 / SHA512)`, `AuthType (None / Basic / MutualTLS)`, `Username`, `PasswordEnc (masked)`, `TimeoutMs (int)`, `PriorityOrder (int)`, `HealthStatus (Healthy / Degraded / Down)`, `AvgLatencyMs`, `LastCheckedAt`, `IsActive (bool)`.
- **Thao tác:** Nút **Ping TSA RFC 3161** kiểm tra trực tiếp thời gian phản hồi và độ tin cậy chứng thư TSA.

#### 9. Danh mục Mã Lý do Từ chối / Thu hồi / Trả sửa (`Reason Codes`) — *Thiếu mới 100%*
- **Bảng DB:** `ReasonCodes`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK nullable)`, `Category (EnvelopeReject / EnvelopeVoid / CertRevoke / CorrectionRequest)`, `Code (VD: KEY_COMPROMISE, WRONG_AMOUNT, EXCEED_FLOOR_PRICE)`, `NameVi`, `Description`, `Rfc5280Code (nullable, dùng khi thu hồi CTS)`, `RequiresNote (bool)`, `SortOrder`, `IsActive (bool)`.

#### 10. Mẫu Thông báo Đa kênh (`Notification Templates`) — *Thiếu mới 100%*
- **Bảng DB:** `NotificationTemplates`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `EventCode (SIGN_REQUEST / OTP_CODE / SLA_REMINDER / ENVELOPE_COMPLETED / ENVELOPE_REJECTED / ENVELOPE_VOIDED / CERT_EXPIRING)`, `Channel (Email / SMS / ZaloZNS)`, `TemplateName`, `SubjectTemplate`, `BodyPreview`, `ExternalZnsTemplateId`, `Language (vi / en)`, `IsDefault (bool)`, `IsActive (bool)`, `UpdatedAt`.

#### 11. Ứng dụng Tích hợp API & Webhook (`API Clients & Webhooks`) — *Thiếu mới 100%*
- **Bảng DB:** `ApiClients` & `WebhookSubscriptions`
- **Cột đầy đủ 1:1:** `Id`, `OrgId (FK)`, `ClientName (VD: QinvoiceLite Prod, MiniShowroom Prod)`, `ClientId`, `KeyPrefix`, `Scopes (sign:xml, sign:pdf, envelope:write, verify:read)`, `AllowedIpsCidr`, `RateLimitPerMin (int)`, `WebhookUrl`, `SubscribedEvents (envelope.completed, envelope.rejected, cert.expiring...)`, `LastHttpStatus`, `ConsecutiveFailures`, `ExpiresAt`, `IsActive (bool)`.

#### 12. Gói Cước & Hạn mức Ký số (`Service Plans & Quotas`) — *Thiếu mới 100%*
- **Bảng DB:** `ServicePlans` & `TenantSubscriptions`
- **Cột đầy đủ 1:1:** `Id`, `PlanCode (STARTER / BUSINESS / ENTERPRISE / API_HIGH_VOLUME)`, `PlanName`, `MonthlyPriceVnd`, `IncludedEnvelopesPerMonth`, `IncludedApiSignsPerMonth`, `IncludedSmsOtpPerMonth`, `MaxCertificates`, `AllowLtvTsa (bool)`, `AllowRemoteCa (bool)`, `AllowCustomWebhook (bool)`, `OverageFeePerSignVnd`, `OverageFeePerSmsVnd`, `IsActive (bool)`. Kèm bảng trạng thái thuê bao từng Tenant (`UsedEnvelopes / Quota`, `UsedApiSigns / Quota`, `CycleEnd`).

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Tất cả 8 báo cáo dưới đây đặt trong phân hệ **Báo cáo & BI (`/reports`)**, có bộ lọc động (`Khoảng ngày`, `Tenant`, `Nhà cung cấp CA`, `Loại chứng từ`), **Biểu đồ tương tác (Chart)**, **Drill-down tới từng giao dịch**, và nút **Xuất Excel (`.xlsx`) / In PDF (`PdfSharpCore` chuẩn Unicode)**.

| # | Báo cáo Quản trị & BI | Chỉ số KPI & Công thức nghiệp vụ chính xác | Biểu đồ & Drill-down |
|---|---|---|---|
| **R1** | **Hiệu suất Luồng Trình ký & SLA (Turnaround Time - TAT)** | • `Tỷ lệ hoàn tất (%)` = `Count(Completed) / Count(Pending + Completed + Rejected + Voided + Expired) * 100`<br>• `TAT trung bình (giờ)` = `AVG(CompletedAt - CreatedAt)`<br>• `SLA Compliance (%)` = `Count(Completed WHERE CompletedAt <= ExpiresAt) / Count(Completed) * 100`<br>• `Độ trễ từng bước (Step Latency)` = `AVG(SignedAt - ActivatedAt)` gom nhóm theo Vai trò (`Signer`/`Approver`/`Seal`). | **Funnel Chart** (Tỷ lệ qua từng bước 1→2→3) + **Bar Chart** thời gian chờ trung bình theo người ký/phòng ban. Click để mở danh sách hồ sơ quá hạn SLA và bấm **Nhắc ký hàng loạt**. |
| **R2** | **Sức khỏe Chứng thư số & Dự báo Gia hạn CA** | • `Tỷ lệ CTS khả dụng (%)` = `Count(Active) / TotalCerts * 100`<br>• **Phân tầng hết hạn (`Expiry Buckets`)**: `0–7 ngày (Khẩn cấp)`, `8–30 ngày (Cảnh báo)`, `31–90 ngày (Dự phòng)`<br>• `Mật độ sử dụng CTS` = `Count(SignLogs 30 ngày) / Count(Active)`<br>• `Tỷ lệ thu hồi (%)` = `Count(Revoked) / TotalCerts * 100` theo `CaProvider`. | **Donut Chart** trạng thái CA + **Stacked Bar** chứng thư sắp hết hạn theo 3 mốc 7/30/90 ngày. Click rổ 0–7 ngày để mở danh sách CTS cần gia hạn ngay. |
| **R3** | **Sản lượng Ký số & Chi phí Kênh xác thực (OTP / TSA / CA)** | • Tổng lượt ký phân tách theo **Định dạng** (`XAdES-BES 2.1.0`, `PAdES-LTV`, `Raw RSA`) và **Kênh** (`Web SPA`, `Envelope Portal`, `B2B API`)<br>• `Tỷ lệ thành công OTP (%)` = `OtpVerified / OtpSent * 100`<br>• `Chi phí biến đổi (VNĐ)` = `(SmsOtpCount * Đơn giá SMS) + (ZnsOtpCount * Đơn giá ZNS) + (TsaCount * Đơn giá TSA) + (RemoteCaTx * Đơn giá CA)`. | **Dual-Axis Line & Column Chart** (Sản lượng ký vs Chi phí phát sinh theo ngày/tháng). Drill-down chi tiết sang nhật ký `SignLogs`. |
| **R4** | **Doanh thu SaaS, Tiêu thụ Hạn mức (Quota) & Công nợ Vượt gói** | • `MRR (VNĐ)` = `SUM(ActiveSubscriptions.MonthlyPriceVnd)`<br>• `Doanh thu vượt gói (Overage)` = `SUM(MAX(0, UsedSigns - IncludedSigns) * OverageFeePerSignVnd + MAX(0, UsedSms - IncludedSms) * OverageFeePerSmsVnd)`<br>• `Tỷ lệ đốt hạn mức (%)` = `UsedEnvelopes / IncludedEnvelopes * 100`<br>• `ARPU` = `(MRR + Overage) / ActivePayingOrgs`. | **Horizontal Progress Bar** Top 10 Tenant sắp chạm trần Quota (`>= 85%`) + **Area Chart** tăng trưởng MRR/Overage 12 tháng. Drill-down xuất bảng kê cước sang `QinvoiceLite`. |
| **R5** | **Phân tích Pareto Ngoại lệ: Từ chối, Thu hồi & Hết hạn** | • `Tỷ lệ từ chối (%)` = `Count(Rejected) / Count(IssuedEnvelopes) * 100`<br>• Phân bổ tần suất theo `ReasonCode` (`Sai đơn giá/số tiền`, `Sai thông tin pháp lý/MST`, `Vượt Floor-Guardrail`, `Từ chối điều khoản`)<br>• `Số sự cố khóa OTP` = `Count(Signers WHERE FailedOtpAttempts >= 5)`. | **Pareto Chart** (Cột tần suất + Đường % tích lũy 80/20). Click vào cột lý do để lọc toàn bộ hồ sơ bị trả về thuộc nguyên nhân đó. |
| **R6** | **Kiểm toán Cổng Xác thực Công khai & Cảnh báo Toàn vẹn** | • Tổng lượt verify qua `/verify`, QR Code & API công khai<br>• Phân nhóm kết quả: `Valid`, `ExpiredAfterSign`, `RevokedBeforeSign`, `TamperedContent`, `UnknownSerial`<br>• `Tỷ lệ phát hiện giả mạo (%)` = `(Tampered + RevokedBeforeSign) / TotalVerifications * 100`. | **Timeline Spike Chart** lưu lượng xác thực + Bảng cảnh báo IP dò quét Serial/giả mạo chữ ký. |
| **R7** | **Tuân thủ Pháp luật GDĐT 2023 & Độ sẵn sàng Hậu kiểm (LTV)** | • `LTV Readiness (%)` = `CompletedEnvelopes có TSA + DSS / TotalCompleted * 100`<br>• `eKYC / Strong Auth Coverage (%)` = `ExternalSigners có bằng chứng eKYC/RemoteCA/Token / TotalExternalSigners * 100`<br>• `Audit Completeness (%)` = `Hồ sơ có đủ SignedFile + AuditPDF + HashChain / TotalCompleted * 100`. | **Compliance Scorecard Gauge** theo 4 trụ cột Luật GDĐT 2023 & NĐ 23/2025. Drill-down các hồ sơ thiếu LTV để chạy bù dấu thời gian TSA. |
| **R8** | **Giám sát Tích hợp Hệ sinh thái & Webhook Delivery SLA** | • `Webhook Delivery Rate (%)` = `Count(HTTP 2xx) / TotalWebhookEvents * 100`<br>• `Độ trễ API Ký (p50 / p95 / p99 ms)` theo từng `ApiClient` (`QinvoiceLite`, `MiniTVAN`, `MiniShowroom`, `MiniDMS`)<br>• `Dead-Letter Queue (DLQ) Backlog` = `Count(Status = DeadLetter)`. | **Latency Percentile Chart** + Bảng trạng thái kết nối từng ứng dụng vệ tinh kèm nút **Retry DLQ hàng loạt**. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1 Ma trận Phân quyền RBAC Chuẩn Enterprise (7 Vai trò)

Mọi endpoint thuộc `/api/v1/*` và `/api/v2/*` (trừ `/healthz`, cổng xác thực công khai `/api/v1/verify` có rate-limit, và `/api/v1/portal/{magicToken}` xác thực bằng token ký) **bắt buộc** gắn xác thực `[Authorize]` (JWT Bearer / Session Cookie / Scoped API Key) và áp dụng **7 vai trò tách bạch trách nhiệm (SoD)**:

| Chức năng / Endpoint | `SuperAdmin` | `TenantAdmin` | `CA_Operator` | `Sender` | `Approver_Signer` | `Auditor` | `ApiIntegration` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Quản lý Multi-Tenant, Gói cước (`ServicePlans`), CA Provider gốc | **Full CRUD** | Xem gói đơn vị | ✗ | ✗ | ✗ | ✗ | ✗ |
| Cấu hình Org, API Clients, Webhook & Quota đơn vị | Toàn quyền | **Full CRUD** | ✗ | ✗ | ✗ | Xem | ✗ |
| Cấp mới / Nhập / Đình chỉ / Thu hồi Chứng thư số | Xem metadata | Xem + Duyệt | **Full CRUD + Revoke** | Xem danh sách khả dụng | Chỉ dùng CTS được gán | Xem | Dùng theo Scope |
| Thực thi Ký bằng khóa HSM của người khác | **Cấm (SoD)** | **Cấm (SoD)** | **Cấm (SoD)** | **Cấm (SoD)** | **Chỉ ký lượt của mình + OTP/2FA** | **Cấm** | **Theo API Scope + IP** |
| Tạo Nháp / Phát hành / Nhắc ký / Thu hồi Hồ sơ trình ký | Xem thống kê | Toàn quyền đơn vị | ✗ | **CRUD hồ sơ mình tạo** | Xem hồ sơ tham gia | Full Read | **Tạo + Phát hành** |
| Ký duyệt / Từ chối / Ủy quyền tại Bước ký | ✗ | ✗ | ✗ | ✗ | **Chỉ đúng bước `Pending` của mình** | ✗ | Auto-Sign Seal (nếu bật) |
| Quản lý 12 Master Data (Danh bạ, Mẫu tài liệu, Con dấu...) | Global | **Full CRUD** | Con dấu & TSA | Danh bạ & Mẫu | ✗ | Xem | Đọc |
| Xem Toàn bộ Báo cáo BI & Xuất Excel / PDF kiểm toán | Full System | Full Tenant | Báo cáo CA/CTS | Hồ sơ cá nhân | Lịch sử ký cá nhân | **Full Audit & Export** | ✗ |

### 5.2 Quy tắc Tự động hóa (12 Automation Rules — Event-driven & Scheduler)

| Mã Rule | Cơ chế kích hoạt | Điều kiện & Hành động tự động hóa |
|---|---|---|
| **AUTO-01** | Cron `07:00` hàng ngày | Quét `Certificates`: tự động chuyển `NotAfter < Today` sang `Expired`; gửi cảnh báo gia hạn mốc **30 / 15 / 7 ngày** qua Email/ZNS cho `CA_Operator` & `TenantAdmin`. |
| **AUTO-02** | Cron mỗi `15 phút` | Quét `EnvelopeSigners` đang `Pending` vượt quá `AutoReminderHours` → tự động gửi thông báo nhắc ký (giới hạn tối đa 3 lần nhắc để tránh spam). |
| **AUTO-03** | Cron mỗi `15 phút` | Quét `SignEnvelopes` đang `Pending` có `UtcNow > ExpiresAt` → chuyển `Expired`, hủy mọi `AccessToken`/`OtpHash`, hoàn lại quota chưa sử dụng, đẩy Webhook `envelope.expired`. |
| **AUTO-04** | Event `Signer.Signed` | Kiểm tra hoàn tất bước hiện tại (`All` hoặc `AnyOne` trong nhóm song song); kích hoạt bước kế tiếp `StepOrder + 1` → `Pending`, **cấp `AccessToken` + gửi thông báo mới** (tuyệt đối không tái sử dụng OTP cũ). |
| **AUTO-05** | Event `Envelope.Completed` | Khóa tài liệu cuối cùng, nhúng **RFC 3161 TSA + OCSP/CRL LTV**, sinh `Audit Certificate PDF` có mã QR, gửi email đính kèm cho toàn bộ người ký + `CC`, chốt trừ quota, đưa event vào `WebhookOutboxEvents`. |
| **AUTO-06** | Background Worker Outbox | Gửi HTTPS POST webhook kèm chữ ký `X-VinaSign-Signature: sha256=HMAC(secret, payload)`; lỗi `>=400`/timeout tự retry cấp số nhân (`30s → 2m → 10m → 30m → 2h`), quá 5 lần đưa vào **Dead-Letter Queue (DLQ)**. |
| **AUTO-07** | Event `Otp.VerifyFailed` | Tăng `FailedOtpAttempts`; chạm mốc **5 lần sai / 15 phút** → chuyển `Signer.Status = Locked` trong 15 phút, hủy `OtpHash` hiện tại, gửi cảnh báo bảo mật kèm IP tới chủ sở hữu email/SĐT. |
| **AUTO-08** | Event `Cert.Revoked` | Quét toàn bộ `EnvelopeSigners` đang `Waiting/Pending` sử dụng `CertificateId` bị thu hồi → chặn không cho ký tiếp và gửi cảnh báo ngay cho `Sender` đổi CTS/phương thức ký. |
| **AUTO-09** | Event `Quota.UsageCheck` | Đạt ngưỡng **80%** hạn mức tháng → cảnh báo `TenantAdmin`; đạt **100%** (và tắt Auto-Overage) → trả `HTTP 402 Payment Required` chặn phát hành mới. |
| **AUTO-10** | Event `Sign.BeforeExecute` | Kiểm tra OCSP/CRL cache (TTL 15 phút) của CTS trước khi ký; nếu phát hiện CA gốc vừa thu hồi CTS, tự động đồng bộ `Status = Revoked` và từ chối ký. |
| **AUTO-11** | Cron `01:00` ngày 01 hàng tháng | Tổng hợp sản lượng tháng trước của từng `Org` (thuê bao + vượt gói + SMS OTP + TSA), lập `BillingLedger` và gọi API đồng bộ hóa đơn sang `QinvoiceLite`. |
| **AUTO-12** | Cron mỗi `5 phút` | Ping Healthcheck cụm `TsaServers` & `CaProviders`; tự động Failover sang TSA dự phòng `#2` nếu máy chủ `#1` timeout > `3000ms`. |

### 5.3 Kiểm soát Rủi ro & Khung Tuân thủ Pháp luật Việt Nam 2026

| Văn bản / Chuẩn áp dụng | Yêu cầu cốt lõi | Cơ chế kỹ thuật thực thi trên MiniSign |
|---|---|---|
| **Luật Giao dịch điện tử 20/2023/QH15 & Nghị định 23/2025/NĐ-CP** | Phân định rõ 3 loại chữ ký điện tử (*Chữ ký điện tử chuyên dùng*, *Chữ ký số công cộng*, *Chữ ký số chuyên dùng công vụ*) và điều kiện bảo đảm an toàn, toàn vẹn dữ liệu & chống chối bỏ. | Gắn trường `SignatureLegalLevel` lên `Certificate` & `EnvelopeSigner`; lưu đầy đủ **bằng chứng xác thực** (`AuthMethod`, `IpAddress`, `UserAgent`, `eKYC Ref`, `TSA Token`, `OCSP Response`) và in minh bạch lên `Audit Certificate PDF`. |
| **Nghị định 70/2025/NĐ-CP, Thông tư 32/2025/TT-BTC, QĐ 1306/QĐ-CT** | Hóa đơn điện tử `PBan 2.1.0` bắt buộc ký số XMLDSig / XAdES-BES với SHA-256, bảo toàn toàn vẹn node `<HDon>`. | API `POST /api/v2/sign/xml-xades` sử dụng chuẩn Exclusive C14N + `<xades:QualifyingProperties>` (`SigningTime`, `SigningCertificateV2`) + chèn đúng vị trí `<DSCKS><NBan>`. |
| **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân 2025** | Bảo vệ dữ liệu nhạy cảm (số CCCD, hình ảnh eKYC, SĐT, Email) trong lưu trữ & hiển thị. | Masking mặc định trên giao diện danh sách (`091***789`, `h***@cty.vn`); dữ liệu CCCD/eKYC mã hóa `AES-256-GCM`; kiểm soát quyền truy cập theo vai trò (`Auditor`/`Sender` chỉ xem hồ sơ thuộc phạm vi). |
| **OWASP ASVS L2 & Chuẩn HSM / PKI** | Tuyệt đối không lưu khóa riêng/mật khẩu/OTP dạng rõ; chống brute-force và giả mạo webhook. | 1) `EncryptedPrivateKey` mã hóa `AES-256-GCM` với Master Key ngoài DB.<br>2) `OtpHash` dùng `HMAC-SHA256`, **xóa sạch `otp` khỏi API response**.<br>3) Webhook ký `HMAC-SHA256`, API ký bắt buộc `Idempotency-Key` và rate-limit. |
| **Vận hành An toàn Render Free 512MB RAM** | Không để rò rỉ native memory gây OOM kill container `502/503`. | Gỡ bỏ `QuestPDF` (SkiaSharp), dùng **100% `PdfSharpCore`** thuần managed C# với font `DejaVu Sans`; cấu hình `Dockerfile` với `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`. |

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB DELTA, API, REACT SPA — WAVE 1/2/3)

### 6.1 Thiết kế Bổ sung Cơ sở dữ liệu (DB Schema Delta — EF Core + PostgreSQL `minisign` / SQLite)

#### A. Mở rộng 5 bảng hiện có (`ALTER TABLE`)
- **`Orgs`:** `+ Code varchar(40)`, `+ TaxCode varchar(20)`, `+ LegalRepresentative nvarchar(150)`, `+ Address nvarchar(300)`, `+ PlanId int`, `+ ApiKeyPrefix varchar(16)`, `+ ApiKeyHash varchar(128)`, `+ WebhookUrl nvarchar(500)`, `+ WebhookSecretEnc text`, `+ DefaultTsaId int`, `+ OtpChannelDefault int`, `+ MaxUploadSizeMb int default 25`, `+ IsActive bool default true`.
- **`Certificates`:** `+ CaProviderId int`, `+ OwnerUserId int?`, `+ TaxCode varchar(20)`, `+ ThumbprintSha256 varchar(64)`, `+ KeyType varchar(20) default 'RSA-2048'`, `+ KeyStorageMode int`, `+ LegalLevel int`, `+ EncryptedPrivateKey text` *(thay thế hoàn toàn cột `PrivateKeyPem` plaintext sau khi chạy script migrate mã hóa)*, `+ CertificateDerB64 text`, `+ IssuerDn nvarchar(300)`, `+ OcspUrl nvarchar(500)`, `+ CrlUrl nvarchar(500)`, `+ RevokedAt timestamp?`, `+ RevocationReasonCode varchar(40)?`, `+ IsDefaultForSeal bool`.
- **`SignLogs`:** `+ Format int (0=RawRsa, 1=XAdES_BES, 2=PAdES_BES, 3=PAdES_LTV)`, `+ EnvelopeId int?`, `+ ApiClientId int?`, `+ IdempotencyKey varchar(100)?`, `+ TsaTimestampToken text?`, `+ TsaSignedAt timestamp?`, `+ OcspStatusAtSign varchar(20)?`, `+ RequestIp varchar(64)`, `+ DurationMs int`. *(Unique index `(OrgId, IdempotencyKey)` where not null).*
- **`SignEnvelopes`:** `+ TemplateId int?`, `+ RoutingMode int (0=Sequential, 1=Parallel, 2=Hybrid)`, `+ FileType int (0=Text, 1=PDF, 2=XML)`, `+ FileStorageKey text?`, `+ SignedFileStorageKey text?`, `+ Version int default 1`, `+ ParentEnvelopeId int?`, `+ CreatedByUserId int?`, `+ ExpiresAt timestamp?`, `+ VoidReason nvarchar(500)?`, `+ VoidedAt timestamp?`, `+ TotalBillingUnits int default 1`.
- **`EnvelopeSigners`:** `+ Role int (0=Approver, 1=Signer, 2=Seal, 3=CC)`, `+ SigningGroupKey varchar(50)?`, `+ GroupRule int (0=All, 1=AnyOne)`, `+ AuthMethod int (0=EmailOTP, 1=SmsOTP, 2=ZnsOTP, 3=RemoteCA, 4=UsbToken, 5=eKYC)`, `+ SignBoxJson text?`, `+ StampId int?`, `+ AccessTokenHash varchar(128)?`, `+ TokenExpiresAt timestamp?`, `+ OtpHash varchar(128)` *(xóa bỏ plaintext `OtpCode`)*, `+ FailedOtpAttempts int default 0`, `+ LockedUntil timestamp?`, `+ DelegatedFromSignerId int?`, `+ RemoteTxId varchar(100)?`, `+ SignedIp varchar(64)?`, `+ SignedUserAgent nvarchar(300)?`, `+ ActivatedAt timestamp?`, `+ DueAt timestamp?`, `+ LastRemindedAt timestamp?`, `+ ReminderCount int default 0`.

#### B. Thêm 15 bảng mới (`DbSet<T>`)

| # | Tên bảng (`DbSet<T>`) | Khóa ngoại & Chỉ mục chính | Mục đích nghiệp vụ |
|---|---|---|---|
| 1 | `CaProviders` | Unique `Code` | Danh mục nhà cung cấp CA (VNPT, Viettel, FPT, MISA, Internal) + Root/Intermediate CA. |
| 2 | `SignerContacts` | FK `OrgId`, `DefaultCaProviderId`; Index `(OrgId, Email)` | Danh bạ đối tác, khách hàng, đại lý để chọn nhanh & gửi ký hàng loạt. |
| 3 | `DocumentTemplates` | FK `OrgId`, `DefaultWorkflowTemplateId`; Unique `(OrgId, TemplateCode)` | Mẫu hợp đồng/biên bản PDF/XML kèm tọa độ ký & schema biến trộn. |
| 4 | `WorkflowTemplates` | FK `OrgId`; Unique `(OrgId, Code)` | Mẫu quy trình định tuyến tuần tự/song song/hỗn hợp + cấu hình SLA. |
| 5 | `WorkflowTemplateSteps` | FK `WorkflowTemplateId`, `OrgId` | Chi tiết từng bước trong mẫu quy trình ký. |
| 6 | `SignatureStamps` | FK `OrgId`, `OwnerUserId` | Thư viện mẫu chữ ký tay, con dấu đỏ pháp nhân, chữ ký nháy. |
| 7 | `TsaServers` | Index `(PriorityOrder, IsActive)` | Cụm máy chủ RFC 3161 TSA (chính + dự phòng failover). |
| 8 | `ReasonCodes` | Index `(Category, Code)` | Chuẩn hóa lý do Từ chối, Thu hồi hồ sơ, Thu hồi CTS (RFC 5280), Trả sửa. |
| 9 | `NotificationTemplates` | FK `OrgId`; Unique `(OrgId, EventCode, Channel)` | Mẫu Email, SMS, Zalo ZNS đa ngôn ngữ có biến động. |
| 10 | `ApiClients` | FK `OrgId`; Unique `ClientId`, `KeyHash` | Quản trị ứng dụng B2B tích hợp (`QinvoiceLite`, `MiniTVAN`...), Scopes, Rate limit. |
| 11 | `WebhookSubscriptions` | FK `OrgId`, `ApiClientId` | Cấu hình URL nhận sự kiện & danh sách event đăng ký. |
| 12 | `WebhookOutboxEvents` | FK `OrgId`, `SubscriptionId`; Index `(Status, NextRetryAt)` | Hàng đợi Outbox đảm bảo gửi webhook + exponential retry + DLQ. |
| 13 | `ServicePlans` | Unique `PlanCode` | Bảng giá gói cước SaaS, hạn mức lượt ký/OTP và đơn giá vượt gói. |
| 14 | `TenantSubscriptions` & `BillingLedgers` | FK `OrgId`, `PlanId` | Theo dõi tiêu thụ hạn mức theo kỳ và chốt sổ công nợ hàng tháng. |
| 15 | `AppUsers` & `SecurityAuditLogs` | FK `OrgId`; Index `(OrgId, CreatedAt)` | Tài khoản người dùng nội bộ 7 vai trò RBAC & Nhật ký kiểm toán bảo mật bất biến. |

---

### 6.2 Danh sách API Endpoints Nâng cấp (Chuẩn hóa REST `.NET 8`)

1. **Auth, User & Org (`/api/v1/auth/*`, `/api/v1/orgs/*`):**
   - `GET /api/v1/auth/me` (trả user, role, permissions, quota hiện tại)
   - `GET/POST/PUT /api/v1/orgs`, `POST /api/v1/orgs/{id}/switch`, `POST /api/v1/orgs/{id}/rotate-apikey`
2. **Core PKI & Multi-Format Signing (`/api/v1/certs/*`, `/api/v2/sign/*`, `/api/v2/verify/*`):**
   - `GET /api/v1/certs` *(hỗ trợ `search`, `status`, `providerId`, `expiringWithinDays`, `page`, `pageSize`)*
   - `POST /api/v1/certs`, `POST /api/v1/certs/{id}/suspend`, `POST /api/v1/certs/{id}/resume`, `POST /api/v1/certs/{id}/revoke`, `GET /api/v1/certs/{id}/ocsp-check`
   - `POST /api/v2/sign/xml-xades` *(Ký XML hóa đơn/tờ khai XAdES-BES 2.1.0 + Idempotency-Key + TSA)*
   - `POST /api/v2/sign/pdf-pades` *(Ký PDF đặt khung tọa độ + ảnh con dấu + PAdES-LTV)*
   - `POST /api/v2/sign/remote-ca/init` & `GET /api/v2/sign/remote-ca/status/{txId}` *(Tích hợp VNPT SmartCA / Viettel MySign CSC v2)*
   - `POST /api/v2/verify/file` *(Upload `.pdf` / `.xml` để bóc tách chữ ký, kiểm chuỗi CA + đối chiếu thời điểm TSA & trạng thái thu hồi)*
3. **Envelope Workflow & Public Portal (`/api/v1/envelopes/*`, `/api/v1/portal/*`):**
   - `GET /api/v1/envelopes` *(có `search`, `status`, `routingMode`, `fromDate`, `toDate`, `page`, `pageSize=15|25|50`)*
   - `POST /api/v1/envelopes` *(hỗ trợ `isDraft`, `routingMode`, upload PDF/XML hoặc tạo từ `templateId`, mảng `signers` không giới hạn số lượng)*
   - `PUT /api/v1/envelopes/{id}` *(chỉ sửa khi `Draft`/`CorrectionRequested`)*, `POST /api/v1/envelopes/{id}/publish`, `POST /api/v1/envelopes/{id}/void`, `POST /api/v1/envelopes/{id}/remind`, `POST /api/v1/envelopes/{id}/clone`
   - `POST /api/v1/envelopes/{id}/signers/{signerId}/delegate`, `POST /api/v1/envelopes/{id}/signers/{signerId}/request-correction`
   - `GET /api/v1/portal/{magicToken}`, `POST /api/v1/portal/{magicToken}/send-otp` *(CHỈ trả `maskedDestination` + `expiresAt`, CẤM trả `otp`!)*, `POST /api/v1/portal/{magicToken}/sign`, `POST /api/v1/portal/{magicToken}/reject`
4. **12 Master Data CRUD + Pagination + Export APIs (`/api/v1/masters/{resource}`):**
   - Chuẩn chung `GET` (search + filter + page/pageSize) / `POST` / `PUT` / `DELETE` cho `ca-providers`, `contacts`, `doc-templates`, `workflow-templates`, `stamps`, `tsa-servers`, `reason-codes`, `notify-templates`, `api-clients`, `service-plans`.
   - `GET /api/v1/webhooks/events`, `POST /api/v1/webhooks/events/{id}/retry`, `GET /api/v1/billing/usage`
5. **Reports & Export Engine (`/api/v1/reports/*`, `/api/v1/export/*`):**
   - `GET /api/v1/reports/{sla-tat | certs-expiry | signing-volume | billing-revenue | exceptions-pareto | verification-audit | legal-readiness | webhook-health}`
   - `GET /api/v1/export/report/{key}.xlsx` & `.pdf` (sinh bằng **`PdfSharpCore`**), `GET /api/v1/export/envelopes/{id}/signed-document`, `GET /api/v1/export/envelopes/{id}/certificate.pdf`

---

### 6.3 Kiến trúc Pure React SPA Mục tiêu (`clientapp/src/`)

Xóa bỏ 100% thư mục `Views/` (9 `.cshtml`), xóa 6 MVC controller trong `Controllers/Controllers.cs` (chỉ giữ fallback route `index.html` ở `Program.cs`), gỡ package `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` và `QuestPDF`. Chia tách `App.jsx` 864 dòng thành cấu trúc SPA mô-đun:

- `components/`: `AppShell.jsx` (Sidebar phân nhóm 4 cụm: *Tổng quan*, *Trình ký & Xác thực*, *Danh mục Master Data*, *Báo cáo BI & Tích hợp*; Header luôn gắn `Xuất Excel (.xlsx)` + `In / Tải PDF`), `DataTable.jsx` (bắt buộc hỗ trợ tìm kiếm, lọc, phân trang `15/25/50`, nút Export ngay trên bảng), `PdfSignaturePlacer.jsx`, `WorkflowStepper.jsx`, `Drawer.jsx`, `Modal.jsx`.
- `pages/` (Giao diện nghiệp vụ chính): `DashboardPage.jsx`, `EnvelopesPage.jsx`, `EnvelopeEditorPage.jsx`, `PublicSignPortalPage.jsx`, `QuickSignPage.jsx`, `VerifyPage.jsx`, `SignLogsPage.jsx`, `ReportsHubPage.jsx`.
- `pages/masters/` (12 trang Master Data đầy đủ cột 1:1): `OrgsMasterPage.jsx`, `CertificatesMasterPage.jsx`, `CaProvidersMasterPage.jsx`, `SignerContactsMasterPage.jsx`, `DocumentTemplatesMasterPage.jsx`, `WorkflowTemplatesMasterPage.jsx`, `SignatureStampsMasterPage.jsx`, `TsaServersMasterPage.jsx`, `ReasonCodesMasterPage.jsx`, `NotifyTemplatesMasterPage.jsx`, `ApiClientsWebhookPage.jsx`, `PlansAndQuotasPage.jsx`.

---

### 6.4 Kế hoạch Thực thi 3 Wave (Actionable Execution Roadmap)

| Wave | Mục tiêu trọng tâm | Danh sách đầu việc cụ thể & Tiêu chí Nghiệm thu (DoD) |
|---|---|---|
| **WAVE 1: Vá Bảo mật Chí mạng, Thuần React SPA & Lõi Ký XAdES-BES/PAdES** *(Thực thi ngay)* | Đóng toàn bộ lỗ hổng Critical, xóa sạch Razor/SkiaSharp, lên chuẩn `PdfSharpCore`, nâng cấp mật mã thật | 1. **Bảo mật OTP & Private Key:** Mã hóa `Certificate.EncryptedPrivateKey` bằng `AES-256-GCM`; chuyển `OtpCode` sang `OtpHash` (`HMAC-SHA256`), **xóa hoàn toàn trường `otp` khỏi JSON response của `SendSignerOtp`** & Flash UI; thêm `FailedOtpAttempts` khóa 15 phút sau 5 lần sai; sửa bug xoay vòng OTP mới khi chuyển bước.<br>2. **Sửa logic Verify & Gắn RBAC:** `VerifyAsync` phải trả `INVALID` nếu CTS `Revoked`/`Expired` không có TSA hợp lệ trước mốc thu hồi; gắn `[Authorize]` + 7 RBAC roles lên toàn bộ API `/api/v1/*`, `/api/v2/*`.<br>3. **100% React SPA & Chống OOM Render 512MB:** Xóa toàn bộ 9 file `.cshtml`, xóa `Legacy/Cert/Sign/Verify/OrgController`; thay `QuestPDF` bằng **`PdfSharpCore`** (font `DejaVu Sans`); cấu hình `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`).<br>4. **Ký & Verify XML/PDF thật:** Triển khai `POST /api/v2/sign/xml-xades` (`SignedXml` + `XAdES-BES` chuẩn TT32/2025 `PBan 2.1.0`) phục vụ `QinvoiceLite`/`MiniTVAN` và upload `.xml`/`.pdf` trên trang `/verify`.<br>5. **Master Data cốt lõi & Phân trang:** Đưa `OrgsMasterPage` sang React SPA, thêm phân trang `15/25/50` + tìm kiếm cho `Envelopes`, `Certificates`, `SignLogs`, bổ sung `CaProviders`, `SignerContacts`, `ReasonCodes`. |
| **WAVE 2: Động cơ Luồng Trình ký Đa chiều, Ký Đối tác Ngoài & Webhook Hub** | Đạt chuẩn MISA WeSign / DocuSign cho hợp đồng B2B/B2C đa bên | 1. **Multi-Mode Workflow Engine:** Mở khóa trạng thái `Draft`, hỗ trợ định tuyến `Sequential`, `Parallel`, `Hybrid`, nhóm ký `AnyOneOf`, vai trò `Approver/Signer/Seal/CC`, `PdfSignaturePlacer` kéo-thả khung chữ ký.<br>2. **Đầy đủ Ngoại lệ Vận hành:** Thu hồi hồ sơ (`Void`), Ủy quyền (`Delegate`), Trả lại chỉnh sửa (`CorrectionRequested` + `Version 2`), Nhập lý do từ chối từ `ReasonCodes`, Nhân bản (`Clone`), Nhắc ký tự động.<br>3. **Public Sign Portal (`/sign-portal/{token}`):** Tích hợp Adapter **Remote Signing CSC v2** (VNPT SmartCA / Viettel MySign / FPT.CA), **WebSocket USB Token Agent**, và **eKYC OTP** cho đối tác ngoài.<br>4. **6 Master Data tiếp theo:** `DocumentTemplates`, `WorkflowTemplates`, `SignatureStamps`, `NotificationTemplates`, `TsaServers`, `ApiClients & Webhooks`.<br>5. **Webhook Outbox + HMAC + DLQ:** Đẩy trạng thái thời gian thực sang `MiniShowroom`, `MiniDMS`, `DropshipOpsVN`, `MiniAccounting`. |
| **WAVE 3: Thương mại hóa SaaS, PAdES-LTV & Hệ thống 8 Báo cáo BI** | Sẵn sàng thương mại hóa đa Tenant & Kiểm toán Pháp lý VN 2026 | 1. **Quota & Billing Engine:** Triển khai `ServicePlans`, `TenantSubscriptions`, `BillingLedgers`; tự động đếm & chặn vượt quota (`HTTP 402`), chốt cước hàng tháng tự động xuất hóa đơn qua `QinvoiceLite`.<br>2. **RFC 3161 TSA + OCSP/CRL LTV:** Nhúng dấu thời gian TSA + PDF `DSS` vào mọi hợp đồng hoàn tất để xác thực dài hạn 10+ năm trên Adobe Acrobat/eTax.<br>3. **Verification QR & Audit Package:** Gắn mã QR trên chữ ký PDF & `Audit Certificate PDF` trỏ thẳng về trang xác thực công khai.<br>4. **Full 8 Báo cáo Quản trị BI (`ReportsHubPage`):** Hoàn thiện R1–R8 (SLA TAT, Dự báo hết hạn CA, Sản lượng & Chi phí OTP/TSA, Doanh thu MRR/Overage, Pareto từ chối, Audit xác thực, Tuân thủ Luật GDĐT 2023, Webhook Health) kèm Export Excel/PDF động. |

---

> **Tổng kết:** Hiện tại `MiniSign` mới ở giai đoạn **POC ký số RSA đơn giản (`2.6 / 10`)** với **5 Entity**, **22 API endpoints**, **6 trang React SPA** (cùng **9 file `.cshtml` tồn đọng**) và tồn tại các lỗ hổng bảo mật nghiêm trọng (trả plaintext OTP qua API response, lưu private key dạng rõ, không kiểm tra thu hồi khi verify, thiếu XAdES-BES/PAdES thật). Thực thi đầy đủ lộ trình **Wave 1 → Wave 2 → Wave 3** sẽ nâng cấp `MiniSign` thành **VinaSign Enterprise PKI & Trust Hub**, đáp ứng trọn vẹn tiêu chuẩn SaaS doanh nghiệp và hành lang pháp lý Giao dịch điện tử Việt Nam 2026.
