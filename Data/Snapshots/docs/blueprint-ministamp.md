# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN (ENTERPRISE BLUEPRINT) — MINISTAMP

> **Phạm vi**: Tem QR Chống giả đa lớp, Đóng gói Truy xuất 3 cấp, Kích hoạt Bảo hành Điện tử, Hậu mãi RMA & Kiểm soát Gian lận Lấn vùng GPS  
> **Kiến trúc mục tiêu**: 100% Pure React SPA (`clientapp/` — Vite + React) + .NET 8 Web API + PostgreSQL/SQLite (tối ưu Render Free 512MB)  
> **Đối chiếu dự án nguồn**: `2019.6.InBrandCloud` (V40) & hệ sinh thái kết nối (`MiniSSO`, `MiniPIM`, `MiniWMS`, `MiniShowroom`, `MiniService`, `QinvoiceLite`)

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN NGHIỆP VỤ (AS-IS AUDIT)

### 1.1. Kiểm kê Khối lượng Thực tế trong Mã nguồn `MiniStamp`

Dữ liệu kiểm đếm trực tiếp từ mã nguồn thực tế của `MiniStamp`:

| Thành phần kỹ thuật | Số lượng thực tế | Chi tiết ghi nhận trong mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`DbSet<T>`)** | **181** | Khai báo trong `Data/AppDbContext.cs` (87 DbSets) + 12 tệp `Data/*DbExtensions.cs` (94 DbSets bổ sung), ánh xạ tới 13 tệp mô hình trong `Models/`. Trong đó có **80** bảng Master/Cấu hình và **30** bảng Snapshot Báo cáo (`Rpt*`, `DvpRpt*`). |
| **API Routes / Actions** | **1.515** | **1.489** action `[HttpGet/Post/Put/Delete]` trải khắp `Controllers/` (Wave 1–13 & TurboB Wave 1–11) + **26** Minimal API (`Program.cs` & `Endpoints/MasterCatalogEndpoints.cs`). |
| **Màn hình React SPA (`clientapp/src/`)** | **57** | **9** trang chuyên biệt (`DashboardPage`, `StampBatchesPage`, `InventoryInPage`, `InventoryOutPage`, `DealerDistributionPage`, `VerifyActivationPage`, `MediaLibraryPage`, `LicenseTemplatesPage`, `ReportsHubPage`) + **48** màn hình danh mục cấu hình trong `catalogRegistry.js` render qua `GenericModulePage.jsx` (cộng thêm `1` cổng đăng nhập trong `App.jsx` và `25` tab con trong `ReportsHubPage.jsx`). |
| **Cổng Công khai & Nợ Kỹ thuật Legacy** | **506 tệp** | **1** cổng Razor công khai `/Verify` (`Views/Verify/Index.cshtml`) + **290** file `.cshtml` cũ khác nằm trong `Views/` + **214** file HTML tĩnh trong `wwwroot/screens/` (`index.html` + `213` màn hình chạy bằng `screen-runtime.js` gắn trực tiếp từ thanh header của `App.jsx` qua liên kết `213 Screens`). |
| **Tích hợp Liên ứng dụng hiện có** | **4 điểm** | `GET /api/warranty?vin=...` (cho `MiniService`), `POST /api/ext/vehicle-stamp` (cho `MiniShowroom`), `POST /api/ext/wh-batch` (cho `MiniWMS`), `POST /api/v1/products/import-pim` (kéo danh mục từ `MiniPIM`). |

---

### 1.2. Điểm Trưởng thành Nghiệp vụ Tổng thể: **3.8 / 10**

| Trục Đánh giá Nghiệp vụ | Điểm (/10) | Hiện trạng Cốt lõi Ghi nhận |
|---|---:|---|
| **1. Thuần React SPA & Kiến trúc UI** | **3.5** | Còn tồn tại **214 file HTML tĩnh** (`wwwroot/screens/`) được trỏ link trực tiếp từ Topbar React và **291 file `.cshtml`** (bao gồm cổng công khai `/Verify`). |
| **2. Lõi Chống giả QR, PIN & Định vị GPS** | **2.5** | **Tách đôi thành 2 hệ bảng rời rạc** (`Stamp` vs `InvInventoryVerifiedID`). Kích hoạt bảo hành **không kiểm tra mã PIN phủ cào**, cảnh báo giả chỉ đếm `ScanCount > 20`, kiểm tra lấn vùng chỉ so chuỗi `Contains`. |
| **3. Chuỗi Cung ứng Tem — Kho — Đại lý** | **4.0** | Có phiếu nhập/xuất đa dòng nhưng `ApproveInventoryInAsync` không cộng tồn kho `InvInventoryBalance`, thiếu đóng gói **3 cấp Carton → Box → ID**, thiếu điều chuyển kho nội bộ, duyệt `OrdOrderSR` không sinh lệnh sản xuất tem. |
| **4. Đầy đủ Màn hình Master Data 1:1** | **3.5** | Chỉ đưa **48/80** bảng Master/Cấu hình lên React; **23/48** màn hình khai báo `cols: 0` (tự cắt 8 key JSON đầu tiên); **27** bảng Master có trong DB nhưng hoàn toàn **mất hút trên giao diện**; các Master lớn như `Mst_Product` (68 cột) và `Mst_Customer` (76 cột) bị cắt cụt còn 9 cột. |
| **5. Bảo hành Điện tử, Hậu mãi & RMA** | **2.0** | Chỉ dừng ở ghi nhận ngày kích hoạt và SĐT trên `Stamp` / `InvInventoryVerifiedID`. **Thiếu 100%** quy trình tiếp nhận sự cố bảo hành (RMA), sửa chữa/đổi mới 1-đổi-1, cấp tem bảo hành thay thế và xác thực đánh giá sản phẩm. |
| **6. Báo cáo Quản trị & BI Thời gian thực** | **3.0** | 25 báo cáo trên `ReportsHubPage` chủ yếu đọc từ **bảng snapshot tĩnh** có sẵn API `POST` để chèn tay dữ liệu (`RptInvVerifiedIDInOutDoubtByPeriod`, `RptInvIVIDLifeCircleIDNoByPeriod`, `RptVerifiedIDAndSalesByPeriod`), không tổng hợp live từ chứng từ, không có báo cáo tài chính/doanh thu/AR Aging. |
| **7. Phân quyền RBAC, Tự động hóa & SLA** | **2.0** | **0% endpoint nghiệp vụ gắn `[Authorize]`** và không đối chiếu `SysAccess`/`MstUserMapInventory` ở backend; `LoginAsync` chỉ trả JSON lưu `localStorage`; chưa có SLA hay Rule tự động khóa tem gian lận. |
| **8. Tuân thủ Pháp luật VN 2026 & Hóa đơn** | **4.5** | Đã có dữ liệu mẫu `InvoiceInvoice`, `MstCTE`, `MstKDE`, `MstNNT`, nhưng `SignAndIssueInvoiceAsync` chỉ đổi cờ `ISSUED` giả — **thiếu XML TT78 2.1.0**, **thiếu ký số XAdES-BES**, thiếu đẩy CQT/Hilo, thiếu quản lý chấp thuận dữ liệu cá nhân theo NĐ 13/2023 và còn sót chuỗi thương hiệu cũ trong code dịch vụ. |

---

### 1.3. Chẩn đoán Thẳng thắn: Tại sao Logic Nghiệp vụ Hiện tại Quá Mỏng?

1. **Đứt gãy Trục Dữ liệu Lõi ("Split-Brain Architecture" giữa `Stamp` và `InvInventoryVerifiedID`)**:
   - Trong `StampService.cs`, luồng nhanh dùng `StampBatch` + `Stamp` + `ScanLog` + `LotteryReward`. Trong `InBrandBizService.cs`, luồng kế thừa dùng `InvGenTimes` + `InvInventoryVerifiedID` + `InvInventorySecret` + `InvInventoryBox` + `SearchGPSSearch`.
   - Khi tạo lô qua `StampService.GenerateBatchAsync()`, hệ thống **bỏ qua kiểm tra hạn mức gói thuê bao (`MstNNT.QtyLicense`)**, không sinh `InvInventorySecret`, không liên kết `TempPrintTemp`, không nhập được vào kho (`InvFInventoryIn`) và không gán được cho đại lý qua `InvFInventoryOut`.
   - Ngược lại, khi tạo đợt sinh tem qua `InBrandBizService.CreateGenTimesAsync()`, dòng code `var batchCount = Math.Min(input.Qty, 20)` **cắt cứng chỉ sinh tối đa 20 bản ghi `InvInventoryVerifiedID`** dù đơn đặt 100.000 tem! Tệ hơn, cổng tra cứu công khai `/Verify` (`VerifyController` → `StampService.VerifyAsync`) **chỉ truy vấn bảng `Stamps`**, dẫn đến **100% tem sinh từ `InvGenTimes` bị báo là "KHÔNG XÁC THỰC ĐƯỢC / HÀNG GIẢ"** khi người tiêu dùng quét thực tế.

2. **Cơ chế Chống giả & Kiểm soát Lấn vùng Dễ bị Qua mặt Hoàn toàn**:
   - `StampService.ActivateAsync(qrId, phone)` **không yêu cầu và không đối chiếu mã `PIN` phủ cào** dù `Pin` vẫn được sinh và in ra. Bất kỳ ai cầm điện thoại quét mã QR công khai dán trên vỏ hộp ngoài kệ siêu thị đều có thể kích hoạt bảo hành hộ và quay thưởng (`SpinAsync`) trước người mua thật.
   - Quy tắc phát hiện tem giả trong `VerifyAsync` chỉ là ngưỡng tĩnh ngây thơ `if (s.ScanCount > 20)`. Kẻ làm giả nhân bản 1 mã QR cho 500 sản phẩm chỉ cần quét mỗi hộp 1–2 lần sẽ **vượt qua 100% không có cảnh báo**.
   - `CheckAreaByProductIDAsync` (`InBrandBizService.Wave6.cs`) chỉ kiểm tra `!g.IPLocation.Contains(allocated)`. Thiếu hoàn toàn: tọa độ GPS trình duyệt/thiết bị (`Lat/Lng`), tính khoảng cách **Haversine** so với tọa độ đại lý (`MstCustomer.Coordinates` / `MstInventory.mgln_GPSLat`), phát hiện **tốc độ dịch chuyển phi lý (Impossible Travel)** khi cùng một QR xuất hiện ở 2 tỉnh cách nhau hàng trăm km trong vài giờ, và cơ chế tự động **cách ly/đóng băng lô tem nghi vấn**.

3. **Các Lệnh Duyệt Nghiệp vụ Đóng vai "Đổi Nhãn Trạng thái", Không Tạo Bút toán Kho — Tài chính**:
   - `ChangeOrderSRStatusAsync` (duyệt đơn đặt hàng tem `OrdOrderSR`) chỉ đổi `OrderStatus = "APPROVE"` mà **không sinh lệnh sản xuất tem (`InvGenTimes`), không kiểm tra hạn mức công nợ đại lý, không sinh phiếu thu / công nợ phải thu**.
   - `ApproveInventoryInAsync` (`InBrandBizService.cs`) chỉ đổi `IF_InvInStatus = "APPROVE"` mà **không ghi tăng tồn kho** vào `InvInventoryBalance`, `InvInventoryBalanceLot`, `InvInventoryBalanceSerial`.
   - `ApproveInventoryOutAsync` chỉ trừ hời hợt trên `Product.QtyEffSt`, không khóa/trừ theo **FEFO/FIFO Lô SX**, không bắt buộc khớp đủ 100% số lượng mã QR (`InvFInventoryOutQR`) trước khi xuất kho, và không truyền `AreaCode` + `CustomerCode` phân vùng xuôi xuống từng con tem `InvInventoryVerifiedID`.
   - Rớt mất **3 thực thể xương sống** từng có ở `2019.6.InBrandCloud`: đóng gói 3 cấp **Carton (`Inv_InventoryCarton`) → Hộp (`Inv_InventoryBox`) → Tem đơn vị**, phiếu **điều chuyển kho nội bộ (`InvF_MoveOrd`)**, và luồng **kích hoạt hộ qua tổng đài/SMS (`ActivateByTBH`)**.

