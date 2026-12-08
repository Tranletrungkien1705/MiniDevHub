# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ ENTERPRISE — MINIBOOKING (2026)

> **Phạm vi:** Phân tích chuyên sâu hiện trạng mã nguồn `MiniBooking` (Read-Only Audit) và thiết kế kiến trúc nghiệp vụ chuẩn Enterprise SaaS Việt Nam 2026 cho phân hệ **Đặt lịch Hẹn Dịch vụ, Điều phối Công suất Khoang/Cầu nâng, Phân bổ Kỹ thuật viên & Chăm sóc Khách hàng Tự động**.
>
> **Hệ quy chiếu (Benchmarks):** SAP S/4HANA Automotive Service Scheduling, Odoo 18 Field Service & Appointments, KiotViet/Sapo Salon-Garage, Hệ thống DMS Hãng Ô tô Việt Nam 2026, Quy chuẩn Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân (hiệu lực 01/01/2026), Thông tư 78/NĐ-123 Hóa đơn Điện tử & Chuẩn kỹ thuật 100% React SPA + `.NET 8` + `PdfSharpCore` (Render Free 512MB Safe).

---

## Mục lục
1. [Phần 1: Hiện trạng Thực tế & Chẩn đoán Phẫu thuật](#phần-1-hiện-trạng-thực-tế--chẩn-đoán-phẫu-thuật)
2. [Phần 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy Trạng thái](#phần-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Phần 3: Hệ thống Màn hình Master Data Bắt buộc](#phần-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#phần-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Phần 5: Ma trận Quyền hạn (RBAC), Tự động hóa (SLA) & Tuân thủ Pháp luật VN 2026](#phần-5-ma-trận-quyền-hạn-rbac-tự-động-hóa-sla--tuân-thủ-pháp-luật-vn-2026)
6. [Phần 6: Lộ trình Nâng cấp Kỹ thuật (Schema Delta, API, React SPA — Wave 1/2/3)](#phần-6-lộ-trình-nâng-cấp-kỹ-thuật-schema-delta-api-react-spa--wave-123)

---

## Phần 1: Hiện trạng Thực tế & Chẩn đoán Phẫu thuật

### 1.1. Kiểm kê Mã nguồn Thực tế (Exact Codebase Inventory)

Qua rà soát trực tiếp 100% tệp mã nguồn trong thư mục ứng dụng `MiniBooking`:

| Hạng mục | Số lượng thực tế | Chi tiết chính xác từ mã nguồn |
|---|---:|---|
| **Thực thể DB (`Models/Entities.cs`, `Data/AppDbContext.cs`)** | **5** | `Org`, `ServiceBay`, `Engineer`, `CareReminder`, `Appointment` (kèm 1 enum `ApptStatus`: `Requested=0, Confirmed=1, CheckedIn=2, Done=3, Cancelled=4, NoShow=5`) |
| **API Endpoints (`Program.cs`)** | **31** | Auth/Health (`5`): `/api/whoami`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/session`, `/healthz`; Công khai (`2`): `POST /api/book`, `GET /api/book/{code}`; Lịch hẹn (`9`): `/api/appointments`, `/{code}`, `/confirm`, `/checkin`, `/done`, `/cancel`, `/api/calendar`, `/api/slots`, `/api/stats`; Khoang (`2`): `GET/POST /api/bays`; KTV (`3`): `GET/POST /api/engineers`, `/api/engineers/workload`; CSKH (`5`): `POST/GET /api/care`, `/contact`, `/convert`, `/api/care-stats`; Org & Import (`3`): `/api/orgs/register`, `/api/import/engineers`, `/api/import/appointments`; Export (`5`): `/api/v1/export/bookings.xlsx`, `bookings.pdf`, `bookings/{id}/slip.pdf`, `table.xlsx`, `table.pdf` |
| **Màn hình UI (`wwwroot/index.html` — `MODULES`)** | **7** | `dashboard` (Bảng điều hành Xưởng), `portal` (Đặt lịch & Tra cứu khách), `list` (Danh sách lịch hẹn), `slots` (Lịch biểu & Công suất Slot), `bays` (Khoang dịch vụ & Cầu nâng), `engineers` (Kỹ thuật viên & Tải việc), `reminders` (Nhắc bảo dưỡng & CSKH) |
| **React SPA (`clientapp/`)** | **0** | **Không tồn tại thư mục `clientapp/`**. Toàn bộ giao diện viết bằng **1 tệp HTML/Vanilla JS tĩnh `wwwroot/index.html` (890 dòng)** tự ghép chuỗi `innerHTML` |
| **Dữ liệu Seed (`Data/Seeder.cs`)** | **52 bản ghi** | 1 `Org` (`VN001`), 8 `ServiceBay` (`KHOANG-01`..`08`), 8 `Engineer` (`KTV-01`..`08`), 24 `Appointment` (`AP26030101`..`24`), 12 `CareReminder` |
| **Đơn vị kiểm thử (`MiniBooking.Tests/`)** | **2 tệp** | `BookingServiceTests.cs` (4 test), `ExportServiceTests.cs` (3 test) |

### 1.2. Điểm Trưởng thành Nghiệp vụ (Business Maturity Score): **3.2 / 10**

| Trụ cột đánh giá | Điểm (/10) | Nhận định thực tế không khoan nhượng |
|---|---:|---|
| 1. Kiến trúc UI & Chuẩn React SPA | **0.5** | Vi phạm chuẩn kiến trúc: toàn bộ là HTML/JS tĩnh `wwwroot/index.html` (`innerHTML`), chưa có `clientapp/` React + Vite; không có phân trang ở bất kỳ bảng nào. |
| 2. Động cơ Công suất & Điều phối Xưởng | **3.0** | Kiểm tra trùng lịch bị lỗi nghiệp vụ nghiêm trọng: chỉ đếm theo từng mốc giờ tròn 60 phút, bỏ qua hoàn toàn `EstimatedMinutes` và tải/ca làm việc của KTV. |
| 3. Máy trạng thái & Xử lý Ngoại lệ | **3.5** | Mới có 6 trạng thái phẳng; thiếu Reschedule, Waitlist, Arrived, InProgress, QC, Re-open; hủy lịch không bắt buộc lý do; check-in nhảy cóc bỏ qua xác nhận. |
| 4. Master Data & Toàn vẹn Dữ liệu | **2.5** | Thiếu tới 9 bảng Master cốt lõi (`Dealers`, `Customers`, `Vehicles`, `ServiceCatalog`, `Advisors`, `Shifts`, `Holidays`, `ReasonCodes`, `CareRules`); dùng chuỗi văn bản thay FK. |
| 5. Chăm sóc KH & Tự động hóa (SLA) | **3.5** | Chưa có quy tắc sinh nhắc tự động sau sửa chữa; nút "Chuyển thành Lịch hẹn" trên UI tự động ép lịch sang `+24h` không cho chọn giờ/dịch vụ; thiếu lịch sử cuộc gọi & ZNS. |
| 6. Báo cáo BI & Xuất Excel/PDF | **4.5** | Đã có `ClosedXML` & `QuestPDF` thật ở trang chủ và danh sách lịch hẹn, nhưng thiếu nút xuất trên 4/7 màn hình còn lại; thiếu toàn bộ 8 báo cáo quản trị BI; dùng `QuestPDF` tiềm ẩn OOM trên container 512MB. |
| 7. RBAC, Audit & Tuân thủ VN 2026 | **2.0** | API hoàn toàn không kiểm tra Role từ JWT; `orgs/register` & `import/*` không có `.RequireAuthorization()`; API công khai lộ SĐT/Tên/Biển số không xác thực; không có AuditLog & Consent BVDLCN 2026. |
| 8. Tích hợp Liên ứng dụng (Ecosystem) | **2.0** | `RoNo` chỉ là chuỗi giả lập cục bộ; không kiểm tra tồn kho phụ tùng trước hẹn; không đồng bộ kết quả RO/doanh thu thực hay thu cọc. |

### 1.3. Chẩn đoán "Bệnh lý Nghiệp vụ" Chi tiết (Brutal Diagnosis)

1. **Lỗi logic Công suất Khoang nghiêm trọng (`Services/BookingService.cs:54-68`)**:
   - Hàm `ValidateBayCapacityAsync` cắt thời gian thành block đúng 1 giờ (`slotStart` đến `slotStart.AddHours(1)`) và chỉ đếm số `Appointment` có `PreferredAt` rơi vào block đó.
   - **Hệ quả thực tế:** Trong `Seeder.cs:197-200` và `248-252`, các lịch Đồng sơn (`AP26030115`, `AP26030121`) có `EstimatedMinutes = 240` và `300` phút (chiếm cầu `KHOANG-04` liên tục 4–5 giờ từ `08:00` đến `13:00`). Thế nhưng thuật toán hiện tại vẫn cho phép đặt thêm xe vào `KHOANG-04` lúc `09:00`, `10:00`, `11:00`!
   - Ngoài ra, `ValidateBayCapacityAsync` bỏ qua trạng thái `Requested` (không giữ chỗ tạm), không kiểm tra tương thích `BayType` với `ServiceType`, và không trừ lịch bảo trì/hỏng cầu nâng.
2. **Ảo tưởng về Công suất Slot (`BookingService.cs:206-220`)**:
   - `SlotsAsync` gộp tổng `CapacityPerSlot` của **mọi loại khoang** (`Bảo dưỡng nhanh`, `Đồng sơn`, `Máy gầm`, `EV`...) thành một con số chung cho khung cố định `08:00–17:00`. Nếu xưởng còn trống 2 khoang Đồng sơn nhưng đã kín hết khoang Bảo dưỡng nhanh, khách đặt Bảo dưỡng vẫn thấy báo "Còn 2 chỗ" và bị từ chối khi điều phối!
3. **Kỹ thuật viên không có Ràng buộc Ca trực & Trùng lịch (`BookingService.cs:143-157, 298-312`)**:
   - Không có bảng ca làm việc, ngày nghỉ phép, hay kiểm tra trùng KTV theo thời gian. Cùng 1 giờ `09:00`, hệ thống cho phép gán `Nguyễn Văn Hùng` vào 5 khoang khác nhau.
   - `Appointment.Engineer` lưu **tên hiển thị dạng text** thay vì `EngineerId`, dẫn đến đoạn code chắp vá `a.Engineer == e.Name || a.Engineer == e.Code` (`BookingService.cs:309`). Đổi tên KTV là gãy toàn bộ lịch sử tải việc.
4. **Sơ hở Máy trạng thái & Chức năng Vận hành Cụt ngủn**:
   - `CheckInAsync` (`BookingService.cs:162`) cho phép lịch `Requested` (chưa xác nhận, chưa gán khoang/KTV) nhảy thẳng sang `CheckedIn`.
   - Giao diện `wwwroot/index.html:748-752` gọi `POST /cancel` mà **không hề hỏi lý do hủy** dù DB có cột `CancelReason`.
   - Không có chức năng **Dời lịch (Reschedule)**, **Danh sách chờ (Waitlist)**, **Phân biệt Khách vãng lai (Walk-in)**, **Phê duyệt Re-open**, hay **Tự động quét No-Show** khi khách quá giờ hẹn.
5. **Chăm sóc Khách hàng nửa vời (`BookingService.cs:342-364`, `wwwroot/index.html:833-845`)**:
   - Trạng thái `"Closed"` có nhắc trong điều kiện `if (r is null || r.Status is "Booked" or "Closed")` ở dòng 345, nhưng **không có bất kỳ API hay nút UI nào** cho phép chuyển nhắc sang `Closed` (khách bán xe, từ chối, làm nơi khác).
   - Nút `Chuyển thành Lịch hẹn` trên UI (`index.html:843`) **hardcode cứng thời gian sang `Date.now() + 86400000` và `serviceType = "Bảo dưỡng định kỳ"`**, ngay cả khi loại nhắc gốc là `Insurance` hay `WarrantyExpiry`!
6. **Lỗ hổng Bảo mật, Multi-Tenant & Dữ liệu Công khai (`Program.cs`)**:
   - `GET /api/book/{code}` (`BookingService.cs:93-99`) dùng `IgnoreQueryFilters()` và trả thẳng `CustomerName`, `Plate`, `ServiceType`, `AdvisorName`, `RoNo` chỉ với mã hẹn (mà mã hẹn trong `Seeder` lại đánh số tuần tự `AP26030101..24`, rất dễ bị quét hàng loạt — vi phạm Nghị định 13/2023/NĐ-CP & Luật BVDLCN 2026).
   - `POST /api/orgs/register`, `POST /api/import/engineers`, `POST /api/import/appointments` (`Program.cs:303-354`) thiếu `.RequireAuthorization()`.
   - Toàn bộ hệ thống chưa có phân quyền RBAC (mọi tài khoản đăng nhập được phép thêm/sửa khoang, KTV, hủy lịch) và chưa có `AuditLog`.
7. **Rủi ro Hạ tầng & Thiếu Phân trang**:
   - `MiniBooking.csproj:22` dùng `QuestPDF` (phụ thuộc native SkiaSharp), dễ gây tràn bộ nhớ (OOM `502/503`) trên Render Free 512MB khi in PDF nhiều phiếu liên tiếp — cần thay bằng **`PdfSharpCore`** thuần managed C#.
   - `ListAsync` & `ListRemindersAsync` đổ thẳng tối đa `500` dòng xuống trình duyệt không phân trang `15/25/50`.
   - 4 màn hình (`slots`, `bays`, `engineers`, `reminders`) thiếu hoàn toàn nút `Xuất Excel (.xlsx)` & `In / Tải PDF`.

---

## Phần 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy Trạng thái

### 2.1. Sơ đồ Luồng Nghiệp vụ End-to-End (Mermaid Flowchart)

```mermaid
flowchart TD
    A["Khách hàng / Đa kênh: Web Portal, Zalo MiniApp, Hotline, CSKH, Walk-in"] --> B{"Kiểm tra Hồ sơ Xe & VIN + Đồng ý Dữ liệu Cá nhân 2026"}
    B -->|"Chưa có hồ sơ"| C["Tạo nhanh Customer + Vehicle + Ghi nhận Consent Timestamp"]
    B -->|"Đã có hồ sơ"| D{"Kiểm tra Khả dụng Slot 15p: Khoang [Start, End) & Ca KTV & Kỹ năng"}
    C --> D

    D -->|"Kín chỗ hoàn toàn"| E["Đưa vào Hàng chờ (Waitlisted) & Đề xuất Slot lân cận"]
    D -->|"Còn slot phù hợp"| F["Giữ chỗ tạm (SoftHold 10p) -> Tạo Appointment (Requested)"]

    F --> G{"Yêu cầu Đặt cọc? (Đồng sơn / Phụ tùng đặt / NoShow >= 2)"}
    G -->|"Có"| H["Sinh Phiếu Thu Cọc (QinvoiceLite) & Chờ thanh toán"]
    G -->|"Không"| I["Điều phối viên / CVDV Xác nhận (Confirmed) + Gán Khoang & KTV"]
    H -->|"Đã thu cọc"| I
    H -->|"Quá hạn cọc"| X1["Hủy tự động (Auto-Cancelled) & Giải phóng Khoang"]

    I --> J["SLA T-48h/T-24h: Kiểm tra Tồn kho Phụ tùng (MiniParts Pre-Pick)"]
    J -->|"Thiếu phụ tùng"| K["Cảnh báo Đỏ CVDV -> Gọi khách Dời lịch (Rescheduled)"]
    J -->|"Đủ phụ tùng"| L["Gửi ZNS/SMS Nhắc hẹn T-24h & T-2h (Reminded)"]

    K --> D
    L --> M{"Xác nhận đến từ Khách / Quét Biển số tại Xưởng"}
    M -->|"Khách xin dời lịch >= 4h"| K
    M -->|"Khách hủy lịch"| N["Chọn ReasonCode + Xử lý Hoàn/Phạt Cọc -> Cancelled"]
    N --> O["Auto-Backfill: Bắn ZNS báo có chỗ trống cho Waitlisted"]
    E -->|"Nhận slot trống trong 15p"| I

    M -->|"Quá Grace +30p không đến"| P["Auto No-Show Sweep -> Ghi nhận NoShow + Tăng NoShowCount"]
    P --> O

    M -->|"Đúng giờ hoặc Trễ trong ngưỡng"| Q["Tiếp nhận Cổng (Arrived) -> Kiểm tra Cổng/18 hạng mục"]
    M -->|"Trễ > 15p-45p gây đụng lịch"| R{"CVDV Điều phối Ngoại lệ"}
    R -->|"Có khoang/KTV dự phòng"| Q
    R -->|"Không còn chỗ"| K

    Q --> S["Check-in & Đồng bộ Sinh Lệnh Sửa Chữa RO thật (MiniDMS)"]
    S --> T["Đưa xe vào Khoang (InProgress) - Bấm giờ Thực tế trên Gantt"]
    T --> U["Kiểm tra Chất lượng (QualityCheck)"]
    U -->|"Chưa đạt QC"| T
    U -->|"Đạt QC"| V["Hoàn tất & Bàn giao xe (Done) + Đồng bộ ActualCost & Odo"]

    V --> W1["Auto-Rule: Tạo CareReminder Bảo dưỡng Kỳ tới (+6 tháng / +5.000 km)"]
    V --> W2["Auto-Rule: Tạo CareReminder CSAT 72h & Gửi ZNS Cảm ơn"]
    V --> W3["Khấu trừ Tiền cọc & Xuất Hóa đơn TT78 (QinvoiceLite)"]
```

### 2.2. Máy Trạng thái Chính thức (Enterprise State Machines)

#### A. Máy trạng thái Lịch hẹn (`AppointmentStatus` — 11 Trạng thái)

| Trạng thái | Ý nghĩa nghiệp vụ | Chuyển sang được | Điều kiện tiên quyết (Guards) | Vai trò (Role) | Tác dụng phụ (Side Effects) |
|---|---|---|---|---|---|
| `Requested` | Mới đặt, giữ chỗ tạm hoặc chờ duyệt | `Confirmed`, `Waitlisted`, `Cancelled`, `Rescheduled` | Hợp lệ khung giờ mở cửa & thông tin xe/khách | Khách / CSKH / CVDV | Kiểm tra SLA 15p chưa xác nhận; ghi AuditLog |
| `Waitlisted` | Đang xếp hàng chờ khi slot mục tiêu kín | `Confirmed`, `Cancelled` | Có sự kiện giải phóng slot khớp `ServiceCategory` & `DealerId` | Hệ thống / Điều phối | Gửi ZNS mời nhận chỗ có thời hạn 15 phút |
| `Confirmed` | Đã giữ khoang `[Start, End)`, gán KTV & CVDV | `Reminded`, `Arrived`, `CheckedIn`, `Rescheduled`, `Cancelled`, `NoShow` | Đã kiểm tra không xung đột Khoang + Ca KTV + Phí cọc (nếu yêu cầu) | CVDV / Điều phối | Khóa slot trên Gantt; tạo `PartsPrePickRequest` T-24h |
| `Reminded` | Đã gửi nhắc lịch T-24h / T-2h | `Arrived`, `CheckedIn`, `Rescheduled`, `Cancelled`, `NoShow` | Hệ thống đã bắn ZNS/SMS thành công hoặc CSKH đã gọi | Hệ thống / CSKH | Cập nhật phản hồi khách (Đồng ý đến / Xin dời / Hủy) |
| `Arrived` | Khách đã lái xe vào cổng xưởng (chờ CVDV đón) | `CheckedIn`, `Rescheduled`, `Cancelled` | Quét biển số ANPR hoặc lễ tân bấm "Xe đã tới" | Lễ tân / Bảo vệ / CVDV | Bắt đầu đồng hồ SLA chờ tiếp nhận (mục tiêu < 5 phút) |
| `CheckedIn` | Đã tiếp nhận & sinh RO thật trên `MiniDMS` | `InProgress`, `Cancelled` (có duyệt) | Phải qua `Confirmed`/`Reminded`/`Arrived`; có `RoNo` hợp lệ từ DMS | CVDV | Ngưng đồng hồ chờ tiếp nhận; khóa hủy thường (cần Trưởng xưởng) |
| `InProgress` | Xe đã lên cầu nâng, KTV đang thao tác | `QualityCheck`, `InProgress` (tạm dừng chờ phụ tùng) | Có `BayId` thực tế và `EngineerId` đang active ca | KTV / Tổ trưởng / DMS | Ghi `ActualBayStartAt`; tính tải cầu nâng thời gian thực |
| `QualityCheck` | KTV báo xong, Tổ trưởng/QC kiểm tra nghiệm thu | `Done`, `InProgress` (trả lại làm lại nếu lỗi) | Đủ checklist kiểm tra an toàn theo gói dịch vụ | QC / Tổ trưởng | Ghi `QcPassedAt`; nếu fail QC bắt buộc ghi nhận Rework |
| `Done` | Đã nghiệm thu, bàn giao xe & đồng bộ quyết toán | `Reopened` (chỉ Trưởng xưởng ngoại lệ) | Đã đối soát giờ thực, `ActualCost`, `OdoCurrent`, cấn trừ cọc | CVDV / Thu ngân / DMS | Sinh tự động `CareReminder` kỳ tới + CSAT 72h; đẩy TT78 |
| `Rescheduled` | Lịch cũ bị đóng để chuyển sang lịch mới | *(Terminal — trỏ `RescheduledToCode`)* | `RescheduleCount < MaxRescheduleCount (2)`; chọn `ReasonCode` | Khách (trước 4h) / CVDV | Giải phóng khoang cũ; kích hoạt Auto-Backfill Waitlist |
| `Cancelled` / `NoShow` | Hủy lịch hoặc Khách không đến quá Grace Time | `Confirmed` *(chỉ khi Trưởng xưởng `Reopen`)* | Bắt buộc chọn `ReasonCode`; đối chiếu chính sách hoàn/giữ cọc | CVDV / Hệ thống SLA | Giải phóng khoang + phụ tùng dự trù; cộng `NoShowCount` |

#### B. Máy trạng thái Chăm sóc Khách hàng (`CareReminderStatus` — 7 Trạng thái)
1. `Scheduled`: Sinh tự động từ quy tắc hậu mãi, chưa tới ngày kích hoạt.
2. `Due` (Pending): Đã tới cửa sổ chăm sóc (`DueDate - LeadDays <= Today`), hiện trên hàng đợi CSKH.
3. `NotifiedAuto`: Hệ thống đã gửi tin ZNS/SMS tự động, chờ phản hồi trong 48h.
4. `Contacting`: Nhân viên CSKH đang gọi ra (ghi nhận số lần gọi `AttemptCount: 1..3`, không nghe máy sẽ hẹn lịch gọi lại tự động).
5. `Promised`: Khách nghe máy và hứa ngày đưa xe vào nhưng chưa chốt giờ chính xác (tự nhắc lại vào ngày hứa).
6. `Booked`: Đã chuyển đổi thành công sang `Appointment` thực (lưu `BookingCode` & `AppointmentId` FK).
7. `Closed`: Đóng hồ sơ bắt buộc kèm `CareCloseReason` (`Từ chối / Đã làm nơi khác`, `Đã bán xe`, `Sai số / Thuê bao 3 lần`, `Hết hạn chiến dịch`).

### 2.3. Chi tiết 7 Luồng Nghiệp vụ Vận hành & Xử lý Ngoại lệ

1. **Luồng 1 — Đặt lịch Đa kênh & Động cơ Tránh Xung đột theo Dải Thời gian (`Interval Overlap Engine`)**:
   - Chia khung giờ xưởng thành bước nhảy chuẩn **`15 phút`** (ví dụ `07:30` đến `17:30`, trừ giờ nghỉ trưa `12:00–13:00` cấu hình theo Chi nhánh).
   - Khi kiểm tra khả dụng cho dịch vụ có `StdDurationMinutes + BufferMinutes = D` tại thời điểm `T`:
     - Khoảng chiếm dụng là `[T, T + D)`.
     - Khoang `B` hợp lệ khi: `B.Active = true`, `B.MaintenanceStatus = 'Ready'`, `B.SupportedServiceTypes` chứa loại dịch vụ, KHÔNG giao với bất kỳ `CalendarBlock` nào, và tại mọi lát cắt 15 phút trong `[T, T + D)`, số lịch ở trạng thái `(SoftHeld, Confirmed, Reminded, Arrived, CheckedIn, InProgress)` không vượt `B.ConcurrentCapacity`.
     - Kỹ thuật viên `E` hợp lệ khi: có `TechnicianShift` làm việc phủ trọn `[T, T + D)` (trừ giờ nghỉ giữa ca), `E.SkillTags` đáp ứng `RequiredSkillTag`, và tổng phút phân bổ trong ca không vượt `E.DailyStdMinutes * E.EfficiencyRate`.
   - **Tách Quota Walk-in vs Booking:** Luôn giữ tối thiểu `WalkInQuotaPct` (mặc định 20% số khoang Bảo dưỡng nhanh) để tiếp nhận xe vãng lai khẩn cấp mà không làm vỡ lịch đã hẹn trước.

2. **Luồng 2 — Kiểm soát Phụ tùng Dự trù trước Hẹn (`Parts Pre-Pick T-48h / T-24h`)**:
   - Gói dịch vụ có `PartsKitCode` (Bảo dưỡng cấp 20k/40k/80k, Thay thế bảo hành NSX, Đồng sơn bảo hiểm) tự động gửi yêu cầu kiểm tra tồn kho khả dụng (`Available-to-Promise`) sang `MiniParts`.
   - Nếu đến **T-24h** phụ tùng chưa sẵn sàng trên kệ giữ chỗ, hệ thống tự động gắn cờ `PartsShortageRisk` và đẩy ticket khẩn cho CVDV gọi khách thỏa thuận dời lịch sang ngày phụ tùng về (tránh cảnh xe tới chiếm cầu nâng 3 ngày chờ hàng).

3. **Luồng 3 — Tiếp nhận Tại cổng, Xử lý Đến muộn & Quá tải Xưởng**:
   - **Đúng giờ (`-30p` đến `+15p`)**: Chuyển `Arrived -> CheckedIn` ưu tiên đúng khoang và KTV đã giữ.
   - **Đến muộn nhẹ (`+16p` đến `+45p`)**: Hệ thống kiểm tra ngay xe kế tiếp trên cùng khoang có bị đè giờ không. Nếu có va chạm → bật màn hình Điều phối Ngoại lệ: CVDV chọn *(1) Chuyển sang khoang dự phòng đang trống*, *(2) Đổi KTV rảnh*, hoặc *(3) Đẩy khách sang hàng chờ khe trống gần nhất trong ngày*.
   - **Quá ngưỡng Grace (`> +45p`) hoặc Khách không đến**: Job tự động chuyển `NoShow`, tăng `Customer.NoShowCount`, giải phóng khoang và kích hoạt Waitlist.

4. **Luồng 4 — Đổi lịch, Hủy lịch, Bù chỗ Danh sách chờ & Đối soát Cọc**:
   - Cho phép khách tự đổi lịch 1 lần miễn phí qua link cá nhân/ZNS trước giờ hẹn tối thiểu `4 giờ` (nếu trong ngưỡng < 4h phải gọi Hotline/CVDV duyệt).
   - Giới hạn tối đa `2 lần` dời lịch cho 1 mã hẹn nhằm chống giữ chỗ ảo.
   - **Chính sách tiền cọc (Đồng sơn nặng / Phụ tùng đặt riêng / Khách có `NoShowCount >= 2`)**: Hủy trước 24h → hoàn 100% hoặc bảo lưu ví cọc; hủy sát giờ (< 4h) hoặc `NoShow` → khấu trừ phí giữ khoang theo cấu hình chi nhánh và xuất chứng từ qua `QinvoiceLite`.
   - Ngay khi có lịch hủy/dời, hệ thống tìm các bản ghi `Waitlisted` khớp `DealerId + ServiceCategory + Ngày` và gửi ZNS mời xác nhận nhận chỗ trong vòng 15 phút.

5. **Luồng 5 — Điều phối Gantt Board & Sự cố Hỏng Cầu nâng Đột xuất (`Emergency Bay Breakdown`)**:
   - Khi một `ServiceBay` báo hỏng đột xuất (`MaintenanceStatus = Broken`), Quản đốc bấm **Khóa khoang & Chuyển lịch khẩn cấp**: hệ thống tự động liệt kê toàn bộ các lịch `Confirmed` sắp tới trên khoang đó và đề xuất phương án chuyển sang khoang dự phòng hoặc gửi thông báo xin dời lịch hàng loạt kèm lý do xưởng.

6. **Luồng 6 — Vòng lặp Chăm sóc Khách hàng & Tương tác Đa kênh (`CareInteractionLog`)**:
   - Sửa triệt để lỗi giao diện hiện tại: Khi bấm **"Chuyển thành Lịch hẹn"** từ màn hình CSKH, mở Modal đầy đủ cho phép chọn `Chi nhánh`, `Loại dịch vụ thực tế` (không ép thành Bảo dưỡng định kỳ nếu nhắc gốc là Bảo hiểm/Bảo hành!), `Ngày giờ khả dụng (gọi API Slots)`, `Khoang & KTV`, và ghi `CareReminderId` làm FK trên `Appointment`.
   - Bổ sung thao tác **"Ghi nhận Cuộc gọi"** (Kết quả: `Nghe máy - Hẹn ngày`, `Không nghe máy`, `Thuê bao`, `Sai số`, `Từ chối`) và **"Đóng nhắc (`Closed`)"** có bắt buộc lý do.

7. **Luồng 7 — Tích hợp Liên ứng dụng trong Hệ sinh thái**:
   - `MiniBooking` → `MiniDMS`: Khi `CheckIn`, gọi API tạo Lệnh sửa chữa (RO) thực nhận về `RoId`, `RoNo`; lắng nghe Webhook từ `MiniDMS` cập nhật `InProgress`, `QualityCheck`, `Done`, `ActualCost`, `ActualMinutes`, `OdometerCurrent`.
   - `MiniBooking` → `MiniParts`: API kiểm tra tồn khả dụng & giữ vật tư T-24h.
   - `MiniBooking` → `MiniVehicle` / `MiniShowroom`: Đồng bộ dữ liệu VIN, hạn bảo hành điện tử, chiến dịch triệu hồi Recall/Service Campaign (cảnh báo ngay khi khách đặt lịch!).
   - `MiniBooking` → `QinvoiceLite`: Thu tiền cọc / đối soát cấn trừ cọc vào hóa đơn quyết toán TT78.
   - `MiniBooking` → `MiniCRM`: Đồng bộ hồ sơ khách hàng 360, phân hạng VIP, lịch sử tương tác ZNS/Call.

---

## Phần 3: Hệ thống Màn hình Master Data Bắt buộc

> **Chuẩn bắt buộc cho mọi màn hình Master trên React SPA (`clientapp/`):**
> 1. Hiển thị **trực tiếp trên Sidebar điều hướng** (phân nhóm: *Danh mục Hạ tầng Xưởng*, *Danh mục Khách hàng & Dịch vụ*, *Cấu hình Quy tắc & Lịch*), có ô tìm nhanh menu.
> 2. Đầy đủ cột nghiệp vụ 1:1 (tuyệt đối không dùng bảng stub 3–4 cột chung chung).
> 3. CRUD hoàn chỉnh xuống DB (PostgreSQL Neon / SQLite), kiểm tra ràng buộc khóa ngoại trước khi xóa/khóa, có Toast thông báo.
> 4. Tìm kiếm đa trường + Lọc nâng cao + **Phân trang bắt buộc (`15 / 25 / 50` dòng/trang, hiển thị `Trang X / Y · Tổng N bản ghi`)**.
> 5. Thanh công cụ đầu trang **bắt buộc có nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** (PDF sinh bằng `PdfSharpCore`).

| Mã | Tên Màn hình Master | Trạng thái | Bảng DB & Khóa ngoại (FK) | Danh sách Cột Nghiệp vụ Bắt buộc (1:1 Columns) |
|---|---|---|---|---|
| **M01** | **Chi nhánh & Cấu hình Xưởng** (`Dealers / Workshops`) | **Mới** | `Dealers` (`OrgId`) | `Code`, `Name`, `WorkshopType` (3S/2S/QuickService), `Address`, `Province`, `Hotline`, `Email`, `OpenTime`, `CloseTime`, `LunchStart`, `LunchEnd`, `SlotGranularityMinutes` (15/30/60), `WalkInQuotaPct`, `GraceMinutes`, `MaxRescheduleCount`, `AllowSameDayCancelHours`, `Active` |
| **M02** | **Khoang dịch vụ & Cầu nâng** (`ServiceBays`) | **Nâng cấp** | `ServiceBays` (`OrgId`, `DealerId -> Dealers`) | `Code`, `Name`, `DealerCode`, `BayType`, `BayGroup`, `SupportedServiceCodes`, `LiftCapacityTon`, `EvHighVoltageReady` (bool), `ConcurrentCapacity`, `MaintenanceStatus` (`Ready`/`Maintenance`/`Broken`), `LastCalibrationDate`, `NextCalibrationDate`, `SortOrder`, `Active` |
| **M03** | **Kỹ thuật viên & Chứng chỉ** (`Technicians`) | **Nâng cấp** | `Engineers` (`OrgId`, `DealerId -> Dealers`, `DefaultBayId -> ServiceBays`) | `Code`, `FullName`, `DealerCode`, `Phone`, `Email`, `TeamCode`, `SkillLevel` (`Junior`/`Senior`/`Master`/`EV-Spec`), `SkillTags`, `CertificationNo`, `CertExpiryDate`, `EfficiencyRate` (0.8–1.3), `DailyStdMinutes` (480), `DefaultBayCode`, `Active` |
| **M04** | **Cố vấn dịch vụ & Điều phối** (`ServiceAdvisors`) | **Mới** | `ServiceAdvisors` (`OrgId`, `DealerId -> Dealers`) | `Code`, `FullName`, `DealerCode`, `Phone`, `Email`, `SsoUserId`, `RoleType` (`Advisor`/`Dispatcher`), `MaxConcurrentCheckIns`, `DailyCapacityCount`, `ShiftGroup`, `Active` |
| **M05** | **Khách hàng Dịch vụ** (`Customers`) | **Mới** | `Customers` (`OrgId`) | `CustomerCode`, `FullName`, `Phone`, `PhoneMasked`, `Email`, `TaxCode`, `CustomerType` (`Cá nhân`/`Doanh nghiệp`/`Bảo hiểm`), `Tier` (`Standard`/`Silver`/`Gold`/`VIP`), `PreferredChannel` (`Zalo`/`SMS`/`Call`), `ZnsOptIn`, `ConsentVersion`, `ConsentAcceptedAt`, `NoShowCount`, `CancelCount`, `IsBlacklisted`, `Active` |
| **M06** | **Hồ sơ Xe & VIN** (`Vehicles`) | **Mới** | `Vehicles` (`OrgId`, `CustomerId -> Customers`) | `Vin`, `Plate`, `CustomerCode`, `Brand`, `Model`, `ModelYear`, `Color`, `FuelType` (`Xăng`/`Dầu`/`Hybrid`/`EV`), `OdometerLast`, `OdometerUpdatedAt`, `WarrantyStartDate`, `WarrantyEndDate`, `InsuranceCompany`, `InsuranceExpiryDate`, `ActiveRecallCode`, `LastServiceDate`, `NextDueDate`, `NextDueKm`, `Active` |
| **M07** | **Gói Dịch vụ & Định mức Công** (`ServiceCatalog`) | **Mới** | `ServiceCatalogs` (`OrgId`) | `ServiceCode`, `Name`, `Category` (`Bảo dưỡng`/`Sửa chữa`/`Bảo hành`/`Đồng sơn`/`EV`/`Đổi trả NSX`), `RequiredBayType`, `RequiredSkillTag`, `StdDurationMinutes`, `BufferMinutes`, `BaseLaborFee`, `EstimatedTotalCost`, `PartsKitCode`, `RequiresPartsPreCheck`, `DepositRequired`, `DepositAmount`, `IsWarrantyFree`, `Active` |
| **M08** | **Lịch làm việc & Ca trực KTV** (`TechnicianShifts`) | **Mới** | `TechnicianShifts` (`OrgId`, `DealerId -> Dealers`, `EngineerId -> Engineers`) | `WorkDate`, `DealerCode`, `EngineerCode`, `EngineerName`, `ShiftCode` (`Sáng`/`Chiều`/`Hành chính`/`Tăng ca`), `StartTime`, `EndTime`, `BreakStart`, `BreakEnd`, `ShiftStatus` (`Working`/`AnnualLeave`/`Sick`/`Training`), `OverrideBayCode`, `ApprovedBy`, `Note` |
| **M09** | **Ngày nghỉ Lễ & Chặn Lịch Khoang** (`CalendarBlocks`) | **Mới** | `CalendarBlocks` (`OrgId`, `DealerId -> Dealers`, `BayId -> ServiceBays?`) | `BlockCode`, `DealerCode`, `BlockScope` (`Toàn xưởng`/`Theo khoang`), `BayCode`, `BlockType` (`Lễ Tết`/`Bảo trì cầu nâng`/`Đào tạo`/`Sự kiện`), `StartDateTime`, `EndDateTime`, `Reason`, `CreatedBy`, `Active` |
| **M10** | **Mã Lý do Hủy / Dời / Đóng CSKH** (`ReasonCodes`) | **Mới** | `ReasonCodes` (`OrgId`) | `ReasonCode`, `Category` (`Cancel`/`NoShow`/`Reschedule`/`CareClose`/`ManagerOverride`), `Name`, `FaultAttribution` (`Khách hàng`/`Xưởng`/`Thiếu phụ tùng`/`Bất khả kháng`), `PenaltyApplies`, `RequireManagerApproval`, `SortOrder`, `Active` |
| **M11** | **Quy tắc Tự động CSKH & Mẫu ZNS** (`CareRules`) | **Mới** | `CareRules` (`OrgId`) | `RuleCode`, `Name`, `CareType`, `TriggerEvent` (`AfterDoneDays`/`OdometerDue`/`WarrantyExpiry`/`InsuranceExpiry`/`NoShowFollowUp`/`CSAT72h`), `OffsetDays`, `OffsetKm`, `ChannelPriority` (`Zalo>SMS>Call`), `ZnsTemplateId`, `MessageTemplate`, `MaxRetries`, `AssignToRole`, `Active` |
| **M12** | **Kênh Đặt lịch & Cấu hình Đặt cọc** (`BookingChannels`) | **Mới** | `BookingChannels` (`OrgId`) | `ChannelCode` (`Portal`/`ZaloMiniApp`/`Hotline`/`WalkIn`/`CareConvert`/`OEMApp`), `Name`, `PriorityRank`, `AutoConfirmEnabled`, `MinLeadTimeMinutes`, `MaxAdvanceDays`, `RequirePhoneOtp`, `Active` |

---

## Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI

> **Chuẩn BI Bắt buộc:** Mọi báo cáo có bộ lọc (`Từ ngày – Đến ngày`, `Chi nhánh`, `Loại dịch vụ`, `Khoang`, `KTV`, `CVDV`), hiển thị **KPI Cards + Biểu đồ SVG/Chart + Bảng chi tiết có phân trang 15/25/50 + Drill-down về Lịch hẹn/RO**, và có nút **`Xuất Excel (.xlsx)` (nhiều sheet tổng hợp + chi tiết)** & **`In / Tải PDF`** ngay trên thanh công cụ.

| Mã | Tên Báo cáo BI | Chỉ số KPI & Công thức Tính Toán Chính Xác | Biểu đồ & Drill-down |
|---|---|---|---|
| **R01** | **Báo cáo Công suất & Tỷ lệ Lấp đầy Khoang** (`Bay Utilization`) | • `AvailableBayMinutes` = `(Giờ mở cửa - Giờ nghỉ - CalendarBlock) × ConcurrentCapacity`<br>• `BookedMinutes` = `Σ EstimatedMinutes` các lịch giữ chỗ<br>• `ActualBayMinutes` = `Σ (QcPassedAt - ActualBayStartAt)`<br>• **`Bay Utilization (%) = (BookedMinutes / AvailableBayMinutes) × 100`**<br>• **`Idle Capacity Loss = AvailableBayMinutes - ActualBayMinutes`** | Heatmap theo Khung giờ × Khoang; Bar chart theo Loại khoang; Drill-down danh sách lịch từng khoang |
| **R02** | **Báo cáo Phân bổ & Hiệu suất KTV** (`Technician Efficiency`) | • `ShiftMinutes` = Tổng phút trực thực tế từ `TechnicianShifts`<br>• **`Allocation Rate (%) = (AssignedStdMinutes / ShiftMinutes) × 100`**<br>• **`Technician Efficiency (%) = (StdDurationMinutes / ActualWorkMinutes) × 100`**<br>• **`Rework Rate (%) = (Số ca Fail QC / Tổng ca Done) × 100`** | Stacked Bar: Giờ làm việc vs Giờ trống vs Tăng ca theo KTV; xếp hạng hiệu suất |
| **R03** | **Báo cáo Đúng giờ, Trễ hẹn, Hủy & No-Show** (`Punctuality & No-Show`) | • **`Show-Up Rate (%) = CheckedIn / (Confirmed + CheckedIn + Done + NoShow) × 100`**<br>• **`On-Time Arrival Rate (%) = Count(\|ArrivedAt - PreferredAt\| <= 15p) / CheckedIn × 100`**<br>• **`No-Show Rate (%) = NoShow / TotalConfirmed × 100`**<br>• **`Cancel Rate (%) = Cancelled / TotalBooked × 100`** phân tách theo `FaultAttribution` | Donut nguyên nhân hủy/No-Show; Line trend 30 ngày theo Kênh đặt lịch & CVDV |
| **R04** | **Báo cáo Doanh thu Dự kiến vs Thực tế & Tiền cọc** (`Booked Revenue vs Realized`) | • `TotalEstimatedRevenue` = `Σ EstimatedCost` (Confirmed+CheckedIn+Done)<br>• `TotalRealizedRevenue` = `Σ ActualCost` (từ `MiniDMS` RO Done)<br>• **`ARO (Giá trị TB/lượt) = TotalRealizedRevenue / Count(Done)`**<br>• **`Estimate Variance (%) = ((ActualCost - EstimatedCost) / EstimatedCost) × 100`**<br>• Đối soát: `Tổng Cọc Thu - Cọc Hoàn - Cọc Đã Cấn Trừ` | Dual Bar chart Dự kiến vs Thực tế theo Nhóm dịch vụ; Bảng sai lệch dự toán > 20% |
| **R05** | **Báo cáo Phễu CSKH & Doanh thu Giữ chân** (`Care Retention Funnel`) | • Phễu 5 bước: `Due → Contacted → Booked → CheckedIn → Done`<br>• **`Contact Rate (%) = (Contacted + Booked) / Due × 100`**<br>• **`Conversion Rate (%) = Booked / Contacted × 100`**<br>• **`Recovered Revenue = Σ ActualCost của RO có CareReminderId != null`**<br>• `Overdue Aging`: Quá hạn `1–3 ngày`, `4–7 ngày`, `> 7 ngày` | Funnel Chart 5 tầng; Bar theo Nhân viên CSKH & Loại nhắc (`Maintenance`/`Insurance`/`Warranty`) |
| **R06** | **Báo cáo Thời gian Chờ & SLA Tiếp nhận** (`Wait-Time & SLA`) | • **`Avg Confirm SLA (phút) = Avg(ConfirmedAt - CreatedAt)`** (ngưỡng chuẩn `<= 15p`)<br>• **`Avg Check-in Wait (phút) = Avg(CheckedInAt - ArrivedAt)`** (ngưỡng chuẩn `<= 5p`)<br>• **`SLA Breach Rate (%) = Số lịch vượt ngưỡng / Tổng lịch × 100`** | Histogram phân phối thời gian chờ; Cảnh báo khung giờ kẹt cổng tiếp nhận |
| **R07** | **Báo cáo Sẵn sàng Phụ tùng T-1 / T-2** (`Parts Readiness Risk`) | • `T+1 Confirmed Count` vs `Parts Ready Count` vs `Parts Missing Count`<br>• **`Parts Readiness Rate (%) = Parts Ready / T+1 RequiresParts × 100`**<br>• **`Revenue at Risk = Σ EstimatedCost của lịch thiếu phụ tùng chưa dời`** | Danh sách cảnh báo đỏ cần CVDV xử lý trước 16:00 chiều nay |
| **R08** | **Báo cáo Kiểm toán Ngoại lệ & Tuân thủ Dữ liệu** (`Audit & Compliance`) | • Tổng hợp ca `ManagerOverride` (vượt công suất khoang), `Reopened`, `Dời lịch >= 2 lần`, `Hủy có phạt cọc`<br>• **`Personal Data Consent Rate (%) = Khách đã Consent 2026 / Tổng Khách × 100`**<br>• Tỷ lệ che dữ liệu / ZNS Opt-in | Bảng truy vết AuditLog chi tiết theo User, IP, CorrelationId |

---

## Phần 5: Ma trận Quyền hạn (RBAC), Tự động hóa (SLA) & Tuân thủ Pháp luật VN 2026

### 5.1. Ma trận Phân quyền RBAC (6 Vai trò Chuẩn)

| Nhóm Chức năng / API | Public / Khách | CSR (CSKH) | CVDV (Advisor) | Điều phối Xưởng | Quản đốc / Admin | Bot Hệ thống |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Đặt lịch mới & Xem lịch cá nhân (kèm `phoneLast4`/OTP) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Tự đổi/hủy lịch trước 4h qua Portal | ✓ | ✗ | ✓ | ✗ | ✓ | ✗ |
| Quản lý Nhắc CSKH (`CareReminder`), Log gọi, Convert | ✗ | ✓ | Xem | ✗ | ✓ | ✓ |
| Đóng nhắc CSKH (`Closed` kèm lý do) | ✗ | ✓ | ✗ | ✗ | ✓ | ✗ |
| Xác nhận lịch (`Confirm`) & Check-in sinh RO (`CheckedIn`) | ✗ | ✗ | ✓ | ✓ (Gán khoang/KTV) | ✓ | ✗ |
| Điều phối Gantt, Chuyển khoang/KTV, Duyệt Waitlist | ✗ | ✗ | Xem | ✓ | ✓ | ✗ |
| Ghi đè quá tải khoang / Mở lại lịch đã đóng (`Reopen`) | ✗ | ✗ | ✗ | ✗ | ✓ (Bắt buộc Audit) | ✗ |
| Thu / Hoàn / Phạt tiền cọc đặt lịch | ✗ | ✗ | ✓ (Thu/Cấn trừ) | ✗ | ✓ (Hoàn/Phạt) | ✗ |
| CRUD 12 Màn hình Master Data & Import hàng loạt | ✗ | ✗ | Chỉ xem | Sửa Ca KTV/Khoang | ✓ Toàn quyền | ✗ |
| Xem 8 Báo cáo BI & Xuất Excel/PDF + Xem AuditLog | ✗ | Chỉ R05 | R03, R04, R06 | R01, R02, R06, R07 | ✓ Toàn bộ | ✗ |

### 5.2. 10 Quy tắc Tự động hóa & SLA Engine

1. **`AUTO-01` (Giữ chỗ tạm SoftHold 10 phút):** Khi khách đặt online hoặc chọn khung giờ cần cọc, giữ slot ở trạng thái `SoftHeld` trong 10 phút trên Redis/DB; hết 10 phút không hoàn tất tự động thu hồi slot.
2. **`AUTO-02` (Cảnh báo SLA Xác nhận 15 phút):** Lịch `Requested` quá 15 phút trong giờ hành chính (`07:30–17:30`) chưa xác nhận → đẩy cảnh báo ưu tiên cho CVDV; quá 30 phút → leo thang (Escalate) cho Quản đốc xưởng.
3. **`AUTO-03` (Nhắc lịch 2 lớp T-24h & T-2h):** Background Worker chạy mỗi 10 phút quét lịch `Confirmed` chưa nhắc để bắn Zalo ZNS (fallback SMS Brandname) kèm đường dẫn xác nhận/đổi lịch 1 chạm.
4. **`AUTO-04` (Kiểm tra Phụ tùng T-48h & T-24h):** Tự động đối chiếu `PartsKitCode` qua `MiniParts`; nếu thiếu hàng tạo cảnh báo đỏ trên Dashboard & Báo cáo `R07`.
5. **`AUTO-05` (Quét No-Show Tự động):** Sau `PreferredAt + Dealer.GraceMinutes` (mặc định 30 phút) mà chưa `Arrived/CheckedIn` → tự chuyển `NoShow`, cộng `Customer.NoShowCount`, giải phóng khoang.
6. **`AUTO-06` (Tự động Lấp chỗ từ Danh sách chờ - Waitlist Auto-Backfill):** Sự kiện `AppointmentCancelled` hoặc `AppointmentRescheduled` kích hoạt ngay việc tìm tối đa 3 khách `Waitlisted` cùng ngày & loại dịch vụ, gửi thông báo giữ quyền nhận slot trong 15 phút.
7. **`AUTO-07` (Sinh Nhắc Bảo dưỡng Kỳ tới):** Ngay khi nhận `DoneAt` và `OdometerCurrent`, áp dụng `CareRules` sinh ngay `CareReminder` kỳ tiếp theo (`+180 ngày` hoặc dự phóng km).
8. **`AUTO-08` (Sinh Nhắc Khảo sát Hài lòng CSAT 72h):** Tự động tạo task khảo sát NPS/CSAT sau 72 giờ kể từ khi giao xe thành công.
9. **`AUTO-09` (Cảnh báo Khách rủi ro No-Show cao):** Khách có `NoShowCount >= 2` trong 90 ngày gần nhất tự gắn huy hiệu cảnh báo; bắt buộc xác nhận qua điện thoại hoặc đặt cọc trước khi giữ khoang giờ vàng.
10. **`AUTO-10` (Outbox Sync & Retry):** Mọi sự kiện sang `MiniDMS`, `QinvoiceLite`, `MiniCRM`, ZNS được ghi vào bảng `OutboxEvents` trong cùng transaction DB để đảm bảo không mất dữ liệu khi mạng chập chờn.

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân (01/01/2026):**
   - Form đặt lịch công khai bắt buộc có hộp kiểm **đồng ý chính sách xử lý dữ liệu cá nhân** (ghi `ConsentVersion`, `ConsentAcceptedAt`, IP/kênh).
   - **Vá khẩn cấp lỗ hổng `GET /api/book/{code}`:** Bắt buộc xác thực kèm `phoneLast4` (4 số cuối SĐT) hoặc Token/OTP ngắn hạn; che mờ SĐT (`090***2233`) và ẩn tên đầy đủ trên màn hình công cộng/Kiosk phòng chờ.
   - Hỗ trợ quy trình khách hàng yêu cầu rút lại đồng ý (`ZnsOptIn = false`, ẩn danh hóa dữ liệu cũ hết thời hạn lưu trữ).
2. **Nghị định 91/2020/NĐ-CP về Chống tin nhắn/cuộc gọi rác:**
   - Scheduler gửi ZNS/SMS bắt buộc kiểm tra cửa sổ giờ được phép (`07:30 – 20:30`), bỏ qua khách đã gắn cờ `OptOut`, giới hạn tối đa 3 lần liên hệ/chiến dịch.
3. **Thông tư 78/2021/TT-BTC & NĐ 123 (sửa đổi 2025–2026) về Hóa đơn & Tiền cọc:**
   - Khoản đặt cọc trước sửa chữa ghi nhận qua `BookingDeposits` với trạng thái rõ ràng (`Held -> AppliedToInvoice / Refunded / Forfeited`), đồng bộ sang `QinvoiceLite` để hạch toán và xuất hóa đơn điện tử đúng thời điểm chuyển giao dịch vụ hoặc thu phí phạt vi phạm.
4. **Kiểm soát Rủi ro Đồng bộ & Hạ tầng Render Free 512MB:**
   - **Chống đặt trùng đồng thời (Race Condition):** Sử dụng khóa giao dịch bi quan / Redis Lock theo `(OrgId, DealerId, BayId, Date)` kèm `RowVersion` trên `Appointment` & `ServiceBay`.
   - **Cô lập Multi-Tenant tuyệt đối:** Áp dụng Global Query Filter `HasQueryFilter(x => x.OrgId == _tenant.OrgId)` cho toàn bộ 18 thực thể; loại bỏ `IgnoreQueryFilters()` trên endpoint tra cứu công khai (bắt buộc giải mã tenant hoặc xác thực SĐT).
   - **Loại bỏ nguy cơ OOM 512MB:** Thay `QuestPDF` bằng **`PdfSharpCore`** (0 MB native SkiaSharp), ép font `DejaVu Sans` trên Linux Docker và đặt `DOTNET_GCHeapHardLimit=0x10000000` (256MB cap) trong `Dockerfile`.

---

## Phần 6: Lộ trình Nâng cấp Kỹ thuật (Schema Delta, API, React SPA — Wave 1/2/3)

### 6.1. Delta Cơ sở Dữ liệu (`AppDbContext` — Hỗ trợ kép SQLite & PostgreSQL Neon)

1. **Mở rộng 4 bảng hiện có:**
   - `Appointments`: Thêm `DealerId (FK)`, `CustomerId (FK)`, `VehicleId (FK)`, `ServiceCatalogId (FK)`, `BayId (FK?)`, `EngineerId (FK?)`, `AdvisorId (FK?)`, `CareReminderId (FK?)`, `ChannelCode`, `BufferMinutes`, `PlannedEndAt (DateTime)`, `ArrivedAt`, `WorkStartedAt`, `QcPassedAt`, `ActualCost`, `ActualMinutes`, `OdometerAtBooking`, `DepositAmount`, `DepositStatus`, `PartsPreCheckStatus`, `RescheduleCount`, `RescheduledFromCode`, `ReasonCode`, `RowVersion`.
   - `ServiceBays`: Thêm `DealerId (FK)`, `BayGroup`, `SupportedServiceCodes`, `LiftCapacityTon`, `EvHighVoltageReady`, `MaintenanceStatus`, `NextCalibrationDate`, `SortOrder`.
   - `Engineers`: Thêm `DealerId (FK)`, `Phone`, `Email`, `TeamCode`, `SkillLevel`, `SkillTags`, `CertificationNo`, `CertExpiryDate`, `EfficiencyRate`, `DailyStdMinutes`, `DefaultBayId (FK?)`.
   - `CareReminders`: Thêm `DealerId (FK)`, `CustomerId (FK?)`, `VehicleId (FK?)`, `RuleCode`, `SourceAppointmentId (FK?)`, `AttemptCount`, `LastChannel`, `PromisedDate`, `CloseReasonCode`, `AssignedUserId`.
2. **Bổ sung 14 bảng mới:**
   - **9 bảng Master:** `Dealers`, `ServiceAdvisors`, `Customers`, `Vehicles`, `ServiceCatalogs`, `TechnicianShifts`, `CalendarBlocks`, `ReasonCodes`, `CareRules`, `BookingChannels` (10 bảng tính cả `BookingChannels`).
   - **4 bảng Nghiệp vụ & Hạ tầng:** `WaitlistEntries`, `CareInteractionLogs`, `BookingDeposits`, `AuditLogs`, `OutboxEvents`.
3. **Chỉ mục (Indexes) bắt buộc:**
   - `IX_Appointments_Conflict` trên `(OrgId, DealerId, BayId, PreferredAt, PlannedEndAt)` WHERE `Status IN (SoftHeld, Confirmed, Reminded, Arrived, CheckedIn, InProgress)`.
   - `IX_Appointments_Engineer_Conflict` trên `(OrgId, EngineerId, PreferredAt, PlannedEndAt)`.
   - `IX_Vehicles_Org_Vin` (Unique where Vin is not null), `IX_Customers_Org_Phone` (Unique).

### 6.2. Đặc tả API Endpoints Chuẩn hóa (`/api/v1/...`)

| Nhóm API | Method & Route | Mô tả chức năng chính |
|---|---|---|
| **Public Portal** | `GET /api/v1/public/slots` | Trả về lưới slot 15p khả dụng theo `dealerCode` + `serviceCode` (tính theo `EstimatedMinutes` & `WalkInQuotaPct`) |
| **Public Portal** | `POST /api/v1/public/book` | Đặt lịch kèm kiểm tra đồng ý dữ liệu cá nhân (`consentAccepted: true`), trả mã hẹn + QR |
| **Public Portal** | `GET /api/v1/public/book/{code}?phoneLast4=xxxx` | Tra cứu trạng thái có xác thực 4 số cuối SĐT, tự động che mờ dữ liệu nhạy cảm |
| **Public Portal** | `POST /api/v1/public/book/{code}/reschedule` | Khách tự đổi lịch trước 4h (có kiểm tra `MaxRescheduleCount`) |
| **Điều phối & Lịch** | `GET /api/v1/dispatch/gantt?date=&dealerId=` | Dữ liệu trục Khoang × Thời gian và KTV × Thời gian phục vụ màn hình Gantt Board |
| **Điều phối & Lịch** | `GET /api/v1/appointments` | Danh sách lịch hẹn có phân trang server (`page`, `pageSize=15|25|50`), lọc đa chiều |
| **Hành động Trạng thái** | `POST /api/v1/appointments/{code}/[confirm\|arrive\|checkin\|start-work\|qc\|done\|reschedule\|cancel\|noshow\|reopen]` | Tách biệt rõ 10 chuyển trạng thái có RBAC Policy, ReasonCode và AuditLog |
| **Waitlist & Parts** | `GET/POST /api/v1/waitlist`, `POST /api/v1/waitlist/{id}/claim` | Quản lý hàng chờ và nhận slot trống khi có lịch hủy |
| **Master CRUD (12)** | `GET/POST/PUT/DELETE /api/v1/masters/{dealers\|bays\|engineers\|advisors\|customers\|vehicles\|services\|shifts\|blocks\|reasons\|care-rules\|channels}` | Hỗ trợ chung `page`, `pageSize` (15/25/50), `q`, `sort`, validate FK trước xóa |
| **CSKH & Logs** | `GET/POST /api/v1/care`, `/care/{id}/log-attempt`, `/care/{id}/convert`, `/care/{id}/close` | Quản lý vòng đời nhắc hẹn, nhật ký cuộc gọi/ZNS và chuyển đổi đặt lịch thật |
| **Báo cáo BI (8)** | `GET /api/v1/reports/{bay-utilization\|tech-efficiency\|punctuality-noshow\|revenue-variance\|care-funnel\|sla-wait\|parts-readiness\|audit-compliance}` | Trả số liệu KPI, chuỗi biểu đồ và bảng chi tiết phân trang để drill-down |
| **Xuất File Sống** | `GET /api/v1/export/{resource}.{xlsx\|pdf}` & `GET /api/v1/export/bookings/{code}/slip.pdf` | Sinh `.xlsx` (`ClosedXML`) và `.pdf` (`PdfSharpCore` font `DejaVu Sans` không OOM) cho **toàn bộ 12 Master + 8 Báo cáo + Lịch hẹn** |

### 6.3. Kiến trúc 100% React SPA (`clientapp/`)

Xóa bỏ hoàn toàn tệp HTML tĩnh `wwwroot/index.html` (890 dòng) hiện nay, thay thế bằng kiến trúc **Vite + React 18 + TypeScript**:
- `clientapp/src/components/AppShell.tsx`: Header cố định có sẵn nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trang chủ; Sidebar phân 4 nhóm lớn (*Điều hành Xưởng*, *Danh mục Master Data [12 màn hình]*, *Chăm sóc KH & Waitlist*, *Báo cáo Quản trị BI [8 báo cáo]*) có ô lọc nhanh; Ctrl+K Command Palette.
- `clientapp/src/components/DataTable.tsx`: Component bảng dùng chung toàn app với phân trang chuẩn **`15 / 25 / 50` dòng/trang**, thanh công cụ `Xuất Excel (.xlsx)` / `In / Tải PDF`, sắp xếp cột, không tràn ngang ở `1440×900`.
- `clientapp/src/pages/DispatchGanttPage.tsx`: Bảng Gantt trực quan 2 chế độ xem (**Theo Khoang/Cầu nâng** và **Theo KTV**), hiển thị độ dài khối công việc theo đúng `EstimatedMinutes`, kéo-thả điều chuyển khoang tức thì có cảnh báo xung đột.
- `clientapp/src/pages/AppointmentsPage.tsx` & `AppointmentDrawer.tsx`: Stepper 8 chặng, Modal Check-in sinh RO thật, Modal Dời lịch / Hủy lịch bắt buộc chọn `ReasonCode`, Tab Lịch sử kiểm toán (Audit Trail) & Phụ tùng dự trù.
- `clientapp/src/pages/CareRemindersPage.tsx`: Phễu CSKH + Bảng phân trang + Modal Chuyển đổi lịch hẹn đầy đủ (chọn Chi nhánh, Loại dịch vụ thật, Slot trống thời gian thực, Khoang, KTV) + Drawer nhật ký cuộc gọi & đóng nhắc.
- `clientapp/src/pages/masters/*`: 12 trang Master CRUD đầy đủ 1:1 theo Phần 3.
- `clientapp/src/pages/reports/*`: 8 trang Báo cáo BI chuẩn theo Phần 4.
- `clientapp/src/pages/PublicPortalPage.tsx`: Cổng khách hàng tra cứu (kèm xác thực `phoneLast4`), đặt lịch với lưới slot 15p thật & checkbox đồng ý dữ liệu cá nhân VN 2026.

### 6.4. Kế hoạch Thực thi 3 Làn sóng (Wave 1 / Wave 2 / Wave 3)

| Giai đoạn | Mục tiêu Trọng tâm | Danh sách Đầu việc Cụ thể (Deliverables) | Tiêu chí Nghiệm thu (Definition of Done) |
|---|---|---|---|
| **Wave 1: Nền tảng Chuẩn hóa & Vá Lỗi Lõi** *(Tuần 1–2)* | Loại bỏ HTML tĩnh, vá lỗi trùng lịch & bảo mật | 1. Dựng `clientapp/` (Vite + React + TS), xóa `wwwroot/index.html` vanilla JS cũ; luôn dọn `wwwroot/assets/index-*` trước build.<br>2. Thay `QuestPDF` → **`PdfSharpCore`** + cập nhật `Dockerfile` (`DOTNET_GCHeapHardLimit=0x10000000`, `fonts-dejavu-core`).<br>3. Viết lại `ValidateBayCapacityAsync` & `SlotsAsync` theo dải `[Start, PlannedEndAt)` bước nhảy 15 phút + khóa đồng thời.<br>4. Tạo 5 Master nền tảng (`Dealers`, `Customers`, `Vehicles`, `ServiceCatalogs`, `ReasonCodes`) + chuẩn hóa FK trên `Appointment`.<br>5. Vá bảo mật: `.RequireAuthorization()` cho toàn bộ API nội bộ, RBAC cơ bản, xác thực `phoneLast4` cho Portal công khai, bổ sung `Consent` + `AuditLogs`, bật phân trang `15/25/50` + nút Excel/PDF mọi màn hình. | `npm run build` & `dotnet build -p:LangVersion=12.0` 0 lỗi; xUnit test bao phủ interval conflict 4 giờ; Live Chrome `1440×900` không còn HTML tĩnh, 0 tràn ngang, PDF tiếng Việt đẹp và không OOM. |
| **Wave 2: Điều phối Gantt, Ngoại lệ & CSKH Tự động** *(Tuần 3–4)* | Vận hành xưởng thực tế & tự động hóa SLA | 1. Hoàn thiện 7 Master còn lại (`ServiceAdvisors`, `TechnicianShifts`, `CalendarBlocks`, `CareRules`, `BookingChannels`, nâng cấp `ServiceBays` & `Engineers`).<br>2. Xây dựng màn hình **Gantt Board Khoang & KTV**, kiểm tra trùng ca KTV & kỹ năng.<br>3. Đủ máy trạng thái 11 bước: `Waitlist` + Auto-Backfill, `Reschedule` (có giới hạn & audit), `Arrived -> CheckedIn -> InProgress -> QC -> Done`, `Reopen` (Manager).<br>4. Nâng cấp toàn diện `CareReminder`: Modal Convert đầy đủ, `CareInteractionLogs`, nút `Closed` kèm lý do.<br>5. Chạy Background Service cho SLA 15p, Auto No-Show Sweep & Auto CareRules (`+6T`, `CSAT 72h`). | Kiểm thử luồng hủy lịch tự đẩy thông báo Waitlist; kiểm thử điều chuyển lịch khi khóa bảo trì cầu nâng; 12/12 Master CRUD + Excel/PDF chạy thông suốt. |
| **Wave 3: Quản trị BI & Tích hợp Hệ sinh thái** *(Tuần 5–6)* | Kết nối khép kín & ra quyết định bằng số liệu | 1. Xây dựng đủ **8 Báo cáo BI** (`R01`–`R08`) kèm biểu đồ, drill-down và xuất Excel đa sheet / PDF `PdfSharpCore`.<br>2. Kích hoạt `OutboxEvents` kết nối 2 chiều với `MiniDMS` (sinh RO thật + nhận `ActualCost`/`Odo`), `MiniParts` (Pre-pick T-24h), `MiniVehicle` (VIN/Recall), `QinvoiceLite` (Thu/hoàn/cấn trừ cọc TT78) & Zalo ZNS Gateway.<br>3. Kiểm thử tải & bảo mật toàn diện (Cross-tenant isolation, OOM stress test 20 PDF liên tiếp trên Render 512MB). | 8/8 Báo cáo BI có số liệu đối chiếu khớp DB; Outbox sync RO & Parts pre-pick hoạt động ổn định; Đạt 8/8 tiêu chí Live Audit `100%`. |
