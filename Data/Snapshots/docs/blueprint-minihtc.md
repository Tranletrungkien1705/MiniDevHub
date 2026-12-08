# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & KỸ THUẬT CẤP DOANH NGHIỆP — MINIHTC (AUTOMOTIVE OEM / IMPORTER ERP)

> **Phạm vi khảo sát thực địa mã nguồn:** Phân tích trực tiếp toàn bộ mã nguồn ứng dụng `MiniHTC` (Backend .NET 8, EF Core `Models/` & `Data/`, `Program.cs`, 67 file `Modules/`, `Services/`, `Endpoints/`, Frontend `clientapp/src/` & `wwwroot/`) và đối chiếu trực tiếp với hai hệ thống nghiệp vụ gốc `2010.HTC` (ERP V15 / DMS 4.0 Phân phối — Kho xe — Ngân hàng — Bảo lãnh — Hóa đơn VAT) và `2021.1.TCMotor` (DMSCarSv Xưởng dịch vụ RO — Phụ tùng — Bảo hành — CSKH).
> **Kiến trúc mục tiêu bắt buộc:** 100% Pure React SPA (`clientapp/` -> duy nhất `wwwroot/index.html`) · .NET 8 Clean Modular Architecture · EF Core (PostgreSQL Neon / SQLite) · PdfSharpCore (0 MB SkiaSharp, tối ưu Render Free 512MB) · ClosedXML · Chuẩn Hóa đơn điện tử Thông tư 78/2021/TT-BTC v2.1.0 + XAdES-BES + Hilo CQT.

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ TRƯỞNG THÀNH NGHIỆP VỤ

### 1.1. Bảng Kiểm Kê Chính Xác Từ Mã Nguồn Hiện Hữu

#### A. Thống kê Backend (.NET 8 & EF Core)
| Thành phần mã nguồn | Số lượng đo thực tế | Chi tiết cấu trúc |
|---|---:|---|
| **Thực thể EF Core (`Models/Entities.cs`)** | **676** | `676` `sealed class` (20.425 dòng) tương ứng chính xác `676` `DbSet<>` trong `Data/AppDbContext.cs`. Ngoài ra có `1` bảng phẳng JSON tự tạo bằng SQL `HtcParityRecords` (`HtcParityStoreService.cs`) và `4` bảng tạo bằng DDL thô trong `Modules/Closure/ClosureParityService.cs` (`Fin_StatementPaymentA`, `Fin_MortgageReleaseRequests`, `Sal_OrderPolicyHistories`, `Ord_ForecastOrderPlans`). |
| **`Program.cs` (Monolith Endpoint File)** | **2.743 route** | File đơn lẻ dài **130.717 dòng** (**10,28 MB**), chứa 2.743 Minimal API route inline và DTO cuối file. |
| **Phân hệ `Modules/` (`67` file `.cs`)** | **1.666 route** | • `Finance` (7 file): **322** route<br>• `Operations` (8 file): **266** route<br>• `Sales` (7 file): **244** route<br>• `Reports` (15 file): **236** route<br>• `Master` (5 file): **194** route<br>• `Service` (10 file): **145** route<br>• `Warranty` (5 file): **119** route<br>• `Warehouse` (6 file): **116** route<br>• `Closure` (4 file): **24** MVC Attribute route (`ClosureParityController.cs`) |
| **`Endpoints/` & `Services/AuthEndpoints.cs`** | **18 route** | `ExportEndpoints.cs` (**7** route) + `FullParityEndpoints.cs` (**8** route) + `AuthEndpoints.cs` (**3** route) |
| **TỔNG CỘNG API BACKEND** | **4.427 route** | Tổng số endpoint ánh xạ thực tế trên toàn hệ thống |

#### B. Thống kê Frontend (React SPA vs HTML tĩnh) & Mức độ Kết nối API
| Thành phần UI | Số lượng đo thực tế | Hiện trạng & Vấn đề |
|---|---:|---|
| **Trang React JSX thực (`clientapp/src/pages/`)** | **11 trang** | `DashboardPage.jsx`, `SalesModulePage.jsx`, `WarehouseModulePage.jsx`, `FinanceModulePage.jsx`, `ServiceModulePage.jsx`, `WarrantyModulePage.jsx`, `MasterModulePage.jsx`, `ReportsHubPage.jsx`, `OperationsPage.jsx`, `ParityClosurePage.jsx`, và `ScreenViewerPage.jsx` (**vỏ bọc `<iframe>`**). |
| **Tab chức năng trực tiếp trong React SPA** | **32 tab** | Chỉ ~32 tab nghiệp vụ trực tiếp nằm rải rác trong 9 trang module; toàn bộ phần còn lại điều hướng qua `/screen/*` để nhúng HTML tĩnh trong `<iframe>`. |
| **File HTML tĩnh trong `wwwroot/`** | **1.602 file** | `952` file HTML legacy ở `wwwroot/*.html` + `1` shell `wwwroot/index.html` + `649` file HTML sinh tự động ở `wwwroot/parity/*.html` (dùng JS thuần `wwwroot/js/parity-screen.js`). **Vi phạm tuyệt đối quy tắc 100% React SPA**. |
| **Danh mục màn hình (`SCREENS_CATALOG`)** | **1.724 mục** | `baseline` (367), `reports` (283), `service` (183), `master` (180), `sales` (162), `finance` (162), `closure` (123), `warehouse` (95), `operations` (74), `warranty` (55), `system` (40). |
| **Số API Route mà React SPA thực sự gọi** | **78 (1,76%)** | `75` đường dẫn trong `clientapp/src/api.js` + `3` đường dẫn gọi trực tiếp trong `DashboardPage.jsx` & `ReportsHubPage.jsx`. **98,24% API backend (`~4.349` route) hoàn toàn mồ côi khỏi React SPA**. |

#### C. Thống kê Kiểm soát An toàn, Tín dụng, Tuân thủ & Xuất dữ liệu
| Chỉ số kiểm soát doanh nghiệp | Giá trị đo thực tế | Tác động vận hành |
|---|---:|---|
| `RowVersion` / `ConcurrencyToken` | **0** | Không có khóa lạc quan chống ghi đè đồng thời ở bất kỳ thực thể nào. |
| Kiểm tra Role (`IsInRole` / `RequireRole` / `AddPolicy`) | **9 vị trí** | Trên 4.427 API route, 3.631 route chỉ gắn `.RequireAuthorization()` chung (chỉ cần có JWT hợp lệ là qua), **không kiểm tra quyền hành động** và **không khóa phạm vi theo Đại lý / Ngân hàng / Vùng**. |
| Route mở `.AllowAnonymous()` | **7 nhóm** | Gồm toàn bộ `/api/parity/*` (649 màn hình!), `/api/testcarregisters/*`, `/api/export/*`, `/api/auth/sso-token`, `/api/auth/login|logout|session`. |
| Kiểm soát Hạn mức tín dụng (`CreditLimit`) | **0** | Chưa kiểm soát trần tín dụng đại lý hoặc hạn mức phát hành bảo lãnh ngân hàng. |
| Quy tắc SLA & Leo thang (`SLA` / `Escalation`) | **0** | Không có theo dõi quá hạn phê duyệt, quá hạn nộp cọc, quá hạn giải chấp hay trễ gửi bảo hành. |
| Chuẩn Hóa đơn điện tử TT78 / XAdES-BES / Hilo | **0** | Không có sinh XML chuẩn TT78 v2.1.0, không có ký số XAdES-BES, không có tích hợp Hilo CQT (dù có 3 bảng VAT chồng chéo). |
| Báo cáo Crystal Report `.rpt` (`LegacyRptCatalog`) | **284 mẫu** | Tất cả 284 mẫu (`92` từ `2010.HTC` + `192` từ `2021.1.TCMotor`) đều bị ép vào **14 case `RptDataKind`** trong `HtcExportService.cs`, mỗi case chỉ lấy `.Take(50)` bảng đơn giản. |

---

### 1.2. Chẩn đoán tàn khốc: Tại sao logic nghiệp vụ hiện tại còn "mỏng", đứt gãy & chưa đạt chuẩn Enterprise?

**Điểm trưởng thành nghiệp vụ thực tế (Business Maturity Score): `3.8 / 10`**

Hệ thống hiện rơi vào nghịch lý **"Cơ sở dữ liệu khổng lồ — Lớp vận hành thực tế rỗng & đứt gãy"**. Dưới đây là 8 căn bệnh cốt lõi được chứng minh trực tiếp từ mã nguồn:

1. **Nghịch lý "Bản sao JSON giả" trên 649 màn hình Parity (`HtcParityRecords`)**:
   - Toàn bộ 649 màn hình `wwwroot/parity/*.html` không kết nối với 676 bảng EF Core thật. Thay vào đó, `parity-screen.js` gọi vào `/api/parity/{screenCode}` (mở `.AllowAnonymous()`) để đọc/ghi vào một bảng JSON duy nhất `HtcParityRecords`. Khi truy vấn lần đầu, `HtcParityStoreService.SeedScreenAsync()` tự bịa 10 dòng giả qua `GenerateRealisticRow()`. Dữ liệu sửa trên 649 màn hình này **hoàn toàn vô hình** với các phân hệ Bán hàng, Kho, Tài chính và Báo cáo.
2. **Kiến trúc Hybrid `<iframe src>` & Thiếu Pagination / Export đồng bộ trên React SPA**:
   - `ScreenViewerPage.jsx` bọc **1.602 file HTML tĩnh** bằng `<iframe>` và phải inject CSS/JS vá lỗi thủ công qua `onLoad`.
   - Trong 6 trang module chính của React (`Sales`, `Warehouse`, `Finance`, `Service`, `Warranty`, `Master`):
     - `SalesModulePage`, `FinanceModulePage`, `WarehouseModulePage`, `ServiceModulePage`, `WarrantyModulePage` đều **thiếu hoàn toàn `<Pager>` phân trang** (chỉ đổ thô hoặc cắt `.slice(0, 80)`).
     - `WarehouseModulePage`, `ServiceModulePage`, `WarrantyModulePage` **thiếu nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên thanh công cụ đầu trang (`PageHeader`).
     - Rò rỉ nhãn dev nội bộ (`FrmMngDeal`, `port 1:1`, tên form/namespace kỹ thuật cũ) trong `screensCatalog.js` và `SalesModulePage.jsx`.
3. **React UI gọi đường Stub giả thay vì Luồng nghiệp vụ thật đã có ở Backend**:
   - **Thảm họa Bảo hành (`WarrantyModulePage.jsx`)**: React UI nối vào `/api/wclaims` (`Program.cs:1640`, bảng `WarrantyClaimTC` chỉ có 5 trường rời rạc — chính ghi chú trong mã nguồn xác nhận đây là tính năng tự chế). Toàn bộ hệ thống kiểm định bảo hành thực sự (`ServiceWarrantyClaims`, Engine đa nhánh `approve-check`, `htc-confirm`, `htc-reject`, `Bulletin` triệu hồi VIN, `HMC Sync` tại dòng `32888–34007`) **bị bỏ rơi hoàn toàn ngoài React SPA**.
   - **Phê duyệt Đơn hàng (`SalesModulePage.jsx:100–115`)**: Khi bấm "Duyệt C1", UI tự hardcode `salesPolicy: 'SP01'`, `unitPriceInit: 650000000` và lấy `approvedQuantity = requestedQuantity`, không gọi `/api/salesorders/{no}/recalc-duedates`, biến quy trình duyệt nhu cầu & chính sách giá thành 1 nút bấm hình thức.
   - **Tài chính mở rộng (`ParityClosurePage.jsx` -> `ClosureParityService.cs`)**: Sổ phụ `Fin_StatementPaymentA` và Đề nghị giải chấp `Fin_MortgageReleaseRequests` lưu ở 4 bảng SQL thô tách rời, không tự động đối soát vào `PmtPayments` và không mở khóa thế chấp VIN trên `BankCarMortages`.
