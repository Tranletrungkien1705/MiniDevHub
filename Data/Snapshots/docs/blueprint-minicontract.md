# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN (ULTRA-DEEP BUSINESS BLUEPRINT) — `MiniContract`

> **Đối tượng hệ thống:** `MiniContract` — Nền tảng Quản lý Vòng đời Hợp đồng Điện tử Doanh nghiệp, Ký số Đa bên (USB Token / Server HSM / Remote CA / eKYC-OTP) & Xử lý Lô Hợp đồng Quy mô lớn  
> **Mã nguồn hiện hữu:** `D:\VinaCore\_labs\MiniContract` (ASP.NET Core 8 + EF Core SQLite/PostgreSQL + React Vite SPA)  
> **Hệ thống tham chiếu gốc:** `2020.6.QContract`  
> **Kiến trúc mục tiêu:** 100% Pure React SPA (`clientapp/` → `wwwroot/`) + .NET 8 REST API, không HTML tĩnh / không Razor UI / không `<iframe>` nhúng nghiệp vụ, tuân thủ pháp luật Giao dịch Điện tử Việt Nam 2026.

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN SÂU (CURRENT STATE & BRUTAL DIAGNOSIS)

### 1.1. Kiểm kê định lượng chính xác từ mã nguồn hiện tại

Qua đọc trực tiếp toàn bộ `Models/`, `Data/`, `Controllers/`, `Services/`, `Views/`, `wwwroot/` và `clientapp/src/` của `MiniContract`, các con số thực tế đang vận hành như sau:

| Hạng mục kiểm kê | Số lượng thực tế | Chi tiết đối chiếu trong mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`DbSet<>` & Entity Classes)** | **87** | 87 `DbSet<>` trải trên 8 file `Data/AppDbContext*.cs`, tương ứng 87 class entity trong 8 file `Models/*.cs` (gồm 37 entity lõi ở `Entities.cs`, 3 ở `EnterpriseClosureEntities.cs`, 1 ở `MasterCatalogEntities.cs`, 13 ở `TurboBEntities.cs`, 10 ở `TurboBWave2Entities.cs`, 8 ở `TurboBWave3Entities.cs`, 6 ở `TurboBWave4Entities.cs`, 9 ở `TurboBWave5Entities.cs`) + 5 `enum` (`ContractStatus`, `EffStatus`, `ChannelKind`, `PartyRole`, `SignMethod`). |
| **API v1 REST Endpoints** | **362** (+4 Minimal API) | `ApiV1Controller.cs` (106 route), `ApiV1EnterpriseClosureController.cs` (13), `ApiV1ExportController.cs` (4), `ApiV1TurboBController.cs` (38), `ApiV1TurboBWave2Controller.cs` (53), `ApiV1TurboBWave3Controller.cs` (41), `ApiV1TurboBWave4Controller.cs` (29), `ApiV1TurboBWave5Controller.cs` (27), `MasterCatalogController.cs` (51) + 4 route Minimal API trong `Program.cs` (`/healthz`, `/api/orgs/register`, `/api/contracts`, `/api/import/contracts`). |
| **Route MVC / Razor Legacy còn tồn đọng** | **801** | Tồn tại song song qua `ContractController`, `ContractTypeController`, `CustomerController`, `EnterpriseClosureController`, `ESignController`, `HomeController`, `OrgController`, `ProductController`, `TempContractController`, `UserController`, `TurboBControllers` → `TurboBWave5Controllers`. |
| **Màn hình React SPA (`clientapp/src/pages/*.jsx`)** | **18** | 18 component trang React định tuyến trong `App.jsx` (kèm `GenericModulePage.jsx` gánh 24 bảng `CATALOG_REGISTRY`, `ReportsHubPage.jsx` gánh 14 mục `REPORTS_CATALOG`, `ScreensLauncherPage.jsx` trỏ ra 110 trang tĩnh). |
| **File Razor View (`.cshtml`) còn sót** | **142** | Nằm tại `Views/**/*.cshtml`, vẫn được `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` biên dịch và được React trỏ sang (`/ESign/CustomerSign`, `/ESign/Success`). |
| **File HTML tĩnh (`.html`) còn sót** | **110** | Nằm tại `wwwroot/screens/**/*.html`, vẫn được `ScreensLauncherPage.jsx` gắn nút `Mở màn 1:1 ↗`. |
| **Tệp dữ liệu Seed** | **8** (`132` lệnh Add/AddRange) | `Seeder.cs`, `EnterpriseClosureSeeder.cs`, `MasterCatalogSeeder.cs`, `TurboBSeeder.cs` → `TurboBWave5Seeder.cs`. |

#### Danh mục 18 trang React SPA hiện có (`clientapp/src/pages/`)
1. `DashboardPage.jsx` (`/`) — KPI tổng quan, bar chart, donut chart, hộp thư chờ ký, hạn mức license.
2. `ContractsPage.jsx` (`/contracts`) — Danh sách HĐ, lọc, modal lập/sửa HĐ đa bên, modal chi tiết 5 tab (Thông tin, Kiểm tra & Quyền, Ô ký PDF, Lịch sử gửi, Bản in).
3. `CreateMultiPage.jsx` (`/contracts/create-multi`) — Tạo hợp đồng hàng loạt theo lưới.
4. `SignMultiPage.jsx` (`/contracts/sign-multi`) — Chọn nhiều HĐ để gửi/ký số hàng loạt.
5. `ContractPartiesPage.jsx` (`/contract-parties`) — Quản lý bên tham gia & người ký.
6. `TempContractsPage.jsx` (`/temp-contracts`) — Quản lý mẫu hợp đồng & nút `Dùng mẫu tạo HĐ`.
7. `PdfTemplatesPage.jsx` (`/pdf-templates`) — Mẫu chữ ký, tham số hợp đồng, bảng tọa độ ô ký.
8. `ESignPortalPage.jsx` (`/esign-portal`) — Cổng ký đối tác (nhập token, OTP/QR, thông báo).
9. `DocumentVaultPage.jsx` (`/document-vault`) — Kho lưu trữ tài liệu theo thư mục ảo.
10. `ESignWorkbenchPage.jsx` (`/esign-workbench`) — Kiểm thử chứng thư số, tiến trình ký hàng đợi, health snapshot.
11. `CustomersPage.jsx` (`/customers`) — Quản lý khách hàng/đối tác.
12. `ProductsPage.jsx` (`/products`) — Quản lý hàng hóa/dịch vụ & BOM.
13. `OrgAndUsersPage.jsx` (`/org-branches`) — Đơn vị, chi nhánh (`Mst_NNT`), cấu hình CKS & tạo Org tenant.
14. `SystemAccessPage.jsx` (`/system-ops`) — Kênh gửi, nhóm quyền, ma trận thông báo, license & đổi mật khẩu.
15. `SurveysAndContentPage.jsx` (`/surveys`) — Khảo sát đại lý, xem trước mẫu email, form liên hệ.
16. `ReportsHubPage.jsx` (`/reports`) — Trung tâm 14 "báo cáo".
17. `ScreensLauncherPage.jsx` (`/screens-1-1`) — Bảng liệt kê và mở 110 file HTML tĩnh.
18. `GenericModulePage.jsx` (`/catalog/:moduleId`) — Render CRUD chung cho 24 cấu hình trong `CATALOG_REGISTRY`.

---

### 1.2. Điểm trưởng thành nghiệp vụ (Business Maturity Score): **3.8 / 10**

| Trụ cột đánh giá | Điểm / 10 | Lý do chấm điểm từ bằng chứng mã nguồn |
|---|---:|---|
| 1. Mô hình dữ liệu & Validation nhập liệu | **6.0 / 10** | Có tới 87 bảng EF Core port tên trường từ hệ cũ, đã vá kiểm tra phụ lục (`ValidateAnnexRefAsync`), trùng số HĐ, kiểm tra SĐT/Zalo theo kênh, `ExpectedFileVersion`, thứ tự ký `FlagCheckOrderSign`. Tuy nhiên thiếu các bảng cốt lõi: phê duyệt nhiều cấp, thanh toán/lịch nghiệm thu, thu hồi/từ chối, chứng thực CeCA, nhật ký bất biến hash chain. |
| 2. Độ tin cậy mật mã & Ký số pháp lý | **1.5 / 10** | `SignatureService` tạo khóa RSA tự ký tạm trong RAM mỗi lần khởi động (`Lazy<X509Certificate2>`), chỉ ký XML 4 thẻ thay vì hash tệp PDF thật (PAdES), không có TSA timestamp, không kiểm tra OCSP/CRL, `SubmitCustomerSignAsync` thậm chí tạo `ContractSignature` với `SignatureValue = null`. |
| 3. Luồng phê duyệt & Xử lý ngoại lệ | **2.5 / 10** | Chỉ có 5 trạng thái tuyến tính (`Draft`, `Sent`, `PartiallySigned`, `Completed`, `Cancelled`). `ContractChecker` thêm/xóa được nhưng **chết hoàn toàn** (không có API duyệt/từ chối và không chặn `SendAsync`/`SignPartyInternalAsync`). Thiếu `Declined`, `Expired`, `RevisionRequested`, `Voided/Replaced`, `Liquidated`. |
| 4. Bảo mật, Xác thực & Phân quyền RBAC | **1.0 / 10** | `Program.cs` không gọi `UseAuthentication`/`UseAuthorization`, 0 controller có `[Authorize]`. `App.jsx` cho phép bấm chọn bất kỳ `SysUser` nào lưu vào `localStorage` không cần mật khẩu; `SysAccess` chỉ là bảng CRUD trang trí. OTP bị trả plaintext thẳng ra UI/HTTP. |
| 5. Kênh gửi & Tính thực chất tích hợp | **2.0 / 10** | Không có bất kỳ `SmtpClient` hay `HttpClient` nào gọi SMTP/SMS/Zalo ZNS thật (`SendAsync`, `Resend`, `GeneratePartyOtpAsync` chỉ insert dòng log). `RunDiagnosticTestAsync` và `InspectCert` hardcode trả `Success = true`. `InvoiceLicense` không hề bị kiểm tra hay trừ hạn mức khi phát hành HĐ. |
| 6. Hệ thống Master Data & Báo cáo BI | **4.5 / 10** | Đã có 24 mục trong `CATALOG_REGISTRY` nhưng thiếu ~11 master quan trọng (`Mst_CTSRemoteSupplier`, `Mst_CurrencyEx`, `Mst_Department`, `Mst_PaymentMethods`, `Mst_Sys_Config`, `Mst_ApprovalMatrix`...). 14 "báo cáo" trong `REPORTS_CATALOG` thực chất chỉ là dump GET bảng CRUD và nút Excel/PDF bị lỗi gọi nhầm `contracts.xlsx`/`contracts.pdf` cho mọi báo cáo. |
| 7. Độ thuần React SPA & Hiệu năng Cloud | **3.5 / 10** | Vẫn tồn đọng 110 `.html` + 142 `.cshtml`, nhiều link React trỏ thẳng sang Razor/HTML; `Pager` thiếu chọn `15/25/50`; 12/18 trang thiếu nút xuất Excel/PDF; còn tiền tố CSS/comment shell cũ trong `App.jsx`/`styles.css` và mã lỗi cũ `ErridQContract` trong service; dùng `QuestPDF` (SkiaSharp native) chưa tối ưu triệt để cho Render 512MB. |

