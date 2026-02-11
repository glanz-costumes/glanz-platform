# glanz_vendor

Flutter vendor app for the Glanz platform. Connects to the web-vendor API.

## API URL Configuration

The app must use the **same URL** as the vendor website. By default it uses `https://vendor.glanzcostumes.com`.

**If the website doesn't load in the app** (host lookup, connection errors), the site may be deployed elsewhere. Try:

1. **Check where the vendor site is deployed** – Vercel dashboard, custom domain, etc.
2. **Run with the correct URL:**
   ```bash
   flutter run --dart-define=VENDOR_API_BASE_URL=https://YOUR-VENDOR-URL
   ```
   Examples:
   - Vercel default: `https://glanz-vendor.vercel.app`
   - Custom domain: `https://vendor.glanzcostumes.com`

## Local Development

If the production URL isn't reachable, use the local web-vendor:

1. Start web-vendor from the project root:
   ```bash
   npm run dev:vendor
   ```
   (Runs on http://localhost:3001)

2. Run the Flutter app with the local API URL:
   ```bash
   cd apps/glanz_vendor
   flutter run --dart-define=VENDOR_API_BASE_URL=http://10.0.2.2:3001
   ```
   (`10.0.2.2` = Android emulator host; use `http://localhost:3001` for iOS simulator)

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Lab: Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Cookbook: Useful Flutter samples](https://docs.flutter.dev/cookbook)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
