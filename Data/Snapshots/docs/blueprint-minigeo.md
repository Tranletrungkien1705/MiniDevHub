# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ ENTERPRISE — MINIGEO (VN 2025–2026)

> **Ứng dụng:** `MiniGeo`  
> **Miền nghiệp vụ:** Địa giới Hành chính Việt Nam 2025 (2 cấp), Hành lang Logistics, Cửa khẩu & Cảng biển, Ma trận Lead-Time & Phân vùng Giá cước (Freight Rate Zones)  
> **Chuẩn tham chiếu (Benchmark):** SAP Transportation Management (TM) / SAP MDG, Odoo Fleet & Delivery Zones, KiotViet / Sapo Multi-Carrier Zone Engine, MISA meInvoice TT78 Address Compliance, Viettel Post / GHN Zone-SLA Routing 2026  
> **Kiến trúc mục tiêu:** 100% Pure React SPA (`clientapp/`) + .NET 8 Web API + PostgreSQL (schema `minigeo`) / SQLite Dev + Redis Cache + `PdfSharpCore` + `ClosedXML`  
> **Điểm Trưởng thành Nghiệp vụ Hiện tại:** **3.2 / 10.0** *(Từ điển tra cứu tĩnh — chưa đạt chuẩn hệ thống lõi Địa lý & Vận tải Doanh nghiệp)*

---

