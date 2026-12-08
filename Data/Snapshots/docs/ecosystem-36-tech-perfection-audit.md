# BÁO CÁO QUÉT SÂU 10 LUỒNG — TOÀN BỘ 36/36 WEB MINI/OPS (TECHNICAL & REACT PURITY MATRIX)

> Kiểm toán độc lập song song trên **10 luồng** (mã nguồn thực + Render LIVE + Headless Chrome `1440×900`) theo 8 tiêu chí hoàn hảo tại [mini-web-perfection.md](file:///C:/Users/PC/.gemini/config/rules/mini-web-perfection.md).

---

## 1. Bức tranh sự thật toàn hệ sinh thái (36/36 Web)

| Phân loại Kiến trúc UI | Số app | Danh sách chính xác | Trạng thái |
|---|---:|---|---|
| **100% Pure React SPA** *(0 `.html` phụ, 0 `.cshtml`, 0 `<iframe>`)* | **4 / 36** | `DropshipOpsVN`, `PersonalOpsHub`, `MacroFlowAtlas`, `MiniSSO` *(vừa chuyển `/portal` & `/customer` sang React ở `e3696f2`, còn 7 Razor Auth views cần gỡ)* | Đạt chuẩn React SPA *(cần bổ sung nghiệp vụ sâu + gỡ 7 Razor Auth ở MiniSSO)* |
| **React SPA nhưng còn file `.html` tĩnh / `<iframe>` / Razor `.cshtml` tồn đọng** | **24 / 36** | `QinvoiceLite` *(210 `.html` thừa)*, `MiniHTC` *(1.601 `<iframe>` HTML)*, `MiniWMS` *(18 `.html`/223 `.cshtml`)*, `MiniStamp` *(214 `.html`/291 `.cshtml`)*, `MiniContract` *(110 `.html`/142 `.cshtml`)*, `MiniTVAN` *(125 `.html`/150 `.cshtml`)*, `MiniPIM` *(12 `.html`/33 `.cshtml`/1 `<iframe>`)*, `MiniTrace` *(41 `.html`/53 `.cshtml`)*, `MiniDMS` *(928 `.cshtml`/3 `.html`/1 `<iframe>`)*, `MiniService` *(170 `.html`/10 `.cshtml`)*, `MiniLoyalty` *(89 `.cshtml`/3 `.html`)*, `MiniGate` *(90 `.cshtml`/3 `.html`)*, `MiniMobile` *(1 `.html`)*, `MiniCSKH` *(98 `.cshtml`)*, `MiniAccounting` *(12 `.cshtml`)*, `MiniShowroom` *(10 `.cshtml`/1 `.html`)*, `MiniInsurance` *(10 `.cshtml`)*, `MiniHR` *(10 `.cshtml`)*, `MiniGeo` *(6 `.cshtml`)*, `MiniOrigin` *(12 `.cshtml`)*, `MiniNotify` *(8 `.cshtml`)*, `MiniPromo` *(9 `.cshtml`)*, `MiniReconcile` *(10 `.cshtml`)*, `MiniSign` *(9 `.cshtml`)* | **Bắt buộc dọn sạch 100% `.html`/`.cshtml`/`<iframe>` sang React thuần** |
| **0% React — Vanilla HTML/JS thuần (`wwwroot/index.html`)** | **8 / 36** | `MiniSales` *(859L)*, `MiniVehicle` *(1.605L)*, `MiniBooking` *(890L)*, `MiniParts` *(761L)*, `MiniPay` *(902L)*, `MiniPricing` *(702L)*, `MiniForm` *(1.077L)*, `MiniRBAC` *(1.358L)* | **Bắt buộc viết lại 100% sang React SPA (`clientapp/` Vite + React)** |

> [!CAUTION]
> **4 lỗ hổng Bảo mật & Thương hiệu nghiêm trọng được 10 luồng quét phát hiện (ưu tiên xử lý ngay):**
> 1. **`MiniSSO`**: `ApiV1Controller` chưa gắn `[Authorize]` → `/api/v1/users` & `/api/v1/clients` bị mở công khai!
> 2. **`MiniLoyalty`**: Chuỗi bị cấm **`[REDACTED_LEGACY_CRED]`** hardcoded trong `LoginPage.jsx`, `SysUserPortController.cs` & `Seeder.cs`!
> 3. **`MiniPIM` & `MiniCSKH` & `MiniGate`**: `MiniPIM/Services/PlatformPortalService.cs` trả chuỗi `LegacySource` / `@legacy-source.local` ra API live; `MiniCSKH/Data/Seeder.cs` seed 11 bản ghi chứa `LegacySource` / `OS_LEGACY`; `MiniGate` còn route `/LegacyUI`.
> 4. **`MiniPay`, `MiniPricing`, `MiniForm`, `MiniRBAC`**: Một số endpoint `/api/reconcile/*`, `/api/import/*`, `/api/orgs/register` thiếu `.RequireAuthorization()`.

---

## 2. Bảng điểm chi tiết 36/36 ứng dụng (10 luồng quét)

| # | Luồng | App | Điểm | Kiến trúc hiện tại | Lỗi UI/UX Live `1440×900` & Dữ liệu | Việc bắt buộc để đạt 10/10 |
|---:|:---:|---|---:|---|---|---|
| 1 | 01 | **DropshipOpsVN** | **9.3** | `PURE_REACT` *(Wave 1-2 vừa push `4daac48`: 10 Master + 8 Reports + `/healthz`)* | 0 lỗi Chrome; cần tiếp Wave 3–5 theo [dropship_public_deep_operations_v2.md](file:///C:/Users/PC/.gemini/antigravity-cli/brain/61b67d71-820d-4929-88d5-3ae24c14c812/dropship_public_deep_operations_v2.md) | Triển khai Wave 3–5 vận hành sâu + chuyển `PdfSharpCore` |
| 2 | 01 | **PersonalOpsHub** | **8.8** | `PURE_REACT` *(2 `srcDoc` iframe preview mail)* | 0 lỗi Chrome; `/healthz` chưa tách trước fallback | Thêm `/healthz` JSON; thay `srcDoc` preview bằng React |
| 3 | 01 | **MacroFlowAtlas** | **8.4** | `PURE_REACT` | Thiếu phân trang `15/25/50` ở `ProductDock` & thiếu CRUD Edit/Delete | Thêm `PaginationBar` + Master CRUD + `/healthz` |
| 4 | 01 | **QinvoiceLite** | **7.2** | React + **210 `.html` thừa** | Thiếu nút `XML TT78 / Hilo` ngay Dashboard `/`; bảng Master cắt còn 8 cột; thiếu `UseForwardedHeaders` & `MapFallbackToFile` | Xóa 210 `.html`, gắn nút XML ở `/`, bỏ cắt 8 cột, đổi CSS `legacy-ui-*` → `qi-*` |
| 5 | 02 | **MiniHTC** | **5.8** | React + **1.601 `<iframe>` HTML** | Dashboard kẹt `0 SO/0 ĐL` do 19 call trước auth (19 lỗi `401`) & không nghe sự kiện `auth-changed`; F5 bị `404` thiếu `MapFallbackToFile` | Thay 1.601 `<iframe>` bằng React `<ParityScreenRenderer>` + `<LegacyScreenRenderer>`; fix auth-gated Dashboard & `MapFallbackToFile` |
| 6 | 03 | **MiniWMS** | **7.0** | React + 18 `.html` + 223 `.cshtml` | Bảng Master cắt 8 cột, `pageSize=15` cố định; thiếu `UseForwardedHeaders`; 4 hit `LegacySource` trong C# | Xóa `.html`/`.cshtml`, bỏ cắt cột, thêm `15/25/50`, dọn `LegacySource` |
| 7 | 03 | **MiniStamp** | **6.8** | React + 214 `.html` + 291 `.cshtml` | `pageSize=15` cố định; `/Verify` dùng Razor; 12 hit `LegacySource` backend | Xóa `.html`/`.cshtml`, chuyển `/Verify` sang React, dọn `LegacySource` |
| 8 | 03 | **MiniContract** | **6.9** | React + 110 `.html` + 142 `.cshtml` | **Top-bar cắt chữ `Tất cả Màn hình 1` & ẩn `Báo cáo (14)` ở 1440px**; 74 hit `.legacy-ui-*` | Fix CSS top-bar 1440px, xóa `.html`/`.cshtml`, chuyển `/ESign/CustomerSign` sang React |
| 9 | 04 | **MiniTVAN** | **6.5** | React + 125 `.html` + 150 `.cshtml` | XML TT78 là `PBan 2.0.1` chưa có `<Signature>` XAdES-BES & chưa có nút XML ở header; `ScreensDirectory` chưa phân trang | Xóa `.html`/`.cshtml`, nâng cấp XML TT78 2.1.0 + XAdES-BES + Hilo UAT |
| 10 | 04 | **MiniPIM** | **6.0** | React + **1 `<iframe>`** + 12 `.html` + 33 `.cshtml` | **API live `/api/v1/portal/{about,contact}` trả chuỗi `LegacySource`/`@legacy-source.local`** | Gỡ `<iframe>`, xóa `.html`/`.cshtml`, xóa sạch `LegacySource` khỏi `PlatformPortalService.cs` |
| 11 | 04 | **MiniTrace** | **7.5** | React + 41 `.html` + 53 `.cshtml` | Link `/Trace` mở trang Razor thay vì React | Xóa `.html`/`.cshtml`, chuyển `/Trace` sang React, thêm `UseForwardedHeaders` |
| 12 | 05 | **MiniDMS** | **5.5** | React + **928 `.cshtml`** + 3 `.html` + 1 `<iframe>` | `/` redirect sang Razor `/Account/Login`; **top-bar cắt `Tài chính`/`Master`/`Báo cáo` ở 1440px**; thiếu nút Excel/PDF ở Master subpage | Chuyển Login/Register sang React, xóa 928 `.cshtml`, fix top-bar 1440px |
| 13 | 05 | **MiniService** | **6.5** | React + **170 `.html`** + 10 `.cshtml` | **Top-bar chồng chéo cắt `Danh mục Master (110)` & ẩn `Báo cáo (52)`**; 98 hit `.legacy-ui-*` | Xóa 170 `.html`/10 `.cshtml`, fix top-bar 1440px, bỏ cắt 8 cột |
| 14 | 05 | **MiniLoyalty** | **6.0** | React + 89 `.cshtml` + 3 `.html` | **Hardcode `[REDACTED_LEGACY_CRED]`**; top-bar ẩn `Báo cáo`; KPI Dashboard kẹt `…` >5s | Xóa `[REDACTED_LEGACY_CRED]`, sửa KPI Dashboard, xóa `.cshtml`/`.html`, fix top-bar |
| 15 | 06 | **MiniGate** | **6.5** | React + 90 `.cshtml` + 3 `.html` | Tab thứ 5 top-bar bị cắt còn `"Quản"`; route `/LegacyUI` | Xóa `.cshtml`/`.html`, đổi route `/LegacyUI`, fix top-bar 1440px |
| 16 | 06 | **MiniMobile** | **8.2** | React + 1 `.html` (`screens/index.html`) | Clean 1440px; còn badge `port 1:1 Index.cshtml` & sync seed | Xóa `screens/index.html`, thêm `UseForwardedHeaders` + background seed |
| 17 | 06 | **MiniCSKH** | **6.4** | React + 98 `.cshtml` | **Top-bar ẩn `Danh mục & Báo cáo`**; `ReportsHubPage` đổ JSON thô; **`Seeder.cs` seed `LegacySource` vào DB** | Xóa `LegacySource` trong Seeder, làm UI chuẩn cho Reports, fix top-bar, xóa `.cshtml` |
| 18 | 06 | **MiniAccounting** | **6.8** | React + 12 `.cshtml` | Thiếu phân trang Sổ nhật ký & Tài khoản; Tài khoản chỉ đọc; sync seed | Xóa 12 `.cshtml`, thêm phân trang + Master CRUD + background seed |
| 19 | 07 | **MiniShowroom** | **7.5** | React + 10 `.cshtml` + `giao-xe.html` | Thiếu phân trang, thiếu Edit/Delete, 1 lỗi 404 `/favicon.ico` | Xóa `.cshtml`/`giao-xe.html`, thêm phân trang + CRUD + `UseForwardedHeaders` |
| 20 | 07 | **MiniInsurance** | **7.5** | React + 10 `.cshtml` | Sidebar còn link `/Policy` mở Razor MVC; thiếu phân trang & Edit/Delete | Xóa `.cshtml` & link `/Policy`, thêm phân trang + CRUD + `UseForwardedHeaders` |
| 21 | 07 | **MiniSales** | **5.5** | **0% React** (`859L` HTML thuần) | Thiếu phân trang & Master Model/Đại lý; sync seed | **Viết lại 100% sang React SPA (`clientapp/`)** + phân trang + Master |
| 22 | 07 | **MiniVehicle** | **5.0** | **0% React** (`1.605L` HTML thuần) | Thiếu nút Excel/PDF ở top-bar chính; thiếu phân trang; cold-start `44.2s` | **Viết lại 100% sang React SPA (`clientapp/`)** + top-bar export + bg seed |
| 23 | 08 | **MiniBooking** | **5.5** | **0% React** (`890L` HTML thuần) | Thiếu phân trang; Bays/KTV/Care thiếu Edit/Delete; sync seed | **Viết lại 100% sang React SPA (`clientapp/`)** + phân trang + CRUD |
| 24 | 08 | **MiniParts** | **5.5** | **0% React** (`761L` HTML thuần) | **Nhãn trục X biểu đồ cột chồng nhau**; thiếu phân trang & Delete Parts | **Viết lại 100% sang React SPA (`clientapp/`)** + sửa chart + phân trang |
| 25 | 08 | **MiniHR** | **6.5** | React + 10 `.cshtml` | **Biểu đồ 11 phòng ban chồng chữ nặng**; thiếu phân trang, SSO & `UseForwardedHeaders` | Xóa 10 `.cshtml`, sửa chart, thêm phân trang + SSO + `UseForwardedHeaders` |
| 26 | 08 | **MiniGeo** | **7.5** | React + 6 `.cshtml` | Thiếu phân trang 34 Tỉnh/40 Phường/63 ĐV cũ; thiếu `UseForwardedHeaders` | Xóa 6 `.cshtml`, thêm phân trang `15/25/50` + `UseForwardedHeaders` |
| 27 | 09 | **MiniPay** | **6.0** | **0% React** (`902L` HTML/JS thuần) | Thiếu phân trang/tìm kiếm; `MÃ GD` bị xuống 3 dòng; `/api/reconcile/*` & `/api/import/*` thiếu auth | **Viết lại 100% sang React SPA (`clientapp/`)** + khóa auth + phân trang |
| 28 | 09 | **MiniPricing** | **6.2** | **0% React** (`702L` HTML/JS thuần) | Thiếu phân trang/tìm kiếm; `/api/orgs/register` thiếu auth | **Viết lại 100% sang React SPA (`clientapp/`)** + khóa auth + phân trang |
| 29 | 09 | **MiniForm** | **5.5** | **0% React** (`1.077L` HTML thuần) | **16 nhãn trục X biểu đồ chồng nhau**; thiếu UI Sửa form; `/api/import/*` thiếu auth | **Viết lại 100% sang React SPA (`clientapp/`)** + sửa chart + khóa auth |
| 30 | 09 | **MiniRBAC** | **5.6** | **0% React** (`1.358L` HTML thuần) | **Nhãn trục X biểu đồ chồng nhau**; ô tìm kiếm mất focus khi gõ; `/api/orgs/register` thiếu auth | **Viết lại 100% sang React SPA (`clientapp/`)** + sửa chart + khóa auth |
| 31 | 10 | **MiniOrigin** | **6.5** | React + 12 `.cshtml` | Route `/trace` va chạm Razor (404); thiếu phân trang & `PUT`/`DELETE` | Xóa `.cshtml`, `BrowserRouter`, phân trang + CRUD + `UseForwardedHeaders` |
| 32 | 10 | **MiniNotify** | **6.5** | React + 8 `.cshtml` | **Dòng 1 JSON preview tràn đè sang cột `NHÀ CUNG CẤP`**; thiếu phân trang 27 dòng | Sửa CSS `text-overflow`, xóa `.cshtml`, phân trang + `UseForwardedHeaders` |
| 33 | 10 | **MiniPromo** | **6.5** | React + 9 `.cshtml` | Route `/play` va chạm Razor (404); thiếu phân trang & `PUT`/`DELETE` | Xóa `.cshtml`, `BrowserRouter`, phân trang + CRUD + `UseForwardedHeaders` |
| 34 | 10 | **MiniReconcile** | **6.0** | React + 10 `.cshtml` | Route `/aging` va chạm Razor (404); thiếu trang React `/aging` & phân trang | Xóa `.cshtml`, thêm trang React `/aging`, phân trang + `UseForwardedHeaders` |
| 35 | 10 | **MiniSign** | **6.5** | React + 9 `.cshtml` | Route `/verify` va chạm Razor (404); thiếu phân trang & `PUT`/`DELETE` | Xóa `.cshtml`, `BrowserRouter`, phân trang + CRUD + `UseForwardedHeaders` |
| 36 | 10 | **MiniSSO** | **5.0** | React `/portal` + `/customer` vừa push `e3696f2`; còn 7 `.cshtml` Auth | **CRITICAL: `ApiV1Controller` thiếu `[Authorize]`**; thiếu UI Licenses & phân trang | **Gắn `[Authorize]` ngay cho `ApiV1Controller`**, chuyển Login/Consent sang React, thêm Licenses UI |

---

## 3. Lộ trình tổng thể đạt 10/10 trên cả 36/36 Web (Kết hợp 10 luồng kỹ thuật + 36 luồng nghiệp vụ Ultra Pro)

1. **Ưu tiên 0 — Vá Bảo mật & Thương hiệu khẩn cấp** (`MiniSSO [Authorize]`, `MiniLoyalty [REDACTED_LEGACY_CRED]`, `MiniPIM/MiniCSKH LegacySource`, `MiniPay/Pricing/Form/RBAC auth`).
2. **Ưu tiên 1 — Chuyển 8 app 0% React sang 100% React SPA (`clientapp/`)**: `MiniSales`, `MiniVehicle`, `MiniBooking`, `MiniParts`, `MiniPay`, `MiniPricing`, `MiniForm`, `MiniRBAC`.
3. **Ưu tiên 2 — Triệt tiêu 100% `<iframe>` HTML & Razor `.cshtml` trên 24 app còn lại**: đặc biệt `MiniHTC` (1.601 iframe → native React renderers + fix Dashboard auth), `MiniDMS` (928 `.cshtml` + React Login + top-bar 1440px), `MiniStamp`/`MiniService`/`MiniTVAN`/`MiniWMS`/`MiniContract`/`QinvoiceLite`.
4. **Ưu tiên 3 — Nâng cấp chiều sâu nghiệp vụ theo 36 hồ sơ `Ultra Pro`**: bắt đầu từ `DropshipOpsVN` (Wave 1–2 đã push `4daac48`, kế tiếp Wave 3–5 từ `dropship_public_deep_operations_v2.md`) rồi mở rộng đồng loạt cho toàn bộ 35 web còn lại từ `ecosystem_36_ultra_pro_business_audit.md`.
