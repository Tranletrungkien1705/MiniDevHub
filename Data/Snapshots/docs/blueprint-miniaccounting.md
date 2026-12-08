# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ & KỸ THUẬT DOANH NGHIỆP: MINIACCOUNTING

**Phân hệ & Miền nghiệp vụ:** Hệ thống Kế toán Kép Doanh nghiệp Việt Nam (Chuẩn Thông tư 133/2016/TT-BTC, Thông tư 200/2014/TT-BTC & lộ trình Thông tư 99/2025/TT-BTC hiệu lực từ 01/01/2026, Thông tư 88/2021/TT-BTC, Nghị định 123/2020/NĐ-CP & 70/2025/NĐ-CP, Thông tư 78/2021/TT-BTC, Luật Kế toán 88/2015/QH13, Luật Thuế GTGT 48/2024/QH15 & Luật Quản lý thuế sửa đổi 56/2024/QH15)  
**Kiến trúc đích:** 100% Pure React SPA (`clientapp/` — Vite + React) + .NET 8 Web API + PostgreSQL (Neon/Schema `miniaccounting`) / SQLite + Redis Cache + `ClosedXML` (`.xlsx`) + `PdfSharpCore` (`.pdf` thuần managed C#, 0 MB native SkiaSharp, an toàn Render Free 512MB) + Hóa đơn Điện tử XML TT78 2.1.0 (`XAdES-BES` / Hilo CQT)  
**Chuẩn đối sánh (Benchmark 2026):** MISA AMIS Kế toán, SAP S/4HANA Finance / Business One, Odoo Accounting Enterprise, KiotViet / Sapo / Base Finance  

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN TOÀN DIỆN (FORENSIC CODEBASE AUDIT)

### 1.1. Kiểm kê chính xác mã nguồn thực tế (`MiniAccounting`)

Qua đọc và kiểm toán trực tiếp toàn bộ mã nguồn thực tế (`Models/`, `Data/`, `Controllers/`, `Services/`, `Program.cs`, `clientapp/src/`, `Views/`, `MiniAccounting.Tests/`, `Dockerfile`), hiện trạng hệ thống được thống kê chính xác như sau:

| Thành phần kiến trúc | Số lượng thực tế | Chi tiết chính xác đã xác minh trong mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`AppDbContext` / `Models/`)** | **4** | 1. `Org` (`Models/Org.cs`: `Id, Name, ApiKey, CreatedAt`)<br>2. `Account` (`Models/Entities.cs`: `Id, OrgId, Code, Name, Type, ParentCode, IsActive`, computed `IsDebitNormal`)<br>3. `JournalEntry` (`Models/Entities.cs`: `Id, OrgId, EntryNo, Date, Description, RefNo, CreatedBy, CreatedAt, Lines`, computed `TotalDebit, TotalCredit, IsBalanced`)<br>4. `JournalLine` (`Models/Entities.cs`: `Id, OrgId, JournalEntryId, AccountCode, Debit, Credit, Note`) |
| **API JSON Endpoints (`ApiV1Controller` + `Program.cs`)** | **17** | **14 endpoints `/api/v1/*` (`Controllers/ApiV1Controller.cs`):**<br>• `GET /api/v1/dashboard` (cache Redis 20s theo `tenant.OrgId`)<br>• `GET /api/v1/accounts` (chỉ đọc, không có POST/PUT/DELETE)<br>• `GET /api/v1/entries` (`from, to`) & `GET /api/v1/entries/{id:int}`<br>• `POST /api/v1/entries` & `POST /api/v1/post-sale`<br>• `GET /api/v1/trial-balance` (`from, to`) & `GET /api/v1/ledger/{code}` (`from, to`)<br>• `GET /api/v1/income-statement` (`from, to`) & `GET /api/v1/balance-sheet` (`asOf`)<br>• `POST /api/v1/closing`<br>• `GET /api/v1/export/ledger.xlsx`, `GET /api/v1/export/reports.pdf`, `GET /api/v1/export/entries/{id:int}/voucher.pdf`<br>**3 minimal API (`Program.cs`):** `GET /healthz`, `POST /api/orgs/register`, `POST /api/post-sale` |
| **Màn hình React SPA (`clientapp/src/App.jsx`)** | **5** (+ 2 Drawer, 2 Modal) | **5 route chính (`HashRouter`):**<br>1. `/` (`Dashboard`): 6 thẻ KPI, 5 thanh bar cơ cấu, bảng 4 thông số khóa sổ tĩnh, 6 bút toán gần nhất<br>2. `/journal` (`Journal`): danh sách toàn bộ bút toán + ô tìm kiếm client-side (không phân trang, không lọc ngày)<br>3. `/trial` (`Trial`): Bảng CĐPS 1 cột `Balance` (không tách Đầu kỳ/Trong kỳ/Cuối kỳ)<br>4. `/reports` (`Reports`): B02-DNN + B01-DNN + nút `Kết chuyển cuối kỳ (911 → 421)`<br>5. `/accounts` (`Accounts`): danh sách TK chỉ đọc<br>**Overlay UI:** `EntryDrawer`, `LedgerDrawer`, `EntryForm`, `SaleForm`, Command Palette `Ctrl+K` (`cmdOpen`) |
| **Razor Views & MVC Controllers kế thừa (`Views/*.cshtml`)** | **9** Views / **4** MVC Controllers | Vẫn tồn tại & được map qua `app.MapControllerRoute`: `Views/Shared/_Layout.cshtml`, `Home/Index.cshtml`, `Account/Index.cshtml`, `Journal/Index.cshtml`, `Journal/Create.cshtml`, `Journal/Details.cshtml`, `Report/TrialBalance.cshtml`, `Report/Ledger.cshtml`, `Report/IncomeStatement.cshtml`, `Report/BalanceSheet.cshtml`; kèm `LegacyController`, `AccountController`, `JournalController`, `ReportController` |
| **Chức năng Xuất tệp (`ExportService.cs`)** | **3** | • `BuildLedgerWorkbookAsync` (`ClosedXML`): 5 sheet (`HeThongTaiKhoan`, `SoNhatKyChung`, `CanDoiPhatSinh`, `BaoCaoKQKD`, `CanDoiKeToan`)<br>• `BuildReportsPdfAsync` (`QuestPDF`): Bảng CĐPS + B02-DNN + B01-DNN<br>• `BuildVoucherPdfAsync` (`QuestPDF`): Phiếu kế toán Mẫu `01-TT (TT133)`<br>• **Thiếu hoàn toàn:** XML TT78 2.1.0 / Hilo CQT, xuất Excel/PDF riêng từng màn hình Master |
| **Unit Tests (`MiniAccounting.Tests/`)** | **12** | 8 tests trong `AccountingServiceTests.cs` + 4 tests trong `ExportTests.cs` |

**Điểm trưởng thành nghiệp vụ hiện tại (Business Maturity Score): `2.8 / 10`**

| Trụ cột đánh giá (Benchmark SaaS Enterprise 2026) | Điểm /10 | Cơ sở chứng minh trực tiếp từ mã nguồn |
|---|---:|---|
| **1. Sổ cái Kép & Hệ thống Tài khoản (GL & CoA)** | 4.5 | `AccountingService.PostAsync` kiểm tra cân đối `TotalDebit == TotalCredit > 0`, tồn tại TK, có multi-tenant `OrgId` query filter, seed 25 TK & 23 bút toán mẫu (`BT-2026-DS01..17` + 6 BT cơ bản). Nhưng `Accounts` chỉ đọc (không CRUD), không phân cấp khóa TK cha, không gắn Dimension/Sub-ledger. |
| **2. Quy trình Ghi sổ, Phê duyệt & Đảo chứng từ** | 1.5 | `POST /api/v1/entries` ghi thẳng vào bảng `JournalEntries` mà không qua `Draft` / `PendingApproval` / `Posted`. Không có Maker-Checker, không có Bút toán Đảo (`Reversal`) hay Điều chỉnh (`Adjustment`). |
| **3. Sổ chi tiết Công nợ Phải thu (131) & Phải trả (331)** | 0.5 | Hoàn toàn không có danh mục Đối tác, Hóa đơn AR/AP, Bù trừ công nợ hay Tuổi nợ. Toàn bộ công nợ TikTok, Shopee, Showroom trộn chung trong 1 con số TK `131`. |
| **4. Quỹ Tiền mặt, Ngân hàng & Đối chiếu Sao kê (111/112)** | 0.5 | Không quản lý từng tài khoản ngân hàng (VCB/TCB) hay quỹ tiền mặt riêng. Không có Phiếu thu/Phiếu chi/UNC, không có import sao kê & đối soát tự động. |
| **5. Thuế GTGT, FCT, TNCN, TNDN & Hóa đơn ĐT TT78** | 1.0 | `Seeder.cs` có hạch toán mẫu vào `1331, 33311, 33312, 3333, 3334, 3335, 3338`, nhưng ứng dụng **không có** màn hình quản lý thuế, không có bảng kê mua/bán, không kiểm tra điều kiện thanh toán không dùng tiền mặt, không có XML TT78/Hilo. |
| **6. TSCĐ (211/214), CCDC (242) & Kho Giá vốn (156/632)** | 0.0 | Không có thực thể Tài sản cố định, không có Khấu hao/Phân bổ tự động hàng tháng, không có thẻ kho hay phương pháp tính giá xuất kho (BQGQ/FIFO). |
| **7. Khóa sổ Kỳ Kế toán & Báo cáo Tài chính (B01/B02/B03)** | 2.5 | Có B01, B02, CĐPS nhưng **sai lệch công thức nghiêm trọng giữa B02 và B01** (bỏ sót TK `641` và `8211`), thiếu `B03` Lưu chuyển tiền tệ, không có bảng `FiscalPeriod` để khóa kỳ, `PostClosingAsync` quét xuyên lịch sử không theo kỳ. |
| **8. Phân quyền RBAC, Audit Trail & Kiểm soát SLA** | 0.5 | `ApiV1Controller` hardcode `CreatedBy = "api"`, chỉ xác thực org qua `X-Api-Key` thô sơ, không phân vai Kế toán viên / Kế toán trưởng / Thủ quỹ / Giám đốc, không có `AuditLog`. |
| **9. UI/UX Pure React SPA & Hạ tầng Render Free 512MB** | 4.5 | Giao diện React gọn, đã đặt nút Excel/PDF trên subbar trang chủ và từng phiếu, nhưng thiếu phân trang `15/25/50`, thiếu bộ lọc ngày trên UI, còn tồn dư 9 Razor Views `.cshtml` và dùng `QuestPDF` (SkiaSharp) rủi ro OOM trên Render 512MB. |

---

### 1.2. Chẩn đoán tàn khốc các lỗ hổng nghiệp vụ & lỗi kỹ thuật trọng yếu

