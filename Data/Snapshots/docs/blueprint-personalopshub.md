# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP TOÀN DIỆN — PERSONALOPSHUB (ENTERPRISE EDITION 2026)

> **Phạm vi tài liệu**: Kiểm toán kiến trúc nghiệp vụ thực tế từ mã nguồn `PersonalOpsHub` (`.NET 8 + EF Core 8 + React 18 SPA`) và thiết kế bản thiết kế nâng cấp đạt chuẩn SaaS doanh nghiệp Việt Nam 2026 (tham chiếu chuẩn vận hành SAP Business One, Odoo 18, KiotViet, Sapo, MISA AMIS/meInvoice & Base.vn).
> **Nguyên tắc kiến trúc**: 100% React SPA (tuyệt đối không dùng `.html` UI tĩnh, Razor `.cshtml` hay `<iframe>` nhúng nghiệp vụ), đầy đủ Master Data trực quan, phân trang `15/25/50`, xuất `.xlsx` / `.pdf` / `XML TT78 2.1.0` chuẩn tiếng Việt & an toàn tài nguyên Render Free 512MB.

---

## MỤC LỤC
1. [Section 1: Hiện trạng Thực tế & Chẩn đoán Độ trưởng thành Nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-độ-trưởng-thành-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data Bắt buộc](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / Wave 2 / Wave 3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--wave-2--wave-3)

---

## SECTION 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ TRƯỞNG THÀNH NGHIỆP VỤ

### 1.1. Kiểm đếm Thực tế Codebase (Verified Metrics)

| Thành phần Kiến trúc | Số lượng Thực tế | Chi tiết Định vị trong Mã nguồn |
|---|---:|---|
| **EF Core Entities (`DbSet<T>`)** | **19** | `Data/AppDbContext.cs`: `ScheduledJob`, `JobExecutionLog`, `PartTimeJobLead`, `MacroSnapshot`, `EcommerceWorkflow`, `WorkflowRunLog`, `EcommerceProduct`, `EcommerceOrder`, `CustomerContact`, `EmailTemplate`, `EmailDeliveryLog`, `QuickNote`, `FreeApiResource`, `DataProtectionKeyRecord`, `SupplierOffer`, `SourcingMarketScanLog`, `ShipmentBatch`, `ShipmentExpenseItem`, `WarehouseMovementLog` |
| **API Endpoints (`Controllers/*.cs`)** | **80** | 13 Controllers: `AuthController` (3), `DashboardController` (1), `EcommerceController` (7), `EcosystemBridgeController` (3), `EmailStudioController` (6), `ExportController` (8), `HealthController` (1), `JobsController` (7), `PartTimeLeadsController` (5), `ResourcesController` (7), `ShipmentLedgerController` (11), `SourcingController` (14), `WorkflowsController` (7) |
| **Frontend Architecture** | **100% React SPA** | `clientapp/` (Vite + React 18) biên dịch vào `wwwroot/assets/`. Không có file `.html` nghiệp vụ tĩnh hay `.cshtml`. `PartTimeEmailPage.jsx` chỉ dùng `<iframe sandbox="" srcDoc>` để cô lập XSS khi xem trước mẫu Email HTML |
| **Màn hình Điều hướng (`App.jsx` `subMenus`)** | **21** | 6 module trên Topbar (`dashboard`: 2, `jobs`: 3, `parttime-email`: 3, `workflows`: 4, `sourcing`: 7, `utilities`: 2), kèm 5 sub-tab nội bộ trong `ShipmentLedgerView.jsx`, 3 chế độ trong `PlaybooksEcosystemView.jsx`, và 9 drawer/modal thao tác |
| **Dữ liệu Khởi tạo (Seeders)** | **188+ bản ghi mẫu** | `SupplierOffer`: **117 SKU** duy nhất (15 ngành); `ShipmentBatch`: **8 lô**; `EcommerceProduct`: **12 SKU**; `EcommerceOrder`: **15 đơn**; `CustomerContact`: **10**; `EmailTemplate`: **4**; `ScheduledJob`: **6**; `EcommerceWorkflow`: **5**; `FreeApiResource`: **12**; `PartTimeJobLead`: **8**; `MacroSnapshot`: **4**; `QuickNote`: **3** |

### 1.2. Chẩn đoán Chuyên sâu: Tại sao Logic Nghiệp vụ Hiện tại còn Quá Mỏng?

**Điểm trưởng thành nghiệp vụ tổng thể: `5.2 / 10.0`**

> [!NOTE]
> `PersonalOpsHub` vượt trội hơn một app CRUD sơ khai nhờ có sẵn bộ tính toán Unit Economics đa sàn 2026 (`SourcingCalculatorService`), mô phỏng 7 chế độ thuế (`ShipmentLedgerService`), sinh XML TT78 + ký XAdES-BES (`Tt78HiloXmlService`) và xuất Excel/PDF. Tuy nhiên, nếu đặt lên bàn cân **Enterprise SaaS thực chiến tại Việt Nam 2026**, lõi nghiệp vụ mới dừng ở mức **"bộ công cụ tính toán & bảng ghi nhận rời rạc"**, chưa phải hệ thống ERP/Ops khép kín vì 10 lỗ hổng chí mạng sau:

| Trụ cột Đánh giá | Điểm /10 | Chẩn đoán Thực tế từ Mã nguồn |
|---|---:|---|
| 1. Mô hình Dữ liệu & Liên kết (FK/Integrity) | **4.0** | **Không có bất kỳ Khóa ngoại (`ForeignKey`) thực sự nào** trong `AppDbContext.cs`! `EcommerceOrder.ProductSku`, `ShipmentBatch.SkuCode`, `WorkflowRunLog.WorkflowId`, `ShipmentExpenseItem.BatchId` đều chỉ là cột giá trị rời rạc; sửa mã SKU ở một nơi làm đứt gãy toàn bộ liên kết lịch sử. |
| 2. Tách biệt Tồn kho & Chuỗi Cung ứng | **3.5** | Tồn tại **2 kho tồn tách biệt không nói chuyện với nhau**: `EcommerceProduct.StockQty` (trừ khi tạo đơn TMĐT) và `ShipmentBatch.QuantityReceived - QuantitySold - QuantityDamaged` (trong `WarehouseMovementLog`). Xuất bán đơn hàng trên `WorkflowsPage` hoàn toàn không trừ vào lô hàng nhập khẩu đang theo dõi! |
| 3. Máy trạng thái & Giao dịch Bù trừ | **3.5** | `EcommerceController.UpdateOrderStatus` cho phép ghi đè bất kỳ chuỗi `Status` nào (`Mới` ↔ `Hoàn/Hủy` ↔ `Hoàn tất`). Chuyển đơn sang `Hoàn/Hủy` **không hoàn trả tồn kho `StockQty`**, không cộng cước hoàn 28.000đ vào lỗ thực tế. `AdvanceStageAsync` ở Sổ cái cho phép nhảy cóc từ bước 1 thẳng bước 7 không cần chứng từ và **tự bịa mã tờ khai, mã tem, số hóa đơn giả lập**. |
| 4. Độ thực thi của Workflow & Automation | **4.5** | `WorkflowEngineService.cs` rẽ nhánh cứng theo tên mã (`code.Contains("NEW_ORDER" / "CART" / "STOCK" / "REVIEW")`). Nếu người dùng tạo workflow mới với `StepsJson` tùy chỉnh, hệ thống chạy vào nhánh `default` (chốt lãi cuối ngày) và giả lập thành công từng bước! `WF_LOW_STOCK_PO` chỉ tạo một `QuickNote` văn bản thay vì tạo Phiếu đề xuất nhập hàng (PR/PO) thật. |
| 5. Phân tách Master Data & Cấu hình Động | **4.0** | Toàn bộ tham số sống còn đang bị **hardcode trong mã C#**: biểu phí Shopee/TikTok (`SourcingCalculatorService.cs:63-108`), thông tin công ty phát hành hóa đơn & MST người mua (`Tt78HiloXmlService.cs:20-75`), danh sách loại chi phí, kho đích, nhà vận chuyển. Khi sàn đổi phí PiShip hay tăng phí hạ tầng, phải sửa code và deploy lại. |
| 6. Phê duyệt (Maker-Checker) & Ngoại lệ | **2.5** | Thiếu 100% quy trình duyệt ngân sách nhập lô hàng, duyệt chi phí phát sinh DEM/DET, duyệt xuất hủy hàng lỗi, và không có hàng đợi xử lý ngoại lệ (hải quan giữ kiểm hóa, giao thiếu hàng, đơn hoàn bom COD, email bounce). |
| 7. Báo cáo BI, Đối soát & Kế toán Thực | **4.5** | Thiếu báo cáo đối soát tiền về ví sàn (Payout Reconciliation), tuổi nợ tồn kho (Inventory Aging), phân tích chênh lệch giá vốn dự toán vs thực tế (Landed Cost Variance), báo cáo công nợ NCC/ĐVVC, và báo cáo thu nhập Freelance thực nhận. |
| 8. Phân quyền RBAC & Bảo mật Dữ liệu | **3.5** | `OpsAuthService.cs` chỉ có 1 vai trò `Admin` duy nhất. Toàn bộ API `/api/v1/sourcing/*`, `/api/v1/ledger/batches*`, `/api/v1/export/*` gắn `[AllowAnonymous]` — **người lạ chưa đăng nhập xem và tải được toàn bộ P&L lô hàng, giá vốn, số tờ khai hải quan và XML hóa đơn**. |
| 9. Tuân thủ Pháp luật & Thuế VN 2026 | **5.5** | Có engine 7 chế độ thuế nhưng **tính độc lập từng lô**, chưa cộng dồn doanh thu lũy kế năm đa kênh để kích hoạt ngưỡng 1 tỷ (NĐ 141/2026) / 3 tỷ (NĐ 117/2025 & NĐ 70/2025), chưa khấu trừ thuế sàn đã thu hộ (1.5%), chứng thư số XML tự ký trong RAM (`CreateSelfSignedCertificate()`), thiếu đồng ý PDPD (NĐ 13/2023) cho danh bạ khách hàng. |
| 10. UI/UX, CRUD & Export Toàn hệ thống | **6.5** | Trang chủ `SuppliersSourcingPage` có đủ nút Excel/PDF/XML TT78, nhưng các module sau đăng nhập (`DashboardPage`, `PartTimeEmailPage`, `WorkflowsPage`, `UtilitiesPage`) thiếu nút Xuất Excel/PDF, nhiều bảng thiếu nút Sửa/Xóa (`EcommerceOrder`, `CustomerContact`, `EmailTemplate`, `ShipmentBatch`, `EcommerceWorkflow` trên UI), và nhiều bảng chưa chuẩn hóa phân trang `15/25/50` kèm `Trang X / Y · Tổng N bản ghi`. |

