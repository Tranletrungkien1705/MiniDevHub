# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ DOANH NGHIỆP (ENTERPRISE BUSINESS BLUEPRINT) — MINIMOBILE

> **Hệ thống:** MiniMobile — Cổng Điều hành Dịch vụ, Hội viên Loyalty & Showroom 360° (`Hyundai Me · Mobile Ops`)
> **Đối tượng tham chiếu nguồn:** `2019.3.HTC.TV.MobileApp`
> **Kiến trúc mục tiêu:** 100% Pure React 18 SPA (Vite) + .NET 8 WebAPI / EF Core (PostgreSQL Neon & SQLite) + MiniSSO OIDC + ClosedXML & QuestPDF
> **Ngày lập hồ sơ:** 08/12/2026

---

## MỤC LỤC

1. [Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái (End-to-End Business Flows)](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc (1:1 Columns, CRUD, Phân trang 15/25/50, Excel/PDF)](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC Roles), Quy tắc Tự động hóa & Kiểm soát Rủi ro / Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA Pages — Wave 1/2/3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-123)

---

## SECTION 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1. Thống kê chính xác mã nguồn hiện tại (`MiniMobile`)

Qua kiểm toán trực tiếp toàn bộ mã nguồn backend (`Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/Seeder.cs`, `Program.cs`, `Controllers/*.cs`, `Services/*.cs`) và frontend (`clientapp/src/**`, `wwwroot/**`):

| Hạng mục kỹ thuật | Số lượng thực tế | Chi tiết kiểm đếm từ mã nguồn |
|---|---|---|
| **Thực thể CSDL (`DbSet` trong `AppDbContext`)** | **25 thực thể** | 1. `Ser_App` (14 bản ghi mẫu)<br>2. `Dls_DealCustomer` (12)<br>3. `Ser_RO` (14)<br>4. `Crd_Card` (12)<br>5. `Mst_CardType` (3)<br>6. `Crd_CardTransaction` (14)<br>7. `Mst_Program` (8)<br>8. `Crd_Member` (12)<br>9. `Crd_MemberDiscountTransaction` (8)<br>10. `Mst_RankPolicy` (3)<br>11. `Crd_Card_CalcRank` (12)<br>12. `Req_MemberRegister` (12)<br>13. `Req_MemberRegisterAttachFile` (36)<br>14. `HTCWeb_News` (8)<br>15. `HTCTablet_News` (4)<br>16. `HTCWeb_LocationDiscount` (5)<br>17. `HTCWeb_PriceOption` (5)<br>18. `HTCWeb_Product` (9)<br>19. `HTCWeb_Property` (5)<br>20. `HTCWeb_Version` (12)<br>21. `HTCWeb_Spec` (3)<br>22. `HTCWeb_SpecDetail` (10)<br>23. `HTCWeb_Color` (10)<br>24. `Ser_WarrantyClaim` (5)<br>25. `Ser_CsatReview` (6) |
| **API Controllers & Endpoints** | **6 Controller + 4 Minimal API = 66 actions (67 route bindings)** | - `Program.cs`: 4 routes (`/healthz`, `/api/auth/login`, `/api/me`, `/api/home`)<br>- `AppointmentServiceController.cs`: 8 routes (2 Gateway POST + 6 REST)<br>- `MembershipController.cs`: 6 routes (2 Gateway POST + 4 REST)<br>- `HTCReportController.cs`: 14 Gateway POST routes<br>- `HtcHmobileController.cs`: 5 Gateway POST routes<br>- `MobileOpsController.cs`: 25 actions / 26 route bindings (`dashboard` map 2 URL)<br>- `ExportController.cs`: 4 routes (`mobile.xlsx`, `mobile.pdf`, `table.xlsx`, `table.pdf`) |
| **Màn hình React SPA (`clientapp/src/pages/`)** | **8 Page Components / 22 Sub-Routes trong Sidebar** | 1. `DashboardPage.jsx` (`dashboard`)<br>2. `AppointmentsPage.jsx` (`appointments`)<br>3. `MembershipRegisterPage.jsx` (`memberships`)<br>4. `ServiceOpsPage.jsx` (`service-ops`: 6 sub-tabs)<br>5. `LoyaltyPage.jsx` (`loyalty`: 5 sub-tabs)<br>6. `SalesReportsPage.jsx` (`sales-reports`: 2 sub-tabs + 14 tab con báo cáo)<br>7. `ShowroomWebPage.jsx` (`showroom`: 5 sub-tabs)<br>8. `SsoGatewayPage.jsx` (`sso-gateway`) |
| **Tồn dư HTML tĩnh vi phạm chuẩn Pure React SPA** | **1 trang HTML tĩnh + JS/CSS rời** | `wwwroot/screens/index.html`, `wwwroot/htc-common.js`, `wwwroot/htc-common.css` — được gắn link trực tiếp tại `DashboardPage.jsx:449` (`Cổng WebAPI (Index 1:1)`) và nhãn `port 1:1 Index.cshtml` ngay trên tiêu đề trang chủ. |
| **Thành phần UI dùng chung (`clientapp/src/components/`)** | **4 components** | `DataTable.jsx` (cố định `pageSize`, **thiếu tùy chọn 15/25/50**), `DetailDrawer.jsx`, `EnterprisePrimitives.jsx`, `PickerModal.jsx` |

### 1.2. Điểm trưởng thành nghiệp vụ (Business Maturity Score): **4.2 / 10**

| Trụ cột đánh giá | Điểm /10 | Lý do chấm điểm thực tế |
|---|---:|---|
| 1. Mô hình dữ liệu & Hợp đồng JSON | 6.5 | Port đủ 1:1 DTOs và 25 bảng nghiệp vụ chính, hỗ trợ PostgreSQL + SQLite idempotent. Tuy nhiên **thiếu bảng chi tiết RO (công/phụ tùng), bảng Master đại lý/CVDV/tỉnh-huyện/dịch vụ, bảng lịch sử chuyển trạng thái & bảng Outbox/Thông báo**. |
| 2. Luồng nghiệp vụ & Máy trạng thái | 3.0 | Chạy được happy-path tạo và bấm nút đổi trạng thái từng bảng, nhưng **tách rời hoàn toàn**: chuyển lịch hẹn sang RO không khóa/gắn `AppNo`, đóng RO không tự tích điểm/giảm giá/nhắc bảo dưỡng, tiêu điểm & dùng ưu đãi **không kiểm tra quota và hiệu lực**, trạng thái RO/Hẹn/Hội viên có thể nhảy cóc hoặc xóa cứng tùy ý. |
| 3. Quản trị Master Data | 3.0 | Danh mục Đại lý (5 dòng) & CVDV (3 dòng) **hardcode cứng trong `MobileOpsController.GetPickers()`**. Hạng thẻ, Chính sách hạng, Danh mục xe 12 phiên bản/thông số/màu 360°, Biểu phí khu vực **hoàn toàn chỉ đọc (Read-only)**, không có UI CRUD. |
| 4. Báo cáo Quản trị & BI | 3.5 | 14 endpoints `HTCReport` thực chất chỉ là **truy vấn liệt kê thô (raw list dump)** lọc theo `FromDate/ToDate/Count`, chưa có tổng hợp doanh thu xưởng, biên lợi nhuận, tỷ lệ giữ chân khách, nợ điểm Loyalty, hiệu suất SLA hay tỷ lệ chuyển đổi Showroom. |
| 5. Phân quyền RBAC & Bảo mật API | 1.5 | **0/6 Controller gắn `[Authorize]`**. Bất kỳ request ẩn danh nào cũng gọi được `DELETE /api/ops/*`, `PUT /api/ops/cards/{cardNo}/add-points`, `POST /sync-dms`. Không phân tách dữ liệu theo `DealerCode` (đại lý A sửa/xóa được dữ liệu đại lý B). |
| 6. Tuân thủ & Chống gian lận 2026 | 3.5 | Xuất được PDF Unicode/Excel binary thật và có guard tương thích ngày tháng, nhưng **thiếu tính 0% LPTB cho xe điện (IONIQ 5)**, thiếu consent log Nghị định 13/2023/NĐ-CP & ẩn mã CCCD, thiếu đối soát HĐĐT TT78/NĐ70 và thiếu phê duyệt Maker-Checker khi cộng/hủy điểm. |

### 1.3. Chẩn đoán tàn nhẫn: Tại sao nghiệp vụ hiện tại quá mỏng (Thin/Shallow)?

1. **Vỡ vụn liên thông giữa 5 phân hệ (Zero Inter-Module Orchestration):**
   - `AppointmentsPage` chuyển lịch hẹn sang RO (`convertAppToRo`) chỉ tạo mới một dòng `Ser_RO` độc lập; `SerRoEntity` **không có cột `AppNo`**, và `Ser_App` **không chuyển sang trạng thái `CHECKED_IN / CONVERTED`**. Hậu quả: một lịch hẹn có thể bị bấm "Chuyển sang Xưởng RO" lặp lại 10 lần sinh ra 10 RO rác.
   - `ServiceOpsPage` chuyển `Ser_RO` sang `FNS` (Giao xe) hoặc `PAID` (Thanh toán) **không tự động gọi nghiệp vụ Loyalty**: không cộng điểm vào `Crd_Card`, không ghi nhận giao dịch tích điểm/chiết khấu vào `Crd_CardTransaction` & `Crd_MemberDiscountTransaction`, không tăng `QtyVisitAvail` trên `Crd_Member`, và không cập nhật dự báo hạng `Crd_Card_CalcRank`.
   - `MembershipController.SyncRegisterToDms` gán cứng trong C#: thẻ luôn là `SILVER`, điểm thưởng luôn là `100`, mục tiêu luôn `2 lượt / 600 điểm`, **bỏ qua hoàn toàn** bảng `Mst_RankPolicy` & `Mst_Program`, đồng thời **không thưởng điểm giới thiệu** cho `MemberNoIntro` dù người dùng đã chọn hội viên giới thiệu trên form!