---

### 1.3. Chẩn đoán tàn khốc: Vì sao nghiệp vụ hiện tại còn quá mỏng? (Brutal Diagnosis)

1. **Nghiệp vụ Ký số là "vỏ rỗng" về mặt pháp lý (No Real Cryptographic Binding):**
   - Trong `Services/SignatureService.cs`, `SignatureService` khởi tạo một cặp khóa RSA-2048 tự ký **nằm trên RAM (`_cert`)**. Mỗi khi container Render ngủ đông hoặc deploy lại, khóa cũ biến mất, khiến `Verify()` **luôn trả `false`** đối với toàn bộ hợp đồng đã ký trước đó.
   - `SignContract()` chỉ ký lên chuỗi XML giả `<Contract><Id>..</Id><Title>..</Title><Body>..</Body><Signer>..</Signer></Contract>` chứ **không tính SHA-256 của tệp PDF hợp đồng**, không nhúng chữ ký PAdES vào PDF, không gắn dấu thời gian TSA (RFC 3161), và không lưu chứng thư số công cộng X.509 dạng PEM/DER để hậu kiểm độc lập.
   - `ContractController.Pdf(int id)` sinh PDF tóm tắt bằng QuestPDF, hoàn toàn phớt lờ tọa độ `ContractElement` (`ElementX`, `ElementY`, `PageIdx`, `ElementImageSpec`) và phớt lờ nội dung trộn biến từ `ContractPdfMultiRow`/`TempContract`. Thêm vào đó, `ContractService.cs:1331` tự gán `ContractFilePath = "/Contract/PdfByCode/{code}"` nhưng route `/Contract/PdfByCode/{code}` **không hề tồn tại** trong `ContractController` → đường dẫn mặc định bị lỗi 404.

2. **Lỗi "Split-Brain OTP" & Lộ mã OTP dạng văn bản thuần (Critical Security Flaw):**
   - Hệ thống đang tồn tại **2 luồng OTP tách rời nhau không tương thích**: `ContractService.SignPartyInternalAsync()` gọi `OtpService` (lưu `Dictionary<int, ...>` trong RAM theo `partyId`), trong khi `TurboBWave3Service.GeneratePartyOtpAsync()` & `SubmitCustomerSignAsync()` dùng bảng `ContractVerifyOtps` trong CSDL (lưu mã hex theo `ContractCode`). Nếu tạo OTP trên `ESignPortalPage` rồi quay sang ký ở `ContractsPage` hoặc `SignMultiPage` sẽ báo sai OTP.
   - Cả `ApiV1Controller`, `ESignController.SendOTP` và `TurboBWave3Service` đều **trả thẳng mã OTP gốc về cho trình duyệt/người lập hợp đồng** (và lưu plaintext vào `ContractSendHists.Remark` / `ContractVerifyOtps.OtpCode`). Bất kỳ nhân viên nội bộ nào cũng đọc được OTP của đối tác để giả mạo ký thay.

3. **Quy trình Kiểm duyệt Nội bộ (`ContractChecker`) là chức năng "chết":**
   - `ContractsPage.jsx` tab *Kiểm tra & Quyền* cho phép thêm/xóa `ContractChecker` (`FlagChecker`, `FlagSeq`, `FlagCheck`), nhưng **không tồn tại bất kỳ API hay nút nào để Checker bấm Duyệt / Từ chối / Yêu cầu chỉnh sửa**.
   - Quan trọng hơn: `SendAsync()`, `SignPartyInternalAsync()`, `ApprovedAndSignAsync()` **không hề kiểm tra xem các `ContractChecker` bắt buộc đã `FlagCheck == true` chưa**. Nhân viên kinh doanh có thể gắn 3 bước kiểm soát pháp chế/tài chính cho có rồi bấm `Gửi ký` ngay lập tức mà bỏ qua toàn bộ kiểm duyệt.

4. **Thiếu hụt nghiêm trọng Máy trạng thái & Xử lý ngoại lệ thực tế:**
   - Trạng thái hiện tại chỉ có `Draft (0) → Sent (1) → PartiallySigned (2) → Completed (3)` hoặc `Cancelled (4)`.
   - **Không có cơ chế Đối tác Từ chối ký (`Declined`)**: Đối tác vào cổng ký không có nút *Từ chối ký & nêu lý do*, không có luồng trả hồ sơ về `RevisionRequested` để sửa và phát hành phiên bản mới (`v2.0`).
   - **Không có SLA & Hết hạn ký (`Expired`)**: Hợp đồng gửi đi 6 tháng không ai ký vẫn treo mãi ở `Sent` / `PartiallySigned`, không có lịch nhắc tự động (T+24h/48h/72h) hay tự đóng quá hạn.
   - **Không có Thay thế / Hủy bỏ hợp đồng đã hoàn tất (`Voided/Replaced`)** và **Thanh lý đối trừ công nợ (`Liquidated`)**: `FinishContractAsync` mới chỉ ghi nhận lý do + đường dẫn chuỗi mà không khóa vòng đời tài chính, không bắt buộc ký biên bản thanh lý hai bên khi chấm dứt trước hạn.

5. **Phân quyền RBAC, Đa Tenant & Hạn mức License hoàn toàn không được thực thi:**
   - `Program.cs` không cấu hình Authentication/Authorization; 100% API `api/v1/*` mở toang không token/cookie phiên đăng nhập. Modal chuyển user ở `App.jsx` chỉ ghi JSON vào `localStorage`, không kiểm tra mật khẩu, không giới hạn quyền theo `SysAccess`.
   - Bảng `InvoiceLicense` (`TotalQtyIssued`, `TotalQtyUsed`, `QtyRemain`, `EndDate`) hoàn toàn **bị bỏ quên** trong `CreateAsync`, `SendAsync`, `CreateMultiAsync` — tổ chức hết hạn mức hoặc hết hạn gói vẫn tạo và phát hành hợp đồng không giới hạn.

6. **Đứt gãy liên kết Thương mại – Tài chính – Hệ sinh thái & Tiến trình giả lập:**
   - `OrdOrderPO` (Đơn hàng đại lý), `ValPaymented`/`ValRemain`, `Product` không liên thông tạo hợp đồng, không có lịch thanh toán theo mốc (`Milestone`) và không phát hành sang `QinvoiceLite` (Hóa đơn điện tử TT78).
   - `ESignWorkbenchPage` (`SignTest` & `FrmProsessing`) là mô phỏng thủ công: người dùng gõ tay `progressPercent` để tạo job, còn `RunDiagnosticTestAsync` luôn hardcode `Success = true`.
   - `CreateMulti` và `SignMulti` xử lý đồng bộ trong 1 HTTP Request — nếu lô có 500–2.000 hợp đồng sẽ gặp timeout proxy Render (30–60s) hoặc tràn RAM 512MB.

7. **Vi phạm Kiến trúc Pure React SPA & Lỗi Báo cáo / Export:**
   - Còn nguyên **110 file HTML tĩnh** (`wwwroot/screens/`) và **142 file `.cshtml`** (`Views/`). `App.jsx`, `ContractsPage.jsx`, `ESignPortalPage.jsx`, `ScreensLauncherPage.jsx` vẫn trỏ liên kết ra các trang Razor/HTML cũ.
   - **12/18 trang React** thiếu nút `Xuất Excel (.xlsx)` & `In / Tải PDF`; `Pager` thiếu bộ chọn `15 / 25 / 50`; `ReportsHubPage` gắn cứng URL `contracts.xlsx`/`contracts.pdf` cho cả 14 báo cáo; `App.jsx` & `styles.css` còn tiền tố CSS shell cũ và `ContractService` còn mã lỗi `ErridQContract`.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END BUSINESS FLOWS & STATE MACHINES)

### 2.1. Máy trạng thái Vòng đời Hợp đồng Doanh nghiệp (11 Trạng thái chuẩn)

Thay thế mô hình 5 trạng thái thô sơ hiện tại bằng Máy trạng thái 2 tầng chặt chẽ: **Trạng thái Giao kết (ContractStatus: 0..10)** kết hợp **Trạng thái Thực hiện & Hậu ký (EffStatus: `NotStarted`, `Effective`, `Suspended`, `ExpiringSoon`, `Expired`, `Liquidated`, `TerminatedEarly`)**.

```mermaid
flowchart TD
    S0["Draft (0 - Soạn thảo)"] -->|"Gửi duyệt nội bộ"| S1["PendingReview (1 - Chờ duyệt nội bộ)"]
    S0 -->|"Loại HĐ miễn duyệt nội bộ"| S3["ApprovedToSend (3 - Sẵn sàng phát hành)"]
    S1 -->|"Checker yêu cầu sửa"| S2["RevisionRequested (2 - Yêu cầu chỉnh sửa)"]
    S2 -->|"Cập nhật & Gửi lại"| S1
    S1 -->|"Toàn bộ Checker/Approver đạt"| S3
    S3 -->|"Phát hành & Ký nội bộ trước nếu có"| S4["Sent (4 - Đã gửi đối tác)"]
    S4 -->|"Ít nhất 1 bên ký / còn bên chưa ký"| S5["PartiallySigned (5 - Đang ký dở)"]
    S4 -->|"1 bên duy nhất ký xong"| S6["Completed (6 - Hoàn tất giao kết)"]
    S5 -->|"Bên cuối cùng ký xong + CeCA"| S6
    S4 -->|"Đối tác bấm Từ chối ký"| S7["Declined (7 - Đối tác từ chối)"]
    S5 -->|"Đối tác bấm Từ chối ký"| S7
    S7 -->|"Mở bản sửa đổi v+1 (Clone/Revise)"| S0
    S4 -->|"Quá hạn SignDeadlineAt"| S8["Expired (8 - Quá hạn ký)"]
    S5 -->|"Quá hạn SignDeadlineAt"| S8
    S0 -->|"Hủy bỏ"| S9["Cancelled (9 - Đã hủy trước hoàn tất)"]
    S1 -->|"Hủy bỏ"| S9
    S4 -->|"Thu hồi / Hủy trước khi đủ chữ ký"| S9
    S5 -->|"Thu hồi / Hủy trước khi đủ chữ ký"| S9
    S6 -->|"Ký Biên bản Thanh lý / Chấm dứt"| S10["Liquidated (10 - Đã thanh lý / Đóng vòng đời)"]
    S6 -->|"Lập HĐ thay thế / Hủy tương thuận"| S10
```

