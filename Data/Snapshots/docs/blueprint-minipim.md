# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP ENTERPRISE — MINIPIM

- **Ứng dụng mục tiêu**: `MiniPIM` (`ASP.NET Core 8.0` + `React 18 Vite SPA` + `EF Core 8` / `PostgreSQL` & `SQLite`)
- **Miền nghiệp vụ (Domain)**: Quản trị Thông tin Sản phẩm Đa kênh — Product Information Management (`Multi-Tab Attributes`, `Variants & UOM`, `Multi-Level BOM`, `DAM Media`, `Spec Pricing`, `Channel Syndication`)
- **Hệ thống nguồn đối chiếu**: `2019.4.ProductCenter` (`Dev/V20`)
- **Mức độ trưởng thành hiện tại (Business Maturity Score)**: **`4.2 / 10`**
- **Mục tiêu đích**: `9.5 / 10` — Chuẩn Enterprise PIM (100% Pure React SPA, Governance & Maker-Checker, Multi-Dimensional Variants, Multi-Level BOM & Cost Roll-up, Omnichannel Syndication Outbox, BI Analytics & Tuân thủ Pháp luật Việt Nam 2026)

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

### 1.1 Kiểm kê chính xác mã nguồn `MiniPIM` (Evidence-Based Inventory)

#### A. Thực thể dữ liệu (`Models/Entities.cs` & `Data/AppDbContext.cs`)
Tổng số thực thể hiện có: **20 Entities / `DbSet<>` tables** (mọi entity nghiệp vụ đều implement `IOrgOwned` với `HasQueryFilter(x => x.OrgId == _orgId)`):

| STT | Entity (`AppDbContext`) | Vai trò hiện tại | Đối chiếu nguồn `2019.4.ProductCenter` |
|---:|---|---|---|
| 1 | `Org` (`Orgs`) | Tenant / Tổ chức (`ApiKey`) | `Mst_Org` (bị thu gọn chỉ còn `Id, Name, ApiKey`) |
| 2 | `ProductGroup` (`Groups`) | Nhóm hàng hóa (phẳng 1 cấp) | `Mst_ProductGroup` (thiếu phân cấp cha-con `ProductGrpCodeParent`, `Level`) |
| 3 | `Product` (`Products`) | Hàng hóa master (`~45` cột) | `Mst_Product` |
| 4 | `ProductUnit` (`ProductUnits`) | ĐVT quy đổi cấp `L2PRD` | `ListUnitCode` / `Mst_SpecUnit` (thiếu kích thước L×W×H, Volume, Weight) |
| 5 | `ProductAttribute` (`Attributes`) | Thuộc tính tự do `Name`/`Value` | `Prd_Attribute` (thiếu danh mục chuẩn `Mst_Attribute`) |
| 6 | `BomLine` (`BomLines`) | Định mức thành phần 1 cấp | `Prd_BOM` (thiếu revision, tỷ lệ hao hụt, công đoạn, BOM đa cấp) |
| 7 | `Customer` (`Customers`) | Khách hàng / Đối tác 6 cờ vai trò | `Mst_Customer` |
| 8 | `MstArea` (`MstAreas`) | Cây địa bàn phân cấp | `Mst_Area` |
| 9 | `CustomerGroup` (`CustomerGroups`) | Nhóm khách hàng phân cấp | `Mst_CustomerGroup` |
| 10 | `CustomerSource` (`CustomerSources`) | Nguồn khách hàng phân cấp | `Mst_CustomerSource` |
| 11 | `CustomerDynamicField` (`CustomerDynamicFields`) | Trường động khách hàng | `Customer_DynamicField` |
| 12 | `OrderPo` (`OrderPos`) | Đơn đặt hàng đại lý (PO header) | `Ord_Ord_OrderPO` |
| 13 | `OrderPoDtl` (`OrderPoDtls`) | Dòng chi tiết PO nhiều SKU | `Ord_Ord_OrderPODtl` |
| 14 | `SpecPrice` (`SpecPrices`) | Bảng giá theo ĐVT / Khu vực / Nhóm KH | `Mst_SpecPrice` |
| 15 | `ProductCustomField` (`ProductCustomFields`) | Nhãn cho `CustomField1..5` | `Product_CustomField` |
| 16 | `MstProvince` (`MstProvinces`) | Tỉnh / Thành phố | `Mst_Province` |
| 17 | `MstDistrict` (`MstDistricts`) | Quận / Huyện | `Mst_District` |
| 18 | `MstWard` (`MstWards`) | Phường / Xã | `Mst_Ward` |
| 19 | `MstGovIdType` (`MstGovIdTypes`) | Loại giấy tờ pháp lý | `Mst_GovIDType` |
| 20 | `MediaAsset` (`MediaAssets`) | Kho tài nguyên Media Base64 trong DB | CKFinder Connector (`standalone/popup/popups`) |

#### B. Kiểm kê Endpoints / API Routes
Tổng cộng: **160 HTTP Endpoints**, phân tách thành:
- **115 JSON / Minimal API Endpoints**:
  - `Program.cs`: **7** Minimal APIs (`/api/whoami`, `/healthz`, `/api/products`, `/api/products/{code}`, `/api/orgs/register`, `/api/import/groups`, `/api/import/products`)
  - `ApiV1Controller.cs`: **23** endpoints (Dashboard, Groups, Products CRUD/Stop/Active/Delete/LoadData/Units, Catalog, Customers CRUD/Check/Delete)
  - `ApiV1Wave2Controller.cs`: **24** endpoints (Areas, CustomerGroups, CustomerSources, CustomerDynamicFields, OrderPO CRUD/Approve/Status)
  - `ApiV1Wave3Controller.cs`: **13** endpoints (Product BOM, SearchIngredient, ProductOtherInfo, Provinces, Districts list, Wards list)
  - `ApiV1Wave4Controller.cs`: **16** endpoints (Single GET CG/CS, Districts CRUD, Wards CRUD, GovIDTypes CRUD, BomLookup)
  - `ApiV1Wave5Controller.cs`: **12** endpoints (CKFinder Media Connector/Upload/Content, Portal About/Contact/BizIndex)
  - `ApiV1Wave6Controller.cs`: **8** endpoints (SpecPrices CRUD/Resolve, ProductCustomFields GET/PUT)
  - `ExportController.cs`: **7** endpoints (`pim.xlsx`, `pim.pdf`, `products/{id}/spec.pdf`, `table.xlsx`, `table.pdf`, `masters/{entity}.xlsx`, `masters/{entity}.pdf`)
  - `MastersController.cs`: **5** unified master endpoints (`/api/v1/masters/{entity}` CRUD + paging)
- **45 MVC Razor Controller Endpoints (tồn dư legacy chưa dọn)**:
  - `Controllers.cs` (4), `LoadDataCustomerController.cs` (22), `Mst_CustomerController.cs` (7), `Mst_ProductController.cs` (12) vẫn đang trả về `View("~/Views/...")`.

#### C. Kiểm kê Màn hình Giao diện (`clientapp/` vs `Views/` vs `wwwroot/screens/`)
- **React SPA (`clientapp/src/App.jsx` & `pages/`)**: **11 React Page Components / Routes chính** (với **26 tab/panel nghiệp vụ** bên trong):
  1. `DashboardPage.jsx` (`/`) — KPI tổng quan, BarChart nhóm hàng, DonutChart cơ cấu `ROOT/BASE/L2PRD/COMBO/BOM`, PO gần đây, tra cứu JSON Catalog.
  2. `ProductsPage.jsx` (`/products`) — Bảng SKU + Quick Detail Drawer + Modal 4 tab (`Thông tin chung & Giá`, `ĐVT quy đổi & Thuộc tính`, `BOM`, `Kho/Ảnh/Mô tả`).
  3. `ProductHierarchyPage.jsx` (`/hierarchy`) — 3 tabs (`Cây phân cấp & ĐVT`, `Định mức BOM & Tra cứu`, `Thông số kỹ thuật`).
  4. `GroupsImportPage.jsx` (`/groups`) — 4 tabs (`Nhóm SP`, `Import Nhóm`, `Import SP`, `Public Catalog & Org`).
  5. `CustomersPage.jsx` (`/customers`) — Khách hàng + 6 cờ vai trò + 3-tab modal + kiểm tra trùng SĐT/Email/MST.
  6. `OrderPosPage.jsx` (`/orders`) — Đơn PO nhiều dòng SKU, tự tra `SpecPrice`, tính chiết khấu/VAT, duyệt đơn.
  7. `SpecPricesPage.jsx` (`/spec-prices`) — Bảng giá theo quy cách / ĐVT / Khu vực / Nhóm KH.
  8. `MasterDataPage.jsx` (`/master-data`) — 9 tabs (`areas`, `cgroups`, `csources`, `provinces`, `districts`, `wards`, `gov`, `dfields`, `geo`).
  9. `MediaManagerPage.jsx` (`/media`) — 3 tabs (`standalone`, `popups`, `connector`).
  10. `SystemPortalPage.jsx` (`/portal`) — 3 tabs (`about`, `contact`, `biz`).
  11. `ScreensCatalogPage.jsx` (`/screens-catalog`) — Danh mục màn hình đối chiếu.
- **Vi phạm Kiến trúc Pure React SPA nghiêm trọng đang tồn tại**:
  - **33 file Razor `.cshtml`** trong `Views/` vẫn được map trong `Program.cs` (`AddControllersWithViews()`, `MapControllerRoute`).
  - **12 file HTML tĩnh** trong `wwwroot/screens/*.html` + `master-common.js` + `screens.css`.
  - **`ScreensCatalogPage.jsx` dòng 180–184** vẫn sử dụng `<iframe src={previewUrl} ...>` để nhúng trực tiếp các trang `.html` tĩnh trên vào trong React SPA!

---

### 1.2 Chẩn đoán thẳng thắn: Tại sao nghiệp vụ `MiniPIM` hiện tại còn quá mỏng & nông?

Dù `MiniPIM` đã port được khung dữ liệu nền tảng (20 bảng, 115 JSON endpoints, xuất XLSX/PDF thật), ở góc độ **một hệ thống PIM doanh nghiệp thực thụ**, kiến trúc hiện tại đang mắc **8 khuyết tật chí mạng**:

