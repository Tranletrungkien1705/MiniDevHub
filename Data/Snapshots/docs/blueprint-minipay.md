# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ TOÀN DIỆN (ENTERPRISE BUSINESS BLUEPRINT) — MINIPAY

**Tên ứng dụng:** `MiniPay`  
**Lĩnh vực nghiệp vụ:** Cổng Thanh toán Đa kênh (VietQR / VNPay / MoMo), Chi hộ (Payouts), Hoàn tiền (Refunds), Khiếu nại/Tra soát (Chargebacks) & Quyết toán / Đối soát Ngân hàng (Settlement & Reconciliation)  
**Kiến trúc mục tiêu:** 100% Pure React SPA (`clientapp/` — Vite + React + TypeScript) + .NET 8 API + PostgreSQL/SQLite + `PdfSharpCore` + `ClosedXML`  
**Chuẩn đối sánh:** Chuẩn SaaS Doanh nghiệp Việt Nam 2026 (SAP / Odoo / MISA / KiotViet / Sapo) & Khung pháp lý Trung gian Thanh toán VN 2026 (NĐ 52/2024/NĐ-CP, TT 40/2024/TT-NHNN, QĐ 2345/QĐ-NHNN, NĐ 70/2025/NĐ-CP, NĐ 13/2023/NĐ-CP)

---

