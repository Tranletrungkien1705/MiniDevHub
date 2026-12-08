# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ DOANH NGHIỆP TOÀN DIỆN — `MiniInsurance`

> **Ứng dụng:** `MiniInsurance` — Hệ thống Môi giới & Đại lý Bảo hiểm Xe cơ giới, Thẩm định & Cấp đơn, Tái tục, Tiếp nhận FNOL & Giám định Bồi thường  
> **Chuẩn đối chiếu (Benchmark 2026):** Luật Kinh doanh Bảo hiểm số `08/2022/QH15` · Nghị định `67/2023/NĐ-CP` (Bảo hiểm bắt buộc TNDS chủ xe cơ giới) · Thông tư `67/2023/TT-BTC` · Thông tư `78/2021/TT-BTC` (HĐĐT) · Nghị định `13/2023/NĐ-CP` (Bảo vệ dữ liệu cá nhân) · Chuẩn Core Insurance SAP FS-PM/FS-CM, Odoo Insurance, MISA/Sapo/InsurTech Việt Nam 2026.  
> **Kiến trúc mục tiêu:** **100% Pure React SPA** (`clientapp/` — Vite + React 18) + **.NET 8 Web API** + PostgreSQL (Neon, schema `miniinsurance`) / SQLite (dev/test) + ClosedXML (`.xlsx`) + QuestPDF/PdfSharpCore (`.pdf` Unicode Tiếng Việt chuẩn Render Free 512MB) + XML TT78 2.1.0 (`QinvoiceLite`).

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1. Kiểm kê thực tế Codebase (`MiniInsurance`)

Kết quả đọc kiểm tra trực tiếp toàn bộ mã nguồn thực tế trong kho lưu trữ `MiniInsurance`:

| Thành phần kiến trúc | Số lượng thực tế | Chi tiết chính xác theo mã nguồn đã đọc |
|---|---:|---|
| **Thực thể DB (`Models/Entities.cs` & `AppDbContext.cs`)** | **5 bảng** | `Org`, `Insurer`, `Policy`, `Receipt`, `Claim` (kèm giao diện `IOrgOwned` và 4 Enum: `InsuranceType`, `PolicyStatus`, `UnderwritingStatus`, `ClaimStatus`). |
| **API V1 Controller (`Controllers/ApiV1Controller.cs`)** | **19 endpoints** | `GET dashboard`, `GET calculate-premium`, `GET/POST insurers`, `GET/POST policies`, `GET policies/{id}`, `POST policies/{id}/underwrite`, `POST policies/{id}/receipt`, `POST policies/{id}/cancel`, `GET claims`, `POST policies/{id}/claims`, `POST claims/{id}/assess`, `POST claims/{id}/payout`, `POST claims/{id}/status`, `GET export/insurance.xlsx`, `GET export/insurance.pdf`, `GET export/policies/{id}/certificate.pdf`, `GET export/claims/{id}/assessment.pdf`. |
| **Minimal APIs (`Program.cs`)** | **7 endpoints** | `GET /healthz`, `GET /api/seed-status`, `GET /api/policy?plate=`, `POST /api/ext/auto-policy`, `POST /api/ext/claim`, `POST /api/import/insurers`, `POST /api/orgs/register`. **Tổng API HTTP = 26 routes.** |
| **MVC Controllers & Razor `.cshtml` (`Controllers.cs`, `Views/`)** | **5 controllers / 9 file `.cshtml`** | `HomeController`, `LegacyController`, `InsurerController`, `PolicyController`, `OrgController` cùng 9 file Razor còn tồn tại: `_ViewImports.cshtml`, `_ViewStart.cshtml`, `Shared/_Layout.cshtml`, `Home/Index.cshtml`, `Insurer/Index.cshtml`, `Org/Index.cshtml`, `Policy/Index.cshtml`, `Policy/Create.cshtml`, `Policy/Detail.cshtml`. |
| **Màn hình React SPA (`clientapp/src/App.jsx`)** | **4 màn hình chính** | `/` (`Dashboard`), `/policies` (`Policies`), `/claims` (`ClaimsPage`), `/insurers` (`Insurers`) + 4 drawer/modal phụ (`PolicyDrawer`, `PolicyForm`, `ClaimDrawer`, `Insurers Drawer`, `CommandPalette`). |
| **Tích hợp liên ứng dụng hiện có** | **3 endpoints thô** | `GET /api/policy?plate=` (tra cứu biển số), `POST /api/ext/auto-policy` (Showroom giao xe lập TNDS), `POST /api/ext/claim` (Xưởng sửa chữa lập yêu cầu bồi thường). |
| **Bộ Test tự động (`MiniInsurance.Tests/`)** | **18 test cases** | 12 unit tests trong `InsuranceServiceTests.cs` + 6 integration export tests trong `ExportEndpointsTests.cs`. |

---

### 1.2. Chấm điểm Trưởng thành Nghiệp vụ (Business Maturity Score): **`2.8 / 10`**

| Trụ cột Đánh giá | Điểm (/10) | Hiện trạng thực tế từ Codebase |
|---|---:|---|
| 1. Mô hình Dữ liệu & Master Data | **2.0** | Chỉ có `Insurer` 3 cột; `Customer` và `Vehicle` bị làm phẳng thành text lặp lại trên `Policy`; hoàn toàn thiếu `ProductTariff`, `Rider`, `Agent`, `Garage`, `BankLienholder`, `Org` trong React. |
| 2. Định phí, Thẩm định & Cấp đơn | **2.5** | Công thức TNDS sai luật NĐ 67/2023; `AddReceiptAsync` tự ý vượt quyền ghi đè `UnderwritingStatus = Approved` khi thu đủ tiền; thiếu SĐBS (Endorsement), Tái tục, Hoàn phí ngắn hạn. |
| 3. Tiếp nhận FNOL & Giám định Bồi thường | **2.5** | Mới dừng ở `Filed -> Approved/Rejected -> Paid`; không kiểm tra `IncidentDate` trong kỳ hiệu lực, không có bảng kê sửa chữa, khấu hao, mức khấu trừ, Gara, Ngân hàng giải chấp, Thế quyền. |
| 4. Kế toán Môi giới, Hoa hồng & Công nợ | **0.5** | **Trống 95%:** Chỉ có bảng `Receipt` ghi nhận thu tiền đơn thuần. Không có Hoa hồng TT67/2023, không có Hủy/Đảo biên nhận, không có Công nợ phải trả Hãng BH (`Bordereaux`), không có HĐĐT TT78. |
| 5. Báo cáo Quản trị BI & Pháp lý VN | **2.0** | Chỉ có Dashboard 4 KPI + 2 chart đếm số lượng + 1 file Excel 3 sheet / PDF tóm tắt 12 dòng. Không có Loss Ratio, Aging, Renewal Funnel, Claims SLA, Fraud Watch, Báo cáo TT67/BTC. |
| 6. Kiến trúc 100% React SPA & UX | **4.5** | Giao diện React `App.jsx` sạch, có QuestPDF/ClosedXML binary thật, nhưng còn link `<a href="/Policy">Bản in MVC</a>` (`App.jsx:150`), còn 9 file Razor `.cshtml`, `/Org` chưa lên React, bảng thiếu phân trang `15/25/50`. |
| 7. Bảo mật RBAC, Concurrency & SLA | **2.5** | Không có xác thực JWT/RBAC (`UnderwrittenBy`/`AssessedBy` gán cứng text); sinh mã `CountAsync() + 1` gây lỗi trùng khóa; `ExpireSweepAsync` ghi DB trong `GET`; thiếu `UseForwardedHeaders`. |
| **ĐIỂM TỔNG HỢP TRUNG BÌNH** | **2.8 / 10** | Đủ dùng mức MVP demo luồng đơn giản; **chưa thể vận hành thực tế cho doanh nghiệp môi giới/đại lý bảo hiểm xe cơ giới chuẩn 2026**. |

---

### 1.3. Chẩn đoán thẳng thắn 12 Lỗ hổng Chí mạng trong Code hiện tại

1. **Lỗ hổng Bypass Thẩm định (`InsuranceService.cs:127-137`):** Trong `AddReceiptAsync`, nếu hợp đồng đang `UnderwritingStatus.Pending` mà người dùng nộp đủ `Premium`, hệ thống **tự động chuyển `Status = Active` và tự phong `UnderwritingStatus = Approved` với tên `"Hệ thống thu phí"`**. Kẻ gian hoặc nhân viên chỉ cần tạo đơn cho xe cũ nát/xe ngập nước chưa giám định rồi ghi biên nhận tiền mặt là kích hoạt hợp đồng hợp pháp ngay lập tức!
2. **Công thức tính phí TNDS Bắt buộc vi phạm Nghị định 67/2023/NĐ-CP (`Program.cs:120` & `InsuranceService.cs:77-81`):**
   - `/api/ext/auto-policy` tính `Premium = Math.Round(sum * 0.0015m, 0)` (0.15% giá trị xe) và **lấy cứng `insurers[0]`** (hãng đầu tiên theo bảng chữ cái).
   - `CalculatePremium` tính TNDS theo `Math.Max(480_700m, Math.Round(sumInsured * 0.0048m, 0))`. Thực tế theo NĐ 67/2023/NĐ-CP, phí TNDS bắt buộc là **biểu phí cố định theo Loại xe + Số chỗ ngồi / Trọng tải + Kinh doanh vận tải hay không**, hoàn toàn không phụ thuộc giá trị xe (`SumInsured`), mức trách nhiệm cố định `150 triệu/người` và `100 triệu/vụ tài sản`, chưa tách `VAT 10%` và `1% Quỹ BHXCG`.
