# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ ENTERPRISE — DROPSHIPOPSVN
> **Hệ điều hành Dropshipping Xuyên biên giới TQ–VN Đa kênh (TikTok Shop / Shopee / Lazada / Facebook Ads / B2B)**  
> **Chuẩn đối chiếu:** Enterprise SaaS Việt Nam 2026 (SAP S/4HANA, Odoo Enterprise, KiotViet, Sapo, MISA AMIS, Base.vn)  
> **Kiến trúc mục tiêu:** 100% Pure React SPA (`clientapp/` -> `wwwroot/`) + .NET 8 Web API + PostgreSQL (`dropshipops`) / SQLite  
> **Chế độ kiểm định:** Read-Only Architecture Audit trên toàn bộ mã nguồn thực tế của `DropshipOpsVN`

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ CHÍN NGHIỆP VỤ (BUSINESS MATURITY AUDIT)

### 1.1. Kiểm kê chính xác tài sản mã nguồn hiện tại (Codebase Inventory)

Qua rà soát toàn bộ mã nguồn Backend (.NET 8) và Frontend (React 18 + Vite 5), `DropshipOpsVN` có số liệu định lượng tại mốc kiểm định như sau (bao gồm **mốc commit gốc** và **phần mã nguồn Backend chưa commit đang bổ sung song song trên working tree**):

| Thành phần kiến trúc | Mốc Commit Gốc (`HEAD`) | Working Tree Hiện tại | Chi tiết chính xác từ mã nguồn |
| :--- | :---: | :---: | :--- |
| **Thực thể CSDL (`AppDbContext`)** | **11 bảng (`DbSet`)** | **21 bảng (`DbSet`)** | **11 bảng gốc:** `SupplierOffer`, `MarketScanLog`, `MarketTrendAlert`, `DropshipWorkflow`, `DropshipWorkflowRunLog`, `DropshipOrder`, `KocCampaign`, `AfterSalesTicket`, `ShipmentBatch`, `ShipmentExpenseItem`, `WarehouseMovementLog`. **+10 bảng mới (`MasterDataEntities.cs`, Backend đang dựng):** `MasterProduct`, `MasterCategory`, `MasterSupplier`, `MasterWarehouse`, `MasterSalesChannel`, `MasterCustomer`, `MasterKocCreator`, `MasterPriceCombo`, `MasterTaxFxRule`, `MasterReturnSlaTemplate` |
| **Khóa ngoại quan hệ SQL (FK)** | **0 FK thực thụ** | **0 FK thực thụ** | Kể cả sau khi thêm 10 bảng `Master*`, toàn bộ liên kết giữa SKU, Đơn hàng, Lô hàng, KOC, Ticket vẫn dùng chuỗi rời (`SkuCode`, `OrderCode`, `SupplierName`), chưa có `[ForeignKey]` hay `.HasOne().WithMany()` trong `OnModelCreating` |
| **API Controllers / Endpoints** | **9 Controllers / 57 Routes** | **11 Controllers / 68 Routes** | **9 Controller gốc:** `OverviewController` (1), `SourcingController` (13), `OrdersController` (3), `KocController` (4), `AfterSalesController` (4), `WorkflowsController` (6), `ShipmentLedgerController` (11), `ExportController` (14 -> tăng lên **18**), `HealthController` (1). **+2 Controller mới:** `MastersController` (5), `ReportsController` (2) |
| **Dịch vụ nghiệp vụ (`Services/`)** | **13 Services** | **15 Services** | `SourcingCalculatorService`, `SourcingIntelligenceService`, `LiveFxRateService`, `LiveMarketCrawlerService`, `OrderCodService`, `DropshipWorkflowService`, `ShipmentLedgerService`, `EcosystemBlueprintService`, `Tt78HiloXmlService`, `DropshipExportService`, `VideoScriptService`, `UrlSafetyValidator`, `HttpReadHelper`, **+2 mới:** `MasterDataService`, `BiReportsService` |
| **Kiến trúc Giao diện (UI)** | **100% React SPA** | **100% React SPA** | Không còn file `.html` nghiệp vụ tĩnh, không `.cshtml`, không `<iframe>`. Dùng React 18 thuần (`package.json` chỉ có `react`, `react-dom`, không có thư viện BI Chart) |
| **Màn hình điều hướng chính** | **6 Tab / 13 Sidebar Screens** | **6 Tab / 13 Sidebar Screens** | **Overview (1):** `command-center` (12 khối nghiệp vụ); **Sourcing (3):** `suppliers`, `scanner`, `arbitrage`; **Workflows (2):** `builder`, `validation-14d`; **Orders & Fulfill (2):** `orders-cod`, `warehouse-gps`; **Content & KOC (2):** `video-studio`, `koc-affiliate`; **Finance & Law (3):** `tax-pnl`, `after-sales`, `playbooks` *(Chưa có màn hình React UI nào cho `MastersController` và `ReportsController` mới)* |
| **Tab con, Drawer & Modal** | **5 Subtabs + 4 Drawers + 2 Modals** | **5 Subtabs + 4 Drawers + 2 Modals** | `ShipmentLedgerView` (5 subtabs: `overview`, `regimes`, `perspectives`, `accounting`, `wms_sync`), `AfterSalesPage` (2 tabs: `tickets`, `sublabel`), `PlaybooksEcosystemView` (3 modes: `playbooks`, `cases`, `apps`), 4 Drawers 360° (`SkuAnalysis360Drawer` 5 tabs, Order 3 tabs, KOC 3 tabs, Ticket 3 tabs), `Tt78XmlPreviewModal`, `CommandPalette` |
| **Dữ liệu khởi tạo (`Seeders/`)** | **8 tập dữ liệu mẫu** | **9 tập dữ liệu mẫu** | 120 `SupplierOffer` (15 ngành), 8 `ShipmentBatch`, 20 `ShipmentExpenseItem`, 20 `WarehouseMovementLog`, 6 `DropshipWorkflow` (+ 2 `RunLog`), 25 `DropshipOrder`, 12 `KocCampaign`, 15 `AfterSalesTicket`, 4 `MarketScanLog`, **+ `MasterDataSeeder`**; cộng 12 Playbooks, 35 App Blueprint & 14 Business Cases hardcode trên RAM |
| **Xuất báo cáo (`ExportController`)** | **14 endpoints** | **18 endpoints** | Excel `.xlsx` (ClosedXML): Sourcing, Ledger, Orders, KOC, After-Sales, **+Masters, +BI Reports**; PDF `.pdf` (QuestPDF): SKU Report, Batch P&L, Order Slip, KOC Tax, Warranty, **+Masters, +BI Reports**; XML TT78 2.1.0 + XAdES-BES + JSON Hilo preview/download cho Batch & Order (4 endpoints) |

### 1.2. Đánh giá Điểm Chín Nghiệp Vụ: **4.8 / 10 (Prototype / Calculator-Rich, Operations-Shallow)**

Điểm mạnh hiện tại của `DropshipOpsVN` nằm ở lớp **tính toán công thức và tri thức pháp lý bề mặt** (Unit Economics theo phí sàn 2025–2026, 7 chế độ thuế VN 2026, XML TT78 2.1.0 ký số XAdES-BES, bản đồ tuyến GPS SVG, Canvas Studio render `.webm`). Tuy nhiên, nếu đặt lên bàn cân một hệ thống vận hành doanh nghiệp TMĐT xuyên biên giới thực thụ (Enterprise SaaS 2026), logic nghiệp vụ hiện tại **quá mỏng và đứt gãy** vì 6 căn bệnh cấu trúc sau:

1. **Đứt gãy liên thông giữa các phân hệ (Zero Operational Handoff):**
   - `OrdersController.CreateOrder` và `UpdateOrderStatus` **không hề chạm vào tồn kho** (`ShipmentBatch.QuantitySold` hay `WarehouseMovementLog`). Bán 1.000 đơn hàng hay đánh dấu `"Hoàn COD"` trong phân hệ Đơn hàng hoàn toàn không làm tăng/giảm tồn kho trong Kho vận (`MiniWMS` nội bộ)!
   - Công thức tính lãi ở `OrdersController` (`feeRate = 0.28 / 0.04 / 0.16`, `shipFee = 45,000 / 22,000`) **mâu thuẫn trực tiếp** với công thức ngành hàng chi tiết trong `SourcingCalculatorService.GetChannelEconomics` (Shopee Search 3.5%–15.5% + 6% + 3,000đ + PiShip 2,000đ; TikTok 8.5%–15% + 6% + 3,000đ).
   - `KocCampaign.GmvVnd` và `OrdersGenerated` nhập tay hoàn toàn, không đối chiếu từ `DropshipOrder` gắn mã KOC/UTM, và công thức `RoiPct = (GMV - TotalCost)/TotalCost` **bỏ quên giá vốn hàng bán (COGS), phí sàn và tỷ lệ hoàn đơn từ traffic KOC**, gây ảo giác ROI dương trên đơn lỗ ròng.
   - `AfterSalesController.CreateTicket` **không kiểm tra `OrderCode` có tồn tại** trong `DropshipOrders`, không tra cứu `MiniStampCode` trong sổ cấp phát tem QR thật, không tạo phiếu xuất đổi mới (`XUẤT ĐỔI MỚI`) hay nhập kho hàng hoàn/lỗi, và không kết nối sang công nợ bồi hoàn với Xưởng 1688.
   - `DropshipWorkflowService.ExecuteWorkflowAsync` **chỉ là trình giả lập in log chữ** (`StepTraceJson`), không tạo Purchase Order thật, không gửi ZNS/Webhook thật, không khóa đơn hay sinh tác vụ cho nhân sự xử lý.

2. **CRUD mỏng & Thiếu Máy trạng thái (Missing State Machines & Guards):**
   - `OrdersController` chỉ có `GET / POST / PATCH status` (thiếu sửa đơn, tách/gộp đơn, nhiều dòng SKU trong 1 đơn, hủy/void đơn). **Không có State Transition Guard**: đơn `"Hoàn COD"` có thể nhảy lùi về `"Mới tạo"`, hoặc đơn COD có `RiskScore > 60` vẫn cho phép chuyển sang `"Đã đóng gói"` dù `ZnsConfirmed == false`!
   - `ShipmentLedgerController` không có `PUT` sửa lô, không có `DELETE`/hủy lô, không cho phép 1 lô hàng chứa nhiều SKU (1 container/lô ngoài đời thường ghép 5–20 SKU!), và `AdvanceStageAsync` **tự bịa chuỗi giả** cho `CustomsDeclarationNo`, `MiniStampBatchCode`, `InvoiceNumber` khi người dùng bấm nút chuyển bước mà không cần kiểm tra chứng từ đính kèm, tờ khai thông quan hay kết quả QC!
   - `KocController` không cho sửa `BookingFeeVnd`, `CommissionPct`, `SampleCostVnd` sau khi tạo và cho phép nhảy ngược từ `"Đã đối soát"` về `"Đã gửi mẫu"`.
   - `AfterSalesController` cho phép đóng ticket `"Đã hoàn tất"` mà không cần bước QC hay biên bản xử lý.