## MỤC LỤC
1. [Section 1: Hiện trạng thực tế & Chẩn đoán lỗ hổng nghiệp vụ](#section-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [Section 2: Toàn bộ Luồng Nghiệp vụ Cốt lõi & Máy trạng thái](#section-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái)
3. [Section 3: Hệ thống Màn hình Master Data bắt buộc (1:1 Columns, CRUD, Phân trang 15/25/50, Excel/PDF)](#section-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Section 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#section-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Section 5: Ma trận Quyền hạn (RBAC), Quy tắc Tự động hóa & Kiểm soát Rủi ro / Pháp luật VN 2026](#section-5-ma-trận-quyền-hạn-rbac-quy-tắc-tự-động-hóa--kiểm-soát-rủi-ro--tuân-thủ-pháp-luật-vn-2026)
6. [Section 6: Lộ trình Nâng cấp Kỹ thuật (DB Schema Delta, API Endpoints, React SPA Pages — Wave 1/2/3)](#section-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-123)

---

## SECTION 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1. Kiểm kê chính xác mã nguồn `MiniPay`
Qua khảo sát trực tiếp 100% các tệp mã nguồn trong thư mục gốc dự án `MiniPay` (`Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/TenantContext.cs`, `Data/Seeder.cs`, `Program.cs`, `Services/*.cs`, `wwwroot/*`, `MiniPay.csproj`, `Dockerfile`, `MiniPay.Tests/*.cs`):

#### A. Lớp Dữ liệu (`Models/Entities.cs` & `Data/AppDbContext.cs`)
* **Tổng số Entity hiện có: `4` bảng + `3` Enums**
  1. `Org` (`Id: Guid`, `Name: string`, `ApiKey: string [Unique]`, `CreatedAt: DateTime`) — Thiếu toàn bộ thông tin pháp lý, MST, trạng thái KYB, lịch quyết toán, hạn mức và cấu hình webhook.
  2. `PaymentIntent` (`Id: long`, `OrgId: Guid`, `TxnRef: string [Unique]`, `OrderId: string`, `Amount: long`, `OrderInfo: string`, `Provider: string`, `Status: PayStatus`, `ResponseCode: string?`, `BankCode: string?`, `VnpTransactionNo: string?`, `CreatedAt: DateTime`, `PaidAt: DateTime?`, `RefundedAt: DateTime?`, `RefundReason: string?`).
  3. `ReconcileBatch` (`Id: long`, `OrgId: Guid`, `BatchCode: string [Unique with OrgId]`, `BankCode: string`, `AccountNo: string?`, `StatementDate: DateTime`, `TotalRecords: int`, `MatchedCount: int`, `MismatchedCount: int`, `UnmatchedCount: int`, `TotalAmount: long`, `MatchedAmount: long`, `Status: ReconcileStatus`, `Note: string?`, `CreatedAt: DateTime`, `CompletedAt: DateTime?`, `Details: List<ReconcileDetail>`).
  4. `ReconcileDetail` (`Id: long`, `BatchId: long [FK Cascade]`, `OrgId: Guid`, `BankTxnNo: string`, `TxnRef: string?`, `TxnTime: DateTime`, `Amount: long`, `SenderAccount: string?`, `ReceiverAccount: string?`, `Remark: string`, `MatchStatus: MatchStatus`, `PaymentIntentId: long?`, `SystemAmount: long?`, `DiscrepancyReason: string?`, `MatchedAt: DateTime?`).
  * **Enums (`3`):** `PayStatus` (`Pending=0, Paid=1, Failed=2, Refunded=3`), `ReconcileStatus` (`Pending=0, Completed=1, Discrepant=2`), `MatchStatus` (`Pending=0, Matched=1, AmountMismatch=2, NotFound=3`).

#### B. Lớp API (`Program.cs` — 763 dòng)
* **Tổng số Endpoint hiện có: `27` routes**
  * **Auth & Hạ tầng (`5`):** `GET /api/whoami` [Auth], `POST /api/auth/login` [Anon], `POST /api/auth/logout` [Anon], `GET /api/auth/session` [Anon], `GET /healthz`.
  * **Cổng VNPay (`4`):** `POST /api/pay/create` [Auth], `GET /api/pay/ipn` [Callback], `GET /api/pay/return` [Callback], `GET /api/pay/status` [Auth].
  * **Cổng MoMo (`2`):** `POST /api/pay/momo/create` [Auth], `POST /api/pay/momo/ipn` [Callback].
  * **Quản trị Tenant & Import (`2`):** `POST /api/orgs/register` **[HỞ AUTH!]**, `POST /api/import/payments` **[HỞ AUTH!]**.
  * **Đối soát Sao kê (`5`):** `POST /api/reconcile/batches` **[HỞ AUTH!]**, `GET /api/reconcile/batches` [Auth], `GET /api/reconcile/batches/{id:long}` **[HỞ AUTH!]**, `POST /api/reconcile/batches/{id:long}/re-run` **[HỞ AUTH!]**, `GET /api/reconcile/summary` **[HỞ AUTH!]**.
  * **SPA Workflow (`6`):** `GET /api/spa/payments` [Auth], `POST /api/spa/payments` [Auth], `POST /api/spa/payments/{id:long}/confirm` [Auth], `POST /api/spa/payments/{id:long}/refund` [Auth], `POST /api/spa/reconcile/batches/{id:long}/resolve/{detailId:long}` [Auth], `GET /api/spa/settlement` [Auth].
  * **Xuất Báo cáo (`3`):** `GET /api/v1/export/payments.xlsx` [Auth], `GET /api/v1/export/payments.pdf` [Auth], `GET /api/v1/export/payments/{id:long}/receipt.pdf` [Auth].

#### C. Lớp Giao diện Người dùng (`wwwroot/`)
* **Tổng số màn hình React SPA: `0` (Không tồn tại thư mục `clientapp/`!)**
* **Giao diện hiện tại hoàn toàn là HTML tĩnh + Vanilla JS (`wwwroot/index.html` 162 dòng, `wwwroot/app.js` 902 dòng, `wwwroot/styles.css` 18.7KB):**
  * `4` tab/view chính: `overview` (Bảng điều khiển thanh toán), `payments` (Danh sách yêu cầu thu tiền), `reconcile` (Lịch sử đợt đối soát), `settlement` (Tổng hợp quyết toán).
  * `2` slide-over drawers (`openPaymentDrawer`, `openBatchDrawer`) + `4` modals (`openNewPayModal`, `openNewBatchModal`, `loginModalBg`, `cmdBg`).
  * `0` màn hình Master Data.

#### D. Dữ liệu khởi tạo (`Data/Seeder.cs`)
* Seed `1` Org mặc định (`Doanh nghiệp Chuẩn — Thanh toán`, `ApiKey = "demo-pay"`), `26` bản ghi `PaymentIntent` (18 dòng `seedPayments` + 8 dòng `extraPayments`), `5` `ReconcileBatch` và `23` `ReconcileDetail`.

---

### 1.2. Chấm điểm trưởng thành nghiệp vụ: **`2.5 / 10`**

| Trụ cột nghiệp vụ | Điểm | Lý do đánh giá thực tế từ codebase |
| :--- | :---: | :--- |
| **1. Kiến trúc React SPA & UI/UX** | **1.0 / 10** | Vi phạm quy chuẩn kiến trúc 100% React SPA (đang chạy HTML/JS thuần). Bảng giao dịch cắt cứng `Take(200)` **không phân trang `15/25/50`**, không có ô tìm kiếm từ khóa dù API có nhận `q`, bảng quyết toán xuất CSV client-side thô. |
| **2. Cổng Thu hộ (Pay-in & VietQR)** | **3.5 / 10** | Có tạo URL VNPay v2.1.0 & MoMo v2 kèm chữ ký HMAC. Tuy nhiên dùng **1 bộ key sandbox toàn cục**, không hỗ trợ cấu hình động theo từng Merchant. **VietQR chỉ là chuỗi giả** (`VIETQR\|0011004123456\|...`) vẽ bằng hàm hash `qrSvg()`, hoàn toàn không tuân chuẩn EMVCo CRC16 để quét qua App ngân hàng. |
| **3. Hoàn tiền (Refunds)** | **1.5 / 10** | Chỉ là một endpoint `POST /api/spa/payments/{id}/refund` chuyển tay `Status = Refunded`. Không có hoàn một phần (Partial Refund), không gọi API hoàn tiền VNPay/MoMo, không quy trình duyệt Maker-Checker, không kiểm tra số dư. |
| **4. Chi hộ (Payouts) & Tranh chấp (Chargebacks)** | **0.0 / 10** | **Trống rỗng 100%**: Không có entity, không có API, không có luồng chi hộ NAPAS 247, không có quản lý khiếu nại Chargeback hay giữ tiền tranh chấp. |
| **5. Đối soát Ngân hàng (Reconciliation)** | **4.5 / 10** | Có engine khớp theo `TxnRef`/`OrderId`/`Remark` và cho phép re-run. Nhưng nạp toàn bộ bảng `Payments` vào RAM (`ToListAsync()`), chỉ hỗ trợ paste JSON tay, không kiểm soát khóa khớp 1-1 (`IsReconciled`), không xử lý dòng Ghi Nợ (Debit), và nút `Xử lý khớp` cho phép chốt bừa thành `Matched` cả khi lệch tiền hoặc không có giao dịch hệ thống. |
| **6. Quyết toán (Settlement) & Sổ cái (Ledger)** | **1.5 / 10** | `/api/spa/settlement` chỉ làm phép `Sum` trực tiếp trên `PaymentIntent`. Không có Sổ cái kép (Double-Entry Ledger), không tính phí MDR/VAT, không có Rolling Reserve, không có lịch Cut-off T+N. |
| **7. Bảo mật, RBAC & Master Data** | **1.0 / 10** | **0 màn hình Master Data**; **6 API endpoint bị hở Auth**; `GET /api/pay/status` bị **rò rỉ cross-tenant** do thiếu lọc `OrgId`; không có phân quyền theo vai trò (RBAC); bất kỳ user nào đăng nhập cũng bấm xác nhận đã thu tiền hoặc hoàn tiền được. |

---

### 1.3. Chẩn đoán tàn nhẫn các điểm gãy & "Stub Logic"

1. **Lỗ hổng bảo mật nghiêm trọng ngay trên `Program.cs`:**
   * Các route `POST /api/orgs/register`, `POST /api/import/payments`, `POST /api/reconcile/batches`, `GET /api/reconcile/batches/{id}`, `POST /api/reconcile/batches/{id}/re-run`, và `GET /api/reconcile/summary` đều **quên gắn `.RequireAuthorization()`**. Ai cũng có thể gọi ẩn danh để đọc dữ liệu sao kê hoặc tạo Org/import giao dịch rác.
   * `GET /api/pay/status` (dòng 283) truy vấn `db.Payments.FirstOrDefaultAsync(x => x.TxnRef == txnRef)` **không lọc theo `ITenantContext.OrgId`**, làm rò rỉ thông tin đơn hàng giữa các Merchant.
   * `POST /api/spa/payments/{id}/confirm` (dòng 644) cho phép chuyển thẳng `Pending -> Paid` chỉ bằng một cú click chuột mà không cần bằng chứng sao kê hay xác thực chữ ký ngân hàng, là kẽ hở gian lận nội bộ cực kỳ nguy hiểm.
2. **Thiếu Idempotency & Vòng đời hết hạn giao dịch:**
   * Khởi tạo thanh toán không yêu cầu `Idempotency-Key`. Nếu hệ thống gọi bị timeout và retry, mini-app sẽ đẻ ra hàng loạt `PaymentIntent` trùng lặp cho 1 `OrderId`.
   * Giao dịch `Pending` không có trường `ExpiresAt` và không có worker tự động đóng sang `Expired` (dữ liệu seed có giao dịch từ 10 ngày trước vẫn treo `Pending`).
   * Giao dịch lỗi từ MoMo (`POST /api/pay/momo/create`) dù gọi sang MoMo thất bại (`resultCode != 0`) vẫn lưu `PaymentIntent` ở trạng thái `Pending` vào DB thay vì đánh dấu lỗi khởi tạo hoặc hoàn tác.
3. **Thất bại trong việc cô lập Tiền của Merchant (Zero Ledger & Fee Engine):**
   * Thực tế cổng thanh toán thu hộ hộ khách hàng (Escrow) phải hạch toán từng đồng theo Sổ cái kép: `Tiền thu gộp (Gross) - Phí MDR - VAT trên phí - Tiền hoàn - Tiền tạm giữ tranh chấp - Tiền ký quỹ dự phòng (Rolling Reserve) = Tiền thực nhận quyết toán (Net)`.
   * Code hiện tại đồng nhất `Net Settled = Tổng tiền Paid` — tức là tự sát tài chính nếu chạy thật (0đ doanh thu phí cho đơn vị vận hành cổng, không có quỹ dự phòng chống rủi ro hoàn tiền/chargeback).
4. **Rủi ro sập container (OOM) trên môi trường Render Free 512MB:**
   * `ReconcileService` dòng 40 & 165 tải toàn bộ lịch sử `db.Payments.Where(p => p.OrgId == orgId).ToListAsync()` lên RAM mỗi lần chạy đối soát hoặc re-run.
   * `ExportService` dùng `QuestPDF` (phụ thuộc thư viện native SkiaSharp tiêu tốn nhiều bộ nhớ unmanaged) thay vì `PdfSharpCore` thuần managed C#, và `Dockerfile` chưa thiết lập giới hạn Heap/GC (`DOTNET_GCHeapHardLimit=0x10000000`).
5. **Dữ liệu và Ngữ cảnh nghiệp vụ thiếu chuẩn hóa:**
   * `Seeder.cs` trộn lẫn 2 kịch bản không liên quan trong 1 Merchant mặc định: dịch vụ bảo dưỡng/đặt cọc xe hơi (`TXN-HYD-*`, có mã bị gõ nhầm `TXN-HYD-201613`) và đơn hàng TMĐT/dropship (`TXN-DS-*`).
   * `ReconcileService` dùng `detail.Remark.Contains(p.TxnRef)` mà không kiểm tra ranh giới từ (word boundary) và không chặn 1 `PaymentIntent` bị khớp lặp lại ở nhiều lô đối soát khác nhau.

---

## SECTION 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI

### 2.1. Sơ đồ Luồng Nghiệp vụ Liên hoàn End-to-End (Mermaid `flowchart TD`)

```mermaid
flowchart TD
    %% Giai đoạn 1: Onboarding & Configuration
    A1["1. Dang ky Merchant & Ho so KYB"] --> A2{"Tham dinh Risk & Phap ly"}
    A2 -->|Chua dat| A3["Yeu cau bo sung ho so / Tu choi"]
    A2 -->|Dat KYB Verified| A4["Cap API Key, Webhook Secret, Bieu phi MDR & Lich T+N"]

    %% Giai đoạn 2: Pay-in Omnichannel
    A4 --> B1["2. Khoi tao PaymentIntent + Idempotency-Key"]
    B1 --> B2{"Kiem tra Risk Rules & Han muc"}
    B2 -->|Vuot nguong / Blacklist| B3["Block / Canh bao RiskAlert"]
    B2 -->|Hop le| B4["Sinh VietQR EMVCo CRC16 / URL VNPay / MoMo"]
    B4 --> B5["Trang thai: Pending + Dem nguoc ExpiresAt"]

    B5 -->|Het han 15p / 24h| B6["Auto-Expire -> Expired + Webhook"]
    B5 -->|IPN hoac QueryDR Poll| B7{"Xac thuc Chu ky HMAC & So tien"}
    B7 -->|Sai chu ky| B8["Tu choi 97 + Log Canh bao Bao mat"]
    B7 -->|Thieu tien| B9["PartialPaid -> Treo Xu ly Bo sung / Hoan"]
    B7 -->|Khop chuan 00| B10["Paid -> Ghi So cai Tang PendingUnreconciled"]
    B10 --> B11["Outbound Webhook Retry ve DropshipOpsVN / MiniSales"]

    %% Giai đoạn 3: Bank Statement Reconciliation
    C1["3. Nap Sao ke NH: Excel / CSV / MT940 / OpenBank"] --> C2["Parser Da ngan hang: Tach Credit & Debit"]
    B10 -.-> C2
    C2 --> C3{"Engine So khop 4 Tang 1-1"}
    C3 -->|Khop Chuan| C4["Matched -> Chuyen Pending sang AvailableBalance"]
    C3 -->|Lech tien / Khong thay / Trung| C5["Discrepant -> Gan SLA 48h & Ticket"]
    C5 --> C6{"Ke toan Chon Action + Checker Duyet"}
    C6 -->|Sinh But toan Dieu chinh| C4

    %% Giai đoạn 4: Refund & Chargeback
    C4 --> D1{"Phat sinh Hoan tien / Chargeback?"}
    D1 -->|Yeu cau Hoan tien| D2["RefundRequest -> Check AvailableBalance"]
    D2 -->|Tren han muc| D3["Duyet 2 lop Maker-Checker"]
    D2 -->|Duoi han muc| D4["Goi Gateway Refund API / Chi ho 247"]
    D3 -->|Duyet| D4
    D4 -->|Thanh cong| D5["Completed -> Tru So du + Xu ly Phi MDR"]

    D1 -->|Tranh chap Tu Ngan hang| E1["Mo ChargebackCase + Tam giu DisputeHold"]
    E1 --> E2["Merchant Nop Chung tu Representment trong SLA"]
    E2 -->|Thang Won| E3["Giai toa DisputeHold -> Ve AvailableBalance"]
    E2 -->|Thua Lost / Qua SLA| E4["Khau tru Vinh vien + Tru Phi Phat"]

    %% Giai đoạn 5: Settlement, Payout & E-Invoice
    C4 --> F1["4. Cut-off Ky Quyet toan theo Lich T+N"]
    F1 --> F2["Tinh: Gross - MDR - VAT - Refund - CB - Reserve = Net"]
    F2 --> F3{"Phe duyet Ky Quyet toan 2 lop"}
    F3 -->|Duyet + OTP 2345| F4["Sinh PayoutOrder -> Chi ho NAPAS 247 / Batch"]
    F4 --> F5{"Ket qua Chi ho Ngan hang"}
    F5 -->|Thanh cong| F6["Settled -> Khoa so Ky + Day HD Phi MDR sang QinvoiceLite + GL sang MiniHTC"]
    F5 -->|That bai / Reversal| F7["Hoan tac So du + Canh bao Van hanh Retry"]
```

### 2.2. Đặc tả 6 Luồng Nghiệp vụ Cốt lõi Hàng ngày

#### Luồng 1: Onboarding Merchant, Thẩm định KYB & Thiết lập Cấu hình Thu/Chi
1. **Đăng ký & Nộp hồ sơ KYB:** Doanh nghiệp (`Org`) khai báo MST, Số ĐKKD, Ngành nghề kinh doanh (MCC), Tài khoản ngân hàng nhận quyết toán, thông tin người đại diện pháp luật (CCCD gắn chip / VNeID theo TT 40/2024/TT-NHNN).
2. **Thẩm định & Xếp hạng Rủi ro (`RiskComplianceOfficer`):** Kiểm tra ngành nghề rủi ro cao (điện tử, voucher, cọc xe...) để gán `RiskTier` (`Low`/`Medium`/`High`), thiết lập `RollingReservePercent` (vd 0% với `Low`, 5% giữ 30 ngày với `Medium`, 10% giữ 60 ngày với `High`), `DailyPayInLimit` và `DailyPayoutLimit`.
3. **Thiết lập Kênh & Biểu phí (`FinanceApprover`):** Gán `SettlementSchedule` (T+1 hoặc T+3), gán `FeeSchedule` riêng theo từng kênh (`VietQR`, `VNPay`, `MoMo`), kiểm tra cấu hình `MerchantGatewayConfig` (mã hóa AES-256-GCM SecretKey). Sau khi kích hoạt `KybStatus = Verified`, Merchant nhận được `ApiKey` và `WebhookSecret`.

#### Luồng 2: Thu hộ Đa kênh (Pay-in Omnichannel — VietQR EMVCo / VNPay / MoMo)
1. **Khởi tạo giao dịch (`Idempotent Create`):** Hệ thống bán hàng (`DropshipOpsVN`, `MiniSales`, `MiniBooking`) gửi request kèm header `X-Api-Key` và `Idempotency-Key`. Nếu `Idempotency-Key` đã tồn tại trong 24h cho cùng `OrgId`, trả về đúng kết quả cũ (không tạo bản ghi trùng).
2. **Đánh giá Risk Rules & Sinh phương tiện thanh toán:**
   * Kiểm tra hạn mức ngày và luật chống spam (`Velocity`).
   * **Với kênh `VietQR`:** Không nối chuỗi giả. Hệ thống dựng chuỗi **EMVCo Merchant-Presented QR chuẩn NAPAS 247** gồm các Tag chuẩn: `00` (Payload Format `01`), `01` (Point of Initiation `12` = QR động), `38` (GUID `A000000727` + Bank BIN 6 số + STK nhận + Dịch vụ `QRIBFTTA`), `53` (`704` VND), `54` (Số tiền), `58` (`VN`), `62` (Subtag `08` chứa `TxnRef`), `63` (Mã kiểm tra **CRC16-CCITT** tính theo đa thức `0x1021`). Xuất ảnh QR thật (SVG/PNG chuẩn quét bằng mọi app ngân hàng Việt Nam).
   * **Với kênh `VNPay` / `MoMo`:** Lấy `MerchantGatewayConfig` của Org (fallback cấu hình Platform nếu là tài khoản gom), ký HMAC-SHA512 / HMAC-SHA256 và gán cứng `ExpiresAt = Now + 15 phút`.
3. **Xác nhận Thu tiền (IPN + Active QueryDR + Webhook Biến động số dư):**
   * Khi nhận IPN hoặc Webhook biến động số dư (VietQR), đối chiếu chữ ký HMAC, kiểm tra `ProcessedGatewayEvent` chống trùng lặp, đối soát số tiền thực nhận (`ReceivedAmount`) với `Amount`.
   * Nếu mạng rớt không có IPN, worker chạy **QueryDR** ở các mốc `3 phút`, `10 phút`, `14 phút` để kéo trạng thái chủ động từ VNPay/MoMo.
   * Khi xác nhận `Paid`: tính tạm tính `EstimatedMdrFee` và ghi 2 bút toán Sổ cái kép (tăng `EscrowAsset` và tăng `MerchantPendingUnreconciled`). Ngay lập tức đẩy vào hàng đợi **Outbound Webhook** bắn ngược cho hệ thống gốc.

#### Luồng 3: Hoàn tiền Toàn phần & Một phần (Refunds — Maker-Checker)
1. **Khởi tạo yêu cầu (`Maker`):** Nhân viên Merchant hoặc Kế toán tạo `RefundRequest` trên một giao dịch `Paid` hoặc `PartiallyRefunded`, chọn `ReasonCode`, nhập số tiền hoàn (`RefundAmount <= PaidAmount - AlreadyRefundedAmount`).
2. **Kiểm soát số dư & Phê duyệt 2 lớp:**
   * Hệ thống kiểm tra `Merchant.AvailableBalance >= RefundAmount` (tránh trường hợp Merchant đã rút hết tiền quyết toán xong mới yêu cầu hoàn tiền làm âm quỹ Platform).
   * Nếu `RefundAmount` vượt ngưỡng cấu hình (vd `> 2.000.000 đ`) hoặc giao dịch chưa qua đối soát sao kê: trạng thái chuyển `PendingApproval`, yêu cầu `FinanceApprover` (khác người tạo) phê duyệt.
3. **Thực thi hoàn tiền & Hạch toán:**
   * Kênh VNPay/MoMo: Gọi API `refund` chính thức của cổng thanh toán.
   * Kênh VietQR/Chuyển khoản: Sinh tự động một lệnh `PayoutOrder` (loại `RefundPayout`) trả tiền qua NAPAS 247 về đúng tài khoản người gửi (`SenderAccount` lưu được lúc đối soát sao kê!).
   * Khi hoàn thành công: Cập nhật trạng thái `PaymentIntent` (`PartiallyRefunded` hoặc `Refunded`), xử lý hoàn hoặc giữ phí MDR theo `FeeSchedule.RefundFeePolicy`.

#### Luồng 4: Quản trị Khiếu nại & Tranh chấp (Chargebacks / Disputes)
1. **Mở hồ sơ tranh chấp:** Khi nhận yêu cầu tra soát từ ngân hàng phát hành thẻ/ví (VNPay/Visa/MC/MoMo), `RiskCompliance` mở `ChargebackCase` gắn với `PaymentIntent`, chọn `ReasonCode` (vd `CB-10.4` Gian lận thẻ không có mặt, `CB-13.1` Chưa nhận hàng) và tự động thiết lập `SlaDeadline` (vd +5 ngày làm việc).
2. **Phong tỏa tạm thời (`DisputeHold`):** Hệ thống tự động trích chuyển khoản tiền tranh chấp từ `AvailableBalance` (nếu thiếu thì trừ tiếp từ `RollingReserve`) sang ngăn `DisputeHold`.
3. **Thu thập chứng từ (`Representment`):** Merchant tải lên hóa đơn, mã vận đơn giao hàng thành công (tích hợp từ `DropshipOpsVN`/`MiniWMS`), biên bản bàn giao có chữ ký. `RiskCompliance` tổng hợp xuất bộ hồ sơ PDF nộp lại ngân hàng trước SLA.
4. **Đóng tranh chấp:**
   * **Thắng kiện (`Won`):** Giải tỏa `DisputeHold` trả lại `AvailableBalance`.
   * **Thua kiện (`Lost`) hoặc Quá SLA (`ExpiredSLA`):** Tất toán `DisputeHold` để trả tiền cho ngân hàng phát hành, đồng thời trừ thêm phí phạt xử lý Chargeback (`DefaultPenaltyFeeVnd`) từ ví Merchant và cập nhật chỉ số `ChargebackRatio`.

#### Luồng 5: Đối soát Ngân hàng Đa nguồn & Xử lý Sai lệch Có kiểm soát
1. **Nạp sao kê đa định dạng:** Hỗ trợ upload trực tiếp file `.xlsx`, `.csv` xuất từ Internet Banking các ngân hàng VN (VCB, TCB, MB, BIDV, ACB, VPB), định dạng `MT940` hoặc API đồng bộ tự động. Dùng cấu hình `BankCatalogAndParser` để bóc tách chuẩn cả dòng **Ghi Có (Credit - tiền vào)** và **Ghi Nợ (Debit - chi hộ/hoàn tiền/phí chuyển khoản NH)**.
2. **Thuật toán Đối soát 4 Tầng (Chunked / Streaming — Không load full DB lên RAM):**
   * Chỉ truy vấn các giao dịch chưa đối soát (`IsReconciled = false`) trong cửa sổ ngày `[StatementDate - 14d, StatementDate + 1d]` hoặc khớp tập mã trích xuất.
   * **Tầng 1:** Khớp chính xác `BankTxnNo` với `VnpTransactionNo`.
   * **Tầng 2:** Khớp chính xác `TxnRef` / `OrderId` trích bằng Regex từ `Remark` + `Amount == Payment.Amount`.
   * **Tầng 3:** Khớp mờ (`AmountMismatch` / `PartialPaid`) khi đúng `TxnRef` nhưng lệch số tiền.
   * **Tầng 4:** Dòng Ghi Nợ khớp ngược với `PayoutOrder.BankTraceNo` hoặc `RefundRequest` để xác nhận ngân hàng đã trích tiền chi hộ thành công.
   * Bắt buộc kiểm tra khóa **1-1**: Một `PaymentIntent` đã `IsReconciled = true` tuyệt đối không thể được khớp lại ở đợt đối soát sau (nếu thấy xuất hiện 2 lần trên sao kê -> đánh dấu `DuplicateStatementLine`!).
3. **Xử lý Sai lệch Có Bút toán (`ResolutionAction`):**
   * Thay vì bấm 1 nút đánh dấu `Matched` như hiện tại, kế toán bắt buộc chọn đúng hành động: (a) Gắn lại vào `PaymentIntent` đúng, (b) Lập phiếu thu ngoài hệ thống có chứng từ, (c) Hạch toán chênh lệch phí/làm tròn, (d) Treo khoản chuyển nhầm/dư vào `SuspenseLiability` để chi hoàn lại. Mọi điều chỉnh đều phải qua `Checker` duyệt và sinh `LedgerEntry`.
   * Với các dòng khớp chuẩn (`Matched`), số dư của Merchant tự động được giải phóng từ ngăn `PendingUnreconciled` sang `AvailableBalance` (đủ điều kiện đưa vào kỳ Quyết toán).

#### Luồng 6: Sổ cái Kép, Quyết toán T+N & Chi hộ (Settlement & Payouts)
1. **Cut-off & Tổng hợp Kỳ Quyết toán (`SettlementBatch`):** Đúng giờ Cut-off (vd 17:00 hoặc 23:59) theo `SettlementSchedule`, hệ thống khóa tất cả giao dịch `Available` chưa quyết toán, tách phí `MDR`, `VAT`, cấn trừ `Refund` & `Chargeback`, tính `RollingReserve` giữ lại và giải phóng `Reserve` đến hạn.
2. **Phê duyệt Kép & Chi hộ NAPAS 247 (`PayoutOrder`):**
   * Kiểm tra `NetPayout >= MinPayoutThresholdVnd` (vd 100.000đ) và trạng thái `KybStatus == Verified`.
   * `FinanceApprover` thực hiện duyệt kỳ quyết toán. Với lệnh chi hộ `>= 10.000.000 đ` (theo QĐ 2345/QĐ-NHNN), bắt buộc xác thực bước 2 (OTP/2FA).
   * Hệ thống sinh `PayoutOrder` đẩy qua API Chi hộ NAPAS 247 (nếu `<= 499.999.999 đ/lệnh`, tự động **chia nhỏ chunk** nếu vượt trần 500 triệu/lệnh NAPAS 247 hoặc chuyển sang lô CITAD/Host-to-Host).
   * Khi ngân hàng báo thành công -> Trạng thái `Settled`, khóa sổ kỳ quyết toán, tự động đẩy chứng từ xuất **Hóa đơn điện tử Phí dịch vụ TT78 2.1.0** sang `QinvoiceLite` và đẩy **Bút toán Kế toán GL** sang `MiniHTC`.

---

### 2.3. Bảng Máy trạng thái (State Machines) Toàn phần

#### 1. `PaymentIntent.Status`
| Từ trạng thái | Sự kiện kích hoạt | Sang trạng thái | Guard Condition & Tác động Sổ cái |
| :--- | :--- | :--- | :--- |
| `—` | `POST /v1/payments` | `Pending` | `Idempotency-Key` hợp lệ; Risk Rule không `AutoBlock`; set `ExpiresAt`. |
| `Pending` | Job quá `ExpiresAt` | `Expired` | `Now > ExpiresAt`; gửi Webhook `payment.expired`. |
| `Pending` | IPN / QueryDR báo lỗi thanh toán | `Failed` | Chữ ký HMAC hợp lệ; `ResponseCode != "00"`. |
| `Pending` | Người tạo hủy chủ động trước khi thu | `Cancelled` | Chưa có IPN; khóa không cho thanh toán tiếp trên QR/Link. |
| `Pending` | Sao kê/Webhook NH nhận thiếu tiền | `PartialPaid` | `0 < ReceivedAmount < Amount`; ghi nhận `SuspenseCredit`, cảnh báo thu bù. |
| `Pending` / `Expired` | IPN / QueryDR / Sao kê khớp 100% | `Paid` | Kiểm tra Late IPN policy nếu từ `Expired`. Ghi Sổ cái: `+PendingUnreconciled`. |
| `Paid` | `RefundRequest` hoàn 1 phần xong | `PartiallyRefunded` | `0 < RefundedAmount < Amount`. |
| `Paid` / `PartiallyRefunded` | `RefundRequest` hoàn đủ 100% | `Refunded` | `RefundedAmount == Amount`. |
| `Paid` / `PartiallyRefunded` | Mở `ChargebackCase` | `Disputed` | Chuyển tiền tranh chấp sang `DisputeHold`. |
| `Disputed` | Đóng case `Won` | `Paid` / `PartiallyRefunded` | Trả tiền `DisputeHold` về `AvailableBalance`. |
| `Disputed` | Đóng case `Lost` / `ExpiredSLA` | `ChargebackLost` | Tất toán `DisputeHold` trả ngân hàng + thu phí phạt. |

#### 2. `RefundRequest.Status`
`Draft` $\rightarrow$ `PendingApproval` *(nếu vượt hạn mức hoặc chưa đối soát)* $\rightarrow$ `Approved` *(Checker ≠ Maker)* $\rightarrow$ `Processing` *(khóa số dư `RefundHold` + gọi Gateway/Payout)* $\rightarrow$ `Completed` *(cập nhật Payment & Ledger)* / `Failed` *(giải tỏa `RefundHold`, cho phép retry)* / `Rejected`.

#### 3. `ChargebackCase.Status`
`Opened` $\rightarrow$ `EvidenceRequested` *(tạm giữ `DisputeHold`, khởi chạy SLA)* $\rightarrow$ `SubmittedToIssuer` *(đã đính kèm chứng từ)* $\rightarrow$ `Won` *(trả tiền về Merchant)* / `Lost` *(trừ tiền vĩnh viễn + phí)* / `ExpiredSLA` *(tự chuyển Lost)*.

#### 4. `SettlementBatch.Status`
`Open` $\rightarrow$ `CutOffLocked` $\rightarrow$ `PendingReview` $\rightarrow$ `Approved` *(Checker duyệt)* $\rightarrow$ `PayoutInitiated` $\rightarrow$ `Settled` *(bất biến)* / `Failed`.

#### 5. `PayoutOrder.Status`
`Queued` $\rightarrow$ `PendingMakerChecker` *(bắt buộc nếu `>= 10M đ` theo QĐ 2345)* $\rightarrow$ `Approved` $\rightarrow$ `SentToBank` $\rightarrow$ `Succeeded` / `Failed` / `Reversed` *(NH trả lại tiền do lỗi STK -> tự động ghi có hoàn số dư)*.

---

### 2.4. Xử lý Ngoại lệ (Exception Matrix) & Tích hợp Liên ứng dụng
* **Chuyển khoản thừa (Overpayment) qua VietQR:** Ghi nhận `Paid` cho phần gốc `Amount`, phần chênh lệch dương đưa vào tài khoản `OverpaidSuspense` và tự động gợi ý tạo lệnh `PayoutOrder` hoàn trả phần dư cho người gửi.
* **IPN đến trễ sau khi giao dịch đã `Expired` (Late IPN):** Nếu đơn hàng ở `DropshipOpsVN`/`MiniSales` chưa hủy hoặc hàng còn tồn, cho phép cấu hình `AcceptLateIpn`; nếu đơn hàng đã hủy, tự động chuyển trạng thái `LatePaidAutoRefundPending` và mở `RefundRequest` hoàn trả người mua.
* **Lỗi chia lệnh vượt trần NAPAS 247 (500.000.000đ/lệnh):** Với `SettlementBatch` có `NetPayout > 499.999.999 đ`, engine tự động tách thành nhiều `PayoutOrder` con (mỗi lệnh `<= 499.000.000 đ`) hoặc định tuyến sang kênh `CITAD / Batch Bank Transfer` (nếu trong giờ hành chính trước 16:00).
* **Tích hợp Ecosystem Handoffs:**
  * **`DropshipOpsVN`, `MiniSales`, `MiniBooking`, `MiniShowroom`:** Tạo đơn thu hộ qua API v1 + nhận trạng thái tức thì qua Outbound Webhook ký HMAC-SHA256.
  * **`QinvoiceLite` / `MiniTVAN`:** Định kỳ xuất Hóa đơn điện tử phí dịch vụ cổng thanh toán (MDR + Payout Fee) chuẩn **TT 78/2021/TT-BTC (Schema 2.1.0 + XAdES-BES + Hilo CQT)** cho từng Merchant.
  * **`MiniHTC` (Kế toán Tổng hợp):** Đồng bộ định khoản tự động (TK 112 Escrow, TK 3388 Phải trả hộ Merchant, TK 5113 Doanh thu phí TGTT, TK 3331 Thuế GTGT đầu ra).

---

## SECTION 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

Toàn bộ **8 màn hình Master Data** dưới đây phải hiển thị trực tiếp trong nhóm điều hướng *"Danh mục & Cấu hình"* trên Sidebar của React SPA (có ô lọc menu nhanh). Mỗi màn hình **bắt buộc** triển khai:
* Đầy đủ 100% cột nghiệp vụ thật (cấm rút gọn 3-4 cột).
* CRUD hoàn chỉnh xuống DB (Form Modal/Drawer Thêm & Sửa có validate nghiệp vụ tiếng Việt, khóa/xóa mềm `IsActive = false`, Toast thông báo).
* Thanh công cụ: Ô tìm kiếm toàn văn + Bộ lọc dropdown + **Phân trang bắt buộc (`15 / 25 / 50` dòng/trang**, hiển thị rõ `Trang X / Y · Tổng N bản ghi`).
* Nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** ngay trên thanh công cụ của từng màn hình Master Data.

### 3.1. Master 1: Hồ sơ Merchant & Định danh KYB (`Merchants`)
* **Bảng DB:** `Orgs` (mở rộng) | **FK:** `SettlementScheduleId -> SettlementSchedules.Id`
* **Danh sách cột 1:1:**
  1. `MerchantCode` (`string`, Unique, vd `MC-HYD-001`)
  2. `LegalName` (`string`, Tên pháp lý trên ĐKKD)
  3. `TradeName` (`string`, Tên thương hiệu hiển thị trên Biên lai/VietQR)
  4. `TaxCode` (`string`, Mã số thuế 10 hoặc 13 số, validate regex MST VN)
  5. `BusinessLicenseNo` (`string`, Số giấy phép ĐKKD)
  6. `MccCode` (`string`, Mã ngành nghề Merchant Category Code)
  7. `RepresentativeName` (`string`, Người đại diện pháp luật)
  8. `RepresentativeIdNo` (`string`, Số CCCD/VNeID — hiển thị masked `***7890`)
  9. `KybStatus` (`enum`: `Pending` / `Verified` / `Suspended` / `Rejected`)
  10. `RiskTier` (`enum`: `Low` / `Medium` / `High`)
  11. `SettlementScheduleId` (`FK`, Chu kỳ quyết toán T+0/T+1/T+3/Weekly)
  12. `RollingReservePercent` (`decimal(5,2)`, % giữ lại ký quỹ dự phòng)
  13. `ReserveHoldDays` (`int`, Số ngày giữ ký quỹ, vd `30`)
  14. `DailyPayInLimit` (`long`, Hạn mức thu tối đa/ngày VND)
  15. `DailyPayoutLimit` (`long`, Hạn mức chi hộ tối đa/ngày VND)
  16. `ApiKey` (`string`, Masked `pay_****...`, có nút Rotate cấp mới)
  17. `WebhookUrl` (`string`, URL nhận trạng thái giao dịch)
  18. `IsActive` (`bool`), `CreatedAt` (`DateTime`)

### 3.2. Master 2: Tài khoản Ngân hàng & Thụ hưởng (`BankAccounts`)
* **Bảng DB:** `BankAccounts` | **FK:** `OrgId -> Orgs.Id` (nullable nếu là TK Escrow của Platform), `BankCode -> BankCatalogAndParsers.BankCode`
* **Danh sách cột 1:1:**
  1. `AccountCode` (`string`, Unique)
  2. `OwnerType` (`enum`: `PlatformEscrow` / `PlatformFeeRevenue` / `MerchantPayout`)
  3. `OrgId` (`Guid?`, Tên Merchant sở hữu)
  4. `BankCode` (`string`, Mã ngân hàng: `VCB`, `TCB`, `MB`, `BIDV`, `ACB`, `VPB`)
  5. `BankBin` (`string`, Mã BIN 6 số NAPAS, vd `970436`)
  6. `AccountNumber` (`string`, Số tài khoản ngân hàng)
  7. `AccountHolderName` (`string`, Tên chủ TK chuẩn IN HOA KHÔNG DẤU theo NAPAS)
  8. `BranchName` (`string`, Chi nhánh mở tài khoản)
  9. `Purpose` (`enum`: `Collection` / `Escrow` / `Payout` / `FeeRevenue`)
  10. `VietQrTemplate` (`enum`: `compact2` / `qr_only` / `print`)
  11. `VerificationStatus` (`enum`: `Unverified` / `NapasNameMatched` / `PennyDropVerified`)
  12. `IsDefault` (`bool`, TK mặc định nhận giải ngân / thu hộ)
  13. `IsActive` (`bool`), `UpdatedAt` (`DateTime`)

### 3.3. Master 3: Cấu hình Kênh & Khóa Cổng Thanh toán (`PaymentChannelConfigs`)
* **Bảng DB:** `PaymentChannelConfigs` | **FK:** `OrgId -> Orgs.Id` (nullable = cấu hình mặc định hệ thống)
* **Danh sách cột 1:1:**
  1. `ConfigCode` (`string`, Unique)
  2. `OrgId` (`Guid?`, Phạm vi áp dụng: Hệ thống hoặc Merchant cụ thể)
  3. `ChannelCode` (`enum`: `VIETQR`, `VNPAY`, `MOMO`, `NAPAS_PAYOUT`)
  4. `DisplayName` (`string`, Tên hiển thị trên Checkout)
  5. `MethodType` (`enum`: `QR`, `DomesticATM`, `CreditCard`, `EWallet`, `Bank247`)
  6. `Environment` (`enum`: `Sandbox` / `Production`)
  7. `PartnerOrTmnCode` (`string`, TmnCode / PartnerCode / ClientId)
  8. `AccessKey` (`string`, AccessKey công khai)
  9. `SecretKeyEnc` (`string`, Lưu mã hóa AES-256-GCM, giao diện chỉ hiện `********`, nhập mới để cập nhật)
  10. `EndpointUrl` (`string`, URL API tạo lệnh/chi hộ)
  11. `ReturnUrl` (`string`), `IpnUrl` (`string`)
  12. `PaymentTimeoutMinutes` (`int`, Mặc định `15` cho VNPay/MoMo, `1440` cho VietQR)
  13. `MaxSingleTxAmount` (`long`, Giới hạn 1 giao dịch VND)
  14. `RoutingPriority` (`int`, Thứ tự ưu tiên Smart Routing)
  15. `IsMaintenance` (`bool`, Bật cờ bảo trì chuyển kênh dự phòng), `IsActive` (`bool`)

### 3.4. Master 4: Bảng Biểu phí MDR & Chiết khấu Kênh (`FeeSchedules`)
* **Bảng DB:** `FeeSchedules` | **FK:** `OrgId -> Orgs.Id` (nullable = Biểu phí chuẩn)
* **Danh sách cột 1:1:**
  1. `FeeCode` (`string`, Unique, vd `FEE-VQR-STD-2026`)
  2. `FeeName` (`string`, Tên gói biểu phí)
  3. `OrgId` (`Guid?`, Merchant áp dụng riêng hoặc Mặc định)
  4. `ChannelCode` (`string`, `VIETQR`/`VNPAY`/`MOMO`/`NAPAS_PAYOUT`)
  5. `TxType` (`enum`: `PayIn` / `Refund` / `Payout` / `ChargebackPenalty`)
  6. `CalcMode` (`enum`: `PercentageOnly` / `FixedOnly` / `Hybrid`)
  7. `MdrPercent` (`decimal(5,3)`, Tỷ lệ % phí thu Merchant, vd `1.150%`)
  8. `FixedFeeVnd` (`long`, Phí cố định mỗi GD, vd `1,100 đ`)
  9. `MinFeeVnd` (`long`, Sàn phí tối thiểu/GD)
  10. `MaxFeeVnd` (`long?`, Trần phí tối đa/GD)
  11. `CostRatePercent` (`decimal(5,3)`, Giá vốn % trả cho NH/Cổng gốc để tính Gross Margin)
  12. `CostFixedVnd` (`long`, Phí cố định giá vốn trả NH)
  13. `VatPercent` (`decimal(4,2)`, Thuế GTGT trên phí dịch vụ: `8%` / `10%`)
  14. `FeeBearer` (`enum`: `Merchant` / `EndUser`)
  15. `RefundFeePolicy` (`enum`: `KeepFee` / `ReturnFullFee` / `ReturnPartial`)
  16. `EffectiveFrom` (`DateTime`), `EffectiveTo` (`DateTime?`), `IsActive` (`bool`)

### 3.5. Master 5: Lịch Cắt phiên & Chu kỳ Quyết toán (`SettlementSchedules`)
* **Bảng DB:** `SettlementSchedules` | **FK:** Không (được tham chiếu bởi `Orgs`)
* **Danh sách cột 1:1:**
  1. `ScheduleCode` (`string`, Unique, vd `STL-T1-DAILY`)
  2. `ScheduleName` (`string`, vd `Quyết toán T+1 Hàng ngày`)
  3. `Frequency` (`enum`: `Realtime_T0` / `Daily_T1` / `Batch_T3` / `Weekly` / `Monthly`)
  4. `SettlementLagDays` (`int`, Số ngày trễ T+N)
  5. `CutOffTime` (`string`, Giờ cắt phiên `HH:mm`, vd `17:00`, `23:59`)
  6. `PayoutExecutionTime` (`string`, Giờ tự động chạy lệnh chi hộ `HH:mm`, vd `09:30`)
  7. `SkipWeekends` (`bool`, Bỏ qua Thứ 7 / Chủ Nhật)
  8. `SkipVnHolidays` (`bool`, Bỏ qua ngày Lễ Tết VN)
  9. `MinPayoutThresholdVnd` (`long`, Ngưỡng tối thiểu để giải ngân, vd `100,000 đ`)
  10. `AutoGenerateSettlement` (`bool`), `AutoTriggerPayout` (`bool`), `IsActive` (`bool`)

### 3.6. Master 6: Danh mục Ngân hàng NAPAS & Quy tắc Parser Sao kê (`BankCatalogAndParsers`)
* **Bảng DB:** `BankCatalogAndParsers`
* **Danh sách cột 1:1:**
  1. `BankCode` (`string`, Unique PK/UQ: `VCB`, `TCB`, `MB`, `BIDV`, `ACB`, `VPB`, `TPB`)
  2. `NapAsBin` (`string`, Mã BIN 6 chữ số)
  3. `ShortName` (`string`, Tên viết tắt), `FullNameVi` (`string`, Tên tiếng Việt đầy đủ)
  4. `SupportVietQr247` (`bool`), `SupportPayout247` (`bool`)
  5. `Max247SingleLimit` (`long`, Trần 1 lệnh chuyển nhanh 24/7: `499,999,999 đ`)
  6. `StatementFileFormat` (`enum`: `XLSX` / `CSV` / `MT940` / `CAMT053`)
  7. `HeaderRowIndex` (`int`, Dòng tiêu đề trong file sao kê ngân hàng, vd dòng `11` ở file VCB)
  8. `ColBankTxnNo` (`string`, Tên/Vị trí cột Mã GD NH)
  9. `ColTxnTime` (`string`, Cột Thời gian giao dịch & DateFormat)
  10. `ColCreditAmount` (`string`, Cột Tiền ghi có), `ColDebitAmount` (`string`, Cột Tiền ghi nợ)
  11. `ColRemark` (`string`, Cột Nội dung chuyển khoản), `ColCounterpartyAcc` (`string`, Cột TK đối ứng)
  12. `TxnRefExtractRegex` (`string`, Biểu thức Regex bóc tách `TXN-[A-Z0-9-]+` hoặc `ORD-[A-Z0-9-]+`)
  13. `IsActive` (`bool`)

### 3.7. Master 7: Danh mục Mã Lý do Hoàn tiền & Tranh chấp (`ReasonCodes`)
* **Bảng DB:** `ReasonCodes`
* **Danh sách cột 1:1:**
  1. `Code` (`string`, Unique, vd `RF-CUST-CANCEL`, `CB-10.4`, `REC-FEE-DIFF`)
  2. `Category` (`enum`: `Refund` / `Chargeback` / `DiscrepancyAdjust`)
  3. `NetworkScheme` (`enum`: `Domestic_NAPAS` / `Visa` / `Mastercard` / `EWallet` / `Internal`)
  4. `TitleVi` (`string`, Tên lý do tiếng Việt)
  5. `DescriptionVi` (`string`, Hướng dẫn nghiệp vụ & chứng từ cần thu thập)
  6. `SlaResponseDays` (`int`, Số ngày SLA tối đa để xử lý/phản hồi ngân hàng)
  7. `RequireEvidenceAttachment` (`bool`, Bắt buộc đính kèm file chứng từ)
  8. `RequireCheckerApproval` (`bool`, Bắt buộc phê duyệt cấp 2)
  9. `DefaultPenaltyFeeVnd` (`long`, Phí phạt mặc định nếu thua kiện Chargeback)
  10. `IsActive` (`bool`)

### 3.8. Master 8: Quy tắc Kiểm soát Rủi ro & Cảnh báo Gian lận (`RiskRules`)
* **Bảng DB:** `RiskRules`
* **Danh sách cột 1:1:**
  1. `RuleCode` (`string`, Unique, vd `RISK-VEL-01`, `RISK-2345-PAYOUT`)
  2. `RuleName` (`string`, Tên quy tắc tiếng Việt)
  3. `RuleType` (`enum`: `VelocityCount` / `SingleTxCap` / `DailyMerchantCap` / `NightHighValue` / `DuplicateTxWindow` / `BlacklistAccount`)
  4. `TargetFlow` (`enum`: `PayIn` / `Refund` / `Payout` / `All`)
  5. `ChannelFilter` (`string?`, Áp dụng riêng kênh hoặc All)
  6. `ThresholdValue` (`long`, Ngưỡng số tiền hoặc số lượt)
  7. `WindowMinutes` (`int`, Cửa sổ thời gian kiểm tra, vd `5` phút)
  8. `Action` (`enum`: `AllowAndLog` / `FlagForReview` / `RequireMakerChecker2FA` / `AutoBlock`)
  9. `Severity` (`enum`: `Low` / `Medium` / `High` / `Critical`)
  10. `HitCount` (`long`, Số lần quy tắc kích hoạt), `IsActive` (`bool`)

---

## SECTION 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

Mọi màn hình báo cáo trong React SPA đều trang bị: Bộ lọc thời gian (`Từ ngày – Đến ngày`), Lọc theo `Merchant` / `Kênh` / `Ngân hàng`, biểu đồ trực quan, khả năng **Drill-down** (click vào KPI/cột biểu đồ/dòng tổng hợp để mở bảng chi tiết giao dịch/bút toán gốc), và 2 nút **`Xuất Excel (.xlsx)`** + **`In / Tải PDF`** (`PdfSharpCore` + font `DejaVu Sans`).

### 4.1. Báo cáo 1: Doanh thu Phí & Biên lợi nhuận Cổng (Platform Net Revenue & MDR Margin BI)
* **Mục đích:** Tách bạch rõ **GMV** (tiền thu hộ cho Merchant) và **Net Revenue** (doanh thu phí dịch vụ thực sự của cổng thanh toán sau khi trừ giá vốn ngân hàng/ví).
* **Công thức toán học chuẩn:**
  * $\text{GMV} = \sum_{p \in \{\text{Paid}, \text{PartiallyRefunded}, \text{Refunded}\}} \text{Amount}_p$
  * $\text{Net TPV} = \text{GMV} - \sum \text{RefundCompleted.RefundAmount} - \sum \text{ChargebackLost.Amount}$
  * $\text{Gross Fee Revenue} = \sum \text{PlatformFeeAmount} + \sum \text{PayoutFee} + \sum \text{ChargebackPenaltyFee}$
  * $\text{Gateway COGS} = \sum (\text{Amount}_p \times \text{CostRatePercent} + \text{CostFixedVnd})$
  * $\text{Gross Profit (Lợi nhuận gộp phí)} = \text{Gross Fee Revenue} - \text{Gateway COGS}$
  * $\text{Net Take Rate (\%)} = \frac{\text{Gross Profit}}{\text{GMV}} \times 100\%$
* **Biểu đồ & Drill-down:** Area Chart biến động GMV & Lợi nhuận phí 30 ngày; Stacked Bar phân bổ biên lợi nhuận theo từng kênh (`VietQR` vs `VNPay` vs `MoMo`); click vào kênh để mở bảng giao dịch đóng góp phí.

### 4.2. Báo cáo 2: Cân đối Tài khoản Đảm bảo (Escrow Reconciliation & Liability Report)
* **Mục đích:** Tuân thủ Thông tư 40/2024/TT-NHNN — kiểm chứng từng đồng tiền giữ hộ trên Sổ cái phải khớp 100% với tổng số dư thực tế tại các tài khoản ngân hàng Escrow.
* **Công thức cân đối kế toán:**
  * $\text{Total Merchant Liability} = \sum_{m} (\text{Available}_m + \text{PendingUnreconciled}_m + \text{RollingReserve}_m + \text{DisputeHold}_m + \text{RefundHold}_m + \text{PayoutInTransit}_m)$
  * $\text{Escrow Balance Expected} = \text{Total Merchant Liability} + \text{PlatformUnsettledFee} + \text{SuspenseOverpaid}$
  * $\text{Escrow Variance} = \text{Actual Bank Statement Closing Balance} - \text{Escrow Balance Expected}$ *(Bắt buộc cảnh báo đỏ nếu $\neq 0$)*.

### 4.3. Báo cáo 3: Bảng kê Quyết toán & Đối trừ Công nợ Merchant (Merchant Settlement Statement)
* **Công thức từng kỳ quyết toán:**
  * $\text{Net Settlement Payout} = \text{Gross Settled} - \text{MDR Fee} - \text{VAT on Fee} - \text{Refunds Deducted} - \text{Chargebacks Deducted} - \text{Rolling Reserve Held} + \text{Rolling Reserve Released} \pm \text{Reconcile Adjustments}$
* **Xuất file chuẩn:** Excel 3 sheets (`TongHopKyQuyetToan`, `ChiTietGiaoDichThu`, `ChiTietHoanVaDieuChinh`) + PDF Biên bản đối soát & xác nhận quyết toán có dòng ký tên 2 bên.

### 4.4. Báo cáo 4: Sức khỏe Kênh & Phễu Chuyển đổi Thanh toán (Gateway Conversion Funnel & Latency)
* **Công thức đo lường:**
  * $\text{Conversion Rate (\%)} = \frac{\text{Count(Paid + PartiallyRefunded + Refunded)}}{\text{Count(Total Created)}} \times 100\%$
  * $\text{Expiry Drop-off (\%)} = \frac{\text{Count(Expired)}}{\text{Count(Total Created)}} \times 100\%$
  * $\text{IPN Latency P50 / P95}$ = Phân vị thứ 50 và 95 của $\Delta t = (\text{PaidAt} - \text{CreatedAt})$ (giây).
  * Thống kê Top mã lỗi ngân hàng (`ResponseCode = 51` không đủ số dư, `24` khách hủy, `97` sai chữ ký, timeout).

### 4.5. Báo cáo 5: Tuổi nợ Sai lệch Đối soát & Tiền treo (Reconciliation Aging & Suspense Report)
* **Công thức & Phân nhóm SLA:**
  * $\text{Auto-Match Rate (\%)} = \frac{\text{Count(Auto Matched Lines)}}{\text{Total Statement Lines}} \times 100\%$
  * $\text{Total Discrepant Value} = \sum |\text{StatementAmount} - \text{SystemAmount}| + \sum_{\text{NotFound}} \text{StatementAmount}$
  * Phân bổ tuổi nợ các dòng chưa `Matched`: `< 24h`, `1–3 ngày`, `3–7 ngày`, `> 7 ngày (Quá SLA nghiêm trọng)`. Drill-down thẳng vào ngăn kéo xử lý sai lệch của dòng sao kê đó.

### 4.6. Báo cáo 6: Phân tích Hoàn tiền & Tỷ lệ Tranh chấp Chargeback (Refund & Chargeback Risk BI)
* **Công thức:**
  * $\text{Refund Rate (\%)} = \frac{\sum \text{RefundCompleted.Amount}}{\text{GMV}} \times 100\%$
  * $\text{Chargeback Ratio (\%)} = \frac{\text{Count(ChargebackOpened trong tháng N)}}{\text{Count(Paid Txn tháng N-1)}} \times 100\%$
  * $\text{Representment Win Rate (\%)} = \frac{\text{Count(Won)}}{\text{Count(Won + Lost)}} \times 100\%$
  * Bảng xếp hạng Top Merchant có tỷ lệ hoàn tiền / chargeback cao nhất (vượt ngưỡng `0.65%` cảnh báo vàng, `>= 0.90%` cảnh báo đỏ).

### 4.7. Báo cáo 7: Hiệu quả Chi hộ (Payout SLA) & Bảng kê Hóa đơn Phí TT78
* **Chỉ số Payout:** `First-Attempt Success Rate (%)`, Thời gian giải ngân trung bình (`CompletedAt - ApprovedAt`), Chi phí chuyển khoản NAPAS 247 thực tế vs Phí thu hộ.
* **Bảng kê Hóa đơn Phí TT78:** Tổng hợp doanh thu phí dịch vụ theo từng Merchant hàng tháng, Thuế GTGT (8%/10%), Trạng thái phát hành Hóa đơn điện tử sang `QinvoiceLite` (`Pending`, `Issued`, `CQT_Accepted`, `Error`), Số hóa đơn & Mã tra cứu CQT.

---

## SECTION 5: MA TRẬN QUYỀN HẠN (RBAC), QUY TẮC TỰ ĐỘNG HÓA & KIỂM SOÁT RỦI RO / TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền RBAC (6 Vai trò & Kiểm soát Bất kiêm nhiệm — SoD)
Role claim được xác thực từ JWT Token của `MiniSSO`. Backend dùng `[Authorize(Policy = "...")]` hoặc Endpoint Filter kiểm tra chặt chẽ:

| Nhóm Nghiệp vụ / Endpoint | `SystemAdmin` | `RiskCompliance` | `MerchantOperator` | `ReconcileAccountant` | `FinanceApprover` | `Auditor` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Cấu hình Kênh API, Xoay API Key, Retry Webhook | **Full** | View | View (Org mình) | — | View | View |
| Thẩm định KYB, Khóa Merchant, Cấu hình Risk Rules | — | **Full** | — | — | View | View |
| Sửa Biểu phí MDR & Lịch Quyết toán T+N | — | View | — | — | **Full / Approve** | View |
| Tạo PaymentIntent / Sinh VietQR / QueryDR | — | — | **Full** (Org mình) | View | View | View |
| Xác nhận Thu tiền Thủ công (`manual-confirm`) | — | — | — | **Maker** | **Checker** | — |
| Tạo Yêu cầu Hoàn tiền (`RefundRequest`) | — | — | **Maker** | **Maker** | **Checker** | View |
| Nạp Sao kê, Re-run & Đề xuất Xử lý Sai lệch | — | — | — | **Maker** | **Checker** | View |
| Quản lý Chargeback & Nộp chứng từ | — | **Full** | Upload Evidence | View | **Approve Lost** | View |
| Chốt Kỳ Quyết toán & Duyệt Chi hộ (`PayoutOrder`) | — | — | View (Org mình) | **Prepare** | **Approve (2FA)** | View |
| Xem Toàn bộ Báo cáo BI, Sổ cái & Audit Log | View | Full | Own Org | Full | Full | **Read-Only Full** |

**Nguyên tắc cứng Segregation of Duties (SoD):** Mọi bản ghi yêu cầu duyệt 2 lớp (`RefundRequest`, `ReconcileAdjustment`, `SettlementBatch`, `PayoutOrder`) đều kiểm tra điều kiện cứng `CheckerUserId != MakerUserId`.

### 5.2. Danh sách 8 Quy tắc Tự động hóa (Background Workers)
1. **`AutoExpirePendingWorker` (Chạy mỗi 60 giây):** Quét các `PaymentIntent` ở trạng thái `Pending` có `ExpiresAt < DateTime.UtcNow`, chuyển sang `Expired`, không cho phép IPN trễ tự động ghi có nếu Merchant bật cờ `StrictExpiry`.
2. **`ActiveQueryDrWorker` (Chạy theo hàng đợi ở phút 3, 10, 14):** Tự động gọi API tra soát sang VNPay/MoMo đối với các giao dịch `Pending` chưa nhận được IPN callback để giảm tỷ lệ rớt đơn do nghẽn mạng.
3. **`OutboundWebhookWorker` (Chạy liên tục + Exponential Backoff):** Đẩy sự kiện `payment.paid`, `payment.expired`, `refund.completed`, `payout.succeeded` về URL của Merchant/App vệ tinh với chữ ký `X-MiniPay-Signature` (HMAC-SHA256). Lịch retry: `10s -> 30s -> 2m -> 10m -> 1h` (tối đa 5 lần).
4. **`AutoReconcileIngestionJob` (01:00 & 13:00 hàng ngày):** Tự động đọc file sao kê mới từ thư mục SFTP/Open Banking theo `BankCatalogAndParser`, thực thi khớp 4 tầng và gửi thông báo ngay nếu phát hiện sai lệch.
5. **`AutoSettlementGeneratorJob` (00:05 & 17:05 theo `CutOffTime`):** Tự động khóa sổ giao dịch `Available`, tính toán Gross/MDR/VAT/Reserve, tạo `SettlementBatch` và chuyển trạng thái `PendingReview` (hoặc tự đẩy `PayoutOrder` nếu `AutoTriggerPayout = true` và `Net < AutoPayoutLimit`).
6. **`RollingReserveReleaseJob` (02:00 hàng ngày):** Tìm các bút toán `ReserveHold` đã qua `ReserveHoldDays` ngày và không vướng `ChargebackCase` đang mở -> Tự động sinh bút toán giải phóng về `AvailableBalance`.
7. **`SlaEscalationMonitorJob` (Mỗi 15 phút):** Theo dõi `SlaDeadline` của sai lệch đối soát (`> 24h` nhắc lần 1, `> 48h` báo động đỏ cho `FinanceApprover`) và hồ sơ Chargeback (`< 48h` trước hạn nộp chứng từ).
8. **`VelocityRiskGuard` (Real-time Middleware/Service):** Đánh giá đồng thời khi tạo Pay-in/Payout dựa trên `RiskRules` (vd chặn nếu cùng tài khoản nhận > 5 lệnh trùng số tiền trong 2 phút hoặc chi hộ vượt trần ngày).

### 5.3. Tuân thủ Pháp luật Việt Nam 2026 & Chuẩn Bảo mật Tài chính
* **Nghị định 52/2024/NĐ-CP & Thông tư 40/2024/TT-NHNN (Trung gian thanh toán):**
  * Thiết kế sổ cái tách bạch tuyệt đối tiền gửi giữ hộ tại Tài khoản đảm bảo thanh toán (`Escrow`) với tiền phí dịch vụ của cổng (`PlatformFeeRevenue`).
  * Bắt buộc định danh KYB Merchant (`TaxCode`, ĐKKD, CCCD người đại diện) trước khi kích hoạt luồng chi hộ `PayoutOrder`.
* **Quyết định 2345/QĐ-NHNN (An toàn bảo mật thanh toán trực tuyến):**
  * Mọi giao dịch chi hộ hoặc hoàn tiền qua chuyển khoản ngân hàng có giá trị **$\ge 10.000.000$ VND/lần** hoặc tổng giá trị lũy kế trong ngày **$\ge 20.000.000$ VND** bắt buộc qua xác thực 2 lớp (Maker-Checker + mã OTP/2FA).
* **Nghị định 70/2025/NĐ-CP & Thông tư 78/2021/TT-BTC (Hóa đơn điện tử):**
  * Phí MDR, phí chi hộ và phí phạt tranh chấp thu từ Merchant phải được tập hợp và xuất Hóa đơn điện tử GTGT XML 2.1.0 + ký số XAdES-BES sang `QinvoiceLite` / `MiniTVAN`.
* **Nghị định 13/2023/NĐ-CP (PDPD) & PCI-DSS v4.0:**
  * Mã hóa trường nhạy cảm (`SecretKeyEnc`, `WebhookSecretEnc`) bằng `AES-256-GCM` với Key Vault/Env Master Key.
  * Che giấu dữ liệu cá nhân (`Masking` số tài khoản khách chuyển thành `****6789` cho các vai trò không có thẩm quyền đối soát) và ghi `AuditLog` bất biến cho mọi truy vấn xem khóa hoặc thay đổi số dư.

---

## SECTION 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1/2/3)

### 6.1. Chuẩn hóa Kiến trúc Bắt buộc (React SPA & Render Free 512MB)
1. **Chuyển 100% sang Pure React SPA (`clientapp/`):**
   * Xóa bỏ toàn bộ UI HTML/JS tĩnh cũ (`wwwroot/app.js`, nội dung HTML giao diện trong `wwwroot/index.html`).
   * Xây dựng `clientapp/` (Vite 5 + React 18 + TypeScript + React Router v6), biên dịch bundle ra `wwwroot/` (chỉ giữ lại shell `wwwroot/index.html` nạp React). Luôn xóa `wwwroot/assets/index-*` trước khi `npm run build`.
   * Đặt 2 nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** cố định trên **Header trang chủ** VÀ trên thanh công cụ của **từng trang danh sách, Master Data và Báo cáo**.
2. **Chống OOM với `PdfSharpCore` + `Dockerfile` Tuning:**
   * Gỡ `QuestPDF` khỏi `MiniPay.csproj`, cài **`PdfSharpCore`** (pure managed C#, 0MB native SkiaSharp leak), giữ `ClosedXML` cho Excel. Dùng font `DejaVu Sans` trên Linux Docker (`libfontconfig1 fonts-dejavu-core`).
   * Cập nhật `Dockerfile`: bổ sung `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
   * Đảm bảo `/healthz` trả `200 OK` tức thì (Seeder chạy an toàn không block startup port).

### 6.2. Đặc tả DB Schema Delta (`AppDbContext`)

#### A. Mở rộng 4 Bảng Hiện tại
1. **`Orgs`**: Thêm `MerchantCode` (`varchar(32)` UQ), `LegalName`, `TradeName`, `TaxCode` (`varchar(20)`), `BusinessLicenseNo`, `MccCode`, `RepresentativeName`, `RepresentativeIdNo`, `KybStatus` (`int`), `RiskTier` (`int`), `SettlementScheduleId` (`long?` FK), `RollingReservePercent` (`decimal(5,2)`), `ReserveHoldDays` (`int`), `DailyPayInLimit` (`bigint`), `DailyPayoutLimit` (`bigint`), `WebhookUrl`, `WebhookSecretEnc`, `IsActive` (`bool`), `UpdatedAt`.
2. **`PaymentIntents`**: Thêm `IdempotencyKey` (`varchar(100)`), `ChannelConfigId` (`long?` FK), `ExpiresAt` (`datetime`), `ReceivedAmount` (`bigint`), `RefundedAmount` (`bigint`), `PlatformFeeAmount` (`bigint`), `VatOnFeeAmount` (`bigint`), `NetAmount` (`bigint`), `VietQrPayload` (`text`), `IsReconciled` (`bool`), `ReconciledBatchId` (`long?` FK), `SettlementBatchId` (`long?` FK), `RowVersion` (`byte[]` / `uint` xmin). Đánh Index `(OrgId, IdempotencyKey)` Unique và `(OrgId, Status, IsReconciled, CreatedAt)`.
3. **`ReconcileBatches`**: Thêm `SourceType` (`int`), `FileName`, `MatchedDebitCount` (`int`), `TotalDebitAmount` (`bigint`), `SlaDeadlineAt` (`datetime?`), `ApprovedBy`, `ApprovedAt`.
4. **`ReconcileDetails`**: Thêm `Direction` (`int`: Credit/Debit), `MatchConfidence` (`int`), `ResolutionAction` (`int?`), `AdjustmentJournalId` (`long?`), `ResolvedBy`, `ResolvedAt`, `ApprovedBy`, `ApprovedAt`.

#### B. Thêm mới 14 Bảng Chuẩn Enterprise
1. `BankAccounts` (`Id`, `OrgId?`, `AccountCode`, `OwnerType`, `BankCode`, `BankBin`, `AccountNumber`, `AccountHolderName`, `BranchName`, `Purpose`, `VietQrTemplate`, `VerificationStatus`, `IsDefault`, `IsActive`, `CreatedAt`, `UpdatedAt`)
2. `PaymentChannelConfigs` (`Id`, `OrgId?`, `ConfigCode`, `ChannelCode`, `DisplayName`, `MethodType`, `Environment`, `PartnerOrTmnCode`, `AccessKey`, `SecretKeyEnc`, `EndpointUrl`, `ReturnUrl`, `IpnUrl`, `PaymentTimeoutMinutes`, `MaxSingleTxAmount`, `RoutingPriority`, `IsMaintenance`, `IsActive`)
3. `FeeSchedules` (`Id`, `OrgId?`, `FeeCode`, `FeeName`, `ChannelCode`, `TxType`, `CalcMode`, `MdrPercent`, `FixedFeeVnd`, `MinFeeVnd`, `MaxFeeVnd?`, `CostRatePercent`, `CostFixedVnd`, `VatPercent`, `FeeBearer`, `RefundFeePolicy`, `EffectiveFrom`, `EffectiveTo?`, `IsActive`)
4. `SettlementSchedules` (`Id`, `ScheduleCode`, `ScheduleName`, `Frequency`, `SettlementLagDays`, `CutOffTime`, `PayoutExecutionTime`, `SkipWeekends`, `SkipVnHolidays`, `MinPayoutThresholdVnd`, `AutoGenerateSettlement`, `AutoTriggerPayout`, `IsActive`)
5. `BankCatalogAndParsers` (`BankCode` PK, `NapAsBin`, `ShortName`, `FullNameVi`, `SupportVietQr247`, `SupportPayout247`, `Max247SingleLimit`, `StatementFileFormat`, `HeaderRowIndex`, `ColBankTxnNo`, `ColTxnTime`, `ColCreditAmount`, `ColDebitAmount`, `ColRemark`, `ColCounterpartyAcc`, `TxnRefExtractRegex`, `IsActive`)
6. `ReasonCodes` (`Id`, `Code` UQ, `Category`, `NetworkScheme`, `TitleVi`, `DescriptionVi`, `SlaResponseDays`, `RequireEvidenceAttachment`, `RequireCheckerApproval`, `DefaultPenaltyFeeVnd`, `IsActive`)
7. `RiskRules` & `RiskAlertLogs` (`Id`, `RuleCode`, `RuleName`, `RuleType`, `TargetFlow`, `ChannelFilter`, `ThresholdValue`, `WindowMinutes`, `Action`, `Severity`, `HitCount`, `IsActive`)
8. `ProcessedGatewayEvents` (`Id`, `Provider`, `GatewayEventId` UQ, `TxnRef`, `PayloadHash`, `ProcessedAt`)
9. `RefundRequests` (`Id`, `OrgId`, `PaymentIntentId` FK, `RefundCode` UQ, `RefundType` Full/Partial, `Amount`, `ReasonCode`, `ReasonNote`, `RefundChannel` Gateway/Payout247, `TargetBankCode?`, `TargetAccountNo?`, `Status`, `GatewayRefundRef`, `FeeReturnedAmount`, `MakerUserId`, `CheckerUserId?`, `ApprovedAt?`, `CompletedAt?`, `FailureReason?`)
10. `ChargebackCases` & `ChargebackEvidences` (`Id`, `OrgId`, `PaymentIntentId` FK, `CaseCode` UQ, `NetworkCaseRef`, `ReasonCode`, `DisputeAmount`, `PenaltyFeeAmount`, `Status`, `SlaDeadlineAt`, `OpenedAt`, `SubmittedAt?`, `ResolvedAt?`, `ResolutionNote?`)
11. `LedgerAccounts` (`Id`, `OrgId?`, `AccountNo` UQ, `BucketType` Available/Pending/Reserve/DisputeHold/RefundHold/PayoutInTransit/EscrowAsset/PlatformFeeRevenue/Suspense, `Currency`, `Balance`, `UpdatedAt`) & `LedgerEntries` (`Id`, `JournalBatchId`, `OrgId?`, `LedgerAccountId` FK, `Direction` Debit/Credit, `Amount`, `BalanceBefore`, `BalanceAfter`, `RefType`, `RefId`, `Description`, `CreatedBy`, `CreatedAt`)
12. `SettlementBatches` & `SettlementBatchItems` (`Id`, `OrgId`, `SettlementCode` UQ, `PeriodFrom`, `PeriodTo`, `CutOffAt`, `GrossAmount`, `MdrFeeTotal`, `VatTotal`, `RefundDeducted`, `ChargebackDeducted`, `ReserveHeld`, `ReserveReleased`, `AdjustmentAmount`, `NetPayoutAmount`, `Status`, `PayoutOrderId?`, `EInvoiceRef?`, `MakerId`, `CheckerId?`, `SettledAt?`)
13. `PayoutOrders` (`Id`, `OrgId`, `SettlementBatchId?` FK, `RefundRequestId?` FK, `PayoutCode` UQ, `PayoutType` Settlement/DirectPayout/RefundPayout, `Amount`, `FeeAmount`, `DestBankCode`, `DestBankBin`, `DestAccountNo`, `DestAccountName`, `Remark`, `Channel` NAPAS247/CITAD, `BankTraceNo?`, `Status`, `RequiresTwoFactor`, `MakerId`, `CheckerId?`, `ApprovedAt?`, `ExecutedAt?`, `FailureReason?`)
14. `OutboundWebhookLogs` (`Id`, `OrgId`, `EventType`, `RefId`, `TargetUrl`, `PayloadJson`, `Signature`, `AttemptCount`, `MaxAttempts`, `Status`, `HttpStatusCode?`, `ResponseBody?`, `NextRetryAt?`, `CreatedAt`) & `AuditLogs` (`Id`, `OrgId?`, `UserId`, `UserEmail`, `Role`, `Action`, `EntityName`, `EntityId`, `BeforeJson?`, `AfterJson?`, `IpAddress`, `CorrelationId`, `CreatedAt`)

### 6.3. Danh mục API Endpoints Delta (`/api/v1/...`)

* **Vá bảo mật API hiện hữu:** Bắt buộc gắn `.RequireAuthorization(Policy)` cho 6 endpoint đang hở Auth (`/api/orgs/register`, `/api/import/payments`, `/api/reconcile/batches` POST, `/api/reconcile/batches/{id}`, `/api/reconcile/batches/{id}/re-run`, `/api/reconcile/summary`) và lọc `OrgId` tại `/api/pay/status`.
* **Giao dịch Pay-in & VietQR thật:**
  * `GET /api/v1/payments` (Lọc đa điều kiện + Phân trang `page`, `pageSize=15|25|50`, trả `items, totalCount, page, pageSize, totalPages`)
  * `POST /api/v1/payments` (Nhận `Idempotency-Key`, tính VietQR EMVCo CRC16 chuẩn NAPAS hoặc URL VNPay/MoMo)
  * `GET /api/v1/payments/{id}` (Chi tiết + Timeline trạng thái + Bút toán Sổ cái + Log Webhook)
  * `POST /api/v1/payments/{id}/query-status` (Active QueryDR VNPay/MoMo)
  * `POST /api/v1/payments/{id}/manual-confirm` (Quyền Maker-Checker, yêu cầu mã chứng từ NH)
* **Hoàn tiền (`Refunds`):**
  * `GET /api/v1/refunds` (Phân trang 15/25/50) | `POST /api/v1/refunds` (Maker) | `POST /api/v1/refunds/{id}/approve` (Checker ≠ Maker) | `POST /api/v1/refunds/{id}/reject`
* **Khiếu nại (`Chargebacks`):**
  * `GET /api/v1/chargebacks` (Phân trang) | `POST /api/v1/chargebacks` | `POST /api/v1/chargebacks/{id}/evidence` (Upload chứng từ) | `POST /api/v1/chargebacks/{id}/resolve` (`Won`/`Lost`)
* **Đối soát Ngân hàng v2:**
  * `POST /api/v1/reconcile/upload-statement` (`multipart/form-data` nhận `.xlsx`/`.csv`/`.mt940`)
  * `POST /api/v1/reconcile/batches/{id}/details/{detailId}/resolve` (Chọn `ResolutionAction`, tạo đề xuất điều chỉnh)
  * `POST /api/v1/reconcile/batches/{id}/approve` (Checker duyệt hoàn tất lô & bút toán điều chỉnh)
* **Sổ cái, Quyết toán & Chi hộ (`Ledger`, `Settlements`, `Payouts`):**
  * `GET /api/v1/ledger/balances` | `GET /api/v1/ledger/entries` (Phân trang)
  * `GET /api/v1/settlements` (Phân trang) | `POST /api/v1/settlements/generate` | `POST /api/v1/settlements/{id}/approve` | `GET /api/v1/settlements/{id}/statement.xlsx` & `.pdf`
  * `GET /api/v1/payouts` (Phân trang) | `POST /api/v1/payouts` | `POST /api/v1/payouts/{id}/approve` (Xác thực 2FA nếu `>= 10M`) | `POST /api/v1/payouts/{id}/execute`
* **8 Bộ API Master Data (Mỗi bộ có `GET paged`, `GET byId`, `POST`, `PUT`, `PATCH toggle-active`, `GET export.xlsx`, `GET export.pdf`):**
  * `/api/v1/masters/merchants`
  * `/api/v1/masters/bank-accounts`
  * `/api/v1/masters/channels`
  * `/api/v1/masters/fee-schedules`
  * `/api/v1/masters/settlement-schedules`
  * `/api/v1/masters/bank-parsers`
  * `/api/v1/masters/reason-codes`
  * `/api/v1/masters/risk-rules`
* **7 Bộ API Báo cáo BI (Kèm `/export.xlsx` và `/export.pdf` dùng `PdfSharpCore`):**
  * `/api/v1/reports/revenue-margin`, `/escrow-balance`, `/settlement-summary`, `/conversion-funnel`, `/reconcile-aging`, `/refund-chargeback-risk`, `/payout-tt78-billing`
* **Webhook & Audit:**
  * `GET /api/v1/webhooks/outbound` | `POST /api/v1/webhooks/outbound/{id}/retry` | `GET /api/v1/audit-logs`

### 6.4. Kiến trúc Frontend React SPA (`clientapp/src/`)

```text
clientapp/src/
├── api/                  # Axios/Fetch client kèm token, X-Api-Key, X-Correlation-Id, Download binary
├── components/
│   ├── LayoutShell.tsx   # Topbar (Export Excel/PDF luôn hiện!), Sidebar 4 nhóm có lọc nhanh
│   ├── DataTablePaged.tsx# Bảng chuẩn Enterprise: Search, Filter, Phân trang 15/25/50, Empty/Error state
│   ├── ExportToolbar.tsx # Nút Xuất Excel (.xlsx) & In / Tải PDF thống nhất mọi màn hình
│   ├── VietQrCard.tsx    # Render QR chuẩn EMVCo CRC16 thực sự (qrcode.react)
│   └── ApprovalModal.tsx # Hộp thoại Maker-Checker & xác thực bước 2 (QĐ 2345)
├── pages/
│   ├── overview/         # Dashboard KPI 4 ngăn Sổ cái, Conversion Chart, SLA Alerts
│   ├── operations/       # PaymentsPage, RefundsPage, ChargebacksPage, PayoutsPage, WebhooksPage
│   ├── reconcile/        # ReconcileBatchesPage (Upload Excel/CSV), DiscrepancyWorkbenchPage, EscrowBalancePage
│   ├── settlement/       # SettlementBatchesPage, LedgerAccountsPage, LedgerEntriesPage
│   ├── masters/          # 8 trang Master Data đầy đủ cột 1:1 & CRUD Modal
│   └── reports/          # 7 trang Báo cáo BI (Charts + Drill-down + Excel/PDF)
└── App.tsx               # React Router + RBAC Route Guard + MiniSSO Session Provider
```

### 6.5. Kế hoạch Triển khai 3 Đợt (Execution Waves) & Cổng Kiểm định

#### Wave 1 — Nền tảng Sống còn (Pure React SPA + Bảo mật + VietQR Thật + Sổ cái + 4 Master Đầu)
1. **Bảo mật ngay lập tức:** Khóa 6 API hở Auth, vá lỗ hổng `OrgId` tại `/api/pay/status`, áp dụng RBAC 6 vai trò và mã hóa AES-256-GCM Secret.
2. **Chuyển đổi Pure React SPA (`clientapp/`) & `PdfSharpCore`:** Xóa bỏ UI HTML/JS tĩnh (`wwwroot/app.js`), dựng React Shell chuẩn `1440x900` không tràn ngang, chuyển `ExportService` sang `PdfSharpCore` + `DejaVu Sans`, cấu hình `Dockerfile` chống OOM 512MB.
3. **VietQR EMVCo CRC16 thật & Sổ cái Kép:** Triển khai `VietQrPayloadBuilder` (quét được bằng app ngân hàng VN), `Idempotency-Key`, `AutoExpirePendingWorker`, `LedgerAccount` & `LedgerEntry`.
4. **Hoàn thiện 4 Master Screens:** `Merchants & KYB`, `BankAccounts`, `PaymentChannelConfigs`, `FeeSchedules` (đủ cột, CRUD, phân trang `15/25/50`, xuất `.xlsx`/`.pdf`).

#### Wave 2 — Vòng đời Dòng tiền Trọn vẹn (Refunds + File Reconciliation + Settlement T+N + Payouts + 4 Master Sau)
1. **Hoàn tiền Maker-Checker:** Triển khai `RefundRequest`, Partial Refund, gọi API Refund VNPay/MoMo & Payout hoàn tiền VietQR.
2. **Đối soát Sao kê File Thật:** Upload `.xlsx`/`.csv` đa ngân hàng qua `BankCatalogAndParsers`, chunked query chống tràn RAM, khớp 4 tầng Credit/Debit, khóa 1-1 `IsReconciled`, xử lý sai lệch sinh bút toán điều chỉnh.
3. **Quyết toán T+N & Chi hộ Payouts:** `SettlementBatch` tính đủ Gross/MDR/VAT/Refund/Reserve, `PayoutOrder` chi hộ NAPAS 247 (chia lệnh nếu `> 499.999.999 đ`) & kiểm soát Maker-Checker 2FA theo QĐ 2345.
4. **Hoàn thiện 4 Master Screens còn lại:** `SettlementSchedules`, `BankCatalogAndParsers`, `ReasonCodes`, `RiskRules` + `OutboundWebhookWorker`.

#### Wave 3 — Tranh chấp Chargebacks, 7 Báo cáo BI & Liên thông Hệ sinh thái
1. **Module Chargeback:** `ChargebackCase`, tạm giữ `DisputeHold`, nộp chứng từ `Representment` theo SLA, tất toán `Won`/`Lost`.
2. **Bộ 7 Báo cáo Quản trị & BI:** Đầy đủ biểu đồ, công thức chuẩn kế toán, Drill-down, xuất `.xlsx` & `.pdf` `PdfSharpCore`.
3. **Liên thông Hệ sinh thái:** Đẩy Hóa đơn điện tử phí dịch vụ TT78 2.1.0 sang `QinvoiceLite`/`MiniTVAN`; đẩy GL sang `MiniHTC`; đồng bộ thu/hoàn tiền với `DropshipOpsVN`, `MiniSales`, `MiniBooking`.
4. **Cổng Kiểm định Live Bắt buộc trước khi Done:**
   * Build `clientapp` (`npm run build`) 0 lỗi -> dọn sạch asset cũ.
   * `dotnet build -c Release -p:LangVersion=12.0` + `dotnet test` 100% PASS.
   * Kiểm tra URL Live Render: `/healthz` 200 OK, binary `.xlsx` (`PK`) & `.pdf` (`%PDF-`) đọc tiếng Việt chuẩn, Headless Chrome `1440x900` chụp kiểm tra `0` lỗi Console, `0` lỗi HTTP >= 400, `0` tràn ngang, `0` chữ thương hiệu cũ bị cấm.
