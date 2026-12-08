# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP TOÀN DIỆN — MINIDMS (AUTOMOTIVE DEALER MANAGEMENT SYSTEM)

> **Phạm vi kiểm toán:** Đọc trực tiếp toàn bộ mã nguồn `MiniDMS` (`src/MiniDMS.Web`) đối chiếu với hệ thống gốc `2023.3.DMS.Sales`.  
> **Mục tiêu đích:** Chuẩn hóa 100% **React SPA (Vite + React) + .NET 8**, xóa bỏ hoàn toàn Razor `.cshtml` và HTML tĩnh/iframe, hoàn thiện luồng nghiệp vụ khép kín (End-to-End Orchestration), phân quyền đa tầng (`FlagHQ` / `FlagDirect` / Bank / Dealer), liên thông hệ sinh thái (HĐĐT TT78, Kế toán, WMS, Đối soát, Ngân hàng) và bộ máy Báo cáo BI / Tuân thủ Pháp luật VN 2026.

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN ĐỘ SÂU NGHIỆP VỤ

### 1.1. Kiểm kê chính xác mã nguồn `MiniDMS` (Audit Thực tế)

Qua kiểm tra trực tiếp cây thư mục, `AppDbContext.cs`, `Program.cs`, `Controllers/`, `Services/`, `clientapp/src/`, `Views/`, `wwwroot/` và `Data/DbSeeder*.cs`:

| Hạng mục | Số lượng đo đếm thực tế | Chi tiết & Ghi nhận hiện trạng |
|---|---:|---|
| **Thực thể & DB (`Models/Entities` & `AppDbContext`)** | **297 class** (`103` file `.cs`) / **295 `DbSet<T>`** | `AppDbContext.cs` khai báo `295 DbSet`, có `294` dòng `HasQueryFilter(x => x.OrgId == _tenant.OrgId)` (chỉ trừ `Org`). Tuy nhiên `DbSeeder.cs` + `DbSeeder.RichEnterprise.cs` mới nạp dữ liệu cho **100/295 `DbSet`**; có tới **118/136 bảng Master/System/Storage (`Mst*`, `MMS*`, `Sys*`, `St*`) hoàn toàn rỗng**. |
| **API Controllers & Endpoints** | **29 `Api*.cs`** / **1.772 HTTP actions** | Gồm `ApiV1Controller`, `ApiCarController`, `ApiPaymentController`, `ApiDeliveryTransportController`, `ApiDealDiscountController`, `ApiExportPdfController`, `ApiPivotLxxExpectController`, `ApiPenaltyPmtDelayController`, `ApiWave5..19*`, `ApiTurboBWave1..6ReportsController`. |
| **Legacy MVC Controllers & Razor Views (Tồn dư vi phạm SPA)** | **125 MVC Controllers** / **928 `.cshtml`** (`308` thư mục `Views/`) + **3 `.html` tĩnh** | Tồn tại song song 125 Controller MVC trả Razor View (`.cshtml`), 3 file HTML tĩnh tại `wwwroot/screens/` (`index.html`, `frmpivotdukiencolxx.html`, `frmrptpenaltypmtdelay.html`) và liên kết `<a href="/Legacy">Giao diện cổ điển</a>` trong `App.jsx`. |
| **Services (`Services/`)** | **126 file `.cs`** | Chia 19 Wave nghiệp vụ + 6 Wave Turbo-B Reports + 4 HTTP Client ngoại vi (`QinvoiceClient`, `MiniAccountingClient`, `WmsClient`, `ReconcileClient`). |
| **Màn hình React SPA (`clientapp/src/pages/`)** | **12 page components** (`13` routes trong `App.jsx`) | `DashboardPage`, `SalesOrdersPage`, `DealerContractsPage`, `VehiclesPage`, `DeliveryOrdersPage`, `DealsPage`, `PaymentsFinancePage`, `SystemMasterMultiLinePage`, `GenericModulePage` (gánh **189 module** từ `CATALOG_REGISTRY` / 187 entity codes), `ReportsHubPage` (gánh **114 mục / 89 mã `Rpt*` duy nhất** từ `REPORTS_CATALOG`), `PivotLxxExpectPage`, `PenaltyPmtDelayPage`. |
| **Bộ Test (`MiniDMS.Web.Tests/`)** | **29 file test** | Chạy kiểm thử theo từng Wave (`Wave5..19`, `TurboBWave1..6`), chủ yếu test đơn lẻ từng service trong SQLite in-memory, chưa test E2E liên bảng / phân quyền theo Role. |

### 1.2. Đánh giá Điểm trưởng thành Nghiệp vụ: **5.4 / 10**

> [!WARNING]
> **Mức độ trưởng thành hiện tại: 5.4 / 10 (Trung bình — "Lõi đơn lẻ có kiểm tra, nhưng đứt gãy liên thông, thủng RBAC và giao diện cắt cụt").**  
> So với các app CRUD sơ sài, `MiniDMS` đã port được khá nhiều guard validation ở tầng đơn lẻ (như `OrdSalesOrderRootService`, `CtDealerContractService`, `CarDeliveryOrderService`, `PmtGuaranteeService`, `PmtPaymentService`, `VatHtcInvoiceService`). Tuy nhiên, để vận hành thực tế cho chuỗi phân phối ô tô (HTC ↔ Đại lý ↔ Ngân hàng ↔ Khách hàng cuối ↔ CQT), hệ thống đang mắc **8 lỗ hổng chí mạng** khiến không thể đưa vào vận hành sản xuất:

### 1.3. Chẩn đoán thẳng thắn 8 điểm nghẽn / nông cạn của Logic hiện tại

1. **Đứt gãy State Machine liên bảng (Broken End-to-End Orchestration):**
   - `OrdSalesOrderRootService.FinishHQAsync` chuyển đơn hàng sang `F` nhưng **KHÔNG tự sinh bản ghi `Car_Car`** tương ứng với số lượng đã duyệt (`Approved1Quantity`/`Approved2Quantity`), cũng **KHÔNG kiểm tra hạn mức `Mng_Quota`, biên độ duyệt `Mst_AmplitudeApprOrd`, ngưỡng tồn kho đại lý `Mst_DealerInventoryThreshold` hay bảng giá `Mst_CarPrice`** khi `Approve1HQ`/`Approve2HQ`.
   - `CarDeliveryOrderService.Approve2ConfirmHQAsync` duyệt cấp 2 Lệnh xuất xe (`A2`), đổi `CarCar.DeliveryStatus = 'A'`, nhưng **KHÔNG ghi nhật ký xuất kho `Sto_StorageTransaction`**, **KHÔNG cập nhật `Car_VIN.StorageCodeCurrent`**, **KHÔNG gọi `IWmsClient`**, **KHÔNG gọi `IMiniAccountingClient`** để ghi nhận giá vốn / phải thu.
   - `DlsDealService.CreateDLAsync / CreateHQAsync` & `ApproveAsync` tạo giao dịch bán lẻ (`Dls_Deal`) nhưng **KHÔNG cộng dồn `Dlr_ContractDtl.QtyDelivery` và bật `Dlr_Contract.FlagDealFinish = 'Y'`**, hardcode cứng bảo hành `AddYears(3)` / `100.000 km` thay vì đọc `Mst_WarrantyExpires`, **KHÔNG kiểm tra đầy đủ `IDCardType`/`IDCardNo`/`DateOfBirth` của 3 vai trò Buyer/Holder/Driver** thuộc đúng `DealerCode` trong `DLS_DealerCustomer` như luồng gốc `DLS_DEAL_CREATE_FLOW.md`, và ghi đè `car.DeliveryStatus = 'A'` trùng ngữ nghĩa với trạng thái giao xe của Lệnh xuất xe (`CarDeliveryOrder`).
   - `VatHtcInvoiceService.IssueHQAsync` tự random số hóa đơn giả (`$"00{Random.Shared.Next(10000, 99999)}"` và `$"HTC-{entity.HTCInvoiceCode}"`) mà **không gọi `IQinvoiceClient`**! Thực tế cả 4 client (`IQinvoiceClient`, `IMiniAccountingClient`, `IWmsClient`, `IReconcileClient`) chỉ được đấu vào `OrderController`/`OrderService` (cụm bán hàng đại trà mẫu `Order`/`Product`), **hoàn toàn bị bỏ rơi khỏi toàn bộ nghiệp vụ ô tô DMS**.

2. **Thủng hoàn toàn Phân quyền (RBAC) & Cô lập dữ liệu Đại lý (Row-level Security):**
   - **29/29 `Api*Controller` chỉ đặt `[Authorize]` trần** — **0 endpoint kiểm tra Role hoặc quyền chức năng `Sys_Access`!** Một user Đại lý bất kỳ có thể gọi thẳng API `POST /approve1`, `POST /approve2`, `POST /finish`, `POST /vat-htc-invoices/.../issue`, `POST /car-cars/cancel`, hoặc xóa cấu hình hệ thống.
   - **Lộ dữ liệu chéo giữa các Đại lý:** `AppDbContext` chỉ cô lập theo `OrgId` (`DefaultOrgId = 44444444-...`), trong khi cả HQ/HTC và hàng chục Đại lý cùng nằm trong một `OrgId`. Hệ thống **thiếu hoàn toàn bộ lọc cấp dòng theo `FlagHQ` / `DealerCode` (`BuildClauseWhere_ViewAbilityByUser`)**. Đại lý A có thể đọc toàn bộ đơn hàng, hợp đồng, thư bảo lãnh, danh sách khách hàng và giá bán của Đại lý B.
   - **Tách đôi danh tính người dùng (`ApplicationUser` vs `Sys_User`):** `AccountController` đăng nhập qua ASP.NET Core Identity (`AspNetUsers`), còn `SysUserService` trong `Wave19FinalServices.cs` quản lý bảng `SysUsers` với hàm băm SHA256 riêng (`MiniDMS.SysUser:...`) và bảng phân quyền `SysGroup`/`SysAccess` — **hai hệ thống này hoàn toàn không liên kết với nhau**, biến màn hình Phân quyền trên UI thành "vỏ rỗng".

3. **Sai lệch nghiệp vụ 3 bên ở Hủy Ngân hàng Bảo lãnh (`Dms40DlrCtrCancelBankMD`):**
   - Quy trình gốc đòi hỏi **3 bên độc lập: Đại lý (`P`) → Ngân hàng xác nhận giải chấp (`A`) → HTC duyệt cuối (`F`) và gỡ `BankCodeMD` trên `Ct_DealerContract`**. Hiện tại `DlrCtrCancelBankMDService` **thiếu hẳn endpoint/trạng thái duyệt của Ngân hàng (`BankApprove` / `BankCancel`)**, và `ApproveHQAsync` cho phép nhảy thẳng từ `P → F` rồi set `ctr.BankCodeMD = null`, tạo lỗ hổng rủi ro tài chính cực lớn nếu hủy nhầm NH đang tài trợ vốn.