1. **Hoàn toàn rỗng bảo mật & RBAC (`0` kiểm soát quyền trên toàn bộ API nghiệp vụ)**:
   - Trong toàn bộ 160 endpoints, **duy nhất `/api/whoami`** có `.RequireAuthorization()`. Toàn bộ CRUD Sản phẩm, BOM, Bảng giá, Duyệt PO (`ApproveOrderPo`), Xóa dữ liệu hàng loạt, Import, và Tạo Tenant (`/api/orgs/register`) đều mở toang không cần JWT/Role.
   - `ApproveOrderPo` và `SaveProduct` ghi `User?.Identity?.Name ?? "admin"` — không có nguyên tắc **Maker != Checker**, ai cũng có thể tự lập PO rồi tự bấm Duyệt.

2. **Không có Engine Đa kênh (`Channel Syndication` = 0%)**:
   - Dù định danh domain là *"Channel Syndication"*, `MiniPIM` chỉ có 3 API GET thụ động (`/api/products`, `/api/products/{code}`, `/api/v1/catalog/{code}`).
   - Hoàn toàn thiếu **Sàn/Kênh phân phối** (`Shopee`, `TikTok Shop`, `Lazada`, `Tiki`, `Website/App`, `MiniDMS`, `MiniWMS`, `MiniStamp`, `QinvoiceLite`), thiếu ánh xạ ngành hàng & thuộc tính bắt buộc theo từng kênh, thiếu hàng đợi đồng bộ (`Outbox Queue` / `QueSync` như hệ thống nguồn `2019.4.ProductCenter` vốn có `MstSv_QueSync_Spec`, `QueSync_Mst_Product`, `FixQueSync`, `SyncToELTS`), thiếu webhook đẩy thay đổi giá/SKU, và thiếu cơ chế retry/Dead-Letter Queue.

3. **Kiến trúc Biến thể (Variants) & Thuộc tính Đa tab (Multi-Tab Attributes) bị làm phẳng**:
   - `ProductAttribute` chỉ là cặp chuỗi tự do `Name` / `Value` không có từ điển `Mst_Attribute`, không có nhóm thuộc tính theo tab/ngành hàng (`Mst_AttributeGroup`), không ràng buộc kiểu dữ liệu/enum, dẫn đến dữ liệu rác (người gõ `12V`, người gõ `12 Volt`, không thể lọc chuẩn trên sàn TMĐT).
   - Thiếu hoàn toàn thực thể **Biến thể đa chiều** (`Mst_Spec`, `Mst_SpecType1`, `Mst_SpecType2`, `Mst_Model` từ `2019.4.ProductCenter`). Cách dùng `ProductLevelSys` (`ROOTPRD/BASEPRD/L2PRD`) + `ProductUnit` chỉ giải quyết được **ĐVT quy đổi đóng gói** (Cái → Thùng), không giải quyết được ma trận thuộc tính biến thể (Màu sắc × Kích thước × Dung tích × Công suất) hay thông số logistics đóng gói (`Length`, `Width`, `Height`, `Volume`, `Weight` từ `Mst_SpecUnit`).
   - Có cột `ListOfPrdDynamicFieldValue` trên `Product` nhưng **thiếu hoàn toàn bảng & CRUD `Prd_DynamicField`** (trong khi `CustomerDynamicField` lại có!). `ProductCustomField` chỉ fix cứng 5 cột `CustomField1..5`.

4. **Hardcode Master Data trong mã nguồn Frontend (`api.js` dòng 253–284)**:
   - Nhãn hiệu (`MASTER_BRANDS`), Đơn vị tính (`MASTER_UOMS`), và Thuế suất VAT (`MASTER_VAT_RATES`) đang bị **hardcode cứng bằng JS** trong `clientapp/src/api.js`! Các tổ chức multi-tenant không thể tự quản trị `Mst_Brand`, `Mst_Unit`, `Mst_VATRate`, `Mst_CurrencyEx`, `Mst_ProductType` (những bảng vốn đều tồn tại đầy đủ trong `2019.4.ProductCenter`).

5. **Thiếu Máy trạng thái vòng đời sản phẩm, Lịch sử phiên bản & Quy trình Phê duyệt (Workflow = CRUD thuần)**:
   - `ProductStatus` chỉ có `Active (0)` / `Inactive (1)`. Không có quy trình: `Draft (Nháp)` → `Enriching (Đang làm giàu nội dung)` → `ContentReview (Kiểm duyệt nội dung/DAM)` → `ComplianceCheck (Kiểm tra pháp lý/VAT/GTIN)` → `Approved (Chờ phát hành)` → `Published (Đang lưu hành)` → `Deprecated (Ngừng SX/Bán hết tồn)` → `Archived`.
   - `ProductService.SaveProductAsync` thực hiện `RemoveRange` + tạo mới toàn bộ `Attributes`, `BomLines`, `ProductUnits` mỗi lần lưu, **xóa sạch dấu vết lịch sử**, không có `ProductVersion` snapshot, không có `Engineering Change Order (ECO)` cho BOM, và không tính tỷ lệ hao hụt (`Scrap %`) hay kiểm tra chu trình BOM đa cấp (`A -> B -> A`).

6. **Lỗ hổng logic Giá (`SpecPrice`) & Đơn hàng (`OrderPo`)**:
   - **Bug nghiêm trọng tại `ApiV1Wave6Controller.ResolveSpecPrice` (dòng 98–106)**: Chỉ kiểm tra `FlagActive == "1"` và **bỏ qua hoàn toàn `EffectDTimeStart` / `EffectDTimeEnd`**, khiến bảng giá hết hạn hoặc chưa tới ngày hiệu lực vẫn bị áp giá tự động! Hơn nữa, index trong `AppDbContext.cs` dòng 124 không `IsUnique()` và không kiểm tra chồng lấn khoảng thời gian (`overlapping effective dates`), cũng như **không chặn bán lỗ (`SellPrice - DiscountVnd < BuyPrice`)**.
   - **State machine của `OrderPo` bị hở**: `ChangeOrderPoStatus` (dòng 652–669) chỉ chặn chuyển từ `FINISH -> CANCEL`, còn lại cho phép nhảy cóc bất kỳ (`PENDING -> FINISH`, `FINISH -> PENDING`, `CANCEL -> APPROVE`), không giữ chỗ tồn kho, không kiểm tra hạn mức công nợ đại lý (`CreditLimit`), và không có sổ thu chi / thanh toán từng đợt.

7. **Quản trị Kho Media (DAM) & Kiểm soát Dữ liệu còn thô sơ**:
   - `MediaAsset` lưu thẳng Base64 vào cột `DataBase64` trong DB (tối đa 25MB/file), không có kiểm tra trùng lặp hash SHA-256, không kiểm soát kích thước/tỷ lệ ảnh chuẩn từng sàn TMĐT (Shopee 1:1 1024×1024, TikTok Shop tối thiểu 600×600), không có ảnh theo từng biến thể (`Mst_SpecImage`), và chưa có CDN/Object Storage offload.
   - `Export/PimExportService.cs` dùng `QuestPDF` (native SkiaSharp) tiềm ẩn rủi ro OOM trên Render Free 512MB khi catalog nhiều ngàn SKU; `Dockerfile` cũng thiếu `DOTNET_PROCESSOR_COUNT=1` và `DOTNET_TieredPGO=0`.
   - `Pagination` trong `UiKit.jsx` fix cứng `pageSize = 10` (chưa hỗ trợ chọn `15 / 25 / 50 dòng/trang`).
   - `Program.cs` chạy `await Seeder.SeedAsync(...)` đồng bộ trước `app.Run()`, làm chậm cold-start `/healthz`.

8. **Rò rỉ thương hiệu legacy & Thiếu hoàn toàn Báo cáo BI / Tuân thủ 2026**:
   - `PlatformPortalService.cs` (dòng 38, 58–67) vẫn trả về chuỗi thương hiệu cũ của hệ thống gốc trong JSON API `/api/v1/portal/about` và `/api/v1/portal/contact` (Frontend chỉ vá tạm bằng regex trong `SystemPortalPage.jsx`).
   - Hoàn toàn vắng bóng các báo cáo điều hành PIM thực chiến (Độ phủ thuộc tính & Readiness, Giá thành BOM & Xói mòn biên lợi nhuận, Xung đột bảng giá, Lỗi đồng bộ đa kênh, Tuân thủ nhãn/VAT/GTIN 2026).

### 1.3 Bảng chấm điểm Mức độ Trưởng thành Nghiệp vụ (Business Maturity Matrix)

| Trụ cột nghiệp vụ PIM | Điểm hiện tại (/10) | Hiện trạng quan sát được | Khoảng trống cần lấp để đạt 9.5+ |
|---|---:|---|---|
| 1. Mô hình Hóa Sản phẩm & Biến thể (Taxonomy/Variants/UOM) | **5.0** | Có 20 bảng, `Product`, `ProductUnit`, `ProductAttribute` tự do | Thiếu `Mst_Attribute`, `Mst_Spec` (matrix biến thể), `Mst_SpecUnit` (L×W×H/Weight), `Prd_DynamicField` |
| 2. Định mức BOM & Giá thành Kỹ thuật | **4.5** | BOM 1 cấp, chặn tự tham chiếu & COMBO lồng nhau, tính `AmountBuy/Sell` | Thiếu BOM đa cấp (chống vòng lặp DFS), hao hụt `Scrap%`, ECO Versioning, Roll-up COGS tự động |
| 3. Vòng đời Sản phẩm, Versioning & Phê duyệt | **2.0** | Chỉ có 2 trạng thái `Active`/`Inactive`, xóa đè `SaveProductAsync` | Thiếu State Machine 8 bước, Completeness Gate, Maker-Checker, Snapshot Version & Rollback |
| 4. Chính sách Giá (`SpecPrice`) & Thương mại (`OrderPo`) | **4.5** | Tra giá đa chiều + PO nhiều dòng SKU + tính VAT/CK | Fix bug bỏ qua `EffectDTimeStart/End`, chặn chồng lấn/bán lỗ, FSM chặt cho PO, Credit Limit |
| 5. Phân phối Đa kênh (`Channel Syndication` & Fleet Sync) | **1.5** | Chỉ có 3 API GET kéo tĩnh | Thiếu Channel Master, Mapping ngành hàng, Outbox Queue, Webhook, Retry/DLQ |
| 6. Quản trị Tài nguyên Số (DAM / Media) | **5.0** | Có CKFinder API, cây thư mục, Multi-picker | Thiếu Metadata/Tags, SHA-256 dedupe, Spec image ratio validator, CDN/S3 adapter |
| 7. Danh mục Master Data & Pure React SPA | **5.0** | Có 9 danh mục nền trong `MasterDataPage`, xuất XLSX/PDF | Thiếu 12 Master (Brand/Unit/VAT/Currency/Attr/...), còn 33 `.cshtml`, 12 `.html`, `<iframe>` |
| 8. Bảo mật RBAC, Báo cáo BI & Tuân thủ VN 2026 | **2.5** | Có SSO JWT middleware (không gắn `[Authorize]`), 1 dashboard cơ bản | Bắt buộc `[Authorize]` + RBAC 7 vai trò, 8 báo cáo BI, kiểm soát VAT/GTIN/Nhãn VN 2026 |
| **TỔNG ĐIỂM TRƯỞNG THÀNH NGHIỆP VỤ** | **4.2 / 10** | **Nền CRUD tốt nhưng rỗng lõi Governance & Syndication** | **Cần nâng cấp toàn diện theo Wave 1 → 2 → 3** |

