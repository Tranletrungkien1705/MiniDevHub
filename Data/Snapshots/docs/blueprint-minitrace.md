# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN (ENTERPRISE BUSINESS BLUEPRINT) — MINITRACE

- **Ứng dụng mục tiêu**: `MiniTrace` (100% React SPA + .NET 8)
- **Miền nghiệp vụ (Domain)**: Truy xuất nguồn gốc chuẩn GS1 / EPCIS 2.0 đầu-cuối (End-to-End Traceability), Đóng gói đa cấp (Serial → Hộp → Thùng → Pallet SSCC) & Vận hành Thu hồi / Chống giả (Recall & Brand Protection Ops)
- **Hệ thống di sản đối chiếu**: `2017.A.iNOS.InBrand` (`Dev` V10 & `Dev20` V20 / eTemNN)
- **Ngày phân tích**: 08/12/2026
- **Điểm trưởng thành nghiệp vụ hiện tại (Business Maturity Score)**: **`4.2 / 10`**

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN CHUYÊN SÂU (AS-IS AUDIT & BRUTAL DIAGNOSIS)

### 1.1. Thống kê chính xác khối lượng mã nguồn hiện có

Qua kiểm tra trực tiếp toàn bộ mã nguồn `MiniTrace`:

| Hạng mục kỹ thuật | Số lượng thực tế | Chi tiết kiểm đếm từ mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`AppDbContext.cs`)** | **41** `DbSet<>` | **4** thực thể GS1 lõi (`Org`, `Product`, `TraceUnit`, `TraceEvent`) + **37** thực thể nghiệp vụ kho/tem/danh mục/hệ thống kế thừa từ `2017.A.iNOS.InBrand` (`MstPart`, `MstAgent`, `MstDealer`, `MstInventory`, `InvInventoryBalanceSerial`, `InvInventoryBalance`, `InvInventoryBalanceMonthDtl`, `InvInventoryTransaction`, `InvFInventoryInFG` + `Dtl` + `InstSerial`, `InvFInventoryOutFG` + `Dtl` + `InstSerial`, `InvInventorySecret`, `InvInventoryBox`, `InvInventoryCanDlc`, `InvErrMapInInventory`, `InvCanBoxReplaceLog`, `InvSerialMapHistory`, `MstPartType`, `MstPartUnit`, `MstPartMaterialType`, `MstBrand`, `MstPartWarrantyType`, `SysGroup`, `SysUser`, `SysModule`, `SysAccess`, `SysUserInGroup`, `MstProvince`, `MstDistrict`, `MstNotifyForSearch`, `NetAdvMediaFolder`, `NetAdvMediaFile`, `HomeContactInquiry`, `InvWarrantyActivationLog`). |
| **Controllers & API Endpoints** | **139** routes | **133** endpoint thuộc tính `[Http*]` trong `ApiV1Controller.cs`, `ApiV1MediaAuthController.cs`, `ExportController.cs` + **6** Minimal API routes trong `Program.cs` (`/healthz`, `/api/trace`, `/api/ext/wh-event`, `/api/orgs/register`, `/api/import/products`, `/api/import/units`). Ngoài ra còn **14** tệp Controller (chứa **19** lớp Controller tính cả 6 lớp trong `Controllers.cs`). |
| **Màn hình React SPA (`clientapp/src/`)** | **18** pages / **22** routes | **18** React page components xuất ra từ 7 tệp (`DashboardPage.jsx`, `TracePages.jsx`, `SerialPages.jsx`, `InventoryDocsPages.jsx`, `ReportsPage.jsx`, `MasterAndAdminPages.jsx`, `BrandPortalPages.jsx`), ánh xạ bởi **22** `<Route>` trong `App.jsx` chia thành 5 phân hệ Topbar (`Báo cáo & Tổng quan`, `Danh mục Master`, `Ghép Tem & Kho FG`, `QR & Kiểm định`, `Quản trị & Hệ thống`). |
| **Tồn đọng UI Legacy (Vi phạm 100% React SPA)** | **94** tệp | Còn tồn tại **53** Razor Views (`Views/**/*.cshtml`) và **41** tệp HTML tĩnh (`wwwroot/screens/*.html`). Các liên kết từ React như `Mở Cổng Công khai /Trace`, `Cổng Bảo hành NTD /pi/Scripts`, `Trang Liên hệ /Home/Contact` vẫn mở sang Razor `.cshtml` cũ. |
| **Kiểm thử tự động (`MiniTrace.Tests`)** | **47** test cases | 47 `[Fact]`/`[Theory]` trong 7 tệp test. |

### 1.2. Đánh giá điểm trưởng thành theo 6 trụ cột: **`4.2 / 10`**

| Trụ cột nghiệp vụ | Điểm | Lý do chấm điểm từ mã nguồn thực tế |
|---|---:|---|
| 1. Mô hình dữ liệu & Chuẩn GS1/EPCIS 2.0 | 4.5 / 10 | Có `41` bảng và `45+` cột trên `Inv_InventoryBalanceSerial`, nhưng dữ liệu bị "tách đôi" giữa `TraceUnit/TraceEvent` và `InvBalanceSerial`; thiếu cấp Pallet/SSCC, thiếu `Mst_GLN`, thiếu Unpack/Disaggregation và chuẩn EPCIS `BizStep/Disposition`. |
| 2. Quy trình Kho, Phê duyệt & Toàn vẹn Sổ cái | 4.0 / 10 | Có cơ chế tồn 2 lớp (`QtyTotalOK` và `QtyPlanTotal`) và `Inv_InventoryTransaction`, nhưng thiếu DB Transaction, âm thầm kẹp số âm (`Math.Max(0, ...)`), lệch trạng thái ở `CreateInvOutFG`, không hỗ trợ Hủy/Đảo phiếu đã duyệt, hardcode kho điều chuyển `"HUNGYEN"`. |
| 3. Kiểm soát Thu hồi & Cách ly chất lượng (Recall & KCS) | 3.5 / 10 | Có cờ `FlagRecall`, nhưng bị **lỗ hổng lọt hàng thu hồi khi xuất kho**, không lan truyền khóa từ Lô/Thùng xuống Serial, không có luồng 2 bước phê duyệt thu hồi, không có chiến dịch thu hồi và đối soát hàng trả lại từ đại lý. |
| 4. Bảo mật, Phân quyền RBAC & Kiểm toán (Audit) | 2.0 / 10 | Có bảng `SysGroup/SysAccess/SysUserInGroup` nhưng **0 endpoint gắn `[Authorize]`**, mật khẩu lưu plaintext, frontend hardcode `actor: 'admin'`, API `GET /api/v1/serial-balance` trả ra cả `secretNo` (mã PIN cào bí mật). |
| 5. Chống giả, Telemetry Quét & Phát hiện Lấn vùng | 3.5 / 10 | Có `CheckPIN`/`ActivePIN` nhưng `GET /api/trace` không ghi log quét, mã PIN sinh tuyến tính dễ đoán, không phát hiện quét trùng bất thường hay lệch vùng địa lý giữa Đại lý được cấp và GPS người dùng quét. |
| 6. Danh mục Master Data & Báo cáo Quản trị BI | 4.5 / 10 | `Mst_Part` và `Mst_Dealer` làm khá kỹ, nhưng 9 bảng danh mục khác chưa có CRUD React, thiếu phân trang chuẩn `15/25/50`, thiếu 6 danh mục GS1/SX trọng yếu; 5 báo cáo hiện tại chỉ đếm số lượng, hoàn toàn thiếu giá trị tiền/COGS, aging, tỷ lệ hỏng tem và kiểm soát tuân thủ 2026. |

### 1.3. Chẩn đoán thô ráp: Tại sao logic nghiệp vụ hiện tại còn quá mỏng và rủi ro vận hành?

1. **Lỗi kiến trúc "Split-Brain" giữa Chuỗi truy xuất GS1 và Kho Serial**:
   - Người dùng tạo lô ở `TraceUnits` (`TraceUnit` + `TraceEvent`) hoàn toàn độc lập với dòng hàng thật nhập kho `InvF_InventoryInFG` và ghép tem `Inv_InventoryBalanceSerial`.
   - Trong `TraceService.cs` (`PublicUnifiedLookupAsync`, dòng 244–260 & 327–377), khi tra cứu một mã Serial thực tế không khớp `LotNo` với `TraceUnit`, hệ thống **tự nội suy thời gian quá khứ** bằng `baseTime.AddDays(-5)` đến `baseTime.AddDays(-1)` để vẽ timeline 8 chặng! Điều này sai nguyên tắc bất biến của dữ liệu truy xuất nguồn gốc (KDE phải phản ánh sự kiện thật có bằng chứng thời gian và địa điểm).

2. **Lỗ hổng nghiêm trọng ở Chốt chặn Thu hồi & Hàng lỗi (Recall & NG Bypass Bug)**:
   - Tại `ApiV1Controller.cs` dòng 397–417 (`POST /api/v1/inv/out-fg`), hệ thống chỉ kiểm tra `s.FlagSales == "1"`, **bỏ qua hoàn toàn `s.FlagRecall == "1"`, `s.BlockStatus != "0"` và `s.FlagNG == "1"`**. Hàng đang có lệnh thu hồi vẫn xuất bán được qua API!
   - Tại `InventoryReportAndSerialService.cs`, cả `ParseAndValidateOutInvAsync()` (dòng 1570–1658) lẫn `ParseAndValidateOutInvMoveAsync()` (dòng 1881–1913) đều không chặn `FlagRecall == "1"` hay `FlagNG == "1"`.
   - Khi kích hoạt thu hồi theo Lô (`ToggleUnitRecall`), chỉ gán `TraceUnit.FlagRecall = "1"`, **không lan truyền khóa (`Cascade Block`) sang các bản ghi `InvInventoryBalanceSerial` có cùng `PartLotNo`**, và cũng không có luồng thu hồi theo `CanNo` / `BoxNo` / khoảng thời gian sản xuất.

