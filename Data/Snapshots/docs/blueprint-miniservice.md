# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN — `MiniService` (QUẢN TRỊ DỊCH VỤ XƯỞNG Ô TÔ)

> **Phạm vi kiểm định:** Đọc trực tiếp toàn bộ mã nguồn `MiniService` (`Models/`, `Data/`, `Controllers/`, `Endpoints/`, `Services/`, `clientapp/src/`, `wwwroot/`, `Views/`, `MiniService.Tests/`) và đối chiếu trực tiếp với hệ thống gốc `2023.H.CarServices`. Tài liệu này là thiết kế đích cho kiến trúc **100% Pure React SPA + .NET 8**, bảo đảm khả năng vận hành xưởng dịch vụ ô tô tiêu chuẩn đại lý 3S, tương thích **Render Free 512MB RAM**, tuân thủ pháp luật Việt Nam 2026 (TT78 2.1.0 + Nghị định 70/2025/NĐ-CP) và sạch hoàn toàn dấu vết thương hiệu/giao diện di sản.

---

## 1. HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN PHÊ BÌNH (AS-IS AUDIT)

### 1.1. Định lượng Mã nguồn Thực tế (Đã xác minh trực tiếp)

| Thành phần kiến trúc | Số lượng thực tế tại `MiniService` | Đối chiếu hệ thống gốc `2023.H.CarServices` | Ghi chú hiện trạng |
|---|---:|---:|---|
| **Model Files / Entity Classes (`DbSet<T>`)** | **16** file / **141** entity classes + **3** enums (`ROStatus`, `LineType`, `PayMethod`) | **625** model files (`Models/*`) | Phủ rộng tên bảng, nhưng thiếu các bảng liên kết cân bằng kho/snapshot/phê duyệt/outbox. |
| **Controllers & Route Actions** | **118** controller `.cs` (**171** classes) · **1,324** `[Http*]` actions + **13** Minimal APIs = **1,337** HTTP routes | **187** WebAPI Controllers | **0** attribute `[Authorize]` trên toàn bộ `118` controllers, `Program.cs` & `Endpoints/`. |
| **Service Layer (`Services/*.cs`)** | **102** files (**335** public classes/DTOs) | Lớp `BizCarSv` / `Backend` | Chia 3 lớp chồng chéo: Legacy (`RoService`, `InventoryService`), Canonical (`SerRoCanonicalService`), Wave 15–16 (`TurboBWave*`). |
| **React SPA (`clientapp/src/`)** | **8** page components (`DashboardPage`, `RepairOrdersPage`, `AppointmentsPage`, `CustomersCarsPage`, `InventoryStockPage`, `WarrantyPage`, `ReportsHubPage`, `GenericModulePage`) + `LoginScreen` (`App.jsx`) | Giao diện MVC Razor cũ | Workspace hiển thị **`168` màn hình** (`6` tuyến nghiệp vụ chính + **`110`** catalog modules + **`52`** báo cáo theo `App.jsx:85`). |
| **Catalog Master Registry (`catalogRegistry.js`)** | **110** modules trong **5** nhóm | Hàng trăm màn hình danh mục & vận hành | **37/110** module có **`fields: []`** (0 cột cấu hình), **36** thiếu `createPath`, **34** thiếu `updatePath`, **63** thiếu `deletePath`. |
| **Báo cáo (`reportsCatalog.js`)** | **52** báo cáo (`W1: 13`, `W2: 15`, `W3: 15`, `W4: 9`) | Bộ báo cáo quản trị đại lý | Nhiều công thức bị stub (`sumCost = 0m`), UI cắt cứng `rows.slice(0, 100)`, thiếu biểu đồ & drill-down. |
| **Di sản HTML tĩnh & Razor vi phạm chuẩn** | **171** file `.html` trong `wwwroot/` + **10** file `.cshtml` trong `Views/` | WebMVC Razor | `DashboardPage.jsx:155` còn `<a href="/screens/index.html">`, `MiniService.csproj:12` còn `Razor.RuntimeCompilation`. |
| **Bộ Kiểm thử (`MiniService.Tests/`)** | **29** file `.cs` / **155** `[Fact]`/`[Theory]` | — | Chủ yếu test đơn lẻ endpoint/happy-path, chưa cover liên kết E2E kho – RO – kế toán – bảo hành. |

### 1.2. Chấm điểm Trưởng thành Nghiệp vụ: **`4.2 / 10`**

| Trụ cột đánh giá | Điểm (/10) | Hiện trạng cốt lõi |
|---|---:|---|
| 1. Độ phủ Domain Schema & API Surface | 7.5 | Có 141 entity & 1,337 route phủ đủ từ khóa nghiệp vụ (Đặt hẹn, Tiếp nhận, RO, Kho PT, Bảo hành, CSKH). |
| 2. Luồng Nghiệp vụ E2E & Máy trạng thái | 3.5 | Có hàm chuyển trạng thái nhưng **đứt gãy liên hoàn**: RO đi hết quy trình không cần gán KTV/Khoang, không cần xuất kho thật. |
| 3. Kiểm soát Kho Phụ tùng & Giá vốn | 3.0 | Thiếu `Ser_Inv_StockBalance` theo kho × vị trí; nhập kho ghi đè `part.Cost = d.Price` thay vì Bình quân gia quyền. |
| 4. Phân quyền Bảo mật & RBAC | 0.5 | **0 `[Authorize]`**, đăng nhập giả lập `localStorage` (`miniservice_session_v1`), `Actor` fallback về `"api"`. |
| 5. Màn hình Master Data 1:1 | 4.0 | `GenericModulePage.jsx` cắt `keys.slice(0, 8)`, khóa cứng `ft_PageSize: 15`, 37/110 module rỗng cấu hình cột. |
| 6. Quyết toán Đa bên & Công nợ | 3.5 | Tồn tại 3 luồng quyết toán xung đột (`RoService`, `InventoryService`, `SerPaymentService`), UI hardcode giảm giá `= 0`. |
| 7. Báo cáo Quản trị & BI Đa chiều | 2.5 | Báo cáo doanh thu gán cứng `const decimal sumCost = 0m;`, cắt `100` dòng trên client, thiếu hiệu suất KTV/Khoang/SLA. |
| 8. Kiến trúc Thuần React SPA & Render 512MB | 4.5 | Còn 171 `.html` + 10 `.cshtml`, tiền tố CSS di sản (49 lần ở `App.jsx` & `styles.css`), dùng `QuestPDF` (rủi ro OOM native). |

### 1.3. Chẩn đoán 8 Lỗ hổng Nghiệp vụ Nghiêm trọng (Gắn chứng cứ mã nguồn)

1. **Vô hiệu hóa Xác thực & Phân quyền (Zero Security Enforcement):**
   - Toàn bộ `118` file controller và `Endpoints/` có **0** `[Authorize]`. Bất kỳ request nặc danh nào đều có thể xóa RO, duyệt chi, nhập kho hoặc chỉnh sửa hóa đơn.
   - `App.jsx:63-112` (`LoginScreen`) chỉ lưu object `{ userName, dealerCode, role }` vào `localStorage` (`miniservice_session_v1`), không gọi API xác thực mật khẩu/JWT. `SerROApiController.cs:16` lấy `Actor => User?.Identity?.Name ?? User?.FindFirst("sub")?.Value ?? "api"`, dẫn tới mọi nhật ký vận hành đều mất dấu vết trách nhiệm pháp lý.
   - `SysUser`, `SysGroup`, `SysObject`, `MapSGSO`, `MapSGSU` chỉ là bảng CRUD trang trí, không nối vào ASP.NET Authorization Policy hay Middleware.

2. **Đứt gãy Tuyệt đối giữa RO – Điều phối Khoang – Phân công KTV – Xuất kho Phụ tùng:**
   - **Đặt hẹn (`SerAppService.CreateDLAsync`):** Khi tạo lịch hẹn có `CavityID`, hệ thống chỉ tra cứu tên khoang (`SerAppService.cs:330-335`) mà **không kiểm tra trùng khung giờ (`AppDateTimeFrom` + duration)** trên `SerCavity` và **không kiểm tra ngày nghỉ/ca làm việc** trong `MstCalendar`.
   - **Lập & Thực hiện RO (`SerRoCanonicalService.UpdateROAsync`):** RO chuyển `HRO -> INGA -> RPRD -> CEND -> PAID -> FNS` **không yêu cầu bản ghi phân công `SerAssignmentWork`**, không khóa trạng thái bận của `SerCavity`, và không kiểm tra giao cắt ca của KTV. Ở UI, `RepairOrdersPage.jsx:814` còn gán cứng `engineer: h.engineer || 'KTV01'`.
   - **Xuất kho & Giá vốn (`SerRoCanonicalService` & `SerInvStockInService`):** RO có dòng vật tư (`LineType.Part`) vẫn chuyển `RPRD -> CEND -> PAID -> FNS` trơn tru dù **chưa hề có phiếu `SerInvStockOut` hoàn tất** (`Finished` / `Executed`) hay tồn kho thực tế bằng `0`. Hơn nữa, `SerInvStockInService.cs:441` ghi đè thẳng `if (d.Price > 0) part.Cost = d.Price;` (mất giá vốn lịch sử, sai lệch nếu `RejectAsync` phiếu nhập), và thiếu hoàn toàn bảng **`Ser_Inv_StockBalance`** (`StockNo × LocationId × PartId`) như `2023.H.CarServices`.

