using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ClosedXML.Excel;
using Microsoft.Extensions.DependencyInjection;
using MiniDevHub.Services;
using Xunit;

namespace MiniDevHub.Tests;

[Collection("DevHub")]
public sealed class DomainWorkflowE2ETests
{
    private readonly DevHubWebFactory _factory;

    public DomainWorkflowE2ETests(DevHubWebFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task SnapshotOverview_And_DocSearch_WorkEndToEnd_WithMarkdownAndExports()
    {
        using var client = _factory.CreateClient();

        // 1. Snapshot overview metrics
        var overviewResp = await client.GetAsync("/api/overview");
        Assert.Equal(HttpStatusCode.OK, overviewResp.StatusCode);
        var overview = await overviewResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(overview.GetProperty("totalApps").GetInt32() >= 38);
        Assert.True(overview.GetProperty("totalCommits").GetInt32() >= 500);
        Assert.Equal(36, overview.GetProperty("blueprintCount").GetInt32());

        // 2. Full-text doc search -> doc detail -> markdown download
        var searchResp = await client.GetAsync("/api/docs?q=MiniForm&page=1&pageSize=15");
        Assert.Equal(HttpStatusCode.OK, searchResp.StatusCode);
        var searchJson = await searchResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(searchJson.GetProperty("total").GetInt32() >= 1);
        var firstDoc = searchJson.GetProperty("items")[0];
        var slug = firstDoc.GetProperty("slug").GetString()!;
        Assert.False(string.IsNullOrWhiteSpace(slug));

        var detailResp = await client.GetAsync($"/api/docs/{slug}");
        Assert.Equal(HttpStatusCode.OK, detailResp.StatusCode);
        var detailJson = await detailResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrWhiteSpace(detailJson.GetProperty("markdownContent").GetString()));

        var mdResp = await client.GetAsync($"/api/v1/export/docs/{slug}.md");
        Assert.Equal(HttpStatusCode.OK, mdResp.StatusCode);
        var mdText = await mdResp.Content.ReadAsStringAsync();
        Assert.False(string.IsNullOrWhiteSpace(mdText));

        // 3. Snapshot overview exports (.xlsx & .pdf)
        var xlsxResp = await client.GetAsync("/api/v1/export/overview.xlsx");
        Assert.Equal(HttpStatusCode.OK, xlsxResp.StatusCode);
        var xlsxBytes = await xlsxResp.Content.ReadAsByteArrayAsync();
        Assert.Equal((byte)'P', xlsxBytes[0]);
        Assert.Equal((byte)'K', xlsxBytes[1]);
        using (var ms = new MemoryStream(xlsxBytes))
        using (var wb = new XLWorkbook(ms))
        {
            Assert.True(wb.Worksheets.Count >= 1);
        }

        var pdfResp = await client.GetAsync("/api/v1/export/overview.pdf");
        Assert.Equal(HttpStatusCode.OK, pdfResp.StatusCode);
        var pdfBytes = await pdfResp.Content.ReadAsByteArrayAsync();
        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdfBytes, 0, 5));
    }

    [Fact]
    public async Task ReleaseLedger_EnforcesAuthChecks_AndSupportsFullWorkflowWithExports()
    {
        using var guestClient = _factory.CreateClient();

        // 1. Auth checks: anonymous cannot mutate Release Ledger or invoke Copilot
        var anonPost = await guestClient.PostAsJsonAsync("/api/release-notes", new
        {
            title = "Unauthorized Release",
            summary = "Should be rejected"
        });
        Assert.Equal(HttpStatusCode.Unauthorized, anonPost.StatusCode);

        var anonPut = await guestClient.PutAsJsonAsync("/api/release-notes/fake-id", new
        {
            title = "Unauthorized Put",
            summary = "Should be rejected"
        });
        Assert.Equal(HttpStatusCode.Unauthorized, anonPut.StatusCode);

        var anonDelete = await guestClient.DeleteAsync("/api/release-notes/fake-id");
        Assert.Equal(HttpStatusCode.Unauthorized, anonDelete.StatusCode);

        var anonCopilot = await guestClient.PostAsJsonAsync("/api/v1/copilot/chat", new
        {
            message = "Kiểm tra phiên bản và SHA256 VinaCore.Core"
        });
        Assert.Equal(HttpStatusCode.Unauthorized, anonCopilot.StatusCode);

        // 2. Passwordless privileged roles (Admin/ReleaseManager) must be rejected with 401
        var privAdmin = await guestClient.PostAsJsonAsync("/api/auth/login", new
        {
            email = "unauth.admin@vinacore.vn",
            fullName = "Unauth Admin",
            role = "Admin",
            consentProfileAndLogin = true
        });
        Assert.Equal(HttpStatusCode.Unauthorized, privAdmin.StatusCode);

        var privRm = await guestClient.PostAsJsonAsync("/api/auth/register", new
        {
            email = "unauth.rm@vinacore.vn",
            fullName = "Unauth ReleaseManager",
            role = "ReleaseManager",
            consentProfileAndLogin = true
        });
        Assert.Equal(HttpStatusCode.Unauthorized, privRm.StatusCode);

        // Passwordless Developer must also be rejected with 401 so unauthenticated callers cannot self-mint ReleaseNoteWrite
        var privDev = await guestClient.PostAsJsonAsync("/api/auth/login", new
        {
            email = "release.e2e@vinacore.vn",
            fullName = "Release E2E Operator",
            role = "Developer",
            consentProfileAndLogin = true,
            consentPreferencesAndAiHistory = true
        });
        Assert.Equal(HttpStatusCode.Unauthorized, privDev.StatusCode);

        // Issue a verified Developer token via DI auth service for E2E ledger write checks
        var authService = _factory.Services.GetRequiredService<DevHubAuthService>();
        var token = authService.IssueToken("release.e2e@vinacore.vn", "release.e2e@vinacore.vn", "Release E2E Operator", "Developer", true, true);

        using var authedClient = _factory.CreateClient();
        authedClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        // 3. Create entry in Release Ledger
        var uniqueTitle = $"E2E Release Ledger {Guid.NewGuid():N}";
        var createResp = await authedClient.PostAsJsonAsync("/api/release-notes", new
        {
            title = uniqueTitle,
            waveTag = "wave-5-e2e",
            targetApps = "MiniDevHub, MiniForm",
            platformVersion = "v2.5.0-e2e",
            summary = "Xác thực luồng Release Ledger E2E",
            highlightsMarkdown = "- E2E Snapshot + Doc Search + Ledger",
            status = "Draft"
        });
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        var created = await createResp.Content.ReadFromJsonAsync<JsonElement>();
        var noteId = created.GetProperty("id").GetString()!;
        var releaseCode = created.GetProperty("releaseCode").GetString()!;
        Assert.StartsWith("REL-", releaseCode);

        // 4. Filter/query Release Ledger
        var listResp = await authedClient.GetAsync("/api/release-notes?wave=wave-5-e2e&page=1&pageSize=15");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var listJson = await listResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(listJson.GetProperty("total").GetInt32() >= 1);
        Assert.Contains(listJson.GetProperty("items").EnumerateArray(),
            x => x.GetProperty("id").GetString() == noteId && x.GetProperty("title").GetString() == uniqueTitle);

        // 5. Promote status to Verified
        var updateResp = await authedClient.PutAsJsonAsync($"/api/release-notes/{noteId}", new
        {
            title = uniqueTitle,
            waveTag = "wave-5-e2e",
            targetApps = "MiniDevHub, MiniForm",
            platformVersion = "v2.5.0-e2e",
            summary = "Đã xác thực hoàn chỉnh",
            highlightsMarkdown = "- Verified E2E",
            status = "Verified"
        });
        Assert.Equal(HttpStatusCode.OK, updateResp.StatusCode);
        var updated = await updateResp.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Verified", updated.GetProperty("status").GetString());

        // 6. Export Release Ledger (.xlsx & .pdf)
        var ledgerXlsx = await authedClient.GetAsync("/api/v1/export/release-notes.xlsx?wave=wave-5-e2e");
        Assert.Equal(HttpStatusCode.OK, ledgerXlsx.StatusCode);
        var xlsxBytes = await ledgerXlsx.Content.ReadAsByteArrayAsync();
        Assert.Equal((byte)'P', xlsxBytes[0]);
        Assert.Equal((byte)'K', xlsxBytes[1]);

        var ledgerPdf = await authedClient.GetAsync("/api/v1/export/release-notes.pdf?wave=wave-5-e2e");
        Assert.Equal(HttpStatusCode.OK, ledgerPdf.StatusCode);
        var pdfBytes = await ledgerPdf.Content.ReadAsByteArrayAsync();
        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdfBytes, 0, 5));

        // 7. Cleanup & verify 404
        var delResp = await authedClient.DeleteAsync($"/api/release-notes/{noteId}");
        Assert.Equal(HttpStatusCode.OK, delResp.StatusCode);

        var afterDel = await authedClient.GetAsync($"/api/release-notes/{noteId}");
        Assert.Equal(HttpStatusCode.NotFound, afterDel.StatusCode);
    }
}
