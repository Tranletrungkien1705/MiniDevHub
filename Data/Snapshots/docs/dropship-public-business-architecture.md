# Kiến Trúc Nghiệp Vụ Toàn Trình & Thiết Kế Hệ Thống Public Dropshipping Management — `DropshipOpsVN` (Phiên bản 2026 Enterprise)

> **Phạm vi tài liệu**: Kiểm toán hiện trạng thực tế của `DropshipOpsVN` (`https://dropshipopsvn.onrender.com`) và thiết kế bản kiến trúc chuẩn doanh nghiệp cho **Người dùng Quản trị Dropshipping Công khai (Public Users)** tại Việt Nam năm 2026 (luồng **1688 / Taobao / Douyin / Tổng kho VN ➔ TikTok Shop / Shopee / Lazada / Facebook-Zalo / B2B**), đảm bảo **100% React SPA**, **cô lập tuyệt đối 1 chiều** khỏi cổng quản trị nội bộ, đầy đủ **10 màn hình Master Data** và **8 Báo cáo Doanh thu & Vận hành BI**.

---

## Tóm Tắt Điều Hành (Executive Summary)

Qua kiểm toán trực tiếp toàn bộ mã nguồn Backend (.NET 8 + EF Core 8) và Frontend (React 18 + Vite trong `clientapp/src/`), `DropshipOpsVN` hiện đã xây dựng được **bộ khung mô phỏng & tác nghiệp lõi tốt** cho 6 phân hệ chính (Sourcing 120 SKU, Workflow 6 luồng, Đơn hàng & Chống bom COD, Studio Video 9:16 + KOC, Sổ cái Lô hàng 7 bước & 7 chế độ Thuế 2026, CSKH & Nhãn phụ NĐ 43, xuất Excel/PDF/XML TT78 2.1.0).

Tuy nhiên, để vận hành như một **Nền tảng Quản trị Dropshipping thực thụ cho Public Users**, hệ thống đang tồn tại **4 nhóm lỗ hổng kiến trúc nghiêm trọng**:

1. **Vi phạm ranh giới cô lập 1 chiều (Critical Boundary Leak)**: Backend (`EcosystemBlueprintService.cs`, `ShipmentLedgerService.cs`) và Frontend (`PlaybooksEcosystemView.jsx`, `ShipmentLedgerView.jsx`, `OverviewPage.jsx`, `AfterSalesPage.jsx`, `Tt78XmlPreviewModal.jsx`) đang trả về và hiển thị trực tiếp **35 URL ứng dụng nội bộ**, bao gồm **`https://minisso.onrender.com`** (gốc cổng SSO/Admin nội bộ) cùng loạt app nội bộ (`MiniRBAC`, `MiniHR`, `MiniForm`, `MiniGate`, `MiniHTC`, `MiniDMS`, `MiniWMS`, `MiniOrigin`, `MiniStamp`, `MiniAccounting`, `MiniService`, `MiniCSKH`, `QinvoiceLite`, ...).
2. **Thiếu hoàn toàn tầng Master Data chuẩn hóa (0/10 bảng Master độc lập)**: Hiện tại dữ liệu danh mục bị nhồi chung vào 1 bảng phẳng `SupplierOffers` (gộp Sản phẩm + SKU + NCC + Giá kênh) hoặc hardcode thành mảng tĩnh trong JSX/C# (`CARRIERS`, `PROVINCES`, `EXPENSE_TYPES`, biểu phí sàn 2026, mẫu ZNS). Chưa có danh mục độc lập cho Sản phẩm/Biến thể/Combo, Ngành hàng, NCC, Kho & ĐVVC, Kênh bán/Gian hàng, Khách hàng & Blacklist COD, Hồ sơ KOC, Bảng giá, Quy tắc Thuế/Tỷ giá, Lý do Hoàn/SLA/Mẫu thông báo.
3. **Thiếu hoàn toàn Phân hệ Báo cáo Doanh thu & BI (0/8 màn hình Báo cáo quản trị)**: Người dùng Public không xem được **Báo cáo Doanh thu & Lợi nhuận Ròng theo Ngày/Tuần/Tháng/Quý**, chưa có Báo cáo Tuổi tồn kho & Hàng đang đi đường, chưa có Báo cáo Tỷ lệ giao thành công/Hoàn COD theo ĐVVC & Tỉnh/Thành, chưa có Báo cáo Đối soát Ví sàn / COD / Công nợ NCC, chưa có Sổ đăng ký HĐĐT & Thuế 2026 tổng hợp.
4. **Ràng buộc dữ liệu tác nghiệp chưa đủ cho vận hành thật**: `DropshipOrder` chỉ lưu được **1 SKU/đơn** (thiếu bảng `OrderLines` cho đơn nhiều sản phẩm/Combo) và thiếu `PUT`/`DELETE`; `AfterSalesTickets` & `ShipmentBatches` thiếu chỉnh sửa/xóa; chưa có bảng Đơn đặt hàng xưởng (`PurchaseOrders`) tách biệt trước khi lên Lô hàng (`ShipmentBatches`); thiếu kênh **Taobao/Douyin** ở bộ lọc nguồn hàng và **Lazada** ở kênh bán; PDF hiện đang dùng **QuestPDF** (kéo thư viện native SkiaSharp) thay vì **PdfSharpCore** thuần managed tối ưu cho Render Free 512MB.

---

## Phần A — Kiểm Toán Hiện Trạng `DropshipOpsVN` (Current State Audit)

### A.1. Kiểm toán Cơ sở dữ liệu hiện có (`Data/AppDbContext.cs`)

`AppDbContext` hỗ trợ song song PostgreSQL (Neon, schema `dropshipops`) và SQLite (`dropshipops.db`) với **11 bảng thực thể**:

| # | Bảng DB (`DbSet`) | Khóa chính / Unique Index | Dữ liệu Seed thực tế | Vai trò hiện tại & Thiếu hụt cấu trúc |
|---|---|---|---|---|
| 1 | `SupplierOffers` | `Id`, Unique `SkuCode` | **120 SKU** (`36` tại `SourcingSeeder.cs` + `84` tại `SourcingSeeder.Expanded.cs`) | Bảng "lai" gộp chung Product + SKU + Supplier + Target Price + Competitor Benchmark. Không tách được 1 Sản phẩm nhiều Biến thể (Size/Màu/Phiên bản) hay 1 SKU nhiều NCC cạnh tranh giá. |
| 2 | `MarketScanLogs` | `Id`, Index `ScannedAtUtc` | Seed 1+ log | Lưu lịch sử quét tỷ giá CNY/USD và Top Movers. |
| 3 | `MarketTrendAlerts` | `Id`, Index `PublishedAtUtc` | Tin Google News VN RSS + fallback | Tin tức TMĐT & Logistics live. |
| 4 | `DropshipWorkflows` | `Id`, Unique `Code` | **6 workflows** (`DS-WF-01`..`06`) | Lưu quy trình dạng JSON (`StepsJson`). |
| 5 | `DropshipWorkflowRunLogs` | `Id`, Index `WorkflowId` | **2 logs** ban đầu | Nhật ký mô phỏng chạy workflow theo SKU. |
| 6 | `DropshipOrders` | `Id`, Unique `OrderCode` | **25 đơn hàng** (`DH-2612-001`..`025`) | **Hạn chế lớn**: Chỉ lưu 1 `SkuCode`, `ProductName`, `Quantity` phẳng trên header đơn; không có bảng con `OrderLines`; `CustomerName`/`MaskedPhone` là chuỗi rời, không liên kết `CustomerId` hay bảng Blacklist COD; không lưu `StoreId`, `OrderDate`, `DeliveredAt`, `ReturnedAt`, `ReturnReasonCode`, `CarrierFeeVnd`, `AdsCostVnd`. |
| 7 | `KocCampaigns` | `Id`, Unique `CampaignCode` | **12 chiến dịch** (`KOC-2612-01`..`12`) | Có tính tự động thuế Affiliate 7% (NĐ 117/2025) & TNCN booking 10% (>= 2tr, TT 111/2013), nhưng thiếu danh bạ Master KOC (MST cá nhân, CCCD, STK ngân hàng, hợp đồng, lịch sử các chiến dịch). |
| 8 | `AfterSalesTickets` | `Id`, Unique `TicketCode` | **15 phiếu CSKH** (`TK-2612-01`..`15`) | Chưa liên kết khóa ngoại thực tới `OrderId`, `BatchId`, `ReasonCode`; chưa có bảng bảo hành theo serial/QR độc lập. |
| 9 | `ShipmentBatches` | `Id`, Unique `BatchCode` | **8 lô hàng** (`LOT-202612-001`..`008`) | Theo dõi 7 bước nhập khẩu TQ-VN & tính 7 chế độ thuế 2026. Tuy nhiên `SupplierName`, `DestinationWarehouse`, `CarrierName` là text tự do, không trỏ FK tới Master `Suppliers`/`Warehouses`/`ShippingLines`; chưa có bước `PurchaseOrder` tách riêng. |
| 10 | `ShipmentExpenseItems` | `Id`, Index `BatchId` | Chi phí phát sinh theo lô | Mới gắn theo lô nhập, chưa quản lý chi phí vận hành/Ads/lưu kho theo kỳ kế toán. |
| 11 | `WarehouseMovementLogs` | `Id`, Index `BatchId` | Biến động kho theo lô | `WarehouseName` là text tự do; chỉ ghi theo `BatchId`, chưa tính được **tồn kho tổng hợp theo SKU × Kho** (On-hand, Reserved, In-Transit, Damaged) và **Tuổi tồn kho (Inventory Aging)**. |

### A.2. Kiểm toán API Endpoints & Mức độ CRUD (`Controllers/`)

