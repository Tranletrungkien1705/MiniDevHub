[CmdletBinding()]
param(
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$LabsRoot = Split-Path -Parent $PSScriptRoot
$PlatformSync = Join-Path $LabsRoot '_platform\sync-platform.ps1'

if (-not (Test-Path $PlatformSync)) {
    throw "Platform sync script not found at: $PlatformSync"
}

& $PlatformSync -TargetPath $PSScriptRoot -DryRun:$DryRun
