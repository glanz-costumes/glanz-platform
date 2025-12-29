# Git Workflow Guide

Complete guide for Git workflow and branching strategy for the Glanz Platform team.

---

## 📋 Overview

We use **GitHub Flow** with a `develop` branch for integration. This workflow is optimized for a small team (3 members) and provides:

- Clear separation between production and development
- Easy feature development and testing
- Safe production deployments
- Collaborative code reviews

---

## 🌳 Branch Structure

### Main Branches

#### `main` Branch
- **Purpose:** Production-ready code
- **Protection:** Always protected, requires PR review
- **Deployment:** Deploys to production
- **Status:** Always stable and deployable

#### `develop` Branch
- **Purpose:** Integration branch for development
- **Protection:** Protected, requires PR review
- **Deployment:** Deploys to staging (if applicable)
- **Status:** Stable development state

### Supporting Branches

#### Feature Branches: `feature/*`
- **Purpose:** New features and enhancements
- **Source:** Created from `develop`
- **Merge Target:** `develop`
- **Naming:** `feature/<scope>/<description>`
- **Lifecycle:** Temporary, deleted after merge

**Examples:**
```bash
feature/auth/add-google-signin
feature/admin/improve-login-page
feature/checkout/add-payment-methods
```

#### Bug Fix Branches: `fix/*`
- **Purpose:** Bug fixes for development issues
- **Source:** Created from `develop`
- **Merge Target:** `develop`
- **Naming:** `fix/<scope>/<description>`
- **Lifecycle:** Temporary, deleted after merge

**Examples:**
```bash
fix/checkout/payment-timeout-error
fix/auth/session-expiry-bug
fix/ui/button-hover-state
```

#### Hotfix Branches: `hotfix/*`
- **Purpose:** Critical production fixes
- **Source:** Created from `main`
- **Merge Target:** `main` AND `develop`
- **Naming:** `hotfix/<scope>/<description>`
- **Lifecycle:** Temporary, deleted after merge

**Examples:**
```bash
hotfix/auth/security-vulnerability
hotfix/payment/gateway-connection-failure
```

#### Chore Branches: `chore/*`
- **Purpose:** Maintenance tasks, dependencies, config
- **Source:** Created from `develop`
- **Merge Target:** `develop`
- **Naming:** `chore/<scope>/<description>`

**Examples:**
```bash
chore/deps/update-react-version
chore/config/update-eslint-rules
chore/ci/improve-build-pipeline
```

#### Documentation Branches: `docs/*`
- **Purpose:** Documentation updates
- **Source:** Created from `develop`
- **Merge Target:** `develop`
- **Naming:** `docs/<scope>/<description>`

**Examples:**
```bash
docs/readme/update-setup-instructions
docs/api/add-authentication-endpoints
```

#### Refactor Branches: `refactor/*`
- **Purpose:** Code refactoring without feature changes
- **Source:** Created from `develop`
- **Merge Target:** `develop`
- **Naming:** `refactor/<scope>/<description>`

**Examples:**
```bash
refactor/ui/component-structure
refactor/api/extract-service-layer
```

---

## 📝 Branch Naming Convention

### Format

```
<type>/<scope>/<short-description>
```

### Rules

1. **Use kebab-case** (lowercase with hyphens)
2. **Be descriptive** but concise
3. **Include scope** when relevant
4. **Start with type** prefix

### Type Prefixes

| Type | Prefix | Example |
|------|--------|---------|
| Feature | `feature/` | `feature/auth/add-oauth` |
| Bug Fix | `fix/` | `fix/checkout/payment-error` |
| Hotfix | `hotfix/` | `hotfix/auth/security-fix` |
| Chore | `chore/` | `chore/deps/update-packages` |
| Docs | `docs/` | `docs/api/add-examples` |
| Refactor | `refactor/` | `refactor/ui/components` |
| Test | `test/` | `test/auth/add-unit-tests` |
| Style | `style/` | `style/ui/format-code` |

### Scope Examples

