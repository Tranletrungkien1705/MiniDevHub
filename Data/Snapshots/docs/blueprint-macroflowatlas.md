# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN (ENTERPRISE BUSINESS BLUEPRINT) — `MacroFlowAtlas`

**Ứng dụng:** `MacroFlowAtlas` — Bản đồ Dòng vốn Vĩ mô, Hành lang Thương mại & Dự báo Chuyển dịch Cơ cấu 10 năm (Toàn cầu & Việt Nam)  
**Chuẩn đối chiếu (Benchmark):** Enterprise SaaS Việt Nam & Quốc tế 2026 (Bloomberg Terminal, S&P Global Market Intelligence, SAP Analytics Cloud, MISA AMIS Enterprise, Odoo Enterprise)  
**Kiến trúc mục tiêu:** 100% Pure React SPA (`clientapp/` build ra `wwwroot/`) + .NET 8 Web API + EF Core Migrations (Neon PostgreSQL / SQLite) + SignalR + ClosedXML + PdfSharpCore (tối ưu Render Free 512MB)

---

## MỤC LỤC
1. [Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / Wave 2 / Wave 3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--wave-2--wave-3)

---

## Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ

### 1.1. Thống kê chính xác thành phần mã nguồn hiện hữu (Audit từ source code)

1. **Thực thể cơ sở dữ liệu (`Data/AppDbContext.cs` & `Models/Entities.cs`)**: **13 bảng EF Core (`DbSet`)** kèm **2 phân hệ dữ liệu đọc trên bộ nhớ (`in-memory`)**:
   - `GeoNode` — cây địa lý đa cấp (`Level -1=WORLD`, `0=GlobalRegion`, `1=Country`, `2=Province`, `3=District`, `4=Ward`).
   - `Sector` — **9** nhóm ngành cấp 1 (`SERVICES`, `ECONOMY`, `HEALTHCARE`, `SCIENCE`, `CONSTRUCTION`, `INDUSTRY`, `AGRICULTURE`, `ENERGY`, `TRANSPORT`).
   - `SubIndustry` — **45** phân ngành cấp 2 (**28** gốc từ `MacroSeeder.Intelligence.cs` + **17** bổ sung từ `EconomicCompletenessSeeder.cs`).
   - `SubIndustryMetric` — chỉ số đầu tư, quỹ đạo toàn cầu, chính sách và rủi ro lấn át theo `(GeoCode, SubIndustryCode, Year)`.
   - `SectorAnnualMetric` — chuỗi chỉ số theo năm (`-3000` đến `2036`), `IndexValue`, `GdpBillionUsd`, `GrowthRatePct`, `P10/P90`, `ServiceImpactScore`, `IsForecast`.
   - `SectorFlowEdge` — cạnh dòng chảy vĩ mô song phương (tọa độ WGS84, cường độ `1..100`, quy mô tỷ USD, tăng trưởng `%`, diễn giải).
   - `IndustryTransition` — quy luật thay thế ngành (`FromSector` → `ToSector`, `%` dịch chuyển vốn/lao động, URL bằng chứng).
   - `EconomicKnowledgeDoc` — **84** hồ sơ toàn văn từ 10 tệp JSON trong `KnowledgeBase/` + các hồ sơ nạp qua API.
   - `ExtractedKeyword` — **bảng mồ côi (orphan)**: có khai báo `DbSet<ExtractedKeyword>` trong `AppDbContext.cs` và DTO `KeywordRadarResponseDto` / `KeywordItemDto` trong `Models/Dtos.cs`, nhưng **0 seeder, 0 service, 0 controller đọc/ghi**.
   - `EmergingIndustrySignal` — tín hiệu ngành mới nổi tổng hợp từ hồ sơ tri thức.
   - `HistoricalMacroEvent` — sự kiện vĩ mô lịch sử và cột mốc tương lai (mức độ `Severity 1..5`).
   - `ScanJobLog` — nhật ký phiên quét World Bank, nạp gói JSON, đọc hiểu toàn văn.
   - `EconomicProduct` — **92** sản phẩm/hàng hóa/dịch vụ chiến lược (**74** từ `ProductCatalogSeeder.cs` + **4** từ `GlobalCountriesExpansionSeeder.cs` + **14** từ `EconomicCompletenessSeeder.cs`).
   - *Phân hệ In-Memory:* `AdminAtlasService` nạp `vn_admin_full.json.gz` & `world_admin_atlas.json.gz` (**46** quốc gia, **63** tỉnh/thành VN, **696** quận/huyện VN, **10.051** xã/phường VN, tổng `>= 11.700`–`12.103` đơn vị + OpenStreetMap Nominatim live); `RealtimeFeedState` lưu snapshot tỷ giá FX (Frankfurter/ECB), Web3 Watch (CoinGecko), RSS tin kinh tế (BBC Business) phát qua SignalR mỗi 60s.

2. **API Backend (`Controllers/` & `Hubs/`)**: **13 Controllers** với **42 action methods (43 route attributes HTTP)** + **1 SignalR Hub** (`/hubs/macro-live`):
   - **36 endpoint `GET`** (35 action methods): `AdminAtlasController` (7), `AdvisorController` (1), `AnalysisController` (1), `ExportController` (2: `macro.xlsx`, `macro.pdf`), `FlowsController` (4), `ForecastController` (1), `GeoController` (11 route attributes / 10 action methods), `HealthController` (1), `KnowledgeController` (2), `ProductsController` (2), `RealtimeController` (1), `ScannerController` (2), `TransitionsController` (1).
   - **7 endpoint `POST`**: `FlowsController.UpsertBatch` (`/api/v1/flows/batch`), `ForecastController.Recompute` (`/api/v1/forecast/recompute`), `KnowledgeController.ReloadPacks` (`/api/v1/knowledge/reload-packs`), `KnowledgeController.AnalyzeFullText` (`/api/v1/knowledge/analyze-text`), `RealtimeController.RefreshNow` (`/api/v1/realtime/refresh`), `ScannerController.SyncWorldBank` (`/api/v1/scanner/sync`), `ScannerController.IngestCustom` (`/api/v1/scanner/ingest`).
   - **0 endpoint `PUT`, 0 endpoint `PATCH`, 0 endpoint `DELETE`**.

3. **Giao diện Frontend (`clientapp/src/`)**: Kiến trúc **100% React SPA** (`React 18.3.1` + `Vite 5.4.11` + `Leaflet 1.9.4` + `@microsoft/signalr 11.0.0`) biên dịch về `wwwroot/index.html` và bundle `wwwroot/assets/*`, **không còn `.cshtml`, không còn `.html` tĩnh, không dùng `<iframe>`**. Tổng cộng **18 màn hình / góc nhìn chức năng**:
   - **1** Không gian Bản đồ Windy trung tâm (`App.jsx` + `WindyFlowCanvas.jsx` + `SectorRail.jsx` + `TimelineScrubber.jsx`) kèm Topbar (`Xuất Excel (.xlsx)` & `In / Tải PDF` hiển thị ngay trang chủ).
   - **1** Thanh dock trái Sản phẩm & Chuỗi giá trị (`ProductDock.jsx`).
   - **14** Tab phân tích bên trong ngăn kéo phải `IntelligenceDrawer.jsx`: `lifecycle`, `yearly-shift` (`YearlyShiftPanel.jsx`), `admin-atlas` (`AdminAtlasPanel.jsx`), `country`, `realtime`, `products`, `services`, `compare`, `screener`, `transitions`, `forecast`, `knowledge`, `history`, `scanner`.
   - **2** Modal phủ màn hình: `LifecycleMatrixModal.jsx` (`📊 Ma trận 46 QG`) và `ApiMapModal.jsx` (`🔑 API Free`).

### 1.2. Chẩn đoán thẳng thắn: Vì sao nghiệp vụ hiện tại quá mỏng ("Shallow Prototype")?

Mặc dù lớp trực quan hóa bản đồ, mật độ hạt Windy, độ phủ 10.051 xã/phường VN và bộ xuất Excel/PDF chạy thật là điểm sáng kỹ thuật, nhưng xét dưới góc độ **Enterprise SaaS Kinh tế Vĩ mô & Hành lang Thương mại (VN 2026)**, hệ thống hiện tại mới dừng ở mức **"Atlas xem dữ liệu tĩnh"** với 7 đứt gãy nghiêm trọng:

1. **Zero Auth, Zero Multi-Tenancy, Zero RBAC & Audit Trail — Lỗ hổng bảo mật vận hành nghiêm trọng**:
   - `Program.cs` không có `AddAuthentication()` hay `AddAuthorization()`. Mọi người dùng ẩn danh trên Internet đều có thể gọi trực tiếp `POST /api/v1/flows/batch`, `POST /api/v1/forecast/recompute`, `POST /api/v1/scanner/sync`, `POST /api/v1/scanner/ingest`, `POST /api/v1/knowledge/analyze-text` làm thay đổi cơ sở dữ liệu sản xuất chung mà không có tài khoản, phân quyền hay nhật ký ai sửa gì lúc nào (`AuditLog`).
2. **Lỗi kiến trúc ghi đè dữ liệu Dự báo (Scenario Overwrite Bug) & Thuật toán mô phỏng cứng (Heuristic Hardcoding)**:
   - `SectorAnnualMetric` có khóa duy nhất `(GeoCode, SectorCode, Year)` — **không có cột `ScenarioCode` hay `ModelRunId`**. Khi bất kỳ ai bấm `POST /api/v1/forecast/recompute` với `scenario = "stress"`, `ForecastEngineService.RecomputeAndPersistAsync` **ghi đè trực tiếp các dòng dự báo 2027–2036 trong DB** bằng số liệu Stress, phá hỏng kết quả Baseline của toàn bộ người dùng khác!
   - `ForecastEngineService` gán cứng hằng số `alpha = 0.48, beta = 0.28, phi = 0.88` và hệ số kịch bản tĩnh; `IndustryLifecycleService.Profiles.cs` (240 KB) nhúng cứng 4 danh sách `Matured / Rising / Emerging / Declining` và tỷ lệ chuyển đổi trong code C# thay vì tính từ bảng ma trận đầu vào–đầu ra (Input–Output) và chuỗi dữ liệu kiểm định trong DB; `InvestmentAdvisorService` gán cứng `if (sub.Code == "CRYPTO_WEB3") recommendation = "THEO DÕI TOÀN CẦU"` và điểm cơ sở theo `switch`; `KnowledgeComprehensionService` gán cứng `TenYearCagrPct = 13.8`, `ConfidenceScore = 86.0` cho mọi bài văn bản nạp vào; `WorldKnowledgeScannerService` chỉ gọi **1 chỉ số duy nhất** của World Bank (`NY.GDP.MKTP.KD.ZG` — tăng trưởng GDP tổng hợp) cho 8 nước mặc định và gán cứng `GdpBillionUsd = 120`, `EmploymentSharePct = 35` khi thêm dòng mới.
