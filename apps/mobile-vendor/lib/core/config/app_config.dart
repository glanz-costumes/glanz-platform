/// App configuration and environment variables
class AppConfig {
  // Supabase Configuration
  // These will be set from environment variables or build configuration
  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://your-project.supabase.co',
  );
  
  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: 'your-anon-key-here',
  );
  
  // App Information
  static const String appName = 'Glanz Vendor';
  static const String appVersion = '1.0.0';
  
  // API Configuration
  static const Duration apiTimeout = Duration(seconds: 30);
  
  // Storage Keys
  static const String storageKeyAuthToken = 'auth_token';
  static const String storageKeyUserId = 'user_id';
  static const String storageKeyVendorData = 'vendor_data';
}