| Controller | Route gốc | Endpoints hiện có | Đánh giá thiếu hụt API |
|---|---|---|---|
| `HealthController` | `api/v1/health` | `GET /api/v1/health` | Thiếu alias `/healthz` để đồng bộ công cụ probe chuẩn. |
| `OverviewController` | `api/v1/overview` | `GET /api/v1/overview` | Trả số tổng cộng dồn mọi thời gian, không hỗ trợ lọc `from/to` date range, không có chuỗi thời gian (time-series) cho biểu đồ doanh thu/P&L. |
| `SourcingController` | `api/v1/sourcing` | `GET/POST/PUT/DELETE suppliers`, `bulk-import`, `summary`, `fx-live`, `scanner`, `competitor-probe`, `video/script` | CRUD đầy đủ cho `SupplierOffers`, nhưng thiếu Master `Products`/`Suppliers`/`Categories` riêng; thiếu `Taobao/Douyin` trong `SourcePlatform`; `SourcingCalculatorService` mới chuẩn hóa 3 kênh (`tiktok_affiliate`, `shopee_search`, `ads_landing`), thiếu `lazada`, `zalo_oa`, `b2b`. |
| `WorkflowsController` | `api/v1/workflows` | `GET`, `POST`, `PUT {id}`, `POST {id}/toggle`, `DELETE {id}`, `POST {id}/run` | Đầy đủ CRUD + chạy mô phỏng, thiếu xuất Excel/PDF nhật ký chạy. |
| `OrdersController` | `api/v1/orders` | `GET`, `POST`, `PATCH {id}/status` | **Thiếu `PUT {id}` (sửa đơn), `DELETE {id}` (hủy/xóa đơn nháp), phân trang server-side**, xử lý nhiều SKU/đơn, cập nhật lý do hoàn/đối soát COD ĐVVC. |
| `KocController` | `api/v1/koc` | `GET`, `POST`, `PATCH {id}/status`, `DELETE {id}` | Thiếu `PUT {id}` sửa toàn bộ chiến dịch, thiếu CRUD hồ sơ Master KOC. |
| `AfterSalesController` | `api/v1/after-sales` | `GET tickets`, `POST tickets`, `PATCH tickets/{id}/status`, `POST sub-label` | Thiếu `PUT`/`DELETE` ticket, thiếu API tra cứu tem QR nội tại công khai. |
| `ShipmentLedgerController` | `api/v1/ledger` | `GET batches`, `GET batches/{id}`, `POST simulate-tax-pnl`, `POST compare-regimes`, `GET tax-playbooks`, `GET ecosystem-blueprint`, `POST batches`, `POST/DELETE expenses`, `POST movements`, `POST advance-stage` | **Rò rỉ 35 app nội bộ** qua `ecosystem-blueprint` & `tax-playbooks`; thiếu `PUT`/`DELETE` lô hàng; thiếu API tồn kho hợp nhất theo SKU × Kho. |
| `ExportController` | `api/v1/export` | 14 endpoints (`.xlsx`, `.pdf`, `.xml`, `-preview`) | Đã xuất được Excel/PDF/XML cho Sourcing, Ledger, Orders, KOC, AfterSales, **nhưng chưa có bất kỳ endpoint export nào cho 10 bảng Master mới và 8 Báo cáo BI**. |

### A.3. Kiểm toán Kiến trúc UI, SPA Purity & Tối ưu Bộ nhớ

* **SPA Purity (ĐẠT 100%)**: Kiểm tra toàn bộ `wwwroot/` và `clientapp/`: chỉ tồn tại `wwwroot/index.html` + `wwwroot/assets/index-C5enXiLC.js` + `wwwroot/assets/index-DvQIoeor.css`. **Không còn** bất kỳ file `.html` tĩnh, Razor `.cshtml` hay thẻ `<iframe>` nào.
* **Nút Export trên Trang chủ (ĐẠT ở `OverviewPage.jsx`, THIẾU ở trang con)**: `OverviewPage.jsx` hiển thị sẵn `Excel 120 SKU`, `Excel Lô P&L`, `Excel Đơn COD`, `PDF Thuế KOC`, `XML TT78 / Hilo` ngay trên thanh lọc chính. Tuy nhiên, `WorkflowBuilderPage.jsx` và `PlaybooksEcosystemView.jsx` chưa có nút Xuất Excel/PDF, và chưa có phân hệ Báo cáo chuyên sâu.
* **Rủi ro bộ nhớ Render Free 512MB (`DropshipOpsVN.csproj`)**: Hiện `DropshipOpsVN.csproj` dùng **`QuestPDF` `2024.12.3`** (nạp thư viện native SkiaSharp) cùng `DOTNET_GCHeapHardLimit=0x16000000` (352MB) trong `Dockerfile`. Khi mở rộng thêm 10 màn hình Master PDF và 8 Báo cáo BI nhiều trang, cần lên kế hoạch chuyển sang **`PdfSharpCore`** thuần managed C# (0 MB native SkiaSharp) + giữ `fonts-dejavu-core` + đặt `DOTNET_GCHeapHardLimit=0x10000000` (256MB) và `DOTNET_TieredPGO=0` để tuyệt đối tránh OOM (`502/503`).

### A.4. Kiểm toán Rò rỉ Liên kết Nội bộ (Boundary Violation Audit) — BẮT BUỘC XỬ LÝ TRIỆT ĐỂ

> **Kết quả quét thực tế**: Trong repo hiện có **0 chuỗi `/portal`** và **0 chuỗi thương hiệu nội bộ bị cấm**, NHƯNG đang **phơi bày công khai URL gốc `https://minisso.onrender.com`** và **toàn bộ 34 ứng dụng nội bộ `Mini*`** ra API công khai và UI React cho người dùng Public bấm trực tiếp!

| Vị trí File & Dòng mã quan sát được | Nội dung đang bị lộ ra Public | Mức độ & Tác động |
|---|---|---|
| `Services/EcosystemBlueprintService.cs` (L44–442, L720–746) | Khai báo `AppCatalog` 35 app (`Key = "minisso"`, `LiveUrl = "https://minisso.onrender.com"`, cùng `MiniRBAC`, `MiniHR`, `MiniForm`, `MiniGate`, `MiniHTC`, `MiniDMS`, `MiniWMS`, `MiniOrigin`, `MiniStamp`, `MiniAccounting`, `MiniService`, `MiniCSKH`, `QinvoiceLite`, ...) và 14 Business Cases mô tả hạ tầng nội bộ. | **Nghiêm trọng**: Endpoint `/api/v1/ledger/ecosystem-blueprint` trả thẳng ra trình duyệt Public toàn bộ topology hệ thống nội bộ. |
| `Services/ShipmentLedgerService.cs` (L70–79, L868–905, L1318) | `StageDefinitions` gắn cứng URL `minigeo-fz3y`, `miniorigin-huug`, `miniwms`, `ministamp`, `qinvoicelite`, `miniaccounting`. `GetTaxPlaybooks()` có `PB-GOV-12` trỏ `EcosystemAppUrl = "https://minisso.onrender.com/"`. | **Nghiêm trọng**: API `/api/v1/ledger/tax-playbooks` và `/api/v1/ledger/batches` trả link dẫn thẳng về `minisso.onrender.com/`. |
| `clientapp/src/components/sourcing/PlaybooksEcosystemView.jsx` (L11–12, L894, L1069, L1150–1286) | Tab `"14 Case Liên ứng dụng"` & `"Danh bạ 35 Ứng dụng Hệ sinh thái"` render `<a href={appUrl} target="_blank">` cho cả **`MiniSSO` (`https://minisso.onrender.com`)**, `MiniRBAC`, `MiniHR`, `MiniHTC`, `MiniDMS`, ... | **Nghiêm trọng**: Người dùng Public click nút "Mở ứng dụng" bị đẩy thẳng sang cổng đăng nhập nội bộ `MiniSSO` hoặc hệ thống nội bộ khác. |
| `clientapp/src/components/sourcing/ShipmentLedgerView.jsx` (L45–48, L73–133, L2403–2575) | `QUICK_ECOSYSTEM_APPS` và sub-tab `"Kho vận MiniWMS & Hệ sinh thái 35 App"` gắn link mở ngoài tới `miniwms`, `miniorigin-huug`, `ministamp`, `qinvoicelite`, `miniaccounting`, `minihtc`, `miniservice-hytf`. | **Cao**: Phá vỡ tính tự trị của Public Workspace. |
| `clientapp/src/pages/OverviewPage.jsx` (L260–422, L1071) | Nhãn `ecosystem` trên 12 khối (`MiniPIM`, `MiniOrigin / MiniGeo`, `MiniWMS`, `MiniContract`, `MiniNotify / MiniSales`, `MiniStamp / MiniTrace`, `MiniService / MiniCSKH`, `QinvoiceLite / MiniTVAN`, `MiniAccounting / MiniReconcile`) và `"35 App Live"`. | **Trung bình**: Lộ tên dịch vụ nội bộ thay vì tên nghiệp vụ chuẩn cho Public User. |
| `clientapp/src/pages/AfterSalesPage.jsx` (L33–34, L113, L734, L740, L1164, L1577, L2174) | Gắn cứng `MINISERVICE_URL`, `MINICSKH_URL`, và `ministamp.onrender.com/Verify?batch=...`. | **Cao**: Đẩy Public User ra các app riêng lẻ thay vì xử lý ngay trong `DropshipOpsVN`. |
| `clientapp/src/components/Tt78XmlPreviewModal.jsx` (L414–420) | Nút `"Mở QinvoiceLite (Đẩy Hilo UAT thật)"` trỏ ra `https://qinvoicelite.onrender.com`. | **Trung bình**: Nên thay bằng nút gọi API proxy test đẩy Hilo UAT trực tiếp trong `DropshipOpsVN` (hoặc cấu hình server). |

---

## Phần B — Luồng Nghiệp Vụ Toàn Trình 10 Giai Đoạn (End-to-End Business Flow)

Người dùng Public (Chủ shop Dropship cá nhân, Hộ kinh doanh 1–50 tỷ, Công ty Thương mại TMĐT) vận hành toàn bộ vòng đời kinh doanh khép kín trên `DropshipOpsVN` qua **10 giai đoạn liên hoàn**:

1. **Giai đoạn 1 — Khởi tạo Workspace & Hồ sơ Pháp lý / Thuế (Onboarding)**:
   - Public User vào ngay **Public Workspace** (trải nghiệm ngay không ép đăng nhập, hoặc đăng ký Workspace riêng tách biệt hoàn toàn khỏi hệ thống nội bộ).
   - Chọn **Pháp nhân & Chế độ Thuế 2026** mặc định (7 chế độ từ Cá nhân `<= 1 tỷ` miễn thuế NĐ 141/2026, HKD `1–3 tỷ`, HKD `3–50 tỷ`, tới Công ty `15% / 17% / 20%`), nhập thông tin Đơn vị xuất hóa đơn / Nhãn phụ NĐ 43.
2. **Giai đoạn 2 — Thiết lập 10 Danh mục Master Data nền tảng**:
   - Chuẩn hóa đồng bộ: Ngành hàng (kèm biểu phí sàn/VAT mặc định) ➔ Nhà cung cấp (1688/Taobao/Douyin/Tổng kho VN) ➔ Kho bãi & ĐVVC ➔ Kênh bán & Gian hàng ➔ Danh mục Sản phẩm/SKU/Biến thể ➔ Bảng giá & Combo ➔ Biểu thuế/Tỷ giá ➔ KOC/Affiliate ➔ Khách hàng & Blacklist COD ➔ Lý do hoàn, SLA & Mẫu ZNS/Email.
