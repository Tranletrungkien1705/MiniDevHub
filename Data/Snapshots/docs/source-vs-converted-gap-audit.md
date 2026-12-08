# BÁO CÁO KIỂM TOÁN ĐỐI CHIẾU SOURCE NGUỒN VS SOURCE ĐÃ CONVERT (6 CHIỀU)

> **Phạm vi kiểm toán (Read-Only):** Quét trực tiếp toàn bộ đĩa cứng tại `D:\LegacySource\` (loại trừ `_labs`) đối chiếu với toàn bộ 36 ứng dụng trong `D:\VinaCore\_labs\` và đối chiếu chéo với kho số liệu `D:\VinaCore\_labs\_audit\*.tsv`.  
> **Dữ liệu máy xuất kèm:** [source_vs_converted_gap.json](file:///C:/Users/PC/.gemini/antigravity-cli/brain/61b67d71-820d-4929-88d5-3ae24c14c812/scratch/source_vs_converted_gap.json)

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

| Chỉ số tổng hợp | Source nguồn (`D:\LegacySource\*`) | Hệ thống đã convert (`_labs\*`) | Ghi chú thực trạng |
|---|---|---|---|
| **Thư mục / Ứng dụng** | **16** thư mục cấp 1 (14 hệ thống phần mềm + `18.Dev` tài liệu + `project intern in Long Quang`) | **36** web app .NET 8 + **1** `cloudflare-edge-kit` | Thêm 5 dự án ở `D:\LegacyPublic\` (`2023.8A.SkyCS` của `MiniCSKH` + 4 dự án Veloca/HCC chưa map) |
| **Màn hình UI distinct** | **2.020** trên đĩa *(2.216 theo `_audit/NGUON_MANHINH.tsv` gồm 176 màn `2023.8A.SkyCS`)* | **36/36 Pure React SPA** (`0` `.html`, `0` `.cshtml`, `0` `<iframe>`) | Độ phủ tên màn hình ~**98%–99%** qua Pages + Data Catalogs (`screensCatalog`, `catalogRegistry`, `screensManifest`...) |
| **Controllers & Actions** | **2.373** Controllers / **13.373** Actions + **10.462** `[WebMethod]` (gồm bản trùng giữa các release) | **15.517** endpoints (**8.259** Controller actions + **7.258** Minimal API routes) | Phần còn thiếu tập trung ở **API phụ/tích hợp/đồng bộ** tại `MiniTrace`, `MiniStamp`, `MiniWMS`, `MiniLoyalty`, `MiniTVAN`, `MiniGate` |
| **Database & Entities** | **1.891** bảng `CREATE TABLE` (cộng theo từng dự án trong `*.sql`) · **0** `CREATE PROC` · **8** SQL scalar functions | **2.850** EF Core `DbSet<T>` | Legacy viết T-SQL tham số hóa trong tầng C# `Biz` (`EzDAL`), không dùng Stored Procedure |
| **Mẫu in / Báo cáo** | **284** Crystal `.rpt` (`2010.HTC` 92 + `2021.1.TCMotor` 192) + mẫu `.docx`/`.xlsx`/`.xls` ở các dự án web | **284/284** `.rpt` đã vào `MiniHTC` (`LegacyRptCatalog.cs`) + **18** app `PdfSharpCore` / **18** app `QuestPDF` | **Thiếu** các mẫu `.docx`/`.xlsx` đặc thù của `2018.5.TVAN`, `2023.3.DMS.Sales`, `2020.6.QContract`, `2019.6.InBrandCloud`, `2022.7.Loyalty` + `255` tên file `.xls` code ref ở HTC/TCMotor |
| **Trạng thái Git 14 Builder** | Read-only sạch | **13/14** repo đã commit sạch (`dirty=0`) · **1/14** đang sửa dở (`MiniHTC` 1.635 file) | `MiniContract` vừa commit sạch `8553536` xóa toàn bộ `Views/*.cshtml` và `wwwroot/screens/*.html` |

---

## CHIỀU 1 — KIỂM KÊ TOÀN BỘ THƯ MỤC NGUỒN (`D:\LegacySource\*`)

> **Phát hiện quan trọng ngoài cây chính:** Thư mục nguồn `2023.8A.SkyCS` (ánh xạ sang `MiniCSKH`) **không còn nằm trong `D:\LegacySource\`**. Bản tại `D:\LegacyPublic\LegacySource\2023.8A.SkyCS` hiện chỉ chứa `.svn` + thư viện `12.Dev.Common/05.Refs/Libs` (không còn mã nguồn `.cshtml`/`Controller.cs` trên đĩa); số liệu đối chiếu gốc của `2023.8A.SkyCS` lấy từ `_audit/NGUON_MANHINH.tsv` (`176` màn) và `_audit/NGUON_APICTRL.tsv` (`199` ctrl / `1.017` actions).

| # | Thư mục nguồn | App đích trong `_labs/` | Màn distinct | Ctrl / Act | `[WebMethod]` | `.sql` / Bảng | Trạng thái ánh xạ & Phần còn trống chính |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | `2010.HTC` | `MiniHTC` *(+ chia miền sang `MiniService`, `MiniDMS`, `MiniVehicle`, `MiniParts`, `MiniContract`)* | 627 | 7 / 30 | 3.623 | 6.482 / 444 | **Đã port chính** (624/627 màn, 92/92 `.rpt`). **Thiếu:** submodule `Dev/DealerLocator` (Cloudflare Worker), phần lớn `255` tên file `.xls` code ref, `WS_METHOD_THAT_SU_THIEU` |
| 2 | `2021.1.TCMotor` | `MiniHTC` *(+ `MiniService`, `MiniDMS`, `MiniVehicle`, `MiniParts`, `MiniBooking`, `MiniInsurance`)* | 691 | 10 / 93 | 3.612 | 3.623 / 80 | **Đang refactor dở (`dirty=1.635`)**. 689/691 màn + 192/192 `.rpt` đã có. **Thiếu:** `FrmHTCSearchWarrantyRegistrationDate`, 114/10.892 cặp cột `PARITY_COT`, WebMethods Service/Tablet |
| 3 | `2017.A.iNOS.InBrand` | `MiniTrace` | 41 | 250 / 1.033 | 0 | 275 / 162 | **UI đủ (41/41), thiếu nặng Backend/Submodule:** thiếu `bizSupplier.web`, `ApprInvBal.Console`; `186/250` controller chưa map trực tiếp (`MiniTrace` chỉ có 3 ctrl / 147 endpoint) |
| 4 | `2018.5.TVAN` | `MiniTVAN`, `MiniSign` | 120 | 181 / 1.107 | 0 | 1.077 / 81 | **UI 116/120**, 366 endpoint. **Thiếu:** 4 mẫu `.docx` TT78/TT32 (`MauBienBanDieuChinhHoaDon.docx`...), subproduct `ToolGenNetWork` (14 ctrl/51 act), phần lớn `SignGate` (54/70 ctrl) & 17 ctrl TVAN |
| 5 | `2019.3.HTC.TV.MobileApp` | `MiniMobile` | 1 | 9 / 24 | 0 | 63 / 6 | **Gần như hoàn chỉnh:** 7/7 controller thật (24/24 action, gồm `HTCReportController` 14/14) đã vào `MiniMobile` (87 endpoint, 10 React pages) |
| 6 | `2019.4.ProductCenter` | `MiniPIM` | 25 | 59 / 238 | 0 | 31 / 16 | **UI đủ 25/25** (trong `ScreensCatalogPage.jsx`), 12 React pages, 123 endpoint (hợp nhất từ 59 controller gốc) |
| 7 | `2019.6.InBrandCloud` | `MiniStamp`, `MiniOrigin` | 210 | 358 / 1.891 | 0 | 1.971 / 470 | **UI 209/210**, 815 endpoint. **Thiếu:** `PrinterMng` (app desktop in tem Honeywell), `ToolSupportEtem` (13 ctrl/31 act), `JobSync` (Blockchain/ES), `InBrandApp` (1.081 file), `QDSuDungHDDT.docx`, 121 ctrl chính |
| 8 | `2019.9.MobileGate` | `MiniGate` | 2 | 112 / 1.081 | 0 | 234 / 75 | **85/112 controllers** (776 endpoint, 268 DbSet). **Thiếu:** 27 ctrl (`NotifyNotify` tách sang `MiniNotify`, `MstSpec`, `PrdProductID`, `MstModel`...) |
| 9 | `2020.3.Skycic.Inventory` | `MiniWMS` | 185 | 230 / 1.518 | 0 | 356 / 83 | **UI 181/185** (571 endpoint). **Thiếu:** cấu hình mẫu in `InvF_TempPrint`, 91/230 controllers (`InvoiceInvoice` sang TVAN/Qinvoice, `ReportServer`, `MasterServer`, `SysModules`...) |
| 10 | `2020.6.QContract` | `MiniContract`, `MiniSign` | 109 | 199 / 903 | 0 | 174 / 67 | **UI 107/109** (2 file không khớp là bản `- Copy`). **Đã commit sạch Pure React (`8553536`)**. **Thiếu:** desktop USB Token `idn.ESign.Application`, `ToolGenNetWork`, 2 file `.docx` mẫu HĐDV |
| 11 | `2022.7.Loyalty` | `MiniLoyalty` | 3 | 234 / 1.031 | 0 | 436 / 193 | **UI 3/3**, **183/234 controllers** (437 endpoint, 122 DbSet). **Thiếu:** 51 ctrl (`MasterServer`, `MstGovTaxID`, `ReportServer`, `SysModules`...) và `BaoCaoPhanBoDiem.xlsx` |
| 12 | `2023.3.DMS.Sales` | `MiniDMS` *(+ `MiniSales`, `MiniShowroom`, `MiniAccounting`, `MiniReconcile`, `MiniGeo`)* | 4 | 320 / 2.435 | 0 | 90 / 70 | **297/320 controllers** (1.785 endpoint, 295 DbSet). **Thiếu:** 2 module tích hợp `API.BI.FIS` & `API.ThiOnline`, 66 file nghiệp vụ/mẫu in (`MauInHeThong.xlsx`, Thỏa thuận hủy PLHĐ `.docx`...), 14 report `.xls` code ref |
| 13 | `2023.B.EQR` | `QinvoiceLite` | 1 | 228 / 820 | 0 | 233 / 125 | **218/228 controllers** (1.971 endpoint, 290 DbSet). **Thiếu:** cụm 7 ctrl đánh giá người dùng `RptSvND*`, `PackBlockSamePrd`, subproduct `ToolSupportEtem` (123 ctrl/418 act), 1 file `.xlsx` ref |
| 14 | `2023.H.CarServices` | `MiniService` | 1 | 176 / 1.169 | 0 | 40 / 15 | **175/176 controllers** (1.143 endpoint, 141 DbSet). Chỉ thiếu 1 ctrl `SerInvStockBalanceController` (2 act) + WebMethods ASMX từ TCMotor |
| 15 | `18.Dev` | *(Không map)* | 0 | 0 / 0 | 0 | 18 / 0 | **Không phải app nguồn:** tài liệu bàn giao nội bộ (`KhangTH`, `KienTLT`) và prototype `DemoRFID.rar` |
| 16 | `project intern in Long Quang` | *(Không map)* | 0 | 0 / 0 | 3.227 | 3 / 4 | **Không phải sản phẩm:** bài tập thực tập (`2014.Demo.Lab`, `WMS.Training`, `HelloWorld`) |

### Các app tách miền / mới trong `_labs/` và Dự án ngoài `D:\LegacySource\`
- **22 app tách miền hoặc app mới độc lập trong `_labs/`** (chạy 100% Pure React SPA, chia sẻ nghiệp vụ bổ trợ): `DropshipOpsVN`, `MacroFlowAtlas`, `PersonalOpsHub`, `MiniSSO`, `MiniRBAC`, `MiniAccounting`, `MiniBooking`, `MiniForm`, `MiniGeo`, `MiniHR`, `MiniInsurance`, `MiniNotify`, `MiniOrigin`, `MiniParts`, `MiniPay`, `MiniPricing`, `MiniPromo`, `MiniReconcile`, `MiniSales`, `MiniShowroom`, `MiniSign`, `MiniVehicle`.
- **4 dự án tại `D:\LegacyPublic\` chưa có app đích nào trong `_labs/`:**
  1. `D:\LegacyPublic\LegacySource\2020.7.Skycic.Veloca`
  2. `D:\LegacyPublic\LegacySource\2022.A.Veloca.iDealer`
  3. `D:\LegacyPublic\idN.2023\2023.F.VelocaPortal`
  4. `D:\LegacyPublic\idN.2025\2025.1.HCC`

---

## CHIỀU 2 — ĐỐI CHIẾU MÀN HÌNH (SCREENS / WINFORMS / VIEWS — REACT SPA AWARE)

### Tình trạng kiến trúc UI của 36 app `_labs/` (cập nhật trực tiếp trên đĩa)
- **36/36 ứng dụng** đã đạt **100% Pure React SPA**: `0` file `.html` giao diện tĩnh ngoài `wwwroot/index.html`, `0` file `.cshtml` UI (không tính partial), `0` thẻ `<iframe>`, `0` app bật `MapControllerRoute` Razor View.
- **Trạng thái Git của 14 repo có builder đang chạy:**
  - **13/14 đã commit sạch (`dirty=0`):** `MiniSSO`, `MiniLoyalty`, `MiniPIM`, `MiniCSKH`, `MiniWMS`, `MiniStamp`, `MiniContract` (commit `8553536` vừa hoàn tất xóa `Views/*.cshtml` & `wwwroot/screens/*.html`), `MiniTVAN`, `MiniTrace`, `MiniService`, `MiniGate`, `MiniMobile`, `MiniAccounting`.
  - **1/14 đang có thay đổi dở dang chưa commit trên đĩa:**
    - `MiniHTC`: **`1.635` file dirty** (đã chuyển sang 11 React pages + `screensCatalog.js` 1.724 mục + `parity-meta.json` 649 mục + `legacy-schemas.json` 952 mục, đã xóa `.html` nhưng chưa commit).

### Độ phủ màn hình nguồn theo từng dự án
| Dự án nguồn | App đích | Màn nguồn distinct | Pages React (`.jsx`) | Data Catalog / Metadata đích | Màn nguồn chưa khớp hoặc lỗi ngoại lệ |
|---|---|---:|---:|---|---|
| `2010.HTC` | `MiniHTC` | 627 | 11 | `screensCatalog.js` (1.724), `parity-meta.json` (649), `legacy-schemas.json` (952) | **624/627** khớp; 3 mục chưa khớp (`Error`, `UserControl1` không phải màn nghiệp vụ; `FrmUpdateGrtDate` có trong text app) |
| `2021.1.TCMotor` | `MiniHTC` | 691 | *(chung)* | *(chung `MiniHTC`)* | **689/691** khớp; **thiếu thật 1 màn WinForm:** `FrmHTCSearchWarrantyRegistrationDate` (+ `Error`) |
| `2019.6.InBrandCloud` | `MiniStamp` | 210 | 13 | `screensCatalog213.js` (213), `catalogRegistry.js` | **209/210** khớp (4 mục trong 213 là plugin `CKFinder`) |
| `2020.3.Skycic.Inventory` | `MiniWMS` | 185 | 11 | `screensCatalog185.js` (185), `catalogRegistry.js` | **181/185** khớp; **thiếu cấu hình mẫu in `InvF_TempPrint`** (4 mục `connector/popup/popups/standalone.aspx` là `CKFinder`) |
| `2018.5.TVAN` | `MiniTVAN` | 120 | 15 | `screensManifest.js` (124), `catalogRegistry.js` | **116/120** khớp qua `screensManifest.js` + trang React (`AddCustomerNNT`, `BindData_InvoiceGTH`, `MauDong_NVAT_Tbody`, `ShowModalLogTruyenNhan` đã có dấu vết trong app; 4 mục `CKFinder` bị gộp vào 124) |
| `2020.6.QContract` | `MiniContract` | 109 | 18 | `screens110.js` (110), `catalogRegistry.js` | **107/109** khớp (2 file không khớp là bản sao lưu `Sign - Copy` & `Update - Copy`; 4 mục `CKFinder` gộp vào 110) |
| `2017.A.iNOS.InBrand` | `MiniTrace` | 41 | 9 | Render qua 9 trang React | **41/41** tên màn có mặt trong `MiniTrace` (nhưng thiếu 2 sub-project `bizSupplier.web` & `ApprInvBal.Console`) |
| `2019.4.ProductCenter` | `MiniPIM` | 25 | 12 | `ScreensCatalogPage.jsx` (`SCREEN_GROUPS`) | **25/25** khớp đầy đủ trong `ScreensCatalogPage.jsx` |
| `2023.8A.SkyCS` *(TSV)* | `MiniCSKH` | *(176 TSV)* | 11 | `catalogRegistry.js` (210), `reportsCatalog.js` (34) | Không có file view gốc trên đĩa hiện tại để kiểm lại từng màn; TSV cũ và `catalogRegistry.js` 210 mục đã phủ diện rộng |
| Các app API-thuần (`DMS`, `Loyalty`, `Gate`, `EQR`, `Service`, `Mobile`) | 6 app | 1–4 view gốc | 6–15 | `catalogRegistry.js` (DMS 189, Service 110, Loyalty 61), `eqrCatalog.js` (209) | Các dự án này trọng tâm là API Controllers (đối chiếu ở Chiều 3) |

> **Lưu ý về chất lượng chuyển đổi catalog (Data-Driven vs Form chuyên biệt):** Các catalog `screensManifest.js` (`MiniTVAN`, 124 mục → 29 React routes), `screens110.js` (`MiniContract`, 110 mục → 34 React routes), `screensCatalog185.js` (`MiniWMS`, 185 mục → 38 React routes) và `screensCatalog213.js` (`MiniStamp`, 213 mục → 1 launcher page) đang **ghép nhiều màn hình nguồn vào cùng một route/launcher dùng chung**, thay vì mỗi màn có schema cột riêng như `parity-meta.json` của `MiniHTC`. Ngoài ra cả 4 catalog này đều đếm nhầm 1–4 file `CKFinder` bên thứ ba vào mẫu số.

---

## CHIỀU 3 — BACKEND CONTROLLERS, ACTIONS, WEBSERVICES & SQL LOGIC

### Bức tranh tổng thể API
- **Không có Stored Procedure (`CREATE PROC` = 0):** Kiểm tra trực tiếp `15.106` file `.sql` trên toàn cây (gồm cả file mã hóa UTF-16LE) ghi nhận **`0` `CREATE PROC`** và chỉ **`8` hàm scalar SQL** (`f_DiscountRate_Get_01`, `f_MyDTime_Get`, `f_MyDate_Get`, `f_WorkingDate_Get_01` ở `2010.HTC` và `2021.1.TCMotor`). Toàn bộ logic DB legacy nằm trong câu T-SQL tham số hóa ở tầng C# `Biz` (`EzDAL.ExecQuery`) và các script `SqlTemp/*.sql` (như `Auto_MapVIN_ProcessX_*`, `Auto_EstimateDeliveyPlan_ProcessX_*`, `Rpt_KPI.sql`). *(Số "950 Stored Procedure" trong tài liệu kiến trúc cũ là nhầm với tên bảng/proxy `SP_SharePart` = Share Part).*
- **Độ phủ Controllers theo dự án nguồn:**
  - `2023.H.CarServices -> MiniService`: **175/176** controller (**99,4%**, 1.143 endpoint) — chỉ thiếu `SerInvStockBalanceController` (2 action).
  - `2019.3.HTC.TV.MobileApp -> MiniMobile`: **7/7** controller nghiệp vụ (**100%**, 24/24 action).
  - `2023.B.EQR -> QinvoiceLite`: **218/228** controller (**95,6%**, 1.971 endpoint) — thiếu 10 ctrl: cụm đánh giá người dùng `RptSvND*` (`RptSvNDRatingTimes`, `RptSvNDMstLoyaltyProgram`, `RptSvNDProductRating`...), `PackBlockSamePrdController` (7 act) và subproduct `ToolSupportEtem` (`123` ctrl / `418` act).
  - `2023.3.DMS.Sales -> MiniDMS`: **297/320** controller (**92,8%**, 1.785 endpoint) — thiếu `CarVINController` (60 act — tách phần sang `MiniVehicle`?), `MstSalesManController` (23 act), `SysUserController`, `SysGroupController` và 2 cụm tích hợp `API.BI.FIS` + `API.ThiOnline`.
  - `2019.9.MobileGate -> MiniGate`: **85/112** controller (**75,9%**, 776 endpoint) — 27 ctrl thiếu (`NotifyNotify` 12 act sang `MiniNotify`, `MstSpec`, `PrdProductID`, `MstModel`, `MstSpecPrice`...).
  - `2022.7.Loyalty -> MiniLoyalty`: **183/234** controller (**78,2%**, 437 endpoint) — thiếu 51 ctrl hạ tầng/danh mục (`MasterServer`, `MstGovTaxID`, `ReportServer`, `SysModules`, `MstNNTType`, `MstInventoryBlock`...).
  - `2020.3.Skycic.Inventory -> MiniWMS`: **139/230** controller (**60,4%**, 571 endpoint) — thiếu 91 ctrl (`InvoiceInvoice` 23 act đã chuyển sang `MiniTVAN`/`QinvoiceLite`, `Invoice_ImportExcel`, `InvoiceTempGroup`, `MasterServer`, `MstDealer`, `ReportServer`, `SysModules`...).
  - `2019.6.InBrandCloud -> MiniStamp`: **218/358** controller (**60,9%**, 815 endpoint) — thiếu 121 ctrl chính (`ELTSSyncManual` 20 act, `QueSync` 16, `InvInventoryDVP` 8, `InvInventoryManufacturedID` 7, `MstIssueVoucher` 7, `PackBlockSamePrd` 7...) + 19 ctrl subproduct (`GenEngine`, `ToolSupportEtem`).
  - `2018.5.TVAN -> MiniTVAN`: **110/181** controller (**60,8%**, 366 endpoint) — thiếu 17 ctrl chính (`TempInvoiceSortColumnInvoice`, `MstDynamicComma`, `MstMessageTemplate`, `MstOrgCKS`, `LogNKTN`, `OSEFYTVAN`, `MstTVANInteg`...) + 54 ctrl trong `SignGate` / `ToolGenNetWork`.
  - `2017.A.iNOS.InBrand -> MiniTrace`: **64/250** controller (**25,6%**, chỉ có 3 ctrl / 147 endpoint ở đích) — thiếu 186 ctrl (`InvInventoryVerifiedID` 39 act, `InvoiceInvoice` 23, `ELTSSyncManual` 19, `MstNNT` 18, `QueSync` 16, `OSInos` 15, `ReportServer` 15, `MapIDInBox` 12...).
- **ASMX WebMethods còn thiếu (`_audit/WS_*.tsv`):**
  - `WS_METHOD_THAT_SU_THIEU.tsv`: **3 hàm** (`Rpt_Vehicle_Service_Frequency_WH`, `Ser_ROWarrantyReport_HTCApproved_ForDealerAuto`, `SysSessionCleanSessionExpired`).
  - `WS_METHOD_KHONG_DAUVET.tsv`: **38 hàm** (`DlrPDIRequest_GetWH_FromDMSSales`, `Ser_ROStockRequisition_Create/Finish`, `Ser_ROWarrantyReport_Create_V2`, `TST_Mst_Exchange_Unit_Get`...).
  - `WS_tablet_KHONG_DAUVET.tsv`: **11 hàm** báo cáo & trạng thái RO cho Tablet (`Rpt_Ser_RO_RevenueByReportTypeForTab`, `Ser_RO_UpdateFlagPause_ForTab`...).
- **Mã lỗi nguồn (`_audit/ERRCODE_KHONG_DAUVET.tsv`):** còn **493** mã lỗi nghiệp vụ nguồn chưa thấy đối chiếu đủ trong đích.

---

## CHIỀU 4 — ĐỐI CHIẾU BẢNG, MODEL & CỘT (STUB & THIẾU CỘT)

1. **Tổng quan EF `DbSet<T>`:** 36 app đích đang có **2.850 `DbSet<T>`** (trong đó `MiniHTC` 676, `MiniCSKH` 307, `MiniDMS` 295, `QinvoiceLite` 290, `MiniGate` 268, `MiniService` 141, `MiniLoyalty` 122, `MiniWMS` 98, `MiniContract` 90, `MiniStamp` 90, `MiniTVAN` 72, `MiniTrace` 42, `MiniMobile` 30, `MiniPIM` 22). Một phần bảng `Migrate_*` / bảng backup ngày (`InvF_InventoryBalanceCard_Migrate20230331`...) ở nguồn không cần port sang EF.
2. **Độ sâu cột trên `MiniHTC` (đo trực tiếp JSON schema & `PARITY_COT.tsv`):**
   - `PARITY_COT.tsv`: còn **105/10.349** lượt cột thiếu ở `2010.HTC` và **114/10.892** ở `2021.1.TCMotor` (gồm **2 màn stub thiếu ≥50% cột**: `FrmDealerMngDlvMinutes` thiếu `31/53` cột `Sto_DlvMinutes` và `FrmQuanLyBienBanBGHS` thiếu `10/14` cột `DlvProfileMinutesDtl`).
   - `MiniHTC/wwwroot/parity/parity-meta.json` (`649` màn): `0` màn dùng khung giả 6 cột chung chung (`Code/Name/Status/...`), nhưng còn **94 màn chỉ có ≤4 cột** (156 màn ≤6 cột — một số là danh mục nhỏ thực sự như `FrmArea`, số khác là báo cáo rút gọn như `FrmBaoCaoThiPhanBaoLanh_ChoVayDaiLy_BieuDoVay` chỉ có 1 cột `BankCode`).
   - `MiniHTC/wwwroot/legacy-schemas.json` (`952` màn): còn **42 màn 0 cột** (`backorder.html`, `grt.html`, `inscontract.html`, `mst_training_update.html`...) và **63 màn 1–4 cột**.
3. **Các `catalogRegistry.js` có nhiều màn ít cột (≤4 field):**
   - `MiniDMS`: **85/189** mục chỉ có ≤4 field (trung bình 6,1 field/mục).
   - `MiniCSKH`: **58/210** mục có ≤4 field (trung bình 7,6 field/mục).
   - `QinvoiceLite` (`eqrCatalog.js`): **58/209** mục có ≤4 field (trung bình 8,6 field/mục).
   - `MiniService`: **37/110** mục chưa khai báo mảng `fields` (chỉ có `filters`) và **20/73** mục còn lại chỉ có ≤4 field.
   - `MiniLoyalty`: **14/61** mục có ≤4 field.

---

## CHIỀU 5 — TOÀN BỘ MẪU IN / BÁO CÁO / EXPORT (`.rpt`, `.rdlc`, `.repx`, `.xlsx`, `.xls`, `.docx`)

Quét toàn bộ 16 thư mục (không chỉ `2010.HTC` & `2021.1.TCMotor`): **không có file `.rdlc`, `.repx`, `.frx` nào** trên cây nguồn; toàn bộ mẫu in rơi vào **Crystal `.rpt`**, **Word `.docx`/`.doc`**, và **Excel `.xls`/`.xlsx`**.

| Dự án nguồn | Mẫu in / báo cáo phát hiện ở nguồn | Trạng thái convert sang `_labs/` | Phần CHƯA CONVERT cụ thể |
|---|---|---|---|
| `2010.HTC` + `2021.1.TCMotor` | **284** Crystal `.rpt` (92 HTC + 192 TCMotor, 227 tên unique) + **315** tên `.xls`/`.xlsx` tham chiếu trong C# | **284/284 `.rpt` ĐÃ CONVERT** trong `MiniHTC/Services/LegacyRptCatalog.cs` (`PdfSharpCore` + `ClosedXML`) | **255/315** tên mẫu `.xls` tham chiếu trong C# chưa có endpoint/tên mẫu 1:1 (VD: `BBGN_NoiGiao.xls`, `BaoCaoBLDenHanThanhToan.xls`, `Bao_cao_Pivot_back_order.xls`, `BOM_vat_tu_toi_thieu.xls`, `Bank_BankStatement.xls`...) |
| `2018.5.TVAN` | **4** file `.docx` pháp lý trong `idN.TVAN.Web/template/` + **138** export action | `MiniTVAN` xuất PDF/Excel tổng hợp & TT78 XML | **CHƯA CONVERT 4/4 `.docx`:** `MauBienBanDieuChinhHoaDon.docx`, `MauBienBanHuyHoaDon.docx`, `MauBienBanThayTheHoaDon.docx`, `QDSuDungHDDT.docx` |
| `2019.6.InBrandCloud` | **1** `.docx` trong `GenEngine/V10/idN.GenEngine.Web/template/` + **211** export action | `MiniStamp` có PDF/Excel tổng hợp | **CHƯA CONVERT:** `QDSuDungHDDT.docx` |
| `2020.6.QContract` | **2** `.docx` mẫu HĐ dịch vụ trong `Docs/TRIENKHAI/` + `Contract_Party_Templeate_*.xlsx` + **46** export action | `MiniContract` tự dựng PDF hợp đồng từ HTML/text | **CHƯA CONVERT mẫu chuẩn:** `MauHopDongDV-Qcontract.docx`, `HopDongDVQcontract.DongDo.docx` |
| `2023.3.DMS.Sales` | `MauInHeThong.xlsx`, `Thỏa thuận hủy bỏ Phụ lục hợp đồng.docx`, `Bang ke su dung von vay template_final.xls` (+ 66 file nghiệp vụ/mẫu in) + **14** `.xls` code ref + **663** export action | `MiniDMS` có `DlrMstDealerContractFormPrintService.cs`, `DmsPdfRenderer.cs`, TurboB Waves 1–6 | **CHƯA CONVERT theo mẫu gốc:** `MauInHeThong.xlsx`, `2018-06-20-Thỏa thuận hủy bỏ Phụ lục hợp đồng (Dự thảo) - (25-05-18).docx`, `Bang ke su dung von vay template_final.xls`, `Bao_cao_Pivot_HĐ_Ban_le.xls`, `Rpt_HR_SalesMan_Of_Month.xlsx`, `Thong_tin_KH_giao_xe.xls` |
| `2022.7.Loyalty` | `BaoCaoPhanBoDiem.xlsx` (`05.Refs.Biz/SqlTemp/`) + **68** export action | `MiniLoyalty` có `LoyaltyExportService.cs` (`PdfSharpCore` + `ClosedXML`) | **CHƯA CONVERT mẫu:** `BaoCaoPhanBoDiem.xlsx` |
| `2023.B.EQR` | Ref `Support.Inv_InventoryVerifiedID.MapIDNo_ProductCode.ListIDNoMinMax.xlsx` + **25** export action | `QinvoiceLite` có `EqrReportService.cs`, `Tt78TemplateRenderer.cs` | **CHƯA CONVERT:** mẫu Excel hỗ trợ map IDNo `Support.Inv_InventoryVerifiedID...xlsx` |
| `2017.A.iNOS.InBrand`, `2019.4.ProductCenter`, `2019.9.MobileGate`, `2020.3.Skycic.Inventory`, `2023.H.CarServices` | Không chứa file `.rpt`/`.rdlc`/`.repx`/`.docx` mẫu in trong code app; xuất Excel/PDF qua C# action (`68`, `8`, `13`, `210`, `369` action) | Đã có `ExportService` / `ServiceExportService` / `WmsExportService` | `MiniWMS` thiếu màn/API thiết kế mẫu in `InvF_TempPrint`; các app khác cần đối chiếu từng báo cáo đặc thù |

> **Cảnh báo kỹ thuật Render Free 512MB:** Hiện có đúng **18 app đã dùng `PdfSharpCore`** (an toàn 0 MB native) và **18 app vẫn còn tham chiếu `QuestPDF` (SkiaSharp native)**: `DropshipOpsVN`, `MacroFlowAtlas`, `MiniAccounting`, `MiniContract`, `MiniGate`, `MiniGeo`, `MiniHR`, `MiniInsurance`, `MiniMobile`, `MiniSales`, `MiniService`, `MiniShowroom`, `MiniStamp`, `MiniTVAN`, `MiniTrace`, `MiniWMS`, `PersonalOpsHub`, `QinvoiceLite`.

---

## CHIỀU 6 — DANH SÁCH HÀNH ĐỘNG ƯU TIÊN ĐỂ ĐẠT 100% THẬT (P0–P4)

### P0 — Module / Sub-product / Dự án nguồn chưa được chuyển đổi
1. **`2019.6.InBrandCloud/Dev/PrinterMng` (95 file WinForms):** App quản lý máy in tem nhiệt/Honeywell và lịch sử in (`InputOrder`, `AddError`, `ScannerHoneywell`) → *0% trên web, cần agent in cầu nối hoặc trang quản lý in tem công nghiệp trong `MiniStamp`*.
2. **`ToolSupportEtem` (`2019.6.InBrandCloud` 13 ctrl/31 act + `2023.B.EQR` 123 ctrl/418 act):** Công cụ hỗ trợ sinh/cấp mã tem & kiểm tra ID → *0 tham chiếu trong toàn bộ `_labs`*.
3. **`2019.6.InBrandCloud/Dev/JobSync` & `RedisLib.V10`:** 3 daemon đồng bộ (`JobSync_EtemNNToBlockChain`, `JobSync_EtemNNToElasticSearch`, `JobTaoSuKienXuatKho`) + `EzES`/`EzMQ` → *chưa có background job/worker tương ứng ở `MiniStamp`/`MiniTrace`*.
4. **`2019.6.InBrandCloud/Dev/InBrandApp` (1.081 file C#):** Backend mobile riêng của InBrand (`MstIssueVoucher`, `MstParam`, `Order.DL/SO/SR`) → *chưa gom đủ vào `MiniStamp`*.
5. **`ToolGenNetWork` (`2018.5.TVAN` 14 ctrl/51 act + `2020.6.QContract` 27 ctrl/93 act) & `SignGate` (`2018.5.TVAN` 70 ctrl/281 act):** Tool cấp phát network/tenant tự động và gateway `SignGate` (54/70 ctrl chưa port) → *bổ sung vào `MiniTVAN` / `MiniSign`*.
6. **`2010.HTC/Dev/DealerLocator` (Cloudflare Worker + D1):** Bản đồ định vị đại lý → *0% trong `MiniHTC` / `MiniGeo`*.
7. **`2017.A.iNOS.InBrand/Dev/idn.iNOS.InBrand.V10.bizSupplier.web` & `ApprInvBal.Console`:** Cổng nhà cung cấp và job duyệt tồn kho → *chưa có trong `MiniTrace`*.
8. **`2023.3.DMS.Sales` tích hợp `API.BI.FIS` & `API.ThiOnline`:** 2 cụm API tích hợp BI FIS (4 spec Excel) và Thi Online nhân sự CSKH → *chưa có trong `MiniDMS`*.
9. **Desktop USB Token Signer (`idn.ESign.Application` ở `2020.6.QContract` & `idN.TVAN.WinForm.ESign`):** Ký số phần cứng USB Token PKCS#11 phía client (hiện web mới ký RSA server-side).
10. **4 dự án nằm ngoài cây tại `D:\LegacyPublic\`:** `2020.7.Skycic.Veloca`, `2022.A.Veloca.iDealer`, `2023.F.VelocaPortal`, `2025.1.HCC` chưa có app đích nào trong `_labs/`.

### P1 — Mẫu in / Xuất báo cáo chưa convert (ngoài 284 `.rpt` của HTC/TCMotor)
1. **`MiniTVAN`:** Port 4 mẫu biên bản & quyết định pháp lý TT78/TT32 (`MauBienBanDieuChinhHoaDon.docx`, `MauBienBanHuyHoaDon.docx`, `MauBienBanThayTheHoaDon.docx`, `QDSuDungHDDT.docx`) sang endpoint sinh `.pdf`/`.docx` thực.
2. **`MiniStamp`:** Port `QDSuDungHDDT.docx` (`GenEngine`).
3. **`MiniContract`:** Port 2 mẫu hợp đồng dịch vụ (`MauHopDongDV-Qcontract.docx`, `HopDongDVQcontract.DongDo.docx`).
4. **`MiniDMS`:** Port `MauInHeThong.xlsx`, `Thỏa thuận hủy bỏ Phụ lục hợp đồng.docx`, `Bang ke su dung von vay template_final.xls` (VietinBank) và các báo cáo Pivot/HR (`Bao_cao_Pivot_HĐ_Ban_le.xls`, `Rpt_HR_SalesMan_Of_Month.xlsx`, `Thong_tin_KH_giao_xe.xls`).
5. **`MiniHTC`:** Đối chiếu & khép kín **255/315** tên báo cáo `.xls` tham chiếu trong C# (`BBGN_NoiGiao.xls`, `BaoCaoBLDenHanThanhToan.xls`, `BOM_vat_tu_toi_thieu.xls`, `Bank_BankStatement.xls`...).
6. **`MiniLoyalty` & `QinvoiceLite`:** Port `BaoCaoPhanBoDiem.xlsx` và `Support.Inv_InventoryVerifiedID...xlsx`.
7. **Chuẩn hóa Engine PDF cho Render 512MB:** Chuyển các app lớn trong nhóm 18 app còn dùng `QuestPDF` (`MiniContract`, `MiniGate`, `MiniStamp`, `MiniTVAN`, `MiniWMS`, `MiniService`, `MiniTrace`, `QinvoiceLite`...) sang `PdfSharpCore`.

### P2 — Màn hình thiếu, màn stub & cột thiếu
1. **`MiniHTC`:** Bổ sung màn `FrmHTCSearchWarrantyRegistrationDate`; xử lý **2 màn stub `PARITY_COT.tsv`** (`FrmDealerMngDlvMinutes` thiếu 31/53 cột, `FrmQuanLyBienBanBGHS` thiếu 10/14 cột) + phần cột thiếu thực trong 219 lượt còn lại; làm giàu **42 màn 0 cột** trong `legacy-schemas.json` và **94 màn ≤4 cột** trong `parity-meta.json`.
2. **`MiniWMS`:** Bổ sung màn cấu hình mẫu in `InvF_TempPrint`.
3. **`MiniDMS`, `MiniCSKH`, `QinvoiceLite`, `MiniService`, `MiniLoyalty`:** Bổ sung đầy đủ cột nghiệp vụ cho các mục `catalogRegistry.js` / `eqrCatalog.js` đang mỏng ≤4 field (85 mục ở `MiniDMS`, 58 ở `MiniCSKH`, 58 ở `QinvoiceLite`, 37 mục chưa có `fields` ở `MiniService`).
4. **Dọn nhiễu `CKFinder` khỏi chỉ mục màn hình:** Tách 4 file plugin `CKFinder` (`connector/popup/popups/standalone.aspx`) khỏi `screensManifest.js` (`MiniTVAN`), `screens110.js` (`MiniContract`), `screensCatalog185.js` (`MiniWMS`), `screensCatalog213.js` (`MiniStamp`).

### P3 — Controller, WebService Methods & Mã lỗi nghiệp vụ còn thiếu
1. **`MiniService` / `MiniHTC`:** Hoàn thiện **3 hàm thiếu thật** (`Rpt_Vehicle_Service_Frequency_WH`, `Ser_ROWarrantyReport_HTCApproved_ForDealerAuto`, `SysSessionCleanSessionExpired`) + rà 38 hàm `WS_METHOD_KHONG_DAUVET.tsv` + 11 hàm Tablet `WS_tablet_KHONG_DAUVET.tsv` + `SerInvStockBalanceController` (`MiniService`).
2. **`MiniTrace`:** Bổ sung các nhóm API lõi từ `2017.A.iNOS.InBrand` (`InvInventoryVerifiedID`, `ELTSSyncManual`, `QueSync`, `MapIDInBox`, `ReportServer`, `MstNNT`).
3. **`MiniStamp`:** Bổ sung `ELTSSyncManual`, `QueSync`, `InvInventoryDVP`, `InvInventoryManufacturedID`, `PackBlockSamePrd`.
4. **`QinvoiceLite`:** Bổ sung cụm 7 controller đánh giá người dùng `RptSvND*` + `PackBlockSamePrd`.
5. **`MiniWMS`, `MiniLoyalty`, `MiniGate`, `MiniTVAN`:** Khép các controller nghiệp vụ chưa port (`MstOrgCKS`, `OSEFYTVAN`, `LogNKTN`, `MstTVANInteg` ở `MiniTVAN`; 51 ctrl gồm `MstGovTaxID`, `MstInventoryBlock` ở `MiniLoyalty`; `MstSpec`/`MstModel` ở `MiniGate`) và xử lý **493 mã lỗi nguồn** ở `ERRCODE_KHONG_DAUVET.tsv`.

### P4 — Chuyển đổi React SPA & Trạng thái Git In-Flight
1. **React SPA Purity:** **Đã đạt 36/36 app** trên đĩa (`0` `.html` tĩnh, `0` `.cshtml` UI, `0` `<iframe>`).
2. **Việc cần chốt ngay trên Git:** Kiểm tra build, test, Live Chrome và **commit + push sạch** 1 repo đang có thay đổi in-flight trên đĩa:
   - **`MiniHTC`** (`1.635` file dirty — `MiniContract` vừa commit xong tại `8553536`)
   - *(Cùng `labs-audit` / `_audit` hiện có `47` file dirty)*.
