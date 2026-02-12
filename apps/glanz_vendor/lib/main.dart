import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'core/config/app_config.dart';
import 'core/services/notification_service.dart';
import 'glanz_vendor_app.dart';

/// Entry point for the Glanz Vendor Flutter app.
///
/// Initializes Supabase (shared backend with web-vendor)
/// and bootstraps Riverpod via ProviderScope.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(
    url: AppConfig.supabaseUrl,
    anonKey: AppConfig.supabaseAnonKey,
  );

  // Initialize local notifications (for download alerts, etc.)
  await NotificationService.init();

  runApp(
    const ProviderScope(
      child: GlanzVendorApp(),
    ),
  );
}
