# Phân Tích Nghiệp Vụ Hệ Sinh Thái 35 Ứng Dụng & Kế Hoạch Triển Khai (`VinaCore` × `PersonalOpsHub v2.3+`)

> [!IMPORTANT]
> Kết quả kiểm tra trực tiếp mã nguồn `D:\VinaCore\_labs` xác nhận hệ sinh thái hiện có **35 ứng dụng độc lập đang chạy live trên Render** (không chỉ 4–5 app như bản liên kết sơ bộ trước đó). Kế hoạch này ánh xạ **100% đúng vai trò thật của từng source code** — bao gồm **Bán hàng (`MiniHTC`, `MiniDMS`, `MiniSales`, `MiniShowroom`, `MiniPricing`, `MiniPIM`)** và **Dịch vụ sau bán (`MiniService`, `MiniBooking`, `MiniParts`, `MiniInsurance`, `MiniMobile`)** — vào **14 Case nghiệp vụ đầu-cuối** chuẩn pháp lý Việt Nam 2026.

---

## 1. Bản Đồ Kiến Trúc Toàn Hệ Sinh Thái (35 Ứng Dụng Thực Tế)

```mermaid
flowchart LR
    subgraph G1["1. Chiến lược & Nguồn hàng"]
        MACRO["MacroFlowAtlas (Vĩ mô 10Y)"]
        OPS["PersonalOpsHub (Sourcing, P&L, Luật, Video)"]
        PIM["MiniPIM (Danh mục & BOM)"]
        PRICE["MiniPricing (Chính sách giá)"]
    end

    subgraph G2["2. Chính ngạch, Truy xuất & Kho"]
        ORIGIN["MiniOrigin (Xuất xứ CTE/KDE)"]
        TRACE["MiniTrace (Truy xuất 8 chặng)"]
        WMS["MiniWMS (Kho đa dòng)"]
        STAMP["MiniStamp (Tem QR & BH điện tử)"]
    end

    subgraph G3["3. Bán hàng & Phân phối"]
        SHOW["MiniShowroom (360 / Lead / Lái thử)"]
        HTC["MiniHTC (Lõi 7 phân hệ / 952 MH)"]
        DMS["MiniDMS (Đại lý / VIN / LXX)"]
        SALES["MiniSales (HĐ bán / Cọc / Giao hàng)"]
        PROMO["MiniPromo (KM / Voucher)"]
    end

    subgraph G4["4. Dịch vụ Sau bán & Bảo hành"]
        BOOK["MiniBooking (Đặt lịch xưởng)"]
        SERV["MiniService (RO / Bảo hành / Sửa chữa)"]
        PARTS["MiniParts (Kho & Luân chuyển PT)"]
        VEH["MiniVehicle (Hồ sơ VIN/Tài sản)"]
        INS["MiniInsurance (Bảo hiểm & Bồi thường)"]
        MOB["MiniMobile (Cổng Mobile KH/KTV)"]
    end

    subgraph G5["5. Hợp đồng, Thanh toán, Thuế & Kế toán"]
        CTR["MiniContract (HĐ điện tử)"]
        SIGN["MiniSign (Ký số XAdES/RSA)"]
        PAY["MiniPay (VietQR / VNPay / MoMo)"]
        REC["MiniReconcile (Đối soát ngân hàng)"]
        QINV["QinvoiceLite (HĐĐT TT78/NĐ70)"]
        TVAN["MiniTVAN (Truyền nhận TCT 202)"]
        ACC["MiniAccounting (Kế toán kép & Sổ cái)"]
    end

    subgraph G6["6. Khách hàng & Hạ tầng lõi"]
        CSKH["MiniCSKH (CTI / Zalo OA / eTicket)"]
        LOY["MiniLoyalty (Hội viên & Tích điểm)"]
        NOTI["MiniNotify (ZNS / Email / SMS)"]
        SSO["MiniSSO + MiniRBAC + MiniGate"]
        INFRA["MiniHR + MiniGeo + MiniForm"]
    end

    G1 --> G2 --> G3 --> G4
    G2 --> G5
    G3 --> G5
    G4 --> G5
    G3 --> G6
    G4 --> G6
```

---

## 2. Kiểm Kê Chính Xác 35 Ứng Dụng Theo Miền Nghiệp Vụ

### A. Miền Chiến Lược, Nguồn Hàng, Danh Mục & Định Giá (4 App)
| Ứng dụng | Vai trò thực tế trong source | URL Live đã xác minh |
| :--- | :--- | :--- |
| **MacroFlowAtlas** | Bản đồ dòng vốn vĩ mô 9 ngành / 45 tiểu ngành, 10.051 xã phường VN & 46 quốc gia, dự báo 2026–2036 | `https://macroflowatlas.onrender.com` |
| **PersonalOpsHub** | Trung tâm Sourcing 1688/TikTok (117 SKU / 15 ngành), Job quét, Video Render Studio, P&L 7 bậc thuế 2026, Bản đồ lô hàng & Thư viện Nghiệp vụ – Đối chiếu Luật | `https://personalopshub.onrender.com` |
| **MiniPIM** | Quản trị dữ liệu sản phẩm chuẩn (`Mst_Product` 4 tab, BOM đa dòng, Spec/Price, OrderPO, POS, Import hàng loạt) | `https://minipim-26na.onrender.com` |
| **MiniPricing** | Động cơ tính giá bán, biểu giá theo đại lý/vùng miền, chiết khấu bậc thang & kiểm soát biên lợi nhuận | `https://minipricing-8wsn.onrender.com` |