3. **Thiếu Toàn bộ Luồng Ngoại lệ, Phê duyệt & Đóng vòng Vòng đời RO:**
   - **Phê duyệt Phát sinh (`FlagAccrual = "1"`):** `SerRoCanonicalService.cs:1643, 1676, 1712, 1744` chỉ lưu chuỗi cờ `"0"`/`"1"` trên `ROLine`, không có bảng yêu cầu phát sinh, không chụp snapshot báo giá gốc (`Ser_ROSnapshot`), không có bước gửi link/OTP xin khách hàng hoặc Giám định viên Bảo hiểm duyệt trước khi KTV được làm thêm.
   - **Tạm dừng (`FlagPause`) & Xe ra/vào xưởng ngoài (`FlagBackLSC`):** Chỉ tồn tại dạng cột văn bản trên `RepairOrder` (`SerRoCanonicalService.cs:790, 1562, 1588`), không có API/UI ghi nhận lý do dừng, không đóng băng đồng hồ SLA trong lúc chờ duyệt bảo hiểm/chờ khách quyết định.
   - **KCS Từ chối (QC Fail / Rework):** `UpdateStatusToCheckEndAsync` (`SerRoCanonicalService.cs:841-860`) chỉ có đường một chiều `RPRD -> CEND`. Nếu KCS phát hiện lỗi kỹ thuật hay vết xước sau sửa, không có đường quay lui `RPRD/CEND -> INGA` kèm lý do lỗi (`Ser_MST_ROComplaintDiagnosticError`) để trừ điểm `FTFR`.
   - **Nhật ký RO (`SerROHistory`):** Dù tồn tại bảng lịch sử trạng thái, `SerRoCanonicalService` và `RoService` **không ghi** bản ghi audit cho các bước chuyển trạng thái (`CRE -> HRO -> INGA -> ...`).
   - **Kết thúc Giao xe (`UpdateStatusToFinishedAsync` — `SerRoCanonicalService.cs:938-953`):** Khi giao xe `FNS`, hệ thống không tự động sinh bản nháp Yêu cầu Bảo hành (`SerROWarrantyReport`) cho dòng `LineType = Warranty`, không tự động sinh ticket CSKH `24h` (`SerCustomerCare24h`), `72h` (`SerCustomerCare72h`) và `Mace` (`SerCustomerCareMace`), còn `RepairOrdersPage.jsx:860` hardcode lịch nhắc bảo dưỡng `+ 90 ngày` thay vì đọc định mức từ `SerMstROMaintanceSetting`.

4. **Ba Luồng Quyết toán Xung đột & Stub Khuyến mãi / Loyalty:**
   - Tồn tại 3 luồng thu tiền không đồng bộ: (a) `RoService.TransitionAsync(ROStatus.Paid)` gọi HTTP sang `MiniTVAN`/`MiniLoyalty` nhưng **không tạo** bản ghi `Payment` hay `SerPayment`; (b) `InventoryService.SettleAsync` tự tạo `Payment` + `StockOut` cũ bỏ qua `SerInvStockOut`; (c) `SerPaymentService` (`SerDebitPaymentCore.cs:164`) chỉ phân bổ FIFO vào `SerCusDebit`.
   - `RepairOrdersPage.jsx:871` hardcode `amountDiscountOther: 0, amountFromMC: 0`, không có màn hình chia hình thức thanh toán (Tiền mặt / Chuyển khoản VietQR / Thẻ / Công nợ BH / Điểm Loyalty / Voucher).
   - `SerROApiController.cs:55-82` (`MapQueryDealerMemberCreate`, `Crd_CardGetForPromotion`, `DealUsePromotionSave`) là **stub rỗng cục bộ**, luôn trả về mảng khuyến mãi rỗng (`Array.Empty<object>()`) thay vì truy vấn thẻ/voucher thật hoặc nối `MiniLoyalty`.

5. **Sai lệch Nghiêm trọng Số liệu Báo cáo Tài chính & Hóa đơn Điện tử:**
   - `TurboBWave4ReportServices.cs:905` (`SerROReportResultRevenue`) gán cứng **`const decimal sumCost = 0m;`** và tính `var profit = serPrice + partOut - partIn - sumCost;` — làm phình giả tạo lợi nhuận 100% doanh thu phụ tùng & không trừ giá vốn nhân công/chiết khấu.
   - `IntegrationService.cs:50` gán cứng **`vatRate = 10m`** khi phát hành hóa đơn sang `MiniTVAN`, vi phạm quy định thuế GTGT đa mức (nhóm 8% theo Nghị quyết giảm thuế vs 10% không được giảm) và không có cơ chế `Outbox` chống mất đồng bộ khi `MiniTVAN` timeout, không có luồng hủy/điều chỉnh hóa đơn điện tử theo `04/SS-HĐĐT` (Nghị định 70/2025/NĐ-CP).

6. **Màn hình Master Data Nông cạn & Thiếu Bảng Gốc Quan trọng:**
   - `GenericModulePage.jsx:66` cắt bảng chỉ hiển thị `keys.slice(0, 8)` cột đầu tiên, dòng `49` khóa cứng `ft_PageSize: 15` (thiếu tùy chọn `15 / 25 / 50`), nút Xuất Excel/PDF trên nhiều module chỉ dump dữ liệu trang hiện tại trên client.
   - **37/110** module trong `catalogRegistry.js` có **`fields: []`** (người dùng mở ra thấy màn hình trắng hoặc không thêm/sửa được gì). Thiếu hẳn 7 bảng gốc từ `2023.H.CarServices`: `Ser_Inv_StockBalance`, `Mst_PolicyExpenseType`, `Ser_Mst_ReceptionFAudType`, `Mst_ParamPrivate`, `Crd_Card`, `Crd_Member`, `Crd_MemberVoucher`.

7. **Rủi ro Kiến trúc Thuần React SPA & Render Free 512MB RAM:**
   - Tồn tại **171 file `.html`** tĩnh trong `wwwroot/` và **10 file `.cshtml`** trong `Views/` kèm `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` (`MiniService.csproj:12`), `DashboardPage.jsx:155` trỏ sang `/screens/index.html`.
   - `App.jsx` (49 hit) và `styles.css` (49 hit) chứa tiền tố CSS di sản cần thanh lọc hoàn toàn.
   - `MiniService.csproj:22` dùng `QuestPDF` (`2024.12.3`, nạp native `libSkiaSharp` tốn RAM cao dễ OOM 502/503 trên container Linux Render Free 512MB) thay vì thuần managed **`PdfSharpCore`** + `DejaVu Sans`.
   - `Program.cs` thiếu `app.UseForwardedHeaders(...)` nên sau reverse proxy HTTPS của Render, URL callback/redirect/cookie bảo mật bị nhận nhầm scheme `http`.

---

## 2. TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI, MÁY TRẠNG THÁI & XỬ LÝ NGOẠI LỆ

### 2.1. Sơ đồ Luồng Vận hành End-to-End (Mermaid `flowchart TD`)

```mermaid
flowchart TD
    A["1. Đặt hẹn & Chuẩn bị\n(SerApp + Kiểm tra SerCavity & MstCalendar)"] -->|"Check-in / Walk-in\nĐọc lịch sử xe & Chiến dịch triệu hồi"| B["2. Tiếp nhận Xe & Kiểm tra 360\n(ReceptionF + ODO + Hình ảnh + Đính kèm)"]
    B --> C["3. Khám xe & Lập Báo giá Gốc\n(RO Status: CRE/PRT · Lưu Ser_ROSnapshot v1)"]
    C -->|"KH Ký duyệt báo giá\n& Check tồn kho khả dụng"| D{"4. Duyệt Lệnh SC (HRO)\n& Tình trạng Phụ tùng"}

    D -->|"Thiếu PT: Đặt hàng khẩn\n(SerOrderPart)"| E["W4P: Chờ Phụ tùng\n(Tạm dừng đồng hồ SLA)"]
    E -->|"Nhập kho Khoang/Vị trí\n(SerInvStockIn -> MAC Cost)"| F["HPA: Đủ Phụ tùng\n(Auto-Reserve StockBalance)"]
    D -->|"Đủ PT & Rảnh Khoang"| G["5. Điều phối Khoang & Phân công KTV\n(SerCavity Lock + SerAssignmentWork)"]
    F --> G

    G -->|"Bấm giờ vào khoang\n(Ser_ROTimeLog Start)"| H["INGA: Đang Sửa chữa\n& Xuất kho PT thật (SerInvStockOut)"]
    H -->|"Phát hiện hỏng hóc thêm"| I["Ngoại lệ: Xin duyệt Phát sinh\n(Ser_ROAccrualRequest FlagAccrual=1)"]
    I -->|"KH / Bảo hiểm Duyệt\n(Snapshot v2+)"| H
    I -->|"KH Từ chối phát sinh\nHoặc Chờ quyết định"| J["PAUS / NORE: Tạm dừng\n(Ghi nhận Lý do & Freeze SLA)"]
    J -->|"KH Đồng ý tiếp tục"| H

    H -->|"Xe sơn ngoài / Gia công"| K["BLSC: Chuyển xưởng ngoài\n(Theo dõi Gate-Pass & Công nợ NCC)"]
    K -->|"Nhận lại xe & KCS sơ bộ"| H

    H -->|"KTV Hoàn tất 100% hạng mục\n& Bấm giờ kết thúc"| L["RPRD: Sửa xong Chờ KCS\n(Thu hồi PT thừa nếu có)"]
    L --> M{"6. Kiểm tra Cuối cùng (KCS)\nCheck danh mục an toàn & Chạy thử"}
    M -->|"QC FAIL: Phát hiện lỗi\n(Ghi ComplaintDiagnosticError)"| H
    M -->|"QC PASS\n(Đủ TotalActHours & Lịch nhắc BD)"| N["CEND: Đạt KCS Sẵn sàng Giao xe"]

    N -->|"Chốt 4 nguồn chi trả:\nKH + Bảo hiểm + Bảo hành + Loyalty/Thẻ"| O["7. Quyết toán & Thu ngân (PAID)\n(Split Payment / VietQR / SerCusDebit FIFO)"]
    O -->|"Transactional Outbox\nRetry không mất gói"| P["MiniTVAN: Phát hành HĐĐT TT78 2.1.0\n& MiniLoyalty: Tích/Tiêu điểm"]
    P -->|"Xác nhận thanh toán đủ\nhoặc Gắn công nợ hợp lệ"| Q["8. Giao xe & Đóng Lệnh (FNS)\n(Bàn giao Checklist + HĐĐT)"]

    Q -->|"Tự động nếu có\nLineType = Warranty"| R["Tạo nháp Yêu cầu Bảo hành\n(SerROWarrantyReport -> Duyệt Hãng)"]
    Q -->|"Tự động theo\nSerMstROMaintanceSetting"| S["Tạo Ticket CSKH 24h / 72h / Mace\n& Đặt lịch Nhắc Bảo dưỡng"]

    C -->|"KH Hủy trước khi xuất PT"| X["REJ: Hủy RO\n(Giải phóng giữ chỗ Khoang & PT)"]
    O -->|"Sai sót sau xuất HĐĐT\n(NĐ 70/2025)"| Y["Lập TB 04/SS-HĐĐT & HĐ Điều chỉnh\n(Hoàn tác Kho / Công nợ có Kiểm soát)"]
```