---

## SECTION 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1 Sơ đồ Kiến trúc Luồng Nghiệp vụ Tổng thể (End-to-End Flow)

```mermaid
flowchart TD
    A["1. Khởi tạo Master & Taxonomy<br/>(Brand / Unit / VAT / Attribute / Group)"] --> B["2. Tạo Sản phẩm Gốc & Biến thể<br/>(Product Draft + Spec Matrix)"]
    B --> C["3. Làm giàu Đa Tab & BOM<br/>(Attributes + DAM Media + Multi-level BOM + LxWxH)"]
    C --> D{"Cổng kiểm tra Độ hoàn thiện<br/>Completeness Score >= 90%<br/>& Check GTIN/VAT/Margin?"}
    D -- "Không đạt / Thiếu trường bắt buộc" --> C
    D -- "Đạt ngưỡng" --> E["4. Gửi duyệt Nội dung & Kỹ thuật<br/>(Status: ContentReview -> ComplianceReview)"]
    E --> F{"Maker != Checker?<br/>(Category Mgr / Finance / QA)"}
    F -- "Từ chối / Yêu cầu sửa<br/>(Ghi AuditLog + Lý do)" --> C
    F -- "Phê duyệt (Approved)" --> G["5. Kích hoạt Phát hành & Snapshot<br/>(Status: Published + ProductVersion vN)"]

    G --> H["6. Thiết lập Bảng giá Quy cách<br/>(SpecPrice Approval + Check Date Overlap + Margin Floor)"]
    H --> I["7. Hàng đợi Đồng bộ Đa kênh (Sync Outbox)<br/>(Shopee / TikTok / Lazada / WMS / DMS / Stamp / Qinvoice)"]
    I --> J{"Kết quả Push API / Webhook"}
    J -- "HTTP 2xx OK" --> K["Live trên Kênh bán & Hệ sinh thái"]
    J -- "Lỗi Mapping / Media / Timeout" --> L["SyncError -> Exponential Retry (3 lần)"]
    L -- "Vẫn thất bại" --> M["Dead-Letter Queue (DLQ) + Cảnh báo SLA 15 phút"]
    M -- "Xử lý ngoại lệ & Re-queue" --> I

    K --> N["8. Giao dịch PO Đại lý & Cập nhật DTimeUsed"]
    N --> O{"Kiểm tra Hạn mức Công nợ<br/>& Chuyển trạng thái PO chặt"}
    O -- "Vượt hạn mức / Nợ quá hạn" --> P["CREDIT_HOLD -> Trình Finance duyệt ngoại lệ"]
    O -- "Hợp lệ" --> Q["PENDING -> APPROVE -> ALLOCATED -> DELIVERY -> FINISH"]
    Q -- "Hủy / Thu hồi / Hết vòng đời" --> R["VOID PO / Deprecate SKU -> Gỡ niêm yết Kênh (Delist)"]
```

### 2.2 Chi tiết 5 Luồng Nghiệp vụ Cốt lõi & Máy trạng thái (State Machines)

#### Luồng 1: Vòng đời Quản trị Thông tin Sản phẩm & Phê duyệt (Product Lifecycle & Governance FSM)
- **Các trạng thái chuẩn (`ProductLifecycleStatus`)**:
  1. `DRAFT` (Khởi tạo nháp): Nhập mã SKU (`ProductCodeUser`), Tên hàng hóa, Loại (`PRODUCT/SERVICE/COMBO`), Nhóm hàng, ĐVT gốc. Cho phép xóa cứng nếu chưa có `DTimeUsed`.
  2. `ENRICHING` (Đang làm giàu dữ liệu): Điền thuộc tính đa tab (`Mst_Attribute`), ảnh/tài liệu kỹ thuật từ DAM (`MediaAsset`), mô tả SEO/TMĐT, thông số kích thước logistics (`Length/Width/Height/Weight`), định mức BOM. Hệ thống tính **`CompletenessScore (0–100%)`** theo trọng số từng nhóm trường.
  3. `CONTENT_REVIEW` (Chờ duyệt nội dung): Khi `CompletenessScore >= ngưỡng cấu hình theo nhóm` (mặc định `>= 90%`), Content Specialist bấm *"Gửi duyệt"*. Khóa chỉnh sửa trực tiếp các trường định danh.
  4. `COMPLIANCE_REVIEW` (Kiểm tra Pháp lý / Thuế / Kỹ thuật): Kiểm tra tự động & bán tự động: mã GTIN-13 check digit hợp lệ, `VatRateCode` khớp biểu thuế VN 2026, đầy đủ nhãn bắt buộc NĐ 111/2021 (Xuất xứ, Thành phần, HSD, HDSD), không trùng Barcode/GTIN, giá bán >= giá sàn cấu hình.
  5. `APPROVED` (Đã duyệt sẵn sàng phát hành): Sinh bản chụp **`ProductVersion` (`v1, v2...`)** không thể sửa đổi (`immutable snapshot`).
  6. `PUBLISHED` (Đang lưu hành đa kênh): Tự động đẩy sự kiện `ProductPublishedEvent` vào **Sync Outbox** tới `MiniWMS`, `MiniDMS`, `MiniStamp`, `QinvoiceLite` và các Sàn TMĐT đã bật.
  7. `DEPRECATED` (Ngừng SX / Bán nốt tồn kho): Không cho tạo PO mới hoặc không đẩy sản phẩm mới sang sàn, nhưng giữ nguyên mã cho bảo hành, lịch sử hóa đơn và xuất kho nốt tồn (`DTimeUsed != null`).
  8. `ARCHIVED` (Lưu trữ khóa vĩnh viễn): Chỉ chuyển được từ `DEPRECATED` khi tồn kho WMS = 0 và không còn PO đang mở (`PENDING/APPROVE/DELIVERY`).
- **Quy tắc chuyển trạng thái ngược / Rollback (Reversal)**:
  - Khi cần sửa thông số trọng yếu (Tên hóa đơn, VAT, ĐVT quy đổi, Thành phần BOM) của sản phẩm đang `PUBLISHED`: hệ thống **không sửa đè trực tiếp bản `Published`**, mà tạo **Bản nháp hiệu chỉnh (`WorkingDraftRevision`)** đi qua luồng duyệt nhanh → khi duyệt sẽ tăng `Version + 1`, đồng thời ghi `ChangeDiff` và cho phép **Rollback về phiên bản `v(N-1)`** chỉ bằng 1 thao tác nếu phát hiện lỗi đồng bộ.

#### Luồng 2: Quản lý Đa biến thể (Spec Matrix), Thuộc tính Đa tab & Định mức BOM (ECO Flow)
- **Quản trị Multi-Tab Attributes & Biến thể**:
  - Người dùng chọn `ProductGroup` → hệ thống tự động nạp danh sách **Tab Thuộc tính** gắn với nhóm đó (VD: *Tab 1: Định danh & Pháp lý*, *Tab 2: Thông số Kỹ thuật*, *Tab 3: Logistics & Quy cách ĐVT*, *Tab 4: Nội dung Thương mại & SEO*, *Tab 5: Trường động mở rộng*).
  - Từ `Product` gốc (`ROOTPRD`), màn hình **Ma trận Biến thể (`Spec Generator`)** cho phép chọn 2 trục thuộc tính biến thể (`Mst_SpecType1`: VD Màu sắc/Dung tích; `Mst_SpecType2`: VD Kích cỡ/Đời xe) → tự động sinh tổ hợp các `Mst_Spec` con (`BASEPRD`) kèm mã SKU con chuẩn quy tắc (`{ROOT}-{TYPE1}-{TYPE2}`), tự động tạo dòng đơn vị đóng gói `L2PRD` (`Mst_SpecUnit`) có đủ Dài × Rộng × Cao, Thể tích (`cm³`), Khối lượng (`gram`).
- **Luồng Thay đổi Kỹ thuật BOM (`BOM Engineering Change Order — ECO`)**:
  - Trạng thái BOM Header: `BOM_DRAFT` → `BOM_SIMULATED` → `BOM_APPROVED` → `BOM_ACTIVE` → `BOM_SUPERSEDED`.
  - **Thuật toán kiểm tra bắt buộc khi lưu BOM**:
    1. **Chống chu trình đa cấp (Cycle Detection DFS)**: Không chỉ chặn `Component == Parent` như hiện tại, mà duyệt đồ thị đệ quy tối đa 10 cấp (`A -> B -> C -> A` bị chặn ngay với thông báo đường dẫn chu trình).
    2. **Tính hao hụt & Giá thành Roll-up**: `EffectiveQty = Quantity * (1 + ScrapPct / 100)`. Giá vốn định mức của SP cha (`RolledUpCost = Sum(EffectiveQty * Component.CostPrice) + LaborOverheadCost`). Nếu `RolledUpCost > Product.CostPrice * 1.05` hoặc đẩy Biên lợi nhuận xuống dưới ngưỡng tối thiểu (`MinMarginPct`), hệ thống **bật cảnh báo `MARGIN_EROSION`**, tự động tạo task đề xuất điều chỉnh `SpecPrice` gửi Finance Controller.
    3. **Thành phần thay thế (`BomSubstitute`)**: Mỗi dòng nguyên vật liệu chính có thể khai báo mã thay thế theo thứ tự ưu tiên để `MiniWMS` / sản xuất sử dụng khi thiếu tồn.

