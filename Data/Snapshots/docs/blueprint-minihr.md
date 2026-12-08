# BLUEPRINT KIẾN TRÚC NGHIỆP VỤ & KỸ THUẬT DOANH NGHIỆP: MINIHR

**Phân hệ & Miền nghiệp vụ:** Hệ thống Quản trị Nguồn nhân lực & Tiền lương Doanh nghiệp Việt Nam — Sơ đồ Tổ chức, Ca kíp & Chấm công, Nghỉ phép & OT, Bảng lương Chuẩn Thuế TNCN & BHXH 2024–2026, Hoa hồng Kinh doanh & Hiệu suất Kỹ thuật viên (KTV)  
**Khung pháp lý & Quy chuẩn áp dụng:** Bộ luật Lao động 45/2019/QH14; Luật Bảo hiểm xã hội 41/2024/QH15 (hiệu lực từ 01/07/2025, vận hành trọn năm 2026); Luật Việc làm & Luật BHYT sửa đổi; Nghị định 74/2024/NĐ-CP & khung lương tối thiểu vùng / mức tham chiếu cập nhật 2026; Luật Thuế TNCN & Nghị quyết điều chỉnh giảm trừ gia cảnh / biểu thuế tham số hóa theo hiệu lực; Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu cá nhân  
**Kiến trúc đích:** **100% Pure React SPA** (`clientapp/` — Vite + React) + **.NET 8 Web API** + PostgreSQL (Neon / Schema `minihr`) / SQLite + Redis Cache + `ClosedXML` (`.xlsx`) + `PdfSharpCore` (`.pdf` thuần managed C#, 0 MB native SkiaSharp, an toàn Render Free 512MB)  
**Chuẩn đối sánh (Benchmark 2026):** MISA AMIS HRM, Base HRM, SAP SuccessFactors, Odoo HR Enterprise, KiotViet / Sapo Payroll  

---

## MỤC 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN TOÀN DIỆN (FORENSIC CODEBASE AUDIT)

### 1.1. Kiểm kê chính xác mã nguồn thực tế (`MiniHR`)

Qua đọc và kiểm toán trực tiếp toàn bộ mã nguồn thực tế của ứng dụng `MiniHR` (`Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/Seeder.cs`, `Data/TenantContext.cs`, `Controllers/ApiV1Controller.cs`, `Controllers/Controllers.cs`, `Controllers/ExportController.cs`, `Services/HrService.cs`, `Services/HrExportService.cs`, `Services/FleetObs.cs`, `Program.cs`, `MiniHR.csproj`, `Dockerfile`, `clientapp/src/*`, `Views/*`, `MiniHR.Tests/*`), hiện trạng hệ thống được thống kê chính xác như sau:

| Thành phần kiến trúc | Số lượng thực tế | Chi tiết chính xác đã xác minh trong mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`Models/Entities.cs` & `AppDbContext.cs`)** | **7** (+ 4 enums) | 1. `Org` (`Id, Name, ApiKey, CreatedAt`)<br>2. `Department` (`Id, OrgId, Code, Name`)<br>3. `Employee` (`Id, OrgId, Code, FullName, Position, DepartmentId, Phone, Email, JoinDate, BaseSalary, AnnualLeaveDays, Status`)<br>4. `LeaveRequest` (`Id, OrgId, EmployeeId, Type, FromDate, ToDate, Reason, Status, CreatedAt`, ignored computed `Days`)<br>5. `PayrollRun` (`Id, OrgId, Period, CreatedAt, Closed`, ignored computed `Total`)<br>6. `PayrollLine` (`Id, OrgId, RunId, EmployeeId, EmployeeName, BaseSalary, Allowance, Deduction`, ignored computed `Net`)<br>7. `Attendance` (`Id, OrgId, EmployeeId, EmployeeName, WorkDate, CheckIn, CheckOut, Status, Note`, ignored computed `WorkHours`)<br>*Enums:* `EmpStatus` (Active/OnLeave/Resigned), `LeaveType` (Annual/Sick/Unpaid/Maternity), `LeaveStatus` (Pending/Approved/Rejected), `AttendanceStatus` (Present/Late/Absent/Leave) |
| **API JSON Endpoints (`Program.cs`, `ApiV1Controller.cs`, `ExportController.cs`)** | **28** | **5 Minimal API (`Program.cs`):** `GET /healthz`, `GET /api/headcount`, `POST /api/orgs/register`, `POST /api/import/departments`, `POST /api/import/employees`.<br>**20 endpoints `/api/v1/*` (`ApiV1Controller.cs`):** `GET dashboard`, `GET orgs`, `GET/POST departments`, `GET/GET{id}/POST/PUT employees`, `GET/POST leaves`, `POST leaves/{id}/approve`, `GET/GET{id}/POST payrolls`, `POST payrolls/{id}/close`, `GET payrolls/{id}/export` (CSV), `GET attendances`, `GET attendance-summary`, `POST attendances/{employeeId}/checkin`, `POST attendances/{employeeId}/checkout`.<br>**3 endpoints Export (`ExportController.cs`):** `GET /api/v1/export/hr.xlsx`, `GET /api/v1/export/hr.pdf`, `GET /api/v1/export/employees/{id}/payslip.pdf`. |
| **Màn hình React SPA (`clientapp/src/App.jsx`, `HashRouter` ở `main.jsx`)** | **6** (+ 5 Drawer, 2 Modal) | **6 route chính:**<br>1. `/` (`Dashboard`): 4 thẻ KPI, 1 BarChart quân số phòng ban, 1 DonutChart chuyên cần, bảng đơn nghỉ phép chờ duyệt (`LeaveDrawer`)<br>2. `/employees` (`Employees`): bảng danh sách nhân viên lọc theo tên/mã/SĐT & phòng ban + `EmpDrawer` + `EmpForm`<br>3. `/departments` (`Departments`): tạo mới & danh sách phòng ban + Drawer nhân sự phòng ban<br>4. `/attendance` (`Attendance`): 3 KPI + danh sách nhân viên chấm vào/ra trong ngày + Drawer nhật ký công tháng<br>5. `/leaves` (`Leaves`): danh sách đơn phép lọc theo trạng thái + `LeaveDrawer` + `LeaveForm`<br>6. `/payrolls` (`Payrolls`): chạy kỳ lương theo tháng & danh sách kỳ lương + `PayrollDrawer` (xem chi tiết, chốt sổ, xuất CSV/XLSX/PDF)<br>*Tiện ích:* `CommandPalette` (`Ctrl+K`), nút `Xuất Excel (.xlsx)` & `In / Tải PDF` trên `subbar` chung. |
| **Razor Views & MVC Controllers kế thừa (`Views/` & `Controllers/Controllers.cs`)** | **12** `.cshtml` / **6** MVC Controllers | Vẫn tồn tại & được map qua `app.MapControllerRoute`: `Views/Shared/_Layout.cshtml`, `_ViewImports.cshtml`, `_ViewStart.cshtml`, `Home/Index.cshtml`, `Dept/Index.cshtml`, `Employee/Index.cshtml`, `Employee/Create.cshtml`, `Employee/Detail.cshtml`, `Leave/Index.cshtml`, `Payroll/Index.cshtml`, `Payroll/Detail.cshtml`, `Org/Index.cshtml`; kèm `LegacyController`, `DeptController`, `EmployeeController`, `LeaveController`, `PayrollController`, `OrgController`. `MiniHR.csproj` vẫn cài `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation`. **Đặc biệt:** chức năng tạo/chuyển đổi đơn vị `Org` chỉ có ở Razor `/Org`, **chưa có màn hình trong React SPA**. |
| **Chức năng Xuất tệp (`HrExportService.cs`)** | **3** | • `ExportExcelAsync` (`ClosedXML`): 5 sheet (`Nhân viên`, `Phòng ban`, `Nghỉ phép`, `Bảng lương`, `Chấm công` giới hạn `Take(500)`).<br>• `ExportSummaryPdfAsync` (`QuestPDF`): báo cáo tổng hợp quân số phòng ban + toàn bộ nhân viên + kỳ lương gần nhất.<br>• `ExportEmployeePayslipPdfAsync` (`QuestPDF`): phiếu lương 1 trang A4 (`DejaVu Sans` trên Linux).<br>• **Thiếu hoàn toàn:** D02-LT BHXH, 05/KK-TNCN, File UNC chi lương ngân hàng, xuất bảng lương theo đúng kỳ đang chọn. |
| **Dữ liệu Seed (`Data/Seeder.cs`)** | **11 PB · 28 NV · 13 Phép · 12 Công · 5 Kỳ lương** | Khởi tạo công ty mẫu `VinaCore HR` với 11 phòng ban (`BGD, KD, TMDT, DV, KHO, XNK, KT, PL, CSKH, NS, CNTT`), 28 nhân viên (`NV0001..NV0028`) và 5 kỳ lương gần nhất. |
| **Unit Tests (`MiniHR.Tests/`)** | **12** | 9 tests trong `HrServiceTests.cs` + 3 tests trong `ExportTests.cs`. |

### 1.2. Đánh giá điểm trưởng thành nghiệp vụ hiện tại: **`3.2 / 10`**

| Trụ cột đánh giá (Benchmark Enterprise VN 2026) | Điểm /10 | Cơ sở chứng minh trực tiếp từ mã nguồn |
|---|---:|---|
| **1. Hồ sơ Nhân sự, Tổ chức & Hợp đồng (Core HR)** | **2.5** | `Employee` mới có 10 trường dữ liệu cơ bản (thiếu CCCD, MST, BHXH, tài khoản ngân hàng, loại hợp đồng, người phụ thuộc, vùng lương). `Department` chỉ có `Code` và `Name`, không vẽ được Org Chart cha–con và thiếu Sửa/Xóa. |
| **2. Chấm công, Ca làm việc & Quản lý OT** | **2.0** | `Attendance` hardcode giờ đi muộn `08:30` (`HrService.cs:159`), chưa có Ca làm việc (`WorkShift`), Phân ca, Đăng ký OT (`150%/200%/300%`), Giải trình quên chấm công hay chống chấm công hộ. Bị lỗi nghiêm trọng lệch múi giờ `UTC` vs `UTC+7` trên Linux Docker (`DateTime.Today` / `DateTime.Now`). |
| **3. Nghỉ phép Thông minh & Sổ cái Phép** | **2.5** | Đếm `Days` cộng cả Chủ nhật/Lễ Tết (`(ToDate - FromDate).Days + 1`), không hỗ trợ nghỉ nửa ngày (`0.5`), không kiểm tra trùng ngày (`Overlap`), không kiểm tra số phép tồn trước khi nộp, không cho phép hủy đơn đã duyệt hoặc cộng phép thâm niên. |
| **4. Động cơ Tính lương, BHXH & Thuế TNCN** | **2.0** | **`HrService.RunPayrollAsync` tính sai hoàn toàn so với `Seeder.cs`**: bỏ qua trần BHXH `46.800.000đ`, bỏ qua trần BHTN vùng, gán `Allowance = 0`, **không tính thuế TNCN**, không tách phần Doanh nghiệp đóng (`21.5% + 2% KPCĐ`), bỏ qua nhân viên `OnLeave`, có thể sinh `Net` âm khi vắng >= 24 ngày. |
| **5. Hoa hồng Sales & Hiệu suất KTV Xưởng** | **0.0** | Dữ liệu mẫu có khối Kinh doanh TMĐT (`TMDT`) và Xưởng Dịch vụ (`DV`), nhưng hệ thống hoàn toàn không có thực thể hay công thức tính hoa hồng doanh số thuần (trừ hoàn COD) và lương sản phẩm KTV. |
| **6. Máy trạng thái, Phê duyệt & Mở lại/Điều chỉnh** | **2.0** | Nghỉ phép chỉ duyệt 1 cấp; Bảng lương chỉ có 1 cờ `Closed` một chiều, không có trạng thái kiểm soát đa bước và không có quy trình Mở lại / Bù trừ (`Reversal/Retro`) kèm Audit Trail. |
| **7. Báo cáo Quản trị, Tuân thủ (BHXH/Thuế) & BI** | **3.5** | Có 2 biểu đồ cơ bản trên Dashboard và 3 file export tổng quát, nhưng thiếu toàn bộ biểu mẫu pháp quy (`D02-LT`, `05/KK-TNCN`, `05/QTT-TNCN`), thiếu bảng kê chuyển khoản ngân hàng UNC và báo cáo BI Turnover/OT/Cost. |
| **8. Bảo mật, RBAC, Phân trang & Pure React SPA** | **4.5** | React SPA dùng Drawer/Palette mượt, nhưng thiếu hoàn toàn `[Authorize]`/RBAC (ai cũng xem & sửa lương được!), thiếu phân trang `15/25/50` trên cả 5 bảng, còn 12 `.cshtml` legacy, 68 lớp CSS tiền tố cũ trong `App.jsx`/`styles.css`, và dùng `QuestPDF` rủi ro OOM trên Render 512MB. |

---

### 1.3. Chẩn đoán tàn khốc 11 lỗ hổng nghiệp vụ & lỗi kỹ thuật trọng yếu

