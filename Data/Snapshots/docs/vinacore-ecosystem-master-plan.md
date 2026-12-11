# KIẾN TRÚC TỔNG THỂ HỆ SINH THÁI VINACORE — THƯ VIỆN CHUẨN DÙNG CHUNG, CHATBOT HÀNH ĐỘNG THEO VỊ TRÍ CÔNG VIỆC, ĐỒNG THUẬN DỮ LIỆU & TRẢI NGHIỆM TIỆN LỢI TỐI ĐA (38 WEB APPS)

> **Mục tiêu:** Biến toàn bộ **38 ứng dụng** (36 ứng dụng hiện có + `MiniVeloca` + `MiniHCC` ở Đợt 3) từ các ứng dụng rời rạc thành **một hệ sinh thái đồng nhất, siêu tiện lợi cho mọi vai trò công việc** trên cả Desktop (`1440×900`) và Mobile (`390×844`), chạy trên **1 bộ thư viện chuẩn riêng của dj**, tích hợp **Chatbot thực thi nghiệp vụ riêng cho từng hệ thống**, và **tuân thủ đầy đủ NĐ 13/2023/NĐ-CP về xác nhận lưu trữ thông tin cá nhân khi đăng ký & đăng nhập**.

---

## TRỤ CỘT 1 — BỘ THƯ VIỆN CHUẨN RIÊNG (`VinaCore.Platform`)

Thay vì lặp lại code xuất PDF/Excel, Auth, Migration Postgres, Bảng phân trang, Drawer Mobile và Chatbot ở 38 repo, toàn bộ hệ sinh thái dùng chung **1 bộ thư viện chuẩn gồm 2 lớp** đặt tại `D:\VinaCore\_labs\_platform\`:

### 1.1. Backend Core Library — `VinaCore.Core` (.NET 8)
| Module | Trách nhiệm chuẩn hóa dùng chung cho 38/38 app |
|---|---|
| `VinaCore.Core.Pdf` | Engine **`PdfSharpCore 1.3.65`** thuần managed (`0 MB` native SkiaSharp — miễn nhiễm OOM 512MB Render), auto-resolve font Unicode `DejaVu Sans` trên Linux & `Arial/Segoe UI` trên Windows, layout A4 dọc/ngang, KPI strip, bảng tự ngắt trang, khối chữ ký pháp lý. |
| `VinaCore.Core.Excel` | Engine **`ClosedXML`** chuẩn định dạng Việt Nam (`#,##0 đ`, `dd/MM/yyyy`, freeze header, zebra rows, auto-fit cột, multi-sheet BI). |
| `VinaCore.Core.TaxXml` | Bộ sinh & kiểm định **XML TT78 2.1.0 + đọc số thành chữ tiếng Việt + ký số `XAdES-BES` + kiểm định 12 tiêu chí Hilo CQT + `04/SS-HĐĐT`**. |
| `VinaCore.Core.Data` | `DbUtil.ToNpgsql`, bộ chạy DDL migration an toàn qua ADO.NET `DbCommand` (miễn nhiễm lỗi `DEFAULT '{}'` của EF Core), `SelfHealingSeedCoordinator` (không block `/healthz` và tự phục hồi khi Neon cold-start). |
| `VinaCore.Core.Auth` | Middleware xác thực **MiniSSO OIDC RS256** (cookie `vc_access_token` + Bearer), trích xuất `sub/email/name/roles/tenant`, kiểm tra quyền `MiniRBAC`, và kiểm tra trạng thái **Consent NĐ 13/2023**. |
| `VinaCore.Core.Copilot` | **Khung Chatbot Hành động dùng chung** (`ICopilotTool`, `CopilotEngine`, `VietnameseIntentParser`, `LlmBridgeOptional`, `PendingActionConfirmationStore`, `CopilotAuditLogger`). Mỗi app chỉ cần đăng ký danh sách `ICopilotTool` đặc thù nghiệp vụ của mình! |
| `VinaCore.Core.Consent` | Entity `UserConsentRecord`, endpoint chuẩn `/api/v1/consent/*`, lưu bằng chứng đồng thuận (Email, Scope lưu trữ, Version chính sách, IP, User-Agent, UTC timestamp). |