### 1.3. Liệt kê Chi tiết các CRUD Stub & Điểm Nghẽn Code Thực tế

- **CRUD bị cắt cụt (Incomplete CRUD)**:
  - `EcommerceController`: có `GET/POST/PUT` Product (thiếu `DELETE`, thiếu điều chỉnh tồn có lý do), có `GET/POST/PATCH status` Order (thiếu `PUT`, `DELETE/Cancel` kèm hoàn kho, thiếu chọn số lượng nhiều dòng sản phẩm/1 đơn — hiện `1 EcommerceOrder = 1 ProductSku`!).
  - `EmailStudioController`: có `GET/POST` Contact (thiếu `PUT/DELETE`, thiếu Unsubscribe token), `GET/POST` Template (thiếu `DELETE`), `EmailDeliveryLog` chỉ có `.Take(25)` cứng trong `EmailCampaignService.cs:58`.
  - `PartTimeLeadsController`: thiếu `PUT` chỉnh sửa Lead, thiếu chuyển đổi Lead thành Hợp đồng/Timesheet/Hóa đơn dịch vụ.
  - `ShipmentLedgerController`: thiếu `PUT/DELETE` `ShipmentBatch`, thiếu `PUT` `ShipmentExpenseItem`, thiếu hủy/đảo `WarehouseMovementLog`.
  - `WorkflowsPage.jsx`: API có `PUT/DELETE` Workflow nhưng giao diện React chỉ có nút Tạo, Chạy thử và Bật/Tắt (không sửa/xóa được trên UI).
  - `ResourcesController`: `FreeApiResource` chỉ có `GET` và `favorite`, không thêm/sửa/xóa được; `QuickNote` thiếu `PUT` sửa nội dung.