### 2.2. Đặc tả Máy trạng thái Lệnh Sửa Chữa (RO State Machine)

| Trạng thái | Mã Code | Điều kiện Tiền đề (Hard Guard — Bắt buộc ở Server) | Hành động Cho phép Tiếp theo | Tác dụng phụ (Side Effects) & Audit Log |
|---|---|---|---|---|
| **Báo giá Mới / Đã in** | `CRE` / `PRT` | Bắt buộc có `PlateNo`/`VIN`, `CusId`, `ReceptionFNo` (nếu qua tiếp nhận), ODO >= ODO lần gần nhất | `-> HRO`, `-> W4P`, `-> NORE`, `-> REJ` | Tạo **`Ser_ROSnapshot` v1** khi chuyển từ `CRE -> PRT` hoặc `HRO`. Ghi `Ser_ROHistory`. |
| **Chờ Phụ tùng** | `W4P` | Có ít nhất 1 dòng `LineType.Part` có `AvailableQty < RequestQty` | `-> HPA`, `-> NORE`, `-> REJ` | Sinh nháp `SerOrderPart` đặt hàng NCC; **tạm dừng bộ đếm SLA sửa chữa**, bật đếm SLA chờ phụ tùng. |
| **Đủ Phụ tùng** | `HPA` | Toàn bộ PT trên RO có `AvailableQty >= RequestQty` từ phiếu `SerInvStockIn` | `-> HRO`, `-> INGA` | Tự động **giữ chỗ (`ReservedQty`)** trên `Ser_Inv_StockBalance` tránh xuất nhầm sang RO khác. |
| **Đã Lập Lệnh SC** | `HRO` | Đã chọn `LevelOfInspection` (`1/2/3`), `Ser_ROSnapshot` đã khóa ký duyệt khách hàng | `-> INGA`, `-> W4P`, `-> REJ` | Bắn thông báo sang bảng Điều phối Khoang (`Dispatch Board`) chờ Quản đốc gán Khoang & KTV. |
| **Đang Sửa Chữa** | `INGA` | **Bắt buộc** có `SerAssignmentWork` hợp lệ, `CavityId` đang rảnh (không trùng giờ), KTV đang active | `-> PAUS`, `-> BLSC`, `-> RPRD` | Khóa `SerCavity.Status = Busy`, mở bản ghi `Ser_ROTimeLog` (StartAt), mở khóa tạo `SerInvStockOut`. |
| **Tạm Dừng / Chờ Duyệt** | `PAUS` / `NORE` | Có `FlagPause = "1"` + `PauseReasonCode` (`WAIT_ACCRUAL`, `WAIT_INSURANCE`, `NO_CONTACT`) + Ghi chú | `-> INGA`, `-> REJ` | Tạm ngưng đồng hồ SLA xưởng & tính giờ công KTV; phát thông báo nhắc CVDV theo chu kỳ 2h/lần. |
| **Chuyển Xưởng Ngoài** | `BLSC` | Có `FlagBackLSC = "1"`, `VendorId`, `GatePassNo`, ngày dự kiến trả | `-> INGA` | Tạm giải phóng `SerCavity` để nhận xe khác; theo dõi chi phí gia công ngoài (`SubletCost`). |
| **Sửa Xong Chờ KCS** | `RPRD` | **100% `LineType.Labor` có `Status = "1"`**, **100% `LineType.Part` đã được xuất kho đủ qua `SerInvStockOut` (hoặc trả thừa `QtyPay`)**, `TotalActHours > 0` | `-> CEND`, `-> INGA` (nếu QC Fail) | Đóng `Ser_ROTimeLog`, giải phóng khoang `SerCavity` (nếu xe không giữ khoang KCS), gửi hàng đợi KCS. |
| **Đạt KCS (Check End)** | `CEND` | **Bắt buộc** hoàn tất `Ser_ROQcChecklist` bởi role `QCInspector` (khác `Technician`), `AllPassed = true` | `-> PAID`, `-> INGA` (nếu phát hiện lỗi trước giao) | Khóa chỉnh sửa bảng công/vật tư (muốn sửa phải lập Phát sinh/Reopen có quyền `WorkshopForeman`). |
| **Đã Quyết Toán** | `PAID` | Đủ lịch nhắc bảo dưỡng (`ReminderMaintanceDate`, `Km`, `WorkDoneSoon`); Tổng phân bổ 4 nguồn = Tổng sau thuế; Nếu `Khấu trừ Bảo hiểm > 0` phải đính kèm Bảo lãnh BH; Tồn tại chứng từ `SerPayment` hoặc `SerCusDebit` hợp lệ | `-> FNS` | Ghi `SerPayment` + `SerPaymentDetail` (FIFO), ghi **`Ser_OutboxMessage`** gửi `MiniTVAN` (HĐĐT TT78 2.1.0) & `MiniLoyalty` (tích/tiêu điểm). |
| **Hoàn Tất Giao Xe** | `FNS` | `FinishedAt >= CheckEndDate`; Hóa đơn TT78 đã cấp số hoặc nằm trong hàng đợi hợp lệ; Khách đã ký Biên bản Giao xe | *(Trạng thái Cuối)* | **Auto-Trigger:** (1) Nháp `SerROWarrantyReport` nếu có dòng BH; (2) Ticket `SerCustomerCare24h`/`72h`/`Mace`; (3) Cập nhật `Car.Odo`, `Car.NextMaintDate`; (4) Chốt nhật ký `Ser_ROHistory`. |
| **Hủy Lệnh** | `REJ` | Chỉ cho phép trước `RPRD`; Nếu đã xuất PT **bắt buộc đã nhập trả kho 100% (`StockInReturn`)** | *(Trạng thái Cuối)* | Nhả `ReservedQty` trên `Ser_Inv_StockBalance`, giải phóng `SerCavity` & `SerAssignmentWork`, hủy lịch hẹn liên kết (nếu có). |

### 2.3. Ma trận Ngoại lệ & Xử lý Tình huống Phức tạp (Exception Matrix)

| Kịch bản Ngoại lệ | Cách hệ thống xử lý chuẩn Enterprise |
|---|---|
| **1. Phát sinh ngoài Báo giá gốc (`FlagAccrual = "1"`)** | KTV/Quản đốc đề xuất dòng mới trên tablet xưởng → Hệ thống tạo `Ser_ROAccrualRequest` (`Pending`) và **chặn không cho KTV bấm hoàn thành dòng phát sinh / xuất PT** → CVDV gửi báo giá bổ sung kèm ảnh chụp lỗi qua SMS/Zalo/Web Portal có mã xác thực → Khách hàng (hoặc GĐV Bảo hiểm) xác nhận → Tự động lưu `Ser_ROSnapshot` v2 và mở khóa cho xuất kho/sửa tiếp. |
| **2. QC Fail (Không đạt KCS cuối)** | KCS đánh dấu `Fail` trên `Ser_ROQcChecklist`, chọn mã lỗi nguyên nhân (`Ser_MST_ROComplaintDiagnosticError`) và ảnh chụp → Trạng thái trả về `INGA` (gắn cờ `IsRework = true`), gán lại khoang ưu tiên, mở khóa `Ser_ROTimeLog` tái sửa chữa và **trừ KPI `FTFR` (First-Time Fix Rate)** của KTV/Tổ sửa chữa gốc. |
| **3. Phân chia Chi trả 4 Bên & Nợ Bảo hiểm** | Trên cùng một RO đồng thời tồn tại: (a) Hạng mục **Bảo hành Hãng** (`ROLine` BH -> doanh thu nội bộ/hãng chi trả, **không xuất HĐĐT cho KH vãng lai**); (b) Hạng mục **Bảo hiểm** (trừ `MienThuong` + `CheTai` chuyển về phần KH tự trả; phần BH còn lại tự động sinh `SerCusDebit` theo `InsNo` chờ đối soát bảng kê tháng); (c) Hạng mục **Khách tự trả** (chia nhiều phương thức: Tiền mặt + VietQR động đối chiếu webhook + Điểm/Voucher Loyalty + Công nợ cá nhân được Giám đốc DV duyệt hạn mức); (d) **Chiết khấu Khuyến mãi/Thiện chí**. |
| **4. Xuất bổ sung & Trả lại Phụ tùng thừa** | Khi KTV lấy PT nhưng thực tế không dùng (hoặc đổi mã khác): Thủ kho lập phiếu Nhập trả từ RO (`SerInvStockIn` loại `ReturnFromRO`, tham chiếu `StockOutId`), hoàn nguyên đúng số lượng & **đúng đơn giá vốn xuất kho ban đầu** về `Ser_Inv_StockBalance`, sau đó tự động cập nhật giảm số lượng `Part` trên `ROLine`. Cấm thanh toán nếu còn phiếu xuất/trả ở trạng thái `Pending` hoặc `Draft`. |
| **5. Hủy / Điều chỉnh sau khi đã Phát hành HĐĐT (NĐ 70/2025/NĐ-CP)** | Khi RO ở trạng thái `PAID`/`FNS` bị phát hiện sai mã số thuế, sai đơn giá hoặc hoàn dịch vụ: **Cấm sửa trực tiếp `RO`**. Role `Accountant` + `ServiceDirector` kích hoạt quy trình **Điều chỉnh/Thay thế**: Hệ thống khóa RO hiện tại, gọi `MiniTVAN` lập Thông báo `04/SS-HĐĐT` hoặc phát hành Hóa đơn Điều chỉnh tăng/giảm (ghi nhận vào `Ser_EInvoiceDoc`), tạo phiếu hoàn trả `SerPayment` âm đối ứng, giữ nguyên dấu vết kiểm toán bất biến. |
| **6. Outbox & Sự cố Tích hợp Liên ứng dụng** | Các giao dịch liên app (`MiniTVAN` xuất HĐĐT, `MiniLoyalty` cộng/trừ điểm, `MiniParts` đặt hàng khẩn NCC, `MiniShowroom` đồng bộ lịch sử xe bán mới) **không gọi HTTP blocking** làm treo nút Thanh toán. Chúng được ghi cùng DB transaction với `RO` vào bảng **`Ser_OutboxMessage`** (`Pending -> Processing -> Succeeded / DeadLetter`), có Worker retry theo Exponential Backoff (10s, 30s, 2m, 10m) và màn hình Outbox Monitor để kế toán bấm Retry thủ công. |

