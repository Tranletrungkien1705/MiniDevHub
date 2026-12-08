# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP TOÀN DIỆN — MINIWMS (ENTERPRISE WMS)

> **Phạm vi kiểm toán:** Toàn bộ mã nguồn dự án `MiniWMS` đối chiếu 1:1 với hệ thống nguồn `2020.3.Skycic.Inventory` (`Dev/V10`) và chuẩn Enterprise WMS đa kho (Multi-Warehouse / Multi-Tenant).
> **Định hướng kiến trúc đích:** 100% Pure React SPA (`clientapp/` + Vite) · .NET 8 Minimal API & REST Controllers · PostgreSQL (Neon) / SQLite · Xuất Excel (`ClosedXML`) & PDF tiếng Việt thuần managed (`PdfSharpCore`, chống OOM trên Render Free 512MB).

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

| Hạng mục | Thực tế đo đếm trên mã nguồn | Mục tiêu Enterprise WMS 2026 |
|---|---|---|
| **Số Entity / DbSet hiện tại** | **94 Entity Classes** (`94 DbSet<>` trong `AppDbContext` + `TurboBWave5..8DbContext`) + **3 Enums** | Hợp nhất mô hình Kho–Vị trí–Lô–Serial–Kế toán giá vốn, bổ sung **18 bảng lõi còn thiếu** (tổng ~112 entities chuẩn hóa) |
| **API Routes hiện có** | **887 endpoints** (20 `[ApiController]` = 558 actions, 15 MVC/Hybrid controllers = 250 actions, 79 Minimal APIs) | Chuẩn hóa RESTful `/api/v1/...`, gỡ bỏ 15 MVC controller trả View HTML, bật `[Authorize]` + RBAC Policy 100% |
| **Màn hình UI hiện tại** | **10 file `.jsx`** (`clientapp/src/pages/`), **42 route SPA** (9 cố định + 33 `CATALOG_REGISTRY`), **26 báo cáo**, **185 mục đối chiếu**; còn tồn **223 `.cshtml`** + **18 `.html`** | **100% Pure React SPA**, xóa bỏ toàn bộ 223 `.cshtml` & 18 `.html`, nâng cấp đầy đủ cột 1:1 cho từng Master & màn hình vận hành |
| **Điểm trưởng thành nghiệp vụ** | **`4.2 / 10`** *(Dữ liệu bảng nhiều nhưng đứt gãy luồng lõi, thiếu kiểm soát tồn Bin/Lô/Serial khi xuất, 0 bảo mật RBAC thực thi)* | **`9.5+ / 10`** *(Chuẩn Enterprise WMS: ASN/PO → QC → Putaway → Reserve → Wave Pick/Pack/Ship → POD → TT78 & Sổ giá vốn)* |

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1 Kiểm kê chính xác tài sản mã nguồn hiện hữu (`MiniWMS`)

1. **Tầng Dữ liệu (`Models/` & `Data/`)**:
   - **9 file Model**: `Entities.cs` (66 classes + 3 enums), `TurboBEntities.cs` (6), `TurboBWave2Entities.cs` (4), `TurboBWave3Entities.cs` (1), `TurboBWave4Entities.cs` (9), `TurboBWave5Entities.cs` (2), `TurboBWave6Entities.cs` (2), `TurboBWave7Entities.cs` (5), `TurboBWave8Entities.cs` (2) — **tổng 94 Entity Classes** và **3 Enums** (`DocType`, `DocStatus`, `InvFormStatus`).
   - **5 DbContext**: `AppDbContext.cs` (83 `DbSet`) và 4 partial contexts `TurboBWave5..8DbContext.cs` (11 `DbSet`) — tổng **94 `DbSet`**.
2. **Tầng Dịch vụ & API (`Services/`, `Controllers/`, `Endpoints/`)**:
   - **23 file Services**: `WmsService.cs`, `InvOperationsService.cs`, `MediaAndOutModalService.cs`, `Wave2Service`..`Wave10Service`, `TurboBService`, `TurboBWave2Service`..`TurboBWave8Service`, `WmsExportService.cs`, `FleetObs.cs`, `Ui.cs`.
   - **35 Controllers + 2 Endpoint classes + `Program.cs`**:
     - `20` `[ApiController]` chứa `558` HTTP attributes.
     - `15` MVC/Hybrid Controllers chứa `250` HTTP attributes và trả về Razor `View(...)`.
     - `79` Minimal API routes (`MasterCatalogEndpoints.cs`, `ExportEndpoints.cs`, `Program.cs`).
3. **Tầng Giao diện (`clientapp/src/`, `Views/`, `wwwroot/screens/`)**:
   - **React SPA (`clientapp/src/pages/`)**: Có đúng **10 file trang** (`DashboardPage.jsx`, `InvInPage.jsx`, `InvOutPage.jsx`, `InvMoveOrdPage.jsx`, `InvAuditPage.jsx`, `InventoryStockPage.jsx`, `ReportsHubPage.jsx`, `MediaLibraryPage.jsx`, `GenericModulePage.jsx`, `AllScreensPage.jsx`).
   - **Phân bố route trong `App.jsx`**: 9 tuyến cố định (`/`, `/inv-in`, `/inv-out`, `/move-ord`, `/inv-audit`, `/stock`, `/media`, `/reports`, `/all-screens`) + `/catalog/:moduleId` ánh xạ **33 mục** trong `CATALOG_REGISTRY` (6 nghiệp vụ mở rộng + 27 Master Data), cùng **26 báo cáo** trong `REPORTS_CATALOG` (`reportsCatalog.js`) và **185 dòng** danh mục đối chiếu `SCREENS_CATALOG_185` (`screensCatalog185.js`).
   - **Tàn dư Legacy UI (vi phạm chuẩn 100% React SPA)**: Còn **223 file `.cshtml`** trong `Views/` (55 thư mục con) và **18 file `.html`** + `_screen-kit.css/_screen-kit.js` trong `wwwroot/screens/`. Thậm chí `AllScreensPage.jsx` còn chứa `MASTER_HTML_MAP` và nút bấm mở trực tiếp `/screens/index.html` và `/screens/*.html`!

### 1.2 Đánh giá Điểm trưởng thành Nghiệp vụ (`4.2 / 10`)

| Trụ cột đánh giá | Điểm | Lý do chấm điểm thực tế trên code |
|---|---:|---|
| 1. Mô hình Dữ liệu & Toàn vẹn Tham chiếu | **5.5/10** | Port được 94 bảng nhưng bị **Split-Brain** giữa `Warehouses` và `MstInventories`; thiếu hẳn 7 bảng Lô/Serial Xuất kho, Lô/Serial Trả NCC, Block tồn, Tồn chốt kỳ tháng. |
| 2. Luồng Nghiệp vụ & Máy Trạng thái | **4.5/10** | Có state cơ bản cho Nhập/Xuất/Trả hàng/Chuyển kho/Kiểm kê, nhưng Xuất kho không trừ Lô/Serial/FEFO/Block, Chuyển kho thiếu pha In-Transit, Xuất chéo sửa trực tiếp chứng từ `Posted`. |
| 3. Bảo mật, RBAC & Kiểm soát Truy cập | **1.5/10** | **0 endpoint** trong 35 Controllers gắn `[Authorize]`; `SysAccess` và `MstUserMapInventory` chỉ là CRUD trang trí, không hề chặn quyền theo User/Kho lúc gọi API; thiếu Audit Log bất biến. |
| 4. React SPA Purity & Master Data 1:1 | **3.5/10** | Còn 223 `.cshtml` & 18 `.html`; `GenericModulePage.jsx` cắt cứng chỉ hiển thị 8 cột (`keys.slice(0, 8)`); `Pager` khóa cứng 15 dòng/trang; thiếu UI Lô/Serial/QR/Putaway/Packing trên trang Nhập-Xuất. |
| 5. Báo cáo BI, Giá vốn & Kế toán | **4.0/10** | Có 26 báo cáo dạng bảng kê, nhưng định giá tồn dùng `Product.CostPrice` tĩnh thay vì `InvCostPriceHist`; chưa có Turnover/ABC-XYZ/FEFO Aging/OTIF/Shrinkage/COGS. |
| 6. Tuân thủ VN 2026, Hạ tầng & Tích hợp | **3.5/10** | Dùng `QuestPDF` (rủi ro OOM native SkiaSharp trên Render 512MB); chưa nối HĐĐT TT78; tích hợp `MiniTrace`/`MiniStamp` chỉ gửi dòng hàng đầu tiên và nuốt lỗi `catch {}`; còn 25 vị trí chuỗi thương hiệu cũ cần dọn sạch. |
| **TỔNG ĐIỂM TRƯỞNG THÀNH** | **4.2 / 10** | **Nền bảng có độ phủ khá, nhưng phần "xương sống vận hành & kiểm soát doanh nghiệp" quá mỏng để chạy sản xuất thật.** |

### 1.3 Chẩn đoán thẳng thắn 8 lỗ hổng chí mạng khiến logic hiện tại quá mỏng

