import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:glanz_admin/core/config/app_config.dart';
import 'package:glanz_admin/core/routing/app_router.dart';
import 'package:glanz_admin/core/theme/app_theme.dart';
import 'package:glanz_admin/features/auth/logic/auth_provider.dart';
import 'package:glanz_admin/features/dashboard/logic/dashboard_provider.dart';
import 'package:glanz_admin/features/orders/logic/order_provider.dart';
import 'package:glanz_admin/features/orders/data/repositories/order_repository.dart';
import 'package:glanz_admin/features/products/logic/product_provider.dart';
import 'package:glanz_admin/features/categories/logic/category_provider.dart';
import 'package:glanz_admin/features/products/data/repositories/product_repository.dart';
import 'package:glanz_admin/features/vendors/data/repositories/vendor_repository.dart';
import 'package:glanz_admin/features/vendors/logic/vendor_provider.dart';
import 'package:glanz_admin/features/dashboard/data/repositories/dashboard_repository.dart';
import 'package:glanz_admin/features/team/logic/team_provider.dart';
import 'package:glanz_admin/features/team/data/team_repository.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'package:glanz_admin/features/vendors/data/models/vendor_model.dart';
import 'package:glanz_admin/features/products/data/models/product_model.dart';
import 'package:glanz_admin/features/categories/data/models/category_model.dart';
import 'package:glanz_admin/features/orders/data/models/order_model.dart';
import 'package:glanz_admin/features/dashboard/data/models/dashboard_stats_model.dart';
import 'package:glanz_admin/features/dashboard/data/models/order_summary_model.dart';
import 'package:glanz_admin/core/services/cache_service.dart';
import 'package:glanz_admin/core/services/sync_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 1. Initialize Hive
  await Hive.initFlutter();

  // 2. Register Adapters BEFORE opening boxes
  if (!Hive.isAdapterRegistered(0)) Hive.registerAdapter(VendorAdapter());
  if (!Hive.isAdapterRegistered(1)) Hive.registerAdapter(ProductAdapter());
  if (!Hive.isAdapterRegistered(2)) Hive.registerAdapter(ProductVariantAdapter());
  if (!Hive.isAdapterRegistered(3)) Hive.registerAdapter(VendorDataAdapter());
  if (!Hive.isAdapterRegistered(4)) Hive.registerAdapter(CategoryAdapter());
  if (!Hive.isAdapterRegistered(5)) Hive.registerAdapter(OrderAdapter());
  if (!Hive.isAdapterRegistered(6)) Hive.registerAdapter(OrderItemAdapter());
  if (!Hive.isAdapterRegistered(7)) Hive.registerAdapter(VendorInfoAdapter());
  if (!Hive.isAdapterRegistered(8)) Hive.registerAdapter(CustomerInfoAdapter());
  if (!Hive.isAdapterRegistered(9)) Hive.registerAdapter(PaymentInfoAdapter());
  if (!Hive.isAdapterRegistered(10)) Hive.registerAdapter(DashboardStatsAdapter());
  if (!Hive.isAdapterRegistered(11)) Hive.registerAdapter(OrderSummaryAdapter());

  // 3. Open boxes (with corruption recovery)
  await CacheService.init();

  // 4. Initialize Supabase
  late final SupabaseClient supabaseClient;
  try {
    final supabase = await Supabase.initialize(
      url: AppConfig.supabaseUrl,
      anonKey: AppConfig.supabaseAnonKey,
    );
    supabaseClient = supabase.client;
  } catch (e) {
    debugPrint('[Main] Supabase init failed: $e');
    // Even if Supabase fails, still launch the app so user sees login screen
    runApp(const _ErrorApp(message: 'Failed to connect to server. Please check your internet and restart the app.'));
    return;
  }

  final cacheService = CacheService();

  // Start sync service (non-blocking)
  try {
    final syncService = SyncService(supabaseClient, cacheService);
    syncService.init();
  } catch (e) {
    debugPrint('[Main] Sync service init failed (non-critical): $e');
  }

  runApp(MyApp(cacheService: cacheService));
}

/// Fallback error app shown if Supabase fails to initialize.
class _ErrorApp extends StatelessWidget {
  final String message;
  const _ErrorApp({required this.message});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.cloud_off, size: 64, color: Colors.grey),
                const SizedBox(height: 16),
                Text(message, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class MyApp extends StatelessWidget {
  final CacheService cacheService;
  const MyApp({super.key, required this.cacheService});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider.value(value: cacheService),
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(
          create: (_) => DashboardProvider(DashboardRepository(cacheService)),
        ),
        ChangeNotifierProvider(
          create: (_) => OrderProvider(
            OrderRepository(Supabase.instance.client, cacheService),
          ),
        ),
        ChangeNotifierProvider(
          create: (_) => ProductProvider(
            ProductRepository(Supabase.instance.client, cacheService),
          ),
        ),
        ChangeNotifierProvider(
          create: (_) => CategoryProvider(
            ProductRepository(Supabase.instance.client, cacheService),
          ),
        ),
        ChangeNotifierProvider(
          create: (_) => VendorProvider(
            VendorRepository(Supabase.instance.client, cacheService),
          ),
        ),
        ChangeNotifierProvider(
          create: (_) => TeamProvider(TeamRepository()),
        ),
      ],
      child: MaterialApp.router(
        title: AppConfig.appName,
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        themeMode: ThemeMode.light,
        routerConfig: createAppRouter(),
      ),
    );
  }
}