3. **Thiếu hệ thống Danh mục Master Data chuẩn hóa (Only 1 Combined Master):**
   - Toàn hệ thống chỉ có duy nhất bảng `SupplierOffer` (trộn chung thông tin Sản phẩm + Nhà cung cấp 1688 + Giá bán + Ghi chú). Toàn bộ Xưởng TQ, Kho bãi, Hãng vận chuyển, Kênh bán/Shop, Biểu thuế HS Code, Khách hàng, KOC, Pháp nhân xuất hóa đơn, Tỷ giá đều là **chuỗi text tự do hoặc hardcode trong C#**.

4. **Bút toán Kế toán & Hóa đơn Điện tử chỉ là "ảo" trên RAM:**
   - `AccountingJournalEntryDto` và `Tt78HiloXmlService` tính toán tức thời mỗi khi GET mà **không lưu Sổ cái Chứng từ (`JournalVoucher`) hay Sổ Hóa đơn Điện tử (`EInvoiceDocument`)** xuống DB. Không lưu lịch sử ký số, mã cơ quan thuế (CQT), hóa đơn điều chỉnh/thay thế khi hoàn COD (NĐ 70/2025), hay chứng từ thanh toán không dùng tiền mặt.
   - `DropshipExportService` đang dùng `QuestPDF` (phụ thuộc native `SkiaSharp`), tiềm ẩn rủi ro tràn bộ nhớ (OOM) trên container **Render Free 512MB** (trong `Dockerfile` hiện giới hạn `DOTNET_GCHeapHardLimit=0x16000000`), cần chuẩn hóa sang `PdfSharpCore` thuần managed C#. Ngoài ra chưa có `/healthz` alias (hiện chỉ có `/api/v1/health`) và thiếu `/api/v1/export/overview.pdf` & `overview.xlsx`.

5. **Mù thông tin Đối soát dòng tiền & Báo cáo Quản trị (Zero Financial/BI Control):**
   - Không có phân hệ **Đối soát sao kê sàn TMĐT & Đối soát COD ĐVVC** (`SettlementBatch`). Lãi ròng hiển thị trên `OverviewPage` là lãi ước tính trên giấy (`orders.Sum(NetProfitVnd)`), không đối chiếu được tiền thực về ví sàn/ngân hàng sau khi trừ thuế NĐ 117/2025, phạt giao trễ, phí PiShip/Voucher Extra và chênh lệch cân nặng thực tế.
   - Không có thư viện biểu đồ BI (`recharts` hoặc SVG chart chuyên sâu), không có báo cáo P&L theo kỳ, Inventory Aging, COD Return Cohort theo Tỉnh/ĐVVC, hay Theo dõi ngưỡng doanh thu 1 tỷ / 3 tỷ / 50 tỷ lũy kế năm.

6. **Không có Kiểm soát Quyền hạn (RBAC), Dual-Control & Tuân thủ Dữ liệu (PDPA NĐ 13/2023):**
   - Cổng `100% Public` hiện tại cho phép bất kỳ ai truy cập ẩn danh thực hiện lệnh xóa SKU (`DELETE /api/v1/sourcing/suppliers/{id}`), xóa chi phí VAT (`DELETE /api/v1/ledger/expenses/{expenseId}`), sửa trạng thái đơn/vé bảo hành mà **không có Audit Log, không có phân quyền theo vai trò, không có quy trình duyệt 2 lớp** cho PO lớn hoặc hoàn tiền.

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

Để nâng cấp `DropshipOpsVN` thành hệ điều hành Enterprise thực thụ, mọi nghiệp vụ phải vận hành khép kín theo **5 Trục Vòng đời (Lifecycle Pipelines)** có liên thông DB chặt chẽ, có máy trạng thái khóa chuyển đổi sai, có quy trình phê duyệt (Approval), đảo bút toán (Reversal/Void) và leo thang SLA (Escalation).

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể End-to-End (Mermaid)

```mermaid
flowchart TD
    A["1. Sourcing & Kiểm định 360° (1688/VN)"] -->|"Đạt chuẩn Winner (Margin >= 15%) & Duyệt mẫu 14 ngày"| B["2. Hợp đồng & PO Đặt Xưởng TQ (PO Approval Gate)"]
    B -->|"Chốt Tỷ giá CNY + Cọc TT/Alipay + Sales Contract"| C["3. Vận chuyển Quốc tế & Hải quan C/O Form E"]
    C -->|"Luồng Đỏ / Tắc biên / Thiếu C/O"| C_EXC["Xử lý Ngoại lệ Hải quan (Lưu bãi DEM/DET & Giám định CR)"]
    C_EXC -->|"Thông quan bổ sung / Tờ khai HQ"| D
    C -->|"Thông quan C/O Form E (0% NK) + Nộp VAT NK"| D["4. Nhập Kho Chính Ngạch (PNK) & Kiểm nhận QC"]
    D -->|"Phát hiện thiếu/hỏng > 2%"| D_CLM["Tạo Debit Note Claim Xưởng 1688 & Xuất Hủy Lỗi"]
    D -->|"QC Đạt + Dán Nhãn phụ NĐ 43 + Cấp dải QR MiniStamp"| E["5. Tồn kho Khả dụng Đa kho (HN/HCM) & Phân bổ Kênh"]

    F["6. KOC / Video 9:16 & Đơn hàng Đa kênh"] -->|"Sinh đơn gắn Shop + Attribution KOC + Giữ tồn kho (Reserve)"| G{"7. Cổng Kiểm soát Rủi ro COD (0-100đ)"}
    E -->|"Available Stock >= Qty"| F
    E -->|"Available <= Safety Stock"| B

    G -->|"Risk > 60 & COD"| G_ZNS["Khóa Đóng gói -> Gửi ZNS + Voucher đổi VietQR"]
    G_ZNS -->|"Khách đổi VietQR hoặc Xác nhận ZNS"| H
    G_ZNS -->|"Quá hạn SLA 4h không phản hồi"| G_HOLD["Tạm giữ / Auto-Cancel & Nhả tồn kho (Release Reserve)"]
    G -->|"VietQR trả trước hoặc Risk <= 60"| H["8. Xuất Kho Bán Hàng (PXK) & Bàn giao ĐVVC"]

    H -->|"Giao thành công"| I["9. Phát hành HĐĐT NĐ 70/2025 (QinvoiceLite/Hilo) & Ghi nhận Doanh thu"]
    H -->|"Giao thất bại / Hoàn COD"| H_RET["Nhập lại Kho Hoàn (PHT) + Kiểm tra QR chống tráo + Lập HĐ Điều chỉnh giảm"]
    H_RET -->|"Mất tem QR / Nghi tráo hàng"| J
    I -->|"Khách lỗi SP / Bảo hành 12T / Đổi 7 ngày"| J["10. Hậu mãi RMA & Bảo hành Điện tử (MiniStamp/MiniService)"]
    J -->|"Đổi mới 1-1 -> Xuất kho đổi + Claim NCC nếu lỗi NSX"| D_CLM

    I --> K["11. Đối soát Sao kê Sàn & COD ĐVVC (NĐ 117/2025 - Khấu trừ 1.5%/7%)"]
    H_RET --> K
    K -->|"Chốt Bút toán Sổ cái Kép (TK 156/1331/511/632/641/8211) & Báo cáo BI"| L["12. Quyết toán Thuế 2026 (7 Chế độ + FCT 10% + PIT KOC 10%)"]
```

### 2.2. Chi tiết 5 Máy Trạng thái Bắt buộc (Strict State Machines & Transition Guards)

Mọi API chuyển trạng thái (`PATCH` / `POST`) **BẮT BUỘC** đi qua `StateTransitionValidator` (thay thế hoàn toàn việc gán `entity.Status = req.Status` tự do hiện tại):

#### A. Máy trạng thái Đơn Đặt Mua Hàng (`PurchaseOrderStatus` — Tách mới khỏi `ShipmentBatch`)
* **Chuỗi hợp lệ:** `Draft` ➔ `PendingApproval` (nếu PO >= 30 triệu VND) ➔ `Approved` ➔ `DepositPaid` (có mã giao dịch ngân hàng/Alipay) ➔ `InProduction` ➔ `ReadyForPickup` ➔ `PartiallyShipped` / `FullyShipped` ➔ `Closed` | Ngoại lệ: `Rejected`, `Cancelled` (chỉ trước `DepositPaid`), `Disputed` (khi thiếu/lỗi > 2%).
* **Guard & Reversal:** Không được chuyển sang `DepositPaid` nếu chưa gắn `SupplierMasterId` và `FxRateLocked`. Nếu hủy sau khi đã đặt cọc phải lập `SupplierRefundReceivable` (thu hồi công nợ trả trước TK 331 dư Nợ).

#### B. Máy trạng thái Lô hàng Nhập khẩu (`ShipmentBatch.Stage` 1–7 + Sub-States)
Thay vì chỉ có `int CurrentStage` (1..7) đi một chiều bằng `Math.Max`:
* **7 Trạm chuẩn + Trạng thái ngoại lệ:**
  1. `STAGE_1_PO_CONFIRMED` (Liên kết `PurchaseOrderIds`)
  2. `STAGE_2_IN_TRANSIT` (Bắt buộc có `CarrierMasterId`, `TrackingCode`, ngày rời kho TQ)
  3. `STAGE_3_CUSTOMS` (Sub-states: `GreenChannel` Luồng Xanh, `YellowChannel` Luồng Vàng, `RedChannelHold` Luồng Đỏ kiểm hóa — **Cảnh báo SLA & phát sinh phí DEM/DET**). *Guard:* Không được qua Trạm 4 nếu thiếu `CustomsDeclarationNo` hợp lệ và xác nhận đã nộp Thuế NK/VAT NK (hoặc chứng từ `HasCoFormE == true` kèm số C/O thật).
  4. `STAGE_4_WAREHOUSE_QC` (Tạo `WarehouseReceipt` PNK + biên bản QC; nếu `DamagedQty > 0` bắt buộc sinh phiếu `XUẤT HỦY / LỖI` và `SupplierClaimNote`). *Guard:* Tổng `QuantityReceived + QuantityDamaged` phải khớp hoặc giải trình chênh lệch so với `QuantityOrdered`.
  5. `STAGE_5_LABEL_QR` (Sinh dải serial tem QR thật vào bảng `MiniStampSerial` + gắn `SubLabelVerified = true` theo NĐ 43/2017). *Guard:* **Khóa xuất bán (`XUẤT BÁN`)** nếu lô chưa hoàn thành Trạm 5 (trừ hàng B2B xuất nguyên kiện có thỏa thuận).
  6. `STAGE_6_INVOICE_READY` (Cập nhật giá vốn bình quân gia quyền thực tế vào `InventoryBalance` và đồng bộ danh mục phát hành HĐĐT `QinvoiceLite`).
  7. `STAGE_7_SETTLED` (Chỉ được đóng lô khi `StockAvailable == 0` hoặc đã hết hạn bán `ClosedWithResidual`, tất cả hóa đơn đầu vào có chứng từ thanh toán không tiền mặt theo Luật Thuế GTGT mới, và đã chốt toàn bộ 7 bút toán vào bảng `JournalVoucher`).