4. **Báo cáo là "Bảng Dữ liệu Đóng hộp" Thay vì Phân tích Live**:
   - Các API báo cáo (`TurboBWave2Service.cs`) đọc từ các bảng tĩnh như `RptInvVerifiedIDInOutDoubtByPeriods`, `RptInvIVIDLifeCircleIDNoByPeriods`, `RptVerifiedIDAndSalesByPeriods`, `RptMapIDInBoxByPeriods` thậm chí có endpoint `POST` để tự chèn tay số liệu demo thay vì truy vấn tổng hợp (aggregate) trực tiếp từ giao dịch thật.
   - `ReportsHubPage.jsx` chỉ đổ bảng raw JSON tối đa 14 cột, thiếu tổng cộng footer, thiếu drill-down từ khu vực → đại lý → phiếu xuất → từng mã QR, thiếu toàn bộ báo cáo tài chính (Doanh thu gói bản quyền, Công nợ phải thu AR Aging, Chi phí vật tư/in ấn đa chiều, Tỷ suất quay thưởng & Quỹ điểm Loyalty, Báo cáo Lỗi bảo hành RMA).

5. **Lỗ hổng Bảo mật Zero-Auth & Vi phạm Thuần React SPA / Hóa đơn TT78**:
   - **Toàn bộ API nghiệp vụ (`Controllers/*`, `Endpoints/MasterCatalogEndpoints.cs`) không có `[Authorize]`**, không xác minh JWT/Session Cookie và không kiểm tra ma trận quyền `SysAccess` hay quyền kho `MstUserMapInventory` tại server.
   - Tài khoản đăng nhập qua `TurboBWave8Service.LoginAsync` chỉ kiểm tra chuỗi rồi lưu kết quả JSON vào `localStorage` phía trình duyệt; không kiểm tra quyền thao tác duyệt/hủy/thu hồi tem ở API.
   - Phân hệ Hóa đơn điện tử (`InvoiceInvoice`, `DMS_Invoice`) bị khóa read-only trên UI (`crud: false/false/false`), hàm `SignAndIssueInvoiceAsync` chỉ gắn cờ `ISSUED` trong DB mà **chưa sinh XML chuẩn Thông tư 78 2.1.0** (`<TgTTTBChu>`, `<NMua>`), chưa ký số `XAdES-BES`, chưa kết nối đẩy CQT/Hilo.
   - Còn tồn tại **8 vị trí sót chuỗi thương hiệu cũ** trong mã nguồn dịch vụ (`InBrandBizService.cs`, `TurboBWave3Service.cs`, `TurboBWave9Service.cs`, `TurboBWave11Service.cs`), `Program.cs` thiếu `UseForwardedHeaders` làm link QR sinh qua Render reverse proxy trả về `http://` thay vì `https://`, và `QuestPDF` tiêu tốn ~25 MB bộ nhớ native SkiaSharp dễ gây OOM trên Render Free 512MB.

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Architecture)

```mermaid
flowchart TD
    A["1. Khởi tạo Doanh nghiệp & Gói Bản quyền<br/>(Mst_NNT · OS_Inos_Package · VNPay · XML TT78)"] -->|Cấp Quota tem & CA| B["2. Thiết kế & Duyệt Mẫu tem In<br/>(Temp_PrintTemp · MediaLibrary · Phí/Vật tư)"]
    C["Đơn đặt hàng Tem Đại lý / DN<br/>(Ord_OrderSR / Ord_OrderDL · Check Hạn mức Nợ)"] -->|Duyệt đơn| D["3. Lập Đợt Sinh Tem & Mã hóa<br/>(Unified StampBatch + Inv_GenTimes)"]
    B --> D

    D -->|Sinh cặp QR + PIN Hash + Salt| E["4. In Ấn & Kiểm định Xưởng (KCS)<br/>(Mst_WorkShop · Render PDF/SVG)"]
    E -->|Tem đạt QC| F["5. Đóng gói 3 cấp GS1/SSCC<br/>(Unit ID -> Box -> Carton)"]
    E -->|Tem rách / mờ / lỗi mực| E_ERR["Hủy Phôi Lỗi & Sinh Bù<br/>(ImportErrorData -> Void + Reprint)"]

    F -->|Phiếu Nhập Kho Thành Phẩm| G["6. Nhập Kho Tổng & Ghi Tồn Lô/Serial<br/>(InvF_InventoryIn -> Inv_InventoryBalance*)"]
    G -->|Điều chuyển nội bộ| H["Kho Chi Nhánh / Vùng<br/>(InvF_MoveOrd -> Mst_Inventory)"]
    G -->|Xuất kho / Xuất chéo Đại lý| I["7. Xuất Kho Gắn Vùng Thị Trường<br/>(InvF_InventoryOut + QR + AreaCode + DealerCode)"]
    H --> I

    I -->|Bàn giao / API WMS & Showroom| J["8. Lưu thông Thị trường & Tiêu dùng<br/>(Quét QR Public · Check PIN cào · GPS/IP Geo)"]
    J -->|Lần đầu + Đúng PIN + Đúng Vùng| K["9. Kích hoạt Bảo hành ĐT & Tích điểm<br/>(Warranty + Loyalty + Quay thưởng + Đánh giá)"]
    J -->|Sai Vùng / Nhảy GPS / Sai PIN > 5 lần / Nghi Copy| L["10. Cảnh báo Gian lận & Điều tra Lấn vùng<br/>(FraudAlertCase · Auto-Freeze · SLA < 2h)"]

    L -->|Xác nhận Hàng giả / Lấn vùng| L_ACT["Thu hồi Lô/Tem (Void) & Phạt Đại lý<br/>(Truyền thông Cảnh báo + Khóa Cấp hàng)"]
    K -->|Phát sinh lỗi kỹ thuật| M["11. Hậu mãi & Bảo hành RMA<br/>(WarrantyClaimTicket · Sửa chữa / Đổi 1-1)"]
    M -->|Đổi sản phẩm mới| M_SWAP["Void Tem Cũ & Gắn Tem BH Thay thế<br/>(Đồng bộ MiniService / MiniShowroom)"]
    I -->|Thu tiền & Chốt giao dịch| N["12. Xuất Hóa đơn ĐT TT78 2.1.0 & Báo cáo BI<br/>(XML XAdES-BES + Hilo CQT + Dashboard Live)"]
```

---

### 2.2. Chi tiết 6 Luồng Nghiệp vụ Hàng ngày (Operational Workflows)

#### Luồng 1: Đăng ký Doanh nghiệp, Mua Gói Bản quyền, Thiết kế Mẫu tem & Duyệt Đơn đặt Tem
1. **Onboarding & Quota**: Khách hàng doanh nghiệp (`Mst_NNT`) chọn gói bản quyền (`OS_Inos_Package`), áp mã ưu đãi động (`Inos_DiscountCode` — không hardcode), thanh toán qua VNPay/Chuyển khoản. Khi webhook/kế toán xác nhận `PAID`, hệ thống tự động: (a) cộng hạn mức tem `QtyQuotaTotal` vào `InvoiceLicense`/`StampLicenseLedger`, (b) xuất Hóa đơn điện tử TT78 2.1.0 (`InvoiceInvoice`) ký `XAdES-BES` và gửi email (`SysEmailLog`).
2. **Thiết kế Mẫu tem (`Temp_PrintTemp`)**: Thiết kế kích thước, chất liệu (`Mst_StampMaterial`), keo dán, công nghệ in, có phủ cào PIN hay không (`FlagPIN = 1/0`), liên kết mẫu truy xuất (`Mst_TplViewEvent`), đính kèm file thiết kế PDF/SVG trong `MediaLibrary`. Bắt buộc qua bước **Phê duyệt mẫu (`PENDING` → `APPROVE`)** trước khi bất kỳ đơn hàng hoặc đợt sinh tem nào được phép chọn.
3. **Đặt hàng Tem (`Ord_OrderSR` / `Ord_OrderDL`)**: Đại lý hoặc doanh nghiệp đặt in tem theo bảng giá bậc thang, hệ thống kiểm tra **Hạn mức Tín dụng & Công nợ quá hạn** (`CreditLimit - CurrentARBalance >= OrderNetAmount`). Nếu vượt hạn mức → đẩy vào hàng đợi **Duyệt ngoại lệ Tài chính (Credit Hold)**. Khi được duyệt `APPROVE` → tự động tạo Lệnh Sinh tem & Chuyển xưởng in.

#### Luồng 2: Sinh Mã Tem Thống nhất, In Ấn Xưởng, Hủy Phôi Lỗi & Đóng gói 3 Cấp
1. **Sinh Mã Thống nhất (`Unified Stamp Issuance Engine`)**: Hợp nhất `StampBatch` + `InvGenTimes` + `Stamp` + `InvInventoryVerifiedID` + `InvInventorySecret` trong 1 giao dịch nguyên tử (chunk batch insert 1.000–50.000 tem/lần, không giới hạn 20 tem).
   - Mỗi đơn vị tem được cấp: `QrId` ngẫu nhiên không tuần tự (CSPRNG 12–16 ký tự) + **chữ ký HMAC-SHA256 rút gọn (`Sig`)** nhúng trong URL xác thực (`/verify?c={QrId}&s={Sig}`) để chống tự sinh mã đoán mò + `PinPlain` (chỉ xuất 1 lần cho file in phủ cào hoặc lưu mã hóa AES-GCM phục vụ in) + `PinHash` (`HMAC-SHA256(QrId + Pin, TenantSalt)`) dùng để đối chiếu xác thực.
   - Kiểm tra trừ quỹ hạn mức `RemainingQuota >= BatchQty` theo khóa bi quan (pessimistic/serializable transaction).
2. **In ấn tại Xưởng (`Mst_WorkShop`) & Xử lý Tem Hỏng (`ImportErrorData`)**:
   - Giao file PDF/CSV mã hóa cho xưởng in (`Status = Printing`). Xưởng báo cáo sản lượng thực tế và import danh sách các tem in hỏng/rách/lem mực vào `DvpInvStampUserImportErr`.
   - Hệ thống tự động chuyển các tem hỏng sang trạng thái `SpoiledVoid` (không bao giờ kích hoạt được ngoài thị trường), tính **Tỷ lệ hao hụt (`SpoilageRate`)**; nếu vượt ngưỡng cho phép (VD > 2%) tự động kích hoạt luồng **Duyệt in bù (`ReprintRun`)** đối chiếu với hạn mức.
3. **Đóng gói Phân cấp 3 Tầng (`Carton → Box → Unit ID`)**:
   - Công nhân đóng gói quét tem đơn vị (`ID`) ghép vào tem hộp (`Inv_InventoryBox`), sau đó quét các tem hộp ghép vào tem thùng (`Inv_InventoryCarton`) có quy tắc kiểm tra sức chứa tối đa (`BoxCapacity`, `CartonCapacity`), chống quét trùng vào 2 hộp và hỗ trợ đóng thùng đồng nhất hoặc hỗn hợp SKU (`DVP_Pack_Block_MixPrd`).

#### Luồng 3: Nhập kho, Điều chuyển Kho Nội bộ, Xuất kho Gắn Vùng & Xuất chéo
1. **Nhập kho (`InvF_InventoryIn`)**: Khi duyệt `APPROVE` phiếu nhập kho (có kiểm tra `Mst_UserMapInventory` xem thủ kho có quyền trên kho đó không):
   - Cộng trực tiếp số lượng thực (`QtyTotalOK`, `QtyAvailOK`) vào `InvInventoryBalance`, `InvInventoryBalanceLot` (bắt buộc `LotNo`, `MfgDate`, `ExpDate` nếu `FlagLot = 1`), `InvInventoryBalanceSerial` (nếu `FlagSerial = 1`).
   - Tự động chuyển trạng thái toàn bộ tem/hộp/thùng thuộc phiếu nhập sang `InStock`.