1. **Tồn kho tính cộng dồn thô trên `DocLines`, đứt gãy hoàn toàn Lô – Serial – Vị trí Bin – Trạng thái OK/NG**:
   - `WmsService.BalancesAsync` chỉ `GroupBy` trên `StockDocLines` ở mức `WarehouseId`. Khi duyệt **Nhập kho** (`InvOperationsService.ApproveInvInAsync`), hệ thống có cộng vào `InvBalanceLots` & `InvBalanceSerials`. Tuy nhiên, khi duyệt **Xuất kho** (`ApproveInvOutAsync`), hệ thống **chỉ gọi `wms.PostDocAsync(docId)`** — **HOÀN TOÀN KHÔNG kiểm tra hay trừ `InvBalanceLots` / `InvBalanceSerials`**, không kiểm hạn sử dụng (FEFO), không kiểm trạng thái hàng lỗi (`FlagNg`) hay hàng bị khóa/giữ (`QtyBlockOk`).
   - Thiếu 7 thực thể lõi từ nguồn `2020.3.Skycic.Inventory`: `InvF_InventoryOutInstLot`, `InvF_InventoryOutInstSerial`, `InvF_InventoryReturnSupInstLot`, `InvF_InventoryReturnSupInstSerial`, `Inv_InventoryBalanceMonth`, `Mst_InventoryBlock`, `Mst_MoveOrdType`.
   - `WmsService.CancelDocAsync` không kiểm tra trạng thái `Draft` — nếu gọi thẳng trên phiếu `Posted`, nó xóa thẳng biến động khỏi `BalancesAsync` thay vì lập **Phiếu đảo (Reversal)**, phá vỡ toàn bộ sổ kho lịch sử!
2. **Split-Brain giữa `Warehouses` và `MstInventories`**:
   - Toàn bộ bảng giao dịch (`StockDoc`, `InvAudit`, `InvMoveOrd`, `InvReturnSup`, `InvCusReturn`, `InvCostPriceHist`) trỏ FK tới `Warehouses` (chỉ có 4 trường phẳng: `Code`, `Name`, `Address`, `Keeper`).
   - Trong khi đó `MstInventories` (cây kho phân cấp cha–con, cấp kho `LEAF`/`AREA`/`BIN`, loại kho, mã GLN, GPS) và `MstUserMapInventories` lại dùng chuỗi `InvCode` đứng độc lập, không liên kết FK với `Warehouses`. Người dùng tạo kho mới ở `Mst_Inventory` sẽ **không thể chọn để Nhập/Xuất**!
3. **Lỗ hổng sửa chứng từ ĐÃ GHI SỔ và tính toán giá vốn giả tạo**:
   - `Wave3Service.SaveAndApprExportCrossAsync` cho phép ghi đè `CustomerCode` và xóa/giảm số lượng `DocLines` trực tiếp trên `StockDoc` đã ở trạng thái `Posted` (`DocStatus.Posted`), vi phạm nghiêm trọng chuẩn kiểm toán chứng từ kho.
   - `Wave4Service.CalcCostPriceHistAsync` tính giá vốn bình quân gia quyền cuối kỳ để lưu vào `InvCostPriceHist`, nhưng **không bao giờ đẩy ngược `UpInv` vào `StockDocLine` xuất kho** (COGS), và toàn bộ báo cáo tồn (`RptInvBalance`, `RptInOutInv`) vẫn lấy `p.CostPrice` tĩnh trên `Products`!
4. **Thiếu hoàn toàn chuỗi thực thi kho vật lý (Physical Execution)**:
   - Không có **Đơn đặt hàng mua (PO) / Thông báo giao hàng trước (ASN)** để đối chiếu 3 chiều khi nhận hàng.
   - Không có **KCS / QC đầu vào** (`Pass / Quarantine NG / Return`) — hàng lỗi nhập thẳng vào tồn khả dụng OK.
   - Không có **Putaway Strategy** (gợi ý vị trí kệ trống theo tải trọng/nhóm hàng/nhiệt độ).
   - Duyệt `SalesOrder` / `SerRo` **không tự động Reserve (giữ chỗ `QtyBlockOk`)**, dẫn đến nhiều phiếu xuất nháp bán vượt tồn khả dụng thực tế.
   - Thiếu **Wave/Batch Picking, Pick List theo lộ trình Bin, Đóng gói Carton/Box/SSCC, Bàn giao ĐVVC & POD (Proof of Delivery)**.
   - Điều chuyển kho (`InvMoveOrd`) cộng tồn thẳng vào kho đích ngay lúc duyệt xuất — không có pha **`IN_TRANSIT` (Hàng đang đi đường)** và xác nhận thực nhận tại kho đến (`Goods Receipt at Destination` + xử lý thiếu/vỡ dọc đường).
   - Kiểm kê (`InvAudit`) không khóa Bin/Kho trong lúc kiểm đếm (dẫn tới sai lệch số sổ sách do nhập/xuất chen ngang) và thiếu **ngưỡng phê duyệt chênh lệch (Variance Approval)**.
5. **Tê liệt Bảo mật & RBAC thực thi**:
   - Trong toàn bộ 35 Controllers và 79 Minimal APIs, chỉ có duy nhất `/api/whoami` gắn `.RequireAuthorization()`. Toàn bộ API nghiệp vụ (tạo/sửa/xóa/duyệt phiếu, đổi mật khẩu, xem user, phân quyền) đều **mở toang không kiểm JWT**.
   - Bảng `SysGroup`, `SysObject`, `SysAccess`, `MstUserMapInventory` đã có dữ liệu nhưng **không có Authorization Filter/Middleware** kiểm tra khi thực thi hành động; thủ kho chi nhánh A vẫn có thể thao tác dữ liệu kho chi nhánh B. Không có **Audit Log bất biến** (mọi thay đổi chỉ ghi đè 1 cặp `LogLuAt/LogLuBy`).
6. **React SPA "Vỏ mới ruột cũ" & cắt xén dữ liệu Master**:
   - `GenericModulePage.jsx` dùng `keys.slice(0, 8)` cắt bỏ hơn 80% cột nghiệp vụ của `Mst_Product` (~47 cột), `Mst_Customer` (~60 cột), `Mst_NNT` (~46 cột), `Mst_Inventory` (~25 cột).
   - `Pager` trong `UiKit.jsx` không có bộ chọn số dòng `15 / 25 / 50`.
   - `InvInPage.jsx` và `InvOutPage.jsx` không có tab/popup quản lý **Lô (`InvInLot`/`InvOutLot`), Serial (`InvInSerial`/`InvOutSerial`), QR xác thực (`InvInQr`/`InvOutQr`), Phân bổ kho-vị trí (`ShowTonKhoPhanBo`), Hồ sơ đính kèm (`InvOutAttachFile`), và Định mức Combo (`PrdBom`)**.
   - Còn tồn 223 `.cshtml` & 18 `.html` tĩnh gắn ngay trong SPA (`AllScreensPage.jsx`).
7. **Tích hợp hệ sinh thái rời rạc & không có cơ chế chống mất sự kiện**:
   - `WmsService.IssueStampsAsync` và `RecordTraceAsync` chỉ gửi `doc.Lines.FirstOrDefault()` (bỏ quên toàn bộ các dòng hàng thứ 2 trở đi trên phiếu nhiều SKU!) và dùng `catch { /* best-effort */ }` không có **Transactional Outbox / Retry**.
   - Endpoint `/api/ext/issue` (nhận đơn từ `MiniDMS`) tự lấy bừa kho đầu tiên (`db.Warehouses.OrderBy(w => w.Id).FirstOrDefaultAsync()`) thay vì định tuyến kho theo tỉnh/khu vực/tồn khả dụng.
   - Chưa có liên kết **Hóa đơn điện tử TT78 2.1.0 (`QinvoiceLite`)** và **Phiếu xuất kho kiêm vận chuyển nội bộ điện tử**.
8. **Rủi ro Vận hành & Thương hiệu**:
   - `WmsExportService.cs` dùng `QuestPDF` (SkiaSharp native heap) trên Render Free 512MB có nguy cơ gây OOM (`502/503`) khi in PDF liên tiếp; `Dockerfile` thiếu `DOTNET_PROCESSOR_COUNT=1` và `DOTNET_TieredPGO=0`.
   - Còn sót **25 vị trí chứa chuỗi thương hiệu cũ** trong dữ liệu seed/service/views/test cần dọn sạch tuyệt đối.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (E2E ENTERPRISE)

### 2.1 Sơ đồ Luồng Nghiệp vụ Đầu–Cuối (End-to-End WMS Flowchart)

