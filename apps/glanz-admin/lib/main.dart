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
import 'package:glanz_admin/features/products/logic/category_provider.dart';
import 'package:glanz_admin/features/products/data/repositories/product_repository.dart';
import 'package:glanz_admin/features/vendors/data/repositories/vendor_repository.dart';
import 'package:glanz_admin/features/vendors/logic/vendor_provider.dart';
import 'package:glanz_admin/features/dashboard/data/repositories/dashboard_repository.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'package:glanz_admin/features/vendors/data/models/vendor_model.dart';
import 'package:glanz_admin/features/products/data/models/product_model.dart';
import 'package:glanz_admin/features/products/data/models/category_model.dart';
import 'package:glanz_admin/features/orders/data/models/order_model.dart';
import 'package:glanz_admin/features/dashboard/data/models/dashboard_stats_model.dart';
import 'package:glanz_admin/features/dashboard/data/models/order_summary_model.dart';
import 'package:glanz_admin/core/services/cache_service.dart';
import 'package:glanz_admin/core/services/sync_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize Hive
  await Hive.initFlutter();
  await CacheService.init();
  
  // Register Adapters
  Hive.registerAdapter(VendorAdapter());         // typeId: 0
  Hive.registerAdapter(ProductAdapter());        // typeId: 1
  Hive.registerAdapter(ProductVariantAdapter()); // typeId: 2
  Hive.registerAdapter(VendorDataAdapter());     // typeId: 3
  Hive.registerAdapter(CategoryAdapter());       // typeId: 4
  Hive.registerAdapter(OrderAdapter());          // typeId: 5
  Hive.registerAdapter(OrderItemAdapter());      // typeId: 6
  Hive.registerAdapter(VendorInfoAdapter());     // typeId: 7
  Hive.registerAdapter(CustomerInfoAdapter());   // typeId: 8
  Hive.registerAdapter(PaymentInfoAdapter());    // typeId: 9
  Hive.registerAdapter(DashboardStatsAdapter()); // typeId: 10
  Hive.registerAdapter(OrderSummaryAdapter());   // typeId: 11

  final supabase = await Supabase.initialize(
    url: AppConfig.supabaseUrl,
    anonKey: AppConfig.supabaseAnonKey,
  );

  final cacheService = CacheService();
  final syncService = SyncService(supabase.client, cacheService);
  syncService.init();

  runApp(MyApp(cacheService: cacheService));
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