- **Sổ cái Lô hàng & Hệ sinh thái (`EcosystemBridgeService`)**: Đồng bộ sang 8 app đích (`MiniOrigin`, `MiniStamp`, `MiniWMS`, `QinvoiceLite`, `MiniAccounting`, `MiniContract`, `MiniHTC`, `MiniService`) đang gửi HTTP trực tiếp một chiều (fire-and-forget), **không có bảng `SyncOutboxEvent` / Retry Queue / Idempotency Key** — nếu app đích trên Render đang sleep hoặc trả HTTP 502/503, trạng thái đồng bộ bị mất ngay sau khi đóng modal.
- **Healthcheck & PDF Engine**: `HealthController` chỉ map `/api/v1/health` (chưa có `/healthz` chuẩn hệ sinh thái). `OpsExportService` dùng `QuestPDF` (phụ thuộc native SkiaSharp), cần chuyển dần các báo cáo bảng lớn sang `PdfSharpCore` (thuần managed C#) để tuyệt đối chống OOM 512MB trên Render Free khi in PDF liên tiếp.

---

## SECTION 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể Đầu-Cuối (End-to-End Business Flow)

```mermaid
flowchart TD
    A["1. Sourcing 1688 / Tổng kho VN<br/>(Tỷ giá FX Live & 4 Kịch bản)"] --> B{"Đạt chuẩn Go-Criteria?<br/>(Biên >= 15%, Giá >= 2x)"}
    B -- "Không / Bẫy Đỏ" --> B1["Lưu Kho Mẫu loại / Gắn cờ Red Ocean"]
    B -- "Cần Test 14 Ngày" --> C["2. Tạo Kế hoạch Test Mẫu<br/>(5-10 mẫu + Video 9:16 + KOC)"]
    C --> D{"Đạt KPI Test 14 Ngày?<br/>(CTR >= 2.5%, Hoàn < 12%)"}
    D -- "Thất bại" --> D1["Dừng lỗ (Stop-Loss) & Thanh lý mẫu"]
    D -- "Đạt chuẩn Scale" --> E["3. Đề xuất Mua hàng (PR) & Duyệt Vốn<br/>(Maker -> Checker phê duyệt)"]

    E --> F["4. Phát hành PO & Tạo Lô Hàng<br/>(Khóa tỷ giá CNY & Hợp đồng MiniContract)"]
    F --> G["5. Vận chuyển TQ -> Cửa khẩu (GPS)<br/>& Thông quan C/O Form E (MiniOrigin)"]
    G --> H{"Thông quan thành công?"}
    H -- "Kiểm hóa / Thiếu C/O" --> H1["Ngoại lệ CUSTOMS_HOLD:<br/>Ghi phí DEM/DET & Tái tính Landed Cost"]
    H1 --> H
    H -- "Thông quan (Tờ khai VNACCS)" --> I["6. Nhập Kho Chính thức (MiniWMS)<br/>(Kiểm đếm Thực nhập vs Hư hỏng)"]

    I --> J["7. Cấp Tem QR MiniStamp & Nhãn phụ NĐ43<br/>(Mở khóa tồn bán đa kênh)"]
    J --> K["8. Đơn hàng Đa kênh (Shopee/TikTok/Web/B2B)<br/>& Thực thi Workflow Rule Engine"]
    K --> L{"Kết quả Giao hàng"}
    L -- "Giao thành công" --> M["9. Đối soát Tiền về Ví Sàn & Thuế NĐ117<br/>(Ghi nhận Doanh thu & Bù trừ phí sàn/PiShip)"]
    L -- "Hoàn COD / Hủy đơn" --> L1["Compensating Flow:<br/>Hoàn kho WMS + Ghi lỗ ship hoàn 28k + Bút toán đảo"]
    L -- "Rating <= 3 sao" --> L2["Ticket CSKH SLA 4h + Quà bù đắp / Bảo hành MiniService"]

    M --> N["10. Cộng dồn Doanh thu Năm 2026<br/>(Ngưỡng 1 tỷ / 3 tỷ / 50 tỷ & Thuế FCT Ads)"]
    N --> O["11. Phát hành HĐĐT TT78 / NĐ70 (QinvoiceLite/Hilo)<br/>& Đẩy 7 Bút toán Kép (MiniAccounting)"]
```

### 2.2. Thiết kế Chi tiết 4 Luồng Nghiệp vụ Cốt lõi & Xử lý Ngoại lệ

#### Luồng A: Từ Sourcing Intelligence -> Test 14 Ngày -> Phê duyệt Vốn (PR/PO) -> Lô Nhập khẩu
1. **Khởi tạo & Định giá động**: Chuyên viên Mua hàng (`SourcingBuyer`) chấm điểm `SupplierOffer` qua 3 kênh bán (`TikTok`, `Shopee`, `Landing Page`) và 3 chế độ nhập (`Lẻ`, `Lô >500kg`, `Tổng kho VN`). Hệ thống đối chiếu với `SalesChannelFeeMaster` và `HsCodeTariffMaster` (không hardcode).
2. **Test thị trường 14 ngày gắn DB thật**: Thay vì lưu checklist ở `localStorage` trình duyệt như hiện tại, tạo thực thể `SourcingValidationRun` gắn `SupplierOfferId`, ghi nhận ngân sách mẫu, link video từ `VideoRenderStudio`, chi phí gửi KOC và kết quả đo CTR/tỷ lệ hoàn thực tế.
3. **Phê duyệt Vốn & Chuyển đổi thành PO (`PurchaseOrder`)**:
   - Khi Test đạt (`Biên thực >= 15%`, `Hoàn COD <= 12%`), Buyer gửi Yêu cầu Mua hàng (`PR`).
   - Nếu giá trị đơn nhập `> 30.000.000đ` (hoặc biên dự kiến `< 18%`), bắt buộc **Maker-Checker** (`OpsDirector` duyệt vốn) trước khi sinh `PurchaseOrder` và khởi tạo `ShipmentBatch` giai đoạn `DRAFT -> APPROVED`.
   - Khóa tỷ giá đặt cọc (TT/Alipay) tách biệt với tỷ giá thanh toán phần còn lại để phản ánh chính xác chênh lệch tỷ giá (`TK 635 / 515`) khi chốt lô.

#### Luồng B: Vận chuyển Xuyên biên giới, Thông quan & Nhập kho Hợp nhất (`ShipmentBatch` -> `MiniWMS`)
1. **Cổng Kiểm soát Chuyển chặng (Mandatory Stage Gates)**:
   - *Chặng 1 -> 2 (`ORDERED -> IN_TRANSIT`)*: Bắt buộc có `SupplierVendorId`, `CarrierId`, `TrackingCode` và chứng từ chuyển cọc.
   - *Chặng 2 -> 3 (`IN_TRANSIT -> CUSTOMS_PROCESSING`)*: Bắt buộc có `HsCode`, trạng thái C/O Form E (`Pending / Issued / NotEligible`).
   - *Chặng 3 -> 4 (`CUSTOMS_PROCESSING -> RECEIVED_WMS`)*: **Cấm tự sinh số tờ khai giả**. Bắt buộc nhập `CustomsDeclarationNo` thật (12 chữ số VNACCS), đính kèm chi phí nộp thuế NK/VAT và **Phiếu Kiểm đếm Nhập kho** (`QtyReceived` + `QtyDamaged` + `QtyMissing`). Hệ thống kiểm tra cân bằng: `QtyReceived + QtyDamaged + QtyMissing == QtyOrdered` (nếu thiếu hàng -> tự động mở Ticket Khiếu nại NCC 1688 & trừ công nợ phải trả NCC!).
   - *Chặng 4 -> 5 (`RECEIVED_WMS -> LABELED_STAMPED`)*: Bắt buộc kiểm tra đủ thông tin Nhãn phụ Tiếng Việt (NĐ 43/2017) & QCVN trước khi gán `MiniStampBatchCode` và cộng vào **Kho Bán hàng Hợp nhất (`InventoryBalance`)**.
   - *Chặng 5 -> 6 -> 7 (`READY_FOR_SALE -> INVOICED -> CLOSED_SETTLED`)*: Phát hành HĐĐT TT78/NĐ70 thông qua `OutboxEvent` (nhận về `MaCQT` thật hoặc trạng thái máy tính tiền) và khóa sổ bút toán kép sang `MiniAccounting`.
2. **Xử lý Ngoại lệ (Exception Handling)**:
   - **`CUSTOMS_HOLD` (Tạm giữ kiểm hóa / Bị bác C/O Form E)**: Tạm dừng SLA thông quan chính, bật đồng hồ tính phí lưu bãi DEM/DET hàng ngày, tự động tính lại Landed Cost khi `HasCoFormE` bị chuyển từ `true -> false` (thuế NK bật từ 0% lên MFN 10–20%) và cảnh báo nếu biên ròng sau thuế tụt xuống `< 10%`.
   - **`BATCH_CANCELLED` / `SHORT_SHIPMENT`**: Hỗ trợ hủy lô ở chặng 1–2 (hoàn công nợ ứng trước NCC) hoặc đóng lô thiếu hàng kèm bút toán bồi thường (`TK 1388 / TK 156`).

#### Luồng C: Bán hàng Đa kênh (`EcommerceOrder`), Workflow Engine Động & Hoàn/Hủy Đơn
1. **Cấu trúc Đơn hàng Chuẩn Đa dòng (`EcommerceOrder` + `EcommerceOrderLine`)**: Một đơn hàng có thể mua nhiều SKU/Combo; phân bổ tồn kho từ **lô hàng nhập khẩu theo FIFO hoặc đích danh (`BatchAllocation`)** để biết chính xác từng đơn bán hết hàng của lô nào, giá vốn thực tế bao nhiêu!
2. **Giao dịch Giữ chỗ & Bù trừ Tồn kho**:
   - `NEW` -> `CONFIRMED` -> `PACKING`: Giữ tồn (`ReservedQty += Qty`) trên `InventoryBalance` (thay cho trừ thẳng `StockQty` thiếu kiểm soát).
   - `SHIPPING` (Bàn giao ĐVVC): Chuyển `ReservedQty -= Qty`, `AvailableQty` đã trừ, ghi `WarehouseMovementLog` (`XUẤT BÁN`) gắn `OrderCode` và `BatchId`.
   - `DELIVERED` -> `SETTLED`: Xác nhận hoàn tất giao hàng và đối soát tiền về ví.
   - **Ngoại lệ `RETURNED_COD` (Hoàn đơn COD) / `CANCELLED` (Hủy trước giao)**:
     - Nếu `CANCELLED` trước khi bàn giao ĐVVC: Giải phóng giữ chỗ (`ReservedQty -= Qty`), mở lại `AvailableQty`.
     - Nếu `RETURNED_COD` (khách bom hàng sau khi đã xuất kho): Bắt buộc qua bước **Kiểm hàng hoàn nhập kho (`Return Inspection`)**: hàng nguyên vẹn -> ghi `WarehouseMovementLog` (`HOÀN COD NHẬP LẠI`) cộng lại `AvailableQty`; hàng móp vỡ -> ghi `XUẤT HỦY / LỖI` (`DamagedQty += Qty`); đồng thời tính **Lỗ cước hoàn + hao hụt đóng gói (`28.000đ` + phí hoàn sàn)** vào P&L đơn và sinh bút toán đảo doanh thu (`TK 5212 / 131`).
3. **Workflow Rule Engine Thực thụ**: Thay thế chuỗi `if (code.Contains(...))` bằng bộ thực thi hành động đăng ký qua Interface (`IWorkflowActionHandler`): `InventoryReserveAction`, `CreatePurchaseRequisitionAction`, `SendEmailOrZnsAction`, `OpenCskhTicketAction`, `RecalculateBatchPnlAction`, `DispatchEcosystemWebhookAction`, `EscalateSlaAction`. Mỗi bước trong `StepsJson` mang tham số JSON chuẩn để người dùng tạo Workflow mới là chạy thật ngay.

#### Luồng D: Radar Việc làm Part-time / Freelance -> Dự án -> Thu nhập & Email CRM
1. **Nâng cấp Pipeline Việc làm**: Mở rộng từ `Mới | Quan tâm | Đã ứng tuyển | Phỏng vấn | Bỏ qua` thành pipeline tạo dòng tiền thật: `DISCOVERED -> SHORTLISTED -> APPLIED -> INTERVIEWING -> OFFER_NEGOTIATION -> ACTIVE_CONTRACT -> COMPLETED / REJECTED`.
2. **Timesheet & Doanh thu Dịch vụ Cá nhân**: Khi chuyển sang `ACTIVE_CONTRACT`, tự động tạo hồ sơ Hợp đồng dịch vụ (`FreelanceContract`), ghi nhận giờ làm việc (`FreelanceTimesheet`), tính quy đổi tỷ giá USD/EUR -> VND, sinh yêu cầu thanh toán (`ServiceInvoice`) và tự động cộng dồn vào **Doanh thu tính thuế TNCN / HKD nhóm Dịch vụ 7%** (2% GTGT + 5% TNCN nếu vượt ngưỡng) trên cùng hệ thống kế toán cá nhân!

### 2.3. Ma trận Máy trạng thái (State Machines & Guard Rules)

| Thực thể | Các trạng thái Chuẩn | Chuyển tiếp Hợp lệ & Guard Bắt buộc | Hành động Đảo ngược / Bù trừ (Reversal/Void) | SLA & Leo thang Tự động |
|---|---|---|---|---|
| **`ShipmentBatch`** | `DRAFT` → `APPROVED` → `ORDERED` → `IN_TRANSIT` → `CUSTOMS_PROCESSING` → `CUSTOMS_HOLD` → `RECEIVED_WMS` → `LABELED_STAMPED` → `SELLING` → `CLOSED` (`CANCELLED`) | Cấm nhảy cóc. Vào `RECEIVED_WMS` bắt buộc có `CustomsDeclarationNo` + biên bản kiểm đếm. Vào `SELLING` bắt buộc có nhãn phụ NĐ43 + tem MiniStamp | `CANCELLED` chỉ cho phép trước `IN_TRANSIT` (hoàn tiền cọc). Sai sót sau nhập kho phải tạo phiếu `STOCK_ADJUSTMENT` có duyệt của Kế toán trưởng | Chặng `IN_TRANSIT/CUSTOMS` > 7 ngày -> Cảnh báo vàng `Sắp đến hạn`; Quá 24h -> Đỏ `Quá hạn` + Job tự đẩy cảnh báo cho OpsDirector |
| **`EcommerceOrder`** | `NEW` → `CONFIRMED` → `PACKING` → `SHIPPING` → `DELIVERED` → `SETTLED` \| `CSKH_OPEN` \| `RETURN_IN_TRANSIT` → `RETURNED_GOOD` / `RETURNED_DAMAGED` \| `CANCELLED` | Cấm nhảy `NEW` → `SETTLED`. Giao cho ĐVVC phải có `TrackingCode` và đủ `InventoryBalance`. `SETTLED` yêu cầu có `PayoutReconciliationId` | Chuyển `CANCELLED` giải phóng `ReservedQty`. Chuyển `RETURNED_*` hoàn kho hoặc xuất hủy + hạch toán lỗ hoàn COD + bút toán đảo TK 5212 | Đơn `NEW` quá 12h chưa xác nhận hoặc `PACKING` quá 24h (SLA sàn Shopee/TikTok) -> Cảnh báo đỏ trên Topbar & Launchpad |
| **`ElectronicInvoice` (TT78/NĐ70)** | `DRAFT` → `SIGNING` → `ISSUED_PENDING_CQT` → `CQT_ACCEPTED` \| `CQT_REJECTED` → `ADJUSTED` / `REPLACED` / `CANCELLED_NOTICE` | Cấm sửa/xóa bản ghi đã `CQT_ACCEPTED`. Phát hành bắt buộc lấy MST & Hóa đơn từ `TaxEntityProfileMaster` | Theo NĐ 70/2025: Sai sót sau cấp mã phải lập Biên bản + xuất hóa đơn **Điều chỉnh (`ADJUSTED`)** hoặc **Thay thế (`REPLACED`)** hoặc Thông báo hủy mẫu **04/SS-HĐĐT** | Hóa đơn `ISSUED_PENDING_CQT` quá 5 phút chưa có mã CQT -> Job polling Hilo tự động đối soát lại |
| **`PurchaseRequisition` (PR)** | `DRAFT` → `PENDING_APPROVAL` → `APPROVED` → `CONVERTED_TO_PO` \| `REJECTED` | PR từ SKU tồn thấp hoặc test 14 ngày đạt chuẩn; giá trị > 30tr bắt buộc cấp Quản lý duyệt | Hủy PR/PO chưa thanh toán cọc -> giải phóng hạn mức ngân sách tháng | `PENDING_APPROVAL` quá 24h -> Nhắc việc cấp duyệt trên Command Dashboard |

---

## SECTION 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

### 3.1. Quy chuẩn Hiển thị & Thao tác Bắt buộc cho Toàn bộ Master Screens
Mọi màn hình Master Data dưới đây **bắt buộc** tuân thủ chuẩn kiến trúc giao diện sau:
1. **Hiển thị trực tiếp trên Sidebar trái** (nhóm thành 3 phân khu: *Danh mục Thương mại & Nguồn hàng*, *Danh mục Kho vận & Pháp lý*, *Danh mục Hệ thống & Tài chính*), có ô lọc nhanh mục lục.
2. **Đầy đủ cột nghiệp vụ 1:1** trên React Table (từ 8–14 cột thực tế, cấm làm bảng stub 3 cột chung chung), bấm vào dòng mở Detail Drawer 360° không che khuất ngữ cảnh.
3. **CRUD thật xuống DB**: Thêm mới, Chỉnh sửa, Ngừng sử dụng (Soft Delete / Deactivate — không xóa cứng bản ghi đã phát sinh giao dịch), Validate phía Client + Server (DataAnnotations + Business Rules) kèm Toast phản hồi tức thì.
4. **Tìm kiếm + Bộ lọc đa điều kiện + Phân trang bắt buộc**: Thanh `PaginationBar` hỗ trợ chọn **`15 / 25 / 50` dòng/trang** và hiển thị rõ định dạng **`Trang X / Y · Tổng N bản ghi`**.
5. **Xuất File Trực tiếp**: Nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** đặt ngay trên thanh công cụ đầu trang chủ/Dashboard **và** ngay trên toolbar của từng màn hình Master.

### 3.2. Danh sách 10 Màn hình Master Data Bắt buộc (Nâng cấp & Bổ sung Mới)

| # | Tên Màn hình Master & Bảng DB | Hiện trạng | Các Cột Nghiệp vụ 1:1 & Khóa ngoại (FK) Bắt buộc |
|---:|---|---|---|
| **1** | **Master Nhà cung cấp & Xưởng (`SupplierVendorMaster`)** | *Thiếu (đang trộn trong `SupplierOffer`)* | `VendorCode` (PK/Unique), `VendorName`, `SourcePlatform` (1688/Taobao/Tổng kho VN), `CountryCode`, `ProvinceCity`, `BadgeTier` (Đầu Trâu/Xưởng Thực lực), `TrustScore`, `YearsInBusiness`, `WeChatOrZaloContact`, `AlipayOrBankAccount`, `TaxCode` (nếu NCC VN), `PaymentTerms` (Cọc 30% / TT 100%), `LeadTimeDays`, `DefectAllowancePct`, `IsActive`, `CreatedAtUtc` |
| **2** | **Master Sản phẩm & Biến thể SKU (`ProductSkuMaster`)** *(Hợp nhất `EcommerceProduct` + lõi SKU của `SupplierOffer`)* | *Rời rạc (2 bảng tách biệt)* | `SkuCode` (Unique), `ParentSkuCode`, `BarcodeEan13`, `ProductName`, `CategoryId` (FK -> `ProductCategoryMaster`), `DefaultVendorId` (FK -> `SupplierVendorMaster`), `HsCodeId` (FK -> `HsCodeTariffMaster`), `WeightKg`, `LengthCm`, `WidthCm`, `HeightCm` (tính cân nặng quy đổi `L*W*H/6000`), `Moq`, `BaseCostVnd`, `TargetRetailPriceVnd`, `SafetyStockQty`, `ReorderPoint`, `VietSubLabelJson` (thông tin nhãn phụ NĐ43), `QcvnRequired` (bool), `IsActive` |
| **3** | **Master Báo giá Nguồn hàng (`VendorQuoteCatalog`)** *(Tái cấu trúc từ `SupplierOffer`)* | *Đang gộp NCC + SKU* | `QuoteCode`, `SkuId` (FK -> `ProductSkuMaster`), `VendorId` (FK -> `SupplierVendorMaster`), `SearchKeywordCn`, `SourceUrl`, `FactoryPriceCny`, `TierPriceJson` (giá theo mốc MOQ 10/50/200/500), `DomesticCnShipCny`, `LocalWholesaleVnd`, `MarketBenchmarkVnd`, `IsRedOceanTrap`, `ValidUntilUtc`, `CostDownStrategy`, `ComboIdea` |
| **4** | **Master Kho hàng & Vị trí Lưu trữ (`WarehouseMaster`)** | *Thiếu (chỉ là chuỗi text)* | `WarehouseCode` (Unique), `WarehouseName`, `WarehouseType` (Kho Trung chuyển TQ / Kho Nội địa VN / Kho Hàng lỗi-Hoàn), `ProvinceCode` (chuẩn địa giới hành chính 2025), `FullAddress`, `Lat`, `Lng`, `ManagerName`, `ManagerPhone`, `StorageFeePerCbmDayVnd`, `SlaDispatchHours`, `MaxCapacityCbm`, `IsDefaultInbound`, `IsActive` |
| **5** | **Master Kênh bán & Biểu phí Sàn 2026 (`SalesChannelFeeMaster`)** | *Hardcode trong C#* | `ChannelCode` (Shopee_Search, Shopee_Mall, TikTok_Aff, TikTok_Mall, Lazada, Web_Ads, Zalo_B2B), `ChannelName`, `CategoryId` (FK -> `ProductCategoryMaster`), `EffectiveFromUtc`, `EffectiveToUtc`, `CommissionPct`, `PaymentFeePct` (6%), `FixedOrderFeeVnd` (3.000đ), `PiShipFeeVnd` (2.000đ), `AffiliateDefaultPct`, `AdsBenchmarkPct`, `PlatformTaxWithholdingPct` (1.5% theo NĐ 117/2025), `EstimatedCodReturnPct`, `ReturnShipLossVnd`, `IsActive` |
| **6** | **Master HS Code, Thuế suất & QCVN (`HsCodeTariffMaster`)** | *Hardcode trong Service* | `HsCode` (VD: `8504.40.90`), `DescriptionVi`, `MfnImportDutyPct`, `AcftaFormEDutyPct` (0% nếu đủ C/O Form E), `ImportVatPct` (8% / 10%), `RequiresCoFormE`, `SpecializedAgency` (Bộ TT&TT / Bộ Công Thương / Y tế / Không), `QcvnStandardCode`, `InspectionEstCostVnd`, `InspectionLeadDays`, `UpdatedLawReference` |
| **7** | **Master Đơn vị Vận chuyển & Tuyến cước (`CarrierRouteMaster`)** | *Thiếu (text tự do)* | `CarrierCode`, `CarrierName`, `RouteType` (Chính ngạch đường bộ / Đường biển Cont / Tiểu ngạch nhanh / Giao nội địa VN), `OriginHub`, `BorderGate`, `DestinationWarehouseId` (FK -> `WarehouseMaster`), `RatePerKgVnd`, `RatePerCbmVnd`, `VolumetricDivisor` (6000), `CustomsBrokerFeePerBatchVnd`, `TransitSlaDays`, `WebhookTrackingUrl`, `IsActive` |
| **8** | **Master Pháp nhân Thuế & Cấu hình HĐĐT (`TaxEntityProfileMaster`)** | *Hardcode 1 công ty giả trong `Tt78HiloXmlService`* | `EntityCode`, `LegalName`, `TaxCode` (MST 10 hoặc 13 số), `TaxRegimeCode` (7 chế độ 2026), `Address`, `Phone`, `Email`, `InvoiceTemplateCode` (1), `InvoiceSeriesCode` (VD: `1C26TYY`), `TvanProvider` (Hilo / MISA / VNPT), `HiloEndpointUrl`, `HiloSenderCode`, `CertThumbprintOrHsmKeyRef`, `AnnualRevenueCapVnd` (1 tỷ / 3 tỷ / 50 tỷ), `AccumulatedYtdRevenueVnd`, `IsDefault`, `IsActive` |
| **9** | **Master Khách hàng 360° & Rủi ro COD (`CustomerMaster`)** *(Nâng cấp từ `CustomerContact`)* | *Thiếu SĐT, địa chỉ, MST, bom COD, PDPD* | `CustomerCode`, `FullName`, `Phone` (Unique/Indexed), `Email`, `CustomerType` (B2C / B2B), `CompanyTaxCode` (xuất HĐĐT), `ProvinceCode` (2025), `ShippingAddress`, `Segment`, `SourceChannel`, `TotalOrders`, `ReturnOrdersCount`, `CodRiskScore` (0–100), `IsCodBlacklisted`, `TotalSpentVnd`, `LastOrderAtUtc`, `PdpdConsentGiven`, `PdpdConsentAtUtc`, `IsSubscribed` |
| **10** | **Master Người dùng, Vai trò RBAC & Danh mục Chi phí/Tài khoản (`UserRoleMaster` & `ExpenseChartMaster`)** | *Thiếu hoàn toàn (chỉ có 1 Admin)* | `UserAccount`: `UserCode`, `Email`, `DisplayName`, `RoleCode` (FK -> `RolePermission`), `Department`, `IsMfaEnabled`, `SsoSubjectId`, `IsActive`. `ExpenseChartMaster`: `ExpenseCode`, `ExpenseName`, `DefaultDebitAccount` (156/641/642/1331), `DefaultCreditAccount` (112/331), `UsuallyHasVatInvoice`, `AffectsLandedCost` (true/false) |

---

## SECTION 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

### 4.1. Danh mục 8 Báo cáo Quản trị Bắt buộc (Kèm Drill-down & Xuất Excel/PDF)

| # | Tên Báo cáo BI | Đối tượng Sử dụng | Trục Drill-down (3 Cấp) | Định dạng Xuất |
|---:|---|---|---|---|
| **R1** | **Báo cáo P&L Hợp nhất Đa kênh & Đa nguồn thu** | Giám đốc / Chủ shop | Toàn hệ thống → Kênh bán / Dịch vụ → Từng SKU / Hợp đồng | Dashboard Chart + `.xlsx` (3 sheet) + `.pdf` (`PdfSharpCore`) |
| **R2** | **Báo cáo Đối soát Tiền về Ví Sàn TMĐT (Marketplace Settlement)** | Kế toán TMĐT | Sàn (Shopee/TikTok/Lazada) → Kỳ đối soát → Từng Mã đơn (`OrderCode`) | Bảng đối soát + `.xlsx` + `.pdf` |
| **R3** | **Báo cáo Hiệu quả Đầu tư Lô hàng & Chênh lệch Giá vốn (Batch ROI & Landed Variance)** | Mua hàng / Tài chính | Nhà cung cấp / Ngành → Mã Lô (`BatchCode`) → Dòng chi phí (`ExpenseItem`) | Biểu đồ Waterfall + `.xlsx` + `.pdf` |
| **R4** | **Báo cáo Tuổi nợ Tồn kho & Vòng quay Hàng hóa (Inventory Aging & Turnover)** | Thủ kho / Mua hàng | Kho hàng (`WarehouseMaster`) → Ngành hàng → Từng SKU / Lô nhập | Stacked Bar + Heatmap + `.xlsx` + `.pdf` |
| **R5** | **Báo cáo Nghĩa vụ Thuế Lũy kế 2026 & Hóa đơn Điện tử TT78/NĐ70** | Kế toán Thuế | Pháp nhân (`TaxEntityProfile`) → Quý/Tháng → Từng Tờ khai / Hóa đơn / Thuế FCT | Dashboard Gauge + Bảng kê `.xlsx` + `.pdf` + `XML` |
| **R6** | **Báo cáo Tỷ lệ Hoàn COD, Bom hàng & Chất lượng CSKH (Return & SLA)** | Vận hành / CSKH | Kênh / ĐVVC → Lý do hoàn (Lỗi NSX / Khách bom / Vỡ) → Đơn hàng & Ticket | Funnel Chart + `.xlsx` + `.pdf` |
| **R7** | **Báo cáo Hiệu suất Job Tự động hóa, Workflow & Webhook SLA** | Kỹ thuật / Vận hành | Loại Job / Workflow → Lịch sử chạy → Chi tiết step lỗi & MTTR | Line/Sparkline + `.xlsx` |
| **R8** | **Báo cáo Phễu Việc làm Part-time & Lợi suất Giờ công Freelance** | Cá nhân / Chủ sở hữu | Nguồn (Remotive/Arbeitnow/Direct) → Trạng thái → Timesheet & Thu nhập | Funnel + `.xlsx` + `.pdf` |

### 4.2. Công thức Nghiệp vụ & Tài chính Chuẩn Xác (Business Formulas)

1. **Giá vốn Thực nhập Kho mỗi Đơn vị (Actual Landed Cost per Sellable Unit)**:
   $$\text{CIF}_{\text{VND}} = (\text{Qty}_{\text{ordered}} \times P_{\text{factory,CNY}} \times R_{\text{FX,actual}}) + F_{\text{CN,VND}} + F_{\text{Intl,VND}}$$
   $$\text{LandedCost}_{\text{Unit}} = \frac{\text{CIF}_{\text{VND}} + \text{Duty}_{\text{NK}} + \text{Fee}_{\text{Customs}} + \sum \text{Expense}_{\text{exVAT}} + \text{VAT}_{\text{NonDeductible}}}{\max(1, \text{Qty}_{\text{received}} - \text{Qty}_{\text{damaged}})}$$
   *(Lưu ý: Với Công ty khấu trừ, $\text{VAT}_{\text{NK}}$ và VAT chi phí có hóa đơn đi vào `TK 1331`, không cộng vào giá vốn; với HKD/Cá nhân thì cộng 100% vào giá vốn).*

2. **Chênh lệch Giá vốn Dự toán vs Thực tế (Landed Cost Variance %)**:
   $$\text{Variance\%} = \frac{\text{LandedCost}_{\text{Actual}} - \text{LandedCost}_{\text{Estimated\_Sourcing}}}{\text{LandedCost}_{\text{Estimated\_Sourcing}}} \times 100\%$$
   *(Cảnh báo đỏ tự động nếu $\text{Variance\%} > +8\%$ do đội cước, tắc biên DEM/DET hoặc mất C/O Form E).*

3. **Đối soát Tiền về Ví Sàn TMĐT (Net Marketplace Payout per Order)**:
   $$\text{Payout}_{\text{Expected}} = \text{GMV}_{\text{BuyerPaid}} - \text{SellerVoucher} - \text{Commission} - \text{TxFee}_{6\%} - \text{InfraFee}_{3000} - \text{PiShip}_{2000} - \text{AffiliateFee} - \text{TaxWithheld}_{\text{ND117}} - \text{CodReturnFee}$$
   $$\text{SettlementDiff} = \text{Payout}_{\text{BankOrWallet\_Actual}} - \text{Payout}_{\text{Expected}}$$

4. **Lãi ròng Thực nhận Đơn hàng sau Hoàn COD & Thuế Nhà thầu FCT**:
   $$\text{NetProfit}_{\text{Order}} = (\text{NetRevenue}_{\text{exVAT}} - \text{COGS}_{\text{BatchFIFO}} - \text{PlatformFees} - \text{PackShip}) \times (1 - r_{\text{return}}) - \text{AdsSpend} \times (1 + r_{\text{FCT\_10\%}}) - (r_{\text{return}} \times \text{ReturnShipLoss})$$
   *(Trong đó $r_{\text{FCT\_10\%}} = 10\%$ nếu chạy Ads Meta/TikTok không có hóa đơn VAT VN — gồm 5% GTGT + 5% TNDN theo Thông tư 103/2014/TT-BTC).*

5. **Kiểm soát Ngưỡng Doanh thu Lũy kế Năm 2026 (`YTD_Utilization%`)**:
   $$\text{YTD\_Revenue}_{\text{Entity}} = \sum_{\text{Orders}}^{\text{Settled}} \text{NetRevenue}_{\text{YTD}} + \sum_{\text{Freelance}}^{\text{Billed}} \text{ServiceRevenue}_{\text{YTD}}$$
   - Ngưỡng HKD/Cá nhân miễn thuế NĐ 141/2026: `1.000.000.000đ/năm`. Khi $\text{YTD\_Revenue} \ge 850.000.000\text{đ}$ (85%), hệ thống bật cảnh báo chuyển sang chế độ kê khai hoặc tách pháp nhân Công ty siêu nhỏ 15% TNDN.
   - Thuế HKD còn phải nộp = $\max(0, \text{TaxCalculated} - \text{TaxWithheldByPlatforms\_ND117})$.

6. **Vòng quay Tồn kho & Chu kỳ Chuyển đổi Tiền mặt (Inventory Turnover & CCC)**:
   $$\text{InventoryDays (DIO)} = \frac{\text{AvgInventoryValue}}{\text{COGS}_{\text{30d}}} \times 30 \quad ; \quad \text{BatchROI\%} = \frac{\text{RealizedNetProfitAfterTax}}{\text{TotalCashInvestedInBatch}} \times 100\%$$
   - Phân nhóm tuổi tồn kho (Aging Buckets): `0–15 ngày` (Khỏe), `16–30 ngày` (Theo dõi), `31–60 ngày` (Cần đẩy Ads/Combo), `> 60 ngày` (Cảnh báo xả lỗ thu hồi vốn).

---

## SECTION 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (Khắc phục Lỗ hổng `AllowAnonymous` & 1 Role `Admin`)

> [!WARNING]
> **Khắc phục lỗ hổng bảo mật khẩn cấp**: Hiện toàn bộ `/api/v1/sourcing/*`, `/api/v1/ledger/batches*` và `/api/v1/export/*` (trừ `jobs.xlsx`) đang gắn `[AllowAnonymous]`. Phải tách thành 2 vùng: (1) Công khai chỉ gồm `/healthz`, `/api/v1/health`, `/api/v1/auth/*`, và Simulator tính toán thuần không chứa dữ liệu DB thực tế; (2) Toàn bộ dữ liệu NCC, giá vốn thực, Sổ cái lô hàng, XML TT78 và Export bắt buộc xác thực JWT/Cookie + RBAC Claim!

| Chức năng / Module | `SuperAdmin` | `OpsDirector` | `SourcingBuyer` | `WarehouseKeeper` | `SalesCsStaff` | `ChiefAccountant` | `ReadOnlyAuditor` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Xem Báo cáo BI & Giá vốn Tổng hợp | Toàn quyền | Toàn quyền | Chỉ Sourcing | Ẩn giá bán/LN | Ẩn giá vốn lô | Toàn quyền | Chỉ xem (Mask PII) |
| Master Data (NCC, SKU, Kho, Biểu phí, HS) | CRUD + Khóa | CRUD + Duyệt | CRUD Sourcing/SKU | Xem Kho/SKU | Xem SKU/Khách | CRUD Thuế/TK | Chỉ xem |
| Phê duyệt Vốn PR/PO & Thanh toán NCC | Duyệt không giới hạn | Duyệt <= 200tr | Tạo PR (Maker) | Không | Không | Kiểm soát ngân sách | Chỉ xem |
| Chuyển chặng Lô hàng & Thông quan | Toàn quyền | Duyệt chặng 3,6,7 | Chặng 1,2 | Chặng 4,5 (WMS/Tem) | Không | Chặng 6,7 (HĐ/KT) | Chỉ xem |
| Xuất hủy hàng lỗi / Điều chỉnh tồn kho | Duyệt | Duyệt | Không | Tạo phiếu (Maker) | Không | Duyệt giá trị hủy | Chỉ xem |
| Đơn hàng Đa kênh, Hoàn COD & CSKH | Toàn quyền | Toàn quyền | Không | Đóng gói / Kiểm hoàn | CRUD + CSKH | Đối soát Payout | Chỉ xem |
| Phát hành / Điều chỉnh HĐĐT TT78 & Hilo | Toàn quyền | Xem | Không | Không | Xem trạng thái | Phát hành / Ký HSM | Chỉ xem |
| Chiến dịch Email & Danh bạ Khách hàng | Toàn quyền | Duyệt chiến dịch > 100 | Không | Không | Tạo nháp / CSKH | Không | Chỉ xem (Mask email) |
| Cấu hình Job, Workflow & RBAC Users | Toàn quyền | Bật/Tắt/Chạy | Không | Không | Không | Không | Không |

### 5.2. Bộ 12 Quy tắc Tự động hóa (Automation Rules) & Kiểm soát SLA

1. **AR-01 (Auto-FX Drift Guard)**: Mỗi 6 giờ lấy tỷ giá CNY/VND live; nếu biến động $> \pm 1.5\%$ so với tỷ giá chốt trong tuần, tự tính lại toàn bộ `SupplierOffer` và gửi cảnh báo những SKU từ `NÊN LÀM` bị rớt biên xuống `< 15%`.
2. **AR-02 (Auto-PR Low Stock)**: Khi `AvailableQty <= ReorderPoint` và SKU không bị gắn cờ `RedOceanTrap`, tự động tạo `PurchaseRequisition` trạng thái `PENDING_APPROVAL` với số lượng đề xuất = `AvgDailySales_14d * (LeadTimeDays + SafetyDays) - AvailableQty`.
3. **AR-03 (Order SLA Breach Escalator)**: Đơn hàng trạng thái `NEW` quá 12 giờ hoặc `PACKING` quá 24 giờ (nguy cơ phạt giao chậm Shopee/TikTok Shop) -> tự động đẩy lên Topbar Alert + gửi thông báo webhook.
4. **AR-04 (Customs SLA & DEM/DET Watchdog)**: Lô hàng ở chặng `2` hoặc `3` chạm mốc trước 24h `CustomsDeadlineUtc` -> đổi SLA `Sắp đến hạn`; quá hạn -> chuyển `Quá hạn` + kích hoạt Job tính chi phí lưu bãi dự kiến mỗi ngày.
5. **AR-05 (Auto-CSKH & Anti-Bom Filter)**: Đơn mới có SĐT trùng `IsCodBlacklisted = true` hoặc `CodRiskScore >= 70` -> chặn xuất kho tự động, chuyển trạng thái `VERIFY_COD_REQUIRED` (yêu cầu chuyển khoản cọc/VietQR hoặc gọi xác nhận). Đơn hoàn tất đánh giá `<= 3★` -> mở `CskhTicket` SLA 4 giờ.
6. **AR-06 (Ecosystem Outbox Retry)**: Đẩy payload sang 8 ứng dụng hệ sinh thái (`MiniOrigin`, `MiniStamp`, `MiniWMS`, `QinvoiceLite`, `MiniAccounting`, `MiniContract`, `MiniHTC`, `MiniService`) qua bảng `IntegrationOutboxMessage` (thử lại cấp số nhân: 1m → 5m → 15m → 60m, tối đa 5 lần; gắn `IdempotencyKey = BatchId + EventType + Version` chống trùng bút toán).
7. **AR-07 (Tax Threshold Early Warning)**: Khi `AccumulatedYtdRevenueVnd` của Pháp nhân HKD đạt 80% / 95% / 100% mốc **1 tỷ** hoặc **3 tỷ**, tự động gửi thông báo cho `ChiefAccountant` & `OpsDirector` để kịp chuyển đổi phương pháp kê khai/pháp nhân.
8. **AR-08 (FCT Ads Audit Reminder)**: Cuối mỗi tháng, tổng hợp toàn bộ chi phí Ads phát sinh không có hóa đơn VAT đầu vào nội địa -> nhắc lập tờ khai Thuế Nhà thầu 01/NTNN (10%).
9. **AR-09 (Dead-Stock Clearance Trigger)**: Lô hàng tồn kho `> 45 ngày` với tốc độ bán `< 10%` tồn còn lại -> tự động đề xuất kịch bản xả combo/flash sale tại màn hình `MiniPricing`.
10. **AR-10 (Email Bounce & Consent Guard)**: Tự động chặn gửi nếu `IsSubscribed == false` hoặc `PdpdConsentGiven == false`; nếu SMTP/Brevo/Resend trả lỗi hard-bounce, tự đánh dấu `EmailStatus = Bounced` để không gửi lặp lại.
11. **AR-11 (Freelance Timesheet Billing)**: Cuối mỗi chu kỳ tuần/tháng, tổng hợp giờ `FreelanceTimesheet` đã duyệt của các `ActiveContract` từ module Part-time -> sinh nháp hóa đơn dịch vụ.
12. **AR-12 (Health & Resource Watchdog)**: Background service không chặn `/healthz` khi DB warmup; kiểm soát RAM Render Free 512MB, tự dọn log quá 90 ngày sang bảng lưu trữ nén.

### 5.3. Ma trận Tuân thủ Pháp luật Việt Nam 2026

- **Hóa đơn điện tử (NĐ 123/2020/NĐ-CP, TT 78/2021/TT-BTC, NĐ 70/2025/NĐ-CP)**:
  - Loại bỏ 100% MST và Tên công ty giả hardcode trong `Tt78HiloXmlService.cs`; đọc trực tiếp từ `TaxEntityProfileMaster` (đối với bên bán) và `CustomerMaster` / Thông tin xuất hóa đơn đơn sàn (đối với bên mua; nếu khách lẻ không lấy hóa đơn thì ghi "Khách hàng không cung cấp tên/MST" theo chuẩn NĐ 70/2025).
  - Bổ sung quy trình ký số thật (qua HSM Cloud hoặc ký USB Token Client Agent), nhận phản hồi `MaCQT` từ Hilo (`uatapitctn.hilo.com.vn` / Prod) và lưu vết **XML gốc + XML có chữ ký + XML có mã CQT** vào DB.
  - Hỗ trợ lập **Hóa đơn Điều chỉnh / Thay thế / Thông báo sai sót 04/SS-HĐĐT** khi đơn hàng hoàn trả sau khi đã xuất hóa đơn.
- **Thuế TMĐT & Hộ Kinh doanh 2026 (NĐ 141/2026/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật Thuế TNDN/TNCN sửa đổi)**:
  - Theo dõi **Doanh thu lũy kế năm dương lịch** theo từng MST pháp nhân (`TaxEntityProfileMaster`) thay vì tính riêng lẻ từng lô hàng.
  - Ghi nhận tách bạch **Thuế sàn TMĐT đã khấu trừ & nộp thay** theo NĐ 117/2025 (1% GTGT + 0.5% TNCN cho hàng hóa cá nhân/HKD) trên từng kỳ đối soát để cấn trừ vào nghĩa vụ thuế cuối kỳ.
  - Theo dõi **Thuế Nhà thầu nước ngoài (FCT - TT 103/2014)** cho ngân sách Ads Meta/TikTok/Google để đảm bảo chi phí Ads được tính là chi phí được trừ hợp lệ khi tính thuế TNDN (15% / 17% / 20%).
- **Hải quan, Xuất xứ & Nhãn hàng hóa (NĐ 43/2017/NĐ-CP & NĐ 111/2021/NĐ-CP)**:
  - Bắt buộc lưu số tờ khai VNACCS, mã HS Code đối chiếu biểu thuế ACFTA C/O Form E, kiểm tra chuyên ngành QCVN và trường thông tin **Nhãn phụ tiếng Việt** trên `ProductSkuMaster` trước khi cho phép chuyển lô sang trạng thái sẵn sàng bán.
- **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP - PDPD)**:
  - Mọi `CustomerMaster` có `PdpdConsentGiven`, `PdpdConsentAtUtc`, `ConsentSource`, đường dẫn hủy đăng ký tức thì (Opt-out), và mã hóa/ẩn một phần Email/SĐT (`090***268`) đối với các vai trò không trực tiếp CSKH.