2. **Điều chuyển Kho Nội bộ (`InvF_MoveOrd`)**: Xuất từ Kho Tổng → Kho Chi nhánh/Vùng theo 2 bước **Xuất đi (`InTransit`) → Thủ kho nhận xác nhận (`Received`)**. Nếu thiếu/vỡ khi nhận → lập Biên bản Chênh lệch (`DiscrepancyHold`) không tự ý mất dấu tem.
3. **Xuất kho Phân phối Đại lý & Xuất chéo (`InvF_InventoryOut` / `ExportCross`)**:
   - Trước khi duyệt xuất: bắt buộc gán đủ 100% số lượng mã QR / Box / Carton (`InvFInventoryOutQR` hoặc quét qua Carton để tự bung danh sách con bên trong) khớp với `Details.Qty`.
   - Kiểm tra tồn khả dụng theo **FEFO** (hàng có HSD gần nhất xuất trước) nếu không chỉ định lô đích danh.
   - Khi duyệt `APPROVE`: trừ `QtyAvailOK`, ghi nhận `DispatchedToDealer`, **đóng dấu `AssignedDealerCode`, `AssignedAreaCode` (Tỉnh/Vùng thị trường độc quyền theo `Map_CustomerAndArea`), `DispatchedAt`** lên toàn bộ tem đơn vị thuộc lô xuất để làm gốc đối chiếu lấn vùng sau này!

#### Luồng 4: Xác thực Người tiêu dùng Đa lớp, Chống giả & Kiểm soát Lấn vùng GPS
1. **Bước 1 — Quét QR Công khai (`/verify?c=...&s=...`)**:
   - Kiểm tra chữ ký `Sig` chống QR bịa đặt + rate limit theo IP/DeviceFingerprint.
   - Lấy tọa độ GPS trình duyệt (nếu người dùng cấp quyền theo NĐ 13/2023) + phân giải GeoIP (Tỉnh/TP, ISP, VPN/Proxy flag) + Device Fingerprint.
   - Lưu `ScanLog` + `SearchGPSSearch` hợp nhất.
   - Chạy **Bộ chấm điểm Rủi ro Gian lận (`Fraud Risk Scoring Engine`)** (chi tiết công thức tại Mục 4 & 5):
     - Kiểm tra trạng thái tem (`Void`, `SpoiledVoid`, `FraudQuarantined`, `NotDispatched` — tem chưa xuất khỏi xưởng mà đã bị quét ngoài thị trường = nghi lộ phôi hoặc tem giả!).
     - Kiểm tra **Lấn vùng Địa lý (Territory Intrusion)**: So sánh Tỉnh/Huyện/Khoảng cách Haversine thực tế khi quét với Vùng độc quyền (`AssignedAreaCode` / `MstDealer.MaxRadiusKm`).
     - Kiểm tra **Tốc độ dịch chuyển phi lý (Impossible Travel)**: Khoảng cách giữa lần quét `N-1` và lần quét `N` chia cho khoảng thời gian $\Delta t$. Nếu vận tốc > 150 km/h (trong đất liền cùng khung giờ) hoặc nhiều hơn 3 thiết bị khác nhau ở 3 tỉnh quét cùng 1 mã trong 24h → gắn cờ `CRITICAL`.
2. **Bước 2 — Cào PIN & Kích hoạt Bảo hành Điện tử**:
   - Để kích hoạt bảo hành, người dùng **BẮT BUỘC nhập đúng mã PIN dưới lớp phủ cào** (đối chiếu `PinHash`), Số điện thoại (xác thực OTP khi sản phẩm giá trị cao hoặc tích điểm lớn), Số Serial/VIN (nếu có) và đồng ý điều khoản bảo mật NĐ 13/2023 (`PiiConsentLog`).
   - Sai PIN quá **5 lần** → tự động khóa tạm thời tính năng kích hoạt của con tem trong 24h & tạo cảnh báo `FraudAlertCase`.
   - Khi thành công: khóa vĩnh viễn trạng thái `Activated` (chống kích hoạt lại lần 2 trừ luồng chuyển nhượng có xác thực OTP chủ cũ), tính `WarrantyStart`/`WarrantyEnd`, cộng điểm Loyalty (`RptSvND_StorePoint`), mở khóa 1 lượt Quay thưởng (`LotteryReward`) và cho phép Đánh giá sản phẩm (`ProductRating` chỉ dành cho mã đã kích hoạt).
3. **Kích hoạt Hộ qua Đại lý / Tổng đài (`ActivateByTBH`)**: Dành cho khách cao tuổi/vùng nông thôn không dùng smartphone: Đại lý hoặc nhân viên CSKH xác thực qua OTP gửi tới SĐT khách hàng, nhập ID tem + PIN để kích hoạt hộ và ghi rõ `ActivatedChannel = DEALER_TBH`, `OperatorUserCode`.

#### Luồng 5: Điều tra Lấn vùng, Thu hồi Lô tem & Hậu mãi Bảo hành (RMA)
1. **Xử lý Cảnh báo Gian lận (`FraudAlertCase`)**:
   - Khi hệ thống tự tạo case (`Critical` / `High`), Điều tra viên chống giả (`AntiFraudInvestigator`) nhận thông báo SLA **2 giờ** qua đa kênh (`Mst_NotifyType`).
   - Xem bản đồ các điểm quét GPS theo dòng thời gian, truy ngược đến **Phiếu xuất `IF_InvOutNo` → Đại lý `CustomerCode` → Thùng/Hộp gốc**.
   - Kết luận: (a) *Lấn vùng bán phá giá* → ghi nhận vi phạm đại lý, trừ chiết khấu/cắt thưởng Loyalty, cảnh báo bằng văn bản; (b) *Hàng giả nhân bản QR* → bấm **Thu hồi khẩn cấp (`RevokeBatch` / `RevokeRange`)** chuyển toàn bộ dải tem liên quan sang `RevokedVoid` và phát cảnh báo đỏ ngay khi người dân quét mã.
2. **Quy trình Tiếp nhận & Xử lý Bảo hành (RMA / Service Ticket)**:
   - Người mua hoặc trạm bảo hành (`MiniService`) tạo phiếu bảo hành theo `QrId` / `VIN` / `SerialNo`.
   - Hệ thống kiểm tra tự động: Tem còn hạn BH, không thuộc trạng thái `FraudQuarantined`/`RevokedVoid`, kiểm tra lịch sử sửa chữa trước đó.
   - Nếu **Đổi mới 1-đổi-1**: Hệ thống yêu cầu chọn sản phẩm/tem thay thế từ kho bảo hành → **thu hồi/Void tem sản phẩm hỏng (`WarrantyReplacedVoid`)**, gắn **Tem mới (`ReplacementQrId`)** kế thừa hoặc cấp mới thời hạn bảo hành theo chính sách, đồng bộ sang `MiniService` và `MiniShowroom`.

#### Luồng 6: Tích điểm, Đổi quà & Kết xuất Hóa đơn TT78 / Hilo
1. Tích điểm theo chính sách sản phẩm (`Mst_LoyaltyProgram` + Dtl), trừ điểm đổi quà theo nguyên tắc **FEFO** (điểm sắp hết hạn trừ trước) kết hợp trừ tồn kho quà thực tế (`RptSvND_Plc_ExchangePolicyDtl.QtyRemain`) trong giao dịch nguyên tử có kiểm soát chống chi tiêu âm (atomic check).
2. Tự động đồng bộ đơn hàng bán tem/bản quyền hoặc đổi trả có thu phí sang phân hệ Hóa đơn điện tử `Invoice_Invoice`, kết xuất XML TT78 2.1.0, ký số `XAdES-BES` và truyền nhận CQT/Hilo.

---

### 2.3. Máy Trạng thái Chính thức (Formal State Machines)

#### A. Máy trạng thái Con tem & Đóng gói (`UnifiedStamp.Status`)

| Trạng thái hiện tại | Sự kiện chuyển đổi | Trạng thái đích | Guard / Điều kiện bắt buộc | Side-effect & Tác nhân |
|---|---|---|---|---|
| `Draft` | `ApproveBatch()` | `Generated` | Đủ hạn mức `QtyLicense`; `TempPrintTemp = APPROVE` | Sinh `QrId + Sig + PinHash`; trừ hạn mức khả dụng (`StampEngine`) |
| `Generated` | `ExportPrintFile()` | `Printed` | Xưởng in `Mst_WorkShop` hợp lệ | Ghi nhận `PrintedAt`, khóa sửa cấu trúc lô (`PrintLead`) |
| `Printed` | `ReportSpoiled()` | `SpoiledVoid` | Thuộc biên bản tem lỗi KCS | Vô hiệu vĩnh viễn; cộng tỷ lệ hao hụt (`KCS / Xưởng`) |
| `Printed` | `PassQCAndPack()` | `Boxed` | Không thuộc danh sách lỗi; Box/Carton chưa đầy | Gắn `BoxNo` & `CartonNo`; cập nhật tỷ lệ đóng gói (`Đóng gói`) |
| `Boxed` / `Printed` | `ApproveInvIn()` | `InStock` | Phiếu `InvFInventoryIn` được duyệt + có quyền kho | Cộng `InvInventoryBalance*` (`Thủ kho`) |
| `InStock` | `ApproveInvOut()` | `Allocated` | Phiếu `InvFInventoryOut` khớp 100% số lượng QR; chọn vùng | Trừ tồn kho; đóng dấu `AssignedDealerCode`, `AssignedAreaCode` (`Thủ kho`) |
| `Allocated` | `VerifyActivate()` | `Activated` | Đúng `PinHash`; chưa `Void`; đồng ý PDPD NĐ13; rủi ro < ngưỡng khóa | Gán `ActivatedPhone`, `WarrantyEnd`, cộng điểm Loyalty (`Consumer/TBH`) |
| `Allocated` / `Activated` | `TriggerFraudFreeze()` | `FraudQuarantined` | `RiskScore >= 85` hoặc `ImpossibleTravel` | Tạm khóa kích hoạt/quay thưởng; mở `FraudAlertCase` (`Hệ thống/Điều tra`) |
| `FraudQuarantined` | `ClearFalsePositive()` | `Allocated` / `Activated` | Có lý do minh oan & duyệt cấp Trưởng nhóm | Gỡ khóa; đóng `FraudAlertCase` (`AntiFraudInvestigator`) |
| Bất kỳ (trừ `SpoiledVoid`) | `RevokeStamp()` | `RevokedVoid` | Phải nhập `RevokeReason` + quyền `Admin/Investigator` | Vô hiệu hóa tra cứu công khai; thông báo cảnh báo giả (`Điều tra/Admin`) |
| `Activated` | `RmaSwapUnit()` | `WarrantyVoid` | Có phiếu `WarrantyClaimTicket` duyệt đổi mới 1-1 | Vô hiệu tem cũ; liên kết `ReplacedByQrId` mới (`KTV Bảo hành`) |

#### B. Máy trạng thái Đơn hàng Tem (`Ord_OrderSR` / `Ord_OrderDL`)
`Draft` → `PendingCreditCheck` → (`CreditHold` nếu vượt hạn mức nợ → `CreditApproved` bởi Kế toán) → `Approved` → `InProduction` → `ReadyToShip` → `PartiallyDelivered` → `Completed` → `Invoiced (TT78)` | Nhánh hủy/đảo: `Cancelled` (chỉ trước `InProduction`; nếu đã sinh tem phải thu hồi dải tem `RevokedVoid` và hoàn hạn mức chưa in).

#### C. Máy trạng thái Cảnh báo Lấn vùng & Hàng giả (`FraudAlertCase`)
`AutoFlagged` (SLA nhận việc < 2h) → `Investigating` → `PendingDealerExplain` (SLA đại lý phản hồi < 24h) → `ConfirmedGrayMarket` (Lấn vùng — phạt/khóa xuất hàng) / `ConfirmedCounterfeit` (Hàng giả — thu hồi dải tem + báo cơ quan QLTT) / `FalsePositiveCleared` → `Closed`.

---