2. **Máy trạng thái "mở toang" & Thiếu cơ chế Ngoại lệ / Hoàn tác (No State Guard, No Void/Reversal):**
   - `AppointmentServiceController.ConfirmServiceApp` cho phép xác nhận lại một lịch hẹn đã hủy (`AppStatus = '0' -> '2'`). `CreateServiceApp` không kiểm tra trùng lịch, không kiểm tra năng lực khoang xưởng/CVDV theo khung giờ (`AppTime`), cho phép đặt hẹn trong quá khứ hoặc mã đại lý/biển số không hợp lệ, và bỏ rơi hoàn toàn 2 model đặt phụ tùng/hạng mục dịch vụ có sẵn trong hệ thống nguồn (`AppPartItems`, `AppServiceItems`).
   - `MobileOpsController.UpdateRepairOrderStatus` cho phép chuyển `CRE -> PAID` hoặc đảo ngược `PAID -> CRE` không cần điều kiện thanh toán, không cần checklist kiểm tra cuối (`CEND`), và không có cơ chế **Phát sinh báo giá bổ sung (Supplementary Quote Approval)** khi xe đang sửa (`INGA`) phát hiện hỏng hóc thêm cần khách xác nhận qua App Hyundai Me.
   - `UpdateWarrantyClaimStatus` cho phép nhảy từ `PENDING` thẳng sang `SETTLED` hoặc từ `REJECTED` hồi sinh thành `SETTLED` mà không cần biên bản thẩm định hãng/bảo hiểm, thiếu chứng từ ảnh hư hỏng và thiếu đối soát với `InsurancePrice` trên `Ser_RO`.
   - Mọi màn hình đều dùng **Xóa cứng (`DELETE` physical row)** làm mất dấu kiểm toán và sinh bản ghi mồ côi (`Ser_WarrantyClaim`, `Ser_CsatReview` trỏ tới `ROID` đã xóa).

3. **Lỗ hổng nghiêm trọng trong động cơ Loyalty & Khuyến mãi:**
   - `MobileOpsController.AddCardPoints` cho phép truyền số âm (`Points < 0`) mà không kiểm tra `PointAvail >= 0`, cũng không kiểm tra `CardStatus == "ACTIVE"`.
   - `MobileOpsController.RedeemCardPoints` không kiểm tra hạn thẻ (`EffDateEnd`), dùng tỷ lệ quy đổi cố định `1 điểm = 1.000 đ` thay vì đọc từ tham số hệ thống `Mst_Param` (`UNITPOINTTOMONEY`), và ngay trên UI (`LoyaltyPage.jsx:960`) hiển thị nhầm `PointsInThePeriod` thay vì `PointAvail`!
   - `MobileOpsController.UseBenefit` (`POST /api/ops/benefits/use`) **không kiểm tra**: (a) hạng thẻ của khách có khớp `Mst_Program.CardType` hay không, (b) dòng xe có khớp `Mst_Program.ModelCode`, (c) chương trình còn hiệu lực (`FlagActive == "1"` và trong khoảng `EffDateStart..EffDateEnd`), (d) **tổng số lần đã sử dụng (`SUM(QtyPrUsed)`) có vượt hạn mức `Mst_Program.Qty`**!
   - `HTCReportController.GetExpirationPoints` hoàn toàn không tính điểm sắp hết hạn dựa trên `PointExpiryDTime` của từng lô điểm trong `Crd_CardTransaction`, mà chỉ lọc `Crd_Card.PointAvail > 0`.
   - **Thiếu quy trình Đảo/Hủy giao dịch điểm (Point Reversal / Refund)** khi hủy hóa đơn RO hoặc khi cộng điểm sai.

4. **Mô hình Showroom, Bán xe & CSAT hời hợt:**
   - `Ser_RO` gộp toàn bộ giá dịch vụ thành 1 dòng scalar (`Price * Quantity * Factor * (1 + VAT/100)`), không tách được **Tiền công lao động (Labor)** và **Phụ tùng/Vật tư (Parts)** để xuất kho (`MiniWMS`) hay tính chiết khấu khác nhau theo hạng thẻ.
   - `ShowroomWebPage.jsx` **thiếu nút Xuất Excel/PDF ngay tiêu đề trang**, bảng Ảnh 360° chỉ hiển thị cột chữ link ảnh không có trình xoay 360° thực sự, dự toán giá lăn bánh áp cứng thuế trước bạ theo tỉnh **bỏ quên chính sách miễn 100% lệ phí trước bạ cho xe thuần điện (như IONIQ 5)** theo Nghị định 51/2025/NĐ-CP (hiệu lực đến 28/02/2027), và **không có luồng Đặt lịch lái thử (`TestDrive`) / Lưu Báo giá (`CRM_Quotation`)** dù `HTCWeb_Product` có cột `HasTestDrive`.
   - `Ser_CsatReview` cho phép đánh giá lặp vô hạn trên 1 RO, cho phép đánh giá cả RO chưa giao xe (`CRE`) hoặc RO làm lại (`IsReRepair = '1'`), và **không tự động sinh Ticket Xử lý Khiếu nại SLA** khi điểm đánh giá `<= 3.0 sao`.

5. **Kiểm soát hệ thống, RBAC & Kiến trúc SPA chưa triệt để:**
   - Thiếu hoàn toàn `[Authorize]` trên các API vận hành, thiếu phân tách phạm vi đại lý (`DealerScope`), thiếu cơ chế **Transactional Outbox** cho webhook đẩy ngược trạng thái về ứng dụng di động Hyundai Me và đồng bộ DMS.
   - `DataTable.jsx` chưa có chọn kích thước trang **`15 / 25 / 50` dòng/trang** và chưa hiển thị định dạng chuẩn `Trang X / Y · Tổng N bản ghi`.
   - Vẫn còn `wwwroot/screens/index.html` + `htc-common.js` gắn link từ Dashboard React.

---

## SECTION 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1. Sơ đồ Luồng Vận hành Tổng thể End-to-End (Mermaid Flowchart)

```mermaid
flowchart TD
    %% 1. SHOWROOM & LEAD
    A["Khách hàng xem Showroom 360° & Dự toán Lăn bánh<br/>(ICE vs EV 0% LPTB)"] -->|"Đặt Lái thử / Lưu Báo giá"| B["Lead & Test Drive Request<br/>(NEW -> CONFIRMED -> COMPLETED)"]
    B -->|"Chốt ký Hợp đồng"| C["Hợp đồng Bán xe (Dls_DealCustomer)<br/>ACTIVE -> DELIVERED"]
    C -->|"Tự động kích hoạt"| D["Tích điểm Mua xe & Gợi ý ĐK Hội viên<br/>(Mst_Program: SALES / BUYCARADD)"]

    %% 2. MEMBERSHIP eKYC
    D --> E["Hồ sơ ĐK Hội viên (Req_MemberRegister)<br/>PENDING (eKYC CCCD + Đăng ký xe)"]
    E -->|"Thiếu/Sai giấy tờ"| E_REJ["REJECT / CANCEL<br/>(Bắt buộc Lý do -> Webhook App)"]
    E -->|"Hợp lệ & Không trùng VIN/CCCD"| E_APP["APPROVE (CVDV / Admin Đại lý)"]
    E_APP -->|"Đồng bộ DMS + Outbox"| F["FINISH & Phát hành Thẻ (Crd_Card)<br/>+ Cộng điểm Referral cho MemberNoIntro"]

    %% 3. BOOKING & WORKSHOP RO
    K["Khách đặt Hẹn Dịch vụ (Ser_App)<br/>Chọn Đại lý, Khung giờ, CVDV, Phụ tùng dự kiến"] -->|"Check Bay Capacity & Recall VIN"| K1{"Còn slot khoang<br/>& không trùng lịch?"}
    K1 -->|"Hết slot"| K_WAIT["WAITLIST / Đề xuất giờ kế tiếp"]
    K1 -->|"Khả dụng"| K_PEN["PENDING (Status='1')<br/>Gửi SMS/Zalo xác nhận"]
    K_PEN -->|"SLA > 30p chưa xác nhận"| K_ESC["Cảnh báo Điều phối viên Xưởng"]
    K_PEN -->|"Xác nhận lịch"| K_CONF["CONFIRMED (Status='2')"]
    K_CONF -->|"Hủy / Không đến (No-Show)"| K_CANC["CANCEL ('0') / NO_SHOW"]
    K_CONF -->|"Check-in Tiếp nhận xe tại Xưởng"| R1["Lệnh Sửa chữa RO (Ser_RO: CRE)<br/>Gắn khóa AppNo -> CHECKED_IN"]

    %% 4. RO EXECUTION & SUPPLEMENTARY APPROVAL
    R1 -->|"Xuất phụ tùng (MiniWMS) & Lên KTV"| R2["INGA — Đang sửa chữa"]
    R2 -->|"Phát sinh hạng mục ngoài dự toán"| R2_SUP{"Khách duyệt phát sinh<br/>qua App / OTP?"}
    R2_SUP -->|"Chờ duyệt / Tạm ngưng"| R2_PAUSE["PAUSED (FlagPause='1')"]
    R2_PAUSE -->|"Khách duyệt"| R2
    R2 -->|"Hoàn tất sửa chữa"| R3["RPRD — Sửa xong"]
    R3 -->|"KTV trưởng nghiệm thu QC"| R4{"Đạt QC Checklist?"}
    R4 -->|"Lỗi QC"| R2
    R4 -->|"Đạt chuẩn (CEND)"| R5["CEND — Kiểm tra cuối & Xuất xưởng"]

    %% 5. CLAIM / BILLING / LOYALTY / CSAT
    R2 -->|"Hạng mục Bảo hành / Bảo hiểm"| W1["Hồ sơ Claim (Ser_WarrantyClaim)<br/>DRAFT -> SUBMITTED -> APPROVED -> SETTLED"]
    W1 -->|"Khấu trừ phần BH trả"| R5
    R5 -->|"Áp Chiết khấu Hạng thẻ & Đổi điểm"| R6["FNS -> PAID (Khóa sổ & Phát hành HĐĐT QinvoiceLite)"]
    R6 -->|"Auto Post Loyalty Engine"| L1["Cộng điểm SERVICE (Crd_CardTransaction)<br/>+ Ghi Crd_MemberDiscountTransaction<br/>+ Cập nhật Crd_Card_CalcRank"]
    R6 -->|"Lập lịch tự động +6 tháng / +5.000 km"| REM["Tạo Nhắc Bảo dưỡng (Ser_ServiceReminder)<br/>T-14 / T-3 / T0 ngày qua Zalo ZNS"]
    R6 -->|"Chỉ mời nếu IsReRepair='0'"| CSAT["Khảo sát CSAT (Ser_CsatReview)"]
    CSAT -->|"Rating <= 3.0 sao"| VOC["Tự động mở Ticket Khiếu nại VOC<br/>(SLA xử lý < 4 giờ)"]
```

### 2.2. Đặc tả chi tiết 7 Luồng Nghiệp vụ Cốt lõi & Xử lý Ngoại lệ

