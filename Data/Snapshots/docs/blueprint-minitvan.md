# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN — MiniTVAN (VinaTVAN Enterprise Gateway)

> **Phạm vi phân tích:** Rà soát toàn bộ mã nguồn thực tế tại `MiniTVAN` đối chiếu chuẩn kiến trúc hệ thống gốc `2018.5.TVAN` và hành lang pháp lý Hóa đơn Điện tử Việt Nam 2025–2026 (**Nghị định 70/2025/NĐ-CP**, **Thông tư 32/2025/TT-BTC**, **Quyết định 1306/QĐ-CT**, **Nghị định 23/2025/NĐ-CP**).  
> **Thương hiệu mục tiêu:** **VinaTVAN** (Tuyệt đối sạch 100% thương hiệu kế thừa cũ).  
> **Kiến trúc mục tiêu:** **100% Pure React SPA (`clientapp/`) + .NET 8 Web API**, vận hành bền vững trên **PostgreSQL / SQLite** và tối ưu bộ nhớ cho **Render Free 512MB RAM**.

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ SÂU NGHIỆP VỤ

### 1.1 Kiểm kê chính xác tài sản mã nguồn hiện tại (`MiniTVAN`)

Qua đọc và kiểm đếm trực tiếp trên toàn bộ codebase `MiniTVAN`:

| Thành phần kiến trúc | Số lượng thực tế | Chi tiết kiểm kê từ mã nguồn |
|---|---:|---|
| **EF Core Entities (`DbSet<T>`)** | **71** | Khai báo trong `Data/AppDbContext.cs` (29 DbSet) và 6 file partial `AppDbContext.TurboB*.cs` / `Wave9.cs` (42 DbSet). Trong đó **59/71 DbSet** được nạp dữ liệu mẫu trong `Data/Seeder*.cs`. |
| **REST / JSON API Endpoints** | **363** | **355** action `[HttpGet/Post/Put/Delete/Patch]` trên 9 API Controller (`ApiV1Controller`: 160, `ApiV1TurboBWave3Controller`: 52, `ApiV1TurboBWave4Controller`: 36, `ApiV1TurboBController`: 30, `ApiV1TurboBWave2Controller`: 29, `ApiV1TurboBWave5Controller`: 24, `ApiV1RemainingController`: 21, `ExportController`: 6, `MasterCatalogController`: 6) + **8** Minimal API trong `Program.cs`. |
| **Legacy MVC Controllers & Endpoints** | **394** | Tồn tại song song **7 file MVC Controller** (`Controllers.cs`, `RemainingScreensControllers.cs`, `TurboBControllers.cs`..`Wave5Controllers.cs`) với **394** HTTP attributes trả về Razor View. |
| **React SPA Pages (`clientapp/src/pages/*.jsx`)** | **14** | 12 trang nghiệp vụ độc lập (`LoginPage`, `DashboardPage`, `InvoicesPage`, `NntsPage`, `TempInvoicesPage`, `InvoiceTemplatesBuilderPage`, `ServiceRegisterPage`, `LookupPage`, `EmailTemplatesPage`, `FileManagerPage`, `ReportsHubPage`, `ScreensDirectoryPage`) + **2 trang động** (`MasterCatalogPage` phục vụ **23** catalog keys; `GenericModulePage` phục vụ **20** modules trong `catalogRegistry.js`). Tổng cộng **55 logical route/view** trên React Router. |
| **Tồn đọng Razor Views (`.cshtml`)** | **150** | Nằm nguyên vẹn trong `Views/` (hơn 20 thư mục con như `Invoice/`, `Invoice_Invoice/`, `Register/`, `Mst_NNT/`, `Mst_GuiTongHop/`, `Report/`, `Sys_User/`, `Sys_Group/`, `Sys_Access/`, `CKFinder/`...). |
| **Tồn đọng HTML Tĩnh (`wwwroot/screens/`)** | **125** | **124 màn hình `.html`** chuyển đổi 1:1 kèm `index.html`, `manifest.json`, `_shared/screen-runtime.js`, được trưng bày và mở trực tiếp từ React qua `ScreensDirectoryPage.jsx` (`<a href={item.url} target="_blank">`). |
| **Export Engine** | **2 cơ chế** | `ExportService.cs` dùng **ClosedXML (`0.104.2`)** + **QuestPDF (`2024.12.3`)** cho bảng/tổng hợp; nhưng `TvanService.BuildInvoicePdfBytes()` lại tự dựng PDF 1.4 ASCII thủ công! |

### 1.2 Phân nhóm 71 thực thể hiện có trong `AppDbContext`

1. **Tổ chức, NNT & Chữ ký số (6):** `Org`, `Nnt`, `NntCks`, `NetworkRegistration`, `NntServiceStopRequest`, `HistRegisterService`.
2. **Hóa đơn Đầu ra, Chi tiết, Đầu vào & DMS (8):** `Invoice`, `InvoiceDtl`, `InvoiceInput`, `DmsInvoice`, `DmsSignLog`, `InvoiceImportRow`, `InvoiceGthItem`, `MstGuiTongHop`.
3. **Truyền nhận CQT & Nhật ký Thông điệp (2):** `TranMessage`, `MstGuiTongHopInfo`.
4. **Mẫu hóa đơn, Nhóm mẫu & Lưới động (9):** `TempInvoice`, `InvoiceTemplateConfig`, `InvoiceTempGroup`, `InvoiceTempGroupField`, `InvoiceCustomField`, `InvoiceDtlCustomField`, `TempInvoiceSortColumn`, `InvoiceCellTemplate`, `HistRegisterTemplateConfig`.
5. **Thương mại Gói bản quyền, License, Khuyến mãi & VNPay (9):** `ServicePackage`, `PackageOrder`, `PaymentOrderVnp`, `InvoiceLicense`, `InvoiceLicenseCreHist`, `PrmPromotion`, `PrmPromotionPrm`, `PrmPromotionPrmSpec`, `RptInvoiceForDashboard`.
6. **Danh mục Master Data & Báo cáo (15):** `CustomerNnt`, `PrdProductId`, `MstProvince`, `MstDistrict`, `MstGovTaxId`, `MstDealer`, `MstDepartment`, `MstCountry`, `MstNntType`, `MstCustomerNntType`, `MstInvoiceType`, `MstInvoiceNntType`, `MstVatRate`, `MstColumnConfig`, `RptSvInvoiceSummary01`.
7. **Hệ thống, RBAC, Thông báo, Email, Media & Hỗ trợ (22):** `SysUserAccount`, `SysGroup`, `SysObject`, `SysAccess`, `SysUserInGroup`, `SysMenuFunction`, `SysModule`, `SysObjectInModule`, `AccountSessionLog`, `AccountPasswordReset`, `PasswordResetRequest`, `UserActivationLog`, `MstNotifyType`, `MstManageNotify`, `MapUserInNotifyType`, `NotifyNotifyDtl`, `UserNotificationSetting`, `UserNotificationSettingItem`, `SendMailTemplateLog`, `EmailTemplateDesign`, `MediaAsset`, `SupportContactTicket`.

### 1.3 Điểm Trưởng thành Nghiệp vụ (**Business Maturity Score: `4.2 / 10`**)

| Trục đánh giá | Điểm | Đánh giá thực chất |
|---|---:|---|
| 1. Mô hình dữ liệu & Công thức tính thuế hóa đơn (`1VAT/NVAT/CKTM/HDBH`) | **7.0 / 10** | Có 71 DbSet, xử lý đúng logic `CKTM` cộng dương, `DISCOUNT` trừ dòng, `HDBH` giảm trừ 20%, tách 6 rổ thuế (`KCT`, `KKKNT`, `0%`, `5%`, `8%`, `10%`). |
| 2. Kiến trúc thuần React SPA (Loại bỏ HTML tĩnh / Razor) | **2.5 / 10** | **Nợ kỹ thuật lớn:** còn 150 `.cshtml` + 125 `.html` tĩnh; `ScreensDirectoryPage.jsx` trỏ link trực tiếp ra `.html`. |
| 3. Động cơ Truyền nhận TVAN & Máy trạng thái Bất đồng bộ | **2.5 / 10** | `TransmitAsync` chỉ là hàm `if/else` giả lập đồng bộ; không có hàng đợi Outbox/Kafka/Hilo/BillGate, không có ACK 2 tầng (`1000..1008` → `102/103/202/204`), không retry/DLQ, không SLA. |
| 4. Chuỗi ràng buộc Dải số, Quota License & Ký số XAdES-BES | **3.0 / 10** | `ProvideInvoiceNoAsync` đếm `CountAsync + 1`, bỏ qua dải `TempInvoice` và không trừ `InvoiceLicense.QtyRemain`; ký số không sinh `<Signature>` XMLDSig/XAdES-BES; PDF hóa đơn strip dấu tiếng Việt bằng `ToAscii()`. |
| 5. Tuân thủ Pháp luật 2025–2026 (NĐ 70, TT 32, QĐ 1306) | **2.5 / 10** | Vẫn cho "Hủy HĐ" trực tiếp sau `Accepted`; thiếu Hóa đơn Máy tính tiền (`206` + mã 23 ký tự `M...`); TB `04/SS-HĐĐT` ghi nhầm vào bảng `InvoiceGthItem`; thiếu `TCGP`/`TCTN`; XML đang ở `PBan 2.0.1` thay vì `2.1.0`. |
| 6. Đầy đủ Master Data 1:1 & UX Chuẩn Enterprise | **4.5 / 10** | `MasterCatalogController` có 23 danh mục nhưng cắt cụt 60–75% cột thật, khóa cứng `pageSize = 15`; thiếu hẳn `TCGP/TCTN`, `PosTerminal`, `TypeCode`, `ErrorCqt`, `PaymentMethod`, `Unit`, `Ward 2025`, `Param`, `ServicePackage/DiscountCode`. |
| 7. Báo cáo Quản trị, Doanh thu, Đối soát & BI | **3.0 / 10** | `ReportsHubPage` chỉ có 4 bảng phẳng, header in thô camelCase JS (`k1TongSo`), `BC-26/AC` tính nhầm `Rejected` là `Xóa bỏ`, không có biểu đồ, không đối soát VNPay/Doanh thu/Đại lý/VAT/SLA. |
| 8. Bảo mật API, RBAC Enforcement & Mã hóa CKS | **2.0 / 10** | **Lỗ hổng nghiêm trọng:** `ApiV1*` hoàn toàn không gắn `[Authorize]` hay filter `Sys_Access`; API `GetNntCks` (`ApiV1Controller.cs:139`) trả thẳng `CtsPwd` dạng plaintext; VNPay hash dùng `MD5` với chuỗi secret cứng `"MINITVAN_VNP_SECRET"`. |

---

### 1.4 Chẩn đoán chi tiết 7 lỗ hổng chí mạng khiến nghiệp vụ hiện tại còn nông

1. **Động cơ truyền nhận TCT chỉ là hàm giả lập đồng bộ 40 dòng (`Services/TvanService.cs:2067-2108`):**
   - `TransmitAsync` chỉ kiểm 3 điều kiện đơn giản rồi lập tức gán `InvoiceStatus.Accepted`, sinh `TctCode`, ghi cả `MsgDir.Out (300)` và `MsgDir.In (202)` trong 1 lần `SaveChangesAsync`.
   - Không có `Outbox` chuyển trạng thái thật (`SIGNED` → `QUEUED` → `SENT_TCTN` → `TCTN_ACK_1000` → `CQT_RECEIVED_102` → `CQT_ACCEPTED_103/202` | `CQT_REJECTED_204`), không hỗ trợ adapter kết nối **CyberLotus/BillGate Kafka** hay **Hilo API**, không xử lý phản hồi kỹ thuật `1001/1002/1003/1008` hay thông điệp `999`.