### 2.4. Xử lý Ngoại lệ, Đảo ngược (Reversal/Void), Escalation SLA & Giao tiếp Liên ứng dụng

| Tình huống Ngoại lệ / Edge-Case | Quy tắc Xử lý Chuẩn Enterprise |
|---|---|
| **Quét QR trước khi xuất kho (`Allocated = false`)** | Tem vẫn đang ở `Generated`/`InStock` chưa xuất kho mà xuất hiện lượt quét GPS bên ngoài → Đánh dấu `CRITICAL: UnreleasedStampScanned` (nghi rò rỉ file in nội bộ hoặc hàng giả in trước), tự động khóa kích hoạt & báo ngay cho Ban An ninh/Sản xuất. |
| **Hai thiết bị cùng kích hoạt 1 QR đồng thời (Race Condition)** | Dùng transaction mức `Serializable` hoặc `UPDATE Stamps SET Status = 1 WHERE Id = @id AND Status = 0` kiểm tra `RowsAffected == 1`. Yêu cầu thứ 2 nhận HTTP `409 Conflict` kèm thời điểm đã kích hoạt. |
| **Thu hồi nhầm lô tem hoặc Hủy phiếu xuất đã duyệt** | Cấm `DELETE` vật lý. Phải tạo **Phiếu Đảo ngược (`ReverseInvOut`)** hoặc **Phiếu Nhập trả hàng đại lý (`ReturnFromDealer`)**: chỉ cho phép hoàn nguyên trạng thái tem về `InStock` nếu chưa có con tem nào trong lô ở trạng thái `Activated`; nếu đã có tem kích hoạt thì tách phần còn lại, giữ nguyên vết audit bất biến. |
| **Chuyển nhượng sản phẩm / Sửa SĐT kích hoạt nhầm** | Không cho tự sửa đè `ActivatedPhone`. Phải qua luồng **Chuyển quyền Bảo hành**: gửi OTP xác thực SĐT cũ (hoặc đính kèm ảnh hóa đơn mua hàng + CCCD chủ mới để KTV duyệt), lưu vết `WarrantyOwnershipHistory`. |
| **Hủy/Điều chỉnh Hóa đơn điện tử đã phát hành TT78** | Theo NĐ 70/2025 & TT78: Hóa đơn đã cấp mã CQT không được xóa — phải lập **Biên bản thỏa thuận + Hóa đơn Điều chỉnh / Thay thế** tham chiếu `OriginalInvoiceCode` và gửi mẫu 04/SS-HĐĐT lên CQT/Hilo. |
| **Kiểm soát SLA tự động** | • Cảnh báo `Fraud CRITICAL`: cảnh báo sau 30 phút chưa nhận, leo thang Giám đốc sau **2 giờ**.<br>• Đơn đặt tem `PendingCreditCheck`: leo thang Kế toán trưởng sau **4 giờ**.<br>• Phiếu bảo hành RMA: cảnh báo quá hạn xử lý sau **48 giờ**.<br>• Tồn kho tem hoặc Hạn mức gói < **10%**: nhắc gia hạn tự động qua Email/Notification. |
| **Giao tiếp Liên ứng dụng (Cross-App Contracts)** | • **`MiniSSO`**: Nguồn xác thực duy nhất OIDC RS256, cấp JWT chứa `sub`, `tenant/orgId`, `roles`, `allowedAreas`.<br>• **`MiniPIM`**: Đồng bộ 1 chiều SKU, GTIN, Brand, Spec, VAT, kỳ hạn bảo hành (webhook + pull job).<br>• **`MiniWMS`**: Nhận lệnh nhập kho thành phẩm → cấp lô tem + đồng bộ trạng thái Carton/Box qua webhook.<br>• **`MiniShowroom` & `MiniService`**: Giao xe phát tem + kích hoạt bảo hành theo `VIN`; `MiniService` tra cứu quyền lợi BH theo `VIN`/`QrId` và đẩy sự kiện bảo dưỡng/RMA ngược về `MiniStamp`.<br>• **`QinvoiceLite` / CQT Hilo**: Xuất hóa đơn điện tử bán tem/bản quyền chuẩn XML TT78 2.1.0 + XAdES-BES. |

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (PURE REACT SPA 1:1)

### 3.1. Nguyên tắc Bắt buộc Kiến trúc UI Master
1. **Xóa bỏ 100% HTML tĩnh & Razor UI**: Gỡ bỏ nút `213 Screens` trong `App.jsx`, xóa toàn bộ `wwwroot/screens/*.html` (214 file) và toàn bộ `.cshtml` trong `Views/` (291 file). Cổng tra cứu công khai `/verify` phải là route React SPA (`PublicVerifyPage.jsx`) dùng layout mobile-first tối giản không cần đăng nhập.
2. **Hiển thị trực tiếp & đầy đủ trong Sidebar chính**: Chia thành 6 nhóm nghiệp vụ rõ ràng (Hàng hóa & Định danh, Mạng lưới Đại lý & Kho, Tem & Mẫu in, Địa bàn & Truy xuất, Khuyến mãi & Loyalty, Tổ chức & Phân quyền), có ô lọc nhanh và đếm số bản ghi.
3. **Chuẩn màn hình Master bắt buộc**:
   - Đủ **100% cột nghiệp vụ thật 1:1** (cấm chế độ `cols: 0` lấy bừa 8 cột JSON hay cắt bớt cột).
   - **CRUD thật xuống DB** kèm Validation & Popup Lookup FK chuẩn xác.
   - **Tìm kiếm + Bộ lọc đa tiêu chí + Phân trang bắt buộc `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`).
   - **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên Header trang chủ **VÀ** thanh công cụ mọi màn hình Master.

---

### 3.2. Danh sách Màn hình Master Bị Thiếu Hoàn toàn trên React UI (Bắt buộc Bổ sung)

| # | Mã Màn hình & Route React | Thực thể CSDL | Cột Nghiệp vụ Bắt buộc (1:1) & Khóa ngoại (FK) | Nghiệp vụ & Guard Thiếu hụt Cần Đóng |
|---|---|---|---|---|
| **M01** | **Quản lý Đại lý Phân phối**<br>`/catalog/mst-dealers` | `MstDealer` | `DLCode` (PK), `DLName`, `DLType` (Cấp 1/2/3/NPP), `DLCodeParent` (FK→`MstDealer`), `MST`, `AreaCode` (FK→`MstArea`), `ProvinceCode`/`DistrictCode` (FK), `Coordinates` (Lat/Lng), `MaxRadiusKm`, `CreditLimit`, `CurrentDebt`, `PaymentTermDays`, `FlagExclusiveArea`, `FlagActive` | Tạo cây phân cấp đại lý, kiểm soát **bán kính vùng độc quyền GPS** (`MaxRadiusKm`) và **hạn mức công nợ (`CreditLimit`)** trước khi duyệt đơn `OrdOrderSR`. |
| **M02** | **Xưởng Sản xuất & Dây chuyền In**<br>`/catalog/mst-workshops` | `MstWorkShop` | `WorkShopCode` (PK), `WorkShopName`, `OrgID`, `InvCodeDefault` (FK→`MstInventory`), `PrinterBrand`, `MaxDailyCapacity`, `SpoilageThresholdPct` (Ngưỡng hao hụt %), `SupervisorUserCode` (FK→`SysUser`), `FlagActive` | Gán vào từng đợt sinh tem `InvGenTimes`, theo dõi sản lượng in & tự động báo động khi tỷ lệ tem hỏng vượt `SpoilageThresholdPct`. |
| **M03** | **Đơn vị Đóng gói Thùng (Carton)**<br>`/catalog/inv-cartons` | `InvInventoryCarton` *(Mới)* | `CartonNo` (PK), `QR_CartonNo`, `GenTimesNo` (FK→`InvGenTimes`), `BoxCapacity` (Số hộp/thùng), `BoxCountActual`, `InvCode` (FK→`MstInventory`), `FlagUsed`, `FlagMap`, `Status` (`Generated/Packed/InStock/Dispatched/Void`), `Remark` | Khôi phục tầng **Carton** từ dự án nguồn `2019.6.InBrandCloud`, hoàn thiện chuỗi đóng gói 3 cấp **Carton → Box → Unit ID**. |
| **M04** | **Phân vùng Thị trường Độc quyền Đại lý**<br>`/catalog/map-customer-area` | `MapCustomerAndArea` | `CustomerCodeSys` (FK→`MstCustomer`), `CustomerCode`, `CustomerName`, `MarketAreaCode` (FK→`MstMarketArea`), `AreaCode` (FK→`MstArea`), `ProvinceCode` (FK→`MstProvince`), `EffectiveFrom`, `EffectiveTo`, `AllowCrossSell` (0/1), `FlagActive` | Ràng buộc không cho xuất hàng sang đại lý ngoài vùng nếu `AllowCrossSell = 0`; làm chuẩn đối chiếu lấn vùng khi quét QR GPS. |
| **M05** | **Chính sách Quy đổi Quà Loyalty**<br>`/catalog/exchange-policies` | `RptSvNDPlcExchangePolicy` + `Dtl` | Master: `PolicyNo` (PK), `PolicyName`, `EffDateStart`, `EffDateEnd`, `MaxExchangePerDay`, `Status` (`DRAFT/ACTIVE/CLOSED`); Detail: `ProductCode` (FK→`Product`), `ValExchangePoint`, `QtyQuota`, `QtyRemain`, `FlagActive` | Hiện UI thiếu hoàn toàn màn hình cấu hình tỷ lệ quy đổi điểm ↔ quà và kiểm soát tồn kho quà khuyến mãi. |
| **M06** | **Mã Giảm giá & Khuyến mãi Gói Tem**<br>`/catalog/discount-codes` | `InosDiscountCode` *(Mới)* | `DiscountCode` (PK), `DiscountName`, `DiscountType` (`PERCENT`/`FIXED_AMOUNT`), `DiscountValue`, `MaxDiscountAmount`, `MinOrderAmount`, `ApplicablePackages`, `UsageLimit`, `UsedCount`, `EffStart`, `EffEnd`, `FlagActive` | Thay thế hoàn toàn 3 mã giảm giá hardcode trong `InBrandBizService.cs`. Chặn vượt lượt sử dụng và hết hạn. |
| **M07** | **Gói Dịch vụ & Hạn mức Tem**<br>`/catalog/inos-packages` | `OSInosPackage` | `PackageId` (PK), `Name`, `LicenseType`, `Subscription`, `StampQuota`, `UserQuota`, `Price`, `CurrencyCode`, `IsDiscountable`, `FlagActive`, `Description` | Trước đây có bảng `OSInosPackages` nhưng không có màn hình quản trị cấu hình gói & hạn mức tem đi kèm. |
| **M08** | **Tỷ giá Ngoại tệ Product Center**<br>`/catalog/currency-ex` | `OSPrdCenterMstCurrencyEx` | `CurrencyCode` (PK), `CurrencyName`, `BuyRate`, `SellRate`, `BaseCurrencyCode`, `EffectiveDate`, `Source`, `FlagActive` | Phục vụ tính đơn giá tem xuất khẩu / nhập khẩu vật tư in tem và báo cáo giá vốn đa tiền tệ. |
| **M09** | **Thuộc tính & Trường Mở rộng Động**<br>`/catalog/dynamic-attributes` | `PrdAttribute`, `CustomerDynamicField`, `ProductCustomField`, `OSPrdCenterMstSpecCustomField` | `AttrCode` (PK), `Scope` (`PRODUCT`/`SPEC`/`CUSTOMER`/`PRD_ID`), `AttrName`, `DataType` (`MstDataType`), `RefMasterCode` (`MstMasterData`), `IsRequired`, `FlagShowPublicQR`, `FlagActive` | Cho phép DN cấu hình các trường thông số hiển thị lên trang quét QR công khai (VD: số công bố hợp quy, hàm lượng NPK, số khung/số máy) mà không sửa code. |
| **M10** | **Cấu hình Loại Thông báo & Ma trận Cảnh báo**<br>`/catalog/notify-matrix` | `MstNotifyType`, `MstManageNotify`, `MapUserInNotifyType`, `NotificationSetting` | `NotifyType` (PK: `FRAUD_CRITICAL`, `AREA_INTRUSION`, `QUOTA_LOW`, `RMA_SLA`), `NotifyDesc`, `Channel` (`EMAIL/SMS/ZNS/INAPP`), `UserCode` (FK→`SysUser`), `FlagNotify` | Cho phép gán đích danh ai nhận cảnh báo khẩn khi phát hiện lấn vùng GPS hoặc tem bị quét vượt ngưỡng. |
| **M11** | **Nhà Cung cấp Phôi Tem & Quốc gia Xuất xứ**<br>`/catalog/suppliers-countries` | `MstSupplier` *(Mới)*, `MstCountry` *(Mới)*, `MstNetwork` | `SupplierCode` (PK), `SupplierName`, `MST`, `CountryCode` (FK→`MstCountry`), `LeadTimeDays`, `Rating`, `FlagActive`; `CountryCode`, `CountryName`, `IsoAlpha2`, `IsoAlpha3` | Quản lý nhà cung cấp phôi tem chống giả, mực in UV/nhũ cào và quốc gia xuất xứ hàng hóa chuẩn GS1. |
| **M12** | **Danh mục Chức năng Hệ thống & Cấu hình Cột**<br>`/catalog/sys-objects-views` | `SysObject`, `SysObjectFunction`, `ViewGroupView`, `ViewColumnView`, `ViewColumnInGroup`, `MstMasterData`, `MstDataType`, `MstSSCCType` | `ObjectCode` (PK), `ObjectName`, `ObjectType` (`MENU`/`FUNC`), `ServiceCode`, `ModuleCode` (FK→`SysModule`), `ParentObjectCode`, `FlagActive`; cấu hình ẩn/hiện cột bảng theo Role | Phục vụ phân quyền chi tiết tới từng nút bấm (`APPROVE`, `REVOKE`, `EXPORT`, `ISSUE_INVOICE`) thay vì phân quyền hời hợt theo menu. |