4. **Đứt gãy Cổng Kiểm soát Tài chính & Xuất xe (`DutyCompleted Gate` bị vô hiệu hóa)**:
   - Theo nghiệp vụ ô tô chuẩn (`2010.HTC`), chỉ được xuất xe (`DeliveryOrder`) khi `DutyCompletedPercent >= 100%` (Tổng tiền cọc đã duyệt `F` + Tổng giá trị bảo lãnh hiệu lực $\ge$ Giá trị xe) và xe không bị thế chấp (`BankCarMortages`).
   - Hiện tại, `POST /api/deliveryorders` (`Program.cs:93947`) và `approve1`/`approve2` (`Program.cs:94126–94179`) **không hề kiểm tra** tiền cọc, bảo lãnh hay thế chấp. Kế toán và Kho có thể xuất xe khỏi bãi khi đại lý chưa đóng đồng nào hoặc xe đang bị ngân hàng giữ giấy tờ thế chấp.
5. **Tê liệt đồng bộ trạng thái giữa Thanh toán / Bảo lãnh và Trạng thái Xe (`Car_Car`)**:
   - `POST /api/bankpms/{no}/approve` (`Program.cs:9557`) chỉ đổi `PaymentStatus = "A"` và gán số ghi sổ `"GS..."`, **không tự động tính lại `Car_Car.PaymentStatus` (`P -> F`)**.
   - `POST /api/bankgrts/{no}/settle` (`Program.cs:9182`) chỉ set `FlagSettled = "1"`, **không kiểm tra đã thu đủ phí bảo lãnh (`Fee`)**, không kiểm tra đã thanh toán đủ giá trị các VIN bên trong, và không giải tỏa trạng thái thế chấp liên quan.
6. **Vô hiệu hóa Phân quyền RBAC, Tách nhiệm vụ (SoD) & Khóa đồng thời (`Optimistic Concurrency`)**:
   - Dù có đủ bảng `SysUser`, `SysGroup`, `SysObject`, `MapSysGroupSysUser`, `MapSysGroupSysObject`, toàn bộ API chỉ dừng ở xác thực có JWT, **không ép `Map_SG_SO` (`FlagRead/Write/Delete/Approve`) và `DataScope` (`DealerCode`, `BUPattern`, `BankCode`)**. Một nhân viên đại lý có thể gọi API xem/duyệt chứng từ của đại lý khác; cùng 1 tài khoản vừa lập đơn/bảo lãnh/hóa đơn vừa tự phê duyệt 2 cấp.
   - Không có `RowVersion` nên thao tác `MapVIN`, duyệt `DO`, duyệt `BankGrt` đồng thời gây mất dữ liệu âm thầm.
7. **Hóa đơn GTGT sai chuẩn kế toán đa thuế suất & Trống hoàn toàn TT78 / XAdES-BES / Hilo**:
   - Tồn tại song song 3 thực thể VAT (`VatInvoice`, `VatHtcInvoice`, `VatTcgInvoice`). Thuế suất được gắn ở cấp Header (chính comment ở `Program.cs:9951` xác nhận chưa hỗ trợ thuế suất theo từng dòng hàng), không thể xuất 1 hóa đơn có cả xe 8%/10% và phụ kiện/dịch vụ thuế suất khác.
   - Thiếu hoàn toàn quy trình kết xuất XML chuẩn **Thông tư 78 v2.1.0**, chữ ký số **XAdES-BES**, và đẩy/tra cứu **Hilo CQT**.
8. **Trung tâm Báo cáo BI là "Bình mới rượu rỗng"**:
   - 284 mẫu Crystal Report đều gọi về 14 case switch trong `HtcExportService.cs`, trả đúng 50 bản ghi thô đầu bảng. Không có tính toán tuổi nợ `RptCarDeliveryOut_ButNotDutyComplete` (6 nhóm `1-15 .. >360`), không có tính phí bảo lãnh theo ngày, không có doanh thu thuần sau chiết khấu, không có hiệu suất KTV/khoang xưởng hay chi phí `CPV` bảo hành.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END BUSINESS FLOWS)

### 2.1. Sơ đồ Luồng Nghiệp vụ Khép kín Toàn hệ thống (Mermaid `flowchart TD`)

```mermaid
flowchart TD
    M0["0. Master Data & Tín dụng (Dealer, Spec/Màu, Price, Bank, Calendar, CreditLimit)"] --> S1["1. Hợp đồng Nguyên tắc & Hạn mức (PrincipleContract: P -> DlrSign -> HTC A1/A2)"]
    S1 --> S2["2. Đặt hàng Demand-Supply (SalesOrder: P -> A1 + Calendar DueDates -> A2 Supply Alloc -> F)"]
    S2 --> S3["3. Hợp đồng Đại lý 2 bên (DMS40 DC: NS/P/P -> DlrSign=A -> HTC A1 -> S/A/A2)"]
    S3 --> S4["4. Nhập kho CBU/CKD, PDI, Đóng thùng CB & MapVIN (Manual/Auto + RowVersion Lock)"]
    S4 --> S5["5. Thu tiền Cọc & Đối soát Sổ phụ (BankPM: P -> TCF Match -> A -> F -> Car.PaymentStatus)"]
    S4 --> S6["6. Bảo lãnh NH BL/LCTC/LCUP/EPLC & Thế chấp (BankGrt: P -> A -> Ext/Discount -> F/C)"]
    S5 --> G1{"Cổng Tài chính: DutyCompleted >= 100% & Không Thế chấp?"}
    S6 --> G1
    G1 -- "Thiếu cọc/BL hoặc Đang Thế chấp" --> E1["Chặn xuất xe | Cảnh báo SLA | Đề nghị Giải chấp (Bank Confirm) / Công văn Gia hạn BL"]
    E1 --> S5
    G1 -- "Đạt 100% & Đã Giải chấp" --> S7["7. Lệnh Xuất xe (DO: P -> A1 Kế toán -> A2 Kế hoạch) + Vận chuyển + Bảo hiểm + BBBG"]
    S7 --> S8["8. Hóa đơn GTGT TT78 v2.1.0 (P -> F -> Gán Số đồng biến -> XML + XAdES-BES -> Hilo CQT)"]
    S8 -- "Sai sót / Thay thế" --> S8R["HĐ Điều chỉnh (ADJ) / Thay thế (REPLACE -> Hủy HĐ gốc C)"]
    S7 --> S9["9. Giao dịch Bán lẻ & CSKH (DealerDeal -> Biển số -> Khảo sát CSI -> Bảo dưỡng định kỳ)"]
    S9 --> S10["10. Dịch vụ Xưởng & Phụ tùng (App -> Reception 24 mục -> RO: CRE -> PRT -> HRO -> INGA -> RPRD -> CEND -> PAID -> FNS)"]
    S10 -- "Hạng mục ROWARRANTY" --> S11["11. Bảo hành & Triệu hồi (Warranty: approve-check -> PEND -> SENT -> CONF -> ACCE/REVERT/REJ -> HMC Sync)"]
    S8 --> BI["12. Trung tâm BI & Quyết toán (16 Báo cáo quản trị, Drill-down VIN, Excel/PDF)"]
    S11 --> BI
```

### 2.2. Đặc tả 8 Luồng Nghiệp vụ Cốt lõi, Máy trạng thái, Ngoại lệ & Hoàn tác

#### Luồng 1: Quản lý Nhu cầu, Phân bổ Nguồn cung & Đơn đặt hàng (`SalesOrder`: `SOP` / `SOU`)
* **Quy trình hàng ngày:**
  1. Đại lý lập Đơn hàng (`SOP` theo kế hoạch tháng hoặc `SOU` ngoài kế hoạch) trên React UI, hệ thống kiểm tra `Dealer.FlagActive == '1'`, `Spec/Color` còn hiệu lực, không trùng khóa `(Model, Spec, Color)`. Trạng thái khởi tạo thẳng là **`P`** (Chờ duyệt).
  2. Kế hoạch HTC kiểm tra nhu cầu (`A1`): Chọn chính sách bán hàng thực (`SPCode` từ `SalesPolicyMst`), duyệt số lượng từng dòng (`ApprovedQuantity`), đơn giá khởi tạo (`UnitPriceInit >= 1.0`), ngày giao dự kiến, gán cứng `MapVINRanking = 5.0m` khi khởi tạo.
  3. **Tự động tính 3 mốc hạn theo `Mst_Calendar`** (`CalendarType='WorkingDay'`, `StatusValue=0`):
     * `DepositDutyEndDate` = ngày làm việc thứ `Calendar_DepositDuty_DayT` từ `ApprovedDate`.
     * `GrtEndDate` = ngày làm việc thứ `Calendar_GrtDuty_DayT` từ `ApprovedDate`.
     * `CarDueDate` = `DepositDutyEndDate + (CKD & !Ambulance ? 45 : CBU & !Ambulance ? 60 : 80) ngày lịch`.
     * Nếu `Mst_Calendar` chưa cấu hình đủ xa dẫn đến ngày `NULL` $\rightarrow$ **Chặn cứng (`WorkingDayNotBeSet`)** yêu cầu Admin bổ sung lịch trước khi duyệt.
  4. Chạy **Engine Phân bổ Supply (`Supply Allocation`)**: Tính `SupplyPercent = QtyDemand_Dealer / TotalDemand_AllDealers`, gán thứ hạng `Rank`, ghi `QtyProcess1/2/3`, tính `QtyRemain` (Back-Order) và chuyển đơn sang **`A2`** (Xác nhận cung).
* **Bảng chuyển trạng thái & Hoàn tác:**

| Từ trạng thái | Hành động | Sang trạng thái | Guard & Điều kiện bắt buộc | Hoàn tác / Ngoại lệ |
|---|---|---|---|---|
| `(Mới)` | Đại lý tạo SO | `P` | `Dealer` active; có $\ge 1$ dòng; `Qty > 0`; không trùng `(Model, Spec, Color)` | — |
| `P` | HTC Duyệt C1 (`approve1`) | `A1` | `Maker != Checker`; đủ `YearProduction`; `UnitPriceInit >= 1`; đủ lịch `Mst_Calendar` | `A1 -> P` (`unapprove`) chỉ khi chưa phát sinh `DC` hoặc `MapVIN` |
| `A1` | HTC Duyệt Supply (`approve2`) | `A2` | Đã chốt phân bổ Supply; tổng `Approved2Qty <= SupplyAvailable` | Không cho hủy ngang; phải điều chỉnh giảm qua `SoSupportUpdate` |
| `P` | Đại lý/HTC Hủy (`cancel`) | `C` | Chỉ cho phép tại `P`; kiểm tra `BUPattern`; ghi duy nhất cột `SOStatus='C'` | Hủy lô trả kết quả từng mã (`Hashtable`), không fail chùm |
| `P` | HTC Từ chối (`reject`) | `R` | Bắt buộc có `RejectReason` | Tách biệt hẳn với `C`; đại lý phải tạo đơn mới nếu đặt lại |
| `A2` | Giao hết toàn bộ VIN | `F` | 100% số lượng đã ghép VIN và xuất kho `DO = A2` | — |