> **Cơ chế Build độc lập cho Render Docker:** Vì mỗi app trên Render build từ 1 GitHub repo riêng, `_platform/sync-platform.ps1` sẽ tự động đóng gói `VinaCore.Core` (`.nupkg` local feed hoặc sync folder `Platform/VinaCore.Core/` có checksum) + `@vinacore/ui-kit` vào từng repo trước khi push → **1 nguồn chân lý duy nhất (Single Source of Truth)** nhưng vẫn build Docker 100% độc lập trên Render không cần private NuGet/npm server tốn phí!

### 1.2. Frontend Core Library — `@vinacore/ui-kit` (React 18 + TypeScript/JSX)
| Component / Hook | Chức năng chuẩn hóa trên mọi màn hình (Desktop `1440×900` + Mobile `390×844`) |
|---|---|
| `<VinaAppShell>` | Layout 3 vùng chuẩn Enterprise + **Mobile Slide-Over Drawer (`<= 1024px`)** có nút Hamburger `☰`, backdrop mờ, tự đóng khi bấm mục, thanh topbar chống tràn ngang. |
| `<VinaDataGrid>` | Bảng dữ liệu chuẩn: tìm kiếm, bộ lọc đa tiêu chí, **phân trang bắt buộc `15 / 25 / 50`**, cuộn ngang nội bộ `.table-wrap` trên điện thoại, nút `Xuất Excel (.xlsx)` & `In / Tải PDF` ngay trên toolbar. |
| `<VinaExportBar>` | Thanh nút `Xuất Excel (.xlsx)`, `In / Tải PDF`, `XML TT78 / Hilo` (nếu có) luôn hiện ngay đầu trang chủ trong 1 giây. |
| `<VinaCommandPalette>` | Thanh lệnh nhanh `Ctrl+K` tìm mọi màn hình, danh mục Master, báo cáo và thao tác tạo nhanh. |
| `<VinaCopilotDrawer>` | **Cửa sổ Chatbot Hành động nổi** (nút góc phải dưới + phím tắt `Alt+C`), hiển thị chip gợi ý đúng vai trò đang đăng nhập, bảng kết quả trực tiếp trong khung chat, **thẻ Xác nhận Hành động (Confirm Card)** trước khi ghi DB, hỗ trợ tải PDF/Excel ngay từ câu trả lời chat, full-screen mượt trên Mobile `390×844`. |
| `<VinaConsentCheckbox>` | Component chuẩn cho màn hình Đăng ký & Đăng nhập: checkbox bắt buộc xác nhận lưu thông tin cá nhân (Email, Họ tên, SĐT, phiên làm việc), xem chi tiết Chính sách Bảo vệ Dữ liệu NĐ 13/2023 trong modal, lưu phiên bản đồng thuận khi submit. |
| `<VinaToast>` & `<VinaModal>` | Toast thông báo lỗi/thành công không nuốt lỗi, Modal responsive `max-width: calc(100vw - 24px); max-height: 90dvh`, input `font-size: 16px` chống auto-zoom iOS. |

---

## TRỤ CỘT 2 — CHATBOT HÀNH ĐỘNG RIÊNG CHO TỪNG HỆ THỐNG & TỪNG VỊ TRÍ CÔNG VIỆC

### 2.1. Kiến trúc Chatbot "Làm Thật — Có Kiểm Soát" (Actionable Role-Based Copilot)

```mermaid
flowchart LR
    U["Người dùng (Role: Sales / Kho / Kế toán / CSKH...)"] --> UI["VinaCopilotDrawer (Web & Mobile)"]
    UI --> API["POST /api/v1/copilot/chat"]
    API --> RBAC["1. Kiểm tra Vai trò & Quyền (MiniSSO + MiniRBAC)"]
    RBAC --> NLU["2. Hybrid Engine: Bộ phân tích tiếng Việt nội bộ (0 API key) + LLM tùy chọn"]
    NLU --> READ["Nhóm lệnh TRA CỨU (Thực thi ngay: tồn kho, KPI, công nợ, đơn hàng)"]
    NLU --> WRITE["Nhóm lệnh GHI/TẠO (Tạo đơn, đặt lái thử, duyệt phiếu...)"]
    WRITE --> CONF["3. Trả Confirm Card (Tóm tắt tham số + Nút Xác nhận / Hủy)"]
    CONF --> EXEC["POST /api/v1/copilot/confirm/{actionId}"]
    EXEC --> DB["Ghi DB thật + Audit Log bất biến + Trả mã chứng từ & nút In PDF"]
```