3. **Thiếu hoàn toàn Hệ thống Màn hình Master Data & CRUD 1:1**:
   - Có **0** endpoint `PUT`/`PATCH`/`DELETE` trên toàn bộ 13 controllers. Không thể thêm/sửa/xóa/lưu trữ mềm `GeoNode`, `Sector`, `SubIndustry`, `EconomicProduct`, `IndustryTransition`, `EconomicKnowledgeDoc`, `HistoricalMacroEvent`, `SubIndustryMetric`.
   - Giao diện nhồi 14 tab vào ngăn kéo hẹp `380px` (chú thích code vẫn ghi nhầm là 9 tab); không có Sidebar điều hướng Master Data; bảng `Screener` cắt cụt bằng `.slice(0, 20)`; `LifecycleMatrixModal` và `ProductDock` đổ toàn bộ danh sách không có phân trang chuẩn `15 / 25 / 50` dòng/trang và thiếu nút xuất Excel/PDF theo ngữ cảnh từng màn hình.
4. **Thiếu 100% Máy trạng thái (State Machines), Kiểm duyệt (Approval) & Kiểm soát Ngoại lệ (Exception / Quarantine)**:
   - Không có quy trình kiểm định số liệu thô (`Raw -> QuarantinedAnomaly -> Reviewed -> Published`). Nếu World Bank API trả số liệu dị biệt hoặc người dùng gửi toàn văn rác qua `/api/v1/knowledge/analyze-text`, dữ liệu đi thẳng vào sản xuất.
   - Không có khái niệm phát hành phiên bản dữ liệu (**Data Vintage**, ví dụ `IMF-WEO-2026-04` vs `2026-10`), không có quay lui (rollback) phiên bản lỗi.
5. **Đứt gãy nghiệp vụ cốt lõi Việt Nam 2026 (Thuế quan FTA, EU CBAM, Điểm nghẽn Hàng hải & Phơi nhiễm Doanh nghiệp)**:
   - Dù có `EconomicProduct.HsCode` và ngành `TRANSPORT`, hệ thống **không có biểu thuế xuất nhập khẩu & FTA (EVFTA, CPTPP, RCEP, MFN, thuế đối ứng Mỹ 2026)**, **không có bộ tính thuế Carbon xuyên biên giới EU CBAM (có hiệu lực thu phí chính thức từ 2026)**, **không có mô hình tính rủi ro nghẽn eo biển/cảng & định tuyến lại (rerouting)**, và **không có Danh mục Phơi nhiễm Doanh nghiệp (Enterprise Portfolio)** để doanh nghiệp Việt Nam tính tác động biên lợi nhuận (EBITDA/Gross Margin) khi tỷ giá USD/VND, giá cước container hoặc thuế quan biến động.
6. **Thiếu hoàn toàn Báo cáo Quản trị Tài chính/Doanh thu SaaS, Kiểm chứng Dự báo (Backtesting) & Rủi ro OOM PDF trên Render**:
   - Chỉ có duy nhất 2 file export toàn cục (`/api/v1/export/macro.xlsx` và `macro.pdf`). Thiếu báo cáo sai số dự báo (`MAPE`, `RMSE`), báo cáo SLA nguồn dữ liệu, báo cáo doanh thu SaaS (`MRR`, `ARR`, `NRR`, `Quota`).
   - Về hạ tầng PDF: `MacroExportService.cs` đang dùng **`QuestPDF`** (kéo native library `SkiaSharp`), và `Dockerfile` chưa có `DOTNET_PROCESSOR_COUNT=1` / `DOTNET_TieredPGO=0` / heap limit `0x10000000` (đang để `0x16000000`) — tiềm ẩn nguy cơ OOM (`502/503`) trên Render Free 512MB khi nhiều người xuất PDF liên tiếp; cần chuyển sang thuần managed C# **`PdfSharpCore`**.
7. **Tàn dư cấu hình và mã chết cần dọn sạch**:
   - `App.jsx` dòng 1363 và `Program.cs` dòng 201 còn gắn cứng URL portal ngoài (`minisso.onrender.com/portal`); `DbUtil.cs` dùng `EnsureCreatedAsync()` + SQL vá tạm SQLite thay vì EF Core Migrations chính thức cho cả PostgreSQL và SQLite; bảng `ExtractedKeywords` bị bỏ không.

### 1.3. Điểm trưởng thành nghiệp vụ hiện tại (Business Maturity Score)

| Trụ cột đánh giá (Chuẩn Enterprise SaaS 2026) | Điểm (/10) | Lý do chấm điểm từ mã nguồn thực tế |
| :--- | :---: | :--- |
| 1. Trực quan hóa Bản đồ, Địa bàn 4 tầng & Tri thức nền | **8.0** | Bản đồ Leaflet + Windy 720 hạt, 10.051 xã VN, 84 hồ sơ tri thức, 92 SP, 9 ngành/45 phân ngành. |
| 2. Quản trị Master Data & CRUD đầy đủ | **1.0** | 0 PUT/PATCH/DELETE; 0 màn hình Master CRUD; 0 phân trang 15/25/50; bảng orphan `ExtractedKeyword`. |
| 3. Luồng Nghiệp vụ Lõi (Kịch bản, Hành lang, Thuế/CBAM, Rủi ro) | **2.5** | Có khung dự báo/chuyển đổi/cố vấn nhưng thiếu Scenario isolation, thiếu FTA/CBAM 2026, thiếu định tuyến rủi ro. |
| 4. Máy trạng thái, Phê duyệt & Xử lý Ngoại lệ/Quarantine | **0.5** | Mọi `POST` ghi thẳng DB sản xuất; không kiểm duyệt, không rollback, không SLA leo thang. |
| 5. Báo cáo BI Quản trị, Kiểm chứng Mô hình & Doanh thu SaaS | **2.0** | Có 2 export tĩnh `macro.xlsx`/`macro.pdf` + Screener CSV; thiếu Backtesting, P&L Shock, SLA & MRR/ARR BI. |
| 6. Bảo mật RBAC, Đa khách hàng (Multi-Tenant) & Tuân thủ VN 2026 | **0.0** | Hoàn toàn public không auth; không Tenant isolation; không AuditLog; chưa nối hóa đơn TT78 cho thuê bao. |
| 7. Tích hợp Liên ứng dụng & Sẵn sàng Vận hành Production | **4.5** | SignalR + Background auto-scan + Neon advisory lock tốt, nhưng thiếu EF Migrations, dùng QuestPDF thay PdfSharpCore. |
| **TỔNG ĐIỂM TRƯỞNG THÀNH NGHIỆP VỤ (BUSINESS MATURITY)** | **3.2 / 10** | **Mạnh về lớp trình diễn (Presentation/Atlas), rất mỏng về vận hành doanh nghiệp (Enterprise SaaS Operations).** |

---

## Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái

### 2.1. Sơ đồ tổng thể Luồng Nghiệp vụ & Máy trạng thái End-to-End

```mermaid
flowchart TD
    S0["1. Thu thập Đa nguồn (World Bank / UN Comtrade / GSO / Hải quan / AIS / Full-Text)"] --> S1["Staging Batch (StagingIngestBatch)"]
    S1 --> V1{"Kiểm tra dị biệt (Z-score > 3 hoặc Schema lỗi)"}
    V1 -- "Đạt chuẩn" --> S2["Bản nháp Phát hành (DraftVintage)"]
    V1 -- "Dị biệt / Mất kết nối" --> Q1["Cách ly Ngoại lệ (QuarantinedAnomaly)"]
    Q1 --> Q2{"Chuyên gia Xử lý trong SLA 4h"}
    Q2 -- "Hiệu chỉnh nguồn + Ghi lý do" --> S2
    Q2 -- "Từ chối / Hủy mẻ" --> Q3["Loại bỏ & Ghi Audit (RejectedBatch)"]
    S2 --> A1["Thẩm định Ngang hàng (PeerReview)"]
    A1 --> A2{"Kinh tế trưởng Phê duyệt (ChiefEconomistApproved)"}
    A2 -- "Yêu cầu sửa" --> S2
    A2 -- "Phê duyệt" --> P1["Phát hành Chính thức (PublishedVintage)"]
    P1 -- "Có bản mới hoặc Lỗi hậu kiểm" --> P2["Thay thế / Quay lui (Superseded / RolledBack)"]

    P1 --> M1["2. Tạo Gói Giả định Kịch bản (DraftAssumptionSet)"]
    M1 --> M2["Chạy Mô hình Dự báo 10Y & Co giãn Liên ngành (ForecastModelRun)"]
    M2 --> M3{"Hậu kiểm Backtest MAPE <= 12%"}
    M3 -- "Không đạt" --> M1
    M3 -- "Đạt" --> M4["Hội đồng Đầu tư Khóa Kịch bản (LockedPublishedScenario)"]
    M4 -- "Kịch bản hết hiệu lực" --> M5["Lưu trữ / Vô hiệu (Archived / Voided)"]

    M4 --> C1["3. Giám sát Hành lang Thương mại & Điểm nghẽn (CorridorMonitor)"]
    C1 --> C2{"Phát hiện Sốc (Cước tàu / Eo biển / Thuế FTA / EU CBAM 2026)"}
    C2 -- "Vượt ngưỡng Danh mục DN" --> C3["Cảnh báo Rủi ro Doanh nghiệp (AlertTriggered)"]
    C3 --> C4["Phân công Chuyên viên Rủi ro (SLA 2h Khẩn / 24h Cao)"]
    C4 -- "Quá hạn SLA" --> C5["Leo thang Cấp Giám đốc Rủi ro (EscalatedToCRO)"]
    C4 -- "Đề xuất Định tuyến lại / Hedging FX" --> C6["Kế hoạch Ứng phó (MitigationApproved / Executed)"]
    C5 --> C6

    C6 --> X1["4. Đẩy Hành động Liên ứng dụng (DropshipOpsVN Landed Cost / PersonalOpsHub)"]
    T0["5. Khách hàng Doanh nghiệp Đăng ký SaaS (TrialTenant)"] --> T1["Kích hoạt Gói & Hạn mức API (ActiveSubscription)"]
    T1 --> T2["Đo đếm Tiêu thụ (UsageMetering: API / Export / Portfolio)"]
    T2 --> T3["Chốt Kỳ Cước Tháng (BillingStatement)"]
    T3 --> T4["Phát hành Hóa đơn Điện tử XML TT78 (QinvoiceLite / Hilo CQT)"]
    T3 -- "Quá hạn thanh toán 7 ngày" --> T5["Ân hạn -> Tạm khóa (GracePeriod -> Suspended)"]
    T5 -- "Thanh toán bù" --> T1
```