#### C. Máy trạng thái Đơn hàng Đa kênh (`DropshipOrder.Status`)
* **Chuỗi hợp lệ:**
  * `Draft` / `New` (`Mới tạo`)
  * ➔ `PendingZnsRiskReview` (`Chờ xác nhận ZNS` — **Bắt buộc** nếu `PaymentMethod == "COD"` và `RiskScore > 60` hoặc khách thuộc Watchlist)
  * ➔ `Confirmed_StockReserved` (`Đã xác nhận & Giữ tồn kho` — **Hệ thống tự động trừ `ReservedQty` trên lô kho FIFO/FEFO**)
  * ➔ `Packed` (`Đã đóng gói` — *Guard:* Cấm vào trạng thái này nếu `RiskScore > 60 && PaymentMethod == "COD" && !ZnsConfirmed && !ManagerOverrideApproved`)
  * ➔ `InTransit` (`Đang giao` — **Hệ thống tự động sinh `WarehouseMovementLog` loại `XUẤT BÁN`, giảm `StockAvailable` và tạo dự thu COD/Ví sàn**)
  * ➔ `Delivered_Unsettled` (`Giao thành công - Chờ đối soát tiền`) ➔ `Settled` (`Đã đối soát ví sàn/COD`)
  * **Luồng ngoại lệ:**
    * `Cancelled_BeforeShip`: Nhả `ReservedQty` về tồn kho khả dụng.
    * `DeliveryFailed_PendingRedeliver` (`Giao thất bại lần 1` — Kích hoạt SLA CSKH gọi giữ đơn trong 24h).
    * `Returning` (`Đang hoàn về`) ➔ `Returned_QC_Pending` (`Hoàn COD - Chờ kiểm hàng`) ➔ `Returned_Restocked` (tạo phiếu `HOÀN COD NHẬP LẠI`, hoàn tồn kho & sinh **Hóa đơn Điều chỉnh giảm NĐ 70/2025**) HOẶC `Returned_FraudTampered` (mất tem QR MiniStamp -> tự động mở `AfterSalesTicket` loại `Đối chiếu tráo hàng QR` & khiếu nại hãng vận chuyển!).
    * **Reversal (Giao lại thành công từ `Returning`/`Returned`):** Chỉ cho phép chuyển sang `Delivered_Unsettled` kèm bắt buộc nhập `CarrierProofCode` + lý do, và tự động hủy/thu hồi phiếu nhập hoàn kho nếu chưa nhập lại.

#### D. Máy trạng thái Chiến dịch KOC / Affiliate (`KocCampaign.Status`)
* **Chuỗi hợp lệ:** `Briefing` (`Lên ý tưởng/Duyệt ngân sách`) ➔ `SampleSent` (`Đã gửi mẫu` — tự động tạo `WarehouseMovementLog` loại `XUẤT MẪU KOC`!) ➔ `ContentReview` (`Chờ duyệt kịch bản/Video`) ➔ `LiveOrAds` (`Đang lên video / Đang chạy Ads`) ➔ `PendingReconciliation` (`Chờ chốt đối soát đơn hoàn`) ➔ `ApprovedForPayout` (`Đã duyệt chi & Trích thuế 7%/10%`) ➔ `Paid_TaxCertIssued` (`Đã đối soát & Cấp chứng từ khấu trừ TNCN`) | Ngoại lệ: `SampleLost_Clawback` (KOC nhận mẫu quá 14 ngày không lên bài -> cảnh báo thu hồi mẫu/blacklist KOC).
* **Guard:** Không được chỉnh sửa `BookingFeeVnd` hay `CommissionPct` sau trạng thái `ApprovedForPayout`; nếu phát sinh thưởng/phạt phải tạo `KocAdjustmentEntry`. Không cho hoàn nguyên từ `Paid_TaxCertIssued` về trạng thái trước.

#### E. Máy trạng thái Phiếu Hậu mãi & RMA (`AfterSalesTicket.Status`)
* **Chuỗi hợp lệ:** `New` (`Mới tiếp nhận` — bắt buộc xác thực `OrderCode` & `MiniStampSerial`) ➔ `WaitingReturnGoods` (nếu cần thu hồi hàng lỗi/đổi) ➔ `QcInspecting` (`Đang kiểm tra QC` — bắt buộc đính kèm ảnh/video & kết luận lỗi: Lỗi NSX / Lỗi Vận chuyển / Lỗi Khách hàng / Tráo hàng QR) ➔ nhánh rẽ:
  * `ApprovedExchange` (`Chờ gửi đổi mới` — tự động tạo `ReplacementOrder` giá 0đ & xuất kho `XUẤT ĐỔI MỚI`)
  * `ApprovedRefund` (`Duyệt hoàn tiền` — nếu > 500,000đ cần Manager duyệt)
  * `ClaimingCarrier` (`Khiếu nại ĐVVC đền bù`)
  * `ClaimingFactory` (`Yêu cầu xưởng 1688 đền bù` — gộp vào `SupplierClaimLedger`)
  * ➔ `Completed` (`Đã hoàn tất` — tự tính `ResolutionHours` & kiểm tra SLA) | `Rejected_Closed` (Từ chối do hết hạn/tráo hàng có bằng chứng).

### 2.3. Quy trình Phê duyệt (Approval Gates) & Leo thang SLA (Escalation Engine)

| Quy trình cần duyệt | Ngưỡng kích hoạt | Người đề xuất | Người duyệt (Cấp 1 / Cấp 2) | SLA & Cơ chế Leo thang tự động |
| :--- | :--- | :--- | :--- | :--- |
| **Duyệt PO Nhập hàng 1688** | PO >= 30 triệu VND hoặc SKU `Margin < 15%` | Sourcing / Mua hàng | Trưởng Mua hàng (<= 150tr) / Giám đốc (> 150tr) | Quá 12h chưa duyệt -> Notify Telegram/Email Giám đốc; tỷ giá CNY lệch > 1.5% -> Bắt buộc tính lại PO |
| **Ghi đè xuất đơn COD Rủi ro cao** | `RiskScore > 60` & chưa `ZnsConfirmed` | Sale / CSKH | Trưởng ca Vận hành (Manager Override) | Đơn chờ ZNS > 4h không xử lý -> Tự động đẩy tag `Gấp-ZNS`; > 24h -> Gợi ý hủy giữ tồn kho |
| **Duyệt Xuất Lô thiếu C/O hoặc Luồng Đỏ** | Thiếu C/O Form E hoặc tăng phí thông quan > 10% | Nhân viên XNK | Kế toán trưởng + Giám đốc Vận hành | Quá `CustomsDeadlineUtc` 0h -> Đổi badge Đỏ, tính dự phòng phí DEM/DET mỗi ngày vào Landed Cost |
| **Duyệt Hoàn tiền / Đổi mới RMA** | Giá trị hoàn > 500,000đ hoặc Ticket quá SLA | Nhân viên CSKH | Trưởng CSKH (<= 2tr) / Kế toán trưởng (> 2tr) | Ticket `Cao` quá 12h / `Trung bình` quá 24h -> Leo thang đỏ lên Dashboard Manager & khóa KPI ca |
| **Duyệt Chi KOC & Khấu trừ TNCN** | Tổng payout >= 2,000,000đ hoặc ROI < 150% | Booking KOC | Marketing Lead -> Kế toán Thuế | Thiếu MST/CCCD KOC -> **Chặn nút Thanh toán** (tránh vi phạm TT 111/2013 khi quyết toán thuế) |
| **Phát hành / Điều chỉnh HĐĐT (NĐ 70)** | Hóa đơn B2B > 20tr hoặc HĐ Điều chỉnh Hoàn COD | Vận hành / Kho | Kế toán Thuế (ký số USB Token/HSM) | Đơn `Delivered` quá 24h chưa xuất HĐĐT -> Cảnh báo vi phạm thời điểm lập hóa đơn NĐ 70/2025 |

### 2.4. Điểm chạm Liên thông Hệ sinh thái (Cross-App Handoff Contracts)

