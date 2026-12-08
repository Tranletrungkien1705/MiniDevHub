# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ ENTERPRISE — MINISALES (2026)

> **Phạm vi**: Khảo sát thực địa mã nguồn thực tế & Thiết kế kiến trúc chuẩn Enterprise SaaS Việt Nam 2026 cho hệ thống **MiniSales** — Quản lý Bán hàng Đa kênh Omnichannel (Showroom B2C, Website, TikTok Shop, Shopee), Hợp đồng Lô B2B/Fleet, Đặt hàng Đại lý B2B (Wholesale), Thanh toán, Giao nhận & Hóa đơn Điện tử TT78 2.1.0.  
> **Chuẩn đối chiếu**: SAP S/4HANA SD, Odoo Sales & Fleet, MISA AMIS CRM/Kế toán, KiotViet/Sapo Omnichannel, DMS Enterprise chuẩn Việt Nam 2026.  
> **Kiến trúc kỹ thuật đích**: **100% Pure React SPA** (`clientapp/` — Vite + React + TypeScript) biên dịch ra `wwwroot/` + **.NET 8 Minimal API & EF Core** (PostgreSQL Neon / SQLite) + **`ClosedXML`** (`.xlsx`) + **`PdfSharpCore`** (`.pdf` thuần managed cho Render 512MB) + **XML TT78 2.1.0 / XAdES-BES / Hilo CQT**.

---

## MỤC LỤC
1. [Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Tự động hóa & Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API, React SPA — Wave 1/2/3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-db-schema-delta-api-react-spa--wave-123)

---

## Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ

### 1.1. Kiểm kê chính xác cấu trúc mã nguồn hiện tại

Qua kiểm tra trực tiếp từng tệp trong dự án `MiniSales` (`Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/Seeder.cs`, `Data/TenantContext.cs`, `Data/DbUtil.cs`, `Program.cs`, `Services/*.cs`, `wwwroot/index.html`, `MiniSales.Tests/*.cs`, `MiniSales.csproj`, `Dockerfile`), quy mô thực tế của hệ thống như sau:

| Thành phần | Số lượng đo đếm | Chi tiết cụ thể trong mã nguồn |
|---|---:|---|
| **Entities (Bảng CSDL)** | **9** | `Org`, `SalesOrder`, `Payment`, `DeliveryOrder`, `DealerOrder`, `DealerOrderItem`, `SalesLead`, `Quotation`, `SalesInvoice` (`Models/Entities.cs`) |
| **Enums Trạng thái/Loại** | **7** | `SalesStatus`, `DeliveryOrderStatus`, `DealerOrderType`, `DealerOrderStatus`, `LeadStatus`, `QuotationStatus`, `InvoiceStatus` |
| **Services Nghiệp vụ** | **4** (+1 hạ tầng) | `SalesService` (333 dòng), `DeliveryOrderService` (296 dòng), `DealerOrderService` (375 dòng), `ExportService` (960 dòng) + `FleetObs` (`RedisCache`, `CorrelationMiddleware`) |
| **Minimal API Endpoints** | **44** | Chi tiết từng nhóm trong `Program.cs` (liệt kê ở bảng 1.1b dưới đây) |
| **Màn hình UI Chính** | **7** | Toàn bộ nằm trong **1 file HTML/JS thuần** `wwwroot/index.html` (859 dòng, `79,915` bytes): `dashboard`, `leads`, `quotations`, `orders`, `invoices`, `deliveryOrders`, `dealerOrders` (+ Login modal, Session/API-Key modal, `Ctrl+K` Palette) |
| **Thư mục React SPA (`clientapp/`)** | **0** | **Chưa tồn tại** — 100% UI hiện tại là Vanilla HTML/JS tĩnh |
| **Màn hình Master Data** | **0** | Chưa có bất kỳ màn hình danh mục chuẩn nào (Khách hàng, Đại lý, Xe/VIN, Giá, Khuyến mãi, TVBH, Kho/Vận tải, Ngân hàng) |
| **Báo cáo Quản trị / BI** | **0** (chuyên sâu) | Chỉ có 1 endpoint `/api/stats` trả về bộ đếm đơn giản & 2 biểu đồ cơ bản trên `dashboard` |
| **Dữ liệu Seed (`Seeder.cs`)** | **123 bản ghi** | 1 `Org`, 20 `SalesOrder`, 21 `Payment`, 18 `DeliveryOrder`, 18 `DealerOrder` (kèm dòng `DealerOrderItem`), 18 `SalesLead`, 16 `Quotation`, 10 `SalesInvoice` |
| **Unit & Integration Tests** | **14 test cases** | `SalesServiceTests.cs` (3 tests) + `ExportEndpointTests.cs` (11 test cases kiểm tra `.xlsx` & `.pdf`) |

