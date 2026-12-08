# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & KỸ THUẬT CHUYÊN SÂU — MINIFORM (ENTERPRISE FORM, WORKFLOW & AUDIT PLATFORM)

> **Phạm vi tài liệu**: Phân tích hiện trạng mã nguồn thực tế của `MiniForm`, chẩn đoán thẳng thắn các điểm yếu nghiệp vụ/kiến trúc và thiết kế chuẩn Enterprise SaaS Việt Nam 2026 (đối chiếu chuẩn **Base Request / Base Workflow, SAP Build Process Automation, Odoo Studio/Approvals, MISA AMIS Quy trình, KiotViet/Sapo Ops**).
>
> **Nguyên tắc kiến trúc bắt buộc**: 100% **React SPA (`clientapp/` — Vite + React)** biên dịch ra `wwwroot/`, **cấm tuyệt đối HTML/JS thuần đa tệp, Razor `.cshtml` hoặc `<iframe>` nhúng màn hình**; đầy đủ Master Data phân trang `15 / 25 / 50`; xuất **Excel (`.xlsx`)** và **PDF tiếng Việt (`PdfSharpCore` tối ưu Render 512MB)** hiển thị trực tiếp trên thanh công cụ trang chủ và mọi màn hình.

---

## MỤC LỤC
1. [Section 1: Hiện trạng thực tế & Chẩn đoán Trực diện](#section-1-hiện-trạng-thực-tế--chẩn-đoán-trực-diện)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc (100% React SPA)](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc-100-react-spa)
4. [Section 4: Hệ thống Báo cáo Quản trị, Tài chính & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-tài-chính--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA — Wave 1/2/3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-db-schema-delta-api-endpoints-react-spa--wave-123)

---

## Section 1: Hiện trạng thực tế & Chẩn đoán Trực diện

### 1.1. Kiểm kê chính xác mã nguồn thực tế (`MiniForm`)

Kết quả đọc trực tiếp toàn bộ mã nguồn của `MiniForm` ghi nhận chính xác các thành phần đang tồn tại:

| Thành phần | Số lượng thực tế | Chi tiết chính xác theo mã nguồn |
|---|---:|---|
| **Entities (EF Core / DB Tables)** | **5** | Trong `Models/Entities.cs` & `Data/AppDbContext.cs`: `Org`, `FormTemplate`, `IssuedForm`, `DynamicForm`, `FormSubmission`. *(Lưu ý: `FormFieldDef` chỉ là `record` DTO serialize thành chuỗi JSON trong `DynamicForm.SchemaJson`, không phải bảng quan hệ).* |
| **API Routes (`Program.cs`)** | **30** | **Auth/Health (6)**: `GET /api/auth/config`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`, `GET /api/whoami`, `GET /healthz`.<br>**Orgs (2)**: `GET /api/orgs`, `POST /api/orgs/register`.<br>**DynamicForms (8)**: `GET /api/forms/dashboard`, `GET /api/forms`, `GET /api/forms/{id}`, `POST /api/forms`, `PUT /api/forms/{id}`, `POST /api/forms/{id}/publish`, `POST /api/forms/{id}/archive`, `GET /api/forms/{id}/export-csv`.<br>**Export (3)**: `GET /api/v1/export/forms.xlsx`, `GET /api/v1/export/forms/{id}/summary.pdf`, `GET /api/v1/export/submissions/{id}/form.pdf`.<br>**Public Forms (2)**: `GET /api/public/forms/{slug}`, `POST /api/public/forms/{slug}/submit`.<br>**Submissions (3)**: `GET /api/submissions`, `GET /api/submissions/{id}`, `POST /api/submissions/{id}/review`.<br>**Templates/Serials & Import (6)**: `POST /api/templates`, `GET /api/templates`, `POST /api/templates/{id}/allocate`, `POST /api/templates/{id}/cancel/{no}`, `GET /api/templates/{id}/report`, `POST /api/import/form-templates`. |
| **UI Screens (`wwwroot/index.html`)** | **6 màn hình HTML/JS thuần** (`0` React SPA) | Thư mục `clientapp/` **KHÔNG TỒN TẠI**. Toàn bộ UI nằm trong 1 tệp `wwwroot/index.html` dài 1.077 dòng dùng `innerHTML` string template:<br>1. `dashboard` (*Tổng quan Biểu mẫu*)<br>2. `forms` (*Danh sách Biểu mẫu Động*)<br>3. `builder` (*Trình tạo Schema Động*)<br>4. `public` (*Nộp Hồ sơ Công khai*)<br>5. `submissions` (*Danh sách Hồ sơ nộp*)<br>6. `templates` (*Dải số Phôi & Cấp phát*)<br>Kèm 3 ngăn kéo chi tiết (`form`, `submission`, `template`) và 3 modal (`cmdOpen`, `authModal`, `new-template`). |
| **Dữ liệu Seed (`Data/Seeder.cs`)** | **1 Org, 6 Templates, 8 Issued, 16 Forms, 42 Submissions** | `FORM-ONBOARD`, `FORM-EXPENSE`, `FORM-SURVEY`, `FORM-TESTDRIVE`, `FORM-CSAT`, `FORM-WARRANTY`, `FORM-QUOTE-B2B`, `FORM-VIP-CARD`, `FORM-IMPORT-1688`, `FORM-CSAT-2472`, `FORM-KOC-REG`, `FORM-RMA-RETURN`, `FORM-DISCOUNT-HTC`, `FORM-B2B-ACCEPT`, `FORM-COD-VIETQR`, `FORM-WMS-TRANSFER` và `SUB-2026-0001` đến `SUB-2026-0042`. |

---

### 1.2. Điểm Trưởng thành Nghiệp vụ (Business Maturity Score): **3.2 / 10**

| Trụ cột đánh giá | Điểm (/10) | Hiện trạng thực tế từ mã nguồn |
|---|---:|---|
| 1. Kiến trúc Frontend (React SPA Purity) | **0.5 / 10** | Vi phạm nghiêm trọng quy chuẩn: chưa có `clientapp/` (Vite + React), chạy 100% bằng `wwwroot/index.html` + `innerHTML` vanilla JS. Không có phân trang `15/25/50`. |
| 2. Động cơ Thiết kế Biểu mẫu (Form Schema Engine) | **3.5 / 10** | Chỉ có 6 kiểu trường cơ bản (`text`, `number`, `date`, `select`, `textarea`, `checkbox`). Thiếu hoàn toàn logic rẽ nhánh điều kiện, trường tính toán, bảng lặp nhiều dòng (`repeater`), tệp đính kèm, chữ ký, tra cứu Master Data. |
| 3. Luồng Phê duyệt & Máy trạng thái (Workflow Engine) | **2.0 / 10** | Chỉ có 1 bước duyệt nhị phân `Pending -> Approved | Rejected` (`ReviewSubmissionDto(bool Approve, string? Note)`). Không có duyệt nhiều cấp, không có trả lại bổ sung, không có ủy quyền, không có hủy/thu hồi sau duyệt. |
| 4. Quản trị Danh mục Master Data | **2.0 / 10** | Chỉ có danh mục Biểu mẫu và Dải phôi thô. Dữ liệu Phòng ban, Trung tâm chi phí, Showroom, Kho, Cửa khẩu bị hardcode lặp lại dưới dạng chuỗi tĩnh bên trong `SchemaJson` của từng biểu mẫu. |
| 5. Cơ chế SLA, Nhắc việc & Leo thang | **0.0 / 10** | Không có trường `DueAt`, `SlaHours`, không cảnh báo quá hạn, không tự động leo thang lên cấp trên. |
| 6. Báo cáo Quản trị & BI Đa chiều | **3.0 / 10** | Dashboard mới đếm tổng số phiếu, biểu đồ cột theo biểu mẫu và donut 3 trạng thái. Không tính được TAT, tỷ lệ vi phạm SLA, điểm nghẽn theo người duyệt hay tổng giá trị tài chính đang trình duyệt. |
| 7. Bảo mật, RBAC & Kiểm soát Rủi ro | **2.5 / 10** | 2 endpoint đột biến dữ liệu (`POST /api/orgs/register`, `POST /api/import/form-templates`) **bị bỏ trống `.RequireAuthorization()`**; middleware tenant cho phép đổi `OrgId` chỉ bằng `X-Api-Key` mà không ràng buộc với JWT user; không chặn tự duyệt (`Maker == Checker`). |
| 8. Xuất tệp Sống & Sẵn sàng Cloud 512MB | **6.5 / 10** | Đã có `ClosedXML` xuất `.xlsx` 3 sheet và `QuestPDF` xuất `.pdf` tiếng Việt có font `DejaVu Sans` trong `Dockerfile`, có CSV injection neutralization (`SafeCsvCell`). Tuy nhiên `QuestPDF` dùng native SkiaSharp dễ gây OOM trên Render Free 512MB (cần chuyển sang `PdfSharpCore` + GC limits) và thiếu xuất PDF/Excel ở cấp độ báo cáo quản trị/SLA. |

---

### 1.3. Chẩn đoán Thẳng thắn: Vì sao Business Logic hiện tại quá mỏng (Brutal Diagnosis)

1. **Nghịch lý "Seed thì Enterprise, Engine thì Toy-CRUD"**:
   - `Data/Seeder.cs` thiết kế 16 biểu mẫu cực kỳ sát thực tế vận hành doanh nghiệp Việt Nam (`FORM-EXPENSE` đề nghị tạm ứng 8,5 triệu, `FORM-DISCOUNT-HTC` duyệt chiết khấu vượt khung 8,5%–14%, `FORM-IMPORT-1688` nhập lô 185.000 CNY, `FORM-B2B-ACCEPT` nghiệm thu xuất hóa đơn, `FORM-RMA-RETURN` đổi trả 1-1).
   - Thế nhưng `FormService.cs` chỉ cho phép **1 người bấm nút `Approve` hoặc `Reject` duy nhất một lần** (`ReviewSubmissionAsync` L431–444). Thực tế, một phiếu đề nghị chiết khấu 14% (`SUB-2026-0035`) hay tạm ứng 8,5 triệu (`SUB-2026-0003`) **không bao giờ được phép xử lý chỉ qua 1 cấp duy nhất**, càng không thể không có quy trình trả lại bổ sung hóa đơn (`SUB-2026-0004` bị ép `Rejected` chết thay vì chuyển `ReturnedForRevision` để nhân viên đính kèm hóa đơn GTGT).
2. **Sửa Biểu mẫu làm hỏng Lịch sử Hồ sơ (`UpdateFormAsync` L288–308)**:
   - Khi cập nhật biểu mẫu đã `Published`, `FormService` ghi đè trực tiếp chuỗi `SchemaJson` trên cùng bản ghi `DynamicForm` và chỉ tăng `f.Version += 1`. `FormSubmission` không lưu `FormVersionId` hay snapshot schema tại thời điểm nộp. Hậu quả: chỉ cần sửa tên khóa (`name`) hoặc xóa bớt 1 trường trong v2, toàn bộ hồ sơ nộp ở v1 khi mở Drawer hoặc in PDF (`ExportSubmissionPdfAsync` L348–364) bị lệch nhãn, rơi dữ liệu xuống cuối bảng dưới dạng raw key, **phá vỡ tính toàn vẹn kiểm toán**.
3. **Lỗ hổng Bảo mật & Phân quyền Chí mạng**:
   - `POST /api/orgs/register` (`Program.cs` L347) và `POST /api/import/form-templates` (`Program.cs` L356) **không có `.RequireAuthorization()`** — ai cũng có thể gọi ẩn danh để tạo Org mới hoặc chèn dải phôi hóa đơn giả.
   - `Program.cs` L199–211 đọc `X-Api-Key` / cookie `org_key` để gán `ITenantContext.OrgId` nhưng **không đối chiếu xem user trong JWT có thuộc Org đó không** → lỗ hổng vượt ranh giới tenant nếu lộ hoặc đoán được `ApiKey` (như `"demo-form"`).
   - Không có khái niệm Vai trò (`Role`) trong `FormService`: người tạo hồ sơ (`SubmitterEmail`) hoàn toàn có thể tự bấm `Approve` chính khoản tạm ứng hoặc chiết khấu của mình nếu có tài khoản đăng nhập.
4. **Lỗi Tranh chấp Đồng thời (Concurrency Race Conditions)**:
   - `AllocateAsync` (`FormService.cs` L108–120) đọc `t.NextNo`, ghi `IssuedForm`, rồi `t.NextNo = no + 1` mà **không dùng transaction serializable / `ROWLOCK` / `RowVersion`**. Khi 2 request cùng cấp phôi đồng thời sẽ đụng `IX_Issued_OrgId_TemplateId_No` và sập lỗi 500.
   - `SubmitPublicFormAsync` (`FormService.cs` L361–365) đếm `CountAsync + 1` để sinh `SubmissionCode`, dễ trùng mã hoặc tạo khoảng trống khi nhiều người nộp cùng lúc.
5. **Xác thực Dữ liệu Nộp Công khai (Public Submit) lỏng lẻo & Dễ bị Spam**:
   - `SubmitPublicFormAsync` (`FormService.cs` L351–360) chỉ kiểm tra `Required` không rỗng. Không validate định dạng Email, SĐT, MST, số âm/lớn hơn ngưỡng (`score = 999` hay `discountPercent = -50`), giá trị nằm ngoài `Options` của `select`, hay lọc bỏ trường rác tiêm vào `DataJson`.
   - Endpoint `AllowAnonymous` `POST /api/public/forms/{slug}/submit` không có Rate Limit, không có Honeypot/Turnstile hoặc OTP xác thực cho các biểu mẫu nhạy cảm (RMA, Bảo hành).
6. **Cắt cụt Dữ liệu & Chức năng Treo (Dead Backend APIs)**:
   - `ListSubmissionsAsync` (`FormService.cs` L395) hardcode `.Take(200)` mà không trả về `totalCount` hoặc tham số phân trang — vượt quá 200 hồ sơ thì dữ liệu cũ biến mất khỏi giao diện quản trị.
   - Backend đã viết `PUT /api/forms/{id}` và `POST /api/forms/{id}/archive` nhưng `wwwroot/index.html` **không hề có nút Sửa biểu mẫu hay Lưu trữ (Archive)** nào gọi tới 2 API này.
7. **Không có Hợp đồng Giá trị Tài chính & Tích hợp Hệ sinh thái**:
   - Các trường tiền tệ (`amount`, `totalCny`, `discountAmount`, `paidAmount`) bị nhốt trong `DataJson` dạng text tự do, khiến hệ thống không thể tổng hợp ngân sách đã duyệt, không cảnh báo vượt hạn mức, và không tự động kích hoạt nghiệp vụ sang `QinvoiceLite` (hóa đơn VAT), `MiniHTC` (đơn hàng xe), `MiniService` (lệnh sửa chữa), `MiniStamp` (tem bảo hành) hay `DropshipOpsVN` (lô nhập 1688).

---

## Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái

### 2.1. Vòng đời Biểu mẫu Động & Phiên bản Bất biến (Form Schema & Conditional Engine)

Mỗi biểu mẫu trong `MiniForm` phải tách làm 2 tầng thực thể: **`DynamicForm`** (định danh biểu mẫu, slug, danh mục, người sở hữu, quy trình mặc định) và **`FormVersion`** (bản chụp bất biến của `SchemaJson`, `ConditionalRulesJson`, `ValidationRulesJson`, `LayoutJson`).

1. **Vòng đời `DynamicForm.Status`**:
   - `Draft` (Đang thiết kế v1) → `Published` (Khóa cứng `FormVersion v1`, mở public slug hoặc nội bộ) → `NewVersionDraft` (Tạo bản nháp v2 song song mà **vẫn giữ v1 chạy cho người dùng**) → `Published` (Nâng cấp `ActiveVersionId = v2`, toàn bộ hồ sơ mới gắn `v2`, hồ sơ cũ vẫn giữ nguyên `FormVersionId = v1`) → `Suspended` (Tạm ngưng tiếp nhận hồ sơ mới, vẫn cho duyệt hồ sơ tồn) → `Archived` (Chỉ đọc & kiểm toán).
2. **15 Kiểu Trường Dữ liệu Doanh nghiệp (`FormFieldDef.Type`)**:
   - Cơ bản: `text`, `textarea`, `number`, `currency` (gắn mã tiền tệ VND/CNY/USD, định dạng dấu phân cách), `date`, `datetime`, `select`, `multiselect`, `radio`, `checkbox`.
   - Nâng cao:
     - `file`: Tải lên tệp chứng từ PDF/JPG/PNG (kiểm tra dung lượng, MIME, lưu hash SHA-256).
     - `signature`: Chữ ký điện tử vẽ tay Canvas / xác nhận OTP ký số.
     - `repeater_table`: Bảng chi tiết nhiều dòng (VD: bảng kê chứng từ công tác phí gồm *Ngày, Diễn giải, Số HĐĐT, Thành tiền*).
     - `lookup_master`: Liên kết trực tiếp Master Data (`OrgUnit`, `LookupDataset` Kho/Showroom/Mẫu xe/Cửa khẩu) thay vì nhập tay chuỗi rời rạc.
     - `computed`: Trường tự tính bằng biểu thức an toàn (VD: `SUM(items.amount)`, `amount * exchangeRate`, `discountAmount / orderTotal * 100`).
3. **Động cơ Logic Điều kiện (Conditional Logic Engine)**:
   - `visibleWhen`: Ẩn/hiện trường hoặc cả Section theo giá trị trường khác (VD: chỉ hiện khối `"Thông tin hóa đơn GTGT"` khi `amount >= 2000000`).
   - `requiredWhen`: Bắt buộc động (VD: trên `FORM-EXPENSE`, nếu `amount > 10000000` bắt buộc đính kèm `file` báo giá cạnh tranh; trên `FORM-TESTDRIVE`, nếu `hasLicense == false` khóa nút Nộp và hiện thông báo điều kiện).
   - `crossFieldRules`: So sánh chéo (VD: `etaDate >= handoverDate`, `discountPercent <= 15`).

---

### 2.2. Máy trạng thái Hồ sơ & Luồng Phê duyệt Đa cấp (Submission & Multi-Level Approval State Machine)

Thay thế hoàn toàn 3 trạng thái thô (`Pending | Approved | Rejected`) bằng **Máy trạng thái 10 trạng thái chuẩn Doanh nghiệp** có lịch sử từng bước (`SubmissionApprovalTask`) và log kiểm toán bất biến (`SubmissionAuditLog`):

```mermaid
flowchart TD
    A["Draft (Lưu nháp người nộp)"] -->|Nộp hồ sơ| B["Submitted (Đã tiếp nhận - Khóa PayloadHash)"]
    P["Public Runner / Webhook"] -->|Validate Schema & Rate Limit| B
    B -->|Auto-Triage / Rule Engine| C{"Điều kiện định tuyến"}
    C -->|Tự động đạt chuẩn / Survey CSAT >= 7| G["Approved (Phê duyệt hoàn tất)"]
    C -->|Cần duyệt cấp 1..N| D["InReview_StepN (Đang duyệt theo bước)"]
    D -->|Yêu cầu chỉnh sửa| E["ReturnedForRevision (Trả về bổ sung)"]
    E -->|Người nộp bổ sung & gửi lại| D
    E -->|Quá hạn bổ sung 7 ngày / Tự hủy| W["Withdrawn (Người nộp rút hồ sơ)"]
    D -->|Thiếu thông tin chờ đối tác| H["OnHold (Tạm hoãn chờ xác minh)"]
    H -->|Mở khóa tiếp tục| D
    D -->|Quá hạn SLA 100%| F["Escalated (Leo thang lên Cấp trên / Backup)"]
    F -->|Xử lý bước leo thang| D
    F -->|Phê duyệt bước cuối| G
    D -->|Từ chối có mã lý do| R["Rejected (Từ chối - Đóng hồ sơ)"]
    F -->|Từ chối| R
    G -->|Trigger Outbound Integration| I["Dispatched (Đã đồng bộ sang App đích)"]
    G -->|Phát hiện sai sót / Hủy chứng từ| V["Voided (Hủy/Thu hồi quyết định + Bù trừ)"]
    I -->|Compensating Action thành công| V
```

**Giải thích chuyển trạng thái cốt lõi & ngoại lệ**:
- **`Draft` → `Submitted`**: Cho phép nhân viên nội bộ hoặc đối tác B2B lưu nháp phiếu phức tạp (`FORM-IMPORT-1688`, `FORM-B2B-ACCEPT`) trước khi gửi. Khi chuyển sang `Submitted`, hệ thống sinh mã tuần tự an toàn concurrency (PostgreSQL Sequence / Atomic Counter), đóng băng `FormVersionId` và tính `PayloadSha256`.
- **`InReview_StepN` (Sequential / Parallel / Quorum / Threshold)**:
  - *Sequential*: Bước 1 (Trưởng phòng) → Bước 2 (Kế toán kiểm tra chứng từ) → Bước 3 (CFO nếu `amount > 20.000.000 VNĐ`).
  - *Parallel (ALL)*: Yêu cầu cả Kho vận và Tài chính cùng duyệt mới qua bước.
  - *Quorum (N of M)*: Chỉ cần 1 trong 3 Quản lý Khu vực duyệt (First-responder wins).
- **`ReturnedForRevision` (Trả về bổ sung — khắc phục tử huyệt hiện tại)**:
  - Thay vì `Rejected` cứng khi thiếu hóa đơn GTGT (`SUB-2026-0004`) hoặc sai biển số (`SUB-2026-0020`), người duyệt chọn **Trả về bổ sung** kèm trường cần sửa (`ReturnedFieldsJson`) và hạn bổ sung (`RevisionDueAt`).
  - Người nộp nhận link bảo mật (JWT hoặc OTP token cho Public user) để cập nhật lại trường thiếu và nộp lại (`ResubmitCount += 1`), giữ nguyên lịch sử phiên bản cũ trong `SubmissionAuditLog`.
- **`Escalated` (Leo thang tự động khi vi phạm SLA)**:
  - Khi bước duyệt vượt 75% `SlaHours`: gửi cảnh báo nhắc việc. Khi vượt 100% `SlaHours`: chuyển trạng thái bước sang `Escalated`, tự động giao thêm quyền xử lý cho `EscalationTargetRole` (quản lý cấp trên trực tiếp hoặc người được ủy quyền `ApprovalDelegation`).
- **`Voided` (Hủy / Thu hồi quyết định đã duyệt — Reversal Flow)**:
  - Trong vận hành thực tế, kế toán hoặc lãnh đạo đôi khi phát hiện hồ sơ đã `Approved` bị trùng hoặc sai số tiền/sai khách hàng. Hệ thống cấm xóa cứng dữ liệu; chỉ cho phép Role có quyền (`FinanceController` / `SystemTenantAdmin`) thực hiện **Thu hồi/Hủy quyết định (`Voided`)** kèm lý do bắt buộc, thu hồi dải số phôi đã cấp (nếu có) và bắn sự kiện webhook `submission.voided` để app đích (`QinvoiceLite`, `MiniHTC`) thực hiện **Compensating Action** (lập hóa đơn điều chỉnh/hủy đơn chiết khấu).

---

### 2.3. Năm Luồng Nghiệp vụ Hàng ngày & Kịch bản Xử lý Ngoại lệ (End-to-End Playbooks)

#### Luồng 1: Phê duyệt Tài chính & Chiết khấu theo Ngưỡng (`FORM-EXPENSE`, `FORM-DISCOUNT-HTC`, `FORM-IMPORT-1688`)
1. **Khởi tạo**: Nhân viên hoặc đại lý điền phiếu qua React Form Runner; trường `computed` tự quy đổi `CNY -> VND` hoặc tính `discountPercent`.
2. **Kiểm tra Tự động (Pre-flight Validation)**:
   - Chặn ngay ở client + server nếu thiếu tệp đính kèm hóa đơn GTGT khi `amount >= 200.000đ` (theo quy định thanh toán không dùng tiền mặt/hóa đơn điện tử), hoặc khi `discountPercent > maxHardCap (15%)`.
   - Chặn tuyệt đối nếu `SubmitterEmail == ApproverEmail` (**Chống tự duyệt — Maker != Checker**).
3. **Định tuyến Động theo `ApprovalAuthorityMatrix`**:
   - `< 5.000.000 VNĐ` hoặc `discount <= 5%`: 1 cấp (Trưởng bộ phận / ASM).
   - `5.000.000 – 30.000.000 VNĐ` hoặc `discount 5% – 10%`: 2 cấp (Trưởng bộ phận → Kế toán/Giám đốc vùng).
   - `> 30.000.000 VNĐ` hoặc `discount > 10%`: 3 cấp (→ CFO/Ban Giám đốc).
4. **Ngoại lệ**: Nếu Kế toán phát hiện hóa đơn sai MST → bấm `ReturnForRevision`; nhân viên tải lại PDF/XML hóa đơn mới và gửi lại thẳng vào Bước 2 (Kế toán) mà không phải bắt đầu lại từ Bước 1 (tùy cấu hình `ResumeFromReturnedStep`).

#### Luồng 2: Tiếp nhận Công khai, CSAT 24h/72h & Bảo hành RMA (`FORM-TESTDRIVE`, `FORM-CSAT-2472`, `FORM-RMA-RETURN`)
1. **Tiếp nhận Công khai an toàn**: Người dùng ngoài truy cập `/public/:slug` (hoặc `/api/v1/public/forms/:slug`), xác nhận đồng ý xử lý dữ liệu cá nhân (NĐ 13/2023), vượt kiểm tra Rate Limit + Turnstile/Honeypot.
2. **Nhận Mã Tra cứu & Biên nhận**: Trả về `SubmissionCode` + `TrackingToken` (chữ ký HMAC ngắn gọn để khách tự tra cứu tiến độ hồ sơ tại `/track` mà không lộ dữ liệu người khác).
3. **Tự động hóa theo Điểm số**:
   - Với `FORM-CSAT-2472`: Nếu `npsScore >= 8` → Tự động chuyển `Approved` + cộng điểm hội viên; nếu `npsScore <= 6` → Tự động gắn cờ `Priority = Critical`, mở Ticket khiếu nại khẩn trong `InReview` gửi ngay cho Trưởng bộ phận CSKH với SLA **4 giờ**.
   - Với `FORM-RMA-RETURN`: Kiểm tra tự động mã tem `MiniStamp` qua API/Webhook trước khi cho đi tiếp tới bước Giám định kỹ thuật viên Kho Long Biên / Thủ Đức.

#### Luồng 3: Ủy quyền Nghỉ phép & Chia sẻ Tải duyệt (Delegation & Load-Balanced Routing)
1. Trước khi nghỉ phép/công tác, `Nguyễn Văn A` tạo bản ghi `ApprovalDelegation` giao quyền duyệt biểu mẫu thuộc nhóm `Tài chính` (hoặc toàn bộ) cho `Trần Thị B` trong khoảng `[FromDate, ToDate]` với mức trần `MaxAmountVnd`.
2. Mọi hồ sơ mới gửi đến `A` tự động gán `EffectiveAssignee = B` (hiển thị rõ badge `"Ủy quyền từ Nguyễn Văn A"`). Khi hết `ToDate`, hệ thống tự thu hồi quyền ủy quyền; các hồ sơ tồn chưa xử lý tự động quay về hàng đợi của `A` hoặc leo thang.

#### Luồng 4: Tích hợp Liên ứng dụng (Cross-App Ecosystem Handoffs)
- `FORM-B2B-ACCEPT` chuyển `Approved` → Kích hoạt Webhook `Outbox` gửi payload (Hợp đồng, MST, Số lượng, Ngày nghiệm thu) sang **`QinvoiceLite`** để tạo Dự thảo Hóa đơn VAT TT78. Khi `QinvoiceLite` trả callback thành công (`invoiceNo`), `MiniForm` chuyển trạng thái hồ sơ sang `Dispatched` và khóa mã hóa đơn tham chiếu vào hồ sơ.
- `FORM-DISCOUNT-HTC` chuyển `Approved` → Đồng bộ tỷ lệ chiết khấu được duyệt về **`MiniHTC`** / **`MiniShowroom`** theo `orderRef`.
- `FORM-IMPORT-1688` / `FORM-WMS-TRANSFER` chuyển `Approved` → Gửi lệnh tạo lô nhập/phiếu điều chuyển sang **`DropshipOpsVN`** / **`MiniWMS`**.
- `FORM-TESTDRIVE` / `FORM-WARRANTY` chuyển `Approved` → Đồng bộ lịch hẹn lái thử hoặc yêu cầu bảo hành sang **`MiniDMS`** / **`MiniService`**.

#### Luồng 5: Cấp phát & Kiểm soát Phôi Ấn chỉ Tuần tự (`FormTemplate` & `IssuedForm`)
1. Khóa đồng thời ở tầng DB (`BEGIN TRANSACTION` + `UPDLOCK/ROWLOCK` trên PostgreSQL hoặc Optimistic `RowVersion` retry loop) khi cấp số tiếp theo (`NextNo`), đảm bảo **0% trùng số serial**.
2. Kiểm soát kép khi **Hủy số phôi đã cấp (`IssuedForm.Status = Used -> Cancelled`)**: yêu cầu nhập mã lý do chuẩn (`Sai MST`, `Sai đơn giá`, `Hỏng phôi in`, `Thay thế chứng từ`), tự động ghi log kiểm toán người hủy, thời điểm hủy, và liên kết số chứng từ thay thế (`ReplacedBySerial`).
3. Cảnh báo tự động khi tỷ lệ phôi còn lại (`remaining / total`) xuống dưới ngưỡng **15%** để kịp thời thông báo phát hành dải phôi mới.

---

## Section 3: Hệ thống Màn hình Master Data bắt buộc (100% React SPA)

Toàn bộ màn hình dưới đây phải triển khai **100% bằng React Component trong `clientapp/src/`**, hiển thị trực tiếp trong **Sidebar chia nhóm nghiệp vụ** (có ô lọc nhanh menu), mỗi màn hình đều có:
- **Thanh công cụ chuẩn**: Tìm kiếm từ khóa + Bộ lọc đa điều kiện + Nút **`+ Thêm mới`**, **`Xuất Excel (.xlsx)`**, **`In / Tải PDF`**.
- **Bảng dữ liệu phân trang bắt buộc**: Chọn **`15 / 25 / 50` dòng/trang**, footer hiển thị `Trang X / Y · Tổng N bản ghi`, hỗ trợ sắp xếp cột và nhấp dòng để mở Drawer chi tiết/CRUD.

| STT | Nhóm Sidebar | Màn hình Master Data | Bảng DB & Khóa ngoại (FK) | Toàn bộ Cột Nghiệp vụ Bắt buộc (1:1 — Không rút gọn) | Hiện trạng |
|---:|---|---|---|---|---|
| 1 | Biểu mẫu & Schema | **Danh mục Biểu mẫu & Phiên bản (`DynamicForm` + `FormVersion`)** | `DynamicForm` → FK `CategoryId`, `DefaultWorkflowId`, `OrgUnitId`, `ActiveVersionId` | `Code`, `Title`, `CategoryName`, `OwnerOrgUnit`, `WorkflowName`, `ActiveVersionNo`, `FieldCount`, `HasConditionalLogic`, `RequireAuthSubmit`, `RequirePiiConsent`, `PublicSlug`, `TotalSubmissions`, `PendingCount`, `Status`, `PublishedAt`, `UpdatedBy` | Có một phần (thiếu sửa/archive/version/FK/phân trang) |
| 2 | Biểu mẫu & Schema | **Danh mục Nhóm Biểu mẫu (`FormCategory`)** | `FormCategory` (`OrgId`) | `Code`, `Name`, `IconColor`, `ParentCategoryId`, `DefaultSlaHours`, `RetentionDays`, `FormsCount`, `SortOrder`, `IsActive`, `CreatedAt` | **Thiếu hoàn toàn** |
| 3 | Biểu mẫu & Schema | **Từ điển Dữ liệu Lookup (`LookupDataset` & `LookupItem`)** | `LookupDataset` → `LookupItem` (`DatasetId`, `ParentItemId`) | *Dataset*: `Code` (`DEALER_BRANCH`, `WAREHOUSE_HUB`, `CAR_MODEL`, `BORDER_GATE`, `COST_CENTER`), `Name`, `SourceType` (`Static/ApiSync`), `ItemsCount`, `UpdatedAt`.<br>*Item*: `ItemCode`, `Label`, `ExtraValue` (VNĐ/Khu vực), `ParentCode`, `SortOrder`, `IsActive` | **Thiếu hoàn toàn** *(đang hardcode trong JSON)* |
| 4 | Tổ chức & Phân quyền | **Danh mục Đơn vị, Phòng ban & Cost Center (`OrgUnit`)** | `OrgUnit` (`OrgId`, `ParentUnitId`, `ManagerUserId`) | `UnitCode`, `UnitName`, `UnitType` (`Company/Branch/Department/Warehouse/Showroom`), `CostCenterCode`, `ParentUnitName`, `ManagerEmail`, `MonthlyBudgetLimitVnd`, `ActiveMemberCount`, `IsActive` | **Thiếu hoàn toàn** |
| 5 | Quy trình & SLA | **Danh mục Quy trình Phê duyệt (`WorkflowDefinition` & `WorkflowStep`)** | `WorkflowDefinition` → `WorkflowStep` (`WorkflowId`, `SlaPolicyId`) | *Workflow*: `WorkflowCode`, `Name`, `RoutingMode` (`Sequential/Parallel/RuleBased`), `AllowSelfApproval` (Mặc định `false`), `StepsCount`, `AppliedFormsCount`, `IsActive`.<br>*Step*: `StepNo`, `StepName`, `ApproverType` (`Role/User/DeptManager/CostCenterOwner`), `ApproverTarget`, `ApprovalMode` (`All/AnyOne`), `ConditionExpr`, `AllowReturnForFix`, `AllowDelegate` | **Thiếu hoàn toàn** |
| 6 | Quy trình & SLA | **Danh mục Chính sách SLA & Leo thang (`SlaPolicy`)** | `SlaPolicy` (`OrgId`) | `PolicyCode`, `Name`, `Priority` (`Low/Normal/High/Critical`), `TargetResponseHours`, `TargetApprovalHours`, `BusinessHoursOnly`, `WarnAtPercent` (`75%`), `EscalateAtPercent` (`100%`), `EscalateToRole`, `AutoActionOnBreach` (`Escalate/NotifyOnly`), `IsActive` | **Thiếu hoàn toàn** |
| 7 | Quy trình & SLA | **Danh mục Ma trận Thẩm quyền Tài chính (`ApprovalAuthorityMatrix`)** | `ApprovalAuthorityMatrix` (`OrgUnitId`, `CategoryId`) | `RuleCode`, `ScopeType` (`Expense/Discount/Import1688/B2B`), `OrgUnitName`, `Currency`, `MinAmount`, `MaxAmount`, `MaxDiscountPercent`, `RequiredRole`, `RequireDualSign`, `EffectiveFrom`, `EffectiveTo`, `IsActive` | **Thiếu hoàn toàn** |
| 8 | Quy trình & SLA | **Danh mục Ủy quyền Phê duyệt (`ApprovalDelegation`)** | `ApprovalDelegation` (`OrgId`, `CategoryId?`) | `DelegationCode`, `DelegatorEmail`, `DelegateeEmail`, `Scope` (`All/Category/SpecificForm`), `MaxLimitVnd`, `ValidFrom`, `ValidTo`, `Reason`, `Status` (`Scheduled/Active/Expired/Revoked`), `CreatedAt` | **Thiếu hoàn toàn** |
| 9 | Phôi & Ấn chỉ | **Danh mục Dải Phôi & Sổ cấp phát (`FormTemplate` & `IssuedForm`)** | `FormTemplate` → `IssuedForm` (`TemplateId`) | `TemplateNo`, `Symbol`, `FormType` (`Invoice/DeliveryNote/Receipt/Contract`), `LinkedFormCode`, `FromNo`, `ToNo`, `NextNo`, `TotalCount`, `UsedCount`, `CancelledCount`, `RemainingCount`, `LowStockThresholdPct`, `Status`, `RegisteredAt` | Có thô (thiếu phân trang, khóa đồng thời, lý do chuẩn, Excel/PDF riêng) |
| 10 | Tích hợp & Hệ thống | **Danh mục Webhook & Kết nối Liên hệ thống (`WebhookEndpoint`)** | `WebhookEndpoint` (`OrgId`) | `EndpointCode`, `TargetApp` (`QinvoiceLite/MiniHTC/MiniService/MiniStamp/DropshipOpsVN`), `TargetUrl`, `SubscribedEvents` (`submission.approved`, `submission.voided`, ...), `SecretHint`, `RetryPolicy`, `TimeoutMs`, `SuccessRatePct`, `LastTriggeredAt`, `IsActive` | **Thiếu hoàn toàn** |
| 11 | Tích hợp & Hệ thống | **Danh mục Người dùng, Vai trò & Tổ chức (`Org` & `TenantMemberRole`)** | `Org`, `TenantMemberRole` (`OrgId`) | *Org*: `OrgCode`, `Name`, `TaxCode`, `ApiKeyMasked`, `PlanTier`, `ActiveFormsCount`, `MonthlySubQuota`, `CreatedAt`.<br>*Member*: `UserEmail`, `DisplayName`, `OrgUnitName`, `AssignedRoles`, `MaxApprovalLimitVnd`, `IsActive`, `LastLoginAt` | Có 1 phần (`Org` không có UI; `MemberRole` chưa có) |

*(Ngoài 11 màn hình Master Data, hệ thống có 2 màn hình giao dịch lõi phân trang `15/25/50`: **Hộp thư Cần tôi duyệt — My Approval Inbox** và **Sổ tổng hợp Hồ sơ nộp — Submissions Ledger** kèm Drawer xử lý đa cấp).*

---

## Section 4: Hệ thống Báo cáo Quản trị, Tài chính & Phân tích BI

Mọi báo cáo đều xuất hiện trực tiếp dưới nhóm **`Báo cáo & BI`** trên Sidebar, có bộ lọc khoảng thời gian (`Từ ngày – Đến ngày`), Đơn vị (`OrgUnit`), Loại biểu mẫu (`Category`/`Form`), drill-down trực tiếp xuống từng hồ sơ, và **bắt buộc hiển thị nút `Xuất Excel (.xlsx)` + `In / Tải PDF` ngay trên thanh đầu trang chủ và từng báo cáo**.

| STT | Tên Báo cáo | Chỉ số KPI & Công thức Tính toán Chính xác | Biểu đồ & Bảng Drill-down |
|---:|---|---|---|
| 1 | **Báo cáo Hiệu suất SLA & Thời gian Xử lý (SLA & Turnaround Time)** | - `SLA Compliance Rate (%) = (Số hồ sơ duyệt đúng hạn / Tổng hồ sơ đã hoàn tất có SLA) × 100`<br>- `Avg First-Response Time (giờ) = AVG(FirstActionAt - SubmittedAt)`<br>- `Avg End-to-End TAT (giờ) = AVG(FinalDecisionAt - SubmittedAt)`<br>- `Overdue Backlog = COUNT(Status IN [InReview, Escalated] AND Now > DueAt)` | - **Biểu đồ cột chồng**: Phân bổ tuổi hồ sơ tồn (`< 4h`, `4–24h`, `24–72h`, `> 72h`).<br>- **Biểu đồ đường xu hướng**: TAT trung bình 30 ngày gần nhất.<br>- **Drill-down**: Bấm vào nhóm `> 72h` mở danh sách hồ sơ trễ hạn để thúc đẩy/leo thang ngay. |
| 2 | **Báo cáo Điểm nghẽn & Năng suất Người duyệt (Approver Bottleneck & Workload)** | - `Queue Depth = COUNT(Pending Tasks theo Assignee)`<br>- `Approver Avg Step TAT = AVG(StepActedAt - StepAssignedAt)`<br>- `Escalation Rate (%) = (Số bước bị Escalated / Tổng bước giao) × 100`<br>- `Return-for-Fix Rate (%) = (Số bước trả sửa / Tổng bước xử lý) × 100` | - **Horizontal Bar Chart**: Top 10 người duyệt có hồ sơ quá hạn nhiều nhất.<br>- **Bảng chi tiết**: Người duyệt, Phòng ban, Đang chờ, Đã duyệt, Trả bổ sung, Từ chối, TAT TB, % Quá hạn SLA. |
| 3 | **Báo cáo Giá trị Tài chính Trình duyệt & Ngân sách (Financial Exposure & Spend Commitment)** | Chuẩn hóa mọi trường tiền tệ từ `FORM-EXPENSE`, `FORM-DISCOUNT-HTC`, `FORM-IMPORT-1688`, `FORM-COD-VIETQR` về cột `NormalizedAmountVnd`:<br>- `Total Requested Value (VNĐ) = SUM(NormalizedAmountVnd)`<br>- `Approved Exposure (VNĐ) = SUM(NormalizedAmountVnd WHERE Status IN [Approved, Dispatched])`<br>- `Pending Liability (VNĐ) = SUM(NormalizedAmountVnd WHERE Status = InReview)`<br>- `Risk/Rejected Savings (VNĐ) = SUM(NormalizedAmountVnd WHERE Status = Rejected)`<br>- `Cost Center Utilization (%) = Approved Exposure / MonthlyBudgetLimitVnd × 100` | - **Combo Chart**: Cột giá trị Trình duyệt vs Đã duyệt theo Trung tâm chi phí (`CostCenter`) + Đường % tiêu thụ ngân sách.<br>- **Bảng tổng hợp**: Phân rã theo VND/CNY, loại chi phí/chiết khấu, vượt trần ngân sách. |
| 4 | **Báo cáo Phễu Chuyển đổi & Pareto Nguyên nhân Từ chối (Funnel & Rejection Root-Cause)** | - `First-Pass Yield (FPY %) = (Số hồ sơ Approved không qua ReturnedForRevision / Tổng Approved) × 100`<br>- `Rejection Rate (%) = (Rejected / Total Closed) × 100`<br>- `Form Abandonment Rate (%) = (Public Views - Submitted) / Public Views × 100` | - **Phễu 4 tầng**: Lượt mở công khai → Bắt đầu nhập → Đã nộp → Phê duyệt ngay lần đầu.<br>- **Biểu đồ Pareto**: Top 10 mã lý do từ chối/trả sửa (VD: *Thiếu HĐ GTGT*, *Vượt trần chiết khấu*, *Sai VIN/Tem rách*) + tỷ lệ tích lũy %. |
| 5 | **Báo cáo Trải nghiệm Khách hàng CSAT & NPS (`FORM-CSAT`, `FORM-CSAT-2472`)** | - `Promoters % = COUNT(nps >= 9) / Total × 100`<br>- `Detractors % = COUNT(nps <= 6) / Total × 100`<br>- `NPS Score = Promoters % - Detractors %` *(Thang -100 đến +100)*<br>- `CSAT Top-2-Box (%) = COUNT(score >= 4) / Total × 100` | - **Heatmap / Clustered Bar**: Điểm NPS & CSAT theo từng Showroom/Đại lý & Mốc `24h / 72h`.<br>- **Danh sách Cờ đỏ**: Toàn bộ phản hồi có `nps <= 6` kèm trạng thái xử lý khiếu nại. |
| 6 | **Báo cáo Đối soát Ấn chỉ & Phôi Chứng từ (Serial Reconciliation — Chuẩn BC26/AC)** | - `Opening Balance = Tồn đầu kỳ chưa cấp`<br>- `Newly Registered = Số dải mới phát hành trong kỳ`<br>- `Allocated Used = Số phôi trạng thái Used`<br>- `Cancelled/Voided = Số phôi Cancelled kèm biên bản`<br>- `Closing Balance = Opening + Registered - Allocated` | - **Bảng chuẩn kế toán ấn chỉ**: Mẫu số, Ký hiệu, Tồn đầu (Từ số–Đến số), Phát hành mới, Đã sử dụng, Hủy bỏ, Tồn cuối kỳ, Cảnh báo dải sắp cạn (`< 15%`). |
| 7 | **Báo cáo Giám sát Tích hợp, Truy cập PII & Kiểm toán Bất biến (Compliance & Audit Report)** | - `Webhook Delivery Success Rate (%) = (2xx Deliveries / Total Attempts) × 100`<br>- `Dead-Letter Queue Count = COUNT(Retry >= MaxRetry AND Failed)`<br>- `PII View Events = COUNT(PiiAccessLog)`<br>- `Hash Integrity Check = 100% Khớp PayloadSha256` | - **Timeline Audit**: Ai xem PII, ai duyệt, ai hủy/thu hồi quyết định (`Voided`).<br>- **Bảng Webhook Health**: Tỷ lệ thành công & độ trễ p95 sang từng app đích + nút `Replay Failed`. |

---

## Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Tuân thủ Pháp luật VN 2026

### 5.1. Ma trận Quyền hạn (RBAC Roles Matrix)

Mọi API nội bộ bắt buộc đi qua **2 tầng kiểm soát**: (1) Xác thực JWT + kiểm tra claim `org_id` / quyền thuộc `TenantContext.OrgId` (đóng lỗ hổng giả mạo `X-Api-Key`), và (2) Kiểm tra Policy Role + **Chống tự duyệt (`ActorEmail != SubmitterEmail && ActorEmail != CreatedBy`)**.

| Vai trò (Role) | Thiết kế & Sửa Biểu mẫu | Publish / Archive Form | Xem & Duyệt Hồ sơ (Theo bước) | Trả sửa / Từ chối | Thu hồi sau duyệt (`Void`) | Quản trị Master Data & SLA | Cấp / Hủy Phôi Ấn chỉ | Xem PII Đầy đủ & Audit Log |
|---|---|---|---|---|---|---|---|---|
| **SystemTenantAdmin** | Toàn quyền | Toàn quyền | Toàn quyền *(cấm tự duyệt)* | Toàn quyền | Có *(ghi log kép)* | Toàn quyền | Toàn quyền | Có *(đầy đủ)* |
| **FormArchitect** | Tạo / Sửa / Versioning | Đề xuất / Publish | Chỉ xem cấu trúc | Không | Không | Lookup & Category | Không | Không xem PII nhạy cảm |
| **ProcessOwner** | Chỉ xem | Không | Chỉ xem tiến độ | Không | Không | Workflow, SLA, Delegation | Không | Xem thống kê TAT |
| **DepartmentApprover** | Không | Không | Duyệt bước được giao *(trong hạn mức)* | Có *(kèm mã lý do)* | Không | Ủy quyền của chính mình | Không | Xem PII hồ sơ thuộc hàng đợi |
| **FinanceController** | Không | Không | Duyệt bước Tài chính / Kiểm tra HĐĐT | Có | **Có *(bắt buộc lý do)*** | Ma trận thẩm quyền, Cost Center | Cấp & Hủy phôi *(kiểm soát kép)* | Có *(hồ sơ tài chính)* |
| **OperationsAgent** | Không | Không | Chỉ xem / Tiếp nhận sơ bộ | Không | Không | Không | Chỉ cấp số phôi (`Allocate`) | Mask PII (ẩn 4 số giữa SĐT/CCCD) |
| **ComplianceAuditor** | Chỉ đọc *(Read-Only)* | Không | Chỉ đọc toàn bộ | Không | Không | Chỉ đọc toàn bộ | Chỉ đọc + Đối soát BC26 | **Có *(đọc 100% + xuất Audit)*** |
| **ExternalSubmitter** *(Public)* | Không | Không | Xem đúng hồ sơ của mình qua `TrackingToken` | Bổ sung khi `ReturnedForRevision` | Rút hồ sơ trước khi duyệt (`Withdrawn`) | Không | Không | Chỉ dữ liệu tự khai |

---

### 5.2. Quy tắc Tự động hóa (Automation Rules Engine)

1. **AR-01 — Tự động Khởi tạo & Định tuyến Đa cấp (`Auto-Route`)**: Khi hồ sơ chuyển `Submitted`, engine đánh giá biểu thức điều kiện trên `DataJson` (số tiền, `% chiết khấu`, khu vực/chi nhánh) để chọn `WorkflowDefinition`, ánh xạ `ApprovalAuthorityMatrix` và sinh danh sách `SubmissionApprovalTask` theo thứ tự bước.
2. **AR-02 — Chặn Tự duyệt & Chống Xung đột Lợi ích (`Segregation of Duties`)**: Nếu người duyệt ở Bước N trùng email với `SubmitterEmail` hoặc `CreatedBy` (nhập hộ), hệ thống tự động bỏ qua giao cho người đó và leo thang lên Quản lý cấp trên trực tiếp hoặc người đồng cấp trong Role.
3. **AR-03 — Tự động Ủy quyền Khi vắng mặt (`Auto-Delegation`)**: Tại thời điểm giao task bước `N`, kiểm tra bảng `ApprovalDelegation` đang `Active` theo thời gian thực và hạn mức tiền; nếu khớp thì gán `EffectiveAssignee` cho người nhận ủy quyền và gửi thông báo cho cả hai bên.
4. **AR-04 — Giám sát SLA & Leo thang Tự động (`SLA Escalation Job`)**: Background Worker (`PeriodicTimer` 5 phút/lần) quét các `SubmissionApprovalTask` trạng thái `Pending`:
   - Đạt **75%** `TargetApprovalHours`: gửi nhắc nhở Email/Zalo/In-App (`ReminderSentAt`).
   - Vượt **100%** `TargetApprovalHours`: chuyển bước sang `Escalated`, gán thêm `EscalatedToUser` và ghi nhận `SlaBreached = true`.
5. **AR-05 — Cảnh báo CSAT Thấp & Tạo Ca Xử lý Khẩn (`Low-NPS Auto-Alert`)**: Khi `FORM-CSAT` hoặc `FORM-CSAT-2472` nhận điểm `npsScore <= 6` hoặc `serviceAdvisorScore <= 2`, tự động đẩy ưu tiên `Critical`, SLA `4 giờ`, giao ngay cho Trưởng phòng CSKH.
6. **AR-06 — Tự động Đẩy Webhook Outbox có Retry (`Reliable Outbox`)**: Khi hồ sơ đạt `Approved`, ghi bản ghi `WebhookDeliveryLog` trong cùng DB transaction. Worker đẩy HTTP POST kèm chữ ký HMAC-SHA256 (`X-MiniForm-Signature`), backoff lũy thừa (`10s, 60s, 5m, 30m`, tối đa 5 lần).
7. **AR-07 — Nhắc Hồ sơ Bổ sung Quá hạn (`Auto-Expire Revision`)**: Hồ sơ ở trạng thái `ReturnedForRevision` quá 7 ngày không nộp lại sẽ tự động nhắc ở ngày thứ 3 và tự động chuyển `Withdrawn` (Hết hạn bổ sung) ở ngày thứ 8.
8. **AR-08 — Tự động Cảnh báo Cạn Phôi Ấn chỉ (`Low-Serial Alert`)**: Ngay sau mỗi lần `AllocateAsync`, kiểm tra `(ToNo - NextNo + 1) / (ToNo - FromNo + 1) <= 0.15` để phát cảnh báo trên Dashboard và gửi thông báo cho Kế toán trưởng.

---

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

| Khung pháp lý / Quy chuẩn | Yêu cầu bắt buộc áp dụng vào `MiniForm` |
|---|---|
| **Nghị định 13/2023/NĐ-CP & Luật Bảo vệ Dữ liệu Cá nhân (PDPD)** | - Mọi biểu mẫu công khai có trường đánh dấu `IsPii = true` (Họ tên, SĐT, Email, CCCD, MST, Biển số, VIN) **bắt buộc hiển thị Checkbox Đồng ý Xử lý Dữ liệu Cá nhân** gắn phiên bản Chính sách bảo mật (`ConsentVersion`, `ConsentedAt`).<br>- Áp dụng **PII Masking** trên màn hình danh sách cho Role `OperationsAgent` (`0912***678`, `b***@gmail.com`).<br>- Ghi `PiiAccessLog` mỗi khi mở xem chi tiết hoặc xuất Excel/PDF hồ sơ có PII.<br>- Hỗ trợ chính sách `RetentionDays` tự động ẩn danh hóa (`Anonymize`) sau khi hết thời hạn lưu trữ hợp pháp. |
| **Luật Giao dịch Điện tử 2023 (20/2023/QH15)** | - Toàn bộ hồ sơ sau khi `Submitted` và mỗi bước `Approved/Rejected/Voided` đều được băm **SHA-256** (`PayloadSha256` + `PrevAuditHash` nối chuỗi chống sửa lậu log).<br>- Phiếu PDF phê duyệt in từ hệ thống mang **Mã QR xác thực nội bộ** (`/verify/:submissionCode?hash=...`), dấu thời gian UTC+7 và tên người duyệt từng cấp thay cho chữ ký tay giấy truyền thống. |
| **Nghị định 123/2020/NĐ-CP & Nghị định 70/2025/NĐ-CP (Hóa đơn, Chứng từ)** | - **Không nhập nhằng chứng từ nội bộ với Hóa đơn điện tử thuế**: Màn hình `FormTemplate` tách rõ loại phôi chứng từ nội bộ (Phiếu xuất kho kiêm vận chuyển nội bộ, Biên bản nghiệm thu, Phiếu thu) với việc phát hành Hóa đơn GTGT TT78 2.1.0 (đẩy qua Webhook sang `QinvoiceLite`).<br>- Hủy số phôi đã cấp bắt buộc có lý do, thời gian và lưu vết bất biến cho Báo cáo tình hình sử dụng ấn chỉ. |
| **An toàn Ứng dụng Web & Hạ tầng Render Free 512MB** | - Khóa `.RequireAuthorization()` + Role Policy cho `/api/v1/orgs/*` và `/api/v1/import/form-templates`.<br>- Bật **Rate Limiter** (Sliding Window theo IP + Slug) cho `POST /api/v1/public/forms/{slug}/submit`.<br>- Thay thế `QuestPDF` (SkiaSharp native tốn RAM) bằng **`PdfSharpCore`** thuần managed C# (`0 MB` native memory) kết hợp cấu hình `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`) và build `-p:LangVersion=12.0` để tuyệt đối không dính lỗi OOM `502/503` khi xuất PDF liên tiếp. |

---

## Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA — Wave 1/2/3)

### 6.1. DB Schema Delta (PostgreSQL Neon + SQLite Idempotent Migration)

#### A. Bổ sung cột vào các bảng hiện có
- **`DynamicForm`**: `CategoryId (bigint FK?)`, `OrgUnitId (bigint FK?)`, `DefaultWorkflowId (bigint FK?)`, `ActiveVersionId (bigint FK?)`, `RequireAuthSubmit (bool)`, `RequirePiiConsent (bool)`, `AllowPublicTracking (bool)`, `RetentionDays (int = 1825)`.
- **`FormSubmission`**: `FormVersionId (bigint FK)`, `OrgUnitId (bigint FK?)`, `WorkflowId (bigint FK?)`, `CurrentStepNo (int)`, `Priority (text = 'Normal')`, `DueAt (timestamp?)`, `NormalizedAmountVnd (decimal(18,2)?)`, `CurrencyCode (text = 'VND')`, `ResubmitCount (int = 0)`, `TrackingTokenHash (text?)`, `PayloadSha256 (text)`, `ConsentedAt (timestamp?)`, `ConsentVersion (text?)`, `VoidedBy (text?)`, `VoidReason (text?)`, `VoidedAt (timestamp?)`, `ExternalRefNo (text?)`.
- **`FormTemplate` & `IssuedForm`**: Thêm `FormType (text)`, `LinkedDynamicFormId (bigint FK?)`, `LowStockThresholdPct (int = 15)`, `RowVersion (bytea/int concurrency token)` trên `FormTemplate`; thêm `CancelledBy (text?)`, `ReplacedBySerial (text?)` trên `IssuedForm`.

#### B. Các bảng mới cần tạo (17 bảng mở rộng)
1. `FormVersion` (`Id`, `OrgId`, `FormId`, `VersionNo`, `SchemaJson`, `ConditionalRulesJson`, `ValidationRulesJson`, `IsPublished`, `PublishedBy`, `PublishedAt`, `CreatedAt`) — *Unique `(FormId, VersionNo)`*.
2. `FormCategory` (`Id`, `OrgId`, `Code`, `Name`, `ParentCategoryId`, `DefaultSlaHours`, `RetentionDays`, `ColorHex`, `SortOrder`, `IsActive`).
3. `OrgUnit` (`Id`, `OrgId`, `UnitCode`, `UnitName`, `UnitType`, `CostCenterCode`, `ParentUnitId`, `ManagerEmail`, `MonthlyBudgetLimitVnd`, `IsActive`).
4. `LookupDataset` (`Id`, `OrgId`, `Code`, `Name`, `SourceType`, `IsActive`, `UpdatedAt`).
5. `LookupItem` (`Id`, `OrgId`, `DatasetId`, `ItemCode`, `Label`, `ExtraJson`, `ParentItemId`, `SortOrder`, `IsActive`).
6. `WorkflowDefinition` (`Id`, `OrgId`, `Code`, `Name`, `RoutingMode`, `AllowSelfApproval`, `ResumeFromReturnedStep`, `IsActive`).
7. `WorkflowStep` (`Id`, `WorkflowId`, `StepNo`, `StepName`, `ApproverType`, `ApproverTarget`, `ApprovalMode`, `ConditionExpr`, `SlaPolicyId`, `AllowReturnForFix`, `AllowDelegate`).
8. `SlaPolicy` (`Id`, `OrgId`, `Code`, `Name`, `Priority`, `TargetResponseHours`, `TargetApprovalHours`, `BusinessHoursOnly`, `WarnAtPercent`, `EscalateAtPercent`, `EscalateToRole`, `IsActive`).
9. `ApprovalAuthorityMatrix` (`Id`, `OrgId`, `RuleCode`, `ScopeType`, `OrgUnitId`, `CurrencyCode`, `MinAmount`, `MaxAmount`, `MaxDiscountPercent`, `RequiredRole`, `WorkflowId`, `RequireDualSign`, `EffectiveFrom`, `EffectiveTo`, `IsActive`).
10. `ApprovalDelegation` (`Id`, `OrgId`, `DelegationCode`, `DelegatorEmail`, `DelegateeEmail`, `CategoryId`, `FormId`, `MaxLimitVnd`, `ValidFrom`, `ValidTo`, `Reason`, `Status`).
11. `SubmissionApprovalTask` (`Id`, `OrgId`, `SubmissionId`, `StepNo`, `StepName`, `AssignedTo`, `DelegatedFrom`, `Status` (`Waiting|Pending|Approved|Rejected|Returned|Escalated|Skipped`), `DueAt`, `ReminderSentAt`, `EscalatedAt`, `ActedBy`, `ActedAt`, `DecisionNote`, `ReturnedFieldsJson`).
12. `SubmissionAuditLog` (`Id`, `OrgId`, `SubmissionId`, `Action`, `FromStatus`, `ToStatus`, `ActorEmail`, `ActorRole`, `IpAddress`, `DetailJson`, `PayloadSha256`, `PrevHash`, `EntryHash`, `CreatedAt`).
13. `SubmissionAttachment` (`Id`, `OrgId`, `SubmissionId`, `FieldName`, `FileName`, `ContentType`, `SizeBytes`, `Sha256`, `StoragePath`, `UploadedBy`, `UploadedAt`).
14. `WebhookEndpoint` (`Id`, `OrgId`, `EndpointCode`, `TargetApp`, `TargetUrl`, `SubscribedEvents`, `SecretEnc`, `RetryPolicy`, `TimeoutMs`, `IsActive`).
15. `WebhookDeliveryLog` (`Id`, `OrgId`, `EndpointId`, `SubmissionId`, `EventType`, `PayloadJson`, `HttpStatus`, `AttemptCount`, `NextRetryAt`, `LastError`, `Status`, `CreatedAt`).
16. `PiiAccessLog` (`Id`, `OrgId`, `SubmissionId`, `ActorEmail`, `ActorRole`, `AccessChannel` (`Drawer|Excel|Pdf|Api`), `IpAddress`, `AccessedAt`).
17. `TenantMemberRole` (`Id`, `OrgId`, `UserEmail`, `DisplayName`, `OrgUnitId`, `RoleName`, `MaxApprovalLimitVnd`, `IsActive`, `LastLoginAt`).

---

### 6.2. API Endpoints Delta (`/api/v1/...`)

Tất cả endpoint danh sách đều chuẩn hóa phân trang `?page=1&pageSize=15&q=...&sort=...` trả về `{ items, totalCount, page, pageSize }`.

- **Bảo mật & Phân quyền**:
  - Sửa `POST /api/orgs/register` & `POST /api/import/form-templates` → Chuyển về `/api/v1/orgs`, `/api/v1/templates/import` và **bắt buộc `.RequireAuthorization(Policy)`**; kiểm tra ràng buộc JWT user với `TenantContext.OrgId`.
  - Bổ sung `GET/POST/PUT /api/v1/users/roles` (quản lý `TenantMemberRole`).
- **Biểu mẫu & Phiên bản**:
  - `GET /api/v1/forms/{id}/versions`, `POST /api/v1/forms/{id}/versions` (tạo draft version mới không ảnh hưởng bản đang chạy), `POST /api/v1/forms/{id}/versions/{verId}/publish`, `POST /api/v1/forms/{id}/suspend`.
- **Hồ sơ & Duyệt đa cấp**:
  - `GET /api/v1/submissions` (phân trang 15/25/50 thật trên SQL, bỏ `.Take(200)`), `GET /api/v1/submissions/my-inbox` (việc cần tôi duyệt / đang chờ ủy quyền).
  - `POST /api/v1/submissions/{id}/act` (`Action`: `Approve | Reject | ReturnForRevision | Hold | Resume | Reassign | Escalate | Withdraw | Void`), kèm `Note`, `ReasonCode`, `ReturnedFields`.
  - `POST /api/v1/public/forms/{slug}/submit` (Rate-limited, validate đầy đủ kiểu dữ liệu + options + PII consent + upload attachment `POST /api/v1/public/forms/{slug}/attachments`).
  - `GET /api/v1/public/submissions/track/{code}?token=...` & `POST /api/v1/public/submissions/{code}/resubmit` (người nộp tự tra cứu tiến độ & bổ sung hồ sơ khi `ReturnedForRevision`).
- **Master Data CRUD Endpoints (đều có kèm `/export.xlsx` & `/export.pdf`)**:
  - `/api/v1/masters/categories`
  - `/api/v1/masters/org-units`
  - `/api/v1/masters/lookups` & `/api/v1/masters/lookups/{code}/items`
  - `/api/v1/masters/workflows`
  - `/api/v1/masters/sla-policies`
  - `/api/v1/masters/authority-matrix`
  - `/api/v1/masters/delegations`
  - `/api/v1/masters/webhooks` & `POST /api/v1/masters/webhooks/{id}/test` & `POST /api/v1/webhooks/deliveries/{id}/replay`
- **Báo cáo BI & Xuất tệp Sống (`PdfSharpCore` + `ClosedXML`)**:
  - `GET /api/v1/reports/sla-tat` (`?from=&to=&orgUnitId=`) + `.xlsx` + `.pdf`
  - `GET /api/v1/reports/approver-workload` + `.xlsx` + `.pdf`
  - `GET /api/v1/reports/financial-exposure` + `.xlsx` + `.pdf`
  - `GET /api/v1/reports/funnel-pareto` + `.xlsx` + `.pdf`
  - `GET /api/v1/reports/csat-nps` + `.xlsx` + `.pdf`
  - `GET /api/v1/reports/serial-reconciliation` + `.xlsx` + `.pdf`
  - `GET /api/v1/reports/compliance-audit` + `.xlsx` + `.pdf`

---

### 6.3. Kiến trúc 100% Pure React SPA (`clientapp/` — Vite + React + TypeScript)

Loại bỏ hoàn toàn mã JS/HTML inline trong `wwwroot/index.html`. Khởi tạo `clientapp/` (Vite + React 18 + TypeScript + React Router + TanStack Query + Lucide Icons) biên dịch bundle duy nhất ra `wwwroot/`:

```text
clientapp/
├── package.json
├── vite.config.ts (build.outDir = "../wwwroot", emptyOutDir = true)
└── src/
    ├── main.tsx & App.tsx (AuthGuard, TenantSwitcher, Route layout)
    ├── components/
    │   ├── layout/ (Topbar, CollapsibleSidebar với ô lọc nhanh, Subbar, CommandPalette Ctrl+K)
    │   ├── shared/
    │   │   ├── MasterDataGrid.tsx (Dùng chung: Search, Filter, Sort, Phân trang 15/25/50, nút Excel & PDF)
    │   │   ├── ExportToolbar.tsx (Hiển thị nút Xuất Excel .xlsx & In/Tải PDF ngay đầu trang chủ & mọi trang)
    │   │   ├── StatusBadge.tsx & SlaCountdownPill.tsx
    │   │   └── DynamicFormRenderer.tsx (Render 15 field types + Conditional Logic Engine + Computed + Repeater)
    ├── pages/
    │   ├── DashboardPage.tsx (KPIs, Biểu đồ TAT/Phễu/CSAT, Cảnh báo SLA & Phôi, Nút Excel/PDF nổi bật)
    │   ├── designer/ (FormsListPage, FormDesignerPage với kéo thả & ConditionRuleEditor, FormVersionsModal)
    │   ├── workflow/ (MyApprovalInboxPage, SubmissionsLedgerPage, SubmissionDetailDrawer đa cấp + Audit Timeline)
    │   ├── public/ (PublicFormRunnerPage với Consent NĐ13 & Attachment, PublicTrackingResubmitPage)
    │   ├── masters/ (FormCategoriesPage, OrgUnitsPage, LookupDatasetsPage, WorkflowsPage, SlaPoliciesPage, AuthorityMatrixPage, DelegationsPage, WebhooksPage, SerialTemplatesPage, TenantRolesPage)
    │   └── reports/ (SlaTatReportPage, WorkloadReportPage, FinancialExposureReportPage, FunnelParetoReportPage, CsatNpsReportPage, SerialBc26ReportPage, ComplianceAuditReportPage)
```

---

### 6.4. Lộ trình Thực thi Chia Wave (Execution Plan — Ready for Builders)

| Wave | Mục tiêu Trọng tâm | Danh mục Hạng mục Kỹ thuật Bắt buộc | Tiêu chí Nghiệm thu (Definition of Done) |
|---|---|---|---|
| **Wave 1: Thanh lọc Kiến trúc, Bảo mật & React SPA Nền tảng** | Chuyển 100% UI sang React SPA + vá toàn bộ lỗ hổng bảo mật + chống OOM 512MB | 1. Xóa sạch `wwwroot/index.html` thuần; dựng `clientapp/` (Vite + React + TS) build ra `wwwroot/`.<br>2. Chuyển `ExportService.cs` từ `QuestPDF` sang **`PdfSharpCore`** + cập nhật `Dockerfile` (GC hard limit + `-p:LangVersion=12.0`).<br>3. Đóng lỗ hổng auth trên `/api/orgs/register`, `/api/import/form-templates`, ràng buộc Tenant `OrgId` theo JWT, thêm Rate Limit cho Public Submit & Transaction lock cho `AllocateAsync`.<br>4. Tạo bảng `FormVersion`, chuyển `UpdateFormAsync` sang tạo phiên bản mới bất biến, mở khóa UI Sửa & Archive Biểu mẫu, thêm phân trang `15/25/50` cho Forms/Submissions/Templates. | `npm run build` 0 lỗi; `dotnet build -c Release -p:LangVersion=12.0` 0 lỗi; `dotnet test` pass 100%; Headless Chrome `1440x900` 0 tràn ngang, 0 lỗi console, xuất PDF/XLSX trả binary thật `%PDF-`/`PK` không OOM. |
| **Wave 2: Động cơ Logic Điều kiện, Duyệt Đa cấp & Đầy đủ 11 Master Data** | Biến `MiniForm` thành nền tảng Workflow Enterprise thực thụ | 1. Tạo 10 bảng Master + CRUD API + 10 màn hình Master React (`FormCategory`, `OrgUnit`, `LookupDataset/Item`, `WorkflowDefinition/Step`, `SlaPolicy`, `ApprovalAuthorityMatrix`, `ApprovalDelegation`, `WebhookEndpoint`, `TenantMemberRole`, nâng cấp `FormTemplate`).<br>2. Nâng cấp `FormDesignerPage` & `DynamicFormRenderer`: đủ 15 kiểu trường (`currency`, `file`, `signature`, `repeater_table`, `lookup_master`, `computed`), `visibleWhen`/`requiredWhen`.<br>3. Triển khai Máy trạng thái 10 trạng thái (`Submitted -> InReview_StepN -> ReturnedForRevision -> Escalated -> Approved -> Dispatched | Voided`), chặn tự duyệt, SLA Worker (`PeriodicTimer`) tự động nhắc & leo thang, ghi chuỗi `SubmissionAuditLog` SHA-256. | Thử nghiệm E2E đầy đủ: Tạm ứng 35tr tự định tuyến 3 cấp, trả về bổ sung HĐ GTGT rồi duyệt tiếp; tự duyệt bị chặn 403; quá hạn SLA tự leo thang; tra cứu công khai `/track` & nộp bổ sung hoạt động mượt. |
| **Wave 3: Hệ thống 7 Báo cáo BI, Tích hợp Liên ứng dụng & Tuân thủ VN 2026** | Hoàn thiện phân tích quản trị tài chính/SLA, Outbox Webhook và tuân thủ PDPD/GDĐT | 1. Xây dựng 7 trang Báo cáo BI kèm bộ xuất Excel/PDF riêng từng báo cáo (`SLA/TAT`, `Workload`, `Financial Exposure`, `Funnel/Pareto`, `CSAT/NPS`, `Serial BC26`, `Compliance Audit`).<br>2. Kích hoạt Outbox Worker đẩy Webhook có HMAC + Retry/Replay sang `QinvoiceLite`, `MiniHTC`, `MiniService`, `MiniStamp`, `DropshipOpsVN`.<br>3. Bật Consent NĐ 13/2023, PII Masking theo Role, `PiiAccessLog`, và QR xác thực trên phiếu PDF phê duyệt. | Cả 7 báo cáo đối khớp số liệu SQL thật, xuất `.xlsx`/`.pdf` không lỗi font tiếng Việt trên Render Linux; Webhook Outbox ghi nhận thành công & Replay hoạt động; 0 chuỗi thương hiệu bị cấm trong toàn hệ thống. |
