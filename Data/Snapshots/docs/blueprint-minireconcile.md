# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP CHUYÊN SÂU — `MiniReconcile`

> **Định vị Hệ thống:** Nền tảng Đối soát Tài chính 3 Chiều & Quản trị Công nợ Doanh nghiệp (**3-Way Financial Reconciliation**: Sao kê Ngân hàng & Ví điện tử 112 ↔ Quyết toán Sàn TMĐT & Đơn vị Vận chuyển COD ↔ Sổ cái Công nợ Phải thu/Phải trả AR/AP & Hóa đơn điện tử).  
> **Chuẩn Tham chiếu (Benchmark):** SAP S/4HANA Finance (Cash & Bank Reconciliation), BlackLine Account Reconciliation, Odoo Accounting, MISA AMIS Kế toán, Sapo/KiotViet FinOps & Hệ thống Pháp luật Tài chính - Thuế Việt Nam 2026.  
> **Kiến trúc Đích:** **100% Pure React SPA** (`clientapp/` biên dịch ra `wwwroot/index.html` + bundle Vite) + **.NET 8 Web API** (`PostgreSQL` schema `minirec`, `ClosedXML`, `PdfSharpCore` thuần managed C#, tối ưu Render Free 512MB RAM).

---

## Phần 1: Hiện trạng Thực tế & Chẩn đoán Toàn diện (Current State & Brutal Diagnosis)

### 1.1 Kiểm kê Chính xác Codebase Hiện tại (Xác minh trực tiếp từ Mã nguồn)

#### A. Thực thể Dữ liệu (`Models/Entities.cs` & `Data/AppDbContext.cs`)
Toàn bộ mô hình dữ liệu hiện chỉ có **4 Entity** (4 `DbSet` trong `AppDbContext`), **2 Enum** (`LedgerType`, `StatementStatus`), và **1 Interface** (`IOrgOwned`):

| # | Entity / Enum | Bảng CSDL | Các thuộc tính hiện có | Giới hạn nghiệp vụ phát hiện trong code |
|---|---|---|---|---|
| 1 | `Org` | `Orgs` | `Id (Guid)`, `Name`, `ApiKey` (Unique), `CreatedAt` | Thiếu Mã số thuế (MST), địa chỉ pháp lý, chuẩn kế toán (`TT200`/`TT133`), tiền tệ hạch toán, đại diện ký biên bản, trạng thái khóa tenant. |
| 2 | `Partner` | `Partners` | `Id`, `OrgId`, `Code` (Unique theo `OrgId`), `Name`, `Phone`, `Email`, `OpeningBalance`, `CreatedAt`, `Entries` | Đánh đồng mọi loại đối tác vào 1 khuôn; không có `PartnerType` (Đại lý / Sàn TMĐT / NVC COD / Nhà cung cấp / Bảo hiểm), không có MST, hạn mức tín dụng, điều khoản thanh toán, TK ngân hàng đối chiếu, trạng thái `CreditHold`. |
| 3 | `LedgerEntry` | `Ledger` | `Id`, `OrgId`, `PartnerId`, `EntryDate`, `DocNo`, `Type` (`Debit=0`, `Credit=1`), `Amount`, `DueDate`, `Note`, `StatementId`, `CreatedAt`, `Signed` (Ignored) | Dồn toàn bộ nghiệp vụ hóa đơn, phiếu thu, quyết toán ví sàn, thu hộ COD vào 1 con số `Amount`. Thiếu kênh nguồn, phí sàn/thuế tách riêng, số HĐĐT TT78, TK kế toán, trạng thái khớp lệnh, bút toán đảo, người tạo/duyệt. |
| 4 | `Statement` | `Statements` | `Id`, `OrgId`, `No` (Unique theo `OrgId`), `PartnerId`, `FromDate`, `ToDate`, `OpeningBalance`, `TotalDebit`, `TotalCredit`, `ClosingBalance`, `Status` (`Draft=0`, `Sent=1`, `Confirmed=2`, `Disputed=3`, `Closed=4`), `ConfirmedAt`, `DisputeNote`, `CreatedAt` | Chỉ tổng hợp 1 chiều theo `Partner + [FromDate, ToDate]`. Thiếu loại hình đối soát (Bank/Sàn/COD/AR/AP), số lượng dòng khớp/lệch, thời hạn SLA phản hồi, luồng Maker-Checker, chứng cứ xác nhận OTP/chữ ký số. |

> **Dữ liệu Seed thực tế (`Data/Seeder.cs`, xác nhận qua `MiniReconcile.Tests/ReconServiceTests.cs`):** 13 `Partner` (3 đại lý cơ bản `DL001..DL003` + 10 đối tác doanh nghiệp `DT-TIKTOK`, `DT-SHOPEE`, `DT-VIETLOG`, `DL-HYD-GP`, `VC-GHTK`, `VC-GHN`, `BH-PVI`, `NPP-BACNAM`, `DL-HYD-PVD`, `DN-B2B-TC`), 34 `LedgerEntry`, và 8 `Statement`.

#### B. Kiểm kê Màn hình Giao diện (`clientapp/src/App.jsx` & Thư mục `Views/`)
- **React SPA (`clientapp/src/App.jsx` — 654 dòng):** Hiện chỉ có đúng **3 Route Screen**:
  1. `/` → `Dashboard`: 4 KPI (`Tổng phải thu`, `Số đối tác`, `Đối tác quá hạn`, `Bảng chờ xác nhận`), biểu đồ thanh tuổi nợ FIFO (`AgingBars`), bảng `Top đối tác dư nợ cao`.
  2. `/partners` → `Partners`: Bảng danh bạ đối tác (tìm theo tên/mã, **không phân trang**); kèm `PartnerDrawer` (chi tiết FIFO + sổ cái + form ghi nhanh thiếu ô ngày chứng từ & ghi chú) và modal `PartnerForm` (chỉ có 4 input: `name`, `code`, `phone`, `openingBalance` — **thiếu cả trường `email`** dù backend `PartnerReq` có!).
  3. `/statements` → `Statements`: Bảng danh sách đối soát (lọc theo trạng thái, **không phân trang**); kèm `StatementDrawer` (stepper 4 bước, chi tiết dòng đóng băng, nút đổi trạng thái) và modal `StatementForm`.
  - *(Kèm 1 Command Palette `Ctrl+K` chỉ điều hướng qua lại đúng 3 route trên).*
- **Nợ Kỹ thuật Legacy Razor Views (`Views/` + `Controllers/Controllers.cs`) — Vi phạm Kiến trúc Pure React SPA:**
  Vẫn tồn tại **11 file `.cshtml`** (3 file khung `_Layout.cshtml`, `_ViewImports.cshtml`, `_ViewStart.cshtml` và **8 màn hình Razor View** vẫn đang được map qua `app.MapControllerRoute` ở `Program.cs` dòng 184):
  1. `Views/Home/Index.cshtml` (`/Legacy`)
  2. `Views/Partner/Index.cshtml` (`/Partner`)
  3. `Views/Partner/Detail.cshtml` (`/Partner/Detail/{id}`)
  4. `Views/Statement/Index.cshtml` (`/Statement`)
  5. `Views/Statement/Create.cshtml` (`/Statement/Create`)
  6. `Views/Statement/Detail.cshtml` (`/Statement/Detail/{id}`)
  7. `Views/Aging/Index.cshtml` (`/Aging` — **màn hình báo cáo tuổi nợ chi tiết chỉ có ở Razor, chưa hề có trang riêng trên React SPA!**)
  8. `Views/Org/Index.cshtml` (`/Org` — **màn hình quản lý multi-tenant/tổ chức chỉ có ở Razor, mất tích hoàn toàn khỏi React SPA!**)

#### C. Kiểm kê Toàn bộ API & Controller (`Program.cs`, `ApiV1Controller.cs`, `ExportController.cs`, `Controllers.cs`)
- **`Program.cs` (8 Minimal APIs):**
  - `GET /healthz`, `GET /api/whoami` *(duy nhất có `.RequireAuthorization()`)*, `GET /api/summary`, `GET /api/partner-balance` *(công khai `IgnoreQueryFilters()` tra theo `code`)*, `POST /api/ext/ledger`, `POST /api/orgs/register`, `POST /api/import/partners`, `POST /api/import/ledger`.
- **`Controllers/ApiV1Controller.cs` (9 REST Endpoints):**
  - `GET /api/v1/dashboard` *(Redis cache 30s)*, `GET /api/v1/partners`, `GET /api/v1/partners/{id}`, `POST /api/v1/partners`, `POST /api/v1/partners/{id}/entries`, `GET /api/v1/statements`, `GET /api/v1/statements/{id}`, `POST /api/v1/statements`, `POST /api/v1/statements/{id}/status`.
- **`Controllers/ExportController.cs` (2 Endpoints):**
  - `GET /api/v1/export/reconcile.xlsx` (`ClosedXML` 4 sheet), `GET /api/v1/export/reconcile.pdf` (`QuestPDF`).
- **`Controllers/Controllers.cs` (14 MVC Actions trên 6 Controllers):** `HomeController`, `LegacyController`, `PartnerController`, `StatementController`, `AgingController`, `OrgController`.

---

### 1.2 Thang điểm Trưởng thành Nghiệp vụ (Business Maturity Score: `3.0 / 10`)

| # | Trụ cột Nghiệp vụ | Điểm (/10) | Bằng chứng Định lượng từ Codebase |
|---|---|---|---|
| 1 | Mô hình Dữ liệu & Sổ cái Kế toán | **2.5 / 10** | Chỉ có 4 bảng (`Orgs`, `Partners`, `Ledger`, `Statements`); không tách Gross/Phí/Thuế, không có TK kế toán, không có bảng Sao kê NH / Sàn / COD / Kỳ khóa sổ. |
| 2 | Động cơ Đối soát 3 Chiều (3-Way Matching) | **0.5 / 10** | **Chưa tồn tại.** Sheet 1 file Excel tự đặt tên `"Sao kê ngân hàng"` (`ReconExportService.cs` dòng 43) nhưng thực tế chỉ dump bảng `Ledger` với logic `e.StatementId.HasValue ? "Đã khớp lệnh" : "Chưa đối soát"`. |
| 3 | Chu trình Công nợ, Phê duyệt & Ngoại lệ | **3.5 / 10** | Có tính FIFO & đóng băng dòng vào `Statement`, nhưng thiếu hoàn toàn Bút toán đảo, Maker-Checker, Xử lý khiếu nại có cấu trúc, Cấn trừ AR/AP, Nhắc nợ SLA. |
| 4 | Hệ thống Master Data | **2.0 / 10** | React SPA chỉ có 1 màn `Partners` (4 trường tạo, không Sửa/Xóa, không phân trang); thiếu 8 bộ danh mục lõi (Ngân hàng 112, Sàn TMĐT, NVC COD, Điều khoản TT, Rule khớp, Lý do lệch, Kỳ khóa sổ, Tổ chức). |
| 5 | Báo cáo BI & Tuân thủ Pháp luật VN 2026 | **3.0 / 10** | Đã xuất được Excel 4 sheet & PDF biên bản tiếng Việt (`QuestPDF`), nhưng thiếu 8 báo cáo chuyên sâu (NH 112, Thác nước Sàn NĐ117, COD treo, Dự phòng TT48, VAT không tiền mặt ≥5tr). |
| 6 | Bảo mật, RBAC & Kiểm toán (Audit Trail) | **1.0 / 10** | Toàn bộ `/api/v1/*`, `/api/ext/ledger`, `/api/import/*`, `/api/orgs/register`, `/api/v1/export/*` **không có `[Authorize]`**, không phân quyền RBAC, không có `AuditLog`. |
| 7 | Kiến trúc Pure React SPA & Trải nghiệm UX | **5.5 / 10** | React SPA 3 trang gọn gàng, có nút Xuất Excel/PDF trên subbar; nhưng còn tồn 8 màn hình Razor `.cshtml` và thiếu phân trang `15/25/50`. |
| 8 | Hiệu năng Render 512MB & Tích hợp Liên App | **3.0 / 10** | `PartnerBalancesAsync()` tải toàn bộ `Partners + Ledger` vào RAM; PDF dùng `QuestPDF` (native Skia) thay vì `PdfSharpCore`; `/api/ext/ledger` đẩy thô thiếu idempotency. |
| **TỔNG** | **Điểm Trưởng thành Tổng hợp** | **3.0 / 10** | **Cốt lõi MVP Sổ theo dõi 1 chiều tốt, nhưng quá mỏng so với chuẩn SaaS Đối soát Tài chính 3 Chiều Doanh nghiệp.** |

---

### 1.3 Chẩn đoán Trực diện 10 Lỗ hổng Chí tử (Brutal Diagnosis)

1. **Ảo giác "Đối soát 3 Chiều" (Single-Ledger Illusion):** Dữ liệu mẫu seed cả TikTok Shop, Shopee (kèm ghi chú tranh chấp phí `PiShip`), GHTK COD, GHN COD, Bảo hiểm PVI, VietLog, và Excel xuất tab `"Sao kê ngân hàng"`. Tuy nhiên hệ thống hoàn toàn **không có dữ liệu Sao kê ngân hàng thật**, **không có chi tiết đơn hàng/báo cáo ví sàn**, **không có danh sách vận đơn AWB**. Tất cả chỉ là vài bút toán tổng cục nhập tay vào bảng `Ledger` — không thể phát hiện lệch 1 đơn hàng trong 5.000 đơn/tháng.
2. **CRUD Cụt & Phản ứng Lỗi Thô:** `Partners` và `LedgerEntry` không có API sửa (`PUT`), khóa (`Deactivate`), hay hủy/đảo (`Void/Reversal`). Nếu nhập trùng `Partner.Code`, EF Core bắn exception `500` từ unique index thay vì kiểm tra trả về `409 Conflict`. Ngoài ra `CreatePartnerAsync` tự sinh mã bằng `$"KH{await db.Partners.CountAsync() + 1:D4}"` (dễ đụng độ khi xóa hoặc chạy đồng thời).
3. **Đứt gãy Tính Toàn vẹn Số dư giữa các Kỳ (`ReconService.CreateStatementAsync`):** Hàm `CreateStatementAsync` lọc `inPeriod` theo `e.StatementId == null && e.EntryDate >= from && e.EntryDate <= to`, nhưng tính `opening` theo `e.EntryDate < from`. Trong khi đó `AddEntryAsync` **không hề chặn nhập bút toán lùi ngày** vào khoảng ngày của một `Statement` đã `Confirmed`/`Closed`. Hệ quả: một hóa đơn ghi bù ngày cũ sẽ lọt vào `opening` của kỳ sau mà không nằm trong kỳ trước → **làm sai lệch phương trình `Cuối kỳ trước = Đầu kỳ sau`**, phá hỏng giá trị pháp lý biên bản đối chiếu.
4. **Tính Tuổi nợ FIFO Mù & Gán `OpeningBalance` sai bản chất (`ComputeAging`):** Dòng 124 `ReconService.cs` gán `p.OpeningBalance > 0` với tuổi `DateTime.MinValue` → bất kỳ dư đầu kỳ nào cũng tự động nhảy thẳng vào nhóm quá hạn `>90 ngày` (`int.MaxValue` ngày), kể cả công nợ mới kết chuyển cuối tháng trước chưa đến hạn! Ngoài ra hệ thống không hỗ trợ **đối chiếu cấn trừ chỉ định theo từng hóa đơn (Specific Invoice Allocation)** khi đại lý chuyển khoản ghi rõ `"TT cho HD-1042"`.
5. **Máy trạng thái Thiếu Kiểm soát & Thiếu Maker-Checker:** Từ điển `_allowed` (`ReconService.cs` dòng 203–209) cho phép chuyển thẳng `Disputed → Closed` mà không yêu cầu chứng từ điều chỉnh hay biên bản hòa giải; không kiểm tra người gửi và người duyệt có trùng nhau hay không; không tự động đếm SLA phản hồi khi bảng ở trạng thái `Sent`.
6. **Bỏ ngỏ Hoàn toàn Luồng Phải trả (AP) & Cấn trừ Hai chiều:** Mọi logic trong `ReconService` đều mặc định `Debit = Đại lý nợ`, `Credit = Đại lý trả`. Doanh nghiệp không thể đối soát Phải trả Nhà cung cấp/Hãng vận chuyển chính ngạch (`331`), không thể quản lý tiền đặt cọc đại lý, và không thể bù trừ công nợ 2 chiều (`131 ↔ 331`).
7. **Lỗ hổng Bảo mật Nghiêm trọng trên API Công nợ:** Ngoại trừ `/api/whoami`, toàn bộ API nghiệp vụ (`/api/v1/*`, `/api/summary`, `/api/ext/ledger`, `/api/import/*`, `/api/orgs/register`, `/api/v1/export/*`) đều **không có `[Authorize]`**. Kẻ ngoài chỉ cần biết URL là có thể gọi `POST /api/v1/statements/1/status` để xác nhận/chốt bảng đối soát hoặc gọi `/api/partner-balance?code=DL-HYD-GP` (dùng `IgnoreQueryFilters()`) để đọc công nợ bất kỳ tenant nào!
8. **Tồn dư 8 View Razor `.cshtml` & React SPA Thiếu Tính năng Cốt lõi:** Các route `/Partner`, `/Statement`, `/Aging`, `/Org`, `/Legacy` vẫn trả về HTML Razor + Bootstrap 5 CDN thay vì React SPA. Hai màn hình thiết yếu là **Bảng Tuổi nợ Chi tiết (`/Aging`)** và **Quản lý Pháp nhân/Tenant (`/Org`)** chưa hề được xây trên React SPA. Trên React SPA, `PartnerForm` thiếu trường `Email`, `PartnerDrawer` thiếu ô ngày chứng từ & diễn giải khi ghi sổ, toàn bộ bảng không có phân trang `15/25/50`.
9. **Nguy cơ OOM & Nghẽn Cổ chai trên Render Free 512MB:** `PartnerBalancesAsync()`, `AgingAllAsync()` và `ExportExcelAsync()` tải toàn bộ 100% `Partners` và `Ledger` vào RAM mỗi request. Trên môi trường 512MB, khi dữ liệu sàn/COD lên mức chục nghìn dòng kết hợp với `QuestPDF` (sử dụng native Skia library), container rất dễ chạm ngưỡng OOM (`502/503`).
10. **Đứt gãy Chuỗi Tích hợp & Thiếu Tuân thủ Pháp luật VN 2026:** `/api/ext/ledger` chỉ nhận `PartnerCode + Amount`, tự gán `DueDate = date.AddDays(30)`, không có `Idempotency-Key` chống đẩy trùng, không giữ mã HĐĐT TT78 (`QinvoiceLite`), không tách thuế Sàn nộp thay (`NĐ 117/2025`), không kiểm tra thanh toán không tiền mặt ≥5 triệu (`Luật Thuế GTGT 48/2024` & `NĐ 181/2025`), không trích lập dự phòng `TT 48/2019/TT-BTC`.

---

## Phần 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái (End-to-End Business Flows & State Machines)

### 2.1 Sơ đồ Luồng Đối soát 3 Chiều Tổng thể (`Mermaid flowchart TD`)

```mermaid
flowchart TD
    N1["Nguon 1: ERP, Ban hang & HDDT - MiniDMS, MiniSales, DropshipOpsVN, QinvoiceLite"] -->|"Day nghia vu Phai thu/Phai tra co Idempotency-Key"| STG["Tang Nhap & Chuan hoa Chung tu - Staging & SHA-256 Dedupe"]
    N2["Nguon 2: Bao cao San TMDT & Van don COD - Shopee, TikTok, Lazada, GHN, GHTK, VTP"] -->|"Import Excel/API - Boc tach GMV, Phi, Thue ND117, Net"| STG
    N3["Nguon 3: Sao ke Ngan hang & Vi dien tu - CSV, MT940, OFX, VietQR / MiniPay TK 112"] -->|"Import So phu & Parse noi dung chuyen khoan"| STG

    STG -->|"Kiem tra Ky khoa so & Hoa don >= 5 trieu"| ENG["Dong co Khop lenh 3 Chieu - 3-Tier Matching Engine"]

    ENG -->|"Tang 1: Khop chinh xac So HD, AWB, Ma VietQR"| CHK{"Kiem tra Chenh lech & Nguong Dung sai"}
    ENG -->|"Tang 2: Khop mo So tien + Cua so ngay +/-3N"| CHK
    ENG -->|"Tang 3: Gom nhom 1-N hoac N-1"| CHK

    CHK -->|"Lech = 0d"| OK["Khop Hoan toan - AutoMatched -> Ghi nhan MatchGroup"]
    CHK -->|"Lech <= Dung sai - VD <= 2.000d"| TOL["Khop kem Dung sai -> Tu dong hach toan TK 642/711/811"]
    CHK -->|"Lech > Dung sai hoac Qua SLA chua ve tien"| EXC["Tao Phieu Ngoai le - ReconException & Bat dong ho SLA"]

    EXC -->|"Phan loai: Tien la 3388, Sai phi PiShip, Mat hang COD"| TRI["Dieu tra & Khieu nai San/NVC - Cho phan hoi"]
    TRI -->|"De xuat But toan dieu chinh / Credit Note / Xoa no"| MK{"Phe duyet Maker-Checker - Ke toan truong / CFO"}
    MK -->|"Tu choi"| TRI
    MK -->|"Phe duyet"| ADJ["Sinh But toan Dieu chinh / But toan Dao Bat bien"]

    OK --> STMT["Lap Bang Doi soat Dinh ky - Statement Draft"]
    TOL --> STMT
    ADJ --> STMT

    STMT -->|"Duyet noi bo"| SENT["Gui Doi tac qua Email/Zalo + Cong OTP - Sent"]
    SENT -->|"Qua han SLA khong xac nhan"| ESC["Canh bao Escalation & Khoa Han muc Tin dung sang MiniDMS/MiniSales"]
    SENT -->|"Doi tac khieu nai tung dong"| DISP["Tranh chap - Disputed -> Chuyen sang Xu ly Ngoai le"]
    DISP --> TRI
    SENT -->|"Doi tac ky/xac nhan OTP"| CONF["Da Xac nhan - Confirmed"]
    CONF -->|"Kiem tra Pre-Close Checklist"| CLOSE["Chot Bang & Khoa Ky Ke toan - HardClosed"]
```

---

### 2.2 Chi tiết 6 Luồng Nghiệp vụ Vận hành Hằng ngày

#### Luồng 1: Đối soát Sao kê Ngân hàng (Bank Statement 112 ↔ Sổ cái & Phiếu Thu/Chi)
1. **Import & Kiểm soát Chống trùng:** Kế toán chọn Tài khoản NH (`BankAccount`) và tải file sao kê (hỗ trợ mẫu CSV/XLSX chuẩn Vietcombank, Techcombank, ACB, MB, BIDV, VPBank, MT940/OFX) hoặc nhận tự động từ Webhook VietQR/`MiniPay`. Mỗi dòng tính `DedupHash = SHA256(BankAccountId | ValueDate | BankRefNo | Debit | Credit | RunningBalance)` để ngăn nạp trùng file gối đầu giữa các ngày.
2. **Bóc tách Nội dung Chuyển khoản (Smart Parser):** Chạy tập `MatchingRules` bóc tách tự động Mã đối tác (`DL-HYD-GP`), Số hóa đơn (`HD-1042`), Mã đơn sàn hoặc Mã thanh toán QR trong cột diễn giải.
3. **Khớp lệnh 3 tầng:**
   - *Tầng 1 (Exact):* Trùng mã tham chiếu ngân hàng / số hóa đơn và chênh lệch `= 0đ`.
   - *Tầng 2 (Fuzzy + Tolerance):* Khớp trong khoảng sai số cho phép (VD chênh lệch `±2.000đ` do phí chuyển khoản hoặc làm tròn) + khoảng lệch ngày giá trị `±3 ngày`.
   - *Tầng 3 (1-to-N / N-to-1):* Một khoản tiền chuyển về từ đại lý thanh toán cấn trừ cho nhiều hóa đơn mở (`SplitMatched`), hoặc nhiều đợt đặt cọc nhỏ gộp thanh toán 1 hóa đơn lớn.
4. **Treating Tiền lạ (Unidentified Cash — TK 3388):** Giao dịch Có vào 112 chưa tìm được đối tác không được phép xóa hoặc bỏ qua; hệ thống gắn cờ `UnidentifiedCash` treo trên `TK 3388` và đếm đồng hồ cảnh báo `48 giờ`.

#### Luồng 2: Đối soát Quyết toán Sàn TMĐT (Shopee / TikTok Shop / Lazada)
1. **Chuẩn hóa Cấu trúc 7 Lớp Dòng tiền (Waterfall Breakdown):** Khi nhập báo cáo quyết toán sàn (`MarketplaceSettlements`), mọi đơn hàng bắt buộc bóc tách đủ công thức:
   $$\text{Net Payout} = \text{GMV} - \text{Trợ giá Shop} - \text{Phí cố định} - \text{Phí thanh toán} - \text{Phí dịch vụ/PiShip} - \text{Thuế khấu trừ NĐ117} + \text{Bồi hoàn sàn}$$
2. **Đối chiếu 3 Chiều:**
   - *Chiều 1 (ERP ↔ Sàn):* Đơn giao thành công từ `DropshipOpsVN`/`MiniSales` đã xuất hiện đủ trong báo cáo quyết toán sàn chưa?
   - *Chiều 2 (Kiểm toán Biểu phí):* Tỷ lệ % phí sàn thu thực tế có khớp cấu hình hợp đồng trong `MarketplaceChannels` không? Tự động bắt lỗi **đơn hoàn nhưng sàn vẫn thu phí PiShip/Freeship Xtra sai quy định**.
   - *Chiều 3 (Ví Sàn ↔ Ngân hàng 112):* Tổng các đơn trong 1 lệnh rút tiền (`PayoutBatch`) có bằng chính xác số tiền thực về tài khoản ngân hàng công ty trên `BankStatementLines` không?

#### Luồng 3: Đối soát Thu hộ Vận chuyển COD (GHN / GHTK / ViettelPost / J&T)
1. **Theo dõi Vận đơn (AWB) xuyên suốt 4 Trạng thái Tài chính:**
   `InTransitCOD (Đang đi giao)` → `CollectedWaitingSettlement (NVC đã thu tiền hộ chưa lên bảng kê)` → `InRemittanceBatch (Đã có trong phiên đối soát NVC)` → `BankSettled (Tiền đã khớp sao kê NH 112)`.
2. **Kiểm toán Tự động Chênh lệch COD:**
   - Đối chiếu `ExpectedCOD` (từ đơn hàng) vs `CollectedCOD` (từ file NVC).
   - Đối chiếu `ShippingFee` + `ReturnFee` theo cân nặng thực tế để phát hiện NVC tính thừa cước vượt cân.
   - **Cảnh báo Đơn Treo COD:** Vận đơn đã chuyển trạng thái giao thành công quá `CodSlaDays + 2 ngày` (VD GHTK/GHN quá T+5 ngày làm việc) nhưng chưa về phiên chuyển tiền → tự động mở `ReconException` mức `High` (phòng ngừa gian lận bưu cục hoặc thất lạc tiền thu hộ).

#### Luồng 4: Chu trình Bảng Đối soát B2B & Cổng Xác nhận OTP Bên ngoài
1. **Kiểm soát Tính Liên tục Kỳ Đối soát:** Khi lập bảng đối soát cho đối tác, hệ thống khóa chặt `FromDate` nối tiếp chính xác ngày tiếp theo sau bảng đối soát trước đó (`LastStatement.ToDate + 1`), kế thừa `OpeningBalance = LastStatement.ClosingBalance`, đồng thời **đóng băng mọi dòng trong kỳ** và chặn không cho phát sinh lùi ngày chui vào kỳ đã đóng băng.
2. **Phê duyệt & Gửi Cổng Xác nhận Không Cần Đăng nhập:**
   - `Draft` → Kế toán trưởng duyệt nội bộ (`PendingApproval` → `Sent`).
   - Hệ thống gửi Email/Zalo OA kèm đường dẫn riêng (`PartnerPortalToken`) và yêu cầu **OTP 6 số** gửi qua SĐT/Email đã đăng ký của đại lý.
   - Đại lý xem chi tiết từng hóa đơn, tải PDF, bấm **Xác nhận đúng số dư** (lưu IP, timestamp, OTP hash) hoặc tick chọn từng dòng sai để **Khiếu nại kèm lý do và file UNC chứng minh**.

#### Luồng 5: Cấn trừ Hóa đơn Cụ thể, Hạn mức Tín dụng & Thang Nhắc nợ Tự động
1. **Allocation 2 Chế độ:** Hỗ trợ ưu tiên **Specific Invoice Matching** (gắn phiếu thu trực tiếp vào hóa đơn cụ thể `RemainingAmount` giảm dần) và **FIFO Fallback** nếu khoản thanh toán không chỉ định hóa đơn; **đặc biệt `OpeningBalance` phải gắn `DueDate` đầu kỳ rõ ràng**, không đổ bừa toàn bộ vào `>90 ngày`.
2. **Kiểm soát Tín dụng Real-time (`POST /api/v1/credit-check`):** Khi `MiniDMS`/`MiniSales` tạo đơn bán chịu mới, `MiniReconcile` tính ngay `AvailableCredit = CreditLimit - (ARBalance + PendingOrders)`. Nếu vượt hạn mức hoặc có nợ quá `MaxOverdueDays`, hệ thống trả lệnh `HOLD` chặn xuất kho trừ khi CFO cấp `Credit Override` có thời hạn 24–72h.
3. **Thang Nhắc nợ Tự động (Dunning):** `T-3` (gửi nhắc sắp đến hạn kèm mã VietQR) → `T+1` → `T+7` (CC Sales phụ trách) → `T+15` (cảnh báo tạm dừng giao hàng) → `T+30` (tự động bật `CreditHold`) → `T+180` (đưa vào danh mục chuẩn bị trích lập dự phòng TT48).

#### Luồng 6: Bút toán Đảo (Reversal), Cấn trừ AR/AP (Netting) & Khóa Kỳ Kế toán
1. **Bút toán Đảo Bất biến:** Mọi `LedgerEntry` đã từng khớp lệnh hoặc nằm trong `Statement` / `FiscalPeriod` đã đóng **tuyệt đối cấm sửa/xóa**. Khi có sai sót, người dùng lập `ReversalEntry` (tạo dòng đối ứng đảo dấu tham chiếu `ReversalOfEntryId`) + bắt buộc qua quy trình **Maker-Checker** và lưu vết JSON trước/sau trong `AuditLogs`.
2. **Cấn trừ 2 Chiều AR/AP (`NettingBatch`):** Đối với đối tác vừa mua hàng vừa cung cấp dịch vụ (VD Bảo hiểm PVI, Đại lý hưởng thưởng/chiết khấu, Sàn/NVC vừa cước phí vừa thu hộ), lập lô bù trừ cấn giảm đồng thời `TK 131` và `TK 331`, cân bằng số dư ròng chỉ bằng 1 lần chuyển khoản.

---

### 2.3 Bảng Máy trạng thái Chi tiết (State Machines)

| Đối tượng | Các trạng thái (States) | Quy tắc chuyển trạng thái bắt buộc (Guards) |
|---|---|---|
| **`StatementStatus`** | `Draft` → `PendingApproval` → `Sent` → `Viewed` → `Confirmed` / `Disputed` → `Resolving` → `Closed` *(nhánh hủy: `Cancelled` / `Superseded`)* | • `Draft → PendingApproval`: Phải nối tiếp kỳ trước, không rỗng.<br>• `PendingApproval → Sent`: `ApprovedBy != CreatedBy` (SoD).<br>• `Sent/Viewed → Disputed`: Bắt buộc nhập `DisputeReasonCode` & tự sinh `ReconException`.<br>• `Disputed → Resolving → Sent`: Phải đính kèm bút toán điều chỉnh đã duyệt.<br>• `Confirmed → Closed`: Có bằng chứng OTP hoặc file PDF ký đóng dấu; đồng thời khóa sửa dòng thuộc kỳ. |
| **`MatchStatus`** (Bank/Sàn/COD) | `Unmatched` → `Suggested` → `AutoMatched` / `ManualMatched` / `MatchedWithTolerance` / `SplitMatched` → `Locked` *(nhánh phụ: `UnidentifiedCash`, `IgnoredNonBusiness`)* | • `MatchedWithTolerance`: Chỉ tự động nếu `|Variance| <= Rule.ToleranceAmount` và `<= TolerancePct`.<br>• `IgnoredNonBusiness` (VD chuyển tiền nội bộ giữa 2 TK của công ty): Cần Checker duyệt.<br>• `Locked`: Không thể `Unmatch` sau khi bảng đối soát đã `Closed`. |
| **`ExceptionStatus`** | `Open` → `Investigating` → `WaitingPartner` → `AdjustmentProposed` → `Approved` / `Rejected` → `Resolved` → `Closed` | • `AdjustmentProposed → Approved`: Bắt buộc `CheckerId != MakerId` nếu giá trị vượt ngưỡng `VarianceReasonCode.ApprovalThreshold`.<br>• Quá `SlaHours` ở `Open`/`Investigating` tự động gắn cờ `IsSlaBreached` & báo CFO. |
| **`FiscalPeriodStatus`** | `Open` → `SoftClosed` → `HardClosed` *(Mở lại đặc biệt: `ReopenedByCFO`)* | • `SoftClosed → HardClosed`: Phải pass **Pre-Close Checklist** (0 tiền treo 3388 chưa giải trình, 0 Exception Critical mở, hoàn tất cảnh báo VAT ≥5tr).<br>• Khi `HardClosed`: Mọi API ghi sổ có `EntryDate` trong kỳ bị từ chối `403/409`. |

---

### 2.4 Bảng Hợp đồng Tích hợp Liên ứng dụng (Cross-App Integration Handoffs)

| App đối tác | Hướng | Giao thức & Dữ liệu trao đổi | Quy tắc An toàn & Đồng bộ |
|---|---|---|---|
| **`MiniDMS` & `MiniSales`** | 2 chiều | • **Nhận:** Đơn bán chịu/Phiếu sửa chữa RO hoàn tất, Phiếu thu tiền mặt.<br>• **Trả:** API `POST /api/v1/credit-check` + Webhook `PartnerCreditHoldChanged`. | Bắt buộc header `X-Idempotency-Key` (mã chứng từ gốc) + chữ ký HMAC-SHA256; không cho phép đẩy trùng đơn. |
| **`DropshipOpsVN`** | Inbound | Đồng bộ Đơn hàng Sàn TMĐT & Mã vận đơn AWB (`OrderCode`, `TrackingNo`, `ExpectedGMV`, `ExpectedFees`, `ExpectedCOD`). | Tự động cập nhật ngay khi đơn chuyển trạng thái `Shipped`/`Delivered`/`Returned` để đối chiếu 3 chiều. |
| **`QinvoiceLite` & `MiniTVAN`** | 2 chiều | Đồng bộ Hóa đơn điện tử TT78 (`EInvoiceKey`, `Pattern`, `Serial`, `InvoiceNo`, `VatAmount`, trạng thái `Replaced`/`Adjusted` theo NĐ 70/2025). | Khi hóa đơn bị điều chỉnh/hủy bên `QinvoiceLite`, `MiniReconcile` tự động tạo đề xuất `CreditNote`/`ReversalEntry` tránh lệch công nợ vs thuế. |
| **`MiniPay`** | Inbound | Webhook thanh toán QR/Cổng thanh toán (`QrTxnId`, `BankRefNo`, `PartnerCode`, `Amount`, `Fee`, `PaidAt`). | Tự động tạo dòng `Credit` + chạy Auto-Match tức thời (Real-time Settlement) và gửi xác nhận về `iDealer`/Portal. |
| **`MiniSSO`** | Auth | OIDC JWT RS256 chứa `sub`, `email`, `org_id`/`tenant`, `role[]`. | Mọi API nội bộ bắt buộc verify chữ ký JWT từ JWKS của `MiniSSO` và lấy `OrgId` trực tiếp từ Claim. |

---

## Phần 3: Hệ thống Màn hình Master Data Bắt buộc (100% Pure React SPA)

> **Quy chuẩn Bắt buộc trên mọi Màn hình Master:**
> 1. **100% React SPA:** Hiển thị rõ trong Sidebar phân nhóm nghiệp vụ (có ô lọc nhanh menu); xóa bỏ toàn bộ Razor `.cshtml` cũ.
> 2. **Full Cột Nghiệp vụ 1:1:** Hiển thị đầy đủ các trường nghiệp vụ thật, **cấm** bảng rút gọn 3–4 cột.
> 3. **CRUD Thật + Bảo toàn Toàn vẹn:** Thêm, Sửa, Khóa/Mở (Soft-deactivate), Validate trùng mã trả `409`, cảnh báo ràng buộc FK trước khi khóa, Toast phản hồi tức thì.
> 4. **Tìm kiếm + Lọc + Phân trang Bắt buộc:** Chọn **`15 / 25 / 50 dòng/trang`**, hiển thị `Trang X / Y · Tổng N bản ghi`.
> 5. **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** hiện trực tiếp trên thanh công cụ màn hình VÀ thanh Header chính của ứng dụng.

| Mã | Tên Màn hình Master Data (Route React) | Hiện trạng | Danh sách Cột & Thuộc tính CSDL Bắt buộc (1:1 Columns & Foreign Keys) |
|---|---|---|---|
| **M1** | **Đối tác Công nợ & Hồ sơ Tín dụng** (`/masters/partners`) | **Thiếu nặng** (chỉ có 5 cột cơ bản, không Sửa/Xóa, form thiếu `Email`) | `Id`, `OrgId (FK)`, `Code` (Unique), `Name`, `PartnerType` (`Dealer`/`Marketplace`/`Carrier`/`Supplier`/`Insurer`/`B2B`), `TaxCode` (MST), `Phone`, `Email`, `Address`, `AccountManagerName`, `PaymentTermId (FK→PaymentTerms)`, `CreditLimit`, `MaxOverdueDays`, `OpeningAR`, `OpeningAP`, `BankAccountNo`, `BankBin`, `Status` (`Active`/`CreditHold`/`Inactive`), `CreatedAt`, `UpdatedAt`. |
| **M2** | **Tài khoản Ngân hàng & Ví Trung gian (TK 112)** (`/masters/bank-accounts`) | **Chưa có** | `Id`, `OrgId (FK)`, `Code`, `AccountName`, `BankBin` (Mã NAPAS), `BankName`, `BranchName`, `AccountNumber`, `AccountType` (`Bank`/`EWallet`/`PlatformWallet`), `Currency` (`VND`), `OpeningBalance`, `LastStatementBalance`, `LastStatementDate`, `GlAccountCode` (`1121`/`1122`), `CsvTemplateCode`, `VietQrEnabled`, `IsActive`. |
| **M3** | **Kênh Sàn TMĐT & Biểu phí / Thuế NĐ117** (`/masters/marketplace-channels`) | **Chưa có** | `Id`, `OrgId (FK)`, `ChannelCode` (`SHOPEE`/`TIKTOK`/`LAZADA`/`TIKI`), `ShopCode`, `ShopName`, `PartnerId (FK→Partners)`, `SettlementBankAccountId (FK→BankAccounts)`, `PayoutCycleDays`, `CommissionPct`, `PaymentFeePct`, `ServiceFeePct`, `WithholdVatPct`, `WithholdPitPct`, `EffectiveFrom`, `IsActive`. |
| **M4** | **Đơn vị Vận chuyển COD & Chính sách Cước** (`/masters/shipping-carriers`) | **Chưa có** | `Id`, `OrgId (FK)`, `CarrierCode` (`GHN`/`GHTK`/`VTP`/`JT`/`SPX`), `CarrierName`, `PartnerId (FK→Partners)`, `SettlementBankAccountId (FK→BankAccounts)`, `CodCycleType` (`T1`/`T3`/`Weekly`), `CodSlaDays`, `CodFeePct`, `MinCodFee`, `ReturnFeePct`, `MaxWeightToleranceGram`, `IsActive`. |
| **M5** | **Điều khoản Thanh toán & Thang Dự phòng TT48** (`/masters/payment-terms`) | **Chưa có** | `Id`, `OrgId (FK)`, `Code` (`COD`/`NET15`/`NET30`/`NET45`), `Name`, `NetDays`, `GraceDays`, `EarlyPayDiscountPct`, `EarlyPayDays`, `LatePenaltyAnnualPct`, `AgingProvisionRuleJson` (`180-365N:30%`, `365-730N:50%`, `730-1095N:70%`, `>1095N:100%`), `IsDefault`, `IsActive`. |
| **M6** | **Quy tắc Khớp lệnh Tự động & Ngưỡng Dung sai** (`/masters/matching-rules`) | **Chưa có** | `Id`, `OrgId (FK)`, `Priority`, `Name`, `ReconScope` (`BankToLedger`/`Marketplace3Way`/`CodCarrier`), `MatchType` (`ExactRef`/`RegexParse`/`AmountDateWindow`/`ManyToOne`), `RefRegexPattern`, `DateWindowDays`, `ToleranceAmount`, `TolerancePct`, `AutoPostReasonId (FK→VarianceReasonCodes)`, `RequireCheckerApproval`, `IsActive`. |
| **M7** | **Danh mục Lý do Chênh lệch & Khiếu nại** (`/masters/variance-reasons`) | **Chưa có** | `Id`, `OrgId (FK)`, `Code` (`BANK_FEE`/`PISHIP_DIFF`/`LOST_PARCEL`/`TAX_ND117`/`ROUNDING`), `Name`, `Category` (`Fee`/`Dispute`/`Tax`/`FX`/`WriteOff`), `DefaultGlAccount` (`6425`/`6418`/`1381`/`711`/`811`), `ApprovalThresholdAmount`, `SlaHours`, `RequiresAttachment`, `IsActive`. |
| **M8** | **Kỳ Kế toán, Khóa sổ & Map Tài khoản TT200/TT133** (`/masters/fiscal-periods`) | **Chưa có** | `Id`, `OrgId (FK)`, `PeriodCode` (`2026-12`), `FiscalYear`, `FromDate`, `ToDate`, `Status` (`Open`/`SoftClosed`/`HardClosed`), `LockedByUserId`, `LockedAt`, `UnlockReason`, `GlMappingJson` (`AR=131`, `AP=331`, `Bank=1121`, `Suspense=3388`, `CodHold=1388`, `Provision=2293`). |
| **M9** | **Đơn vị Pháp nhân / Multi-Tenant & Thương hiệu** (`/masters/organizations`) | **Nằm ở Razor `/Org`** | `Id (Guid)`, `Code`, `Name`, `TaxCode`, `Address`, `Phone`, `Email`, `LegalRepName`, `ChiefAccountantName`, `AccountingStandard` (`TT200`/`TT133`), `BaseCurrency`, `ApiKeyMasked` (chỉ hiện 4 ký tự cuối + nút Rotate Key), `IsActive`, `CreatedAt`. |

---

## Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI (KPIs, Formulas, Charts, Drill-down)

> Toàn bộ 8 báo cáo sử dụng truy vấn tổng hợp phía PostgreSQL (không load toàn bảng vào RAM), hỗ trợ lọc theo Kỳ/Đối tác/Kênh, drill-down xuống chứng từ gốc và xuất **Excel (`.xlsx` multi-sheet có định dạng số tiền VNĐ)** + **PDF (`PdfSharpCore` thuần managed C#, font `DejaVu Sans`)**.

| Mã | Tên Báo cáo BI | Công thức Nghiệp vụ Chính xác (Exact Formulas) | Trực quan hóa (Chart) & Drill-down |
|---|---|---|---|
| **BC-01** | **Dashboard Điều hành Đối soát 3 Chiều (3-Way Command Center)** | • `STP Rate (%) = (Số dòng AutoMatched / Tổng dòng Sao kê & Sàn nhập) × 100%`<br>• `Match Value Rate (%) = (Tổng tiền Đã khớp / Tổng tiền Cần đối soát) × 100%`<br>• `DSO = (Số dư Phải thu bình quân kỳ / Tổng Doanh thu bán chịu kỳ) × Số ngày trong kỳ`<br>• `CEI (%) = [(Đầu kỳ + Bán chịu - Cuối kỳ) / (Đầu kỳ + Bán chịu - Nợ trong hạn cuối kỳ)] × 100%` | Donut Chart (Khớp / Lệch / Tiền treo 3388), Bar Chart Tuổi nợ 5 bậc, Line Chart DSO 6 tháng. Click cột biểu đồ drill-down thẳng vào danh sách chứng từ mở. |
| **BC-02** | **Báo cáo Tuổi nợ AR/AP & Dự phòng Nợ khó đòi (Chuẩn TT 48/2019/TT-BTC)** | • Tính theo **số dư còn lại từng hóa đơn (`RemainingAmount`)** thay vì cộng dồn mù.<br>• `Dự phòng TT48 = ∑(Nợ quá hạn >6T–<1N × 30%) + ∑(1–<2N × 50%) + ∑(2–<3N × 70%) + ∑(≥3N × 100%)`.<br>• `Chênh lệch Trích lập = Dự phòng Kỳ này - Số dư TK 2293 Kỳ trước` (Dương → trích thêm TK 642; Âm → hoàn nhập). | Heatmap Đối tác rủi ro cao × Bậc tuổi nợ + Drill-down danh sách hóa đơn quá hạn + Nút in nhanh Biên bản đối chiếu công nợ (bắt buộc theo TT48). |
| **BC-03** | **Báo cáo Đối chiếu Sổ phụ Ngân hàng (Bank Reconciliation — TK 112)** | • Phương trình cân bằng kiểm toán:<br>`Dư cuối Sao kê NH (A) + Tiền đang chuyển ghi Nợ sổ cái chưa vào NH (B) - UNC đã ghi Có sổ cái NH chưa trừ (C) - Tiền lạ NH ghi Có chưa định danh 3388 (D) = Dư cuối Sổ cái 112 (E)`<br>• Kiểm soát chênh lệch: `Gap = (A + B - C - D) - E` (Phải tiến về `0đ` trước khi HardClose kỳ). | Bridge / Waterfall Chart giải trình cầu nối từ Số dư Sao kê NH sang Số dư Sổ cái + Tab riêng cảnh báo các khoản tiền lạ treo `>48 giờ`. |
| **BC-04** | **Báo cáo Thác nước Quyết toán Sàn TMĐT & Thất thoát (Marketplace Waterfall)** | • `Net Expected = GMV - Hoàn/Hủy - Trợ giá Shop - Phí cố định - Phí thanh toán - Phí dịch vụ/PiShip - Thuế khấu trừ NĐ117`.<br>• `Biên Tiền thực về (%) = (Tiền thực nhận vào TK 112 / GMV Thành công) × 100%`.<br>• `Leakage (Thất thoát) = Net Expected - Tiền thực về 112 + Phí PiShip/Hoàn thu sai`. | Waterfall Chart bóc tách 100% GMV từng sàn (`Shopee` vs `TikTok` vs `Lazada`) + Drill-down thẳng tới từng `OrderCode` bị thu vượt phí. |
| **BC-05** | **Báo cáo Đối soát Thu hộ COD & Đơn Treo Vận chuyển (COD Audit)** | • `COD Đang Giữ (In-Custody) = ∑COD Đã Giao Thành Công - ∑COD Đã Về TK 112 - ∑Cước & Phí COD Cấn trừ`.<br>• `Tỷ lệ Trả COD Đúng SLA (%) = (Số đơn về tiền <= CodSlaDays / Tổng đơn thành công) × 100%`. | Grouped Bar so sánh tốc độ hoàn tiền & tỷ lệ lệch cước giữa `GHN`, `GHTK`, `VTP`, `J&T` + Bảng AWB treo `>T+7` / `>T+15`. |
| **BC-06** | **Báo cáo Dự báo Dòng tiền Thu hồi (Cash Collection Forecast 30/60/90N)** | • `Inflow(Tuần w) = ∑(RemainingAmount_i đến hạn tuần w × Hệ số Thu đúng hạn Lịch sử của Đối tác) + ∑(Ví Sàn & COD dự kiến giải ngân theo chu kỳ)`.<br>• Đối chiếu song song với `Outflow AP (331)` đến hạn tuần `w` để ra `Net Cash Flow`. | Stacked Area Chart dòng tiền dự báo 12 tuần theo 3 kịch bản (Lạc quan / Cơ sở / Thận trọng). |
| **BC-07** | **Báo cáo Tuân thủ HĐĐT TT78/NĐ70 & Thanh toán Không Tiền mặt >= 5 Triệu (VAT Audit)** | • Lọc mọi hóa đơn mua vào (AP) và bán ra (AR) có `TotalAmount >= 5.000.000 VNĐ` (Luật Thuế GTGT 48/2024 & NĐ 181/2025).<br>• Tính: `Tỷ lệ An toàn Khấu trừ VAT (%) = (Tổng tiền HĐ >=5tr đã khớp UNC NH 112 / Tổng tiền HĐ >=5tr) × 100%`. | Gauge Chart đo mức độ an toàn hồ sơ thuế + Bảng xuất riêng "Hóa đơn ≥5tr chưa có chứng từ NH" gửi Kế toán thuế trước ngày 20 hàng tháng. |
| **BC-08** | **Báo cáo Nhật ký Ngoại lệ, Khiếu nại & Thu hồi Bồi hoàn (Exception BI)** | • `MTTR (Giờ xử lý TB) = ∑(ResolvedAt - CreatedAt) / Tổng Ticket đã đóng`.<br>• `Tỷ lệ Thu hồi Khiếu nại (%) = (Tiền Sàn/NVC hoàn trả thực tế / Tổng giá trị khiếu nại) × 100%`. | Pareto Chart Top nguyên nhân gây lệch tiền nhiều nhất + Bảng theo dõi Ticket quá SLA theo từng nhân viên phụ trách. |

---

## Phần 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026

### 5.1 Ma trận Phân quyền RBAC (6 Vai trò & Quy tắc Segregation of Duties)

> **Quy tắc Kiểm soát Độc lập (SoD):** Mọi endpoint `/api/v1/*` bắt buộc xác thực JWT RS256 từ `MiniSSO` (hoặc HMAC Integration Key riêng cho hệ thống máy-máy). Người lập chứng từ/import sao kê (`Maker`) **không được phép** tự duyệt bút toán điều chỉnh, bút toán đảo, bỏ qua chênh lệch, hoặc mở khóa kỳ kế toán (`Checker`).

| Hành động / Phân hệ | `1. System Admin` | `2. CFO / Kế toán trưởng` | `3. Kế toán Công nợ (AR/AP)` | `4. Chuyên viên Đối soát Sàn/COD` | `5. Kinh doanh (Sales/AM)` | `6. Đối tác / Kiểm toán (Read-only)` |
|---|---|---|---|---|---|---|
| Quản trị Tenant, API Key, RBAC, Matching Rules | **Toàn quyền** | Xem & Duyệt Rule | Xem | Xem | Không | Không |
| CRUD Master Data (Đối tác, NH, Sàn, NVC, Điều khoản) | Xem | Duyệt Hạn mức & Khóa | **Tạo / Sửa** | Tạo / Sửa Sàn & NVC | Đề xuất đối tác mới | Không |
| Import Sao kê NH 112 / Quyết toán Sàn / File COD | Không | Xem | **Import NH 112** | **Import Sàn & COD** | Không | Không |
| Chạy Auto-Match & Khớp thủ công (trong dung sai) | Không | Xem | **Thực hiện** | **Thực hiện** | Không | Không |
| Lập & Duyệt Bút toán Đảo / Điều chỉnh / Credit Note | Không | **Phê duyệt (Checker)** | **Đề xuất (Maker)** | Đề xuất (Sàn/COD) | Không | Không |
| Trích lập Dự phòng TT48 / Cấn trừ AR-AP (`Netting`) | Không | **Phê duyệt Bắt buộc** | Lập đề nghị | Không | Không | Không |
| Lập, Duyệt gửi & Chốt Bảng Đối soát (`Statement`) | Không | **Duyệt gửi & Chốt kỳ** | **Lập Draft** | Lập Draft Sàn/COD | Xem tiến độ | Ký OTP bảng của mình |
| Mở khóa Tín dụng tạm (`Credit Override`) | Không | **Phê duyệt** | Xem | Không | Gửi đề xuất | Không |
| Khóa / Mở lại Kỳ Kế toán (`Fiscal Period`) | Không | **Thực hiện (Ghi Audit)** | Xem | Không | Không | Kiểm toán xem Log |
| Xem Báo cáo BI / Xuất Excel & PDF / Xem `AuditLogs` | Audit Log HT | **Toàn bộ Báo cáo** | BC Công nợ, NH, VAT | BC Sàn, COD, Lệch | Chỉ khách phụ trách | Kiểm toán: Read-all |

---

### 5.2 Top 10 Quy tắc Tự động hóa & Escalation SLA

1. **R01 — Chống Nạp trùng Giao dịch (Ingest SHA-256 Dedupe):** Tự động loại bỏ dòng sao kê NH / dòng quyết toán sàn / vận đơn COD trùng `DedupHash` hoặc trùng khóa `(OrgId, SourceChannel, ExternalRefId)` trước khi ghi vào CSDL.
2. **R02 — Khớp lệnh Thác nước 3 Tầng (3-Tier Auto-Match):** Chạy tự động theo thứ tự: `Tầng 1: Mã VietQR / Số HĐ / AWB chính xác` → `Tầng 2: Regex bóc mã trong nội dung CK + cửa sổ ±3 ngày` → `Tầng 3: Tổ hợp gom nhóm 1-N`.
3. **R03 — Tự động Xử lý Chênh lệch Nhỏ (Tolerance Auto Write-off):** Chênh lệch ≤ `2.000 VNĐ` (làm tròn hoặc phí chuyển khoản lẻ) tự động khớp và sinh bút toán cân bằng vào `TK 6425`/`711` gắn nhãn `MatchedWithTolerance`.
4. **R04 — Bắt lỗi Phí Sàn & Cước Hoàn Bất thường (Leakage Guard):** Khi nhập file quyết toán Sàn/COD, hễ phát hiện đơn hoàn bị tính phí `PiShip` sai hoặc `ShippingFee > ExpectedFee × 1.1` → tự động tạo `ReconException` mức `High` và chặn đóng tự động lô đối soát đó.
5. **R05 — Thang Nhắc nợ Tự động (Dunning Escalation):** Job nền lúc `08:30` mỗi ngày quét hóa đơn mở gửi nhắc qua Email/Zalo kèm mã VietQR tại mốc `T-3`, `T+1`, `T+7` (CC Sales Manager), `T+15` (cảnh báo khóa nợ), `T+30` (tự động set `Partner.Status = CreditHold` và đẩy Webhook khóa xuất hàng sang `MiniDMS`/`MiniSales`).
6. **R06 — Escalation Bảng Đối soát Quá Hạn Phản hồi:** Bảng đối soát ở trạng thái `Sent` quá `5 ngày làm việc` chưa phản hồi tự động gửi nhắc kèm OTP mới; quá `10 ngày` chuyển trạng thái cảnh báo `OverdueResponse` báo Kế toán trưởng.
7. **R07 — Cảnh báo Tiền Lạ Treo 48 Giờ (`TK 3388`):** Giao dịch Có vào ngân hàng 112 chưa xác định chủ sở hữu quá `48 giờ` tự động phát cảnh báo lên Dashboard Điều hành & kênh thông báo Kế toán-Kinh doanh.
8. **R08 — Theo dõi Đơn Treo COD Vượt SLA:** Vận đơn đã giao thành công quá `CodSlaDays + 2 ngày` chưa về phiên tiền mặt → tự động tạo `ReconException (MissingCOD)` đẩy vào danh sách khiếu nại NVC.
9. **R09 — Cảnh báo Hóa đơn >= 5 Triệu Chưa Thanh toán Qua NH (Ngày 15 Hàng tháng):** Tự động tổng hợp toàn bộ hóa đơn đầu vào ≥ `5.000.000đ` chưa khớp giao dịch ngân hàng 112 gửi Kế toán thuế trước hạn kê khai ngày 20.
10. **R10 — Khóa Kỳ Kế toán Nghiêm ngặt (Hard-Lock Guard):** Khi `FiscalPeriod.Status == HardClosed`, tầng Service từ chối mọi thao tác tạo/đảo bút toán có `EntryDate` thuộc kỳ đã khóa, buộc hạch toán vào ngày mở sổ hiện hành.

---

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Quy định Pháp luật VN 2026 | Tác động Nghiệp vụ Trực tiếp | Giải pháp Kiểm soát trong `MiniReconcile` |
|---|---|---|
| **Thông tư 200/2014/TT-BTC & TT 133/2016/TT-BTC** | Chuẩn mực hệ thống TK `112, 131, 1388, 331, 3388, 641, 642, 2293`; cấm tẩy xóa chứng từ đã ghi sổ. | Thực thi bất biến dữ liệu sau đối soát; mọi điều chỉnh bắt buộc dùng `ReversalEntry` có tham chiếu gốc; mapping TK kế toán rõ ràng theo từng lý do lệch. |
| **Thông tư 48/2019/TT-BTC** | Trích lập dự phòng nợ phải thu khó đòi theo 4 bậc thời gian quá hạn (`30%`, `50%`, `70%`, `100%`) và **yêu cầu có Biên bản đối chiếu công nợ / chứng cứ đòi nợ hợp lệ**. | Báo cáo **BC-02** tự động tính số dự phòng theo tuổi từng hóa đơn; lưu trữ vĩnh viễn lịch sử gửi nhắc nợ, xác nhận OTP và file PDF Biên bản đối chiếu công nợ làm hồ sơ thuế. |
| **Luật Thuế GTGT 48/2024/QH15 & NĐ 181/2025/NĐ-CP** | Bắt buộc có **chứng từ thanh toán không dùng tiền mặt** đối với hóa đơn mua hàng hóa/dịch vụ từ **5 triệu đồng** trở lên để được khấu trừ thuế GTGT đầu vào. | Báo cáo **BC-07** đối soát 1:1 giữa `LedgerEntry` (AP, có `EInvoiceKey`, `Amount >= 5tr`) và `BankStatementLine` (TK 112); gắn cờ đỏ ngăn mất quyền khấu trừ VAT. |
| **NĐ 123/2020/NĐ-CP, TT 78/2021/TT-BTC & NĐ 70/2025/NĐ-CP** | Quản lý hóa đơn điện tử điều chỉnh, thay thế, hóa đơn máy tính tiền; đồng bộ số hóa đơn chính xác với công nợ thực tế. | Lưu `EInvoiceKey`, `EInvoiceStatus` trên `LedgerEntry`; nhận webhook từ `QinvoiceLite` để tự động gợi ý bút toán điều chỉnh khi HĐĐT thay đổi giá trị. |
| **Nghị định 117/2025/NĐ-CP** | Sàn TMĐT có chức năng thanh toán khấu trừ, nộp thay thuế GTGT & TNCN đối với giao dịch trên sàn. | Schema `MarketplaceSettlements` tách bạch cột `WithheldVatAmount` và `WithheldPitAmount` khỏi `PlatformFee`, đảm bảo số liệu đối chiếu doanh thu và nghĩa vụ thuế không bị trộn lẫn. |
| **Kiểm toán Hệ thống & An toàn Dữ liệu** | Ngăn chặn truy cập trái phép, gian lận sửa số dư và lộ khóa tích hợp. | `AuditLogs` bất biến (Old/New JSON + User + IP + `CorrelationId`); che `ApiKey` trên UI; toàn bộ endpoint áp dụng `[Authorize]` + `OrgId` từ JWT. |

---

## Phần 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA Pages — Wave 1 / 2 / 3)

### 6.1 Chuẩn hóa Hạ tầng .NET 8 & Pure React SPA (Chống OOM Render Free 512MB)
- **Loại bỏ hoàn toàn Razor MVC:** Xóa thư mục `Views/` (11 `.cshtml`), xóa 5 controller legacy trong `Controllers/Controllers.cs`, gỡ package `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniReconcile.csproj`. Toàn bộ route frontend do React Router (`clientapp/`) xử lý qua `wwwroot/index.html`.
- **Thay thế `QuestPDF` bằng `PdfSharpCore`:** Chuyển toàn bộ bộ xuất PDF trong `Services/ReconExportService.cs` sang **`PdfSharpCore`** (100% managed C#, 0 MB native Skia memory) kết hợp font `DejaVu Sans` (`fonts-dejavu-core` trong `Dockerfile`), giữ nguyên bảng đối chiếu tiếng Việt sắc nét và khung ký tên hai bên.
- **Tối ưu bộ nhớ Container (`Dockerfile`):** Bổ sung biến môi trường chuẩn:
  `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
- **Loại bỏ Full-Table Load:** Thay thế pattern tải 100% bảng `Partners` & `Ledger` vào RAM bằng truy vấn SQL tổng hợp + phân trang server-side (`Skip/Take`) + bảng `PartnerBalanceSnapshots` cập nhật bất biến theo giao dịch.

---

### 6.2 DB Schema Delta (`minirec` PostgreSQL / EF Core 8)

#### A. Mở rộng 4 Bảng Hiện có
1. **`Orgs`:** `+ Code (text), TaxCode (text), Address (text), Phone (text), Email (text), LegalRepName (text), ChiefAccountantName (text), AccountingStandard (smallint), BaseCurrency (varchar(3)), IsActive (bool)`.
2. **`Partners`:** `+ PartnerType (smallint), TaxCode (text), Address (text), AccountManagerName (text), PaymentTermId (int FK), CreditLimit (numeric(18,2)), MaxOverdueDays (int), OpeningAP (numeric(18,2)), BankAccountNo (text), BankBin (text), Status (smallint), UpdatedAt (timestamp)`.
3. **`Ledger`:** `+ AccountSide (smallint AR/AP), SourceChannel (smallint), ExternalRefId (text), OrderCode (text), TrackingNo (text), EInvoiceKey (text), GrossAmount (numeric(18,2)), FeeAmount (numeric(18,2)), WithheldTaxAmount (numeric(18,2)), RemainingAmount (numeric(18,2)), GlAccountCode (varchar(10)), MatchStatus (smallint), MatchGroupId (bigint FK), IsReversal (bool), ReversalOfEntryId (int FK), FiscalPeriodId (int FK), CreatedBy (text), ApprovedBy (text), ApprovedAt (timestamp)`. *(Tạo Unique Filtered Index trên `(OrgId, SourceChannel, ExternalRefId)` khi `ExternalRefId IS NOT NULL`).*
4. **`Statements`:** `+ ReconType (smallint), RevisionNo (int), TotalMatchedAmount (numeric(18,2)), TotalVarianceAmount (numeric(18,2)), ExceptionCount (int), CreatedBy (text), ApprovedBy (text), ApprovedAt (timestamp), SentAt (timestamp), ConfirmDueAt (timestamp), ConfirmedByIp (text), ClosedBy (text), ClosedAt (timestamp)`.

#### B. Thêm mới 16 Bảng Doanh nghiệp
- **Nhóm Ngân hàng 112:**
  1. `BankAccounts` (`Id, OrgId, Code, AccountName, BankBin, BankName, AccountNumber, AccountType, Currency, OpeningBalance, LastStatementBalance, LastStatementDate, GlAccountCode, CsvTemplateCode, VietQrEnabled, IsActive`)
  2. `BankStatementBatches` (`Id, OrgId, BankAccountId FK, FileName, FileHashSha256, FromDate, ToDate, OpeningBalance, ClosingBalance, TotalDebit, TotalCredit, LineCount, ImportedBy, ImportedAt`)
  3. `BankStatementLines` (`Id, OrgId, BatchId FK, BankAccountId FK, TxnDate, ValueDate, BankRefNo, Description, CounterpartyName, CounterpartyAccount, DebitAmount, CreditAmount, RunningBalance, DedupHash UNIQUE, MatchStatus, MatchGroupId FK, IsSuspense3388`)
- **Nhóm Sàn TMĐT & COD:**
  4. `MarketplaceChannels` (`Id, OrgId, ChannelCode, ShopCode, ShopName, PartnerId FK, SettlementBankId FK, PayoutCycleDays, CommissionPct, PaymentFeePct, ServiceFeePct, WithholdVatPct, WithholdPitPct, EffectiveFrom, IsActive`)
  5. `MarketplaceSettlements` (`Id, OrgId, ChannelId FK, SettlementBatchNo, OrderCode, TrackingNo, TxnDate, PayoutDate, GmvAmount, SellerVoucherAmount, CommissionFee, PaymentFee, ServiceFee, PiShipFee, WithheldVatAmount, WithheldPitAmount, NetPayoutAmount, BankLineId FK, MatchStatus, ExceptionId FK`)
  6. `ShippingCarriers` (`Id, OrgId, CarrierCode, CarrierName, PartnerId FK, SettlementBankId FK, CodCycleType, CodSlaDays, CodFeePct, MinCodFee, ReturnFeePct, IsActive`)
  7. `CodShipments` (`Id, OrgId, CarrierId FK, TrackingNo INDEX, OrderCode, ShippedDate, DeliveredDate, CodStatus, ExpectedCodAmount, CollectedCodAmount, ShippingFee, CodFee, ReturnFee, NetCodAmount, RemittanceBatchNo, RemittedDate, BankLineId FK, MatchStatus`)
- **Nhóm Động cơ Khớp lệnh, Điều khoản & Ngoại lệ:**
  8. `PaymentTerms` (`Id, OrgId, Code, Name, NetDays, GraceDays, EarlyPayDiscountPct, LatePenaltyAnnualPct, AgingProvisionRuleJson, IsDefault, IsActive`)
  9. `MatchingRules` (`Id, OrgId, Priority, Name, ReconScope, MatchType, RefRegexPattern, DateWindowDays, ToleranceAmount, TolerancePct, AutoPostReasonId FK, RequireCheckerApproval, IsActive`)
  10. `MatchGroups` + `MatchGroupAllocations` (`Id, OrgId, GroupNo, ReconScope, MatchMethod, MatchedAmount, VarianceAmount, VarianceReasonId FK, Status, CreatedBy, ApprovedBy, CreatedAt` + bảng nối phân bổ tiền 1-N / N-1 tới từng `LedgerEntry`, `BankStatementLine`, `MarketplaceSettlement`, `CodShipment`)
  11. `VarianceReasonCodes` (`Id, OrgId, Code, Name, Category, DefaultGlAccount, ApprovalThresholdAmount, SlaHours, RequiresAttachment, IsActive`)
  12. `ReconExceptions` (`Id, OrgId, TicketNo, ReconScope, SourceEntityType, SourceEntityId, PartnerId FK, ReasonCodeId FK, VarianceAmount, Status, Priority, SlaDueAt, IsSlaBreached, AssignedTo, MakerId, CheckerId, ResolutionNote, AdjustmentLedgerId FK, CreatedAt, ResolvedAt`)
- **Nhóm Kế toán, Cấn trừ, Portal & Kiểm toán:**
  13. `FiscalPeriods` (`Id, OrgId, PeriodCode, FiscalYear, FromDate, ToDate, Status, LockedBy, LockedAt, UnlockReason, GlMappingJson`)
  14. `NettingBatches` (`Id, OrgId, BatchNo, PartnerId FK, NettingDate, TotalOffsetAmount, Status, MakerId, CheckerId, ApprovedAt`)
  15. `PartnerPortalTokens` (`Id, OrgId, StatementId FK, PartnerId FK, TokenHash, OtpHash, ExpiresAt, ViewedAt, ConfirmedAt, ClientIp`)
  16. `AuditLogs` (`Id bigint, OrgId, EntityName, RecordId, Action, OldValuesJson, NewValuesJson, ActorUserId, ActorRole, IpAddress, CorrelationId, CreatedAt`)

---

### 6.3 API Endpoints Delta (`/api/v1/*`)

Tất cả endpoint `GET` danh sách đều trả về Pagination Envelope thống nhất:
`{ "items": [...], "totalCount": 128, "page": 1, "pageSize": 25, "totalPages": 6 }` (hỗ trợ `pageSize` ∈ `{15, 25, 50}`).

- **Master Data CRUD (bảo vệ `[Authorize]` + Role):**
  - `GET/POST/PUT/DELETE`: `/api/v1/partners`, `/api/v1/bank-accounts`, `/api/v1/marketplace-channels`, `/api/v1/shipping-carriers`, `/api/v1/payment-terms`, `/api/v1/matching-rules`, `/api/v1/variance-reasons`, `/api/v1/fiscal-periods`, `/api/v1/orgs`.
  - Bổ sung: `POST /api/v1/partners/{id}/credit-status`, `POST /api/v1/orgs/{id}/rotate-key`, `POST /api/v1/fiscal-periods/{id}/close`, `POST /api/v1/matching-rules/{id}/dry-run`.
- **Ledger, Reversal, Netting & Credit Control:**
  - `GET /api/v1/ledger` (lọc theo đối tác, kênh, trạng thái khớp, khoảng ngày, có phân trang)
  - `POST /api/v1/partners/{id}/entries`, `POST /api/v1/ledger/{id}/reverse` (tạo bút toán đảo + Maker-Checker)
  - `GET/POST /api/v1/netting-batches`, `POST /api/v1/netting-batches/{id}/approve`
  - `POST /api/v1/credit-check` (tích hợp cho `MiniDMS`/`MiniSales`)
- **3-Way Import & Matching Engine:**
  - `POST /api/v1/bank-statements/import`, `GET /api/v1/bank-statements/lines`
  - `POST /api/v1/marketplace/import`, `GET /api/v1/marketplace/settlements`
  - `POST /api/v1/cod/import`, `GET /api/v1/cod/shipments`
  - `POST /api/v1/reconcile/auto-match`, `POST /api/v1/reconcile/manual-match`, `POST /api/v1/reconcile/unmatch/{groupId}`
- **Exceptions, Statements & Zero-Login Portal:**
  - `GET/POST /api/v1/exceptions`, `POST /api/v1/exceptions/{id}/propose-adjustment`, `POST /api/v1/exceptions/{id}/approve`, `POST /api/v1/exceptions/{id}/reject`
  - `POST /api/v1/statements/{id}/submit-approval`, `POST /api/v1/statements/{id}/approve-send`, `POST /api/v1/statements/{id}/close`
  - `GET /api/portal/statements/{token}`, `POST /api/portal/statements/{token}/request-otp`, `POST /api/portal/statements/{token}/respond`
- **Reports & Exports:**
  - `GET /api/v1/reports/aging-tt48`, `GET /api/v1/reports/bank-recon`, `GET /api/v1/reports/marketplace-waterfall`, `GET /api/v1/reports/cod-audit`, `GET /api/v1/reports/cash-forecast`, `GET /api/v1/reports/vat-compliance`, `GET /api/v1/audit-logs`
  - `GET /api/v1/export/reconcile.xlsx?scope=...` và `GET /api/v1/export/reconcile.pdf?scope=...`

---

### 6.4 Kiến trúc Màn hình React SPA (`clientapp/src/`)

Thanh Sidebar phân 6 nhóm khoa học + ô lọc nhanh + Nút `Xuất Excel (.xlsx)` & `In / Tải PDF` gắn cố định trên Header chính và từng màn hình:

1. **Tổng quan & Điều hành:** `/` (`DashboardPage` — Command Center 3 chiều)
2. **Đối soát 3 Chiều:**
   - `/reconcile/bank` (`BankReconPage` — Chia đôi màn hình: Sao kê NH 112 ↔ Sổ cái/Hóa đơn + Tab Tiền treo `3388`)
   - `/reconcile/marketplace` (`MarketplaceReconPage` — Thác nước phí/thuế sàn + Bắt lỗi `PiShip`)
   - `/reconcile/cod` (`CodReconPage` — Vận đơn AWB + Cảnh báo đơn treo COD)
   - `/reconcile/exceptions` (`ExceptionsPage` — Trung tâm ticket ngoại lệ + Duyệt Maker-Checker)
3. **Công nợ AR/AP & Thu hồi:**
   - `/aging` (`AgingPage` — Thay thế Razor `/Aging`, tích hợp bảng dự phòng TT48)
   - `/statements` (`StatementsPage` — Bảng đối soát phân trang `15/25/50` + Drawer 8 bước + Gửi OTP)
   - `/ar/netting` (`NettingPage` — Cấn trừ 2 chiều 131 ↔ 331)
   - `/portal/:token` (`PartnerPortalPage` — Cổng xác nhận công nợ OTP cho đối tác)
4. **Danh mục Master Data:** 9 route `/masters/partners`, `/masters/bank-accounts`, `/masters/marketplace-channels`, `/masters/shipping-carriers`, `/masters/payment-terms`, `/masters/matching-rules`, `/masters/variance-reasons`, `/masters/fiscal-periods`, `/masters/organizations` (thay thế hoàn toàn Razor `/Org`), dùng chung `<MasterDataGrid>` có phân trang `15/25/50`.
5. **Báo cáo & Tuân thủ:** `/reports` (`ReportsCenterPage` tích hợp 8 tab báo cáo `BC-01`..`BC-08`).
6. **Hệ thống & Kiểm toán:** `/system/audit` (`AuditLogsPage`) và `/system/integrations` (`IntegrationHealthPage`).

---

### 6.5 Lộ trình Thực thi 3 Wave (Executable Delivery Plan)

| Wave | Phạm vi & Mục tiêu | Tiêu chí Nghiệm thu Bắt buộc (Definition of Done) |
|---|---|---|
| **Wave 1: Thanh lý Legacy, Bảo mật, Pure React SPA & Chống OOM** | • Gỡ sạch 11 `.cshtml` và 5 MVC Controllers thừa.<br>• Chuyển `ReconExportService` sang **`PdfSharpCore`** + thêm biến GC vào `Dockerfile`.<br>• Gắn `[Authorize]` + RBAC + `OrgId` từ JWT trên toàn bộ API; khóa `/api/partner-balance`.<br>• Đưa `/aging` & `/masters/organizations` lên React SPA; chuẩn hóa phân trang DB-side `15/25/50`.<br>• Nâng cấp `Partners` (M1) full cột + Edit/CreditHold; thêm `Void/Reversal` bút toán + `FiscalPeriods` (M8) + `AuditLogs`. | • `0` file `.cshtml` tồn tại trong repo.<br>• `dotnet build -c Release -p:LangVersion=12.0` & `dotnet test` đạt 100% PASS.<br>• File PDF xuất bằng `PdfSharpCore` hiển thị chuẩn dấu tiếng Việt `DejaVu Sans` trên Linux.<br>• Headless Chrome `1440×900`: `0` tràn ngang, `0` console/HTTP error. |
| **Wave 2: Động cơ Đối soát 3 Chiều (Bank + Sàn TMĐT + COD) & Ngoại lệ** | • Bổ sung schema & Master Data (`BankAccounts`, `MarketplaceChannels`, `ShippingCarriers`, `MatchingRules`, `VarianceReasonCodes`).<br>• Xây Parser nạp sao kê NH VN (VCB/TCB/ACB/MB), báo cáo Shopee/TikTok, file COD GHN/GHTK có SHA-256 dedupe.<br>• Xây Auto-Matching Engine 3 tầng + Tolerance write-off + Split-view UI.<br>• Triển khai `ReconExceptions` + Maker-Checker + Cổng xác nhận OTP (`PartnerPortalPage`). | • Import trùng file sao kê bị chặn 100%.<br>• Auto-match khớp tự động 1-1, 1-N và tạo ticket khi lệch vượt dung sai.<br>• Không thể tự duyệt (`MakerId != CheckerId`) ở mọi endpoint điều chỉnh.<br>• Đối tác xác nhận qua OTP ghi nhận đúng IP/timestamp và khóa bút toán. |
| **Wave 3: BI Chuyên sâu, Pháp lý VN 2026 & Tự động hóa Hệ sinh thái** | • Hoàn thành 8 Báo cáo BI (`BC-01`..`BC-08`), trọng tâm **Dự phòng TT48**, **Thác nước NĐ117**, **Thuế GTGT ≥5tr NĐ181**, **Cash Forecast 90 ngày**.<br>• Triển khai `NettingBatches` (131 ↔ 331) & API `POST /api/v1/credit-check`.<br>• Chạy `BackgroundService` thực thi 10 Automation Rules (nhắc nợ T-3/T+30, cảnh báo 3388 quá 48h, cảnh báo VAT ngày 15).<br>• Webhook 2 chiều chuẩn `Idempotency-Key` với `MiniDMS`, `MiniSales`, `DropshipOpsVN`, `QinvoiceLite`, `MiniPay`. | • Báo cáo TT48 khớp công thức `30%/50%/70%/100%` qua unit test.<br>• Báo cáo Bank Recon `|A + B - C - D - E| = 0đ`.<br>• Toàn bộ nút `Xuất Excel (.xlsx)` & `In / Tải PDF` trên 8 báo cáo & 9 Master trả binary `200 OK` (`PK` / `%PDF-`) không tăng RSS quá ngưỡng 512MB khi gọi liên tiếp. |
