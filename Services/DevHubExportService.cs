using System.Text;
using MiniDevHub.Data;
using MiniDevHub.Models;
using VinaCore.Core.Excel;
using VinaCore.Core.Pdf;

namespace MiniDevHub.Services;

public sealed class DevHubExportService
{
    private readonly SnapshotCatalogService _snapshots;
    private readonly ReleaseNoteStore _releaseNotes;

    static DevHubExportService()
    {
        VinaUnicodeFontResolver.EnsureRegistered();
    }

    public DevHubExportService(SnapshotCatalogService snapshots, ReleaseNoteStore releaseNotes)
    {
        _snapshots = snapshots;
        _releaseNotes = releaseNotes;
        VinaUnicodeFontResolver.EnsureRegistered();
    }

    public async Task<(byte[] Bytes, string FileName)> ExportOverviewExcelAsync(CancellationToken ct = default)
    {
        var ov = _snapshots.GetOverview();
        var plat = _snapshots.GetPlatformChangelog();
        var releases = await _releaseNotes.ListAsync(pageSize: 50, ct: ct);

        var kpiRows = new List<IReadOnlyList<object?>>
        {
            new object?[] { "Tổng số ứng dụng hệ sinh thái", ov.TotalApps, "Ứng dụng web .NET + React" },
            new object?[] { "Số repo Git được quét", ov.TotalReposWithGit, "Snapshot offline trong Data/Snapshots" },
            new object?[] { "Tổng commits lịch sử (<=40/repo)", ov.TotalCommits, "Toàn bộ _labs/*" },
            new object?[] { "Tổng tài liệu & 36 Blueprints", ov.TotalDocs, $"{ov.CoreDocCount} tài liệu lõi + {ov.BlueprintCount} Blueprint" },
            new object?[] { "VinaCore.Core", ov.CoreVersion, $"{ov.CoreFileCount} tệp ({ov.DotnetTarget})" },
            new object?[] { "@vinacore/ui-kit", ov.UiKitVersion, $"{ov.UiKitFileCount} tệp (React {ov.ReactVersion})" },
            new object?[] { "Tỷ lệ phủ PdfSharpCore", $"{ov.PdfSharpCoveragePct:0.0}%", $"{ov.MatrixSummary.WithPdfSharpCore}/{ov.TotalApps} app" },
            new object?[] { "Tỷ lệ phủ Mobile 390x844", $"{ov.MobileCoveragePct:0.0}%", $"{ov.MatrixSummary.WithMobile}/{ov.TotalApps} app" },
            new object?[] { "Tỷ lệ phủ Actionable Copilot", $"{ov.CopilotCoveragePct:0.0}%", $"{ov.MatrixSummary.WithCopilot}/{ov.TotalApps} app" },
            new object?[] { "Tỷ lệ phủ Consent NĐ 13/2023", $"{ov.ConsentCoveragePct:0.0}%", $"{ov.MatrixSummary.WithConsent}/{ov.TotalApps} app" }
        };

        var matrixRows = plat.EcosystemMatrix.Select(m => (IReadOnlyList<object?>)
        [
            m.App,
            m.Group,
            m.CsprojTfm,
            m.ReactVersion,
            m.HasVinaCore ? "Có" : "Chưa",
            m.HasUiKit ? "Có" : "Chưa",
            m.HasCopilot ? "Có" : "Chưa",
            m.HasConsent ? "Có" : "Chưa",
            m.HasPdfSharpCore ? "Có" : "Chưa",
            m.HasMobileResponsive ? "Có" : "Chưa",
            m.LastCommitSha,
            m.LastCommitSubject
        ]).ToList();

        var releaseRows = releases.Items.Select(r => (IReadOnlyList<object?>)
        [
            r.ReleaseCode,
            r.WaveTag,
            r.Title,
            r.TargetApps,
            r.PlatformVersion,
            r.Status,
            r.Author,
            r.CreatedAtUtc.ToString("yyyy-MM-dd HH:mm")
        ]).ToList();

        var bytes = VinaExcelWriter.GenerateMultiSheet(
        [
            new VinaExcelSheet(
                Name: "TongQuanDevHub",
                Title: "BÁO CÁO TỔNG QUAN KỸ THUẬT & ĐỒNG BỘ VINACORE",
                Subtitle: $"Xuất lúc {DateTime.UtcNow.AddHours(7):dd/MM/yyyy HH:mm} (UTC+7)",
                Columns:
                [
                    new VinaExcelColumn("Chỉ số Kỹ thuật", VinaExcelFormat.Text, 34),
                    new VinaExcelColumn("Giá trị", VinaExcelFormat.Text, 18),
                    new VinaExcelColumn("Chi tiết", VinaExcelFormat.Text, 46)
                ],
                Rows: kpiRows),
            new VinaExcelSheet(
                Name: "MaTranDongBo",
                Title: "MA TRẬN ĐỒNG BỘ THƯ VIỆN CHUẨN TOÀN HỆ SINH THÁI",
                Columns:
                [
                    new VinaExcelColumn("Ứng dụng", VinaExcelFormat.Text, 18),
                    new VinaExcelColumn("Phân hệ", VinaExcelFormat.Text, 24),
                    new VinaExcelColumn(".NET TFM", VinaExcelFormat.Text, 12),
                    new VinaExcelColumn("React", VinaExcelFormat.Text, 12),
                    new VinaExcelColumn("VinaCore", VinaExcelFormat.Text, 10),
                    new VinaExcelColumn("UI-Kit", VinaExcelFormat.Text, 10),
                    new VinaExcelColumn("Copilot", VinaExcelFormat.Text, 10),
                    new VinaExcelColumn("Consent", VinaExcelFormat.Text, 10),
                    new VinaExcelColumn("PdfSharpCore", VinaExcelFormat.Text, 13),
                    new VinaExcelColumn("Mobile", VinaExcelFormat.Text, 10),
                    new VinaExcelColumn("Commit cuối", VinaExcelFormat.Text, 12),
                    new VinaExcelColumn("Thông điệp cuối", VinaExcelFormat.Text, 45)
                ],
                Rows: matrixRows),
            new VinaExcelSheet(
                Name: "ReleaseNotes",
                Title: "NHẬT KÝ PHÁT HÀNH (RELEASE NOTES)",
                Columns:
                [
                    new VinaExcelColumn("Mã Release", VinaExcelFormat.Text, 16),
                    new VinaExcelColumn("Wave", VinaExcelFormat.Text, 18),
                    new VinaExcelColumn("Tiêu đề", VinaExcelFormat.Text, 42),
                    new VinaExcelColumn("Phạm vi App", VinaExcelFormat.Text, 26),
                    new VinaExcelColumn("Phiên bản Platform", VinaExcelFormat.Text, 16),
                    new VinaExcelColumn("Trạng thái", VinaExcelFormat.Text, 12),
                    new VinaExcelColumn("Tác giả", VinaExcelFormat.Text, 20),
                    new VinaExcelColumn("Ngày tạo", VinaExcelFormat.Text, 18)
                ],
                Rows: releaseRows)
        ]);

        return (bytes, $"MiniDevHub-TongQuan-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.xlsx");
    }