#### Quy tắc chuyển trạng thái bất biến (State Transition Guards)
1. **Khóa sửa nội dung (`Immutability Lock`)**: Ngay khi rời `Draft` hoặc `RevisionRequested`, toàn bộ `Title`, `Body`, `Value`, `Parties`, `Elements` và `PdfHashSha256` bị **đóng băng tuyệt đối**. Mọi chỉnh sửa sau khi gửi đều phải chuyển qua `RevisionRequested` (nếu chưa có chữ ký số nào) hoặc `Cancel/Decline → Create Revision v(N+1)` (nếu đã có ít nhất 1 chữ ký số) để bảo toàn giá trị chứng cứ.
2. **Kiểm tra Hạn mức License (`Quota Reservation`)**: Chuyển sang `Sent` bắt buộc trừ/giữ 1 slot trong `InvoiceLicense` còn hiệu lực (`LicStatus == ACTIVE && Now <= EndDate && QtyRemain >= 1`). Nếu hủy ở `Sent`/`PartiallySigned` chưa hoàn tất thì hoàn lại hoặc hạch toán vào `TotalQtyCancel` theo chính sách gói.
3. **Khóa Thanh lý (`Liquidation Lock`)**: Từ `Completed` không được phép `Cancelled` trực tiếp; muốn kết thúc phải lập **Biên bản Thanh lý / Chấm dứt có chữ ký xác nhận** (hoặc đính kèm phụ lục thanh lý đã ký) và đối soát `ValRemain == 0` (hoặc ghi nhận công nợ cắt giảm).

---

### 2.2. Các luồng nghiệp vụ vận hành chi tiết hằng ngày (End-to-End Flows)