Biến danh bạ 35 App trong `EcosystemBlueprintService` từ dữ liệu tĩnh thành **Outbox Event Bus + REST/Webhook Adapter thực tế**:
1. **DropshipOpsVN ➔ `MiniPIM` / `MiniPricing`:** Đồng bộ chuẩn hóa `ProductSkuMaster`, thuộc tính kích thước/trọng lượng, dải giá sàn tối thiểu (Floor Price) để không bán phá giá dưới ngưỡng hòa vốn.
2. **DropshipOpsVN ➔ `MiniOrigin` / `MiniTrace`:** Khi tạo/duyệt Lô hàng, đẩy payload KDE/CTE (`BatchCode`, `HsCode`, `SupplierTaxOrRegNo`, `C/O Form E`) để kiểm tra quy tắc xuất xứ ACFTA và lưu dấu vết thông quan.
3. **DropshipOpsVN ➔ `MiniWMS`:** Mọi sự kiện `Confirmed_StockReserved`, `Packed`, `InTransit`, `Returned_Restocked`, `ApprovedExchange` phát sinh `OutboxEvent` đồng bộ hai chiều phiếu PNK/PXK/PHT bằng Idempotency Key.
4. **DropshipOpsVN ➔ `MiniStamp`:** Tại Stage 5 của Lô hàng, gọi API cấp dải `MiniStampSerial` thật (mỗi sản phẩm 1 serial QR duy nhất thay vì 1 mã batch chung) để chống tráo hàng hoàn COD và kích hoạt bảo hành 12 tháng.
5. **DropshipOpsVN ➔ `QinvoiceLite` / `MiniTVAN`:** Phát hành HĐĐT từ máy tính tiền (bán lẻ) hoặc HĐĐT chuẩn TT78 2.1.0 (B2B) khi đơn sang `Delivered`, và tự động đẩy yêu cầu lập **HĐ Điều chỉnh giảm** khi đơn hoàn COD đã lỡ xuất hóa đơn.
6. **DropshipOpsVN ➔ `MiniAccounting`:** Đẩy bút toán định khoản cân đối Nợ/Có thực tế (theo từng giao dịch nhập kho, xuất kho giá vốn FIFO/BQGQ, đối soát ví sàn, khấu trừ thuế NĐ 117, chi phí FCT Ads, thuế KOC) thay vì bút toán ước tính toàn lô.
7. **DropshipOpsVN ➔ `MiniContract` / `MiniCSKH` / `MiniNotify`:** Ký số Sales Contract / Hợp đồng Booking KOC / B2B qua `MiniContract`; đẩy tin nhắn ZNS & Email xác nhận COD qua `MiniNotify` và lưu lịch sử chăm sóc khách hàng trên `MiniCSKH`.

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 ENTERPRISE SPEC)

Mọi Master Data bắt buộc phải tách thành màn hình riêng, hiển thị **trực tiếp trên Sidebar (nhóm `Danh mục Master Data`)**, trang bị đầy đủ:
- **Bảng cột nghiệp vụ 1:1** (cấm bảng 3–4 cột sơ sài).
- **CRUD thật xuống DB** (Thêm, Sửa, Xóa mềm `IsActive = false` / Khóa, Validate nghiệp vụ + Toast thông báo).
- **Tìm kiếm + Lọc đa điều kiện + Phân trang chuẩn `15 / 25 / 50` dòng/trang**.
- **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên thanh công cụ từng màn hình Master**.

| # | Tên Màn hình Master (Sidebar) | Thực thể DB & Khóa ngoại (FK) | Hiện trạng | Các cột nghiệp vụ bắt buộc (1:1 Columns) | Quy tắc nghiệp vụ & Kiểm soát |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **M01** | **Sản phẩm Chuẩn & Biến thể (SKU Master)** | `ProductSkuMaster` (PK `Id`, Unique `SkuCode`, FK `HsCodeId`, FK `DefaultSupplierId`) | **Thiếu** (đang gộp chung vào `SupplierOffer`) | `SkuCode`, `Barcode/EAN`, `ProductName`, `Category`, `SubNiche`, `WeightKg`, `LengthCm`, `WidthCm`, `HeightCm`, `VolumetricWeightKg` (`D*R*C/7000`), `SafetyStockQty`, `MinMarginPct`, `RequiresCrCert`, `CrStandardCode` (`QCVN 3/4/9/101`), `SubLabelTemplate`, `IsActive` | Tự động tính cân nặng quy đổi; chặn bán lẻ nếu thiếu cảnh báo CR; tách 1 SKU ra nhiều nguồn NCC cạnh tranh nhau |
| **M02** | **Nhà cung cấp / Xưởng 1688 & Nội địa** | `SupplierMaster` (PK `Id`, Unique `SupplierCode`) | **Thiếu** (đang là text `SupplierName` rời rạc) | `SupplierCode`, `SupplierName`, `Platform` (`1688/Taobao/Xưởng VN`), `Region`, `BadgeTier`, `TrustScore`, `YearsInBusiness`, `RepeatRatePct`, `WeChatOrAlipayId`, `BankOrPayInfo`, `PaymentTerms` (`Cọc 30%/70%`, `100% TT`), `LeadTimeDays`, `DefectAllowancePct`, `ClaimBalanceVnd`, `IsBlacklisted` | Theo dõi công nợ ứng trước TK 331 & công nợ đòi bồi hoàn hàng lỗi (Claim Balance) với từng xưởng TQ |
| **M03** | **Bảng chào giá NCC theo SKU (Supplier Offers)** | `SupplierOffer` (FK `ProductSkuId`, FK `SupplierId`) | **Chưa chuẩn** (đang trộn chung SKU + NCC) | Giữ đủ 25 cột hiện có + bổ sung `ProductSkuId`, `SupplierId`, `MoqTierJson` (giá bậc thang theo SL 10/50/200/1000), `Incoterms` (`EXW/FOB/CIF`), `HasCoFormECapability`, `LastQuotedAtUtc`, `ApprovalStatus` | 1 SKU so sánh trực tiếp 3–5 xưởng khác nhau để chọn xưởng tối ưu cả giá + khả năng cấp C/O Form E |
| **M04** | **Biểu thuế HS Code & Kiểm tra Chuyên ngành** | `HsCodeTariffMaster` (PK `Id`, Unique `HsCode`) | **Thiếu** (đang guess bằng `if/else` 6 dòng) | `HsCode` (8 số), `DescriptionVi`, `MfnImportDutyPct`, `FormEImportDutyPct` (0% hoặc ưu đãi ACFTA), `VatRatePct` (`8%` hay `10%` theo NĐ 174/2025 loại trừ giảm VAT), `SpecializedAgency` (`BKHCN/BTTTT/BYT/BNN`), `RequiredCerts` (`CR/ATTP/Công bố`), `LegalNote` | Thay thế toàn bộ hardcode 8% VAT & GuessHsCode; tự động gán đúng thuế NK/VAT vào `ShipmentBatch` và Nhãn phụ NĐ 43 |
| **M05** | **Kho bãi & Vị trí Kệ (Warehouse & Bin)** | `WarehouseMaster` + `WarehouseBin` (FK `WarehouseId`) | **Thiếu** (đang là chuỗi `Kho Thủ Đức` tự do) | `WarehouseCode`, `WarehouseName`, `Region` (`HN/HCM/Kho Biên Giới`), `Address`, `Lat`, `Lng`, `ManagerName`, `Phone`, `CapacityCbm`, `WarehouseType` (`Kho chính/Kho hàng lỗi QC/Kho hoàn COD`), `BinCode` (`A1-01`), `IsActive` | Tách tồn kho tốt (Sellable) khỏi kho cách ly hàng lỗi/nghi tráo QR (`Quarantine`) để không bán nhầm hàng lỗi cho khách |
| **M06** | **Hãng Vận chuyển & Bảng cước** | `CarrierMaster` + `CarrierRateCard` (FK `CarrierId`) | **Thiếu** (đang hardcode `"SPX Express"`, `22,000đ`/`28,000đ`) | `CarrierCode`, `CarrierName`, `ServiceType` (`Nội địa/Xuyên biên giới TQ-VN/B2B`), `TrackingUrlTemplate`, `Zone` (`Nội tỉnh/Liên miền/Vùng xa`), `BaseWeightGram`, `BaseFeeVnd`, `ExtraKgFeeVnd`, `CodFeePct`, `ReturnFeePct` (`0% PiShip` / `50%` / `100%`), `FreeStorageDays`, `SlaHours` | Tính chuẩn phí ship & phí hoàn theo từng ĐVVC & vùng miền thay vì cố định 28,000đ; kiểm soát chi phí vận tải thực tế |
| **M07** | **Kênh bán, Gian hàng & Biểu phí Sàn 2026** | `SalesChannelShopMaster` + `ChannelFeeSchedule` (FK `LegalEntityId`, `ShopId`) | **Thiếu** (chỉ có text `Channel`) | `ShopCode`, `ShopName`, `Platform` (`TikTok Shop/Shopee/Lazada/Facebook/Zalo/B2B`), `ShopPlatformId`, `LegalEntityId`, `IsMallShop`, `CategoryGroup`, `CommissionPct`, `PaymentFeePct`, `FixedOrderFeeVnd`, `PiShipOrFreeShipFeeVnd`, `PlatformTaxWithholdPct` (`1.5%` / `0%` nếu là Công ty), `EffectiveFromUtc` | Quản lý đa shop, áp đúng biểu phí theo ngày hiệu lực và tách rõ shop HKD (bị sàn giữ 1.5% theo NĐ 117) vs shop Công ty |
| **M08** | **Khách hàng & Watchlist Chống bom COD** | `CustomerMaster` + `CustomerBlacklistRule` | **Thiếu** (chỉ có tên + SĐT che trên đơn) | `CustomerCode`, `FullName`, `PhoneEncrypted`, `PhoneHash` (SHA-256 tra cứu trùng), `MaskedPhone`, `CustomerType` (`B2C/VIP/B2B`), `TaxCode` (MST cho B2B), `DefaultProvince`, `TotalOrders`, `DeliveredCount`, `ReturnedCount`, `LifetimeValueVnd`, `CodBlacklistStatus` (`Clean/Watchlist/Blocked`), `ConsentNĐ13AtUtc` | Tự động tính `PriorReturnCount` thật từ DB theo `PhoneHash` thay vì để người tạo đơn tự gõ tay! Bảo vệ SĐT gốc theo NĐ 13/2023 |
| **M09** | **Hồ sơ KOC / KOL & Chứng từ Thuế TNCN** | `KocProfileMaster` (PK `Id`, Unique `KocCode`) | **Thiếu** (đang nhồi vào `KocCampaign`) | `KocCode`, `FullName`, `StageName`, `ChannelHandle`, `PrimaryPlatform`, `FollowersCount`, `EngagementRatePct`, `EntityKind` (`Cá nhân không ĐKKD` / `HKD có MST` / `Agency Công ty`), `TaxIdOrCccdEncrypted`, `BankName`, `BankAccountMasked`, `AvgRoas`, `TotalSampleUnreturned`, `BlacklistFlag` | Quyết định đúng luật thuế: Cá nhân >= 2tr khấu trừ 10% TNCN (TT 111/2013); Agency/HKD đủ hóa đơn thì không giữ 10% mà yêu cầu HĐĐT |
| **M10** | **Pháp nhân Kinh doanh & Tài khoản Ngân hàng** | `LegalEntityMaster` + `BankAccountMaster` (FK `LegalEntityId`) | **Thiếu** (đang hardcode MST `0318262026` trong `Tt78HiloXmlService`) | `EntityCode`, `LegalName`, `TaxCode`, `TaxRegimeCode` (1 trong 7 chế độ thuế 2026), `Address`, `AnnualRevenueCapVnd` (`1 tỷ/3 tỷ/50 tỷ`), `EInvoiceProvider` (`QinvoiceLite/Hilo`), `InvoiceSeries` (`1C26TYY`), `AccountingStandard` (`TT88/TT133/TT200`), `BankAccountNo`, `BankName`, `IsTaxRegisteredAccount` | Hỗ trợ vận hành nhiều shop/pháp nhân song song; đảm bảo chi phí chuyển khoản đúng tài khoản công ty đăng ký thuế mới được khấu trừ VAT |
| **M11** | **Tỷ giá Ngoại tệ & Lịch sử Giao dịch** | `FxRateHistory` (PK `Id`, `CurrencyPair`, `EffectiveDate`) | **Thiếu** (chỉ có RAM cache 30 phút) | `CurrencyPair` (`CNY/VND`, `USD/VND`), `MarketRate`, `CustomsExchangeRate` (tỷ giá tính thuế Hải quan), `BankTransferRate` (tỷ giá mua tệ chuyển TT), `Source`, `FetchedAtUtc`, `LockedByUser` | Khóa tỷ giá tại thời điểm chốt PO và thông quan để hạch toán đúng chênh lệch tỷ giá (TK 515 / 635) |
| **M12** | **Nhân sự, Vai trò RBAC & Quy tắc Phê duyệt** | `UserAccount`, `RoleDefinition`, `ApprovalRule` | **Thiếu hoàn toàn** | `Username`, `FullName`, `Email`, `Department`, `RoleCode`, `ApprovalLimitVnd`, `PermissionsJson`, `IsActive`, `LastLoginAtUtc` | Chặn thao tác nhạy cảm ngoài quyền; ghi nhận `CreatedBy`, `ApprovedBy` trên mọi chứng từ |

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI (ANALYTICS & REPORTING SUITE)