3. **Tính phí Vật chất xe & Tai nạn người ngồi quá sơ sài (`InsuranceService.cs:82-92`):** Vật chất chỉ chia 3 nấc tuổi xe (`1.35% / 1.50% / 1.70%`), bỏ qua hoàn toàn: hệ số xe KDVT/Grab/Taxi, xe điện EV (pin cao áp), mức khấu trừ (`500k/1tr/2tr/3tr`), các Điều khoản bổ sung (ĐKBS Thủy kích, Mất cắp bộ phận, Sửa chữa chính hãng, Không khấu hao), và hệ số NCB (giảm/tăng phí theo lịch sử tổn thất). Tai nạn người ngồi tính `0.60%` tổng tiền thay vì `Số chỗ ngồi × Mức trách nhiệm/người × Tỷ lệ`.
4. **Lẫn lộn Domain Hàng hóa XNK vào Bảng Xe cơ giới (`Seeder.cs:64-66`):** 3 hợp đồng `HDBH-2603-0009`, `0010`, `0011` là bảo hiểm hàng hóa XNK CIF 110% (`BL-HPH-260301`, `CONT-MSCU8821`, `AWB-VN-260309`) bị nhét vào cột `VehiclePlate` và gán enum `PhysicalDamage` của ô tô. Điều này làm sai lệch toàn bộ KPI, biểu đồ và quy tắc giám định xe cơ giới.
5. **Thiếu Validation Guards chí mạng ở `FileClaimAsync` (`InsuranceService.cs:164-175`):** Không kiểm tra `IncidentDate` có nằm trong `[Policy.StartDate, Policy.EndDate]` không (cho phép khai tai nạn xảy ra *trước ngày hiệu lực hợp đồng* hoặc *ngày tương lai*), không kiểm tra `ClaimAmount > Policy.SumInsured`, không chống trùng hồ sơ cùng ngày sự cố, và không kiểm tra loại hợp đồng (xe chỉ mua TNDS nhưng lại khai bồi thường hư hỏng thân vỏ).
6. **Tra cứu biển số bị mù đa hợp đồng (`InsuranceService.cs:65-67`):** `GetByPlateAsync` dùng `.Where(p => p.VehiclePlate == plate.Trim()).OrderByDescending(p => p.EndDate).FirstOrDefaultAsync()`. Nếu một xe vừa có `TNDS` vừa có `Vật chất thân vỏ` (tình huống chuẩn của >70% xe ô tô), hệ thống chỉ trả 1 hợp đồng có `EndDate` xa nhất và so sánh chuỗi tuyệt đối (`30A-123.45` ≠ `30A12345`), khiến `/api/ext/claim` từ xưởng sửa chữa dễ gắn nhầm Claim thân vỏ vào đơn TNDS!
7. **Hủy hợp đồng (`CancelPolicyAsync`, `InsuranceService.cs:142-146`) vô điều kiện & không có hoàn phí:** Chỉ set `p.Status = PolicyStatus.Cancelled`. Không kiểm tra hợp đồng đã phát sinh bồi thường hay chưa, không tính **hoàn phí ngắn hạn (Short-rate)**, không sinh phiếu chi hoàn phí, không thu hồi hoa hồng (`Clawback`).
8. **Thiếu toàn bộ Sổ cái Môi giới & Công nợ Hãng BH:** Không có Hoa hồng đại lý (trần TT67/2023/TT-BTC), không có Công nợ phải trả Hãng BH (`InsurerBordereaux`), không có chức năng Hủy/Đảo biên nhận nhập sai (`Void Receipt`), không có Hóa đơn điện tử TT78.
9. **Thiếu hoàn toàn Ngân hàng Thụ hưởng (`Lienholder`) & Gara liên kết (`MiniService`):** Hơn 60% xe mua mới ở Việt Nam trả góp qua ngân hàng bắt buộc ghi Ngân hàng là Người thụ hưởng trên GCN BH và cấm chi trả bồi thường trực tiếp cho chủ xe nếu thiếu văn bản giải chấp; hiện tại chỉ có ghi chú text tự do trong `Seeder.cs`.
10. **Phản mẫu `ExpireSweepAsync()` ghi DB trong HTTP `GET` (`InsuranceService.cs:42-50, 214`):** Mỗi lần mở Dashboard hoặc danh sách Hợp đồng, request `GET` tự chạy `UPDATE Policies` hàng loạt mà không có audit log, gây khóa bảng PostgreSQL khi có nhiều truy cập đồng thời.
11. **Race-Condition khi sinh mã (`InsuranceService.cs:99, 172`):** Dùng `await db.Policies.CountAsync() + 1` và `await db.Claims.CountAsync() + 1` để sinh mã `HDBH...` và `BT...`. Khi 2 nhân viên hoặc API `/api/ext/auto-policy` tạo đơn đồng thời sẽ bị trùng mã, đâm gãy `Unique Index (OrgId, Code)` trên `Policies` (và bảng `Claims` thậm chí còn thiếu `Unique Index` trên `Code`).
12. **Nợ kỹ thuật React SPA & Kiểm soát Truy cập:**
    - `App.jsx:150` còn link `<a href="/Policy">Bản in MVC</a>`; thư mục `Views/` còn 9 file `.cshtml`; chức năng quản lý Tổ chức `/Org` chưa có trong React.
    - Toàn bộ API không có xác thực JWT `MiniSSO` hay phân quyền RBAC; bảng React không phân trang `15/25/50`; `Program.cs` thiếu `app.UseForwardedHeaders()`.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Business Flowchart)

```mermaid
flowchart TD
    S0["1. Tiếp nhận Nhu cầu / Tích hợp MiniShowroom"] --> S1["Chuẩn hóa Master Khách hàng (KYC) & Phương tiện (Biển số / VIN)"]
    S1 --> S2["2. Engine Báo giá Đa hãng (TNDS NĐ67 + Vật chất + ĐKBS + NCB + VAT)"]
    S2 --> G1{"Kiểm tra Quy tắc Thẩm định (UW Rules)"}
    G1 -- "Đạt Auto-UW (Xe mới < 3 năm, STBH <= 1.5 tỷ, đủ ảnh)" --> ST_UW_OK["UWApproved: Chờ Thu phí"]
    G1 -- "Xe cũ / KDVT / STBH > 1.5 tỷ / Có tiền sử Claim" --> ST_UW_WAIT["PendingUW: Giám định ảnh 4 góc + Odo + Đăng kiểm"]
    ST_UW_WAIT -- "Từ chối rủi ro" --> ST_UW_REJ["UWRejected: Đóng hồ sơ & Hoàn cọc (nếu có)"]
    ST_UW_WAIT -- "Duyệt (hoặc duyệt kèm tăng khấu trừ)" --> ST_UW_OK

    ST_UW_OK --> S3["3. Thu phí (Tiền mặt / VietQR / MiniPay) & Xuất Biên nhận"]
    S3 --> G2{"Đủ 100% Phí (hoặc Kỳ 1) VÀ Đã UWApproved?"}
    G2 -- "Chưa duyệt UW dù đã nộp tiền" --> ST_HOLD["Deposit On-Hold: Treo tiền cọc, CHẶN kích hoạt đơn"]
    G2 -- "Đủ điều kiện kép" --> S4["4. Cấp Số GCN Hãng BH + Mã QR NĐ67 + HĐĐT TT78"]
    S4 --> ST_ACT["Policy ACTIVE + Ghi sổ Hoa hồng TT67 & Công nợ Phải trả Hãng BH"]

    ST_ACT --> G3{"Biến động trong kỳ hiệu lực?"}
    G3 -- "Sửa đổi bổ sung (Đổi biển số, STBH, Ngân hàng)" --> F_END["Endorsement Flow: Tính phí +/- -> Duyệt -> Phụ lục SĐBS"]
    G3 -- "Yêu cầu Hủy giữa kỳ" --> G4{"Có Claim mở / đã trả?"}
    G4 -- "Không có Claim" --> F_CAN_OK["Tính Hoàn phí ngắn hạn 80% + Thu hồi Hoa hồng -> CancelledRefunded"]
    G4 -- "Đã có Claim" --> F_CAN_BLK["Chặn hoàn phí / Chỉ chấm dứt hiệu lực theo quy tắc"]
    G3 -- "Trước hết hạn T-45 / T-30 / T-15 / T-7" --> F_REN["Renewal Engine: Sinh Task Tái tục + Áp NCB -> Báo giá kỳ mới"]

    ST_ACT --> S5["5. Tiếp nhận FNOL (Portal / Hotline / Xưởng MiniService)"]
    S5 --> G5{"Triage Guard: Trong kỳ HĐ + Đúng gói BH + Không trùng + <= STBH?"}
    G5 -- "Vi phạm điều kiện" --> ST_CLM_DENY["Từ chối tiếp nhận FNOL (Ghi mã lý do)"]
    G5 -- "Hợp lệ" --> S6["Phân công GĐV (SLA 30p) -> Giám định Hiện trường & Ảnh (SLA 24h)"]
    S6 --> S7["Báo giá Xưởng MiniService -> Trừ Khấu hao + Chế tài + Khấu trừ x Lỗi %"]
    S7 --> G6{"Hạn mức Phê duyệt Bồi thường?"}
    G6 -- "<= 30 triệu (GĐV L1)" --> S8A["Duyệt L1 -> Lệnh Bảo lãnh Sửa chữa"]
    G6 -- "> 30 triệu (Trưởng phòng / Hãng BH)" --> S8B["Duyệt L2 (4-Eyes) + Kiểm tra Giải chấp Ngân hàng Lienholder"]
    S8A --> S9["Kiểm hóa đơn VAT xưởng -> Chi trả UNC (Payout) + Thế quyền -> CLOSED"]
    S8B --> S9
```

---

### 2.2. Máy trạng thái & Quy tắc Chuyển đổi chi tiết (5 State Machines)

#### A. State Machine 1: Vòng đời Báo giá & Hợp đồng (`PolicyStatus` + `UnderwritingStatus`)
Thay thế mô hình 4 trạng thái rời rạc hiện tại bằng vòng đời **11 trạng thái chặt chẽ**:

1. `Draft` (Nháp thông tin xe/khách)
2. `Quoted` (Đã tính phí đa hãng, gửi báo giá cho khách — hiệu lực báo giá 15 ngày)
3. `PendingInspection` (Chờ tải đủ ảnh giám định đầu vào 4 góc + VIN + Odo)
4. `PendingUW` (Chờ Thẩm định viên đánh giá rủi ro)
5. `UWReferred` (Chuyển cấp Trưởng phòng/Hãng BH duyệt ngoại lệ)
6. `UWRejected` (Từ chối bảo hiểm — trạng thái kết thúc, tự hoàn tiền treo nếu khách lỡ chuyển khoản)
7. `PendingPayment` (Đã `UWApproved`, chờ thu phí đủ hoặc thu kỳ 1 theo lịch thanh toán)
8. `IssuedPendingCert` (Đã thu đủ phí, chờ đồng bộ Số GCN chính thức & QR từ cổng Hãng BH)
9. `Active` (Đang hiệu lực bảo hiểm — trạng thái duy nhất được phép mở FNOL trong thời hạn `[StartDate, EndDate]`)
10. `ExpiringSoon` (Còn `<= 45 ngày` hiệu lực — tự động gắn cờ tái tục bởi Background Job)
11. Trạng thái đóng/kết thúc: `Renewed` (Đã tái tục sang hợp đồng nối tiếp `ParentPolicyId`), `Expired` (Hết hạn tự nhiên), `CancelledRefunded` (Hủy giữa kỳ có hoàn phí), `CancelledNoRefund` (Hủy do có bồi thường / quá hạn hoàn), `Lapsed` (Quá hạn tái tục > 30 ngày không gia hạn).

**Ma trận Guard Chuyển trạng thái Bắt buộc:**
- `Quoted -> PendingPayment`: Chỉ xảy ra khi thỏa Rule Auto-UW **HOẶC** đã qua `PendingUW -> UWApproved`. **Cấm tuyệt đối** `AddReceiptAsync` tự động đổi `UnderwritingStatus`.
- `PendingPayment -> Active`: Yêu cầu `UnderwritingStatus == Approved` **VÀ** `ValidPaidAmount >= RequiredActivationAmount` **VÀ** `TermsAcknowledgedAt != null`.
- `Active -> CancelledRefunded`: Yêu cầu `HasApprovedOrPaidClaims == false` và phải có `CancellationReasonCode` + bản ghi `RefundReceipt` + bản ghi `CommissionClawback`.