## MỤC LỤC NHANH
1. [Section 1: Hiện trạng thực tế & Chẩn đoán Brutal](#section-1-hiện-trạng-thực-tế--chẩn-đoán-brutal)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Tự động hóa & Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API, React SPA — Wave 1/2/3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--2--3)

---

## Section 1: Hiện trạng thực tế & Chẩn đoán Brutal

### 1.1 Kiểm kê chính xác Codebase thực tế

Qua kiểm tra trực tiếp toàn bộ mã nguồn `MiniGeo`, cấu trúc hiện tại có quy mô rất mỏng và hoàn toàn ở trạng thái **chỉ đọc (Read-Only Reference Catalog)**:

| Thành phần | Số lượng thực tế | Chi tiết chính xác theo mã nguồn đã đọc |
|---|---:|---|
| **Thực thể (Entities)** | **3** | `Models/Entities.cs` & `Data/AppDbContext.cs`:<br>1. `Province` (12 trường dữ liệu + 2 navigation)<br>2. `Ward` (9 trường + FK `ProvinceId`)<br>3. `OldProvince` (4 trường + FK `NewProvinceId`) |
| **Dữ liệu Seed** | **137 bản ghi** | `Data/Seeder.cs`:<br>- **34** `Province` (6 TP Trung ương + 28 Tỉnh theo sáp nhập 2025)<br>- **63** `OldProvince` (trường `OldCode` hiện bị để rỗng `""`)<br>- **40** `Ward` gồm 18 phường/xã/đặc khu mẫu (`W`) + **22 nút logistics bị nhồi vào bảng `Wards`** (`HubWards`: 7 cửa khẩu, 4 cảng biển, 8 kho trung chuyển, 3 phường) |
| **API Endpoints (JSON/Export)** | **17** | - `Program.cs` (**5**): `GET /healthz`, `GET /api/provinces`, `GET /api/province/{code}`, `GET /api/search`, `GET /api/convert`<br>- `Controllers/ApiV1Controller.cs` (**10**): `GET /api/v1/dashboard` (Redis 30s), `GET /api/v1/provinces`, `GET /api/v1/provinces/{code}`, `GET /api/v1/provinces/{code}/boundary`, `GET /api/v1/hierarchy`, `GET /api/v1/autocomplete`, `GET /api/v1/distance`, `GET/POST /api/v1/lookup`, `GET /api/v1/search`, `GET /api/v1/convert`<br>- `Controllers/ExportController.cs` (**2**): `GET /api/v1/export/geo.xlsx`, `GET /api/v1/export/geo.pdf` |
| **Màn hình React SPA** | **6 routes** | `clientapp/src/App.jsx`:<br>1. `/` (`Dashboard`) — 4 KPI, 2 SVG chart, bảng top 10 tỉnh<br>2. `/provinces` (`Provinces`) — lọc vùng/tên, bảng 34 tỉnh<br>3. `/hierarchy` (`Hierarchy`) — nhóm theo Bắc/Trung/Nam<br>4. `/search` (`Search`) — Autocomplete, Lookup địa chỉ, Search table<br>5. `/convert` (`Convert`) — chuyển tỉnh cũ → tỉnh mới<br>6. `/distance` (`Distance`) — tính Haversine giữa 2 mã tỉnh<br>*(Kèm 1 `ProvinceDrawer` + `BoundaryPreview` và `CommandPalette` `Ctrl+K`)* |
| **Tàn dư Razor Legacy** | **4 views + 4 controllers** | `Controllers/Controllers.cs` (`HomeController`, `LegacyController`, `ProvinceController`, `MapController`) và `Views/**/*.cshtml` (`Home/Index.cshtml`, `Map/Index.cshtml`, `Province/Index.cshtml`, `Province/Detail.cshtml`, `Shared/_Layout.cshtml`), vẫn được đăng ký qua `AddControllersWithViews()` + `MapControllerRoute` và `Razor.RuntimeCompilation` trong `MiniGeo.csproj`. |

### 1.2 Bảng chấm điểm Trưởng thành Nghiệp vụ (Business Maturity Scorecard)

| Trụ cột nghiệp vụ | Điểm (/10) | Đánh giá thực tế |
|---|---:|---|
| 1. Mô hình Địa giới 2 cấp VN 2025 & Dữ liệu gốc | **5.0** | Đủ 34 tỉnh & 63 tỉnh cũ, nhưng `OldCode` rỗng, mới có ~40 dòng phường/xã (so với ~3.321 ĐVHC cấp xã thực tế), thiếu cấp quận/huyện cũ độc lập và polygon GeoJSON là hình lục giác giả (`BuildBoundaryGeoJson`). |
| 2. Hành lang Logistics & Hạ tầng (Cửa khẩu/Cảng/Hub) | **1.0** | Không có bảng riêng; 7 cửa khẩu + 4 cảng + 8 kho bị nhồi sai bản chất vào bảng `Wards`. Không có tuyến đường, đèo dốc, phà, giới hạn tải trọng, cấm tải giờ cao điểm. |
| 3. Ma trận Lead-Time & SLA Vận chuyển | **1.0** | Dùng duy nhất 1 phép toán thô: `Haversine * 1.18 / 62 km/h`. Không có cut-off time, thời gian thông quan biên giới, tuyến biển/hàng không, lịch lễ/bão lũ. |
| 4. Phân vùng Giá cước (Freight Rate Zones) & Phụ phí | **0.0** | Không tồn tại 1 dòng code hay entity nào cho Zone cước, bậc trọng lượng, hệ số thể tích (DIM), phụ phí nhiên liệu (BAF), vùng sâu/hải đảo (ODA), COD. |
| 5. CRUD Master Data & Quản trị Vòng đời | **0.5** | 0 endpoint `POST/PUT/DELETE`, 0 modal Thêm/Sửa/Xóa, 0 phân trang 15/25/50 trên UI, 0 versioning ngày hiệu lực. |
| 6. Máy trạng thái & Luồng Phê duyệt / Ngoại lệ | **0.0** | Không có Maker-Checker, không có hàng đợi xử lý địa chỉ mơ hồ (Exception Queue), không có luồng cảnh báo tắc biên/thu hồi biểu cước. |
| 7. Báo cáo Quản trị, Doanh thu & BI Drill-down | **2.0** | Chỉ có xuất 1 file Excel 3 sheet tĩnh và 1 file PDF tổng hợp danh mục (cắt tối đa `.Take(80)` phường/xã), chưa có báo cáo SLA, Margin Zone, Thông quan hay Chất lượng dữ liệu. |
| 8. Tích hợp Liên ứng dụng, RBAC & Kiến trúc SPA | **3.5** | Có Redis cache 30s + Swagger + OpenSearch/CorrelationId trong `FleetObs.cs`, nhưng chưa xác thực RBAC/`MiniSSO`, chưa có Webhook đồng bộ, còn sót `.cshtml` Razor và dùng `QuestPDF` (rủi ro OOM trên Render 512MB). |
| **TỔNG ĐIỂM TRƯỞNG THÀNH NGHIỆP VỤ** | **3.2 / 10** | **Chỉ là danh mục tra cứu tĩnh — chưa thể vận hành sản xuất cho hệ sinh thái Logistics / ERP / E-Invoice.** |

### 1.3 Chẩn đoán Brutal: Tại sao logic hiện tại quá mỏng & không dùng được ở Enterprise?

1. **Ngộ nhận cấu trúc dữ liệu (Entity Pollution)**: Trong `Data/Seeder.cs`, 7 cửa khẩu (`20CK01` Hữu Nghị, `20CK02` Tân Thanh, `22CK01` Móng Cái, `10CK01` Lào Cai, `72CK01` Mộc Bài, `45CK01` Lao Bảo, `89CK01` Tịnh Biên), 4 cảng biển (`31CB01`, `79CB01`, `48CB01`, `56CB01`) và 8 kho trung chuyển bị chèn thẳng vào bảng `Wards`. Hậu quả: KPI "Phường / Xã / Đặc khu" ở Dashboard bị đếm sai, không thể lưu các thuộc tính đặc thù của cửa khẩu (mã hải quan VNACCS, công suất container/ngày, ổ cắm lạnh reefer, tình trạng ùn tắc, giờ đóng/mở cửa khẩu) hay kho hub (sức chứa bưu kiện/ngày, cut-off outbound).
2. **Thuật toán khoảng cách & thời gian "đồ chơi"**: `GeoService.DistanceAsync` (`Services/GeoService.cs:220`) nhân cố định `km * 1.18` và chia `62.0 km/h`. Thực tế tại Việt Nam:
   - Hà Nội (`01`) → Điện Biên (`11`) đường chim bay ~300 km nhưng đường bộ qua đèo Pha Đin dài ~450 km và mất **10–12 giờ**, không phải `5.7 giờ`.
   - TP.HCM (`79`) → Đặc khu Côn Đảo (`79`) hoặc An Giang (`89`) → Phú Quốc đòi hỏi chặng **tàu phà/biển/bay** với cut-off thời tiết; công thức đường bộ `Haversine * 1.18 / 62` hoàn toàn vô nghĩa.
   - Tuyến cửa khẩu Hữu Nghị/Tân Thanh mùa nông sản hoặc cao điểm nhập khẩu Trung Quốc có thời gian chờ thông quan (`dwell time`) từ **18–72 giờ**, quan trọng hơn cả thời gian xe chạy.
3. **Bộ chuẩn hóa địa chỉ dễ lỗi và nghẽn hiệu năng**: `LookupAddressAsync` (`Services/GeoService.cs:254-256`) tải **toàn bộ 3 bảng** (`Provinces`, `OldProvinces`, `Wards`) lên RAM ở mỗi lần gọi API (`ToListAsync()`). Thuật toán dùng `string.Contains` phân biệt dấu tiếng Việt lỏng lẻo — khi nhập không dấu (`"phuong sai gon, quan 1"`), sai chính tả, hoặc gặp tên xã trùng nhau giữa các tỉnh sau sáp nhập 2025 (ví dụ nhiều tỉnh đều có `"Phường Tân Thành"`), hệ thống trả bừa bản ghi đầu tiên mà không có điểm tin cậy (Confidence Score) hay hàng đợi xử lý ngoại lệ.
4. **Hành lang, Bảng giá cước & Phụ phí hoàn toàn bằng 0**: Một doanh nghiệp 3PL / Dropship / Thương mại không thể dựa vào `MiniGeo` để trả lời câu hỏi tối thiểu: *"Từ Kho Thâm Quyến qua Cửa khẩu Hữu Nghị về Phường Thủ Đức (TP.HCM), gói 18 kg cồng kềnh `60×40×40 cm`, đi tuyến Nhanh, cước bao nhiêu tiền, phụ phí vùng/xăng dầu/thông quan là bao nhiêu, và cam kết giao ngày nào?"*
5. **Thiếu 100% quy trình Kiểm soát Thay đổi & Hủy/Hoàn tác**: Giá cước, vùng ODA (vùng sâu/hải đảo), trạng thái cửa khẩu hoặc bảng ánh xạ địa giới sau sáp nhập thay đổi liên tục. Việc không có `Draft → Review → Approved → Active → Superseded/Void` khiến bất kỳ thao tác sửa dữ liệu trực tiếp nào cũng có nguy cơ làm lệch giá đơn hàng, sai địa chỉ hóa đơn điện tử TT78 đang phát hành.
6. **Chưa sạch 100% React SPA & tối ưu hạ tầng Render 512MB**: Vẫn còn `Views/**/*.cshtml`, `Controllers/Controllers.cs`, `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniGeo.csproj`, các lớp CSS tiền tố cũ trong `clientapp/src/`, và dùng `QuestPDF` (nạp native SkiaSharp) cùng `Dockerfile` chưa có giới hạn `DOTNET_GCHeapHardLimit` chống OOM khi in PDF liên tiếp.

---

## Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái

Để đạt chuẩn Enterprise SaaS Việt Nam 2026, `MiniGeo` được nâng cấp từ từ điển tĩnh thành **Geo & Logistics Network Control Tower** vận hành **6 luồng nghiệp vụ khép kín (End-to-End)**:

1. **Luồng 1 — Quản trị Thay đổi Địa giới & Ánh xạ Lịch sử (Admin Boundary & 2025 Merge Governance)**
2. **Luồng 2 — Chuẩn hóa Địa chỉ Đa tầng & Xử lý Ngoại lệ (Address Resolution & Exception Queue)**
3. **Luồng 3 — Điều phối Cửa khẩu, Cảng biển & Cảnh báo Tắc nghẽn (Border Gate & Port Operations)**
4. **Luồng 4 — Định tuyến Hành lang & Tính Lead-Time SLA Động (Corridor Routing & Dynamic SLA)**
5. **Luồng 5 — Quản trị Phân vùng Giá cước, Phê duyệt & Mô phỏng Margin (Freight Rate Zone & Pricing Governance)**
6. **Luồng 6 — Báo giá Hợp nhất (Unified Quote API), Đồng bộ Webhook Liên ứng dụng & Rollback Sự cố**

### 2.1 Sơ đồ Luồng Nghiệp vụ Tổng thể & Xử lý Ngoại lệ (Mermaid Flowchart)

```mermaid
flowchart TD
    A["App vệ tinh / Người dùng gửi yêu cầu: Địa chỉ + Trọng lượng + Dịch vụ"] --> B["Chuẩn hóa Địa chỉ Đa tầng: Bỏ dấu + Tỉnh cũ 63->34 + Quận/Xã"]
    B --> C{"Điểm tin cậy >= 0.90?"}
    C -- "Có (Chuẩn 2 cấp VN 2025)" --> D["Xác định ĐVHC, Mã CQT TT78, Tier Đô thị / Đảo / Cấm tải"]
    C -- "Từ 0.60 đến 0.89 hoặc Trùng xã tách" --> E["Đưa vào Hàng đợi Ngoại lệ Địa chỉ (AddressExceptionQueue)"]
    C -- "Dưới 0.60 (Không nhận diện)" --> E
    E --> F["Geo Steward đối soát & chọn Phường/Xã chuẩn"]
    F --> G{"Đã gặp chuỗi sai >= 3 lần?"}
    G -- "Có" --> H["Sinh AddressAliasRule tự động học"]
    G -- "Không" --> D
    H --> D

    D --> I["Tìm Hành lang Vận tải & Hub Phục vụ (Corridor Graph)"]
    I --> J{"Tuyến qua Cửa khẩu / Cảng / Đảo?"}
    J -- "Có" --> K{"Trạng thái Cửa khẩu / Thời tiết?"}
    J -- "Nội địa thuần" --> L["Kiểm tra Lịch Cấm tải & Sự kiện Bão/Sạt lở"]
    K -- "NormalOpen / PeakQueue" --> L
    K -- "Congested > 24h hoặc Closed" --> M["Kích hoạt Auto-Reroute sang AlternativeCorridor + Cộng Buffer SLA"]
    M --> L

    L --> N["Tính Lead-Time Động: BaseHours x ĐèoDốc + Thông quan + CutOff"]
    N --> O["Tra FreightRateZone & Biểu cước Active (ValidFrom..ValidTo)"]
    O --> P{"Biểu cước hợp lệ & Margin >= Ngưỡng?"}
    P -- "Hợp lệ" --> Q["Tính Tổng cước: Base + ExtraKg/DIM + BAF + ODA + BOT + Cửa khẩu"]
    P -- "Thiếu biểu cước hoặc Lỗi Margin" --> R["Chặn báo giá & Cảnh báo Pricing Analyst"]
    Q --> S["Trả kết quả Unified Quote + Lưu Snapshot Audit + Phát SLA Escalation nếu trễ"]

    subgraph GOV["Quản trị Master & Hủy/Hoàn tác (Maker-Checker)"]
        T1["Đề xuất Địa giới / Biểu cước mới (Draft)"] --> T2["Kiểm tra Tác động & Gap/Overlap (PendingReview)"]
        T2 --> T3{"Finance / Network Approver duyệt?"}
        T3 -- "Từ chối" --> T4["Trả về Rejected kèm lý do"]
        T3 -- "Duyệt" --> T5["Scheduled / Active + Bắn Webhook sang DropshipOpsVN, QinvoiceLite, MiniTMS"]
        T5 --> T6{"Phát hiện sai lệch sau phát hành?"}
        T6 -- "Có" --> T7["Void / Rollback về Version Active liền trước + Bắn Webhook bù trừ"]
    end
```

### 2.2 Đặc tả chi tiết 4 Máy trạng thái (State Machines) bắt buộc

#### A. Máy trạng thái Đề xuất Thay đổi Địa giới & Ánh xạ (`GeoChangeRequest`)
- **Trạng thái**: `Draft` → `ImpactChecked` → `PendingApproval` → `ApprovedScheduled` → `Active` → `Superseded` / `Reverted` (nhánh từ chối: `Rejected`).
- **Quy tắc chuyển trạng thái**:
  - `Draft → ImpactChecked`: Hệ thống tự quét xem có bao nhiêu Phường/Xã, Cửa khẩu, Kho Hub, Bảng giá cước và Mã CQT phụ thuộc vào đơn vị sắp đổi tên/gộp mã.
  - `ImpactChecked → PendingApproval`: Bắt buộc đính kèm số hiệu văn bản pháp lý (VD: Nghị quyết UBTVQH / Quyết định CQT) và ngày hiệu lực `EffectiveFrom`.
  - `PendingApproval → ApprovedScheduled`: Người duyệt (`GeoMasterSteward` cấp trưởng hoặc `GeoSystemAdmin`) **không được trùng** người tạo (`Maker != Checker`).
  - `ApprovedScheduled → Active`: Job tự động kích hoạt đúng `00:00` ngày `EffectiveFrom`, đánh dấu bản ghi cũ thành `Superseded` và phát Webhook `geo.mapping.activated`.
  - `Active → Reverted`: Khi phát hiện gán nhầm xã tách khiến app vệ tinh phát sinh lỗi hàng loạt trong cửa sổ 24h, Admin thực hiện Rollback có lý do bắt buộc.

#### B. Máy trạng thái Vận hành Cửa khẩu & Cảng biển (`BorderGateOperationalState`)
- **Trạng thái**: `NormalOpen` ↔ `PeakQueue` ↔ `Congested` ↔ `CustomsHold` ↔ `EmergencyClosed` → `Resuming`.
- **Quy tắc chuyển trạng thái & Tự động hóa**:
  - `NormalOpen → PeakQueue`: Khi số lượng xe chờ vượt **75%** công suất bãi/ngày (`MaxDailyContainers`) hoặc thời gian chờ > 6h.
  - `PeakQueue → Congested`: Khi lượng xe chờ vượt **100%** công suất hoặc thời gian thông quan thực tế vượt `AvgClearanceHours * 1.5`. Hệ thống **tự động cộng `CongestionDelayHours`** vào mọi truy vấn Lead-Time qua cửa khẩu này và gợi ý cửa khẩu dự phòng.
  - `CustomsHold / EmergencyClosed`: Kích hoạt tức thì khi có thông báo tạm dừng kiểm dịch, thiên tai, hoặc ngày lễ hai đầu biên giới. Toàn bộ tuyến phụ thuộc tự động chuyển qua `AlternativeCorridorId` nếu cho phép; nếu không, trả cảnh báo SLA `Critical` về `DropshipOpsVN` & `MiniTMS`.

#### C. Máy trạng thái Phiên bản Biểu cước (`FreightRateCard`)
- **Trạng thái**: `Draft` → `Simulated` → `PendingFinanceApproval` → `Approved` → `Active` → `Expired` / `Voided`.
- **Quy tắc bất biến (Immutability)**:
  - Biểu cước đã từng ở trạng thái `Active` và phát sinh lượt báo giá/đơn hàng **TUYỆT ĐỐI KHÔNG ĐƯỢC SỬA TRỰC TIẾP** (`Immutable`). Mọi điều chỉnh phải nhân bản (Clone) sang `VersionNo + 1` với `ValidFrom` mới.
  - Tại cùng 1 thời điểm, cặp `(RateZoneId, ServiceLevel, CarrierCode)` chỉ được phép có **tối đa 1 `FreightRateCard` ở trạng thái `Active`** (chống chồng lấn `ValidFrom..ValidTo`).
  - Chặn chuyển `Simulated → PendingFinanceApproval` nếu bảng bậc trọng lượng (`FreightRateTier`) bị hở khoảng (VD: `0–5kg`, nhảy cóc `6–10kg`) hoặc biên lợi nhuận mô phỏng `< 5%`.
  - `Active → Voided`: Chỉ `FinanceRateApprover` có quyền thu hồi khẩn cấp (`Void`) một biểu cước bị lỗi công thức và hệ thống tự động khôi phục (`Restore`) phiên bản hợp lệ liền kề trước đó.

#### D. Máy trạng thái Hàng đợi Ngoại lệ Địa chỉ (`AddressExceptionTicket`)
- **Trạng thái**: `Open` → `Assigned` → `Resolved` → `RulePromoted` / `Dismissed`.
- **Quy tắc SLA Escalation**:
  - Ticket tạo từ `QinvoiceLite` (liên quan xuất hóa đơn điện tử TT78) có độ ưu tiên `High`, **SLA xử lý tối đa 2 giờ**; quá 2 giờ tự escalate lên `GeoMasterSteward` trưởng.
  - Khi `Resolved` chuỗi địa chỉ sai/cũ giống nhau ≥ 3 lần cho cùng 1 `WardId` chuẩn, chuyển sang `RulePromoted` tạo bản ghi `AddressAliasRule` để các lần gọi `/api/v1/lookup` tiếp theo đạt `Confidence >= 0.95`.

### 2.3 Bảng xử lý các tình huống Ngoại lệ, Hủy/Đảo ngược & Tương tác Liên ứng dụng

| Tình huống Ngoại lệ thực tế tại VN | Cơ chế xử lý & Luồng Phục hồi trong `MiniGeo` | Handoff Liên ứng dụng |
|---|---|---|
| **1. Tách/nhập xã cũ thành nhiều xã mới (1-to-Many Split)** | Không đoán mò 1 kết quả. Trả về `isAmbiguous = true`, danh sách `candidates[]` kèm bản đồ Quận/Huyện cũ + gợi ý theo tọa độ/mã bưu chính; nếu gọi từ batch ERP thì đẩy vào `AddressExceptionQueue`. | `DropshipOpsVN`, `MiniWMS` giữ trạng thái đơn chờ xác nhận xã trước khi in vận đơn. |
| **2. Tắc biên Hữu Nghị / Tân Thanh mùa vải, sầu riêng hoặc kiểm dịch** | Chuyển cửa khẩu sang `Congested`/`CustomsHold`; API `/api/v1/routing/quote` tự động trả phương án chính (có kèm cảnh báo trễ `+36h..72h`) **và** phương án dự phòng (qua Móng Cái hoặc đường biển Cát Lái/Hải Phòng). | `DropshipOpsVN` tự cập nhật `ETA` trên màn hình Sourcing & Cảnh báo vốn giam hàng. |
| **3. Địa chỉ giao hàng nằm trong vùng Cấm tải giờ cao điểm (HN/HCM)** | Gắn cờ `TruckBanPolicy` (VD: cấm xe > 2.5 tấn 06:00–09:00 & 16:00–20:00) theo `Ward`. Tự động tính bù `CutOffRolloverHours` vào Lead-Time hoặc đề xuất chuyển tải sang xe van < 500kg (kèm phụ phí sang tải). | `MiniTMS`, `MiniDMS` dùng để xếp lịch điều xe và tránh phạt nguội giao thông. |
| **4. Duyệt nhầm biểu cước âm biên lợi nhuận (Pricing Error)** | Cấm xóa vật lý. Thực hiện `POST /api/v1/rate-cards/{id}/void` với lý do kiểm toán; tự động kích hoạt lại `VersionNo - 1` và phát Webhook điều chỉnh để các app đối soát lại các báo giá trong khung giờ lỗi. | `DropshipOpsVN`, `MiniTMS`, `MiniSales` nhận cảnh báo kiểm tra đơn nháp. |
| **5. Địa chỉ hải đảo / vùng sâu thời tiết xấu (Phú Quốc, Côn Đảo, Lý Sơn, Vân Đồn)** | Bắt buộc tính hành trình đa phương thức (Đường bộ đến Cảng tàu/phà + Chặng biển) + `OdaSurchargeVnd` + `IslandWeatherBufferHours` (24–48h) thay vì chia 62 km/h. | `DropshipOpsVN` hiển thị rõ cảnh báo phụ phí hải đảo tránh lỗ COD/hoàn hàng. |

---

## Section 3: Hệ thống Màn hình Master Data bắt buộc

> **Nguyên tắc bắt buộc 100% Pure React SPA**:  
> - Tuyệt đối **không dùng `.html` tĩnh, `.cshtml` Razor hay `<iframe>`**.  
> - Mọi màn hình Master dùng component chuẩn hóa `<EnterpriseMasterGrid />` đặt rõ trong **Sidebar trái theo 4 nhóm nghiệp vụ** (có ô lọc nhanh), bắt buộc có đủ:  
>   1. **CRUD thật xuống PostgreSQL/SQLite** (Modal/Drawer Thêm, Sửa, Ngừng hiệu lực/Xóa mềm, Validate 2 tầng Client+Server, Toast kết quả).  
>   2. **Tìm kiếm + Bộ lọc đa tiêu chí + Phân trang bắt buộc `15 / 25 / 50` dòng/trang** (`Trang X / Y · Tổng N bản ghi`).  
>   3. **Nút `Xuất Excel (.xlsx)` và `In / Tải PDF` ngay trên toolbar màn hình đó** (ngoài 2 nút cố định trên Header trang chủ).

### Danh mục 11 Màn hình Master Data chuẩn 1:1

| # | Tên Màn hình Master & Route React | Bảng DB & Khóa ngoại (FK) | Cột nghiệp vụ bắt buộc 1:1 (Không dùng stub 3-4 cột) | Quy tắc CRUD, Trạng thái & Phân trang |
|---|---|---|---|---|
| **M1** | **Tỉnh / Thành phố TW (2025)**<br>`/master/provinces` *(Nâng cấp)* | `Provinces`<br>FK: `DefaultHubId -> LogisticsHubs` | `Mã tỉnh (GSO)` · `Tên Tỉnh/TP` · `Phân loại (Tỉnh/TP TW)` · `Vùng miền (Bắc/Trung/Nam)` · `Trung tâm HC` · `Mã CQT Quản lý (TT78)` · `Nhóm Vùng cước mặc định` · `Hub mặc định` · `Diện tích (km²)` · `Dân số` · `Tọa độ (Lat/Lng)` · `Sáp nhập từ (63 tỉnh)` · `Ngày hiệu lực` · `Trạng thái` | Sửa/Cập nhật GeoJSON ranh giới thực, Hub mặc định, Mã CQT; Khóa xóa cứng nếu còn Ward/Corridor; Phân trang 15/25/50; Excel/PDF. |
| **M2** | **Phường / Xã / Đặc khu (2 cấp)**<br>`/master/wards` *(Nâng cấp & Tách sạch Hub)* | `Wards`<br>FK: `ProvinceId -> Provinces`, `AssignedHubId -> LogisticsHubs` | `Mã ĐVHC` · `Tên Phường/Xã/Đặc khu` · `Phân loại (Phường/Xã/Đặc khu)` · `Tỉnh/TP trực thuộc` · `Quận/Huyện cũ (trước 2025)` · `Xã/Phường cũ sáp nhập` · `Mã Bưu chính (6 số)` · `Phân hạng Địa hình (Đô thị/Ngoại thành/Nông thôn/Miền núi/Hải đảo)` · `Cờ Vùng sâu/ODA` · `Khung giờ Cấm tải` · `Hub phục vụ` · `Tọa độ` · `Trạng thái` | Phục vụ đầy đủ ~3.321 ĐVHC cấp xã (Server-side Pagination 15/25/50 bắt buộc); Nhập/Xuất Excel hàng loạt; Tạo Change Request khi tách/gộp. |
| **M3** | **Ánh xạ Địa giới Cũ → Mới (2025)**<br>`/master/legacy-mappings` *(Nâng cấp từ `OldProvince`)* | `LegacyAdminMappings`<br>FK: `NewProvinceId -> Provinces`, `NewWardId -> Wards` | `Cấp cũ (Tỉnh cũ / Huyện cũ / Xã cũ)` · `Mã cũ (GSO 63 tỉnh / 705 huyện)` · `Tên ĐVHC cũ` · `Tên Tỉnh cũ cha` · `Tỉnh/TP mới` · `Phường/Xã mới` · `Loại biến đổi (Giữ nguyên / Nhập nguyên / Chia tách 1-N)` · `Tỷ lệ phân bổ / Cờ Mơ hồ` · `Số Nghị quyết UBTVQH` · `Ngày hiệu lực` · `Trạng thái duyệt` | Điền đủ `OldCode` cho 63 tỉnh cũ + ~705 huyện cũ; Kiểm tra trùng/vòng lặp; Phê duyệt Maker-Checker; Phân trang 15/25/50; Excel/PDF. |
| **M4** | **Cửa khẩu, Cảng biển & ICD**<br>`/master/border-gates` *(MỚI — tách khỏi `Wards`)* | `BorderGatePorts`<br>FK: `ProvinceId -> Provinces`, `WardId -> Wards`, `AlternativeGateId -> BorderGatePorts` | `Mã Cửa khẩu (UN/LOCODE)` · `Mã Chi cục HQ (VNACCS)` · `Tên Cửa khẩu / Cảng` · `Loại hình (Biên giới bộ / Cảng biển / Hàng không / ICD)` · `Quốc gia đối diện (CN/LA/KH/INTL)` · `Tỉnh/TP & Xã` · `Giờ mở cửa & Cut-off` · `Công suất xe/cont/ngày` · `Số ổ cắm lạnh (Reefer)` · `Năng lực Kiểm dịch` · `Thời gian thông quan TB (giờ)` · `Phụ phí cửa khẩu (VNĐ)` · `Cửa khẩu dự phòng` · `Trạng thái vận hành` | CRUD đầy đủ; Nút chuyển nhanh trạng thái `NormalOpen / PeakQueue / Congested / CustomsHold / Closed` kèm log; Phân trang 15/25/50; Excel/PDF. |
| **M5** | **Kho Trung chuyển & Hub Logistics**<br>`/master/hubs` *(MỚI — tách khỏi `Wards`)* | `LogisticsHubs`<br>FK: `ProvinceId -> Provinces`, `WardId -> Wards`, `ParentHubId -> LogisticsHubs` | `Mã Hub` · `Tên Kho / Hub` · `Cấp Hub (MegaHub / SortCenter / ProvincialDC / Station)` · `Tỉnh/TP & Phường/Xã` · `Hub cha` · `Tọa độ (Lat/Lng)` · `Bán kính phục vụ (km)` · `Công suất bưu kiện/ngày` · `Số cửa Dock/Cross-dock` · `Kho lạnh (Có/Không)` · `Giờ Cut-off xuất tuyến` · `Trạng thái hoạt động` | CRUD + Kiểm tra quá tải công suất; Xem vùng phủ sóng các Ward gán vào Hub; Phân trang 15/25/50; Excel/PDF. |
| **M6** | **Hành lang Vận tải & Tuyến đường**<br>`/master/corridors` *(MỚI)* | `LogisticsCorridors`<br>FK: `OriginProvinceId`, `DestProvinceId`, `PrimaryBorderGateId`, `AlternativeCorridorId` | `Mã Hành lang` · `Tên Hành lang (VD: Hữu Nghị–HN, Bắc–Nam CT01)` · `Nhóm tuyến (Xuyên biên / Trục Bắc-Nam / Đông-Tây / Thủy ĐBSCL / Biển-Đảo)` · `Điểm đầu → Điểm cuối` · `Phương thức (Bộ/Cao tốc/Biển/Sắt/Bay/Đa phương thức)` · `Cự ly đường bộ thực (km)` · `Hệ số đèo dốc` · `Qua phà/tàu (Có/Không)` · `Thời gian Chuẩn (giờ)` · `Thời gian Nhanh (giờ)` · `Phí BOT ước tính (VNĐ)` · `Tải trọng tối đa (Tấn)` · `Tuyến dự phòng` · `Trạng thái` | CRUD + Sub-table cấu hình các chặng trung gian (`CorridorSegments`); Validate tránh lặp vòng tuyến dự phòng; Phân trang 15/25/50; Excel/PDF. |
| **M7** | **Phân vùng Giá cước (Freight Zones)**<br>`/master/rate-zones` *(MỚI)* | `FreightRateZones`<br>FK: `OriginRegion`, `DestProvinceId` (nullable) | `Mã Vùng cước (Z1..Z6)` · `Tên Vùng cước` · `Phạm vi (Nội địa / Xuyên biên CN / LA-KH)` · `Miền xuất phát` · `Phân hạng Đích (Nội tỉnh/Cận vùng/Liên miền/Hải đảo)` · `Hệ số quy đổi thể tích (DIM 5000/6000)` · `Áp dụng phụ phí ODA (Có/Không)` · `Số tỉnh/xã phủ` · `Trạng thái` | CRUD + Ma trận gán Tỉnh/Xã vào Zone (`ZoneAssignment`); Validate mỗi cặp Origin-Dest thuộc duy nhất 1 Zone trong 1 loại dịch vụ; Excel/PDF. |
| **M8** | **Biểu cước & Nấc Trọng lượng**<br>`/master/rate-cards` *(MỚI)* | `FreightRateCards` & `FreightRateTiers`<br>FK: `RateZoneId -> FreightRateZones` | `Mã Biểu cước` · `Phiên bản (v1, v2...)` · `Vùng cước` · `Gói dịch vụ (Nhanh/Chuẩn/Tiết kiệm/FTL/Lạnh)` · `Đơn vị vận tải (Nội bộ/Đối tác)` · `Nấc KG (Từ..Đến)` · `Cước cơ bản (VNĐ)` · `Cước vượt kg (VNĐ/kg)` · `Phụ phí nhiên liệu BAF (%)` · `Phụ phí ODA (VNĐ)` · `Phí thu hộ COD (%)` · `Cước tối thiểu` · `Hiệu lực Từ–Đến` · `Trạng thái duyệt` | CRUD ở trạng thái `Draft`; Kiểm tra không hở/trùng nấc KG; Clone phiên bản; Nút `Trình duyệt / Phê duyệt / Void`; Phân trang 15/25/50; Excel/PDF. |
| **M9** | **Ma trận Lead-Time & Cut-Off SLA**<br>`/master/lead-times` *(MỚI)* | `LeadTimeMatrices`<br>FK: `OriginProvinceId`, `DestProvinceId`, `CorridorId -> LogisticsCorridors` | `Tỉnh/Hub Xuất phát` · `Tỉnh/Hub Đích` · `Gói dịch vụ` · `Hành lang chính` · `Giờ Cut-off (VD: 16:30)` · `Min (giờ)` · `Max (giờ)` · `Cam kết giao (D+N ngày)` · `Giao cuối tuần (T7/CN)` · `Buffer thời tiết/đảo (giờ)` · `Mức phạt trễ SLA (%)` · `Hiệu lực` | CRUD + Công cụ sinh nhanh ma trận 34×34 từ Hành lang chuẩn; Lọc 2 chiều Origin/Dest; Phân trang 15/25/50; Excel/PDF. |
| **M10** | **Biến động Giao thông, Cấm tải & Lịch Lễ**<br>`/master/disruptions` *(MỚI)* | `GeoDisruptionEvents`<br>FK: `TargetType` + `TargetId` | `Mã Sự kiện` · `Loại (Tắc biên / Bão lũ / Cấm tải đô thị / Đổi phí BOT / Nghỉ Tết)` · `Đối tượng áp dụng (Tỉnh/Xã/Cửa khẩu/Hành lang)` · `Mức độ (Low..Critical)` · `Khung giờ cấm` · `Cộng thêm giờ trễ` · `Phụ phí phát sinh (VNĐ)` · `Bắt đầu → Kết thúc dự kiến` · `Trạng thái` | CRUD + Kích hoạt nhanh / Kết thúc sớm sự kiện; Tự động đồng bộ vào Quote & SLA Engine; Phân trang 15/25/50; Excel/PDF. |
| **M11** | **Hàng đợi Ngoại lệ Địa chỉ & Alias**<br>`/master/address-exceptions` *(MỚI)* | `AddressExceptionTickets` & `AddressAliasRules`<br>FK: `ResolvedWardId -> Wards` | `Mã Ticket` · `App nguồn (DropshipOpsVN/QinvoiceLite/...)` · `Chuỗi địa chỉ gốc (đã mask PII)` · `Tỉnh/Xã đoán tự động` · `Độ tin cậy (%)` · `Nguyên nhân lỗi` · `Hạn SLA` · `ĐVHC chuẩn được gán` · `Người xử lý` · `Cờ tạo Alias tự động` · `Trạng thái` | Giao diện 2 tab (Ticket Ngoại lệ + Từ điển Alias Rules); Chọn nhanh ĐVHC chuẩn + 1-click "Gán & Tạo Alias"; Phân trang 15/25/50; Excel/PDF. |

---

## Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI

Tất cả báo cáo đều render thuần React (SVG Chart + KPI Cards + Bảng Drill-down phân trang `15/25/50`), cho phép lọc đa chiều và xuất thẳng **Excel (`.xlsx` nhiều sheet có công thức)** và **PDF tiếng Việt (`PdfSharpCore`, font `DejaVu Sans`)**:

### 4.1 Danh mục 7 Báo cáo BI & Quản trị Bắt buộc

| # | Tên Báo cáo & Route | Đối tượng sử dụng | Biểu đồ & Drill-down |
|---|---|---|---|
| **R1** | **Hiệu suất Hành lang & Vi phạm Lead-Time SLA**<br>`/reports/sla` | `NetworkOpsManager`, Ban Giám đốc | Bar Chart *Kế hoạch vs Thực tế (giờ)* theo 10 hành lang chính; Ma trận nhiệt 34×34 Tỉnh đi–Tỉnh đến; Drill-down xuống từng chặng trễ & lý do (`Cửa khẩu`, `Đèo dốc`, `Cấm tải`). |
| **R2** | **Thông quan Cửa khẩu & Cảnh báo Tắc nghẽn**<br>`/reports/border-gates` | `NetworkOpsManager`, Điều phối XNK (`DropshipOpsVN`) | Stacked Bar *Xe chờ vs Xe thông quan/ngày* tại 7 cửa khẩu & 4 cảng; Line Chart xu hướng Dwell Time 30 ngày; Bảng cảnh báo rủi ro lưu công/lưu bãi (`Demurrage/Detention`). |
| **R3** | **Doanh thu Dự phóng, Giá vốn Vùng cước & Rò rỉ ODA**<br>`/reports/zone-margin` | `FreightPricingAnalyst`, `FinanceRateApprover` | Donut *Tỷ trọng doanh thu theo Zone 1..6*; Waterfall *Cấu thành giá cước (Base + BAF + BOT + ODA vs Giá vốn)*; Bảng phát hiện các xã hải đảo/vùng sâu đang bị tính thiếu phụ phí (rò rỉ biên lợi nhuận). |
| **R4** | **Chất lượng Chuẩn hóa Địa chỉ & Sáp nhập 2025**<br>`/reports/address-quality` | `GeoMasterSteward`, `GeoSystemAdmin` | Area Chart *Tỷ lệ Auto-Match >= 0.90 theo tuần*; Pareto Top 15 Quận/Huyện cũ và Xã tách 1-N gây lỗi cao nhất từ các app vệ tinh. |
| **R5** | **Tuân thủ Địa chỉ Hóa đơn Điện tử TT78 & Mã CQT**<br>`/reports/tax-compliance` | Kế toán trưởng, Tích hợp `QinvoiceLite` / `MiniTVAN` | Gauge *% Địa chỉ khách hàng/đơn vị đạt chuẩn 2 cấp + đúng Mã CQT*; Bảng cảnh báo đối tác/hóa đơn còn mang tên tỉnh/huyện cũ có nguy cơ sai thẻ `<NMua><DChi>`. |
| **R6** | **Độ phủ Hub Logistics & Khoảng trống Mạng lưới**<br>`/reports/hub-coverage` | Ban Mở rộng Mạng lưới, `MiniWMS` | Horizontal Bar *% Tải sử dụng của từng Hub* (`ForecastOrders / DailyCapacity`); Danh sách Khu công nghiệp / Phường đông dân nằm ngoài bán kính phục vụ 2 giờ của Hub gần nhất. |
| **R7** | **Mô phỏng What-If Biến động Giá cước & Đứt gãy Tuyến**<br>`/reports/what-if` | `FreightPricingAnalyst`, `NetworkOpsManager` | Nhập kịch bản giả định (VD: *Tăng phụ phí xăng BAF +8%*, *Đóng cửa khẩu Hữu Nghị 5 ngày chuyển sang Móng Cái*) → Bảng so sánh *Delta Chi phí & Delta Lead-Time* trên tập đơn hàng chuẩn. |

### 4.2 Công thức Nghiệp vụ Chuẩn hóa (Enterprise Formulas)

1. **Thời gian Vận chuyển Dự kiến Thực tế (Effective Lead-Time)**:
   $$\text{EffectiveHours} = \left(\frac{\text{RoadDistanceKm}}{\text{CorridorAvgSpeedKmh}} \times \text{PassTerrainFactor}\right) + \text{BorderDwellHours} + \text{DisruptionDelayHours} + \text{IslandWeatherBufferHours} + \text{CutOffRolloverHours}$$
   - Trong đó `CutOffRolloverHours`: nếu thời điểm tạo đơn sau `CutOffTime` của Hub (VD: sau `16:30`), cộng thời gian chờ tới chuyến xuất kho kế tiếp (`+14h..+24h` tùy lịch cuối tuần).

2. **Tỷ lệ Tuân thủ SLA Hành lang (Corridor SLA Compliance)**:
   $$\text{SLA\_Compliance\_Rate (\%)} = \frac{\sum_{i=1}^{N} \mathbb{I}(\text{ActualTransitHours}_i \le \text{PromisedHours}_i)}{N} \times 100\%$$

3. **Công suất & Rủi ro Lưu bãi Cửa khẩu (Border Gate Utilization & Demurrage Exposure)**:
   $$\text{GateUtilization (\%)} = \frac{\text{DailyQueuedVehicles} + \text{DailyClearedVehicles}}{\text{MaxDailyContainers}} \times 100\%$$
   $$\text{DemurrageExposure (VNĐ)} = \sum \max(0, \text{ActualDwellHours} - \text{FreeDwellHours}) \times \text{DetentionRatePerHour}$$

4. **Trọng lượng Quy đổi & Tổng Cước Phí Toàn phần (Chargeable Weight & Total Freight Quote)**:
   $$\text{ChargeableKg} = \max\left(\text{ActualKg}, \frac{\text{LengthCm} \times \text{WidthCm} \times \text{HeightCm}}{\text{Zone.VolumetricDivisor}}\right)$$
   $$\text{BasePlusExtra} = \text{Tier.BaseRateVnd} + \max\left(0, \lceil \text{ChargeableKg} - \text{Tier.WeightFromKg} \rceil\right) \times \text{Tier.PerExtraKgVnd}$$
   $$\text{TotalFreightVnd} = \max\left(\text{Tier.MinFeeVnd},\; \text{BasePlusExtra} \times (1 + \text{BAF\%}) + \text{OdaSurchargeVnd} + \text{BorderClearanceFeeVnd} + \text{TollAllocationVnd} + (\text{CodAmount} \times \text{CodFee\%})\right)$$

5. **Biên Lợi nhuận Gộp Vùng Cước (Zone Gross Margin %) & Kiểm soát Rò rỉ ODA**:
   $$\text{ZoneGrossMargin (\%)} = \frac{\text{TotalFreightVnd} - (\text{CarrierLinehaulCost} + \text{LastMileCost} + \text{ActualTollCost})}{\text{TotalFreightVnd}} \times 100\%$$
   $$\text{ODA\_Leakage (VNĐ)} = \sum_{j \in \text{OdaWards}} \max(0, \text{StandardZoneOdaCost}_j - \text{AppliedOdaSurcharge}_j)$$

6. **Độ Chính xác Chuẩn hóa Địa chỉ (Address Auto-Match Rate)**:
   $$\text{AutoMatchRate (\%)} = \frac{\text{Count}(\text{Confidence} \ge 0.90 \text{ AND } \text{IsAmbiguous} = \text{false})}{\text{TotalLookupCalls}} \times 100\%$$

---

## Section 5: Ma trận Quyền hạn (RBAC), Tự động hóa & Tuân thủ Pháp luật VN 2026

### 5.1 Ma trận Phân quyền RBAC (6 Vai trò — Tích hợp `MiniSSO` OIDC/JWT & Service API Keys)

| Chức năng / Phân hệ | `GeoSystemAdmin` | `GeoMasterSteward` | `NetworkOpsManager` | `FreightPricingAnalyst` | `FinanceRateApprover` | `Viewer / ServiceApp` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Tra cứu, Tìm kiếm, Bản đồ, Quote Simulator | Đọc | Đọc | Đọc | Đọc | Đọc | Đọc |
| Tỉnh / Phường-Xã / Ánh xạ cũ→mới (Tạo đề xuất) | Toàn quyền | Tạo/Sửa | Đọc | Đọc | Đọc | Đọc |
| Phê duyệt `GeoChangeRequest` (Maker != Checker) | Duyệt | Duyệt (cấp 2) | — | — | — | — |
| Xử lý Hàng đợi Ngoại lệ Địa chỉ & Alias Rules | Toàn quyền | Xử lý/Tạo Alias | Đọc | — | — | Gửi Ticket (API) |
| Cửa khẩu, Kho Hub, Hành lang, Lead-Time, Sự cố | Toàn quyền | Đọc | Tạo/Sửa/Alert | Đọc | Đọc | Đọc |
| Phân vùng Cước & Biểu cước (`Draft` / Mô phỏng) | Đọc | Đọc | Đọc | Tạo/Sửa/Trình | Đọc | — |
| Phê duyệt / Phát hành / `Void` Biểu cước | — | — | — | — | **Duyệt / Void** | — |
| Báo cáo BI & Xuất Excel / PDF | Toàn quyền | Đọc + Xuất | Đọc + Xuất | Đọc + Xuất | Đọc + Xuất | Đọc + Xuất |
| Quản lý Webhook, API Key, Audit Log | Toàn quyền | — | Xem Log tuyến | — | Xem Log giá | — |

### 5.2 6 Quy tắc Tự động hóa (Automation Rules)
1. **Auto-Reroute & SLA Buffer khi Biến động Cửa khẩu/Bão lũ**: Khi `BorderGatePort.OperationalState` chuyển `Congested` hoặc `EmergencyClosed` (hoặc tạo `GeoDisruptionEvent` mức `High`/`Critical`), hệ thống tự động cộng `ExtraDelayHours` và đề xuất `AlternativeCorridorId` ở mọi lời gọi `POST /api/v1/routing/quote`.
2. **Tự động Gắn cờ Hải đảo / Cấm tải / Vùng sâu ODA**: Ngay khi `LookupAddressAsync` khớp `Ward.GeographyTier == "Island"` hoặc `"Mountainous"` hoặc có `TruckBanPolicy != null`, kết quả API tự động trả kèm `flags: ["REQUIRE_SEA_AIR_LEG", "ODA_SURCHARGE", "TRUCK_CURFEW"]`.
3. **Tự động Học Từ đồng nghĩa Địa chỉ (`Alias Promotion`)**: Khi cùng 1 chuỗi địa chỉ lỗi được `GeoMasterSteward` chuẩn hóa về cùng 1 `WardId` tối thiểu **3 lần**, hệ thống tự sinh đề xuất `AddressAliasRule` giúp tỷ lệ Auto-Match tăng dần theo thời gian.
4. **Hàng rào Kiểm soát Biểu cước (`Pricing Guardrail`)**: Chặn `Submit` biểu cước nếu có khoảng trống trọng lượng (`WeightTier Gap`), chồng lấn ngày hiệu lực (`ValidFrom..ValidTo`), hoặc `ZoneGrossMargin < 5%`.
5. **Cron Tự động Kích hoạt & Hết hạn theo Lịch (`Effective Scheduler`)**: Background worker kiểm tra mỗi 5 phút để tự động chuyển `GeoChangeRequest` / `FreightRateCard` từ `ApprovedScheduled` → `Active` đúng `00:00` ngày hiệu lực và hết hạn bản cũ (`Expired`).
6. **Event-Driven Webhook Fan-Out**: Khi có sự kiện `geo.mapping.activated`, `geo.ratecard.published`, `geo.border.alert`, `geo.disruption.triggered`, hàng đợi Outbox phát HTTP Webhook kèm chữ ký `HMAC-SHA256` + `Idempotency-Key` sang `DropshipOpsVN`, `QinvoiceLite`, `MiniTMS`, `MiniWMS`, `MiniDMS` (có Retry Exponential Backoff 3 lần).

### 5.3 Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2025–2026
- **Tuân thủ Nghị quyết Sáp nhập ĐVHC 2025 (34 Tỉnh/TP — mô hình 2 cấp, bỏ cấp huyện)**: Lưu vết bất biến lịch sử 63 tỉnh + ~705 quận/huyện + xã/phường cũ trước 2025 gắn với `ResolutionDocNumber` và `EffectiveDate`, giúp hợp đồng dài hạn, bảo hành, dữ liệu kế toán cũ không bao giờ đứt gãy.
- **Tuân thủ Thông tư 78/2021/TT-BTC & Chuẩn HĐĐT 2.1.0 (2025–2026)**: Bổ sung `TaxAuthorityCode` (Mã CQT quản lý mới sau hợp nhất chi cục/cục thuế khu vực) trên bảng `Provinces`/`Wards` để `QinvoiceLite` và `MiniTVAN` validate thẻ `<NMua><DChi>` và `<MCCQT>` hợp lệ trước khi ký số `XAdES-BES` đẩy lên Hilo / Tổng cục Thuế.
- **Tuân thủ Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân 2025–2026**: `MiniGeo` là nền tảng địa lý dùng chung, **cấm lưu PII cá nhân** (tên người, SĐT, số nhà chi tiết) vào bảng `AddressExceptionTickets` hay `AuditLog` — lớp API Middleware tự động mask chuỗi số nhà/SĐT trước khi ghi log ngoại lệ (`VD: "[MASKED], Đường Láng, Phường Láng, Hà Nội"`).
- **Tuân thủ Quy định Tải trọng Cầu đường & Giờ Cấm tải Đô thị**: Mô hình hóa `MaxGrossWeightTon` trên từng Hành lang/Cầu và `TruckBanPolicy` trên Phường nội đô HN/HCM để ngăn báo giá/điều phối xe tải nặng đi vào khung giờ cấm.
- **Tuân thủ An toàn Vận hành Render Free 512MB & 100% React SPA**:
  - Loại bỏ toàn bộ thư mục `Views/*.cshtml`, `Controllers.cs` (Legacy/Province/Map), gói `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation`.
  - Thay `QuestPDF` (SkiaSharp native dễ gây OOM trên container 512MB) bằng **`PdfSharpCore`** thuần managed C# kèm biến môi trường `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0` trong `Dockerfile`.
  - Đổi toàn bộ class CSS tiền tố cũ sang tiền tố chuẩn `mg-*` (`mg-shell`, `mg-topbar`, `mg-sidebar`).

---

## Section 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / 2 / 3)

### 6.1 DB Schema Delta (PostgreSQL schema `minigeo` & SQLite)

#### A. Bổ sung cột cho 3 bảng hiện có
- **`Provinces`**: `GsoCode (text)`, `TaxAuthorityCode (text)`, `DefaultZoneCode (text)`, `DefaultHubId (int? FK)`, `EffectiveFrom (date)`, `EffectiveTo (date?)`, `Status (text)`, `UpdatedAt (timestamptz)`
- **`Wards`**: `PostalCode (varchar(6))`, `OldDistrictCode (text)`, `OldWardNames (text)`, `GeographyTier (text)`, `IsRemoteOda (bool)`, `TruckBanPolicy (text?)`, `AssignedHubId (int? FK)`, `BoundaryGeoJson (text?)`, `Status (text)`
- **`OldProvinces` (đổi tên logic / mở rộng thành `LegacyAdminMappings`)**: điền đủ `OldCode` cho 63 tỉnh, thêm `AdminLevel (Province|District|Ward)`, `OldParentName (text?)`, `NewWardId (int? FK)`, `MappingType (Keep|Merge|Split)`, `IsAmbiguousSplit (bool)`, `ResolutionDocNo (text)`, `EffectiveDate (date)`, `ApprovalStatus (text)`

#### B. 12 Bảng mới bắt buộc
1. `BorderGatePorts` (`Id`, `GateCode` unique, `CustomsUnitCode`, `Name`, `GateType`, `BorderCountry`, `ProvinceId` FK, `WardId` FK, `Lat`, `Lng`, `OperatingHours`, `CutOffTime`, `MaxDailyContainers`, `ReeferPlugs`, `PhytosanitaryCapable`, `AvgClearanceHours`, `CongestionSurchargeVnd`, `OperationalState`, `AlternativeGateId` FK, `UpdatedAt`)
2. `LogisticsHubs` (`Id`, `HubCode` unique, `Name`, `HubTier`, `ProvinceId` FK, `WardId` FK, `ParentHubId` FK, `Lat`, `Lng`, `CoverageRadiusKm`, `DailyParcelCapacity`, `CrossDockBays`, `ColdStorageCapable`, `CutOffOutbound`, `Status`)
3. `LogisticsCorridors` (`Id`, `CorridorCode` unique, `Name`, `CorridorType`, `OriginNodeType`, `OriginNodeId`, `DestNodeType`, `DestNodeId`, `PrimaryMode`, `RoadDistanceKm`, `PassTerrainFactor`, `FerryRequired`, `StandardHours`, `ExpressHours`, `EstimatedTollVnd`, `MaxGrossWeightTon`, `AlternativeCorridorId` FK, `Status`)
4. `CorridorSegments` (`Id`, `CorridorId` FK, `SeqNo`, `SegmentMode`, `FromLabel`, `ToLabel`, `DistanceKm`, `DurationHours`, `TollStationName`, `TollFeeVnd`)
5. `FreightRateZones` (`Id`, `ZoneCode` unique, `Name`, `ServiceScope`, `OriginRegion`, `DestTier`, `VolumetricDivisor`, `RemoteOdaFlag`, `Status`)
6. `FreightRateZoneProvinces` (`Id`, `RateZoneId` FK, `OriginProvinceId` FK, `DestProvinceId` FK, `DestWardTier`)
7. `FreightRateCards` (`Id`, `CardCode`, `VersionNo`, `RateZoneId` FK, `ServiceLevel`, `CarrierCode`, `FuelSurchargePct`, `OdaSurchargeVnd`, `CodFeePct`, `ValidFrom`, `ValidTo`, `ApprovalStatus`, `ApprovedBy`, `ApprovedAt`, `VoidReason`)
8. `FreightRateTiers` (`Id`, `RateCardId` FK, `WeightFromKg`, `WeightToKg`, `BaseRateVnd`, `PerExtraKgVnd`, `MinFeeVnd`)
9. `LeadTimeMatrices` (`Id`, `OriginProvinceId` FK, `DestProvinceId` FK, `ServiceLevel`, `CorridorId` FK, `CutOffTime`, `MinHours`, `MaxHours`, `PromisedDays`, `WeekendDelivery`, `IslandWeatherBufferHours`, `SlaPenaltyPct`, `IsActive`)
10. `GeoDisruptionEvents` (`Id`, `EventCode` unique, `EventType`, `TargetType`, `TargetId`, `Severity`, `CurfewWindow`, `ExtraDelayHours`, `ExtraCostVnd`, `StartAt`, `EndAt`, `Status`)
11. `AddressExceptionTickets` & `AddressAliasRules` (`TicketCode`, `SourceApp`, `MaskedRawAddress`, `AutoProvinceId`, `AutoWardId`, `ConfidenceScore`, `ExceptionReason`, `SlaDueAt`, `ResolvedWardId`, `Status` | `NormalizedInputPattern`, `TargetWardId`, `HitCount`, `IsActive`)
12. `GeoChangeRequests`, `GeoWebhookSubscriptions` & `GeoAuditLogs` (lưu Maker-Checker, đăng ký Webhook HMAC, nhật ký thay đổi bất biến).

> **Data Migration an toàn**: Viết bước idempotent trong `Seeder.cs` tự động di chuyển 7 cửa khẩu (`*CK*`), 4 cảng biển (`*CB*`), và 8 kho trung chuyển (`*KH*`) từ bảng `Wards` sang `BorderGatePorts` và `LogisticsHubs`, đồng thời xóa khỏi `Wards` để trả lại số lượng Phường/Xã thuần túy chính xác.

### 6.2 API Endpoints Delta (.NET 8)

- **Master CRUD & Pagination (`15/25/50`)**:
  - `GET / POST / PUT / DELETE /api/v1/master/provinces|wards|legacy-mappings|border-gates|hubs|corridors|rate-zones|rate-cards|lead-times|disruptions` (mọi list hỗ trợ `?page=1&pageSize=25&q=...&sort=...`)
  - `POST /api/v1/master/wards/import-xlsx` (nhập hàng loạt danh mục xã mới)
- **Workflow & State Machine**:
  - `POST /api/v1/change-requests` & `POST /api/v1/change-requests/{id}/{impact-check|submit|approve|reject|activate|revert}`
  - `POST /api/v1/border-gates/{code}/state` (chuyển trạng thái tắc biên/đóng cửa + kích hoạt event)
  - `POST /api/v1/rate-cards/{id}/{simulate|submit|approve|reject|void|clone}`
  - `GET /api/v1/address-exceptions` & `POST /api/v1/address-exceptions/{id}/resolve`
- **Core Routing, Quote & Batch Normalization Engine**:
  - `POST /api/v1/lookup/batch` (chuẩn hóa tối đa 1.000 địa chỉ cũ→mới, trả kèm Confidence Score & Mã CQT TT78)
  - `POST /api/v1/routing/quote` (Input: `fromAddressOrCode`, `toAddressOrCode`, `weightKg`, `dimensionsCm`, `serviceLevel`, `codAmount`, `shipAt` → Output: địa chỉ chuẩn 2 bên, hành lang đề xuất + dự phòng, trạng thái cửa khẩu, `effectiveLeadTimeHours`, `promisedDeliveryAt`, `zoneCode`, bóc tách chi tiết từng đồng cước phí & cờ cảnh báo)
- **BI Reports & Exports (Excel `.xlsx` + `PdfSharpCore` `.pdf`)**:
  - `GET /api/v1/reports/{sla|border-gates|zone-margin|address-quality|tax-compliance|hub-coverage}`
  - `POST /api/v1/reports/what-if`
  - `GET /api/v1/export/{master-or-report}.xlsx` & `GET /api/v1/export/{master-or-report}.pdf`
- **Integrations**:
  - `GET / POST / DELETE /api/v1/integrations/webhooks` & `POST /api/v1/integrations/webhooks/{id}/test`

### 6.3 Kiến trúc React SPA Pages Delta (`clientapp/src/`)

Cấu trúc **6 Phân hệ Topbar** × **24 Màn hình React thuần** (không còn dấu vết HTML tĩnh / Razor / iframe):

1. **Tổng quan & Điều hành**: `/` (Control Tower Dashboard), `/corridor-radar` (Bản đồ Hành lang & Trạng thái Cửa khẩu Live)
2. **Danh mục Địa giới 2025**: `/master/provinces`, `/master/wards`, `/master/legacy-mappings`, `/hierarchy`, `/change-requests`
3. **Hạ tầng & Hành lang**: `/master/border-gates`, `/master/hubs`, `/master/corridors`, `/master/disruptions`
4. **Giá cước & Lead-Time**: `/master/rate-zones`, `/master/rate-cards`, `/master/lead-times`, `/quote-simulator`
5. **Chuẩn hóa & Ngoại lệ**: `/search`, `/convert`, `/batch-normalize`, `/master/address-exceptions`
6. **Báo cáo BI & Quản trị**: `/reports/sla`, `/reports/border-gates`, `/reports/zone-margin`, `/reports/address-quality`, `/reports/tax-compliance`, `/reports/what-if`, `/admin/governance` (RBAC + Webhooks + Audit Logs)

### 6.4 Kế hoạch Triển khai 3 Wave (Executable Roadmap)

| Wave | Mục tiêu trọng tâm | Phạm vi kỹ thuật bàn giao | Cổng nghiệm thu (Exit Criteria) |
|---|---|---|---|
| **Wave 1: Làm sạch Kiến trúc & Hoàn thiện Master Địa giới** | Loại bỏ nợ kỹ thuật, tách đúng thực thể, mở CRUD + Phân trang 15/25/50 | - Xóa `Views/*.cshtml`, `Controllers.cs` legacy, bỏ gói Razor compilation, đổi CSS prefix sang `mg-*`.<br>- Thay `QuestPDF` bằng `PdfSharpCore` + cấu hình `Dockerfile` chống OOM 512MB.<br>- Tách `BorderGatePorts` & `LogisticsHubs` khỏi `Wards`; nạp đủ `OldCode` 63 tỉnh + 705 huyện cũ + bộ Phường/Xã mở rộng.<br>- Nâng cấp `LookupAddressAsync` (bỏ dấu tiếng Việt, đánh index DB thay `ToListAsync()` toàn bảng, chấm Confidence Score) + `POST /api/v1/lookup/batch`.<br>- Hoàn thiện CRUD + Pagination 15/25/50 + Excel/PDF cho M1–M5. | `dotnet build -p:LangVersion=12.0` 0 lỗi; `npm run build` 0 lỗi; 0 file `.cshtml`/HTML UI; API batch lookup < 150ms/100 dòng; Test `PdfSharpCore` xuất font tiếng Việt chuẩn. |
| **Wave 2: Mạng lưới Hành lang, Biểu cước & Máy trạng thái** | Xây dựng động cơ định tuyến thực tế, tính giá cước & luồng phê duyệt | - Triển khai bảng & CRUD M6–M11 (`Corridors`, `RateZones`, `RateCards/Tiers`, `LeadTimeMatrices`, `GeoDisruptionEvents`, `AddressExceptionTickets`).<br>- Xây dựng Unified Quote Engine (`POST /api/v1/routing/quote`) & màn hình `/quote-simulator`.<br>- Cài đặt đủ 4 State Machine (`GeoChangeRequest`, `BorderGateStatus`, `FreightRateCard`, `AddressExceptionTicket`) có Maker-Checker & Void/Rollback. | Mô phỏng đủ kịch bản: tắc biên Hữu Nghị tự reroute; biểu cước không cho sửa khi `Active` & chặn khi hở nấc KG; ticket TT78 escalate quá 2h; Unit test pass 100%. |
| **Wave 3: Báo cáo BI, RBAC `MiniSSO`, Webhooks & Kiểm định Live** | Đưa lên chuẩn vận hành hệ sinh thái 36 app | - Xây dựng 7 màn hình Báo cáo BI (`/reports/*`) + nút Xuất Excel/PDF từng báo cáo.<br>- Tích hợp JWT/OIDC `MiniSSO` + 6 Role RBAC + PII Masking.<br>- Triển khai Outbox Webhook (`HMAC-SHA256`) bắn sang `DropshipOpsVN`, `QinvoiceLite`, `MiniTMS`, `MiniWMS`.<br>- Kiểm định Live URL trên Render + Headless Chrome `1440×900` (`0 console/pageerror`, `0` tràn ngang, kiểm tra PDF trực tiếp). | Toàn bộ 8 tiêu chí Multi-Stream Audit đạt 100%; xác nhận Webhook sync thành công; Live `1440×900` sạch hoàn toàn. |