#### Luồng 2: Hợp đồng Nguyên tắc (`PrincipleContract`) & Hợp đồng Đại lý 2 bên (`DMS40_CT_DealerContract`)
* **Quy trình & Máy trạng thái kép (`DlrCtrStatus` · `DlrSignStatus` · `HTCSignStatus`):**
  1. Khởi tạo hợp đồng nguyên tắc năm (`PrincipleContract`) quy định `CreditLimit` và ngân hàng tài trợ mặc định.
  2. Lập hợp đồng mua bán xe (`NS, P, P`): Gắn danh sách xe/model, chọn ngân hàng tài trợ (`BankCodeMD`). Kiểm tra: `CurrentDebt + ContractAmount <= Dealer.CreditLimit` (nếu vượt trần $\rightarrow$ bắt buộc chuyển nhánh xin phê duyệt ngoại lệ `HTC_EXEC_DIRECTOR`).
  3. Đại lý ký xác nhận (`NS, A, P`) $\rightarrow$ HTC kiểm tra & duyệt C1 (`NS, A, A1`, có thể từ chối về `R`) $\rightarrow$ Giám đốc HTC ký C2 (`S, A, A2`). Khi có phụ lục điều chỉnh giá/xe $\rightarrow$ lập DC điều chỉnh (`AJ, A, A2`).
* **Ngoại lệ Hủy Hợp đồng & Hủy Bảo lãnh (`CancelMinutes` & `CancelBankMD`):**
  * Chỉ được hủy hợp đồng đã ký (`S`/`A`) thông qua **Biên bản hủy hợp đồng**: `P` $\rightarrow$ Đại lý ký (`DlrSignCcMnStatus=A`) $\rightarrow$ HTC C1 (`A1`) $\rightarrow$ HTC C2 (`A2` / `CancelMinutesStatus=F`) $\rightarrow$ Tự động hủy hợp đồng gốc (`DlrCtrStatus='C'`), giải phóng xe chưa xuất hóa đơn và chưa giao.
  * Nếu hợp đồng có bảo lãnh ngân hàng, bắt buộc chạy song song **Đề nghị hủy bảo lãnh (`CancelBankMD`)**: `P -> A (HTC duyệt gửi NH) -> F (Ngân hàng xác nhận giải tỏa)`.

#### Luồng 3: Nhập kho Xe, Kiểm định PDI, Đóng thùng CB, Chuyển kho & MapVIN
* **Quy trình hàng ngày:**
  1. Nhập xe từ Cảng (`CBU`) hoặc Nhà máy (`CKD` với đầu VIN `RLU%` qua `StoragePdiVin`), kiểm tra QC/CQ; nếu xe lỗi trầy xước/kỹ thuật bật `FlagRepair = Y` chuyển xưởng nội bộ sửa trước khi mở bán (`FlagRepair = N`).
  2. **Đóng thùng xe thương mại (`Sto_CBReq`)** & **Chuyển kho vùng (`Sto_StorageRearrange`)**: Phải lập kèm Yêu cầu vận chuyển (`Sto_RearrangeTranspReq`) và Yêu cầu bảo hiểm vận chuyển (`InsuranceReq`: `DRAFT -> PENDING -> APPROVED -> COMPLETED` kèm số đơn `PolicyNo`).
  3. **MapVIN (Ghép VIN vào xe đặt hàng):**
     * **Auto-MapVIN:** Phân bổ tự động theo tỷ lệ kho `AutoMapVinStorageRate` và cấu hình ưu tiên `Mst_AtmvNewSpec` theo thứ tự đơn hàng/cọc đủ.
     * **Manual MapVIN:** Ghép thủ công dưới khóa lạc quan `RowVersion` trong Database Transaction. Tự động chạy kiểm tra `dealerdeals/warning` (lỗi cứng nếu sai `Model+Spec`; cảnh báo nếu lệch màu `ColorCode`).
* **Quy tắc Hoàn tác (`UnmapVIN / Đổi VIN`):**
  * Chỉ cho phép gỡ VIN (`MapVINType: M/A -> N`, `VIN = NULL`) khi `Car_Car.FlagAllowChangeVIN == '1'` VÀ xe **chưa nằm trong Lệnh xuất xe `DO` đang `A1/A2`**, **chưa có hóa đơn VAT `F`**, **chưa có biên bản giao xe**.

#### Luồng 4: Thu tiền Cọc (`BankPM`), Đối soát Sổ phụ (`TCF`), Bảo lãnh (`BankGrt`) & Thế chấp (`BankMortage`)
* **Luồng Thanh toán & Đối soát Sổ phụ:**
  * Tỷ lệ cọc chuẩn bắt buộc: **`SOU` = 60%**, **`SOP-CBU` = 30%**, **`SOP-CKD` = 15%**.
  * Khi Kế toán tạo hoặc nhập sổ phụ `Fin_StatementPaymentA`, hệ thống đối khớp tự động với `PmtPayments` (số tiền, `DealerCode`, nội dung chuyển khoản, kiểm tra không vượt giá xe `OverDeposit`, kiểm tra `Car_Car.DlrCtrNo` khớp hợp đồng).
  * Kế toán trưởng duyệt `BankPM` (`P -> A -> F`): Tự động cấp `AccountingRecordNo` và tính lại **trên toàn bộ VIN của phiếu**:
    $$\text{Nếu } \left|\text{UnitPriceActual} - \sum \text{PmtPaymentDetail.Amount}_{[\text{Status}=F]}\right| < 0.001 \Rightarrow \text{Car\_Car.PaymentStatus} = 'F' \text{ (ngược lại } 'P')$$
* **Luồng Bảo lãnh (`BL`, `LCTC`, `LCUP`, `EPLC`):**
  * Khi tạo (`P`): Kiểm tra `LCUP` bắt buộc có `NumberOfDaysDeferredPayment >= 0`; kiểm tra tổng giá trị BL đang hiệu lực của Đại lý tại Ngân hàng $\le$ `MaxCreditLimit`.
  * Khi duyệt (`P -> A`): Bắt buộc `Term >= WarningPeriod` và `TermActual >= WarningPeriod`; tự tính `TermWarning = TermActual - WarningPeriod`; lan trạng thái `A` xuống toàn bộ `BankGuaranteeDtl` và cập nhật `DateEnd_01`, `DateEnd_Discount`.
  * **Ngoại lệ giữa kỳ:**
    * *Gia hạn BL (`GrtClaimExt`)*: Lập công văn gia hạn gửi Ngân hàng khi còn $\le 30$ ngày.
    * *Cắt xe khỏi BL (`cancel-car`)*: Chặn cứng bởi 4 guard hạ nguồn (`DocReqCar`, `DeliveryOrder`, `BankPayment`, `VatInvoice`).
    * *Chiết khấu thực trả (`ReqPaymentDiscount`)*: Chỉ cho ghi `DiscountPmtDate` & `DiscountPmtValue` khi có ĐNCK trạng thái `A2` thuộc ĐNCK đã ký `S`; khi mọi BL trong ĐNCK đủ CK $\rightarrow$ ĐNCK tự chuyển `F`.
  * **Tất toán (`A -> F/C`):** Chỉ cho tất toán khi đã thu đủ `Fee` (phí bảo lãnh) và mọi VIN trong chi tiết đã hoàn tất thanh toán (`PaymentStatus = 'F'`). Khi mọi dòng `BankGuaranteeDtl` không còn `P/A/A1/A2/F` $\rightarrow$ Header tự đóng `C`.
* **Luồng Thế chấp & Giải chấp:**
  * Khi xe bị thế chấp tại ngân hàng (`BankCarMortages.IsActive = '1'`), khóa cứng không cho xuất `DO` và không cho giao hồ sơ gốc (`Car_DocReq`).
  * Sau khi đại lý nộp đủ tiền (`PaymentStatus = 'F'`), Kế toán lập `Fin_MortgageReleaseRequests` (`P`) $\rightarrow$ `BANK_PARTNER_USER` xác nhận giải chấp (`A`) $\rightarrow$ Tự động mở khóa `BankCarMortages.IsActive = '0'` để điều vận giao hồ sơ và xuất xe.

#### Luồng 5: Cổng Tài chính (`DutyCompleted Gate`), Lệnh Xuất xe (`DO`), Vận tải & Bàn giao
* **Cổng chặn bắt buộc (`Hard Gate`) trước khi tạo/duyệt `DO`:**
  $$\text{DutyCompletedPercent} = \frac{\sum \text{Deposit\_Paid\_F} + \sum \text{Active\_GrtValue}}{\text{UnitPriceActual}} \times 100\%$$
  * **Điều kiện bắt buộc:** (1) `DutyCompletedPercent >= 100%` (hoặc có bản ghi `ApprovalOverrideLogs` được `HTC_EXEC_DIRECTOR` ký số), (2) `BankCarMortages.IsActive != '1'`, (3) Đã có `Car_DocReq` hợp lệ, (4) Đã có `InsuranceReq` nếu vận chuyển đường bộ/thủy liên tỉnh.
* **Máy trạng thái `DO`:**
  * `P` $\rightarrow$ Cấp 1 Kế toán (`approve1`): `true -> A1`; `false -> R` (đồng thời chuyển dòng xe `ConfirmStatus='R'` và trả xe về `FlagAllowChangeVIN='1'` để cho phép đổi VIN).
  * `A1` $\rightarrow$ Cấp 2 Kế hoạch (`approve2`): `true -> A2`; `false -> P` (bỏ duyệt trả về Cấp 1).
  * `A2` (hoặc tạo hàng loạt `create-auto` theo đợt `D4CDONo` `RULE1/RULE2` lấy địa chỉ từ `DealerAddress01` & kho từ `Car_VIN.StorageCodeCurrent`) $\rightarrow$ Sinh **Kế hoạch vận chuyển (`TranspPlan`)** $\rightarrow$ Gắn thiết bị **GPS (`Sto_StoBalanceGPS`: `P -> M`)** $\rightarrow$ Lập **Biên bản bàn giao (`Sto_DlvMinutes`)** $\rightarrow$ Xác nhận giao xe thành công (`DeliveryOutDate`, `ConfirmStatus = 'F'`) và ghi xuất kho vật lý.

#### Luồng 6: Hóa đơn GTGT Hợp nhất & Hóa đơn Điện tử TT78 v2.1.0 / XAdES-BES / Hilo CQT
* **Quy trình chuẩn pháp lý:**
  1. Lập nháp Hóa đơn (`VatHTCStatus = P`) từ các xe đã `DO = A2` hoặc đã thanh toán. Từng dòng xe/dịch vụ chọn đúng mã thuế suất `TaxRateCode` (`KCT`, `0%`, `5%`, `8%`, `10%`). Hệ thống tự cộng 9 cột tổng hợp ở Header (không nhận số tiền tự sửa từ client).
  2. Kế toán trưởng duyệt nội bộ (`P -> F`, khóa sửa, lan `HTCStatusDetail = 'F'`).
  3. Cấp số hóa đơn (`AssignInvoiceNo`): Kiểm tra nghiêm ngặt **số hóa đơn $\ge 7$ ký tự số, không trùng trong cùng ký hiệu, và ngày hóa đơn phải đồng biến**: $\text{Ngay}(\text{SoLienDuoi}) \le \text{NgayMoi} \le \text{Ngay}(\text{SoLienTren})$.
  4. **Kết xuất XML TT78 v2.1.0:** Tự động đọc tổng tiền thanh toán bằng chữ tiếng Việt chuẩn `<TgTTTBChu>`, lấy đầy đủ thông tin `<NBan>` và `<NMua>` (MST, tên pháp nhân, địa chỉ từ `Mst_Dealer` hoặc `DealerCustomer`).
  5. **Ký số XAdES-BES & Đẩy Hilo CQT:** Gửi sang dịch vụ ký số XAdES-BES và truyền qua cổng Hilo nhận về `OS_HDDT_InvoiceCode` (Mã cơ quan thuế / Mã tra cứu) + lưu vết vào `VatHiloTransmissions`.
