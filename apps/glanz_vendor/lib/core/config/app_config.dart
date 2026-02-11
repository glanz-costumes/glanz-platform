/// App configuration and environment variables for Glanz Vendor app
class AppConfig {
  // Supabase configuration
  // These will typically be provided via --dart-define at build time
  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://dekelkpmdmskcewkwmqb.supabase.co',
  );

  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMjAzMjYsImV4cCI6MjA4MjU5NjMyNn0.xskf2l6wZaMiPB_TmiTb8vSJ9KSBdxO0oERZ43w9rPw',
  );

  // App information
  static const String appName = 'Glanz Vendor';
  static const String appVersion = '1.0.0';

  // Vendor web API base URL. Must match the URL where the vendor website is deployed.
  // The app calls the same /api/* routes as the web (orders, products, analytics, members).
  //
  // Override when the website is at a different URL:
  //   flutter run --dart-define=VENDOR_API_BASE_URL=https://vendor.glanzcostumes.com
  //   flutter run --dart-define=VENDOR_API_BASE_URL=https://glanz-vendor.vercel.app
  //   flutter run --dart-define=VENDOR_API_BASE_URL=http://10.0.2.2:3001  (local dev)
  static const String _vendorApiBaseUrlEnv = String.fromEnvironment(
    'VENDOR_API_BASE_URL',
    defaultValue: '',
  );

  static String get vendorApiBaseUrl {
    if (_vendorApiBaseUrlEnv.isNotEmpty) return _vendorApiBaseUrlEnv;
    return 'https://vendor.glanzcostumes.com';
  }

  // API configuration
  static const Duration apiTimeout = Duration(seconds: 60);
  static const Duration sessionRefreshTimeout = Duration(seconds: 10);

  // Storage keys
  static const String storageKeyAuthToken = 'vendor_auth_token';
  static const String storageKeyUserId = 'vendor_user_id';
  static const String storageKeyUserData = 'vendor_user_data';
}

