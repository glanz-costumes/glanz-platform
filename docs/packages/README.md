# Packages Documentation

Documentation for shared packages in the Glanz Platform monorepo.

## 📦 Available Packages

### [Contracts Package](./contracts.md)
TypeScript types, enums, and interfaces shared across all applications.

**Location:** `packages/contracts/`

**Contents:**
- Database types (matching Supabase schema)
- API request/response types
- Enums (UserRole, OrderStatus, etc.)
- Shared interfaces

**Usage:**
```typescript
import { User, Product, OrderStatus } from "@glanz/contracts";
```

---

## 🔮 Future Packages

### Supabase Client Package
**Status:** Planned  
**Location:** `packages/supabase-client/`

Type-safe Supabase client utilities and helpers.

### UI Component Library
**Status:** Planned  
**Location:** `packages/ui/`

Shared React components for all web apps.

### Design Tokens
**Status:** Planned  
**Location:** `packages/tokens/`

Design system tokens (colors, typography, spacing).

---

## 📝 Package Standards

### Creating a New Package

1. Create directory in `packages/`
2. Add `package.json` with proper name (`@glanz/package-name`)
3. Set `private: true`
4. Create TypeScript configuration
5. Add documentation in `docs/packages/`
6. Export via `src/index.ts`

### Package Naming

- Use `@glanz/` prefix
- Use kebab-case: `@glanz/supabase-client`
- Be descriptive

---

## 🔗 Related Documentation

- [Development Plan](../planning/web-development-plan.md)
- [Project Structure](../../README.md#-project-structure)