2. **Đứt gãy giữa Cấp số (`TempInvoice`), Tiêu thụ Hạn mức (`InvoiceLicense`) và Ký số (`InvoicesPage` vs `Wave4`):**
   - `ProvideInvoiceNoAsync` (`Services/TvanService.cs:2159-2174`) cấp số bằng `db.Invoices.CountAsync(...) + 1`. Điều này khiến 2 request đồng thời cấp trùng số, **không kiểm tra `TempInvoice.Status == "ISSUED"`**, **không kiểm tra vượt `EndInvoiceNo`**, và **không bao giờ tăng `LastInvoiceNo`/`QtyUsed` hay trừ `InvoiceLicense.QtyRemain`**.
   - `SignInvoiceAsync` (`Services/TvanService.cs:1488`) cho phép ký cả hóa đơn chưa cấp số (`No == ""`), trong khi `TurboBWave4Service.SignInvoiceESignAsync` (`Services/TurboBWave4Service.cs:970-1026`) lại set thẳng `Status = Accepted` bỏ qua kiểm tra `Nnt.RegStatus` và logic `TransmitAsync`.
3. **Vi phạm trực diện Nghị định 70/2025/NĐ-CP & Thông tư 32/2025/TT-BTC:**
   - **Cho phép hủy tùy tiện hóa đơn đã phát hành:** `InvoicesPage.jsx:768` hiển thị nút `Hủy HĐ` và `CancelAsync` (`Services/TvanService.cs:2110`) cho phép chuyển `Accepted` → `Cancelled` mà không có văn bản CQT / biên bản thỏa thuận bắt buộc.
   - **TB `04/SS-HĐĐT` đi nhầm bảng:** `ErrorNotice04Modal` (`InvoicesPage.jsx:1214`) ghi bản ghi sai sót vào `/mst-guitonghop/invoice-gth` (`InvoiceGthItem` — bảng chi tiết Bảng tổng hợp TD400!), dẫn đến lẫn lộn dữ liệu giữa Thông báo sai sót mẫu `04/SS-HĐĐT` (thông điệp `300`/`301`) và Bảng tổng hợp `01/TH-HĐĐT` (thông điệp `400`).
   - **Thiếu toàn bộ luồng Máy tính tiền (MTT - Thông điệp `206`):** Không có quản lý máy POS, dải mã CQT 23 ký tự (`M{C2}-{YY}-{5kýtự}-{11số}`), ký hiệu C2 mở rộng `1..9`, không có thông điệp `206` và bảng kê điều chỉnh/thay thế 1-N hóa đơn (`TCHDon = 3, 4`).
   - **Chưa tích hợp TCGP / TCTN 2026:** Chưa có bảng `Mst_OrganizationTCGP`, `Mst_OrganizationTCTN`, `Mst_TVANInteg`, thiếu luồng chọn đa TCGP/TCTN trong tờ khai `01/ĐKTĐ-HĐĐT` (`TD100`) và tự động cập nhật `MSTTCTN_Out`/`MSTTCTN_In` sau phản hồi `103`.
4. **PDF Hóa đơn hỏng dấu tiếng Việt & XML chưa ký XAdES-BES:**
   - `TvanService.BuildInvoicePdfBytes` (`Services/TvanService.cs:5579-5658`) dùng hàm `ToAscii()` xóa sạch dấu tiếng Việt (biến chữ có dấu thành không dấu), hardcode font `/Helvetica` Type1, không render được QR Code hay Logo, và cắt mất hàng hóa từ dòng thứ 16 trở đi.
   - `BuildInvoiceXml` (`Services/TvanService.cs:5552`) xuất `PBan 2.0.1` (chưa lên `2.1.0` theo QĐ 1306/2025) và thẻ `<DSCKS><NBan>` chỉ là metadata text, chưa có chữ ký số XMLDSig/XAdES-BES hợp chuẩn (`SignedInfo`, `DigestValue`, `SignatureValue`, `X509Certificate`, `SigningTime`).
5. **Lỗi công thức nghiệp vụ ở Báo cáo & Tài chính:**
   - `GetInvoiceUsageReportAsync` (`Services/TvanService.cs:3882`) gán nhầm `InvoiceStatus.Rejected` (CQT từ chối) vào cột `K2TotalDel` (Số lượng hóa đơn xóa bỏ), làm sai lệch hoàn toàn báo cáo `BC-26/AC`.
   - `ProcessVnPayReturnAsync` (`Services/TvanService.cs:4218-4339`) hash bằng `MD5` với secret hardcode `"MINITVAN_VNP_SECRET"` thay vì `HMAC-SHA512` cấu hình qua biến môi trường, và bản thân nó chỉ cộng `Nnt.QtyLicense` mà không cộng `InvoiceLicense.QtyRemain` (chỉ được bù đắp nếu gọi qua endpoint `RemainingScreensServices`).
   - Chưa có bảng và luồng tính **Hoa hồng Đại lý** (`Mst_Dealer`), **Xuất hóa đơn cước tự động** sau khi khách hàng thanh toán gói bản quyền, và **Đối soát IPN VNPay ↔ Đơn hàng ↔ Quỹ License**.
6. **Không có Bảo mật API & Thực thi Phân quyền (RBAC Bypass 100%):**
   - `AppDbContext` có `SysUserAccount`, `SysGroup`, `SysObject`, `SysAccess`, `SysUserInGroup`, nhưng **0/363 REST API endpoints** có kiểm tra JWT/Cookie phiên hay quyền `ObjectCode` từ `SysAccess`. Ngoài ra `ApiV1Controller.GetNntCks` (`Controllers/ApiV1Controller.cs:139`) lộ trực tiếp mật khẩu file chứng thư số `CtsPwd` trong JSON response.
7. **Màn hình Master Data bị rút gọn & UI lai tạp (HTML/Razor + React):**
   - `NntsPage.jsx`, `ServiceRegisterPage.jsx`, `ReportsHubPage.jsx`, `TempInvoicesPage.jsx` thiếu phân trang `15/25/50` và bộ lọc chuẩn. `MasterCatalogPage` khóa cứng `pageSize = 15`, rút gọn chỉ 5–10 cột/bảng. Vẫn duy trì 150 `.cshtml` và 125 `.html` tĩnh trên server.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END)

### 2.1 Sơ đồ Luồng Tổng thể & Máy trạng thái Truyền nhận TVAN (`flowchart TD`)

```mermaid
flowchart TD
    A["1. Onboarding NNT & Tờ khai 01/ĐKTĐ-HĐĐT (TD100)"] -->|"Chọn TCGP/TCTN + Gắn CKS"| B["Ký số TD100 (USB Token / HSM)"]
    B --> C["Gửi CQT (MLTDiep=100) -> Chờ 102 -> Kết quả 103"]
    C -->|"103 Chấp nhận"| D["Kích hoạt NNT + Gán MSTTCTN_Out/In + Cấp dải số (TempInvoice)"]
    C -->|"103 Từ chối"| A1["Sửa hồ sơ & Nộp lại TD100"]

    D --> E["2. Khởi tạo Hóa đơn (Web SPA / Excel / DMS / API / POS MTT)"]
    E --> F{"Kiểm tra Khóa kỳ, CKS hiệu lực & Quỹ số?"}
    F -->|"Hết Quota / Khóa kỳ / CKS hết hạn"| F1["Chặn phát hành + Cảnh báo nạp gói / gia hạn CKS"]
    F -->|"Hợp lệ"| G["LOCK & Cấp số liên tục từ TempInvoice (DRAFT -> NUMBERED)"]
    G --> H["Trừ tạm giữ Quota InvoiceLicense & Sinh XML PBan 2.1.0"]
    H --> I["Ký số XAdES-BES (Token / Server HSM) -> SIGNED"]

    I --> J{"Phân loại phương thức gửi"}
    J -->|"HĐ Có mã / Không mã gửi ngay"| K["Outbox Queue -> Adapter TCTN (BillGate/Hilo) (MLTDiep=200/203)"]
    J -->|"HĐ Máy tính tiền (MTT)"| K2["Cấp mã 23 ký tự M... tại POS -> Gom cuối ngày (MLTDiep=206)"]
    J -->|"Xăng dầu / Đặc thù gửi tổng hợp"| K3["Gom theo kỳ N/T/Q -> Ký TD400 (MLTDiep=400)"]

    K --> L{"TCTN ACK (1000..1008)"}
    K2 --> L
    K3 --> L

    L -->|"ACK Lỗi 1001/1002/1008"| L1["Retry Exponential Backoff (tối đa 3 lần) -> Dead-Letter Queue + Alert SLA"]
    L -->|"ACK Lỗi 1003 (Data Changed)"| L2["Chặn gửi trùng -> Yêu cầu tái tạo & ký lại XML"]
    L -->|"ACK 1000 OK"| M["CQT Tiếp nhận (102/201) -> Chờ kết quả xử lý"]

    M -->|"Quá SLA 15 phút (200) / 24h (206)"| M1["Cảnh báo SLA Escalation & Chủ động Poll tra cứu CQT"]
    M -->|"CQT Chấp nhận (202/103)"| N["Cấp MCCQT -> ACCEPTED -> Chốt trừ Quota + Render PDF (PdfSharpCore) + Gửi Email + Push Webhook"]
    M -->|"CQT Từ chối (204)"| O["REJECTED -> Lưu TctMaLoi/TctLyDo -> Hoàn tác trạng thái / Lập HĐ mới hoặc TB 04/SS"]

    N --> P{"Phát sinh Sai sót sau phát hành (NĐ 70/2025)"}
    P -->|"Sai sót thông tin / Giải trình / Hủy theo yêu cầu CQT"| Q["Lập TB 04/SS-HĐĐT (MLTDiep=300) + Đính kèm Biên bản -> Gửi CQT (301/302)"]
    P -->|"Thay thế 1-1 hoặc 1-N (kèm Bảng kê)"| R["Tạo HĐ Thay thế (TCHDon=1/3) -> Đánh dấu FlagReplaced=1 trên HĐ gốc"]
    P -->|"Điều chỉnh Tăng/Giảm/Thông tin (1-1 hoặc 1-N)"| S["Tạo HĐ Điều chỉnh (TCHDon=2/4) -> Đánh dấu FlagAdjusted=1 trên HĐ gốc"]
    Q --> T["Khóa kỳ kê khai & Ghi Sổ cái Thuế / Báo cáo BC-26/AC"]
    R --> G
    S --> G
```

---

### 2.2 Chi tiết 8 Luồng Nghiệp vụ Cốt lõi, Máy trạng thái & Xử lý Ngoại lệ

#### Luồng A: Onboarding NNT, Quản lý Chữ ký số & Tờ khai `01/ĐKTĐ-HĐĐT` (TD100 → 102 → 103)
- **Máy trạng thái `Nnt.RegisterStatus` / `HistRegisterService.TThai`:**
  `DRAFT` → `SIGNED` → `SENT_100` → `TCTN_ACK_1000` → `CQT_RECEIVED_102` → `CQT_ACCEPTED_103` | `CQT_REJECTED_103` → (nếu ngừng dịch vụ `03-ĐK/T-VAN`) → `SUSPENDED` / `STOPPED`.