#### Luồng A: Khởi tạo, Trộn mẫu & Kiểm duyệt Nội bộ (Authoring & Internal Review)
1. **Khởi tạo đa nguồn:** Tạo mới thủ công, nhân bản (`Copy`), dùng từ `TempContract` (tự động kế thừa cả `TempContractParty`, `TempContractUser`, `TempContractElement` và **`TempContractChecker` mặc định**), sinh từ `OrdOrderPO` (đơn hàng PO đã duyệt), hoặc nhận qua API tích hợp (`MiniDMS`, `MyBond`, `MiniERP`).
2. **Trộn tham số & Sinh PDF gốc chuẩn (`Render & Freeze PDF`):**
   - Hệ thống tự lấy số hợp đồng theo quy tắc sinh số nguyên tử (`SeqContractNo` dùng `DB transaction/row-lock` chống trùng số khi tạo đồng thời).
   - Điền tham số động (`{{ContractNo}}`, `{{CustomerName}}`, `{{TaxCode}}`, `{{TotalAmountWords}}`, bảng sản phẩm `ContractLineItem`...) vào `TContractBody` hoặc file PDF mẫu, kết xuất PDF thông qua **PdfSharpCore** (pure managed C#, 0MB native memory), tính **`SourcePdfSha256`**.
3. **Định vị ô ký trực quan trên PDF Canvas:** React PDF Canvas cho phép kéo-thả tọa độ `(PageIdx, X, Y, W, H)` cho từng `PartyCode` (`DIGITAL` / `ELECTRONIC` / `SHORT` / `TEXT` / `DATE`), tự động suy ra vùng ký khi trộn PDF.
4. **Cổng Kiểm duyệt Nội bộ (`Approval Matrix`):**
   - Dựa vào `Mst_ApprovalMatrix` (loại HĐ + ngưỡng giá trị `Value` + phòng ban), tự động gán chuỗi `ContractChecker` (`Pháp chế` → `Kế toán trưởng` → `Giám đốc`).
   - Hỗ trợ **Kiểm tra tuần tự (`FlagSeq = true`)** hoặc **Song song (`FlagSeq = false`)** và **Ủy quyền khi vắng mặt (`Delegation`)**.
   - Checker có 3 hành động thực: **Duyệt (`ACCEPT`)** (ghi nhận chữ ký/dấu kiểm tra + timestamp), **Trả về sửa (`RETURN_REVISION`)** (bắt buộc nhập ghi chú trường sai → đẩy HĐ về `RevisionRequested`), hoặc **Từ chối (`REJECT`)**.

#### Luồng B: Phát hành Đa kênh Thực & Xác thực Danh tính Đối tác
1. **Điều phối kênh gửi thật (`Notification Dispatcher Outbox`):**
   - Ghi nhận vào hàng đợi `OutboxMessage` (không gửi đồng bộ trong HTTP thread), worker đọc cấu hình `ChannelEmailConfig` (SMTP/API), `ChannelSmsConfig` (Brandname Gateway), `ChannelZaloConfig` (Zalo OA ZNS v2 + RefreshToken tự động).
   - Lưu trạng thái giao nhận thực tế (`QUEUED` → `SENT` → `DELIVERED` / `BOUNCED` / `FAILED`) kèm `ProviderMessageId` và webhook callback vào `ContractSendHist`.
2. **Cấp quyền phiên ký bảo mật cao (`Zero-Trust Signing Session`):**
   - Không dùng `UserToken` ngắn đoán được (`TK-1-2`); sinh `SessionToken` 256-bit ngẫu nhiên + thời hạn (`SignDeadlineAt`).
   - Nếu `FlagSysGenAccessKey = true`: lưu **Hash (`PBKDF2/SHA256`) của AccessKey** và gửi mã truy cập qua kênh tách biệt với link ký.
3. **eKYC & Xác thực đa yếu tố trước khi ký (`SignGate`):**
   - Đối với cá nhân ký bằng `ELECTRONIC`/`OTP`: Tùy cấu hình `Mst_ContractType`/`Mst_Sys_Config`, bắt buộc chụp CCCD gắn chip + đối chiếu khuôn mặt / xác thực VNeID (Nghị định 69/2024/NĐ-CP) trước khi mở khóa nút sinh OTP.
   - **Hợp nhất 1 OTP Engine duy nhất:** Lưu `OtpHash = SHA256(Otp + Salt)` trong bảng `ContractVerifyOtps`, TTL 120–300 giây, giới hạn tối đa 5 lần thử sai và rate-limit 3 lần gửi/15 phút. **Tuyệt đối không trả OTP plaintext về API hay UI nội bộ**; gửi thẳng qua kênh OTP đã cấu hình (`Email`/`SMS`/`Zalo ZNS`).

#### Luồng C: Ký số Hợp chuẩn Pháp lý (PAdES / USB Token / Server HSM / Remote CA) & Chứng thực CeCA
1. **Kiểm tra điều kiện tiên quyết (`Pre-Sign Gate`):**
   - Kiểm tra `FlagCheckOrderSign` (đúng lượt ký), `FlagCreatePartnerSignFirst` (bên đối tác/bên tạo ký trước), `ExpectedFileVersion` & `ExpectedPdfSha256` (chống ký trên bản file cũ), kiểm tra `ContractCheckers` đã duyệt 100%, và kiểm tra hiệu lực chứng thư số (CA chưa hết hạn, kiểm tra **OCSP/CRL** không nằm trong danh sách thu hồi).
2. **4 phương thức ký chuẩn hóa trên PDF thật:**
   - **USB Token (PKCS#11 Local Bridge / WebSocket Signer):** Server tính `Hash(PDF ByteRange)` gửi xuống Browser → Browser gọi Local Signer ký bằng Private Key trong USB Token → Server nhúng chữ ký CMS/PKCS#7 vào PDF (PAdES-B/T/LT).
   - **Server HSM / Cloud PFX:** Nạp chứng thư `.pfx/.p12` được mã hóa (AES-256-GCM với key từ Vault/Env) hoặc HSM API, ký hash PDF trên server.
   - **Remote Signing CA (VNPT SmartCA, Viettel MySign, MISA eSign, FPT.eSign):** Gọi REST API của `Mst_CTSRemoteSupplier` → tạo giao dịch ký (`sad/hash`) → đẩy thông báo xác nhận lên App di động người ký → poll/callback nhận chữ ký số → nhúng PAdES vào PDF.
   - **Ký Điện tử + OTP/eKYC:** Ghi nhận chữ ký hình ảnh/chữ ký viết tay vẽ trên Canvas, ảnh bằng chứng eKYC + OTP Verified Timestamp + IP + Device Fingerprint, sau đó dùng **Chứng thư số tổ chức niêm phong (Organization Seal)** đóng gói toàn vẹn tệp PDF.
3. **Đóng dấu thời gian (RFC 3161 TSA) & Chứng thực CeCA Bộ Công Thương:**
   - Ngay khi bên cuối cùng ký (`Status = Completed`): gắn dấu thời gian TSA vào PDF, tính `FinalSignedPdfSha256`, phát hành **Chứng nhận Hoàn tất Ký số (Audit Certificate Page)** đính kèm cuối PDF.
   - Nếu loại hợp đồng có cờ `FlagRequireCeCA = true`: đẩy gói dữ liệu/hash sang Trục Chứng thực HĐĐT Bộ Công Thương (`Mst_CeCAProvider`), nhận mã chứng thực `CeCACode` + `CeCATimestamp` + mã QR tra cứu công khai.

#### Luồng D: Xử lý Lô Quy mô lớn (Async Bulk Create & Bulk Sign Queue)
- Không xử lý vòng lặp đồng bộ trong HTTP POST như `CreateMultiAsync` / `SignMultiAsync` hiện tại.
- API `POST /api/v1/contracts/batches` chỉ validate sơ bộ → tạo `ContractBatchJob` (`PENDING`) → đẩy vào `Channel<BatchJobMessage>` (`BackgroundService` xử lý theo lô 20 HĐ/transaction, có checkpoint).
- Trình duyệt React (`CreateMultiPage` / `SignMultiPage` / `ESignWorkbenchPage`) theo dõi tiến độ thực qua **SSE / SignalR / Polling** theo `BatchGuid`, cho phép tải Excel kết quả chi tiết từng dòng lỗi/thành công và **Retry các dòng lỗi** (`RetryFailedItems`).

#### Luồng E: Xử lý Ngoại lệ, Hủy/Thu hồi, Phụ lục & Gia hạn/Thanh lý
1. **Từ chối ký (`Decline`):** Đối tác nhập lý do chuẩn hóa (`SAI_GIA_TRI`, `SAI_THONG_TIN_PHAP_LY`, `KHONG_DONG_Y_DIEU_KHOAN`, `KHAC`) + diễn giải. Hệ thống đóng phiên ký của tất cả bên còn lại, gửi cảnh báo ngay cho người lập & Checker, cho phép nút **"Tạo phiên bản sửa đổi (v+1)"** kế thừa dữ liệu cũ.
2. **Quá hạn ký (`SLA Expiration`):** Background job chạy mỗi 15 phút:
   - Nhắc nhở T-24h trước hạn `SignDeadlineAt` và T+24h/48h/72h sau khi gửi chưa ký (tối đa 3 lần nhắc theo cấu hình `Mst_ContractType`).
   - Quá `SignDeadlineAt` → tự động chuyển `Expired`, vô hiệu hóa link/OTP, thông báo các bên.
3. **Thay thế / Phụ lục / Gia hạn:**
   - **Phụ lục điều chỉnh (`FlagContractAnnex = true`):** Bắt buộc trỏ tới HĐ gốc `Completed`, kế thừa thông tin 2 bên, tự động cộng/trừ `DeltaValue` vào **Giá trị hợp đồng hiệu lực sau phụ lục (`NetEffectiveValue`)** (hiện tại `MiniContract` không có trường giá trị chênh lệch phụ lục).
   - **Cảnh báo hết hiệu lực (`EffDateEnd`):** Tự động cảnh báo trước 30/15/7 ngày trên Dashboard & Email; hỗ trợ luồng **1-click Tái tục (`Renew`)** tạo bản nháp kỳ mới hoặc **Thanh lý (`Liquidate`)** yêu cầu ký Biên bản thanh lý & chốt công nợ `ValRemain`.

#### Luồng F: Tích hợp Liên ứng dụng trong Hệ sinh thái
- **`MiniSSO` (OIDC / JWT):** Đăng nhập tập trung, ánh xạ `ACId` → `SysUser` & `OrgId` multi-tenant, loại bỏ hoàn toàn chuyển tài khoản giả bằng `localStorage`.
- **`QinvoiceLite` (Hóa đơn điện tử TT78):** Khi HĐ ở trạng thái `Completed` và phát sinh `ContractPaymentMilestone` được đánh dấu thanh toán/nghiệm thu → gọi webhook/API sang `QinvoiceLite` lập nháp hóa đơn GTGT lấy thông tin `<NMua>` (MST, tên, địa chỉ, email) và dòng hàng từ HĐ, nhận về `InvoiceNo`/`LookupCode` gắn ngược lại hồ sơ HĐ.
- **`MiniDMS` (Quản lý Đại lý / Bán hàng):** Đồng bộ hợp đồng nguyên tắc đại lý (`Dlr_Contract`), hạn mức tín dụng, tỷ lệ chiết khấu; khi HĐ nguyên tắc bị `Suspended`/`Expired`/`Liquidated` tự động gửi webhook khóa đặt hàng trên `MiniDMS`.
- **`MiniPay` / Kế toán:** Gắn link/QR VietQR thanh toán cho từng `ContractPaymentMilestone`, tự động gạch nợ `ValPaymented` và tính `ValRemain` khi nhận callback thanh toán.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 COLUMNS, CRUD, PAGINATION 15/25/50, EXCEL/PDF)

Mọi màn hình Master Data trong React SPA **bắt buộc** hiển thị trực tiếp trong Sidebar *Danh mục Master* (có ô lọc nhanh), cấu hình chuẩn phân trang **`15 / 25 / 50` dòng/trang**, bộ lọc đa điều kiện, CRUD thật xuống CSDL (PostgreSQL/SQLite), validation đầy đủ và 2 nút **`Xuất Excel (.xlsx)`** + **`In / Tải PDF`** ngay trên thanh công cụ màn hình.

### 3.1. Các màn hình Master Data ĐANG THIẾU HOÀN TOÀN (Cần bổ sung mới 1:1)

| STT | Mã Master / Tên màn hình | Nhóm nghiệp vụ | Bảng & Cột CSDL bắt buộc (1:1 & FK) |
|---:|---|---|---|
| 1 | `Mst_CTSRemoteSupplier` — Nhà cung cấp Remote Signing CA | Ký số & Chứng thực | `Id` (PK), `OrgId` (FK), `SupplierCode` (PK logic: `VNPT-SMARTCA`, `VIETTEL-MYSIGN`, `MISA-ESIGN`, `FPT-ESIGN`, `BKAV-CA`), `SupplierName`, `BaseApiUrl`, `AuthEndpoint`, `SignEndpoint`, `ClientId`, `EncryptedClientSecret`, `SupportedAuthModes` (`EXPLICIT/PIN`, `OTP-SMS`, `BIOMETRIC`), `TimeoutSeconds`, `FlagActive`, `LogLUDTimeUTC`, `LogLUBy`. |
| 2 | `Mst_CeCAProvider` — Tổ chức Chứng thực HĐĐT (Bộ Công Thương) | Ký số & Chứng thực | `Id` (PK), `OrgId` (FK), `ProviderCode` (Unique), `ProviderName`, `LicenseNoBCT` (Số GP Bộ Công Thương), `EndpointUrl`, `EncryptedApiToken`, `PublicCertPem`, `RetryMaxCount`, `FlagDefault`, `FlagActive`, `CreatedAt`, `UpdatedAt`. |
| 3 | `Mst_ApprovalMatrix` — Ma trận Phê duyệt & SLA | Quy trình & Kiểm soát | `Id` (PK), `OrgId` (FK), `MatrixCode`, `MatrixName`, `ContractTypeId` (FK → `ContractType`), `DepartmentCode` (FK → `Mst_Department`), `MinValue`, `MaxValue`, `CurrencyCode`, `ApprovalStepsJson` (`[{StepIdx, RoleCode, UserCode, FlagChecker, FlagSeq, SlaHours}]`), `SignSlaHours` (Hạn mặc định đối tác ký), `ReminderScheduleHours` (`"24,48,72"`), `FlagRequireCeCA`, `FlagRequireEkyc`, `FlagActive`. |
| 4 | `Mst_Department` — Phòng ban & Đơn vị nội bộ | Tổ chức & Nhân sự | `Id` (PK), `OrgId` (FK), `OrgCode` (FK → `OrgBranch`), `DepartmentCode` (Unique/Org), `DepartmentName`, `ParentDeptCode` (FK self), `ManagerUserCode` (FK → `SysUser`), `CostCenterCode`, `ApprovalLimitAmount`, `FlagActive`, `LogLUDTimeUTC`, `LogLUBy`. |
| 5 | `Mst_CurrencyEx` — Tiền tệ & Tỷ giá quy đổi | Tài chính Hợp đồng | `Id` (PK), `OrgId` (FK), `CurrencyCode` (`VND`, `USD`, `EUR`, `JPY`, `CNY`), `CurrencyName`, `Symbol`, `BuyRate`, `SellRate`, `TransferRate` (Tỷ giá quy đổi mặc định), `EffectiveDate`, `DecimalPlaces`, `FlagDefault`, `FlagActive`. |
| 6 | `Mst_PaymentMethods` — Phương thức & Điều khoản Thanh toán | Tài chính Hợp đồng | `Id` (PK), `OrgId` (FK), `PaymentMethodCode`, `PaymentMethodName`, `PaymentType` (`CK`, `TM`, `LC`, `VIETQR`, `INSTALLMENT`), `DefaultTermDays` (VD: Net 30), `DefaultMilestonesJson` (`[{Name, Percent, TriggerEvent}]`), `LatePenaltyRatePerDay`, `FlagActive`. |
| 7 | `Mst_ContractClause` — Thư viện Điều khoản Pháp lý Chuẩn | Mẫu & Pháp lý | `Id` (PK), `OrgId` (FK), `ClauseCode`, `ClauseTitle`, `Category` (`THANH_TOAN`, `BAO_MAT_NDA`, `PHAT_VI_PHAM`, `BAT_KHA_KHANG`, `GIAI_QUYET_TRANH_CHAP`), `ContractTypeId` (FK nullable), `ContentHtml`, `RiskLevel` (`LOW`, `MEDIUM`, `HIGH`), `IsMandatory` (Cấm xóa khi lập HĐ), `Version`, `FlagActive`. |
| 8 | `Mst_TempContractGroup` & `TempContractChecker` — Nhóm mẫu HĐ & Người duyệt mặc định theo mẫu | Mẫu & Pháp lý | `TempGroupCode`, `TempGroupName`, `ParentGroupCode`, `Description`, `FlagActive`; và `TempContractChecker`: `Id`, `OrgId`, `TempContractId` (FK → `TempContract`), `Idx`, `UserCode` (FK → `SysUser`), `RoleType` (`CHECKER` / `APPROVER`), `FlagSeq`, `SlaHours`, `FlagActive`. |
| 9 | `Mst_Sys_Config` — Tham số Vận hành & Bảo mật Hệ thống | Hệ thống & Bảo mật | `Id` (PK), `OrgId` (FK), `ConfigKey` (`OTP_TTL_SEC`, `OTP_MAX_ATTEMPTS`, `REQUIRE_EKYC_OTP`, `TSA_SERVER_URL`, `ENFORCE_LICENSE_QUOTA`, `MAX_FILE_SIZE_MB`, `DATA_RETENTION_YEARS`, `PASSWORD_MIN_LEN`), `ConfigValue`, `ValueType`, `Description`, `IsSecret`, `UpdatedBy`, `UpdatedAt`. |
| 10 | `Mst_Dealer` & `Map_DealerDiscount` — Đại lý Phân phối & Chiết khấu | Thương mại Kênh | `DealerCode`, `DealerName`, `DealerType`, `TaxCode`, `AreaCode` (FK → `AreaMaster`), `ParentDealerCode`, `ContactEmail`, `ContactPhone`, `FlagActive`; và `Map_DealerDiscount`: `DealerCode` (FK), `PackageId`, `MinQty`, `MaxQty`, `DiscountPercent`, `EffectiveFrom`, `EffectiveTo`. |
| 11 | `Mst_GovTaxID` — Cơ quan Thuế Quản lý | Địa chính & Thuế | `GovTaxID` (PK logic), `GovTaxName`, `ProvinceCode` (FK → `ProvinceMaster`), `Address`, `ParentGovTaxID`, `FlagActive`. |

### 3.2. Các màn hình Master Data HIỆN CÓ NHƯNG BỊ CẮT CỘT / THIẾU NGHIỆP VỤ (Phải hoàn thiện 1:1)

| Màn hình hiện có | Lỗ hổng thực tế trong mã nguồn hiện tại | Yêu cầu hoàn thiện 1:1 |
|---|---|---|
| `Mst_ContractType` (`catalogRegistry.js:45-81`) | Form React chỉ hiển thị 10 trường (ẩn mất cấu hình kênh SMS/Zalo, 7 mã `FormCodeEmailContract/SMS/Zalo/OTP`, chưa có SLA, hạn mức, cờ CeCA). | Mở rộng đủ form đa tab: (1) Thông tin chung & Sinh số, (2) Kênh gửi HĐ & OTP theo từng loại (`FormCode*`), (3) Quy tắc Phê duyệt (`ApprovalMatrixId`), SLA ký, `FlagRequireCeCA`, `FlagRequireEkyc`. |
| `Mst_OrgSignConfig` (đang giấu thành modal phụ trong `OrgAndUsersPage.jsx`) | Chưa có màn hình quản trị độc lập; chưa hiển thị trạng thái còn hạn/hết hạn CTS (`CAEffDTimeUTCStart` → `CAEffDTimeUTCEnd`), OCSP status, và chưa cho cấu hình upload PFX mã hóa hoặc chọn `SupplierCode` từ `Mst_CTSRemoteSupplier`. | Tách thành màn hình Master `Quản lý Chứng thư số (Mst_OrgSignConfig)` có cảnh báo CTS sắp hết hạn (<30 ngày), kiểm tra OCSP/CRL thật, ẩn mật khẩu/passcode qua secret mask. |
| `Mst_SubmissionForm` (`catalogRegistry.js:113-145`) | Bảng `SubmissionFormZns` (`Mst_SubmissionFormZNS`) tồn tại ở Backend nhưng `catalogRegistry.js` **không có UI nào** để ánh xạ biến ZNS (`ParamContractCodeZNS` ↔ `ParamContractCode`), cũng không cho xem trước biến trộn. | Xây trang chuyên biệt cho `Mst_SubmissionForm` gồm trình soạn Email HTML, bộ đếm ký tự SMS (160 ký tự/tin) và bảng ánh xạ tham số Zalo ZNS 1:1. |
| `Mst_Customer` (`CustomersPage.jsx` & `catalogRegistry.js:227-267`) | Tách rời giữa `CustomersPage`, `mst-customers` trong `CATALOG_REGISTRY`, `CustomerExtendedInfo` (Wave 4) và `ZaloCustomerInfo`. Không có ô hiển thị công nợ hợp đồng, lịch sử ký, xác thực eKYC. | Hợp nhất thành 1 màn hình Master chuẩn với đầy đủ cột (`CustomerCodeSys`, `CustomerCode`, `CustomerName`, `CustomerType`, `MST`, `GovIDType`, `GovIDCardNo`, `Province/District/Ward`, `ZaloUserID`, `BankCode/BankAccountNo`, `CustomerDynamicFields`), CRUD + Import Excel + Export Excel/PDF. |
| `Mst_Product` (`ProductsPage.jsx` & `catalogRegistry.js:482-520`) | Trang `ProductsPage` chỉ có 6 ô nhập (thiếu toàn bộ thông số `BrandCode`, `ProductType`, `VATRate`, `ProductStd`, `ProductOrigin`, `ProductAttributeValues`, `ProductDynamicFields`, `ProductImages`, `ProductFiles` dù Entity có đủ 47+ cột). | Mở form chi tiết đa tab đủ 47+ cột 1:1, tích hợp `BOM` và liên kết đơn giá khi đưa vào bảng hàng hóa của Hợp đồng (`ContractLineItem`). |
| `Sys_Access` & `Sys_Group` (`SystemAccessPage.jsx`) | Chỉ hiển thị bảng đọc danh sách object; **không có ma trận tích chọn (Checkbox Matrix)** gán `MENU` + `FUNC` (`Xem/Thêm/Sửa/Xóa/Gửi/Ký/Duyệt/Hủy/Xuất`) cho nhóm và không gán `SysUserInGroup` trực tiếp trên UI. | Xây ma trận phân quyền đầy đủ 1:1 nối thẳng API `PUT /api/v1/sys-groups/{code}/objects`, `PUT /api/v1/sys-groups/{code}/users`, `PUT /api/v1/sys-access/menus/{menuCode}/functions`. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI (KPIs, FORMULAS, CHARTS, DRILL-DOWN, EXCEL/PDF)

### 4.1. Khắc phục khuyết tật của `ReportsHubPage` hiện tại
- **Lỗi nghiêm trọng hiện hữu:** Trong `ReportsHubPage.jsx:118-122`, dù người dùng chọn bất kỳ báo cáo nào trong 14 mục (Kể cả `RPT_CUSTOMERS`, `RPT_ORDER_PO`, `RPT_LICENSE`), 2 nút `Xuất Excel (.xlsx)` và `In / Tải PDF` đều gọi cố định `/api/v1/export/contracts.xlsx` và `/api/v1/export/contracts.pdf`.
- **Kiến trúc chuẩn hóa:** Mọi báo cáo trong `REPORTS_CATALOG` phải gọi endpoint tổng hợp BI chuyên biệt `GET /api/v1/reports/{reportCode}`, trả về `{ kpis, chartSeries, columns, items, totalCount }` (phân trang `15/25/50`), click bất kỳ dòng nào phải drill-down được sang hồ sơ gốc, và nút `Xuất Excel (.xlsx)` / `In / Tải PDF` gọi `POST /api/v1/export/report/{reportCode}.xlsx` và `.pdf` xuất đúng schema + KPI + biểu đồ/tổng kết của chính báo cáo đó.

### 4.2. Hệ thống 10 Báo cáo Quản trị & BI Chuyên sâu Bắt buộc

| Mã Báo cáo | Tên Báo cáo | Chỉ số KPI & Công thức tính toán chuẩn | Trực quan hóa (Chart) & Drill-down |
|---|---|---|---|
| `RPT_EXEC_PIPELINE` | **Báo cáo Phễu Chuyển đổi & Thời gian Chu kỳ Ký (Cycle Time)** | • `Tỷ lệ hoàn tất (%) = (Số HĐ Completed / Tổng HĐ đã phát hành Sent+) × 100`<br>• `Thời gian duyệt nội bộ TB (giờ) = AVG(ApprovedAt - SubmittedReviewAt)`<br>• `Thời gian ký TB (giờ) = AVG(CompletedAt - SentAt)`<br>• `Tỷ lệ ký trong 24h (%) = COUNT(CompletedAt - SentAt <= 24h) / COUNT(Completed)` | Funnel Chart 6 bước (`Draft → Review → Sent → Partial → Completed → Liquidated`) + Box/Bar theo `ContractType` & người lập. Drill-down danh sách HĐ nghẽn từng nấc. |
| `RPT_SLA_AGING` | **Báo cáo Tuổi nợ Hồ sơ Chờ duyệt / Chờ ký & Vi phạm SLA** | • `Tuổi hồ sơ (giờ) = NOW() - LastTransitionAt`<br>• Phân giỏ Aging: `0–24h`, `24–72h`, `3–7 ngày`, `> 7 ngày`<br>• `Tỷ lệ vi phạm SLA (%) = COUNT(AgeHours > Matrix.SlaHours) / Tổng đang chờ × 100` | Stacked Horizontal Bar theo giỏ Aging & Theo Bên đang bị kẹt (`Bên A`, `Bên B`, `Checker`). Click từng giỏ lọc ra danh sách HĐ kèm nút **Gửi nhắc nhở ngay**. |
| `RPT_REV_AR` | **Báo cáo Giá trị Hợp đồng, Tiến độ Thanh toán & Công nợ Phải thu** | • `Giá trị hiệu lực ròng (NetValue) = BaseContract.ValExchange + SUM(CompletedAnnex.DeltaValExchange)`<br>• `Tổng đã thu (Paid) = SUM(ContractPayment.Amount WHERE Status='CONFIRMED')`<br>• `Công nợ phải thu (AR) = NetValue - Paid`<br>• `Công nợ quá hạn = SUM(Milestone.Amount WHERE DueDate < TODAY() AND Unpaid)` | Dual-axis Bar + Line (Doanh thu ký mới vs Thực thu theo tháng) + Aging công nợ 0-30 / 31-60 / >60 ngày. Drill-down sang chứng từ `ContractPayment` và hóa đơn `QinvoiceLite`. |
| `RPT_EXPIRING_RENEWAL` | **Báo cáo Hợp đồng Sắp hết hiệu lực & Dự báo Tái tục (Renewal Radar)** | • Phân nhóm theo số ngày còn lại `DaysLeft = EffDateEnd - TODAY()`: `<= 7 ngày`, `8–30 ngày`, `31–60 ngày`, `61–90 ngày`, `Đã quá hạn chưa thanh lý`<br>• `Giá trị có nguy cơ mất (ARR At Risk) = SUM(NetValue chưa có HĐ tái tục)`<br>• `Tỷ lệ tái tục = Số HĐ đã có HĐ kế nhiệm / Tổng HĐ đến hạn` | Timeline Bar + Bảng theo Khách hàng & Nhân viên phụ trách. Có action **Tạo HĐ tái tục** hoặc **Lập biên bản thanh lý** trực tiếp. |
| `RPT_SIGN_METHOD_COST` | **Báo cáo Sản lượng Ký số & Chi phí Kênh gửi (Unit Economics)** | • Sản lượng & Tỷ lệ thành công theo phương thức: `USBTOKEN`, `SERVER_HSM`, `REMOTE_CA`, `OTP_EKYC`<br>• Sản lượng & Tỷ lệ giao thành công theo kênh: `Email`, `SMS Brandname`, `Zalo ZNS` (`Delivered / Sent`)<br>• `Chi phí ước tính = (Count_SMS × UnitCost_SMS) + (Count_ZNS × UnitCost_ZNS) + (Count_RemoteCA × UnitCost_CA) + (Count_CeCA × UnitCost_CeCA)` | Stacked Column theo tháng + Pie phân bổ chi phí kênh. Drill-down các bản tin `FAILED/BOUNCED` để xử lý thông tin liên hệ sai. |
| `RPT_DECLINE_CANCEL` | **Báo cáo Phân tích Tỷ lệ Từ chối ký & Hủy bỏ (Root-Cause)** | • `Tỷ lệ từ chối (%) = Declined / (Sent + PartiallySigned + Completed + Declined)`<br>• `Tỷ lệ hủy (%) = Cancelled / TotalCreated`<br>• Phân nhóm theo mã lý do (`DeclineReasonCode`, `ContractFinishReasonCode`), loại HĐ, nhân viên lập & đối tác. | Pareto Chart (Top nguyên nhân từ chối/hủy chiếm 80% sự cố). Drill-down lịch sử nhận xét của đối tác & chênh lệch giữa bản v1 và v2. |
| `RPT_CHECKER_PERF` | **Báo cáo Hiệu suất Kiểm duyệt Nội bộ (Checker / Legal SLA)** | • `Số lượt duyệt`, `Thời gian phản hồi TB (giờ)`, `Tỷ lệ trả hồ sơ chỉnh sửa (Return Rate = Returned / Reviewed)`<br>• `Tỷ lệ duyệt quá hạn SLA` theo từng `UserCode` và `DepartmentCode`. | Horizontal Bar xếp hạng turnaround time theo phòng ban/người duyệt. Drill-down các hợp đồng bị trả sửa nhiều lần (>2 vòng). |
| `RPT_CERT_LICENSE` | **Báo cáo Hạn mức License & Giám sát Hạn Chứng thư số (CA Radar)** | • `Tỷ lệ tiêu thụ License (%) = TotalQtyUsed / TotalQtyIssued × 100`<br>• `Dự báo ngày cạn hạn mức = TODAY() + (QtyRemain / AvgDailyBurn30d)`<br>• Danh sách CTS (`OrgSignConfig`) sắp hết hạn (`CAEffDTimeUTCEnd - TODAY() <= 30 ngày`) hoặc lỗi OCSP. | Gauge Progress Bar từng MST + Bảng cảnh báo Đỏ (<7 ngày), Vàng (<30 ngày). |
| `RPT_CECA_AUDIT` | **Báo cáo Chứng thực CeCA (Bộ Công Thương) & Toàn vẹn Bằng chứng Pháp lý** | • `Tỷ lệ chứng thực CeCA thành công (%) = Certified / RequireCeCA`<br>• Kiểm tra chuỗi toàn vẹn: `SourcePdfSha256 != null`, `FinalSignedPdfSha256 != null`, `TsaTimestamp != null`, `AuditChainValid == true`<br>• Danh sách hồ sơ lỗi đẩy CeCA cần retry. | KPI Integrity Score (mục tiêu 100%) + Bảng đối soát mã `CeCACode` & Hash PDF. Drill-down tải Gói bằng chứng pháp lý (PDF đã ký + Audit Trail + XML/JSON chứng thực). |
| `RPT_ANNEX_EXPOSURE` | **Báo cáo Hợp đồng Gốc – Phụ lục & Biến động Cam kết Tài chính** | • Nhóm theo `BaseContractId`: liệt kê toàn bộ `Annex` đã ký / đang ký<br>• `Biến động giá trị = NetEffectiveValue - BaseValue`<br>• Kiểm tra sai lệch trạng thái (VD: HĐ gốc đã `Liquidated` nhưng có phụ lục dở dang). | Tree Table (Expand/Collapse HĐ gốc → các Phụ lục con). Xuất báo cáo tổng hợp cam kết theo đối tác (`Customer`). |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & KIỂM SOÁT RỦI RO / TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Quyền hạn RBAC (Thực thi thực sự ở API Middleware + React Guard)

Thay thế cơ chế `localStorage` giả lập bằng JWT Bearer / Cookie SSO từ `MiniSSO` + Middleware kiểm tra quyền (`[RequirePermission(ObjectCode, Action)]`) nối vào `SysGroup` ↔ `SysAccess` ↔ `SysObjectFunction`, phân tách rõ 8 vai trò nghiệp vụ (tuân thủ nguyên tắc **Segregation of Duties — SoD**):

| Hành động nghiệp vụ | `SYS_ADMIN` (QT Hệ thống) | `TENANT_ADMIN` (QT Đơn vị/MST) | `CONTRACT_CREATOR` (Sale/Soạn thảo) | `LEGAL_CHECKER` (Pháp chế) | `FINANCE_APPROVER` (Kế toán/Tài chính) | `INTERNAL_SIGNER` (Người đại diện PL) | `AUDITOR` (Kiểm toán/Tra cứu) | `GUEST_SIGNER` (Đối tác qua Token) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Cấu hình CTS, Kênh gửi, License, RBAC | Full | Trong MST | ✗ | ✗ | ✗ | ✗ | Xem | ✗ |
| Quản trị Master Data & Mẫu HĐ (`TempContract`) | Full | Trong MST | Xem | Sửa mẫu/Điều khoản | Xem | ✗ | Xem | ✗ |
| Lập / Sửa / Nhân bản HĐ (`Draft`, `Revision`) | Full | Full | Của mình/Phòng | ✗ | ✗ | ✗ | ✗ | ✗ |
| Kiểm duyệt Nội bộ (`Accept` / `Return` / `Reject`) | ✗ (SoD) | Khi được gán | ✗ (Cấm tự duyệt) | Duyệt Pháp lý | Duyệt Tài chính | ✗ | ✗ | ✗ |
| Phát hành / Gửi ký / Gửi nhắc nhở | Full | Full | Sau khi duyệt | ✗ | ✗ | ✗ | ✗ | ✗ |
| Ký số USB Token / Server HSM / Remote CA | ✗ (SoD) | Chỉ khi là Người ĐD | ✗ | ✗ | ✗ | Ký thay mặt Bên A | ✗ | Chỉ HĐ có Token |
| Ký Điện tử + eKYC + OTP | ✗ | ✗ | ✗ | ✗ | ✗ | Nếu được ủy quyền | ✗ | Chỉ phần của mình |
| Từ chối ký (`Decline`) | ✗ | ✗ | ✗ | ✗ | ✗ | Có (nêu lý do) | ✗ | Có (nêu lý do) |
| Thu hồi / Hủy HĐ chưa hoàn tất | Full | Có | Chỉ bản nháp | ✗ | ✗ | Có | ✗ | ✗ |
| Ghi nhận Thanh toán / Đối soát Thanh lý | Full | Có | Đề nghị | Duyệt BB TL | Xác nhận thu/chi | Ký BB Thanh lý | Xem | Ký BB Thanh lý |
| Xem Nhật ký Audit, Hash PDF, Truy xuất CeCA | Full | Trong MST | HĐ được cấp quyền | Tất cả HĐ trong MST | HĐ liên quan | HĐ đã ký | Full (Read-Only) | Chỉ HĐ của mình |

> **Ràng buộc SoD (Chống gian lận nội bộ):** Hệ thống **cấm tuyệt đối** `CreatedBy == CheckerUserCode` trên bước phê duyệt cuối cùng; **cấm** người dùng không thuộc `ContractUserAccess` / phòng ban được phân công xem hợp đồng bảo mật (`FlagConfidential = true`, VD: HĐ lao động, HĐ M&A).

---

### 5.2. Quy tắc Tự động hóa (Automation Rules — 10 Rules lõi)

1. **RULE-01 — Sinh số HĐ Nguyên tử (Atomic Sequence):** Khi chuyển từ `Draft` sang `PendingReview`/`ApprovedToSend` (hoặc khi tạo nếu `FlagGenContractNo = true`), lấy số tuần tự từ bảng `ContractNumberSequence` bằng transaction khóa dòng (`UPDLOCK`/`FOR UPDATE` trên PostgreSQL), format theo tiền/hậu tố và năm (`HD-2026-0001`), triệt tiêu 100% lỗi trùng số khi nhiều người tạo cùng lúc.
2. **RULE-02 — Cổng khóa Kiểm duyệt (`Checker Gatekeeper`):** Chặn API `Send` và `Sign` trả HTTP `409 Conflict` nếu tồn tại `ContractChecker` có `FlagActive == true && FlagCheck == false`. Tự động kích hoạt thông báo cho Checker kế tiếp khi Checker trước bấm `ACCEPT`.
3. **RULE-03 — Trừ & Hoàn Hạn mức License (`License Quota Guard`):** Trước khi phát hành `Sent`, kiểm tra `InvoiceLicense` (`Active`, còn hạn `EndDate >= Now`, `QtyRemain >= 1`). Phát hành thành công → `TotalQtyUsed += 1, QtyRemain -= 1`. Cảnh báo tự động tới `TENANT_ADMIN` khi `QtyRemain <= 10%` hoặc `<= 50` HĐ.
4. **RULE-04 — Khóa Tuần tự & Đẩy Lượt Ký (`Sequential Unlock & Notification`):** Khi bên `SignOrder = k` hoàn tất ký toàn bộ ô ký của mình, tự động mở khóa `UserSignStatus = PENDING` cho bên `k + 1` và đẩy `OutboxMessage` mời ký (kèm link + AccessKey riêng nếu bật) qua kênh cấu hình.
5. **RULE-05 — SLA Nhắc nhở & Tự động Hết hạn (`SLA Escalation Worker`):** Background service chạy mỗi 15 phút:
   - Quá 24h / 48h / 72h chưa duyệt hoặc chưa ký → gửi nhắc nhở tự động (ghi `ContractSendHist` với `BulletinType = REMINDER`).
   - Quá `SignDeadlineAt` → tự động chuyển trạng thái `Expired`, thu hồi token/OTP đang mở, gửi thông báo đóng phiên cho các bên.
6. **RULE-06 — Radar Hết hạn Chứng thư số (`CA Expiry Watchdog`):** Hàng ngày 08:00 UTC+7 quét `OrgSignConfig.CAEffDTimeUTCEnd`: cảnh báo qua Email/Dashboard tại các mốc `30 ngày`, `15 ngày`, `7 ngày`, `1 ngày`, và **tự động chặn ký** nếu CTS đã hết hạn hoặc bị thu hồi (OCSP Revoked).
7. **RULE-07 — Tự động Chứng thực CeCA & Đóng gói PDF Lưu trữ (`Post-Sign Finalizer`):** Ngay khi tất cả các bên đã ký (`Completed`), worker tự động: (a) gắn TSA timestamp vào PDF, (b) tính `FinalSignedPdfSha256`, (c) sinh trang Chứng nhận Hoàn tất Ký số + mã QR kiểm tra trực tuyến, (d) gọi API `Mst_CeCAProvider` nếu `FlagRequireCeCA = true`.
8. **RULE-08 — Radar Hết hiệu lực & Tự sinh Nháp Gia hạn (`Auto-Renewal Radar`):** Trước `EffDateEnd` 30 ngày (nếu `FlagAutoRenew = true`), tự động tạo bản nháp `Contract` gia hạn kỳ tiếp theo liên kết `ParentContractId` và giao việc cho người phụ trách.
9. **RULE-09 — Liên thông Xuất Hóa đơn & Thanh toán (`QinvoiceLite & Payment Sync`):** Khi `ContractPaymentMilestone` được xác nhận thanh toán (`Status = PAID`), tự động cộng dồn `Contract.ValPaymented`, cập nhật `ValRemain = NetEffectiveValue - ValPaymented`, và nếu bật cờ `AutoIssueInvoice` thì gọi API `QinvoiceLite` tạo hóa đơn điện tử TT78.
10. **RULE-10 — Hàng đợi Webhook Bất đồng bộ (`Reliable Outbox Webhook`):** Mọi sự kiện (`contract.sent`, `contract.party_signed`, `contract.completed`, `contract.declined`, `contract.expired`, `contract.liquidated`) đều đẩy vào bảng `WebhookOutbox` ký chữ ký `X-Signature: HMAC-SHA256` gửi tới hệ thống ngoài (`MiniDMS`, `MyBond`, `ERP`) với cơ chế retry backoff lũy tiến (1m, 5m, 30m, 2h).

---

### 5.3. Ma trận Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Khung Pháp lý VN 2026 | Yêu cầu pháp lý cốt lõi | Cơ chế kiểm soát kỹ thuật bắt buộc trong `MiniContract` |
|---|---|---|
| **Luật Giao dịch điện tử số 20/2023/QH15** & **Nghị định 23/2025/NĐ-CP** (hiệu lực 2025–2026 về chữ ký điện tử & dịch vụ tin cậy) | Phân biệt rõ *Chữ ký điện tử chuyên dùng*, *Chữ ký số công cộng*, và *Chữ ký số chuyên dùng công vụ*; bảo đảm tính toàn vẹn thông điệp dữ liệu, xác định được người ký và thời điểm ký không thể chối bỏ. | • Ký trực tiếp lên byte-range tệp PDF chuẩn **PAdES-B / PAdES-T / PAdES-LTV** (thay vì ký chuỗi XML 4 thẻ như hiện nay).<br>• Gắn dấu thời gian **TSA RFC 3161** từ đơn vị cung cấp dịch vụ tin cậy.<br>• Lưu trữ chuỗi bằng chứng `ContractSignatureEvidence` gồm: X.509 Cert Chain, kết quả OCSP/CRL tại thời điểm ký, `PdfSha256Before` → `PdfSha256After`, IP, User-Agent, phương thức xác thực. |
| **Nghị định 52/2013/NĐ-CP** (sửa đổi bởi **NĐ 85/2021/NĐ-CP**) & **Thông tư 01/2022/TT-BCT** | Đối với hợp đồng thương mại điện tử có sử dụng chức năng đặt hàng/giao kết trực tuyến hoặc cần chứng thực CeCA qua Trục phát triển HĐĐT Việt Nam. | • Kết nối chuẩn **CeCA Provider** (`Mst_CeCAProvider`), ký đóng gói thông điệp chứng thực, lưu `CeCACode`, `CeCATimestamp`, QR tra cứu công khai `/verify/{code}` để bất kỳ bên thứ 3/cơ quan quản lý nào đối chiếu hash PDF gốc khớp 100%. |
| **Nghị định 69/2024/NĐ-CP** (Định danh & Xác thực điện tử — VNeID) | Khi cá nhân giao kết hợp đồng dân sự/lao động/tài chính bằng chữ ký điện tử không dùng USB Token, cần bảo đảm xác thực chủ thể ký. | • Tích hợp cổng **eKYC / VNeID OAuth** cho luồng `ELECTRONIC` sign: xác thực CCCD + Liveness + đối soát tên/số CCCD với `ContractParty.TaxCode/GovIDCardNo` trước khi cấp quyền nhận OTP.<br>• OTP lưu dạng băm `SHA256(Otp+Salt)` trong DB, không bao giờ hiển thị lại ra UI/log. |
| **Nghị định 13/2023/NĐ-CP** & **Luật Bảo vệ Dữ liệu cá nhân (hiệu lực 01/01/2026)** | Bảo vệ dữ liệu cá nhân (CCCD, SĐT, Email, chữ ký sinh trắc, tài khoản ngân hàng); ghi nhận sự đồng ý (Consent); che giấu dữ liệu nhạy cảm; kiểm soát truy cập & lưu trữ tối thiểu. | • Bắt buộc tick **Phiếu chấp thuận xử lý dữ liệu cá nhân (Consent Log)** ghi timestamp & phiên bản chính sách trước khi đối tác ký.<br>• Masking CCCD (`*******8910`), SĐT (`090****567`), mã hóa cột nhạy cảm (`CTSPwd`, `ServerSignPassword`, `RemoteSignPassCode`, `ApiKeySendMail`, `AccessToken` Zalo) bằng **AES-256-GCM / ASP.NET DataProtection** thay vì lưu plaintext như `OrgSignConfigs` & `ChannelEmailConfigs` hiện nay!<br>• Che/cắt bớt dữ liệu cá nhân trong log hệ thống (Serilog destructuring filter) và hỗ trợ chính sách lưu trữ/ẩn danh hóa khi hết hạn lưu trữ (`DataRetentionYears`). |
| **Thông tư 78/2021/TT-BTC** & **Nghị định 70/2025/NĐ-CP** (sửa đổi NĐ 123 về Hóa đơn điện tử) | Hợp đồng kinh tế nghiệm thu/thanh toán phải đối khớp giá trị, thuế suất VAT và thời điểm lập hóa đơn điện tử. | • Chuẩn hóa bảng dòng hàng `ContractLineItem` (số lượng, đơn giá, `VATRateCode` 0/5/8/10/KCT, thành tiền), `ContractPaymentMilestone`, và luồng đẩy tự động dữ liệu sang `QinvoiceLite` để lập hóa đơn điện tử TT78 không lệch số liệu. |
| **An toàn vận hành & Kiểm toán nội bộ** | Chống tấn công giả mạo, lưu vết không thể sửa xóa. | • Toàn bộ biến cố vòng đời ghi vào `ContractAuditEvent` dạng **Append-only Hash Chain** (`PrevEventHash` + `EventHash = SHA256(...)`) — mọi thao tác sửa DB trái phép sẽ làm đứt chuỗi hash và bị `RPT_CECA_AUDIT` phát hiện tức thì. |

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB SCHEMA DELTA, API ENDPOINTS, REACT SPA PAGES — WAVE 1 / WAVE 2 / WAVE 3)

