# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP ENTERPRISE — MINISHOWROOM (2026)

> **Phạm vi:** Phân tích toàn diện hệ thống bán lẻ ô tô tại đại lý (`MiniShowroom` — Automotive Showroom Sales Funnel: Walk-in / Đa kênh Lead Capture → Lái thử → Báo giá & Phê duyệt → Đặt cọc & Kho VIN → Thẩm định Tín dụng Ngân hàng → PDI & Hóa đơn Điện tử TT78 / Đăng ký xe → Giao xe & Hậu mãi).
> **Chuẩn đối chiếu:** Hệ thống DMS/CRM đại lý ô tô 3S chuẩn doanh nghiệp Việt Nam 2026 (SAP Automotive DMS, Odoo Fleet/CRM, DealerTrack/DMS VN, Nghị định 123/2020/NĐ-CP & 70/2025/NĐ-CP, Thông tư 78/2021/TT-BTC, Nghị định 10/2022/NĐ-CP & 51/2025/NĐ-CP, Thông tư 60/2023/TT-BTC, Nghị định 13/2023/NĐ-CP).
> **Kiến trúc đích bắt buộc:** 100% Pure React SPA (`clientapp/` build ra `wwwroot/index.html`) + .NET 8 Web API + PostgreSQL (`minishowroom` schema) + `PdfSharpCore` + `ClosedXML` + XML TT78 2.1.0 (`QinvoiceLite`).

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN CHUYÊN SÂU (BRUTAL AUDIT)

### 1.1. Thống kê chính xác từ mã nguồn hiện tại (Không suy đoán)

Qua kiểm tra trực tiếp toàn bộ mã nguồn của dự án `MiniShowroom` (chỉ đọc):

| Thành phần | Số lượng thực tế | Chi tiết đối chiếu trực tiếp từ mã nguồn |
|---|---:|---|
| **Entities (`DbSet` trong `Data/AppDbContext.cs`)** | **5** | `Org`, `VehicleModel`, `Lead`, `TestDrive`, `Deal` (`Models/Entities.cs`) |
| **Enums nghiệp vụ (`Models/Entities.cs`)** | **5** | `LeadSource` (5), `LeadStage` (7), `TestDriveStatus` (4), `DealStatus` (4), `PayMethod` (3) |
| **HTTP API Routes (JSON / Export / System)** | **24** | • `Program.cs` (6): `GET /api/whoami`, `GET /healthz`, `GET /api/seed-status`, `POST /api/leads`, `POST /api/orgs/register`, `POST /api/import/models`<br>• `ApiV1Controller` (14): `GET dashboard`, `GET/POST models`, `GET/GET{id}/POST leads`, `POST leads/{id}/advance`, `POST testdrives`, `POST testdrives/{id}/status`, `GET/GET{id}/POST deals`, `POST deals/{id}/action`, `POST deals/{id}/assign-vehicle`<br>• `ExportController` (4): `showroom.xlsx`, `showroom.pdf`, `models/{id}/quote.pdf`, `deals/{id}/proposal.pdf` |
| **Màn hình React SPA (`clientapp/src/App.jsx`)** | **5** | `/` (`Dashboard`), `/leads` (`Leads`), `/leads/:id` (`LeadDetail`), `/deals` (`Deals`), `/models` (`Models`) + 6 modal (`LeadForm`, `TestDriveForm`, `DealForm`, `DealDetail`, `AssignForm`, `ModelForm`) |
| **Tồn dư Legacy bị cấm (Razor + Static HTML)** | **8 + 1** | • 7 Razor Views + 1 `_Layout.cshtml` trong `Views/` (`Home/Index`, `Lead/Index`, `Lead/Create`, `Lead/Detail`, `Deal/Index`, `Model/Index`, `Org/Index`) + 5 MVC UI Controllers trong `Controllers/Controllers.cs` + `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniShowroom.csproj`<br>• 1 trang HTML tĩnh: `wwwroot/giao-xe.html` |
| **Dữ liệu Seed mẫu (`Data/Seeder.cs`)** | **1 Org** | 12 `VehicleModel` (Hyundai), 18 `Lead`, 12 `TestDrive`, 12 `Deal` |
| **Unit/Integration Tests (`MiniShowroom.Tests`)** | **17** | 11 test trong `ShowroomServiceTests.cs` + 6 test trong `ExportEndpointsTests.cs` |

### 1.2. Đánh giá độ trưởng thành nghiệp vụ: **`3.2 / 10`**

*Điểm tích cực hiện có:* Đã có khung phễu bán hàng cơ bản (`Lead` → `TestDrive` → `Deal`), quy tắc chặn giao xe khi chưa có VIN (`ShowroomService.DealActionAsync`), tính lăn bánh sơ bộ, xuất 4 sheet Excel (`ClosedXML`) và 3 mẫu PDF có font `DejaVu Sans`, cùng cơ chế gọi HTTP sang 4 app vệ tinh (`MiniInsurance`, `MiniStamp`, `MiniNotify`, `MiniLoyalty`) khi giao xe.

*Tuy nhiên, so với chuẩn hệ thống Showroom Ô tô Enterprise VN 2026, phiên bản hiện tại chỉ ở mức **MVP/POC quá mỏng**, không thể vận hành thật tại một đại lý ô tô vì **10 lỗ hổng chí mạng** sau:*

#### 1. Sai công thức Thuế & Phí Lăn bánh VN 2026 (Tính trùng VAT +10% và cứng nhắc LPTB/Biển số)
- **Mâu thuẫn chí mạng giữa Báo giá PDF và Deal DB:** Trong `Services/ShowroomExportService.cs` (dòng 137), `VehicleModel.ListPrice` được ghi rõ là *"Giá niêm yết (đã gồm VAT)"* nên PDF báo giá chỉ cộng thêm LPTB + biển số + đăng kiểm + đường bộ + TNDS. Ngược lại, trong `ApiV1Controller.CreateDeal` (dòng 134), `clientapp/src/App.jsx` (`DealForm` dòng 262) và `Deal.TotalPayable` (`Entities.cs` dòng 134), hệ thống lại tự động cộng thêm `VatAmount = Math.Round(price * 0.10m, 0)` lên trên `FinalPrice` — **khiến chiếc Tucson 940 triệu bị đội thành 1.034 triệu trước phí (tính trùng VAT 2 lần)**!
- **Cứng nhắc biểu phí LPTB & Biển số:** `CreateDeal` và `DealForm` gán cứng `RegistrationFee = 10%` và `PlateFee = 20,000,000đ` cho mọi tỉnh thành và mọi dòng xe. Thực tế tại Việt Nam 2026:
  - Hà Nội, Quảng Ninh, Hải Phòng, Lào Cai, Cao Bằng, Lạng Sơn, Sơn La, Cần Thơ: LPTB xe con **12%**; Hà Tĩnh **11%**; TP.HCM & các tỉnh còn lại **10%**; xe bán tải/Van **6% – 7.2%**.
  - Xe điện chạy pin (BEV — như `IONIQ 5` đang seed): Miễn **0% LPTB** theo Nghị định 10/2022/NĐ-CP & Nghị định 51/2025/NĐ-CP (gia hạn đến 28/02/2027) — hiện `CreateDeal` vẫn tính 10% (`145 triệu`) cho `IONIQ 5`, sai hoàn toàn với `Seeder.cs`!
  - LPTB phải tính trên **Giá tính LPTB theo quyết định Bộ Tài chính**, không tự ý tính theo giá sau chiết khấu.
  - Phí cấp biển số theo Thông tư 60/2023/TT-BTC là **20 triệu** tại Khu vực I (HN, TP.HCM), **1 triệu** tại Khu vực II, **200.000đ** tại Khu vực III.