- **Logic nghiệp vụ bắt buộc:**
  1. Bắt buộc kiểm tra đủ thông tin pháp lý theo QĐ 1306/2025: MST checksum 10/13 số, `PresentBy`, `DateOfBirth` (≤ ngày hiện tại), `Gender` (`0/1`), `PresentIdType` (`CCCD`/`HOCHIEU`/`MADONVI`), `PresentIdNo`, địa bàn hành chính (`ProvinceCode`/`WardCode` 2025), cơ quan thuế quản lý (`GovTaxID` Cục Thuế 2025).
  2. Tờ khai `01/ĐKTĐ-HĐĐT` cho phép chọn nhiều **TCGP** (Tổ chức giải pháp — mặc định giải pháp VinaTVAN) và **TCTN** (Tổ chức truyền nhận đầu ra/vào như CyberLotus, Hilo, EFY), chọn hình thức hóa đơn (`CMa`, `KCMa`, `CMTMTTien` — Máy tính tiền) và phương thức chuyển dữ liệu (`PTGHDon`).
  3. **Quy tắc cập nhật tự động sau `103`:** Chỉ khi nhận phản hồi `MLTDiep = 103` với `KQXL = 1` từ Cục Thuế, hệ thống mới chuyển `Nnt.RegStatus = Registered`, `TctStatus = "1"`, và cập nhật tự động `MstTctnOut` / `MstTctnIn` trên `Mst_NNT` & `Mst_TVANInteg`.
  4. **Quản lý Chữ ký số (`Mst_OrgCKS`):** Hỗ trợ 2 chế độ: **USB Token (Client Signer)** và **Server HSM / Cloud CA** (theo NĐ 23/2025/NĐ-CP). Lưu khóa `.pfx` / HSM credential bằng AES-256 Envelope Encryption; API GET tuyệt đối chỉ trả `HasPassword: true/false`, không bao giờ trả `CtsPwd`! Khi kiểm tra trước lúc ký: chặn ngay nếu `CaEffDTimeUtcEnd < UtcNow` hoặc CKS chưa khai báo trong tờ khai `01/ĐKTĐ-HĐĐT` đang hiệu lực.
  5. **Ngừng dịch vụ (`03-ĐK/T-VAN`):** Khi hồ sơ `NntServiceStopRequest` chuyển sang `CQT_ACCEPTED`, tự động khóa quyền phát hành hóa đơn mới của MST đó (`FlagActive = "0"` cho phát hành, vẫn giữ quyền tra cứu/xuất báo cáo lưu trữ 10 năm theo Luật Kế toán).

#### Luồng B: Quản lý Mẫu Hóa đơn (`TempInvoice`) & Khóa Nguyên tử Dải số + Hạn mức (`InvoiceLicense`)
- **Máy trạng thái `TempInvoice.Status`:** `DRAFT` → `ISSUED` (khi CQT đã duyệt `01/ĐKTĐ-HĐĐT` và ngày hiện tại ≥ `EffDateStart`) → `INACTIVE` (tạm ngưng) | `EXHAUSTED` (hết dải số) | `CANCELLED` (hủy dải chưa dùng).
- **Quy tắc chuẩn Thông tư 32/2025/TT-BTC:**
  - `FormNo` (`1..9` theo Điều 5 TT 32/2025) + `Symbol` 6 ký tự (`C`/`K` + `25`/`26` + `T`/`D`/`L`/`M`/`N`/`B`/`G`/`H` + 2 ký tự tự đặt, trong đó ký tự `M` dành riêng cho Máy tính tiền).
- **Cơ chế Cấp số & Trừ Quota Nguyên tử (Atomic Lock — chấm dứt cấp trùng số):**
  1. Cấm tuyệt đối đếm `Invoices.Count() + 1`. Khi cấp số cho hóa đơn `Draft`:
     - Thực hiện cập nhật nguyên tử có kiểm soát concurrency (`RowVersion`) trên `TempInvoices`: chỉ cấp `LastInvoiceNo + 1` khi `Status = 'ISSUED' AND QtyRemain > 0 AND LastInvoiceNo < EndInvoiceNo`, đồng thời cập nhật `LastInvoiceNo`, `QtyUsed += 1`, `QtyRemain -= 1`.
     - Kiểm tra đồng thời `InvoiceLicense`: `QtyRemain > 0` và `ExpiryDate >= Today` (trên gói `PackageOrder`). Khi cấp số thành công, cộng `TotalQtyIssued` / trừ tạm giữ; khi `Accepted` (`202`), chốt `TotalQtyUsed += 1, QtyRemain -= 1`. Nếu hóa đơn bị lỗi `204` trước khi cấp mã CQT, ghi nhận số lỗi vào sổ theo dõi để lập lại/thay thế chuẩn `BC-26/AC` (không sinh lỗ hổng số không giải trình).
  2. **Kiểm tra ngày lập hóa đơn liên tục:** Trong cùng một `(NntId, FormNo, Symbol)`, số hóa đơn lớn hơn không được phép có `IssuedDate` nhỏ hơn hóa đơn đã cấp số liền trước (`InvoiceNo_{n}.IssuedDate >= InvoiceNo_{n-1}.IssuedDate`) — quy tắc sống còn khi quyết toán thuế!

#### Luồng C: Vòng đời Hóa đơn Đầu ra (`1VAT / NVAT / CKTM / HDBH / Đặc thù`), Ký số XAdES-BES & Render PDF Tiếng Việt
- **Máy trạng thái `Invoice.Status` (thay thế enum 5 trạng thái sơ khai bằng chuẩn 8 trạng thái tường minh):**
  `DRAFT` → `NUMBERED` (Đã cấp số `SHDon`) → `SIGNED` (Đã ký XAdES-BES) → `QUEUED` (Trong Outbox truyền nhận) → `SENT_TCTN` (Đã đẩy sang TCTN/BillGate/Hilo) → `CQT_RECEIVED` (Mã `102`/`201`) → `ACCEPTED` (Mã `202`/`103`, có `MCCQT`) | `REJECTED` (Mã `204`, kèm `TctMaLoi`/`TctLyDo`/`TctCachXuLy`).
  *Chú ý:* Sau `ACCEPTED`, **KHÔNG CÓ** chuyển trạng thái tự do sang `CANCELLED`! Chỉ chuyển sang `VOIDED_BY_TAX_AUTH` (khi có quyết định CQT/TB `04/SS` loại hủy được CQT duyệt `301`), hoặc giữ `ACCEPTED` và gắn cờ `FlagAdjusted = "1"` / `FlagReplaced = "1"`.