#### Luồng 3: Chính sách Bảng giá Quy cách (`SpecPrice`) & Kiểm soát Biên lợi nhuận
- **Trạng thái Bảng giá**: `PRICE_DRAFT` → `PENDING_FINANCE` → `ACTIVE` → `EXPIRED` / `SUSPENDED`.
- **Cơ chế định giá phân giải (`Price Resolution Engine` — khắc phục bug hiện tại)**:
  - Thứ tự ưu tiên chuẩn:
    1. Lọc bắt buộc: `FlagActive == '1'` **VÀ** `ApprovalStatus == 'ACTIVE'` **VÀ** `(EffectDTimeStart <= Today <= EffectDTimeEnd)` **VÀ** `MinQty <= OrderLineQty`.
    2. Khớp độ đặc hiệu giảm dần: `(AreaCode + CustomerGrpCode)` [điểm 4] → `(AreaCode + ALL)` [điểm 3] → `(ALL + CustomerGrpCode)` [điểm 2] → `(ALL + ALL)` [điểm 1] → `ProductUnit` → `ProductMaster`.
    3. Nếu trùng độ đặc hiệu: ưu tiên Bảng giá khuyến mãi (`PriceType = PROMO`) có ngày bắt đầu mới nhất.
- **Chặn ngoại lệ**:
  - Chặn lưu nếu trùng `(SpecCode, UnitCode, AreaCode, CustomerGrpCode, PriceType, MinQty)` có khoảng ngày `[Start, End]` giao nhau.
  - Tính `NetSell = SellPrice - DiscountVnd`. Nếu `NetSell < BuyPrice` → chặn cứng trừ phi có quyền `FINANCE_DIRECTOR` duyệt ngoại lệ kèm mã lý do (`Clearance / Strategic Promo`).

#### Luồng 4: Phân phối Đa kênh (`Omnichannel Syndication & Outbox Engine`)
- **Trạng thái niêm yết kênh (`ChannelListingStatus`)**:
  `NOT_MAPPED` → `MAPPING_INVALID` → `READY_TO_SYNC` → `QUEUED` → `SYNCING` → `LIVE` (hoặc `OUT_OF_SYNC` / `SYNC_FAILED` / `DELISTED`).
- **Quy trình vận hành hàng ngày**:
  1. Nhân viên vận hành kênh chọn nhóm SKU hoặc toàn bộ sản phẩm `PUBLISHED` đẩy vào Kênh (`Shopee`, `TikTok Shop`, `Lazada`, `MiniDMS`, `MiniWMS`, `MiniStamp`, `QinvoiceLite`).
  2. **Pre-flight Channel Validator** kiểm tra schema riêng từng kênh (VD: Shopee yêu cầu tối thiểu 3 ảnh tỷ lệ 1:1, trọng lượng `gram` > 0, mô tả >= 100 ký tự, ngành hàng đã map `ChannelCategoryMap`; `QinvoiceLite` yêu cầu `VatRateCode` & `Uom` hợp lệ; `MiniStamp` yêu cầu `GTIN`/`FlagSerial`/`FlagLot`).
  3. Mọi thay đổi SKU/Giá/BOM được duyệt tạo bản ghi **Transactional Outbox (`SyncOutboxJob`)** kèm `IdempotencyKey` (`OrgId + ChannelCode + SpecCode + Version`).
  4. Worker nền đẩy dữ liệu theo batch/rate-limit của từng kênh: lỗi tạm thời (429/5xx/Timeout) → retry theo Exponential Backoff (`1m → 5m → 15m`); vượt 3 lần hoặc lỗi 4xx nghiệp vụ → đưa vào **Dead-Letter Queue (DLQ)** + gửi cảnh báo SLA.

#### Luồng 5: Quy trình Đơn đặt hàng Đại lý (`OrderPo`) & Hạn mức Công nợ
- **Máy trạng thái chặt chẽ (`OrdStatus`)**:
  - `PENDING` → `APPROVE` (Bắt buộc Maker != Checker + kiểm tra `CreditAvailable >= TotalValRemain` và đại lý không có hóa đơn quá hạn > 30 ngày; nếu vượt hạn mức chuyển `CREDIT_HOLD`).
  - `CREDIT_HOLD` → `APPROVE` (chỉ role `FinanceController` được mở khóa) hoặc `CANCEL`.
  - `APPROVE` → `ALLOCATED` (đẩy yêu cầu giữ hàng sang `MiniWMS`) → `DELIVERY` → `FINISH` (hoặc `PARTIAL_RETURN` khi trả hàng một phần).
  - **Cấm nhảy cóc**: Chặn hoàn toàn mọi chuyển trạng thái không hợp lệ (VD `PENDING -> FINISH`, `FINISH -> PENDING`, `CANCEL -> APPROVE`). Chỉ cho phép `VOID` trước khi `DELIVERY` (phải nhả giữ hàng `WMS Release` và ghi lý do hủy bắt buộc).
  - Ngay khi đơn chuyển `APPROVE`, tự động đóng dấu `DTimeUsed = UtcNow` lên tất cả `Product` và `Customer` liên quan để bảo vệ toàn vẹn khóa ngoại.

### 2.3 Bảng Xử lý Ngoại lệ, Hủy/Đảo ngược & Leo thang SLA

| Tình huống ngoại lệ | Điểm phát hiện | Hành động hệ thống & Đảo ngược (Reversal) | Leo thang SLA |
|---|---|---|---|
| **Sửa giá vốn / BOM khiến biên lợi nhuận < ngưỡng** | Save BOM / Import CostPrice | Cờ `MarginAlert = true`, khóa đẩy giá tự động ra kênh bán, giữ phiên bản giá cũ | Cảnh báo ngay Category Mgr & Finance (SLA xử lý: **4 giờ**) |
| **Phát hiện trùng GTIN / Barcode / SKU khi Import** | Bulk Import / Create Product | Đưa dòng lỗi vào `ImportErrorReport` (.xlsx tải lại để sửa), **không nuốt âm thầm** | Báo người import ngay tại màn hình |
| **Hủy duyệt / Thu hồi sản phẩm lỗi nhãn pháp lý** | Recall Action trên `PUBLISHED` | Chuyển `PUBLISHED -> SUSPENDED`, bắn ngay `Delist` event qua Outbox tới mọi Kênh & khóa đặt PO mới | P1 Alert tới Channel Ops & DMS trong **15 phút** |
| **Lỗi đồng bộ kênh bán (API 400 / 429 / Sai thuộc tính)** | SyncOutbox Worker | Retry 3 lần (1m, 5m, 15m); nếu lỗi cấu trúc đẩy vào `DLQ` kèm payload gốc & thông báo mã lỗi kênh | SLA xử lý lỗi DLQ: **2 giờ** trước khi tự escalate Trưởng vận hành |
| **Thay đổi ĐVT cơ bản (`Uom`) của SKU đã có `DTimeUsed`** | Update Product | **Chặn cứng (`400 BadRequest`)** sửa ĐVT cơ bản khi đã có PO/BOM/WMS dùng; bắt buộc tạo ĐVT quy đổi phụ (`L2PRD`) | Audit Log ghi lại nỗ lực thay đổi |
| **Bảng giá `SpecPrice` sắp hết hạn trong 7 ngày** | Cron Job 07:00 hàng ngày | Tự động gắn tag `EXPIRING_SOON`, gửi thông báo gia hạn hoặc chuyển về giá niêm yết gốc khi quá hạn | Nhắc trước **7 ngày**, escalate Finance trước **48 giờ** |
| **PO Chờ duyệt quá hạn SLA** | PO `PENDING` > 24h | Tự động gửi nhắc duyệt lên cấp trên (`Sales Manager` / `PIM Admin`) | > 24h nhắc nhở, > 48h đánh dấu `SLA_BREACHED` |
| **Xóa danh mục nền đang tham chiếu** | Delete Master / Product / Customer | Chặn theo `DTimeUsed` và kiểm tra FK chéo (`SpecPrice`, `BomLine`, `OrderPoDtl`, `ChannelListing`) | Hướng dẫn chuyển trạng thái `Inactive / Deprecated` |

---

## SECTION 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

> **Chuẩn bắt buộc chung cho mọi màn hình Master (100% Pure React SPA)**:
> - Hiển thị trực tiếp và phân nhóm rõ ràng trên Left Sub-Sidebar, có lọc nhanh.
> - **Phân trang chuẩn `15 / 25 / 50 dòng/trang`** (thay thế `pageSize = 10` cố định hiện tại trong `UiKit.jsx`) kèm thanh hiển thị `Trang X / Y · Tổng N bản ghi`.
> - Đủ **CRUD thật xuống DB**, Popup Picker chuẩn, Audit Trail (`CreateBy`, `CreateDTimeUtc`, `LuBy`, `LogLUDTimeUtc`), và **2 nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên thanh công cụ màn hình đó.

### 3.1 Đánh giá 9 Master hiện có (Phải nâng cấp cột 1:1 & xóa bản HTML/Razor)
Hiện `MiniPIM` mới có 9 màn hình Master trong `MastersController` + `MasterDataPage` (`Mst_Product`, `Mst_Customer`, `Mst_Area`, `Mst_CustomerGroup`, `Mst_CustomerSource`, `Mst_Province`, `Mst_District`, `Mst_Ward`, `Mst_GovIDType`). Toàn bộ các bản `.cshtml` trong `Views/` và `.html` trong `wwwroot/screens/` phải **xóa bỏ 100%**, đồng thời nâng cấp `Mst_ProductGroup` (thêm phân cấp cha-con `ProductGrpCodeParent`, `ProductGrpLevel`, `ProductGrpBUPattern` như `2019.4.ProductCenter`) và nâng cấp `Pagination` lên `15/25/50`.

### 3.2 Danh sách 12 Màn hình Master Data CÒN THIẾU / ĐANG BỊ HARDCODE (Bắt buộc bổ sung)

