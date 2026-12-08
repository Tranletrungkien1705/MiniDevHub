# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP HỆ THỐNG `MiniLoyalty` (ENTERPRISE EDITION)

> **Mã ứng dụng**: `MiniLoyalty`  
> **Miền nghiệp vụ**: Enterprise Loyalty, Tiering, Points Ledger, Campaigns, Vouchers & RO Settlement  
> **Hệ thống nguồn đối chiếu**: `2022.7.Loyalty`  
> **Kiến trúc mục tiêu**: 100% Pure React SPA (Vite + React) + .NET 8 (Neon PostgreSQL / SQLite · Render Free 512MB Safe)  
> **Điểm trưởng thành nghiệp vụ hiện tại (Business Maturity Score)**: **`3.6 / 10`**  

---

## MỤC LỤC
1. [Phần 1: Hiện trạng thực tế & Chẩn đoán toàn diện (AS-IS Audit)](#phần-1-hiện-trạng-thực-tế--chẩn-đoán-toàn-diện-as-is-audit)
2. [Phần 2: Toàn bộ Luồng nghiệp vụ Cốt lõi & Máy trạng thái (TO-BE)](#phần-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái-to-be)
3. [Phần 3: Hệ thống Màn hình Master Data Bắt buộc](#phần-3-hệ-thống-màn-hình-master-data-bắt-buộc)
4. [Phần 4: Hệ thống Báo cáo Quản trị, Doanh thu & Phân tích BI](#phần-4-hệ-thống-báo-cáo-quản-trị-doanh-thu--phân-tích-bi)
5. [Phần 5: Ma trận Quyền hạn (RBAC), Tự động hóa & Tuân thủ Pháp luật VN 2026](#phần-5-ma-trận-quyền-hạn-rbac-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [Phần 6: Lộ trình Nâng cấp Kỹ thuật (Wave 1 / Wave 2 / Wave 3)](#phần-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--wave-2--wave-3)

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN TOÀN DIỆN (AS-IS AUDIT)

### 1.1. Kiểm kê định lượng thực tế mã nguồn `MiniLoyalty`

| Hạng mục kiểm đếm | Số lượng xác thực | Chi tiết cấu trúc đọc trực tiếp từ mã nguồn |
|---|---:|---|
| **Thực thể CSDL (`Data/AppDbContext.cs`)** | **121 `DbSet`** | • **5 bảng Quick Loyalty** (`Models/Entities.cs`, `Models/Org.cs`): `Org`, `RankTier`, `Member`, `PointTransaction`, `Reward` (áp dụng `IOrgOwned` Global Query Filter + API key `X-Api-Key`).<br>• **98 bảng Enterprise Loyalty / DMS / Hệ thống** (`Models/LoyaltyEntities.cs`): `Crd_*` (hội viên, thẻ, xét hạng, RO, giao dịch, voucher, khuyến mãi), `Req_MemberRegister`, `Prm_*` (voucher xe mới, giới thiệu xe, điểm dịch vụ), `Mst_*` Loyalty/Xe/Địa bàn/Đại lý, `Map_*`, `Rpt_*` / `RptPE_*`, `Sys_*`, `Inos_*` — **KHÔNG có Global Query Filter `IOrgOwned`**.<br>• **18 bảng HRM lạc đề** bị kéo nhầm từ bộ API cũ: `Mst_Department`, `Mst_Discipline`, `Mst_EthnicCategory`, `Mst_FamilyStatus`, `Mst_Gender`, `Mst_Grade`, `Mst_LeaveDay`, `Mst_LeaveType`, `Mst_MajorGroup`, `Mst_Major`, `Mst_Org`, `Mst_PersonalBackground`, `Mst_Position`, `Mst_QualificationForm`, `Mst_Qualification`, `Mst_ReligionCategory`, `Mst_ResignReason`, `Mst_SkillGroup`. |
| **Controllers & Endpoints (`Controllers/` + `Program.cs`)** | **84 Controller · 509 Actions · 1.138 URL pattern** | • **79 `*PortController.cs`** + `ApiV1Controller.cs`, `ExportController.cs`, `HomeController.cs`, `MemberController.cs`, `RewardController.cs`.<br>• **1.644 attribute `[Http*]`** gom về **1.138 route string duy nhất** (mỗi action gắn nhiều alias `/api/...`, `/Table/...`, `/Controller/WA_...`) + **5 Minimal API** trong `Program.cs` (`/healthz`, `/api/orgs/register`, `/api/earn`, `/api/ext/auto-earn`, `/api/import/members`).<br>• **0 `IHostedService` / `BackgroundService`**; **0 `[Authorize]`**; **0 `UseAuthentication()` / `UseAuthorization()`**. |
| **Màn hình React SPA (`clientapp/src/`)** | **11 Page `.jsx` + 1 Drawer (9 tab) + 79 Catalog views** | • **11 Page `.jsx`**: `DashboardPage`, `CrdMembersPage`, `CrdCardsPage`, `PointTransactionsPage`, `MemberChangeInfoPage`, `PromotionsVouchersPage`, `ReportsHubPage`, `QuickLoyaltyPage`, `SystemPortalPage`, `GenericModulePage`, `LoginPage`.<br>• **1 Slide-over Drawer**: `MemberDetailDrawer.jsx` (9 tab: Hồ sơ, Thẻ, Lịch sử hạng, Sổ cái điểm, RO, Voucher, Khuyến mãi, Đổi thông tin, Yêu cầu đăng ký).<br>• **79 cấu hình danh mục** trong `clientapp/src/data/catalogRegistry.js` render chung qua `GenericModulePage.jsx`. |
| **Nợ kỹ thuật & Vi phạm Pure React SPA (`GEMINI.md`)** | **89 `.cshtml` + 4 `.html` + QuestPDF + Secret cũ** | • **89 Razor Views** (`Views/**/*.cshtml`) gồm MVC legacy `Home/*`, `Member/*`, `Reward/*` và 84 view tương ứng controller.<br>• **4 file HTML** trong `wwwroot/`: `wwwroot/index.html` (SPA shell hợp lệ) và **3 file HTML UI tĩnh vi phạm** (`wwwroot/screens/index.html`, `wwwroot/screens/about.html`, `wwwroot/screens/contact.html`) được trỏ trực tiếp từ `SystemPortalPage.jsx`.<br>• `MiniLoyalty.csproj` & `LoyaltyExportService.cs` dùng **`QuestPDF` (`2024.12.3`)** (native SkiaSharp tốn RAM trên Render Free 512MB) thay vì `PdfSharpCore`.<br>• `App.jsx:191` còn chú thích nền tảng cũ; `SysUserPortController.cs:300-301` & `LoginPage.jsx:15,94` còn hardcode mật khẩu mẫu mang thương hiệu cũ; `PARITY_PROGRESS.md` bị lệch nặng (`6/355 (1.69%)` vs 79 port controllers đã viết). |

### 1.2. Thẻ điểm Độ trưởng thành Nghiệp vụ (`Business Maturity Score: 3.6 / 10`)

| Trụ cột nghiệp vụ – kỹ thuật | Điểm (/10) | Bằng chứng xác thực trực tiếp trong code |
|---|---:|---|
| 1. Mô hình dữ liệu & Tính thống nhất Sổ cái | **4.5** | Tồn tại 2 mô hình song song (`Member/PointTransaction` vs `Crd_Member/Crd_CardTransaction`) không đồng bộ; lẫn 18 bảng HRM; `Crd_CardTransaction` thiếu `IdempotencyKey` và `ReversalOfAutoId`. |
| 2. Luồng nghiệp vụ cốt lõi (Onboarding, Tier, RO, Voucher) | **5.0** | Có `CrdDealSerRO.Calc/Add`, `CrdMember` duyệt 2 cấp `APPROVE1 → APPROVE2 → FINISH`, đặc cách ĐL. Nhưng **100% là luồng một chiều**: không Hủy/Hoàn RO, `Req_MemberRegister.Finish` không sinh `Crd_Member`, `Crd_Member.Finish` không sinh `Crd_MemberVoucher`. |
| 3. Động cơ tự động hóa & Scheduler nền | **1.0** | **0 `IHostedService`**. Mất hẳn động cơ **FIFO Point Expiry** (`Transaction.PointExpiry.cs`) và động cơ **Bù trừ Công nợ kỳ** (`Rpt_PeriodSummary_Perform`). `CrdCardRank` thiếu job xét giữ/hạ hạng tự động; `Voucher` thiếu job khóa hết hạn. |
| 4. Phân quyền RBAC, Cách ly Đại lý & An toàn API | **1.0** | `ApiV1Controller.Login` phát hành cookie `loyalty_session` nhưng **không có middleware đọc hoặc kiểm tra cookie**; `Sys_Access` hoàn toàn bị bỏ qua; mọi endpoint nhận `req.WAUserCode` từ client JSON; `CrdMemberChangeInfo` hardcode `FlagApproveAF="1"` và bỏ check quyền ĐL duyệt. |
| 5. Kiểm soát Ngoại lệ, Hủy/Hoàn trả & SLA | **2.0** | `Crd_CardTransaction.Create` cho cộng/trừ điểm tùy ý không cần Checker 4 mắt; không có cơ chế xử lý ví âm (`PointDebt`); không có SLA giờ xử lý hay tự động leo thang cho bất kỳ hàng đợi duyệt nào; không có chống gian lận/tách RO. |
| 6. Chất lượng Hệ thống Master Data UI | **2.5** | **75/79 module** trong `catalogRegistry.js` dính nhầm field DTO (`*SearchReq`, `*SaveReq`) làm form Thêm/Sửa hỏng; **22 thiếu Create, 22 thiếu Update, 41 thiếu Delete**; cắt cứng 8 cột & 15 dòng/trang không có selector `15/25/50`; lẫn 18 bảng HRM. |
| 7. Hệ thống Báo cáo Quản trị & Phân tích BI | **3.5** | `RptMasterDataPortController.Perform` đã port hàm tính tổng hợp nhưng phải chạy thủ công; **100% số liệu đối soát `Rpt_PeriodSummary*` là dữ liệu seed tĩnh**; `ReportsHubPage.jsx` chỉ hiển thị bảng thô tối đa 100 dòng × 14 cột, thiếu KPI tài chính, biểu đồ & drill-down. |
| 8. Chuẩn kiến trúc React SPA, Export & Cloud Runtime | **4.5** | Còn **89 `.cshtml`**, **3 `.html` tĩnh**, chuỗi mật khẩu/thương hiệu cũ; `MemberChangeInfoPage` & `CrdCardsPage` vẫn gắn nút tải CSV thay vì `.xlsx`/`.pdf` thật; `QuestPDF` & `Dockerfile` chưa tối ưu heap `0x10000000` + `TieredPGO=0` cho 512MB RAM. |

### 1.3. Chẩn đoán 7 Tử huyệt Kiến trúc & Nghiệp vụ

1. **Kiến trúc "Split-Brain" hai hệ CSDL không liên thông**: Các endpoint tích hợp ngoài trong `Program.cs` (`/api/earn`, `/api/ext/auto-earn`, `/api/import/members`) và `QuickLoyaltyPage.jsx` ghi vào `Member`/`PointTransaction` với công thức cứng `1đ/1.000đ`, **hoàn toàn cô lập** với sổ cái Enterprise `Crd_Member`, `Crd_Card`, `Crd_CardTransaction` và bảng chính sách `Mst_PolicyMoneyToPointService`. Điểm tích qua API DMS ngoài không bao giờ cộng vào điểm xét hạng thẻ `Crd_CardRank` hay xuất hiện trong báo cáo đối soát ĐL.
2. **Sổ cái "không có đáy" — Thiếu FIFO Point Expiry & Engine Bù trừ Kỳ**: Giao dịch có gắn ngày hết hạn `PointExpiryDTime`, `CrdCardTransactionInCreasePortController` cũng viết sẵn query đọc `RptPE_CrdTransationDeCreaseInst`, nhưng **toàn bộ logic phân bổ FIFO và sinh giao dịch `-POINTEXPIRY` đã bị bỏ sót khi port**. Tương tự, **6 bảng đối soát `Rpt_PeriodSummary*` hoàn toàn chết số liệu** — chỉ đọc các dòng mẫu tạo sẵn trong `Seeder.cs`.
3. **Bảo mật "Cửa mở sẵn" (`Zero Authorization Enforcement`)**: Không đăng ký `UseAuthentication`/`UseAuthorization`, không có `[Authorize]`, `Sys_Access` chỉ để hiển thị. Một cố vấn dịch vụ tại Đại lý A có thể POST trực tiếp vào `/api/crd-member/approve2`, `/api/crd-deal-ser-ro/add`, hoặc duyệt `/api/crd-member-change-info/approve` cho hội viên của Đại lý B bằng cách tự truyền `WAUserCode = "admin@htv.vn"` trong body JSON.
4. **Quyết toán RO một chiều — Thiếu Hủy (Void), Hoàn tác (Reversal) & Chống trùng (`Idempotency-Key`)**: `CrdDealSerROPortController.Add` đưa thẳng RO vào `DealSerROStatus = "FINISH"` và cộng/trừ ví, trừ Voucher, trừ Khuyến mãi ngay lập tức. Khi xảy ra sai sót nghiệp vụ hoặc hủy hóa đơn sau thanh toán, không có bất kỳ luồng nào để hoàn điểm tiêu dùng, thu hồi điểm tích (và xử lý nợ điểm nếu khách đã tiêu trước đó), hay mở lại Voucher. Nhấn đúp khi mạng lag tạo trùng RO và cộng/trừ điểm hai lần.
5. **Chuyển trạng thái rỗng (`Half-Baked State Transitions`)**:
   * `ReqMemberRegisterPortController.Finish` chỉ đổi cột trạng thái sang `"FINISH"`, **không tạo hồ sơ `Crd_Member` và thẻ `Crd_Card`**.
   * `CrdMemberPortController.Finish` khi có `PointVoucherNewCar` chỉ cộng số vào `member.PointVoucher` và `Crd_CardTransaction`, **không phát hành thẻ/mã `Crd_MemberVoucher`**.
   * `CrdDealSerRO.Add` khi tự động nâng hạng `CardTypeInit → CardTypeUse` **không tạo `Crd_CardRank`, `Crd_CardBefore`, `Crd_CardAfter`** và không reset mốc `EffDateStart / EffDateEnd` chu kỳ mới.
   * `CrdCardPortController.SyncCarSV` chỉ bật cờ `FlagIsSyncDMS = "1"` dạng giả lập chứ chưa gọi DMS qua Outbox.
6. **Xét hạng thẻ lệch nguồn dữ liệu & thiếu tự động hóa**: `CrdCardRankPortController.EvaluateCardRank` chấm điểm theo `cm.PointCardRank`/`cm.QtyVisitAvail` (`Crd_Member`), nhưng hàm xuất danh sách `ComputeCalcRankListAsync` lại lấy từ `cc.PointCardRank`/`cc.QtyVisitAvail` (`Crd_Card`). Thiếu hẳn Batch Job xét giữ/hạ hạng cuối kỳ thẻ (`RankKeepDownAuto`).
7. **Hệ thống Master UI 79 module bị hỏng form & vi phạm `GEMINI.md`**: **75/79 module** đưa nhầm trường `*Req` DTO vào cấu hình UI (`catalogRegistry.js`), **18 module HRM thừa** làm nhiễu điều hướng, thiếu chọn phân trang `15/25/50`, thiếu nút `Xuất Excel (.xlsx)` / `In PDF` thật trên một số trang con (`MemberChangeInfoPage`, `CrdCardsPage`), và còn tồn dư **89 `.cshtml` + 3 `.html` tĩnh**.

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (TO-BE)

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể End-to-End

```mermaid
flowchart TD
    %% 1. Onboarding & KYC
    A["Khach hang mua xe / Bao duong DMS"] --> B{"Kenh dang ky"}
    B -- "App HyundaiMe" --> C["Req_MemberRegister (PENDING - SLA 24h)"]
    C --> D["Dai ly doi soat VIN & CCCD"]
    B -- "Tai Dai ly 3S" --> E["Crd_Member (DRAFT -> PENDING)"]
    D -- "FINISH (Atomic Create)" --> E

    %% 2. Phe duyet 2 cap & Phat hanh
    E --> F{"Duyet Cap 1: Truong DV Dai ly"}
    F -- "REJECT + ReasonCode" --> F1["Tra ve DRAFT (SLA chinh sua 48h)"]
    F -- "APPROVE1" --> G{"Duyet Cap 2: HTV CSKH"}
    G -- "REJECT + ReasonCode" --> F1
    G -- "APPROVE2 -> FINISH" --> H["Tao Crd_Member + Crd_Card + Voucher Xe moi"]

    %% 3. Quyet toan RO & Khuyen mai
    H --> I["Khach vao xuong: Nhan dien VIN / SĐT / The"]
    I --> J["Check Quyen Map_QueryDealer + Blacklist / Velocity Fraud"]
    J --> K["RO Calc: Tach ExpenseType + Voucher + Prm + Diem su dung"]
    K --> L{"Vuot nguong Giam gia / Diem cao?"}
    L -- "Co" --> L1["Cho Giam doc Dai ly duyet (PENDING_APPROVAL)"]
    L -- "Khong" --> M["RO SETTLED (Idempotency-Key + Lock Dong thoi)"]
    L1 -- "Approve" --> M

    %% 4. So cai & Ngoai le
    M --> N["Ghi So cai Crd_CardTransaction (CONSUMPTION / DISCOUNTRO / POINTUSE / SERVICETURN)"]
    M --> O{"Phat sinh Huy RO / Tra hang?"}
    O -- "Co (Maker -> Checker 4 mat)" --> P["RO_VOIDED: But toan dao (REVERSAL) + Nha Voucher + Xu ly Am vi"]
    M --> Q{"Du diem Nang hang Inline?"}
    Q -- "Co" --> R["Ghi Crd_CardRank + CardBefore/After + Reset Ky 12 thang"]

    %% 5. Batch Jobs & Doi soat cuoi ky
    N --> S["Daily Jobs: Sinh nhat, Het han Voucher, DMS Outbox Retry"]
    N --> T["Ngay 01 hang thang: FIFO Point Expiry (RptPE_CrdMember_Perform)"]
    R --> U["Ngay 01 hang thang: Batch Xet Giu/Ha hang (Keep / Down Rank)"]
    T --> V["Ngay 02 hang thang: Doi soat Bu tru Cheo Dai ly (Rpt_PeriodSummary_Perform)"]
    V --> W["Ky Doi soat: GENERATED -> CONFIRMED / DISPUTED -> LOCKED -> SETTLED_PAID"]
```

### 2.2. Máy trạng thái & Quy trình Tác nghiệp Chi tiết

#### A. Luồng 1 — Onboarding & Phê duyệt Hội viên (`Req_MemberRegister` + `Crd_Member`)

| Thực thể / Bước | Trạng thái chuyển đổi | Điều kiện chặn (`Transition Guards`) | Xử lý Hậu điều kiện & Ngoại lệ |
|---|---|---|---|
| **1. Tiếp nhận từ App (`Req_MemberRegister`)** | `PENDING` $\rightarrow$ `VERIFYING` $\rightarrow$ `FINISH` / `REJECTED` | • Check trùng `PhoneNo`, `VIN`, `GovIDNo` với `Crd_Member` đang Active.<br>• Nếu ĐL khác đang quản lý `VIN` này: kích hoạt luồng chuyển nhượng xe (xác minh hợp đồng mua bán/công chứng). | Khi `FINISH`: **bắt buộc giao dịch nguyên tử** sinh `Crd_Member` (đủ 89 cột, trạng thái `APPROVE1`), sinh `Crd_Card` khởi tạo, ghi `Req_MemberRegister.MemberNo` liên kết và phát ZNS cho khách. |
| **2. Hồ sơ Đại lý (`Crd_Member`)** | `DRAFT` $\rightarrow$ `PENDING` $\rightarrow$ `APPROVE1` $\rightarrow$ `APPROVE2` $\rightarrow$ `FINISH` | • **Cấm tự duyệt (`Maker != Checker`)**: người tạo không được bấm `Approve1`.<br>• `Approve1` chỉ user thuộc đúng `DLCodeRegis` mới có quyền.<br>• `Approve2`/`Finish` bắt buộc role `HTV_CSKH_APPROVER` hoặc `HTV_LOYALTY_MGR`. | Khi `FINISH`: đặt `MemberStatus = APPROVE`, nếu có `PointVoucherNewCar > 0` **bắt buộc tạo bản ghi `Crd_MemberVoucher`** (`AVAILABLE`) tương ứng kèm lịch sử điểm. |
| **3. Từ chối, Tạm khóa & Hủy** | `PENDING/APPROVE1` $\rightarrow$ `REJECTED` $\rightarrow$ `DRAFT`<br>`APPROVE` $\rightarrow$ `SUSPENDED` / `CANCEL` | • Từ chối/Tạm khóa/Hủy bắt buộc chọn `Mst_ReasonCode`.<br>• Hủy hội viên (`CANCEL`) chỉ thực hiện sau khi kiểm tra không còn RO đang treo `PENDING_APPROVAL`/`PENDING_VOID`. | Khi `CANCEL`: chuyển toàn bộ điểm còn dư sang giao dịch `POINTCANCEL` (`-PointEnd`), khóa mọi Voucher `AVAILABLE` thành `REVOKED`, lập lịch ẩn danh PII theo chuẩn bảo vệ dữ liệu. |
| **4. Đổi thông tin (`Crd_MemberChangeInfo`)** | `PENDING` $\rightarrow$ `APPROVE` / `REJECTED` | • Khôi phục **CheckApproveRight**: đổi thông tin thông thường (Địa chỉ, Biển số) cho phép `DEALER_DIRECTOR` của `ApproveDLCode` duyệt; đổi thông tin định danh rủi ro cao (**SĐT, CCCD, Số VIN, Chủ sở hữu**) bắt buộc **HTV CSKH duyệt** và kiểm tra OTP xác thực từ khách. | Xóa bỏ hoàn toàn logic ép cứng `FlagApproveAF = "1"`. Nếu thay đổi `DateOfBirth` sau khi đã nhận quà sinh nhật năm nay $\rightarrow$ gắn cờ chặn nhận thưởng sinh nhật lần 2 trong cùng năm dương lịch. |

#### B. Luồng 2 — Thẻ, Xét hạng Định kỳ & Đặc cách Chéo Đại lý (`Crd_Card` & `Crd_CardRank`)
* **Thứ tự hạng thẻ chuẩn hóa**: `I` (Inactive) $\rightarrow$ `N` (New) $\rightarrow$ `S` (Silver) $\rightarrow$ `G` (Gold) $\rightarrow$ `P` (Platinum).
* **Đồng bộ nguồn xét hạng duy nhất**: Mọi thuật toán `EvaluateCardRank` đều đọc từ kỳ thẻ hiện hành trên `Crd_Card` (`PointCardRank`, `QtyVisitAvail`, `EffDateStart`, `EffDateEnd`), đồng bộ hai chiều nguyên tử về `Crd_Member` mỗi lần RO `SETTLED`.
* **Quy trình Nâng hạng Inline tại RO (`Crd_DealSerRO`)**:
  1. Kiểm tra `PointCardRank_Sau_RO` và `QtyVisitAvail_Sau_RO` so với `Mst_RankPolicy` (`PointUpBegin`, `QtyVisitUpBegin`).
  2. Nếu đủ điều kiện nâng hạng (ví dụ `S → G`):
     * Ghi nhận bản ghi `Crd_CardBefore` (ảnh chụp kỳ thẻ cũ `S`, `EffDateStart/End` cũ).
     * Đóng kỳ thẻ cũ (`CardStatus = CLOSED_UP`), phát hành kỳ thẻ mới hoặc cập nhật `Crd_Card` với `CardTypeUse = G`, `CardSourceCode = UP`, `EffDateStart = Ngày RO`, `EffDateEnd = +QtyMonth tháng`, **reset `PointCardRank = 0`, `QtyVisitAvail = 0`**, ghi `Crd_CardAfter` và `Crd_CardRank (APPROVED_AUTO)`.
     * Đẩy bản tin sang `Sys_IntegrationOutbox` đồng bộ về DMS (thay thế `SyncCarSV` stub).
* **Quy trình Đặc cách Chéo Đại lý (`FlagExceptionally`)**:
  `NONE` $\xrightarrow{\text{RequestException (ĐL đề xuất)}}$ `PENDING_EXCEPTION` (kèm `DLCodeExceptionally`, công văn/lý do, ngày hết hạn) $\xrightarrow{\text{HTV Loyalty Mgr duyệt}}$ `APPROVED_EXCEPTION` $\rightarrow$ tự động áp tỷ lệ tích/chiết khấu của hạng đặc cách và tạo chênh lệch `AmountChTotalDiffer` hạch toán vào quỹ bù trừ `CCol/DCol/ECol` hàng tháng.

#### C. Luồng 3 — Quyết toán Lệnh Sửa chữa RO Đa dòng (`Crd_DealSerRO`)
* **Trạng thái RO**: `DRAFT` $\xrightarrow{\text{Calc}}$ `QUOTED` $\xrightarrow{\text{Add + Idempotency-Key}}$ [`PENDING_APPROVAL`] $\rightarrow$ `SETTLED` $\xrightarrow{\text{Void Maker-Checker}}$ `VOIDED` / `PARTIAL_REVERSED`.
* **Các bước xử lý bắt buộc**:
  1. **Nhận diện & Ủy quyền chéo đại lý**: Nếu `DLCode != member.DLCodeRegis` và chưa tồn tại bản ghi `Map_QueryDealer_Member` đang hiệu lực $\rightarrow$ yêu cầu bấm "Tra cứu chéo hội viên" khớp 4 số cuối/full `PhoneNo` hoặc OTP.
  2. **Kiểm tra Gian lận (Anti-Fraud Check)**: Đối chiếu `Mst_BlacklistFraudRule` (chặn nếu `VIN/SĐT` nằm trong Blacklist; chuyển sang `PENDING_APPROVAL` nếu cùng VIN phát sinh $\ge 2$ RO trong 4 giờ hoặc SĐT trùng nhân viên xưởng).
  3. **Tính toán Đa dòng theo `Mst_PolicyExpenseType`**:
     * `ROREPAIR` / `ROPACKAGE`: cho phép Chiết khấu hạng (`FlagDiscount=1`), Tích điểm (`FlagPoint=1`) theo tỷ lệ `Mst_PolicyMoneyToPointService` theo cặp `(DLCode, ModelCode, CardType, ExpenseType)`, và Tiêu điểm (`FlagPointUse=1`).
     * `WARRANTY`: `FlagPoint=0, FlagDiscount=0, FlagPointUse=0`.
     * `INSURANCE`: chỉ tính trên phần khách hàng đồng chi trả (không tính trên phần bảo hiểm chi trả trực tiếp, trừ khi chính sách hãng có quy định riêng).
  4. **Áp dụng Khuyến mãi & E-Voucher**: Kiểm tra `StackingGroup`, sàn thanh toán tối thiểu, giữ khóa mềm `LOCKED_IN_RO` 15 phút trên `Crd_MemberVoucher` ngay khi `Calc`/`Confirm`.
  5. **Khóa giao dịch nguyên tử (`Add`)**:
     * Kiểm tra `Idempotency-Key` trong bảng/header: nếu trùng key đã `SETTLED`, trả về kết quả cũ (`200 OK`, `IsDuplicateReplay = true`), tuyệt đối **không ghi sổ cái lần 2**.
     * Dùng khóa mức dòng (Database Row Lock / `RowVersion`) trên `Crd_Member`, `Crd_Card`, `Crd_MemberVoucher`, `Mst_PromotionProgram`: trừ ngân sách khuyến mãi (`UsedBudgetAmount`), đổi Voucher thành `USED`, ghi các dòng `Crd_CardTransaction` (`CONSUMPTION`, `POINTUSE`, `PRPROGRAM`, `SERVICETURN`) và `Crd_MemberDiscountTransaction` (`DISCOUNTRO`).

#### D. Luồng 4 — Hủy RO / Điều chỉnh Sổ cái Đóng băng (Maker-Checker & Negative Point Debt)
* **Cấm tuyệt đối sửa/xóa bản ghi sổ cái đã chốt**. Mọi điều chỉnh dùng `Crd_AdjustmentRequest`:
  * **Maker** (CVDV hoặc Kế toán ĐL) chọn RO cần hủy hoặc tạo phiếu điều chỉnh điểm + chọn `ReasonCode` + đính kèm ảnh hóa đơn/biên bản hủy DMS.
  * **Checker** (`DEALER_DIRECTOR` với hủy trong ngày; `HTV_LOYALTY_MGR` hoặc `HTV_FINANCE_AUDITOR` với hủy qua ngày / qua kỳ đối soát / điều chỉnh điểm $\ge 1.000$ điểm) duyệt.
* **Hậu xử lý khi `VOIDED` được duyệt**:
  1. Tạo bút toán đảo âm cho `CONSUMPTION` (`-PointEarned`) và bút toán đảo dương cho `POINTUSE` (`+PointUsed`), gắn `ReversalOfAutoId` trỏ về bút toán gốc.
  2. Nếu điểm thu hồi khiến ví khả dụng `< 0` (`PointEnd < 0`): lưu phần chênh lệch âm vào `Crd_Member.PointDebtBalance`, bật cờ `IsFrozen = '1'` (cấm tiêu điểm/nâng hạng mới), tự động cấn trừ khi có điểm tích mới hoặc ghi nợ Đại lý cuối kỳ.
  3. Phục hồi trạng thái `Crd_MemberVoucher` từ `USED` về `AVAILABLE` (nếu còn hạn `ExpiredDate`), hoàn trả `UsedBudgetAmount` cho `Mst_PromotionProgram`.
  4. Nếu hủy RO thuộc tháng đã chốt sổ `Rpt_PeriodSummary (LOCKED)`: sinh bút toán điều chỉnh vào kỳ đối soát tháng hiện tại (`PriorPeriodAdjustment`) để không phá vỡ báo cáo tài chính kỳ cũ đã khóa.

#### E. Luồng 5 — Vòng đời Chương trình Khuyến mãi, E-Voucher & Quy đổi Xe mới
* **Kiểm soát Ngân sách (`Budget Cap`)**: `Mst_PromotionProgram` chặn cứng phát sinh nếu `UsedBudgetAmount + CurrentCost > MaxBudgetAmount` hoặc `UsedQuota >= MaxTotalRedeem`.
* **Xác thực Xe mới & Giới thiệu (`Prm_VoucherNewCar`, `Prm_CarNew`, `Prm_CarRecommend`)**: Trước khi chốt thưởng giới thiệu hoặc tặng voucher xe mới, `DmsOutbox` xác thực đối chiếu 3 yếu tố từ DMS: `(1) VIN thực tế đã xuất hóa đơn bán lẻ trong vòng N ngày`, `(2) Người giới thiệu != Người đứng tên hóa đơn/CCCD`, `(3) Xe chưa từng được gán mã giới thiệu trước đó`. Tự động gắn cờ kiểm tra thuế TNCN 10% nếu tổng giá trị thưởng/lần vượt 10 triệu đồng.

#### F. Luồng 6 — Động cơ Phân bổ Tiêu điểm FIFO & Hết hạn Điểm (`RptPE_CrdMember_Perform`)
* Khôi phục chuẩn từ `Transaction.PointExpiry.cs` (hệ thống nguồn):
  1. Gom mọi giao dịch tăng điểm có `PointExpiryDTime` vào `RptPE_CrdTransationInCrease` (đặt `PointExpiryDTimeSync`); gom mọi giao dịch giảm điểm (trừ `POINTEXPIRY/POINTCANCEL`) vào `RptPE_CrdTransationDeCrease`.
  2. Với từng hội viên có giao dịch giảm chưa phân bổ hết: sắp xếp các lô điểm tăng còn dư (`PointInit - PointUsed > 0`) theo thứ tự **`PointExpiryDTime ASC, CreateDTimeUTC ASC, RefNo ASC`**. Trừ dần theo nguyên tắc **FIFO** và lưu bảng liên kết chi tiết `RptPE_CrdTransationDeCreaseInst (RefNoIC, RefNoDC, PointDeCrease)`.
  3. Quét các lô quá hạn (`PointExpiryDTime <= Cuối kỳ` và `PointInit - PointUsed > 0`): chuyển sang `RptPE_CrdTransationInCreaseHist`, tổng hợp vào `RptPE_CrdMemberPointExpiryDealer` & `RptPE_CrdMemberPointExpiryMember`, đồng thời sinh giao dịch `Crd_CardTransaction` loại `POINTEXPIRY` giá trị `-PointExpiry` trừ vào số dư ví thật của hội viên.

#### G. Luồng 7 — Đối soát Bù trừ Công nợ Chéo Đại lý (`Rpt_PeriodSummary_Perform`)
* **Công thức toán học chuẩn hóa từng Đại lý $i$ trong kỳ**:
  * $A_{Col}$: Tổng giá trị điểm hội viên tích được tại ĐL $i$ (`CONSUMPTION, SALES, BIRTHDAY, INTRODUCTION, AmountChTotal > 0`).
  * $B_{Col}$: Tổng giá trị điểm hội viên đã tiêu tại ĐL $i$ (`POINTUSE`, quy đổi số dương).
  * $C_{Col}$: Giá trị điểm chênh lệch ĐL $i$ phải nộp quỹ chung cho hội viên do ĐL $i$ đặc cách nhưng phục vụ tại ĐL khác (`DLCodeExceptionally = i AND DLCode != i`).
  * $D_{Col}$: Giá trị điểm chênh lệch ĐL $i$ được hoàn lại từ quỹ chung khi phục vụ hội viên đặc cách bởi **ĐL khác** (`DLCode = i AND DLCodeExceptionally != i, FlagRoot = 0`).
  * $E_{Col}$: Giá trị điểm chênh lệch ĐL $i$ được **HTV** tài trợ khi phục vụ hội viên đặc cách bởi HTV (`FlagRoot = 1`).
  * $K_{1Col}, K_{2Col}$: Quỹ chuyển đi / nhận về bán hạng giữa các đại lý.
  * $H_{Col}, L_{Col}, I_{Col}, J_{Col}, K_{Col}$: Điểm hủy thẻ trong kỳ ($H_{Col}$), Điểm hết hạn tự nhiên ($L_{Col}$), Lũy kế điểm hết hạn/hủy toàn kỳ ($I_{Col}$), Lũy kế năm tài chính ($J_{Col}$, reset tháng 1), Điểm tiêu dùng gắn với hội viên hủy ($K_{Col}$).
  * **Nghĩa vụ thanh toán ròng**:
    $$\text{Net}_i = A_{Col} - B_{Col} + C_{Col} - D_{Col} + E_{Col}$$
    $$F_{Col,i} = \max(0, \text{Net}_i) \text{ (ĐL phải nộp)} \qquad;\qquad G_{Col,i} = \min(0, \text{Net}_i) \text{ (ĐL được nhận)}$$
* **Vòng đời Kỳ đối soát (`Rpt_ClearingStatement`)**: `OPEN` $\rightarrow$ `GENERATED` (Job ngày 02) $\rightarrow$ `CONFIRMED` / `DISPUTED` (Kế toán ĐL rà soát SLA 5 ngày) $\rightarrow$ `LOCKED` (Kế toán HTV khóa sổ kỳ) $\rightarrow$ `SETTLED_PAID` (đã bù trừ công nợ / xuất chứng từ).

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC

### 3.1. Tiêu chuẩn kỹ thuật bắt buộc cho 100% Màn hình Master Data
* Loại bỏ hoàn toàn `GenericModulePage.jsx` hiện tại (đang cắt `.slice(0, 8)` cột và cố định 15 dòng/trang) bằng **`<EnterpriseMasterPage />`**:
  1. **Tách `FieldSchema` khỏi DTO `*Req`**: Mọi trường `*SearchReq`, `*SaveReq` trong 75/79 module `catalogRegistry.js` phải được làm sạch và thay bằng tên cột nghiệp vụ thật, nhãn tiếng Việt có dấu, validate client + server.
  2. **Hiển thị đủ cột 1:1**: Toàn bộ cột nghiệp vụ hiển thị gọn qua **nhóm cột / bật tắt cột (Column Chooser)**, không ẩn bớt cột nghiệp vụ chính.
  3. **Phân trang chuẩn bắt buộc**: Thanh phân trang chân bảng có chọn **`15 / 25 / 50`** dòng/trang, hiển thị `Trang X / Y · Tổng N bản ghi`.
  4. **Toolbar Export sống**: Nút **`Xuất Excel (.xlsx)`** (`ClosedXML`) và **`In / Tải PDF`** (`PdfSharpCore`) hiển thị **ngay trên thanh công cụ đầu Trang chủ** và trên thanh công cụ của từng màn hình Master.
  5. **Loại bỏ 18 module HRM rác khỏi Sidebar Loyalty**: Cô lập/gỡ bỏ 18 bảng nhân sự không liên quan đến Loyalty (`mst-department`, `mst-discipline`, `mst-ethnic-category`, `mst-family-status`, `mst-gender`, `mst-grade`, `mst-leave-day`, `mst-leave-type`, `mst-major-group`, `mst-major`, `mst-org`, `mst-personal-background`, `mst-position`, `mst-qualification-form`, `mst-qualification`, `mst-religion-category`, `mst-resign-reason`, `mst-skill-group`).

### 3.2. Nhóm A — Nâng cấp các Màn hình Master Hiện có (Đầy đủ Cột, FK, CRUD)

| STT | Màn hình & Bảng DB | Lỗi AS-IS cần khắc phục | Danh sách Cột Nghiệp vụ 1:1 & Khóa ngoại (FK) bắt buộc |
|---:|---|---|---|
| 1 | **Hồ sơ Hội viên** (`Crd_Member`) | Drawer 9 tab tốt nhưng bảng thiếu chọn `15/25/50`, thiếu cột `PointDebtBalance`, `SLADueDTimeUTC`, `ConsentStatus` | Đủ 89 cột chia 5 nhóm + cột mở rộng: `MemberNo` (PK), `MemberName`, `PhoneNo`, `Email`, `DateOfBirth`, `GenderCode` (`Mst_Gender`), `GovIDType` (`Mst_GovIDType`), `GovIDNo`, `ProvinceCode`/`DistrictCode`/`WardCode`, `VIN`, `CarNo`, `ModelCode` (`Mst_CarModel`), `PurchaseType` (`Mst_PurchaseType`), `DLCodeRegis` (`Mst_DealerCP`), `CardTypeInit`/`CardTypeUse` (`Mst_CardType`), `PointEnd`, `AmountEnd`, `PointCardRank`, `QtyVisitAvail`, `PointDebtBalance`, `FlagExceptionally`, `DLCodeExceptionally`, `MemberStatus`, `RegisStatus`, `SLADueDTimeUTC`. Full CRUD + Phê duyệt + XLSX/PDF. |
| 2 | **Thẻ & Xét hạng** (`Crd_Card`, `Crd_CardRank`) | Nút export tải CSV thay vì XLSX/PDF; thiếu view đối chiếu `CardBefore ↔ CardAfter` | `CardNo` (PK), `MemberNo` (FK `Crd_Member`), `CardTypeInit`, `CardTypeUse` (FK `Mst_CardType`), `CardSourceCode`, `CardStatus`, `EffDateStart`, `EffDateEnd`, `PointCardRank`, `QtyVisitAvail`, `FlagExceptionally`, `DLCodeExceptionally`, `FlagIsSyncDMS`, `ApproveDTimeUTC`. Modal xem diff `Crd_CardBefore` $\leftrightarrow$ `Crd_CardAfter`. |
| 3 | **Hạng Thẻ** (`Mst_CardType`) | `catalogRegistry` dính `MstCardTypeSearchReq` | `CardType` (PK), `CardTypeName`, `NetworkID`, `RateDiscountService`, `RateDiscountSparePart`, `ValPriority`, `MaxPointUsePerRO`, `FlagActive`, `Remark`. Full CRUD + XLSX/PDF. |
| 4 | **Chính sách Xếp hạng** (`Mst_RankPolicy`) | Dính DTO `*Req`, thiếu mô phỏng ngưỡng trên UI React | `CardType` (FK `Mst_CardType`), `RankPolicyCode`, `Value`, `PointUpBegin`, `PointUpEnd`, `QtyVisitUpBegin`, `QtyVisitUpEnd`, `PointKeepBegin`, `PointKeepEnd`, `QtyVisitKeepBegin`, `QtyVisitKeepEnd`, `QtyMonth`, `FlagActive`, `Remark`. Tự tính `End = Next.Begin - 1` + Mô phỏng thử hạng thẻ. |
| 5 | **Chính sách Quy đổi Tiền → Điểm** (`Mst_PolicyMoneyToPointService`) | Dính DTO `*Req`, thiếu chọn ĐL/Model xe qua Dropdown FK | `PolicyCode` (PK), `PolicyName`, `DLCode` (FK `Mst_DealerCP`), `ModelCode` (FK `Mst_CarModel`), `CardType` (FK), `ExpenseType` (FK `Mst_ExpenseType`), `ParamMoney`, `ParamPoint`, `EffDateStart`, `EffDateEnd`, `FlagActive`. |
| 6 | **Loại chi phí & Chính sách Chi phí RO** (`Mst_ExpenseType`, `Mst_PolicyExpenseType`) | Thiếu Delete mềm và tách tab rõ ràng | `ExpenseType` (PK), `ExpenseTypeName`, `CardType` (FK), `FlagPoint`, `FlagDiscount`, `FlagPointUse`, `Multiplier`, `FlagActive`, `Remark`. |
| 7 | **Chính sách Sinh nhật** (`Mst_BirthPolicy`, `Mst_BirthPolicyDtl`) | Dính DTO `*Req`, thiếu liên kết Template Voucher | `BirthPolicyCode` (PK), `BirthPolicyName`, `CardType` (FK), `PointBirth`, `VoucherTemplateCode` (FK mới), `QtyDateBefore`, `QtyDateAfter`, `MinRoRequiredLast12M`, `FlagActive`. |
| 8 | **Chương trình Khuyến mãi** (`Mst_PromotionProgram`, `Dtl`) | Thiếu trần ngân sách, quota, cộng dồn và công văn NĐ 81/128 | `PrProgramCode` (PK), `PrProgramName`, `ParamPrType` (FK `Mst_ParamPromotionType`), `EffDateStart`, `EffDateEnd`, `MaxBudgetAmount`, `UsedBudgetAmount`, `MaxTotalRedeem`, `MaxPerMember`, `StackingGroup`, `SctNotificationNo`, `ApprovalStatus`, `FlagActive`. |
| 9 | **Đại lý 3S & Cây tổ chức** (`Mst_DealerCP`, `Mst_NNT`, `Mst_Area`) | Thiếu cây 6 tầng BU và thông số ngân hàng đối soát | Đủ 53 cột `Mst_NNT` + `DLCPCode` (PK), `DLCPName`, `MST` (FK `Mst_NNT`), `MSTParent`, `MSTBUCode`, `MSTLevel`, `FlagRoot`, `DealerType`, `AreaCode` (FK `Mst_Area`), `ProvinceCode`, `AccNo`, `AccHolder`, `BankName`, `RegisterStatus`, `FlagActive`. |
| 10 | **Nhật ký Truy vấn Chéo ĐL** (`Map_QueryDealer_Member`) | Chưa ghi rõ lý do & phương thức xác thực khi ĐL tra cứu | `DLCPCode` (PK, FK), `MemberNo` (PK, FK), `QueryDate`, `QueryReason`, `VerifiedMethod`, `ExpiredAccessDate`, `FlagActive`, `LogLUBy`. |
| 11 | **Khách hàng Hệ thống & Xe & Địa bàn** (`Mst_Customer`, `Mst_CarBrand`, `Mst_CarModel`, `Mst_Province`, `Mst_District`, `Mst_Ward`, `Mst_GovIDType`, `Mst_PurchaseType`) | Dính DTO `*Req`, một số bảng thiếu nút Sửa/Xóa | Full cột định danh chuẩn, chọn FK dạng Cascade (Tỉnh $\rightarrow$ Huyện $\rightarrow$ Xã; Hãng xe $\rightarrow$ Dòng xe), phân trang `15/25/50` + XLSX/PDF. |
| 12 | **Quản trị Hệ thống & Phân quyền** (`Sys_User`, `Sys_Group`, `Sys_Object`, `Sys_Access`, `Mst_ParamSys`) | Bị bỏ trống enforcement; mật khẩu mặc định cũ hardcode | Bảng người dùng `UserCode`, `UserName`, `MST` (FK `Mst_NNT`), `DLCPCode` (FK), `RoleType`, `FlagActive`, `LastLoginUTC` + Màn hình Ma trận Tích chọn `GroupCode × ObjectCode` + Đặt lại mật khẩu an toàn không hardcode. |

### 3.3. Nhóm B — 8 Màn hình Master Data Mới Bắt buộc Bổ sung (Đầy đủ Cột & FK)

| STT | Tên Màn hình & Bảng DB Mới | Toàn bộ Cột bắt buộc & Ràng buộc FK | Validation & Nghiệp vụ đặc thù |
|---:|---|---|---|
| 1 | **Chính sách Hết hạn Điểm** (`Mst_PointExpiryPolicy`) | `ExpiryPolicyCode` (PK), `NetworkID`, `DealPointType` (`CONSUMPTION / SALES / BIRTHDAY / INTRODUCTION / PRPROGRAM`), `CardType` (FK `Mst_CardType` hoặc `ALL`), `ExpiryMode` (`ROLLING_MONTHS / END_OF_NEXT_YEAR / FIXED_MONTH_DAY / NO_EXPIRY`), `ValidMonths` (int), `GraceDays` (int), `WarningDaysList` (`"30,7"`), `EffDateStart`, `EffDateEnd`, `FlagActive`, `LogLUDTimeUTC`, `LogLUBy`. | Thay thế hardcode `StdDateEndMonthOfNextYear`. Không cho phép 2 chính sách `ACTIVE` trùng `(DealPointType, CardType)` giao nhau về thời gian hiệu lực. |
| 2 | **Ma trận Quyền lợi Theo Hạng & Dòng xe** (`Mst_TierBenefitMatrix`) | `BenefitId` (PK), `CardType` (FK `Mst_CardType`), `BrandCode` (FK `Mst_CarBrand`), `ModelCode` (FK `Mst_CarModel` / `ALL`), `DiscountLaborPct` (decimal 5,2), `DiscountPartPct` (decimal 5,2), `FreeWashTurnsPerYear` (int), `PriorityBayFlag` (char 1), `FreeRescueKm` (int), `MaxRedeemPctPerRO` (decimal 5,2), `MinPaymentFloorVnd` (decimal 18,0), `EffDateStart`, `EffDateEnd`, `FlagActive`. | Kiểm soát trần tổng chiết khấu + voucher không vượt 50% theo luật khuyến mại (trừ trường hợp đặc thù được cấu hình cờ ngoại lệ). |
| 3 | **Mẫu & Chiến dịch E-Voucher** (`Mst_VoucherTemplate`) | `TemplateCode` (PK), `TemplateName`, `VoucherCategory` (`CASH_OFF / PERCENT_OFF / FREE_SERVICE / NEWCAR_BONUS`), `FaceValue` (decimal 18,0), `DiscountPct` (decimal 5,2), `MaxDiscountCap` (decimal 18,0), `MinROAmount` (decimal 18,0), `ApplicableExpenseTypesJson` (text), `ValidDaysAfterIssue` (int), `StackableWithTierDiscount` (char 1), `StackableWithOtherVoucher` (char 1), `TotalQuota` (int), `IssuedCount` (int), `FlagActive`. | Hỗ trợ sinh lô mã ngẫu nhiên bảo mật (`Batch Issue`) cho tập hội viên lọc theo RFM/Sinh nhật/Xe mới, ngăn tuyệt đối vượt `TotalQuota`. |
| 4 | **Hợp đồng Bù trừ Công nợ ĐL** (`Mst_DealerSettlementContract`) | `ContractCode` (PK), `DLCPCode` (FK `Mst_DealerCP`), `PointClearingUnitVnd` (decimal 18,2), `HtvCoFundPct` (decimal 5,2), `CrossDealerHandlingFeePct` (decimal 5,2), `ReconcileCutoffDay` (int `1..28`), `PaymentTermDays` (int), `BankAccNo`, `BankName`, `EffDateStart`, `EffDateEnd`, `FlagActive`. | Cung cấp tham số tính chính xác dòng tiền bù trừ `FCol / GCol` và phí xử lý chéo trạm cho từng Đại lý trong `Rpt_PeriodSummary_Perform`. |
| 5 | **Ma trận Phê duyệt & SLA** (`Mst_ApprovalWorkflowSLA`) | `RuleCode` (PK), `WorkflowType` (`MEMBER_REGIS / CHANGE_INFO / CARD_EXCEPTION / RO_HIGH_VALUE / POINT_ADJUST / RO_VOID`), `StepOrder` (int), `ApproverRoleCode` (FK `Sys_Group`), `MinThresholdAmount` (decimal 18,0), `SlaHours` (int), `EscalateToRoleCode` (FK `Sys_Group`), `ReminderBeforeMinutes` (int), `DisallowSelfApprove` (char 1), `FlagActive`. | Điều phối động số cấp duyệt (1 cấp hay 2–3 cấp theo ngưỡng giá trị) và kích hoạt job cảnh báo/leo thang quá hạn SLA. |
| 6 | **Danh mục Mã Lý do Chuẩn** (`Mst_ReasonCode`) | `ReasonCode` (PK), `ReasonCategory` (`REJECT_MEMBER / VOID_RO / ADJUST_POINT / EXCEPTION_RANK / CANCEL_CARD`), `ReasonName`, `RequireAttachment` (char 1), `RequireCheckerRole` (FK `Sys_Group`), `AffectDealerKPI` (char 1), `SortOrder` (int), `FlagActive`. | Buộc chọn mã lý do chuẩn trên mọi thao tác hủy/từ chối/điều chỉnh; cấm để trống nếu `RequireAttachment='1'`. |
| 7 | **Quy tắc Chống Gian lận & Blacklist** (`Mst_BlacklistFraudRule`) | `RuleId` (PK), `RuleCode`, `RuleType` (`BLACKLIST_ENTITY / VELOCITY_RO_DAY / MAX_POINT_DAY / SPLIT_BILL_WINDOW / STAFF_PHONE_MATCH`), `TargetKeyType` (`PHONE / VIN / CCCD / CARNO / STAFF`), `TargetKeyValue`, `ThresholdValue` (decimal 18,2), `WindowMinutes` (int), `ActionOnTrigger` (`BLOCK / PENDING_APPROVAL / ALERT_AUDIT`), `EffDateStart`, `EffDateEnd`, `FlagActive`. | Tự động đánh điểm rủi ro ngay trong bước `RO Calc` / `Member Onboarding` / `Point Adjust`. |
| 8 | **Mẫu Thông báo ZNS / SMS / Email** (`Mst_NotificationTemplate`) | `NotifyTemplateCode` (PK), `NotifyType` (FK `Mst_NotifyType`), `Channel` (`ZNS / SMS / EMAIL / INAPP`), `ExternalTemplateId`, `SubjectTemplate`, `BodyTemplate`, `RequireMarketingConsent` (char 1), `FlagActive`, `LogLUDTimeUTC`, `LogLUBy`. | Tích hợp biến dynamic `{{MemberName}}`, `{{PointDelta}}`, `{{ExpiryDate}}`; tôn trọng opt-in của `Crd_MemberConsent`. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, DOANH THU & PHÂN TÍCH BI

### 4.1. Định hướng Nâng cấp `ReportsHubPage 2.0`
* Xóa bỏ giới hạn thô (`rows.slice(0, 100)`, `cols.slice(0, 14)`) của `ReportsHubPage.jsx`.
* Thiết lập giao diện 3 tầng cho mọi báo cáo: **(1) Thanh KPI Cards**, **(2) Biểu đồ tương tác (Recharts / Chart)**, **(3) Bảng chi tiết phân trang `15 / 25 / 50`** có **Drill-down Drawer** truy tới từng giao dịch `DealSerRONo / CardTransaction` + Nút **`Xuất Excel (.xlsx)`** đa sheet & **`In / Tải PDF`** (`PdfSharpCore`).

### 4.2. Bộ 10 Báo cáo Quản trị, Tài chính & BI Toàn diện

| STT | Tên Báo cáo & Endpoint | KPI & Công thức Toán học Chính xác | Chiều cắt & Biểu đồ / Drill-down |
|---:|---|---|---|
| 1 | **Nghĩa vụ Nợ Điểm & Dự phòng Tài chính**<br>(`/api/bi/point-liability`) | • $\text{Gross Point Liability (VNĐ)} = \sum_{m} \max(0, \text{PointAvail}_m) \times \text{UnitPointValueVND}$<br>• $\text{Breakage Rate (\%)} = \frac{\sum \text{PointExpiry}_{12\text{M}} + \sum \text{PointCancel}_{12\text{M}}}{\sum \text{PointIssued}_{12\text{M}}} \times 100\%$<br>• $\text{Net Accounting Reserve (VNĐ)} = \text{Gross Liability} \times (1 - \text{Breakage Rate})$ | Cắt theo Hạng thẻ (`S/G/P`), Đại lý đăng ký (`DLCodeRegis`).<br>**Chart**: Stacked Column + Donut (`Khả dụng vs Chờ duyệt vs Nợ âm`).<br>**Drill-down**: Top 50 hội viên nắm giữ điểm lớn nhất. |
| 2 | **Tuổi thọ Điểm FIFO & Cảnh báo Cháy điểm**<br>(`/api/bi/fifo-point-aging`) | • $\text{Aging Bucket}_k = \sum_{tx \in k} (\text{PointInit}_{tx} - \text{PointUsed}_{tx})$ cho các giỏ $0\text{--}30\text{d}, 31\text{--}90\text{d}, 91\text{--}180\text{d}, >180\text{d}$<br>• $\text{Redemption Rate (\%)} = \frac{\sum \text{PointUse}_{\text{Period}}}{\sum \text{TotalPointEarned}_{\text{Period}}} \times 100\%$ | Cắt theo `DealPointType`, `DLCode`.<br>**Chart**: Waterfall biến động sổ cái (Đầu kỳ + Tích mới - Tiêu - Hết hạn - Hủy = Cuối kỳ).<br>**Drill-down**: Danh sách hội viên sắp cháy điểm T-30 ngày để xuất ZNS/telesale. |
| 3 | **Đối soát & Bù trừ Công nợ Chéo Đại lý**<br>(`/api/bi/period-clearing`) | • $\text{Net}_i = A_{Col,i} - B_{Col,i} + C_{Col,i} - D_{Col,i} + E_{Col,i}$<br>• $F_{Col,i} = \max(0, \text{Net}_i)$ (ĐL nộp quỹ); $G_{Col,i} = \min(0, \text{Net}_i)$ (ĐL nhận hoàn)<br>• $\text{ClearingFee}_i = (C_{Col,i} + D_{Col,i}) \times \text{HandlingFeePct}_i$ | Chạy trực tiếp từ Engine `Rpt_PeriodSummary_Perform` (không dùng seed tĩnh).<br>**Chart**: Diverging Bar (ĐL Nộp vs ĐL Nhận).<br>**Drill-down**: `Rpt_PeriodSummaryDtl` (theo ngày) $\rightarrow$ `Rpt_PeriodSummary_TransactionExceptionally` (từng RO đặc cách). |
| 4 | **Chiết khấu Thương mại & Đối chiếu Hóa đơn Thuế**<br>(`/api/bi/discount-tax-reconcile`) | • $\text{Effective Discount Rate (\%)} = \frac{\sum \text{TotalDiscountRO} + \sum \text{AmountPointUse} + \sum \text{VoucherVND}}{\sum \text{GrossROAmount}} \times 100\%$<br>• $\text{Tax Invoice Variance} = \text{LoyaltySettledDiscount} - \text{DMSInvoicedDiscount}$ | Cắt theo Đại lý, Loại chi phí (`ROREPAIR / ROPACKAGE`), Tháng.<br>**Chart**: Dual-Axis Line/Bar phát hiện ĐL có `Variance > 1.000đ`.<br>**Drill-down**: Chi tiết `Crd_MemberDiscountTransaction` theo `DealSerRONo`. |
| 5 | **Thâm nhập Loyalty tại Xưởng Dịch vụ**<br>(`/api/bi/workshop-penetration`) | • $\text{Penetration (\%)} = \frac{\text{QtyConsumption}}{\text{QtyServiceDMS}} \times 100\%$<br>• $\text{Missed Opportunity (VNĐ)} = (\text{QtyServiceDMS} - \text{QtyConsumption}) \times \text{AvgROValue} \times \text{EarnRate}$<br>• $\text{Ticket Uplift} = \overline{\text{RO}}_{\text{Loyalty}} - \overline{\text{RO}}_{\text{NonLoyalty}}$ | Khai thác dữ liệu `Rpt_MasterDataSpec` + DMS Outbox.<br>**Chart**: Scatter Plot (`Số lượt vào xưởng DMS` $\times$ `% Thâm nhập Loyalty`) theo từng ĐL.<br>**Drill-down**: Các ĐL tụt dưới mức trung bình toàn quốc. |
| 6 | **Hiệu quả Chiến dịch Khuyến mãi & ROI E-Voucher**<br>(`/api/bi/campaign-voucher-roi`) | • $\text{Voucher Redemption (\%)} = \frac{\text{Used}}{\text{Issued}} \times 100\%$<br>• $\text{Incremental Margin} = \text{PromoRORevenue} \times \text{AvgMargin\%} - (\text{VoucherCost} + \text{PointCost})$<br>• $\text{Campaign ROI (\%)} = \frac{\text{IncrementalMargin} - \text{PromoBudgetSpent}}{\text{PromoBudgetSpent}} \times 100\%$ | Cắt theo `PrProgramCode`, `TemplateCode`, Nhóm hạng thẻ.<br>**Chart**: Funnel (`Phát hành` $\rightarrow$ `Mở thông báo` $\rightarrow$ `Đặt lịch` $\rightarrow$ `Tiêu dùng`).<br>**Drill-down**: Tỷ lệ sử dụng ngân sách (`UsedBudget / MaxBudget`) real-time. |
| 7 | **Chuyển dịch Hạng Thẻ & Dự báo Rớt hạng**<br>(`/api/bi/tier-migration`) | • $\text{Tier Retention}_r = \frac{\text{QtyKeep}_r + \text{QtyUp}_r}{\text{QtyExpiredInPeriod}_r} \times 100\%$<br>• $\text{PointGapToKeep}_m = \max(0, \text{PointKeepBegin}_r - \text{PointCardRank}_m)$<br>• $\text{VisitGapToKeep}_m = \max(0, \text{QtyVisitKeepBegin}_r - \text{QtyVisitAvail}_m)$ | Cắt theo `CardTypeInit × CardTypeUse`, `DLCodeRegis`, `ModelCode`.<br>**Chart**: Transition Matrix Heatmap (`S/G/P` $\rightarrow$ `Up/Keep/Down`).<br>**Drill-down**: Danh sách hội viên `Gold / Platinum` còn $\le 60$ ngày hết hạn và đang thiếu điểm giữ hạng. |
| 8 | **Cohort Giữ chân Hội viên, RFM & Giá trị Vòng đời (CLV)**<br>(`/api/bi/cohort-rfm-clv`) | • $\text{Cohort Retention}_{t,k} = \frac{\text{ActiveFromCohort}_t \text{ in Month }(t+k)}{\text{TotalCohort}_t} \times 100\%$<br>• $\text{Loyalty CLV}_m = \sum (\text{NetRORevenue}_m \times \text{Margin\%}) - (\text{PointVND}_m + \text{DiscountVND}_m + \text{VoucherCost}_m)$<br>• $\text{Churn 12M (\%)} = \frac{\text{QtyMemberNotBack12M}}{\text{ActiveMembers}_{t-12\text{M}}} \times 100\%$ | Mở rộng từ bộ đếm `QtyMemberNotBack6M/12M` trong `Rpt_MasterData`.<br>**Chart**: Cohort Triangle Heatmap 12–24 tháng + Scatter RFM (`Recency × Monetary`).<br>**Drill-down**: Tệp khách hàng `At-Risk Champions` bỏ xưởng > 6 tháng. |
| 9 | **Hiệu suất SLA Phê duyệt & Tắc nghẽn Hàng đợi**<br>(`/api/bi/workflow-sla`) | • $\text{SLA Compliance (\%)} = \frac{\text{Count}(\text{Completed} \le \text{SLADue})}{\text{TotalCompleted}} \times 100\%$<br>• $\text{Avg Turnaround (h)} = \frac{\sum (\text{ApproveTime} - \text{SubmitTime})}{\text{TotalCompleted}}$ | Cắt theo loại quy trình (`Member Approve1/2`, `ReqRegister`, `ChangeInfo`, `Exception`, `RO Void`) & từng ĐL.<br>**Chart**: Clustered Bar `% Đúng hạn` vs `Quá hạn`.<br>**Drill-down**: Hàng đợi các hồ sơ đang quá hạn kèm nút Nhắc việc/Leo thang. |
| 10 | **Giám sát Gian lận & Bất thường Sổ cái**<br>(`/api/bi/fraud-audit-anomaly`) | • **Split-Bill Index**: Số lần $\ge 2$ RO / 4h / cùng VIN.<br>• **Manual Adjust Ratio**: $\frac{\sum \text{POINTINCREASE Manual}}{\sum \text{CONSUMPTION Auto}} \times 100\%$ (cảnh báo $> 5\%$).<br>• **Self/Staff Match**: Tỷ lệ trùng SĐT/CCCD hội viên với `Sys_User`. | **Chart**: Anomaly Scatter Timeline theo mức độ rủi ro (Cao/TB).<br>**Drill-down**: `Sys_AuditTrail` đối chiếu JSON `Before → After` + Maker/Checker + IP Address. |

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Phân quyền 8 Vai trò Doanh nghiệp (Enforced via Claims + `Sys_Access` + DataScope)

Hệ thống phải kích hoạt ASP.NET Core Authentication/Authorization Middleware đọc cookie/JWT, giải mã `GroupCode` $\rightarrow$ `Sys_Access` $\rightarrow$ Claims, và lọc truy vấn tự động theo `DealerScope` (`ALL` hoặc `DLCPCode` được gán + `Map_QueryDealer_Member`):

| Vai trò (`Sys_Group`) | Scope Dữ liệu | Hội viên & Duyệt (`Crd_Member`) | Đổi T.Tin & Đặc cách | Xưởng RO & Voucher | Hủy RO & Điều chỉnh Điểm | Master Data & Chính sách | Báo cáo BI & Đối soát Kỳ | Quản trị `Sys_*` & Audit |
|---|---|---|---|---|---|---|---|---|
| **1. `HTV_SUPER_ADMIN`** | `ALL` | Full View | Full View | Full View | Checker cuối (Ngoại lệ) | Full CRUD Danh mục Hệ thống | Full View + Khóa/Mở kỳ (Audit) | **Full CRUD** `Sys_User/Group/Access` |
| **2. `HTV_LOYALTY_MGR`** | `ALL` | Xem + **Duyệt Cấp 2 (`APPROVE2/FINISH`)** | **Duyệt Đặc cách (`ApprException`)** & Đổi T.Tin nhạy cảm | Xem toàn mạng lưới, Cấp lô Voucher chiến dịch | **Checker HTV** duyệt Hủy RO / Điều chỉnh điểm lớn | **Full CRUD** `Mst_RankPolicy`, `Mst_Policy*`, `Mst_PromotionProgram`, `Mst_VoucherTemplate` | Chạy `Perform`, Xem đủ 10 BI, Export XLSX/PDF | Xem Audit Trail |
| **3. `HTV_CSKH_APPROVER`** | `ALL` | Thẩm định & **Duyệt Cấp 2**, Xử lý `Req_MemberRegister` | **Duyệt `Crd_MemberChangeInfo`** cấp HTV | Xem hỗ trợ khiếu nại RO & Voucher | **Maker** tạo phiếu điều chỉnh CSKH | Chỉ xem (Read-only) | Xem Báo cáo SLA, Aging FIFO, Cohort CSKH | Không quyền |
| **4. `HTV_FINANCE_AUDITOR`** | `ALL` | Xem (Mask một phần PII) | Xem Audit đổi thông tin | Xem `RO` & `DiscountRO` | **Checker Tài chính** (đồng duyệt điều chỉnh lớn) | CRUD `Mst_DealerSettlementContract` | **Full Control Đối soát**: Khóa kỳ `LOCKED / PAID`, Liability, Thuế, Gian lận | Xem toàn bộ `Sys_AuditTrail` & PII Log |
| **5. `DEALER_DIRECTOR`** | `DLCPCode` sở hữu | Tạo mới, **Duyệt Cấp 1 (`APPROVE1`)**, Từ chối trong ĐL | **Duyệt Đổi T.Tin thường**; Đề nghị Đặc cách | Xem mọi RO ĐL; **Duyệt RO vượt trần** | **Checker ĐL**: Duyệt Hủy RO trong ngày | Chỉ xem chính sách; sửa ĐL mình | Xem Báo cáo ĐL mình, Thâm nhập xưởng, Xác nhận đối soát | Quản lý User nội bộ ĐL |
| **6. `DEALER_SERVICE_ADVISOR`** | `DLCPCode` sở hữu + HV đã `Map_Query` | Tạo hồ sơ `DRAFT → PENDING`, Tra cứu chéo | Tạo phiếu `ChangeInfo` (**Cấm tự duyệt**) | **Calc & Add RO**, Áp Voucher/Prm tại xưởng | **Maker**: Đề xuất Hủy RO (**Cấm tự duyệt**) | Chỉ xem quyền lợi hạng thẻ | Chỉ xem RO cá nhân (**Cấm xuất danh sách toàn ĐL**) | Không quyền |
| **7. `DEALER_ACCOUNTANT`** | `DLCPCode` sở hữu | Chỉ xem | Chỉ xem | Xem RO & Chiết khấu xuất hóa đơn | Rà soát phiếu Hủy RO & hóa đơn | Xem hợp đồng bù trừ ĐL | Rà soát `Net F/G`, Phản hồi `DISPUTED`, Đối chiếu Thuế, Export ĐL | Không quyền |
| **8. `DMS_INTEGRATION_BOT`** | API Scope + HMAC | Sync xe & tạo `Req_MemberRegister` | Không | Đẩy RO vào queue `Crd_DealSerRO` (Idempotent) | Nhận webhook hủy hóa đơn DMS tạo ticket chờ duyệt | Read-only tỷ lệ quy đổi | Không | Không |

> **Luật cứng Tách bạch Trách nhiệm (`Maker != Checker`)**: Backend chặn `403 Forbidden` nếu `CurrentUserCode == Record.CreatedBy` hoặc `Record.MakerUserCode` khi gọi bất kỳ API `Approve*` nào (`CrdMember`, `CrdMemberChangeInfo`, `RO_VOID`, `PointAdjust`).

### 5.2. Quy tắc Tự động hóa (`BackgroundService` + `Sys_JobExecutionLock`)

| Tên Job | Lịch chạy (`GMT+7`) | Nhiệm vụ Tự động hóa & An toàn Thực thi |
|---|---|---|
| `Job_DailyBirthdayReward` | `07:00` Hàng ngày | Quét hội viên sinh nhật trong ngày thỏa điều kiện `Mst_BirthPolicy` $\rightarrow$ cộng `BIRTHDAY` points + cấp E-Voucher từ `Mst_VoucherTemplate` (idempotent 1 lần/năm/hội viên) $\rightarrow$ gửi ZNS qua Outbox. |
| `Job_DailyVoucherAndLockSweep` | `00:05` Hàng ngày | Đổi các `Crd_MemberVoucher` hết hạn sang `EXPIRED` (`FlagActive='0'`); giải phóng các voucher đang bị giữ chỗ `LOCKED_IN_RO` quá 15 phút không chốt RO. |
| `Job_PointExpiryWarning` | `09:00` Hàng ngày | Truy vấn lô FIFO còn dư sắp hết hạn tại mốc `T-30` và `T-7` ngày $\rightarrow$ đẩy thông báo qua `Mst_NotificationTemplate` (chỉ gửi nếu có Opt-in hoặc thuộc diện thông báo số dư thiết yếu). |
| `Job_MonthlyFifoPointExpiry` | `01:00` Ngày `01` hàng tháng | Thực thi thuật toán FIFO (`RptPE_CrdMember_Perform`) cho tháng vừa qua, sinh giao dịch `POINTEXPIRY`, trừ số dư thật và lưu `RptPE_CrdMemberPointExpiryDealer / Member`. |
| `Job_MonthlyAutoRankKeepDown` | `02:30` Ngày `01` hàng tháng | Thực thi xét giữ/hạ hạng tự động (`RankKeepDownAuto`) cho thẻ hết kỳ ở tháng trước $\rightarrow$ tạo `Crd_CardBefore / After / Rank` $\rightarrow$ đồng bộ kết quả hạng sang DMS Outbox. |
| `Job_MonthlyPeriodSettlement` | `03:00` Ngày `02` hàng tháng | Chạy tự động `Rpt_PeriodSummary_Perform` (tính `ACol..QCol, K1, K2, P, Q`) & `Rpt_MasterData_Perform`; sinh kỳ đối soát `Rpt_ClearingStatement (GENERATED)` mở cửa 5 ngày cho Kế toán ĐL kiểm tra. |
| `Job_DmsOutboxAndSlaEscalation` | Mỗi `5 phút` / `30 phút` | Đẩy `Sys_IntegrationOutbox` sang DMS/ZNS với Exponential Backoff (tối đa 5 lần retry trước khi đưa vào Dead-Letter Queue); đồng thời quét hàng đợi phê duyệt vượt `SlaHours` để gửi cảnh báo và tự leo thang cấp trên. |

### 5.3. Kiểm soát Rủi ro & Tuân thủ Pháp luật Việt Nam 2026

1. **Thuế GTGT, Thuế TNCN & Hóa đơn Điện tử 2026 (Luật Thuế GTGT 48/2024/QH15, Nghị định 123/2020/NĐ-CP & Nghị định 70/2025/NĐ-CP, Thông tư 32/2025/TT-BTC)**:
   * **Phân định hạch toán trên Hóa đơn Điện tử từ RO**: Chiết khấu thương mại trực tiếp theo hạng thẻ (`DiscountRO`) và Voucher giảm trực tiếp trên đơn giá dịch vụ **giảm trừ trực tiếp giá tính thuế GTGT** ngay trên hóa đơn của RO; ngược lại phần **thanh toán bù trừ bằng điểm tích lũy** (đã trích lập dự phòng doanh thu chưa thực hiện / chi phí bán hàng) hoặc **quà tặng/dịch vụ tặng không thu tiền** phải phản ánh đúng bản chất dòng hóa đơn khuyến mại (giá tính thuế `= 0` nếu đã thông báo/đăng ký hợp lệ; nếu không đăng ký hợp lệ phải kê khai tính thuế GTGT đầu ra như hàng tiêu dùng nội bộ/biếu tặng).
   * **Kiểm soát Khấu trừ Thuế TNCN 10% (`Prm_CarRecommend`, Quà tặng khuyến mại)**: Mọi giao dịch chi trả thưởng giới thiệu xe / quà tặng vượt ngưỡng luật định (trên **10.000.000đ/lần** với quà tặng khuyến mại phải chịu thuế TNCN hoặc từ **2.000.000đ/lần** nếu cấu thành thu nhập vãng lai/hoa hồng môi giới cá nhân không kinh doanh) phải tự động bật cờ `TaxWithholdingRequired = true` kèm cảnh báo Kế toán thực hiện khấu trừ 10% và lập **Chứng từ khấu trừ thuế TNCN điện tử** theo NĐ 70/2025.
2. **Quản lý Chương trình Khuyến mại (Nghị định 81/2018/NĐ-CP & Nghị định 128/2024/NĐ-CP sửa đổi)**:
   * Hệ thống yêu cầu điền `SctNotificationNo` (Số công văn Thông báo / Xác nhận đăng ký Sở/Bộ Công Thương) trên `Mst_PromotionProgram` trước khi kích hoạt các chiến dịch tặng quà/rút thăm/giảm giá thuộc diện phải thông báo.
   * Giới hạn cứng trần mức giảm giá tổng hợp trên RO (`TierDiscount + Voucher`) **không vượt 50% giá bán niêm yết** theo luật thương mại (ngoại trừ chương trình khuyến mại tập trung được cơ quan có thẩm quyền phê duyệt).
3. **Bảo vệ Dữ liệu Cá nhân & Luật Dữ liệu (Nghị định 13/2023/NĐ-CP, Luật Dữ liệu 2024 & Luật Bảo vệ Dữ liệu Cá nhân 2025 có hiệu lực 2026)**:
   * **Consent Tracking (`Crd_MemberConsent`)**: Lưu rõ thời điểm, kênh và mục đích đồng thuận (Giao dịch thiết yếu vs Tiếp thị ZNS/SMS). Cấm hệ thống gửi tin tiếp thị khi hội viên chưa Opt-in hoặc đã rút lại sự đồng ý.
   * **PII Masking & Truy vết (`Sys_PiiAccessLog`)**: Tự động che một phần `PhoneNo`, `GovIDNo` (CCCD), `Email` trên các danh sách/báo cáo đại trà; ghi log khi user bấm mở xem chi tiết định danh.
   * **Xóa/Ẩn danh dữ liệu khi Hủy hội viên**: Khi hủy hội viên (`CANCEL`), hệ thống xóa/mã hóa thông tin nhận dạng cá nhân hiển thị nhưng bảo toàn `MemberNo` ẩn danh trên chứng từ tài chính `Crd_DealSerRO`, `Crd_CardTransaction`, `Rpt_PeriodSummary` nhằm đáp ứng thời hạn lưu trữ **10 năm** theo Luật Kế toán & Luật Quản lý thuế.
4. **Vệ sinh Thương hiệu & Secret (`GEMINI.md`)**: Xóa 100% chuỗi thương hiệu/nền tảng cũ trong comment/code và 100% mật khẩu mẫu hardcode cũ khỏi `SysUserPortController.cs`, `LoginPage.jsx`, UI, PDF, XLSX.

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT (WAVE 1 / WAVE 2 / WAVE 3)

### 6.1. Wave 1 — Nền tảng Bảo mật, Thuần React SPA & Hợp nhất Sổ cái (Ưu tiên P0)

#### A. DB Schema Delta (Migration `Wave1_SecurityAndLedgerFoundation`)
```sql
-- 1. Chống trùng RO & Trạng thái Hủy/Duyệt RO
ALTER TABLE "Crd_DealSerRO"
  ADD COLUMN IF NOT EXISTS "IdempotencyKey" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "ApprovalStatus" VARCHAR(32) DEFAULT 'SETTLED',
  ADD COLUMN IF NOT EXISTS "VoidReasonCode" VARCHAR(32),
  ADD COLUMN IF NOT EXISTS "VoidedBy" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "VoidedDTimeUTC" VARCHAR(30),
  ADD COLUMN IF NOT EXISTS "RefRevision" INT DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS "UX_CrdDealSerRO_Idempotency"
  ON "Crd_DealSerRO" ("OrgID", "IdempotencyKey") WHERE "IdempotencyKey" IS NOT NULL;

-- 2. Sổ cái Bất biến & Đảo bút toán
ALTER TABLE "Crd_CardTransaction"
  ADD COLUMN IF NOT EXISTS "ReversalOfAutoId" BIGINT,
  ADD COLUMN IF NOT EXISTS "IsReversed" CHAR(1) DEFAULT '0',
  ADD COLUMN IF NOT EXISTS "MakerUserCode" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "CheckerUserCode" VARCHAR(100);

-- 3. Nợ điểm âm, Đóng băng & SLA Hội viên
ALTER TABLE "Crd_Member"
  ADD COLUMN IF NOT EXISTS "PointDebtBalance" DOUBLE PRECISION DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "IsFrozen" CHAR(1) DEFAULT '0',
  ADD COLUMN IF NOT EXISTS "SLADueDTimeUTC" VARCHAR(30),
  ADD COLUMN IF NOT EXISTS "RejectReasonCode" VARCHAR(32);

-- 4. Bảng Đồng thuận NĐ 13/2023, Audit Trail, Outbox & Job Lock
CREATE TABLE IF NOT EXISTS "Crd_MemberConsent" (
  "ConsentId" BIGSERIAL PRIMARY KEY,
  "MemberNo" VARCHAR(50) NOT NULL,
  "PurposeCode" VARCHAR(40) NOT NULL, -- TRANSACTIONAL | MARKETING_ZNS | MARKETING_SMS
  "FlagConsented" CHAR(1) NOT NULL,
  "ConsentedAtUTC" VARCHAR(30),
  "WithdrawnAtUTC" VARCHAR(30),
  "SourceChannel" VARCHAR(40),
  "SourceIp" VARCHAR(64)
);
CREATE TABLE IF NOT EXISTS "Sys_AuditTrail" (
  "AuditId" BIGSERIAL PRIMARY KEY,
  "EntityName" VARCHAR(100) NOT NULL,
  "EntityKey" VARCHAR(120) NOT NULL,
  "Action" VARCHAR(40) NOT NULL,
  "BeforeJson" TEXT,
  "AfterJson" TEXT,
  "UserCode" VARCHAR(100) NOT NULL,
  "DLCPCode" VARCHAR(50),
  "IpAddress" VARCHAR(64),
  "CreatedAtUTC" VARCHAR(30) NOT NULL
);
CREATE TABLE IF NOT EXISTS "Sys_IntegrationOutbox" (
  "OutboxId" BIGSERIAL PRIMARY KEY,
  "Topic" VARCHAR(60) NOT NULL, -- DMS_RO_SYNC | DMS_CARD_SYNC | ZNS_NOTIFY | EINV_DISCOUNT
  "AggregateKey" VARCHAR(100) NOT NULL,
  "PayloadJson" TEXT NOT NULL,
  "Status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  "RetryCount" INT NOT NULL DEFAULT 0,
  "NextRetryUTC" VARCHAR(30),
  "LastError" TEXT,
  "CreatedAtUTC" VARCHAR(30) NOT NULL
);
CREATE TABLE IF NOT EXISTS "Sys_JobExecutionLock" (
  "JobName" VARCHAR(100) PRIMARY KEY,
  "LockedUntilUTC" VARCHAR(30) NOT NULL,
  "LastRunUTC" VARCHAR(30),
  "LastStatus" VARCHAR(30),
  "LastMessage" TEXT
);
```

#### B. Backend Endpoints & Hạ tầng PDF/RAM (.NET 8)
* **`Program.cs`**: Kích hoạt `AddAuthentication().AddCookie()` + `AddAuthorization()`; viết `CurrentUserContextMiddleware` giải mã `loyalty_session` + nạp Claims từ `Sys_UserInGroup` / `Sys_Access`; triển khai `DealerScopeFilter` và chính sách `[Authorize(Policy = "...")]` cho toàn bộ 84 Controller; xóa fallback `"admin@htv.vn"`.
* **Hợp nhất Split-Brain**: Viết lại `LoyaltyService.cs` & 3 Minimal API (`/api/earn`, `/api/ext/auto-earn`, `/api/import/members`) để định tuyến ghi trực tiếp vào `Crd_Member` / `Crd_CardTransaction` theo `Mst_PolicyMoneyToPointService`.
* **Vá các luồng đứt gãy**: `ReqMemberRegisterPortController.Finish` sinh `Crd_Member`/`Crd_Card`; `CrdMemberPortController.Finish` sinh `Crd_MemberVoucher`; `CrdMemberChangeInfoPortController` khôi phục `CheckApproveRight` & bỏ gán cứng `FlagApproveAF = "1"`; `CrdCardPortController.SyncCarSV` đẩy vào `Sys_IntegrationOutbox`.
* **Chống OOM Render Free 512MB (`GEMINI.md` #3)**: Thay gói `QuestPDF` bằng **`PdfSharpCore`** (`0 MB` native SkiaSharp) trong `MiniLoyalty.csproj` & `LoyaltyExportService.cs`; cập nhật `Dockerfile`:
  `DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`.
* Xóa bỏ mật khẩu hardcode cũ tại `SysUserPortController.cs` (sinh ngẫu nhiên CSPRNG) & `LoginPage.jsx`.

#### C. React SPA Purity & UI Toolbar (`GEMINI.md` #1 & #3)
* **Xóa sạch toàn bộ 89 file `.cshtml`** trong `Views/` và **3 file `.html` tĩnh** trong `wwwroot/screens/`; gỡ bỏ `MemberController.cs`, `RewardController.cs`, và các action trả `View()` trong `HomeController.cs`. Chuyển cổng `About`, `Contact`, `ApiPortal` 100% thành component React SPA.
* Gắn sẵn 2 nút **`Xuất Excel (.xlsx)`** & **`In / Tải PDF`** ngay trên thanh Header đầu Trang chủ và thay toàn bộ nút CSV trên `MemberChangeInfoPage.jsx`, `CrdCardsPage.jsx` bằng API xuất binary thật.
* Dọn chú thích thương hiệu cũ ở `App.jsx:191`.

---

### 6.2. Wave 2 — Động cơ Kế toán Sổ cái, Tự động hóa & Cải tạo 100% Master Data

#### A. DB Schema Delta (Migration `Wave2_EnginesAndMissingMasters`)
* Khởi tạo 8 bảng Master mới (Phần 3.3): `Mst_PointExpiryPolicy`, `Mst_TierBenefitMatrix`, `Mst_VoucherTemplate`, `Mst_DealerSettlementContract`, `Mst_ApprovalWorkflowSLA`, `Mst_ReasonCode`, `Mst_BlacklistFraudRule`, `Mst_NotificationTemplate`.
* Khởi tạo 2 bảng vận hành mới:
  * `Crd_AdjustmentRequest` (`AdjId` PK, `AdjType` [`RO_VOID` | `POINT_ADJUST`], `RefNo`, `MemberNo`, `DLCPCode`, `PointsDelta`, `AmountDelta`, `ReasonCode`, `AttachmentUrl`, `Status` [`PENDING` | `APPROVED` | `REJECTED` | `EXECUTED`], `MakerUserCode`, `MakerDTimeUTC`, `CheckerUserCode`, `CheckerDTimeUTC`, `SLADueDTimeUTC`).
  * `Rpt_ClearingStatement` (`PeriodMonth`, `DLCPCode`, `NetAmountVnd`, `HandlingFeeVnd`, `Status` [`OPEN` | `GENERATED` | `CONFIRMED` | `DISPUTED` | `LOCKED` | `SETTLED_PAID`], `ConfirmedBy`, `LockedBy`, `DisputeNote`).
* Bổ sung `MaxBudgetAmount`, `UsedBudgetAmount`, `MaxTotalRedeem`, `UsedQuota`, `StackingGroup`, `SctNotificationNo`, `ApprovalStatus` cho `Mst_PromotionProgram`; thêm `VoucherStatus`, `LockedInRONo`, `LockedUntilUTC`, `UsedRONo` cho `Crd_MemberVoucher`.

#### B. Backend Services, Background Workers & Controllers Mới
* Triển khai **`FifoPointExpiryEngineService`** (kèm endpoint `POST /api/rpt-pe/perform` và job hàng tháng).
* Triển khai **`PeriodSummaryClearingEngineService`** (kèm endpoint `POST /api/rpt-period-summary/perform` và `POST /api/rpt-period-summary/confirm-or-dispute` / `lock`).
* Triển khai **`RoSettlementAndReversalService`** (chuẩn hóa `CrdDealSerRO.Add` idempotent + tạo lịch sử nâng hạng `Crd_CardBefore/After/Rank`, thêm endpoint `POST /api/crd-deal-ser-ro/void-request`, `POST /api/crd-deal-ser-ro/void-approve`).
* Đăng ký 7 **`BackgroundService` Jobs** (Phần 5.2).
* Tạo 8 Port/API Controllers mới cho 8 bảng Master Data bổ sung; nâng cấp đồng bộ tham số phân trang server-side (`PageSize` chỉ nhận `15 / 25 / 50`, mặc định `15`) và Export `.xlsx`/`.pdf` trên từng màn hình.

#### C. React SPA Master Refactoring
* Thay thế `GenericModulePage.jsx` bằng **`<EnterpriseMasterPage />`**; làm sạch toàn bộ 75 cấu hình dính `*Req` DTO trong `catalogRegistry.js`; mở khóa đủ Create/Update/Delete; gỡ bỏ 18 module HRM lạc đề khỏi điều hướng Loyalty.
* Xây dựng các màn hình nghiệp vụ mới:
  * `/adjustments-approval` (`AdjustmentsApprovalPage.jsx`): Hàng đợi Maker-Checker Hủy RO & Điều chỉnh Điểm kèm hiển thị SLA.
  * `/period-clearing` (`PeriodClearingWorkflowPage.jsx`): Quy trình Kế toán Đại lý rà soát, khiếu nại và HTV khóa sổ công nợ bù trừ tháng.
  * `/access-matrix` (`AccessMatrixPage.jsx`): Quản trị ma trận phân quyền `Sys_Group × Sys_Object` có hiệu lực thực tế.
  * `/master/point-expiry-policies`, `/master/tier-benefits`, `/master/voucher-templates`, `/master/settlement-contracts`, `/master/workflow-sla`, `/master/reason-codes`, `/master/fraud-rules`, `/master/notify-templates`.

---

### 6.3. Wave 3 — Trung tâm BI 10 Báo cáo, Tích hợp DMS/Thuế & Cổng Kiểm định Đầu ra

#### A. DB Schema Delta & Indexing (Migration `Wave3_BiPerformanceIndexes`)
```sql
CREATE INDEX IF NOT EXISTS "IX_CrdCardTx_PeriodClearing"
  ON "Crd_CardTransaction" ("OrgID", "DealPointType", "CreateDTimeUTC", "DLCode");
CREATE INDEX IF NOT EXISTS "IX_CrdCardTx_MemberLedger"
  ON "Crd_CardTransaction" ("MemberNo", "CreateDTimeUTC" DESC);
CREATE INDEX IF NOT EXISTS "IX_CrdDealSerRO_DealerDate"
  ON "Crd_DealSerRO" ("OrgID", "DLCode", "CreateDTimeUTC" DESC);
CREATE INDEX IF NOT EXISTS "IX_RptPE_InCrease_Fifo"
  ON "RptPE_CrdTransationInCrease" ("MemberNo", "PointExpiryDTime", "CreateDTimeUTC");
CREATE INDEX IF NOT EXISTS "IX_SysAudit_EntityTime"
  ON "Sys_AuditTrail" ("EntityName", "CreatedAtUTC" DESC);
```

#### B. Backend BI Analytics & Cross-App Integration
* Triển khai **`LoyaltyBiAnalyticsService`** + `BiAnalyticsController` cung cấp 10 endpoint báo cáo BI (Phần 4.2) với drill-down phân trang `15/25/50` và xuất Excel đa sheet / PDF tài chính `PdfSharpCore`.
* Triển khai **`DmsWebhookController`** (`/api/v1/webhooks/dms/ro-event`, `/api/v1/webhooks/dms/vehicle-sale`) có xác thực chữ ký `X-Signature-HMAC256` & Replay Timestamp $\le 5$ phút, đẩy sự kiện ngược qua `Sys_IntegrationOutbox` sang DMS và `QinvoiceLite` (hạch toán `DiscountRO` & chứng từ bù trừ).

#### C. React SPA BI Hub & Cổng Kiểm định Cuối cùng (Quality Gates)
* Tái thiết kế hoàn toàn `ReportsHubPage.jsx` với đủ 10 tab BI, biểu đồ tương tác (Waterfall FIFO, Cohort Triangle Heatmap, Tier Migration Matrix, Cross-Dealer Diverging Bar), Drill-down Drawer chứng từ RO, phân trang `15/25/50` và Export XLSX/PDF sống.
* Hoàn thiện bộ **xUnit Integration Tests** kiểm chứng: RBAC + Maker!=Checker (`403`), Idempotency RO (`No Double-Spend`), Reversal RO tạo ví âm (`PointDebtBalance`), FIFO Point Expiry khớp từng điểm, `Rpt_PeriodSummary_Perform` cân bằng công nợ mạng lưới, Export `.xlsx` (`PK`) & `.pdf` (`%PDF-`) dưới 512MB RAM.
* Thực hiện đủ **5 Cổng kiểm định Live**:
  1. Xóa `wwwroot/assets/index-*` cũ $\rightarrow$ `npm run build` (`0` lỗi).
  2. `dotnet build -c Release -p:LangVersion=12.0` (`0` lỗi) + `dotnet test` (`100% PASS`).
  3. Kiểm tra `0` file `.cshtml`, `0` `.html` tĩnh thừa, `0` chuỗi thương hiệu/secret bị cấm.
  4. Verify Render Live HTTP `200 OK` + mở xem trực tiếp file PDF sinh từ Linux Docker kiểm tra font Unicode tiếng Việt.
  5. Chạy Headless Chrome `1440×900` kiểm tra toàn bộ màn hình: `0` tràn ngang (`scrollWidth <= clientWidth`), `0 console error`, `0 HTTP >= 400`, đủ nút PDF/Excel/Master ngay trên màn hình chính.