#### 2. Không có Quản lý Kho xe Vật lý theo Số khung / VIN (`VehicleUnit`)
- `AssignVehicleAsync` chỉ nhận chuỗi text `vin`, `engineNo`, `chassisNo`, `color`, `licensePlate` nhập tay tự do.
- **Rủi ro thực tế:** Không kiểm tra VIN có tồn tại trong kho không, không có unique constraint chống trùng VIN (2 TVBH có thể gán **cùng 1 số VIN** cho 2 hợp đồng cọc khác nhau!), không có trạng thái xe vật lý (`Đang về cảng/nhà máy → Tồn kho → Giữ chỗ tạm → Đã gán HĐ → Đang PDI → Sẵn sàng giao → Đã giao`), không quản lý tuổi kho (`Aging Days`) để kiểm soát lãi vay tồn kho.

#### 3. Cho phép Đặt cọc `0đ` và Giao xe khi chưa thu đủ tiền (`Remaining > 0`)
- Chuyển trạng thái `Quoted → Deposited` (`ShowroomService.DealActionAsync` dòng 183–193) chỉ kiểm tra `d.Status == DealStatus.Quoted`, **không kiểm tra `DepositAmount > 0`** và không có bất kỳ bản ghi phiếu thu / sao kê chuyển khoản nào (`PaymentReceipt`).
- Chuyển `Deposited → Delivered` chỉ kiểm tra `!string.IsNullOrWhiteSpace(d.Vin)`. TVBH có thể bấm **"Giao xe"** một chiếc Palisade `1.469 tỷ` khi mới thu `0đ`, chưa có thư bảo lãnh/giải ngân ngân hàng (`LoanAmount`), chưa ký Hợp đồng mua bán, chưa qua kiểm tra kỹ thuật trước giao (`PDI`), và chưa xuất **Hóa đơn GTGT (TT78)** (hồ sơ bắt buộc để đi nộp LPTB và bấm biển).

#### 4. Mất kiểm soát Chiết khấu & Rò rỉ Biên lợi nhuận (Margin Leakage)
- Trong `DealForm` (`App.jsx`) và `CreateDeal` (`ApiV1Controller`), nhân viên Sale có thể nhập `Discount = 500,000,000` (hoặc lớn hơn `Price` làm `FinalPrice < 0`!) mà không qua bất kỳ tầng phê duyệt nào của Trưởng phòng Kinh doanh / Giám đốc Showroom.
- Không có trường giá vốn (`CostPrice`), thưởng hỗ trợ từ hãng (`OEM Bonus`), giá vốn quà tặng phụ kiện → không tính được biên lợi nhuận gộp (`Gross Margin`) từng Deal.

#### 5. Máy trạng thái thô sơ & Thiếu toàn bộ luồng Hủy / Hoàn cọc / Đổi xe
- `LeadService.AdvanceAsync` (`ShowroomService.cs` dòng 130–136) gán thẳng `l.Stage = to;` mà **không kiểm tra chuyển trạng thái hợp lệ**, cho phép nhảy cóc hoặc nhảy lùi từ `Delivered` về `New`, không bắt buộc `LostReason` khi đánh dấu Mất khách (`Lost`).
- Hủy thương vụ (`DealStatus.Cancelled`) không yêu cầu lý do hủy, không hạch toán hoàn trả hay tịch thu tiền cọc (`Refund` vs `Forfeit`), không giải phóng VIN đang giữ, và không đồng bộ lại trạng thái `Lead`.
- Không hỗ trợ luồng **Đổi VIN / Đổi phiên bản / Đổi màu xe** (`VIN Swap`) sau khi đã đặt cọc, cũng như **Thu cũ Đổi mới (`Trade-In`)**.

#### 6. Lái thử thiếu Quản trị Xe Demo, Thiếu kiểm soát trùng lịch & React SPA bị thiếu chức năng
- Không có bảng `DemoVehicle` nên không phát hiện được 2 khách đặt cùng 1 xe lái thử tại cùng 1 khung giờ. Không lưu số **GPLX** (`DriverLicenseNo`), hạng bằng, biên bản miễn trừ trách nhiệm (`Waiver`), ODO trước/sau.
- **Lỗi thiếu UI trong React SPA:** `ApiV1Controller` có `POST /api/v1/testdrives/{id}/status` và `api.js` có `api.setTdStatus`, nhưng trang `LeadDetail` trong `App.jsx` (dòng 213–215) **quên không render nút cập nhật `Hoàn thành / Không đến / Hủy`**, đồng thời không có màn hình Lịch lái thử tổng hợp của toàn Showroom.

#### 7. Bảo mật, RBAC & Multi-Tenant ở mức nguy hiểm
- Toàn bộ `ApiV1Controller` (`/api/v1/*`), `ExportController` (`/api/v1/export/*`), `/api/leads`, `/api/orgs/register`, `/api/import/models` **không hề gắn `[Authorize]`**! Bất kỳ người ngoài nào cũng có thể gọi `GET /api/v1/export/showroom.xlsx` tải toàn bộ `CCCD`, `SĐT`, `Địa chỉ`, `Giá trị hợp đồng` của khách hàng, hoặc gọi `POST /api/v1/deals/{id}/action` để hủy hàng loạt Deal!
- Tenant resolution (`Program.cs` dòng 109–117) dựa vào header `X-Api-Key` / cookie `org_key` mà không đối chiếu claim `tenant` từ JWT `MiniSSO`.

#### 8. Không có CRUD đầy đủ, Không phân trang, Tồn dư Razor + Static HTML
- **Vi phạm chuẩn 100% React SPA:** Vẫn tồn tại 8 file `.cshtml` (`Views/`) và `wwwroot/giao-xe.html`, cùng 5 MVC Controller phục vụ HTML server-side.
- **Thao tác CRUD cụt:** Không có API/UI **Sửa (`PUT`)** hay **Xóa/Ngừng bán (`DELETE/PATCH`)** cho `VehicleModel`, `Lead`, `Deal`.
- **Không phân trang:** Cả Backend (`LeadsAsync`, `DealsAsync`, `ModelsAsync`) và Frontend đều trả `ToListAsync()` toàn bảng, thiếu tìm kiếm nâng cao & phân trang `15 / 25 / 50`.
- **Thiếu màn hình Master Data cốt lõi:** Không có màn hình quản lý Chi nhánh, Kho VIN, Tư vấn bán hàng, Xe lái thử, Phụ kiện, CTKM, Biểu phí LPTB theo tỉnh, Ngân hàng đối tác, Lý do mất khách/hủy, Thu cũ đổi mới, và màn hình chuyển Showroom/Org trong React SPA.

#### 9. Báo cáo BI & Xuất file còn sơ sài và có rủi ro OOM Render 512MB
- Trang chủ chỉ có 5 KPI đếm thô và 1 funnel; `BuildShowroomSummaryPdfAsync` cắt cụt âm thầm `models.Take(15)` và `deals.Take(12)` gây sai lệch số liệu; thiếu 10 báo cáo quản trị cốt lõi (Margin, Công nợ giải ngân, Tuổi kho VIN, Hoa hồng TVBH, CAC/ROI nguồn Lead, Pareto mất khách).
- Dùng `QuestPDF` (phụ thuộc native SkiaSharp) với `DOTNET_GCHeapHardLimit=0x16000000` trên Docker, thiếu chuyển sang `PdfSharpCore` thuần managed (`0 MB` native) và thiếu cấu hình `DOTNET_PROCESSOR_COUNT=1` / `DOTNET_TieredPGO=0`.
- Thiếu tích hợp **XML TT78 2.1.0 / Hilo** cho Hóa đơn GTGT bán xe ô tô.

