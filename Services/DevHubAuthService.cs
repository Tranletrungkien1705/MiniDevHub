using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using MiniDevHub.Models;
using VinaCore.Core.Consent;
using VinaCore.Core.Copilot;
using VinaCore.Core.Security;

namespace MiniDevHub.Services;

public sealed class DevHubAuthService
{
    public const string CookieName = "devhub_auth";
    private static readonly string[] AllowedRoles = ["Viewer", "Developer", "ReleaseManager", "Admin"];
    private static readonly VinaGlobalAdminRoster GlobalAdmins = new([
        new VinaGlobalAdminSeed("kientlt59@mmail.com", "Kien Global Admin", "Admin", "$vc-pbkdf2$100000$dmt3FRiboRNLqInIf3DoQA==$9iK5MFY5fVp5ijxPSMGfmzbCkmu4T6NnndvYyV2fAsY="),
        new VinaGlobalAdminSeed("kientlt59@gmail.com", "Kien Global Admin", "Admin", "$vc-pbkdf2$100000$dmt3FRiboRNLqInIf3DoQA==$9iK5MFY5fVp5ijxPSMGfmzbCkmu4T6NnndvYyV2fAsY="),
        new VinaGlobalAdminSeed("tltkien1705@gmail.com", "Kien TLT Global Admin", "Admin", "$vc-pbkdf2$100000$7f+lIswwrlQSOJ29Z4qb1Q==$F2PooihFUYRrc3FhqMsR3CMWtNHMjmro5KoXe/G3vh4="),
        new VinaGlobalAdminSeed("vun75584@gmail.com", "Vu Global Admin", "Admin", "$vc-pbkdf2$100000$aBaMAZw+zARi86K1UDM4Yg==$qLqtZLSSePYqA6TWGAGtUgmIKKTlfmaZwwY4VpR9W2w=")
    ]);
    private readonly byte[] _hmacKey;

    public VinaGlobalAdminSeed? AuthenticateGlobalAdmin(string? email, string? password) =>
        GlobalAdmins.Authenticate(email, password);

    public DevHubAuthService(IConfiguration config)
    {
        var secret = Environment.GetEnvironmentVariable("DEVHUB_AUTH_SECRET")
            ?? config["DevHub:AuthSecret"]
            ?? Convert.ToHexString(RandomNumberGenerator.GetBytes(32)); // không có khóa cấu hình thì khóa ngẫu nhiên theo lần chạy, không dùng chuỗi cố định trong mã nguồn
        // v2: phiên ký trước bản này có thể đã cấp không cần mật khẩu, đổi số để mọi phiên cũ hết hiệu lực
        _hmacKey = SHA256.HashData(Encoding.UTF8.GetBytes(secret + "|session-v2"));
    }

    public string NormalizeRole(string? role)
    {
        var match = AllowedRoles.FirstOrDefault(r => r.Equals(role?.Trim(), StringComparison.OrdinalIgnoreCase));
        return match ?? "Viewer";
    }

    public string IssueToken(string userId, string email, string fullName, string role, bool tier1, bool tier2)
    {
        var payload = new SessionTokenPayload(
            UserId: userId,
            Email: email,
            FullName: fullName,
            Role: NormalizeRole(role),
            Tier1: tier1,
            Tier2: tier2,
            ExpiresUnix: DateTimeOffset.UtcNow.AddDays(7).ToUnixTimeSeconds());

        var json = JsonSerializer.SerializeToUtf8Bytes(payload);
        var b64 = Base64UrlEncode(json);
        var sig = Base64UrlEncode(HMACSHA256.HashData(_hmacKey, Encoding.ASCII.GetBytes(b64)));
        return $"{b64}.{sig}";
    }

