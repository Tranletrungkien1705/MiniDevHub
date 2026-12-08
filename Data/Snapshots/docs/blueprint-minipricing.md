# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP ENTERPRISE — MINIPRICING

- **Ứng dụng mục tiêu**: `MiniPricing` (`ASP.NET Core 8.0` + Định hướng kiến trúc đích **`React 18 Vite SPA`** + `EF Core 8` / `PostgreSQL` & `SQLite`)
- **Miền nghiệp vụ (Domain)**: Dynamic Pricing Engine, Multi-Tier Price Lists, Channel Fee Rules, Margin Guard & Approvals
- **Chuẩn đối chiếu (Benchmark 2026)**: `SAP SD Pricing / Pricefx` · `Odoo 18 Pricelists & Promotions` · `KiotViet / Sapo Omnichannel Pricing` · `MISA AMIS / Base Workflow` · Chuẩn Pháp luật Giá, Thuế & Sàn TMĐT Việt Nam 2026
- **Mức độ trưởng thành hiện tại (Business Maturity Score)**: **`2.2 / 10`**
- **Mục tiêu đích**: **`9.5 / 10`** — Chuẩn Enterprise Dynamic Pricing & Margin Governance (100% Pure React SPA, Engine định giá đa chiều theo Công thức & Bậc MOQ, Mô phỏng Waterfall Phí sàn TMĐT 2026, Margin Floor Guardrail cứng, Luồng duyệt Maker-Checker & Deal Desk có SLA, BI Analytics đa chiều & Outbox đồng bộ Real-time toàn hệ sinh thái)

---