#### B. State Machine 2: Sửa đổi Bổ sung (`PolicyEndorsement`)
- Trạng thái: `Draft` → `PendingUW` *(chỉ khi thay đổi STBH, mục đích sử dụng hoặc ĐKBS)* → `Approved` → `PendingFeeSettlement` *(nếu phát sinh phụ phí thu thêm `AP` hoặc hoàn phí `RP`)* → `Issued` *(xuất Phụ lục SĐBS PDF)* / `Rejected`.
- Các loại SĐBS chuẩn tại Việt Nam:
  1. `PlateNumberUpdate`: Cập nhật biển số chính thức cho xe mới từ `MiniShowroom` (từ `TMP-VIN` sang `30K-xxx.xx`) — phí không đổi (`DeltaPremium = 0`).
  2. `OwnershipTransfer`: Sang tên đổi chủ hợp đồng (kế thừa hoặc kết thúc đơn cũ).
  3. `SumInsuredOrRiderChange`: Tăng/giảm STBH hoặc bổ sung ĐKBS Thủy kích/Chính hãng — tính phụ phí theo tỷ lệ ngày còn lại: $\text{DeltaPremium} = (\text{NewAnnual} - \text{OldAnnual}) \times \frac{\text{RemainingDays}}{365}$.
  4. `LienholderUpdate`: Bổ sung hoặc giải chấp Ngân hàng thụ hưởng.

#### C. State Machine 3: Chu trình Tái tục (`RenewalTask`)
- Trạng thái: `Scheduled_T45` → `Quoting_NCB` → `Contacted_T30` → `FollowUp_T15` → `Urgent_T7` → `Won_Renewed` / `Lost_Price` / `Lost_Competitor` / `Lost_SoldVehicle` / `Lapsed`.
- **Quy tắc tính NCB (No-Claim Bonus / Malus) khi tái tục:**
  - `0 Claim` năm trước: Giảm `10%` phí cơ bản (tối đa lũy kế 3 năm không tổn thất giảm `25%`).
  - `1 Claim` (`Loss Ratio <= 50%`): Giữ nguyên phí `0%`.
  - `>= 2 Claims` hoặc `Loss Ratio > 100%`: Tăng phí (`+15%` đến `+30%`) hoặc chuyển `PendingUW` bắt buộc áp mức khấu trừ cao hơn (`1.000.000đ` hoặc `2.000.000đ`).

#### D. State Machine 4: Tiếp nhận FNOL & Giám định Bồi thường (`ClaimStatus`)
Thay thế 4 trạng thái thô (`Filed, Approved, Rejected, Paid`) bằng quy trình **11 trạng thái chuẩn FS-CM**:
1. `FNOL_Filed`: Khách hàng / `MiniService` / Hotline khai báo sự cố ban đầu.
2. `TriageVerified`: Đã qua 5 bộ lọc hợp lệ tự động (`Active` tại thời điểm `IncidentDate`, `IncidentDate <= Today`, `ClaimAmount <= SumInsured`, khớp loại hình BH với loại tổn thất, không trùng vụ khác).
3. `SurveyAssigned`: Đã chỉ định Giám định viên & Gara (`MiniService` hoặc gara liên kết), đồng hồ SLA 24h bắt đầu chạy.
4. `SurveyCompleted`: GĐV đã hoàn tất kiểm tra hiện trường, tải lên tối thiểu 6 ảnh (toàn cảnh có biển số, cận cảnh vết hư hỏng, góc đối chiếu, bảng đồng hồ Odo, số khung VIN, giấy tờ xe/GPLX).
5. `EstimateReviewed`: Xưởng sửa chữa nộp bảng kê chi tiết từng hạng mục (`ClaimEstimateItems`); GĐV đối chiếu giá phụ tùng & nhân công.
6. `PendingApproval_L1`: Hồ sơ `NetApprovedAmount <= 30.000.000đ` chờ GĐV có thẩm quyền L1 duyệt.
7. `PendingApproval_L2`: Hồ sơ `> 30.000.000đ` hoặc tổn thất toàn bộ (`Total Loss >= 75% giá trị xe`) hoặc có cờ gian lận — bắt buộc **Trưởng phòng Bồi thường / Hãng BH** duyệt cấp 2.
8. `ApprovedForRepair`: Đã duyệt phương án chi phí & phát hành **Thư Bảo lãnh Sửa chữa (.pdf)** gửi Xưởng `MiniService`.
9. `InvoiceVerified`: Xưởng sửa chữa hoàn tất, nộp Hóa đơn GTGT hợp lệ + Biên bản nghiệm thu bàn giao xe của chủ xe; kế toán kiểm tra Giải chấp Ngân hàng (nếu trả tiền mặt cho chủ xe).
10. `Paid`: Đã lập Ủy nhiệm chi (`PayoutRefNo` + `PaidAt`) trả cho Xưởng / Chủ xe / Bên thứ 3.
11. `SubrogationPending` (nếu có bên thứ 3 có lỗi cần đòi thế quyền) → `Closed` (hoặc `Rejected` / `Reopened` nếu bổ sung tình tiết mới).

**Công thức tính Số tiền Bồi thường Duyệt chi (`NetApprovedAmount`):**
$$\text{BaseApproved} = \sum \text{ApprovedLineAmount}$$
$$\text{AfterDepreciation} = \text{BaseApproved} - \text{PartsDepreciationAmount}$$
$$\text{AfterFaultAndPenalty} = \text{AfterDepreciation} \times \text{InsuredLiabilityRatio\%} \times (1 - \text{SanctionPenalty\%})$$
$$\text{NetApprovedAmount} = \max\left(0,\ \text{AfterFaultAndPenalty} - \text{PolicyDeductible}\right)$$
*(Trong đó: `PartsDepreciationAmount` áp theo bảng khấu hao tuổi xe nếu không có ĐKBS Không khấu hao; `SanctionPenalty%` áp dụng 10–30% nếu thiếu biên bản CSGT/chậm khai báo quá 5 ngày theo quy tắc bảo hiểm; `PolicyDeductible` mặc định `500.000đ` hoặc theo hợp đồng).*

#### E. State Machine 5: Kế toán Hoa hồng & Bảng kê Đối soát Hãng BH (`CommissionStatus` & `BordereauStatus`)
- **Hoa hồng (`CommissionLedger`):** `Accrued` *(tính ngay khi đơn Active)* → `Payable` *(khi thu đủ 100% phí vào tài khoản)* → `Settled` *(đã đối soát cấn trừ với Hãng / chi cho Sales)* hoặc `ClawedBack` *(bị thu hồi 100% hoặc theo tỷ lệ khi hợp đồng hủy hoàn phí trong cửa sổ clawback)*.
- **Bảng kê Nộp phí Hãng BH (`InsurerBordereau`):** `Draft` *(gom các đơn đã thu tiền chưa nộp theo chu kỳ 7/15/30 ngày)* → `SubmittedToInsurer` → `Reconciled` → `Remitted` *(chuyển khoản phần `Tổng thu hộ - Hoa hồng được giữ lại`)*.

---

### 2.3. Chuẩn hóa Công thức Định phí & Tích hợp Liên ứng dụng (Vietnam 2026)

#### Bảng tra chuẩn Phí TNDS Bắt buộc (Trích khung Nghị định 67/2023/NĐ-CP — VNĐ/năm, chưa VAT 10%)
- Ô tô không kinh doanh vận tải (`<= 6 chỗ`): `437.000đ` net (`480.700đ` gồm VAT)
- Ô tô không kinh doanh vận tải (`6 – 11 chỗ`): `794.000đ` net (`873.400đ` gồm VAT)
- Ô tô kinh doanh vận tải (`<= 6 chỗ` / Taxi-Công nghệ): `756.000đ` net (`831.600đ` gồm VAT)
- Xe Pickup / Minivan (`< 3 tấn` không KDVT): `437.000đ` net (`480.700đ` gồm VAT)
- Xe tải (`< 3 tấn`): `853.000đ` net | `3 – 8 tấn`: `1.660.000đ` net | `8 – 15 tấn`: `2.746.000đ` net | `> 15 tấn`: `3.200.000đ` net.
*(Tất cả cấu hình trong bảng Master `Mst_TariffRule`, không hardcode trong mã C#!)*

#### Hợp đồng Tích hợp Liên ứng dụng Chuẩn Production
1. **`MiniShowroom` → `POST /api/v1/ext/showroom-issuance` (thay `/api/ext/auto-policy`):**
   - Bắt buộc header `Idempotency-Key` (tránh tạo đúp 2 hợp đồng khi retry mạng).
   - Nhận `Customer (CCCD/MST, SĐT)`, `Vehicle (VIN, EngineNo, Model, Year, SeatCount, UsageType)`, `LienholderBankCode` (nếu mua trả góp), `DesiredPackages` (`[CompulsoryTPL, PhysicalDamage]`), `SelectedInsurerCode` (nếu trống thì lấy Hãng có `IsDefault = true`, không lấy bừa `insurers[0]`).
   - Trả về bộ hợp đồng kèm link PDF Chứng nhận & QR xác thực.
2. **`MiniService` → `GET /api/v1/vehicles/lookup?plateOrVin=` & `POST /api/v1/ext/garage-fnol`:**
   - `lookup` trả về **danh sách tất cả hợp đồng đang hiệu lực** của xe đó (VD: cả TNDS + Vật chất + Tai nạn người ngồi) kèm `LienholderBank`, `Deductible`, danh sách `Riders` (được sửa chính hãng hay không).
   - `garage-fnol` tạo Claim ở trạng thái `TriageVerified`, gán thẳng `GarageId` của `MiniService`, và cho phép xưởng đẩy danh sách hạng mục báo giá `ClaimEstimateItems`.
3. **`MiniInsurance` ↔ `QinvoiceLite` (Hóa đơn điện tử TT78):**
   - Gọi xuất XML TT78 2.1.0 + ký số XAdES-BES khi thu phí hoặc khi lập bảng kê hoa hồng gửi Hãng BH; lưu `EinvoiceLookupCode`, `InvoiceNo`, `XmlSignedUrl`.
4. **`MiniInsurance` ↔ `MiniSSO`:**
   - Xác thực JWT Bearer + Role Claims; map `OrgId` theo Tenant Claim hoặc Cookie/Header hợp lệ có kiểm tra quyền truy cập.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% PURE REACT SPA)

### 3.1. Quy tắc Xóa bỏ 100% Razor MVC & Chuẩn hóa Giao diện React

1. **Gỡ bỏ triệt để Legacy Razor UI:**
   - Xóa toàn bộ 9 file trong `Views/` (`Home/Index.cshtml`, `Insurer/Index.cshtml`, `Org/Index.cshtml`, `Policy/*.cshtml`, `Shared/_Layout.cshtml`, `_ViewImports.cshtml`, `_ViewStart.cshtml`).
   - Gỡ bỏ `LegacyController`, `InsurerController`, `PolicyController`, `OrgController` khỏi `Controllers/Controllers.cs` (chỉ giữ `HomeController.Index` phục vụ `wwwroot/index.html` hoặc chuyển sang `MapFallbackToFile`).
   - **Xóa ngay thẻ `<a href="/Policy">Bản in MVC</a>` tại `clientapp/src/App.jsx` dòng 150.**
   - Đảm bảo 100% màn hình nghiệp vụ, quản trị tổ chức `/Org`, in ấn PDF/Excel, và cấu hình đều nằm trực tiếp trong React SPA (không có bất kỳ `<iframe>` hoặc `.html` tĩnh phụ nào).
