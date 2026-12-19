using MiniDevHub.Data;
using MiniDevHub.Models;
using MiniDevHub.Services;
using VinaCore.Core.Copilot;

namespace MiniDevHub.Copilot;

public sealed class SearchDocsTool : IVinaCopilotTool
{
    private readonly SnapshotCatalogService _snapshots;

    public SearchDocsTool(SnapshotCatalogService snapshots) => _snapshots = snapshots;

    public string Name => "search_docs";
    public string DisplayName => "Tìm kiếm Tài liệu & 36 Blueprints";
    public string Description => "Tìm kiếm toàn văn trong tài liệu kiến trúc tổng thể, báo cáo kiểm toán nguồn, quy trình chuẩn và 36 Blueprint nghiệp vụ.";
    public CopilotAccessMode AccessMode => CopilotAccessMode.ReadOnly;
    public IReadOnlyList<string> AllowedRoles => ["*"];
    public IReadOnlyList<string> VietnameseKeywords =>
        ["tai lieu", "blueprint", "ban thiet ke", "kiem toan", "kien truc", "tim doc", "search docs", "quy trinh", "responsive", "dropship"];
    public IReadOnlyList<VinaCopilotParameter> Parameters =>
    [
        new("query", "string", "Từ khóa tìm kiếm trong tài liệu hoặc tên app", true),
        new("category", "string", "Nhóm tài liệu (Kiến trúc Tổng thể, Kiểm toán Nguồn, Quy trình Chuẩn, 36 Blueprint Nghiệp vụ)", false)
    ];

    public Task<CopilotToolResult> ExecuteAsync(
        IReadOnlyDictionary<string, object?> arguments,
        CopilotActorContext actor,
        CancellationToken ct = default)
    {
        var query = arguments.TryGetValue("query", out var qVal) ? qVal?.ToString() : string.Empty;
        var category = arguments.TryGetValue("category", out var cVal) ? cVal?.ToString() : null;

        var res = _snapshots.SearchDocs(category, query, 1, 8);
        if (res.Items.Count == 0 && !string.IsNullOrWhiteSpace(query))
        {
            // Retry extracting individual app or core terms when sentence prompt is long
            var fallbackTerms = query.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Where(w => w.Length >= 3)
                .OrderByDescending(w => w.Length);
            foreach (var term in fallbackTerms)
            {
                var attempt = _snapshots.SearchDocs(category, term, 1, 8);
                if (attempt.Items.Count > 0)
                {
                    res = attempt;
                    break;
                }
            }
        }

        var rows = res.Items.Take(6).Select(d => (IReadOnlyList<string>)
        [
            d.Slug,
            d.Category,
            d.AppName,
            d.Title,
            $"{d.WordCount:N0}"
        ]).ToList();

        return Task.FromResult(new CopilotToolResult(
            Summary: $"Tìm thấy {res.Total} tài liệu phù hợp (trong tổng {res.CoreDocCount + res.BlueprintCount} tài liệu & Blueprint).",
            Table: new CopilotTableData("Kết quả Tra cứu Tài liệu", ["Slug", "Nhóm", "Phạm vi", "Tiêu đề", "Số từ"], rows),
            ExportLinks:
            [
                new CopilotExportLink("Xuất Excel Danh mục", "xlsx", $"/api/v1/export/docs.xlsx?query={Uri.EscapeDataString(query ?? string.Empty)}"),
                new CopilotExportLink("In PDF Danh mục", "pdf", $"/api/v1/export/docs.pdf?query={Uri.EscapeDataString(query ?? string.Empty)}")
            ]));
    }
}

public sealed class QueryCommitHistoryTool : IVinaCopilotTool
{
    private readonly SnapshotCatalogService _snapshots;

    public QueryCommitHistoryTool(SnapshotCatalogService snapshots) => _snapshots = snapshots;

    public string Name => "query_commit_history";
    public string DisplayName => "Tra cứu Lịch sử Commit Git Toàn hệ thống";
    public string Description => "Tra cứu các commit gần nhất theo ứng dụng, đợt triển khai (wave), tác giả hoặc mã SHA trên toàn bộ 40+ repo.";
    public CopilotAccessMode AccessMode => CopilotAccessMode.ReadOnly;
    public IReadOnlyList<string> AllowedRoles => ["*"];
    public IReadOnlyList<string> VietnameseKeywords =>
        ["commit", "git", "lich su", "sha", "branch", "nhanh", "push", "repo", "thay doi ma nguon"];
    public IReadOnlyList<VinaCopilotParameter> Parameters =>
    [
        new("app", "string", "Tên ứng dụng (VD: MiniSales, MiniDMS, _platform)", false),
        new("query", "string", "Từ khóa commit hoặc SHA", false),
        new("wave", "string", "Đợt (wave-1-export-auth, wave-2-react-spa, wave-3-enterprise, wave-4-platform)", false)
    ];