- **Chạy 100% không phụ thuộc API Key ngoài (Zero-Key Guaranteed):** Mọi app tích hợp **Vietnamese Domain Intent & Slot Parser** nội bộ xử lý chính xác tiếng Việt có dấu & không dấu (VD: *"check ton kho tucson"*, *"tạo đơn hàng anh Nam 0903... 2 cái"*, *"đặt lịch lái thử Accent sáng mai"*). Nếu dj cấu hình thêm biến môi trường `LLM_API_KEY` (Gemini/OpenAI) trên Render, engine tự động nâng cấp sang suy luận tự do đa lượt trong khi vẫn gọi đúng cùng bộ `ICopilotTool`!
- **Phân quyền chặt theo vị trí công việc (Role-Gated Tools):**
  - Nhân viên **Bán hàng (Sales)** chỉ thấy và gọi được tool bán hàng (`check_stock`, `create_lead`, `create_quote`, `create_order`, `book_test_drive`, `check_price`), **tuyệt đối không gọi được** tool duyệt giải ngân hay xóa sổ kế toán!
  - Thủ kho (**Warehouse**) chỉ gọi được tool nhập/xuất/kiểm kê/tra VIN/vị trí Bin.
  - Kế toán (**Accountant**) gọi được tool lập hóa đơn TT78, kiểm tra công nợ quá hạn, đối soát ngân hàng, in BCTC.
  - Quản lý / Giám đốc (**Manager / Admin**) gọi được tool tóm tắt KPI điều hành, duyệt phiếu chờ duyệt (`approve_pending`), cảnh báo rủi ro SLA/COD/Tồn kho.
- **Cơ chế Xác nhận 2 bước (Confirm-Before-Write):** Mọi thao tác tạo/sửa/duyệt/hủy chứng từ đều sinh `DraftAction` kèm tóm tắt rõ ràng → user bấm **"Xác nhận thực thi"** mới ghi DB và lưu vết vào `CopilotAuditLogs` (`Actor`, `Role`, `Prompt`, `ToolName`, `Payload`, `ResultEntityCode`, `Timestamp`).

### 2.2. Bản đồ 38 Con Chatbot Chuyên Biệt Theo Hệ Thống & Vị trí Công việc

