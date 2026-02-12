# Glanz Admin (Android & iOS only)

Flutter app for Glanz admins. **Supports Android and iOS only** — no web, Windows, Linux, or macOS.

---

## Quick run

**1. Open terminal in this folder:**
```bash
cd apps/glanz-admin
```

**2. Get dependencies (first time only):**
```bash
flutter pub get
```

**3. Run on a device or emulator:**
```bash
# Android (device/emulator must be connected or running)
flutter run -d android

# iOS (Mac + device/simulator)
flutter run -d ios
```

Or use the script (from repo root or from `apps/glanz-admin`):
- **Windows:** `.\scripts\run.bat` or `.\scripts\run.bat android`
- **Mac/Linux:** `./scripts/run.sh` or `./scripts/run.sh android`

---

## First-time setup

| Requirement | Android | iOS |
|------------|---------|-----|
| Flutter SDK | 3.10.8+ (stable) | Same |
| IDE / tools | Android Studio | Xcode (Mac only) |
| Device | Phone/emulator | Simulator or device |

1. Install [Flutter](https://docs.flutter.dev/get-started/install) and run `flutter doctor`.
2. **Android:** Install Android Studio and an emulator (or connect a device with USB debugging).
3. **iOS:** On Mac, install Xcode and run `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer` if needed.

---

## Credentials (Supabase, Razorpay, etc.)

All platform env vars (Supabase, Razorpay, Gmail, Resend, app URLs) are collected in one place for glanz-admin:

1. **Template:** `apps/glanz-admin/.env.example` – lists every variable used across the repo (web-admin, web-vendor, web-customer, root). Copy to `.env` and fill from your existing `.env.local` files.
2. **Setup guide:** `apps/glanz-admin/ENV_SETUP.md` – where to copy each value from and how to run with them.
3. **Run with .env:** Use the run script so the app gets credentials from `.env`:
   - Windows: `scripts\run_with_env.bat android` or `scripts\run_with_env.bat ios`
   - Mac/Linux: `./scripts/run_with_env.sh android` or `./scripts/run_with_env.sh ios`

Or pass them manually:
```bash
flutter run -d android --dart-define=SUPABASE_URL=your-url --dart-define=SUPABASE_ANON_KEY=your-key
```

---

## Project layout

```
apps/glanz-admin/
├── android/          # Android project (only)
├── ios/              # iOS project (only)
├── lib/
│   ├── core/config/  # App config (e.g. Supabase)
│   └── main.dart     # Entry point
├── test/
├── pubspec.yaml
└── README.md         # This file
```

No `web/`, `windows/`, `linux/`, or `macos/` folders — the app is mobile-only.

---

## Build release

```bash
# Android APK
flutter build apk --release

# Android App Bundle (Play Store)
flutter build appbundle --release

# iOS (then archive in Xcode)
flutter build ios --release
```

---

## Troubleshooting

- **No devices found:** Start an Android emulator or connect a phone; for iOS, open Simulator or connect an iPhone.
- **Flutter not found:** Add Flutter to your PATH and run `flutter doctor -v`.
- **iOS build fails:** Open `ios/Runner.xcworkspace` in Xcode and build once; install CocoaPods if prompted.