---

### 3.3. Danh sách Màn hình Master Đang Bị Cắt Cụt / `cols: 0` (Phải Mở rộng Đủ 1:1 Cột)

| # | Mã Catalog hiện tại | Lỗi Cắt cụt Hiện tại | Bổ sung Đầy đủ Cột Bắt buộc 1:1 & FK |
|---|---|---|---|
| **U01** | `mst-products` (`Mst_Product` — **68 cột DB**) | UI chỉ hiện **9 cột** bảng & **16 field** sửa | Bổ sung đầy đủ lên Grid + Tab Drawer: `ProductCode` (Sys), `ProductCodeUser`, `ProductCodeBase`, `ProductCodeRoot`, `ProductLevelSys` (`ROOTPRD`/`BASEPRD`/`L2PRD`), `ProductType`, `ProductGrpCode` (FK), `BrandCode` (FK), `ProductBarCode`, `GTIN`, `SSCCType` (FK), `UnitCode` (FK), `ValConvert`, `VATRateCode` (FK), `UPBuy`, `UPSell`, `QtyMinSt`, `QtyEffSt`, `QtyMaxSt`, `FlagLot`, `FlagSerial`, `FlagFG`, `WarrantyMonths`, `ProductStd`, `ProductExpiry`, `ProductQuyCach`, `ProductOrigin`, `ListBOM` (JSON Editor cho COMBO), `ListAttribute`, `ProductImagePathList`, `FlagActive`. Khóa sửa `ProductType`/`ProductGrpCode`/`UnitCode` với cấp `L2PRD` và khóa `FlagSerial`/`FlagLot` khi đã phát sinh `DTimeUsed`. |
| **U02** | `mst-customers` (`Mst_Customer` — **76 cột DB**) | UI chỉ hiện **9 cột** bảng & **17 field** sửa | Chia modal/drawer 3 tab: **Tab 1 (Định danh & Liên hệ)**: `CustomerCodeSys`, `CustomerCode`, `CustomerName`, `CustomerNameEN`, `CustomerType` (FK), `CustomerGrpCode` (FK), `CustomerSourceCode` (FK), `CustomerMobilePhone`, `CustomerEmail`, `RepresentName`, `RepresentPosition`, `UserCodeOwner`; **Tab 2 (Địa bàn & GPS)**: `AreaCode` (FK), `ProvinceCode` (FK), `DistrictCode` (FK), `WardCode` (FK), `CustomerAddress`, `Coordinates` (Map Picker Lat/Lng), `GLN` (FK); **Tab 3 (Pháp lý & Hóa đơn)**: `MST`, `TaxCode`, `GovIDType` (FK), `GovIDCardNo`, `GovIDCardDate`, `BankCode`, `BankAccountNo`, `InvoiceOrgName`, `InvoiceCustomerAddress`, `InvoiceEmailSend`, 6 cờ vai trò (`FlagDealer`, `FlagSupplier`, `FlagEndUser`, `FlagShipper`, `FlagBank`, `FlagInsurrance`). |
| **U03** | `mst-inventories` (`Mst_Inventory` — **23 cột DB**) | UI chỉ hiện **9 cột** & **12 field** | Bổ sung đầy đủ cây kho cha-con: `InvCodeParent` (FK), `InvBUCode`, `InvBUPattern`, `InvLevel`, `InvLevelType` (FK), `InvType` (FK), `GLNCode` (FK→`MstGln`), `mgln_GPSLat`, `mgln_GPSLong`, `InvContactName`, `InvContactPhone`, `InvContactEmail`, `FlagIn_Out`, `FlagActive`. |
| **U04** | `temp-print-temps` (`Temp_PrintTemp` — **61 cột DB**) | `cols: 0`, thiếu quy trình duyệt | Hiển thị đủ: `PrintTempCode`, `PrintTempCodeUser`, `PrintTempName`, `PrintTempType` (`TEM`/`BOX`/`CARTON`), `TempType` (Kích thước), `StampMaterial`, `GlueType`, `ManufactureType`, `PrintInkType`, `FlagPIN`, `PrintTempLevel`, `t_mpf_UPSell` (Đơn giá), `LQRefNo` (SP liên kết), `PrintTempStatus` (`PENDING/APPROVE/CANCEL`), `FlagUsed`, `TempFileName` (PDF), `LogoFilePath`, `BackgroundFilePath`, `ApprBy`, `ApprDTimeUTC` + Nút `Xem trước Tem + QR` & `Duyệt / Hủy mẫu`. |
| **U05** | `mst-nnt` (`Mst_NNT` — **64 cột DB**) | UI chỉ hiện **8 cột**, thiếu phần CA & Ngừng DV | Bổ sung đủ thông tin Doanh nghiệp/Chủ nhãn hàng: `MST`, `MSTParent`, `NNTFullName`, `BusinessRegNo`, `PresentBy`, `PresentIDNo`, `GovTaxID` (FK), `PackageCode` (FK), `QtyLicense`, `CANumber` (Số chứng thư số), `CAOrg` (NCC CKS), `CAEffDTimeUTCStart`/`End`, `RegisterStatus`, `TCTStatus`, `ServiceStopStatus`, `ServiceStopReason`, `GLN`, `DLCode` (FK). |
| **U06** | **23 màn hình có `cols: 0` trong `catalogRegistry.js`** | Render mò 8 cột đầu của JSON | Khai báo tường minh 100% mảng `columns` và `fields` chuẩn Việt hóa cho: `inv-balances`, `inv-balance-lots`, `inv-balance-serials`, `inv-out-fg`, `inv-in-fg`, `prd-groups`, `os-brands`, `os-models`, `os-specs`, `os-units`, `os-vat-rates`, `prd-boms`, `trace-events`, `mst-glns`, `mst-market-areas`, `mst-customer-types`, `mst-customer-groups`, `mst-customer-sources`, `dms-invoices`, `invoice-invoices`, `notifications`, `sys-modules`, `temp-print-temps`. Mở khóa CRUD thật (đặc biệt `invoice-invoices` và `dms-invoices` có tạo/duyệt/cấp số/ký số/xem XML TT78/Hilo). |

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI (LIVE ANALYTICS)

### 4.1. Loại bỏ Báo cáo Tĩnh — Chuẩn hóa 14 Báo cáo Live BI Cốt lõi

Toàn bộ báo cáo phải truy vấn **trực tiếp** từ bảng giao dịch thực tế (kết hợp materialized view/index tối ưu khi > 100.000 dòng), hỗ trợ lọc đa chiều, biểu đồ trực quan, **drill-down** đa cấp, tổng hợp dòng chân trang (`Footer Totals`), và xuất **Excel (`.xlsx` ClosedXML)** + **PDF Unicode Tiếng Việt (`PdfSharpCore`)** + **XML TT78**.

#### Nhóm A: Báo cáo Chống giả, Lấn vùng GPS & Rủi ro Thị trường
1. **Báo cáo Kiểm soát Lấn vùng Phân phối GPS (Live `DoubtByPeriod` Nâng cấp)**:
   - *Nguồn dữ liệu*: `SearchGPSSearches` JOIN `UnifiedStamps` JOIN `InvFInventoryOut` JOIN `MstCustomers` JOIN `MstAreas`.
   - *Biểu đồ*: Bản đồ nhiệt (Geo Scatter/Province Heatmap) + Bar Chart Top 10 Đại lý có tỷ lệ tem bị quét ngoài vùng cao nhất.
   - *Drill-down*: Khu vực → Đại lý được phân bổ → Phiếu xuất → Danh sách `QrId` vi phạm → Timeline tọa độ GPS từng lượt quét.
2. **Báo cáo Cảnh báo Gian lận & Bất thường Quét QR (`Fraud Risk & Impossible Travel`)**:
   - *Nội dung*: Liệt kê mọi tem có `FraudRiskScore >= 50`, các vụ **Impossible Travel** (vận tốc > 150 km/h), quét tem khi chưa xuất kho (`Status = Generated/InStock`), nhập sai PIN liên tiếp (> 3 lần), và tỷ lệ xử lý đúng hạn SLA (< 2h).
3. **Báo cáo Vòng đời Tem Chống giả Toàn trình (`LifeCircleIDNo` Live)**:
   - *Nội dung*: Phễu chuyển đổi từ Sinh mã (`Generated`) → In & QC (`Printed/Spoiled`) → Nhập kho (`InStock`) → Xuất Đại lý (`Allocated`) → Đã quét (`Scanned`) → Kích hoạt Bảo hành (`Activated`) → Hậu mãi (`Claimed`) / Thu hồi (`Void`).

#### Nhóm B: Báo cáo Doanh thu, Tài chính & Giá vốn Đa chiều
4. **Báo cáo Doanh thu Bán Tem & Gói Bản quyền (`Revenue & MRR/ARR`)**:
   - *Nguồn*: `OrdOrderSR`, `InosLicOrder`, `VnPayTransactions`, `InvoiceInvoices`.
   - *Phân tích*: Doanh thu thuần theo tháng/quý, theo Đại lý/Khu vực, theo loại gói bản quyền (`OSInosPackage`) và loại chất liệu tem (`TempPrintTemp`), tỷ trọng thanh toán qua VNPay QR vs Chuyển khoản vs Công nợ.
5. **Báo cáo Tuổi nợ Đại lý (`AR Aging Report`) & Kiểm soát Hạn mức Tín dụng**:
   - *Nội dung*: Công nợ phải thu chia theo 4 nhóm tuổi nợ: `0–30 ngày`, `31–60 ngày`, `61–90 ngày`, `> 90 ngày` (Quá hạn chặn xuất hàng), tỷ lệ sử dụng hạn mức tín dụng (`CurrentDebt / CreditLimit`).