3. **Rạn nứt toàn vẹn dữ liệu Kho & Lệch pha 2 luồng Xuất kho**:
   - **Âm thầm che giấu âm kho**: `AdjustInventoryBalanceAsync()` (dòng 138–141) dùng `Math.Max(0, bal.QtyTotalOK + deltaTotalOk)`. Nếu có tranh chấp đồng thời (race condition) hoặc trừ trùng, tồn kho bị kẹp về 0 thay vì rollback giao dịch, gây lệch vĩnh viễn giữa `Inv_InventoryBalance` và tổng dòng `Inv_InventoryTransaction`.
   - **Không bọc `DbTransaction`**: Các thao tác ghi nhận đa bảng (`SaveSerialNoPartBoxCanAsync`, `SaveOutInvAsync`, `SaveOutInvMoveAsync`, `ApproveInvOutFGAsync`) không dùng `BeginTransactionAsync()`. Nếu lỗi xảy ra ở bước ghi tồn kho sau khi đã cập nhật `InvBalanceSerials`, dữ liệu rơi vào trạng thái nửa vời.
   - **Lệch `FormOutType` và trạng thái `PENDING` ở `CreateInvOutFG`**:
     - `SaveOutInvAsync` (dòng 1710 vs 1729): Header `InvFInventoryOutFG.FormOutType` ghi `"MAVACH"` nhưng chi tiết `InvInventoryBalanceSerial.FormOutType` lại ghi `"KHONGMAVACH"`.
     - `CreateInvOutFG` (`ApiV1Controller.cs` dòng 405 & 427): Ngay cả khi truyền `IF_InvOutFGStatus = "PENDING"`, vòng lặp dòng 405 đã đánh dấu `s.FlagSales = "1"` và gán `AgentCode` cho Serial trong khi phiếu chưa duyệt! Và `CreateInvOutFG` không ghi vào `InvOutFGInstSerials`, khiến `ApproveInvOutFGAsync` (dòng 2178) không thể thấy danh sách serial khi duyệt.
   - **Cứng nhắc kho điều chuyển**: `ParseAndValidateOutInvMoveAsync` (dòng 1891) và `SaveOutInvMoveAsync` (dòng 1946) **hardcode** kho đích bắt buộc là `"HUNGYEN"` (`InvConst.InvCodeDC`). Không thể điều chuyển giữa các kho vùng khác nhau (ví dụ Tiên Sơn → Thủy Nguyên, hoặc Kho Trung tâm → Kho Miền Nam).
   - **Thiếu luồng Đảo phiếu / Hủy phiếu đã duyệt / Trả hàng Đại lý (RMA) / Kiểm kê**: Hiện chỉ cho xóa cứng phiếu `PENDING` (`DeleteInvInFG`, `DeleteInvOutFG`), không có nút Chuyển `CANCEL`, không thể lập phiếu Hủy/Điều chỉnh ngược cho phiếu `APPROVE` đã ghi sổ.

4. **RBAC "Trang trí" & Rò rỉ Mã bí mật chống giả**:
   - Hệ thống có tới 5 bảng phân quyền (`SysGroup`, `SysUser`, `SysModule`, `SysAccess`, `SysUserInGroup`) nhưng **`[Authorize]` = 0** trên toàn bộ API! Mọi endpoint nhạy cảm (duyệt phiếu kho, xóa danh mục, phát lệnh thu hồi, sinh dải serial, chỉnh sửa phân quyền) đều mở toang cho bất kỳ client ẩn danh nào.
   - Các trang React liên tục gửi `actor: 'admin'` cố định thay vì trích xuất danh tính phiên đăng nhập thật từ cookie/JWT claims.
   - `ToSerialDto` (`ApiV1Controller.cs` dòng 1261) trả thẳng trường `SecretNo` (mã PIN bí mật cào trên tem) trong danh sách tra cứu tồn kho `GET /api/v1/serial-balance` — vi phạm nghiêm trọng nguyên tắc bảo mật tem chống giả.
   - `SysUser.Password` lưu dạng bản rõ (plaintext) và so sánh chuỗi trực tiếp trong `AccountAuthService.AuthenticateAsync`.

5. **Thiếu vòng đời Tem, Sinh số an toàn & Chống giả thông minh**:
   - `BatchCreateInvSecrets` (dòng 1589–1594) sinh mã PIN theo chuỗi tăng dần tuyến tính, dễ bị dò đoán toàn bộ dải tem bằng kịch bản tự động.
   - Chưa kế thừa các nghiệp vụ đã có trong di sản `2017.A.iNOS.InBrand` (`Dev20`): Lệnh sản xuất/in tem (`Inv_GenTimes`), Phiên sản xuất theo ca/xưởng (`InvF_ProductionSession`), Phiếu ghi nhận tem rách vỡ (`InvF_BrokenStamp`), Yêu cầu xuất kho (`InvF_ReqInvOut`), Báo cáo quét nghi vấn/lấn vùng (`Rpt_Inv_VerifiedIDInOut_DoubtByPeriod`, `Rpt_SearchHis`, `Search_GPSSearch`), Chính sách chiết khấu/thưởng đại lý (`Map_DealerDiscount`, `Mst_LoyaltyProgram`).

6. **Master Data & Báo cáo chưa đạt chuẩn Doanh nghiệp**:
   - Có sẵn các bảng `MstPartType`, `MstPartUnit`, `MstPartMaterialType`, `MstBrand`, `MstPartWarrantyType`, `MstProvince`, `InvErrMapInInventory`, `SysUser`, `SysModule` trong DB nhưng **không có màn hình CRUD riêng** trên Sidebar React.
   - Các màn hình bảng hiện có dùng `usePagination(rows, 10)` hoặc `12`/`15` cố định, **thiếu bộ chọn số dòng `15 / 25 / 50`** thống nhất.
   - `MstPart` có đơn giá `UPIn` / `UPOut` và hạn sử dụng `QtyEffMonth`, nhưng không có báo cáo nào tính **Giá trị tồn kho, Doanh thu xuất kho, Giá vốn COGS, Lãi gộp, Tuổi tồn kho & Cảnh báo hết hạn**.
   - Chưa có tích hợp chuẩn **EPCIS 2.0 JSON-LD**, chưa kết nối xuất/đồng bộ **Cổng Truy xuất Nguồn gốc Quốc gia (NBC)** theo Nghị định 13/2026 & Thông tư 02/2024/TT-BKHCN, chưa kết nối tài chính với `QinvoiceLite` và luồng đồng bộ còn sơ sài với `MiniPIM` / `MiniWMS`.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

### 2.1. Kiến trúc tổng thể Luồng Nghiệp vụ Khép kín (Mermaid Flowchart)

```mermaid
flowchart TD
    A["1. Quy hoạch Master & Sinh Lệnh In Tem"] -->|"Duyệt Lệnh In (Crypto RNG PIN)"| B["2. Sản xuất Ca/Lô & Khởi tạo CTE"]
    B -->|"KCS Đạt (QA Pass)"| C["3. Đóng gói Đa cấp (Serial -> Box -> Carton -> Pallet SSCC)"]
    B -->|"Tem rách / Lỗi NG"| B1["Xử lý Tem hỏng (BrokenStamp) & Cách ly NG"]
    C -->|"Nhập kho Thành phẩm FG (AUTO/MANUAL)"| D["4. Lưu kho & Điều chuyển Liên kho (In/Out/Move)"]
    D -->|"Yêu cầu Xuất kho -> Duyệt 2 cấp"| E["5. Xuất bán Đại lý & Vận chuyển (ASN/GS1)"]
    E -->|"Phát hiện Lỗi / Hủy duyệt"| E1["Đảo phiếu (Reversal) / Trả hàng Đại lý (RMA)"]
    E -->|"Người tiêu dùng quét QR & PIN"| F["6. Cổng Tra cứu Công khai, Bảo hành & Chống giả"]
    F -->|"Quét vượt ngưỡng / Sai vùng đại lý"| G["Cảnh báo Nghi giả & Lấn vùng (Grey Market)"]
    G -->|"QA Đề xuất -> Giám đốc Duyệt"| H["7. Chiến dịch Thu hồi (Recall Cascade) & CAPA"]
    H -->|"Khóa cứng tồn kho + Cảnh báo /trace"| D
    H -->|"Thu hồi từ Đại lý & NTD (RMA Recall)"| I["Đối soát Tỷ lệ Thu hồi & Báo cáo Tuân thủ NBC"]
```

### 2.2. Máy trạng thái (State Machines) bắt buộc cho 4 đối tượng lõi

#### A. Vòng đời Tem & Đơn vị định danh GS1 (`Inv_InventoryBalanceSerial` + `TraceUnit`)
1. `GENERATED`: Đã sinh cặp `(SerialNo_Actual, SecretHash)` trong lệnh in `Inv_GenTimes` (chưa gắn sản phẩm, chưa xuất ra dây chuyền).
2. `PRINTED`: Đã xuất tệp in PDF/ZPL cho nhà in / máy in nhiệt; khóa chỉnh sửa mã.
3. `BROKEN_VOID`: Tem rách, mờ, in hỏng tại dây chuyền (qua phiếu `InvF_BrokenStamp`) — hủy vĩnh viễn, cấm kích hoạt.
4. `COMMISSIONED`: Đã gán `PartCode`, `LotNo`, `LineCode`, `ShiftCode`, `ProductionDate` tại dây chuyền (CTE `commissioning`).
5. `PACKED`: Đã đóng gói đa cấp (`BoxNo` → `CanNo` → `PalletSSCC`), hợp lệ định mức `Mst_PackagingSpec`.
6. `IN_STOCK_OK`: Đã nhập kho FG (`APPROVE`), khả dụng xuất bán (`BlockStatus = '0'`, `FlagNG = '0'`, `FlagRecall = '0'`).
7. `QUARANTINED`: Tạm giữ kiểm định KCS hoặc hàng lỗi NG (`BlockStatus = 'Q'` hoặc `FlagNG = '1'`) — **chặn xuất kho tuyệt đối**.
8. `IN_TRANSIT`: Đang điều chuyển liên kho (`OutInvMove` đã xuất, chờ kho đích xác nhận nhận hàng `InInvMoveReceive`).
9. `SOLD_TO_AGENT`: Đã xuất giao đại lý (`FlagSales = '1'`, gắn `AgentCode`, `OutDocNo`, `MarketAreaCode`).
10. `ACTIVATED`: Người tiêu dùng đã cào mã PIN kích hoạt bảo hành điện tử (ghi `WarrantyDateStart`, `WarrantyExpireDate`).
11. `RECALLED`: Bị gắn cờ thu hồi từ chiến dịch `RecallCampaign` (`FlagRecall = '1'`, `BlockStatus = 'S'`) — **chặn xuất bán, chặn kích hoạt thưởng, hiển thị cảnh báo đỏ trên tra cứu công khai**.
12. `DECOMMISSIONED`: Đã thu hồi vật lý về kho xử lý / tiêu hủy / hết vòng đời.