Hiện tại `DropshipOpsVN` chưa có phân hệ Báo cáo BI riêng (chỉ có các KPI card tĩnh ở đầu từng trang và 10 mẫu xuất Excel/PDF danh sách thô). Hệ thống Enterprise 2026 cần bổ sung phân hệ **Trung tâm Báo cáo & BI (`Reports & BI Hub`)** có biểu đồ tương tác (Recharts/SVG), bộ lọc Kỳ (`Ngày/Tuần/Tháng/Quý/Năm`), lọc Đa chiều (`Shop / Kênh / Pháp nhân / Ngành hàng / Kho`), Drill-down tới chứng từ gốc và xuất đồng bộ `.xlsx` + `.pdf` (dùng **PdfSharpCore** thay QuestPDF để đảm bảo 0 MB native memory trên Render Free 512MB).

### 4.1. Danh mục 8 Báo cáo Quản trị & Tuân thủ Bắt buộc + Công thức Chuẩn

#### R01. Báo cáo Kết quả Kinh doanh Thực tế (Realized P&L Waterfall — Theo Kỳ / Shop / SKU / Lô)
Khắc phục lỗi hiện tại chỉ lấy `ProjectedRevenueVnd` (giả định bán hết 100%) hoặc `Orders.Sum(NetProfitVnd)` (bỏ sót chi phí KOC, bảo hành, chi phí cố định lô).
* **Công thức chuẩn doanh nghiệp:**
  $$\text{Doanh thu thuần chưa VAT} = \frac{\sum \text{Giá trị đơn Giao thành công} - \sum \text{Đơn Hoàn/Trả hàng}}{1 + r_{\text{VAT}}}$$
  *(Lưu ý: Với HKD tính thuế trực tiếp 1.5%, Doanh thu tính thuế giữ nguyên giá thanh toán gồm VAT).*
  $$\text{Giá vốn hàng bán (COGS thực tế)} = \sum (\text{SL xuất giao thành công} \times \text{Giá vốn BQGQ thực tế của Lô}) + \text{Hao hụt kiểm kê/Hủy lỗi}$$
  $$\text{Lãi gộp (Gross Profit)} = \text{Doanh thu thuần} - \text{COGS}$$
  $$\text{Chi phí Bán hàng & Vận hành} = \text{Phí cố định sàn} + \text{Phí thanh toán} + \text{Phí hạ tầng} + \text{Hoa hồng KOC} + \text{Booking KOC} + \text{Ads} + \text{Chi phí Hoàn COD 2 chiều} + \text{Chi phí RMA/Đổi mới chưa thu hồi từ NCC}$$
  $$\text{Lợi nhuận Thuần sau Thuế (Net Profit)} = \text{Lãi gộp} - \text{Chi phí Bán hàng} - \text{Thuế FCT (10\% Ads ngoại)} - \text{Thuế TNDN/TNCN}$$
* **Biểu đồ:** Biểu đồ Thác nước (Waterfall Chart) từ Gross GMV ➔ Net Revenue ➔ COGS ➔ Platform Fees ➔ Ads/KOC ➔ COD Return Loss ➔ Tax ➔ Net Profit; kèm đường so sánh **Realized vs Projected**.

#### R02. Báo cáo Đối soát Ví Sàn TMĐT & Công nợ Thu hộ COD ĐVVC (Cashflow & Settlement Reconciliation)
* **Mục đích:** Phát hiện thất thoát tiền giữa doanh thu ghi nhận và tiền thực về tài khoản ngân hàng (phí ẩn sàn, phạt SLA giao trễ, cước vượt cân thực tế của ĐVVC, thuế 1.5% sàn tạm khấu trừ theo NĐ 117/2025).
* **Công thức:**
  $$\text{Công nợ chờ về (AR Pending)} = \sum \text{COD/Ví sàn của đơn Delivered chưa đối soát}$$
  $$\text{Chênh lệch Đối soát (Variance)} = \text{Tiền thực nhận ngân hàng} - (\text{Giá trị đơn} - \text{Phí sàn dự kiến} - \text{Cước ship} - \text{Thuế NĐ 117 dự kiến})$$
* **Biểu đồ:** Stacked Bar theo ĐVVC/Sàn (`Đã về TK`, `Đang giữ trên ví sàn`, `Đang kẹt tại ĐVVC`, `Chênh lệch cần khiếu nại`) + bảng Drill-down các đơn có `|Variance| > 1,000đ`.

#### R03. Báo cáo Ma trận Rủi ro & Tỷ lệ Hoàn COD (COD Bomb & Return Cohort Analysis)
* **Mục đích:** Đo chính xác hiệu quả của bộ chấm điểm `OrderCodService`, tỷ lệ chuyển đổi từ COD sang VietQR qua ZNS và điểm nghẽn hoàn hàng theo Tỉnh thành / ĐVVC / Kênh / SKU.
* **Công thức:**
  $$\text{Tỷ lệ hoàn COD thực (\%)} = \frac{\text{Số đơn COD trạng thái Hoàn/Đang hoàn}}{\text{Tổng số đơn COD đã xuất kho}} \times 100\%$$
  $$\text{Tỷ lệ cứu đơn ZNS/VietQR (\%)} = \frac{\text{Số đơn Risk > 60 đã xác nhận ZNS hoặc chuyển VietQR và Giao thành công}}{\text{Tổng số đơn Risk > 60 phát sinh}} \times 100\%$$
  $$\text{Thiệt hại hoàn COD (COD Burn)} = \sum (\text{Cước chiều đi} + \text{Cước chiều về} + \text{Hao hụt bao bì/Ads} + \text{Hàng mất/tráo})$$
* **Biểu đồ:** Heatmap tỷ lệ hoàn theo Tỉnh thành & ĐVVC + Funnel chuyển đổi từ `Risk > 60` ➔ `ZNS Sent` ➔ `VietQR Switched` ➔ `Delivered`.

#### R04. Báo cáo Hiệu quả KOC / Affiliate Đa tầng (True Net-ROI & Tax Compliance Report)
* **Khắc phục lỗ hổng lớn của bản hiện tại:** Tính ROI thật sau khi trừ **giá vốn SKU, phí sàn và tỷ lệ hoàn của riêng từng KOC**, thay vì chỉ lấy `(GMV - Booking - Sample - Comm)/TotalKocCost`.
* **Công thức:**
  $$\text{Doanh thu thực KOC (Net GMV)} = \text{GMV}_{\text{KOC}} \times (1 - \text{Tỷ lệ hoàn đơn KOC})$$
  $$\text{Chi phí KOC toàn phần} = \text{Booking} + \text{Giá vốn Mẫu gửi} + \text{Hoa hồng} + \text{Chi phí Spark Ads bù}$$
  $$\text{True Contribution Profit}_{\text{KOC}} = \text{Net GMV} - \text{COGS}_{\text{KOC}} - \text{Phí sàn} - \text{Chi phí KOC toàn phần}$$
  $$\text{True ROAS}_{\text{KOC}} = \frac{\text{Net GMV}}{\text{Chi phí KOC toàn phần}}, \quad \text{True Net ROI (\%)} = \frac{\text{True Contribution Profit}_{\text{KOC}}}{\text{Chi phí KOC toàn phần}} \times 100\%$$
* **Biểu đồ:** Scatter Plot (Trục X = Tổng chi phí KOC, Trục Y = True Contribution Profit, Kích thước bong bóng = Net GMV) phân loại 4 góc phần tư (`Star KOC`, `Volume Trap - GMV cao nhưng Lỗ`, `Micro Tiềm năng`, `Cắt hợp tác`).

#### R05. Báo cáo Tuổi Tồn Kho, Vòng Quay Vốn & Cảnh báo Hàng Chết (Inventory Aging & DIO)
* **Công thức:**
  $$\text{Ngày tồn kho bình quân (DIO)} = \frac{\text{Giá trị tồn kho hiện tại}}{\text{Giá vốn bán trung bình/ngày (30 ngày gần nhất)}}$$
  $$\text{Vốn đọng rủi ro (>45 ngày)} = \sum_{b \in \text{Age} > 45d} (\text{StockAvailable}_b \times \text{LandedCostPerUnit}_b)$$
* **Phân rã Aging Buckets:** `0–15 ngày` (An toàn), `16–30 ngày` (Theo dõi), `31–45 ngày` (Cảnh báo đẩy Flash Sale/KOC), `>45 ngày` (Xả tồn thanh lý cắt vốn).
* **Biểu đồ:** Stacked Bar theo Kho (Thủ Đức / Long Biên) và Bucket tuổi tồn kho + Cảnh báo hết hàng (`Days of Supply < LeadTimeDays` từ `SupplierMaster`).