#### 10. Tích hợp Fleet kiểu Fire-and-Forget không đảm bảo toàn vẹn
- `OnDeliveredAsync` gọi HTTP thẳng với `catch { /* best-effort */ }` — nếu `MiniInsurance`, `MiniStamp`, `MiniLoyalty`, `MiniNotify` đang ngủ (cold-start) hoặc timeout 12s, dữ liệu bị mất vĩnh viễn không có `Outbox` retry, và thiếu kết nối `QinvoiceLite` (HĐĐT bán xe), `MiniPay` (VietQR đối soát cọc), `MiniDMS`/`MiniParts` (PDI & xuất phụ kiện).

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

### 2.1. Sơ đồ Luồng Nghiệp vụ End-to-End Showroom Ô tô 2026

```mermaid
flowchart TD
    A["1. Tiếp nhận Lead đa kênh\n(Walk-in / Hotline / FB-TikTok / Web / Referral)"] --> B{"Kiểm tra trùng SĐT\ntrong 30 ngày?"}
    B -- "Trùng Lead đang mở" --> B1["Gộp log tương tác\n& cảnh báo TVBH cũ"]
    B -- "Lead mới" --> C["Phân bổ TVBH (Round-Robin / Chủ động)\nKích hoạt SLA 15 phút"]
    C --> D{"Đạt SLA liên hệ\ntrong 15 phút?"}
    D -- "Quá hạn SLA" --> D1["Cảnh báo TeamLead\nTự động tái phân bổ TVBH"]
    D1 --> E
    D -- "Đúng hạn" --> E["2. Khai thác nhu cầu & Thẩm định\n(Dòng xe, Ngân sách, Tỉnh ĐK, Trả thẳng/Vay)"]

    E -- "Không nhu cầu / Sai số" --> LOST["Đóng Lead: Mất khách\n(Bắt buộc LostReasonCode)"]
    E -- "Hẹn lái thử" --> F["3. Đặt lịch Lái thử (DemoVehicle)\nCheck trùng slot & Xe sẵn sàng"]
    F --> G{"Khách đến Check-in\n& Kiểm tra GPLX?"}
    G -- "Vắng mặt (No-Show)" --> G1["Ghi nhận No-Show\nNhắc hẹn lại sau 48h"]
    G -- "Đủ GPLX + Ký Waiver" --> H["Hoàn tất Lái thử\nGhi ODO & Feedback CSAT"]

    E -- "Xin báo giá ngay" --> I
    H --> I["4. Lập Báo giá Lăn bánh v1..vn\n(Giá xe VAT + LPTB tỉnh/BEV 0% + Biển số + BH + PK + Thu cũ)"]
    I --> J{"Chiết khấu <= Hạn mức\ncủa TVBH?"}
    J -- "Vượt hạn mức" --> J1["Gửi Duyệt Chiết khấu\n(TPKD / Giám đốc Showroom)"]
    J1 -- "Từ chối" --> I
    J1 -- "Đã duyệt" --> K["Chốt Báo giá & Ký HĐ Đặt cọc\nGiữ chỗ VIN tạm 48h (Reserved)"]
    J -- "Trong hạn mức" --> K

    K --> L{"Thu tiền cọc thực tế\n(MiniPay VietQR / Chuyển khoản / Quỹ)?"}
    L -- "Quá 48h chưa có tiền" --> L1["Tự động nhả VIN về kho\nHủy giữ chỗ"]
    L -- "Đã có Phiếu thu >= Mức cọc tối thiểu" --> M["5. Gán VIN Chính thức (Allocated)\n& Lựa chọn Phương thức Thanh toán"]

    M -- "Trả góp Ngân hàng" --> N["6A. Hồ sơ Tín dụng Ngân hàng\n(Thẩm định -> Thông báo cho vay -> ĐKGDĐB)"]
    N -- "Ngân hàng từ chối" --> N1{"Chuyển NH khác /\nĐổi tiền mặt?"}
    N1 -- "Không" --> CANCEL["Hủy HĐ & Xử lý cọc\n(Hoàn cọc / Phạt cọc)\nGiải phóng VIN"]
    N1 -- "Có" --> N
    N -- "Có Thông báo cho vay" --> O

    M -- "Tiền mặt / Chuyển khoản" --> O["6B. Thu tiền đối ứng / Đủ 100%\n& Lắp đặt Phụ kiện (MiniParts)"]
    O --> P["7. Kiểm tra Kỹ thuật Trước giao (PDI)\nBắt buộc Pass 100% hạng mục"]
    P -- "Lỗi kỹ thuật" --> P1["Xưởng khắc phục / Đổi VIN khác\n(VIN Swap có duyệt Quản lý)"]
    P1 --> P
    P -- "PDI Đạt" --> Q["8. Xuất Hóa đơn GTGT TT78 (QinvoiceLite)\nKý XAdES-BES & Đẩy Hilo CQT"]
    Q --> R["9. Hỗ trợ Nộp LPTB & Bấm Biển số\nCập nhật Biển số chính thức"]
    R --> S{"Cổng Guard Giao xe:\nVIN + Đủ tiền/Giải ngân + PDI + HĐĐT?"}
    S -- "Thiếu điều kiện" --> O
    S -- "Đủ 100%" --> T["10. Bàn giao xe (Delivered)\nKý Biên bản Giao nhận + Kích hoạt Outbox"]

    T --> U1["QinvoiceLite: Lưu số HĐĐT"]
    T --> U2["MiniInsurance: Cấp BH TNDS + Vật chất"]
    T --> U3["MiniStamp: Cấp QR + Kích hoạt Bảo hành"]
    T --> U4["MiniLoyalty: Tích điểm & Hạng Thành viên"]
    T --> U5["MiniNotify: SMS/Zalo Chúc mừng + Nhắc bảo dưỡng 1.000km"]
```

### 2.2. Chi tiết 6 Máy trạng thái (State Machines) bắt buộc

1. **Lead State Machine (`LeadStage` — kiểm soát chặt chẽ, không tự ý nhảy lùi):**
   - Chuỗi chuẩn: `New` → `Assigned` → `Contacted` → `Qualified` → `TestDriven` → `Negotiating` → `Deposited` → `Delivered`.
   - Nhánh đóng/chờ: Từ `New..Negotiating` có thể chuyển `Dormant` (chăm sóc 30–90 ngày) hoặc `Lost` (**bắt buộc** nhập `LostReasonCode`).
   - Mở lại (`Reopened → Contacted`): Chỉ `TeamLead` hoặc `SalesManager` được mở lại từ `Lost`/`Dormant`.
   - Khóa cứng `Delivered`: Tuyệt đối bất biến sau khi giao xe.

2. **TestDrive State Machine (`TestDriveStatus`):**
   - `Requested` → `Confirmed` → `CheckedIn` (xác minh GPLX hạng B1/B2/B còn hạn + ký Waiver) → `InProgress` → `Completed` (bắt buộc nhập `OdoEnd` + `FeedbackScore`).
   - Ngoại lệ: `Confirmed → NoShow` (quá 30p không đến) | `Cancelled` | `Rescheduled` (tạo lịch mới tham chiếu `ParentTestDriveId`).
   - **Rule chống trùng:** Một `DemoVehicleId` không được có 2 lịch active giao nhau trong khoảng `[ScheduledAt - 15p, ScheduledAt + DurationMinutes + 15p]`.