#### Chi tiết 44 Endpoints hiện có trong `Program.cs`:
- **Auth & Hệ thống (5)**: `GET /api/whoami`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`, `GET /healthz`.
- **Hợp đồng bán lẻ & Thống kê (8)**: `POST /api/orders`, `GET /api/orders`, `GET /api/orders/{code}`, `POST /api/orders/{code}/deposit`, `POST /api/orders/{code}/pay`, `POST /api/orders/{code}/deliver`, `POST /api/orders/{code}/cancel`, `GET /api/stats`.
- **Khách hàng tiềm năng — Lead (3)**: `GET /api/leads`, `POST /api/leads`, `POST /api/leads/{code}/convert-quote`.
- **Báo giá bán xe — Quotation (5)**: `GET /api/quotations`, `POST /api/quotations`, `GET /api/quotations/{quoteNo}`, `POST /api/quotations/{quoteNo}/send`, `POST /api/quotations/{quoteNo}/convert-order`.
- **Hóa đơn GTGT (2)**: `GET /api/invoices`, `POST /api/orders/{code}/invoice`.
- **Lệnh giao xe — Delivery Order (7)**: `POST /api/delivery-orders`, `GET /api/delivery-orders`, `GET /api/delivery-orders/stats`, `GET /api/delivery-orders/{doNo}`, `POST /api/delivery-orders/{doNo}/approve`, `POST /api/delivery-orders/{doNo}/complete`, `POST /api/delivery-orders/{doNo}/cancel`.
- **Đơn đặt hàng Đại lý B2B — Dealer Order (8)**: `POST /api/dealer-orders`, `GET /api/dealer-orders`, `GET /api/dealer-orders/stats`, `GET /api/dealer-orders/{orderNo}`, `POST /api/dealer-orders/{orderNo}/approve1`, `POST /api/dealer-orders/{orderNo}/approve2`, `POST /api/dealer-orders/{orderNo}/reject`, `POST /api/dealer-orders/{orderNo}/cancel`.
- **Import & Tenant (2)**: `POST /api/import/orders`, `POST /api/orgs/register`.
- **Xuất Excel & PDF (4)**: `GET /api/v1/export/sales.xlsx`, `GET /api/v1/export/sales.pdf`, `GET /api/v1/export/orders/{id}/contract.pdf`, `GET /api/v1/export/orders/{id}/delivery.pdf`.

---

### 1.2. Đánh giá Điểm trưởng thành Nghiệp vụ (Business Maturity Score)

| Trục năng lực | Điểm (/10) | Hiện trạng thực tế đo được |
|---|---:|---|
| 1. Kiến trúc React SPA & Chuẩn UI | **1.0** | Vẫn dùng file HTML/JS thuần `wwwroot/index.html`, chưa có `clientapp/`, chưa phân trang bảng, hardcode giá trị trên nút thao tác |
| 2. Độ phủ Master Data & Khóa ngoại | **0.5** | Không có màn hình Master; toàn bộ Khách, Đại lý, Xe, Màu, TVBH, Vận tải lưu text tự do |
| 3. Độ sâu Máy trạng thái & Ngoại lệ | **4.0** | Có khung Lead → Quote → Order → DO → Invoice và Duyệt 2 cấp Đại lý, nhưng còn trạng thái chết, có cửa sau Deliver, thiếu Hoàn cọc/Đảo bút toán |
| 4. Kế toán, Thuế & Hóa đơn TT78 | **2.5** | Chia cứng VAT 10% (`1.1m`), sinh số ngẫu nhiên, thiếu XML TT78 2.1.0, thiếu XAdES-BES/Hilo, thiếu Điều chỉnh/Thay thế theo NĐ 70/2025 |
| 5. Omnichannel & B2B Đa dòng | **2.0** | Hợp đồng chỉ có 1 xe/1 VIN nên không xử lý được lô B2B nhiều xe hay giỏ Omnichannel nhiều SKU; mới chỉ có label trong Seeder |
| 6. Phân quyền RBAC & Bảo mật Tenant | **1.5** | Hoàn toàn không có phân quyền Role/SoD; lỗ hổng IDOR đổi `X-Api-Key` tùy ý; `/api/orgs/register` không yêu cầu đăng nhập |
| 7. Báo cáo Quản trị & BI Analytics | **2.0** | Chỉ có `/api/stats` sơ khai và thậm chí tính `byModel` gộp cả đơn `Cancelled` & `Draft` làm sai lệch doanh số |
| 8. Tích hợp Hệ sinh thái & Hạ tầng | **4.5** | Đã có SSO, Serilog, Postgres/SQLite, ClosedXML; nhưng dùng `QuestPDF` (SkiaSharp tốn RAM Render 512MB), Redis `ICache` bỏ không, cô lập với các mini-app khác |
| **TỔNG ĐIỂM TRƯỞNG THÀNH** | **3.2 / 10** | **Mức Prototype / Demo luồng chính — chưa đủ chuẩn vận hành Enterprise thực chiến** |

---

### 1.3. Chẩn đoán tàn khốc các khuyết tật nghiệp vụ & kỹ thuật trọng yếu

1. **Lỗi tính toán tài chính nghiêm trọng ở `DealerOrderService.Approve2Async` (`Services/DealerOrderService.cs`, dòng 295–307)**:
   - Khi duyệt cấp 1 (`Approve1Async`), người duyệt có thể cắt giảm số lượng thực duyệt (`ApprovedQuantity < RequestedQuantity`), nhưng hệ thống **không tính lại `DealerOrderItem.TotalAmount`**.
   - Khi duyệt cấp 2 (`Approve2Async`), service tính tổng mới từ `ApprovedQuantity * UnitPrice` để trả về JSON, **nhưng hoàn toàn quên gán lại `item.TotalQuantity` và `item.TotalAmount` trước khi `SaveChangesAsync()`**. Hậu quả: Số liệu lưu trong DB và xuất ra Excel bị sai lệch hàng tỷ đồng so với thực tế đã duyệt.
2. **Tồn tại "cửa sau" phá vỡ quy trình xuất kho (`SalesService.DeliverAsync`, dòng 113–121)**:
   - Hệ thống đã xây dựng quy trình `DeliveryOrder` (`Pending` → `Approved` → `Delivered` ở `DeliveryOrderService.cs`), nhưng vẫn giữ nguyên endpoint `POST /api/orders/{code}/deliver` cho phép đánh dấu `SalesOrder.Status = Delivered` trực tiếp mà không cần Lệnh xuất kho, không kiểm tra PDI, không có biên bản bàn giao.
3. **Thao tác UI gán cứng dữ liệu giả (`wwwroot/index.html`)**:
   - Dòng 752: Nút **Xuất hóa đơn GTGT** gửi thẳng `{ taxCode: '0109988776', address: 'Hà Nội' }` cố định cho mọi khách hàng!
   - Dòng 786, 787, 817: Các nút **Hoàn tất bàn giao**, **Hủy lệnh giao xe**, **Từ chối đơn đại lý** gửi cứng chuỗi `"Đã bàn giao đủ 2 chìa và hồ sơ"`, `"Điều chỉnh lịch giao"`, `"Vượt hạn mức phân bổ tháng"` mà không cho nhập nội dung thực tế.
4. **Hàng loạt trạng thái "chết" & Guard bị bỏ quên**:
   - `LeadStatus.Contacted` và `LeadStatus.Lost` không có endpoint nào chuyển tới; `ConvertLeadToQuoteAsync` không chặn Lead đã `Converted`/`Lost`.
   - `QuotationStatus.Accepted` và `QuotationStatus.Expired` không có API hoặc Job tự động chuyển; `ConvertQuotationToOrderAsync` cho phép chốt thẳng báo giá ở trạng thái `Draft` hoặc đã quá hạn `ValidUntil`.
   - `InvoiceStatus.Cancelled` có khai báo trong enum nhưng không có bất kỳ endpoint hủy/điều chỉnh/thay thế nào.
5. **Sai phạm chuẩn Thuế & Hóa đơn điện tử (`SalesService.IssueInvoiceAsync`, dòng 320)**:
   - Thuế VAT bị **hardcode chia `1.1m` (10%)**, không hỗ trợ mức thuế **8%** theo Nghị quyết giảm thuế GTGT 2025–2026 hay 0%/KCT.
   - Mã hóa đơn sinh ngẫu nhiên `HD + yyMMddHHmmss + Random(10, 99)` thay vì dải số liên tục theo Ký hiệu mẫu số; thiếu hoàn toàn XML TT78 2.1.0, chữ ký số XAdES-BES và kết nối Hilo CQT.
6. **Không hỗ trợ đa dòng (Multi-line) & Không khóa trùng VIN**:
   - `SalesOrder` và `Quotation` chỉ chứa 1 thuộc tính `Model` + 1 `Vin` dạng scalar, không thể lập hợp đồng bán lô xe cho doanh nghiệp (`B2B Fleet`) hay đơn hàng nhiều sản phẩm (`Omnichannel`).
   - Không có kiểm tra duy nhất VIN đang hiệu lực: cùng một `Vin` có thể gán cho nhiều `SalesOrder` song song.
7. **Không có luồng Hoàn cọc / Hủy có đối ứng tài chính**:
   - `SalesService.CancelAsync` cho phép hủy hợp đồng đã ở trạng thái `Deposited` hoặc `Paid` nhưng chỉ đổi cờ `Status = Cancelled`, để lại khoản tiền `Paid > 0` treo trên đơn đã hủy mà không tạo `Phiếu chi hoàn tiền / Phạt hủy cọc`, không tự động hủy `DeliveryOrder` đang chờ, không nhả số khung VIN.
8. **Lỗ hổng Bảo mật Đa Tenant & RBAC**:
   - `POST /api/orgs/register` (`Program.cs`, dòng 436) mở công khai `.AllowAnonymous()`, cho phép tạo Org tự do.
   - Middleware Tenant (`Program.cs`, dòng 176–188) tin tưởng tuyệt đối header `X-Api-Key` / cookie `org_key` mà không xác minh JWT user có thuộc `OrgId` đó hay không (rủi ro IDOR xuyên tenant).
   - Toàn bộ 44 API chỉ kiểm tra `.RequireAuthorization()`, không kiểm tra vai trò (`Role`/SoD).
9. **Báo cáo sai số liệu & Nguy cơ OOM / Lỗi đồng thời**:
   - `SalesService.StatsAsync` (dòng 136) tính `byModel` trên toàn bộ đơn hàng **bao gồm cả đơn `Cancelled` và `Draft`**, làm phồng doanh số theo dòng xe.
   - Sinh mã `DO` và `ORD` bằng `DateTime.Now.ToString("yyMMddHHmmss")` không có sequence hậu tố → lỗi `UNIQUE constraint` nếu 2 request tạo trong cùng 1 giây; `PayAsync` thiếu transaction lock/concurrency token.
   - `ExportService.cs` dùng `QuestPDF` (native SkiaSharp) dễ gây OOM trên Render Free 512MB khi in PDF liên tiếp, và `Dockerfile` chưa thiết lập giới hạn bộ nhớ GC.

---

## Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Business Flow)

```mermaid
flowchart TD
    %% NHÁNH TIẾP NHẬN ĐA KÊNH & BÁO GIÁ
    SRC["Nguồn Đa kênh: Showroom / Web / TikTok / Shopee / B2B"] --> LD1["Tiếp nhận Lead (New) & Chống trùng SĐT 30 ngày"]
    LD1 -->|"SLA <= 15p (Online) / 2h (Showroom)"| LD2["Liên hệ & Lái thử (Contacted -> Qualified)"]
    LD2 -->|"Khách không mua"| LDX["Đóng Lead (Lost + Mã lý do chuẩn)"]
    LD2 -->|"Lập Báo giá đa dòng + Phí lăn bánh + Trade-in"| QT1["Báo giá (Draft)"]
    QT1 -->|"Chiết khấu vượt ngưỡng TVBH"| QT2{"Phê duyệt Giá / CTKM?"}
    QT2 -->|"Từ chối"| QT1
    QT2 -->|"Đạt chuẩn / Đã duyệt"| QT3["Gửi Khách hàng (Sent) — Khóa hiệu lực ValidUntil"]
    QT3 -->|"Quá hạn ValidUntil"| QTX["Job nền tự động Hết hạn (Expired)"]
    QT3 -->|"Khách xác nhận đồng ý (Accepted)"| ORD1["Lập Hợp đồng Đa kênh / Lô B2B (Draft)"]

    %% NHÁNH HỢP ĐỒNG, GIỮ VIN & THU CHI
    ORD1 -->|"Kiểm tra Giá sàn & Chính sách"| ORD2{"Duyệt Hợp đồng?"}
    ORD2 -->|"Đạt / Đã duyệt"| ORD3["Ký HĐMB & Giữ số khung VIN (Signed / VinReserved 72h)"]
    ORD3 -->|"Quá 72h không cọc"| EX_VIN["Auto nhả VIN về Kho (Available)"]
    ORD3 -->|"Thu cọc qua VietQR/MiniPay hoặc Kế toán duyệt"| PAY1["Đã đặt cọc (Deposited)"]
    PAY1 -->|"Khách vay trả góp Ngân hàng"| PAY2["Theo dõi Hồ sơ Vay (BankPending -> GuaranteeApproved)"]
    PAY1 -->|"Thu đủ 100% hoặc Có Thư bảo lãnh NH duyệt"| PAY3["Đủ điều kiện Xuất & Thuế (Paid / Guaranteed)"]
    PAY2 -->|"Ngân hàng giải ngân"| PAY3
    PAY1 -->|"Khách hủy sau khi đã nộp tiền"| EX_REF["Thanh lý HĐ: Tính phạt -> Phiếu chi Hoàn cọc -> Nhả VIN -> Cancelled"]

    %% NHÁNH XUẤT KHO, HÓA ĐƠN TT78 & GIAO NHẬN
    PAY3 --> DO1["Lập Lệnh giao xe DO (Pending) & Kiểm tra PDI"]
    PAY3 --> INV1["Sinh XML HĐĐT TT78 2.1.0 + Ký XAdES-BES"]
    INV1 -->|"Kiểm định 12 tiêu chí & Đẩy Hilo"| INV2["HĐĐT Đã cấp mã CQT (Issued)"]
    INV2 -->|"Phát hiện sai sót sau phát hành"| INVX["Điều chỉnh / Thay thế / Hủy + Biên bản (NĐ 70/2025)"]
    DO1 -->|"Kho / Điều vận duyệt"| DO2["Đã duyệt xuất kho (Approved)"]
    DO2 -->|"Xuất bãi / Bàn giao 3PL"| DO3["Đang vận chuyển (InTransit)"]
    DO3 -->|"Biên bản bàn giao E-Sign + ODO + Ảnh"| DO4["Hoàn tất giao xe (Delivered) -> Đồng bộ HĐ Completed"]
    DO3 -->|"Khách từ chối nhận / Hoàn COD"| EX_RET["Giao thất bại -> Nhập hoàn kho VIN -> Điều chỉnh giảm HĐĐT"]

    %% NHÁNH ĐẶT HÀNG ĐẠI LÝ B2B (WHOLESALE)
    DLR1["Đại lý lập Đơn Đặt xe Plan / Unplan (Draft -> Submitted)"] --> DLR2{"Kiểm tra Hạn mức Công nợ & Ký quỹ"}
    DLR2 -->|"Vượt hạn mức"| DLR_H["Tạm giữ Tín dụng (CreditHold) — Chờ GĐTC hoặc Nộp ký quỹ"]
    DLR2 -->|"Đủ hạn mức"| DLR3["Duyệt Cấp 1 (Approved1): Điều phối SL từng Model/Màu & Tính lại Tổng"]
    DLR3 -->|"Không đủ nguồn cung"| DLRX["Từ chối (Rejected + Lý do bắt buộc)"]
    DLR3 -->|"Ban GĐ / Kế hoạch chốt"| DLR4["Duyệt Cấp 2 (Approved2): Cập nhật DB & Trừ Hạn mức"]
    DLR4 --> DLR5["Phân bổ Lô VIN Xuất xưởng -> Xuất HĐĐT Bán buôn -> Giao xe Đại lý"]
