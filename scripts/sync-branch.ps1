# Branch Sync Script for PowerShell
# Automatically syncs aj/client branch with main to prevent conflicts

Write-Host "🔄 Syncing aj/client branch with main..." -ForegroundColor Cyan

# Check if we're on the correct branch
$currentBranch = git rev-parse --abbrev-ref HEAD
if ($currentBranch -ne "aj/client") {
    Write-Host "⚠️  You're not on aj/client branch. Switching to aj/client..." -ForegroundColor Yellow
    git checkout aj/client
}

# Fetch latest from all remotes
Write-Host "📥 Fetching latest changes from origin..." -ForegroundColor Cyan
git fetch origin

# Get current branch status
Write-Host "📊 Checking branch status..." -ForegroundColor Cyan
git status --short

# Rebase on latest main
Write-Host "🔄 Rebasing on latest main..." -ForegroundColor Cyan
try {
    git rebase origin/main
    Write-Host "✅ Rebase successful!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Summary:" -ForegroundColor Cyan
    Write-Host "  - Branch is now up to date with main"
    Write-Host "  - Ready for new commits"
    Write-Host ""
    Write-Host "💡 Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Make your changes"
    Write-Host "  2. git add ."
    Write-Host "  3. git commit -m 'your message'"
    Write-Host "  4. git push --force-with-lease origin aj/client"
} catch {
    Write-Host "❌ Conflicts detected during rebase!" -ForegroundColor Red
    Write-Host ""
    Write-Host "🔧 To resolve:" -ForegroundColor Yellow
    Write-Host "  1. Fix conflicts in the files shown above"
    Write-Host "  2. git add <resolved-files>"
    Write-Host "  3. git rebase --continue"
    Write-Host ""
    Write-Host "  Or to abort: git rebase --abort" -ForegroundColor Yellow
    exit 1
}