### 6.1. Thay đổi CSDL (Database Schema Delta — Tương thích SQLite & PostgreSQL)

#### A. Bảng cần tạo mới (New Entities — 16 bảng)
1. **`ContractAuditEvent`**: `Id`, `OrgId`, `ContractId`, `ContractCode`, `EventType`, `ActorUserCode`, `ActorRole`, `ActorIp`, `FromStatus`, `ToStatus`, `PayloadJson`, `PrevEventHash`, `EventHash`, `OccurredAtUtc`. *(Index: `(OrgId, ContractId, OccurredAtUtc)`)*
2. **`ContractCheckerActionLog`**: `Id`, `OrgId`, `ContractId`, `CheckerId` (FK), `Action` (`ACCEPT` | `RETURN_REVISION` | `REJECT` | `DELEGATE`), `Comment`, `SignatureHash`, `ActedBy`, `ActedAtUtc`.
3. **`ContractLineItem`**: `Id`, `OrgId`, `ContractId` (FK), `LineNo`, `ProductId` (FK nullable), `ProductCode`, `ProductName`, `UnitCode`, `Quantity`, `UnitPrice`, `DiscountRate`, `DiscountAmount`, `VatRateCode`, `VatAmount`, `LineTotal`.
4. **`ContractPaymentMilestone`**: `Id`, `OrgId`, `ContractId` (FK), `MilestoneNo`, `Title`, `Percentage`, `Amount`, `DueDate`, `PaymentMethodCode`, `PaidAmount`, `PaidAt`, `PaymentRefNo`, `InvoiceRefCode` (`QinvoiceLite`), `Status` (`PENDING` | `PARTIAL` | `PAID` | `OVERDUE`).
5. **`ContractBatchJob`** & **`ContractBatchJobItem`**: Quản lý lô tạo/ký bất đồng bộ (`BatchGuid` Unique, `JobType`, `TotalItems`, `ProcessedItems`, `SuccessItems`, `FailedItems`, `Status`, `CreatedBy`, `StartedAtUtc`, `FinishedAtUtc`, checkpoint `LastIndex`).
6. **`OutboxMessage`** & **`WebhookOutbox`**: Hàng đợi gửi Email/SMS/Zalo ZNS và Webhook HMAC (`Id`, `OrgId`, `Topic`, `TargetUrlOrRecipient`, `PayloadJson`, `Status`, `RetryCount`, `NextRetryAtUtc`, `LastError`, `ProviderMessageId`).
7. **`ContractCeCALog`**: Lưu vết chứng thực Bộ Công Thương (`ContractId`, `ProviderCode`, `RequestHash`, `CeCACode`, `CeCATimestampUtc`, `VerifyUrl`, `ResponseJson`, `Status`).
8. **`PartyEkycVerification`**: Lưu kết quả xác thực VNeID / eKYC (`ContractId`, `PartyId`, `Provider`, `IdType`, `MaskedIdNo`, `MatchScore`, `ConsentAcceptedAtUtc`, `ConsentPolicyVersion`, `Status`).
9. **Các Master mới (từ Mục 3.1):** `MstCtsRemoteSupplier`, `MstCeCAProvider`, `MstApprovalMatrix`, `MstDepartment`, `MstCurrencyEx`, `MstPaymentMethod`, `MstContractClause`, `MstTempContractGroup`, `TempContractChecker`, `MstSysConfig`, `MstDealer`, `MapDealerDiscount`, `MstGovTaxId`.