1. **Lỗi logic kế toán gây sai lệch nội bộ giữa Dashboard, B02-DNN và B01-DNN (`Services/AccountingService.cs`):**
   - Trong `Data/Seeder.cs`, dữ liệu mẫu doanh nghiệp hạch toán phát sinh vào **TK `641` (Chi phí bán hàng — 4 bút toán với tổng 132.500.000đ: phí sàn 19,5tr + Ads 40tr + KOC 25tr + dự phòng BH 24tr + lương TMĐT 48tr - giảm trừ/tính lại)** và **TK `8211` (Chi phí thuế TNDN hiện hành — 22.000.000đ)**.
   - Thế nhưng hàm `IncomeStatementAsync()` (`AccountingService.cs` dòng 170–177) **chỉ tính:** `511` (`Revenue`), `632` (`Cogs`), `515` (`FinRevenue`), `635` (`FinExpense`), `642` (`AdminExpense`) — **bỏ sót hoàn toàn TK `641`, TK `8211`, TK `521`, TK `711`, TK `811`!**
   - Trong khi đó, `DashboardAsync()` (`AccountingService.cs` dòng 122) **có cộng `641`** vào `expense`, còn `BalanceSheetAsync()` (dòng 195–203) lại cộng trừ **toàn bộ** `AccountType.Revenue` và `AccountType.Expense` (bao gồm cả `641` và `8211`) để ra `pnl` ở dòng `(LN)`. Kết quả: **Số Lợi nhuận trên Dashboard ≠ B02-DNN ≠ B01-DNN!**
   - Nghiêm trọng hơn: `PostClosingAsync()` (`AccountingService.cs` dòng 212–258) cũng **chỉ kết chuyển `511, 515` và `632, 635, 642`**, bỏ mặc số dư của `641` và `8211` treo vĩnh viễn trên Bảng Cân đối phát sinh sau khi kết chuyển cuối kỳ!
2. **Kết chuyển 911 "vô kỷ luật" — không có Kỳ Kế toán (`FiscalPeriod`) & không Idempotent:**
   - `PostClosingAsync()` gọi `BalancesAsync()` với `asOf = null` (quét toàn bộ lịch sử từ xưa tới nay) và hạch toán vào `DateTime.Today`. Không có khái niệm kỳ kế toán (Tháng/Quý/Năm), không khóa sổ kỳ trước, không tự động bù trừ thuế GTGT `133 ↔ 3331` trước khi xác định KQKD.
3. **Lỗi Race Condition sinh Số chứng từ (`EntryNo`) & vi phạm Luật Kế toán 2015:**
   - Dòng 68–69 `AccountingService.cs` dùng `var count = await db.JournalEntries.CountAsync(); entry.EntryNo = $"BT{DateTime.Now:yyMMdd}-{count + 1:D4}";`. Trong môi trường đa luồng (2 webhook đồng thời hoặc 2 kế toán cùng lưu), `CountAsync()` trả về cùng giá trị gây trùng `EntryNo` (chưa hề có Unique Index `(OrgId, EntryNo)` trong `AppDbContext.cs`).
4. **Sổ cái "mù đối tượng" — không có Sub-ledger / Dimensions:**
   - `JournalLine` không có `PartnerId`, `BankAccountId`, `CostCenterId`, `ItemId`, `TaxCodeId`, `DueDate`, `CurrencyCode`, `ExchangeRate`. Doanh nghiệp không thể xuất Sổ chi tiết công nợ từng Khách hàng/NCC, không thể theo dõi tuổi nợ quá hạn, không biết tồn quỹ tại VCB so với Techcombank, và không tách được lãi/lỗ giữa TikTok Shop, Shopee Mall và Showroom Ô tô.
5. **Thiếu hoàn toàn Vòng đời Chứng từ, Phê duyệt Maker-Checker & Bút toán Đảo (`Reversal`):**
   - Mọi request `POST /api/v1/entries` hoặc `POST /api/post-sale` ghi thẳng vào sổ (`CreatedBy = "api"`). Không có trạng thái `Draft` → `PendingApproval` → `Approved` → `Posted` → `Reversed`. Theo Luật Kế toán 88/2015/QH13, chứng từ đã ghi sổ không được xóa/sửa đè mà phải lập **Bút toán Đảo** hoặc **Bút toán Điều chỉnh** — tính năng này bằng 0.
6. **Bảng Cân đối phát sinh 1 cột số dư — sai chuẩn Việt Nam cho tài khoản lưỡng tính:**
   - `TrialBalanceAsync()` gộp `d - c` (hoặc `c - d`) thành 1 cột `Balance` duy nhất thay vì chuẩn 6 cột (`Đầu kỳ Nợ/Có`, `Trong kỳ Nợ/Có`, `Cuối kỳ Nợ/Có`), đồng thời bù trừ nhầm số dư Nợ/Có giữa các đối tác khác nhau trên TK `131` (người mua trả tiền trước vs khách còn nợ) và TK `331` (trả trước người bán vs nợ người bán).
7. **Giao diện React còn sơ khai về vận hành thực tế:**
   - Backend hỗ trợ tham số `?from=&to=&asOf=`, nhưng `clientapp/src/api.js` và `App.jsx` **không hề truyền bộ lọc ngày** ở bất kỳ màn hình nào (`Journal`, `Trial`, `Reports`).
   - Toàn bộ bảng trong `Journal`, `Trial`, `Accounts` **không có phân trang `15 / 25 / 50`**, đổ thẳng toàn bộ dòng ra DOM.
   - `Accounts` chỉ là bảng tĩnh chỉ đọc, không có CRUD để kế toán mở tài khoản chi tiết cấp 2/3/4.
   - Thiếu hoàn toàn nút **`XML TT78 / Hilo`** trên thanh công cụ chính và trên chứng từ bán hàng.
8. **Nợ kỹ thuật hạ tầng & Kiến trúc lai tạp (Hybrid Razor + QuestPDF):**
   - Repo vẫn giữ 9 file Razor `.cshtml` và 4 MVC Controller cũ (`LegacyController`, `AccountController`, `JournalController`, `ReportController`) — trái nguyên tắc **100% Pure React SPA**.
   - `ExportService.cs` dùng `QuestPDF 2024.12.3` (native `SkiaSharp`), `Dockerfile` thiếu cờ giới hạn heap (`DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_GCServer=0`), và `AccountingService` load toàn bộ `JournalLines` vào RAM (`.ToListAsync()`) để tính `DashboardAsync()`, `BalancesAsync()`, `TrialBalanceAsync()` — nguy cơ tràn RAM OOM trên container Render Free 512MB khi dữ liệu tăng trưởng.
   - `POST /api/post-sale` thiếu `IdempotencyKey` (`ExternalEventId`), dễ ghi trùng doanh thu nếu hệ thống nguồn retry webhook.

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể & Kiểm soát Ghi sổ (Master Flowchart)

```mermaid
flowchart TD
    S0["Nguồn Phát sinh (Nhập tay / Hóa đơn AR-AP / Thu-Chi NH / Webhook Liên app)"] --> S1{"Kiểm tra Idempotency & Quyền RBAC"}
    S1 -- "Trùng ExternalEventId" --> E0["Trả về kết quả cũ (200 Idempotent) — Chống ghi sổ kép"]
    S1 -- "Hợp lệ" --> S2{"Kiểm tra Kỳ Kế toán (FiscalPeriod)"}
    S2 -- "Kỳ HardLocked" --> E1["Chặn ghi sổ — Yêu cầu chọn kỳ mở hoặc quy trình Mở khóa khẩn cấp"]
    S2 -- "Kỳ Open / SoftLocked" --> S3["Áp PostingTemplate & Kiểm tra Chính sách Thuế VN 2026"]
    S3 --> S4{"Hóa đơn Mua vào >= Ngưỡng không tiền mặt (5tr)?"}
    S4 -- "Thanh toán TM / Thiếu UNC" --> S4A["Gắn cờ VAT_NON_DEDUCTIBLE (Treo 1331 hoặc đưa vào Chi phí)"]
    S4 -- "Đủ ĐK khấu trừ" --> S5["Sinh Chứng từ Nháp (Status = Draft + Gắn Partner/Bank/CostCenter/Item)"]
    S4A --> S5
    S5 --> S6{"Validate Cân đối Nợ = Có & TK Chi tiết lá"}
    S6 -- "Lệch hoặc Chọn TK Cha" --> E2["Báo lỗi Validate chi tiết từng dòng định khoản"]
    S6 -- "Hợp lệ" --> S7["Trình duyệt (Status = PendingApproval) + Bắt đầu đếm SLA"]
    S7 --> S8{"Maker != Checker & Duyệt Chi 2 cấp (>= 50tr cần GĐ)?"}
    S8 -- "Từ chối (Reject)" --> S5
    S8 -- "Phê duyệt (Approved)" --> S9["Cấp EntryNo liên tục (Sequence Lock) & Ghi Sổ Cái (Status = Posted)"]
    S9 --> S10["Cập nhật Sub-ledger (AR 131 / AP 331 / Quỹ 111-112 / TSCĐ) & Clearing"]
    S10 --> S11{"Phát sinh sai sót hoặc Hủy đơn sau khi Posted?"}
    S11 -- "Kỳ chưa HardLock" --> R1["Sinh Bút toán Đảo (Reversal) cân ngược + Mở khóa PaymentAllocation"]
    S11 -- "Kỳ đã HardLock" --> R2["Sinh Bút toán Điều chỉnh (Adjustment) vào kỳ mở gần nhất + AuditLog"]
    S10 --> C1["Quy trình Khóa sổ Cuối kỳ (9 Bước Checklist bắt buộc)"]
    C1 --> C2["Chạy Khấu hao 214/242 + Đánh giá Tỷ giá 413 + Khấu trừ VAT 133 <-> 33311"]
    C2 --> C3["Kết chuyển 911 toàn diện (511/515/711/521 & 632/635/641/642/811/8211) -> 4212"]
    C3 --> C4["Chuyển kỳ sang HardLocked -> Xuất B01/B02/B03 (PdfSharpCore/XLSX) & XML TT78"]
```

### 2.2. Ma trận Máy trạng thái (State Machines) các Thực thể Vận hành Cốt lõi