### B. Miền Chính Ngạch, Xuất Xứ, Truy Xuất, Kho & Chống Giả (4 App)
| Ứng dụng | Vai trò thực tế trong source | URL Live đã xác minh |
| :--- | :--- | :--- |
| **MiniOrigin** | Chứng nhận xuất xứ, sự kiện chuỗi cung ứng CTE/KDE/GLN & hồ sơ minh bạch xuất nhập khẩu | `https://miniorigin-huug.onrender.com` |
| **MiniTrace** | Truy xuất nguồn gốc GS1/InBrand (Lô 8 chặng, tồn Serial 45 cột, 9 luồng quét, nhập/xuất thành phẩm, báo cáo XNT) | `https://minitrace-pfb4.onrender.com` |
| **MiniWMS** | Quản lý kho đa dòng (`InvIn`, `InvOut` kiểm tồn live, `InvMoveOrd` điều chuyển, `InvAudit` kiểm kê, thẻ kho CSV, 25 báo cáo) | `https://miniwms-iegk.onrender.com` |
| **MiniStamp** | Tem QR chống giả InBrand & Bảo hành điện tử (sinh lô QR, nhập/xuất gán QR, quét GPS phát hiện tráo hàng/vượt tuyến) | `https://ministamp-adcz.onrender.com` |

### C. Miền Bán Hàng, Showroom, Phân Phối & Đại Lý (5 App)
| Ứng dụng | Vai trò thực tế trong source | URL Live đã xác minh |
| :--- | :--- | :--- |
| **MiniHTC** | **Hệ thống lõi Bán hàng & Quản trị doanh nghiệp** (7 phân hệ, Operations, 952 màn hình & 107 báo cáo: Bán hàng, Kho, Tài chính, Xưởng, Bảo hành) | `https://minihtc-vbx1.onrender.com` |
| **MiniDMS** | **Quản lý Bán hàng & Phân phối Đại lý** (189 phân hệ, 89 báo cáo `Rpt*`, SOR/DC, Car-VIN, LXX, Hợp đồng ngoại/LC/Tờ khai HQ, Thanh toán, Bảo lãnh ngân hàng) | `https://minidms-v2.onrender.com` |
| **MiniSales** | Quản lý Đơn hàng bán, Hợp đồng bán, Đặt cọc, Lệnh giao hàng (`DeliveryOrder`) & Phê duyệt chính sách bán hàng | `https://minisales-v2.onrender.com` |
| **MiniShowroom** | Trải nghiệm Showroom 360°, Thu thập Lead, Đăng ký lái thử (`TestDrive`), Báo giá lăn bánh & Chốt Deal gán xe/sản phẩm | `https://minishowroom-b4f4.onrender.com` |
| **MiniPromo** | Quản lý Chiến dịch khuyến mãi, Sinh & Đổi mã Voucher (`Redeem`), Mini-game quay thưởng & Đổi quà đa kênh | `https://minipromo.onrender.com` |

### D. Miền Dịch Vụ Sau Bán, Bảo Hành, Phụ Tùng & Bảo Hiểm (6 App)
| Ứng dụng | Vai trò thực tế trong source | URL Live đã xác minh |
| :--- | :--- | :--- |
| **MiniService** | **Trung tâm Dịch vụ Sau bán & Xưởng sửa chữa** (110 phân hệ, 52 báo cáo: Lệnh sửa chữa `RO` đa dòng Công việc/Phụ tùng tới `FNS`, Bảo hành NPP/Hãng, Khiếu nại `Complain`, CSKH 24h/72h/MACE, Kho phụ tùng xưởng, Công nợ KH/BH/NCC) | `https://miniservice-ev12.onrender.com` |
| **MiniBooking** | Đặt lịch hẹn bảo dưỡng, sửa chữa & điều phối khoang xưởng/kỹ thuật viên trực tuyến | `https://minibooking-v2.onrender.com` |
| **MiniParts** | Danh mục phụ tùng/linh kiện thay thế, đặt hàng NCC & luân chuyển phụ tùng giữa các điểm dịch vụ/đại lý | `https://miniparts-yzv3.onrender.com` |
| **MiniVehicle** | Quản lý Hồ sơ xe/tài sản giá trị cao, Số khung VIN/Serial, Model, Phiên bản & lịch sử vòng đời | `https://minivehicle-x8ln.onrender.com` |
| **MiniInsurance** | Hợp đồng bảo hiểm vật chất, tính phí tự động, cấp đơn, giám định bồi thường (`Claims/Assess/Payout`) & liên kết xưởng | `https://miniinsurance-n1vy.onrender.com` |
| **MiniMobile** | Cổng Mobile/Tablet cho khách hàng & cố vấn: Đặt hẹn, Đăng ký hội viên, Theo dõi RO, Điểm thưởng, 14 báo cáo & Showroom 360 | `https://minimobile-v2.onrender.com` |