#### B. Cột cần bổ sung/chuẩn hóa trên các bảng hiện có
- **`Contracts`**: Thêm `ReviewStatus`, `ApprovalMatrixId`, `SignDeadlineAt`, `SourcePdfSha256`, `FinalSignedPdfSha256`, `TsaTimestampUtc`, `CeCACode`, `CeCAStatus`, `ParentContractId` (tự tham chiếu gia hạn/thay thế), `DeltaValue` (cho phụ lục), `NetEffectiveValue`, `DeclinedAt`, `DeclineReasonCode`, `DeclineNote`, `RevisionNo` (mặc định `1`), `FlagConfidential`, `FlagAutoRenew`, `FlagRequireCeCA`, `FlagRequireEkyc`, `DepartmentCode`.
- **`ContractParties`**: Đổi `AccessKey` sang `AccessKeyHash` (không lưu plaintext), thêm `SignDeadlineAt`, `LastReminderAt`, `ReminderCount`, `DeclineReason`, `DeclinedAt`, `EkycVerified`, `ConsentAcceptedAt`.
- **`ContractSignatures`**: Thêm `SignedPdfSha256`, `OcspStatus`, `TsaTimestampToken`, `PublicCertPem`, `DeviceFingerprint`, `IpAddress`.
- **`ContractVerifyOtps`**: Đổi `OtpCode` thành `OtpHash` + `OtpSalt`, thêm `FailedAttempts` (max 5), `PartyId` (hợp nhất về 1 bảng duy nhất, bỏ `OtpService` trên RAM).
- **`OrgSignConfigs` & `ChannelEmailConfigs` & `ChannelZaloConfigs`**: Chuyển các trường bí mật (`CTSPwd`, `ServerSignPassword`, `RemoteSignPassCode`, `ApiKeySendMail`, `AppSecret`, `AccessToken`, `RefreshToken`) sang dạng mã hóa AES-256 (`Encrypted*`), không trả về qua API GET.