3. **Quotation & Discount Approval State Machine (`QuotationStatus`):**
   - `Draft` → (`PendingTeamLead` nếu CK vượt hạn mức TVBH) → (`PendingManager` nếu CK vượt hạn mức TPKD) → (`PendingDirector` nếu dưới giá sàn `FloorPrice`) → `Approved` → `SentToCustomer` → `Accepted` (sinh/cập nhật `Deal`) | `Superseded` | `Expired` (15 ngày) | `Rejected`.
   - Mọi chỉnh sửa giá/phụ kiện trên báo giá đã gửi phải tạo **Phiên bản mới (`VersionNo + 1`)** để giữ vết lịch sử đàm phán.

4. **Deal & Handover State Machine (`DealStatus`):**
   - `Quoted` → `ContractSigned` → `PartialDeposited` (cọc giữ chỗ) → `FullDeposited` (đủ cọc HĐ & gán VIN cứng) → `BankApproved` (nếu trả góp) → `PdiPassed` → `Invoiced` (đã xuất HĐĐT TT78) → `Registered` (đã nộp LPTB/bấm biển hoặc khách tự ĐK) → `Delivered`.
   - **Cổng Guard Bắt buộc trước `Delivered`:**
     1. `Deal.VehicleUnitId != null` và `VehicleUnit.Status ∈ {PdiPassed, ReadyForDelivery}`.
     2. `PdiChecklist.Result == Passed`.
     3. `Remaining <= 0` (tức `TotalPayable - Sum(VerifiedPayments) - ApprovedBankDisbursement <= 0`), trừ khi có duyệt ngoại lệ công nợ của Giám đốc (`CreditExceptionApprovedBy`).
     4. `EinvoiceNo != null` và `EinvoiceStatus == Issued_CQT`.
     5. `ContractSignedAt != null`.
   - **Luồng Hủy & Đảo ngược (`CancellationRequested → Cancelled_Refunded / Cancelled_Forfeited`):** Bắt buộc có `CancelReasonCode`, Kế toán duyệt phiếu chi hoàn cọc (hoặc hạch toán phạt cọc), trả `VehicleUnit` về `InStock`, cập nhật `Lead` về `Negotiating` hoặc `Lost`.

5. **Physical Vehicle Unit State Machine (`VehicleUnitStatus`):**
   - `InTransit` → `InStock` → `Reserved` (giữ chỗ tạm tối đa 48h) → `Allocated` (đã khóa cho Deal có tiền cọc) → `InPDI` → `ReadyForDelivery` → `Delivered`.
   - Ngoại lệ: `InStock/InPDI → Damaged_Hold` (xử lý lỗi vận chuyển); `Allocated → InStock` (khi hủy Deal hoặc `VIN Swap`).

6. **Bank Loan Application State Machine (`LoanStatus`):**
   - `NotRequired` | `CollectingDocs` → `Submitted` → `Appraised` → `GuaranteeIssued` (có Thông báo cho vay) → `MortgageRegistered` (đăng ký giao dịch bảo đảm) → `Disbursed` (tiền giải ngân về TK đại lý) | `Rejected`.

### 2.3. Quy trình Xử lý Ngoại lệ & Tích hợp Liên App (Cross-App Handoffs)

| Tình huống ngoại lệ | Cách hệ thống xử lý chuẩn Enterprise |
|---|---|
| **Đổi VIN / Đổi màu sau khi đã cọc (`VIN Swap`)** | Tạo yêu cầu đổi xe trên Deal → TPKD/Điều phối kho duyệt → Trả VIN cũ về `InStock`, chuyển VIN mới sang `Allocated`, ghi `DealVinHistory`, lập phụ lục Hợp đồng & chạy lại PDI cho VIN mới. |
| **Khách rớt hồ sơ vay Ngân hàng** | Ngân hàng trả `Rejected` → TVBH chuyển sang `BankPartner` dự phòng hoặc đổi sang Tiền mặt/CK. Nếu khách hủy mua do bất khả kháng tín dụng → Kế toán duyệt phiếu chi hoàn cọc 100% không phạt và nhả VIN. |
| **Thu cũ Đổi mới (`Trade-In`)** | Lập `TradeInAppraisal` → Thẩm định viên kiểm 20 hạng mục và chốt giá thu → Khi khách bàn giao xe cũ, hệ thống sinh `PaymentReceipt (Type = TradeInOffset)` khấu trừ thẳng vào `Remaining` của Deal xe mới. |
| **Tách bạch Thu hộ / Chi hộ Đăng ký xe** | Tách rõ chứng từ: (A) Doanh thu chịu VAT (Giá xe + Phụ kiện + Phí dịch vụ ĐK) xuất HĐĐT qua `QinvoiceLite`; (B) Khoản thu hộ/chi hộ nhà nước (LPTB, Biển số, Đăng kiểm) theo biên lai mang tên khách, không tính VAT chồng lên. |
| **Tích hợp Liên App qua `IntegrationOutbox`** | Ghi sự kiện vào `IntegrationOutbox` trong cùng DB Transaction: <br>1. `DepositRequested`: gọi `MiniPay` sinh mã VietQR động đúng `Deal.Code` & số tiền cọc; webhook tự xác nhận phiếu thu.<br>2. `PdiRequested` / `AccessoryInstall`: gọi `MiniDMS` / `MiniParts` lập lệnh PDI & xuất kho phụ kiện.<br>3. `ReadyToInvoice`: gọi `QinvoiceLite` phát hành HĐĐT TT78 2.1.0 (kèm VIN, số khung, số máy, `<TgTTTBChu>`) + ký `XAdES-BES` + đẩy Hilo CQT.<br>4. `DealDelivered`: kích hoạt `MiniInsurance` (BH TNDS/VC), `MiniStamp` (QR bảo hành), `MiniLoyalty` (tích điểm/hạng), `MiniNotify` (SMS/Zalo chúc mừng & nhắc bảo dưỡng 1.000km). Lỗi mạng được Background Worker retry 5 lần tự động. |

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% PURE REACT SPA)

**Quy chuẩn UI/UX bắt buộc cho toàn bộ các màn hình Master:**
- **100% React SPA:** Xóa sạch toàn bộ `.cshtml`, `Controllers.cs` (trừ `HomeController`), và `wwwroot/giao-xe.html`. Không dùng bất kỳ `<iframe>` nhúng HTML nào.
- **Sidebar phân nhóm + Tìm kiếm nhanh Sidebar:** Chia 5 nhóm (*Tổng quan & BI*, *Phễu Bán hàng*, *Tài chính & Giao xe*, *Danh mục Master*, *Hệ thống & Tuân thủ*).
- **Chuẩn Toolbar trên MỌI màn hình Master:** Tìm kiếm tức thì + Bộ lọc thuộc tính + `+ Thêm mới` + `Xuất Excel (.xlsx)` + `In / Tải PDF` + Phân trang **`15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`).
- **Chuẩn CRUD:** Thêm, Xem chi tiết, Sửa (`PUT`), Khóa/Mở khóa (`PATCH`), Xóa mềm (`DELETE`), Validate chặt & Toast phản hồi ngay.

### Danh sách 12 Màn hình Master Data bắt buộc (Chi tiết cột DB 1:1 & Khóa ngoại)