    public Task<CopilotToolResult> ExecuteAsync(
        IReadOnlyDictionary<string, object?> arguments,
        CopilotActorContext actor,
        CancellationToken ct = default)
    {
        var app = arguments.TryGetValue("app", out var aVal) ? aVal?.ToString() : null;
        var wave = arguments.TryGetValue("wave", out var wVal) ? wVal?.ToString() : null;
        var query = arguments.TryGetValue("query", out var qVal) ? qVal?.ToString() : null;

        var allSample = _snapshots.QueryCommits(null, null, null, null, null, 1, 1);
        if (string.IsNullOrWhiteSpace(app) && !string.IsNullOrWhiteSpace(query))
        {
            var matchedRepo = allSample.Repos.FirstOrDefault(r =>
                query.Contains(r.App, StringComparison.OrdinalIgnoreCase));
            if (matchedRepo is not null)
            {
                app = matchedRepo.App;
                query = null;
            }
        }

        if (!string.IsNullOrWhiteSpace(query) && query.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length > 3)
        {
            // Natural Vietnamese question -> show latest filtered commits instead of strict full-sentence filter
            query = null;
        }

        var res = _snapshots.QueryCommits(app, wave, null, null, query, 1, 10);
        var rows = res.Items.Take(8).Select(c => (IReadOnlyList<string>)
        [
            c.App,
            c.ShortSha,
            c.WaveTag,
            c.DateIso.Length >= 10 ? c.DateIso[..10] : c.DateIso,
            c.Subject
        ]).ToList();

        return Task.FromResult(new CopilotToolResult(
            Summary: $"Có {res.Total} commit phù hợp trên {res.Repos.Count} repository (hiển thị tối đa 8 commit gần nhất).",
            Table: new CopilotTableData("Lịch sử Commit Git", ["App", "SHA", "Wave", "Ngày", "Thông điệp"], rows),
            ExportLinks:
            [
                new CopilotExportLink("Xuất Excel Git Log", "xlsx", $"/api/v1/export/git-history.xlsx?appName={Uri.EscapeDataString(app ?? string.Empty)}"),
                new CopilotExportLink("In PDF Git Log", "pdf", $"/api/v1/export/git-history.pdf?appName={Uri.EscapeDataString(app ?? string.Empty)}")
            ]));
    }
}

public sealed class InspectPlatformChangelogTool : IVinaCopilotTool
{
    private readonly SnapshotCatalogService _snapshots;

    public InspectPlatformChangelogTool(SnapshotCatalogService snapshots) => _snapshots = snapshots;

    public string Name => "inspect_platform_changelog";
    public string DisplayName => "Kiểm tra Phiên bản & SHA-256 Thư viện Chuẩn _platform";
    public string Description => "Xem danh sách tệp, kích thước, SHA-256 và lịch sử thay đổi của VinaCore.Core (.NET 10/8) và @vinacore/ui-kit (React 19.3.1).";
    public CopilotAccessMode AccessMode => CopilotAccessMode.ReadOnly;
    public IReadOnlyList<string> AllowedRoles => ["*"];
    public IReadOnlyList<string> VietnameseKeywords =>
        ["thu vien", "vinacore.core", "ui-kit", "checksum", "sha256", "sha-256", "platform", "changelog", "_platform"];
    public IReadOnlyList<VinaCopilotParameter> Parameters =>
    [
        new("query", "string", "Tên tệp hoặc module (VD: Pdf, Consent, Copilot, Drawer)", false)
    ];