**Quy tắc chuyển đổi & Bắt lỗi ngoại lệ**:
- Không cho phép nhảy cóc từ `GENERATED` sang `SOLD_TO_AGENT` (trừ sản phẩm không quản lý đóng gói theo cấu hình `Mst_PackagingSpec`).
- Mọi thao tác quét xuất kho hoặc điều chuyển đều **bắt buộc** Serial đang ở `IN_STOCK_OK` (trừ ngoại lệ thùng `Inv_InventoryCanDlc` được duyệt tái điều phối).
- `Unpack / Repack` (Tháo hộp/thùng hoặc `CanBoxReplace`) chỉ hợp lệ khi trạng thái là `PACKED` hoặc `IN_STOCK_OK`, **cấm tuyệt đối** nếu đã `SOLD_TO_AGENT`, `ACTIVATED` hoặc `RECALLED` (trừ trường hợp lập phiếu RMA nhận lại hàng).

#### B. Vòng đời Chứng từ Kho Thành phẩm (`InvF_InventoryInFG`, `InvF_InventoryOutFG`, `InvF_ReqInvOut`, `InvF_Transfer`)
- **Trạng thái**: `DRAFT` → `PENDING_APPROVAL` → `APPROVED` → (nếu Xuất/Điều chuyển) `IN_TRANSIT` → `COMPLETED` | `REJECTED` | `CANCELLED` | `REVERSED`.
- **Kiểm soát duyệt & Phân tách nhiệm vụ (SoD)**:
  - Người lập (`CreateBy`) **không được tự duyệt** (`ApprBy != CreateBy`) đối với phiếu có tổng giá trị ≥ ngưỡng cấu hình hoặc phiếu xuất ngoại lệ.
  - Duyệt phiếu `KHONGMAVACH` hoặc `MAVACH` đều thực thi trong **`IDbContextTransaction`** với kiểm tra khóa bi quan/phiên bản (`RowVersion`) để đảm bảo không bao giờ trừ âm `Inv_InventoryBalance`.
- **Luồng Đảo phiếu / Hủy phiếu đã duyệt (`Reversal / Void`)**:
  - Tuyệt đối **không xóa cứng** phiếu đã `APPROVED`. Để sửa sai sau duyệt, kế toán kho hoặc quản lý kho lập **Phiếu Đảo/Hủy (`POST /api/v1/inv/{in|out}/{docNo}/reverse`)** yêu cầu lý do bắt buộc và người duyệt cấp trên. Hệ thống tự sinh bút toán đối ứng trong `Inv_InventoryTransaction` (dấu ngược lại), khôi phục trạng thái Serial (`FlagSales = '0'`, xóa `IF_InvOutFGNo` hiện hành và giữ vết trong `TraceEvent`), cập nhật chứng từ gốc sang `REVERSED`.

#### C. Luồng Đóng gói Đa cấp & Tháo/Gộp (`Serial → Box → Carton → Pallet SSCC`)
- Bổ sung quy chuẩn đóng gói theo `Mst_PackagingSpec` (ví dụ: `1 Hộp = 1 Bộ SV`, `1 Thùng = 6 Hộp`, `1 Pallet SSCC = 24 Thùng`).
- Khi quét đóng gói, hệ thống kiểm tra:
  1. Đủ số lượng quy chuẩn hay đóng thùng lẻ (`FlagPartialCarton` cần xác nhận KCS).
  2. **Không trộn lẫn SKU khác nhau** trong cùng 1 Hộp/Thùng nếu `AllowMixedSku = false`.
  3. Bổ sung 2 thao tác **Tháo gói (Disaggregate / Unpack)** và **Ghép bổ sung / Chuyển hộp sang thùng mới (Re-aggregate)** cho phép xử lý thực tế tại kho khi rách vỏ thùng hoặc xuất lẻ hộp, ghi đầy đủ CTE `packing` / `unpacking` và log thay thế.

#### D. Luồng Thu hồi Phân tầng & CAPA (`Recall Campaign & RMA`)
1. **Phát hiện sự cố**: KCS hoặc CSKH ghi nhận lỗi sản phẩm / lô hàng hoặc khiếu nại hàng loạt.
2. **Tạo Đề xuất Thu hồi (`RecallCampaign` ở trạng thái `DRAFT`)**: Chọn phạm vi thu hồi linh hoạt theo: `LotNo`, `PartCode + ProductionDateRange`, `CanNo`, `WorkShop/Line/Shift`, hoặc danh sách `SerialNo` cụ thể. Hệ thống tự động **quét tính toán Scope Impact** (Tổng số serial bị ảnh hưởng: bao nhiêu còn ở kho nhà máy, bao nhiêu đang trên đường, bao nhiêu đã giao cho đại lý nào, bao nhiêu NTD đã kích hoạt bảo hành có SĐT!).
3. **Phê duyệt Thu hồi (`PENDING_QA → ACTIVE`)**: Giám đốc QA / Ban Giám đốc phê duyệt. Ngay khoảnh khắc phê duyệt:
   - Tự động cập nhật `FlagRecall = '1'`, `BlockStatus = 'S'` trên **100% Serial/Box/Can/Pallet/TraceUnit** thuộc phạm vi (Recall Cascade).
   - Sinh thông báo cảnh báo đỏ cho cổng tra cứu công khai `/p/trace` và danh sách thông báo gửi cho từng Đại lý đang giữ hàng (`AgentCode`).
4. **Thực thi Thu hồi & Tiếp nhận Hàng trả (`RecallReturnReceipt` / RMA)**: Đại lý quét mã thùng/serial hoàn trả về kho cách ly (`INV_QUARANTINE`). Hệ thống đối soát `Tỷ lệ đã thu hồi / Tổng số đã phát hành`.
5. **Đóng chiến dịch & CAPA (`CLOSED`)**: Chỉ cho phép đóng chiến dịch hoặc gỡ cờ thu hồi khi đạt SLA thu hồi hoặc có biên bản CAPA phê duyệt bởi QA Lead.

#### E. Luồng Quét Tem Công khai, Chống giả & Phát hiện Lấn vùng (Anti-Counterfeit & Grey Market)
- Mỗi lượt gọi `GET /api/trace` hoặc `POST /api/v1/pi/check-pin` / `activate-pin` đều ghi một bản ghi `ScanTelemetryLog` (thời gian, mã quét, loại mã, IP, Geo Province suy diễn, GPS lat/lng nếu có, User-Agent/Device Fingerprint, khoảng cách tới tọa độ Đại lý phân phối).
- **Quy tắc cảnh báo tự động (Rule Engine)**:
  - **Rule 1 — Tần suất quét bất thường (Velocity Anomaly)**: 1 Serial bị quét `> 5` lần trong `24 giờ` từ `>= 3` IP/tỉnh thành khác nhau → Gắn cờ `SUSPECT_CLONE` (Nghi tem sao chép/làm giả) và cảnh báo trên màn hình người tiêu dùng + tạo Ticket xử lý cho KCS/An ninh thương hiệu.
  - **Rule 2 — Sai lệch địa bàn phân phối (Grey Market / Cross-Territory Diversion)**: Serial được xuất cho Đại lý thuộc vùng `HN` (`Mst_Agent.ProvinceCode = "HN"`), nhưng GPS kích hoạt bảo hành hoặc cụm quét tập trung lại phát sinh tại `HCM` hoặc `CT` (ngoài `Mst_MarketArea` cho phép) → Sinh cảnh báo `TERRITORY_DIVERSION` trên Dashboard Kinh doanh & Pháp chế.
  - **Rule 3 — Kích hoạt PIN sai nhiều lần (Brute-force Guard)**: Nhập sai PIN `>= 5` lần trên cùng Serial hoặc cùng IP trong `15 phút` → Tạm khóa tra cứu PIN tem đó `30 phút` + cảnh báo.

### 2.3. Tích hợp liên ứng dụng & SLA Vận hành

| Điểm tích hợp | Cơ chế trao đổi | Dữ liệu & Cam kết SLA |
|---|---|---|
| **MiniPIM ↔ MiniTrace** | Webhook / Sync API `/api/v1/products/sync-pim` | Đồng bộ 2 chiều đủ trường `PartCode`, `GTIN`, `PartName`, `PMType`, `PartUnit`, `UPIn`, `UPOut`, `Specs`, `ImageUrl` (hiện tại `ImportFromPimAsync` mới lấy `Code` & `Name`). SLA đồng bộ < 5 phút sau khi PIM duyệt SKU mới. |
| **MiniWMS ↔ MiniTrace** | Event Bus / REST `/api/ext/epcis-events` | Nhận phiếu Nhập/Xuất/Chuyển kho từ MiniWMS kèm danh sách Serial/Carton/SSCC thực tế (thay thế `/api/ext/wh-event` hiện tại chỉ nhận `Product, LotNo` chung chung), đối soát chênh lệch tồn serial 2 bên theo ngày. |
| **QinvoiceLite ↔ MiniTrace** | API đối soát Hóa đơn – Lô/Serial | Gắn `InvoiceNo` / `TaxCode` của Hóa đơn điện tử TT78 với `IF_InvOutFGNo` và dải `CanNo/SerialNo` khi xuất bán cho đại lý B2B, phục vụ chứng minh nguồn gốc hợp pháp khi Quản lý thị trường kiểm tra. |
| **MiniSSO ↔ MiniTrace** | OIDC / JWT Bearer + ForwardedHeaders | Xác thực người dùng tập trung từ `minisso`, ánh xạ vai trò và `DLCode` vào phiên làm việc thay cho cookie trần và `actor: 'admin'` hardcode. |
| **Cổng Truy xuất Quốc gia (NBC) / EPCIS 2.0** | Export / Push API chuẩn `EPCIS 2.0 JSON-LD` | Đóng gói các CTE (`ObjectEvent`, `AggregationEvent`, `TransactionEvent`) theo GTIN + Lot/Serial + GLN để đẩy sang Cổng TTQG khi có yêu cầu hoặc theo lịch hàng ngày. |

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 COLUMNS, CRUD, PHÂN TRANG 15/25/50, EXCEL/PDF)