| Thực thể Aggregate | Vòng đời Trạng thái (States) | Điều kiện Chuyển trạng thái (Transition Guards) | Xử lý Ngoại lệ & Bất biến Dữ liệu |
|---|---|---|---|
| **1. `JournalEntry` (Chứng từ Sổ cái)** | `Draft` → `PendingApproval` → `Approved` → `Posted` → `Reversed` | • `Draft → PendingApproval`: Có ≥ 2 dòng; `Sum(DebitVnd) == Sum(CreditVnd) > 0`; mọi dòng dùng TK lá (`AllowDirectPosting = true`); đủ Dimension bắt buộc (`131/331` phải có `PartnerId`; `111/112` phải có `BankAccountId`; `511/641/642` yêu cầu `CostCenterId`).<br>• `PendingApproval → Posted`: Kỳ không `HardLocked`; `ApproverId != CreatedByUserId` (trừ rule tự động từ sự kiện liên ứng dụng đã ký HMAC). Cấp `EntryNo` qua `SequenceCounter` khóa hàng.<br>• `Posted → Reversed`: Sinh chứng từ mới `EntryType = Reversal` ghi ngược Nợ/Có (hoặc ghi âm đỏ tùy chọn) trỏ `ReversalOfEntryId`. | • **Cấm tuyệt đối `DELETE` hoặc `UPDATE` số tiền/TK trên bản ghi `Posted`.**<br>• Nếu kỳ đã `HardLocked`: chặn `Reversed` trực tiếp, chỉ cho phép lập `Adjustment` ở kỳ mở tiếp theo. |
| **2. `SalesInvoice` (Hóa đơn Bán ra - AR)** | `Draft` → `Issued` → `EInvoiceSigned` → `PartiallyPaid` → `Paid` / `Credited` / `Cancelled` | • `Issued`: Tự động sinh bút toán `Posted`: `Nợ 131 / Có 511 + Có 33311` (và `Nợ 632 / Có 156` nếu kiêm xuất kho).<br>• `EInvoiceSigned`: Xuất XML TT78 2.1.0, kiểm định 12 tiêu chí, ký số XAdES-BES & nhận `CqtCode` từ Hilo.<br>• `PartiallyPaid ↔ Paid`: Cập nhật tự động từ bảng `PaymentAllocation` (`PaidAmount >= TotalAmount`).<br>• `Credited`: Khi phát sinh trả hàng/hoàn COD/giảm giá, liên kết `OriginalInvoiceId`. | • Hủy hóa đơn đã phát hành TT78 phải tuân thủ NĐ 70/2025: gửi Thông báo sai sót `04/SS-HĐĐT` hoặc lập Hóa đơn điều chỉnh/thay thế, đồng bộ sinh bút toán giảm trừ `521` & `33311`. |
| **3. `VendorBill` (Hóa đơn Mua vào - AP)** | `Draft` → `Matched3Way` → `Approved` → `Posted` → `PartiallyPaid` → `Paid` / `Disputed` | • `Matched3Way`: Khớp `PO ↔ GRN (MiniWMS) ↔ VendorBill` trong dung sai `±0.5%` hoặc `±50.000đ`.<br>• Kiểm tra Luật GTGT 48/2024: Nếu `TotalAmount >= NonCashVatThreshold` (mặc định 5.000.000đ) và thanh toán tiền mặt → gắn cờ `VatEligible = false` (không đưa vào bảng kê khấu trừ `1331`).<br>• `Disputed`: Khi lệch giá/lượng hoặc MST NCC thuộc danh sách rủi ro bỏ trốn (`TaxRiskStatus = Suspended`). | • Nhập khẩu chính ngạch tách đồng thời 2 cấu phần: Trị giá hàng + Thuế NK (`156/331 + 3333`) và Thuế GTGT NK (`1331/33312`).<br>• Dịch vụ nước ngoài tự kích hoạt dòng thuế nhà thầu FCT (`3338`). |
| **4. `PaymentVoucher` (Phiếu Thu / Chi / UNC)** | `Draft` → `PendingApproval` → `DirectorApproved` → `Executed` → `Reconciled` / `Voided` | • `PendingApproval`: Kiểm tra hạn mức chi: `< 50.000.000đ` Kế toán trưởng duyệt thẳng sang `Approved`; `≥ 50.000.000đ` chuyển `PendingDirector` đợi Giám đốc duyệt.<br>• `Executed`: Ghi sổ `111/112` và cập nhật `PaymentAllocation` cấn trừ hóa đơn.<br>• `Reconciled`: Đã khớp 1-1 với dòng sao kê `BankStatementLine`. | • Cho phép **Giải ngân cấn trừ (Netting Receipt)** cho sàn TMĐT: 1 chứng từ thu vừa ghi tăng `112`, vừa ghi chi phí sàn `641`, VAT `1331`, thuế sàn nộp thay `333x`, và tất toán 100% hóa đơn `131`. |
| **5. `FiscalPeriod` (Kỳ Kế toán)** | `Open` → `SoftLocked` → `HardLocked` | • `Open → SoftLocked`: Chặn nhân viên nhập/sửa chứng từ mới; chỉ Kế toán trưởng thực hiện bút toán điều chỉnh, khấu hao, khấu trừ VAT và kết chuyển 911.<br>• `SoftLocked → HardLocked`: Bắt buộc pass **9/9 kiểm tra Checklist khóa sổ**. | • Mở khóa kỳ đã `HardLocked` yêu cầu xác nhận 2 người (KTT + Giám đốc), nhập lý do ≥ 20 ký tự và ghi `AuditLog` đỏ. |
| **6. `FixedAsset` (TSCĐ 211 & CCDC 242)** | `Acquired` → `InUse` → `Suspended` → `Disposed` / `FullyDepreciated` | • `InUse`: Tự động tham gia batch chạy khấu hao hàng tháng.<br>• `FullyDepreciated`: Khi `AccumulatedDep >= OriginalCost - ResidualValue` (vẫn giữ nguyên giá theo dõi trên sổ đến khi thanh lý).<br>• `Disposed`: Sinh bút toán xóa sổ `211/214` và ghi nhận lãi/lỗ thanh lý `711/811`. | • Nếu tạm ngừng sử dụng (`Suspended`), batch tháng bỏ qua không trích khấu hao hoặc chuyển chi phí sang `811/642` theo chính sách thuế TNDN. |

### 2.3. Chi tiết 7 Luồng Nghiệp vụ Cốt lõi & Handoff Liên Ứng dụng

#### Luồng 1: Chu trình Doanh thu — Công nợ Phải thu — Hoàn đơn TMĐT (Order-to-Cash)
1. **Đa kênh đầu vào & Chống trùng sự kiện:** Tiếp nhận tự động từ `MiniSales` (POS/bán lẻ), `DropshipOpsVN` (TikTok Shop/Shopee/COD), `MiniShowroom` (hợp đồng bán xe ô tô), `MiniGarage` (lệnh sửa chữa RO) qua webhook có `ExternalEventId`, hoặc Kế toán công nợ lập trực tiếp `SalesInvoice`.
2. **Định khoản Kép Doanh thu — Giá vốn — Bảo hành:**
   - Doanh thu: `Nợ 131 (PartnerId)` / `Có 511 (CostCenterId)` / `Có 33311 (TaxCodeId)`.
   - Giá vốn (khi có xuất kho): `Nợ 632 (CostCenterId)` / `Có 156 (ItemId)`.
   - Trích trước bảo hành (kênh Showroom/RO): `Nợ 641` / `Có 352`.
3. **Phát hành Hóa đơn Điện tử TT78:** Nút `XML TT78 / Hilo` ngay trên danh sách hóa đơn phát sinh XML 2.1.0, chuyển tổng tiền sang chữ tiếng Việt `<TgTTTBChu>`, kiểm định 12 tiêu chí, ký số XAdES-BES và đẩy sang Hilo/CQT (hoặc đồng bộ sang `QinvoiceLite`/`MiniTVAN`).
4. **Thu tiền & Đối soát Giải ngân Sàn TMĐT:**
   - Với thanh toán chuyển khoản thường: Dùng mã **VietQR** gắn `RefNo = InvoiceNo`, tiền về ngân hàng tự động khớp `Nợ 112 / Có 131`.
   - Với giải ngân ví TikTok Shop / Shopee Mall: Ghi nhận **Chứng từ Thu Cấn trừ**: `Nợ 112 (tiền về VCB)` + `Nợ 641 (phí hoa hồng, PiShip)` + `Nợ 1331 (VAT phí sàn)` + `Nợ 33311/3335 (nếu sàn đã khấu trừ nộp thay theo NĐ 117/2025)` / `Có 131 (tổng giá trị đơn hàng tất toán)`.
5. **Xử lý Ngoại lệ Hoàn đơn COD / Trả lại hàng:**
   - Khi đơn vị vận chuyển (GHN/GHTK) báo hoàn hàng: Tự động sinh `CreditNote` tham chiếu hóa đơn gốc: `Nợ 5212` (hoặc `Nợ 511` theo TT133) + `Nợ 33311` / `Có 131`, đồng thời nhập hoàn kho `Nợ 156 / Có 632`. Nếu hàng bị vỡ/hỏng khi hoàn → chuyển giá trị hư hỏng sang `Nợ 632` (trong định mức) hoặc `Nợ 811` / `Nợ 1388` (bồi thường ĐVVC).

#### Luồng 2: Chu trình Mua hàng — Nhập khẩu — Thuế Nhà thầu & Công nợ Phải trả (Procure-to-Pay)
1. **Kiểm soát 3 Chiều (3-Way Match):** Đối chiếu `PO ↔ Phiếu nhập kho (MiniWMS) ↔ Hóa đơn NCC (VendorBill)`. Nếu chênh lệch đơn giá hoặc số lượng vượt ngưỡng dung sai cấu hình (`±0.5%`), tự động khóa trạng thái `Disputed` để Kế toán mua hàng xử lý trước khi ghi nhận công nợ `331`.
2. **Kiểm soát Thuế GTGT Đầu vào theo Luật 48/2024/QH15:**
   - Hệ thống kiểm tra tự động ngưỡng thanh toán không dùng tiền mặt (mặc định **5.000.000đ** theo quy định mới, tham số hóa trên cấu hình `Org`).
   - Nếu hóa đơn (hoặc nhiều hóa đơn cùng ngày của cùng NCC) có tổng thanh toán từ ngưỡng này trở lên nhưng gắn với phiếu chi Tiền mặt (`111`) → Engine cảnh báo đỏ và **tự động loại khỏi bảng kê khấu trừ `1331`** (chuyển phần VAT sang chi phí/nguyên giá hoặc treo chờ chứng minh UNC `112`).
3. **Nhập khẩu Chính ngạch & Thuế Nhà thầu (FCT):**
   - Tờ khai VNACCS: Tách 1 chứng từ tổng hợp gồm Giá trị CIF + Thuế NK vào `Nợ 156`, Thuế GTGT NK `Nợ 1331` / `Có 331 (NCC ngoại tệ)` + `Có 3333` + `Có 33312`. Nộp thuế tại Kho bạc qua UNC: `Nợ 3333, 33312 / Có 112`.
   - Chi phí Quảng cáo Meta/TikTok/Google: Engine nhận diện NCC nước ngoài không có hiện diện thương mại tại VN, tự động tính thuế FCT (`5% GTGT + 5% TNDN` trên doanh thu tính thuế hoặc quy đổi gross-up theo hợp đồng) → `Nợ 641 + Nợ 1331 / Có 112 + Có 3338`.
   - Chi phí Booking KOC/KOL cá nhân: Tự động khấu trừ 10% thuế TNCN vãng lai cho khoản chi `≥ 2.000.000đ` → `Nợ 641 / Có 3335 + Có 112`.