### E. Miền Hợp Đồng, Ký Số, Thanh Toán, Đối Soát, Hóa Đơn & Kế Toán (7 App)
| Ứng dụng | Vai trò thực tế trong source | URL Live đã xác minh |
| :--- | :--- | :--- |
| **MiniContract** | Hợp đồng điện tử QContract (Đa bên ký, mẫu PDF, tạo & ký hàng loạt, ký CKS/OTP/ESign, kho lưu trữ chứng từ) | `https://minicontract-512u.onrender.com` |
| **MiniSign** | Hạ tầng Ký số tập trung (RSA/XAdES/PDF/XML, quản lý chứng thư số, thu hồi cert, quy trình Envelope/OTP) | `https://minisign.onrender.com` |
| **MiniPay** | Cổng Thanh toán điện tử (VietQR, VNPay, MoMo), thu hộ, đối soát giao dịch & webhook trạng thái thanh toán | `https://minipay-yvvf.onrender.com` |
| **MiniReconcile** | Đối soát công nợ đối tác tự động, khớp lệnh sao kê ngân hàng & lập biên bản đối chiếu công nợ | `https://minireconcile-v2.onrender.com` |
| **QinvoiceLite** | Hóa đơn điện tử chuẩn TT78 / NĐ 70 (ký số XAdES-BES, 4 cổng CQT Hilo/EFY/CyberLotus/Mock, thông báo sai sót 04/SS, 209 phân hệ EQR) | `https://qinvoicelite.onrender.com` |
| **MiniTVAN** | Cổng truyền nhận HĐĐT trực tiếp Tổng cục Thuế (`TCT 202`, NVAT/1VAT đa dòng, XML/PDF/QR, `Mst_NNT`, CKS) | `https://minitvan.onrender.com` |
| **MiniAccounting** | Kế toán kép & Sổ cái (Hệ thống tài khoản TT133/200, định khoản tự động `post-sale`, Cân đối phát sinh, KQKD, CĐKT, Khóa sổ kỳ) | `https://miniaccounting-ezw7.onrender.com` |

### F. Miền Khách Hàng, Truyền Thông & Hạ Tầng Quản Trị (9 App)
| Ứng dụng | Vai trò thực tế trong source | URL Live đã xác minh |
| :--- | :--- | :--- |
| **MiniCSKH** | CSKH 360° (210 phân hệ, 35 báo cáo, eTicket V20 SLA, Tổng đài CTI tự tạo Ticket, Zalo OA Webhook, Chat & Video Call WebRTC, KB) | `https://minicskh-2afa.onrender.com` |
| **MiniLoyalty** | Khách hàng thân thiết & Tích điểm (79 phân hệ, Hội viên 89 cột, Hạng thẻ, Voucher, Quyết toán điểm từ RO) | `https://miniloyalty-28im.onrender.com` |
| **MiniNotify** | Trung tâm Thông báo đa kênh (Email, SMS, Zalo ZNS, Push Notification, gửi hàng loạt & hàng đợi Retry) | `https://mininotify-take.onrender.com` |
| **MiniSSO** | Identity Provider OIDC/OAuth2 RS256 & Kiểm tra bản quyền dùng chung cho toàn bộ 35 ứng dụng | `https://minisso-pw2f.onrender.com` |
| **MiniRBAC** | Quản trị Phân quyền tập trung theo Vai trò (RBAC), Nhóm quyền, Menu & Chính sách truy cập | `https://minirbac-0tip.onrender.com` |
| **MiniHR** | Quản trị Nhân sự, Phòng ban, Hồ sơ nhân viên, Nghỉ phép & Bảng lương/Hoa hồng | `https://minihr-yukw.onrender.com` |
| **MiniGeo** | Danh mục Địa giới Hành chính Việt Nam 2025 (Tỉnh/Thành, Xã/Phường, tọa độ, tính khoảng cách & vùng phục vụ) | `https://minigeo.onrender.com` |
| **MiniForm** | Trình tạo Biểu mẫu động (Dynamic Form Builder), khảo sát khách hàng & luồng phê duyệt | `https://miniform-v2.onrender.com` |
| **MiniGate** | API Gateway & MobileGate Hub (Định tuyến, API Keys, Fleet BI, Playground tích hợp liên ứng dụng) | `https://minigate-iskv.onrender.com` |

---

## 3. Phân Tích 14 Case Nghiệp Vụ Đầu-Cuối Mà Source Đáp Ứng Được

### Nhóm I — Thương Mại Điện Tử, Dropshipping & Nhập Khẩu Chính Ngạch (Case 01–05)

