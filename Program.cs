using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.IdentityModel.Tokens;
using MiniDevHub.Copilot;
using MiniDevHub.Data;
using MiniDevHub.Models;
using MiniDevHub.Services;
using VinaCore.Core;
using VinaCore.Core.Auth;
using VinaCore.Core.Consent;
using VinaCore.Core.Copilot;
using VinaCore.Core.Data;

JwtSecurityTokenHandler.DefaultMapInboundClaims = false;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls($"http://0.0.0.0:{Environment.GetEnvironmentVariable("PORT") ?? "8080"}");

var connStr = Environment.GetEnvironmentVariable("CONNECTION_STRING")
    ?? builder.Configuration.GetConnectionString("DefaultConnection")
    ?? Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
    ?? "Data Source=minidevhub.db";

builder.Services.AddSingleton<SnapshotCatalogService>();
builder.Services.AddSingleton(new ReleaseNoteStore(connStr));
builder.Services.AddSingleton<DevHubExportService>();
builder.Services.AddSingleton<DevHubAuthService>();
builder.Services.AddHttpClient();

var ssoAuthority = Environment.GetEnvironmentVariable("SSO_AUTHORITY") ?? "https://minisso-pw2f.onrender.com";
var ssoClientSecret = Environment.GetEnvironmentVariable("SSO_CLIENT_SECRET") ?? string.Empty;