6. **Báo cáo Giá vốn, Chi phí In ấn & Biên Lợi nhuận Đa nguồn (Multi-Source Cost Benchmarking)**:
   - *Nội dung*: So sánh giá vốn thực tế nhập vật tư/gia công tem từ nhiều nhà cung cấp (`MstSupplier` / xưởng nội bộ / gia công ngoài), cộng chi phí phủ cào, đóng gói Carton-Box, phí vận chuyển & phí thanh toán/sàn, tính **Biên lợi nhuận gộp ròng** trên mỗi 1.000 tem bán ra (ngăn chặn bẫy báo giá thấp nhưng hao hụt in ấn cao).

#### Nhóm C: Báo cáo Vận hành Kho Tem, Xưởng In & Đóng gói
7. **Báo cáo Sản lượng In & Tỷ lệ Hao hụt Tem Hỏng (`Production & Spoilage Yield`)**:
   - *Nguồn*: `InvGenTimes`, `MstWorkShop`, `DvpInvStampUserImportErr`.
   - *Phân tích*: Sản lượng theo ngày/tháng/năm, phân tích nguyên nhân tem lỗi (mờ QR, sai cắt bế, rách cuộn, lỗi phủ cào), đánh giá hiệu suất từng xưởng/ca KCS.
8. **Báo cáo Nhập — Xuất — Tồn Tổng hợp theo Kho / Lô SX / Serial / Tháng (Live Ledger)**:
   - *Nội dung*: Tồn đầu kỳ + Nhập trong kỳ + Điều chuyển đến - Xuất bán - Điều chuyển đi - Hủy lỗi = Tồn cuối kỳ; cảnh báo lô hàng sắp hết hạn bảo hành lưu kho hoặc tồn dưới mức tối thiểu (`QtyMinSt`).
9. **Báo cáo Hiệu suất Đóng gói 3 cấp (`Carton -> Box -> Unit ID`)**:
   - *Nội dung*: Tỷ lệ ghép đủ hộp vào thùng, danh sách thùng lẻ / chưa niêm phong, đối chiếu chênh lệch giữa số lượng kế hoạch (`QtyPlan`) và số lượng quét thực tế (`QtyPacked`).

#### Nhóm D: Báo cáo Bảo hành Điện tử, Bán ra Thực tế (Sell-Through) & Hậu mãi RMA
10. **Báo cáo Đối chiếu Xuất kho Đại lý & Kích hoạt Thực tế (`Sell-In vs Sell-Through`)**:
    - *Nội dung*: So sánh số lượng hàng xuất cho đại lý (`Allocated`) vs số lượng người tiêu dùng kích hoạt bảo hành (`Activated`) theo từng tuần/tháng; tính **Thời gian tồn kho tại đại lý (`Channel Dwell Time`)** để phát hiện đại lý ôm hàng hoặc bán lậu không kích hoạt.
11. **Báo cáo Chất lượng Sản phẩm & Sự cố Bảo hành (`RMA & Defect Rate by Lot/SKU`)**:
    - *Nội dung*: Tỷ lệ hỏng theo lô sản xuất (`LotNo`), theo xưởng/nhà cung cấp, thời gian xử lý trung bình MTTR, tỷ lệ tuân thủ SLA 48h, tổng chi phí sửa chữa & đổi mới 1-đổi-1.
12. **Báo cáo Hạn Bảo hành Sắp hết hạn & Cơ hội Gia hạn / Chăm sóc (`Warranty Renewal Pipeline`)**:
    - *Nội dung*: Danh sách khách hàng/xe/thiết bị sắp hết hạn bảo hành trong 30/60/90 ngày tới (tích hợp đẩy nhắc lịch sang `MiniService` / CSKH).

#### Nhóm E: Báo cáo Loyalty, Đánh giá & Tuân thủ Thuế TT78
13. **Báo cáo Hiệu quả Chiến dịch Tích điểm, Quay thưởng & Quỹ điểm Phải trả (`Loyalty & Promotion ROI`)**:
    - *Nội dung*: Điểm phát hành (`Issued`), điểm đã đổi quà (`Redeemed`), điểm hết hạn (`Expired / Breakage`), giá trị dự phòng điểm khả dụng còn nợ khách hàng (`Point Liability`), tỷ lệ trúng thưởng thực tế vs trọng số cấu hình.
14. **Bảng kê Hóa đơn Đầu ra (Mẫu 01) & Tình hình Sử dụng Hóa đơn (BC26/AC — Thông tư 78)**:
    - *Nguồn*: Tổng hợp trực tiếp từ `InvoiceInvoice` + `InvoiceTempInvoice` (lọc theo `MST`, `FormNo`, `Sign`), hiển thị đủ trạng thái CQT/Hilo (Chưa cấp mã / Đã cấp mã / Điều chỉnh / Thay thế / Hủy), hỗ trợ xuất XML & PDF chuẩn quy định thuế.

---

### 4.2. Công thức Nghiệp vụ Chuẩn hóa (Exact KPI Formulas)

| Chỉ số KPI | Công thức Toán học Chính xác | Ngưỡng Cảnh báo Mục tiêu |
|---|---|---|
| **Tỷ lệ Bán ra Thực tế (`Sell-Through Rate`)** | $\text{SellThrough}(\%) = \frac{\text{SL Tem đã Kích hoạt Hợp lệ trong kỳ}}{\text{SL Tem Đã Xuất Giao Đại lý (Allocated)}} \times 100$ | `< 35%` sau 60 ngày → Cảnh báo tồn đọng đại lý |
| **Tỷ lệ Lấn vùng Địa bàn (`Territory Intrusion Rate`)** | $\text{IntrusionRate}(\%) = \frac{\text{Số Tem có Quét Ngoài Vùng Phân bổ (Dist > R hoặc Tỉnh khác)}}{\text{Tổng Số Tem Đã Quét có GPS/GeoIP}} \times 100$ | `> 3%` theo đại lý → Rà soát phá giá |
| **Khoảng cách Lệch Vùng (`Haversine Distance`)** | $d = 2R \cdot \arcsin\sqrt{\sin^2(\frac{\Delta\phi}{2}) + \cos\phi_1\cos\phi_2\sin^2(\frac{\Delta\lambda}{2})}$, với $R = 6371\text{ km}$ | $d > \text{Dealer.MaxRadiusKm}$ → Cộng +35 điểm rủi ro |
| **Vận tốc Dịch chuyển Phi lý (`Travel Velocity`)** | $v = \frac{d(\text{Scan}_{n-1}, \text{Scan}_n)}{\max((t_n - t_{n-1})\text{ giờ},\ 0.0167)}$ | $v > 150\text{ km/h}$ (hoặc $> 900\text{ km/h}$) → +60 điểm rủi ro (`CRITICAL`) |
| **Điểm Rủi ro Gian lận Tem (`Fraud Risk Score`, 0–100)** | $\text{Score} = \min(100,\ w_1\text{Unreleased} + w_2\text{WrongSig} + w_3\text{Velocity} + w_4\text{GeoDev} + w_5\text{MultiDevice} + w_6\text{PinFail})$<br>*(VD: Chưa xuất kho +80; Sai chữ ký +100; Travel phi lý +60; Lệch vùng +35; $\ge 4$ thiết bị/24h +30; Sai PIN $\ge 3$ lần +40)* | `50–74`: Cảnh báo `HIGH`; `>= 75`: Tự động đóng băng (`FraudQuarantined`) |
| **Thời gian Nằm kho Kênh (`Channel Dwell Time`)** | $\text{DwellDays} = \text{Avg}(\text{ActivatedAt} - \text{DispatchedAt})$ (ngày) | Tăng > 20% so với trung bình vùng → Tắc nghẽn kênh |
| **Tỷ lệ Hao hụt In ấn (`Print Spoilage Rate`)** | $\text{SpoilageRate}(\%) = \frac{\text{SL Tem Hỏng/Lỗi KCS (SpoiledVoid)}}{\text{Tổng SL Tem Đã Đưa vào In (Printed)}} \times 100$ | `> 2.0%` → Lập biên bản xưởng in & trừ định mức |
| **Doanh thu Thuần Gói & Tem (`Net Revenue`)** | $\text{NetRev} = \sum (\text{Qty} \times (\text{UnitPrice} - \text{UnitDiscount})) - \text{OrderDiscount} - \text{CreditNotes}$ (trước VAT) | Đối chiếu 1:1 với tổng `ValInvoice` trên `InvoiceInvoice` |
| **Tuổi Nợ & Vượt Hạn mức (`AR Overdue %`)** | $\text{OverdueRate}(\%) = \frac{\sum \text{Hóa đơn/Đơn hàng chưa TT quá hạn}}{\text{Tổng Dư nợ Phải thu (Total AR)}} \times 100$ | `> 0%` nhóm > 90 ngày → Tự động `CreditHold` |
| **Tỷ lệ Lỗi Bảo hành theo Lô (`Lot Defect Rate`)** | $\text{LotDefectRate}(\%) = \frac{\text{SL Phiếu RMA Xác nhận Lỗi của Lô}}{\text{Tổng SL Tem Kích hoạt của Lô}} \times 100$ | `> 1.5%` → Kích hoạt Recall cảnh báo toàn lô |
| **Quỹ Nợ Điểm Loyalty (`Point Liability`)** | $\text{PointLiability} = \sum (\text{TotalValPointAvail}_{\text{chưa hết hạn}}) \times \text{Giá trị quy đổi VNĐ/Điểm}$ | Theo dõi biến động quỹ dự phòng cuối kỳ kế toán |
| **Tỷ lệ Đạt SLA (`SLA Compliance Rate`)** | $\text{SLACompliance}(\%) = \frac{\text{Số Case xử lý \le Ngưỡng SLA (Fraud 2h / Order 4h / RMA 48h)}}{\text{Tổng Số Case Đã Đóng}} \times 100$ | Mục tiêu vận hành Enterprise: $\ge 95\%$ |

---

## MỤC 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC 7 Vai trò (Thực thi Server-Side JWT + `SysAccess`)

Toàn bộ API (trừ `/healthz`, `/api/v1/public/verify*`, `/api/v1/auth/login`) **BẮT BUỘC** yêu cầu `[Authorize]` + Kiểm tra Policy (`SysObjectFunction` + phạm vi `OrgId`, `InvCode` qua `MstUserMapInventory`, `AreaCode`).