#### Luồng 1: Đặt hẹn Dịch vụ Thông minh & Điều phối Khoang Xưởng (`Ser_App`)
1. **Đầu vào bắt buộc:** Khách hàng chọn Đại lý (`Mst_Dealer`), xe (theo biển số/VIN từ `Dls_DealCustomer` hoặc nhập mới), loại dịch vụ (`Mst_ServiceCatalog`), phụ tùng dự kiến cần giữ kho (`Ser_AppPart` — khôi phục từ `AppPartItems` legacy), ngày hẹn (`AppDateTime >= Today`), khung giờ (`AppTime`), và CVDV phụ trách (`Mst_ServiceAdvisor`).
2. **Kiểm tra ràng buộc thời gian thực (Validation Gates):**
   - **Kiểm tra chiến dịch triệu hồi (VIN Recall):** Đối chiếu `VIN` với bảng `Mst_RecallCampaign` (nếu có triệu hồi kỹ thuật đang mở, tự động gắn cảnh báo đỏ và thêm hạng mục kiểm tra miễn phí vào `CusRequest`).
   - **Kiểm tra năng lực khoang xưởng & CVDV:** Tính `ActiveBookings = COUNT(Ser_App WHERE DealerCode = X AND AppDate = D AND AppTime = T AND AppStatus IN ('1','2'))`. Chặn hoặc đưa vào `WAITLIST` nếu `ActiveBookings >= Mst_Dealer.BaysPerSlot` hoặc CVDV đang bận lịch khác cùng giờ.
   - **Chống đặt trùng:** Cấm tạo 2 phiếu `AppStatus IN ('1','2')` cho cùng 1 `PlateNo` trong cùng ngày.
3. **Máy trạng thái `Ser_App`:**
   - `1 (PENDING)` → `2 (CONFIRMED)` (qua CVDV xác nhận thủ công hoặc tự động nếu slot rảnh & khách VIP Platinum).
   - `2 (CONFIRMED)` → `3 (CHECKED_IN)` (CHỈ khi chuyển đổi thành `Ser_RO` và ghi khóa `Ser_App.ConvertedRONo = RO.RONo` — cấm convert lần 2).
   - `1 | 2` → `0 (CANCELED)` (bắt buộc nhập `CancelReason` & `CancelBy`; giải phóng ngay slot khoang xưởng và hủy giữ kho phụ tùng).
   - `2 (CONFIRMED)` → `4 (NO_SHOW)` (tự động bởi job nếu quá `AppTime + 60 phút` chưa check-in; ghi nhận vào lịch sử tín nhiệm đặt hẹn của khách).
4. **SLA Leo thang:** Nếu `AppStatus == '1'` quá **30 phút** trong giờ hành chính mà đại lý chưa xác nhận → đẩy cảnh báo lên Quản đốc Xưởng (`WorkshopManager`) và gửi thông báo trên Notification Center.

#### Luồng 2: Đăng ký Hội viên, Thẩm định eKYC & Đồng bộ DMS (`Req_MemberRegister`)
1. **Tiếp nhận & Upload chứng từ thực:** Khách đăng ký qua App Hyundai Me hoặc nhân viên đại lý nhập tại quầy. Bắt buộc tối thiểu 1 ảnh CCCD (`ID`) và 1 ảnh Đăng ký xe (`VEHICLE`) tải lên kho lưu trữ đối tượng (hoặc Local Storage/Blob với kiểm tra MIME `image/jpeg, image/png, application/pdf`, dung lượng `<= 10MB`).
2. **Kiểm tra chống trùng lặp & Sở hữu xe:**
   - Kiểm tra `VIN` chưa gắn với thẻ `ACTIVE` của người khác (trừ trường hợp **Chuyển nhượng chủ xe cũ → chủ xe mới**: kích hoạt quy trình thu hồi/khóa thẻ gắn `VIN` cũ hoặc yêu cầu xác minh giấy bán xe/công chứng).
   - Xác thực `MemberNoIntro` (nếu có): phải là thẻ `ACTIVE` khác với số CCCD người đăng ký (chống tự giới thiệu gian lận điểm).
3. **Máy trạng thái `Req_MemberRegister`:**
   - `PENDING` → `APPROVE` (CVDV / Nhân viên CSKH kiểm tra ảnh CCCD/Đăng ký xe hợp lệ) hoặc `REJECT` (bắt buộc `RejectReason`, giữ nguyên hồ sơ để khách bổ sung ảnh và gửi lại `PENDING`).
   - `PENDING` → `CANCEL` (chỉ trước khi `APPROVE`/`FINISH`).
   - `APPROVE` → `FINISH` (qua tác vụ `SyncRegisterToDms` bọc trong **Database Transaction**):
     1. Tạo `Crd_Card` với hạng khởi tạo đọc từ `Mst_RankPolicy` (hoặc nâng thẳng `GOLD`/`PLATINUM` nếu đối chiếu `Dls_DealCustomer` thấy khách mua dòng xe hạng sang như Palisade/IONIQ 5/Santa Fe theo chính sách `BUYCARNEW`).
     2. Tạo `Crd_Member` và `Crd_Card_CalcRank`.
     3. Ghi `Crd_CardTransaction` cộng điểm chào mừng theo `Mst_Program` (`ProgramType = 'WELCOME' / 'BUYCARNEW'`).
     4. Nếu có `MemberNoIntro` hợp lệ → ghi thêm `Crd_CardTransaction` (`DealPointType = 'INTRODUCTION'`) cộng điểm thưởng cho người giới thiệu theo `Mst_Program`.
     5. Đưa sự kiện trạng thái vào bảng `Sys_WebhookOutbox` để worker đẩy về Hyundai Me App kèm cơ chế Retry Exponential Backoff (tối đa 5 lần).
   - **Cấm tuyệt đối:** Không cho phép chuyển từ `FINISH` hoặc `REJECT`/`CANCEL` quay lại `APPROVE` hay `PENDING`, không cho `DELETE` hồ sơ đã `FINISH`.

#### Luồng 3: Tiếp nhận, Sửa chữa, Phát sinh Báo giá, QC & Đóng Sổ Xưởng (`Ser_RO`)
1. **Cấu trúc đa dòng (Header + Line Items):** Nâng cấp `Ser_RO` từ bản ghi phẳng thành **1 Header (`Ser_RO`) + N dòng chi tiết (`Ser_RODetail`)** phân loại rõ `LineType = 'LABOR' | 'PART' | 'SUBLET'`, liên kết trực tiếp mã dịch vụ (`Mst_ServiceCatalog`) và mã phụ tùng (`Mst_PartCatalog` / tồn kho `MiniWMS`).
2. **Máy trạng thái chặt chẽ (`Ser_RO`):**
   - `CRE (Tiếp nhận)` → `PRT (Chờ phụ tùng)` (nếu có dòng `PART` thiếu tồn kho, gửi yêu cầu giữ hàng sang `MiniWMS`) hoặc `INGA (Đang sửa)`.
   - `INGA (Đang sửa)` ↔ `HRO / PAUSED (Tạm dừng chờ duyệt phát sinh)`: Khi KTV phát hiện hư hỏng mới, CVDV lập **Phiếu Báo giá Bổ sung (`Ser_ROSupplement`)** kèm ảnh chụp thực tế, đẩy thông báo về App Hyundai Me để khách bấm **Xác nhận / Từ chối** (lưu log `CustomerApprovedAt`, kênh xác nhận OTP/App). Không được sửa hạng mục phát sinh nếu khách chưa duyệt!
   - `INGA` → `RPRD (Sửa xong)` → `CEND (Kiểm tra QC cuối cùng)`: KTV trưởng phải điền **Phiếu Kiểm tra chất lượng (`Ser_RoQcChecklist`)** (áp suất lốp, siết ốc bánh xe, vệ sinh khoang máy, không đèn báo lỗi). Nếu `QC_FAIL` → trả ngược về `INGA` và tăng bộ đếm `ReworkCount`.
   - `CEND` → `FNS (Giao xe)` → `PAID (Thanh toán & Khóa sổ)`:
     - Kiểm tra đã quyết toán/tính trừ phần bảo hiểm/bảo hành (`Ser_WarrantyClaim`), trừ chiết khấu hạng thẻ (`Crd_MemberDiscountTransaction`), trừ số tiền quy đổi từ điểm thưởng (`REDEEM`).
     - Tính tổng thanh toán cuối = $\sum(\text{Thành tiền sau CK} \times (1 + \text{VAT}\%)) - \text{Bảo hiểm trả} - \text{Bảo hành trả} - \text{Tiền quy đổi điểm}$.
     - Khi chuyển sang `PAID`: **Tự động khóa chỉnh sửa RO**, đồng bộ phát hành hóa đơn điện tử sang `QinvoiceLite` (lưu `EinvoiceNo`, `EinvoiceLookupCode`), cộng điểm tích lũy dịch vụ, cập nhật lịch nhắc bảo dưỡng tiếp theo, và mở khóa quyền gửi khảo sát CSAT (nếu `IsReRepair == "0"`).
3. **Luồng Hủy / Mở lại / Làm lại RO (Exception Handling):**
   - Hủy RO (`VOIDED`) chỉ được phép trước trạng thái `PAID` và bắt buộc có duyệt của Quản đốc Xưởng (`WorkshopManager`) kèm lý do; tự động hoàn trả đặt chỗ phụ tùng về `MiniWMS`.
   - Nếu RO đã `PAID` phát hiện sai sót → **KHÔNG ĐƯỢC XÓA hay sửa ngược**, mà phải lập **Phiếu Điều chỉnh / Hóa đơn điều chỉnh + Bút toán đảo điểm (`POINT_REVERSAL`)**.
   - Nếu xe quay lại trong vòng 15 ngày với lỗi cũ → lập RO mới đánh dấu `IsReRepair = "1"` liên kết `ParentRONo`, tự động cảnh báo Quản đốc và loại khỏi luồng mời khảo sát CSAT tự động (`GetCustomersUsedService` guard).

#### Luồng 4: Thẩm định & Quyết toán Bảo hành / Bảo hiểm (`Ser_WarrantyClaim`)
1. **Quy trình đầy đủ:** `DRAFT` → `PENDING (Gửi hãng/Bảo hiểm)` → `SURVEYING (Giám định viên kiểm tra)` → `APPROVED (Duyệt giá trị bồi thường)` → `SETTLED (Quyết toán công nợ)` hoặc `REJECTED (Từ chối)` / `SUPPLEMENTED (Yêu cầu bổ sung hồ sơ)`.
2. **Tích hợp liên module:**
   - Chọn được từ danh sách đối tác bảo hiểm (`Mst_InsurancePartner`: PVI, Bảo Việt, PTI, MIC...) hoặc chính sách bảo hành hãng (`Mst_WarrantyPolicy`).
   - Lưu bắt buộc bộ chứng từ ảnh hiện trường, ảnh số KM, biên bản giám định.
   - Khi chuyển `APPROVED`: tự động cập nhật ngược `InsurancePrice` (hoặc `WarrantyPrice`) vào `Ser_RO` liên kết (`ROID`) để trừ chính xác phần khách hàng phải tự trả (chỉ thu phần miễn thường + phần ngoài phạm vi bồi thường).