### 2.2. Đặc tả chi tiết 5 Luồng Nghiệp vụ Cốt lõi & Xử lý Ngoại lệ

#### Luồng 1: Thu thập, Kiểm định Dị biệt & Phát hành Phiên bản Dữ liệu Vĩ mô (`Data Ingestion & Vintage Governance`)
- **Mục tiêu:** Thay thế việc ghi thẳng dữ liệu API/JSON/Text vào bảng chính; đảm bảo mọi con số GDP, tăng trưởng, lưu lượng hành lang, tài liệu tri thức đều có nguồn gốc (**Data Lineage**) và phiên bản (**Vintage**).
- **Máy trạng thái `DataVintageRelease`:** `Fetching` → `Staged` → (`Quarantined` ↔ `AnalystAdjusted` | `Rejected`) → `Draft` → `PeerReview` → `Published` → (`Superseded` | `RolledBack`).
- **Quy tắc kiểm soát & Ngoại lệ:**
  - Nếu nguồn upstream (World Bank, UN Comtrade, GSO, CoinGecko, Frankfurter, Nominatim) lỗi HTTP 429/5xx hoặc quá hạn 8s: tự động đánh dấu mẻ `PartialFallback`, giữ nguyên số liệu `Published` gần nhất, bật cờ `IsStale` và tạo ticket kiểm tra nếu quá 2 chu kỳ liên tiếp.
  - Nếu bản ghi mới lệch quá `3σ` so với chuỗi 5 năm gần nhất hoặc tổng tỷ trọng 9 ngành tại một địa bàn không nằm trong `[99.5%, 100.5%]`: tự động đẩy vào trạng thái `Quarantined`, **tuyệt đối không cho phép ghi đè bảng chính**, thông báo qua SignalR tới màn hình `Data Ops SLA`.
  - **Hoàn tác (Rollback):** Khi phát hiện sai số hệ thống sau xuất bản, `ChiefEconomist` kích hoạt `RollbackToVintage(prevId)` — hệ thống chuyển trạng thái bản lỗi thành `RolledBack` và khôi phục con trỏ `ActiveVintageId` về phiên bản trước trong 1 giao dịch DB (`Transaction`) kèm lý do bắt buộc.

#### Luồng 2: Thiết lập Giả định, Mô phỏng Đa kịch bản & Phê duyệt Dự báo 10 năm (`Multi-Scenario Forecasting`)
- **Mục tiêu:** Sửa triệt để lỗi ghi đè chung 1 dòng `SectorAnnualMetric` giữa `baseline` / `optimistic` / `stress`; biến mô hình dự báo thành công cụ hoạch định giả định thực thụ cho doanh nghiệp.
- **Máy trạng thái `ForecastScenarioRun`:** `DraftAssumptions` → `Queued` → `Computing` → (`Failed` | `BacktestWarning` | `PendingReview`) → `ApprovedLocked` → (`PublishedToTenant` | `Archived` | `Voided`).
- **Đầu vào giả định có thể tinh chỉnh (`ScenarioAssumption`):** Giá dầu Brent (USD/thùng), lãi suất Fed Funds & lãi suất điều hành NHNN VN, tỷ giá mục tiêu USD/VND, giá tín chỉ carbon EU ETS (€/tCO2), mức thuế quan Mỹ–Trung–ASEAN (%), tốc độ giải ngân đầu tư công VN (%), và hệ số lan tỏa giữa 9 ngành.
- **Xử lý ngoại lệ & Hậu kiểm:** Mỗi lần chạy tạo một `ForecastRunId` riêng, thực hiện **Walk-Forward Backtesting** trên cửa sổ lịch sử 2019–2025 để tính `MAPE` và `P10–P90 Empirical Coverage`. Nếu `MAPE > 15%`, hệ thống gắn cảnh báo `BacktestWarning`, yêu cầu chuyên viên hiệu chỉnh trọng số giảm chấn trước khi cho phép trình duyệt `ApprovedLocked`.

#### Luồng 3: Giám sát Hành lang Thương mại, Điểm nghẽn Vận tải & Tính Thuế FTA / EU CBAM 2026
- **Mục tiêu:** Biến các cạnh `SectorFlowEdge` và danh mục `EconomicProduct` (đã có `HsCode`) thành hệ thống tính toán **Giá vốn nhập/xuất khẩu thực tế (Landed Cost)** và **Tác động Rủi ro Chuỗi cung ứng** chuẩn 2026.
- **Máy trạng thái `CorridorSimulation` & `TradeComplianceAssessment`:** `DraftRoute` → `ActiveMonitoring` → `ShockDetected` → `ReroutingSimulated` → `MitigationApproved` → `Executed` / `Closed`.
- **Logic nghiệp vụ 2026:**
  - Khi một tuyến hàng hải/hàng không (ví dụ: Eo biển Malacca, Kênh đào Suez/Biển Đỏ, Hormuz, Cảng Cái Mép–Thị Vải ➔ Rotterdam / Los Angeles) phát sinh sự cố: tính tự động `+TransitDays`, phụ phí bảo hiểm chiến tranh/tắc nghẽn (`SurchargeUsdPerTeu`), tồn kho an toàn tăng thêm và đề xuất tuyến thay thế (ví dụ: chuyển từ đường biển qua Suez sang vòng Mũi Hảo Vọng hoặc Sea-Air qua Dubai/Singapore hoặc đường sắt liên vận).
  - Tự động tra cứu `HsCode` của `EconomicProduct` đối chiếu biểu thuế theo hiệp định **EVFTA / CPTPP / RCEP / UKVFTA / MFN / Thuế đối ứng Hoa Kỳ 2026**, kiểm tra điều kiện Quy tắc xuất xứ (`RVC >= 40%` hoặc chuyển đổi mã HS) và tính **Nghĩa vụ EU CBAM 2026** (nhóm sắt thép, nhôm, xi măng, phân bón, điện, hydro xuất sang EU) dựa trên cường độ phát thải của nhà máy/địa bàn nguồn.

#### Luồng 4: Quản trị Danh mục Phơi nhiễm Doanh nghiệp, Cảnh báo Tức thời & Leo thang SLA
- **Mục tiêu:** Cho phép từng khách hàng Doanh nghiệp (`TenantOrganization`) khai báo cấu trúc hoạt động thực tế của mình (mã HS đang sản xuất/buôn bán, hành lang cung ứng, tỉnh/KCN đặt nhà máy ở VN, cơ cấu ngoại tệ thu/chi) để hệ thống tự động giám sát và cảnh báo rủi ro vĩ mô.
- **Máy trạng thái `MacroRiskAlert`:** `Triggered` → `Acknowledged` → `UnderInvestigation` → (`Escalated` nếu vượt SLA) → `ActionPlanned` → (`Mitigated` | `FalsePositiveDismissed`).
- **Xử lý SLA & Ngoại lệ:**
  - Cảnh báo mức `Critical` (ví dụ: VND mất giá > 2% trong 7 ngày, cước container tuyến Á–Âu tăng > 25%, hoặc áp thuế chống bán phá giá mới lên mã HS trong danh mục): SLA tiếp nhận **2 giờ**, SLA đưa phương án ứng phó **8 giờ**. Nếu quá hạn 2h chưa có `EnterpriseAnalyst` nhận xử lý, tự động leo thang (`Escalated`) lên `RiskComplianceOfficer` qua SignalR + Email/Webhook.
  - Không cho phép đóng (`Dismiss`) cảnh báo `Critical` nếu để trống lý do kiểm toán (`ResolutionNote >= 20 ký tự`).

#### Luồng 5: Chu trình Thuê bao SaaS Doanh nghiệp, Đo đếm Hạn mức & Tích hợp Liên ứng dụng
- **Mục tiêu:** Thương mại hóa `MacroFlowAtlas` thành nền tảng B2B SaaS thu tiền thật theo gói (`Starter`, `Pro Analyst`, `Enterprise Corridor`, `Data API`) và tích hợp khép kín trong hệ sinh thái.
- **Máy trạng thái `TenantSubscription`:** `Trial` (14 ngày) → `Active` → `QuotaWarning80` → `QuotaThrottled100` (hoặc `PastDueGrace7Days`) → `Suspended` → (`Reactivated` | `Cancelled`).
- **Tích hợp liên ứng dụng (Cross-App Handoffs):**
  - **Sang `QinvoiceLite`:** Khi chốt kỳ cước tháng/năm của doanh nghiệp Việt Nam, xuất payload đề nghị phát hành hóa đơn điện tử chuẩn **TT78/2021/TT-BTC (XML 2.1.0 + XAdES-BES + CQT Hilo)** sang `QinvoiceLite` và lưu tham chiếu mã tra cứu hóa đơn (`ExternalInvoiceCode`) về bảng đối soát doanh thu của `MacroFlowAtlas`.
  - **Sang `DropshipOpsVN`:** Cung cấp API tỷ giá FX Live, chỉ số chi phí vận tải container, thuế suất nhập khẩu theo mã HS và cảnh báo xu hướng ngành đang lên/suy giảm để điều chỉnh công thức giá vốn nhập hàng 1688/Taobao và cảnh báo bẫy giá.
  - **Sang `PersonalOpsHub`:** Đẩy bản tin tóm tắt vĩ mô cá nhân hóa (Macro Executive Digest) và cảnh báo ngành nghề thay thế bởi AI theo danh sách theo dõi của người dùng.

