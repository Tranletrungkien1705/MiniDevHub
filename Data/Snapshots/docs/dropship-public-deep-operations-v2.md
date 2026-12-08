# Kiến Trúc Quy Trình Vận Hành Chuyên Sâu & Tự Động Hóa Toàn Trình — `DropshipOpsVN` Public SaaS (v2 Deep Operational Expansion)

> **Định vị tài liệu**: Kế thừa khung nền tảng **10 bảng Master Data** và **8 Báo cáo BI** đã thiết kế ở bản v1 ([dropship_public_business_architecture.md](file:///C:/Users/PC/.gemini/antigravity-cli/brain/61b67d71-820d-4929-88d5-3ae24c14c812/dropship_public_business_architecture.md)), tài liệu **v2** này đi sâu **10x vào tầng tác nghiệp thực chiến hằng ngày** của một nhà vận hành Cross-Border Dropshipping & Thương mại điện tử đa kênh tại Việt Nam (2026): **máy trạng thái đầy đủ (State Machines), luồng tách/gộp đơn & giải cứu bom COD, thu mua PO & gom kiện TQ–VN, kho vận Scan-to-Pack & QC hoàn hàng, bảo vệ biên lợi nhuận thời gian thực (Margin Guard), đối soát 3 bên (Sàn – ĐVVC – Ngân hàng), hoàn trả RMA & đòi bồi hoàn xưởng 1688, phân quyền nhóm SaaS đa người dùng và động cơ tự động hóa sự kiện**.

---

## Phần 0 — Kiểm Toán Khoảng Trống Tác Nghiệp Thực Chiến (Từ Mã Nguồn Hiện Hữu `DropshipOpsVN`)

Qua rà soát trực tiếp toàn bộ Controller, Entity và React Page hiện có trong mã nguồn `DropshipOpsVN`, hệ thống mới dừng ở mức **trình diễn/mô phỏng đơn lẻ theo từng bảng phẳng**, chưa liên kết thành guồng máy vận hành thực tế cho người dùng Public:

| Phân hệ hiện có (Verified in Codebase) | Trạng thái hiện tại trong mã nguồn | Điểm nghẽn thực chiến khiến User Public thiếu nghiệp vụ |
|---|---|---|
| **Đơn hàng & COD** (`Models/OrderFulfillmentEntities.cs`, `Controllers/OrdersController.cs`, `Services/OrderCodService.cs`) | Chỉ có 1 thực thể phẳng `DropshipOrder` (1 `SkuCode`/đơn), **6 trạng thái đơn giản** (`Mới tạo`, `Chờ xác nhận ZNS`, `Đã đóng gói`, `Đang giao`, `Giao thành công`, `Hoàn COD`). Khi `Hoàn COD`, `OrdersController.cs` gán cứng `NetProfitVnd = -(28000 + round(TotalValueVnd * 0.08))` cho mọi kênh. Thiếu `PUT`, `DELETE`. | Không xử lý được **đơn nhiều SKU**, **Combo tách thành phần**, **tách đơn** (hàng có sẵn kho VN vs hàng đặt trước TQ), **gộp đơn** cùng khách trong 4h, chưa có **mã vận đơn AWB ĐVVC**, **in tem nhiệt 100×150mm hàng loạt**, **cứu đơn giao thất bại lần 1–2**, hay **tự hủy quá SLA** để nhả tồn kho. |
| **Mua hàng & Lô TQ–VN** (`Models/ShipmentLedgerEntities.cs`, `Services/ShipmentLedgerService.cs`) | `ShipmentBatch` đi thẳng vào 7 bước tuyến tính (`CurrentStage = 1..7`) theo 1 SKU. Trường nhà cung cấp, kho, hãng vận chuyển chỉ là text tự do. | Thiếu **đề xuất tái đặt hàng tự động (ROP)**, thiếu **PO đặt hàng xưởng** tách trước khi gom lô, không ánh xạ **1 PO → N mã vận đơn nội địa TQ**, không quản lý **tỷ giá khóa lệnh Alipay/ngân hàng vs spot**, không phân bổ tự động Landed Cost (theo kg/m³/giá trị) khi gom nhiều SKU chung kiện, và chưa có quy trình **khiếu nại thiếu/vỡ hàng trên 1688**. |
| **Kho vận WMS** (`WarehouseMovementLog` trong `ShipmentLedgerEntities.cs`) | Chỉ ghi log theo từng `BatchId` (`NHẬP KHO`, `XUẤT BÁN`, `HOÀN COD NHẬP LẠI`, `XUẤT HỦY / LỖI`, `ĐIỀU CHUYỂN KHO`). | Không có **giữ chỗ tồn kho (`Reserved`)** theo đơn đã chốt, không phân hạng **QC hàng hoàn (`Grade A/B/C`)**, không có **nhặt hàng theo sóng (Wave Picking)**, không có **Scan-to-Pack** chống đóng nhầm SKU/tráo hàng, chưa có kiểm kê chu kỳ (`Cycle Count`) hay xả hàng chết (`> 60 ngày`). |
| **Niêm yết, Giá & KOC** (`Services/SourcingCalculatorService.cs`, `Controllers/KocController.cs`) | Tính Unit Economics tĩnh trên 3 kênh (`tiktok_affiliate`, `shopee_search`, `ads_landing`); `KocCampaign` nhập tay `GmvVnd`. | Thiếu đồng bộ **1 Master SKU → N gian hàng/sàn**, thiếu **Margin Guard** tự động báo động/tạm dừng Ads khi tỷ giá CNY hoặc phí sàn 2026 tăng, chưa có trình dựng **Combo cứu Bẫy Đỏ**, và KOC đang tính hoa hồng theo GMV nhập tay chứ chưa đối soát theo **Net GMV đã giao & qua hạn hoàn**. |
| **Đối soát, Dòng tiền & TT78** (`Services/ShipmentLedgerService.cs`, `Services/Tt78HiloXmlService.cs`) | Bút toán kép `BT01..BT07` tính lý thuyết theo lô; XML TT78/Hilo tạo thủ công từng cái khi bấm nút xem trước. | Thiếu **đối soát 3 bên (Sao kê Sàn ↔ Đơn OMS ↔ Tiền về Bank)**, chưa phát hiện ĐVVC **cân nặng lệch phạt cước**, thiếu **Sổ dòng tiền thực tế & Runway 30 ngày**, chưa tự động xuất HĐĐT sau `Delivered + 7 ngày` hay xuất **XML điều chỉnh/thay thế `04/SS-HĐĐT`** khi phát sinh hoàn trễ. |
| **Hậu mãi RMA & Bảo hành** (`Models/KocAfterSalesEntities.cs`, `Controllers/AfterSalesController.cs`) | `AfterSalesTicket` chỉ có 5 trạng thái và không khóa ngoại tới đơn/lô; dòng 264 `AfterSalesController.cs` vẫn gắn URL ngoài cho mã QR. | Thiếu luồng **RMA 2 chiều** (video mở hộp → duyệt → hoàn về kho → QC → hoàn tiền/đổi mới → claim ĐVVC/xưởng), thiếu **trừ điểm Supplier Scorecard tự động** khi lỗi > 3%, và thiếu trang tra cứu bảo hành nội tại `/verify`. |
| **Workspace Public & Tự động hóa** (`Services/DropshipWorkflowService.cs`, `clientapp/src/App.jsx`) | `DropshipWorkflows` (`DS-WF-01..06`) hiện là trình mô phỏng tính toán trên 1 SKU khi bấm nút *Chạy*, chưa chạy theo sự kiện thật. Toàn app đang ở chế độ đơn người dùng không phân quyền, chưa có Wizard khởi tạo & vẫn còn liên kết ngoài trong một số view v1. | Thiếu **Onboarding Wizard 3 phút**, thiếu **phân quyền nhóm theo Shop (`RBAC` + hạn mức duyệt chi + `AuditLog`)**, thiếu **Automation Rules Engine** (`Trigger → Condition → Action`) chạy nền theo sự kiện thật và thiếu **Hộp thư Cảnh báo Vận hành (`Exception Inbox`)**. |

---

## Trụ Cột 1 — OMS Đa Kênh, Điều Phối Đơn Hàng & Động Cơ Chống Bom COD (Multi-Channel OMS)

### 1.1. Luồng tiếp nhận & Chuẩn hóa Đơn Đa Dòng (`Order` + `OrderItems` + `Combo Explosion`)

Mọi đơn hàng từ **TikTok Shop, Shopee, Lazada, Facebook Ads, Zalo OA, Landing Page, B2B** đều đi qua cổng chuẩn hóa `OrderIngestionPipeline` trước khi vào kho:

1. **Phân rã Combo / Bundle (Combo Explosion)**:
   - Nếu dòng hàng đặt là `COMBO-DESK-PRO` (`ProductType = COMBO`), hệ thống tự động tra `ProductComboLines` và ghi nhận bảng con **`OrderItemComponents`**:
     - `OFF-LIGHTBAR-PRO` × 1
     - `OFF-STAND-ALU` × 1
     - `PKG-BOX-CARTON` × 1
   - Mục đích: Phân bổ đúng `LandedCost` từng món khi tính P&L và trừ chính xác tồn kho vật lý từng SKU tại bàn đóng gói Scan-to-Pack.
2. **Tách đơn thông minh (Auto / Manual Order Split)**:
   - Khi một đơn có 2 sản phẩm: `SKU-A` đang sẵn hàng tại **Kho Thủ Đức** (`Available >= Qty`), còn `SKU-B` đang ở trạng thái **Pre-order / In-Transit TQ** (`Stage 2–3`):
     - Cho phép tách thành **2 Sub-Orders (`DH-...-A` và `DH-...-B`)**: nhánh A giao ngay trong ngày để giữ điểm SLA sàn/tránh khách hủy; nhánh B chờ lô về hoặc tự động gợi ý hủy phần thiếu/đổi SKU thay thế sau khi CSKH xác nhận với khách.
   - Quy tắc kế toán: Doanh thu, phí cố định 3.000đ/đơn (nếu sàn tính theo kiện tách), cước ĐVVC và `NetProfit` được ghi nhận riêng trên từng `FulfillmentShipment`.
3. **Gộp đơn tiết kiệm cước (Order Merge Engine)**:
   - Điều kiện kích hoạt tự động (với kênh ngoài sàn như Facebook/Zalo/Landing hoặc B2B):
     - Cùng `WorkspaceId` + cùng `PhoneHash` + cùng `NormalizedAddressHash` + cùng `AssignedWarehouseId`.
     - Thời gian tạo trong cửa sổ **<= 4 giờ** (`MergeWindowHours = 4`), và đơn gốc chưa đạt trạng thái `Packed/LabelPrinted`.
   - Tác động: Gộp vào 1 kiện vật lý & 1 mã vận đơn AWB duy nhất -> tiết kiệm ngay **22.000đ–26.000đ** tiền ship chiều đi và tránh 2 lần rủi ro hoàn đơn trên cùng 1 khách.

### 1.2. Máy Trạng Thái Đơn Hàng Toàn Trình (15 Trạng Thái Chuẩn Production)

```mermaid
stateDiagram-v2
    [*] --> DraftImported: "Tiep nhan don (Webhook / CSV / Tay)"
    DraftImported --> RiskScored: "Cham diem COD & Check Ton kho"
    
    RiskScored --> HoldConfirmDepositWait: "RiskScore > 60 hoac COD > 500k hoac Blacklist"
    RiskScored --> Confirmed: "VietQR / B2B / RiskScore <= 60 (San)"
    
    HoldConfirmDepositWait --> Confirmed: "Khach xac nhan ZNS / Coc 20% VietQR"
    HoldConfirmDepositWait --> Cancelled: "Khach huy / Bomb / Qua SLA 24h"
    
    Confirmed --> AllocatedPicking: "Giu ton kho (Reserved) + Gom song Wave"
    AllocatedPicking --> PackedLabelPrinted: "Scan-to-Pack khop 100% + Dan Nhan ND43 & QR"
    AllocatedPicking --> HoldConfirmDepositWait: "Phat hien thieu ton kho vat ly (Exception)"
    
    PackedLabelPrinted --> HandedToCarrier: "Ban giao DVVC & Quet Manifest"
    HandedToCarrier --> InTransit: "DVVC quet nhap buu cuc"
    
    InTransit --> DeliveryAttempt1: "Buu ta phat lan 1"
    DeliveryAttempt1 --> Delivered: "Giao thanh cong"
    DeliveryAttempt1 --> DeliveryAttempt2: "Hen lai / Khong nghe may -> Kich hoat CSKH Giai cuu"
    
    DeliveryAttempt2 --> Delivered: "Giao thanh cong"
    DeliveryAttempt2 --> DeliveryAttempt3: "That bai lan 2 -> Canh bao DO & Goi gap"
    
    DeliveryAttempt3 --> Delivered: "Giao thanh cong"
    DeliveryAttempt3 --> PartialReturn: "Dong kiem nhan 1 phan (B2B/Ngoai san)"
    DeliveryAttempt3 --> FullReturnBoom: "That bai lan 3 / Tu choi nhan -> Quay dau"
    
    Delivered --> Settled: "Doi soat xong Tien ve Bank + Qua han hoan"
    PartialReturn --> Settled: "Nhap lai phan hoan + Doi soat chenh lech"
    FullReturnBoom --> Settled: "Nhap kho QC (Grade A/B/C) + Chot lo ship/Ads"
    Cancelled --> [*]
    Settled --> [*]
```

**Bảng quy tắc chuyển trạng thái & Bảo vệ toàn vẹn (Transition Guards)**:

| Chuyển dịch (`From ➔ To`) | Điều kiện chặn (Guard) bắt buộc | Tác động Kho & Tài chính tự động |
|---|---|---|
| `DraftImported ➔ RiskScored` | Đã nổ Combo xong, ánh xạ được `CustomerId` (`PhoneHash`) và `WarehouseId`. | Tính `EstimatedNetProfit` theo biểu phí thực tế của `StoreId`. |
| `RiskScored ➔ HoldConfirmDepositWait` | `PaymentMethod == COD` AND (`RiskScore > 60` OR `TotalValueVnd > 500_000` OR `Customer.IsCodBlacklisted`). | Chưa giữ cứng tồn kho quá lâu (giữ tạm `SoftHold` tối đa 24h); tự động đẩy ZNS mời cọc 20% / chuyển VietQR. |
| `Confirmed ➔ AllocatedPicking` | `AvailableQty >= RequiredQty` tại kho xuất. | Tăng `ReservedQty`, trừ `AvailableQty`; nếu là đa kho, chọn kho cùng miền (HN/HCM) để giảm phí ship & thời gian transit. |
| `AllocatedPicking ➔ PackedLabelPrinted` | Hoàn tất **Scan-to-Pack** từng SKU + in tem nhiệt `100×150mm` + gán dải `QrSealCode`. | Khóa sửa/gộp đơn; ghi nhận chi phí vật tư đóng gói (thùng carton, xốp nổ, tem). |
| `HandedToCarrier ➔ InTransit` | Nhận `ExternalTrackingCode` (AWB) + xác nhận Manifest bàn giao. | Trừ `OnHandQty` và trừ `ReservedQty`; kết chuyển giá vốn tạm (`TK 157 - Hàng gửi đi bán`). |
| `DeliveryAttempt1/2 ➔ DeliveryAttempt3` | Webhook ĐVVC trả trạng thái giao thất bại (`REASON_NO_ANSWER`, `WRONG_ADDR`, `REFUSED`). | Tự động tạo tác vụ **Giải cứu đơn giao hỏng** trong hàng đợi CSKH trước khi bưu tá kích hoạt hoàn về ở lần 3. |
| `InTransit / Attempt ➔ Delivered` | Nhận tín hiệu giao thành công từ ĐVVC/Sàn. | Ghi nhận `DeliveredAtUtc`, mở khóa đếm ngược cửa sổ 7 ngày xuất HĐĐT TT78, ghi `PendingEscrow` / `PendingCod`. |
| `DeliveryAttempt3 ➔ FullReturnBoom` | Hàng quay đầu hoặc khách từ chối nhận. | Cộng `ReturnedCodOrders` cho `Customer`, tính lại `CodRiskTier`, chuyển sang quy trình **Nhập kho Hoàn QC** tại Trụ cột 3. |

### 1.3. Động Cơ Chặn Bom COD Nâng Cao (Anti-COD-Bomb Decision Engine v2)

Nâng cấp từ thuật toán cộng điểm cơ bản trong `Services/OrderCodService.cs` hiện tại lên **Mô hình Quyết định Đa tầng (Multi-Layer Gate)**:

1. **Tầng 1 — Đối khớp Blacklist & Tín hiệu chéo (`Customer + Address Fingerprint`)**:
   - Đối khớp `PhoneHash` (SHA-256) và `AddressFingerprint` (tỉnh + phường/xã + tên đường chuẩn hóa) để bắt trường hợp khách đổi SĐT nhưng giữ nguyên địa chỉ nhận hàng từng bom.
   - Tự động cập nhật **Heatmap tỷ lệ hoàn theo Tỉnh/Quận/Xã** từ dữ liệu 90 ngày gần nhất của toàn bộ gian hàng (ví dụ vùng sâu/đảo hoặc khu vực đang ngập lụt/gián đoạn ĐVVC sẽ tự động tăng trọng số rủi ro `+10..20đ`).
2. **Tầng 2 — Chính sách Cọc VietQR Động (`Dynamic Deposit Policy`)**:
   - **Đơn COD `> 500.000đ` hoặc `RiskScore 61..80`**: Hệ thống tự động sinh mã **VietQR động** (số tiền = `20% tiền cọc` hoặc `100% giá trị đơn giảm 15.000đ`, nội dung chuyển khoản chứa `OrderCode` duy nhất) và gửi thẳng qua **Zalo ZNS / SMS 2 chiều**.
   - **Đơn `IsCodBlacklisted = true` hoặc `RiskScore > 80`**: Khóa nút *Xuất kho COD*; bắt buộc `Thanh toán trước 100% VietQR` hoặc `Đặt cọc phí ship 2 chiều (50.000đ)` mới được chuyển `Confirmed`.
3. **Tầng 3 — Hàng đợi Call-Center & Auto-Cancel SLA**:
   - Màn hình **Chốt đơn & Chống Bom** sắp xếp hàng đợi theo độ ưu tiên: `PriorityScore = RiskScore * log10(OrderValue)`.
   - Tích hợp nút thao tác 1-click cho CSKH: *Gọi xác nhận (ghi log kết quả)* · *Gửi lại link VietQR* · *Đổi địa chỉ/SĐT* · *Đánh dấu Bom & Hủy*.
   - **Auto-Cancel SLA**: Sau **24 giờ** (đơn ngoài sàn) hoặc **trước giờ cắt sàn 4 giờ** (đơn sàn TMĐT) nếu khách không phản hồi ZNS/nghe máy -> Tự động chuyển `Cancelled`, nhả `SoftHold` tồn kho, ghi nhận tiết kiệm chi phí hoàn & đóng gói (`SavedByAntiBombVnd`).

### 1.4. Kết Nối ĐVVC, In Nhiệt 100×150mm & Luồng Giải Cứu Giao Thất Bại

* **Đẩy đơn & In hàng loạt**: Chọn tối ưu ĐVVC theo quy tắc (`SPX` cho Shopee, `GHN/J&T` cho nội thành nhanh, `Viettel Post` cho tuyến huyện/đảo), gọi API đặt AWB lấy mã vận đơn và sinh 1 file PDF duy nhất gom **Phiếu nhặt hàng Wave + Phiếu in nhiệt 100×150mm (có QR đơn + Mã SKU thu gọn ở góc dưới để kho không đóng nhầm)**.
* **Chống trùng lặp Webhook ĐVVC**: Mọi webhook từ GHN/GHTK/J&T/VTP/SPX được lưu bảng `CarrierWebhookEvents` với khóa duy nhất `(CarrierCode, ExternalEventId)` để tránh xử lý 2 lần (idempotent).
* **Luồng Giải cứu Giao Thất Bại (`Delivery Rescue Workflow`)**:
  - Ngay khi Webhook ĐVVC báo **Giao thất bại lần 1** (`Attempt 1`) với lý do *Thuê bao / Không nghe máy / Sai địa chỉ / Khách hẹn lại*:
    1. Tự động gửi ZNS nhắc lịch giao lần 2 kèm SĐT bưu tá phụ trách.
    2. Đẩy đơn vào Tab **"Cần giải cứu gấp"** của CSKH với đồng hồ đếm ngược 4h.
    3. Nếu thất bại **lần 2**, tự động nâng mức cảnh báo `CRITICAL` để Trưởng ca CSKH gọi trực tiếp xác nhận khung giờ hoặc chuyển hướng sang **địa chỉ nhận thay thế / bưu cục giữ hộ**, ngăn chặn kịp thời trước khi ĐVVC đóng trạng thái **lần 3 (tự động hoàn về)**.

---

## Trụ Cột 2 — Thu Mua Xuyên Biên Giới (PO), Thanh Toán Alipay/RMB & Logistics Gom Kiện (TQ → VN)

### 2.1. Quy Trình Từ Cảnh Báo Tồn Kho Đến Đơn Đặt Xưởng (`Sourcing-to-PO`)

Thay vì tạo thẳng `ShipmentBatch` thủ công như hiện tại, chuỗi thu mua vận hành qua 5 bước kiểm soát chặt:

```mermaid
flowchart TD
    S1["1. Bo quet Reorder Point hang ngay\nStockAvailable + InTransit < SafetyStock + LeadTime * Velocity"] --> S2["2. Tao Draft Purchase Order (PO)\nChon NCC Master (1688/Taobao/VN), MOQ, Tang gia bac thang"]
    S2 --> S3{"Gia tri PO\n> Han muc?"}
    S3 -->|"<= 20tr (Nhan vien Mua hang)"| S4["3. Duyet PO & Khoa ty gia CNY/VND"]
    S3 -->|"> 20tr (Chu Shop duyet)"| S3A["Gui yeu cau Chu Shop duyet PO"] --> S4
    S4 --> S5["4. Dat hang tren 1688 / Taobao / WeChat\nGhi nhan Ma don 1688 + Lich thanh toan Coc 30% / 70%"]
    S5 --> S6["5. Nhan N ma van don noi dia TQ\nQuet nhap Kho gom Dong Hung / Bang Tuong / Quang Chau"]
    S6 --> S7["6. Gom kien (Consolidation) & Dong go\nDo kg thuc vs m3 quy doi (/6000) -> Tao Lo hang (ShipmentBatch)"]
    S7 --> S8["7. Khai bao Hai quan & C/O Form E (0%)\nHoan tat thong quan -> Nhap kho VN & Phan bo Landed Cost"]
    S8 --> S9{"Chenh lech Landed Cost\nthuc vs du kien > 5%?"}
    S9 -->|"Co"| S9A["Canh bao Margin Guard & Cap nhat gia von binh quan"]
    S9 -->|"Khong"| S10["Hoan tat PO & Chot cong no NCC"]
```

* **Công thức gợi ý số lượng đặt PO thông minh (`SuggestedPoQty`)**:
  $$\text{ReorderPoint (ROP)} = \text{SafetyStock} + (\text{LeadTimeDays} \times \text{Velocity}_{30d} \times \text{CampaignMultiplier})$$
  $$\text{SuggestedPoQty} = \max\Big(\text{SupplierMOQ},\ \lceil \text{TargetCoverDays} \times \text{Velocity}_{30d} \rceil - (\text{AvailableQty} + \text{InTransitQty})\Big)$$
  Trong đó `CampaignMultiplier` tự động tăng lên `1.5x–2.5x` nếu SKU đó đang có lịch **Mega Live / KOC Campaign** trong 14 ngày tới!

### 2.2. Quản Lý Thanh Toán Alipay/RMB & Sổ Khóa Tỷ Giá (FX Lock Ledger)

Một lỗ hổng kinh điển của dân nhập hàng TQ là tính giá vốn theo tỷ giá Google (`3.550đ`), nhưng thực tế chuyển khoản qua đại lý thanh toán hộ hoặc ngân hàng là `3.620đ` + phí dịch vụ `1.5%`, làm âm thầm bốc hơi `3–4%` biên lợi nhuận.

* **Bảng `PoPaymentTranches` (Phân kỳ thanh toán PO)**:
  - Hỗ trợ 3 kiểu thanh toán: `100% Alipay Escrowed (1688)`, `Cọc 30% sản xuất OEM — 70% trước khi xuất xưởng`, `Công nợ 15 ngày (NCC lâu năm)`.
  - Mỗi giao dịch ghi rõ: `AmountCny`, `MarketSpotRate` (từ `LiveFxRateService`), `ActualBankOrBrokerRate` (tỷ giá thực trả), `PaymentChannel` (`Vietcombank TT` / `Alipay Đại lý` / `PingPong/Airwallex`), `ServiceFeeVnd`, `FxVarianceVnd = AmountCny * (ActualRate - MarketSpotRate)`.
  - Cuối kỳ, `FxVarianceVnd` hạch toán thẳng vào **Chênh lệch tỷ giá (`TK 635` lỗ tỷ giá / `TK 515` lãi tỷ giá)** và tự động cộng vào `ActualLandedCost` của lô.

### 2.3. Ánh Xạ `1 PO → N Vận Đơn Nội Địa TQ`, Gom Kiện & Tự Động Phân Bổ Landed Cost

1. **1 PO → N Kiện nội địa TQ (`CnDomesticWaybills`)**:
   - Xưởng 1688 thường chia 1 đơn lớn thành 3–5 thùng (gửi nhiều ngày bằng `SF Express`, `ZTO`, `YTO`, `Best`).
   - Hệ thống cho phép nhập nhiều `CnWaybillCode` cho 1 PO, theo dõi trạng thái từng kiện đã tới **Kho gom TQ (Đông Hưng / Bằng Tường / Quảng Châu)** hay chưa; cảnh báo ngay nếu có 1 kiện trễ > 5 ngày so với các kiện cùng PO.
2. **Đo cân nặng thực vs Thể tích quy đổi & Đóng gỗ tại Kho gom**:
   - Khi gom nhiều PO thành 1 **`ConsolidationBag` / `ShipmentBatch`**:
   - Ghi nhận: `GrossWeightKg`, `DimensionsCm (L×W×H)`, `VolumetricWeightKg = (L*W*H)/6000`, `ChargeableWeightKg = max(GrossWeightKg, VolumetricWeightKg)` (tính tiền cước quốc tế trên giá trị lớn hơn!), cộng phí đóng kiện gỗ (`WoodenCrateFeeVnd`) / quấn màng chống ẩm.
3. **Thông quan Chính ngạch (C/O Form E) & Phân bổ Landed Cost Đa SKU (`Landed Cost Allocation`)**:
   - Khi 1 lô hàng chứa **nhiều SKU khác nhau** (ví dụ hàng nặng giá rẻ như giá đỡ nhôm và hàng nhẹ giá cao như đèn màn hình LED):
   - Hỗ trợ 3 phương thức phân bổ cước quốc tế, phí hải quan, đóng gỗ, phí phát sinh xuống từng SKU:
     - **Theo Trọng lượng tính cước (`BY_CHARGEABLE_WEIGHT`)**: Chuẩn cho cước đường bộ/biển tính theo kg.
     - **Theo Thể tích (`BY_VOLUME_CBM`)**: Chuẩn cho hàng cồng kềnh tính theo m³.
     - **Theo Giá trị hàng (`BY_FOB_VALUE`)**: Chuẩn cho phí bảo hiểm hàng hóa, phí dịch vụ hải quan, chênh lệch tỷ giá.
   - **Cảnh báo Sai lệch Giá vốn (`Landed Cost Variance Alert`)**: Nếu `ActualLandedCostPerUnit` chênh lệch `> +5%` so với giá dự toán lúc tạo PO (`ForecastLandedCost`), hệ thống lập tức phát cảnh báo tới Trụ cột 4 (**Margin Guard**) để rà soát giá bán các sàn!

### 2.4. Luồng Ngoại Lệ Thu Mua (Thiếu Hàng, Vỡ Hỏng, Sai Mẫu & Tranh Chấp 1688)

| Tình huống ngoại lệ | Điểm phát hiện | Hành động nghiệp vụ chuẩn hóa |
|---|---|---|
| **Thiếu hàng tại Kho gom TQ (`Short-Ship`)** | Kho gom TQ kiểm đếm/cân nặng thấy nhẹ bất thường so với BOM xưởng. | Tạo `PoDispute` trạng thái `SHORT_SHIP`, giữ tiền thanh toán 70% còn lại (hoặc mở Refund 1 phần trên 1688 trước khi ký nhận). |
| **Vỡ/Ướt khi vận chuyển quốc tế (`Transit Damage`)** | Nhập kho VN mở kiện thấy móp méo, ướt nước. | Phân tách vào `QuarantineDefectQty`, chụp ảnh + cân đối chứng để lập `CarrierClaim` đòi **Line vận chuyển TQ–VN** đền bù (thường 100% giá trị khai báo hoặc 3–5 lần cước). |
| **Giao sai màu/phiên bản/lỗi hàng loạt (`Wrong/Defective`)** | QC đầu vào tại Kho VN phát hiện tỷ lệ lỗi `> 2%`. | Nếu hàng vẫn bán được với giá giảm (Outlet): chuyển mã sang SKU thanh lý; nếu lỗi nặng: ghi nhận `SupplierDebitNote` trừ thẳng vào lần thanh toán PO kế tiếp hoặc đòi hoàn Alipay. |

---

## Trụ Cột 3 — Vận Hành Kho & Đóng Gói Thực Chiến (WMS Cho Dropshipper)

### 3.1. Nhập Kho Kép & Kiểm Định QC 3 Hạng (Inbound Receiving & Returns Grading)

Kho VN vận hành **2 cổng nhập tách biệt** để không bao giờ trộn hàng mới với hàng hoàn kém chất lượng:

1. **Cổng Nhập Hàng Mới Từ PO/Lô (`PO Inbound Receiving`)**:
   - Kiểm đếm thực tế (`Blind Count`) đối chiếu với `Packing List` của PO.
   - Sinh bản ghi **`InventoryLot`** (`LotCode = LOT-YYMMDD-XXX`, `UnitLandedCostVnd`, `ReceivedAtUtc`, `ExpiryDateUtc` nếu là mỹ phẩm/chăm sóc cá nhân).
   - Chia làm 2 luồng tồn: `GoodQty -> Available Bin` và `InboundDamagedQty -> Khu Quarantine (Chờ claim xưởng/Line)`.
2. **Cổng Nhập Hàng Hoàn COD & RMA (`Return Inbound QC`)**:
   - **Bắt buộc quét mã vận đơn hoàn + đối chiếu Tem QR niêm phong/chống tráo** + quay/gắn link video mở hoàn (`UnboxingVideoUrl`).
   - Nếu phát hiện **tráo hàng** (ruột là gạch/hàng giả/thiếu QR xuất kho): Chặn nhập lại kho bán, chuyển sang luồng `FraudClaim` để khiếu nại sàn/ĐVVC (Shopee/TikTok yêu cầu nộp video mở hoàn trong 24–48h!).
   - Phân hạng **QC 3 Cấp (`QcGrade`)**:
     - **`Grade A` (Nguyên seal, hộp đẹp 100%)**: Tự động nhập lại `Available Bin` bán tiếp ngay.
     - **`Grade B` (Hỏng hộp carton/nhãn phụ NĐ 43, ruột tốt)**: Đẩy vào **Zone Tái đóng gói (`Repack Zone`)** -> thay hộp + in lại nhãn phụ NĐ 43 + dán tem QR mới -> xác nhận chuyển lại `Grade A`.
     - **`Grade C` (Hỏng, trầy xước, lỗi NSX)**: Chuyển vào **Kho Lỗi / Thanh lý (`Quarantine Zone`)** -> gom đủ lô đòi bồi hoàn xưởng 1688 hoặc xuất thanh lý thu hồi vốn (`Outlet`).

### 3.2. Giữ Chỗ Tồn Kho Thời Gian Thực & Định Giá Xuất Kho FIFO/FEFO

* **Công thức Tồn kho chuẩn trên bảng `InventoryBalances` (theo `WarehouseId × VariantId`)**:
  $$\text{OnHandQty} = \text{SellableQty} + \text{RepackQty} + \text{QuarantineQty}$$
  $$\text{AvailableQty} = \text{SellableQty} - \text{ReservedQty}$$
  *(Cấm tuyệt đối cho phép xác nhận xuất đơn nếu `AvailableQty < 0`, trừ khi người dùng bật cờ `AllowPreOrderBackorder` cho sản phẩm đó).*
* **FIFO / FEFO Lot Allocation**:
  - Ngành **Gia dụng / Công nghệ / Phụ kiện**: Xuất tự động theo **FIFO** (lô cũ xuất trước để giá vốn COGS phản ánh đúng lô đang bán).
  - Ngành **Chăm sóc cá nhân / Làm đẹp / Mẹ & Bé**: Bắt buộc **FEFO** (`First-Expired, First-Out`), cảnh báo chặn xuất bán các lô còn hạn sử dụng `< 90 ngày` (tránh khách bóc phốt trên sàn TMĐT).

### 3.3. Nhặt Hàng Theo Sóng (Wave Picking) & Bàn Đóng Gói Scan-to-Pack

Để xử lý 100–2.000 đơn/ngày mà không sót đơn hay đóng nhầm màu/size (nguyên nhân #1 gây 1★ và hoàn đơn):

1. **Wave Picking theo khung giờ cắt ĐVVC (`SlaCutOffTime` — 11:00 sáng & 16:00 chiều)**:
   - Hệ thống gom tất cả đơn `Confirmed` theo từng Hãng vận chuyển (`SPX`, `GHN`, `J&T`, `VTP`) thành 1 **Sóng nhặt (`PickWave`)**.
   - Xuất 1 **Bảng tổng nhặt hàng theo Kệ/Bin** (VD: `Kệ A1-02: Lấy 45 chiếc OFF-LIGHTBAR-PRO`, `Kệ B2-05: Lấy 28 chiếc TECH-QI2-3IN1`) giúp nhân viên kho đi 1 vòng thay vì đi từng đơn lẻ.
2. **Xác Thực Scan-to-Pack (Chống đóng nhầm SKU 100%)**:
   - Tại bàn đóng gói, nhân viên thao tác theo 3 bước bắt buộc:
     - **Bước 1**: Quét mã vạch **Phiếu đơn / AWB** -> màn hình hiển thị ảnh to từng SKU, màu sắc, số lượng & ghi chú đặc biệt (VD: *"Tặng kèm cáp Type-C"*).
     - **Bước 2**: Quét mã vạch **Barcode EAN / SKU** trên từng món hàng đặt vào hộp -> hệ thống đếm `ScannedQty / RequiredQty`. Nếu quét sai màu/sai SKU -> **Phát còi cảnh báo đỏ và KHÓA nút hoàn tất**.
     - **Bước 3**: Quét/gán **Tem QR Xác Thực & Bảo Hành** (`QrSealSerial`) + in **Nhãn phụ Tiếng Việt NĐ 43/111** (nếu sản phẩm chưa dán từ bước nhập kho) -> Hệ thống tự động đánh dấu `PackedLabelPrinted` và kích hoạt camera/lưu mốc timestamp video đóng gói để làm bằng chứng đối soát với Sàn nếu khách báo thiếu hàng!

### 3.4. Kiểm Kê Chu Kỳ, Điều Chuyển Liên Kho & Xả Hàng Chết (`Dead-Stock Trigger`)

* **Kiểm kê chu kỳ (`Cycle Count`)**: Cho phép tạo phiếu kiểm kê theo Kệ/Ngành hàng (nhóm A doanh thu cao kiểm hàng tuần, nhóm B hàng tháng) mà không cần đóng băng toàn kho; mọi chênh lệch `Actual - System` > 500.000đ đều phải qua **Chủ Shop** duyệt trước khi tạo `StockAdjustment`.
* **Điều chuyển liên kho (`StockTransferOrder`)**: Hỗ trợ điều chuyển nội bộ giữa **Kho HN ↔ Kho HCM ↔ Kho FBT (Fulfilled by TikTok) / Kho SBS (Shopee)**: Theo dõi trạng thái `InTransferTransit` để hàng đang trên xe tải Bắc–Nam không bị biến mất khỏi tổng tài sản kho.
* **Cảnh báo & Thanh lý Hàng chết (`Dead-Stock Liquidation > 60 Ngày`)**:
  - Tự động gắn cờ `AGING_WARNING` tại mốc **31–60 ngày** và `DEAD_STOCK` tại **> 60 ngày** có tốc độ bán `< 0.2 sp/ngày`.
  - Đề xuất 3 kịch bản giải phóng vốn tự động: (1) Ghép làm quà tặng kèm tăng AOV cho sản phẩm Winner, (2) Mở Flash Sale giảm giá về điểm hòa vốn (`BreakEvenPrice`), (3) Tăng hoa hồng Affiliate KOC lên **25–30%** để đẩy xả tồn.

---

## Trụ Cột 4 — Niêm Yết Đa Kênh, Bảo Vệ Biên Lợi Nhuận (Margin Guard) & Vận Hành KOC/Live

### 4.1. Đồng Bộ Niêm Yết Đa Kênh (`1 Master SKU → N Channel Listings`)

* Bảng **`ChannelListings`** tách riêng nội dung bán hàng khỏi danh mục vật lý `ProductVariants`:
  - Cùng 1 SKU vật lý `OFF-LIGHTBAR-PRO`, mỗi gian hàng (`StoreId`) có: `ChannelItemId`, `ChannelSkuId`, **Tiêu đề tối ưu SEO riêng cho từng sàn** (TikTok nhấn mạnh *Decor góc làm việc*, Shopee chèn từ khóa tìm kiếm *Đèn treo màn hình chống chói*), bộ ảnh/video 9:16 riêng, giá niêm yết (`ListPriceVnd`), giá bán (`SalePriceVnd`), và **Bộ đệm tồn kho (`StockBufferQty`)**.
* **Cơ chế Anti-Oversell (Chống hủy đơn vì bán hụt tồn kho)**:
  $$\text{PushableStock}_{\text{Kênh}} = \max\Big(0,\ (\text{AvailableQty} - \text{StockBufferQty}) \times \text{ChannelAllocationPct}\Big)$$
  Khi `AvailableQty <= StockBufferQty` (VD: chỉ còn 5 cái), hệ thống ưu tiên khóa tồn cho kênh có **biên lợi nhuận cao nhất** (hoặc sàn phạt hủy đơn nặng nhất) và hạ về `0` ở các kênh phụ để tránh bị **Shopee/TikTok phạt điểm sao quả tạ (`NFR - Tỷ lệ đơn không thành công`)**.

### 4.2. Động Cơ Bảo Vệ Biên Lợi Nhuận Thời Gian Thực (`Real-Time Margin Guard`)

Khác với bảng tính tĩnh khi săn nguồn, **Margin Guard** chạy tự động liên tục mỗi khi có biến động đầu vào:

* **4 Tác nhân kích hoạt tính lại toàn bộ `ChannelListings`**:
  1. Tỷ giá CNY/VND biến động `>= 1.5%` (từ `LiveFxRateService`).
  2. Biểu phí sàn 2026 thay đổi (ví dụ cập nhật phí cố định/thanh toán 6% hoặc phí PiShip/hạ tầng 3.000đ trên `SalesChannels` Master).
  3. **CPA Ads thực tế 7 ngày** (`AdsSpend_7d / DeliveredOrders_7d`) vượt ngân sách định mức.
  4. Lô hàng mới nhập về có `ActualLandedCost` cao hơn `WeightedAvgCost` cũ `> 5%`.
* **Ma trận hành động tự động 3 cấp**:
  - **Vùng Xanh (`ProjectedNetMargin >= 15%`)**: Cho phép scale ngân sách Ads / bật Voucher.
  - **Vùng Vàng (`5% <= Margin < 15%`)**: Đẩy cảnh báo `MEDIUM` vào Hộp thư Vận hành; gợi ý **tăng giá bán thêm 5–8%**, **giảm hoa hồng Affiliate KOC**, hoặc **cắt Voucher đồng tài trợ của Shop**.
  - **Vùng Đỏ (`Margin < 5%` hoặc Lỗ)**: Khóa ngay chương trình Flash Sale giá sốc đang chạy, gắn nhãn **Bẫy Đỏ (`MARGIN_BREACH`)**, đề xuất **tự động tạm dừng Ads** và ép đóng thành **Combo / Gói B2B** (ví dụ biến `OFF-TRAP-PEN` bán lẻ lỗ 3k/đơn vì phí sàn 3.000đ thành **Combo 5 chiếc / Set Văn phòng AOV 249.000đ** để đẩy biên ròng lên `>= 22%`).

### 4.3. Trình Dựng Combo & Upsell Đa Tầng (Bundle & AOV Booster)

* Cho phép chọn `2–5` SKU (kèm 1 SKU Winner + 1–2 SKU chậm luân chuyển/giá rẻ) thành **1 Mã Combo mới (`ProductType = COMBO`)**.
* Hệ thống tính tự động ngay trên UI:
  - `ComboLandedCost` = Tổng giá vốn từng SKU + Phí hộp đóng gói Combo.
  - Chia sẻ chi phí cố định **3.000đ hạ tầng + 2.000đ PiShip + cước đóng gói 2.000đ** trên 1 đơn giá trị cao thay vì 3 đơn lẻ ➔ chứng minh ngay mức **tăng biên lợi nhuận ròng +8% đến +14%**.

### 4.4. Vận Hành Seeding Mẫu, Lịch Video/Live & Đối Soát KOC Thực Tế (`True Net GMV Attribution`)

Nâng cấp toàn diện `KocAffiliatePage.jsx` và `VideoRenderStudioView.jsx` từ bảng ghi tay sang luồng vận hành khép kín:

1. **Luồng Cấp Mẫu & Kiểm soát Đốt Mẫu (`Sample Seeding Tracker`)**:
   - Tạo đơn xuất kho mẫu `0đ` từ kho thật (`SampleOut`, trừ `SellableQty`, gắn mã vận đơn AWB).
   - Đặt **Deadline trả video (VD: 7 ngày từ lúc KOC nhận hàng)**. Quá hạn 7 ngày chưa có link video -> tự động cảnh báo CSKH KOC nhắc nhở và đánh dấu nợ mẫu nếu KOC "bùng mẫu" (không gửi mẫu lần sau).
2. **Duyệt Kịch Bản & Lịch Phát Sóng (`Script Gate & Live Calendar`)**:
   - Gắn trực tiếp kịch bản Video 9:16 (từ `VideoRenderStudioView`) vào chiến dịch KOC; lưu link nháp video, lịch lên sóng / lịch Mega Live, mã **Spark Ads Code** để đẩy quảng cáo.
3. **Tính Hoa Hồng Trên Net GMV Thực Nhận (Không Trả Trên GMV Ảo)**:
   - Chốt sổ KOC cuối tháng theo công thức chuẩn:
     $$\text{NetAttributedGmv} = \sum_{\text{Orders by KOC Link/Code}} \text{DeliveredOrderValue} - \sum \text{Returned/RMA Value}$$
     $$\text{NetCreatorProfit} = \text{NetAttributedGmv} - \text{LandedCOGS} - \text{PlatformFees} - (\text{BookingFee} + \text{SampleCost} + \text{NetAffiliateComm})$$
   - **Tự động khấu trừ thuế hợp pháp 2026**:
     - Hoa hồng Affiliate: Khấu trừ **7%** (`5% GTGT + 2% TNCN` theo **NĐ 117/2025/NĐ-CP**) nếu sàn chưa khấu trừ thay.
     - Booking cố định cho cá nhân cư trú: Khấu trừ **10% TNCN** theo **TT 111/2013/TT-BTC** khi mỗi lần chi trả `>= 2.000.000đ`.
     - Xuất **Phiếu xác nhận thanh toán & khấu trừ thuế KOC** (`.pdf`) gửi qua Email/Zalo cho KOC.

---

## Trụ Cột 5 — Đối Soát Tài Chính Đa Bên, Dòng Tiền Thực & Tuân Thủ Thuế / HĐĐT TT78 (2026)

### 5.1. Đối Soát 3 Bên Tự Động (`3-Way Platform Settlement Reconciliation`)

Đây là nghiệp vụ sống còn giúp chủ shop tránh cảnh *"Báo cáo doanh thu 1 tỷ nhưng không biết sàn và ĐVVC đã trừ những gì"*:

```mermaid
flowchart LR
    A["1. Sao ke San TMDT\n(TikTok / Shopee / Lazada CSV-API)"] --> M["Bo may Doi soat 3 Ben\n(Khop theo OrderCode / TrackingCode)"]
    B["2. So Don hang OMS\n(Expected Revenue, Fee 2026, Weight)"] --> M
    C["3. Sao ke Ngan hang / Vi\n(Actual Bank Credit)"] --> M
    M --> OK["Khop 100% -> Chuyen trang thai Settled"]
    M --> ERR1["Phat hien Tru phi an / Lech % Hoa hong"]
    M --> ERR2["Phat hien Phat can nang lech (Weight Discrepancy)"]
    M --> ERR3["Don Giao OK nhung chua co tien ve (Uncredited Escrow)"]
    M --> ERR4["San hoan tien khach nhung Kho chua nhan hang"]
    ERR1 & ERR2 & ERR3 & ERR4 --> T["Tu dong mo Phieu Khieu nai San/DVVC\nKem anh Scan-to-Pack & Trong luong Master SKU"]
```

* **Các lỗi đối soát phổ biến tại Việt Nam được hệ thống tự động bắt**:
  1. **Phạt lệch cân nặng/kích thước (`Weight Discrepancy Penalty`)**: So sánh `Cân nặng ĐVVC tính cước` trên sao kê với `ChargeableWeightKg` chuẩn của `ProductVariants` (+ sai số đóng gói 10%). Nếu ĐVVC đo lố -> tự động tạo phiếu khiếu nại hoàn cước.
  2. **Trừ sai phí ngành hàng / Phí PiShip / Đồng tài trợ Voucher**: So sánh phí sàn thực trừ trên từng đơn với biểu phí đã cấu hình ở `SalesChannels` Master.
  3. **Sàn hoàn tiền (`Instant Refund`) trước khi hàng hoàn về kho**: Gắn cờ cảnh báo đỏ nếu quá 10 ngày chưa quét nhận được kiện hoàn tại Trụ cột 3 để bấm nút khiếu nại bồi hoàn sàn đúng hạn.

### 5.2. Đối Soát Tiền Thu Hộ COD & Cước ĐVVC Nội Địa

* Nhập/đồng bộ bảng kê phiên đối soát của **GHN, GHTK, J&T, SPX, Viettel Post** (chu kỳ T+1, T+3, hoặc thứ 2-4-6):
  - Khớp từng mã vận đơn AWB: `Tiền COD thu hộ` – `Cước chiều đi` – `Cước chiều hoàn` – `Phí bảo hiểm/Thu hộ COD` = `Tiền thực chuyển về Bank`.
  - Kiểm tra tự động **đơn có miễn phí ship hoàn (PiShip)** hay phải chịu cước hoàn 2 chiều (50–100% cước đi).

### 5.3. Động Cơ Sổ Ví Thực Tế & Dự Báo Dòng Tiền 30 Ngày (`Cashflow & Runway Engine`)

Hệ thống tách bạch **6 tài khoản/hũ dòng tiền** giúp chủ shop biết chính xác tiền mặt có thể rút đi nhập hàng mới:

| Mã Hũ Tài chính | Bản chất kế toán | Nguồn cập nhật tự động |
|---|---|---|
| `1. CASH_BANK` | **Tiền mặt / Ngân hàng thực sự khả dụng** (`TK 111/112`) | Phiếu thu giải ngân sàn, COD đã về bank, tiền chuyển khoản VietQR xác nhận khớp, chi PO/Ads/Lương. |
| `2. PLATFORM_ESCROW` | **Tiền Sàn TMĐT đang giữ** (`Chờ hết 7 ngày đổi trả`) | Tổng giá trị ròng các đơn sàn ở trạng thái `Delivered` chưa vào phiên `Settled`. |
| `3. CARRIER_COD_PENDING` | **Tiền ĐVVC đang giữ thu hộ COD** | Tổng COD các đơn `Delivered` ngoài sàn chưa qua phiên đối soát chuyển khoản. |
| `4. RMB_SUPPLIER_PAYABLE` | **Công nợ phải trả Xưởng 1688 / Đại lý TQ** | Phần 70% PO chưa thanh toán hoặc đơn công nợ 15 ngày (quy đổi theo tỷ giá live + biên độ 1.5%). |
| `5. KOC_COMMISSION_PAYABLE` | **Hoa hồng & Booking KOC chờ thanh toán** | Chi phí KOC đã xác nhận giao thành công nhưng chưa chi trả cuối kỳ. |
| `6. TAX_RESERVE_2026` | **Quỹ dự phòng Thuế 2026 không được tiêu nhầm** | Cộng dồn VAT phải nộp (`33311 - 1331`), Thuế TNDN/TNCN, Thuế FCT Ads nước ngoài (`5% + 5%`), và Thuế KOC đã giữ lại (`7%/10%`). |

* **Dự báo Dòng tiền 30 Ngày & Runway (`Working Capital Runway`)**:
  $$\text{NetFreeCash}_{T+k} = \text{CashBank} + \sum_{t=1}^{k} (\text{ExpectedPayouts}_t + \text{VietQrInflow}_t) - \sum_{t=1}^{k} (\text{PoDue}_t + \text{AdsBudget}_t + \text{FixedOps}_t + \text{TaxDue}_t)$$
  Cảnh báo ngay nếu `NetFreeCash` chạm âm tại bất kỳ ngày nào trong 30 ngày tới (ví dụ do đặt PO quá tay khi tiền sàn đang bị giam mùa Mega Sale 11.11 / 12.12).

### 5.4. Tự Động Hóa Vòng Đời Hóa Đơn Điện Tử TT78/NĐ 70 & Quyết Toán Thuế 2026

Mở rộng từ `Tt78HiloXmlService.cs` (hiện tại đã có chuẩn XML `PBan 2.1.0`, đọc số tiếng Việt `<TgTTTBChu>`, ký số `XAdES-BES` và cấu trúc đẩy Hilo UAT) thành **quy trình xuất & điều chỉnh tự động**:

1. **Auto-Draft & Phát hành Đúng Thời Điểm (`Delivered + ReturnWindowExpired`)**:
   - Không xuất HĐĐT ngay khi vừa tạo đơn (vì nếu khách bom COD/trả hàng trong 7 ngày sẽ phải hủy hóa đơn hàng loạt).
   - Hệ thống tự động gom/tạo hóa đơn nháp ngay khi đơn đạt **`Delivered + 7 ngày`** (hết cửa sổ đổi trả sàn) hoặc xuất **HĐĐT khởi tạo từ máy tính tiền (NĐ 70/2025)** theo bảng kê cuối ngày cho đơn bán lẻ; với đơn **B2B** có MST, bắt buộc điền đủ `<NMua>` (`Ten`, `MST`, `DChi`) trước khi ký số `XAdES-BES` và đẩy cổng Hilo.
2. **Tự động lập Hóa đơn Điều chỉnh / Thay thế `04/SS-HĐĐT` khi có Hoàn Trễ (Late RMA)**:
   - Nếu đơn hàng đã cấp mã CQT nhưng sau đó phát sinh trả hàng/giảm giá tại Trụ cột 6, hệ thống tự động sinh biên bản thỏa thuận & **XML Điều chỉnh giảm (`TChat = 2`)** tham chiếu đúng `<SHDon>` và `<KHHDon>` gốc (`1C26TYY`) để không nộp thừa VAT/TNDN.
3. **Hàng đợi Đẩy Hilo CQT & Audit Log (`EInvoiceTransmissionLogs`)**:
   - Ghi lại toàn bộ Payload, Timestamp, `CqtCode`, thông báo lỗi mạng/chứng thư số; tự động retry theo cấp số nhân (1m -> 5m -> 15m) nếu cổng CQT phản hồi timeout.
4. **Theo dõi Ngưỡng Doanh Thu Thuế 2026 Lũy Kế Năm**:
   - Thanh tiến độ cảnh báo sớm tại **85% mốc ngưỡng**: **1 tỷ/năm** (vượt ngưỡng miễn thuế Cá nhân/HKD theo NĐ 141/2026), **3 tỷ/năm** (chuyển bậc thuế suất HKD hoặc ưu đãi DN siêu nhỏ 15%), **50 tỷ/năm** (chuyển bậc TNDN 17% -> 20%).
   - Xuất **Bảng kê Thuế Quý 2026** hợp nhất (tách phần sàn TMĐT đã nộp thay 1.5% / 7% theo NĐ 117/2025 để **tránh nộp trùng thuế 2 lần**!).

---

## Trụ Cột 6 — Customer 360°, Xử Lý Đổi Trả RMA, Bảo Hành & Đòi Bồi Hoàn Xưởng 1688

### 6.1. Máy Trạng Thái RMA Hoàn Trả & Đổi Mới Toàn Trình

Thay thế 5 trạng thái đơn lẻ của `AfterSalesTicket` hiện tại bằng **quy trình RMA 9 trạng thái khép kín có đối chứng**:

```mermaid
stateDiagram-v2
    [*] --> ReturnRequested: "Khach yeu cau doi tra / San bao tra hang"
    ReturnRequested --> EvidenceReview: "Kiem tra Video mo hop + Anh tem QR + Han bao hanh"
    
    EvidenceReview --> Approved: "Hop le (Loi NSX / Giao nham / Trong 7 ngay)"
    EvidenceReview --> DisputedToPlatform: "Phat hien trao hang / Video gia / Het han -> Khieu nai San"
    
    DisputedToPlatform --> ReturnInTransit: "San xu thua -> Cho nhan hang"
    DisputedToPlatform --> ClosedRejected: "San xu thang -> Giu tien doanh thu"
    
    Approved --> ReturnInTransit: "Tao ma van don hoan 2 chieu / Khach gui lai"
    ReturnInTransit --> WarehouseQC: "Kho nhan hang & Quet Video mo hoan QC"
    
    WarehouseQC --> RefundedOrExchanged: "Hoan tien / Xuat don doi moi 0d (Replacement)"
    RefundedOrExchanged --> CarrierClaim: "Neu vo hong do DVVC -> Doi boi thuong DVVC"
    RefundedOrExchanged --> SupplierChargeback: "Neu loi NSX -> Cong vao Debit Note doi xuong 1688"
    
    CarrierClaim --> [*]
    SupplierChargeback --> [*]
    ClosedRejected --> [*]
```

### 6.2. Cổng Tra Cứu Bảo Hành Nội Tại `/verify` & Xuất Đơn Đổi Mới 0đ

* **Cô lập tuyệt đối & Tự trị**: Thay vì trỏ link QR ra hệ thống ngoài, `DropshipOpsVN` tự cung cấp màn hình công khai nội tại **`/verify?code=...`** cho người mua cuối quét QR trên **Nhãn phụ NĐ 43 / Tem bảo hành** để:
  1. Xác thực sản phẩm chính hãng của Shop + ngày xuất kho + lô nhập khẩu C/O Form E.
  2. Xem HDSD Tiếng Việt & Video hướng dẫn lắp đặt 30 giây (giảm 30–40% đơn trả hàng do khách "không biết cách dùng").
  3. Bấm **Kích hoạt bảo hành điện tử 12 tháng** bằng SĐT -> tự động liên kết về hồ sơ `Customers` Master và tạo ticket RMA nhanh nếu gặp lỗi kỹ thuật.
* **Đơn Đổi Mới 0đ (`ReplacementOrder`)**: Khi RMA duyệt đổi 1–1, hệ thống tạo đơn `OrderType = REPLACEMENT` (giá thu 0đ, tự động trừ tồn `SellableQty`, tính chi phí ship 2 chiều vào `SkuDefectCost` để P&L chính xác).

### 6.3. Vòng Lặp Phản Hồi Chất Lượng Về Điểm Nhà Cung Cấp (`Closed-Loop Supplier Scorecard`)

* Mỗi khi một phiếu RMA kết thúc ở `SupplierChargeback` hoặc một kiện nhập kho PO bị ghi nhận lỗi tại `WarehouseQC`:
  - Tự động tính lại chỉ số **`DefectRatePct`** của cả `ProductVariant` và `Supplier` Master trên cửa sổ trượt 60 ngày:
    $$\text{SupplierDefectRate\%} = \frac{\text{InboundDamagedQty} + \text{RmaNsxDefectQty}}{\max(1,\ \text{TotalReceivedQty})} \times 100$$
  - **Quy tắc tự động (Auto-Governance)**:
    - `DefectRatePct > 2%`: Ghi cảnh báo khi nhân viên Mua hàng tạo PO mới cho xưởng này (*"Yêu cầu kiểm 100% tại kho gom TQ"*).
    - `DefectRatePct > 3%` (hoặc 2 lô liên tiếp lỗi cao): Tự động chuyển trạng thái `Supplier.Status = WATCH` (trên 5% chuyển `BLACKLISTED`), khóa tạo PO mới nếu không có sự phê duyệt vượt cấp của `Chủ Shop`, và tạo sẵn **Phiếu Đòi Bù Hàng / Khấu Trừ Công Nợ (`SupplierDebitNote`)** bằng tiếng Trung + ảnh lỗi thực tế để gửi qua WeChat/1688 cho xưởng!

### 6.4. Chuỗi Chăm Sóc Khách Hàng Tự Động Sau Giao (`Post-Delivery ZNS CRM`)

* **T+0 (Ngay khi `Delivered`)**: Gửi ZNS xác nhận giao thành công + Link `/verify` xem Video HDSD + Kích hoạt bảo hành điện tử.
* **T+3 ngày**: Tin nhắn hỏi thăm trải nghiệm, tặng voucher đơn kế tiếp và mời đánh giá 5★ (đồng thời bắt sớm khách chưa hài lòng để CSKH xử lý riêng, tránh bị đánh giá 1★ công khai trên sàn).
* **T+21/30 ngày (cho SKU tiêu hao như lõi lọc, tinh dầu, bàn chải thú cưng)**: Gửi ZNS nhắc mua lại kèm ưu đãi **VietQR giảm 10k**.
* **Tự động nâng hạng `GREEN_VIP` / B2B**: Khách có `>= 3` đơn `Delivered`, `0` lần bom COD, tổng chi tiêu `>= 2 triệu` được nâng hạng `GREEN_VIP` (`RiskScore` mặc định giảm `-20đ`, ưu tiên xuất kho nhanh).

---

## Trụ Cột 7 — Public SaaS Multi-User Workspace, RBAC, Động Cơ Tự Động Hóa & Cảnh Báo Vận Hành

### 7.1. Onboarding Wizard 3 Phút Cho Public User & Nguyên Tắc Cô Lập 1 Chiều Tuyệt Đối

Khi người dùng mới truy cập `https://dropshipopsvn.onrender.com`:
1. **Không ép đăng ký để dùng thử (`Instant Sandbox`)**, nhưng cung cấp sẵn nút **"Khởi tạo Workspace Riêng (3 phút)"** dẫn vào **4 bước Onboarding Wizard**:
   - **Bước 1 — Mô hình & Pháp nhân 2026**: Chọn `Cá nhân bán lẻ (< 1 tỷ)` / `Hộ kinh doanh (1–3 tỷ hoặc 3–50 tỷ)` / `Công ty TNHH/CP (15% / 17% / 20%)` -> Khóa ngay bộ quy tắc thuế & tài khoản kế toán mặc định (`TT 88` vs `TT 133/200`).
   - **Bước 2 — Hồ sơ Hóa đơn & Nhãn phụ NĐ 43**: Nhập Tên đơn vị, MST, Địa chỉ, mẫu Ký hiệu HĐĐT (`1C26TYY`) -> tự động áp cho toàn bộ tem nhãn phụ và XML TT78/Hilo sau này.
   - **Bước 3 — Gian hàng & Kho đầu tiên**: Chọn kênh bán (`TikTok Shop`, `Shopee`, `Lazada`, `FB/Zalo`), chọn kho xuất mặc định (`HN` / `HCM`), chọn ĐVVC ưa thích (`SPX`, `GHN`, `J&T`, `VTP`).
   - **Bước 4 — Bộ SKU Khởi nghiệp**: Import file CSV của shop hoặc chọn nhanh 1 trong 3 gói mẫu có sẵn từ 120 SKU Winner (`Desk Setup`, `Gia dụng Thông minh`, `Phụ kiện Chăm sóc Cá nhân`) -> Vào vận hành ngay!
2. **Bảo mật & Cô lập 1 chiều tuyệt đối (Zero Boundary Leak)**:
   - Public SaaS tự trị 100% (`PublicWorkspaces`, `PublicUsers`, JWT/Session riêng của `DropshipOpsVN`).
   - Tuyệt đối **0 liên kết, 0 chuyển hướng, 0 gọi API** ra bất kỳ hệ thống nội bộ nào. Mọi chức năng xác thực QR (`/verify`), đẩy thử Hilo UAT (qua proxy whitelist an toàn), hay kế toán/kho vận đều thực thi khép kín bên trong `DropshipOpsVN`.

### 7.2. Phân Quyền Nhóm Theo Shop (`Workspace RBAC`) & Hạn Mức Phê Duyệt

| Vai trò trong Workspace | Phân hệ được phép xem/sửa | Giới hạn & Hạn mức Phê duyệt (Approval Guard) | Dữ liệu nhạy cảm được bảo vệ |
|---|---|---|---|
| **1. `OWNER` (Chủ Shop)** | Toàn quyền 100% + Cài đặt Workspace & Pháp nhân | Duyệt PO `> 20 triệu`, duyệt điều chỉnh kho `> 500k`, duyệt xuất XML TT78 hàng loạt, mở khóa Blacklist COD. | Xem đầy đủ Giá vốn xưởng, Biên ròng thực, Dòng tiền Bank. |
| **2. `SOURCING` (Mua hàng TQ)** | Săn nguồn, NCC Master, PO, Lô TQ–VN, Khiếu nại 1688 | Tạo & chốt PO tối đa `<= 20 triệu/PO`; không tự sửa tỷ giá khóa lệnh đã chốt thanh toán. | Không được xóa dữ liệu thanh toán/sổ bank. |
| **3. `WAREHOUSE` (Kho & Đóng gói)** | Nhập kho PO/Hoàn, QC A/B/C, Wave Picking, Scan-to-Pack, In tem 100×150mm & NĐ 43 | Chỉ xem **Số lượng tồn & Giá niêm yết**; điều chỉnh kiểm kê `> 500k` phải gửi `Chủ Shop` duyệt. | **Ẩn hoàn toàn Giá vốn nhập 1688 & P&L Lãi Ròng** (tùy chọn bật/tắt theo chủ shop). |
| **4. `CSKH` (Chốt đơn & Hậu mãi)** | Đơn hàng, Chống Bom COD, Giải cứu giao hỏng, RMA, CRM ZNS | Được gửi ZNS, đổi VietQR, tạo RMA đổi mới `<= 300k`; **KHÔNG được tự gỡ cờ `IsCodBlacklisted`** hoặc tự xuất kho đơn `RiskScore > 80`. | Ẩn số dư Bank & Báo cáo Thuế. |
| **5. `ACCOUNTANT` (Kế toán & Đối soát)** | Đối soát 3 bên (Sàn/COD), Dòng tiền, HĐĐT TT78/Hilo, Thuế 2026, Sổ kế toán, 8 Báo cáo BI | Quyền **Ký số XML TT78**, phát hành `04/SS-HĐĐT`, xác nhận đã thu tiền Bank & duyệt chi trả KOC. | Không được tự thay đổi tồn kho vật lý mà không có phiếu kiểm kê. |
| **6. `MARKETING_KOC` (Content & KOC)** | Studio Video 9:16, Niêm yết giá/Combo, Chiến dịch & Hồ sơ KOC, Báo cáo ROAS/CIR | Tạo chiến dịch KOC và yêu cầu xuất mẫu (`<= 3 mẫu/KOC`); Booking `>= 2 triệu` cần duyệt ngân sách. | Chỉ xem ROAS, CIR và Margin ngưỡng an toàn, ẩn hợp đồng độc quyền NCC. |

* **Nhật ký kiểm toán bất biến (`AuditLogs`)**: Mọi thao tác nhạy cảm (gỡ Blacklist COD, sửa giá vốn PO đã khóa, điều chỉnh giảm tồn kho, hủy/điều chỉnh HĐĐT, tạm dừng Ads từ Margin Guard) đều ghi lại `UserId`, `Role`, `Action`, `BeforeJson`, `AfterJson`, `IpAddress`, `TimestampUtc` — không cho phép xóa/sửa.

### 7.3. Động Cơ Quy Tắc Tự Động (`Automation Rules Engine`) & Hộp Thư Cảnh Báo Vận Hành

Nâng cấp bảng `DropshipWorkflows` hiện tại từ mô phỏng thủ công thành **Động cơ Quy tắc Sự kiện (`Trigger → Condition → Action`)** chạy qua `BackgroundService` (hàng đợi bất đồng bộ + bộ quét SLA mỗi 15 phút):

| Mã Rule Mẫu | Sự kiện kích hoạt (`Trigger`) | Điều kiện kiểm tra (`Condition`) | Chuỗi hành động tự động (`Action`) |
|---|---|---|---|
| `AUTO-COD-01` | `OnOrderCreated` | `PaymentMethod == COD` AND (`RiskScore > 60` OR `Total > 500k`) | Chuyển `HoldConfirmDepositWait`, sinh link cọc 20% VietQR, gửi ZNS theo template `VIETQR_INCENTIVE`, đẩy vào hàng đợi CSKH. |
| `AUTO-RESCUE-02` | `OnCarrierWebhookReceived` | `Attempt == 1 or 2` AND `Status == DELIVERY_FAILED` | Gửi ZNS hẹn lịch giao lại cho khách + tạo cảnh báo `HIGH` trong tab Giải cứu đơn của CSKH (SLA 4h). |
| `AUTO-STOCK-03` | `CronDaily_0800` | `DaysOfSupply < LeadTimeDays + 7` | Tự động sinh `DraftPO` theo `SuggestedPoQty` với NCC chính + đẩy thông báo duyệt PO cho `SOURCING`/`OWNER`. |
| `AUTO-MARGIN-04` | `OnFxOrFeeOrLandedChanged` | `ProjectedNetMarginPct < 5%` | Tự động gắn cờ `MARGIN_BREACH`, tạm dừng khuyến mãi giá sàn, đẩy cảnh báo `CRITICAL` kèm gợi ý Combo. |
| `AUTO-SUPP-05` | `OnRmaQcCompleted` | `SupplierDefectRate60d > 3.0%` | Hạ bậc `Suppliers.Status = WATCH`, gắn cảnh báo khi lên PO mới và khởi tạo nháp `SupplierDebitNote`. |
| `AUTO-TT78-06` | `CronHourly_InvoiceCheck` | `Order.Status == Delivered` AND `Now >= DeliveredAt + 7d` AND `HasActiveRma == false` | Tự động sinh bản nháp XML TT78 `PBan 2.1.0`, ký số `XAdES-BES` (nếu bật auto-issue cho B2C) và đẩy hàng đợi Hilo CQT. |

* **Hộp Thư Cảnh Báo Vận Hành (`Operational Exception Inbox`)**: Tập trung toàn bộ lỗi vận hành cần người xử lý ngay trên góc Topbar (có badge số đếm đỏ), phân 3 mức `CRITICAL` / `HIGH` / `MEDIUM` (đơn sắp hết hạn SLA bàn giao sàn trong 3h, SKU sắp đứt hàng `< 7 ngày`, đơn giao thất bại lần 2, chênh lệch đối soát sàn/cân nặng ĐVVC, lỗi đẩy XML CQT, biên lợi nhuận âm). Bấm vào từng cảnh báo sẽ mở thẳng **Detail Drawer** với nút xử lý tại chỗ!

---

## Trụ Cột 8 — Bản Đồ Màn Hình Toàn Trình, Mô Hình Dữ Liệu Mở Rộng & Lộ Trình Wave 3–5

### 8.1. Cây Điều Hướng React SPA Hợp Nhất (`1440×900`, Zero Clutter)

Topbar giữ gọn **6 nhóm lớn** (không tràn ngang ở `1440×900`), sub-bar luôn cố định **3 nút Xuất Nhanh (`Xuất Excel .xlsx`, `In / Tải PDF`, `XML TT78 / Hilo`)** + **Badge Hộp thư Cảnh báo (`Exception Inbox`)**:

```text
DropshipOpsVN Public Workspace
├── 1. Điều hành & Cảnh báo (Control Tower)
│   ├── Bản đồ Luồng Vận hành & KPI Thời gian thực
│   ├── Hộp thư Cảnh báo Vận hành (Exception Inbox)
│   └── Cổng Tra cứu Bảo hành & Tem QR Nội tại (/verify)
├── 2. Nguồn hàng, Giá & Niêm yết (Merchandising)
│   ├── Săn nguồn Đa nguồn (1688 / Taobao / Douyin / Kho VN) & Quét Live
│   ├── Đồng bộ Niêm yết Đa kênh & Margin Guard (Cảnh báo Biên thực)
│   ├── Trình dựng Combo & Chiến lược Phá vỡ Bẫy Đỏ
│   └── Studio Video 9:16 & Vận hành KOC (Mẫu -> Duyệt -> Net GMV -> Thuế 7%/10%)
├── 3. Thu mua & Kho vận TQ–VN (Supply Chain & WMS)
│   ├── Đề xuất Đặt hàng (ROP) & Quản lý PO Xưởng + Khóa tỷ giá RMB
│   ├── Gom kiện TQ–VN, Tờ khai C/O Form E & Phân bổ Landed Cost
│   ├── Nhập kho PO & Kiểm định Hoàn QC 3 Hạng (Grade A/B/C)
│   └── Nhặt hàng Wave Picking, Bàn Scan-to-Pack & Kiểm kê / Điều chuyển / Xả tồn >60d
├── 4. Đơn hàng & CSKH Sau bán (OMS & RMA)
│   ├── Xử lý Đơn Đa dòng (Tách/Gộp đơn) & Hàng đợi Chống Bom COD / ZNS VietQR
│   ├── Bàn giao ĐVVC, In Tem nhiệt 100×150mm & Giải cứu Giao hỏng Lần 1–2
│   └── Trung tâm RMA Đổi trả 2 Chiều, Bảo hành & Đòi Bồi hoàn Xưởng 1688
├── 5. Tài chính, Đối soát & Thuế 2026 (Finance & BI)
│   ├── Đối soát 3 Bên (Sàn TMĐT / COD ĐVVC / Ngân hàng) & Khiếu nại Cân nặng
│   ├── Dòng tiền Thực (6 Hũ Tiền) & Dự báo Working Capital Runway 30 Ngày
│   ├── Sổ Hóa đơn Điện tử TT78 / Hilo (Tự động + 04/SS Điều chỉnh) & Thuế 2026
│   └── Bộ 8 Báo cáo Quản trị BI (P&L, SKU Matrix, Aging, Hoàn COD, Cashflow, KOC ROI, Thuế, SLA)
└── 6. Danh mục Master (10), Tự động hóa & Cài đặt SaaS
    ├── 10 Màn hình Master Data Chuẩn hóa (SKU, Ngành, NCC, Kho/ĐVVC, Kênh, KH/Blacklist, KOC, Bảng giá, Thuế/FX, SLA)
    ├── Động cơ Quy tắc Tự động (If-Then Rules Builder & Nhật ký Chạy)
    └── Onboarding Wizard, Thành viên Nhóm (RBAC & Hạn mức) & Nhật ký Audit
```

### 8.2. Kiến Trúc Dữ Liệu Mở Rộng (Entity Relationship Diagram — Wave 1–5)

```mermaid
erDiagram
    PublicWorkspace ||--o{ WorkspaceMember : "has_members"
    PublicWorkspace ||--o{ Product : "owns"
    PublicWorkspace ||--o{ DropshipOrder : "processes"

    Category ||--o{ Product : "classifies"
    Product ||--o{ ProductVariant : "has_variants"
    ProductVariant ||--o{ ProductSupplierLink : "sourced_from"
    Supplier ||--o{ ProductSupplierLink : "supplies"

    ProductVariant ||--o{ ChannelListing : "listed_on"
    Store ||--o{ ChannelListing : "publishes"
    SalesChannel ||--o{ Store : "hosts"

    Supplier ||--o{ PurchaseOrder : "receives"
    Warehouse ||--o{ PurchaseOrder : "targets"
    PurchaseOrder ||--o{ PurchaseOrderLine : "contains"
    PurchaseOrder ||--o{ PoPaymentTranche : "paid_by"
    PurchaseOrder ||--o{ CnDomesticWaybill : "ships_via_cn"
    ShipmentBatch ||--o{ PurchaseOrder : "consolidates"
    ShipmentBatch ||--o{ InventoryLot : "creates_lots"

    Warehouse ||--o{ InventoryBalance : "stores"
    ProductVariant ||--o{ InventoryBalance : "tracked_in"
    InventoryBalance ||--o{ InventoryLot : "fifo_fefo_lots"

    Customer ||--o{ DropshipOrder : "places"
    Store ||--o{ DropshipOrder : "receives"
    DropshipOrder ||--o{ DropshipOrderLine : "contains"
    DropshipOrderLine ||--o{ OrderItemComponent : "explodes_combo"
    DropshipOrder ||--o{ FulfillmentShipment : "splits_into"
    FulfillmentShipment }o--|| ShippingLine : "carried_by"
    FulfillmentShipment ||--o{ CarrierWebhookEvent : "updates_via"

    DropshipOrder ||--o{ RmaReturnTicket : "triggers"
    RmaReturnTicket ||--o| SupplierDebitNote : "charges_back"
    RmaReturnTicket ||--o| CarrierClaim : "claims_freight"

    KocCreator ||--o{ KocCampaign : "runs"
    KocCampaign ||--o{ KocSampleDispatch : "ships_samples"

    Store ||--o{ PlatformSettlementBatch : "settles"
    PlatformSettlementBatch ||--o{ ReconciliationDiscrepancy : "flags"
    DropshipOrder ||--o{ EInvoiceDocument : "bills_tt78"
    AutomationRule ||--o{ OperationalAlert : "emits"
```

### 8.3. Lộ Trình Triển Khai Kỹ Thuật Chi Tiết (Waves 3–5 Sau Wave 1–2)

*(Tiếp nối trực tiếp Wave 1 — Cô lập 1 chiều & 10 Master Data và Wave 2 — 8 Báo cáo BI & PdfSharpCore đã vạch ở bản v1).*

#### Wave 3: Động Cơ Tác Nghiệp Lõi (Deep OMS, PO & Consolidation, WMS Thực Chiến, RMA & Chargeback)

* **Phạm vi DB & Entities mới (`Models/Wave3OperationsEntities.cs`)**:
  - **OMS**: `DropshipOrderLine`, `OrderItemComponent`, `FulfillmentShipment`, `PickWave`, `PickWaveOrder`, `CarrierWebhookEvent`, `OrderRescueTask`. Bổ sung trường trên `DropshipOrder`: `StoreId`, `CustomerId`, `MergedIntoOrderId`, `ParentSplitOrderId`, `OrderStatus15` (15 trạng thái chuẩn), `DeliveredAtUtc`, `ReturnWindowEndsAtUtc`, `VietQrDepositAmountVnd`, `VietQrPaidAtUtc`.
  - **PO & Consolidation**: `PurchaseOrder`, `PurchaseOrderLine`, `PoPaymentTranche`, `CnDomesticWaybill`, `ConsolidationBag`, `PoDispute`, `SupplierDebitNote`.
  - **WMS**: `WarehouseBin`, `InventoryBalance`, `InventoryLot` (FIFO/FEFO), `ReceivingReceipt` (PNK PO & PNK Hoàn QC `Grade A/B/C`), `ScanToPackSession` (kèm `QrSealSerial`, `PackingEvidenceUrl`), `CycleCountTicket`, `StockTransferOrder`.
  - **RMA**: `RmaReturnTicket` (9 trạng thái), `WarrantyRegistration`, `CarrierClaim`.
* **API Endpoints mới**:
  - `POST /api/v1/orders/{id}/split` · `POST /api/v1/orders/merge` · `POST /api/v1/orders/{id}/vietqr-deposit` · `POST /api/v1/orders/{id}/rescue`
  - `POST /api/v1/webhooks/carriers/{carrierCode}` (chống trùng theo `ExternalEventId`)
  - `GET/POST /api/v1/procurement/reorder-suggestions` · `CRUD /api/v1/procurement/purchase-orders` · `POST .../payments` · `POST .../cn-waybills` · `POST .../consolidate-to-batch`
  - `POST /api/v1/wms/receiving/po` · `POST /api/v1/wms/receiving/return-qc` · `POST /api/v1/wms/waves` · `POST /api/v1/wms/scan-to-pack/verify` · `GET /api/v1/wms/waves/{id}/labels-100x150.pdf`
  - `CRUD /api/v1/rma/tickets` · `POST /api/v1/rma/tickets/{id}/qc-grade` · `POST /api/v1/rma/tickets/{id}/chargeback-supplier` · `GET /api/v1/public/verify`
* **React SPA Pages/Views mới**:
  - `OmsWorkspacePage.jsx` (Tab Đa dòng + Tách/Gộp đơn + Hàng đợi Chống bom & Giải cứu Giao hỏng lần 1–2)
  - `ProcurementPoPage.jsx` (Gợi ý ROP + Lập PO + Khóa tỷ giá + Vận đơn nội địa TQ + Gom kiện & Phân bổ Landed Cost)
  - `WmsFulfillmentPage.jsx` (Nhập kho kép PO/Hoàn QC A-B-C + Wave Picking + Bàn Scan-to-Pack + Kiểm kê & Xả hàng > 60d)
  - `RmaWarrantyPage.jsx` + `PublicVerifyPage.jsx` (route `/verify` nội tại 100%)

#### Wave 4: Tài Chính Đa Bên, Margin Guard, Niêm Yết Đa Kênh & KOC Thực Nhận

* **Phạm vi DB & Entities mới (`Models/Wave4FinanceMerchandisingEntities.cs`)**:
  - `ChannelListing`, `MarginGuardEvent`, `PlatformSettlementBatch`, `PlatformSettlementLine`, `CarrierRemittanceBatch`, `ReconciliationDiscrepancy`, `CashflowWalletLedger`, `EInvoiceDocument` (lưu lịch sử XML gốc + `04/SS-HĐĐT` điều chỉnh/thay thế), `EInvoiceTransmissionLog`, `KocSampleDispatch`, `KocAttributionOrder`.
* **API Endpoints mới**:
  - `CRUD /api/v1/merchandising/listings` · `POST /api/v1/merchandising/listings/sync-stock` · `GET /api/v1/merchandising/margin-guard` · `POST /api/v1/merchandising/margin-guard/{id}/apply-action`
  - `POST /api/v1/reconcile/platform/import` · `POST /api/v1/reconcile/carrier/import` · `GET /api/v1/reconcile/discrepancies` · `POST /api/v1/reconcile/discrepancies/{id}/dispute`
  - `GET /api/v1/finance/wallets` · `GET /api/v1/finance/cashflow-forecast?days=30` · `POST /api/v1/einvoices/auto-run` · `POST /api/v1/einvoices/{id}/issue-adjustment-04ss` · `GET /api/v1/export/einvoices/quarterly-tax-2026.xlsx`
  - `POST /api/v1/koc/{id}/dispatch-sample` · `POST /api/v1/koc/{id}/reconcile-net-gmv`
* **Background Services (`HostedService`)**:
  - `MarginGuardEvaluatorWorker`: Chạy khi có biến động FX/Fee/Landed Cost hoặc theo chu kỳ 30 phút.
  - `Tt78AutoIssueWorker`: Quét đơn qua cửa sổ `Delivered + 7d` để tạo nháp/đẩy Hilo & retry hàng đợi lỗi.
* **React SPA Pages/Views mới**:
  - `ChannelListingsMarginPage.jsx` (Bảng đồng bộ đa sàn + Bảng cảnh báo Margin Guard Vàng/Đỏ + Quick-Convert Combo)
  - `ReconciliationCashflowPage.jsx` (Import sao kê Sàn/ĐVVC + Khớp 3 bên + 6 Hũ Tiền & Biểu đồ Runway 30 ngày)
  - `EInvoiceRegisterPage.jsx` (Vòng đời HĐĐT TT78, hàng đợi Hilo CQT, phát hành `04/SS` tự động, Bảng kê Thuế Quý 2026)

#### Wave 5: Public SaaS Multi-User, RBAC, Automation Rules Engine & Exception Inbox

* **Phạm vi DB & Entities mới (`Models/Wave5SaasGovernanceEntities.cs`)**:
  - `PublicWorkspace`, `PublicUser`, `WorkspaceMember` (6 roles chuẩn + `ApprovalLimitVnd` + `HideCostFlag`), `WorkspaceInvitation`, `AutomationRule` (`TriggerType`, `ConditionJson`, `ActionJson`, `IsEnabled`), `AutomationExecutionLog`, `OperationalAlert` (`Exception Inbox` phân 3 cấp `CRITICAL/HIGH/MEDIUM`), `AuditLog` (bất biến).
* **API Endpoints mới**:
  - `POST /api/v1/public-auth/register-workspace` · `POST /api/v1/public-auth/login` · `POST /api/v1/onboarding/complete`
  - `CRUD /api/v1/workspace/members` · `GET /api/v1/workspace/audit-logs`
  - `CRUD /api/v1/automation/rules` · `POST /api/v1/automation/rules/{id}/toggle` · `GET /api/v1/alerts/inbox` · `POST /api/v1/alerts/{id}/resolve`
* **Background Services (`HostedService`)**:
  - `SlaAndRuleScannerWorker`: Quét mỗi 15 phút kiểm tra SLA đơn chờ xác nhận, đơn giao hỏng lần 1–2, tồn kho `< 7 ngày`, hạn trả video KOC, đẩy vào `OperationalAlert` và chạy `AutomationRule`.
* **Kiểm định cuối cùng bắt buộc cho toàn bộ Wave 3–5**:
  1. Tách dữ liệu theo `WorkspaceId` trên 100% truy vấn EF Core (Global Query Filter) — đảm bảo Workspace A không bao giờ đọc được dữ liệu Workspace B hoặc Sandbox.
  2. Mọi PDF sinh qua **`PdfSharpCore`** thuần managed (khớp giới hạn RAM `DOTNET_GCHeapHardLimit=0x10000000` trên Render Free 512MB), hỗ trợ tiếng Việt `DejaVu Sans`, xuất được cả **Tem nhiệt 100×150mm** và **Nhãn phụ NĐ 43** hàng loạt không OOM.
  3. Chạy đầy đủ cổng kiểm định 5 bước (`npm run build` sạch assets cũ, `dotnet build -c Release -p:LangVersion=12.0`, `dotnet test` 100% pass gồm test cô lập 1 chiều, kiểm tra LIVE binary `PK`/`%PDF-`/`<HDon` và Headless Chrome `1440×900` 0 lỗi).