| STT | Màn hình Master (Route React) | Bảng DB & Khóa ngoại (FK) | Cột nghiệp vụ bắt buộc (1:1 với DMS Ô tô) |
|---:|---|---|---|
| **1** | **Showroom & Chi nhánh**<br>`/masters/branches` | `ShowroomBranch`<br>`FK: OrgId -> Orgs` | `Code`, `Name`, `BranchType` (3S/1S), `TaxCode` (MST), `LegalRepresentative`, `Address`, `ProvinceCode`, `FeeZone` (Khu vực I/II/III), `Hotline`, `BankAccountNo`, `BankName`, `BankBin` (VietQR), `IsHeadquarters`, `IsActive` |
| **2** | **Danh mục Mẫu xe & Phiên bản**<br>`/masters/models` | `VehicleModel`<br>`FK: OrgId` | `Code` (Mã kiểu loại OEM), `Name`, `Variant`, `ModelYear`, `FuelType` (Xăng/Dầu/Hybrid/BEV), `Transmission`, `EngineDisplacement`, `BatteryCapacityKwh`, `Seats`, `Segment`, `ColorOptionsJson`, `ListPrice` (Đã gồm VAT), `TaxBasePrice` (Giá tính LPTB Bộ TC), `FloorPrice` (Giá sàn không được bán lỗ), `WarrantyMonths`, `WarrantyKm`, `IsActive` |
| **3** | **Kho xe Vật lý (Số khung / VIN)**<br>`/masters/vehicles` | `VehicleUnit`<br>`FK: OrgId, BranchId, ModelId, ReservedDealId` | `Vin` (Unique 17 ký tự), `ChassisNo`, `EngineNo`, `ModelId`, `ExteriorColor`, `InteriorColor`, `ManufactureYear`, `ImportOrAssemblyType` (CKD/CBU), `FactoryCertNo` (Phiếu KCS xuất xưởng / Tờ khai HQ), `BranchId`, `YardLocation`, `ArrivalDate`, `CostPrice` (ẩn theo RBAC), `Status` (`InTransit/InStock/Reserved/Allocated/InPDI/ReadyForDelivery/Delivered/Damaged`), `ReservedUntil`, `AgingDays` (computed) |
| **4** | **Đội ngũ Tư vấn Bán hàng**<br>`/masters/consultants` | `SalesConsultant`<br>`FK: OrgId, BranchId, TeamId` | `EmployeeCode`, `SsoUserId`, `FullName`, `Phone`, `Email`, `BranchId`, `TeamName`, `RoleLevel` (`Junior/Senior/TeamLead/SalesManager/Director`), `MaxDiscountPercent`, `MaxDiscountAmount`, `MonthlyUnitTarget`, `MonthlyRevenueTarget`, `BaseCommissionRate`, `AutoAssignWeight`, `IsAvailableForRoundRobin`, `IsActive` |
| **5** | **Xe Lái thử Chuyên dụng**<br>`/masters/demo-vehicles` | `DemoVehicle`<br>`FK: OrgId, BranchId, ModelId` | `Code`, `ModelId`, `BranchId`, `Vin`, `LicensePlate`, `CurrentOdoKm`, `InsuranceExpiryDate`, `InspectionExpiryDate`, `CustodianConsultantId`, `Status` (`Available/OnRoute/Maintenance/Retired`), `LastServiceDate`, `Note` |
| **6** | **Hồ sơ Khách hàng (CRM Master)**<br>`/masters/customers` | `Customer` (chuẩn hóa từ `Lead`)<br>`FK: OrgId, OwnerConsultantId` | `Code`, `CustomerType` (`Individual/Corporate`), `FullName`, `Phone` (Unique per Org), `SecondaryPhone`, `Email`, `IdentityNo` (CCCD/Hộ chiếu - masked trên list), `IdentityIssuedDate`, `IdentityIssuedPlace`, `TaxCode` (MST DN), `Address`, `ProvinceCode`, `LoyaltyMemberCode`, `ConsentMarketing`, `ConsentSignedAt`, `IsBlacklisted` |
| **7** | **Biểu phí Lăn bánh Theo Tỉnh/Thành**<br>`/masters/tax-rules` | `RegistrationFeeRule`<br>`FK: OrgId` | `ProvinceCode`, `ProvinceName`, `FeeZone` (Khu vực I/II/III), `VehicleCategory` (`Passenger_Upto9/Pickup_Van/BEV_Electric`), `RegistrationTaxRate` (12%, 10%, 6%, 0%), `PlateFee` (20tr / 1tr / 200k), `InspectionFee` (340k), `RoadMaintenanceFeeYear` (1.56tr / 2.16tr), `CompulsoryTndsBase`, `EffectiveFrom`, `EffectiveTo`, `LegalRefNote` (VD: NĐ 51/2025/NĐ-CP), `IsActive` |
| **8** | **Phụ kiện, Bảo hiểm & Dịch vụ**<br>`/masters/accessories` | `AccessoryPackage`<br>`FK: OrgId` | `SkuCode` (sync `MiniParts`), `Name`, `Category` (`Accessory/Insurance/RegService/ExtendedWarranty`), `ApplicableSegments`, `Unit`, `CostPrice` (RBAC), `ListPrice`, `VatRate`, `SalesCommissionPct`, `StockQty`, `IsGiftEligible`, `IsActive` |
| **9** | **Chương trình Khuyến mãi & Voucher**<br>`/masters/promotions` | `PromotionCampaign`<br>`FK: OrgId` | `Code`, `Name`, `SponsorType` (`OEM/Dealer/CoFund`), `BenefitType` (`CashDiscount/FreeAccessory/TaxSupport/RateSubsidy`), `DiscountValue`, `MaxDiscountPercent`, `ApplicableModelIdsJson`, `StartDate`, `EndDate`, `BudgetLimit`, `QuotaTotal`, `QuotaUsed`, `IsStackable`, `RequiresManagerApproval`, `IsActive` |
| **10** | **Ngân hàng Đối tác & Gói Vay**<br>`/masters/banks` | `BankPartner` & `LoanPackage`<br>`FK: OrgId, BankPartnerId` | `BankCode`, `BankName`, `RmName`, `RmPhone`, `PackageName`, `MaxLtvPercent` (70–85%), `MinTermMonths`, `MaxTermMonths` (96), `FixedRateYear1` (%/năm), `FloatingMargin`, `EarlyRepaymentFeePct`, `ReferralCommissionPct`, `AvgApprovalDays`, `IsActive` |
| **11** | **Danh mục Lý do & Nguồn Kênh**<br>`/masters/reason-codes` | `ReasonCode`<br>`FK: OrgId` | `Category` (`LostLead/CancelDeal/NoShowTestDrive/DiscountOverride/VinSwap`), `Code`, `Name`, `RequireDetailedNote`, `AllowReopen`, `ReopenCoolDownDays`, `SortOrder`, `IsActive` |
| **12** | **Định giá Thu cũ Đổi mới (Trade-In)**<br>`/masters/trade-ins` | `TradeInAppraisal`<br>`FK: OrgId, LeadId, DealId, AppraiserId` | `Code`, `LeadId`, `OldBrandModel`, `ManufactureYear`, `OldLicensePlate`, `OldVin`, `OdoKm`, `ConditionGrade` (`A/B/C/D`), `InspectionNotes`, `MarketPriceRef`, `OfferedPrice`, `AgreedPrice`, `Status` (`Requested/Inspected/Quoted/Accepted/AppliedToDeal/Rejected`), `DealId` |

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

**Nguyên tắc xuất Báo cáo chuẩn Enterprise:**
- Thanh Header chính luôn có sẵn 3 nút toàn cục: **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**, và **`XML TT78 / Hilo`** (cho hóa đơn bán xe), đồng thời mỗi trang Báo cáo / Danh sách xuất đúng tập dữ liệu theo **bộ lọc đang xem** (`Từ ngày – Đến ngày`, `Chi nhánh`, `TVBH`, `Mẫu xe`), bỏ hoàn toàn việc cắt ngầm `Take(12)`/`Take(15)` trong `ShowroomExportService`.
- Bộ dựng PDF dùng **`PdfSharpCore`** thuần managed (`0 MB` native SkiaSharp) tránh OOM trên container 512MB, font `DejaVu Sans` tiếng Việt chuẩn, đánh số trang `Trang X / Y`.