### 3.1. Yêu cầu chuẩn hóa bắt buộc cho MỌI màn hình Master trong React SPA
1. **Hiển thị trực tiếp trên Sidebar phân hệ `Danh mục Master`** (nhóm rõ ràng: *Sản phẩm & Quy chuẩn*, *Chuỗi cung ứng & Địa điểm*, *Tem nhãn & Lỗi*, *Địa giới & Khuyến mãi*).
2. **Đầy đủ CRUD xuống DB thật** (Create / Update / Soft-Deactivate / Delete có guard kiểm tra ràng buộc khóa ngoại phát sinh, Toast thông báo kết quả rõ ràng).
3. **Phân trang chuẩn bắt buộc**: Dropdown chọn kích thước trang **`15 / 25 / 50` dòng/trang** (thay cho con số `10`/`12` đang viết cứng trong `Ui.jsx`), thanh trạng thái `Trang X / Y · Tổng N bản ghi`, lọc nhanh đa cột trên server/client.
4. **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên thanh công cụ màn hình đó (xuất toàn bộ tập kết quả theo bộ lọc, không chỉ cắt trang hiện tại).

### 3.2. Danh sách Màn hình Master Cần Bổ sung / Nâng cấp

#### Nhóm A — Các bảng ĐÃ CÓ trong `AppDbContext` nhưng CHƯA CÓ màn hình CRUD React hoặc bị thiếu Update/Delete/Phân trang 15-25-50

| # | Mã màn hình / Route React | Bảng DB | Tình trạng hiện tại | Cột nghiệp vụ bắt buộc 1:1 & Khóa ngoại (FK) |
|---|---|---|---|---|
| 1 | `/mst-part` (Nâng cấp) | `Mst_Part` | Đã có CRUD, thiếu phân trang `15/25/50`, thiếu tab nhập ảnh/tài liệu gắn `NetAdvMediaFile` và tab BOM/PackagingSpec. | Đủ 36 cột hiện tại (`PartCode` PK, `PartBarCode` GTIN, `PartName`, `PartNameFS`, `PartType` FK, `PMType` FK, `BrandCode` FK, `PartUnitCodeStd`/`Default` FK, `QtyMinSt/EffSt/MaxSt`, `UPIn`, `UPOut`, `QtyEffMonth`, `WarrantyType` FK, `PartOrigin`, `PartComponents`, `InstructionForUse`, `PartStorage`, `MnfStandard`, `FlagBOM/Virtual/InputLot/InputSerial/Active`...). Bổ sung `HsCode`, `ShelfLifeAlertDays`, `RequiresNbcSync`. |
| 2 | `/mst-dealer` & `/mst-agent` (Tách & Nâng cấp) | `Mst_Dealer`, `Mst_Agent` | `Mst_Agent` chỉ có Thêm mới, **KHÔNG có Sửa/Xóa**, thiếu phân trang `15/25/50`. | `Mst_Agent`: `AgentCode` (PK), `AgentName`, `AgentTier` (Cấp 1/2/Showroom), `TaxCode` (MST), `ProvinceCode` (FK `Mst_Province`), `DistrictCode` (FK `Mst_District`), `MarketAreaCode` (FK `Mst_MarketArea`), `AgentAddress`, `GPSLat`, `GPSLong`, `AllowedRadiusKm`, `ContactName`, `ContactPhone`, `FlagActive`. |
| 3 | `/mst-inventory` (Nâng cấp) | `Mst_Inventory` | Chỉ có Thêm mới, **KHÔNG có Sửa/Xóa/Khóa**, thiếu quản lý Bin/Zone cách ly. | `InvCode` (PK), `InvCodeParent` (FK self), `GLNCode` (FK `Mst_GLN`), `InvLevelType` (`ROOT`/`FACTORY`/`BRANCH`/`QUARANTINE`/`TRANSIT`), `InvType` (`FG`/`RAW`/`SCRAP`), `InvName`, `InvAddress`, `GPSLat`, `GPSLong`, `InvContactName`, `InvContactPhone`, `InvContactEmail`, `AllowInbound`, `AllowOutbound`, `FlagActive`. |
| 4 | `/mst-part-catalog` (Mới — 5 tab CRUD) | `Mst_PartType`, `Mst_PartUnit`, `Mst_PartMaterialType`, `Mst_Brand`, `Mst_PartWarrantyType` | **Đã có bảng trong DB nhưng HOÀN TOÀN KHÔNG CÓ màn hình quản trị trong React!** Chỉ dùng đọc thụ động vào dropdown. | Mỗi tab CRUD đủ cột + `15/25/50` + Excel/PDF: `MstBrand` (`BrandCode`, `BrandName`, `LogoUrl`, `Website`, `FlagActive`); `MstPartType` (`PartType`, `PartTypeName`, `FlagActive`); `MstPartUnit` (`PartUnitCode`, `PartUnitName`, `FlagUnitStd`, `ConversionRateToStd`, `FlagActive`); `MstPartMaterialType` (`PMType`, `PMTypeName`, `FlagActive`); `MstPartWarrantyType` (`WarrantyType`, `WarrantyName`, `DurationMonths`, `CoveragePolicy`, `FlagActive`). |
| 5 | `/mst-err-map` (Nâng cấp từ tab readonly) | `Inv_ErrMapInInventory` | Hiện chỉ xem danh sách đọc trong `SecretsAndBoxesPage`, không thêm/sửa/xóa/phân loại mức nghiêm trọng. | `ErrMapCode` (PK), `ErrMapName`, `Severity` (`INFO`/`WARN`/`BLOCK`), `AutoQuarantine` (bool), `Remark`, `FlagActive`, `LogLUDTime`, `LogLUBy`. |
| 6 | `/mst-geo` (Nâng cấp) | `Mst_Province`, `Mst_District` | `Mst_Province` chỉ xem, chưa CRUD; chưa có cấp Vùng thị trường. | `MstProvince`: `ProvinceCode`, `ProvinceName`, `RegionCode` (`NORTH`/`CENTRAL`/`SOUTH`), `FlagActive`. `MstDistrict`: `ProvinceCode` (FK), `DistrictCode`, `DistrictName`, `FlagActive`, `Remark`. |
| 7 | `/sys-users` & `/sys-modules` (Mới) | `SysUser`, `SysModule` | Đã có bảng nhưng chưa có màn hình CRUD Tài khoản & Danh mục Module quyền hạn trên React. | `SysUser`: `Code` (PK), `FullName`, `Email`, `PhoneNo`, `UserType`, `DLCode` (FK `Mst_Dealer`), `AssignedInvCode` (FK `Mst_Inventory`), `SysAdmin`, `Enable`, `Lockout`, `LockoutDate`, `MustChangePassword`, `LastLoginAt` (ẩn hoàn toàn `PasswordHash` khỏi DTO!). |

#### Nhóm B — Các bảng Master CỐT LÕI CÒN THIẾU HOÀN TOÀN (Cần tạo mới từ chuẩn GS1/EPCIS 2.0 & di sản `2017.A.iNOS.InBrand`)

| # | Route React đề xuất | Tên bảng mới | Mục tiêu nghiệp vụ | Cột chi tiết & Khóa ngoại (FK) |
|---|---|---|---|---|
| 8 | `/mst-gln` | `Mst_GLN` | Định danh địa điểm chuẩn GS1 toàn cầu 13 chữ số (kế thừa `Dev20/eTEMTruyXuat/Mst_GLN`) | `Id`, `OrgId`, `GLNCode` (13 số chuẩn GS1, Unique), `GLNName`, `LocationType` (`FACTORY`/`WAREHOUSE`/`FARM`/`PORT`/`DEALER`), `DLCode` (FK `Mst_Dealer`), `ProvinceCode` (FK), `Address`, `GPSLat`, `GPSLong`, `FlagActive`, `CreateBy`, `UpdateBy`, `LogLUDTime`. |
| 9 | `/mst-production-lines` | `Mst_WorkShop`, `Mst_ManufactureLine`, `Mst_ManufactureShift` | Quản lý Xưởng, Dây chuyền & Ca sản xuất gắn vào CTE và Phiên in/dán tem (kế thừa `Dev20`) | `WorkShopCode` (PK), `WorkShopName`, `InvCode` (FK), `GLNCode` (FK); `LineCode` (PK), `WorkShopCode` (FK), `LineName`, `ScannerDeviceId`, `PrinterIp`, `SpeedPerHour`; `ShiftCode` (PK), `ShiftName`, `StartTime`, `EndTime`, `FlagActive`. |
| 10 | `/mst-packaging-spec` | `Mst_PackagingSpec` | Quy chuẩn đóng gói để máy quét tự bắt lỗi thiếu/dư/lẫn hàng khi ghép Serial → Box → Carton → Pallet | `Id`, `OrgId`, `SpecCode` (Unique), `PartCode` (FK `Mst_Part`), `UnitsPerBox` (int), `BoxesPerCarton` (int), `CartonsPerPallet` (int), `AllowMixedPart` (bool), `BoxPrefixRule`, `CartonPrefixRule`, `PalletPrefixRule` (`SSCC-18`), `GrossWeightKg`, `FlagActive`. |
| 11 | `/mst-suppliers` | `Mst_Supplier` | Nhà cung cấp nguyên vật liệu / nhà in tem (kế thừa `Dev/V10 Mst_Supplier`) để truy vết ngược nguyên liệu khi thu hồi | `Id`, `OrgId`, `SupplierCode` (Unique), `SupplierName`, `SupplierType` (`RAW_MATERIAL`/`STAMP_PRINTER`/`OEM`), `TaxCode`, `GLNCode` (FK), `ProvinceCode` (FK), `Address`, `Phone`, `Email`, `CertNumbers` (ISO/VietGAP), `RatingScore`, `FlagActive`. |
| 12 | `/mst-bom` | `Mst_BOM`, `Mst_BOMDtl` | Định mức cấu thành sản phẩm bộ (kế thừa `Dev20/Mst_BOM` — `MstPart` đã có `FlagBOM` nhưng chưa có bảng BOM) | `MstBOM`: `BOMCode` (PK), `ParentPartCode` (FK `Mst_Part`), `Version`, `EffectiveFrom`, `EffectiveTo`, `FlagActive`; `MstBOMDtl`: `BOMCode` (FK), `ComponentPartCode` (FK `Mst_Part`), `QtyRequired`, `PartUnitCode` (FK), `ScrapRatePct`, `IsTraceCritical` (bool). |
| 13 | `/mst-market-areas` | `Mst_MarketArea`, `Mst_MarketAreaMapping` | Phân vùng địa lý kinh doanh để phát hiện hàng bán lấn tuyến / chảy vùng (kế thừa `Mst_MarketArea` từ `Dev20`) | `AreaCode` (PK), `AreaName`, `ManagerUserCode` (FK `SysUser`), `FlagActive`; `MstMarketAreaMapping`: `AreaCode` (FK), `ProvinceCode` (FK `Mst_Province`), `DistrictCode` (nullable). |
| 14 | `/mst-stamp-templates` | `Mst_TempPrint` | Quản lý mẫu tem QR/Barcode/PIN/RFID & định dạng URL GS1 Digital Link (`id.gs1.org/01/{GTIN}/21/{Serial}`) | `TemplateCode` (PK), `TemplateName`, `StampType` (`QR_PIN`/`QR_NO_PIN`/`BOX_LABEL`/`CARTON_LABEL`/`SSCC_PALLET`), `UrlPattern`, `WidthMm`, `HeightMm`, `PinLength`, `PinCharset`, `ZplLayout`, `LogoUrl`, `FlagActive`. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI (KPIS, FORMULAS, CHARTS, DRILL-DOWN)