1. **Lệch pha nghiêm trọng & Sai công thức tính lương giữa `HrService.RunPayrollAsync` và `Seeder.cs`:**
   - Trong `Data/Seeder.cs` (dòng 218–260), dữ liệu bảng lương 5 tháng gần nhất áp dụng phụ cấp `1.200.000đ – 2.500.000đ`, trần BHXH `46.800.000đ` (`20 × 2.340.000đ`), giảm trừ gia cảnh `11.000.000đ + 4.400.000đ/người phụ thuộc` và thuế TNCN lũy tiến 7 bậc.
   - Nhưng khi vận hành thực tế qua `HrService.RunPayrollAsync()` (`Services/HrService.cs` dòng 109–134), hệ thống chạy công thức thô sơ: `Allowance = 0`, `Deduction = Math.Round((e.BaseSalary / 26m) * (unpaidDays + absentDays) + e.BaseSalary * 0.105m, 0)`.
   - Hậu quả kép: **(a)** Không tính Thuế TNCN (`PIT = 0`) cho nhân viên thu nhập cao (như Giám đốc 52M, Kỹ sư 28M); **(b)** Không áp trần BHXH `46.8M` (người lương 52M bị trừ thừa 10.5% trên 5.2M vượt trần); **(c)** Không phân biệt trần BHTN theo Lương tối thiểu vùng; **(d)** Mất trắng toàn bộ phụ cấp ăn ca/xăng xe/trách nhiệm khi chạy kỳ lương thật; **(e)** Nếu nhân viên vắng >= 24 ngày trong tháng (`24/26 + 0.105 = 102.8%`), `Net` bị âm!
2. **Bỏ sót Nhân viên `OnLeave` & Sai logic Nghỉ không lương vắt qua 2 tháng (`HrService.cs` dòng 116–126):**
   - `RunPayrollAsync` chỉ lọc `e.Status == EmpStatus.Active`. Nhân viên đang ở trạng thái `OnLeave` (như `NV0008` nghỉ thai sản, `NV0027` nghỉ ốm) bị loại hoàn toàn khỏi bảng lương — dẫn đến kế toán không ghi nhận được danh sách người nghỉ chế độ để làm thủ tục giảm BHXH (`D02-LT`) hoặc trả phần phụ cấp/lương ngày công còn lại nếu mới nghỉ giữa tháng!
   - Bộ lọc `l.FromDate >= monthStart && l.FromDate < monthEnd` cộng toàn bộ `l.Days` vào tháng có ngày bắt đầu: đơn nghỉ từ `29/01` đến `03/02` (6 ngày) bị trừ cả 6 ngày vào lương tháng 1, và tháng 2 bị trừ 0 ngày!
3. **Lỗi Múi giờ Hệ thống (`DateTime.Now` / `DateTime.Today`) trên Container Linux Docker UTC:**
   - Toàn bộ `HrService.cs` (`CheckInAsync`, `CheckOutAsync`), `Program.cs`, `Seeder.cs` và `HrExportService.cs` sử dụng `DateTime.Now` và `DateTime.Today`.
   - Khi triển khai trên Render Linux (`UTC`), mốc `08:30` giờ địa phương thực chất là `15:30` giờ Việt Nam (`UTC+7`)! Nhân viên đi làm lúc `10:00` sáng VN (`03:00 UTC`) vẫn được ghi nhận **"Đúng giờ"**, còn người chấm lúc `17:30` bị đánh **"Đi muộn"**, và `WorkDate = DateTime.Today` nhảy sang ngày mới vào lúc `07:00` sáng VN! Đây là lỗi vận hành chí mạng đối với hệ thống chấm công Việt Nam.
4. **Chấm công mù ca làm việc (`08:30` cứng) & Lỗ hổng Index Check-in kép:**
   - `HrService.cs` dòng 159 hardcode `now.TimeOfDay > new TimeSpan(8, 30, 0)`, bất chấp dữ liệu thực tế có ca xưởng 07:50 (`NV0014`), ca kho Thủ Đức, và ca livestream chiều–tối (`NV0024` vào 09:10–18:30).
   - `AppDbContext.cs` dòng 46 chỉ khai báo `e.HasIndex(x => new { x.OrgId, x.EmployeeId, x.WorkDate })` **không có `.IsUnique()`**: hai request check-in đồng thời có thể tạo 2 dòng công trùng trong 1 ngày.
   - Không có `CheckOut` bổ sung cho ngày hôm qua (quên chấm ra là kẹt vĩnh viễn), không có đơn Giải trình công, không có đơn Làm thêm giờ (OT), và nhân viên `Resigned` vẫn gọi API chấm công được!
5. **Động cơ Nghỉ phép tính sai ngày công thực & thiếu Sổ cái Phép:**
   - `LeaveRequest.Days` (`Entities.cs:55`) tính `(ToDate.Date - FromDate.Date).Days + 1` bao gồm cả Chủ nhật và Lễ Tết.
   - `ApproveLeaveAsync` trừ thẳng vào `Employee.AnnualLeaveDays` bằng `Math.Max(0, ...)` nên che giấu tình trạng nộp vượt phép, không lưu lịch sử biến động (phép tồn năm trước, phép thâm niên 5 năm +1 ngày theo Điều 114 BLLĐ 2019), không chặn đơn trùng ngày (`Overlap`), và không có cơ chế Hủy đơn đã duyệt để hoàn trả phép.
6. **Thiếu hoàn toàn Phần Doanh nghiệp đóng (Employer Cost `21.5% + 2%`) & Hoa hồng Sales/KTV:**
   - `PayrollLine` chỉ có 3 con số (`BaseSalary, Allowance, Deduction`), không tính được Tổng chi phí nhân sự thực tế (Cost to Company) cho Giám đốc/Kế toán và không có cấu trúc nhận dữ liệu doanh số từ `MiniSales`/`DropshipOpsVN` hay giờ công sửa chữa từ `MiniService`.
7. **Race Condition khi Tự sinh Mã (`PBxx`, `NVxxxx`) & Thiếu Kiểm soát CRUD:**
   - `HrService.cs` dòng 42 & 61 dùng `await db.Departments.CountAsync() + 1` và `await db.Employees.CountAsync() + 1` để sinh mã. Nếu 2 nhân sự được tạo đồng thời hoặc có bản ghi bị xóa trước đó, hàm này sinh mã trùng và văng lỗi `Unique Constraint` từ PostgreSQL/SQLite.
   - `Departments`, `Leaves`, `Attendances`, `PayrollLines` thiếu hoàn toàn API & UI `PUT/DELETE/Void`.
8. **Chốt Bảng lương là Cổng một chiều (`Closed = true`) không có Kiểm toán & Mở lại (`Reversal`):**
   - Không có quy trình kiểm tra 4 mắt (`Maker -> Reviewer -> FinanceApprover -> Lock`), không khóa dữ liệu công/phép khi đang chạy lương, và khi chốt nhầm thì hệ thống bị đóng băng hoàn toàn không có đường lùi có kiểm soát (`Reopen` / `Retroactive Adjustment`).
9. **Hổng Bảo mật Hoàn toàn (Không Authentication, Không RBAC, Nguy cơ IDOR):**
   - `ApiV1Controller.cs` và `ExportController.cs` không có `[Authorize]`. Bất kỳ ai gọi `GET /api/v1/payrolls/1` hoặc `GET /api/v1/export/employees/9/payslip.pdf` hoặc `PUT /api/v1/employees/9` đều xem được lương Giám đốc, tự tăng lương cho mình, chốt bảng lương hoặc chấm công hộ người khác.
   - Không lưu `AuditLog` khi chỉnh sửa lương cơ bản, duyệt phép hay chốt lương.
10. **Vi phạm Tiêu chuẩn Pure React SPA, Phân trang & Hiển thị Nút Export:**
    - Vẫn còn **12 file `.cshtml`** và **6 MVC Controllers** thừa; màn hình quản lý đa đơn vị `Org` bị bỏ lại ở Razor `/Org` thay vì đưa vào React SPA.
    - Toàn bộ 5 bảng danh sách trong React (`Employees`, `Departments`, `Attendance`, `Leaves`, `Payrolls`) **thiếu phân trang `15 / 25 / 50`**, trang `Attendance` xả tới 500 dòng một lần; trang `Departments`, `Leaves`, `Attendance` thiếu nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên toolbar trang.
    - `App.jsx` (24 chỗ) và `styles.css` (44 chỗ) vẫn giữ tiền tố CSS kế thừa cũ (cần đổi sang `hr-*`).
11. **Rủi ro Tràn RAM (OOM) trên Render Free 512MB:**
    - `MiniHR.csproj` dùng `QuestPDF` (phụ thuộc thư viện native `SkiaSharp`), trong khi `Dockerfile` chưa có `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
    - `Program.cs` chạy `await Seeder.SeedAsync(...)` đồng bộ trước khi `app.Run()`, có thể làm chậm thời gian bind port khiến `/healthz` bị timeout khi cold-start trên Render nếu DB chậm.

---

## MỤC 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS & STATE MACHINES)

### 2.1. Sơ đồ Luồng Nghiệp vụ Khép kín từ Tuyển dụng đến Chi lương & Tuân thủ

```mermaid
flowchart TD
    M0["1. Thiết lập Master Data & Chính sách VN 2026\n(Pháp nhân, Chi nhánh Vùng I-IV, Ca kíp, Biểu Thuế/BHXH theo hiệu lực)"] --> E0["2. Tiếp nhận & Ký Hợp đồng Lao động\n(Thử việc 85% -> Chính thức -> Phụ lục / Tái ký)"]
    E0 -->|Đẩy ký điện tử| SIGN["Tích hợp MiniSign\n(HĐLĐ, QĐ Lương, Cam kết 08/CK-TNCN)"]
    E0 --> T1["3. Phân ca & Chấm công Đa kênh\n(GPS / QR / Wifi / Máy công -> CheckIn/Out theo Múi giờ VN)"]
    E0 --> L1["4. Đơn Nghỉ phép / Giải trình công / Đăng ký OT\n(Trừ cuối tuần & Lễ, 0.5 ngày, Check Overlap & Trần OT)"]

    L1 --> A1{"Kiểm tra Điều kiện & Định tuyến"}
    A1 -->|Chờ Duyệt Cấp 1| A2["Trưởng Bộ phận Duyệt\n(SLA 24h -> Nhắc & Leo thang Backup/HR)"]
    A2 -->|Từ chối| A3["Rejected\n(Ghi lý do + Thông báo nhân viên)"]
    A2 -->|Duyệt C1| A4{"Nghỉ > 3 ngày, Nghỉ KL,\nThai sản hoặc Đơn OT?"}
    A4 -->|Có| A5["HR / Giám đốc Duyệt Cấp 2\n(SLA 48h)"]
    A4 -->|Không| A6["Approved -> Cập nhật Sổ cái Phép & Bảng công"]
    A5 -->|Duyệt C2| A6
    A6 -->|NV Xin hủy trước kỳ khóa công| A7["Cancelled / Revoked\n(Hoàn trả ngày phép vào Sổ cái)"]

    C1["Doanh số Thực thu sau hoàn COD\n(MiniSales / DropshipOpsVN / MiniShowroom)"] --> CM["5. Động cơ Hoa hồng Sales & KPI KTV\n(Bậc doanh số lũy tiến + Giờ công chuẩn KTV)"]
    C2["Lệnh sửa chữa & Billable Hours\n(MiniService)"] --> CM
    CM -->|Quản lý & Kế toán đối soát| CM1["CommissionBatch: FinanceApproved"]

    T1 --> P0["6. Khóa công & Đơn từ Kỳ lương (TimeFrozen)"]
    A6 --> P0
    CM1 --> P0

    P0 --> P1["7. Động cơ Tính lương Chuẩn VN 2024-2026\n(Gross Pro-rata + OT chịu/miễn thuế + Hoa hồng + Phụ cấp\n- BHXH/BHYT trần 20xLCS - BHTN trần 20xLTTV - TNCN)"]
    P1 --> P2["Calculated\n(Gồm phần NSDLĐ 21.5% + 2% KPCĐ)"]
    P2 --> P3["C&B Rà soát & Kế toán Đối chiếu\n(Reviewed -> FinanceApproved)"]
    P3 --> P4["Chốt sổ Kỳ lương (Locked)\nTạo Snapshot bất biến"]

    P4 -->|Phát hiện sai sót sau chốt| RV1["Yêu cầu Mở lại / Điều chỉnh\n(ReopenRequested -> GĐ & KTT đồng duyệt)"]
    RV1 -->|Chưa chi tiền| P1
    RV1 -->|Đã chi ngân hàng| RV2["Giữ nguyên kỳ cũ, sinh PayrollAdjustment\n(Truy lĩnh/Truy thu) sang kỳ T+1 + AuditLog"]

    P4 --> OUT1["8a. Xuất File UNC / VietQR Ngân hàng\n(Trạng thái Disbursed)"]
    P4 --> OUT2["8b. Phát hành Payslip PDF Bảo mật\n(Cổng ESS / Ký nhận MiniSign)"]
    P4 --> OUT3["8c. Báo cáo D02-LT BHXH, 05/KK-TNCN\n& Đẩy Bút toán sang Kế toán (QinvoiceLite)"]