| Nhóm Hệ thống | Ứng dụng | Tên Chatbot & Vị trí phục vụ chính | Các lệnh thực thi thật tiêu biểu (Tool Registry) |
|---|---|---|---|
| **Ô tô & Đại lý (11)** | `MiniSales` | **SalesCopilot** *(TVBH, Trưởng phòng KD)* | Kiểm tra tồn xe theo dòng/màu; Tạo Lead mới; Lập báo giá & tính chiết khấu; Tạo đơn hàng (SO); Đặt lịch lái thử; Xem hoa hồng & KPI tháng. |
| | `MiniShowroom` | **ShowroomCopilot** *(Lễ tân, TVBH, QL Showroom)* | Đặt lịch lái thử & giữ xe demo; Check-in khách tại showroom; Kiểm tra xe trưng bày/màu sẵn; Tóm tắt tỷ lệ chuyển đổi trong ngày. |
| | `MiniDMS` | **DmsDealerCopilot** *(Điều phối Đại lý, Kinh doanh HQ, Tài chính ĐL)* | Tạo đơn đặt xe đại lý (SOR); Kiểm tra hạn mức tín dụng & bảo lãnh ngân hàng; Ghép số khung VIN; Tra cứu tiến độ giao xe (DO); Xuất bảng kê vốn vay. |
| | `MiniHTC` | **HtcErpCopilot** *(Giám đốc khối, KD, Kho, Xưởng, Bảo hành, Kế toán)* | Hỏi tổng quan KPI liên phân hệ; Tra cứu mã lỗi nghiệp vụ (493 mã); Mở nhanh 1.724 màn hình theo mô tả; Duyệt nhanh SO/Bảo lãnh chờ duyệt; Tải nhanh báo cáo `.xls`/`.rpt`. |
| | `MiniService` | **WorkshopCopilot** *(Cố vấn dịch vụ, Quản đốc, KTV)* | Tiếp nhận xe & mở Lệnh sửa chữa (RO); Kiểm tra lịch sử sửa chữa theo biển số/VIN; Kiểm tra tồn phụ tùng xưởng; Tạm dừng/Tiếp tục RO; Xuất quyết toán dịch vụ PDF. |
| | `MiniBooking` | **BookingCopilot** *(Tổng đài viên, Lễ tân xưởng)* | Tra cứu khoang trống & KTV rảnh theo khung giờ; Đặt lịch bảo dưỡng/lái thử; Nhắc lịch ZNS/SMS; Xử lý dời/hủy lịch & khách No-Show. |
| | `MiniVehicle` | **VinFleetCopilot** *(Điều vận VIN, QL Kho xe)* | Tra cứu vòng đời số khung VIN; Kiểm tra trạng thái PDI/đăng kiểm; Điều chuyển xe liên kho; Cảnh báo xe tồn kho >60 ngày; Kiểm tra diện triệu hồi (Recall). |
| | `MiniParts` | **PartsCopilot** *(Thủ kho phụ tùng, Mua hàng OEM)* | Tra cứu mã phụ tùng & mã thay thế (Supersession); Kiểm tra tồn kho & vị trí Bin; Đề xuất đặt hàng dưới ROP Min/Max; Tạo phiếu lĩnh phụ tùng cho RO. |
| | `MiniInsurance` | **InsuranceCopilot** *(Tư vấn BH, Giám định viên)* | Tính phí bảo hiểm vật chất & TNDS; Cấp đơn mới/tái tục; Mở hồ sơ bồi thường (FNOL); Theo dõi lịch tái tục sắp hết hạn 30 ngày. |
| | `MiniMobile` | **FieldMobileCopilot** *(QL Vận hành App, CSKH Mobile)* | Kiểm tra trạng thái đồng bộ thiết bị; Gửi chiến dịch Push tới chủ xe theo dòng xe; Tra cứu lỗi đồng bộ offline. |
| | `MiniVeloca` *(Đợt 3)* | **VelocaCopilot** *(QL Đại lý iDealer, Vận hành Veloca)* | Tra cứu bản tin kỹ thuật (Bulletin VIN); Tạo biên bản bàn giao/mượn/hủy HĐ xe; Kiểm tra đồng bộ giá hàng hóa; Theo dõi gói thuê bao đại lý. |
| **TMĐT & Public (1)** | `DropshipOpsVN` | **DropshipCopilot** *(Chủ shop Public, Sourcing, Vận hành đơn, KOC)* | Tìm/lọc SKU biên lợi nhuận cao từ 1688; Tính giá vốn & lãi ròng sau phí Shopee/TikTok/thuế 2026; Kiểm tra đơn rủi ro bom COD & tạo link VietQR cọc; Tạo PO gom lô TQ; Sinh kịch bản video 9:16; Kiểm tra dòng tiền 6 hũ & xuất TT78. *(Cô lập 100% Public — 0 link nội bộ)* |
| **Kho & Chuỗi cung ứng (6)** | `MiniWMS` | **WmsCopilot** *(Thủ kho, QL Kho vận)* | Kiểm tra tồn kho theo lô/hạn dùng (FEFO); Tạo phiếu nhập/xuất/chuyển kho; Quét cảnh báo hàng sắp hết/sắp hết hạn; In tem thùng/mẫu phiếu `InvF_TempPrint`. |
| | `MiniStamp` | **StampCopilot** *(Vận hành Tem QR, Sản xuất, Máy in)* | Phát hành dải tem chống giả mới; Kiểm tra trạng thái kích hoạt mã QR; Tạo lệnh in máy in nhiệt Honeywell (`PrinterMng`); Kiểm tra hàng đợi đồng bộ Blockchain/ELTS. |
| | `MiniTrace` | **TraceCopilot** *(QA/QC, Quản lý NCC, Thu hồi)* | Truy xuất nguồn gốc lô hàng theo mã Serial/Thùng; Mô phỏng thu hồi lô lỗi trong 5 giây; Phê duyệt hồ sơ lô từ Cổng NCC; Chốt cân đối tồn kho. |
| | `MiniPIM` | **PimCopilot** *(Product Manager, Content Merchandising)* | Kiểm tra điểm hoàn thiện thông tin SKU; Tạo biến thể màu/size; Kiểm tra định mức BOM đa cấp; Duyệt đẩy sản phẩm lên kênh bán. |
| | `MiniOrigin` | **OriginCopilot** *(Xuất nhập khẩu, Hải quan)* | Tính hàm lượng giá trị khu vực RVC cho C/O Form D/E/AK; Tra mã HS Code & thuế suất ưu đãi FTA; Tạo bộ hồ sơ đề nghị cấp C/O. |
| | `MiniGeo` | **GeoLocatorCopilot** *(Điều phối Logistics, CSKH)* | Tìm đại lý/xưởng dịch vụ gần tọa độ khách hàng nhất (`DealerLocator`); Tính cước & tuyến giao nhận tối ưu; Kiểm tra vùng phủ dịch vụ. |
| **Hóa đơn, Tài chính & Hợp đồng (9)** | `QinvoiceLite` | **InvoiceCopilot** *(Kế toán bán hàng, Kế toán thuế)* | Lập nháp & phát hành Hóa đơn điện tử TT78; Ký số XAdES-BES & kiểm định 12 tiêu chí Hilo; Lập thông báo sai sót `04/SS-HĐĐT`; Xuất bảng kê VAT `01-1/GTGT`. |
| | `MiniTVAN` | **TvanCopilot** *(Vận hành TVAN, Kế toán thuế)* | Tra cứu trạng thái truyền nhận mã CQT; Gửi lại thông điệp lỗi; Tạo Biên bản điều chỉnh/hủy/thay thế hóa đơn (PDF/DOCX); Giám sát hạn chứng thư số. |
| | `MiniAccounting` | **AccountingCopilot** *(Kế toán tổng hợp, Kế toán trưởng)* | Định khoản nhanh bút toán Nợ/Có tự cân đối; Kiểm tra số dư TK 111/112/131/331; Tính khấu hao TSCĐ tháng; Xuất CĐPS 6 cột & B01/B02/B03-DN. |
| | `MiniPay` | **PayOpsCopilot** *(Thủ quỹ, Đối soát thanh toán)* | Tạo mã VietQR thu tiền đơn hàng; Kiểm tra trạng thái giao dịch/hoàn tiền; Đối soát sao kê ngân hàng tự động; Chốt phiên quyết toán T+N. |
| | `MiniPricing` | **PricingCopilot** *(Pricing Analyst, Sales Manager)* | Tra cứu giá bán theo hạng/kênh/MOQ; Mô phỏng biên lợi nhuận trước khi giảm giá; So sánh giá đối thủ & cảnh báo phá giá; Tạo/duyệt yêu cầu ngoại lệ Deal Desk. |
| | `MiniReconcile` | **ReconcileCopilot** *(Kế toán công nợ, Đối soát 3PL)* | Chạy đối chiếu 3 chiều (Đơn – 3PL – Ngân hàng); Liệt kê các khoản lệch/quá hạn; Lập biên bản xác nhận công nợ PDF. |
| | `MiniContract` | **ContractCopilot** *(Pháp chế, Kinh doanh B2B)* | Tạo hợp đồng dịch vụ từ mẫu chuẩn `.docx`; Trình duyệt luồng ký tuần tự; Cảnh báo hợp đồng sắp hết hạn/gia hạn; Kiểm tra trạng thái ký các bên. |
| | `MiniSign` | **SignCopilot** *(Văn thư, Pháp chế, Lãnh đạo ký)* | Xem danh sách tài liệu chờ tôi ký; Khởi tạo phiên ký USB Token/HSM; Xác thực chữ ký số & chứng thư CKS. |
| | `MiniPromo` | **PromoCopilot** *(Trade Marketing, Brand Mgr)* | Kiểm tra mã khuyến mãi áp dụng được cho giỏ hàng; Giám sát tỷ lệ đốt ngân sách (Budget Burn); Tạo chiến dịch Voucher/Flash Sale mới. |
| **CSKH, Loyalty & Nhân sự (5)** | `MiniCSKH` | **CskhCopilot** *(Tổng đài viên, Trưởng nhóm CSKH)* | Mở Ticket khiếu nại & gán SLA; Tóm tắt hồ sơ khách 360°; Gợi ý kịch bản xử lý từ Knowledge Base; Cảnh báo Ticket sắp quá hạn SLA & giải cứu CSAT thấp. |
| | `MiniHCC` *(Đợt 3)* | **HccCareCopilot** *(Chuyên viên CSKH 72h, QL Chiến dịch Zalo)* | Lọc danh sách khách cần gọi chăm sóc sau 72h dịch vụ; Ghi nhận kết quả khảo sát VIN (`HCCDlsVINSurvey`); Gửi chiến dịch Zalo ZNS nhắc bảo dưỡng; Theo dõi No-Show. |
| | `MiniLoyalty` | **LoyaltyCopilot** *(CRM, Chăm sóc hội viên)* | Tra cứu hạng thẻ & điểm tích lũy khách hàng; Cộng/đổi điểm thưởng & voucher; Kiểm tra điểm sắp hết hạn; Xuất báo cáo phân bổ điểm. |
| | `MiniHR` | **HrCopilot** *(C&B, Tuyển dụng, Nhân viên)* | Tra cứu phép năm & tạo đơn xin nghỉ phép; Tính lương NET/GROSS, BHXH & thuế TNCN 2026; Xem lịch sử chấm công; Kiểm tra ứng viên đang phỏng vấn. |
| | `MiniForm` | **FormCopilot** *(Vận hành nội bộ, Hành chính)* | Tạo nhanh biểu mẫu quy trình duyệt; Lọc hồ sơ đang chờ tôi duyệt; Phê duyệt/Trả lại hồ sơ kèm ghi chú. |
| **Hạ tầng, SSO & Điều hành (6)** | `MiniSSO` | **SsoAdminCopilot** *(IT Security, Admin)* | Tìm tài khoản & phiên đang hoạt động; Khóa/mở khóa người dùng; Kiểm tra sức khỏe 38 dịch vụ trên Portal; Kiểm tra nhật ký đồng thuận NĐ 13/2023. |
| | `MiniRBAC` | **RbacGuardCopilot** *(Security Officer, Kiểm toán)* | Kiểm tra quyền hiệu lực của nhân sự X trên chức năng Y; Quét xung đột tách bạch nhiệm vụ (SoD); Tạo/duyệt yêu cầu cấp quyền tạm thời JIT. |
| | `MiniGate` | **GatewayCopilot** *(DevOps, Tích hợp API)* | Kiểm tra lưu lượng, độ trễ & tỷ lệ lỗi API; Cấp/thu hồi API Key đối tác; Kiểm tra giới hạn Rate-Limit. |
| | `MiniNotify` | **NotifyCopilot** *(Vận hành ZNS/SMS/Email)* | Gửi thông báo test theo mẫu ZNS/SMS/Email; Kiểm tra và gửi lại các tin lỗi trong Dead-Letter Queue (DLQ); Báo cáo chi phí & tiết kiệm cước ZNS. |
| | `PersonalOpsHub` | **PersonalOpsCopilot** *(Chủ sở hữu cá nhân)* | Tính dòng tiền ròng & Runway còn lại; Kiểm tra tiến độ ngưỡng thuế HKD 1 tỷ/năm (NĐ 141/2026); Cập nhật pipeline hợp đồng freelance. |
| | `MacroFlowAtlas` | **MacroCopilot** *(Nhà phân tích vĩ mô)* | Tóm tắt tín hiệu dòng tiền vĩ mô/lãi suất/tỷ giá; Chạy kịch bản mô phỏng sốc vĩ mô (Shock Simulator); Cập nhật danh mục theo dõi Watchlist. |