```mermaid
flowchart TD
    %% NHAP KHO & PUTAWAY
    PO["1. Don mua PO / Lenh SX / ASN du kien nhap"] --> RCV["2. Tiep nhan Gate-in & Kiem dem thuc te (GRN Draft)"]
    RCV --> QCGATE{"3. KCS / QC Dau vao"}
    QCGATE -->|Dat chuan OK| PUTAWAY["4. Goi y Putaway vao Bin/Kệ + Gan Lo/HSD/Serial/QR"]
    QCGATE -->|Loi NG / Khong dat| QUAR["Khu cach ly NG (Quarantine Block)"]
    QUAR -->|Tra NCC| RTS["Phieu Xuat tra NCC (ReturnSup)"]
    QUAR -->|Tai che / Huy| SCRAP["Xuat huy / Xu ly phe lieu"]
    PUTAWAY -->|Duyet & Ghi so| LEDGER_IN["5. Tang Ton Kho (Bin + Lo + Serial) & Tinh Gia von BQGQ/FIFO"]

    %% TON KHO & DIEU PHOI NOI BO
    LEDGER_IN --> STOCK["6. So cai Ton kho da chieu: Avail / Reserved / BlockNG / InTransit"]
    STOCK -->|Lenh Dieu chuyen| MO_REQ["7a. Tao Lenh Dieu chuyen (Kho/Bin A -> Kho/Bin B)"]
    MO_REQ -->|Duyet Xuat| IN_TRANSIT["Trang thai IN_TRANSIT (Tru kho A, khoa hang di duong)"]
    IN_TRANSIT -->|Kho B Kiem dem & Nhan| MO_RCV{"Khop so luong?"}
    MO_RCV -->|Du 100%| LEDGER_IN
    MO_RCV -->|Thieu / Vo| DISCREPANCY["Bien ban Chenh lech Van tai & Boi thuong"]

    STOCK -->|Kiem ke dinh ky / ABC| CC_PLAN["7b. Tao Phieu Kiem ke & Khoa Bin (Freeze)"]
    CC_PLAN --> CC_COUNT["Kiem dem mu (Blind Count) theo Lo / Serial / Bin"]
    CC_COUNT --> CC_CHECK{"Vuot nguong lech?"}
    CC_CHECK -->|Trong nguong| CC_FINISH["FINISH: Sinh phieu IN/OUT dieu chinh & Mo khoa Bin"]
    CC_CHECK -->|Vuot nguong| CC_APPR["Giam doc Kho / Ke toan duyet chenh lech"] --> CC_FINISH

    STOCK -->|Lap rap / Tach Combo| KIT["7c. Lenh Kitting / De-kitting theo Prd_BOM"]
    KIT --> LEDGER_IN

    %% XUAT KHO & GIAO VAN
    SO["8. Don ban SO (MiniDMS) / Lenh sua chua RO / Yeu cau noi bo"] -->|Auto Reserve| RESERVE["9. Giu cho Ton (QtyBlockOk) theo FEFO / FIFO"]
    RESERVE -->|Gom don| WAVE["10. Tao Wave / Batch Picking List theo Lo trinh Bin"]
    WAVE --> PICK["11. Lay hang (Quet Bin -> Lo -> Serial -> QR)"]
    PICK -->|Bung Combo neu co| PACK["12. Dong goi Carton / SSCC, can nang, dan nhan"]
    PACK -->|Duyet Xuat kho| LEDGER_OUT["13. Tru Ton Kho + Ghi COGS + Outbox Dong bo"]
    LEDGER_OUT --> DISPATCH["14. Ban giao DVVC / Xe tai (Manifest) & POD"]
    DISPATCH -->|Thanh cong| DONE["Hoan tat giao hang & Phat hanh HDDT TT78 (QinvoiceLite)"]
    DISPATCH -->|Giao that bai / KH tra| RMA["15. Phieu KH Tra hang (RMA) -> KCS tai nhap OK/NG"]
    RMA --> QCGATE

    %% DONG BO HE SINH THAI
    LEDGER_IN -.->|Outbox Retry| ECO_IN["MiniTrace (Warehoused) + MiniStamp (Phat lo tem)"]
    LEDGER_OUT -.->|Outbox Retry| ECO_OUT["MiniTrace (Shipped) + QinvoiceLite (XML TT78) + MiniDMS"]
```

### 2.2 Máy Trạng thái (State Machines) & Ràng buộc Chuyển trạng thái

#### A. Luồng Nhập kho & Putaway (`PurchaseOrder / ASN → StockDoc[In] → QC → Putaway`)
- **Trạng thái**: `DRAFT` → `ARRIVED` (Đã tới cổng/cảng) → `COUNTED` (Đã kiểm đếm) → `QC_PENDING` → `QC_PASSED` / `QC_PARTIAL` / `QC_REJECTED` → `PUTAWAY_ASSIGNED` → `POSTED` (Ghi sổ tăng tồn chính thức) | `CANCELLED` | `REVERSED` (Đảo sổ bằng phiếu đối ứng).
- **Guard bắt buộc**:
  - Đối chiếu 3 chiều: `Qty_Receipt <= Qty_PO * (1 + OverDeliveryTolerance%)`.
  - Nếu `Product.FlagLot == true`: Bắt buộc đủ `InvInLots` với `ProductLotNo`, `ProductionDate`, `ExpiredDate` (`ExpiredDate > Today + MinShelfLifeDays`), tổng SL Lô `==` SL dòng phiếu.
  - Nếu `Product.FlagSerial == true`: Bắt buộc đủ `InvInSerials`, không trùng Serial đang `AVAILABLE` hoặc `IN_TRANSIT` toàn hệ thống.
  - Nếu chọn `Warehouse/Bin` đích: Kiểm tra Bin là cấp lá (`FlagInOut == true`), `FlagActive == true`, không đang bị khóa kiểm kê (`!IsFrozen`), không vượt sức chứa tối đa (`MaxWeight`/`MaxVolume`/`MaxQty`).

#### B. Luồng Xuất kho (`SalesOrder/RO → StockReservation → WavePick → Pack → StockDoc[Out] → POD`)
- **Trạng thái**: `DRAFT` → `RESERVED` (Đã giữ chỗ tồn khả dụng `QtyBlockOk`) → `WAVE_RELEASED` → `PICKING` → `PICKED` → `PACKED` (Đóng gói SSCC/Carton) → `POSTED` (Ghi sổ trừ tồn & ghi nhận COGS) → `DISPATCHED` (Đã giao ĐVVC) → `DELIVERED` (Có POD chữ ký/ảnh) | `RETURNED` | `CANCELLED` (Tự nhả `QtyBlockOk`).
- **Guard bắt buộc**:
  - **Không cho phép** duyệt `Out` vượt `QtyAvailOk = QtyTotalOk - QtyBlockOk` (trừ chính lượng đã Reserve cho phiếu này).
  - **Auto-FEFO/FIFO**: Khi `Product.FlagLot == true`, mặc định chọn các Lô có `ExpiredDate` sớm nhất còn hạn (`ExpiredDate > Today`), cấm lấy lô hết hạn (`ExpiredDate <= Today`) hoặc lô thuộc Bin `QUARANTINE`/`BLOCK`.
  - **Truy xuất Serial & QR**: Nếu `FlagSerial == true`, bắt buộc quét đúng `SerialNo` có `Status == "AVAILABLE"` và `FlagNg == false` tại đúng `WarehouseId + InvCode`, khi Post chuyển ngay `InvBalanceSerial.Status = "OUT"`, lưu bảng `InvOutSerial` + `InvOutLot`.
  - **Combo Explosion**: Nếu `ProductType == "COMBO"`, hệ thống bung tự động danh sách linh kiện từ `PrdBom` để kiểm tồn, giữ chỗ và trừ tồn linh kiện con theo tỷ lệ `Qty * Bom.Qty`.

#### C. Luồng Điều chuyển Liên kho 2 Pha (`InvMoveOrd` — 2-Phase In-Transit)
- **Trạng thái**: `PENDING` → `APPROVED` (Duyệt lệnh) → `PICKED` → `IN_TRANSIT` (Đã xuất kho nguồn, trừ tồn kho nguồn & chuyển vào **Kho Ảo Đang Đi Đường `WH-TRANSIT`**, sinh `StockDoc` Out) → `PARTIAL_RECEIVED` / `DISCREPANCY_REVIEW` (Kho nhận phát hiện thiếu/hỏng) → `RECEIVED` (Kho đích xác nhận thực nhận, sinh `StockDoc` In vào đúng Bin/Lô/Serial kho đích) | `CANCELLED` (chỉ khi trước `IN_TRANSIT`).
- **Xử lý chênh lệch vận tải**: Nếu `Qty_Received < Qty_Shipped`, số chênh lệch giữ ở trạng thái `IN_DISPUTE` để lập Biên bản vận tải (`Claim`), tuyệt đối không tự làm mất dấu vết tồn kho!

#### D. Luồng Kiểm kê Định kỳ & Đột xuất (`InvAudit` + Bin Freeze)
- **Trạng thái**: `DRAFT` → `FROZEN_APPROVED` (Duyệt kế hoạch & **Khóa Bin/SKU** không cho Nhập/Xuất xen ngang) → `COUNTING` (Kiểm đếm mù — ẩn `QtyInit` với nhân viên đếm để chống gian lận tích chọn "khớp 100%") → `VARIANCE_REVIEW` (Tự tính chênh lệch SL & Giá trị; nếu `|DiffValue| > Tolerance` bắt buộc Quản lý kho + Kế toán duyệt lần 2) → `FINISHED` (Sinh `StockDoc` In/Out điều chỉnh, cập nhật `InvBalanceLot`/`InvBalanceSerial`, **Mở khóa Bin**) | `CANCELLED` (Mở khóa Bin nếu đã khóa).

#### E. Luồng Đảo chiều & Hậu cần Ngược (`InvCusReturn` RMA & `InvReturnSup`)
- **Khách hàng trả hàng (`InvCusReturn`)**: `PENDING` → `RECEIVED_AT_DOCK` → `QC_INSPECTING` → Phân luồng: hàng đạt (`FlagNg = false`) tái nhập về Bin `AVAILABLE`; hàng lỗi/hư (`FlagNg = true`) nhập về Bin `QUARANTINE/NG` (không cho bán lại!) → `APPROVED` (Sinh `StockDoc` In + cập nhật công nợ/hoàn tiền) | `CANCELLED`. Guard: `Qty_Return <= Qty_Out - Qty_Already_Returned` trên phiếu xuất gốc.
- **Xuất trả NCC (`InvReturnSup`)**: `PENDING` → `APPROVED` (Kiểm tra phiếu nhập gốc `IF_InvInNo`, trừ đúng Lô/Serial `InvReturnSupLot/Serial`, sinh `StockDoc` Out trả NCC, ghi nhận giảm trừ giá trị tồn kho & công nợ phải trả NCC) | `CANCELLED`.

#### F. Luồng Lắp ráp / Tháo dỡ (`Kitting / De-kitting` theo `PrdBom`)
- **Trạng thái**: `DRAFT` → `COMPONENTS_RESERVED` → `IN_PROGRESS` → `COMPLETED` (Xuất tiêu hao linh kiện `PrdBom` → Nhập kho thành phẩm `InvInFg` kèm Serial/Lô mới & giá thành thành phẩm = `Σ(SL_linh_kiện × Giá_vốn_linh_kiện) + Chi_phí_gia_công`).

### 2.3 Xử lý Ngoại lệ, Hủy/Đảo sổ, SLA Escalation & Tích hợp Hệ sinh thái