2. **Quy chuẩn Bắt buộc trên Từng Màn hình Master (10/10 màn hình):**
   - Hiển thị rõ ràng trên **Sidebar chính** (phân nhóm: *Nghiệp vụ Cốt lõi*, *Danh mục Master*, *Tài chính & Đối soát*, *Báo cáo BI*, *Hệ thống*), có ô tìm kiếm nhanh chức năng.
   - Có đầy đủ CRUD thật (Thêm mới Modal/Drawer, Sửa, Khóa/Ngừng dùng — Validation chặt chẽ, Toast thông báo rõ ràng).
   - Có **Thanh tìm kiếm + Bộ lọc trạng thái + Phân trang chuẩn `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`).
   - Có **Nút `Xuất Excel (.xlsx)`** và **Nút `In / Tải PDF`** ngay trên thanh công cụ của chính màn hình Master đó (ngoài nút cố định trên Header trang chủ).

---

### 3.2. Đặc tả 10 Màn hình Master Data Bắt buộc (Full 1:1 DB Columns)

#### 1. Công ty Bảo hiểm Đối tác (`/masters/insurers`) — *Nâng cấp từ màn hình 3 cột hiện tại*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK -> Orgs)`, `Code (varchar 20, unique per Org)`, `Name (nvarchar 200)`, `ShortName (nvarchar 60)`, `TaxCode (varchar 20 — MST)`, `Hotline (varchar 30)`, `ClaimsHotline (varchar 30)`, `ClaimsEmail (varchar 120)`, `ContractNo (varchar 60 — Số HĐ đại lý)`, `ContractEffectiveFrom (date)`, `ContractEffectiveTo (date)`, `SettlementCycleDays (int: 7/15/30)`, `BankAccountNo (varchar 40)`, `BankName (nvarchar 120)`, `ApiIntegrationMode (enum: Manual/Webhook/REST)`, `IsDefaultAutoPolicy (bool — Hãng mặc định khi MiniShowroom cấp tự động)`, `IsActive (bool)`, `UpdatedAt (timestamp)`.
- **Tính năng:** CRUD đầy đủ, cảnh báo hợp đồng đại lý sắp hết hạn trong 30 ngày, phân trang 15/25/50, Excel/PDF.

#### 2. Sản phẩm & Ma trận Biểu phí (`/masters/tariffs`) — *Mới*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `InsurerId (int FK -> Insurers)`, `ProductCode (varchar 40)`, `ProductName (nvarchar 180)`, `InsuranceType (enum: CompulsoryTPL / PhysicalDamage / PassengerAccident / CombinedCombo)`, `VehicleCategory (enum: SedanUnder6 / SuvMpv6To11 / Pickup / TruckUnder3T / Truck3To8T / Truck8To15T / TruckOver15T / ElectricVehicle)`, `UsageType (enum: NonCommercial / CommercialCargo / RideHailingTaxi / DrivingSchool)`, `MinVehicleAge (int)`, `MaxVehicleAge (int)`, `FixedNetPremium (numeric(18,2) — áp cho TNDS NĐ67)`, `BaseRatePct (numeric(6,4) — áp cho Vật chất/TNNN)`, `MinPremium (numeric(18,2))`, `VatRatePct (numeric(5,2) = 10.00)`, `MotorFundPct (numeric(5,2) = 1.00)`, `DefaultSumInsuredLimit (numeric(18,2))`, `EffectiveFrom (date)`, `EffectiveTo (date?)`, `IsActive (bool)`.
- **Tính năng:** Cho phép nhân bản bảng phí năm trước, kiểm tra khoảng tuổi xe không chồng lấn, test thử công thức ngay tại màn hình.

#### 3. Điều khoản Bổ sung & Mức Khấu trừ (`/masters/riders`) — *Mới*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `Code (varchar 20 — VD: DKBS-001..008)`, `Name (nvarchar 160 — VD: Thủy kích, Sửa chữa chính hãng, Mất cắp bộ phận, Không khấu hao thay mới, Cứu hộ miễn phí)`, `InsurerId (int? FK -> Insurers)`, `ApplicableType (enum: PhysicalDamage / CompulsoryTPL / All)`, `PricingMode (enum: PercentOfSumInsured / FixedAmount / PercentDiscountOnDeductible)`, `RateOrAmount (numeric(18,4))`, `MinFee (numeric(18,2))`, `DeductibleLevel (numeric(18,2) — 500k / 1tr / 2tr / 3tr)`, `CoverageSummary (nvarchar 500)`, `ExclusionNote (nvarchar 500)`, `IsActive (bool)`.
- **Tính năng:** Cấu hình điều khoản đi kèm và tỷ lệ giảm phí khi khách chọn mức khấu trừ cao.

#### 4. Hồ sơ Khách hàng / Chủ xe (`/masters/customers`) — *Mới (Tách khỏi text trên Policy)*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `CustomerCode (varchar 30, unique per Org)`, `CustomerType (enum: Individual / Corporate)`, `FullName (nvarchar 200)`, `IdentityOrTaxNo (varchar 30 — CCCD 12 số hoặc MST 10/13 số, unique per Org)`, `Phone (varchar 20)`, `Email (varchar 120)`, `DateOfBirth (date?)`, `Address (nvarchar 250)`, `ProvinceCity (nvarchar 80)`, `BankAccountNo (varchar 40?)`, `BankName (nvarchar 100?)`, `KycStatus (enum: Unverified / Verified)`, `CustomerTier (enum: Standard / VIP / FleetCorporate)`, `ConsentPersonalDataAt (timestamp? — NĐ 13/2023)`, `TotalPoliciesCount (computed)`, `ActiveClaimsCount (computed)`, `CreatedAt (timestamp)`.
- **Tính năng:** Tra cứu nhanh theo CCCD/MST/SĐT, phát hiện trùng CCCD/MST để gộp hồ sơ, xem tab Lịch sử Xe + Hợp đồng + Công nợ + Bồi thường của khách.

#### 5. Hồ sơ Phương tiện & Lịch sử Tổn thất (`/masters/vehicles`) — *Mới (Tách khỏi text trên Policy)*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `CustomerId (int FK -> Customers)`, `PlateNumber (varchar 20 — lưu cả dạng hiển thị và NormalizedPlate bỏ `-`, `.`)`, `VinNumber (varchar 25 — Số khung 17 ký tự, unique per Org khi có)`, `EngineNumber (varchar 30 — Số máy)`, `Brand (nvarchar 60)`, `Model (nvarchar 100)`, `TrimVersion (nvarchar 80)`, `ManufactureYear (int)`, `VehicleCategory (enum)`, `UsageType (enum)`, `SeatCount (int)`, `PayloadTons (numeric(8,2))`, `EstimatedMarketValue (numeric(18,2))`, `FirstRegistrationDate (date?)`, `InspectionExpiryDate (date?)`, `CurrentNcbLevel (int: -2 đến +3)`, `OdometerKm (int?)`, `IsElectricVehicle (bool)`, `IsBlacklisted (bool)`, `BlacklistReason (nvarchar 250?)`, `CreatedAt (timestamp)`.
- **Tính năng:** Khóa nhập liệu nếu biển số hoặc VIN đã có đơn cùng loại đang hiệu lực, xem lịch sử toàn bộ các kỳ bảo hiểm & bồi thường theo vòng đời xe.

#### 6. Tư vấn viên, Đại lý con & Chứng chỉ BTC (`/masters/agents`) — *Mới*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `BranchId (int FK -> OrgBranches)`, `AgentCode (varchar 30, unique)`, `FullName (nvarchar 160)`, `Phone (varchar 20)`, `Email (varchar 120)`, `ChannelType (enum: InternalSales / ShowroomStaff / CollaboratorCTV / SubAgency)`, `AgentLicenseNo (varchar 50 — Số chứng chỉ đại lý BH theo TT67/2023)`, `LicenseIssuedDate (date?)`, `LicenseExpiryDate (date?)`, `SupervisorAgentId (int? FK -> Agents)`, `SsoUserId (varchar 100?)`, `TaxCode (varchar 20?)`, `BankAccountNo (varchar 40?)`, `BankName (nvarchar 100?)`, `IsActive (bool)`.
- **Tính năng:** Tự động cảnh báo chứng chỉ đại lý hết hạn; là cơ sở gán quyền xem khách hàng, phân bổ Task tái tục và tính hoa hồng chia sẻ.

#### 7. Xưởng Sửa chữa & Gara Bảo lãnh (`/masters/garages`) — *Mới*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `GarageCode (varchar 30, unique)`, `Name (nvarchar 200)`, `GarageTier (enum: AuthorizedOEM / PartnerStandard / External)`, `ProvinceCity (nvarchar 80)`, `Address (nvarchar 250)`, `Hotline (varchar 30)`, `ServiceAdvisorName (nvarchar 120)`, `ServiceAdvisorPhone (varchar 20)`, `TaxCode (varchar 20)`, `BankAccountNo (varchar 40)`, `BankName (nvarchar 100)`, `IsLinkedMiniService (bool)`, `MiniServiceEndpoint (varchar 250?)`, `HasDirectGuarantee (bool — Bảo lãnh thanh toán trực tiếp)`, `StandardLaborRate (numeric(18,2))`, `PartsDiscountPct (numeric(5,2))`, `AvgRepairTatDays (numeric(5,1))`, `IsActive (bool)`.
- **Tính năng:** Kết nối trực tiếp vào bước Giám định & Chi trả Bồi thường, theo dõi KPI thời gian sửa chữa và tỷ lệ chênh lệch báo giá.

#### 8. Ngân hàng & Tổ chức Tín dụng Thụ hưởng (`/masters/banks`) — *Mới*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `BankCode (varchar 20, unique)`, `BankName (nvarchar 180)`, `BranchName (nvarchar 180)`, `LienContactName (nvarchar 120)`, `LienContactEmail (varchar 120)`, `Hotline (varchar 30)`, `StandardLienClause (nvarchar 1000 — Văn bản ghi trên Giấy chứng nhận BH)`, `RequireReleaseOverAmount (numeric(18,2) — Ngưỡng tiền BT bắt buộc có văn bản giải chấp)`, `IsActive (bool)`.
- **Tính năng:** Tự động chèn Điều khoản Thụ hưởng vào file PDF Giấy chứng nhận khi chọn Ngân hàng; khóa nút chi trả tiền mặt trực tiếp cho chủ xe trong Claim nếu chưa đính kèm thư giải chấp.

#### 9. Cấu hình Biểu Hoa hồng Đại lý (`/masters/commissions`) — *Mới*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (int PK)`, `OrgId (uuid FK)`, `InsurerId (int FK -> Insurers)`, `InsuranceType (enum)`, `ChannelType (enum)`, `InsurerCommissionPct (numeric(5,2) — Mức hưởng từ Hãng BH)`, `LegalCapPct (numeric(5,2) — Trần luật TT67/2023: VD 20% TNDS / 10–15% Vật chất)`, `AgentSharePct (numeric(5,2) — % chi lại Sales/Showroom/CTV)`, `ManagerOverridePct (numeric(5,2))`, `ClawbackWindowDays (int = 365)`, `EffectiveFrom (date)`, `EffectiveTo (date?)`, `IsActive (bool)`.
- **Tính năng:** Ngăn chặn cấu hình vượt `LegalCapPct` theo Thông tư 67/2023/TT-BTC; là nguồn duy nhất sinh `CommissionLedger`.