#### Luồng 5: Động cơ Loyalty — Tích điểm, Tiêu điểm, Đảo điểm & Xét hạng Tự động (`Crd_Card`, `Crd_CardTransaction`, `Mst_Program`, `Mst_RankPolicy`)
1. **Tích điểm tự động (`EARN`):**
   - Khi RO `PAID` hoặc Hợp đồng xe `DELIVERED`: Tra cứu `Mst_Program` đang `FlagActive = '1'` trong khoảng ngày hiệu lực, khớp `DealerCode` (hoặc `ALL`), `ModelCode` (hoặc `ALL`), `CardType`.
   - Công thức: $\text{PointEarn} = \lfloor \frac{\text{Doanh thu hợp lệ (sau CK, trước VAT)}}{\text{AmountUnit}} \times \text{PointRatio} \rfloor$.
   - Lưu theo từng **Lô điểm (Point Lot)** trong `Crd_CardTransaction` với `RemainingPoints`, `PointExpiryDTime` (tính từ ngày giao dịch + `VoucherExpireDays` hoặc +12 tháng theo chính sách hạng).
2. **Tiêu điểm an toàn (`REDEEM` — FIFO theo hạn sử dụng):**
   - Kiểm tra `CardStatus == "ACTIVE"` và `EffDateEnd >= Today`.
   - Kiểm tra `PointAvail >= PointsRedeem` và `PointsRedeem >= MinRedeemPoints` (ví dụ tối thiểu 50 điểm).
   - Quy đổi tiền theo `Mst_Param["UNITPOINTTOMONEY"]` (mặc định 1.000 VNĐ/điểm, không hardcode trong controller).
   - Khấu trừ theo thứ tự **lô điểm sắp hết hạn trước (FEFO)** để tối ưu lợi ích hội viên và tính chính xác `GetExpirationPoints`.
3. **Sử dụng Ưu đãi theo Suất (`UseBenefit`):**
   - Kiểm tra cứng: `Card.CardType == Program.CardType` (hoặc bậc cao hơn nếu `AllowHigherRank = true`), `Program.FlagActive == "1"`, trong khoảng `[EffDateStart, EffDateEnd]`, khớp `ModelCode`, và **`SUM(UsedQty trong kỳ) + QtyUsed <= Program.Qty`**!
4. **Phê duyệt Maker-Checker cho Điều chỉnh điểm thủ công (`MANUAL_ADJUST`):**
   - Mọi thao tác cộng/trừ điểm ngoài giao dịch RO/Deal (quà tặng sự kiện, xử lý khiếu nại, bù điểm) có giá trị `>= 500 điểm` phải đi qua trạng thái `PENDING_APPROVAL` do Quản lý CRM/Kế toán duyệt trước khi ghi vào `Crd_Card.PointAvail`.
5. **Động cơ Xét hạng Định kỳ & Nâng hạng tức thời (`Rank Evaluation Engine`):**
   - Chạy tức thời sau mỗi RO `PAID` (chỉ **nâng hạng** nếu vượt ngưỡng `PointUpBegin` hoặc `QtyVisitUpBegin`) và chạy job cuối kỳ (`QtyMonth = 12 tháng`) để xét **Giữ hạng (`KEEP`)** hoặc **Giáng hạng (`DOWN`)** theo `Mst_RankPolicy`, ghi log lịch sử vào bảng `Crd_RankHistory`.

#### Luồng 6: Showroom 360°, Dự toán Lăn bánh & Lái thử -> Hợp đồng Bán xe (`HTCWeb_*`, `Dls_DealCustomer`)
1. **Quản trị Catalog xe & 360° thực:** CRUD đầy đủ Dòng xe, Phiên bản, Thông số kỹ thuật, Đặc tính, Màu sắc + bộ ảnh 360° (upload/quản lý URL khung hình 1..36 góc).
2. **Động cơ Dự toán Giá lăn bánh chuẩn 2026:**
   - Phân biệt `FuelType` (`ICE` Xăng/Dầu, `HEV` Hybrid, `BEV` Thuần điện như **IONIQ 5**, **IONIQ 6**).
   - Áp dụng **Lệ phí trước bạ = 0%** cho xe ô tô điện chạy pin (`BEV`) theo **Nghị định 51/2025/NĐ-CP** (kéo dài ưu đãi đến 28/02/2027), đồng thời hỗ trợ giảm lệ phí trước bạ theo chiến dịch ưu đãi từng thời kỳ (`PromoStampDiscountRate`).
   - Tích hợp tính **Trả góp (EMI)** (tỷ lệ vay 20–80%, thời hạn 12–96 tháng, lãi suất năm) và nút **"Lưu Báo giá PDF & Gửi Zalo/Email khách" (`CRM_Quotation`)**.
3. **Đặt lịch Lái thử (`CRM_TestDrive`) & Chốt Hợp đồng (`Dls_DealCustomer`):**
   - Cho phép khách đặt lịch lái thử với các dòng xe có `HasTestDrive = 1`, chọn Đại lý + Xe Demo (`Mst_DemoVehicle`), xác nhận GPLX hợp lệ, check-in lái thử.
   - Chuyển đổi Báo giá / Lái thử → Hợp đồng bán xe `Dls_DealCustomer` (trạng thái `DRAFT -> SIGNED -> ALLOCATED_VIN -> DELIVERED -> CANCELED`), nối sang `MiniShowroom` / `MiniDMS` để giữ số khung VIN, và khi `DELIVERED` tự động đề xuất mở thẻ Loyalty.

#### Luồng 7: Khảo sát CSAT & Quản lý Khiếu nại Khách hàng (VOC / SLA Escalation)
1. Chỉ cho phép tạo `Ser_CsatReview` **1 lần duy nhất mỗi `ROID`**, bắt buộc RO ở trạng thái `FNS` hoặc `PAID`, và **`IsReRepair == "0"`**.
2. Nếu `Rating <= 3.0` (hoặc `ServiceSpeed == "Chậm trễ"`): **Tự động sinh Ticket VOC (`Ser_VocTicket`)** gán mức độ `HIGH`, giao cho Trưởng phòng CSKH (`CustomerCareLead`) & Giám đốc Dịch vụ (`ServiceDirector`) với SLA liên hệ lại khách hàng trong **4 giờ** và đóng nguyên nhân gốc rễ (Root Cause) trong **48 giờ**.

---

## SECTION 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

Tất cả các màn hình Master dưới đây **BẮT BUỘC** xây dựng bằng **100% React Component thuần** trong Sidebar (chia nhóm rõ ràng, có ô lọc nhanh), hỗ trợ đầy đủ: **Thêm / Sửa / Xóa mềm (Ngưng hoạt động `FlagActive = 0` — chặn xóa vật lý nếu phát sinh khóa ngoại)**, **Tìm kiếm đa cột**, **Lọc nâng cao**, **Phân trang chuẩn `15 / 25 / 50` dòng/trang (`Trang X / Y · Tổng N bản ghi`)**, **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên thanh công cụ**.

### 3.1. Danh mục Master Data còn thiếu hoặc chưa hoàn chỉnh (12 Màn hình)