| Mã Case | Tên Nghiệp Vụ | Chuỗi Ứng Dụng Liên Thông | Nghiệp Vụ & Pháp Lý Trọng Tâm (VN 2026) |
| :--- | :--- | :--- | :--- |
| **CASE-01** | **Nghiên cứu ngành vĩ mô, Săn nguồn 1688/TikTok & Sản xuất Video bán hàng** | `MacroFlowAtlas` ➔ `PersonalOpsHub` ➔ `MiniPIM` ➔ `MiniPricing` | Chọn ngành tăng trưởng 2026–2036; chấm điểm Mạnh/Yếu 117 SKU / 15 ngành; quy đổi tỷ giá CNY/VND live; xuất kịch bản + render video `.webm`/`.srt` + chuẩn hóa SKU/BOM trên `MiniPIM` & biểu giá trên `MiniPricing`. |
| **CASE-02** | **Nhập khẩu Chính ngạch C/O Form E, Truy xuất 8 chặng & Nhập kho đa điểm** | `MiniContract` + `MiniSign` ➔ `PersonalOpsHub Ledger` ➔ `MiniOrigin` ➔ `MiniTrace` ➔ `MiniWMS` ➔ `MiniGeo` | Ký Sales Contract / HĐ Ủy thác; tính cước `Max(kg, D×R×C/7000)` & Incoterms; kiểm tra HS Code/Hợp quy CR; dùng **C/O Form E (ACFTA)** đưa thuế NK về `0%`; theo dõi GPS qua `MiniGeo`, ghi sự kiện CTE/KDE (`MiniOrigin`), tồn serial (`MiniTrace`) & nhập kho PNK (`MiniWMS`). |
| **CASE-03** | **Nhãn phụ Tiếng Việt NĐ 43, Tem QR Chống giả & Chống tráo hàng hoàn COD** | `MiniStamp` ➔ `MiniTrace` ➔ `MiniWMS` ➔ `MiniService` ➔ `MiniCSKH` | Dán nhãn phụ tiếng Việt chuẩn **NĐ 43/2017 & NĐ 111/2021**; gán dải tem QR chống giả & kích hoạt bảo hành điện tử trên `MiniStamp`; khi hoàn COD kiểm tra mã QR chống tráo hàng & nhập lại kho `HOÀN COD NHẬP LẠI`. |
| **CASE-04** | **Bán hàng Đa kênh (TikTok/Shopee/POS), Thanh toán QR & Đối soát Công nợ** | `MiniPIM` + `MiniPricing` + `MiniPromo` ➔ `MiniSales` / `PersonalOpsHub` ➔ `MiniPay` ➔ `MiniReconcile` | Áp dụng giá bán & voucher khuyến mãi (`MiniPromo`); thu tiền qua VietQR/VNPay/MoMo (`MiniPay`) hoặc COD sàn; tự động khớp sao kê ngân hàng, phí sàn, tiền hoàn COD trên `MiniReconcile`. |
| **CASE-05** | **Hóa đơn Điện tử TT78/NĐ 70, Truyền nhận TCT, 7 Chế độ Thuế 2026 & Kế toán kép** | `QinvoiceLite` ➔ `MiniTVAN` + `MiniSign` ➔ `PersonalOpsHub Tax` ➔ `MiniAccounting` | Áp đúng 7 chế độ thuế 2026 (**NĐ 141/2026 `<=1 tỷ` miễn thuế**, **NĐ 117/2025 sàn khấu trừ 1.5%/7%/4.5%**, **NĐ 70/2025 HĐĐT máy tính tiền**, **TNDN 15%/17%/20%** & khấu trừ 100% VAT NK); phát hành HĐĐT (`QinvoiceLite`), truyền CQT (`MiniTVAN`), xuất 7 bút toán kép (`TK 156/1331/331/3333/33312/112/511/33311/632/641/8211`) vào `MiniAccounting`. |

### Nhóm II — Bán Hàng Hệ Thống Lõi (`MiniHTC`/`MiniDMS`) & Dịch Vụ Sau Bán (`MiniService`) (Case 06–09)