| Vai trò (`RoleCode`) | Phạm vi Dữ liệu (Scope) | Quyền Phê duyệt & Hành động Đặc quyền | Hành động Bị Cấm (Segregation of Duties) |
|---|---|---|---|
| **1. Quản trị Hệ thống / Chủ Doanh nghiệp (`TENANT_ADMIN`)** | Toàn bộ `OrgId` / `NetworkId` | Cấu hình `Mst_NNT`, CKS, RBAC (`SysGroup`/`SysAccess`), phê duyệt ngoại lệ mức cao, xem toàn bộ BI & Audit Log. | Không được xóa cứng chứng từ đã phát hành / hóa đơn đã ký / nhật ký audit log. |
| **2. Trưởng Sản xuất & Mẫu Tem (`STAMP_PROD_LEAD`)** | Xưởng & Mẫu tem được gán | Tạo/sửa `Temp_PrintTemp`, **Duyệt mẫu tem**, lập đợt sinh tem `InvGenTimes`, xuất file in PDF/SVG, duyệt in bù tem hỏng. | Không được tự duyệt phiếu xuất kho bán hàng; không được xóa hay sửa số liệu quét GPS. |
| **3. Thủ kho & Đóng gói (`WAREHOUSE_KEEPER`)** | Chỉ các `InvCode` trong `MstUserMapInventory` | Đóng gói Carton-Box-ID, lập & **Duyệt Nhập/Xuất/Điều chuyển kho** trên kho được gán, quét QR gán phiếu xuất. | **Tách nhiệm (SoD)**: Thủ kho xuất không được tự tạo/sửa `Mst_Customer`, `CreditLimit`, không tự duyệt hóa đơn thuế. |
| **4. Quản lý Kênh Bán & Đại lý (`SALES_CHANNEL_MGR`)** | Theo `AreaCode` / `DealerGroup` phụ trách | Tạo & duyệt đơn `OrdOrderSR` (trong hạn mức nợ), cấu hình `MapCustomerAndArea`, chính sách `PrmPromotion` & `MstLoyaltyProgram`. | Không được tự nâng `CreditLimit` vượt trần, không được mở khóa `FraudQuarantined`, không được `RevokeBatch`. |
| **5. Điều tra viên Chống giả (`ANTI_FRAUD_INVESTIGATOR`)** | Toàn mạng lưới (Read-only tài chính, Full điều tra) | Xem bản đồ GPS chi tiết, xử lý `FraudAlertCase`, **Đóng băng (`FraudQuarantined`)**, **Thu hồi khẩn cấp (`RevokeStamp`/`RevokeBatch`)**, khóa xuất hàng đại lý vi phạm lấn vùng. | Không được sửa bảng giá, không được tự tạo/xuất hóa đơn hay can thiệp tồn kho. |
| **6. Kỹ thuật viên & Bảo hành (`WARRANTY_TECH`)** | Trạm bảo hành / `MiniService` | Tiếp nhận & xử lý `WarrantyClaimTicket`, kích hoạt hộ `ActivateByTBH`, thực hiện đổi mới 1-1 (`RmaSwapUnit` — Void tem cũ, gắn tem mới). | Không được sinh lô tem thương mại mới, không được duyệt phiếu xuất đại lý. |
| **7. Kế toán & Hóa đơn (`FINANCE_ACCOUNTANT`)** | Toàn bộ chứng từ tài chính trong `OrgId` | Đối soát VNPay/Ngân hàng, **Duyệt ngoại lệ Công nợ (`CreditHold`)**, cấp số & **Ký phát hành Hóa đơn XML TT78/Hilo**, hủy/điều chỉnh hóa đơn 04/SS. | Không được can thiệp đóng băng/gỡ khóa tem chống giả hay sửa log GPS. |
| **8. Cổng Đại lý (`DEALER_PORTAL`) & Người tiêu dùng (`CONSUMER_PUBLIC`)** | Đại lý chỉ xem dữ liệu `CustomerCode` của mình; Công dân chỉ xem 1 tem đang quét | Đại lý: Đặt hàng `OrdOrderDL`, xác nhận nhận kho (`ReceiveConfirm`), kích hoạt hộ TBH có OTP.<br>Công dân: Quét QR + PIN, kích hoạt BH, quay thưởng, tạo yêu cầu RMA, gửi đánh giá. | Tuyệt đối không truy cập được danh sách tem chưa bán, tồn kho toàn hệ thống, SĐT khách hàng khác (chỉ thấy SĐT che dạng `091****678`). |

---

### 5.2. Danh sách 10 Quy tắc Tự động hóa (Automation Rules)

1. **`RULE-01` (Chống cướp Kích hoạt)**: Mọi yêu cầu `/activate` bắt buộc phải khớp `PinHash` (HMAC-SHA256). Nhập sai PIN 5 lần liên tiếp → khóa kích hoạt tem trong 24h + sinh `FraudAlertCase` mức `MEDIUM`.
2. **`RULE-02` (Tự động Đóng băng Tem Quét trước Xuất kho)**: Khi `VerifyAsync` phát hiện tem đang ở trạng thái `Generated`/`Printed`/`InStock` (chưa có phiếu xuất `APPROVE` ra thị trường) → tự chuyển `FraudQuarantined`, trả cảnh báo nghi ngờ lộ mã/tem giả & bắn Notification ngay cho `STAMP_PROD_LEAD` + `ANTI_FRAUD_INVESTIGATOR`.
3. **`RULE-03` (Phát hiện Impossible Travel GPS)**: Khi có lượt quét mới của cùng `QrId` có tọa độ cách lượt trước $> 100\text{ km}$ và vận tốc ước tính $> 150\text{ km/h}$ (hoặc $> 4$ thiết bị khác nhau trong 24h) → tự cộng điểm rủi ro, nếu `Score >= 75` tự động đóng băng quay thưởng + cảnh báo `CRITICAL` (SLA 2 giờ).
4. **`RULE-04` (Cảnh báo Lấn vùng Độc quyền)**: Khi tem có `AssignedAreaCode` được kích hoạt hoặc quét lặp đi lặp lại tại `ProvinceCode` không thuộc phạm vi `Map_CustomerAndArea` (hoặc cách tọa độ đại lý $> \text{MaxRadiusKm}$) → tự tạo `TerritoryIntrusionAlert` cho `SALES_CHANNEL_MGR` & `ANTI_FRAUD_INVESTIGATOR`.
5. **`RULE-05` (Chặn Duyệt Xuất kho Thiếu Tem / Sai Vùng)**: Khi duyệt `InvFInventoryOut`: tự chặn nếu số lượng tem quét gán (`InvFInventoryOutQR` + bung từ Carton/Box) $\ne$ tổng `Details.Qty`, hoặc đại lý đích đang bị trạng thái `CreditHold` / `FraudSuspended`.
6. **`RULE-06` (Tự động Hạch toán Kho & Đóng dấu Tem khi Duyệt Nhập/Xuất)**: Duyệt `InvFInventoryIn` tự cộng tồn kho Lô/Serial và chuyển tem → `InStock`; duyệt `InvFInventoryOut` tự trừ tồn kho FEFO và đóng dấu `AssignedDealerCode` + `AssignedAreaCode` lên từng tem con.
7. **`RULE-07` (Tự động Hủy Phôi Hỏng & Cảnh báo Hao hụt Xưởng)**: Import file lỗi in ấn (`ImportErrorData`) tự chuyển tem → `SpoiledVoid`; nếu `SpoilageRate > 2%` trong đợt sinh tem → khóa thanh quyết toán xưởng và gửi yêu cầu duyệt KCS.
8. **`RULE-08` (Tự động Sinh Hóa đơn TT78 & Cộng Hạn mức khi Thanh toán)**: Khi đơn mua gói bản quyền hoặc đơn đặt tem được xác nhận `PAID` → tự cộng `StampQuota`, tự sinh bản nháp/phát hành `InvoiceInvoice` XML TT78 2.1.0 + gửi email hóa đơn cho khách.
9. **`RULE-09` (Đổi Tem Bảo hành RMA 1-đổi-1 Nguyên tử)**: Khi phiếu RMA chọn phương án Đổi mới được duyệt → trong 1 transaction: đổi tem cũ sang `WarrantyVoid`, kích hoạt tem thay thế mới kế thừa ngày mua hoặc cấp hạn mới, đồng bộ webhook tới `MiniService`.
10. **`RULE-10` (Cảnh báo Sớm Hạn mức & Leo thang SLA)**: Job nền mỗi 15 phút quét: (a) `RemainingQuota < 10%` gửi cảnh báo gia hạn; (b) `FraudAlertCase`, `CreditHold`, `RmaTicket` quá SLA 50% gửi nhắc lần 1, quá 100% leo thang cấp quản lý trực tiếp.

---

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Khung Pháp lý / Chuẩn Kỹ thuật | Yêu cầu Thực thi Bắt buộc trong `MiniStamp` |
|---|---|
| **1. Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân (PDPD)** | • **Consent Management**: Trang kích hoạt bảo hành công khai BẮT BUỘC hiển thị checkbox đồng ý thu thập SĐT & vị trí GPS, lưu bản ghi `PiiConsentLog` (IP, Timestamp, PolicyVersion, ConsentFlags).<br>• **Data Minimization & Masking**: API tra cứu công khai chỉ trả SĐT che (`091****678`), không trả họ tên/địa chỉ/email chủ sở hữu; ẩn tọa độ GPS chính xác của cá nhân khỏi các vai trò không có thẩm quyền điều tra.<br>• **Quyền xóa/ẩn danh**: Cung cấp luồng ẩn danh dữ liệu cá nhân (`AnonymizeUser`) khi hết thời hạn bảo hành + thời hiệu lưu trữ theo yêu cầu công dân. |
| **2. Nghị định 70/2025/NĐ-CP (sửa NĐ 123/2020) & Thông tư 78/2021/TT-BTC (XML 2.1.0 + Hilo CQT)** | • Doanh thu bán gói bản quyền và bán tem vật lý phải sinh **XML chuẩn TT78 2.1.0** đầy đủ `<TTChung>`, `<NDHDon>`, `<NBan>`, `<NMua>`, `<DSHHDVu>`, `<TgTTTBChu>` (đọc số tiền thành chữ tiếng Việt chuẩn xác).<br>• Ký số **XAdES-BES** (hỗ trợ chứng thư số doanh nghiệp `Mst_NNT.CANumber`), tích hợp API đẩy hóa đơn UAT/Production sang hệ thống CQT/Hilo (`*.hilo.com.vn`), kèm modal xem XML & kiểm tra 12 tiêu chí trước khi ký.<br>• Nút **`XML TT78 / Hilo`** hiển thị ngay trên thanh công cụ chính & từng dòng hóa đơn. |
| **3. Luật Bảo vệ Quyền lợi Người tiêu dùng 2023 & Thông tư 02/2024/TT-BKHCN (Truy xuất Nguồn gốc)** | • Chuẩn hóa dữ liệu truy xuất theo **CTE (Critical Tracking Events)** & **KDE (Key Data Elements)** (`Mst_CTE`, `Mst_KDE`, `Event_Event`) gắn định danh **GTIN / SSCC-18** theo chuẩn GS1.<br>• Hỗ trợ **Cảnh báo Thu hồi Sản phẩm Lỗi (Product Recall)**: khi nhà sản xuất phát hiện lỗi lô SX (`LotNo`), mọi người tiêu dùng đã kích hoạt bảo hành thuộc lô đó nhận thông báo thu hồi qua SMS/Email/InApp và thấy băng rôn cảnh báo đỏ khi quét QR. |
| **4. An toàn Thông tin, Hạ tầng Cloud & Vệ sinh Thương hiệu** | • **Chống đoán mã & Brute-force**: Bổ sung HMAC signature `s=` trong QR URL, Rate Limit theo IP + DeviceFingerprint, khóa kích hoạt sau 5 lần sai PIN.<br>• **Thuần hóa Thương hiệu**: Xóa sạch 100% 8 vị trí còn sót chuỗi thương hiệu cũ trong code dịch vụ (`InBrandBizService.cs`, `TurboBWave3/9/11Service.cs`), mã giảm giá mẫu phải tạo bảng động sạch sẽ.<br>• **Khắc phục Proxy HTTPS & Chống OOM 512MB**: Bổ sung `app.UseForwardedHeaders(...)` trong `Program.cs` để QR URL sinh ra luôn là `https://`; thay `QuestPDF` bằng **`PdfSharpCore`** thuần managed C# (0 MB SkiaSharp native) + tối ưu `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`). |

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (EXECUTION BLUEPRINT — WAVE 1 / 2 / 3)

### 6.1. Thay đổi Lược đồ CSDL (`DB Schema Delta`)