#### Luồng 3: Quản lý Quỹ Tiền mặt, Ngân hàng & Tự động Đối chiếu Sao kê (Treasury & Bank Recon)
1. Quản lý độc lập từng quỹ tiền mặt (`1111`) và từng tài khoản ngân hàng (`11211 VCB`, `11212 TCB`, `11213 MB`). Hỗ trợ **Biên bản Kiểm kê Quỹ (`CashCount`)** đối chiếu số dư sổ cái `111` với kiểm đếm mệnh giá tiền thực tế (xử lý thừa/thiếu quỹ qua `3381` / `1381`).
2. **Đối chiếu Sao kê Ngân hàng (Bank Reconciliation):**
   - Import CSV/Excel/MT940 sao kê từ ngân hàng vào `BankStatementLine`.
   - **Auto-Match 3 tầng:** (1) Trùng số tiền & Mã chứng từ/Số hóa đơn/Mã VietQR trong nội dung; (2) Trùng số tiền & Ngày giao dịch `±3 ngày` & Tên/STK đối tác; (3) Nhận diện phí ngân hàng (`642 / 112`) & lãi tiền gửi (`112 / 515`) để tạo nhanh bút toán 1 chạm.
   - Các dòng tiền lạ quá 48h chưa khớp tự động đánh dấu treo `3388` (thu chưa rõ) hoặc `1388` (chi chưa rõ) để Kế toán trưởng xử lý.

#### Luồng 4: Tài sản Cố định (`211/214`), Chi phí Trả trước (`242`) & Bảo hành (`352`)
1. Khi ghi nhận mua mới TSCĐ (`≥ 30.000.000đ`) hoặc CCDC (`242`), hệ thống tạo thẻ `FixedAsset` gắn Bộ phận sử dụng (`CostCenterId`), ngày bắt đầu tính khấu hao và số tháng phân bổ.
2. Cuối tháng chạy job/nút `Tính khấu hao & Phân bổ kỳ`: Tính chính xác theo ngày thực tế đưa vào sử dụng trong tháng đầu, sinh **1 bút toán tổng hợp** (`Nợ 641/642 / Có 214` hoặc `Có 242`), đánh dấu idempotent theo `(OrgId, PeriodId, AssetId)` để không chạy trùng.
3. Khi quyết toán lệnh sửa chữa bảo hành RO (`MiniGarage`/`MiniShowroom`): Bút toán `Nợ 352 / Có 156 (phụ tùng) + Có 334 (công KTV)` kiểm tra số dư quỹ `352`; nếu chi phí vượt quỹ dự phòng đã trích, phần vượt tự động đẩy sang `Nợ 641`.

#### Luồng 5: Hạch toán Tiền lương, BHXH & Thuế TNCN (`MiniHRM` Handoff)
- Hàng tháng đồng bộ bảng tổng hợp lương từ `MiniHRM` theo từng `CostCenter` (Kinh doanh, TMĐT, Xưởng, Quản lý):
  - Chi phí lương & phụ cấp: `Nợ 641/642 / Có 334`.
  - Trích BHXH, BHYT, BHTN, KPCĐ phần doanh nghiệp (`Nợ 641/642 / Có 3383, 3384, 3386, 3382`) và phần khấu trừ vào lương nhân viên (`Nợ 334 / Có 338x`).
  - Khấu trừ Thuế TNCN theo biểu lũy tiến (`Nợ 334 / Có 3335`).
  - Chi trả lương qua ngân hàng (`Nợ 334 / Có 112`).

#### Luồng 6: Quy trình Khóa sổ Kỳ Kế toán 9 Bước & Quyết toán Năm (Period & Year-End Close)
Hệ thống áp dụng **Checklist Khóa sổ Bắt buộc 9 Bước** trước khi chuyển `FiscalPeriod` sang `HardLocked`:
1. Kiểm tra `0` chứng từ ở trạng thái `Draft` hoặc `PendingApproval` trong kỳ.
2. Kiểm tra toàn bộ `IntegrationInboxEvent` trong kỳ đã xử lý (không còn sự kiện webhook lỗi).
3. Kiểm tra khớp `GL Control Account == Sub-ledger Sum` trên `131`, `331`, `111`, `112`, `156`.
4. Kiểm tra đã chạy đủ Khấu hao TSCĐ (`214`) & Phân bổ CCDC (`242`) của kỳ.
5. Kiểm tra đã hoàn tất Đối chiếu Sao kê ngân hàng tháng.
6. Chạy Đánh giá lại số dư ngoại tệ cuối kỳ qua TK `413` → kết chuyển `515/635` (nếu có phát sinh ngoại tệ).
7. **Tự động Khấu trừ Thuế GTGT cuối kỳ:** Đối chiếu tổng Nợ `133` và tổng Có `33311`, tự sinh bút toán `Nợ 33311 / Có 1331` với giá trị `Min(Số dư Có 33311, Số dư Nợ 1331)` trước khi chốt tờ khai `01/GTGT`.
8. Tạm tính Thuế TNDN (`Nợ 8211 / Có 3334`) và chạy **Kết chuyển KQKD theo Kỳ (`PeriodId`)**: kết chuyển `511, 515, 711, 521` & `632, 635, 641, 642, 811, 8211` về `911`, sau đó kết chuyển lãi/lỗ sang `4212`.
9. Xác nhận `Bảng Cân đối phát sinh 6 cột` cân, `B01` cân `TS = NV`, `B03` khớp tiền cuối kỳ → chuyển kỳ sang `HardLocked`. Khi đóng kỳ cuối năm tài chính, tự động kết chuyển `4212 → 4211` (Lợi nhuận chưa phân phối năm trước).

#### Luồng 7: Ngoại lệ, Đảo Bút toán & SLA Escalation
- **Hủy/Sửa sai sót sau khi Ghi sổ:**
  - Nghiêm cấm sửa/xóa bản ghi `Posted`. Trên giao diện chi tiết chứng từ (`EntryDrawer`), Kế toán trưởng có 2 thao tác chuẩn mực:
    - *Lập Bút toán Đảo (Reversal):* Tạo chứng từ đảo dấu ngược Nợ/Có ngay trong kỳ (nếu kỳ chưa `HardLocked`), tự động hủy liên kết `PaymentAllocation` của chứng từ gốc.
    - *Lập Bút toán Điều chỉnh (Adjustment):* Nếu kỳ gốc đã `HardLocked`, tạo chứng từ điều chỉnh chênh lệch vào ngày đầu tiên của kỳ `Open` gần nhất và lưu chiếu chéo `AdjustedFromEntryId`.
- **SLA Escalation:** Chứng từ `PendingApproval` > 24h cảnh báo Vàng cho người duyệt; > 48h escalate lên Kế toán trưởng/Giám đốc; quá ngày 05 tháng sau chưa khóa sổ mềm tháng trước hoặc quá ngày 18 chưa chốt Tờ khai thuế GTGT/TNCN hiển thị banner cảnh báo Đỏ trên Topbar.

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

**Quy chuẩn thiết kế bắt buộc cho toàn bộ 12 Màn hình Master trong React SPA:**
- Hiển thị đầy đủ, phân nhóm khoa học trên **Sidebar chính** (có ô tìm nhanh chức năng).
- Mọi màn hình sử dụng component chuẩn `<MasterDataPage>`:
  1. **Đầy đủ cột nghiệp vụ thật 1:1** (không rút gọn 3–4 cột chung chung).
  2. **CRUD thật xuống DB** (Thêm mới / Chỉnh sửa / Ngừng hoạt động hoặc Xóa mềm, Validate đồng bộ Client + Server, Toast thông báo rõ ràng).
  3. **Tìm kiếm + Lọc đa điều kiện + Phân trang bắt buộc** (`15 / 25 / 50` dòng/trang, hiển thị `Trang X / Y · Tổng N bản ghi`).
  4. Nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên thanh công cụ đầu bảng dữ liệu (kèm nút **`XML TT78 / Hilo`** tại các danh mục thuế/hóa đơn).