* **Ngoại lệ Điều chỉnh & Thay thế:**
  * Hóa đơn đã đẩy CQT (`OS_HDDT_InvoiceCode != ''`) **tuyệt đối cấm xóa thường**.
  * Nếu sai sót $\rightarrow$ Lập **HĐ Điều chỉnh** (`INVOICEADJ`: `ADJINCREASE` / `ADJDESCREASE`) hoặc **HĐ Thay thế** (`INVOICEREPLACE`, trỏ `RefNo` về hóa đơn gốc, tự động chuyển hóa đơn gốc sang `VatHTCStatus = 'C'` và xuất Biên bản thỏa thuận theo NĐ 123).

#### Luồng 7: Dịch vụ Xưởng (`RO` 9 Trạng thái) & Kho Phụ tùng (`Ser_Order_Part`)
* **Quy trình tiếp nhận & sửa chữa (`DMSCarSv`):**
  1. Đặt hẹn (`Ser_App`: `1 Mới tạo -> 2 Xác nhận -> 3 Tiếp nhận / 4 Hủy / 5 Đã liên hệ chưa xác nhận`).
  2. Tiếp nhận xe tại xưởng (`Ser_ReceptionF`: `P Tiếp nhận -> A Giao xe`): Bắt buộc điền **24 hạng mục kiểm tra 5 nhóm A..E** (Khoang lái 7, Trước/Sau 2, Khoang động cơ 9, Lốp 4, Cốp sau 2) và **5 khe ảnh** (`BODYPAINT`, `R_SIGNCUS`, `R_SIGNCVDV`, `D_SIGNCUS`, `D_SIGNCVDV`).
  3. Lập Báo giá (`CRE -> PRT`) $\rightarrow$ Chuyển thành Lệnh sửa chữa (`HRO`) $\rightarrow$ Gán KTV & Khoang sửa (`INGA`, theo dõi `Cavities`) $\rightarrow$ Hoàn thành kỹ thuật (`RPRD`) $\rightarrow$ Kiểm tra cuối QC (`CEND`) $\rightarrow$ Thu ngân thanh toán (`PAID`: tách biệt khách trả `ROREPAIR`, bảo hiểm `ROINSURANCE`, bảo hành `ROWARRANTY`, nội bộ `LOCAL`, đối trừ điểm/voucher) $\rightarrow$ Giao xe hoàn tất (`FNS`).
  4. Nhánh ngoại lệ: Chuyển `W4P` (Chờ phụ tùng), `HPA/NORE` (Hẹn lại), hoặc `REJ` (Hủy lệnh — bắt buộc đã nhập trả toàn bộ phụ tùng xuất ra trước khi hủy).
* **Đặt hàng & Quản lý Kho Phụ tùng:**
  * Đặt hàng phụ tùng (`Ser_Order_Part`): Phía đại lý (`P Mới tạo -> A Đã gửi NCC -> F Hoàn thành / R Từ chối`); phía Nhà cung cấp `TST` (`1 Chờ duyệt -> 2 Đã duyệt chờ hoàn thiện -> 4 Đã hoàn thiện / 7 Đơn lỗi chờ kinh doanh điều chỉnh`).
  * Khiếu nại đơn hàng phụ tùng (`Ser_OrderComplain`: `P -> A` ở DMS; `1 -> 15 -> 21/31` ở TST).
  * Quản lý tồn khả dụng: `AvailableQty = OnHandQty - ReservedQty`. Xuất kho theo RO (`StockOut`) trừ tồn thực tế trong Transaction; chặn xuất âm kho.

#### Luồng 8: Thẩm định Bảo hành Chính hãng (`ServiceWarrantyClaim`) & Triệu hồi (`Bulletin`)
* **Quy trình khép kín (Loại bỏ `/api/wclaims` giả):**
  1. Sinh nháp phiếu Bảo hành (`PEND`) tự động từ RO có công việc `ROWARRANTY`, tự động nhận diện loại xe: CKD (`VIN LIKE 'RLU%'`), HTMV (`VIN LIKE 'RLU%' AND NOT LIKE 'RLUU%'`), hay CBU.
  2. Bắt buộc chạy **Engine Tiền kiểm tra (`approve-check`)** theo ma trận `(ROWTypeCode × ROWTypeDtlCode)`:
     * Kiểm tra VIN, Số Km hiện tại không trống.
     * Nhánh `XM/SB × A/B/P/W` và `PT × S`: Bắt buộc có `FinishedDate` và `ClaimDate - FinishedDate <= 7 ngày`.
     * Mọi nhánh trừ `TC`: Phải có **duy nhất 1 công việc chính (`CVC`)** có `FlagWarranty = '1'` trong `ServiceItemMst`.
     * Nhánh `BT × C`: `CVC` phải thuộc một `Bulletin` đang hoạt động (`FlagActive = '1'`), chưa quá `DateExpired`, và VIN phải đang ở trạng thái `'P'` trong `BulletinVins`.
     * Nhánh `A`: Bắt buộc có `SerialNo`; Nhánh `B`: Bắt buộc có `BatteryNo`; Nhánh `SB × A/P/W`: Kiểm tra `FinishedDate <= WarrantyExpiresDate` và `Km <= WarrantyKM`.
  3. Đại lý gửi (`PEND -> SENT`) $\rightarrow$ Chuyên viên Bảo hành HTC xem xét (`CONF`) $\rightarrow$ Chấp thuận (`ACCE`) hoặc Hoàn trả đại lý sửa (`REVERT`) hoặc Từ chối vĩnh viễn (`REJ` — ngõ cụt).
  4. Khi `ACCE`: Tự động tính tiền công & phụ tùng theo công thức `Factor * Price * Qty * (1 + VAT/100)`, đẩy sự kiện vào `IntegrationOutbox` để gọi Web Service/Webhook đại lý (`Dealer.WsUrlAddr`, nếu thiếu ghi cảnh báo outbox chứ không treo giao dịch) + đồng bộ `HMC Sync` + chuyển sang bảng đối trừ công nợ cuối tháng với đại lý.

### 2.3. Bảng Kiểm soát SLA, Leo thang Cảnh báo & Bàn giao Liên ứng dụng

| Nghiệp vụ / Điểm kiểm soát | Ngưỡng SLA | Cơ chế Leo thang tự động (`SlaEscalationAlerts`) |
|---|---|---|
| Duyệt nhu cầu Đơn hàng (`SO: P -> A1`) | `<= 24 giờ` làm việc | Quá 24h cảnh báo `HTC_SALES_PLANNER`; quá 48h leo thang `HTC_EXEC_DIRECTOR` |
| Nộp tiền cọc sau khi duyệt `A1` | Trước/đúng `DepositDutyEndDate` | Nhắc trước 2 ngày (`DEALER_MANAGER_USER`); quá hạn gắn cờ phạt trả chậm & khóa lập DO mới |
| Bảo lãnh sắp hết hạn (`Status = 'A'`) | Còn `<= 30 ngày` | Cảnh báo Kế toán ĐL & `HTC_FINANCE_MAKER` lập công văn gia hạn (`GrtClaimExt`) |
| Ngân hàng xác nhận Giải chấp sau tất toán | `<= 24 giờ` sau `PaymentStatus = F` | Quá 24h cảnh báo `BANK_PARTNER_USER` & `HTC_FINANCE_CHECKER` |
| Duyệt Lệnh xuất xe (`DO: P -> A1 -> A2`) | `A1 <= 4h`, `A2 <= 4h` | Gắn thẻ quá hạn trên màn hình điều hành Kế toán / Điều vận |
| Ký số & Đẩy Hóa đơn lên Hilo CQT | Trong ngày (`<= 23:00` ngày lập) | Cảnh báo khẩn Kế toán trưởng để tránh phạt chậm phát hành HĐĐT theo NĐ 123 |
| Gửi Bảo hành sau ngày sửa xong RO | `<= 7 ngày` (Luật cứng) | Ngày thứ 5 tự động gửi cảnh báo cho Cố vấn dịch vụ & Đại lý trước khi hệ thống chặn ở ngày thứ 7 |

**Bàn giao Liên ứng dụng (Cross-App Handoffs):**
* **MiniSSO:** Xác thực tập trung OIDC/JWT, ánh xạ Claims sang `Sys_User` để lấy đủ `DealerCode`, `BUPattern`, `BankCode`, `TransporterCode`, `InsCompanyCode`.
* **MiniDMS / MiniShowroom:** Đồng bộ danh mục `Model/Spec/Color/CarPrice` & tồn kho khả dụng; nhận khách hàng tiềm năng/lái thử/cọc bán lẻ chuyển thành `DealerDeal`.
* **QinvoiceLite / MiniTVAN:** Nhận payload Hóa đơn GTGT chuẩn TT78 v2.1.0, thực hiện ký số `XAdES-BES`, đẩy cổng Hilo CQT và trả về `OS_HDDT_InvoiceCode` + XML đã ký lưu vào `VatHiloTransmissions`.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% REACT SPA)