| STT | Màn hình Master (Entity) | Nguồn / Lý do bắt buộc | Các cột DB đầy đủ (1:1 & Khóa ngoại FK) |
|---:|---|---|---|
| **1** | **Nhãn hiệu (`Mst_Brand`)** | Khôi phục từ `2019.4.ProductCenter`. **Xóa bỏ `MASTER_BRANDS` hardcode trong `api.js`** | `Id` (PK), `OrgId` (FK), `BrandCode` (UK per Org), `BrandName`*, `NetworkBrandCode`, `CountryCode`, `WebsiteUrl`, `LogoMediaId` (FK → `MediaAssets.Id`), `Remark`, `FlagActive`, `LogLUDTimeUtc`, `LogLUBy` |
| **2** | **Đơn vị tính (`Mst_Unit`)** | Khôi phục từ `2019.4.ProductCenter`. **Xóa bỏ `MASTER_UOMS` hardcode trong `api.js`** | `Id` (PK), `OrgId` (FK), `UnitCode` (UK), `UnitCodeUser`*, `UnitName`*, `UnitCategory` (Count/Weight/Volume/Length/Service), `IsBaseDefault`, `DecimalPrecision`, `Remark`, `FlagActive`, `DTimeUsed`, `CodeGuid`, `LogLUDTimeUtc`, `LogLUBy` |
| **3** | **Thuế suất GTGT (`Mst_VATRate`)** | Khôi phục từ `2019.4.ProductCenter`. **Xóa bỏ `MASTER_VAT_RATES` hardcode** + hỗ trợ thuế 2026 | `Id` (PK), `OrgId` (FK), `VATRateCode` (UK: `VAT10/VAT8/VAT5/VAT0/KCT`), `VATRate` (decimal 5,2)*, `VATDesc`*, `TaxLawRef` (VD: Luật GTGT 2024 / NQ giảm thuế), `EffectStart`, `EffectEnd`, `FlagActive`, `LogLUDTimeUtc`, `LogLUBy` |
| **4** | **Tỷ giá ngoại tệ (`Mst_CurrencyEx`)** | Khôi phục từ `2019.4.ProductCenter`. Phục vụ định giá nhập khẩu (`USD/CNY/EUR`) & quy đổi COGS | `Id` (PK), `OrgId` (FK), `CurrencyCode` (UK)*, `CurrencyName`*, `BaseCurrencyCode` (`VND`), `BuyRate` (18,4)*, `SellRate` (18,4)*, `InterEx`, `UpdatedTime`, `SourceRate` (VCB/Manual), `Remark`, `FlagActive`, `LogLUDTimeUtc`, `LogLUBy` |
| **5** | **Loại hàng hóa & Nhóm hàng phân cấp (`Mst_ProductType` & `Mst_ProductGroup`)** | Khôi phục `Mst_ProductType` + bổ sung cây cha-con cho `ProductGroup` như `Mst_ProductGroupExt` | `Mst_ProductType`: `ProductType` (UK: `PRODUCT/SERVICE/COMBO/RAW/SEMI`), `ProductTypeName`, `AllowBom`, `AllowSerial`, `AllowLot`, `FlagActive`. `ProductGroup` bổ sung: `ProductGrpCodeParent` (FK self), `ProductGrpLevel`, `ProductGrpBUPattern`, `DefaultCompletenessRuleId`, `MinMarginPct`, `FlagActive` |
| **6** | **Từ điển Thuộc tính & Nhóm Tab Thuộc tính (`Mst_Attribute` & `Mst_AttributeGroup`)** | Thay thế `ProductAttribute` text tự do thành **Multi-Tab PIM Attributes chuẩn hóa** | `Mst_AttributeGroup`: `AttrGroupCode` (UK), `AttrGroupName`, `TabOrder`, `AppliesToGroupCode` (FK → `ProductGroups`). `Mst_Attribute`: `AttributeCode` (UK), `AttributeName`*, `AttrGroupCode` (FK), `DataType` (Text/Number/Decimal/Bool/Select/MultiSelect/Date), `UnitSuffix` (V, W, mm, ml...), `AllowedValuesJson`, `IsRequiredForPublish`, `IsVariantAxis`, `IsFilterable`, `SortOrder`, `FlagActive` |
| **7** | **Trường động Sản phẩm (`Prd_DynamicField`)** | Khôi phục từ `2019.4.ProductCenter` (bảng bị sót khi chỉ port `CustomerDynamicField`) | `Id` (PK), `OrgId` (FK), `Code` (UK)*, `Title`*, `ProductGrpCode` (FK nullable — áp dụng theo nhóm hoặc `ALL`), `DataType` (1..6), `ControlType` (0/1/3), `OptionsJson`, `DefaultValue`, `IsRequired`, `FlagActive`, `LogLUDTimeUtc`, `LogLUBy` |
| **8** | **Dòng sản phẩm & Trục Biến thể (`Mst_Model`, `Mst_SpecType1`, `Mst_SpecType2`)** | Khôi phục từ `2019.4.ProductCenter` để sinh ma trận biến thể & quản lý tương thích Model | `Mst_Model`: `ModelCode` (UK), `ModelName`*, `BrandCode` (FK → `Mst_Brand`), `OrgModelCode`, `YearFrom`, `YearTo`, `FlagActive`. `Mst_SpecType1/2`: `SpecTypeCode` (UK), `SpecTypeName`*, `AxisLabel` (VD: Màu sắc / Kích thước), `HexColorOrBadge`, `SortOrder`, `FlagActive` |
| **9** | **Phiên bản Quy cách & Thông số Logistics (`Mst_Spec` & `Mst_SpecUnit`)** | Khôi phục từ `2019.4.ProductCenter` cho đa biến thể & đồng bộ cân nặng/thể tích WMS/TMĐT | `Mst_Spec`: `SpecCode` (UK)*, `ProductId` (FK → `Products`), `SpecName`*, `ModelCode` (FK), `SpecType1` (FK), `SpecType2` (FK), `Color`, `DefaultUnitCode` (FK), `StandardUnitCode`, `FlagHasSerial`, `FlagHasLOT`, `PrimaryMediaId` (FK), `FlagActive`. `Mst_SpecUnit`: `SpecCode` (FK), `UnitCode` (FK), `Qty`, `LengthCm`, `WidthCm`, `HeightCm`, `VolumeCm3`, `GrossWeightG`, `NetWeightG`, `Barcode`, `FlagActive` |
| **10** | **Kênh phân phối & Ánh xạ Ngành hàng (`Mst_Channel` & `ChannelCategoryMap`)** | Phục vụ lõi **Channel Syndication** (Shopee, TikTok, Lazada, DMS, WMS, Stamp, Qinvoice) | `Mst_Channel`: `ChannelCode` (UK)*, `ChannelName`*, `ChannelType` (`MARKETPLACE/ECOM_WEB/INTERNAL_FLEET/POS`), `ApiEndpoint`, `AuthType`, `RateLimitPerMin`, `SyncMode` (`PUSH_WEBHOOK/BATCH_POLL`), `MinImageRatio`, `RequireLogisticsDims`, `FlagActive`. `ChannelCategoryMap`: `ChannelCode` (FK), `ProductGrpCode` (FK), `ExternalCategoryId`, `ExternalCategoryPath`, `RequiredAttrMapJson`, `FlagActive` |
| **11** | **Quản lý Mã định danh Serial / LOT & Bảo hành (`Prd_ProductID`)** | Khôi phục `Prd_ProductID` & `Prd_PrdIDCustomField` từ `2019.4.ProductCenter`, liên thông `MiniStamp` | `Id` (PK), `OrgId` (FK), `ProductID` (Serial/Lot Unique Code)*, `SpecCode` (FK → `Mst_Spec`/`Product`), `LOTNo`, `SecretNo` (mã cào/xác thực tem), `ProductionDate`, `ExpiryDate`, `BuyDate`, `WarrantyStartDate`, `WarrantyExpiredDate`, `WarrantyDurationMonths`, `BuyerCustomerCode` (FK → `Customers`), `ProductIDStatus` (`IN_STOCK/SOLD/ACTIVATED/WARRANTY/RECALLED`), `RefNo1`, `RefBiz1`, `CustomField1..5` |
| **12** | **Tiêu chuẩn Chất lượng, SSCC & Quy tắc Duyệt (`Mst_SSCCType`, `Mst_ComplianceStandard`, `Mst_ApprovalRule`)** | Bổ sung quản lý tiêu chuẩn hợp quy VN 2026 & luồng duyệt Maker-Checker | `Mst_SSCCType`: `SSCCType` (UK), `SSCCTypeName`, `FlagActive`. `Mst_ComplianceStandard`: `StdCode` (UK: `TCVN/ISO9001/QCVN/FDA`), `StdName`, `IssuingBody`, `RequireCertFile`, `FlagActive`. `Mst_ApprovalRule`: `RuleCode` (UK), `EntityScope` (`PRODUCT/BOM/SPEC_PRICE/ORDER_PO`), `ConditionJson` (VD: `Discount > 15%`), `ApproverRole`, `SlaHours`, `MinCompletenessScore`, `FlagActive` |

---

## SECTION 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Tất cả **8 báo cáo** dưới đây phải hiển thị biểu đồ tương tác + bảng tổng hợp + **Drill-down tới từng SKU/PO/Channel** + **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** đạt chuẩn tiếng Việt:

| STT | Tên Báo cáo BI | KPI & Công thức chuẩn xác | Biểu đồ & Drill-down |
|---:|---|---|---|
| **1** | **Báo cáo Độ hoàn thiện Dữ liệu Sản phẩm (PIM Completeness & Readiness)** | - `CompletenessScore(SKU)` = $\frac{\sum (W_i \times FieldFilled_i)}{\sum W_i} \times 100\%$ (Trọng số: Định danh/VAT 25%, Thuộc tính kỹ thuật 25%, Ảnh/Tài liệu DAM 20%, Logistics L×W×H & Trọng lượng 15%, Giá & BOM 15%)<br>- `Catalog Readiness Rate` = $\frac{\text{Số SKU } Published \text{ đạt } \ge 90\%}{\text{Tổng SKU Active}} \times 100\%$ | - Heatmap theo Nhóm hàng × Nhóm trường thiếu<br>- Stacked Bar theo Trạng thái (`Draft/Review/Published`)<br>- Drill-down: danh sách SKU thiếu ảnh/GTIN/L×W×H để sửa nhanh 1 click |
| **2** | **Báo cáo Giá thành BOM, Tỷ suất Lợi nhuận & Xói mòn Biên (BOM Cost Roll-up & Margin)** | - `BomEffectiveQty` = $Qty \times (1 + \frac{ScrapPct}{100})$<br>- `BomCostRollup` = $\sum (BomEffectiveQty_j \times CostPrice_j) + Overhead$<br>- `GrossMarginPct` = $\frac{SalePrice - BomCostRollup}{SalePrice} \times 100\%$<br>- `CostDriftPct` = $\frac{BomCostRollup - Product.CostPrice}{Product.CostPrice} \times 100\%$ | - Waterfall chart phân tích cấu thành giá vốn BOM<br>- Scatter plot: `Doanh số/SL` vs `Biên lợi nhuận %` (phát hiện hàng bán chạy nhưng biên âm)<br>- Drill-down tới BOM từng SP |
| **3** | **Báo cáo Quản trị Bảng giá Quy cách & Rò rỉ Giá (SpecPrice Governance)** | - `NetPrice` = $SellPrice - DiscountVnd$<br>- `ChannelMarginPct` = $\frac{NetPrice - BuyPrice}{NetPrice} \times 100\%$<br>- `ExpiringSoonCount` = Số dòng `FlagActive='1'` có `EffectDTimeEnd` trong 7 ngày tới<br>- `OverlapConflictCount` = Số cặp bảng giá trùng khóa hiệu lực | - Grouped Bar so sánh Giá bán thực tế theo Khu vực / Nhóm Đại lý<br>- Bảng cảnh báo: Bán dưới giá vốn, Chồng lấn ngày, Sắp hết hạn |
| **4** | **Báo cáo Sức khỏe Đồng bộ Đa kênh (Channel Syndication Health & SLA)** | - `ChannelSyncSuccessRate` = $\frac{SyncSuccessJobs}{TotalSyncJobs} \times 100\%$<br>- `CatalogCoverageByChannel` = $\frac{LiveListings(Channel)}{TotalPublishedSKUs} \times 100\%$<br>- `MeanTimeToPublish (MTTP)` = $AVG(FirstLiveTime - CreatedDraftTime)$<br>- `DLQ Backlog & SLA Breach %` | - Funnel chart từng kênh: `Published -> Mapped -> Queued -> Live`<br>- Line chart xu hướng lỗi sync 30 ngày<br>- Drill-down: xem payload lỗi & bấm `Retry` hàng loạt |
| **5** | **Báo cáo Doanh thu, Chiết khấu & Công nợ Đơn hàng Đại lý (OrderPO Analytics)** | - `GrossRevenue` = $\sum TotalValOrdActual$ (lọc theo `APPROVE/DELIVERY/FINISH`)<br>- `NetRevenue` = $\sum TotalPriceAfterDiscount$<br>- `EffectiveDiscountRate` = $\frac{\sum TotalValDiscountActual}{\sum TotalValOrdActual} \times 100\%$<br>- `AR Collection Rate` = $\frac{\sum TotalValPaid}{\sum TotalPriceAfterDiscount} \times 100\%$<br>- `AR Aging` (0–15, 16–30, 31–60, >60 ngày) | - Combo Bar + Line: Doanh thu & % Chiết khấu theo Tháng/Khu vực (`Area`)<br>- Top 10 Đại lý / Top 10 SKU bán chạy<br>- Bảng Aging công nợ phải thu theo `Customer` |
| **6** | **Báo cáo Kiểm toán Dữ liệu Bất thường (Data Hygiene & Anomaly)** | - Đếm theo 6 luật: `Duplicate Barcode/GTIN`, `Orphan L2PRD Unit` (giá quy đổi không tỷ lệ với `ValConvert`), `Missing Weight/Dims`, `Dịch vụ (SERVICE) gắn nhầm cờ Serial/Lot`, `SKU Inactive vẫn còn niêm yết Live`, `PO có dòng đơn giá = 0` | - KPI Card theo mức độ (`Critical / Warning / Info`)<br>- Danh sách ngoại lệ kèm nút điều hướng thẳng vào bản ghi lỗi |
| **7** | **Báo cáo Kho Tài nguyên Số (DAM Asset Utilization & Quality)** | - `DAM Coverage` = $\frac{\text{SKU có } \ge 3 \text{ ảnh chuẩn + 1 Datasheet}}{\text{Tổng SKU Active}} \times 100\%$<br>- `StorageUsedMB`, `OrphanAssetsCount` (tệp không gắn SKU/Customer nào), `LowResAssetsCount` (không đạt chuẩn sàn TMĐT) | - Donut chart dung lượng theo định dạng (`PNG/JPG/SVG/PDF`)<br>- Danh sách tệp mồ côi để dọn dẹp tối ưu DB/Storage |
| **8** | **Báo cáo Tuân thủ Pháp lý Hàng hóa, Thuế GTGT & Nhãn VN 2026** | - `TaxComplianceRate` = % SKU có `VatRateCode` hợp lệ theo biểu thuế hiện hành & đồng bộ sang `QinvoiceLite`<br>- `LabelingComplianceRate` = % SKU có đủ trường NĐ 111/2021 (`Origin`, `Std`, `Expiry`, `UserGuide`, `QuyCach`)<br>- `TraceabilityRate` = % SKU bắt buộc có `GTIN` / `Serial` / `Lot` đã liên thông `MiniStamp` | - Checklist tuân thủ theo Nhóm hàng<br>- Xuất bộ hồ sơ PDF kiểm tra nội bộ trước thanh tra TMĐT / Thuế / QLTT |

---

## SECTION 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ VN 2026

### 5.1 Ma trận Quyền hạn RBAC (7 Vai trò Doanh nghiệp)

> **Bắt buộc kỹ thuật**: Gắn `[Authorize]` toàn bộ API nghiệp vụ (trừ `/healthz` và `/api/v1/catalog/{code}` nếu cấu hình chế độ Public Catalog theo API Key đọc-only); ánh xạ Claim `role` từ `MiniSSO` JWT hoặc scoped token theo `OrgId`. Áp dụng nghiêm ngặt **Maker != Checker** (`CreatedBy != ApprovedBy` / `SubmittedBy != ApprovedBy`).

| Nhóm chức năng / Thao tác | `PIM_ADMIN` | `CATEGORY_MGR` | `CONTENT_DAM` | `RD_ENGINEER` | `FINANCE_CTRL` | `CHANNEL_OPS` | `DEALER_VIEWER` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Quản trị Tenant, API Key, RBAC, Approval Rules | **Full** | — | — | — | — | — | — |
| Danh mục Master nền (Brand, Unit, VAT, Area, Geo) | **Full** | **Read/Req** | **Read** | **Read** | **VAT/Curr** | **Read** | — |
| Từ điển Thuộc tính (`Mst_Attribute`), `DynamicField` | **Full** | **Full** | **Read** | **Read** | — | **Read** | — |
| Tạo/Sửa SKU Nháp, Làm giàu Mô tả & Media (DAM) | **Full** | **Full** | **Full** | **TechSpecs** | — | **ChannelText** | **Read (Active)** |
| Duyệt Xuất bản Sản phẩm (`Content/Compliance -> Published`) | **Full** | **Approve** (nếu không phải người tạo) | **Submit** | **TechSign** | — | — | — |
| Quản trị Định mức BOM, Hao hụt & Duyệt ECO | **Full** | **Read/ViewCost** | — | **Create/Edit** | **ApproveCost** | — | — |
| Thiết lập `SpecPrice` & Phê duyệt Giá / Mở khóa Bán lỗ | **Full** | **Propose** | — | — | **Approve/Floor** | **Read** | **Read (OwnGrp)** |
| Cấu hình Kênh, Mapping Ngành hàng & Đẩy Sync Outbox | **Full** | **Read** | **MediaSync** | — | — | **Full + Retry** | — |
| Lập PO Đại lý (`PENDING`) | **Full** | **Create** | — | — | — | **Create** | **Create (Self)** |
| Duyệt PO (`APPROVE`) & Mở khóa `CREDIT_HOLD` | **Full** | **Approve** (trong hạn mức) | — | — | **Approve + CreditUnlock** | — | — |
| Xem Báo cáo BI & Xuất Excel / PDF | **Full** | **Full** | **DAM/Readiness** | **BOM/Cost** | **Margin/Price/AR** | **Sync/Channel** | **Own Catalog** |

### 5.2 Quy tắc Tự động hóa (10 Automation Rules)