---

## 3. HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% PURE REACT SPA)

### 3.1. Quy chuẩn Kiến trúc Màn hình Master (Bắt buộc 100% màn hình)
1. **Thuần React Component:** Tuyệt đối xóa bỏ `171` file `.html` tĩnh, `10` file `.cshtml` Razor và link `/screens/index.html`. Toàn bộ danh mục hiển thị trực tiếp trong Sidebar chia theo **7 nhóm nghiệp vụ có ô lọc nhanh**.
2. **Đầy đủ cột nghiệp vụ 1:1 (Không cắt `keys.slice(0, 8)`):** Bảng chính hiển thị tất cả cột nghiệp vụ quan trọng (hỗ trợ ghim cột mã/tên, ẩn/hiện cột nâng cao), không dùng bảng stub `Mã / Tên / Trạng thái`.
3. **Phân trang Server-side chuẩn `15 / 25 / 50`:** Mặc định 15 dòng, có dropdown chuyển `15 / 25 / 50 dòng/trang` và nhãn `Trang X / Y · Tổng N bản ghi` truyền `ft_PageIndex` & `ft_PageSize` lên DB.
4. **CRUD Thật + Kiểm soát Toàn vẹn Tham chiếu:** Validation đầu vào theo đúng rule (biển số, VIN 17 ký tự, MST 10/13 số, SĐT VN), Confirm trước khi xóa, **chặn xóa cứng** nếu bản ghi đang được tham chiếu ở RO/Kho/Công nợ (tự động đề xuất chuyển `FlagActive = "0"`).
5. **Nút Xuất ngay trên Toolbar & Header Chính:** Nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** nằm cố định trên **Header trang chủ** (xuất tổng hợp/chứng từ đang xem) **VÀ** trên từng màn hình Master (xuất toàn bộ kết quả theo bộ lọc đang chọn ở server, không phải cắt trang hiện tại).

### 3.2. Nhóm A — 8 Danh mục Trọng yếu Bị thiếu từ Gốc `2023.H.CarServices`

| STT | Tên Entity / Master (1:1 với hệ thống gốc) | Cột Dữ liệu Bắt buộc (Exact DB Columns) | Khóa Ngoại (FK) & Logic Nghiệp vụ |
|---:|---|---|---|
| 1 | **`Ser_Inv_StockBalance`** *(Tồn kho Chi tiết theo Kho × Vị trí × Phụ tùng)* | `StockBalanceId`, `DealerCode`, `StockNo`, `StockName`, `LocationId`, `LocationCode`, `LocationName`, `PartId`, `PartCode`, `VieName`, `Unit`, `VAT`, `InStockQuantity`, `ReservedQuantity`, `AvailableQuantity` (`= InStock - Reserved`), `MovingAvgCost`, `MinStockLevel`, `MaxStockLevel`, `LastStockInDate`, `LastStockOutDate` | FK -> `SerInvStock(StockNo)`, `SerInvStockLocation(LocationId)`, `Part(PartId)`. Bắt buộc dùng khóa lạc quan (`RowVersion`) khi trừ/giữ chỗ tồn kho. |
| 2 | **`Mst_PolicyExpenseType`** *(Chính sách Tích điểm & Xét hạng theo Nguồn Chi phí)* | `PolicyExpenseTypeNo`, `NetworkId`, `ExpenseType` (`KH`/`BH`/`BHH`/`NB`), `ExpenseTypeName`, `ExpenseTypeNameActual`, `FlagPoint` (`0`/`1`), `FlagPointRank` (`0`/`1`), `FlagCountService` (`0`/`1`), `AmountRate`, `MaxAccumulationPoint`, `MaxRankReviewPoint`, `FlagActive`, `Remark` | Quy định rõ tiền khách trả được tích điểm, tiền bảo hiểm/bảo hành áp dụng hệ số khác hoặc = 0. |
| 3 | **`Ser_Mst_ReceptionFAudType`** *(Loại Yêu cầu Tiếp nhận & Hạng mục Kiểm tra)* | `ReceptionFAudType`, `ReceptionFAudTypeName`, `SortOrder`, `RequireChecklistJson`, `FlagActive`, `Remark`, `LogLUDateTime`, `LogLUBy` | FK vào `ReceptionF` giúp chuẩn hóa tiếp nhận theo loại (BD định kỳ, Đồng sơn, Bảo hiểm, Bảo hành, Kiểm tra nhanh). |
| 4 | **`Mst_ParamPrivate`** *(Tham số Vận hành Riêng theo Đại lý)* | `DealerCode`, `ParamCode` (`SLA_RECEPTION_MIN`, `SLA_DIAGNOSIS_MIN`, `MAX_ADVISOR_DISC_PCT`, `AUTO_RESERVE_ON_HPA`, `VN_VAT_DEFAULT_SERVICE`, `VN_VAT_REDUCED_2026`), `ParamValue`, `DataType`, `Description`, `LogLUDTimeUTC`, `LogLUBy` | Cho phép mỗi xưởng cấu hình hạn mức duyệt giảm giá, ngưỡng SLA, cấu hình VietQR & VAT riêng không cần sửa code. |
| 5 | **`Crd_Card`** *(Thẻ Hội viên & Hạng Thẻ Dịch vụ)* | `CardNo`, `NetworkId`, `MemberNo`, `CardSourceCode`, `RankPolicyCode`, `CardTypeUse`, `CardTypeInit`, `CardStatus`, `EffDateStart`, `EffDateEnd`, `PointTotal`, `PointBlock`, `PointAvail`, `AmountTotal`, `AmountAvail`, `QtyVisitAvail`, `PointCardRank`, `ConvertPoint`, `ConvertValue`, `FlagExceptionally`, `DLCodeExceptionally` | Thay thế stub rỗng `SerROApiController.cs:63`; cho phép kiểm tra điểm khả dụng, phong tỏa điểm (`PointBlock`) khi lập quyết toán `PAID`. |
| 6 | **`Crd_Member`** *(Hồ sơ Hội viên Khách hàng Xưởng)* | `MemberNo`, `MemberName`, `PhoneNo`, `IdCardNo`, `DateOfBirth`, `MemAddress`, `ProvinceCode`, `DistrictCode`, `CarNo`, `VIN`, `ModelCode`, `TradeMarkCode`, `CardTypeUse`, `MemberStatus`, `RegisStatus`, `MemberActiveDate`, `PointBegin`, `PointEnd`, `MemberNoIntro`, `FlagActive` | Liên kết `Customer` + `Car` bằng `PlateNo`/`VIN`; hỗ trợ đăng ký mới & tra cứu hạng thực khi tiếp nhận xe. |
| 7 | **`Crd_MemberVoucher` & `Crd_Promotion`** *(Voucher & Chương trình Khuyến mãi Dịch vụ)* | `VoucherCode`, `PromotionCode`, `PromotionName`, `MemberNo`, `ApplyChannel` (`LABOR`/`PART`/`TOTAL`), `DiscountType` (`PERCENT`/`AMOUNT`), `DiscountValue`, `MaxDiscountAmount`, `MinROAmount`, `EffFrom`, `EffTo`, `VoucherStatus` (`NEW`/`BLOCKED`/`USED`/`EXPIRED`), `UsedROId` | Thay thế stub `DealUsePromotionSave` (`SerROApiController.cs:70`); kiểm tra điều kiện áp dụng trực tiếp khi quyết toán RO. |
| 8 | **`Ser_ROHistory`** *(Nhật ký Trạng thái RO Bất biến)* | `ROHistoryId`, `ROID`, `RONo`, `FromStatus`, `ToStatus`, `HistoryDate`, `ActorUser`, `ActorRole`, `Channel` (`WEB`/`TABLET`/`API`), `ReasonCode`, `Note` | Cho phép xem timeline kiểm toán trên mọi chi tiết RO & khóa chỉnh sửa/xóa (`Append-only`). |

### 3.3. Nhóm B — Hoàn thiện 37 Module Đang `fields: []` & Chuẩn hóa CRUD trên `catalogRegistry.js`

Toàn bộ `37` module có `fields: []` hiện tại **bắt buộc được khai báo schema đầy đủ** (và bổ sung endpoint `createPath` cho 36 module, `updatePath` cho 34 module, `deletePath` cho 63 module bị thiếu):

