# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP TOÀN DIỆN — MINIPARTS (AUTOMOTIVE SPARE PARTS SUPPLY CHAIN)

> **Phạm vi kiểm toán mã nguồn:** Toàn bộ dự án `MiniParts` (Backend .NET 8 Minimal API, `Models/Entities.cs`, `Data/`, `Services/`, `wwwroot/index.html`, `MiniParts.Tests/`, `MiniParts.csproj`, `Dockerfile`).
> **Chuẩn đối chiếu:** Chuỗi cung ứng Phụ tùng Ô tô & Kho Xưởng Dịch vụ 2026 tại Việt Nam (SAP S/4HANA EWM/MM, Odoo Inventory/Purchase/Repair, DMS Hãng xe 3S/4S, KiotViet/Sapo Auto Parts, MISA AMIS/SME, Nghị định 123/2020 & 70/2025/NĐ-CP + TT78/2021/TT-BTC + TT200/2014).
> **Kiến trúc đích bắt buộc:** 100% Pure React SPA (`clientapp/` + Vite) · .NET 8 REST/Minimal API + PostgreSQL (Neon)/SQLite · Xuất Excel (`.xlsx` via `ClosedXML`) & PDF tiếng Việt thuần managed (`PdfSharpCore`, 0 MB native SkiaSharp, chống OOM Render Free 512MB) · RBAC đa tầng & Tích hợp liên phân hệ (`MiniDMS`, `QinvoiceLite`, `MiniPay`, `MiniRBAC`).

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

| Chỉ số đo đếm thực tế trên codebase | Hiện trạng (`MiniParts` hiện tại) | Chuẩn Đích Enterprise 2026 |
|---|---|---|
| **Số Entity / DbSet hiện tại** | **5 Entity Classes** (`Org`, `Part`, `StockMovement`, `PartsOrder`, `PartsOrderLine`) + **1 Enum** (`PartsOrderStatus`) | **27 Entity Classes** (+22 bảng nghiệp vụ kho Bin/Lô, NCC/PO/GRN, Xưởng RO Pick/Return/Core, Đại lý/Công nợ, Điều chuyển In-Transit, Kiểm kê, Audit) |
| **Số API Routes hiện có** | **29 endpoints** (`Program.cs`: 4 Auth/Session, 1 `/healthz`, 9 Parts/Stock, 1 `/api/stats`, 6 Orders B2B, 2 Orgs/Import không khóa Auth, 6 Export) | **~78 RESTful `/api/v1/...` endpoints** chuẩn hóa RBAC Policy 100%, khóa giao dịch DB (`BeginTransactionAsync` + `RowVersion`), phân trang chuẩn server-side |
| **Kiến trúc UI & Số màn hình** | **0 React components** (`clientapp/` không tồn tại); **1 file HTML tĩnh** (`wwwroot/index.html`, 761 dòng) chứa **5 màn hình** (`dashboard`, `parts`, `alerts`, `movements`, `b2b`) | **100% Pure React SPA (`clientapp/`)** với **24 màn hình** (1 Điều hành + 9 Vận hành lõi + 8 Master Data 1:1 + 6 Báo cáo BI/Kế toán), xóa bỏ hoàn toàn UI HTML tĩnh |
| **Điểm trưởng thành nghiệp vụ** | **`2.4 / 10`** *(Cực kỳ mỏng — chỉ là 5 bảng phẳng CRUD đơn sơ, trộn lẫn 3 loại chứng từ vào 1 bảng, lỗi logic trừ kho ngược trên đơn NCC, thiếu toàn bộ Bin/Lô/RO/GRN/RBAC/Công nợ)* | **`9.5 / 10`** *(Chuẩn Chuỗi cung ứng Phụ tùng 3S/4S: ROP/EOQ → PO NCC → IQC → Putaway Bin/Lô → Workshop RO Pick/Return/Core → B2B Credit → Transfer In-Transit + TT78)* |

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1 Kiểm kê chính xác tài sản mã nguồn hiện hữu (`MiniParts`)

1. **Tầng Dữ liệu (`Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/Seeder.cs`)**:
   - **Đúng 5 thực thể (`DbSet<>`)**:
     1. `Org` (`Id`, `Name`, `ApiKey`, `CreatedAt`) — định danh tenant qua header `X-Api-Key` hoặc cookie `org_key`.
     2. `Part` (`Id`, `OrgId`, `Sku`, `OemCode`, `Name`, `Category`, `Unit`, `LocationBin`, `CostPrice`, `Price`, `StockQty`, `MinStock`, `CreatedAt`, `UpdatedAt`) — `LocationBin` chỉ là chuỗi phẳng 1 vị trí cho toàn bộ tồn kho SKU.
     3. `StockMovement` (`Id`, `OrgId`, `Sku`, `PartName`, `MovementType`, `Qty`, `BalanceAfter`, `RefNo`, `WarehouseCode`, `Note`, `CreatedBy`, `At`) — `WarehouseCode` hardcode `"KHO-PT01"` trong `PartsService.RecordMove`.
     4. `PartsOrder` (`Id`, `OrgId`, `OrderNo`, `DealerCode`, `Status` [`Draft=0`, `Confirmed=1`, `Shipped=2`, `Cancelled=3`], `Total`, `CreatedAt`, `ConfirmedAt`, `ShippedAt`).
     5. `PartsOrderLine` (`Id`, `OrgId`, `OrderId`, `Sku`, `Name`, `Qty`, `UnitPrice`, `LineTotal`).
   - **Dữ liệu seed (`Seeder.cs`)**: Seed **28 mã phụ tùng** (`Part`), **26 bút toán thẻ kho** (`StockMovement`), **12 chứng từ** (`PartsOrder` gồm 6 đơn đại lý `PO260301xx`, 3 đơn NCC `PO-NCC-2603xx`, 3 phiếu điều chuyển `TRF-DL-2603xx`).