1. **Nguyên tắc Bất biến Sổ cái (Immutable Ledger & Reversal)**:
   - Tuyệt đối **CẤM** xóa hoặc sửa chứng từ đã `POSTED` (kể cả `ExportCross` — Xuất chéo phải tạo **Phiếu điều chỉnh tách mới** hoặc **Phiếu đảo Hủy xuất gốc + Phiếu xuất mới**, không xóa dòng trên phiếu gốc đã ghi sổ!).
   - Khi hủy phiếu đã ghi sổ (`POSTED` → `REVERSED`), hệ thống tự động sinh **Phiếu Đảo (Reversal Document)** mang dấu đối ứng và cập nhật lại Giá vốn/Lô/Serial kèm lý do bắt buộc (`MstReasonCode`).
2. **Bảng SLA & Tự động Leo thang (Escalation)**:
   - Phiếu Nhập/Xuất ở `PENDING` > **4 giờ**: Cảnh báo Thủ kho & Trưởng kho.
   - Đơn bán `SO` đã `RESERVED` chưa `PICKED` > **2 giờ**: Leo thang Điều phối xuất kho (tránh trễ SLA giao vận).
   - Lệnh Chuyển kho ở `IN_TRANSIT` quá **LeadTime theo tuyến + 24h**: Cảnh báo Trưởng kho 2 đầu & Bộ phận Vận tải.
   - Lô hàng còn **< 30 ngày / < 60 ngày HSD** (`ExpiredDate`): Khóa xuất bán lẻ nếu dưới `MinShelfLife`, đẩy cảnh báo thanh lý/xả hàng.
3. **Cross-App Handoffs (Transactional Outbox Pattern)**:
   - Mọi sự kiện (`StockInPosted`, `StockOutPosted`, `AuditFinished`, `LowStockTriggered`) ghi vào bảng **`WmsOutboxEvent`** trong **cùng transaction DB** với phiếu kho, sau đó Background Worker đẩy bất đồng bộ (kèm retry exponential backoff & DLQ):
     - **→ `MiniDMS`**: Cập nhật tồn khả dụng theo từng tỉnh/kho vùng (`AvailableToPromise = QtyTotalOk - QtyBlockOk`), nhận đơn SO với `WarehouseId` tối ưu theo khoảng cách/tồn kho (thay vì lấy `FirstOrDefault`!).
     - **→ `QinvoiceLite`**: Đẩy yêu cầu phát hành Hóa đơn điện tử TT78 / Phiếu xuất kho kiêm vận chuyển nội bộ điện tử ngay khi `StockOut` chuyển sang `DISPATCHED`, nhận lại `InvoiceNo`, `InvoiceSign`, `LookupCode`, `XmlUrl` tự động điền vào `StockDoc`.
     - **→ `MiniTrace`**: Gửi **đầy đủ tất cả dòng hàng + số Lô + số Serial** (khắc phục lỗi hiện tại chỉ gửi dòng đầu tiên!) khi Nhập (`Stage 3`) / Xuất (`Stage 4`).
     - **→ `MiniStamp`**: Phát hành lô tem chống giả theo **từng dòng SKU + Lô** khi Nhập kho và kích hoạt/đối soát tem khi Xuất kho (`InvFInventoryOutQR` ↔ `InvInventorySecret`).
     - **→ `DropshipOpsVN` / Kế toán**: Đồng bộ bút toán Nợ/Có kho (`156/152/632`) và chi phí vận chuyển.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% REACT SPA)

### 3.1 Chuẩn Kiến trúc Master Data Bắt buộc
- **Xóa bỏ 100% HTML tĩnh & Razor**: Xóa 18 file trong `wwwroot/screens/*.html`, xóa `MASTER_HTML_MAP` trong `AllScreensPage.jsx`, xóa 223 file `.cshtml` trong `Views/`. Mọi màn hình Master phải chạy 100% qua React components.
- **Loại bỏ tình trạng "cụt cột" của `GenericModulePage.jsx`**: Thay thế `keys.slice(0, 8)` bằng **Schema cấu hình cột đầy đủ 1:1** cho từng bảng Master (có nhóm tab chi tiết trong Modal Thêm/Sửa khi bảng có >15 cột, thanh cuộn ngang mượt trong bảng, nút ẩn/hiện cột tùy chọn `Mst_ColumnConfigGroup`).
- **Chuẩn bắt buộc trên MỌI màn hình Master**:
  1. Hiển thị trực tiếp trên Sidebar chính (chia 4 nhóm khoa học có ô lọc nhanh).
  2. CRUD thật xuống DB (Validate khóa chính, khóa ngoại FK, trạng thái `FlagActive`, cảnh báo ràng buộc khi xóa, Toast kết quả).
  3. Tìm kiếm đa điều kiện + Lọc trạng thái + **Phân trang `15 / 25 / 50` dòng/trang** (nâng cấp component `Pager` trong `UiKit.jsx` thêm `<select>` chọn pageSize, hiển thị `Trang X / Y · Tổng N bản ghi`).
  4. Nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên thanh công cụ màn hình Master (xuất đúng toàn bộ cột 1:1 qua backend `ClosedXML` & `PdfSharpCore`).

### 3.2 Danh sách 18 Màn hình Master Data Bắt buộc (Thiếu hoặc Đang bị Cụt/Cắt Cột)