3. **Giai đoạn 3 — Săn nguồn & Thẩm định Đối thủ Đa kênh (5 Nguồn/Kênh)**:
   - Đối chiếu đồng thời **5 trục nguồn & kênh bán**: `1688` (giá sỉ xưởng Đầu Trâu), `Taobao / Douyin` (test trend/mẫu lẻ nhanh 1–3 cái), `TikTok Shop VN` (giá thị trường + Affiliate/GMV Max + phí sàn 2026), `Shopee VN` (giá Search + PiShip 2k + cố định 10–16% + thanh toán 6% + hạ tầng 3k), `Tổng kho VN` (lấy nhanh nội địa <24h thắng hàng nặng >1.2kg).
   - Hệ thống chấm điểm tự động: **NÊN LÀM** (Winner: Biên ròng >= 15%, Hệ số giá >= 2.2x) · **COMBO / GOM LÔ** · **LOẠI** (Bẫy Đỏ).
4. **Giai đoạn 4 — Lập PO Mua hàng, Thanh toán T/T & Vận chuyển Nhập khẩu (Landed Cost)**:
   - Tạo **Đơn đặt hàng xưởng (`PurchaseOrder`)** từ SKU Winner & Nhà cung cấp Master; khóa tỷ giá CNY/VND live; theo dõi đặt cọc -> vận chuyển nội địa TQ -> Kho gom TQ -> Thông quan Cửa khẩu (**Chính ngạch C/O Form E miễn thuế NK 0%** vs Tiểu ngạch) -> Tính tự động **Landed Cost thực nhận/đơn vị** (bao gồm giá xưởng + ship nội địa TQ + cước quốc tế kg/m3 + phí hải quan + thuế NK + VAT NK + chi phí phát sinh).
5. **Giai đoạn 5 — Nhập kho Đa điểm, Kiểm định QC & In Nhãn phụ NĐ 43/111 + Tem QR**:
   - Ghi nhận **Phiếu Nhập Kho (PNK)** vào đúng `WarehouseId` Master (Kho HCM / Kho HN / Kho trung chuyển); tách số lượng đạt chuẩn vs hàng lỗi hỏng (để claim xưởng).
   - Sinh tự động **Nhãn phụ Tiếng Việt** đúng chuẩn **Nghị định 43/2017/NĐ-CP & 111/2021/NĐ-CP** và dải **Tem QR xác thực & chống tráo hàng hoàn** (tra cứu công khai nội tại trên route `/verify/:code` của chính `DropshipOpsVN`).
6. **Giai đoạn 6 — Niêm yết Đa kênh, Thiết lập Bảng giá/Combo & Sản xuất Video / Booking KOC**:
   - Áp **Bảng giá & Combo tăng AOV** (như ghép 2–3 SKU thành bộ giải pháp AOV 350k–1.2tr để thoát bẫy giá rẻ <100k).
   - Tạo kịch bản & render Video 9:16 tại trình duyệt; mở chiến dịch từ **Master KOC**, giao mẫu, theo dõi GMV, tự động khấu trừ **7% thuế Affiliate (NĐ 117/2025)** và **10% TNCN booking >= 2 triệu (TT 111/2013)**.
7. **Giai đoạn 7 — Xử lý Đơn hàng Đa kênh & Cổng Chặn Bom COD (Anti-Bomb Gate)**:
   - Tiếp nhận đơn từ TikTok Shop, Shopee, Lazada, Facebook/Zalo, B2B (hỗ trợ **đa dòng SKU/Combo trong 1 đơn**).
   - Đối chiếu **Danh bạ Khách hàng & Blacklist COD** + chấm điểm **Risk Score (0–100)**. Đơn có `RiskScore > 60` tự động **HOLD xuất kho**, kích hoạt mẫu **ZNS/Email** mời chuyển khoản **VietQR** (giảm 15k) để triệt tiêu phí hoàn 28k + chi phí Ads đã đốt.
8. **Giai đoạn 8 — Giao nhận ĐVVC, Xử lý Hoàn/Hủy & Đối soát Tiền về (Reconciliation)**:
   - Theo dõi SLA bàn giao ĐVVC (`GHN`, `GHTK`, `J&T`, `SPX`, `Viettel Post`); phân tách đơn **Giao thành công** vs **Hoàn COD** (nhập kho tái bán hoặc hạch toán xác lỗi + đối chiếu QR chống tráo hàng).
   - Đối soát công nợ từng kỳ với Sàn TMĐT (tiền ví thực nhận sau khi trừ phí sàn, PiShip, voucher, thuế NĐ 117 sàn đã nộp thay), tiền thu hộ COD của ĐVVC và công nợ trả NCC.
9. **Giai đoạn 9 — Hóa đơn Điện tử TT 78 / NĐ 70 / Hilo CQT & Quyết toán Thuế 2026**:
   - Khởi tạo XML chuẩn **Thông tư 78/2021/TT-BTC (PBan 2.1.0)** có `<TgTTTBChu>` đọc số tiếng Việt chuẩn, đầy đủ `<NMua>`, ký số **XAdES-BES**, kiểm định 12 tiêu chí và gửi thử **Hilo UAT** ngay trong hệ thống; lập hóa đơn điều chỉnh khi đơn bị hoàn COD.
   - Tổng hợp doanh thu hợp nhất đa kênh để cảnh báo ngưỡng **1 tỷ / 3 tỷ / 50 tỷ/năm** và quyết toán thuế theo chế độ pháp nhân đã chọn.
10. **Giai đoạn 10 — Hệ thống 8 Báo cáo Doanh thu, P&L Thực nhận & Vòng lặp Tối ưu**:
    - Theo dõi **Doanh thu thuần ➔ Giá vốn Landed ➔ Phí sàn & Vận chuyển ➔ Ads & KOC ➔ Tổn thất hoàn COD ➔ Thuế 2026 ➔ Lãi Ròng Thực Nhận (%)** theo từng ngày/tháng/SKU/kênh/kho; tự động đẩy tín hiệu cập nhật **Blacklist COD**, **Tỷ lệ lỗi NCC** và **Điểm tái đặt hàng PO (Reorder Point)**.

### Biểu đồ Luồng Nghiệp vụ & Dữ liệu Toàn trình (`flowchart TD`)

```mermaid
flowchart TD
    G1["1. Onboarding Workspace & Chon Che Do Thue 2026\n(7 che do: <=1ty, HKD 1-3ty, 3-50ty, Cty 15/17/20%)"] --> G2
    G2["2. Thiet lap 10 Danh muc Master Data\n(SKU/Bien the, Nganh, NCC, Kho/DVVC, Kenh, KH/Blacklist, KOC, Bang gia, Thue/FX, SLA)"] --> G3
    G3["3. San nguon & Tham dinh 5 Kenh\n(1688 | Taobao/Douyin | TikTok Shop | Shopee | Tong kho VN)"]

    G3 -->|"Loai Bay Do"| G3X["Luu danh sach loai / Theo doi gia"]
    G3 -->|"Dat chuan Winner / Combo"| G4["4. Lap PO Dat xuong & Nhap khau TQ-VN\n(Khoa ty gia CNY/VND, C/O Form E 0%, tinh Landed Cost thuc)"]

    G4 --> G5["5. Nhap kho Da diem (PNK) + QC + Nhan phu ND 43/111 + Tem QR\n(Luu Ton kho SKU x Kho, tach hang loi claim xuong)"]
    G5 --> G6["6. Ap Bang gia / Combo & Studio Video 9:16 + Booking KOC\n(Giam gia AOV cao, tinh thue KOC 7% Affiliate & 10% TNCN)"]
    G6 --> G7["7. Tiep nhan Don Da kenh (Da dong SKU) & Cong Chan Bom COD\n(Kiem tra Blacklist KH + Risk Score 0-100 + ZNS/VietQR)"]

    G7 -->|"RiskScore > 60 & chua ZNS"| G7H["Tam giu xuat kho -> Gui ZNS moi VietQR -15k"]
    G7H -->|"Khach xac nhan / VietQR"| G8
    G7H -->|"Khach huy / Bomb"| G7C["Huy don & Tang diem rui ro KH"]
    G7 -->|"An toan / Da VietQR"| G8["8. Ban giao DVVC (SPX/GHN/GHTK/J&T/VTP) & Theo doi Giao/Hoan"]

    G8 -->|"Hoan COD"| G8R["Nhap kho hoan + Quet QR chong trao + Ghi nhan Lo ship & Ads\n-> Cap nhat Blacklist KH & Bao cao Ty le Hoan"]
    G8 -->|"Giao thanh cong"| G9["9. Doi soat Vi San/COD + Xuat HDDT TT78/Hilo + Khau tru Thue 2026\n(XML PBan 2.1.0, XAdES-BES, HD dieu chinh hoan)"]

    G8R --> G10
    G9 --> G10["10. Bo 8 Bao cao Doanh thu, P&L Rong & BI Dieu hanh\n(Doanh thu - COGS - Phi san - Ads/KOC - Hoan COD - Thue = Net Profit)"]

    G10 -.->|"Canh bao ton thap <= ROP"| G4
    G10 -.->|"Ty le loi xuong > 2% / Hoan > 18%"| G3
```

---

## Phần C — Kiến Trúc Toàn Bộ 10 Màn Hình Master Data Bắt buộc (100% React SPA)

Mỗi màn hình Master dưới đây phải tuân thủ chuẩn bắt buộc:
- **100% React SPA** (sử dụng component tái sử dụng `<MasterDataShell />` với bảng cột nghiệp vụ 1:1, modal Thêm/Sửa có Validate, xác nhận Xóa có kiểm tra ràng buộc khóa ngoại, Toast thông báo).
- **Tìm kiếm + Bộ lọc đa điều kiện + Phân trang bắt buộc** (`15 / 25 / 50 dòng/trang`, hiển thị `Trang X / Y · Tổng N bản ghi`).
- **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên thanh công cụ màn hình đó**.
- Chuyển đổi dữ liệu an toàn từ bảng hiện có (`SupplierOffers`, `DropshipOrders`, `KocCampaigns`, `ShipmentBatches`) sang cấu trúc chuẩn hóa qua script migration/seed idempotent.

---

### Master 1: Danh mục Vật phẩm / Sản phẩm, Biến thể SKU & Combo (`Products`, `ProductVariants`, `ProductSupplierLinks`)