---

## TRỤ CỘT 3 — XÁC NHẬN ĐỒNG THUẬN LƯU THÔNG TIN CÁ NHÂN (NĐ 13/2023/NĐ-CP)

Áp dụng thống nhất trên **`MiniSSO` (Cổng đăng ký & đăng nhập tập trung cho 37 app nội bộ)**, **`MiniDMS` / `MiniTVAN` (nếu đăng nhập riêng)** và **`DropshipOpsVN` (Cổng Public độc lập)**:

### 3.1. Luồng Đăng ký Mới (Registration Consent Gate)
1. Form đăng ký (`Họ và tên`, `Email`, `Số điện thoại`, `Mật khẩu`, `Vị trí/Đơn vị`) bắt buộc có khối **Xác nhận Quyền riêng tư & Lưu trữ Dữ liệu**:
   - **`[x]` (Bắt buộc — khóa nút "Đăng ký" nếu chưa tick):** *"Tôi đồng ý cho hệ thống lưu trữ và sử dụng thông tin cá nhân (Họ tên, Email, Số điện thoại, Vai trò công việc và thông tin phiên đăng nhập) để khởi tạo tài khoản, xác thực đăng nhập một lần (SSO) và phục vụ vận hành nghiệp vụ theo Chính sách Bảo vệ Dữ liệu Cá nhân (NĐ 13/2023/NĐ-CP)."*
   - **`[ ]` (Tùy chọn):** *"Cho phép ghi nhớ phiên đăng nhập & tùy chỉnh giao diện (ngôn ngữ, bộ lọc, lịch sử hội thoại trợ lý AI) trên thiết bị này."*
   - Link **"Xem chi tiết Chính sách Lưu trữ Dữ liệu (v2026.1)"** mở modal liệt kê rõ: dữ liệu nào được lưu, lưu bao lâu, quyền tải xuống & quyền rút lại đồng thuận.