| STT | Mã & Tên Màn hình Master | Hiện trạng trên `MiniWMS` | Cột DB & Khóa ngoại (FK) Bắt buộc Hiển thị 1:1 |
|---:|---|---|---|
| **1** | **Kho & Sơ đồ Vị trí Bin** *(Hợp nhất `Warehouse` + `Mst_Inventory` + `WmsBinLocation`)* | **Đang Split-Brain** (`Warehouse` chỉ 4 cột, tách rời `MstInventory`) | `Id`, `InvCode` (PK/Unique), `InvName`, `InvCodeParent` (FK tự tham chiếu), `InvLevelType` (FK `MstInventoryLevelType`: `TOTAL`/`AREA`/`ZONE`/`AISLE`/`RACK`/`BIN`), `InvType` (FK `MstInventoryType`), `WarehouseId` (FK hợp nhất), `ZoneType` (`AMBIENT`/`COLD`/`QUARANTINE`/`NG`/`STAGING`), `MaxWeightKg`, `MaxVolumeCbm`, `MaxPalletCount`, `AllowMixedSku`, `AllowMixedLot`, `IsFrozen` (khóa kiểm kê), `PickSequence` (thứ tự lấy hàng), `FlagInOut`, `GlnCode`, `GpsLat`, `GpsLong`, `KeeperUserCode` (FK `SysUser`), `FlagActive`. |
| **2** | **Hàng hóa & Vật tư** (`Mst_Product`) | **Đang cắt 8/47 cột** ở `GenericModulePage` | Hiển thị đủ bảng + Drawer 4 tab: (1) Cơ bản: `Code`, `ProductCodeUser`, `Name`, `ProductNameEn`, `UnitCode` (FK `MstUnit`), `ValConvert`, `ProductGrpCode` (FK `MstProductGroup`), `BrandCode` (FK `MstBrand`), `ProductType` (`PRODUCT`/`COMBO`/`SERVICE`), `ProductLevelSys`, `ProductCodeBase`, `ProductCodeRoot`; (2) Giá & Thuế: `CostPrice`, `SalePrice`, `VatRateCode` (FK `MstVatRate`), `VatRate`, `FlagBuy`, `FlagSell`, `FlagFg`; (3) Tồn kho & Vật lý: `MinStock`, `MaxStock`, `QtyEffSt`, `ReorderPoint`, `SafetyStock`, `LeadTimeDays`, `WeightKg`, `LengthCm`, `WidthCm`, `HeightCm`, `ShelfLifeDays`, `MinOutboundShelfLifeDays`; (4) Truy xuất & Media: `FlagLot`, `FlagSerial`, `Barcode`, `Gtin`, `SsccType` (FK `MstSsccType`), `ProductOrigin`, `ProductStd`, `ProductImagePathList`, `CustomField1..5`, `FlagActive`. |
| **3** | **Khách hàng, NCC & ĐVVC** (`Mst_Customer`) | **Đang cắt 8/60 cột**, thiếu thông tin tài chính/hợp đồng | Chia 3 tab Form & Bảng đầy đủ: `CustomerCodeSys`, `CustomerCode`, `CustomerName`, `CustomerNameEn`, `CustomerType` (FK `MstCustomerType`), `CustomerGrpCode` (FK `MstCustomerGroup`), `CustomerSourceCode` (FK `MstCustomerSource`), `Mst`, `TaxCode`, `GovIdType` (FK), `GovIdCardNo`, `CustomerPhoneNo`, `CustomerMobilePhone`, `CustomerEmail`, `CustomerAddress`, `ProvinceCode` (FK), `DistrictCode` (FK), `WardCode` (FK), `AreaCode` (FK), `BankCode`, `BankName`, `BankAccountNo`, `CreditLimit` *(mới)*, `PaymentTermDays` *(mới)*, `DefaultLeadTimeDays` *(mới)*, `InvoiceCustomerName`, `InvoiceOrgName`, `InvoiceCustomerAddress`, `InvoiceEmailSend`, `FlagSupplier`, `FlagDealer`, `FlagShipper`, `FlagEndUser`, `FlagBank`, `FlagInsurrance`, `UserCodeOwner` (FK `SysUser`), `FlagActive`. |
| **4** | **Định mức Combo / BOM** (`Prd_BOM`) | **THIẾU HOÀN TOÀN** trên React Sidebar & `CATALOG_REGISTRY` | `Id`, `ProductParentId` (FK `Products`), `ProductCodeParent`, `ProductParentName`, `ProductId` (FK `Products` thành phần), `ProductCode`, `ProductName`, `UnitCode` (FK `MstUnit`), `Qty` (`decimal(18,4)`), `ScrapRatePct` *(mới)*, `BomType` (`COMBO`/`KIT`/`ASSEMBLY`), `EffectiveFrom`, `EffectiveTo`, `FlagActive`, `LogLuAt`, `LogLuBy`. |
| **5** | **Vùng / Ngăn Khóa Tồn & Cách ly** (`Mst_InventoryBlock`) | **THIẾU HOÀN TOÀN** trong `Models` & UI | `Id`, `BlockCode`, `BlockName`, `WarehouseId` (FK `Warehouses`), `InvCode` (FK `MstInventories`), `BlockType` (`QC_HOLD`/`EXPIRED`/`DAMAGE`/`AUDIT_FREEZE`/`LEGAL_HOLD`), `AllowInbound`, `AllowOutbound`, `AutoNotifyRoles`, `FlagActive`, `Remark`. |
| **6** | **Loại Lệnh Điều chuyển** (`Mst_MoveOrdType`) | **THIẾU HOÀN TOÀN** (đang hardcode `"CHUYEN_KHO"`) | `Id`, `MoveOrdType` (Unique), `MoveOrdTypeName`, `RequireTwoPhaseInTransit` (bool), `RequireApproval` (bool), `DefaultLeadTimeHours`, `FlagStatistic`, `FlagActive`. |
| **7** | **Thuế suất GTGT** (`Mst_VATRate`) | **THIẾU** (đang nhập số tự do) | `Id`, `VatRateCode` (Unique: `VAT0`/`VAT5`/`VAT8`/`VAT10`/`KCT`/`KKKNT`), `VatRateName`, `VatRatePct` (`decimal(5,2)`), `TaxGroup2026` (tuân thủ NĐ giảm VAT 8%/10%), `FlagActive`. |
| **8** | **Mã Lý do Nghiệp vụ** (`Mst_ReasonCode`) | **THIẾU HOÀN TOÀN** | `Id`, `ReasonCode` (Unique), `ReasonName`, `Category` (`CANCEL_DOC`/`REVERSE_DOC`/`AUDIT_VARIANCE`/`RMA_RETURN`/`RETURN_SUP`/`SCRAP`), `RequireAttachment`, `RequireManagerApproval`, `AccountMappingCode`, `FlagActive`. |
| **9** | **Đơn vị Vận tải & Tuyến giao** (`Mst_CarrierRoute`) | **THIẾU** (chỉ có text `ShippingCustomerCode`) | `Id`, `CarrierCode`, `CarrierName`, `CustomerId` (FK `Customers` nơi `FlagShipper=true`), `VehiclePlatePrefix`, `ServiceLevel` (`STANDARD`/`EXPRESS`/`COLD_CHAIN`), `FromWarehouseId` (FK), `ToProvinceCode` (FK), `SlaDeliveryHours`, `BaseFreightFee`, `FlagActive`. |
| **10** | **Tham số Hệ thống & Chính sách Kho** (`Mst_Sys_Config`) | **THIẾU** (trong Legacy có `Mst_Sys_ConfigController`) | `Id`, `ParamCode` (`COSTING_METHOD`, `PICKING_RULE`, `ALLOW_NEGATIVE_STOCK`, `AUDIT_BLIND_COUNT`, `AUDIT_TOLERANCE_PCT`, `AUDIT_TOLERANCE_AMT`, `AUTO_RESERVE_ON_SO`, `MIN_SHELF_LIFE_DAYS`, `LOCK_PERIOD_BEFORE_DATE`), `ParamName`, `ParamValue`, `DataType`, `Description`, `UpdatedAt`, `UpdatedBy`. |
| **11** | **Mẫu In Phiếu & Tem Nhãn** (`InvF_TempPrint`) | **THIẾU** trên React SPA (chỉ có MVC `InvFTempPrint` ở Legacy) | `Id`, `TempPrintCode`, `TempPrintType` (`IN_SLIP`/`OUT_SLIP`/`TRANSFER_SLIP`/`AUDIT_SLIP`/`QR_LABEL`/`CARTON_SSCC`), `TempPrintName`, `PaperSize` (`A4`/`A5`/`80mm`/`100x150mm`), `HeaderTitle`, `FooterSignBlock`, `ShowPriceOnPickingSlip`, `IsDefault`, `FlagActive`. |
| **12** | **Cấu hình Nhóm Kinh doanh / Chi nhánh** (`Mst_BusinessGroup`) | **THIẾU** trên Sidebar (đã có DbSet nhưng không có trong `CATALOG_REGISTRY`) | `Id`, `BusinessType`, `BusinessGroupCode` (Unique), `BusinessGroupName`, `WarehouseIdsCsv`, `AccountingBranchCode`, `FlagActive`. |
| **13** | **Danh mục ĐVT, Nhãn hiệu, Nhóm hàng, Loại Nhập/Xuất, Loại/Cấp Kho** | **Đang cắt 8 cột** trên `GenericModulePage` | Mở full 100% cột của `MstUnit`, `MstBrand`, `MstProductGroup` (FK `BrandCode`, `ProductGrpCodeParent`), `MstInvInType` (`RequirePo`, `RequireQc`, `AffectCostPrice`), `MstInvOutType` (`RequireSo`, `AffectCogs`), `MstInventoryType`, `MstInventoryLevelType`, `MstCustomerGroup`, `MstCustomerSource`. |
| **14** | **Đơn hàng Bán (`SalesOrder`) & Lệnh Sửa chữa (`Ser_RO`)** | **THIẾU** màn hình quản trị riêng (chỉ mở popup xem trong `InvOutPage`) | Đầy đủ CRUD + Tab Chi tiết dòng (`SalesOrderLines` / phụ tùng RO) + Trạng thái giữ chỗ tồn (`ReservedQty`, `ShippedQty`, `RemainQty`), `CustomerCode` (FK), `WarehouseId` (FK), `DeliverStatus`, `InvoiceStatus`. |
| **15** | **Ma trận Phân quyền RBAC (`Sys_User`, `Sys_Group`, `Sys_Object`, `Sys_Access`, `Mst_UserMapInventory`)** | **Đang tách rời thành 4 bảng thô**, không kiểm tra ràng buộc và không có giao diện ma trận tích chọn | Giao diện **Ma trận Tích chọn 3 chiều**: (1) Nhóm quyền `SysGroup` × Chức năng `SysObject` (Xem / Tạo / Sửa / Duyệt / Hủy / Đảo sổ / Xuất Excel-PDF / Xem giá vốn); (2) User `SysUser` × Nhóm quyền; (3) User `SysUser` × Kho được phép tác nghiệp `MstUserMapInventory` (kèm cờ `CanApprove`, `MaxApprovalValue`). |
| **16** | **Pháp nhân & Địa giới (`Mst_NNT`, `Mst_GovTaxID`, `Mst_Area`, `Mst_Province`, `Mst_District`, `Mst_Ward`, `Mst_GovIDType`)** | **Đang cắt 8/46 cột** (`Mst_NNT` mất thông tin Chữ ký số CA, Ngân hàng, GPKD, CQT) | Full cột + cascade dropdown FK `ProvinceCode` → `DistrictCode` → `WardCode`, và `GovTaxId` → `ProvinceCode`. |
| **17** | **Quản lý Tem Bí mật, QR & SSCC (`Inv_InventorySecret`, `Mst_SsccType`, `Product_CustomField`)** | `MstSsccType` & `ProductCustomField` **vắng bóng** trên `CATALOG_REGISTRY`; `InventorySecret` thiếu sinh dải tự động trên UI | Đầy đủ CRUD + Sinh dải Serial/QR tự động (`GenTimesNo`), gán sản phẩm (`FlagMap`), tra cứu trạng thái đã quét/xuất (`FlagUsed`), định nghĩa trường mở rộng SP (`ProductCustomField`). |
| **18** | **Cấu hình Thông báo & SLA (`Mst_NotifyType`, `Map_UserInNotifyType`, `NotificationSetting`)** | `Mst_NotifyType` & `NotificationSetting` **không có màn hình** trong `CATALOG_REGISTRY` | Ma trận Người dùng × Sự kiện kho (`LOW_STOCK`, `EXPIRY_30D`, `DOC_PENDING_SLA`, `AUDIT_VARIANCE`, `IN_TRANSIT_DELAY`) × Kênh (`In-App`, `Email`, `Webhook`). |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, TÀI CHÍNH & PHÂN TÍCH BI

### 4.1 Nâng cấp 26 Báo cáo Hiện hữu (`REPORTS_CATALOG`)
Các báo cáo hiện có (như `BC-TK-01` Tồn kho tổng hợp, `BC-TK-02` Thẻ kho, `BC-NXT-01` Nhập–Xuất–Tồn, `BC-LS-01` Lô & HSD, `BC-LS-02` Serial...) đang gặp **3 khuyết tật lớn**:
1. Tính giá trị tồn bằng `Product.CostPrice` tĩnh thay vì lấy đơn giá vốn kỳ thực tế (`InvCostPriceHist` / FIFO).
2. `ReportsHubPage.jsx` **không có phân trang** ở frontend, cắt cứng 12 cột đầu `slice(0, 12)`, **không có biểu đồ trực quan**, và **không hỗ trợ drill-down** sang chi tiết chứng từ.
3. Thẻ kho (`Rpt_InvF_WarehouseCard`) hiện tại **chưa cộng gộp** biến động từ `InvReturnSup`, `InvCusReturn`, `InvAudit` vào đúng các cột `CUSRETURN_TotalQty`, `AUDITIN_TotalQty`, `RETURNSUP_TotalQty`, `AUDITOUT_TotalQty` (đang gán cứng `0m` tại `TurboBWave2Service.cs:710-715`).

**Yêu cầu chuẩn hóa cho toàn bộ 26 báo cáo cũ + 12 báo cáo mới**: Phân trang `15 / 25 / 50` · Biểu đồ KPI/Trend đầu trang · Click dòng mở Drawer Drill-down về chứng từ gốc · Xuất Excel `.xlsx` (header đậm, công thức `SUM`, format tiền VNĐ) & PDF `.pdf` (`PdfSharpCore`).