#### R06. Báo cáo Chất lượng Nguồn hàng, Tỷ lệ Lỗi & Thu hồi Công nợ Xưởng (Supplier Quality & Claim Ledger)
* **Công thức:**
  $$\text{Tỷ lệ lỗi thực tế SKU (\%)} = \frac{\text{SL Hỏng QC nhập kho} + \text{SL Ticket Lỗi NSX/Đổi mới 7 ngày}}{\text{Tổng SL đã nhập kho}} \times 100\%$$
  $$\text{Tỷ lệ thu hồi Claim (\%)} = \frac{\text{Tổng tiền xưởng 1688 đã bù hàng/giảm trừ công nợ}}{\text{Tổng giá trị Debit Note yêu cầu bồi hoàn}} \times 100\%$$
* **Biểu đồ:** Pareto Top 10 SKU/Xưởng có tỷ lệ lỗi cao nhất và Giá trị Claim đang treo chưa thu hồi.

#### R07. Bộ Báo cáo Tuân thủ Thuế & Hóa đơn Điện tử VN 2026 (Tax & E-Invoice Compliance Pack)
1. **Bảng Theo dõi Ngưỡng Doanh thu Lũy kế Năm (Threshold Tracker):** Theo dõi từng Pháp nhân/Shop so với các mốc pháp lý: `1 tỷ/năm` (NĐ 141/2026 & NĐ 70/2025), `3 tỷ/năm` (ngưỡng chuyển đổi TNDN 15% ➔ 17% & phương pháp tính thuế HKD), `50 tỷ/năm` (ngưỡng 17% ➔ 20%). Cảnh báo sớm khi đạt **80% và 95% ngưỡng**.
2. **Bảng Kê Khấu trừ Thuế Sàn NĐ 117/2025 vs Thuế Phải Nộp:** Đối chiếu `1.5%` (Hàng hóa) và `7%` (Affiliate) đã bị sàn giữ để tránh nộp trùng khi tự kê khai.
3. **Bảng Kê Khấu trừ Thuế TNCN KOC (Mẫu 05/KK-TNCN) & Thuế Nhà thầu FCT (Mẫu 01/NTNN):** Tổng hợp từng KOC có tổng chi trả >= 2tr/lần (10% TNCN) và chi phí Ads Meta/TikTok/Google phải trích 5% GTGT + 5% TNDN.
4. **Bảng Đối chiếu Khớp 3 Chiều (`Tờ khai HQ + PNK` ↔ `PXK Kho` ↔ `HĐĐT QinvoiceLite`):** Đánh dấu đỏ ngay mọi giao dịch xuất bán chưa xuất HĐĐT, xuất âm kho sổ sách, hoặc đơn hoàn COD chưa lập hóa đơn điều chỉnh giảm (NĐ 70/2025).

#### R08. Báo cáo Tổng hợp Điều hành (Executive Control Tower PDF/XLSX Export)
* Endpoint mới `/api/v1/export/overview.pdf` & `/api/v1/export/overview.xlsx` tổng hợp toàn bộ KPI 6 phân hệ theo kỳ báo cáo, cảnh báo SLA quá hạn và P&L hợp nhất toàn công ty trên 1 bản báo cáo lãnh đạo duy nhất.

---

## MỤC 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Kiến trúc Truy cập Kép (Public Demo Sandbox vs Enterprise RBAC)
Do `DropshipOpsVN` có đặc thù cổng công khai, nâng cấp chuẩn Enterprise áp dụng mô hình **Dual-Mode Access**:
* **Chế độ `Public Showcase` (Mặc định khi chưa đăng nhập):** Xem toàn bộ luồng nghiệp vụ, mô phỏng tính toán giá vốn/thuế, xem dashboard BI trên dữ liệu mẫu; khóa hoặc chạy trong Sandbox đối với các thao tác phá hủy (`DELETE`, đổi trạng thái tài chính, ký số HĐĐT).
* **Chế độ `Enterprise Workspace` (JWT + RBAC 7 vai trò chuẩn):** Kích hoạt phân quyền chi tiết đến từng hành động API & từng nút UI.

### 5.2. Ma trận Phân quyền RBAC (7 Vai trò Chuẩn Doanh nghiệp)

| Phân hệ / Hành động nhạy cảm | `Admin / Giám đốc` | `Sourcing & XNK` | `Kho vận (WMS)` | `Vận hành Đơn / Sale` | `CSKH & Hậu mãi` | `Marketing / KOC` | `Kế toán Thuế` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Xem Dashboard BI & 12 Khối Tổng quan** | Full | Scoping Sourcing/XNK | Scoping Kho | Scoping Đơn | Scoping RMA | Scoping KOC | Full Tài chính |
| **Quản trị Master SKU / NCC / HS Code** | Full | CRUD (Không xóa cứng) | Read | Read | Read | Read | Read / Duyệt HS |
| **Tạo & Duyệt PO Đặt xưởng 1688** | Duyệt > 30tr | Tạo / Duyệt <= 30tr | Read | Read | — | — | Kiểm tra Tỷ giá & Cọc |
| **Chuyển Trạm Lô hàng & Thông quan C/O** | Full | Trạm 1–3 (Hải quan) | Trạm 4–5 (PNK/Tem QR) | — | — | — | Trạm 6–7 (HĐĐT/Sổ cái) |
| **Thêm/Xóa Chi phí Phát sinh Lô (có VAT)** | Full | Tạo | Tạo phí kho | — | — | — | Duyệt & Xóa (Audit) |
| **Xem SĐT thật Khách hàng (NĐ 13/2023)** | Full (Có Audit) | — | — | Che (trừ lúc gọi xác nhận, log 100%) | Che (trừ xử lý RMA, log 100%) | — | Chỉ xem MST B2B |
| **Duyệt Xuất đơn COD Rủi ro cao (>60đ)** | Override | — | Chỉ đóng gói khi OK | Đề xuất / Gửi ZNS | Gọi xác nhận ZNS | — | — |
| **Thao tác Kho (PNK/PXK/Hoàn COD/Xuất hủy)** | Full | — | Full (Cấm xuất âm kho) | — | Tạo yêu cầu đổi | Đề xuất xuất mẫu | Kiểm kê & Hạch toán |
| **Quản lý Booking KOC & Chốt Payout** | Duyệt > 10tr | — | Xuất mẫu | — | — | Tạo / Theo dõi GMV | Duyệt Payout & Khấu trừ 10% |
| **Xử lý RMA, Đổi mới & Hoàn tiền > 500k** | Duyệt > 2tr | Nhận Debit Claim | Nhập hàng hoàn / Xuất đổi | — | Tạo / QC / Duyệt <= 500k | — | Chi tiền hoàn & Ghi sổ |
| **Ký phát hành HĐĐT TT78 / Hủy / Điều chỉnh** | Giám sát | — | — | — | — | — | **Độc quyền phát hành** |
| **Quản trị RBAC & Cấu hình Automation** | **Full** | — | — | — | — | — | — |

### 5.3. Động cơ Quy tắc Tự động hóa Thực thi Thật (`Automation Rule Engine`)

Nâng cấp `DropshipWorkflow` từ "bộ chạy công thức giả lập" thành **Event-Driven Rule Engine (Chạy qua `Channel<DomainEvent>` + `BackgroundService` trên .NET 8)**:
1. **Trigger `OrderCreated` ➔ Auto-Scoring & Stock Reservation:**
   - Tự tra cứu `CustomerBlacklistRule` bằng `PhoneHash` để lấy `PriorReturnCount` thực tế trong DB.
   - Nếu `RiskScore > 60` và `PaymentMethod == "COD"`: Khóa trạng thái `PendingZnsRiskReview`, tự động gọi `MiniNotify` gửi ZNS kèm link thanh toán VietQR ưu đãi 15,000đ, và đặt lịch kiểm tra SLA sau 4 giờ.
   - Nếu `RiskScore <= 60` hoặc `VietQR`: Tự động giữ tồn kho (`ReservedQty += Qty`) tại kho gần `Province` khách hàng nhất (`Thủ Đức` cho miền Nam, `Long Biên` cho miền Bắc).
2. **Trigger `StockBelowSafety` ➔ Auto Draft PO:**
   - Khi `AvailableStock <= ProductSkuMaster.SafetyStockQty` (hoặc `< 14 ngày bán` theo tốc độ 30 ngày): Tự động sinh **1 bản nháp `PurchaseOrder`** gửi xưởng ưu tiên (`DefaultSupplierId`) với tỷ giá CNY Live mới nhất, đẩy thông báo lên hàng đợi phê duyệt Sourcing.
3. **Trigger `OrderStatusChanged -> Returned_Restocked` ➔ Auto Reverse Loop:**
   - Tự động kiểm tra xem đơn đã từng phát hành hóa đơn trên `EInvoiceDocument` chưa; nếu rồi, tự động tạo **Draft Hóa đơn Điều chỉnh giảm (NĐ 70/2025)** đẩy sang hàng đợi Kế toán; đồng thời kiểm tra số lần hoàn của khách để tự động nâng cờ Watchlist trên `CustomerMaster`.
4. **Trigger `ScheduledCron` (Mỗi 15 phút & 08:00 sáng hàng ngày):**
   - Quét SLA Lô hàng quá hạn thông quan (`CustomsDeadlineUtc`), SLA Ticket CSKH quá 12h/24h, SLA KOC quá 14 ngày chưa lên bài sau khi nhận mẫu; sinh cảnh báo vào bảng `OperationalAlert` và đẩy thông báo đẩy.
   - Quét doanh thu lũy kế năm của từng `LegalEntityMaster`; cảnh báo đỏ khi chạm 80% / 95% mốc `1 tỷ`, `3 tỷ`, `50 tỷ`.

### 5.4. Checklist Kiểm soát Tuân thủ Pháp luật Việt Nam 2026 (Hard Compliance Guards)