static string? ExtractBearerOrSsoCookieToken(HttpContext ctx)
{
    var authHeader = ctx.Request.Headers.Authorization.ToString();
    if (!string.IsNullOrWhiteSpace(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
    {
        return authHeader["Bearer ".Length..].Trim();
    }
    if (ctx.Request.Cookies.TryGetValue("vc_access_token", out var ssoCookie) && !string.IsNullOrWhiteSpace(ssoCookie))
    {
        return ssoCookie.Trim();
    }
    return null;
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultScheme = "MultiJwt";
    options.DefaultChallengeScheme = "MultiJwt";
})
.AddPolicyScheme("MultiJwt", "MiniSSO OIDC JWT or DevHub Local Session", options =>
{
    options.ForwardDefaultSelector = ctx =>
    {
        var bearerOrSso = ExtractBearerOrSsoCookieToken(ctx);
        if (!string.IsNullOrWhiteSpace(bearerOrSso))
        {
            return DevHubAuthService.IsLocalHmacTokenFormat(bearerOrSso) ? "DevHubLocal" : "MiniSsoJwt";
        }
        if (ctx.Request.Cookies.TryGetValue(DevHubAuthService.CookieName, out var localCookie) &&
            !string.IsNullOrWhiteSpace(localCookie))
        {
            return "DevHubLocal";
        }
        return "MiniSsoJwt";
    };
})
.AddScheme<AuthenticationSchemeOptions, DevHubLocalAuthHandler>("DevHubLocal", _ => { })
.AddJwtBearer("MiniSsoJwt", o =>
{
    o.Authority = ssoAuthority;
    o.RequireHttpsMetadata = ssoAuthority.StartsWith("https", StringComparison.OrdinalIgnoreCase);
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidIssuer = ssoAuthority,
        ValidateAudience = false,
        ValidateLifetime = true,
        NameClaimType = "name",
        RoleClaimType = "role"
    };
    o.Events = new JwtBearerEvents
    {
        OnMessageReceived = ctx =>
        {
            ctx.Token ??= ExtractBearerOrSsoCookieToken(ctx.HttpContext);
            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("ReleaseNoteWrite", policy =>
        policy.RequireAuthenticatedUser()
              .RequireRole("Admin", "ReleaseManager", "Developer"));

    // SEC-05 Global FallbackPolicy: mặc định yêu cầu đăng nhập cho mọi /api/* không đánh dấu AllowAnonymous
    // (bảo vệ POST/PUT/DELETE /api/release-notes và mọi route ghi mới khỏi truy cập ẩn danh).
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAssertion(ctx =>
        {
            if (ctx.User.Identity?.IsAuthenticated == true) return true;
            var http = ctx.Resource as HttpContext;
            if (http is null) return false;
            var p = http.Request.Path;
            if (!p.StartsWithSegments("/api")) return true;
            return p.StartsWithSegments("/api/auth")
                || p.StartsWithSegments("/api/v1/auth")
                || p.StartsWithSegments("/api/v1/consent")
                || p.StartsWithSegments("/api/v1/copilot");
        })
        .Build();
});
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

builder.Services.AddSingleton<IVinaCopilotTool, SearchDocsTool>();
builder.Services.AddSingleton<IVinaCopilotTool, QueryCommitHistoryTool>();
builder.Services.AddSingleton<IVinaCopilotTool, InspectPlatformChangelogTool>();
builder.Services.AddSingleton<IVinaCopilotTool, CheckEcosystemMatrixTool>();
builder.Services.AddSingleton<IVinaCopilotTool, RecordReleaseNoteTool>();

builder.Services.AddVinaCorePlatform(opts =>
{
    opts.ConnectionString = connStr;
    opts.SystemCode = "MiniDevHub";
    opts.RequireConsentRecordForHistory = true;
    opts.Persona = new VinaCopilotPersona(
        BotName: "DevHubCopilot",
        SystemCode: "MiniDevHub",
        RoleTitle: "Trợ lý Kỹ thuật, Tài liệu & Thư viện Chuẩn VinaCore",
        WelcomeMessage: "Xin chào! Tôi là DevHubCopilot. Bạn có thể tra cứu 36 Blueprints, lịch sử commit Git, kiểm tra SHA-256 VinaCore.Core / @vinacore/ui-kit hoặc ghi nhận Release Note mới (luôn xác nhận trước khi ghi DB).",
        SuggestedPrompts:
        [
            "Tìm tài liệu kiến trúc Mobile Responsive 390x844",
            "Tra cứu lịch sử commit của MiniSales",
            "Kiểm tra phiên bản và SHA256 VinaCore.Core",
            "Kiểm tra ma trận đồng bộ toàn hệ sinh thái",
            "Ghi nhận release note mới cho MiniDevHub"
        ],
        SystemInstruction: "Luôn giữ tên thương hiệu VinaCore / LegacySource sạch sẽ, không nhắc tên thương hiệu cũ.");
    opts.ResolveActor = http => http.RequestServices.GetRequiredService<DevHubAuthService>().ResolveCopilotActor(http);
});

var app = builder.Build();
app.UseForwardedHeaders();

// Non-blocking background seed on PostgreSQL so /healthz responds 200 OK instantaneously; synchronous on SQLite
var releaseStore = app.Services.GetRequiredService<ReleaseNoteStore>();
var seedCoordinator = app.Services.GetRequiredService<VinaSeedCoordinator>();
var lifetime = app.Services.GetRequiredService<IHostApplicationLifetime>();
var logger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("MiniDevHub.Startup");

if (VinaDbUtil.IsPostgreSql(connStr))
{
    seedCoordinator.StartBackgroundSeed(ct => releaseStore.EnsureSchemaAndSeedAsync(ct), logger, 3, lifetime.ApplicationStopping);
}
else
{
    await releaseStore.EnsureSchemaAndSeedAsync();
}

app.Use(async (ctx, next) =>
{
    if (ctx.Request.Path.Equals("/index.html", StringComparison.OrdinalIgnoreCase))
    {
        ctx.Response.Redirect("/" + ctx.Request.QueryString.Value, permanent: true);
        return;
    }
    if (HttpMethods.IsPost(ctx.Request.Method) &&
        ctx.Request.Path.Equals("/api/auth/logout", StringComparison.OrdinalIgnoreCase))
    {
        ctx.RequestServices.GetRequiredService<DevHubAuthService>().ClearCookie(ctx);
    }
    await next();
});

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/healthz", (SnapshotCatalogService snapshots, VinaSeedCoordinator seed) =>
    Results.Ok(new
    {
        status = "ok",
        service = "MiniDevHub",
        dotnet = Environment.Version.ToString(),
        snapshotsLoaded = snapshots.HasSnapshots,
        seedState = seed.State.ToString(),
        timestampUtc = DateTimeOffset.UtcNow
    })).AllowAnonymous();

// Centralized MiniSSO OAuth2/OIDC endpoints (/api/auth/sso/login, /auth/callback, /api/auth/session, /api/auth/logout)
app.MapVinaSsoAuthEndpoints(o =>
{
    o.Authority = ssoAuthority;
    o.LegacyPasswordClientSecret = ssoClientSecret;
    o.EnableLegacyPasswordLoginApi = false;
});

// Local registration & consent-gated workspace token endpoint (used by Register tab & xUnit tests)
static async Task<IResult> HandleLocalConsentAuthAsync(
    HttpContext http,
    DevHubLoginRequest req,
    DevHubAuthService auth,
    VinaConsentStore consentStore,
    CancellationToken ct)
{
    var check = VinaConsentValidator.ValidateRegistration(req.ConsentProfileAndLogin, req.Email, req.FullName);
    if (!check.IsValid)
    {
        return Results.BadRequest(new { error = check.ErrorCode, message = check.Message });
    }

    var role = auth.NormalizeRole(req.Role);
    var fullName = req.FullName.Trim();
    var isPrivilegedRole = role.Equals("Admin", StringComparison.OrdinalIgnoreCase)
        || role.Equals("ReleaseManager", StringComparison.OrdinalIgnoreCase);

    if (isPrivilegedRole || !string.IsNullOrEmpty(req.Password))
    {
        var admin = auth.AuthenticateGlobalAdmin(req.Email, req.Password);
        if (admin is null)
        {
            return Results.Json(new { error = "INVALID_CREDENTIALS", message = "Email hoặc mật khẩu quản trị không đúng." }, statusCode: StatusCodes.Status401Unauthorized);
        }
        role = admin.Role;
        if (string.IsNullOrWhiteSpace(fullName)) fullName = admin.FullName;
    }

    var normalizedEmail = req.Email.Trim().ToLowerInvariant();
    var userId = normalizedEmail;
    var ip = DevHubAuthService.ExtractClientIp(http);
    var ua = http.Request.Headers.UserAgent.ToString();

    await consentStore.AcceptAsync(
        new AcceptConsentRequest(
            UserId: userId,
            Email: normalizedEmail,
            FullName: fullName,
            Phone: req.Phone,
            Role: role,
            SystemCode: "MiniDevHub",
            ConsentProfileAndLogin: req.ConsentProfileAndLogin,
            ConsentPreferencesAndAiHistory: req.ConsentPreferencesAndAiHistory),
        ip,
        ua,
        ct);

    var token = auth.IssueToken(userId, normalizedEmail, fullName, role, true, req.ConsentPreferencesAndAiHistory);
    auth.AttachCookie(http, token);

    return Results.Ok(new
    {
        accessToken = token,
        session = new DevHubSessionInfo(
            Authenticated: true,
            UserId: userId,
            Email: normalizedEmail,
            FullName: fullName,
            Roles: [role],
            ConsentTier1: true,
            ConsentTier2: req.ConsentPreferencesAndAiHistory,
            PolicyVersion: VinaConsentPolicy.Default.PolicyVersion,
            Tenant: "VinaCore")
    });
}

app.MapPost("/api/auth/login", HandleLocalConsentAuthAsync).AllowAnonymous();
app.MapPost("/api/auth/register", HandleLocalConsentAuthAsync).AllowAnonymous();

// Core Portal APIs (công khai chỉ đọc cho trang tài liệu & danh mục hệ sinh thái)
app.MapGet("/api/overview", (SnapshotCatalogService snapshots) =>
    Results.Ok(snapshots.GetOverview())).AllowAnonymous();

app.MapGet("/api/docs", (SnapshotCatalogService snapshots, string? category, string? q, int? page, int? pageSize) =>
    Results.Ok(snapshots.SearchDocs(category, q, page ?? 1, pageSize ?? 15))).AllowAnonymous();

app.MapGet("/api/docs/{slug}", (SnapshotCatalogService snapshots, string slug) =>
{
    var detail = snapshots.GetDocBySlug(slug);
    return detail is null
        ? Results.NotFound(new { error = "DOC_NOT_FOUND", message = $"Không tìm thấy tài liệu '{slug}'." })
        : Results.Ok(detail);
}).AllowAnonymous();

app.MapGet("/api/git-history", (
    SnapshotCatalogService snapshots,
    string? appName,
    string? wave,
    string? from,
    string? to,
    string? q,
    int? page,
    int? pageSize) =>
    Results.Ok(snapshots.QueryCommits(appName, wave, from, to, q, page ?? 1, pageSize ?? 15))).AllowAnonymous();

app.MapGet("/api/platform", (SnapshotCatalogService snapshots, string? group, string? gap, string? q) =>
    Results.Ok(snapshots.GetPlatformChangelog(group, gap, q))).AllowAnonymous();

// Release Notes CRUD API (ADO.NET DbCommand SQLite / PostgreSQL)
app.MapGet("/api/release-notes", async (
    ReleaseNoteStore store,
    string? q,
    string? wave,
    string? status,
    int? page,
    int? pageSize,
    CancellationToken ct) =>
    Results.Ok(await store.ListAsync(q, wave, status, page ?? 1, pageSize ?? 15, ct))).AllowAnonymous();

app.MapGet("/api/release-notes/{id}", async (ReleaseNoteStore store, string id, CancellationToken ct) =>
{
    var row = await store.GetByIdAsync(id, ct);
    return row is null
        ? Results.NotFound(new { error = "RELEASE_NOT_FOUND", message = "Không tìm thấy ghi chú phát hành." })
        : Results.Ok(row);
}).AllowAnonymous();

app.MapPost("/api/release-notes", async (
    HttpContext http,
    ReleaseNoteStore store,
    DevHubAuthService auth,
    CreateReleaseNoteRequest req,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(req.Title) || string.IsNullOrWhiteSpace(req.Summary))
    {
        return Results.BadRequest(new { error = "VALIDATION_ERROR", message = "Tiêu đề và tóm tắt phát hành là bắt buộc." });
    }
    var actor = auth.ResolveSession(http);
    var created = await store.CreateAsync(req, actor.FullName, ct);
    return Results.Created($"/api/release-notes/{created.Id}", created);
}).RequireAuthorization("ReleaseNoteWrite");