4. **Thuật toán Ghép VIN Tự động (`AutoMapVinService`) quá sơ sài:**
   - `RunStepAsync` chỉ duyệt tuyến tính `FirstOrDefault` khớp `ModelCode + SpecCode + ColorCode` theo `MapVINRanking`, chưa tích hợp tỷ lệ phân bổ khu vực (`Mst_CarAllocationByArea`, `AutoMapVINDistributionSumRate`, `AutoMapVINStorageRate`), tuổi xe tồn bãi (FIFO theo `StoreDate`), tồn kho tối thiểu (`St_MinInvBalance`), ngưỡng tồn đại lý (`Mst_DealerInventoryThreshold`), và chưa có cơ chế khóa/giữ chỗ VIN (Reservation TTL) khi đang trình duyệt hợp đồng.

5. **118 bảng Master rỗng & `GenericModulePage` cắt cụt nghiêm trọng trải nghiệm Master:**
   - Có **118/136 bảng `Mst*`/`MMS*`/`Sys*`/`St*` chưa được seed** (gồm bảng giá `Mst_CarPrice`, `Mst_TCGCarPrice`, `Mst_PaymentTerm`, `Mst_BankDealer`, `Mst_BankAccount`, `Mst_Quota`, `Mst_AmplitudeApprOrd`, `Mst_TranspFee`, `Mst_InsuranceFee`, `Mst_DevicePriceSpec`...).
   - `GenericModulePage.jsx` cắt cứng `cols.slice(0, 8)` (ví dụ `MstDealer` có 47 cột thực tế ở Backend, `CATALOG_REGISTRY` mới khai báo 18 field, bảng hiển thị chỉ còn 8 cột!), khóa cứng `PageSize: 15` (thiếu chọn `15 / 25 / 50`), **thiếu hoàn toàn nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** (chỉ có CSV), có **7 phân hệ rỗng `fields: []`** (`AutoMapVin`, `CarVinProfile`, `SPLSPSupportRetail`, `MapSGSO`, `MapSGSU`, `ESign`, `PivotPDI`), **86 phân hệ tắt sửa (`canEdit: false`)**, **75 phân hệ tắt xóa (`canDelete: false`)**, và **25 entity Master/Detail quan trọng không có mặt trong `CATALOG_REGISTRY`**.

6. **Trung tâm Báo cáo BI lệch số liệu & Thiếu chuẩn Xuất file / OOM Risk:**
   - Giao diện gắn nhãn `89/89 Báo cáo Rpt*` nhưng `REPORTS_CATALOG` chứa **114 mục** (do lặp 25 mã con), **33/114 báo cáo rỗng `filters: []`**, bảng dữ liệu cắt 14 cột và `rows.slice(0, 100)` **không phân trang**, chỉ cho **Xuất CSV** (thiếu Excel `.xlsx` & PDF trên `ReportsHubPage`, `SalesOrdersPage`, `DealerContractsPage`, `VehiclesPage`, `DeliveryOrdersPage`, `DealsPage`, `PaymentsFinancePage`, `GenericModulePage`).
   - Backend đang dùng **`QuestPDF 2024.12.3` (chứa native `SkiaSharp`)** — nguy cơ gây lỗi tràn bộ nhớ (OOM 512MB RAM) trên Render Free khi xuất PDF liên tiếp; cần thay thế bắt buộc sang **`PdfSharpCore` thuần managed C#**.

7. **Tồn dư Kiến trúc Lai (Hybrid Razor + Static HTML + React):**
   - Còn tới **928 `.cshtml`**, **125 MVC Controllers**, **3 file `.html` tĩnh** tại `wwwroot/screens/` và đường dẫn `/Legacy` trong `App.jsx` — vi phạm nguyên tắc 100% React SPA sạch.

8. **Thiếu Engine Tự động hóa (Background Jobs) & Tuân thủ Pháp lý VN 2026:**
   - Thiếu `BackgroundService` / Scheduler chạy định kỳ: tự duyệt Đơn hàng Kế hoạch (`Plan` ngày 1, 6, 16), nhắc hạn Bảo lãnh (`DateWarning = DateExpired - 5`), tự tính lãi phạt chậm TTC hàng đêm, kiểm soát SLA phê duyệt, và chưa có cơ chế che giấu CCCD/SĐT theo Nghị định 13/2023/NĐ-CP hay xuất XML HĐĐT chuẩn TT78 2.1.0 + NĐ 70/2025.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS)

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Automotive DMS Flowchart)

```mermaid
flowchart TD
    S0["1. Kế hoạch và Quota (Bpl_BusinessPlan / Mng_Quota / Ord_OrderPlan_HTMV)"] --> S1
    S1["2. Đặt hàng Đại lý SOR (Ord_SalesOrderRoot: P -> A1 -> A2 -> F)"] -->|Duyệt A2/F và Sinh Car_Car| S2
    S2["3. Kho xe đặt hàng và Kho số khung (Car_Car + Car_VIN + Nhập khẩu/CKD)"] -->|Auto_MapVIN / Map tay có khóa TTL| S3
    S3["4. Ký Hợp đồng Đại lý DC (Ct_DealerContract: NS -> DlrSign A -> HTC A1 -> A2/S)"] -->|Chọn DCPType: 100 / BL / TTBL / TTC| S4

    S4 -->|Nếu BL hoặc TTBL| S5["5a. Thư Bảo lãnh NH (Pmt_Guarantee: P -> A -> F)"]
    S4 -->|Nếu 100 / TTC / Cọc| S6["5b. Phiếu Thanh toán và Đối soát UNC (Pmt_Payment: P -> A -> F)"]
    S5 -->|Giải ngân / Cấn trừ| S6

    S6 -->|Đủ tỷ lệ % Nghĩa vụ và Hạn mức| S7["6. Đề nghị giao hồ sơ ĐNGT (Car_DocReqList: P -> A1 -> A2 -> F)"]
    S6 -->|Đủ 100% hoặc Đủ ĐK Xuất| S8["7. Lệnh Xuất Xe DO (Car_DeliveryOrder: P -> A1 -> A2 -> F)"]
    S8 -->|Trừ kho WMS và Giao vận GPS| S9["8. Xuất Hóa đơn VAT HTC sang ĐL (Vat_HTCInvoice: P -> F qua Qinvoice TT78)"]

    S8 -->|Kiểm tra trước giao| S10["9. Giao xe và PDI Đại lý (Dlr_PDIRequest / Sto_DlvMinutes)"]
    S9 --> S11["10. Hợp đồng Bán lẻ HĐBL và Giao dịch Deal (Dlr_Contract -> Dls_Deal)"]
    S10 --> S11
    S11 -->|Cập nhật Biển số + VAT ĐL + Bảo hành| S12["11. Hoàn tất và Đóng vòng đời VIN (MiniAccounting / MiniReconcile / CSKH)"]

    %% Luồng ngoại lệ và Đảo ngược
    S1 -->|Hủy hoặc Từ chối| E1["Hủy 1 phần hoặc toàn phần SOR (Cancel1HQ / Cancel2HQ)"]
    S3 -->|Xe lỗi / Đổi màu / Quá hạn cọc| E2["Tháo VIN (UnmapVIN) hoặc Hủy Car_Car (CarCancel)"]
    S5 -->|Quá hạn thanh toán| E3["Phạt chậm TTC (PenaltyPmtDelay) và Đòi nợ/Gia hạn BL (Pmt_GrtClaim)"]
    S4 -->|Đổi NH bảo lãnh| E4["Hủy NH BL 3 bên (Dms40DlrCtrCancelBankMD: P -> Bank A -> HTC F)"]
    S8 -->|Thu hồi xe vi phạm/lỗi| E5["Lệnh thu hồi xe (Sto_CarRetrieve: P -> A -> F)"]
    S9 -->|Sai sót hóa đơn| E6["HĐ Điều chỉnh/Thay thế TT78 (INVOICEADJ / INVOICEREPLACE)"]
```

### 2.2. Máy trạng thái chi tiết & Quy tắc chuyển đổi cho 8 Cụm Cốt lõi

#### A. Cụm 1: Đơn đặt hàng Đại lý (`Ord_SalesOrderRoot` — SOR)
- **Trạng thái Master (`SORStatus`):** `P` (Chờ duyệt) → `A` / `A1` (HTC Duyệt cấp 1) → `A2` (HTC Duyệt cấp 2 chính thức) → `F` (Hoàn tất sinh `Car_Car`), nhánh rẽ `R` (Từ chối), `C` (Hủy).
- **Quy tắc bắt buộc khi nâng cấp:**
  1. **Kiểm tra Hạn mức & Biên độ trước duyệt:** Khi `CreateDL` / `Approve1HQ`, đối chiếu `Mng_Quota` (số lượng tối đa theo `DealerCode + ModelCode + OrderMonth`), `Mst_AmplitudeApprOrd` (biên độ cho phép đặt ngoài KH `SOType='U'`), và `Mst_DealerInventoryThreshold` (chặn đặt thêm nếu tồn kho thực tế của đại lý vượt ngưỡng trần chưa bán).
  2. **Đơn Kế hoạch (`SOType = 'P'`) vs Ngoài KH (`SOType = 'U'`):** Đơn `P` bắt buộc `SPCode = 'CSC'`, áp lịch `ProductionMonth = M+1`, `ExpectedMonth = M+2` và chạy Job tự động `ApproveAutoHQ` vào 01:30 sáng ngày 01, 06, 16 hàng tháng.
  3. **Side-effect khi `Approve2HQ` / `FinishHQ`:** Tự động sinh N bản ghi `Car_Car` (`CarId` duy nhất theo `ApprovedQuantity`), gán `UnitPriceInit`/`UnitPriceActual` từ `Mst_CarPrice` hiệu lực theo khu vực (`Mst_WSPriceGroupProvince`), tính `DepositDutyEndDate` và `GrtEndDate` theo `Mst_PaymentTerm`.
  4. **Ngoại lệ & Đảo ngược (`Cancel1HQ` / `Cancel2HQ`):** Hủy một phần dòng hoặc hủy đơn ở `F` chỉ cho phép nếu các `Car_Car` sinh ra chưa `MapVIN` và chưa phát sinh phiếu thu `Pmt_Payment`.