2. **Tầng Dịch vụ & API (`Program.cs`, `Services/PartsService.cs`, `Services/ExportService.cs`, `Services/FleetObs.cs`)**:
   - **Đúng 29 endpoints** trong `Program.cs`:
     - Auth & Session (4): `GET /api/whoami`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`.
     - Health (1): `GET /healthz`.
     - Danh mục & Tồn kho (9): `POST /api/parts`, `GET /api/parts`, `GET /api/parts/reorder-alerts`, `GET /api/parts/{sku}`, `POST /api/parts/{sku}/stock`, `POST /api/parts/{sku}/stock-in`, `POST /api/parts/{sku}/stock-out`, `GET /api/parts/{sku}/stock-card`, `GET /api/stock-card`.
     - Thống kê (1): `GET /api/stats`.
     - Đơn hàng B2B (6): `POST /api/orders`, `POST /api/orders/{orderNo}/confirm`, `POST /api/orders/{orderNo}/ship`, `POST /api/orders/{orderNo}/cancel`, `GET /api/orders`, `GET /api/orders/{orderNo}`.
     - Quản trị / Import (2): `POST /api/orgs/register`, `POST /api/import/parts` (**thiếu `.RequireAuthorization()`**).
     - Xuất Excel/PDF (6): `GET /api/v1/export/parts.xlsx`, `GET /api/v1/export/parts.pdf`, `GET /api/v1/export/transfers/{id}/slip.pdf`, `GET /api/v1/export/orders/{id}/slip.pdf`, `POST /api/v1/export/table.xlsx`, `POST /api/v1/export/table.pdf`.
   - **Hạ tầng PDF (`MiniParts.csproj`, `Dockerfile`)**: Hiện đang dùng `QuestPDF 2024.12.3` (native SkiaSharp), thiếu biến môi trường `DOTNET_GCHeapHardLimit=0x10000000` / `DOTNET_GCServer=0` trong `Dockerfile` → nguy cơ OOM khi render PDF trên Render Free 512MB.
3. **Tầng Giao diện (`wwwroot/index.html`)**:
   - **Vi phạm kiến trúc React SPA**: Toàn bộ giao diện nằm trong **1 file `wwwroot/index.html` (761 dòng)** viết bằng JS thuần dựng `innerHTML`. Hoàn toàn **không có `clientapp/` (Vite + React)**.
   - **Đúng 5 màn hình UI (`MODULES`)**:
     1. `dashboard` (*Bảng điều hành Kho PT*): 4 thẻ KPI + 2 biểu đồ SVG (bar theo nhóm hàng, donut theo trạng thái `PartsOrder`) + 10 dòng `StockMovement` mới nhất. Có nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ở subbar.
     2. `parts` (*Danh mục Phụ tùng OEM*): Chỉ có 1 ô tìm kiếm `q` (bỏ qua lọc `category` & `lowStockOnly` mà backend có sẵn), giới hạn cứng `Take(500)`, không phân trang, mở Drawer để Nhập/Xuất kho trực tiếp. Modal `+ Thêm SKU mới` **thiếu hẳn ô nhập `CostPrice`** (backend tự bịa `0.72 * Price`).
     3. `alerts` (*Cảnh báo đặt hàng MinStock*): Bảng chỉ đọc, **không có nút tạo Đề xuất mua / PO NCC**, không có nút Export Excel/PDF trên thanh subbar.
     4. `movements` (*Thẻ kho & Nhập xuất tồn*): Bảng chỉ đọc `take=100`, không lọc ngày/kho/loại giao dịch/SKU, không phân trang, không Export ở subbar.
     5. `b2b` (*Đơn đặt phụ tùng Đại lý*): Modal tạo đơn chỉ cho nhập **1 dòng SKU duy nhất** bằng text thuần (không giỏ hàng nhiều dòng, không tra cứu SKU/Đại lý, không chiết khấu/thuế VAT). Nút Excel/PDF trên subbar trang Đơn hàng lại tải file `parts.xlsx`/`parts.pdf` thay vì xuất danh sách Đơn hàng!

### 1.2 Chấm điểm Trưởng thành Nghiệp vụ (`2.4 / 10`)

| Trụ cột đánh giá | Điểm | Bằng chứng trực tiếp từ mã nguồn |
|---|---:|---|
| **1. Mô hình Dữ liệu & Domain Integrity** | **2.0 / 10** | Chỉ có 5 bảng phẳng; `PartsOrder` trộn lẫn PO Đại lý, PO Nhà cung cấp và Phiếu Điều chuyển bằng tiền tố chuỗi; thiếu Kho, Bin, Lô/HSD, NCC, Đại lý, Dòng xe/Fitment, RO Xưởng. |
| **2. Luồng Nghiệp vụ & Máy Trạng thái** | **2.5 / 10** | Xác nhận `PO-NCC-*` lại **trừ tồn kho** (`ORDER_OUT`); Điều chuyển `TRF-DL-*` trừ kho nguồn mà không nhập kho đích; không có Reserve vs Available, Pick/Pack, Receive/Putaway, Workshop Return/Core. |
| **3. Bảo mật, RBAC & Concurrency** | **1.5 / 10** | `POST /api/orgs/register` & `POST /api/import/parts` mở công khai không Auth; 0 phân quyền Role (bất kỳ user nào cũng sửa được tồn, xuất kho, xem giá vốn); không Transaction/Optimistic Lock chống trừ kho âm đồng thời. |
| **4. React SPA Purity & Master Data 1:1** | **1.0 / 10** | 0% React SPA (dùng HTML/JS thuần trong `wwwroot/index.html`); 0 màn hình Master phụ trợ (Kho, Kệ Bin, NCC, Đại lý, Xe/Fitment); không phân trang `15/25/50`. |
| **5. Báo cáo Quản trị, Giá vốn & BI** | **2.5 / 10** | Chỉ có `/api/stats` tổng quan và 3 sheet Excel cơ bản; `Part.CostPrice` tĩnh không tính BQGQ/FIFO; thiếu Aging, ABC-XYZ, Turnover, Stockout Rate, Công nợ AR, Hao hụt kiểm kê. |
| **6. Hạ tầng & Tuân thủ VN 2026** | **4.5 / 10** | Có `ClosedXML`, tiếng Việt có dấu trên PDF, `/healthz`, SSO cookie + correlation ID; nhưng dùng `QuestPDF` (rủi ro OOM 512MB), thiếu TT78/PXK-KVCNB, thiếu thuế VAT 8%/10%, thiếu PCCC/Lô pin LFP. |
| **TỔNG ĐIỂM TRƯỞNG THÀNH** | **2.4 / 10** | **Prototype demo 5 bảng — chưa đủ cấu trúc dữ liệu lẫn kiểm soát luồng để vận hành kho phụ tùng hoặc chuỗi đại lý thật.** |

### 1.3 Chẩn đoán thẳng thắn 10 lỗ hổng chí mạng khiến logic hiện tại quá mỏng

1. **Thảm họa nghiệp vụ "Mixed-Bag Orders" (`PO` Đại lý + `PO-NCC` + `TRF` chung 1 bảng & trừ kho ngược)**:
   - Trong `Seeder.cs` (dòng 118–133), `PO-NCC-260307` (đơn mua hàng từ nhà cung cấp `NCC-MOBIS`) và `TRF-DL-260311` (điều chuyển sang `VN004`) được lưu chung trong `PartsOrder` với `PO26030101` (đơn đại lý mua hàng).
   - Khi gọi `ConfirmOrderAsync` (`PartsService.cs` dòng 239–259), code **luôn chạy `p.StockQty -= l.Qty` và ghi `ORDER_OUT`**, đồng thời tính `LineTotal = p.Price * qty` (giá bán lẻ thay vì giá nhập). Nghĩa là xác nhận đơn nhập từ NCC lại làm **giảm** tồn kho! Còn phiếu điều chuyển `TRF` trừ tồn kho đi nhưng **không bao giờ cộng tồn cho kho nhận** (`In-Transit` hay `DestinationBin` đều không tồn tại).
2. **Ảo giác Đa kho & Kệ Bin (`LocationBin` chỉ là ghi chú văn bản, `WarehouseCode` hardcode)**:
   - `Part.LocationBin` nằm trực tiếp trên SKU -> một phụ tùng không thể nằm ở 2 kệ hoặc 2 kho khác nhau (VD: 10 cái ở Kệ `A1-01` kho Hà Nội, 5 cái ở Kệ `B2-04` kho TP.HCM).
   - `PartsService.RecordMove` (dòng 42) khóa cứng `WarehouseCode = "KHO-PT01"` bất chấp kho thực tế là gì.
3. **Không phân biệt Tồn vật lý (`OnHand`), Tồn giữ chỗ (`Reserved`), Tồn khả dụng (`Available`), Tồn đi đường (`InTransit`) & Hàng lỗi (`Quarantine`)**:
   - `ConfirmOrderAsync` trừ thẳng `Part.StockQty` ngay khi xác nhận đơn (trước cả lúc thủ kho đi nhặt hàng và đóng gói). Nếu đơn bị hủy trước khi xuất giao hoặc nhặt thiếu trên kệ (short-pick), sổ kho nhảy tăng giảm giả tạo dù hàng chưa rời kệ.
4. **Đứt gãy hoàn toàn luồng Xưởng Dịch vụ (Workshop RO Pick, Partial Issue, Return-to-Bin & Core Return)**:
   - Dù dữ liệu mẫu nhắc đến lệnh sửa chữa `RO26030101..05` và kỹ thuật viên, hệ thống **không có thực thể Lệnh sửa chữa / Phiếu lĩnh phụ tùng Xưởng**, không có cơ chế giữ phụ tùng cho xe đang nằm cầu nâng, không có luồng KTV trả lại phụ tùng mở hộp chưa lắp (`Return-to-Bin`), và **không có thu hồi xác phụ tùng cũ (`Core Return`)** — lỗ hổng kinh điển gây thất thoát/tráo hàng tại gara & đại lý ô tô.
5. **Logic Cảnh báo Đặt hàng (`ReorderAlertsAsync`) ngây thơ & thiếu vòng đời Mua hàng**:
   - Chỉ lấy `StockQty <= MinStock` và gợi ý `Math.Max(10, MinStock * 2 - StockQty)`. Bỏ qua hoàn toàn `OnOrderQty` (hàng đang trên PO NCC sắp về — gây đặt trùng gấp đôi), `ReservedQty`, `SafetyStock`, `LeadTimeDays` từ NCC, `ADU` (mức tiêu thụ bình quân ngày), `MOQ` (số lượng đặt tối thiểu của NCC) và phân loại `ABC-XYZ`. Không có nút chuyển cảnh báo thành `PurchaseRequisition` / `PurchaseOrder`.
6. **Thiếu mã thay thế liên hoàn (`Supersession`), Tra cứu lắp lẫn (`OEM/Aftermarket Cross-Ref`) & Phù hợp dòng xe (`Vehicle Fitment`)**:
   - Đặc thù ngành phụ tùng ô tô là hãng thường xuyên đổi mã linh kiện (`58101-L1A00` → `58101-L1A10`). Hiện `Part` chỉ có 1 chuỗi `OemCode` phẳng, không tra cứu được đời xe/mã máy/VIN, không tự động gợi ý mã thay thế khi mã cũ hết tồn.
7. **Lỗ hổng Bảo mật & Toàn vẹn Dữ liệu nghiêm trọng**:
   - `POST /api/orgs/register` và `POST /api/import/parts` **không có `.RequireAuthorization()`** — ai cũng có thể chèn dữ liệu rác vào `DefaultOrgId` hoặc tạo org mới không giới hạn.
   - Không có `IDbContextTransaction` và không có `RowVersion`/`xmin` trong `StockOutAsync`, `AdjustStockAsync`, `ConfirmOrderAsync` — 2 request đồng thời có thể đọc cùng `StockQty` và gây **âm kho** hoặc sai lệch `BalanceAfter` trên thẻ kho.
   - `AddPartAsync` cho phép sửa trực tiếp `StockQty` (`DC-MASTER`) và `ImportParts` nhập `StockQty > 0` mà **không hề ghi `StockMovement`**.
8. **Không có Quy trình Kiểm kê (`Cycle Count`), QC đầu vào (`IQC`) & Quản lý Lô/Hạn sử dụng (`Lot/Expiry`)**:
   - Dầu nhớt, nước làm mát, ắc quy AGM, pin Lithium `LiFePO4` bắt buộc theo dõi ngày sản xuất, lô nhập, hạn sử dụng (`FEFO`) và ngưỡng sạc bảo quản; hiện hoàn toàn không có bảng `Lot/Serial`. Mọi chỉnh sửa tồn đều dùng `AdjustStockAsync` không qua phiếu kiểm kê mù (`Blind Count`) hay phê duyệt vượt ngưỡng.
9. **Giao diện HTML tĩnh vi phạm 100% chuẩn React SPA & thiếu kiểm soát UX**:
   - Toàn bộ UI là `wwwroot/index.html` (không có React `clientapp/`), bảng `parts` đổ tối đa 500 dòng không phân trang `15/25/50`, modal tạo SKU thiếu `CostPrice`, modal tạo đơn B2B chỉ nhập được 1 dòng, nút Export trên trang Đơn hàng xuất nhầm bảng Phụ tùng.
10. **Rủi ro OOM trên Render Free 512MB & Thiếu chuẩn Hóa đơn/Vận chuyển VN 2026**:
    - Dùng `QuestPDF` (SkiaSharp native heap) thay vì `PdfSharpCore`; thiếu bảng phân tách thuế VAT 8%/10%, thiếu phát hành `HĐĐT TT78` và `Phiếu xuất kho kiêm vận chuyển nội bộ (PXK-KVCNB)` khi luân chuyển liên kho/đại lý.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1 Sơ đồ Luồng Nghiệp vụ End-to-End (Supply Chain → Warehouse Bins → Workshop & B2B & Transfer)

```mermaid
flowchart TD
    A["Quet Dinh Muc Min-Max / ROP & Du bao ADU"] -->|"Available + OnOrder <= ROP"| B["De xuat Mua hang (PR)"]
    B -->|"Phe duyet PR theo han muc"| C["Don Mua Hang NCC (Supplier PO)"]
    C -->|"NCC xac nhan & giao hang"| D["Thong bao Giao hang (ASN) & Nhan hang Cong kho"]
    D -->|"Kiem dem & IQC Chat luong"| E{"Dat IQC?"}
    E -->|"Dat"| F["Putaway Xep ke Bin + Cap nhat Lo/HSD & Gia von BQGQ"]
    E -->|"Loi / Sai quy cach"| G["Khu Cach ly (Quarantine Bin) & Hoan tra NCC (RTV)"]

    F --> H["Ton Kha dung tai Bin (OnHand - Reserved - Quarantine)"]

    H -->|"Kenh 1: Xuong Dich vu"| I["Yeu cau Phu tung theo RO / VIN"]
    I --> J["Giu ton (Soft/Hard Reserve) & Tao Wave Pick List"]
    J --> K["Thu kho Soan hang (Scan Bin + SKU + FEFO Lot)"]
    K -->|"Giao KTV"| L["Xuat Kho Xuong (Workshop Issue) & Thu xac cu (Core)"]
    L -->|"KTV dung thua / Doi ma"| M["Hoan tra Ke Bin (Return-to-Bin) & Nhap kho"]

    H -->|"Kenh 2: Dai ly B2B"| N["Don Dat Hang Dai ly (B2B SO)"]
    N --> O{"Kiem tra Han muc Cong no & Ton kha dung?"}
    O -->|"Vuot han muc / No qua han"| P["Khoa cho Duyet Tin dung (Credit Hold)"]
    P -->|"Ke toan / GD duyet"| Q["Giu ton & Soan dong goi (Pick/Pack)"]
    O -->|"Dat dieu kien"| Q
    Q -->|"Xuat kho + Ky HDĐT TT78"| R["Giao hang B2B & Xac nhan POD"]
    R -->|"Khieu nai / Tra hang"| S["Phieu Tra hang B2B (RMA) & But toan dao"]

    H -->|"Kenh 3: Luan chuyen Noi bo"| T["Lenh Dieu chuyen Kho-Kho (Stock Transfer)"]
    T --> U["Xuat Kho Nguon -> Ton Di duong (In-Transit) + PXK-KVCNB"]
    U --> V["Kho Dich Nhan & Kiem dem"]
    V -->|"Du so luong"| W["Putaway vao Bin Kho Dich"]
    V -->|"Thieu / Vo van chuyen"| X["Bien ban Sai lech Van chuyen (Claim/Adjust)"]

    H -->|"Kiem ke Chu ky ABC"| Y["Phieu Kiem ke Mu (Blind Cycle Count)"]
    Y -->|"Co chenh lech > nguong"| Z["Duyet Chenh lech 2 cap & Ghi So Kho Bat bien"]