---

## Section 3: Hệ thống Màn hình Master Data bắt buộc

### 3.1. Chuẩn kiến trúc UI cho toàn bộ Hệ thống Master Data (100% Pure React SPA)
- **Điều hướng chính (Enterprise Sidebar Navigation):** Bổ sung thanh Sidebar bên trái có thể thu/mở, chia 4 nhóm nghiệp vụ rõ ràng (**Bản đồ & Vận hành Live**, **Danh mục Master Data (14 bảng)**, **Trung tâm Mô phỏng & Tuân thủ**, **Báo cáo BI & Quản trị SaaS**), tích hợp ô lọc nhanh tên màn hình.
- **Thành phần dùng chung `<MasterDataGrid />` (React 18):**
  - Đọc metadata cột 1:1 từ schema API, **tuyệt đối không tạo stub 3–4 cột chung chung**.
  - **CRUD thật xuống DB** (`PostgreSQL Neon` / `SQLite`): Modal/Drawer Thêm mới, Chỉnh sửa, Xem chi tiết, Lưu trữ mềm / Vô hiệu hóa (`Soft Delete`), kiểm tra ràng buộc phía Client + Server (FluentValidation/DataAnnotations) và hiển thị Toast thông báo rõ ràng.
  - **Tìm kiếm + Lọc đa chiều + Phân trang bắt buộc**: chọn kích thước trang **`15 / 25 / 50` dòng/trang**, thanh trạng thái hiển thị chuẩn **`Trang X / Y · Tổng N bản ghi`**.
  - **Thanh công cụ Xuất File ngay trên từng màn hình Master:** nút **`Xuất Excel (.xlsx)`** (ClosedXML, auto-fit cột, format tiền/số VN) và nút **`In / Tải PDF`** (PdfSharpCore, font `DejaVu Sans` trên Linux Docker) lọc đúng theo điều kiện tìm kiếm/lọc hiện tại, **song song với** 2 nút Export tổng hợp trên Topbar trang chủ.

### 3.2. Danh sách 14 Màn hình Master Data đầy đủ (Hiện có nâng cấp + Bổ sung mới)

