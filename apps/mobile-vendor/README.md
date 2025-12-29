# Glanz Costumes - Vendor Mobile App

Flutter mobile application for vendors (iOS & Android only).

## 📱 Platform Support

- ✅ **iOS** - iPhone and iPad
- ✅ **Android** - Phones and Tablets
- ❌ Web, Windows, Linux, macOS (not supported)

## 🚀 Getting Started

### Prerequisites

- Flutter SDK 3.10.1 or higher
- Xcode (for iOS development on macOS)
- Android Studio (for Android development)
- CocoaPods (for iOS dependencies)

### Installation

1. **Install dependencies:**
   ```bash
   cd apps/mobile-vendor
   flutter pub get
   ```

2. **Configure Supabase:**
   - Update `lib/core/config/app_config.dart` with your Supabase credentials
   - Or use build configuration:
     ```bash
     flutter run --dart-define=SUPABASE_URL=your-url --dart-define=SUPABASE_ANON_KEY=your-key
     ```

3. **Run the app:**
   ```bash
   # iOS
   flutter run -d ios
   
   # Android
   flutter run -d android
   ```

## 📁 Project Structure

```
lib/
├── core/
│   ├── config/          # App configuration
│   ├── constants/       # App constants
│   └── utils/           # Utility functions
├── features/
│   ├── auth/            # Authentication
│   ├── products/        # Product management
│   ├── orders/          # Order processing
│   └── analytics/       # Analytics dashboard
├── shared/
│   ├── widgets/         # Reusable widgets
│   ├── services/        # Services (API, storage, etc.)
│   └── models/          # Data models
└── main.dart            # App entry point
```

## 🔧 Configuration

### Environment Variables

Set Supabase credentials via:
- Build arguments: `--dart-define`
- Environment file: `.env` (requires flutter_dotenv)
- Direct configuration in `app_config.dart`

### Android Configuration

- Minimum SDK: 21 (Android 5.0)
- Target SDK: 34 (Android 14)
- Configured in `android/app/build.gradle`

### iOS Configuration

- Minimum iOS: 12.0
- Configured in `ios/Podfile` and `ios/Runner.xcodeproj`

## 📦 Dependencies

### Core
- `supabase_flutter` - Supabase integration
- `provider` - State management
- `go_router` - Navigation

### UI & Utilities
- `cached_network_image` - Image caching
- `image_picker` - Image selection
- `file_picker` - File selection
- `intl` - Internationalization
- `fl_chart` - Charts for analytics

### Storage
- `shared_preferences` - Simple key-value storage
- `hive` - Local database

### Notifications
- `firebase_messaging` - Push notifications
- `firebase_core` - Firebase core

## 🏗 Building

### Development
```bash
flutter run
```

### Release Build
```bash
# Android
flutter build apk --release
flutter build appbundle --release

# iOS
flutter build ios --release
```

## 📝 Notes

- This app is configured for **iOS and Android only**
- Web, Windows, Linux, and macOS platforms have been removed
- All Supabase integration is ready to use
- Project structure follows Flutter best practices
- Includes vendor-specific features like analytics charts
