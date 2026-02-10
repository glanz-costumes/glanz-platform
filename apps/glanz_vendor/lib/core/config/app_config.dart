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

  // Vendor web API base URL (for OTP-based auth flows, etc.)
  // This mirrors docs in `docs/mobile-api/02-vendor-api.md`.
  static const String vendorApiBaseUrl = String.fromEnvironment(
    'VENDOR_API_BASE_URL',
    defaultValue: 'https://vendor.glanzcostumes.com',
  );

  // API configuration
  static const Duration apiTimeout = Duration(seconds: 30);

  // Storage keys
  static const String storageKeyAuthToken = 'vendor_auth_token';
  static const String storageKeyUserId = 'vendor_user_id';
  static const String storageKeyUserData = 'vendor_user_data';
}