## MỤC LỤC
1. [Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ VN 2026](#section-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--tuân-thủ-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / Wave 2 / Wave 3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--wave-2--wave-3)

---

## SECTION 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1 Kiểm kê chính xác mã nguồn `MiniPricing` (Evidence-Based Inventory)

Qua đọc toàn bộ **19 tệp mã nguồn** thực tế của `MiniPricing` (`Models/Entities.cs`, `Data/*.cs`, `Program.cs`, `Services/*.cs`, `wwwroot/*`, `MiniPricing.Tests/*.cs`, `MiniPricing.csproj`, `Dockerfile`), hiện trạng kỹ thuật được kiểm kê chính xác như sau:

#### A. Thực thể dữ liệu (`Models/Entities.cs` & `Data/AppDbContext.cs`)
Tổng số thực thể hiện có: **3 Entities / 3 `DbSet<>` tables** (rất mỏng, hoàn toàn không có EF Core Global Query Filter cho Multi-Tenant mà lọc thủ công qua `ITenantContext` trong `PricingService`):

| STT | Entity (`AppDbContext`) | Trường dữ liệu (Columns) & Index thực tế | Vai trò hiện tại & Dữ liệu Seed (`Data/Seeder.cs`) |
|---:|---|---|---|
| 1 | `Org` (`Orgs`) | `Id (Guid)`, `Name (string)`, `ApiKey (string)`, `CreatedAt (DateTime)`. Unique Index: `(ApiKey)`. | Quản lý Tenant tối giản. Seeder tạo 1 Org mặc định (`88888888-8888-8888-8888-888888888888`). |
| 2 | `PriceList` (`PriceLists`) | `Id (long)`, `OrgId (Guid)`, `Code (string)`, `Name (string)`, `EffectiveFrom (DateTime)`, `EffectiveTo (DateTime?)`, `Status (string)`, `CreatedAt (DateTime)`. Unique Index: `(OrgId, Code)`. | Header bảng giá theo kỳ hiệu lực. Seeder tạo **4 bảng giá**: `PL-2026-Q1` (`Expired`), `PL-2026-Q2` (`Active`), `PL-2026-Q3` (`Draft`), `PL-2026-Q4` (`Scheduled`). |
| 3 | `PriceItem` (`PriceItems`) | `Id (long)`, `OrgId (Guid)`, `PriceListId (long)`, `ItemCode (string)`, `Tier (string)`, `Price (decimal)`. Unique Index: `(OrgId, PriceListId, ItemCode, Tier)`. | Dòng đơn giá phẳng `(SKU + Tier → VND)`. Seeder tạo **64 dòng giá** (`36` dòng ô tô/xe máy/dịch vụ + `28` dòng phụ kiện/TMĐT/B2B/Floor) phủ trên **10 chuỗi `Tier`**: `Default`, `Dealer`, `VIP`, `Showroom-VIP`, `B2B-MOQ20`, `B2B-MOQ50`, `B2B-MOQ200`, `Retail-TikTok`, `Retail-Shopee`, `Floor-Guardrail`. |

> [!WARNING]
> Hoàn toàn **KHÔNG CÓ** bảng: `ProductCost` (Giá vốn), `SalesChannel` / `ChannelFeeRule` (Biểu phí sàn TMĐT), `CustomerTier` (Danh mục hạng khách), `MarginGuardrail` (Giá sàn bảo vệ biên), `PriceRule` / `Formula`, `PriceApprovalRequest` / `DealDeskOverride`, `PromotionCampaign`, `CompetitorPrice`, hay `PriceAuditLog`!

#### B. Kiểm kê Endpoints / API Routes (`Program.cs`)
Tổng cộng: **24 HTTP Route Handlers** (tất cả đều là Minimal API viết gộp trong 1 file `Program.cs` 366 dòng):

| Nhóm Endpoints | Số lượng | Chi tiết Route & Ghi chú thực tế trong `Program.cs` |
|---|---:|---|
| **Auth, Session & Infra** | **5** | `GET /api/whoami` (Auth), `POST /api/auth/login` (Anon — MiniSSO Password Grant), `POST /api/auth/logout` (Anon), `GET /api/auth/session` (Anon), `GET /healthz` (Anon). |
| **Tenant / Org** | **1** | `POST /api/orgs/register` — **KHÔNG có `.RequireAuthorization()`**, ai cũng có thể spam tạo Org mới! |
| **Core Pricing REST API** | **6** | `POST /api/pricelists`, `GET /api/pricelists`, `POST /api/pricelists/{code}/items`, `GET /api/pricelists/{code}/items`, `POST /api/pricelists/{code}/activate`, `GET /api/price`. |
| **Bulk Import** | **1** | `POST /api/import/priceitems` — Upsert trực tiếp vào bảng `Active`/`Expired` bỏ qua kiểm tra `Draft`, fix cứng `Tier = "Default"`, không kiểm tra giá vốn/sàn. |
| **SPA Wrapper Endpoints** | **9** | `GET /api/spa/dashboard`, `GET /api/spa/pricelists`, `POST /api/spa/pricelists`, `GET /api/spa/pricelists/{code}/items`, `POST /api/spa/pricelists/{code}/items`, `DELETE /api/spa/pricelists/{code}/items/{itemCode}/{tier}`, `POST /api/spa/pricelists/{code}/activate`, `POST /api/spa/pricelists/{code}/clone`, `GET /api/spa/price`. *(7/9 endpoint trùng lặp hoàn toàn với Core API)*. |
| **Export Binary** | **2** | `GET /api/v1/export/pricing.xlsx` (`ClosedXML` — 3 sheets: `BieuGiaNiemYet`, `ChietKhauBacThang`, `ChinhSachDaiLy`) & `GET /api/v1/export/pricing.pdf` (`QuestPDF` — A4 Landscape, font `DejaVu Sans` trên Linux). |

#### C. Kiểm kê Giao diện & Kiến trúc Frontend (`wwwroot/` vs `clientapp/`)
- **Thư mục `clientapp/` (React + Vite)**: **KHÔNG TỒN TẠI (0 React Components)**.
- **Vi phạm Kiến trúc Bắt buộc**: Toàn bộ giao diện người dùng hiện tại được xây dựng bằng **HTML/JS/CSS tĩnh thuần** (`wwwroot/index.html` 161 dòng, `wwwroot/app.js` 702 dòng, `wwwroot/styles.css` 220 dòng), vi phạm tuyệt đối quy chuẩn 100% Pure React SPA.
- **Số lượng Màn hình / View hiện tại**: **3 tab màn hình chính** + **1 Drawer** + **3 Modals**:
  1. `overview` (*Điều hành chính sách giá*): 4 KPI cards (đếm số lượng bảng/dòng), biểu đồ thanh ngang phân bổ theo `Tier`, widget tra nhanh 1 SKU, bảng các bảng giá gần đây.
  2. `pricelists` (*Quản lý bảng giá MasterData*): Bảng danh sách `PriceList` kèm 1 dropdown lọc `Status` (không có tìm kiếm, không có phân trang `15/25/50`).
  3. `calculator` (*Công cụ tra cứu giá hiệu lực*): Form tra giá theo `SKU`, `Tier`, `Date`, `Qty` (chỉ nhân `price * qty`, không tính bậc MOQ, không trừ phí sàn, không tính VAT).
  4. **Overlays**: Slide-over Drawer `openListDrawer` (xem chi tiết bảng giá, thêm/xóa item khi `Draft`, clone, activate, xuất CSV), Modal `openNewListModal`, Command Palette `Ctrl+K` (`cmdBg`), Login Modal (`loginModalBg`).
- **Tồn kho Kiểm thử (`MiniPricing.Tests/`)**: **9 xUnit Tests** (`AuthEndpointTests.cs`: 2, `ExportTests.cs`: 3, `PricingServiceTests.cs`: 4).

---

### 1.2 Chẩn đoán thẳng thắn: Tại sao nghiệp vụ `MiniPricing` hiện tại quá mỏng, nông & rủi ro?

Nếu đặt lên bàn cân với chuẩn mực SaaS Doanh nghiệp 2026 tại Việt Nam (SAP SD, Odoo 18, Pricefx, KiotViet, Sapo Omnichannel, MISA AMIS), `MiniPricing` hiện nay mới dừng ở mức **"Sổ ghi chú đơn giá tĩnh có hiệu lực theo ngày"** và đang mắc **10 khuyết tật chí mạng** sau:

1. **Vi phạm Kiến trúc Pure React SPA 100% (`0` file React)**:
   - Không có `clientapp/`, toàn bộ UI nhồi vào 1 file IIFE `wwwroot/app.js` dùng `innerHTML` ghép chuỗi thủ công. Không có phân trang (`15/25/50`) nên khi danh mục tăng lên 2.000–10.000 SKU, DOM sẽ treo cứng trình duyệt.

2. **Không có Giá vốn (COGS) & Động cơ Phí kênh (`Channel Fee Engine = 0%`)**:
   - Dù định danh miền nghiệp vụ là *Channel Fee Rules & Margin Guard*, ứng dụng không lưu bất kỳ đồng giá vốn nào (`LandedCost`, thuế nhập khẩu, vận chuyển, lưu kho).
   - Không có cấu hình biểu phí từng kênh bán (`TikTok Shop`, `Shopee Mall`, `Lazada`, `Showroom`, `B2B`). Việc định giá `790.000đ` trên `Retail-TikTok` và `815.000đ` trên `Retail-Shopee` trong `Seeder.cs` chỉ là con số gõ tay cảm tính — không hề tính Phí cố định sàn, Phí thanh toán, Freeship Xtra, Voucher Xtra, PiShip, Hoa hồng Affiliate/KOC, Tỷ lệ hoàn hủy COD (RTO), hay Thuế GTGT/TNDN khấu trừ tại sàn theo quy định VN 2026.

3. **Ngụy tạo "Margin Guard" bằng Magic String & Bỏ ngỏ bán lỗ `1đ`**:
   - `Seeder.SeedRichEnterpriseDataAsync` (dòng 167–172) nhét `"Floor-Guardrail"` làm một giá trị chuỗi trong cột `PriceItem.Tier`!
   - Hệ quả nghiêm trọng:
     - `PricingService.SetPriceAsync` (dòng 91–92) chỉ kiểm tra `dto.Price <= 0` → Người dùng có thể set giá bán xe ô tô `HY-SF25-CAL` (1,365 tỷ) xuống `10.000đ` hoặc thấp hơn hẳn `"Floor-Guardrail"` mà hệ thống cho qua trơn tru!
     - `DashboardAsync` (dòng 57–59) gom chung `"Floor-Guardrail"` vào biểu đồ `tierBreakdown` như một hạng khách hàng.
     - `ResolvePriceAsync` (dòng 184) nếu client truyền `?tier=Floor-Guardrail` sẽ trả thẳng giá sàn nội bộ ra ngoài như một mức giá bán!

4. **Thiếu hoàn toàn Quy trình Phê duyệt (Maker-Checker) & Deal Desk Ngoại lệ**:
   - Không có phân tách người lập bảng giá (`Maker`) và người duyệt ban hành (`Checker`). Bất kỳ tài khoản nào đăng nhập đều bấm được nút **`Kích hoạt hiệu lực (Activate)`** (`POST /api/spa/pricelists/{code}/activate`) để đưa bảng giá lên production ngay lập tức.
   - Không có quy trình **Xin duyệt Ngoại lệ Giá (`Deal Desk Override`)** khi Sales hoặc Đại lý xin giảm giá chạm ngưỡng cảnh báo/giá sàn.

5. **Lỗi thiết kế Máy trạng thái & Bug "Kích hoạt giết nhầm toàn bộ bảng giá khác kênh"**:
   - **Bug tại `PricingService.ActivateAsync` (dòng 124–127)**: Khi kích hoạt một bảng giá bất kỳ có khoảng ngày giao nhau, hệ thống tự động đặt `Status = "Expired"` cho **TẤT CẢ** bảng giá `Active` khác trong cùng `Org` — bất kể bảng kia là kênh `B2B` hay `Showroom` hay `TikTok`! Nếu doanh nghiệp kích hoạt một bảng Flash Sale cuối tuần `TikTok`, toàn bộ bảng giá Niêm yết & Đại lý Q2 sẽ bị vô hiệu hóa ngay lập tức!
   - **Lỗi `Scheduled` mồ côi**: `Seeder.cs` tạo `PL-2026-Q4` với `Status = "Scheduled"`, nhưng `app.js` dòng 406 chỉ check `Draft -> Active -> Expired`, biến `Scheduled` thành bước 3 (`Hết hiệu lực`), và hệ thống không hề có Background Worker tự động kích hoạt khi đến `EffectiveFrom` hay hết hạn khi qua `EffectiveTo`.

6. **Mâu thuẫn nghiêm trọng giữa UI (`app.js`) và Dữ liệu (`Seeder.cs`)**:
   - `Seeder.cs` nạp 10 hạng/kênh (`Default`, `Dealer`, `VIP`, `Showroom-VIP`, `B2B-MOQ20`, `B2B-MOQ50`, `B2B-MOQ200`, `Retail-TikTok`, `Retail-Shopee`, `Floor-Guardrail`), nhưng `app.js` (dòng 274, 347, 428) **hardcode cứng thẻ `<select>` chỉ có 3 mục**: `Default`, `Dealer`, `VIP`!
   - Người dùng trên giao diện hoàn toàn **không thể thêm/sửa hoặc tra cứu** 7 hạng giá còn lại (bao gồm cả giá `Retail-TikTok`, `Retail-Shopee`, `B2B-MOQ20/50/200`)!
   - Nhét bậc số lượng (`B2B-MOQ20`, `MOQ50`, `MOQ200`) vào chuỗi `Tier` khiến `calculator` (dòng 350–361) dù có ô nhập `Số lượng (Qty)` nhưng **không tự động chuyển sang giá `MOQ50` khi nhập Qty = 60**!

7. **Cửa hậu dữ liệu `POST /api/import/priceitems` & Zero Audit Trail**:
   - Endpoint `/api/import/priceitems` (`Program.cs` dòng 250–273) sửa thẳng `PriceItem` trên bảng giá đang `Active` hoặc `Expired`, phớt lờ quy tắc bất biến của `PricingService`, chỉ ghi nhận `Tier = "Default"`, và **không lưu bất kỳ lịch sử nào** (ai sửa, lúc nào, giá cũ → giá mới).

8. **Lỗ hổng Bảo mật, Multi-Tenant & Hạ tầng Render Free 512MB**:
   - `POST /api/orgs/register` (dòng 275–281) mở toang không cần xác thực (`.RequireAuthorization()` bị thiếu).
   - Middleware `TenantContext` (dòng 194–206) đọc `X-Api-Key` từ header client (trong khi `app.js` hardcode key mặc định phía trình duyệt) mà không đối chiếu với `tenant` claim trong JWT đã xác thực → nguy cơ leo thang/đọc trộm dữ liệu chéo Tenant.
   - `Program.cs` dòng 68–69 chạy `await Seeder.SeedAsync(...)` đồng bộ chặn khởi động WebHost, làm chậm `/healthz` khi DB PostgreSQL Neon cold-start.
   - `ExportService.cs` sử dụng **`QuestPDF`** (kéo thư viện native SkiaSharp nặng RAM) và `Dockerfile` chưa có biến môi trường giới hạn heap/GC cho Render Free 512MB (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`) cũng như thiếu cờ build `-p:LangVersion=12.0`.

9. **Thiếu Toàn bộ Lớp Nghiệp vụ Định giá Động, Khuyến mãi & Dữ liệu Hỗn tạp**:
   - `Seeder.cs` trộn lẫn 2 ngành hàng hoàn toàn khác nhau vào cùng một `Org` (`XM-*`/`HY-*` xe máy & ô tô lẫn với `DEN-MAN-HINH-PRO`, `HUB-USBC-8IN1`, `BINH-GIU-NHIET-500`) nhưng **không có bảng `ProductCatalog` hay `Category`** để phân loại ngành hàng, thuế suất (8% hay 10%), hay chính sách biên lợi nhuận riêng từng ngành.
   - Thiếu hoàn toàn `PricingFormula` (Cost-Plus, Target-Margin, Competitor-Match), `RoundingRule` (làm tròn `.900đ`, `.000đ`), `Promotion/Combo/Rebate` (chiết khấu tích lũy quý/năm cho đại lý).

10. **Không có Báo cáo Quản trị BI & Tích hợp Liên ứng dụng**:
    - `DashboardAsync` chỉ đếm số bảng/dòng/giá trung bình theo tier. Không có biểu đồ Price Waterfall, không có cảnh báo SKU âm biên, không có báo cáo rò rỉ chiết khấu, và không có cơ chế Webhook/Outbox đồng bộ bảng giá sang `MiniSales`, `DropshipOpsVN`, `MiniShowroom`, `QinvoiceLite`, `MiniDMS`, `MiniParts`, `MiniBooking`.

---

### 1.3 Bảng chấm điểm Trưởng thành Nghiệp vụ (Business Maturity Scorecard)

| Trục Đánh giá Nghiệp vụ | Điểm hiện tại | Điểm mục tiêu | Nhận xét thực tế từ mã nguồn |
|---|---:|---:|---|
| 1. Master Data & Phân cấp Danh mục | `1.5 / 10` | `9.5 / 10` | Chỉ có 3 bảng (`Org`, `PriceList`, `PriceItem`); thiếu Giá vốn, Kênh bán, Hạng KH, Thuế, Guardrail. |
| 2. Dynamic Pricing Engine & Channel Fee | `1.0 / 10` | `9.5 / 10` | Chỉ lookup `SKU + Tier + Date` phẳng; 0% phí sàn, 0% bậc MOQ động, 0% công thức giá vốn/đối thủ. |
| 3. Margin Guard & Deal Desk Approval | `0.5 / 10` | `9.5 / 10` | Chỉ có chuỗi `"Floor-Guardrail"` không có logic chặn; 0% workflow duyệt Maker-Checker. |
| 4. State Machine & Auditability | `2.5 / 10` | `9.5 / 10` | Có Draft/Active/Expired nhưng thiếu Scheduled worker, lỗi `Activate` chồng kênh, không có Audit Log. |
| 5. Báo cáo Quản trị & BI Analytics | `2.0 / 10` | `9.5 / 10` | Excel 3 sheet & PDF tốt về trình bày, nhưng thiếu hoàn toàn Price Waterfall, Margin Erosion, PPI, ROI. |
| 6. RBAC & Bảo mật Multi-Tenant | `2.5 / 10` | `9.5 / 10` | Có JWT MiniSSO, nhưng thiếu Role policy, hở `/api/orgs/register`, hở `X-Api-Key` tenant spoofing. |
| 7. Tích hợp Hệ sinh thái (Cross-App Sync) | `2.5 / 10` | `9.5 / 10` | Có API `GET /api/price` & Import bulk, nhưng thiếu Outbox Webhook, Deal Token & Price Lock. |
| 8. Chuẩn Kiến trúc Pure React SPA & Render Ops | `1.5 / 10` | `9.5 / 10` | **0% React SPA** (dùng HTML/JS tĩnh), thiếu phân trang 15/25/50, dùng QuestPDF thay vì PdfSharpCore. |
| **ĐIỂM TRUNG BÌNH TRƯỞNG THÀNH NGHIỆP VỤ** | **`2.2 / 10`** | **`9.5 / 10`** | **Bắt buộc tái kiến trúc toàn diện sang Enterprise Dynamic Pricing & Pure React SPA.** |

---

## SECTION 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1 Kiến trúc 3 Máy trạng thái Chuẩn Enterprise (State Machines)

#### A. Máy trạng thái Vòng đời Bảng giá (`PriceList.Status`)
Thay thế mô hình `Draft → Active → Expired` thô sơ bằng **9 trạng thái có kiểm soát phạm vi (`ChannelCode + TierGroup + RegionCode + Priority`)**:
1. **`Draft` (Bản nháp)**: Cho phép thêm/sửa/xóa dòng giá, chạy công thức tự động, Import CSV/XLSX có đối chiếu.
2. **`Simulating` (Đang mô phỏng tác động)**: Hệ thống chạy `What-If Engine` đối chiếu với `LandedCost`, `ChannelFeeRule`, `MarginGuardrail` và sản lượng 90 ngày gần nhất; khóa sửa bảng giá trong lúc snapshot mô phỏng.
3. **`PendingApproval` (Chờ phê duyệt)**: Phân tách **Maker ≠ Checker**. Tùy mức biến động giá và tỷ lệ vi phạm biên, định tuyến qua Phê duyệt Cấp 1 (`ChannelSalesManager`) hoặc Cấp 2 (`FinanceDirector / CFO`).
4. **`Rejected` (Từ chối / Yêu cầu chỉnh sửa)**: Trả về `Draft` kèm ghi chú bắt buộc của người duyệt và danh sách SKU chưa đạt biên.
5. **`Approved` (Đã duyệt)**: Sẵn sàng phát hành; đóng dấu bất biến giá trị & hash kiểm toán.
6. **`Scheduled` (Chờ đến giờ hiệu lực)**: Đợi `EffectiveFrom` — Worker tự động chuyển sang `Active` đúng phút hiệu lực (hỗ trợ Flash Sale 00:00).
7. **`Active` (Đang hiệu lực)**: Đang phục vụ API `ResolvePrice` & đồng bộ Outbox. **Quan trọng**: Chỉ tự động `Expired` các bảng giá trùng **cùng `Scope` (`ChannelCode + CustomerTierCode + RegionCode + ListType`)** có `Priority <= bảng mới`, tuyệt đối không làm chết bảng giá của kênh khác!
8. **`Suspended` (Tạm dừng khẩn cấp)**: Khi phát hiện giá vốn tăng vọt hoặc nhập nhầm số 0 trên production → Ngắt tức thì trong <5 giây, tự động fallback về bảng giá ưu tiên kế tiếp hoặc bảng giá dự phòng (`One-Click Rollback`).
9. **`Expired` / `Archived` (Hết hạn / Lưu trữ)**: Chỉ đọc vĩnh viễn phục vụ tra cứu lịch sử hóa đơn và thanh tra thuế 5–10 năm.

#### B. Máy trạng thái Đề nghị Ngoại lệ Giá — Deal Desk (`PriceOverrideRequest.Status`)
`Draft` → `AutoEvaluated` *(Pass Target → Tự duyệt; Dưới Target nhưng trên Floor → Cần L1; Dưới Floor → Cần L2/CFO)* → `PendingL1` *(SLA 4h)* → *(Quá SLA tự escalate lên L2)* → `PendingL2` *(SLA 8h)* → `Approved` *(Sinh `OverrideToken` dùng 1 lần / theo `QuoteId`, có thời hạn hiệu lực `ExpiresAt`)* → `Consumed` *(Đã chốt đơn trên MiniSales/MiniShowroom)* / `Rejected` / `Expired` / `Revoked`.

#### C. Máy trạng thái Hàng đợi Đồng bộ Liên Kênh (`PriceSyncOutbox.Status`)
`Queued` → `Dispatching` → `Acked` *(2xx từ app đích / sàn)* / `PartialFailed` → `RetryBackoff` *(1m → 5m → 15m → 60m)* → `DeadLetter` *(Cảnh báo đỏ cho Ops để kiểm tra & Re-drive)*.

---

### 2.2 Sơ đồ Luồng Nghiệp vụ Tổng thể End-to-End (Mermaid `flowchart TD`)

```mermaid
flowchart TD
    A["1. Tiếp nhận Dữ liệu Nền (MiniWMS Cost + ChannelFee + Competitor)"] --> B["2. Tính Giá Hòa Vốn Kênh (Break-Even = LandedCost + Phí sàn + Dự phòng Hoàn COD + Thuế)"]
    B --> C["3. Soạn thảo Bảng giá Draft (Thủ công / Công thức Động / Import XLSX)"]
    C --> D["4. Chạy Mô phỏng What-If & Price Waterfall (Tính Gross/Net Margin từng SKU × Kênh)"]

    D --> E{"5. Cổng Kiểm soát Biên (Margin Guardrail Gate)"}
    E -- "Lỗi nhập liệu (>35% biến động / Giá <= 0)" --> C
    E -- "Đạt Target Margin (>= Target %)" --> F["6A. Trình duyệt Chuẩn (Maker -> Checker L1: Trưởng KD)"]
    E -- "Dưới Target hoặc Chạm Giá sàn (Floor Breach)" --> G["6B. Trình duyệt Rủi ro (Checker L1 + Checker L2: CFO/Tài chính)"]

    F --> H{"Phê duyệt Bảng giá?"}
    G --> H
    H -- "Từ chối (Rejected)" --> C
    H -- "Quá SLA 24h" --> H_ESC["Cảnh báo Leo thang SLA -> Giám đốc Điều hành"]
    H_ESC --> H

    H -- "Đã duyệt (Approved)" --> I{"Đến giờ Hiệu lực (EffectiveFrom)?"}
    I -- "Chưa đến giờ" --> J["Scheduled (Hàng đợi Kích hoạt Tự động)"]
    J -- "Background Worker đúng giờ" --> K["Active (Chỉ Expire bảng cùng Channel + Tier + Scope)"]
    I -- "Hiệu lực ngay" --> K

    K --> L["Outbox Webhook Sync (MiniSales, DropshipOpsVN, MiniShowroom, QinvoiceLite, MiniDMS)"]
    K --> M["API Tra cứu Giá Động (/api/v2/price/resolve)"]

    N["Sự cố / Ngoại lệ hàng ngày"] --> O{"Loại Ngoại lệ?"}
    O -- "Sale xin giảm sâu hơn bảng Active" --> P["Deal Desk Override Request (L1 4h -> L2 8h)"]
    P -- "Duyệt" --> Q["Cấp OverrideToken (TTL + Price Lock Snapshot)"]
    O -- "Giá vốn tăng đột biến / Nhập sai giá" --> R["Auto-Freeze -> Suspended + One-Click Rollback bản trước"]
    R --> L
```

---

### 2.3 Chi tiết 6 Luồng Nghiệp vụ Cốt lõi Hàng ngày

1. **Luồng 1 — Tiếp nhận Giá vốn & Cập nhật Biểu phí Sàn TMĐT 2026 (Cost & Channel Break-Even)**:
   - Khi `MiniWMS` nhập lô hàng mới làm thay đổi `WeightedAvgCost` hoặc bộ phận mua hàng cập nhật giá CIF/nhập khẩu tại `ProductCostMaster`, hoặc khi Shopee/TikTok điều chỉnh phí cố định/Freeship Xtra:
   - Engine tự động tính lại **Giá hòa vốn từng kênh (`ChannelBreakEvenPrice`)** và quét toàn bộ dòng giá `Active`.
   - Nếu `NetMarginPct` tụt xuống dưới `MinFloorMarginPct` (ví dụ biên ròng sàn TikTok rớt xuống `-2.4%` do tăng phí sàn + hoàn COD cao), hệ thống bắn cảnh báo đỏ trên Dashboard và tự kích hoạt luồng điều chỉnh giá hoặc `AutoFreeze` tùy cấu hình `MarginGuardrailMaster`.

2. **Luồng 2 — Soạn thảo, Áp công thức Động & Mô phỏng Tác động (`What-If Simulation`)**:
   - Chuyên viên Giá (`PricingAnalyst`) nhân bản từ bảng `Active` hoặc tạo `Draft`, chọn phạm vi (`ChannelCode`, `CustomerTierCode`, `RegionCode`, `Priority`), áp quy tắc (ví dụ: *“Tăng +4% cho phụ kiện từ giá vốn + cộng bù phí Shopee Mall 13.5% + làm tròn đuôi `.900đ`”*).
   - Trước khi bấm Trình duyệt, bắt buộc chạy bước **Mô phỏng (`Simulating`)**: Hệ thống dựa trên sản lượng bán 90 ngày gần nhất báo cáo rõ: *“Bảng giá mới làm Doanh thu dự kiến `+3.8%`, Biên LN gộp trung bình đạt `24.6%`, có `3 SKU` chạm Giá sàn cần xem xét”*.

3. **Luồng 3 — Phê duyệt Maker-Checker & Kích hoạt Đa tầng Không Xung đột**:
   - Người tạo (`Maker`) không được phép tự duyệt (`Checker`).
   - Hệ thống đối chiếu quyền hạn theo ngưỡng rủi ro: Không có SKU vi phạm Floor → L1 (`ChannelSalesManager`) duyệt; Có từ 1 SKU vi phạm Floor hoặc giảm sâu >15% → Bắt buộc L2 (`FinanceDirector`) đồng duyệt.
   - Khi đến `EffectiveFrom`, nếu là `Active` tức thì, hệ thống chỉ tự động chuyển `Expired` đối với các bảng giá cũ có cùng `(ChannelCode, CustomerTierCode, RegionCode, ListType)` và `Priority <= Priority mới`, đảm bảo chiến dịch `TikTok Flash Sale` chạy song song an toàn với bảng `B2B Đại lý` và bảng `Niêm yết Showroom`.

4. **Luồng 4 — Deal Desk / Xin duyệt Ngoại lệ Giá theo Đơn hàng B2B & Fleet**:
   - Nhân viên kinh doanh (`SalesRep`) báo giá lô 15 xe hoặc 500 bộ quà tặng doanh nghiệp trên `MiniSales`/`MiniShowroom` nhưng khách yêu cầu chiết khấu sâu hơn mức `B2B-MOQ200` (chạm vùng cảnh báo hoặc dưới sàn).
   - `MiniSales` gọi API tạo `PriceOverrideRequest` kèm lý do, đối thủ cạnh tranh, điều khoản thanh toán (trả ngay vs công nợ 30 ngày).
   - Hệ thống tính ngay **Net Margin thực tế sau công nợ & chiết khấu**, định tuyến cho L1 (SLA 4 giờ) hoặc L2 (SLA 8 giờ). Khi duyệt, trả về `OverrideToken` được ký số và khóa giá (`Price Lock`) trong 72 giờ cho đúng mã báo giá (`QuoteId`).

5. **Luồng 5 — Thu thập Giá Đối thủ & Tái định giá Tự động có Cầu chì Bảo vệ (Dynamic Repricing with Circuit Breaker)**:
   - Hệ thống nhập snapshot giá đối thủ từ sàn/đại lý (kèm voucher & phí ship để ra `EffectiveCompetitorPrice`).
   - Với các SKU được bật `CompetitorUndercut` (ví dụ: *“Thấp hơn đối thủ Top 1 đúng `1.000đ` nhưng không thấp hơn `FloorPrice` và biên tối thiểu `8%`”*), Engine sinh đề xuất giá mới vào bảng giá kênh TMĐT.
   - **Cầu chì chống phá giá (Circuit Breaker)**: Nếu đối thủ bán phá giá dưới giá thành của ta, Engine từ chối chạy theo, khóa tại `FloorPrice` và gắn cờ `CompetitorDumpingAlert`.

6. **Luồng 6 — Đóng băng Khẩn cấp & Hồi tố 1-Click (`Emergency Freeze & Rollback`)**:
   - Khi phát hiện sai số nhập liệu (ví dụ `45.000.000đ` gõ nhầm `4.500.000đ` tạo ra làn sóng đặt hàng ồ ạt trên sàn TMĐT), `ChannelSalesManager` hoặc `PricingAdmin` bấm **Đóng băng khẩn cấp (`Suspend`)**.
   - Trong <5 giây, bảng giá lỗi bị đưa về `Suspended`, bảng giá an toàn gần nhất trước đó (`ParentPriceListCode` hoặc bản `Expired` liền kề được khôi phục tạm) lập tức trở thành `Active`, đồng thời đẩy Webhook khẩn qua `PriceSyncOutbox` sang sàn/POS để chặn đơn lỗ.

---

### 2.4 Xử lý Ngoại lệ, Cạnh biên (Edge Cases) & Tích hợp Hệ sinh thái

| Tình huống Cạnh biên / Ngoại lệ | Cơ chế Xử lý Chuẩn Enterprise (Không mơ hồ) |
|---|---|
| **1. Xếp chồng Bảng giá + Khuyến mãi + Mã giảm giá (`Price Stacking`)** | Áp dụng quy tắc **Waterfall Precedence**: `Exclusive` (Khuyến mãi độc quyền thắng mọi bảng phụ) vs `BestPriceForCustomer` vs `StackableWithinCap`. Tổng giảm giá cộng dồn (`Tier Discount + Promo + Loyalty Coupon`) **tuyệt đối bị chặn nếu kéo giá thực thu xuống dưới `FloorPrice`**, trừ khi có `OverrideToken` cấp CFO. |
| **2. Hoàn trả hàng / Điều chỉnh Giá sau xuất Hóa đơn** | Mọi đơn hàng khi chốt đều lưu **`PriceSnapshotJson`** (giá tại thời điểm đặt, bảng giá nào, VAT nào, chi phí nào). Nếu hàng trả lại hoặc chiết khấu doanh số đạt bậc cuối quý (`Rebate`), sinh chứng từ **Điều chỉnh giảm / Chiết khấu thương mại** gửi `QinvoiceLite` xuất Hóa đơn điều chỉnh theo đúng TT78 2.1.0, không sửa ngược lịch sử `PriceList`. |
| **3. Chồng lấn ngày hiệu lực cùng Kênh & Khác ĐVT (`UOM`)** | Giải quyết theo khóa 5 chiều: `(ChannelCode, CustomerTierCode, RegionCode, UomCode, MinQty <= Qty <= MaxQty)` sắp xếp theo `Priority DESC, EffectiveFrom DESC`. Nếu không có giá cho ĐVT `Thùng`, tự động fallback `Giá Cái × Hệ số quy đổi` (nếu cấu hình cho phép) hoặc báo thiếu cấu hình thay vì trả giá sai. |
| **4. Đơn giá đã gồm VAT hay chưa gồm VAT (8% vs 10%)** | Mọi `PriceList` bắt buộc khai báo `TaxIncluded (bool)` và nối với `TaxAndComplianceMaster`. Kênh B2C (`TikTok`, `Shopee`, `Showroom`) mặc định giá đã gồm VAT (`TaxInclusive`), kênh B2B thường niêm yết giá chưa VAT (`TaxExclusive`). API `ResolvePrice` trả đủ cả `PreTaxUnitPrice`, `VatRatePct`, `VatAmount`, `PostTaxUnitPrice` để không lệch số làm tròn khi chuyển sang `QinvoiceLite`. |

#### Tích hợp Liên Ứng dụng (Cross-App Handoffs)
- **`MiniPIM` → `MiniPricing`**: Đồng bộ danh mục SKU, nhóm hàng, ĐVT quy đổi (`UOM`), GTIN, và trạng thái sản phẩm mới cần định giá (Trigger nhiệm vụ định giá khi SKU mới sang trạng thái `ContentReview`).
- **`MiniWMS` → `MiniPricing`**: Cung cấp `WeightedAvgCost` / `LandedCost` theo thời gian thực và cờ **Hàng tồn chậm luân chuyển (`Aging > 90 ngày`)** để tự động kích hoạt chính sách giá xả kho (`ClearanceMarkdown`).
- **`MiniPricing` → `MiniSales` / `MiniShowroom` / `MiniDMS` / `MiniParts` / `MiniBooking`**: Cung cấp API `POST /api/v2/price/resolve-cart` (tính giá cả giỏ hàng theo bậc MOQ, khuyến mãi, Margin Check) + cấp `OverrideToken` Deal Desk + Webhook đẩy giá mới.
- **`MiniPricing` → `DropshipOpsVN`**: Cung cấp bảng phí sàn TMĐT 2026 chuẩn hóa & Giá hòa vốn đa nguồn (`1688/Taobao` vs `TikTok/Shopee/Tổng kho VN`) để chặn bẫy giá ảo.
- **`MiniPricing` → `QinvoiceLite`**: Cung cấp đơn giá chuẩn trước VAT (`PreTaxPrice`), mã thuế suất 8%/10% theo Nghị định 2026 và số tiền Chiết khấu thương mại cuối kỳ phục vụ lập XML TT78 2.1.0.

---

## SECTION 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

Tuân thủ tuyệt đối kiến trúc **100% Pure React SPA (`clientapp/`)**:
- Toàn bộ **10 màn hình Master Data** (2 màn nâng cấp toàn diện + 8 màn xây mới) phải hiển thị **trực tiếp, phân nhóm rõ ràng trên Sidebar chính** (có ô tìm nhanh menu).
- Mỗi màn hình Master **BẮT BUỘC** có:
  1. Đầy đủ cột nghiệp vụ 1:1 chuẩn doanh nghiệp (cấm màn hình stub 3–4 cột).
  2. CRUD thật xuống PostgreSQL/SQLite (Thêm/Sửa/Ngừng hoạt động/Xóa mềm + Modal xác nhận + Validate nghiệp vụ + Toast kết quả).
  3. Ô Tìm kiếm đa trường + Bộ lọc thông minh + **Phân trang bắt buộc (`15 / 25 / 50` dòng/trang, hiển thị `Trang X / Y · Tổng N bản ghi`)**.
  4. Nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** ngay trên thanh công cụ của từng màn hình Master (song song với cặp nút Export toàn cục ngay trên Header Trang chủ).

### Danh mục 10 Màn hình Master Data Chi tiết (Kèm Cột DB & Khóa ngoại)

| Nhóm Sidebar | STT | Tên Màn hình Master & Route React | Bảng DB & Khóa ngoại (FKs) | Danh sách Cột Nghiệp vụ Bắt buộc (1:1 Columns) |
|---|---:|---|---|---|
| **1. Nền tảng Giá & Chi phí** | **1** | **Danh mục SKU & Giá vốn Chuẩn** (`/masters/product-costs`) | `ProductCosts` *(FK: `OrgId`, `TaxCode -> TaxRules`, `CategoryCode`)* | `ItemCode`, `SkuName`, `CategoryCode`, `Brand`, `BaseUom`, `CostingMethod (FIFO/WeightedAvg/Standard)`, `BaseCostVnd`, `InboundFreightVnd`, `ImportDutyPct`, `LandedCostVnd`, `VatRatePct`, `Currency`, `CostSourceApp`, `AgingDays`, `LastCostUpdatedAt`, `IsActive`. |
| **1. Nền tảng Giá & Chi phí** | **2** | **Kênh bán & Biểu phí Sàn TMĐT 2026** (`/masters/channel-fees`) | `SalesChannelFees` *(FK: `OrgId`)* | `ChannelCode`, `ChannelName`, `ChannelType (Marketplace/B2B/Showroom/POS)`, `PlatformCommissionPct`, `PaymentFeePct`, `FreeshipXtraPct`, `VoucherXtraPct`, `PiShipFixedVnd`, `AffiliateDefaultPct`, `ExpectedReturnRtoPct`, `ReturnLogisticsCostVnd`, `PackagingCostVnd`, `PlatformTaxWithholdingPct`, `EffectiveFrom`, `EffectiveTo`, `IsActive`. |
| **1. Nền tảng Giá & Chi phí** | **3** | **Hạng Khách hàng & Hạn mức** (`/masters/customer-tiers`) | `CustomerTiers` *(FK: `OrgId`, `FallbackTierCode -> CustomerTiers`)* | `TierCode`, `TierName`, `TierGroup (Retail/B2B/Dealer/Showroom/VIP)`, `DefaultDiscountPct`, `CreditTermDays`, `MinQuarterlyQuotaVnd`, `FallbackTierCode`, `AllowDealDeskOverride`, `MaxOverridePct`, `Priority`, `IsActive`. |
| **1. Nền tảng Giá & Chi phí** | **4** | **Thuế GTGT & Tuân thủ TT78 2026** (`/masters/tax-rules`) | `TaxRules` *(FK: `OrgId`)* | `TaxCode`, `TaxName`, `VatRatePct (0/5/8/10%)`, `IsVatReduction2026`, `LegalReferenceNo`, `ApplicableSector`, `PriceDisplayMode (TaxInclusive/TaxExclusive)`, `EffectiveFrom`, `EffectiveTo`, `IsActive`. |
| **2. Bảng giá & Cấu hình Động** | **5** | **Quản lý Bảng giá Đa tầng** (`/pricelists` — *Nâng cấp*) | `PriceLists` *(FK: `OrgId`, `ChannelCode -> SalesChannelFees`, `CustomerTierCode -> CustomerTiers`, `ParentPriceListId -> PriceLists`)* | `Code`, `Name`, `ListType (Base/Channel/Tier/Promo/Contract)`, `ChannelCode`, `CustomerTierCode`, `RegionCode`, `Currency`, `TaxIncluded`, `Priority`, `EffectiveFrom`, `EffectiveTo`, `Status (9 trạng thái)`, `VersionNo`, `CreatedBy`, `ApprovedBy`, `ApprovedAt`. |
| **2. Bảng giá & Cấu hình Động** | **6** | **Ma trận Đơn giá & Bậc MOQ** (`/masters/price-matrix` — *Nâng cấp `PriceItem`*) | `PriceItems` *(FK: `OrgId`, `PriceListId -> PriceLists`, `ItemCode -> ProductCosts`, `CustomerTierCode -> CustomerTiers`)* | `PriceListCode`, `ItemCode`, `SkuName`, `CustomerTierCode`, `UomCode`, `MinQty`, `MaxQty`, `PricingStrategy`, `ListPriceVnd`, `DiscountPct`, `NetUnitPriceVnd`, `LandedCostSnapshotVnd`, `ChannelBreakEvenVnd`, `GrossMarginPct`, `NetMarginPct`, `FloorPriceVnd`, `GuardrailStatus`. |
| **2. Bảng giá & Cấu hình Động** | **7** | **Công thức Định giá Động & Làm tròn** (`/masters/pricing-rules`) | `DynamicPricingRules` *(FK: `OrgId`, `ChannelCode -> SalesChannelFees`, `RoundingRuleId -> RoundingRules`)* | `RuleCode`, `RuleName`, `TargetChannelCode`, `TargetCategoryCode`, `FormulaType (CostPlus/TargetMargin/CompetitorUndercut/Clearance)`, `FormulaParamPct`, `FormulaFixedVnd`, `RoundingRuleCode (EndWith900/9000/Nearest1000)`, `MaxDailyChangePct`, `ScheduleCron`, `Priority`, `IsActive`. |
| **3. Bảo vệ Biên & Thị trường** | **8** | **Ngưỡng Bảo vệ Biên (Margin Guardrail)** (`/masters/guardrails`) | `MarginGuardrails` *(FK: `OrgId`, `ChannelCode -> SalesChannelFees`)* — *Thay thế hoàn toàn magic string `"Floor-Guardrail"`* | `RuleCode`, `ScopeType (Global/Category/Brand/Channel/SKU)`, `ScopeValue`, `ChannelCode`, `MinFloorMarginPct`, `WarningMarginPct`, `TargetMarginPct`, `MaxDiscountFromMsrpPct`, `HardBlockBelowFloor`, `RequireL1BelowPct`, `RequireL2BelowPct`, `AutoFreezeOnBreach`, `IsActive`. |
| **3. Bảo vệ Biên & Thị trường** | **9** | **Khuyến mãi, Combo & Rebate Cuối kỳ** (`/masters/promotions`) | `PromotionCampaigns` *(FK: `OrgId`, `ChannelCode -> SalesChannelFees`)* | `PromoCode`, `PromoName`, `PromoType (FlashSale/BundleCombo/TieredRebate/Voucher)`, `ChannelCode`, `StackableGroup`, `IsStackable`, `DiscountType (Pct/FixedVnd)`, `DiscountValue`, `MinOrderValueVnd`, `BudgetCapVnd`, `BurnedBudgetVnd`, `GovNotificationNo (Đăng ký SCT nếu >50%)`, `StartAt`, `EndAt`, `ApprovalStatus`, `IsActive`. |
| **3. Bảo vệ Biên & Thị trường** | **10** | **Đối chiếu Giá Đối thủ Thị trường** (`/masters/competitors`) | `CompetitorPrices` *(FK: `OrgId`, `ItemCode -> ProductCosts`)* | `ItemCode`, `CompetitorName`, `CompetitorChannel`, `ObservedListPriceVnd`, `ShippingFeeVnd`, `ShopVoucherVnd`, `EffectiveCompetitorPriceVnd`, `OurActivePriceVnd`, `PriceGapPct`, `TrustScore (1-100)`, `SourceUrl`, `CapturedAt`, `IsOutlier`. |

---

## SECTION 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Toàn bộ Báo cáo BI xây dựng bằng **React Components** tương tác trực tiếp (lọc theo Thời gian, Kênh bán, Nhóm hàng, Bảng giá), hỗ trợ **Drill-down tới từng SKU / Deal Desk Request**, và có nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** cho từng báo cáo.

### 4.1 Bộ 8 Báo cáo Quản trị & Công thức Tính chuẩn Enterprise

| STT | Tên Báo cáo BI | KPI & Công thức Chuẩn xác (Exact Business Formulas) | Trực quan hóa & Drill-down |
|---:|---|---|---|
| **1** | **Báo cáo Price Waterfall & Biên Lợi nhuận Đa kênh** *(Channel Price Waterfall)* | - `NetRevenueExVat = GrossSalePrice / (1 + VatRate)` *(nếu TaxIncluded)*<br>- `TotalChannelFees = NetSale × (Commission% + Payment% + Freeship% + Voucher% + Affiliate% + TaxWithhold%) + PiShipFixed`<br>- `ExpectedRtoCost = ExpectedRtoPct × (OutboundShip + ReturnShip + Packaging)`<br>- `NetContributionVnd = NetRevenueExVat - TotalChannelFees - ExpectedRtoCost - LandedCostVnd`<br>- `NetMarginPct = (NetContributionVnd / NetRevenueExVat) × 100` | Biểu đồ **Waterfall Chart** theo từng kênh (`TikTok`, `Shopee`, `Lazada`, `B2B`, `Showroom`); click từng cột để mở bảng phân rã chi phí theo SKU. |
| **2** | **Báo cáo Kiểm toán Sức khỏe Biên & Vi phạm Giá sàn** *(Margin Health & Floor Breach)* | - Phân 4 rổ: `CriticalLoss (NetMargin < 0%)`, `FloorBreach (< MinFloorPct)`, `Warning (< TargetPct)`, `Healthy (>= TargetPct)`<br>- `MarginShortfallVnd = (BreakEvenPrice / (1 - MinFloorPct)) - ActivePrice` | Donut Chart phân bổ sức khỏe danh mục + Bảng Top SKU có nguy cơ lỗ cao nhất kèm nút **"Tạo Nháp tăng giá ngay"**. |
| **3** | **Báo cáo Rò rỉ Giá & Thất thoát Chiết khấu** *(Price Erosion & Discount Leakage)* | - `TargetPrice = ListPrice × (1 - StandardTierDiscount%)`<br>- `PocketPrice = TargetPrice - ApprovedOverrideVnd - StackablePromoVnd - RebateAccrualVnd`<br>- `DiscountLeakageVnd = Sum((TargetPrice - PocketPrice) × SoldQty)`<br>- `LeakageRatePct = DiscountLeakageVnd / Sum(TargetPrice × SoldQty) × 100` | Bar Chart xếp hạng Sales Rep / Chi nhánh / Đại lý có `LeakageVnd` cao nhất + Bảng đối chiếu chi tiết các Deal Desk đã duyệt. |
| **4** | **Báo cáo Giá Hòa vốn & So sánh Đa nguồn Sourcing** *(Dropship/Retail Break-Even Matrix)* | - So sánh trực diện trên 1 bảng: `Giá gốc 1688/Taobao quy đổi` vs `Tổng kho VN` vs `Giá hòa vốn Shopee` vs `Giá hòa vốn TikTok` vs `Giá niêm yết đối thủ`<br>- `SafetyBufferPct = (MarketPrice - MaxChannelBreakEven) / MarketPrice × 100` | Ma trận cảnh báo **"Bẫy giá"** (những SKU giá bán thấp hơn tổng chi phí sàn + hoàn hủy ẩn) đồng bộ dữ liệu sang `DropshipOpsVN`. |
| **5** | **Báo cáo Chỉ số Định vị Giá Cạnh tranh (PPI)** *(Competitor Price Index)* | - `PPI = (OurEffectiveChannelPrice / WeightedAvgCompetitorPrice) × 100`<br>- `PriceGapVnd = OurEffectiveChannelPrice - CompetitorMinPrice`<br>- Phân loại: `PPI < 95` (Dưới giá thị trường — cơ hội tăng giá lấy biên), `95–105` (Cân bằng), `PPI > 105` (Cao hơn thị trường — nguy cơ rớt tỷ lệ chuyển đổi). | Scatter Plot (`X = PPI`, `Y = NetMargin %`) xác định 4 góc phần tư: *Tăng giá thu lời*, *Giữ ổn định*, *Tối ưu giá vốn*, *Cắt lỗ/Xả kho*. |
| **6** | **Báo cáo Hiệu quả Khuyến mãi & Đốt Ngân sách** *(Promo ROI & Budget Burn)* | - `BudgetBurnPct = (BurnedBudgetVnd / BudgetCapVnd) × 100`<br>- `PromoROI = (IncrementalGrossProfit - PromoCostVnd) / PromoCostVnd × 100`<br>- Cảnh báo tự động khi `BudgetBurnPct >= 85%` hoặc mức giảm vượt trần 50% (Nghị định 81/2018 & 128/2024). | Thanh tiến độ đốt ngân sách + Line Chart doanh thu/biên lợi nhuận trước–trong–sau chiến dịch Flash Sale. |
| **7** | **Báo cáo Hiệu suất Phê duyệt & SLA Deal Desk** *(Approval SLA & Override Analytics)* | - `AvgCycleTimeHours = Avg(DecidedAt - SubmittedAt)`<br>- `SlaCompliancePct = RequestsDecidedWithinSLA / TotalRequests × 100`<br>- `ApprovalRatePct = ApprovedRequests / DecidedRequests × 100` | Biểu đồ cột xếp chồng thời gian chờ theo cấp duyệt (L1 vs L2) + danh sách hồ sơ quá hạn SLA. |
| **8** | **Sổ Nhật ký Biến động Giá & Kiểm toán Pháp lý** *(Price Audit & Compliance Ledger)* | - Truy vết bất biến: `PriceDeltaVnd = NewPrice - OldPrice`, `PriceDeltaPct = (NewPrice - OldPrice) / OldPrice × 100`<br>- Lưu đầy đủ `ActorUserId`, `ActorRole`, `ApproverId`, `ClientIp`, `CorrelationId`, `ReasonCode`, `Timestamp`. | Bảng phân trang `15/25/50` lọc theo SKU/User/Thời gian, xuất trực tiếp file PDF có khung ký xác nhận phục vụ kiểm toán/thuế. |

---

## SECTION 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ VN 2026

### 5.1 Ma trận Phân quyền RBAC Chuẩn Doanh nghiệp (6 Vai trò × 12 Chức năng)

Nguyên tắc bất di bất dịch: **Segregation of Duties (SoD — `Maker ≠ Checker`)** được ép buộc ngay tại tầng Backend Service (`ApprovedByUserId != CreatedByUserId`).

| Nghiệp vụ / Quyền hạn | `PricingAdmin` | `PricingAnalyst` (Maker) | `ChannelSalesManager` (L1) | `FinanceDirector` / CFO (L2) | `SalesRep` / Đại lý | `Auditor` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| 1. Quản trị Org, API Key, RBAC & Outbox | ✅ Full | ❌ | ❌ | 👁️ Xem | ❌ | 👁️ Xem |
| 2. Quản trị Giá vốn (`ProductCost`) & `MarginGuardrail` | ⚙️ Config | 👁️ Xem | 👁️ Xem | ✅ Full | ❌ *(Ẩn giá vốn/sàn)* | 👁️ Xem |
| 3. Cấu hình Phí sàn (`SalesChannelFee`) & Thuế 2026 | ✅ Full | ✅ Tạo/Sửa | ✅ Đề xuất | ✅ Duyệt | ❌ | 👁️ Xem |
| 4. Tạo / Sửa Bảng giá `Draft` & Chạy Mô phỏng What-If | ✅ Full | ✅ Full | ✅ Tạo Draft | 👁️ Xem | ❌ | 👁️ Xem |
| 5. Trình duyệt Bảng giá (`Draft -> PendingApproval`) | ✅ | ✅ | ✅ *(nếu không tự duyệt)* | ❌ | ❌ | ❌ |
| 6. Duyệt & Kích hoạt Bảng giá đạt Target Margin (L1) | ❌ *(SoD)* | ❌ | ✅ Duyệt L1 | ✅ Duyệt | ❌ | ❌ |
| 7. Duyệt Bảng giá có SKU vi phạm Floor / Giảm sâu (L2) | ❌ *(SoD)* | ❌ | ⚠️ Đồng đề xuất | ✅ Bắt buộc | ❌ | ❌ |
| 8. Đóng băng khẩn cấp (`Suspend`) & Rollback tức thì | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| 9. Tra cứu Giá Hiệu lực (`ResolvePrice`) | ✅ | ✅ | ✅ | ✅ | ✅ *(Theo Tier được gán)* | ✅ |
| 10. Gửi Đề nghị Ngoại lệ Giá (`Deal Desk Override`) | ❌ | ✅ | ✅ | ❌ | ✅ Tạo yêu cầu | ❌ |
| 11. Phê duyệt Deal Desk Dưới Target / Dưới Floor | ❌ | ❌ | ✅ *(Trên Floor)* | ✅ *(Dưới Floor)* | ❌ | ❌ |
| 12. Xem Báo cáo BI, Audit Log & Xuất Excel/PDF | ✅ Full | ✅ Full | ✅ Theo kênh | ✅ Full | ⚠️ Chỉ bảng giá của mình | ✅ Full |

> [!IMPORTANT]
> **Bảo mật Che giấu Dữ liệu Nhạy cảm (`Cost Masking`)**: Tài khoản `SalesRep` và Cổng Đại lý tuyệt đối **KHÔNG được trả về** `LandedCostVnd`, `BreakEvenPriceVnd`, hay `GrossMarginPct` qua API `/api/v2/price/resolve` (chỉ trả `UnitPrice`, `VatAmount`, và trạng thái `RequiresApproval: true/false`).

---

### 5.2 Quy tắc Tự động hóa & SLA Escalations (Automation Engine)

| Mã Quy tắc | Sự kiện Kích hoạt (Trigger) | Hành động Tự động & SLA | Chống lỗi Vận hành (Safety Net) |
|---|---|---|---|
| **AUTO-01** | Background Cron mỗi `60 giây` | Quét bảng `Scheduled` có `EffectiveFrom <= Now` → Chuyển `Active`, hết hạn bảng cũ **cùng Scope**; Quét bảng `Active` có `EffectiveTo < Now` → Chuyển `Expired`. | Chạy trong Distributed Lock (Postgres Advisory Lock / Redis) tránh chạy trùng nhiều instance. |
| **AUTO-02** | Giá vốn (`LandedCost`) hoặc Biểu phí sàn thay đổi | Tính lại toàn bộ `BreakEvenPrice` & `NetMarginPct` các SKU liên quan trên bảng `Active`. Nếu `NetMarginPct < MinFloorMarginPct` → Bắn Alert khẩn + Auto-Suspend nếu bật cờ `AutoFreezeOnBreach`. | Ghi nhận log chi tiết trước–sau để truy xuất nguyên nhân biến động biên. |
| **AUTO-03** | Chống gõ nhầm ("Anti-Fat-Finger") khi Lưu/Import giá | Nếu `NewPrice < CurrentActivePrice × 0.65` (giảm >35%) hoặc `NewPrice > CurrentActivePrice × 2.0` (tăng >100%) → **Chặn cứng HTTP 422**, yêu cầu tích xác nhận `ConfirmExtremeVariance = true` + nhập `Reason`. | Ngăn thảm họa gõ thiếu 1 số 0 đẩy đơn giá 45 triệu thành 4,5 triệu lên sàn TMĐT. |
| **AUTO-04** | SLA Phê duyệt Bảng giá & Deal Desk | - Deal Desk L1 quá **`4 giờ làm việc`** → Nhắc thông báo & Escalate lên L2/CFO.<br>- Deal Desk L2 quá **`8 giờ làm việc`** → Báo Giám đốc Điều hành.<br>- Quá **`24 giờ`** không duyệt → Tự động chuyển `Expired` (không treo đơn). | Không tính giờ nghỉ cuối tuần / ngoài giờ hành chính theo lịch làm việc cấu hình. |
| **AUTO-05** | Cầu chì Tái định giá Đối thủ (`Circuit Breaker`) | Khi bot lấy giá đối thủ phát hiện đối thủ bán thấp hơn `FloorPrice` của doanh nghiệp → Dừng hạ giá tại `FloorPrice`, KHÔNG đuổi theo đối thủ bán lỗ, tạo ticket `CompetitorDumpingAlert`. | Tránh vòng lặp 2 bot của 2 đối thủ tự dìm giá nhau về `0đ`. |
| **AUTO-06** | Thay đổi Bảng giá `Active` / `Suspended` / `DealApproved` | Ghi nhận sự kiện vào bảng `PriceSyncOutbox`, Worker đẩy JSON payload ký `HMAC-SHA256` sang `MiniSales`, `DropshipOpsVN`, `MiniShowroom`, `QinvoiceLite`, `MiniDMS` và cập nhật Redis Cache (`ICache`). | Exponential backoff (`1m, 5m, 15m, 60m`), sau 5 lần thất bại đẩy vào `DeadLetter` kèm cảnh báo. |

---

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Luật Giá số 16/2023/QH15 & Nghị định 85/2024/NĐ-CP (hiệu lực xuyên suốt 2026)**:
   - Bắt buộc **niêm yết giá rõ ràng bằng VNĐ**, phân tách minh bạch giá đã bao gồm hay chưa bao gồm thuế, phí (`TaxIncluded`).
   - Hỗ trợ lưu trữ bất biến `PriceList` phiên bản cũ + `PriceAuditLog` tối thiểu **5–10 năm** để phục vụ hậu kiểm phương án giá & giải trình kê khai giá khi cơ quan quản lý thị trường kiểm tra.
   - Chặn tuyệt đối hành vi bán cao hơn giá niêm yết đối với danh mục hàng hóa dịch vụ thiết yếu/đặc thù.

2. **Thuế GTGT 2026 & Hóa đơn Điện tử TT78 2.1.0 (Nghị định 123/2020/NĐ-CP & Nghị định 70/2025/NĐ-CP)**:
   - `TaxRules` tách biệt các mức `0%`, `5%`, `8%` (nhóm hàng hưởng chính sách giảm thuế GTGT 2026), `10%`, và `KCT` theo từng SKU/nhóm ngành hàng.
   - Đảm bảo **nhất quán làm tròn giữa Giá bán lẻ đã gồm VAT và Giá trước VAT** (`PreTaxPrice = Round(PostTaxPrice / (1 + VatRate), 0)`) để khi truyền sang `QinvoiceLite` lập XML TT78 2.1.0, thẻ `<ThTien>`, `<TThue>`, `<TgTTTBSo>`, `<TgTTTBChu>` khớp tuyệt đối đến từng đồng.
   - Hỗ trợ xuất dòng **Chiết khấu thương mại cuối kỳ (`Rebate`)** đúng quy định hóa đơn điều chỉnh giảm của TT78.

3. **Quản lý Khuyến mãi & Chống Bán phá giá (Nghị định 81/2018/NĐ-CP, sửa đổi bởi Nghị định 128/2024/NĐ-CP & Luật Cạnh tranh 2018)**:
   - Hệ thống tự động kiểm tra trần khuyến mãi **50% giá niêm yết trước khi khuyến mãi** trên `PromotionCampaigns` và `PriceItems`. Nếu chiến dịch giảm >50% (ví dụ Flash Sale 60–70%), hệ thống **bắt buộc nhập Số văn bản xác nhận đăng ký chương trình khuyến mãi tập trung của Sở Công Thương / Bộ Công Thương (`GovNotificationNo`)** trước khi cho phép chuyển trạng thái `PendingApproval` → `Approved`.
   - `MarginGuardrailMaster` kiểm soát chặn hành vi định giá dưới giá vốn toàn bộ kéo dài có dấu hiệu bán phá giá vi phạm Luật Cạnh tranh.

4. **Nghĩa vụ Thuế & Đối soát Sàn TMĐT 2026 (Luật số 56/2024/QH15 sửa đổi Luật Quản lý thuế)**:
   - Tích hợp sẵn tham số khấu trừ/nộp thay thuế (`PlatformTaxWithholdingPct`) ngay trong `SalesChannelFees` để giá bán niêm yết trên TikTok/Shopee luôn phản ánh đúng **dòng tiền thực nhận sau thuế và phí sàn**.

5. **An toàn Dữ liệu, Bảo mật API & Multi-Tenant Isolation**:
   - Đóng ngay lỗ hổng mở của `POST /api/orgs/register` (chỉ `SystemAdmin` mới được gọi).
   - Loại bỏ cơ chế đọc `X-Api-Key` tùy ý ghi đè `TenantContext.OrgId` trên luồng Web SPA đã đăng nhập JWT (ưu tiên tuyệt đối `tenant` claim từ JWT; `X-Api-Key` chỉ chấp nhận cho luồng Server-to-Server có chữ ký HMAC + Scope giới hạn).
   - Bật **EF Core Global Query Filter** (`modelBuilder.Entity<T>().HasQueryFilter(e => e.OrgId == _tenant.OrgId)`) cho 100% entity nghiệp vụ để triệt tiêu nguy cơ rò rỉ dữ liệu giữa các Tenant.

---

## SECTION 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / WAVE 2 / WAVE 3)

Lộ trình chia làm 3 Wave độc lập, có thể triển khai liên tiếp vào sản xuất mà không làm gián đoạn dịch vụ hiện hành:

### WAVE 1 — Tái cấu trúc Kiến trúc Pure React SPA, Sửa lỗi Bảo mật/OOM & Mở rộng Dữ liệu Nền (P0 — Bắt buộc làm ngay)

#### 1.1 DB Schema Delta (`Models/Entities.cs` & `Data/AppDbContext.cs`)
- **Nâng cấp `PriceList`**: Thêm `ListType (string)`, `ChannelCode (string?)`, `CustomerTierCode (string?)`, `RegionCode (string?)`, `Currency (string = "VND")`, `TaxIncluded (bool = true)`, `Priority (int = 100)`, `VersionNo (int = 1)`, `ParentPriceListId (long?)`, `CreatedBy (string)`, `SubmittedBy (string?)`, `ApprovedBy (string?)`, `ApprovedAt (DateTime?)`, `Notes (string?)`.
- **Nâng cấp `PriceItem`**: Thêm `UomCode (string = "CAI")`, `MinQty (int = 1)`, `MaxQty (int?)`, `PricingStrategy (string = "Fixed")`, `ListPrice (decimal)`, `DiscountPct (decimal)`, `LandedCostSnapshot (decimal?)`, `NetMarginPct (decimal?)`, `GuardrailStatus (string = "Unknown")`. Đổi Unique Index thành `(OrgId, PriceListId, ItemCode, Tier, UomCode, MinQty)`.
- **Thêm 5 bảng mới (Wave 1)**:
  - `ProductCost`: `Id, OrgId, ItemCode, SkuName, CategoryCode, Brand, BaseUom, CostingMethod, BaseCostVnd, InboundFreightVnd, ImportDutyPct, LandedCostVnd, VatRatePct, AgingDays, CostSourceApp, UpdatedAt, IsActive`.
  - `CustomerTier`: `Id, OrgId, TierCode, TierName, TierGroup, DefaultDiscountPct, CreditTermDays, MinQuarterlyQuotaVnd, FallbackTierCode, AllowDealDeskOverride, MaxOverridePct, Priority, IsActive`.
  - `SalesChannelFee`: `Id, OrgId, ChannelCode, ChannelName, ChannelType, PlatformCommissionPct, PaymentFeePct, FreeshipXtraPct, VoucherXtraPct, PiShipFixedVnd, AffiliateDefaultPct, ExpectedReturnRtoPct, ReturnLogisticsCostVnd, PackagingCostVnd, PlatformTaxWithholdingPct, EffectiveFrom, EffectiveTo, IsActive`.
  - `MarginGuardrail`: `Id, OrgId, RuleCode, ScopeType, ScopeValue, ChannelCode, MinFloorMarginPct, WarningMarginPct, TargetMarginPct, MaxDiscountFromMsrpPct, HardBlockBelowFloor, RequireL1BelowPct, RequireL2BelowPct, AutoFreezeOnBreach, IsActive`.
  - `PriceAuditLog`: `Id, OrgId, EntityName, EntityId, Action, ItemCode, ChannelCode, Tier, OldValueJson, NewValueJson, ActorId, ActorRole, Reason, CorrelationId, CreatedAt`.
- **Di trú Seeder sạch**: Tách toàn bộ dòng `"Floor-Guardrail"` cũ trong `Seeder.cs` sang bảng `MarginGuardrail`, chuẩn hóa `B2B-MOQ20/50/200` thành cột `MinQty = 20 / 50 / 200` với `Tier = "B2B"`, và tách rõ ngành hàng trong `ProductCost`.

#### 1.2 Backend Fixes, Render 512MB Resilience & Export `PdfSharpCore`
- **Thay `QuestPDF` bằng `PdfSharpCore`** (`0 MB` native SkiaSharp) trong `MiniPricing.csproj` & viết lại `ExportService.BuildPricingPdfAsync` dùng font `DejaVu Sans` trên Linux để tuyệt đối không OOM trên Render Free 512MB.
- **Cập nhật `Dockerfile`**: Thêm cấu hình bắt buộc:
  ```dockerfile
  ENV DOTNET_PROCESSOR_COUNT=1 \
      DOTNET_GCServer=0 \
      DOTNET_GCHeapHardLimit=0x10000000 \
      DOTNET_TieredPGO=0 \
      DOTNET_hostBuilder__reloadConfigOnChange=false
  ```
- **Cold-Start `/healthz` tức thì**: Đưa `Seeder.SeedAsync` vào `BackgroundService` (`SeedHostedService`) chạy bất đồng bộ sau khi Kestrel mở port.
- **Khóa các lỗ hổng P0**:
  - Thêm `.RequireAuthorization("SystemAdmin")` cho `POST /api/orgs/register`.
  - Sửa `TenantContext` middleware: Khi request đã có JWT hợp lệ, luôn ưu tiên `tenant` claim; chỉ dùng `X-Api-Key` cho M2M API có chữ ký/key riêng.
  - Sửa `/api/import/priceitems`: Chặn ghi đè vào bảng `Active`/`Expired`; bắt buộc tạo `Draft` mới hoặc import vào `Draft` chỉ định kèm kiểm tra Anti-Fat-Finger & ghi `PriceAuditLog`.
  - Chuẩn hóa API phân trang: `GET /api/v2/masters/{entity}?search=&page=1&pageSize=25` + API Export riêng từng màn hình Master (`GET /api/v2/export/masters/{entity}.xlsx` & `.pdf`).

#### 1.3 Khởi tạo 100% Pure React SPA (`clientapp/`) & Xóa HTML/JS tĩnh
- Khởi tạo `clientapp/` (`Vite 5` + `React 18` + `React Router v6`), cấu hình build thẳng ra `../wwwroot/` (trước mỗi lần `npm run build` luôn chạy script xóa sạch `wwwroot/assets/index-*` cũ; xóa vĩnh viễn `wwwroot/app.js` và `wwwroot/styles.css` legacy).
- Dựng **Layout chuẩn `1440×900` Enterprise** (không tràn ngang `scrollWidth <= clientWidth`):
  - **Top Header**: Brand, Breadcrumb, Search `Ctrl+K`, Nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** hiện diện ngay trang chủ, User Profile & Logout.
  - **Sidebar Phân nhóm**: Ô lọc menu + Nhóm *Điều hành & Báo cáo*, *Nghiệp vụ Định giá*, *Danh mục Master Data*.
  - **Shared React Components**: `<MasterDataTable />` (hỗ trợ Tìm kiếm, Lọc, **Phân trang bắt buộc `15 / 25 / 50`**, Export XLSX/PDF, CRUD Modal + Toast), `<PriceWaterfallBadge />`, `<GuardrailTag />`.
- **5 Trang React đầu tiên trong Wave 1**:
  1. `OverviewDashboardPage.jsx`: KPI Margin Health + Biểu đồ tỷ trọng theo Kênh & Tier + Cảnh báo vi phạm giá sàn.
  2. `PriceListsPage.jsx` & `PriceListDetailPage.jsx`: Quản lý vòng đời bảng giá, sửa ma trận giá đa chiều (đủ toàn bộ `Channel × Tier × UOM × MOQ`), kiểm tra Guardrail inline.
  3. `PriceSimulatorCalculatorPage.jsx`: Công cụ tra cứu giá & **Tính Price Waterfall theo Kênh + Số lượng MOQ** (thay thế `calculator` cũ chỉ hỗ trợ 3 tier).
  4. `ProductCostMasterPage.jsx` & `ChannelFeeMasterPage.jsx`: 2 màn Master lõi về Giá vốn và Phí sàn TMĐT 2026.
  5. `CustomerTierAndGuardrailPage.jsx`: Master Hạng khách hàng & Ngưỡng Giá sàn bảo vệ biên.

---

### WAVE 2 — Workflow Phê duyệt Maker-Checker, Deal Desk SLA & Hoàn thiện 10 Màn Master Data (P1)

#### 2.1 DB Schema Delta
- `PriceApprovalRequest`: `Id, OrgId, PriceListId, RequestCode, RequestedBy, SubmittedAt, CurrentStep (L1/L2), AssignedRole, Status, SlaDeadlineAt, EscalatedAt, DecidedBy, DecidedAt, DecisionNote, SimulationSnapshotJson`.
- `PriceOverrideRequest` (Deal Desk): `Id, OrgId, OverrideCode, QuoteRefNo, SourceApp, CustomerName, CustomerTierCode, ChannelCode, ItemCode, Qty, StandardPriceVnd, RequestedPriceVnd, LandedCostSnapshotVnd, ProjectedNetMarginPct, BreachSeverity, ReasonCode, CompetitorQuoteNote, Status, L1ApproverId, L2ApproverId, OverrideToken, TokenExpiresAt, CreatedAt`.
- `TaxRule`, `RoundingRule`, `PromotionCampaign` (đầy đủ cột như Section 3).

#### 2.2 Backend Engine & Background Services
- **`IPricingEngineV2`**:
  - `ResolveCartAsync`: Hỗ trợ giỏ hàng nhiều SKU, tự động chọn bậc `MinQty <= Qty`, xét `ChannelCode + CustomerTierCode + RegionCode + Date + Priority`, kiểm tra khuyến mãi `Stackable` vs `Exclusive`, đối chiếu `OverrideToken`, trả về bảng phân tách `PreTaxPrice`, `VatRate`, `VatAmount`, `PostTaxPrice` (ẩn `Cost`/`Margin` nếu caller là `SalesRep`).
  - `SimulatePriceListAsync(priceListCode)`: Chạy mô phỏng tác động trước khi Submit.
  - `ActivateWithScopeAsync`: Kích hoạt chuẩn theo Scope (`ChannelCode + CustomerTierCode + RegionCode + ListType`), **tuyệt đối không giết nhầm bảng khác kênh**; hỗ trợ `SuspendAsync` & `RollbackAsync`.
- **`PriceScheduleWorker` (`BackgroundService`)**: Tự động kích hoạt `Scheduled -> Active` và hết hạn `Active -> Expired`, đồng thời kiểm tra **SLA Escalation** cho `PriceApprovalRequest` & `PriceOverrideRequest` (4h → L2, 24h → Expired).
- **RBAC Policies**: Áp dụng `.RequireAuthorization(policy)` phân tách rõ 6 vai trò và chặn cứng **Maker = Checker**.

#### 2.3 React SPA Pages (Wave 2)
- `ApprovalCenterPage.jsx`: Hàng đợi duyệt Bảng giá (`What-If Simulation Diff` so sánh Giá cũ vs Giá mới vs Biên mới) & Hàng đợi **Deal Desk** có đồng hồ đếm ngược SLA.
- Hoàn thiện nốt toàn bộ **10 màn hình Master Data** trên Sidebar (`TaxRulesPage.jsx`, `RoundingAndRulesPage.jsx`, `PromotionsMasterPage.jsx`, `CompetitorBenchmarkPage.jsx`), mỗi màn hình đủ Search, Filter, Pagination `15/25/50`, CRUD thật, Excel/PDF Export.

---

### WAVE 3 — Dynamic Repricing Engine, Báo cáo BI 8 Góc nhìn & Outbox Liên Ứng dụng (P2)

#### 3.1 DB Schema Delta
- `DynamicPricingRule`: Công thức định giá động + cấu hình Cron + `RoundingRuleCode`.
- `CompetitorPriceSnapshot`: Lịch sử giá đối thủ đa sàn + `Outlier` detection.
- `PriceSyncOutbox` & `OutboxDeliveryLog`: Hàng đợi đồng bộ liên ứng dụng + HMAC webhook endpoints.

#### 3.2 Backend & Integration APIs
- `DynamicRepricingWorker`: Tự động sinh/cập nhật bảng `Draft` hoặc đề xuất giá kênh TMĐT theo `CompetitorPrice` & `ProductCost`, trang bị cầu chì `CircuitBreaker` chống bán lỗ theo đối thủ.
- `PriceOutboxDispatcher`: Đẩy event đồng bộ thời gian thực sang `MiniSales`, `DropshipOpsVN`, `MiniShowroom`, `QinvoiceLite`, `MiniDMS`, `MiniParts`, `MiniBooking`; đồng thời đồng bộ xóa/làm mới Cache trên `RedisCache`.
- **8 API Báo cáo BI & Export PDF/XLSX chuyên sâu**:
  - `GET /api/v2/reports/waterfall` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/margin-health` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/discount-leakage` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/channel-breakeven` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/competitor-ppi` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/promo-roi` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/approval-sla` (`.xlsx` / `.pdf`)
  - `GET /api/v2/reports/audit-ledger` (`.xlsx` / `.pdf`)

#### 3.3 React SPA Pages (Wave 3)
- `BiAnalyticsHubPage.jsx`: Trung tâm 8 Báo cáo Quản trị (Waterfall Chart, Margin Scatter Plot, PPI Quadrant, Audit Ledger) kèm Drill-down 1-click và Export XLSX/PDF từng báo cáo.
- `DynamicPricingWorkbenchPage.jsx`: Cấu hình công thức tự động, chạy thử nghiệm hàng loạt & giám sát Circuit Breaker.
- `OutboxIntegrationMonitorPage.jsx`: Giám sát trạng thái đẩy bảng giá sang các app vệ tinh trong hệ sinh thái + nút Re-drive Dead-Letter Queue.

---

### Cổng Kiểm định Bắt buộc Trước khi Báo "DONE" (Verification Gate)
Mỗi Wave khi triển khai thực tế phải vượt qua đủ 5 bước xác nhận:
1. **React Build Sạch**: Xóa sạch `wwwroot/assets/index-*` cũ → `npm run build` trong `clientapp/` đạt **0 lỗi**; kiểm tra không còn bất kỳ file `.html` nghiệp vụ, `.cshtml`, hay `<iframe>` nhúng HTML.
2. **.NET Build & Automated Tests**: `dotnet build -c Release -p:LangVersion=12.0` (**0 errors**) & `dotnet test` (**100% PASS**, bổ sung xUnit test cho Margin Guardrail, Scope Conflict, Maker≠Checker, Waterfall math, và Export `PdfSharpCore`).
3. **Git Hygiene**: `git status` sạch file tạm (`*.db`, log), commit rõ ràng, push đúng nhánh `master`.
4. **Live Render HTTP & Binary Check**: Đợi Render deploy LIVE xong, kiểm tra `/healthz` trả `200 OK` tức thì, gọi live `/api/v1/export/pricing.xlsx` (magic bytes `PK`) và `/api/v1/export/pricing.pdf` (magic bytes `%PDF-`), mở kiểm tra trực tiếp file PDF sinh từ Linux để xác nhận tiếng Việt chuẩn `DejaVu Sans` và **0 OOM** khi xuất liên tiếp.
5. **Headless Chrome `1440×900` Live Audit**: Chụp ảnh & kiểm tra trực tiếp bằng mắt qua màn hình Live (`scrollWidth <= clientWidth`, `0 console error`, `0 pageerror`, `0 HTTP >= 400`, đủ nút Excel/PDF ngay trên Header trang chủ và đầy đủ toàn bộ Master Data trên Sidebar).