| Mã Case | Tên Nghiệp Vụ | Chuỗi Ứng Dụng Liên Thông | Nghiệp Vụ & Pháp Lý Trọng Tâm (VN 2026) |
| :--- | :--- | :--- | :--- |
| **CASE-06** | **Showroom 360°, Thu thập Lead, Lái thử & Báo giá Lăn bánh** | `MiniShowroom` + `MiniMobile` ➔ `MiniPricing` + `MiniPromo` ➔ `MiniVehicle` ➔ `MiniCSKH` | Khách xem sản phẩm/xe 360°, đăng ký trải nghiệm/lái thử, nhận báo giá kèm thuế trước bạ/phí & khuyến mãi; đồng bộ Lead sang `MiniCSKH` nuôi dưỡng tự động. |
| **CASE-07** | **Bán hàng Hệ thống Lõi & Đại lý (`MiniHTC` + `MiniDMS` + `MiniSales`)** | `MiniHTC` ➔ `MiniDMS` ➔ `MiniSales` ➔ `MiniContract` + `MiniSign` ➔ `MiniPay` ➔ `QinvoiceLite` ➔ `MiniAccounting` | Quy trình chuẩn từ Lập đơn hàng (`SOR/Order`) ➔ Phê duyệt chính sách bán/chiết khấu ➔ Hợp đồng mua bán & Đặt cọc (`MiniContract` + `MiniPay`) ➔ Phân bổ tồn kho / Gán VIN / Lập LXX (`MiniDMS`/`MiniHTC`) ➔ Bảo lãnh ngân hàng / Đề nghị xuất hóa đơn (`QinvoiceLite`) ➔ Bàn giao hàng/xe (`DeliveryOrder`) ➔ Ghi nhận doanh thu/giá vốn tự động (`MiniAccounting`). |
| **CASE-08** | **Dịch vụ Sau bán, Bảo dưỡng, Sửa chữa (RO) & Bảo hành (`MiniService`)** | `MiniBooking` + `MiniMobile` ➔ `MiniService` ➔ `MiniParts` + `MiniWMS` ➔ `MiniStamp` ➔ `MiniPay` + `QinvoiceLite` ➔ `MiniLoyalty` | Khách đặt lịch hẹn (`MiniBooking`/`MiniMobile`) ➔ Tiếp nhận & mở Lệnh sửa chữa **RO đa dòng Công việc + Phụ tùng** (`MiniService`) ➔ Xuất kho linh kiện/phụ tùng (`MiniParts`/`MiniWMS`) ➔ Kiểm tra điều kiện bảo hành hãng/NPP (`SerROWarranty*`, **Luật BV NTD 19/2023**) ➔ Nghiệm thu `FNS` & Thanh toán (`MiniPay` + `QinvoiceLite`) ➔ Cộng điểm thành viên (`MiniLoyalty`) & CSKH sau 24h/72h (`MiniService`/`MiniCSKH`). |
| **CASE-09** | **Bảo hiểm Vật chất, Giám định Bồi thường & Thanh toán Liên kết Xưởng** | `MiniInsurance` ➔ `MiniVehicle` ➔ `MiniService` ➔ `MiniContract` ➔ `MiniReconcile` ➔ `MiniAccounting` | Tính phí & cấp đơn bảo hiểm (`MiniInsurance`); khi phát sinh sự cố lập hồ sơ giám định & duyệt bồi thường liên thông trực tiếp Lệnh sửa chữa `RO` trên `MiniService`; đối soát công nợ công ty bảo hiểm (`SerInsuranceDebitPayment` ➔ `MiniReconcile`). |

### Nhóm III — B2B, KOC/Affiliate, CSKH 360° & Quản Trị Nội Bộ (Case 10–14)

| Mã Case | Tên Nghiệp Vụ | Chuỗi Ứng Dụng Liên Thông | Nghiệp Vụ & Pháp Lý Trọng Tâm (VN 2026) |
| :--- | :--- | :--- | :--- |
| **CASE-10** | **Bán sỉ B2B & Quà tặng Doanh nghiệp (HĐ Khung, Ký số, Giao từng đợt, Công nợ)** | `MiniContract` + `MiniSign` ➔ `MiniPricing` ➔ `MiniWMS` ➔ `QinvoiceLite` + `MiniTVAN` ➔ `MiniReconcile` ➔ `MiniAccounting` | Ký hợp đồng kinh tế điện tử đa bên bằng CKS (`MiniContract` + `MiniSign`); xuất kho & hóa đơn theo tiến độ nghiệm thu; theo dõi hạn thanh toán & đối chiếu công nợ phải thu (`TK 131`) qua `MiniReconcile`. |
| **CASE-11** | **Booking KOC/Affiliate, Chứng từ Khấu trừ 10% TNCN & Thuế Nhà thầu Ads (FCT)** | `MiniContract` + `MiniSign` ➔ `PersonalOpsHub Video Studio` ➔ `MiniPay` ➔ `MiniAccounting` | Hợp đồng dịch vụ KOC/Reviewer: chi `>= 2.000.000đ/lần` cho cá nhân không ĐKKD **bắt buộc khấu trừ tại nguồn 10% TNCN** (TT 111/2013); phân biệt thu nhập Affiliate **7%** vs bán hàng **1.5%**; hạch toán FCT **5% GTGT + 5% TNDN** (TT 103/2014) cho Ads Meta/TikTok xuyên biên giới. |
| **CASE-12** | **CSKH Đa kênh 360°, Bảo vệ Dữ liệu Cá nhân (NĐ 13/2023), Chống bom COD & Tái mua** | `MiniCSKH` ➔ `MiniNotify` ➔ `MiniForm` ➔ `MiniLoyalty` ➔ `MiniPromo` | Tiếp nhận khiếu nại qua Tổng đài CTI/Zalo OA/WebRTC Video thành `eTicket SLA`; khảo sát hài lòng qua `MiniForm`; tự động gửi ZNS xác nhận đơn COD giá trị cao (`MiniNotify`); tuân thủ **NĐ 13/2023/NĐ-CP** (phân quyền, che PII công khai, không spam trái phép); tặng voucher tái mua qua `MiniLoyalty` + `MiniPromo`. |
| **CASE-13** | **Quản trị Tổ chức, Nhân sự, Hoa hồng Kinh doanh/KTV & Phân quyền Tập trung** | `MiniSSO` ➔ `MiniRBAC` ➔ `MiniHR` ➔ `MiniForm` ➔ `MiniGate` | Một tài khoản SSO duy nhất (`MiniSSO`) đi xuyên 35 app; phân quyền chặt Công khai vs Admin/Sales/KTV/Kế toán (`MiniRBAC`); tính hoa hồng bán hàng (`MiniHTC`/`MiniDMS`) & năng suất thợ xưởng (`MiniService`) đổ về bảng lương (`MiniHR`). |
| **CASE-14** | **Điều phối Hạ tầng Cloud $0/tháng (Edge 0ms, 4 Slot Keep-Warm & API Hub)** | `cloudflare-edge-kit` ➔ `MiniGate` ➔ `MiniSSO` ➔ `PersonalOpsHub` | Giữ ấm 24/7 cho 4 app trụ cột (1 app/tài khoản Render < 750h/tháng); auto-wake splash cho 31 app còn lại; định tuyến thống nhất `/htc`, `/service`, `/dms`, `/ops`, `/wms`, `/stamp`, `/qinvoice`, `/accounting` qua Edge Gateway. |

