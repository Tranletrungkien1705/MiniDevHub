---
description: Workspace Router gọn (< 1.5 KB) — nạp đúng bộ quy tắc theo thư mục dự án, tránh nhồi rule không liên quan vào ngữ cảnh.
---

# WORKSPACE ROUTER (`C:\Users\PC`)

Áp dụng **Progressive Disclosure** — chỉ đọc đúng file quy tắc của dự án đang làm việc trong lượt hiện tại:

1. **Dự án hiStaff (`D:\hiStaff\**` — TVC / SSI / PVN / MCP Server)**:
   - BẮT BUỘC đọc [D:\hiStaff\GEMINI.md](file:///D:/hiStaff/GEMINI.md) + [D:\hiStaff\agy\worklog\CURRENT-STATE.md](file:///D:/hiStaff/agy/worklog/CURRENT-STATE.md) (và 20 dòng cuối `STEP-LOG.jsonl`) ở đầu phiên.
   - Quy tắc chi tiết nạp theo nhu cầu tại `D:\hiStaff\agy\rules\00..08`.
   - Công cụ tăng tốc & tiết kiệm token: `D:\hiStaff\agy\scripts\verify.ps1`, `check-feature-list.ps1`, `invoke-claude.ps1`.
   - **KHÔNG** áp dụng quy tắc 36 Web Mini khi làm trong `D:\hiStaff\**`.

2. **Hệ sinh thái 36 Web Mini / Ops (`D:\VinaCore\_labs\**`)**:
   - BẮT BUỘC đọc và tuân thủ đầy đủ [D:\VinaCore\_labs\GEMINI.md](file:///D:/laptop-1pvrhqv8/LegacySource/_labs/GEMINI.md) (100% React SPA, Master Data, PDF/XLSX/XML TT78, quét 10 luồng, Live Chrome `1440×900` + `390×844`, `VinaCore.Core` + `@vinacore/ui-kit`, NĐ 13/2023, brand hygiene).

3. **An toàn chung (mọi thư mục)**:
   - Tuyệt đối không in, ghi hoặc commit API key, PAT, JWT, mật khẩu hay connection string thật.
   - Không `git push`, tạo MR hay merge nhánh chung khi chưa có yêu cầu rõ trong đúng lượt đó.
