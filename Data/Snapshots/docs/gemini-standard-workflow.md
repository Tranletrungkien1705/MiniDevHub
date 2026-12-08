---
description: Quy trình chuẩn bắt buộc cho toàn bộ các phiên chat về hệ sinh thái 36 Web Mini/Ops (100% React SPA, Cấm HTML tĩnh/iframe, Đầy đủ Master, PDF/XLSX/XML sống, Quét 10 luồng, Kiểm định Live Chrome trước khi báo Done).
---

# QUY TRÌNH CHUẨN BẮT BUỘC — HỆ SINH THÁI WEB MINI (ALL CHATS MUST FOLLOW)

Mọi phiên chat làm việc trên hệ sinh thái 36 ứng dụng (`DropshipOpsVN`, `PersonalOpsHub`, `MacroFlowAtlas`, `QinvoiceLite`, `MiniHTC` và toàn bộ 31 app `Mini*` tại `D:\VinaCore\_labs\`) **BẮT BUỘC** tuân thủ tuyệt đối các nguyên tắc dưới đây. Không có ngoại lệ.

---

## 1. BẮT BUỘC 100% REACT SPA — CẤM HTML TĨNH, CẤM RAZOR UI, CẤM IFRAME HTML
- **Kiến trúc duy nhất được phép cho UI người dùng**: **React SPA (`clientapp/` — Vite + React)** biên dịch bundle ra `wwwroot/` (chỉ có 1 file shell `wwwroot/index.html` nạp bundle React).
- **TUYỆT ĐỐI CẤM**:
  - **Cấm** tạo hoặc duy trì ứng dụng giao diện bằng HTML/JS thuần (`wwwroot/*.html`, `wwwroot/parity/*.html`, `wwwroot/pages/*.html`) để hiển thị cho người dùng.
  - **Cấm** dùng `<iframe src="...html">` để nhúng màn hình nghiệp vụ / màn hình Master / màn hình legacy vào React. Mọi màn hình (kể cả hàng trăm màn hình đối chiếu 1:1 từ dự án cũ) phải render trực tiếp bằng **React component** (ví dụ: React data-driven `<ParityScreenPage screenCode={...} />` đọc schema/metadata từ JSON/API và render bảng, form modal Thêm/Sửa, tìm kiếm, phân trang, nút xuất Excel/PDF hoàn toàn bằng React!).
  - **Cấm** dùng Razor View `.cshtml` làm giao diện người dùng cuối — mọi màn hình của các app còn sót Razor (`MiniDMS`, `MiniShowroom`, `MiniInsurance`, v.v.) hoặc còn sót HTML thuần (`MiniSales`, `MiniBooking`, `MiniForm`, `MiniPay`, `MiniPricing`, `MiniParts`, `MiniRBAC`, `MiniVehicle`, v.v.) **phải chuyển 100% sang React SPA**.
- **Luôn dọn bundle cũ trước khi build**: xóa sạch `wwwroot/assets/index-*` cũ trước khi chạy `npm run build` để tránh tồn đọng file rác.

---

## 2. ĐẦY ĐỦ MÀN HÌNH MASTER TRỰC QUAN — KHÔNG GIẤU, KHÔNG RÚT GỌN
- Toàn bộ bảng danh mục **Master Data** của từng ứng dụng/dự án gốc phải hiển thị **trực tiếp, rõ ràng trong Sidebar / Navigation chính** (chia nhóm nghiệp vụ khoa học, có ô lọc nhanh).
- Mỗi màn hình Master trong React **BẮT BUỘC** có đủ:
  1. **Đầy đủ cột nghiệp vụ thật 1:1** theo dữ liệu gốc (cấm dùng màn hình stub 3–4 cột `Mã / Tên / Trạng thái` chung chung).
  2. **CRUD thật xuống DB** (PostgreSQL Neon / SQLite — Thêm, Sửa, Xóa, Validate đầy đủ, có Toast báo kết quả).
  3. **Tìm kiếm + Lọc + Phân trang bắt buộc** (`15 / 25 / 50 dòng/trang`, hiển thị `Trang X / Y · Tổng N bản ghi`).
  4. **Nút `Xuất Excel (.xlsx)` & `In / Tải PDF`** ngay trên thanh công cụ của màn hình đó.

---

## 3. XUẤT EXCEL (`.xlsx`), PDF TIẾNG VIỆT (`.pdf`) & XML TT78 / HILO HIỆN NGAY TRANG CHỦ
- **Vị trí bắt buộc**: Mọi ứng dụng (**36/36**) phải hiển thị nút **`Xuất Excel (.xlsx)`** và **`In / Tải PDF`** **NGAY TRÊN THANH CÔNG CỤ ĐẦU TRANG CHỦ / HEADER CHÍNH** (nhìn thấy ngay trong 1 giây khi mở web, không được giấu trong tab con) **VÀ** trên từng màn hình danh sách/chi tiết.
- **Chất lượng file xuất thật**:
  - **Excel (`.xlsx`)**: Binary thật (`PK` — `ClosedXML` hoặc `EPPlus`), bảng có header đậm, auto-fit cột, định dạng số/tiền tệ chuẩn Việt Nam, không lỗi font.
  - **PDF (`.pdf`)**: Binary thật (`%PDF-`) với font Unicode tiếng Việt chuẩn trên Linux Docker (`apt-get install -y --no-install-recommends libfontconfig1 fonts-dejavu-core` trong `Dockerfile`, font `DejaVu Sans`).
  - **Chống OOM trên Render Free 512MB**: Với app lớn nhiều code/entity (như `MiniHTC`), **BẮT BUỘC** dùng bộ dựng PDF thuần managed C# **`PdfSharpCore`** (`0 MB` native SkiaSharp) + cấu hình `Dockerfile` (`DOTNET_PROCESSOR_COUNT=1`, `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=0x10000000`, `DOTNET_TieredPGO=0`) để tuyệt đối không chết container (`502/503`) khi in PDF liên tiếp.
- **Chuẩn Hóa đơn điện tử TT78 2.1.0 + XAdES-BES + Hilo CQT**:
  - Mọi app liên quan Hóa đơn / Thuế / Thương mại (`QinvoiceLite`, `MiniTVAN`, `DropshipOpsVN`, `PersonalOpsHub`) phải hiển thị nút **`XML TT78 / Hilo`** ngay trên thanh công cụ chính & từng dòng chứng từ/hóa đơn.
  - XML phải đạt đủ tiêu chí TT78 2.1.0: `<TgTTTBChu>` đọc số thành chữ tiếng Việt chuẩn, đủ thẻ `<NMua>`, ký số `XAdES-BES`, có modal xem XML + kiểm định 11–12 tiêu chí + test đẩy Hilo UAT (`*.hilo.com.vn`).

---

## 4. CHẤT LƯỢNG DỮ LIỆU, GÓC NHÌN ĐA CHIỀU & UI/UX HOÀN HẢO (`1440×900`)
- **Đa chiều, không phiến diện**: Mọi màn hình phân tích kinh doanh / giá vốn / sourcing phải đối chiếu đa nguồn (`1688`, `Taobao/Douyin`, `TikTok Shop VN`, `Shopee VN`, `Tổng kho VN`), có đối chiếu giá đối thủ thực, chi phí hoàn COD, phí sàn, thuế 2026 và cảnh báo bẫy giá.
- **UI/UX thoáng, sạch, chuẩn Enterprise & Mobile Responsive (`1440×900` + `390×844`)**:
  - Kiểm tra bắt buộc ở **CẢ 2 kích thước**: Desktop `1440×900` VÀ Mobile `390×844` (`isMobile: true`): **không tràn ngang** (`scrollWidth <= clientWidth`), không chồng lấn chữ/nút, khoảng trắng thoáng, phân cấp trực quan rõ ràng.
  - **Chuẩn Mobile Responsive bắt buộc (`<= 1024px` & `<= 768px`)**:
    - Sidebar chuyển sang **Mobile Slide-Over Drawer** (nút Hamburger `☰` ở góc trái + backdrop mờ + tự đóng khi chọn mục, cấm để sidebar cố định 240px ép nội dung lệch).
    - Topbar/Toolbar gọn gàng trên mobile (tab & nút `Excel`/`PDF`/`XML` bọc gọn hoặc cuộn ngang có kiểm soát, không vỡ chiều cao, không đè chữ).
    - Mọi grid KPI/biểu đồ tự co về 1–2 cột trên mobile (`minmax(0, 1fr)`), mọi bảng `<table>` bọc trong khung cuộn ngang nội bộ (`overflow-x: auto; max-width: 100%`), mọi Modal/Form `max-width: calc(100vw - 24px); max-height: 90dvh; overflow-y: auto`, ô input `font-size >= 16px` tránh iOS tự zoom.
  - Mọi bảng dữ liệu có > 10 bản ghi **bắt buộc phân trang** (không đổ tràn hàng trăm dòng ra 1 trang).
  - Không có nút chết (`dead link`), không có tab rỗng, không nuốt lỗi âm thầm (`catch {}` mà không hiện thông báo).
- **Dữ liệu thật & Cold-Start nhanh**:
  - Endpoint `/healthz` trả về `200 OK` tức thì (không bị block bởi DB seeding; seed PostgreSQL chạy nền an toàn).
  - Đăng nhập SSO/Auth mượt, không xả lỗi `401`/`500` ra Console khi vừa mở trang.

---

## 5. QUY TRÌNH QUÉT 10 LUỒNG SONG SONG (MULTI-STREAM AUDIT)
Khi kiểm tra, nâng cấp hoặc đánh giá chất lượng toàn hệ sinh thái 36 app, **BẮT BUỘC chia tối thiểu 10 luồng song song độc lập** (3–4 app/luồng, riêng `MiniHTC` 1 luồng riêng) để quét đủ **8 tiêu chí hoàn hảo**:
1. **React Purity**: Có còn file `.html` UI tĩnh, `.cshtml` UI, hay `<iframe>` nhúng HTML không?
2. **Master Completeness**: Đủ bảng Master ở sidebar, đủ cột nghiệp vụ, CRUD thật, tìm kiếm + phân trang?
3. **Export Visibility & Binary**: Nút `Excel (.xlsx)`, `PDF`, `XML TT78/Hilo` có hiện ngay trang chủ & từng bảng không? API live có trả `200 OK` + magic bytes `PK` / `%PDF-` / `<HDon` không?
4. **UI/UX Live `1440×900`**: Chụp & mở xem trực tiếp ảnh Headless Chrome — kiểm tra tràn ngang, chen lấn, font tiếng Việt, `0 console error`, `0 pageerror`, `0 HTTP >= 400`.
5. **Auth & Health**: Login hoạt động chuẩn, `/healthz` nhanh, `UseForwardedHeaders` chuẩn proxy Render.
6. **Data & API Realness**: Dữ liệu nối DB thật, không stub/hardcode giả, đối chiếu đa chiều không phiến diện.
7. **Security & Brand Hygiene**: `0` chuỗi `LegacySource` / `LegacyCore` trong toàn bộ UI/PDF/Excel/XML; `0` lộ secret/API key/mật khẩu thật; SQL parameterized an toàn.
8. **Render Free 512MB Resilience**: Build chuẩn `-p:LangVersion=12.0`, chạy mượt không OOM khi in PDF/Excel liên tiếp.

---

## 6. CỔNG KIỂM ĐỊNH BẮT BUỘC TRƯỚC KHI BÁO "DONE"
Không bao giờ báo hoàn thành chỉ dựa trên suy đoán hay chỉ build local. Phải đủ **5 bước xác nhận thực tế**:
1. `npm run build` trong `clientapp/` (sau khi xóa `wwwroot/assets/index-*` cũ) → **0 lỗi**.
2. `dotnet build -c Release -p:LangVersion=12.0` → **0 lỗi** & `dotnet test` → **100% PASS**.
3. `git status` sạch file rác (`*.db`, log tạm), commit rõ ràng, push đúng nhánh (`master`, riêng `MiniDMS` là `main`).
4. Đợi Render deploy LIVE xong, gọi HTTP trực tiếp lên URL thật kiểm tra `200 OK` + binary `PK` / `%PDF-` / `<HDon` + mở xem trực tiếp file PDF sinh từ Render Linux để kiểm tra dấu tiếng Việt.
5. Chạy Headless Chrome ở **cả 2 viewport**: Desktop `1440×900` VÀ Mobile `390×844` (`isMobile: true`) trên URL LIVE, mở xem ảnh chụp màn hình bằng mắt (`read_file`), xác nhận `0 pageerror`, `0 lỗi HTTP`, `scrollWidth <= clientWidth` trên cả Desktop & Mobile, đủ nút PDF/Excel/XML/Master và menu Drawer mượt trên điện thoại.

---

## 7. THƯ VIỆN CHUẨN DÙNG CHUNG (`VinaCore.Core` .NET 10 + `@vinacore/ui-kit` React 19), CHATBOT AI THEO VAI TRÒ & ĐỒNG THUẬN NĐ 13/2023
- **Bộ thư viện chuẩn bắt buộc**: Toàn bộ hệ sinh thái dùng chung chuẩn từ `D:\VinaCore\_labs\_platform\` gồm **`VinaCore.Core`** (Backend `.NET 10`, multi-target `net10.0;net8.0` khi tương thích) và **`@vinacore/ui-kit`** (Frontend React bản mới nhất `19.3.1+`, Mobile Responsive `390×844`).
- **Chatbot AI Hành động riêng cho từng hệ thống**:
  - Mỗi web app bắt buộc có **1 con Chatbot riêng** gắn với vai trò công việc (`Sales`, `Warehouse`, `Accountant`, `ServiceAdvisor`, `Dealer`, `CSKH`, `HR`, `DropshipManager`, `Admin`...).
  - Engine AI hỗ trợ **Gemini (`GEMINI_API_KEY`) & OpenAI (`OPENAI_API_KEY`)** theo cấu hình `AI_PROVIDER=gemini|openai|auto` với native Function Calling, kèm bộ định tuyến tiếng Việt dự phòng khi chưa gắn key để luôn thực thi được nghiệp vụ thật.
  - Mọi hành động ghi/tạo/duyệt (tạo đơn hàng, đặt lịch lái thử, duyệt phiếu...) **bắt buộc qua kiểm tra phân quyền RBAC + Thẻ Xác nhận (Confirm Card) + Audit Log**.
- **Checkbox Đồng thuận Dữ liệu Cá nhân 2 mức (NĐ 13/2023/NĐ-CP)**:
  - **Mức 1 (Bắt buộc — khóa nút Đăng ký ở cả UI và Backend `400` nếu chưa tick):** Xác nhận đồng ý lưu Họ tên, Email, SĐT, vai trò và thông tin phiên đăng nhập.
  - **Mức 2 (Tùy chọn):** Đồng ý ghi nhớ tùy chỉnh giao diện & lịch sử hội thoại Chatbot AI.
  - Mọi bản ghi đồng thuận lưu bất biến kèm phiên bản chính sách (`v2026.1`), thời điểm UTC, IP/User-Agent.

- **Cổng Tài liệu & Lịch sử Dev (`MiniDevHub`)**: Toàn bộ tài liệu kiến trúc, báo cáo kiểm toán, 36 blueprint nghiệp vụ, lịch sử commit của tất cả repo và **lịch sử thay đổi bộ thư viện chuẩn `_platform/` (`VinaCore.Core` & `@vinacore/ui-kit`)** được đồng bộ và hiển thị trực quan tại ứng dụng **`MiniDevHub`** (`D:\VinaCore\_labs\MiniDevHub`) qua script `sync-devhub-snapshot.ps1` sau mỗi đợt nâng cấp.

---

## 8. NGUYÊN TẮC BẢO MẬT & TRUNG THỰC
- **Cấm tuyệt đối** xuất hiện chuỗi `LegacySource` hoặc `LegacyCore` trên giao diện web, PDF, Excel, XML, hay tiêu đề trình duyệt.
- **Cấm tuyệt đối** in `RENDER_API_KEY`, `REDIS_URL`, mật khẩu DB hay bất kỳ secret nào ra phản hồi, log hoặc commit git.
- **Trung thực tuyệt đối**: Mọi phần trăm hoàn thành phải trích xuất từ kết quả chạy máy thật & quét live thật. Thiếu mục nào, app nào còn HTML/Razor/iframe hay lỗi nào phải báo thẳng danh sách chính xác và lên kế hoạch sửa dứt điểm đến 100%.