| # | Màn hình Master & Bảng DB | Nhóm Sidebar | Hiện trạng | Cột dữ liệu chi tiết 1:1 & Khóa ngoại (FK) | Quy tắc Validate & Vận hành |
|---:|---|---|---|---|---|
| **1** | **Hệ thống Tài khoản (`Accounts`)** | Danh mục Cốt lõi | *Có nhưng thiếu CRUD & thuộc tính* | `Id`, `OrgId (FK)`, `Code`, `Name`, `EnglishName`, `Type` (`Asset/Liability/Equity/Revenue/Expense`), `Nature` (`Debit/Credit/Both`), `ParentCode (FK self)`, `Level` (`1..4`), `AllowDirectPosting` (bool), `RequirePartner` (bool), `RequireBankAccount` (bool), `RequireCostCenter` (bool), `RequireItem` (bool), `CurrencyCode`, `Regime` (`TT133/TT200/TT99`), `IsActive` | • Hiển thị cây phân cấp tài khoản.<br>• Cấm xóa TK đã phát sinh `JournalLines`; cấm hạch toán vào TK cha (`AllowDirectPosting = false`).<br>• Cho phép thêm TK chi tiết cấp 2/3/4 (`11211`, `1311`, `6411`...). |
| **2** | **Kỳ Kế toán & Năm Tài chính (`FiscalPeriods`)** | Hệ thống & Khóa sổ | **Thiếu 100%** | `Id`, `OrgId (FK)`, `FiscalYear` (int), `PeriodCode` (`2026-01`), `PeriodName`, `PeriodType` (`Month/Quarter/Year`), `StartDate`, `EndDate`, `Status` (`Open/SoftLocked/HardLocked`), `GlLocked`, `ArLocked`, `ApLocked`, `TaxLocked`, `ChecklistScore` (`0..9`), `LockedBy`, `LockedAt`, `UnlockReason` | • Tạo tự động 12 kỳ tháng khi mở năm tài chính mới.<br>• Khoảng ngày không chồng lấn/không bỏ trống.<br>• Tích hợp nút **Kiểm tra Checklist 9 bước** & **Khóa sổ / Mở khóa (AuditLog)**. |
| **3** | **Đối tác: Khách hàng, NCC, KOC & NV (`Partners`)** | Công nợ & Đối tác | **Thiếu 100%** | `Id`, `OrgId (FK)`, `PartnerCode`, `PartnerName`, `TaxCode` (MST 10 hoặc 10-3 ký tự), `PartnerGroup` (`Customer/Supplier/Both/KOC/Employee`), `ChannelTag` (`TikTok/Shopee/Showroom/Import/Local`), `Phone`, `Email`, `Address`, `CreditLimit` (decimal), `PaymentTermDays` (int), `DefaultArAccount` (`131`), `DefaultApAccount` (`331`), `BankAccountNo`, `BankName`, `IsForeignContractor` (bool), `TaxRiskStatus` (`Safe/Warning/Suspended`), `IsActive` | • Kiểm tra chuẩn MST Việt Nam & chống trùng MST trong cùng Org.<br>• Nếu `TaxRiskStatus = Suspended` (doanh nghiệp bỏ trốn) → cảnh báo đỏ & chặn khấu trừ VAT `1331`.<br>• Hiển thị nhanh tổng công nợ hiện tại 131/331. |
| **4** | **Quỹ Tiền mặt & Tài khoản Ngân hàng (`BankAccounts`)** | Tiền & Ngân hàng | **Thiếu 100%** | `Id`, `OrgId (FK)`, `Code`, `AccountKind` (`Cash/Bank/EWallet`), `BankCode` (VCB/TCB/MB/BIDV), `BankName`, `BranchName`, `AccountNumber`, `AccountHolder`, `CurrencyCode (FK)`, `GlAccountCode (FK -> Accounts)`, `OpeningBalance`, `VietQrBin`, `IsDefault`, `IsActive` | • Mỗi quỹ/ngân hàng gắn với 1 TK Sổ cái chi tiết (`1111`, `11211`, `11212`...) để lên sổ quỹ/sổ tiền gửi riêng biệt.<br>• Hỗ trợ cấu hình sinh mã VietQR động trên hóa đơn bán hàng. |
| **5** | **Thuế suất & Chính sách Thuế (`TaxCodes`)** | Thuế & HĐĐT | **Thiếu 100%** | `Id`, `OrgId (FK)`, `TaxCode` (`VAT0/VAT5/VAT8/VAT10/KCT/FCT55/TNCN10/NK5`), `TaxName`, `TaxType` (`VAT/CIT/PIT/FCT/Import`), `RatePercent` (decimal), `FctCitPercent` (decimal), `InputAccountCode (FK)`, `OutputAccountCode (FK)`, `RequireNonCashOverAmount` (5.000.000đ), `EffectiveFrom`, `EffectiveTo`, `IsActive` | • Hỗ trợ cấu hình thời gian hiệu lực giảm thuế GTGT 8% năm 2025–2026.<br>• Tự động áp luật ngưỡng thanh toán không tiền mặt theo `RequireNonCashOverAmount` trên hóa đơn mua vào. |
| **6** | **Tiền tệ & Tỷ giá Quy đổi (`CurrencyRates`)** | Danh mục Cốt lõi | **Thiếu 100%** | `Id`, `OrgId (FK)`, `CurrencyCode` (`VND/USD/CNY/EUR/JPY`), `CurrencyName`, `DecimalPlaces`, `EffectiveDate`, `BuyRate`, `SellRate`, `BookRate` (Tỷ giá xuất quỹ/ghi sổ), `Source` (`VCB/Manual`), `IsBaseCurrency` | • Quy đổi tự động tiền ngoại tệ sang đồng hạch toán `VND` theo tỷ giá giao dịch thực tế (NHTM) hoặc tỷ giá bình quân gia quyền di động khi xuất quỹ ngoại tệ. |
| **7** | **Trung tâm Chi phí & Kênh bán (`CostCenters`)** | Quản trị & BI | **Thiếu 100%** | `Id`, `OrgId (FK)`, `Code` (`TTS/SHOPEE/SHOWROOM/RO/HQ`), `Name`, `Category` (`Channel/Branch/Department/Project`), `ParentCode (FK self)`, `ManagerName`, `DefaultExpenseAccount`, `MonthlyBudget` (decimal), `IsActive` | • Dùng để phân bổ doanh thu & chi phí theo từng kênh bán/xưởng dịch vụ/phòng ban, so sánh thực chi vs ngân sách tháng (`MonthlyBudget`). |
| **8** | **Hàng hóa, Vật tư & Dịch vụ (`AccountingItems`)** | Kho & Giá vốn | **Thiếu 100%** | `Id`, `OrgId (FK)`, `Sku`, `ItemName`, `ItemType` (`Goods/Material/Service/Vehicle`), `Unit`, `CostingMethod` (`WeightedAvg/FIFO`), `InventoryAccount` (`156/152`), `RevenueAccount` (`511`), `CogsAccount` (`632`), `DefaultVatCode (FK)`, `StandardCost`, `IsActive` | • Đồng bộ SKU từ `MiniWMS` / `DropshipOpsVN` / `MiniShowroom`.<br>• Ràng buộc tài khoản kho – doanh thu – giá vốn để tự động sinh bút toán `632/156` khi bán hàng. |
| **9** | **Tài sản Cố định & CCDC 242 (`FixedAssets`)** | TSCĐ & Phân bổ | **Thiếu 100%** | `Id`, `OrgId (FK)`, `AssetCode`, `AssetName`, `AssetGroup` (`Tangible_211/Intangible_213/Prepaid_242`), `AcquireDate`, `StartDepDate`, `OriginalCost`, `ResidualValue`, `UsefulLifeMonths`, `MonthlyDepreciation`, `AccumulatedDep`, `NetBookValue`, `AssetAccount (FK)`, `DepAccount (FK)`, `ExpenseAccount (FK)`, `CostCenterId (FK)`, `Status` | • Tự động tính `MonthlyDepreciation = Round((OriginalCost - ResidualValue)/UsefulLifeMonths, 0)` và `NetBookValue = OriginalCost - AccumulatedDep`.<br>• Khóa chỉnh sửa nguyên giá nếu đã phát sinh kỳ khấu hao. |
| **10** | **Mẫu Định khoản Tự động (`PostingTemplates`)** | Cấu hình Hệ thống | **Thiếu 100%** | `Id`, `OrgId (FK)`, `TemplateCode`, `TemplateName`, `SourceApp` (`MiniSales/DropshipOpsVN/MiniWMS/MiniHRM/MiniShowroom/Manual`), `DebitRulesJson`, `CreditRulesJson`, `AutoPostMode` (`Draft/AutoPost`), `Priority`, `IsActive` | • Cho phép Kế toán trưởng cấu hình linh hoạt định khoản tự động cho từng sự kiện nghiệp vụ mà không cần sửa code cứng. |
| **11** | **Số dư Đầu kỳ Tổng hợp & Chi tiết (`OpeningBalances`)** | Hệ thống & Khóa sổ | **Thiếu 100%** | `Id`, `OrgId (FK)`, `FiscalYear`, `AccountCode (FK)`, `PartnerId (FK?)`, `BankAccountId (FK?)`, `CostCenterId (FK?)`, `CurrencyCode`, `OriginalDebit`, `OriginalCredit`, `DebitVnd`, `CreditVnd`, `IsLocked` | • Kiểm soát cân đối `Sum(DebitVnd) == Sum(CreditVnd)` khi nhấn "Chốt số dư đầu kỳ".<br>• Đối với TK `131/331` bắt buộc nhập chi tiết theo từng `PartnerId` để tính tuổi nợ đầu kỳ. |
| **12** | **Mẫu Hóa đơn TT78 & Ký số (`EInvoiceConfigs`)** | Thuế & HĐĐT | **Thiếu 100%** | `Id`, `OrgId (FK)`, `TemplateNo` (`1`), `SeriesCode` (`C26TMA/K26MTT`), `InvoiceKind` (`WithCqtCode/PosCashRegister`), `CurrentNumber`, `MaxNumber`, `Provider` (`Hilo/QinvoiceLite/Internal`), `ProviderEndpoint`, `CertSubject`, `CertSerial`, `CertValidTo`, `IsDefault`, `IsActive` | • Quản lý nhiều dải ký hiệu (HĐĐT có mã CQT & HĐĐT khởi tạo từ máy tính tiền theo NĐ 70/2025).<br>• Không lưu secret/private key dạng plaintext trong CSDL. |

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