| STT | Tên Màn hình Master (Sidebar) | Bảng DB chính & Trạng thái hiện tại | Danh sách Cột 1:1 bắt buộc & Khóa ngoại (FK) | Nghiệp vụ CRUD & Quy tắc |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Master Địa bàn Hành chính & Hub Kinh tế** | `GeoNodes` + kết nối `AdminAtlas` (*Hiện có: chỉ đọc*) | `Id`, `Code` (Unique), `Name`, `NameEn`, `Level` (`-1..4`), `ParentCode` (FK self `GeoNodes.Code`), `Lat`, `Lng`, `ZoomMin`, `ZoomMax`, `Population`, `AreaKm2`, `CurrencyCode`, `Summary`, `IsActive`, `PortCode` (UN/LOCODE), `IndustrialZoneCount`, `UpdatedAtUtc` | CRUD đầy đủ; ngăn xóa node đang có con hoặc đang gắn `SectorFlowEdge`; sync/import bổ sung từ `AdminAtlas`; phân trang 15/25/50. |
| 2 | **Master Nhóm ngành & Phân ngành (ISIC/GICS)** | `Sectors` (9) & `SubIndustries` (45) (*Hiện có: chỉ đọc*) | **Sectors:** `Code` (PK), `Name`, `ColorHex`, `IconKey`, `Description`, `IsServiceDriver`, `ElasticityWeightDefault`, `IsActive`. **SubIndustries:** `Code` (PK), `SectorCode` (FK → `Sectors.Code`), `Name`, `IsicCode`, `Description`, `CapitalIntensity`, `PolicySensitivity`, `AutomationRiskPct`, `MaturityStage`, `AvgMarginPct`, `EntryBarrier`, `CbamCovered` (bool) | CRUD 2 tab hoặc Master-Detail; kiểm tra tổng `ElasticityWeightDefault` của các ngành driver = `1.00`; phân trang 15/25/50. |
| 3 | **Master Sản phẩm Chiến lược & Mã HS** | `EconomicProducts` (92) (*Hiện có: chỉ xem, không CRUD, không phân trang*) | `Id`, `Code` (Unique), `NameVi`, `NameEn`, `HsCode` (6–8 số chuẩn WCO), `SectorCode` (FK → `Sectors`), `SubIndustryCode` (FK → `SubIndustries`), `EraTag`, `PrimaryRegions`, `ExportHub`, `ImportHub`, `MarketSizeUsdBn`, `GrossMarginPct`, `Cagr2026To2036Pct`, `ReplacesProduct`, `NextGenReplacement`, `ValueChainSummary`, `ActionableOpportunityVi`, `InvestmentVerdict`, `EvidenceUrl`, `SummaryVi`, `CarbonIntensityTco2PerTon`, `Status` | CRUD đầy đủ; validate `HsCode` đúng định dạng `XXXX.XX`; tra cứu nhanh liên kết với bảng Thuế quan & CBAM; phân trang 15/25/50. |
| 4 | **Master Biểu thuế FTA & Nghĩa vụ EU CBAM 2026** *(MỚI)* | `TariffCbamSchedules` *(Chưa có)* | `Id`, `HsCodePrefix`, `OriginGeoCode` (FK → `GeoNodes`), `DestinationGeoCode` (FK → `GeoNodes`), `TradeAgreement` (`EVFTA` / `CPTPP` / `RCEP` / `UKVFTA` / `MFN` / `US_RECIPROCAL`), `BaseMfnRatePct`, `PreferentialRatePct`, `RequiredRvcPct` (hàm lượng giá trị khu vực), `CoFormType` (`EUR.1` / `Form D` / `CPTPP`), `IsCbamSubject` (bool), `EuEtsBenchmarkEurPerTon`, `DefaultEmbeddedEmissionTco2`, `EffectiveFrom`, `EffectiveTo`, `LegalSourceUrl` | CRUD đầy đủ + Import Excel biểu thuế BTC/WTO; validate `EffectiveFrom < EffectiveTo`; tính trước thuế suất ròng và phí CBAM 2026 theo từng mã HS. |
| 5 | **Master Hành lang Dòng vốn & Điểm nghẽn Tuyến** *(NÂNG CẤP + MỚI)* | `SectorFlowEdges` + `CorridorCheckpoints` *(Mới phần Checkpoint)* | **SectorFlowEdges:** `Id`, `Year`, `ScenarioCode` (FK), `SectorCode` (FK), `SubIndustryCode` (FK), `SourceGeoCode` (FK), `TargetGeoCode` (FK), `FlowCategory` (`FDI_CAPITAL` / `TRADE_GOODS` / `TRANSPORT_LOGISTICS` / `TECH_AI` / `INFRASTRUCTURE`), `TransportMode` (`SEA` / `AIR` / `RAIL` / `ROAD` / `DIGITAL`), `ChokepointCode` (FK → `CorridorCheckpoints`), `FlowIntensity`, `VolumeBillionUsd`, `GrowthRatePct`, `AvgTransitDays`, `FreightCostUsdPerTeu`, `DirectionLabel`, `Narrative`, `VintageId` (FK). **CorridorCheckpoints:** `Code` (PK: `MALACCA`, `SUEZ`, `PANAMA`, `HORMUZ`, `CAIMEP`), `Name`, `Lat`, `Lng`, `RiskLevel` (`Low..Critical`), `DelayDaysEst`, `WarRiskSurchargePct` | CRUD + chỉnh sửa hàng loạt; ngăn trùng cạnh cùng khóa nghiệp vụ; tự động đồng bộ tọa độ từ `GeoNodes`; nút mô phỏng tắc nghẽn ngay trên dòng. |
| 6 | **Master Giả định Kịch bản & Chỉ số Chuỗi năm** *(MỚI + SỬA LỖI)* | `ForecastScenarios` & `SectorAnnualMetrics` *(Sửa lỗi thiếu ScenarioCode)* | **ForecastScenarios:** `Code` (PK), `Name`, `ScenarioType` (`baseline` / `optimistic` / `stress` / `custom`), `TenantId` (nullable = System), `OilBrentUsd`, `FedFundsRatePct`, `VnPolicyRatePct`, `UsdVndTarget`, `EuEtsCarbonEur`, `UsTariffShockPct`, `PublicInvestGrowthPct`, `HwAlpha`, `HwBeta`, `HwPhi`, `WorkflowStatus`, `ApprovedBy`, `ApprovedAtUtc`. **SectorAnnualMetrics:** bổ sung `ScenarioCode` (FK), `VintageId` (FK), unique index mới `(GeoCode, SectorCode, Year, ScenarioCode)` | CRUD kịch bản riêng từng Tenant hoặc Toàn hệ thống; khóa (`ApprovedLocked`) không cho sửa trực tiếp mà phải nhân bản (Clone) sang phiên bản mới. |
| 7 | **Master Chỉ số Phân ngành & Đánh giá Chính sách** | `SubIndustryMetrics` (*Hiện có: chỉ đọc*) | `Id`, `GeoCode` (FK), `SubIndustryCode` (FK), `Year`, `ScenarioCode` (FK), `GrowthRatePct`, `SharePct`, `InvestmentScore`, `GlobalTrajectoryScore`, `PolicySupportScore`, `LocalMaturityNote`, `CrowdingOutRisk`, `Recommendation`, `Rationale`, `UpdatedBy`, `UpdatedAtUtc` | CRUD + Kiểm tra tổng `SharePct` theo nhóm ngành/địa bàn không vượt `100.5%`; tách biệt điểm toàn cầu và khung pháp lý nội địa. |
| 8 | **Master Quy luật Chuyển dịch Ngành & Chu kỳ** | `IndustryTransitions` + `CountryLifecycleProfiles` *(Chuyển từ `Profiles.cs` vào DB)* | `Id`, `GeoCode` (FK), `FromYear`, `ToYear`, `FromSectorCode` (FK), `FromSubIndustryCode` (FK), `FromIndustryName`, `ToSectorCode` (FK), `ToSubIndustryCode` (FK), `ToIndustryName`, `SubstitutionType`, `CapitalShiftPct`, `WorkforceShiftPct`, `Mechanism`, `EvidenceTitle`, `EvidenceUrl`, `FutureActionAdvice`, `ModernAnalog`, `ApprovalStatus` | CRUD đầy đủ thay thế cấu hình tĩnh trong code C# (`Profiles.cs`); bắt buộc có `EvidenceUrl` HTTPS hợp lệ khi xuất bản. |
| 9 | **Master Kho Tri thức, Từ khóa & Tín hiệu Mới nổi** *(HỒI SINH BẢNG MỒ CÔI)* | `EconomicKnowledgeDocs` + `ExtractedKeywords` + `EmergingIndustrySignals` | **Docs:** `Id`, `Title`, `DomainPillar`, `Era`, `YearRange`, `Year`, `GeoCode` (FK), `SectorCode` (FK), `FullNarrative`, `DemandDrivers`, `CapitalFlowMechanism`, `PolicyContext`, `GlobalTrendSummary`, `AffectedSubIndustries`, `EmergingOpportunities`, `EvidenceSource`, `EvidenceUrl`, `ReviewStatus`, `ReviewedBy`. **ExtractedKeywords:** `Id`, `Keyword`, `GeoCode`, `Year`, `Frequency`, `GrowthMomentumPct`, `SentimentScore`, `LinkedSubIndustryCode` (FK), `SourceDocId` (FK). **Signals:** `Id`, `Name`, `ParentSectorCode`, `GeoCode`, `DetectedYear`, `MaturityStage`, `TenYearCagrPct`, `ConfidenceScore`, `VerificationStatus` | Kích hoạt lại quy trình trích xuất & chấm điểm từ khóa thật từ 84+ hồ sơ; cho phép duyệt/từ chối tín hiệu mới nổi thay vì gán cứng `13.8%` / `86.0`. |
| 10 | **Master Cột mốc Lịch sử & Sự kiện Vĩ mô** | `HistoricalMacroEvents` (*Hiện có: chỉ đọc*) | `Id`, `Year`, `Era`, `GeoCode` (FK), `SectorCode` (FK), `Title`, `ImpactOnServices`, `Severity` (`1..5`), `Category` (`Crisis` / `TechBreakthrough` / `TradePact` / `Policy`), `SourceUrl` | CRUD đầy đủ; hỗ trợ năm âm TCN (`-3000`); tự động đồng bộ marker lên `TimelineScrubber`. |
| 11 | **Master Nguồn Dữ liệu Vĩ mô & Phiên bản Phát hành** *(MỚI)* | `MacroDataSources`, `DataVintageReleases`, `ScanJobLogs` | **MacroDataSources:** `Code` (PK: `WB_GDP`, `WB_TRADE`, `UN_COMTRADE`, `GSO_VN`, `CUSTOMS_VN`, `SBV_FX`, `AIS_MARITIME`), `Name`, `BaseEndpoint`, `IndicatorsJson`, `CronSchedule`, `TimeoutSec`, `OutlierZThreshold`, `IsEnabled`. **DataVintageReleases:** `Id`, `SourceCode` (FK), `VintageLabel`, `WorkflowStatus`, `QuarantinedCount`, `PublishedBy`, `PublishedAtUtc`. **ScanJobLogs:** gắn thêm `SourceCode` (FK), `VintageId` (FK) | Bật/tắt nguồn quét, cấu hình bộ chỉ số World Bank/UN Comtrade/GSO, xem hàng đợi `Quarantined` để xử lý ngoại lệ và nút `Rollback Vintage`. |
| 12 | **Master Doanh nghiệp (Tenants) & Danh mục Phơi nhiễm** *(MỚI)* | `TenantOrganizations`, `EnterprisePortfolios`, `PortfolioExposureItems` | **TenantOrganizations:** `Id`, `TaxCode` (MST VN 10/13 số), `CompanyName`, `IndustrySectorCode` (FK), `PrimaryGeoCode` (FK), `PlanCode` (FK), `Status`. **EnterprisePortfolios:** `Id`, `TenantId` (FK), `Name`, `BaseCurrency`, `AnnualRevenueUsdM`, `ExportRatioPct`, `CreatedBy`. **PortfolioExposureItems:** `Id`, `PortfolioId` (FK), `ProductCode` (FK), `HsCode`, `OriginGeoCode` (FK), `DestGeoCode` (FK), `AnnualVolumeUsdM`, `GrossMarginBaselinePct`, `FxCurrency`, `HedgingRatioPct` | CRUD 3 tầng (Doanh nghiệp → Danh mục → Dòng hàng/Tuyến xuất nhập khẩu); import danh mục SKU/HS từ Excel để chạy Stress Test P&L. |
| 13 | **Master Quy tắc Cảnh báo Rủi ro & Chính sách SLA** *(MỚI)* | `MacroAlertRules`, `MacroRiskAlerts`, `SlaPolicies` | **MacroAlertRules:** `Id`, `TenantId` (FK nullable), `RuleName`, `MetricType` (`FX_VOLATILITY` / `FREIGHT_SPIKE` / `TARIFF_CHANGE` / `CBAM_EUR` / `SECTOR_DROP`), `ConditionOperator` (`GT`/`LT`/`PCT_CHANGE_7D`), `ThresholdValue`, `Severity` (`Low`/`Medium`/`High`/`Critical`), `ChannelMask` (`SignalR|Email|Webhook`), `SlaPolicyId` (FK). **SlaPolicies:** `Id`, `Severity`, `AcknowledgeMinutes`, `ResolveMinutes`, `EscalateToRole` | CRUD quy tắc cảnh báo theo ngưỡng tùy biến; danh sách cảnh báo đang mở có bộ đếm ngược SLA (`SLA Countdown`) và thao tác Nhận/Leo thang/Đóng. |
| 14 | **Master Người dùng, RBAC, Gói Cước SaaS & Nhật ký Kiểm toán** *(MỚI)* | `AppUsers`, `AppRoles`, `SubscriptionPlans`, `TenantSubscriptions`, `AuditLogs` | **AppUsers:** `Id`, `TenantId` (FK), `Email` (Unique), `FullName`, `RoleCode` (FK), `IsActive`, `LastLoginUtc`. **SubscriptionPlans:** `Code` (PK), `Name`, `MonthlyPriceVnd`, `AnnualPriceVnd`, `ApiQuotaPerMonth`, `ExportQuotaPerMonth`, `MaxPortfolios`, `SupportSlaHours`. **TenantSubscriptions:** `Id`, `TenantId` (FK), `PlanCode` (FK), `Status`, `StartDate`, `NextBillingDate`, `ExternalInvoiceCode` (`QinvoiceLite` TT78). **AuditLogs:** `Id`, `TenantId`, `ActorEmail`, `ActorRole`, `Action`, `EntityName`, `EntityId`, `BeforeJson`, `AfterJson`, `IpAddress`, `TimestampUtc` | CRUD User/Role/Plan; cấp & thu hồi API Key cho Tenant; riêng `AuditLogs` là bảng chỉ đọc/tìm kiếm bất biến (Immutable, cấm Sửa/Xóa), xuất Excel/PDF kiểm toán. |

---

## Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI

Mọi báo cáo dưới đây được dựng **100% bằng React SPA + SVG/Canvas chart**, hỗ trợ lọc động theo `(Khoảng thời gian, Kịch bản, Địa bàn, Ngành, Tenant)`, click để **Drill-down** thẳng về dòng dữ liệu chi tiết hoặc vị trí trên bản đồ, và có nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên đầu trang báo cáo.

### 4.1. Bảng tổng hợp 9 Báo cáo Quản trị, Vận hành & Doanh thu BI