app.MapPut("/api/release-notes/{id}", async (
    ReleaseNoteStore store,
    string id,
    UpdateReleaseNoteRequest req,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(req.Title) || string.IsNullOrWhiteSpace(req.Summary))
    {
        return Results.BadRequest(new { error = "VALIDATION_ERROR", message = "Tiêu đề và tóm tắt phát hành là bắt buộc." });
    }
    var updated = await store.UpdateAsync(id, req, ct);
    return updated is null
        ? Results.NotFound(new { error = "RELEASE_NOT_FOUND", message = "Không tìm thấy ghi chú phát hành để cập nhật." })
        : Results.Ok(updated);
}).RequireAuthorization("ReleaseNoteWrite");

app.MapDelete("/api/release-notes/{id}", async (ReleaseNoteStore store, string id, CancellationToken ct) =>
{
    var deleted = await store.DeleteAsync(id, ct);
    return deleted
        ? Results.Ok(new { deleted = true, id })
        : Results.NotFound(new { error = "RELEASE_NOT_FOUND", message = "Không tìm thấy ghi chú phát hành để xóa." });
}).RequireAuthorization("ReleaseNoteWrite");

// Excel (.xlsx) & PDF (.pdf) Export Endpoints
const string ExcelMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const string PdfMime = "application/pdf";