- **Quy tắc dữ liệu theo QĐ 1306/2025 & TT 32/2025:**
  - Sinh XML phiên bản **`PBan = 2.1.0`**.
  - Hỗ trợ đủ 9 tính chất dòng hàng hóa (`GOODS`, `PROMOTION`, `DISCOUNT`, `FEES`, `PHI`, `NOTES`, `VEHICLE` bắt buộc số khung `ProductId` & số máy `InvoiceDcf1`, `TRANSPORT` bắt buộc biển kiểm soát/chặng, `DIGITALTRANSPORT` bắt buộc thông tin giao dịch TMĐT).
  - Hỗ trợ đầy đủ thông tin người mua cá nhân/tổ chức không MST: `GovIDType` (`CCCD` 12 số, `HOCHIEU`, `MADONVI` mã đơn vị quan hệ ngân sách 7 ký tự).
  - **Ký số chuẩn XAdES-BES:** Tích hợp `SignedXml` (.NET `System.Security.Cryptography.Xml`) nhúng thẻ `<Signature>` + `<Object><QualifyingProperties><SignedProperties><SigningTime>...` vào đúng vị trí `<DSCKS><NBan>` trong XML, tính `SHA-256` digest bất biến (phát hiện lỗi `1003 Data Changed` trước khi gửi).
  - **Bản thể hiện PDF chuẩn tiếng Việt trên Render 512MB:** Thay thế hoàn toàn hàm ASCII thủ công bằng **`PdfSharpCore`** (100% managed C#, 0MB native memory leak) + font **`DejaVu Sans`** Unicode tiếng Việt, nhúng Logo doanh nghiệp (`MediaAsset`), QR Code chuẩn TCVN 7322:2009 / QĐ 1306, khung chữ ký số xanh (`Signature Valid · Ngày ký · Serial CA`), phân trang tự động khi hóa đơn có 20–500 dòng hàng hóa, đóng dấu watermark `"HÓA ĐƠN CHUYỂN ĐỔI TỪ HÓA ĐƠN ĐIỆN TỬ"` khi gọi hành động In chuyển đổi (`FlagChange = 0`), và watermark `"ĐÃ BỊ THAY THẾ / ĐIỀU CHỈNH"` nếu `FlagReplaced/FlagAdjusted = 1`.

#### Luồng D: Cổng Truyền nhận Bất đồng bộ (Outbox + TCTN Adapter + Retry/DLQ + SLA Escalation)
- **Kiến trúc truyền nhận thực tế thay thế `TransmitAsync` giả lập:**
  1. Mọi gói tin gửi CQT (`TD100`, `TD200`, `TD203`, `TD206`, `TD300` 04/SS, `TD400`) được ghi vào bảng bền vững **`TvanOutboxMessage`** kèm `MTDiep` duy nhất, `MLTDiep`, `XMLBase64`, `XmlSha256`, `TctnProvider` (`CYBER_KAFKA` | `HILO_API` | `SIMULATOR_UAT`), `NextRetryAt`, `RetryCount`, `SlaDeadlineAt`.
  2. Background Worker (`IHostedService`) đọc hàng đợi `Outbox`, đẩy qua kênh cấu hình của NNT (`Mst_TVANInteg.MstTctnOut`):
     - Nếu `CYBER_KAFKA`: Produce vào Topic IN và lắng nghe Topic OUT xử lý `MaLoaiTb = 10001` (BillGate ACK `1000..1008`) và `MNGui = TCT` (`102`, `103`, `202`, `204`, `301`).
     - Nếu `HILO_API`: Gọi REST API Hilo UAT/Prod + xác thực HMAC/Token và nhận Webhook callback vào `POST /api/v1/gateway/tctn/callback`.
     - Nếu `SIMULATOR_UAT` (môi trường test): vẫn đi qua đúng state machine bất đồng bộ (`Outbox` → `ACK 1000` → `102` → `202/204`) với cấu hình kịch bản test (cho phép test cả case `204`, `1003`, `timeout SLA`).
  3. **Xử lý Ngoại lệ & Retry Policy:**
     - Lỗi mạng / HTTP 5xx / `1001`: Retry theo Exponential Backoff (`30s → 2m → 10m`, tối đa 3 lần). Sau 3 lần đẩy vào **Dead-Letter Queue (`DLQ`)** + tạo alert cho `TVAN_OPS`.
     - Lỗi `1002` (Trùng `MTDiep`): Truy vấn trạng thái giao dịch gốc theo `MTDiep` để đồng bộ lại kết quả (Idempotency), không sinh hóa đơn trùng.
     - Lỗi `1003` (Dữ liệu thay đổi sau khi ký) hoặc `1008` (Sai XSD): **Không retry**, chuyển ngay `REJECTED_SCHEMA`, hiển thị nút **"Kiểm tra XSD & Ký lại"** cho kế toán.
  4. **SLA Escalation:**
     - Thông điệp `200` quá **15 phút** ở trạng thái `SENT_TCTN` / `CQT_RECEIVED_102` chưa có `202/204`: tự động gọi API tra cứu chủ động lên TCTN; quá **60 phút** đẩy thông báo khẩn (`NotifyNotifyDtl` + Badge đỏ trên Dashboard) cho `TVAN_OPS`.

#### Luồng E: Xử lý Sai sót Sau Phát hành Chuẩn NĐ 70/2025/NĐ-CP & TT 32/2025/TT-BTC
- **Bỏ nút "Hủy HĐ" tùy tiện sau phát hành.** Mọi xử lý sai sót sau `ACCEPTED` bắt buộc đi qua 1 trong 3 nhánh hợp pháp:
  1. **Thông báo Sai sót Mẫu `04/SS-HĐĐT` (Thực thể riêng `ErrorNotice04Ss`, Thông điệp `300` → Phản hồi `301`/`302`):**
     - Dùng khi: (a) Sai tên/địa chỉ người mua không sai MST & không sai tiền (`Tính chất = 4: Giải trình`); (b) Thông báo hóa đơn lập sai đã điều chỉnh/thay thế (`Tính chất = 2, 3`); (c) Hủy khi có yêu cầu/xác nhận CQT (`Tính chất = 1` — bắt buộc đính kèm File Biên bản thỏa thuận/Văn bản CQT vào `MediaAsset`).
     - Hỗ trợ gom nhiều hóa đơn sai sót vào 1 tờ khai `04/SS-HĐĐT`, ký số XAdES-BES, gửi `MLTDiep = 300`, nhận phản hồi CQT (`301`: Tiếp nhận, `302`: Chấp nhận/Từ chối từng dòng HĐ).
  2. **Hóa đơn Điều chỉnh (`SourceInvoiceCode = INVOICEADJ`):**
     - Hỗ trợ **Điều chỉnh 1-1** (`TCHDon = 2`) và **Điều chỉnh 1-N nhiều hóa đơn kèm Bảng kê** (`TCHDon = 4`, bắt buộc `SBKCLQuan`, `NBKCLQuan`).
     - Hỗ trợ 3 tính chất: `ADJ_INCREASE` (ghi dương phần chênh lệch tăng), `ADJ_DECREASE` (ghi âm `(-)` phần chênh lệch giảm — kiểm tra không được giảm vượt quá giá trị hóa đơn gốc!), `ADJ_INFO` (điều chỉnh thông tin tiền = 0).
     - **Rào chắn:** Không cho lập điều chỉnh đè lên hóa đơn có `FlagReplaced = "1"` hoặc `Status != Accepted`. Cho phép điều chỉnh nhiều lần trên cùng 1 hóa đơn gốc nhưng hệ thống tự động tính **Giá trị lũy kế sau điều chỉnh (`Effective Net Value = Gốc + Σ Điều chỉnh`)** để hiển thị và lên Sổ cái Thuế chính xác!
  3. **Hóa đơn Thay thế (`SourceInvoiceCode = INVOICEREPLACE`):**
     - Hỗ trợ **Thay thế 1-1** (`TCHDon = 1`) và **Thay thế 1-N nhiều hóa đơn kèm Bảng kê** (`TCHDon = 3`).
     - Bắt buộc đính kèm **Biên bản thỏa thuận** (hoặc ký số thỏa thuận điện tử) giữa Bên bán – Bên mua theo NĐ 70/2025.
     - Ngay khi HĐ Thay thế đạt `ACCEPTED (202)`, tự động đánh dấu `FlagReplaced = "1"` và ghi `ReplacedByInvoiceId` trên (các) hóa đơn gốc, đồng thời trừ khỏi doanh thu hiệu lực trên Báo cáo Thuế GTGT để tránh tính trùng doanh thu!

#### Luồng F: Hóa đơn Khởi tạo từ Máy Tính Tiền (`206`) & Bảng Tổng hợp (`TD400`)
- **Hóa đơn Máy Tính Tiền (MTT):**
  1. Khai báo điểm bán / quầy thu ngân trong `Mst_PosTerminal` (gán mã CQT 5 ký tự do Cục Thuế cấp khi duyệt `01/ĐKTĐ-HĐĐT` mục `CMTMTTien = 1`).
  2. POS xuất hóa đơn tức thì không cần chữ ký số từng tờ, tự động cấp chuỗi 23 ký tự `MCCQT`: `M{C2}-{YY}-{5kýtự}-{11số}` (ví dụ `M1-26-A1B2C-00000000123`), in QR Code tại quầy.
  3. Worker định kỳ (hoặc nhân viên bấm "Đóng ca & Truyền `206`") gom các hóa đơn MTT trong ngày vào Thông điệp `MLTDiep = 206`, ký số tổng thể của doanh nghiệp và truyền lên CQT **chậm nhất trong cùng ngày** (SLA cảnh báo lúc 21:00 hằng ngày nếu còn hóa đơn MTT chưa gửi `206`!).
- **Bảng Tổng hợp Dữ liệu (`TD400`):**
  - Tự động quét và gom hóa đơn không mã thuộc diện gửi tổng hợp (`FlagGuiDD = 1`) theo kỳ `N` (Ngày — xăng dầu), `T` (Tháng), `Q` (Quý). Hỗ trợ sinh lần đầu (`BSLThu = 0`) và các lần bổ sung/sửa đổi (`BSLThu >= 1`) tham chiếu đúng `SoThongBao`/`NgayThongBao` nếu là sửa đổi theo `04/SS` (`TThai = 4, 5`).

#### Luồng G: Chuỗi Thương mại Gói Bản quyền, Khuyến mãi, Thanh toán VNPay & Hoa hồng Đại lý
1. Doanh nghiệp / Đại lý chọn `ServicePackage`, áp dụng mã giảm giá (`Inos_DiscountCode`) hoặc chương trình khuyến mãi (`PrmPromotion` — trừ ngân sách `BudgetVal` nguyên tử khi chốt đơn!).
2. Tạo `PackageOrder` (`Status = PENDING_PAY`), sinh link thanh toán **VNPay** ký bằng **`HMAC-SHA512`** (lấy `VnpTmnCode` & `VnpHashSecret` từ Environment/Secret Vault, tuyệt đối không hardcode).
3. Khi nhận VNPay IPN/Return hợp lệ (`ResponseCode == "00"` & chữ ký hợp lệ & số tiền khớp `vnp_Amount == TotalPrice * 100`, xử lý idempotent theo `VnpTxnRef`):
   - Cập nhật `PackageOrder.PaymentStatus = PAID`, ghi `PaymentOrderVnp`.
   - Cộng đồng bộ vào **`InvoiceLicense` (`TotalQty += qty, QtyRemain += qty`)** + ghi `InvoiceLicenseCreHist` + cập nhật hạn dùng gói.
   - **Tự động xuất Hóa đơn Cước Viễn thông/Phần mềm TVAN (`01GTKT`)** từ pháp nhân nhà cung cấp TVAN gửi email cho khách hàng.
   - **Tự động ghi nhận Sổ cái Hoa hồng Đại lý (`DealerCommissionLedger`)** dựa trên `Nnt.DlCode` và tỷ lệ chiết khấu theo cấp trong `Map_DealerDiscount` (`Chờ duyệt` → `Đã đối soát` → `Đã chi trả`).

#### Luồng H: Hóa đơn Đầu vào (`InvoiceInput`) & Liên thông Hệ sinh thái 36 App (Cross-App Handoffs)
1. **Tự động lấy Hóa đơn Đầu vào từ `MSTTCTN_In`:** Doanh nghiệp khai báo tích hợp TCTN đầu vào trên màn hình Tích hợp TVAN. Hệ thống định kỳ đồng bộ hóa đơn mua vào về `InvoiceInput`, xác thực chữ ký XAdES-BES + mã CQT với CQT/TCTN, tự động trừ **Quota Hóa đơn đầu vào** và gắn cờ cảnh báo nếu nhà cung cấp nằm trong danh sách rủi ro MST / hóa đơn đã bị thay thế/hủy (`FlagReplaced`/`04/SS`).
2. **Giao tiếp Liên ứng dụng (Cross-App Webhook & API):**
   - `QinvoiceLite` / `MiniDMS` / `MiniAccounting` / `MiniPOS` đẩy hóa đơn vào `POST /api/v1/gateway/invoices/submit` (kèm `Idempotency-Key` & `X-Api-Key`).
   - Sau khi `MiniTVAN` nhận `202` hoặc `204` từ CQT, **`WebhookDispatcherWorker`** ký payload bằng `HMAC-SHA256` và đẩy ngược kết quả (`InvoiceCode`, `No`, `Symbol`, `TctCode`, `PdfUrl`, `XmlUrl`, `Status`, `TctMaLoi`) về callback URL của ứng dụng nguồn (kèm retry 5 lần & log `WebhookDeliveryLog`).
   - `MiniHTC`: Đồng bộ danh mục NNT/Đại lý và đẩy sản lượng phát hành thực tế về KPI đại lý xe/dịch vụ.
   - `MiniSSO`: Xác thực OAuth2/OIDC Token và đồng bộ thay đổi user/tổ chức.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

### 3.1 Quy chuẩn Bắt buộc cho 100% Màn hình Master Data (Pure React SPA)
- **0 HTML tĩnh, 0 Razor View, 0 `<iframe>`:** Xóa bỏ toàn bộ 150 `.cshtml` và 125 `.html` ở `wwwroot/screens/`; mọi màn hình Master đều là React Component chuẩn trên `clientapp/` và hiển thị rõ ràng trong **Sidebar phân nhóm nghiệp vụ** (có ô tìm nhanh + `Ctrl+K`).
- **Đủ 1:1 Cột nghiệp vụ & Drawer Chi tiết + Form Modal Chuẩn:** Không cắt xén xuống 5–7 cột chung chung. Bảng hiển thị các cột trọng yếu + nút cột tùy chỉnh, Modal Thêm/Sửa hiển thị đầy đủ 100% trường nghiệp vụ chia theo tab/section, dùng `PickerField` liên kết khóa ngoại (FK) sống tới `Province`, `Ward`, `GovTaxID`, `Dealer`, `NNT`, `VATRate`, `TempGroup`.
- **Phân trang Chuẩn Enterprise:** Hỗ trợ chọn **`15 / 25 / 50` dòng/trang**, hiển thị `Trang X / Y · Tổng N bản ghi`, lọc server-side (không load toàn bộ bảng vào RAM rồi slice như `MasterCatalogController.LoadProjectedRowsAsync` hiện tại!).
- **Xuất Excel (`.xlsx`) & In/Tải PDF (`.pdf`):** Hiện ngay trên thanh công cụ đầu mỗi màn hình Master, gọi trực tiếp `ExportController` xuất toàn bộ dữ liệu đang lọc (không chỉ xuất 15 dòng của trang hiện tại!).

### 3.2 Đánh giá 23 Danh mục Hiện có trên `MasterCatalogController` (Cần Nâng cấp Lên Full 1:1)

| Mã Catalog hiện tại | Cột đang hiển thị / Tổng cột Entity | Lỗ hổng 1:1 cần bổ sung ngay |
|---|---:|---|
| `nnt-list` & `nnt-admin` | 7–8 / **45 cột** | Thiếu toàn bộ thông tin đại diện PL (`PresentBy`, `DateOfBirth`, `Gender`, `PresentIdNo`, `PresentIdType`), Kế toán trưởng, GPKD (`CertificateNo`, `IssueDate`, `IssueBy`), Tài khoản NH (`AccNo`, `BankName`), `MstTctnOut/In`, `WardCode`, `BizType/Field/Size`. |
| `nnt-cks` | 7 / **11 cột** | Thiếu cảnh báo số ngày còn lại (`DaysToExpire`), trạng thái xác thực chuỗi CA, ẩn/bảo mật `CtsPwd` bằng cờ `HasPin`. |
| `nnt-stop-service` | 7 / **13 cột** | Thiếu luồng ký số XML `03-ĐK/T-VAN`, `ContentSigned`, đính kèm quyết định CQT và hành động "Gửi CQT / Khóa MST". |
| `td400-esign` | 8 / **22 cột** | Thiếu `PBan`, `MSo`, `LDau`, `NLap`, `HDDIn`, `LHHoa`, xem XML `TD400` decode từ `XMLFileSpec`, đối soát `BSLThu`. |
| `gth-items` | 9 / **29 cột** | Thiếu `IidtlSpecCode`, `IidtlSpecName`, `IidtlUnitName`, `IidtlQty`, `VATDesc`, tham chiếu HĐ gốc `IiRefSign/FormNo/InvoiceNo`, `SoThongBao/NgayThongBao`. |
| `gth-logs` | 8 / **14 cột** | Thiếu `XMLFilePath`, `XMLTCTNPath`, `ReplyXMLPath`, `BSLThu`, trình xem XML 2 chiều gửi/nhận. |
| `mst-province`, `mst-district`, `mst-govtaxid` | 3–7 / **5–16 cột** | Thiếu trạng thái sáp nhập địa giới 2025, `GovTaxIDParent`, `GovTaxIDLevel`, `ContactEmail`, đồng bộ danh mục Cục Thuế mới (QĐ 381/QĐ-BTC 2025). |
| `mst-dealer` | 7 / **16 cột** | Thiếu phân cấp `DLCodeParent`, `DLBUCode`, `DLLevel`, `DLType`, `DLGovIDNumber`, tỷ lệ hoa hồng mặc định & số NNT đang quản lý (`CountMst`). |
| `sys-user`, `sys-group`, `sys-access`, `sys-module` | 4–8 / **7–29 cột** | `sys-user` thiếu `FlagDLAdmin`, `FlagNNTAdmin`, `FlagBG`, `ACId`, `OrganCode`; `sys-access` chỉ là 4 cột phẳng không có ma trận checkbox `MENU/BUTTON/FUNC` trực quan trên React! |

### 3.3 Đặc tả 14 Màn hình Master Data BẮT BUỘC Bổ sung / Chuẩn hóa Mới

| # | Tên Màn hình Master (React Route) | Bảng DB Nguồn (Legacy + 2026) | Cột & FK Bắt buộc (1:1) |
|---:|---|---|---|
| 1 | **Tổ chức Giải pháp (TCGP) & Tổ chức Truyền nhận (TCTN)** (`/master/tvan-providers`) | `Mst_OrganizationTCGP`, `Mst_OrganizationTCTN`, `Mst_TVANInteg` | `OrgCode` (PK), `OrgName`, `Mst` (10/14 ký tự), `ProviderType` (`TCGP`/`TCTN`), `ApiBaseUrl`, `KafkaTopicIn/Out`, `Protocol` (`KAFKA`/`REST`/`SOAP`), `EffDateStart`, `EffDateEnd`, `FlagConnect`, `FlagInit`, `SupportInputSync`, `FlagActive`. |
| 2 | **Quản lý Máy tính tiền (POS) & Dải mã CQT** (`/master/pos-terminals`) | `Mst_PosTerminal` *(Mới — TT 32/2025)* | `PosCode` (PK), `NntId` (FK → `Nnt`), `Mst`, `StoreCode`, `StoreName`, `StoreAddress`, `CqtPrefix5Char` (5 ký tự CQT cấp), `InvoiceTypeC2` (`1..9`), `LastSeq11Digits`, `DefaultFormNo`, `DefaultSymbol`, `AutoSync206Time`, `FlagActive`. |
| 3 | **Từ điển Thông điệp & Mã lỗi Cục Thuế** (`/master/cqt-codes`) | `Mst_TypeCode`, `Mst_ErrorCqt` | `TypeCode` (`100..999`, `1000..1008`), `TypeName`, `Direction` (`OUT`/`IN`/`ACK`), `IsRetryable`, `ErrorCode` (`204`, `1003`...), `ErrorTitle`, `SuggestedAction` (`TCTCachXuLy`), `SlaMinutes`, `FlagActive`. |
| 4 | **Khách hàng Người mua (Full 1:1)** (`/master/customers`) | `CustomerNnt` (`Mst_CustomerNNT`) | Đủ **27 cột**: `Mst` (FK bán), `CustomerNntCode` (Unique/MST), `CustomerNntName`, `CustomerMst`, `CustomerNntType` (FK → `MstCustomerNntType`), `CustomerNntAddress`, `ProvinceCode` (FK), `DistrictCode` (FK), `WardCode` (FK), `GovIdType` (`CCCD`/`HOCHIEU`/`MADONVI`), `GovId`, `CustomerNntDob`, `ContactName/Phone/Email`, `AccNo`, `BankName`, `FlagActive`. |
| 5 | **Hàng hóa, Dịch vụ & Số khung/Số máy** (`/master/products`) | `PrdProductId` + `Mst_Unit` | Đủ **28 cột**: `ProductId`, `SpecCode`, `MsSpecName`, `MspUnitCode` (FK → `Mst_Unit`), `MspUnitName`, `DefaultVatRateCode` (FK → `MstVatRate`), `DefaultUnitPrice`, `DtlType` (`GOODS`/`VEHICLE`/`TRANSPORT`...), `CustomField1` (Số máy), `ProductionDate`, `LotNo`, `WarrantyDuration`, `BrandName`, `FlagActive`. |
| 6 | **Phường / Xã Mới 2025 & Địa bàn 2 Cấp** (`/master/wards`) | `Mst_Ward` *(Mới — Địa giới 2025)* | `WardCode` (PK), `WardName`, `ProvinceCode` (FK → `MstProvince`), `DistrictCode` (nullable sau sáp nhập 2025), `GovTaxId` (FK → `MstGovTaxId` tương ứng), `EffectiveFrom` (`2025-07-01`), `FlagActive`. |
| 7 | **Hình thức Thanh toán chuẩn QĐ 1306** (`/master/payment-methods`) | `Mst_PaymentMethods` | `PaymentMethodCode` (PK: `TM`, `CK`, `TMCK`, `CTCN`, `TTDT`, `KTT`...), `PaymentMethodName`, `XmlTagValue`, `RequireBankInfo`, `FlagActive`. |
| 8 | **Danh mục Thuế suất GTGT** (`/master/vat-rates`) | `MstVatRate` *(Đã có DB, thiếu trên MasterCatalog)* | `VatRateCode` (`VAT10`, `VAT8`, `VAT5`, `VAT0`, `KCT`, `KKKNT`, `KHAC`), `VatRate`, `VatDesc`, `XmlTSuatTag`, `EffectiveFrom`, `EffectiveTo` (theo Nghị quyết giảm thuế 8%), `FlagActive`. |
| 9 | **Đơn vị tính (`Mst_Unit`)** (`/master/units`) | `Mst_Unit` *(Mới)* | `UnitCode` (PK), `UnitName`, `UnitNameEn`, `AllowDecimalQty`, `FlagActive`. |
| 10 | **Cấu hình Làm tròn & Cột hiển thị** (`/master/column-configs`) | `MstColumnConfig`, `Mst_DynamicComma` *(Có DB, thiếu UI)* | `TableName`, `ColumnName`, `ColumnFormat` (0..6 chữ số thập phân), `ThousandSeparator`, `DecimalSeparator`, `CurrencyCode` (FK), `FlagActive`. |
| 11 | **Trường tùy chỉnh Hóa đơn & Dòng hàng** (`/master/custom-fields`) | `InvoiceCustomField`, `InvoiceDtlCustomField` *(Có DB, thiếu UI)* | `FieldCode` (`InvoiceCF1..10`, `InvoiceDCF1..5`), `DisplayName`, `DBPhysicalType`, `Required`, `MaxLength`, `ShowInPdf`, `ShowInXmlTTKhac`, `FlagActive`. |
| 12 | **Gói cước, Bảng giá & Mã Khuyến mãi** (`/master/packages-promos`) | `ServicePackage`, `PrmPromotion`, `Inos_DiscountCode` | `PackageCode`, `PackageName`, `InvoiceQuantity`, `DurationMonths`, `UnitPrice`, `VatRate`, `LicenseType` (`INVOICE_OUT`/`INVOICE_IN`/`HSM`/`POS_MTT`), `PromoCode`, `DiscountRate/Amount`, `BudgetVal`, `UsedBudgetVal`, `ValidFrom/To`. |
| 13 | **Chính sách Hoa hồng & Chiết khấu Đại lý** (`/master/dealer-commissions`) | `Map_DealerDiscount`, `Mst_CommissionPolicy` *(Mới)* | `PolicyCode`, `DlCode` (FK → `MstDealer`), `PackageCode` (FK → `ServicePackage`), `CommissionRate` (%), `FixedBonus`, `TierMinQty`, `TierMaxQty`, `EffectiveFrom/To`, `FlagActive`. |
| 14 | **Tham số Hệ thống & Cấu hình Gateway** (`/master/system-params`) | `Mst_Param` *(Mới)* | `ParamCode` (PK: `TCTN_DEFAULT`, `SLA_MSG200_MIN`, `SLA_MTT206_HOUR`, `AUTO_LOCK_DAY`, `VNPAY_TMN_CODE`, `SMTP_PROVIDER`), `ParamGroup`, `ParamValue` (mask nếu `IsSecret = true`), `ParamDesc`, `FlagActive`. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Thay thế hoàn toàn 4 bảng thô trong `ReportsHubPage.jsx` bằng **10 Báo cáo Chuẩn Enterprise** chia 3 trụ cột, có **KPI Card tổng hợp, Biểu đồ SVG/Chart, Bộ lọc đa chiều, Phân trang 15/25/50, Drill-down tới chi tiết chứng từ, và Xuất Excel/PDF/XML**.

### 4.1 Nhóm Báo cáo Tuân thủ Cục Thuế & Kê khai (4 Báo cáo)

| Mã & Tên Báo cáo | Nguồn dữ liệu & Drill-down | Công thức Nghiệp vụ Chính xác | Biểu đồ & Định dạng Xuất |
|---|---|---|---|
| **1. `BC-26/AC` — Báo cáo Tình hình Sử dụng Hóa đơn** | `TempInvoice` + `Invoice` + `ErrorNotice04Ss` (Drill-down tới từng số hóa đơn trong dải) | `TonDauKy (K1) = EndNo - StartNo + 1 - DaSuDungTruocKy`<br>`TongSuDung (K2) = DaLapHopLe + XoaBo_Theo04SS + Mat_Chay_Hong + Huy_TheoCQT` *(Loại bỏ lỗi gán `Rejected` thành `Xóa bỏ`!)*<br>`TonCuoiKy (K3) = K1 + MuaTrongKy - K2` | Stacked Bar theo ký hiệu mẫu; Xuất `.xlsx`, `.pdf`, **`.xml` mẫu `102` (HTKK)**. |
| **2. `BK-01-1/GTGT` & `BK-01-2/GTGT` — Bảng kê Hóa đơn Đầu ra / Đầu vào** | `Invoice` (Status = `Accepted`) & `InvoiceInput` (Status = `APPROVED`) | Nhóm 6 rổ thuế suất (`KCT`, `KKKNT`, `0%`, `5%`, `8%`, `10%`):<br>`DoanhThuHieuLuc = Σ(HĐ Gốc không bị FlagReplaced) + Σ(HĐ Điều chỉnh Tăng) - Σ(|HĐ Điều chỉnh Giảm|)`<br>`ThueGTGTPhaiNop = Σ(ThueDauRa) - Σ(ThueDauVao_DuDieuKienKhauTru)` | Donut cơ cấu thuế suất + Bar so sánh Đầu ra vs Đầu vào theo tháng; Xuất `.xlsx` chuẩn mẫu 01-1/01-2, `.pdf`. |
| **3. `BC-04/SS` — Tổng hợp Xử lý Sai sót & Hóa đơn Liên quan** | `ErrorNotice04Ss` + `Invoice` (`SourceInvoiceCode IN (ADJ, REPLACE)`) | `TyLeSaiSot (%) = (SoHD_BiDieuChinh + SoHD_BiThayThe + SoHD_TB04SS) / TongHD_PhatHanh * 100`<br>`ChenhLechTienSauSaiSot = Σ(GiaTriHieuLucMoi) - Σ(GiaTriGoc)` | Bar phân loại nguyên nhân sai sót (Tính chất `1/2/3/4`); Xuất `.xlsx`, `.pdf`. |
| **4. `BC-01/TH` & `TD400` — Đối soát Bảng Tổng hợp theo Kỳ (N/T/Q)** | `MstGuiTongHop` + `InvoiceGthItem` + `MstGuiTongHopInfo` | Đối soát `TongTienGTH_DaGui` vs `TongTienHoaDonGocTrongKy`; theo dõi lần bổ sung `BSLThu >= 1` và chênh lệch sau điều chỉnh kỳ trước. | Timeline trạng thái nộp kỳ; Xuất `.xlsx`, `.pdf`, `.xml` TD400. |

### 4.2 Nhóm Báo cáo Vận hành Gateway & SLA Truyền nhận (2 Báo cáo)

| Mã & Tên Báo cáo | Nguồn dữ liệu & Drill-down | Công thức Nghiệp vụ Chính xác | Biểu đồ & Định dạng Xuất |
|---|---|---|---|
| **5. `BC-SLA-CQT` — Hiệu năng Truyền nhận Gateway & Phân tích Lỗi CQT** | `TvanOutboxMessage` + `TranMessage` + `Mst_ErrorCqt` (Drill-down tới Raw XML gửi/nhận) | `FirstPassYield (%) = SoHD_Nhan202_LanDau / TongHD_GuiLanDau * 100`<br>`AvgLatency_Giay = AVG(ThoiGian_202 - ThoiGian_Gui300)`<br>`P95_Latency_Giay = Percentile_95(T_202 - T_300)`<br>`SlaBreachCount = COUNT(T_HienTai - T_Gui > SLA_Minutes AND Status IN (SENT_TCTN, CQT_RECEIVED))` | Line chart Latency P50/P95 theo giờ + Pareto Top 10 mã lỗi (`204`, `1003`, `1008`) theo NNT; Xuất `.xlsx`, `.pdf`. |
| **6. `BC-MTT-206` — Đối soát Hóa đơn Máy tính tiền (POS → CQT)** | `Mst_PosTerminal` + `Invoice (MTT)` + `TvanOutboxMessage (MLTDiep=206)` | `TyLeTruyenTrongNgay (%) = SoHD_MTT_Gui206_TrongNgay / TongHD_MTT_PhatHanh * 100`<br>`TonChuaTruyen206 = COUNT(MTT_Invoice WHERE Sent206At IS NULL)` | Biểu đồ cột theo quầy POS & cảnh báo quầy chậm truyền cuối ngày; Xuất `.xlsx`, `.pdf`. |

### 4.3 Nhóm Báo cáo Doanh thu, Tài chính, Đại lý & Dự báo Rủi ro (4 Báo cáo)

| Mã & Tên Báo cáo | Nguồn dữ liệu & Drill-down | Công thức Nghiệp vụ Chính xác | Biểu đồ & Định dạng Xuất |
|---|---|---|---|
| **7. `BC-REV-PKG` — Báo cáo Doanh thu Gói bản quyền, Khuyến mãi & Tái tục** | `PackageOrder` + `ServicePackage` + `PrmPromotion` | `DoanhThuGop = Σ(Quantity * UnitPrice)`<br>`ChietKhauKM = Σ(DiscountAmount)`<br>`DoanhThuThuan = Σ(TotalPrice - VatAmount)` *(chỉ tính `PaymentStatus == PAID`)*<br>`RenewalRate (%) = SoNNT_MuaLai / SoNNT_HetHanTrongKy * 100` | Area chart doanh thu thuần theo tháng + Donut theo gói (`TVAN_300`, `TVAN_1000`, `MTT`, `HSM`); Xuất `.xlsx`, `.pdf`. |
| **8. `BC-RECON-VNPAY` — Đối soát Giao dịch Thanh toán VNPay ↔ Đơn hàng ↔ License** | `PaymentOrderVnp` + `PackageOrder` + `InvoiceLicenseCreHist` | `LechTien = (VnpAmount / 100) - PackageOrder.TotalPrice`<br>`PhanLoaiDoiSoat`: `MATCHED` (`SigValid=1 & Rsp=00 & LechTien=0 & DaCongLicense=1`) \| `PAID_NOT_PROVISIONED` (Tiền về nhưng chưa cộng quota!) \| `INVALID_SIG` \| `AMOUNT_MISMATCH`. | Bảng ngoại lệ highlight đỏ các dòng lệch; Xuất `.xlsx`, `.pdf`. |
| **9. `BC-DL-COMM` — Báo cáo Sản lượng & Hoa hồng Đại lý (`Mst_Dealer`)** | `MstDealer` + `Nnt` + `PackageOrder` + `DealerCommissionLedger` | `HoaHongGoc = DoanhThuThuan_DaiLy * TyLeChietKhau(Map_DealerDiscount)`<br>`ThuongVuotChiTieu = Nếu SanLuong >= TierMinQty -> +FixedBonus`<br>`ThucNhanDaiLy = HoaHongGoc + ThuongVuotChiTieu - ThueTNCN_KhauTru (nếu cá nhân)` | Bar xếp hạng Top Đại lý theo Doanh thu & NNT kích hoạt mới; Xuất `.xlsx`, `.pdf`. |
| **10. `BC-QUOTA-CKS` — Radar Dự báo Cạn Hạn mức License & Hết hạn CKS** | `InvoiceLicense` + `NntCks` + `Invoice` (tốc độ tiêu thụ 30 ngày gần nhất) | `TocDoTieuThuNgay = TongHD_30Ngay / 30`<br>`SoNgayConLai_DuKien = QtyRemain / MAX(TocDoTieuThuNgay, 0.1)`<br>`SoNgayHetHan_CKS = (CaEffDTimeUtcEnd - Today).TotalDays`<br>Nhãn rủi ro: `CRITICAL` (`<= 7 ngày` hoặc `< 50 số`), `WARNING` (`<= 30 ngày`), `SAFE`. | Bảng cảnh báo đa tầng + Action nút "Nhắc gia hạn Email" & "Tạo đơn gia hạn ngay"; Xuất `.xlsx`, `.pdf`. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1 Ma trận Phân quyền RBAC Chuẩn TVAN (Ánh xạ `Sys_Group` ↔ `Sys_Object`)

Mọi API dưới `/api/v1/*` **BẮT BUỘC** đi qua Middleware xác thực JWT / Session Cookie + Policy Filter `RequirePermission("OBJECT_CODE")` kiểm tra trong `SysAccess` (riêng `/healthz`, `/api/lookup/{code}`, `/api/v1/auth/login`, `/api/v1/gateway/vnpay/ipn`, `/api/v1/gateway/tctn/callback` có cơ chế HMAC/Token riêng):

| Vai trò (`Sys_Group`) | Phạm vi dữ liệu (`Tenant/MST Scope`) | Quyền Tạo/Sửa Nháp HĐ | Quyền Cấp số & Ký số (`TOKEN/HSM`) | Quyền Truyền CQT / Xử lý DLQ | Quyền `04/SS`, Điều chỉnh, Thay thế | Quyền Gói cước, Đối soát VNPay, Hoa hồng | Quyền Quản trị Master, `Sys_User`, `Sys_Access` |
|---|---|---|---|---|---|---|---|
| **1. `SYS_ADMIN`** (Quản trị Nền tảng TVAN) | Toàn bộ Tenants / Orgs | Xem (Audit) | Không ký thay NNT | Cấu hình TCGP/TCTN & Replay DLQ | Xem (Audit) | Toàn quyền cấu hình gói & đối soát | **Toàn quyền** (tạo Org, User, RBAC, Mst_Param) |
| **2. `TVAN_OPS`** (Vận hành Cổng Truyền nhận) | Toàn hệ thống (Read/Ops) | Không | Không | **Toàn quyền** giám sát Queue, Poll CQT, Replay DLQ, SLA | Xem & Hỗ trợ kiểm XML | Đối soát giao dịch lỗi VNPay | Xem Master địa bàn, lỗi CQT, cập nhật `Mst_TypeCode` |
| **3. `DEALER_ADMIN`** (Đại lý `Mst_Dealer`) | Các `Nnt` có `DlCode` thuộc đại lý | Không | Không | Xem log truyền nhận NNT thuộc mình | Không | Tạo đơn mua gói cho NNT, Xem báo cáo hoa hồng đại lý | Tạo NNT mới, đăng ký `CreateNetwork`, hỗ trợ `01/ĐKTĐ` |
| **4. `NNT_ADMIN`** (Giám đốc / Chủ DN NNT) | Chỉ `MST` (và chi nhánh con `MstParent`) của DN | Toàn quyền | **Toàn quyền** duyệt & ký số (HSM/Token) | Xem & gửi lại nếu lỗi `204` | **Toàn quyền** duyệt ký `04/SS`, Thay thế, Điều chỉnh | Mua gói bản quyền, xem quỹ License | Quản lý User nội bộ MST, quản lý CKS (`Mst_OrgCKS`), Khóa kỳ |
| **5. `CHIEF_ACCOUNTANT`** (Kế toán trưởng NNT) | Chỉ `MST` được phân | Toàn quyền | **Có** (theo ủy quyền CKS) | Gửi TCT & Xử lý lỗi `204` | **Lập & Trình ký** `04/SS`, Điều chỉnh, Thay thế | Xem quỹ License & Hóa đơn đầu vào | Quản lý Khách hàng, Hàng hóa, Mẫu HĐ, Xuất BC Thuế & Khóa kỳ |
| **6. `INVOICE_OPERATOR`** (Kế toán viên / Thu ngân) | Chỉ `MST` / `DepartmentCode` / `PosCode` | **Có** (Lập nháp, Import Excel, DMS) | Chỉ cấp số & đề nghị ký (hoặc POS MTT) | Không xóa/chỉnh sửa cấu hình TCTN | Chỉ lập nháp phiếu đề nghị sai sót (cần duyệt) | Không | Xem Danh bạ KH, Hàng hóa (chỉ đọc) |
| **7. `AUDITOR_READONLY`** (Kiểm toán / Thuế / Kiểm tra nội bộ) | Chỉ `MST` được cấp | Chỉ xem | Không | Chỉ xem Log & tải XML/PDF gốc | Chỉ xem lịch sử dấu vết sai sót | Chỉ xem Đối soát & Báo cáo | Không (chỉ xuất Excel/PDF/XML báo cáo) |

### 5.2 12 Quy tắc Tự động hóa (Automation Rules & Background Workers)

1. **`AUTO-01` — Đồng bộ Outbox & ACK Bất đồng bộ:** Worker chạy mỗi 2 giây đọc `TvanOutboxMessage (Status = QUEUED)`, đẩy qua `TctnAdapter` (Kafka/REST), ghi `Log_NKTN`, gắn trạng thái `SENT_TCTN`.
2. **`AUTO-02` — Retry Exponential Backoff & Dead-Letter:** Nếu nhận ACK lỗi mạng/tạm thời (`1001`, HTTP 5xx), tự động đặt lịch `NextRetryAt = Now + 30s * 4^RetryCount` (tối đa 3 lần). Vượt 3 lần chuyển `DLQ` + phát thông báo SLA cho `TVAN_OPS`.
3. **`AUTO-03` — Chủ động Tra cứu CQT khi quá SLA (`15 phút`):** Với hóa đơn ở trạng thái `SENT_TCTN` / `CQT_RECEIVED_102` quá 15 phút chưa có `202/204`, Worker chủ động gọi API tra cứu kết quả thông điệp từ TCTN.
4. **`AUTO-04` — Đồng bộ Cuối ngày Máy tính tiền (`206`):** Lúc `21:00` và `23:30` mỗi ngày, tự động quét hóa đơn MTT chưa gắn `Msg206OutboxId`; nếu doanh nghiệp bật chế độ `AutoBatch206 = true`, tự động đóng gói gửi thông điệp `206` bằng HSM, nếu chưa có HSM thì bắn cảnh báo đỏ ngay lên Dashboard & Email Kế toán trưởng.
5. **`AUTO-05` — Tự động kích hoạt `Mst_TVANInteg` sau `103`:** Khi nhận phản hồi `MLTDiep = 103 (Accepted)` cho tờ khai `01/ĐKTĐ-HĐĐT`, tự động cập nhật `Nnt.RegStatus = Registered`, `TctStatus = "1"`, `MstTctnOut`, `MstTctnIn` và mở khóa dải số `TempInvoice` từ `DRAFT` → `ISSUED` (nếu đến `EffDateStart`).
6. **`AUTO-06` — Radar Cảnh báo CKS & Hạn mức (`Quota Alert`):** Job hằng ngày `07:00`: quét `NntCks` sắp hết hạn (`30 / 15 / 7 / 1 ngày`) và `InvoiceLicense` còn `< 10%` hoặc `< 7 ngày dùng dự kiến` → đẩy `NotifyNotifyDtl` + gửi email nhắc tự động qua `SendMailTemplateLog`.
7. **`AUTO-07` — Khóa Kỳ Kê khai Tự động (`Auto Tax-Period Lock`):** Theo cấu hình `Mst_Param (AUTO_LOCK_DAY)`, sau ngày `20` tháng kế tiếp (kỳ tháng) hoặc ngày cuối tháng đầu quý sau (kỳ quý), tự động đặt `Invoice.IsLocked = true` cho tất cả hóa đơn `Accepted` trong kỳ đã kê khai để ngăn chặn mọi sửa đổi trái phép.
8. **`AUTO-08` — Tự động cấp License & Xuất Hóa đơn Cước sau VNPay IPN:** Ngay khi IPN VNPay `00` xác thực thành công `HMAC-SHA512`, tự động cộng `InvoiceLicense`, ghi `InvoiceLicenseCreHist`, sinh `DealerCommissionLedger`, và tạo nháp/phát hành hóa đơn GTGT cước dịch vụ gửi qua email khách hàng.
9. **`AUTO-09` — Đồng bộ Hóa đơn Đầu vào (`MSTTCTN_In`):** Job định kỳ 15 phút kéo hóa đơn mua vào mới từ TCTN đầu vào về `InvoiceInput`, đối chiếu MST bán (cảnh báo rủi ro hóa đơn), xác thực chữ ký XAdES-BES và đếm trừ quota đầu vào.
10. **`AUTO-10` — Webhook Đẩy ngược Hệ sinh thái:** Ngay khi hóa đơn chuyển `ACCEPTED (202)` hoặc `REJECTED (204)`, bắn `WebhookDelivery` (kèm chữ ký `HMAC-SHA256`) về hệ thống nguồn (`QinvoiceLite`, `MiniDMS`, `MiniAccounting`, `MiniPOS`, `MiniHTC`) với retry 5 lần.
11. **`AUTO-11` — Dọn dẹp & Thu hồi Số Giữ chỗ Bị lỗi:** Khi hóa đơn lỗi `204` hoặc `Draft` bị hủy trước khi cấp số, cập nhật chuẩn sổ theo dõi số để không làm lệch thống kê `BC-26/AC`.
12. **`AUTO-12` — Khóa NNT khi Ngừng dịch vụ `03-ĐK/T-VAN` Thành công:** Sau khi CQT chấp nhận tờ khai ngừng dịch vụ, tự động đóng quyền phát hành mới và khóa các `TempInvoice` còn tồn.

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2025–2026

- **Nghị định 70/2025/NĐ-CP & Thông tư 32/2025/TT-BTC:**
  - Tuyệt đối **cấm hủy tùy tiện hóa đơn đã cấp mã CQT** từ UI/API (chỉ hủy khi có văn bản CQT qua TB `04/SS` loại 1 có file đính kèm); mọi sai sót sau phát hành phải thực hiện qua Điều chỉnh / Thay thế / TB `04/SS-HĐĐT`.
  - Bắt buộc phân loại chính xác ký hiệu mẫu số `1..9`, hỗ trợ hóa đơn Máy tính tiền (`M{C2}-{YY}-{5kýtự}-{11số}` + Thông điệp `206`), bảng kê điều chỉnh/thay thế 1-N hóa đơn (`TCHDon = 3, 4`).
- **Quyết định 1306/QĐ-CT (13/06/2025):**
  - Chuẩn XML `PBan 2.1.0`, đủ các thẻ đặc thù (`TTHDLQuan`, `SBKCLQuan`, `NBKCLQuan`, `TTTCGP`, `TTTCTN`, thẻ định danh `CCCD`/`MADONVI`, tính chất `VEHICLE`/`TRANSPORT`/`DIGITALTRANSPORT`, thẻ chữ ký `<Signature>` chuẩn XAdES-BES).
- **Nghị định 23/2025/NĐ-CP về Chữ ký điện tử & Bảo mật PFX/HSM:**
  - **Loại bỏ ngay lỗ hổng trả `CtsPwd` qua API (`Controllers/ApiV1Controller.cs:139`)**. Mã hóa mật khẩu file PFX / PIN HSM bằng `IDataProtectionProvider` hoặc AES-256-GCM với Master Key từ biến môi trường; ghi `AuditTrailLog` bất biến cho mỗi lần sử dụng khóa HSM để ký.
- **Bảo mật Thanh toán & Hạ tầng Render Free 512MB:**
  - Chuyển VNPay sang **HMAC-SHA512** + Secret từ Environment Variable + kiểm tra chéo số tiền `vnp_Amount` và Idempotency Lock.
  - Chuyển bộ sinh PDF từng hóa đơn từ ASCII thủ công (và tránh phụ thuộc nặng SkiaSharp gây OOM trên container 512MB) sang **`PdfSharpCore`** thuần managed C# + font `DejaVu Sans` (`Dockerfile` giữ `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`).
  - **Không rò rỉ thương hiệu kế thừa cũ:** Đảm bảo 0 chuỗi thương hiệu cũ trên toàn bộ React SPA, XML (`<ttinNhaCCapDVu>VinaTVAN</ttinNhaCCapDVu>`), PDF, Excel, Email Template.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB DELTA, API, REACT SPA — WAVE 1/2/3)