* **Vấn đề cần giải quyết**: Tách bảng `SupplierOffers` hiện tại thành bộ thực thể sản phẩm chuẩn hóa (1 Sản phẩm cha ➔ N Biến thể SKU theo màu/size/công suất ➔ N Nguồn cung cấp cạnh tranh nhau).
* **Lược đồ DB đề xuất**:
  - **`Products`**: `Id` (PK), `ProductCode` (UQ), `ProductName`, `CategoryId` (FK ➔ `Categories`), `BrandOrOemName`, `ProductType` (`SINGLE` | `COMBO`), `HsCode`, `ImportDutyMfnPct`, `ImportDutyCoFormEPct`, `DefaultVatPct` (`8%`/`10%`), `OriginCountry`, `ManufacturerName`, `ImporterName`, `ImporterAddress`, `IngredientOrSpecs` (NĐ 43), `UsageGuideVi` (NĐ 43), `SafetyWarningVi` (NĐ 43), `WarrantyMonths`, `IsActive`, `CreatedAtUtc`, `UpdatedAtUtc`.
  - **`ProductVariants` (SKU thực tế)**: `Id` (PK), `ProductId` (FK ➔ `Products`), `SkuCode` (UQ), `BarcodeEan`, `VariantName` (VD: Trắng / Bản Pro 65W), `WeightKg`, `LengthCm`, `WidthCm`, `HeightCm`, `VolumetricWeightKg` (`L*W*H/6000`), `ImageUrl`, `DefaultFactoryCostCny`, `WholesaleCostVnd`, `TargetRetailPriceVnd`, `MarketBenchmarkTikTokVnd`, `MarketBenchmarkShopeeVnd`, `MinSafeMarginPct`, `ReorderPointQty`, `IsRedOceanTrap`, `Status` (`TESTING` | `WINNER` | `COMBO_ONLY` | `DISCONTINUED`).
  - **`ProductSupplierLinks`**: `Id` (PK), `VariantId` (FK), `SupplierId` (FK ➔ `Suppliers`), `SupplierSkuRef`, `SourcePlatform` (`1688` | `Taobao/Douyin` | `Tổng kho VN`), `SourceUrl`, `SearchKeywordCn`, `Moq`, `Tier1PriceCny` (lẻ), `Tier2PriceCny` (lô >= 50), `Tier3PriceCny` (cont >= 500), `DomesticCnShipCny`, `LocalWholesaleVnd`, `LeadTimeDays`, `IsPrimarySupplier`.
* **Cột hiển thị UI**: `Mã SKU`, `Ảnh`, `Tên SP & Biến thể`, `Ngành hàng`, `NCC Chính`, `Trọng lượng (kg / quy đổi)`, `Giá vốn 3 cấp (Lẻ/Lô/VN)`, `Giá mục tiêu`, `HS Code & Thuế`, `Trạng thái / Nhãn NĐ43`, `Thao tác`.
* **Tìm kiếm, Lọc, Phân trang & Export**: Tìm theo SKU/Tên/Barcode/HS Code; lọc theo Ngành hàng, Loại (`SINGLE`/`COMBO`), Trạng thái (`WINNER`/`TESTING`/`TRAP`), Sàn nguồn; phân trang `15/25/50`; `GET /api/v1/export/masters/products.xlsx` & `.pdf`.

### Master 2: Danh mục Ngành hàng & Thuộc tính Định mức (`Categories` & `CategoryAttributes`)

* **Lược đồ DB**:
  - **`Categories`**: `Id` (PK), `CategoryCode` (UQ), `CategoryName` (15+ ngành hàng), `ParentCategoryId` (Nullable FK tự tham chiếu), `DefaultHsCodePrefix`, `DefaultVatPct` (`8%` | `10%`), `TikTokCommPct`, `ShopeeFixedFeePct`, `LazadaFeePct`, `ExpectedCodReturnPct`, `MinSafeNetMarginPct` (mặc định 15%), `SpecializedInspectionNote` (QCVN/Hợp quy), `DisplayOrder`, `IsActive`.
  - **`CategoryAttributes`**: `Id` (PK), `CategoryId` (FK), `AttrCode`, `AttrName`, `DataType` (`TEXT` | `NUMBER` | `SELECT`), `AllowedValuesJson`, `IsRequiredForSubLabel`.
* **Cột hiển thị UI**: `Mã ngành`, `Tên ngành hàng`, `Ngành cha`, `Phí TikTok (%)`, `Phí Shopee (%)`, `Phí Lazada (%)`, `VAT (%)`, `Ngưỡng hoàn COD (%)`, `Biên an toàn (%)`, `Số SKU`, `Kiểm tra chuyên ngành`.
* **CRUD, Filter, Export**: Lọc theo có/không kiểm tra QCVN, tìm tên/mã, phân trang `15/25/50`, xuất `.xlsx` & `.pdf`.

### Master 3: Danh mục Nhà cung cấp / Xưởng nguồn (`Suppliers`)

* **Lược đồ DB**:
  - **`Suppliers`**: `Id` (PK), `SupplierCode` (UQ), `SupplierName`, `Platform` (`1688` | `Taobao` | `Douyin` | `Tổng kho VN` | `Xưởng OEM VN`), `Region` (Thâm Quyến / Nghĩa Ô / Quảng Châu / Hà Nội / TP.HCM), `BadgeTier` (`Đầu Trâu 1688` | `Xưởng Thực Lực` | `Top Kho VN` | `Shop Taobao`), `ShopUrl`, `WeChatId`, `ZaloPhone`, `AlipayAccount`, `BankInfoNote`, `TrustScore` (0–5), `YearsInBusiness`, `RepeatBuyerRatePct`, `DefaultMoq`, `AvgLeadTimeDays`, `DefectRatePct` (cập nhật tự động từ Ticket `Bồi hoàn xưởng TQ`), `PaymentTerms` (`Cọc 30/70` | `100% Alipay` | `Công nợ 15 ngày`), `SupportsOemWhiteLabel`, `SupportsCoFormE`, `Status` (`ACTIVE` | `WATCH` | `BLACKLISTED`), `Notes`, `UpdatedAtUtc`.
* **Cột hiển thị UI**: `Mã NCC`, `Tên Xưởng/NCC`, `Nền tảng`, `Khu vực`, `Hạng uy tín`, `Trust ★ / Tỷ lệ quay lại`, `MOQ & Lead Time`, `Tỷ lệ lỗi (%)`, `OEM / C/O Form E`, `Liên hệ (WeChat/Zalo)`, `Trạng thái`.
* **CRUD, Filter, Export**: Lọc theo Nền tảng (`1688`/`Taobao`/`Douyin`/`Tổng kho VN`), Hạng, Hỗ trợ Form E, Trạng thái; phân trang `15/25/50`; xuất `.xlsx` & `.pdf`.

### Master 4: Danh mục Kho bãi & Line Vận chuyển / ĐVVC (`Warehouses` & `ShippingLines`)

* **Lược đồ DB**:
  - **`Warehouses`**: `Id` (PK), `WarehouseCode` (UQ), `WarehouseName`, `WarehouseType` (`CN_CONSOLIDATION` | `VN_FULFILLMENT` | `VN_RETURNS`), `ProvinceCity`, `FullAddress`, `Latitude`, `Longitude`, `ManagerName`, `Phone`, `StorageFeePerM3DayVnd`, `SlaCutOffTime` (VD: `16:00` để giao trong ngày), `IsActive`.
  - **`ShippingLines`**: `Id` (PK), `CarrierCode` (UQ), `CarrierName` (`Line TQ-VN Chính ngạch`, `Line Tiểu ngạch nhanh`, `SPX Express`, `GHN`, `GHTK`, `J&T Express`, `Viettel Post`, `VietLog B2B`), `ServiceScope` (`CROSS_BORDER_CN_VN` | `DOMESTIC_VN`), `PricingUnit` (`KG` | `M3` | `ORDER`), `BaseRateVnd` (VD: 18.000đ/kg lô hoặc 26.000đ/kg lẻ), `VolumeDivisor` (`6000`), `CodFeePct`, `ReturnFeeVnd` (VD: 28.000đ/đơn hoàn hoặc miễn theo PiShip), `AvgTransitDays`, `SupportsVietQrCod`, `IsActive`.
* **Cột hiển thị UI**: 2 tab rõ ràng: **Tab Kho bãi (TQ & VN)** và **Tab Line TQ-VN & ĐVVC Nội địa** với đầy đủ tọa độ, bảng giá cước, phí hoàn, SLA cut-off, xuất `.xlsx` & `.pdf`.

### Master 5: Danh mục Kênh bán & Gian hàng (`SalesChannels` & `Stores`)

* **Lược đồ DB**:
  - **`SalesChannels`**: `Id` (PK), `ChannelCode` (UQ: `TIKTOK_SHOP`, `SHOPEE_VN`, `LAZADA_VN`, `FACEBOOK_ADS`, `ZALO_OA`, `B2B_CORP`), `ChannelName`, `CommissionFeePct`, `PaymentFeePct`, `FixedInfraFeePerOrderVnd` (3.000đ TikTok/Shopee), `ShippingProgramFeeVnd` (PiShip 2.000đ Shopee / Freeship Xtra), `VoucherCoFundPct`, `DefaultAdsPct`, `WithholdingTaxPct` (1.5% hàng hóa theo NĐ 117/2025 đối với cá nhân/HKD), `ReturnRuleSummary`, `IsActive`.
  - **`Stores` (Gian hàng cụ thể của người dùng)**: `Id` (PK), `StoreCode` (UQ), `ChannelId` (FK), `StoreName`, `ShopHandleOrUrl`, `StoreTier` (`MALL` | `REGULAR` | `PERSONAL`), `DefaultWarehouseId` (FK ➔ `Warehouses`), `TaxEntityCode` (liên kết chế độ thuế), `PayoutCycleDays` (T+3 / T+7), `Status` (`ACTIVE` | `PAUSED`), `CreatedAtUtc`.
* **Cột hiển thị UI**: `Mã Gian hàng`, `Kênh bán`, `Tên Shop`, `Hạng (Mall/Thường)`, `Kho xuất mặc định`, `Tổng phí sàn 2026 (%) + Cố định`, `Chu kỳ giải ngân`, `Trạng thái`, `Thao tác`.

### Master 6: Danh mục Khách hàng & Blacklist Bom COD (`Customers`)

* **Lược đồ DB**:
  - **`Customers`**: `Id` (PK), `CustomerCode` (UQ), `CustomerType` (`RETAIL` | `B2B`), `FullName`, `PhoneHash` (SHA-256 dùng đối khớp trùng lặp chuẩn NĐ 13/2023), `MaskedPhone` (`090***881`), `Province`, `WardDistrict2025` (địa giới mới 2025), `TaxCode` (MST cho B2B), `CompanyName` (cho HĐĐT `<NMua>`), `Email`, `TotalOrders`, `DeliveredOrders`, `ReturnedCodOrders`, `TotalGmvVnd`, `CodRiskTier` (`GREEN_VIP` | `NORMAL` | `WATCH` | `BLACKLISTED`), `IsCodBlacklisted` (`bool`), `BlacklistReason`, `LastOrderAtUtc`, `Notes`.