app.MapGet("/api/v1/export/overview.xlsx", async (DevHubExportService exp, CancellationToken ct) =>
{
    var (bytes, fileName) = await exp.ExportOverviewExcelAsync(ct);
    return Results.File(bytes, ExcelMime, fileName);
}).AllowAnonymous();

app.MapGet("/api/v1/export/overview.pdf", (DevHubExportService exp) =>
    Results.File(exp.ExportOverviewPdf(), PdfMime, $"MiniDevHub-TongQuan-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.pdf")).AllowAnonymous();

app.MapGet("/api/v1/export/docs.xlsx", (DevHubExportService exp, string? category, string? query) =>
    Results.File(exp.ExportDocsExcel(category, query), ExcelMime, $"MiniDevHub-TaiLieu-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.xlsx")).AllowAnonymous();

app.MapGet("/api/v1/export/docs.pdf", (DevHubExportService exp, string? category, string? query) =>
    Results.File(exp.ExportDocsPdf(category, query), PdfMime, $"MiniDevHub-TaiLieu-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.pdf")).AllowAnonymous();

app.MapGet("/api/v1/export/docs/{slug}.xlsx", (DevHubExportService exp, string slug) =>
{
    var res = exp.ExportSingleDocExcel(slug);
    return res is null ? Results.NotFound() : Results.File(res.Value.Bytes, ExcelMime, res.Value.FileName);
}).AllowAnonymous();