### 6.1 Thiết kế DB Schema Delta (`AppDbContext` — PostgreSQL `minitvan` & SQLite)

#### A. Bảng mới cần bổ sung (16 bảng)
1. `TvanOutboxMessage`: `Id`, `OrgId`, `NntId`, `EntityType` (`TD100`/`TD200`/`TD206`/`TD300`/`TD400`), `EntityId`, `MTDiep` (Unique), `MLTDiep`, `TctnProvider`, `XmlBase64`, `XmlSha256`, `Status` (`QUEUED`/`SENT_TCTN`/`ACK_1000`/`CQT_102`/`COMPLETED`/`FAILED`/`DLQ`), `AckCode`, `CqtResponseCode`, `RetryCount`, `NextRetryAt`, `SlaDeadlineAt`, `LastError`, `CreatedAt`, `CompletedAt`.
2. `ErrorNotice04Ss` & `ErrorNotice04SsDtl`: `Id`, `OrgId`, `NntId`, `Mst`, `NoticeNo`, `NoticeDate`, `GovTaxId`, `GovTaxName`, `NoticeType` (`1:Mới`, `2:Bổ sung`), `MTDiep`, `TctRefNo`, `Status` (`DRAFT`/`SIGNED`/`SENT`/`ACCEPTED`/`REJECTED`), `XmlSignedBase64`, `SerialNumberCa`; Chi tiết: `InvoiceId`, `FormNo`, `Symbol`, `InvoiceNo`, `IssuedDate`, `CqtCode`, `LhdClQuan` (1/2/3/4), `Reason`, `AttachedMediaCode`, `CqtItemResult`.
3. `MstOrganizationTcgp`: `Id`, `OrgId`, `TcgpCode` (Unique), `TcgpName`, `Mst`, `FlagInit`, `EffDateStart`, `EffDateEnd`, `FlagActive`.
4. `MstOrganizationTctn`: `Id`, `OrgId`, `TctnCode` (Unique), `TctnName`, `Mst`, `Protocol` (`KAFKA`/`REST`), `ApiEndpoint`, `KafkaBootstrap`, `TopicIn`, `TopicOut`, `FlagConnect`, `SupportOut`, `SupportIn`, `FlagActive`.
5. `MstTvanInteg`: `Id`, `OrgId`, `NntId`, `Mst`, `MstTcgp`, `MstTctnOut`, `MstTctnIn`, `AutoSyncInput`, `LastSyncInputAt`, `FlagActive`.
6. `MstPosTerminal`: `Id`, `OrgId`, `NntId`, `Mst`, `PosCode` (Unique/Org), `StoreName`, `StoreAddress`, `CqtPrefix5Char`, `InvoiceTypeC2`, `FormNo`, `Symbol`, `LastSeq11Digits`, `AutoBatch206`, `FlagActive`.
7. `MstTypeCode`: `Id`, `OrgId`, `TypeCode` (Unique), `TypeName`, `Direction`, `IsRetryable`, `SlaMinutes`, `FlagActive`.
8. `MstErrorCqt`: `Id`, `OrgId`, `ErrorCode` (Unique), `Source` (`TCTN`/`CQT`), `Title`, `SuggestedAction`, `IsRetryable`, `FlagActive`.
9. `MstPaymentMethod`: `Id`, `OrgId`, `PaymentMethodCode` (Unique), `PaymentMethodName`, `XmlTagValue`, `FlagActive`.
10. `MstUnit`: `Id`, `OrgId`, `UnitCode` (Unique), `UnitName`, `UnitNameEn`, `AllowDecimalQty`, `FlagActive`.
11. `MstWard`: `Id`, `OrgId`, `WardCode` (Unique), `WardName`, `ProvinceCode`, `DistrictCode`, `GovTaxId`, `EffectiveFrom`, `FlagActive`.
12. `MstParam`: `Id`, `OrgId`, `ParamCode` (Unique), `ParamGroup`, `ParamValue`, `ParamDesc`, `IsSecret`, `FlagActive`.
13. `DealerCommissionLedger`: `Id`, `OrgId`, `DlCode`, `PackageOrderId`, `NntId`, `OrderAmount`, `CommissionRate`, `CommissionAmount`, `BonusAmount`, `Status` (`PENDING`/`APPROVED`/`PAID`), `PaidAt`.
14. `WebhookSubscription` & `WebhookDeliveryLog`: `Id`, `OrgId`, `AppName`, `CallbackUrl`, `SecretHash`, `EventsJson`, `IsActive`; Log: `DeliveryId`, `SubscriptionId`, `EventType`, `PayloadJson`, `HttpStatus`, `AttemptCount`, `NextRetryAt`, `LastError`.
15. `AuditTrailLog`: `Id`, `OrgId`, `UserCode`, `Action`, `EntityName`, `EntityKey`, `BeforeJson`, `AfterJson`, `IpAddress`, `CorrelationId`, `CreatedAt`.