1. **Auto-Completeness Gate**: Khi cập nhật `Product`, `ProductAttribute`, `MediaAsset` hoặc `SpecUnit`, tự động tính lại `CompletenessScore` và cập nhật `MissingFieldsJson`. Tự động chặn chuyển sang `CONTENT_REVIEW` nếu thiếu bất kỳ trường `IsRequiredForPublish`.
2. **BOM Cost Roll-up Cascade**: Khi giá `CostPrice` của bất kỳ nguyên liệu thành phần nào thay đổi (hoặc tỷ giá `Mst_CurrencyEx` thay đổi), tự động tính lại `RolledUpCost` cho toàn bộ BOM cha và sản phẩm `COMBO` liên quan; nếu `GrossMarginPct < MinMarginPct`, tự động gắn cờ `MarginAlert` và tạo thông báo cho `FINANCE_CTRL`.
3. **Auto-Stamp `DTimeUsed`**: Khi `OrderPo` chuyển sang `APPROVE`, hoặc `ChannelListing` lần đầu `LIVE`, hoặc `Prd_ProductID` phát sinh tem, tự động đánh dấu `DTimeUsed = DateTime.UtcNow` trên `Product` và `Customer` (khóa xóa cứng mãi mãi).
4. **SpecPrice Auto-Expiration & Pre-Alert**: Job chạy `00:05` và `07:00` mỗi ngày tự động chuyển `FlagActive = '0'` / `Status = EXPIRED` với bảng giá quá `EffectDTimeEnd`, đồng thời gửi nhắc nhở các bảng giá còn $\le 7$ ngày.
5. **Auto-Outbox Dispatch on Publish**: Khi sản phẩm đạt `PUBLISHED` hoặc `SpecPrice` chuyển `ACTIVE`, tự động tạo bản ghi `SyncOutboxJob` cho mọi kênh đang bật `AutoSync = true` (kèm `IdempotencyKey` chống trùng).
6. **Smart Dedupe & Pre-Check khi Import**: API `/api/import/products` và màn hình Import tự động chuẩn hóa tiếng Việt có dấu, kiểm tra trùng `Code`, `ProductCodeUser`, `Barcode`, `GTIN`, kiểm tra hợp lệ `BrandCode`/`UnitCode`/`VATRateCode` theo bảng Master DB (không tạo mồ côi), xuất file Excel các dòng lỗi kèm lý do cụ thể.
7. **Auto-Generate Variant Matrix (`Spec Generator`)**: Chọn Product Root + chọn các giá trị `SpecType1` (VD: 3 màu) × `SpecType2` (VD: 4 size) → tự động sinh 12 `Mst_Spec` con, kế thừa thuế VAT, nhóm hàng, ảnh gốc và thuộc tính chung từ Root.
8. **Auto-Clean / Warn Media Constraints**: Khi chọn ảnh đẩy vào Slot Sàn TMĐT, tự kiểm tra MIME type, dung lượng tối đa, và phát hiện hash SHA-256 trùng lặp để tái sử dụng `MediaAsset` thay vì lưu nhân bản Base64 gây phình DB.
9. **Credit Limit & Aging Guard on OrderPO**: Trước khi `APPROVE` PO, cộng tổng `TotalValRemain` các PO chưa tất toán của `DealerCode`; nếu vượt `Customer.CreditLimit` hoặc có PO quá hạn thanh toán > 30 ngày → tự động chuyển `CREDIT_HOLD`.
10. **SLA Escalation Engine**: Quét mỗi 15 phút các tác vụ quá SLA (`ApprovalRequest > 24h`, `DLQ SyncError > 2h`, `MarginAlert > 4h`) để tăng mức độ ưu tiên và ghi nhận KPI xử lý.

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Lĩnh vực Pháp lý / Rủi ro | Quy định áp dụng tại Việt Nam (2026) | Kiểm soát kỹ thuật bắt buộc trong `MiniPIM` |
|---|---|---|
| **1. Thuế GTGT & Hóa đơn Điện tử** | Luật Thuế GTGT số 48/2024/QH15 (hiệu lực từ 01/07/2025, áp dụng xuyên suốt 2026), chính sách giảm VAT (8% theo Nghị quyết Quốc hội nếu còn gia hạn) & Nghị định 70/2025/NĐ-CP sửa đổi NĐ 123/2020/NĐ-CP | - Bảng `Mst_VATRate` quản lý theo khoảng thời gian hiệu lực (`EffectStart..EffectEnd`), phân biệt rạch ròi `VAT10`, `VAT8`, `VAT5`, `VAT0`, `KCT`.<br>- Bắt buộc mã SKU đồng bộ `ProductCode`, `ProductName`, `UnitCode`, `VATRateCode` chuẩn sang `QinvoiceLite` để tránh sai lệch tên hàng/thuế suất trên hóa đơn điện tử TT78 2.1.0. |
| **2. Ghi nhãn Hàng hóa Bắt buộc** | Nghị định 43/2017/NĐ-CP & Nghị định 111/2021/NĐ-CP về nhãn hàng hóa lưu thông tại VN & hàng nhập khẩu | - Trường bắt buộc trước khi `PUBLISHED` đối với `PRODUCT`: Tên hàng hóa tiếng Việt (`Name`), Xuất xứ (`ProductOrigin`), Quy cách/Định lượng (`ProductQuyCach` + `Uom`), Ngày sản xuất/HSD (`ProductExpiry` nếu thuộc nhóm có hạn), Thành phần (`BomLines` hoặc `Attributes`), HDSD & Cảnh báo an toàn (`ProductUserGuide`), Tên/Địa chỉ tổ chức chịu trách nhiệm (`Org`/NPP). |
| **3. Mã số Mã vạch & Truy xuất Nguồn gốc** | Thông tư 24/2024/TT-BKHCN & chuẩn GS1 (GTIN-8/12/13/14, SSCC-18) | - Kiểm tra thuật toán **GS1 Check Digit** cho trường `Gtin` và `Barcode` (không chỉ check `DigitsOnlyRx`!).<br>- Bắt buộc `FlagSerial` / `FlagLot` tách bạch, liên thông `Prd_ProductID` sang `MiniStamp` phục vụ QR truy xuất nguồn gốc & bảo hành điện tử. |
| **4. Bảo vệ Người tiêu dùng & TMĐT** | Luật Bảo vệ quyền lợi người tiêu dùng 2023 & Nghị định 52/2013/NĐ-CP (sửa đổi NĐ 85/2021/NĐ-CP) về thông tin hàng hóa trên Sàn TMĐT | - Lưu vết **`ProductVersion` bất biến** kèm ảnh/thông số/giá niêm yết tại thời điểm phát hành để đối chứng tranh chấp khiếu nại khách hàng.<br>- Cờ cấm đồng bộ sản phẩm hết hạn công bố hoặc bị thu hồi (`Recall -> Delist` tự động). |
| **5. An toàn Vận hành & Render 512MB** | Chính sách Render Free 512MB RAM & Chuẩn sạch thương hiệu hệ sinh thái | - Chuyển sinh PDF từ `QuestPDF` (SkiaSharp native tốn RAM) sang **`PdfSharpCore`** thuần managed C# + font `DejaVu Sans` Linux.<br>- Cấu hình `Dockerfile`: `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000` (256MB), `DOTNET_TieredPGO=0`.<br>- Chạy `Seeder.SeedAsync` ở `IHostedService` nền hoặc lazy-once để `/healthz` trả `200 OK` tức thì.<br>- **Quét sạch 100% chuỗi thương hiệu legacy** trong `PlatformPortalService.cs` và toàn hệ thống. |

---

## SECTION 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / WAVE 2 / WAVE 3)

### 6.0 Dọn dẹp Kiến trúc Bắt buộc (Pre-Wave Hygiene)
1. **Xóa 100% giao diện không phải React SPA**:
   - Xóa thư mục `Views/` (33 file `.cshtml`), xóa 4 MVC View Controllers (`Controllers.cs`, `LoadDataCustomerController.cs`, `Mst_CustomerController.cs`, `Mst_ProductController.cs`), đổi `AddControllersWithViews()` → `AddControllers()` trong `Program.cs`.
   - Xóa toàn bộ 12 file `.html`, `.js`, `.css` trong `wwwroot/screens/`.
   - Xóa `<iframe>` và các link `/screens/*.html` trong `ScreensCatalogPage.jsx`; thay bằng trình xem schema/route React SPA trực tiếp (`<ParityScreenView />`).
2. **Xóa sạch 100% chuỗi thương hiệu cũ**:
   - Sửa `PlatformPortalService.cs` (dòng 38, 58–67) thay bằng thương hiệu `MiniPIM Enterprise` và thông tin liên hệ chuẩn sạch.
3. **Chuẩn hóa Pagination & Export Header**:
   - Sửa `UiKit.jsx` `<Pagination />` hỗ trợ chọn kích thước trang **`15 / 25 / 50`** trên mọi bảng.
   - Giữ sẵn nút `Xuất Excel (.xlsx)` và `In / Tải PDF` trên Top Sub-bar (`App.jsx`), `DashboardPage.jsx` và tất cả các trang Master/Báo cáo.

---

### 6.1 WAVE 1: Nền tảng Bảo mật, Dọn dẹp Master Hardcode & Vá Logic Giá/Đơn (Tuần 1–2)

#### A. DB Schema Delta (Wave 1)
1. Bổ sung 5 bảng Master thay thế hardcode:
   - `MstBrands` (`Id, OrgId, BrandCode, BrandName, CountryCode, LogoMediaId, Remark, FlagActive, LogLUDTimeUtc, LogLUBy`)
   - `MstUnits` (`Id, OrgId, UnitCode, UnitCodeUser, UnitName, UnitCategory, DecimalPrecision, Remark, FlagActive, DTimeUsed, LogLUDTimeUtc, LogLUBy`)
   - `MstVatRates` (`Id, OrgId, VatRateCode, VatRate, VatDesc, TaxLawRef, EffectStart, EffectEnd, FlagActive, LogLUDTimeUtc, LogLUBy`)
   - `MstCurrencyExes` (`Id, OrgId, CurrencyCode, CurrencyName, BaseCurrencyCode, BuyRate, SellRate, UpdatedTime, FlagActive, LogLUDTimeUtc, LogLUBy`)
   - `MstProductTypes` (`Id, OrgId, ProductType, ProductTypeName, AllowBom, AllowSerial, AllowLot, FlagActive`)
2. Bổ sung cột cho bảng hiện tại:
   - `ProductGroups`: thêm `ProductGrpCodeParent`, `ProductGrpLevel`, `ProductGrpBUPattern`, `MinMarginPct` (`decimal(5,2)`), `FlagActive`.
   - `Customers`: thêm `CreditLimit` (`decimal(18,2)`), `PaymentTermDays` (`int`), `CurrentArBalance` (`decimal(18,2)`).
   - `SpecPrices`: thêm `PriceType` (`REGULAR/PROMO/CONTRACT`), `MinQty` (`decimal(18,3)`), `ApprovalStatus` (`DRAFT/PENDING/ACTIVE/EXPIRED`), `ApprovedBy`, `ApprovedDTimeUtc`. Đánh Unique/Check chồng lấn `(OrgId, SpecCode, UnitCode, AreaCode, CustomerGrpCode, PriceType, MinQty, EffectDTimeStart, EffectDTimeEnd)`.
   - `AuditLogs`: (`Id, OrgId, EntityName, EntityId, EntityCode, Action, Actor, Role, DiffJson, CreatedAtUtc`).

#### B. Backend Endpoints & Logic (Wave 1)
- Gắn `[Authorize]` + Role Policy lên toàn bộ `ApiV1*`, `MastersController`, `ExportController` và các Minimal APIs ghi dữ liệu (`/api/import/*`, `/api/orgs/register`).
- Thêm CRUD endpoints cho 5 Master mới vào `MastersController` (`/api/v1/masters/mst_brand`, `mst_unit`, `mst_vatrate`, `mst_currencyex`, `mst_producttype`) và Export tương ứng trong `ExportController`.
- Sửa `ApiV1Wave6Controller.ResolveSpecPrice`: lọc theo `EffectDTimeStart <= Today <= EffectDTimeEnd`, `ApprovalStatus == "ACTIVE"`, `MinQty <= qty`; thêm guard chặn chồng lấn ngày & chặn bán lỗ (`NetSell < BuyPrice`).
- Siết chặt FSM trong `ApiV1Wave2Controller.ChangeOrderPoStatus` (bảng chuyển trạng thái hợp lệ `Dictionary<string, string[]>`, kiểm tra `CreditLimit`, `Maker != Checker`, tự đóng dấu `DTimeUsed`).
- Chuyển `PimExportService` PDF từ `QuestPDF` sang `PdfSharpCore`, sửa `Dockerfile` & chuyển `Seeder` sang `BackgroundService` để `/healthz` phản hồi `< 50ms`.

#### C. React SPA Pages (Wave 1)
- Xóa `MASTER_BRANDS`, `MASTER_UOMS`, `MASTER_VAT_RATES` khỏi `clientapp/src/api.js` → nạp động từ API Master DB.
- Mở rộng `MasterDataPage.jsx` hoặc tách `CatalogMastersPage.jsx` chứa 5 tab mới (`Nhãn hiệu`, `ĐVT`, `Thuế VAT`, `Tỷ giá`, `Loại hàng`) với phân trang `15/25/50` + Xuất XLSX/PDF.
- Cập nhật `OrderPosPage.jsx` & `SpecPricesPage.jsx` hiển thị cảnh báo biên lợi nhuận, hạn mức công nợ & chọn `15/25/50` dòng.

---

### 6.2 WAVE 2: Lõi PIM Doanh nghiệp — Multi-Tab Attributes, Variants, ECO BOM & Phê duyệt (Tuần 3–5)

