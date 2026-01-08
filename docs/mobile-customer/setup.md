# Mobile Customer App - Setup Guide

Complete setup guide for the Customer mobile application (Flutter).

## Prerequisites

- Flutter SDK 3.0+
- Dart SDK
- Android Studio / Xcode (for mobile development)
- Supabase account
- Environment variables configured

## Installation

```bash
# Navigate to the app
cd apps/mobile-customer

# Get Flutter dependencies
flutter pub get

# Copy environment configuration
cp .env.example .env
```

## Development

```bash
# Run on connected device/emulator
flutter run

# Run on specific platform
flutter run -d android
flutter run -d ios
```

## Build

```bash
# Build APK (Android)
flutter build apk

# Build iOS
flutter build ios

# Build App Bundle (for Play Store)
flutter build appbundle
```

## Environment Variables

Required environment variables:
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous key

## Project Structure

```
apps/mobile-customer/
├── lib/
│   ├── main.dart
│   ├── screens/
│   ├── widgets/
│   ├── services/
│   ├── models/
│   └── utils/
```

## Platform Support

- ✅ Android
- ✅ iOS
- ❌ Web (not implemented)
- ❌ Desktop (not implemented)

