using System.Data.Common;
using MiniDevHub.Models;
using VinaCore.Core.Data;

namespace MiniDevHub.Data;

public sealed class ReleaseNoteStore : IAsyncDisposable
{
    private readonly VinaDbConnectionPool _pool;
    private readonly SemaphoreSlim _schemaGate = new(1, 1);
    private readonly string _connectionString;
    private bool _ready;

    public ReleaseNoteStore(string connectionString)
    {
        _pool = new VinaDbConnectionPool(connectionString);
        _connectionString = connectionString;
    }

    public async Task EnsureSchemaAndSeedAsync(CancellationToken ct = default)
    {
        if (_ready) return;
        await _schemaGate.WaitAsync(ct);
        try
        {
            if (_ready) return;
            // Hai tiến trình khởi động cùng lúc (rolling deploy) phải lần lượt tạo bảng và nạp dữ liệu
            await using var startupLock = await VinaCore.Core.Data.VinaSafeMigrator.LockStartupAsync(_connectionString, "minidevhub", ct);
            await _pool.ExecuteAsync(async conn =>
            {
                const string ddl = """
                    CREATE TABLE IF NOT EXISTS "DevHubReleaseNotes" (
                        "Id" VARCHAR(64) PRIMARY KEY,
                        "ReleaseCode" VARCHAR(64) NOT NULL,
                        "Title" VARCHAR(256) NOT NULL,
                        "WaveTag" VARCHAR(64) NOT NULL,
                        "TargetApps" VARCHAR(512) NOT NULL,
                        "PlatformVersion" VARCHAR(64) NOT NULL,
                        "Summary" TEXT NOT NULL,
                        "HighlightsMarkdown" TEXT NOT NULL,
                        "Author" VARCHAR(128) NOT NULL,
                        "Status" VARCHAR(32) NOT NULL,
                        "CreatedAtUtc" VARCHAR(64) NOT NULL,
                        "UpdatedAtUtc" VARCHAR(64) NOT NULL
                    );
                    CREATE INDEX IF NOT EXISTS "IX_DevHubReleaseNotes_CreatedAt" ON "DevHubReleaseNotes" ("CreatedAtUtc");
                    """;
                await VinaSafeMigrator.ExecuteDdlAsync(conn, ddl, ct);

                await using var countCmd = conn.CreateCommand();
                countCmd.CommandText = "SELECT COUNT(1) FROM \"DevHubReleaseNotes\";";
                var existingCount = Convert.ToInt64(await countCmd.ExecuteScalarAsync(ct));
                if (existingCount == 0)
                {
                    foreach (var seed in BuildInitialSeedRecords())
                    {
                        await InsertRowAsync(conn, seed, ct);
                    }
                }
            }, ct);
            _ready = true;
        }
        finally
        {
            _schemaGate.Release();
        }
    }

