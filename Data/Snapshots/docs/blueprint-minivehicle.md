# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & KỸ THUẬT TOÀN DIỆN: `MiniVehicle`

> **Phạm vi**: Hệ thống Quản lý Vòng đời Xe theo Số khung VIN, Kiểm tra Tiền giao xe (PDI), Vận tải Xe lồng, Đăng ký Biển số & Đăng kiểm VN 2026, Triệu hồi (Recall), Bảo hành (Warranty) & Theo dõi Đội xe (Fleet Tracking)  
> **Chuẩn đối chiếu**: Chuẩn SaaS Doanh nghiệp Việt Nam 2026 (SAP VMS/DBM, Odoo Fleet, MISA AMIS, DMS Ô tô chuyên sâu) & Chuẩn Hệ sinh thái 36 Web Apps (100% React SPA + .NET 8 + PostgreSQL/SQLite + PdfSharpCore + ClosedXML + TT78/Hilo)  
> **Trạng thái kiểm toán**: Đọc trực tiếp 100% mã nguồn của hệ thống `MiniVehicle` (Read-only, không chỉnh sửa repo).

---

## MỤC LỤC

- [Tóm tắt Điều hành & Điểm trưởng thành Nghiệp vụ](#tóm-tắt-điều-hành--điểm-trưởng-thành-nghiệp-vụ)
- [Phần 1: Hiện trạng thực tế qua Kiểm toán Codebase](#phần-1-hiện-trạng-thực-tế-qua-kiểm-toán-codebase)
- [Phần 2: Kiến trúc Luồng Nghiệp vụ Cốt lõi & Máy trạng thái (E2E)](#phần-2-kiến-trúc-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái-e2e)
- [Phần 3: Hệ thống Màn hình Master Data bắt buộc](#phần-3-hệ-thống-màn-hình-master-data-bắt-buộc)
- [Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#phần-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
- [Phần 5: Ma trận Quyền hạn (RBAC), Tự động hóa & Tuân thủ Pháp luật VN 2026](#phần-5-ma-trận-quyền-hạn-rbac-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
- [Phần 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / Wave 2 / Wave 3)](#phần-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--wave-2--wave-3)

---

## TÓM TẮT ĐIỀU HÀNH & ĐIỂM TRƯỞNG THÀNH NGHIỆP VỤ

`MiniVehicle` hiện tại mới đạt mức **MVP Prototype (Nguyên mẫu CRUD có luồng đơn lẻ)** với số điểm trưởng thành nghiệp vụ tổng thể là **`3.2 / 10`**. Hệ thống đã dựng được bộ khung giao dịch cơ bản quanh số khung `VIN` (nhập kho, PDI sơ khai, phân bổ, lệnh giao DO, yêu cầu vận chuyển, biên bản giao nhận, thu hồi, điều chuyển, bảo hành, triệu hồi, đề nghị tài liệu) và có chức năng xuất Excel/PDF thực cho danh sách xe & lý lịch VIN. Tuy nhiên, nếu đem vận hành doanh nghiệp phân phối/đại lý ô tô hoặc quản lý đội xe thực tế tại Việt Nam năm 2026, hệ thống **gãy ở cả 6 tầng cốt lõi**: (1) Không có React SPA (`clientapp/` chưa tồn tại, toàn bộ UI là 1.605 dòng HTML/JS thuần trong `wwwroot/index.html`), (2) Không có bất kỳ bảng Master Data nào, (3) Các máy trạng thái rời rạc và tự mâu thuẫn nhau, (4) Trống rỗng hoàn toàn nghiệp vụ Đăng ký biển số định danh / Đăng kiểm / Thuế / Fleet Tracking, (5) Không có kiểm soát tài chính – công nợ – hóa đơn TT78, và (6) Hoàn toàn thiếu RBAC phân quyền thực chất.

| Trụ cột đánh giá | Điểm (/10) | Hiện trạng quan sát trực tiếp trong Code | Khoảng cách so với chuẩn Enterprise VN 2026 |
|---|---:|---|---|
| **1. Kiến trúc Frontend (React SPA)** | **1.0** | `0` component React (`clientapp/` không tồn tại). 100% UI nằm trong 1 file `wwwroot/index.html` (1.605 dòng) render bằng template string `innerHTML`, không phân trang bảng, 9/11 màn hình không có nút Export Excel/PDF. | Bắt buộc tái cấu trúc 100% sang React SPA (Vite + React + TypeScript), phân trang `15/25/50`, nút Excel/PDF/XML hiện ngay Header chính & mọi màn hình. |
| **2. Master Data & Toàn vẹn Tham chiếu** | **0.5** | `0` bảng Master Data. `Model`, `SpecCode`, `Color`, `StorageCode`, `DealerCode`, `TransporterCode`, `TruckPlateNo`, `DriverName` đều là chuỗi tự do không validate FK, UI hardcode giá trị mẫu (`VN001`, `KHO-NB01`, `TRACO-MB`). | Thiếu 12+ danh mục Master chuẩn 1:1 (Dòng xe/Phiên bản, Màu, Kho bãi, Đại lý + Hạn mức, Nhà xe, Xe lồng, Tài xế, Bộ tiêu chí PDI, Chính sách BH/FRT, Trung tâm ĐK, Đội xe). |
| **3. Độ sâu Luồng Nghiệp vụ & Máy trạng thái** | **4.5** | Có 15 Entities với các bước trạng thái cơ bản trong `VehicleService.cs`, nhưng các luồng chạy tách rời như các ốc đảo: DO bỏ qua PDI `Pending`, Bulk DO tự ý kích hoạt BH bán lẻ tại kho ĐL, không liên kết DO ↔ TransportRequest ↔ DeliveryMinutes ↔ Retrieve, không chặn Recall an toàn. | Cần liên thông chặt chẽ End-to-End 10 trạng thái VIN, tách biệt Giao sỉ (Wholesale) và Giao lẻ (Retail), có Stop-Sale Recall, Checklist PDI đa điểm, Rework & Exception/Void. |
| **4. Đăng ký, Đăng kiểm & Fleet Tracking** | **1.0** | Chỉ có 1 ô nhập chuỗi `PlateNo` (`RegisterPlateAsync`) và `TransferAsync` đổi tên chủ xe. "Fleet Tracking" hoàn toàn bằng `0` (các mốc 5k/10k/20k km trong `Seeder.cs` chỉ là text minh họa trong `VehicleEvent`). | Cần quy trình Thuế trước bạ → Biển định danh (TT24/2023 & TT79/2024/TT-BCA) → Thu hồi biển khi sang tên → Đăng kiểm (TT47/2024/TT-BGTVT) → Kế hoạch bảo dưỡng, ODO chống lùi, SOH pin EV, TCO đội xe. |
| **5. Tài chính, Công nợ & Báo cáo BI** | **2.5** | Chỉ có 2 trường tiền là `PartsCost` & `LaborCost` trên `WarrantyClaim`. Dashboard chỉ có 4 KPI đếm số lượng + 2 SVG chart thô. Không có giá xe, công nợ đại lý, cước vận chuyển, TCO hay báo cáo quản trị. | Cần Sổ cái chi phí/doanh thu sỉ-lẻ, Kiểm soát hạn mức công nợ (Floorplan) trước khi xuất DO, Quyết toán cước xe lồng, Hóa đơn TT78/Hilo và 10 Báo cáo BI có công thức & drill-down. |
| **6. Bảo mật RBAC, SLA & Render 512MB** | **3.5** | Mọi API trong `Program.cs` chỉ gắn `.RequireAuthorization()` chung (không kiểm tra Role, không cô lập dữ liệu theo `DealerCode`). Dùng `QuestPDF` (SkiaSharp native dễ OOM trên Render 512MB), `Dockerfile` chưa có giới hạn GC. | Cần RBAC 11 vai trò, Dealer-scoping bắt buộc, ma trận phê duyệt nhiều cấp, Automation SLA, đổi sang `PdfSharpCore` thuần managed + biến môi trường chống OOM Render 512MB. |

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ QUA KIỂM TOÁN CODEBASE

### 1.1. Kiểm kê Chính xác Thành phần Hiện hữu

Kiểm tra toàn bộ 18 tệp nguồn trong kho mã `MiniVehicle`:
- **Công nghệ Backend**: .NET 8 (`net8.0`), Minimal APIs (`Program.cs` — 554 dòng), EF Core 8.0.10 (SQLite + Npgsql), JWT Bearer (`MiniSSO`), ClosedXML `0.104.2`, QuestPDF `2024.12.3`, Serilog + OpenSearch + Redis cache (`Services/FleetObs.cs`).
- **Công nghệ Frontend**: **Không có `clientapp/`** (0 file `.tsx`/`.jsx`/`.ts`). Toàn bộ giao diện chạy bằng **1 file HTML/JS thuần `wwwroot/index.html` (1.605 dòng)**.
- **Số lượng Entities (DB)**: **15 Entities** trong `Models/Entities.cs` & `Data/AppDbContext.cs` + **1 Enum** (`VehicleStatus`).
- **Số lượng API Endpoints**: **55 Minimal API Routes** trong `Program.cs` (6 Auth/Org/Health, 9 Vehicle/Import/Lifecycle, 2 Stats/Events, 4 DeliveryOrders, 5 Claims, 4 Recalls, 3 Transfers, 3 DocRequests, 6 DeliveryMinutes, 4 CarRetrieves, 4 TransportRequests, 5 Export).
- **Số lượng Màn hình UI**: **11 Màn hình** khai báo trong `MODULES` (`wwwroot/index.html` dòng 362–394), kèm các Drawer/Modal thao tác trực tiếp.
- **Số lượng Unit/Integration Tests**: 3 file test (`VehicleServiceTests.cs` — 5 tests, `ExportServiceTests.cs` — 3 tests, `AuthEndpointTests.cs` — 2 tests; tổng **10 test cases**).

### 1.2. Bảng Kiểm kê 15 Entities Hiện có (`Models/Entities.cs`)

| # | Entity | Bảng DB | Số trường | Chức năng hiện tại | Chẩn đoán thiếu hụt cốt lõi |
|---:|---|---|---:|---|---|
| 1 | `Org` | `Orgs` | 4 | Tenant cấp cao nhất (`Id`, `Name`, `ApiKey`, `CreatedAt`) | Không có MST, địa chỉ, cấu hình chính sách thuế/bảo hành, thông số kết nối Hilo/TT78. |
| 2 | `Vehicle` | `Vehicles` | 22 | Hồ sơ trung tâm theo `Vin`, `Model`, `SpecCode`, `StorageCode`, `PdiStatus`, `Status`, `DealerCode`, `OwnerName`, `PlateNo`, `WarrantyStart/End` | Thiếu giá vốn/giá sỉ/MSRP, ODO hiện tại, loại nhiên liệu (ICE/EV/HEV), SOH pin, trạng thái giữ chỗ, trạng thái chặn Recall/Công nợ, ngày ĐK & hết hạn ĐK, CCCD/MST chủ xe. |
| 3 | `DeliveryOrder` | `DeliveryOrders` | 7 | Lệnh giao xe (`DoNo`, `DealerCode`, `Status`: `Open` → `Delivered`) | Thiếu phân loại (`Wholesale` vs `Retail`), địa chỉ giao, tài xế/xe lồng gắn trực tiếp, công nợ/thanh toán, trạng thái `Approved`/`Cancelled`/`Partial`, người tạo/người duyệt. |
| 4 | `DeliveryOrderLine` | `DeliveryOrderLines` | 4 | Chi tiết VIN trong DO (`DeliveryOrderId`, `Vin`) | Không có đơn giá xe trên dòng DO, trạng thái giao từng xe (cho phép giao một phần), ghi chú ngoại lệ từng VIN. |
| 5 | `RecallCampaign` | `Recalls` | 9 | Chiến dịch triệu hồi theo `Model` hoặc danh sách `Vin` | Thiếu mức độ nghiêm trọng (`SafetyStopSale` vs `Service`), mã công văn Cục Đăng kiểm, dải ngày SX/VIN áp dụng, định mức công & phụ tùng thay thế, SLA hạn chót. |
| 6 | `VehicleRecall` | `VehicleRecalls` | 7 | Danh sách VIN bị ảnh hưởng (`Open` → `Done`) | Thiếu mã đại lý phân công mặc định, liên kết sang `WarrantyClaim` hoặc lệnh sửa chữa để quyết toán chi phí triệu hồi, thiếu ngày thông báo chủ xe. |
| 7 | `WarrantyClaim` | `Claims` | 13 | Yêu cầu bảo hành (`Submitted` → `Approved`/`Rejected` → `Settled`) | Không có ODO lúc hư hỏng, mã lỗi DTC/mã phụ tùng/mã công FRT, ảnh/video chứng cứ, kiểm tra trùng lặp claim, kiểm tra hạn mức phê duyệt 2 cấp, trạng thái trả phụ tùng hỏng (RMA). |
| 8 | `DocRequest` | `DocRequests` | 13 | Đề nghị giao tài liệu (`Registration`/`Invoice`/`COC`/`Warranty`) | Chỉ cho tạo khi xe `Delivered`, trong thực tế đại lý cần `COC`/`Hóa đơn` từ lúc xe `Allocated`/`DealerStock` để khách đi nộp thuế & bấm biển! Thiếu đơn vị CPN, chi phí, lý do từ chối cụ thể. |
| 9 | `StockTransfer` | `Transfers` | 11 | Điều chuyển giữa ĐL (`Requested` → `InTransit` → `Received`/`Rejected`) | Khi `CreateTransferAsync` không khóa VIN nên 1 VIN có thể tạo nhiều phiếu điều chuyển/DO đồng thời; thiếu liên kết tới `TransportRequest` để điều xe lồng chở đi; không cập nhật `StorageCode`. |
| 10 | `DeliveryMinutes` | `DeliveryMinutes` | 28 | Biên bản giao nhận (`Draft` → `Inspected` → `Confirmed`/`Rejected`) | Bảng nhiều cột nhất nhưng bị cô lập: `Confirm` hay `Reject` không kích hoạt cập nhật trạng thái `DeliveryOrder` hay `TransportRequest`; không có bảng chi tiết vết xước/ảnh/khiếu nại vận tải (`DamageClaim`). |
| 11 | `CarRetrieve` | `CarRetrieves` | 9 | Lệnh thu hồi xe về kho OEM (`Requested` → `Approved` → `InTransit` → `Received`/`Rejected`/`Cancelled`) | Không tự động tạo `TransportRequest` chiều về, không kiểm tra xe đang nằm trên `DeliveryOrder` mở, không xử lý hoàn công nợ/hóa đơn điều chỉnh khi thu hồi. |
| 12 | `CarRetrieveLine` | `CarRetrieveLines` | 7 | Chi tiết VIN thu hồi | Không ghi nhận ODO và tình trạng xe lúc thu hồi về kho OEM (xe trưng bày/lái thử về kho phải tái kiểm tra PDI!). |
| 13 | `TransportRequest` | `TransportRequests` | 19 | Điều phối xe lồng chở ô tô (`Pending` → `Approved` → `InTransit` → `Completed`/`Rejected`/`Cancelled`) | `TransportContractNo` chỉ là text chết; không tính cước vận tải, không kiểm tra tải trọng xe lồng (số VIN <= sức chở), không ràng buộc FK với Nhà xe/Tài xế/Xe tải. |
| 14 | `TransportRequestLine` | `TransportRequestLines` | 9 | Chi tiết VIN trên chuyến xe lồng | Liên kết `DeliveryOrderNo` chỉ là text tùy chọn không validate; không có vị trí xếp xe trên rơ-moóc (tầng trên/dưới). |
| 15 | `VehicleEvent` | `Events` | 6 | Nhật ký audit thô (`Vin`, `Kind`, `Note`, `At`) | Thiếu `ActorUserId`, `ActorRole`, `CorrelationId`, `SourceEntityNo`, `OdoKm` chuẩn hóa; ghi tự do vào cột `Note` nên không thể truy vấn BI ODO hay lịch sử bảo dưỡng! |

### 1.3. Bảng Kiểm kê 11 Màn hình UI Hiện tại (`wwwroot/index.html`)

| # | Key UI | Tên màn hình | Tab cha | Bộ lọc | Phân trang | Xuất Excel / PDF trên toolbar | Đánh giá độ nông/sâu |
|---:|---|---|---|---|---|---|---|
| 1 | `dashboard` | Bảng điều hành Kho xe | Tổng quan | Không | Không (12 events) | Có (`ho-so-xe.xlsx`, `danh-sach-xe.pdf`, row `In PDF`) | Quá sơ sài: 4 card số đếm, 2 SVG chart, bảng sự kiện bấm mở drawer. |
| 2 | `lookup` | Tra cứu VIN công khai | Tổng quan | Nhập 1 VIN | Không | Không | Không che/mask dữ liệu nhạy cảm nếu mở rộng, không có mã QR/In phiếu tra cứu, không hiển thị lịch sử bảo dưỡng/đăng kiểm. |
| 3 | `vehicles` | Danh sách xe theo VIN | Kho xe & VIN | Tìm keyword, Status, Dealer | **Không** (`Take(500)` đổ thẳng DOM) | Có (Subbar + từng dòng VIN) | Thiếu phân trang 15/25/50, thiếu lọc theo Kho/Model/PDI/Recall, Drawer vẫn hardcode `value="VN001"` khi phân bổ. |
| 4 | `deliveryOrders` | Lệnh giao xe (DO) | Kho xe & VIN | **Không** | **Không** | **Không** | Thiếu lọc trạng thái/đại lý, thiếu in Lệnh xuất kho/DO PDF, thiếu hủy/tách DO, form giao xe chỉ nhập được 1 chủ xe nếu `count == 1`. |
| 5 | `transfers` | Điều chuyển kho / Đại lý | Kho xe & VIN | **Không** | **Không** | **Không** | Thiếu lọc, thiếu từ chối có lý do, thiếu theo dõi chặng vận chuyển xe lồng, thiếu Excel/PDF. |
| 6 | `transports` | Yêu cầu vận chuyển xe lồng | Vận tải & Bàn giao | **Không** | **Không** | **Không** | Modal tạo hardcode `TRACO-MB`, `29C-888.11`, `KHO-NB01`; bug UI ở dòng 1188 đọc `t.vehicleCount` trong khi API dòng 975 trả về `vinCount` (hiển thị sai thành `1 xe`!). |
| 7 | `minutes` | Biên bản giao nhận xe | Vận tải & Bàn giao | **Không** | **Không** | **Không** | Thiếu nút Reject trên UI (backend có API `/reject` nhưng UI dòng 1272 không có nút Từ chối!), không có in PDF Biên bản giao nhận chuẩn 2 bên ký, không có checklist 6 cờ phụ kiện khi Inspect trên UI (chỉ sửa được 4 trường!). |
| 8 | `retrieves` | Lệnh thu hồi xe về kho | Vận tải & Bàn giao | **Không** | **Không** | **Không** | **Không có nút Tạo mới lệnh thu hồi trên UI** (`renderSubbarActions('')` dòng 1291 để trống!), không có nút Reject/Cancel trên UI dù backend có API! |
| 9 | `claims` | Yêu cầu bảo hành | Bảo hành & Hậu mãi | **Không** | **Không** | **Không** | Không hiển thị bảng tổng giá trị đã duyệt (dù API dòng 367 có trả `totalApprovedValue`), Approve/Reject hardcode ghi chú tĩnh, thiếu form nhập lý do từ chối. |
| 10 | `recalls` | Chiến dịch triệu hồi | Bảo hành & Hậu mãi | **Không** | **Không** | **Không** | Nút `Hoàn thành` trên từng VIN (dòng 1419) **hardcode `doneBy: 'VN001'`**! Không nhập được VIN chỉ định trên UI khi tạo mới, không xuất báo cáo tiến độ triệu hồi. |
| 11 | `docreqs` | Đề nghị giao tài liệu xe | Bảo hành & Hậu mãi | **Không** | **Không** | **Không** | Chuyển phát hardcode `trackingNo: 'EMS-' + Date.now().toString().slice(-6)`, không có nút Reject trên UI, không theo dõi SLA giao hồ sơ. |

### 1.4. Chẩn đoán Thẳng thắn 10 Lỗ hổng Logic Nghiệp vụ Chí mạng (Verified in Code)

1. **Lọt lưới PDI `Pending` khi Xuất giao & Phân bổ**:
   - Trong `VehicleService.cs` dòng 152 và 167: `AllocateAsync` và `CreateDeliveryOrderAsync` chỉ chặn `v.PdiStatus == "Failed"`, hoàn toàn cho phép xe có `PdiStatus == "Pending"` (chưa kiểm tra tiền giao xe!) được phân bổ và xuất DO giao khách.
2. **Đứt gãy đồng bộ giữa 4 chứng từ cốt lõi (`DO` – `TransportRequest` – `DeliveryMinutes` – `StockTransfer`)**:
   - Lập `DeliveryOrder` đẩy xe sang `OnDelivery`, nhưng `TransportRequest` tạo độc lập và chuyển trạng thái `Completed` mà không tác động tới `DeliveryOrder`. `DeliveryMinutes` khi `Confirm` hoặc `Reject` chỉ đổi trạng thái của chính nó mà không chốt `DeliveryOrder` hoặc mở phiếu khiếu nại hư hỏng vận tải (`TransitDamage`). `TransportRequest` ở dòng 1056 khi `dispatch` tự đẩy xe từ `InStock`/`Allocated` sang `OnDelivery` ngay cả khi chưa hề có `DeliveryOrder`!
3. **Nhầm lẫn Bản chất Giao sỉ (OEM → Đại lý) và Giao lẻ (Đại lý → Khách hàng)**:
   - Tại `DeliverAsync` (dòng 221–233): Khi chốt lệnh `DeliveryOrder`, hệ thống **lập tức chuyển xe sang `Delivered` và kích hoạt `WarrantyStart = now`** cho toàn bộ xe trong lệnh, dù thực tế DO nhiều xe là giao sỉ về bãi đại lý! Đồng thời dòng 225 (`if (vehicles.Count == 1)`) bỏ qua hoàn toàn thông tin chủ xe nếu DO có 2 xe trở lên — dẫn đến xe đã kích hoạt bảo hành mà chưa có chủ sở hữu thực.
4. **Không có Khóa Tồn kho / Đụng độ Chứng từ (Concurrency & Locking Gaps)**:
   - Một VIN đang nằm trong `DeliveryOrder` (`Open`) hoặc `StockTransfer` (`InTransit`) vẫn có thể bị đưa vào `CarRetrieve` hoặc tạo thêm một `TransportRequest` mới. Không có trạng thái giữ chỗ (`Reserved`) hoặc khóa lạc quan (`RowVersion`), và không có transaction rollback giữa các bước.
5. **Bỏ qua Stop-Sale / Stop-Delivery khi có Chiến dịch Triệu hồi (Recall)**:
   - Trong `Seeder.cs`, xe `KMHCT41DBRU000003` (`Allocated`) đang vướng `RC-2026-ABS02` và `KMHCT41DBRU000004` (`OnDelivery`) đang vướng `RC-2026-ECU01`. Hệ thống **không hề chặn** phân bổ hay giao xe khi VIN có `VehicleRecall.Status == "Open"`, gây rủi ro pháp lý nghiêm trọng theo quy định an toàn kỹ thuật.
6. **Bug UI & Thiếu Hoàn chỉnh CRUD Trạng thái**:
   - Trong `wwwroot/index.html`: màn `pageRetrieves` không có nút `+ Tạo lệnh thu hồi`; màn `pageTransports` đọc `t.vehicleCount` thay vì `t.vinCount`; màn `pageMinutes` không có nút Reject và không cho sửa 6 cờ kiểm tra phụ kiện (`HasSpareWheel`, `HasToolKit`, `KeyCount`, `HasGuarantyBooklet`, `HasUserManual`, `HasOriginalCertificate`) đã định nghĩa ở Backend; màn `pageRecalls` hardcode `doneBy: 'VN001'`.
7. **Sinh Mã Chứng từ Bị Đụng độ (`yyMMddHHmmss`)**:
   - Tại dòng 172, 344, 401, 452, 578, 714, 889 của `VehicleService.cs`: toàn bộ mã `DO`, `WC`, `TF`, `DR`, `DMN`, `RET`, `TR` được sinh bằng `DateTime.Now.ToString("yyMMddHHmmss")`. Nếu import/gửi 2 request trong cùng 1 giây, `Unique Index` sẽ văng lỗi `500` do trùng khóa!
8. **Không có Quy trình Ngoại lệ & Đảo ngược (Reversal / Void / Dispute)**:
   - Không thể hủy (`Cancel`/`Void`) một `DeliveryOrder` lập nhầm, không thể tách giao một phần (`Partial Delivery`) khi 1 xe trên xe lồng bị trầy xước phải hoàn kho còn 5 xe khác nhập đại lý bình thường, không thể mở khiếu nại đòi bồi thường nhà xe khi `DeliveryMinutes` bị từ chối.
9. **Zero Fleet Tracking & Zero Đăng ký/Đăng kiểm**:
   - Không có bảng Fleet/Contract/Driver/Maintenance/Fuel, không có kiểm tra ODO tăng dần (`Monotonic ODO`), không có quản lý Hạn đăng kiểm, Phí trước bạ hay Định danh biển số VN 2026.
10. **Lỗ hổng Bảo mật RBAC, Multitenant & Nguy cơ OOM Render 512MB**:
    - Mọi endpoint chỉ kiểm tra `.RequireAuthorization()` mà không kiểm tra Role (`Admin`, `WarrantyAuditor`, `Dealer`...) và không cô lập dữ liệu theo `DealerCode` từ JWT claim. `ExportService.cs` dùng `QuestPDF` (SkiaSharp native) và `Dockerfile` không cấu hình giới hạn heap trên Render Free 512MB.

---

## PHẦN 2: KIẾN TRÚC LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (E2E)

### 2.1. Tổng quan Kiến trúc Vòng đời VIN 10 Trạng thái (Enterprise State Machine)

Hệ thống mới tách bạch rõ **4 tầng vòng đời**: (1) **Chuẩn bị & Tồn kho OEM** (`PortArrival` → `PdiPending` / `PdiRework` → `PdiPassed`), (2) **Phân bổ & Giao vận Sỉ (Wholesale)** (`Allocated` → `InTransit` → `DealerStock` + `StockTransfer` / `CarRetrieve`), (3) **Bán lẻ, Pháp lý & Kích hoạt Bảo hành (Retail & Compliance)** (`Reserved` → `RetailDelivered` → `Registered` / `ActiveFleet`), và (4) **Hậu mãi & Kết thúc vòng đời** (`Warranty` / `Recall` / `FleetMaintenance` → `Decommissioned`).

```mermaid
flowchart TD
    A["1. PortArrival / PlantReceipt (Nhập cảng hoặc Nhà máy)"] --> B["2. PdiPending (Chờ kiểm tra PDI đa điểm)"]
    B -->|"Đạt tất cả hạng mục Critical và Major"| C["3. PdiPassed / InStock (Sẵn sàng phân bổ)"]
    B -->|"Có lỗi sơn, thân vỏ, DTC hoặc thiếu phụ kiện"| B2["2b. PdiRework (Xưởng khắc phục PDI)"]
    B2 -->|"Hoàn tất sửa chữa và tái kiểm tra đạt"| C

    C -->|"Đạt PDI, 0 Safety Recall Hold, Đại lý đủ hạn mức"| D["4. Allocated (Đã phân bổ Đại lý)"]
    C -->|"Giữ xe theo cọc khách VIP hoặc Lô Fleet"| R["4b. Reserved (Đã đặt cọc giữ VIN)"]
    R --> D

    D -->|"Lập Lệnh giao sỉ DO và Điều xe lồng TransportRequest"| E["5. InTransit (Đang vận chuyển trên xe lồng)"]
    E -->|"Ký Biên bản Giao nhận DMN = Confirmed"| F["6. DealerStock (Tồn kho tại Đại lý)"]
    E -->|"Phát hiện hư hỏng nặng hoặc Trả lại kho OEM"| RET["6b. CarRetrieve (Thu hồi về kho OEM)"]
    RET -->|"Kiểm định lại tại kho OEM"| B

    F -->|"Điều chuyển giữa các Đại lý có phê duyệt"| TF["6c. StockTransfer (InTransit giữa ĐL)"]
    TF -->|"ĐL nhận ký DMN = Confirmed"| F

    F -->|"Bán lẻ khách cuối, Xuất HĐ TT78, 0 Safety Recall"| G["7. RetailDelivered (Bàn giao khách và Kích hoạt BH)"]
    G -->|"Nộp trước bạ, Cấp biển định danh, Sổ đăng kiểm"| H["8. ActiveFleet / Registered (Lưu hành, BH và Tracking)"]
    H -->|"Mở WarrantyClaim hoặc Recall"| H
    H -->|"Sang tên đổi chủ (Thu hồi biển định danh TT79)"| H
    H -->|"Thanh lý, Tai nạn xóa sổ hoặc Hết niên hạn"| Z["9. Decommissioned (Ngừng lưu hành và Lưu trữ)"]
```

### 2.2. Luồng Liên thông Vận tải Xe lồng ↔ Lệnh Giao xe ↔ Biên bản Giao nhận & Ngoại lệ Hư hỏng

Đây là luồng nghiệp vụ "xương sống" mà bản cũ làm rời rạc nhất. Kiến trúc mới bắt buộc mọi cuộc vận chuyển từ Kho → Đại lý hoặc Đại lý ↔ Đại lý phải đi theo chuỗi chứng từ liên hoàn có đối soát tự động:

```mermaid
flowchart TD
    DO["Lập DO sỉ (Wholesale DO - Status: Draft)"] --> CHK1{"Cổng kiểm tra tự động"}
    CHK1 -->|"PDI != Passed hoặc dính Safety Recall"| BLK1["Chặn xuất DO và Báo lỗi VIN"]
    CHK1 -->|"Đại lý vượt hạn mức Floorplan hoặc Công nợ quá hạn"| BLK2["Chuyển DO sang PendingCreditApproval (Chờ Tài chính duyệt)"]
    CHK1 -->|"Đủ điều kiện"| DO_APP["DO: Approved (Khóa VIN khỏi DO/Transfer/Retrieve khác)"]

    DO_APP --> TR["Tạo TransportRequest (Kiểm tra tải trọng <= MaxCapacity)"]
    TR --> TR_DISP["Điều vận xuất bến: Transport=InTransit, DO=OnDelivery, Vehicle=InTransit"]
    TR_DISP --> DMN["Tự động sinh DeliveryMinutes (DMN) cho từng VIN"]

    DMN --> INSP{"KTV Đại lý kiểm tra nhận xe thực tế"}
    INSP -->|"Đủ phụ kiện, ODO <= ngưỡng, không trầy xước"| CONF["DMN = Confirmed (Ký điện tử 2 bên + Ảnh)"]
    INSP -->|"Trầy xước nhẹ vẫn nhận"| PART["DMN = ConfirmedWithNote -> Tự mở CarrierDamageClaim"]
    INSP -->|"Hư hỏng nặng, Sai VIN hoặc Thiếu hồ sơ gốc"| REJ["DMN = Rejected -> Tách VIN khỏi DO (Partial) và Mở CarRetrieve"]

    CONF --> SYNC["Đồng bộ tự động: DO Line=Delivered, Transport=Completed, Vehicle=DealerStock"]
    SYNC --> FREIGHT["Chốt cước vận chuyển theo Bảng giá tuyến -> Công nợ Nhà xe"]
```

### 2.3. Luồng Đăng ký Biển số Định danh, Thuế Trước bạ & Sổ Đăng kiểm VN 2026

Thay thế cho endpoint `RegisterPlateAsync` 1 dòng đơn sơ hiện tại:

```mermaid
flowchart TD
    SOLD["Xe RetailDelivered và Đã phát hành HĐ GTGT TT78"] --> DOC["Cấp đủ Bộ hồ sơ ĐK: Phiếu XK (COC) + Hóa đơn + Tờ khai HQ"]
    DOC --> TAX["Bước 1: Kê khai và Nộp Lệ phí Trước bạ (Mã hồ sơ eTax)"]
    TAX --> PLATE{"Bước 2: Định danh Biển số theo TT24/2023 và TT79/2024/TT-BCA"}
    PLATE -->|"Chủ xe có biển định danh thu hồi chưa quá 5 năm"| REUSE["Gắn lại Biển số định danh cũ theo CCCD/MST"]
    PLATE -->|"Chủ xe chưa có biển định danh"| NEWP["Bấm biển mới trên Cổng DVC Bộ Công an"]
    REUSE --> REG["Bước 3: Cấp Giấy chứng nhận ĐK xe (Cà-vẹt) và Lưu số seri"]
    NEWP --> REG

    REG --> INSP{"Bước 4: Đăng kiểm lần đầu theo TT47/2024/TT-BGTVT"}
    INSP -->|"Xe mới chưa qua sử dụng (dưới 2 năm từ năm SX)"| EXEMPT["Lập Hồ sơ Miễn kiểm định lần đầu (36 tháng xe <=9 chỗ không KDVT)"]
    INSP -->|"Xe kinh doanh vận tải, Xe tải hoặc Xe cũ"| FULL["Đưa xe qua dây chuyền Trung tâm Đăng kiểm -> Cấp Tem ĐK"]
    EXEMPT --> ACTIVE["ActiveFleet: Cập nhật Chu kỳ ĐK kế tiếp, Phí đường bộ và BH TNDS"]
    FULL --> ACTIVE

    ACTIVE -->|"Khi chủ xe Bán hoặc Sang tên (TransferOwnership)"| REV["Bắt buộc Thu hồi ĐK và Giữ Biển định danh 5 năm (Không chuyển biển cho chủ mới)"]
```

### 2.4. Đặc tả Chi tiết 8 Luồng Nghiệp vụ Cốt lõi & Xử lý Ngoại lệ (Edge Cases)

#### Luồng 1: Nhập kho, Quản lý Bãi & PDI Đa điểm (Multi-point PDI)
- **Tác nhân**: Thủ kho OEM (`WarehouseKeeper`), KTV PDI (`PdiTechnician`).
- **Quy trình**:
  1. Nhập xe đơn lẻ hoặc Import lô lớn từ file Excel/CSV hải quan hoặc nhà máy (`Idempotency-Key` bắt buộc, validate chuẩn VIN 17 ký tự ISO 3779 + Check Digit vị trí thứ 9).
  2. Tự động gắn `PdiChecklistTemplate` tương ứng loại động cơ (`ICE`, `HEV`, `BEV` — riêng `BEV` bắt buộc đo `SOH%` pin cao áp, điện áp cell, cáp sạc V2L).
  3. Chuyển `PdiPending` → Nếu đạt 100% mục `Critical` và `Major` → `PdiPassed` + tự động cộng slot lưu trữ tại `StorageYard`. Nếu có bất kỳ mục nào `Fail` → bắt buộc tạo phiếu **`PdiReworkOrder`** (gán KTV sửa chữa, chi phí sơn/phụ tùng nội bộ, SLA 48 giờ) → trạng thái xe = `PdiRework`.
- **Ngoại lệ**: Đổi vị trí bãi (`YardTransfer`), hư hỏng do thiên tai/ngập lụt trong bãi (`YardIncidentHold` — khóa vĩnh viễn không bán như xe mới).

#### Luồng 2: Phân bổ Đại lý, Đặt cọc & Kiểm soát Hạn mức Tín dụng (Allocation & Credit Gate)
- **Tác nhân**: Điều phối Kinh doanh OEM (`OemOpsManager`), Tài chính (`FinanceAccountant`), Đại lý (`DealerPrincipal`).
- **Quy trình**:
  1. Chỉ phân bổ VIN có `Status = InStock` và `PdiStatus = Passed` và **0 `SafetyStopSale` Recall mở**.
  2. Kiểm tra `Dealer.CreditLimit - Dealer.CurrentExposure >= Vehicle.WholesalePrice`. Nếu thiếu hạn mức → chặn xuất kho tự động trừ khi `FinanceAccountant` ký duyệt ngoại lệ `CreditOverride` (ghi rõ lý do & ngày cam kết thanh toán).
  3. Hỗ trợ **Đặt cọc giữ xe (`VehicleReservation`)**: giữ VIN cho khách cụ thể tại Đại lý trong tối đa `48h` (gia hạn tối đa 1 lần 24h có duyệt; hết hạn Job tự động nhả về `DealerStock` / `InStock`).
- **Ngoại lệ**: Hủy phân bổ (`Deallocate`) trước khi lập DO; Thu hồi cưỡng bức nếu đại lý chậm thanh toán floorplan quá 15 ngày.

#### Luồng 3: Lệnh Giao xe Sỉ (Wholesale DO) ↔ Điều vận Xe lồng ↔ Biên bản Giao nhận (DMN)
- **Giải quyết xung đột cũ**: Phân biệt 2 loại DO:
  - `WholesaleDO` (OEM → Đại lý): Đưa xe từ `Allocated` → `InTransit` → `DealerStock`. **KHÔNG kích hoạt bảo hành bán lẻ**.
  - `RetailDO` (Đại lý → Khách hàng): Chỉ thực hiện trên xe `DealerStock`/`Reserved`, bắt buộc nhập thông tin Chủ xe (Họ tên/Tên DN, CCCD/MST, SĐT, Email), số Hóa đơn GTGT TT78, và kích hoạt `WarrantyStart`.
- **Tích hợp 2 chiều**:
  - `TransportRequest` chỉ được gán VIN thuộc các `WholesaleDO` hoặc `StockTransfer` hoặc `CarRetrieve` đã `Approved`. Số lượng VIN gán lên 1 `CarrierTruck` không vượt quá `CarrierTruck.Capacity` (thường 4, 6, 8 xe).
  - Giao nhận tại đại lý thông qua `DeliveryMinutes` (DMN): KTV đại lý điền đầy đủ 6 hạng mục phụ kiện/hồ sơ + ODO thực tế (cảnh báo đỏ nếu `OdoKm > 50 km` khi vận chuyển) + đính kèm ảnh vết xước (nếu có).
  - **Partial Delivery (Giao một phần)**: Trên xe lồng chở 6 xe, nếu 1 xe bị móp cửa, DMN cho phép `Confirm` 5 xe (chuyển sang `DealerStock`, cập nhật DO Line từng chiếc) và `Reject` riêng 1 xe (tự mở phiếu `TransitDamageClaim` quy trách nhiệm nhà xe + tạo `CarRetrieve` đưa về xưởng OEM).

#### Luồng 4: Đề nghị Giao Tài liệu (`DocRequest`) Theo Chuẩn ĐK Việt Nam
- **Sửa lỗi logic cũ**: Cho phép mở `DocRequest` đối với `COC` (Phiếu kiểm tra chất lượng xuất xưởng) và `CustomsDeclaration` (Tờ khai nguồn gốc) ngay từ khi xe ở trạng thái `InTransit` / `DealerStock` (nếu Đại lý đã thanh toán đủ tiền xe hoặc có bảo lãnh ngân hàng `BankGuarantee` vì thực tế ngân hàng giữ COC gốc để giải ngân!).
- Theo dõi SLA phát hành hồ sơ (tối đa 24h duyệt, 48h gửi chuyển phát, bắt buộc nhập mã vận đơn thực từ bảng `ShippingCarriers`).

#### Luồng 5: Đổi chủ, Đăng ký Biển số Định danh & Quản lý Đăng kiểm VN 2026
- Lưu chuỗi lịch sử `VehicleOwnerHistory` thay vì ghi đè `OwnerName`/`PlateNo` trực tiếp trên `Vehicle` (giữ đầy đủ lịch sử chủ thứ 1, thứ 2, thứ 3... để phục vụ tra cứu nguồn gốc & thông báo Recall đúng chủ hiện tại!).
- Lưu thực thể `VehicleRegistration` (Mã hồ sơ trước bạ, Số tiền trước bạ, Ngày nộp, Biển số, Loại biển trắng/vàng/xanh/định danh, Số Cà-vẹt, Ngày cấp, Trạng thái biển thu hồi) và `VehicleInspection` (Số seri Tem kiểm định, Trung tâm ĐK, Ngày ĐK, Chu kỳ tháng, Ngày hết hạn ĐK, Hạn phí bảo trì đường bộ, Hạn BH TNDS bắt buộc).

#### Luồng 6: Bảo hành Đa tầng (Warranty Claim), FRT & Trả Phụ tùng Hỏng (RMA)
- **Kiểm tra điều kiện tự động**:
  1. Xe phải `RetailDelivered` / `ActiveFleet`.
  2. Tách 3 bộ đếm bảo hành riêng biệt: **Bảo hành xe cơ bản** (VD: 36 tháng / 100.000 km — hết hạn theo điều kiện nào đến trước!), **Bảo hành Pin & Hệ truyền động EV** (VD: 96 tháng / 160.000 km), **Bảo hành Sơn/Thân vỏ** (24 tháng), **Vật tư tiêu hao** (12 tháng / 20.000 km — lốp, bóng đèn, gạt mưa, má phanh).
  3. Kiểm tra ODO lúc sửa chữa phải lớn hơn hoặc bằng ODO gần nhất đã ghi nhận trong DB (chặn gian lận tua đồng hồ công-tơ-mét!).
  4. Áp đơn giá nhân công từ bảng `FrtLaborRates` theo mã công chuẩn (`OpCode`) và giá phụ tùng chuẩn từ `MiniParts` (chống đại lý tự kê khống giá!).
- **Phê duyệt đa cấp**:
  - $\le 5.000.000$ đ và đạt quy tắc tự động → duyệt nhanh (`AutoApproved` / Giám định viên Cấp 1).
  - $> 5.000.000$ đ đến $30.000.000$ đ → yêu cầu Giám định Kỹ thuật OEM (`WarrantyAuditor`).
  - $> 30.000.000$ đ hoặc thay cụm Động cơ/Hộp số/Pin EV → yêu cầu Hội đồng Kỹ thuật + Kế toán trưởng (`OemOpsManager` + `FinanceAccountant`) và **bắt buộc kích hoạt bước `PartsReturnRequired` (RMA — đại lý phải gửi phụ tùng hỏng về kho OEM kiểm nghiệm trước khi `Settle`)**.
- **Quyết toán theo Lô (`ClaimSettlementBatch`)**: Gom các claim `Approved` (đã xong RMA nếu có) theo tháng/đại lý để đối soát bù trừ công nợ hoặc xuất bảng kê thanh toán.

#### Luồng 7: Triệu hồi (Recall) & Tuân thủ Cục Đăng kiểm VN
- Phân loại rõ `RecallSeverity`: `SafetyStopSale` (Lỗi an toàn nghiêm trọng: túi khí, phanh ABS, rò nhiên liệu, chập pin EV — **tự động khóa phân bổ/giao xe mới trên toàn hệ thống**) vs `ServiceAction` (Tối ưu phần mềm AVN, tiện ích).
- Khi đại lý đóng `VehicleRecall` (`MarkRecallDoneAsync`): bắt buộc gắn `DealerCode` thực tế của người đang đăng nhập (không hardcode `VN001`), nhập ODO thực tế, KTV thực hiện, số RO (Repair Order) và tự động tạo phiếu quyết toán chi phí triệu hồi cho đại lý.

#### Luồng 8: Theo dõi Đội xe, Bảo dưỡng Định kỳ & Chi phí Vận hành (`Fleet Tracking`)
- Biến tính năng "Fleet Tracking" từ chữ viết trên tiêu đề thành phân hệ sống thực thụ:
  - Phân công xe thuộc đội xe doanh nghiệp (`FleetVehicleAssignment` — gán tài xế chính, tuyến chạy, định mức nhiên liệu/kWh).
  - Ghi nhận **Nhật ký ODO & Nhiên liệu/Sạc EV (`OdoFuelLog`)**: Kiểm tra ODO tăng đơn điệu (`NewOdo >= CurrentOdo`), tính tiêu hao `L/100km` hoặc `kWh/100km`, cảnh báo bất thường tiêu hao $> 25\%$ định mức.
  - **Lịch Bảo dưỡng Định kỳ (`MaintenanceSchedule` & `ServiceOrder`)**: Theo mốc km (`1k / 5k / 10k / 20k / 40k km`) hoặc thời gian (`6 / 12 tháng`), tự động chuyển sang trạng thái `DueSoon` (trước 500km hoặc 15 ngày) và `Overdue` (quá hạn). Lưu số đo `BatterySohPct` cho xe điện.
  - **Tổng hợp Chi phí Sở hữu (`TCO`)**: Bảo dưỡng + Sửa chữa ngoài bảo hành + Nhiên liệu/Sạc + Phí đường bộ/Đăng kiểm + Bảo hiểm / Tổng km chạy = `Chi phí VND/km`.

### 2.5. Tích hợp Liên ứng dụng (Cross-App Handoffs)

| Hệ thống đích | Chiều tích hợp | Dữ liệu trao đổi & Mục tiêu nghiệp vụ |
|---|---|---|
| **`MiniSales`** | 2 chiều | Nhận đơn đặt hàng/cọc bán lẻ từ Showroom để giữ VIN (`Reserved`); trả trạng thái `DealerStock` / `RetailDelivered` & số hợp đồng. |
| **`MiniParts`** | 2 chiều | Kiểm tra tồn kho phụ tùng khi mở `PdiRework`, `WarrantyClaim`, `RecallCampaign`; đồng bộ mã phụ tùng & giá niêm yết bảo hành + luồng trả hàng hỏng RMA. |
| **`MiniBooking`** | 2 chiều | Đưa lịch hẹn PDI, bảo dưỡng định kỳ (`MaintenanceSchedule` đến hạn) và hẹn lịch làm `Recall` của khách hàng sang xưởng dịch vụ đại lý. |
| **`QinvoiceLite` / `MiniTVAN`** | 1 chiều (Push & Callback) | Gửi yêu cầu phát hành Hóa đơn GTGT điện tử chuẩn **TT78 2.1.0 + XAdES-BES + Hilo CQT** khi xuất bán sỉ (`WholesaleDO`), bán lẻ (`RetailDO`), hoặc xuất hóa đơn cước vận chuyển/quyết toán bảo hành. Lưu `InvoiceNo`, `TaxLookupCode`, `XmlStatus`. |
| **`MiniDMS`** | 2 chiều | Lưu trữ và ký số hồ sơ scan PDF (COC, Cà-vẹt, Tem đăng kiểm, Biên bản giao nhận 2 bên, ảnh hư hỏng vận tải). |
| **`MiniSSO`** | Auth & RBAC | Xác thực OIDC/JWT, lấy danh sách `roles`, `dealer_code`, `storage_code`, `org_id` để cô lập phạm vi dữ liệu. |

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

Tất cả **12 màn hình Master Data** dưới đây **BẮT BUỘC** phải hiển thị trực tiếp trong thanh Sidebar chính của React SPA (dưới nhóm **Danh mục Chuẩn (Master Data)**, có ô tìm nhanh), sử dụng component bảng chuẩn dùng chung với:
1. Đầy đủ cột nghiệp vụ thật 1:1 (không gộp/rút gọn kiểu stub).
2. CRUD thật xuống PostgreSQL/SQLite qua API v1 (Thêm, Sửa, Ngừng kích hoạt/Xóa mềm, Validate FK & Duplicate, Toast thông báo).
3. Tìm kiếm đa từ khóa + Bộ lọc theo trường nghiệp vụ + **Phân trang bắt buộc (`15 / 25 / 50` dòng/trang)**.
4. Nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên thanh công cụ màn hình Master.

| # | Màn hình Master (React Route) | Bảng DB đề xuất | Các cột nghiệp vụ bắt buộc (1:1 Columns) | Ràng buộc & Khóa ngoại (FK) |
|---:|---|---|---|---|
| 1 | **Dòng xe & Phiên bản (`CarModels` / `CarSpecs`)** | `CarModelMasters`, `CarSpecMasters` | `Id`, `OrgId`, `ModelCode`, `ModelName`, `SpecCode`, `SpecName`, `Segment` (Sedan/SUV/MPV/EV), `FuelType` (ICE/HEV/BEV), `EngineDisplacementCc`, `BatteryCapacityKwh`, `DefaultWarrantyMonths`, `DefaultWarrantyKm`, `EvBatteryWarrantyMonths`, `InspectionCycleMonths`, `WholesaleBasePrice`, `MsrpPrice`, `Active`, `CreatedAt` | Unique `(OrgId, SpecCode)`; bắt buộc chọn khi nhập VIN thay vì gõ tay tự do. |
| 2 | **Bảng màu Sơn & Nội thất (`ColorMasters`)** | `ColorMasters` | `Id`, `OrgId`, `ColorCode`, `ColorNameVi`, `ColorHex`, `PaintType` (Solid/Metallic/Pearl/Matte), `InteriorTrimCode`, `SurchargeVnd`, `Active` | Unique `(OrgId, ColorCode)`. |
| 3 | **Kho bãi & Bãi xe (`StorageYards`)** | `StorageYards` | `Id`, `OrgId`, `StorageCode`, `StorageName`, `YardType` (Port/Plant/RegionalHub/DealerYard), `Region` (North/Central/South), `Address`, `ProvinceCode`, `TotalSlots`, `OccupiedSlots`, `HasPdiBay`, `HasEvCharger`, `ManagerName`, `ManagerPhone`, `Active` | Unique `(OrgId, StorageCode)`; cập nhật tự động `OccupiedSlots` khi nhập/xuất xe. |
| 4 | **Mạng lưới Đại lý (`Dealers`)** | `Dealers` | `Id`, `OrgId`, `DealerCode`, `DealerName`, `DealerTier` (3S/2S/1S), `TaxCode` (MST), `Region`, `ProvinceCode`, `Address`, `DefaultStorageCode`, `CreditLimitVnd`, `CurrentArVnd`, `FloorplanOverdueDays`, `IsDeliveryBlocked`, `ContactPerson`, `Phone`, `Email`, `Active` | Unique `(OrgId, DealerCode)`, FK `DefaultStorageCode -> StorageYards`; tự chặn DO nếu `IsDeliveryBlocked = true`. |
| 5 | **Đơn vị Vận tải (`Transporters`)** | `Transporters` | `Id`, `OrgId`, `TransporterCode`, `CompanyName`, `TaxCode`, `ContractNo`, `ContractValidFrom`, `ContractValidTo`, `CargoInsurancePolicyNo`, `MaxLiabilityPerVehicleVnd`, `SlaOnTimeTargetPct`, `Phone`, `Email`, `Active` | Unique `(OrgId, TransporterCode)`. |
| 6 | **Xe lồng & Tài xế (`CarrierTrucks` & `Drivers`)** | `CarrierTrucks`, `CarrierDrivers` | **Xe lồng**: `TruckId`, `OrgId`, `TransporterCode`, `TruckPlateNo`, `TrailerPlateNo`, `VehicleCapacity` (4/6/8/10), `GpsDeviceId`, `InspectionExpiry`, `Status` (Available/OnTrip/Maintenance). **Tài xế**: `DriverId`, `OrgId`, `TransporterCode`, `DriverCode`, `FullName`, `CitizenId` (CCCD), `LicenseNo`, `LicenseClass` (FC/CE), `LicenseExpiry`, `Phone`, `Status`. | FK `TransporterCode -> Transporters`; cảnh báo nếu `InspectionExpiry` hoặc `LicenseExpiry < Today`. |
| 7 | **Tuyến vận tải & Bảng cước (`TransportRoutes`)** | `TransportRoutes` | `Id`, `OrgId`, `RouteCode`, `FromStorageCode`, `ToStorageCode`, `DistanceKm`, `StandardSlaHours`, `RatePerVehicleVnd`, `FullTruckRateVnd`, `TollFeeVnd`, `EffectiveFrom`, `EffectiveTo`, `Active` | FK `FromStorageCode`, `ToStorageCode -> StorageYards`; dùng tính cước tự động khi chốt `TransportRequest`. |
| 8 | **Bộ Tiêu chí PDI (`PdiChecklistTemplates`)** | `PdiChecklistTemplates` | `Id`, `OrgId`, `TemplateCode`, `FuelTypeScope` (ALL/ICE/BEV), `GroupName` (Ngoại thất/Nội thất/Động cơ-Pin/An toàn/Phụ kiện), `ItemCode`, `ItemName`, `Severity` (Critical/Major/Minor), `RequiredMeasurement` (VD: SOH%, Áp suất lốp), `MinThreshold`, `MaxThreshold`, `SortOrder`, `Active` | Unique `(OrgId, TemplateCode, ItemCode)`. |
| 9 | **Chính sách Bảo hành & Đơn giá FRT (`WarrantyPolicies` & `FrtLaborRates`)** | `WarrantyPolicies`, `FrtLaborRates` | **Policy**: `PolicyCode`, `ModelCode`, `ComponentGroup` (Basic/Powertrain/EvBattery/Paint/Consumable), `DurationMonths`, `MileageLimitKm`, `AutoApproveLimitVnd`, `RequireRmaAboveVnd`. **FRT**: `OpCode`, `OpName`, `ComponentGroup`, `StandardHours`, `HourlyRateTier1Vnd`, `HourlyRateTier2Vnd`, `Active`. | FK `ModelCode -> CarModelMasters`; chống đại lý kê sai đơn giá nhân công bảo hành. |
| 10 | **Trung tâm Đăng kiểm & Biểu phí ĐK (`RegistrationCenters` & `FeeSchedules`)** | `RegistrationCenters`, `RegFeeSchedules` | **TT ĐK**: `CenterCode`, `CenterName`, `CenterType` (CucDK/CSGT), `ProvinceCode`, `Address`, `Phone`, `Active`. **Biểu phí**: `ProvinceCode`, `VehicleType`, `FuelType`, `RegistrationTaxPct` (10%/12%/0% EV), `PlateFeeVnd` (20tr HN-HCM/1tr tỉnh), `InspectionFeeVnd`, `RoadFeeMonthlyVnd`, `EffectiveFrom`. | Dùng tự động dự toán chi phí lăn bánh & nhắc hạn đăng kiểm theo tỉnh. |
| 11 | **Khách hàng & Đội xe DN (`Owners` & `FleetGroups`)** | `VehicleOwners`, `FleetGroups` | **Owner**: `OwnerCode`, `OwnerType` (Individual/Corporate), `FullName`, `CitizenIdOrTaxCode`, `Phone`, `Email`, `Address`, `ProvinceCode`, `Active`. **Fleet**: `FleetCode`, `FleetName`, `CorporateOwnerId`, `FleetManagerName`, `BudgetMonthlyVnd`, `FuelConsumptionNormPer100Km`, `Active`. | Unique `(OrgId, CitizenIdOrTaxCode)`; liên kết chủ sở hữu thực của VIN & tra cứu biển định danh. |
| 12 | **Kế hoạch Bảo dưỡng Định kỳ (`MaintenancePlans`)** | `MaintenancePlans` | `Id`, `OrgId`, `PlanCode`, `ModelCode`, `FuelType`, `IntervalKm` (1000/5000/10000/20000/40000), `IntervalMonths` (3/6/12/24), `ServicePackageName`, `RequiredPartsJson`, `EstimatedLaborHours`, `EstimatedCostVnd`, `Active` | FK `ModelCode -> CarModelMasters`; sinh tự động lịch nhắc bảo dưỡng cho từng VIN đang lưu hành. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Mọi báo cáo bắt buộc có **Filter bar (Khoảng thời gian, Model, Đại lý, Kho, Khu vực)**, **Drill-down tới danh sách VIN chi tiết**, và cặp nút **`Xuất Excel (.xlsx)` (nhiều sheet tổng hợp + chi tiết)** và **`In / Tải PDF`** ngay trên đầu trang.

| # | Tên Báo cáo BI | Chỉ số KPI & Công thức Toán học Chính xác | Loại Biểu đồ & Drill-down |
|---:|---|---|---|
| 1 | **Tuổi Tồn kho & Vốn đọng (Inventory Aging & Capital Lock-up)** | - `Tuổi tồn kho (ngày) = TODAY() - Vehicle.PortArrivalDate` (hoặc `CreatedAt`)<br>- `Vốn đọng (VND) = SUM(Vehicle.WholesaleCost)` cho xe chưa `RetailDelivered`<br>- Nhóm tuổi: `0–15d`, `16–30d`, `31–60d`, `61–90d`, `>90d` | Stacked Bar theo Nhóm tuổi × Dòng xe + Treemap vốn đọng theo Kho; click từng cột mở danh sách VIN tồn lâu >60 ngày để lập kế hoạch khuyến mãi/điều chuyển. |
| 2 | **Chất lượng PDI & Lỗi Xuất xưởng (PDI FPY & Defect Pareto)** | - `FPY (%) = (Số VIN PdiStatus=Passed lần đầu / Tổng số VIN kiểm tra PDI trong kỳ) × 100`<br>- `MTTR PDI (giờ) = AVG(ReworkCompletedAt - ReworkCreatedAt)` | Biểu đồ Pareto 80/20 Top nhóm lỗi PDI (Sơn, Điện, Pin EV, Phụ kiện) + Đường xu hướng FPY theo tháng/lô nhập. |
| 3 | **Doanh thu Bán buôn (OEM) & Bán lẻ ước tính theo Model / Đại lý** | - `Doanh thu sỉ = SUM(WholesaleDO.LinePrice)` (DO đã `DealerStock`)<br>- `Lãi gộp sỉ = Doanh thu sỉ - SUM(Vehicle.ImportOrPlantCost) - Cước vận chuyển OEM chịu`<br>- `Tỷ lệ quay vòng tồn ĐL = Xe bán lẻ trong kỳ / Tồn kho ĐL bình quân` | Clustered Column Doanh thu & Sản lượng theo Model + Leaderboard Top 10 Đại lý xuất sắc (tỷ trọng đạt chỉ tiêu tháng/quý). |
| 4 | **Hiệu suất Logistics Xe lồng & Tỷ lệ An toàn Giao nhận** | - `OTD (%) = (Số chuyến TransportRequest có CompletedAt <= EstimatedArrival / Tổng chuyến hoàn tất) × 100`<br>- `Tỷ lệ giao hoàn hảo (%) = (DMN Confirmed không ghi chú lỗi / Tổng DMN) × 100`<br>- `Chi phí vận chuyển / Xe = Tổng cước vận chuyển / Tổng VIN giao thành công` | Line chart OTD% theo Nhà xe (`TRACO`, `NYK`, `LOGI-NAM`) + Bảng so sánh tỷ lệ hư hỏng vận chuyển & số tiền đòi bồi thường từng nhà xe. |
| 5 | **Công nợ Đại lý & Cảnh báo Rủi ro Thu hồi (Dealer AR & Floorplan Risk)** | - `Tỷ lệ sử dụng hạn mức (%) = (CurrentArVnd / CreditLimitVnd) × 100`<br>- `Công nợ quá hạn = SUM(UnpaidWholesaleInvoices quá PaymentDueDate)` | Gauge chart mức sử dụng tín dụng theo từng Đại lý + Danh sách ĐL bị khóa DO tự động hoặc đề xuất `CarRetrieve`. |
| 6 | **Tuân thủ Đăng ký Biển số & Sổ Đăng kiểm VN 2026** | - `Tỷ lệ xe Retail chưa ra biển = Xe RetailDelivered > 15 ngày chưa có PlateNo / Tổng xe RetailDelivered`<br>- `Xe sắp hết hạn ĐK = Count(InspectionExpiryDate trong [Today, Today + 30d])` | KPI Radar 30/60/90 ngày hết hạn Đăng kiểm & BH TNDS + Cảnh báo đỏ các VIN đang lưu hành quá hạn đăng kiểm. |
| 7 | **Chi phí Bảo hành (CPU), Gian lận & Thời gian Quyết toán** | - `CPU (Cost Per Unit) = Tổng (Approved PartsCost + LaborCost) / Số xe đang trong hạn BH`<br>- `Tỷ lệ từ chối (%) = Rejected Claims / Total Decided Claims × 100`<br>- `Cycle Time = AVG(SettledAt - CreatedAt)` | Bar chart CPU theo Dòng xe/Năm SX + Scatter plot phát hiện Đại lý có tần suất claim hoặc giá trị claim/xe vượt ngưỡng trung bình + 2 độ lệch chuẩn (cờ cảnh báo gian lận). |
| 8 | **Tiến độ Chiến dịch Triệu hồi & Báo cáo Cục Đăng kiểm** | - `Completion Rate (%) = (VehicleRecalls Done / Tổng VIN bị ảnh hưởng) × 100`<br>- `Số VIN mới chưa giao đang bị Stop-Sale` | Progress funnel theo từng Chiến dịch (`Sent Notice` → `Booked` → `Done`) + Bảng phân bổ VIN chưa sửa theo Tỉnh/Đại lý gần nhất để gọi điện. |
| 9 | **Vận hành Đội xe, Tiêu hao Nhiên liệu/Pin EV & TCO** | - `Tiêu hao thực tế = (Tổng Lít hoặc kWh) / (ΔODO / 100)`<br>- `TCO/Km = (Khấu hao + Bảo dưỡng + Sửa chữa + Nhiên liệu + ĐK/BH) / Tổng Km vận hành`<br>- `Tốc độ suy giảm Pin EV = (100 - BatterySohPct) / Số năm sử dụng` | Dual-axis chart Tổng Km & Chi phí/km theo Đội xe + Scatter SOH% Pin EV theo số km tích lũy (phát hiện cell lỗi sớm). |
| 10 | **SLA Đối soát Hồ sơ Pháp lý (`DocRequest`)** | - `Tỷ lệ giao hồ sơ đúng hạn (%) = (DocRequests Shipped trong <=48h từ Approved / Tổng Approved) × 100`<br>- `Tồn đọng hồ sơ chưa trả ĐL > 7 ngày` | Funnel `Requested → Approved → Shipped → Received` + Danh sách ĐNGT kẹt tại khâu kế toán/ngân hàng giữ bản gốc. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền Chi tiết (11 Roles từ `MiniSSO`)

> **Quy tắc cô lập bắt buộc (Data Scoping)**: Mọi tài khoản gắn claim `dealer_code` chỉ được đọc/thao tác trên VIN có `DealerCode == claim.dealer_code` hoặc chứng từ của chính đại lý mình; tài khoản `CarrierDriver` chỉ xem được chuyến `TransportRequest` được phân công cho mình; chỉ các role cấp Hãng (`OEM`) mới thấy toàn bộ kho bãi/đại lý thuộc `OrgId`.

| Vai trò (`Role`) | Kho & VIN / Master Data | PDI & Rework | Phân bổ / DO / Điều chuyển | Vận tải & Giao nhận (TR/DMN) | Đăng ký / ĐK / Fleet | Bảo hành & Triệu hồi | Báo cáo Tài chính & Công nợ |
|---|---|---|---|---|---|---|---|
| **1. `SuperAdmin`** | Full CRUD + Cấu hình hệ thống | Full | Full + Override | Full | Full | Full + Cấu hình Policy | Full + Audit Log |
| **2. `OemOpsManager`** | Xem + Đọc Master (Không xóa cứng) | Xem + Duyệt ngoại lệ | Duyệt Phân bổ, DO, Điều chuyển, Thu hồi | Duyệt Kế hoạch vận tải | Xem toàn mạng lưới | Phát hành Recall + Duyệt Claim Cấp 2 (>30tr) | Xem toàn bộ BI & Công nợ |
| **3. `WarehouseKeeper`** | Nhập xe mới/Import + Đổi vị trí bãi | Xem | Xuất kho DO (đã duyệt), Nhập kho `CarRetrieve` | Bàn giao xe lên xe lồng (`DeliveredBy`) | Xuất hồ sơ COC/ĐNGT | Xem cờ Stop-Sale | Báo cáo Tồn kho bãi |
| **4. `PdiTechnician`** | Xem VIN tại kho mình phụ trách | **Thực hiện PDI Checklist + Mở/Chốt `PdiRework`** | Không | Kiểm định xe thu hồi về kho | Không | Xem Recall mở trên xe tại kho | Báo cáo PDI FPY |
| **5. `LogisticsCoordinator`** | Xem VIN sẵn sàng giao | Xem | Lập `StockTransfer` / `CarRetrieve` | **Full điều phối Nhà xe, Xe lồng, Chốt cước** | Giao phát ĐNGT (`Ship`) | Xem | Báo cáo OTD & Cước vận tải |
| **6. `CarrierDriver`** | Chỉ xem VIN trên chuyến của mình | Không | Không | Cập nhật xuất bến / hạ tải (`Dispatch` / GPS / Đính kèm ảnh nhận) | Không | Không | Không |
| **7. `DealerPrincipal` / `DealerSales`** | Chỉ xem Master công khai & Kho ĐL mình | Xem | Đặt cọc giữ VIN, Yêu cầu Điều chuyển, Xác nhận DO bán lẻ (`RetailDO`) | Ký nhận/Từ chối Biên bản `DMN` | Kê khai thuế, Biển số, Đăng kiểm, Tạo `DocRequest` | Xem xe ĐL mình + Đánh dấu xong Recall | Xem Công nợ của chính ĐL mình |
| **8. `WarrantyAuditor`** | Xem lý lịch toàn bộ VIN | Xem | Không | Xem `DMN` & Khiếu nại hư hỏng vận tải | Xem lịch sử ODO/Bảo dưỡng | **Thẩm định Duyệt/Từ chối Claim, Tạo Recall, Kiểm định RMA** | Báo cáo CPU & Gian lận BH |
| **9. `FinanceAccountant`** | Quản lý Master Giá bán, Bảng cước, Đại lý | Không | **Duyệt ngoại lệ Hạn mức Tín dụng DO** | Duyệt quyết toán Cước Nhà xe | Xuất Hóa đơn GTGT TT78 (`QinvoiceLite`) | **Quyết toán Claim (`Settle`), Đóng lô thanh toán** | **Full Doanh thu, Công nợ, Lãi gộp** |
| **10. `FleetManager`** | Quản lý Master Đội xe, Nhóm xe, Tài xế | Xem | Không | Không | **Full ODO, Nhiên liệu/EV, Bảo dưỡng định kỳ, Đăng kiểm đội xe** | Mở Claim / Hẹn lịch Recall cho xe đội | Báo cáo TCO/Km & Tiêu hao |
| **11. `ReadOnlyAuditor`** | Chỉ đọc + Xuất Excel/PDF (Mask PII nếu cần) | Chỉ đọc | Chỉ đọc | Chỉ đọc | Chỉ đọc | Chỉ đọc | Toàn bộ BI (Read-only) |

### 5.2. 12 Quy tắc Tự động hóa (Automation Rules) & Kiểm soát SLA

1. **Sinh mã Chứng từ Bất trùng (Atomic Sequence)**: Thay thế hoàn toàn `DateTime.Now.ToString("yyMMddHHmmss")` bằng bộ đếm tuần tự theo ngày/tháng trên DB (VD: `DO-2612-000142` dùng `Sequence` / atomic table lock) hoặc `ULID`/`Prefix + yyyyMM + 6-digit sequence`, loại bỏ 100% lỗi HTTP 500 trùng khóa khi chạy đồng thời.
2. **Cổng Chặn Tự động (Hard Gates) khi Xuất Kho / Phân bổ**: Tự động reject API với HTTP `422 Unprocessable Entity` kèm mã lỗi nghiệp vụ rõ ràng nếu VIN dính 1 trong 4 điều kiện: `PdiStatus != "Passed"`, có `VehicleRecall` loại `SafetyStopSale` đang `Open`, đang bị khóa bởi DO/Transfer/Retrieve mở khác, hoặc Đại lý nhận vượt `CreditLimitVnd` khi chưa có `CreditOverride`.
3. **Tự động Hủy Giữ chỗ (`ReservationExpiryJob` chạy mỗi 15 phút)**: Quét các `VehicleReservation` hết hạn `ExpiresAt < UtcNow` → tự động chuyển về `DealerStock`/`InStock`, ghi `VehicleEvent`, gửi thông báo cho Sales đại lý.
4. **SLA Điều vận & Giao nhận (`LogisticsSlaJob`)**: Nếu `TransportRequest` trạng thái `Pending` > 12h hoặc `InTransit` quá `EstimatedArrival + 6h` → tự động đánh cờ `SlaBreached = true`, gửi cảnh báo cho `LogisticsCoordinator`. Nếu `DeliveryMinutes` nằm ở `Draft`/`Inspected` quá 24h sau khi xe đến bãi đại lý → nhắc nhở `DealerPrincipal`.
5. **SLA Bảo hành & Tự động Phê duyệt Cấp 1**: Claim hợp lệ dưới ngưỡng chính sách (`<= 5tr đ`, đúng ODO, không thuộc vật tư tiêu hao, xe không dính tai nạn) được hệ thống gợi ý/chuyển thẳng sang trạng thái `PreApproved` chờ kiểm tra chéo; quá 48h ở trạng thái `Submitted` không có người thẩm định tự động leo thang (`Escalate`) lên Trưởng bộ phận Bảo hành.
6. **SLA Giao Tài liệu (`DocRequestSlaJob`)**: Từ lúc `Approved`, nếu sau 48h chưa có `TrackingNo` chuyển sang `Shipped` → cảnh báo đỏ tại Dashboard Kho hồ sơ.
7. **Nhắc hạn Đăng kiểm & Bảo hiểm (`ComplianceReminderJob` chạy hàng ngày 07:00 ICT)**: Cảnh báo trước **30 ngày / 15 ngày / Quá hạn** đối với `InspectionExpiryDate`, `RoadFeeExpiryDate`, `InsuranceExpiryDate`, và `Driver.LicenseExpiry` / `CarrierTruck.InspectionExpiry`.
8. **Nhắc Bảo dưỡng Định kỳ Tự động (`MaintenanceTriggerJob`)**: Mỗi khi cập nhật `OdoKm` từ bất kỳ nguồn nào (`DMN`, `WarrantyClaim`, `OdoFuelLog`, `RecallDone`), tự động đối chiếu `MaintenancePlans` → nếu `CurrentOdo >= NextDueKm - 500` hoặc `Today >= NextDueDate - 15d`, tạo phiếu nhắc bảo dưỡng (`DueSoon`) và cho phép đẩy lịch sang `MiniBooking`.
9. **Kiểm tra ODO Đơn điệu (`OdoMonotonicGuard`)**: Từ chối mọi giao dịch ghi ODO nhỏ hơn `Vehicle.CurrentOdoKm` (trừ trường hợp có phiếu điều chỉnh `OdoCorrectionRequest` do `WarrantyAuditor` phê duyệt kèm ảnh đồng hồ thực tế khi thay đồng hồ táp-lô bảo hành).
10. **Đồng bộ Trạng thái Chuỗi Chứng từ (`DomainEventDispatcher`)**: `DeliveryMinutes.Confirm` → tự động chốt `DeliveryOrderLine.Status = Delivered`, cập nhật `Vehicle.Status = DealerStock`, và nếu toàn bộ dòng của `DO`/`TransportRequest` đã xong → tự động chốt `DO = Delivered` / `TransportRequest = Completed` & tạo bút toán cước vận tải.
11. **Phát hành Hóa đơn GTGT TT78 Tự động/Bán tự động**: Ngay khi chốt `WholesaleDO` hoặc `RetailDO`, tạo bản ghi `TaxInvoiceIntent` hàng đợi đẩy sang `QinvoiceLite`/`MiniTVAN` với đầy đủ `<NMua>`, MST/CCCD, đơn giá, thuế suất VAT (10% hoặc 8% theo Nghị quyết giảm thuế GTGT hiện hành nếu áp dụng).
12. **Tự động Cảnh báo Tồn kho Lâu (`AgingAlertJob`)**: Tự động gắn nhãn `SlowMoving` cho xe `InStock`/`DealerStock` > 60 ngày và `CriticalAging` > 90 ngày, đề xuất điều chuyển (`StockTransfer`) sang khu vực có nhu cầu cao.

### 5.3. Tuân thủ Pháp luật Việt Nam 2026 & Bảo mật Hạ tầng

- **Định danh Biển số (Thông tư 24/2023/TT-BCA & Thông tư 79/2024/TT-BCA)**: Hệ thống quản lý biển số theo **Chủ sở hữu (`CitizenId` / `TaxCode`)** song song với `VIN`. Khi thực hiện `TransferOwnership` (sang tên), hệ thống không chuyển biển số định danh cho chủ mới mà tự động đánh dấu biển cũ sang trạng thái `RevokedHeld5Years` (lưu kho định danh 5 năm cho chủ cũ), yêu cầu chủ mới gắn biển định danh của mình hoặc bấm biển mới (ngoại trừ biển trúng đấu giá có cờ `IsAuctionPlate = true`).
- **Miễn Đăng kiểm Lần đầu & Chu kỳ Kiểm định (Thông tư 47/2024/TT-BGTVT hiệu lực từ 01/2025 – 2026)**: Tách riêng quy trình **Lập hồ sơ miễn kiểm định lần đầu** cho xe mới sản xuất/nhập khẩu không quá 2 năm (chỉ kiểm tra đối chiếu số khung/số máy và hồ sơ, cấp tem + giấy chứng nhận ngay không cần đưa xe qua dây chuyền cơ học), tự động tính đúng chu kỳ 36/24/12 tháng tùy loại xe cá nhân hay kinh doanh vận tải.
- **Triệu hồi & Bảo vệ Quyền lợi Người tiêu dùng**: Mọi chiến dịch `RecallCampaign` lưu mã thông báo Cục Đăng kiểm VN, danh sách VIN xuất xưởng, nhật ký liên lạc chủ xe (Email/SMS/ZNS log) và cho phép xuất ngay **Bảng kê Tiến độ Triệu hồi Định kỳ** theo mẫu nộp cơ quan quản lý.
- **Hóa đơn Điện tử (Nghị định 123/2020/NĐ-CP & Thông tư 78/2021/TT-BTC — Chuẩn XML 2.1.0 + XAdES-BES + Hilo)**: Không cho phép hoàn tất giao dịch `RetailDelivered` trên hóa đơn doanh nghiệp nếu thiếu MST/CCCD/Địa chỉ người mua `<NMua>`; tích hợp xem trước XML và đẩy Hilo UAT/Prod.
- **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP)**: Cổng công khai `/api/lookup` tuyệt đối **không trả về** `OwnerName`, `OwnerPhone`, `CitizenId`, `PlateNo` đầy đủ; chỉ trả thông tin kỹ thuật xe, tình trạng bảo hành còn hạn/hết hạn và cảnh báo triệu hồi mở (nếu cần xác thực chủ xe, phải nhập 4 số cuối CCCD/SĐT để mở khóa).
- **Chống OOM trên Render Free 512MB & An toàn Vận hành**:
  - Thay `QuestPDF` (đang kéo `SkiaSharp` native có nguy cơ tràn RAM 512MB khi in nhiều PDF liên tiếp) bằng **`PdfSharpCore`** thuần managed C# (0 MB native heap) + font `DejaVu Sans` trên Linux Docker.
  - Bổ sung vào `Dockerfile`: `ENV DOTNET_PROCESSOR_COUNT=1 DOTNET_GCServer=0 DOTNET_GCHeapHardLimit=0x10000000 DOTNET_TieredPGO=0`.
  - Mọi câu truy vấn sử dụng EF Core parameterized; không bao giờ log secret (`ApiKey`, `Jwt`, `CONNECTION_STRING`, `REDIS_URL`), và **tuyệt đối không xuất hiện nhãn hiệu legacy nội bộ** trên bất kỳ giao diện, file PDF, Excel hay XML nào.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / WAVE 2 / WAVE 3)

### 6.1. DB Schema Delta (EF Core 8 + PostgreSQL + SQLite)

#### A. Các cột bổ sung vào Bảng Hiện có
- **`Vehicles`**:
  - Mở rộng `VehicleStatus` thành 10+1 trạng thái: `PortArrival=0, PdiPending=1, PdiRework=2, InStock=3, Allocated=4, Reserved=5, InTransit=6, DealerStock=7, RetailDelivered=8, ActiveFleet=9, Decommissioned=10` (viết script migrate map giá trị cũ `0->3, 1->4, 2->6, 3->8`).
  - Thêm cột: `SpecId (FK)`, `ColorId (FK)`, `CurrentStorageId (FK)`, `CurrentDealerId (FK)`, `CurrentOwnerId (FK)`, `FuelType`, `BatteryCapacityKwh`, `BatterySohPct`, `CurrentOdoKm (int)`, `WholesaleCost (decimal)`, `WholesalePrice (decimal)`, `MsrpPrice (decimal)`, `PortArrivalDate`, `CustomClearanceNo`, `CocNo`, `IsSafetyRecallHold (bool)`, `ReservedUntil`, `ReservedByDealer`, `EvWarrantyEnd`, `WarrantyKmLimit`, `TaxInvoiceNo`, `TaxInvoiceLookupCode`, `RowVersion (byte[]/xmin)`.
- **`DeliveryOrders` & `DeliveryOrderLines`**:
  - Thêm trên Header: `OrderType` (`Wholesale` | `Retail`), `CreditOverrideBy`, `CreditOverrideReason`, `TotalAmount`, `PaymentStatus`, `CancelledAt`, `CancelReason`, `TransportRequestId (FK)`.
  - Thêm trên Line: `UnitPrice`, `LineStatus` (`Pending` | `InTransit` | `Delivered` | `RejectedPartial`), `DeliveryMinutesId (FK)`.
- **`WarrantyClaims`**:
  - Thêm: `OdoKm`, `OpCode`, `FrtHours`, `ApprovalTier (1|2)`, `ApprovedByTier1`, `ApprovedByTier2`, `RequiresRma (bool)`, `RmaStatus` (`None` | `PendingReturn` | `ReceivedAtOem`), `SettlementBatchId (FK)`, `EvidencesJson`.
- **`RecallCampaigns` & `VehicleRecalls`**:
  - Thêm: `Severity` (`SafetyStopSale` | `ServiceAction`), `VrNoticeNo` (Số công văn Cục ĐK), `DueDate`, `StandardPartsJson`, `StandardLaborHours`, `AssignedDealerCode`, `RepairOrderNo`, `ClaimNo`.
- **`DeliveryMinutes`**:
  - Thêm: `InspectionOutcome` (`Clean` | `MinorDamageAccepted` | `Rejected`), `DamageClaimNo`, `PhotoUrlsJson`, `SignatureDeliveredHash`, `SignatureReceivedHash`.
- **`VehicleEvents`**:
  - Thêm: `ActorUserId`, `ActorEmail`, `ActorRole`, `CorrelationId`, `SourceDocType`, `SourceDocNo`, `OdoKm`.

#### B. 18 Nhóm Bảng Mới Cần Thêm (`AppDbContext`)
1. `CarModelMasters` & `CarSpecMasters` (Master Dòng xe & Phiên bản)
2. `ColorMasters` (Master Màu sắc)
3. `StorageYards` (Master Kho bãi)
4. `Dealers` (Master Đại lý & Hạn mức Công nợ/Floorplan)
5. `Transporters` (Master Đơn vị Vận tải)
6. `CarrierTrucks` & `CarrierDrivers` (Master Xe lồng & Tài xế)
7. `TransportRoutes` (Master Tuyến & Bảng cước)
8. `PdiChecklistTemplates`, `PdiInspectionRecords` & `PdiReworkOrders` (Template, Kết quả kiểm tra chi tiết & Xử lý lỗi PDI)
9. `VehicleReservations` (Phiếu Đặt cọc giữ xe có TTL)
10. `VehicleOwners` & `VehicleOwnerHistories` (Hồ sơ Chủ xe & Lịch sử chuyển nhượng/Thu hồi biển định danh)
11. `VehicleRegistrations` & `VehicleInspections` (Hồ sơ Trước bạ/Biển số & Sổ Đăng kiểm/Phí đường bộ/BH)
12. `WarrantyPolicies`, `FrtLaborRates` & `WarrantySettlementBatches` (Chính sách BH, Đơn giá FRT, Lô quyết toán)
13. `TransitDamageClaims` (Khiếu nại hư hỏng vận chuyển đòi nhà xe)
14. `RegistrationCenters` & `RegFeeSchedules` (Master Trung tâm ĐK & Biểu phí tỉnh)
15. `FleetGroups`, `FleetAssignments` & `OdoFuelLogs` (Quản lý Đội xe, Tài xế đội, Nhật ký ODO & Nhiên liệu/Sạc EV)
16. `MaintenancePlans` & `MaintenanceSchedules` (Định mức & Lịch bảo dưỡng định kỳ từng VIN)
17. `TaxInvoiceIntents` (Hàng đợi & Nhật ký đồng bộ Hóa đơn Điện tử TT78 / Hilo)
18. `DocumentSequences` (Bảng sinh mã tuần tự chống trùng khóa đa luồng)

### 6.2. API Endpoints Delta (Chuẩn REST `/api/v1/...`)

- **Master Data CRUD + Export (`/api/v1/masters/...`)** — Mọi endpoint GET hỗ trợ `?search=&page=1&pageSize=15&sort=` và có cặp `/export.xlsx`, `/export.pdf`:
  - `/api/v1/masters/models`, `/api/v1/masters/specs`, `/api/v1/masters/colors`, `/api/v1/masters/storages`, `/api/v1/masters/dealers`, `/api/v1/masters/transporters`, `/api/v1/masters/trucks`, `/api/v1/masters/drivers`, `/api/v1/masters/routes`, `/api/v1/masters/pdi-templates`, `/api/v1/masters/warranty-policies`, `/api/v1/masters/frt-rates`, `/api/v1/masters/reg-centers`, `/api/v1/masters/fee-schedules`, `/api/v1/masters/owners`, `/api/v1/masters/fleets`, `/api/v1/masters/maintenance-plans`.
- **Vòng đời VIN & PDI nâng cao (`/api/v1/vehicles/...`)**:
  - `POST /api/v1/vehicles/{vin}/pdi-checklist` (Lưu bảng điểm từng hạng mục + tự sinh `PdiReworkOrder` nếu Fail)
  - `POST /api/v1/vehicles/{vin}/pdi-rework/{orderNo}/complete`
  - `POST /api/v1/vehicles/{vin}/reserve` & `DELETE /api/v1/vehicles/{vin}/reserve`
  - `POST /api/v1/vehicles/{vin}/retail-deliver` (Bàn giao khách cuối + kích hoạt BH + đẩy hàng đợi hóa đơn TT78)
- **Giao xe, Vận tải & Giao nhận Liên thông**:
  - `POST /api/v1/delivery-orders/{doNo}/approve`, `/cancel`, `/credit-override`
  - `POST /api/v1/delivery-minutes/{dlvMnNo}/partial-resolve` (Xác nhận dòng đạt & tách/thu hồi dòng lỗi)
  - `POST /api/v1/damage-claims` & `/damage-claims/{no}/{approve|settle}`
  - `POST /api/v1/transport-requests/{no}/freight-settle`
- **Đăng ký Biển số, Đăng kiểm & Fleet Tracking**:
  - `POST /api/v1/vehicles/{vin}/registration` (Lưu trước bạ, biển định danh, cà-vẹt)
  - `POST /api/v1/vehicles/{vin}/inspection` (Lưu miễn ĐK lần đầu / sổ ĐK định kỳ + BH TNDS)
  - `POST /api/v1/vehicles/{vin}/transfer-ownership` (Đổi chủ + tự động thu hồi biển định danh cũ TT79)
  - `GET/POST /api/v1/fleets/{fleetCode}/assignments`, `POST /api/v1/vehicles/{vin}/odo-fuel-logs`, `GET/POST /api/v1/vehicles/{vin}/maintenance-schedules`
- **Hóa đơn TT78 / Hilo & Quyết toán Bảo hành**:
  - `POST /api/v1/claims/{claimNo}/rma-receive`, `POST /api/v1/claims/settlement-batches`
  - `POST /api/v1/invoices/tt78/{refType}/{refNo}/preview-xml`, `POST /api/v1/invoices/tt78/{refType}/{refNo}/submit-hilo`
- **Báo cáo BI & Export Toàn diện (`/api/v1/reports/...` & `/api/v1/export/...`)**:
  - 10 endpoints `/api/v1/reports/{aging|pdi-fpy|wholesale-revenue|logistics-otd|dealer-ar|compliance-radar|warranty-cpu|recall-progress|fleet-tco|docreq-sla}` (mỗi report có `/export.xlsx` và `/export.pdf`) + Export PDF từng chứng từ (`do/{no}.pdf`, `minutes/{no}.pdf`, `transport/{no}.pdf`, `claim-batch/{no}.pdf`, `recall/{code}.pdf`).

### 6.3. Kiến trúc React SPA 100% (`clientapp/`)

Xóa bỏ toàn bộ mã JS/HTML tĩnh trong `wwwroot/index.html` (chỉ giữ duy nhất 1 file shell `wwwroot/index.html` do Vite build từ `clientapp/` sinh ra, tuyệt đối không dùng `<iframe>`, không HTML/Razor phụ):

```text
clientapp/
├── package.json              # React 18, TypeScript, Vite, React Router, Lucide Icons, Recharts
├── vite.config.ts            # build.outDir = '../wwwroot', emptyOutDir: true
└── src/
    ├── api/                  # Fetch client (JWT cookie/header, Idempotency-Key, blob download .xlsx/.pdf)
    ├── auth/                 # AuthContext (MiniSSO session, RBAC role & dealer_code guard)
    ├── components/
    │   ├── AppShell.tsx      # Topbar + Nút Toolbar luôn hiển thị [Xuất Excel (.xlsx)] [In / Tải PDF] [XML TT78 / Hilo]
    │   ├── EnterpriseTable.tsx # Bảng chuẩn: Search, Multi-filter, Sort, Phân trang bắt buộc 15/25/50, Empty/Error state
    │   ├── ExportToolbar.tsx # Bộ nút Export sống gắn mọi màn hình danh sách & chi tiết
    │   ├── XmlTt78Modal.tsx  # Modal xem trước XML TT78 2.1.0 + 12 tiêu chí + Test đẩy Hilo UAT
    │   └── StatusStepper.tsx # Stepper trực quan 10 trạng thái vòng đời VIN
    └── pages/
        ├── overview/         # ExecutiveDashboardPage, PublicVinLookupPage
        ├── inventory/        # VehiclesPage, VehicleDossierDrawer, PdiChecklistPage, PdiReworkPage, DeliveryOrdersPage, StockTransfersPage
        ├── logistics/        # TransportRequestsPage, DeliveryMinutesPage, TransitDamageClaimsPage, CarRetrievesPage
        ├── compliance/       # RegistrationAndPlatesPage, PeriodicInspectionsPage, TaxInvoicesTt78Page
        ├── aftersales/       # WarrantyClaimsPage, RmaSettlementPage, RecallCampaignsPage, DocRequestsPage
        ├── fleet/            # FleetDashboardPage, OdoFuelLogsPage, MaintenanceSchedulePage
        ├── reports/          # 10 trang BI Reports có biểu đồ + drill-down + Export Excel/PDF
        └── masters/          # 12 trang Master Data dùng chung Data-Driven MasterCrudPage + Export
```

### 6.4. Kế hoạch Triển khai 3 Đợt (Waves)

| Đợt | Mục tiêu & Hạng mục Thực thi | Tiêu chí Nghiệm thu (Definition of Done) |
|---|---|---|
| **Wave 1 (Tuần 1–2): Nền móng React SPA, Master Data, State Lock & An toàn Render** | 1. Khởi tạo `clientapp/` (Vite + React + TS), dọn bỏ HTML tĩnh `wwwroot/index.html`, chuyển 11 màn hình cũ sang React có phân trang `15/25/50` và nút Excel/PDF ngay trên Header trang chủ & mọi bảng.<br>2. Xây dựng 12 bảng + 12 màn hình Master Data cốt lõi, sửa toàn bộ lỗi UI (`retrieves` thiếu nút tạo, `transports` sai `vinCount`, `recalls` hardcode `VN001`).<br>3. Nâng cấp `VehicleService` (Atomic `DocumentSequences`, chặn `Pending` PDI & `SafetyStopSale` Recall, khóa VIN chống đụng độ chứng từ, RBAC policies & Dealer-scoping).<br>4. Thay `QuestPDF` bằng **`PdfSharpCore`** + cập nhật `Dockerfile` chống OOM Render 512MB. | - `npm run build` 0 lỗi, 0 file HTML/iframe phụ.<br>- `dotnet build -c Release -p:LangVersion=12.0` & `dotnet test` pass 100%.<br>- Live Chrome `1440×900` 0 lỗi console/HTTP, nút Excel/PDF hiện ngay 1s đầu, file PDF tiếng Việt đọc rõ. |
| **Wave 2 (Tuần 3–4): Liên thông Nghiệp vụ Sâu, Đăng ký/Đăng kiểm VN 2026 & Bảo hành Đa cấp** | 1. Tách `WholesaleDO` vs `RetailDO`, liên thông 2 chiều `DO ↔ TransportRequest ↔ DeliveryMinutes` kèm `Partial Delivery` & `TransitDamageClaim`.<br>2. Hoàn thiện **PDI Checklist đa điểm + `PdiReworkOrder`**.<br>3. Xây dựng phân hệ **Đăng ký Biển số Định danh (TT24/TT79) & Sổ Đăng kiểm (TT47/2024)** + Lưu lịch sử chủ xe.<br>4. Nâng cấp **Bảo hành 2 cấp duyệt + FRT + RMA + Settlement Batch** & kết nối hàng đợi **XML TT78 / Hilo** (`TaxInvoiceIntents`). | - Test tích hợp đầy đủ các nhánh ngoại lệ: Giao 1 phần bị hỏng trên xe lồng, sang tên thu hồi biển định danh, bảo hành vượt hạn mức cần RMA, xuất XML TT78 đạt chuẩn 12 tiêu chí. |
| **Wave 3 (Tuần 5–6): Fleet Tracking, 10 Báo cáo BI, Automation Engine & Tích hợp Hệ sinh thái** | 1. Xây dựng hoàn chỉnh phân hệ **Fleet Tracking** (Đội xe, Nhật ký ODO/Nhiên liệu/Pin EV, ODO Monotonic Guard, Lịch bảo dưỡng định kỳ, TCO/km).<br>2. Xây dựng **10 Báo cáo BI** với Drill-down VIN & Export Excel đa sheet / PDF.<br>3. Kích hoạt **12 Automation Background Jobs & SLA Escalation** + Đồng bộ liên app (`MiniSales`, `MiniParts`, `MiniBooking`, `QinvoiceLite`).<br>4. Chạy Stress Test sinh PDF liên tiếp trên môi trường giới hạn RAM 512MB + Kiểm định Live 10 luồng. | - 10/10 báo cáo BI chạy chuẩn số liệu DB thật.<br>- Không OOM khi xuất 20 file PDF liên tiếp trên Render Free 512MB.<br>- Live Chrome `1440×900` không tràn ngang trên toàn bộ ~40 màn hình React. |