- **An toàn Ứng dụng & Thương hiệu**:
  - Giữ nguyên SSRF validator (`UrlSafetyValidator`), HTTP header CRLF sanitization, parameterized SQL/EF Core, và tuyệt đối không xuất hiện bất kỳ tên thương hiệu nội bộ cũ nào trên UI/PDF/Excel/XML.

---

## SECTION 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / WAVE 2 / WAVE 3)

### 6.1. Delta Cơ sở Dữ liệu (`AppDbContext` & Migrations)

#### A. Các Bảng Master & Nghiệp vụ Thêm Mới (14 Bảng)
1. `RolePermissions` (`Id`, `RoleCode`, `PermissionKey`, `Description`) & `UserAccounts` (`Id`, `UserCode`, `Email`, `PasswordHash`, `DisplayName`, `RoleCode`, `IsActive`, `CreatedAtUtc`)
2. `SupplierVendors` (Master NCC tách khỏi `SupplierOffer`)
3. `ProductCategories` (Master 15+ Ngành hàng chuẩn + mã mặc định)
4. `ProductSkus` (Master SKU chuẩn hợp nhất `EcommerceProduct` + thuộc tính kỹ thuật, kích thước quy đổi, nhãn phụ NĐ43)
5. `VendorQuotes` (Thay thế phần báo giá của `SupplierOffer`, FK -> `ProductSkus` & `SupplierVendors`)
6. `Warehouses` (Master Kho hàng + Tọa độ GPS + Chi phí lưu kho)
7. `InventoryBalances` (`Id`, `WarehouseId`, `SkuId`, `BatchId`, `OnHandQty`, `ReservedQty`, `DamagedQty`, `UnitLandedCostVnd`, `ReceivedAtUtc` — hợp nhất tồn kho TMĐT & kho lô hàng!)
8. `SalesChannelFees` (Master Biểu phí Sàn 2026 theo Kênh × Ngành × Hiệu lực)
9. `HsCodeTariffs` (Master Mã HS, Thuế MFN, Form E, VAT, QCVN)
10. `CarrierRoutes` (Master ĐVVC & Tuyến cước TQ–VN)
11. `TaxEntityProfiles` (Master Pháp nhân MST, Chế độ thuế 2026, Doanh thu lũy kế YTD, Cấu hình Hilo/HSM)
12. `PurchaseRequisitions` & `PurchaseOrders` (PR/PO phê duyệt Maker-Checker trước khi tạo `ShipmentBatch`)
13. `EcommerceOrderLines`, `OrderReturnTickets`, `MarketplaceSettlements` (Đơn hàng đa dòng, Ticket hoàn/CSKH & Bảng đối soát ví sàn)
14. `ElectronicInvoices`, `IntegrationOutboxMessages`, `AuditLogs`, `SourcingValidationRuns`, `FreelanceContracts` & `FreelanceTimesheets`