2. **Backend Validation (Cấm bypass từ API):** `POST /api/auth/register` **BẮT BUỘC** kiểm tra `dto.ConsentAccepted == true` — nếu `false` hoặc thiếu thì trả `400 Bad Request` (`"Bạn cần xác nhận đồng ý lưu trữ thông tin cá nhân trước khi đăng ký."`).
3. **Lưu vết bất biến (`UserConsentRecords`):** Lưu `UserId`, `Email`, `FullName`, `ConsentScope` (`profile_email_name_login`, `remember_preferences`), `PolicyVersion` (`2026.1`), `AcceptedAtUtc`, `IpAddress`, `UserAgent`, `RevokedAtUtc`.

### 3.2. Luồng Đăng nhập (Login Profile & Session Persistence)
- Khi user đăng nhập lần đầu (tài khoản cũ chưa có bản ghi đồng thuận `v2026.1`): hiện hộp thoại xác nhận đồng thuận 1 lần trước khi cấp phiên hoàn chỉnh.
- Checkbox **"Ghi nhớ tài khoản & lưu thông tin phiên đăng nhập"** ngay trên form Login (minh bạch về cookie `HttpOnly` và tự động điền Email lần sau nếu user cho phép).
- **Trung tâm Quyền riêng tư của tôi (`/privacy-consent` trên `MiniSSO` & `DropshipOpsVN`):** User có thể xem lại lịch sử mình đã đồng ý mục nào, tải về hồ sơ dữ liệu cá nhân (JSON/PDF), hoặc tắt/rút đồng thuận tùy chọn bất cứ lúc nào.

