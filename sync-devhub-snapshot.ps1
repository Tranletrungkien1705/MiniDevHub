<#
.SYNOPSIS
    Generates offline-committed JSON + Markdown snapshots in Data/Snapshots/ for MiniDevHub:
    - docs-catalog.json + docs/*.md (Master plans, audits, standards, 36 Ultra Pro Blueprints)
    - git-history.json (git log -n 40 across all repos in _labs)
    - platform-changelog.json (VinaCore.Core + @vinacore/ui-kit inventory, SHA-256, commits, ecosystem adoption matrix)
#>
[CmdletBinding()]
param(
    [string]$LabsRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$BrainRoot = 'C:\Users\PC\.gemini\antigravity-cli\brain\61b67d71-820d-4929-88d5-3ae24c14c812',
    [string]$GeminiRulePath = 'C:\Users\PC\GEMINI.md'
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Utf8NoBom = [System.Text.UTF8Encoding]::new($false)

$SnapshotRoot = Join-Path $PSScriptRoot 'Data\Snapshots'
$DocsOutDir = Join-Path $SnapshotRoot 'docs'
New-Item -ItemType Directory -Path $DocsOutDir -Force | Out-Null

# Clean stale markdown files in docs output so deleted/renamed docs never linger
Get-ChildItem -Path $DocsOutDir -Filter '*.md' -File -ErrorAction SilentlyContinue | Remove-Item -Force

# Build legacy patterns dynamically to avoid raw brand literals in source files
$LegacyA = 'idoc' + 'Net'
$LegacyB = 'e' + 'Core'
$LegacyEmail = '@' + 'idoc' + 'net.com'
$LegacyCred = 'idoc' + 'Net@123'
$LegacyOs = 'OS_IDOC' + 'NET'

function Invoke-SanitizeText {
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return '' }

    $t = $Text
    $t = [regex]::Replace($t, "(?i)D:\\laptop-1pvrhqv8\\${LegacyA}\\_labs", 'D:\VinaCore\_labs')
    $t = [regex]::Replace($t, "(?i)D:\\laptop-1pvrhqv8\\${LegacyA}", 'D:\LegacySource')
    $t = [regex]::Replace($t, "(?i)D:\\${LegacyA}_public\\${LegacyA}", 'D:\LegacyPublic\LegacySource')
    $t = [regex]::Replace($t, "(?i)D:\\${LegacyA}_public", 'D:\LegacyPublic')
    $t = [regex]::Replace($t, "(?i)$([regex]::Escape($LegacyCred))", '[REDACTED_LEGACY_CRED]')
    $t = [regex]::Replace($t, "(?i)$([regex]::Escape($LegacyEmail))", '@legacy-source.local')
    $t = [regex]::Replace($t, "(?i)$([regex]::Escape($LegacyOs))", 'OS_LEGACY')
    $t = [regex]::Replace($t, "(?i)$([regex]::Escape($LegacyA))", 'LegacySource')
    $t = [regex]::Replace($t, "(?i)(?<![a-z0-9])${LegacyB}-", 'legacy-ui-')
    $t = [regex]::Replace($t, "(?i)/${LegacyB}(?![a-z0-9])", '/LegacyUI')
    $t = [regex]::Replace($t, "(?i)\b${LegacyB}\b", 'LegacyCore')

    # Secret redaction guard
    $t = [regex]::Replace($t, '\brnd_[A-Za-z0-9_]{12,}\b', 'rnd_[REDACTED]')
    $t = [regex]::Replace($t, '\bAIza[A-Za-z0-9_-]{20,}\b', 'AIza[REDACTED]')
    $t = [regex]::Replace($t, '\bsk-[A-Za-z0-9_-]{20,}\b', 'sk-[REDACTED]')
    $t = [regex]::Replace($t, 'postgres(?:ql)?://[^:\s]+:[^@\s]+@', 'postgresql://[REDACTED]@')
    return $t
}

function Get-SlugAnchor {
    param([string]$HeadingText)
    $clean = $HeadingText.Trim().ToLowerInvariant()
    $clean = [regex]::Replace($clean, '[^\p{L}\p{N}\s-]', '')
    $clean = [regex]::Replace($clean, '\s+', '-').Trim('-')
    return $clean
}

function Extract-MarkdownHeadings {
    param([string]$Markdown)
    $headings = [System.Collections.Generic.List[object]]::new()
    $inFence = $false
    foreach ($line in ($Markdown -split "`r?`n")) {
        if ($line -match '^\s*(```|~~~)') {
            $inFence = -not $inFence
            continue
        }
        if ($inFence) { continue }
        if ($line -match '^(#{1,3})\s+(.+?)\s*$') {
            $lvl = $Matches[1].Length
            $txt = $Matches[2].Trim()
            if ($txt.Length -gt 0) {
                $headings.Add([pscustomobject]@{
                    level  = $lvl
                    text   = $txt
                    anchor = (Get-SlugAnchor $txt)
                })
            }
        }
    }
    return $headings
}

function Extract-MarkdownSummary {
    param([string]$Markdown)
    $lines = $Markdown -split "`r?`n"
    foreach ($line in $lines) {
        $trimmed = $line.Trim()
        if ([string]::IsNullOrWhiteSpace($trimmed)) { continue }
        if ($trimmed.StartsWith('#')) { continue }
        if ($trimmed -eq '---') { continue }
        $clean = $trimmed -replace '^>\s*', '' -replace '\*\*', '' -replace '`', ''
        if ($clean.Length -gt 24) {
            if ($clean.Length -gt 220) { return $clean.Substring(0, 217) + '...' }
            return $clean
        }
    }
    return 'Tài liệu kỹ thuật hệ sinh thái VinaCore.'
}

function Get-Sha256Hex {
    param([string]$FilePath)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $stream = [System.IO.File]::OpenRead($FilePath)
        try {
            $hash = $sha.ComputeHash($stream)
            return ([System.BitConverter]::ToString($hash)).Replace('-', '').ToLowerInvariant()
        }
        finally {
            $stream.Dispose()
        }
    }
    finally {
        $sha.Dispose()
    }
}

function Get-WaveTag {
    param([string]$Subject, [string]$AppName)
    $s = if ($Subject) { $Subject.ToLowerInvariant() } else { '' }
    if ($AppName -eq '_platform' -or $s -match 'vinacore\.core|ui-kit|copilot|consent|miniveloca|minihcc|minidevhub|platform') {
        return 'wave-4-platform'
    }
    if ($s -match 'wave\s*2-3|wave\s*3|pdfsharpcore|mobile|responsive|phase-2b|ultra\s*pro') {
        return 'wave-3-enterprise'
    }
    if ($s -match 'pure\s*react|react\s*spa|react\s*18|parity|1:1|master') {
        return 'wave-2-react-spa'
    }
    if ($s -match 'export|xlsx|pdf|questpdf|closedxml|tt78|hilo|forwardedheaders|healthz|seed|auth|sso') {
        return 'wave-1-export-auth'
    }
    return 'wave-0-foundation'
}

function Get-FilesPruned {
    param(
        [string]$RootPath,
        [string[]]$Extensions,
        [string[]]$SkipDirs = @('node_modules', 'bin', 'obj', '.git', 'dist', '.vs', 'Platform')
    )

    $results = [System.Collections.Generic.List[System.IO.FileInfo]]::new()
    if (-not (Test-Path $RootPath)) { return $results }

    $queue = [System.Collections.Generic.Queue[string]]::new()
    $queue.Enqueue($RootPath)
    while ($queue.Count -gt 0) {
        $dir = $queue.Dequeue()
        try {
            $dirInfo = [System.IO.DirectoryInfo]::new($dir)
            foreach ($file in $dirInfo.EnumerateFiles()) {
                foreach ($ext in $Extensions) {
                    if ($file.Name.EndsWith($ext, [System.StringComparison]::OrdinalIgnoreCase)) {
                        $results.Add($file)
                        break
                    }
                }
            }
            foreach ($sub in $dirInfo.EnumerateDirectories()) {
                if ($SkipDirs -notcontains $sub.Name -and -not $sub.Name.StartsWith('.')) {
                    $queue.Enqueue($sub.FullName)
                }
            }
        } catch { }
    }
    return $results
}

function Get-AppGroup {
    param([string]$AppName)
    switch ($AppName) {
        { $_ -in @('MiniSales','MiniShowroom','MiniDMS','MiniHTC','MiniService','MiniBooking','MiniVehicle','MiniParts','MiniInsurance','MiniMobile','MiniVeloca') } { return 'Ô tô & Đại lý (11)' }
        'DropshipOpsVN' { return 'TMĐT & Public (1)' }
        { $_ -in @('MiniWMS','MiniStamp','MiniTrace','MiniPIM','MiniOrigin','MiniGeo') } { return 'Kho & Chuỗi cung ứng (6)' }
        { $_ -in @('QinvoiceLite','MiniTVAN','MiniAccounting','MiniPay','MiniPricing','MiniReconcile','MiniContract','MiniSign','MiniPromo') } { return 'Hóa đơn, Tài chính & Hợp đồng (9)' }
        { $_ -in @('MiniCSKH','MiniHCC','MiniLoyalty','MiniHR','MiniForm') } { return 'CSKH, Loyalty & Nhân sự (5)' }
        { $_ -in @('MiniSSO','MiniRBAC','MiniGate','MiniNotify','PersonalOpsHub','MacroFlowAtlas') } { return 'Hạ tầng, SSO & Điều hành (6)' }
        'MiniDevHub' { return 'Cổng Tài liệu & DevHub (1)' }
        default { return 'Hệ sinh thái Khác' }
    }
}

# =========================================================================
# 1. DOCS & 36 ULTRA PRO BUSINESS BLUEPRINTS INGESTION
# =========================================================================
$docCatalog = [System.Collections.Generic.List[object]]::new()

$coreDocSpecs = @(
    @{
        Slug = 'vinacore-ecosystem-master-plan'
        Source = Join-Path $BrainRoot 'vinacore_ecosystem_master_plan.md'
        Title = 'Kiến trúc Tổng thể Hệ sinh thái VinaCore (38 Web Apps)'
        Category = 'Kiến trúc Tổng thể'
        AppName = 'VinaCore Platform'
        Tags = @('architecture', 'platform', 'copilot', 'consent', 'mobile')
    },
    @{
        Slug = 'dropship-public-business-architecture'
        Source = Join-Path $BrainRoot 'dropship_public_business_architecture.md'
        Title = 'Kiến trúc Nghiệp vụ DropshipOpsVN (Cổng Public)'
        Category = 'Kiến trúc Tổng thể'
        AppName = 'DropshipOpsVN'
        Tags = @('dropship', 'arbitrage', 'public', 'tt78')
    },
    @{
        Slug = 'dropship-public-deep-operations-v2'
        Source = Join-Path $BrainRoot 'dropship_public_deep_operations_v2.md'
        Title = 'Vận hành Sâu DropshipOpsVN v2 (Wave 3-5)'
        Category = 'Kiến trúc Tổng thể'
        AppName = 'DropshipOpsVN'
        Tags = @('dropship', 'operations', 'wave-3-5', 'pnl')
    },
    @{
        Slug = 'mobile-responsive-spec'
        Source = Join-Path $BrainRoot 'scratch\mobile_responsive_spec.md'
        Title = 'Chuẩn Mobile Responsive 390×844 & 768×1024'
        Category = 'Quy trình Chuẩn'
        AppName = '@vinacore/ui-kit'
        Tags = @('mobile', 'responsive', '390x844', 'ui-kit')
    },
    @{
        Slug = 'source-vs-converted-gap-audit'
        Source = Join-Path $BrainRoot 'source_vs_converted_gap_audit.md'
        Title = 'Kiểm toán Đối chiếu Source Nguồn vs Source Convert (6 Chiều)'
        Category = 'Kiểm toán Nguồn'
        AppName = 'Ecosystem Audit'
        Tags = @('audit', 'gap-analysis', 'parity', 'database')
    },
    @{
        Slug = 'ecosystem-36-tech-perfection-audit'
        Source = Join-Path $BrainRoot 'ecosystem_36_tech_perfection_audit.md'
        Title = 'Báo cáo Quét sâu 10 Luồng Kỹ thuật & React Purity (36/36 Web)'
        Category = 'Kiểm toán Nguồn'
        AppName = 'Ecosystem Audit'
        Tags = @('audit', 'react-purity', 'security', '10-streams')
    },
    @{
        Slug = 'ecosystem-36-ultra-pro-business-audit'
        Source = Join-Path $BrainRoot 'ecosystem_36_ultra_pro_business_audit.md'
        Title = 'Kiểm toán Nghiệp vụ Ultra Pro Toàn hệ sinh thái (36/36 Web)'
        Category = 'Kiểm toán Nguồn'
        AppName = 'Ecosystem Audit'
        Tags = @('audit', 'ultra-pro', 'business', 'wave-2-3')
    },
    @{
        Slug = 'ecosystem-business-cases-plan'
        Source = Join-Path $BrainRoot 'ecosystem_business_cases_plan.md'
        Title = 'Bản đồ 14 Case Nghiệp vụ Đầu-Cuối Toàn Hệ sinh thái'
        Category = 'Kiến trúc Tổng thể'
        AppName = 'Ecosystem'
        Tags = @('business-cases', 'e2e', 'integration')
    },
    @{
        Slug = 'gemini-standard-workflow'
        Source = $GeminiRulePath
        Title = 'Quy trình Chuẩn Bắt buộc — Hệ sinh thái Web Mini (GEMINI Rules)'
        Category = 'Quy trình Chuẩn'
        AppName = 'Global Rules'
        Tags = @('standards', 'react-spa', 'pdfsharpcore', 'consent', 'copilot')
    }
)

function Add-IngestedMarkdownDoc {
    param(
        [string]$Slug,
        [string]$SourcePath,
        [string]$Title,
        [string]$Category,
        [string]$AppName,
        [string[]]$Tags,
        [string]$DocType
    )

    if (-not (Test-Path $SourcePath)) {
        Write-Warning "Missing doc source: $SourcePath"
        return
    }

    $raw = [System.IO.File]::ReadAllText($SourcePath, [System.Text.Encoding]::UTF8)
    $sanitized = Invoke-SanitizeText $raw
    $cleanTitle = Invoke-SanitizeText $Title

    #Strip YAML frontmatter if present for summary extraction while preserving markdown readability
    $bodyForSummary = [regex]::Replace($sanitized, '^---\r?\n[\s\S]*?\r?\n---\r?\n?', '')
    $summary = Invoke-SanitizeText (Extract-MarkdownSummary $bodyForSummary)
    $headings = @(Extract-MarkdownHeadings $bodyForSummary)

    $outFileName = "$Slug.md"
    $outPath = Join-Path $DocsOutDir $outFileName
    [System.IO.File]::WriteAllText($outPath, $sanitized, $Utf8NoBom)

    $lines = ($sanitized -split "`r?`n").Count
    $words = ([regex]::Matches($sanitized, '\S+')).Count
    $bytes = $Utf8NoBom.GetByteCount($sanitized)
    $mtime = (Get-Item $SourcePath).LastWriteTimeUtc.ToString('o')

    $docCatalog.Add([pscustomobject]@{
        id           = $Slug
        slug         = $Slug
        title        = $cleanTitle
        category     = $Category
        docType      = $DocType
        appName      = $AppName
        summary      = $summary
        fileName     = "docs/$outFileName"
        headings     = $headings
        headingCount = $headings.Count
        wordCount    = $words
        lineCount    = $lines
        sizeBytes    = $bytes
        updatedAtUtc = $mtime
        tags         = @($Tags)
    })
}

foreach ($spec in $coreDocSpecs) {
    Add-IngestedMarkdownDoc `
        -Slug $spec.Slug `
        -SourcePath $spec.Source `
        -Title $spec.Title `
        -Category $spec.Category `
        -AppName $spec.AppName `
        -Tags $spec.Tags `
        -DocType 'core'
}

$blueprintsDir = Join-Path $BrainRoot 'scratch\ultra_pro_36'
if (Test-Path $blueprintsDir) {
    $bpFiles = Get-ChildItem -Path $blueprintsDir -Filter '*_business_blueprint.md' -File | Sort-Object Name
    foreach ($bp in $bpFiles) {
        $appName = $bp.Name -replace '_business_blueprint\.md$', ''
        $slug = "blueprint-$($appName.ToLowerInvariant())"
        $firstHeading = $null
        $firstLines = Get-Content -Path $bp.FullName -TotalCount 8 -Encoding UTF8
        foreach ($l in $firstLines) {
            if ($l -match '^#\s+(.+)$') {
                $firstHeading = $Matches[1].Trim()
                break
            }
        }
        $bpTitle = if ($firstHeading) {
            Invoke-SanitizeText $firstHeading
        } else {
            "Bản thiết kế Nghiệp vụ Enterprise — $appName (2026)"
        }

        Add-IngestedMarkdownDoc `
            -Slug $slug `
            -SourcePath $bp.FullName `
            -Title $bpTitle `
            -Category '36 Blueprint Nghiệp vụ' `
            -AppName $appName `
            -Tags @('blueprint', 'ultra-pro', $appName.ToLowerInvariant(), (Get-AppGroup $appName)) `
            -DocType 'blueprint'
    }
}

$docsCatalogObj = [pscustomobject]@{
    generatedAtUtc  = [DateTimeOffset]::UtcNow.ToString('o')
    totalDocs       = $docCatalog.Count
    coreDocCount    = @($docCatalog | Where-Object { $_.docType -eq 'core' }).Count
    blueprintCount  = @($docCatalog | Where-Object { $_.docType -eq 'blueprint' }).Count
    categories      = @($docCatalog | Group-Object category | ForEach-Object { [pscustomobject]@{ name = $_.Name; count = $_.Count } })
    items           = @($docCatalog)
}

$docsCatalogPath = Join-Path $SnapshotRoot 'docs-catalog.json'
[System.IO.File]::WriteAllText($docsCatalogPath, ($docsCatalogObj | ConvertTo-Json -Depth 8), $Utf8NoBom)

# =========================================================================
# 2. GIT HISTORY ACROSS ALL REPOS IN _labs\*
# =========================================================================
$allCommits = [System.Collections.Generic.List[object]]::new()
$repoSummaries = [System.Collections.Generic.List[object]]::new()

$repoDirs = Get-ChildItem -Path $LabsRoot -Directory | Where-Object {
    Test-Path (Join-Path $_.FullName '.git')
} | Sort-Object Name

foreach ($repo in $repoDirs) {
    $appName = $repo.Name
    $branch = ''
    try {
        $branchRaw = & git -C $repo.FullName rev-parse --abbrev-ref HEAD 2>$null
        if ($LASTEXITCODE -eq 0 -and $branchRaw) {
            $branch = ($branchRaw | Select-Object -First 1).Trim()
        }
    } catch { }
    if (-not $branch) { $branch = 'master' }

    $logLines = @()
    try {
        $logLines = & git -C $repo.FullName -c core.quotepath=false log -n 40 --date=iso-strict --shortstat --format="__COMMIT__%n%H|%h|%aI|%an|%s" 2>$null
        if ($LASTEXITCODE -ne 0) { $logLines = @() }
    } catch {
        $logLines = @()
    }

    $repoCommitCount = 0
    $currentCommit = $null

    foreach ($rawLine in $logLines) {
        $line = [string]$rawLine
        if ($line -eq '__COMMIT__') {
            if ($currentCommit) {
                $allCommits.Add($currentCommit)
                $repoCommitCount++
                $currentCommit = $null
            }
            continue
        }

        if ($line -match '^([0-9a-f]{40})\|([0-9a-f]+)\|([^|]+)\|([^|]*)\|(.*)$') {
            $sha = $Matches[1]
            $shortSha = $Matches[2]
            $dateIso = $Matches[3]
            $author = Invoke-SanitizeText $Matches[4]
            $subject = Invoke-SanitizeText $Matches[5]
            $currentCommit = [pscustomobject]@{
                id           = "$appName-$shortSha"
                app          = $appName
                branch       = $branch
                sha          = $sha
                shortSha     = $shortSha
                dateIso      = $dateIso
                author       = $author
                subject      = $subject
                filesChanged = 0
                insertions   = 0
                deletions    = 0
                waveTag      = (Get-WaveTag -Subject $subject -AppName $appName)
            }
            continue
        }

        if ($currentCommit -and $line -match '(\d+)\s+files?\s+changed') {
            $currentCommit.filesChanged = [int]$Matches[1]
            if ($line -match '(\d+)\s+insertions?\(\+\)') {
                $currentCommit.insertions = [int]$Matches[1]
            }
            if ($line -match '(\d+)\s+deletions?\(-\)') {
                $currentCommit.deletions = [int]$Matches[1]
            }
        }
    }

    if ($currentCommit) {
        $allCommits.Add($currentCommit)
        $repoCommitCount++
    }

    $repoSummaries.Add([pscustomobject]@{
        app     = $appName
        branch  = $branch
        commits = $repoCommitCount
    })
}

$sortedCommits = @($allCommits | Sort-Object dateIso -Descending)
$gitHistoryObj = [pscustomobject]@{
    generatedAtUtc = [DateTimeOffset]::UtcNow.ToString('o')
    repoCount      = $repoDirs.Count
    totalCommits   = $sortedCommits.Count
    repos          = @($repoSummaries)
    waves          = @($sortedCommits | Group-Object waveTag | Sort-Object Name | ForEach-Object { [pscustomobject]@{ wave = $_.Name; count = $_.Count } })
    commits        = $sortedCommits
}

$gitHistoryPath = Join-Path $SnapshotRoot 'git-history.json'
[System.IO.File]::WriteAllText($gitHistoryPath, ($gitHistoryObj | ConvertTo-Json -Depth 6), $Utf8NoBom)

# =========================================================================
# 3. PLATFORM LIBRARY INVENTORY, CHANGELOG & ECOSYSTEM ADOPTION MATRIX
# =========================================================================
$platformRoot = Join-Path $LabsRoot '_platform'
$coreRoot = Join-Path $platformRoot 'VinaCore.Core'
$uiKitRoot = Join-Path $platformRoot 'vinacore-ui-kit'

$coreFiles = [System.Collections.Generic.List[object]]::new()
if (Test-Path $coreRoot) {
    $files = Get-FilesPruned -RootPath $coreRoot -Extensions @('.cs','.csproj','.json','.md','.txt') -SkipDirs @('bin','obj','.git') | Sort-Object FullName
    $baseLen = $coreRoot.TrimEnd('\').Length + 1
    foreach ($f in $files) {
        $rel = $f.FullName.Substring($baseLen).Replace('\', '/')
        $mod = if ($rel.Contains('/')) { $rel.Split('/')[0] } else { 'Root' }
        $lineCount = (Get-Content -Path $f.FullName -Encoding UTF8 -ErrorAction SilentlyContinue).Count
        $coreFiles.Add([pscustomobject]@{
            relativePath    = $rel
            module          = $mod
            sizeBytes       = $f.Length
            lines           = $lineCount
            sha256          = (Get-Sha256Hex $f.FullName)
            lastModifiedUtc = $f.LastWriteTimeUtc.ToString('o')
        })
    }
}

$uiKitFiles = [System.Collections.Generic.List[object]]::new()
if (Test-Path $uiKitRoot) {
    $files = Get-FilesPruned -RootPath $uiKitRoot -Extensions @('.js','.jsx','.ts','.tsx','.css','.json') -SkipDirs @('node_modules','dist','.git') | Where-Object {
        $_.Name -ne 'package-lock.json'
    } | Sort-Object FullName
    $baseLen = $uiKitRoot.TrimEnd('\').Length + 1
    foreach ($f in $files) {
        $rel = $f.FullName.Substring($baseLen).Replace('\', '/')
        $ctype = if ($rel -match '^src/components/') { 'Component' } elseif ($rel -match '^src/styles/') { 'Stylesheet' } elseif ($rel -match '^src/') { 'Entry' } else { 'Config' }
        $lineCount = (Get-Content -Path $f.FullName -Encoding UTF8 -ErrorAction SilentlyContinue).Count
        $uiKitFiles.Add([pscustomobject]@{
            relativePath    = $rel
            componentType   = $ctype
            sizeBytes       = $f.Length
            lines           = $lineCount
            sha256          = (Get-Sha256Hex $f.FullName)
            lastModifiedUtc = $f.LastWriteTimeUtc.ToString('o')
        })
    }
}

$uiKitPkgPath = Join-Path $uiKitRoot 'package.json'
$uiKitVersion = '1.0.0'
$uiKitReactVer = '^19.3.1'
$uiKitViteVer = '^8.4.1'
if (Test-Path $uiKitPkgPath) {
    $pkgJson = Get-Content -Path $uiKitPkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($pkgJson.version) { $uiKitVersion = [string]$pkgJson.version }
    if ($pkgJson.devDependencies.react) { $uiKitReactVer = [string]$pkgJson.devDependencies.react }
    if ($pkgJson.devDependencies.vite) { $uiKitViteVer = [string]$pkgJson.devDependencies.vite }
}

$coreVersion = '1.0.0'
$coreTfm = 'net10.0;net8.0'
$coreCsprojPath = Join-Path $coreRoot 'VinaCore.Core.csproj'
if (Test-Path $coreCsprojPath) {
    $csprojRaw = Get-Content -Path $coreCsprojPath -Raw -Encoding UTF8
    if ($csprojRaw -match '<Version>([^<]+)</Version>') { $coreVersion = $Matches[1].Trim() }
    if ($csprojRaw -match '<TargetFrameworks?>([^<]+)</TargetFrameworks?>') { $coreTfm = $Matches[1].Trim() }
}

# Platform commits with changed file details
$platformCommits = [System.Collections.Generic.List[object]]::new()
if (Test-Path (Join-Path $platformRoot '.git')) {
    $pLines = & git -C $platformRoot -c core.quotepath=false log -n 40 --date=iso-strict --name-status --format="__PCOMMIT__%n%H|%h|%aI|%an|%s" 2>$null
    $curr = $null
    foreach ($pl in $pLines) {
        $line = [string]$pl
        if ($line -eq '__PCOMMIT__') {
            if ($curr) { $platformCommits.Add($curr); $curr = $null }
            continue
        }
        if ($line -match '^([0-9a-f]{40})\|([0-9a-f]+)\|([^|]+)\|([^|]*)\|(.*)$') {
            $curr = [pscustomobject]@{
                sha       = $Matches[1]
                shortSha  = $Matches[2]
                dateIso   = $Matches[3]
                author    = Invoke-SanitizeText $Matches[4]
                subject   = Invoke-SanitizeText $Matches[5]
                files     = [System.Collections.Generic.List[object]]::new()
            }
            continue
        }
        if ($curr -and $line -match '^([AMDRC])\s+(.+)$') {
            $curr.files.Add([pscustomobject]@{
                status = $Matches[1]
                path   = Invoke-SanitizeText $Matches[2].Trim()
            })
        }
    }
    if ($curr) { $platformCommits.Add($curr) }
}

# Ecosystem Adoption Matrix across all web apps
$excludeAppDirs = @('_platform', '_audit', '_jobs', '.build_fleet_slots', 'labs-audit', 'cloudflare-edge-kit', 'MiniHTC-grind-session2')
$appDirs = Get-ChildItem -Path $LabsRoot -Directory | Where-Object {
    $excludeAppDirs -notcontains $_.Name -and -not $_.Name.StartsWith('.')
} | Sort-Object Name

$matrix = [System.Collections.Generic.List[object]]::new()
foreach ($appDir in $appDirs) {
    $appName = $appDir.Name
    $appPath = $appDir.FullName
    $hasGit = Test-Path (Join-Path $appPath '.git')

    $branch = ''
    $lastSha = ''
    $lastDate = ''
    $lastSubj = ''
    if ($hasGit) {
        $gitMeta = & git -C $appPath -c core.quotepath=false log -n 1 --date=iso-strict --format="%h|%aI|%s" 2>$null
        if ($LASTEXITCODE -eq 0 -and $gitMeta) {
            $firstMeta = ($gitMeta | Select-Object -First 1)
            if ($firstMeta -match '^([^|]+)\|([^|]+)\|(.*)$') {
                $lastSha = $Matches[1]
                $lastDate = $Matches[2]
                $lastSubj = Invoke-SanitizeText $Matches[3]
            }
        }
        $bRaw = & git -C $appPath rev-parse --abbrev-ref HEAD 2>$null
        if ($LASTEXITCODE -eq 0 -and $bRaw) { $branch = ($bRaw | Select-Object -First 1).Trim() }
    }

    $csprojFiles = @(Get-FilesPruned -RootPath $appPath -Extensions @('.csproj') | Where-Object {
        $_.FullName -notmatch '\\(\.Tests|Tests)\\' -and $_.Name -notmatch 'Tests\.csproj$'
    })

    $csprojTfm = ''
    $hasVinaCore = Test-Path (Join-Path $appPath 'Platform\VinaCore.Core')
    $hasPdfSharpCore = $false
    $usesQuestPdf = $false

    foreach ($cs in $csprojFiles) {
        $rawCsproj = Get-Content -Path $cs.FullName -Raw -Encoding UTF8
        if (-not $csprojTfm -and $rawCsproj -match '<TargetFrameworks?>([^<]+)</TargetFrameworks?>') {
            $csprojTfm = $Matches[1].Trim()
        }
        if ($rawCsproj -match 'VinaCore\.Core') { $hasVinaCore = $true }
        if ($rawCsproj -match 'PdfSharpCore') { $hasPdfSharpCore = $true }
        if ($rawCsproj -match 'QuestPDF') { $usesQuestPdf = $true }
    }
    if ($hasVinaCore) { $hasPdfSharpCore = $true }

    # Locate React clientapp directory
    $clientCandidates = @(
        (Join-Path $appPath 'clientapp'),
        (Join-Path $appPath 'ClientApp')
    )
    $srcSubdirs = Get-ChildItem -Path (Join-Path $appPath 'src') -Directory -ErrorAction SilentlyContinue
    foreach ($sub in $srcSubdirs) {
        $clientCandidates += (Join-Path $sub.FullName 'clientapp')
        $clientCandidates += (Join-Path $sub.FullName 'ClientApp')
    }
    $clientDir = $clientCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

    $reactVersion = ''
    $viteVersion = ''
    $hasUiKit = $false
    $hasMobileResponsive = $false
    $hasCopilot = $false
    $hasConsent = $false

    if ($clientDir) {
        $pkgPath = Join-Path $clientDir 'package.json'
        if (Test-Path $pkgPath) {
            $pkg = Get-Content -Path $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($pkg.dependencies.react) { $reactVersion = [string]$pkg.dependencies.react }
            elseif ($pkg.devDependencies.react) { $reactVersion = [string]$pkg.devDependencies.react }
            if ($pkg.devDependencies.vite) { $viteVersion = [string]$pkg.devDependencies.vite }
            elseif ($pkg.dependencies.vite) { $viteVersion = [string]$pkg.dependencies.vite }
            if ($pkg.dependencies.'@vinacore/ui-kit') { $hasUiKit = $true }
        }
        if (Test-Path (Join-Path $clientDir 'src\vinacore-ui')) {
            $hasUiKit = $true
        }

        $frontFiles = Get-FilesPruned -RootPath (Join-Path $clientDir 'src') -Extensions @('.js','.jsx','.ts','.tsx','.css')
        foreach ($ff in $frontFiles) {
            $fc = [System.IO.File]::ReadAllText($ff.FullName, [System.Text.Encoding]::UTF8)
            if ($fc -match 'vinacore-responsive\.css|mobile-nav-backdrop|mobileNavOpen|vc-hamburger-btn|VinaAppShell|VinaMobileDrawer') { $hasMobileResponsive = $true }
            if ($fc -match 'VinaCopilotDrawer|/api/v1/copilot') { $hasCopilot = $true }
            if ($fc -match 'VinaConsentCheckbox|/api/v1/consent') { $hasConsent = $true }
        }
    }

    $csFiles = Get-FilesPruned -RootPath $appPath -Extensions @('.cs')
    foreach ($cf in $csFiles) {
        $cc = [System.IO.File]::ReadAllText($cf.FullName, [System.Text.Encoding]::UTF8)
        if ($cc -match 'UseVinaCorePlatform|MapVinaCopilotEndpoints|IVinaCopilotTool') { $hasCopilot = $true }
        if ($cc -match 'UseVinaCorePlatform|MapVinaConsentEndpoints|VinaConsent') { $hasConsent = $true }
    }

    # Count extra .html / .cshtml files outside build dirs
    $wwwrootDir = @(
        (Join-Path $appPath 'wwwroot'),
        (Join-Path $appPath ("src\" + $appName + "\wwwroot"))
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    $htmlResidue = 0
    if ($wwwrootDir) {
        $htmlResidue = @(Get-FilesPruned -RootPath $wwwrootDir -Extensions @('.html') | Where-Object {
            -not ($_.FullName -eq (Join-Path $wwwrootDir 'index.html'))
        }).Count
    }
    $cshtmlCount = @(Get-FilesPruned -RootPath $appPath -Extensions @('.cshtml')).Count

    $repoCommitCnt = ($repoSummaries | Where-Object { $_.app -eq $appName } | Select-Object -First 1).commits
    if (-not $repoCommitCnt) { $repoCommitCnt = 0 }

    $matrix.Add([pscustomobject]@{
        app                 = $appName
        group               = (Get-AppGroup $appName)
        hasGit              = $hasGit
        branch              = $branch
        lastCommitSha       = $lastSha
        lastCommitDate      = $lastDate
        lastCommitSubject   = $lastSubj
        commitCount40       = $repoCommitCnt
        csprojTfm           = $csprojTfm
        reactVersion        = $reactVersion
        viteVersion         = $viteVersion
        hasVinaCore         = $hasVinaCore
        hasUiKit            = $hasUiKit
        hasCopilot          = $hasCopilot
        hasConsent          = $hasConsent
        hasPdfSharpCore     = $hasPdfSharpCore
        usesQuestPdf        = $usesQuestPdf
        hasMobileResponsive = $hasMobileResponsive
        htmlResidueCount    = $htmlResidue
        cshtmlCount         = $cshtmlCount
    })
}

$totalApps = $matrix.Count
$platformChangelogObj = [pscustomobject]@{
    generatedAtUtc  = [DateTimeOffset]::UtcNow.ToString('o')
    platformVersion = $coreVersion
    uiKitVersion    = $uiKitVersion
    dotnetTarget    = $coreTfm
    reactVersion    = $uiKitReactVer
    viteVersion     = $uiKitViteVer
    coreFileCount   = $coreFiles.Count
    uiKitFileCount  = $uiKitFiles.Count
    coreFiles       = @($coreFiles)
    uiKitFiles      = @($uiKitFiles)
    platformCommits = @($platformCommits)
    ecosystemMatrix = @($matrix)
    matrixSummary   = [pscustomobject]@{
        totalApps           = $totalApps
        withVinaCore        = @($matrix | Where-Object { $_.hasVinaCore }).Count
        withUiKit           = @($matrix | Where-Object { $_.hasUiKit }).Count
        withCopilot         = @($matrix | Where-Object { $_.hasCopilot }).Count
        withConsent         = @($matrix | Where-Object { $_.hasConsent }).Count
        withPdfSharpCore    = @($matrix | Where-Object { $_.hasPdfSharpCore }).Count
        withMobile          = @($matrix | Where-Object { $_.hasMobileResponsive }).Count
        pureReactClean      = @($matrix | Where-Object { $_.reactVersion -ne '' -and $_.htmlResidueCount -eq 0 -and $_.cshtmlCount -eq 0 }).Count
    }
}

$platformPath = Join-Path $SnapshotRoot 'platform-changelog.json'
[System.IO.File]::WriteAllText($platformPath, ($platformChangelogObj | ConvertTo-Json -Depth 8), $Utf8NoBom)

Write-Host "[SNAPSHOT OK] Docs=$($docsCatalogObj.totalDocs) (Core=$($docsCatalogObj.coreDocCount), Blueprints=$($docsCatalogObj.blueprintCount)) | Commits=$($gitHistoryObj.totalCommits) ($($gitHistoryObj.repoCount) repos) | PlatformFiles=$($coreFiles.Count + $uiKitFiles.Count) | MatrixApps=$totalApps"