### 10 Báo cáo BI & Quản trị Bắt buộc

| STT | Tên Báo cáo BI | Công thức KPI & Chỉ số Cốt lõi | Biểu đồ & Drill-down |
|---:|---|---|---|
| **1** | **Phễu Chuyển đổi & Tốc độ Bán hàng** *(Funnel Velocity)* | • `CR_Stage(i→i+1) = Count(Stage ≥ i+1) / Count(Stage ≥ i) × 100%`<br>• `WinRate = Delivered / TotalQualifiedLeads × 100%`<br>• `AvgCycleDays = AVG(DeliveredAt - Lead.CreatedAt)`<br>• `SlaComplianceRate = LeadsContactedWithin15m / TotalInboundLeads × 100%` | Biểu đồ Phễu 7 tầng có % chuyển đổi từng bậc; Click vào từng thanh mở thẳng danh sách Lead đúng giai đoạn & chi nhánh đó. |
| **2** | **Doanh thu, Giá vốn & Biên Lợi nhuận Gộp** *(Deal Margin & Leakage)* | • `NetVehicleRev = (Price - Discount) / (1 + VatRate)` *(tách VAT chuẩn)*<br>• `VehicleMargin = NetVehicleRev - VehicleUnit.CostPrice + OemBonus`<br>• `AncillaryMargin = (AccessoriesRev - AccessoriesCost) + InsComm + BankComm`<br>• `NetDealProfit = VehicleMargin + AncillaryMargin - GiftCost - SalesCommission`<br>• `DiscountLeakage = SUM(Discount) / SUM(Price) × 100%` | Bảng từng Deal cảnh báo đỏ khi Margin < ngưỡng sàn; Biểu đồ Waterfall Giá niêm yết → Chiết khấu → Doanh thu thuần → Lợi nhuận gộp. |
| **3** | **Bảng xếp hạng & Hoa hồng Tư vấn Bán hàng** *(Sales KPI & Commission)* | • `QuotaAttainment = ActualDeliveredUnits / MonthlyUnitTarget × 100%`<br>• `AvgRevenuePerSale = SUM(TotalPayable) / DeliveredUnits`<br>• `CommissionPayable = SUM(BaseComm + AncillaryComm) × SlaPenaltyMultiplier - OverDiscountDeduction` | Bar chart `Thực đạt vs Chỉ tiêu` theo TVBH; Drill-down xem chi tiết từng hợp đồng cấu thành hoa hồng (xuất Excel bảng tính hoa hồng cho Kế toán). |
| **4** | **Hiệu quả Nguồn Lead & Chi phí Khách hàng (CAC/ROI)** | • `CPL = AdSpend / TotalLeads`<br>• `CPTD = AdSpend / CompletedTestDrives`<br>• `CAC = AdSpend / DeliveredDeals`<br>• `ROAS = TotalGrossProfit / AdSpend` | Grouped Bar Chart so sánh đa nguồn (`Walk-in`, `Hotline`, `Facebook/TikTok`, `Website`, `Referral`) theo Lead vs Deal giao xe. |
| **5** | **Tuổi kho VIN & Vòng quay Tồn kho** *(Inventory Aging & DIO)* | • `AgingDays = Today - VehicleUnit.ArrivalDate`<br>• Nhóm tuổi kho: `0–30 ngày` (Xanh), `31–60 ngày` (Vàng), `61–90 ngày` (Cam), `>90 ngày` (Đỏ — rủi ro chi phí vốn)<br>• `DIO = (AvgInventoryValue / COGS_Period) × PeriodDays` | Stacked Bar theo Mẫu xe & Nhóm tuổi kho; 1-click lọc nhanh danh sách VIN >60 ngày để lập CTKM đẩy hàng tồn. |
| **6** | **Công nợ Phải thu & Giải ngân Ngân hàng** *(AR & Bank Pipeline)* | • `TotalReceivable = SUM(Deal.Remaining) [Status ∈ Deposited..Registered]`<br>• `OverdueDeliveryCount = COUNT(ExpectedDelivery < Today AND Status < Delivered)`<br>• `BankSLA = AVG(DisbursedAt - LoanSubmittedAt)` | Bảng Aging công nợ theo Ngân hàng (`Techcombank`, `VCB`, `VPBank`, `BIDV`...); Timeline tiến độ từng hồ sơ vay đang chờ giải ngân. |
| **7** | **Công suất & Tỷ lệ Chốt từ Lái thử** *(Test Drive Utilization)* | • `ShowUpRate = Completed / (Completed + NoShow) × 100%`<br>• `TestDriveToDepositRate = DepositedAfterTD / CompletedTD × 100%`<br>• `VehicleUtilization = ActiveHours / AvailableShowroomHours × 100%` | Heatmap lịch lái thử theo khung giờ & ngày trong tuần; Bảng hiệu suất chuyển đổi theo từng `DemoVehicle`. |
| **8** | **Phân tích Mất khách & Hủy Hợp đồng** *(Lost & Cancel Pareto)* | • `LostShare(Reason) = Count(Reason) / TotalLost × 100%`<br>• `CancelRate = CancelledDeals / (Deposited + Delivered + Cancelled) × 100%`<br>• `DepositForfeitTotal = SUM(ForfeitedDepositAmount)` | Biểu đồ Pareto 80/20 nguyên nhân mất khách (Giá, Đối thủ, Rớt tín dụng, Chậm giao xe); danh sách Lead có thể tái khai thác (`Dormant`). |
| **9** | **Đối soát Thuế GTGT, Thu hộ LPTB & HĐĐT TT78** *(Tax Ledger)* | • `VatOutputTotal = SUM(Einvoice.VatAmount)`<br>• `PassThroughBalance = SUM(Collected_LPTB_Plate - PaidStateReceipts)` *(phải = 0 khi tất toán!)* | Bảng kê đối soát 1-1 giữa `DealCode` – `VIN` – `Số HĐĐT TT78` – `Mã CQT Hilo` – `Biên lai LPTB`. |
| **10** | **Tỉ lệ Khớp Hệ sinh thái & CSAT Hậu mãi** *(Fleet Sync & CSAT)* | • `OutboxSuccessRate = SyncedEvents / TotalEvents × 100%`<br>• `InsuranceAttachRate = DealsWithMaterialInsurance / DeliveredDeals × 100%`<br>• `NPS_7Day = %Promoters - %Detractors` | Thẻ trạng thái đồng bộ real-time sang `QinvoiceLite`, `MiniPay`, `MiniDMS`, `MiniInsurance`, `MiniStamp`, `MiniLoyalty`, `MiniNotify` + nút **Retry lỗi**. |

---

## MỤC 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Quyền hạn RBAC (7 Vai trò Chuẩn Showroom 3S)