#### B. Cụm 2: Kho xe đặt hàng & Kho số khung (`Car_Car` & `Car_VIN` & `Auto_MapVIN`)
- **Trạng thái xe (`Car_Car`):** `FlagActive = '1'/'0'`, `FlagMapVIN`, `FlagAllowChangeVIN`, `PaymentStatus` (`P` → `A` → `F`), `DeliveryStatus` (`N` → `P` → `A` → `F`), `CPTCStatus`, `TTCStatus`.
- **Trạng thái VIN (`Car_VIN`):** `DocumentsStatus` (`P` Chờ chứng từ → `A` Đủ XNK/KTCL → `F` Đã xuất), `MortageStatus` (Thế chấp ngân hàng), `FlagisHTC` (`HTC`/`HTV`).
- **Quy tắc ghép VIN thông minh (`Auto_MapVIN`):**
  1. **Điều kiện tiên quyết VIN:** Xe CBU phải đủ `TaxPaymentDate`, `CQStartDate`, `CustomsClearanceDate`; xe CKD phải đủ `CQStartDate` và `StorageCodeCurrent` không thuộc kho cách ly/thu hồi.
  2. **Điểm ưu tiên ghép (Scoring Matrix):** Sắp xếp Demand (`Car_Car`) theo: (a) Đơn có cọc trước / `MapVINRanking`, (b) Tỷ lệ phân bổ vùng (`Mst_CarAllocationByArea` + `AutoMapVINDistributionSumRate`), (c) Mức tồn kho tối thiểu (`St_MinInvBalance`). Sắp xếp Supply (`Car_VIN`) theo **FIFO (`StoreDate` cũ nhất trước)** để giảm tuổi tồn bãi.
  3. **Đảo ngược (`UnmapVIN` & `CarCancel`):** Cho phép tháo VIN nếu `FlagAllowChangeVIN = '1'` và chưa có Lệnh xuất xe (`DeliveryOrderStatus != 'A2'/'F'`); tự động giải tỏa `MortageEndDate` và ghi log `AutoMapVinCarCarHist`. Khi `CarCancel`, bắt buộc kiểm tra chưa có `PmtPayment` chưa hủy và giải phóng hạn mức.

#### C. Cụm 3: Hợp đồng Đại lý (`Ct_DealerContract` — DC) & Hủy NH Bảo lãnh (`Dms40DlrCtrCancelBankMD`)
- **Trạng thái DC:** `DlrCtrStatus` (`NS` Chưa ký → `S` Đã ký → `AJ` Đã điều chỉnh → `C` Đã hủy), đi kèm song song chữ ký 2 phía: `DlrSignStatus` (`P → A`) và `HTCSignStatus` (`P → A1 → A2`).
- **Phương thức thanh toán (`DCPType`):** `100` (Trả 100%), `BL` (Bảo lãnh 100%), `TTBL` (Đặt cọc + Bảo lãnh), `TTC` (Trả thẳng cọc). Bắt buộc đồng bộ thông số % từ `Mst_PaymentTerm` theo cặp `(ModelCode, SpecCode, DealerCode)`.
- **Khôi phục luồng 3 bên cho Hủy NH Bảo lãnh (`Dms40DlrCtrCancelBankMD`):**
  - `P` (Đại lý đề nghị hủy gắn NH `BankCodeMD` — điều kiện: chưa phát sinh `Pmt_Guarantee` hoặc `Pmt_Payment` chưa hủy, không có HĐ điều chỉnh con) → **`A` (Ngân hàng `BankCodeMD` xác nhận đồng ý giải tỏa hạn mức qua portal NH hoặc API callback)** → **`F` (HTC phê duyệt cuối cùng & set `Ct_DealerContract.BankCodeMD = NULL`)**, hoặc `R` (Từ chối) / `C` (Đại lý rút yêu cầu khi còn `P`).

#### D. Cụm 4: Bảo lãnh Ngân hàng (`Pmt_Guarantee`) & Thanh toán (`Pmt_Payment`)
- **Trạng thái Bảo lãnh:** `P` (Chờ duyệt) → `A` (Đã duyệt — mở hạn mức, tính `DateWarning = DateExpired - 5`) → `F` (Tất toán 100%, `DateEnd != null`) | `R` (Từ chối — chặn `Reject_AR` nếu `Σ Pmt_Payment` tích lũy ≠ 0) | `C` (Hủy khi toàn bộ detail inactive).
- **Trạng thái Thanh toán:** `P` (Đại lý tạo UNC / Giao dịch online `RQ_BankingTransaction`) → `A` (Kế toán HQ xác nhận tiền về ngân hàng) → `F` (Xác nhận số chứng từ kế toán `AccountingRecordNo` — trigger tính lại `Car_Car.DutyCompletePercent`, `Car_Car.PaymentStatus`, `Pmt_Guarantee.AvailableGuarantee`, đẩy `MiniAccounting` & `MiniReconcile`), nhánh đảo `UndoConfirmHQ` (`F → A`), `Reject` (`P → R`), `CancelHQ` (`A → C`).
- **Quy tắc Kiểm soát Hạn mức Tín dụng Ngân hàng (`Mst_BankDealer`):** Chặn duyệt `Pmt_Guarantee` nếu tổng dư nợ bảo lãnh chưa tất toán của Đại lý tại Ngân hàng đó vượt quá `CreditLimit` cấu hình ở `Mst_BankDealer`.
- **Ngoại lệ Quá hạn & Đòi nợ (`Pmt_GrtClaim` / `Pmt_GrtClaimExt` / `PenaltyPmtDelay`):** Khi `Today > DateExpired` và `PMPDGuaranteeRemain > 0`: (1) Tự sinh cảnh báo `DateWarning`, (2) Cho phép Đại lý lập công văn gia hạn `Pmt_GrtClaimExt` hoặc HTC phát hành đòi nợ ngân hàng `Pmt_GrtClaim`, (3) Tính lãi phạt chậm thanh toán theo biểu lãi suất ngày tại `PenaltyPmtDelay`.

#### E. Cụm 5: Đề nghị Giấy tờ (`Car_DocReqList`) & Lệnh Xuất Xe (`Car_DeliveryOrder` — DO)
- **Cổng điều kiện lập Lệnh xuất xe (`Car_DeliveryOrder`):**
  - Chỉ xuất xe khi `Car_Car.FlagActive = '1'`, đã `MapVIN`, `DeliveryStatus = 'P'`, `DutyCompletePercent >= DutyCompletePercent_Required` (100% đối với `DCPType=100`, hoặc % cọc + % bảo lãnh hợp lệ `A/F` đối với `TTBL`/`BL`), và VIN đã qua kiểm định QC/Thông quan/Nộp thuế.
- **State Machine DO:** `P` (Tạo DO, khóa `FlagAllowChangeVIN = '0'`) → `A1` (Điều vận duyệt cấp 1) → `A2` (Tài chính/Lãnh đạo duyệt cấp 2 — xuất kho thực tế, ghi `Sto_StorageTransaction`, trừ tồn `IWmsClient`, tạo phiếu vận chuyển `Sto_TranspReq` / `Car_TransportMinutes`) → `F` (Đại lý xác nhận đã nhận xe qua `ConfirmDeliveryEnd` & biên bản `Sto_DlvMinutes`).
- **Ngoại lệ Thu hồi xe (`Sto_CarRetrieve`):** Nếu Đại lý vi phạm thanh toán hoặc xe lỗi kỹ thuật sau DO `A2/F`, HTC lập Lệnh thu hồi `P → A → F`, bắt buộc hoàn chuyển trạng thái `Car_VIN` về kho nội bộ và đối trừ công nợ.

#### F. Cụm 6: Hóa đơn VAT HTC xuất Đại lý (`Vat_HTCInvoice`) & Tích hợp TT78 2.1.0
- **State Machine:** `P` (Nháp, kiểm tra `Car_DocReqDtl` hoặc DO `A2/F` tùy `FlagNotCheckDocReq`, gom xe thường theo `(DealerCode, FlagisHTC, BankCode)` hoặc tách riêng xe lái thử `FlagTestCar='1'`) → `F` (Phát hành qua `IQinvoiceClient` → sinh XML chuẩn TT78 2.1.0, đọc `<TgTTTBChu>`, ký số `XAdES-BES`, đẩy CQT Hilo nhận `HTCInvoiceNo` + `OS_HDDT_InvoiceCode`) → `C` (Thu hồi/Hủy).
- **Nghiệp vụ sai sót theo NĐ 123 & NĐ 70/2025:** Hỗ trợ tạo HĐ Điều chỉnh tăng/giảm (`SourceInvoiceCode = INVOICEADJ`, `ADJINCREASE` / `ADJDESCREASE`) kèm in **Biên bản đính chính (BBĐC)** và HĐ Thay thế (`INVOICEREPLACE`) tự động hủy HĐ gốc và in **Biên bản thay thế (BBTH)**.

#### G. Cụm 7: PDI, Hợp đồng Bán lẻ (`Dlr_Contract`) & Giao dịch Bán lẻ (`Dls_Deal`)
- **Luồng Đại lý:** Khách hàng ghé showroom (`Dlr_CtmVisit`) → Lái thử (`Dlr_DriveTest`) → Ký HĐBL (`Dlr_Contract`: `P → A → F`, lưu lịch sử `Dlr_ContractDtlHis` mỗi lần sửa giá/xe, cho phép hủy qua `Dlr_ContractCancel` + `Dms40DlrCtrCancelMinutes`) → Kiểm tra trước giao (`Dlr_PDIRequest` / `Pdi_VIN`) → Tạo Giao dịch bán xe (`Dls_Deal`: Bán lẻ `RETAIL`, Bán lô `FLEET`, Bán ngang ĐL `BUYDEALER`).
- **Side-effect khi duyệt `Dls_Deal` (`Approve`):** Tự động cập nhật `Car_Car.SellStatus = 'F'`, tính `WarrantyDate = CusInvoiceDate` và `WarrantyExpiresDate` từ `Mst_WarrantyExpires` (theo Model/Số km), cộng `Dlr_ContractDtl.QtyDelivery`, cập nhật `FlagDealFinish = 'Y'` khi giao đủ, ghi nhận biển số (`PlateNo`) và số HĐĐT khách hàng cuối (`CusInvoiceNo`), đẩy tích điểm/chăm sóc khách hàng (`DLS_LogCarSv`).

### 2.3. Kiểm soát SLA, Escalation & Tích hợp Liên ứng dụng (Cross-App Handoffs)