#### 10. Chi nhánh & Tổ chức Multi-Tenant (`/masters/orgs`) — *Chuyển từ Razor `/Org` sang React*
- **Cột DB & Kiểu dữ liệu:**
  - `Id (uuid PK)`, `Code (varchar 30)`, `Name (nvarchar 200)`, `TaxCode (varchar 20)`, `Address (nvarchar 250)`, `ApiKey (varchar 80, unique)`, `DefaultInsurerId (int? FK)`, `AutoUwMaxSumInsured (numeric(18,2) = 1,500,000,000)`, `ClaimApprovalLimitL1 (numeric(18,2) = 30,000,000)`, `ClaimApprovalLimitL2 (numeric(18,2) = 150,000,000)`, `RenewalLeadDays (int = 45)`, `SsoTenantSlug (varchar 60?)`, `IsActive (bool)`, `CreatedAt (timestamp)`.
- **Tính năng:** Tạo mới / Chuyển đổi chi nhánh đang thao tác trực tiếp bằng React (không reload qua MVC), cấu hình định mức duyệt thẩm định/bồi thường theo từng đại lý.

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Toàn bộ **8 Báo cáo** dưới đây phải có bộ lọc đa chiều, phân trang `15 / 25 / 50` dòng/trang, click dòng để Drill-down sang chứng từ gốc, và nút **`Xuất Excel (.xlsx)` + `In / Tải PDF` (+ `XML TT78 / Hilo`)** ngay thanh công cụ báo cáo.

### 4.1. Bảng Đặc tả 8 Báo cáo BI & Pháp lý

#### 1. Báo cáo Doanh thu Phí Bảo hiểm & Tỷ lệ Thực thu (`/reports/premium-revenue`)
- **Công thức chuẩn kế toán bảo hiểm:**
  - $\text{GWP (Phí gộp cấp đơn)} = \sum \text{TotalPayable}$ (các đơn có ngày hiệu lực phát sinh trong kỳ, không gồm Nháp/Từ chối UW).
  - $\text{Net Written Premium (Phí thuần sau VAT & Hủy)} = \sum (\text{NetPremiumBeforeVat}) - \sum \text{RefundAmount}$.
  - $\text{Earned Premium (Phí thực hưởng theo thời gian)} = \sum_{i} \left(\text{NetWritten}_i \times \frac{\text{Số ngày hiệu lực nằm trong kỳ báo cáo}}{\text{Tổng số ngày hiệu lực HĐ}_i}\right)$.
  - $\text{Collection Rate (\%)} = \frac{\text{ValidReceiptsInPeriod}}{\text{GWP}} \times 100\%$.
- **Chiều phân tích & Biểu đồ:** Nhóm theo Tháng/Quý, Hãng BH, Sản phẩm (TNDS / Vật chất / TNNN), Kênh bán (`MiniShowroom` / Direct / CTV), Chi nhánh. Biểu đồ Stacked Column (GWP vs Đã thu vs Hoàn phí) + Line xu hướng `Earned Premium`.
- **Drill-down:** Click từng cột/hãng để mở bảng chi tiết Hợp đồng + Biên nhận tương ứng.

#### 2. Báo cáo Tỷ lệ Bồi thường & Hiệu quả Rủi ro (`/reports/loss-ratio`)
- **Công thức Actuarial chuẩn ngành:**
  - $\text{Incurred Claims (Tổng bồi thường phát sinh)} = \sum \text{PaidClaims} + \sum \text{ApprovedPendingPayout} + \sum \text{OpenEstimatedReserve}$.
  - $\text{Loss Ratio (\%)} = \frac{\text{Incurred Claims}}{\text{Earned Premium}} \times 100\%$.
  - $\text{Claim Frequency (\%)} = \frac{\text{Số vụ BT hợp lệ}}{\text{Số xe-năm hiệu lực (Vehicle-Years)}} \times 100\%$.
  - $\text{Average Claim Severity} = \frac{\text{Tổng tiền duyệt bồi thường}}{\text{Số vụ BT được duyệt}}$.
- **Chiều phân tích & Biểu đồ:** Theo Hãng BH, Dòng xe/Hãng xe, Tuổi xe (`0–2`, `3–5`, `6–8`, `>8 năm`), Loại sử dụng (`KDVT` vs `Gia đình`), ĐKBS Thủy kích. Biểu đồ Scatter Plot (`Frequency` trục X vs `Severity` trục Y) + Bảng Heatmap tô cảnh báo đỏ nếu `Loss Ratio > 65%`.
- **Drill-down:** Click vào phân khúc đỏ để liệt kê danh sách các xe/hợp đồng có mức bồi thường vượt phí đóng.

#### 3. Báo cáo Hoa hồng Môi giới & Thu hồi Clawback (`/reports/commissions`)
- **Công thức chuẩn TT67/2023:**
  - $\text{Gross Brokerage Commission} = \sum (\text{NetPremiumBeforeVat} \times \text{InsurerCommissionPct})$.
  - $\text{Agent Payout Commission} = \sum (\text{NetPremiumBeforeVat} \times \text{AgentSharePct}) + \text{OverrideBonus}$.
  - $\text{Clawback Deduction} = \sum \text{ClawbackAmount}$ (từ các đơn hủy/hoàn phí trong cửa sổ clawback).
  - $\text{Net Brokerage Margin} = \text{Gross Brokerage Commission} - \text{Agent Payout Commission} - \text{Clawback Deduction}$.
- **Chiều phân tích & Biểu đồ:** Theo Sales/Đại lý con/Showroom, Hãng BH, Trạng thái (`Tạm tính` / `Đủ điều kiện chi` / `Đã quyết toán` / `Thu hồi`), kèm cột cờ kiểm tra trần luật TT67 (`Pass / Exceed Warning`). Biểu đồ Horizontal Bar xếp hạng Top 10 Tư vấn viên & Showroom theo `Net Margin`.

#### 4. Báo cáo Tuổi nợ Thu phí & Công nợ Phải trả Hãng BH (`/reports/aging-bordereaux`)
- **Công thức:**
  - $\text{AR Khách hàng (Phải thu)} = \text{TotalPayable} - \sum \text{ValidReceipts}$ (phân nhóm `0–7 ngày`, `8–15 ngày`, `16–30 ngày`, `>30 ngày quá hạn`).
  - $\text{AP Hãng BH (Phải trả thu hộ ròng)} = \sum \text{CollectedPremium} - \text{RetainedBrokerageCommission} - \sum \text{RemittedToInsurer}$.
- **Chiều phân tích & Biểu đồ:** 2 tab chuyển đổi mượt (`Phải thu Khách hàng/Đại lý` & `Bảng kê Nộp phí Hãng BH - Bordereaux`). Biểu đồ Aging Stacked Bar + nút tạo nhanh **Bảng kê nộp phí định kỳ (Excel/PDF)** gửi kế toán Hãng BH.

#### 5. Báo cáo Phễu Tái tục & Tỷ lệ Giữ chân (`/reports/renewals`)
- **Công thức:**
  - $\text{Expiring Pool} = \text{Số HĐ có EndDate nằm trong kỳ}$.
  - $\text{Contacted Rate (\%)} = \frac{\text{Số Task đã liên hệ}}{\text{Expiring Pool}} \times 100\%$.
  - $\text{Renewal Retention Rate (\%)} = \frac{\text{Số HĐ đã phát hành đơn nối tiếp}}{\text{Expiring Pool}} \times 100\%$.
  - $\text{Premium Retention Rate (\%)} = \frac{\text{Phí đơn tái tục mới}}{\text{Phí đơn cũ hết hạn}} \times 100\%$.
- **Chiều phân tích & Biểu đồ:** Phễu 5 bước (`Đến hạn` → `Đã báo giá NCB` → `Đã liên hệ` → `Chờ đóng phí` → `Đã tái tục`), Donut Lý do mất khách (`Giá cao`, `Bán xe`, `Không hài lòng BT`, `Mua qua kênh khác`), so sánh tỷ lệ giữ chân giữa các Sales.

#### 6. Báo cáo SLA Giám định Bồi thường & Hiệu suất Gara (`/reports/claims-sla`)
- **Công thức:**
  - $\text{Assign TAT (phút)} = \text{AssignedAt} - \text{CreatedAt}$ (Chuẩn $\le 30$ phút).
  - $\text{Survey TAT (giờ)} = \text{SurveyedAt} - \text{AssignedAt}$ (Chuẩn $\le 24$ giờ).
  - $\text{Settlement Cycle Time (ngày)} = \text{PaidAt} - \text{CreatedAt}$ (Chuẩn $\le 5$ ngày làm việc).
  - $\text{Estimate Variance (\%)} = \frac{\text{ProposedGarageAmount} - \text{NetApprovedAmount}}{\text{ProposedGarageAmount}} \times 100\%$.
  - $\text{SLA Breach Rate (\%)} = \frac{\text{Số hồ sơ trễ hạn}}{\text{Tổng hồ sơ hoàn tất}} \times 100\%$.
- **Chiều phân tích & Biểu đồ:** Theo Giám định viên, Xưởng `MiniService` vs Gara ngoài, Loại tổn thất. Biểu đồ Grouped Bar so sánh Thời gian thực tế vs Đường chuẩn SLA mục tiêu.

#### 7. Báo cáo Kiểm toán Ngoại lệ & Cảnh báo Rủi ro Gian lận (`/reports/exceptions`)
- **Công thức Chấm điểm Rủi ro (`RiskScore 0–100`):**
  - Tai nạn xảy ra trong $\le 15$ ngày kể từ ngày hiệu lực đầu tiên (`+30 điểm`).
  - Cùng Biển số / Số khung VIN phát sinh $\ge 3$ hồ sơ BT trong 12 tháng (`+25 điểm`).
  - Tai nạn trong $\le 7$ ngày trước khi hợp đồng hết hạn với mức yêu cầu $> 20\text{ triệu}$ (`+20 điểm`).
  - Giá trị yêu cầu BT $> 50\% \text{ SumInsured}$ (`+15 điểm`).
  - Chênh lệch STBH so với `EstimatedMarketValue` $> \pm 20\%$ (`+10 điểm`).
- **Chiều phân tích:** Tự động lọc danh sách hồ sơ `High Risk (>= 60đ)` và `Medium Risk (30–59đ)`, kèm lịch sử thao tác nhạy cảm (`AuditLogs`: Hủy biên nhận, Mở khóa chi trả, Duyệt ngoại lệ).

#### 8. Báo cáo Nghiệp vụ Định kỳ Thông tư 67/2023/TT-BTC & Đối soát XML TT78 (`/reports/regulatory-tt67`)
- **Nội dung & Công thức:** Tổng hợp đúng định dạng sổ theo dõi khai thác đại lý/môi giới gửi Hãng BH và cơ quan quản lý: Số lượng đơn cấp mới, Số đơn SĐBS, Số đơn hủy hoàn phí, Doanh thu phí gốc theo 3 nhóm nghiệp vụ bắt buộc, Quỹ BHXCG `1%` (đối với TNDS), Hoa hồng đại lý, và Trạng thái phát hành **Hóa đơn điện tử TT78 2.1.0**.
- **Hành động:** Nút **`XML TT78 / Hilo`** ngay trên từng dòng giao dịch để xem modal XML chuẩn hóa, kiểm định 12 tiêu chí TT78 và đẩy nghiệm thu Hilo UAT; xuất Excel chuẩn mẫu báo cáo định kỳ.

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (7 Vai trò Chuẩn Doanh nghiệp)