### 4.1. Thực trạng báo cáo hiện tại (Chỉ có 5 báo cáo đếm số lượng thuần túy)
Hiện `ReportsPage.jsx` có 5 tab: Tồn kho hiện tại, XNT theo tháng, Nhập kho tổng hợp, Xuất kho tổng hợp, Sổ cái phát sinh. Cả 5 báo cáo đều **thiếu giá trị tiền tệ (`UPIn`/`UPOut`), thiếu tuổi tồn kho, thiếu thống kê tem/chống giả, thiếu đối soát thực tế vs kế hoạch, và thiếu hiệu quả thu hồi**.

### 4.2. Hệ thống 8 Báo cáo Enterprise Bắt buộc Bổ sung (Có Công thức, Biểu đồ, Drill-down, Excel/PDF)

#### Báo cáo 1: Báo cáo Giá trị Tồn kho, Giá vốn Xuất bán & Biên lợi nhuận gộp (`Inventory Valuation & Gross Margin BI`)
- **Nguồn dữ liệu**: `Inv_InventoryBalance` × `Mst_Part` (`UPIn`, `UPOut`) + `InvF_InventoryOutFG` / `OutFGDtl`.
- **Công thức chuẩn**:
  - $\text{Giá trị Tồn OK} = \sum (\text{QtyTotalOK}_{i,p} \times \text{UPIn}_p)$
  - $\text{Giá trị Tồn Lỗi NG / Cách ly} = \sum ((\text{QtyTotalNG}_{i,p} + \text{QtyBlockOK}_{i,p}) \times \text{UPIn}_p)$
  - $\text{Doanh thu Xuất kho (theo Giá niêm yết)} = \sum (\text{QtyOut}_{p} \times \text{UPOut}_p)$
  - $\text{Giá vốn Xuất kho (COGS)} = \sum (\text{QtyOut}_{p} \times \text{UPIn}_p)$
  - $\text{Biên Lợi nhuận Gộp (\%)} = \frac{\text{Doanh thu Xuất} - \text{COGS}}{\text{Doanh thu Xuất}} \times 100\%$
- **Biểu đồ & Drill-down**: Stacked Bar theo Kho & Nhóm vật liệu (`PMType`: Sứ `SU`, Sen vòi `SV`, Gạch...) + Top 10 SKU đóng góp giá trị; click dòng mở Drawer chi tiết chứng từ xuất & dải serial cấu thành.

#### Báo cáo 2: Báo cáo Vòng đời Tem & Hiệu suất Sản xuất – Hư hỏng (`Stamp Lifecycle, Production Yield & Broken Stamp Report`)
*(Kế thừa `Rpt_ProductionAndBroken` & `InvIVID_LifeCircleIDNoByPeriod` trong `Dev20`)*
- **Công thức chuẩn**:
  - $\text{Tổng Tem đã cấp phát} = \text{Count}(\text{Serial} \in [\text{GENERATED..DECOMMISSIONED}])$
  - $\text{Tỷ lệ Hỏng/Rách Tem (\%)} = \frac{\text{Tổng SL Tem Hỏng (BrokenStamp)}}{\text{Tổng SL Tem Xuất cho Ca SX}} \times 100\%$
  - $\text{Tỷ lệ Đạt KCS (First-Pass Yield \%)} = \frac{\text{SL Nhập kho OK}}{\text{SL Nhập kho OK} + \text{SL Hỏng NG}} \times 100\%$
  - $\text{Tỷ lệ Tồn Tem Chưa Gắn (Unmapped Stamp Rate)} = \frac{\text{Serial ở trạng thái GENERATED/PRINTED}}{\text{Tổng Serial đã sinh}} \times 100\%$
- **Biểu đồ**: Funnel 8 chặng vòng đời tem + Line chart tỷ lệ tem hỏng theo Xưởng / Dây chuyền / Ca SX (`ShiftCode`) để phát hiện máy dán tem lỗi hoặc thất thoát phôi tem.

#### Báo cáo 3: Báo cáo Đối chiếu Nghi vấn Quét & Sai lệch Kế hoạch Xuất (`Dispatch Plan vs Scanned Verification Doubt Report`)
*(Kế thừa `Rpt_Inv_VerifiedIDInOut_DoubtByPeriod` & `Rpt_Inv_VerifiedIDInOut_ByPeriod` trong `Dev20`)*
- **Công thức chuẩn**:
  - $\text{Chênh lệch Xuất (QtyVariance)} = \text{QtyPlanned (Phiếu Yêu cầu Xuất)} - \text{QtyScanned (Số serial thực quét)}$
  - $\text{Độ chính xác Xuất kho (\%)} = \left(1 - \frac{|\text{QtyVariance}|}{\text{QtyPlanned}}\right) \times 100\%$
  - $\text{Cảnh báo Phiếu Nghi vấn}: \text{QtySaves} > 1 \text{ hoặc } |\text{QtyVariance}| > 0 \text{ hoặc Thời gian quét vượt SLA}$
- **Drill-down**: Click vào phiếu lệch để xem chính xác từng Thùng/Serial thừa/thiếu và người thực hiện quét.

#### Báo cáo 4: Báo cáo Bản đồ Nhiệt Quét QR, Chống giả & Lấn vùng Đại lý (`Anti-Counterfeit Scan Telemetry & Grey Market BI`)
*(Kế thừa `Rpt_SearchHis` & `Search_GPSSearch`)*
- **Công thức chuẩn**:
  - $\text{Tỷ lệ Quét Nghi giả (\%)} = \frac{\text{Số lượt quét kích hoạt Rule SUSPECT\_CLONE}}{\text{Tổng lượt quét công khai}} \times 100\%$
  - $\text{Tỷ lệ Lấn vùng (Grey Market Rate \%)} = \frac{\text{Số Serial có Tỉnh quét cuối} \neq \text{Vùng quy hoạch của AgentCode}}{\text{Tổng Serial đã xuất Đại lý có phát sinh quét}} \times 100\%$
  - $\text{Tỷ lệ Sai PIN (PIN Failure Rate \%)} = \frac{\text{Số lượt check-pin thất bại}}{\text{Tổng lượt check-pin}} \times 100\%$
- **Biểu đồ**: Heatmap theo Tỉnh/Thành phố (dựa trên `Mst_Province` + GPS/IP) đối chiếu với `Mst_MarketArea` của Đại lý; bảng xếp hạng các Đại lý có chỉ số hàng trôi nổi cao nhất.

#### Báo cáo 5: Báo cáo Hiệu quả Thu hồi & Truy vết Đầu-Cuối (`Recall Effectiveness & Traceability SLA Report`)
- **Công thức chuẩn**:
  - $\text{Tỷ lệ Thu hồi Thành công (\%)} = \frac{\text{SL Serial đã khóa tại kho} + \text{SL Serial Đại lý/NTD đã hoàn trả (RMA)}}{\text{Tổng SL Serial thuộc Scope Thu hồi}} \times 100\%$
  - $\text{Thời gian Truy vết Ngược/Xuôi (Traceability Latency)} = T_{\text{xác định 100\% đại lý/lô liên quan}} - T_{\text{phát hiện sự cố}}$ (Mục tiêu chuẩn GS1/FDA/EU: **< 4 giờ**, hoặc tự động tức thì < 5 giây trên hệ thống).
  - $\text{Tỷ lệ Tồn thị trường Rủi ro (Unrecovered Market Exposure)} = 100\% - \text{Tỷ lệ Thu hồi Thành công}$
- **Drill-down**: Danh sách từng Đại lý/Khách hàng còn giữ hàng thu hồi kèm SĐT liên hệ và trạng thái thông báo.

#### Báo cáo 6: Báo cáo Tuổi tồn kho Serial & Cảnh báo Hết hạn Sử dụng / Bảo hành (`Stock Aging & FEFO Expiry Report`)
*(Khai thác trường `MstPart.QtyEffMonth` và `InvInventoryBalanceSerial.ProductionDate` đang bị bỏ không)*
- **Công thức chuẩn**:
  - $\text{Tuổi tồn kho (DaysInStock)} = \text{Today} - \text{ProductionDate (hoặc InvDTime)}$ → Phân giỏ: `0–30 ngày`, `31–90 ngày`, `91–180 ngày`, `> 180 ngày`.
  - $\text{Ngày hết hạn (ExpiryDate)} = \text{ProductionDate} + \text{QtyEffMonth (tháng)}$
  - $\text{Số ngày còn lại (DaysToExpiry)} = \text{ExpiryDate} - \text{Today}$ → Cảnh báo `CRITICAL (< 30 ngày)`, `WARNING (< 90 ngày)`, `EXPIRED (<= 0)`.