| # | Mã màn hình & Bảng DB | Tình trạng hiện tại | Danh sách Cột Nghiệp vụ Bắt buộc (1:1) & Khóa ngoại (FK) |
|---:|---|---|---|
| 1 | **Đại lý 3S & Xưởng Dịch vụ** (`Mst_Dealer`) | **THIẾU HOÀN TOÀN** (đang hardcode 5 dòng trong `GetPickers`) | `DealerCode` (PK), `DealerName`, `DealerType` (3S/2S/1S), `ProvinceCode` (FK→`Mst_Province`), `ShowroomAddress`, `GarageAddress`, `TaxCode`, `DealerPhoneNo`, `GaragePhoneNo`, `DirectorName`, `GarageManagerName`, `ServiceBaysCount` (Số khoang sửa), `SlotsPerHour` (Công suất hẹn/giờ), `WorkingHoursJson`, `FlagDirect`, `FlagActive` |
| 2 | **Cố vấn Dịch vụ & KTV / Khoang xưởng** (`Mst_ServiceAdvisor`, `Mst_WorkshopBay`) | **THIẾU HOÀN TOÀN** (đang hardcode 3 CVDV trong `GetPickers`) | `AdvisorCode` (PK), `FullName`, `UserCode` (FK→`Sys_User`), `DealerCode` (FK→`Mst_Dealer`), `RoleType` (CVDV / KTV_TRUONG / KTV), `Specialty` (Động cơ / Điện-EV / Đồng sơn), `Phone`, `MaxDailyAppointments`, `CertificationLevel` (Hyundai Master/Expert), `FlagActive`. Bảng khoang: `BayCode`, `DealerCode` (FK), `BayType` (EM/GR/BP), `FlagActive` |
| 3 | **Địa giới Hành chính VN** (`Mst_Province`, `Mst_District`) | **THIẾU HOÀN TOÀN** (legacy có join ở `HTCMobileTVO.cs:1038`) | `ProvinceCode` (PK), `ProvinceName`, `RegionCode` (NORTH/CENTRAL/SOUTH), `StampDutyRate` (%), `PlateRegistrationFee` (VNĐ), `LegacyProvinceCode` (mapping sáp nhập tỉnh 2025–2026), `OrderNo`, `FlagActive`. Bảng Quận/Huyện/Xã-Phường: `DistrictCode` (PK), `ProvinceCode` (FK), `DistrictName`, `FlagActive` |
| 4 | **Danh mục Dịch vụ & Phụ tùng Chuẩn** (`Mst_ServiceCatalog`, `Mst_PartCatalog`) | **THIẾU HOÀN TOÀN** (legacy có `AppServiceItems`, `AppPartItems`) | Dịch vụ: `SerID` (PK), `ServiceName`, `ROType` (BDD/SCC/SCD/SCS), `ModelCode` (FK/ALL), `StandardHours` (giờ công chuẩn), `LaborUnitPrice` (VNĐ), `VatRate` (%), `MaintenanceKmMilestone` (5000/10000/...), `FlagActive`. Phụ tùng: `PartID` (PK), `PartName`, `PartGroup`, `Unit`, `UnitPrice`, `VatRate`, `MinStockThreshold`, `WarrantyMonths`, `FlagActive` |
| 5 | **Tham số Hệ thống & Quy đổi Điểm** (`Mst_Param`) | **THIẾU HOÀN TOÀN** (legacy dùng `UNITPOINTTOMONEY` ở `HTCMobileTVO.cs`) | `ParamCode` (PK, vd: `UNITPOINTTOMONEY`, `MIN_REDEEM_POINTS`, `BOOKING_SLA_MINUTES`, `CSAT_ALERT_THRESHOLD`, `EV_STAMP_DUTY_EXEMPT_UNTIL`), `ParamGroup`, `ParamValue`, `DataType`, `EffectiveFrom`, `EffectiveTo`, `Description`, `FlagActive` |
| 6 | **Hạng thẻ & Chính sách Xét hạng** (`Mst_CardType`, `Mst_RankPolicy`) | **CHỈ ĐỌC (Thiếu CRUD)** tại `LoyaltyPage` tab 5 | `Mst_CardType`: `CardType` (PK), `CardTypeName`, `TierLevel` (1/2/3), `CardColorHex`, `MinPointToRedeem`, `PointExpiryMonths`, `FlagActive`. `Mst_RankPolicy`: `RankPolicyCode` (PK), `DLCode` (FK→`Mst_Dealer`), `CardType` (FK→`Mst_CardType`), `Value` (Doanh thu định mức), `PointUpBegin`, `QtyVisitUpBegin`, `PointKeepBegin`, `QtyVisitKeepBegin`, `QtyMonth`, `AutoUpgradeFlag`, `FlagActive` |
| 7 | **Chương trình Ưu đãi & Quy tắc Tích điểm** (`Mst_Program`, `Mst_PromotionProgramDtl`) | **THIẾU SỬA / THIẾU CHI TIẾT SUẤT** (`LoyaltyPage` chỉ Tạo/Xóa) | `ProgramCode` (PK), `ProgramName`, `ProgramDesc`, `DealPointType`, `CardType` (FK), `ProgramType`, `Qty` (Hạn mức suất), `Point`, `AmountUnit`, `PointRatio`, `DiscountRate`, `BudgetCapVnd` (Ngân sách trần), `BudgetUsedVnd`, `VoucherExpireDays`, `ModelCode`, `DealerCode` (FK), `EffDateStart`, `EffDateEnd`, `FlagActive`. Bảng chi tiết dòng xe/hạng mục áp dụng (`Mst_PromotionProgramDtl`) |
| 8 | **Danh mục Xe, Phiên bản, Thông số & Ảnh 360°** (`HTCWeb_Product`, `HTCWeb_Version`, `HTCWeb_Spec`, `HTCWeb_SpecDetail`, `HTCWeb_Property`, `HTCWeb_Color`) | **CHỈ ĐỌC 100%** tại `ShowroomWebPage` | Mở đủ CRUD cho 6 bảng: Bổ sung cột bắt buộc `FuelType` (`ICE`/`HEV`/`PHEV`/`BEV` để tính 0% LPTB xe điện!), `BatteryCapacityKwh`, `RangeKm`, `BaseWarrantyYears`, `BaseWarrantyKm`, `HexColor` & danh sách 36 frame ảnh 360° (`Image360ListJson`) cho từng màu xe |
| 9 | **Biểu phí Trước bạ & Phí Lăn bánh** (`HTCWeb_LocationDiscount`, `HTCWeb_PriceOption`) | **CHỈ ĐỌC 100%** tại `ShowroomWebPage` tab 2 | `HTCWeb_LocationDiscount`: `Id` (PK), `ProvinceCode` (FK→`Mst_Province`), `Name`, `StampDuty` (%), `EvStampDuty` (0%), `RegistrationFee`, `Unit`, `Order`, `EffectiveFrom`, `FlagActive`. `HTCWeb_PriceOption`: `FeeId` (PK), `FeeName`, `FeeValue`, `AppliesToFuelType` (`ALL`/`ICE_ONLY`), `IsMandatory`, `Order`, `FlagActive` |
| 10 | **Tin tức Website & Showroom Tablet** (`HTCWeb_News`, `HTCTablet_News`) | **THIẾU SỬA & THIẾU CRUD TABLET** (`ShowroomWebPage` chỉ Tạo/Xóa WebNews) | Bổ sung Sửa/Duyệt xuất bản/Ẩn hiện cho cả `HTCWeb_News` và `HTCTablet_News`, gắn FK `DealerCode` → `Mst_Dealer`, phân loại `TargetAudience` (`MOBILE_APP`/`WEB`/`TABLET`), `PublishDateTime`, `ExpireDateTime`, `FlagActive` |
| 11 | **Đối tác Bảo hiểm, Chính sách Bảo hành & Chiến dịch Triệu hồi** (`Mst_InsurancePartner`, `Mst_WarrantyPolicy`, `Mst_RecallCampaign`) | **THIẾU HOÀN TOÀN** | Bảo hiểm: `InsurerCode` (PK), `InsurerName`, `TaxCode`, `Hotline`, `AvgSettlementDays`, `DirectBillingFlag`, `FlagActive`. Bảo hành: `PolicyCode`, `ModelCode` (FK), `FuelType`, `VehicleYears`, `VehicleKm`, `BatteryYears`, `BatteryKm`. Triệu hồi: `CampaignCode`, `Title`, `VinPatternStart`, `VinPatternEnd`, `ModelCode`, `FixDescription`, `StartDate`, `FlagActive` |
| 12 | **Người dùng, Vai trò RBAC & Mẫu Thông báo SLA** (`Sys_User`, `Sys_UserDealerScope`, `Mst_NotificationTemplate`) | **THIẾU HOÀN TOÀN** | `Sys_User`: `UserCode` (PK), `SsoSub`, `Email`, `FullName`, `RoleCode` (FK), `PrimaryDealerCode` (FK), `Status`. `Sys_UserDealerScope`: `UserCode`, `DealerCode`, `CanApprove`, `CanAdjustPoint`. `Mst_NotificationTemplate`: `TemplateCode` (PK), `Channel` (`ZALO_ZNS`/`SMS`/`PUSH`/`EMAIL`), `EventTrigger`, `Title`, `BodyTemplate`, `FlagActive` |

### 3.2. Chuẩn bắt buộc cho mỗi Màn hình Master Data
- **Toolbar tiêu chuẩn:** Ô tìm kiếm theo từ khóa + Bộ lọc theo Đại lý (`DealerCode`), Trạng thái (`FlagActive`), Phân nhóm + Nút **`+ Thêm mới`** + Nút **`Xuất Excel (.xlsx)`** + Nút **`In / Tải PDF`**.
- **Bảng dữ liệu chuẩn:** Đủ cột nghiệp vụ 1:1 (tuyệt đối không rút gọn còn 3–4 cột), click dòng mở `DetailDrawer` xem chi tiết & lịch sử chỉnh sửa (Audit Log).
- **Phân trang bắt buộc:** Bộ chọn số dòng **`15 / 25 / 50`** dòng/trang, hiển thị `Trang X / Y · Tổng N bản ghi`.

---

## SECTION 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Không dừng lại ở 14 API liệt kê dữ liệu phẳng của `HTCReportController`, kiến trúc Enterprise bổ sung **10 Báo cáo Quản trị & Phân tích Đa chiều (BI)** với công thức tường minh, biểu đồ SVG tương tác, **Drill-down** thẳng vào chứng từ gốc (`DetailDrawer`) và xuất **Excel / PDF** từng báo cáo:

| # | Tên Báo cáo BI | Công thức tính KPI cốt lõi (Exact Formulas) | Biểu đồ & Drill-down |
|---:|---|---|---|
| **1** | **Báo cáo Hiệu suất Đặt hẹn & Chuyển đổi Xưởng** | - $\text{Tỷ lệ Xác nhận Đúng hạn} = \frac{\text{Hẹn xác nhận trong } \le 30\text{ phút}}{\text{Tổng hẹn hợp lệ}} \times 100\%$<br>- $\text{Tỷ lệ Khách đến (Show-up Rate)} = \frac{\text{Số phiếu } \text{CHECKED\_IN}}{\text{Tổng phiếu } \text{CONFIRMED} + \text{NO\_SHOW}} \times 100\%$<br>- $\text{Hệ số sử dụng khoang (Bay Utilization)} = \frac{\text{Tổng giờ công chuẩn RO}}{\text{Số khoang} \times 8\text{h/ngày} \times \text{Số ngày}} \times 100\%$ | Stacked Bar theo Đại lý & Khung giờ (`08:00–17:00`); Drill-down ra danh sách phiếu `NO_SHOW` hoặc trễ SLA. |
| **2** | **Báo cáo Doanh thu Dịch vụ Xưởng & Biên Lợi nhuận** | - $\text{Doanh thu Gộp RO} = \sum (\text{Qty} \times \text{UnitPrice} \times \text{Factor})$<br>- $\text{Doanh thu Thuần} = \text{Doanh thu Gộp} - \text{Chiết khấu hạng thẻ} - \text{Quy đổi điểm}$<br>- $\text{ARO (Giá trị bình quân 1 RO)} = \frac{\text{Tổng Doanh thu Thuần RO PAID}}{\text{Tổng số RO PAID (không tính Re-Repair)}}$<br>- $\text{Tỷ lệ Làm lại (Re-Repair Rate)} = \frac{\text{Số RO } (\text{IsReRepair='1'})}{\text{Tổng số RO } \text{FNS/PAID}} \times 100\%$ | Dual-axis Bar + Line theo tháng & cơ cấu `BDD / SCC / SCD / SCS`, tách phần `Khách tự trả` vs `Bảo hiểm / Bảo hành`. |
| **3** | **Báo cáo SLA Tiến độ Xưởng & Điểm nghẽn Vận hành** | - $\text{Cycle Time TB (giờ)} = \text{AVG}(\text{ActualDeliveryDate} - \text{CheckInDateTime})$<br>- $\text{On-Time Delivery Rate (OTD)} = \frac{\text{Số RO có } \text{ActualDelivery} \le \text{PlanedDelivery}}{\text{Tổng RO giao xe}} \times 100\%$<br>- $\text{Thời gian kẹt phụ tùng} = \sum \text{Thời gian RO ở trạng thái } \text{PRT}$ | Funnel Chart 6 công đoạn RO + Cảnh báo các RO trễ `PlanedDeliveryDateTime`. |
| **4** | **Báo cáo Thẩm định & Công nợ Bảo hành / Bảo hiểm** | - $\text{Tỷ lệ Duyệt bồi thường} = \frac{\sum \text{ApprovedAmount}}{\sum \text{ClaimAmount}} \times 100\%$<br>- $\text{Chênh lệch từ chối (Variance)} = \sum (\text{ClaimAmount} - \text{ApprovedAmount})$<br>- $\text{Công nợ Phải thu BH/Hãng} = \sum \text{ApprovedAmount (Status='APPROVED')} - \sum \text{SettledAmount}$ | Aging Table công nợ `0-15 / 16-30 / 31-60 / >60 ngày` theo từng Đối tác Bảo hiểm (`PVI`, `Bảo Việt`, `PTI`, `Hãng`). |
| **5** | **Báo cáo Giữ chân Khách hàng & Hiệu quả Nhắc Bảo dưỡng** | - $\text{Tỷ lệ Phản hồi Nhắc BD} = \frac{\text{Số xe quay lại mở RO trong 30 ngày sau khi gửi nhắc}}{\text{Tổng số xe được gửi nhắc bảo dưỡng}} \times 100\%$<br>- $\text{Retention Rate 12M} = \frac{\text{Số VIN quay lại xưởng ít nhất 1 lần trong 12 tháng}}{\text{Tổng số VIN đã mua xe/làm DV trước đó}} \times 100\%$<br>- $\text{Churn Radar}$: Danh sách VIN có ngày RO cuối cùng $> 270$ ngày chưa phát sinh lịch hẹn. | Cohort Retention Heatmap + Danh sách gọi chăm sóc lại (`Win-back List`). |
| **6** | **Báo cáo Kinh tế Điểm thưởng & Nợ phải trả Loyalty** | - $\text{Nợ điểm phải trả (Loyalty Liability VNĐ)} = \sum (\text{PointAvail} \times \text{UNITPOINTTOMONEY})$<br>- $\text{Tỷ lệ Tiêu điểm (Redemption Rate)} = \frac{\sum |\text{Điểm đã tiêu REDEEM}|}{\sum \text{Điểm đã phát hành EARN}} \times 100\%$<br>- $\text{Tỷ lệ Điểm hết hạn (Breakage Rate)} = \frac{\sum \text{Điểm hết hạn chưa dùng}}{\sum \text{Điểm phát hành}} \times 100\%$<br>- $\text{Doanh thu gia tăng hội viên} = \text{ARO(Member)} - \text{ARO(Non-Member)}$ | Waterfall Chart dòng chảy điểm: `Đầu kỳ + Tích mới - Tiêu điểm - Hết hạn = Cuối kỳ` + Lịch hết hạn điểm 30/60/90 ngày. |
| **7** | **Báo cáo Dự báo Biến động Hạng thẻ & Doanh thu Rủi ro** | - Ma trận chuyển dịch (`Rank Migration`): $\text{Count(CurrentTier} \to \text{ExpectTier)}$ (`UP`, `KEEP`, `DOWN`)<br>- $\text{Khoảng thiếu giữ hạng} = \max(0, \text{PointKeepBegin} - \text{PointCardRank})$<br>- $\text{Doanh thu rủi ro (Revenue at Risk)} = \sum \text{TotalAmountMember của các thẻ } \text{RankActionType='DOWN'}$ | Matrix 3x3 (`SILVER/GOLD/PLATINUM`) + Nút đẩy chiến dịch giữ hạng mục tiêu cho nhóm sắp tụt hạng. |
| **8** | **Báo cáo Chất lượng Dịch vụ CSAT / NPS & VOC** | - $\text{CSAT TB} = \frac{\sum \text{Rating}}{\text{Tổng phiếu đánh giá}}$<br>- $\text{NPS} = \frac{\text{Phiếu } 5\text{ sao} - \text{Phiếu } \le 3\text{ sao}}{\text{Tổng phiếu}} \times 100$<br>- $\text{Tỷ lệ đóng khiếu nại đúng SLA 4h/48h} = \frac{\text{Ticket VOC đóng đúng hạn}}{\text{Tổng Ticket VOC phát sinh}} \times 100\%$ | Bảng xếp hạng CVDV & Đại lý theo CSAT + Danh sách Ticket VOC đang mở. |
| **9** | **Báo cáo Phễu Showroom 360°, Giá Lăn bánh & Doanh số Xe** | - $\text{Tỷ lệ Lái thử $\to$ Báo giá} = \frac{\text{Số Báo giá từ Lái thử}}{\text{Tổng lượt Lái thử hoàn thành}} \times 100\%$<br>- $\text{Tỷ lệ Chốt HĐ (Win Rate)} = \frac{\text{HĐ Dls\_DealCustomer}}{\text{Tổng Báo giá CRM\_Quotation}} \times 100\%$<br>- So sánh nhu cầu theo Dòng xe (`ICE` vs `BEV IONIQ 5`) & Tỉnh thành (`Hà Nội` vs `TP.HCM` vs `Tỉnh`). | Funnel Showroom + Bản đồ phân bổ doanh số theo đại lý & phân khúc. |
| **10** | **Báo cáo Kiểm toán, Đồng bộ DMS & Sức khỏe Tích hợp** | - $\text{DMS Sync Success Rate} = \frac{\text{Hồ sơ Sync thành công lần 1}}{\text{Tổng hồ sơ APPROVE}} \times 100\%$<br>- $\text{Webhook Delivery Rate}$ & P95 Latency của `Sys_WebhookOutbox`<br>- Danh sách các tác vụ nhạy cảm (Cộng điểm thủ công, Hủy RO, Mở xem ảnh CCCD). | Time-series Latency & Error Code Breakdown + Audit Trail Export cho thanh tra nội bộ. |

---

## SECTION 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (8 Vai trò chuẩn & Phạm vi Dữ liệu `DealerScope`)

Toàn bộ API bắt buộc kích hoạt `[Authorize]` theo JWT RS256 do `MiniSSO` cấp, kết hợp chính sách `DealerScope` (người dùng thuộc Đại lý nào chỉ xem/sửa dữ liệu của `DealerCode` đó; riêng khối HQ hãng mới có quyền `ALL_DEALERS`).

| Chức năng / Quyền hạn | `Customer` (Khách App) | `SalesConsultant` (TVBH) | `ServiceAdvisor` (CVDV) | `TechnicianQC` (KTV / QC) | `WorkshopManager` (Quản đốc) | `LoyaltyCrmLead` (CSKH / CRM) | `DealerAccountant` (Kế toán ĐL) | `HqSystemAdmin` (Quản trị HTC) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Xem Showroom 360° & Tính Giá lăn bánh | Xem | Xem + Lưu Báo giá | Xem | Xem | Xem | Xem | Xem | Toàn quyền |
| Quản lý Master Showroom & Biểu phí | — | — | — | — | — | — | — | Toàn quyền CRUD |
| Đặt / Sửa / Hủy Lịch hẹn (`Ser_App`) | Của mình | Tạo hộ | Trong đại lý | Xem | Trong đại lý | Xem toàn ĐL | — | Toàn quyền |
| Chuyển Lịch hẹn → RO & Tạo RO (`Ser_RO`) | Xem tiến độ | — | Trong đại lý | Cập nhật `INGA/RPRD/QC` | Duyệt Hủy / ReRepair | — | Chốt `PAID` & HĐĐT | Toàn quyền |
| Duyệt Báo giá phát sinh (`Supplement`) | Duyệt / Từ chối | — | Đề xuất | Đề xuất | Duyệt nội bộ | — | Kiểm soát giá | Toàn quyền |
| Thẩm định Hồ sơ Hội viên (`Req_MemberRegister`) | Gửi hồ sơ & Xem | Gửi hộ | Kiểm tra sơ bộ | — | — | Duyệt / Từ chối / Sync | — | Toàn quyền |
| Phát hành Thẻ / Tiêu điểm / Dùng Ưu đãi | Xem thẻ & Điểm | — | Đề xuất | — | — | Thực hiện trong ĐL | Đối soát | Toàn quyền |
| Cộng / Trừ điểm thủ công (`MANUAL_ADJUST`) | — | — | — | — | — | Đề xuất (Maker) | Duyệt (Checker >=500đ) | Duyệt tối cao |
| Quản lý Chương trình & Chính sách Hạng | — | — | — | — | — | Đề xuất | Duyệt ngân sách | Toàn quyền |
| Thẩm định & Quyết toán Bảo hành/BH | Xem | — | Lập hồ sơ | Giám định KT | Duyệt KT | — | Quyết toán `SETTLED` | Duyệt cấp hãng |
| Xem ảnh CCCD/Đăng ký xe gốc (PII) | Của mình | — | Xem có watermark | — | — | Xem + Audit log | — | Xem + Audit log |
| Báo cáo BI & Xuất Excel / PDF | — | Doanh số cá nhân | Hiệu suất cá nhân | Năng suất KTV | Toàn bộ Xưởng ĐL | Toàn bộ Loyalty/VOC | Doanh thu & Công nợ | Toàn hệ thống |

### 5.2. Bộ Quy tắc Tự động hóa Nghiệp vụ (Automation Rules)