| Văn bản pháp luật | Yêu cầu nghiệp vụ bắt buộc | Cơ chế khóa cứng trong hệ thống mới (System Guard) |
| :--- | :--- | :--- |
| **Nghị định 117/2025/NĐ-CP** (Thuế TMĐT) | Phân tách hàng hóa (1.5%), SX/Vận tải (4.5%), Affiliate/Dịch vụ (7%); theo dõi phần thuế sàn TMĐT đã khấu trừ & nộp thay | Trường `TaxWithheldByPlatformVnd` trên mỗi `SettlementLine` và báo cáo đối chiếu để không nộp trùng thuế |
| **Nghị định 70/2025/NĐ-CP & NĐ 123/2020** (HĐĐT) | Xuất HĐĐT đúng thời điểm chuyển giao hàng; bắt buộc HĐĐT máy tính tiền từ >= 1 tỷ/năm; đơn hoàn COD đã xuất HĐ phải lập **HĐ Điều chỉnh/Thay thế**, cấm xóa tùy tiện | Cấm sửa/xóa bản ghi `EInvoiceDocument` đã có mã CQT; bắt buộc sinh bản ghi `AdjustmentInvoice` liên kết `OriginalInvoiceId` khi hoàn COD |
| **Nghị định 141/2026/NĐ-CP & Luật TNDN 2025/2026** | Miễn thuế GTGT & TNCN nội địa cho Cá nhân/HKD `<= 1 tỷ/năm`; áp đúng TNDN `15%` (`<= 3 tỷ`), `17%` (`3–50 tỷ`), `20%` (`> 50 tỷ`) | Bộ đếm doanh thu lũy kế năm (`AnnualYtdRevenueVnd`) theo từng `TaxCode`; cảnh báo tự động khi sắp vượt bậc doanh thu |
| **Thông tư 111/2013/TT-BTC** (Khấu trừ TNCN KOC) | Khấu trừ tại nguồn 10% TNCN đối với mọi khoản chi trả cá nhân không ĐKKD từ `2.000.000đ/lần` trở lên & cấp chứng từ khấu trừ | **Hard-block thanh toán KOC** nếu `BookingFeeVnd >= 2,000,000` và `EntityKind == Individual` mà thiếu `TaxIdOrCccd`; tự động sinh bản ghi `PitWithholdingCertificate` |
| **Luật Thuế GTGT 48/2024/QH15** (Thanh toán không tiền mặt) | Hóa đơn mua vào và chi phí phát sinh phải có chứng từ thanh toán không dùng tiền mặt từ TK công ty mới được khấu trừ VAT (TK 1331) | Thêm `IsNonCashPayment`, `BankTransactionRef`, `PayerBankAccountId` trên `ShipmentExpenseItem` và `PurchaseOrderPayment`; nếu `false` thì tự động loại khỏi `DeductibleInputVatVnd` |
| **Thông tư 103/2014/TT-BTC** (Thuế Nhà thầu FCT) | Ads Meta/TikTok/Google không có hóa đơn VAT VN phải kê khai & nộp thay FCT (`5% GTGT + 5% TNDN`) để tính chi phí hợp lý | Bắt buộc phân loại `AdSpendInvoiceType` (`DomesticVatInvoice` vs `CrossBorderNoVat -> Auto FCT 10%`) trước khi kết chuyển chi phí TK 641 |
| **NĐ 43/2017/NĐ-CP & NĐ 111/2021/NĐ-CP** (Nhãn phụ & CR) | Hàng nhập khẩu lưu thông tại VN phải có đủ 6 nhóm thông tin nhãn phụ tiếng Việt + chứng nhận hợp quy CR (đồ chơi, điện tử, pin) | **Warehouse Packing Guard:** Không cho in phiếu giao hàng / xuất bán nếu `ProductSkuMaster.RequiresCrCert == true` mà chưa tải lên số chứng nhận CR hoặc lô chưa qua Stage 5 dán nhãn phụ |
| **NĐ 13/2023/NĐ-CP** (Bảo vệ Dữ liệu Cá nhân) | Che SĐT/Địa chỉ trên giao diện công khai; truy cập dữ liệu thô phải có mục đích giao hàng/bảo hành và ghi nhật ký | Mã hóa `PhoneEncrypted` AES-256 trên DB, mặc định trả `MaskedPhone`; mở khóa qua API riêng `/reveal-pii` có bắt buộc nhập lý do & lưu `PiiAccessAuditLog` |

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (WAVE 1 / 2 / 3 — IMPLEMENTATION READY)

Toàn bộ lộ trình triển khai giữ nguyên kiến trúc **100% React SPA (`clientapp/src/`) + .NET 8 Web API**, dùng **PdfSharpCore** cho toàn bộ PDF xuất khẩu (thay QuestPDF để chống OOM trên Render Free 512MB), bổ sung **`recharts`** cho biểu đồ BI, và giữ tương thích song song Neon PostgreSQL (`schema dropshipops`) + SQLite.

### 6.1. Wave 1 — Nền tảng Quan hệ, Master Data Lõi & State Machine Guards (Tuần 1–2)

#### A. DB Schema Delta (EF Core 8 + PostgreSQL `dropshipops` / SQLite)
Tạo mới **9 bảng Master & Auth** + sửa cấu trúc FK cho các bảng hiện có:
1. **Master Data mới:**
   - `ProductSkuMasters` (`Id`, `SkuCode [Unique]`, `Barcode`, `ProductName`, `Category`, `SubNiche`, `HsCodeId [FK]`, `DefaultSupplierId [FK]`, `WeightKg`, `LengthCm`, `WidthCm`, `HeightCm`, `SafetyStockQty`, `RequiresCrCert`, `CrStandardCode`, `IsActive`, `CreatedAtUtc`, `UpdatedAtUtc`)
   - `SupplierMasters` (`Id`, `SupplierCode [Unique]`, `SupplierName`, `Platform`, `Region`, `BadgeTier`, `TrustScore`, `YearsInBusiness`, `RepeatRatePct`, `WeChatId`, `PaymentTerms`, `LeadTimeDays`, `ClaimBalanceVnd`, `IsBlacklisted`)
   - `HsCodeTariffMasters` (`Id`, `HsCode [Unique]`, `DescriptionVi`, `MfnDutyPct`, `FormEDutyPct`, `VatRatePct`, `SpecializedAgency`, `RequiredCerts`, `LegalNote`)
   - `WarehouseMasters` (`Id`, `WarehouseCode [Unique]`, `WarehouseName`, `WarehouseType`, `Region`, `Address`, `Lat`, `Lng`, `CapacityCbm`, `IsActive`) + `WarehouseBins` (`Id`, `WarehouseId [FK]`, `BinCode`)
   - `CarrierMasters` (`Id`, `CarrierCode [Unique]`, `CarrierName`, `ServiceType`, `TrackingUrlTemplate`, `SlaHours`, `IsActive`) + `CarrierRateCards` (`Id`, `CarrierId [FK]`, `Zone`, `BaseFeeVnd`, `ExtraKgFeeVnd`, `CodFeePct`, `ReturnFeePct`)
   - `SalesChannelShopMasters` (`Id`, `ShopCode [Unique]`, `ShopName`, `Platform`, `LegalEntityId [FK]`, `CommissionPct`, `PaymentFeePct`, `FixedOrderFeeVnd`, `PiShipFeeVnd`, `PlatformTaxWithholdPct`, `IsActive`)
   - `LegalEntityMasters` (`Id`, `EntityCode [Unique]`, `LegalName`, `TaxCode`, `TaxRegimeCode`, `Address`, `AnnualRevenueCapVnd`, `InvoiceSeries`, `AccountingStandard`, `IsDefault`) + `BankAccountMasters` (`Id`, `LegalEntityId [FK]`, `BankName`, `AccountNo`, `IsTaxRegistered`)
   - `CustomerMasters` (`Id`, `CustomerCode [Unique]`, `FullName`, `PhoneEncrypted`, `PhoneHash [Index]`, `MaskedPhone`, `CustomerType`, `TaxCode`, `DefaultProvince`, `DeliveredCount`, `ReturnedCount`, `CodBlacklistStatus`, `ConsentNd13AtUtc`)
   - `KocProfileMasters` (`Id`, `KocCode [Unique]`, `FullName`, `ChannelHandle`, `Platform`, `EntityKind`, `TaxIdOrCccdEncrypted`, `BankName`, `BankAccountMasked`, `AvgRoas`, `IsBlacklisted`)
   - `FxRateHistories` (`Id`, `CurrencyPair`, `MarketRate`, `CustomsRate`, `BankTransferRate`, `Source`, `EffectiveDateUtc`)
   - `UserAccounts` + `RoleDefinitions` + `AuditLogs` (`Id`, `ActorUserId`, `ActorRole`, `EntityName`, `EntityId`, `Action`, `BeforeJson`, `AfterJson`, `Reason`, `IpAddress`, `CreatedAtUtc`)
2. **Nâng cấp bảng hiện có (Relational FKs):**
   - `SupplierOffers`: Thêm `ProductSkuId [FK]`, `SupplierId [FK]`, `Incoterms`, `HasCoFormECapability`.
   - `DropshipOrder` + tạo bảng con `DropshipOrderLines` (`Id`, `OrderId [FK]`, `ProductSkuId [FK]`, `SkuCode`, `Quantity`, `UnitSalePriceVnd`, `AllocatedBatchId [FK]`, `UnitCostVnd`). Trên `DropshipOrder` thêm `ShopId [FK]`, `CustomerId [FK]`, `CarrierId [FK]`, `WarehouseId [FK]`, `AttributedKocCampaignId [FK?]`, `ReservedAtUtc`, `TrackingNo`, `CancelReason`.
   - `ShipmentExpenseItem` & `WarehouseMovementLog`: Khai báo `.HasOne().WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict)` + thêm `IsNonCashPayment`, `BankTransactionRef`, `PayerBankAccountId` trên `ShipmentExpenseItem`.
   - `ShipmentBatch`: Thêm `WarehouseId [FK]`, `LegalEntityId [FK]`, `SupplierId [FK]`, `HsCodeId [FK]`, `SubStatus` (`Green/Yellow/RedChannelHold`), `CrCertReference`.

#### B. Backend Services & API Endpoints (Wave 1)
- Tạo `MasterDataController` (`/api/v1/masters/...`) với bộ CRUD + Pagination (`page`, `pageSize=15|25|50`, `q`) + Export XLSX/PDF cho tất cả 11 Master (`skus`, `suppliers`, `hs-codes`, `warehouses`, `carriers`, `shops`, `legal-entities`, `customers`, `kocs`, `fx-rates`, `users-roles`).
- Tạo `AuthController` (`/api/v1/auth/login`, `/me`, `/demo-switch-role`) hỗ trợ JWT Bearer + Dual-Mode (mặc định Public Demo Reader + nút chuyển vai trò trải nghiệm RBAC hoặc login thật).
- Bổ sung `/healthz` route alias trên `HealthController` (`[Route("api/v1/health")]` + `[HttpGet("/healthz")]`).
- Cài đặt `StateTransitionGuard` trong `OrdersController`, `ShipmentLedgerService`, `KocController`, `AfterSalesController`; bổ sung `PUT` & Soft-Delete/Void cho Orders, Batches, KOC, Tickets; nối `OrdersController` trực tiếp với tồn kho FIFO trên `ShipmentBatch` & `WarehouseMovementLog` trong transaction (`DbUtil.ExecuteInTransactionAsync`).
- Thay `QuestPDF` bằng `PdfSharpCore` trong `DropshipExportService` (và bỏ native dependency rủi ro OOM trên Render Free 512MB).