#### B. Cột bổ sung vào bảng hiện có (Schema Delta)
- **`Invoice`:** Thêm `PosTerminalId` (nullable FK), `IsPosMtt` (bool), `MccqtMtt23` (varchar 23), `Msg206OutboxId` (nullable), `ReplacedByInvoiceId` (nullable), `AdjustedTotalAmount` (decimal 18,2), `SBKCLQuan` (varchar 50), `NBKCLQuan` (DateTime?), `XmlSignedBase64` (text), `XmlSha256` (varchar 64), `MstTcgp`, `MstTctnOut`, `RowVersion` (concurrency token).
- **`TempInvoice`:** Thêm `RowVersion` (concurrency token), `IsPosMtt` (bool), `EffDateEnd` (DateTime?), `MTDiep` (varchar 50), `TctRefNo` (varchar 50), `TctChapNhan` (varchar 5).
- **`InvoiceLicense`:** Thêm `InputTotalQty` (int), `InputQtyUsed` (int), `InputQtyRemain` (int), `ExpiryDate` (DateTime?), `RowVersion`.
- **`NntCks`:** Đổi `CtsPwd` → `CtsPwdEncrypted` (string?), thêm `SignProvider` (`USB_TOKEN`/`SERVER_HSM`/`CLOUD_CA`), `Thumbprint`, `PublicCertBase64`.
- **`HistRegisterService`:** Thêm `TcgpMstList` (string), `TctnMstList` (string), `SelectedTctnOutMst` (string), `SelectedTctnInMst` (string), `Cqt103RefNo` (string).