| Mã Rule | Sự kiện kích hoạt (Trigger) | Hành động tự động thực thi (Automated Action) | Điều kiện an toàn (Guard / Idempotency) |
|---|---|---|---|
| **AUTO-01** | `Ser_App` quá `30 phút` ở trạng thái `PENDING` | Gửi cảnh báo đỏ trên Web Portal + Push/Zalo tới Điều phối viên & Quản đốc Xưởng của `DealerCode`. | Chỉ bắn 1 lần mỗi phiếu (`EscalatedFlag = 1`); bỏ qua ngoài giờ làm việc cấu hình trong `Mst_Dealer`. |
| **AUTO-02** | `Ser_App` quá `AppTime + 60 phút` chưa Check-in | Tự động chuyển trạng thái `2 (CONFIRMED)` → `4 (NO_SHOW)`, giải phóng khoang xưởng, gửi tin nhắn mời đặt lại lịch. | Không áp dụng nếu đang có liên kết `ConvertedRONo` hợp lệ. |
| **AUTO-03** | `Ser_RO` chuyển sang `PAID` | (1) Chốt hóa đơn điện tử `QinvoiceLite`; (2) Cộng điểm Loyalty & ghi `Crd_CardTransaction`; (3) Ghi `Crd_MemberDiscountTransaction` nếu có CK hạng; (4) Tăng `QtyVisitAvail` & đánh giá nâng hạng tức thời; (5) Sinh lịch nhắc BD `+6 tháng / +5.000 km`; (6) Gửi link CSAT (nếu `IsReRepair = '0'`). | Dùng `IdempotencyKey = "RO_PAID_" + ROID` để tuyệt đối không cộng điểm 2 lần. |
| **AUTO-04** | `Ser_WarrantyClaim` chuyển sang `APPROVED` | Tự động cập nhật `WarrantyPrice` / `InsurancePrice` trên `Ser_RO` tương ứng và tính lại `CustomerFee` phải thu của khách. | Chỉ cập nhật khi `Ser_RO.StatusCode != 'PAID'`. |
| **AUTO-05** | `Ser_CsatReview` có `Rating <= 3.0` | Tự động mở `Ser_VocTicket` mức `HIGH`, gán SLA 4 giờ cho `LoyaltyCrmLead` & `WorkshopManager`, khóa cộng thưởng KPI kỳ đó cho RO liên quan chờ giải trình. | Chỉ kích hoạt 1 ticket/ROID. |
| **AUTO-06** | Batch Job 01:00 AM hằng ngày | (1) Quét `Ser_ServiceReminder` mốc `T-14 / T-3 / T0` gửi Zalo ZNS/Push; (2) Quét điểm hết hạn trong `T-30 / T-7` ngày gửi cảnh báo tiêu điểm; (3) Hủy hiệu lực lô điểm quá hạn (`EXPIRE`); (4) Chạy xét hạng định kỳ cuối chu kỳ `Mst_RankPolicy.QtyMonth`. | Ghi nhật ký `Sys_BatchJobLog`, có cơ chế chống chạy trùng trong ngày. |
| **AUTO-07** | `Req_MemberRegister` đạt `FINISH` & cấp thẻ | Đẩy webhook qua `Sys_WebhookOutbox` tới App Hyundai Me; cộng điểm thưởng giới thiệu `INTRODUCTION` cho `MemberNoIntro` (nếu hợp lệ). | Retry 5 lần (1m, 5m, 15m, 1h, 4h) nếu App webhook timeout; mỗi hồ sơ thưởng referral tối đa 1 lần. |

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Bảo vệ Dữ liệu Cá nhân — Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân (hiệu lực 01/01/2026):**
   - **Lưu vết Đồng thuận (Consent Management):** Bổ sung bảng `Sys_PrivacyConsent` ghi lại phiên bản Điều khoản, mục đích xử lý dữ liệu, IP, thời điểm khách bấm đồng ý trên Hyundai Me khi đăng ký hội viên hoặc đặt lịch hẹn.
   - **Che giấu dữ liệu nhạy cảm (PII Masking):** Trên các màn hình danh sách & file Excel/PDF xuất đại trà, số CCCD (`CustomerIDCardNo`) và SĐT (`CustomerMobile`) được tự động che (`********1234`, `0912***678`). Chỉ vai trò có quyền trong `DetailDrawer` mới bấm "Giải mã xem đầy đủ" và mọi thao tác xem/tải ảnh CCCD đều ghi vào `Sys_AuditLog`.
   - **Quyền Xóa / Ẩn danh (Right to Erasure without Breaking Accounting):** Khi khách yêu cầu xóa tài khoản, hệ thống **ẩn danh hóa PII** trên `Crd_Card`, `Req_MemberRegister`, `Ser_App` nhưng vẫn giữ nguyên số liệu doanh thu, hóa đơn, thuế và lịch sử bảo hành theo số VIN phục vụ nghĩa vụ lưu trữ chứng từ kế toán (10 năm theo Luật Kế toán).
2. **Hóa đơn Điện tử & Thuế GTGT — Nghị định 123/2020/NĐ-CP, Nghị định 70/2025/NĐ-CP & Thông tư 78/2021/TT-BTC:**
   - Khi RO thanh toán (`PAID`), phần mềm bắt buộc đồng bộ dữ liệu sang hệ thống Hóa đơn điện tử (`QinvoiceLite`): tách rõ dòng hàng hóa/dịch vụ chịu thuế GTGT 8% hoặc 10% theo từng mã `Mst_ServiceCatalog`/`Mst_PartCatalog`, thể hiện khoản **Chiết khấu thương mại theo hạng thẻ** giảm trừ trực tiếp trên hóa đơn, và tách riêng khoản do Công ty Bảo hiểm chi trả (`ExpenseType = ROINSURANCE` — xuất hóa đơn đúng đối tượng pháp nhân bảo hiểm vs chủ xe).
   - Không cho phép sửa/xóa RO đã xuất hóa đơn (`EinvoiceNo != null`); mọi điều chỉnh bắt buộc lập biên bản và phát hành hóa đơn điều chỉnh/thay thế.
3. **Chính sách Thuế & Phí Lăn bánh Ô tô 2026 — Nghị định 10/2022/NĐ-CP & Nghị định 51/2025/NĐ-CP:**
   - Hỗ trợ **miễn 100% lệ phí trước bạ (`0%`) đối với ô tô điện chạy pin (`FuelType = 'BEV'`, như Hyundai IONIQ 5)** kéo dài đến hết ngày **28/02/2027** theo Nghị định 51/2025/NĐ-CP trong máy tính Giá lăn bánh và trong dữ liệu `HTCWeb_LocationDiscount`, tránh báo giá sai lệch hàng trăm triệu đồng cho khách hàng xe điện.
4. **Quy định về Khuyến mại & Thanh toán không dùng tiền mặt — Nghị định 81/2018/NĐ-CP & Nghị định 128/2024/NĐ-CP:**
   - Áp trần tỷ lệ chiết khấu và ngân sách chương trình (`BudgetCapVnd`) trên `Mst_Program`, tự động khóa chương trình khi chạm 100% ngân sách hoặc hết hạn `EffDateEnd`.
   - Với các giao dịch thanh toán RO hoặc đặt cọc mua xe có giá trị từ **5 triệu đồng trở lên** (theo quy định khấu trừ thuế GTGT & kiểm soát dòng tiền mới), bổ sung trường bắt buộc phân loại phương thức thanh toán không dùng tiền mặt (`Chuyển khoản / QR VietQR / POS Thẻ`).
5. **An toàn Kỹ thuật & Triệu hồi Phương tiện (Thông tư 47/2024/TT-BGTVT & QCVN):**
   - Kiểm tra tự động chiến dịch triệu hồi (`Mst_RecallCampaign`) theo dải số khung `VIN` ngay tại bước Đặt lịch hẹn và Tiếp nhận RO để đảm bảo an toàn kỹ thuật cho phương tiện lưu thông.

---

## SECTION 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / 2 / 3)

### 6.1. Thay đổi Lược đồ CSDL (Database Schema Delta — EF Core + `MigrateSqliteAuto` / `MigratePostgresAuto`)

#### A. Bổ sung Bảng Mới (18 bảng nâng cấp Enterprise)
1. **Master Data & RBAC (9 bảng):**
   - `Mst_Dealer` (Đại lý, số khoang, công suất, giờ làm việc)
   - `Mst_ServiceAdvisor` (CVDV & KTV, liên kết `DealerCode`, `UserCode`)
   - `Mst_WorkshopBay` (Khoang xưởng vật lý)
   - `Mst_Province` & `Mst_District` (Danh mục tỉnh/huyện + thuế LPTB + mapping sau sáp nhập)
   - `Mst_ServiceCatalog` & `Mst_PartCatalog` (Danh mục công việc dịch vụ & phụ tùng chuẩn)
   - `Mst_Param` (Tham số quy đổi điểm, ngưỡng SLA, hạn LPTB EV)
   - `Mst_InsurancePartner`, `Mst_WarrantyPolicy`, `Mst_RecallCampaign` (Bảo hiểm, bảo hành, triệu hồi)
   - `Sys_User`, `Sys_UserDealerScope`, `Sys_AuditLog`, `Sys_PrivacyConsent` (RBAC, nhật ký kiểm toán, đồng thuận NĐ13)
2. **Giao dịch Nghiệp vụ Chuyên sâu (9 bảng):**
   - `Ser_AppPart` (Phụ tùng/dịch vụ đặt trước trong lịch hẹn)
   - `Ser_RODetail` (Chi tiết dòng công việc & phụ tùng trên RO)
   - `Ser_ROSupplement` (Báo giá phát sinh cần khách duyệt online)
   - `Ser_RoQcChecklist` (Biên bản nghiệm thu chất lượng `CEND`)
   - `Ser_Payment` (Phiếu thu đa phương thức QR/POS/Tiền mặt & đối soát hóa đơn `QinvoiceLite`)
   - `Ser_VocTicket` (Ticket xử lý khiếu nại từ CSAT `<= 3.0`)
   - `Crd_PointLot` & `Crd_RankHistory` (Quản lý từng lô điểm theo hạn FEFO & lịch sử thăng/giáng hạng)
   - `Crm_TestDrive` & `Crm_Quotation` (Đặt lịch lái thử & Báo giá lăn bánh lưu trữ)
   - `Sys_WebhookOutbox` & `Sys_Notification` (Hàng đợi gửi webhook Hyundai Me, Zalo ZNS & chuông thông báo SPA)

#### B. Bổ sung Cột vào các Bảng Hiện hữu (Schema Extensions)
- `Ser_App`: `+ AppEndTime`, `+ BayCode`, `+ ConvertedRONo`, `+ CancelReason`, `+ CancelDTime`, `+ EscalatedFlag`, `+ IsRecallAlert`.
- `Ser_RO`: `+ AppNo` (FK), `+ BayCode`, `+ AdvisorCode`, `+ TechnicianCode`, `+ LaborTotal`, `+ PartsTotal`, `+ DiscountAmount`, `+ LoyaltyRedeemedAmount`, `+ WarrantyPrice`, `+ FinalCustomerAmount`, `+ ReworkCount`, `+ ParentRONo`, `+ EinvoiceNo`, `+ EinvoiceLookupCode`, `+ VoidReason`, `+ FlagLocked`.
- `Req_MemberRegister`: `+ RejectReason`, `+ KycVerifiedFlag`, `+ KycScore`, `+ ConsentId`, `+ ReferralRewardedFlag`.
- `Crd_Card`: `+ CardLockReason`, `+ LastRankEvalDate`, `+ FlagConsentMarketing`.
- `Mst_Program`: `+ BudgetCapVnd`, `+ BudgetUsedVnd`, `+ AllowHigherRank`, `+ MinSpendVnd`.
- `HTCWeb_Product`: `+ FuelType` (`ICE`/`HEV`/`PHEV`/`BEV`), `+ BaseWarrantyYears`, `+ BaseWarrantyKm`.
- `Ser_WarrantyClaim`: `+ InsurerCode`, `+ PolicyCode`, `+ SurveyorName`, `+ SurveyDate`, `+ EvidenceFilesJson`, `+ RejectReason`.