* **Cơ chế nghiệp vụ**: Khi `ReturnedCodOrders >= 2` hoặc tỷ lệ hoàn `> 40%`, tự động bật cờ `IsCodBlacklisted = true`; khi tạo đơn mới ở `OrdersCodPage`, hệ thống tự động nạp lịch sử SĐT và bắt buộc chuyển **VietQR** nếu nằm trong Blacklist.
* **Cột hiển thị UI**: `Mã KH`, `Loại (Lẻ/B2B)`, `Tên KH / Doanh nghiệp`, `SĐT (Masked)`, `Tỉnh/Thành`, `Tổng đơn / Giao OK / Hoàn COD`, `Tổng chi tiêu`, `Mức rủi ro & Cờ Blacklist`, `Thao tác`.

### Master 7: Danh mục KOC / Affiliate & Gói Booking (`KocCreators`)

* **Lược đồ DB**:
  - **`KocCreators`**: `Id` (PK), `KocCode` (UQ), `FullName`, `StageName`, `ChannelHandle` (`@minhsetuplab`), `PrimaryPlatform`, `FollowerCount`, `AvgVideoViews`, `NicheCategories`, `DefaultCommissionPct`, `StandardBookingFeeVnd`, `TaxSubjectType` (`INDIVIDUAL_RESIDENT` | `INDIVIDUAL_BUSINESS` | `AGENCY_COMPANY`), `PersonalTaxCode` (MST), `MaskedBankAccount`, `BankName`, `ContractStatus` (`ACTIVE` | `EXPIRED` | `PENDING`), `TotalCampaignsRun`, `LifetimeGmvVnd`, `LifetimeAvgRoas`, `PhoneOrZalo`, `Notes`.
* **Liên kết**: Khi tạo `KocCampaign`, chọn thẳng `KocCreatorId` để tự động kế thừa MST, tỷ lệ hoa hồng chuẩn và tính thuế **NĐ 117/2025 (7% Affiliate)** + **TT 111/2013 (10% TNCN booking >= 2.000.000đ)**.

### Master 8: Danh mục Bảng giá, Combo & Chương trình Khuyến mãi (`PriceLists`, `PriceListItems`, `ProductCombos`)

* **Lược đồ DB**:
  - **`PriceLists`**: `Id` (PK), `PriceListCode` (UQ), `PriceListName`, `TargetChannelId` (Nullable FK), `CustomerSegment` (`RETAIL` | `WHOLESALE_B2B` | `FLASH_SALE` | `VIETQR_PREPAID`), `ValidFromUtc`, `ValidToUtc`, `MinMarginGuardPct` (chặn giảm giá dưới biên lỗ!), `IsActive`.
  - **`PriceListItems`**: `Id` (PK), `PriceListId` (FK), `VariantId` (FK ➔ `ProductVariants`), `ListPriceVnd`, `SalePriceVnd`, `VietQrDiscountVnd`, `MaxVoucherAllowanceVnd`, `ProjectedNetMarginPct`.
  - **`ProductCombos`**: `Id` (PK), `ComboCode` (UQ), `ComboName`, `ComboSalePriceVnd`, `ItemsJson` / bảng con `ProductComboLines` (`VariantId`, `Qty`), `TotalLandedCostVnd`, `ComboMarginPct` (chứng minh thoát bẫy giá rẻ <100k).

### Master 9: Danh mục Biểu thuế 2026, Tỷ giá & Quy tắc Định phí (`TaxRegimeConfigs`, `FxRateConfigs`, `CostAllocationRules`)

* **Lược đồ DB**:
  - **`TaxRegimeConfigs`**: `Id` (PK), `RegimeCode` (UQ — 7 chế độ thuế 2026), `RegimeName`, `RevenueFloorVnd`, `RevenueCeilingVnd`, `VatRatePct`, `IncomeTaxRatePct`, `VatDeductionAllowed` (`bool`), `EInvoiceCashRegisterRequired` (`bool`), `LawReference`, `IsDefaultActive`.
  - **`FxRateConfigs`**: `Id` (PK), `CurrencyPair` (`CNY/VND`, `USD/VND`), `MarketSpotRate`, `BufferSpreadPct` (VD: +1.5% dự phòng trượt giá chuyển khoản), `AppliedOpsRate`, `Source`, `EffectiveAtUtc`, `AutoSyncEnabled`.
  - **`CostAllocationRules`**: `Id` (PK), `RuleCode` (UQ), `CategoryId` (Nullable FK), `PackagingCostPerOrderVnd` (2.000đ), `InspectionReturnCostVnd` (3.000đ), `DefaultFctAdsVatPct` (5%), `DefaultFctAdsCitPct` (5%), `MinGoMarginPct` (15%), `HighCodRiskThreshold` (60).

### Master 10: Danh mục Lý do Hoàn/Hủy, Quy tắc SLA & Mẫu Thông báo (`ReturnReasons`, `SlaRules`, `NotificationTemplates`)

* **Lược đồ DB**:
  - **`ReturnReasons`**: `Id` (PK), `ReasonCode` (UQ), `ReasonName`, `Group` (`BOM_HANG` | `LOI_NSX` | `CHONG_TRAO_QR` | `HUY_TRUOC_GIAO` | `SAI_MO_TA`), `FaultOwner` (`BUYER` | `SUPPLIER` | `CARRIER` | `SHOP_CONTENT`), `Restockable` (`bool`), `TriggersSupplierClaim` (`bool`), `AutoBlacklistWeight` (+25đ hay 0đ), `IsActive`.
  - **`SlaRules`**: `Id` (PK), `RuleCode` (UQ), `ProcessStage` (`ZNS_CONFIRM` | `PACK_HANDOVER` | `CROSS_BORDER_CUSTOMS` | `AFTERSALES_TICKET`), `MaxAllowedHours`, `WarningAtHours`, `EscalationAction`.
  - **`NotificationTemplates`**: `Id` (PK), `TemplateCode` (UQ), `Channel` (`ZALO_ZNS` | `EMAIL` | `SMS`), `TriggerEvent` (`COD_RISK_HIGH` | `VIETQR_INCENTIVE` | `SHIPPED` | `WARRANTY_ACTIVATED` | `AFTER_SALES_REPLY`), `Subject`, `BodyTemplate` (biến `{{CustomerName}}`, `{{OrderCode}}`, `{{TotalVnd}}`, `{{VietQrDiscount}}`), `IsActive`.

---

## Phần D — Hệ Thống 8 Báo Cáo Doanh Thu, Tài Chính & Vận Hành BI (100% React SPA + `.xlsx` & `.pdf` thật)

Mỗi màn hình báo cáo đều hiển thị trực tiếp trong phân hệ **`Báo cáo & Doanh thu`** với:
1. **Thanh bộ lọc chuẩn hóa toàn cầu**: Khoảng thời gian (`Hôm nay`, `7 ngày`, `30 ngày`, `Quý này`, `Tùy chọn From–To`), Kênh bán / Gian hàng, Ngành hàng, SKU, Nhà cung cấp, Kho, ĐVVC, Chế độ Thuế 2026.
2. **Hàng KPI Cards + Biểu đồ SVG/Canvas React thuần** (tỷ trọng gọn nhẹ, responsive `1440×900`, không iframe).
3. **Bảng Drill-down chi tiết có phân trang (`15 / 25 / 50`)** + **Nút `Xuất Excel (.xlsx)` (nhiều sheet tổng hợp + chi tiết)** & **`In / Tải PDF` (font Unicode DejaVu Sans chuẩn Tiếng Việt)**.

---

### Báo cáo 1: Báo cáo Doanh thu & Lợi nhuận Ròng Thực nhận (`Revenue & Net P&L`)

* **Chế độ kỳ**: Ngày / Tuần / Tháng / Quý (so sánh cùng kỳ PoP).
* **KPI Cards**: Tổng GMV · Doanh thu thuần (sau hoàn/hủy) · Lãi gộp (Gross Margin %) · Tổng Chi phí Kênh + Ads + Hoàn COD · Thuế dự kiến 2026 · **Lợi nhuận Ròng Sau Thuế & Biên Ròng (%)**.
* **Biểu đồ**:
  1. Cột chồng + Đường: Doanh thu thuần vs Tổng chi phí vs Lãi ròng theo ngày/tuần/tháng.
  2. Thác nước (Waterfall P&L): `GMV ➔ (-) Đơn hủy/Hoàn COD ➔ Doanh thu thuần ➔ (-) Landed COGS ➔ (-) Phí sàn & ĐVVC ➔ (-) Ads & KOC ➔ (-) Thuế 2026 ➔ Lãi Ròng Thực`.
* **Công thức toán học chuẩn**:
  $$\text{NetDeliveredRevenue} = \sum_{\text{Status}=\text{Giao thành công}} \text{TotalValueVnd}$$
  $$\text{LandedCOGS} = \sum_{\text{Giao thành công}} \text{LandedCostTotalVnd} + \sum_{\text{Hàng hủy/lỗi từ hoàn}} \text{DamagedLandedCost}$$
  $$\text{PlatformAndShipCost} = \sum_{\text{Giao thành công}} (\text{CommissionFee} + \text{PaymentFee} + \text{FixedInfraFee} + \text{PiShip} + \text{OutboundShip})$$
  $$\text{CodReturnLoss} = \sum_{\text{Status}=\text{Hoàn COD}} (\text{ReturnShip2WayFee} + \text{PackagingWasted} + \text{AttributedAdsWasted})$$
  $$\text{Ebit} = \text{NetDeliveredRevenue} - \text{LandedCOGS} - \text{PlatformAndShipCost} - \text{AdsSpend} - \text{KocNetAndTaxCost} - \text{CodReturnLoss} - \text{OpsFixedExpense}$$
  $$\text{TrueNetProfit} = \text{Ebit} - \text{Tax2026Payable}, \quad \text{NetMargin\%} = \frac{\text{TrueNetProfit}}{\text{NetDeliveredRevenue}} \times 100$$
* **Drill-down & Export**: Bảng P&L chi tiết từng ngày/tháng hoặc từng đơn; `GET /api/v1/export/reports/pnl.xlsx` & `GET /api/v1/export/reports/pnl.pdf`.

### Báo cáo 2: Báo cáo Hiệu quả SKU & Ma trận Winner / Bẫy Đỏ 5 Kênh (`SKU Profitability & 5-Channel Matrix`)