- **Biểu đồ**: Bar chart phân bố tuổi tồn theo Kho & SKU; hỗ trợ gợi ý xuất theo **FEFO** (First Expired, First Out) / **FIFO**.

#### Báo cáo 7: Báo cáo Sell-Through Đại lý & Kích hoạt Bảo hành Điện tử (`Dealer Sell-Through & Warranty Activation BI`)
- **Công thức chuẩn**:
  - $\text{Tỷ lệ Bán ra thực tế (Sell-Through \%)} = \frac{\text{Số Serial Đại lý đó đã được NTD kích hoạt BH / Quét sold}}{\text{Tổng Serial đã xuất giao cho Đại lý đó trong kỳ}} \times 100\%$
  - $\text{Vòng quay Hàng tại Đại lý (Days to Activate)} = \text{Avg}(\text{ActivatedAt} - \text{OutDTime})$
  - $\text{Chi phí Dự phòng Bảo hành Ước tính} = \sum (\text{Serial đang còn hạn BH} \times \text{Hệ số rủi ro bảo hành theo SKU})$

#### Báo cáo 8: Báo cáo Nhật ký Kiểm toán & Tuân thủ Pháp lý VN (`Compliance & Security Audit Trail Report`)
- Tổng hợp toàn bộ thay đổi nhạy cảm: Bật/Tắt thu hồi, Đảo phiếu kho, Thay thế thùng/hộp, Nạp/Sửa quyền `SysGroup`, Xuất dữ liệu PII khách hàng, và Trạng thái đồng bộ dữ liệu lên Cổng Truy xuất Quốc gia (NBC).

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Quyền hạn RBAC (Ánh xạ vào `SysGroup` / `SysModule` / `SysAccess` và BẮT BUỘC thực thi ở API Middleware)

> **Nguyên tắc sống còn**: Mọi endpoint `/api/v1/*` (trừ `/api/v1/trace*`, `/api/v1/pi/check-pin`, `/api/v1/pi/activate-pin`, `/api/v1/auth/login`, `/healthz`) phải được bảo vệ bởi `PermissionAuthorizationFilter` đọc quyền thực tế của User từ bảng `SysUserInGroup` → `SysAccess` + kiểm tra `DLCode` / `InvCode` scope! Không chấp nhận dữ liệu `actor` gửi từ trình duyệt.

| Vai trò (`SysGroup.Code`) | Phạm vi dữ liệu | Danh mục Master | Sinh/In Tem (`Secrets/GenTimes`) | Quét Đóng gói & KCS | Lập/Sửa Phiếu Kho | **Duyệt / Đảo Phiếu Kho** | **Phát lệnh / Gỡ Thu hồi** | Bảo hành & CSKH | Quản trị Hệ thống & RBAC |
|---|---|---|---|---|---|---|---|---|---|
| `SYS_ADMIN` (Quản trị hệ thống) | Toàn Tenant | Xem / Cấu hình | Xem log | Xem | Xem | Không (SoD) | Không (SoD) | Xem | **Toàn quyền** |
| `QA_DIRECTOR` (Giám đốc Chất lượng / QA) | Toàn Tenant | Xem + Duyệt `ErrMap` | Xem | Xem + Giám sát | Xem | Không | **Phê duyệt & Đóng chiến dịch** | Xem | Không |
| `KCS_OFFICER` (Nhân viên KCS / Lab) | Theo `DLCode`/Xưởng | Xem | Ghi nhận tem hỏng | **Quét kiểm định / Thay thùng-hộp / Cách ly NG** | Xem | Không | **Đề xuất mở chiến dịch** | Xem | Không |
| `LINE_OPERATOR` (Công nhân Dây chuyền / Đóng gói) | Theo Xưởng/Line | Xem | Nhận dải tem cho ca | **Quét ghép Serial-Box-Carton-Pallet** | Tạo phiếu nháp `IN` | Không | Không | Không | Không |
| `WH_KEEPER` (Thủ kho Thành phẩm) | Theo `InvCode` gán | Xem | Không | Quét xuất/điều chuyển | **Tạo / Sửa phiếu `DRAFT/PENDING`**, Kiểm kê | Không (SoD) | Thực thi khóa & nhận hàng thu hồi RMA | Không | Không |
| `WH_MANAGER` (Trưởng kho / Kế toán kho) | Theo `DLCode` / Vùng | CRUD `Inv/Agent/Spec` | **Duyệt Lệnh in tem** | Xem | Xem | **Duyệt / Từ chối / Đảo phiếu (Reversal)** | Thực thi | Không | Không |
| `BRAND_MARKETING` (Thương hiệu & Khuyến mãi) | Toàn Tenant | CRUD `Part/Brand/Media/Notify` | Xem thống kê | Xem | Không | Không | Không | **Cấu hình KM & Media** | Không |
| `CSKH_WARRANTY` (CSKH & Hậu mãi) | Toàn Tenant | Xem | Không | Không | Không | Không | Tiếp nhận khiếu nại | **Xử lý Ticket & RMA, Xem PII có che (Mask)** | Không |
| `DEALER_PORTAL` (Đại lý / Nhà phân phối) | Chỉ `AgentCode` của mình | Xem SP & Chính sách | Không | Quét xác nhận nhận hàng (`Receiving`) | Tạo Yêu cầu Xuất / Phiếu RMA trả hàng | Không | Xem cảnh báo hàng thu hồi thuộc mình | Kích hoạt BH hộ khách | Không |
| `AUDITOR_COMPLIANCE` (Kiểm toán / Thanh tra) | Toàn Tenant (Read-Only) | Xem | Xem | Xem | Xem | Xem | Xem | Xem | Xem Log & Xuất NBC |

**Quy tắc Tách bạch Nhiệm vụ (Segregation of Duties — SoD)**:
1. `CreateBy != ApprBy` bắt buộc trên các phiếu `InvF_InventoryInFG`, `InvF_InventoryOutFG`, `InvF_Transfer`, `RecallCampaign`, và `InvInventoryAdjust`.
2. Chỉ `WH_MANAGER` (không phải `LINE_OPERATOR` hay `WH_KEEPER`) được phê duyệt xóa/khóa hoặc đảo bút toán sổ cái kho.
3. Trường `SecretNo` (mã PIN chống giả) **bị che hoặc loại bỏ hoàn toàn** khỏi các API danh sách tồn kho (`/api/v1/serial-balance`); chỉ được đối chiếu hash/server-side khi xác thực hoặc xuất tệp in bảo mật cho nhà in có ghi log tải xuống.

### 5.2. Quy tắc Tự động hóa & Escalation SLA

| Mã Quy tắc | Sự kiện kích hoạt (Trigger) | Hành động tự động (Automation) | Ngưỡng SLA & Leo thang (Escalation) |
|---|---|---|---|
| `AUTO-01` | Phiếu `PENDING_APPROVAL` (Nhập/Xuất/Yêu cầu xuất) quá hạn chưa duyệt | Nhắc việc trên chuông thông báo & gửi email/webhook tới `WH_MANAGER` | Quá **4 giờ** hành chính: Cảnh báo Vàng; Quá **24 giờ**: Leo thang lên Giám đốc Vận hành. |
| `AUTO-02` | `Inv_InventoryBalance.QtyAvailOK <= Mst_Part.QtyMinSt` sau khi xuất kho | Tự động tạo Cảnh báo Bổ sung tồn kho + Đề xuất lệnh sản xuất/điều chuyển | Cảnh báo tức thì ngay sau transaction xuất kho. |
| `AUTO-03` | `Inv_InventoryBalanceSerial` có `DaysToExpiry <= Mst_Part.ShelfLifeAlertDays` (mặc định 90 ngày) | Chạy job đêm 01:00 hằng ngày, gắn cờ `EXPIRING_SOON`, hoặc tự chuyển `BlockStatus = 'E'` khi `DaysToExpiry <= 0` | Chặn xuất hàng đã hết hạn sử dụng ra thị trường. |
| `AUTO-04` | `RecallCampaign` chuyển sang `ACTIVE` | Tự động chạy Cascade Update khóa `BlockStatus = 'S'` toàn bộ Serial/Box/Can/Pallet/TraceUnit liên quan; tạo nhiệm vụ thu hồi cho từng Đại lý có tồn hàng | Đại lý phải xác nhận đã phong tỏa hàng trong **12 giờ**; hoàn tất thu hồi hàng tại đại lý trong **72 giờ** (hàng nguy cơ cao) / **7 ngày** (tiêu chuẩn). |
| `AUTO-05` | Phát hiện quét `SUSPECT_CLONE` hoặc `TERRITORY_DIVERSION` | Ghi `AntiCounterfeitAlert`, tạm gắn cờ theo dõi cho Serial, thông báo CSKH & Quản lý Vùng | Xử lý xác minh Ticket trong **8 giờ** làm việc. |
| `AUTO-06` | Chốt sổ cuối tháng tự động | Job 00:05 ngày mùng 1 hàng tháng khóa kỳ tháng trước (`MonthPeriodStatus = LOCKED`), tự động tính kết chuyển `QtyInvEnd` sang `Inv_InventoryBalanceMonthDtl` | Ngăn hoàn toàn việc sửa/lập lùi ngày chứng từ về kỳ đã khóa sổ. |

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Nghị định số 13/2026/NĐ-CP & Thông tư 02/2024/TT-BKHCN (Hệ thống Truy xuất Nguồn gốc Sản phẩm, Hàng hóa Quốc gia)**:
   - Chuẩn hóa bộ dữ liệu tối thiểu tại mỗi điểm truy xuất (CTE + KDE): Tên sản phẩm, Hình ảnh, Đơn vị sản xuất/kinh doanh (`GLN` + MST), Địa chỉ, Thời gian các công đoạn sản xuất – kiểm định – đóng gói – vận chuyển – phân phối, Số lô/Serial, Thời hạn sử dụng, Tiêu chuẩn áp dụng (`MnfStandard`).
   - Lưu vết sự kiện **bất biến (Append-only Event Store)** và hỗ trợ trích xuất định dạng XML/JSON chuẩn kết nối **Cổng thông tin truy xuất nguồn gốc sản phẩm, hàng hóa quốc gia (NBC)**.
   - Hỗ trợ mã GS1 Digital Link (`https://domain/01/{GTIN}/10/{Lot}/21/{Serial}`) song song với URL cũ (`http://pms.viglacera.vn/pi?qr=...`) để đảm bảo tương thích ngược 100% tem đã in ngoài thị trường.