```

### 2.2 Chi tiết 6 Luồng Nghiệp vụ Chuẩn Doanh nghiệp & Máy Trạng thái (State Machines)

#### Luồng 1: Bổ sung Tồn kho Tự động & Mua hàng NCC (Replenishment → PR → PO → IQC → GRN → Putaway)
- **Công thức Tái đặt hàng (Replenishment Engine)**:
  - `ADU` (Average Daily Usage) = Tổng xuất thực tế 90 ngày gần nhất (không tính điều chuyển nội bộ) / 90 (có trọng số mùa vụ).
  - `SafetyStock` = $Z \times \sigma_{demand} \times \sqrt{LeadTimeDays}$ (hoặc tối thiểu $\text{MaxDailyUsage} \times \text{MaxLeadTime} - \text{ADU} \times \text{AvgLeadTime}$).
  - `ROP (Reorder Point)` = $(\text{ADU} \times \text{LeadTimeDays}) + \text{SafetyStock}$.
  - `NetAvailable` = $\text{OnHand} - \text{Reserved} - \text{Quarantine} + \text{OnOrder (PO đã duyệt chưa nhận)} + \text{InTransitĐến}$.
  - Kích hoạt đề xuất mua khi `NetAvailable <= ROP`; Số lượng đặt gợi ý = $\max(\text{MOQ}, \text{RoundUpToPack}(\text{MaxStock} - \text{NetAvailable}))$.
- **Máy trạng thái `PurchaseOrder` (NCC)**:
  - `Draft` → `PendingApproval` (nếu tổng tiền > ngưỡng thủ kho, VD > 20 triệu đ) → `Approved` → `SentToVendor` → `PartiallyReceived` / `FullyReceived` → `Invoiced3WayMatched` → `Closed` (hoặc `Cancelled` khi chưa phát sinh GRN).
- **Máy trạng thái `GoodsReceiptNote` (GRN — Nhập kho & Putaway)**:
  - `Receiving` (xe tải/bưu kiện tới cổng, đối chiếu ASN/PO) → `IQC_Inspecting` (kiểm tra tem chính hãng, bao bì, HSD lô dầu/ắc quy) → `PutawayPending` (đưa vào `QuarantineBin` nếu lỗi, hoặc gán gợi ý `TargetBin` còn trống) → `Posted` (cộng `PartBinBalance.OnHand`, cập nhật `CostPrice` bình quân gia quyền tức thời, ghi `StockMovement` loại `GRN_IN`).
- **Đối chiếu 3 chiều (3-Way Match)**: Trước khi Kế toán thanh toán NCC, hệ thống tự đối khớp `PO Qty & Price` ↔ `GRN Accepted Qty` ↔ `Supplier Invoice XML`. Sai lệch > 0.5% tự động khóa thanh toán chờ giải trình.

#### Luồng 2: Cấp phát Phụ tùng Xưởng Dịch vụ (Workshop RO Requisition → Pick → Issue → Return → Core)
- **Tích hợp từ Lệnh sửa chữa (RO / `MiniDMS`)**:
  - Cố vấn dịch vụ (CVDV) mở báo giá/lệnh sửa chữa gắn `RoNo`, `Vin`, `LicensePlate`, `AdvisorId`, `TechnicianId`.
  - Tạo **Phiếu yêu cầu phụ tùng (`WorkshopRequisition`)**: hệ thống kiểm tra tồn khả dụng tại Kho chính (`KHO-PT01`) và gợi ý **Mã thay thế (`Supersession`)** hoặc **Hàng tương đương (`Cross-Reference`)** nếu mã gốc hết tồn.
- **Máy trạng thái `WorkshopRequisition` & `PickList`**:
  - `Requested` → `Reserved` (khóa `ReservedQty` tại Bin cụ thể theo quy tắc `FEFO` cho hóa chất/pin hoặc `FIFO`/gần cửa xuất) → `Picking` (Thủ kho quét QR vị trí Bin + Barcode SKU trên máy/mobile) → `PartiallyIssued` / `IssuedToTech` (xuất thực cho KTV, giảm `OnHand` & `Reserved`, ghi `StockMovement` loại `WORKSHOP_OUT` gắn `RoNo` + `TechCode`).
  - **Hoàn trả phụ tùng thừa (`Workshop Return`)**: Nếu xe không cần thay hoặc CVDV hủy hạng mục, KTV trả phụ tùng còn nguyên tem hộp → Thủ kho kiểm tra ngoại quan (`ReturnQC`) → `ReturnedToBin` (cộng lại Bin, ghi `WORKSHOP_RETURN`) hoặc chuyển `DamagedBin` nếu rách hộp/dính dầu (tính trách nhiệm KTV/Xưởng).
  - **Thu hồi xác phụ tùng cũ (`Core Return`)**: Với nhóm SKU đánh dấu `RequiresCoreReturn = true` (ắc quy chì, pin LFP, máy phát, củ đề, thước lái, đèn pha LED bảo hành), hệ thống **chặn quyết toán đóng RO** nếu KTV chưa nộp xác cũ về quầy Core để ghi nhận `CoreReceipt` (chống thất thoát/bảo hành gian lận).

#### Luồng 3: Bán sỉ Đại lý B2B & Kiểm soát Công nợ (`B2B Sales Order` → Credit Gate → Pick/Pack → Ship + TT78)
- **Tách riêng hoàn toàn khỏi Đơn mua NCC và Điều chuyển** thành bảng `SalesOrder` (`SO-*`).
- **Máy trạng thái `SalesOrder`**:
  - `Draft` → `CreditCheck` (tự động kiểm tra `CurrentDebt + OrderTotal <= CreditLimit` VÀ `OverdueDays <= MaxOverdueDays`):
    - Nếu không đạt → `CreditHold` (chỉ Kế toán trưởng / Giám đốc kinh doanh có quyền `OverrideCreditHold` có lý do audit).
  - → `ConfirmedAndReserved` (giữ `ReservedQty` theo Bin/Lô, **chưa trừ `OnHand`** để số liệu trên kệ luôn khớp kiểm kê vật lý!)
  - → `Picking` → `Packed` (cân kiện, gán mã vận đơn `CarrierTrackingNo`)
  - → `Shipped` (chính thức trừ `OnHand` & `Reserved`, ghi `B2B_OUT`, kích hoạt xuất hóa đơn điện tử `TT78` qua `QinvoiceLite` và ghi công nợ phải thu `AR` qua `MiniPay`)
  - → `Delivered_POD` (đính kèm ảnh biên bản giao nhận có chữ ký đại lý).
- **Xử lý Ngoại lệ Backorder & Hủy/Trả hàng**:
  - **Thiếu tồn một phần**: Cho phép tách đơn (`Split Order`: xuất phần có sẵn `Shipped`, giữ phần thiếu sang `Backorder` liên kết PO NCC sắp về) thay vì chặn cứng toàn đơn.
  - **Hủy đơn**: Chỉ hủy trực tiếp ở trạng thái `Draft` / `CreditHold` / `ConfirmedAndReserved` (giải phóng `ReservedQty`, không cần bút toán đảo kế toán vì hàng chưa rời kho). Nếu đã `Shipped`, **CẤM hủy** — bắt buộc lập phiếu **`SalesReturn (RMA)`** nhập kho lại qua bước IQC và phát hành hóa đơn điều chỉnh giảm theo NĐ 70/2025/NĐ-CP.

#### Luồng 4: Điều chuyển Kho Liên Chi nhánh / Liên Đại lý (`StockTransfer` + `In-Transit` + `PXK-KVCNB`)
- **Máy trạng thái `StockTransfer` (`TRF-*`)**:
  - `Requested` (Kho nhận yêu cầu hoặc Điều vận chủ động cân bằng tồn dư thừa giữa các chi nhánh) → `Approved` (giữ tồn tại Kho nguồn) → `Picking` → `InTransit` (trừ `OnHand` tại `SourceWarehouse/Bin`, **cộng vào `InTransitStock`** của `DestWarehouse`, tự động sinh **Phiếu xuất kho kiêm vận chuyển nội bộ `PXK-KVCNB`** chuẩn TT78!) → `ArrivedAtDest` → `Received` (Kho đích kiểm đếm và Putaway vào Bin đích, giảm `InTransitStock`, cộng `DestBin.OnHand`, ghi `TRANSFER_IN`).
  - **Ngoại lệ mất/hỏng trên đường vận chuyển (`In-Transit Variance`)**: Nếu Kho nguồn xuất 10 cái, Kho đích chỉ nhận 8 nguyên vẹn + 1 vỡ + 1 thiếu → trạng thái chuyển `ReceivedWithDiscrepancy`, tự động lập `TransitClaim` 2 cái treo chờ đối chiếu nhà xe/bảo hiểm vận chuyển (không làm sai lệch tồn khả dụng kho đích).

#### Luồng 5: Kiểm kê Chu kỳ ABC & Điều chỉnh Tồn kho có Kiểm soát (`CycleCount` & `StockAdjustment`)
- Phân nhóm tần suất kiểm kê tự động: Nhóm **A** (chiếm 80% giá trị xuất — kiểm 1 lần/tháng), Nhóm **B** (15% — kiểm mỗi quý), Nhóm **C** (5% — kiểm 6 tháng/lần).
- **Máy trạng thái `CycleCountSheet`**:
  - `Scheduled` → `Counting` (**Blind Count**: ẩn cột `SystemQty` trên phiếu thủ kho để chống đếm đối phó) → `Submitted` (tính chênh lệch `Variance = PhysicalQty - SystemQty` và giá trị `VarianceValue = Variance * CostPrice`) → `PendingApproval` (nếu `|VarianceValue| > 2.000.000 đ` hoặc `|VarianceRate| > 1%` bắt buộc Giám đốc/Kế toán trưởng duyệt) → `Posted` (tạo bút toán `CYCLE_ADJUST` bất biến vào `StockMovement` + cập nhật `PartBinBalance`).

### 2.3 Bảng Kiểm soát Ngoại lệ & Xử lý Biên (Exception Handling Matrix)

| Tình huống Ngoại lệ | Hành vi hệ thống sai/thiếu hiện tại | Quy tắc Xử lý Bắt buộc (Enterprise 2026) |
|---|---|---|
| **2 giao dịch xuất cùng lúc 1 SKU cuối kệ (Race Condition)** | Không có transaction/lock → cả 2 đọc `StockQty = 1` và trừ thành `-1` hoặc sai `BalanceAfter`. | Dùng `IsolationLevel.ReadCommitted` + `SELECT ... FOR UPDATE` (Postgres) / Optimistic `RowVersion` + kiểm tra `OnHand - Reserved >= Qty` ngay trong transaction. |
| **Mã phụ tùng cũ ngừng sản xuất (`Discontinued / Superseded`)** | Báo không tồn tại hoặc hết hàng; NV phải nhớ tay mã thay thế. | Khi tạo RO/SO/PO nhập `OldSku`, hệ thống tự tra chuỗi `PartSupersession`, hiển thị banner chuyển sang `NewSku` (giữ lịch sử quy đổi trên chứng từ). |
| **Nhập kho từ nhà cung cấp nhưng sai giá hoặc giao thiếu/thừa** | `StockInAsync` cộng thẳng số lượng, không có giá nhập, không so với PO. | Chặn nhập vượt PO > dung sai (VD 0% hàng đếm chiếc, ±5% hóa chất rời); giá vốn chênh > 3% so với PO cần Quản lý mua hàng duyệt giá ngoại lệ trước khi Post GRN. |
| **Chứng từ đã xuất kho / hạch toán sai dòng** | `CancelOrderAsync` chặn hủy `Shipped`, còn `AdjustStock` sửa tùy tiện không chứng từ gốc. | Tuyệt đối không sửa/xóa chứng từ đã `Posted`. Mọi sai sót tạo **Chứng từ Đảo (Reversal Document)** tham chiếu `OriginalDocNo` + lý do chuẩn hóa. |
| **Hàng chậm luân chuyển / Pin LFP sụt áp trong kho** | Không theo dõi tuổi lô; ắc quy & pin để kho > 6 tháng chết cell không ai biết. | Theo dõi `Lot.ManufacturedAt`, `Lot.ExpiryDate`, `LastMaintenanceChargeAt` (cảnh báo nạp bảo dưỡng định kỳ 60 ngày cho ắc quy/pin Lithium). |

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1)

Mỗi màn hình Master Data dưới đây bắt buộc là **trang React SPA độc lập trong Sidebar** (chia nhóm khoa học), có **Tìm kiếm nhanh + Bộ lọc đa tiêu chí + Phân trang `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`), **Modal/Drawer CRUD đầy đủ validate**, và 2 nút **`Xuất Excel (.xlsx)`** + **`In / Tải PDF`** ngay trên thanh công cụ màn hình.

| # | Tên Màn hình Master (React Page) | Tình trạng hiện tại | Danh sách Cột DB & Quan hệ FK đầy đủ 1:1 (Bắt buộc) | Chức năng CRUD & Nghiệp vụ đặc thù |
|---|---|---|---|---|
| **M1** | **Danh mục Phụ tùng OEM & Thuộc tính (`PartsMasterPage`)** | **Thiếu nặng** *(hiện thiếu CostPrice trên modal, thiếu Max/ROP/ABC/VAT/Hazmat/Core/Fitment, không phân trang)* | `Id`, `OrgId`, `Sku` (Unique), `OemCode`, `AftermarketCodes`, `Barcode`, `Name`, `PartGroupId` (FK), `UnitId` (FK), `BasePrice`, `CostPrice` (BQGQ read-only sau khởi tạo), `VatRate` (`8%`/`10%`), `MinStock`, `MaxStock`, `ReorderPoint`, `SafetyStock`, `LeadTimeDays`, `AbcClass` (`A/B/C`), `XyzClass` (`X/Y/Z`), `TrackLot` (bool), `TrackSerial` (bool), `RequiresCoreReturn` (bool), `IsHazmat` (bool), `WeightKg`, `Status` (`Active/Superseded/Obsolete`), `SupersededBySku`. | Thêm/Sửa (khóa sửa thẳng `StockQty`), Xem chi tiết 4 tab (Thông số, Tồn theo Kho/Bin, Mã thay thế & Lắp lẫn xe, Thẻ kho), In tem Barcode/QR phụ tùng, Import Excel có validate & sinh phiếu nhập đầu kỳ. |
| **M2** | **Kho hàng & Sơ đồ Kệ Bin (`WarehousesBinsPage`)** | **Thiếu 100%** *(hiện hardcode `KHO-PT01`, `LocationBin` là text)* | **Bảng `Warehouses`**: `Id`, `OrgId`, `Code` (Unique), `Name`, `WarehouseType` (`Hub/Branch/Workshop/Quarantine/Transit`), `Address`, `Province`, `ManagerUserId`, `IsDefault`, `IsActive`.<br>**Bảng `WarehouseBins`**: `Id`, `WarehouseId` (FK), `ZoneCode` (`A-Nhanh`, `B-Nang`, `C-ThanVo`, `D-PinDien`, `Q-CachLy`), `Aisle`, `Rack`, `Level`, `BinCode` (Unique/Wh), `BinType` (`Pick/Bulk/Receiving/Quarantine/Core`), `MaxWeightKg`, `AllowHazmat` (bool), `TempControl` (bool), `IsLocked` (bool). | Tạo kho, sinh hàng loạt mã kệ Bin theo quy tắc `Zone-Aisle-Rack-Level`, khóa/mở Bin khi kiểm kê, hiển thị tỷ lệ lấp đầy Bin (`Occupancy %`) & in nhãn QR dán kệ. |
| **M3** | **Tồn kho chi tiết theo Kho – Bin – Lô (`BinLotInventoryPage`)** | **Thiếu 100%** | **Bảng `PartLots`**: `Id`, `OrgId`, `PartId` (FK), `LotNo`, `ManufacturedDate`, `ExpiryDate`, `LastChargeDate` (pin/ắc quy), `SupplierId` (FK), `GrnNo`.<br>**Bảng `PartBinBalances`**: `Id`, `OrgId`, `PartId` (FK), `WarehouseId` (FK), `BinId` (FK), `LotId` (FK nullable), `StockCondition` (`Good/Quarantine/Damaged/Core`), `QtyOnHand`, `QtyReserved`, `QtyAvailable` (computed), `LastCountedAt`, `RowVersion`. | Tra cứu real-time phụ tùng nằm chính xác ở Kho nào / Kệ nào / Lô nào; thao tác **Chuyển kệ nội bộ (Bin-to-Bin Move)** và **Chuyển trạng thái hàng lỗi (Good → Quarantine)**. |
| **M4** | **Nhà cung cấp & Bảng giá Mua (`SuppliersMasterPage`)** | **Thiếu 100%** | **Bảng `Suppliers`**: `Id`, `OrgId`, `Code`, `Name`, `TaxCode` (MST 10-13 số), `SupplierType` (`OEM_Brand/OES/Aftermarket/Lubricant`), `ContactName`, `Phone`, `Email`, `Address`, `PaymentTermDays`, `BankAccount`, `Currency`, `RatingScore`, `OnTimeRate`, `Status`.<br>**Bảng `SupplierPartCatalog`**: `SupplierId` (FK), `PartId` (FK), `VendorSku`, `ContractPrice`, `Moq`, `OrderMultiple`, `LeadTimeDays`, `IsPreferred`, `ValidFrom`, `ValidTo`. | CRUD NCC & liên kết hàng cung cấp; theo dõi giá hợp đồng theo hiệu lực; chọn NCC ưu tiên (`IsPreferred`) để tự động điền giá và MOQ khi tạo PO từ cảnh báo ROP. |
| **M5** | **Đại lý B2B & Chính sách Tín dụng (`DealersMasterPage`)** | **Thiếu 100%** *(hiện chỉ là chuỗi `DealerCode` tự gõ)* | **Bảng `Dealers`**: `Id`, `OrgId`, `DealerCode` (Unique), `Name`, `TaxCode`, `DealerTier` (`Tier1_3S/Tier2_Garage/Fleet_B2B`), `Address`, `ShippingAddress`, `ContactPhone`, `Email`, `PriceListId` (FK), `CreditLimit`, `CurrentDebt`, `OverdueDays`, `MaxOverdueDays`, `CreditStatus` (`Normal/Warning/Blocked`), `SalesRepId`. | CRUD Đại lý, thiết lập hạng chiết khấu & hạn mức công nợ; đồng bộ số dư nợ từ `MiniPay`; bật/tắt khóa tín dụng có ghi audit log. |
| **M6** | **Bảng giá & Chính sách Chiết khấu (`PriceListsPage`)** | **Thiếu 100%** | **Bảng `PriceLists`**: `Id`, `OrgId`, `Code`, `Name`, `Channel` (`Workshop_Retail/Dealer_B2B/Warranty/Internal`), `Currency`, `ValidFrom`, `ValidTo`, `IsActive`.<br>**Bảng `PriceListItems`**: `PriceListId` (FK), `PartId` (FK), `MinQty` (chiết khấu bậc thang), `UnitPrice`, `DiscountPct`, `NetPrice`. | Quản lý bảng giá bán lẻ xưởng, bảng giá đại lý cấp 1/2, giá bảo hành hãng, chiết khấu số lượng bậc thang; cảnh báo nếu `NetPrice < CostPrice` (bán dưới giá vốn). |
| **M7** | **Dòng xe, Fitment & Mã thay thế (`FitmentSupersessionPage`)** | **Thiếu 100%** | **Bảng `VehicleModels`**: `Id`, `Brand`, `ModelName`, `YearFrom`, `YearTo`, `EngineCode`, `FuelType` (`ICE/HEV/BEV`), `VinPrefix`.<br>**Bảng `PartFitments`**: `PartId` (FK), `VehicleModelId` (FK), `PositionNote` (VD: Trục trước trái), `QtyPerVehicle`.<br>**Bảng `PartSupersessions`**: `OldPartId` (FK), `NewPartId` (FK), `Direction` (`OneWay/TwoWay`), `EffectiveDate`, `Reason`. | Tra cứu phụ tùng theo hãng/đời xe/động cơ; khai báo chuỗi thay thế mã cũ → mã mới và đồ thị lịch sử thay thế (A → B → C) để tự động chuyển hướng khi đặt hàng. |
| **M8** | **Lý do Nghiệp vụ, ĐVT & Đơn vị Vận chuyển (`ReferenceConfigPage`)** | **Thiếu 100%** | **Bảng `Units`**: `Code`, `Name`, `ConversionBaseUnitId`, `ConversionFactor` (VD: Thùng 24 Chai → Chai).<br>**Bảng `AdjustmentReasons`**: `Code`, `Name`, `AccountCode` (TK hạch toán 632/1381/3381), `RequiresApproval`, `MaxAutoValue`.<br>**Bảng `Carriers`**: `Code`, `Name`, `TrackingUrlTemplate`, `ContactPhone`, `CodSupported`. | Chuẩn hóa ĐVT quy đổi (Thùng/Hộp ↔ Cái/Chai), mã lý do kiểm kê/hủy hàng gắn tài khoản kế toán TT200 và danh mục nhà xe/chành xe giao B2B. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Tất cả báo cáo phải hỗ trợ **lọc theo Kho / Nhóm hàng / Thời gian / Đối tác**, **Biểu đồ trực quan (SVG/Chart)**, **Drill-down tới từng chứng từ/SKU**, **Phân trang 15/25/50**, và **Xuất Excel (`.xlsx`) + In/Tải PDF (`.pdf`)** giữ nguyên bộ lọc đang xem.

| # | Tên Báo cáo Quản trị & Tuân thủ | Chỉ số KPI & Công thức Kinh doanh Chính xác | Biểu đồ & Drill-down |
|---|---|---|---|
| **R1** | **Báo cáo Nhập – Xuất – Tồn Tổng hợp & Chi tiết (TT200 Mẫu S10/S11-DN)** | - $\text{Tồn Cuối Kỳ} = \text{Tồn Đầu} + \sum \text{Nhập (GRN + Trả về + Chuyển đến)} - \sum \text{Xuất (Xưởng + B2B + Chuyển đi + Hao hụt)}$<br>- **Giá vốn Bình quân Gia quyền (MAC)** sau mỗi lần nhập: $\text{Cost}_{new} = \frac{Q_{old} \cdot C_{old} + Q_{in} \cdot C_{in}}{Q_{old} + Q_{in}}$ | Stacked Bar Nhập vs Xuất theo tuần; click từng dòng SKU mở ngay Thẻ kho chi tiết (`S12-DN`) với bộ lọc ngày & chứng từ. |
| **R2** | **Phân tích ABC–XYZ & Tuổi tồn kho (Inventory Aging & Dead Stock)** | - **ABC**: Xếp hạng SKU theo $\text{COGS Xuất 12 tháng}$ (A: Top 80%, B: 15% tiếp, C: 5% cuối).<br>- **XYZ**: Hệ số biến thiên nhu cầu $CV = \frac{\sigma_{monthly}}{\mu_{monthly}}$ (X $\le 0.5$ ổn định, Y $0.5–1.0$, Z $> 1.0$).<br>- **Aging Buckets**: `0–30`, `31–90`, `91–180`, `181–365`, `>365 ngày` (Dead Stock) dựa trên ngày nhập lô cũ nhất còn tồn (`LastReceipt/MoveDate`). | Ma trận nhiệt 3×3 `ABC × XYZ` + Stacked Bar vốn bị chôn theo nhóm tuổi tồn; click vào nhóm `>180 ngày` để xuất danh sách đề xuất thanh lý / điều chuyển sang chi nhánh có nhu cầu. |
| **R3** | **Hiệu quả Vốn Tồn kho (Turnover, DOI, GMROI & Fill Rate)** | - **Inventory Turnover** $= \frac{\text{COGS kỳ (năm hóa)}}{\text{Giá trị tồn kho bình quân}}$<br>- **DOI (Days of Inventory)** $= \frac{365}{\text{Inventory Turnover}}$<br>- **GMROI** $= \frac{\text{Lợi nhuận gộp (Doanh thu - COGS)}}{\text{Giá trị tồn kho bình quân theo giá vốn}}$<br>- **First-Time Fill Rate (%)** $= \frac{\text{Số dòng RO/SO đáp ứng đủ ngay lúc yêu cầu}}{\text{Tổng số dòng yêu cầu}} \times 100\%$ | Line Chart xu hướng Turnover & Fill Rate 12 tháng; Bảng Top 20 SKU gây mất doanh thu do hết hàng (`Lost Sales / Backorder Value`). |
| **R4** | **Doanh thu, Lợi nhuận Gộp & Công nợ Đại lý B2B (AR Aging)** | - **Doanh thu thuần** $= \sum \text{SL xuất} \times \text{Đơn giá net} - \text{Chiết khấu} - \text{Hàng trả RMA}$<br>- **Biên lợi nhuận gộp (%)** $= \frac{\text{Doanh thu thuần} - \text{COGS}}{\text{Doanh thu thuần}} \times 100\%$<br>- **DSO** $= \frac{\text{Phải thu cuối kỳ}}{\text{Doanh thu B2B ngày}}$ · Chia tuổi nợ `Trong hạn`, `1–30 ngày`, `31–60 ngày`, `>60 ngày`. | Combo Bar/Line Doanh thu & Biên LN theo Hạng đại lý; Click tên đại lý mở sao kê đơn hàng + trạng thái hóa đơn `TT78` & hạn mức tín dụng. |
| **R5** | **Hiệu suất Nhà cung cấp & Tiến độ Mua hàng (Vendor OTIF & Lead-Time)** | - **Vendor OTIF (%)** $= \frac{\text{Số PO giao đúng hạn (±1 ngày) \& đủ số lượng}}{\text{Tổng số PO đã đóng}} \times 100\%$<br>- **Lead-Time Variance** $= \text{Ngày GRN thực tế} - (\text{Ngày đặt PO} + \text{LeadTime cam kết})$<br>- **Defect Rate (PPM / %)** $= \frac{\text{SL loại ở IQC}}{\text{Tổng SL nhận}} \times 100\%$ | Scatter/Bar đánh giá điểm NCC (OTIF vs Sai lệch giá PO–HĐ); Drill-down danh sách PO trễ hạn đang gây thiếu hàng ở xưởng. |
| **R6** | **Tiêu hao Xưởng Dịch vụ, Thu hồi Xác cũ (Core) & Sai lệch Kiểm kê** | - **Workshop Return Rate (%)** $= \frac{\text{SL KTV trả lại}}{\text{SL đã xuất cho RO}}$<br>- **Core Recovery Rate (%)** $= \frac{\text{Số xác cũ thu hồi}}{\text{Số phụ tùng bắt buộc Core đã xuất}}$<br>- **Inventory Shrinkage (%)** $= \frac{|\sum \text{Giá trị thiếu kiểm kê}|}{\text{Tổng giá trị tồn kho bình quân}} \times 100\%$ | Bảng xếp hạng sai lệch theo Kho/Bin, KTV có tỷ lệ trả phụ tùng hoặc nợ xác cũ cao; Xuất biên bản kiểm kê (Mẫu `05-VT` TT200) ký số PDF. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1 Ma trận Phân quyền RBAC (7 Vai trò Chuẩn — Cưỡng chế tại API & UI)

*(Thay thế trạng thái hiện tại `RequireAuthorization()` chỉ kiểm tra đã đăng nhập mà không kiểm tra Role và ẩn/hiện nhầm giá vốn với mọi user).*

| Nhóm Chức năng / Endpoint | `SystemAdmin` | `SupplyChainMgr` | `WarehouseMgr` | `WarehouseKeeper` | `Procurement` | `ServiceAdvisor` | `B2B_Accountant` |
|---|---|---|---|---|---|---|---|
| Quản trị Org, Kho, Bin, RBAC, Audit Log | Full | Xem / Cấu hình Bin | Sửa Bin kho mình | Chỉ xem | Không | Không | Không |
| Xem & Sửa `CostPrice` (Giá vốn nhập) | Full | Full | Xem | **ẨN 100%** | Full (giá mua) | **ẨN 100%** | Full |
| Danh mục Phụ tùng, Fitment, Supersession | Full | Full | Đề xuất sửa | Chỉ xem | Sửa thông số mua | Chỉ xem & tra cứu | Chỉ xem bảng giá |
| Tạo Đề xuất Mua (PR) & Duyệt PO NCC | Full | Duyệt mọi mức | Tạo PR | Không | Tạo PR/PO (<20tr) | Tạo PR khẩn VOR | Đối chiếu 3-way match |
| Nhận hàng GRN, IQC, Putaway, Pick/Pack | Không (Audit) | Giám sát | Duyệt GRN/Quarantine | **Thực thi chính** | Theo dõi | Không | Không |
| Phiếu Lĩnh Phụ tùng Xưởng (RO) & Hoàn trả | Không | Giám sát | Xuất kho / Nhận trả | Soạn hàng & Thu Core | Không | **Tạo/Hủy RO Req** | Đối soát giá vốn RO |
| Đơn B2B: Tạo SO / Duyệt Credit Hold / Ship | Full | Duyệt ngoại lệ | Xuất giao Ship | Soạn & Đóng gói | Không | Không | **Tạo SO & Duyệt Nợ** |
| Kiểm kê & Duyệt Điều chỉnh Sai lệch | Audit | **Duyệt > 2 triệu đ** | Tạo đợt & Duyệt $\le 2$tr | Đếm mù (Blind) | Không | Không | Đồng kiểm & Post sổ |
| Xuất Hóa đơn TT78 / PXK-KVCNB / Báo cáo BI | Full | Full BI | Báo cáo Kho/Bin | In Phiếu Pick/Slip | Báo cáo NCC | In Báo giá RO | **Phát hành TT78 & AR** |

### 5.2 Quy tắc Tự động hóa & SLA Vận hành (Automation & SLA Rules)

1. **Auto-PR (Tự động gom Đề xuất Mua hàng hàng ngày 07:30)**: Quét toàn bộ SKU có `NetAvailable <= ROP`, nhóm theo `PreferredSupplierId` của từng kho để đề xuất 1 PR/NCC kèm kiểm tra MOQ và ngân sách tháng.
2. **SLA Cấp phát Xưởng Dịch vụ (Workshop SLA)**:
   - Lệnh `VOR` (Vehicle Off Road — xe nằm xưởng chờ phụ tùng gấp): Thủ kho phải nhận & phản hồi Pick trong **15 phút**; quá 30 phút chưa xuất → cảnh báo đỏ lên màn hình `WarehouseMgr` & `ServiceAdvisor`.
   - Lệnh bảo dưỡng định kỳ (`PM`): SLA soạn hàng **45 phút** trước giờ hẹn giao xe.
3. **Auto-Supersession & Fitment Alert**: Khi user thêm SKU cũ (`Status = Superseded`) vào đơn B2B hoặc RO, API/UI tự bật hộp thoại chuyển sang `SupersededBySku` kèm tồn kho khả dụng của mã mới.
4. **Credit Gate B2B Tự động**: Chặn chuyển trạng thái `SalesOrder` sang `ConfirmedAndReserved` nếu `Dealer.CurrentDebt + OrderTotal > Dealer.CreditLimit` hoặc có hóa đơn quá hạn `> MaxOverdueDays`. Tự động giải tỏa khi `MiniPay` báo webhook thanh toán đủ công nợ.
5. **SLA Bảo quản Pin LFP & Hóa chất**: Cron job tuần tự kiểm tra lô ắc quy / pin Lithium chưa xuất > **60 ngày** kể từ `LastChargeDate` → tự tạo tác vụ kiểm tra điện áp/sạc bảo quản cho thủ kho.

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Hóa đơn điện tử & Chứng từ Lưu thông hàng hóa (Nghị định 123/2020/NĐ-CP, Nghị định 70/2025/NĐ-CP & TT78/2021/TT-BTC)**:
   - Xuất bán B2B hoặc xuất bán lẻ phụ tùng tại xưởng bắt buộc liên thông `QinvoiceLite` để phát hành HĐĐT XML chuẩn `2.1.0` có chữ ký số và tách rõ dòng thuế suất **VAT 8% / 10%** theo danh mục hàng hóa giảm thuế GTGT hiện hành 2026 (dịch vụ & một số nhóm phụ tùng chịu 10% vs nhóm được giảm 8%).
   - Khi thực hiện **Điều chuyển nội bộ (`StockTransfer`)** từ Kho trung tâm ra Chi nhánh hoặc xuất hàng đi bảo hành/lưu động, hệ thống bắt buộc sinh **Phiếu xuất kho kiêm vận chuyển nội bộ (`PXK-KVCNB`)** điện tử (Mẫu 03/XKNB) có mã cơ quan thuế thay cho phiếu giấy viết tay để tránh rủi ro bị QLTT xử phạt hàng không hóa đơn chứng từ trên đường.
2. **Chuẩn Kế toán Kho Doanh nghiệp (TT200/2014/TT-BTC & TT133/2016/TT-BTC)**:
   - Bất biến lịch sử thẻ kho (`StockMovement` append-only, nghiêm cấm `UPDATE/DELETE` sổ cái đã ghi; sai sót chỉ tạo chứng từ đảo).
   - Cung cấp đúng biểu mẫu xuất PDF/Excel theo chuẩn Việt Nam: Phiếu Nhập kho (`Mẫu 01-VT`), Phiếu Xuất kho (`Mẫu 02-VT`), Biên bản Kiểm kê (`Mẫu 05-VT`), Thẻ kho (`Mẫu S12-DN`).
   - Áp dụng **Giá bình quân gia quyền tức thời (Moving Average Cost)** hoặc **FIFO theo Lô**, tách bạch rõ giá trị tồn theo `CostPrice` (giá vốn kế toán) với `Price` (giá bán niêm yết) — khắc phục lỗi hiện tại ở `StatsAsync` (`PartsService.cs` dòng 201) đang lấy `p.Price * p.StockQty` làm "Giá trị tồn kho"!
3. **An toàn PCCC, Hóa chất & Pin Năng lượng (QCVN & Quy định 2026)**:
   - Phân tách Bin bắt buộc cho dầu nhớt (`A1`), nước làm mát, ắc quy axit-chì và pin Lithium `LiFePO4` (cờ `IsHazmat`, ngưỡng nhiệt độ, giới hạn tải trọng kệ, cảnh báo PCCC khi Putaway nhầm Bin thường).
4. **Bảo vệ Dữ liệu cá nhân & Bảo mật Hệ thống (Nghị định 13/2023/NĐ-CP & An toàn Web)**:
   - Khóa Auth 100% các endpoint mở lậu (`/api/orgs/register`, `/api/import/parts`); che giấu/mã hóa thông tin cá nhân tài xế/khách lẻ/KTV trên API public và PDF công khai.
   - Ghi bảng `ImmutableAuditLog` (ai, vai trò gì, IP, Correlation-Id, thay đổi trường nào trước/sau) cho mọi thao tác nhạy cảm (sửa giá vốn, duyệt công nợ vượt hạn mức, điều chỉnh kiểm kê, hủy đơn).
   - **Tuyệt đối sạch thương hiệu & bí mật**: Không để bất kỳ tên công ty/nền tảng cũ hay chuỗi bí mật (API Key, DB connection, Redis URL, SSO Secret) xuất hiện trong giao diện, PDF, Excel, XML hay mã nguồn client.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (EXECUTION PLAN — WAVE 1 / 2 / 3)

### 6.1 Delta Lược đồ Cơ sở dữ liệu (DB Schema Delta — Bổ sung 22 Bảng + Nâng cấp 4 Bảng hiện hữu)

- **Nâng cấp 4 bảng hiện hữu**:
  1. `Parts`: Bổ sung `PartGroupId`, `UnitId`, `Barcode`, `VatRate`, `MaxStock`, `ReorderPoint`, `SafetyStock`, `LeadTimeDays`, `AbcClass`, `XyzClass`, `TrackLot`, `TrackSerial`, `RequiresCoreReturn`, `IsHazmat`, `Status`, `SupersededByPartId`, `RowVersion`.
  2. `StockMovements`: Bổ sung `WarehouseId` (FK), `BinId` (FK), `LotId` (FK nullable), `UnitCost`, `TotalCostValue`, `RefDocType` (`GRN|RO|SO|TRF|ADJ|RMA|CORE`), `RefDocId`, `CorrelationId` (gắn Index `(OrgId, WarehouseId, PartId, At)`).
  3. `PartsOrders` → Chuyển hóa chuẩn thành `SalesOrders` (B2B) có `DealerId` (FK), `WarehouseId` (FK), `PriceListId`, `CreditCheckedBy`, `CreditStatus`, `Subtotal`, `DiscountTotal`, `VatTotal`, `GrandTotal`, `CarrierId`, `TrackingNo`, `PodUrl`, `EInvoiceId` (giữ mapping view/migration chuyển đổi 6 đơn B2B seed cũ, tách 3 đơn `PO-NCC-*` sang `PurchaseOrders` và 3 phiếu `TRF-*` sang `StockTransfers`).
  4. `Orgs`: Bổ sung `TaxCode`, `Address`, `Phone`, `CostingMethod` (`MAC|FIFO`), `DefaultVatRate`.
- **Thêm mới 22 bảng**:
  - *Kho & Vị trí & Lô*: `Warehouses`, `WarehouseBins`, `PartLots`, `PartBinBalances` (kèm `RowVersion`), `BinTransfers`.
  - *Danh mục chuyên sâu ô tô*: `PartGroups`, `Units`, `VehicleModels`, `PartFitments`, `PartSupersessions`, `AdjustmentReasons`, `Carriers`.
  - *Mua hàng & Nhập kho*: `Suppliers`, `SupplierPartCatalog`, `PurchaseRequisitions`, `PurchaseOrders`, `PurchaseOrderLines`, `GoodsReceipts`, `GoodsReceiptLines`.
  - *Bán hàng B2B & Xưởng & Điều chuyển & Kiểm kê*: `Dealers`, `PriceLists`, `PriceListItems`, `SalesOrderLines` (tách từ `PartsOrderLines`), `SalesReturns`, `WorkshopRequisitions`, `WorkshopReqLines`, `CoreReturns`, `StockTransfers`, `StockTransferLines`, `CycleCountSheets`, `CycleCountLines`, `ImmutableAuditLogs`.

### 6.2 Kế hoạch Thực thi Chia 3 Đợt (Wave 1 / Wave 2 / Wave 3)

#### WAVE 1: Củng cố Lõi Kiến trúc, 100% React SPA, Bảo mật & Chống OOM Render Free (Ưu tiên Bắt buộc)
1. **Chuyển đổi 100% UI sang Pure React SPA (`clientapp/` + Vite)**:
   - Khởi tạo `clientapp/` (React 18 + Vite + React Router + Design System nhất quán `#047857`), biên dịch bundle ra `wwwroot/` (xóa sạch `wwwroot/assets/index-*` trước build), loại bỏ hoàn toàn file HTML tĩnh nghiệp vụ 761 dòng hiện tại.
   - Bố trí thanh công cụ Trang chủ & mọi màn hình danh sách luôn hiển thị rõ ngay lập tức nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`**.
2. **Sửa Hạ tầng PDF chống OOM 512MB & Vá lỗ hổng Auth/Concurrency**:
   - Thay thế `QuestPDF` bằng **`PdfSharpCore`** thuần managed C# trong `ExportService.cs` (font `DejaVu Sans` trên Linux Docker) + cập nhật `Dockerfile` thêm `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
   - Bắt buộc `[Authorize(Policy = "...")]` cho 100% API nghiệp vụ; khóa `/api/orgs/register` và `/api/import/parts`; ẩn `CostPrice` với vai trò không có quyền.
   - Bọc toàn bộ giao dịch tồn kho (`StockIn`, `StockOut`, `Confirm`, `Adjust`) trong `IDbContextTransaction` + `RowVersion` + phân trang chuẩn `?page=1&pageSize=25` (`15/25/50`).