---

## 4. Đánh Giá Khoảng Trống (Gap Analysis) Trên `PersonalOpsHub v2.3` Hiện Tại

Kiểm tra `Services/ShipmentLedgerService.cs` (đã build xong Stage 1B với `44/44` xUnit PASS) phát hiện **4 điểm cần chuẩn hóa ngay** trước khi ship Frontend Stage 2:

1. **4 URL ứng dụng trong `ShipmentLedgerService.cs` chưa khớp URL live thực tế**:
   - `MiniWMS`: đang trỏ tạm `personalopshub.onrender.com` ➔ cần sửa thành **`https://miniwms.onrender.com`**
   - `MiniAccounting`: đang ghi `miniaccounting-tk.onrender.com` ➔ cần sửa thành **`https://miniaccounting.onrender.com`**
   - `MiniContract`: đang ghi `minicontract.onrender.com` ➔ cần sửa thành **`https://minicontract-512u.onrender.com`**
   - `MiniCSKH`: đang ghi `minicskh.onrender.com` ➔ cần sửa thành **`https://minicskh-4pir.onrender.com`**
2. **Thiếu 4 miền nghiệp vụ lớn trong danh sách 8 Playbook hiện tại**:
   - Chưa có Playbook riêng cho **Bán hàng Hệ thống lõi & Đại lý** (`MiniHTC`, `MiniDMS`, `MiniSales`, `MiniShowroom`, `MiniPricing`, `MiniPIM`).
   - Chưa có Playbook chuyên sâu cho **Dịch vụ Sau bán, Lệnh sửa chữa RO, Bảo hành & Bảo hiểm** (`MiniService`, `MiniBooking`, `MiniParts`, `MiniVehicle`, `MiniInsurance`, `MiniMobile`).
   - Chưa có Playbook riêng cho **Thanh toán, Đối soát Sao kê, Ký số & Truyền nhận Thuế TVAN** (`MiniPay`, `MiniReconcile`, `MiniSign`, `MiniTVAN`).
   - Chưa có Playbook cho **Quản trị Nhân sự, Phân quyền RBAC, Địa giới & Hạ tầng SSO** (`MiniSSO`, `MiniRBAC`, `MiniHR`, `MiniGeo`, `MiniForm`, `MiniGate`).
3. **Chưa có màn hình Bản đồ Case Nghiệp vụ Liên ứng dụng (35 App × 14 Case)** giúp người dùng vừa thao tác, vừa học quy trình đầu-cuối, vừa bấm nhảy thẳng sang đúng app (`MiniHTC`, `MiniService`, `MiniDMS`, `MiniStamp`, `QinvoiceLite`, `MiniAccounting`...).
4. **Frontend `PersonalOpsHub v2.3` (Stage 2)** chưa được dựng — hiện UI vẫn đang dừng ở v2.2 (`SuppliersSourcingPage` cơ bản) và còn 2 điểm nhỏ từ Ponytail v2.2 (`401` session expiry auto-reset + bỏ gọi trùng 117 SKU lúc mount).

---

## 5. Kế Hoạch Triển Khai 3 Giai Đoạn

### Giai Đoạn 1 — Hoàn Thiện & Phát Hành `PersonalOpsHub v2.3` Full (Làm Ngay Sau Khi dj Chốt)
*Mục tiêu: Đưa toàn bộ năng lực Nghiệp vụ + Pháp lý 2026 + Bản đồ 35 App / 14 Case + P&L/Thuế/Kho/GPS + Job Quét + Video Studio lên live ở `https://personalopshub.onrender.com/` với chuẩn UI/UX cao nhất, công khai cho mọi người học & thao tác (chỉ khóa phần quản trị cá nhân & ghi DB bằng Admin Login).*

