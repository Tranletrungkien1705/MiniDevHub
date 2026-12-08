# BẢN THIẾT KẾ KIẾN TRÚC NGHIỆP VỤ & NÂNG CẤP TOÀN DIỆN — `MiniOrigin`

> **Phạm vi kiểm định**: Phân tích chuyên sâu 100% mã nguồn thực tế của `MiniOrigin` (Backend `.NET 8` + Frontend `React 18 SPA` + `Razor Legacy Views`) và đối chiếu với tiêu chuẩn Enterprise SaaS Việt Nam 2026 (SAP GTS, Odoo PLM/Traceability, MISA/ECOSYS Bộ Công Thương, GS1 EPCIS 2.0, Nghị định 31/2018/NĐ-CP, Thông tư 05/2018/TT-BCT, Thông tư 33/2023/TT-BTC, Thông tư 02/2024/TT-BKHCN, TCVN 12850:2019, EU EUDR & DPP).
> **Nguyên tắc kiến trúc bất di bất dịch**: **100% Pure React SPA** (`clientapp/` biên dịch ra `wwwroot/`), xóa bỏ hoàn toàn `.cshtml` Razor UI & HTML tĩnh; đầy đủ bảng Master Data 1:1 hiển thị trực tiếp trên Sidebar với Tìm kiếm + Lọc + Phân trang `15 / 25 / 50` + CRUD thật xuống DB + Xuất Excel (`.xlsx`) / PDF Tiếng Việt (`.pdf`) / XML TT78-ECOSYS ngay trên thanh công cụ đầu trang & từng màn hình; bảo mật RBAC qua `MiniSSO`; tuyệt đối không lộ secrets hoặc thương hiệu legacy.

---

