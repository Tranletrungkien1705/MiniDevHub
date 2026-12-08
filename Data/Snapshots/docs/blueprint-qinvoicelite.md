# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN (ENTERPRISE BUSINESS BLUEPRINT) — QinvoiceLite

> **Hệ thống:** `QinvoiceLite` (Hóa đơn điện tử chuẩn TT78/2021/TT-BTC, NĐ 123/2020/NĐ-CP, NĐ 70/2025/NĐ-CP, Ký số XAdES-BES, Cổng Truyền nhận CQT Hilo/EFY/CyberLotus & Hệ sinh thái Tem QR/Truy xuất EQR)  
> **Phạm vi kiểm toán (Read-Only):** Mã nguồn backend `QinvoiceLite.*`, frontend `clientapp/src/`, `wwwroot/` và đối chiếu hệ thống nguồn di sản `2023.B.EQR` (`Biz.Web` 213 controllers, `ELTS` 148 controllers, `RptSv.QLND` 179 controllers)  
> **Kiến trúc mục tiêu:** 100% Pure React SPA (`clientapp/` → `wwwroot/index.html` duy nhất) + .NET 8 Minimal API + PostgreSQL Neon / SQLite + `ClosedXML` (`.xlsx`) + `PdfSharpCore` (`.pdf` chống OOM Render 512MB)

---