| STT | Tên Báo cáo BI | Đối tượng sử dụng | Biểu đồ & Drill-down | Chỉ số KPI & Công thức chuẩn xác |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Báo cáo Ma trận Sức khỏe Vĩ mô & Chu kỳ Ngành** | Lãnh đạo, Kinh tế trưởng | Heatmap 46 QG × 9 ngành; Sankey chuyển đổi vốn; Drill-down xuống 63 tỉnh & 10.051 xã VN | - `ServiceHealthScore` = `0.65 × Σ(w_i × EffectiveSectorHealth_i) + 0.35 × ServiceIndexNorm` (với `Σw_i = 1.00`)<br>- `StructuralConversionRate (%)` = `CapitalShiftedUsdBn / TotalBaseSectorGdpUsdBn × 100`<br>- `SectorHHI (Chỉ số tập trung ngành)` = `Σ(SharePct_i²)` (`HHI > 2500` cảnh báo phụ thuộc đơn ngành). |
| 2 | **Báo cáo Rủi ro Hành lang Thương mại & Điểm nghẽn Vận tải** | Giám đốc Chuỗi cung ứng, Logistics 3PL | Bản đồ nhiệt tắc nghẽn eo biển/cảng; Biểu đồ Waterfall phụ phí vận tải; Drill-down từng `SectorFlowEdge` | - `CorridorDisruptionIndex (0–100)` = `0.4×(DelayDays/BaseTransitDays×100) + 0.4×(FreightSpikePct) + 0.2×ChokepointRiskWeight`<br>- `InventoryCarryingExtraUsd` = `(DailyVolumeUsd × ExtraDelayDays) × (WACC / 365)`<br>- `NetRerouteSavingUsd` = `DelayPenaltyAvoidedUsd - ExtraBunkerCostUsd`. |
| 3 | **Báo cáo Tác động Thuế quan FTA & Thuế Carbon EU CBAM 2026** | Giám đốc Xuất nhập khẩu, ESG | Bar chart so sánh Thuế MFN vs FTA; Bảng xếp hạng sản phẩm nhạy cảm CBAM; Drill-down mã HS | - `EffectiveTariffPct` = `IsRvcMet ? PreferentialFtaRatePct : BaseMfnRatePct`<br>- `CbamLiabilityEur` = `ExportTons × max(0, ProductEmbeddedEmission_tCO2 - EuBenchmark_tCO2) × EuEtsPriceEur - DomesticCarbonTaxPaidEur`<br>- `FtaUtilizationGapUsd` = `ExportValue × (BaseMfnRatePct - FtaRatePct) × (1 - CoObtainedRatio)`. |
| 4 | **Báo cáo Kiểm chứng Độ chính xác Dự báo (Forecast Backtesting & Drift)** | Kinh tế trưởng, Data Scientist | Fan chart Thực tế vs P10/P50/P90 quá khứ; Biểu đồ trôi sai số theo chân trời `h=1..10`; Drill-down từng `(Geo, Sector)` | - `MAPE (%)` = `(100 / n) × Σ |Actual_t - P50_t| / |Actual_t|`<br>- `RMSE` = `sqrt((1/n) × Σ(Actual_t - P50_t)²)`<br>- `P10_P90_CoveragePct` = `Count(P10_t <= Actual_t <= P90_t) / n × 100` (Chuẩn mục tiêu `>= 78%`). |
| 5 | **Báo cáo Phơi nhiễm Danh mục Doanh nghiệp & Stress Test P&L** | CFO, CRO, Nhà đầu tư | Tornado chart độ nhạy EBITDA; Ma trận kịch bản Baseline vs Stress vs Optimistic; Drill-down SKU/HS | - `LandedCostShockPct` = `ΔTariffPct + ΔFreightSharePct + ΔCbamCostPct + ΔFxPassThroughPct`<br>- `StressedGrossMarginPct` = `(UnitPrice_Local - UnitCost_Landed_Stressed) / UnitPrice_Local × 100`<br>- `PortfolioEbitdaAtRiskUsd` = `Σ_i [Volume_i × (MarginBaseline_i - MarginStressed_i) × (1 - HedgingRatio_i)]`. |
| 6 | **Báo cáo Phễu Từ khóa Động lượng & Ngành Mới nổi** | Bộ phận Chiến lược, R&D | Bubble chart (`Frequency` × `Momentum%` × `Confidence`); Timeline từ khóa theo trụ cột; Drill-down hồ sơ toàn văn | - `KeywordMomentumPct` = `((Freq_CurrentWindow - Freq_PrevWindow) / max(1, Freq_PrevWindow)) × 100`<br>- `WeightedSentiment (-100..+100)` = `Σ(Sentiment_d × SourceAuthorityWeight_d) / ΣSourceAuthorityWeight_d`<br>- `SignalConversionRatio (%)` = `ApprovedSignals / TotalDetectedSignals × 100`. |
| 7 | **Báo cáo Vận hành Dữ liệu & Kiểm soát SLA (`Data Ops SLA`)** | Data Ops Lead, Quản trị Hệ thống | Stacked bar trạng thái phiên quét (`Success` / `PartialFallback` / `Quarantined`); Biểu đồ MTTR; Drill-down `Quarantined` | - `DataFreshnessSlaPct` = `Count(UpdatedWithinMaxAgeSources) / TotalEnabledSources × 100`<br>- `QuarantineRatePct` = `QuarantinedRecords / TotalStagedRecords × 100`<br>- `AlertMttrMinutes` = `Avg(ResolvedAtUtc - TriggeredAtUtc)`. |
| 8 | **Báo cáo Doanh thu SaaS, Tiêu thụ Hạn mức & Công nợ Thuê bao** | CEO, Bộ phận Kinh doanh SaaS | Combo chart MRR/ARR & Net Retention; Bảng theo dõi Quota API/Export theo Tenant; Drill-down Hóa đơn TT78 | - `MRR (Monthly Recurring Revenue)` = `Σ(ActiveMonthlyPlanVnd) + Σ(AnnualPlanVnd / 12)`<br>- `ARR` = `MRR × 12`<br>- `NRR (%)` = `(StartingMRR + ExpansionMRR - ContractionMRR - ChurnedMRR) / StartingMRR × 100`<br>- `ApiQuotaUtilizationPct` = `CallsThisCycle / PlanMonthlyQuota × 100`. |
| 9 | **Báo cáo Kiểm toán, Truy cập & Phân tách Nghĩa vụ (Audit & SoD)** | Kiểm toán nội bộ, Pháp chế | Timeline nhật ký thao tác nhạy cảm; Bảng vi phạm SoD / Truy cập trái vùng Tenant; Drill-down diff JSON | - `SodViolationCount` = `Count(PublishedVintage where CreatorUserId == ApproverUserId)` (Bắt buộc = `0`)<br>- `CriticalAlertSlaBreachPct` = `Count(Alerts with EscalatedAt != null) / TotalCriticalAlerts × 100`. |

---

## Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026

### 5.1. Ma trận Quyền hạn 6 Vai trò (RBAC Matrix) & Phân tách Nghĩa vụ (SoD)

| Vai trò (`RoleCode`) | Scope dữ liệu | Master Data CRUD | Nạp API / Đọc hiểu Văn bản | Phê duyệt Kịch bản / Phát hành Vintage | Danh mục DN & Stress Test | Đóng Cảnh báo Rủi ro | Quản trị Tenant / Billing / RBAC | Xuất Excel / PDF |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`TenantViewer`** | Chỉ dữ liệu Published + Tenant của mình | Xem | Không | Không | Xem | Không | Không | Có (trừ Audit) |
| **`EnterpriseAnalyst`** | Tenant của mình + Toàn cầu Published | Đề xuất sửa Portfolio & Hàng hóa nội bộ | Nạp tài liệu nội bộ (`Draft`) | Gửi yêu cầu duyệt | Full CRUD Portfolio & Chạy Stress Test | Nhận xử lý & Đề xuất phương án | Không | Có (theo Quota gói) |
| **`MacroEconomist`** | Toàn hệ thống (Dữ liệu vĩ mô) | Full CRUD Danh mục Ngành, Sản phẩm, Thuế/CBAM, Tri thức | Kích hoạt Quét & Xử lý `Quarantined` | Trình duyệt (`SubmitForReview`) | Xem (ẩn danh hóa) | Đề xuất xử lý cảnh báo vĩ mô | Không | Có (Full) |
| **`ChiefEconomist`** | Toàn hệ thống | Full CRUD + Khóa dữ liệu gốc | Không tự quét (SoD) | **Phê duyệt / Từ chối / Rollback Vintage & Khóa Kịch bản** | Xem báo cáo tổng hợp | Xem | Không | Có (Full) |
| **`RiskComplianceOfficer`** | Toàn hệ thống + Nhật ký Audit | Xem Master Thuế/CBAM & SLA | Không | Phê duyệt quy tắc SLA & Ngưỡng cảnh báo | Xem vi phạm rủi ro | **Xác nhận Đóng / Miễn trừ Cảnh báo Critical** | Xem `AuditLogs` (chỉ đọc) | Có (gồm Audit & CBAM) |
| **`PlatformSuperAdmin`** | Toàn hệ thống SaaS | Cấu hình Nguồn dữ liệu & Hệ thống | Cấu hình Cron/API Keys | Không phê duyệt nội dung kinh tế (SoD) | Không truy cập dữ liệu riêng tư Tenant nếu chưa ủy quyền | Cấu hình kênh Webhook/Email | **Full CRUD User, Role, Plan, Subscription, Handoff TT78** | Có (System & Revenue BI) |

**Nguyên tắc Phân tách Nghĩa vụ (Segregation of Duties — SoD) bắt buộc ở mức API Middleware & Service:**
1. Người tạo hoặc hiệu chỉnh `DataVintageRelease` / `ForecastScenarioRun` (`CreatedByUserId` / `LastEditedByUserId`) **bị chặn HTTP `403 Forbidden`** nếu gọi endpoint phê duyệt (`Approve` / `Lock`) cho chính phiên bản đó.
2. Chỉ `ChiefEconomist` có quyền `Publish` hoặc `Rollback`; `PlatformSuperAdmin` không được sửa số liệu kinh tế đã xuất bản để tránh thao túng dữ liệu.

### 5.2. Danh sách 10 Quy tắc Tự động hóa & Escalation (Automation Rules)