| Luồng / Chứng từ | SLA Chuẩn | Cảnh báo Vàng (Warning) | Leo thang Đỏ (Escalation / Auto-Action) |
|---|---|---|---|
| **Duyệt SOR ngoài KH (`SOType='U'`)** | 24 giờ | Sau 12h chưa `A1` | Sau 24h gửi cảnh báo Trưởng phòng Kinh doanh HQ; quá 72h tự đóng cờ quá hạn SLA. |
| **Ký Hợp đồng ĐL (`Ct_DealerContract`)** | 48 giờ | Sau 24h `DlrSign='A'` mà `HTCSign='P'` | Nhắc duyệt HQ1/HQ2 trên Dashboard; khóa giữ VIN tạm thời hết hạn sau 72h nếu chưa ký `S`. |
| **Đặt cọc & Mở Bảo lãnh** | Theo `Mst_PaymentTerm` (`DepositDutyEndDays`, `GuaranteeEndDays`) | Trước hạn **5 ngày** (`DateWarning`) | Quá hạn cọc: tự động cho phép `UnmapVIN` thu hồi xe phân bổ cho Đại lý khác + ghi nhận ngày chậm cọc `PenaltyPmtDelay`. |
| **Giao nhận Vận chuyển (`Sto_TranspReq`)** | Theo `ExpectedDays` (`Mst_TranspFee`) | Chậm > 24h so với `DeliveryExpectedDate` | Ghi nhận lý do chậm (`Mst_DelayTransports`) và tính phạt SLA nhà vận chuyển. |
| **Cấp Hồ sơ / Giải chấp (`Car_DocReqList`)** | 24 giờ sau khi `DutyCompletePercent = 100%` | Sau 12h chưa `A2` | Leo thang Giám đốc Tài chính HQ để tránh phạt chậm giao hồ sơ cho Ngân hàng & Khách hàng cuối. |

**Kiến trúc Liên thông 5 Hệ thống (Cross-App Integration):**
- **`QinvoiceLite` (`IQinvoiceClient`):** Phát hành/Điều chỉnh/Thay thế/Hủy hóa đơn điện tử VAT cho `Vat_HTCInvoice` (HTC → ĐL), `Vat_TcgInvoice`, và `Dls_Deal` (ĐL → KH cuối) chuẩn XML TT78 2.1.0 + NĐ 70/2025.
- **`MiniAccounting` (`IMiniAccountingClient`):** Tự động hạch toán bút toán doanh thu/giá vốn/thuế GTGT khi `Vat_HTCInvoice` phát hành (`F`), hạch toán thu tiền/công nợ khi `Pmt_Payment` xác nhận (`F`), và trích lập phạt chậm trả `PenaltyPmtDelay`.
- **`MiniWMS` (`IWmsClient`):** Đồng bộ nhập kho khi `Car_VIN` thông quan/nhập bãi (`StoreDate`), điều chuyển kho nội bộ (`Sto_StorageRearrange`), xuất kho thực tế khi `Car_DeliveryOrder` đạt `A2`, và nhập hoàn khi `Sto_CarRetrieve` đạt `F`.
- **`MiniReconcile` (`IReconcileClient`):** Đẩy công nợ phải thu theo `DealerCode + VIN + GuaranteeNo` khi ký Hợp đồng / phát hành VAT và gạch nợ tự động khi `Pmt_Payment` xác nhận `F` hoặc nhận webhook `RQ_BankingTransaction`.
- **Cổng Ngân hàng Trực tuyến (VIB / VietinBank / VPBank):** Đồng bộ qua `RQ_BankingTransaction` (bảng chi tiết `RQ_BankingTransPmt`, `RQ_BankingTransGrt`) để giải ngân online, xác nhận thư bảo lãnh tự động, và duyệt 3 bên `Dms40DlrCtrCancelBankMD`.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (REACT SPA 100%)

### 3.1. Nguyên tắc Nâng cấp Kiến trúc Master UI (Thay thế `GenericModulePage` thô & Xóa 928 `.cshtml` / 3 `.html`)

1. **Xóa bỏ triệt để:** Gỡ bỏ 100% thư mục `Views/` (chuyển Login/Register sang React `/login` & `/register` dùng JSON Auth API), xóa 125 MVC Controllers thừa, xóa 3 file HTML tĩnh ở `wwwroot/screens/`, xóa link `/Legacy` trong `App.jsx`.
2. **Nâng cấp `GenericModulePage.jsx` → `EnterpriseMasterGrid.jsx` (Data-Driven Schema):**
   - Hiển thị **đầy đủ 100% cột nghiệp vụ 1:1** (loại bỏ `keys.slice(0, 8)`), hỗ trợ **Column Chooser** (ẩn/hiện cột, ghim cột mã khóa).
   - **Phân trang bắt buộc:** Dropdown chọn `15 / 25 / 50` dòng/trang, hiển thị chính xác `Trang X / Y · Tổng N bản ghi`.
   - **Nút hành động trên Toolbar:** Bắt buộc có **`+ Thêm mới`**, **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**, **`Import Excel (.xlsx)`** (kèm tải template chuẩn) ngay trên thanh công cụ mỗi màn Master.
   - **Hỗ trợ Master-Detail lồng nhau:** Mọi danh mục đa dòng (`Mst_PaymentTerm`, `Mst_TranspFee`, `Mst_ATMVNewSpec`, `Mst_DOATCondition`, `St_MinInvBalance`, `Sys_Group`) phải cho phép **Xem / Sửa / Nhân bản toàn bộ dòng con**, không chỉ cho Thêm và Xóa như hiện tại ở `SystemMasterMultiLinePage.jsx`.

### 3.2. Danh sách các Màn hình Master Data Thiếu / Rỗng / Cắt cụt cần Xây dựng & Bổ sung Đầy đủ