    public async Task<PagedReleaseNotesResponse> ListAsync(
        string? query = null,
        string? wave = null,
        string? status = null,
        int page = 1,
        int pageSize = 15,
        CancellationToken ct = default)
    {
        await EnsureSchemaAndSeedAsync(ct);

        return await _pool.ExecuteAsync(async conn =>
        {
            var where = new List<string> { "1 = 1" };
            var parameters = new List<(string Name, object? Value)>();

            if (!string.IsNullOrWhiteSpace(wave) && !wave.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                where.Add("\"WaveTag\" = @wave");
                parameters.Add(("@wave", wave.Trim()));
            }

            if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                where.Add("\"Status\" = @status");
                parameters.Add(("@status", status.Trim()));
            }

            if (!string.IsNullOrWhiteSpace(query))
            {
                where.Add("(lower(\"Title\") LIKE @q OR lower(\"ReleaseCode\") LIKE @q OR lower(\"TargetApps\") LIKE @q OR lower(\"Summary\") LIKE @q)");
                parameters.Add(("@q", $"%{query.Trim().ToLowerInvariant()}%"));
            }

            var whereSql = string.Join(" AND ", where);

            await using var cntCmd = conn.CreateCommand();
            cntCmd.CommandText = string.Concat("SELECT COUNT(1) FROM \"DevHubReleaseNotes\" WHERE ", whereSql, ";");
            foreach (var p in parameters) VinaDbUtil.AddParameter(cntCmd, p.Name, p.Value);
            var total = Convert.ToInt32(await cntCmd.ExecuteScalarAsync(ct));

            var safeSize = Math.Clamp(pageSize, 1, 100);
            var totalPages = Math.Max(1, (int)Math.Ceiling(total / (double)safeSize));
            var safePage = Math.Clamp(page, 1, totalPages);
            var offset = (safePage - 1) * safeSize;

            await using var listCmd = conn.CreateCommand();
            listCmd.CommandText = string.Concat(
                "SELECT \"Id\", \"ReleaseCode\", \"Title\", \"WaveTag\", \"TargetApps\", \"PlatformVersion\", ",
                "\"Summary\", \"HighlightsMarkdown\", \"Author\", \"Status\", \"CreatedAtUtc\", \"UpdatedAtUtc\" ",
                "FROM \"DevHubReleaseNotes\" ",
                "WHERE ", whereSql, " ",
                "ORDER BY \"CreatedAtUtc\" DESC ",
                "LIMIT @lim OFFSET @off;");
            foreach (var p in parameters) VinaDbUtil.AddParameter(listCmd, p.Name, p.Value);
            VinaDbUtil.AddParameter(listCmd, "@lim", safeSize);
            VinaDbUtil.AddParameter(listCmd, "@off", offset);

            var items = new List<ReleaseNoteRecord>();
            await using var reader = await listCmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                items.Add(ReadRow(reader));
            }

            return new PagedReleaseNotesResponse(total, safePage, safeSize, totalPages, items);
        }, ct);
    }

    public async Task<ReleaseNoteRecord?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        await EnsureSchemaAndSeedAsync(ct);

        return await _pool.ExecuteAsync(async conn =>
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT "Id", "ReleaseCode", "Title", "WaveTag", "TargetApps", "PlatformVersion",
                       "Summary", "HighlightsMarkdown", "Author", "Status", "CreatedAtUtc", "UpdatedAtUtc"
                FROM "DevHubReleaseNotes"
                WHERE "Id" = @id OR "ReleaseCode" = @id
                LIMIT 1;
                """;
            VinaDbUtil.AddParameter(cmd, "@id", id.Trim());
            await using var reader = await cmd.ExecuteReaderAsync(ct);
            return await reader.ReadAsync(ct) ? ReadRow(reader) : null;
        }, ct);
    }

    public async Task<ReleaseNoteRecord> CreateAsync(CreateReleaseNoteRequest req, string? actorName = null, CancellationToken ct = default)
    {
        await EnsureSchemaAndSeedAsync(ct);
        var now = DateTimeOffset.UtcNow;
        var suffix = Random.Shared.Next(100, 999);
        var record = new ReleaseNoteRecord(
            Id: Guid.NewGuid().ToString("N"),
            ReleaseCode: $"REL-{now:yyyyMMdd}-{suffix}",
            Title: req.Title.Trim(),
            WaveTag: string.IsNullOrWhiteSpace(req.WaveTag) ? "wave-4-platform" : req.WaveTag.Trim(),
            TargetApps: string.IsNullOrWhiteSpace(req.TargetApps) ? "Toàn hệ sinh thái" : req.TargetApps.Trim(),
            PlatformVersion: string.IsNullOrWhiteSpace(req.PlatformVersion) ? "v1.0.0" : req.PlatformVersion.Trim(),
            Summary: req.Summary.Trim(),
            HighlightsMarkdown: string.IsNullOrWhiteSpace(req.HighlightsMarkdown) ? $"- {req.Summary.Trim()}" : req.HighlightsMarkdown.Trim(),
            Author: string.IsNullOrWhiteSpace(req.Author) ? (actorName ?? "VinaCore Engineering") : req.Author.Trim(),
            Status: NormalizeStatus(req.Status),
            CreatedAtUtc: now,
            UpdatedAtUtc: now);

        await _pool.ExecuteAsync(conn => InsertRowAsync(conn, record, ct), ct);
        return record;
    }

    public async Task<ReleaseNoteRecord?> UpdateAsync(string id, UpdateReleaseNoteRequest req, CancellationToken ct = default)
    {
        await EnsureSchemaAndSeedAsync(ct);
        var existing = await GetByIdAsync(id, ct);
        if (existing is null) return null;

        var updated = existing with
        {
            Title = req.Title.Trim(),
            WaveTag = string.IsNullOrWhiteSpace(req.WaveTag) ? existing.WaveTag : req.WaveTag.Trim(),
            TargetApps = string.IsNullOrWhiteSpace(req.TargetApps) ? existing.TargetApps : req.TargetApps.Trim(),
            PlatformVersion = string.IsNullOrWhiteSpace(req.PlatformVersion) ? existing.PlatformVersion : req.PlatformVersion.Trim(),
            Summary = req.Summary.Trim(),
            HighlightsMarkdown = string.IsNullOrWhiteSpace(req.HighlightsMarkdown) ? existing.HighlightsMarkdown : req.HighlightsMarkdown.Trim(),
            Author = string.IsNullOrWhiteSpace(req.Author) ? existing.Author : req.Author.Trim(),
            Status = string.IsNullOrWhiteSpace(req.Status) ? existing.Status : NormalizeStatus(req.Status),
            UpdatedAtUtc = DateTimeOffset.UtcNow
        };

        await _pool.ExecuteAsync(async conn =>
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                UPDATE "DevHubReleaseNotes"
                SET "Title" = @title,
                    "WaveTag" = @wave,
                    "TargetApps" = @apps,
                    "PlatformVersion" = @pver,
                    "Summary" = @sum,
                    "HighlightsMarkdown" = @md,
                    "Author" = @auth,
                    "Status" = @st,
                    "UpdatedAtUtc" = @upd
                WHERE "Id" = @id;
                """;
            VinaDbUtil.AddParameter(cmd, "@title", updated.Title);
            VinaDbUtil.AddParameter(cmd, "@wave", updated.WaveTag);
            VinaDbUtil.AddParameter(cmd, "@apps", updated.TargetApps);
            VinaDbUtil.AddParameter(cmd, "@pver", updated.PlatformVersion);
            VinaDbUtil.AddParameter(cmd, "@sum", updated.Summary);
            VinaDbUtil.AddParameter(cmd, "@md", updated.HighlightsMarkdown);
            VinaDbUtil.AddParameter(cmd, "@auth", updated.Author);
            VinaDbUtil.AddParameter(cmd, "@st", updated.Status);
            VinaDbUtil.AddParameter(cmd, "@upd", updated.UpdatedAtUtc.ToString("O"));
            VinaDbUtil.AddParameter(cmd, "@id", existing.Id);
            await cmd.ExecuteNonQueryAsync(ct);
        }, ct);

        return updated;
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        await EnsureSchemaAndSeedAsync(ct);
        return await _pool.ExecuteAsync(async conn =>
        {
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = """DELETE FROM "DevHubReleaseNotes" WHERE "Id" = @id OR "ReleaseCode" = @id;""";
            VinaDbUtil.AddParameter(cmd, "@id", id.Trim());
            var affected = await cmd.ExecuteNonQueryAsync(ct);
            return affected > 0;
        }, ct);
    }

    private static async Task InsertRowAsync(DbConnection conn, ReleaseNoteRecord r, CancellationToken ct)
    {
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            INSERT INTO "DevHubReleaseNotes" (
                "Id", "ReleaseCode", "Title", "WaveTag", "TargetApps", "PlatformVersion",
                "Summary", "HighlightsMarkdown", "Author", "Status", "CreatedAtUtc", "UpdatedAtUtc"
            ) VALUES (
                @id, @code, @title, @wave, @apps, @pver, @sum, @md, @auth, @st, @crt, @upd
            );
            """;
        VinaDbUtil.AddParameter(cmd, "@id", r.Id);
        VinaDbUtil.AddParameter(cmd, "@code", r.ReleaseCode);
        VinaDbUtil.AddParameter(cmd, "@title", r.Title);
        VinaDbUtil.AddParameter(cmd, "@wave", r.WaveTag);
        VinaDbUtil.AddParameter(cmd, "@apps", r.TargetApps);
        VinaDbUtil.AddParameter(cmd, "@pver", r.PlatformVersion);
        VinaDbUtil.AddParameter(cmd, "@sum", r.Summary);
        VinaDbUtil.AddParameter(cmd, "@md", r.HighlightsMarkdown);
        VinaDbUtil.AddParameter(cmd, "@auth", r.Author);
        VinaDbUtil.AddParameter(cmd, "@st", r.Status);
        VinaDbUtil.AddParameter(cmd, "@crt", r.CreatedAtUtc.ToString("O"));
        VinaDbUtil.AddParameter(cmd, "@upd", r.UpdatedAtUtc.ToString("O"));
        await cmd.ExecuteNonQueryAsync(ct);
    }

    private static ReleaseNoteRecord ReadRow(DbDataReader reader) => new(
        Id: reader.GetString(0),
        ReleaseCode: reader.GetString(1),
        Title: reader.GetString(2),
        WaveTag: reader.GetString(3),
        TargetApps: reader.GetString(4),
        PlatformVersion: reader.GetString(5),
        Summary: reader.GetString(6),
        HighlightsMarkdown: reader.GetString(7),
        Author: reader.GetString(8),
        Status: reader.GetString(9),
        CreatedAtUtc: DateTimeOffset.Parse(reader.GetString(10)),
        UpdatedAtUtc: DateTimeOffset.Parse(reader.GetString(11)));

    private static string NormalizeStatus(string? status) =>
        status?.Trim() switch
        {
            "Draft" => "Draft",
            "Verified" => "Verified",
            _ => "Published"
        };

    private static IReadOnlyList<ReleaseNoteRecord> BuildInitialSeedRecords()
    {
        var baseTime = DateTimeOffset.UtcNow;
        return
        [
            new(
                "rel-2026-006", "REL-2026-006",
                "Khởi chạy Cổng Tài liệu, Lịch sử Dev & Thư viện Chuẩn MiniDevHub (.NET 10 + React 19.3.1)",
                "wave-4-platform", "MiniDevHub, _platform", "v1.0.0",
                "Triển khai cổng tổng hợp offline toàn bộ 36 Blueprint Ultra Pro, tài liệu kiến trúc, git log 40+ repo, SHA-256 VinaCore.Core & @vinacore/ui-kit cùng DevHubCopilot và Consent NĐ 13/2023.",
                "- Ingest 45 tài liệu & 36 Blueprints vào Data/Snapshots\n- Chạy .NET 10 + React 19.3.1 + Vite 8.4.1\n- Xuất PDF Unicode PdfSharpCore & Excel ClosedXML từ mọi trang",
                "VinaCore Platform Team", "Verified", baseTime.AddMinutes(-10), baseTime.AddMinutes(-10)),
            new(
                "rel-2026-005", "REL-2026-005",
                "Đóng gói Bộ thư viện Chuẩn VinaCore.Core (.NET 10/8) & @vinacore/ui-kit (React 19.3.1)",
                "wave-4-platform", "_platform, MiniVeloca, MiniHCC, 36 Apps", "v1.0.0",
                "Ra mắt thư viện lõi dùng chung: VinaPdfWriter (PdfSharpCore), VinaExcelWriter (ClosedXML), VinaSafeMigrator, VinaConsentStore (NĐ 13/2023), VinaCopilotEngine (Gemini/OpenAI + Fallback tiếng Việt) và sync-platform.ps1.",
                "- Hỗ trợ multi-target net10.0;net8.0\n- Mobile Slide-Over Drawer 390x844 chuẩn iOS/Android\n- Confirm-Before-Write & RBAC cho 38+ Chatbot chuyên biệt",
                "VinaCore Platform Team", "Verified", baseTime.AddHours(-2), baseTime.AddHours(-2)),
            new(
                "rel-2026-004", "REL-2026-004",
                "Đợt 3 — Khởi tạo mới MiniVeloca & MiniHCC chuẩn Pure React + PdfSharpCore + Mobile",
                "wave-4-platform", "MiniVeloca, MiniHCC", "v1.0.0",
                "Chuyển đổi hoàn chỉnh bộ quản trị đại lý Veloca (Bản tin VIN, Biên bản bàn giao/mượn/hủy xe, Gói thuê bao) và CSKH sau 72h MiniHCC sang .NET 10 + React 19.",
                "- 0 file HTML thừa, 0 Razor .cshtml\n- Tích hợp sẵn VelocaCopilot & HccCareCopilot",
                "Stage 3 Builders", "Published", baseTime.AddHours(-3), baseTime.AddHours(-3)),
            new(
                "rel-2026-003", "REL-2026-003",
                "Wave 2-3 Enterprise Depth & Chuyển đổi 100% sang PdfSharpCore chống OOM Render 512MB",
                "wave-3-enterprise", "36/36 Web Apps", "v0.9.5",
                "Hoàn tất nâng cấp chiều sâu nghiệp vụ BI/Master/Workflow cho 36 ứng dụng và thay thế toàn bộ native SkiaSharp bằng PdfSharpCore 1.3.65 thuần managed.",
                "- Giảm bộ nhớ đỉnh Render Free < 256MB (DOTNET_GCHeapHardLimit=0x10000000)\n- Cài đặt fonts-dejavu-core chuẩn Unicode trên Docker Linux",
                "Ecosystem Fleet", "Verified", baseTime.AddHours(-5), baseTime.AddHours(-5)),
            new(
                "rel-2026-002", "REL-2026-002",
                "Chiến dịch Pure React SPA — Dọn sạch 100% HTML tĩnh, Razor .cshtml & iframe legacy",
                "wave-2-react-spa", "MiniHTC, MiniDMS, MiniSales, MiniVehicle, MiniBooking, MiniParts, MiniPay, MiniPricing, MiniForm, MiniRBAC", "v0.8.0",
                "Viết lại toàn bộ các app Vanilla HTML và thay thế hàng nghìn màn hình iframe/Razor bằng React Data-Driven Renderer kèm bảng phân trang 15/25/50.",
                "- Parity 1:1 cột nghiệp vụ gốc\n- Gỡ sạch toàn bộ chuỗi thương hiệu cũ khỏi API, UI và Seeder",
                "Ecosystem Fleet", "Verified", baseTime.AddDays(-1), baseTime.AddDays(-1)),
            new(
                "rel-2026-001", "REL-2026-001",
                "Wave 1 — Chuẩn hóa ForwardedHeaders, Non-Blocking Seed, Healthz & Xuất Excel/PDF/TT78",
                "wave-1-export-auth", "36/36 Web Apps", "v0.7.0",
                "Thiết lập ngưỡng /healthz < 200ms không bị chặn bởi PostgreSQL Neon cold-start, gắn UseForwardedHeaders cho Render proxy và mở khóa xuất Excel/PDF ngay thanh công cụ đầu trang.",
                "- Magic bytes PK (.xlsx), %PDF- (.pdf), <HDon (XML TT78 2.1.0)\n- Nối SSO RS256 JWKS đồng nhất",
                "VinaCore Infra", "Verified", baseTime.AddDays(-2), baseTime.AddDays(-2))
        ];
    }

    public ValueTask DisposeAsync()
    {
        _schemaGate.Dispose();
        return _pool.DisposeAsync();
    }
}