#### B. Điều chỉnh Bảng Hiện có (FK & State Columns)
- `EcommerceOrders`: Thêm `CustomerId` (FK -> `CustomerContacts`/`CustomerMaster`), `WarehouseId` (FK), `TaxEntityId` (FK), `ElectronicInvoiceId` (FK), `SettlementId` (FK), `PlatformWithheldTaxVnd`, `CodRiskScore`, `UpdatedAtUtc`, `RowVersion` (chống race-condition).
- `ShipmentBatches`: Thêm `PurchaseOrderId` (FK), `VendorId` (FK), `TaxEntityId` (FK), `CarrierRouteId` (FK), `DestinationWarehouseId` (FK), `StatusCode` (chuẩn State Machine thay cho chỉ `int CurrentStage`), `QuantityMissing`, `ActualDepositFxRate`, `ActualBalanceFxRate`, `ApprovedByUserId`, `ApprovedAtUtc`.
- `CustomerContacts`: Mở rộng thành `CustomerMaster` bổ sung `Phone`, `ShippingAddress`, `ProvinceCode`, `CompanyTaxCode`, `CodRiskScore`, `IsCodBlacklisted`, `PdpdConsentGiven`, `PdpdConsentAtUtc`.
- Bổ sung tường minh EF Core `.HasForeignKey(...)` với `.OnDelete(DeleteBehavior.Restrict)` cho toàn bộ quan hệ cha-con (tránh mất dữ liệu sổ cái do xóa nhầm).