| Nhóm Nghiệp vụ | Các Module Bị rỗng (`fields: []`) Cần Bổ sung Đầy đủ Cột 1:1 | Cột Trọng yếu Bắt buộc Khi Nâng cấp |
|---|---|---|
| **Cấu hình Xưởng & Bảo dưỡng** | `mst-calendar`, `mst-compartment`, `mst-param`, `ser-mst-ro-maintance-setting` | `MstCalendar`: `CalendarDate`, `DealerCode`, `IsWorkingDay`, `Shift1Start/End`, `Shift2Start/End`, `HolidayName`, `CapacityMultiplier`.<br>`MstCompartment`: `CompartmentCode`, `CompartmentName`, `WorkshopZone`, `Type` (`QUICK`/`GENERAL`/`PAINT`/`ALIGNMENT`), `SupportCarTypes`, `FlagActive`.<br>`SerMstROMaintanceSetting`: `ModelCode`, `TradeMarkCode`, `KmInterval`, `DayInterval`, `NextMaintWorkTemplate`, `ReminderSmsTemplate`, `FlagActive` *(xóa bỏ hardcode `+90 ngày` trên UI)*. |
| **Kỹ thuật & Mã lỗi KCS** | `ser-mst-ro-complaint-diagnostic-error`, `ser-technical-library` | `ErrorCode`, `ErrorGroup` (`ENGINE`/`CHASSIS`/`ELECTRICAL`/`BODY_PAINT`), `SymptomDescription`, `DiagnosticSteps`, `StandardFixAction`, `SeverityLevel`, `WarrantyApplicable`, `FlagActive`. |
| **Cấu hình Bảo hành** | `ser-mst-ro-warranty-type`, `ser-mst-ro-warranty-photo-type`, `ser-mst-ro-warranty-type-photo-type`, `ser-mst-ro-warranty-work`, `car-warranty-info`, `ser-car-update-warranty-date` | Phân loại `WarrantyType` (`NEW_CAR`, `GOODWILL`, `RECALL`, `SPARE_PART`), quy định bắt buộc số lượng ảnh tối thiểu theo từng loại ảnh (`PhotoType`: ODO, VIN, Tem phụ tùng cũ/mới, Video tiếng ồn), danh mục công việc chuẩn bảo hành (`StdHour`, `MaxClaimCap`), ngày kích hoạt & hết hạn bảo hành theo VIN. |
| **Kho & Phụ tùng Liên thông** | `tst-mst-part`, `tst-part`, `sp-share-part`, `ser-inv-stock-out-order-service`, `ser-inv-stock-out-order-stock-out` | `PartNo`, `OEMPartNo`, `SubstitutePartNo`, `VatGroupCode` (`8%` / `10%`), `ShelfLocation`, `MinOrderQty`, `LeadTimeDays`, `StockOutOrderId`, `ROID`, `RequestedQty`, `IssuedQty`, `ReturnedQty`, `UnitCostMAC`. |
| **Vận hành RO, CSKH & Công nợ** | `repair-order`, `ro-search-info`, `search-ro`, `search-ro-npp`, `service-status`, `status-service-admin`, `ser-payment`, `ser-customer-care-24h`, `ser-customer-care-72h`, `dealer-history-share`, `oshcc`, `npp-search-car`, `dlr-pdi-request`, `btl-bulletin-dealer`, `support-dealer`, `support-npp`, `ser-ro-warranty-report-*` (4 màn hình) | Gắn đầy đủ cột phân trạng thái màu sắc, SLA còn lại (`SLACountdown`), người chịu trách nhiệm, trạng thái xuất kho, trạng thái HĐĐT (`EInvoiceStatus`), CSKH (`CallAttemptCount`, `SatisfactionScore`, `ComplaintFlag`, `FollowUpAction`), PDI Checklist (`BatteryVolt`, `TirePressure`, `BodyInspectOk`). |

---

## 4. HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

### 4.1. Sửa Lỗi Nền tảng cho 52 Báo cáo Hiện có (`ReportsHubPage.jsx` & `TurboBWave*`)
1. **Xóa `const decimal sumCost = 0m;` (`TurboBWave4ReportServices.cs:905`):** Thay toàn bộ phép tính giá vốn bằng giá vốn bình quân gia quyền thực tế (`MovingAvgCost` từ phiếu `SerInvStockOut` trừ `ReturnFromRO`) + chi phí gia công ngoài (`SubletCost`) + chi phí lương trực tiếp KTV (`LaborCost = ActManHour * TechHourlyCost`).
2. **Gỡ bỏ giới hạn `rows.slice(0, 100)` (`ReportsHubPage.jsx:265`):** Bắt buộc phân trang server-side `15 / 25 / 50` dòng/trang, hiển thị dòng Tổng cộng (`Summary Row`) được tính từ toàn bộ tập dữ liệu DB.
3. **Biểu đồ & Drill-down (React SVG/Chart thuần):** Mỗi báo cáo phải có tối thiểu 1 biểu đồ xu hướng hoặc cơ cấu tương tác (click vào cột/thanh để mở drawer danh sách RO / StockOut / Chứng từ gốc).
4. **Xuất file chuẩn Render 512MB:** Toàn bộ 52 báo cáo + 12 báo cáo BI mới xuất được `.xlsx` thật (`ClosedXML`) và `.pdf` tiếng Việt thật (`PdfSharpCore` + font `DejaVu Sans`) ngay từ nút trên Header chính và toolbar báo cáo.

### 4.2. Bộ 12 Báo cáo Quản trị & BI Chiến lược Mới (Công thức & Chuẩn Đa chiều)

| STT | Tên Báo cáo Quản trị | Công thức Kế toán / Vận hành Chính xác | Chiều Phân tích & Biểu đồ |
|---:|---|---|---|
| 1 | **Lãi Gộp Thực Tế theo RO & Cơ cấu Chi phí (`RO True Gross Margin`)** | `NetRevenue = TotalLabor + TotalPart + SubletRev - LineDiscount - AmountDiscountOther - DeductibleBorne`<br>`COGS = Sum(StockOutQty - ReturnQty) * MovingAvgCost + SubletCost + (ActManHour * TechRate)`<br>`GrossMarginPct = (NetRevenue - COGS) / NetRevenue * 100` | Line + Stacked Bar theo Tháng/CVDV/Loại SC (`KH`, `BH`, `BHH`, `NB`); cảnh báo RO biên lợi nhuận âm (`< 15%`). |
| 2 | **Hiệu suất & Năng suất KTV (`Technician Productivity & Efficiency`)** | `Productivity = (Sum(StdManHour của RO hoàn tất) / AvailablePaidHours) * 100`<br>`Efficiency = (Sum(StdManHour) / Sum(ClockedManHour từ Ser_ROTimeLog)) * 100`<br>`Utilization = (Sum(ClockedManHour) / AvailablePaidHours) * 100` | Bảng xếp hạng KTV / Tổ sửa chữa; Drill-down tới từng `Ser_ROTimeLog` phát hiện công việc lố giờ định mức > 30%. |
| 3 | **Tỷ lệ Lấp đầy Khoang & Chu kỳ Thời gian (`Bay Utilization & Stage Cycle Time`)** | `BayUtilization = (OccupiedMinutes / (ActiveBays * ShiftMinutes)) * 100`<br>`CycleTime_Stage = Avg(StageExitTime - StageEnterTime - PauseDuration)` | Heatmap giờ cao điểm theo Thứ × Khung giờ & Waterfall chart thời gian đọng ở từng công đoạn (`Tiếp nhận -> Khoang -> Chờ PT -> KCS -> Giao xe`). |
| 4 | **Tuổi nợ WIP & Cảnh báo Vi phạm SLA (`WIP Aging & SLA Breach`)** | `NetWipAgeHours = (Now - RO.CreateDate - Sum(PausedHours))`<br>Phân tầng: `<= 4h`, `4–24h`, `1–3 ngày`, `3–7 ngày`, `> 7 ngày (Đỏ)` | Danh sách xe nằm xưởng lâu có lọc nguyên nhân (`W4P`, `PAUS`, `BLSC`, `INGA`), cảnh báo xe mất liên lạc (`NORE`). |
| 5 | **Tỷ lệ Sửa đúng Ngay lần đầu (`FTFR`) & Tái sửa chữa (`Comeback Rate`)** | `FTFR = ((TotalCendRO - QcFailRO) / TotalCendRO) * 100`<br>`ComebackRate = (Count(RO lặp cùng nhóm lỗi trên cùng VIN trong <= 30 ngày hoặc <= 1.500 km) / TotalFnsRO) * 100` | Biểu đồ Pareto Top 10 mã lỗi tái phát (`Ser_MST_ROComplaintDiagnosticError`), drill-down cặp RO gốc & RO quay lại. |
| 6 | **Tuổi nợ & Đối soát Bồi thường Bảo hiểm (`Insurance Claim Aging`)** | `InsReceivable = Sum(InsApprovedAmount - InsMienThuong - InsCheTai) - Sum(SerPaymentAllocated)`<br>Chia nhóm tuổi nợ: `0–15d`, `16–30d`, `31–60d`, `> 60d (Quá hạn)` | Phân theo từng Đơn vị Bảo hiểm (`InsNo`), theo dõi tỷ lệ duyệt giá so với báo giá ban đầu (`InsApprovalRatio`). |
| 7 | **Bồi hoàn Bảo hành Hãng & Nguyên nhân Từ chối (`Warranty Recovery`)** | `ClaimRecoveryRate = (ApprovedClaimAmount / SubmittedClaimAmount) * 100`<br>`CycleClaimDays = Avg(HãngDuyệtDate - FnsDate)` | Thống kê tỷ lệ bị Hãng từ chối (`Reject`) theo lỗi: thiếu ảnh, quá hạn 14 ngày nộp hồ sơ, sai mã phụ tùng. |
| 8 | **Đối soát Hóa đơn Điện tử TT78 & Thuế GTGT (`TT78 E-Invoice Reconciliation`)** | Đối khớp 3 chiều: `Sum(RO Paid Total) == Sum(SerPayment + NewDebit) == Sum(EInvoiceSignedTotal)` (tách riêng nhóm thuế suất `8%` và `10%`, hóa đơn điều chỉnh `04/SS-HĐĐT`) | Phát hiện RO đã thu tiền (`PAID/FNS`) nhưng chưa có số HĐĐT hoặc `Ser_OutboxMessage` bị `DeadLetter`. |
| 9 | **Phân tích Kho ABC, Hàng tồn chết & Vòng quay PT (`Stock ABC & Dead Stock`)** | `InventoryTurnover = COGS_Period / ((BeginStockVal + EndStockVal) / 2)`<br>`DOH (Days On Hand) = (CurrentStockVal / COGS_Period) * PeriodDays`<br>Dead Stock: `LastStockOutDate > 90 / 180 / 365 ngày` | Phân nhóm A (80% doanh thu), B (15%), C (5%); đối chiếu giá nhập gần nhất nhiều NCC (`So sánh giá vốn nhập nội bộ vs ngoài`) để chống mua đắt. |
| 10 | **Hiệu quả Cố vấn Dịch vụ (`ELR & Upsell Analysis`)** | `ELR (Effective Labor Rate) = NetLaborRevenue / Sum(StdManHour)`<br>`HoursPerRO = Sum(StdManHour) / TotalPaidRO`<br>`UpsellRatio = Sum(ApprovedAccrualAmount) / Sum(InitialSnapshotAmount) * 100` | So sánh giữa các CVDV về doanh thu bình quân/xe, tỷ lệ thuyết phục khách thay thế phụ tùng khuyến nghị, tỷ lệ sử dụng gói bảo dưỡng. |
| 11 | **Tỷ lệ Giữ chân Khách hàng & CSI/NPS (`Retention & CSI Dashboard`)** | `Retention12M = (Count(VIN quay lại trong 12 tháng qua) / Count(ActiveVIN toàn bộ)) * 100`<br>`NPS = %Promoters (9–10 điểm) - %Detractors (0–6 điểm)` từ CSKH `24h/72h/Mace` | Cảnh báo nóng các phiếu CSI `< 7 điểm` chưa được Trưởng phòng CSKH xử lý đóng vòng (`Closed-loop Complaint`). |
| 12 | **Tỷ lệ Đáp ứng Phụ tùng tại Quầy & `Supplier Lead Time`** | `FirstPickFillRate = (Count(Dòng PT đủ ngay không phải tạo W4P) / TotalPartLines) * 100`<br>`AvgLeadTime = Avg(StockInReceivedDate - OrderPartSentDate)` | Đo lường độ chính xác định mức tồn an toàn (`MinStockLevel`) và đánh giá hiệu quả giao hàng từng Nhà cung cấp (`Supplier`). |

