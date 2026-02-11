/// App configuration – Supabase is the only backend (auth, storage, database).
///
/// Override via .env + run_with_env.bat / run_with_env.sh, or
/// --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=...
class AppConfig {
  // ---------------------------------------------------------------------------
  // Supabase (only backend – auth, storage, realtime, etc.)
  // ---------------------------------------------------------------------------
  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://dekelkpmdmskcewkwmqb.supabase.co',
  );

  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRla2Vsa3BtZG1za2Nld2t3bXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMjAzMjYsImV4cCI6MjA4MjU5NjMyNn0.xskf2l6wZaMiPB_TmiTb8vSJ9KSBdxO0oERZ43w9rPw',
  );

  // ---------------------------------------------------------------------------
  // App info
  // ---------------------------------------------------------------------------
  static const String appName = 'Glanz Admin';
  static const String appVersion = '1.0.0';

  // Storage keys (e.g. for non-auth app state)
  static const String storageKeyVendorData = 'vendor_data';
  static const String storageKeyUserId = 'user_id';
}