---

### 6.2. Nâng cấp API Endpoints (.NET 8)

1. **Xóa / Sửa lỗi bảo mật khẩn cấp (Breaking Security Fixes):**
   - Bật `AddAuthentication` (Cookie / OIDC / JWT Bearer) + `AddAuthorization` + `[RequirePermission(...)]` trên 100% controller `/api/v1/*` (ngoại trừ `/healthz`, `/api/v1/auth/*` và `/api/v1/public/sign/{token}` với scoped token).
   - **Gỡ bỏ hoàn toàn** endpoint trả OTP plaintext (`POST /api/v1/contracts/{id}/parties/{pid}/otp` không trả `code` trong JSON nữa mà đẩy qua `OutboxMessage` → Email/SMS/Zalo).
   - Sửa route thiếu `/Contract/PdfByCode/{code}` → hợp nhất thành `GET /api/v1/contracts/{id}/pdf` (kèm `?download=true&signed=true`), xuất PDF thật bằng **PdfSharpCore** (pure managed C#, vẽ đủ tọa độ `ContractElement`, ảnh chữ ký, trang Chứng nhận Hoàn tất + mã QR tra cứu).
2. **Bổ sung Endpoint Luồng nghiệp vụ mới:**
   - **Phê duyệt nội bộ:** `POST /api/v1/contracts/{id}/submit-review`, `POST /api/v1/contracts/{id}/checkers/{cid}/accept`, `POST /api/v1/contracts/{id}/checkers/{cid}/return-revision`, `POST /api/v1/contracts/{id}/checkers/{cid}/reject`.
   - **Cổng ký Đối tác công khai (Public Token-Scoped):** `GET /api/v1/public/sign/{token}`, `POST /api/v1/public/sign/{token}/consent`, `POST /api/v1/public/sign/{token}/ekyc`, `POST /api/v1/public/sign/{token}/request-otp`, `POST /api/v1/public/sign/{token}/verify-sign`, `POST /api/v1/public/sign/{token}/decline`, `GET /api/v1/public/verify/{contractCode}` (tra cứu hash & CeCA công khai).
   - **Ký số PAdES & Remote CA:** `POST /api/v1/contracts/{id}/sign/prepare-hash` (tính hash byte-range cho USB Token), `POST /api/v1/contracts/{id}/sign/attach-signature` (nhúng CMS vào PDF), `POST /api/v1/contracts/{id}/sign/remote-init`, `GET /api/v1/contracts/{id}/sign/remote-status/{txId}`, `POST /api/v1/contracts/{id}/certify-ceca`.
   - **Hậu ký & Tài chính:** `POST /api/v1/contracts/{id}/revise`, `POST /api/v1/contracts/{id}/renew`, `POST /api/v1/contracts/{id}/liquidate`, `GET/POST /api/v1/contracts/{id}/milestones`, `POST /api/v1/contracts/{id}/milestones/{mid}/pay` (tùy chọn sync `QinvoiceLite`).
   - **Lô bất đồng bộ & Báo cáo BI:** `POST /api/v1/batches/create-multi`, `POST /api/v1/batches/sign-multi`, `GET /api/v1/batches/{batchGuid}/status`, `POST /api/v1/batches/{batchGuid}/retry-failed`; `GET /api/v1/reports/{reportCode}`, `POST /api/v1/export/report/{reportCode}.xlsx`, `POST /api/v1/export/report/{reportCode}.pdf`.
3. **Dọn dẹp Legacy Controllers & Tối ưu Render 512MB:**
   - Gỡ bỏ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation`, gỡ bỏ 801 route MVC/Razor trả HTML (trừ API export nếu cần redirect sang `/api/v1/export/*`).
   - Chuyển PDF engine từ `QuestPDF` (SkiaSharp native) sang **`PdfSharpCore`** + cập nhật `Dockerfile` bổ sung `DOTNET_PROCESSOR_COUNT=1` và `DOTNET_TieredPGO=0` để tuyệt đối không OOM trên Render Free 512MB.

---

### 6.3. Lộ trình Thực thi 3 Đợt (Wave 1 / Wave 2 / Wave 3 — Sẵn sàng triển khai)

#### Wave 1: Thanh lọc Pure React SPA, Bịt lỗ hổng Bảo mật & Hợp nhất Lõi Trạng thái (Ưu tiên P0)
1. **Dọn sạch 100% HTML tĩnh & Razor Views:**
   - Xóa toàn bộ `wwwroot/screens/` (**110 file `.html`**) và `Views/` (**142 file `.cshtml`**); xóa `ScreensLauncherPage.jsx` hoặc biến `/screens-1-1` thành trang *Bản đồ Nghiệp vụ React* không chứa bất kỳ link `.html`/`.cshtml` nào.
   - Chuyển `/ESign/CustomerSign` và `/ESign/Success` sang React SPA routes: `/public/sign/:token` và `/public/certificate/:contractCode` (không còn nút mở trang Razor).
   - Chuẩn hóa toàn bộ class CSS trong `App.jsx` & `styles.css` sang `mc-*` (xóa sạch tiền tố/comment shell cũ khỏi UI) và thay mã lỗi `ErrVinaContract.*` bằng mã lỗi chuẩn `MC_*`.
2. **Đóng lỗ hổng Auth, RBAC, OTP & PDF:**
   - Kích hoạt Auth middleware nối `MiniSSO` (hoặc `/api/v1/auth/login` với `BCrypt/PBKDF2` + JWT HttpOnly Cookie), xóa fake `localStorage` login switcher không mật khẩu.
   - Thực thi `[RequirePermission]` qua `SysAccess` & `SysUserInGroup`.
   - Xóa `OtpService` trên RAM, hợp nhất 100% vào `ContractVerifyOtps` dùng `OtpHash + Salt`, bỏ trả OTP plaintext qua API.
   - Bổ sung kiểm tra `InvoiceLicense` (`QtyRemain > 0`, `EndDate >= Now`) khi phát hành HĐ.
3. **Phủ đầy Export Excel/PDF & Paging chuẩn trên 100% trang React:**
   - Nâng cấp `Pager` trong `UiKit.jsx` hỗ trợ chọn **`15 / 25 / 50` dòng/trang**.
   - Bổ sung cặp nút `Xuất Excel (.xlsx)` & `In / Tải PDF` cho **12 trang React đang thiếu** (`CustomersPage`, `ProductsPage`, `TempContractsPage`, `OrgAndUsersPage`, `ContractPartiesPage`, `CreateMultiPage`, `DocumentVaultPage`, `PdfTemplatesPage`, `ESignPortalPage`, `ESignWorkbenchPage`, `SystemAccessPage`, `SurveysAndContentPage`).
   - Sửa ngay lỗi `ReportsHubPage.jsx` xuất nhầm file hợp đồng khi đang xem các báo cáo khác.

#### Wave 2: Đóng vòng đời Nghiệp vụ Sâu, Ký số PAdES/TSA thật & Master Data 1:1 (Ưu tiên P1)
1. **Mở rộng Máy trạng thái 11 bước & Quy trình Kiểm duyệt thật:**
   - Triển khai API & UI cho `ContractChecker` (`Duyệt`, `Trả về sửa`, `Từ chối`), tự động gán từ `Mst_ApprovalMatrix` & `TempContractChecker`.
   - Thêm luồng `Declined` (đối tác từ chối ký + lý do), `RevisionRequested` → `Revision v(N+1)`, `Liquidated` (ký biên bản thanh lý).
2. **Ký số PAdES thật trên PDF + Kênh gửi Outbox thật:**
   - Chuyển sang `PdfSharpCore` vẽ PDF hoàn chỉnh theo tọa độ `ContractElement`, ảnh chữ ký, trang Chứng nhận Hoàn tất & QR code tra cứu.
   - Tích hợp ký số byte-range PAdES (USB Token WebSocket bridge, Server PFX mã hóa, Remote Signing CA REST client theo `Mst_CTSRemoteSupplier`), kiểm tra OCSP/CRL và gắn dấu thời gian RFC 3161 TSA.
   - Triển khai `OutboxMessage` worker gửi Email (SMTP/API), SMS Brandname, Zalo OA ZNS thật kèm webhook cập nhật trạng thái giao nhận vào `ContractSendHist`.
3. **Xây mới 11 Master Data còn thiếu & hoàn thiện 6 Master hiện hữu:**
   - Đưa toàn bộ 11 Master mới (`Mst_CTSRemoteSupplier`, `Mst_CeCAProvider`, `Mst_ApprovalMatrix`, `Mst_Department`, `Mst_CurrencyEx`, `Mst_PaymentMethods`, `Mst_ContractClause`, `Mst_TempContractGroup`, `Mst_Sys_Config`, `Mst_Dealer`, `Mst_GovTaxID`) vào Sidebar `Danh mục Master` với đầy đủ cột 1:1, CRUD thật, phân trang `15/25/50`, Excel/PDF.
   - Hoàn thiện trình thiết kế tọa độ ô ký PDF kéo-thả trực quan (`PdfCanvasDesigner.jsx`), trình chỉnh sửa `SubmissionFormZns`, ma trận phân quyền checkbox `Sys_Access`.

#### Wave 3: Hàng đợi Lô Bất đồng bộ, 10 Báo cáo BI, CeCA/eKYC & Liên thông Hệ sinh thái (Ưu tiên P2)
1. **Async Bulk Engine (`Channel<BatchJobMessage>`):**
   - Nâng cấp `CreateMulti` & `SignMulti` thành tác vụ nền có tiến độ thực tế trên `ESignWorkbenchPage` (xóa hoàn toàn nút nhập % thủ công giả lập), hỗ trợ import Excel theo cấu trúc động `TempContract`, retry từng dòng lỗi và xuất `.xlsx` kết quả lô.
2. **10 Báo cáo Quản trị & BI thực thụ:**
   - Triển khai API & UI cho 10 báo cáo BI (`RPT_EXEC_PIPELINE`, `RPT_SLA_AGING`, `RPT_REV_AR`, `RPT_EXPIRING_RENEWAL`, `RPT_SIGN_METHOD_COST`, `RPT_DECLINE_CANCEL`, `RPT_CHECKER_PERF`, `RPT_CERT_LICENSE`, `RPT_CECA_AUDIT`, `RPT_ANNEX_EXPOSURE`) với công thức chuẩn, biểu đồ, drill-down và xuất Excel/PDF riêng từng báo cáo.
3. **Tuân thủ Pháp lý VN 2026 & Liên thông Cross-App:**
   - Tích hợp **CeCA Bộ Công Thương** (`ContractCeCALog` + trang tra cứu công khai `/public/verify/:code`), **eKYC/VNeID** + **Consent Log NĐ 13/2023 & Luật BVDLCN 2026**, và **Audit Hash Chain** bất biến.
   - Kết nối `ContractPaymentMilestone` ↔ `QinvoiceLite` (lập hóa đơn điện tử TT78 tự động), `OrdOrderPO` / `MiniDMS` (webhook trạng thái hợp đồng đại lý), và **SLA Escalation Worker** (nhắc ký T+24/48/72h, tự động `Expired`, cảnh báo tái tục T-30 ngày).
   - Kiểm định cổng 5 bước trước bàn giao: `npm run build` sạch bundle cũ, `dotnet build -c Release -p:LangVersion=12.0` & `dotnet test` 100% PASS, test live Render URL `.xlsx`/`.pdf` magic bytes (`PK`/`%PDF-`) với dấu tiếng Việt chuẩn, và kiểm tra Headless Chrome `1440×900` (`0 console error`, `0 HTTP >= 400`, `scrollWidth <= clientWidth`).
