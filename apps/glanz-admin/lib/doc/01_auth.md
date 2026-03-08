# 1. Authentication

Login and session management for admin users. **Auth is done directly with Supabase** (no separate admin API).

## Backend

- **Supabase Auth**: `signInWithPassword`, `currentUser`, `signOut`. Session is persisted by Supabase Flutter.
- Config: `AppConfig.supabaseUrl`, `AppConfig.supabaseAnonKey` (see ENV_SETUP.md).

## Main files

| File | Purpose |
|------|---------|
| `lib/features/auth/ui/screens/login_screen.dart` | Login UI (email, password, submit) |
| `lib/features/auth/data/repositories/auth_repository.dart` | Supabase sign in/out, current user → UserModel |
| `lib/features/auth/logic/auth_provider.dart` | Auth state (user, loading, error), checkAuth, login, logout |
| `lib/features/auth/data/models/user_model.dart` | id, email, role, fullName (from Supabase User + metadata) |

## Optional later

- Forgot password (Supabase `resetPasswordForEmail`)
- Protected route / auth guard (already: splash checks auth and redirects)