---

### 6.2 Thiết kế API Endpoints Delta

- **Bảo mật & Auth (Toàn bộ `/api/v1/*` trừ public endpoints):**
  - `POST /api/v1/auth/token`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me` (trả danh sách `ObjectCode` được phép từ `SysAccess` để React SPA ẩn/hiện menu & nút theo đúng quyền!).
- **Gateway, Outbox & Tích hợp TCTN/POS/Webhook:**
  - `POST /api/v1/gateway/invoices/submit` (Hỗ trợ `Idempotency-Key`, validate XSD + Quota).
  - `POST /api/v1/gateway/tctn/callback` (Nhận ACK `1000..1008` và CQT `102/103/202/204/301`).
  - `GET /api/v1/outbox`, `POST /api/v1/outbox/{id}/retry`, `POST /api/v1/outbox/{id}/poll-cqt` (Giám sát hàng đợi & Replay DLQ).
  - `POST /api/v1/pos/invoices/issue` (Cấp nhanh hóa đơn MTT + mã 23 ký tự `M...`), `POST /api/v1/pos/batch-206` (Đóng gói gửi thông điệp `206` cuối ngày).
  - `GET/POST/PUT /api/v1/error-notices-04ss`, `POST /api/v1/error-notices-04ss/{id}/sign-send`.
  - `GET/POST/PUT/DELETE /api/v1/webhooks/subscriptions`, `GET /api/v1/webhooks/deliveries`, `POST /api/v1/webhooks/deliveries/{id}/replay`.
- **Hoàn thiện API Nghiệp vụ & Master Data:**
  - Bổ sung CRUD + server-side paging (`page`, `pageSize` ∈ `{15,25,50}`) cho đủ **37 danh mục Master** (bao gồm 14 Master mới/mở rộng ở Phần 3.3).
  - Sửa `/api/v1/invoices/{id}/pdf` dùng `PdfSharpCore` (`DejaVu Sans` chuẩn Unicode, multi-page, QR + Logo + Khung ký số); thêm `POST /api/v1/invoices/{id}/sign-xades`.
  - Mở `10` endpoint báo cáo BI & tài chính tại `/api/v1/reports/{code}` + `/api/v1/reports/{code}/export.{xlsx|pdf|xml}`.

---

### 6.3 Kiến trúc React SPA Pages (Thuần 100% React — Xóa sạch HTML/Razor)

1. **Xóa bỏ hoàn toàn di sản legacy:**
   - Xóa thư mục `Views/` (150 `.cshtml`), `wwwroot/screens/` (125 `.html` + `index.html` + `screen-runtime.js`), và 7 legacy MVC controllers (`Controllers.cs`, `RemainingScreensControllers.cs`, `TurboB*Controllers.cs`) sau khi đối chiếu 100% tính năng đã có trang React tương ứng!
   - Thay `ScreensDirectoryPage.jsx` (đang trỏ sang `/screens/*.html`) bằng **`TvanOperationsMapPage.jsx`** — bản đồ điều hướng các phân hệ React SPA thật.
2. **Danh sách Trang React SPA Chuẩn Enterprise (19 Màn hình Chính quy + `MasterDataHubPage` 37 bảng, 0 HTML tĩnh):**
   - **Cốt lõi Nghiệp vụ (12 trang chuyên sâu):**
     1. `LoginPage.jsx` + `SsoCallbackPage.jsx` (Hỗ trợ 3A + SSO + Quên/Đổi mật khẩu).
     2. `DashboardPage.jsx` (Executive Radar: Outbox SLA, CKS Expiry, Quota Radar, Doanh thu thuần, Biểu đồ `1440×900` không tràn).
     3. `InvoicesPage.jsx` (Đầy đủ 1VAT, NVAT, CKTM, HDBH, Đặc thù Xe/Vận tải/TMĐT, Ký XAdES-BES, Xem PDF `PdfSharpCore`, Tải XML `2.1.0`, Điều chỉnh/Thay thế 1-1 & 1-N; **bỏ nút Hủy tự do sau Accepted**).
     4. `ErrorNotices04SsPage.jsx` *(Mới)* — Quản lý Thông báo sai sót `04/SS-HĐĐT` đa dòng + Biên bản thỏa thuận + Ký gửi `300`.
     5. `PosMttPage.jsx` *(Mới)* — Quản lý Máy tính tiền, Xuất nhanh hóa đơn MTT `M...` & Theo dõi Truyền `206` cuối ngày.
     6. `OutboxMonitorPage.jsx` *(Mới)* — Bảng điều khiển Cổng truyền nhận `TvanOutboxMessage`, Log `NKTN` 2 chiều, Xử lý DLQ & SLA Timer.
     7. `InvoiceInputsPage.jsx` *(Nâng cấp từ Generic)* — Hóa đơn đầu vào, Đồng bộ từ `MSTTCTN_In`, Xác minh CQT & Rủi ro MST.
     8. `DmsQueuePage.jsx` *(Nâng cấp từ Generic)* — Hóa đơn chờ từ DMS/ERP/3A, Duyệt hàng loạt & Ký phát hành.
     9. `SummaryTd400Page.jsx` *(Nâng cấp từ Generic)* — Lập Bảng tổng hợp `TD400` (`N/T/Q`), Đối soát `BSLThu`, Ký gửi & Xem XML.
     10. `NntsPage.jsx` *(Nâng cấp Full 1:1 + Paging 15/25/50)* — Hồ sơ NNT 45 cột, Quản lý `Mst_OrgCKS` (không lộ password), Tờ khai `01/ĐKTĐ-HĐĐT` (chọn TCGP/TCTN), Thủ tục Ngừng dịch vụ `03-ĐK/T-VAN`.
     11. `TempInvoicesPage.jsx` + `InvoiceTemplatesBuilderPage.jsx` (Quản lý Dải số liên tục, Thiết kế Nhóm mẫu & Lưới động `TD_*`, Xem trước PDF thật).
     12. `ServiceRegisterPage.jsx` *(Nâng cấp Full Thương mại + Paging 15/25/50)* — Gói cước, Khuyến mãi, Thanh toán VNPay (HMAC-SHA512), Đối soát giao dịch, Hoa hồng Đại lý & Xuất hóa đơn cước.
   - **Cổng Tra cứu, Tài nguyên & Báo cáo (4 trang):**
     13. `LookupPage.jsx` (Tra cứu công khai mã CQT & QR, kiểm tra tính toàn vẹn chữ ký XAdES-BES & lịch sử điều chỉnh/thay thế).
     14. `ReportsHubPage.jsx` *(Nâng cấp 10 Báo cáo BI + Chart + Drill-down + Paging + Excel/PDF/XML)*.
     15. `EmailTemplatesPage.jsx` (Mẫu Email song ngữ VI/EN + Worker hàng đợi gửi hàng loạt).
     16. `FileManagerPage.jsx` (Upload file thật lên storage có kiểm tra MIME/kích thước — Logos, PFX encrypted, Biên bản PDF).
   - **Hệ thống Master Data & Quản trị (3 trang điều phối):**
     17. `MasterDataHubPage.jsx` *(Nâng cấp từ `MasterCatalogPage`)* — Điều hướng toàn bộ **37 bảng Master Data** với cấu hình schema 1:1 đầy đủ cột, FK `PickerField`, Phân trang server-side `15/25/50`, `Xuất Excel (.xlsx)` & `In/Tải PDF`.
     18. `RbacMatrixPage.jsx` *(Mới)* — Quản trị `Sys_User`, `Sys_Group`, Ma trận tick quyền `Sys_Access` (`MENU`/`BTN`/`API`) và `AuditTrailLog`.
     19. `IntegrationWebhooksPage.jsx` *(Mới)* — Cấu hình tích hợp TCGP/TCTN (`Mst_TVANInteg`), API Keys, Webhook Subscriptions & Nhật ký đẩy ngược sang hệ sinh thái.

---

### 6.4 Lộ trình Thực thi 3 Wave (Sẵn sàng cho đội Builder)

| Wave | Mục tiêu Cốt lõi | Hạng mục Kỹ thuật Cụ thể | Tiêu chí Nghiệm thu (Gate) |
|---|---|---|---|
| **Wave 1: Nền tảng Sống còn, Bảo mật & Tuân thủ Pháp luật 2026** | Bịt lỗ hổng bảo mật API, sửa sai lệch pháp lý NĐ 70 & khôi phục PDF tiếng Việt | 1. Triển khai JWT/Session Auth + Middleware `Sys_Access` cho 100% `/api/v1/*`; xóa lộ `CtsPwd` ở `GetNntCks`; nâng cấp VNPay sang `HMAC-SHA512` (lấy secret từ env).<br>2. Sửa `ProvideInvoiceNoAsync` dùng **Atomic Sequence** trên `TempInvoice` + kiểm tra & trừ `InvoiceLicense.QtyRemain` + kiểm tra ngày hóa đơn liên tục.<br>3. Thay `BuildInvoicePdfBytes` ASCII bằng **`PdfSharpCore` (`DejaVu Sans`)** có QR, Logo, phân trang nhiều dòng.<br>4. Áp dụng **NĐ 70/2025**: Bỏ nút "Hủy HĐ" tự do trên `Accepted`; tách bảng & màn hình **`ErrorNotices04SsPage`**; nâng XML lên **`PBan 2.1.0`** + ký **XAdES-BES**. | `dotnet build -p:LangVersion=12.0` = 0 lỗi; `dotnet test` đạt 100% PASS cho test concurrency cấp số, khóa quota âm, chặn hủy HĐ `Accepted`, PDF xuất `%PDF-` có dấu tiếng Việt đầy đủ; `CtsPwd` không xuất hiện trong API response. |
| **Wave 2: Động cơ Gateway Bất đồng bộ, Máy tính tiền `206` & Loại bỏ 100% Legacy HTML/Razor** | Biến `MiniTVAN` thành Cổng truyền nhận thực thụ và đạt chuẩn **100% React SPA** | 1. Tạo `TvanOutboxMessage` + Background Worker xử lý luồng `200/203/206/300/400` ↔ ACK `1000..1008` ↔ CQT `102/103/202/204/301`, kèm Retry Exponential Backoff, DLQ và SLA Alert (`15 phút`).<br>2. Xây dựng module **Máy tính tiền (`Mst_PosTerminal`, `PosMttPage`, mã 23 ký tự `M...`, batch `206`)** và luồng **TCGP/TCTN (`Mst_OrganizationTCGP/TCTN`, `Mst_TVANInteg`)** tự động cập nhật sau `103`.<br>3. Nâng cấp `ErrorNotice` & Điều chỉnh/Thay thế hỗ trợ **1-N nhiều hóa đơn kèm Bảng kê**.<br>4. **Chuyển đổi 100% React SPA:** Hoàn thiện các page React (`OutboxMonitorPage`, `RbacMatrixPage`, `InvoiceInputsPage`, `DmsQueuePage`, `SummaryTd400Page`) và **xóa sạch 150 `.cshtml` + 125 `.html` tĩnh + 7 legacy MVC controllers**. | Thư mục `Views/` và `wwwroot/screens/*.html` không còn tồn tại; `npm run build` trong `clientapp/` = 0 lỗi; kiểm thử live end-to-end luồng Outbox → ACK → 202/204 & Replay DLQ thành công. |
| **Wave 3: Master Data 1:1 Toàn phần, 10 Báo cáo BI & Liên thông Hệ sinh thái** | Đạt chuẩn Enterprise toàn diện về dữ liệu, tài chính và vận hành liên ứng dụng | 1. Mở rộng `MasterDataHubPage` lên đủ **37 bảng Master 1:1** (bao gồm `Ward 2025`, `PaymentMethod`, `Unit`, `VATRate`, `ColumnConfig`, `CustomField`, `DealerCommission`, `Mst_Param`), server-side paging `15/25/50`, FK `PickerField`, Export Excel/PDF đầy đủ.<br>2. Xây dựng **10 Báo cáo BI & Đối soát** (sửa lỗi `BC-26/AC`, thêm `BK-01-1/01-2 GTGT`, `BC-SLA-CQT`, `BC-MTT-206`, `BC-REV-PKG`, `BC-RECON-VNPAY`, `BC-DL-COMM`, `BC-QUOTA-CKS`).<br>3. Hoàn thiện `WebhookSubscription` + `WebhookDeliveryLog` (HMAC-SHA256) đẩy ngược kết quả cho `QinvoiceLite`, `MiniDMS`, `MiniAccounting`, `MiniPOS`, `MiniHTC`.<br>4. Kiểm định Live trên Render Free (512MB RAM) bằng Headless Chrome `1440×900` & kiểm tra file `.xlsx`/`.pdf`/`.xml` tải trực tiếp từ URL production. | 10/10 Báo cáo xuất `.xlsx` (`PK`) & `.pdf` (`%PDF-`) không lỗi font, không tràn ngang ở `1440×900`, `0` lỗi console/HTTP, in liên tiếp 20 PDF không OOM trên Render 512MB. |
