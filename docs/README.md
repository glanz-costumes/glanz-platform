# 📚 Glanz Platform Documentation

Welcome to the Glanz Platform documentation hub. All project documentation is organized by category for easy navigation.

---

## 📁 Documentation Structure

```
docs/
├── README.md                    # This file - Documentation index
│
├── setup/                       # Setup & Configuration Guides
│   ├── README.md
│   └── environment-variables.md
│
├── supabase/                    # Supabase Backend Documentation
│   ├── README.md
│   ├── cloud-setup.md
│   ├── quick-start.md
│   └── local-setup.md
│
├── planning/                   # Development Planning & Roadmaps
│   ├── README.md
│   ├── web-development-plan.md
│   └── next-steps.md
│
├── packages/                   # Package Documentation
│   ├── README.md
│   └── contracts.md
│
└── architecture/               # Architecture & Design Docs
    └── README.md
```

---

## 🚀 Quick Navigation

### Getting Started
- **New to the project?** → Start with [README.md](../README.md) at project root
- **Setting up locally?** → See [setup/](./setup/)
- **Need Supabase?** → See [supabase/](./supabase/)

### Development
- **Prioritised work to ship?** → See [PRIORITIZED-WORK.md](./PRIORITIZED-WORK.md) (master list, Tier 1–6)
- **What to build next?** → See [planning/next-steps.md](./planning/next-steps.md)
- **Full development plan?** → See [planning/web-development-plan.md](./planning/web-development-plan.md)
- **Using shared packages?** → See [packages/](./packages/)

### Backend
- **Supabase setup?** → See [supabase/](./supabase/)
- **Database schema?** → See [supabase/README.md](./supabase/README.md)

---

## 📖 Documentation Categories

### [Setup & Configuration](./setup/)
Guides for setting up the development environment, environment variables, and initial configuration.

**Contents:**
- Environment variables setup
- Development environment configuration
- Local development setup

### [Supabase Backend](./supabase/)
Complete documentation for Supabase backend, database, migrations, and Edge Functions.

**Contents:**
- Supabase overview
- Cloud setup (recommended)
- Local development setup
- Quick start guide
- Database migrations
- Edge Functions

### [Planning & Roadmaps](./planning/)
Development plans, roadmaps, timelines, and project planning documentation.

**Contents:**
- Web development plan
- Next steps summary
- Timeline estimates
- Feature priorities

### [Packages](./packages/)
Documentation for shared packages in the monorepo.

**Contents:**
- Contracts package (TypeScript types)
- UI components (when created)
- Supabase client (when created)

### [Architecture](./architecture/)
System architecture, design decisions, and technical documentation.

**Contents:**
- System architecture diagrams
- Design decisions
- Technical specifications
- API documentation (when available)

---

## 🔍 Finding Documentation

### By Topic

| Topic | Location |
|------|----------|
| **Environment Setup** | [setup/environment-variables.md](./setup/environment-variables.md) |
| **Supabase Cloud** | [supabase/cloud-setup.md](./supabase/cloud-setup.md) |
| **Supabase Local** | [supabase/local-setup.md](./supabase/local-setup.md) |
| **Development Plan** | [planning/web-development-plan.md](./planning/web-development-plan.md) |
| **Next Steps** | [planning/next-steps.md](./planning/next-steps.md) |
| **TypeScript Contracts** | [packages/contracts.md](./packages/contracts.md) |

### By Role

**For Developers:**
- [setup/](./setup/) - Get started
- [supabase/](./supabase/) - Backend setup
- [planning/](./planning/) - What to build

**For Architects:**
- [architecture/](./architecture/) - System design
- [planning/web-development-plan.md](./planning/web-development-plan.md) - Technical roadmap

**For Project Managers:**
- [planning/](./planning/) - Timelines and plans
- [README.md](../README.md) - Project overview

---

## 📝 Documentation Standards

### Adding New Documentation

1. **Choose the right category:**
   - Setup guides → `setup/`
   - Supabase docs → `supabase/`
   - Planning docs → `planning/`
   - Package docs → `packages/`
   - Architecture docs → `architecture/`

2. **Naming convention:**
   - Use kebab-case: `my-documentation.md`
   - Be descriptive: `environment-variables.md` not `env.md`

3. **Update indexes:**
   - Add entry to category's README.md
   - Update main docs/README.md if needed

4. **Cross-references:**
   - Use relative paths: `[link](./subfolder/file.md)`
   - Keep links updated when moving files

---

## 🔄 Keeping Documentation Updated

- ✅ Update docs when adding new features
- ✅ Update docs when changing architecture
- ✅ Keep cross-references accurate
- ✅ Review and update quarterly

---

## 📚 External Documentation

- **Main Project README:** [../README.md](../README.md)
- **Project Journey:** [../PROJECT_JOURNEY.md](../PROJECT_JOURNEY.md)
- **Supabase Config:** [../supabase/config.toml](../supabase/config.toml)
- **Database Migrations:** [../supabase/migrations/](../supabase/migrations/)

---

**Last Updated:** December 29, 2025  
**Maintained By:** Glanz Platform Team