1. **`AUTO_WB_COMTRADE_SYNC` (Mỗi 6h):** Quét đa chỉ số World Bank (`NY.GDP.MKTP.KD.ZG`, `NE.TRD.GNFS.ZS`, `BX.KLT.DINV.WD.GD.ZS`, `FP.CPI.TOTL.ZG`) + UN Comtrade + GSO VN; đưa vào `StagingIngestBatch`; chỉ kích hoạt `Recompute` trên kịch bản `baseline` khi mẻ vượt qua kiểm tra `Z-score <= 3.0`.
2. **`AUTO_OUTLIER_QUARANTINE` (Tức thời khi nạp):** Nếu bất kỳ chỉ số tăng trưởng ngành lệch `> 3σ` hoặc tổng tỷ trọng ngành tại 1 địa bàn ngoài `[99.5%, 100.5%]`, tự động chuyển `Quarantined` và gửi thông báo SignalR tới `MacroEconomist`.
3. **`AUTO_SCENARIO_ISOLATION` (Khi chạy dự báo):** Mọi lần chạy kịch bản (`baseline` / `optimistic` / `stress` / `custom`) ghi tách biệt theo `(GeoCode, SectorCode, Year, ScenarioCode)` + lưu ảnh chụp `ForecastModelRun`, chấm dứt hoàn toàn việc ghi đè dữ liệu.
4. **`AUTO_SIGNALR_FX_SHOCK` (Mỗi 60s trong `RealtimeMacroFeedService`):** Khi tỷ giá USD/VND hoặc USD/JPY, USD/CNY biến động `>= 1.5%` trong 24h hoặc BTC/ETH biến động `>= 8%`, tự động phát sự kiện `ReceiveMacroShockAlert` và tạo bản ghi `MacroRiskAlerts` cho các Portfolio có `HedgingRatioPct < 50%`.
5. **`AUTO_CORRIDOR_CHOKEPOINT_PROPAGATION` (Event-driven):** Khi `CorridorCheckpoints.RiskLevel` chuyển lên `High` hoặc `Critical` (ví dụ Biển Đỏ/Suez tăng ngày chờ), hệ thống tự động tính lại `AvgTransitDays` & `FreightCostUsdPerTeu` cho mọi `SectorFlowEdge` đi qua điểm nghẽn đó và tính lại P&L Stress Test cho các `EnterprisePortfolios` liên quan.
6. **`AUTO_CBAM_THRESHOLD_CHECK` (Hàng ngày 01:00 UTC):** Đối chiếu danh mục `PortfolioExposureItems` có `DestGeoCode` thuộc EU (`DE`, `FR`, `NL`, `IT`, `ES`, `PL`...) và `IsCbamSubject = true`; nếu giá EU ETS vượt ngưỡng €75/tCO2 hoặc thiếu chứng từ phát thải thực tế, sinh cảnh báo tuân thủ CBAM.
7. **`AUTO_SLA_ESCALATION_WATCHER` (Mỗi 5 phút):** Quét bảng `MacroRiskAlerts` có trạng thái `Triggered` quá `AcknowledgeMinutes` (mặc định 120 phút cho `Critical`, 1440 phút cho `High`) → tự động chuyển trạng thái `Escalated`, gán cho `RiskComplianceOfficer` và ghi dấu `EscalatedAtUtc`.
8. **`AUTO_KEYWORD_NLP_PIPELINE` (Khi duyệt `EconomicKnowledgeDoc`):** Khi một hồ sơ tri thức chuyển sang `Published`, tự động tách thuật ngữ kinh tế chuẩn hóa, cập nhật tần suất & động lượng vào bảng `ExtractedKeywords` (hồi sinh bảng đang bỏ trống) và liên kết `LinkedSubIndustryCode`.
9. **`AUTO_SAAS_QUOTA_METERING` (Mỗi request API / Export):** Tăng bộ đếm `TenantUsageCounters` theo tháng; chạm `80%` gửi cảnh báo nâng cấp gói; chạm `100%` trả `429 Too Many Requests` kèm header `X-Quota-Reset` cho API mở rộng (không chặn trang chủ sức khỏe `/api/v1/health`).
10. **`AUTO_MONTHLY_BILLING_TT78_HANDOFF` (Ngày 01 hàng tháng 02:00 UTC+7):** Tạo `BillingStatement` cho mọi `TenantSubscription` ở trạng thái `Active`; nếu khách hàng có Mã số thuế VN hợp lệ, đẩy payload hóa đơn sang `QinvoiceLite` để phát hành XML TT78 2.1.0 + ký số XAdES-BES + truyền nhận Hilo CQT; quá hạn thanh toán 7 ngày tự động chuyển `Suspended`.

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Bảo vệ Dữ liệu Cá nhân & Luật Dữ liệu (NĐ 13/2023/NĐ-CP & Luật Dữ liệu 2024/2025):**
   - Cách ly tuyệt đối dữ liệu danh mục xuất nhập khẩu/doanh thu của từng doanh nghiệp bằng `TenantId` filter ở tầng EF Core (`HasQueryFilter`).
   - Mã hóa secret/API key của Tenant (nếu lưu webhook/ERP connector) bằng ASP.NET Core Data Protection / AES-256-GCM; tuyệt đối không lộ `MAPTILER_API_KEY`, `CONNECTION_STRING`, `RENDER_API_KEY`, mật khẩu ra log, phản hồi API hay UI.
   - Bảng `AuditLogs` bất biến lưu vết tối thiểu 24 tháng mọi hành vi xuất dữ liệu hàng loạt, thay đổi tham số dự báo, và truy cập dữ liệu doanh nghiệp.
2. **Hóa đơn Điện tử B2B SaaS chuẩn Thông tư 78/2021/TT-BTC & NĐ 123/2020/NĐ-CP:**
   - Doanh thu thuê bao SaaS thu từ doanh nghiệp Việt Nam bắt buộc lập hóa đơn điện tử có mã CQT; thay vì tự xây lại bộ ký XAdES-BES ở app này, `MacroFlowAtlas` tích hợp chuẩn qua `QinvoiceLite` (lưu `ExternalInvoiceCode`, `LookupCode`, `SignedAtUtc`, `CqtStatus`), bảo đảm `<TgTTTBChu>` đọc số tiền thành chữ tiếng Việt chính xác và đối soát 1:1 với Báo cáo MRR/ARR.
3. **Tuân thủ Thương mại Quốc tế 2026 (EU CBAM & Quy tắc Xuất xứ FTA):**
   - Cung cấp bộ tính phí biên giới carbon EU CBAM 2026 (bắt buộc mua chứng chỉ CBAM từ năm 2026 cho thép, nhôm, xi măng, phân bón, điện, hydro) và kiểm tra ngưỡng RVC cho các FTA Việt Nam (EVFTA, CPTPP, RCEP, UKVFTA) nhằm giúp doanh nghiệp xuất khẩu VN tránh rủi ro bị truy thu thuế hoặc điều tra lẩn tránh xuất xứ.
4. **An toàn Kỹ thuật, Thương hiệu & Vận hành Render Free 512MB:**
   - **Thương hiệu sạch 100%:** Gỡ bỏ URL portal ngoài cứng trong `App.jsx` (`minisso.onrender.com/portal`) và CORS allowlist cố định không qua cấu hình; kiểm tra sạch sẽ toàn bộ UI, tiêu đề, PDF và Excel để không lẫn tên tổ chức/nền tảng nội bộ cũ ngoài thương hiệu chính thức `MacroFlow Atlas`.
   - **Chống OOM khi xuất PDF:** Thay thế `QuestPDF` (native SkiaSharp) bằng thuần managed C# **`PdfSharpCore`** (`0 MB` native memory overhead), sử dụng font Unicode `DejaVu Sans` trên Linux Docker (`libfontconfig1`, `fonts-dejavu-core`) và cấu hình `Dockerfile` chuẩn: `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
   - **An toàn Schema DB:** Loại bỏ dần `EnsureCreatedAsync()` + SQL vá tay SQLite trong `DbUtil.cs`, chuyển sang **EF Core Migrations** chính thức hỗ trợ song song Neon PostgreSQL và SQLite.

---

## Section 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / Wave 2 / Wave 3)

### 6.1. Delta Lược đồ Cơ sở dữ liệu (DB Schema Delta)

#### A. Bổ sung / Sửa đổi trên bảng hiện hữu (`ALTER TABLE` via EF Core Migrations)
1. **`SectorAnnualMetrics`:** Thêm `ScenarioCode` (`varchar(32)`, default `'baseline'`), `VintageId` (`int?` FK → `DataVintageReleases`), `UpdatedAtUtc`. Thay đổi Unique Index từ `(GeoCode, SectorCode, Year)` thành `(GeoCode, SectorCode, Year, ScenarioCode)` để **sửa dứt điểm lỗi ghi đè kịch bản**.
2. **`SubIndustryMetrics`:** Thêm `ScenarioCode` (`varchar(32)`), `VintageId` (`int?`), `UpdatedBy`, `UpdatedAtUtc`; cập nhật Unique Index `(GeoCode, SubIndustryCode, Year, ScenarioCode)`.
3. **`SectorFlowEdges`:** Thêm `ScenarioCode`, `FlowCategory`, `TransportMode`, `ChokepointCode` (FK nullable), `AvgTransitDays`, `FreightCostUsdPerTeu`, `VintageId`, `Status`.
4. **`GeoNodes`:** Thêm `IsActive`, `PortUnLocode`, `IndustrialZoneCount`, `UpdatedAtUtc`.
5. **`Sectors` & `SubIndustries`:** Thêm `ElasticityWeightDefault`, `IsActive` (`Sectors`); thêm `IsicCode`, `CbamCovered`, `IsActive` (`SubIndustries`).
6. **`EconomicProducts`:** Thêm `CarbonIntensityTco2PerTon`, `Status`, `UpdatedAtUtc`.
7. **`EconomicKnowledgeDocs`, `IndustryTransitions`, `EmergingIndustrySignals`:** Thêm `ReviewStatus` (`Draft`/`Approved`/`Rejected`), `ReviewedBy`, `ReviewedAtUtc`, `IsActive`.
8. **`ScanJobLogs`:** Thêm `SourceCode` (FK → `MacroDataSources`), `VintageId` (FK nullable → `DataVintageReleases`), `QuarantinedCount`.
9. **`ExtractedKeywords`:** Giữ nguyên cấu trúc và bổ sung FK thực tới `EconomicKnowledgeDocs.Id` (`OnDelete Cascade`) + `SubIndustries.Code`, nạp dữ liệu từ NLP pipeline.

