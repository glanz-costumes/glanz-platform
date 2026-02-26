/// App configuration and environment variables for Glanz Customer app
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

  // Razorpay configuration
  static const String razorpayKeyId = String.fromEnvironment(
    'RAZORPAY_KEY_ID',
    defaultValue: 'rzp_live_SIjwzUnCFjlFur',
  );

  // App information
  static const String appName = 'Glanz Costumes';
  static const String appVersion = '1.0.1';

  // Shipping configuration
  static const double freeShippingThreshold = 1999;
  static const double shippingCharge = 99;

  // API configuration
  static const String customerApiUrl = String.fromEnvironment(
    'CUSTOMER_API_URL',
    defaultValue: 'https://customer.glanzcostumes.com',
  );
  static const Duration apiTimeout = Duration(seconds: 30);

  // Storage keys
  static const String storageKeyAuthToken = 'auth_token';
  static const String storageKeyUserId = 'user_id';
  static const String storageKeyUserData = 'user_data';
}