    public byte[] ExportOverviewPdf()
    {
        var ov = _snapshots.GetOverview();
        var plat = _snapshots.GetPlatformChangelog();

        var rows = plat.EcosystemMatrix.Select(m => (IReadOnlyList<string>)
        [
            m.App,
            string.IsNullOrWhiteSpace(m.CsprojTfm) ? "—" : m.CsprojTfm,
            string.IsNullOrWhiteSpace(m.ReactVersion) ? "—" : m.ReactVersion,
            m.HasVinaCore ? "✓" : "—",
            m.HasCopilot ? "✓" : "—",
            m.HasConsent ? "✓" : "—",
            m.HasPdfSharpCore ? "✓" : "—",
            m.HasMobileResponsive ? "✓" : "—",
            string.IsNullOrWhiteSpace(m.LastCommitSha) ? "—" : m.LastCommitSha
        ]).ToList();

        return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
        {
            Title = "BÁO CÁO TỔNG QUAN KỸ THUẬT & LỊCH SỬ PHÁT TRIỂN VINACORE",
            Subtitle = "Tổng hợp Tài liệu Kiến trúc, 36 Blueprints, Lịch sử Git và Ma trận Đồng bộ Platform",
            SystemName = "MiniDevHub — VinaCore Engineering Portal",
            DocumentCode = $"DH-{DateTime.UtcNow.AddHours(7):yyyyMMdd}",
            Landscape = true,
            MetaLines =
            [
                $"VinaCore.Core {ov.CoreVersion} ({ov.DotnetTarget})",
                $"@vinacore/ui-kit {ov.UiKitVersion} (React {ov.ReactVersion} / Vite {ov.ViteVersion})",
                $"Tổng tài liệu: {ov.TotalDocs} ({ov.BlueprintCount} Blueprint)"
            ],
            Kpis =
            [
                new VinaPdfKpi("Tổng ứng dụng", $"{ov.TotalApps} app"),
                new VinaPdfKpi("Commits lịch sử", $"{ov.TotalCommits:N0}"),
                new VinaPdfKpi("Phủ PdfSharpCore", $"{ov.PdfSharpCoveragePct:0.0}%"),
                new VinaPdfKpi("Phủ Mobile & Copilot", $"{ov.MobileCoveragePct:0.0}% / {ov.CopilotCoveragePct:0.0}%")
            ],
            Columns =
            [
                new VinaPdfColumn("Ứng dụng", 1.8),
                new VinaPdfColumn(".NET TFM", 1.0),
                new VinaPdfColumn("React", 1.0),
                new VinaPdfColumn("Core", 0.7),
                new VinaPdfColumn("Copilot", 0.8),
                new VinaPdfColumn("Consent", 0.8),
                new VinaPdfColumn("PdfSharp", 0.9),
                new VinaPdfColumn("Mobile", 0.8),
                new VinaPdfColumn("Commit", 0.9)
            ],
            Rows = rows,
            SignOff = new VinaPdfSignOff("Người tổng hợp", "Kỹ sư Nền tảng VinaCore", "Phê duyệt Kiến trúc", "Kiến trúc sư Hệ thống")
        });
    }

    public byte[] ExportDocsExcel(string? category, string? query)
    {
        var docs = _snapshots.SearchDocs(category, query, 1, 200);
        var rows = docs.Items.Select(d => (IReadOnlyList<object?>)
        [
            d.Slug,
            d.Category,
            d.AppName,
            d.Title,
            d.WordCount,
            d.HeadingCount,
            d.Summary
        ]).ToList();

        return VinaExcelWriter.GenerateSingleSheet(
            sheetName: "TaiLieuKyThuat",
            title: "DANH MỤC TÀI LIỆU KIẾN TRÚC & 36 BLUEPRINTS VINACORE",
            subtitle: $"Tổng số: {docs.Total} tài liệu",
            columns:
            [
                new VinaExcelColumn("Slug", VinaExcelFormat.Text, 28),
                new VinaExcelColumn("Phân nhóm", VinaExcelFormat.Text, 24),
                new VinaExcelColumn("Ứng dụng / Phạm vi", VinaExcelFormat.Text, 20),
                new VinaExcelColumn("Tiêu đề tài liệu", VinaExcelFormat.Text, 48),
                new VinaExcelColumn("Số từ", VinaExcelFormat.Integer, 12),
                new VinaExcelColumn("Số mục lục", VinaExcelFormat.Integer, 12),
                new VinaExcelColumn("Tóm tắt nội dung", VinaExcelFormat.Text, 54)
            ],
            rows: rows);
    }

    public byte[] ExportDocsPdf(string? category, string? query)
    {
        var docs = _snapshots.SearchDocs(category, query, 1, 200);
        var rows = docs.Items.Select(d => (IReadOnlyList<string>)
        [
            d.Category,
            d.AppName,
            d.Title,
            $"{d.WordCount:N0} từ",
            $"{d.HeadingCount} mục"
        ]).ToList();

        return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
        {
            Title = "DANH MỤC TÀI LIỆU KIẾN TRÚC & 36 BLUEPRINT NGHIỆP VỤ",
            Subtitle = string.IsNullOrWhiteSpace(query) ? "Toàn bộ tài liệu hệ sinh thái VinaCore" : $"Lọc theo từ khóa: {query}",
            SystemName = "MiniDevHub Docs Catalog",
            DocumentCode = $"DOCS-{docs.Total}",
            Landscape = true,
            Kpis =
            [
                new VinaPdfKpi("Tổng tài liệu", $"{docs.Total}"),
                new VinaPdfKpi("Tài liệu lõi", $"{docs.CoreDocCount}"),
                new VinaPdfKpi("Blueprint 36 App", $"{docs.BlueprintCount}")
            ],
            Columns =
            [
                new VinaPdfColumn("Nhóm", 1.6),
                new VinaPdfColumn("Ứng dụng", 1.3),
                new VinaPdfColumn("Tiêu đề tài liệu", 3.6),
                new VinaPdfColumn("Dung lượng", 0.9, AlignRight: true),
                new VinaPdfColumn("Mục lục", 0.8, AlignRight: true)
            ],
            Rows = rows,
            SignOff = new VinaPdfSignOff("Biên tập Tài liệu", "MiniDevHub Knowledge Bot", "Kiểm duyệt", "Quản lý Dự án")
        });
    }

    public (byte[] Bytes, string FileName)? ExportSingleDocPdf(string slug)
    {
        var detail = _snapshots.GetDocBySlug(slug);
        if (detail is null) return null;

        var lines = detail.MarkdownContent
            .Replace("\r\n", "\n")
            .Split('\n')
            .Select(l => l.TrimEnd())
            .Where(l => !string.IsNullOrWhiteSpace(l))
            .Take(220)
            .Select((l, idx) => (IReadOnlyList<string>)[(idx + 1).ToString(), l])
            .ToList();

        var pdf = VinaPdfWriter.Generate(new VinaPdfDocumentRequest
        {
            Title = detail.Meta.Title,
            Subtitle = $"Phân nhóm: {detail.Meta.Category} • Phạm vi: {detail.Meta.AppName}",
            SystemName = "MiniDevHub Document Reader",
            DocumentCode = detail.Meta.Slug.ToUpperInvariant(),
            MetaLines =
            [
                $"Số từ: {detail.Meta.WordCount:N0}",
                $"Số dòng: {detail.Meta.LineCount:N0}",
                $"Số đề mục TOC: {detail.Meta.HeadingCount}"
            ],
            Kpis =
            [
                new VinaPdfKpi("Phân nhóm", detail.Meta.Category),
                new VinaPdfKpi("Ứng dụng", detail.Meta.AppName),
                new VinaPdfKpi("Độ dài", $"{detail.Meta.WordCount:N0} từ")
            ],
            Columns =
            [
                new VinaPdfColumn("Dòng", 0.5, AlignRight: true),
                new VinaPdfColumn("Nội dung tài liệu Markdown (220 dòng đầu)", 5.5)
            ],
            Rows = lines,
            FooterNote = $"MiniDevHub • Tệp gốc: {detail.Meta.FileName} • Bản xuất Unicode PdfSharpCore"
        });

        return (pdf, $"{detail.Meta.Slug}.pdf");
    }

    public (byte[] Bytes, string FileName)? ExportSingleDocExcel(string slug)
    {
        var detail = _snapshots.GetDocBySlug(slug);
        if (detail is null) return null;

        var tocRows = detail.Meta.Headings.Select((h, idx) => (IReadOnlyList<object?>)
        [
            idx + 1,
            $"H{h.Level}",
            h.Text,
            h.Anchor
        ]).ToList();

        var lineRows = detail.MarkdownContent
            .Replace("\r\n", "\n")
            .Split('\n')
            .Select((l, idx) => (IReadOnlyList<object?>)[idx + 1, l])
            .ToList();

        var bytes = VinaExcelWriter.GenerateMultiSheet(
        [
            new VinaExcelSheet(
                Name: "MucLucTaiLieu",
                Title: $"TÀI LIỆU: {detail.Meta.Title}",
                Subtitle: $"Phân nhóm: {detail.Meta.Category} • Phạm vi: {detail.Meta.AppName} • {detail.Meta.WordCount:N0} từ • {detail.Meta.LineCount:N0} dòng",
                Columns:
                [
                    new VinaExcelColumn("STT", VinaExcelFormat.Integer, 8),
                    new VinaExcelColumn("Cấp", VinaExcelFormat.Text, 8),
                    new VinaExcelColumn("Đề mục Mục lục", VinaExcelFormat.Text, 52),
                    new VinaExcelColumn("Anchor", VinaExcelFormat.Text, 36)
                ],
                Rows: tocRows),
            new VinaExcelSheet(
                Name: "NoiDungMarkdown",
                Title: $"NỘI DUNG CHI TIẾT: {detail.Meta.Title}",
                Subtitle: $"Tệp nguồn: {detail.Meta.FileName}",
                Columns:
                [
                    new VinaExcelColumn("Dòng", VinaExcelFormat.Integer, 10),
                    new VinaExcelColumn("Nội dung Markdown", VinaExcelFormat.Text, 100)
                ],
                Rows: lineRows)
        ]);

        return (bytes, $"{detail.Meta.Slug}.xlsx");
    }

    public byte[] ExportGitHistoryExcel(string? app, string? wave, string? fromDate, string? toDate, string? query)
    {
        var res = _snapshots.QueryCommits(app, wave, fromDate, toDate, query, 1, 200);
        var rows = res.Items.Select(c => (IReadOnlyList<object?>)
        [
            c.App,
            c.Branch,
            c.ShortSha,
            c.WaveTag,
            c.DateIso,
            c.Author,
            c.FilesChanged,
            c.Insertions,
            c.Deletions,
            c.Subject
        ]).ToList();

        return VinaExcelWriter.GenerateSingleSheet(
            sheetName: "LichSuCommit",
            title: "LỊCH SỬ COMMIT GIT TOÀN HỆ SINH THÁI VINACORE",
            subtitle: $"Tổng số bản ghi khớp bộ lọc: {res.Total} (xuất tối đa 200 bản ghi gần nhất)",
            columns:
            [
                new VinaExcelColumn("Ứng dụng", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Branch", VinaExcelFormat.Text, 12),
                new VinaExcelColumn("SHA", VinaExcelFormat.Text, 11),
                new VinaExcelColumn("Wave", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Thời gian", VinaExcelFormat.Text, 24),
                new VinaExcelColumn("Tác giả", VinaExcelFormat.Text, 16),
                new VinaExcelColumn("Files", VinaExcelFormat.Integer, 9),
                new VinaExcelColumn("+Thêm", VinaExcelFormat.Integer, 10),
                new VinaExcelColumn("-Xóa", VinaExcelFormat.Integer, 10),
                new VinaExcelColumn("Thông điệp Commit", VinaExcelFormat.Text, 54)
            ],
            rows: rows);
    }

    public byte[] ExportGitHistoryPdf(string? app, string? wave, string? fromDate, string? toDate, string? query)
    {
        var res = _snapshots.QueryCommits(app, wave, fromDate, toDate, query, 1, 120);
        var rows = res.Items.Select(c => (IReadOnlyList<string>)
        [
            c.App,
            c.ShortSha,
            c.WaveTag,
            c.DateIso.Length >= 16 ? c.DateIso[..16].Replace('T', ' ') : c.DateIso,
            $"{c.FilesChanged}f (+{c.Insertions}/-{c.Deletions})",
            c.Subject
        ]).ToList();

        return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
        {
            Title = "BÁO CÁO LỊCH SỬ COMMIT GIT HỆ SINH THÁI",
            Subtitle = $"Phạm vi: {(string.IsNullOrWhiteSpace(app) ? "Tất cả repo" : app)} • Đợt: {(string.IsNullOrWhiteSpace(wave) ? "Tất cả Wave" : wave)}",
            SystemName = "MiniDevHub Git Timeline",
            DocumentCode = $"GIT-{res.Total}",
            Landscape = true,
            Kpis =
            [
                new VinaPdfKpi("Tổng commit khớp", $"{res.Total:N0}"),
                new VinaPdfKpi("Số repo", $"{res.Repos.Count}"),
                new VinaPdfKpi("Xuất trong PDF", $"{rows.Count}")
            ],
            Columns =
            [
                new VinaPdfColumn("Ứng dụng", 1.2),
                new VinaPdfColumn("SHA", 0.7),
                new VinaPdfColumn("Wave", 1.2),
                new VinaPdfColumn("Thời gian", 1.2),
                new VinaPdfColumn("Biến động", 1.1),
                new VinaPdfColumn("Nội dung Commit", 3.4)
            ],
            Rows = rows
        });
    }

    public byte[] ExportPlatformExcel(string? group, string? gap, string? query, string? tab = null)
    {
        var plat = _snapshots.GetPlatformChangelog(group, gap, query);
        var normalizedTab = tab?.Trim().ToLowerInvariant();

        var coreRows = plat.CoreFiles.Select(f => (IReadOnlyList<object?>)
        [
            "VinaCore.Core", f.Module, f.RelativePath, f.Lines, f.SizeBytes, f.Sha256, f.LastModifiedUtc
        ]).Concat(plat.UiKitFiles.Select(u => (IReadOnlyList<object?>)
        [
            "@vinacore/ui-kit", u.ComponentType, u.RelativePath, u.Lines, u.SizeBytes, u.Sha256, u.LastModifiedUtc
        ])).ToList();

        var matrixRows = plat.EcosystemMatrix.Select(m => (IReadOnlyList<object?>)
        [
            m.App, m.Group, m.CsprojTfm, m.ReactVersion,
            m.HasVinaCore ? "Có" : "Chưa", m.HasUiKit ? "Có" : "Chưa",
            m.HasCopilot ? "Có" : "Chưa", m.HasConsent ? "Có" : "Chưa",
            m.HasPdfSharpCore ? "Có" : "Chưa", m.HasMobileResponsive ? "Có" : "Chưa",
            m.HtmlResidueCount, m.CshtmlCount, m.LastCommitSha
        ]).ToList();

        var commitRows = plat.PlatformCommits.Select(c => (IReadOnlyList<object?>)
        [
            c.ShortSha,
            c.DateIso,
            c.Author,
            c.Subject,
            c.Files.Count,
            string.Join(", ", c.Files.Select(f => $"{f.Status}:{f.Path}"))
        ]).ToList();

        var matrixSheet = new VinaExcelSheet(
            Name: "MaTranUngDung",
            Title: "MA TRẬN ĐỒNG BỘ THƯ VIỆN CHUẨN _PLATFORM",
            Subtitle: $"Tổng số khớp bộ lọc: {matrixRows.Count} ứng dụng",
            Columns:
            [
                new VinaExcelColumn("Ứng dụng", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Phân hệ", VinaExcelFormat.Text, 24),
                new VinaExcelColumn(".NET", VinaExcelFormat.Text, 12),
                new VinaExcelColumn("React", VinaExcelFormat.Text, 12),
                new VinaExcelColumn("VinaCore", VinaExcelFormat.Text, 10),
                new VinaExcelColumn("UI-Kit", VinaExcelFormat.Text, 10),
                new VinaExcelColumn("Copilot", VinaExcelFormat.Text, 10),
                new VinaExcelColumn("Consent", VinaExcelFormat.Text, 10),
                new VinaExcelColumn("PdfSharpCore", VinaExcelFormat.Text, 13),
                new VinaExcelColumn("Mobile", VinaExcelFormat.Text, 10),
                new VinaExcelColumn("HTML dư", VinaExcelFormat.Integer, 10),
                new VinaExcelColumn("CSHTML", VinaExcelFormat.Integer, 10),
                new VinaExcelColumn("Commit", VinaExcelFormat.Text, 12)
            ],
            Rows: matrixRows);

        var filesSheet = new VinaExcelSheet(
            Name: "TepThuVienSha256",
            Title: $"KIỂM KÊ SHA-256 THƯ VIỆN CHUẨN (VinaCore.Core {plat.PlatformVersion} & @vinacore/ui-kit {plat.UiKitVersion})",
            Columns:
            [
                new VinaExcelColumn("Gói", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Module / Loại", VinaExcelFormat.Text, 16),
                new VinaExcelColumn("Đường dẫn tệp", VinaExcelFormat.Text, 40),
                new VinaExcelColumn("Số dòng", VinaExcelFormat.Integer, 10),
                new VinaExcelColumn("Kích thước (B)", VinaExcelFormat.Integer, 14),
                new VinaExcelColumn("SHA-256", VinaExcelFormat.Text, 66),
                new VinaExcelColumn("Cập nhật UTC", VinaExcelFormat.Text, 24)
            ],
            Rows: coreRows);

        var commitsSheet = new VinaExcelSheet(
            Name: "LichSuCommitPlatform",
            Title: "LỊCH SỬ COMMIT THƯ VIỆN CHUẨN _PLATFORM",
            Subtitle: $"Tổng {commitRows.Count} commit gần nhất trên _platform",
            Columns:
            [
                new VinaExcelColumn("SHA", VinaExcelFormat.Text, 12),
                new VinaExcelColumn("Thời gian UTC", VinaExcelFormat.Text, 22),
                new VinaExcelColumn("Tác giả", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Thông điệp Commit", VinaExcelFormat.Text, 48),
                new VinaExcelColumn("Số tệp", VinaExcelFormat.Integer, 10),
                new VinaExcelColumn("Chi tiết tệp thay đổi", VinaExcelFormat.Text, 60)
            ],
            Rows: commitRows);

        return normalizedTab switch
        {
            "files" => VinaExcelWriter.GenerateSingleSheet(filesSheet.Name, filesSheet.Columns, filesSheet.Rows, filesSheet.Title, filesSheet.Subtitle),
            "commits" => VinaExcelWriter.GenerateSingleSheet(commitsSheet.Name, commitsSheet.Columns, commitsSheet.Rows, commitsSheet.Title, commitsSheet.Subtitle),
            "matrix" => VinaExcelWriter.GenerateSingleSheet(matrixSheet.Name, matrixSheet.Columns, matrixSheet.Rows, matrixSheet.Title, matrixSheet.Subtitle),
            _ => VinaExcelWriter.GenerateMultiSheet([matrixSheet, filesSheet, commitsSheet])
        };
    }

    public byte[] ExportPlatformPdf(string? group, string? gap, string? query, string? tab = null)
    {
        var plat = _snapshots.GetPlatformChangelog(group, gap, query);
        var normalizedTab = tab?.Trim().ToLowerInvariant();

        if (normalizedTab == "matrix")
        {
            var matrixRows = plat.EcosystemMatrix.Select(m => (IReadOnlyList<string>)
            [
                m.App,
                m.Group,
                string.IsNullOrWhiteSpace(m.CsprojTfm) ? "—" : m.CsprojTfm,
                string.IsNullOrWhiteSpace(m.ReactVersion) ? "—" : m.ReactVersion,
                m.HasVinaCore ? "✓" : "—",
                m.HasUiKit ? "✓" : "—",
                m.HasCopilot ? "✓" : "—",
                m.HasConsent ? "✓" : "—",
                m.HasPdfSharpCore ? "✓" : "—",
                m.HasMobileResponsive ? "✓" : "—",
                string.IsNullOrWhiteSpace(m.LastCommitSha) ? "—" : m.LastCommitSha
            ]).ToList();

            return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
            {
                Title = "MA TRẬN ĐỒNG BỘ THƯ VIỆN CHUẨN TOÀN HỆ SINH THÁI",
                Subtitle = $"Bộ lọc: Phân hệ={(string.IsNullOrWhiteSpace(group) || group == "all" ? "Tất cả" : group)} • Trạng thái={(string.IsNullOrWhiteSpace(gap) || gap == "all" ? "Tất cả" : gap)}",
                SystemName = "MiniDevHub Ecosystem Matrix",
                DocumentCode = $"MTX-{matrixRows.Count}",
                Landscape = true,
                Kpis =
                [
                    new VinaPdfKpi("Số ứng dụng khớp", $"{matrixRows.Count}"),
                    new VinaPdfKpi("Gắn VinaCore.Core", $"{plat.EcosystemMatrix.Count(x => x.HasVinaCore)}"),
                    new VinaPdfKpi("Actionable Copilot", $"{plat.EcosystemMatrix.Count(x => x.HasCopilot)}"),
                    new VinaPdfKpi("PdfSharpCore & Mobile", $"{plat.EcosystemMatrix.Count(x => x.HasPdfSharpCore)} / {plat.EcosystemMatrix.Count(x => x.HasMobileResponsive)}")
                ],
                Columns =
                [
                    new VinaPdfColumn("Ứng dụng", 1.5),
                    new VinaPdfColumn("Phân hệ", 1.5),
                    new VinaPdfColumn(".NET", 0.9),
                    new VinaPdfColumn("React", 0.9),
                    new VinaPdfColumn("Core", 0.6),
                    new VinaPdfColumn("UI-Kit", 0.7),
                    new VinaPdfColumn("Copilot", 0.7),
                    new VinaPdfColumn("Consent", 0.7),
                    new VinaPdfColumn("PdfSharp", 0.8),
                    new VinaPdfColumn("Mobile", 0.7),
                    new VinaPdfColumn("Commit", 0.8)
                ],
                Rows = matrixRows,
                SignOff = new VinaPdfSignOff("Người kiểm tra", "Platform Engineering", "Phê duyệt", "Kiến trúc sư Hệ thống")
            });
        }

        if (normalizedTab == "commits")
        {
            var commitRows = plat.PlatformCommits.Select(c => (IReadOnlyList<string>)
            [
                c.ShortSha,
                c.DateIso.Length >= 16 ? c.DateIso[..16].Replace('T', ' ') : c.DateIso,
                c.Author,
                c.Subject,
                $"{c.Files.Count} tệp"
            ]).ToList();

            return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
            {
                Title = "LỊCH SỬ COMMIT THƯ VIỆN CHUẨN _PLATFORM",
                Subtitle = $"VinaCore.Core v{plat.PlatformVersion} & @vinacore/ui-kit v{plat.UiKitVersion}",
                SystemName = "MiniDevHub Platform Changelog",
                DocumentCode = $"PLC-{commitRows.Count}",
                Landscape = true,
                Kpis =
                [
                    new VinaPdfKpi("Số commit _platform", $"{commitRows.Count}"),
                    new VinaPdfKpi("VinaCore.Core", $"v{plat.PlatformVersion}"),
                    new VinaPdfKpi("@vinacore/ui-kit", $"v{plat.UiKitVersion}")
                ],
                Columns =
                [
                    new VinaPdfColumn("SHA", 0.8),
                    new VinaPdfColumn("Thời gian UTC", 1.3),
                    new VinaPdfColumn("Tác giả", 1.3),
                    new VinaPdfColumn("Thông điệp Commit", 3.6),
                    new VinaPdfColumn("Tệp đổi", 0.8, AlignRight: true)
                ],
                Rows = commitRows
            });
        }

        static string FormatSha256Prefix(string? sha) =>
            string.IsNullOrEmpty(sha) ? "—" : (sha.Length > 16 ? sha[..16] + "…" : sha);

        var rows = plat.CoreFiles.Select(f => (IReadOnlyList<string>)
        [
            "VinaCore.Core",
            f.Module,
            f.RelativePath,
            $"{f.Lines} dòng",
            FormatSha256Prefix(f.Sha256)
        ]).Concat(plat.UiKitFiles.Select(u => (IReadOnlyList<string>)
        [
            "@vinacore/ui-kit",
            u.ComponentType,
            u.RelativePath,
            $"{u.Lines} dòng",
            FormatSha256Prefix(u.Sha256)
        ])).ToList();

        return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
        {
            Title = "BÁO CÁO KIỂM KÊ THƯ VIỆN CHUẨN _PLATFORM & CHECKSUM SHA-256",
            Subtitle = $"VinaCore.Core {plat.PlatformVersion} ({plat.DotnetTarget}) • @vinacore/ui-kit {plat.UiKitVersion} (React {plat.ReactVersion})",
            SystemName = "MiniDevHub Platform Inventory",
            DocumentCode = $"PLAT-{plat.PlatformVersion}",
            Landscape = true,
            Kpis =
            [
                new VinaPdfKpi("Tệp VinaCore.Core", $"{plat.CoreFileCount}"),
                new VinaPdfKpi("Tệp @vinacore/ui-kit", $"{plat.UiKitFileCount}"),
                new VinaPdfKpi("App gắn VinaCore", $"{plat.MatrixSummary.WithVinaCore}/{plat.MatrixSummary.TotalApps}"),
                new VinaPdfKpi("App gắn Copilot", $"{plat.MatrixSummary.WithCopilot}/{plat.MatrixSummary.TotalApps}")
            ],
            Columns =
            [
                new VinaPdfColumn("Thư viện", 1.3),
                new VinaPdfColumn("Nhóm", 1.1),
                new VinaPdfColumn("Đường dẫn tệp", 2.8),
                new VinaPdfColumn("Độ dài", 0.8, AlignRight: true),
                new VinaPdfColumn("SHA-256 (Prefix)", 1.5)
            ],
            Rows = rows
        });
    }

    public async Task<byte[]> ExportReleaseNotesExcelAsync(string? query, string? wave, string? status, CancellationToken ct = default)
    {
        var data = await _releaseNotes.ListAsync(query, wave, status, 1, 100, ct);
        var rows = data.Items.Select(r => (IReadOnlyList<object?>)
        [
            r.ReleaseCode, r.WaveTag, r.Title, r.TargetApps, r.PlatformVersion, r.Status, r.Author, r.Summary, r.CreatedAtUtc.ToString("yyyy-MM-dd HH:mm")
        ]).ToList();

        return VinaExcelWriter.GenerateSingleSheet(
            sheetName: "ReleaseNotes",
            title: "NHẬT KÝ PHÁT HÀNH & GHI CHÚ KỸ THUẬT VINACORE",
            columns:
            [
                new VinaExcelColumn("Mã Release", VinaExcelFormat.Text, 16),
                new VinaExcelColumn("Đợt (Wave)", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Tiêu đề phát hành", VinaExcelFormat.Text, 40),
                new VinaExcelColumn("Ứng dụng áp dụng", VinaExcelFormat.Text, 24),
                new VinaExcelColumn("Platform Ver", VinaExcelFormat.Text, 14),
                new VinaExcelColumn("Trạng thái", VinaExcelFormat.Text, 12),
                new VinaExcelColumn("Tác giả", VinaExcelFormat.Text, 18),
                new VinaExcelColumn("Tóm tắt", VinaExcelFormat.Text, 48),
                new VinaExcelColumn("Ngày tạo UTC", VinaExcelFormat.Text, 18)
            ],
            rows: rows);
    }

    public async Task<byte[]> ExportReleaseNotesPdfAsync(string? query, string? wave, string? status, CancellationToken ct = default)
    {
        var data = await _releaseNotes.ListAsync(query, wave, status, 1, 100, ct);
        var rows = data.Items.Select(r => (IReadOnlyList<string>)
        [
            r.ReleaseCode,
            r.WaveTag,
            r.Title,
            r.TargetApps,
            r.Status,
            r.Author
        ]).ToList();

        return VinaPdfWriter.Generate(new VinaPdfDocumentRequest
        {
            Title = "BÁO CÁO NHẬT KÝ PHÁT HÀNH (RELEASE NOTES)",
            Subtitle = "Theo dõi các đợt nâng cấp thư viện chuẩn, React SPA & tính năng toàn hệ sinh thái",
            SystemName = "MiniDevHub Release Ledger",
            DocumentCode = $"REL-{data.Total}",
            Landscape = true,
            Kpis =
            [
                new VinaPdfKpi("Tổng Release Notes", $"{data.Total}"),
                new VinaPdfKpi("Đã kiểm định", $"{data.Items.Count(x => x.Status == "Verified")}"),
                new VinaPdfKpi("Đã phát hành", $"{data.Items.Count(x => x.Status == "Published")}")
            ],
            Columns =
            [
                new VinaPdfColumn("Mã", 1.1),
                new VinaPdfColumn("Wave", 1.2),
                new VinaPdfColumn("Tiêu đề", 3.0),
                new VinaPdfColumn("Ứng dụng", 1.6),
                new VinaPdfColumn("Trạng thái", 0.9),
                new VinaPdfColumn("Người lập", 1.2)
            ],
            Rows = rows,
            SignOff = new VinaPdfSignOff("Kỹ sư Phát hành", "DevOps & Platform Team", "Trưởng nhóm Kỹ thuật", "VinaCore Engineering Lead")
        });
    }
}
