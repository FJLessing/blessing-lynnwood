<#
.SYNOPSIS
    Build the production bundle and deploy it to the staging server via scp.

.DESCRIPTION
    Runs `bun run build` (production configuration, per angular.json's
    defaultConfiguration) and copies everything from
    dist/blessing-lynnwood/browser to the staging mirror at
    https://blessing.fjlessing.co.za. Requires an SSH key already trusted by
    the target host, ideally via a "media-server" Host entry in your SSH
    config (~/.ssh/config) so no extra flags are needed.

.PARAMETER RemoteHost
    SSH host (or user@host) to deploy to. Defaults to "media-server".

.PARAMETER RemotePath
    Absolute path on the remote host to deploy into.

.PARAMETER SkipBuild
    Skip `bun run build` and deploy whatever is already in dist/.

.EXAMPLE
    ./deploy-staging.ps1

.EXAMPLE
    ./deploy-staging.ps1 -SkipBuild
#>
[CmdletBinding()]
param(
    [string]$RemoteHost = 'media-server',
    [string]$RemotePath = '/var/www/blessing.fjlessing.co.za/public',
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$distDir = Join-Path $repoRoot 'dist/blessing-lynnwood/browser'

Push-Location $repoRoot
try {
    if (-not $SkipBuild) {
        Write-Host "Building production bundle..." -ForegroundColor Cyan
        bun run build
        if ($LASTEXITCODE -ne 0) {
            throw "Build failed with exit code $LASTEXITCODE"
        }
    }

    if (-not (Test-Path -LiteralPath $distDir)) {
        throw "Build output not found at '$distDir'. Run without -SkipBuild first."
    }

    # Enumerate top-level items ourselves (with -Force so .htaccess is
    # included) and pass explicit paths to scp, rather than relying on scp to
    # glob a wildcard — Windows doesn't expand '*' for external commands.
    $items = Get-ChildItem -LiteralPath $distDir -Force
    if ($items.Count -eq 0) {
        throw "'$distDir' is empty, nothing to deploy."
    }

    $destination = "${RemoteHost}:${RemotePath}"

    # assets/, ical/, and submission/ can be left over from an earlier deploy
    # under different ownership/permissions. That blocks real writes into them
    # (not just an attribute-setting quirk — scp reports "dest open
    # .../ical/index.php: Permission denied", a plain file-write rejection),
    # even though the parent directory ($RemotePath) is clearly writable, since
    # new top-level files upload fine. -O (legacy SCP/RCP protocol) alone can't
    # fix that.
    #
    # Removing a directory *entry* only needs write+execute on its parent, not
    # on the directory's own contents — POSIX checks unlink permission against
    # the containing directory. We already have that (proven above), so we can
    # blow away just these three stale directories and let scp recreate them
    # fresh, owned by the deploy user, which fixes this for good.
    $staleDirs = @('assets', 'ical', 'submission') | ForEach-Object { "$RemotePath/$_" }
    Write-Host "Removing stale remote directories: $($staleDirs -join ', ')" -ForegroundColor Yellow
    $quotedStaleDirs = ($staleDirs | ForEach-Object { "'$_'" }) -join ' '
    & ssh $RemoteHost "rm -rf $quotedStaleDirs"
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to remove stale remote directories (ssh exit code $LASTEXITCODE)"
    }

    Write-Host "Deploying $($items.Count) item(s) to $destination ..." -ForegroundColor Cyan

    # -O forces the legacy SCP/RCP protocol. OpenSSH 9.0+ defaults scp to the
    # SFTP protocol, which stat's/setstat's every remote directory it writes
    # into (permissions, mtime) — harmless here now that the stale directories
    # are gone and scp creates fresh ones it owns, but kept as a defensive
    # belt-and-braces measure.
    & scp -O -r $items.FullName $destination
    if ($LASTEXITCODE -ne 0) {
        throw "scp failed with exit code $LASTEXITCODE"
    }

    # Staging serves the same pages as production and would otherwise be indexed
    # as a duplicate site. Overwrite the deployed .htaccess with a copy that adds
    # an X-Robots-Tag noindex header.
    #
    # A header rather than "Disallow: /" in robots.txt, because a disallowed page
    # is never crawled and so the noindex is never read. "always" so the header
    # is present on error responses too — including the 404s that ErrorDocument
    # now returns correctly.
    #
    # This lives here rather than in public/.htaccess so the noindex can never
    # reach production.
    Write-Host "Applying staging noindex header..." -ForegroundColor Cyan

    $sourceHtaccess = Join-Path $distDir '.htaccess'
    if (-not (Test-Path -LiteralPath $sourceHtaccess)) {
        throw "'.htaccess' not found in '$distDir'. Expected it to be copied from public/."
    }

    $stagingHtaccess = Join-Path ([System.IO.Path]::GetTempPath()) 'blessing-staging.htaccess'
    $noindexBlock = @'

# --- Injected by deploy-staging.ps1. Staging only; never deploy to production. ---
<IfModule mod_headers.c>
  Header always set X-Robots-Tag "noindex, nofollow"
</IfModule>
'@

    try {
        $content = Get-Content -LiteralPath $sourceHtaccess -Raw
        Set-Content -LiteralPath $stagingHtaccess -Value ($content + $noindexBlock) -NoNewline
        & scp -O $stagingHtaccess "${RemoteHost}:${RemotePath}/.htaccess"
        if ($LASTEXITCODE -ne 0) {
            throw "scp of the staging .htaccess failed with exit code $LASTEXITCODE"
        }
    }
    finally {
        Remove-Item -LiteralPath $stagingHtaccess -ErrorAction SilentlyContinue
    }

    Write-Host "Deployed to https://blessing.fjlessing.co.za (noindex)" -ForegroundColor Green
    Write-Host "Verify: curl -sSI https://blessing.fjlessing.co.za/ | Select-String X-Robots-Tag" -ForegroundColor DarkGray
}
finally {
    Pop-Location
}