2. **Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15 & Nghị định 13/2023/NĐ-CP**:
   - Khi người tiêu dùng nhập Họ tên, SĐT, Địa chỉ, tọa độ GPS để kích hoạt bảo hành điện tử (`ActivePIN`):
     - Bắt buộc có **checkbox đồng ý thu thập & xử lý dữ liệu cá nhân (Consent Flag + Timestamp + PolicyVersion)** trên giao diện React trước khi gửi API.
     - **Che giấu dữ liệu (Data Masking)** SĐT (`0912***899`) và Địa chỉ trên các màn hình danh sách tổng hợp; chỉ `CSKH_WARRANTY` hoặc `QA_DIRECTOR` trong ca xử lý bảo hành/thu hồi mới được xem đầy đủ và mọi lần "Unmask" phải ghi lại vào `SecurityAuditLog`.
     - Cho phép khách hàng yêu cầu ẩn danh/xóa PII sau khi hết hạn bảo hành (Right to Erasure) mà vẫn giữ lịch sử kỹ thuật của Serial.
3. **Phòng chống Tấn công Dò mã PIN & An toàn Dữ liệu**:
   - Mã bí mật `SecretNo` của tem sinh bằng `RandomNumberGenerator.GetInt32` (8–10 ký tự Base32 không gây nhầm `0/O`, `1/I/L`), lưu kèm `SecretHash` (HMAC-SHA256) và **không bao giờ trả về API danh sách**.
   - Áp dụng Rate Limiting (tối đa 5 lần thử sai/15 phút/IP/Serial) tại `/api/v1/pi/check-pin` và `/api/v1/pi/activate-pin`.
   - Băm mật khẩu người dùng `SysUser.PasswordHash` bằng **PBKDF2-SHA256 / Argon2id** (kèm migration tự động nâng cấp các tài khoản seed hiện có), loại bỏ hoàn toàn mật khẩu dạng bản rõ.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB DELTA, API ENDPOINTS, REACT SPA PAGES — WAVE 1 / 2 / 3)

> **Yêu cầu kiến trúc bắt buộc**: Hoàn thành chuyển đổi **100% React SPA** — loại bỏ toàn bộ **53 tệp `.cshtml`** và **41 tệp `wwwroot/screens/*.html`** khỏi phân phối UI người dùng (giữ duy nhất `wwwroot/index.html` làm shell nạp Vite React bundle, các route công khai `/p/trace/:code`, `/p/warranty`, `/p/contact` render trực tiếp bằng React route public không cần đăng nhập).

### 6.1. Thay đổi Lược đồ Cơ sở dữ liệu (DB Schema Delta — `AppDbContext`)

#### 1) Bổ sung cột & ràng buộc trên các bảng hiện hữu
- **`InvInventoryBalanceSerial`**:
  - Bổ sung `PalletSSCC` (`string?`, index), `GenTimesNo` (`string?`), `LineCode` (`string?`), `ShiftCode` (`string?`), `LifecycleState` (`string` — 12 trạng thái chuẩn), `ExpiryDate` (`DateTime?`), `ScanCount` (`int`), `SuspectFlag` (`string` `'0'/'1'`), `RecallCampaignId` (`int?`), `SecretHash` (`string?`), `Version` (`byte[]` / `int` Optimistic Concurrency).
- **`TraceUnit` & `TraceEvent` (Hợp nhất Split-Brain)**:
  - Bổ sung vào `TraceUnit`: `PartCode` (`string?` liên kết trực tiếp `Mst_Part`), `WorkShopCode`, `LineCode`, `ShiftCode`, `ManufacturingDate`, `ExpiryDate`, `TotalQty`, `RecallCampaignId`.
  - Bổ sung vào `TraceEvent`: `BizStep` (chuẩn EPCIS 2.0), `Disposition`, `GLNCode`, `GPSLat`, `GPSLong`, `RefDocNo`, `RefDocType`, `SerialOrSSCC`, `PayloadHash` (SHA-256 chuỗi băm chống sửa lịch sử).
- **`InvFInventoryInFG` & `InvFInventoryOutFG`**:
  - Bổ sung `ReqInvOutNo` (`string?`), `DestInvCode` (`string?` — mở khóa điều chuyển liên kho tổng quát thay cho hardcode `HUNGYEN`), `AgentCode` (`string?` trên header phiếu xuất), `VehicleNumber`, `DriverName`, `SubmittedAt`, `SubmittedBy`, `RejectedReason`, `ReversedByDocNo`, `ReversalReason`, `FiscalPeriod` (`yyyy-MM`), `TotalAmountIn` (`double`), `TotalAmountOut` (`double`).
- **`SysUser`**:
  - Đổi cơ chế `Password` → `PasswordHash` + `PasswordSalt` + `MustChangePassword` + `AssignedInvCode` + `AgentCode` (cho tài khoản `DEALER_PORTAL`).
- **`InvWarrantyActivationLog`**:
  - Bổ sung `ConsentAccepted` (`bool`), `ConsentAt` (`DateTime?`), `PolicyVersion` (`string?`), `IsMasked` (`bool`), `TerritoryMismatch` (`bool`).

#### 2) Các bảng mới cần thêm vào `AppDbContext`
1. **Master mới**: `Mst_GLN`, `Mst_WorkShop`, `Mst_ManufactureLine`, `Mst_ManufactureShift`, `Mst_PackagingSpec`, `Mst_Supplier`, `Mst_BOM`, `Mst_BOMDtl`, `Mst_MarketArea`, `Mst_MarketAreaMapping`, `Mst_TempPrint`, `Mst_LoyaltyProgram`.
2. **Vận hành Tem & Đóng gói**: `Inv_GenTimes` (lệnh sinh/in tem), `Inv_InventoryPallet` (định danh Pallet SSCC-18), `Inv_PackingOrder` (lệnh đóng gói/tháo gói), `InvF_BrokenStamp` & `InvF_BrokenStampDtl` (phiếu ghi nhận tem rách vỡ).
3. **Kho mở rộng & Kiểm kê & RMA**: `InvF_ReqInvOut` & `InvF_ReqInvOutDtl` (yêu cầu xuất kho), `InvF_Stocktake` & `InvF_StocktakeDtl` (kiểm kê định kỳ), `InvF_ReturnRMA` & `InvF_ReturnRMADtl` (hàng trả từ đại lý / thu hồi), `Inv_PeriodLock` (khóa sổ tháng kế toán).
4. **Thu hồi, Chống giả & Kiểm toán**: `Recall_Campaign`, `Recall_CampaignScope`, `Recall_Notification`, `Scan_TelemetryLog`, `AntiCounterfeit_Alert`, `Security_AuditLog`, `Nbc_SyncOutbox` (hàng đợi đồng bộ Cổng Truy xuất Quốc gia).

### 6.2. Danh sách API Endpoints Bổ sung & Nâng cấp (Backend .NET 8)

#### Nhóm Bảo mật, Phân quyền & Tuân thủ (Ưu tiên Wave 1)
- `POST /api/v1/auth/login` & `POST /api/v1/auth/sso-exchange`: Kiểm tra `PasswordHash` (PBKDF2/Argon2id), cấp Cookie HttpOnly + Claims chứa danh sách `ModuleCodes` từ `SysAccess`, `DLCode`, `AssignedInvCode`.
- `PermissionAuthorizationFilter`: Áp dụng mặc định cho toàn bộ `/api/v1/**` (trừ danh sách AllowAnonymous công khai), trả `401`/`403` đúng chuẩn, tự động rút `actor` từ `User.Identity.Name` (không tin `actor` trong request body).
- `GET /api/v1/security/audit-logs`: Tra cứu nhật ký kiểm toán + xuất Excel/PDF.
- Che `SecretNo` khỏi `GET /api/v1/serial-balance`; thêm `POST /api/v1/inv/gen-times/{genNo}/export-print-secure` ghi nhận Audit log khi xuất dải PIN để in.

#### Nhóm Master Data & Phân trang `15 / 25 / 50` (Wave 1–2)
- Nâng cấp `GET /api/v1/mst-parts`, `GET /api/v1/mst-dealers`, `GET /api/v1/mst/agents`, `GET /api/v1/mst/inventories` hỗ trợ chuẩn `page` & `pageSize` (`15`, `25`, `50`) + bổ sung đầy đủ `PUT`/`DELETE` cho `Mst_Agent` và `Mst_Inventory`.
- Bổ sung bộ CRUD REST chuẩn cho 9 bảng danh mục sẵn có chưa có màn hình: `/api/v1/mst/part-types`, `/api/v1/mst/part-units`, `/api/v1/mst/material-types`, `/api/v1/mst/brands`, `/api/v1/mst/warranty-types`, `/api/v1/mst/provinces`, `/api/v1/inv/err-maps`, `/api/v1/sys-users`, `/api/v1/sys-modules`.
- Bổ sung bộ CRUD REST cho 7 nhóm Master mới: `/api/v1/mst/glns`, `/api/v1/mst/workshops`, `/api/v1/mst/lines`, `/api/v1/mst/shifts`, `/api/v1/mst/packaging-specs`, `/api/v1/mst/suppliers`, `/api/v1/mst/boms`, `/api/v1/mst/market-areas`, `/api/v1/mst/print-templates`.