| Nhóm Nghiệp vụ | Tên Màn hình / Entity | Tình trạng Hiện tại | Cột Nghiệp vụ Bắt buộc 1:1 & Khóa ngoại (FK) |
|---|---|---|---|
| **1. Mạng lưới & Đối tác** | **Danh mục Đại lý (`Mst_Dealer`)** | Đã có ở `CATALOG_REGISTRY` nhưng bị cắt còn 18/47 field trên form & 8 cột trên bảng; chưa check sửa. | **Đủ 47 cột**: `DealerCode` (PK), `DealerName`, `DealerType` (FK `Mst_DealerType`), `ProvinceCode` (FK `Mst_Province`), `DistrictCode`, `AreaCode` (FK `Mst_Area`), `AreaRootCode`, `DealerZoneCode` (FK `Mst_DealerZone`), `BUCode`, `BUPattern`, `FlagDirect` (`0/1`), `FlagHQ` (`0/1`), `DealerScale`, `TaxCode`, `CompanyName`, `CompanyAddress`, `DirectorName`, `PhoneNo`, `FaxNo`, `Email`, `ContactName`, `PenaltyPercent`, `DealerCodeParent`, `FlagActive`. |
| **1. Mạng lưới & Đối tác** | **Khu vực, Tỉnh/Thành, Quận/Huyện (`Mst_Area`, `Mst_Province`, `Mst_District`, `Mst_DealerZone`)** | Thiếu seed ở `Mst_Area`, `Mst_District`; hiển thị cắt cột. | `AreaCode` (PK), `AreaName`, `AreaRootCode`; `ProvinceCode` (PK), `ProvinceName`, `AreaCode` (FK), `WSPriceGroupCode` (FK); `DistrictCode` (PK), `ProvinceCode` (FK), `DistrictName`; `DealerZoneCode`, `FlagActive`. |
| **1. Mạng lưới & Đối tác** | **Khách hàng Đại lý (`Dls_DealerCustomer`, `Mst_CustomerType`, `Mst_CustomerBase`, `Mst_CtmRangeAge`, `Mst_Marriage`)** | `Dls_DealerCustomer` có dữ liệu nhưng chưa mask PII; `Mst_CustomerType`/`Base` chưa seed. | `CustomerCode` (PK), `DealerCode` (FK `Mst_Dealer`), `FullName`, `CustomerType` (FK), `CustomerBaseCode` (FK), `IDCardType` (`CCCD`/`HC`/`MST`), `IDCardNo` (unique theo Dealer, mask UI), `DateOfBirth`, `PhoneNo`, `Email`, `Address`, `ProvinceCode` (FK), `DistrictCode` (FK), `TaxCode`, `FlagActive`. |
| **2. Sản phẩm & Cấu hình Xe** | **Dòng xe, Spec, Màu, OCN, Tiêu chuẩn & Năm SX (`Mst_CarModel`, `Mst_CarSpec`, `Mst_CarColor`, `Mst_CarOCN`, `Mst_CarStdOpt`, `Mst_VINProductionYearActual`, `Mst_LoaiThung`)** | `Mst_CarOCN`, `Mst_CarStdOpt`, `Mst_VINProductionYearActual`, `Mst_LoaiThung` **chưa seed**; thiếu map FK chéo Model↔Spec↔Color. | `ModelCode` (PK), `ModelName`, `BrandCode`, `WarrantyMonths`, `WarrantyKM`; `SpecCode` (PK), `ModelCode` (FK), `SpecDescription`, `AssemblyStatus` (`CKD`/`CBU`), `NumberOfSeats`, `OCNCode` (FK); `ColorCode` (PK), `ModelCode` (FK), `Color_Int_Ext_VN`, `Color_Int_Ext_EN`, `ColorFee`. |
| **2. Sản phẩm & Cấu hình Xe** | **Danh mục MMS Sản xuất (`MMSMstCarModel`, `MMSMstCarSpec`, `MMSMstCarColor`, `MMSMstMnfPlOrderType`)** | **0 bản ghi** trong DB (`unseeded`). | `MMSModelCode`, `MMSSpecCode`, `MMSColorCode`, `MnfPlOrderType`, đồng bộ 1:1 với bảng `Mst_Car*` phục vụ lệnh sản xuất `MMS_MnfPl_Order`. |
| **3. Giá bán, Chính sách & Quota** | **Bảng giá Xe Bán buôn & Nhóm giá Vùng (`Mst_CarPrice`, `Mst_TCGCarPrice`, `Mst_TCGCarSalePrice`, `Mst_WSPriceGroup`, `Mst_WSPriceGroupProvince`)** | **0 bản ghi** trong DB; `OrdSalesOrderRoot`/`CarCar` đang hardcode giá `550M/620M` thay vì lookup bảng giá! | `CarPriceNo` (PK), `ModelCode` (FK), `SpecCode` (FK), `ColorCode` (FK), `WSPriceGroupCode` (FK), `EffectiveDateFrom`, `EffectiveDateTo`, `DealerPriceBeforeVAT`, `VAT`, `DealerPriceAfterVAT`, `RetailSuggestedPrice`, `FlagActive`. |
| **3. Giá bán, Chính sách & Quota** | **Chính sách bán hàng, Khuyến mãi & Chiết khấu (`Mst_SalesPolicy`, `SPL_SalesPolicyMst`, `SPL_SPSupportRetail`, `Mst_Discount`, `Mst_FormBusinessSupport`)** | `SPL_SPSupportRetail` bị lỗi **`fields: []`** trong `CATALOG_REGISTRY`! `Mst_SalesPolicy`/`Mst_Discount` **chưa seed**. | `SPCode` (PK: `CSC`/`KCK`/`CCK`/`DLM`/`NG`), `SPName`, `SOTypeAllowed`, `DiscountRate`, `SupportAmount`, `EffectiveFrom`, `EffectiveTo`, `DealerList` (bảng con `SPL_SalesPolicyMstDetailDealer`), `SpecList` (`SPL_SalesPolicyMstDetail`). |
| **3. Giá bán, Chính sách & Quota** | **Hạn mức, Quota & Biên độ Duyệt Đơn (`Mst_Quota`, `Mng_Quota`, `Mst_AmplitudeApprOrd`, `Mst_RateApprOrderModelMax`, `Mst_DealerInventoryThreshold`, `St_MinInvBalance`)** | **Thiếu trong `CATALOG_REGISTRY` các bảng con (`StMinInvBalanceSpec`/`Dealer`)**, **0 bản ghi** ở `Mst_Quota`, `Mst_AmplitudeApprOrd`, `Mst_DealerInventoryThreshold`. | `DealerCode` (FK), `ModelCode` (FK), `SpecCode` (FK), `MonthPlan` (`yyyy-MM`), `QuotaQty`, `AmplitudeOrdMax` (%), `AmplitudePlanMax` (%), `MaxInventoryThreshold`, `MinInvBalanceQty`, `FlagActive`. |
| **4. Tài chính, Ngân hàng & Phí** | **Điều khoản Thanh toán Đa dòng (`Mst_PaymentTerm` + `Mst_PaymentTermDetail` + `Mst_PaymentTermDealer`)** | **Thiếu khỏi `CATALOG_REGISTRY`**; ở `SystemMasterMultiLinePage` chỉ cho Thêm & Xóa, **không xem chi tiết, không sửa, không xuất Excel/PDF**, 0 dữ liệu seed! | `PMTermNo` (PK), `EffectiveDateFrom`, `EffectiveDateTo`, `DepositPercent`, `GuaranteePercent`, `GuaranteeDays`, `DepositDutyEndDays`, `GuaranteeEndDays`, `DepositDealDateDays`, `DutyCompletePercent`; Bảng con: `(ModelCode, SpecCode, FlagDepositPmt)` & `(DealerCode)`. |
| **4. Tài chính, Ngân hàng & Phí** | **Ngân hàng, TK Nhận tiền & Hạn mức BL theo ĐL (`Mst_Bank`, `Mst_BankAccount`, `Mst_BankDealer`, `Mst_PaymentType`, `Mst_CostType`)** | `Mst_BankAccount`, `Mst_BankDealer`, `Mst_PaymentType` **0 bản ghi**; chưa có cột `CreditLimit` & `CurrentExposure` thực thi lúc duyệt BL. | `BankCode` (PK), `BankName`, `BankAccountNo` (PK `Mst_BankAccount`), `AccountHolder`, `FlagisHTC`; `Mst_BankDealer`: `(BankCode, DealerCode)` PK, `CreditLimit`, `AvailableLimit`, `EffectiveTo`, `OnlineApiEnabled`, `FlagActive`. |
| **4. Tài chính, Ngân hàng & Phí** | **Chi phí Lưu kho, Phân bổ MapVIN & Tỷ lệ Tồn kho (`Mst_InventoryCost`, `Mst_InventoryCostModel`, `Mst_StorageAreaRate`, `Mst_MapVINSupplyDistributionSum`, `Mst_ATMVNewSpec` + `Dtl`, `Mst_MngRateTonKhoBanHang`)** | `Mst_InventoryCostModel` & `Mst_ATMVNewSpecDtl` **vắng mặt trong `CATALOG_REGISTRY`**, 0 bản ghi seed. | `StorageCode` (FK), `ModelCode` (FK), `FreeStorageDays`, `DailyStorageFee`, `DistributionRatePercent`, `TargetStockRatio`, `EffDateStart`, `EffDateEnd`, `QtyMap`. |
| **5. Kho vận, PDI, Bảo hiểm & Thiết bị** | **Kho bãi, ĐV Vận chuyển, Tài xế, Xe chở & Biểu cước (`Mst_Storage`, `Mst_StorageGlobal`, `Mst_Transporter`, `Mst_TransporterCar`, `Mst_TransporterDriver`, `Mst_TranspFee`, `Mst_DelayTransports`)** | `Mst_TranspFee` thiếu trong `CATALOG_REGISTRY` (nằm ở `SystemMasterMultiLinePage` chỉ Thêm/Xóa, không sửa/Excel/PDF); `Mst_Storage`/`Transporter` chưa seed. | `StorageCode` (PK), `StorageType` (`NB`/`DT`/`TH`/`BT`), `ProvinceCode` (FK), `Capacity`; `TransporterCode` (PK), `TaxCode`, `PlateNo` (`Mst_TransporterCar`), `DriverLicense` (`Mst_TransporterDriver`); `TFVCode`: `(ProvinceFrom, DistrictFrom, ProvinceTo, DistrictTo, TransporterCode, ModelCode, ValFee, ExpectedDays)`. |
| **5. Kho vận, PDI, Bảo hiểm & Thiết bị** | **Bảo hiểm, Thiết bị Phụ kiện & Bảo hành (`Mst_InsuranceCompany`, `Mst_InsuranceType`, `Mst_InsuranceFee`, `Mst_DeviceType`, `Mst_DeviceTypeSpec`, `Mst_DevicePriceSpec`, `Mst_AVN/AVM`, `Mst_UnitPriceAVN/GPS`, `Mst_WarrantyExpires`, `Mst_ParamPDI`)** | **100% chưa seed**, thiếu kiểm tra tự động lúc tạo HĐĐT & Giao dịch bán lẻ. | `InsCompanyCode`, `InsTypeCode`, `FeeRatePercent`, `MinPremium`; `DeviceTypeCode` (`AVN`/`AVM`/`GPS`/`ELB`), `SpecCode` (FK), `DeviceUnitPrice`, `IsMandatory`; `ModelCode` (FK), `WarrantyMonths`, `WarrantyKM`. |
| **6. Hóa đơn ĐT, Nhân sự & Phân quyền** | **Cấu hình Hóa đơn, CKS & Nhân sự TVBH (`Mst_InvoiceID`, `Mst_InvoiceSetup`, `Mst_SysConfigInvoice`, `Mst_SourceInvoice`, `Mst_OrgCKS`, `Mst_SalesMan`, `Mst_SalesManCertificate`, `Mst_Training`)** | `Mst_SalesMan` thiếu trong `CATALOG_REGISTRY`; cấu hình mẫu/ký hiệu HĐĐT & CKS **rỗng 100%**. | `InvoiceIDCode` (`1C26TYY`), `TInvoiceCode` (`01GTKT0/001`), `TaxCode`, `FlagisHTC`, `CKSSerialNo`, `CKSValidTo`; `SMCode` (PK), `DealerCode` (FK), `CertCode`, `CertExpiredDate`, `ViolatePoints`. |
| **6. Hóa đơn ĐT, Nhân sự & Phân quyền** | **Hệ thống Người dùng, Nhóm quyền, Phân quyền & Ánh xạ (`Sys_User`, `Sys_Group`, `Sys_Access`, `Sys_UserInGroup`, `MapSGSO`, `MapSGSU`, `Mst_SettingRunJob`)** | **Thiếu trong `CATALOG_REGISTRY`**, `MapSGSO`/`MapSGSU`/`ESign` bị **`fields: []`**, `Sys_User` tách rời Identity `AspNetUsers`! | Hợp nhất `Sys_User` ↔ `ApplicationUser` (`UserCode`, `Email`, `DealerCode` FK, `BankCode` FK, `FlagHQ`, `FlagDirect`, `BizUserType`), `Sys_Group` (`GroupCode`, `GroupName`), `Sys_Access` (`GroupCode`, `ObjectCode`, `CanView`, `CanCreate`, `CanApprove1`, `CanApprove2`, `CanExport`), `Mst_SettingRunJob` (`JobCode`, `CronExpression`, `LastRunStatus`). |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

### 4.1. Chẩn đoán & Chuẩn hóa Trung tâm Báo cáo (`ReportsHubPage.jsx`)
- **Khắc phục lệch số liệu & cắt cụt dữ liệu:** Chuẩn hóa lại `REPORTS_CATALOG` từ 114 bản ghi trùng lặp về đúng danh mục phân tầng (89 báo cáo chuẩn kế thừa + 10 báo cáo BI Quản trị điều hành mới = **99 báo cáo**), bổ sung đầy đủ bộ lọc (`filters` không được rỗng ở 33 báo cáo), hỗ trợ phân trang `15 / 25 / 50 / 100` dòng/trang (xóa `rows.slice(0, 100)`), hiển thị đủ cột + Drill-down click vào số `SORCode` / `DlrCtrNo` / `VIN` / `GuaranteeNo` để mở thẳng chứng từ chi tiết.
- **Chuẩn hóa Export mọi màn hình:** 100% màn hình Báo cáo & Dashboard đều có bộ 3 nút: **`Xuất Excel (.xlsx)`** (EPPlus multi-sheet có công thức SUM), **`In / Tải PDF`** (dựng bằng **`PdfSharpCore` thuần managed**, font `DejaVu Sans`, A4 Ngang tự động khi > 6 cột), và **`Xuất CSV`**.

### 4.2. Bộ 10 Báo cáo Quản trị, Doanh thu & BI Bắt buộc Bổ sung / Nâng cấp Sâu