app.MapGet("/api/v1/export/docs/{slug}.pdf", (DevHubExportService exp, string slug) =>
{
    var res = exp.ExportSingleDocPdf(slug);
    return res is null ? Results.NotFound() : Results.File(res.Value.Bytes, PdfMime, res.Value.FileName);
}).AllowAnonymous();

app.MapGet("/api/v1/export/docs/{slug}.md", (SnapshotCatalogService snapshots, string slug) =>
{
    var detail = snapshots.GetDocBySlug(slug);
    if (detail is null) return Results.NotFound();
    return Results.File(System.Text.Encoding.UTF8.GetBytes(detail.MarkdownContent), "text/markdown; charset=utf-8", $"{detail.Meta.Slug}.md");
}).AllowAnonymous();

app.MapGet("/api/v1/export/git-history.xlsx", (DevHubExportService exp, string? appName, string? wave, string? from, string? to, string? query) =>
    Results.File(exp.ExportGitHistoryExcel(appName, wave, from, to, query), ExcelMime, $"MiniDevHub-GitHistory-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.xlsx")).AllowAnonymous();

app.MapGet("/api/v1/export/git-history.pdf", (DevHubExportService exp, string? appName, string? wave, string? from, string? to, string? query) =>
    Results.File(exp.ExportGitHistoryPdf(appName, wave, from, to, query), PdfMime, $"MiniDevHub-GitHistory-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.pdf")).AllowAnonymous();

app.MapGet("/api/v1/export/platform.xlsx", (DevHubExportService exp, string? group, string? gap, string? query, string? tab) =>
{
    var prefix = tab?.Trim().ToLowerInvariant() switch
    {
        "matrix" => "MiniDevHub-MaTranDongBo",
        "files" => "MiniDevHub-ThuVienPlatform-SHA256",
        "commits" => "MiniDevHub-PlatformCommits",
        _ => "MiniDevHub-PlatformMatrix"
    };
    return Results.File(exp.ExportPlatformExcel(group, gap, query, tab), ExcelMime, $"{prefix}-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.xlsx");
}).AllowAnonymous();

app.MapGet("/api/v1/export/platform.pdf", (DevHubExportService exp, string? group, string? gap, string? query, string? tab) =>
{
    var prefix = tab?.Trim().ToLowerInvariant() switch
    {
        "matrix" => "MiniDevHub-MaTranDongBo",
        "files" => "MiniDevHub-ThuVienPlatform-SHA256",
        "commits" => "MiniDevHub-PlatformCommits",
        _ => "MiniDevHub-PlatformMatrix"
    };
    return Results.File(exp.ExportPlatformPdf(group, gap, query, tab), PdfMime, $"{prefix}-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.pdf");
}).AllowAnonymous();

app.MapGet("/api/v1/export/release-notes.xlsx", async (DevHubExportService exp, string? query, string? wave, string? status, CancellationToken ct) =>
    Results.File(await exp.ExportReleaseNotesExcelAsync(query, wave, status, ct), ExcelMime, $"MiniDevHub-ReleaseNotes-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.xlsx")).AllowAnonymous();

app.MapGet("/api/v1/export/release-notes.pdf", async (DevHubExportService exp, string? query, string? wave, string? status, CancellationToken ct) =>
    Results.File(await exp.ExportReleaseNotesPdfAsync(query, wave, status, ct), PdfMime, $"MiniDevHub-ReleaseNotes-{DateTime.UtcNow.AddHours(7):yyyyMMdd}.pdf")).AllowAnonymous();

// VinaCore Platform Consent (ND 13/2023) & Actionable Copilot Endpoints
app.UseVinaCorePlatform("/api/v1/consent", "/api/v1/copilot");

// SPA Fallback for client-side React Router routes
app.MapFallbackToFile("index.html").AllowAnonymous();

app.Run();

public partial class Program;