3. **Tách bảng "Mixed-Bag" & Ra mắt Bộ Master Data Nền tảng (Wave 1 React Pages)**:
   - Tách `PurchaseOrders` & `StockTransfers` ra khỏi `PartsOrders` (`SalesOrders`), chấm dứt ngay lỗi xác nhận `PO-NCC-*` bị trừ kho!
   - Triển khai các trang React: `DashboardPage`, `PartsMasterPage` (đủ cột + CostPrice + phân trang 15/25/50), `WarehousesBinsPage`, `BinLotInventoryPage`, `SuppliersMasterPage`, `DealersMasterPage`, `StockCardPage`, `ReorderEnginePage` (công thức ROP thực + nút tạo nhanh PR/PO).

#### WAVE 2: Chuỗi Vận hành Xưởng RO, Mua hàng 3-Way Match, Điều chuyển In-Transit & Kiểm kê Mù
1. **Triển khai Backend & API `/api/v1/...`**:
   - **Procurement**: `POST /api/v1/purchase-requisitions/generate-from-rop`, `POST /api/v1/purchase-orders`, `POST /api/v1/purchase-orders/{id}/approve`, `POST /api/v1/grn` (IQC → Putaway → cập nhật giá vốn MAC), `POST /api/v1/grn/{id}/three-way-match`.
   - **Workshop Pick & Core**: `POST /api/v1/workshop-reqs`, `POST /api/v1/workshop-reqs/{id}/reserve`, `POST /api/v1/workshop-reqs/{id}/issue`, `POST /api/v1/workshop-reqs/{id}/return-to-bin`, `POST /api/v1/core-returns/receive`.
   - **B2B Sales & Credit**: `POST /api/v1/sales-orders/{id}/credit-check`, `POST /api/v1/sales-orders/{id}/pick-pack`, `POST /api/v1/sales-orders/{id}/ship`, `POST /api/v1/sales-returns`.
   - **Transfer & Cycle Count**: `POST /api/v1/transfers/{id}/dispatch` (chuyển `InTransit`), `POST /api/v1/transfers/{id}/receive`, `POST /api/v1/cycle-counts/{id}/submit`, `POST /api/v1/cycle-counts/{id}/approve`.