---

## 5. MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền Hành động & Phạm vi Dữ liệu (RBAC Matrix)

> **Cơ chế bắt buộc:** Triển khai JWT Bearer + HttpOnly Cookie Refresh + ASP.NET `IClaimsTransformation` ánh xạ trực tiếp từ `SysUser` → `MapSGSU` → `SysGroup` → `MapSGSO` → `SysObject`. Toàn bộ Controller/Endpoint gắn `[Authorize(Policy = "...")]` và bắt buộc lọc theo `DealerCode` của phiên đăng nhập.

| Chức năng / Điểm kiểm soát | Admin / IT | Giám đốc DV | Quản đốc Xưởng | CVDV | KTV | KCS | Thủ kho PT | Kế toán / Thu ngân | CSKH & Bảo hành |
|---| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Quản trị User, RBAC, `MstParamPrivate` | **Full** | View | — | — | — | — | — | — | — |
| Đặt hẹn (`SerApp`), Tiếp nhận (`ReceptionF`) | View | View | View | **Full** | — | — | — | — | **Create/View** |
| Lập Báo giá (`CRE`), Xin duyệt Phát sinh | View | **Approve All** | **Propose** | **Full** | Propose | — | — | View | — |
| Giảm giá khác (`AmountDiscountOther`) | — | **> 5% – 100%** | — | **<= 5%** (param) | — | — | — | Check | — |
| Điều phối Khoang (`SerCavity`), Phân công KTV | View | Override | **Full** | View | View (Own) | View | — | — | — |
| Bấm giờ Sửa (`Ser_ROTimeLog`), Check công việc | View | View | **Full** | — | **Own Jobs** | — | — | — | — |
| Kiểm tra Cuối (`CEND` / QC Fail) | View | Override | View | — | — | **Full** | — | — | — |
| Nhập/Xuất/Điều chỉnh/Trả PT (`StockIn/Out/Adj`) | View | Approve Adj | View | — | Request | — | **Full** | Audit Cost | — |
| Quyết toán Thu tiền (`PAID`), `SerCusDebit` | View | Approve Debt | — | Draft | — | — | — | **Full** | — |
| Phát hành / Hủy / Điều chỉnh HĐĐT (`04/SS-HĐĐT`) | Audit | **Approve** | — | — | — | — | — | **Execute** | — |
| Xác nhận Giao xe (`FNS`) & Hủy RO (`REJ`) | Audit | **Approve REJ** | Confirm | **Execute** | — | — | — | Clear Paid | — |
| Yêu cầu Bảo hành & CSKH `24h/72h/Mace` | View | Approve | Support | View | — | — | — | Reconcile | **Full** |
| Xem Giá vốn Nhập (`MAC Cost`) & Báo cáo Lãi gộp | View | **Full** | — | *(Ẩn Cost)* | *(Ẩn Cost)* | *(Ẩn Cost)* | *(Ẩn Cost)* | **Full** | — |
| Xem Số CCCD / SĐT đầy đủ (BVDLCN) | Masked | **Full** | Masked | **Full (Own RO)** | Masked | Masked | Masked | **Full** | **Full** |

### 5.2. 10 Quy tắc Tự động hóa theo Sự kiện (Automation & SLA Engine)
1. **Auto-Hold tồn kho (`HPA`):** Ngay khi phiếu `SerInvStockIn` được xác nhận (`Executed`), tự động quét các RO đang `W4P` có dòng PT trùng `PartId` theo thứ tự FIFO ưu tiên hẹn trước → dự giữ vào `ReservedQuantity` trên `Ser_Inv_StockBalance` và chuyển RO sang `HPA` kèm cảnh báo cho Quản đốc.
2. **Auto-Alert Quá hạn SLA:** Background Worker chạy mỗi 5 phút kiểm tra `Ser_ROSLATracking`: (a) Tiếp nhận chờ báo giá > 20 phút; (b) `HRO` chưa gán khoang > 15 phút; (c) Sắp quá `ExpectedDelivery` 60 phút → đẩy SignalR Notification cho Quản đốc & CVDV (bỏ qua khoảng thời gian `FlagPause = "1"`).
3. **Auto-Sync Giờ công (`TotalActHours`):** Khi tất cả KTV dừng đồng hồ `Ser_ROTimeLog`, tự động cộng dồn `ClockedMinutes` và tính hiệu suất, chặn không cho điền tay giờ công = 0.
4. **Auto-Validate Bảo hành bằng Ảnh:** Chặn nút Nộp hồ sơ Bảo hành (`Submit`) nếu số lượng ảnh chụp theo `Ser_Mst_ROWarrantyTypePhotoType` chưa đạt ngưỡng bắt buộc của `WarrantyType`.
5. **Auto-Generate Bảo hành & CSKH tại `FNS`:** Chuyển `PAID -> FNS` tự động: (a) Sinh bản nháp `SerROWarrantyReport` nếu có dòng BH; (b) Đọc `SerMstROMaintanceSetting` theo `ModelCode + Km` để tính đúng ngày/km nhắc kỳ tiếp theo; (c) Tạo ngay ticket `SerCustomerCare24h` (hạn gọi: `FnsAt + 24h`) và `SerCustomerCare72h` (hạn gọi: `FnsAt + 72h`).
6. **Auto-Lock RO Sau Giao xe:** Sau khi `FNS` quá 24h hoặc HĐĐT đã ký số thành công, tự động chuyển `RO.IsFinancialLocked = true`, mọi sửa đổi sau thời điểm này bắt buộc đi qua luồng Bút toán điều chỉnh (`DebitNote`/`CreditNote`).
7. **Auto-Calculate Giá vốn Bình quân Gia quyền (MAC):** Trên mỗi nghiệp vụ `SerInvStockIn (Executed)` và `StockInReturn`: tính lại `MovingAvgCost = (OldQty * OldMAC + InQty * InNetPrice) / (OldQty + InQty)` trong transaction, lưu lịch sử biến động vào `Ser_Inv_StockCostLedger`.
8. **Auto-Reorder Suggestion:** Khi `AvailableQuantity <= MinStockLevel` sau lúc xuất kho `SerInvStockOut`, tự động gợi ý thêm mã vào giỏ nháp `SerOrderPart` theo `LeadTimeDays`.
9. **Auto-Check Chiến dịch Triệu hồi (`Recall / Service Campaign`):** Khi nhập biển số hoặc VIN ở màn hình Đặt hẹn/Tiếp nhận, tự động đối chiếu với bảng Chiến dịch (`BtlBulletinDealer` / `Ser_Campaign`) và khóa banner cảnh báo đỏ yêu cầu CVDV tư vấn làm miễn phí theo quy định an toàn.
10. **Auto-Retry Outbox Liên ứng dụng:** Job nền xử lý `Ser_OutboxMessage` (đẩy XML TT78 sang `MiniTVAN`, đồng bộ điểm sang `MiniLoyalty`) với cơ chế Idempotency-Key tránh xuất trùng hóa đơn hoặc cộng đúp điểm khi mạng chập chờn.

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026
1. **Hóa đơn Điện tử theo Thông tư 78/2021/TT-BTC (2.1.0) & Nghị định 70/2025/NĐ-CP (hiệu lực từ 01/06/2025):**
   - **Thời điểm lập hóa đơn dịch vụ:** Bắt buộc lập và truyền dữ liệu HĐĐT sang `MiniTVAN` ngay tại thời điểm hoàn thành cung ứng dịch vụ / thu tiền (`PAID -> FNS`) theo từng RO (không gom hóa đơn tổng cuối ngày cho khách có nhu cầu hoặc theo chuẩn POS/bán lẻ dịch vụ mới của NĐ 70/2025).
   - **Đủ thẻ XML TT78 2.1.0:** Bắt buộc ánh xạ đủ thông tin `<NMua>` (Tên, MST 10/13 số hoặc CCCD người mua không lấy hóa đơn/khách cá nhân, Địa chỉ, Email nhận HĐĐT), `<TgTTTBChu>` đọc số tiền thành chữ tiếng Việt chuẩn xác, tách từng dòng theo đúng thuế suất từng mặt hàng (không hardcode `vatRate = 10m` tại `IntegrationService.cs:50`), hỗ trợ **Nhóm thuế GTGT 8% vs 10%** tùy mã ngành dịch vụ/phụ tùng theo Nghị quyết Quốc hội hiện hành.
   - **Xử lý Sai sót (`04/SS-HĐĐT`):** Triệt tiêu tình trạng xóa/sửa thẳng DB khi hóa đơn đã ký số `XAdES-BES`; mọi thay đổi tiền sau `PAID` đều bắt buộc đi qua quy trình lập Biên bản thỏa thuận & phát hành Hóa đơn Điều chỉnh/Thay thế lưu vào `Ser_EInvoiceDoc`.
   - **Hiển thị nút `XML TT78 / Hilo` ngay trên Header Trang chủ & từng dòng RO đã quyết toán**, cho phép xem trước XML, kiểm định 12 tiêu chí TT78 và theo dõi mã CQT trả về.