#### A. DB Schema Delta (Wave 2)
1. **Từ điển Thuộc tính & Trường động**:
   - `MstAttributeGroups` (`Id, OrgId, AttrGroupCode, AttrGroupName, TabOrder, ProductGrpCode, FlagActive`)
   - `MstAttributes` (`Id, OrgId, AttributeCode, AttributeName, AttrGroupCode, DataType, UnitSuffix, AllowedValuesJson, IsRequiredForPublish, IsVariantAxis, IsFilterable, SortOrder, FlagActive`)
   - `PrdDynamicFields` (`Id, OrgId, Code, Title, ProductGrpCode, DataType, ControlType, OptionsJson, DefaultValue, IsRequired, FlagActive`)
   - Nâng cấp `ProductAttributes`: thêm `AttributeId` (FK nullable → `MstAttributes`), `AttrGroupCode`, `SortOrder`.
2. **Ma trận Biến thể & Kích thước Logistics**:
   - `MstModels` (`Id, OrgId, ModelCode, ModelName, BrandCode, YearFrom, YearTo, FlagActive`)
   - `MstSpecType1s` & `MstSpecType2s` (`Id, OrgId, TypeCode, TypeName, BadgeColor, SortOrder, FlagActive`)
   - `MstSpecs` (`Id, OrgId, ProductId, SpecCode, SpecName, ModelCode, SpecType1, SpecType2, Barcode, Gtin, PrimaryMediaId, FlagHasSerial, FlagHasLot, FlagActive`)
   - `MstSpecUnits` (`Id, OrgId, SpecCode, UnitCode, QtyConvert, LengthCm, WidthCm, HeightCm, VolumeCm3, GrossWeightG, NetWeightG, FlagActive`)
3. **Vòng đời, Phiên bản & BOM ECO**:
   - Nâng cấp `Products`: thêm `LifecycleStatus` (`DRAFT/ENRICHING/CONTENT_REVIEW/COMPLIANCE_REVIEW/APPROVED/PUBLISHED/DEPRECATED/ARCHIVED`), `CompletenessScore` (`int`), `MissingFieldsJson`, `CurrentVersion` (`int`), `PublishedAtUtc`, `PublishedBy`.
   - `ProductVersions` (`Id, OrgId, ProductId, VersionNo, SnapshotJson, ChangeReason, CreatedBy, ApprovedBy, CreatedAtUtc`).
   - `BomHeaders` (`Id, OrgId, ProductId, RevisionCode, Status, EffectiveFrom, EffectiveTo, RolledUpMaterialCost, LaborOverheadCost, TotalBomCost, ApprovedBy, ApprovedAtUtc`).
   - Nâng cấp `BomLines`: thêm `BomHeaderId` (FK), `ScrapPct` (`decimal(5,2)`), `SortOrder`, `SubstituteCodesJson`.
   - `ApprovalRequests` (`Id, OrgId, EntityType, EntityId, EntityCode, ActionType, PayloadJson, Status, RequestedBy, RequestedAtUtc, SlaDueAtUtc, ReviewedBy, ReviewedAtUtc, ReviewNote`).
   - `PrdProductIds` (`Id, OrgId, ProductID, SpecCode, LotNo, SecretNo, ProductionDate, ExpiryDate, WarrantyMonths, BuyerCustomerCode, Status`).

#### B. Backend Endpoints & Services (Wave 2)
- `CompletenessService`: chấm điểm hoàn thiện 0–100% theo `ProductGroup` & `MstAttribute` bắt buộc; kiểm tra Check Digit GS1 cho `GTIN`.
- `BomEngineService`: kiểm tra chu trình đệ quy DFS đa cấp, tính hao hụt `Scrap%`, Roll-up COGS và cảnh báo xói mòn biên lợi nhuận.
- `WorkflowApprovalService`: Endpoint `POST /api/v1/products/{id}/submit-review`, `POST /api/v1/approvals/{id}/approve`, `POST /api/v1/approvals/{id}/reject`, `GET /api/v1/products/{id}/versions`, `POST /api/v1/products/{id}/rollback/{versionNo}`.
- `SpecVariantService`: `POST /api/v1/products/{id}/generate-variants` (sinh ma trận `Mst_Spec` từ 2 trục `SpecType1 × SpecType2`) + CRUD `Mst_SpecUnit` (kích thước L×W×H, trọng lượng).
- `MediaAssetService`: bổ sung tính hash `Sha256`, kiểm tra trùng ảnh, lưu metadata `WidthPx, HeightPx` để kiểm tra tỷ lệ ảnh sàn TMĐT.

#### C. React SPA Pages (Wave 2)
- **`ProductsPage.jsx` nâng cấp thành Product Workbench 6 Tab**:
  1. Tab 1: Định danh, Taxonomy, GTIN (GS1 validator) & Pháp lý VN 2026
  2. Tab 2: **Multi-Tab Dynamic Attributes** (tự render theo `MstAttributeGroup` & `PrdDynamicField`)
  3. Tab 3: **Ma trận Biến thể (`Mst_Spec`) & Logistics L×W×H (`Mst_SpecUnit`)**
  4. Tab 4: **BOM ECO & Cost Roll-up** (đa cấp, hao hụt, biểu đồ cấu thành giá vốn)
  5. Tab 5: **DAM Media & Datasheet** (kiểm tra kích thước ảnh chuẩn kênh)
  6. Tab 6: **Lịch sử Phiên bản, So sánh Diff & Phê duyệt**
- Thêm trang **`ApprovalCenterPage.jsx`** (`/approvals`) — Trung tâm duyệt hàng hóa, BOM ECO, Bảng giá và PO tập trung kèm đồng hồ đếm SLA.
- Thêm trang **`AttributesMasterPage.jsx`** (`/attributes-master`) — Quản lý `Mst_AttributeGroup`, `Mst_Attribute`, `Prd_DynamicField`, `Mst_Model`, `Mst_SpecType1/2`, `Prd_ProductID`.

---

### 6.3 WAVE 3: Động cơ Syndication Đa kênh, Báo cáo BI & Đồng bộ Hệ sinh thái (Tuần 6–8)

#### A. DB Schema Delta (Wave 3)
1. `MstChannels` (`Id, OrgId, ChannelCode, ChannelName, ChannelType, ApiBaseUrl, AuthConfigEncrypted, AutoSyncOnPublish, MinImageRatio, RequireDims, FlagActive`)
2. `ChannelCategoryMaps` (`Id, OrgId, ChannelCode, ProductGrpCode, ExternalCatId, ExternalCatPath, AttrMappingJson, FlagActive`)
3. `ChannelListings` (`Id, OrgId, ChannelCode, ProductId, SpecCode, ExternalItemId, ExternalSkuId, ListingStatus, ChannelPrice, SyncedVersion, LastSyncedAtUtc, LastErrorCode, LastErrorMessage`)
4. `SyncOutboxJobs` (`Id, OrgId, IdempotencyKey, ChannelCode, EntityType, EntityId, EventType, PayloadJson, Status, RetryCount, MaxRetries, NextRetryAtUtc, ErrorDetail, CreatedAtUtc, CompletedAtUtc`)

#### B. Backend Endpoints & Workers (Wave 3)
- `SyndicationHostedService` (`BackgroundService`): đọc `SyncOutboxJobs` (`QUEUED` / đến hạn `NextRetryAtUtc`), đẩy theo Adapter kênh (`ShopeeAdapter`, `TikTokAdapter`, `MiniWmsWebhookAdapter`, `MiniDmsWebhookAdapter`, `MiniStampWebhookAdapter`, `QinvoiceCatalogAdapter`), hỗ trợ Exponential Backoff & chuyển `DEAD_LETTER`.
- API Syndication: `GET /api/v1/channels`, `POST /api/v1/channels/{code}/category-maps`, `POST /api/v1/syndication/push` (chọn nhiều SKU/kênh), `GET /api/v1/syndication/outbox` (lọc DLQ), `POST /api/v1/syndication/outbox/{id}/retry`.
- API Báo cáo BI (`/api/v1/reports/*` + Export XLSX/PDF cho từng báo cáo):
  - `GET /api/v1/reports/completeness`
  - `GET /api/v1/reports/bom-margin`
  - `GET /api/v1/reports/price-governance`
  - `GET /api/v1/reports/channel-sync`
  - `GET /api/v1/reports/order-revenue-aging`
  - `GET /api/v1/reports/data-anomalies`
  - `GET /api/v1/reports/dam-coverage`
  - `GET /api/v1/reports/compliance-2026`

#### C. React SPA Pages (Wave 3)
- **`ChannelSyndicationPage.jsx`** (`/syndication`): 4 tabs (*Danh sách Kênh & Cấu hình*, *Ánh xạ Ngành hàng & Thuộc tính*, *Trạng thái Niêm yết SKU theo Kênh*, *Hàng đợi Sync Outbox & Dead-Letter Retry*).
- **`ReportsCenterPage.jsx`** (`/reports`): 8 tabs báo cáo BI đầy đủ biểu đồ trực quan, bộ lọc ngày/nhóm/kênh, drill-down 1 click sang màn sửa SKU/PO, kèm nút **Xuất Excel (.xlsx)** & **In / Tải PDF**.
- **`DashboardPage.jsx` nâng cấp**: bổ sung widget *Độ hoàn thiện Catalog trung bình*, *Cảnh báo Biên lợi nhuận BOM*, *Tỷ lệ đồng bộ Kênh 24h*, và *Hàng chờ Duyệt / SLA*.

---

### 6.4 Tổng kết Trạng thái Đích sau Wave 1–3
- **Kiến trúc UI**: **100% Pure React SPA** (0 file `.cshtml`, 0 file `.html` màn hình con, 0 `<iframe>`, 0 chuỗi thương hiệu cũ).
- **Thực thể DB**: Từ `20` bảng nâng lên **`39` bảng** chuẩn hóa toàn diện (`Mst_Brand`, `Mst_Unit`, `Mst_VATRate`, `Mst_CurrencyEx`, `Mst_ProductType`, `Mst_Attribute`, `Mst_AttributeGroup`, `Prd_DynamicField`, `Mst_Model`, `Mst_SpecType1/2`, `Mst_Spec`, `Mst_SpecUnit`, `Prd_ProductID`, `Mst_Channel`, `ChannelCategoryMap`, `ChannelListing`, `SyncOutboxJob`, `ProductVersion`, `BomHeader`, `ApprovalRequest`, `AuditLog`...).
- **Năng lực Nghiệp vụ**: Phủ kín 100% vòng đời PIM Enterprise từ khởi tạo Master → làm giàu đa tab & biến thể → kiểm soát BOM/COGS & bảng giá → phê duyệt đa tầng → đồng bộ đa kênh có retry/DLQ → báo cáo BI & tuân thủ pháp luật VN 2026.