    public Task<CopilotToolResult> ExecuteAsync(
        IReadOnlyDictionary<string, object?> arguments,
        CopilotActorContext actor,
        CancellationToken ct = default)
    {
        var query = arguments.TryGetValue("query", out var qVal) ? qVal?.ToString() : string.Empty;
        var plat = _snapshots.GetPlatformChangelog();

        var combined = plat.CoreFiles.Select(f => (Pkg: "VinaCore.Core", f.Module, f.RelativePath, f.Lines, f.Sha256))
            .Concat(plat.UiKitFiles.Select(u => (Pkg: "@vinacore/ui-kit", Module: u.ComponentType, u.RelativePath, u.Lines, u.Sha256)))
            .ToList();

        var filtered = combined;
        if (!string.IsNullOrWhiteSpace(query) && query.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length <= 3)
        {
            var hit = combined.Where(x =>
                x.RelativePath.Contains(query.Trim(), StringComparison.OrdinalIgnoreCase) ||
                x.Module.Contains(query.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
            if (hit.Count > 0) filtered = hit;
        }

        var rows = filtered.Take(8).Select(x => (IReadOnlyList<string>)
        [
            x.Pkg,
            x.Module,
            x.RelativePath,
            $"{x.Lines} dòng",
            x.Sha256[..14] + "…"
        ]).ToList();

        return Task.FromResult(new CopilotToolResult(
            Summary: $"Thư viện chuẩn hiện tại: VinaCore.Core v{plat.PlatformVersion} ({plat.CoreFileCount} tệp, {plat.DotnetTarget}) & @vinacore/ui-kit v{plat.UiKitVersion} ({plat.UiKitFileCount} tệp, React {plat.ReactVersion}).",
            Table: new CopilotTableData("Thành phần Thư viện Chuẩn _platform", ["Gói", "Module", "Tệp", "Dòng", "SHA-256"], rows),
            ExportLinks:
            [
                new CopilotExportLink("Xuất Excel Checksum", "xlsx", "/api/v1/export/platform.xlsx"),
                new CopilotExportLink("In PDF Kiểm kê Platform", "pdf", "/api/v1/export/platform.pdf")
            ]));
    }
}

public sealed class CheckEcosystemMatrixTool : IVinaCopilotTool
{
    private readonly SnapshotCatalogService _snapshots;

    public CheckEcosystemMatrixTool(SnapshotCatalogService snapshots) => _snapshots = snapshots;

    public string Name => "check_ecosystem_matrix";
    public string DisplayName => "Kiểm tra Ma trận Đồng bộ Toàn hệ sinh thái";
    public string Description => "Thống kê tỷ lệ phủ VinaCore.Core, @vinacore/ui-kit, PdfSharpCore, Mobile 390x844, Copilot, Consent và liệt kê các app còn thiếu.";
    public CopilotAccessMode AccessMode => CopilotAccessMode.ReadOnly;
    public IReadOnlyList<string> AllowedRoles => ["*"];
    public IReadOnlyList<string> VietnameseKeywords =>
        ["ma tran", "dong bo", "he sinh thai", "ty le phu", "app nao thieu", "questpdf", "matrix", "coverage", "kiem tra toan bo"];
    public IReadOnlyList<VinaCopilotParameter> Parameters =>
    [
        new("gap", "string", "Bộ lọc thiếu chuẩn (missing_vinacore, missing_copilot, missing_mobile, uses_questpdf, all)", false)
    ];

    public Task<CopilotToolResult> ExecuteAsync(
        IReadOnlyDictionary<string, object?> arguments,
        CopilotActorContext actor,
        CancellationToken ct = default)
    {
        var gap = arguments.TryGetValue("gap", out var gVal) ? gVal?.ToString() : null;
        var q = arguments.TryGetValue("query", out var qVal) ? qVal?.ToString() : string.Empty;
        var normQ = VinaVietnameseIntentRouter.Normalize(q ?? string.Empty);

        if (string.IsNullOrWhiteSpace(gap))
        {
            if (normQ.Contains("copilot")) gap = "missing_copilot";
            else if (normQ.Contains("mobile")) gap = "missing_mobile";
            else if (normQ.Contains("questpdf")) gap = "uses_questpdf";
            else if (normQ.Contains("thieu") || normQ.Contains("chua")) gap = "missing_vinacore";
        }

        var plat = _snapshots.GetPlatformChangelog(null, gap, null);
        var s = plat.MatrixSummary;

        var rows = plat.EcosystemMatrix.Take(10).Select(m => (IReadOnlyList<string>)
        [
            m.App,
            string.IsNullOrWhiteSpace(m.CsprojTfm) ? "—" : m.CsprojTfm,
            m.HasVinaCore ? "✓" : "Thiếu",
            m.HasCopilot ? "✓" : "Thiếu",
            m.HasMobileResponsive ? "✓" : "Thiếu",
            m.HasPdfSharpCore ? "✓" : "Thiếu"
        ]).ToList();

        return Task.FromResult(new CopilotToolResult(
            Summary: $"Toàn hệ sinh thái có {s.TotalApps} app: {s.WithVinaCore}/{s.TotalApps} gắn VinaCore.Core, {s.WithPdfSharpCore}/{s.TotalApps} dùng PdfSharpCore, {s.WithMobile}/{s.TotalApps} Mobile 390x844, {s.WithCopilot}/{s.TotalApps} Copilot, {s.WithConsent}/{s.TotalApps} Consent NĐ 13/2023.",
            Table: new CopilotTableData("Ma trận Đồng bộ Hệ sinh thái", ["Ứng dụng", ".NET", "VinaCore", "Copilot", "Mobile", "PdfSharp"], rows),
            ExportLinks:
            [
                new CopilotExportLink("Xuất Excel Ma trận", "xlsx", "/api/v1/export/platform.xlsx"),
                new CopilotExportLink("In PDF Ma trận", "pdf", "/api/v1/export/platform.pdf")
            ]));
    }
}

public sealed class RecordReleaseNoteTool : IVinaCopilotTool
{
    private readonly ReleaseNoteStore _store;

    public RecordReleaseNoteTool(ReleaseNoteStore store) => _store = store;

    public string Name => "record_release_note";
    public string DisplayName => "Ghi nhận Nhật ký Phát hành (Release Note)";
    public string Description => "Tạo mới một ghi chú phát hành vào CSDL của MiniDevHub (yêu cầu quyền Developer/ReleaseManager/Admin và Thẻ Xác Nhận).";
    public CopilotAccessMode AccessMode => CopilotAccessMode.Mutating;
    public IReadOnlyList<string> AllowedRoles => ["Admin", "ReleaseManager", "Developer"];
    public IReadOnlyList<string> VietnameseKeywords =>
        ["ghi nhan", "tao release", "release note", "nhat ky phat hanh", "phat hanh moi", "them ghi chu", "record release"];
    public IReadOnlyList<VinaCopilotParameter> Parameters =>
    [
        new("title", "string", "Tiêu đề bản phát hành mới", true),
        new("waveTag", "string", "Đợt triển khai (VD: wave-4-platform)", false),
        new("targetApps", "string", "Ứng dụng áp dụng", false),
        new("summary", "string", "Tóm tắt thay đổi chính", true)
    ];

    public async Task<CopilotToolResult> ExecuteAsync(
        IReadOnlyDictionary<string, object?> arguments,
        CopilotActorContext actor,
        CancellationToken ct = default)
    {
        var rawQuery = arguments.TryGetValue("query", out var qv) ? qv?.ToString()?.Trim() : null;
        var title = arguments.TryGetValue("title", out var tv) ? tv?.ToString()?.Trim() : null;
        var wave = arguments.TryGetValue("waveTag", out var wv) ? wv?.ToString()?.Trim() : null;
        var targetApps = arguments.TryGetValue("targetApps", out var av) ? av?.ToString()?.Trim() : null;
        var summary = arguments.TryGetValue("summary", out var sv) ? sv?.ToString()?.Trim() : null;

        if (string.IsNullOrWhiteSpace(title))
        {
            title = !string.IsNullOrWhiteSpace(rawQuery)
                ? (rawQuery.Length > 90 ? rawQuery[..90] : rawQuery)
                : $"Cập nhật hệ thống ngày {DateTime.UtcNow.AddHours(7):dd/MM/yyyy}";
        }

        if (string.IsNullOrWhiteSpace(summary))
        {
            summary = !string.IsNullOrWhiteSpace(rawQuery) ? rawQuery : title;
        }

        if (string.IsNullOrWhiteSpace(wave))
        {
            wave = "wave-4-platform";
        }

        if (string.IsNullOrWhiteSpace(targetApps))
        {
            targetApps = "MiniDevHub, VinaCore Ecosystem";
        }

        var created = await _store.CreateAsync(
            new CreateReleaseNoteRequest(
                Title: title,
                WaveTag: wave,
                TargetApps: targetApps,
                PlatformVersion: "v1.0.0",
                Summary: summary,
                HighlightsMarkdown: $"- Khởi tạo qua DevHubCopilot bởi {actor.FullName ?? actor.UserId}\n- {summary}",
                Author: actor.FullName ?? actor.UserId,
                Status: "Published"),
            actor.FullName ?? actor.UserId,
            ct);

        return new CopilotToolResult(
            Summary: $"Đã ghi nhận thành công Nhật ký Phát hành **{created.ReleaseCode}**: {created.Title}.",
            EntityCode: created.ReleaseCode,
            Table: new CopilotTableData(
                "Release Note vừa tạo",
                ["Mã", "Wave", "Phạm vi", "Trạng thái", "Tác giả"],
                [[created.ReleaseCode, created.WaveTag, created.TargetApps, created.Status, created.Author]]),
            ExportLinks:
            [
                new CopilotExportLink("Xuất Excel Release Notes", "xlsx", "/api/v1/export/release-notes.xlsx"),
                new CopilotExportLink("In PDF Release Notes", "pdf", "/api/v1/export/release-notes.pdf")
            ]);
    }
}