* **Mục tiêu**: Biết chính xác SKU nào đang "in tiền" thực sự (sau hoàn COD và Ads), SKU nào đang là "Bẫy Đỏ" (bán nhiều nhưng lỗ).
* **KPI Cards**: Số SKU có lãi ròng `>= 15%` · Top 1 SKU đóng góp Lãi ròng · Số SKU đang lỗ/Bẫy Đỏ · Tổng giá trị mất mát từ nhóm SKU âm biên.
* **Biểu đồ**: Biểu đồ phân tán 4 góc phần tư (**Bubble Matrix**): Trục X = Sản lượng bán; Trục Y = Biên lợi nhuận ròng thực (%); Kích thước bong bóng = Doanh thu thuần.
* **Công thức chính**:
  $$\text{SkuNetProfit} = \text{SkuDeliveredRev} - \text{SkuLandedCogs} - \text{SkuChannelFee} - \text{SkuAdsKoc} - \text{SkuReturnLoss} - \text{SkuAfterSalesClaim}$$
  $$\text{BreakEvenReturnRate\%} = \frac{\text{GrossProfitPerOrder} - \text{AdsPerOrder}}{\text{GrossProfitPerOrder} + \text{ReturnShipFee}} \times 100$$
* **Bảng Drill-down (5 kênh đối chiếu)**: Cột `SKU`, `Sản phẩm`, `Giá vốn 1688/Lô/Kho VN`, `SL Giao OK`, `SL Hoàn (%)`, `Doanh thu 5 kênh`, `Chi phí Ads/KOC`, `Tổn thất hoàn + Bảo hành`, `Lãi ròng thực`, `Biên %`, `Khuyến nghị tự động` (`SCALE LÔ >500KG` | `CHUYỂN COMBO` | `CẮT LỖ`).
* **Export**: `GET /api/v1/export/reports/sku-profitability.xlsx` & `.pdf`.

### Báo cáo 3: Báo cáo Nhập - Xuất - Tồn, Hàng Đang Đi Đường & Tuổi Tồn Kho (`Inventory Movement & Aging`)

* **Mục tiêu**: Kiểm soát dòng hàng vật lý xuyên biên giới TQ-VN, phát hiện hàng kẹt cửa khẩu, cảnh báo hết hàng (Stockout) và vốn chết (Dead Stock > 60/90 ngày).
* **KPI Cards**: Tổng vốn Tồn kho khả dụng (VND) · Giá trị hàng đang đi đường TQ-VN (`In-Transit`) · Số SKU chạm ngưỡng Reorder Point · Tồn kho chậm luân chuyển `> 60 ngày` (Dead Stock).
* **Biểu đồ**: Phân bổ tồn kho theo 4 nhóm tuổi (`0–15 ngày` | `16–30 ngày` | `31–60 ngày` | `> 60 ngày`) × từng Kho Master.
* **Công thức chính**:
  $$\text{StockAvailable} = \text{OpeningQty} + \text{InboundReceived} - \text{OutboundSold} + \text{ReturnRestocked} - \text{DamagedWriteOff} - \text{ReservedQty}$$
  $$\text{AvgDailySales}_{30d} = \frac{\text{DeliveredUnits}_{30d}}{30}, \quad \text{DaysOfSupply (DOS)} = \frac{\text{StockAvailable}}{\max(0.1, \text{AvgDailySales}_{30d})}$$
  $$\text{InventoryTurnover} = \frac{\text{AnnualizedCOGS}}{\text{AvgInventoryValueVnd}}$$
* **Bảng Drill-down**: `SKU`, `Kho`, `Tồn đầu`, `Nhập kho`, `Xuất bán`, `Hoàn nhập lại`, `Lỗi/Hủy`, `Đang đi đường TQ-VN`, `Tồn khả dụng`, `Giá trị tồn (VND)`, `DOS (Ngày đủ bán)`, `Tuổi tồn lớn nhất (ngày)`, `Cảnh báo PO`.
* **Export**: `GET /api/v1/export/reports/inventory-aging.xlsx` & `.pdf`.

### Báo cáo 4: Báo cáo Đơn hàng, Tỷ lệ Giao Thành Công & Tổn thất Hoàn COD (`Fulfillment & Return Analytics`)

* **Mục tiêu**: Cắt giảm tỷ lệ hoàn COD từ mức 15–18% xuống dưới 8% bằng dữ liệu thực theo **ĐVVC × Tỉnh/Thành × Kênh × Lý do hoàn**.
* **KPI Cards**: Tổng đơn xuất kho · Tỷ lệ Giao thành công (%) · Tỷ lệ Hoàn COD (%) · Tỷ lệ chuyển đổi VietQR thành công (%) · Tổng tiền thiệt hại do hoàn COD (Ship hoàn + Hao mòn + Ads đốt).
* **Biểu đồ**: So sánh Tỷ lệ Giao OK vs Hoàn COD theo từng ĐVVC (`SPX`, `GHN`, `GHTK`, `J&T`, `VTP`) và Top 10 Tỉnh/Thành có tỷ lệ hoàn cao nhất.
* **Công thức chính**:
  $$\text{DeliverySuccessRate\%} = \frac{\text{DeliveredOrders}}{\text{DeliveredOrders} + \text{ReturnedOrders}} \times 100$$
  $$\text{ZnsConversionRate\%} = \frac{\text{HighRiskOrdersSwitchedToVietQr}}{\text{HighRiskCodOrdersTriggeredZns}} \times 100$$
  $$\text{SavedByAntiBombVnd} = \text{PreventedOrders} \times (\text{AvgReturnShipLoss} + \text{AvgAdsWasted})$$
* **Bảng Drill-down (3 Tab con)**: Theo ĐVVC | Theo Tỉnh/Thành | Theo Lý do Hoàn (`ReturnReasons` Master).
* **Export**: `GET /api/v1/export/reports/fulfillment-cod.xlsx` & `.pdf`.

### Báo cáo 5: Báo cáo Dòng tiền & Đối soát Sàn / COD / Công nợ NCC (`Cashflow & Reconciliation`)

* **Mục tiêu**: Tránh tình trạng "trên báo cáo có lãi nhưng ví không thấy tiền" — tách rạch ròi Tiền thực thu đã về ngân hàng vs Tiền đang bị sàn/ĐVVC giam (Pending Escrow) vs Công nợ NCC.
* **KPI Cards**: Số dư tiền mặt/Ngân hàng thực nhận · Tiền sàn & ĐVVC đang giữ chưa giải ngân (`Pending Escrow`) · Chênh lệch đối soát phát hiện (`Discrepancy`) · Công nợ phải trả NCC / Xưởng & Hãng vận chuyển.
* **Biểu đồ**: Dòng tiền Vào (Giải ngân Sàn + COD + VietQR) vs Dòng tiền Ra (Cọc PO 1688 + Cước TQ-VN + Ads + KOC + Thuế) theo tuần.
* **Công thức đối soát**:
  $$\text{ExpectedPlatformPayout} = \text{DeliveredGMV} - \text{PlatformFees} - \text{SellerVouchers} - \text{WithheldTaxND117} - \text{ReturnFeeAdjustment}$$
  $$\text{ReconciliationDiff} = \text{ActualBankOrWalletCredit} - \text{ExpectedPlatformPayout}$$
* **Bảng Drill-down**: Từng phiên đối soát Sàn/ĐVVC (`Mã đơn/Lô`, `Dự thu`, `Thực nhận`, `Chênh lệch`, `Thuế sàn đã giữ`, `Trạng thái khớp`), cộng Tab Công nợ NCC theo kỳ hạn.
* **Export**: `GET /api/v1/export/reports/cashflow-reconciliation.xlsx` & `.pdf`.

### Báo cáo 6: Báo cáo Hiệu suất Ads, Video 9:16 & KOC / Affiliate (`ROAS / CIR / Creator ROI`)

* **Mục tiêu**: Đo lường hiệu quả từng đồng chi cho quảng cáo (GMV Max, Shopee Ads, FB Ads) và từng KOC (cả chi phí hàng mẫu, booking cứng, hoa hồng và nghĩa vụ thuế giữ lại).
* **KPI Cards**: Tổng GMV từ KOC & Ads · Tổng chi phí Marketing (Booking + Sample + Commission + Ads) · **ROAS hợp nhất** · **CIR (%)** (Cost-to-Income Ratio) · Tổng Thuế TNCN 7% / 10% đã khấu trừ nộp thay.
* **Biểu đồ**: Xếp hạng Top KOC theo **Net Creator ROI** vs KOC đốt mẫu không ra đơn.
* **Công thức chuẩn**:
  $$\text{TotalMarketingCost} = \text{BookingFee} + \text{SampleLandedCost} + \text{AffiliateCommission} + \text{PaidAdsSpend}$$
  $$\text{ROAS} = \frac{\text{AttributedGMV}}{\text{TotalMarketingCost}}, \quad \text{CIR\%} = \frac{\text{TotalMarketingCost}}{\text{AttributedGMV}} \times 100$$
  $$\text{NetCreatorProfit} = \text{DeliveredGMV}_{\text{KOC}} - \text{LandedCOGS} - \text{PlatformFees} - \text{TotalMarketingCost}$$
* **Export**: `GET /api/v1/export/reports/koc-ads-roi.xlsx` & `.pdf`.

### Báo cáo 7: Báo cáo Thuế 2026 & Sổ Đăng ký Hóa đơn Điện tử TT78 / Hilo CQT (`Tax & E-Invoice Register`)

* **Mục tiêu**: Theo dõi xuyên suốt **ngưỡng doanh thu lũy kế năm** (cảnh báo khi tiến sát mốc **1 tỷ** / **3 tỷ** / **50 tỷ**), đối chiếu VAT đầu vào được khấu trừ (TK 1331) từ Tờ khai Hải quan & Chi phí có HĐĐT, thuế FCT Ads nước ngoài, thuế KOC và Sổ đăng ký HĐĐT đã phát hành / điều chỉnh hoàn.
* **KPI Cards**: Doanh thu lũy kế năm (% tiến độ mốc ngưỡng) · Tổng VAT đầu vào được khấu trừ · Tổng thuế GTGT/TNCN/TNDN phải nộp · Tổng thuế sàn NĐ 117 đã khấu trừ thay · Số HĐĐT hợp lệ / HĐ điều chỉnh hoàn.
* **Bảng Drill-down (2 Tab)**:
  - **Tab A — Bảng kê Nghĩa vụ Thuế 2026**: Tách 4 loại thuế (Thuế NK & VAT NK, VAT nội địa GTGT, TNDN/TNCN, Khấu trừ KOC 7%/10% + FCT Ads).
  - **Tab B — Sổ đăng ký HĐĐT TT 78 (2.1.0)**: `Số HĐ`, `Ký hiệu 1C26TYY`, `Ngày lập`, `Mã đơn/Lô`, `Khách hàng/MST`, `Tiền trước thuế`, `VAT`, `Tổng thanh toán`, `Trạng thái ký XAdES-BES`, `Mã CQT/Hilo`, nút tải `.xml` & đối chiếu 12 tiêu chí.