| Chức năng / Dữ liệu | `BDC / Lễ tân` | `TVBH (Sale)` | `Trưởng nhóm` | `TP. Kinh doanh` | `GĐ Showroom` | `Kế toán / Thủ quỹ` | `Điều phối Kho / PDI` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Tiếp nhận & Sửa Lead của mình / toàn chi nhánh | Tạo / Sửa toàn bộ | Xem & Sửa của mình | Xem nhóm / Reassign | Toàn chi nhánh | Toàn hệ thống | Chỉ xem HĐ | Chỉ xem giao xe |
| Xem SĐT / CCCD đầy đủ (không che dấu `*`) | Full SĐT (ẩn CCCD) | Full của mình | Full nhóm | Full chi nhánh | Full | Full (lập HĐ/HĐĐT) | Full (đi ĐK xe) |
| Lên lịch Lái thử & Check-in GPLX | Tạo lịch | Tạo & Check-in | Toàn quyền | Toàn quyền | Toàn quyền | — | Quản lý xe Demo |
| Lập Báo giá & Sửa giá xe | — | Tạo (trong khung) | Tạo / Duyệt mức 1 | Duyệt mức 2 | Duyệt mọi mức (kể cả dưới giá sàn) | Kiểm tra thuế | — |
| Nhập Kho VIN & Xem Giá vốn (`CostPrice`) | — | Xem VIN sẵn bán (**ẨN Giá vốn**) | Xem VIN (**ẨN Giá vốn**) | Xem VIN + Margin | Toàn quyền | Xem Giá vốn & Margin | Nhập kho / PDI (**ẨN Giá vốn**) |
| Gán VIN / Đổi VIN (`VIN Swap`) cho Deal | — | Đề xuất giữ chỗ 48h | Duyệt giữ chỗ | Duyệt `VIN Swap` | Duyệt mọi trường hợp | — | Thực hiện gán & PDI |
| Ghi nhận Phiếu thu Cọc / Thanh toán / Hoàn cọc | — | Tải ảnh đề nghị thu | — | Duyệt hoàn/phạt cọc | Duyệt chi ngoại lệ | **Xác nhận Tiền thật & Hạch toán** | — |
| Xuất HĐĐT TT78 (`QinvoiceLite`) & Giao xe | — | Đề nghị giao xe | — | Duyệt giao xe | Duyệt ngoại lệ công nợ | **Phát hành HĐĐT TT78** | **Xác nhận PDI + Bàn giao** |
| Xuất Excel / PDF chứa toàn bộ PII khách hàng | — | Chỉ PDF báo giá cá nhân | Chỉ báo cáo nhóm | Có (Ghi Audit Log) | Có (Ghi Audit Log) | Có (Bảng kê thuế) | Phiếu PDI / Giao nhận |

### 5.2. Quy tắc Tự động hóa (Automation Rules & Background Workers)

1. **Chống trùng Lead thông minh (`Lead Deduplication`):** Chuẩn hóa SĐT (`+84`/`84` → `0xxxxxxxxx`). Nếu trùng SĐT trong 30 ngày ở trạng thái đang mở → cảnh báo trùng, gộp lịch sử tương tác vào Lead cũ và thông báo cho TVBH đang giữ Lead.
2. **Phân bổ Round-Robin & Cân bằng tải:** Lead từ `Website` / `Facebook` / `Hotline` chưa chỉ định TVBH sẽ chia xoay vòng tự động cho các `SalesConsultant` đang trực ca (`IsAvailableForRoundRobin == true`) thuộc chi nhánh tương ứng.
3. **Giám sát SLA Đa tầng:**
   - **Tầng 1 (15 phút):** Lead `New` chưa chuyển `Contacted` → cảnh báo tới TVBH & TeamLead.
   - **Tầng 2 (30 phút):** Vẫn chưa có log liên hệ → tự động thu hồi chia lại cho TVBH khác, ghi nhận vi phạm SLA.
   - **Tầng 3 (Tái chăm sóc):** Báo giá chưa phản hồi sau 3 ngày / 7 ngày → tự tạo `FollowUpTask`; Báo giá quá 15 ngày → tự chuyển `Expired`.
4. **Tự động Nhả kho VIN giữ chỗ (`48h Auto-Release`):** Background worker quét định kỳ 15 phút: nếu `VehicleUnit.Status == Reserved` và `ReservedUntil < Now` mà `Deal` chưa có `PaymentReceipt` xác nhận bởi Kế toán → tự động trả `VehicleUnit.Status = InStock`, giải phóng xe cho hợp đồng khác.
5. **Outbox Đồng bộ Bất đồng bộ:** `IntegrationOutboxWorker` chạy nền xử lý đồng bộ sang `QinvoiceLite`, `MiniPay`, `MiniDMS`, `MiniInsurance`, `MiniStamp`, `MiniLoyalty`, `MiniNotify` với tối đa 5 lần retry (exponential backoff).

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Hóa đơn điện tử Ô tô theo NĐ 123/2020, NĐ 70/2025 & Thông tư 78/2021/TT-BTC:**
   - Giao dịch bán xe phải phát hành Hóa đơn GTGT qua `QinvoiceLite` chuẩn **XML TT78 2.1.0 + ký số XAdES-BES + truyền nhận Hilo CQT** trước khi bàn giao hồ sơ đăng ký xe.
   - XML bắt buộc có đủ thẻ `<NMua>` (Tên, MST/CCCD, Địa chỉ khớp ĐK xe), `<Ten>` hàng hóa ghi rõ *Xe ô tô [Hãng/Mẫu], Số khung [ChassisNo], Số máy [EngineNo], Màu [Color], Năm SX*, thẻ `<TgTTTBChu>` đọc số thành chữ tiếng Việt chuẩn.
   - **Tách bạch Thu hộ / Chi hộ:** Phí trước bạ, phí biển số, đăng kiểm không cộng vào doanh thu bán xe chịu VAT trên hóa đơn để tránh đánh trùng thuế.
2. **Chính sách Lệ phí Trước bạ & Biển số 2026:**
   - Áp dụng bảng hiệu lực theo ngày cho **Nghị định 10/2022/NĐ-CP & Nghị định 51/2025/NĐ-CP** (miễn **0% LPTB đối với ô tô điện chạy pin BEV** đến hết 28/02/2027), mức **10% – 12%** theo tỉnh/thành và phí biển số theo **Thông tư 60/2023/TT-BTC**.
3. **Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP):**
   - Lưu bằng chứng đồng ý thu thập dữ liệu (`ConsentMarketing`, `ConsentSignedAt`), che (`mask`) CCCD/SĐT trên giao diện chung, ghi `AuditLog` bắt buộc mọi thao tác xem/xuất Excel dữ liệu chứa CCCD khách hàng.
4. **Phòng chống Rửa tiền & Thanh toán không dùng tiền mặt (Luật PCRT 2022 & Luật Thuế GTGT 2024/2025):**
   - Cảnh báo bắt buộc đối với giao dịch thanh toán tiền mặt có giá trị **từ 20 triệu đồng trở lên** (bắt buộc chuyển khoản nếu khách doanh nghiệp cần khấu trừ VAT) và chặn/báo cáo tuân thủ giao dịch tiền mặt giá trị lớn **từ 400 triệu đồng trở lên** tại quầy Thu quỹ.
5. **An toàn Bảo mật Hệ thống & Thương hiệu:**
   - Gắn `[Authorize]` trên toàn bộ `ApiV1Controller` & `ExportController`, ràng buộc `TenantContext.OrgId` theo claim `tenant` từ JWT `MiniSSO`, rate-limit `POST /api/leads`, SQL 100% parameterized, và **tuyệt đối 0 chuỗi thương hiệu nội bộ cũ** trên toàn bộ giao diện, PDF, Excel, XML.

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (WAVE 1 / WAVE 2 / WAVE 3)

### Wave 1 — Sạch kiến trúc React SPA, Vá lỗi Chí mạng & Bảo mật (Tuần 1–2)

1. **Dọn sạch Legacy UI (Chuẩn 100% React SPA):**
   - Xóa toàn bộ thư mục `Views/` (8 file `.cshtml`), xóa `LegacyController`, `ModelController`, `LeadController`, `DealController`, `OrgController` khỏi `Controllers/Controllers.cs` (chỉ giữ `HomeController` trả `wwwroot/index.html`), gỡ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniShowroom.csproj`.
   - Xóa `wwwroot/giao-xe.html`; đưa sơ đồ kiến trúc tích hợp thành tab React trong trang `/system/integrations`.
   - Thay `QuestPDF` bằng **`PdfSharpCore`** trong `ShowroomExportService.cs`, bổ sung biến môi trường chống OOM Render 512MB vào `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_TieredPGO=0`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`).