### 6.2. Danh mục API Endpoints Mới & Nâng cấp (Backend .NET 8)

1. **Áp dụng `[Authorize]` & Policy Middleware cho toàn bộ API:**
   - Gắn `[Authorize]` toàn cục cho `MobileOpsController`, `ExportController`, và các route REST quản trị của `AppointmentServiceController`, `MembershipController`.
   - Giữ cơ chế `CheckGatewayAuthentication_OS` cho 23 endpoint tích hợp B2B/App (`/api/AppointmentService/CreateServiceApp`, `ServiceApp_Get`, `ReqMemberRegisterSave`, `ReqMemberRegisterUpdStatus`, 14 `HTCReport/*`, 5 `HtcHmobile/*`) nhưng thay mật khẩu mặc định bằng cấu hình Secret Vault (`EnvironmentVariable`) bắt buộc.
   - Bổ sung `DealerScopeAuthorizationFilter` lọc tự động theo `DealerCode` từ claims của `MiniSSO`.
2. **Endpoints mới theo phân hệ:**
   - **Master CRUD (`/api/v1/masters/*`):** Full `GET/POST/PUT/PATCH(toggle-active)` cho `dealers`, `advisors`, `bays`, `provinces`, `districts`, `services`, `parts`, `params`, `card-types`, `rank-policies`, `programs`, `insurers`, `warranty-policies`, `recalls`, `cars`, `car-versions`, `car-specs`, `car-colors`, `fees`, `tablet-news`, `templates`, `users`.
   - **Workflow & Orchestration:**
     - `GET /api/v1/appointments/available-slots?dealerCode=&date=&cvdvCode=` — Tính slot trống theo công suất khoang xưởng.
     - `POST /api/v1/appointments/{appNo}/convert-ro` — Atomic transaction chuyển Hẹn → RO (khóa chuyển lặp).
     - `POST /api/v1/repair-orders/{roid}/details` & `POST /api/v1/repair-orders/{roid}/supplements` & `POST /api/v1/repair-orders/{roid}/qc` & `POST /api/v1/repair-orders/{roid}/pay` (xác thực state machine, tự kích hoạt Loyalty + Reminder + HĐĐT).
     - `POST /api/v1/repair-orders/{roid}/void` — Hủy có duyệt Quản đốc & hoàn kho.
     - `POST /api/v1/loyalty/points/manual-adjust` & `POST /api/v1/loyalty/points/approve-adjust/{id}` (Maker-Checker).
     - `POST /api/v1/loyalty/points/reverse/{autoId}` (Đảo bút toán điểm).
     - `POST /api/v1/loyalty/rank-eval/run` (Chạy xét hạng thực từ `Mst_RankPolicy`).
     - `POST /api/v1/showroom/quotations` & `POST /api/v1/showroom/test-drives` + `PUT .../status`.
     - `POST /api/v1/voc-tickets` & `PUT /api/v1/voc-tickets/{id}/resolve`.
     - `POST /api/v1/files/upload` (Lưu chứng từ eKYC / Ảnh giám định thực tế).
   - **BI Reports & Export (`/api/v1/bi/*`):** 10 endpoint báo cáo BI tổng hợp + xuất `.xlsx` / `.pdf` cho từng báo cáo.

### 6.3. Thiết kế Phân rã Giao diện React SPA (100% Pure React — Xóa bỏ mọi HTML tĩnh)

1. **Dọn sạch tồn dư HTML tĩnh:** Xóa vĩnh viễn `wwwroot/screens/index.html`, `wwwroot/htc-common.js`, `wwwroot/htc-common.css`, gỡ bỏ thẻ `<a href="/screens/index.html">` trong `DashboardPage.jsx` và gỡ bỏ nhãn `port 1:1 Index.cshtml`. Thay vào đó, nếu cần màn hình kiểm thử API Gateway B2B, dựng thành 1 tab React `<GatewayTesterTab />` ngay trong `SsoGatewayPage.jsx`.
2. **Nâng cấp Component Lõi:**
   - `DataTable.jsx`: Bắt buộc thêm selector **Số dòng/trang (`15` / `25` / `50`)**, hiển thị `Trang X / Y · Tổng N bản ghi`, giữ nút `Xuất Excel (.xlsx)` & `In / Tải PDF` trên từng bảng và ngay thanh Header trang chủ (`App.jsx`).
   - `FileUploadField.jsx`: Upload ảnh thật có preview thumbnail, kiểm tra dung lượng/đuôi file.
   - `NotificationBell.jsx`: Trung tâm cảnh báo SLA (Hẹn trễ XN, Phát sinh chờ duyệt, CSAT `<= 3 sao`, Điểm sắp hết hạn) ngay trên Topbar.
3. **Cấu trúc Menu Sidebar Mới (5 Phân hệ Chính, 28 Màn hình React):**
   - **1. Vận hành & Tiếp nhận:** Tổng quan Điều hành + Đặt hẹn Dịch vụ (Lịch biểu Khoang xưởng) + Duyệt Hội viên eKYC + Lịch Lái thử & Báo giá Showroom.
   - **2. Dịch vụ & Xưởng (3S):** Lệnh Sửa chữa RO (Đa dòng + QC + Thanh toán) + Phát sinh & Phê duyệt + Bảo hành & Bảo hiểm + Nhắc Bảo dưỡng & VOC Khiếu nại.
   - **3. Loyalty & CSKH:** Thẻ Hội viên + Lô điểm, Tích/Đổi & Duyệt Điểm (Maker-Checker) + Ưu đãi theo Suất & Chiết khấu + Chính sách & Động cơ Xét hạng.
   - **4. Showroom 360° & Bán xe:** Hợp đồng Bán xe + Trình xoay 360° & Catalog Xe (CRUD) + Dự toán Lăn bánh (ICE/EV 0% LPTB) + Tin tức Web & Tablet.
   - **5. Báo cáo BI & Danh mục Master:** 10 Báo cáo BI Quản trị (Kèm Biểu đồ & Drill-down) + 12 Màn hình Master Data (Đại lý, CVDV/Khoang, Tỉnh/Huyện, Dịch vụ/Phụ tùng, Tham số, Đối tác BH/Triệu hồi, RBAC/Audit Log, Cấu hình SSO/Outbox).

### 6.4. Lộ trình Triển khai theo 3 Đợt (Waves)

| Wave | Mục tiêu & Phạm vi thực thi | Thời lượng ước tính | Tiêu chí Nghiệm thu (Definition of Done) |
|---|---|---|---|
| **Wave 1: Gia cố Lõi, Bảo mật, Pure React & Master Nền** | - Xóa `wwwroot/screens/index.html`, `htc-common.*` và chữ `Index.cshtml`.<br>- Bật `[Authorize]` + `DealerScope` cho toàn bộ API vận hành.<br>- Bổ sung `Mst_Dealer`, `Mst_ServiceAdvisor`, `Mst_WorkshopBay`, `Mst_Province`, `Mst_District`, `Mst_Param` (thay hardcode `GetPickers`), CRUD cho `Mst_CardType` & `Mst_RankPolicy`.<br>- Chuẩn hóa `DataTable.jsx` phân trang **`15 / 25 / 50`** + nút Excel/PDF trên `ShowroomWebPage`.<br>- Khóa State Machine cho `Ser_App`, `Req_MemberRegister`, `Ser_RO`, `Ser_WarrantyClaim` (chặn nhảy cóc & thay Delete cứng bằng Void/Cancel có lý do). | **2 tuần** | - 0 file HTML UI phụ trong `wwwroot/` ngoài `index.html` SPA.<br>- 100% API vận hành trả `401/403` khi thiếu JWT hợp lệ.<br>- Tất cả Master nền có CRUD + tìm kiếm + phân trang 15/25/50 + xuất XLSX/PDF binary thật. |
| **Wave 2: Liên thông Luồng Nghiệp vụ Sâu (Orchestration)** | - Lịch hẹn thông minh check năng lực khoang xưởng, `Ser_AppPart`, SLA 30 phút, Convert 1-1 sang RO có khóa `AppNo`.<br>- Nâng cấp `Ser_RO` đa dòng (`Ser_RODetail`), `Ser_ROSupplement`, `Ser_RoQcChecklist`, `Ser_Payment` & đồng bộ `QinvoiceLite` HĐĐT.<br>- Đóng RO `PAID` tự động: Tích điểm (`Crd_PointLot` FEFO), ghi chiết khấu, tăng `QtyVisitAvail`, kích hoạt `Rank Evaluation`, tạo lịch nhắc bảo dưỡng.<br>- Sửa `UseBenefit` check đúng hạn mức `Qty`, `CardType`, `ModelCode` và bật thưởng Referral `MemberNoIntro`.<br>- Bật Maker-Checker cộng điểm thủ công, Workflow Claim Bảo hiểm cập nhật ngược `Ser_RO`, và auto tạo `Ser_VocTicket` khi `CSAT <= 3.0`. | **3 tuần** | - Test tích hợp End-to-End 7 luồng nghiệp vụ pass 100% (chống trùng convert RO, chống vượt quota benefit, chống âm điểm, chống replay `PAID`).<br>- Bộ máy tính giá lăn bánh áp đúng `0% LPTB` cho `IONIQ 5 (BEV)`. |
| **Wave 3: Showroom 360° Đầy đủ, 10 Báo cáo BI, Outbox & Tuân thủ 2026** | - Hoàn thiện CRUD toàn bộ Catalog Showroom (`Product`, `Version`, `Spec`, `Color`, `Fees`, `TabletNews`), trình xoay 360° thật, đặt Lái thử (`Crm_TestDrive`) & lưu Báo giá (`Crm_Quotation`).<br>- Triển khai 10 Báo cáo BI Quản trị với SVG Chart, Drill-down & Export Excel/PDF riêng từng báo cáo.<br>- Bổ sung `Sys_PrivacyConsent` + PII Masking theo NĐ 13/2023/NĐ-CP, `Sys_AuditLog`, `Sys_WebhookOutbox` (đẩy Hyundai Me + Zalo ZNS) và Batch Job 01:00 AM xét hạng / hết hạn điểm. | **2–3 tuần** | - Đủ 12 Master + 10 BI Reports hoạt động với dữ liệu thật trên PostgreSQL Neon.<br>- Kiểm định Headless Chrome `1440x900` 0 lỗi tràn ngang, 0 lỗi Console/HTTP, chạy mượt PDF không OOM trên Render 512MB. |