**Chuẩn triển khai chung cho toàn bộ 20 màn hình Master bên dưới:**
* Xây dựng hoàn toàn bằng **React Component** kết nối trực tiếp bảng EF Core thật (thay thế hoàn toàn `40+` danh mục chung 4 cột phẳng và **xóa bỏ** `180` màn hình `master` HTML/iframe).
* Đủ **tất cả cột nghiệp vụ 1:1**; form Thêm/Sửa có Validate FK thời gian thực; Cấm xóa cứng bản ghi đã phát sinh giao dịch (chuyển sang Soft-Deactivate `FlagActive = '0'`).
* Bắt buộc có **Tìm kiếm đa trường + Lọc trạng thái + Phân trang `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`) + Nút **`Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên thanh công cụ đầu màn hình.

| STT | Màn hình Master React (`/mod/master/...`) | Bảng DB EF Core | Cột nghiệp vụ bắt buộc (1:1) | Khóa ngoại (FK) & Ràng buộc |
|---:|---|---|---|---|
| 1 | **Đại lý (`Mst_Dealer`)** *(Nâng cấp từ 10 ô hiện tại)* | `Dealers` | `DealerCode` (PK), `DealerName`, `DealerType` (3S/2S/TCG), `BUCode`, `BuPattern`, `AreaCode`, `ProvinceCode`, `DealerScale`, `MRKAMCode`, `CompanyName`, `TaxCode`, `CompanyAddress`, `ShowroomAddress`, `GarageAddress`, `DirectorName/Phone/Email`, `SalesManagerName/Phone/Email`, `GarageManagerName/Phone/Email`, `TCKTEmail`, `Signer`, `SignerPosition`, `CtrNoSigner`, `HTCStaffInCharge`, `WarrantyStaffInCharge`, `WsUrlAddr`, `CreditLimit`, `UsedCredit`, `FlagAutoLXX`, `FlagAutoMapVIN`, `FlagAutoSOAppr`, `FlagDoiTac`, `FlagActive` | FK `ProvinceCode -> MstProvinces`, `AreaCode -> Areas`, `MRKAMCode -> MrkMstAreaMarkets`. Cấm xóa khi đã có `SO/DC/DO/CarVin`. Bắt buộc MST 10/13 số & `WsUrlAddr` hợp lệ |
| 2 | **Khu vực, Tỉnh/Thành, Huyện & Vùng KD** *(Tách khỏi `generic`)* | `Areas`, `MstProvinces`, `MstDistricts`, `MstZones`, `DealerZones` | `AreaCode`, `AreaName`, `AreaRootCode`, `Level` (tự tính), `AreaBUPattern`, `ProvinceCode`, `ProvinceName`, `DistrictCode`, `DistrictName`, `ZoneCode`, `ZoneName`, `DealerCode` | Khóa kép `(ProvinceCode, DistrictCode)`. Chặn sửa `AreaRootCode` gây vòng lặp cây |
| 3 | **Model xe, Phiên bản Spec & OCN** *(Nâng cấp đầy đủ cột)* | `CarModelStds`, `CarSpecs`, `CarOcns` | `ModelCode`, `ModelName`, `ModelProductionCode`, `ModelSeries`, `SegmentCode`, `AssemblyStatus` (CBU/CKD/DKD), `SpecCode`, `SpecDesc`, `BasePrice`, `FlagInvoiceFactory`, `FlagAmbulance`, `ManufactureNo`, `OCNCode`, `OCNDesc`, `FlagActive` | `CarSpec.ModelCode -> CarModelStds`. Cấm đổi `FlagInvoiceFactory` khi đã có `Car_VIN` |
| 4 | **Màu xe 2-Tông (Ngoại/Nội thất) & Gắn Spec** *(Tách khỏi `MasterItem Color`)* | `MstCarColors`, `MstCarColorSpecs` | `ColorCode`, `ModelCode`, `SpecCode`, `ColorExtNameVN`, `ColorExtNameEN`, `ColorIntNameVN`, `ColorIntNameEN`, `ColorFee`, `RGB`, `FlagActive` | Khóa kép `(ModelCode, ColorCode)`. Không dùng danh mục 2 cột `Code/Name` phẳng |
| 5 | **Bảng giá Xe (HTC / TCG) & Lịch sử Giá** *(Thiếu trên React)* | `CarPrices`, `TcgCarPrices` | `PriceCode`, `ModelCode`, `SpecCode`, `ColorCode`, `DealerType`, `WholesalePrice`, `RetailSuggestPrice`, `EffectiveFrom`, `EffectiveTo`, `Status` (P/A), `ApprovedBy`, `FlagActive` | FK `SpecCode -> CarSpecs`. Chặn chồng lấn hiệu lực cùng `(SpecCode, ColorCode, DealerType)` |
| 6 | **Giá Phụ kiện AVN & Thiết bị GPS** *(Thiếu trên React)* | `AvnPrices`, `MstUnitPriceGps` | `AVNCode`, `AVNName`, `UnitPriceAVN`, `GPSTypeCode`, `GPSTypeName`, `UnitPriceGPS`, `EffectiveDate`, `FlagActive` | Kiểm tra đơn giá `>= 0`, `EffectiveDate` bắt buộc |
| 7 | **Kho xe, Cảng nhập & Biểu phí Lưu kho** *(Nâng cấp)* | `Storages`, `MstPorts`, `StorageRates` | `StorageCode`, `StorageName`, `StorageType` (NM/BT/DT/CANG), `ProvinceCode`, `StorageAddress`, `Capacity`, `PortCode`, `PortName`, `PortType`, `LevelStorage`, `PriceCoat`, `PriceStorage`, `EffectiveDate`, `FlagActive` | FK `ProvinceCode -> MstProvinces`. `StorageRates` chặn âm đơn giá lưu kho/phủ bạt |
| 8 | **Định mức Tồn kho Tối thiểu & Ngưỡng Tồn** *(Thiếu trên React)* | `MstMinInventories`, `MinInvBalances`, `DealerInventoryThresholds` | `StMinInvNo`, `DealerCode`, `FlagAllDealer`, `SpecCode`, `ModelCode`, `TotalQty`, `MinDaysSupply`, `MaxThresholdQty`, `FlagActive` | Luật 1:1: Một cặp `(SpecCode, DealerCode)` chỉ có tối đa 1 định mức `FlagActive='1'` |
| 9 | **Ngân hàng, Tài khoản NH & Hạn mức BL** *(Nâng cấp)* | `MstBanks`, `BankAccounts`, `DealerBanks` | `BankCode`, `BankName`, `BankCodeParent`, `BankBUCode`, `BankBUPattern`, `FlagPaymentBank`, `FlagMortageBank`, `FlagMonitorBank`, `NumberOfGuaranteeExt`, `MaxGuaranteeLimit`, `AnnualFeeRate`, `AccountNo`, `AccountName`, `BranchName`, `DealerCode` | FK `BankCodeParent -> MstBanks`; `DealerBanks(DealerCode, BankCode)` |
| 10 | **Chính sách Bán hàng, Điều khoản Thanh toán & Chiết khấu** *(Thiếu trên React)* | `SalesPolicyMsts`, `MstPaymentTerms`, `PaymentTermDetails`, `Discounts` | `SPCode`, `SPName`, `FormBusinessSupportCode`, `PaymentTermCode`, `EffectiveFrom`, `EffectiveTo`, `DepositPercent` (60/30/15%), `GuaranteePercent`, `GuaranteeDays`, `DepositDutyEndDays`, `GuaranteeEndDays`, `DepositDealDateDays`, `DiscountCode`, `DiscountRate` | Chặn trống bất kỳ mốc ngày nào theo chuẩn `Mst_PaymentTerm_Create`; `EffectiveTo >= EffectiveFrom` |
| 11 | **Lịch làm việc & Ngày nghỉ lễ (`Mst_Calendar`)** *(Mới trên React)* | `MstCalendars` | `CalendarDate` (PK), `CalendarType` (`WorkingDay`/`Holiday`), `StatusValue` (`0`=Làm việc, `1`=Nghỉ), `Description`, `UpdatedBy` | Khóa duy nhất theo `CalendarDate`. Cảnh báo tự động nếu khai báo chưa phủ +180 ngày |
| 12 | **Cấu hình Auto-MapVIN & Tỷ lệ Chia kho** *(Mới trên React)* | `AutoMapVinStorageRates`, `MstAtmvNewSpecs`, `MstAtmvNewSpecDtls`, `ConfigMapVinInputs` | `CfgCode`, `ModelCode`, `SpecCode`, `StorageCode`, `AllocateRate (%)`, `PriorityOrder`, `EffectiveDate`, `FlagActive` | Tổng `AllocateRate` theo `(ModelCode, SpecCode)` bắt buộc = `100%` |
| 13 | **Nhà Vận tải, Đầu xe, Tài xế & Điểm Giao xe** *(Mới trên React)* | `Transporters`, `TransporterCars`, `TransporterDrivers`, `DeliveryLocations` | `TransporterCode`, `TransporterName`, `TransporterType`, `UnitPrice`, `BankAccount`, `TruckPlateNo`, `CapacityCars`, `DriverCode`, `DriverName`, `DriverLicenseNo`, `PhoneNo`, `DeliveryLocationCode`, `DealerCode`, `Address`, `DistanceKm` | Khóa kép `(DeliveryLocationCode, DealerCode)`. `TransporterCar/Driver -> Transporter` |
| 14 | **Công ty Bảo hiểm, Gói BH & Biểu phí** *(Mới trên React)* | `MstInsuranceCompanies`, `MstInsuranceTypes`, `InsuranceFees` | `InsCompanyCode`, `InsCompanyName`, `TaxCode`, `Address`, `Tel`, `Website`, `InsTypeCode`, `InsTypeName`, `EffectiveDate`, `FeeRate (%)`, `MinFee`, `CoverageAmount`, `FlagActive` | FK `MstInsuranceType.InsCompanyCode -> MstInsuranceCompany` |
| 15 | **Nhân sự TVBH, Chứng chỉ HTA, Đào tạo & Vi phạm** *(Mới trên React)* | `DealerSalesMen`, `SalesManCertificates`, `TrainingCourses`, `TrainingParticipants`, `MstViolateTypes`, `SalesManViolates` | `SMCode`, `SMHyundaiCode`, `SMName`, `DealerCode`, `DepartmentCode`, `SMPosition`, `QualificationCode`, `SMType`, `AccountHTA`, `CertificateCode`, `EffStartDate`, `EffEndDate`, `TrainingName`, `ViolateTypeId`, `QualityRank`, `SMStatus` | FK `DealerCode -> Dealers`. Chặn trùng `SMHyundaiCode`; cảnh báo chứng chỉ hết hạn 30 ngày |
| 16 | **Danh mục Công việc Dịch vụ & Công Bảo hành Hãng** *(Mới trên React)* | `ServiceItemMsts`, `RoWarrantyWorks`, `MstMaintainTypes`, `MstMaintainTaskItems` | `SerCode`, `SerName`, `DealerCode`, `StdManHour`, `Price`, `VAT`, `FlagWarranty`, `ROWWorkCode`, `ROWWorkName`, `Model`, `RateHour`, `RatePrice`, `AppTypeCode`, `MaintainTypeCode`, `KmMilestone` | Chỉ `SerCode` có `FlagWarranty='1'` mới được dùng làm `CVC` trong claim bảo hành |
| 17 | **Danh mục Phụ tùng, Nhóm/Loại PT & NCC (`TST`)** *(Mới trên React)* | `ServiceParts`, `TstMstPartGroups`, `TstMstPartTypes`, `SerMstSuppliers`, `MstDeliveryForms`, `MstOrderComplainTypes` | `PartCode`, `PartNameVN`, `PartNameEN`, `Unit`, `PartGroupCode`, `PartTypeCode`, `ModelCode`, `DnpPrice`, `RetailPrice`, `VAT`, `MinStockQty`, `OnHandQty`, `ReservedQty`, `SupplierCode`, `IsTST`, `DeliveryFormCode` | FK `PartGroupCode -> TstMstPartGroups`. Chặn trùng `(DealerCode, PartCode)` |
| 18 | **Định mức BOM Đóng thùng & Phụ kiện Lắp thêm** *(Mới trên React)* | `Boms`, `BomLines`, `ExtraWorkMsts`, `ExtraPartMsts`, `ExtraWorkLimitationMsts` | `BomCode`, `SpecCode`, `BoxType`, `PartCode`, `Quantity`, `ExtraWorkCode`, `ExtraPartCode`, `UnitPrice`, `VAT`, `MaxLimitAmount` | FK `SpecCode -> CarSpecs`, `PartCode -> ServiceParts` |
| 19 | **Bản tin Kỹ thuật (`Bulletin`), Triệu hồi VIN & Chiến dịch MKT** *(Mới trên React)* | `Bulletins`, `BulletinDtls`, `BulletinVins`, `MrkCampaigns`, `MrkCampaignDLs` | `BulletinNo`, `Title`, `BulletinType`, `DateStart`, `DateExpired`, `SerCode`, `VinNo`, `Status` (`P/F`), `CampaignCode`, `CampaignName`, `ScopeLimit`, `FlagActive` | Bắt buộc có $\ge 1$ `SerCode` và tập VIN khi kích hoạt |
| 20 | **Khách hàng, Ký hiệu HĐĐT TT78, Tiêu đề In & Phân quyền RBAC** *(Nâng cấp)* | `DealerCustomers`, `VatModelInvoices`, `MstReportHeaders`, `SysUsers`, `SysGroups`, `SysObjects`, `MapSysGroupSysObjects`, `SysConfigs` | `CustomerCode`, `FullName`, `IDCardType`, `IDCardNo`, `TaxCode`, `PhoneNo`; `InvoiceIDType` (HTC/TCG), `InvoiceIDCode`, `HiloEndpoint`, `CertSerialNo`; `UserCode`, `UserName`, `DealerCode`, `BankCode`, `TransporterCode`, `InsCompanyCode`, `BUPattern`, `FlagSysAdmin`, `FlagSysViewer`, `GroupCode`, `ObjectCode`, `FlagRead/Write/Delete/Approve` | Không xóa cứng `SysUser` (Soft-deactivate); thay đổi thông tin KH tự ghi `DealerCustomerUpdLogs` |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

**Kiến trúc BI mục tiêu:** Loại bỏ hoàn toàn cơ chế giả lập 14 case `.Take(50)` trong `HtcExportService.cs`. Tất cả 16 bộ báo cáo dưới đây chạy truy vấn tổng hợp trực tiếp trên DB thật, cho phép lọc đa chiều (`Từ/Đến ngày`, `Khu vực`, `Đại lý`, `Model`, `Spec`, `Ngân hàng`, `Kho`), hiển thị biểu đồ SVG/Canvas tương tác, hỗ trợ **drill-down tới từng số VIN / chứng từ**, phân trang `15/25/50`, và xuất file Excel (`.xlsx` đủ công thức `SUM`/`SUBTOTAL`) & PDF tiếng Việt (`PdfSharpCore`).

| STT | Báo cáo BI & Quản trị | Phân hệ | KPI & Công thức Toán học Chính xác | Trực quan hóa & Drill-down |
|---:|---|---|---|---|
| 1 | **Thực hiện Kế hoạch Đơn hàng & Back-Order (`Demand vs Supply`)** | Bán hàng | $\text{Tỷ lệ đáp ứng (\%)} = \frac{\sum \text{QtyAllocated}}{\sum \text{QtyDemand}} \times 100$<br>$\text{Back-Order} = \sum (\text{QtyDemand} - \text{QtyAllocated})$ | Stacked Bar (Demand vs Supply theo Model/Đại lý) $\rightarrow$ Drill-down từng dòng `SalesOrderLine` & `Rank` |
| 2 | **Doanh thu Bán sỉ/Bán lẻ & Biên Lợi nhuận Gộp (`Gross Margin`)** | Bán hàng / Tài chính | $\text{Doanh thu thuần} = \sum (\text{UnitPriceActual} - \text{TradeDiscount} - \text{PolicySupport})$<br>$\text{Biên LNG (\%)} = \frac{\text{Doanh thu thuần} - \text{Giá vốn CIF/CKD}}{\text{Doanh thu thuần}} \times 100$ | Line + Bar theo tháng; Heatmap doanh số theo Khu vực `MB/MT/MN` $\rightarrow$ Drill-down `DC` & `DealerDeal` |
| 3 | **Xe đã Giao chưa Hoàn thành Nghĩa vụ Tài chính (`RptCarDeliveryOut_ButNotDutyComplete`)** | Tài chính / Giao xe | Lọc: `DeliveryOutDate < Today` & `DutyCompletedPercent < 100%` với:<br>$\text{DutyCompleted (\%)} = \frac{\text{DepositPaid\_F} + \text{ActiveGrtValue}}{\text{UnitPriceActual}} \times 100$<br>Phân **6 nhóm tuổi nợ**: `1-15`, `16-30`, `31-60`, `61-180`, `181-360`, `>360 ngày` | Stacked Bar 6 nhóm tuổi nợ theo Đại lý hoặc theo Spec $\rightarrow$ Click cột mở danh sách VIN quá hạn |
| 4 | **Tồn kho Phân tuổi & Tồn kho NPP Pivot (`TonKhoTuoi` & `PivotTonKhoNPP`)** | Kho xe | $\text{Tuổi tồn (ngày)} = \text{AsOfDate} - \text{StockInDate}$<br>Buckets: `0-30 / 31-60 / 61-90 / 91-180 / >180 ngày`<br>$\text{Vòng quay kho} = \frac{\text{Số xe xuất kỳ}}{\text{Tồn bình quân kỳ}}$ | Bảng Pivot Matrix (`Model × Spec × Kho/Đại lý`) + Cảnh báo đỏ xe tồn > 90 ngày & thiếu định mức tối thiểu |
| 5 | **Thị phần Bảo lãnh Ngân hàng, Hạn mức & Cảnh báo Đáo hạn** | Tài chính | $\text{Sử dụng hạn mức (\%)} = \frac{\sum \text{ActiveGrtAmount}}{\text{MaxGuaranteeLimit}} \times 100$<br>$\text{Ngày còn lại} = \text{DateExpiry} - \text{Today}$ (Cảnh báo $\le 30$ ngày) | Donut tỷ trọng theo Ngân hàng + Bảng cảnh báo BL sắp đáo hạn cần gia hạn (`GrtClaimExt`) |
| 6 | **Phí Bảo lãnh Lũy kế & Hiệu quả Chiết khấu (`TTCCK`)** | Tài chính | $\text{Phí BL} = \sum \left(\text{GrtValue} \times \frac{\text{AnnualRate}}{365} \times \text{ActiveDays}\right)$<br>$\text{Tỷ lệ CK thực (\%)} = \frac{\text{DiscountPmtValue}}{\text{GrtValue}} \times 100$ | Bar so sánh Chiết khấu đề nghị (`ReqPaymentDiscount`) vs Thực trả (`DiscountPmtValue`) |
| 7 | **Đối soát Sổ phụ Ngân hàng & Tỷ lệ Thu hồi Công nợ (`BankPM & TCF`)** | Tài chính | $\text{Chênh lệch} = \sum \text{StatementAmount\_In} - \sum \text{Matched\_BankPM\_F}$<br>$\text{Tỷ lệ thu tiền (\%)} = \frac{\text{PaidAmount\_F}}{\text{ContractTotalAmount}} \times 100$ | Waterfall Dòng tiền vào theo ngày + Drill-down các khoản treo chưa khớp `TCF_MaGiaoDich` |
| 8 | **Thế chấp, Giải chấp & SLA Giao Hồ sơ Gốc (`DocReq`)** | Tài chính / Kho | $\text{Thời gian giải chấp TB (h)} = \text{AVG}(\text{ApprovedReleaseAt} - \text{FullPaidAt})$<br>$\text{Tỷ lệ trễ SLA (\%)} = \frac{\text{Count}(\text{Leadtime} > 24\text{h})}{\text{TotalReleased}} \times 100$ | Funnel trạng thái hồ sơ xe (Thế chấp $\rightarrow$ ĐN Giải chấp $\rightarrow$ Đã giải chấp $\rightarrow$ Đã giao ĐL) |
| 9 | **Bảng kê Hóa đơn GTGT Đầu ra & Đối soát Hilo CQT (TT78)** | Tài chính / Thuế | Tổng hợp tách **4 nhóm thuế**: `KCT`, `0%`, `5%`, `8%/10%`; kiểm tra cân đối $\sum \text{Tiền hàng} + \sum \text{Thuế} = \sum \text{Thanh toán}$ | Bảng kê thuế GTGT chuẩn nộp CQT + Phân tích trạng thái CQT (`Chưa ký / Đã cấp mã / Lỗi`) $\rightarrow$ Xem XML |
| 10 | **Chi phí Logistics & Chuẩn bị Xe trên từng VIN (`Cost-per-VIN`)** | Kho / Tài chính | $\text{CostPerVIN} = \text{Lưu kho} + \text{Phủ bạt} + \text{PDI} + \text{Đóng thùng CB} + \text{AVN} + \text{GPS} + \text{Vận tải} + \text{Bảo hiểm}$ | Stacked Bar cấu thành chi phí 1 xe theo Kho / Tuyến đường |
| 11 | **Tiến độ Vận chuyển (`OTIF`) & Tuổi Đóng thùng (`Pivot_RearrangeCB`)** | Kho / Vận tải | $\text{OTIF (\%)} = \frac{\text{Count}(\text{DlvEndDate} \le \text{ExpectedDlvEndDate})}{\text{TotalDO}} \times 100$<br>Đóng thùng CB aging: `<0`, `0-5`, `6-10`, `11-15`, `16-20`, `21-25`, `>25 ngày` | Gauge OTIF + Bảng Pivot trễ đóng thùng CB từ ngày duyệt (`ApprovedDate`) |
| 12 | **Hiệu suất Xưởng Dịch vụ, Khoang sửa & Doanh thu RO** | Dịch vụ | $\text{ARO} = \frac{\sum \text{RORevenue\_PAID\_FNS}}{\text{Count}(\text{RO\_PAID\_FNS})}$<br>$\text{Hiệu suất KTV (\%)} = \frac{\sum \text{StdManHour}}{\sum \text{ActualHour}} \times 100$<br>$\text{Công suất khoang (\%)} = \frac{\sum \text{ActiveROHours}}{\text{CavityCount} \times \text{WorkingHours}} \times 100$ | Bar xếp hạng KTV & CVDV; Cơ cấu doanh thu Khách trả / Bảo hiểm / Bảo hành / Nội bộ |
| 13 | **Vòng quay Kho Phụ tùng, Fill Rate & Tồn kho Chết (`Dead Stock`)** | Dịch vụ / Kho PT | $\text{First-Time Fill Rate (\%)} = \frac{\text{IssuedImmediatelyLines}}{\text{TotalRequestedLines}} \times 100$<br>$\text{Dead Stock} = \sum (\text{Qty} \times \text{Cost} \mid \text{DaysNoIssue} > 180)$ | Ma trận ABC/XYZ + Cảnh báo mã PT dưới tồn tối thiểu & tỷ lệ đơn lỗi `TST` |
| 14 | **Chi phí Bảo hành Hãng (`CPV`), Tỷ lệ Duyệt lần đầu (`FPY`) & Pareto Lỗi** | Bảo hành | $\text{CPV} = \frac{\sum \text{AcceptedWarrantyCost}}{\text{ActiveFleetInWarranty}}$<br>$\text{FPY (\%)} = \frac{\text{Count}(\text{ACCE without REVERT})}{\text{TotalSubmitted}} \times 100$ | Pareto Top 10 mã lỗi & phụ tùng hỏng nhiều nhất tách biệt `CKD (RLU%)` vs `CBU` |
| 15 | **Tiến độ Chiến dịch Triệu hồi & Bản tin Kỹ thuật (`Bulletin/Recall`)** | Bảo hành | $\text{Tỷ lệ hoàn thành (\%)} = \frac{\text{Count}(\text{BulletinVin Status='F'})}{\text{TotalTargetBulletinVins}} \times 100$ | Thanh tiến độ từng chiến dịch + Danh sách VIN chưa vào xưởng để CSKH liên hệ |
| 16 | **Chốt KPI Nhân sự Bán hàng (`SalesMan`), Chuyển đổi Lái thử & CSI** | Bán hàng / CSKH | $\text{Tỷ lệ chốt lái thử (\%)} = \frac{\text{DealsFromTestDrive}}{\text{TotalTestDrives}} \times 100$<br>$\text{CSI Score} = \text{AVG}(\text{DlsDealSurvey Score})$ | Bảng xếp hạng TVBH tháng (`HrSalesManOfMonth`) + Radar CSI theo Đại lý |

> **Nâng cấp 284 mẫu Crystal Report (`LegacyRptCatalog`):** Ánh xạ toàn bộ 284 mẫu `.rpt` vào đúng Dataset nghiệp vụ tương ứng (không gộp bừa vào 14 hàm `.Take(50)`), ví dụ: nhóm `CR_UNC_*` (14 ngân hàng) truy vấn đúng bảng `PmtPayment` + `MstBank` theo từng ngân hàng; nhóm `CR_VAT_*` truy vấn đúng `VatInvoices` + `VatInvoiceLineTaxes`; nhóm `RptCarDeliveryOut_ButNotDutyComplete` tính đúng 6 nhóm tuổi nợ; xuất đồng loạt qua `PdfSharpCore` + `ClosedXML`.

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (10 Vai trò Chuẩn + Phạm vi Dữ liệu + SoD)

Mọi endpoint API phải gắn `PermissionAuthorizationFilter` thực thi đồng thời **3 lớp kiểm tra**: `(1) Role Claim` + `(2) Map_SG_SO (Read/Write/Delete/Approve)` + `(3) Data Scope (BUPattern / DealerCode / BankCode / TransporterCode / InsCompanyCode)`, kết hợp quy tắc **Segregation of Duties (Maker $\ne$ Checker: cấm người lập chứng từ tự bấm duyệt)**.

| Vai trò (`RoleCode`) | Phạm vi Dữ liệu (`Data Scope`) | Master Data | Bán hàng (`SO/DC/Deal`) | Kho, MapVIN & `DO` | Tài chính, BL, Giải chấp & VAT | Xưởng RO & Phụ tùng | Bảo hành & `Bulletin` | Báo cáo BI & Hệ thống |
|---|---|---|---|---|---|---|---|---|
| `HTC_SYS_ADMIN` | Toàn hệ thống (`*`) | Full CRUD | Chỉ xem (Audit) | Chỉ xem (Audit) | Chỉ xem (Cấm tự duyệt tiền) | Chỉ xem (Audit) | Chỉ xem (Audit) | Toàn quyền RBAC, Log, Outbox |
| `HTC_EXEC_DIRECTOR` | Toàn hệ thống (`*`) | Xem + Duyệt bảng giá | **Duyệt C2 (`A2`), Duyệt vượt hạn mức** | **Duyệt DO C2 (`A2`), Phê duyệt ngoại lệ** | **Duyệt BL/TT lớn, Tất toán lớn** | Xem KPI | Duyệt khiếu nại cấp cao | Xem & xuất toàn bộ 16 BI |
| `HTC_SALES_PLANNER` | Theo `BUPattern` | CRUD Chính sách, Quota | **Duyệt C1 (`A1`), Phân bổ Supply, Hủy** | **MapVIN / UnmapVIN, Lập & Duyệt DO C2** | Xem trạng thái cọc/BL | — | — | BC Bán hàng, Tồn kho |
| `HTC_FINANCE_MAKER` | Toàn bộ / Theo `BU` | CRUD Ngân hàng, Phí, Ký hiệu HĐ | Kiểm tra điều kiện tài chính HĐ | Xem DO chờ duyệt tài chính | **Lập PM, Đối soát TCF, Lập ĐN Giải chấp, Nháp VAT & Gán số HĐ** | Thanh toán công nợ ĐL | Quyết toán chi phí BH | BC Tài chính, VAT, Tuổi nợ |
| `HTC_FINANCE_CHECKER` | Toàn bộ / Theo `BU` | Duyệt Bảng giá, Điều khoản | **Duyệt ĐNCK, Kiểm tra DutyCompleted** | **Duyệt DO C1 (`A1` Kế toán) / Từ chối `R`** | **Duyệt PM, Duyệt BL, Ký số XAdES-BES & Đẩy Hilo, Tất toán BL** | — | Duyệt chi trả BH | BC Doanh thu, Thuế, Dòng tiền |
| `HTC_WAREHOUSE_LOGISTIC` | Theo `StorageCode` | CRUD Kho, Vận tải, Đóng thùng | Xem lịch giao xe | **Nhập PDI, Chuyển kho, Đóng thùng CB, Tạo BB Giao xe** | Lập phiếu TT lưu kho / PDI / GPS | — | — | BC Tồn kho, OTIF, Cost/VIN |
| `HTC_WARRANTY_ENGINEER` | Theo `WarrantyStaffInCharge` | CRUD Mã lỗi, Công BH, Bulletin | — | — | — | Xem RO liên quan BH | **Chạy `approve-check`, `CONF/ACCE/REVERT/REJ`, HMC Sync** | BC CPV, FPY, Recall |
| `DEALER_MANAGER_USER` | **Khóa cứng `DealerCode`** | Xem DM chung; CRUD TVBH & KH của ĐL | **Tạo SO, Ký HĐ phía ĐL, Tạo Deal bán lẻ** | Lập yêu cầu DO, Xem xe của ĐL | Yêu cầu BL, Gửi ĐN Giải chấp, Xem VAT của ĐL | **Full RO, Đặt PT, Khiếu nại PT** | **Tạo Claim (`PEND -> SENT`), Sửa khi `REVERT`** | Chỉ xem BI của chính ĐL |
| `BANK_PARTNER_USER` | **Khóa cứng `BankCodeMonitor / BankBUCode`** | Xem | Xem HĐ có `BankCodeMD` | — | **Cấp số BLNH & Xác nhận Giải chấp VIN** | — | — | BC Bảo lãnh của NH mình |
| `TRANSPORTER_INSURANCE_USER` | **Khóa cứng `TransporterCode / InsCompanyCode`** | Xem | — | **Nhận lệnh vận chuyển, Cập nhật GPS & Giao nhận** | **Xác nhận đơn BH (`InsuranceReq -> COMPLETED`)** | — | — | BC Tiến độ vận tải / BH |

### 5.2. 10 Quy tắc Tự động hóa (Automation & Integrity Rules)

1. **Khóa lạc quan (`RowVersion` Check):** Áp dụng cho 10 thực thể lõi (`SalesOrders`, `DealerContracts`, `CarVinMasters`, `BankGuarantees`, `PmtPayments`, `DeliveryOrders`, `VatInvoices`, `RepairOrders`, `ServiceWarrantyClaims`, `ServiceParts`). Xung đột trả `HTTP 409 Conflict`.
2. **Tự động tính lại `Car_Car.PaymentStatus` & `DutyCompletedPercent`:** Chạy trong cùng Transaction khi `BankPM` chuyển `F`/`C` hoặc `BankGrt` duyệt `A`/cắt xe `cancel-car`/tất toán `C`.
3. **Cổng chặn xuất xe (`DutyCompleted Gate`):** Tự động chặn tạo/duyệt `DO` nếu `DutyCompletedPercent < 100%` (trừ khi có `ApprovalOverrideLogs`) hoặc `IsMortgaged == true`.
4. **Tự động đối soát Sổ phụ (`Auto-Match TCF`):** Khớp tự động `Fin_StatementPaymentA` vào `PmtPayments` đang `P` theo số tiền, mã ĐL và mã giao dịch ngân hàng.
5. **Tự động giữ/trừ tồn kho Phụ tùng (`Reserve -> Deduct -> Return`):** Khi RO thêm PT tăng `ReservedQty`; xuất kho trừ `OnHandQty` & `ReservedQty`; hủy RO bắt buộc nhập trả trước khi đổi trạng thái `REJ`.
6. **Tự động sinh nháp Bảo hành từ RO:** Khi RO có dòng `ROWARRANTY` sang `RPRD/CEND`, tự tạo `ServiceWarrantyClaim` (`PEND`) và chạy sẵn `approve-check` để báo lỗi sớm cho CVDV.
7. **Tự động đóng Bảo lãnh tổng (`Auto-Close`):** Khi không còn `BankGuaranteeDtl` nào ở trạng thái `P/A/A1/A2/F`, tự động đóng header `BankGuarantees.Status = 'C'`.
8. **Tự động kiểm tra đồng biến Số-Ngày Hóa đơn & Hủy HĐ gốc khi Thay thế:** Thực thi chặt `CanDuoi <= NgayMoi <= CanTren` và tự động hủy HĐ gốc (`C`) khi lập `INVOICEREPLACE`.
9. **Transactional Outbox cho tích hợp ngoài (`WsUrlAddr`, `Hilo CQT`, `HMC Sync`):** Đẩy ra bảng `IntegrationOutbox` để Worker xử lý retry bất đồng bộ, tuyệt đối không giữ khóa DB Transaction khi chờ HTTP ngoài.
10. **Job Quét SLA định kỳ 15 phút:** Quét 7 ngưỡng SLA tại Phần 2.3 để cập nhật `SlaEscalationAlerts` và bắn cảnh báo qua `EmailTemplates`.

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

* **Tuân thủ Hóa đơn Điện tử (Nghị định 123/2020/NĐ-CP & Thông tư 78/2021/TT-BTC v2.1.0 & Chính sách thuế GTGT 2026):**
  * Hỗ trợ **thuế suất theo từng dòng hàng** (`VatInvoiceLineTaxes`: KCT, 0%, 5%, 8%, 10%) nhằm đáp ứng chính xác các dòng xe và phụ kiện/dịch vụ chịu thuế suất khác nhau trong kỳ giảm thuế GTGT.
  * Sinh XML chuẩn **TT78 v2.1.0** với đầy đủ `<HDon><DLHDon>`, hàm đọc số tiền thành chữ `<TgTTTBChu>`, đầy đủ `<NMua>`, ký số **XAdES-BES** và đẩy **Hilo CQT** ngay trong ngày bàn giao xe.
  * Khóa cứng không cho sửa/xóa hóa đơn đã cấp mã CQT; mọi sai sót phải đi qua luồng Điều chỉnh (`INVOICEADJ`) hoặc Thay thế (`INVOICEREPLACE`).
* **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân hiệu lực 2026):**
  * Che (`masking`) số CCCD (`IDCardNo`), số điện thoại (`PhoneNo`), số tài khoản khách hàng cá nhân trên bảng danh sách; mọi lượt xem chi tiết hoặc xuất Excel/PDF thông tin định danh khách hàng phải ghi nhật ký vào `PiiAccessLogs`.
* **An toàn kỹ thuật & Vệ sinh Thương hiệu:**
  * Đóng toàn bộ `.AllowAnonymous()` trên `/api/parity/*`, `/api/testcarregisters/*`, `/api/export/*`. Tham số hóa 100% SQL động.
  * Loại bỏ tuyệt đối mọi chuỗi thương hiệu cũ hoặc nhãn kỹ thuật nội bộ khỏi giao diện React, PDF, Excel và XML.
  * Tối ưu container Render Free 512MB: Dùng thuần `PdfSharpCore` (`DejaVu Sans`, `0 MB` SkiaSharp), đọc/xuất stream phân mảnh cho tập dữ liệu lớn, cấu hình `DOTNET_GCHeapHardLimit=0x10000000`.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB SCHEMA DELTA, API & REACT SPA — WAVE 1 / 2 / 3)

### 6.1. Thay đổi Cơ sở dữ liệu (`DB Schema Delta` — PostgreSQL Neon & SQLite)

1. **Cập nhật cột bảo toàn & kiểm soát tài chính trên các bảng hiện hữu:**
   * Thêm `RowVersion` (Concurrency Token) vào 10 bảng lõi: `SalesOrders`, `DealerContracts`, `CarVinMasters`, `BankGuarantees`, `PmtPayments`, `DeliveryOrders`, `VatInvoices`, `RepairOrders`, `ServiceWarrantyClaims`, `ServiceParts`.
   * `Dealers`: bổ sung `CreditLimit` (`decimal(18,2)`), `UsedCredit` (`decimal(18,2)`), `CreditLockFlag` (`char(1)`).
   * `MstBanks`: bổ sung `MaxGuaranteeLimit` (`decimal(18,2)`), `AnnualFeeRate` (`decimal(6,4)`).
   * `CarVinMasters`: bổ sung `DutyCompletedAmount` (`decimal(18,2)`), `DutyCompletedPercent` (`decimal(5,2)`), `IsMortgaged` (`boolean`), `LastDutyCalcAt` (`timestamp`).
   * `ServiceParts`: bổ sung `OnHandQty` (`decimal(18,2)`), `ReservedQty` (`decimal(18,2)`), `MinStockQty` (`decimal(18,2)`).
2. **Hợp nhất & Bổ sung Bảng mới vào EF Core `AppDbContext`:**
   * Đưa 4 bảng đang tạo bằng DDL thô ở `ClosureParityService` (`Fin_StatementPaymentA`, `Fin_MortgageReleaseRequests`, `Sal_OrderPolicyHistories`, `Ord_ForecastOrderPlans`) vào `AppDbContext` chính thức.
   * Tạo mới các bảng:
     * `VatInvoiceLineTaxes` (chi tiết thuế suất từng dòng KCT/0/5/8/10% phục vụ TT78).
     * `VatHiloTransmissions` (lưu XML gốc, XML đã ký XAdES-BES, Mã CQT, Hilo Trace/Response).
     * `ApprovalOverrideLogs` (lưu vết phê duyệt ngoại lệ `DutyCompleted` / `CreditLimit`).
     * `SlaEscalationAlerts` (lưu các cảnh báo trễ hạn SLA theo vai trò & đối tượng).
     * `IntegrationOutbox` (hàng đợi retry đồng bộ `WsUrlAddr` đại lý, `Hilo CQT`, `HMC Sync`).
     * `PiiAccessLogs` (nhật ký truy cập & kết xuất dữ liệu cá nhân khách hàng).
   * **Di trú dữ liệu & Xóa bỏ bảng `HtcParityRecords`** (chuyển toàn bộ dữ liệu hợp lệ về bảng EF Core thật, ngừng sinh dữ liệu giả).

### 6.2. Tái cấu trúc Backend API (.NET 8 Clean Modular Architecture)

1. **Giải thể `Program.cs` 130.717 dòng:** Tách toàn bộ 2.743 Minimal API routes ra khỏi `Program.cs` về các lớp `Application Services` + `Domain State Machines` + `Endpoint Groups` theo đúng 9 phân hệ (`Master`, `Sales`, `Warehouse`, `Finance`, `Service`, `Warranty`, `Reports`, `Operations`, `VatElectronic`). `Program.cs` chỉ còn < 250 dòng bootstrap DI, Auth, Healthz và `Map*Endpoints()`.
2. **Áp dụng lớp bảo vệ toàn cục:** Gắn `PermissionEndpointFilter` (`Map_SG_SO` + `DataScope`) và `MakerCheckerGuard` cho toàn bộ `/api/*`; khóa `.AllowAnonymous()` ở `/api/parity/*`, `/api/testcarregisters/*`, `/api/export/*`.
3. **Endpoints nghiệp vụ mới cần bổ sung/chuẩn hóa:**
   * `POST /api/sales/supply-allocation/run` & `POST /api/sales/supply-allocation/confirm`
   * `GET /api/finance/credit-exposure/{dealerCode}` & `POST /api/finance/duty-check`
   * `POST /api/closure/statement-payment-a/auto-match` & `POST /api/closure/mortgage-releases/{no}/confirm-bank`
   * `GET /api/vatinvoices/{code}/xml-tt78`, `POST /api/vatinvoices/{code}/sign-xades`, `POST /api/vatinvoices/{code}/push-hilo`, `GET /api/vatinvoices/{code}/hilo-status`
   * `POST /api/warranty-v2/claims/from-ro/{roNo}`, `POST /api/warranty-v2/claims/{id}/approve-check`, `POST /api/warranty-v2/claims/{id}/decide`
   * `GET /api/bi/reports/{reportKey}` (16 báo cáo BI chuẩn Phần 4) + `/export.xlsx` & `/export.pdf`
   * `GET /api/alerts/sla` & `POST /api/alerts/sla/{id}/ack`

### 6.3. Kế hoạch Chuyển đổi 100% React SPA theo 3 Làn sóng (Wave 1 / Wave 2 / Wave 3)

> **Chuẩn đầu ra UI bắt buộc cho mọi Wave:** 100% React SPA (không `.html` tĩnh, không `<iframe>`), có `<Pager pageSizeOptions={[15, 25, 50]} />`, có nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên đầu trang (`PageHeader`), hiển thị chuẩn `1440×900` không tràn ngang (`scrollWidth <= clientWidth`), `0` lỗi Console/HTTP.

#### WAVE 1 — Nền tảng An toàn, RBAC, Đồng bộ Pager/Export & 8 Master Sống còn (Tuần 1–2)
1. **Khóa bảo mật & RBAC thực thi:** Kích hoạt `PermissionEndpointFilter` + `MakerCheckerGuard`; gỡ `.AllowAnonymous()` các endpoint dữ liệu; xây màn hình React quản trị User/Group/Ma trận `Map_SG_SO` & `DataScope` trong `OperationsPage.jsx`.
2. **Dọn vệ sinh UI & Đồng bộ Phân trang / Export:** Xóa sạch nhãn kỹ thuật cũ (`TERP.*`, `Frm*`, `port 1:1`) trong `screensCatalog.js`, `SalesModulePage.jsx`, `navigationConfig.js`; gắn `<Pager 15/25/50>` + nút `Xuất Excel (.xlsx)` & `In / Tải PDF` lên `SalesModulePage`, `WarehouseModulePage`, `FinanceModulePage`, `ServiceModulePage`, `WarrantyModulePage`.
3. **Triển khai 8 màn hình Master React cốt lõi (Phần 3):** Nâng cấp `Mst_Dealer` (đủ 39+ cột + `CreditLimit`), tách `Model / Spec / Màu 2-tông`, xây mới màn React cho `CarPrices`, `MstCalendars`, `SalesPolicyMsts / MstPaymentTerms`, `Transporters / DeliveryLocations`, `MstInsuranceCompanies / Types`, `AutoMapVinStorageRates`.

#### WAVE 2 — Khép kín Luồng O2C, Tài chính, `DutyCompleted Gate` & TT78/Hilo (Tuần 3–5)
1. **Nâng cấp `SalesModulePage.jsx`:** Thay thế nút duyệt SO hardcode bằng form duyệt `A1` chọn `SPCode` thật + chạy `recalc-duedates` theo `Mst_Calendar`; xây dựng giao diện **Phân bổ Supply Allocation** và **Hợp đồng Đại lý 2 bên + Biên bản hủy `CancelMinutes`**.
2. **Khép kín Kho xe & Cổng `DO` (`WarehouseModulePage.jsx`):** Tích hợp bảng kiểm tra `DutyCompletedPercent` & trạng thái thế chấp ngay trước khi lập/duyệt `DO`; thay thế các màn HTML rời (`approvedo.html`, `automapvin-storagerate.html`, `bankdo.html`) bằng giao diện React trực tiếp cho Auto-MapVIN, Chuyển kho, Đóng thùng CB, Lệnh vận chuyển `TranspPlan` và BBBG `DlvMinutes`.
3. **Khép kín Tài chính & Hóa đơn Điện tử TT78 (`FinanceModulePage.jsx`):** Liên thông trực tiếp `Fin_StatementPaymentA` $\rightarrow$ `BankPM` $\rightarrow$ tự động cập nhật `Car_Car.PaymentStatus`; hoàn thiện luồng `BankMortage` $\rightarrow$ `Fin_MortgageReleaseRequests` cho cổng Ngân hàng (`BANK_PARTNER_USER`); bổ sung nút **`XML TT78 / Hilo`** ngay trên thanh đầu trang & từng dòng Hóa đơn VAT (modal xem XML 2.1.0, kiểm tra 12 tiêu chí, ký số XAdES-BES, đẩy Hilo CQT, xuất HĐ Điều chỉnh/Thay thế).

#### WAVE 3 — Hậu mãi Xưởng, Bảo hành Thật, 16 Báo cáo BI & Triệt tiêu 100% 1.602 HTML / `<iframe>` (Tuần 6–8)
1. **Nâng cấp dứt điểm Bảo hành & Xưởng DV (`WarrantyModulePage.jsx` & `ServiceModulePage.jsx`):**
   * Gỡ bỏ toàn bộ nối tới `/api/wclaims`, đưa luồng `ServiceWarrantyClaims` thật lên React SPA với bảng kết quả kiểm tra tự động **`approve-check`**, quy trình `PEND -> SENT -> CONF -> ACCE/REVERT/REJ`, quản lý `Bulletin` triệu hồi VIN & `HMC Sync`.
   * Xây dựng giao diện React trực tiếp cho Đặt hẹn (`Ser_App`), Tiếp nhận 24 hạng mục + 5 ảnh (`Ser_ReceptionF`), Bảng điều độ KTV & Khoang sửa, Đặt hàng phụ tùng `TST` & Khiếu nại phụ tùng.
2. **Hoàn thiện Trung tâm BI & Nâng cấp 284 Mẫu in (`ReportsHubPage.jsx` & `HtcExportService`):**
   * Triển khai **16 Bộ Báo cáo BI chuẩn** (Phần 4) có biểu đồ tương tác, drill-down tới VIN và xuất Excel/PDF chính xác.
   * Ánh xạ đúng dataset cho từng nhóm trong 284 mẫu in nghiệp vụ (xóa bỏ 14 case `.Take(50)` chung chung).
3. **Triệt tiêu hoàn toàn `ScreenViewerPage.jsx` `<iframe>` & 1.602 HTML tĩnh:**
   * Chuyển nốt 12 Master phụ còn lại + các màn vận hành phụ sang `<DataDrivenMasterPage />` và `<DataDrivenOpsPage />` bằng React SPA nối thẳng EF Core.
   * Xóa sạch `wwwroot/parity/`, `wwwroot/*.html` (chỉ giữ duy nhất `wwwroot/index.html`), xóa `wwwroot/js/parity-screen.js`, xóa `ScreenViewerPage.jsx`, giải thể xong `Program.cs` thành các module sạch và kiểm định Build Release + Test + Headless Chrome `1440×900` đạt 100% xanh.