2. **Sửa lỗi Thuế & Phí Lăn bánh (DB + Backend + React):**
   - Bổ sung trên `Deal`: `IsPriceVatInclusive` (`true`), `PriceBeforeVat`, `VatRate` (`0.10m`), `VatAmount`, `TaxBasePrice`, `ProvinceCode`. Chuẩn hóa `TotalPayable = FinalPriceInclVat + RegistrationFee + PlateFee + InsuranceAmount + AccessoriesAmount` — **chấm dứt cộng trùng 10% VAT**.
   - Nâng cấp `DealForm` (`App.jsx`) cho phép chọn Tỉnh/TP (tự map LPTB 12%/10%/BEV 0% và Biển số 20tr/1tr/200k), nhập `BankName`, `LoanAmount`, `ExpectedDelivery`.
3. **Vá Bảo mật & Hoàn thiện API/UI Cốt lõi Wave 1:**
   - Bật `[Authorize]` cho `ApiV1Controller` & `ExportController`; map `OrgId`/`Roles`/`UserName` từ JWT `MiniSSO`; thêm Rate Limiting cho `POST /api/leads`.
   - Bổ sung `PUT /api/v1/models/{id}`, `PATCH /api/v1/models/{id}/toggle`, `PUT /api/v1/leads/{id}`, `DELETE /api/v1/leads/{id}` (soft-delete), `GET /api/v1/testdrives`, `PUT /api/v1/deals/{id}`.
   - Thêm **Phân trang server-side (`page`, `pageSize=15|25|50`, `totalCount`)** trên API & toàn bộ bảng React (`Leads`, `Deals`, `Models`, `TestDrives`).
   - Phục hồi ngay nút đổi trạng thái Lái thử (`Hoàn thành / Không đến / Hủy`) trên `LeadDetail` và bổ sung trang `/test-drives` + `/orgs` (Chuyển Showroom) ngay trong React SPA.
   - Bỏ giới hạn `Take(12)`/`Take(15)` trong `BuildShowroomSummaryPdfAsync` và hỗ trợ lọc theo query parameters trên `ExportController`.

### Wave 2 — Kho xe VIN, Tài chính Thu chi, Duyệt Chiết khấu & 12 Màn hình Master (Tuần 3–5)

1. **DB Schema Delta Wave 2 (`AppDbContext` + `MigratePostgresAsync`):**
   - Thêm các bảng: `ShowroomBranches`, `SalesConsultants`, `VehicleUnits` (`Unique Index (OrgId, Vin)`), `DemoVehicles`, `RegistrationFeeRules`, `AccessoryPackages`, `PromotionCampaigns`, `BankPartners`, `LoanPackages`, `ReasonCodes`.
   - Thêm bảng giao dịch: `Quotations`, `QuotationItems`, `DiscountApprovalRequests`, `PaymentReceipts`, `LoanApplications`, `PdiChecklists`, `DealAccessoryItems`, `DealVinHistories`, `LeadActivities`.
   - Mở rộng `Deal`: thêm `BranchId`, `ConsultantId`, `VehicleUnitId`, `QuotationId`, `ContractNo`, `ContractSignedAt`, `EinvoiceCode`, `EinvoiceStatus`, `XmlContent`, `CancelReasonCode`, `CancelNote`, `ApprovedDiscountBy`, `PdiStatus`.
2. **Backend Endpoints Wave 2:**
   - CRUD + Export `.xlsx`/`.pdf` cho toàn bộ 12 nhóm Master `/api/v1/masters/{branches|vehicles|consultants|demo-vehicles|tax-rules|accessories|promotions|banks|reason-codes|trade-ins}`.
   - `/api/v1/vehicles/available?modelId=...` (trả danh sách VIN sẵn sàng `InStock`).
   - `/api/v1/quotations` (`POST`, `POST /{id}/request-approval`, `POST /{id}/approve`, `POST /{id}/reject`, `POST /{id}/convert-to-deal`).
   - `/api/v1/deals/{id}/payments` (`POST` tạo phiếu thu/chi, `POST /{pid}/verify` bởi Kế toán) + `POST /api/v1/deals/{id}/swap-vin` + `POST /api/v1/deals/{id}/pdi` + `POST /api/v1/deals/{id}/loan`.
   - Siết chặt **Guard `DealActionAsync`:** Chặn `Deposited` nếu `VerifiedPayments <= 0`; chặn `Delivered` nếu thiếu `VIN Allocated` hoặc `PDI != Passed` hoặc `Remaining > 0` (trừ khi có duyệt công nợ) hoặc chưa có HĐĐT.
3. **React SPA Wave 2:**
   - Nâng cấp `Layout` sang **Sidebar phân nhóm + Thanh Header cố định chứa `Xuất Excel (.xlsx)`, `In / Tải PDF`, `XML TT78 / Hilo`**, tối ưu `1440×900` không tràn ngang (`scrollWidth <= clientWidth`).
   - Xây dựng trọn bộ 12 trang Master Data + Lịch Lái thử Calendar (`/test-drives`) + Quầy Thu ngân & Phiếu thu VietQR (`/payments`) + Hàng đợi Duyệt Chiết khấu (`/approvals`) + Tab Hồ sơ Vay & PDI trên `DealDetail`.

### Wave 3 — BI Analytics, Hóa đơn Điện tử TT78, Fleet Outbox & Tự động hóa (Tuần 6–8)

1. **DB Schema Delta Wave 3:**
   - Thêm các bảng: `TradeInAppraisals`, `IntegrationOutboxes`, `AuditLogs`, `FollowUpTasks`, `AdSpendLogs`.
2. **Tích hợp Liên App & Hóa đơn Điện tử TT78 2.1.0:**
   - Endpoint `GET /api/v1/deals/{id}/einvoice.xml` & `POST /api/v1/deals/{id}/einvoice/issue` kết nối `QinvoiceLite` (XML TT78 2.1.0 đủ `<TgTTTBChu>`, `<NMua>`, thông tin VIN/Số khung/Số máy, ký `XAdES-BES`, đẩy Hilo UAT) + Modal kiểm định XML 12 tiêu chí ngay trên trang chủ & từng Deal.
   - Webhook `POST /api/v1/webhooks/minipay` đối soát tự động tiền cọc VietQR.
   - Background Hosted Services: `LeadSlaMonitorWorker` (15p/30p), `VinReservationExpiryWorker` (48h tự nhả kho), `IntegrationOutboxWorker` (retry 5 lần sang `QinvoiceLite`, `MiniDMS`, `MiniInsurance`, `MiniStamp`, `MiniLoyalty`, `MiniNotify`).
3. **Hệ thống 10 Báo cáo BI & Cổng Kiểm định Live:**
   - Endpoint `GET /api/v1/reports/{funnel-velocity|deal-margin|sales-leaderboard|source-roi|inventory-aging|ar-bank|testdrive-utilization|lost-pareto|tax-ledger|fleet-sync}` + xuất `.xlsx`/`.pdf` theo bộ lọc.
   - Trang `/reports` với 10 tab BI, biểu đồ nhẹ + Drill-down 1-click.
   - Cổng kiểm định bắt buộc trước bàn giao: xóa `wwwroot/assets/index-*` cũ → `npm run build` → `dotnet build -c Release -p:LangVersion=12.0` → `dotnet test` → deploy Render → verify HTTP binary `PK` / `%PDF-` / `<HDon` + Headless Chrome `1440×900` sạch `0 console error`.