| Nghiệp vụ / Quyền thao tác | `Sales / Broker` | `Thu ngân / Kế toán` | `Thẩm định viên (UW)` | `Tiếp nhận FNOL` | `Giám định viên (Adjuster)` | `Trưởng phòng / GĐ` | `Admin / Tuân thủ` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Xem Danh mục KH, Xe, Bảng phí | Chỉ phạm vi chi nhánh/cá nhân | Đọc toàn chi nhánh | Đọc | Đọc | Đọc | Toàn bộ | CRUD |
| Sửa Biểu phí, ĐKBS, Hoa hồng | ✗ | ✗ | ✗ | ✗ | ✗ | Xem | CRUD (Dual Control) |
| Lập Báo giá, Tạo đơn & Upload ảnh xe | ✓ | ✗ | ✓ | ✗ | ✗ | ✓ | ✓ |
| Duyệt / Từ chối Thẩm định (UW) | ✗ | ✗ | ✓ ($\le 2\text{ tỷ}$) | ✗ | ✗ | ✓ (Không giới hạn) | ✗ |
| Ghi Biên nhận Thu phí & Đề nghị Hoàn | ✗ | ✓ (Hoàn $\le 5\text{tr}$) | ✗ | ✗ | ✗ | ✓ (Duyệt hoàn $> 5\text{tr}$) | ✗ |
| Hủy / Đảo Biên nhận (`Void Receipt`) | ✗ | Tạo đề xuất | ✗ | ✗ | ✗ | Duyệt đảo | Audit |
| Duyệt SĐBS (`Endorsement`) & Hủy đơn | Tạo đề xuất | Kiểm soát phí +/- | Duyệt phần rủi ro | ✗ | ✗ | Duyệt cuối | ✗ |
| Khai báo FNOL & Phân công GĐV | ✓ (Tạo FNOL hộ) | ✗ | ✗ | ✓ (Triage + Phân công) | ✓ | ✓ | ✗ |
| Giám định & Duyệt mức BT | ✗ | ✗ | ✗ | ✗ | ✓ ($\le 30\text{ triệu}$) | ✓ ($> 30\text{ triệu}$) | ✗ |
| Phát hành Bảo lãnh Xưởng & Chi UNC | ✗ | ✓ (Chỉ sau L1/L2) | ✗ | ✗ | ✓ (Chỉ Bảo lãnh L1) | ✓ (Mọi khoản chi) | ✗ |
| Đối soát Bordereaux & Chi Hoa hồng | ✗ | ✓ (Tạo bảng kê) | ✗ | ✗ | ✗ | Duyệt chi trả | ✗ |
| Xem dữ liệu CCCD/SĐT đầy đủ & Xuất BI | Che PII mặc định | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (Ghi `PiiAccessLog`) |

> **Kiểm soát Tách biệt Nhiệm vụ (Segregation of Duties — 4-Eyes Principle):**
> Hệ thống kiểm tra bắt buộc ở tầng API Service: `Policy.CreatedByUserId != Policy.UnderwrittenByUserId` (người bán không được tự thẩm định đơn của mình); `Claim.AssessedByUserId != Claim.PaidByUserId` (giám định viên không được tự bấm chi tiền UNC); `Receipt.VoidedByUserId != Receipt.CollectedByUserId`.

---

### 5.2. 10 Quy tắc Tự động hóa & SLA Escalation

1. **Background Job Quét Hết hạn (`00:05` hàng ngày):** Chuyển `Active -> Expired` khi `EndDate < Today`, ghi `AuditLog` hệ thống (`Actor = "System.ExpiryWorker"`), **chấm dứt hoàn toàn việc `GET` endpoint tự sửa DB**.
2. **Background Job Sinh Tái tục (`07:00` hàng ngày):** Quét hợp đồng còn 45 ngày (`T-45`), tự động tính NCB dựa trên `Claims` năm qua, sinh `RenewalTask` và gán cho `AgentId` phụ trách. Tự động nâng cấp cảnh báo ở mốc `T-30`, `T-15`, `T-7`, và leo thang lên Quản lý ở mốc `T-1`.
3. **Rule Engine Thẩm định Đầu vào (`Auto-UW` vs `Manual Referral`):**
   - *Auto-UW Approved:* Xe từ `MiniShowroom` (năm SX $\ge \text{CurrentYear} - 1$), Không KDVT, `SumInsured <= 1.5 tỷ`, đủ 4 ảnh chuẩn → Tự động qua `UWApproved`.
   - *Bắt buộc Giám định tay:* Xe $> 8$ năm tuổi, hoặc xe điện EV cần kiểm tra pin, hoặc KDVT/Taxi, hoặc `SumInsured > 1.5 tỷ`, hoặc xe từng có $\ge 2$ vụ BT trong 12 tháng gần nhất.
4. **Chống Cấp Trùng Hợp đồng (`Duplicate Coverage Prevention`):** Nếu `VehicleId` (hoặc chuẩn hóa biển số/VIN) đang có hợp đồng cùng `InsuranceType` có khoảng hiệu lực giao cắt với ngày yêu cầu → Trả `409 Conflict` kèm mã hợp đồng đang tồn tại.
5. **Treo Tiền Thu trước Thẩm định (`Unapplied Deposit Hold`):** Nếu thu tiền trước khi `UWApproved`, biên nhận mang loại `DepositOnHold`, hợp đồng giữ nguyên `PendingUW`. Chỉ chuyển thành thanh toán chính thức và kích hoạt `Active` khi có quyết định `UWApproved` từ nhân sự có thẩm quyền.
6. **Cảnh báo Vi phạm SLA Bồi thường theo Thời gian thực:** Đồng hồ đếm ngược gắn trên từng dòng Claim (`Assign <= 30p`, `Survey <= 24h`, `Settlement <= 5 ngày làm việc`, `TNDS khẩn cấp <= 3 ngày làm việc`). Đổi màu badge `Xanh -> Vàng (còn 20% SLA) -> Đỏ (Quá hạn)` và đẩy lên danh sách ưu tiên của Trưởng phòng.
7. **Tự động Gợi ý Khấu hao & Khấu trừ khi Giám định:** Khi mở tab Giám định, hệ thống tự tính % khấu hao phụ tùng theo `ManufactureYear` (nếu thiếu ĐKBS Không khấu hao), trừ tự động `Policy.DeductibleAmount` và khóa không cho `NetApprovedAmount > Policy.SumInsured`.
8. **Khóa Thụ hưởng Ngân hàng (`Lienholder Lock`):** Hợp đồng gắn `LienholderBankId` tự động chèn Điều khoản Thụ hưởng vào Giấy chứng nhận PDF và **khóa cứng nút Chi trả cho Chủ xe** trên `ClaimDrawer` nếu chưa upload file `Thư giải chấp Ngân hàng` (hoặc phải chọn chi trả thẳng cho Gara sửa chữa).
9. **Tự động Sinh Bút toán Hoa hồng & Thu hồi (`Commission & Clawback Automation`):** Tự động hạch toán ngay thời điểm `Active` và tự động sinh bút toán âm khi hủy đơn `CancelledRefunded` hoặc khi đảo biên nhận `Void Receipt`.
10. **Outbox Pattern cho Liên kết Hệ sinh thái:** Mọi sự kiện đẩy sang `MiniShowroom`, `MiniService`, `QinvoiceLite` đi qua bảng `IntegrationOutbox` với cơ chế retry chống mất đồng bộ khi một dịch vụ tạm gián đoạn.

---

### 5.3. Tuân thủ Pháp luật Việt Nam 2026 & Hardening Hạ tầng Render 512MB

- **Nghị định 67/2023/NĐ-CP (TNDS bắt buộc):**
  - Biểu phí chính xác từng hạng xe; hiển thị rõ Mức trách nhiệm (`150tr/người`, `100tr/vụ tài sản`), tách riêng `1% Quỹ BHXCG`; hỗ trợ Giấy chứng nhận điện tử kèm **QR xác thực công khai** (Điều 7, Điều 8 NĐ 67/2023).
  - Ràng buộc thời hạn tạm ứng bồi thường TNDS trong **3 ngày làm việc** (thiệt hại tính mạng/sức khỏe) và giải quyết bồi thường trong **15 ngày**.
- **Luật Kinh doanh Bảo hiểm `08/2022/QH15` & Thông tư `67/2023/TT-BTC`:**
  - Kiểm tra hiệu lực Chứng chỉ Đại lý bảo hiểm của người bán trước khi cấp đơn; áp trần tỷ lệ hoa hồng hợp pháp; lưu dấu vết xác nhận khách hàng đã nhận & đồng ý Quy tắc và Điều khoản loại trừ (`TermsAcknowledgedAt`).
- **Thông tư `78/2021/TT-BTC` (Hóa đơn điện tử):**
  - Tích hợp `QinvoiceLite` phát hành XML 2.1.0 (`<TgTTTBChu>` đọc số thành chữ Tiếng Việt, đầy đủ `<NMua>`, ký số XAdES-BES) cho hóa đơn phí dịch vụ/hoa hồng; nút `XML TT78 / Hilo` hiển thị sẵn trên giao diện Thu phí & Báo cáo TT67.
- **Nghị định `13/2023/NĐ-CP` (Bảo vệ dữ liệu cá nhân):**
  - Lưu thời điểm đồng ý xử lý dữ liệu cá nhân; che CCCD/SĐT theo phân quyền; ghi nhật ký `PiiAccessLog` khi xuất file hoặc truy cập thông tin định danh khách hàng.
- **Hardening Sản xuất & Tối ưu Render Free 512MB:**
  - Thêm `app.UseForwardedHeaders(...)` trong `Program.cs` để xử lý chuẩn HTTPS/IP sau proxy Render.
  - Dùng `CodeSequences` atomic thay thế `CountAsync() + 1` chống lỗi trùng khóa đồng thời.
  - Bắt buộc phân trang server-side (`PageSize <= 100`) ở mọi API danh sách; giữ font `DejaVu Sans` (`libfontconfig1 fonts-dejavu-core`) cho PDF Unicode Tiếng Việt và giới hạn `DOTNET_GCServer=0`, `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`, `DOTNET_GCHeapHardLimit=0x10000000` (hoặc chuyển sang `PdfSharpCore` thuần managed nếu tăng tần suất xuất PDF hàng loạt) để tuyệt đối tránh OOM `502/503`.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (DB SCHEMA DELTA, API, REACT SPA — WAVE 1/2/3)

### 6.1. DB Schema Delta (PostgreSQL Schema `miniinsurance` & SQLite)