    public void AttachCookie(HttpContext http, string token)
    {
        http.Response.Cookies.Append(CookieName, token, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = http.Request.IsHttps,
            Expires = DateTimeOffset.UtcNow.AddDays(7),
            Path = "/"
        });
    }

    public void ClearCookie(HttpContext http)
    {
        http.Response.Cookies.Delete(CookieName, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = http.Request.IsHttps,
            Path = "/"
        });
    }

    public ClaimsPrincipal? TryBuildLocalPrincipal(string? token, string schemeName = "DevHubLocal")
    {
        if (string.IsNullOrWhiteSpace(token) || !TryValidateToken(token, out var payload) || payload is null)
        {
            return null;
        }

        var claims = new List<Claim>
        {
            new("sub", payload.UserId),
            new(ClaimTypes.NameIdentifier, payload.UserId),
            new("email", payload.Email),
            new(ClaimTypes.Email, payload.Email),
            new("name", payload.FullName),
            new(ClaimTypes.Name, payload.FullName),
            new("role", payload.Role),
            new(ClaimTypes.Role, payload.Role),
            new("tenant", "VinaCore"),
            new("vc_tier1", payload.Tier1 ? "true" : "false"),
            new("vc_tier2", payload.Tier2 ? "true" : "false")
        };

        var identity = new ClaimsIdentity(claims, schemeName, "name", "role");
        return new ClaimsPrincipal(identity);
    }

    public DevHubSessionInfo ResolveSession(HttpContext http)
    {
        if (http.User.Identity?.IsAuthenticated == true)
        {
            var uid = http.User.FindFirstValue("sub")
                ?? http.User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? http.User.FindFirstValue("email")
                ?? http.User.Identity.Name
                ?? "authenticated-user";
            var email = http.User.FindFirstValue("email")
                ?? http.User.FindFirstValue(ClaimTypes.Email)
                ?? $"{uid}@vinacore.vn";
            var name = http.User.FindFirstValue("name")
                ?? http.User.FindFirstValue(ClaimTypes.Name)
                ?? http.User.Identity.Name
                ?? email;
            var tenant = http.User.FindFirstValue("tenant")
                ?? http.User.FindFirstValue("tenant_id")
                ?? "VinaCore";
            var roles = http.User.FindAll(ClaimTypes.Role)
                .Concat(http.User.FindAll("role"))
                .Concat(http.User.FindAll("roles"))
                .SelectMany(c => c.Value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            if (roles.Count == 0) roles.Add("Viewer");

            var tier1 = !string.Equals(http.User.FindFirstValue("vc_tier1"), "false", StringComparison.OrdinalIgnoreCase);
            var tier2 = !string.Equals(http.User.FindFirstValue("vc_tier2"), "false", StringComparison.OrdinalIgnoreCase);

            return new DevHubSessionInfo(true, uid, email, name, roles, tier1, tier2, VinaConsentPolicy.Default.PolicyVersion, tenant);
        }

        var token = ExtractRawToken(http);
        if (!string.IsNullOrEmpty(token) && TryValidateToken(token, out var payload) && payload is not null)
        {
            return new DevHubSessionInfo(
                Authenticated: true,
                UserId: payload.UserId,
                Email: payload.Email,
                FullName: payload.FullName,
                Roles: [payload.Role],
                ConsentTier1: payload.Tier1,
                ConsentTier2: payload.Tier2,
                PolicyVersion: VinaConsentPolicy.Default.PolicyVersion,
                Tenant: "VinaCore");
        }

        return new DevHubSessionInfo(
            Authenticated: false,
            UserId: "guest",
            Email: string.Empty,
            FullName: "Khách xem tài liệu",
            Roles: ["Guest"],
            ConsentTier1: false,
            ConsentTier2: false,
            PolicyVersion: VinaConsentPolicy.Default.PolicyVersion,
            Tenant: null);
    }

    public static string? ExtractClientIp(HttpContext http)
    {
        var forwarded = http.Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(forwarded))
        {
            var first = forwarded.Split(',', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault()?.Trim();
            if (!string.IsNullOrWhiteSpace(first)) return first;
        }
        return http.Connection.RemoteIpAddress?.ToString();
    }

    public CopilotActorContext ResolveCopilotActor(HttpContext http)
    {
        var session = ResolveSession(http);
        var tenantId = http.User.FindFirstValue("tenant_id") ?? http.User.FindFirstValue("tenant") ?? session.Tenant;
        return new CopilotActorContext(
            UserId: session.UserId,
            Email: string.IsNullOrWhiteSpace(session.Email) ? null : session.Email,
            FullName: session.FullName,
            Roles: session.Roles,
            TenantId: tenantId,
            IpAddress: ExtractClientIp(http));
    }

    public static string? ExtractRawToken(HttpContext http)
    {
        var authHeader = http.Request.Headers.Authorization.FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return authHeader["Bearer ".Length..].Trim();
        }
        return http.Request.Cookies.TryGetValue(CookieName, out var cookieVal) ? cookieVal : null;
    }

    public static bool IsLocalHmacTokenFormat(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return false;
        var firstDot = token.IndexOf('.');
        if (firstDot <= 0) return false;
        return token.IndexOf('.', firstDot + 1) < 0;
    }

    private bool TryValidateToken(string token, out SessionTokenPayload? payload)
    {
        payload = null;
        var dot = token.IndexOf('.');
        if (dot <= 0 || dot >= token.Length - 1) return false;

        var b64 = token[..dot];
        var sigB64 = token[(dot + 1)..];
        var expectedSig = Base64UrlEncode(HMACSHA256.HashData(_hmacKey, Encoding.ASCII.GetBytes(b64)));

        if (!CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(sigB64), Encoding.ASCII.GetBytes(expectedSig)))
        {
            return false;
        }

        try
        {
            var jsonBytes = Base64UrlDecode(b64);
            var parsed = JsonSerializer.Deserialize<SessionTokenPayload>(jsonBytes);
            if (parsed is null || parsed.ExpiresUnix < DateTimeOffset.UtcNow.ToUnixTimeSeconds())
            {
                return false;
            }
            payload = parsed;
            return true;
        }
        catch
        {
            return false;
        }
    }

    private static string Base64UrlEncode(byte[] data) =>
        Convert.ToBase64String(data).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }

    private sealed record SessionTokenPayload(
        string UserId,
        string Email,
        string FullName,
        string Role,
        bool Tier1,
        bool Tier2,
        long ExpiresUnix);
}

public sealed class DevHubLocalAuthHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    DevHubAuthService authService) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var token = DevHubAuthService.ExtractRawToken(Context);
        if (string.IsNullOrWhiteSpace(token) || !DevHubAuthService.IsLocalHmacTokenFormat(token))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var principal = authService.TryBuildLocalPrincipal(token, Scheme.Name);
        if (principal is null)
        {
            return Task.FromResult(AuthenticateResult.Fail("Invalid DevHub session token."));
        }

        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme.Name)));
    }
}