**Quy tắc Bắt buộc về Khả năng Truy cập & Xuất Tệp:**
- **Thanh công cụ Header Trang chủ (`Dashboard`)** và **từng màn hình Báo cáo / Sổ sách / Chứng từ** luôn hiển thị trực diện 3 nút hành động chính: **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`** (`PdfSharpCore` + `DejaVu Sans`) và **`XML TT78 / Hilo`** (tại Trang chủ, Hóa đơn bán ra, Bảng kê Thuế).
- Mọi báo cáo đều hỗ trợ bộ lọc **Kỳ kế toán / Khoảng ngày (`FromDate - ToDate`)**, **Trung tâm Chi phí (`CostCenter`)**, **Đối tác (`Partner`)**, và **Drill-down** nhấp trực tiếp đến Sổ cái / Chứng từ gốc.

### 4.1. Chi tiết 12 Báo cáo Pháp lý, Thuế & BI Quản trị Bắt buộc

| # | Tên Báo cáo & Ký hiệu | Công thức Nghiệp vụ & Chỉ tiêu Toán học Chính xác | Phân tích Đa chiều & Biểu đồ (BI Charts) | Xuất Tệp & Drill-down |
|---:|---|---|---|---|
| **1** | **Bảng Cân đối Số phát sinh 6 Cột (`S06-DNN / S06-DN`)** | • `Dư Đầu Nợ/Có` = Lũy kế các bút toán `Posted` có `Date < FromDate`.<br>• `Phát sinh Trong kỳ Nợ/Có` = Tổng trong `[FromDate, ToDate]`.<br>• `Dư Cuối kỳ`: TK đơn tính `= Max(0, Đầu + PS_Tăng - PS_Giảm)`. **TK lưỡng tính (`131, 331, 333, 338`) tính từng đối tác (`PartnerId`) trước, rồi cộng riêng tổng Dư Nợ và tổng Dư Có** (tuyệt đối không cấn trừ chéo giữa khách nợ và khách trả trước). | • Badge kiểm tra tự động: `Tổng Dư Đầu Nợ == Tổng Dư Đầu Có`, `Tổng PS Nợ == Tổng PS Có`, `Tổng Dư Cuối Nợ == Tổng Dư Cuối Có`. | • Drill-down: Click mã TK → mở `LedgerDrawer` đúng khoảng ngày; riêng `131/331` mở Sổ chi tiết công nợ.<br>• Xuất: `.xlsx`, `.pdf` (A4 ngang 6 cột). |
| **2** | **Bảng Cân đối Kế toán (`B01-DNN / B01-DN`)** | • **Tài sản Ngắn hạn (`100`):** Tiền (`111+112+113`) + Phải thu ngắn hạn (`131` dư Nợ - dự phòng `229`) + Thuế GTGT được khấu trừ (`133`) + Hàng tồn kho (`152+156`).<br>• **Tài sản Dài hạn (`200`):** Nguyên giá TSCĐ (`211+213`) - Hao mòn lũy kế (`214`) + Trả trước dài hạn (`242`).<br>• **Nợ phải trả (`300`):** Phải trả người bán (`331` dư Có) + Người mua trả trước (`131` dư Có) + Thuế phải nộp (`333` dư Có) + Phải trả NLĐ (`334`) + Dự phòng (`352`).<br>• **Vốn CSH (`400`):** Vốn góp (`411`) + LN chưa phân phối năm trước (`4211`) + LN năm nay (`4212`).<br>• **Kiểm tra:** `Tổng TS (270) == Tổng Nguồn vốn (440)`. | • Biểu đồ **Stacked Bar** so sánh Cơ cấu Tài sản vs Cơ cấu Nguồn vốn (`Số cuối kỳ vs Số đầu năm`).<br>• Chỉ số Đòn bẩy `Debt-to-Equity = Tổng Nợ (300) / Vốn CSH (400)`. | • Drill-down từng mã chỉ tiêu → danh sách các TK con.<br>• Xuất: `.xlsx`, `.pdf` chuẩn chữ ký 3 cấp (Người lập, KTT, Giám đốc). |
| **3** | **Báo cáo Kết quả Hoạt động Kinh doanh (`B02-DNN / B02-DN`)** | **Khắc phục triệt để lỗi bỏ sót `641, 8211, 521, 711, 811`:**<br>• `[01] Doanh thu bán hàng` = `Cr(511) - Dr(511 trước kết chuyển)`<br>• `[02] Các khoản giảm trừ DT` = `Dr(521)`<br>• `[10] Doanh thu thuần` = `[01] - [02]`<br>• `[11] Giá vốn hàng bán` = `Dr(632)`<br>• `[20] Lợi nhuận gộp` = `[10] - [11]`<br>• `[21] DT hoạt động TC` = `Cr(515)` & `[22] CP tài chính` = `Dr(635)`<br>• `[25] Chi phí bán hàng` = `Dr(641)` *(sàn TMĐT, Ads, KOC, bảo hành)*<br>• `[26] Chi phí quản lý DN` = `Dr(642)`<br>• `[30] LN thuần từ HĐKD` = `[20] + [21] - [22] - [25] - [26]`<br>• `[40] LN khác` = `Cr(711) - Dr(811)`<br>• `[50] Tổng LN kế toán trước thuế` = `[30] + [40]`<br>• `[51] CP thuế TNDN hiện hành` = `Dr(8211)`<br>• `[60] Lợi nhuận sau thuế TNDN` = `[50] - [51]` | • Biểu đồ **Waterfall Chart** trực quan hóa từ Doanh thu → Giảm trừ/Hoàn COD → Giá vốn → Chi phí Bán hàng (Sàn/Ads/KOC) → QLĐN → Thuế TNDN → Lãi ròng.<br>• Bảng phân tích **Common-size (% trên Doanh thu thuần)** & tăng trưởng `MoM / YoY`. | • Drill-down từng dòng → Sổ cái TK tương ứng.<br>• Xuất: `.xlsx`, `.pdf`. |
| **4** | **Báo cáo Lưu chuyển Tiền tệ (`B03-DNN / B03-DN`)** | • **Phương pháp Trực tiếp** dựa trên định khoản đối ứng với `111/112`:<br>  - `[01] Thu bán hàng` (111/112 đối ứng 131, 511, 33311)<br>  - `[02] Chi trả NCC` (111/112 đối ứng 331, 156, 152)<br>  - `[03] Chi trả NLĐ` (đối ứng 334)<br>  - `[04] Chi nộp thuế` (đối ứng 33311, 33312, 3333, 3334, 3335, 3338)<br>  - `[20] Lưu chuyển tiền thuần từ HĐKD (CFO)`<br>  - `[30] Lưu chuyển tiền thuần từ HĐĐT (CFI — 211)`<br>  - `[40] Lưu chuyển tiền thuần từ HĐTC (CFF — 411, 341)`<br>• **Kiểm khớp:** `Tiền đầu kỳ [60] + ([20]+[30]+[40]) == Số dư (111+112) trên B01`. | • Biểu đồ **Grouped Bar** 3 dòng tiền `CFO / CFI / CFF` qua từng tháng trong năm.<br>• Cảnh báo nếu `CFO < 0` liên tiếp 2 kỳ dù B02 có lãi (lãi giả lỗ thật / kẹt vốn công nợ). | • Drill-down từng chỉ tiêu dòng tiền → các Phiếu thu/chi/UNC cấu thành.<br>• Xuất: `.xlsx`, `.pdf`. |
| **5** | **Sổ Nhật ký Chung (`S03a-DNN`) & Sổ Chi tiết TK có Đối ứng (`S03b-DNN`)** | • Hiển thị `TK Nợ`, `TK Có`, **`TK Đối ứng` tự động tách cặp**, Ngày chứng từ, Số hiệu chứng từ, Diễn giải, Giá trị phát sinh.<br>• Phân trang server-side chuẩn `15 / 25 / 50` dòng/trang. | • Thống kê nhanh theo Loại chứng từ (`Bán hàng`, `Mua hàng`, `Thu/Chi`, `Kết chuyển`, `Điều chỉnh`). | • Click dòng → `EntryDrawer` đầy đủ Nợ/Có, Tab phê duyệt & AuditLog.<br>• Xuất: `.xlsx`, `.pdf` (Phiếu 01-TT & Sổ cái). |
| **6** | **Báo cáo Tuổi nợ Phải thu (`AR 131`) & Phải trả (`AP 331`)** | • Tính cho từng hóa đơn chưa tất toán (`Remaining = TotalAmount - PaidAmount > 0`):<br>  `DaysPastDue = Max(0, (AsOfDate - DueDate).Days)`.<br>• Phân 5 nhóm: `Trong hạn`, `1–30 ngày`, `31–60 ngày`, `61–90 ngày`, `> 90 ngày`.<br>• `DSO = (Phải thu bình quân / Tổng doanh thu bán chịu) × Số ngày kỳ`<br>• `DPO = (Phải trả bình quân / Tổng giá vốn mua chịu) × Số ngày kỳ` | • Biểu đồ **Stacked Horizontal Bar** Top 10 khách hàng nợ quá hạn & Top 10 NCC sắp đến hạn trả.<br>• Thước đo cảnh báo vượt `CreditLimit`. | • Click đối tác → danh sách từng hóa đơn quá hạn + nút tạo Phiếu thu / Nhắc nợ.<br>• Xuất: `.xlsx`, `.pdf`. |
| **7** | **Sổ Quỹ Tiền mặt (`S07`) & Sổ Tiền gửi NH (`S08`) + Đối chiếu Sao kê** | • Lọc theo từng `BankAccountId` (`Quỹ TM`, `VCB`, `TCB`):<br>  `Tồn cuối = Tồn đầu + Tổng Thu - Tổng Chi`.<br>• Báo cáo chênh lệch đối chiếu NH: `Số dư Sổ cái 112 - Số dư Sao kê cuối kỳ = Tiền đang chuyển - Giao dịch ngân hàng chưa ghi sổ`. | • Biểu đồ **Area/Line Chart** biến động số dư từng tài khoản ngân hàng 30 ngày gần nhất. | • Click dòng chưa khớp → mở modal Đối soát nhanh.<br>• Xuất: `.xlsx`, `.pdf`. |
| **8** | **Bộ Báo cáo Thuế GTGT (`01/GTGT`), Bảng kê (`01-1 / 01-2`), FCT & TNCN** | • `VAT Đầu ra [35]` = Tổng `33311` theo từng thuế suất (`0%, 5%, 8%, 10%`).<br>• `VAT Đầu vào đủ ĐK khấu trừ [25]` = Tổng `1331` hợp lệ (tự loại bỏ hóa đơn thanh toán tiền mặt vượt ngưỡng 5tr & NCC `TaxRiskStatus = Suspended`).<br>• `Thuế GTGT phải nộp [40] = Max(0, [35] - [25] - [22 kỳ trước])`<br>• `Thuế còn được khấu trừ chuyển kỳ sau [43] = Max(0, [25] + [22] - [35])`<br>• Tổng hợp Thuế nhà thầu FCT (`3338`) & Thuế TNCN (`3335`). | • Biểu đồ so sánh `VAT Đầu ra vs VAT Đầu vào được khấu trừ` theo tháng/quý.<br>• Bảng cảnh báo **Hóa đơn có nguy cơ bị xuất toán thuế** (thiếu UNC, sai MST). | • Tích hợp trực tiếp nút **`XML TT78 / Hilo`** trên từng hóa đơn bán ra để xem XML & đẩy Hilo UAT.<br>• Xuất: `.xlsx` (chuẩn HTKK), `.pdf`, `.xml`. |
| **9** | **Báo cáo Lãi lỗ (P&L) Đa chiều theo Kênh bán & Bộ phận (Cost Center BI)** | • Gom toàn bộ phát sinh theo `CostCenterId` (`TikTok Shop`, `Shopee Mall`, `Showroom Ô tô`, `Xưởng RO`, `HQ`):<br>  `Doanh thu ròng = Cr(511) - Dr(521)`<br>  `Biên LN Gộp % = (DT ròng - Giá vốn 632) / DT ròng × 100`<br>  `Lãi đóng góp (Contribution Margin) = LN Gộp - (Phí sàn + Ads + FCT + KOC + Hoàn COD + Bảo hành)`<br>  `Biên LN Ròng % = (Lãi đóng góp - Lương & QLĐN phân bổ) / DT ròng × 100` | • Biểu đồ **Clustered Bar + Line** đối chiếu Doanh thu vs Tỷ suất Lãi đóng góp giữa TikTok Shop, Shopee Mall, Showroom & Xưởng RO.<br>• Phân tích **Chi phí/Doanh thu (Cost Ratio %)** để phát hiện kênh "đốt tiền Ads/hoàn COD". | • Click vào tên Kênh → mở sổ nhật ký chứng từ đã lọc theo `CostCenter`.<br>• Xuất: `.xlsx`, `.pdf`. |
| **10** | **BI Dự báo Dòng tiền 13 Tuần & Sức khỏe Tài chính (Working Capital)** | • `Current Ratio = Tài sản ngắn hạn / Nợ ngắn hạn`<br>• `Quick Ratio = (Tiền 111/112 + Phải thu 131) / Nợ ngắn hạn`<br>• `DIO = (Tồn kho TB 156 / Giá vốn) × Số ngày`<br>• `Cash Conversion Cycle (CCC) = DIO + DSO - DPO`<br>• Dự báo tuần `W+1..W+13`: `Cash_End(w) = Cash_Start(w) + Scheduled_AR_Inflow(w) - Scheduled_AP_Outflow(w) - Payroll_Tax_Recurring(w)`. | • **Combo Chart 13 Tuần**: Cột xanh (Dòng thu dự kiến), Cột đỏ (Dòng chi dự kiến), Đường xanh đậm (Tồn quỹ dự báo) + Đường cảnh báo ngưỡng an toàn tiền mặt. | • Click từng tuần → danh sách hóa đơn AR/AP đến hạn trong tuần đó.<br>• Xuất: `.xlsx`, `.pdf`. |
| **11** | **Bảng Khấu hao TSCĐ (`211/214`) & Phân bổ CCDC (`242`)** | • `Mức KH tháng = Round((Nguyên giá - Giá trị thu hồi) / Số tháng SD, 0)`<br>• `Hao mòn lũy kế = Tổng KH các kỳ trước + KH kỳ này`<br>• `Giá trị còn lại = Nguyên giá - Hao mòn lũy kế`. | • Biểu đồ cơ cấu Nguyên giá vs Giá trị còn lại theo Nhóm TSCĐ & Bộ phận sử dụng. | • Click Mã TS → mở Thẻ TSCĐ & các chứng từ ghi tăng/khấu hao liên quan.<br>• Xuất: `.xlsx`, `.pdf`. |
| **12** | **Cockpit Đối soát Sổ cái ↔ Phân hệ & Liên Ứng dụng (Control Tower)** | • Tính sai lệch `Variance = GL_Balance - SubLedger_Balance` cho 5 tài khoản kiểm soát (`131, 331, 111, 112, 156`).<br>• Đối soát `Tổng doanh thu HĐĐT TT78 đã cấp mã CQT` vs `Tổng Có 511 + 33311 trên Sổ cái`.<br>• Đếm `PendingApproval > 24h/48h` & `IntegrationInboxEvent = Failed`. | • Thẻ Traffic Light (Xanh = Khớp 0đ / Đỏ = Lệch), Biểu đồ xu hướng thời gian xử lý chứng từ (SLA Compliance %). | • Click dòng sai lệch → hiển thị danh sách chứng từ nguyên nhân (VD: bút toán ghi tay trực tiếp vào TK `131` không qua hóa đơn).<br>• Xuất: `.xlsx`, `.pdf`. |

---

## MỤC 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (7 Vai trò Doanh nghiệp + Separation of Duties)

Xác thực danh tính qua JWT Claims từ `MiniSSO` (kết hợp `X-Api-Key` cho giao tiếp máy-máy nội bộ theo `OrgId`), thay thế hoàn toàn `CreatedBy = "api"`:

| Nhóm Quyền / Thao tác Hệ thống | Kế toán viên (`GeneralAcc`) | KT Công nợ (`ARAPAcc`) | KT Thuế (`TaxAcc`) | Thủ quỹ / NH (`Cashier`) | Kế toán trưởng (`ChiefAcc`) | Giám đốc (`Director`) | Kiểm toán (`Auditor`) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Xem Dashboard, BCTC (B01/B02/B03), Sổ cái | ✓ | Phạm vi AR/AP | Phạm vi Thuế | Phạm vi 111/112 | ✓ | ✓ | ✓ (Chỉ đọc) |
| CRUD Danh mục Master (TK, ĐT, Thuế, TSCĐ, Kỳ) | Chỉ xem | CRUD Đối tác | CRUD Mã thuế & HĐĐT | Chỉ xem Bank | ✓ Toàn quyền | Chỉ xem | ✕ |
| Lập Chứng từ Nháp (`Draft`) / Hóa đơn | ✓ | ✓ (AR/AP) | ✓ (Thuế/FCT) | ✓ (Thu/Chi nháp) | ✓ | ✕ (SoD) | ✕ |
| Phê duyệt & Ghi sổ Bút toán (`Posted`) | ✕ *(Cấm tự duyệt)* | ✕ | ✕ | ✕ | ✓ (Mọi bút toán) | ✓ (Chi ≥ 50tr) | ✕ |
| Thực thi Chi tiền / Giải ngân UNC (`Executed`) | ✕ | ✕ | ✕ | ✓ *(Sau khi duyệt)* | Giám sát | Duyệt hạn mức | ✕ |
| Ký số & Phát hành XML TT78 / Đẩy Hilo CQT | ✕ | Chuẩn bị HĐ | ✓ | ✕ | ✓ | ✕ | ✕ |
| Lập Bút toán Đảo (`Reversal`) / Điều chỉnh | ✕ | ✕ | ✕ | ✕ | ✓ | Xem AuditLog | ✕ |
| Chạy Khấu hao / Kết chuyển 911 / Khóa kỳ | ✕ | ✕ | ✕ | ✕ | ✓ | Phê duyệt Mở khóa | ✕ |
| Xuất Excel (`.xlsx`), PDF (`.pdf`), XML, AuditLog | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

**Kiểm soát Tách biệt Nhiệm vụ (SoD) Cứng ở tầng API:**
- **Maker ≠ Checker:** `JournalService.ApproveAsync` và `PaymentService.ApproveAsync` kiểm tra bắt buộc `entry.CreatedByUserId != currentUser.Id` (trả `403 Forbidden` nếu vi phạm).
- **Duyệt Chi 2 Cấp:** Mọi `PaymentVoucher` loại chi tiền có `Amount ≥ 50.000.000đ` (ngưỡng cấu hình trên `Org`) bắt buộc đi qua bước `ChiefAcc` duyệt → `Director` duyệt trước khi Thủ quỹ thực hiện chi tiền.

### 5.2. 10 Quy tắc Tự động hóa (Automation Rules Engine)

| Mã Rule | Sự kiện Kích hoạt | Điều kiện Logic | Hành động Tự động hóa | Kiểm soát Ngoại lệ & SLA |
|---|---|---|---|---|
| **AUTO-01** | Webhook `ORDER_DELIVERED` từ `MiniSales`, `DropshipOpsVN`, `MiniShowroom`, `MiniGarage` | Chưa có `ExternalEventId` trong `IntegrationInboxEvents` | Tự tạo `SalesInvoice` + Bút toán `131/511/33311` + Bút toán Giá vốn `632/156` (+ `641/352` nếu có bảo hành) | Lỗi thiếu SKU/Partner → đẩy vào hàng chờ `Failed`, hiện cảnh báo trên Control Tower |
| **AUTO-02** | Webhook `COD_RETURNED` / Trả hàng bán | Tồn tại `SalesInvoice` gốc đã ghi nhận | Tạo `CreditNote` giảm doanh thu `5212(511) + 33311 / 131` + hoàn kho `156 / 632`, cập nhật công nợ hóa đơn | Nếu hàng hư hỏng không thể tái nhập kho bán → hạch toán `632/811` chờ duyệt |
| **AUTO-03** | Import file sao kê ngân hàng (`BankStatementLine`) | Dòng sao kê trạng thái `Unmatched` | Quét Auto-Match 3 tầng (RefNo/VietQR → Số tiền + Ngày `±3` → Phí/Lãi NH) và tạo `PaymentAllocation` | Dòng quá `48 giờ` chưa đối soát → treo tạm `3388`/`1388` & báo SLA |
| **AUTO-04** | Phê duyệt Hóa đơn mua vào (`VendorBill`) | `TotalAmount ≥ NonCashVatThreshold` (mặc định 5tr) & thanh toán TM | Tự động đánh dấu `VatEligible = false`, chặn hạch toán khấu trừ `1331` theo Luật Thuế GTGT 48/2024 | Mở khóa lại nếu bổ sung chứng từ chuyển khoản UNC `112` hợp lệ |
| **AUTO-05** | Lập hóa đơn chi phí Quảng cáo/Phần mềm nước ngoài | Partner có `IsForeignContractor = true` | Tự động tính tách Thuế Nhà thầu FCT (`5% GTGT + 5% TNDN`) vào TK `3338` & `1331` | Tạo nhắc việc kê khai tờ khai `01/NTNN` trước hạn 10 ngày |
| **AUTO-06** | Lập chứng từ chi hoa hồng KOC / CTV cá nhân | `Amount ≥ 2.000.000đ/lần` & nhóm `KOC` | Tự động khấu trừ `10%` thuế TNCN vào TK `3335`, chỉ chi qua NH phần `90%` thực nhận | Tập hợp bảng kê khấu trừ TNCN cuối quý |
| **AUTO-07** | Chạy batch Khấu hao & Phân bổ cuối tháng | Tài sản `InUse` chưa chạy trong `FiscalPeriodId` | Tính khấu hao/phân bổ từng thẻ 211/242 và sinh 1 bút toán tổng hợp theo `CostCenter` | Khóa duy nhất `(OrgId, PeriodId, RunType)` chống chạy trùng 2 lần |
| **AUTO-08** | Job hằng ngày 07:00 kiểm tra Công nợ quá hạn | `Today > DueDate` và `RemainingAmount > 0` | Chuyển hóa đơn sang `Overdue`, tính `DSO/DPO`, bắn cảnh báo quá hạn & khóa hạn mức tín dụng | Nếu `Overdue > CreditLimit` → gửi webhook cảnh báo sang `MiniSales` |
| **AUTO-09** | Job kiểm tra SLA Phê duyệt chứng từ | Chứng từ `PendingApproval` quá `24h` / `48h` | Quá `24h` nhắc Checker; quá `48h` escalate lên Kế toán trưởng / Giám đốc | Ghi log vi phạm SLA lên Dashboard & AuditLog |
| **AUTO-10** | Bấm "Khóa sổ Kỳ" trên `FiscalPeriods` | Đạt đủ 9/9 tiêu chí Checklist | Tự động khấu trừ VAT `1331 ↔ 33311`, kết chuyển `911 → 4212`, khóa kỳ `HardLocked` | Nếu trượt bất kỳ tiêu chí nào → liệt kê lỗi kèm link mở thẳng màn hình sửa |

### 5.3. Tuân thủ Pháp luật Việt Nam 2026 & Chuẩn Hạ tầng Render Free 512MB

1. **Tuân thủ Chế độ Kế toán & Pháp luật Thuế VN 2026:**
   - **Đa chế độ Kế toán:** Hỗ trợ linh hoạt `TT133/2016/TT-BTC` (Doanh nghiệp vừa & nhỏ), `TT200/2014/TT-BTC` & lộ trình chuyển tiếp **`TT99/2025/TT-BTC`** (áp dụng cho năm tài chính bắt đầu từ 01/01/2026), và `TT88/2021/TT-BTC` (Hộ kinh doanh — sổ chi tiết doanh thu/chi phí/thuế).
   - **Bất biến & Đánh số liên tục (Luật Kế toán 88/2015/QH13):** Chứng từ đã ghi sổ không bị xóa sửa; đánh số `EntryNo` liên tục theo kỳ bằng `SequenceCounters` lock transaction; lưu giữ `AuditLog` đầy đủ người lập – người duyệt – dấu thời gian.
   - **Chuẩn Hóa đơn Điện tử TT78 2.1.0 & NĐ 70/2025/NĐ-CP:** Sinh XML chuẩn 2.1.0 với `<TgTTTBChu>` đọc số thành chữ tiếng Việt chính xác tuyệt đối, đầy đủ khối `<NMua>`, chữ ký số `XAdES-BES`, hỗ trợ hóa đơn khởi tạo từ máy tính tiền (`K26MTT`) cho bán lẻ/TMĐT, kiểm định 12 tiêu chí và test đẩy trực tiếp Hilo UAT (`*.hilo.com.vn`).
   - **Kiểm soát Thuế GTGT 48/2024/QH15 & Quản lý thuế 56/2024/QH15:** Tự động kiểm tra điều kiện thanh toán không dùng tiền mặt từ ngưỡng quy định (5 triệu đồng) cho VAT đầu vào, rà soát MST rủi ro, tách hạch toán thuế sàn TMĐT khấu trừ thay (NĐ 117/2025), thuế nhà thầu FCT và TNCN KOC.
2. **Bảo mật & Sẵn sàng Hạ tầng Render Free 512MB:**
   - **Chống OOM 100% khi xuất PDF:** Bắt buộc gỡ bỏ `QuestPDF` (SkiaSharp native), thay bằng thư viện thuần managed C# **`PdfSharpCore`** kết hợp font `DejaVu Sans` (`libfontconfig1 fonts-dejavu-core` trong `Dockerfile`) và cấu hình `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
   - **Tối ưu bộ nhớ truy vấn:** Thay toàn bộ `.ToListAsync()` tải cả bảng `JournalLines` trong `AccountingService` bằng **SQL GroupBy / Server-side Aggregation** kết hợp phân trang `Skip/Take` chuẩn `15/25/50` và `IMemoryCache` / `RedisCache` invalidation khi ghi sổ mới.
   - **Vệ sinh Thương hiệu & Bảo mật:** Tuyệt đối **0** chuỗi thương hiệu cũ bị cấm trên UI/PDF/Excel/XML; **0** lộ secret/API key/chuỗi kết nối DB trong code hay log; mọi endpoint `/healthz` trả `200 OK` tức thì (seeding chạy nền an toàn không chặn khởi động); `UseForwardedHeaders` chuẩn reverse proxy.

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (WAVE 1 / 2 / 3)