### 6.2. Lộ trình Thực thi Theo 3 Đợt (Wave 1 / Wave 2 / Wave 3)

#### Wave 1: Nền tảng Lõi, Bảo mật RBAC, Master Data & Export/Pagination Chuẩn (Tuần 1–2)
- **Backend (.NET 8)**:
  - Áp dụng **RBAC 7 vai trò** trong `OpsAuthService.cs` + `PermissionAuthorizationHandler`; gỡ bỏ `[AllowAnonymous]` khỏi các endpoint dữ liệu doanh nghiệp (`ShipmentLedgerController`, `SourcingController` danh sách thực, `ExportController`), thêm endpoint `/healthz` tương đương `/api/v1/health`.
  - Tạo Migration cho 10 bảng Master Data (`SupplierVendors`, `ProductSkus`, `Warehouses`, `SalesChannelFees`, `HsCodeTariffs`, `CarrierRoutes`, `TaxEntityProfiles`, `UserAccounts`, `ExpenseChartMaster`, `ProductCategories`) và viết API CRUD đầy đủ (`GET` có phân trang server-side `page/pageSize`, `POST`, `PUT`, `PATCH /toggle-active`, `DELETE` soft-delete).
  - Nâng cấp `OpsExportService`: giữ `ClosedXML` cho `.xlsx` và chuyển bộ dựng PDF sang **`PdfSharpCore`** thuần managed C# (font `DejaVu Sans`) cho toàn bộ phiếu quyết toán, báo cáo Master & bảng kê để tối ưu RAM < 256MB trên Render Free.