* **Export**: `GET /api/v1/export/reports/tax-einvoice.xlsx` & `.pdf`.

### Báo cáo 8: Báo cáo Bảo hành, Lỗi Xưởng & CSKH Sau bán (`Quality & After-Sales SLA`)

* **Mục tiêu**: Cảnh báo sớm SKU/Nhà cung cấp có tỷ lệ lỗi gia tăng để đòi bồi hoàn hoặc dừng nhập lô sau, đo lường hiệu quả chống tráo hàng hoàn qua Tem QR và kỷ luật SLA CSKH.
* **KPI Cards**: Tổng phiếu CSKH · Tỷ lệ đạt SLA phản hồi (%) · Thời gian xử lý trung bình (giờ) · Số ca phát hiện tráo hàng hoàn qua QR · **Tỷ lệ lỗi NSX theo SKU (%) & Giá trị đã đòi bồi hoàn Xưởng**.
* **Biểu đồ**: Pareto Top 10 SKU/NCC phát sinh lỗi & đổi trả cao nhất + Xu hướng Defect Rate theo lô nhập.
* **Công thức chính**:
  $$\text{SkuDefectRate\%} = \frac{\text{DefectUnitsReported} + \text{InboundDamagedUnits}}{\max(1, \text{TotalUnitsSold} + \text{InboundDamagedUnits})} \times 100$$
  $$\text{SlaCompliancePct\%} = \frac{\text{TicketsResolvedWithinTargetHours}}{\text{TotalClosedTickets}} \times 100$$
* **Export**: `GET /api/v1/export/reports/aftersales-quality.xlsx` & `.pdf`.

---

## Phần E — Kiến Trúc Cô Lập Cổng 1 Chiều & Bảo Mật Public User

### E.1. Nguyên tắc Ranh giới Cô lập 1 Chiều (Strict One-Way Isolation)

```mermaid
flowchart LR
    EXT["Cong Quan tri Noi bo\n(Internal Admin Portal)"] -->|"CHO PHEP lien ket 1 chieu\n(Mo sang Workspace Cong khai)"| PUB["DropshipOpsVN\n(https://dropshipopsvn.onrender.com)\n100% Self-Contained Public Platform"]
    PUB -.->|"TUYET DOI CAM:\n0 link, 0 route, 0 redirect, 0 API tra ve\nminisso / /portal / Mini*"| EXT
```

**5 Quy tắc kiểm định bắt buộc cho `DropshipOpsVN`**:
1. **Zero Internal Domain Exposure**: Xóa toàn bộ URL `https://minisso.onrender.com` và toàn bộ 34 URL `*.onrender.com` của hệ thống nội bộ khỏi `EcosystemBlueprintService.cs` (hoặc loại bỏ hoàn toàn service/endpoint này khỏi bản Public), `ShipmentLedgerService.cs`, `PlaybooksEcosystemView.jsx`, `ShipmentLedgerView.jsx`, `AfterSalesPage.jsx`, `Tt78XmlPreviewModal.jsx`.
2. **Zero Internal App Branding Leak**: Trong `OverviewPage.jsx` và `ShipmentLedgerView.jsx`, thay mọi nhãn `MiniPIM`, `MiniWMS`, `MiniOrigin`, `MiniStamp`, `MiniAccounting`, `MiniService`, `MiniCSKH`, `MiniHR`, `MiniRBAC`, `MiniSSO`, `MiniHTC`, `MiniDMS` bằng tên nghiệp vụ chuẩn hóa nội tại của nền tảng Public (ví dụ: *Kho vận Đa điểm*, *Hồ sơ Xuất xứ C/O*, *Xác thực Tem QR*, *Sổ cái Kế toán*, *Trung tâm Bảo hành*).
3. **Thay thế 100% tính năng phụ thuộc bên ngoài bằng module tự trị nội tại**:
   - **Xác thực Tem QR & Nhãn phụ**: Cung cấp route nội tại ngay trong React SPA của `DropshipOpsVN` (ví dụ `/verify?batch=MS-2026-LB01` xử lý bởi `PublicVerifyController`) thay vì trỏ ra `ministamp.onrender.com`.
   - **Test đẩy Hóa đơn điện tử TT 78 / Hilo UAT**: Cung cấp endpoint proxy an toàn `POST /api/v1/export/tt78-hilo-test-send` ngay trong `DropshipOpsVN` (kiểm tra SSRF, chỉ cho phép whitelist domain Hilo UAT cấu hình qua `appsettings`/ENV) thay vì đẩy người dùng sang app khác.
4. **Kiểm định tự động bằng Unit Test**: Bổ sung test case CI vào `DropshipOpsVN.Tests/DropshipOpsTests.cs` quét toàn bộ source Backend & Frontend build (`wwwroot/assets/*.js`) khẳng định **0 match** đối với `minisso`, `/portal`, các tên/domain `Mini*` nội bộ, và các chuỗi thương hiệu bị cấm.

### E.2. Trải nghiệm & Cách ly Dữ liệu cho Người dùng Public

| Chế độ sử dụng Public | Đối tượng | Cơ chế định danh & Cách ly dữ liệu | Giới hạn bảo vệ hạ tầng |
|---|---|---|---|
| **1. Public Sandbox (Mở tức thì, không ép đăng nhập)** | Khách vãng lai / Học viên / Chủ shop đánh giá công cụ | Truy cập ngay dữ liệu mẫu chuẩn (`WorkspaceId = "public-demo"`), các thao tác mô phỏng tính toán, hoặc lưu thử nghiệm theo `X-Workspace-Token` cục bộ (`localStorage` + TTL tự dọn sau 24h) để người dùng này không ghi đè hỏng dữ liệu mẫu của người khác. | Rate Limit (`public-scan`, `public-bulk`, `public-write`); SSRF Guard (`CreateSsrfSafeHttpHandler`); chặn XSS/CSV formula injection. |
| **2. Public Self-Service Workspace (Tùy chọn tách biệt)** | Chủ shop Dropship muốn lưu dữ liệu thật dài hạn | Đăng ký/Đăng nhập **độc lập hoàn toàn** ngay trên `DropshipOpsVN` bằng Email + Mật khẩu băm `Argon2id`/`PBKDF2` hoặc Magic Link (tạo bảng riêng `PublicWorkspaces` & `PublicUsers`, JWT ký bằng khóa riêng của `DropshipOpsVN` — **tuyệt đối không dùng chung khóa, CSDL người dùng hay OIDC với cổng quản trị nội bộ**). | Mọi truy vấn EF Core có Global Query Filter bắt buộc `WorkspaceId == currentWorkspaceId`; Role chỉ có `PUBLIC_OWNER` / `PUBLIC_STAFF` — không tồn tại role Admin hệ thống. |

---

## Phần F — Bản Thiết Kế Triển Khai React SPA + .NET 8 (Ready to Build)

### F.1. Cây Điều Hướng Topbar & Sidebar Chuẩn (`1440×900`, Không Tràn Ngang)

Thiết kế 5 phân hệ chính trên Topbar gọn gàng, thanh sub-bar luôn hiển thị sẵn **3 nút Xuất Nhanh (`Xuất Excel (.xlsx)`, `In / Tải PDF`, `XML TT78 / Hilo`)** ngay đầu trang chủ và ở từng màn hình:

```text
├── 1. Tổng quan & Luồng (Overview)
│   ├── Bản đồ Luồng Vận hành 10 Giai đoạn (Control Tower)
│   └── Công cụ Mô phỏng Nhanh & Kiểm tra Tem QR Public
├── 2. Danh mục Master (10)
│   ├── 01. Sản phẩm, Biến thể SKU & Nguồn NCC
│   ├── 02. Ngành hàng & Thuộc tính Định mức
│   ├── 03. Nhà cung cấp / Xưởng nguồn (1688/Taobao/VN)
│   ├── 04. Kho bãi & Line Vận chuyển / ĐVVC
│   ├── 05. Kênh bán & Gian hàng (Biểu phí 2026)
│   ├── 06. Khách hàng & Blacklist Bom COD
│   ├── 07. Hồ sơ KOC / Affiliate & Gói Booking
│   ├── 08. Bảng giá, Combo & Khuyến mãi
│   ├── 09. Biểu thuế 2026, Tỷ giá & Quy tắc Định phí
│   └── 10. Lý do Hoàn/Hủy, SLA & Mẫu ZNS/Email
├── 3. Vận hành Dropship (Operations)
│   ├── Săn nguồn Đa kênh & Quét Thị trường Live
│   ├── Đặt hàng Xưởng (PO) & Sổ cái Lô hàng + GPS TQ-VN
│   ├── Nhập - Xuất - Tồn Kho & In Nhãn phụ NĐ 43 / Tem QR
│   ├── Đơn hàng Đa kênh & Cổng Chặn Bom COD
│   ├── Video Studio 9:16 & Chiến dịch KOC
│   ├── CSKH Sau bán, Đổi trả & Bảo hành
│   └── Trình dựng & Chạy Workflow Tự động
├── 4. Báo cáo & Doanh thu (8)
│   ├── 01. Doanh thu & Lợi nhuận Ròng (Net P&L)
│   ├── 02. Hiệu quả SKU & Ma trận Winner/Bẫy Đỏ 5 Kênh
│   ├── 03. Nhập - Xuất - Tồn & Tuổi Tồn Kho (Aging)
│   ├── 04. Đơn hàng, Giao Thành Công & Tổn thất Hoàn COD
│   ├── 05. Dòng tiền & Đối soát Sàn / COD / Công nợ NCC
│   ├── 06. Hiệu suất Ads, Video & KOC (ROAS / CIR)
│   ├── 07. Thuế 2026 & Sổ Đăng ký HĐĐT TT78 / Hilo
│   └── 08. Bảo hành, Lỗi Xưởng & SLA Sau bán
└── 5. Thuế, TT78 & Cấu hình (Finance & Workspace)
    ├── Mô phỏng & So sánh 7 Chế độ Thuế 2026
    ├── Kế toán Kép (7 Bút toán TT 200/133/88)
    ├── Thư viện Playbook Luật TMĐT Việt Nam 2026
    └── Hồ sơ Workspace Public & Cài đặt Pháp nhân
```

### F.2. Thiết kế Backend .NET 8 (EF Core Entities, Migrations & APIs)