| Bảng / Thực thể | Hành động | Các Cột / Ràng buộc Bổ sung Chính |
|---|---|---|
| **`Stamps` & `InvInventoryVerifiedIDs`** | **Hợp nhất / Đồng bộ 1-1** | Bổ sung trên `Stamps`: `VerifiedIdRef` (FK nullable→`InvInventoryVerifiedIDs.Id`), `QrSignature` (HMAC-8 chars), `PinHash`, `PinSalt`, `PinFailedCount`, `PinLockedUntilUtc`, `BoxNo`, `CartonNo`, `AssignedDealerCode`, `AssignedAreaCode`, `DispatchedAtUtc`, `ActivatedChannel` (`QR_WEB`/`DEALER_TBH`/`API_SHOWROOM`), `ActivatedProvinceCode`, `FraudRiskScore`, `Status` mở rộng đủ 9 trạng thái (thay enum 3 giá trị hiện tại). |
| **`InvGenTimes` & `StampBatches`** | **Liên kết Chặt** | Bổ sung `StampBatch.GenTimesId` (FK), `WorkShopCode`, `PrintTempCode`, `QuotaReserved`, `SpoiledCount`, `Status` (`Draft`/`Approved`/`Printing`/`Completed`/`Revoked`). |
| **`ScanLogs` & `SearchGPSSearches`** | **Hợp nhất Dấu vết Quét** | Bổ sung `Latitude` (`decimal(9,6)`), `Longitude` (`decimal(9,6)`), `ProvinceCode`, `DeviceFingerprint`, `UserAgent`, `IsVpnOrProxy`, `VelocityKmh`, `DistanceFromAssignedKm`, `RiskScore`, `RiskFlagsJson`, `VerifyOutcome`. |
| **`InvInventoryCartons`** | **Tạo mới** | `CartonNo` (PK), `QR_CartonNo` (Unique), `GenTimesNo`, `InvCode`, `BoxCapacity`, `UnitCountTotal`, `FlagUsed`, `FlagMap`, `Status`, `OrgId`. |
| **`InvFMoveOrds` & `InvFMoveOrdDtls`** | **Tạo mới** | `MoveOrdNo` (PK), `FromInvCode`, `ToInvCode`, `Status` (`Draft`/`InTransit`/`Received`/`DiscrepancyHold`), `CarrierInfo`, `DispatchedAt`, `ReceivedAt`, `ReceivedBy`. |
| **`FraudAlertCases` & `FraudCaseActions`** | **Tạo mới** | `CaseNo` (PK), `QrId`, `BatchCode`, `AlertType` (`IMPOSSIBLE_TRAVEL`/`TERRITORY_INTRUSION`/`UNRELEASED_SCAN`/`PIN_BRUTE_FORCE`), `Severity`, `RiskScore`, `Status`, `AssignedToUser`, `SlaDueAtUtc`, `DealerCodeSuspect`, `ResolutionCode`, `EvidenceJson`. |
| **`WarrantyClaimTickets` & `RmaSwaps`** | **Tạo mới** | `TicketNo` (PK), `QrId`, `ProductCode`, `SerialOrVin`, `CustomerPhone`, `IssueCategory`, `WarrantyEligible`, `Status`, `TechnicianCode`, `SlaDueAtUtc`, `ResolutionType` (`REPAIR`/`SWAP_NEW`/`REJECT`), `ReplacementQrId`, `RepairCost`. |
| **`MstDealers`, `InosDiscountCodes`, `MstSuppliers`, `MstCountries`** | **Mở rộng / Tạo mới** | Thêm `MaxRadiusKm`, `CoordinatesLat`, `CoordinatesLng`, `CreditLimit`, `CurrentDebt`, `FlagFraudSuspended` trên `MstDealers`; bảng mã giảm giá động `InosDiscountCodes`; bảng `MstSuppliers`, `MstCountries`. |
| **`PiiConsentLogs` & `AuditTrailEvents`** | **Tạo mới** | Lưu vết đồng ý dữ liệu cá nhân theo NĐ 13/2023 và Audit Log bất biến mọi hành động phê duyệt/thu hồi/hủy hóa đơn (`BeforeJson`, `AfterJson`, `Actor`, `Ip`, `TraceId`). |

---

### 6.2. Danh mục API Endpoints Mới & Nâng cấp (`/api/v1/...`)

1. **Bảo mật & Xác thực**:
   - Toàn bộ Controller nghiệp vụ gắn `[Authorize]` + `[RequirePermission("OBJECT_CODE", "FUNC_CODE")]`.
   - `POST /api/v1/auth/session` (đổi token `MiniSSO` OIDC sang phiên làm việc kèm danh sách `Permissions` & `AllowedInventories`).
2. **Phát hành Tem Thống nhất & Đóng gói 3 cấp**:
   - `POST /api/v1/stamps/batches/unified` (kiểm tra `QtyLicense`, tạo `InvGenTimes` + `StampBatch` + N bản ghi hợp nhất `Stamp` & `InvInventoryVerifiedID` & `InvInventorySecret`).
   - `POST /api/v1/stamps/batches/{id}/report-spoilage` (nhập tem lỗi xưởng in → chuyển `SpoiledVoid`, tính hao hụt, sinh lệnh bù nếu cần).
   - `POST /api/v1/packaging/cartons/generate`, `POST /api/v1/packaging/pack-boxes-to-carton`, `GET /api/v1/packaging/tree/{code}` (truy ngược Carton ↔ Box ↔ Unit ID).
3. **Kho vận & Xuất chéo Có Kiểm soát**:
   - `POST /api/v1/warehouse/move-orders`, `POST /api/v1/warehouse/move-orders/{no}/dispatch`, `POST /api/v1/warehouse/move-orders/{no}/receive`.
   - Nâng cấp `POST /api/v1/inventory-in/{id}/approve` (cộng `InvInventoryBalance*`, cập nhật tem `InStock`) & `POST /api/v1/inventory-out/{id}/approve` (kiểm tra hạn mức nợ đại lý, kiểm tra khớp 100% QR/Carton, trừ tồn FEFO, đóng dấu `AssignedDealerCode` & `AssignedAreaCode` cho tem).
   - `POST /api/v1/inventory-out/{id}/reverse` (đảo ngược phiếu xuất kèm guard chưa kích hoạt).
4. **Cổng Công khai Chống giả, Kích hoạt & Hậu mãi (Public + TBH)**:
   - `POST /api/v1/public/verify` (nhận `qrId`, `sig`, `lat`, `lng`, `deviceFingerprint`, chạy `FraudRiskEngine`, trả kết quả + mức độ tín nhiệm + thông tin CTE/KDE).
   - `POST /api/v1/public/activate` (yêu cầu `qrId`, `pin`, `phone`, `otpCode?`, `consentAccepted = true`, đối chiếu `PinHash`, khóa sai 5 lần, ghi `PiiConsentLog`, kích hoạt BH + cộng điểm Loyalty).
   - `POST /api/v1/warranty/activate-tbh` (kích hoạt hộ qua tổng đài/đại lý với OTP khách hàng).
   - `POST /api/v1/warranty-claims`, `POST /api/v1/warranty-claims/{no}/resolve-swap` (xử lý RMA & đổi mới 1-1).
5. **Điều tra Lấn vùng, Hóa đơn TT78 & Báo cáo Live BI**:
   - `GET /api/v1/fraud-cases`, `POST /api/v1/fraud-cases/{id}/investigate`, `POST /api/v1/fraud-cases/{id}/revoke-range`.
   - `GET /api/v1/invoices/{code}/xml-tt78`, `POST /api/v1/invoices/{code}/sign-and-send-hilo`, `POST /api/v1/invoices/{code}/adjust-replace`.
   - `GET /api/v1/analytics/bi/{reportKey}` (14 endpoint truy vấn live cho BI, hỗ trợ phân trang `15/25/50` và xuất thẳng `.xlsx` / `.pdf`).

---

### 6.3. Lộ trình Triển khai React SPA & Hạ tầng Theo 3 Sóng (Wave 1 / 2 / 3)

| Giai đoạn | Trọng tâm Triển khai | Đầu ra Đo lường Được (Definition of Done) |
|---|---|---|
| **WAVE 1**<br>*(Tuần 1–2: Vá Lỗ hổng Chống giả, Bảo mật & Thuần React SPA)* | 1. **Thuần React SPA 100%**: Chuyển `/Verify` sang React `PublicVerifyPage.jsx`; xóa toàn bộ `wwwroot/screens/*.html` (214 file) & `Views/**/*.cshtml` (291 file); bỏ link `213 Screens` trên Topbar.<br>2. **Khóa Bảo mật & Auth**: Bật `[Authorize]` + `SysAccess` policy trên 100% API quản trị; loại bỏ 8 chuỗi thương hiệu cũ; thêm `UseForwardedHeaders` trong `Program.cs`.<br>3. **Hợp nhất Lõi Tem + PIN Hash + GPS**: Hợp nhất tra cứu công khai giữa `Stamp` và `InvInventoryVerifiedID`; bắt buộc `PinHash` khi kích hoạt + thu thập GPS/Consent NĐ 13/2023; gỡ bỏ trần `Math.Min(input.Qty, 20)`.<br>4. **An toàn Render 512MB & TT78**: Thay `QuestPDF` bằng **`PdfSharpCore`**; chuẩn hóa `Dockerfile` (`GCHeapHardLimit=0x10000000`, `DOTNET_PROCESSOR_COUNT=1`); bổ sung xuất **XML TT78 2.1.0 + nút `XML TT78 / Hilo`** trên Toolbar/Hóa đơn. | • `0` file HTML tĩnh / Razor UI.<br>• `100%` API admin yêu cầu Auth & Role.<br>• Tem sinh từ cả 2 luồng đều xác thực được trên `/verify` với kiểm tra PIN + GPS.<br>• Xuất `.xlsx` (`PK`), `.pdf` (`%PDF-` tiếng Việt chuẩn bằng `PdfSharpCore`), `<HDon` TT78 `200 OK` không OOM. |
| **WAVE 2**<br>*(Tuần 3–4: Đóng gói 3 cấp, Kho Vận Chặt chẽ, Lấn vùng GPS & Full Master 1:1)* | 1. **Màn hình Master Data 1:1 Đầy đủ**: Xây dựng 12 màn hình Master còn thiếu (`M01–M12` như `MstDealer`, `MstWorkShop`, `InvCarton`, `MapCustomerAndArea`, `ExchangePolicy`, `DiscountCode`, `NotifyMatrix`...) và nâng cấp đủ cột 1:1 cho `48` màn hình trong `catalogRegistry.js` (xóa hoàn toàn `cols: 0`), phân trang `15/25/50` + Export Excel/PDF từng bảng.<br>2. **Chuỗi Kho & Đóng gói 3 cấp**: Trang React chuyên biệt `Packaging3TierPage.jsx` (`Carton → Box → Unit ID`), `WarehouseMoveOrdersPage.jsx` (`MoveOrd`), nối bút toán thật vào `InvInventoryBalance*`, khóa duyệt xuất khi thiếu QR hoặc đại lý quá hạn nợ.<br>3. **Phòng Điều hành Chống giả (`FraudWarRoomPage.jsx`)**: Chấm điểm `FraudRiskScore`, bắt Impossible Travel & Lấn vùng Haversine, quy trình điều tra & thu hồi khẩn cấp theo SLA 2h. | • **60+** màn hình Master SPA đủ 100% cột thật & CRUD xuống DB.<br>• Duyệt nhập/xuất cập nhật tồn kho Lô/Serial real-time và đóng dấu vùng phân phối xuống từng tem.<br>• Tự động tạo `FraudAlertCase` và đóng băng tem nghi vấn trong `< 1 giây`. |
| **WAVE 3**<br>*(Tuần 5–6: Bảo hành RMA, Live BI Dashboard & Tối ưu Liên ứng dụng)* | 1. **Cổng Hậu mãi & Bảo hành RMA (`WarrantyRmaPage.jsx`)**: Tiếp nhận sự cố theo QR/VIN, kiểm tra lịch sử chống giả, đổi mới 1-1 (`Void` tem cũ + cấp tem mới), quản lý kích hoạt hộ TBH & đánh giá sản phẩm xác thực (`ProductRating`).<br>2. **Trung tâm Live BI (`ReportsHubPage.jsx` Nâng cấp)**: Thay toàn bộ 25 báo cáo tĩnh bằng **14 Báo cáo Live BI** có biểu đồ, bản đồ nhiệt GPS, tổng hợp chân bảng, drill-down 4 cấp và bảng AR Aging / Margin đa chiều.<br>3. **Automation Rules & Cross-App Sync**: Kích hoạt 10 Rule tự động + SLA Job nền; đồng bộ 2 chiều ổn định với `MiniWMS`, `MiniShowroom`, `MiniService`, `MiniPIM`, `QinvoiceLite/Hilo`. | • `0` bảng báo cáo tĩnh giả.<br>• Chu trình khép kín hoàn chỉnh: **Bản quyền → Sản xuất tem → Đóng gói 3 cấp → Kho → Đại lý → Quét GPS/PIN → Bảo hành RMA → Hóa đơn TT78 → BI Live**.<br>• Kiểm định Headless Chrome `1440×900` đạt `0` console/HTTP error, không tràn ngang trên toàn bộ 60+ route React. |