- **Frontend (`clientapp/src/` - 100% React SPA)**:
  - Refactor `Sidebar.jsx` & `App.jsx` hiển thị nhóm **Master Data** trực quan có ô lọc nhanh.
  - Chuẩn hóa `PaginationBar.jsx` sang lựa chọn mặc định **`15 / 25 / 50`** với nhãn **`Trang X / Y · Tổng N bản ghi`** áp dụng cho mọi bảng dữ liệu (`SuppliersSourcingPage`, `ShipmentLedgerView`, `WorkflowsPage`, `JobsPage`, `PartTimeEmailPage`, `UtilitiesPage` và 10 trang `<MasterEntityPage />`).
  - Đưa nút **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**, và **`XML TT78 / Hilo`** lên **Header/Toolbar chính của trang chủ** và trên thanh công cụ của mọi module sau đăng nhập (`DashboardPage`, `WorkflowsPage`, `PartTimeEmailPage`, `JobsPage`, `MasterPages`).
  - Sửa toàn bộ nút CRUD còn thiếu trên UI (`WorkflowsPage` Sửa/Xóa workflow, `Orders` Sửa/Hủy đơn, `Contacts` Sửa/Xóa, `Templates` Xóa, `FreeApi`/`QuickNote` Thêm/Sửa/Xóa).

