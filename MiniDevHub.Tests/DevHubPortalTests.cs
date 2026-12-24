using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using MiniDevHub.Services;
using Xunit;

namespace MiniDevHub.Tests;

public sealed class DevHubWebFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"minidevhub_test_{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        Environment.SetEnvironmentVariable("CONNECTION_STRING", $"Data Source={_dbPath}");
        builder.UseSetting("ConnectionStrings:DefaultConnection", $"Data Source={_dbPath}");
    }

    public Task InitializeAsync() => Task.CompletedTask;

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        SqliteConnection.ClearAllPools();
        if (File.Exists(_dbPath))
        {
            try { File.Delete(_dbPath); } catch { }
        }
        Environment.SetEnvironmentVariable("CONNECTION_STRING", null);
    }
}

[CollectionDefinition("DevHub", DisableParallelization = true)]
public sealed class DevHubCollection : ICollectionFixture<DevHubWebFactory> { }

[Collection("DevHub")]
public sealed class DevHubPortalTests
{
    private readonly DevHubWebFactory _factory;
    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    public DevHubPortalTests(DevHubWebFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Healthz_Returns200Fast_WithSnapshotsLoadedAndDotNet10()
    {
        using var client = _factory.CreateClient();
        var resp = await client.GetAsync("/healthz");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        var body = await resp.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        Assert.Equal("ok", doc.RootElement.GetProperty("status").GetString());
        Assert.Equal("MiniDevHub", doc.RootElement.GetProperty("service").GetString());
        Assert.True(doc.RootElement.GetProperty("snapshotsLoaded").GetBoolean());
        Assert.StartsWith("10.", doc.RootElement.GetProperty("dotnet").GetString());
    }

    [Fact]
    public async Task SpaRoutes_ServePureReact_WithZeroExtraHtmlCshtmlIframeOrLegacyBrand()
    {
        using var client = _factory.CreateClient();
        string[] spaRoutes = ["/", "/docs", "/docs/blueprint-minisales", "/git-history", "/platform-lib", "/release-notes"];

        var forbiddenA = "idoc" + "Net";
        var forbiddenB = "e" + "Core";

        foreach (var route in spaRoutes)
        {
            var resp = await client.GetAsync(route);
            Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
            var html = await resp.Content.ReadAsStringAsync();
            Assert.Contains("<div id=\"root\">", html);
            Assert.DoesNotContain("<iframe", html, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain(forbiddenA, html, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain(forbiddenB, html, StringComparison.OrdinalIgnoreCase);
        }

        var projectDir = FindRepoRoot();
        var wwwroot = Path.Combine(projectDir, "wwwroot");
        var extraHtml = Directory.GetFiles(wwwroot, "*.html", SearchOption.AllDirectories)
            .Where(f => !Path.GetFileName(f).Equals("index.html", StringComparison.OrdinalIgnoreCase))
            .ToList();
        Assert.Empty(extraHtml);

        var cshtmlFiles = Directory.GetFiles(projectDir, "*.cshtml", SearchOption.AllDirectories)
            .Where(f => !f.Contains($"{Path.DirectorySeparatorChar}obj{Path.DirectorySeparatorChar}")
                     && !f.Contains($"{Path.DirectorySeparatorChar}bin{Path.DirectorySeparatorChar}"))
            .ToList();
        Assert.Empty(cshtmlFiles);

        var csprojText = await File.ReadAllTextAsync(Path.Combine(projectDir, "MiniDevHub.csproj"));
        Assert.DoesNotContain("QuestPDF", csprojText, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("PdfSharpCore", csprojText, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Overview_ReturnsRealEcosystemMetrics_36BlueprintsAndCommits()
    {
        using var client = _factory.CreateClient();
        var resp = await client.GetAsync("/api/overview");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        Assert.True(root.GetProperty("totalApps").GetInt32() >= 38);
        Assert.True(root.GetProperty("totalCommits").GetInt32() >= 500);
        Assert.Equal(36, root.GetProperty("blueprintCount").GetInt32());
        Assert.True(root.GetProperty("coreDocCount").GetInt32() >= 8);
        Assert.True(root.GetProperty("coreFileCount").GetInt32() >= 13);
        Assert.True(root.GetProperty("uiKitFileCount").GetInt32() >= 6);
        Assert.True(root.GetProperty("topRecentCommits").GetArrayLength() > 0);
    }

    [Fact]
    public async Task DocsCatalog_SupportsFullTextSearch_AndListsAll36Blueprints()
    {
        using var client = _factory.CreateClient();

        var bpResp = await client.GetAsync("/api/docs?category=36%20Blueprint%20Nghi%E1%BB%87p%20v%E1%BB%A5&pageSize=50");
        Assert.Equal(HttpStatusCode.OK, bpResp.StatusCode);
        using var bpDoc = JsonDocument.Parse(await bpResp.Content.ReadAsStringAsync());
        Assert.Equal(36, bpDoc.RootElement.GetProperty("total").GetInt32());
        Assert.Equal(36, bpDoc.RootElement.GetProperty("items").GetArrayLength());

        var searchResp = await client.GetAsync("/api/docs?q=PdfSharpCore&pageSize=15");
        Assert.Equal(HttpStatusCode.OK, searchResp.StatusCode);
        using var searchDoc = JsonDocument.Parse(await searchResp.Content.ReadAsStringAsync());
        Assert.True(searchDoc.RootElement.GetProperty("total").GetInt32() >= 5);
        var firstItem = searchDoc.RootElement.GetProperty("items")[0];
        Assert.False(string.IsNullOrWhiteSpace(firstItem.GetProperty("snippet").GetString()));
    }

    [Fact]
    public async Task DocDetail_ReturnsSanitizedMarkdownAndHeadings_And404WhenMissing()
    {
        using var client = _factory.CreateClient();

        var okResp = await client.GetAsync("/api/docs/blueprint-minisales");
        Assert.Equal(HttpStatusCode.OK, okResp.StatusCode);
        using var okDoc = JsonDocument.Parse(await okResp.Content.ReadAsStringAsync());
        var md = okDoc.RootElement.GetProperty("markdownContent").GetString() ?? "";
        Assert.Contains("MINISALES", md, StringComparison.OrdinalIgnoreCase);
        Assert.True(okDoc.RootElement.GetProperty("meta").GetProperty("headings").GetArrayLength() >= 4);

        var forbiddenA = "idoc" + "Net";
        Assert.DoesNotContain(forbiddenA, md, StringComparison.OrdinalIgnoreCase);

        var missingResp = await client.GetAsync("/api/docs/does-not-exist-xyz");
        Assert.Equal(HttpStatusCode.NotFound, missingResp.StatusCode);
    }

    [Fact]
    public async Task GitHistory_SupportsAppWaveSearchAnd15_25_50Pagination()
    {
        using var client = _factory.CreateClient();

        foreach (var size in new[] { 15, 25, 50 })
        {
            var resp = await client.GetAsync($"/api/git-history?page=1&pageSize={size}");
            Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(size, doc.RootElement.GetProperty("pageSize").GetInt32());
            Assert.Equal(size, doc.RootElement.GetProperty("items").GetArrayLength());
            Assert.True(doc.RootElement.GetProperty("totalPages").GetInt32() >= 2);
        }

        var platResp = await client.GetAsync("/api/git-history?appName=_platform&wave=wave-4-platform");
        Assert.Equal(HttpStatusCode.OK, platResp.StatusCode);
        using var platDoc = JsonDocument.Parse(await platResp.Content.ReadAsStringAsync());
        Assert.True(platDoc.RootElement.GetProperty("total").GetInt32() >= 1);
        Assert.Equal("_platform", platDoc.RootElement.GetProperty("items")[0].GetProperty("app").GetString());
    }

    [Fact]
    public async Task PlatformChangelog_ReturnsSha256Checksums_AndEcosystemAdoptionMatrix()
    {
        using var client = _factory.CreateClient();
        var resp = await client.GetAsync("/api/platform");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        var coreFiles = root.GetProperty("coreFiles");
        Assert.True(coreFiles.GetArrayLength() >= 13);

        var firstSha = coreFiles[0].GetProperty("sha256").GetString() ?? "";
        Assert.Equal(64, firstSha.Length);

        var matrix = root.GetProperty("ecosystemMatrix").EnumerateArray().ToList();
        Assert.Contains(matrix, m => m.GetProperty("app").GetString() == "MiniDevHub"
                                  && m.GetProperty("hasVinaCore").GetBoolean()
                                  && m.GetProperty("hasCopilot").GetBoolean()
                                  && m.GetProperty("hasConsent").GetBoolean());
    }

    [Fact]
    public async Task EmailWithoutPassword_GetsNoSession()
    {
        using var client = _factory.CreateClient();
        foreach (var url in new[] { "/api/auth/login", "/api/auth/register" })
            foreach (var role in new[] { "Viewer", "Admin" })
            {
                var resp = await client.PostAsJsonAsync(url, new { email = "boss@vinacore.vn", fullName = "Người lạ", role, consentProfileAndLogin = true, consentPreferencesAndAiHistory = true });
                Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
                Assert.False(resp.Headers.Contains("Set-Cookie"));
            }
        Assert.False((await client.GetFromJsonAsync<JsonElement>("/api/auth/session")).GetProperty("authenticated").GetBoolean());
    }

    [Fact]
    public async Task SessionSignedBeforeThePatch_NoLongerWorks()
    {
        const string secret = "unit-test-secret";
        using var app = _factory.WithWebHostBuilder(b => b.UseSetting("DevHub:AuthSecret", secret));
        var token = app.Services.GetRequiredService<DevHubAuthService>().IssueToken("a@b.vn", "a@b.vn", "A", "Viewer", true, false);
        var payload = token.Split('.')[0];
        var oldKey = System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(secret));
        var oldSignature = Convert.ToBase64String(System.Security.Cryptography.HMACSHA256.HashData(oldKey, System.Text.Encoding.ASCII.GetBytes(payload))).TrimEnd('=').Replace('+', '-').Replace('/', '_');

        async Task<bool> SignedIn(string value)
        {
            using var client = app.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", value);
            return (await client.GetFromJsonAsync<JsonElement>("/api/auth/session")).GetProperty("authenticated").GetBoolean();
        }
        Assert.True(await SignedIn(token));
        Assert.False(await SignedIn($"{payload}.{oldSignature}"));
    }

    [Fact]
    public async Task Overview_CountsTheLatestWeek()
    {
        using var client = _factory.CreateClient();
        var o = await client.GetFromJsonAsync<JsonElement>("/api/overview");
        Assert.InRange(o.GetProperty("recentCommits").GetInt32(), 1, o.GetProperty("totalCommits").GetInt32());
        var files = o.GetProperty("topActiveApps").EnumerateArray().Select(a => a.GetProperty("filesChanged").GetInt32()).ToList();
        Assert.Equal(files.OrderByDescending(x => x), files);
    }

    [Fact]
    public async Task ReleaseNotes_FullCrudLifecycle_PersistsAndDeletesCleanly()
    {
        using var anonClient = _factory.CreateClient();

        // SEC-05: Unauthenticated mutation must be blocked with 401 Unauthorized by global FallbackPolicy
        var unauthCreate = await anonClient.PostAsJsonAsync("/api/release-notes", new { title = "", summary = "" });
        Assert.Equal(HttpStatusCode.Unauthorized, unauthCreate.StatusCode);

        // Passwordless Developer self-registration must be rejected with 401 Unauthorized
        var pwlessDevResp = await anonClient.PostAsJsonAsync("/api/auth/login", new
        {
            email = "crud.tester@vinacore.vn",
            fullName = "CRUD Tester",
            role = "Developer",
            consentProfileAndLogin = true,
            consentPreferencesAndAiHistory = true
        });
        Assert.Equal(HttpStatusCode.Unauthorized, pwlessDevResp.StatusCode);

        // Issue a verified Developer token via DI auth service for CRUD mutation tests
        var authService = _factory.Services.GetRequiredService<DevHubAuthService>();
        var token = authService.IssueToken("crud.tester@vinacore.vn", "crud.tester@vinacore.vn", "CRUD Tester", "Developer", true, true);

        using var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        // Validation check
        var badCreate = await client.PostAsJsonAsync("/api/release-notes", new { title = "", summary = "" });
        Assert.Equal(HttpStatusCode.BadRequest, badCreate.StatusCode);

        // Create
        var createResp = await client.PostAsJsonAsync("/api/release-notes", new
        {
            title = "Test Release Note Wave 4",
            waveTag = "wave-4-platform",
            targetApps = "MiniDevHub",
            platformVersion = "v1.0.0",
            summary = "Xác thực CRUD ReleaseNoteStore ADO.NET",
            highlightsMarkdown = "- Item 1\n- Item 2",
            status = "Draft"
        });
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        using var createdDoc = JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        var id = createdDoc.RootElement.GetProperty("id").GetString()!;
        var code = createdDoc.RootElement.GetProperty("releaseCode").GetString()!;
        Assert.StartsWith("REL-", code);

        // Read
        var getResp = await client.GetAsync($"/api/release-notes/{id}");
        Assert.Equal(HttpStatusCode.OK, getResp.StatusCode);

        // Update
        var putResp = await client.PutAsJsonAsync($"/api/release-notes/{id}", new
        {
            title = "Updated Release Note Wave 4",
            waveTag = "wave-4-platform",
            targetApps = "MiniDevHub, _platform",
            platformVersion = "v1.0.1",
            summary = "Đã cập nhật trạng thái Verified",
            highlightsMarkdown = "- Verified ok",
            status = "Verified"
        });
        Assert.Equal(HttpStatusCode.OK, putResp.StatusCode);
        using var updDoc = JsonDocument.Parse(await putResp.Content.ReadAsStringAsync());
        Assert.Equal("Verified", updDoc.RootElement.GetProperty("status").GetString());

        // Delete
        var delResp = await client.DeleteAsync($"/api/release-notes/{id}");
        Assert.Equal(HttpStatusCode.OK, delResp.StatusCode);

        var afterDel = await client.GetAsync($"/api/release-notes/{id}");
        Assert.Equal(HttpStatusCode.NotFound, afterDel.StatusCode);
    }

    [Fact]
    public async Task Exports_AllExcelEndpoints_ReturnValidPkXlsxWorkbooks()
    {
        using var client = _factory.CreateClient();
        string[] excelUrls =
        [
            "/api/v1/export/overview.xlsx",
            "/api/v1/export/docs.xlsx",
            "/api/v1/export/git-history.xlsx?appName=_platform",
            "/api/v1/export/platform.xlsx",
            "/api/v1/export/release-notes.xlsx"
        ];

        foreach (var url in excelUrls)
        {
            var resp = await client.GetAsync(url);
            Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
            var bytes = await resp.Content.ReadAsByteArrayAsync();
            Assert.True(bytes.Length > 1500, $"Expected non-empty xlsx for {url}");
            Assert.Equal((byte)'P', bytes[0]);
            Assert.Equal((byte)'K', bytes[1]);

            using var ms = new MemoryStream(bytes);
            using var wb = new XLWorkbook(ms);
            Assert.True(wb.Worksheets.Count >= 1);
        }
    }

    [Fact]
    public async Task Exports_AllPdfEndpoints_ReturnValidPdfHeaderWithPdfSharpCore()
    {
        using var client = _factory.CreateClient();
        string[] pdfUrls =
        [
            "/api/v1/export/overview.pdf",
            "/api/v1/export/docs.pdf",
            "/api/v1/export/docs/blueprint-minisales.pdf",
            "/api/v1/export/git-history.pdf?appName=_platform",
            "/api/v1/export/platform.pdf",
            "/api/v1/export/release-notes.pdf"
        ];

        foreach (var url in pdfUrls)
        {
            var resp = await client.GetAsync(url);
            Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
            var bytes = await resp.Content.ReadAsByteArrayAsync();
            Assert.True(bytes.Length > 2000, $"Expected valid PDF bytes for {url}");
            Assert.Equal("%PDF-", Encoding.ASCII.GetString(bytes, 0, 5));
        }
    }

    [Fact]
    public async Task Consent_TwoTierNd13_Enforces400OnMissingTier1_AcceptsAndRevokes()
    {
        using var client = _factory.CreateClient();

        var policyResp = await client.GetAsync("/api/v1/consent/policy");
        Assert.Equal(HttpStatusCode.OK, policyResp.StatusCode);

        // Login without Tier 1 consent -> 400 BadRequest
        var badLogin = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email = "noconsent@vinacore.vn",
            fullName = "Chưa đồng ý",
            role = "Developer",
            consentProfileAndLogin = false,
            consentPreferencesAndAiHistory = true
        });
        Assert.Equal(HttpStatusCode.BadRequest, badLogin.StatusCode);

        // Consent endpoint directly without Tier 1 -> 400 BadRequest
        var badConsent = await client.PostAsJsonAsync("/api/v1/consent/accept", new
        {
            userId = "u-consent-test",
            email = "consent@vinacore.vn",
            fullName = "Nguyễn Văn Tùng",
            consentProfileAndLogin = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, badConsent.StatusCode);

        // Accept Tier 1 + Tier 2 -> 200 OK (chính chủ đã đăng nhập)
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            _factory.Services.GetRequiredService<DevHubAuthService>().IssueToken("u-consent-test", "consent@vinacore.vn", "Nguyễn Văn Tùng", "Developer", true, true));
        var okConsent = await client.PostAsJsonAsync("/api/v1/consent/accept", new
        {
            userId = "u-consent-test",
            email = "consent@vinacore.vn",
            fullName = "Nguyễn Văn Tùng",
            role = "Developer",
            consentProfileAndLogin = true,
            consentPreferencesAndAiHistory = true
        });
        Assert.Equal(HttpStatusCode.OK, okConsent.StatusCode);

        var exportResp = await client.GetAsync("/api/v1/consent/export?userId=u-consent-test");
        Assert.Equal(HttpStatusCode.OK, exportResp.StatusCode);
        Assert.Contains("2026.1", await exportResp.Content.ReadAsStringAsync());

        // Revoke Tier 2 only -> Tier 1 remains active
        var rev2 = await client.PostAsJsonAsync("/api/v1/consent/revoke", new
        {
            userId = "u-consent-test",
            revokeTier2Only = true
        });
        Assert.Equal(HttpStatusCode.OK, rev2.StatusCode);
        using var rev2Doc = JsonDocument.Parse(await rev2.Content.ReadAsStringAsync());
        Assert.True(rev2Doc.RootElement.GetProperty("consentProfileAndLogin").GetBoolean());
        Assert.False(rev2Doc.RootElement.GetProperty("consentPreferencesAndAiHistory").GetBoolean());
    }

    [Fact]
    public async Task Copilot_ReadOnlyTools_ExecuteImmediatelyWithTablesAndExportLinks()
    {
        using var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            _factory.Services.GetRequiredService<DevHubAuthService>().IssueToken("viewer-read@vinacore.vn", "viewer-read@vinacore.vn", "Viewer User", "Viewer", true, true));

        var prompts = new Dictionary<string, string>
        {
            ["Tìm tài liệu kiến trúc Mobile Responsive 390x844"] = "search_docs",
            ["Tra cứu lịch sử commit của MiniSales"] = "query_commit_history",
            ["Kiểm tra phiên bản và SHA256 VinaCore.Core"] = "inspect_platform_changelog",
            ["Kiểm tra ma trận đồng bộ toàn hệ sinh thái"] = "check_ecosystem_matrix"
        };

        foreach (var (prompt, expectedTool) in prompts)
        {
            var resp = await client.PostAsJsonAsync("/api/v1/copilot/chat", new { message = prompt });
            Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var root = doc.RootElement;
            Assert.False(root.GetProperty("blockedByRbac").GetBoolean());
            Assert.Equal(expectedTool, root.GetProperty("toolExecuted").GetString());
            Assert.True(root.GetProperty("table").GetProperty("rows").GetArrayLength() >= 1);
            Assert.True(root.GetProperty("exportLinks").GetArrayLength() >= 1);
        }
    }

    [Fact]
    public async Task Copilot_RbacBlocksGuestAndViewer_FromRecordReleaseNote()
    {
        // 1. Unauthenticated Guest -> 401 Unauthorized
        using var guestClient = _factory.CreateClient();
        var guestResp = await guestClient.PostAsJsonAsync("/api/v1/copilot/chat", new
        {
            message = "Ghi nhận release note mới cho MiniDevHub"
        });
        Assert.Equal(HttpStatusCode.Unauthorized, guestResp.StatusCode);

        // 2. Authenticated Viewer -> 403 Forbidden
        using var viewerClient = _factory.CreateClient();
        viewerClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            _factory.Services.GetRequiredService<DevHubAuthService>().IssueToken("viewer@vinacore.vn", "viewer@vinacore.vn", "Viewer User", "Viewer", true, false));

        var viewerResp = await viewerClient.PostAsJsonAsync("/api/v1/copilot/chat", new
        {
            message = "Ghi nhận release note mới cho MiniDevHub"
        });
        Assert.Equal(HttpStatusCode.Forbidden, viewerResp.StatusCode);
        using var viewerDoc = JsonDocument.Parse(await viewerResp.Content.ReadAsStringAsync());
        Assert.True(viewerDoc.RootElement.GetProperty("blockedByRbac").GetBoolean());
    }

    [Fact]
    public async Task Copilot_ConfirmBeforeWrite_StagesPendingAction_BlocksHijack_AndExecutesOnce()
    {
        using var devClient = _factory.CreateClient();
        var authService = _factory.Services.GetRequiredService<DevHubAuthService>();
        var consentDev = await devClient.PostAsJsonAsync("/api/v1/consent/accept", new
        {
            userId = "dev1@vinacore.vn",
            email = "dev1@vinacore.vn",
            fullName = "Trần Kỹ Sư",
            role = "Developer",
            consentProfileAndLogin = true,
            consentPreferencesAndAiHistory = true
        });
        Assert.Equal(HttpStatusCode.OK, consentDev.StatusCode);
        var devToken = authService.IssueToken("dev1@vinacore.vn", "dev1@vinacore.vn", "Trần Kỹ Sư", "Developer", true, true);
        devClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", devToken);

        // Count release notes before staging
        var beforeList = await devClient.GetFromJsonAsync<JsonElement>("/api/release-notes?pageSize=50");
        var beforeTotal = beforeList.GetProperty("total").GetInt32();

        // Stage Mutating tool -> PendingAction, NOT written to DB yet
        var chatResp = await devClient.PostAsJsonAsync("/api/v1/copilot/chat", new
        {
            message = "Ghi nhận release note mới: Hoàn thành kiểm thử MiniDevHub Wave 4"
        });
        Assert.Equal(HttpStatusCode.OK, chatResp.StatusCode);
        using var chatDoc = JsonDocument.Parse(await chatResp.Content.ReadAsStringAsync());
        var pending = chatDoc.RootElement.GetProperty("pendingAction");
        var actionId = pending.GetProperty("actionId").GetString()!;
        Assert.Equal("record_release_note", pending.GetProperty("toolName").GetString());

        var midList = await devClient.GetFromJsonAsync<JsonElement>("/api/release-notes?pageSize=50");
        Assert.Equal(beforeTotal, midList.GetProperty("total").GetInt32());

        // Second user cannot hijack confirm
        using var otherClient = _factory.CreateClient();
        var otherToken = authService.IssueToken("dev2@vinacore.vn", "dev2@vinacore.vn", "Kỹ Sư Khác", "Developer", true, false);
        otherClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", otherToken);

        var hijackResp = await otherClient.PostAsync($"/api/v1/copilot/confirm/{actionId}", null);
        Assert.Equal(HttpStatusCode.Forbidden, hijackResp.StatusCode);

        // Owner confirms -> writes once to DB!
        var confirmResp = await devClient.PostAsync($"/api/v1/copilot/confirm/{actionId}", null);
        Assert.Equal(HttpStatusCode.OK, confirmResp.StatusCode);
        using var confirmDoc = JsonDocument.Parse(await confirmResp.Content.ReadAsStringAsync());
        var createdCode = confirmDoc.RootElement.GetProperty("entityCode").GetString()!;
        Assert.StartsWith("REL-", createdCode);

        var afterList = await devClient.GetFromJsonAsync<JsonElement>("/api/release-notes?pageSize=50");
        Assert.Equal(beforeTotal + 1, afterList.GetProperty("total").GetInt32());

        // Tier-2 chat history persisted
        var historyResp = await devClient.GetFromJsonAsync<JsonElement>("/api/v1/copilot/history");
        Assert.True(historyResp.GetArrayLength() >= 2);
    }

    [Fact]
    public async Task Exports_PerScreenAndTabEndpoints_ReturnValidExcelAndPdf()
    {
        using var client = _factory.CreateClient();

        // Single-doc Excel (.xlsx)
        var docXlsx = await client.GetAsync("/api/v1/export/docs/blueprint-minisales.xlsx");
        Assert.Equal(HttpStatusCode.OK, docXlsx.StatusCode);
        var docBytes = await docXlsx.Content.ReadAsByteArrayAsync();
        Assert.Equal((byte)'P', docBytes[0]);
        Assert.Equal((byte)'K', docBytes[1]);
        using (var ms = new MemoryStream(docBytes))
        using (var wb = new XLWorkbook(ms))
        {
            Assert.True(wb.Worksheets.Count >= 2);
        }

        // Platform tabs (matrix, files, commits) Excel & PDF
        foreach (var tab in new[] { "matrix", "files", "commits" })
        {
            var xResp = await client.GetAsync($"/api/v1/export/platform.xlsx?tab={tab}");
            Assert.Equal(HttpStatusCode.OK, xResp.StatusCode);
            var xBytes = await xResp.Content.ReadAsByteArrayAsync();
            Assert.Equal((byte)'P', xBytes[0]);
            Assert.Equal((byte)'K', xBytes[1]);

            var pResp = await client.GetAsync($"/api/v1/export/platform.pdf?tab={tab}");
            Assert.Equal(HttpStatusCode.OK, pResp.StatusCode);
            var pBytes = await pResp.Content.ReadAsByteArrayAsync();
            Assert.Equal("%PDF-", Encoding.ASCII.GetString(pBytes, 0, 5));
        }
    }

    [Fact]
    public async Task MiniSso_AuthEndpoints_SupportSessionLoginRedirectRegisterAndLogout()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        // Unauthenticated session includes MiniSSO URLs
        var anonSession = await client.GetFromJsonAsync<JsonElement>("/api/auth/session");
        Assert.False(anonSession.GetProperty("authenticated").GetBoolean());
        Assert.Equal("/sso-signin", anonSession.GetProperty("ssoLoginUrl").GetString());
        Assert.EndsWith("/register", anonSession.GetProperty("ssoRegisterUrl").GetString());

        // Centralized MiniSSO Edge Broker silent check redirect + same-origin /sso-signin fallback
        var ssoResp = await client.GetAsync("/api/auth/sso/login?returnTo=%2Fplatform-lib");
        Assert.Equal(HttpStatusCode.Redirect, ssoResp.StatusCode);
        var loc = ssoResp.Headers.Location?.ToString() ?? "";
        Assert.Contains("/edge/sso/check", loc);
        Assert.Contains("returnTo=%2Fplatform-lib", loc);

        var signInResp = await client.GetAsync("/sso-signin?checked=1&returnTo=%2Fplatform-lib");
        Assert.Equal(HttpStatusCode.OK, signInResp.StatusCode);
        Assert.Equal("text/html", signInResp.Content.Headers.ContentType?.MediaType);
        var signInHtml = await signInResp.Content.ReadAsStringAsync();
        Assert.Contains("VinaCore Cloud SSO", signInHtml);
        Assert.Contains("/api/auth/sso/direct-login", signInHtml);
        Assert.Contains("\"/platform-lib\"", signInHtml);

        // Register enforces ND 13 Tier 1
        var badReg = await client.PostAsJsonAsync("/api/auth/register", new
        {
            email = "badreg@vinacore.vn",
            fullName = "Missing Consent",
            consentProfileAndLogin = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, badReg.StatusCode);

        var noPassword = await client.PostAsJsonAsync("/api/auth/register", new
        {
            email = "reguser@vinacore.vn",
            fullName = "Kỹ Sư Đăng Ký",
            role = "Viewer",
            consentProfileAndLogin = true,
            consentPreferencesAndAiHistory = true
        });
        Assert.Equal(HttpStatusCode.Unauthorized, noPassword.StatusCode);
        var regToken = _factory.Services.GetRequiredService<DevHubAuthService>()
            .IssueToken("reguser@vinacore.vn", "reguser@vinacore.vn", "Kỹ Sư Đăng Ký", "Viewer", true, true);

        using var authedClient = _factory.CreateClient();
        authedClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", regToken);
        var authedSession = await authedClient.GetFromJsonAsync<JsonElement>("/api/auth/session");
        Assert.True(authedSession.GetProperty("authenticated").GetBoolean());
        Assert.Equal("reguser@vinacore.vn", authedSession.GetProperty("email").GetString());
        Assert.Equal("VinaCore", authedSession.GetProperty("tenant").GetString());

        var logoutResp = await client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.OK, logoutResp.StatusCode);
        var logoutJson = await logoutResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(logoutJson.GetProperty("ok").GetBoolean());
        Assert.Contains("/edge/sso/logout", logoutJson.GetProperty("ssoLogoutUrl").GetString());
    }

    private static string FindRepoRoot()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            if (File.Exists(Path.Combine(dir.FullName, "MiniDevHub.csproj")))
            {
                return dir.FullName;
            }
            dir = dir.Parent;
        }
        throw new DirectoryNotFoundException("Could not locate MiniDevHub repository root.");
    }
}