#### A. Bổ sung cột cho 4 bảng hiện có
```sql
-- 1. Insurers
ALTER TABLE miniinsurance."Insurers"
  ADD COLUMN IF NOT EXISTS "TaxCode" varchar(20),
  ADD COLUMN IF NOT EXISTS "ClaimsHotline" varchar(30),
  ADD COLUMN IF NOT EXISTS "ClaimsEmail" varchar(120),
  ADD COLUMN IF NOT EXISTS "ContractNo" varchar(60),
  ADD COLUMN IF NOT EXISTS "ContractEffectiveTo" date,
  ADD COLUMN IF NOT EXISTS "SettlementCycleDays" integer NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS "BankAccountNo" varchar(40),
  ADD COLUMN IF NOT EXISTS "BankName" text,
  ADD COLUMN IF NOT EXISTS "IsDefault" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "IsActive" boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "UpdatedAt" timestamp;

-- 2. Policies (Bổ sung liên kết Master, Tái tục, Ngân hàng, Breakdown Phí & Concurrency)
ALTER TABLE miniinsurance."Policies"
  ADD COLUMN IF NOT EXISTS "BranchId" integer,
  ADD COLUMN IF NOT EXISTS "CustomerId" integer,
  ADD COLUMN IF NOT EXISTS "VehicleId" integer,
  ADD COLUMN IF NOT EXISTS "AgentId" integer,
  ADD COLUMN IF NOT EXISTS "ProductTariffId" integer,
  ADD COLUMN IF NOT EXISTS "LienholderBankId" integer,
  ADD COLUMN IF NOT EXISTS "ParentPolicyId" integer,
  ADD COLUMN IF NOT EXISTS "InsurerPolicyNo" varchar(80),
  ADD COLUMN IF NOT EXISTS "CertificateQrToken" varchar(64),
  ADD COLUMN IF NOT EXISTS "UsageType" integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "SeatCount" integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS "BasePremium" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "RidersPremium" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "DiscountNcbAmount" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "DeductibleAmount" numeric(18,2) NOT NULL DEFAULT 500000,
  ADD COLUMN IF NOT EXISTS "NetPremiumBeforeVat" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "VatAmount" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "FundFeeAmount" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "TermsAcknowledgedAt" timestamp,
  ADD COLUMN IF NOT EXISTS "CreatedByUserId" varchar(80),
  ADD COLUMN IF NOT EXISTS "CancelReasonCode" varchar(40),
  ADD COLUMN IF NOT EXISTS "RefundAmount" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "CancelledAt" timestamp,
  ADD COLUMN IF NOT EXISTS "RowVersion" integer NOT NULL DEFAULT 1;

-- 3. Receipts (Hỗ trợ Cọc treo, Hoàn phí, Void/Reversal & HĐĐT TT78)
ALTER TABLE miniinsurance."Receipts"
  ADD COLUMN IF NOT EXISTS "ReceiptNo" varchar(40) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "ReceiptType" integer NOT NULL DEFAULT 0, -- 0:Payment, 1:DepositOnHold, 2:Refund
  ADD COLUMN IF NOT EXISTS "PaymentReference" varchar(80),
  ADD COLUMN IF NOT EXISTS "CollectedByUserId" varchar(80),
  ADD COLUMN IF NOT EXISTS "CollectedByName" text,
  ADD COLUMN IF NOT EXISTS "IsVoided" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "VoidedBy" text,
  ADD COLUMN IF NOT EXISTS "VoidedAt" timestamp,
  ADD COLUMN IF NOT EXISTS "VoidReason" text,
  ADD COLUMN IF NOT EXISTS "ReversalOfReceiptId" integer,
  ADD COLUMN IF NOT EXISTS "EinvoiceNo" varchar(40),
  ADD COLUMN IF NOT EXISTS "EinvoiceLookupCode" varchar(60);

-- 4. Claims (Mở rộng đủ FNOL, Gara, Khấu hao, Phê duyệt L1/L2, SLA & Thế quyền)
ALTER TABLE miniinsurance."Claims"
  ADD COLUMN IF NOT EXISTS "VehicleId" integer,
  ADD COLUMN IF NOT EXISTS "GarageId" integer,
  ADD COLUMN IF NOT EXISTS "AssignedAdjusterId" varchar(80),
  ADD COLUMN IF NOT EXISTS "AssignedAt" timestamp,
  ADD COLUMN IF NOT EXISTS "SurveyedAt" timestamp,
  ADD COLUMN IF NOT EXISTS "SlaDueAt" timestamp,
  ADD COLUMN IF NOT EXISTS "PayeeType" integer NOT NULL DEFAULT 0, -- 0:Garage, 1:Customer, 2:ThirdParty, 3:Bank
  ADD COLUMN IF NOT EXISTS "PayeeName" text,
  ADD COLUMN IF NOT EXISTS "PayeeBankAccount" varchar(60),
  ADD COLUMN IF NOT EXISTS "FaultRatioPct" numeric(5,2) NOT NULL DEFAULT 100.00,
  ADD COLUMN IF NOT EXISTS "DepreciationAmount" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "DeductibleApplied" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "PenaltyDeductionAmount" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "NetApprovedAmount" numeric(18,2),
  ADD COLUMN IF NOT EXISTS "ApprovalLevel" integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "ApprovedByL1" text,
  ADD COLUMN IF NOT EXISTS "ApprovedAtL1" timestamp,
  ADD COLUMN IF NOT EXISTS "ApprovedByL2" text,
  ADD COLUMN IF NOT EXISTS "ApprovedAtL2" timestamp,
  ADD COLUMN IF NOT EXISTS "RepairInvoiceNo" varchar(60),
  ADD COLUMN IF NOT EXISTS "SubrogationExpected" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "SubrogationRecovered" numeric(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "RejectionReasonCode" varchar(40),
  ADD COLUMN IF NOT EXISTS "RiskScore" integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "ClosedAt" timestamp;
```

#### B. Các bảng mới bổ sung (Tóm tắt chuẩn DDL & Khóa ngoại)
1. `OrgBranches` (`Id`, `OrgId`, `Code`, `Name`, `AutoUwMaxSumInsured`, `ClaimLimitL1`, `ClaimLimitL2`, `DefaultInsurerId`, `IsActive`)
2. `Customers` (`Id`, `OrgId`, `CustomerCode`, `CustomerType`, `FullName`, `IdentityOrTaxNo`, `Phone`, `Email`, `Address`, `KycStatus`, `ConsentPersonalDataAt`) — *Unique `(OrgId, IdentityOrTaxNo)`*
3. `Vehicles` (`Id`, `OrgId`, `CustomerId`, `PlateNumber`, `NormalizedPlate`, `VinNumber`, `EngineNumber`, `Brand`, `Model`, `ManufactureYear`, `VehicleCategory`, `UsageType`, `SeatCount`, `PayloadTons`, `EstimatedMarketValue`, `CurrentNcbLevel`, `IsElectricVehicle`, `IsBlacklisted`) — *Index `(OrgId, NormalizedPlate)`, Unique `(OrgId, VinNumber)` khi không null*
4. `BrokerAgents` (`Id`, `OrgId`, `BranchId`, `AgentCode`, `FullName`, `Phone`, `ChannelType`, `AgentLicenseNo`, `LicenseExpiryDate`, `SsoUserId`, `IsActive`) — *Unique `(OrgId, AgentCode)`*
5. `Garages` (`Id`, `OrgId`, `GarageCode`, `Name`, `ProvinceCity`, `Address`, `Hotline`, `TaxCode`, `BankAccountNo`, `BankName`, `IsLinkedMiniService`, `MiniServiceEndpoint`, `HasDirectGuarantee`, `IsActive`)
6. `BankLienholders` (`Id`, `OrgId`, `BankCode`, `BankName`, `BranchName`, `LienContactEmail`, `StandardLienClause`, `RequireReleaseOverAmount`, `IsActive`)
7. `ProductTariffs` (`Id`, `OrgId`, `InsurerId`, `ProductCode`, `ProductName`, `InsuranceType`, `VehicleCategory`, `UsageType`, `MinVehicleAge`, `MaxVehicleAge`, `FixedNetPremium`, `BaseRatePct`, `MinPremium`, `VatRatePct`, `MotorFundPct`, `EffectiveFrom`, `EffectiveTo`, `IsActive`)
8. `CoverageRiders` (`Id`, `OrgId`, `Code`, `Name`, `InsurerId`, `ApplicableType`, `PricingMode`, `RateOrAmount`, `DeductibleLevel`, `IsActive`)
9. `PolicyRiders` (`Id`, `OrgId`, `PolicyId`, `RiderId`, `CalculatedFee`, `AppliedDeductible`)
10. `PolicyDocuments` (`Id`, `OrgId`, `PolicyId`, `DocType`, `FileName`, `StorageUrl`, `UploadedBy`, `UploadedAt`, `IsVerified`)
11. `PolicyEndorsements` (`Id`, `OrgId`, `PolicyId`, `Code`, `EndorsementType`, `EffectiveDate`, `BeforeJson`, `AfterJson`, `DeltaPremium`, `Status`, `ApprovedBy`, `CreatedAt`)
12. `RenewalTasks` (`Id`, `OrgId`, `PolicyId`, `AssignedAgentId`, `DueDate`, `Stage`, `ProposedNcbLevel`, `QuotedRenewalPremium`, `Status`, `OutcomeReason`, `RenewedPolicyId`, `LastContactedAt`, `Note`)
13. `ClaimEstimateItems` (`Id`, `OrgId`, `ClaimId`, `ItemType`, `PartName`, `Quantity`, `ProposedAmount`, `ApprovedAmount`, `DepreciationPct`, `Note`)
14. `ClaimDocuments` (`Id`, `OrgId`, `ClaimId`, `DocType`, `FileName`, `StorageUrl`, `UploadedBy`, `UploadedAt`)
15. `CommissionSchemes` (`Id`, `OrgId`, `InsurerId`, `InsuranceType`, `ChannelType`, `InsurerCommissionPct`, `LegalCapPct`, `AgentSharePct`, `ClawbackWindowDays`, `EffectiveFrom`, `IsActive`)
16. `CommissionLedgers` (`Id`, `OrgId`, `PolicyId`, `ReceiptId`, `AgentId`, `CommissionSchemeId`, `NetPremiumBase`, `GrossCommissionAmount`, `AgentShareAmount`, `ClawbackAmount`, `Status`, `BordereauId`, `CreatedAt`)
17. `InsurerBordereaux` (`Id`, `OrgId`, `InsurerId`, `Code`, `PeriodFrom`, `PeriodTo`, `TotalCollected`, `RetainedCommission`, `NetPayableToInsurer`, `Status`, `RemittedRefNo`, `RemittedAt`)
18. `CodeSequences` (`OrgId`, `Prefix`, `PeriodKey`, `NextVal`) + `AuditLogs` (`Id`, `OrgId`, `EntityName`, `EntityId`, `Action`, `ActorUserId`, `ActorRole`, `ChangesJson`, `CorrelationId`, `CreatedAt`) + `IntegrationOutbox` (`Id`, `OrgId`, `TargetApp`, `EventType`, `IdempotencyKey`, `PayloadJson`, `Status`, `RetryCount`, `NextRetryAt`).

---

### 6.2. Bảng Đặc tả API Endpoints Bổ sung (Chuẩn Phân trang & Export)

