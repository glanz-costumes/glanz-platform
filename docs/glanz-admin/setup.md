# Glanz Admin – Setup (Android & iOS only)

This app supports **Android and iOS only**. Web, Windows, Linux, and macOS are not used.

## Prerequisites

- **Flutter SDK** 3.10.8+ (stable): [Install Flutter](https://docs.flutter.dev/get-started/install)
- **Android:** Android Studio + emulator or physical device
- **iOS:** Xcode on Mac + simulator or device

## One-time setup

1. Clone the repo and go to the app:
   ```bash
   cd apps/glanz-admin
   ```
2. Install dependencies:
   ```bash
   flutter pub get
   ```
3. (Optional) Configure Supabase in `lib/core/config/app_config.dart` or via `--dart-define`.

## Run the app

**Android:**
```bash
cd apps/glanz-admin
flutter run -d android
```

**iOS (Mac only):**
```bash
cd apps/glanz-admin
flutter run -d ios
```

**Using the run script (from `apps/glanz-admin`):**
- Windows: `scripts\run.bat android` or `scripts\run.bat ios`
- Mac/Linux: `chmod +x scripts/run.sh` then `./scripts/run.sh android` or `./scripts/run.sh ios`

## Verify

- `flutter doctor -v` — should show Android and (on Mac) iOS toolchains OK.
- `flutter devices` — should list at least one Android or iOS device/simulator.

## Build release

- Android: `flutter build apk --release` or `flutter build appbundle --release`
- iOS: `flutter build ios --release` then archive in Xcode

## Project layout

Only these platform folders exist: `android/`, `ios/`. No `web/`, `windows/`, `linux/`, or `macos/`.