2. **Tuân thủ Thanh toán Không dùng Tiền mặt (Điều kiện khấu trừ VAT & Chi phí hợp lệ từ 2025–2026):**
   - Hệ thống tự động gắn cờ cảnh báo trên màn hình Thu ngân nếu tổng thanh toán của khách hàng Doanh nghiệp (có MST) vượt ngưỡng thanh toán bắt buộc chuyển khoản (theo quy định Luật Thuế GTGT 2024 hiệu lực 07/2025 từ 5–20 triệu VND tùy nghị định hướng dẫn), đề xuất xuất **mã QR VietQR động** có gắn `RONo` để khớp sao kê ngân hàng và đảm bảo đủ điều kiện khấu trừ thuế GTGT đầu vào cho khách doanh nghiệp.
3. **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân):**
   - Mã hóa / Che giấu (`Masking`) số CCCD, số điện thoại cá nhân, địa chỉ nhà riêng khách hàng trên UI đối với tài khoản không có quyền (`KTV`, `KCS`, `Thủ kho`).
   - Toàn bộ thao tác xem danh sách khách hàng hàng loạt hoặc xuất Excel danh sách khách hàng (`Ser_Customer`) đều ghi vào `Ser_AuditLog` kèm IP, UserId, Timestamp.
4. **Quản lý Chất thải Nguy hại & An toàn Môi trường Xưởng (Thông tư 02/2022/TT-BTNMT):**
   - Bổ sung phân loại phụ tùng/vật tư thu hồi bắt buộc (dầu nhớt thải, lọc dầu, ắc quy chì-axit, dung môi sơn) trên `Part` và `SerInvStockOut`: yêu cầu xác nhận thu hồi xác phụ tùng cũ đối với nhóm vật tư nguy hại hoặc phụ tùng bảo hành để bàn giao đơn vị xử lý môi trường đúng chuẩn đăng kiểm xưởng.

---

## 6. LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (BUILDER-READY EXECUTION PLAN)

### 6.1. DB Schema Delta (Bảng Mới & Cột Bổ sung trên `AppDbContext`)

#### A. Các Bảng Mới Bắt buộc Tạo
```sql
-- 1. Cân bằng tồn kho đa kho / đa vị trí & Giữ chỗ RO
CREATE TABLE Ser_Inv_StockBalance (
    Id BIGINT PRIMARY KEY,
    DealerCode VARCHAR(30) NOT NULL,
    StockNo VARCHAR(30) NOT NULL,
    LocationId INT NOT NULL,
    PartId INT NOT NULL,
    InStockQuantity DECIMAL(18,3) NOT NULL DEFAULT 0,
    ReservedQuantity DECIMAL(18,3) NOT NULL DEFAULT 0,
    MovingAvgCost DECIMAL(18,2) NOT NULL DEFAULT 0,
    MinStockLevel DECIMAL(18,3) NOT NULL DEFAULT 0,
    MaxStockLevel DECIMAL(18,3) NOT NULL DEFAULT 0,
    LastStockInDate TIMESTAMP NULL,
    LastStockOutDate TIMESTAMP NULL,
    RowVersion INT NOT NULL DEFAULT 1,
    UNIQUE(DealerCode, StockNo, LocationId, PartId)
);

-- 2. Sổ cái Biến động Giá vốn MAC
CREATE TABLE Ser_Inv_StockCostLedger (
    Id BIGINT PRIMARY KEY,
    DealerCode VARCHAR(30) NOT NULL,
    PartId INT NOT NULL,
    StockNo VARCHAR(30) NOT NULL,
    RefType VARCHAR(30) NOT NULL, -- STOCK_IN, STOCK_OUT, RETURN_RO, ADJ
    RefId INT NOT NULL,
    QtyDelta DECIMAL(18,3) NOT NULL,
    UnitCostApplied DECIMAL(18,2) NOT NULL,
    NewMovingAvgCost DECIMAL(18,2) NOT NULL,
    CreatedAt TIMESTAMP NOT NULL,
    CreatedBy VARCHAR(60) NOT NULL
);

-- 3. Phiên bản Báo giá & Yêu cầu Duyệt Phát sinh
CREATE TABLE Ser_ROSnapshot (
    Id BIGINT PRIMARY KEY,
    ROId INT NOT NULL,
    VersionNo INT NOT NULL,
    TriggerStage VARCHAR(20) NOT NULL,
    LinesJson TEXT NOT NULL,
    TotalCustomer DECIMAL(18,2) NOT NULL,
    TotalInsurance DECIMAL(18,2) NOT NULL,
    ApprovedByCustomer VARCHAR(120) NULL,
    ApprovedAt TIMESTAMP NULL,
    CreatedAt TIMESTAMP NOT NULL,
    CreatedBy VARCHAR(60) NOT NULL
);

CREATE TABLE Ser_ROAccrualRequest (
    Id BIGINT PRIMARY KEY,
    ROId INT NOT NULL,
    RequestedBy VARCHAR(60) NOT NULL,
    RequestedAt TIMESTAMP NOT NULL,
    ReasonNote TEXT NOT NULL,
    EvidencePhotosJson TEXT NULL,
    AddedLinesJson TEXT NOT NULL,
    EstimatedDeltaAmount DECIMAL(18,2) NOT NULL,
    ApprovalChannel VARCHAR(30) NULL, -- IN_PERSON, ZALO_OTP, INSURER_PORTAL
    Status VARCHAR(20) NOT NULL, -- PENDING, APPROVED, REJECTED
    ReviewedBy VARCHAR(80) NULL,
    ReviewedAt TIMESTAMP NULL
);

-- 4. Bấm giờ KTV, KCS Checklist & SLA Tracking
CREATE TABLE Ser_ROTimeLog (
    Id BIGINT PRIMARY KEY,
    ROId INT NOT NULL,
    ROLineId INT NOT NULL,
    AssignmentWorkId INT NOT NULL,
    TechnicianCode VARCHAR(60) NOT NULL,
    CavityId INT NOT NULL,
    StartedAt TIMESTAMP NOT NULL,
    EndedAt TIMESTAMP NULL,
    PausedSeconds INT NOT NULL DEFAULT 0,
    ClockedMinutes DECIMAL(10,2) GENERATED ALWAYS AS (...) STORED,
    StopReason VARCHAR(30) NULL -- DONE, PAUSE_PART, PAUSE_APPROVAL, QC_FAIL
);

CREATE TABLE Ser_ROQcChecklist (
    Id BIGINT PRIMARY KEY,
    ROId INT NOT NULL,
    AttemptNo INT NOT NULL DEFAULT 1,
    InspectorUser VARCHAR(60) NOT NULL,
    ChecklistItemsJson TEXT NOT NULL,
    RoadTestOdoAfter INT NULL,
    ResultStatus VARCHAR(15) NOT NULL, -- PASS, FAIL
    FailureErrorCode VARCHAR(50) NULL,
    FailureNote TEXT NULL,
    CheckedAt TIMESTAMP NOT NULL
);

CREATE TABLE Ser_ROSLATracking (
    Id BIGINT PRIMARY KEY,
    ROId INT NOT NULL,
    StageCode VARCHAR(20) NOT NULL,
    EnteredAt TIMESTAMP NOT NULL,
    ExitedAt TIMESTAMP NULL,
    TotalPausedSeconds INT NOT NULL DEFAULT 0,
    TargetMinutes INT NOT NULL,
    IsBreached BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Transactional Outbox & Lưu vết HĐĐT TT78 / NĐ 70/2025
CREATE TABLE Ser_OutboxMessage (
    Id BIGINT PRIMARY KEY,
    AggregateType VARCHAR(40) NOT NULL, -- RO_PAID, EINVOICE_ADJ, LOYALTY_EARN
    AggregateId INT NOT NULL,
    IdempotencyKey VARCHAR(100) NOT NULL UNIQUE,
    TargetService VARCHAR(30) NOT NULL, -- MiniTVAN, MiniLoyalty, MiniParts
    PayloadJson TEXT NOT NULL,
    RetryCount INT NOT NULL DEFAULT 0,
    Status VARCHAR(20) NOT NULL, -- Pending, Processing, Succeeded, DeadLetter
    LastError TEXT NULL,
    NextRetryAt TIMESTAMP NOT NULL,
    CreatedAt TIMESTAMP NOT NULL
);

CREATE TABLE Ser_EInvoiceDoc (
    Id BIGINT PRIMARY KEY,
    ROId INT NOT NULL,
    DocType VARCHAR(30) NOT NULL, -- ORIGINAL, ADJUST_INCREASE, ADJUST_DECREASE, REPLACE, SS_04
    InvoiceTemplate VARCHAR(20) NOT NULL,
    InvoiceSymbol VARCHAR(20) NOT NULL,
    InvoiceNo VARCHAR(30) NULL,
    TaxAuthorityCode VARCHAR(64) NULL,
    BuyerTaxCode VARCHAR(20) NULL,
    BuyerName NVARCHAR(200) NOT NULL,
    VatBreakdownJson TEXT NOT NULL, -- [{rate:8, base:..., vat:...}, {rate:10, ...}]
    TotalInWords NVARCHAR(500) NOT NULL,
    SignedXmlPayload TEXT NULL,
    TvanStatus VARCHAR(30) NOT NULL, -- DRAFT, SENT, CQT_ACCEPTED, CQT_REJECTED
    IssuedAt TIMESTAMP NULL
);

-- 6. Nhật ký Hệ thống + Các bảng gốc bổ sung từ 2023.H.CarServices:
-- Ser_AuditLog, Mst_PolicyExpenseType, Ser_Mst_ReceptionFAudType,
-- Mst_ParamPrivate, Crd_Card, Crd_Member, Crd_MemberVoucher
```