- `auth` - Authentication related
- `admin` - Admin panel
- `checkout` - Checkout process
- `payment` - Payment processing
- `ui` - UI components
- `api` - API endpoints
- `deps` - Dependencies

---

## ✍️ Commit Message Standards

We follow [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

### Components

#### Type (Required)

- **`feat:`** - New feature
- **`fix:`** - Bug fix
- **`docs:`** - Documentation changes
- **`style:`** - Formatting, missing semicolons, etc.
- **`refactor:`** - Code refactoring
- **`test:`** - Adding or updating tests
- **`chore:`** - Build process, dependencies, tooling
- **`perf:`** - Performance improvements
- **`ci:`** - CI/CD changes

#### Scope (Optional)

The scope should be the area of the codebase affected:
- `auth`, `admin`, `checkout`, `payment`, `ui`, `api`, etc.

#### Subject (Required)

- Use imperative mood: "add" not "added" or "adds"
- First letter lowercase
- No period at the end
- Maximum 72 characters

### Examples

#### Simple Commit

```bash
feat(auth): add Google OAuth sign-in
fix(checkout): resolve payment timeout error
docs(readme): update setup instructions
```

#### Commit with Body

```bash
feat(orders): add order tracking feature

Implement real-time order tracking with status updates
and email notifications for status changes.

- Add tracking API endpoints
- Create tracking UI components
- Integrate email notifications
- Add unit tests
```

#### Commit with Breaking Change

```bash
feat(api): restructure authentication endpoints

BREAKING CHANGE: auth/login endpoint now requires email in body
instead of query parameters. Update client code accordingly.
```

#### Commit with Issue Reference

```bash
fix(vendors): display inactive vendor status correctly

Fixes #123
Closes #456
```

---

## 🔄 Complete Workflow Examples

### Example 1: New Feature Development

```bash
# 1. Update local repository
git checkout develop
git pull origin develop

# 2. Create feature branch
git checkout -b feature/auth/add-google-signin

# 3. Make changes
# ... edit files ...

# 4. Stage and commit
git add .
git commit -m "feat(auth): add Google OAuth sign-in button"

# 5. Push branch
git push -u origin feature/auth/add-google-signin

# 6. Create PR on GitHub (feature/auth/add-google-signin → develop)

# 7. After PR approval and merge, clean up
git checkout develop
git pull origin develop
git branch -d feature/auth/add-google-signin
```

### Example 2: Bug Fix

```bash
# 1. Update local repository
git checkout develop
git pull origin develop

# 2. Create fix branch
git checkout -b fix/checkout/payment-timeout

# 3. Fix the bug
# ... edit files ...

# 4. Commit fix
git add .
git commit -m "fix(checkout): resolve payment gateway timeout

Increase timeout duration and add retry logic for failed
payment requests."

# 5. Push and create PR
git push -u origin fix/checkout/payment-timeout
```

### Example 3: Hotfix for Production

```bash
# 1. Create hotfix from main
git checkout main
git pull origin main
git checkout -b hotfix/auth/security-vulnerability

# 2. Fix the issue
# ... edit files ...

# 3. Commit fix
git add .
git commit -m "hotfix(auth): fix security vulnerability in session handling"

# 4. Push and create PR to main
git push -u origin hotfix/auth/security-vulnerability

# 5. After merging to main, merge to develop
git checkout develop
git pull origin develop
git merge main
git push origin develop

# 6. Clean up
git checkout main
git pull origin main
git branch -d hotfix/auth/security-vulnerability
```

### Example 4: Updating Feature Branch

```bash
# 1. Update develop
git checkout develop
git pull origin develop

# 2. Rebase feature branch on latest develop
git checkout feature/your-feature-name
git rebase develop

# 3. Resolve conflicts if any, then continue
git add .
git rebase --continue

# 4. Force push (safe because it's your feature branch)
git push --force-with-lease origin feature/your-feature-name
```

---

## 🚀 Daily Workflow Checklist

### Starting Your Day

```bash
# 1. Update develop branch
git checkout develop
git pull origin develop

# 2. Switch to your feature branch (or create new one)
git checkout feature/your-feature-name
# or
git checkout -b feature/new-feature-name

# 3. Rebase on latest develop (if branch exists)
git rebase develop
```

### During Development

```bash
# Make small, logical commits
git add .
git commit -m "feat: specific change description"

# Push regularly
git push origin feature/your-feature-name
```

### Before Creating PR

```bash
# 1. Ensure you're on feature branch
git checkout feature/your-feature-name

# 2. Update with latest develop
git fetch origin
git rebase origin/develop

# 3. Run checks
npm run lint
npm run build
npm test  # if applicable

# 4. Push updated branch
git push --force-with-lease origin feature/your-feature-name
```

### After PR is Merged

```bash
# 1. Switch to develop
git checkout develop

# 2. Pull latest changes
git pull origin develop

# 3. Delete local feature branch
git branch -d feature/your-feature-name

# 4. Delete remote branch (if not auto-deleted)
git push origin --delete feature/your-feature-name
```

---

## 🛡️ Branch Protection Rules

### For `main` Branch

- ✅ Require pull request reviews (minimum 1 approval)
- ✅ Require status checks to pass (build, lint, test)
- ✅ Require branches to be up to date before merging
- ✅ Do not allow force pushes
- ✅ Do not allow deletions
- ✅ Require linear history (optional but recommended)

### For `develop` Branch

- ✅ Require pull request reviews (minimum 1 approval)
- ✅ Require status checks to pass (build, lint)
- ✅ Require branches to be up to date before merging
- ✅ Do not allow force pushes
- ✅ Do not allow deletions

---

## 📋 Pull Request Guidelines

### PR Title Format

```
<type>(<scope>): <description>
```

**Examples:**
- `feat(auth): improve login page UI`
- `fix(checkout): resolve payment timeout error`
- `docs(readme): update setup instructions`

### PR Description Template

Use the PR template (see `.github/pull_request_template.md`):

1. **Description** - What and why
2. **Type** - Feature/Fix/Docs/etc.
3. **Changes Made** - List of changes
4. **Testing** - How you tested
5. **Screenshots** - If UI changes
6. **Related Issues** - Link to issues

### PR Review Process

1. **Self-Review**
   - Review your own code first
   - Check for typos and errors
   - Ensure tests pass

2. **Request Review**
   - Request review from at least one team member
   - Assign appropriate reviewers

3. **Address Feedback**
   - Make requested changes
   - Push updates to same branch
   - Respond to comments

4. **Approval & Merge**
   - Wait for approval
   - Ensure CI checks pass
   - Merge using "Squash and merge"

---

## 💡 Best Practices

### ✅ Do

- Create feature branches from `develop`
- Write clear, descriptive commit messages
- Make small, focused commits
- Write descriptive PR titles and descriptions
- Request code reviews before merging
- Keep branches up to date with rebase or merge
- Delete branches after merging
- Test thoroughly before submitting
- Use conventional commit format
- Include meaningful commit messages

### ❌ Don't

- Commit directly to `main` or `develop`
- Use vague commit messages like "fix bug" or "update"
- Create large, monolithic commits
- Merge your own PRs without review
- Force push to `main` or `develop`
- Leave branches open after merging
- Skip linting or building
- Mix multiple unrelated changes in one commit
- Use generic branch names

---

## 🎯 Quick Reference Commands

```bash
# Start new feature
git checkout develop && git pull && git checkout -b feature/name

# Commit changes
git add . && git commit -m "type(scope): description"

# Push branch
git push -u origin feature/name

# Update feature branch
git checkout feature/name && git rebase develop && git push --force-with-lease

# Clean up after merge
git checkout develop && git pull && git branch -d feature/name
```

---

## 📚 Additional Resources

- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub Flow](https://guides.github.com/introduction/flow/)
- [Contributing Guide](../.github/CONTRIBUTING.md)
- [Main README](../../README.md)

---

**Last Updated:** January 2025  
**Maintained By:** Glanz Platform Team