#### Wave 2: Máy trạng thái Khép kín, Chuỗi Cung ứng Hợp nhất & Tuân thủ VN 2026 (Tuần 3–4)
- **Backend (.NET 8)**:
  - Hợp nhất kho tồn qua `InventoryBalances` + `BatchAllocation`: khi tạo/đóng gói/xuất bán/hoàn hủy `EcommerceOrder` đều cộng/trừ đồng bộ `InventoryBalances` & `WarehouseMovementLog` trong transaction có `RowVersion`.
  - Áp dụng **State Machine Guard** cho `EcommerceOrder` (hoàn kho + hạch toán lỗ hoàn COD khi `RETURNED_COD`) và `ShipmentBatch` (cổng kiểm soát chứng từ hải quan + phiếu kiểm đếm thực nhập + ngoại lệ `CUSTOMS_HOLD`).
  - Triển khai `PurchaseRequisition -> PurchaseOrder` kèm luồng phê duyệt **Maker-Checker** và lưu kế hoạch Test 14 ngày (`SourcingValidationRun`) xuống DB.
  - Nâng cấp `WorkflowEngineService` sang mô hình **Action Registry Động** thực thi thật các bước trong `StepsJson`.
  - Nâng cấp `Tt78HiloXmlService` & `ShipmentLedgerService`: lấy MST/hồ sơ thật từ `TaxEntityProfiles`, tính **Doanh thu lũy kế năm 2026**, khấu trừ thuế sàn NĐ 117/2025, cảnh báo FCT 10%, và lưu bảng `ElectronicInvoices` (hỗ trợ phát hành / điều chỉnh / thay thế / gửi Hilo + `IntegrationOutboxMessages` đồng bộ tin cậy 8 app hệ sinh thái).
- **Frontend (`clientapp/src/`)**:
  - Trang **Phê duyệt & Hàng đợi Ngoại lệ** (`ApprovalsExceptionsPage.jsx`): duyệt PO, duyệt xuất hủy, xử lý lô kẹt hải quan `CUSTOMS_HOLD`, đơn bom COD.
  - Nâng cấp `ShipmentLedgerView.jsx` hỗ trợ form Sửa/Hủy lô, kiểm đếm nhập kho 3 cột (`Thực nhập / Hư hỏng / Thiếu`), và console theo dõi **Outbox Queue** đồng bộ 8 app.
  - Nâng cấp `WorkflowsPage.jsx`: trình dựng bước kéo-thả/chọn `ActionType` thật, xử lý **Hoàn/Hủy đơn có hoàn kho**, và quản lý nhiều dòng SKU trong 1 đơn hàng.

#### Wave 3: Hệ thống Báo cáo BI 8 Chiều, Tự động hóa SLA & Tối ưu Freelance/CRM (Tuần 5–6)
- **Backend (.NET 8)**:
  - Xây dựng `AnalyticsBiController` & `BiReportService` cung cấp 8 tập dữ liệu báo cáo (P&L hợp nhất, Đối soát Payout sàn, Batch Variance, Inventory Aging, Thuế lũy kế 2026, Hoàn COD & CSKH, Job/Workflow SLA, Freelance Timesheet ROI) cùng endpoint xuất `.xlsx` & `.pdf` (`PdfSharpCore`) cho từng báo cáo.
  - Bổ sung 12 **Automation Rules** vào `ScheduledJobBackgroundService` (cảnh báo tỷ giá CNY lệch >1.5%, tự sinh PR tồn thấp, cảnh báo đơn trễ SLA sàn, cảnh báo ngưỡng doanh thu 1 tỷ / 3 tỷ, dọn dữ liệu & tôn trọng consent PDPD).
  - Thêm module `FreelanceContracts` & `FreelanceTimesheets` gắn trực tiếp với `PartTimeJobLeads`.
- **Frontend (`clientapp/src/`)**:
  - Xây dựng phân hệ **Báo cáo Quản trị & BI (`BiReportsPage.jsx`)** với bộ lọc ngày, SVG Chart tương tác (Waterfall P&L, Inventory Aging Heatmap, Tax Threshold Gauge), Drill-down 3 cấp và xuất Excel/PDF từng báo cáo.
  - Xây dựng màn hình **Đối soát Sàn & Dòng tiền (`SettlementReconcilePage.jsx`)** cho phép import sao kê Shopee/TikTok `.xlsx/.csv` và khớp tự động với `EcommerceOrders`.
  - Bổ sung tab **Hợp đồng & Timesheet Freelance** trong `PartTimeEmailPage.jsx` và nhật ký **Audit Trail** cho mọi thao tác nhạy cảm.
  - **Cổng kiểm định cuối Wave**: Build Vite clean (`wwwroot/assets/` sạch bundle cũ), `dotnet build -c Release -p:LangVersion=12.0`, kiểm tra tỷ lệ `1440×900` bằng Headless Chrome đảm bảo `scrollWidth <= clientWidth`, `0 console error`, kiểm tra file PDF sinh ra trên Linux Docker container không lỗi dấu tiếng Việt và không tràn RAM 512MB.