---

## TRỤ CỘT 4 — HỆ SINH THÁI TIỆN LỢI TỐI ĐA CHO MỌI NGƯỜI DÙNG (CONVENIENCE LAYER)

| Tính năng tiện lợi | Lợi ích trực tiếp cho mọi user |
|---|---|
| **1. Đăng nhập 1 lần (1-Click SSO) & App Switcher** | Đăng nhập 1 lần tại `MiniSSO`, chuyển mượt giữa 37 ứng dụng nội bộ không cần gõ lại mật khẩu (`DropshipOpsVN` giữ cách ly 1 chiều Public theo đúng quy tắc bảo mật). |
| **2. Trang chủ thông minh theo Vai trò (Role Home)** | Mở app lên là thấy ngay "Việc cần làm hôm nay" (đơn chờ duyệt, xe sắp giao, ticket sắp quá SLA, lịch hẹn hôm nay) + nút hành động 1 chạm thay vì phải lục 5 cấp menu. |
| **3. Trợ lý AI Chatbot hành động (Giọng nói / Gõ tự nhiên)** | Nhân viên bán hàng đi thị trường mở điện thoại, gõ 1 câu *"Tạo lịch lái thử Accent cho anh Hùng 0903... 9h sáng mai"* → bấm Xác nhận là xong, không cần điền 12 ô form! |
| **4. Mobile-First Responsive (`390×844` + `768×1024`)** | Menu trượt Hamburger mượt, bảng cuộn ngang không vỡ khung, nút bấm to dễ chạm bằng ngón cái, form xếp 1 cột `16px` không bị iOS tự zoom. |
| **5. Thanh tìm kiếm vạn năng `Ctrl+K` & Phím tắt** | Gõ 3 ký tự để nhảy thẳng tới bất kỳ danh mục Master, báo cáo, mã chứng từ hay lệnh Chatbot nào. |
| **6. 1-Click Xuất Excel / PDF / XML TT78 ở mọi nơi** | Mọi màn hình danh sách, chi tiết và cả khung chat Chatbot đều xuất được file `.xlsx`, `.pdf` tiếng Việt chuẩn, hoặc ký XML TT78 trong 1 chạm. |
| **7. Thông báo tức thời & Trung tâm Việc chờ duyệt** | Badge chuông thông báo đồng bộ từ `MiniNotify` / `MiniForm` / `MiniSign` giúp quản lý duyệt phiếu mọi lúc trên điện thoại. |

---

## LỘ TRÌNH TRIỂN KHAI TUẦN TỰ & SONG SONG TỐI ĐA