2. **Triển khai 9 Trang React Vận hành & Master Mở rộng**:
   - `PurchaseOrdersPage`, `GoodsReceiptsPage` (màn hình IQC & Putaway gợi ý Bin), `WorkshopPickPage` (theo dõi SLA RO & thu hồi xác Core), `SalesOrdersB2BPage` (giỏ hàng nhiều dòng, check công nợ, tách Backorder), `StockTransfersPage` (quản lý In-Transit & biên bản sai lệch), `CycleCountsPage` (đếm mù & phê duyệt chênh lệch), `PriceListsPage`, `FitmentSupersessionPage`, `ReferenceConfigPage`.

#### WAVE 3: Báo cáo BI Chuyên sâu, Tuân thủ TT78/TT200 & Liên thông Hệ sinh thái
1. **Triển khai 6 Báo cáo BI & Kế toán Kho (Full Chart + Drill-down + Export `.xlsx`/`.pdf`)**:
   - `ReportNxtPage` (NXT TT200 S10/S11-DN & Giá vốn MAC), `ReportAbcAgingPage` (Ma trận ABC-XYZ & Dead Stock), `ReportTurnoverFillRatePage` (Turnover, DOI, GMROI, Lost Sales), `ReportB2BRevenueArPage` (Doanh thu & Công nợ AR Aging), `ReportVendorSlaPage` (OTIF & Lead-time NCC), `ReportWorkshopShrinkagePage` (Tiêu hao RO, Core Recovery & Shrinkage).
