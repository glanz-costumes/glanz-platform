# Glanz Admin – Environment & credentials

This doc explains how to collect and use **all** environment variables and credentials (Supabase, Razorpay, Gmail, Resend, app URLs) in the glanz-admin project so the app runs with the same config as the rest of the platform.

---

## 0. Backend: Supabase only

The app uses **only Supabase** as its backend:

| Use | Config |
|-----|--------|
| Auth (login, session, logout) | Supabase Auth |
| Storage (e.g. logo) | Supabase Storage |
| Future: database, realtime | Supabase client (same URL/anon key) |

Config: `SUPABASE_URL`, `SUPABASE_ANON_KEY`. Defaults in code point to the Glanz Supabase project; override via `.env` or `--dart-define`.

---

## 1. Where credentials live in the repo

| Source | File | What it has |
|--------|------|-------------|
| Admin web | `apps/web-admin/.env.local` | Supabase URL/anon/service_role, Razorpay key/secret, `NEXT_PUBLIC_APP_URL` |
| Vendor web | `apps/web-vendor/.env.local` | Supabase URL/anon/service_role, Gmail (optional) |
| Customer web | `apps/web-customer/.env.local` | Supabase URL/anon, Resend (optional), `NEXT_PUBLIC_SITE_URL` |
| Root | `.env.local` | Shared Supabase (optional) |

**Razorpay, Gmail, Resend, service_role key:** used only on **server** (web apps / Edge Functions). The mobile app does **not** need them; they are listed in `.env.example` for reference.

---

## 2. What glanz-admin needs

Only these are used **in the app** (at build/run time):

| Variable | Description | Where to copy from |
|----------|-------------|--------------------|
| `SUPABASE_URL` | Supabase project URL | `NEXT_PUBLIC_SUPABASE_URL` from web-admin or web-vendor `.env.local` |
| `SUPABASE_ANON_KEY` | Supabase anon/public key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` from same |

---

## 3. Setup (recommended)

### Step 1: Create `.env` in glanz-admin

```bash
cd apps/glanz-admin
cp .env.example .env
```

### Step 2: Fill `.env` from existing apps

Open these in your editor and copy values into `apps/glanz-admin/.env`:

- **From `apps/web-admin/.env.local`:**
  - `NEXT_PUBLIC_SUPABASE_URL` → `SUPABASE_URL` in `.env`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `SUPABASE_ANON_KEY` in `.env`
- **From `apps/web-vendor/.env.local`** (if admin doesn’t have Supabase): same URL and anon key.

- **From root `.env.local`** (if you use it): `SUPABASE_URL`, `SUPABASE_ANON_KEY` (or the `NEXT_PUBLIC_*` equivalents).

Do **not** put `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, or other server-only secrets into the mobile app.

### Step 3: Run with `.env` (easiest)

Scripts read `.env` and pass them as `--dart-define` to Flutter:

**Windows (PowerShell or cmd):**
```bash
cd apps/glanz-admin
scripts\run_with_env.bat android
# or
scripts\run_with_env.bat ios
```

**Mac/Linux:**
```bash
cd apps/glanz-admin
chmod +x scripts/run_with_env.sh
./scripts/run_with_env.sh android
# or
./scripts/run_with_env.sh ios
```

---

## 4. Run without `.env` (manual dart-define)

If you prefer not to use `.env`:

```bash
cd apps/glanz-admin
flutter run -d android \
  --dart-define=SUPABASE_URL=https://your-project.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=your-anon-key
```

---

## 5. Full list of platform variables (reference)

Only the first two are used in glanz-admin; the rest are for other apps / server.

| Variable | Used in glanz-admin? |
|----------|----------------------|
| `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL` | ✅ Yes |
| `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ Server only |
| `RAZORPAY_KEY_ID` | web-admin, web-customer (client) | ❌ Server / other app |
| `RAZORPAY_KEY_SECRET` | web-admin, Edge | ❌ Server only |
| `RAZORPAY_WEBHOOK_SECRET` | Edge Functions | ❌ Server only |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `GMAIL_FROM_EMAIL` | web-vendor | ❌ Server only |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | web-customer | ❌ Server only |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL` (vendor/customer) | web-customer, web-vendor | ❌ Other apps |

---

## 6. Security

- Do **not** commit `apps/glanz-admin/.env` (add it to `.gitignore`; the example below ensures that).
- Only put **public or client-safe** values in the app (Supabase URL and anon key).
- Keep **service role key, Razorpay secret, Gmail, Resend** in server env only (e.g. web-admin/.env.local, Vercel, Supabase Edge secrets).

---

## 7. Verify

After setting `.env` and running with `run_with_env`:

1. App starts without Supabase “invalid key” errors.
2. Login uses Supabase Auth (email/password). Create users in Supabase Dashboard → Authentication → Users if needed.
