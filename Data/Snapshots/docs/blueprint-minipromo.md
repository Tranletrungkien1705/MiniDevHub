# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ ENTERPRISE — MINIPROMO (2026)

> **Phạm vi**: Khảo sát mã nguồn thực địa (Read-Only) & Thiết kế Kiến trúc Nghiệp vụ Doanh nghiệp Chuyên sâu cho **MiniPromo** — Động cơ Khuyến mãi Đa tầng (Promotion Rule Engine), Kho Voucher Đa năng, Gói Combo / Bundle, Flash Sale Khung giờ vàng, Gamification Quay thưởng, Kiểm soát Trần Ngân sách Nguyên tử (Atomic Budget Caps) & Chống Gian lận (Anti-Fraud).  
> **Chuẩn đối chiếu**: SAP Promotion Management, Odoo Promotion/Loyalty/Sale, KiotViet, Sapo Omnichannel, MISA AMIS Khuyến mãi & Chuẩn Pháp luật Thương mại / Thuế Việt Nam 2026.  
> **Kiến trúc mục tiêu**: **100% Pure React SPA** (`clientapp/` — Vite + React) biên dịch ra `wwwroot/` + **.NET 8 Web API & EF Core** (PostgreSQL / SQLite) + **Redis Distributed Lock & Cache** + **`ClosedXML`** (`.xlsx`) + **`PdfSharpCore`** (`.pdf` thuần managed C# dùng font `DejaVu Sans`, chống OOM trên Render Free 512MB).

---

## MỤC LỤC
1. [Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data & Tác nghiệp bắt buộc](#section-3-hệ-thống-màn-hình-master-data--tác-nghiệp-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API, React SPA — Wave 1/2/3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-db-schema-delta-api-react-spa--wave-123)

---

## Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ

### 1.1. Kiểm kê chính xác mã nguồn hiện tại (As-Is Codebase Inventory)

Qua đọc trực tiếp toàn bộ các tệp trong kho mã nguồn `MiniPromo` (`Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/Seeder.cs`, `Data/TenantContext.cs`, `Data/DbUtil.cs`, `Program.cs`, `Controllers/ApiV1Controller.cs`, `Controllers/Controllers.cs`, `Controllers/ExportController.cs`, `Services/PromoService.cs`, `Services/PromoExportService.cs`, `Services/FleetObs.cs`, `Services/Ui.cs`, `clientapp/src/App.jsx`, `clientapp/src/api.js`, `Views/*.cshtml`, `MiniPromo.Tests/*.cs`, `MiniPromo.csproj`, `Dockerfile`), hiện trạng đo đếm chính xác như sau:

| Thành phần | Số lượng đo đếm | Chi tiết cụ thể xác minh trong mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`DbSet`)** | **5** | `Org`, `Campaign`, `Prize`, `Entry`, `Voucher` (`Models/Entities.cs:10-83` và `Data/AppDbContext.cs:11-15`) |
| **Enum trạng thái** | **4** | `CampaignStatus` (`Draft=0`, `Running=1`, `Ended=2`), `PlayResult` (`Lose=0`, `Win=1`), `ClaimStatus` (`None=0`, `Pending=1`, `Claimed=2`), `VoucherStatus` (`Unused=0`, `Redeemed=1`, `Expired=2`) (`Models/Entities.cs:5-8`) |
| **API & Export Endpoints** | **22** | 5 Minimal API (`Program.cs:52-105`) + 12 API JSON (`Controllers/ApiV1Controller.cs:17-135`) + 5 Export Endpoints (`Controllers/ExportController.cs:13-47`) |
| **MVC Controllers cũ** | **6** | `HomeController`, `LegacyController`, `CampaignController`, `EntryController`, `PlayController`, `OrgController` (`Controllers/Controllers.cs:9-121`) |
| **Razor Views (`.cshtml`) còn sót** | **8** | `Views/_ViewImports.cshtml`, `Views/_ViewStart.cshtml`, `Views/Shared/_Layout.cshtml`, `Views/Home/Index.cshtml`, `Views/Campaign/Index.cshtml`, `Views/Campaign/Detail.cshtml`, `Views/Entry/Index.cshtml`, `Views/Org/Index.cshtml`, `Views/Play/Index.cshtml`, `Views/Play/Pick.cshtml` *(8 file UI + 2 layout/imports)* |
| **Màn hình React SPA (`clientapp/`)** | **5** | 5 Route chính trong `clientapp/src/App.jsx:827-838`: `/` (`Dashboard`), `/campaigns` (`Campaigns`), `/entries` (`Entries`), `/vouchers` (`Vouchers`), `/play` (`Play`) + 4 Drawers/Modals (`CampaignDetailDrawer`, `CampaignFormModal`, `EntryDetailDrawer`, `VoucherDetailDrawer`) + Command Modal (`Ctrl+K`) |
| **Services nghiệp vụ** | **3 (+1 hạ tầng)** | `PromoService` (248 dòng), `PromoExportService` (685 dòng), `Ui` (30 dòng) + `FleetObs` (`RedisCache`, `CorrelationMiddleware`, 96 dòng) |
| **Dữ liệu Seed (`Seeder.cs`)** | **75 bản ghi** | 9 chiến dịch (`TET2026`, `TIKTOK-1212`, `VIETQR-15K`, `MINISVC-VIP`, `B2B-CUOINAM`, `SHOWROOM-VIP`, `ZALO-OA-NEW`, `SHOPEE-MEGA`, `XAKHO-PHUKIEN`), 24 hạng giải, 18 lượt quay, 24 voucher + 1 `Org` mặc định |
| **Bộ kiểm thử (`MiniPromo.Tests/`)** | **12 `[Fact]`** | 9 tests trong `PromoServiceTests.cs` + 3 tests trong `ExportServiceTests.cs` |

#### Danh sách đầy đủ 22 API & Export Endpoints hiện có:
- **Minimal APIs (`Program.cs`, 5 endpoints)**: `GET /healthz`, `GET /api/summary`, `POST /api/play`, `POST /api/orgs/register`, `POST /api/import/campaigns`.
- **REST API (`ApiV1Controller.cs`, 12 endpoints)**: `GET /api/v1/dashboard` (cache Redis 30s), `GET /api/v1/campaigns`, `GET /api/v1/campaigns/{id}`, `POST /api/v1/campaigns`, `POST /api/v1/campaigns/{id}/status`, `POST /api/v1/campaigns/{id}/prizes`, `GET /api/v1/entries`, `POST /api/v1/entries/{id}/claim`, `POST /api/v1/play`, `GET /api/v1/vouchers`, `POST /api/v1/campaigns/{id}/vouchers/generate`, `POST /api/v1/vouchers/redeem`.
- **Export API (`ExportController.cs`, 5 endpoints)**: `GET /api/v1/export/promo.xlsx`, `GET /api/v1/export/promo.pdf`, `GET /api/v1/export/campaigns/{id}/report.pdf`, `POST /api/v1/export/table.xlsx`, `POST /api/v1/export/table.pdf`.

---

### 1.2. Đánh giá Điểm trưởng thành Nghiệp vụ (Business Maturity Score)

| Trục năng lực | Điểm (/10) | Hiện trạng thực tế đo được trong mã nguồn |
|---|---:|---|
| 1. Kiến trúc 100% React SPA & UI/UX | **3.5** | Đã có `clientapp/` (Vite + React) cho 5 màn admin và nút Excel/PDF trên header; nhưng vẫn còn tồn tại 8 file Razor `.cshtml` & 6 MVC Controllers (bao gồm trang công khai `/Play/{code}` và trang chuyển đổi tổ chức `/Org` chưa lên React); các bảng thiếu hoàn toàn ô tìm kiếm và phân trang `15/25/50`. |
| 2. Động cơ Luật Khuyến mãi (Promotion Rule Engine) | **0.0** | **Trống hoàn toàn**. Không có luật chiết khấu `%`, giảm tối đa `MaxCap`, đơn tối thiểu `MinOrder`, bậc thang (`Tiered Spend`), Mua X Tặng Y (`BXGY`), miễn phí vận chuyển hay Ma trận xếp chồng (`Stacking/Exclusion`). |
| 3. Flash Sale & Gói Combo / Bundle | **0.0** | **Trống hoàn toàn**. Mô tả seed có nhắc `"Flash Sale TikTok 12.12 khung giờ vàng 12h & 20h"`, nhưng CSDL và Code không có `FlashSaleSlot`, không có hạn mức `AllocatedQty`, không có khóa giỏ hàng `StockReservation`, không có bảng `Bundle`/`BundleItem`. |
| 4. Gamification & Cơ chế Quay thưởng | **3.0** | Chỉ có 1 vòng quay đơn theo trọng số `LoseWeight`/`Weight`; không có cấu hình ô vòng quay, ví lượt chơi theo đơn/nhiệm vụ (`SpinWallet`), giới hạn trả giải theo ngày/khung giờ (`TimeSlotQuota`), bộ đếm bảo hiểm trúng (`PityCounter`). |
| 5. Chống gian lận & Bảo mật Tem/Voucher | **1.0** | **Lỗ hổng chí mạng**: `PlayAsync` không xác minh mã tem có tồn tại trong kho tem phát hành thật hay không; dùng `System.Random` không thread-safe; voucher 6 ký tự hex dễ đoán; thiếu Rate-limit, IP/Device tracking, Blacklist, OTP. |
| 6. Kiểm soát Trần ngân sách & Máy trạng thái | **2.5** | Có trường `BudgetCap` nhưng kiểm tra trong RAM trước khi cập nhật dễ bị Race Condition; thiếu `BudgetReserved` vs `BudgetSpent` vs `BudgetRefunded`; thiếu luồng Phê duyệt 2 cấp, Tạm dừng (`Paused`), Thu hồi/Hoàn hủy (`Void`/`Forfeit`). |
| 7. Độ phủ Master Data & Tích hợp Liên phân hệ | **1.5** | Thiếu 9/10 bảng Master cốt lõi (Chi nhánh/Kênh bán, Luật KM, Combo, Flash Sale, Kho Lô Tem, Phân khúc KH, Luật Anti-Fraud); không tích hợp `MiniSales`, `MiniInventory`, `MiniCRM`, `QinvoiceLite`. |
| 8. Báo cáo Quản trị, Thuế & Tuân thủ VN 2026 | **3.0** | Đã xuất được Excel 3 sheet & PDF Quyết toán cơ bản; nhưng thiếu ROI, Burn-rate, Funnel Voucher, Sell-through Flash Sale, khấu trừ **10% Thuế TNCN** giải > 10trđ, kê khai **Sở Công Thương** (`NĐ 81 & 128/2024`), che PII theo **NĐ 13/2023**. |
| **TỔNG ĐIỂM TRƯỞNG THÀNH** | **2.2 / 10** | **Mức Demo / MVP Quay thưởng & Voucher đơn giản — Chưa đạt chuẩn Enterprise Production** |

---

### 1.3. Chẩn đoán tàn khốc 11 lỗ hổng nghiệp vụ & kỹ thuật chí mạng

1. **Lỗ hổng phát giải không cần tem thật (`Services/PromoService.cs:72-83`)**:
   - Hàm `PlayAsync` chỉ kiểm tra `await db.Entries.IgnoreQueryFilters().AnyAsync(e => e.CampaignId == c.Id && e.Code == playCode)` mà **không đối chiếu `playCode` với bất kỳ bảng kho tem phát hành (`SerialBatch`/`SerialCode`) nào**.
   - **Hệ quả thực tế**: Bất kỳ người dùng bên ngoài nào gọi `POST /api/play` với một chuỗi bịa đặt bất kỳ (VD: `{"campaignCode":"TET2026","code":"BIADAT001"}`) đều được phép quay và có thể trúng ngay **Xe máy Honda trị giá 30.000.000đ**!

2. **Lỗi Race Condition trên `System.Random` và `BudgetCap` (`Services/PromoService.cs:32, 86-130, 206-225`)**:
   - Dòng 32 dùng `private static readonly Random _rng = new();`. Trong .NET, dùng chung một thực thể `System.Random` đa luồng không đồng bộ sẽ làm hỏng seed nội bộ và có thể trả về `0.0` liên tiếp dưới tải cao, biến mọi lượt quay thành một kết quả cố định.
   - Dòng 86–93 tính `spentBudget = awardedSoFar + voucherRedeemedSoFar` trong bộ nhớ RAM rồi mới chạy `ExecuteUpdateAsync` ở dòng 119–121 (tương tự ở `RedeemVoucherAsync` dòng 206–224). Khi có 10 request chạy song song tại thời điểm ngân sách còn `200.000đ`, cả 10 request đều vượt qua bước kiểm tra trong RAM và cùng trừ `Awarded` / `Redeemed`, gây **chi vượt trần `BudgetCap` không kiểm soát**.

3. **Voucher bị cô lập hoàn toàn khỏi Giỏ hàng & Thanh toán (`Models/Entities.cs:69-83`, `App.jsx:749-786`)**:
   - Thực thể `Voucher` chỉ có đúng `DiscountValue` (một con số tiền mặt cố định). Không hỗ trợ giảm theo `%`, không có trần giảm tối đa (`MaxDiscountAmount`), không có giá trị đơn hàng tối thiểu (`MinOrderAmount`), không ràng buộc SKU/Ngành hàng/Kênh bán/Chi nhánh/Hạng khách hàng.
   - `VoucherDetailDrawer` (`clientapp/src/App.jsx:750-751`) gán cứng `useState('Nguyễn Văn Khách')` và `useState('0909888777')`, còn API `POST /api/v1/vouchers/redeem` **không nhận `OrderId`, `OrderAmount`, hay danh sách sản phẩm**. Hệ thống chỉ gạch cờ `Redeemed` mà không tính toán được tiền giảm thực tế trên hóa đơn.

4. **Thiếu 100% Động cơ Flash Sale, Bundle & Stacking Matrix**:
   - Trong `Data/Seeder.cs:27`, chiến dịch `TIKTOK-1212` ghi mô tả *"khung giờ vàng 12h & 20h"*, nhưng `Campaign` chỉ có `FromDate` và `ToDate` dạng ngày (`DateTime.Today`), hàm `IsLiveNow` (`Entities.cs:33`) chỉ so sánh `DateTime.Today >= FromDate && DateTime.Today <= ToDate` (lệch múi giờ server UTC vs UTC+7, không có khung giờ vàng, không có giới hạn tồn kho `AllocatedQty` cho từng SKU Flash Sale, không có cơ chế giữ chỗ giỏ hàng 15 phút).
   - Hoàn toàn không có khái niệm `Bundle` / `Combo` hay luật `Mua X Tặng Y` (`BXGY`), không có `StackingGroup` để chặn việc khách áp chồng 3 mã giảm giá cùng lúc làm âm giá vốn.

5. **Không thể Sửa, Xóa, Nhân bản, Thu hồi (`Void`) hay Đảo ngược giao dịch**:
   - `ApiV1Controller.cs` chỉ có `POST /campaigns` và `POST /campaigns/{id}/prizes`. Người dùng **không thể sửa tên/ngày/ngân sách, không thể sửa hoặc xóa hạng giải thưởng ngay cả khi chiến dịch còn đang ở trạng thái `Draft`!**
   - Khi đơn hàng trên POS/Sàn TMĐT bị hủy hoặc hoàn trả, không có API `Void` voucher để khôi phục mã và hoàn trả ngân sách về `BudgetCap`.
   - Khi người trúng giải từ chối nhận hoặc quá hạn 30 ngày không xác minh, không có trạng thái `Forfeited` để nhả lại suất giải `Prize.Awarded` hoặc hạch toán nghĩa vụ nộp NSNN.

6. **Máy trạng thái quá thô sơ & Thiếu Phê duyệt 2 cấp (`Maker-Checker`)**:
   - `CampaignStatus` chỉ có `Draft (0) -> Running (1) -> Ended (2)`. Hàm `SetStatusAsync` (`PromoService.cs:52-59`) không kiểm tra chiều chuyển hợp lệ, cho phép bật lại một chiến dịch đã `Ended` về `Running`, cũng không chặn trường hợp `ToDate < FromDate`.
   - Bất kỳ ai gọi API đều có thể kích hoạt ngay một chiến dịch trị giá `300.000.000đ` (`B2B-CUOINAM`) mà không qua bước `PendingApproval -> Approved` của Kế toán / Tài chính.

7. **Mã Voucher dễ đoán & Thiếu cơ chế hết hạn tự động**:
   - `GenerateVouchersAsync` (`PromoService.cs:184`) tạo mã chỉ gồm 6 ký tự hex từ `Guid`. Với tốc độ API không có Rate Limit, kẻ xấu có thể quét thử toàn bộ không gian mã đang hoạt động.
   - `VoucherStatus.Expired` chỉ được kiểm tra thụ động khi có người cố gắng `Redeem` (`PromoService.cs:204`), không có Background Job chuyển trạng thái hết hạn hàng loạt, khiến màn hình Kho Voucher và Báo cáo đếm sai số lượng mã còn hiệu lực (`Unused`).

8. **Thiếu nghiệp vụ Tuân thủ Pháp luật Thương mại & Thuế Việt Nam 2026**:
   - **Thuế TNCN 10%**: `Seeder.cs` có giải **Xe máy Honda 30.000.000đ** (`TET2026`) và **Tủ mát trưng bày 18.000.000đ** (`B2B-CUOINAM`), nhưng `Entry` không hề có trường lưu **Số CCCD, Mã số thuế cá nhân, Số tiền thuế TNCN phải khấu trừ `(Giá trị - 10.000.000) * 10%`** hay chứng từ khấu trừ thuế.
   - **Nghị định 81/2018 & 128/2024/NĐ-CP**: Chiến dịch quay số may rủi hoặc tổng giá trị >= 100 triệu đồng (như `VIETQR-15K` 150tr, `MINISVC-VIP` 120tr, `SHOWROOM-VIP` 200tr, `B2B-CUOINAM` 300tr) thiếu hoàn toàn trường lưu **Số công văn thông báo/đăng ký Sở Công Thương** và quy trình quyết toán 50% giải thưởng không có người nhận.

9. **Vi phạm kiến trúc 100% Pure React SPA & Thiếu Phân trang chuẩn**:
   - `Controllers/Controllers.cs` vẫn duy trì 6 MVC Controller trả về 8 file Razor `.cshtml` trong `Views/`. Nghiêm trọng nhất là cổng quay thưởng công khai `/Play/{code}` (`Views/Play/Index.cshtml`) và quản lý Tổ chức `/Org` (`Views/Org/Index.cshtml`) vẫn chạy trên Razor + Bootstrap cũ; trong React SPA không hề có màn hình quản lý Tổ chức/Chi nhánh.
   - Các API `EntriesAsync` (`.Take(500)`), `VouchersAsync` (`.Take(300)`), `CampaignsAsync` đổ toàn bộ danh sách về frontend mà **không có phân trang `15 / 25 / 50`**, không có tìm kiếm theo từ khóa/SĐT/mã tem/mã voucher trên giao diện React.

10. **Lỗ hổng Multi-Tenant & Thiếu hoàn toàn RBAC**:
    - `ApiV1Controller` và `Program.cs` không có bất kỳ `[Authorize]` hay kiểm tra Role nào. Endpoint `POST /api/orgs/register` mở công khai. Middleware tại `Program.cs:36-48` mở hẳn một DI Scope mới trên **mỗi HTTP request** chỉ để truy vấn bảng `Orgs` từ SQLite/Postgres thay vì cache vào Redis/MemoryCache.

11. **Nguy cơ OOM trên Render Free 512MB khi xuất PDF**:
    - `MiniPromo.csproj:21` đang dùng `QuestPDF` (`2024.12.3` sử dụng native library SkiaSharp tiêu tốn RAM lớn) và `Dockerfile` chưa có các cờ giới hạn bộ nhớ .NET GC (`DOTNET_GCHeapHardLimit=0x10000000`). Với kiến trúc chuẩn Render 512MB, cần chuyển bộ dựng PDF sang **`PdfSharpCore`** thuần managed C#.

---

## Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Business Flow)

```mermaid
flowchart TD
    %% Giai doan 1: Thiet lap & Phe duyet
    S1["1. Khởi tạo Chiến dịch (Rule / Voucher / Combo / Flash Sale / Quay thưởng)"] --> S2{"Ngân sách >= 100tr hoặc Quay số may rủi?"}
    S2 -- "Có" --> S3["Nhập Số xác nhận Sở Công Thương & Thể lệ PDF (NĐ 81 & 128/2024)"]
    S2 -- "Không" --> S4["Trình duyệt Maker-Checker (PromoManager -> FinanceApprover)"]
    S3 --> S4
    S4 -- "Từ chối / Trả về" --> S1
    S4 -- "Đã duyệt" --> S5["Approved -> Scheduled -> Running (Auto-open theo UTC+7)"]

    %% Giai doan 2: Phan nhanh van hanh
    S5 --> A1["Nhánh A: Sinh Lô Tem Dự thưởng có HMAC (SerialBatch -> Issued)"]
    S5 --> B1["Nhánh B: Phát hành Lô Voucher & Gán Phân khúc (VoucherBatch -> Issued)"]
    S5 --> C1["Nhánh C: Mở Khung giờ Flash Sale & Phân bổ SKU (FlashSaleSlot)"]

    %% Nhanh A: Gamification & Anti-Fraud
    A1 --> A2["Khách quét QR / Nhập mã tem + Đồng ý PDPD NĐ 13"]
    A2 --> A3{"Anti-Fraud Gate: Tem thật? Velocity SĐT/IP? Blacklist?"}
    A3 -- "Vi phạm / Tem giả" --> A4["Chặn & Ghi FraudAlert + Auto-Lock 30 phút"]
    A3 -- "Hợp lệ" --> A5["Quay số RandomNumberGenerator + TimeSlotQuota + PityCounter"]
    A5 --> A6{"Trúng giải?"}
    A6 -- "Không trúng" --> A7["Lưu Entry (Lose) + Cộng PityCounter vào SpinWallet"]
    A6 -- "Trúng" --> A8["SQL Atomic Lock: Trừ suất giải + Khóa BudgetSpent vào BudgetLedger"]

    %% Nhanh B & C: Omnichannel Cart Evaluation & Checkout
    B1 --> D1["POS / Web / App gọi POST /api/v1/cart/evaluate"]
    C1 --> D1
    D1 --> D2["Kiểm tra điều kiện MinOrder, SKU, Kênh & Stacking Matrix"]
    D2 --> D3["POST /checkout/reserve: Khóa Voucher + FlashStock (TTL 15 phút)"]
    D3 -- "Quá 15p không thanh toán" --> D4["Reservation Sweeper tự động nhả Voucher & FlashStock"]
    D3 -- "Thanh toán thành công" --> D5["POST /checkout/commit: Chốt Redeemed & Ghi BudgetSpent"]
    D5 -- "Khách hủy / Trả hàng" --> D6["POST /checkout/void: Đánh dấu Voided + Hoàn BudgetRefunded & Tồn FlashSale"]

    %% Hau kiem trao giai, Thue & Quyet toan
    A8 --> E1["Tạo hồ sơ nhận giải: Claim = PendingVerification (SLA 30 ngày)"]
    E1 --> E2{"Giá trị giải > 10.000.000đ?"}
    E2 -- "Có" --> E3["Thu CCCD/MST + Tính & Khấu trừ 10% Thuế TNCN (TK 3335)"]
    E2 -- "Không" --> E4["Xác minh SĐT/OTP & Giao quà (Shipping -> Claimed)"]
    E3 --> E4
    E1 -- "Quá 30 ngày / Gian lận" --> E5["Chuyển Forfeited: Hoàn suất (nếu đang chạy) hoặc tính nộp 50% NSNN"]

    %% Dong bo & Quyet toan
    D5 --> F1{"BudgetSpent + Reserved >= 100% Cap?"}
    A8 --> F1
    F1 -- "Có" --> F2["Budget Circuit Breaker: Auto-Pause Chiến dịch + Cảnh báo"]
    F1 -- "Không" --> F3["Tiếp tục chạy đến ToDateTime -> Ended"]
    F2 --> F3
    E4 --> F3
    E5 --> F3
    F3 --> F4["Chốt Quyết toán Chiến dịch (Settled) -> Đẩy Outbox sang Kế toán / e-Invoice"]
```

---

### 2.2. Hệ thống 5 Máy trạng thái (State Machines) & Điều kiện Chuyển trạng thái

#### 1) Máy trạng thái Chiến dịch (`CampaignStatus`)
| Trạng thái | Được phép chuyển sang | Điều kiện Guard bắt buộc (Backend Validation) | Ngoại lệ / Hành động tự động |
|---|---|---|---|
| `Draft` (0) | `PendingApproval`, `Cancelled` | `ToDateTime > FromDateTime`; `LoseWeight >= 0`; có >= 1 `Prize` / `PromotionRule` / `FlashSaleItem` / `Bundle` | Cho phép Sửa toàn phần, Xóa mềm, Nhân bản |
| `PendingApproval` (1) | `Approved`, `Draft` (Trả sửa) | `ApproverId != CreatorId` (bắt buộc Maker-Checker); nếu `BudgetCap >= 100.000.000đ` hoặc `HasLuckyWheel == true` bắt buộc có `TradeDeptNotificationNo` | SLA duyệt tối đa **24h**; từ chối bắt buộc nhập `RejectReason` |
| `Approved` (2) | `Scheduled`, `Running`, `Cancelled` | Nếu `NowUtc7 < FromDateTime` -> `Scheduled`; nếu nằm trong khung chạy -> `Running` | Tự động tạo bản ghi khởi tạo trên `BudgetLedger` |
| `Scheduled` (3) | `Running`, `Cancelled` | Job nền kích hoạt khi `NowUtc7 >= FromDateTime` | Cho phép chuẩn bị `SerialBatch` và `VoucherBatch` trước giờ G |
| `Running` (4) | `Paused`, `Ended` | Còn hiệu lực thời gian và `AvailableBudget > 0` | **Auto-Pause** tức thì khi `BudgetSpent + BudgetReserved >= BudgetCap` (với `BudgetCap > 0`) hoặc có `Critical FraudAlert` |
| `Paused` (5) | `Running`, `Ended` | Khắc phục sự cố hoặc đã được `FinanceApprover` duyệt tăng `BudgetCap` | Chặn lượt quay/đặt mới; vẫn cho phép hoàn tất thanh toán các đơn đã `Reserved` trước đó |
| `Ended` (6) | `Settled` | Hết hạn `ToDateTime` hoặc chủ động đóng; tất cả `StockReservation` đang giữ đã hết hạn/giải phóng | Job chuyển toàn bộ `Voucher` chưa đổi sang `Expired` |
| `Settled` (7) | *(Trạng thái cuối)* | Đã khóa quyết toán sau thời hạn 30 ngày nhận giải, chốt thuế TNCN (TK 3335) & nghĩa vụ NSNN 50% | Bất biến hoàn toàn (Read-only vĩnh viễn cho kiểm toán) |
| `Cancelled` (8) | *(Trạng thái cuối)* | Chỉ hủy khi chưa phát sinh bất kỳ `Entry (Win)` hoặc `Voucher (Redeemed)` nào | Hủy toàn bộ tem/voucher chưa dùng sang `Voided`/`Revoked` |

#### 2) Máy trạng thái Voucher (`VoucherStatus`)
| Trạng thái | Được phép chuyển sang | Guard & Tác động Ngân sách |
|---|---|---|
| `Draft` (0) | `Generated`, `Revoked` | Tạo từ `VoucherBatch` |
| `Generated` (1) | `Issued`, `Expired`, `Revoked` | Sẵn sàng trong kho mã chưa phát cho khách |
| `Issued` (2) | `Reserved`, `Redeemed`, `Expired`, `Revoked` | Đã gán cho khách (`AssignedCustomerPhone`/`CustomerId`) hoặc phát hành công khai |
| `Reserved` (3) | `Redeemed`, `Issued` | Khóa tạm thời theo `OrderRef` trong **TTL 15 phút**; ghi bút toán `Reserve` vào `BudgetLedger`. Hết 15p job trả về `Issued` + hoàn `Reserve`. |
| `Redeemed` (4) | `Voided` | Đã áp dụng thành công vào đơn hàng hoàn tất (`OrderRef`); chuyển bút toán sang `Spend`. |
| `Voided` (5) | *(Trạng thái cuối)* | Đơn hàng bị hoàn/hủy sau thanh toán -> ghi bút toán `Refund` vào `BudgetLedger`; mã cũ khóa vĩnh viễn (không tái sử dụng nếu nghi lạm dụng, hoặc cấp mã đền bù mới). |
| `Expired` (6) | *(Trạng thái cuối)* | Job nền tự chuyển khi `NowUtc7 > ExpiresAt`. |
| `Revoked` (7) | *(Trạng thái cuối)* | Admin/FraudOfficer thu hồi khẩn cấp do phát nhầm hoặc gian lận. |

#### 3) Máy trạng thái Trao giải Thưởng (`ClaimStatus`)
| Trạng thái | Chuyển sang được | Điều kiện bắt buộc & Tuân thủ |
|---|---|---|
| `None` (0) | *(Chỉ cho `PlayResult.Lose`)* | Không phát sinh hồ sơ nhận thưởng |
| `PendingVerification` (1) | `Verified`, `Forfeited` | Mới trúng thưởng, giữ chỗ 30 ngày; gửi tin ZNS/SMS hướng dẫn xác minh |
| `Verified` (2) | `TaxWithheld`, `Shipping`, `Forfeited` | Đã kiểm tra tem gốc / hóa đơn / OTP; nếu `Prize.Value > 10.000.000đ` **bắt buộc** qua `TaxWithheld` |
| `TaxWithheld` (3) | `Shipping`, `Forfeited` | Đã nhập `IdCardNo` (CCCD), `TaxCode` (MST), khấu trừ `10% * (Value - 10tr)` và phát hành chứng từ khấu trừ thuế điện tử |
| `Shipping` (4) | `Claimed`, `Forfeited` | Đã tạo vận đơn giao quà (tích hợp `MiniWMS` xuất kho quà tặng) hoặc hẹn nhận tại điểm bán |
| `Claimed` (5) | *(Trạng thái cuối)* | Khách ký xác nhận biên bản nhận giải (e-Sign/OTP hoặc ảnh chụp bàn giao) |
| `Forfeited` (6) | *(Trạng thái cuối)* | Quá SLA 30 ngày không nhận hoặc phát hiện gian lận. Hoàn suất nếu chiến dịch đang chạy, hoặc hạch toán nộp 50% NSNN nếu đã kết thúc |

#### 4) Máy trạng thái Tem Dự thưởng (`SerialCodeStatus`)
- `Unissued` (Mới sinh lô, chưa kích hoạt in/dán) -> `Issued` (Đã xuất xưởng / gán SKU / đại lý) -> `Used` (Đã quét quay 1 lần gắn `UsedEntryId`) | `Voided` (Hủy lô tem bị lỗi in hoặc mất cắp). **Chặn tuyệt đối mọi mã không ở trạng thái `Issued` tại cổng `/api/play`.**

#### 5) Máy trạng thái Giữ chỗ Flash Sale (`ReservationStatus`)
- `Active` (Khóa tồn kho `FlashSaleItem.ReservedQty` +1 trong 15 phút gắn `OrderRef`) -> `Confirmed` (`SoldQty` +1, `ReservedQty` -1 khi thanh toán thành công) | `Released` (Khách chủ động hủy đơn) | `Expired` (Job tự giải phóng sau 15 phút).

---

### 2.3. 8 Luồng Nghiệp vụ Hằng ngày & Xử lý Ngoại lệ (Edge Cases)

1. **Luồng A — Thiết lập Luật Khuyến mãi Giỏ hàng & Kiểm thử Ma trận Xếp chồng (`Stacking`)**:
   - Người vận hành tạo `PromotionRule` (VD: *Giảm 10% tối đa 150.000đ cho đơn từ 1.000.000đ*, hoặc *Mua 2 Lọc nhớt tặng 1 Nước rửa kính*) và gán vào `StackingGroup`.
   - Cấu hình `StackingMatrix`: quy định hai nhóm `Rule` và `Voucher` có được cộng dồn (`Stackable`), loại trừ lẫn nhau (`Exclusive` — hệ thống tự chọn phương án giảm nhiều nhất `BestDiscount` hoặc theo `Priority`), hay xếp tầng tuần tự (`Cascade` — tính % giảm trên giá sau khi đã áp ưu đãi tầng 1).
   - **Edge case**: Nếu 1 SKU vừa nằm trong `FlashSaleSlot` đang chạy vừa nằm trong `PromotionRule` giảm 20%, hệ thống mặc định kích hoạt khóa bảo vệ biên lợi nhuận (`MarginGuard`: không áp thêm chiết khấu trên sản phẩm Flash Sale trừ khi bật cờ `AllowStackWithFlashSale`).

2. **Luồng B — Phê duyệt Chiến dịch 2 cấp & Kê khai Sở Công Thương**:
   - Khi `BudgetCap > 20.000.000đ` hoặc có thay đổi `BudgetCap` tăng thêm giữa chừng, hệ thống tạo `ApprovalRequest` chờ `FinanceApprover`.
   - Nếu là chương trình quay số may rủi hoặc tổng giá trị >= `100.000.000đ`, UI bắt buộc nhập `TradeDeptNotificationNo` (Số công văn Sở Công Thương/Bộ Công Thương) và kiểm tra trần giảm giá không vượt **50%** giá bán bình thường (trừ khi tích chọn `IsConcentratedPromo` cho tháng khuyến mãi tập trung quốc gia).

3. **Luồng C — Phát hành Lô Tem Chống giả & Quay thưởng Chống Bot / Chống Overspend**:
   - Sinh lô tem 12 ký tự Base32 (loại bỏ `0/O`, `1/I/L` tránh đọc nhầm) kèm 4 ký tự HMAC-SHA256 chống dò đoán.
   - Khi người tiêu dùng truy cập `/p/{campaignCode}` (100% React SPA), nhập mã tem + SĐT + tích chọn đồng ý điều khoản bảo mật NĐ 13/2023.
   - Server kiểm tra tuần tự trong 1 transaction: (1) Blacklist & Rate limit; (2) Tem tồn tại ở trạng thái `Issued`; (3) Chưa có trong `Entries`; (4) Chống brute-force (sai >= 5 lần/5 phút -> khóa 30 phút); (5) Khóa nguyên tử `SerialCode -> Used`, `Prize.Awarded + 1`, `Campaign.BudgetSpent + Value` đồng thời.
   - **Edge case**: Nếu 200 người quay cùng giây cho giải cuối cùng, SQL `WHERE Awarded < Quantity AND (BudgetCap = 0 OR BudgetSpent + BudgetReserved + @val <= BudgetCap)` chỉ cho phép đúng 1 giao dịch thành công; 199 giao dịch còn lại tự động fallback về giải tiếp theo còn ngân sách hoặc trả về kết quả khuyến khích/trượt mà không bao giờ báo lỗi crash `500` hay âm kho giải.

4. **Luồng D — Đặt hàng Flash Sale Khung giờ vàng & Giải phóng Giữ chỗ 15 phút**:
   - Đúng `12:00:00` (UTC+7), `FlashSaleSlot` tự mở. Khách hàng thêm SKU vào đơn và bấm thanh toán -> POS/Web gọi `POST /api/v1/checkout/reserve`.
   - Hệ thống kiểm tra nguyên tử `AllocatedQty - ReservedQty - SoldQty >= Qty` **VÀ** kiểm tra tổng đã mua của `CustomerId/Phone` không vượt `MaxQtyPerCustomer` (chống dùng nhiều đơn nhỏ gom hết suất Flash Sale).
   - **Edge case**: Khách bỏ giỏ không thanh toán -> sau 15 phút, `ReservationSweeper` thu hồi suất giữ chỗ trả lại cho khách tiếp theo săn deal.

5. **Luồng E — Đánh giá Giỏ hàng (`Evaluate -> Reserve -> Commit -> Void`)**:
   - Mọi kênh bán (`MiniSales`, POS, Web, App) đều dùng chung 1 API `POST /api/v1/cart/evaluate` (Stateless Dry-Run) để hiển thị chi tiết từng dòng giảm giá và tổng thanh toán dự kiến trước khi chốt đơn.
   - Khi khách trả hàng / hủy đơn sau khi đã thanh toán: hệ thống nguồn gọi `POST /api/v1/checkout/void` kèm `OrderRef` -> `MiniPromo` chuyển Voucher thành `Voided`, ghi bút toán `Refund` vào `BudgetLedger` để cộng lại hạn mức ngân sách còn lại của chiến dịch, đồng thời tăng bộ đếm `CancelAbuse` của khách hàng đó (nếu hủy > 3 lần/tháng sau khi nhận quà tặng kèm -> đẩy cảnh báo gian lận).

6. **Luồng F — Thẩm định Trúng thưởng > 10 triệu đồng & Khấu trừ 10% Thuế TNCN**:
   - Giải thưởng `> 10.000.000đ` tự động gắn cờ `PitTaxRequired = true`. Ví dụ giải **Xe máy Honda 30.000.000đ**: hệ thống tính ngay `Phần thu nhập tính thuế = 30.000.000 - 10.000.000 = 20.000.000đ`; `Thuế TNCN 10% = 2.000.000đ`; `Giá trị thực nhận = 28.000.000đ` (hoặc khách nộp 2.000.000đ tiền thuế trước khi nhận xe).
   - Yêu cầu nhập đủ Số CCCD (12 số), Mã số thuế cá nhân, ảnh biên bản ký nhận; kết xuất XML/PDF chứng từ khấu trừ thuế TNCN.

7. **Luồng G — Cơ chế Đảo ngược khi Hủy giải quá hạn (`Forfeit SLA 30 ngày`)**:
   - Sau ngày kết thúc chiến dịch 30 ngày, những lượt trúng còn ở `PendingVerification` tự chuyển `Forfeited`.
   - Nếu chiến dịch là chương trình khuyến mãi mang tính may rủi (quay số) theo NĐ 81/2018, phần giá trị giải không có người nhận được tổng hợp tự động vào bảng kê **50% giá trị giải thưởng phải nộp Ngân sách Nhà nước** trong `TradeDeptFiling`.

8. **Luồng H — Tích hợp Liên ứng dụng (Cross-App Handoffs)**:

| Hệ thống tích hợp | Chiều giao tiếp | Sự kiện / Hợp đồng API trao đổi |
|---|---|---|
| **`MiniSales` / POS** | Đồng bộ (REST + API Key) | Gọi `POST /api/v1/cart/evaluate`, `reserve`, `commit`, `void` trong luồng tạo & hủy đơn hàng. |
| **`MiniInventory` (`MiniWMS`)** | REST + Outbox Webhook | Đồng bộ tồn kho khả dụng trước khi mở `FlashSaleItem`/`Bundle`; nhận webhook trừ tồn kho quà tặng vật lý khi `ClaimStatus -> Shipping`. |
| **`MiniCRM` / `MiniLoyalty`** | REST + Outbox Webhook | Đồng bộ danh sách `CustomerSegment`; nhận điểm thưởng/lượt quay khi khách hoàn tất đơn hàng; ghi lịch sử nhận voucher/trúng giải vào hồ sơ khách hàng. |
| **`QinvoiceLite` / `MiniAccounting`** | Outbox Webhook | Phân tách số liệu **Chiết khấu thương mại (TK 5211)** vs **Hàng khuyến mãi/Voucher tặng (TK 641)** vs **Thuế TNCN phải nộp (TK 3335)** để xuất hóa đơn GTGT 0đ hoặc giảm giá trên hóa đơn điện tử TT78 / NĐ 70/2025. |
| **`MiniNotify`** | Outbox Webhook | Gửi Zalo ZNS / SMS OTP xác nhận trúng thưởng, mã Voucher vừa phát hành, nhắc nhở hạn nhận giải ngày thứ 15 và 25. |
| **`MiniSSO`** | OIDC / JWT | Xác thực người dùng nội bộ, ánh xạ vai trò RBAC (`PromoManager`, `FinanceApprover`, `FraudOfficer`, v.v.) và phạm vi `OrgId` / `BranchId`. |

---

## Section 3: Hệ thống Màn hình Master Data & Tác nghiệp Bắt buộc (100% Pure React SPA)

### 3.1. Chuẩn Kiến trúc UI/UX & Sidebar 100% React SPA (Xóa bỏ hoàn toàn Razor & HTML phụ)

- **Triệt tiêu hoàn toàn Razor View (`.cshtml`)**: Toàn bộ 8 tệp `.cshtml` trong `Views/` và 5 MVC Controller cũ trong `Controllers/Controllers.cs` (`LegacyController`, `CampaignController`, `EntryController`, `PlayController`, `OrgController`) phải bị gỡ bỏ. Chỉ giữ `HomeController` hoặc `MapFallbackToFile("index.html")` để phục vụ duy nhất file shell React `wwwroot/index.html`.
- **Không `<iframe>`, không HTML tĩnh**: Cổng quay thưởng công khai dành cho người tiêu dùng (`/p/:campaignCode`) và màn hình Chuyển đổi Tổ chức / Chi nhánh (`/orgs`) đều được render bằng React Component thuần túy trong `clientapp/src/`.
- **Quy chuẩn bắt buộc trên MỌI màn hình Master & Tác nghiệp**:
  1. **Hiển thị trực tiếp trên Sidebar phân nhóm rõ ràng + ô lọc nhanh menu**:
     - Nhóm 1 (*Tổng quan & BI*): Bảng điều khiển Tổng quan (`/`), Trung tâm Báo cáo Quản trị (`/reports`).
     - Nhóm 2 (*Chiến dịch & Luật KM*): Chiến dịch Khuyến mãi (`/campaigns`), Bộ Quy tắc & Bậc thang (`/rules`), Ma trận Xếp chồng (`/stacking`), Hàng đợi Phê duyệt (`/approvals`).
     - Nhóm 3 (*Flash Sale & Combo*): Khung giờ Flash Sale (`/flash-sales`), Gói Combo & Bundle (`/bundles`), Giả lập Tính giá Giỏ hàng (`/simulator`).
     - Nhóm 4 (*Quay thưởng & Kho Tem*): Cơ cấu Giải thưởng (`/prizes`), Kho Lô Tem Chống giả (`/serial-batches`), Lịch sử Lượt chơi (`/entries`), Cổng Quay thưởng Công khai (`/p/:code`).
     - Nhóm 5 (*Voucher, Trao giải & Kiểm soát*): Kho Lô & Mã Voucher (`/vouchers`), Trung tâm Trao giải & Thuế TNCN (`/claims`), Quy tắc Chống gian lận & Audit (`/fraud-audit`).
     - Nhóm 6 (*Danh mục Hệ thống*): Tổ chức & Chi nhánh (`/orgs`), Phân khúc Khách hàng (`/segments`).
  2. **CRUD thật xuống DB** (Thêm, Sửa, Xóa mềm, Nhân bản, Khóa/Mở, Toast thông báo kết quả, không nuốt lỗi).
  3. **Tìm kiếm + Bộ lọc đa tiêu chí + Phân trang bắt buộc** (`15 / 25 / 50` dòng/trang, hiển thị chính xác `Trang X / Y · Tổng N bản ghi`).
  4. **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF` (`PdfSharpCore` + `DejaVu Sans`)** đặt ngay thanh công cụ đầu trang chủ (`vc-subbar`) và thanh công cụ của từng màn hình danh sách/chi tiết.
  5. **Chuẩn hiển thị `1440×900`**: `scrollWidth <= clientWidth` (tuyệt đối không tràn ngang), chữ số tiền tệ/tỷ lệ căn phải (`tabular-nums`), trạng thái có màu sắc phân biệt nhất quán.

---

### 3.2. Chi tiết 10 Bảng & Màn hình Master Data Cốt lõi (Full 1:1 Columns & FKs)

#### **M01 — Danh mục Tổ chức & Chi nhánh / Kênh bán (`Orgs` & `TenantBranches`)**
*(Thay thế Razor `Views/Org/Index.cshtml`, nâng cấp lên mô hình đa chi nhánh & đa kênh)*
- **Bảng `Orgs`** (Mở rộng): `Id` (`uuid PK`), `Code` (`varchar(32) UNIQUE`), `Name` (`nvarchar(200)`), `TaxCode` (`varchar(20)` — MST doanh nghiệp xuất chứng từ khấu trừ thuế), `ApiKeyHash` (`varchar(128)`), `ApiKeyPrefix` (`varchar(16)`), `IsActive` (`bool`), `CreatedAt` (`timestamp`).
- **Bảng `TenantBranches`** (Mới):
  - `Id` (`serial/int PK`), `OrgId` (`uuid FK -> Orgs.Id`), `BranchCode` (`varchar(32)`), `BranchName` (`nvarchar(200)`), `ChannelType` (`enum: POS | Showroom | Web | MobileApp | Shopee | TikTok | ZaloOA | B2B`), `Region` (`nvarchar(64)` — Bắc/Trung/Nam), `WarehouseCode` (`varchar(32)` — liên kết `MiniWMS`), `ManagerPhone` (`varchar(20)`), `IsActive` (`bool`), `CreatedAt` (`timestamp`).
- **Unique Index**: `(OrgId, BranchCode)`.
- **Tính năng UI**: Chuyển Tenant trực tiếp trên React, tạo mới/chỉnh sửa/vô hiệu hóa chi nhánh, tạo/xoay vòng `API Key` (chỉ hiển thị khóa đầy đủ 1 lần lúc tạo, danh sách hiển thị dạng che `promo_****a91f`), tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

#### **M02 — Danh mục Chiến dịch Khuyến mãi & Ngân sách (`Campaigns`)**
*(Nâng cấp toàn diện thực thể `Campaign` hiện tại)*
- **Bảng `Campaigns`**:
  - Khóa & Định danh: `Id` (`int PK`), `OrgId` (`uuid FK`), `Code` (`varchar(40) UNIQUE`), `Name` (`nvarchar(200)`), `Description` (`nvarchar(1000)`), `CampaignType` (`enum: LuckyWheel=0 | VoucherPool=1 | CartRule=2 | BundleCombo=3 | FlashSale=4 | Hybrid=5`).
  - Phạm vi & Thời gian: `ChannelScope` (`varchar(200)` — danh sách kênh áp dụng hoặc `ALL`), `BranchScopeJson` (`jsonb`), `FromDateTime` (`timestamp`), `ToDateTime` (`timestamp`), `TimezoneOffsetMinutes` (`int`, mặc định `420` = UTC+7).
  - Trạng thái & Phê duyệt: `Status` (`enum 9 trạng thái`), `ApprovalStatus` (`enum: None | Pending | Approved | Rejected`), `ApprovedBy` (`nvarchar(120)`), `ApprovedAt` (`timestamp?`), `RejectReason` (`nvarchar(500)?`).
  - Ngân sách & Xếp chồng: `BudgetCap` (`numeric(18,2)`), `BudgetReserved` (`numeric(18,2)`), `BudgetCommitted` (`numeric(18,2)`), `BudgetSpent` (`numeric(18,2)`), `BudgetRefunded` (`numeric(18,2)`), `BudgetAlert80Sent` (`bool`), `BudgetAlert90Sent` (`bool`), `StackingGroup` (`varchar(50)`), `Priority` (`int`).
  - Tuân thủ Pháp luật & Quay thưởng: `LoseWeight` (`int`), `TradeDeptNotificationNo` (`varchar(100)?` — Số công văn Sở Công Thương), `IsConcentratedPromo` (`bool` — cho phép vượt trần 50% theo NĐ 81/2018), `RuleDocumentUrl` (`varchar(500)?`), `CreatedBy` (`nvarchar(120)`), `UpdatedAt` (`timestamp`), `IsDeleted` (`bool`).
- **Tính năng UI**: Cho phép Thêm/Sửa/Nhân bản (`Clone` toàn bộ giải + luật)/Xóa mềm (`Draft`)/Trình duyệt/Tạm dừng khẩn cấp; thanh tiến độ tiêu thụ ngân sách `(Spent + Reserved) / Cap`; bộ lọc theo Trạng thái, Loại CD, Kênh, Khoảng thời gian; phân trang `15/25/50`; xuất Excel/PDF Quyết toán.

#### **M03 — Danh mục Quy tắc Khuyến mãi Giỏ hàng & Bậc thang (`PromotionRules` & `StackingMatrices`)**
*(Thiếu 100% trong bản hiện tại)*
- **Bảng `PromotionRules`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `RuleCode` (`varchar(40)`), `RuleName` (`nvarchar(200)`), `RuleType` (`enum: PercentDiscount=0 | FixedAmount=1 | TieredSpend=2 | BuyXGetY=3 | FreeShipping=4 | FixedBundlePrice=5`), `MinOrderAmount` (`numeric(18,2)`), `MinQuantity` (`int`), `TierRulesJson` (`jsonb` — VD: `[{"min":500000,"pct":5},{"min":2000000,"pct":12}]`), `DiscountPercent` (`numeric(5,2)`), `DiscountAmount` (`numeric(18,2)`), `MaxDiscountAmount` (`numeric(18,2)`), `TargetSkuFilter` (`text`), `ExcludedSkuFilter` (`text`), `TargetCategoryFilter` (`text`), `GiftSkuCode` (`varchar(64)?`), `GiftQuantity` (`int`), `CustomerSegmentId` (`int? FK -> CustomerSegments.Id`), `Priority` (`int`), `AllowStackWithFlashSale` (`bool`), `IsActive` (`bool`), `CreatedAt` (`timestamp`).
- **Bảng `StackingMatrices`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `GroupA` (`varchar(50)`), `GroupB` (`varchar(50)`), `Policy` (`enum: AllowStack=0 | ExclusiveBestForCustomer=1 | ExclusiveHighestPriority=2 | CascadeSequential=3`), `UpdatedBy` (`nvarchar(120)`), `UpdatedAt` (`timestamp`).
- **Tính năng UI**: Trình dựng điều kiện (Condition Builder), kiểm tra ngay cảnh báo vượt trần giảm giá 50% (NĐ 81/2018), bảng ma trận 2 chiều `GroupA x GroupB`, tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

#### **M04 — Danh mục Gói Combo / Bundle Sản phẩm (`Bundles` & `BundleItems`)**
*(Thiếu 100% trong bản hiện tại)*
- **Bảng `Bundles`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `BundleCode` (`varchar(40) UNIQUE`), `BundleName` (`nvarchar(200)`), `OriginalTotalPrice` (`numeric(18,2)`), `BundlePrice` (`numeric(18,2)`), `CostTotalPrice` (`numeric(18,2)` — dùng kiểm soát MarginGuard), `MaxBundleQuota` (`int`), `SoldCount` (`int`), `MaxPerCustomer` (`int`), `ValidFrom` (`timestamp`), `ValidTo` (`timestamp`), `IsActive` (`bool`).
- **Bảng `BundleItems`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `BundleId` (`int FK -> Bundles.Id`), `SkuCode` (`varchar(64)`), `SkuName` (`nvarchar(200)`), `UnitPrice` (`numeric(18,2)`), `UnitCost` (`numeric(18,2)`), `RequiredQty` (`int`), `IsGift` (`bool`).
- **Tính năng UI**: Tự động cộng tổng `OriginalTotalPrice`, tính `Tiết kiệm (đ & %)` và `Biên lợi nhuận gộp (%)`, cảnh báo đỏ nếu `BundlePrice < CostTotalPrice` (bán dưới giá vốn), tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

#### **M05 — Danh mục Khung giờ Flash Sale & Hạn mức SKU (`FlashSaleSlots` & `FlashSaleItems`)**
*(Thiếu 100% trong bản hiện tại)*
- **Bảng `FlashSaleSlots`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `SlotCode` (`varchar(40)`), `SlotName` (`nvarchar(160)` — VD: `"Khung giờ Vàng 12h-14h"`), `SlotDate` (`date`), `StartTime` (`time`), `EndTime` (`time`), `Status` (`enum: Scheduled | Active | Ended | Cancelled`), `ReservationTtlMinutes` (`int`, mặc định `15`).
- **Bảng `FlashSaleItems`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `SlotId` (`int FK -> FlashSaleSlots.Id`), `SkuCode` (`varchar(64)`), `SkuName` (`nvarchar(200)`), `OriginalPrice` (`numeric(18,2)`), `FlashPrice` (`numeric(18,2)`), `AllocatedQty` (`int`), `ReservedQty` (`int`), `SoldQty` (`int`), `MaxQtyPerCustomer` (`int`), `SortOrder` (`int`).
- **Bảng `StockReservations`**:
  - `Id` (`uuid PK`), `OrgId` (`uuid FK`), `FlashSaleItemId` (`int FK`), `OrderRef` (`varchar(64)`), `CustomerPhone` (`varchar(20)`), `Quantity` (`int`), `Status` (`enum: Active | Confirmed | Released | Expired`), `ExpiresAt` (`timestamp`), `CreatedAt` (`timestamp`).
- **Tính năng UI**: Thanh tiến độ tồn kho từng SKU (`Sold / Reserved / Allocated`), tự động cảnh báo khi tỷ lệ giảm > 50% hoặc tồn kho thực bên `MiniWMS` thấp hơn `AllocatedQty`, tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

#### **M06 — Cơ cấu Giải thưởng & Cấu hình Vòng quay Gamification (`Prizes` & `SpinWallets`)**
*(Nâng cấp từ `Prize` hiện tại)*
- **Bảng `Prizes`** (Mở rộng):
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `Tier` (`nvarchar(60)`), `Name` (`nvarchar(200)`), `PrizeType` (`enum: Physical=0 | Voucher=1 | LoyaltyPoints=2 | Cashback=3 | LoseSlot=4`), `Value` (`numeric(18,2)`), `Quantity` (`int`), `Reserved` (`int`), `Awarded` (`int`), `Forfeited` (`int`), `Weight` (`int`), `DailyMaxQuota` (`int?` — giới hạn nhả giải/ngày), `AwardedToday` (`int`), `LastAwardDate` (`date?`), `PityThreshold` (`int?` — quay trượt N lần chắc chắn trúng), `ColorHex` (`varchar(16)`), `IconName` (`varchar(32)`), `LinkedVoucherBatchId` (`int? FK -> VoucherBatches.Id`), `IsDeleted` (`bool`).
- **Bảng `SpinWallets`** (Mới):
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `CustomerKey` (`varchar(64)` — SĐT hoặc CustomerId), `AvailableSpins` (`int`), `UsedSpins` (`int`), `ConsecutiveLoseCount` (`int` — đếm Pity), `UpdatedAt` (`timestamp`).
- **Tính năng UI**: CRUD đầy đủ giải thưởng (cho phép sửa/xóa khi `Draft`, khi `Running` chỉ được tăng `Quantity` có phê duyệt), xem trước trực quan vòng quay SVG (Preview Wheel) kèm bảng tỷ lệ xác suất thực tế `%` của từng ô, tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

#### **M07 — Kho Lô & Mã Tem Dự thưởng Chống giả (`SerialBatches` & `SerialCodes`)**
*(Thiếu 100% — lấp lỗ hổng bảo mật lớn nhất của `PlayAsync`)*
- **Bảng `SerialBatches`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `BatchCode` (`varchar(40) UNIQUE`), `BatchName` (`nvarchar(200)`), `Prefix` (`varchar(12)`), `CodeLength` (`int`), `TotalGenerated` (`int`), `IssuedCount` (`int`), `UsedCount` (`int`), `VoidedCount` (`int`), `PrintVendor` (`nvarchar(120)`), `Status` (`enum: Generated | Issued | PartiallyUsed | Closed`), `CreatedBy` (`nvarchar(120)`), `CreatedAt` (`timestamp`).
- **Bảng `SerialCodes`**:
  - `Id` (`bigint PK`), `OrgId` (`uuid FK`), `BatchId` (`int FK -> SerialBatches.Id`), `CampaignId` (`int FK -> Campaigns.Id`), `Code` (`varchar(32)`), `HmacSignature` (`varchar(16)`), `LinkedSkuCode` (`varchar(64)?`), `DistributorCode` (`varchar(40)?`), `Status` (`enum: Unissued=0 | Issued=1 | Used=2 | Voided=3`), `UsedAt` (`timestamp?`), `UsedEntryId` (`int? FK -> Entries.Id`), `VoidReason` (`nvarchar(300)?`).
- **Unique Index**: `(CampaignId, Code)`.
- **Tính năng UI**: Sinh lô tem từ 100 đến 50.000 mã bất đồng bộ, nút `Xuất tệp in tem (.xlsx / CSV)` cho nhà in, nút `Kích hoạt xuất kho (Issue Batch)` theo đại lý/lô hàng, nút `Hủy lô/Hủy tem hỏng (Void)`, tìm kiếm mã tem cụ thể, phân trang `15/25/50`, xuất Excel/PDF.

#### **M08 — Kho Lô & Mã Voucher Đa năng (`VoucherBatches` & `Vouchers`)**
*(Nâng cấp từ `Voucher` hiện tại)*
- **Bảng `VoucherBatches`** (Mới):
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `CampaignId` (`int FK -> Campaigns.Id`), `BatchCode` (`varchar(40) UNIQUE`), `BatchName` (`nvarchar(200)`), `Prefix` (`varchar(16)`), `DiscountType` (`enum: FixedAmount=0 | Percent=1 | FreeShipping=2`), `DiscountValue` (`numeric(18,2)`), `MaxDiscountAmount` (`numeric(18,2)`), `MinOrderAmount` (`numeric(18,2)`), `UsageLimitPerUser` (`int`), `TargetChannelScope` (`varchar(200)`), `AccountingType` (`enum: TradeDiscount5211 | PromoExpense641`), `TotalGenerated` (`int`), `ExpiresAt` (`timestamp`), `CreatedAt` (`timestamp`).
- **Bảng `Vouchers`** (Mở rộng):
  - Bổ sung vào `Voucher` hiện tại: `BatchId` (`int? FK -> VoucherBatches.Id`), `DiscountType` (`enum`), `MaxDiscountAmount` (`numeric(18,2)`), `MinOrderAmount` (`numeric(18,2)`), `AssignedCustomerName` (`nvarchar(150)?`), `AssignedCustomerPhone` (`varchar(20)?`), `ReservedOrderRef` (`varchar(64)?`), `ReservedUntil` (`timestamp?`), `RedeemedOrderRef` (`varchar(64)?`), `RedeemedOrderAmount` (`numeric(18,2)?`), `ActualDiscountApplied` (`numeric(18,2)?`), `VoidedAt` (`timestamp?`), `VoidReason` (`nvarchar(300)?`).
- **Tính năng UI**: Phát hành lô tối đa 10.000 mã/lượt với hậu tố 10–12 ký tự Base32 chống đoán; gán mã trực tiếp cho khách hàng VIP; hỗ trợ kiểm tra điều kiện áp mã, xem lịch sử `Reserve -> Redeem -> Void`; nút `Thu hồi (Revoke/Void)` có nhập lý do; tìm kiếm theo mã/SĐT/OrderRef; phân trang `15/25/50`; xuất Excel/PDF.

#### **M09 — Danh mục Phân khúc Khách hàng & Hạng Thành viên (`CustomerSegments`)**
*(Thiếu 100% trong bản hiện tại)*
- **Bảng `CustomerSegments`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `SegmentCode` (`varchar(40) UNIQUE`), `SegmentName` (`nvarchar(160)`), `TierLevel` (`enum: NewCustomer | Member | Silver | Gold | Diamond | B2B_Dealer | Corporate`), `MinLifetimeSpend` (`numeric(18,2)`), `ChannelPreference` (`varchar(100)`), `MemberCount` (`int`), `SyncSource` (`enum: Manual | MiniCRM | MiniLoyalty`), `LastSyncedAt` (`timestamp?`), `IsActive` (`bool`).
- **Tính năng UI**: CRUD phân khúc, đồng bộ danh sách từ `MiniCRM`/`MiniLoyalty`, chọn phân khúc khi tạo Luật KM hoặc Lô Voucher, tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

#### **M10 — Danh mục Quy tắc Chống gian lận & Danh sách Đen (`FraudRules` & `FraudBlacklists`)**
*(Thiếu 100% trong bản hiện tại)*
- **Bảng `FraudRules`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `RuleCode` (`varchar(40) UNIQUE`), `RuleName` (`nvarchar(200)`), `RuleType` (`enum: PhonePlayVelocity | IpBurst | DeviceFingerprintLimit | InvalidSerialBruteForce | OrderCancelAbuse`), `MaxThreshold` (`int`), `WindowMinutes` (`int`), `ActionOnHit` (`enum: WarnOnly | RequireOtp | TempBlock30m | PermanentBlacklist`), `Severity` (`enum: Low | Medium | High | Critical`), `IsActive` (`bool`).
- **Bảng `FraudBlacklists`**:
  - `Id` (`int PK`), `OrgId` (`uuid FK`), `TargetType` (`enum: Phone | IpAddress | DeviceId | CustomerId`), `TargetValue` (`varchar(128)`), `Reason` (`nvarchar(500)`), `BlockedUntil` (`timestamp?` — null = khóa vĩnh viễn), `HitCount` (`int`), `CreatedBy` (`nvarchar(120)`), `CreatedAt` (`timestamp`).
- **Tính năng UI**: Bật/tắt/tinh chỉnh ngưỡng chặn theo thời gian thực, thêm/gỡ danh sách đen có ghi chú lý do & lịch sử, tìm kiếm, phân trang `15/25/50`, xuất Excel/PDF.

---

### 3.3. Chi tiết 5 Màn hình Tác nghiệp Bắt buộc trên React SPA (`O01–O05`)

1. **O01 — Hàng đợi Phê duyệt (`ApprovalsPage`)**: Hiển thị danh sách yêu cầu duyệt Chiến dịch mới, điều chỉnh tăng `BudgetCap`, hoặc mở khóa chiến dịch đang `Paused`. Kiểm tra tự động điều kiện Maker != Checker và số công văn Sở Công Thương.
2. **O02 — Trung tâm Xác minh Trúng thưởng, Thuế TNCN 10% & Giao quà (`ClaimsFulfillmentPage`)**: Thay thế `EntryDetailDrawer` đơn giản. Cung cấp tab theo dõi theo SLA (`Chờ xác minh`, `Cần thu thuế TNCN >10tr`, `Đang giao`, `Sắp quá hạn 30 ngày`, `Đã hủy giải Forfeited`). Cho phép nhập CCCD, MST, tính thuế 10% phần vượt 10 triệu, in Biên bản trao giải & Chứng từ khấu trừ PDF (`PdfSharpCore`).
3. **O03 — Cổng Quay thưởng Công khai & Giả lập Giỏ hàng (`PublicPlayPage` & `CartSimulatorPage`)**:
   - `/p/:campaignCode`: Thay thế hoàn toàn Razor `Views/Play/Index.cshtml`. Có vòng quay SVG mượt, nhập mã tem thật, checkbox đồng ý PDPD NĐ 13/2023, xác minh OTP nếu giải thưởng lớn.
   - `/simulator`: Cho phép đội Marketing/Sales chọn Kênh bán, Khách hàng, thêm nhiều SKU + số lượng, nhập mã Voucher -> gọi `POST /api/v1/cart/evaluate` để xem bảng giải trình chi tiết từng dòng giảm giá và kiểm chứng ma trận Stacking trước khi công bố chương trình.
4. **O04 — Nhật ký Cảnh báo Gian lận & Sổ cái Ngân sách (`FraudAuditPage` & `BudgetLedgerPage`)**: Theo dõi cảnh báo bất thường theo thời gian thực, nút 1-click đưa vào Blacklist; xem chi tiết từng bút toán `Reserve / Spend / Refund / Adjust` trên `BudgetLedgers` kèm Audit Log ai đã sửa cấu hình chiến dịch/giải thưởng.
5. **O05 — Trung tâm Đồng bộ Webhook & Outbox (`IntegrationsWebhookPage`)**: Giám sát hàng đợi `OutboxEvents` đẩy sang `MiniSales`, `MiniWMS`, `MiniCRM`, `QinvoiceLite`; hỗ trợ nút `Gửi lại (Retry)` các webhook thất bại.

---

## Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI

Tất cả **10 Báo cáo (`R01–R10`)** dưới đây phải hiển thị trong phân hệ **Trung tâm Báo cáo Quản trị (`/reports`)** của React SPA, có đầy đủ bộ lọc (`Từ ngày - Đến ngày`, `Chiến dịch`, `Chi nhánh`, `Kênh bán`), biểu đồ trực quan, khả năng **Drill-down** xuống danh sách giao dịch gốc (có phân trang `15/25/50`), và nút **`Xuất Excel (.xlsx)` / `In / Tải PDF` (`PdfSharpCore` + `DejaVu Sans`)**.

| Mã | Tên Báo cáo | Chỉ số KPI & Công thức Toán học Chính xác | Biểu đồ & Drill-down |
|---|---|---|---|
| **R01** | **Báo cáo Hiệu quả Doanh thu & ROI Chiến dịch** | - `GMV_Promo` = $\sum \text{Giá trị đơn sau VAT có áp dụng KM/Voucher/FlashSale}$<br>- `Promo_Cost` = $\sum \text{Tiền giảm giá} + \sum \text{Giá trị giải thưởng đã trao} + \sum \text{Giá vốn quà tặng}$<br>- `Promo_Cost_Ratio (%)` = $\frac{\text{Promo\_Cost}}{\text{GMV\_Promo}} \times 100$<br>- `Incremental_AOV_Lift (%)` = $\frac{\text{AOV}_{\text{Promo}} - \text{AOV}_{\text{Baseline}}}{\text{AOV}_{\text{Baseline}}} \times 100$<br>- `Net_ROI (%)` = $\frac{(\text{Lợi nhuận gộp đơn KM} - \text{Promo\_Cost})}{\text{Promo\_Cost}} \times 100$ | Grouped Bar Chart so sánh `GMV_Promo` vs `Promo_Cost` theo chiến dịch & kênh bán -> Click để drill-down từng đơn hàng |
| **R02** | **Báo cáo Kiểm soát Ngân sách & Dự báo Cháy trần (`Burn-Rate`)** | - `Available_Budget` = $\text{BudgetCap} - (\text{BudgetReserved} + \text{BudgetSpent} - \text{BudgetRefunded})$<br>- `Utilization_Rate (%)` = $\frac{\text{BudgetReserved} + \text{BudgetSpent} - \text{BudgetRefunded}}{\text{BudgetCap}} \times 100$<br>- `Daily_Burn_Rate` = $\frac{\text{BudgetSpent} - \text{BudgetRefunded}}{\text{Số ngày đã chạy}}$<br>- `Estimated_Days_Left` = $\frac{\text{Available\_Budget}}{\text{Daily\_Burn\_Rate}}$ | Progress Gauge (ngưỡng màu 80% vàng, 90% cam, 100% đỏ) + Line Chart chi tiêu lũy kế theo ngày -> Drill-down vào `BudgetLedgers` |
| **R03** | **Báo cáo Phễu Chuyển đổi Voucher & Tỷ lệ Rò rỉ (`Breakage`)** | - `Distribution_Rate (%)` = $\frac{\text{Issued}}{\text{Generated}} \times 100$<br>- `Redemption_Rate (%)` = $\frac{\text{Redeemed}}{\text{Issued}} \times 100$<br>- `Void_Rate (%)` = $\frac{\text{Voided}}{\text{Redeemed} + \text{Voided}} \times 100$<br>- `Breakage_Rate (%)` = $\frac{\text{Expired}}{\text{Issued}} \times 100$ | Funnel Chart 5 bước (`Generated -> Issued -> Reserved -> Redeemed -> Voided`) -> Click từng tầng xem danh sách mã |
| **R04** | **Báo cáo Hiệu suất Flash Sale & Tỷ lệ Rơi giỏ (`Cart Abandonment`)** | - `Sell_Through_Rate (%)` = $\frac{\text{SoldQty}}{\text{AllocatedQty}} \times 100$<br>- `Reservation_Expiry_Rate (%)` = $\frac{\text{ExpiredReservations}}{\text{TotalReservations}} \times 100$<br>- `Peak_GMV_Per_Minute` = $\frac{\text{GMV Khung giờ}}{\text{Thời lượng phút}}$ | Bar Chart so sánh các khung giờ (`12h` vs `20h`) -> Drill-down chi tiết từng SKU & danh sách `StockReservations` |
| **R05** | **Báo cáo Quyết toán Giải thưởng, Thuế TNCN 10% & Nghĩa vụ NSNN** | - `PIT_Tax_Amount` (từng lượt trúng) = $\max(0,\; \text{PrizeValue} - 10.000.000) \times 10\%$<br>- `Net_Awarded_Value` = $\text{PrizeValue} - \text{PIT\_Tax\_Amount}$<br>- `Unclaimed_State_Duty_50` (NĐ 81/2018 quay số) = $\sum(\text{Giải Forfeited quá hạn 30 ngày}) \times 50\%$ | Stacked Bar (Đã trao / Chờ thuế TNCN / Đang giao / Forfeited) -> Xuất Bộ Quyết toán PDF có 3 chữ ký & bảng kê nộp thuế |
| **R06** | **Báo cáo Hiệu quả Gói Combo / Bundle & Sức kéo Giỏ hàng** | - `Bundle_Attach_Rate (%)` = $\frac{\text{Số đơn chứa ít nhất 1 Bundle}}{\text{Tổng số đơn}} \times 100$<br>- `Bundle_Gross_Margin (%)` = $\frac{\text{BundlePrice} - \sum(\text{UnitCost} \times \text{RequiredQty})}{\text{BundlePrice}} \times 100$ | Scatter Plot (Tỷ lệ gắn giỏ vs Biên lợi nhuận Combo) -> Drill-down các SKU bán kèm hiệu quả nhất |
| **R07** | **Báo cáo Tỷ lệ Sử dụng Kho Tem Dự thưởng & Độ phủ Đại lý** | - `Serial_Activation_Rate (%)` = $\frac{\text{UsedCount}}{\text{IssuedCount}} \times 100$<br>- `Time_To_Scan_Avg` = $\text{AVG}(\text{UsedAt} - \text{BatchIssuedAt})$ | Biểu đồ theo Lô tem (`SerialBatch`) & Mã đại lý (`DistributorCode`) -> Phát hiện vùng tiêu thụ chậm hoặc vùng quét bất thường |
| **R08** | **Báo cáo Giám sát Bất thường & Ma trận Chống gian lận (`Fraud Matrix`)** | - `Invalid_Attempt_Rate (%)` = $\frac{\text{Số lượt quét tem sai / giả}}{\text{Tổng lượt gọi API Play}} \times 100$<br>- `Abuse_Cancel_Rate (%)` = $\frac{\text{Số đơn Voided sau khi nhận KM}}{\text{Tổng số đơn có KM}} \times 100$<br>- `Composite_Fraud_Score` = $0.3 \times \text{VelocityHit} + 0.3 \times \text{DeviceReuse} + 0.4 \times \text{CancelAbuse}$ | Heatmap theo giờ/kênh phát sinh cảnh báo -> Drill-down danh sách SĐT/IP/Device để chặn ngay |
| **R09** | **Báo cáo Đối soát Hạch toán Kế toán & Hóa đơn Điện tử (`TK 5211 / 641 / 3335`)** | - `TK_5211` (Chiết khấu thương mại giảm trừ doanh thu) = $\sum \text{Giảm giá trên đơn loại TradeDiscount}$<br>- `TK_641` (Chi phí bán hàng KM) = $\sum \text{Voucher tặng loại PromoExpense} + \sum \text{Giá vốn quà tặng}$<br>- `TK_3335` (Thuế TNCN khấu trừ hộ) = $\sum \text{PIT\_Tax\_Amount}$ | Bảng tổng hợp theo Kỳ kế toán & Chi nhánh -> Xuất Excel 3 sheet hạch toán chuẩn đẩy `QinvoiceLite` / MISA |
| **R10** | **Báo cáo So sánh Hiệu suất Gamification & Mức tối ưu Trọng số** | - `Actual_Win_Rate (%)` vs `Theoretical_Win_Rate (%)` = $\frac{\sum \text{Prize.Weight}}{\text{LoseWeight} + \sum \text{Prize.Weight}} \times 100$<br>- `Pity_Trigger_Rate (%)` = $\frac{\text{Số lần trúng nhờ chạm PityThreshold}}{\text{Tổng lượt trúng}} \times 100$ | Dual-Line Chart (Xác suất lý thuyết vs Thực tế mỗi ngày) -> Giúp Marketing cân chỉnh `LoseWeight` và `DailyMaxQuota` |

---

## Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026

### 5.1. Ma trận Phân quyền RBAC & Nguyên tắc Tách nhiệm (`Segregation of Duties — SoD`)

Hệ thống triển khai 6 vai trò chuẩn (`[Authorize(Roles = "...")]` kết hợp JWT/OIDC từ `MiniSSO` và Tenant Isolation kiểm tra `OrgId` thuộc claim của người dùng — chặn triệt để IDOR khi giả mạo header `X-Api-Key`):

| Nhóm Quyền / Chức năng | `SystemAdmin` | `PromoManager` | `FinanceApprover` | `CampaignOperator` | `FraudOfficer` | `PosClient / Viewer` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Quản lý Org, Chi nhánh, Xoay vòng API Key** | Toàn quyền | Xem | Xem | — | — | Xem (Chi nhánh) |
| **Tạo / Sửa / Nhân bản / Xóa mềm Chiến dịch & Luật KM** | Xem | **Tạo / Sửa / Xóa (`Draft`)** | Xem | — | — | Xem |
| **Tạo / Sửa Combo (`Bundle`) & Flash Sale (`Slot`)** | Xem | **Toàn quyền** | Xem | Cập nhật tồn | — | Xem |
| **Trình duyệt Chiến dịch (`Submit Approval`)** | — | **Có** *(Maker)* | — | — | — | — |
| **Phê duyệt / Từ chối / Tăng Trần Ngân sách (`BudgetCap`)** | — | — | **Bắt buộc** *(Checker != Maker)* | — | — | — |
| **Tạm dừng khẩn cấp (`Paused`) khi sự cố / gian lận** | Có | Có | Có | — | **Có (Khẩn cấp)** | — |
| **Sinh lô Tem chống giả (`SerialBatch`) & Lô Voucher** | Xem | Tạo cấu hình lô | Xem | **Sinh, Xuất file in & Gán lô** | Xem | — |
| **Thu hồi / Hủy Voucher (`Void` / `Revoke`)** | Xem | Duyệt hủy lô | Duyệt hoàn tiền | Đề xuất hủy | **Thu hồi gian lận** | — |
| **Xác minh trúng thưởng, Thu thuế TNCN 10% & Trao quà** | — | Xem | **Duyệt chứng từ thuế TNCN** | **Xác minh & Giao quà** | Hậu kiểm giải lớn | — |
| **Xem dữ liệu PII đầy đủ (SĐT, CCCD, MST không che)** | — | Che `***` | Xem khi duyệt thuế | Xem khi giao giải | **Xem đầy đủ** | Che `***` |
| **Cấu hình Rule Anti-Fraud, Blacklist & xem Audit Log** | Cấu hình chung | Xem | Xem | — | **Toàn quyền** | — |
| **Gọi API Cart Evaluate / Reserve / Commit / Void** | — | — | — | — | — | **Service Token (`PosClient`)** |
| **Xuất Báo cáo Excel / PDF (Kể cả Bảng kê Thuế & Kế toán)** | Có | Có (trừ PII thô) | **Đầy đủ (Quyết toán & TK)** | Giới hạn DS giao | Báo cáo Fraud | Xem BI (`Viewer`) |

**Quy tắc Segregation of Duties (SoD) bắt buộc**:
- `CreatorId != ApproverId`: Người tạo chiến dịch hoặc người đề xuất nâng `BudgetCap` **tuyệt đối không thể** tự phê duyệt yêu cầu của chính mình.
- `SerialGenerator != PrizeClaimVerifier`: Người xuất tệp in lô tem không đồng thời là người xác nhận trao các giải Đặc biệt / Giải Nhất (`>= 10.000.000đ`).

---

### 5.2. 12 Quy tắc Tự động hóa (Automation Rules & Background Workers)

| Mã Rule | Tên Quy tắc / Worker | Tần suất / Điều kiện kích hoạt | Hành động Tự động & Bảo vệ Dữ liệu |
|---|---|---|---|
| **AUT-01** | **Lifecycle Scheduler (`UtcNow + 7h`)** | Background Job mỗi **60 giây** | Tự chuyển `Approved/Scheduled -> Running` khi đạt `FromDateTime`, và `Running -> Ended` khi quá `ToDateTime` theo múi giờ Việt Nam (UTC+7). |
| **AUT-02** | **Flash Sale Slot Switcher** | Background Job mỗi **30 giây** | Tự động mở `FlashSaleSlot` đúng giây bắt đầu (`12:00:00`, `20:00:00`) và đóng đúng giờ kết thúc. |
| **AUT-03** | **Reservation TTL Sweeper (15 phút)** | Background Job mỗi **60 giây** | Hủy các bản ghi `StockReservation` và `Voucher.Reserved` có `ExpiresAt < UtcNow`; hoàn trả ngay `FlashSaleItem.ReservedQty` và chuyển Voucher về `Issued`, ghi bút toán đảo `BudgetLedger (Unreserve)`. |
| **AUT-04** | **Voucher Batch Expiry** | Background Job mỗi **15 phút** | Chuyển toàn bộ Voucher ở trạng thái `Generated / Issued` có `ExpiresAt < NowUtc7` sang `Expired`. |
| **AUT-05** | **Budget Circuit Breaker (80% / 90% / 100%)** | Real-time sau mỗi giao dịch `Spend/Reserve` | Tại **80%** & **90%**: gửi cảnh báo ZNS/Email tới `PromoManager` & `FinanceApprover`. Tại **100%**: tự động chuyển chiến dịch sang `Paused` và từ chối mọi giao dịch mới. |
| **AUT-06** | **Time-Slot Prize Pacing** | Real-time trong `PlayAsync` | Nếu `Prize.AwardedToday >= DailyMaxQuota`, loại giải đó ra khỏi tập quay trong ngày hiện tại và mở lại vào `00:00:00` ngày hôm sau (reset `AwardedToday = 0`). |
| **AUT-07** | **Pity Counter Guarantee** | Real-time trong `PlayAsync` | Nếu `SpinWallet.ConsecutiveLoseCount >= PityThreshold`, lượt quay tiếp theo tự động gán `LoseWeight = 0` để đảm bảo khách trúng giải khuyến khích còn ngân sách. |
| **AUT-08** | **Anti-Fraud Velocity Blocker** | Real-time (Redis Sliding Window) | Khi 1 SĐT hoặc 1 IP nhập sai tem `>= 5 lần trong 5 phút`, hoặc 1 SĐT quay `> 3 lần/ngày`: tự động chặn 30 phút (`TempBlock30m`), ghi nhận vào `FraudAlerts`. |
| **AUT-09** | **Order Cancel Abuse Detector** | Event khi nhận `POST /checkout/void` | Nếu 1 tài khoản/SĐT hủy đơn sau khi đã đổi voucher/nhận quà `>= 3 lần trong 30 ngày`, tự động đưa vào danh sách theo dõi và yêu cầu xác thực OTP khi dùng khuyến mãi tiếp theo. |
| **AUT-10** | **Claim SLA Escalation & Auto-Forfeit (30 ngày)** | Background Job mỗi **01:00 AM** | Gửi thông báo nhắc nhận thưởng qua `MiniNotify` tại ngày thứ **15** và **25**. Qua ngày thứ **30** sau khi chiến dịch `Ended` mà chưa hoàn tất xác minh -> chuyển `ClaimStatus = Forfeited`, tạo bản ghi nghĩa vụ nộp NSNN 50%. |
| **AUT-11** | **Config Immutability Guard** | Synchronous Domain Guard | Khi chiến dịch đã ở trạng thái `Running`, cấm giảm `Prize.Quantity` thấp hơn `Awarded`, cấm hạ `BudgetCap` thấp hơn `BudgetSpent + BudgetReserved`, cấm sửa mệnh giá Voucher đã phát hành. |
| **AUT-12** | **Transactional Outbox & Cache Invalidator** | Outbox Worker mỗi **5 giây** | Đẩy sự kiện JSON kèm `X-Hub-Signature-256` tới `MiniSales`, `MiniWMS`, `MiniCRM`, `QinvoiceLite`, `MiniNotify` với cơ chế retry backoff (5s, 30s, 2m, 10m); đồng thời xóa cache Redis liên quan. |

---

### 5.3. Tuân thủ Pháp luật Việt Nam 2026 & Kiểm soát Rủi ro

1. **Nghị định 81/2018/NĐ-CP & Nghị định 128/2024/NĐ-CP (Hoạt động Xúc tiến Thương mại — hiệu lực từ 01/12/2024)**:
   - **Trần khuyến mãi tối đa 50%**: Hệ thống tự động kiểm tra tại màn hình `M03` (Rule), `M04` (Bundle), `M05` (Flash Sale) công thức `DiscountRate = (OriginalPrice - PromoPrice) / OriginalPrice`. Nếu `> 50%`, từ chối lưu trừ khi chiến dịch bật cờ `IsConcentratedPromo = true` (thuộc chương trình khuyến mãi tập trung theo quyết định cơ quan nhà nước cho phép 100%) kèm số hiệu văn bản.
   - **Kê khai / Đăng ký Sở Công Thương & Bộ Công Thương**: Mọi chiến dịch có tổng giá trị giải thưởng/khuyến mãi `>= 100.000.000đ` hoặc tổ chức **quay số trúng thưởng mang tính may rủi** bắt buộc nhập `TradeDeptNotificationNo` trước khi chuyển sang `PendingApproval`/`Running`.
   - **Nghĩa vụ nộp 50% giá trị giải thưởng không có người trúng vào NSNN**: Hệ thống tự động tổng hợp các giải `Forfeited` của chương trình may rủi trên Báo cáo `R05` để Kế toán kê khai nộp 50% giá trị vào Ngân sách Nhà nước trong thời hạn luật định.

2. **Luật Thuế TNCN & Thông tư 111/2013/TT-BTC, Nghị định 123/2020/NĐ-CP, Nghị định 70/2025/NĐ-CP & Thông tư 78/2021/TT-BTC**:
   - **Khấu trừ 10% Thuế TNCN khi trúng thưởng > 10 triệu đồng**: Hệ thống tự động khóa trạng thái trao giải tại `TaxWithheld` với mọi giải có `Value > 10.000.000đ`. Bắt buộc nhập Số CCCD, Mã số thuế cá nhân, lưu giá trị `PitTaxAmount = (Value - 10_000_000) * 0.10` và phát hành dữ liệu chứng từ khấu trừ thuế sang `QinvoiceLite`/`MiniAccounting` (`TK 3335`).
   - **Phân loại chuẩn Hóa đơn Điện tử**:
     - `TradeDiscount` (**Chiết khấu thương mại — TK 5211**): Giảm trực tiếp trên đơn giá hoặc tổng tiền hàng trước thuế GTGT trên hóa đơn bán hàng.
     - `PromoExpense` (**Hàng khuyến mãi / Voucher tặng không thu tiền — TK 641**): Xuất hóa đơn GTGT cho hàng khuyến mãi với giá tính thuế bằng `0` (nếu đã thông báo/đăng ký Sở Công Thương) hoặc tính thuế GTGT đầu ra theo giá bán thông thường (nếu chưa đăng ký).

3. **Nghị định 13/2023/NĐ-CP (Bảo vệ Dữ liệu Cá nhân — PDPD) & Luật Bảo vệ Quyền lợi Người tiêu dùng 2023**:
   - Bắt buộc ghi nhận cờ `ConsentAccepted = true` và timestamp đồng ý khi khách hàng nhập SĐT/CCCD tại cổng `/p/:campaignCode` hoặc lúc xác minh nhận giải.
   - Tự động che ẩn SĐT (`0903***233`) và CCCD (`001200***891`) trên mọi API trả về cho Role không có quyền `ViewRawPII`, cũng như trong các tệp PDF/Excel báo cáo công khai.
   - Cho phép khách hàng xem đầy đủ thể lệ, cơ cấu giải còn lại và xác suất trúng minh bạch ngay trên trang quay thưởng.

---

## Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA — Wave 1/2/3)

> **Chuẩn triển khai Hạ tầng & Build bắt buộc**:
> - **Loại bỏ hoàn toàn `QuestPDF` & `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation`** khỏi `MiniPromo.csproj`; thay thế bằng **`PdfSharpCore`** thuần managed C# (kết hợp `ClosedXML` cho `.xlsx`) để đạt 0 MB native SkiaSharp memory overhead.
> - **Cập nhật `Dockerfile`**: Giữ `libfontconfig1 fonts-dejavu-core` (dùng font `DejaVu Sans` không lỗi dấu tiếng Việt) và bổ sung các biến chống OOM cho container 512MB RAM:
>   `ENV DOTNET_PROCESSOR_COUNT=1`
>   `ENV DOTNET_GCServer=0`
>   `ENV DOTNET_GCHeapHardLimit=0x10000000`
>   `ENV DOTNET_TieredPGO=0`
> - **Build lệnh chuẩn**: Xóa `wwwroot/assets/index-*` cũ -> `cd clientapp && npm run build` -> `dotnet build -c Release -p:LangVersion=12.0` -> `dotnet test`.

---

### 6.1. Wave 1: Lõi Bảo mật, Nguyên tử hóa Ngân sách, Kho Tem Thật & Xóa bỏ 100% Razor MVC

#### 1) DB Schema Delta (Wave 1)
- **Cập nhật bảng `Campaigns`**:
  ```sql
  ALTER TABLE "Campaigns" ADD COLUMN "CampaignType" INT NOT NULL DEFAULT 0;
  ALTER TABLE "Campaigns" ADD COLUMN "ApprovalStatus" INT NOT NULL DEFAULT 0;
  ALTER TABLE "Campaigns" ADD COLUMN "BudgetReserved" NUMERIC(18,2) NOT NULL DEFAULT 0;
  ALTER TABLE "Campaigns" ADD COLUMN "BudgetSpent" NUMERIC(18,2) NOT NULL DEFAULT 0;
  ALTER TABLE "Campaigns" ADD COLUMN "BudgetRefunded" NUMERIC(18,2) NOT NULL DEFAULT 0;
  ALTER TABLE "Campaigns" ADD COLUMN "TradeDeptNotificationNo" VARCHAR(100) NULL;
  ALTER TABLE "Campaigns" ADD COLUMN "IsConcentratedPromo" BOOLEAN NOT NULL DEFAULT FALSE;
  ALTER TABLE "Campaigns" ADD COLUMN "StackingGroup" VARCHAR(50) NOT NULL DEFAULT 'DEFAULT';
  ALTER TABLE "Campaigns" ADD COLUMN "Priority" INT NOT NULL DEFAULT 100;
  ALTER TABLE "Campaigns" ADD COLUMN "ApprovedBy" VARCHAR(120) NULL;
  ALTER TABLE "Campaigns" ADD COLUMN "ApprovedAt" TIMESTAMP NULL;
  ALTER TABLE "Campaigns" ADD COLUMN "RejectReason" VARCHAR(500) NULL;
  ALTER TABLE "Campaigns" ADD COLUMN "CreatedBy" VARCHAR(120) NOT NULL DEFAULT 'system';
  ALTER TABLE "Campaigns" ADD COLUMN "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE;
  ```
- **Cập nhật bảng `Entries` & `Vouchers`**:
  - `Entries`: thêm `SerialCodeId` (`bigint NULL`), `IpAddress` (`varchar(64)`), `DeviceFingerprint` (`varchar(128)`), `ConsentAccepted` (`boolean`), `FraudScore` (`int`).
  - `Vouchers`: thêm `BatchId` (`int NULL`), `DiscountType` (`int DEFAULT 0`), `MaxDiscountAmount` (`numeric(18,2) DEFAULT 0`), `MinOrderAmount` (`numeric(18,2) DEFAULT 0`), `ReservedOrderRef` (`varchar(64) NULL`), `ReservedUntil` (`timestamp NULL`), `RedeemedOrderRef` (`varchar(64) NULL`), `VoidedAt` (`timestamp NULL`), `VoidReason` (`varchar(300) NULL`).
- **Tạo mới 9 bảng Wave 1**:
  1. `TenantBranches` (`Id`, `OrgId`, `BranchCode`, `BranchName`, `ChannelType`, `Region`, `WarehouseCode`, `IsActive`, `CreatedAt`)
  2. `SerialBatches` (`Id`, `OrgId`, `CampaignId`, `BatchCode`, `BatchName`, `Prefix`, `TotalGenerated`, `IssuedCount`, `UsedCount`, `VoidedCount`, `PrintVendor`, `Status`, `CreatedBy`, `CreatedAt`)
  3. `SerialCodes` (`Id`, `OrgId`, `BatchId`, `CampaignId`, `Code`, `HmacSignature`, `LinkedSkuCode`, `DistributorCode`, `Status`, `UsedAt`, `UsedEntryId`, `VoidReason`) — Unique `(CampaignId, Code)`
  4. `VoucherBatches` (`Id`, `OrgId`, `CampaignId`, `BatchCode`, `BatchName`, `Prefix`, `DiscountType`, `DiscountValue`, `MaxDiscountAmount`, `MinOrderAmount`, `UsageLimitPerUser`, `AccountingType`, `TotalGenerated`, `ExpiresAt`, `CreatedAt`)
  5. `BudgetLedgers` (`Id`, `OrgId`, `CampaignId`, `EntryType` [`Reserve|Spend|Refund|Unreserve|CapAdjust`], `Amount`, `BalanceAfter`, `RefType`, `RefId`, `Actor`, `CreatedAt`)
  6. `ApprovalRequests` (`Id`, `OrgId`, `TargetType`, `TargetId`, `ActionType`, `PayloadJson`, `Status`, `RequestedBy`, `RequestedAt`, `ReviewedBy`, `ReviewedAt`, `Comment`)
  7. `FraudRules` (`Id`, `OrgId`, `RuleCode`, `RuleName`, `RuleType`, `MaxThreshold`, `WindowMinutes`, `ActionOnHit`, `Severity`, `IsActive`)
  8. `FraudBlacklists` (`Id`, `OrgId`, `TargetType`, `TargetValue`, `Reason`, `BlockedUntil`, `HitCount`, `CreatedBy`, `CreatedAt`)
  9. `FraudAlerts` & `AuditLogs` (`Id`, `OrgId`, `EntityName`, `EntityId`, `Action`, `OldValuesJson`, `NewValuesJson`, `Actor`, `IpAddress`, `CreatedAt`).

#### 2) Sửa lỗi chí mạng Backend & Chuyển đổi PDF (Wave 1)
- Thay `private static readonly Random _rng = new();` bằng `RandomNumberGenerator.GetInt32(0, total)`.
- Đóng gói `PlayAsync` và `RedeemVoucherAsync` trong `IDbContextTransaction` với SQL atomic guard kiểm tra `BudgetCap` ngay trên câu lệnh `UPDATE Campaigns SET BudgetSpent = BudgetSpent + @val WHERE Id = @id AND (BudgetCap = 0 OR BudgetSpent + BudgetReserved + @val <= BudgetCap)`.
- Bắt buộc `SerialCode` tồn tại ở trạng thái `Issued` mới được tham gia quay số tại `/api/play` & `/api/v1/play`.
- Gắn `AddRateLimiter` cho endpoint `/api/play` (tối đa 10 req/phút/IP) và xác thực `[Authorize]` + Role cho mọi `/api/v1/*` nội bộ; cache mapping `ApiKey -> OrgId` trong `IMemoryCache`/Redis (TTL 5 phút) thay vì mở DI scope mỗi request.
- Xóa toàn bộ thư mục `Views/` và các MVC controller thừa trong `Controllers/Controllers.cs`.
- Viết lại `PromoExportService` dùng **`PdfSharpCore`** (`XGraphics`, `XFont("DejaVu Sans", ...)`, tự động xuống trang theo chiều cao dòng, không load toàn bộ ảnh bitmap vào RAM).
- Hỗ trợ phân trang thống nhất `PagedQuery(string? Q, int Page = 1, int PageSize = 15)` (chỉ cho phép `15 / 25 / 50`) trên toàn bộ endpoint danh sách.

#### 3) API Endpoints & React SPA Pages (Wave 1)
- **Endpoints mới**:
  - `PUT /api/v1/campaigns/{id}`, `DELETE /api/v1/campaigns/{id}`, `POST /api/v1/campaigns/{id}/clone`, `POST /api/v1/campaigns/{id}/submit`, `POST /api/v1/campaigns/{id}/approve`, `POST /api/v1/campaigns/{id}/reject`, `POST /api/v1/campaigns/{id}/pause`.
  - `PUT /api/v1/prizes/{id}`, `DELETE /api/v1/prizes/{id}`.
  - `GET/POST/PUT /api/v1/orgs`, `GET/POST/PUT/DELETE /api/v1/branches`.
  - `GET/POST /api/v1/serial-batches`, `GET /api/v1/serial-batches/{id}/codes`, `POST /api/v1/serial-batches/{id}/issue`, `GET /api/v1/serial-batches/{id}/export.xlsx`, `POST /api/v1/serial-codes/{id}/void`.
  - `POST /api/v1/vouchers/{id}/void`, `GET /api/v1/budget-ledgers`, `GET/POST /api/v1/approvals`, `GET/POST/PUT /api/v1/fraud-rules`, `GET/POST/DELETE /api/v1/fraud-blacklists`, `GET /api/v1/fraud-alerts`, `GET /api/v1/audit-logs`.
- **React SPA Pages**: `OrgBranchesPage` (`/orgs`), `SerialBatchesPage` (`/serial-batches`), `ApprovalsPage` (`/approvals`), `FraudAuditPage` (`/fraud-audit`), `PublicPlayPage` (`/p/:code` thay Razor `/Play/{code}`), cùng nâng cấp `Campaigns`, `Entries`, `Vouchers` có ô tìm kiếm, lọc đa tiêu chí và phân trang `15/25/50`.

---

### 6.2. Wave 2: Promotion Rule Engine, Combo/Bundle, Flash Sale & Gamification Nâng cao

#### 1) DB Schema Delta (Wave 2)
- Tạo mới 9 bảng:
  1. `PromotionRules` (`CampaignId`, `RuleCode`, `RuleName`, `RuleType`, `MinOrderAmount`, `MinQuantity`, `TierRulesJson`, `DiscountPercent`, `DiscountAmount`, `MaxDiscountAmount`, `TargetSkuFilter`, `ExcludedSkuFilter`, `GiftSkuCode`, `GiftQuantity`, `CustomerSegmentId`, `Priority`, `AllowStackWithFlashSale`, `IsActive`)
  2. `StackingMatrices` (`GroupA`, `GroupB`, `Policy` [`AllowStack|ExclusiveBestForCustomer|ExclusiveHighestPriority|CascadeSequential`])
  3. `Bundles` (`CampaignId`, `BundleCode`, `BundleName`, `OriginalTotalPrice`, `BundlePrice`, `CostTotalPrice`, `MaxBundleQuota`, `SoldCount`, `MaxPerCustomer`, `ValidFrom`, `ValidTo`, `IsActive`)
  4. `BundleItems` (`BundleId`, `SkuCode`, `SkuName`, `UnitPrice`, `UnitCost`, `RequiredQty`, `IsGift`)
  5. `FlashSaleSlots` (`CampaignId`, `SlotCode`, `SlotName`, `SlotDate`, `StartTime`, `EndTime`, `Status`, `ReservationTtlMinutes`)
  6. `FlashSaleItems` (`SlotId`, `SkuCode`, `SkuName`, `OriginalPrice`, `FlashPrice`, `AllocatedQty`, `ReservedQty`, `SoldQty`, `MaxQtyPerCustomer`, `SortOrder`)
  7. `StockReservations` (`Id`, `FlashSaleItemId`, `OrderRef`, `CustomerPhone`, `Quantity`, `Status`, `ExpiresAt`, `CreatedAt`)
  8. `CustomerSegments` (`SegmentCode`, `SegmentName`, `TierLevel`, `MinLifetimeSpend`, `MemberCount`, `SyncSource`, `IsActive`)
  9. `SpinWallets` (`CampaignId`, `CustomerKey`, `AvailableSpins`, `UsedSpins`, `ConsecutiveLoseCount`, `UpdatedAt`).
- Mở rộng bảng `Prizes`: thêm `PrizeType`, `DailyMaxQuota`, `AwardedToday`, `LastAwardDate`, `PityThreshold`, `ColorHex`, `IconName`, `LinkedVoucherBatchId`.

#### 2) API Endpoints & Engine Checkout Cốt lõi (Wave 2)
- `GET/POST/PUT/DELETE /api/v1/rules`, `GET/POST/PUT /api/v1/stacking-matrix`.
- `GET/POST/PUT/DELETE /api/v1/bundles`, `POST /api/v1/bundles/{id}/items`.
- `GET/POST/PUT/DELETE /api/v1/flash-sales`, `POST /api/v1/flash-sales/{id}/items`.
- `GET/POST/PUT/DELETE /api/v1/segments`, `POST /api/v1/spin-wallets/grant`.
- **4 Endpoints Checkout Liên phân hệ**:
  - `POST /api/v1/cart/evaluate` (Nhận `CartEvaluateRequest`: `BranchCode`, `Channel`, `CustomerPhone`, `SegmentCode`, `Items[]`, `VoucherCodes[]` -> Trả về `CartEvaluateResult`: `AppliedPromotions[]`, `RejectedVouchers[]`, `FreeGifts[]`, `TotalDiscount`, `FinalAmount`, `AccountingSplit { TradeDiscount5211, PromoExpense641 }`).
  - `POST /api/v1/checkout/reserve` (Giữ chỗ đồng thời `Voucher` + `FlashSaleItem` trong 15 phút gắn `OrderRef`).
  - `POST /api/v1/checkout/commit` (Xác nhận đổi chính thức khi đơn hàng thanh toán xong).
  - `POST /api/v1/checkout/void` (Hoàn tác khi khách hủy/trả hàng, cộng lại ngân sách & tồn kho Flash Sale).

#### 3) React SPA Pages (Wave 2)
- `PromoRulesPage` (`/rules`), `StackingMatrixPage` (`/stacking`), `BundlesPage` (`/bundles`), `FlashSalesPage` (`/flash-sales`), `CustomerSegmentsPage` (`/segments`), `CartSimulatorPage` (`/simulator`).

---

### 6.3. Wave 3: BI Analytics, Thuế TNCN 10%, Sở Công Thương & Tích hợp Liên phân hệ

#### 1) DB Schema Delta (Wave 3)
- Tạo mới 4 bảng:
  1. `ClaimFulfillments` (`Id`, `OrgId`, `EntryId`, `IdCardNo`, `TaxCode`, `PitTaxRate`, `PitTaxAmount`, `NetPrizeValue`, `VerifiedBy`, `VerifiedAt`, `ShippingTrackingNo`, `DeliveryProofUrl`, `HandoverDate`, `ForfeitReason`, `UpdatedAt`)
  2. `TradeDeptFilings` (`Id`, `OrgId`, `CampaignId`, `FilingType` [`Notification|Registration|Settlement`], `FilingNo`, `SubmittedAt`, `TotalPrizeBudget`, `UnclaimedPrizeValue`, `StateDuty50Pct`, `DocumentUrl`, `Status`)
  3. `OutboxEvents` (`Id`, `OrgId`, `EventType`, `AggregateId`, `PayloadJson`, `Status` [`Pending|Sent|Failed`], `RetryCount`, `NextRetryAt`, `LastError`, `CreatedAt`)
  4. `WebhookSubscriptions` (`Id`, `OrgId`, `TargetApp`, `EndpointUrl`, `SecretHmac`, `SubscribedEventsCsv`, `IsActive`, `CreatedAt`).

#### 2) Background Workers & API Endpoints (Wave 3)
- Triển khai 4 `BackgroundService`: `CampaignLifecycleWorker`, `ReservationAndVoucherExpiryWorker`, `ClaimSlaAndForfeitWorker`, `OutboxWebhookDispatcherWorker`.
- **Endpoints Trao giải & Thuế TNCN**:
  - `GET /api/v1/claims` (phân trang `15/25/50`, lọc theo SLA & trạng thái thuế), `POST /api/v1/claims/{entryId}/verify`, `POST /api/v1/claims/{entryId}/withhold-tax`, `POST /api/v1/claims/{entryId}/ship`, `POST /api/v1/claims/{entryId}/complete`, `POST /api/v1/claims/{entryId}/forfeit`.
  - `GET /api/v1/export/claims/{entryId}/handover-tax.pdf` (Biên bản trao giải + Chứng từ khấu trừ 10% thuế TNCN qua `PdfSharpCore`).
  - `GET /api/v1/export/campaigns/{id}/tax-settlement.pdf` (Quyết toán Chiến dịch, Thuế TNCN & Bảng kê 50% nộp NSNN theo NĐ 81/2018).
- **Endpoints 10 Báo cáo BI (`R01–R10`)**:
  - `GET /api/v1/reports/{code}` (trả JSON kèm dữ liệu biểu đồ + phân trang chi tiết Drill-down).
  - `GET /api/v1/reports/{code}/export.xlsx` (ClosedXML multi-sheet) & `GET /api/v1/reports/{code}/export.pdf` (`PdfSharpCore` + `DejaVu Sans`).
- **Endpoints Tích hợp Webhook**:
  - `GET/POST/PUT/DELETE /api/v1/webhooks`, `GET /api/v1/outbox-events`, `POST /api/v1/outbox-events/{id}/retry`.

#### 3) React SPA Pages (Wave 3)
- `ClaimsFulfillmentPage` (`/claims`), `ReportsHubPage` (`/reports` — 10 tab báo cáo `R01–R10` với SVG Charts, KPI Cards, Drill-down Modal/Drawer, Xuất Excel/PDF tức thì), `IntegrationsWebhookPage` (`/integrations`).
