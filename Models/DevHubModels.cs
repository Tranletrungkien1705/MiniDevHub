namespace MiniDevHub.Models;

public sealed record DocHeading(int Level, string Text, string Anchor);

public sealed record DocCategoryCount(string Name, int Count);

public sealed record DocCatalogItem(
    string Id,
    string Slug,
    string Title,
    string Category,
    string DocType,
    string AppName,
    string Summary,
    string FileName,
    IReadOnlyList<DocHeading> Headings,
    int HeadingCount,
    int WordCount,
    int LineCount,
    long SizeBytes,
    string UpdatedAtUtc,
    IReadOnlyList<string> Tags);

public sealed record DocCatalogFile(
    string GeneratedAtUtc,
    int TotalDocs,
    int CoreDocCount,
    int BlueprintCount,
    IReadOnlyList<DocCategoryCount> Categories,
    IReadOnlyList<DocCatalogItem> Items);

public sealed record DocSearchItem(
    string Id,
    string Slug,
    string Title,
    string Category,
    string DocType,
    string AppName,
    string Summary,
    int HeadingCount,
    int WordCount,
    int LineCount,
    long SizeBytes,
    string UpdatedAtUtc,
    IReadOnlyList<string> Tags,
    string? Snippet,
    int MatchScore);

public sealed record PagedDocsResponse(
    int Total,
    int Page,
    int PageSize,
    int TotalPages,
    int CoreDocCount,
    int BlueprintCount,
    IReadOnlyList<DocCategoryCount> Categories,
    IReadOnlyList<DocSearchItem> Items);

public sealed record DocDetailResponse(
    DocCatalogItem Meta,
    string MarkdownContent,
    IReadOnlyList<DocCatalogItem> RelatedDocs);

public sealed record GitCommitEntry(
    string Id,
    string App,
    string Branch,
    string Sha,
    string ShortSha,
    string DateIso,
    string Author,
    string Subject,
    int FilesChanged,
    int Insertions,
    int Deletions,
    string WaveTag);

public sealed record GitRepoSummary(string App, string Branch, int Commits);

public sealed record GitWaveCount(string Wave, int Count);

public sealed record GitHistoryFile(
    string GeneratedAtUtc,
    int RepoCount,
    int TotalCommits,
    IReadOnlyList<GitRepoSummary> Repos,
    IReadOnlyList<GitWaveCount> Waves,
    IReadOnlyList<GitCommitEntry> Commits);

public sealed record PagedGitHistoryResponse(
    int Total,
    int Page,
    int PageSize,
    int TotalPages,
    IReadOnlyList<GitRepoSummary> Repos,
    IReadOnlyList<GitWaveCount> Waves,
    IReadOnlyList<GitCommitEntry> Items);

public sealed record PlatformFileEntry(
    string RelativePath,
    string Module,
    long SizeBytes,
    int Lines,
    string Sha256,
    string LastModifiedUtc);

public sealed record UiKitFileEntry(
    string RelativePath,
    string ComponentType,
    long SizeBytes,
    int Lines,
    string Sha256,
    string LastModifiedUtc);

public sealed record PlatformCommitFile(string Status, string Path);

public sealed record PlatformCommitEntry(
    string Sha,
    string ShortSha,
    string DateIso,
    string Author,
    string Subject,
    IReadOnlyList<PlatformCommitFile> Files);

public sealed record EcosystemMatrixEntry(
    string App,
    string Group,
    bool HasGit,
    string Branch,
    string LastCommitSha,
    string LastCommitDate,
    string LastCommitSubject,
    int CommitCount40,
    string CsprojTfm,
    string ReactVersion,
    string ViteVersion,
    bool HasVinaCore,
    bool HasUiKit,
    bool HasCopilot,
    bool HasConsent,
    bool HasPdfSharpCore,
    bool UsesQuestPdf,
    bool HasMobileResponsive,
    int HtmlResidueCount,
    int CshtmlCount);

public sealed record EcosystemMatrixSummary(
    int TotalApps,
    int WithVinaCore,
    int WithUiKit,
    int WithCopilot,
    int WithConsent,
    int WithPdfSharpCore,
    int WithMobile,
    int PureReactClean);

public sealed record PlatformChangelogFile(
    string GeneratedAtUtc,
    string PlatformVersion,
    string UiKitVersion,
    string DotnetTarget,
    string ReactVersion,
    string ViteVersion,
    int CoreFileCount,
    int UiKitFileCount,
    IReadOnlyList<PlatformFileEntry> CoreFiles,
    IReadOnlyList<UiKitFileEntry> UiKitFiles,
    IReadOnlyList<PlatformCommitEntry> PlatformCommits,
    IReadOnlyList<EcosystemMatrixEntry> EcosystemMatrix,
    EcosystemMatrixSummary MatrixSummary);

public sealed record DailyCommitStat(string Date, int Commits, int FilesChanged);

public sealed record AppCommitStat(string App, int Commits, string LatestSha, string LatestDate, int FilesChanged);

public sealed record DevHubOverviewResponse(
    string GeneratedAtUtc,
    int TotalApps,
    int TotalReposWithGit,
    int TotalCommits,
    int TotalDocs,
    int CoreDocCount,
    int BlueprintCount,
    string CoreVersion,
    string UiKitVersion,
    string DotnetTarget,
    string ReactVersion,
    string ViteVersion,
    int CoreFileCount,
    int UiKitFileCount,
    double PdfSharpCoveragePct,
    double MobileCoveragePct,
    double CopilotCoveragePct,
    double ConsentCoveragePct,
    double PureReactCoveragePct,
    EcosystemMatrixSummary MatrixSummary,
    IReadOnlyList<DailyCommitStat> CommitsByDay,
    IReadOnlyList<GitWaveCount> CommitsByWave,
    IReadOnlyList<GitCommitEntry> TopRecentCommits,
    IReadOnlyList<AppCommitStat> TopActiveApps,
    int RecentCommits,
    string RecentFrom,
    string RecentTo);

public sealed record ReleaseNoteRecord(
    string Id,
    string ReleaseCode,
    string Title,
    string WaveTag,
    string TargetApps,
    string PlatformVersion,
    string Summary,
    string HighlightsMarkdown,
    string Author,
    string Status,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset UpdatedAtUtc);

public sealed record CreateReleaseNoteRequest(
    string Title,
    string WaveTag,
    string TargetApps,
    string? PlatformVersion,
    string Summary,
    string? HighlightsMarkdown,
    string? Author,
    string? Status);

public sealed record UpdateReleaseNoteRequest(
    string Title,
    string WaveTag,
    string TargetApps,
    string? PlatformVersion,
    string Summary,
    string? HighlightsMarkdown,
    string? Author,
    string? Status);

public sealed record PagedReleaseNotesResponse(
    int Total,
    int Page,
    int PageSize,
    int TotalPages,
    IReadOnlyList<ReleaseNoteRecord> Items);

public sealed record DevHubLoginRequest(
    string Email,
    string FullName,
    string? Phone = null,
    string Role = "Developer",
    bool ConsentProfileAndLogin = false,
    bool ConsentPreferencesAndAiHistory = false,
    string? Password = null);

public sealed record DevHubSessionInfo(
    bool Authenticated,
    string UserId,
    string Email,
    string FullName,
    IReadOnlyList<string> Roles,
    bool ConsentTier1,
    bool ConsentTier2,
    string PolicyVersion,
    string? Tenant = null);