#### Nhóm Nghiệp vụ Cốt lõi, Đóng gói 4 cấp, Thu hồi & Chống giả (Wave 1–3)
- `POST /api/v1/inv/gen-times` & `/{no}/approve` & `/{no}/issue-to-line`: Lệnh sinh tem crypto-random & cấp phát dây chuyền.
- `POST /api/v1/inv/broken-stamps` & `/{no}/approve`: Ghi nhận tem rách vỡ, chuyển trạng thái `BROKEN_VOID`.
- `POST /api/v1/serial-balance/pack-pallet` & `POST /api/v1/serial-balance/unpack`: Đóng ghép Thùng → Pallet SSCC-18 và Tháo gỡ / Tái đóng gói (`Disaggregate`) có ghi CTE EPCIS.
- `POST /api/v1/inv/req-out` & `/{no}/approve` & `/{no}/dispatch`: Yêu cầu xuất kho → Phê duyệt → Quét xuất đối chiếu (có kiểm tra `QtyVariance`).
- `POST /api/v1/inv/transfer`: Điều chuyển giữa **mọi cặp kho nguồn → kho đích** (bỏ hardcode `HUNGYEN`), hỗ trợ trạng thái `IN_TRANSIT` và xác nhận `POST /api/v1/inv/transfer/{no}/receive` tại kho nhận.
- `POST /api/v1/inv/in-fg/{docNo}/reverse` & `POST /api/v1/inv/out-fg/{docNo}/reverse`: Đảo phiếu đã duyệt có kiểm soát kỳ khóa sổ (`Inv_PeriodLock`).
- `POST /api/v1/inv/stocktakes` & `/{no}/reconcile`: Kiểm kê tồn kho theo Serial/Thùng và tự sinh bút toán xử lý chênh lệch.
- `POST /api/v1/inv/rma` & `/{no}/inspect`: Tiếp nhận hàng trả đại lý / hàng thu hồi về kho cách ly.
- `POST /api/v1/recalls`, `GET /api/v1/recalls/{id}/impact-preview`, `POST /api/v1/recalls/{id}/approve`, `POST /api/v1/recalls/{id}/close`: Chiến dịch Thu hồi phân tầng kèm Cascade Lock & CAPA.
- `GET /api/v1/alerts/anti-counterfeit` & `PUT /api/v1/alerts/anti-counterfeit/{id}/resolve`: Quản trị cảnh báo quét trùng / nghi giả / lấn vùng.
- `GET /api/v1/epcis/events/{code}` & `POST /api/v1/nbc/sync`: Xuất chuỗi sự kiện chuẩn EPCIS 2.0 JSON-LD & đồng bộ Cổng TTQG.

#### Nhóm Báo cáo BI mới (Wave 2–3)
- `GET /api/v1/reports/inventory-valuation` (+ `/export.xlsx` & `/export.pdf`)
- `GET /api/v1/reports/stamp-lifecycle-yield`
- `GET /api/v1/reports/dispatch-doubt-variance`
- `GET /api/v1/reports/anti-counterfeit-heatmap`
- `GET /api/v1/reports/recall-effectiveness`
- `GET /api/v1/reports/stock-aging-fefo`
- `GET /api/v1/reports/dealer-sell-through`
- `GET /api/v1/reports/compliance-audit`

### 6.3. Danh sách Trang React SPA Bổ sung & Lộ trình 3 Wave Triển khai

```mermaid
flowchart LR
    W1["Wave 1: Fix Rủi ro Chí mạng & React Purity (Tuần 1-3)"] --> W2["Wave 2: Hoàn thiện Master, Kho nâng cao & EPCIS (Tuần 4-7)"]
    W2 --> W3["Wave 3: Chống giả Rule Engine, BI Tài chính & Cổng TTQG (Tuần 8-10)"]
```

| Wave | Mục tiêu trọng tâm | Hạng mục DB & Backend | Hạng mục React SPA (100% Pure React) | Tiêu chí nghiệm thu (Definition of Done) |
|---|---|---|---|---|
| **Wave 1: Vá lỗ hổng Chí mạng, Bảo mật & 100% React Purity** | Bịt ngay các lỗi mất an toàn dữ liệu kho, lọt hàng thu hồi, RBAC giả & xóa toàn bộ UI Razor/HTML tĩnh. | 1. Bắt buộc chặn `FlagRecall='1'`, `FlagNG='1'`, `BlockStatus!='0'` trong `CreateInvOutFG`, `ParseOutInv`, `ParseOutInvMove`.<br>2. Sửa bug `CreateInvOutFG` đánh dấu `FlagSales='1'` khi `PENDING`; sửa lệch `FormOutType` ở `SaveOutInvAsync`.<br>3. Bọc `BeginTransactionAsync`, bỏ `Math.Max(0, ...)` kẹp âm thầm.<br>4. Bật `PermissionAuthorizationFilter` nối `SysAccess`, hash `PasswordHash`, ẩn `SecretNo` khỏi `ToSerialDto`.<br>5. Chuyển `PublicTrace`, `BrandPin`, `Contact` thành route React public (`/p/trace`, `/p/warranty`, `/p/contact`); **xóa 53 `.cshtml` & 41 `wwwroot/screens/*.html`**. | 1. Nâng cấp `Ui.jsx`: `usePagination` & `<Pagination />` hỗ trợ chọn **`15 / 25 / 50` dòng/trang** thống nhất 100% bảng.<br>2. Gắn phân quyền nút/route theo `currentUser.moduleCodes` + bỏ toàn bộ `actor: 'admin'` hardcode.<br>3. Cập nhật link trong `App.jsx` và drawers trỏ hoàn toàn vào route React public (0 mở tab `.cshtml`).<br>4. Thêm checkbox đồng ý Luật BVDLCN trên trang Kích hoạt PIN. | 0 tệp `.html` màn hình tĩnh, 0 `.cshtml` UI; 0 API nhạy cảm mở ẩn danh; test tự động chứng minh hàng `RECALLED` / `NG` bị chặn 100% ở mọi đường xuất kho; không lọt `SecretNo`. |
| **Wave 2: Lõi Chuỗi cung ứng, Master đầy đủ & Khép kín Kho** | Hợp nhất GS1 + Kho Serial, hoàn chỉnh đóng gói Pallet SSCC, điều chuyển đa kho, đảo phiếu, tem hỏng và đủ màn hình Master. | 1. Hợp nhất `TraceUnit` & `InvInventoryBalanceSerial` ghi `TraceEvent` thật cho mọi giao dịch kho/đóng gói.<br>2. Mở khóa `SaveOutInvMoveAsync` cho mọi cặp kho + trạng thái `IN_TRANSIT` & nhận hàng.<br>3. Thêm luồng `InvF_ReqInvOut`, `InvF_BrokenStamp`, `InvF_Stocktake`, `InvF_ReturnRMA`, `Reversal`, `Inv_PeriodLock`.<br>4. CRUD cho 9 bảng danh mục sẵn có + 7 bảng Master mới (`GLN`, `WorkShop/Line/Shift`, `PackagingSpec`, `Supplier`, `BOM`, `MarketArea`, `TempPrint`).<br>5. Thêm `Inv_GenTimes` sinh PIN ngẫu nhiên mật mã & đóng/tháo Pallet SSCC. | 1. Thêm các trang React mới vào Sidebar:<br>- `/mst-part-catalog` (5 tab Loại/ĐVT/VL/Brand/BH)<br>- `/mst-gln`, `/mst-production-lines`, `/mst-packaging-spec`, `/mst-suppliers`, `/mst-bom`, `/mst-market-areas`, `/mst-stamp-templates`, `/mst-err-map`, `/sys-users`<br>- `/gen-times-broken` (Lệnh sinh/in tem & Tem hỏng)<br>- `/req-out-transfer` (Yêu cầu xuất & Điều chuyển 2 pha)<br>- `/stocktake-rma` (Kiểm kê & Trả hàng RMA)<br>2. Nâng cấp `SerialScanWorkspacePage` thêm chế độ `Ghép Pallet SSCC` và `Tháo gói / Unpack`. | 100% bảng Master trong DB đều có màn CRUD React đủ cột + tìm kiếm + phân trang `15/25/50` + Xuất Excel/PDF; mọi phiếu đã duyệt đều có luồng Đảo phiếu sạch sẽ; điều chuyển được giữa mọi kho. |
| **Wave 3: Thu hồi Chiến dịch, Chống giả Telemetry, BI Tài chính & Tích hợp Hệ sinh thái** | Đưa MiniTrace lên chuẩn Enterprise vận hành thực tế, phân tích tài chính-rủi ro & sẵn sàng kết nối hệ sinh thái + Cổng TTQG. | 1. Xây dựng `RecallCampaign` (Impact Preview + Duyệt 2 cấp + Cascade Block + RMA đối soát tỷ lệ thu hồi + CAPA).<br>2. Triển khai `ScanTelemetryLog` + Rule Engine phát hiện `SUSPECT_CLONE` & `TERRITORY_DIVERSION` + Rate Limiter.<br>3. API 8 báo cáo BI (Giá trị tồn/COGS, Aging/FEFO, Yield/Broken, Doubt Variance, Heatmap lấn vùng, Sell-Through, Recall SLA, Audit Trail) + xuất `ClosedXML` / `PdfSharpCore`.<br>4. API EPCIS 2.0 JSON-LD, Sync đầy đủ `MiniPIM`/`MiniWMS`/`QinvoiceLite` và hàng đợi `Nbc_SyncOutbox`. | 1. Trang `/recalls` (Trung tâm Điều hành Chiến dịch Thu hồi & CAPA).<br>2. Trang `/anti-counterfeit` (Giám sát Quét nghi giả & Bản đồ lấn vùng).<br>3. Nâng cấp `DashboardPage` & `ReportsPage` bổ sung đủ 8 tab báo cáo BI có biểu đồ trực quan, bộ lọc đa chiều, Drill-down Drawer và nút Xuất Excel/PDF trên từng màn hình. | Truy vết ngược/xuôi 1 lô hàng trả kết quả phạm vi đại lý & khách hàng < 3 giây; Dashboard hiển thị giá trị tồn kho, cảnh báo lấn vùng và tỷ lệ thu hồi real-time; 0 rò rỉ dữ liệu PII; vượt qua kiểm định Live Chrome `1440×900` không lỗi tràn ngang hay HTTP >= 400. |