### 4.2 Danh mục 12 Báo cáo Quản trị & BI Chuyên sâu Bắt buộc Bổ sung

| Mã BC | Tên Báo cáo BI | Công thức Kinh doanh & Chỉ số (KPI Formulas) | Biểu đồ & Drill-down |
|---|---|---|---|
| **BI-FIN-01** | **Định giá Tồn kho & Sổ cái Giá vốn (FIFO / BQGQ Di động)** | - $\text{Giá vốn BQGQ mới} = \frac{\text{Tồn đầu} \times \text{GV cũ} + \text{SL nhập} \times (\text{ĐG nhập} + \text{Chi phí VC/Thuế NK})}{\text{Tồn đầu} + \text{SL nhập}}$<br>- $\text{Giá trị tồn} = \sum (\text{Tồn Bin/Lô}_i \times \text{Đơn giá vốn}_i)$ | Line Chart biến động giá vốn SKU theo thời gian; Drill-down tới từng lần nhập & `InvCostPriceHist`. |
| **BI-FIN-02** | **Báo cáo Lợi nhuận gộp & Giá vốn Hàng bán (COGS vs Revenue)** | - $\text{Doanh thu thuần} = \sum(\text{SL xuất bán} \times \text{ĐG bán} - \text{Chiết khấu})$<br>- $\text{COGS} = \sum(\text{SL xuất bán} \times \text{UpInv thực tế})$<br>- $\text{Lãi gộp (GM)} = \text{Doanh thu thuần} - \text{COGS}$; $\text{GM\%} = \frac{\text{GM}}{\text{Doanh thu thuần}} \times 100\%$ | Stacked Bar Doanh thu vs COGS theo Kho/Nhóm hàng/Khách hàng; Drill-down tới `StockDoc[Out]`. |
| **BI-INV-01** | **Phân tích ABC – XYZ (Giá trị Xuất & Độ ổn định Nhu cầu)** | - **ABC** theo Pareto lũy kế $\text{Giá trị xuất (COGS)} = \text{SL xuất} \times \text{GV}$: Nhóm A (80% đầu), B (15% kế), C (5% cuối).<br>- **XYZ** theo hệ số biến thiên $CV = \frac{\sigma_{\text{nhu cầu}}}{\mu_{\text{nhu cầu}}}$: X ($CV \le 0.25$), Y ($0.25 < CV \le 0.5$), Z ($CV > 0.5$). | Ma trận 3×3 Heatmap (AX..CZ) & Pareto Curve; Click ô lọc danh sách SKU để đặt chính sách Safety Stock. |
| **BI-INV-02** | **Vòng quay Hàng tồn kho, DIO & GMROI** | - $\text{Tồn TB} = \frac{\text{Giá trị Tồn đầu} + \text{Giá trị Tồn cuối}}{2}$<br>- $\text{Inventory Turnover} = \frac{\text{COGS kỳ}}{\text{Tồn TB}}$<br>- $\text{DIO (Số ngày lưu kho)} = \frac{\text{Số ngày kỳ}}{\text{Turnover}}$<br>- $\text{GMROI} = \frac{\text{Lãi gộp năm}}{\text{Tồn TB}}$ | Dual-axis Bar/Line Turnover vs DIO theo Nhóm hàng/Kho; Flag **Dead Stock** ($\text{DIO} > 180$ ngày, 0 lượt xuất). |
| **BI-INV-03** | **Phân tích Tuổi Lô & Cảnh báo Hạn dùng FEFO (Expiry Aging)** | - $\text{Số ngày còn lại} = \text{ExpiredDate} - \text{Today}$<br>- Phân rổ: `Đã hết hạn (<=0d)`, `Khẩn cấp (1-30d)`, `Cảnh báo (31-60d)`, `Theo dõi (61-90d)`, `An toàn (>90d)` kèm **Giá trị tồn rủi ro hết hạn (Value at Risk)**. | Stacked Bar Value-at-Risk theo rổ hạn dùng; Drill-down tới `InvBalanceLot` + nút tạo nhanh Lệnh xả/trả NCC. |
| **BI-INV-04** | **Dự báo Tái đặt hàng (ROP) & Số ngày Phủ Tồn (DOS)** | - $\text{Avg Daily Usage (ADU)} = \frac{\text{Tổng xuất 30/90 ngày}}{30 \text{ hoặc } 90}$<br>- $\text{Safety Stock (SS)} = Z \times \sigma_d \times \sqrt{\text{LeadTime}}$<br>- $\text{Reorder Point (ROP)} = (\text{ADU} \times \text{LeadTime}) + \text{SS}$<br>- $\text{DOS} = \frac{\text{QtyAvailOk}}{\text{ADU}}$; $\text{SL đề xuất mua} = \max(0, \text{MaxStock} - \text{QtyAvailOk} - \text{QtyOnOrder})$ | Bullet Chart `Tồn hiện tại vs ROP vs MaxStock`; 1-click sinh Đề xuất mua hàng (PR/PO). |
| **BI-OPS-01** | **Hiệu suất Vận hành Kho (OTIF, Order Cycle Time & SLA)** | - $\text{OTIF\%} = \frac{\text{Số đơn giao đúng hạn \& đủ SL}}{\text{Tổng số đơn xuất}} \times 100\%$<br>- $\text{Dock-to-Stock Time} = \text{Avg}(\text{PutawayPostedAt} - \text{ArrivedAt})$<br>- $\text{Order Picking Cycle Time} = \text{Avg}(\text{PackedAt} - \text{WaveReleasedAt})$ | Trend Line OTIF% & SLA Breach Count theo ngày/kho; Drill-down các đơn trễ SLA. |
| **BI-OPS-02** | **Tỷ lệ Lấp đầy Kho & Công suất Bin (Warehouse Capacity Utilization)** | - $\text{Volume Util\%} = \frac{\sum(\text{Tồn}_i \times \text{Volume}_i)}{\text{MaxVolumeCbm Bin/Kho}} \times 100\%$<br>- $\text{Weight Util\%} = \frac{\sum(\text{Tồn}_i \times \text{WeightKg}_i)}{\text{MaxWeightKg}} \times 100\%$<br>- $\text{Slot Occupancy\%} = \frac{\text{Số Bin đang có hàng}}{\text{Tổng số Bin hoạt động}} \times 100\%$ | Sơ đồ Heat-map Khu vực/Kệ (Xanh <75%, Vàng 75-90%, Đỏ >90%/Quá tải); Drill-down chi tiết Bin. |
| **BI-OPS-03** | **Chênh lệch Kiểm kê, Độ chính xác Tồn (IRA) & Hao hụt (Shrinkage)** | - $\text{IRA\%} = \frac{\text{Số SKU/Bin khớp 100\% (|Diff| <= Tolerance)}}{\text{Tổng SKU/Bin kiểm đếm}} \times 100\%$<br>- $\text{Shrinkage Rate\%} = \frac{\sum(\text{SL thiếu} \times \text{GV}) - \sum(\text{SL thừa} \times \text{GV})}{\text{Tổng giá trị tồn/xuất kỳ}} \times 100\%$ | Bar Chart Giá trị Hao hụt theo Kho/Lý do/Thủ kho; Drill-down tới `InvAudit` & biên bản xử lý. |
| **BI-REV-01** | **Tỷ lệ Trả hàng (RMA / Return-to-Supplier) & Chất lượng NCC** | - $\text{Supplier Defect Rate\%} = \frac{\text{SL QC Fail + SL Trả NCC}}{\text{Tổng SL nhập từ NCC}} \times 100\%$<br>- $\text{Customer Return Rate\%} = \frac{\text{SL KH trả}}{\text{Tổng SL xuất bán}} \times 100\%$ | Scatter/Bar Top NCC & Top SKU lỗi cao nhất; Drill-down phiếu QC & `InvReturnSup`/`InvCusReturn`. |
| **BI-ACC-01** | **Đối soát 3 Chiều (PO – Phiếu Nhập – Hóa đơn) & Công nợ Kho** | - Kiểm khớp `Qty_PO vs Qty_GRN vs Qty_Invoice` và `Val_GRN vs Val_Invoice` (`FlagMatched`, `UnbilledReceiptValue`). | Bảng đối soát màu trạng thái Khớp / Thiếu HĐ / Lệch giá; Drill-down chứng từ. |
| **BI-ACC-02** | **Sổ Chốt Kỳ Tồn kho Hàng tháng (`Inv_InventoryBalanceMonth`)** | - $\text{Tồn cuối tháng } T = \text{Tồn đầu } T + \sum \text{Nhập} + \sum \text{KH Trả} + \sum \text{Đ/C Tăng} - \sum \text{Xuất} - \sum \text{Trả NCC} - \sum \text{Đ/C Giảm}$ (Khóa sổ chống sửa lùi ngày). | Bảng đối chiếu Số dư Kế toán vs Sổ Kho hàng tháng; Xuất chuẩn mẫu Bộ Tài chính. |

---

## PHẦN 5: MA TRẬN RBAC, TỰ ĐỘNG HÓA, KIỂM SOÁT RỦI RO & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1 Ma trận Phân quyền RBAC (7 Vai trò × Hành động × Phạm vi Kho)

Mọi API Controller bắt buộc gắn `[Authorize]` + `[WmsPermission(ObjectCode, Action)]` + `IWarehouseScopeGuard` kiểm tra `MstUserMapInventory`:

| Vai trò (Role / `SysGroup`) | Lập Phiếu (In/Out/Move/Audit) | QC & Putaway / Pick & Pack | Duyệt & Ghi sổ (`Post` / `Finish`) | Hủy / Đảo sổ (`Reverse`) & Xuất chéo | Chỉnh Giá vốn & Chốt kỳ | Master Data & Phân quyền | Xem Báo cáo Tài chính (COGS/GM) |
|---|---|---|---|---|---|---|---|
| **1. System Admin** | Xem (Audit) | — | — *(Cấm tự duyệt để đảm bảo SoD)* | — | Chỉ cấu hình | **Toàn quyền** | Toàn quyền |
| **2. Warehouse Manager (Trưởng kho)** | Toàn quyền (trong kho gán) | Duyệt ngoại lệ | **Duyệt <= Hạn mức** | **Duyệt đảo sổ** (với ReasonCode) | Khóa Bin / Mở khóa Bin | Đề xuất sửa SKU/Bin | Toàn quyền (kho được gán) |
| **3. Inbound / QC Supervisor** | Tạo/Sửa GRN, ReturnSup, CusReturn | **Pass / Hold NG / Putaway** | Duyệt nhập đạt QC | Hủy phiếu Nháp | — | Đọc SKU, NCC | Chỉ báo cáo Nhập & QC |
| **4. Outbound / Dispatch Supervisor** | Tạo/Sửa Out, Wave, MoveOrd | **Release Wave, Pack, Dispatch, POD** | Duyệt xuất dưới hạn mức | Hủy phiếu Nháp / Nhả giữ chỗ | — | Đọc KH, ĐVVC | Chỉ báo cáo Xuất & OTIF |
| **5. Operator (Thủ kho / Picker / Packer)** | Lập nháp theo lệnh | **Thực thi Scan Putaway / Pick / Pack / Đếm mù** | **KHÔNG ĐƯỢC DUYỆT** | **KHÔNG ĐƯỢC HỦY PHIẾU ĐÃ DUYỆT** | — | Chỉ đọc & tra cứu Bin | Không xem giá vốn/giá bán |
| **6. Inventory Accountant (Kế toán kho)** | Xem toàn bộ | Kiểm tra chứng từ 3 chiều | **Duyệt chênh lệch Audit > Ngưỡng** | **Duyệt Đảo sổ kế toán** | **Toàn quyền tính GV & Chốt kỳ tháng** | Sửa VAT, Tài khoản, MST | **Toàn quyền Tài chính & Thuế** |
| **7. Auditor / Viewer** | Chỉ xem | Chỉ xem | Không | Không | Chỉ xem | Chỉ xem | Toàn quyền đọc + Xuất PDF/XLSX |

**Nguyên tắc Phân tách Nhiệm vụ (Segregation of Duties — SoD)**:
- Người tạo phiếu (`CreatedBy`) **không được phép tự duyệt (`ApprovedBy`)** chính phiếu đó đối với các phiếu có giá trị $\ge$ ngưỡng cấu hình (`Mst_Sys_Config: SOD_APPROVAL_THRESHOLD`) hoặc phiếu Kiểm kê điều chỉnh / Đảo sổ.
- Thủ kho/Nhân viên thực thi (`Operator`) bị **ẩn các cột Giá vốn (`CostPrice`, `UpInv`) và Lãi gộp** tại API DTO projection (tránh lộ bí mật thương mại).

### 5.2 10 Quy tắc Tự động hóa (Automation Rules Engine)

1. **Auto-FEFO / FIFO Allocation**: Khi lập hoặc release Wave Xuất kho, tự động phân bổ Lô còn hạn sớm nhất (`ORDER BY ExpiredDate ASC, ProductionDate ASC`) và ưu tiên Bin có SL đủ nhất hoặc Bin lẻ (Consolidation).
2. **Auto-Reservation on Order Approval**: Khi `SalesOrder` / `SerRo` ở trạng thái `APPROVE`, tự động ghi `InvInventoryBalanceAlloc` và tăng `QtyBlockOk` theo kho gần nhất/được chỉ định.
3. **Auto-Bin Freeze on Cycle Count**: Khi `InvAudit` chuyển sang `APPROVE` (chuẩn bị kiểm đếm), tự động bật `IsFrozen = true` trên các Bin/SKU thuộc phạm vi phiếu kiểm kê; chặn mọi `PostDoc` liên quan đến khi `FINISH` hoặc `CANCEL`.
4. **Auto-Moving Average / FIFO Costing on Post**: Mỗi khi duyệt Nhập kho hoặc Nhập điều chỉnh tăng, tự động cập nhật `InvCostPriceHist` (`FlagIsCurrent = true`) và đóng dấu `StockDocLine.UpInv` ngay thời điểm xuất kho (`PostDocAsync`).
5. **Auto-BOM Explosion (`PrdBom`)**: Khi xuất kho hoặc giữ chỗ mặt hàng `ProductType == "COMBO"`, tự động bung thành phần linh kiện để kiểm tồn và trừ tồn thực tế từng linh kiện con.
6. **Auto-Reorder Suggestion**: Cron job hàng ngày 06:00 tính `DOS` và `ROP = ADU * LeadTime + SafetyStock`; nếu `QtyAvailOk + QtyOnOrder <= ROP`, tự tạo đề xuất nhập bổ sung & bắn cảnh báo.
7. **Idempotency & Concurrency Lock**: Mọi endpoint duyệt/ghi sổ/đảo sổ bắt buộc nhận `Idempotency-Key` (hoặc `RowVersion` / `xmin` concurrency token) kết hợp `SELECT ... FOR UPDATE` trên từng cặp `(WarehouseId, ProductId)` để triệt tiêu double-posting.
8. **Period Lock Enforcement**: Chặn mọi chứng từ có ngày hạch toán `<= LockPeriodBeforeDate` (sau khi Kế toán đã chạy Chốt kỳ `Inv_InventoryBalanceMonth`).
9. **Transactional Outbox Dispatcher**: Worker chạy nền mỗi 5 giây đọc `WmsOutboxEvent` để đồng bộ sang `MiniTrace`, `MiniStamp`, `QinvoiceLite`, `MiniDMS` với Retry tối đa 5 lần + lưu lỗi chi tiết thay vì `catch {}`.
10. **SLA Watchdog**: Quét định kỳ 15 phút tìm phiếu `PENDING > 4h`, `RESERVED > 2h`, `IN_TRANSIT > SLA`, Lô sắp hết hạn `< 30/60d`, gửi thông báo theo ma trận `MapUserInNotifyType` + `NotificationSetting`.

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Kế toán Kho & Chứng từ (Thông tư 200/2014/TT-BTC & Thông tư 133/2016/TT-BTC)**:
   - Chuẩn hóa mẫu in PDF (`PdfSharpCore` + `DejaVu Sans`) theo đúng mẫu biểu quy định: **Mẫu 01-VT (Phiếu nhập kho)**, **Mẫu 02-VT (Phiếu xuất kho)**, **Mẫu 05-VT (Biên bản kiểm nghiệm vật tư)**, **Mẫu S12-DN (Thẻ kho)**, **Mẫu S10-DN (Sổ chi tiết vật liệu/hàng hóa)** với đầy đủ chữ ký 4–5 bên (`Người lập`, `Người giao/nhận`, `Thủ kho`, `Kế toán trưởng`, `Thủ trưởng đơn vị`) và số tiền bằng chữ tiếng Việt.
   - Bắt buộc **Khóa sổ tháng (`Inv_InventoryBalanceMonth`)** và **Phiếu Đảo (Reversal)** thay cho việc xóa/sửa chứng từ đã ghi sổ.
2. **Hóa đơn Điện tử & Vận chuyển Nội bộ (Nghị định 123/2020/NĐ-CP, Nghị định 70/2025/NĐ-CP & Thông tư 78/2021/TT-BTC)**:
   - Khi xuất bán hàng hóa (`XUAT_BAN`), hỗ trợ đẩy dữ liệu trực tiếp qua `QinvoiceLite` để cấp **Hóa đơn điện tử có mã CQT (XML TT78 2.1.0)** ngay trên chi tiết Phiếu xuất kho.
   - Khi **Điều chuyển nội bộ giữa các kho khác địa điểm / Xuất gửi đại lý bán đúng giá** (`InvMoveOrd` liên tỉnh), hỗ trợ phát hành **Phiếu xuất kho kiêm vận chuyển nội bộ điện tử (Mẫu 03XKNB)** hoặc **Phiếu xuất kho hàng gửi bán đại lý (Mẫu 04HGDL)** kèm mã QR tra cứu cho tài xế xuất trình khi lưu thông trên đường!
   - Áp dụng đúng danh mục `MstVatRate` (hỗ trợ linh hoạt chính sách giảm thuế GTGT 8% / 10% theo Nghị quyết Quốc hội hiện hành 2026).
3. **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP — PDPD)**:
   - Mã hóa / Che một phần (Masking) `GovIdCardNo` (CCCD), `CustomerPhoneNo`, `DriverPhoneNo` trên UI và log đối với vai trò không có quyền xem thông tin định danh; không ghi mật khẩu, JWT hay API Key vào log Serilog.
