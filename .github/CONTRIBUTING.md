# Contributing to Glanz Platform

Thank you for contributing to Glanz Platform! This document provides guidelines and instructions for contributing to the project.

---

## 📋 Table of Contents

- [Getting Started](#getting-started)
- [Git Workflow](#git-workflow)
- [Branch Strategy](#branch-strategy)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Code Standards](#code-standards)
- [Development Setup](#development-setup)

---

## 🚀 Getting Started

1. **Fork and Clone**
   ```bash
   git clone git@github.com:glanz-costumes/glanz-platform.git
   cd glanz-platform
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set Up Environment Variables**
   - See [docs/setup/environment-variables.md](../docs/setup/environment-variables.md)

4. **Start Development**
   ```bash
   npm run dev
   ```

---

## 🌳 Branch Strategy

We use **GitHub Flow** with a `develop` branch for integration.

### Main Branches

- **`main`** - Production-ready code (protected, always deployable)
- **`develop`** - Development integration branch (protected, stable development state)

### Supporting Branches

- **`feature/*`** - New features (from `develop` → merge to `develop`)
- **`fix/*`** - Bug fixes (from `develop` → merge to `develop`)
- **`hotfix/*`** - Critical production fixes (from `main` → merge to `main` & `develop`)
- **`chore/*`** - Maintenance tasks (from `develop` → merge to `develop`)
- **`docs/*`** - Documentation updates (from `develop` → merge to `develop`)
- **`refactor/*`** - Code refactoring (from `develop` → merge to `develop`)

### Branch Naming Convention

```
<type>/<scope>/<short-description>
```

**Examples:**
```bash
feature/auth/add-google-signin
feature/admin/improve-login-page
fix/checkout/payment-error-handling
hotfix/auth/session-expiry-bug
chore/deps/update-react-version
docs/readme/update-setup-instructions
refactor/ui/component-structure
```

---

## 🔄 Git Workflow

### Starting a New Feature

```bash
# Update local repository
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/auth/add-google-signin

# Make changes, then commit
git add .
git commit -m "feat(auth): add Google OAuth sign-in"

# Push and set upstream
git push -u origin feature/auth/add-google-signin
```

### Daily Workflow

```bash
# 1. Start your day - update develop
git checkout develop
git pull origin develop

# 2. Create/switch to feature branch
git checkout feature/your-feature-name
# or
git checkout -b feature/new-feature-name

# 3. Make changes and commit
git add .
git commit -m "feat: your change description"
git push origin feature/your-feature-name

# 4. Before creating PR - rebase on latest develop
git checkout develop
git pull origin develop
git checkout feature/your-feature-name
git rebase develop
git push --force-with-lease origin feature/your-feature-name
```

### After PR is Merged

```bash
# Clean up local branches
git checkout develop
git pull origin develop
git branch -d feature/your-feature-name
```

---

## ✍️ Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

### Types

- **`feat:`** - New feature
- **`fix:`** - Bug fix
- **`docs:`** - Documentation changes
- **`style:`** - Formatting, missing semicolons, etc. (no code change)
- **`refactor:`** - Code refactoring
- **`test:`** - Adding tests
- **`chore:`** - Build process, dependencies, tooling
- **`perf:`** - Performance improvements
- **`ci:`** - CI/CD changes

### Examples

```bash
# Simple feature
feat(auth): add Google OAuth sign-in

# Bug fix with scope
fix(checkout): resolve payment gateway timeout

# With body
feat(orders): add order tracking feature

Implement real-time order tracking with status updates
and email notifications for status changes.

# With breaking change
feat(api): restructure authentication endpoints

BREAKING CHANGE: auth/login endpoint now requires email in body
instead of query parameters

# With issue reference
fix(vendors): display inactive vendor status correctly

Fixes #123
```

---

## 🔍 Pull Request Process

### Before Creating PR

1. ✅ Update branch with latest `develop`
2. ✅ Run linting: `npm run lint`
3. ✅ Run build: `npm run build`
4. ✅ Run tests (if applicable)
5. ✅ Self-review your code
6. ✅ Ensure commit messages follow conventions

### Creating PR

1. **Title Format:**
   ```
   <type>(<scope>): <description>
   ```
   Example: `feat(auth): improve login page UI`

2. **Description Template:**
   - Clear description of changes
   - Type of change (Feature/Fix/Docs/etc.)
   - Testing performed
   - Screenshots (if UI changes)
   - Related issues

3. **Request Review:**
   - Request review from at least one team member
   - All PRs require approval before merging

### PR Review Checklist

- [ ] Code follows project style guidelines
- [ ] All tests pass
- [ ] No console errors or warnings
- [ ] Documentation updated (if needed)
- [ ] Commit messages follow conventions
- [ ] Branch is up to date with develop
- [ ] No merge conflicts

### Merging PR

- ✅ Use "Squash and merge" for feature branches
- ✅ Use "Merge commit" only for hotfixes to main
- ✅ Delete branch after merge
- ✅ Update local repository after merge

---

## 📐 Code Standards

### TypeScript

- ✅ TypeScript for all web applications
- ✅ Strict mode enabled
- ✅ Proper type definitions
- ✅ No `any` types (unless absolutely necessary)

### Code Style

- ✅ ESLint for code quality
- ✅ Prettier for formatting (recommended)
- ✅ Consistent naming conventions
- ✅ Clear variable and function names
- ✅ Comment complex logic

### File Organization

- ✅ Follow existing project structure
- ✅ Group related files together
- ✅ Use appropriate directory structure
- ✅ Consistent naming: kebab-case for files

### Component Standards

- ✅ Use UI components from `@glanz/ui`
- ✅ Follow design system patterns
- ✅ Proper error handling
- ✅ Loading states
- ✅ Accessibility considerations

---

## 🧪 Testing

### Before Submitting

```bash
# Lint check
npm run lint

# Build check
npm run build

# Run tests (when applicable)
npm test
```

### Manual Testing

- ✅ Test in development environment
- ✅ Test on multiple browsers (if web app)
- ✅ Test edge cases
- ✅ Test error scenarios
- ✅ Verify responsive design (if UI changes)

---

## 📚 Development Setup

See detailed setup guides:

- [Environment Variables](../docs/setup/environment-variables.md)
- [Supabase Setup](../docs/supabase/README.md)
- [Git Workflow Guide](../docs/setup/git-workflow.md)

---

## 🐛 Reporting Issues

1. Check existing issues first
2. Use clear, descriptive title
3. Provide steps to reproduce
4. Include expected vs actual behavior
5. Add screenshots if applicable
6. Specify environment details

---

## 💡 Best Practices

### ✅ Do

- Create feature branches from `develop`
- Write clear, descriptive commit messages
- Make small, focused commits
- Write descriptive PR titles and descriptions
- Request code reviews before merging
- Keep branches up to date
- Delete branches after merging
- Test thoroughly before submitting

### ❌ Don't

- Commit directly to `main` or `develop`
- Use vague commit messages
- Create large, monolithic commits
- Merge your own PRs without review
- Force push to `main` or `develop`
- Leave branches open after merging
- Skip linting or building

---

## 📞 Getting Help

- **Documentation:** Check `docs/` directory
- **Issues:** Open a GitHub issue
- **Team:** Contact team lead

---

**Thank you for contributing to Glanz Platform!** 🎭