> Hiện **14 luồng `Model: pro`** của Đợt 1 & Đợt 2A đang chạy song song trên 23 repo đầu tiên. Toàn bộ phần mở rộng mới sẽ được ghép nối mượt mà thành **5 đợt khép kín**:

1. **Đợt 1 & Đợt 2A *(đang chạy — 14 luồng `Pro`)*:** Đóng sạch P1–P3 + 9/10 P0 sub-module và mở rộng Wave 2–3 cho 23 app đầu.
2. **Đợt 2B *(5 luồng `Pro` — bắn ngay khi Đợt 1/2A giải phóng slot)*:** Mở rộng Wave 2–3 + `PdfSharpCore` + Mobile Responsive cho 13 app còn lại (`MiniPay`, `MiniPricing`, `MiniPromo`, `MiniHR`, `MiniForm`, `MiniPIM`, `MiniOrigin`, `MiniNotify`, `MiniRBAC`, `MiniSSO`, `DropshipOpsVN`, `PersonalOpsHub`, `MacroFlowAtlas`).
3. **Đợt 3 *(2 luồng `Pro`)*:** Dựng mới **`MiniVeloca`** (`VinaCore Veloca` + `Veloca.iDealer` + `VelocaPortal`) và **`MiniHCC`** (`2025.1.HCC` CSKH 72h & Zalo MiniApp) chuẩn 100% Pure React + `PdfSharpCore` + Mobile `390×844` + Chatbot + Consent ngay từ đầu, cập nhật `MiniSSO /portal` lên **38 ứng dụng**.
4. **Đợt 4 — Khởi tạo `VinaCore.Platform` & Phủ sóng Toàn Hệ sinh thái (10–12 luồng `Pro` song song):**
   - **Bước 4.1:** Dựng bộ thư viện chuẩn `_platform/VinaCore.Core` (.NET 8) + `_platform/@vinacore/ui-kit` (React 18) + script đồng bộ `_platform/sync-platform.ps1`, bao gồm đầy đủ `VinaCopilotDrawer`, `CopilotEngine` + `VietnameseIntentParser`, `VinaConsentCheckbox` + `UserConsentRecord`, `VinaAppShell` Mobile `390×844`.
   - **Bước 4.2:** Tích hợp **Registration/Login Consent Checkbox NĐ 13/2023** vào `MiniSSO`, `MiniDMS`, `MiniTVAN`, `DropshipOpsVN` và các app có auth.
   - **Bước 4.3:** Phủ sóng **38 con Chatbot Hành động theo vai trò** (mỗi app có bộ `ICopilotTool` gọi dịch vụ & DB thật + Confirm-Before-Write + RBAC + Audit Log) VÀ **Mobile Responsive `390×844`** lên toàn bộ **38/38** ứng dụng.
5. **Đợt 5 — Cổng Kiểm định LIVE 38/38 (Render + Headless Chrome `1440×900` & `390×844`):**
   - Kiểm định `38/38` HTTP `200`, binary `.xlsx` (`PK`) & `.pdf` (`%PDF-`, 100% `PdfSharpCore`), test LIVE câu lệnh Chatbot thực thi & Confirm Card, test LIVE Registration Consent Checkbox (chặn khi chưa tick, lưu vết khi đã tick), và mở xem ảnh Chrome ở **cả 2 viewport Desktop `1440×900` + Mobile `390×844`**.

---

### Điểm cần dj xác nhận để chốt cấu hình trước khi vào Đợt 4
1. **Chế độ AI cho 38 Chatbot:** Mặc định chạy **Hybrid Engine (Bộ hiểu tiếng Việt nội bộ hoạt động 100% không cần API key trả phí + tự động nâng cấp lên Gemini/OpenAI nếu dj cấu hình biến `LLM_API_KEY` trên Render)** — dj đồng ý phương án này chứ?
2. **Đặt tên thương hiệu bộ thư viện chuẩn:** Dùng **`VinaCore.Core`** (Backend .NET 8) và **`@vinacore/ui-kit`** (Frontend React 18), hay dj muốn đặt tên riêng khác (ví dụ tên thương hiệu riêng của dj)?
3. **Phạm vi Consent Checkbox:** Ngoài **bắt buộc tick** khi Đăng ký tài khoản mới (Email, Họ tên, SĐT, thông tin phiên login), có muốn thêm 1 checkbox **tùy chọn** *"Ghi nhớ tùy chỉnh giao diện & lịch sử hội thoại trợ lý AI"* như thiết kế ở mục 3.1 không?