| Mã Báo cáo BI | Tên Báo cáo & Mục tiêu Quản trị | Công thức Tính toán Chính xác (Business Formulas) | Biểu đồ & Drill-down |
|---|---|---|---|
| **BI-01** | **Doanh thu, Giá vốn & Biên lợi nhuận Gộp theo Model / Spec / Đại lý (`Rpt_BI_GrossMarginByVIN`)** | - `DoanhThuThuần = Σ(VAT_HTCInvoiceDetail.DonGia)` (trừ `ADJDESCREASE`)<br>- `GiáVốnVIN = Car_VIN.TInvoicePrice + PhíLưuKho + PhíVậnChuyển (Mst_TranspFee) + ChiPhíThiếtBị (Mng_Device_Car)`<br>- `ChiếtKhấuHỗTrợ = Σ(Prd_PaymentReqDiscount + SPL_SPSupportRetail)`<br>- `LãiGộp = DoanhThuThuần - GiáVốnVIN - ChiếtKhấuHỗTrợ`<br>- `TỷSuấtLãiGộp (%) = (LãiGộp / DoanhThuThuần) × 100` | Bar + Waterfall Chart theo Model/Khu vực; Drill-down tới từng số `VIN` & `HTCInvoiceCode`. |
| **BI-02** | **Tuổi Tồn kho VIN & Vòng quay Hàng tồn kho (`Rpt_BI_VINAgingAndTurnover`)** | - `SốNgàyLưuBãi = Today - Car_VIN.StoreDate` (nhóm tuổi: `0–30d`, `31–60d`, `61–90d`, `>90d`)<br>- `ChiPhíLưuKhoƯớcTính = Max(0, SốNgàyLưuBãi - FreeStorageDays) × DailyStorageFee`<br>- `InventoryTurnover = GiáVốnXeĐãGiaoTrongKỳ / BìnhQuânGiáTrịTồnKho`<br>- `DOH (Days on Hand) = 365 / InventoryTurnover` | Stacked Bar theo Kho & Nhóm tuổi; cảnh báo đỏ VIN `> 90 ngày` chưa `MapVIN`. |
| **BI-03** | **Bảng Tuổi nợ & Rủi ro Tín dụng Bảo lãnh theo Ngân hàng × Đại lý (`Rpt_BI_GuaranteeExposureAging`)** | - `HạnMứcBL = Mst_BankDealer.CreditLimit`<br>- `DưNợBLĐangMở = Σ(Pmt_Guarantee.AvailableGuarantee)` (với `GuaranteeStatus ∈ {A}` & `DateEnd IS NULL`)<br>- `TỷLệSửDụngHạnMức (%) = (DưNợBLĐangMở / HạnMứcBL) × 100`<br>- Phân tuổi quá hạn từ `DateExpired`: `Chưa đến hạn`, `Sắp hạn (≤5d)`, `Quá hạn 1–15d`, `16–30d`, `>30d`. | Heatmap Ngân hàng × Đại lý; Drill-down danh sách `GuaranteeNo` quá hạn & link tạo `Pmt_GrtClaim`. |
| **BI-04** | **Đối soát Chậm thanh toán & Tiền phạt Lãi suất TTC Real-Time (`Rpt_BI_PenaltyAccrualControl`)** | - `NgàyChậmCọc = Max(0, NgàyTTĐủCọc - DepositDutyEndDate)`<br>- `NgàyChậmMởBL = Max(0, Guarantee.DateOpen - GrtOpenDeadline)`<br>- `NgàyChậmTT100% = Max(0, TotalCompletedDate - Guarantee.DateExpired)`<br>- `TiềnPhạtTTC = UnitPriceActual × (NgàyChậmCọc + NgàyChậmMởBL + NgàyChậmTT100%) × (Mst_Dealer.PenaltyPercent / 100 / 365)` | Biểu đồ Top 10 Đại lý nợ phạt cao nhất; đồng bộ dữ liệu trang `PenaltyPmtDelayPage`. |
| **BI-05** | **Phễu Chuyển đổi Bán lẻ Đại lý (`Rpt_BI_DealerSalesFunnel`)** | - Tầng 1: `LượtKháchShowroom = Count(Dlr_CtmVisit)`<br>- Tầng 2: `LượtLáiThử = Count(Dlr_DriveTest)` (`Rate1 = LáiThử / Visit`)<br>- Tầng 3: `HĐBánLẻ = Count(Dlr_Contract)` (`Rate2 = HĐBL / LáiThử`)<br>- Tầng 4: `GiaoXeThànhCông = Count(Dls_Deal với DeliveryStatus='A'/'FINISH')` (`ConversionRate = GiaoXe / Visit`) | Funnel Chart theo Đại lý & Nhân viên TVBH (`Mst_SalesMan`); phát hiện showroom có tỷ lệ rớt cao. |
| **BI-06** | **Báo cáo Tỷ lệ Khớp Kế hoạch – Đặt hàng – Thực giao (`Rpt_BI_PlanVsActualFulfillment`)** | - `KH_Năm_Tháng = Σ(Bpl_BusinessPlanDtl.Qty)`<br>- `ĐặtHàng = Σ(Ord_SalesOrderRootDetail.RequestedQuantity)`<br>- `DuyệtHQ = Σ(Approved1 + Approved2)`<br>- `ThựcXuấtDO = Count(CarDeliveryOrderDetail với ConfirmStatus='A'/'F')`<br>- `OrderFillRate (%) = (ThựcXuấtDO / ĐặtHàng) × 100` | Bullet / Grouped Bar Chart theo Model & Khu vực (`Mst_Area`). |
| **BI-07** | **Đối soát Giải ngân Ngân hàng Online & Lệch UNC (`Rpt_BI_BankingReconciliation`)** | - So khớp `RQ_BankingTransaction` (trạng thái giao dịch từ VIB/VietinBank/VPBank) với `Pmt_Payment` (`Status='A'/'F'`) và `Pmt_Guarantee`.<br>- `ChênhLệchĐốiSoát = Σ(BankSettledAmount) - Σ(Pmt_Payment.PaymentValue)`<br>- Liệt kê giao dịch treo (`Pending > 2h`), sai số tài khoản hoặc thiếu `AccountingRecordNo`. | Bảng trạng thái kết nối ngân hàng theo thời gian thực + Xuất biên bản đối soát Excel/PDF. |
| **BI-08** | **Kiểm soát SLA Phê duyệt & Điểm nghẽn Vận hành (`Rpt_BI_ProcessSLABottleneck`)** | - `LeadTime_SOR = Avg(SOR.ApprDTime - SOR.CreateDTime)`<br>- `LeadTime_HĐ = Avg(DC.HTCAppr2DTime - DC.CreateDTime)`<br>- `LeadTime_DO = Avg(DO.ApprovedDate2 - DO.CreatedDate)`<br>- `TỷLệĐạtSLA (%) = (SốChứngTừĐúngHạn / TổngChứngTừ) × 100` | Control Chart thời gian xử lý trung bình theo bộ phận (Sales HQ / Tài chính / Điều vận / Đại lý). |
| **BI-09** | **Tình trạng Hồ sơ Pháp lý & Rủi ro Xuất hóa đơn (`Rpt_BI_ComplianceDocAndVAT`)** | - Đếm xe đã `DO = A2` nhưng thiếu `Vat_HTCInvoice` (quá 24h chưa xuất HĐĐT), thiếu `Car_DocReqList`, hoặc xe `CBU` thiếu `CustomsClearanceDate`/`TaxPaymentDate`, hoặc `Dls_Deal` đã giao xe quá 7 ngày chưa cập nhật `PlateNo`/`CusInvoiceNo`. | Bảng cảnh báo tuân thủ pháp lý đỏ/vàng; Export danh sách cần xử lý ngay trong ngày. |
| **BI-10** | **Bảng kê Thuế GTGT Đầu ra & Đối soát Qinvoice / CQT (`Rpt_BI_VATRegisterAndCQT`)** | - Tổng hợp `Vat_HTCInvoice` & `Vat_TcgInvoice` theo kỳ kê khai tháng/quý: phân tách hóa đơn gốc (`INVOICEROOT`), điều chỉnh tăng/giảm (`INVOICEADJ`), thay thế (`INVOICEREPLACE`), hủy (`C`), mã tra cứu CQT `OS_HDDT_InvoiceCode`, `CongTien_Hang`, `CongTien_ThueGTGT`, `CongTien_TT`. | Chuẩn mẫu Bảng kê 01-1/GTGT xuất thẳng Excel/PDF cho Kế toán thuế. |

---

## PHẦN 5: MA TRẬN PHÂN QUYỀN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Quyền hạn RBAC (Hợp nhất Identity ↔ `Sys_User`/`Sys_Group`/`Sys_Access` + Row-level `FlagHQ`)

> [!IMPORTANT]
> **Nguyên tắc khóa 2 lớp bắt buộc:**  
> - **Lớp 1 (Function-level Policy):** Bắt buộc thay thế `[Authorize]` đơn thuần trên 29 API controllers bằng Policy/Attribute kiểm tra quyền chi tiết theo `Sys_Access` (`ObjectCode` + Action: `View`, `Create`, `Edit`, `Approve1`, `Approve2`, `Cancel`, `Export`).  
> - **Lớp 2 (Row-level Scope):** Mọi truy vấn dữ liệu (`Search`, `GetById`, `Export`, `Report`) tự động chèn bộ lọc dựa trên Claims của người dùng đăng nhập: `UserType = HQ` (`FlagHQ='1'`) xem toàn mạng lưới; `UserType = DEALER` (`FlagHQ='0'`) **chỉ xem/sửa đúng `DealerCode` của mình**; `UserType = BANK` chỉ xem Hợp đồng/Bảo lãnh/Hủy NH BL có `BankCode` của ngân hàng mình.

