# Conflict Prevention Workflow

This document outlines the workflow to prevent merge conflicts when working on the `aj/client` branch.

## Quick Start - Daily Workflow

### Before Starting Work
```bash
# 1. Fetch latest changes from all branches
git fetch origin

# 2. Update main branch reference
git checkout main
git pull origin main

# 3. Switch to your working branch
git checkout aj/client

# 4. Rebase on latest main (keeps history clean)
git rebase origin/main

# 5. If conflicts occur during rebase:
#    - Resolve conflicts in affected files
#    - git add <resolved-files>
#    - git rebase --continue
```

### During Development
```bash
# Make your changes
# ... edit files ...

# Commit frequently with clear messages
git add .
git commit -m "feat: your feature description"

# Push to your branch
git push origin aj/client
```

### Before Creating PR or Merging to Main
```bash
# 1. Ensure you're on aj/client
git checkout aj/client

# 2. Rebase on latest main (prevents conflicts)
git fetch origin
git rebase origin/main

# 3. If conflicts occur, resolve them:
git add <resolved-files>
git rebase --continue

# 4. Force push (safe on your feature branch)
git push --force-with-lease origin aj/client

# 5. Test the build
cd apps/web-customer
npm run build
```

## Conflict Resolution Strategy

### When Conflicts Occur During Rebase

1. **Identify conflicted files:**
   ```bash
   git status
   ```

2. **Open conflicted files and look for conflict markers:**
   ```
   <<<<<<< HEAD
   Your changes
   =======
   Changes from main
   >>>>>>> origin/main
   ```

3. **Resolve conflicts:**
   - Choose the correct version or merge both changes
   - Remove conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`)
   - Ensure code is correct and builds successfully

4. **Stage resolved files:**
   ```bash
   git add <resolved-file>
   ```

5. **Continue rebase:**
   ```bash
   git rebase --continue
   ```

6. **If you need to abort:**
   ```bash
   git rebase --abort
   ```

## Best Practices to Avoid Conflicts

### 1. Keep Branch Updated
- **Regularly rebase:** Rebase `aj/client` on `main` at least once per day
- **Before major work:** Always rebase before starting significant changes
- **After main updates:** Rebase immediately after main is updated

### 2. Small, Focused Commits
- Make small, logical commits
- Commit frequently (every few hours of work)
- Use clear, descriptive commit messages

### 3. Communication
- Coordinate with team on shared files
- Inform team before making large changes to common components
- Review what's changed in main before rebasing

### 4. File-Specific Strategies

**For files that change frequently:**
- `header.tsx` - Coordinate header changes
- `auth-provider.tsx` - Be careful with auth logic changes
- `package.json` - Merge dependency updates carefully

**For your branch-specific files:**
- Changes in `aj/client` specific files won't conflict
- New files won't conflict

## Automated Conflict Check

### Check for Potential Conflicts Before Rebase
```bash
# See what files differ between your branch and main
git diff --name-only origin/main...HEAD

# Preview conflicts without actually rebasing
git merge-tree $(git merge-base HEAD origin/main) HEAD origin/main | grep -A 5 "CONFLICT"
```

### Clean Up After Merge
```bash
# After successfully merging to main, cleanup
git checkout main
git pull origin main
git branch -d aj/client  # Delete local branch if merged
git push origin --delete aj/client  # Delete remote branch if merged
```

## Emergency: Completely Reset Branch

**Only use if branch is severely out of sync and conflicts are too complex:**

```bash
# WARNING: This will discard local changes. Backup first!

# 1. Save your work
git stash

# 2. Reset to latest main
git fetch origin
git reset --hard origin/main

# 3. Restore your changes (carefully review for conflicts)
git stash pop

# 4. Re-apply changes as new commits
git add .
git commit -m "feat: restored changes from previous work"
```

## Current Branch Status

**Branch:** `aj/client`  
**Base:** `origin/main`  
**Last Sync:** $(date)  
**Strategy:** Rebase (keeps history linear)

## Commands Reference

```bash
# Update branch with latest main
git fetch origin && git rebase origin/main

# Push with rebase (force push)
git push --force-with-lease origin aj/client

# Check if branch is up to date
git log origin/main..HEAD  # Should show only your commits

# Check for conflicts before rebase
git merge-tree $(git merge-base HEAD origin/main) HEAD origin/main

# View recent commits
git log --oneline --graph -10
```

---

**Last Updated:** $(date)  
**Maintained By:** Development Team