## MỤC LỤC
1. [PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ](#phần-1-hiện-trạng-thực-tế--chẩn-đoán-lỗ-hổng-nghiệp-vụ)
2. [PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS)](#phần-2-toàn-bộ-luồng-nghiệp-vụ-cốt-lõi--máy-trạng-thái-end-to-end-flows)
3. [PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 COLUMNS)](#phần-3-hệ-thống-màn-hình-master-data-bắt-buộc-full-11-columns)
4. [PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, TÀI CHÍNH THUẾ & PHÂN TÍCH BI](#phần-4-hệ-thống-báo-cáo-quản-trị-tài-chính-thuế--phân-tích-bi)
5. [PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026](#phần-5-ma-trận-quyền-hạn-rbac-tự-động-hóa--tuân-thủ-pháp-luật-vn-2026)
6. [PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (WAVE 1 / 2 / 3)](#phần-6-lộ-trình-nâng-cấp-kỹ-thuật-wave-1--2--3)

---

## PHẦN 1: HIỆN TRẠNG THỰC TẾ & CHẨN ĐOÁN LỖ HỔNG NGHIỆP VỤ

### 1.1. Kiểm kê chính xác mã nguồn hiện tại (Actual Codebase Inventory)

Dữ liệu thống kê 100% từ mã nguồn hiện hành tại `Models/Entities.cs`, `Data/AppDbContext.cs`, `Data/Seeder.cs`, `Services/OriginService.cs`, `Services/OriginExportService.cs`, `Controllers/*.cs`, `Program.cs`, `Views/**/*.cshtml` và `clientapp/src/App.jsx`:

#### A. Thực thể CSDL (`8` Entities + `2` Enums trong `Models/Entities.cs`)
| STT | Entity / Enum | Bảng DB (`miniorigin.*`) | Các cột hiện có | Đánh giá độ sâu thực tế |
|---|---|---|---|---|
| 1 | `Org` | `Orgs` | `Id (Guid)`, `Name`, `ApiKey`, `CreatedAt` | Thiếu MST, mã REX/ECOSYS, cấu hình tiền tệ, liên kết SSO. |
| 2 | `Gln` | `Glns` | `Id`, `OrgId`, `Code`, `Name`, `Type (GlnType)`, `Address` | Thiếu kiểm tra Check-Digit GS1 13 số, quốc gia, tọa độ GPS/Polygon (EUDR), đối tác sở hữu, trạng thái hiệu lực. |
| 3 | `Cte` | `Ctes` | `Id`, `OrgId`, `Code`, `Name`, `Icon`, `Ordinal` | Chỉ là nhãn danh mục thô, thiếu `EventType` chuẩn EPCIS 2.0 (`Object`/`Aggregation`/`Transformation`/`Transaction`), `BizStepURI`. |
| 4 | `KdeDef` | `Kdes` | `Id`, `OrgId`, `CteId`, `Key`, `Label`, `Unit`, `Required`, `Ordinal` | Thiếu `DataType`, `Regex/Min/Max`, danh sách lựa chọn (`EnumOptions`), không hỗ trợ sửa/xóa trên UI. |
| 5 | `Product` | `Products` | `Id`, `OrgId`, `Code`, `Name`, `Unit` | Cực kỳ sơ sài (3 trường nghiệp vụ), thiếu GTIN-14, HS Code 8 số, trọng lượng tịnh, định mức hao hụt, quy tắc xuất xứ. |
| 6 | `Lot` | `Lots` | `Id`, `OrgId`, `Code` (global unique), `ProductId`, `ProductName`, `OriginGlnId`, `Quantity`, `Unit`, `Status`, `CreatedAt` | Thiếu số Batch/SSCC, NSX/HSD, giá trị FOB/CIF, NCC/Khách hàng, chứng từ 01/TNDN, cờ khóa cách ly, audit fields. |
| 7 | `LotLink` | `LotLinks` | `Id`, `OrgId`, `ChildLotId`, `ParentLotId`, `Quantity?` | Chỉ lưu 2 ID nối cha-con; không kiểm tra tổng `Quantity` vượt lô cha, không lưu tỷ lệ thu hồi hay chi phí nguyên liệu (VNM/VOM). |
| 8 | `TraceEvent` | `Events` | `Id`, `OrgId`, `LotId`, `CteId`, `CteName`, `CteIcon`, `GlnId`, `GlnName`, `EventTime`, `Operator`, `Note`, `KdeJson`, `Sequence`, `CreatedAt` | Thiếu 4 chiều EPCIS (`BizTransaction`, `Disposition`, `TimeZone`), thiếu link chứng từ đính kèm, thiếu hash chống sửa dữ liệu, cho phép ghi lộn thứ tự thời gian. |
| — | Enums | — | `GlnType (0..4)`, `LotStatus (0..3)` | Thiếu `Port`, `CustomsGate` trong `GlnType`; thiếu `Draft`, `QcPending`, `Quarantined`, `Released` trong `LotStatus`. |

#### B. API Routes & Legacy MVC Endpoints (`26` API Routes + `7` Legacy MVC Controllers)
1. **Minimal API (`Program.cs` — `7` endpoints)**:
   - `GET /healthz`, `GET /api/summary`, `GET /api/trace/{code}`, `POST /api/orgs/register`
   - `POST /api/import/glns`, `POST /api/import/products`, `POST /api/import/lots` *(ghi chú comment còn sót tên bảng domain xe hơi như `Mst_Dealer`, `Mst_CarModel`, `Car_VIN`)*.
2. **`ApiV1Controller` (`Controllers/ApiV1Controller.cs` — `14` endpoints)**:
   - `GET /api/v1/dashboard` (cache Redis 30s)
   - `GET /api/v1/products` *(không có POST/PUT/DELETE)*
   - `GET /api/v1/ctes`, `POST /api/v1/ctes`, `POST /api/v1/ctes/{id}/kdes`
   - `GET /api/v1/glns`, `POST /api/v1/glns`
   - `GET /api/v1/lots`, `GET /api/v1/lots/{id}`, `POST /api/v1/lots`, `POST /api/v1/lots/{id}/status`, `POST /api/v1/lots/{id}/events`, `POST /api/v1/lots/{id}/link`
   - `GET /api/v1/trace/{code}`
3. **`ExportController` (`Controllers/ExportController.cs` — `5` endpoints)**:
   - `GET /api/v1/export/origin.xlsx`, `GET /api/v1/export/origin.pdf`, `GET /api/v1/export/lots/{id}/certificate.pdf`
   - `POST /api/v1/export/table.xlsx`, `POST /api/v1/export/table.pdf`
4. **Legacy MVC & Razor Views (`Controllers/Controllers.cs` + `Views/` — `14` file `.cshtml`)**:
   - `HomeController`, `LegacyController` (`/Legacy`), `CteController`, `GlnController`, `LotController`, `OrgController` (`/Org`), `TraceController` (`/Trace/{code?}` vẫn render trực tiếp Razor `Views/Trace/Index.cshtml` & `Search.cshtml`!).

#### C. Màn hình UI trong React SPA (`clientapp/src/App.jsx` — `6` Screens)
1. `Dashboard` (`/`): 4 thẻ KPI đếm dòng, 2 biểu đồ cột SVG ngang tĩnh, bảng 8 lô gần nhất + mở `LotDetailDrawer`.
2. `Lots` (`/lots`): Bảng phẳng không phân trang, tìm theo mã/tên, `LotFormModal` (chỉ tạo mới, không sửa/xóa), `LotDetailDrawer` (ghi sự kiện, link mã lô cha, 3 nút nhảy trạng thái tự do, QR SVG giả lập, xuất PDF chứng nhận).
3. `Ctes` (`/ctes`): Form tạo CTE inline + bảng không phân trang/không xuất Excel-PDF + `CteDetailDrawer` thêm KDE.
4. `Glns` (`/glns`): Form tạo GLN inline + bảng có nút Xuất Excel/PDF nhưng không phân trang/tìm kiếm/sửa-xóa + Drawer chỉ copy mã.
5. `Products` (`/products`): Bảng **chỉ đọc 3 cột** (`Mã sản phẩm`, `Tên sản phẩm`, `ĐVT`) — không có Thêm, không Sửa, không Xóa, không Tìm kiếm, không Phân trang, không Xuất Excel/PDF.
6. `Trace` (`/trace`): Tra cứu công khai đệ quy tối đa 5 cấp (`TraceNode`).

---

### 1.2. Chẩn đoán tàn khốc: Tại sao nghiệp vụ hiện tại quá mỏng & chưa đạt chuẩn Enterprise?

**Điểm trưởng thành nghiệp vụ (Business Maturity Score): `2.8 / 10`**

| Trụ cột đánh giá | Điểm | Bằng chứng cụ thể từ mã nguồn (`MiniOrigin`) | Tác động thực tế nếu đưa vào vận hành Enterprise 2026 |
|---|---|---|---|
| **1. Lõi Chứng nhận Xuất xứ (C/O Engine)** | **0.5 / 10** | Trong `Seeder.cs`, C/O Form E chỉ là 1 chuỗi mô tả trong CTE `"CO_FORM_E"` với 2 field text `co_number` & `hs_code`. Tại `OriginExportService.cs` dòng 116, hệ thống kết luận điều kiện cấp C/O chỉ bằng: `l.Events.Count > 0 ? "Đủ điều kiện cấp" : "Chưa có sự kiện"`. | **Vô nghĩa về mặt pháp lý & hải quan**: Không tính được RVC 40%, không kiểm tra chuyển đổi mã HS (CTC), không phân biệt nguyên liệu có/không xuất xứ (VOM/VNM), không nộp ECOSYS/VCCI, không kiểm soát thuế tiết kiệm MFN vs FTA. |
| **2. Máy Trạng Thái & Lan truyền Thu hồi** | **1.5 / 10** | `OriginService.UpdateLotStatusAsync` dòng 108–116 chỉ gán `lot.Status = status;`. Không có hàm kiểm tra chuyển đổi trạng thái hợp lệ. | Nhân viên có thể bấm chuyển lô **Đã bán (`Sold`) → Đang mở (`Open`)**, hoặc từ **Thu hồi (`Recalled`) → Đã bán**. Khi lô nguyên liệu `LUA-DT-2026-001` bị thu hồi, lô thành phẩm `GAO-ST25-2026-A` vẫn báo `Đã bán` bình thường mà không hề bị cảnh báo thu hồi! |
| **3. Cân bằng Khối lượng (Mass Balance)** | **1.0 / 10** | `OriginService.LinkLotAsync` dòng 140–150 không hề đối chiếu `qty` với `parent.Quantity` hay tổng lượng đã phân bổ cho các lô con khác. | Có thể gán 50.000 kg thành phẩm từ 1 lô nguyên liệu chỉ có 500 kg ("rửa xuất xứ" / gian lận khối lượng), không tính được hiệu suất thu hồi (Yield %) và hao hụt chế biến. |
| **4. Chuẩn GS1 & EPCIS 2.0** | **2.5 / 10** | `CreateGlnAsync` chỉ sinh `"893"+count` khi rỗng và không check **GS1 Mod-10 Check Digit** nếu người dùng tự nhập. `LotQrSvg` trong `App.jsx` dòng 29–55 chỉ băm chuỗi thành ma trận 15×15 giả lập! | Camera điện thoại & máy quét kho **KHÔNG THỂ QUÉT ĐƯỢC** mã QR đang hiển thị trên màn hình! `TraceEvent` không có mã hóa chuỗi băm (Hash Chain) nên có thể chèn sự kiện lùi thời gian hoặc sửa sai lệch lịch sử. |
| **5. Độ phủ Master Data** | **2.0 / 10** | Chỉ có `Ctes`, `Glns`, `Products` (bị khóa chỉ đọc). `Orgs` bị bỏ quên ở Razor `/Org`. | Thiếu hoàn toàn **7 danh mục xương sống**: Hiệp định FTA, Mã HS Code & PSR, Đối tác NCC/Khách hàng, Định mức BOM giá thành, Cửa khẩu/Cơ quan cấp C/O, Tiêu chuẩn Kiểm định QC, Tổ chức trong React SPA. |
| **6. Quy trình Ngoại lệ & Hải quan** | **0.5 / 10** | `Seeder.cs` dòng 305 có chữ `"Chờ kiểm hóa tại Hữu Nghị"` trong ghi chú `Note` nhưng không có bất kỳ thực thể hay luồng nghiệp vụ xử lý kiểm hóa nào. | Không quản lý được **Luồng Vàng / Luồng Đỏ VNACCS**, hàng nợ C/O bản gốc (hạn 30 ngày theo TT 33/2023/TT-BTC), C/O giáp lưng, hoặc giải trình sai lệch chứng từ. |
| **7. Báo cáo Quản trị & BI** | **1.5 / 10** | Dashboard chỉ có 4 ô đếm số lượng (`Lots`, `Events`, `Ctes`, `Glns`) + 2 biểu đồ cột trạng thái. | Ban giám đốc không biết **lô nào tiết kiệm bao nhiêu tiền thuế nhờ C/O**, sản phẩm nào có nguy cơ trượt ngưỡng RVC 40%, hay cửa khẩu nào đang tắc kiểm hóa. |
| **8. Bảo mật, Kiến trúc SPA & OOM** | **3.0 / 10** | `Program.cs` dòng 35–47 xác thực tenant chỉ bằng header `X-Api-Key` / cookie; toàn bộ `ApiV1Controller` & `ExportController` **không có `[Authorize]` hay RBAC**; còn **14 file `.cshtml` Razor**; `QuestPDF` chưa có cấu hình chống OOM trong `Dockerfile`. | Lỗ hổng bảo mật nghiêm trọng (ai cũng gọi API chuyển trạng thái thu hồi lô được). Còn tồn tại Razor UI trái chuẩn **100% Pure React SPA**. Nguy cơ tràn RAM trên Render 512MB khi in PDF phả hệ lớn. |

---

## PHẦN 2: TOÀN BỘ LUỒNG NGHIỆP VỤ CỐT LÕI & MÁY TRẠNG THÁI (END-TO-END FLOWS)

### 2.1. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Business Flow)

```mermaid
flowchart TD
    M0["1. Thiết lập Master Data: GLN-13 / GTIN-14 / FTA / HS Code & PSR / BOM Chi phí / CTE-KDE"] --> L1["2. Tạo Lô Đầu vào: Nhập khẩu NK hoặc Thu mua Nông sản Bảng kê 01-TNDN + LTSD"]
    L1 --> QC1{"3. Kiểm định đầu vào QC / Kiểm dịch?"}
    QC1 -- "Đạt chuẩn (Released)" --> P1["4. Chế biến & Ghi sự kiện EPCIS CTE/KDE + Liên kết BOM Phả hệ LotLink"]
    QC1 -- "Không đạt (Fail)" --> QH["Cách ly Quarantine Hold & Lập Phiếu NCR (SLA 12h)"]
    QH --> QDEC{"Quyết định xử lý NCR?"}
    QDEC -- "Tái chế / Phân loại lại" --> P1
    QDEC -- "Hủy lô / Trả hàng NCC" --> REC["Thu hồi Khẩn cấp (Recalled) + Lan truyền Lô con"]

    P1 --> MB{"5. Kiểm tra Cân bằng Khối lượng Mass Balance & Thứ tự Thời gian?"}
    MB -- "Vượt tồn lô cha hoặc Sai trình tự" --> MBERR["Chặn lưu giao dịch & Cảnh báo lệch Yield%"]
    MB -- "Hợp lệ" --> OE["6. Chạy Động cơ Xuất xứ: WO / PE / RVC >= 40% / CTC / De Minimis / Cộng gộp"]

    OE --> OCHK{"7. Đạt quy tắc Xuất xứ FTA?"}
    OCHK -- "Không đạt PSR" --> OEX["Cảnh báo: Chuyển thuế MFN hoặc Đổi nguồn NPL / Áp Cộng gộp"]
    OCHK -- "Đạt tiêu chí FTA" --> CO1["8. Lập Hồ sơ Đề nghị C/O (Form E / D / RCEP / EUR.1) + Bộ chứng từ 5 năm"]

    CO1 --> CO2["9. Duyệt nội bộ 4-Mắt (Compliance Director) -> Nộp XML ECOSYS / VCCI"]
    CO2 --> CO3{"10. Thẩm định Cơ quan cấp C/O?"}
    CO3 -- "Yêu cầu sửa đổi / giải trình" --> CO1
    CO3 -- "Cấp số C/O (ApprovedIssued)" --> VN1["11. Khai Tờ khai VNACCS & Xuất Hóa đơn TT78 / Chứng từ XNK"]

    VN1 --> VN2{"12. Phân luồng Hải quan VNACCS?"}
    VN2 -- "Luồng Xanh (Green)" --> SHP["13. Thông quan & Xuất kho (Shipped) + GS1 Digital Link QR thật"]
    VN2 -- "Luồng Vàng / Đỏ (Yellow/Red)" --> INS["Tạm giữ Kiểm hóa / Nợ C/O 30 ngày (SLA 24h)"]
    INS -- "Thông quan hợp lệ" --> SHP
    INS -- "Bác C/O / Nghi ngờ gian lận" --> REV["Thu hồi C/O (Revoked) & Chuyển thuế MFN"]

    SHP --> SLD["14. Bàn giao / Tiêu thụ (Sold) & Đồng bộ DropshipOpsVN / QinvoiceLite"]
    SLD -.->|"Phát hiện sự cố hậu kiểm"| REC
```

### 2.2. Máy Trạng Thái Chi tiết (State Machines & Guards)

```mermaid
flowchart TD
    D["Draft (Nháp)"] -->|"Gắn GLN xuất xứ + Lệnh SX"| IP["InProduction (Đang chế biến / Ghi CTE)"]
    IP -->|"Đủ CTE bắt buộc"| QCP["QcPending (Chờ kiểm định QC)"]
    IP -->|"Lỗi dây chuyền / Sai KDE"| QRT["Quarantined (Tạm giữ / Cách ly)"]
    QCP -->|"QC Pass"| REL["Released (Đạt chuẩn sẵn sàng xuất)"]
    QCP -->|"QC Fail / Ngoài ngưỡng"| QRT
    QRT -->|"Phiếu Rework được duyệt"| IP
    QRT -->|"Hủy lô / Lỗi nghiêm trọng"| RCL["Recalled (Thu hồi khẩn cấp - Terminal)"]
    REL -->|"Ghi SHIP + Tờ khai/Vận đơn"| SHP["Shipped (Đã xuất kho / Vận chuyển)"]
    REL -->|"Phát hiện lỗi trước xuất"| QRT
    SHP -->|"Xác nhận bàn giao / HĐĐT"| SLD["Sold (Đã bán / Hoàn tất)"]
    SHP -->|"Cảnh báo chất lượng trên đường"| RCL
    SLD -->|"Hậu kiểm / Khiếu nại an toàn"| RCL
```

#### Bảng Quy tắc Chuyển đổi Trạng thái Lô (`LotStatus` — 8 Trạng thái)
1. **`Draft (0)` → `InProduction (1)` | `Cancelled (8)`**:
   - *Guard*: Bắt buộc có `ProductId` hợp lệ, `OriginGlnId` đạt kiểm tra Check-Digit GS1-13, `Quantity > 0`.
2. **`InProduction (1)` → `QcPending (2)` | `Quarantined (3)`**:
   - *Guard*: Mọi `TraceEvent` ghi mới phải có `EventTime >= Event trước đó`, đủ toàn bộ `KdeDef.Required == true`, kiểm tra **Mass Balance** (`Sum(UsedParentQty) <= Parent.Quantity`).
3. **`QcPending (2)` → `Released (4)` | `Quarantined (3)`**:
   - *Guard*: Chỉ user có role `QaQcInspector` mới được chuyển; bắt buộc tồn tại bản ghi `QcInspection` với kết quả `Pass` (khi sang `Released`) hoặc `Fail` kèm mã lỗi (khi sang `Quarantined`).
4. **`Quarantined (3)` → `InProduction (1)` | `Recalled (7)`**:
   - *Guard*: Mở khóa về `InProduction` yêu cầu phiếu xử lý NCR có chữ ký `QaQcInspector` + `ComplianceDirector`; không bao giờ được nhảy thẳng từ `Quarantined` sang `Shipped` hoặc `Sold`!
5. **`Released (4)` → `Shipped (5)` | `Quarantined (3)` | `Recalled (7)`**:
   - *Guard*: Chuyển `Shipped` bắt buộc có ít nhất 1 sự kiện `SHIP` hoặc `VNACCS` và (nếu là lô XNK ưu đãi) có số Tờ khai hoặc số C/O liên kết.
6. **`Shipped (5)` → `Sold (6)` | `Recalled (7)`**:
   - *Guard*: Có xác nhận giao nhận (`RECEIVING`) hoặc số Hóa đơn điện tử TT78.
7. **`Sold (6)` → `Recalled (7)`**:
   - *Guard*: **Cấm tuyệt đối** quay ngược về `Open`/`Draft`/`Released`. Chỉ `ComplianceDirector` được kích hoạt thu hồi kèm biên bản.
8. **`Recalled (7)` (Trạng thái cuối — Immutable Terminal)**:
   - *Side Effect Tự động*: Chạy BFS xuôi trên bảng `LotLinks`, gắn cờ `ParentRecallFlag = true` lên mọi lô con/thành phẩm, tự động chuyển các lô con đang `Draft`/`InProduction`/`Released` sang `Quarantined`, đình chỉ toàn bộ hồ sơ C/O chưa thông quan, và hiển thị banner cảnh báo ĐỎ khi khách hàng quét QR công khai.

#### Bảng Máy Trạng Thái Hồ sơ C/O (`CoApplicationStatus` — 9 Trạng thái)
`Draft` → `OriginCalculated` (Đạt WO/RVC/CTC) → `PendingReview` (Gửi kiểm duyệt 4 mắt) → `SubmittedEcosys` (Nộp hồ sơ XML lên ECOSYS/VCCI) → `QueryRaised` (Cơ quan cấp yêu cầu bổ sung) → `ApprovedIssued` (Đã cấp số C/O + QR/Chữ ký số) → `Amended` (Sửa đổi) | `BackToBackIssued` (Cấp giáp lưng) | `Cancelled` (Hủy trước thông quan) | `Revoked` (Thu hồi do hậu kiểm).

---

### 2.3. Chi tiết 6 Luồng Nghiệp vụ Ngày Thường & Ngoại lệ Cốt lõi

#### Luồng 1: Nhập nguyên liệu & Khai báo Nguồn gốc Đầu vào (Inbound & LTSD)
- **Trường hợp A — Hàng nhập khẩu chính ngạch (Phụ tùng, Đèn LED, Hub USB-C)**:
  - Nhập `Commercial Invoice`, `Packing List`, `Bill of Lading`, số `C/O Form E` từ nhà cung cấp Trung Quốc (`6901000000001`), mã `HS Code` 8 số, giá trị `CIF` & thuế suất `MFN` vs `FTA`.
  - Hệ thống kiểm tra tự động: tên/mã HS 6 số trên C/O khớp tờ khai, ngày cấp C/O không quá 1 năm, hóa đơn bên thứ ba (Third-Party Invoicing — nếu có đánh dấu mục 13 trên Form E) hợp lệ.
- **Trường hợp B — Thu mua nông sản trực tiếp từ nông dân/HTX (Lúa ST25, Cà phê Cầu Đất, Thanh long)**:
  - Vì nông dân không xuất hóa đơn GTGT, hệ thống cho phép lập **Bảng kê thu mua Mẫu 01/TNDN** + **Cam kết xuất xứ dài hạn (LTSD)** gắn với `GLN Trang trại` (tọa độ GPS/Polygon phục vụ **EU EUDR**) để hợp thức hóa tư cách **Xuất xứ thuần túy (`WO`)** khi xin C/O Form D/EVFTA/RCEP.

#### Luồng 2: Sản xuất, Ghi nhận EPCIS 2.0 (4 Chiều) & Cân bằng Khối lượng (Mass Balance)
- Mỗi sự kiện gắn đủ 4 chiều chuẩn GS1 EPCIS 2.0:
  - **What**: Mã lô / GTIN-14 / SSCC + Số lượng thực tế.
  - **When**: `EventTime` + `TimeZoneOffset` (`+07:00`) + `RecordTime` (server UTC, không cho giả mạo).
  - **Where**: `ReadPoint` (GLN điểm quét) & `BizLocation` (GLN sở hữu tồn kho).
  - **Why**: `BizStep` (`harvesting`, `commissioning`, `transforming`, `packing`, `shipping`, `inspecting`), `Disposition` (`active`, `in_progress`, `non_conformant`, `recalled`) & `BizTransactionList` (số PO / Lệnh SX / Số Tờ khai / Số HĐĐT).
- **Chống rửa xuất xứ bằng Mass Balance**: Khi ghép `LOT-CO-2026-03` (500 bộ quà tặng) từ 3 lô cha (`01`, `02`, `10`), hoặc xát `5.000 kg lúa` (`LUA-DT-2026-001`) thành `900 túi x 5kg = 4.500 kg gạo` (`GAO-ST25-2026-A`), hệ thống kiểm tra công thức:
  - `Tổng lượng đã tiêu thụ từ Lô cha + Lượng gán lần này <= Lô cha.Quantity`
  - `ActualYield = (OutputWeight / InputWeight) × 100%` — nếu lệch ngoài ngưỡng `[StandardYieldPct ± Tolerance%]` → sinh ngay ngoại lệ `MassBalanceVariance` yêu cầu giải trình hao hụt/tỷ lệ tấm cám.

#### Luồng 3: Động cơ Tính toán Xuất xứ (Origin Calculation Engine — WO / PE / RVC / CTC)
Khi chuyên viên XNK chọn một Lô thành phẩm và Hiệp định FTA đích (ví dụ: xuất `LOT-CO-2026-03` sang ASEAN theo **ATIGA Form D**, hoặc xuất Cà phê sang EU theo **EVFTA REX**):
1. Truy vấn `HsCodeMaster` của thành phẩm → lấy `OriginRulePsr` tương ứng với `FtaAgreement` (ví dụ: `CTH or RVC(40%)`).
2. Duyệt toàn bộ cây `ProductBomLines` + `LotLinks` (đệ quy tới cấp nguyên liệu gốc):
   - Phân loại từng thành phần vào 2 giỏ: **`VOM`** (có C/O ưu đãi hợp lệ của cùng FTA / có bảng kê xuất xứ nội địa) hoặc **`VNM`** (nhập khẩu không có C/O hoặc ngoài khối FTA).
3. Chạy song song 4 bộ kiểm tra:
   - **Kiểm tra `WO` (Wholly Obtained)**: 100% nguyên liệu sinh trưởng/thu hoạch trong lãnh thổ nước thành viên.
   - **Kiểm tra `CTC` (Change in Tariff Classification)**: So sánh 2 số (`CC`), 4 số (`CTH`), hoặc 6 số (`CTSH`) giữa `Product.HsCode` và mọi thành phần `VNM`. Nếu thành phần `VNM` bị trùng nhóm 4 số với thành phẩm, kiểm tra tiếp **Quy tắc `De Minimis`** (`Tổng trị giá các VNM không đạt CTC <= 10% giá FOB` → VẪN ĐẠT!).
   - **Kiểm tra `RVC` (Regional Value Content)**: Tính cả 2 phương pháp (Build-Down & Build-Up) theo công thức chuẩn tại Phần 4. Nếu `RVC >= Threshold` (thường 40%) → ĐẠT.
   - **Kiểm tra Gia công Đơn giản (Minimal Operations — Điều 9 NĐ 31/2018)**: Chặn tự cấp C/O xuất xứ VN nếu toàn bộ công đoạn chỉ là đóng gói lại, dán tem, phân loại, pha loãng đơn thuần.

#### Luồng 4: Đệ trình - Duyệt 4 Mắt - Phát hành C/O (ECOSYS / VCCI) & C/O Giáp lưng
- Chuyên viên tạo hồ sơ C/O từ kết quả Origin Engine → đính kèm đủ **5 chứng từ bắt buộc** (Đơn đề nghị C/O, Bảng kê khai xuất xứ theo Thông tư 05/2018/TT-BCT, Hóa đơn TM, Tờ khai xuất khẩu, B/L).
- `ComplianceDirector` thực hiện **Duyệt 4 mắt (Four-Eyes Check)** trước khi xuất gói **XML chuẩn ECOSYS/VCCI** (hoặc e-Form D qua ASEAN Single Window).
- Hỗ trợ **C/O Giáp lưng (Back-to-Back C/O)**: Cho phép tách một lô hàng lớn có sẵn C/O Form D/E tại kho ngoại quan Việt Nam thành nhiều C/O con xuất đi các nước thành viên khác mà tổng số lượng các C/O con không vượt quá C/O gốc.
- Hỗ trợ **C/O Cấp sau (`Issued Retroactively`)** khi ngày cấp sau ngày tàu chạy quá 3 ngày làm việc và **Hủy / Cấp lại C/O (`Amended`)** có lưu vết bản cũ.

#### Luồng 5: Xử lý Ngoại lệ Hải quan (VNACCS Luồng Vàng/Đỏ, Nợ C/O 30 ngày) & Thu hồi Khẩn cấp
- **Luồng Vàng / Luồng Đỏ (`YellowDocCheck` / `RedPhysicalCheck`)**: Tự động mở `ComplianceException` với đồng hồ đếm ngược SLA (`8h` luồng vàng, `24h` luồng đỏ); ghi nhận kết quả kiểm hóa tại Cửa khẩu Hữu Nghị / Cảng Cát Lái; nếu bị bác C/O, tự động ghi nhận khoản thuế chênh lệch (`DutyLost`) để báo cáo Tài chính.
- **Nợ C/O bản gốc (Thông tư 33/2023/TT-BTC)**: Tờ khai tạm nộp thuế MFN để thông quan giải phóng hàng; bộ đếm SLA 30 ngày tự động gửi cảnh báo tại mốc ngày 15, 22, 27 để kịp nộp bổ sung C/O làm thủ tục hoàn thuế nhập khẩu.
- **Thu hồi Khẩn cấp (`Recall Cascade`)**: Truy vết xuôi dòng (Forward Trace) lập tức danh sách toàn bộ lô con, đơn hàng bán ra, số lượng còn trong kho vs đã giao khách hàng, xuất ngay Bộ hồ sơ Thu hồi PDF/Excel và đóng băng tra cứu QR công khai.

#### Luồng 6: Liên thông Hệ sinh thái Đa ứng dụng
- **`MiniSSO`**: OIDC/JWT xác thực người dùng, cấp `OrgId` & `Roles` (xóa cơ chế switch tenant thiếu xác thực bằng header/cookie thô).
- **`DropshipOpsVN`**: Đồng bộ thuế suất FTA thực tế theo từng lô đã có C/O Form E (0% thay vì thuế MFN 10–25%) và chi phí kiểm hóa để tính giá vốn Landed Cost chính xác.
- **`QinvoiceLite` & `MiniTVAN`**: Khi chốt bán lô B2B (`LOT-CO-2026-03`) hoặc lô xuất khẩu, truyền `LotCode`, `HsCode`, `CoNumber`, `OriginCriterion` sang hệ thống phát hành Hóa đơn điện tử chuẩn **TT78 2.1.0 XML** (có `<TgTTTBChu>`, đủ `<NMua>`, ký số `XAdES-BES`, đẩy Hilo CQT).
- **`MiniWMS` / `MiniDMS`**: Đồng bộ phiếu nhập/xuất kho theo lô + vị trí `Zone/Bin` (loại bỏ nhập tay `zone`/`bin` rời rạc), xuất danh sách lô phụ tùng chính hãng (`LOT-CO-2026-04/05/09`) phục vụ lệnh sửa chữa RO.

---

## PHẦN 3: HỆ THỐNG MÀN HÌNH MASTER DATA BẮT BUỘC (FULL 1:1 COLUMNS)

> **Quy chuẩn Bắt buộc trên mọi Màn hình Master Data trong React SPA**:
> 1. Hiển thị **trực tiếp, phân nhóm rõ ràng trên Sidebar chính** (có ô lọc nhanh danh mục).
> 2. Thanh công cụ đầu mỗi màn hình Master phải có đủ: **Ô Tìm kiếm** + **Bộ lọc đa chiều** + **Nút `+ Thêm mới`** + **Nút `Xuất Excel (.xlsx)`** + **Nút `In / Tải PDF`**.
> 3. **Phân trang bắt buộc `15 / 25 / 50` dòng/trang** kèm hiển thị `Trang X / Y · Tổng N bản ghi`.
> 4. **Đầy đủ cột nghiệp vụ 1:1** + **CRUD thật xuống DB** (Thêm / Xem Drawer chi tiết / Sửa / Xóa mềm hoặc Ngưng kích hoạt) + Validate chuẩn + Toast thông báo.

### 3.1. Bảng Tổng hợp 10 Màn hình Master Data (3 Nâng cấp + 7 Bổ sung mới)

| STT | Tên Màn hình Master (Route SPA) | Trạng thái Hiện tại | Danh sách Cột 1:1 Bắt buộc & Khóa Ngoại (FK) | Quy tắc Validate & Tính năng Bắt buộc |
|---|---|---|---|---|
| **1** | **Sản phẩm & Quy cách** (`/masters/products`) | *Thiếu CRUD, chỉ đọc 3 cột* | `Code` (SKU), `Gtin14` (GS1-14), `Name`, `HsCodeId (FK→HsCodeMasters)`, `Category`, `Unit`, `NetWeightKg`, `StandardYieldPct`, `DefaultOriginRule`, `IsActive` | Check-Digit **GS1 Mod-10** cho GTIN-14; liên kết trực tiếp sang BOM & Lô SX; **CRUD + Tìm kiếm + Phân trang 15/25/50 + Excel/PDF**. |
| **2** | **Địa điểm Chuẩn GS1 (GLN)** (`/masters/glns`) | *Thiếu Sửa/Xóa, Phân trang, Validate* | `Code` (GLN-13), `Name`, `Type` (`Farm/Factory/Warehouse/Port/Customs/Store/Transport`), `PartnerId (FK→TradePartners)`, `CountryCode`, `ProvinceCity`, `Address`, `Latitude`, `Longitude`, `CertStandard`, `IsActive` | Check-Digit **GS1 Mod-10** 13 số; xem tọa độ bản đồ EUDR trong Drawer; cấm xóa nếu đã gắn `Lot`/`TraceEvent`. |
| **3** | **Chuẩn Sự kiện CTE & KDE** (`/masters/ctes`) | *Thiếu Sửa/Xóa, Phân trang, Export* | **CTE**: `Code`, `Name`, `EpcisEventType`, `BizStepUri`, `Icon`, `Ordinal`, `RequireGeoLocation`, `IsSystemDefault`<br>**KDE**: `CteId (FK)`, `Key`, `Label`, `DataType`, `Unit`, `ValidationRegex`, `MinValue`, `MaxValue`, `Required`, `Ordinal` | CRUD đầy đủ cả CTE lẫn KDE; khóa sửa `Key` nếu đã phát sinh lịch sử sự kiện; **Excel/PDF danh mục CTE+KDE**. |
| **4** | **Hiệp định FTA & Mẫu C/O** (`/masters/ftas`) | **MỚI 100%** | `Code` (`ACFTA`, `ATIGA`, `RCEP`, `EVFTA`, `CPTPP`, `AKFTA`, `VKFTA`), `Name`, `CoFormName` (`Form E`, `Form D`, `EUR.1`...), `DefaultRvcThresholdPct`, `DeMinimisPct`, `CoValidityMonths`, `MemberCountriesJson`, `IsActive` | Seed sẵn 9 FTA trọng điểm VN 2026; cấu hình quốc gia thành viên áp dụng **Cộng gộp xuất xứ**. |
| **5** | **Mã HS Code & Quy tắc PSR** (`/masters/hs-codes`) | **MỚI 100%** | **HS**: `HsCode` (8–10 số), `DescriptionVi`, `DescriptionEn`, `Chapter2`, `Heading4`, `Subheading6`, `MfnTaxRatePct`, `VatRatePct`, `RequiresInspection`<br>**PSR**: `HsCodeId (FK)`, `FtaAgreementId (FK)`, `FtaTariffRatePct`, `PrimaryCriterion`, `AlternativeCriterion`, `RvcMinPct`, `RvcMethod`, `EffectiveFrom`, `EffectiveTo` | Validate chuẩn định dạng 8–10 chữ số; màn hình cho phép xem ma trận thuế suất `MFN vs từng FTA` theo mặt hàng. |
| **6** | **Đối tác Chuỗi cung ứng** (`/masters/partners`) | **MỚI 100%** | `Code`, `Name`, `PartnerRole` (`Supplier/FarmerCoop/Manufacturer/Buyer/Logistics/CustomsAgent`), `TaxCodeOrUscc`, `CountryCode`, `Address`, `ContactPerson`, `Phone`, `Email`, `LtsdExpiryDate`, `RiskRating`, `IsActive` | Theo dõi ngày hết hạn **LTSD** (Cam kết xuất xứ NCC) & cảnh báo NCC có tỷ lệ lỗi QC cao. |
| **7** | **Định mức BOM & Chi phí Xuất xứ** (`/masters/boms`) | **MỚI 100%** | **Header**: `ProductId (FK)`, `Version`, `EffectiveDate`, `EstimatedFobUnitPrice`, `Currency`, `LaborOverheadProfitValue`, `IsDefault`<br>**Lines**: `BomHeaderId (FK)`, `ComponentProductId (FK)`, `ComponentHsCode`, `SupplierId (FK)`, `OriginCountryCode`, `OriginType` (`Originating_WithCO` / `Originating_Local` / `NonOriginating_VNM`), `QtyPerParentUnit`, `UnitPrice`, `TotalMaterialCost` | Tính tức thì tỷ lệ `VNM%` và `RVC%` ước tính ngay trên màn hình nhập BOM; kiểm tra trùng mã HS 4 số (`CTH`). |
| **8** | **Cửa khẩu & Cơ quan Cấp C/O** (`/masters/authorities`) | **MỚI 100%** | `Code` (Mã Hải quan / Phòng QLXNK / VCCI / CCPIT), `Name`, `AuthorityType`, `CountryCode`, `PortOrGateCode`, `SlaHours`, `GlnId (FK?)`, `IsActive` | Dùng cho luồng nộp ECOSYS/VCCI và theo dõi SLA thông quan tại từng cửa khẩu. |
| **9** | **Tiêu chuẩn Kiểm định QC** (`/masters/qc-standards`) | **MỚI 100%** | `Code`, `Name`, `ScopeCategory`, `MandatoryParamsJson` (ngưỡng Min/Max cho KDE), `CertValidityDays`, `IsActive` | Là bộ luật tự động cho hệ thống Auto-Quarantine khi ghi `TraceEvent` vượt ngưỡng! |
| **10** | **Tổ chức / Đơn vị Thành viên** (`/system/orgs`) | *Đang nằm ở Razor `/Org`* | `Code`, `Name`, `TaxCode`, `ExporterRegNo` (REX/ECOSYS), `DefaultCurrency`, `EcosysUsername`, `ApiKeyMasked`, `PlanTier`, `IsActive` | Di dời hoàn toàn khỏi Razor `.cshtml` sang React SPA; che kín `ApiKey` thật trên UI. |

---

## PHẦN 4: HỆ THỐNG BÁO CÁO QUẢN TRỊ, TÀI CHÍNH THUẾ & PHÂN TÍCH BI

Mọi báo cáo đều xuất hiện trong phân hệ **Báo cáo BI (`/reports`)**, có bộ lọc `Từ ngày – Đến ngày`, `Hiệp định FTA`, `Sản phẩm`, `GLN`, **Drill-down** mở Drawer từng Lô/C/O, và nút **`Xuất Excel (.xlsx)`** + **`In / Tải PDF`**.

### 4.1. Danh mục 7 Báo cáo Quản trị & Công thức Tính Toán Chuẩn

#### 1. Báo cáo Tối ưu Thuế Nhập khẩu & Thất thoát Ưu đãi C/O (`Duty Savings & Leakage Report`)
- **Công thức nghiệp vụ chuẩn**:
  - `Thuế MFN phải nộp = CIF_Value × (HsCodeMaster.MfnTaxRatePct / 100)`
  - `Thuế FTA thực nộp = CIF_Value × (OriginRulePsr.FtaTariffRatePct / 100)`
  - **`Số tiền tiết kiệm nhờ C/O (DutySaved)`** `= Thuế MFN - Thuế FTA` *(áp dụng cho tờ khai `ClearedWithCoPreference`)*
  - **`Thuế mất oan do thiếu/bác C/O (DutyLeakage)`** `= Σ (CIF_Value × (MfnTaxRatePct - FtaTariffRatePct) / 100)` *(áp dụng cho tờ khai đủ điều kiện FTA nhưng bị `ClearedMfnFallback` hoặc quá hạn 30 ngày nợ C/O)*
  - **`Tỷ lệ tận dụng FTA (FTA Utilization Rate %)`** `= (Tổng CIF được hưởng FTA / Tổng CIF thuộc đối tượng có FTA) × 100`
- **Biểu đồ & Drill-down**: Cột nhóm so sánh `Thuế MFN vs Thuế Thực nộp vs Tiết kiệm` theo tháng & theo Form (`Form E`, `Form D`, `RCEP`, `EVFTA`); click từng cột lọc danh sách Tờ khai gây thất thoát thuế.

#### 2. Báo cáo Phân tích Hàm lượng Giá trị Khu vực (RVC) & Độ nhạy Xuất xứ (`RVC Sensitivity Analysis`)
- **Công thức nghiệp vụ chuẩn** (theo Điều 6 Thông tư 05/2018/TT-BCT):
  - **Phương pháp Gián tiếp (`RVC Build-Down`)**:
    `RVC_BD (%) = ((FOB_Value - VNM_Value) / FOB_Value) × 100`
  - **Phương pháp Trực tiếp (`RVC Build-Up`)**:
    `RVC_BU (%) = ((VOM_Value + DirectLaborCost + DirectOverheadCost + OtherCost + Profit) / FOB_Value) × 100`
  - **Biên độ an toàn (`RvcMarginBuffer`)**:
    `RvcMarginBuffer = ActualRVC - OriginRulePsr.RvcMinPct`
  - *Phân loại cảnh báo*: `RvcMarginBuffer < 0` → **Không đạt**; `0 <= RvcMarginBuffer < 3%` → **Vùng rủi ro (At Risk — biến động tỷ giá/giá NPL dễ làm mất C/O!)**; `>= 3%` → **An toàn**.
- **Biểu đồ & Drill-down**: Biểu đồ thanh ngang xếp hạng RVC% theo SKU kèm đường ranh mốc `40%`; click để mở **Bộ giả lập đổi giá NPL (`Origin Simulator`)**.

#### 3. Báo cáo Cân bằng Khối lượng & Hao hụt Chế biến (`Mass Balance & Yield Variance`)
- **Công thức nghiệp vụ chuẩn**:
  - `Tổng đầu vào đã xuất cho Lô con (ConsumedInput) = Σ LotLinks.Quantity`
  - `Tồn khả dụng truy xuất còn lại (RemainingTraceableQty) = ParentLot.Quantity - ConsumedInput` *(bắt buộc `>= 0`)*
  - `Hiệu suất thu hồi thực tế (ActualYield %) = (ChildLot.Quantity × UnitNetWeightKg / Σ LinkedInputWeightKg) × 100`
  - `Sai lệch định mức (YieldVariance %) = ActualYield - Product.StandardYieldPct`
- **Biểu đồ & Drill-down**: Biểu đồ thác nước (Waterfall) Nguyên liệu thô → Thành phẩm → Hao hụt/Phế phẩm; lọc ngay các lô bất thường (`|YieldVariance| > 5%`).

#### 4. Báo cáo Điểm Hoàn thiện Hồ sơ Truy xuất EPCIS (`Traceability Completeness Scorecard`)
- **Công thức nghiệp vụ chuẩn**:
  - `Điểm KDE lô (%) = (Số KDE bắt buộc đã điền đủ & đúng định dạng / Tổng KDE bắt buộc theo chuỗi CTE chuẩn của Sản phẩm) × 100`
  - `Điểm Chứng từ (%) = (Số chứng từ bắt buộc đã đính kèm: Invoice/BL/Tờ khai/01-TNDN / Tổng chứng từ quy định) × 100`
  - `Tỷ lệ truy xuất liền mạch (E2E Traceable Rate %) = (Số Lô thành phẩm truy được tới GLN gốc cấp 0 không đứt gãy / Tổng Lô thành phẩm) × 100`
- **Biểu đồ & Drill-down**: Ma trận Heatmap `Sản phẩm × Chặng CTE`, tô màu đỏ chặng hay bị bỏ trống (`CO_FORM_E`, `QC_CHECK`).

#### 5. Báo cáo SLA Cấp C/O & Thông quan Hải quan theo Cửa khẩu (`C/O & Customs Lead-Time`)
- **Công thức nghiệp vụ chuẩn**:
  - `Thời gian cấp C/O TB (giờ) = AVG(CoApplication.IssuedAt - CoApplication.SubmittedAt)`
  - `Thời gian thông quan TB (giờ) = AVG(CustomsDeclaration.ClearedAt - CustomsDeclaration.RegisteredAt)` phân rã theo `Green / Yellow / Red`.
  - `Tỷ lệ Đạt SLA (%) = (Số hồ sơ hoàn thành <= CustomsPort.SlaHours / Tổng hồ sơ) × 100`
- **Biểu đồ & Drill-down**: Biểu đồ thanh phân bố Luồng Xanh / Vàng / Đỏ theo từng Cửa khẩu (`Hữu Nghị`, `Cát Lái`, `Hải Phòng`); cảnh báo các tờ khai đang quá SLA.

#### 6. Báo cáo Rủi ro NCC, Kiểm định QC & Phạm vi Ảnh hưởng Thu hồi (`QC & Recall Blast Radius`)
- **Công thức nghiệp vụ chuẩn**:
  - `Tỷ lệ Lô không đạt theo NCC (%) = (Số Lô Quarantined + Recalled của Partner / Tổng Lô nhập từ Partner) × 100`
  - `Recall Blast Radius = Count(Distinct Downstream ChildLots) + Count(Distinct Active C/Os) + Sum(ImpactedQuantity)`
- **Biểu đồ & Drill-down**: Đồ thị phả hệ 2 chiều (Reverse & Forward Genealogy Tree) tô màu đỏ chuỗi bị ảnh hưởng và nút xuất danh sách thu hồi PDF/XLSX ngay lập tức.

#### 7. Báo cáo Lưu trữ Bộ Hồ sơ Pháp lý C/O 5 Năm & Audit Log (`Compliance Archive & Audit Report`)
- Kiểm đếm độ đầy đủ hồ sơ lưu trữ 5 năm theo Điều 29 Nghị định 31/2018/NĐ-CP và xuất bảng truy vết toàn bộ thay đổi dữ liệu (`Who, When, Role, OldValue, NewValue, CorrelationId`).

---

## PHẦN 5: MA TRẬN QUYỀN HẠN (RBAC), TỰ ĐỘNG HÓA & TUÂN THỦ PHÁP LUẬT VN 2026

### 5.1. Ma trận Quyền hạn 8 Vai trò Enterprise (RBAC + Segregation of Duties)

Xác thực tập trung qua **`MiniSSO` (OIDC / JWT Bearer)** kèm Tenant Claim `org_id` (xóa bỏ quyền switch tổ chức tùy tiện qua cookie/header không chữ ký).

| Vai trò (`Role`) | Master & BOM | Tạo Lô & Ghi CTE | QC & Cách ly | Origin Engine & Lập C/O | Duyệt C/O (4-Mắt) | Hải quan VNACCS | Thu hồi (`Recalled`) | Báo cáo Thuế & BI |
|---|---|---|---|---|---|---|---|---|
| `TenantAdmin` | Toàn quyền | Xem | Xem | Xem | Xem | Xem | Phê duyệt cấp 2 | Toàn quyền |
| `FactoryWarehouseOperator` | Xem | Tạo/Sửa Lô `Draft`, Ghi CTE SX/Kho, Link BOM | Gửi YC QC | Không | Không | Không | Báo cáo sự cố | Xem tồn/sản lượng |
| `QaQcInspector` | CRUD `QcStandard` | Ghi `QC_CHECK` + File Lab | **Pass / Quarantine** | Xem | Không | Không | **Đề xuất Khóa/Thu hồi** | QC & Mass Balance |
| `OriginComplianceOfficer` | CRUD `FTA`, `HS`, `PSR`, `Partner`, `Authority` | Ghi `CO_FORM_E` | Xem | **Chạy Origin Engine, Lập C/O** | Nộp ECOSYS/VCCI & Sửa/Hủy | Xem | Đình chỉ C/O | Toàn bộ Báo cáo Tuân thủ |
| `ComplianceDirector` | Duyệt sửa PSR/BOM | Xem | Mở khóa `Quarantined` | Duyệt ngoại lệ RVC | **Ký duyệt phát hành C/O** | Phê duyệt giải trình | **Kích hoạt Recall Cascade** | Toàn bộ + BI Thuế |
| `CustomsBroker` | Xem `Port`, `GLN` | Ghi `SHIP`, `VNACCS` | Không | Xem | Tải PDF C/O | **Khai VNACCS, Cập nhật Luồng/Kiểm hóa** | Nhận thông báo | SLA Cửa khẩu |
| `FinanceCostingAnalyst` | CRUD Giá thành `BOM`, `FOB`, `CIF` | Xem | Không | Kiểm tra VNM/FOB | Xem | Xem số thuế | Không | **Full Duty Savings & Cost Variance** |
| `ExternalAuditor_Buyer` | Không | Xem Lô được cấp quyền / Public Trace | Xem Certificate | Không | Tải PDF C/O công khai | Không | Xem cảnh báo thu hồi | Không |

### 5.2. Danh sách 8 Quy tắc Tự động hóa Hệ thống (Automation Rules)

1. **`AUTO-RVC-RECALC`**: Khi `ProductBomLine.UnitPrice`, `FobUnitValue` hoặc trạng thái xuất xứ của bất kỳ lô nguyên liệu cha nào thay đổi → tự động tính lại `CalculatedRvcPct` cho các `CoApplication` đang ở trạng thái `Draft`/`OriginCalculated`; tự động chuyển cảnh báo nếu tụt dưới `RvcMinPct`.
2. **`AUTO-QUARANTINE-QC`**: Khi ghi `TraceEvent` thuộc nhóm `QC_CHECK` hoặc `SHIP` (nhiệt độ container lạnh) có giá trị KDE vi phạm dải `[MinValue, MaxValue]` trong `QcStandard` → tự động khóa lô sang `Quarantined` và tạo `ComplianceException`.
3. **`AUTO-MASS-BALANCE-GUARD`**: Chặn cứng mọi thao tác `POST /lots/{id}/link` nếu tổng `LinkedQuantity > ParentLot.Quantity` (trừ sai số cho phép đã cấu hình) hoặc phát hiện vòng lặp đồ thị (A → B → A).
4. **`AUTO-RECALL-CASCADE`**: Khi 1 lô chuyển `Recalled` → Background worker duyệt toàn bộ cây con (`LotLinks`), gắn `ParentRecallFlag = true`, khóa mọi lô con chưa xuất bán sang `Quarantined`, tạm đình chỉ C/O liên quan và phát webhook sang hệ sinh thái.
5. **`AUTO-CUSTOMS-NOCO-SLA`**: Với tờ khai đánh dấu `IsPendingOriginalCo = true` (nợ C/O bản gốc theo TT 33/2023), hệ thống tự động gửi nhắc việc vào ngày **15, 22, 27** trước hạn **30 ngày** hoàn thuế.
6. **`AUTO-CHANNEL-ESCALATION`**: Tờ khai phân `Luồng Vàng > 8 giờ` hoặc `Luồng Đỏ > 24 giờ` chưa chuyển `Cleared` → tự động nâng mức cảnh báo `Critical` lên Dashboard của `CustomsBroker` & `ComplianceDirector`.
7. **`AUTO-LTSD-EXPIRY`**: Tự động quét hàng ngày `TradePartners.LtsdExpiryDate`; trước hạn `15 ngày` gửi thông báo gia hạn cam kết NCC, quá hạn tự động coi nguyên liệu NCC đó là `NonOriginating (VNM)` cho lô mới!
8. **`AUTO-EVENT-HASHCHAIN`**: Khi ghi mới `TraceEvent`, server tự tính `EventHash = SHA256(PrevEventHash | LotId | CteId | GlnId | EventTimeUtc | KdeJson)` đảm bảo tính bất biến chống sửa xóa lén dữ liệu truy xuất.

### 5.3. Ma trận Tuân thủ Pháp luật Việt Nam & Chuẩn Quốc tế 2026

| Văn bản / Chuẩn mực | Yêu cầu cốt lõi phải đáp ứng | Thiết kế thực thi trong `MiniOrigin` |
|---|---|---|
| **Nghị định 31/2018/NĐ-CP & Thông tư 05/2018/TT-BCT** | Quy tắc xuất xứ (WO, PE, RVC, CTC, Cộng gộp, De Minimis, Gia công đơn giản) & lưu trữ hồ sơ C/O tối thiểu **5 năm**. | Bảng `OriginRulePsrs`, Origin Engine đầy đủ 4 phép tính + Chặn gia công đơn giản (Điều 9) + `CoApplicationDocs` lưu trữ bất biến >= 5 năm. |
| **Thông tư 33/2023/TT-BTC** | Xác định xuất xứ hàng XNK trên tờ khai VNACCS, quy tắc hóa đơn bên thứ ba, vận chuyển trực tiếp, thời hạn nộp bổ sung C/O 30 ngày / 1 năm. | Module `CustomsDeclarations` quản lý hạn Nợ C/O 30 ngày, đối soát sai khác nhỏ trên C/O, lưu chứng từ quá cảnh (`Direct Consignment`). |
| **Thông tư 02/2024/TT-BKHCN & TCVN 12850:2019** | Hệ thống truy xuất nguồn gốc sản phẩm, hàng hóa kết nối Cổng TXNG Quốc gia. | Chuẩn hóa 4 lớp `GTIN-14`, `GLN-13` (Mod-10), `CTE`, `KDE` đủ 4 chiều EPCIS 2.0 + Export JSON-LD. |
| **ECOSYS (Bộ Công Thương) / VCCI & ASEAN Single Window** | Nộp hồ sơ C/O điện tử XML/JSON, cấp e-Form D truyền sang Hải quan ASEAN. | Sinh `XmlPayload` chuẩn ECOSYS + xem trước XML modal + chữ ký số và mã QR xác thực C/O công khai. |
| **Hóa đơn điện tử TT78 2.1.0 + XAdES-BES + Hilo CQT** | Liên kết chứng từ thương mại & hóa đơn xuất khẩu/B2B hợp chuẩn Tổng cục Thuế. | Tích hợp nút **`XML TT78 / Hilo`** tại màn hình Lô bán hàng / C/O để sinh & đối chiếu XML TT78 (có `<TgTTTBChu>`, `<NMua>`, ký số `XAdES-BES`) qua `QinvoiceLite` / `MiniTVAN`. |
| **EU EUDR & DPP (Digital Product Passport) 2026** | Truy xuất tọa độ vùng trồng không phá rừng cho nông sản (Cà phê/Gỗ) & Hộ chiếu sản phẩm số. | Lưu `Latitude`, `Longitude`, `GeoPolygonJson` tại `Glns` + QR Code chuẩn **GS1 Digital Link** thật quét trực tiếp bằng điện thoại. |

---

## PHẦN 6: LỘ TRÌNH NÂNG CẤP KỸ THUẬT CHI TIẾT (WAVE 1 / 2 / 3)

### 6.1. Dọn dẹp Kiến trúc Cốt lõi (Mandatory Pre-Wave & Wave 1)

1. **Đạt chuẩn 100% Pure React SPA (Cấm Razor & HTML tĩnh)**:
   - Xóa sạch toàn bộ thư mục `Views/` (14 file `.cshtml`: `_Layout`, `Home/Index`, `Lot/*`, `Cte/*`, `Gln/*`, `Org/*`, `Trace/*`).
   - Xóa các legacy MVC controller trả View trong `Controllers/Controllers.cs`; giữ lại duy nhất các API Controller + fallback SPA `index.html`.
   - Gỡ bỏ `Microsoft.AspNetCore.Mvc.Razor.RuntimeCompilation` trong `MiniOrigin.csproj`; đổi `AddControllersWithViews()` → `AddControllers()`.
   - Chuyển Router React từ `HashRouter` sang **`BrowserRouter`** để route công khai `/trace/:code` và `/verify-co/:coNumber` chạy hoàn toàn bằng React Component (tốc độ nhanh, không dùng iframe, không dùng Razor).
2. **Thay thế bộ sinh PDF & Chống OOM Render Free 512MB**:
   - Thay `QuestPDF` (phụ thuộc SkiaSharp native dễ gây tràn RAM) bằng **`PdfSharpCore`** (thuần managed C#, `0 MB` native memory leak) + font `DejaVu Sans` cài qua `libfontconfig1 fonts-dejavu-core` trong `Dockerfile`.
   - Bổ sung vào `Dockerfile`:
     ```dockerfile
     ENV DOTNET_PROCESSOR_COUNT=1 \
         DOTNET_GCServer=0 \
         DOTNET_GCHeapHardLimit=0x10000000 \
         DOTNET_TieredPGO=0
     ```
3. **Thay thế QR Giả lập bằng QR Chuẩn GS1 Digital Link**:
   - Frontend cài `qrcode.react` render SVG QR thật; Backend cài `QRCoder` nhúng QR thật vào PDF Chứng nhận Lô & PDF C/O.
4. **Xây dựng Lớp Bảo mật `MiniSSO` JWT + Audit Interceptor**:
   - Gắn `[Authorize]` trên toàn bộ `/api/v1/*` trừ nhóm `/api/v1/public/*`; dùng EF Core `SaveChangesInterceptor` tự động ghi bảng `AuditLogs` cho mọi thao tác Insert/Update/Delete.

---

### 6.2. Lộ trình Chi tiết 3 Wave (DB Schema Delta · API Endpoints · React SPA Pages)

#### WAVE 1: Clean 100% SPA, Bảo mật RBAC, Full 10 Master Screens & Máy Trạng Thái Lô
- **DB Schema Delta (Wave 1)**:
  - `ALTER TABLE miniorigin."Glns"`: thêm `PartnerId`, `CountryCode`, `ProvinceCity`, `Latitude`, `Longitude`, `GeoPolygonJson`, `CertStandard`, `IsActive`, `UpdatedAt`.
  - `ALTER TABLE miniorigin."Products"`: thêm `Gtin14`, `HsCodeId`, `Category`, `NetWeightKg`, `StandardYieldPct`, `DefaultOriginRule`, `IsActive`, `UpdatedAt`.
  - `ALTER TABLE miniorigin."Ctes"` & `"Kdes"`: thêm `EpcisEventType`, `BizStepUri`, `RequireGeoLocation`, `IsSystemDefault`; thêm `DataType`, `ValidationRegex`, `MinValue`, `MaxValue`.
  - `ALTER TABLE miniorigin."Lots"`: nâng `Status` lên 8 giá trị; thêm `BatchNumber`, `MfgDate`, `ExpDate`, `SsccCode`, `FobUnitValue`, `Currency`, `PartnerId`, `PurchaseStatementNo`, `ParentRecallFlag`, `RecallReason`, `RecalledBy`, `RecalledAt`, `CreatedBy`, `IsDeleted`.
  - `ALTER TABLE miniorigin."LotLinks"`: thêm `LinkType`, `YieldPct`, `ScrapQty`.
  - `ALTER TABLE miniorigin."Events"`: thêm `BizStep`, `Disposition`, `BizTransactionType`, `BizTransactionNo`, `EvidenceUrl`, `TimeZoneOffset`, `PrevEventHash`, `EventHash`, `IsVoided`.
  - `CREATE TABLE`: `TradePartners`, `FtaAgreements`, `HsCodeMasters`, `OriginRulePsrs`, `CustomsPorts`, `QcStandards`, `AuditLogs`.
- **API Endpoints (Wave 1 — hỗ trợ `?q=&page=1&pageSize=25` trả envelope `{ items, total, page, pageSize, totalPages }`)**:
  - `GET/POST/PUT/DELETE /api/v1/products`, `/api/v1/glns`, `/api/v1/ctes`, `/api/v1/ctes/{id}/kdes/{kdeId}`
  - `GET/POST/PUT/DELETE /api/v1/masters/partners`, `/api/v1/masters/ftas`, `/api/v1/masters/hs-codes`, `/api/v1/masters/authorities`, `/api/v1/masters/qc-standards`
  - `GET/POST/PUT /api/v1/system/orgs`
  - `PUT/DELETE /api/v1/lots/{id}`, `POST /api/v1/lots/{id}/transition`, `POST /api/v1/lots/{id}/link` (có Mass Balance guard), `POST /api/v1/lots/{id}/events` (có Chronological + Hash Chain + Auto-Quarantine guard).
  - `GET /api/v1/public/trace/{code}` (React công khai).
- **React SPA Pages (Wave 1)**:
  - Tổ chức Sidebar 2 cấp chuẩn với thanh lọc danh mục & nút xuất `Xuất Excel (.xlsx)` + `In / Tải PDF` ngay thanh Topbar:
    - `/lots` (nâng cấp phân trang 15/25/50, CRUD đầy đủ, Stepper 8 trạng thái, QR thật)
    - `/masters/products`, `/masters/glns`, `/masters/ctes`, `/masters/partners`, `/masters/ftas`, `/masters/hs-codes`, `/masters/authorities`, `/masters/qc-standards`
    - `/system/orgs` (thay thế `/Org` Razor)
    - `/trace/:code?` (thay thế hoàn toàn Razor `/Trace`).

#### WAVE 2: Động cơ Tính Xuất xứ C/O, Phê duyệt 4 Mắt, Hải quan VNACCS & Recall Cascade
- **DB Schema Delta (Wave 2)**:
  - `CREATE TABLE`: `ProductBomHeaders`, `ProductBomLines`, `QcInspections`, `CoApplications`, `CoApplicationDocs`, `CustomsDeclarations`, `ComplianceExceptions`, `RecallCases`, `RecallImpactedLots`.
- **API Endpoints (Wave 2)**:
  - `GET/POST/PUT/DELETE /api/v1/boms` + `POST /api/v1/boms/{id}/simulate-rvc`
  - `POST /api/v1/co-applications/evaluate` (Origin Engine: WO/PE/RVC/CTC/De Minimis)
  - `GET/POST /api/v1/co-applications`, `POST .../submit-review`, `POST .../approve`, `POST .../reject`, `POST .../issue-ecosys`, `POST .../back-to-back`, `POST .../amend`, `POST .../revoke`
  - `GET /api/v1/export/co/{id}/certificate.pdf`, `GET /api/v1/export/co/{id}/ecosys.xml`
  - `GET/POST/PUT /api/v1/customs-declarations`, `POST /api/v1/customs-declarations/{id}/channel-result`
  - `GET/POST /api/v1/qc-inspections` & `GET/POST /api/v1/exceptions/{id}/resolve`
  - `GET/POST /api/v1/recalls`, `GET /api/v1/recalls/{id}/impact`, `GET /api/v1/export/recalls/{id}.pdf`
- **React SPA Pages (Wave 2)**:
  - `/masters/boms` (BOM & Bộ giả lập RVC trực quan)
  - `/co-applications` (Trung tâm Chứng nhận Xuất xứ Form E/D/RCEP/EUR.1 + Modal xem XML/PDF C/O)
  - `/customs` (Quản lý Tờ khai VNACCS, Luồng Xanh/Vàng/Đỏ & Bộ đếm Nợ C/O 30 ngày)
  - `/qc` (Phiếu kiểm định Lab & Phê duyệt mở khóa Cách ly)
  - `/exceptions` (Hàng đợi Ngoại lệ & SLA)
  - `/recalls` (Trung tâm Thu hồi Khẩn cấp & Cây Lan truyền Xuôi-Ngược).

#### WAVE 3: Báo cáo Quản trị BI, Liên thông Hệ sinh thái & TT78 2.1.0 / EUDR 2026
- **API Endpoints (Wave 3)**:
  - `GET /api/v1/reports/duty-savings` (+ `/export.xlsx`, `/export.pdf`)
  - `GET /api/v1/reports/rvc-sensitivity` (+ `/export.xlsx`, `/export.pdf`)
  - `GET /api/v1/reports/mass-balance` (+ `/export.xlsx`, `/export.pdf`)
  - `GET /api/v1/reports/trace-completeness` (+ `/export.xlsx`, `/export.pdf`)
  - `GET /api/v1/reports/customs-sla` (+ `/export.xlsx`, `/export.pdf`)
  - `GET /api/v1/reports/audit-logs` (+ `/export.xlsx`, `/export.pdf`)
  - `GET /api/v1/export/lots/{id}/tt78-invoice.xml` & `POST /api/v1/integrations/qinvoice/sync` (đẩy Hóa đơn TT78 2.1.0 + XAdES-BES + Hilo CQT kèm Số C/O & HS Code)
  - `POST /api/v1/integrations/dropship/sync-tariff` (cập nhật thuế suất FTA 0% sang `DropshipOpsVN`)
  - `GET /api/v1/export/lots/{id}/epcis.jsonld` & `GET /api/v1/export/lots/{id}/eudr.geojson`
- **React SPA Pages (Wave 3)**:
  - `/reports` (Dashboard 7 Tab Báo cáo BI + Drill-down + Excel/PDF)
  - `/audit-logs` (Tra cứu Nhật ký Kiểm toán & Kho chứng từ 5 năm)
  - `/integrations` (Giám sát đồng bộ `MiniSSO`, `QinvoiceLite`/`MiniTVAN` kèm nút `XML TT78 / Hilo`, `DropshipOpsVN`, `MiniWMS`, `ECOSYS`/`VNACCS`).

---

### 6.3. Cổng Kiểm định Bắt buộc trước khi Báo "DONE" cho Từng Wave

1. **Build SPA sạch**: Xóa `wwwroot/assets/index-*` cũ → `npm run build` trong `clientapp/` đạt `0` lỗi; kiểm tra không còn bất kỳ file `.cshtml` hoặc `.html` tĩnh thừa nào ngoài `wwwroot/index.html`.
2. **Build & Test Backend**: `dotnet build -c Release -p:LangVersion=12.0` đạt `0` lỗi; `dotnet test` đạt **100% PASS** (covering State Machine guards, Mass Balance overflow rejections, Origin Engine RVC/CTC/WO calculations, GS1 Mod-10 check digit, `PdfSharpCore` + `ClosedXML` + `XML` binary magic headers).
3. **Xác nhận Live Cloud (Render 512MB)**: Kiểm tra `GET /healthz` (`200 OK` tức thì), gọi test trực tiếp các endpoint tải `.xlsx` (`PK`), `.pdf` (`%PDF-` mở xem trực quan không vỡ font tiếng Việt, không OOM khi in liên tục), và XML (`<HDon` / `<CoApplication`).
4. **Kiểm định Live Headless Chrome `1440×900`**: Mở chụp ảnh toàn bộ các màn hình mới — xác nhận `0 console error`, `0 pageerror`, `0 HTTP >= 400`, `scrollWidth <= clientWidth` (không tràn ngang), hiển thị đầy đủ thanh Master Pagination `15 / 25 / 50`, nút `Xuất Excel (.xlsx)`, `In / Tải PDF`, `XML TT78 / Hilo` ngay trang chủ & mọi màn hình nghiệp vụ.