```

---

### 2.2. Đặc tả 7 Máy trạng thái Chuẩn Enterprise (State Machines)

#### 1. Khách hàng Tiềm năng (`SalesLead`)
- **Các trạng thái**: `New` → `Contacted` → `TestDriveScheduled` → `Qualified` → `Quoted` → `Converted` | `Lost` | `DuplicateMerged`.
- **Guard & Quy tắc**:
  - Tạo mới bắt buộc kiểm tra trùng `Phone` trong vòng 30 ngày cùng `OrgId`: nếu trùng đang mở → gợi ý gộp vào Lead gốc (`DuplicateMerged`) tránh hai TVBH tranh giành cùng khách.
  - Chuyển sang `Lost` bắt buộc chọn `LostReasonCode` (`PRICE_HIGH`, `COMPETITOR`, `FINANCE_FAIL`, `OUT_OF_STOCK`, `NO_RESPONSE`, `POSTPONED`).
  - Không cho phép `ConvertLeadToQuote` nếu trạng thái là `Converted`, `Lost`, hoặc `DuplicateMerged`.

#### 2. Báo giá Bán xe (`Quotation`)
- **Các trạng thái**: `Draft` → `PendingApproval` → `Approved` → `Sent` → `CustomerAccepted` → `Converted` | `Rejected` | `Expired`.
- **Guard & Quy tắc**:
  - Hỗ trợ **nhiều dòng xe & phụ kiện (`QuotationItems`)** kèm bảng tính dự toán **Chi phí lăn bánh** (Lệ phí trước bạ theo tỉnh, Biển số, Đăng kiểm, BH TNDS, BH vật chất, Phí đường bộ) và **Khấu trừ Thu cũ đổi mới (Trade-in)**.
  - Nếu tổng giảm giá vượt ngưỡng cho phép của TVBH (`MaxRepDiscountAmt`) hoặc thấp hơn Giá sàn → bắt buộc qua `PendingApproval` (Trưởng phòng/Giám đốc duyệt) trước khi được `Send`.
  - **Cấm tuyệt đối** chuyển `Draft` hoặc `Expired` (`ValidUntil < Today`) thành Hợp đồng. Chỉ báo giá `Sent` hoặc `CustomerAccepted` còn hạn mới được phép `ConvertToOrder`.

#### 3. Hợp đồng Bán hàng Đa kênh (`SalesOrder` — B2C Retail / B2B Fleet / Omnichannel)
- **Các trạng thái**: `Draft` → `PendingApproval` → `Signed` → `Deposited` → `BankPending` → `Paid` → `ReadyToDeliver` → `Delivered` → `Completed` | `OnHold` | `CancelRequested` → `Cancelled` | `ReturnRequested` → `Returned`.
- **Guard & Quy tắc**:
  - Chứa bảng con `SalesOrderItems` để hỗ trợ **đơn Lô B2B nhiều xe** (mỗi dòng gán 1 `VinUnitId` riêng) và **đơn Omnichannel nhiều SKU** (xe + phụ kiện + gói bảo hành).
  - **Đóng cửa sau**: Xóa bỏ khả năng chuyển thẳng sang `Delivered` từ `SalesOrder` (`SalesService.DeliverAsync`); trạng thái `Delivered` chỉ được cập nhật tự động khi `DeliveryOrder` hoàn tất bàn giao thực tế.
  - Khóa duy nhất VIN: tại 1 thời điểm, 1 `Vin` chỉ được gắn với tối đa 1 dòng `SalesOrderItem` có đơn không thuộc `{Cancelled, Returned}`.
  - Hoàn cọc khi Hủy: nếu `Paid > 0` khi yêu cầu hủy → chuyển `CancelRequested`, kế toán & quản lý xác nhận tiền phạt (`ForfeitFee`) và sinh `RefundVoucher` (`RefundAmount = Paid - ForfeitFee`), nhả VIN, hủy DO đang mở trước khi chốt `Cancelled`.

#### 4. Giao dịch Thu / Chi hoàn (`PaymentTransaction`)
- **Các trạng thái**: `Pending` → `Verified` → `Reconciled` | `Bounced` | `RefundPending` → `Refunded`.
- **Guard & Quy tắc**:
  - Hỗ trợ cả **Thu vào (`In`)** gồm `Deposit`, `Installment`, `BankDisbursement`, `CodSettlement` và **Chi ra (`Out_Refund`)** cho hoàn cọc/hoàn hàng.
  - Chống trùng mã chứng từ (`UNIQUE(OrgId, PaymentMethodCode, RefNo)`) và khóa `RowVersion` trên `SalesOrder` trong transaction để loại bỏ 100% rủi ro thu vượt `NetPrice`.
  - Giao dịch qua cổng `MiniPay` / VietQR tự chuyển `Verified` khi nhận webhook ký HMAC hợp lệ; giao dịch chuyển khoản tay/tiền mặt do Kế toán xác nhận (`Verified`) mới được cộng vào `SalesOrder.Paid`.

#### 5. Lệnh Xuất kho & Bàn giao (`DeliveryOrder`)
- **Các trạng thái**: `Draft` → `PendingApproval` → `Approved` → `InTransit` → `Delivered` | `DeliveryFailed` → `Rescheduled` | `Cancelled`.
- **Guard & Quy tắc**:
  - Khi tạo/duyệt DO bắt buộc kiểm tra: (a) Đủ số khung VIN cho từng dòng xe, (b) Trạng thái kiểm định `PdiStatus == Passed`, (c) `SalesOrder.Paid >= NetPrice` hoặc `HasApprovedBankGuarantee == true`.
  - Khi xác nhận `Complete` (`Delivered`): bắt buộc nhập `ActualDeliveredAt`, `OdoKm`, `KeyCount`, `HandoverNote` thực tế từ người dùng (không hardcode), ảnh/OTP E-Sign bàn giao.
  - Nếu khách từ chối nhận hoặc giao thất bại (đặc biệt đơn COD Omnichannel) → ghi nhận `DeliveryFailed`, chọn `Rescheduled` hoặc chuyển quy trình nhập hoàn kho `Returned`.

#### 6. Đơn Đặt hàng Đại lý B2B (`DealerOrder` — `Plan` & `Unplan`)
- **Các trạng thái**: `Draft` → `Submitted` → `CreditHold` / `CreditPassed` → `Approved1` → `Approved2` → `VinAllocated` → `Dispatched` → `Completed` | `Rejected` | `Cancelled`.
- **Guard & Quy tắc**:
  - Chuyển `Submitted` → `Approved1`: tự động kiểm tra `AvailableCredit = CreditLimit - CurrentReceivable - PendingApprovedOrders`. Nếu thiếu hạn mức → tự chuyển `CreditHold` (chỉ Giám đốc Tài chính có quyền `CreditOverride` kèm lý do).
  - `Approve1`: cập nhật `ApprovedQuantity` từng dòng **và tính lại ngay `DealerOrderItem.TotalAmount`, `DealerOrder.TotalQuantity`, `DealerOrder.TotalAmount` xuống DB**.
  - `Approve2`: khóa kế hoạch phân bổ, trừ hạn mức tín dụng khả dụng của Đại lý, phát hành yêu cầu gán lô VIN & xuất hóa đơn bán buôn.
  - `Reject` bắt buộc nhập lý do từ UI; cấm hủy sau khi đã `Approved2` (muốn điều chỉnh phải lập đơn trả/chuyển vùng).

#### 7. Hóa đơn Điện tử GTGT (`SalesInvoice` — Chuẩn TT78 2.1.0 & NĐ 70/2025)
- **Các trạng thái**: `Draft` → `XmlGenerated` → `SignedXAdES` → `SentToCqt` → `Issued` | `CqtRejected` | `Adjusted` | `Replaced` | `CancelledWithMinute`.
- **Guard & Quy tắc**:
  - Hỗ trợ `SalesInvoiceItems` đa dòng với thuế suất độc lập từng dòng (**0% / 5% / 8% / 10% / KCT**).
  - Sinh số hóa đơn tuần tự liên tục không đứt gãy từ `InvoiceSeries` (`RowLock` trong transaction).
  - Tự động sinh `<TgTTTBChu>` (số tiền bằng chữ tiếng Việt chuẩn xác).
  - Không cho phép xóa hóa đơn đã cấp mã CQT (`Issued`); mọi sai sót phải đi qua luồng `Adjust` (Điều chỉnh tăng/giảm), `Replace` (Thay thế), hoặc `CancelWithMinute` (Hủy kèm Biên bản điện tử thỏa thuận 2 bên).

---

### 2.3. Giao tiếp Liên ứng dụng (Cross-App Ecosystem Handoffs)

| Hệ thống liên kết | Chiều tích hợp | Nội dung & Cơ chế đồng bộ |
|---|---|---|
| **`MiniVehicle`** | Hai chiều (REST + Event) | Truy vấn danh sách VIN rảnh & tình trạng `PDI`; Gửi lệnh giữ VIN (`Reserve` khi `Signed`), nhả VIN (`Release` khi `Cancelled`/Hết hạn giữ), xuất VIN (`Sold` khi `DeliveryOrder` hoàn tất). |
| **`MiniPay`** | Hai chiều (REST + Webhook) | Sinh mã thanh toán VietQR động cho từng đợt của `SalesOrder`; Lắng nghe webhook `payment.succeeded` xác thực chữ ký HMAC để tự động ghi nhận `PaymentTransaction` và cập nhật trạng thái đơn. |
| **`QinvoiceLite` / `MiniTVAN`** | Hai chiều (REST + XML) | Truyền dữ liệu hóa đơn TT78 2.1.0 để ký số `XAdES-BES` và đẩy sang cổng `Hilo CQT`; Nhận về `XmlContent`, `CqtCode`, `LookupUrl`; Đồng bộ thông báo điều chỉnh/thay thế/hủy theo NĐ 70/2025. |
| **`MiniDMS` / `MiniShowroom`** | Hai chiều | Đồng bộ Hồ sơ Đại lý, Hạn mức tín dụng, Lịch lái thử & Lead từ Showroom; Đẩy ngược tiến độ phân bổ đơn `DealerOrder`. |
| **`MiniPricing`** | Một chiều + Redis Cache | Đồng bộ Bảng giá niêm yết, Giá sàn, Chính sách chiết khấu đại lý (`CSC`/`FLEET`) và Ngân sách Khuyến mãi. |
| **`MiniSSO`** | Xác thực & Phân quyền | Xác thực JWT Token, cung cấp danh sách `Roles` & `OrgIds` được phép truy cập cho từng tài khoản. |

---

## Section 3: Hệ thống Màn hình Master Data bắt buộc

### 3.1. Chuẩn mực thiết kế bắt buộc trên React SPA
- **Vị trí hiển thị**: Toàn bộ 10 màn hình Master đặt trực tiếp trong nhóm **`Danh mục Master`** trên Sidebar chính (hỗ trợ ô tìm kiếm lọc menu tức thì và `Ctrl+K`), không ẩn dưới tab phụ hay popup.
- **Tính năng đồng nhất qua `<MasterDataGrid />`**:
  1. Đầy đủ **100% cột nghiệp vụ thật 1:1** (không rút gọn còn 3–4 cột `Mã / Tên / Trạng thái`).
  2. **CRUD đầy đủ xuống DB** (Thêm mới, Chỉnh sửa, Khóa/Ngừng sử dụng `IsActive = false`, Xóa an toàn nếu chưa phát sinh giao dịch) với form validation chặt chẽ & Toast thông báo kết quả.
  3. **Tìm kiếm + Bộ lọc đa tiêu chí + Phân trang bắt buộc** (`15 / 25 / 50` dòng/trang, hiển thị `Trang X / Y · Tổng N bản ghi`).
  4. **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên thanh công cụ đầu mỗi màn hình Master (xuất theo bộ lọc hiện tại).

### 3.2. Đặc tả chi tiết 10 Màn hình Master Data (12 Bảng chuẩn 1:1)

#### 1. Khách hàng B2C & Tổ chức B2B (`Customers`)
- **Cột dữ liệu**: `Id`, `OrgId`, `Code (KH...)`, `CustomerType (Individual | Corporate | Government)`, `FullName`, `Phone`, `Email`, `IdentityNo (CCCD/Hộ chiếu — Masked trên lưới)`, `TaxCode (MST 10/13 số)`, `CompanyName`, `RepresentativeName`, `ProvinceCode`, `District`, `FullAddress`, `CustomerTier (Standard | Silver | Gold | VIP | Fleet)`, `CreditLimit`, `CurrentDebt`, `MarketingConsent (bool)`, `ConsentAt`, `IsActive`, `CreatedAt`, `UpdatedAt`.
- **Ràng buộc & FK**: Unique `(OrgId, Code)`, Unique có điều kiện `(OrgId, Phone)`, `(OrgId, TaxCode)`. Là FK bắt buộc của `SalesLead`, `Quotation`, `SalesOrder`, `SalesInvoice`.

#### 2. Hệ thống Đại lý, Showroom & Kênh Bán hàng (`Dealers`)
- **Cột dữ liệu**: `Id`, `OrgId`, `DealerCode (VN001, OMNI-HN, B2B-CORP...)`, `DealerName`, `ChannelType (Showroom | Web | Marketplace | B2B_Fleet)`, `Region (North | Central | South)`, `DealerTier (3S | 2S | 1S | Hub)`, `TaxCode`, `Address`, `Hotline`, `ManagerName`, `CreditLimit`, `CurrentReceivable`, `PendingOrderExposure`, `MinDepositPercent`, `BankAccountNo`, `BankName`, `IsCreditBlocked`, `CreditBlockedReason`, `IsActive`.
- **Ràng buộc & FK**: Unique `(OrgId, DealerCode)`. Là FK của `SalesLead`, `Quotation`, `SalesOrder`, `DealerOrder`, `SalesConsultants`, `Warehouses`.

#### 3. Danh mục Dòng xe & Phiên bản (`VehicleModels` & `VehicleVariants`)
- **Cột `VehicleModels`**: `Id`, `OrgId`, `ModelCode`, `ModelName`, `Segment (Sedan | SUV | MPV | Hatchback | EV | Commercial)`, `BrandOrigin`, `IsActive`.
- **Cột `VehicleVariants`**: `Id`, `OrgId`, `ModelId (FK)`, `SpecCode`, `VariantName`, `ModelYear`, `FuelType (Gasoline | Diesel | Hybrid | EV)`, `Seats`, `Transmission`, `EngineOrBatteryCapacity`, `BaseListPrice`, `FloorPrice (Giá sàn tối thiểu)`, `DefaultVatRate (8 hoặc 10)`, `DefaultRegistrationFeeRate (10–12%)`, `WarrantyMonths`, `IsActive`.
- **Ràng buộc & FK**: Unique `(OrgId, SpecCode)`. Là FK của `VehicleUnits`, `PriceListItems`, `QuotationItems`, `SalesOrderItems`, `DealerOrderItems`.

#### 4. Bảng Màu Ngoại thất & Nội thất (`VehicleColors`)
- **Cột dữ liệu**: `Id`, `OrgId`, `ColorCode`, `ColorName`, `ColorCategory (Standard | Metallic | Special | TwoTone)`, `HexCode`, `InteriorColorName`, `SurchargeAmount (Phụ thu màu đặc biệt)`, `EstimatedLeadDays`, `IsActive`.
- **Ràng buộc & FK**: Unique `(OrgId, ColorCode)`. Liên kết FK tới `VehicleUnits`, `QuotationItems`, `SalesOrderItems`, `DealerOrderItems`.

#### 5. Kho Số khung VIN & Tình trạng Xe (`VehicleUnits`)
- **Cột dữ liệu**: `Id`, `OrgId`, `Vin (17 ký tự chuẩn ISO 3779)`, `EngineNo`, `VariantId (FK)`, `ColorId (FK)`, `WarehouseId (FK)`, `ManufactureYear`, `ImportBatchNo`, `UnitStatus (InTransit | Available | Reserved | Allocated | InDelivery | Sold | Returned)`, `PdiStatus (Pending | Passed | Failed)`, `PdiCheckedAt`, `PdiInspector`, `OdoKm`, `ReservedForOrderId (FK nullable)`, `HoldExpiresAt`, `DealerAllocatedOrderId (FK nullable)`, `CostPrice (chỉ role Kế toán/Giám đốc được xem)`, `IsActive`.
- **Ràng buộc & FK**: Unique `(OrgId, Vin)`. Đồng bộ trạng thái hai chiều với `MiniVehicle`.

#### 6. Bảng giá & Chính sách Chiết khấu (`SalesPolicies` & `PriceListItems`)
- **Cột `SalesPolicies`**: `Id`, `OrgId`, `PolicyCode (CSC | STANDARD | FLEET | OMNI-B2C)`, `PolicyName`, `ChannelType`, `MinOrderQty`, `MinDepositPercent`, `PaymentTermDays`, `EffectiveFrom`, `EffectiveTo`, `Priority`, `IsActive`.
- **Cột `PriceListItems`**: `Id`, `OrgId`, `PolicyId (FK)`, `VariantId (FK)`, `RetailListPrice`, `DealerWholesalePrice`, `MaxRepDiscountAmount (Hạn mức TVBH)`, `MaxManagerDiscountAmount (Hạn mức Trưởng phòng)`, `RequireDirectorBelowPrice`, `EffectiveFrom`, `EffectiveTo`.
- **Ràng buộc & FK**: Chống trùng khoảng hiệu lực cùng cặp `(PolicyId, VariantId)`.

#### 7. Chương trình Khuyến mãi & Ưu đãi (`Promotions`)
- **Cột dữ liệu**: `Id`, `OrgId`, `PromoCode`, `PromoName`, `PromoType (CashDiscount | RegistrationSupport | AccessoryGift | InsuranceGift | EvCharging | MarketplaceVoucher)`, `DiscountType (FixedAmount | Percentage)`, `DiscountValue`, `MaxCapAmount`, `ApplicableChannelsJson`, `ApplicableVariantIdsJson`, `IsStackable`, `TotalBudget`, `UsedBudget`, `MaxRedemptions`, `UsedRedemptions`, `ValidFrom`, `ValidTo`, `IsActive`.
- **Ràng buộc & FK**: Kiểm tra không vượt `TotalBudget` và `MaxRedemptions` khi áp vào Báo giá/Hợp đồng.

#### 8. Đội ngũ Tư vấn Bán hàng & Chỉ tiêu KPI (`SalesConsultants`)
- **Cột dữ liệu**: `Id`, `OrgId`, `StaffCode`, `FullName`, `SsoEmail`, `Phone`, `DealerId (FK)`, `Title (TVBH | TeamLead | SalesManager | B2B_AM)`, `MonthlyUnitQuota`, `MonthlyRevenueQuota`, `BaseCommissionRate`, `AcceleratorBonusRate`, `MaxMonthlyDiscountPool`, `HireDate`, `IsActive`.
- **Ràng buộc & FK**: Unique `(OrgId, StaffCode)` và `(OrgId, SsoEmail)`. Gắn trực tiếp với user đăng nhập qua `MiniSSO` để phân quyền dữ liệu "của tôi" và tính hoa hồng.

#### 9. Kho bãi & Đơn vị Vận tải / 3PL (`Warehouses` & `Transporters`)
- **Cột `Warehouses`**: `Id`, `OrgId`, `WarehouseCode`, `WarehouseName`, `WarehouseType (CentralFactory | PortYard | RegionalHub | ShowroomLot)`, `DealerId (FK nullable)`, `Province`, `Address`, `CapacityUnits`, `ManagerName`, `ManagerPhone`, `IsActive`.
- **Cột `Transporters`**: `Id`, `OrgId`, `TransporterCode`, `TransporterName`, `ServiceType (CarCarrier | Flatbed | ThirdParty3PL | SelfPickup)`, `TaxCode`, `ContactPerson`, `Phone`, `DefaultPlateNos`, `BaseFeePerKm`, `SlaHoursIntraCity`, `SlaHoursInterProvince`, `IsActive`.
- **Ràng buộc & FK**: Unique theo mã trong `OrgId`; FK bắt buộc trên `VehicleUnits` và `DeliveryOrders`.

#### 10. Đối tác Ngân hàng, Phương thức Thanh toán & Dải Số Hóa đơn (`BankPartners`, `PaymentMethods`, `InvoiceSeries`)
- **Cột `BankPartners`**: `Id`, `OrgId`, `BankCode`, `BankName`, `MaxLtvPercent`, `MaxTenorMonths`, `PreferentialRate`, `SlaApprovalDays`, `ContactRmName`, `ContactRmPhone`, `IsActive`.
- **Cột `PaymentMethods`**: `Id`, `OrgId`, `MethodCode`, `MethodName`, `MethodType (Cash | BankTransfer | VietQR | MiniPay | POS | BankDisbursement | MarketplaceEscrow)`, `BankAccountNo`, `BankName`, `GatewayFeePercent`, `AutoVerifyEnabled`, `IsActive`.
- **Cột `InvoiceSeries`**: `Id`, `OrgId`, `TemplateCode (1)`, `SeriesCode (C26TAA...)`, `StartNumber`, `CurrentNumber`, `EndNumber`, `DefaultTaxRate`, `TvanProvider (Hilo | QinvoiceLite)`, `IsDefault`, `IsActive`.

---

## Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI

Mọi báo cáo đều được thiết kế dạng trang React độc lập trong nhóm **`Báo cáo & BI`**, loại bỏ hoàn toàn sai số đếm gộp đơn `Cancelled`/`Draft`, có bộ lọc kỳ/chi nhánh/kênh/model, biểu đồ tương tác, **Drill-down** tới từng dòng chứng từ gốc và nút **`Xuất Excel (.xlsx)`** + **`In / Tải PDF`** riêng cho từng báo cáo.

### 4.1. Chi tiết 8 Báo cáo Quản trị & Công thức Tính chuẩn

| STT | Báo cáo BI | KPI Cốt lõi | Công thức Toán học Chính xác | Biểu đồ & Drill-down |
|---:|---|---|---|---|
| **1** | **Điều hành Doanh thu Đa kênh (Executive Sales P&L)** | Doanh thu Thực nhận, Giá trị Đơn ký mới, Giá trị Hủy/Hoàn, Tỷ lệ Đạt chỉ tiêu (`Quota%`), Giá trị trung bình đơn (`AOV`) | $\text{NetRevenue} = \sum \text{NetPrice}\; (\text{Status} \in \{\text{Delivered}, \text{Completed}\})$<br>$\text{BookedValue} = \sum \text{NetPrice}\; (\text{Status} \notin \{\text{Draft}, \text{Cancelled}, \text{Returned}\})$<br>$\text{Quota\%} = \frac{\text{NetRevenue}}{\text{TargetRevenue}} \times 100$<br>$\text{AOV} = \frac{\text{NetRevenue}}{\text{Count(Delivered/Completed Orders)}}$ | Biểu đồ cột chồng Doanh thu theo Kênh (`Showroom / B2B / Web / TikTok / Shopee`) + Đường xu hướng ngày/tháng; Click cột lọc bảng hợp đồng. |
| **2** | **Phễu Chuyển đổi & Tốc độ Bán hàng (Funnel & Velocity)** | Tỷ lệ Lead→Quote, Quote→Order, Order→Deliver, Thời gian phản hồi Lead đầu tiên, Cycle Time trung bình, Top lý do `Lost` | $\text{L2Q\%} = \frac{\text{QuotedLeads}}{\text{TotalValidLeads}} \times 100$<br>$\text{Q2O\%} = \frac{\text{ConvertedQuotes}}{\text{SentQuotes}} \times 100$<br>$\text{AvgCycleDays} = \text{AVG}(\text{DeliveredAt} - \text{Lead.CreatedAt})$<br>$\text{LeadSlaBreach\%} = \frac{\text{Leads Contacted} > 15\text{m}}{\text{Total Online Leads}} \times 100$ | Funnel Chart 5 tầng + Donut Lý do mất khách (`LostReasonCode`); Click từng tầng để mở danh sách Lead/Báo giá đang nghẽn. |
| **3** | **Phân tích Chiết khấu, Giá vốn & Biên lợi nhuận (Discount & Margin)** | Tỷ lệ Giảm giá TB, Tổng ngân sách KM đã dùng, Số đơn giảm dưới Giá sàn, Lợi nhuận gộp & Biên gộp (`Gross Margin %`) | $\text{DiscountRate\%} = \frac{\text{Discount} + \text{PromoAmount}}{\text{ListPrice}} \times 100$<br>$\text{NetExVat} = \sum \frac{\text{LineTotal}}{1 + \text{TaxRate}}$<br>$\text{GrossProfit} = \text{NetExVat} - \text{VinCostPrice} - \text{PlatformFee} - \text{FreightCost}$<br>$\text{GrossMargin\%} = \frac{\text{GrossProfit}}{\text{NetExVat}} \times 100$ | Scatter Plot `Discount% vs Margin%` theo Model & TVBH; Bảng cảnh báo đỏ mọi hợp đồng có `NetPrice < FloorPrice`. |
| **4** | **Tuổi nợ Phải thu & Tiến độ Giải ngân Ngân hàng (AR Aging & Cashflow)** | Tổng Phải thu (`AR`), Phân rã tuổi nợ (`0–7`, `8–15`, `16–30`, `>30 ngày`), Hồ sơ đang chờ NH giải ngân, `DSO` (Số ngày thu tiền bình quân) | $\text{Outstanding} = \text{NetPrice} - \text{VerifiedPaid} - \text{Refunded}$<br>$\text{AgingDays} = \text{Today} - \text{LastDueOrSignedDate}$<br>$\text{DSO} = \frac{\text{EndingAR}}{\text{CreditPeriodSales}} \times \text{DaysInPeriod}$<br>$\text{CollectionRate\%} = \frac{\text{VerifiedPaid}}{\text{TotalContractValue}} \times 100$ | Stacked Bar phân nhóm tuổi nợ theo Đại lý / Khách hàng / Ngân hàng; Click dòng để gửi thông báo nhắc thanh toán VietQR. |
| **5** | **Phân bổ & Tín dụng Đại lý B2B (Dealer Allocation & Credit Health)** | SL Đặt (`Requested`) vs Duyệt C1/C2 (`Approved`) vs Xuất kho (`Dispatched`), Tỷ lệ Đáp ứng (`Fill Rate %`), Mức dùng Hạn mức Tín dụng | $\text{FillRate\%} = \frac{\sum \text{ApprovedQuantity}}{\sum \text{RequestedQuantity}} \times 100$<br>$\text{DispatchRate\%} = \frac{\sum \text{DispatchedQuantity}}{\sum \text{ApprovedQuantity}} \times 100$<br>$\text{CreditUtil\%} = \frac{\text{CurrentReceivable} + \text{Approved2Undispatched}}{\text{CreditLimit}} \times 100$ | Grouped Bar so sánh Đặt vs Duyệt vs Xuất theo Đại lý & Tháng; Thanh cảnh báo Đại lý có `CreditUtil% >= 85%`. |
| **6** | **Đối soát Kênh Omnichannel & SLA Logistics (Channel P&L & OTD)** | GMV từng sàn, Phí sàn & Phí vận chuyển, Tỷ lệ hoàn hủy COD (`Return Rate %`), Tỷ lệ giao đúng hạn (`OTD %`), Thời gian duyệt xuất kho TB | $\text{OTD\%} = \frac{\text{Count(DeliveredAt} \le \text{ExpectedDate)}}{\text{Count(DeliveredDO)}} \times 100$<br>$\text{ReturnRate\%} = \frac{\text{Count(Returned + DeliveryFailed)}}{\text{Count(ShippedOrders)}} \times 100$<br>$\text{ChannelNetP\&L} = \text{GMV} - \text{Returns} - \text{PlatformFees} - \text{ShippingFees}$ | Bảng đối chiếu đa chiều (`Showroom` vs `Website` vs `TikTok Shop` vs `Shopee` vs `B2B`); Biểu đồ hiệu suất SLA theo Nhà vận tải. |
| **7** | **Bảng xếp hạng TVBH & Tính Hoa hồng (Sales Leaderboard & Commission)** | Xe bàn giao, Doanh thu chốt, `% Đạt KPI`, Tỷ lệ chuyển đổi cá nhân, Hoa hồng gộp, Thưởng vượt ngưỡng, Khấu trừ trễ SLA | $\text{Commission} = (\text{BaseRate} \times \text{CompletedNetExVat}) + \text{TierBonus}(\text{Quota\%}) - \text{SlaPenalty}$<br>*(Chỉ kết toán trên đơn trạng thái `Completed` — đã giao & đủ tiền/HĐĐT)* | Leaderboard theo Showroom & Toàn quốc kèm tiến độ Quota; Xuất bảng kê tính hoa hồng chi tiết `.xlsx`/`.pdf`. |
| **8** | **Tuân thủ Thuế & Đối chiếu Hóa đơn TT78 (Tax & E-Invoice Audit)** | Giá trị đã giao chưa xuất HĐĐT, Phân tách Tiền hàng & VAT `8%` vs `10%`, Danh sách HĐ Điều chỉnh/Thay thế/Hủy, Tỷ lệ cấp mã CQT thành công | $\text{UninvoicedDelivered} = \sum \text{NetPrice}\; (\text{Delivered} \land \text{NoIssuedInvoice})$<br>$\text{ReconcileDiff} = \sum \text{InvoicedOrders.NetPrice} - \sum \text{IssuedInvoices.TotalAmount}$<br>*(Chuẩn kiểm toán: $\text{ReconcileDiff} \equiv 0$)* | Bảng đối chiếu 1:1 Đơn hàng ↔ Hóa đơn ↔ Mã CQT Hilo; Cảnh báo đỏ đơn `Delivered > 24h` chưa phát hành HĐĐT. |

---

## Section 5: Ma trận Quyền hạn (RBAC), Tự động hóa & Tuân thủ Pháp luật VN 2026

### 5.1. Ma trận Phân quyền RBAC (7 Vai trò Chuẩn Doanh nghiệp)

| Nghiệp vụ / Quyền thực thi | `TVBH` (SalesRep) | `Trưởng phòng KD` (SalesMgr) | `Kế toán / Thu ngân` (Accountant) | `Kho / Điều vận` (Logistics) | `Điều phối NPP` (B2B Planner) | `GĐKD / GĐ Tài chính` (Director) | `Quản trị HT` (SysAdmin) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Xem & Sửa `Lead` / `Quotation` của mình | ✅ | ✅ (Toàn ĐL) | 👁️ | ❌ | ❌ | ✅ | ✅ |
| Xem & Sửa `Lead` / `Quotation` toàn chi nhánh | ❌ | ✅ | 👁️ | ❌ | ❌ | ✅ | ✅ |
| Duyệt Chiết khấu vượt khung (≤ 5% / > 5% hoặc dưới sàn) | ❌ | ✅ (≤ 5%) | ❌ | ❌ | ❌ | ✅ (Toàn phần) | ❌ |
| Lập `SalesOrder` & Đề xuất giữ số khung VIN | ✅ | ✅ | 👁️ | 👁️ | ✅ (B2B) | ✅ | ❌ |
| Tạo mã VietQR / Xác nhận Thu tiền / Đối soát Ngân hàng | 👁️ (Tạo QR) | 👁️ | ✅ | ❌ | ❌ | ✅ | ❌ |
| Phê duyệt Thư bảo lãnh Ngân hàng / Mở khóa xuất xe nợ | ❌ | ❌ | 👁️ (Kiểm tra) | ❌ | ❌ | ✅ (Bắt buộc) | ❌ |
| Đề xuất Hủy HĐ đã cọc & Duyệt Phiếu chi Hoàn cọc | ❌ | ✅ (Đề xuất) | ✅ (Lập chi) | ❌ | ❌ | ✅ (Chốt chi) | ❌ |
| Cập nhật kiểm định PDI & Duyệt Lệnh xuất kho (`DO.Approve`) | ❌ | 👁️ | 👁️ (Check công nợ) | ✅ | ✅ (Lô B2B) | ✅ | ❌ |
| Xác nhận Bàn giao xe (`DO.Complete`) | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ |
| Tạo Đơn đại lý B2B (`DealerOrder.Create`) | ❌ | ✅ | 👁️ | ❌ | ✅ | ✅ | ❌ |
| Duyệt Cấp 1 Đơn Đại lý (`Approve1`) & Cắt SL | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| Duyệt Cấp 2 Đơn Đại lý (`Approve2`) / Mở khóa CreditHold | ❌ | ❌ | ✅ (Mở CreditHold) | ❌ | ❌ | ✅ (**Approve2**) | ❌ |
| Phát hành / Ký số / Đẩy Hilo HĐĐT TT78 | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ |
| Hủy / Điều chỉnh / Thay thế HĐĐT sau cấp mã CQT | ❌ | ❌ | ✅ (Lập hồ sơ) | ❌ | ❌ | ✅ (Phê duyệt) | ❌ |
| CRUD Danh mục Master Data (Giá, CTKM, Đại lý, Xe, Kho) | 👁️ | ✅ (CTKM/TVBH) | ✅ (NH/Thuế) | ✅ (Kho/Vận tải) | ✅ (Đại lý) | ✅ (Phê duyệt giá) | ✅ |
| Xem PII đầy đủ (CCCD, SĐT không che) & Audit Log | ✅ (Của mình) | ✅ | ✅ | ✅ (Trên DO) | ❌ (Masked) | ✅ | ✅ |

**Kiểm soát Bảo mật & Chống gian lận (Security Hardening)**:
1. **Đóng lỗ hổng Tenant Isolation (IDOR)**: Loại bỏ việc chấp nhận tự do header `X-Api-Key` / cookie `org_key` không qua kiểm tra quyền; xác thực `OrgId` hợp lệ dựa trên JWT `sub` đối chiếu bảng `UserOrgRoles`. Khóa `POST /api/orgs/register` chỉ cấp cho `SuperAdmin`.
2. **Phân tách nhiệm vụ (Segregation of Duties — SoD)**: Cấm cùng 1 `UserId` thực hiện cả hai vai trò Tạo chứng từ (`CreatedBy`) và Phê duyệt (`ApprovedBy` / `Approved1By` / `Approved2By`).

---

### 5.2. Bộ quy tắc Tự động hóa & SLA Engine (Background Hosted Services)

| Rule ID | Tác nhân kích hoạt (Trigger) | Logic Thực thi Tự động | Hành động Cảnh báo / Đích |
|---|---|---|---|
| **AUTO-01** | Job định kỳ 15 phút | Quét `Quotation` có `ValidUntil < Today` và `Status IN (Draft, Sent)` | Tự chuyển `Expired`, ghi `AuditLog`, gửi thông báo cho TVBH phụ trách |
| **AUTO-02** | Job định kỳ 15 phút | Quét `VehicleUnits` đang `Reserved` quá **72 giờ** gắn với đơn chưa có `VerifiedPaid > 0` | Nhả trạng thái VIN về `Available` trên `MiniVehicle`, thông báo TVBH & Quản lý |
| **AUTO-03** | Job định kỳ 5 phút | Quét `SalesLead` mới từ Website/TikTok/Shopee quá **15 phút** chưa chuyển `Contacted` | Tạo `SlaAlert (High)`, điều chuyển vòng tròn sang TVBH sẵn sàng tiếp theo |
| **AUTO-04** | Job định kỳ 1 giờ | Quét `DeliveryOrder` ở trạng thái `Pending` > 24h hoặc `Approved` quá `DeliveryExpectedDate` | Tạo `SlaAlert`, cảnh báo đỏ tại Header cho Thủ kho & Điều vận |
| **AUTO-05** | Job hằng ngày 08:00 | Quét lịch thanh toán đợt hoặc Thư bảo lãnh NH còn **<= 3 ngày** hoặc quá hạn | Gửi nhắc nợ kèm mã QR `MiniPay`; quá hạn chuyển cờ `Overdue` trên Báo cáo AR Aging |
| **AUTO-06** | Webhook `MiniPay` | Nhận callback `payment.succeeded` khớp chữ ký HMAC & mã tham chiếu | Tự tạo `PaymentTransaction (Verified)`, cập nhật `Paid`, chuyển `Deposited` hoặc `Paid` |
| **AUTO-07** | Sự kiện `DealerOrder.Approve1/2` | Khi thay đổi `ApprovedQuantity` hoặc chốt Cấp 2 | Tự động tính lại `TotalQuantity`, `TotalAmount` cấp dòng & header và cập nhật `Dealers.CurrentExposure` |
| **AUTO-08** | Sự kiện `Dealer.DebtChanged` | Khi `CurrentReceivable + Exposure > CreditLimit` hoặc có hóa đơn quá hạn > 15 ngày | Tự bật cờ `Dealers.IsCreditBlocked = true`, đẩy các đơn đặt hàng mới vào `CreditHold` |

---

### 5.3. Tuân thủ Pháp luật Việt Nam 2026 & An toàn Hạ tầng Render Free 512MB

1. **Hóa đơn Điện tử TT78 2.1.0, NĐ 123/2020/NĐ-CP & NĐ 70/2025/NĐ-CP (hiệu lực 01/06/2025)**:
   - Bắt buộc xuất hóa đơn đúng thời điểm chuyển giao quyền sở hữu/bàn giao xe; không cho phép hoàn tất giao xe mà treo hóa đơn quá SLA quy định.
   - Cấu trúc XML `<HDon>` chuẩn phiên bản `2.1.0` có đầy đủ cụm `<NMua>` (Tên, MST/CCCD, Địa chỉ, Email nhận HĐ), `<DSHHDVu>` hỗ trợ đa dòng thuế suất **`0%`, `5%`, `8%`, `10%`**, và thẻ **`<TgTTTBChu>`** đọc số tiền tổng thanh toán thành chữ tiếng Việt đúng ngữ pháp.
   - Hỗ trợ ký số **`XAdES-BES`** và kết nối đẩy cổng **`Hilo CQT`**, lưu trữ nguyên vẹn `XmlContent`, `CqtCode`, `LookupUrl`.
   - Giao diện trang chủ & màn hình Hóa đơn có ngay nút **`XML TT78 / Hilo`**, bật modal xem XML thô, chạy kiểm định tự động **12 tiêu chí TT78** (kiểm tra ký hiệu mẫu số, MST bên bán/mua, ngày lập, thuế suất hợp lệ, tổng tiền cộng dòng, `<TgTTTBChu>`, chữ ký số...) trước khi phát hành.
   - Hỗ trợ đầy đủ quy trình **Hủy / Điều chỉnh / Thay thế** hóa đơn kèm số & file Biên bản thỏa thuận điện tử.
2. **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP)**:
   - Trường `MarketingConsent` & `ConsentAt` lưu dấu sự đồng ý của khách hàng khi tiếp nhận Lead.
   - Cơ chế **Data Masking** che SĐT (`090***6789`) và CCCD trên các lưới dữ liệu cho vai trò không trực tiếp phụ trách; mọi hành vi mở khóa PII hoặc xuất Excel danh sách khách hàng đều ghi vào `AuditLogs`.
3. **Luật Giao dịch Điện tử 2023**:
   - Hợp đồng PDF và Biên bản giao xe PDF đóng kèm **Mã QR + Hash SHA-256** kiểm tra tính toàn vẹn; hỗ trợ xác thực OTP/e-Sign khi bàn giao xe.
4. **Kiến trúc Chống OOM Render Free 512MB & Cold-Start**:
   - **Thay thế `QuestPDF` bằng `PdfSharpCore`**: loại bỏ hoàn toàn thư viện native `SkiaSharp` (nguyên nhân chính gây tràn RAM 512MB khi in PDF nhiều lần), dùng thuần managed C# với font Unicode **`DejaVu Sans`** (`fonts-dejavu-core` trong `Dockerfile`) bảo đảm dấu tiếng Việt sắc nét 100%.
   - **Cấu hình `Dockerfile` bắt buộc**:
     ```dockerfile
     ENV DOTNET_PROCESSOR_COUNT=1 \
         DOTNET_GCServer=0 \
         DOTNET_GCHeapHardLimit=0x10000000 \
         DOTNET_TieredPGO=0 \
         DOTNET_hostBuilder__reloadConfigOnChange=false
     ```
   - **Cold-start `/healthz` tức thì**: Đẩy tác vụ `Seeder.SeedAsync` sang `BackgroundService` chạy bất đồng bộ có cơ chế lock an toàn để `/healthz` trả `200 OK` ngay lập tức sau khi container mở cổng, không bị Render kill vì timeout khi Postgres Neon đang khởi động lạnh.

---

## Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API, React SPA — Wave 1/2/3)

### 6.1. DB Schema Delta (PostgreSQL Neon & SQLite)

#### A. Bổ sung cột vào 9 Bảng hiện hữu
1. `SalesOrder`: `Channel (varchar 30)`, `ExternalOrderId (varchar 80)`, `CustomerId (FK)`, `DealerId (FK)`, `ConsultantId (FK)`, `QuotationId (FK)`, `PolicyCode (varchar 30)`, `TaxAmount (decimal)`, `BankPartnerId (FK nullable)`, `BankGuaranteeNo (varchar 60)`, `GuaranteedAmount (decimal)`, `GuaranteeApprovedBy`, `CancelReason`, `CancelledAt`, `RowVersion (byte[]/xmin)`, `CreatedBy`, `UpdatedAt`.
2. `Payment` → mở rộng thành `PaymentTransactions`: `VoucherNo (PT.../PC...)`, `Direction (In | Out_Refund)`, `PaymentMethodId (FK)`, `VerificationStatus (Pending | Verified | Reconciled | Bounced)`, `VerifiedBy`, `VerifiedAt`, `BankPartnerId (FK nullable)`, `Notes`; Unique Index `(OrgId, PaymentMethodId, RefNo)`.
3. `DeliveryOrder`: `WarehouseId (FK)`, `TransporterId (FK)`, `PdiPassed (bool)`, `PdiCheckedBy`, `PdiCheckedAt`, `OdoKm (int)`, `KeyCount (int)`, `HandoverPhotosJson (text)`, `CustomerSignOtp (varchar 10)`, `SlaDueAt`, `DispatchedAt`, `FailReason`.
4. `DealerOrder` & `DealerOrderItem`: thêm `DealerId (FK)`, `CreditCheckStatus`, `CreditHoldReason`, `Approved1By`, `Approved2By`, `DispatchedQuantity`, `DiscountRate`, `TaxRate`; ràng buộc service tính lại tổng khi duyệt.
5. `SalesLead`: `CustomerId (FK nullable)`, `DealerId (FK)`, `ConsultantId (FK)`, `LostReasonCode`, `LostNote`, `SlaFirstContactDueAt`, `FirstContactedAt`, `ConsentGiven (bool)`, `ConsentAt`.
6. `Quotation`: `CustomerId (FK nullable)`, `DealerId (FK)`, `ConsultantId (FK)`, `PolicyCode`, `EstimatedRegFee`, `EstimatedPlateFee`, `InsuranceFee`, `RoadFee`, `TradeInDeduction`, `ApprovedBy`, `ApprovedAt`, `RejectionReason`.
7. `SalesInvoice`: `CustomerId (FK)`, `DealerOrderId (FK nullable)`, `InvoiceSeriesId (FK)`, `TemplateCode`, `SeriesCode`, `XmlContent (text)`, `IsSignedXml (bool)`, `CqtCode (varchar 64)`, `HiloTransactionId`, `LookupUrl`, `AmountInWords`, `OriginalInvoiceId (FK nullable)`, `AdjustmentType (Original | Adjust | Replace | Cancel)`, `AdjustmentMinuteNo`, `CancelReason`.

#### B. 20 Bảng Mới cần bổ sung
- Nhóm Master (12 bảng): `Customers`, `Dealers`, `VehicleModels`, `VehicleVariants`, `VehicleColors`, `VehicleUnits`, `SalesPolicies`, `PriceListItems`, `Promotions`, `SalesConsultants`, `Warehouses`, `Transporters`, `BankPartners`, `PaymentMethods`, `InvoiceSeries` *(tổng 15 bảng cho 10 cụm màn hình Master)*.
- Nhóm Giao dịch Đa dòng & Ngoại lệ (5 bảng): `QuotationItems`, `SalesOrderItems`, `SalesInvoiceItems`, `ContractAmendments`, `RefundVouchers`.
- Nhóm Kiểm soát, SLA & Bảo mật (3 bảng): `ApprovalRequests`, `AuditLogs`, `SlaAlerts`, `UserOrgRoles`.

---

### 6.2. Hợp đồng API Endpoints Mới & Nâng cấp (`/api/v1/...`)

- **Phân trang chuẩn cho mọi danh sách & Master**: Query params `?page=1&pageSize=25&q=...&sortBy=...&sortDir=desc` trả về `{ items, totalCount, page, pageSize, totalPages }`. Hỗ trợ `pageSize` trong tập `{15, 25, 50}`.
- **10 Cụm API Master CRUD + Export**:
  - `GET/POST/PUT/DELETE /api/v1/masters/{customers|dealers|vehicle-models|vehicle-variants|vehicle-colors|vins|policies|price-lists|promotions|consultants|warehouses|transporters|banks|payment-methods|invoice-series}`
  - `GET /api/v1/masters/{resource}/export.xlsx` & `GET /api/v1/masters/{resource}/export.pdf`
  - Hành động VIN: `POST /api/v1/masters/vins/{vin}/reserve`, `POST /api/v1/masters/vins/{vin}/release`, `POST /api/v1/masters/vins/{vin}/pdi`
- **API Luồng Nghiệp vụ Đầy đủ**:
  - Leads: `POST /api/v1/leads/{code}/contact`, `POST /api/v1/leads/{code}/lost`, `POST /api/v1/leads/{code}/assign`, `POST /api/v1/leads/{code}/convert-quote`
  - Quotations: `POST /api/v1/quotations/{no}/submit-approval`, `POST /api/v1/quotations/{no}/approve`, `POST /api/v1/quotations/{no}/send`, `POST /api/v1/quotations/{no}/accept`, `POST /api/v1/quotations/{no}/reject`, `POST /api/v1/quotations/{no}/convert-order`
  - Orders & Payments: `POST /api/v1/orders/{code}/approve`, `POST /api/v1/orders/{code}/assign-vin`, `POST /api/v1/orders/{code}/amendments`, `POST /api/v1/orders/{code}/payments`, `POST /api/v1/payments/{id}/verify`, `POST /api/v1/orders/{code}/bank-guarantee`, `POST /api/v1/orders/{code}/request-cancel`, `POST /api/v1/refunds/{id}/approve` *(Gỡ bỏ endpoint cửa sau `/api/orders/{code}/deliver`)*
  - Delivery Orders: `POST /api/v1/delivery-orders`, `POST /api/v1/delivery-orders/{no}/approve`, `POST /api/v1/delivery-orders/{no}/dispatch`, `POST /api/v1/delivery-orders/{no}/complete`, `POST /api/v1/delivery-orders/{no}/fail`, `POST /api/v1/delivery-orders/{no}/cancel`
  - Dealer Orders: `POST /api/v1/dealer-orders/{no}/submit`, `POST /api/v1/dealer-orders/{no}/credit-override`, `POST /api/v1/dealer-orders/{no}/approve1`, `POST /api/v1/dealer-orders/{no}/approve2`, `POST /api/v1/dealer-orders/{no}/allocate-vins`, `POST /api/v1/dealer-orders/{no}/reject`
  - Invoices TT78: `POST /api/v1/orders/{code}/invoice`, `GET /api/v1/invoices/{no}/xml`, `POST /api/v1/invoices/{no}/validate-tt78`, `POST /api/v1/invoices/{no}/send-hilo`, `POST /api/v1/invoices/{no}/adjust`, `POST /api/v1/invoices/{no}/replace`, `POST /api/v1/invoices/{no}/cancel`
  - Webhooks: `POST /api/v1/webhooks/minipay`, `POST /api/v1/webhooks/omnichannel/{channel}`
- **API 8 Báo cáo BI & Export riêng từng màn hình**:
  - `GET /api/v1/reports/{executive|funnel|margin|ar-aging|dealer-allocation|omnichannel-sla|commission|tax-reconcile}`
  - `GET /api/v1/export/{leads|quotations|orders|invoices|delivery-orders|dealer-orders|reports/...}.{xlsx|pdf}`

---

### 6.3. Kiến trúc Frontend 100% Pure React SPA (`clientapp/`)

> **Quy tắc bắt buộc**: Không dùng HTML/JS thuần (`wwwroot/*.html`), không dùng Razor `.cshtml`, không dùng `<iframe>`. Trước mỗi lần `npm run build`, xóa sạch thư mục `wwwroot/assets/` cũ để Vite xuất duy nhất 1 shell `wwwroot/index.html` nạp bundle React mới.

```text
clientapp/
├── package.json                    # React 18, TypeScript, Vite, Lucide Icons, React Router
├── vite.config.ts                  # outDir: '../wwwroot', emptyOutDir: true
└── src/
    ├── main.tsx & App.tsx
    ├── api/client.ts               # Fetch wrapper + 401 MiniSSO redirect + Binary blob download
    ├── context/AuthContext.tsx     # Session, RBAC Permission hook useCan(role/perm), Tenant info
    ├── components/
    │   ├── layout/AppShell.tsx     # Topbar luôn hiển thị ngay: [Xuất Excel (.xlsx)], [In/Tải PDF], [XML TT78 / Hilo], [Ctrl+K]
    │   │                           # Sidebar có ô lọc nhanh + nhóm: Tổng quan & BI, Khách & Báo giá, Hợp đồng & Thu chi, Kho VIN & Giao xe, Đại lý B2B, HĐĐT TT78, Danh mục Master (10 màn), Quản trị
    │   ├── grid/MasterDataGrid.tsx # Table chuẩn: Search, Multi-filter, Phân trang 15/25/50, Toolbar Xuất Excel & PDF tại bảng
    │   ├── flow/StatusStepper.tsx  # Hiển thị luồng trạng thái, người duyệt, thời gian SLA đếm ngược
    │   └── modals/
    │       ├── XmlTt78Modal.tsx    # Xem XML TT78 2.1.0, kiểm định 12 tiêu chí, nút ký & đẩy Hilo UAT
    │       └── ActionReasonModal.tsx # Bắt buộc nhập lý do thật khi Hủy/Từ chối/Hoàn/Bàn giao
    └── pages/
        ├── overview/DashboardPage.tsx
        ├── reports/                # 8 trang Báo cáo BI kèm Chart + Drill-down + Export Excel/PDF
        ├── pipeline/               # LeadsPage.tsx, QuotationsPage.tsx (đa dòng + tính lăn bánh)
        ├── retail/                 # OrdersPage.tsx (đa dòng + VIN + Phụ lục), PaymentsPage.tsx, RefundsPage.tsx
        ├── delivery/               # DeliveryOrdersPage.tsx (PDI + Bàn giao), DealerOrdersPage.tsx (C1/C2 + Hạn mức)
        ├── invoices/               # InvoicesTt78Page.tsx (TT78 2.1.0, 8%/10%, Điều chỉnh/Thay thế/Hilo)
        └── masters/                # 10 trang Master Data (Customers, Dealers, Vehicles, Colors, VINs, Policies, Promos, Staff, Logistics, FinanceTax)
```

---

### 6.4. Lộ trình Triển khai 3 Làn sóng (Wave 1 / Wave 2 / Wave 3)

#### Wave 1 — Nền tảng An toàn, Pure React SPA & Vá lỗi Sống còn (Sprint 1–2)
- [ ] **Di cư 100% UI sang React SPA (`clientapp/`)**: Thay thế hoàn toàn `wwwroot/index.html` cũ, tích hợp `<MasterDataGrid />` có phân trang `15 / 25 / 50`, thêm nút `Xuất Excel (.xlsx)`, `In / Tải PDF`, `XML TT78 / Hilo` ngay trên Header trang chủ và từng màn hình. Loại bỏ mọi giá trị hardcode (MST/lý do) trong form thao tác.
- [ ] **Vá lỗi nghiệp vụ & bảo mật khẩn cấp**:
  - Sửa `DealerOrderService.Approve1/2` đồng bộ lại `TotalQuantity`, `TotalAmount` xuống DB.
  - Gỡ cửa sau `POST /api/orders/{code}/deliver`, bắt buộc đi qua `DeliveryOrder`.
  - Vá IDOR `X-Api-Key`, khóa `POST /api/orgs/register`, áp dụng Policy RBAC 7 vai trò & SoD cho 100% API.
  - Bổ sung Sequence sinh mã chống trùng cùng giây & `RowVersion` cho `SalesOrder`/`PaymentTransaction`.
- [ ] **Hạ tầng Render Free 512MB**: Chuyển `ExportService` PDF từ `QuestPDF` sang **`PdfSharpCore`** (`DejaVu Sans`); cập nhật `Dockerfile` (4 biến môi trường GC/CPU); tách `Seeder` chạy nền bất đồng bộ để `/healthz` phản hồi tức thì.

#### Wave 2 — Full 10 Master Data, Máy trạng thái Đầy đủ & Chuẩn Thuế TT78 2.1.0 (Sprint 3–4)
- [ ] **Mở rộng CSDL & 10 màn hình Master**: Triển khai 20 bảng mới + migration cả SQLite lẫn PostgreSQL Neon; xây dựng đủ 10 trang Master trên Sidebar React với CRUD, tìm kiếm, phân trang `15/25/50` và Export Excel/PDF từng bảng.
- [ ] **Hoàn thiện State Machines & Luồng ngoại lệ**:
  - Hỗ trợ `QuotationItems` & `SalesOrderItems` đa dòng (Lô B2B & Omnichannel nhiều SKU), bảng tính chi phí lăn bánh, khóa duy nhất VIN.
  - Triển khai luồng Hủy có `RefundVoucher`, Phụ lục đổi xe/VIN (`ContractAmendment`), Duyệt chiết khấu vượt khung, Kiểm tra hạn mức tín dụng đại lý & `CreditHold`, Thư bảo lãnh Ngân hàng.
- [ ] **Chuẩn hóa Hóa đơn Điện tử TT78 2.1.0 & NĐ 70/2025**: Đa dòng thuế suất `0/5/8/10%`, dải số liên tục từ `InvoiceSeries`, sinh XML `<HDon>` có `<TgTTTBChu>`, modal kiểm định 12 tiêu chí + ký `XAdES-BES` + đẩy Hilo UAT, luồng Điều chỉnh/Thay thế/Hủy kèm Biên bản.

#### Wave 3 — 8 Báo cáo BI Đa chiều, Automation SLA & Tích hợp Liên ứng dụng (Sprint 5–6)
- [ ] **Triển khai 8 Báo cáo BI chuyên sâu**: Sửa triệt để logic loại trừ đơn `Cancelled`/`Draft` khỏi doanh số; xây dựng đầy đủ 8 trang báo cáo kèm biểu đồ, Drill-down và Export `.xlsx`/`.pdf` riêng từng báo cáo.
- [ ] **Automation & SLA Engine**: Kích hoạt `BackgroundService` tự động hết hạn báo giá, nhả VIN giữ chỗ 72h, cảnh báo SLA Lead/DO/Công nợ; tận dụng Redis `ICache` đã cấu hình để cache Bảng giá & Báo cáo BI.
- [ ] **Tích hợp Live Hệ sinh thái & Omnichannel**: Kết nối Webhook `MiniPay` (VietQR đối soát tự động), `MiniVehicle` (tồn kho VIN & PDI), `QinvoiceLite`/`MiniTVAN`, `MiniPricing`, và Webhook đồng bộ đơn hàng sàn TMĐT (`Website`, `TikTok Shop`, `Shopee`).

---

### 6.5. Cổng Kiểm định Bắt buộc trước khi Báo "Done" (5-Step Verification Gate)

1. **Build Frontend React sạch**: Xóa sạch `wwwroot/assets/*`, chạy `npm run build` trong `clientapp/` → **0 lỗi**, không còn file `.html` UI phụ nào ngoài 1 shell `wwwroot/index.html`.
2. **Build & Test Backend**: Chạy `dotnet build -c Release -p:LangVersion=12.0` → **0 lỗi** & `dotnet test` (bổ sung test cho RBAC, State transitions, Approve2 sync, Refund, TT78 XML) → **100% PASS**.
3. **Kiểm tra Vệ sinh Mã nguồn & Bảo mật**: `git status` sạch file tạm (`*.db`, `*.log`); **0** chuỗi thương hiệu cũ bị cấm trên UI/PDF/Excel/XML; **0** lộ secret/API key/mật khẩu thật.
4. **Kiểm định HTTP Live trên Render**: Đợi deploy LIVE hoàn tất; `/healthz` trả `200 OK` tức thì; gọi API live xác nhận binary thật `PK` (`.xlsx`), `%PDF-` (`.pdf` tiếng Việt sắc nét không OOM khi in liên tiếp), `<HDon` (`.xml` TT78 đủ 12 tiêu chí).
5. **Kiểm định Trình duyệt Headless Chrome `1440×900` trên URL Live**: Kiểm tra trực quan từng màn hình (Tổng quan, 10 màn hình Master, Báo cáo BI, Modal XML TT78): **0 tràn ngang** (`scrollWidth <= clientWidth`), **0 console error**, **0 pageerror**, **0 HTTP >= 400**, đủ nút `Xuất Excel`, `In PDF`, `XML TT78 / Hilo`, `Master Data` hiển thị rõ ràng ngay trang chủ.