#### Nhóm Thực thể EF Core bổ sung (trong `Models/MasterDataEntities.cs` & `Models/PurchaseReconcileEntities.cs`)
1. **Master Entities (10 nhóm)**: `Category`, `CategoryAttribute`, `Product`, `ProductVariant`, `ProductSupplierLink`, `Supplier`, `Warehouse`, `ShippingLine`, `SalesChannel`, `Store`, `Customer`, `KocCreator`, `PriceList`, `PriceListItem`, `ProductCombo`, `TaxRegimeConfig`, `FxRateConfig`, `CostAllocationRule`, `ReturnReason`, `SlaRule`, `NotificationTemplate`.
2. **Mở rộng Thực thể Vận hành**:
   - `PurchaseOrder` & `PurchaseOrderLine` (liên kết `SupplierId`, `WarehouseId`, `ShipmentBatchId`).
   - `DropshipOrderLine` (cho phép 1 đơn nhiều SKU/Combo; bổ sung `StoreId`, `CustomerId`, `CarrierId`, `ReturnReasonId`, `DeliveredAtUtc`, `ReturnedAtUtc`, `PlatformFeeVnd`, `CarrierShipFeeVnd`, `AdsAttributedVnd` trên `DropshipOrder`).
   - `InventoryBalance` (`WarehouseId`, `VariantId`, `OnHandQty`, `ReservedQty`, `InTransitQty`, `DamagedQty`, `WeightedAvgCostVnd`, `OldestLotDateUtc`) để phục vụ tính tồn kho & tuổi tồn O(1).
   - `ReconciliationRecord` (đối soát kỳ sao kê Shopee/TikTok/ĐVVC & công nợ NCC).
   - `PublicWorkspace` & `PublicUser` (tách biệt hoàn toàn nếu bật chế độ tài khoản tự phục vụ).
3. **Migration Idempotent (`Data/DbUtil.cs`)**: Cập nhật `EnsureDatabaseReadyAsync` tạo bảng mới + cột FK mới an toàn trên cả PostgreSQL Neon (`schema dropshipops`) và SQLite, đồng thời chạy hàm `MasterDataMigrationSeeder` tách dữ liệu 120 `SupplierOffers` hiện có sang `Products` + `ProductVariants` + `Suppliers` + `ProductSupplierLinks` mà không mất dữ liệu cũ.

#### Hợp đồng API REST mới (`/api/v1/...`)
* **Master Data Endpoints** (đều hỗ trợ `?q=&page=1&pageSize=15&sort=...` + `POST`/`PUT`/`DELETE`):
  - `GET/POST/PUT/DELETE /api/v1/masters/products` (kèm biến thể & link NCC)
  - `GET/POST/PUT/DELETE /api/v1/masters/categories`
  - `GET/POST/PUT/DELETE /api/v1/masters/suppliers`
  - `GET/POST/PUT/DELETE /api/v1/masters/warehouses` & `/api/v1/masters/shipping-lines`
  - `GET/POST/PUT/DELETE /api/v1/masters/channels` & `/api/v1/masters/stores`
  - `GET/POST/PUT/DELETE /api/v1/masters/customers` (kèm `POST /api/v1/masters/customers/{id}/toggle-blacklist`)
  - `GET/POST/PUT/DELETE /api/v1/masters/koc-creators`
  - `GET/POST/PUT/DELETE /api/v1/masters/price-lists` & `/api/v1/masters/combos`
  - `GET/POST/PUT/DELETE /api/v1/masters/tax-rules` (thuế, FX, định phí)
  - `GET/POST/PUT/DELETE /api/v1/masters/ops-rules` (lý do hoàn, SLA, mẫu ZNS/Email)
* **Reporting & BI Endpoints** (trả JSON tổng hợp KPI + Time-series + Drill-down phân trang):
  - `GET /api/v1/reports/pnl?granularity=day|week|month|quarter&from=&to=&channelId=&storeId=&categoryId=`
  - `GET /api/v1/reports/sku-profitability?from=&to=&channel=&verdict=&page=1&pageSize=15`
  - `GET /api/v1/reports/inventory-aging?warehouseId=&agingBucket=&q=&page=1&pageSize=15`
  - `GET /api/v1/reports/fulfillment-cod?from=&to=&carrier=&province=&reasonCode=`
  - `GET /api/v1/reports/cashflow-reconciliation?from=&to=&sourceType=CHANNEL|CARRIER|SUPPLIER`
  - `GET /api/v1/reports/koc-ads-roi?from=&to=&platform=&kocId=`
  - `GET /api/v1/reports/tax-einvoice?year=2026&regimeCode=&status=`
  - `GET /api/v1/reports/aftersales-quality?from=&to=&skuCode=&supplierId=`
* **Export Endpoints (Binary thật `.xlsx` ClosedXML & `.pdf` DejaVu Sans qua `PdfSharpCore`)**:
  - Master Exports: `GET /api/v1/export/masters/{masterKey}.xlsx` và `GET /api/v1/export/masters/{masterKey}.pdf`
  - Report Exports: `GET /api/v1/export/reports/{reportKey}.xlsx` và `GET /api/v1/export/reports/{reportKey}.pdf` (nhận cùng bộ tham số lọc đang hiển thị trên UI!).
  - Health alias: bổ sung `[HttpGet("/healthz")]` trên `HealthController` bên cạnh `/api/v1/health`.

### F.3. Thiết kế Frontend React SPA (`clientapp/src/` — 100% Pure React)

Để giữ code sạch, tránh lặp logic giữa 10 màn hình Master và 8 màn hình Báo cáo:
- `clientapp/src/components/master/MasterCrudView.jsx`: Component chuẩn hóa chung cho 10 màn hình Master (nhận `schemaConfig` gồm định nghĩa cột, form fields có validation, filter bar, `<PaginationBar />` bắt buộc `15/25/50`, nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay thanh công cụ).
- `clientapp/src/components/reports/ReportDashboardShell.jsx`: Shell chung cho 8 màn hình Báo cáo (thanh lọc DateRange + Multi-filter, hàng `<KpiCard />`, slot biểu đồ SVG React nhẹ không phụ thuộc thư viện nặng, bảng Drill-down phân trang, nút xuất `.xlsx`/`.pdf` đồng bộ filter).
- `clientapp/src/pages/masters/MasterWorkspacePage.jsx` + `clientapp/src/pages/masters/masterSchemas.js`: Cấu hình 10 màn hình Master với đầy đủ cột nghiệp vụ thật (không stub).
- `clientapp/src/pages/reports/ReportsHubPage.jsx` + 8 view con (`PnlReportView.jsx`, `SkuMatrixReportView.jsx`, `InventoryAgingReportView.jsx`, `FulfillmentCodReportView.jsx`, `CashflowReconcileReportView.jsx`, `KocAdsRoiReportView.jsx`, `TaxEInvoiceReportView.jsx`, `AfterSalesQualityReportView.jsx`).
- **Tối ưu PDF cho Render Free 512MB**: Chuyển `DropshipExportService.cs` từ `QuestPDF` sang **`PdfSharpCore`** thuần managed C#, giữ `fonts-dejavu-core` trong `Dockerfile`, set `DOTNET_GCHeapHardLimit=0x10000000` (256MB) và `DOTNET_TieredPGO=0` để xuất liên tiếp 18+ loại file PDF không bao giờ tràn RAM.

### F.4. Kế hoạch Triển khai 3 Wave (Phased Build Plan)

| Giai đoạn | Phạm vi công việc trọng tâm | Tiêu chí nghiệm thu (Exit Criteria) |
|---|---|---|
| **Wave 1: Cô lập 1 chiều & 10 Màn hình Master Data** | 1. Gỡ bỏ hoàn toàn `minisso.onrender.com` & 34 URL nội bộ khỏi `EcosystemBlueprintService`, `ShipmentLedgerService`, UI React.<br>2. Xây route xác thực QR nội tại `/verify` & proxy Hilo UAT.<br>3. Tạo 10 nhóm bảng Master + Migration tách 120 SKU + API CRUD `/api/v1/masters/*` + Export Master `.xlsx`/`.pdf`.<br>4. Dựng Sidebar mới & 10 màn hình Master thuần React SPA. | - `0` tham chiếu `minisso`/`/portal`/app nội bộ trong codebase & bundle JS.<br>- 10/10 màn hình Master CRUD thật xuống PostgreSQL/SQLite, có Search/Filter/Pagination `15/25/50`, nút Excel & PDF hoạt động 200 OK. |
| **Wave 2: Nâng cấp Giao dịch & 8 Báo cáo Doanh thu/BI** | 1. Bổ sung `PurchaseOrders`, `DropshipOrderLines`, `InventoryBalances`, `ReconciliationRecords`, mở rộng `PUT/DELETE` cho Orders/AfterSales/Batches.<br>2. Chuyển bộ dựng PDF sang `PdfSharpCore` tối ưu RAM 512MB.<br>3. Triển khai 8 API Báo cáo `/api/v1/reports/*`, 16 endpoint Export báo cáo `.xlsx`/`.pdf`, và 8 màn hình Báo cáo React SPA.<br>4. Bổ sung Taobao/Douyin (nguồn) & Lazada (kênh bán). | - 8/8 Báo cáo tính đúng công thức P&L, Tồn kho Aging, Hoàn COD, Đối soát, ROAS/CIR, Thuế 2026 & Defect Rate.<br>- Tất cả trang chủ & màn hình con đều có nút Excel/PDF/XML hiện rõ và trả về magic bytes thật (`PK`, `%PDF-`, `<HDon`). |
| **Wave 3: Build, Kiểm thử & Kiểm định Live `1440×900`** | 1. Xóa sạch `wwwroot/assets/index-*` cũ, chạy `npm run build` (0 lỗi).<br>2. Chạy `dotnet build -c Release -p:LangVersion=12.0` & `dotnet test` (100% PASS, gồm test chống rò rỉ cô lập 1 chiều).<br>3. Push nhánh `master` ➔ đợi Render deploy LIVE.<br>4. Kiểm tra HTTP LIVE các file `.xlsx`, `.pdf`, `.xml`, `/healthz`, mở xem PDF tiếng Việt.<br>5. Chạy Headless Chrome `1440×900` kiểm tra toàn bộ màn hình chính, Master & Báo cáo (`0 console error`, `0 HTTP >= 400`, `scrollWidth <= clientWidth`). | - 100% cổng kiểm định 5 bước đạt chuẩn, ảnh chụp `1440×900` sạch đẹp, không tràn ngang, không lỗi font Tiếng Việt, ổn định khi in PDF liên tiếp trên Render Free 512MB. |