### 6.0. Điều kiện Tiên quyết (Wave 0 — Clean Pure React SPA & Anti-OOM)
1. **Xóa sạch Razor Views & MVC UI Controllers:** Xóa toàn bộ thư mục `Views/` (9 file `.cshtml`), `AccountController.cs`, `JournalController.cs`, `ReportController.cs`, và `LegacyController`. Đổi `Program.cs` sang `builder.Services.AddControllers();` và đảm bảo `wwwroot/` chỉ chứa `index.html` + bundle Vite mới nhất (luôn xóa `wwwroot/assets/index-*` cũ trước khi chạy `npm run build`).
2. **Thay thế `QuestPDF` → `PdfSharpCore` trong `MiniAccounting.csproj` & `ExportService.cs`**, cập nhật `Dockerfile` với 4 biến môi trường giới hạn RAM cho Render Free 512MB.
3. **Bật `UseForwardedHeaders`** trong `Program.cs` và đảm bảo `Seeder.SeedAsync` không block `/healthz`.

---

### 6.1. WAVE 1: Sửa Lỗi BCTC, Chuẩn Hóa Sổ Cái, State Machine & 7 Master Cốt Lõi (Tuần 1–3)

#### A. DB Schema Delta (EF Core Migration / Postgres `miniaccounting`)
- **Nâng cấp `Orgs`:** `+ TaxCode, Address, AccountingRegime, BaseCurrency, NonCashVatThreshold`.
- **Nâng cấp `Accounts`:** `+ EnglishName, Nature, Level, AllowDirectPosting, RequirePartner, RequireBankAccount, RequireCostCenter, RequireItem`.
- **Nâng cấp `JournalEntries`:** `+ FiscalPeriodId (FK), EntryType, Status, ReversalOfEntryId (FK), AdjustedFromEntryId (FK), SourceApp, ExternalEventId, ApprovedBy, ApprovedAt, PostedAt, RejectReason` + Unique Index `(OrgId, EntryNo)` & `(OrgId, SourceApp, ExternalEventId)`.
- **Nâng cấp `JournalLines`:** `+ PartnerId (FK?), BankAccountId (FK?), CostCenterId (FK?), TaxCodeId (FK?), ItemId (FK?), CurrencyCode, ExchangeRate, OriginalDebit, OriginalCredit, DueDate`.
- **Bảng mới:** `FiscalPeriods`, `Partners`, `BankAccounts`, `TaxCodes`, `CostCenters`, `OpeningBalances`, `SequenceCounters`, `AuditLogs`.