| Vai trò (Role / `Sys_Group`) | Phạm vi Dữ liệu (Row-level) | SOR (`Ord_SalesOrderRoot`) | Kho xe & VIN (`Car_Car`, `Car_VIN`) | Hợp đồng ĐL (`Ct_DealerContract`) | Bảo lãnh & Thanh toán (`Pmt_*`) | DO & Vận chuyển (`Car_DeliveryOrder`) | HĐĐT VAT (`Vat_*`) | Bán lẻ ĐL (`Dlr_Contract`, `Dls_Deal`) | Danh mục `Mst_*` & `Sys_*` |
|---|---|---|---|---|---|---|---|---|---|
| **1. `SYS_ADMIN` (Quản trị Hệ thống)** | Toàn Org | Xem / Audit | Xem / Cấu hình MapVIN | Xem / Audit | Xem / Audit | Xem / Audit | Xem / Audit | Xem / Audit | **Toàn quyền CRUD + Phân quyền** |
| **2. `HQ_SALES_STAFF` (NV Kinh doanh HTC)** | Toàn ĐL hoặc Vùng phụ trách (`AreaCode`) | Xem / **Duyệt C1 (`A1`)** | Xem / Đề xuất MapVIN / Sửa màu-giá | Xem / **Duyệt HQ1 (`A1`)** | Xem | Xem | Xem | Xem | Xem |
| **3. `HQ_SALES_MGR` (Trưởng phòng/GĐ KD HTC)** | Toàn mạng lưới | **Duyệt C2 (`A2`) / Finish (`F`) / Cancel1/2** | **Chạy `Auto_MapVIN` / UnmapVIN / CancelCar** | **Duyệt HQ2 (`A2->S`) / Tạo HĐ Điều chỉnh / Reject** | Xem | **Tạo DO / Duyệt C1 DO** | Xem | Xem / Hủy ngoại lệ | **CRUD `Mst_Quota`, `Mst_SalesPolicy`, `Mst_CarPrice`** |
| **4. `HQ_FINANCE` (Kế toán / Tài chính HTC)** | Toàn mạng lưới | Xem (chặn sửa) | Cập nhật `PmtStatus`, `FlagPmtDelayDone` | Xem / Kiểm tra điều khoản TT | **Duyệt/Từ chối BL (`A`/`R`), Duyệt tiền (`A`), Xác nhận CTKT (`F`), UndoConfirm, Đòi nợ BL** | **Duyệt C2 DO (`A2`)** | **Tạo / Phát hành / Điều chỉnh / Thay thế / Thu hồi VAT** | Xem | **CRUD `Mst_PaymentTerm`, `Mst_BankDealer`, `Mst_BankAccount`** |
| **5. `HQ_LOGISTICS` (Điều vận & Kho bãi HTC)** | Toàn kho bãi | Xem | **Nhập VIN, Cập nhật XNK/CQ/Thông quan, Chuyển kho** | Xem | Xem | **Tạo DO / Duyệt C1 DO / Điều vận `Sto_TranspReq` / Thu hồi `Sto_CarRetrieve`** | Xem | Xem | **CRUD `Mst_Storage`, `Mst_TranspFee`, `Mst_Transporter`** |
| **6. `DEALER_USER` (NV/Kế toán Đại lý)** | **Chỉ `DealerCode` của mình** | **Tạo/Sửa/Xóa khi `P`** | Xem xe của ĐL mình | **Tạo/Sửa khi `NS` / Ký ĐL (`A`) / Gửi Hủy NH BL** | **Tạo BL (`P`), Tạo Thanh toán/UNC (`P`), Xem hạn mức** | Xem DO / **Xác nhận Đã nhận xe (`ConfirmDeliveryEnd`)** | Xem HĐ trạng thái `C, F` | **Toàn quyền CRUD/Duyệt HĐBL & Deal của ĐL mình** | Xem danh mục chung + **CRUD `Dls_DealerCustomer`, `Mst_SalesMan` của ĐL** |
| **7. `DEALER_MGR` (Giám đốc Đại lý)** | **Chỉ `DealerCode` của mình** | **Duyệt nội bộ ĐL gửi HQ** | Xem | **Ký số HĐ ĐL (`DlrSign=A`) / Ký Biên bản hủy** | **Duyệt đẩy UNC sang Bank (`PushBankDL`)** | Xác nhận nhận xe | Xem | **Duyệt/Hủy HĐBL & Deal ĐL** | Xem/Sửa nhân sự ĐL |
| **8. `BANK_OFFICER` (Cán bộ Ngân hàng Đối tác)** | **Chỉ `BankCode` của NH mình** | Không truy cập | Không truy cập | Chỉ xem HĐ gắn `BankCodeMD` của NH | **Duyệt/Từ chối `Dms40DlrCtrCancelBankMD` (`P->A/C`), Cập nhật trạng thái giải ngân `RQ_BankingTransaction`, Xác nhận ĐNGT NH** | Không truy cập | Xem hóa đơn gắn NH | Xem Deal trả góp của NH mình | Không truy cập |

### 5.2. Quy tắc Tự động hóa (Automation Rules & Background Workers)

Triển khai `IHostedService` / Cron Worker nhẹ chạy an toàn trên cả Render 512MB RAM (cấu hình lịch trong `Mst_SettingRunJob`):
1. **Job Duyệt Tự động Đơn Kế hoạch (`JOB_PLAN_ORDER_AUTO_APPROVE`):** Chạy 01:30 ngày `01, 06, 16` hàng tháng — tự động duyệt các `Ord_SalesOrderRoot` có `SOType='P'`, `SPCode='CSC'`, `SORStatus='P'` trong khung `Mng_Quota` hợp lệ; nếu vượt quota chuyển sang hàng đợi duyệt tay của `HQ_SALES_MGR`.
2. **Job Tự động Ghép VIN Hàng đêm (`JOB_AUTO_MAP_VIN`):** Chạy 02:00 hàng ngày — gom các `Car_Car` chưa có VIN và `Car_VIN` đủ CQ/Thông quan, chạy chấm điểm theo `Mst_CarAllocationByArea` + FIFO `StoreDate`, tạo batch `Auto_MapVIN` và gửi thông báo cho Đại lý chuẩn bị tiền cọc.
3. **Job Quét Cảnh báo Bảo lãnh & Quá hạn Thanh toán (`JOB_GRT_EXPIRY_AND_PENALTY`):** Chạy 06:00 hàng ngày — đánh dấu cảnh báo `DateWarning` cho các `Pmt_Guarantee` còn `≤ 5 ngày` đến hạn `DateExpired`; tự động tính và lưu bảng tính lãi phạt chậm TTC lũy kế cho các xe quá hạn cọc / hạn bảo lãnh; gửi email cảnh báo theo danh sách `Mst_EmailStaffWarning`.
4. **Job Giải phóng Khóa VIN Tạm thời (`JOB_RELEASE_EXPIRED_VIN_LOCK`):** Chạy mỗi 60 phút — tự động nhả khóa giữ VIN nếu Hợp đồng ĐL hoặc Giữ chỗ quá SLA 72 giờ không phát sinh ký duyệt hoặc đặt cọc.
5. **Job Đồng bộ Chéo Hệ thống (`JOB_OUTBOX_RETRY`):** Áp dụng Outbox Pattern (`IntegrationOutboxes`) đảm bảo khi gọi `QinvoiceLite`, `MiniAccounting`, `MiniWMS`, `MiniReconcile` bị lỗi mạng tạm thời/cold-start, hệ thống tự retry tối đa 5 lần theo exponential backoff mà không mất giao dịch.

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Hóa đơn Điện tử chuẩn Thông tư 78/2021/TT-BTC (Schema 2.1.0) & Nghị định 70/2025/NĐ-CP (sửa đổi NĐ 123/2020/NĐ-CP):**
   - Bắt buộc cấp số hóa đơn thật từ `QinvoiceLite` / CQT (bỏ hoàn toàn logic random `HTCInvoiceNo` giả).
   - Hỗ trợ đầy đủ XML `<HDon>` có chữ ký số `XAdES-BES`, thẻ `<TgTTTBChu>` (đọc số tiền thành chữ tiếng Việt chuẩn xác tuyệt đối), thông tin định danh người mua `<NMua>` (MST/CCCD theo NĐ 70/2025), và xử lý hóa đơn sai sót (`INVOICEADJ` tăng/giảm, `INVOICEREPLACE` thay thế có biên bản thỏa thuận điện tử).
   - Thời điểm xuất hóa đơn: Kiểm soát chặt quy định xuất hóa đơn **ngay tại thời điểm chuyển giao quyền sở hữu/giao xe (`DO = A2` / bàn giao)** — cảnh báo đỏ trên `BI-09` nếu xe đã xuất kho quá 24h chưa phát hành HĐĐT.
2. **Bảo vệ Dữ liệu Cá nhân theo Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân 2025:**
   - Bắt buộc **mã hóa/che giấu (Masking)** `IDCardNo` (CCCD 12 số chỉ hiện `***8901`), `PhoneNo` (`090***4567`), và địa chỉ khách hàng cuối (`Dls_DealerCustomer`, `Dlr_Contract`, `Dls_Deal`) trên màn hình danh sách & file xuất đối với user không thuộc quyền sở hữu dữ liệu.
   - Ghi nhận **Audit Trail bất biến (`Sys_AuditLog`)** mọi thao tác xem chi tiết CCCD, đổi giá xe, sửa `AccountingRecordNo`, hủy `DlrCtrCancelBankMD`, hủy HĐĐT.
3. **Tuân thủ Thuế GTGT, Lệ phí Trước bạ & Định danh Biển số (Thông tư 24/2023/TT-BCA & cập nhật 2025–2026):**
   - Kiểm soát tính thuế GTGT đúng theo chính sách giảm thuế hiện hành từng giai đoạn (8% hoặc 10% theo nghị quyết Quốc hội) thông qua tham số hóa ngày hiệu lực trên `Mst_SysConfigInvoice` & `VatHtcInvoiceDetail.HTCVAT` (tránh gán cứng `10m` trong code!).
   - Bắt buộc kiểm tra đủ hồ sơ nguồn gốc (`CQStartDate` / `CustomsClearanceDate` / `TaxPaymentDate` + Số khung/Số máy khớp 100%) trước khi cho phép `Car_DocReqList` chuyển `F` để đại lý và khách hàng làm thủ tục nộp thuế trước bạ & bấm biển số định danh.
4. **An toàn Vận hành Hạ tầng Render Free 512MB RAM & Thương hiệu Sạch:**
   - **Thay thế `QuestPDF` bằng `PdfSharpCore` (`0 MB` native SkiaSharp)** trong `MiniDMS.Web.csproj` và `ApiExportPdfController.cs`, giữ nguyên `DejaVu Sans` (`libfontconfig1`, `fonts-dejavu-core`) để 0% nguy cơ OOM khi xuất PDF liên tiếp.
   - **Không tồn tại bất kỳ chuỗi thương hiệu cũ/nội bộ nào** trên UI, tiêu đề trình duyệt, file Excel/PDF/XML xuất ra; không trả về stacktrace hay mật khẩu (kể cả `Sys_User.UserPassword`) qua API.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / 2 / 3 CHO BUILDERS)

### 6.1. Thay đổi Lược đồ Cơ sở dữ liệu (DB Schema Delta)

1. **Hợp nhất Danh tính & Phân quyền:**
   - Thêm cột `SysUserCode` (nullable, unique index) và `DealerCode`, `BankCode`, `FlagHQ`, `FlagDirect`, `BizUserType` vào bảng `AspNetUsers` (`ApplicationUser`), đồng bộ 1-1 với `SysUsers`.
   - Bổ sung cột quyền chi tiết vào `SysAccesses`: `CanView`, `CanCreate`, `CanEdit`, `CanDelete`, `CanApprove1`, `CanApprove2`, `CanExport`.
2. **Hạn mức Ngân hàng, Khoá Giữ chỗ VIN & Outbox Tích hợp:**
   - Bổ sung vào `MstBankDealers`: `CreditLimit` (`decimal(18,2)`), `UtilizedAmount` (`decimal(18,2)`), `OnlineApiEnabled` (`bool`), `EffectiveTo` (`DateTime?`).
   - Bổ sung vào `CarVins`: `ReservedByCarId` (`string?`), `ReservedUntil` (`DateTime?`) để chống tranh chấp ghép VIN đồng thời (Concurrency Lock).
   - Thêm bảng mới `IntegrationOutboxes` (`Id`, `OrgId`, `TargetSystem`, `AggregateType`, `AggregateKey`, `PayloadJson`, `Status`, `RetryCount`, `LastError`, `CreatedAt`, `ProcessedAt`) và `SysAuditLogs` (`Id`, `OrgId`, `ActorUser`, `ActorRole`, `EntityName`, `EntityKey`, `Action`, `BeforeJson`, `AfterJson`, `IpAddress`, `CreatedAt`).
   - Thêm cột vào `VatHtcInvoices` & `VatTcgInvoices`: `SignedXmlContent` (`text`), `QinvoiceId` (`Guid?`), `CqtAuthorityCode` (`string?`), `AmountInWordsVN` (`string?`).