4. **An toàn Hạ tầng Render Free 512MB**:
   - Thay toàn bộ `QuestPDF` (SkiaSharp native memory leak/OOM) trong `WmsExportService.cs` sang **`PdfSharpCore`** (thuần managed C#).
   - Chuẩn hóa `Dockerfile`: `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
   - Gỡ bỏ hoàn toàn 25 vị trí thương hiệu cũ còn sót trong `Data/`, `Models/`, `Services/`, `Views/`, `Tests/`.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (EXECUTION PLAN — WAVE 1 / 2 / 3)

### Wave 1: Nền tảng Bảo mật, Hợp nhất Kho/Bin/Lô/Serial, Chống OOM & Sửa Lỗi Lõi (P0 — Thực thi ngay)
- **DB Schema Delta (Migration Wave 1)**:
  - Mở rộng `Warehouses` thêm FK/liên kết 1:1 tới `MstInventories` (`RootInvCode`) và tạo bảng **`WmsBinLocation`** (`Id`, `OrgId`, `WarehouseId`, `MstInventoryId`, `BinCode`, `ZoneType`, `MaxWeightKg`, `MaxVolumeCbm`, `PickSequence`, `IsFrozen`, `FlagActive`).
  - Bổ sung 7 bảng từ nguồn Legacy còn thiếu: **`InvOutLot`**, **`InvOutSerial`**, **`InvReturnSupLot`**, **`InvReturnSupSerial`**, **`InvBalanceMonth`**, **`MstInventoryBlock`**, **`MstMoveOrdType`**.
  - Bổ sung bảng kiểm soát hệ thống: **`MstVatRate`**, **`MstReasonCode`**, **`MstSysConfig`**, **`WmsAuditLog`** (bất biến: `EntityName`, `EntityId`, `Action`, `OldJson`, `NewJson`, `Actor`, `IpAddress`, `OccurredAtUtc`), **`WmsOutboxEvent`** (`EventType`, `PayloadJson`, `Status`, `RetryCount`, `NextRetryAt`, `LastError`).
  - Thêm cột `RowVersion` / `ConcurrencyStamp` trên `StockDoc`, `InvBalanceLot`, `InvBalanceSerial`, `InvMoveOrd`, `InvAudit`.
- **Backend API & Services Delta**:
  - Tạo **`WmsAuthAndRbacMiddleware`** + Attribute `[WmsPermission("OBJ", "ACT")]` ép buộc JWT `[Authorize]` trên 100% API Controllers & Minimal APIs, đối chiếu `SysAccess` + `MstUserMapInventory` + SoD.
  - Sửa `WmsService.PostDocAsync` & `InvOperationsService.ApproveInvOutAsync`: Bắt buộc trừ & khóa `InvBalanceLots` (theo FEFO), `InvBalanceSerials` (`AVAILABLE` → `OUT`), kiểm `MstInventoryBlock` / `ExpiredDate` / `IsFrozen`.
  - Sửa `WmsService.CancelDocAsync`: Chặn cứng hủy phiếu đã `Posted`; bổ sung API `POST /api/v1/inv-out/{id}/reverse` và `POST /api/v1/inv-in/{id}/reverse` tạo phiếu đảo đối ứng.
  - Sửa `ExportCross`: Ngừng cho phép sửa dòng trên `StockDoc` đã `Posted`; chuyển sang cơ chế lập phiếu điều chỉnh tham chiếu.
  - Thay `QuestPDF` bằng **`PdfSharpCore`** trong `WmsExportService.cs` & cập nhật `Dockerfile` chuẩn 512MB.
  - Dọn sạch 25 vị trí thương hiệu cũ và xóa toàn bộ **223 `.cshtml`** + **18 `.html`**.
- **React SPA Pages Delta**:
  - Nâng cấp `Pager` trong `UiKit.jsx` hỗ trợ chọn `15 / 25 / 50` dòng/trang (`PageSize` state).
  - Loại bỏ `MASTER_HTML_MAP` và mọi liên kết `.html` trong `AllScreensPage.jsx`.
  - Bổ sung màn hình Login chuẩn SSO + Quản trị Phiên + Khóa đổi giao diện theo quyền `SysAccess` thực tế.

### Wave 2: Luồng Nghiệp vụ Kho Đầy đủ (Inbound QC/Putaway, Outbound Reserve/Pick/Pack/Ship, 2-Phase Transfer, Full Master SPA) (P1)
- **DB Schema Delta (Migration Wave 2)**:
  - Thêm bảng Inbound: **`PurchaseOrder`**, **`PurchaseOrderLine`**, **`InboundQcInspection`** (`PassQty`, `NgQty`, `DefectReason`, `Inspector`, `InspectedAt`), **`PutawayTask`**.
  - Thêm bảng Outbound: **`StockReservation`** (gắn `SalesOrder`/`SerRo` với `InvBalanceLot`/`Bin`), **`PickWave`**, **`PickWaveTask`**, **`PackingCarton`** (`SsccCode`, `BoxNo`, `WeightKg`, `Dimensions`, `TrackingNo`), **`ShipmentManifest`** (bàn giao ĐVVC + ảnh/chữ ký POD).
  - Bổ sung bảng **`KittingOrder` & `KittingOrderLine`** liên kết `PrdBom`, **`MstCarrierRoute`**, **`InvFTempPrint`**.
  - Mở rộng `InvMoveOrd` thêm `PhaseStatus` (`IN_TRANSIT`, `RECEIVED`), `ShippedAt`, `ReceivedAt`, `ReceivedBy`, `TransitWarehouseId`, `DiscrepancyNote`.
- **Backend API Endpoints Delta**:
  - `/api/v1/purchase-orders` (CRUD, Approve, Convert-to-GRN, 3-Way Match).
  - `/api/v1/inbound-qc` (Submit QC Pass/NG, Auto-route Quarantine Bin, Suggest Putaway).
  - `/api/v1/picking-waves` (Tạo Wave, Auto-FEFO Picklist, Scan Pick Confirm, Pack Carton/SSCC, Dispatch Manifest, Upload POD).
  - `/api/v1/inv-move-ord/{id}/ship` & `/api/v1/inv-move-ord/{id}/receive` (2-Phase In-Transit + Discrepancy).
  - `/api/v1/kitting-orders` (Bung `PrdBom`, Reserve linh kiện, Complete lắp ráp/tháo dỡ).
  - `/api/v1/inv-out/{id}/lots`, `/serials`, `/qr`, `/files` hợp nhất gọn vào flow Xuất kho; `/api/v1/inv-in/{id}/lots`, `/serials`, `/qr` hợp nhất gọn vào flow Nhập kho.
- **React SPA Pages Delta**:
  - Thay thế `GenericModulePage.jsx` cắt 8 cột bằng bộ **Schema-driven Master Pages đầy đủ 1:1** + Form nhiều Tab cho 18 màn hình Master (Phần 3.2), có nút **Xuất Excel (.xlsx)** + **In / Tải PDF** + phân trang 15/25/50 ngay trên thanh công cụ.
  - Xây dựng mới các trang React chuyên sâu:
    - `PurchaseAndAsnPage.jsx` (PO / ASN & Đối chiếu 3 chiều)
    - `InboundQcPutawayPage.jsx` (KCS đầu vào & Putaway theo Bin)
    - `WavePickPackShipPage.jsx` (Reserve → Wave Pick → Pack SSCC → Dispatch & POD)
    - `KittingAssemblyPage.jsx` (Lắp ráp / Tháo dỡ Combo theo `PrdBom`)
    - `RbacMatrixPage.jsx` (Ma trận phân quyền 3 chiều User × Group × Function × Kho)
  - Nâng cấp sâu `InvInPage.jsx`, `InvOutPage.jsx`, `InvMoveOrdPage.jsx`, `InvAuditPage.jsx`: Tích hợp Tab **Lô / Serial / Quét Barcode-QR / Chọn Bin / Hồ sơ đính kèm / In Mẫu biểu TT200** ngay trong Detail Drawer.

### Wave 3: BI Analytics, Tự động Giá vốn Sổ cái, HĐĐT TT78 & Outbox Hệ sinh thái (P2)
- **DB Schema Delta (Migration Wave 3)**:
  - Thêm cột `MovingAvgCost`, `LastPurchaseCost`, `ValuationMethod` vào `InvInventoryValuation` (theo `(OrgId, WarehouseId, ProductId)`).
  - Thêm bảng snapshot BI **`WmsDailyStockSnapshot`** (phục vụ tính DIO, Turnover, ABC-XYZ, Volume Util nhanh không quét toàn bộ lịch sử chứng từ).
  - Thêm liên kết `EInvoiceId`, `EInvoiceStatus`, `EInvoiceLookupCode`, `EInvoiceXmlUrl`, `DeliveryNoteType` (`03XKNB`/`04HGDL`/`01GTKT`) trên `StockDoc` & `InvMoveOrd`.
- **Backend Services & Jobs Delta**:
  - `CostingLedgerService`: Tự động tính Moving Weighted Average / FIFO theo Lô ngay khi `PostDocAsync` và cập nhật `UpInv` (COGS) thật vào dòng xuất; job Chốt kỳ `InvBalanceMonth` khóa sổ tháng.
  - `WmsBiAnalyticsService`: Cung cấp API cho **12 Báo cáo BI mới** (`/api/v1/bi/valuation`, `/cogs-margin`, `/abc-xyz`, `/turnover-dio`, `/expiry-aging`, `/rop-forecast`, `/otif-sla`, `/bin-capacity`, `/audit-shrinkage`, `/rma-supplier-quality`, `/three-way-match`, `/monthly-closing`).
  - `OutboxSyncWorker` & `SlaWatchdogWorker` (`IHostedService`): Đẩy sự kiện đa dòng sang `MiniTrace`, `MiniStamp`, `QinvoiceLite` (phát hành HĐĐT TT78 & Phiếu XK kiêm VCNB), `MiniDMS` (tồn kho khả dụng đa điểm theo vùng).
  - Nâng cấp `/api/ext/issue` hỗ trợ định tuyến kho thông minh (`Nearest / Highest Avail Stock`) thay vì lấy kho đầu tiên.
- **React SPA Pages Delta**:
  - `BiAnalyticsHubPage.jsx` + `ExecutiveDashboardPage.jsx`: Tích hợp biểu đồ Pareto ABC-XYZ, Heatmap sức chứa Bin, Expiry Aging Buckets, OTIF Trend, Export PDF/Excel đa sheet cho từng báo cáo BI và Drill-down thẳng về chứng từ gốc.
  - Bổ sung nút **`XML TT78 / HĐĐT`** ngay trên thanh công cụ chính & từng dòng Phiếu xuất kho / Phiếu chuyển kho nội bộ (`03XKNB`) liên thông trực tiếp `QinvoiceLite`.