```

### 2.2. Ma trận Máy trạng thái (State Machines) các Thực thể Vận hành Cốt lõi

| Thực thể Aggregate | Vòng đời Trạng thái (States) | Điều kiện Chuyển trạng thái (Transition Guards) | Xử lý Ngoại lệ & Bất biến Dữ liệu |
|---|---|---|---|
| **1. `Employee` (Hồ sơ Nhân sự)** | `Preboarding` → `Probation` → `Active` ↔ `OnLeaveLongTerm` → `Offboarding` → `Resigned` | • `Preboarding → Probation/Active`: Đã có ít nhất 1 `EmploymentContract` trạng thái `Active` hoặc `Signed`, đủ CCCD/MST/TK Ngân hàng (cảnh báo nếu thiếu).<br>• `Active → OnLeaveLongTerm`: Khi có đơn nghỉ Thai sản / Ốm đau / Không lương >= 14 ngày làm việc liên tiếp đã duyệt.<br>• `Offboarding → Resigned`: Hoàn tất `OffboardingChecklist` (bàn giao tài sản, khóa tài khoản SSO, chốt công & phép tồn). | • **Cấm xóa vật lý** nhân viên đã có công, đơn phép hoặc dòng lương; chỉ chuyển `Resigned` và vô hiệu hóa chấm công.<br>• Nếu tái tuyển dụng (Re-hire): tạo Hợp đồng mới & chuyển về `Active` (giữ nguyên mã NV hoặc cấp mã mới theo cấu hình). |
| **2. `EmploymentContract` (Hợp đồng Lao động)** | `Draft` → `PendingSign` → `Active` → `ExpiringSoon` → `Renewed` / `Expired` / `Terminated` | • `Draft → PendingSign`: Đủ `ContractNo`, `ContractType`, `StartDate`, `BaseSalary > 0`, `InsuranceSalary >= MinWageRegion`. Nếu là Hợp đồng Xác định thời hạn lần thứ 3 liên tiếp → **chặn lưu**, bắt buộc chọn `Indefinite`.<br>• `Active → ExpiringSoon`: Job nền đánh dấu khi `EndDate - Today <= 30 ngày`.<br>• `Terminated`: Bắt buộc nhập `TerminationDate`, `TerminationReason` & số Quyết định nghỉ việc. | • Tại một thời điểm, mỗi nhân viên chỉ có tối đa **1 hợp đồng chính đang `Active`** (phụ lục trỏ về `ParentContractId`).<br>• Phụ lục tăng lương có `EffectiveDate` giữa tháng tự động tách lương kỳ đó thành **2 giai đoạn (Split-period Pro-rata)** trước và sau ngày hiệu lực! |
| **3. `Attendance` (Chấm công ngày)** | `Scheduled` → `CheckedIn` → `Present` / `Late` / `EarlyLeave` / `MissingPunch` / `Absent` / `OnPaidLeave` / `Holiday` → `Locked` | • `CheckedIn`: Theo `ShiftSchedule` của ngày `WorkDate` (múi giờ `Asia/Ho_Chi_Minh`). Chỉ nhân viên `Probation/Active` mới được chấm.<br>• `CheckedIn → Present/Late`: So sánh `CheckIn` với `Shift.StartTime + GraceLateMinutes`.<br>• `MissingPunch`: Job `04:00` sáng hôm sau gắn cờ nếu có `CheckIn` mà không có `CheckOut`.<br>• `Locked`: Khi kỳ lương chuyển sang `TimeFrozen`. | • **Unique Index `(OrgId, EmployeeId, WorkDate, ShiftId)`** chống bấm đúp.<br>• Ca đêm vắt qua 00:00 vẫn neo vào `ShiftDate` của giờ bắt đầu ca.<br>• Mọi sửa tay sau giải trình phải giữ nguyên `RawCheckIn`/`RawCheckOut` và lưu `CorrectionId`. |
| **4. `AttendanceCorrection` (Giải trình Chấm công)** | `Draft` → `PendingManager` → `Approved` / `Rejected` / `Cancelled` | • `Draft → PendingManager`: Thuộc kỳ chưa `TimeFrozen`; số lần giải trình trong tháng `<= Org.MaxCorrectionsPerMonth` (mặc định 3 lần, vượt ngưỡng đẩy thêm cấp `HRDirector`).<br>• `PendingManager → Approved`: `ApproverId != EmployeeId`. Tự động cập nhật `Attendance` & tính lại `WorkHours`. | • Nếu đơn gửi cho ngày đã `Locked` kỳ lương → chuyển sang luồng `RetroAdjustment` kỳ kế tiếp chứ không sửa lùi kỳ đã chốt. |
| **5. `OvertimeRequest` (Đăng ký Làm thêm giờ)** | `Draft` → `PendingManager` → `PendingHR` → `Approved` / `Rejected` / `Cancelled` | • Kiểm tra tổng `YTD_OT_Hours + RequestHours <= 200h` (hoặc `300h` nếu `Org.AllowExtendedOt300h = true`) và `Month_OT_Hours <= 40h`. Vượt ngưỡng → cảnh báo đỏ & yêu cầu `HRDirector` duyệt.<br>• `Approved`: Ghi nhận đối chiếu với log `CheckOut` thực tế (`PayableOT = Min(RegisteredOT, ActualPunchOT)`). | • Cho phép nhân viên chọn hình thức chi trả: **Tính tiền OT (`150%/200%/300%`)** hoặc **Quy đổi Nghỉ bù (`CompOffBalance`)**. |
| **6. `LeaveRequest` (Đơn Nghỉ phép)** | `Draft` → `PendingL1` → `PendingL2` → `Approved` → `Cancelled` / `Revoked` / `Rejected` | • `Draft → PendingL1`: `ToDate >= FromDate`; kiểm tra **không trùng ngày (`Overlap`)** với đơn `Pending/Approved` khác; đếm `ActualLeaveDays` loại trừ ngày nghỉ tuần & `HolidayCalendar` (hỗ trợ `0.5` ngày); kiểm tra `LeaveBalance.RemainingDays >= ActualLeaveDays` nếu là Phép năm/Nghỉ bù.<br>• `PendingL1 → PendingL2`: Bắt buộc nếu `ActualLeaveDays > 3` hoặc `Type in (Unpaid, Maternity, Sick>=3d)`.<br>• `Approved → Revoked`: Cho phép hủy trước ngày nghỉ hoặc khi chưa khóa công, tự động cộng hoàn lại vào `LeaveLedgerEntries`. | • Đơn vắt qua 2 tháng tự động sinh bảng phân bổ `LeaveMonthAllocations (Period, DaysInPeriod)` để trừ lương & hạch toán đúng từng kỳ.<br>• Khi `Approved`: tự động điền trạng thái `OnPaidLeave` / `UnpaidLeave` vào `Attendances` cho các ngày tương ứng. |
| **7. `CommissionBatch` (Kỳ đối soát Hoa hồng Sales & KTV)** | `Collecting` → `PendingOpsReview` → `OpsVerified` → `FinanceApproved` → `LockedInPayroll` / `ClawbackAdjusted` | • `OpsVerified`: Trưởng KD / Quản đốc Xưởng kiểm tra không có đơn ảo hoặc RO lỗi bảo hành.<br>• `FinanceApproved`: Kế toán đối chiếu khớp doanh thu đã thu tiền (COD settled) từ `MiniSales`/`DropshipOpsVN`/`MiniService`. | • Hoàn hàng / Hủy đơn ở kỳ `T+1` của đơn đã trả hoa hồng ở kỳ `T` tự động sinh dòng âm `Clawback` trừ vào kỳ `T+1`. |
| **8. `PayrollRun` (Kỳ Bảng lương)** | `Draft` → `TimeFrozen` → `Calculated` → `Reviewed` → `FinanceApproved` → `Locked` → `Disbursed` *(+ Ngoại lệ `ReopenRequested`)* | • `Draft → TimeFrozen`: Kiểm tra không còn đơn `Pending` quá hạn SLA của kỳ (hoặc xác nhận chốt cắt kỳ).<br>• `TimeFrozen → Calculated`: Chạy đồng bộ công, phép, OT, hoa hồng, phụ cấp, BHXH/BHTN/TNCN.<br>• `Reviewed → FinanceApproved`: **Maker ≠ Checker** (`CBSpecialist` chạy tính ≠ `Accountant`/`Director` duyệt chi).<br>• `Locked → Disbursed`: Khớp tổng `BankTransferBatch + CashPay == TotalNet`. | • **Cấm tuyệt đối sửa trực tiếp khi `Locked` hoặc `Disbursed`.**<br>• `ReopenRequested` bắt buộc nhập lý do >= 20 ký tự, có 2 chữ ký (`HRDirector` + `Accountant/Admin`) và ghi `AuditLog`; nếu đã `Disbursed` thì sinh phiếu `PayrollAdjustment` bù trừ ở kỳ sau. |

---

### 2.3. Chi tiết 7 Luồng Nghiệp vụ Cốt lõi & Handoff Liên Ứng dụng

#### Luồng 1: Tuyển dụng → Onboarding → Quản lý Hợp đồng & Biến động Lương
1. **Khởi tạo Hồ sơ & Hợp đồng đầu tiên:** Khi tiếp nhận nhân sự mới, HR tạo hồ sơ `Employee` (gán `WorkLocation`, `Department`, `JobPosition`, `ManagerId`, `DefaultShiftId`) và tạo `EmploymentContract` loại `Probation` (thời hạn tối đa 60 ngày đối với trình độ CĐ/ĐH trở lên, 30 ngày với TC/CNKT, 6 ngày với lao động khác theo Điều 25 BLLĐ 2019; mức lương thử việc mặc định `85%`).
2. **Ký điện tử & Kích hoạt:** Đẩy bản PDF hợp đồng sang **`MiniSign`** để người lao động và đại diện pháp luật ký số. Khi nhận webhook `Signed`, hợp đồng tự chuyển `Active`.
3. **Đánh giá hết thử việc & Tái ký:** Trước `ProbationEndDate` 7 ngày, hệ thống nhắc `DeptManager` đánh giá đạt/không đạt. Nếu đạt, HR tạo hợp đồng `Fixed12M` hoặc `Fixed36M`, tự động cập nhật `InsuranceSalary` để báo tăng BHXH kỳ tiếp theo lên biểu `D02-LT`.
4. **Điều chỉnh lương giữa kỳ (Mid-month Salary Change):** Nếu nhân viên được tăng lương từ ngày `16/05` (qua Phụ lục Hợp đồng), động cơ tính lương tự động chia tháng 5 làm 2 đoạn công: công từ `01–15/05` nhân đơn giá lương cũ + công từ `16–31/05` nhân đơn giá lương mới!

#### Luồng 2: Phân ca Linh hoạt, Chấm công Đa kênh & Giải trình / OT
1. **Áp dụng Múi giờ Chuẩn Việt Nam (`SE Asia Standard Time` / `Asia/Ho_Chi_Minh`):** Toàn bộ `WorkDate`, `CheckIn`, `CheckOut` được chuẩn hóa theo múi giờ UTC+7 (lưu DB chuẩn `UTC` hoặc `DateTimeOffset`, quy đổi về UTC+7 khi so sánh ca làm việc).
2. **Chấm công Đa kênh (Anti-spoofing):**
   - Nhân viên tự check-in trên React SPA (`/ess`) hoặc mobile bằng **GPS Geofence** (so khoảng cách với `WorkLocation.Latitude/Longitude <= GeofenceRadiusMeters`) hoặc **IP Wifi văn phòng/xưởng** (`AllowedPublicIps`) hoặc **Quét QR động** đặt tại quầy lễ tân/xưởng.
   - Cho phép import/đồng bộ log từ máy chấm công vân tay/FaceID (`POST /api/v1/attendances/import-logs`) dành cho khối Kho `KHO`/`XNK` và Xưởng `DV`.
3. **Xác định Đi muộn / Về sớm / Quên chấm / OT:**
   - Tra ca làm việc thực tế ngày đó từ `ShiftSchedules` (nếu không có lịch riêng thì lấy `Employee.DefaultShiftId`).
   - `LateMinutes = Max(0, CheckIn_VN - (ShiftStart + GraceLateMinutes))`.
   - `EarlyMinutes = Max(0, ShiftEnd - CheckOut_VN)`.
   - Nếu quên chấm ra: `04:00` sáng hôm sau tự động gắn cờ `MissingPunch`, gửi nhắc việc tạo `AttendanceCorrection`.
   - Làm thêm giờ (OT): Chỉ tính lương OT với giờ làm ngoài ca nằm trong phạm vi `OvertimeRequest` đã được `Approved` (không tự động trả tiền OT nếu nhân viên chỉ ngồi lại muộn mà chưa xin phép!).

#### Luồng 3: Nghỉ phép Thông minh, Sổ cái Phép năm & Kiểm soát Trùng lịch
1. **Tính quỹ phép năm chuẩn BLLĐ 2019:**
   - Đầu năm (01/01) hoặc khi ký hợp đồng chính thức: cấp `12` ngày (nhân viên văn phòng), `14` hoặc `16` ngày (công việc nặng nhọc/đặc thù cấu hình trên `SalaryGrade`).
   - Tự động tính tỷ lệ cho nhân viên vào làm giữa năm (`(12 - JoinMonth + 1)` hoặc cộng `+1` ngày mỗi tháng đủ công từ ngày 01).
   - Tự động cộng **+1 ngày phép thâm niên** cho mỗi đủ 5 năm (`60 tháng`) làm việc tại đơn vị (Điều 114 BLLĐ 2019).
   - Phép tồn năm trước (`CarriedOverDays`) được sử dụng hết hạn tới `31/03` năm sau; hệ thống ưu tiên trừ vào phép tồn trước rồi mới trừ vào phép năm hiện tại (`FIFO`).
2. **Nộp đơn, Trừ lễ & Tách kỳ:**
   - Khi chọn khoảng ngày `FromDate..ToDate` và ca (`FullDay`, `MorningHalf`, `AfternoonHalf`), API tự động loại bỏ các ngày `IsDayOff` trong lịch ca và ngày nằm trong `HolidayCalendars` để hiển thị chính xác `ActualLeaveDays`.
   - Chặn nộp đơn nếu giao thời gian với đơn khác (`Overlap`) hoặc vượt quá `RemainingDays` (đối với phép năm; cho phép gợi ý tự tách phần dư sang `Unpaid` nếu nhân viên đồng ý).
   - **Hủy / Thu hồi đơn:** Nhân viên tự bấm Hủy khi còn `Pending`; nếu đã `Approved` và chưa đến ngày nghỉ (hoặc trước khi khóa công kỳ lương), nhân viên gửi yêu cầu Thu hồi → Quản lý/HR xác nhận → `LeaveLedgerEntries` ghi nhận dòng cộng hoàn trả `+ActualLeaveDays`.

#### Luồng 4: Động cơ Hoa hồng Kinh doanh & Hiệu suất KTV Xưởng
1. **Đồng bộ Sự kiện Giao dịch Thực tế:**
   - Cuối ngày hoặc theo lịch, webhook/sync từ **`MiniSales` / `DropshipOpsVN` / `MiniShowroom`** gửi danh sách đơn hàng đã giao thành công (`Delivered`) và đã đối soát tiền (`COD Settled`) hoặc đơn hoàn trả (`COD Returned`) kèm `SalesEmployeeCode`.
   - Webhook/sync từ **`MiniService`** gửi danh sách Lệnh sửa chữa (`RepairOrder`) đã nghiệm thu thanh toán kèm `TechnicianCode`, `StandardHours` (giờ định mức), `ActualHours`, `ComebackFlag` (lỗi quay lại bảo hành).
2. **Tính toán theo Chính sách (`CommissionPolicies`):**
   - **Nhân viên Kinh doanh / TMĐT (`KD`, `TMDT`, `CSKH`):** Tính `NetRevenue = GrossDelivered - Returns - PlatformDiscounts`. Áp bảng bậc thang lũy tiến (Slab hoặc Flat Tier) theo `% đạt Target` của cá nhân và/hoặc nhóm (`Team Override` cho Trưởng phòng/Leader). Đơn bị hoàn sau khi đã chi hoa hồng ở tháng trước tạo dòng `ClawbackAmount` âm ở kỳ này.
   - **Kỹ thuật viên & Cố vấn Dịch vụ (`DV`):** `KtvCommission = StandardHours × HourlySkillRate × QualityMultiplier` (ví dụ: đạt tỷ lệ sửa đúng lần đầu >= 98% nhân hệ số `1.1`, có xe quay lại bảo hành trừ `10%` trên lệnh đó).
3. **Phê duyệt Độc lập trước khi vào Lương:** Bảng kê hoa hồng tháng phải đi qua `OpsLead` (Trưởng KD / Quản đốc) xác nhận sản lượng và `Accountant` xác nhận dòng tiền thực thu trước khi khóa để bơm vào `PayrollLineDetails`.

#### Luồng 5: Động cơ Tính lương Toàn diện Chuẩn VN 2024–2026 (`PayrollCalculationEngine`)
Với mỗi nhân viên thuộc đối tượng tính lương kỳ `P` (`yyyy-MM`), hệ thống thực hiện tuần tự **8 bước minh bạch**:
- **Bước 1 — Xác định Công chuẩn & Lương cơ bản theo tỷ lệ (Pro-rata):**
  - `StandardDays(P)` = Số ngày làm việc theo lịch ca chuẩn trong tháng `P` (không tính Chủ nhật/Ngày nghỉ tuần; có thể cấu hình chuẩn `26` hoặc công chuẩn thực tế từng tháng như `20, 21, 22, 26, 27` trên `Org.PayrollMethod`).
  - `PaidDays = ActualFullDays + 0.5 × HalfDays + PaidLeaveDays + PaidHolidayDays`.
  - `BaseSalaryProRata = Sum_Segments(SegmentSalary × SegmentPaidDays / StandardDays(P))` (hỗ trợ tăng lương hoặc chuyển từ thử việc lên chính thức giữa tháng!).
- **Bước 2 — Tính Làm thêm giờ (OT) & Phụ cấp ca đêm:**
  - `HourlyRate = BaseSalary / (StandardDays(P) × Shift.StandardHours)`.
  - `OT_Pay = (OT_Weekday × 1.5 + OT_Weekend × 2.0 + OT_Holiday × 3.0 + OT_NightWeekday × 2.0 + OT_NightWeekend × 2.7 + OT_NightHoliday × 3.9) × HourlyRate + NightShiftHours × 0.30 × HourlyRate`.
  - `ExemptOTPremium = OT_Pay - (Total_OT_Hours × HourlyRate)` *(phần chênh lệch cao hơn giờ làm việc bình thường được **miễn thuế TNCN** theo quy định)*.
- **Bước 3 — Tổng hợp Hoa hồng, Thưởng & Phụ cấp:**
  - Tách rõ `TaxableAllowances` (Phụ cấp chức vụ, trách nhiệm, KPI, hoa hồng `CommissionAmount`) và `TaxExemptAllowances` (Phụ cấp ăn trưa theo mức quy chế, phụ cấp trang phục trong trần 5tr/năm, công tác phí khoán theo quy chế tài chính).
  - `TotalGross = BaseSalaryProRata + OT_Pay + CommissionAmount + TaxableAllowances + TaxExemptAllowances + RetroPositiveAdjustments`.
- **Bước 4 — Tính Bảo hiểm Bắt buộc (Phần NLĐ 10.5% & Phần NSDLĐ 21.5% + 2% KPCĐ):**
  - Kiểm tra điều kiện đóng BHXH tháng: nếu nhân viên **không có HĐLĐ thuộc diện đóng BHXH** (vd Thử việc tách riêng, CTV) hoặc **số ngày nghỉ không hưởng lương / ốm đau / thai sản >= 14 ngày làm việc trong tháng** → `InsEligible = false` (BHXH/BHYT/BHTN tháng đó = `0`, gắn cờ báo giảm trên `D02-LT`).
  - Nếu `InsEligible = true`, đọc từ `StatutoryPolicyConfig` hiệu lực tại kỳ `P`:
    - `BhxhBhytBase = Min(Contract.InsuranceSalary, Config.BhxhCapMultiplier × Config.ReferenceBaseAmount)` *(hiện hành `20 × 2.340.000 = 46.800.000đ`, tự động cập nhật khi có tham số 2026)*.
    - `BhtnBase = Min(Contract.InsuranceSalary, 20 × Config.MinWageByRegion(WorkLocation.WageRegion))`.
    - `Emp_BHXH = Round(BhxhBhytBase × 0.08)`, `Emp_BHYT = Round(BhxhBhytBase × 0.015)`, `Emp_BHTN = Round(BhtnBase × 0.01)`.
    - `Er_BHXH = Round(BhxhBhytBase × 0.175)`, `Er_BHYT = Round(BhxhBhytBase × 0.03)`, `Er_BHTN = Round(BhtnBase × 0.01)`, `Er_TradeUnion = Round(BhxhBhytBase × 0.02)`.
- **Bước 5 — Tính Thuế Thu nhập Cá nhân (TNCN):**
  - *Trường hợp 1 (Hợp đồng lao động >= 3 tháng):*
    - `TaxableIncome = TotalGross - TaxExemptAllowances - ExemptOTPremium`.
    - `TotalDeductionsForTax = (Emp_BHXH + Emp_BHYT + Emp_BHTN) + Config.PersonalDeduction + (VerifiedDependents × Config.DependentDeduction) + VoluntaryPensionOrCharity`.
    - `AssessableIncome = Max(0, TaxableIncome - TotalDeductionsForTax)`.
    - Tính `PIT` theo `Config.PitBracketsJson` (hỗ trợ lũy tiến 7 bậc hiện hành và chuyển đổi cấu hình sang biểu 5 bậc mới 2026 nếu hiệu lực từ kỳ tính thuế tương ứng).
  - *Trường hợp 2 (Thử việc tách riêng / CTV / HĐ < 3 tháng):*
    - Nếu `TaxableIncome >= 2.000.000đ`: khấu trừ `10%` tại nguồn (trừ khi đã nộp bản cam kết `08/CK-TNCN` hợp lệ).
- **Bước 6 — Tính Khấu trừ khác & Thực nhận (Net Pay):**
  - `OtherDeductions = SalaryAdvance (Tạm ứng) + Clawback + RetroNegativeAdjustments + UnionFee_Emp (Đoàn phí nếu có)`.
  - `NetPay = Max(0, TotalGross - (Emp_BHXH + Emp_BHYT + Emp_BHTN) - PIT - OtherDeductions)` *(nếu khấu trừ vượt thu nhập thì treo phần nợ còn lại sang kỳ sau `CarryForwardDebt`, tuyệt đối không để `NetPay` âm vô nghĩa!)*.
- **Bước 7 — Duyệt 4 Mắt & Chốt Sổ (`Reviewed -> FinanceApproved -> Locked`):**
  - Lưu `PayrollLine` + bảng con `PayrollLineDetails` ghi nhận từng mã khoản mục lương để xuất Payslip & đẩy bút toán kế toán.
- **Bước 8 — Chi trả Ngân hàng, Mở lại & Điều chỉnh (`Disbursed / Reopen / Retro`):**
  - Tạo file lệnh chi hàng loạt (UNC/VietQR) cho các dòng có `NetPay > 0`. Khi Kế toán xác nhận chi tiền, trạng thái kỳ chuyển `Disbursed` và khóa cứng toàn bộ dữ liệu lịch sử.

#### Luồng 6: Kiểm soát SLA Phê duyệt & Leo thang Vượt cấp
- Theo dõi tự động thời gian chờ duyệt tại `PendingL1` (24h) và `PendingL2` (48h).
- Mọi đơn chưa duyệt nằm trước ngày khóa công (`CutoffDay`) 24 giờ sẽ kích hoạt cảnh báo đỏ tại Bảng điều khiển của Trưởng bộ phận và HR. Nếu Trưởng bộ phận đi vắng (`OnLeave`), hệ thống tự động định tuyến sang `BackupApproverId` đã cấu hình trên phòng ban.

#### Luồng 7: Giao thức Tích hợp Liên ứng dụng trong Hệ sinh thái
- **`MiniSSO`:** Xác thực tập trung OIDC/JWT Bearer; cung cấp claims `sub, email, org_id, emp_code, roles[]`. Tự động đồng bộ khi nhân viên được cấp tài khoản hoặc khi nhân viên nghỉ việc (`Resigned` → gọi API `MiniSSO` thu hồi phiên đăng nhập).
- **`MiniSales` / `DropshipOpsVN` / `MiniShowroom` & `MiniService`:** Nhận webhook qua `POST /api/v1/integrations/commission-events` với chữ ký HMAC + `ExternalEventId` chống trùng lặp (Idempotent).
- **`MiniSign`:** Gửi PDF Hợp đồng lao động, Quyết định bổ nhiệm/tăng lương và nhận trạng thái ký số về `EmploymentContracts`.
- **`QinvoiceLite` / Phân hệ Kế toán (`MiniAccounting`):** Sau khi `PayrollRun` đạt `Locked`, cung cấp endpoint & nút **"Đẩy Bút toán Lương sang Kế toán"** xuất payload chuẩn định khoản kép theo từng `CostCenter`:
  - Lương & phụ cấp: `Nợ 641/642/622` — `Có 334`.
  - Trích BHXH/BHYT/BHTN/KPCĐ phần DN (`23.5%`): `Nợ 641/642/622` — `Có 3382, 3383, 3384, 3386`.
  - Khấu trừ phần NLĐ (`10.5%`): `Nợ 334` — `Có 3383, 3384, 3386`.
  - Khấu trừ Thuế TNCN: `Nợ 334` — `Có 3335`.

---

## MỤC 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (100% REACT SPA)

### 3.1. Chuẩn thiết kế bắt buộc cho toàn bộ màn hình Master Data
- **100% React SPA:** Toàn bộ màn hình Master phải render bằng component React thuần (loại bỏ hoàn toàn Razor `.cshtml` và mọi trang HTML tĩnh/`iframe`). Chuẩn hóa toàn bộ class CSS shell sang tiền tố `hr-*`.
- **Thanh công cụ chuẩn trên MỌI màn hình Master:**
  - Ô tìm kiếm nhanh theo mã / tên / từ khóa nghiệp vụ.
  - Bộ lọc dropdown liên quan (Phòng ban, Chi nhánh, Trạng thái, Loại).
  - Nút **`+ Thêm mới`**, nút **`Xuất Excel (.xlsx)`** và nút **`In / Tải PDF`** ngay trên thanh công cụ của màn hình đó (bên cạnh thanh Subbar toàn cục).
- **Phân trang Server-side bắt buộc:** Dropdown chọn kích thước trang **`15 / 25 / 50` dòng/trang**, nút chuyển trang Trước/Sau/Số trang, hiển thị rõ **`Trang X / Y · Tổng N bản ghi`**.
- **CRUD đầy đủ xuống DB:** Hỗ trợ Thêm, Xem chi tiết qua `DetailDrawer`, Sửa, và Xóa mềm / Ngừng sử dụng (`IsActive = false`) có hộp thoại xác nhận & Toast thông báo kết quả rõ ràng.

### 3.2. Danh mục 12 Màn hình Master Data Bắt buộc & Cấu trúc Cột 1:1

#### Master 1: Tổ chức / Pháp nhân, Chi nhánh & Vùng lương (`/masters/orgs-locations`)
- **Hiện trạng:** `Org` chỉ có 4 cột và màn hình `/Org` đang nằm kẹt ở Razor `Views/Org/Index.cshtml`. Chưa có bảng Chi nhánh / Địa điểm làm việc & Vùng lương tối thiểu.
- **Cột dữ liệu & FK bắt buộc:**
  - **`Orgs`:** `Id` (PK Guid), `Name`, `ApiKey` (masked trên UI), `TaxCode` (MST doanh nghiệp), `SocialInsUnitCode` (Mã đơn vị BHXH), `LegalRepresentative`, `Address`, `PayrollCutoffDay` (1..28), `PayDateDay` (1..31), `PayrollStdDaysMode` (`ActualWorkingDays` / `Fixed26`), `AllowExtendedOt300h` (bool), `MaxCorrectionsPerMonth` (int), `CreatedAt`.
  - **`WorkLocations`:** `Id` (PK), `OrgId` (FK), `Code`, `Name`, `Address`, `ProvinceCode`, `WageRegion` (`Region1=1..Region4=4` quyết định trần BHTN!), `Latitude` (decimal?), `Longitude` (decimal?), `GeofenceRadiusMeters` (int), `AllowedPublicIps` (string?), `IsHeadquarter` (bool), `IsActive` (bool).

#### Master 2: Phòng ban & Sơ đồ Tổ chức (`/departments` & `/org-chart`)
- **Hiện trạng:** Chỉ có 4 cột (`Id, OrgId, Code, Name`); thiếu cây cha–con, thiếu người phụ trách, thiếu Sửa/Xóa và thiếu Export trên toolbar trang.
- **Cột dữ liệu & FK bắt buộc (`Departments`):**
  - `Id` (PK), `OrgId` (FK), `Code` (Unique/Org), `Name`, `ParentDepartmentId` (FK self nullable — dựng cây Org Chart), `ManagerEmployeeId` (FK `Employees` nullable — Trưởng BP duyệt L1), `BackupApproverId` (FK `Employees` nullable — người duyệt thay khi vượt SLA), `LocationId` (FK `WorkLocations` nullable), `CostCenterCode` (mã trung tâm chi phí đẩy sang Kế toán), `DefaultGlExpenseAccount` (vd `641`/`642`/`622`), `BudgetHeadcount` (định biên nhân sự), `IsActive` (bool).
- **Tính năng UI React:** Chuyển đổi mượt giữa **Chế độ Bảng (có phân trang 15/25/50)** và **Chế độ Sơ đồ Tổ chức (Interactive Org Chart Tree)** hiển thị Quân số thực tế vs Định biên và Quỹ lương bộ phận.

#### Master 3: Chức danh, Cấp bậc & Thang bảng lương (`/masters/positions-grades`)
- **Hiện trạng:** Thiếu hoàn toàn (`Employee.Position` đang nhập text tự do, không chuẩn hóa).
- **Cột dữ liệu & FK bắt buộc:**
  - **`SalaryGrades`:** `Id` (PK), `OrgId` (FK), `Code`, `Name` (vd `M1-Giám đốc`, `S2-Senior`, `J1-Junior`, `KTV-Bậc 3`), `LevelOrder` (int), `MinSalary`, `MidSalary`, `MaxSalary`, `AnnualLeaveQuota` (`12/14/16`), `IsOtEligible` (bool), `IsActive`.
  - **`JobPositions`:** `Id` (PK), `OrgId` (FK), `Code`, `Title`, `DepartmentId` (FK), `SalaryGradeId` (FK), `DefaultPositionAllowance`, `DefaultSkillHourlyRate` (cho KTV), `RoleCategory` (`Executive / Manager / Office / Sales / KTV / Warehouse`), `IsActive`.

#### Master 4: Hồ sơ Nhân sự Toàn diện (`/employees`)
- **Hiện trạng:** Thiếu ~22 cột pháp lý, bảo hiểm, thuế, ngân hàng; thiếu phân trang; không có nút Xóa/Nghỉ việc chuẩn quy trình.
- **Cột dữ liệu & FK bắt buộc (`Employees` — nâng cấp chuẩn 1:1):**
  - *Định danh & Liên hệ:* `Id`, `OrgId`, `Code` (Unique/Org), `FullName`, `Gender`, `DateOfBirth`, `Phone`, `PersonalEmail`, `WorkEmail`, `PermanentAddress`, `CurrentAddress`, `EmergencyContactName`, `EmergencyContactPhone`.
  - *Pháp lý & Định vị Tổ chức:* `CitizenId` (CCCD), `CitizenIssuedDate`, `CitizenIssuedPlace`, `DepartmentId` (FK), `JobPositionId` (FK), `WorkLocationId` (FK), `ManagerId` (FK self), `DefaultShiftId` (FK `WorkShifts`), `SsoUserId` (Guid? liên kết `MiniSSO`).
  - *Lao động, Bảo hiểm, Thuế & Chi trả:* `JoinDate`, `OfficialDate`, `ProbationEndDate`, `ResignedDate`, `ResignReason`, `EmploymentType` (`Official / Probation / Freelance / Seasonal`), `Status` (`EmpStatus`), `BaseSalary` (cache từ HĐ hiệu lực), `InsuranceSalary`, `PersonalTaxCode` (MST cá nhân), `HasTaxCommitment08` (bool — miễn khấu trừ 10% thử việc nếu đủ ĐK), `SocialInsNumber` (Số sổ BHXH), `HealthInsCardNo` (Số thẻ BHYT), `BankBin`, `BankName`, `BankAccountNo`, `BankAccountHolder`, `AnnualLeaveDays` (cache đồng bộ từ `LeaveBalances`).
- **Tính năng UI React (`EmpDrawer` 5 tab):** (1) Thông tin chung & CCCD; (2) Hợp đồng & Diễn biến lương; (3) Người phụ thuộc; (4) Chấm công & Sổ cái Phép; (5) Lịch sử Phiếu lương PDF.

#### Master 5: Quản lý Hợp đồng Lao động & Phụ lục (`/contracts`)
- **Hiện trạng:** Thiếu hoàn toàn.
- **Cột dữ liệu & FK bắt buộc (`EmploymentContracts`):**
  - `Id` (PK), `OrgId` (FK), `ContractNo` (Unique/Org), `EmployeeId` (FK), `ParentContractId` (FK self — dành cho Phụ lục điều chỉnh lương/vị trí), `ContractType` (`Probation`, `Fixed12M`, `Fixed36M`, `Indefinite`, `Collaborator`), `SignedDate`, `StartDate`, `EndDate` (nullable nếu không xác định thời hạn), `ProbationRate` (`85..100`), `BaseSalary`, `InsuranceSalary`, `PositionAllowance`, `MealAllowance`, `PhoneAllowance`, `TransportAllowance`, `IsSubjectToSocialIns` (bool), `Status` (`Draft/PendingSign/Active/ExpiringSoon/Renewed/Expired/Terminated`), `MiniSignDocId`, `SignedPdfUrl`, `Note`.

#### Master 6: Danh mục Người phụ thuộc Giảm trừ Gia cảnh (`/masters/dependents`)
- **Hiện trạng:** Thiếu hoàn toàn (phải hardcode `dependentsMap` tạm trong `Seeder.cs`).
- **Cột dữ liệu & FK bắt buộc (`EmployeeDependents`):**
  - `Id` (PK), `OrgId` (FK), `EmployeeId` (FK), `FullName`, `Relationship` (`Child / Spouse / Parent / Other`), `DateOfBirth`, `CitizenIdOrBirthCert`, `DependentTaxCode`, `DeductionFromMonth` (`yyyy-MM`), `DeductionToMonth` (`yyyy-MM` nullable), `IsVerified` (đã nộp hồ sơ & đăng ký cơ quan thuế), `DocumentRef`, `IsActive`.

#### Master 7: Ca làm việc & Lịch Nghỉ lễ Tết (`/masters/shifts-holidays`)
- **Hiện trạng:** Thiếu hoàn toàn (chấm công đang hardcode `08:30`).
- **Cột dữ liệu & FK bắt buộc:**
  - **`WorkShifts`:** `Id`, `OrgId`, `Code`, `Name`, `StartTime` (`TimeSpan`), `EndTime` (`TimeSpan`), `BreakStartTime`, `BreakEndTime`, `StandardHours` (`8.0`), `GraceLateMinutes` (`15`), `EarlyLeaveGraceMinutes` (`5`), `HalfDayMinHours` (`3.5`), `FullDayMinHours` (`7.0`), `IsOvernight` (bool), `WeeklyOffDays` (bitmask/CSV vd `"0"` = CN hoặc `"6,0"` = T7+CN), `IsActive`.
  - **`HolidayCalendars`:** `Id`, `OrgId`, `Year`, `HolidayDate`, `Name` (Tết Dương lịch, Tết Âm lịch, Giỗ Tổ, 30/4, 1/5, 2/9), `WorkLocationId` (nullable = toàn công ty), `PaidDayOff` (bool), `OtMultiplier` (`3.0`).

#### Master 8: Bảng Phân ca & Lịch Làm việc Tháng (`/shift-schedules`)
- **Hiện trạng:** Thiếu hoàn toàn.
- **Cột dữ liệu & FK bắt buộc (`ShiftSchedules`):**
  - `Id`, `OrgId`, `EmployeeId` (FK), `ShiftId` (FK nullable khi nghỉ tuần), `WorkDate` (Date), `IsWeeklyOff` (bool), `IsHoliday` (bool), `LocationId` (FK override), `Note`, `UpdatedBy`, `UpdatedAt`. Unique `(OrgId, EmployeeId, WorkDate)`.
- **Tính năng UI React:** Lưới ma trận Nhân viên × 31 ngày, cho phép "Sao chép lịch tuần trước", "Áp ca hàng loạt theo Phòng ban/Xưởng", và phân trang 15/25/50 nhân viên.

#### Master 9: Khoản mục Thu nhập & Khấu trừ (`PayComponents` — `/masters/pay-components`)
- **Hiện trạng:** Thiếu hoàn toàn (bảng lương chỉ gộp 3 số cứng).
- **Cột dữ liệu & FK bắt buộc (`PayComponents`):**
  - `Id`, `OrgId`, `Code` (Unique/Org: `BASE`, `OT_150`, `OT_200`, `OT_300`, `MEAL`, `COMM`, `BHXH_EMP`, `BHYT_EMP`, `BHTN_EMP`, `PIT`, `ADVANCE`, `BHXH_ER`, `KPCD_ER`), `Name`, `Category` (`Earning / Deduction / EmployerContribution`), `IsTaxable` (bool), `MonthlyTaxExemptLimit` (decimal), `IsSubjectToSocialIns` (bool), `CalculationMethod` (`Fixed / ProRata / Formula / ExternalInput`), `DefaultValue`, `GlDebitAccount`, `GlCreditAccount`, `DisplayOrder`, `IsSystem` (bool), `IsActive`.

#### Master 10: Tham số Pháp quy BHXH, Lương tối thiểu Vùng & Thuế TNCN (`/masters/statutory-policies`)
- **Hiện trạng:** Thiếu hoàn toàn (hardcode `46.800.000đ`, `11.000.000đ`, `4.400.000đ`, `0.105m` trực tiếp trong C#).
- **Cột dữ liệu & FK bắt buộc (`StatutoryPolicyConfigs`):**
  - `Id`, `OrgId`, `PolicyName`, `EffectiveFrom` (`Date`), `EffectiveTo` (`Date?`), `ReferenceBaseAmount` (`2_340_000` → sẵn sàng cập nhật 2026), `BhxhCapMultiplier` (`20`), `MinWageRegion1`, `MinWageRegion2`, `MinWageRegion3`, `MinWageRegion4`, `BhtnCapMultiplier` (`20`), `EmpBhxhRate` (`0.08`), `EmpBhytRate` (`0.015`), `EmpBhtnRate` (`0.01`), `ErBhxhRate` (`0.175`), `ErBhytRate` (`0.03`), `ErBhtnRate` (`0.01`), `TradeUnionRate` (`0.02`), `PersonalDeduction` (`11_000_000` / cập nhật 2026), `DependentDeduction` (`4_400_000` / cập nhật 2026), `CasualTaxThreshold` (`2_000_000`), `CasualTaxRate` (`0.10`), `PitBracketsJson` (mảng `{From, To, Rate, QuickSubtract}` linh hoạt 7 bậc hoặc 5 bậc 2026), `IsActive`.

#### Master 11: Chính sách Hoa hồng Kinh doanh & Định mức KPI KTV (`/masters/commission-policies`)
- **Hiện trạng:** Thiếu hoàn toàn.
- **Cột dữ liệu & FK bắt buộc (`CommissionPolicies`):**
  - `Id`, `OrgId`, `Code`, `Name`, `RoleScope` (`Sales / Ecommerce / KTV / ServiceAdvisor / Livestream`), `DepartmentId` (FK nullable), `MetricSource` (`NetSalesRevenue / StandardLaborHours / RepairOrderMargin`), `CalculationBasis` (`TieredSlab / FlatTier / UnitRate`), `TiersJson`, `HourlySkillRatesJson` (bậc thợ KTV 1..5), `RequirePaymentSettled` (bool), `EnableClawback` (bool), `ManagerOverrideRate` (`decimal`), `EffectiveFrom`, `EffectiveTo`, `IsActive`.

#### Master 12: Quỹ Phép năm & Sổ cái Biến động (`/masters/leave-balances`)
- **Hiện trạng:** Chỉ là 1 cột số `AnnualLeaveDays` không dấu vết thay đổi.
- **Cột dữ liệu & FK bắt buộc:**
  - **`LeaveBalances`:** `Id`, `OrgId`, `EmployeeId` (FK), `Year`, `LeaveType` (`Annual / CompOff`), `BaseQuota`, `SeniorityBonusDays`, `CarriedOverDays`, `CarryOverExpireDate` (`yyyy-03-31`), `AdjustedDays`, `UsedDays`, `PendingDays`, `RemainingDays` *(computed = BaseQuota + SeniorityBonus + ValidCarryOver + Adjusted - Used - Pending)*. Unique `(OrgId, EmployeeId, Year, LeaveType)`.
  - **`LeaveLedgerEntries`:** `Id`, `OrgId`, `BalanceId` (FK), `LeaveRequestId` (FK?), `ActionType` (`AnnualGrant / SeniorityAdd / CarryOverExpire / LeaveUsed / LeaveRevoked / ManualAdjust / CompOffEarn`), `DeltaDays` (`+/- decimal(5,1)`), `BalanceAfter`, `Reason`, `CreatedBy`, `CreatedAt`.

---

## MỤC 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, TUÂN THỦ & PHÂN TÍCH BI

Mọi báo cáo đều được thiết kế làm màn hình React tương tác trong phân hệ **`Báo cáo & BI` (`/reports/*`)**, hỗ trợ phân trang `15/25/50`, bộ lọc đa chiều, Drill-down sang chứng từ chi tiết và nút **`Xuất Excel (.xlsx)`** + **`In / Tải PDF` (`PdfSharpCore` + `DejaVu Sans`)**.

| # | Báo cáo / Dashboard BI | Route React | KPIs & Công thức Nghiệp vụ Chính xác | Biểu đồ & Drill-down |
|---:|---|---|---|---|
| 1 | **Tổng hợp Quỹ lương & Biến động Chi phí Nhân sự (`Payroll Cost & Variance`)** | `/reports/payroll-cost` | • `GrossTotal = Sum(BaseProRata + OT_Pay + Commission + TaxableAllowances + ExemptAllowances)`<br>• `EmployerInsTotal = Sum(Er_BHXH + Er_BHYT + Er_BHTN + Er_TradeUnion)`<br>• `TotalCTC = GrossTotal + EmployerInsTotal`<br>• `MoM_DeltaPct = (TotalCTC_t - TotalCTC_{t-1}) / TotalCTC_{t-1} × 100%`<br>• `CostPerHead = TotalCTC / ActivePaidCount` | Biểu đồ cột xếp chồng (Base vs OT vs Hoa hồng vs Phụ cấp vs NSDLĐ 23.5%) theo Phòng ban; Drill-down tới `PayrollLineDetail` từng người. |
| 2 | **Bảng kê BHXH-BHYT-BHTN-KPCĐ Chuẩn D02-LT / C12-TS** | `/reports/bhxh-d02lt` | • `BhxhBase = Min(InsuranceSalary, CapMultiplier × ReferenceBase)`<br>• `BhtnBase = Min(InsuranceSalary, 20 × MinWage_Region)`<br>• `EmpIns = Round(BhxhBase × 9.5%) + Round(BhtnBase × 1%)`<br>• `ErIns = Round(BhxhBase × 20.5%) + Round(BhtnBase × 1%) + Round(BhxhBase × 2%)`<br>• **Phân nhóm tự động biến động kỳ trước ↔ kỳ này:** (1) Tăng mới; (2) Giảm hẳn (Nghỉ việc); (3) Tạm giảm >= 14 ngày (Thai sản/Ốm đau/Không lương); (4) Điều chỉnh mức lương đóng. | Thẻ KPI tổng tiền phải nộp BHXH & KPCĐ; Xuất Excel nhiều sheet chuẩn đối chiếu cơ quan BHXH. |
| 3 | **Bảng kê Khấu trừ Thuế TNCN Tháng & Quyết toán Năm (`05/KK-TNCN` & `05/QTT-TNCN`)** | `/reports/pit-tax` | • `TaxableIncome = Gross - ExemptAllowances - ExemptOTPremium`<br>• `FamilyDeductions = PersonalDeduction + (VerifiedDependents × DependentDeduction)`<br>• `AssessableIncome = Max(0, TaxableIncome - EmpIns - FamilyDeductions)`<br>• Phân tách rõ phụ lục **05-1BK** (Biểu lũy tiến), **05-2BK** (10% vãng lai/thử việc), **05-3BK** (Danh sách người phụ thuộc). | Biểu đồ phân bố nhân sự theo bậc thuế (0%..35%); Drill-down chi tiết thu nhập 12 tháng của từng cá nhân khi quyết toán năm. |
| 4 | **Bảng kê Chi trả Lương Ngân hàng (`Bank Transfer / UNC Batch`)** | `/reports/bank-unc` | • Lọc `PayrollLine` thuộc kỳ đã `Locked`/`FinanceApproved` có `NetPay > 0`.<br>• Phân tách 2 danh sách: **Chuyển khoản Ngân hàng** (đủ `BankBin` & `BankAccountNo`) và **Chi tiền mặt / Tạm treo thiếu STK**.<br>• Tự động kiểm soát toàn vẹn: `Sum(BankTransfer) + Sum(CashPay) == PayrollRun.TotalNet`. | Cờ cảnh báo đỏ nhân viên thiếu/sai định dạng STK trước khi xuất file Excel mẫu UNC liên ngân hàng + QR VietQR. |
| 5 | **Ma trận Chấm công, Chuyên cần & Cảnh báo Trần OT** | `/reports/attendance-ot` | • `StandardWorkDays`: Số ngày làm việc theo lịch ca tháng.<br>• `PaidWorkDays = PresentFull + 0.5×Half + PaidLeave + PaidHoliday`.<br>• `LateFrequencyPct = LateDays / AttendedDays × 100%`.<br>• `OtMonthly = Sum(ApprovedOtHours in Month)` (ngưỡng cảnh báo **40h/tháng**); `OtYtd = Sum(ApprovedOtHours in Year)` (ngưỡng cảnh báo vàng **160h**, đỏ **200h/300h**). | Lưới lịch 31 ngày (P / L / A / ½ / OT) theo từng nhân viên + Top danh sách vi phạm đi muộn & gần chạm trần OT. |
| 6 | **Báo cáo Hoa hồng Sales & Hiệu suất KTV Xưởng (`Commission & Productivity BI`)** | `/reports/commissions` | • **Sales/TMĐT:** `NetRevenue = GrossDelivered - CodReturns - Discounts`; `QuotaAttainment = NetRevenue / Target × 100%`; `NetCommission = EarnedTiered - Clawback`.<br>• **KTV Xưởng:** `Efficiency = StandardBilledHours / ActualShiftHours × 100%`; `FirstTimeFixRate = (TotalRO - ComebackRO) / TotalRO × 100%`. | Leaderboard top Sales/KTV + Scatter Target vs Hoa hồng; Drill-down tới danh sách mã đơn hàng / mã lệnh RO cấu thành hoa hồng. |
| 7 | **Phân tích Biến động Nhân sự & Tỷ lệ Nghỉ việc (`Turnover & Retention BI`)** | `/reports/turnover` | • `AvgHeadcount = (HC_Start + HC_End) / 2`<br>• `TurnoverRate (%) = ResignedCount / AvgHeadcount × 100%`<br>• `RegrettableTurnover (%) = VoluntaryHighPerformerResigned / AvgHeadcount × 100%`<br>• `ProbationPassRate (%) = ConvertedToOfficial / ProbationEnded × 100%`<br>• `AvgTenureMonths = Avg(MonthsBetween(JoinDate, EndOrToday))` | Đường xu hướng Tuyển mới vs Nghỉ việc 12 tháng + Donut phân tích nguyên nhân nghỉ việc & thâm niên theo phòng ban. |
| 8 | **Báo cáo Hợp đồng Sắp hết hạn & Dự phòng Nợ Phép (`Contract & Leave Liability`)** | `/reports/contracts-leave-liability` | • Nhóm HĐ hết hạn trong `<= 15 ngày`, `16–30 ngày`, `31–60 ngày`.<br>• `LeaveLiabilityAmount = Max(0, RemainingAnnualDays) × (BaseSalary / StandardMonthDays)` *(giúp Kế toán trích trước chi phí quỹ phép chưa nghỉ cuối năm tài chính)*. | Bảng cảnh báo hợp đồng kèm nút mở nhanh form Tái ký / Chấm dứt & xuất bảng trích lập dự phòng gửi Kế toán. |
| 9 | **Phiếu lương Cá nhân Bảo mật (Interactive & PDF A4)** | `/ess/payslips` & `ExportController` | Hiển thị minh bạch toàn bộ công thức: Lương HĐ, Công chuẩn/Thực tế, Từng khoản phụ cấp (chịu thuế / miễn thuế), Giờ & Tiền OT, Hoa hồng, Khoản trừ BHXH (8%), BHYT (1.5%), BHTN (1%), Giảm trừ gia cảnh (`11M + 4.4M×N`), Thu nhập tính thuế, Thuế TNCN, Tạm ứng, Thực nhận (bằng số + chữ tiếng Việt). | Tải PDF 1 trang chuẩn A4 từ `PdfSharpCore` + tích hợp nút gửi ký xác nhận hàng loạt qua `MiniSign`. |
| 10 | **Nhật ký Kiểm toán Nhạy cảm (`HR & Payroll Audit Trail`)** | `/reports/audit-logs` | Theo dõi 100% sự kiện thay đổi dữ liệu trọng yếu: `EmployeeSalaryUpdate`, `ContractCreate/Terminate`, `PayrollCalculate/Lock/Reopen`, `ManualAttendanceAdjust`, `LeaveRevoke`, `PolicyConfigChange`. Lưu `ActorUserId, Role, EntityName, EntityId, OldJson, NewJson, Reason, IpAddress, CorrelationId, Timestamp`. | Bộ lọc theo người thao tác / loại sự kiện / đối tượng nhân viên; xuất PDF/Excel không thể chỉnh sửa cho kiểm toán nội bộ. |

---

## MỤC 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (7 Vai trò + Segregation of Duties + Masking)

| Chức năng / Tài nguyên | `SuperAdmin` (GĐ / Chủ DN) | `HRDirector` (Trưởng NS) | `CBSpecialist` (Chuyên viên C&B) | `DeptManager` (Trưởng BP) | `Accountant` (Kế toán / TC) | `OpsLead` (Lead KD / Xưởng) | `Employee` (ESS Cá nhân) |
|---|---|---|---|---|---|---|---|
| Quản trị `Org`, Chi nhánh Vùng, Cấu hình Pháp quy 2026 | **Full** | Đề xuất / Sửa Policy | Xem | Ẩn | Xem đối chiếu | Ẩn | Ẩn |
| Phòng ban, Org Chart, Chức danh & Thang lương | **Full** | **Full** | Xem | Xem BP mình | Xem CostCenter | Xem BP mình | Xem Org Chart |
| Hồ sơ Nhân sự & Hợp đồng LĐ (Thông tin hành chính) | **Full** | **Full** | **Full** | Xem nhân sự BP | Xem MST/STK/BH | Xem nhân sự BP | Xem hồ sơ mình |
| **Xem & Sửa Mức lương / Người phụ thuộc** | **Full** *(Có Audit)* | Sửa + Đề xuất | Sửa nháp | **Cấm (Masked)** | Xem đối chiếu | **Cấm (Masked)** | Chỉ xem của mình |
| Phân ca, Chấm công, Giải trình công & OT | **Full** | Duyệt Cấp 2 | **Full** (Tổng hợp) | Duyệt Cấp 1 BP | Xem giờ công | Phân ca team/xưởng | Check-in & Gửi đơn |
| Nghỉ phép & Sổ cái Phép năm | **Full** | Duyệt C2 / Thu hồi | Điều chỉnh Sổ cái | Duyệt Cấp 1 BP | Xem đối chiếu | Duyệt Cấp 1 team | Nộp / Hủy đơn mình |
| Hoa hồng Sales & Định mức KPI KTV | Duyệt cuối | Xem | Tổng hợp vào lương | Xem BP mình | Xác nhận tiền về | **Nhập & Duyệt C1** | Xem KPI cá nhân |
| **Chạy Tính lương (`Calculate`) & Sửa điều chỉnh nháp** | Xem | Rà soát | **Thực thi chạy tính** | **Cấm** | Kiểm tra công thức | **Cấm** | **Cấm** |
| **Chốt kỳ lương (`Lock`) & Duyệt chi UNC Ngân hàng** | **Duyệt cuối (C2)** | Xác nhận công | **Không được tự duyệt** | **Cấm** | **Duyệt hạch toán & Xuất UNC** | **Cấm** | **Cấm** |
| **Mở lại kỳ đã chốt (`Reopen` / `RetroAdjustment`)** | **Đồng duyệt bắt buộc** | Đề xuất (có lý do) | Thực thi sau duyệt | **Cấm** | **Đồng duyệt bắt buộc** | **Cấm** | **Cấm** |
| Xuất Báo cáo D02-LT, 05/KK-TNCN, Audit Trail | **Full** | D02-LT / Turnover | Toàn bộ HR/Payroll | Chuyên cần BP | D02-LT/TNCN/UNC | KPI Team/Xưởng | Chỉ tải Payslip mình |

**Kiểm soát Bảo mật Bắt buộc ở tầng Backend API:**
- **Phân tách Trách nhiệm (SoD):** Người chạy tính lương (`CalculatedByUserId`) **không thể** tự phê duyệt chi (`FinanceApprovedByUserId`); `EmployeeId` của người duyệt đơn phép/OT/giải trình **bắt buộc khác** `EmployeeId` của người nộp đơn (`403 Forbidden`).
- **Chống IDOR & Che dữ liệu nhạy cảm (Field Masking):** API `GET /api/v1/employees` tự động ẩn `BaseSalary`, `InsuranceSalary`, `BankAccountNo` thành `null` nếu người gọi là `DeptManager`/`OpsLead` hoặc nhân viên khác. API `/export/employees/{id}/payslip.pdf` chỉ cho phép chính nhân viên đó hoặc `CBSpecialist`/`HRDirector`/`Accountant`/`SuperAdmin` tải về.

### 5.2. 12 Quy tắc Tự động hóa & SLA (Automation Rules Engine)

| Mã Rule | Sự kiện / Lịch Kích hoạt | Điều kiện Logic | Hành động Tự động hóa | Kiểm soát Ngoại lệ & SLA |
|---|---|---|---|---|
| **AUTO-01** | Job `04:00` hằng ngày (giờ VN `UTC+7`) | Ngày hôm qua có lịch ca làm việc nhưng không có `CheckIn` và không có đơn phép `Approved` | Tạo bản ghi `AttendanceStatus.Absent` (hoặc `MissingPunch` nếu có `CheckIn` nhưng thiếu `CheckOut`) | Gửi thông báo nhắc NV tạo giải trình trong `48h`; không đánh dấu vắng với ngày nghỉ tuần/lễ |
| **AUTO-02** | Nộp đơn Nghỉ phép / OT / Giải trình | Vừa chuyển sang `PendingL1` hoặc `PendingL2` | Gắn `SlaDueAt = CreatedAt + 24h (làm việc)` và thông báo tới `ManagerEmployeeId` | Quá `18h` nhắc lần 1; quá `24h` tự động mở quyền duyệt vượt cấp cho `BackupApproverId` hoặc `HRDirector` |
| **AUTO-03** | Phê duyệt Nghỉ phép (`Approved`) | Đơn hợp lệ theo ngày công loại trừ cuối tuần & lễ | Trừ `LeaveBalances`, ghi `LeaveLedgerEntries`, tự động cập nhật `Attendances` sang `OnPaidLeave`/`UnpaidLeave` | Nếu đơn vắt 2 tháng → tách thành 2 bản ghi phân bổ kỳ; nếu nghỉ dài >= 14 ngày → đề xuất chuyển `OnLeaveLongTerm` |
| **AUTO-04** | Hủy / Thu hồi đơn đã duyệt | `Revoked` trước ngày khóa công kỳ lương | Hoàn trả `+ActualLeaveDays` vào `LeaveBalances`, ghi `LeaveLedgerEntries`, khôi phục `Attendances` về `Scheduled` | Nếu kỳ lương đã `TimeFrozen` → chặn hoàn trực tiếp, tạo dòng `RetroAdjustment` cộng hoàn tiền phép ở kỳ sau |
| **AUTO-05** | Ngày `01` hằng tháng & `01/01`, `31/03` | Nhân sự còn `Active` / `Probation` | `01/01`: cấp quỹ phép năm + cộng phép thâm niên (`+1` ngày/60 tháng). `31/03`: hết hạn phép tồn chuyển tiếp năm trước | Mọi biến động ghi vết 100% vào `LeaveLedgerEntries`, tuyệt đối không sửa tay mất dấu |
| **AUTO-06** | Job `08:00` hằng ngày quét `EmploymentContracts` | Hợp đồng `Active` có `EndDate - Today <= 30 / 15 / 7 ngày` | Chuyển `Status = ExpiringSoon`, tạo cảnh báo trên Dashboard HR & Trưởng BP | Kiểm tra nếu là lần 3 ký HĐ xác định thời hạn → khóa không cho chọn `Fixed`, bắt buộc `Indefinite` |
| **AUTO-07** | Webhook `ORDER_DELIVERED` / `COD_RETURNED` từ `MiniSales` / `DropshipOpsVN` | Chưa tồn tại `ExternalEventId` | Cộng/Trừ doanh số thực thu vào `CommissionLedgers` kỳ mở; nếu đơn hoàn thuộc kỳ đã chi → sinh dòng `Clawback` âm kỳ hiện tại | Lỗi thiếu `SalesCode` → đưa vào hàng chờ đối soát `UnmatchedCommission` để OpsLead gán tay |
| **AUTO-08** | Webhook `RO_COMPLETED` từ `MiniService` | Lệnh sửa chữa đã nghiệm thu thanh toán | Tính giờ công định mức KTV × Đơn giá bậc thợ; kiểm tra `ComebackFlag` trong 30 ngày để áp hệ số chất lượng | Chặn chi hoa hồng nếu RO đang tranh chấp bảo hành với khách |
| **AUTO-09** | Đổi sang kỳ tính lương (`TimeFrozen`) | Đến ngày `PayrollCutoffDay` hoặc HR bấm "Khóa công" | Chặn sửa `Attendances`, chặn duyệt lùi ngày phép trong kỳ; cảnh báo danh sách đơn `Pending` còn tồn đọng | Chỉ `HRDirector` mới có quyền mở khóa tạm thời `TimeFrozen` trước khi tính lương |
| **AUTO-10** | Chạy `PayrollCalculationEngine` | Kỳ ở trạng thái `TimeFrozen` | Áp dụng `StatutoryPolicyConfig` theo ngày hiệu lực kỳ lương: tách trần BHXH/BHYT và trần BHTN vùng, tính TNCN & NSDLĐ `23.5%` | Nếu `Contract` đổi lương giữa tháng → tự động tách Pro-rata 2 giai đoạn công trong tháng |
| **AUTO-11** | Xuất bảng lương sang Kế toán (`Locked`) | Kỳ đạt `Locked` và chưa đẩy bút toán | Tạo chứng từ hạch toán tổng hợp (`334, 3382, 3383, 3384, 3386, 3335`) phân tách theo `CostCenter` gửi `QinvoiceLite` / Kế toán | Khóa duy nhất theo `(OrgId, PayrollRunId)` chống đẩy trùng 2 lần |
| **AUTO-12** | Nhân viên chuyển trạng thái `Resigned` | Qua `LastWorkingDate` | Tự động khóa quyền check-in, tính quỹ phép tồn thanh toán cuối kỳ, ghi danh sách báo giảm BHXH lên `D02-LT` và gọi webhook thu hồi phiên tại `MiniSSO` | Giữ nguyên toàn bộ lịch sử bảng lương, hợp đồng, thuế phục vụ quyết toán năm `05/QTT-TNCN` |

### 5.3. Tuân thủ Pháp luật Việt Nam 2024–2026 & Chuẩn Hạ tầng Render Free 512MB

1. **Tuân thủ Bộ luật Lao động 2019 & Luật BHXH 2024 (Số 41/2024/QH15 hiệu lực 07/2025 – vận hành 2026):**
   - Tham số hóa 100% mức tham chiếu / lương cơ sở (`2.340.000đ` và các mốc cập nhật 2026), lương tối thiểu 4 vùng (`WorkLocation.WageRegion` I–IV) và biểu thuế TNCN trong bảng `StatutoryPolicyConfigs` có hiệu lực `EffectiveFrom/EffectiveTo`.
   - Phân tách chuẩn xác **2 trần bảo hiểm**: trần BHXH/BHYT = `20 × Mức tham chiếu` và trần BHTN = `20 × Lương tối thiểu vùng`.
   - Áp dụng đúng ngưỡng `>= 14 ngày làm việc` không hưởng lương / nghỉ ốm / thai sản trong tháng thì không tính đóng BHXH bắt buộc tháng đó và tự động xuất biến động lên biểu `D02-LT`.
   - Giám sát trần làm thêm giờ theo Điều 107 BLLĐ 2019 (`40h/tháng`, `200h/năm`, hoặc `300h/năm` với ngành nghề đặc thù) và phân tách đúng phần lương OT vượt 100% được **miễn thuế TNCN**.
   - Hỗ trợ quản lý **người phụ thuộc giảm trừ gia cảnh** đúng tháng hiệu lực và khấu trừ `10%` thuế TNCN tại nguồn đối với lao động thử việc/CTV từ `2.000.000đ/lần` trở lên (kèm cờ miễn khấu trừ nếu có cam kết `08/CK-TNCN`).
2. **Bảo mật Dữ liệu Cá nhân (NĐ 13/2023/NĐ-CP & Luật BVDLCN 2026):**
   - Mã hóa ở tầng ứng dụng/DB hoặc che mờ (masking) CCCD, số tài khoản ngân hàng khi hiển thị danh sách; tuyệt đối không ghi lương/CCCD/token ra log Serilog/OpenSearch (`FleetObs`).
   - Toàn bộ bảng nghiệp vụ áp dụng `HasQueryFilter(x => x.OrgId == _orgId)` chống rò rỉ dữ liệu đa tenant.
3. **An toàn Container Render Free 512MB & Vệ sinh Thương hiệu:**
   - Gỡ bỏ `QuestPDF` (SkiaSharp native memory), chuyển toàn bộ kết xuất PDF sang thư viện thuần managed C# **`PdfSharpCore`** dùng font **`DejaVu Sans`** (`fonts-dejavu-core` trong `Dockerfile`) để tránh 100% lỗi `502/503 OOM` khi xuất hàng loạt bảng lương và phiếu lương.
   - Thiết lập biến môi trường trong `Dockerfile`: `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
   - Đảm bảo **0** chuỗi thương hiệu cũ bị cấm trong toàn bộ code, CSS class, UI React, file Excel và file PDF; **0** lộ secret/connection string thật; endpoint `/healthz` phản hồi `200 OK` tức thì không bị block bởi database seeding.

---

## MỤC 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (WAVE 0 / 1 / 2 / 3)

### 6.0. WAVE 0: Thanh lọc Pure React SPA, Anti-OOM & Nền tảng Bảo mật (Bắt buộc trước tiên)
1. **Xóa sạch Razor UI & MVC Legacy:**
   - Xóa toàn bộ thư mục `Views/` (**12 file `.cshtml`**) và 6 MVC Controllers cũ (`LegacyController`, `DeptController`, `EmployeeController`, `LeaveController`, `PayrollController`, `OrgController`) trong `Controllers/Controllers.cs`.
   - Gỡ bỏ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` khỏi `MiniHR.csproj`; đổi `Program.cs` sang `builder.Services.AddControllers();` + `app.MapFallbackToFile("index.html");`.
   - Refactor toàn bộ **68 vị trí** tiền tố CSS kế thừa cũ trong `clientapp/src/App.jsx` (24 chỗ) và `clientapp/src/styles.css` (44 chỗ) sang `.hr-*`. Luôn xóa `wwwroot/assets/index-*` cũ trước khi `npm run build`.
2. **Chuyển `QuestPDF` → `PdfSharpCore` & Tối ưu Render 512MB:**
   - Thay `QuestPDF` bằng `PdfSharpCore` trong `MiniHR.csproj` và `Services/HrExportService.cs`.
   - Cập nhật `Dockerfile` bổ sung 4 biến môi trường giới hạn RAM (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`).
   - Thêm `app.UseForwardedHeaders(...)` trong `Program.cs`, tách `Seeder.SeedAsync` đảm bảo `/healthz` luôn `200 OK` tức thì.
3. **Chuẩn hóa Múi giờ VN, Sinh mã An toàn, Phân trang & Auth SSO:**
   - Tạo `TimeZoneHelper.VietnamNow` (`SE Asia Standard Time` / `Asia/Ho_Chi_Minh`) thay toàn bộ `DateTime.Now` / `DateTime.Today` trong nghiệp vụ chấm công, nghỉ phép, tính lương.
   - Tạo `SequenceGenerator` dùng transaction/atomic sequence thay cho `CountAsync() + 1` khi cấp mã `PBxx`, `NVxxxx`, `HDxxxx`.
   - Xây dựng `PagedResult<T>` chuẩn hóa tham số `?page=1&pageSize=15|25|50&q=...` trên Backend và component `<DataTablePager />` dùng chung cho mọi bảng React.
   - Cấu hình JWT Bearer / Cookie Authentication từ `MiniSSO`, bổ sung `[Authorize]` + `ICurrentUserContext` trên toàn bộ `ApiV1Controller` và `ExportController`.

---

### 6.1. WAVE 1: Hoàn thiện Core HR Master Data, Sơ đồ Tổ chức, Hợp đồng & Chính sách Pháp quy

#### A. DB Schema Delta Wave 1 (`Models/` & `AppDbContext.cs` — Schema `minihr`)
- **Mở rộng `Orgs`:** `+ TaxCode, SocialInsUnitCode, LegalRepresentative, Address, PayrollCutoffDay, PayDateDay, PayrollStdDaysMode, AllowExtendedOt300h, MaxCorrectionsPerMonth`.
- **Mở rộng `Departments`:** `+ ParentDepartmentId (FK self), ManagerEmployeeId (FK), BackupApproverId (FK), LocationId (FK), CostCenterCode, DefaultGlExpenseAccount, BudgetHeadcount, IsActive`.
- **Mở rộng `Employees`:** `+ Gender, DateOfBirth, PersonalEmail, PermanentAddress, CurrentAddress, EmergencyContactName, EmergencyContactPhone, CitizenId, CitizenIssuedDate, CitizenIssuedPlace, JobPositionId (FK), WorkLocationId (FK), ManagerId (FK self), DefaultShiftId (FK), SsoUserId, OfficialDate, ProbationEndDate, ResignedDate, ResignReason, EmploymentType, InsuranceSalary, PersonalTaxCode, HasTaxCommitment08, SocialInsNumber, HealthInsCardNo, BankBin, BankName, BankAccountNo, BankAccountHolder`.
- **Bảng mới Wave 1:** `WorkLocations`, `SalaryGrades`, `JobPositions`, `EmploymentContracts`, `EmployeeDependents`, `StatutoryPolicyConfigs`.

#### B. API Endpoints Wave 1 (`/api/v1/`)
- `GET/POST/PUT /api/v1/orgs` + `POST /api/v1/orgs/switch` (đưa quản lý đa đơn vị từ Razor `/Org` vào React SPA).
- `GET/POST/PUT/DELETE /api/v1/locations` (+ `export.xlsx`, `export.pdf`).
- `GET /api/v1/departments/tree` (dữ liệu Org Chart) + `PUT/DELETE /api/v1/departments/{id:int}` + `export.xlsx/pdf`.
- `GET/POST/PUT/DELETE /api/v1/salary-grades`, `/api/v1/job-positions`, `/api/v1/contracts` (+ `GET /expiring`, `POST /{id}/terminate`), `/api/v1/dependents`, `/api/v1/statutory-policies`.
- Nâng cấp `GET /api/v1/employees` (phân trang `15/25/50`, lọc chi nhánh/trạng thái/loại HĐ, field-level masking theo RBAC) + `DELETE /api/v1/employees/{id}/archive`.

#### C. React SPA Pages Wave 1 (`clientapp/src/`)
- Thêm module/route trong `MODULES`:
  - `/orgs-locations`: Quản lý Pháp nhân, Chi nhánh & Vùng lương I–IV + Geofence/IP.
  - `/org-chart`: Sơ đồ tổ chức cây đa cấp tương tác + Định biên quân số vs thực tế.
  - `/masters/positions-grades`: Danh mục Cấp bậc & Thang bảng lương + Chức danh.
  - `/contracts`: Quản lý Hợp đồng Lao động, Phụ lục & Cảnh báo hết hạn 30 ngày.
  - `/masters/dependents`: Quản lý Người phụ thuộc giảm trừ gia cảnh.
  - `/masters/statutory-policies`: Cấu hình Tham số Bảo hiểm, Lương tối thiểu vùng & Biểu thuế TNCN theo hiệu lực.
- Nâng cấp `/employees` (Drawer 5 tab + phân trang `15/25/50` + ẩn trường lương theo vai trò) và `/departments` (Sửa/Ngừng hoạt động + phân trang + Export).

---

### 6.2. WAVE 2: Ca kíp, Chấm công/OT/Giải trình, Sổ cái Phép & Động cơ Lương/Hoa hồng VN 2024–2026

#### A. DB Schema Delta Wave 2
- **Mở rộng `LeaveRequests`:** `+ LeaveSession (Full/Morning/Afternoon), ActualLeaveDays (decimal), ApproverL1Id, ApprovedL1At, ApproverL2Id, ApprovedL2At, RejectReason, CancelledAt, SlaDueAt`.
- **Mở rộng `Attendances`:** `+ ShiftId (FK), WorkLocationId (FK), LateMinutes, EarlyMinutes, RegularHours, NightHours, OtHours, RawCheckIn, RawCheckOut, CorrectionId (FK?), IsLocked` + đổi index `(OrgId, EmployeeId, WorkDate, ShiftId)` thành **`IsUnique()`**.
- **Mở rộng `PayrollRuns`:** thay `bool Closed` bằng `PayrollRunStatus Status` (`Draft, TimeFrozen, Calculated, Reviewed, FinanceApproved, Locked, Disbursed`), `+ FrozenAt, CalculatedBy, ReviewedBy, ApprovedBy, LockedAt, DisbursedAt, ReopenReason, TotalGross, TotalEmployerCost, TotalNet`.
- **Mở rộng `PayrollLines`:** `+ StandardDays, PaidDays, BaseSalaryProRata, OvertimePay, ExemptOtAmount, CommissionAmount, TaxableAllowances, ExemptAllowances, GrossPay, BhxhEmp, BhytEmp, BhtnEmp, PitTax, AdvanceDeduction, OtherDeduction, NetPay, BhxhEr, BhytEr, BhtnEr, TradeUnionEr, TotalEmployerCost, InsEligible, BankTransferStatus`.
- **Bảng mới Wave 2:** `WorkShifts`, `HolidayCalendars`, `ShiftSchedules`, `AttendanceCorrections`, `OvertimeRequests`, `LeaveBalances`, `LeaveLedgerEntries`, `LeaveMonthAllocations`, `PayComponents`, `PayrollLineDetails`, `PayrollAdjustments`, `CommissionPolicies`, `CommissionLedgers`, `AuditLogs`.

#### B. Backend Services & APIs Wave 2
- Viết mới **`PayrollCalculationEngine`**: tính đủ 8 bước (Pro-rata theo giai đoạn hợp đồng, OT chịu/miễn thuế, Hoa hồng đã duyệt, BHXH/BHYT trần LCS, BHTN trần LTTV theo chi nhánh, TNCN dựa trên `EmployeeDependents` & cấu hình hiệu lực, NSDLĐ `21.5% + 2% KPCĐ`, chặn Net âm).
- Viết mới **`LeaveEngineService`**: tính ngày công trừ lễ/cuối tuần, hỗ trợ 0.5 ngày, check Overlap, tách tháng, cộng/hoàn sổ cái `LeaveLedgerEntries`.
- APIs mới:
  - `/api/v1/shifts`, `/api/v1/holidays`, `/api/v1/shift-schedules` (+ `POST /bulk-assign`).
  - `/api/v1/attendance-corrections` (+ `/{id}/approve`), `/api/v1/overtimes` (+ `/{id}/approve`).
  - `/api/v1/leaves/{id}/cancel`, `/api/v1/leave-balances`.
  - `/api/v1/pay-components`, `/api/v1/payrolls/{id}/freeze|calculate|review|approve|lock|reopen|disburse`, `/api/v1/payroll-adjustments`.
  - `/api/v1/commission-policies`, `/api/v1/commissions` (+ `POST /sync`, `POST /{id}/verify`, `POST /{id}/approve`).

#### C. React SPA Pages Wave 2
- Nâng cấp `/attendance` (gắn Ca làm việc, lọc ngày/kỳ/ca/phòng ban, phân trang `15/25/50`, nút Excel/PDF trên toolbar) + `/leaves` (chọn 0.5 ngày, hiển thị số phép khả dụng realtime, phân trang `15/25/50`, nút Excel/PDF trên toolbar).
- Thêm màn hình mới: `/masters/shifts-holidays`, `/shift-schedules` (ma trận lịch ca tháng), `/attendance-corrections`, `/overtimes`, `/masters/leave-balances` (xem Sổ cái phép), `/masters/pay-components`, `/masters/commission-policies`, `/commissions`.
- Nâng cấp `/payrolls` & `PayrollDrawer`: Stepper 7 bước trạng thái, xem chi tiết phân rã `PayrollLineDetails` (Thu nhập / Khấu trừ NLĐ / NSDLĐ), nút `Mở lại / Tạo Điều chỉnh` có ghi AuditLog.

---

### 6.3. WAVE 3: 10 Báo cáo Quản trị & Tuân thủ, Cổng ESS & Tích hợp Hệ sinh thái

#### A. Backend Workers, Reports & Ecosystem Connectors
- **4 Background Jobs (`IHostedService`):** `AutoAbsentSweeperJob` (`04:00` VN), `LeaveAccrualAndExpiryJob` (`01` hằng tháng & `01/01` & `31/03`), `ContractExpiryAlertJob` (`08:00` hằng ngày), `ApprovalSlaEscalationJob` (mỗi giờ).
- **10 Endpoints Báo cáo & Export (`ClosedXML` + `PdfSharpCore`):**
  - `GET /api/v1/reports/payroll-cost` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/bhxh-d02lt` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/pit-05kk` & `pit-annual-05qtt` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/bank-unc/{payrollRunId}` (+ `.xlsx` mẫu chuyển khoản lô)
  - `GET /api/v1/reports/attendance-ot-matrix` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/commissions-bi` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/turnover-bi` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/contracts-leave-liability` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/reports/audit-logs` (+ `.xlsx` / `.pdf`)
  - `GET /api/v1/export/employees/{id}/payslip.pdf?period=yyyy-MM` (cho phép chọn kỳ cụ thể, bảo vệ RBAC).
- **Integrations:**
  - `POST /api/v1/integrations/commission-events` (HMAC Idempotent nhận doanh số từ `MiniSales`, `DropshipOpsVN`, `MiniShowroom` và lệnh sửa chữa từ `MiniService`).
  - `POST /api/v1/contracts/{id}/send-minisign` & webhook callback từ `MiniSign`.
  - `POST /api/v1/payrolls/{id}/push-accounting` đẩy bút toán tổng hợp sang `QinvoiceLite` / Phân hệ Kế toán.

#### B. React SPA Pages Wave 3
- **Phân hệ Báo cáo & BI (`/reports/*`):** 10 tab/màn hình báo cáo chuyên sâu có biểu đồ SVG, lọc đa chiều, phân trang `15/25/50`, drill-down Drawer và nút Excel/PDF.
- **Cổng Tự phục vụ Nhân viên (`/ess`):**
  - Check-in / Check-out GPS/Wifi/QR theo múi giờ Việt Nam.
  - Xem lịch phân ca cá nhân, quỹ phép năm theo sổ cái, nộp/hủy đơn phép, gửi giải trình công & đơn OT.
  - Xem doanh số/KPI hoa hồng tạm tính và tải Phiếu lương PDF cá nhân bảo mật từng tháng.