## MỤC LỤC
1. [Phần 1: Hiện trạng thực tế & Chẩn đoán tàn khốc (Codebase Audit & Brutal Diagnosis)](#phần-1-hiện-trạng-thực-tế--chẩn-đoán-tàn-khốc)
2. [Phần 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái (End-to-End Business Flows + State Machines)](#phần-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Phần 3: Hệ thống Màn hình Master Data bắt buộc (Full 1:1 Columns, CRUD, Pagination 15/25/50, Excel/PDF)](#phần-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI (KPIs, Formulas, Charts, Drill-down)](#phần-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Phần 5: Ma trận Quyền hạn (RBAC Roles), Quy tắc Tự động hóa & Kiểm soát Rủi ro / Tuân thủ Pháp luật VN 2026](#phần-5-ma-trận-quyền-hạn-rbac-roles-quy-tắc-tự-động-hóa--tuân-soát-rủi-ro--tuân-thủ-pháp-luật-vn-2026)
6. [Phần 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA Pages — Wave 1/2/3)](#phần-6-lộ-trình-nâng-cấp-kỹ-thuật-db-schema-delta-api-endpoints-react-spa-pages--wave-123)

---

## Phần 1: Hiện trạng thực tế & Chẩn đoán tàn khốc

### 1.1. Bảng kiểm kê chính xác từ mã nguồn (Zero-Guessing Inventory)

Kết quả đọc trực tiếp toàn bộ mã nguồn `src/` và `clientapp/src/` của `QinvoiceLite` đối chiếu với dự án gốc `2023.B.EQR`:

| Hạng mục kiểm kê | Số lượng đo đạc thực tế | Chi tiết thực chứng trong mã nguồn |
|---|---|---|
| **Thực thể Domain (`QinvoiceLite.Domain`)** | **298** kiểu (`293` class + `5` enum) | `Invoice`, `InvoiceLine`, `Tenant`, `License`, `TVanMessage`, `TVanResult`, cùng hệ thống thực thể `Eqr*` trên `MstNnt.cs`, `InvInventoryVerifiedId.cs`, `Wave2..Wave18Entities.cs`, `TurboBWave1..4Entities.cs` |
| **Bảng DB (`QinvoiceDbContext`)** | **288** `DbSet<>` (+2 owned types) | `Invoices` (owned `InvoiceLine`), `Tenants` (owned `License`) + **286** bảng `Eqr_*` trải từ Wave 1–18 và Turbo-B Wave 1–4 |
| **API Endpoints (`QinvoiceLite.Api`)** | **1,961** routes trên **43** file | `Program.cs` (21), `HiloDiagnosticsEndpoints.cs` (2), `InvoiceExportEndpoints.cs` (4), và **40 file `Eqr*Endpoints.cs`** (1,934 routes RESTful + `/api/<Controller>/WA_*`) |
| **Trang React SPA (`clientapp/src/`)** | **6** Page components (**215** màn hình logic) | `DashboardPage.jsx`, `InvoicesTt78Page.jsx`, `TaxAuthorityPage.jsx`, `EqrReportsPage.jsx` (`8` báo cáo), `LookupPage.jsx`, `GenericModulePage.jsx` (phục vụ **209** phân hệ trong `EQR_CATALOG`) |
| **File HTML tĩnh tồn đọng (`wwwroot/`)** | **211** file HTML legacy (+ `index.html`) | `210` file `wwwroot/eqr-*.html` + `wwwroot/screens/eqr_index.html`. `GenericModulePage.jsx:220` vẫn gắn nút `<a href={mod.htmlFile}>Mở biểu mẫu nâng cao</a>` trỏ thẳng ra HTML tĩnh |
| **Phân hệ EQR sơ khai trong UI (`eqrCatalog.js`)** | **38** module `<= 3` field (`66` module `<= 4` field) | 5 module chỉ có `0–1` field (`eqr-elts`, `eqr-manufactured-id`, `eqr-manufactured-id-position`, `eqr-os-inos`, `eqr-mst-master-group`), không thể thêm/sửa dữ liệu thật trên modal |
| **Controller nguồn `2023.B.EQR` chưa vào Catalog** | **8** controller V20 chưa ánh xạ | Trong `213` controller của `Biz.Web`, thiếu: `InvoiceTempCustomField`, `OS_PrdCenter_PrdPrdIDCustomField`, `OSDMS_TVAN_InvoiceInvoice`, `Pack_Block_SamePrd` (và 4 controller hạ tầng MVC) |
| **Báo cáo đang hiển thị trên UI (`EqrReportsPage.jsx`)** | **8 / 29** hàm báo cáo | `EqrReportService.cs` có 29 phương thức nhưng UI chỉ nối 8 mục trong `eqrReportsCatalog.js`, và nút Excel/PDF xuất cứng file hóa đơn chung |
| **Điểm trưởng thành nghiệp vụ (Business Maturity Score)** | **3.8 / 10** | Có chiều rộng schema (288 bảng) nhưng rỗng chiều sâu liên thông, tách đôi lõi hóa đơn, thiếu xác thực/RBAC trên 40 file endpoint EQR, thiếu 01/ĐKTĐ, 04/SS thật, MTT, đầu vào XML và BI |

#### Bảng chấm điểm chi tiết theo 8 trụ cột (tổng hợp ra `3.8 / 10`)

| Trụ cột đánh giá | Điểm (/10) | Thực trạng cốt lõi |
|---|---|---|
| 1. Kiến trúc Hóa đơn TT78 & NĐ 70/2025 | **4.5** | Có XAdES-BES + Hilo Dry-run/UAT cho thực thể `Invoice` tối giản, nhưng tách đôi với `EqrInvoiceInvoice` và thiếu hóa đơn không mã, MTT, chiết khấu, trường người mua chuẩn |
| 2. Quy trình Phê duyệt, Sai sót 04/SS & Đảo ngược | **2.5** | `InvoiceService.HandleErrorAsync` chỉ đổi trạng thái cục bộ, chưa gửi thông điệp `204`, nhánh Giải trình rỗng; chưa có Maker–Checker duyệt phát hành/hủy |
| 3. Liên thông Kho EQR ↔ Hóa đơn ↔ Bảo hành/KM | **2.5** | Có bảng `InvF_*`, `Inv_VerifiedIDInOut`, `Inv_GenTimes` nhưng rời rạc từng mảnh, xuất kho không sinh hóa đơn, sinh tem giới hạn 500 & PIN đoán được |
| 4. Độ đầy đủ Master Data & Pure React SPA | **3.0** | Vẫn còn 211 file `.html` trong `wwwroot/`, `GenericModulePage` cắt còn 8 cột, cố định 20 dòng/trang, 38 module stub `<= 3` field |
| 5. Hóa đơn Đầu vào & Đối soát Thuế | **2.0** | `EqrInvoiceInvoiceInput` chỉ là CRUD thô; không đọc XML NCC, không verify chữ ký số đầu vào, không check MST bỏ trốn, không lập bảng kê 01-2/GTGT |
| 6. Báo cáo Quản trị, Thuế & BI Analytics | **2.5** | Chỉ 8/29 báo cáo lên UI, xuất Excel/PDF sai dữ liệu báo cáo đang xem, `BC26/AC` tính sai số dư dải số, không có BI doanh thu/công nợ/SLA |
| 7. Bảo mật Multi-Tenant, RBAC & Vệ sinh thương hiệu | **2.0** | `EqrEndpointHelper` bỏ qua `tenantId` trong JWT, cho anonymous truy cập `seedTenantId`, 0 endpoint check `EqrSysAccess`; còn vết tiền tố CSS cũ và 6 chỗ C# dính định danh di sản |
| 8. Độ bền Production (Render 512MB, Audit, Queue) | **5.0** | Có Redis Stream + `InboundReconcileService` nhưng `TVanAuditStore` lưu RAM (mất khi restart), `QuestPDF` rủi ro OOM 512MB, seeding chạy đồng bộ chặn `/healthz` |

---

### 1.2. Chẩn đoán tàn khốc: 10 lỗ hổng kiến trúc & nghiệp vụ khiến hệ thống còn quá mỏng

1. **Kiến trúc "Não đôi" (Split-Brain) giữa `Invoice` và `EqrInvoiceInvoice`:**
   - Trong cùng một ứng dụng tồn tại hai nhánh hóa đơn hoàn toàn tách rời:
     - *Nhánh A (`Domain.Invoices.Invoice` — `InvoicesTt78Page.jsx`, `/api/invoices/*`):* có ký số `XadesInvoiceSigner`, gửi `ITaxAuthorityClient` (`Mock`/`Hilo`/`EFY`/`CyberLotus`), có `InvoiceExportService`. **Nhưng** bảng `Invoices` chỉ có đúng 9 trường header thô sơ (`Id`, `TenantId`, `Series`, `Number`, `Type`, `Status`, `HasAuthorityCode`, `AuthorityCode`, `CreatedAt`, `SellerTaxCode`, `BuyerName`, `Total`), hoàn toàn **không có** `BuyerTaxCode`, `BuyerAddress`, `BuyerEmail`, `PaymentMethod`, `CurrencyCode`, `FormNo`, `TInvoiceCode`, `CustomerCodeSys` FK! Code phải dùng mẹo regex `ExtractBuyerInfo` tách chuỗi `"(MST: ...)"` từ `BuyerName` trong `Tt78TemplateRenderer.cs:203-218` và `InvoiceExportService.cs:714`.
     - *Nhánh B (`EqrInvoiceInvoice` — `/api/eqr/invoice/*`, `/catalog/eqr-invoice`):* có đủ 85 cột vật lý từ hệ cũ và liên kết `EqrInvoiceTempInvoice` (mẫu số, ký hiệu, dải số `StartInvoiceNo..EndInvoiceNo`). **Nhưng** tại `EqrInvoiceService.cs:420-423`, hàm `IssuedAsync` **không render XML TT78, không ký số XAdES, không gọi Hilo/CQT**, mà tự tạo chuỗi giả `$"CQT-{DateTime.UtcNow:yyyyMMdd}-{inv.InvoiceNo}"`! Ngược lại, `InvoiceService.IssueAsync` không kiểm tra dải số `EqrInvoiceTempInvoice` và không trừ `EqrInvoiceLicense`.

2. **Xử lý sai sót 04/SS-HĐĐT (`MLTDiep 204`) và Điều chỉnh/Thay thế bị đứt gãy nửa chừng:**
   - `InvoiceService.HandleErrorAsync` (`InvoiceService.cs:134-165`) chỉ gọi `original.Cancel()` / `MarkAdjusted()` / `MarkReplaced()` trên DB nội bộ mà **không bao giờ dựng XML Mẫu 04/SS-HĐĐT và gửi thông điệp 204** qua `ITaxAuthorityClient`.
   - Nhánh `ErrorHandlingType.Explanation` (Giải trình) là đoạn code rỗng (`break;`).
   - Khi tạo hóa đơn Điều chỉnh (`Adjustment`) hoặc Thay thế (`Replacement`), `Tt78TemplateRenderer.cs` **không sinh cụm thẻ `<TTHDLQuan>`** (`TCHDon`, `LHDon`, `KHMSHDon`, `KHHDon`, `SHDon`, `NLTDLap`) theo chuẩn TT78 2.1.0, không cho phép nhập số lượng/đơn giá âm (điều chỉnh giảm) và không bắt buộc biên bản thỏa thuận hai bên.

3. **Thiếu hoàn toàn Tờ khai đăng ký 01/ĐKTĐ-HĐĐT (`100 → 102 → 103`) & Hóa đơn Không mã / Máy tính tiền (`202` / MTT):**
   - `TVanMessageType` định nghĩa đủ `RegisterUsage = 100`, `RegisterReceipt = 102`, `RegisterResult = 103`, `SendSummary = 202`, nhưng toàn bộ codebase **không có thực thể, dịch vụ hay màn hình nào** cho Tờ khai 01/ĐKTĐ-HĐĐT, Bảng tổng hợp 202 (cho doanh nghiệp bán lẻ/xăng dầu/vận tải dùng HĐ không mã), hay luồng **Hóa đơn điện tử khởi tạo từ Máy tính tiền (ký tự thứ 6 là `M`, chuẩn NĐ 70/2025/NĐ-CP)**!
   - Ngay cả cờ `Invoice.HasAuthorityCode = false` cũng bị `InvoiceService.IssueAsync` đẩy thẳng qua `SendInvoice (200)` như hóa đơn có mã.

4. **Lỗ hổng bảo mật Multi-Tenant & RBAC nghiêm trọng trên 40 file Endpoint EQR:**
   - `EqrEndpointHelper.RunAsync` (`EqrMstNntEndpoints.cs:175-210`) — dùng chung cho 40/41 file endpoint EQR — xác thực chữ ký JWT xong thì **vứt bỏ toàn bộ `claims`** (`var (valid, _, error) = ...`), không đọc `tenantId`/`role`/`sub` từ token, và mặc định gán `tenantId = seedTenantId`!
   - Nếu client truyền sai `X-Api-Key`, hàm không trả `401 Unauthorized` mà âm thầm fallback về `seedTenantId`. Nếu gọi ẩn danh không gửi header, toàn bộ 1,934 endpoint `/api/eqr/*` (gồm quản trị user `EqrSysUser`, cấp license `EqrInvoiceLicense`, xóa hóa đơn `EqrInvoiceInvoice`) mở toang cho bất kỳ ai.
   - Dù đã port đủ các bảng `EqrSysUser`, `EqrSysGroup`, `EqrSysObject`, `EqrSysAccess`, **0/1,961 endpoint** có middleware hoặc filter kiểm tra quyền `EqrSysAccess`!

5. **Phản bội chuẩn Pure React SPA: Vẫn tồn đọng 211 file HTML tĩnh & UI cắt xén dữ liệu:**
   - Thư mục `src/QinvoiceLite.Api/wwwroot/` vẫn chứa **210 file `eqr-*.html`** và `screens/eqr_index.html` phục vụ giao diện thuần HTML/JS.
   - `GenericModulePage.jsx:220` vẫn hiển thị nút `Mở biểu mẫu nâng cao` dẫn thẳng tới `mod.htmlFile`.
   - `GenericModulePage.jsx:92` cắt cứng bảng chỉ hiện tối đa **8 cột** (`keys.slice(0, 8)`), ẩn tới 40–77 cột nghiệp vụ thật của `Mst_NNT`, `Mst_Customer`, `Mst_Product`, `Invoice_Invoice`; `pageSize` cố định bằng `20` (thiếu bộ chọn `15 / 25 / 50`); và `38` module trong `eqrCatalog.js` chỉ khai báo `<= 3` field (`5` module có `0–1` field) khiến form CRUD bị tê liệt.

6. **Rò rỉ định danh di sản & Chữ ký số RSA-SHA1 lạc hậu:**
   - `App.jsx` (46 dòng) và `styles.css` (55 dòng) vẫn dùng tiền tố class CSS di sản của bộ khung cũ; Backend còn 5 file hardcode chuỗi định danh nhà cung cấp cũ trong `SelfSignedSignatureService.cs:22`, `CyberLotusTaxAuthorityClient.cs:12,36,62,70`, `EqrReportService.cs:720`, `EqrWave18Services.cs:1203,1515`, `EqrDbInitializer.cs:7693`.
   - `XadesInvoiceSigner.cs:39,43,48` dùng thuật toán **RSA-SHA1 (`XmlDsigRSASHA1Url`, `XmlDsigSHA1Url`)** và luôn lấy 1 chứng thư demo tĩnh (`DemoCertificate.Cert`) thay vì **RSA-SHA256** và chứng thư số/HSM riêng của từng pháp nhân theo `EqrMstNnt.CANumber` & `CAEffDTimeUTCEnd`.

7. **Hệ sinh thái Kho Tem QR (`EQR`) và Hóa đơn (`TT78`) bị cắt rời hoàn toàn:**
   - Xuất kho thành phẩm (`InvF_InventoryOutFG`) và Phiếu xuất-ghép tem (`Inv_VerifiedIDInOut`) không có nút/luồng tự động sinh nháp Hóa đơn TT78 kèm Serial/Số lô/Hạn dùng lên dòng hàng hóa (`HHDVu`) hoặc trường mở rộng.
   - `EqrInvGenTimesService.AddAsync` cắt trần sinh tem tối đa `500` bản ghi/lô (`Math.Min(qty, 500)`), sinh PIN theo quy luật đoán được (`P00001..P00500`), không trừ quota `EqrInvoiceLicense`, không khóa thời gian sửa PXK (`Mst_Param`).
   - Nhánh Khuyến mãi / Quay thưởng (`Lottery_*`) trong `EqrReportService` mới dừng ở log xem lại, chưa có cơ chế **idempotent request key** chống nạp thẻ lặp gây mất tiền thật như bài học lịch sử ở `2023.B.EQR/_docs/60-PITFALLS.md`.

8. **Hóa đơn Đầu vào (`Invoice_InvoiceInput`) chỉ là CRUD rỗng:**
   - Chỉ có Save/Get/Delete dữ liệu JSON thuần. Thiếu hoàn toàn bước **Tải lên XML TT78 nhà cung cấp → Parse tự động các thẻ `<DLHDon>` → Verify chữ ký số XAdES-BES của người bán → Kiểm tra trạng thái hoạt động/rủi ro của MST người bán → Đối chiếu 3 chiều với Phiếu nhập kho/Đơn mua → Phê duyệt hạch toán khấu trừ GTGT**.

9. **Hệ thống Báo cáo & Export bị lỗi sai logic và mất dữ liệu Audit:**
   - `EqrReportsPage.jsx:81,89` nối nút `Xuất Excel (.xlsx)` và `In / Tải PDF` về **cùng 1 API bảng kê hóa đơn** (`/api/v1/export/invoices.xlsx` & `invoices-summary.pdf`), nên dù user đang xem *Báo cáo Nhập-Xuất-Tồn* hay *BC26/AC*, file xuất ra vẫn là danh sách hóa đơn!
   - `RptInvoiceResultUsedAsync` (BC26/AC) tính tồn cuối kỳ theo `total - used - delList` trong bảng `Invoices` thay vì đối chiếu dải số đăng ký `[StartInvoiceNo..EndInvoiceNo]` của `EqrInvoiceTempInvoice`.
   - `TVanAuditStore` giữ nhật ký gửi/nhận CQT trong `ConcurrentQueue` trên RAM (giới hạn 200 dòng) — mọi vết chứng từ pháp lý gửi CQT biến mất sạch mỗi khi restart hoặc deploy container mới!

10. **Rủi ro OOM 512MB & Nghẽn Cold-Start khi vận hành thực tế:**
    - `InvoiceExportService` và `Tt78TemplateRenderer` đang dùng `QuestPDF` (SkiaSharp native heap) trong khi `Dockerfile` đặt `DOTNET_GCHeapHardLimit=0x16000000` (352MB), thiếu `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0` và chưa chuyển sang `PdfSharpCore` thuần managed C# (0MB native SkiaSharp).
    - `Program.cs:35` gọi `await DbInitializer.InitAsync(db)` đồng bộ trước `app.Run()`, chạy qua 288 bảng + 8,223 dòng seed, làm chậm cold-start và dễ khiến health check `/healthz` timeout trên Neon PostgreSQL.

---

## Phần 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái

### 2.1. Sơ đồ Luồng Nghiệp vụ Hợp nhất End-to-End (Mermaid `flowchart TD`)

```mermaid
flowchart TD
    A["1. Onboarding Pháp nhân NNT & Khai báo 01/ĐKTĐ-HĐĐT"] -->|"Gửi 100 → Nhận 102/103 từ CQT"| B["2. Thiết lập Dải số Mẫu HĐ (EqrInvoiceTempInvoice) & Chứng thư số HSM/USB"]
    B --> C{"Nguồn lập Hóa đơn TT78"}
    C -->|"Lập tay / Import Excel"| D["Nháp Hóa đơn Hợp nhất (Draft) - Kiểm tra MST & License"]
    C -->|"Từ PXK EQR (InvF_InventoryOutFG / VerifiedIDInOut)"| D
    C -->|"Từ Máy tính tiền POS (MTT - NĐ 70/2025)"| M1["Phát hành tức thì ký hiệu M - Đồng bộ cuối ngày"]
    D --> E{"Phê duyệt Maker-Checker"}
    E -->|"Từ chối nội bộ"| D
    E -->|"Duyệt & Cấp số (Distributed Lock theo Tenant+Series)"| F["Ký số XAdES-BES (RSA-SHA256 + TSA)"]
    F -->|"HĐ Có mã CQT"| G["Gửi Thông điệp 200 qua Hilo / EFY / CyberLotus"]
    F -->|"HĐ Không mã"| H["Phát hành cho người mua & Đưa vào Bảng tổng hợp 202"]
    G -->|"300 Tiếp nhận (Pending Reconcile)"| I["Worker Đối soát Nền (Backoff SLA 15s→5m)"]
    I -->|"301 CQT Cấp mã"| J["Authorized - Khóa bất biến + Hash SHA256"]
    G -->|"301 Cấp mã tức thì"| J
    G -->|"999 CQT Từ chối / Lỗi XML"| K["Rejected - Bảo lưu nhật ký & Chờ sửa"]
    H -->|"Cuối kỳ gửi 202"| J
    J --> L["Gửi Email + Link Portal Tra cứu QR + Đẩy ERP/ELTS"]
    J -->|"Phát hiện sai sót sau cấp mã"| N{"Xử lý Sai sót 04/SS-HĐĐT (Thông điệp 204)"}
    N -->|"Giải trình / Sai tên-địa chỉ"| N1["Lập 04/SS Giải trình → Gửi 204 → Cập nhật Nhật ký"]
    N -->|"Hủy HĐ chưa giao / Lập nhầm"| N2["Biên bản Hủy 2 bên → Gửi 204 → Cancelled"]
    N -->|"Điều chỉnh Tăng/Giảm"| N3["Lập HĐ Điều chỉnh (TTHDLQuan) → Ký & Gửi 200 → Adjusted"]
    N -->|"Thay thế toàn phần"| N4["Lập HĐ Thay thế (TTHDLQuan) → Hủy HĐ cũ → Replaced"]
    P["HĐ Đầu vào từ NCC (XML/PDF)"] --> P1["Parse XML + Verify XAdES NCC + Check MST Rủi ro"]
    P1 --> P2["Đối soát 3 chiều (PO/Nhập kho EQR/HĐ) → Hạch toán Bảng kê 01-2/GTGT"]
```

---

### 2.2. Chi tiết 7 Luồng Nghiệp vụ Cốt lõi & Máy trạng thái (State Machines)

#### Luồng 1: Pháp nhân NNT, Chứng thư số & Tờ khai 01/ĐKTĐ-HĐĐT (`MLTDiep 100 → 102 → 103`)
- **Mục tiêu:** Mọi MST phát hành (`EqrMstNnt`) phải đăng ký hợp lệ với Cơ quan Thuế và được CQT chấp nhận trước khi cấp dải số hóa đơn thật.
- **Các bước vận hành:**
  1. Tạo/Cập nhật hồ sơ `EqrMstNnt` + Chọn CQT quản lý (`EqrMstGovTaxId`) + Nạp Chứng thư số (`SigningCertificateProfile`: HSM Cloud / Ký hộ Hilo / USB Token Local Signer) và kiểm tra `NotAfter > UtcNow`.
  2. Khởi tạo Tờ khai **Mẫu 01/ĐKTĐ-HĐĐT** (chọn hình thức HĐ có mã / không mã / MTT, phương thức chuyển dữ liệu trực tiếp hoặc qua TVAN, danh sách chứng thư số đăng ký).
  3. Ký số XAdES-BES tờ khai → Gửi thông điệp `100` qua `ITaxAuthorityClient` → Nhận `102` (Tiếp nhận) → Worker đối soát nhận `103` (Chấp nhận / Từ chối).
  4. Chỉ khi có tờ khai `103 = Accepted`, hệ thống mới mở khóa chuyển trạng thái dải số `EqrInvoiceTempInvoice` từ `PENDING` sang `ISSUED` (cho phép phát hành hóa đơn thật).
- **Máy trạng thái Tờ khai 01/ĐKTĐ:** `Draft → Signed → Sent (100) → Receipt102 → Accepted103 | Rejected103` (Cho phép lập tờ khai Thay đổi thông tin mới khi có thay đổi CTS hoặc hình thức HĐ).

#### Luồng 2: Phát hành Hóa đơn TT78 Có mã (`MLTDiep 200 → 300 → 301/999`) — Hợp nhất `Invoice` & `EqrInvoiceInvoice`
- **Nguyên tắc chấm dứt "Split-Brain":** Mọi thao tác lập hóa đơn trên SPA (`/invoices` và `/catalog/eqr-invoice`) ghi vào **một mô hình chuẩn hóa thống nhất**:
  1. **Lập nháp (`Draft`):** Chọn `TInvoiceCode` (`EqrInvoiceTempInvoice` đang `ISSUED` và trong hạn `EffDateStart..EffDateEnd`), chọn khách hàng từ `EqrMstCustomer` (tự điền `CustomerMST`, `CustomerNNTName`, `CustomerNNTAddress`, `InvoiceEmailSend`, `CustomerNNTBankName`) hoặc nhập khách lẻ kèm CCCD/định danh theo NĐ 70/2025; chọn hàng hóa từ `EqrMstProduct` (tự điền `UnitCode`, `VATRateCode`, `UPSell`), hỗ trợ đa dòng thuế suất (`0%`, `5%`, `8%`, `10%`, `KCT`, `KKKNT`), chiết khấu thương mại theo dòng/tổng đơn, ngoại tệ + tỷ giá.
  2. **Kiểm tra & Duyệt nội bộ (`PendingApproval → Approved`):** Kiểm tra hạn mức `EqrInvoiceLicense.Remaining > 0`, hạn chứng thư số, dải số còn trống (`LastInvoiceNo < EndInvoiceNo`), tổng thanh toán khớp từng dòng `±1 VNĐ`. Nếu vượt ngưỡng tài chính cấu hình → chuyển `PendingApproval` cho Kế toán trưởng duyệt.
  3. **Cấp số & Ký số (`NumberAllocated → Signed`):** Dùng Distributed Lock theo `(TenantId, FormNo, Sign)` cấp số liên tục 8 chữ số (`SHDon`, ví dụ `00000124`) và cập nhật nguyên tử `EqrInvoiceTempInvoice.LastInvoiceNo` + `QtyUsed`. Render XML chuẩn TT78 2.1.0 (`<PBan>2.1.0</PBan>`, `<TgTTTBChu>` tiếng Việt), ký số **RSA-SHA256 XAdES-BES** vào `<DSCKS><NBan><Signature>`, lưu `XmlSha256Hash`.
  4. **Truyền nhận CQT (`Sending → Sent200 → Receipt300 → Authorized301 | Rejected999`):** Gửi thông điệp `200` qua `Hilo`/`EFY`/`CyberLotus`/`Mock` và lưu **bền vững vào DB** `TVanTransactionLog`. Nếu CQT trả `300`, `InboundReconcileService` đối soát nền lấy mã `MCCQThue` (`301`). Khi đạt `Authorized301`: trừ `EqrInvoiceLicense.TotalQtyUsed`, khóa bất biến hóa đơn, sinh PDF bản thể hiện + mã QR tra cứu, xếp hàng gửi Email khách hàng.

#### Luồng 3: Hóa đơn Không mã, Bảng tổng hợp 202 & Hóa đơn từ Máy tính tiền (MTT — NĐ 70/2025)
- **Hóa đơn Không mã (`HasAuthorityCode = false`):** Sau khi ký số (`Signed`), hóa đơn được phép phát hành trực tiếp cho người mua (`IssuedDirect`) không chờ mã `301`, đồng thời ghi nhận vào hàng đợi tổng hợp theo ngày/tháng. Cuối ngày/kỳ, hệ thống tự gom nhóm phát sinh thành **Bảng tổng hợp dữ liệu hóa đơn điện tử (`MLTDiep 202`)** theo từng loại hàng hóa/dịch vụ, ký số gửi CQT và nhận phản hồi `300/301`.
- **Hóa đơn Máy tính tiền (`KHHDon` ký tự thứ 6 là `M`, chuẩn NĐ 70/2025):** Phục vụ bán lẻ/B2C/POS tốc độ cao. Sinh mã của CQT theo dải định danh MTT đã cấp trong ngày ngay tại thời điểm xuất bill (`M1-...`), cho phép in bill QR tức thì và gom batch đẩy CQT vào cuối ngày qua API bất đồng bộ (`Redis Streams`).

#### Luồng 4: Xử lý Sai sót 04/SS-HĐĐT (`MLTDiep 204`) & Biên bản Thỏa thuận Điện tử
- **Máy trạng thái cho hóa đơn đã `Authorized`:**
  - `Authorized → ErrorNoticePending → (Explained | Adjusted | Replaced | Cancelled)`
- **4 kịch bản nghiệp vụ đầy đủ:**
  1. **Sai sót không ảnh hưởng số tiền (sai tên, địa chỉ người mua, không sai MST/tiền thuế):** Không hủy, lập thông báo **04/SS-HĐĐT loại Giải trình (`TChat = 4`)**, gửi email thông báo cho khách hàng và đẩy thông điệp `204` tới CQT.
  2. **Hủy hóa đơn (`TChat = 1`):** Yêu cầu upload/ký số **Biên bản thỏa thuận hủy** (hoặc gửi link khách hàng ký số xác nhận), khóa hóa đơn gốc sang `Cancelled`, bắt buộc gửi `204` tới CQT và ghi nhận `CancelReason`. Số hóa đơn đã hủy không được tái sử dụng.
  3. **Hóa đơn Điều chỉnh (`TChat = 2`, Tăng hoặc Giảm):** Sinh hóa đơn mới mang `<TTHDLQuan>` (`TCHDon = 2`, `LHDon`, `KHMSHDon`, `KHHDon`, `SHDon`, `NLTDLap`), cho phép dòng hàng mang dấu `(+)` tăng hoặc `(-)` giảm (khi điều chỉnh giảm phải bỏ qua validate âm ở mức dòng nhưng giữ XML đúng chuẩn TT78), sau khi CQT cấp mã `301` cho HĐ điều chỉnh → cập nhật trạng thái HĐ gốc `Adjusted` và gửi `04/SS` nếu cần.
  4. **Hóa đơn Thay thế (`TChat = 3`):** Sinh hóa đơn mới mang `<TTHDLQuan>` (`TCHDon = 1` / thay thế), khi HĐ mới được CQT cấp mã `301` → tự động chuyển HĐ gốc sang `Replaced` (khắc phục lỗi hủy/thay thế HĐ gốc ngay từ lúc tạo bản nháp mới).

#### Luồng 5: Chuỗi Liên thông Kho EQR ↔ Xuất kho ↔ Hóa đơn TT78 ↔ Bảo hành / Truy xuất / Khuyến mãi
1. **Sinh tem & Quản lý hạn mức (`EqrInvGenTimes`):** Bỏ giới hạn cắt 500 bản ghi (`batch streaming` 10.000+ tem qua worker nền), sinh PIN bằng `RandomNumberGenerator` (CSPRNG) + hash SHA-256 muối bảo mật (`Salt`), liên kết lệnh in `Mst_PrintOrder` và tạo hộp/thùng (`Inv_InventoryGenBox/Carton`).
2. **Sản xuất & Đóng gói (`InvF_ProductionSession` → `Map_IDInBox` / `Map_Block`):** Quét ghép `IDNo → ProductCode + ProductionLotNo + Ca KCS`, đóng `IDNo → BoxNo → CanNo → Block`, ghi nhận tem rách vỡ `InvF_BrokenStamp` trừ vào sản lượng nhập kho thành phẩm `InvF_InventoryInFG`.
3. **Xuất kho → Lập Hóa đơn TT78 tự động:** Khi duyệt Phiếu xuất kho thành phẩm (`InvF_InventoryOutFG_Approve`) hoặc hoàn tất Phiếu xuất-ghép tem (`Inv_VerifiedIDInOut`, kiểm soát cửa sổ chỉnh sửa theo `Mst_Param.MinuteCheckUpdPxk`), người dùng bấm **"Xuất Hóa đơn TT78 từ PXK"** → hệ thống tự map `CustomerCode`, danh sách `PartCode/ProductCode`, số lượng thực xuất, lô/serial vào bảng nháp `Invoice` (lưu FK `RefOutDocNo` để chống xuất trùng 2 hóa đơn cho 1 PXK!).
4. **Kích hoạt Bảo hành, Truy xuất GS1 & Quay thưởng (`Lottery_*` Idempotent):** Khi người tiêu dùng quét QR + PIN → kiểm tra `Blacklist/Allowlist` (`Mst_Param`) → ghi nhận `Lottery_TransactionLog` **trước** với `RequestId` duy nhất (idempotency key) → **sau đó mới** gọi API nạp thẻ TopUp/tích điểm Loyalty `RptSvND_StorePoint` (đảm bảo bất biến chống mất tiền khi retry).

#### Luồng 6: Quản lý & Đối soát Hóa đơn Đầu vào (`Invoice_InvoiceInput`)
1. **Tiếp nhận đa kênh:** Import tệp `.xml` TT78 (hoặc zip hàng loạt) / đồng bộ từ CQT/hộp thư nhận hóa đơn mua vào.
2. **Xác thực tự động 4 lớp:**
   - Parse XML `<HDon>` chuẩn 2.1.0, đối chiếu `MST` người mua phải trùng `MST` của Tenant.
   - Verify chữ ký số `<DSCKS><NBan><Signature>` của nhà cung cấp bằng `SignedXml` (bắt buộc toàn vẹn digest).
   - Kiểm tra trạng thái hoạt động của MST người bán trên danh mục rủi ro thuế (cảnh báo doanh nghiệp bỏ trốn / ngừng hoạt động / hóa đơn bất hợp pháp).
   - Đối chiếu 3 chiều (`3-Way Matching`): đối chiếu `ProductCode`/`ProductName`, `Qty`, `UnitPrice` với Phiếu nhập kho / Đơn mua hàng.
3. **Phê duyệt & Kê khai:** Kế toán duyệt hóa đơn đầu vào (`Pending → Verified → ApprovedForVat | RejectedRisk`), đẩy vào **Bảng kê Hóa đơn Mua vào (01-2/GTGT)** và cảnh báo trùng lặp (`CustomerMST + FormNo + Sign + InvoiceNo`).

#### Luồng 7: Phát hành Hàng loạt (Batch Queue), Gửi Email & Cổng Tra cứu Khách hàng (Buyer Portal)
- **Batch Issuing:** Upload Excel/ERP API gọi `issue-async` qua `Redis Streams` (`IssueStreamWorker`), phân bổ `DistributedLock` theo `(TenantId, Series)` để đảm bảo số hóa đơn tăng tuần tự không đứt quãng ngay cả khi có 500 request/giây.
- **Email Dispatch & Buyer Portal:** Khi nhận mã CQT `301`, sinh `EmailDispatchJob` đính kèm PDF bản thể hiện + XML đã ký + **Portal Lookup Token** (`ReservationCode` ngắn gọn) để khách hàng tự tra cứu, tải lại PDF/XML và ký biên bản 04/SS online (thay vì chỉ gán cột `MailSentDTimeUTC` như hiện tại).

---

### 2.3. Bảng xử lý Ngoại lệ, Trường hợp Biên & Escalation SLA

| Tình huống ngoại lệ / Edge-Case | Hành vi yếu kém hiện tại | Quy tắc xử lý chuẩn Enterprise & Escalation |
|---|---|---|
| **Hilo/EFY timeout sau khi đã gọi `SendAsync` (mạng rớt ở phản hồi)** | `InvoiceService.IssueAsync` nhảy vào `catch`, hoàn lại `Quota` nhưng hóa đơn vẫn lưu `Number` & trạng thái `Sent` trong DB → lệch quota & có nguy cơ gửi trùng số | Tách rõ transaction: (1) Giữ số & trạng thái `Sending`; (2) Nếu timeout/5xx, giữ `Sent`, **KHÔNG** hoàn quota, đưa vào hàng đợi `InboundReconcileService` kiểm tra theo `MTDiep` (idempotent key). Chỉ hoàn quota khi CQT xác nhận `999` hoặc chưa rời cổng |
| **HĐ `Sent` treo trạng thái `300` quá lâu (CQT nghẽn)** | `InboundReconcileService` quét cố định 30s/lượt vô thời hạn, không cảnh báo khi quá hạn | Áp dụng **Exponential Backoff** (`15s → 30s → 2m → 10m → 30m`). Quá **15 phút** chưa có `301` → cảnh báo vàng trên Dashboard; quá **4 giờ** → tạo `SlaEscalationAlert` gửi Kế toán trưởng & IT kiểm tra cổng TVAN |
| **Người dùng ấn thay thế (Replacement) rồi hủy bỏ bản nháp mới** | `EqrInvoiceService.SaveAsync` (`isReplace=true`) đổi HĐ gốc sang `DELETED` **ngay khi lưu nháp** HĐ mới | Chỉ ghi `SourceInvoiceCode` ở trạng thái `Draft`; **chỉ chuyển** HĐ gốc sang `Replaced` / `Deleted` trong transaction khi HĐ thay thế được CQT cấp mã `301` thành công! |
| **Hết dải số `EqrInvoiceTempInvoice` hoặc hết `EqrInvoiceLicense` giữa batch** | Báo lỗi nửa chừng khi một số dòng trước đó đã sinh số | Kiểm tra trước toàn bộ batch `AvailableRange >= BatchSize` và `License.Remaining >= BatchSize` trong khóa phân tán; cảnh báo trước khi còn `< 10%` |
| **Chứng thư số hết hạn hoặc bị thu hồi giữa ngày** | Dùng 1 demo cert tĩnh nên không bao giờ phát hiện cert thật hết hạn | Kiểm tra `CAEffDTimeUTCEnd > UtcNow` + CRL/OCSP trước khi ký. Nếu `< 30 ngày` → banner cảnh báo đỏ; nếu quá hạn → chặn nút Ký số, yêu cầu gia hạn CTS & lập 01/ĐKTĐ bổ sung |
| **Phát hành đồng thời 2 hóa đơn cùng `Series` trên nhiều pod** | `EqrInvoiceService` không dùng lock phân tán; `InvoiceService` có `IDistributedLock` nhưng không đồng bộ với `EqrInvoiceTempInvoice` | Hợp nhất 1 service cấp số dùng `IDistributedLock` (`num:{tenantId}:{formNo}:{sign}`) khóa trực tiếp lên bản ghi `EqrInvoiceTempInvoice.LastInvoiceNo` |
| **Quay thưởng / TopUp bị lỗi DB sau khi gọi API nhà mạng** | Rủi ro nạp tiền trùng khi retry (bài học từ hệ cũ) | Ghi `Lottery_TransactionLog` (`Status = PENDING`, `IdempotencyKey`) + commit DB **trước**, sau đó mới gọi API TopUp với `RequestId = IdempotencyKey`, cuối cùng cập nhật `SUCCESS/FAILED` |

---

## Phần 3: Hệ thống Màn hình Master Data bắt buộc

### 3.1. Tiêu chuẩn kỹ thuật bắt buộc cho 100% màn hình Master Data (Pure React SPA)
1. **Xóa sạch 211 file `.html` tĩnh** trong `src/QinvoiceLite.Api/wwwroot/` (`210` `eqr-*.html` + `screens/eqr_index.html`) và xóa bỏ hoàn toàn nút `Mở biểu mẫu nâng cao` ở `GenericModulePage.jsx:220`.
2. **Nâng cấp component lưới danh mục `<EnterpriseMasterGrid />`** thay thế cơ chế cắt cột `.slice(0, 8)` hiện tại:
   - Hiển thị đầy đủ các cột nghiệp vụ thật 1:1 (có thanh cuộn ngang mượt + tính năng ẩn/hiện cột + ghim cột khóa mã).
   - Bắt buộc bộ chọn phân trang **`15 / 25 / 50`** dòng/trang và nhãn `Trang X / Y · Tổng N bản ghi`.
   - Thanh công cụ từng màn hình Master bắt buộc có: `Tìm kiếm đa điều kiện`, `Thêm mới`, `Nhập Excel (.xlsx)`, `Xuất Excel (.xlsx)` (xuất đủ cột theo bộ lọc hiện hành), `In / Tải PDF` (bằng `PdfSharpCore`), và `DetailDrawer` xem 100% trường + audit log.
3. **Bù đủ 38 module đang bị stub `<= 3` field** (và 8 controller `2023.B.EQR` còn thiếu trong `EQR_CATALOG`) lên cấu hình metadata đầy đủ trường + kiểu dữ liệu + FK Lookup Picker.

### 3.2. Danh mục 16 Màn hình Master Data Bắt buộc (Full 1:1 Columns & Foreign Keys)

#### Nhóm A: Pháp nhân, Cơ quan Thuế & Mẫu Hóa đơn
| # | Mã màn hình & Bảng DB | Tình trạng hiện tại | Cột nghiệp vụ bắt buộc 1:1 & Khóa ngoại (FK) |
|---|---|---|---|
| 1 | **Hồ sơ Người nộp thuế (`EqrMstNnt`)** `/catalog/eqr-mstnnt` | Catalog có 57 field nhưng bảng lưới bị cắt còn 8 cột, thiếu quản lý CTS thực | `TenantId`, `MST` (PK), `OrgID`, `NNTFullName`, `MSTParent` (FK→`Mst_NNT`), `MSTLevel`, `GovTaxID` (FK→`Mst_GovTaxID`), `ProvinceCode` (FK), `DistrictCode` (FK), `NNTAddress`, `PresentBy`, `PresentIDNo`, `BusinessRegNo`, `ContactName/Phone/Email`, `AccNo/BankName`, `CANumber`, `CAOrg`, `CAEffDTimeUTCStart`, `CAEffDTimeUTCEnd`, `RegisterStatus`, `TCTStatus`, `FlagActive`, `LogoFilePath` |
| 2 | **Chứng thư số & HSM (`SigningCertificateProfile`)** *(MỚI)* | **Thiếu hoàn toàn** (đang dùng 1 demo cert tĩnh) | `Id`, `TenantId`, `MST` (FK→`Mst_NNT`), `ProviderType` (`HSM_CLOUD` / `HILO_REMOTE` / `USB_LOCAL` / `EFY`), `SerialNumber`, `Subject`, `Issuer`, `Thumbprint`, `ValidFrom`, `ValidTo`, `SignatureAlgorithm` (`RSA-SHA256`), `TsaUrl`, `IsDefault`, `FlagActive` |
| 3 | **Tờ khai 01/ĐKTĐ-HĐĐT (`TaxDeclaration01Dktd`)** *(MỚI)* | **Thiếu hoàn toàn** (chỉ có enum `100` chưa dùng) | `Id`, `TenantId`, `MST` (FK), `DeclarationNo`, `DeclarationType` (`NEW` / `CHANGE`), `GovTaxID` (FK), `HasAuthorityCode`, `PosCashRegisterFlag` (MTT), `MethodType` (`DIRECT` / `TVAN`), `CertListJson`, `XmlPayload`, `SignedXml`, `MTDiep100`, `Status` (`Draft`/`Sent100`/`Receipt102`/`Accepted103`/`Rejected103`), `CqtResponseXml`, `AcceptedAt` |
| 4 | **Mẫu hóa đơn & Dải số (`EqrInvoiceTempInvoice`)** `/catalog/eqr-temp-invoice` | Catalog có 31 field nhưng không nối với `Invoice`, thiếu Preview XSLT/A4 | `TInvoiceCode` (PK), `TenantId`, `MST` (FK), `InvoiceTGroupCode` (FK→`Invoice_TempGroup`), `InvoiceType` (FK→`Mst_InvoiceType`), `FormNo`, `Sign`, `MttFlag` (HĐ Máy tính tiền), `TInvoiceName`, `StartInvoiceNo`, `EndInvoiceNo`, `QtyUsed`, `LastInvoiceNo`, `EffDateStart`, `EffDateEnd`, `PaymentMethodCode` (FK), `LogoFilePath`, `WatermarkFilePath`, `TInvoiceStatus` (`PENDING`/`ISSUED`/`INACTIVE`), `Declaration01Id` (FK), `FlagActive` |
| 5 | **Trường tùy biến Mẫu HĐ (`EqrInvoiceTempCustomField`)** *(MỚI - lấy từ `2023.B.EQR`)* | **Thiếu trong `EQR_CATALOG`** (có trong 8 controller bị sót từ V20) | `Id`, `TenantId`, `TInvoiceCode` (FK→`Invoice_TempInvoice`), `DBFieldName`, `TCFType` (`MASTER`/`DETAIL`), `DisplayName`, `DBPhysicalType`, `IsRequired`, `FlagActive` |
| 6 | **Bản quyền & Hạn mức HĐ (`EqrInvoiceLicense`)** `/catalog/eqr-invoice-license` | Catalog chỉ có 7 field, tách rời với `Tenant.License` | `MST` (PK/FK), `TenantId`, `PackageCode`, `TotalQty`, `TotalQtyIssued`, `TotalQtyUsed`, `RemainingQty` (computed), `ValidFrom`, `ValidTo`, `AlertThresholdPct`, `FlagActive` + Tab lịch sử cấp gói `EqrInvoiceLicenseCreHist` |
| 7 | **Cơ quan Thuế & Địa giới (`EqrMstGovTaxId`, `Province`, `District`, `Ward`)** | `eqr-mst-province` chỉ có **3** field (stub!), thiếu liên kết tầng | `GovTaxID` (PK), `GovTaxName`, `ParentGovTaxID`, `ProvinceCode` (FK→`Mst_Province`), `DistrictCode` (FK→`Mst_District`), `WardCode` (FK→`Mst_Ward`), `GovTaxAddress`, `Level`, `FlagActive` |

#### Nhóm B: Khách hàng, Đại lý & Vùng thị trường
| # | Mã màn hình & Bảng DB | Tình trạng hiện tại | Cột nghiệp vụ bắt buộc 1:1 & Khóa ngoại (FK) |
|---|---|---|---|
| 8 | **Khách hàng / Người mua (`EqrMstCustomer`)** `/catalog/eqr-mst-customer` | Bị cắt còn 8 cột; `InvoicesTt78Page` chỉ cóp `BuyerName` + regex MST | `CustomerCodeSys` (PK), `OrgID`, `CustomerCode`, `CustomerName`, `TaxCode`, `GovIDType` (FK→`Mst_GovIDType`), `GovIDCardNo` (CCCD cho MTT NĐ 70), `CustomerType` (FK), `CustomerGrpCode` (FK), `CustomerSourceCode` (FK), `ProvinceCode` (FK), `DistrictCode` (FK), `WardCode` (FK), `AreaCode` (FK), `CustomerAddress`, `CustomerPhoneNo`, `CustomerEmail`, `BankCode`, `BankName`, `BankAccountNo`, `InvoiceCustomerName`, `InvoiceCustomerAddress`, `InvoiceOrgName`, `InvoiceEmailSend`, `CreditLimit`, `FlagDealer`, `FlagSupplier`, `FlagEndUser`, `TaxRiskStatus` (`SAFE`/`WARNING`/`SUSPENDED`), `FlagActive` |
| 9 | **Đại lý / NPP & Chiết khấu (`EqrMstDealer`, `EqrMapDealerDiscount`)** | `eqr-map-dealer-discount` chỉ có **3** field (stub!) | `DLCode` (PK), `DLName`, `DLType`, `MST`, `ParentDLCode`, `ProvinceCode` (FK), `AreaCode` (FK), `ContractNo`, `DiscountRate`, `CreditLimit`, `CommissionPolicyCode`, `UserCodeOwner` (FK→`Sys_User`), `FlagActive` |

#### Nhóm C: Hàng hóa, Biểu thuế & Đơn vị tính
| # | Mã màn hình & Bảng DB | Tình trạng hiện tại | Cột nghiệp vụ bắt buộc 1:1 & Khóa ngoại (FK) |
|---|---|---|---|
| 10 | **Hàng hóa & Dịch vụ (`EqrMstProduct`)** `/catalog/eqr-mst-product` | Bị cắt còn 8 cột; không liên thông dòng `InvoiceLine` | `ProductCode` (PK), `OrgID`, `ProductCodeUser`, `ProductName`, `ProductNameEN`, `ProductType` (`PRODUCT`/`SERVICE`/`COMBO`), `ProductGrpCode` (FK→`Mst_ProductGroup`), `BrandCode` (FK→`Mst_Brand`), `UnitCode` (FK→`Mst_Unit`), `VATRateCode` (FK→`Mst_VATRate`), `UPBuy`, `UPSell`, `ProductBarCode`, `GTIN`, `FlagSerial`, `FlagLot`, `QtyMinSt`, `QtyMaxSt`, `QtyEffSt`, `ProductOrigin`, `ProductExpiry`, `FlagSell`, `FlagBuy`, `FlagActive` |
| 11 | **Biểu Thuế suất GTGT & Phương thức TT (`EqrMstVatRate`, `EqrMstPaymentMethod`, `EqrMstUnit`)** | Tách rời, chưa gắn validate với dòng hàng TT78 | `VATRateCode` (PK: `0`, `5`, `8`, `10`, `KCT`, `KKKNT`), `VATRate`, `VATDesc`, `LegalDecreeRef` (vd: `NQ Giảm thuế 2025-2026`), `EffectiveFrom`, `EffectiveTo`, `FlagActive` · `PaymentMethodCode` (`TM`, `CK`, `TM/CK`, `TTD`, `BU_TRU`), `PaymentMethodName` |

#### Nhóm D: Kho Tem QR, Đóng gói, Truy xuất GS1 & Phân quyền Hệ thống
| # | Mã màn hình & Bảng DB | Tình trạng hiện tại | Cột nghiệp vụ bắt buộc 1:1 & Khóa ngoại (FK) |
|---|---|---|---|
| 12 | **Đợt Sinh Tem QR & Lệnh in (`EqrInvGenTimes`, `EqrInvInventoryGenId`)** | Sinh tối đa 500 tem, PIN tuần tự, không trừ quota | `GenTimesNo` (PK), `MST` (FK), `ProductCode` (FK), `PrintTempCode` (FK→`Temp_PrintTemp`), `OrderSRNoSys`, `PrintOrdNo`, `Qty`, `QtyPrintedTotal`, `QtyPrintRemain`, `QRType`, `FlagPIN`, `FlagSerial`, `FlagMap`, `ProductionLotNo`, `ProductionDate`, `ShiftInCode`, `UserKCS`, `Status` |
| 13 | **Kho Hàng & Tem Xác thực (`EqrMstInventory`, `EqrInvInventoryVerifiedId`, `EqrInvVerifiedIdInOut`)** | `eqr-verifiedid-inout` có **0** field trong catalog! Không tạo/sửa được | `InvCode` (PK), `InvName`, `InvType` (FK), `InvLevelType` (FK), `InvBUCode`, `InvAddress`, `InvContactPhone` · `IDNo` (PK), `ProductCode` (FK), `BoxNo`, `CanNo`, `IF_InvInNo`, `IF_InvOutNo`, `IVerifiedIDInOutNo`, `CustomerCodeCurr` (FK), `WarrantyDateStart`, `FlagMap/Box/Can/Sales/NG/PIN` |
| 14 | **Quản lý Hỏng vỡ & Tem Trung tính (`EqrInvFBrokenStamp`, `EqrInvInventoryNeutralId`)** | `eqr-broken-stamp` chỉ có **3** field; `eqr-neutral-id` chỉ có **1** field | `IF_BSNo` (PK), `InvCode` (FK), `WorkShopCode` (FK), `StationCode` (FK), `ShiftCode` (FK), `ReasonCode`, `Status` (`PENDING`/`APPROVED`), `TotalBrokenQty`, danh sách chi tiết `IDNo`/`SerialNo` hỏng cần hủy vĩnh viễn khỏi vòng đời |
| 15 | **Chuẩn Truy xuất GS1 (`EqrMstCte`, `EqrMstKde`, `EqrCteKde`, `EqrMstGln`, `EqrEltsEventEvent`)** | Rời rạc, `eqr-elts` có **0** field, `eqr-elts-etem` có **1** field | `CTECode` (PK), `CTEName`, `KDECode` (PK), `KDEName`, `DataType`, `IsMandatory`, `GLNCode` (PK), `OrgID` (FK), `EventNo` (PK), `IDNo`/`LotNo`, `EventDTimeUTC`, `LocationGLN`, `SyncEltsStatus` |
| 16 | **Phân quyền & Tham số Hệ thống (`EqrSysUser`, `EqrSysGroup`, `EqrSysObject`, `EqrSysAccess`, `EqrMstParam`)** | `EqrSysAccess` chưa được check ở bất kỳ API nào; `Mst_Param` không có reload | `UserCode` (PK), `UserName`, `EMail`, `PhoneNo`, `MST` (FK), `DepartmentCode` (FK), `FlagSysAdmin`, `FlagNNTAdmin`, `FlagDLAdmin`, `MfaEnabled`, `LastLoginAt`, `FlagActive` · `GroupCode`, `ObjectCode`, `ModuleCode`, `CanView/Create/Edit/Delete/Approve/Sign/Export` |

---

## Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI

### 4.1. Chẩn đoán & Sửa lỗi Báo cáo hiện hành
- Khắc phục ngay lỗi logic ở `EqrReportsPage.jsx:81,89`: thay thế 2 nút xuất hardcoded `BangKeHoaDonTT78` bằng API xuất **đúng bộ dữ liệu, cột và bộ lọc của báo cáo đang mở** (`/api/v1/export/report/{reportId}.xlsx` và `.pdf` dùng `ClosedXML` + `PdfSharpCore`).
- Sửa công thức **BC26/AC** (`WA_Rpt_InvoiceInvoice_ResultUsed`): lấy tồn đầu kỳ từ dải `[StartInvoiceNo..EndInvoiceNo]` trừ `LastInvoiceNo` của từng `EqrInvoiceTempInvoice` theo từng ký hiệu `(FormNo, Sign)` và phân loại rõ: *Đã sử dụng (`Authorized`)*, *Xóa bỏ (`Cancelled`/`Rejected`)*, *Điều chỉnh/Thay thế*, *Tồn cuối kỳ*.

### 4.2. Danh mục 14 Báo cáo Quản trị, Thuế & BI Bắt buộc (Kèm Công thức chuẩn)

#### Nhóm 1: Báo cáo Thuế & Tuân thủ Pháp luật (Tax & Compliance)
1. **Bảng kê Hóa đơn Bán ra (Mẫu 01-1/GTGT):**
   - Nhóm theo 6 mức thuế suất (`0%`, `5%`, `8%`, `10%`, `KCT`, `KKKNT`), tách rõ Hóa đơn gốc, Hóa đơn điều chỉnh tăng/giảm (cộng/trừ đúng giá trị âm), Hóa đơn thay thế/hủy (hiển thị ghi chú trạng thái không cộng doanh số lặp).
   - *Công thức:* `DoanhSoChiuThue = Sum(Subtotal_Authorized + Subtotal_AdjDelta)`, `ThueGTGTDauRa = Sum(Vat_Authorized + Vat_AdjDelta)`.
2. **Bảng kê Hóa đơn Mua vào (Mẫu 01-2/GTGT):**
   - Liệt kê các hóa đơn đầu vào (`EqrInvoiceInvoiceInput`) đã qua kiểm tra chữ ký XAdES hợp lệ và `TaxRiskStatus = SAFE`, tách thuế GTGT được khấu trừ vs không đủ điều kiện khấu trừ.
3. **Báo cáo Tình hình Sử dụng Hóa đơn (BC26/AC nâng cấp theo NĐ 123/TT78):**
   - Theo dõi từng `TInvoiceCode` (`FormNo`, `Sign`): `TonDauKy = Max(0, EndNo - PrevLastNo)`, `PhatHanhMoi = Count(NewRange)`, `SuDung = Count(Authorized + Adjusted + Replaced)`, `XoaBo = Count(Cancelled)`, `TonCuoiKy = TonDauKy + PhatHanhMoi - SuDung - XoaBo`.
4. **Báo cáo Tình hình Xử lý Sai sót 04/SS-HĐĐT & Tờ khai 01/ĐKTĐ:**
   - Theo dõi từng thông điệp `204` (`Giải trình`, `Hủy`, `Điều chỉnh`, `Thay thế`), trạng thái CQT tiếp nhận/chấp nhận, tỷ lệ sai sót trên tổng hóa đơn phát hành.

#### Nhóm 2: Báo cáo Doanh thu, Khách hàng & Công nợ Thuế
5. **Báo cáo Doanh thu Thuần & Biên Lợi nhuận theo Sản phẩm / Nhóm hàng (`Mst_Product`):**
   - *Công thức:* `DoanhThuThuan = Sum(Qty * UnitPrice - ValDiscount)` (từ HĐ `Authorized`/`Adjusted`), `GiaVonUocTinh = Sum(Qty * Mst_Product.UPBuy)`, `BienLaiGop(%) = (DoanhThuThuan - GiaVonUocTinh) / DoanhThuThuan * 100`.
6. **Báo cáo Doanh thu & Cơ cấu Hóa đơn theo Khách hàng / Đại lý / Tỉnh thành (`Mst_Customer`, `Mst_Dealer`, `Mst_Province`):**
   - Xếp hạng Top 20 Khách hàng B2B vs Khách lẻ (MTT), tần suất xuất hóa đơn, giá trị trung bình hóa đơn `AOV = DoanhThuThuan / SoHoaDonHopLe`.
7. **Báo cáo So sánh Doanh thu Hóa đơn theo Kỳ (MoM / QoQ / YoY) & Đa tiền tệ:**
   - Quy đổi VND theo `CurrencyRate` tại ngày lập (`NLap`), tính `TangTruong(%) = (KyNay - KyTruoc) / KyTruoc * 100`.
8. **Báo cáo Tổng hợp Doanh thu SaaS & Mức tiêu thụ License theo Tổ chức/NNT (`Tenant`, `EqrInvoiceLicense`):**
   - Dành cho đơn vị vận hành đa tenant: theo dõi `ARPU`, số lượng hóa đơn đã tiêu thụ, gói sắp hết hạn (`ValidUntil <= Today + 30d`), và **Dự báo ngày cạn Quota:** `DaysToExhaustion = Remaining / AvgDailyIssue30d`.

#### Nhóm 3: Báo cáo Vận hành Cổng CQT/TVAN & SLA
9. **Báo cáo Hiệu suất Truyền nhận CQT / TVAN (`Hilo`, `EFY`, `CyberLotus`):**
   - *Công thức:*
     - `FTR (First-Time Pass Rate %) = Count(Authorized_LanDau) / Count(TongLanGui_200) * 100`
     - `TyLeTuChoiCQT (%) = Count(Rejected_999) / Count(TongLanGui_200) * 100`
     - `LatencyTrungBinh(ms)` & `P95 Latency` theo từng Provider, phát hiện lỗi XML thường gặp theo `MaLoiGDich`.
10. **Báo cáo Theo dõi Chứng thư số, Hàng đợi Email & Portal Khách hàng:**
    - Tỷ lệ gửi email thành công (`EmailDelivered / TotalAuthorized`), hóa đơn chưa gửi được email (bounce), tỷ lệ khách hàng đã xem/tải hóa đơn qua Portal.

#### Nhóm 4: Báo cáo Kho Tem QR, Truy xuất, Bảo hành & Khuyến mãi (EQR)
11. **Báo cáo Nhập – Xuất – Tồn Kho Thành phẩm & Serial/Tem QR (`InvF_InventoryMovement`, `Inv_InventoryBalance`):**
    - *Công thức:* `TonCuoiKy = TonDauKy + NhapTrongKy - XuatTrongKy - HaoHut_TemHong (InvF_BrokenStamp)`. Có **Drill-down** từ tổng số lượng xuống từng `BoxNo / CanNo / IDNo`.
12. **Báo cáo Đối soát 2 chiều Xuất kho EQR (`InvF_InventoryOutFG`) vs Hóa đơn TT78 (`Invoice`):**
    - Phát hiện ngay **PXK đã xuất hàng nhưng chưa xuất hóa đơn** (rủi ro trốn/chậm khai thuế theo NĐ 123!) hoặc hóa đơn xuất sai lệch số lượng so với thực xuất kho.
13. **Báo cáo Phân tích Lịch sử Kích hoạt Bảo hành & Quét QR Chống giả (`Inv_InventoryVerifiedID` + GPS/IP):**
    - Bản đồ nhiệt vùng quét (`ProvinceCode` / `MapLatitude, Longitude`), phát hiện **Tem quét bất thường** (`SearchCount > Ngưỡng` hoặc quét tại 2 tỉnh cách xa nhau trong `< 1 giờ` → cảnh báo giả mạo / vượt tuyến đại lý).
14. **Báo cáo Hiệu quả Chiến dịch Khuyến mãi & Đối soát TopUp (`Lottery_MstCampaign`, `Lottery_TransactionLog`):**
    - Số lượng quét trúng/trượt theo Tier (`Diamond..Bronze`), tỷ lệ sử dụng ngân sách `PIdxCurrentBronze / PMaxBronze`, đối soát 1:1 giữa `WinnerLog` và giao dịch nạp thẻ VIHAT thành công/treo.

### 4.3. Thiết kế Biểu đồ & Drill-down trên BI Analytics Dashboard
- **4 KPI Banner:** Doanh thu thuần sau điều chỉnh, Thuế GTGT phải nộp (Đầu ra − Đầu vào được khấu trừ), Tỷ lệ cấp mã CQT thành công (`FTR%`), Số PXK chưa xuất hóa đơn.
- **4 Biểu đồ tương tác (click để drill-down xuống danh sách chứng từ gốc):**
  1. *Stacked Bar Chart:* Doanh thu & VAT 12 tháng tách theo thuế suất (`0% / 5% / 8% / 10%`).
  2. *Funnel / Status Flow Chart:* `Draft → Signed → Sent → Authorized → Adjusted/Replaced/Cancelled` kèm điểm nghẽn SLA.
  3. *Dual-Axis Line + Bar Chart:* Lượng hóa đơn phát hành/ngày vs Độ trễ phản hồi CQT (`P95 ms`).
  4. *Geo / Top-N Horizontal Bar:* Top 10 Khách hàng & Top 10 Sản phẩm có tỷ lệ xuất hóa đơn/biên lợi nhuận cao nhất.

---

## Phần 5: Ma trận Quyền hạn (RBAC Roles), Quy tắc Tự động hóa & Kiểm soát Rủi ro / Tuân thủ Pháp luật VN 2026

### 5.1. Ma trận Quyền hạn RBAC (Ánh xạ 1:1 xuống `EqrSysGroup` / `EqrSysObject` / `EqrSysAccess`)

| Vai trò (RoleCode) | Xem Dashboard & Tra cứu | Tạo/Sửa Master Data | Lập Nháp HĐ TT78 | Duyệt Nội bộ (Checker) | Ký số & Phát hành CQT | Hủy / Điều chỉnh / Thay thế (04/SS) | Duyệt HĐ Đầu vào | Quản lý Kho & Tem QR EQR | Quản trị User / RBAC / License |
|---|---|---|---|---|---|---|---|---|---|
| **`SuperAdmin`** (Quản trị SaaS) | Toàn hệ thống | ✅ | ❌ *(tách quyền)* | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ (Full Tenant/License) |
| **`TenantAdmin`** (Giám đốc / Admin đơn vị) | Toàn Tenant | ✅ | ✅ | ✅ | ✅ *(khi được gán CTS)* | ✅ | ✅ | ✅ | ✅ (Trong Tenant) |
| **`ChiefAccountant`** (Kế toán trưởng) | Toàn Tenant | ✅ (NNT/KH/Thuế) | ✅ | ✅ **(Bắt buộc)** | ✅ | ✅ **(Duyệt 04/SS)** | ✅ **(Duyệt GTGT)** | 👁️ Xem đối soát | ❌ |
| **`InvoiceOperator`** (Kế toán viên HĐĐT) | Hóa đơn & Master | ✅ (KH/SP) | ✅ | ❌ *(Maker)* | ⚙️ *(Theo hạn mức)* | 📝 Lập đề xuất 04/SS | 📝 Import & Kiểm tra | ❌ | ❌ |
| **`WarehouseKCS`** (Thủ kho & KCS EQR) | Kho & Tem QR | ✅ (SP/Kho/Xưởng) | 📝 Đề nghị xuất HĐ từ PXK | ❌ | ❌ | ❌ | ✅ (Khớp phiếu nhập) | ✅ (Full EQR) | ❌ |
| **`SalesDealerManager`** (Kinh doanh / Đại lý) | Doanh thu & Đại lý | ✅ (KH/Đại lý) | 📝 Tạo yêu cầu HĐ | ❌ | ❌ | ❌ | ❌ | 👁️ Xem tồn & bảo hành | ❌ |
| **`AuditorReadOnly`** (Kiểm toán / Cơ quan Thuế) | 👁️ Toàn bộ + Audit | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | 👁️ | ❌ |

> **Nguyên tắc Maker–Checker (Segregation of Duties):** Khi bật cấu hình `Mst_Param.ENABLE_INVOICE_APPROVAL = 1`, tài khoản `CreateBy` (lập nháp) **bị cấm** tự gọi `ApprovedAsync` / `IssuedAsync` hoặc tự duyệt `04/SS` trên chính hóa đơn đó nếu tổng giá trị vượt ngưỡng `APPROVAL_THRESHOLD_AMOUNT` (ví dụ `20.000.000 VNĐ`).

### 5.2. 10 Quy tắc Tự động hóa Nghiệp vụ (Automation Rules)

1. **`AUTO-01` — Đối soát CQT Bất đồng bộ Backoff:** Tự động poll mọi hóa đơn `Sent (200/300)` theo chu kỳ `15s → 30s → 2m → 10m` và ghi kết quả `301/999` vào `TVanTransactionLog` bền vững.
2. **`AUTO-02` — Cấp mã xong tự phát hành cho Người mua:** Ngay khi nhận `MCCQThue (301)` → tự động sinh PDF `PdfSharpCore` gắn QR tra cứu, lưu hash SHA-256 XML, và xếp hàng gửi Email + Webhook ERP.
3. **`AUTO-03` — Cảnh báo sớm Sắp hết Dải số / License / Chứng thư số:** Quét định kỳ 08:00 hàng ngày: cảnh báo khi Dải số còn `< 10%`, License còn `< 15%` hoặc `< 15 ngày`, Chứng thư số còn `< 30 ngày`.
4. **`AUTO-04` — Chặn & Cảnh báo Chậm xuất Hóa đơn từ Xuất kho EQR:** Nếu `InvF_InventoryOutFG` đã `APPROVE` quá **24 giờ** chưa có `UnifiedInvoiceId` liên kết → tạo cảnh báo rủi ro tuân thủ NĐ 123 (xuất hàng không hóa đơn).
5. **`AUTO-05` — Tự động Kiểm tra XML & MST Rủi ro cho Hóa đơn Đầu vào:** Khi file XML đầu vào được tải lên → tự chạy Verify XAdES-BES + đối chiếu danh sách MST cảnh báo rủi ro thuế trước khi cho phép kế toán hạch toán.
6. **`AUTO-06` — Tự động Khóa/Cảnh báo Tem QR Quét Bất thường:** Nếu cùng 1 `IDNo` có `SearchCount > 5` trong 24h hoặc xuất hiện tại > 2 tỉnh/thành phố cách xa nhau trong `< 2 giờ` → tự đánh dấu `SuspectFlag` trên `EqrInvInventoryNeutralId` / `EqrVerifiedId` và đẩy cảnh báo chống hàng giả.
7. **`AUTO-07` — Khóa Chỉnh sửa PXK Sau Cửa sổ Thời gian (`Mst_Param`):** Tự động khóa `FlagAllowModify = '0'` trên `EqrInvVerifiedIdInOut` khi quá `INBRAND_MINUTECHECK_UPDPXK` phút kể từ lúc duyệt xuất.
8. **`AUTO-08` — Bảng tổng hợp 202 Cuối ngày:** Vào 23:00 hằng ngày, tự động gom các hóa đơn Không mã (`HasAuthorityCode = false`) phát sinh trong ngày tạo bản nháp Bảng tổng hợp `202` trình Kế toán trưởng ký gửi.
9. **`AUTO-09` — Auto-Retry Hàng đợi Email & ELTS Sync:** Tự thử lại tối đa 5 lần khi SMTP/Elasticsearch gián đoạn, chuyển sang `DeadLetterQueue` (`Wrn_WarningSyncES`) và hiển thị trên Dashboard giám sát.
10. **`AUTO-10` — Kiểm tra Đồng bộ DB/Cache Tham số:** Khi cập nhật `Mst_Param` hoặc `EqrMstVatRate`, tự động phát tín hiệu invalidate cache đa node qua Redis Pub/Sub (thay vì phải restart server như kiến trúc cũ).

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026
- **Thông tư 78/2021/TT-BTC & Nghị định 123/2020/NĐ-CP & Nghị định 70/2025/NĐ-CP (hiệu lực từ 01/06/2025 – áp dụng xuyên suốt 2026):**
  - **Chuẩn XML 2.1.0 & Chữ ký số:** Nâng cấp `XadesInvoiceSigner` từ RSA-SHA1 lên **RSA-SHA256** (`http://www.w3.org/2001/04/xmldsig-more#rsa-sha256` và digest `http://www.w3.org/2001/04/xmlenc#sha256`), nhúng đúng `SigningCertificate` (`QualifyingProperties/SignedProperties/SignedSignatureProperties`) và tùy chọn Timestamp TSA.
  - **Hóa đơn Máy tính tiền (MTT) & Định danh người mua cá nhân:** Bổ sung trường `BuyerCitizenId` (Số CCCD/Định danh cá nhân cho người mua không lấy MST theo NĐ 70/2025) và `MttTerminalCode` + dải ký hiệu chữ cái thứ 6 là `M` (`1C26M...`).
  - **Thời điểm lập & Ký số:** Ràng buộc `NLap` (ngày lập) không lệch quá giới hạn cho phép so với `SigningTime` (ngày ký) khi gửi CQT; lưu vết bắt buộc cả 2 mốc theo múi giờ `+07:00`.
  - **Bảo toàn dữ liệu 10 năm & Chống giả mạo:** Mỗi hóa đơn `Authorized` lưu `XmlSha256Hash` + `OriginalXmlCompressed` bất biến; cấm tuyệt đối `DELETE` vật lý trên hóa đơn đã cấp số (`InvoiceNo != null`), chỉ cho phép `04/SS` (`Cancelled`/`Adjusted`/`Replaced`).
  - **Bảo mật Multi-Tenant & Vệ sinh thương hiệu:** Đóng 100% lỗ hổng anonymous trên 40 file endpoint EQR; bắt buộc xác thực JWT/API-Key + check `EqrSysAccess` trên mọi request; quét CI đảm bảo **0 chuỗi định danh thương hiệu di sản** trên toàn bộ UI, CSS, PDF, Excel, XML và mã nguồn dịch vụ.

---

## Phần 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA Pages — Wave 1/2/3)

### 6.1. DB Schema Delta (Tương thích song song SQLite & PostgreSQL Neon)

1. **Hợp nhất & Nâng cấp bảng Hóa đơn (`Invoices` & `Eqr_Invoice_Invoice`):**
   - Bổ sung vào `Invoices` (và ánh xạ đồng bộ 1:1 sang `Eqr_Invoice_Invoice` làm single source of truth):
     - `FormNo` (`varchar(10)`), `TInvoiceCode` (`varchar(50)`, FK→`Eqr_Invoice_TempInvoice`), `BuyerCodeSys` (`varchar(50)`, FK→`Eqr_Mst_Customer`), `BuyerTaxCode` (`varchar(20)`), `BuyerCitizenId` (`varchar(20)`), `BuyerAddress` (`varchar(400)`), `BuyerEmail` (`varchar(200)`), `BuyerPhone` (`varchar(30)`), `BuyerBankAcc` (`varchar(100)`), `PaymentMethodCode` (`varchar(20)`), `CurrencyCode` (`varchar(10)`), `CurrencyRate` (`numeric(18,4)`), `DiscountTotal` (`numeric(18,2)`), `IsCashRegisterMtt` (`bool`), `ApprovalStatus` (`varchar(30)`), `ApprovedBy` (`varchar(50)`), `ApprovedAt` (`timestamptz`), `SignedAt` (`timestamptz`), `XmlSha256Hash` (`varchar(64)`), `RefOutDocNo` (`varchar(50)` — link `InvF_InventoryOutFG`), `AdjType` (`varchar(20)`), `RelatedInvoiceMetaJson` (`text` — `<TTHDLQuan>`).
   - Bổ sung vào `InvoiceLine`: `ProductCode` (`varchar(50)`), `UnitCode` (`varchar(20)`), `UnitName` (`varchar(50)`), `DiscountRate` (`numeric(6,2)`), `DiscountAmount` (`numeric(18,2)`), `VatRateCode` (`varchar(10)`), `LineNature` (`int` — 1: Hàng hóa, 2: Khuyến mãi, 3: Chiết khấu, 4: Ghi chú).
2. **Các bảng mới bắt buộc tạo:**
   - `TaxDeclaration01Dktd` (`Id`, `TenantId`, `MST`, `DeclarationNo`, `DeclarationType`, `GovTaxID`, `HasAuthorityCode`, `IsMtt`, `CertsJson`, `SignedXml`, `MTDiep`, `Status`, `CqtResponseJson`, `CreatedAt`, `AcceptedAt`).
   - `InvoiceErrorNotice04Ss` (`Id`, `TenantId`, `InvoiceId`, `NoticeNo`, `NoticeType`, `Reason`, `AgreementFilePath`, `AgreementSignedAt`, `MTDiep204`, `SignedXml`, `Status`, `CqtResponseCode`, `CqtResponseMessage`, `CreatedBy`, `CreatedAt`).
   - `InvoiceSummary202` (`Id`, `TenantId`, `MST`, `SummaryPeriod`, `SummaryType`, `InvoiceCount`, `TotalAmount`, `TotalVat`, `SignedXml`, `MTDiep202`, `Status`, `CreatedAt`).
   - `TVanTransactionLog` (`Id`, `TenantId`, `InvoiceId`, `DeclarationId`, `Notice04Id`, `Provider`, `Operation`, `MTDiep`, `MessageType`, `ResponseType`, `AuthorityCode`, `ErrorCode`, `ErrorMessage`, `RequestXml`, `ResponseXml`, `DurationMs`, `CreatedAt`) — *thay thế `TVanAuditStore` trên RAM!*
   - `SigningCertificateProfile` (`Id`, `TenantId`, `MST`, `ProviderType`, `SerialNumber`, `Subject`, `Thumbprint`, `EncryptedPfxOrRef`, `ValidFrom`, `ValidTo`, `IsDefault`, `FlagActive`).
   - `InvoiceEmailDispatch` (`Id`, `TenantId`, `InvoiceId`, `RecipientEmail`, `PortalToken`, `Status`, `RetryCount`, `LastError`, `SentAt`, `FirstOpenedAt`).
   - `InboundInvoiceVerification` (`Id`, `TenantId`, `InvoiceInputCode`, `SellerMst`, `SignatureValid`, `SellerRiskStatus`, `ThreeWayMatchStatus`, `MatchedInDocNo`, `VatDeductible`, `VerifiedBy`, `VerifiedAt`, `Note`).
   - `SlaEscalationAlert` (`Id`, `TenantId`, `AlertType`, `Severity`, `EntityKey`, `Message`, `Status`, `AssignedRole`, `CreatedAt`, `ResolvedAt`).

### 6.2. API Endpoints & Bảo mật cần Bổ sung / Chuẩn hóa

- **Middleware Bảo mật Hợp nhất (thay `EqrEndpointHelper` rỗng hiện tại):**
  - `RequireTenantAndPermission(moduleCode, action)`: đọc `TenantId` chuẩn từ JWT claim (`tid`/`tenantId`) hoặc `X-Api-Key` hợp lệ (sai key → `401`, không bao giờ fallback về `seedTenantId`), kiểm tra quyền `EqrSysAccess` theo `UserCode` + `GroupCode`, chỉ cho phép anonymous ở `/healthz` và cổng tra cứu công khai `/api/public/lookup/*`.
- **Nhóm Endpoint mới / nâng cấp:**
  - `POST /api/v1/tax-declarations/01-dktd`, `POST /api/v1/tax-declarations/{id}/send`, `POST /api/v1/tax-declarations/{id}/poll` (01/ĐKTĐ-HĐĐT `100→102→103`).
  - `POST /api/v1/invoices/{id}/submit-approval`, `POST /api/v1/invoices/{id}/approve`, `POST /api/v1/invoices/{id}/reject-approval` (Maker–Checker).
  - `POST /api/v1/invoices/{id}/error-notice-04ss` (sinh XML 04/SS thật + ký XAdES SHA-256 + gửi `MLTDiep 204` qua `ITaxAuthorityClient`).
  - `POST /api/v1/invoices/summary-202/generate`, `POST /api/v1/invoices/summary-202/{id}/send` (Bảng tổng hợp HĐ không mã & MTT).
  - `POST /api/v1/invoices/from-eqr-out/{invOutNo}` (Liên thông 1 chạm từ `InvF_InventoryOutFG` / `Inv_VerifiedIDInOut` → Nháp Hóa đơn TT78).
  - `POST /api/v1/inbound-invoices/import-xml`, `POST /api/v1/inbound-invoices/{code}/verify`, `POST /api/v1/inbound-invoices/{code}/match-inventory`.
  - `POST /api/v1/certificates`, `POST /api/v1/certificates/{id}/test-sign`, `GET /api/v1/tvan-logs` (truy vấn DB `TVanTransactionLog` có phân trang).
  - `GET /api/v1/reports/{reportCode}` (14 báo cáo chuẩn) & `GET /api/v1/export/report/{reportCode}.xlsx` / `.pdf` (dùng `ClosedXML` + `PdfSharpCore`).
  - `GET /api/public/lookup/invoice` & `GET /api/public/lookup/qr/{idNo}` (Cổng tra cứu công khai an toàn bằng `PortalToken` / `AuthorityCode` / `IDNo`, không lộ danh sách hóa đơn của tenant như `LookupPage.jsx:39` đang gọi `/api/invoices`!).

### 6.3. React SPA Pages & Refactor Kiến trúc Giao diện

- **Dọn sạch & Chuẩn hóa Design System:**
  - Xóa hoàn toàn 211 file `.html` trong `wwwroot/` và xóa nút `Mở biểu mẫu nâng cao`.
  - Đổi tên toàn bộ 101 class CSS di sản trong `App.jsx` và `styles.css` sang tiền tố `qi-*` sạch thương hiệu; bảo đảm `1440×900` không tràn ngang (`scrollWidth <= clientWidth`).
- **Nâng cấp 5 trang hiện có:**
  - `DashboardPage.jsx`: Hiển thị KPI doanh thu sau điều chỉnh, thuế GTGT ròng, `FTR%` CQT, cảnh báo SLA/CTS/Quota/PXK chưa xuất HĐ, giữ nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay header.
  - `InvoicesTt78Page.jsx`: Hợp nhất UI với `EqrInvoiceTempInvoice` (chọn Mẫu số/Ký hiệu từ dải số sống), hỗ trợ chọn KH từ `Mst_Customer`, chọn SP + ĐVT + VAT + Chiết khấu từ `Mst_Product`, hỗ trợ MTT, luồng Maker–Checker, xuất PDF bằng `PdfSharpCore`, và modal 04/SS gửi thông điệp `204` thật.
  - `TaxAuthorityPage.jsx`: Tích hợp cấu hình `SigningCertificateProfile` + đọc nhật ký bền vững từ `TVanTransactionLog` DB có phân trang `15/25/50` và lọc theo Provider/Mã lỗi.
  - `EqrReportsPage.jsx`: Nâng cấp thành **14 báo cáo** (thuế, doanh thu, BI, kho EQR), kết nối biểu đồ tương tác + drill-down, và sửa nút Excel/PDF xuất đúng dữ liệu báo cáo đang chọn.
  - `GenericModulePage.jsx`: Bỏ cắt 8 cột, bổ sung bộ chọn phân trang `15 / 25 / 50`, hoàn thiện metadata đầy đủ cho 38 module stub + 8 controller V20 còn thiếu, có nút `Xuất Excel (.xlsx)` & `In / Tải PDF` chuẩn mọi trang.
- **Thêm 6 trang React chuyên biệt mới:**
  1. `TaxDeclarations01Page.jsx` — Quản lý & Gửi Tờ khai 01/ĐKTĐ-HĐĐT (`100→102→103`).
  2. `ErrorNotices04SsPage.jsx` — Trung tâm Xử lý Sai sót 04/SS-HĐĐT (`204`), Biên bản điện tử & HĐ Điều chỉnh/Thay thế.
  3. `InvoiceTemplatesAndRangesPage.jsx` — Trình thiết kế Mẫu hóa đơn, Trường tùy biến & Quản lý Dải số `StartInvoiceNo..EndInvoiceNo`.
  4. `InboundInvoicesPage.jsx` — Tiếp nhận XML Hóa đơn Đầu vào, Kiểm tra XAdES/MST rủi ro & Đối soát 3 chiều.
  5. `EqrWarehouseToInvoicePage.jsx` — Liên thông Kho thành phẩm / Xuất ghép tem QR `Inv_VerifiedIDInOut` → Lập Hóa đơn TT78 & Kiểm soát Quét giả.
  6. `RbacAndAuditPage.jsx` — Quản trị Người dùng, Nhóm quyền `EqrSysAccess` (Ma trận phân quyền), Phê duyệt License & Nhật ký SLA.

---

### 6.4. Lộ trình Triển khai theo 3 Đợt (Wave 1 / Wave 2 / Wave 3)

| Đợt | Trọng tâm kỹ thuật & nghiệp vụ | Đầu ra kiểm chứng được (Definition of Done) |
|---|---|---|
| **Wave 1: Nền tảng An toàn, Pure React & Hợp nhất Lõi** | 1. Sửa `EqrEndpointHelper` & gắn Tenant Isolation + `EqrSysAccess` RBAC trên toàn bộ 43 file endpoint.<br>2. Xóa 211 file `.html` tĩnh trong `wwwroot/`; xóa `mod.htmlFile`; đổi tiền tố CSS di sản → `qi-*` và xóa sạch 100% định danh thương hiệu cũ trong CSS/C#.<br>3. Thay `QuestPDF` bằng **`PdfSharpCore`** thuần managed + thêm `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0` vào `Dockerfile`; chuyển `EqrDbInitializer` sang chạy nền an toàn để `/healthz` trả `200 OK` tức thì.<br>4. Lưu bền vững `TVanTransactionLog` xuống DB và hợp nhất `Invoice` ↔ `EqrInvoiceInvoice` + `EqrInvoiceTempInvoice` + `EqrInvoiceLicense`. | - `0` file `.html` UI trong `wwwroot/`, `0` chuỗi định danh thương hiệu cũ.<br>- `401/403` hoạt động đúng khi thiếu token hoặc sai quyền.<br>- `PdfSharpCore` xuất PDF tiếng Việt 0 MB native SkiaSharp.<br>- `/healthz` < 50ms ngay khi khởi động trên Neon Postgres. |
| **Wave 2: Tuân thủ TT78/NĐ70 Toàn diện & Master Data 1:1** | 1. Triển khai Tờ khai `01/ĐKTĐ-HĐĐT` (`100→102→103`) & Chứng thư số `SigningCertificateProfile` với **RSA-SHA256 XAdES-BES**.<br>2. Triển khai `04/SS-HĐĐT` thật (`MLTDiep 204`) + `<TTHDLQuan>` cho Điều chỉnh/Thay thế + Bảng tổng hợp `202` & Hóa đơn Máy tính tiền (MTT).<br>3. Xây dựng luồng Hóa đơn đầu vào XML Verify + Check MST rủi ro + Khớp 3 chiều.<br>4. Nâng cấp `GenericModulePage.jsx` (full columns, phân trang `15/25/50`, hoàn thiện 38 module stub + 8 controller V20 bị sót). | - XML TT78 2.1.0 pass 100% kiểm định Hilo với thuật toán SHA-256 + `<TTHDLQuan>` khi điều chỉnh/thay thế.<br>- Toàn bộ 217+ màn hình Master hiển thị đủ cột, phân trang `15/25/50`, CRUD thật + Excel/PDF. |
| **Wave 3: Liên thông EQR, BI Analytics & Tự động hóa SLA** | 1. Nối liên thông `InvF_InventoryOutFG` / `Inv_VerifiedIDInOut` → Draft TT78; chuẩn hóa `EqrInvGenTimes` CSPRNG PIN + worker nền không giới hạn 500 tem; idempotent TopUp `Lottery_*`.<br>2. Triển khai hàng đợi Email + Buyer Portal Token (sửa `LookupPage.jsx` dùng cổng công khai an toàn).<br>3. Hoàn thiện 14 Báo cáo Thuế/Doanh thu/BI/EQR + xuất Excel/PDF theo từng báo cáo + biểu đồ drill-down + 10 Automation SLA rules.<br>4. Kiểm thử tải & Live Chrome `1440×900` trên Render 512MB. | - Xuất kho EQR sinh hóa đơn TT78 1 chạm, đối soát chênh lệch 0%.<br>- 14/14 báo cáo xuất binary `PK` / `%PDF-` đúng dữ liệu thực tế.<br>- Live Chrome `1440×900`: `0` tràn ngang, `0` console/HTTP error, `0` OOM khi in PDF liên tiếp. |