1. **Bước 1A — Nâng cấp Delta Backend (`PersonalOpsHub`)**:
   - Sửa chuẩn 100% URL live cho toàn bộ app trong `ShipmentLedgerService.cs` và nâng cấp Workflow 7–8 chặng (gắn đúng `MiniOrigin`, `MiniTrace`, `MiniWMS`, `MiniStamp`, `MiniHTC`/`MiniSales`, `QinvoiceLite`/`MiniTVAN`, `MiniAccounting`, `MiniService`).
   - Mở rộng `GET /api/v1/ledger/tax-playbooks` từ **8 ➔ 12 Playbook Nghiệp vụ – Đối chiếu Luật** (bổ sung `PB-SALES-09` Bán hàng `MiniHTC`/`MiniDMS`/`MiniSales`/`MiniShowroom`, `PB-SERVICE-10` Dịch vụ sau bán `MiniService`/`MiniBooking`/`MiniParts`/`MiniInsurance`, `PB-PAY-11` Thanh toán & Đối soát `MiniPay`/`MiniReconcile`/`MiniTVAN`/`MiniSign`, `PB-GOV-12` Tổ chức/Nhân sự/Phân quyền/Địa giới `MiniSSO`/`MiniRBAC`/`MiniHR`/`MiniGeo`/`MiniForm`/`MiniGate`).
   - Thêm endpoint công khai `GET /api/v1/ledger/ecosystem-blueprint` trả về **35 Ứng dụng chuẩn URL + 14 Case Nghiệp vụ đầu-cuối** (để UI hiển thị sơ đồ luồng tương tác & lọc theo vai trò: Bán hàng / Sau bán / Nhập khẩu / Kế toán / CSKH / Quản trị).
   - Cập nhật xUnit test đảm bảo 100% PASS (dự kiến `>= 50` test).

2. **Bước 1B — Xây dựng Trọn Bộ Frontend `PersonalOpsHub v2.3` (7 Phân Khu Công Khai)**:
   - Xử lý dứt điểm 2 điểm FE từ Ponytail v2.2 (`ops:unauthorized` tự reset session khi 401 + gộp call tránh fetch 2 lần 117 SKU).
   - Thiết kế chuẩn UI/UX cho **7 tab công khai** dưới mục `Nguồn hàng & Vận hành`:
     1. **`NCC Uy tín & Mạnh/Yếu`**: 117 SKU / 15 ngành + tỷ giá CNY/VND live + badge Điểm mạnh/Điểm yếu + bảng so sánh độ uy tín 5 sàn (`1688`, `Taobao/Douyin`, `TikTok Shop VN`, `Shopee VN`, `Tổng kho VN`) + tooltip luật theo ngữ cảnh.
     2. **`Phá vỡ Giá vốn & 15 Ngành`**: Ma trận Điểm mạnh / Điểm yếu / Kênh bán tối ưu của cả 15 ngành hàng ra tiền.
     3. **`P&L Thuế, Kho & Bản đồ`**:
        - Stepper quy trình lô hàng gắn đúng app (`MiniOrigin`, `MiniWMS`, `MiniStamp`, `QinvoiceLite`, `MiniAccounting`, `MiniService`),
        - **Bản đồ lộ trình GPS tương tác** (Xưởng TQ ➔ Cửa khẩu/Cảng ➔ Vị trí hiện tại ➔ Kho VN),
        - Bảng tính P&L chi tiết từng khoản phí, **Công cụ So sánh 7 Chế độ Thuế 2026 song song** (tự tô nổi phương án lãi ròng cao nhất),
        - Sổ định khoản kế toán kép 7 bút toán (`TK 156/1331/331/3333/33312/112/511/33311/632/641/8211`),
        - Quản lý Chi phí phát sinh & Nhật ký Nhập/Xuất/Hoàn COD kho (Admin thêm/xóa, Khách xem chi tiết) + Đếm ngược SLA Deadline.
     4. **`Nghiệp vụ, Luật & Hệ sinh thái 35 App` (Work + Learn + Law Hub)**:
        - **Chế độ Học & Đối chiếu Luật (12 Playbook)**: Từng bước trực quan, trích dẫn Nghị định/Thông tư 2026, ví dụ số tiền thực tế, lỗi hay bị phạt thuế/QLTT & nút mở nhanh app tương ứng.
        - **Chế độ Bản đồ 14 Case × 35 App**: Chọn Case bất kỳ (VD: *Bán hàng `MiniHTC`/`MiniDMS`*, *Dịch vụ sau bán `MiniService`*, *Chính ngạch `MiniOrigin`/`MiniStamp`*, *HĐĐT `QinvoiceLite`/`MiniTVAN`*...) để xem sơ đồ chuỗi app theo thứ tự, trách nhiệm từng app, bút toán/luật đi kèm & nút mở live từng app.
     5. **`Job Quét & Workflow SKU`**: Job quét thị trường công khai (có rate-limit) + Mô phỏng trực tiếp 4 Workflow TMĐT cho bất kỳ SKU nào trong 117 mã.
     6. **`Kịch bản & Render Video`**: Chọn SKU ➔ sinh kịch bản 4–5 cảnh tiếng Việt ➔ chỉnh sửa & thả ảnh sản phẩm ➔ **Render video thật `.webm` 9:16 ngay trên trình duyệt (Canvas + Web Audio + MediaRecorder)** + tải `.srt` + xuất `Dockerfile + FFmpeg`.
     7. **`Kế hoạch Test 14 Ngày`**: Lộ trình test sản phẩm thực chiến.

