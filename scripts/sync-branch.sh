#!/bin/bash

# Branch Sync Script
# Automatically syncs aj/client branch with main to prevent conflicts

set -e

echo "🔄 Syncing aj/client branch with main..."

# Check if we're on the correct branch
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [ "$CURRENT_BRANCH" != "aj/client" ]; then
    echo "⚠️  You're not on aj/client branch. Switching to aj/client..."
    git checkout aj/client
fi

# Fetch latest from all remotes
echo "📥 Fetching latest changes from origin..."
git fetch origin

# Get current branch status
echo "📊 Checking branch status..."
git status

# Rebase on latest main
echo "🔄 Rebasing on latest main..."
if git rebase origin/main; then
    echo "✅ Rebase successful!"
    echo ""
    echo "📝 Summary:"
    echo "  - Branch is now up to date with main"
    echo "  - Ready for new commits"
    echo ""
    echo "💡 Next steps:"
    echo "  1. Make your changes"
    echo "  2. git add ."
    echo "  3. git commit -m 'your message'"
    echo "  4. git push --force-with-lease origin aj/client"
else
    echo "❌ Conflicts detected during rebase!"
    echo ""
    echo "🔧 To resolve:"
    echo "  1. Fix conflicts in the files shown above"
    echo "  2. git add <resolved-files>"
    echo "  3. git rebase --continue"
    echo ""
    echo "  Or to abort: git rebase --abort"
    exit 1
fi