#### B. Bảng mới cần tạo (New Tables)
- **Wave 1 (Quản trị & Master Core):** `TenantOrganizations`, `AppUsers`, `AppRoles`, `AuditLogs`, `MacroDataSources`, `DataVintageReleases`, `StagingAnomalyItems`, `ForecastScenarios`, `ForecastModelRuns`.
- **Wave 2 (Nghiệp vụ Thương mại VN 2026 & Rủi ro):** `TariffCbamSchedules`, `CorridorCheckpoints`, `CountryLifecycleProfiles` (di dời từ static C# sang DB), `EnterprisePortfolios`, `PortfolioExposureItems`, `MacroAlertRules`, `MacroRiskAlerts`, `SlaPolicies`.
- **Wave 3 (SaaS Revenue & Metering):** `SubscriptionPlans`, `TenantSubscriptions`, `TenantUsageCounters`, `BillingStatements`.

---

### 6.2. Danh sách API Endpoints cần bổ sung & chuẩn hóa (`/api/v1/...`)

**Quy chuẩn chung cho mọi API danh sách:** Hỗ trợ query `?page=1&pageSize=15&q=...&sortBy=...&sortDir=desc` (giới hạn `pageSize` trong `[15, 25, 50]`), trả về `{ items, totalCount, page, pageSize, totalPages }` cùng các endpoint export theo bộ lọc `GET .../export.xlsx` và `GET .../export.pdf`.

1. **Auth, RBAC & Audit (Wave 1):**
   - `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me`
   - `GET/POST/PUT/DELETE /api/v1/masters/users`, `GET/PUT /api/v1/masters/roles`
   - `GET /api/v1/audit-logs`, `GET /api/v1/audit-logs/export.xlsx`, `GET /api/v1/audit-logs/export.pdf`
2. **Full CRUD Master Data (Wave 1 & 2 — đủ `GET paged`, `GET {id}`, `POST`, `PUT`, `DELETE` soft + `.xlsx`/`.pdf`):**
   - `/api/v1/masters/geo-nodes`
   - `/api/v1/masters/sectors` & `/api/v1/masters/subindustries`
   - `/api/v1/masters/products`
   - `/api/v1/masters/tariff-cbam` (+ `POST /api/v1/masters/tariff-cbam/simulate-landed-cost`)
   - `/api/v1/masters/flow-edges` & `/api/v1/masters/checkpoints`
   - `/api/v1/masters/subindustry-metrics` & `/api/v1/masters/annual-metrics`
   - `/api/v1/masters/transitions` & `/api/v1/masters/lifecycle-profiles`
   - `/api/v1/masters/knowledge-docs`, `/api/v1/masters/keywords`, `/api/v1/masters/emerging-signals`
   - `/api/v1/masters/historical-events`
   - `/api/v1/masters/data-sources`
3. **Workflow & Máy trạng thái (Wave 1 & 2):**
   - `GET /api/v1/vintages`, `GET /api/v1/vintages/{id}/anomalies`, `POST /api/v1/vintages/{id}/anomalies/{anomalyId}/resolve`, `POST /api/v1/vintages/{id}/submit`, `POST /api/v1/vintages/{id}/approve`, `POST /api/v1/vintages/{id}/rollback`
   - `GET/POST/PUT /api/v1/scenarios`, `POST /api/v1/scenarios/{code}/clone`, `POST /api/v1/scenarios/{code}/run`, `POST /api/v1/scenarios/{code}/lock`, `POST /api/v1/scenarios/{code}/void`
   - `POST /api/v1/corridors/simulate-disruption` (nhập `chokepointCode`, `delayDays`, `freightSpikePct`, trả về hành lang ảnh hưởng + phương án rerouting)
   - `GET/POST/PUT/DELETE /api/v1/portfolios` & `/api/v1/portfolios/{id}/items`, `POST /api/v1/portfolios/{id}/stress-test`
   - `GET/POST/PUT /api/v1/alerts/rules`, `GET /api/v1/alerts`, `POST /api/v1/alerts/{id}/ack`, `POST /api/v1/alerts/{id}/escalate`, `POST /api/v1/alerts/{id}/resolve`
4. **Báo cáo BI & Doanh thu SaaS (Wave 2 & 3):**
   - `GET /api/v1/reports/backtesting` (+ `.xlsx`/`.pdf`)
   - `GET /api/v1/reports/tariff-cbam-impact` (+ `.xlsx`/`.pdf`)
   - `GET /api/v1/reports/corridor-risk` (+ `.xlsx`/`.pdf`)
   - `GET /api/v1/reports/portfolio-stress` (+ `.xlsx`/`.pdf`)
   - `GET /api/v1/reports/keyword-momentum` (+ `.xlsx`/`.pdf`)
   - `GET /api/v1/reports/data-ops-sla` (+ `.xlsx`/`.pdf`)
   - `GET /api/v1/reports/saas-revenue` (+ `.xlsx`/`.pdf`)
   - `GET/POST/PUT /api/v1/saas/plans`, `/api/v1/saas/tenants`, `/api/v1/saas/subscriptions/{id}/generate-invoice` (kết nối `QinvoiceLite` XML TT78)

---

### 6.3. Kiến trúc Trang React SPA & Lộ trình Triển khai 3 Làn sóng (Wave 1 / 2 / 3)

**Nguyên tắc bắt buộc cho Frontend (`clientapp/src/`):** Giữ 100% Pure React SPA biên dịch ra `wwwroot/`; chuyển từ giao diện chỉ có Map + Drawer hẹp sang **Layout Enterprise Workspace**: Topbar (luôn có nút `Xuất Excel (.xlsx)`, `In / Tải PDF`, `Realtime`, `User/Tenant Switcher`) + **Left Enterprise Sidebar** (thu gọn được khi muốn xem toàn màn hình Bản đồ Windy) + **Content Router** (hiển thị Bản đồ hoặc các trang Master Data / Báo cáo BI / Workflow toàn chiều rộng `1440×900`, không tràn ngang).

#### Wave 1 — Nền tảng Bảo mật, Master CRUD chuẩn & Sửa lỗi Cốt lõi (Tuần 1–2)
- **Backend:**
  - Chuyển `DbUtil.cs` sang **EF Core Migrations** chính thức; thêm `ScenarioCode` vào `SectorAnnualMetric` và `SubIndustryMetric` để dứt điểm lỗi ghi đè kịch bản.
  - Thay `QuestPDF` bằng **`PdfSharpCore`**, cập nhật `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`) đảm bảo 0 OOM trên Render 512MB.
  - Bổ sung Auth JWT + RBAC (`6 vai trò`) + `TenantId` isolation + `AuditLogs` middleware; khóa toàn bộ các endpoint `POST` hiện có theo phân quyền.
  - Xây `StagingIngestBatch` + `DataVintageReleases` + Quarantine Z-score + Rollback; gỡ cứng `minisso.onrender.com/portal` trong `App.jsx` & `Program.cs` (đọc từ config).
- **Frontend React SPA (`clientapp/src/`):**
  - Thêm màn hình **Đăng nhập / Đổi Workspace Tenant** (`/login`).
  - Xây bộ thư viện UI dùng chung: `<EnterpriseShell />` (Topbar + Sidebar nhóm nghiệp vụ), `<MasterDataGrid />` (CRUD Modal, Search, Filter, Sort, phân trang bắt buộc **`15 / 25 / 50`**, toolbar `Xuất Excel (.xlsx)` + `In / Tải PDF`).
  - Ra mắt 8 màn hình Master CRUD đầu tiên: `GeoNodesPage`, `SectorsSubIndustriesPage`, `EconomicProductsPage`, `FlowEdgesPage`, `TransitionsPage`, `KnowledgeDocsKeywordsPage` (hồi sinh `ExtractedKeyword`), `HistoricalEventsPage`, `UsersRbacAuditPage`.
  - Bổ sung phân trang `15/25/50` và nút Excel/PDF cho `Screener` và `LifecycleMatrixModal`.

#### Wave 2 — Nghiệp vụ Thương mại VN 2026, Mô phỏng Đa kịch bản & Cảnh báo SLA (Tuần 3–5)
- **Backend:**
  - Mở rộng `WorldKnowledgeScannerService` quét đa chỉ số World Bank + UN Comtrade + tỷ giá/vận tải + tách `IndustryLifecycleService.Profiles.cs` vào bảng `CountryLifecycleProfiles` trong DB.
  - Nâng cấp `ForecastEngineService` đọc giả định động từ `ForecastScenarios` và tính Walk-Forward Backtest (`MAPE`, `RMSE`, `P10-P90 Coverage`).
  - Triển khai động cơ **Thuế quan FTA & EU CBAM 2026** (`TariffCbamService`), **Mô phỏng Điểm nghẽn & Rerouting Hành lang** (`CorridorDisruptionService`), **Phơi nhiễm Danh mục Doanh nghiệp & Stress Test P&L** (`PortfolioStressService`), và **Cảnh báo & Leo thang SLA** (`AlertEscalationHostedService` + SignalR).
- **Frontend React SPA:**
  - Ra mắt thêm 4 màn hình Master + Workflow: `TariffCbamMasterPage`, `ScenarioWorkbenchPage` (tinh chỉnh giả định + khóa duyệt SoD), `CorridorShockSimulatorPage` (tương tác bản đồ + rerouting), `EnterprisePortfolioPage` (nhập SKU/HS + Tornado P&L Stress Test), `AlertSlaCenterPage`, `DataOpsQuarantinePage`.
  - Ra mắt 6 màn hình Báo cáo BI: `MacroCycleBiPage`, `CorridorRiskReportPage`, `TariffCbamReportPage`, `ForecastBacktestReportPage`, `PortfolioStressReportPage`, `KeywordMomentumReportPage`.

#### Wave 3 — Thương mại hóa SaaS, Đo đếm Hạn mức & Tích hợp Liên ứng dụng (Tuần 6–8)
- **Backend:**
  - Triển khai `SubscriptionPlans`, `TenantSubscriptions`, `TenantUsageCounters` (middleware đếm quota 80%/100%), `BillingStatements`.
  - Xây dựng bộ kết nối liên ứng dụng chuẩn hóa: đẩy yêu cầu phát hành hóa đơn **XML TT78 2.1.0 + Hilo CQT** sang `QinvoiceLite`; cung cấp Webhook/Feed giá vốn & tỷ giá sang `DropshipOpsVN` và bản tin chiến lược sang `PersonalOpsHub`.
- **Frontend React SPA:**
  - Ra mắt màn hình quản trị SaaS: `SaaSPlansSubscriptionsPage`, `BillingInvoicesPage` (xem trạng thái hóa đơn TT78 liên kết), `ApiKeysWebhooksPage`.
  - Ra mắt 3 màn hình Báo cáo BI cuối cùng: `DataOpsSlaReportPage`, `SaaSRevenueBiPage` (`MRR`, `ARR`, `NRR`, `Churn`, `Quota`), `AuditSodComplianceReportPage`.
  - Kiểm định toàn bộ giao diện ở độ phân giải **`1440×900`** (Headless Chrome, `0` tràn ngang, `0` console/page error, `0` HTTP `>= 400`, test tải liên tiếp `PdfSharpCore` & `ClosedXML` trên Docker giới hạn 512MB).
