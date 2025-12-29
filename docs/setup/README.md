# Setup & Configuration

This directory contains guides for setting up the development environment and configuring the Glanz Platform.

## 📋 Contents

### [Environment Variables](./environment-variables.md)
Complete guide for setting up environment variables for all applications (Customer, Vendor, Admin web apps).

**Topics:**
- Supabase credentials
- App-specific configurations
- Security best practices
- Verification steps

---

## 🚀 Quick Start

1. **Set up Supabase:**
   - See [supabase/cloud-setup.md](../supabase/cloud-setup.md) for cloud setup
   - Or [supabase/local-setup.md](../supabase/local-setup.md) for local setup

2. **Configure environment variables:**
   - Follow [environment-variables.md](./environment-variables.md)
   - Create `.env.local` files in each app

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Start development:**
   ```bash
   npm run dev
   ```

---

## 📝 Additional Setup Guides

### [Git Workflow](./git-workflow.md)
Complete guide for Git workflow, branching strategy, and commit standards.

**Topics:**
- Branch strategy and naming conventions
- Commit message standards (Conventional Commits)
- Pull request process
- Daily workflow checklist
- Best practices

---

Future setup guides will be added here:
- Development environment setup
- IDE configuration
- CI/CD configuration

---

**Related Documentation:**
- [Supabase Setup](../supabase/)
- [Development Plan](../planning/web-development-plan.md)