2. **Tích hợp Liên ứng dụng (Cross-App Webhooks & Outbox Pattern)**:
   - **`MiniDMS` / `MiniVehicle`**: Đồng bộ Lệnh sửa chữa (RO) & Tra cứu phụ tùng theo số khung VIN → tự sinh `WorkshopRequisition` và trả ngược chi phí giá vốn phụ tùng thực xuất về RO khi đóng lệnh.
   - **`QinvoiceLite` / `MiniTVAN`**: Phát hành HĐĐT chuẩn TT78 `2.1.0` khi `SalesOrder` chuyển `Shipped`, và phát hành `PXK-KVCNB` điện tử khi `StockTransfer` chuyển `InTransit` (có nút xem XML TT78/Hilo ngay trên trang Chứng từ & Thanh công cụ).
   - **`MiniPay`**: Đồng bộ tức thời `CreditLimit`, `CurrentDebt`, `OverdueDays` của Đại lý và hạch toán thu nợ khi đơn hàng hoàn tất.
   - **`MiniRBAC`**: Đồng bộ chính sách quyền theo Kho (`UserWarehouseScope`) và Role 7 cấp độ.
3. **Cổng Kiểm định Go-Live (5 Bước Bắt buộc)**:
   - Dọn sạch bundle cũ → `npm run build` trong `clientapp/` (0 lỗi) → `dotnet build -c Release -p:LangVersion=12.0` (0 lỗi) → `dotnet test` đạt 100% pass (bao gồm test Transaction/Concurrency, PO-GRN, Workshop Issue/Return, Credit Hold, Export `.xlsx`/`.pdf` không OOM) → Deploy Render LIVE kiểm tra HTTP `200 OK` + magic bytes `PK`/`%PDF-` + Headless Chrome `1440×900` xác nhận 0 lỗi Console/HTTP, 0 tràn ngang, hiển thị đủ Master & nút xuất file.