#### C. React SPA Pages (Wave 1)
- Bổ sung nhóm Sidebar **"Danh mục Master Data"** (lọc nhanh, icon rõ ràng) với các màn hình React bảng đầy đủ cột + Modal Thêm/Sửa + Tìm kiếm + `PaginationBar` (`15 / 25 / 50`) + `ExportButton` (`.xlsx` / `.pdf`).
- Nâng cấp `OrdersCodPage.jsx` hỗ trợ đa dòng SKU trên 1 đơn, khóa nút đóng gói khi đơn COD `Risk > 60` chưa ZNS (chỉ mở khi có quyền Manager Override), hiển thị nút Hủy/Void & lịch sử biến động kho gắn liền đơn.

---

### 6.2. Wave 2 — Chuỗi PO 1688, Đối soát Sàn/COD, RMA & Sổ cái Hóa đơn Thực (Tuần 3–4)

#### A. DB Schema Delta (Wave 2)
- `PurchaseOrders` & `PurchaseOrderLines` + `PurchaseOrderPayments`: Tách biệt PO đặt xưởng 1688 với `ShipmentBatch` (1 PO có thể chia nhiều lô về cảng; 1 lô có thể gom nhiều PO/SKU qua bảng trung gian `ShipmentBatchItems`).
- `MiniStampSerials` (`Id`, `BatchId [FK]`, `SkuCode`, `SerialCode [Unique]`, `Status` (`Issued/Sold/WarrantyActivated/Returned/Tampered`), `OrderId [FK?]`, `ActivatedAtUtc`): Quản lý tem QR đơn chiếc thay vì mã batch chung.
- `SettlementBatches` & `SettlementLines` (`Id`, `ShopId [FK]`, `CarrierId [FK?]`, `StatementPeriod`, `TotalGrossOrderVnd`, `PlatformFeeDeductedVnd`, `TaxWithheldNd117Vnd`, `CarrierReturnFeeVnd`, `NetBankReceivedVnd`, `VarianceVnd`, `Status`): Đối soát sao kê sàn & COD ĐVVC.
- `EInvoiceDocuments` (`Id`, `LegalEntityId [FK]`, `ReferenceType` (`Order/Batch`), `ReferenceId`, `InvoiceSeries`, `InvoiceNumber`, `TaxAuthorityCode`, `TotalPreTaxVnd`, `VatAmountVnd`, `TotalAmountVnd`, `Status` (`Draft/Signed/CqtAccepted/Adjusted/Cancelled`), `OriginalInvoiceId [FK?]`, `SignedXml`, `HiloPayloadJson`, `IssuedAtUtc`).
- `PitWithholdingCertificates` (`Id`, `KocCampaignId [FK]`, `KocProfileId [FK]`, `CertificateNo`, `GrossAmountVnd`, `PitRatePct`, `PitAmountVnd`, `IssuedAtUtc`): Chứng từ khấu trừ thuế TNCN điện tử (TT 111/2013 & NĐ 70/2025).
- `SupplierClaims` (`Id`, `SupplierId [FK]`, `BatchId [FK?]`, `TicketId [FK?]`, `ClaimAmountVnd`, `RecoveredAmountVnd`, `ClaimStatus`, `ResolutionNote`).
- `ApprovalRequests` (`Id`, `DocumentType`, `DocumentId`, `RequestedBy`, `CurrentStep`, `RequiredRole`, `AmountVnd`, `Status` (`Pending/Approved/Rejected`), `DecisionNote`, `DecidedBy`, `DecidedAtUtc`).

#### B. Backend Endpoints & Background Workers (Wave 2)
- `PurchaseOrdersController`: `GET/POST/PUT /api/v1/purchase-orders`, `POST /{id}/submit`, `POST /{id}/approve`, `POST /{id}/payments`, `POST /{id}/create-shipment-batch`.
- `SettlementsController`: `GET/POST /api/v1/settlements`, `POST /api/v1/settlements/import-csv` (nhập sao kê TikTok/Shopee/GHTK/GHN và tự khớp lệch tiền từng `OrderCode`), `POST /{id}/reconcile`.
- `EInvoicesController`: `GET /api/v1/einvoices`, `POST /api/v1/einvoices/issue`, `POST /api/v1/einvoices/{id}/adjust-return`, `POST /api/v1/einvoices/{id}/push-hilo-uat`.
- `ApprovalsController`: `GET /api/v1/approvals/pending`, `POST /api/v1/approvals/{id}/decide`.
- `SlaEscalationHostedService` (BackgroundService chạy chu kỳ 15 phút): Quét SLA thông quan, ZNS timeout 4h, ticket CSKH quá hạn, ngưỡng doanh thu 1 tỷ/3 tỷ/50 tỷ và ghi `OperationalAlerts`.

#### C. React SPA Pages (Wave 2)
- `PurchaseOrdersPage.jsx`: Lập PO đa SKU, khóa tỷ giá CNY, lịch sử cọc TT, tiến độ giao hàng theo lô & nút duyệt PO.
- `SettlementReconcilePage.jsx`: Import sao kê CSV từ sàn/ĐVVC, bảng tự động tô đỏ đơn lệch phí hoặc bị thu trùng thuế NĐ 117/2025, đối soát dòng tiền ngân hàng.
- `EInvoiceLedgerPage.jsx`: Sổ quản lý Hóa đơn Điện tử đã phát hành, xem trạng thái CQT/Hilo, lập Hóa đơn điều chỉnh khi hoàn COD (NĐ 70/2025), xuất Chứng từ khấu trừ TNCN KOC.
- `ApprovalInboxDrawer.jsx` / `ApprovalCenterPage.jsx`: Hộp thư phê duyệt tập trung cho Manager/Kế toán trưởng ngay trên Topbar (kèm badge số lượng chờ duyệt).

---

### 6.3. Wave 3 — Trung tâm Báo cáo BI Đa chiều, Sổ cái Kế toán Kép Thực & Tự động hóa Event Bus (Tuần 5–6)

#### A. DB Schema Delta (Wave 3)
- `JournalVouchers` & `JournalVoucherLines` (`Id`, `LegalEntityId [FK]`, `VoucherNo`, `PostingDateUtc`, `SourceModule`, `SourceDocId`, `DebitAccount`, `CreditAccount`, `AmountVnd`, `CurrencyCode`, `FxRate`, `IsReversed`, `ReversedByVoucherId`).
- `InventoryBalanceLedgers` (`Id`, `WarehouseId [FK]`, `BinId [FK?]`, `ProductSkuId [FK]`, `BatchId [FK]`, `QtyOnHand`, `QtyReserved`, `QtyQuarantine`, `MovingAvgUnitCostVnd`, `ReceivedAtUtc`).
- `OperationalAlerts` & `AutomationExecutionLogs` (`Id`, `RuleCode`, `EventType`, `EntityType`, `EntityId`, `Severity`, `Message`, `IsResolved`, `ExecutedAtUtc`).
- `CompetitorPriceSnapshots` (`Id`, `ProductSkuId [FK]`, `Channel`, `CompetitorShopName`, `ListedPriceVnd`, `SoldMonthlyEst`, `CapturedAtUtc`): Lưu lịch sử giá đối thủ thật phục vụ biểu đồ biến động giá theo thời gian.

#### B. Backend Reporting & Accounting APIs (Wave 3)
- `AccountingController`: `GET /api/v1/accounting/vouchers`, `POST /api/v1/accounting/post-batch`, `POST /api/v1/accounting/vouchers/{id}/reverse`, `GET /api/v1/accounting/trial-balance`.
- `ReportsController`:
  - `GET /api/v1/reports/pnl-realized` (Waterfall P&L thực tế vs dự phóng)
  - `GET /api/v1/reports/cod-cohort` (Heatmap hoàn COD theo Tỉnh/ĐVVC/Kênh)
  - `GET /api/v1/reports/koc-true-roi` (Ma trận ROI thực KOC sau COGS & hoàn đơn)
  - `GET /api/v1/reports/inventory-aging` (Tuổi tồn kho 0-15 / 16-30 / 31-45 / >45 ngày & DIO)
  - `GET /api/v1/reports/supplier-quality` (Tỷ lệ lỗi & Claim recovery)
  - `GET /api/v1/reports/tax-compliance-2026` (Ngưỡng 1B/3B/50B, NĐ 117, 05/KK-TNCN, FCT, Khớp 3 chiều Kho-HQ-HĐĐT)
- `ExportController` mở rộng thêm: `GET /api/v1/export/overview.pdf`, `GET /api/v1/export/overview.xlsx`, `GET /api/v1/export/reports/{reportCode}.xlsx` & `.pdf` (100% **PdfSharpCore** + **ClosedXML**).

#### C. React SPA Pages & BI Charts (Wave 3)
- Cài `recharts` vào `clientapp/package.json` (build sạch trong Vite -> `wwwroot/`).
- Xây dựng `ReportsBiPage.jsx` với 6 subtabs báo cáo chuyên sâu (`Realized P&L`, `Cashflow & COD Reconcile`, `COD Cohort Heatmap`, `KOC True-ROI Matrix`, `Inventory Aging & DIO`, `Tax 2026 & 3-Way Match`), có bộ lọc kỳ/shop/pháp nhân/ngành, biểu đồ tương tác, drill-down modal tới chứng từ gốc và nút `Xuất Excel (.xlsx)` / `In PDF` ngay thanh công cụ.
- Nâng cấp `OverviewPage.jsx`: Hiển thị nút `Xuất Báo cáo Tổng hợp (.pdf / .xlsx)` trực tiếp trên đầu trang chủ, thanh theo dõi **Ngưỡng Doanh thu Thuế 2026 (1 tỷ / 3 tỷ / 50 tỷ)** và **Hộp cảnh báo SLA Leo thang** thay cho số liệu tổng hợp thô hiện tại.
- Chạy cổng kiểm định 5 bước trước khi phát hành (`npm run build` sau khi dọn bundle cũ -> `dotnet build -c Release -p:LangVersion=12.0` -> `dotnet test` 100% pass -> Deploy kiểm tra `/healthz`, binary `.xlsx`/`.pdf`/`.xml`, mở PDF tiếng Việt thực tế -> Headless Chrome `1440×900` kiểm tra tràn ngang & `0 console/page/HTTP error`).