3. **Bước 1C — Kiểm Thử Trực Quan Chrome, Ponytail Review (`Model: pro`) & Deploy Live**:
   - Chụp & soi từng ảnh `1440×900` của cả 7 tab công khai + màn hình Admin + test render ra file `.webm` thật trên Chrome.
   - Chạy **Ponytail Senior Code Review (`Model: pro`)**, xử lý triệt để mọi phát hiện, đẩy lên `origin/master` và xác minh live trên `https://personalopshub.onrender.com/`.

---

### Giai Đoạn 2 — Cầu Nối Đồng Bộ Dữ Liệu Thật Giữa Các App (Cross-App Live Sync)
*Sau khi Giai đoạn 1 ổn định trên Production, triển khai lớp `EcosystemBridgeService` (chỉ Admin mới bấm đẩy dữ liệu thật, kèm xác thực Bearer/API Key qua `MiniSSO`/`MiniGate`):*

| Luồng Đồng Bộ (1-Click từ `PersonalOpsHub`) | App Đích & Endpoint Thực Tế Đã Có | Giá Trị Nghiệp Vụ |
| :--- | :--- | :--- |
| Đẩy lô hàng nhập khẩu tạo hồ sơ truy xuất | `MiniOrigin` (`POST /api/v1/lots`) + `MiniTrace` | Tự động khởi tạo lô 8 chặng từ lô hàng chính ngạch. |
| Sinh dải tem QR chống giả & bảo hành | `MiniStamp` (`POST /api/v1/...`) | Cấp mã QR `MS-*` thật gắn vào lô hàng ngay tại bước 5. |
| Đồng bộ Phiếu Nhập/Xuất/Hoàn COD | `MiniWMS` (`POST /api/v1/...`) | Khớp tồn kho thực tế giữa P&L lô hàng và kho vận. |
| Đẩy đơn bán sỉ / đại lý / bán lẻ | `MiniHTC` / `MiniDMS` / `MiniSales` | Chuyển đơn từ Sourcing/B2B thẳng sang quy trình duyệt & giao hàng. |
| Đẩy phiếu bảo hành / sửa chữa / khiếu nại | `MiniService` (RO/Warranty) & `MiniCSKH` (eTicket) | Liên thông 1 chạm từ khách quét QR/hoàn đơn sang xưởng dịch vụ sau bán. |
| Khởi tạo Hợp đồng & Ký số đa bên | `MiniContract` + `MiniSign` | Tạo nhanh HĐ Sales Contract / KOC / B2B và gửi ký OTP/CKS. |
| Phát hành HĐĐT & Truyền nhận Thuế | `QinvoiceLite` + `MiniTVAN` | Xuất hóa đơn TT78/NĐ 70 khớp SKU và gửi TCT 202. |
| Đẩy 7 bút toán kép & Đối soát tiền về | `MiniAccounting` (`POST /api/v1/entries`) + `MiniReconcile` | Hạch toán tự động vào Sổ cái, loại bỏ nhập liệu thủ công hai lần. |

---

### Giai Đoạn 3 — SSO Xuyên Suốt, Deep-Link Ngữ Cảnh & Edge Gateway 0ms
- **SSO + RBAC thống nhất**: Dùng `MiniSSO` + `MiniRBAC` để một phiên đăng nhập Admin/Sales/KTV/Kế toán đi xuyên từ `PersonalOpsHub` ➔ `MiniHTC` ➔ `MiniService` ➔ `MiniWMS` ➔ `QinvoiceLite` ➔ `MiniAccounting` không cần đăng nhập lại.
- **Deep-link mang theo ngữ cảnh nghiệp vụ**: Khi mở `MiniService`, `MiniHTC`, `MiniStamp`, `QinvoiceLite` từ một lô hàng/Case trên `PersonalOpsHub`, tự truyền tham số ngữ cảnh (`?batch=...&sku=...&case=...`) để mở đúng màn hình thao tác.
- **Cập nhật Cổng `MiniSSO /portal` & `cloudflare-edge-kit`**: Bổ sung chế độ xem theo **14 Case Nghiệp vụ** ngay trên Portal chung bên cạnh danh sách 35 app.

---

## 6. Quyết Định Cần Xác Nhận Từ dj

1. **Chốt triển khai ngay Giai đoạn 1** (cập nhật Backend lên **12 Playbook + 14 Case × 35 App Blueprint + sửa 4 URL live**, dựng trọn bộ **7 tab Frontend `PersonalOpsHub v2.3`**, kiểm thử Chrome + Ponytail Pro + đẩy live lên `https://personalopshub.onrender.com/`)?
2. **Về Giai đoạn 2 (đẩy dữ liệu API thật sang app khác)**: dj muốn ưu tiên nối live trước cụm nào sau khi Giai đoạn 1 xong — **(A)** cụm *Chính ngạch & Tài chính* (`MiniWMS` + `MiniStamp` + `QinvoiceLite` + `MiniAccounting`), hay **(B)** cụm *Bán hàng & Dịch vụ sau bán* (`MiniHTC`/`MiniDMS` + `MiniService` + `MiniCSKH` + `MiniLoyalty`), hay **(C)** nối đồng bộ cả 2 cụm?