### 6.2. Lộ trình Triển khai Kỹ thuật theo 3 Wave

#### WAVE 1: Khóa Bảo mật, Dọn sạch Kiến trúc 100% React SPA & Chống OOM (Ưu tiên Tuyệt đối)
- **Mục tiêu:** Đóng toàn bộ lỗ hổng RBAC, gỡ bỏ 100% HTML/Razor dư thừa, chuyển sang `PdfSharpCore` và chuẩn hóa Export Excel/PDF toàn trang.
- **Công việc cụ thể:**
  1. **Thay `QuestPDF` → `PdfSharpCore`:** Gỡ package `QuestPDF` khỏi `MiniDMS.Web.csproj`, viết lại `ApiExportPdfController.cs` bằng `PdfSharpCore` + `DejaVu Sans` (`libfontconfig1`, `fonts-dejavu-core`) cho cả `dms-summary.pdf`, `table.pdf`, và `report.pdf`.
  2. **Hợp nhất Auth + RBAC 2 lớp:**
     - Tạo `PermissionAuthorizationFilter` / `IDmsAccessService` đọc claim từ `ApplicationUser` + `Sys_Group` + `Sys_Access`, gắn policy cụ thể lên **29/29 `Api*Controller`** (ví dụ `[DmsAuthorize("ORD_SOR", DmsAction.Approve1)]`).
     - Tạo `IDataScopeFilter` áp dụng bắt buộc cho mọi truy vấn (`OrdSalesOrderRoot`, `CtDealerContract`, `CarCar`, `CarDeliveryOrder`, `PmtGuarantee`, `PmtPayment`, `DlsDeal`, `VatHtcInvoice`, `Reports`): nếu `!currentUser.FlagHQ`, ép điều kiện `x.DealerCode == currentUser.DealerCode` (hoặc `BankCode` cho user Ngân hàng).
  3. **Dọn sạch Legacy UI (100% React SPA):**
     - Xóa toàn bộ **928 `.cshtml`**, **125 MVC Controllers** thừa (chỉ giữ JSON Auth endpoints `/api/v1/auth/*` + chuyển trang Login/Register sang React), xóa **3 file `.html`** trong `wwwroot/screens/`, gỡ link `/Legacy` trong `App.jsx`, và xóa `wwwroot/assets/index-*` cũ trước khi build.
  4. **Nâng cấp `GenericModulePage.jsx`, `ReportsHubPage.jsx` & 6 trang Nghiệp vụ chính:**
     - Gỡ giới hạn `slice(0, 8)` và `slice(0, 14)` / `rows.slice(0, 100)`; thêm chọn kích thước trang **`15 / 25 / 50`** trên tất cả màn hình (`Pager`).
     - Bổ sung nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên toolbar của `SalesOrdersPage`, `DealerContractsPage`, `VehiclesPage`, `DeliveryOrdersPage`, `DealsPage`, `PaymentsFinancePage`, `SystemMasterMultiLinePage`, `GenericModulePage`, `ReportsHubPage` (gọi `/api/v1/export/table.xlsx` & `table.pdf` hoặc endpoint export backend).
     - Khắc phục 7 module `fields: []` và bổ sung đủ 25 entity Master/Detail còn thiếu vào `CATALOG_REGISTRY`; chỉnh sửa `REPORTS_CATALOG` đúng 99 báo cáo không trùng lặp và đủ `filters`.

#### WAVE 2: Đóng kín Luồng Nghiệp vụ Liên bảng, Hủy NH 3 bên & Seed Master Đầy đủ
- **Mục tiêu:** Biến các service rời rạc thành chuỗi quy trình tự động khép kín từ SOR đến Deal và VAT; nạp đầy đủ dữ liệu cho toàn bộ Master Data.
- **Công việc cụ thể:**
  1. **Nối chuỗi Orchestration Backend:**
     - `OrdSalesOrderRootService.Approve1HQ/Approve2HQ/FinishHQ`: Kiểm tra `Mng_Quota` + `Mst_AmplitudeApprOrd` + `Mst_DealerInventoryThreshold`; tự động tra giá `Mst_CarPrice` + `Mst_PaymentTerm`; sinh hàng loạt `Car_Car` khi đạt `A2/F`.
     - `AutoMapVinService.RunStepAsync`: Nâng cấp thuật toán ghép theo điểm ưu tiên (`Mst_CarAllocationByArea`, `St_MinInvBalance`, FIFO `StoreDate`) + khóa TTL `ReservedUntil`.
     - `PmtGuaranteeService.CreateDL/ApproveHQ`: Kiểm tra trần hạn mức `Mst_BankDealer.CreditLimit` trước khi duyệt; tự động đồng bộ `AvailableLimit`.
     - `DlrCtrCancelBankMDService`: Bổ sung `BankApproveAsync` (`P → A`) và `BankRejectCancelAsync` (`P → C/R`) tách bạch với `FinishHQAsync` (`A → F` mới được set `CtDealerContract.BankCodeMD = null`).
     - `CarDeliveryOrderService.Approve2ConfirmHQ`: Tự động sinh `Sto_StorageTransaction`, cập nhật `Car_VIN.StorageCodeCurrent` & tạo yêu cầu vận chuyển `Sto_TranspReq`.
     - `DlsDealService.CreateDL/CreateHQ/Approve`: Kiểm tra chặt `DLS_DealerCustomer` (đủ CCCD/Ngày sinh & đúng `DealerCode`), đồng bộ `Car_Car.SellStatus = 'F'`, cập nhật `Dlr_ContractDtl.QtyDelivery`, tính `WarrantyExpiresDate` từ `Mst_WarrantyExpires`.
  2. **Mở rộng `SystemMasterMultiLinePage` & Seeding 100% Master:**
     - Hỗ trợ Edit (Sửa) & Xem chi tiết đa dòng cho `Mst_PaymentTerm`, `Mst_TranspFee`, `Sys_Group`, `Mst_ATMVNewSpec`, `Mst_DOATCondition`, `St_MinInvBalance`.
     - Bổ sung `DbSeeder.MasterFull.cs` để seed dữ liệu chuẩn thực tế (có kiểm tra idempotent) cho **118 bảng Master/System còn trống**, bảo đảm không màn hình nào rỗng.

#### WAVE 3: Liên thông Hệ sinh thái, Background Jobs & Bộ 10 Báo cáo BI Quản trị
- **Mục tiêu:** Tích hợp live `QinvoiceLite`/`MiniAccounting`/`MiniWMS`/`MiniReconcile`, bật Scheduler tự động hóa và triển khai 10 báo cáo BI chuyên sâu.
- **Công việc cụ thể:**
  1. **Đấu nối 4 Client Cross-App + Outbox Pattern:**
     - `VatHtcInvoiceService.IssueHQAsync` & `VatTcgInvoiceService` gọi thật `IQinvoiceClient` tạo/ký số XAdES-BES/nhận `HTCInvoiceNo` & `CqtAuthorityCode`, sinh XML chuẩn TT78 2.1.0 + `<TgTTTBChu>`, hỗ trợ modal xem XML & kiểm định 12 tiêu chí trên `PaymentsFinancePage`.
     - `PmtPaymentService.ConfirmHQAsync` & `CarDeliveryOrderService.Approve2ConfirmHQ` đẩy sự kiện qua `IntegrationOutboxes` tới `IMiniAccountingClient`, `IWmsClient`, `IReconcileClient`.
     - Bổ sung Webhook / API Callback cho Ngân hàng (`POST /api/v1/banking/webhook`) cập nhật `RQ_BankingTransaction` và gạch nợ tự động.
  2. **Triển khai 5 Background Jobs (`HostedService`):**
     - `PlanOrderAutoApproveWorker`, `AutoMapVinNightlyWorker`, `GuaranteeExpiryAndPenaltyWorker`, `VinReservationCleanupWorker`, `IntegrationOutboxWorker` đọc cấu hình từ `Mst_SettingRunJob`.
  3. **Triển khai 10 Báo cáo BI (`BI-01` .. `BI-10`):**
     - Tạo `ApiBiAnalyticsController.cs` + `BiAnalyticsService.cs` phục vụ 10 báo cáo P&L theo VIN, Tuổi tồn kho, Rủi ro Hạn mức Ngân hàng, Phạt TTC, Phễu Showroom, SLA Bottleneck và Bảng kê Thuế GTGT; hiển thị biểu đồ SVG tương tác + Drill-down trên `DashboardPage` và `ReportsHubPage`.

### 6.3. Danh sách API Endpoints Mới / Nâng cấp Chính (Tóm tắt)

| Nhóm API | Method & Route Mới / Nâng cấp | Vai trò & Mục đích |
|---|---|---|
| **Auth & RBAC** | `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `PUT /api/v1/sys-groups/{code}/permissions` | Đăng nhập trả Cookie/Claims hợp nhất `ApplicationUser` + `Sys_User` + danh sách `ObjectCode` & `DealerCode`/`BankCode`. |
| **Order & AutoMapVIN** | `POST /api/v1/sales-orders/{sorCode}/check-quota`, `POST /api/v1/auto-mapvin/simulate`, `POST /api/v1/auto-mapvin/commit` | Kiểm tra Quota/Biên độ trước duyệt; chạy mô phỏng (dry-run) trước khi chốt ghép VIN FIFO có TTL. |
| **Hủy NH BL 3 bên** | `POST /api/v1/dlr-ctr-cancel-bank-mds/{no}/bank-approve`, `POST .../bank-reject` | Khôi phục bước Ngân hàng xác nhận `P → A/R` trước khi HTC chốt `F`. |
| **HĐĐT TT78 & Ngân hàng** | `GET /api/v1/vat-htc-invoices/{code}/xml`, `POST .../validate-tt78`, `POST /api/v1/banking/webhook` | Xem/tải XML chuẩn TT78 2.1.0 (`<TgTTTBChu>`), kiểm định 12 tiêu chí và nhận callback giải ngân ngân hàng. |
| **BI & Xuất file** | `GET /api/v1/bi/{biCode}`, `GET /api/v1/bi/{biCode}/export.xlsx`, `GET /api/v1/bi/{biCode}/export.pdf` | 10 API báo cáo BI đa chiều + Xuất Excel/PDF (`PdfSharpCore`) đồng nhất. |
| **Audit & Jobs** | `GET /api/v1/audit-logs`, `POST /api/v1/jobs/{jobCode}/trigger` | Tra cứu nhật ký thay đổi dữ liệu nhạy cảm & kích hoạt chạy tay các Job tự động. |