| Nhóm API | Method & Route | Payload / Query chính | Hành vi & Guard bắt buộc |
|---|---|---|---|
| **Quote Engine** | `POST /api/v1/quotes/calculate` | `{ vehicleCategory, usageType, vehicleYear, seatCount, sumInsured, deductibleAmount, ncbLevel, riderIds[], insurerIds[] }` | Trả về bảng so sánh phí từng hãng gồm `NetPremium`, `VAT`, `MotorFund`, `RidersBreakdown`, `TotalPayable`. |
| **Masters CRUD** | `GET/POST/PUT /api/v1/masters/{insurers\|tariffs\|riders\|customers\|vehicles\|agents\|garages\|banks\|commission-schemes\|orgs}` | `?page=1&pageSize=25&q=...&isActive=true` | Trả `PagedResult<T>`; kèm `/export.xlsx` và `/export.pdf` cho mỗi Master. |
| **Vehicle Lookup** | `GET /api/v1/vehicles/lookup?plateOrVin=` | `plateOrVin` (chuẩn hóa bỏ dấu `.`/`-`) | Trả về thông tin xe + **mảng toàn bộ hợp đồng hiệu lực** + cảnh báo `LienholderBank`. |
| **Policy & UW** | `POST /api/v1/policies/{id}/documents`<br>`POST /api/v1/policies/{id}/underwrite` | `{ decision: Approve\|Refer\|Reject, note, adjustedDeductible }` | Kiểm tra 4-eyes (`CreatedBy != UnderwrittenBy`); đánh dấu Rule Auto-UW vs Tay. |
| **Receipts & Void** | `POST /api/v1/policies/{id}/receipts`<br>`POST /api/v1/receipts/{rid}/void` | `{ amount, method, paymentReference, reason }` | Chống trùng `paymentReference`; nếu chưa UW -> lưu `DepositOnHold`, **không kích hoạt đơn**. |
| **Endorsement** | `GET/POST /api/v1/policies/{id}/endorsements`<br>`POST /api/v1/endorsements/{eid}/approve` | `{ type, effectiveDate, changes, deltaPremium }` | Cập nhật biển số / STBH / Lienholder và tạo phụ lục SĐBS PDF. |
| **Cancel & Refund** | `GET /api/v1/policies/{id}/cancel-preview`<br>`POST /api/v1/policies/{id}/cancel` | `{ reasonCode, cancelDate }` | Trả số tiền hoàn ngắn hạn & kiểm tra Claim; sinh `RefundReceipt` + `CommissionClawback`. |
| **Renewals** | `GET /api/v1/renewals`<br>`POST /api/v1/policies/{id}/renew`<br>`POST /api/v1/renewals/{tid}/log` | `?stage=T30&page=1&pageSize=25` | Tạo hợp đồng kỳ mới kế thừa `ParentPolicyId` + áp giảm/tăng phí NCB. |
| **Claims FNOL** | `POST /api/v1/claims/fnol`<br>`POST /api/v1/claims/{id}/assign-surveyor`<br>`POST /api/v1/claims/{id}/estimate-items` | `{ policyId, incidentDate, description, claimAmount, garageId, items[] }` | Kiểm tra `IncidentDate` trong kỳ HĐ, chống trùng, gán SLA, nhập dòng phụ tùng/nhân công. |
| **Claim Approve/Pay** | `POST /api/v1/claims/{id}/assess`<br>`POST /api/v1/claims/{id}/approve-l2`<br>`POST /api/v1/claims/{id}/payout` | `{ faultRatioPct, depreciationAmt, deductibleAmt, penaltyAmt, payeeType, repairInvoiceNo, refNo }` | Phân cấp L1/L2 (`> 30tr`), khóa nếu thiếu giải chấp Bank, xuất Bảo lãnh PDF / UNC. |
| **Finance & Tax** | `GET /api/v1/commissions`<br>`POST /api/v1/bordereaux/generate`<br>`GET /api/v1/invoices/{receiptId}/tt78-xml` | `?insurerId=&from=&to=` | Chốt bảng kê phải trả Hãng BH sau cấn trừ hoa hồng; xem & kiểm định XML TT78 2.1.0. |
| **BI Reports** | `GET /api/v1/reports/{reportKey}` | `?from=&to=&insurerId=&branchId=&format=json\|xlsx\|pdf` | 8 báo cáo quản trị; hỗ trợ drill-down & tải binary `.xlsx` / `.pdf`. |
| **Public QR** | `GET /api/public/verify-cert?code=&token=` | Query xác thực QR | Trả JSON + giao diện xác thực GCN điện tử theo NĐ 67/2023. |

---

### 6.3. Bản đồ Navigation & Màn hình React SPA (`100% Pure React`)

- **Topbar cố định (`56px`):** Logo `MiniInsurance` | 6 phân hệ chính:
  1. `Tổng quan` (`/`)
  2. `Khai thác & Hợp đồng` (`/quotes`, `/policies`, `/endorsements`, `/renewals`)
  3. `Bồi thường & Giám định` (`/claims`)
  4. `Tài chính & Thu chi` (`/finance/receipts`, `/finance/commissions`, `/finance/bordereaux`)
  5. `Danh mục Master (10)` (`/masters/*`)
  6. `Báo cáo BI & Pháp lý (8)` (`/reports/*`)
- **Nút hành động bắt buộc ngay trên Header Trang chủ (luôn nhìn thấy trong 1 giây):**
  - `Xuất Excel (.xlsx)`
  - `In / Tải PDF`
  - `XML TT78 / Hilo` (xem/kiểm tra hóa đơn TT78)
  - `Tìm nhanh (Ctrl+K)`
  - Badge Chi nhánh/Org + User Role đang đăng nhập (`MiniSSO`).
- **Component `<DataTable />` dùng chung cho toàn bộ 20+ màn hình bảng:**
  - Thanh tìm kiếm + Bộ lọc động + Thanh công cụ `Xuất Excel (.xlsx)` & `In / Tải PDF` cục bộ theo bộ lọc hiện hành + Footer phân trang bắt buộc (`15 / 25 / 50 dòng/trang`, `Trang X / Y · Tổng N bản ghi`), tuyệt đối không tràn ngang tại `1440×900`.

---

### 6.4. Lộ trình Thi công theo 3 Wave

#### Wave 1 — Nền tảng Cốt lõi, Tinh khiết hóa React & Vá Lỗ hổng Chí mạng *(Ưu tiên P0)*
1. **Xóa sạch Razor Legacy:** Gỡ bỏ toàn bộ 9 file `Views/*.cshtml`, gỡ MVC controllers thừa trong `Controllers.cs`, xóa link `<a href="/Policy">Bản in MVC</a>` tại `App.jsx:150`, chuyển `/Org` thành màn hình React `/masters/orgs`.
2. **Đóng lỗ hổng Bảo mật & State Machine:**
   - Gỡ bỏ hoàn toàn đoạn tự duyệt UW trong `AddReceiptAsync` (`InsuranceService.cs:127-137`). Tách `DepositOnHold`.
   - Thêm Validation Guards đầy đủ vào `FileClaimAsync` (`IncidentDate` trong `[StartDate, EndDate]`, `<= Today`, `<= SumInsured`, chống trùng) và `CancelPolicyAsync` (check Claim + Short-rate Preview).
   - Thay `CountAsync() + 1` bằng `CodeSequences` atomic; tách `ExpireSweepAsync` sang `IHostedService` ban đêm; bật `UseForwardedHeaders()`.
3. **Chuẩn hóa Dữ liệu & Biểu phí VN 2026:**
   - Triển khai `Customers`, `Vehicles`, `ProductTariffs`, `CoverageRiders`, nâng cấp `Insurers` và làm sạch dữ liệu seed hàng hóa XNK khỏi bảng xe cơ giới.
   - Viết lại `CalculatePremium` theo đúng khung **Nghị định 67/2023/NĐ-CP** (TNDS bắt buộc) + Vật chất xe (Khấu trừ, ĐKBS, KDVT, NCB, VAT 10%).
   - Đóng gói component `<DataTable />` có phân trang `15/25/50` + nút Excel/PDF cho toàn bộ màn hình Wave 1.

#### Wave 2 — Sổ cái Môi giới, Vòng đời SĐBS/Tái tục & Giám định Bồi thường Chuyên sâu *(Ưu tiên P1)*
1. **Master Data Mạng lưới & Đối tác:** Triển khai `BrokerAgents` (kiểm tra chứng chỉ BTC), `Garages` (nối `MiniService`), `BankLienholders`, `CommissionSchemes`.
2. **Vòng đời Hợp đồng & Kế toán Môi giới:**
   - Triển khai màn hình & luồng **SĐBS (`Endorsements`)**, **Hủy hoàn phí ngắn hạn (`Cancel & Refund`)**, **Bàn làm việc Tái tục (`Renewals T-45/T-30/T-7`)**.
   - Triển khai `Void Receipt`, `CommissionLedgers` (accrual + clawback theo trần TT67/2023) và `InsurerBordereaux` (bảng kê đối soát công nợ phải trả Hãng BH).
3. **Claims Assessment Workspace:**
   - Dựng bảng kê hạng mục sửa chữa `ClaimEstimateItems`, ma trận tính Khấu hao − Chế tài − Khấu trừ × Lỗi %, phê duyệt 2 cấp (`L1 <= 30tr`, `L2 > 30tr`), `LienholderLock`, `Subrogation`, xuất `Thư Bảo lãnh Sửa chữa (.pdf)` và nâng cấp `/api/ext/showroom-issuance` + `/api/ext/garage-fnol` kèm `Idempotency-Key`.

#### Wave 3 — 8 Báo cáo BI, RBAC `MiniSSO`, Hóa đơn TT78 & Kiểm định Production *(Ưu tiên P2)*
1. **Phân hệ Báo cáo Quản trị & BI:** Hoàn thiện đủ 8 màn hình báo cáo (GWP/Earned Premium, Loss Ratio BI, Hoa hồng TT67, Aging & Bordereaux, Phễu Tái tục, Claims SLA, Fraud Watch, Báo cáo TT67/BTC) với biểu đồ tương tác, drill-down, Excel đa sheet & PDF Unicode `DejaVu Sans`.
2. **Tuân thủ & Bảo mật Production:**
   - Tích hợp JWT RBAC 7 vai trò từ `MiniSSO` + kiểm soát 4-Eyes + `AuditLogs` bất biến + che PII theo NĐ 13/2023.
   - Tích hợp `QinvoiceLite` phát hành & kiểm định **XML TT78 2.1.0 + Hilo CQT** ngay trên thanh công cụ & sổ thu phí; mở trang tra cứu QR GCN điện tử công khai theo NĐ 67/2023.
   - Tối ưu cấu hình memory Render Free 512MB (`DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_PROCESSOR_COUNT=1`, kiểm soát memory QuestPDF/PdfSharpCore).
3. **Cổng Kiểm định Bắt buộc trước khi Go-Live:**
   - Dọn `wwwroot/assets/index-*` cũ → `npm run build` (`0` lỗi) → `dotnet build -c Release -p:LangVersion=12.0` (`0` lỗi) → `dotnet test` (100% PASS gồm bộ test mới cho NĐ 67, Anti-Bypass UW, Short-Rate Refund, Claim Guards, Commission Cap, RBAC).
   - Xác nhận URL live Render: `/healthz` 200 OK, API export `.xlsx` (`PK`), `.pdf` (`%PDF-` dấu Tiếng Việt chuẩn), `.xml` (`<HDon`), và kiểm tra Headless Chrome `1440×900` (`0` console error, `0` pageerror, `0` HTTP >= 400, không tràn ngang).
