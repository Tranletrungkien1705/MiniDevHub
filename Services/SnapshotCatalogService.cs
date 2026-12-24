using System.Text.Json;
using System.Text.RegularExpressions;
using MiniDevHub.Models;
using VinaCore.Core.Copilot;

namespace MiniDevHub.Services;

public sealed class SnapshotCatalogService
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly string _snapshotRoot;
    private readonly object _loadLock = new();
    private SnapshotState? _state;

    public SnapshotCatalogService(IWebHostEnvironment env)
    {
        var contentCandidate = Path.Combine(env.ContentRootPath, "Data", "Snapshots");
        var baseCandidate = Path.Combine(AppContext.BaseDirectory, "Data", "Snapshots");
        _snapshotRoot = Directory.Exists(contentCandidate) ? contentCandidate : baseCandidate;
    }

    public bool HasSnapshots => Directory.Exists(_snapshotRoot) && File.Exists(Path.Combine(_snapshotRoot, "docs-catalog.json"));

    private SnapshotState GetState()
    {
        if (_state is not null) return _state;
        lock (_loadLock)
        {
            if (_state is not null) return _state;
            _state = LoadFromDisk();
            return _state;
        }
    }

    public void Reload()
    {
        lock (_loadLock)
        {
            _state = LoadFromDisk();
        }
    }

    private SnapshotState LoadFromDisk()
    {
        var docsPath = Path.Combine(_snapshotRoot, "docs-catalog.json");
        var gitPath = Path.Combine(_snapshotRoot, "git-history.json");
        var platPath = Path.Combine(_snapshotRoot, "platform-changelog.json");

        var docs = File.Exists(docsPath)
            ? JsonSerializer.Deserialize<DocCatalogFile>(File.ReadAllText(docsPath), JsonOpts)
            : null;
        docs ??= new DocCatalogFile(DateTimeOffset.UtcNow.ToString("o"), 0, 0, 0, [], []);

        var git = File.Exists(gitPath)
            ? JsonSerializer.Deserialize<GitHistoryFile>(File.ReadAllText(gitPath), JsonOpts)
            : null;
        git ??= new GitHistoryFile(DateTimeOffset.UtcNow.ToString("o"), 0, 0, [], [], []);

        var platform = File.Exists(platPath)
            ? JsonSerializer.Deserialize<PlatformChangelogFile>(File.ReadAllText(platPath), JsonOpts)
            : null;
        platform ??= new PlatformChangelogFile(
            DateTimeOffset.UtcNow.ToString("o"),
            "1.0.0",
            "1.0.0",
            "net10.0;net8.0",
            "^19.3.1",
            "^8.4.1",
            0,
            0,
            [],
            [],
            [],
            [],
            new EcosystemMatrixSummary(0, 0, 0, 0, 0, 0, 0, 0));

        var docBodies = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var item in docs.Items)
        {
            var relPath = item.FileName.Replace('/', Path.DirectorySeparatorChar);
            var full = Path.Combine(_snapshotRoot, relPath);
            if (File.Exists(full))
            {
                docBodies[item.Slug] = File.ReadAllText(full);
            }
        }

        return new SnapshotState(docs, git, platform, docBodies);
    }

    public DevHubOverviewResponse GetOverview()
    {
        var s = GetState();
        var summary = s.Platform.MatrixSummary;
        var totalApps = Math.Max(1, summary.TotalApps);

        var commitsByDay = s.Git.Commits
            .Where(c => !string.IsNullOrWhiteSpace(c.DateIso) && c.DateIso.Length >= 10)
            .GroupBy(c => c.DateIso[..10])
            .OrderByDescending(g => g.Key)
            .Take(14)
            .OrderBy(g => g.Key)
            .Select(g => new DailyCommitStat(g.Key, g.Count(), g.Sum(x => x.FilesChanged)))
            .ToList();

        // Tuần gần nhất tính theo lần ghi mới nhất trong bản chụp, không theo ngày hôm nay.
        var recentTo = commitsByDay.LastOrDefault()?.Date ?? string.Empty;
        var recentFrom = DateOnly.TryParse(recentTo, out var last) ? last.AddDays(-6).ToString("yyyy-MM-dd") : string.Empty;
        var recent = s.Git.Commits.Where(c => c.DateIso is { Length: >= 10 } && string.CompareOrdinal(c.DateIso[..10], recentFrom) >= 0).ToList();

        var topActiveApps = recent
            .GroupBy(c => c.App)
            .Select(g =>
            {
                var latest = g.OrderByDescending(x => x.DateIso).First();
                return new AppCommitStat(g.Key, g.Count(), latest.ShortSha, latest.DateIso, g.Sum(x => x.FilesChanged));
            })
            .OrderByDescending(a => a.FilesChanged)
            .ThenBy(a => a.App)
            .Take(10)
            .ToList();

        return new DevHubOverviewResponse(
            GeneratedAtUtc: s.Platform.GeneratedAtUtc,
            TotalApps: summary.TotalApps,
            TotalReposWithGit: s.Git.RepoCount,
            TotalCommits: s.Git.TotalCommits,
            TotalDocs: s.Docs.TotalDocs,
            CoreDocCount: s.Docs.CoreDocCount,
            BlueprintCount: s.Docs.BlueprintCount,
            CoreVersion: s.Platform.PlatformVersion,
            UiKitVersion: s.Platform.UiKitVersion,
            DotnetTarget: s.Platform.DotnetTarget,
            ReactVersion: s.Platform.ReactVersion,
            ViteVersion: s.Platform.ViteVersion,
            CoreFileCount: s.Platform.CoreFileCount,
            UiKitFileCount: s.Platform.UiKitFileCount,
            PdfSharpCoveragePct: Math.Round(summary.WithPdfSharpCore * 100.0 / totalApps, 1),
            MobileCoveragePct: Math.Round(summary.WithMobile * 100.0 / totalApps, 1),
            CopilotCoveragePct: Math.Round(summary.WithCopilot * 100.0 / totalApps, 1),
            ConsentCoveragePct: Math.Round(summary.WithConsent * 100.0 / totalApps, 1),
            PureReactCoveragePct: Math.Round(summary.PureReactClean * 100.0 / totalApps, 1),
            MatrixSummary: summary,
            CommitsByDay: commitsByDay,
            CommitsByWave: s.Git.Waves,
            TopRecentCommits: s.Git.Commits.Take(12).ToList(),
            TopActiveApps: topActiveApps,
            RecentCommits: recent.Count,
            RecentFrom: recentFrom,
            RecentTo: recentTo);
    }

    public PagedDocsResponse SearchDocs(string? category, string? query, int page = 1, int pageSize = 15)
    {
        var s = GetState();
        var cleanCat = category?.Trim();
        var cleanQ = query?.Trim() ?? string.Empty;
        var normQ = VinaVietnameseIntentRouter.Normalize(cleanQ);

        IEnumerable<DocCatalogItem> pool = s.Docs.Items;
        if (!string.IsNullOrWhiteSpace(cleanCat) && !cleanCat.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            pool = pool.Where(d => d.Category.Equals(cleanCat, StringComparison.OrdinalIgnoreCase));
        }

        var scored = new List<DocSearchItem>();
        foreach (var d in pool)
        {
            var body = s.DocBodies.TryGetValue(d.Slug, out var b) ? b : string.Empty;
            if (string.IsNullOrWhiteSpace(cleanQ))
            {
                scored.Add(new DocSearchItem(
                    d.Id, d.Slug, d.Title, d.Category, d.DocType, d.AppName, d.Summary,
                    d.HeadingCount, d.WordCount, d.LineCount, d.SizeBytes, d.UpdatedAtUtc, d.Tags,
                    null, 0));
                continue;
            }

            var score = 0;
            if (d.Title.Contains(cleanQ, StringComparison.OrdinalIgnoreCase) || (!string.IsNullOrEmpty(normQ) && VinaVietnameseIntentRouter.Normalize(d.Title).Contains(normQ)))
                score += 20;
            if (d.AppName.Contains(cleanQ, StringComparison.OrdinalIgnoreCase))
                score += 15;
            if (d.Summary.Contains(cleanQ, StringComparison.OrdinalIgnoreCase) || (!string.IsNullOrEmpty(normQ) && VinaVietnameseIntentRouter.Normalize(d.Summary).Contains(normQ)))
                score += 10;
            if (d.Tags.Any(t => t.Contains(cleanQ, StringComparison.OrdinalIgnoreCase)))
                score += 8;
            if (d.Headings.Any(h => h.Text.Contains(cleanQ, StringComparison.OrdinalIgnoreCase) || (!string.IsNullOrEmpty(normQ) && VinaVietnameseIntentRouter.Normalize(h.Text).Contains(normQ))))
                score += 6;

            string? snippet = null;
            var rawIdx = body.IndexOf(cleanQ, StringComparison.OrdinalIgnoreCase);
            if (rawIdx >= 0)
            {
                score += 12;
                snippet = BuildSnippet(body, rawIdx, cleanQ.Length);
            }
            else if (!string.IsNullOrEmpty(normQ))
            {
                var normBody = VinaVietnameseIntentRouter.Normalize(body);
                if (normBody.Contains(normQ, StringComparison.Ordinal))
                {
                    score += 8;
                    snippet = d.Summary;
                }
            }

            if (score > 0)
            {
                scored.Add(new DocSearchItem(
                    d.Id, d.Slug, d.Title, d.Category, d.DocType, d.AppName, d.Summary,
                    d.HeadingCount, d.WordCount, d.LineCount, d.SizeBytes, d.UpdatedAtUtc, d.Tags,
                    snippet ?? d.Summary, score));
            }
        }

        var ordered = string.IsNullOrWhiteSpace(cleanQ)
            ? scored.OrderBy(x => x.DocType == "core" ? 0 : 1).ThenBy(x => x.Title).ToList()
            : scored.OrderByDescending(x => x.MatchScore).ThenBy(x => x.Title).ToList();

        var safeSize = Math.Clamp(pageSize, 1, 100);
        var total = ordered.Count;
        var totalPages = Math.Max(1, (int)Math.Ceiling(total / (double)safeSize));
        var safePage = Math.Clamp(page, 1, totalPages);
        var paged = ordered.Skip((safePage - 1) * safeSize).Take(safeSize).ToList();

        return new PagedDocsResponse(
            Total: total,
            Page: safePage,
            PageSize: safeSize,
            TotalPages: totalPages,
            CoreDocCount: s.Docs.CoreDocCount,
            BlueprintCount: s.Docs.BlueprintCount,
            Categories: s.Docs.Categories,
            Items: paged);
    }

    public DocDetailResponse? GetDocBySlug(string slug)
    {
        var s = GetState();
        var item = s.Docs.Items.FirstOrDefault(d => d.Slug.Equals(slug, StringComparison.OrdinalIgnoreCase));
        if (item is null) return null;

        var body = s.DocBodies.TryGetValue(item.Slug, out var b) ? b : string.Empty;
        var related = s.Docs.Items
            .Where(d => !d.Slug.Equals(item.Slug, StringComparison.OrdinalIgnoreCase) &&
                        (d.Category == item.Category || d.AppName == item.AppName))
            .Take(6)
            .ToList();

        return new DocDetailResponse(item, body, related);
    }

    public PagedGitHistoryResponse QueryCommits(
        string? app,
        string? wave,
        string? fromDate,
        string? toDate,
        string? query,
        int page = 1,
        int pageSize = 15)
    {
        var s = GetState();
        IEnumerable<GitCommitEntry> pool = s.Git.Commits;

        if (!string.IsNullOrWhiteSpace(app) && !app.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            pool = pool.Where(c => c.App.Equals(app.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(wave) && !wave.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            pool = pool.Where(c => c.WaveTag.Equals(wave.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(fromDate))
        {
            var f = fromDate.Trim();
            pool = pool.Where(c => c.DateIso.Length >= 10 && string.CompareOrdinal(c.DateIso[..10], f) >= 0);
        }

        if (!string.IsNullOrWhiteSpace(toDate))
        {
            var t = toDate.Trim();
            pool = pool.Where(c => c.DateIso.Length >= 10 && string.CompareOrdinal(c.DateIso[..10], t) <= 0);
        }

        if (!string.IsNullOrWhiteSpace(query))
        {
            var q = query.Trim();
            var normQ = VinaVietnameseIntentRouter.Normalize(q);
            pool = pool.Where(c =>
                c.Sha.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                c.ShortSha.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                c.App.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                c.Author.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                c.Subject.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                (!string.IsNullOrEmpty(normQ) && VinaVietnameseIntentRouter.Normalize(c.Subject).Contains(normQ, StringComparison.Ordinal)));
        }

        var filtered = pool.ToList();
        var safeSize = Math.Clamp(pageSize, 1, 200);
        var total = filtered.Count;
        var totalPages = Math.Max(1, (int)Math.Ceiling(total / (double)safeSize));
        var safePage = Math.Clamp(page, 1, totalPages);
        var items = filtered.Skip((safePage - 1) * safeSize).Take(safeSize).ToList();

        return new PagedGitHistoryResponse(
            Total: total,
            Page: safePage,
            PageSize: safeSize,
            TotalPages: totalPages,
            Repos: s.Git.Repos,
            Waves: s.Git.Waves,
            Items: items);
    }

    public PlatformChangelogFile GetPlatformChangelog(string? group = null, string? gap = null, string? query = null)
    {
        var s = GetState();
        var matrix = s.Platform.EcosystemMatrix.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(group) && !group.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            matrix = matrix.Where(m => m.Group.Equals(group.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(gap))
        {
            matrix = gap.Trim().ToLowerInvariant() switch
            {
                "missing_vinacore" => matrix.Where(m => !m.HasVinaCore),
                "missing_copilot" => matrix.Where(m => !m.HasCopilot),
                "missing_mobile" => matrix.Where(m => !m.HasMobileResponsive),
                "missing_pdfsharp" => matrix.Where(m => !m.HasPdfSharpCore),
                "uses_questpdf" => matrix.Where(m => m.UsesQuestPdf),
                "has_residue" => matrix.Where(m => m.HtmlResidueCount > 0 || m.CshtmlCount > 0),
                "adopted_all" => matrix.Where(m => m.HasVinaCore && m.HasUiKit && m.HasCopilot && m.HasMobileResponsive),
                _ => matrix
            };
        }

        if (!string.IsNullOrWhiteSpace(query))
        {
            var q = query.Trim();
            matrix = matrix.Where(m =>
                m.App.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                m.Group.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                m.LastCommitSubject.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                m.CsprojTfm.Contains(q, StringComparison.OrdinalIgnoreCase));
        }

        return s.Platform with { EcosystemMatrix = matrix.ToList() };
    }

    public IReadOnlyList<DocCatalogItem> GetAllDocItems() => GetState().Docs.Items;
    public IReadOnlyList<GitCommitEntry> GetAllCommits() => GetState().Git.Commits;

    private static string BuildSnippet(string body, int matchIndex, int matchLength)
    {
        var start = Math.Max(0, matchIndex - 70);
        var len = Math.Min(body.Length - start, matchLength + 160);
        var raw = body.Substring(start, len);
        var clean = Regex.Replace(raw, @"\s+", " ").Trim();
        return (start > 0 ? "…" : string.Empty) + clean + (start + len < body.Length ? "…" : string.Empty);
    }

    private sealed record SnapshotState(
        DocCatalogFile Docs,
        GitHistoryFile Git,
        PlatformChangelogFile Platform,
        IReadOnlyDictionary<string, string> DocBodies);
}