#### B. Thay đổi Backend Services & API Endpoints Wave 1
1. **Sửa `AccountingService.cs`:**
   - `IncomeStatementAsync(from, to, costCenterId)`: hỗ trợ đầy đủ `511, 521, 632, 515, 635, 641, 642, 711, 811, 8211`; tính qua SQL GroupBy thay vì load toàn bảng vào RAM.
   - `PostClosingAsync(fiscalPeriodId, user)`: chỉ chạy trong phạm vi `FiscalPeriodId`, tự khấu trừ `133 ↔ 33311`, kết chuyển đủ `641` & `8211`, khóa không kết chuyển lại lần 2.
   - `TrialBalanceAsync(from, to)`: trả về 6 cột (`OpeningDr/Cr`, `PeriodDr/Cr`, `ClosingDr/Cr`), tính tách 2 bên theo `PartnerId` cho tài khoản lưỡng tính `131/331/333`.
   - `JournalWorkflowService`: `CreateDraftAsync`, `SubmitAsync`, `ApproveAsync` (Maker ≠ Checker, cấp `EntryNo` qua `SequenceCounters`), `RejectAsync`, `ReverseAsync`, `AdjustAsync` + ghi `AuditLogs`.
2. **API Endpoints Wave 1 (`/api/v1/`):**
   - `GET/POST/PUT/PATCH /api/v1/accounts` + `export.xlsx` + `export.pdf`
   - `GET/POST/PUT /api/v1/fiscal-periods`, `GET /{id}/checklist`, `POST /{id}/soft-lock`, `POST /{id}/hard-lock`, `POST /{id}/unlock`, `POST /{id}/closing`
   - Full CRUD + Phân trang (`page, pageSize=15|25|50, search`) + `export.xlsx` + `export.pdf` cho: `/partners`, `/bank-accounts`, `/tax-codes`, `/cost-centers`, `/opening-balances`
   - `GET /api/v1/entries` (thêm `from, to, fiscalPeriodId, status, partnerId, costCenterId, search, page, pageSize`)
   - `POST /api/v1/entries/{id}/submit|approve|reject|reverse|adjust`
   - `GET /api/v1/audit-logs`

#### C. React SPA Pages Wave 1 (`clientapp/src/`)
- Xây dựng component dùng chung: `<MasterGrid>` (phân trang `15/25/50`, tìm kiếm, lọc, thanh nút **Excel / PDF**), `<DatePeriodBar>` (đồng bộ bộ lọc kỳ/ngày cho toàn bộ Dashboard & Báo cáo), `<ExportHeaderBar>` (hiển thị ngay trang chủ: **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**, **`XML TT78 / Hilo`**).
- Triển khai các trang:
  - `/` (`DashboardPage`): KPI thực khớp 100% với B02/B01, Widget Checklist khóa sổ & Chứng từ chờ duyệt SLA.
  - `/journal` (`JournalPage`): Lọc theo Kỳ/Ngày/Trạng thái/Đối tác, phân trang `15/25/50`, Drawer chi tiết có luồng Duyệt & Lập Bút toán Đảo + Tab AuditLog.
  - `/trial` (`TrialBalance6ColPage`): Bảng 6 cột chuẩn TT133 + Drill-down Sổ cái/Công nợ.
  - `/reports` (`FinancialReportsPage`): B01 + B02 (khớp 100% `641/8211`) + Wizard Khóa sổ 9 bước.
  - 7 trang Master Data: `/masters/accounts` (cây TK có CRUD), `/masters/periods`, `/masters/partners`, `/masters/banks`, `/masters/taxes`, `/masters/cost-centers`, `/masters/opening-balances`.

---

### 6.2. WAVE 2: Phân hệ AR/AP Sub-ledger, Ngân hàng Đối chiếu & Thuế / XML TT78 (Tuần 4–7)

#### A. DB Schema Delta Wave 2
- `SalesInvoices` & `SalesInvoiceLines`
- `VendorBills` & `VendorBillLines`
- `PaymentVouchers` & `PaymentAllocations` (bù trừ đa chiều cả phí sàn TMĐT & thuế khấu trừ hộ)
- `BankStatementLines` (import sao kê & trạng thái Auto-Match)
- `EInvoiceXmlDocuments` (XML TT78 2.1.0, `AmountInWordsVi`, chữ ký XAdES-BES, `CqtCode`, `HiloSyncStatus`, kết quả kiểm định 12 tiêu chí)
- `TaxDeclarations` (`01/GTGT`, `01/NTNN`, `05/KK-TNCN`)

#### B. Backend Services, APIs & React SPA Pages Wave 2
- **AR Invoices & XML TT78 (`/ar/invoices`):** CRUD hóa đơn bán ra, tự động sinh bút toán kép doanh thu + giá vốn, nút **`XML TT78 / Hilo`** mở Modal xem XML 2.1.0 (`<TgTTTBChu>` tiếng Việt, đủ thẻ `<NMua>`), chạy kiểm định 12 tiêu chí và gửi Hilo UAT (`*.hilo.com.vn`), xử lý Credit Note hoàn hàng COD.
- **AP Bills & 3-Way Match (`/ap/bills`):** Nhập hóa đơn đầu vào & tờ khai nhập khẩu, kiểm tra khớp 3 chiều PO/GRN, áp rule Luật Thuế GTGT 48/2024 (cảnh báo thanh toán tiền mặt ≥ 5tr không được khấu trừ `1331`), tự tách FCT (`3338`) và TNCN KOC (`3335`).
- **Aging AR/AP (`/ar/aging`, `/ap/aging`):** Báo cáo tuổi nợ 5 rổ + KPI `DSO` / `DPO`.
- **Treasury & Bank Reconciliation (`/treasury/cash-bank`, `/treasury/reconciliation`):** Sổ quỹ 111, Sổ TGNH 112, duyệt chi 2 cấp (<50tr / ≥50tr), upload sao kê CSV/Excel và Auto-Match 3 tầng.
- **Tax Center (`/tax/vat-center`):** Bảng kê `01-1/GTGT`, `01-2/GTGT`, Tờ khai `01/GTGT`, Thuế FCT `3338` & TNCN `3335`, xuất Excel HTKK, PDF & XML.

---

### 6.3. WAVE 3: TSCĐ/CCDC, B03 Lưu chuyển Tiền tệ, BI Đa chiều & Tích hợp Liên Ứng dụng (Tuần 8–11)

#### A. DB Schema Delta Wave 3
- `AccountingItems`, `FixedAssets`, `DepreciationRuns`, `DepreciationRunLines`
- `CurrencyRates`, `PostingTemplates`, `EInvoiceConfigs`
- `IntegrationInboxEvents` (Idempotent webhook queue có HMAC verification & Dead-letter retry)

#### B. Backend Services, APIs & React SPA Pages Wave 3
- **TSCĐ & CCDC 242 (`/assets/fixed-assets`, `/masters/items`, `/masters/currencies`, `/masters/posting-templates`, `/masters/einvoice-configs`):** Ghi tăng, chạy batch khấu hao tháng 1 chạm, thanh lý `711/811`, đánh giá tỷ giá `413`.
- **Báo cáo Lưu chuyển Tiền tệ B03 (`/reports/cash-flow`):** Trực tiếp & Gián tiếp, tự kiểm khớp `CFO + CFI + CFF == Biến động (111+112)`, xuất Excel/PDF.
- **BI Đa chiều (`/bi/channel-pnl`, `/bi/cash-forecast`):** Waterfall Lãi lỗ theo Kênh bán (TikTok Shop, Shopee Mall, Showroom, Xưởng RO), Dự báo dòng tiền 13 tuần & Chu kỳ chuyển đổi tiền mặt (`CCC = DIO + DSO - DPO`).
- **Control Tower & Cross-App Integration (`/control-tower` + `POST /api/v1/integrations/events`):**
  - Giám sát đối soát `GL vs Sub-ledger (131, 331, 111, 112, 156)` & đối soát tổng doanh thu `XML TT78 vs TK 511/33311`.
  - Chuẩn hóa tích hợp 2 chiều với toàn hệ sinh thái: `MiniSales` / `DropshipOpsVN` (đơn giao, hoàn COD, phí sàn), `MiniWMS` (phiếu nhập/xuất & giá vốn BQGQ), `MiniHRM` (bảng lương, BHXH, TNCN), `QinvoiceLite` / `MiniTVAN` (phát hành & đồng bộ trạng thái CQT XML TT78), `MiniShowroom` / `MiniGarage` (doanh thu bán xe & quyết toán bảo hành RO `352`), và `MiniSSO` (JWT RBAC 7 vai trò).