#### B. Các Cột Bổ sung Vào Bảng Hiện Hữu
- `RepairOrder`: Thêm `PauseReasonCode`, `TotalPausedSeconds`, `WaitPartMinutes`, `WorkshopMinutes`, `WarrantyClaimStatus`, `IsFinancialLocked`, `SplitPaySummaryJson`, `EInvoiceStatus`, `EInvoiceNo`, `CavityId`, `BayAssignedAt`, `RowVersion`.
- `ROLine`: Thêm `VatRate` (`8m`/`10m`), `SnapshotVersion`, `AccrualRequestId`, `UnitCostMAC` (snapshot giá vốn thời điểm xuất), `StockOutExecutedQty`, `StockReturnedQty`, `IsHazmatCoreReturn`.
- `Part`: Thêm `VatRateDefault`, `HazmatCoreRequired`, `ShelfBinCode`, `LeadTimeDays`, `ABCClass`.
- `SerCavity`: Thêm `BayType`, `CurrentROId`, `OccupiedUntil`, `BayStatus` (`FREE`/`BUSY`/`MAINTENANCE`).
- `SerROWarrantyReport`: Thêm `SourceROId`, `SourceROLineId`, `PhotoChecklistPassed`, `OemSubmittedAt`, `OemDecisionNote`.

### 6.2. API Endpoints Mới & Bắt buộc Sửa đổi

| Nhóm | Method & Route | Nhiệm vụ & Kiểm soát Bắt buộc |
|---|---|---|
| **Auth & Security** | `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me` | Xác thực `SysUser` (BCrypt/PBKDF2), cấp JWT + Claims `SysObject`, gỡ bỏ đăng nhập giả lập `localStorage` & actor `"api"`. |
| **Dispatch & Bay** | `GET /api/dispatch/board?date=...`<br>`POST /api/ser-app/validate-slot` | Trả ma trận Khoang × Khung giờ (`SerApp` + `SerCavity` + `MstCalendar`); kiểm tra trùng slot khi đặt hẹn & điều phối. |
| **RO Exceptions** | `POST /api/ser-ro/{roId}/accruals`<br>`POST /api/ser-ro/accruals/{reqId}/decide`<br>`POST /api/ser-ro/{roId}/pause` & `resume`<br>`POST /api/ser-ro/{roId}/back-lsc` | Tạo/Duyệt phát sinh kèm `Ser_ROSnapshot` v2+; Tạm dừng/Mở lại đồng hồ SLA; Quản lý xe đi sơn/gia công ngoài. |
| **Workshop Timer & QC** | `POST /api/ser-ro/{roId}/time-logs/start\|stop`<br>`POST /api/ser-ro/{roId}/qc-inspect` | KTV bấm giờ thực tế theo hạng mục; KCS chấm điểm đạt hoặc trả `RPRD/CEND -> INGA` (QC Fail) kèm mã lỗi. |
| **StockBalance & Return** | `GET /api/inv/stock-balance`<br>`POST /api/inv/stock-out/execute-for-ro`<br>`POST /api/inv/stock-in/return-from-ro` | Truy vấn tồn khả dụng `StockNo × LocationId × PartId`; Xuất kho trừ `Reserved/InStock` + chốt MAC; Trả lại PT hoàn nguyên giá vốn. |
| **Settlement & Outbox** | `POST /api/ser-ro/{roId}/settle-split`<br>`POST /api/ser-ro/{roId}/einvoice/adjust-04ss`<br>`GET /api/outbox` & `POST /api/outbox/{id}/retry` | Chốt 4 bên + VietQR + Loyalty voucher thật (thay thế stub rỗng); Lập `04/SS-HĐĐT` khi điều chỉnh sau xuất; Quản trị hàng đợi `MiniTVAN`. |
| **Master & BI Export** | `GET /api/exports/excel/{module}` & `GET /api/exports/pdf/{module}`<br>`GET /api/reports/bi/{kpiCode}` | Xuất toàn bộ dữ liệu theo bộ lọc (không giới hạn 15/100 dòng) bằng `ClosedXML` + **`PdfSharpCore` (`DejaVu Sans`)**; Phục vụ 12 báo cáo BI với công thức COGS MAC thực tế. |

### 6.3. Lộ trình Thực thi 3 Wave (Tuân thủ 100% React SPA & Render Free 512MB)

#### Wave 1 — Nền tảng Sinh tồn, Dọn dẹp Kiến trúc & Đóng Đứt gãy Lõi (Ưu tiên Khẩn cấp)
1. **Kiến trúc & Bảo mật Nền tảng:**
   - Gỡ bỏ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` khỏi `MiniService.csproj`, xóa toàn bộ `171` file `.html` thừa trong `wwwroot/` (chỉ giữ duy nhất shell `wwwroot/index.html` của Vite React) và xóa `10` file `.cshtml` trong `Views/`, xóa link `/screens/index.html` ở `DashboardPage.jsx:155`.
   - Thanh lọc toàn bộ `49` tiền tố CSS di sản trong `App.jsx` và `styles.css` sang tiền tố sạch `ms-*` (`ms-shell`, `ms-topbar`, ...).
   - Thay thế `QuestPDF` bằng **`PdfSharpCore`** (0 MB native SkiaSharp) + cấu hình `Dockerfile` (`fonts-dejavu-core`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`) + thêm `app.UseForwardedHeaders(...)` trong `Program.cs`.
   - Kích hoạt JWT Auth thật (`SysUser` + `MapSGSO` + `MapSGSU`), gắn `[Authorize]` lên toàn bộ 118 controllers & 13 Minimal APIs.
2. **Đóng Đứt gãy Nghiệp vụ Kho – RO – Thu ngân – Báo cáo:**
   - Triển khai `Ser_Inv_StockBalance` & giá vốn `MovingAvgCost` (sửa lỗi `part.Cost = d.Price` ở `SerInvStockInService.cs:441` và lỗi `RejectAsync` không hoàn giá vốn).
   - Khóa guard bắt buộc trên `SerRoCanonicalService`: cấm vào `INGA` nếu thiếu `SerAssignmentWork`/`SerCavity`; cấm lên `CEND`/`PAID` nếu còn dòng `Part` chưa `StockOut` đủ; ghi đầy đủ `Ser_ROHistory` trên mọi transition.
   - Sửa `TurboBWave4ReportServices.cs:905` (`sumCost = 0m` -> MAC COGS thực tế) và `IntegrationService.cs:50` (`vatRate = 10m` -> thuế suất theo từng dòng `8%`/`10%`).
   - Đặt nút **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**, và **`XML TT78 / Hilo`** nổi bật cố định ngay trên **Header Trang chủ** và mọi màn hình danh sách.

#### Wave 2 — Làm đầy 100% Master Data & Màn hình Vận hành Xưởng Chuyên sâu (React SPA)
1. **Hoàn thiện 110 Module Master Data:** Điền schema 1:1 cho đủ `37` module đang có `fields: []`, thêm đủ `Create/Update/Delete` API cho các module bị thiếu (`36` create, `34` update, `63` delete), bổ sung `8` Master gốc thiếu từ `2023.H.CarServices`, nâng cấp `GenericModulePage.jsx` bỏ `keys.slice(0, 8)` và hỗ trợ phân trang `15 / 25 / 50`.
2. **5 Màn hình React SPA Nghiệp vụ Mới:**
   - `/dispatch-board`: Bảng Điều phối Khoang × Khung giờ trực quan (Kéo thả phân công KTV, cảnh báo trùng lịch hẹn `SerApp`).
   - `/workshop-tablet`: Giao diện KTV & KCS (Bấm giờ Start/Pause/Stop, đề xuất phát sinh ảnh chụp, Checklist KCS & nút QC Fail).
   - `/accrual-approval`: Màn hình CVDV & Portal khách duyệt phát sinh `Ser_ROSnapshot` v1/v2+.
   - `/settlement-reconcile`: Quyết toán 4 bên + VietQR + Đối soát Công nợ Bảo hiểm (`SerCusDebit`) + Hủy/Điều chỉnh `04/SS-HĐĐT` + Outbox Monitor.
   - `/warranty-cs`: Luồng tự động hoàn thiện hồ sơ Bảo hành từ `FNS` + Bảng điều hành CSKH `24h/72h/Mace` (đọc hạn mức từ `SerMstROMaintanceSetting`).

#### Wave 3 — BI Đa chiều, Tự động hóa SLA & Tối ưu Quy mô
1. **Nâng cấp `ReportsHubPage.jsx` + 12 Báo cáo BI mới:** Gỡ `rows.slice(0, 100)`, bổ sung phân trang `15 / 25 / 50`, biểu đồ xu hướng/cơ cấu thuần React SVG và Drill-down 3 cấp (`KPI -> Danh sách RO/Phiếu -> Chi tiết chứng từ`).
2. **Kích hoạt `Ser_OutboxMessage` Worker & SLA Background Monitor:** Đảm bảo không mất gói HĐĐT `MiniTVAN` hay điểm `MiniLoyalty` kể cả khi Render container sleep/restart.
3. **Kiểm định Đầu cuối (`Gate Check`):** Chạy trọn bộ E2E Playwright/Chrome `1440×900` (không tràn ngang, `0` lỗi console/HTTP), test xuất binary `PK`/`%PDF-`/`<HDon` và test tải liên tiếp PDF trên giới hạn RAM 512MB trước khi phát hành chính thức.
