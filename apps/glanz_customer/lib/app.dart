import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'core/config/app_config.dart';
import 'core/router/app_router.dart';
import 'core/services/deep_link_service.dart';
import 'core/theme/app_theme.dart';
import 'features/wishlist/controllers/wishlist_controller.dart';

/// Root widget for the Glanz Customer app.
///
/// This wires up theming, routing, and top-level app configuration.
class GlanzCustomerApp extends ConsumerStatefulWidget {
  const GlanzCustomerApp({super.key});

  @override
  ConsumerState<GlanzCustomerApp> createState() => _GlanzCustomerAppState();
}

class _GlanzCustomerAppState extends ConsumerState<GlanzCustomerApp> {
  DeepLinkService? _deepLinkService;

  @override
  void initState() {
    super.initState();
    // Initialize wishlist if user is already logged in
    final user = Supabase.instance.client.auth.currentUser;
    if (user != null) {
      Future.microtask(() {
        ref.read(wishlistIdsProvider.notifier).loadWishlist();
      });
    }
    // Listen for auth state changes to load/clear wishlist
    Supabase.instance.client.auth.onAuthStateChange.listen((data) {
      if (data.session != null) {
        ref.read(wishlistIdsProvider.notifier).loadWishlist();
      }
    });
  }

  @override
  void dispose() {
    _deepLinkService?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final goRouter = ref.watch(appRouterProvider);

    // Initialize deep link handling once
    if (_deepLinkService == null) {
      _deepLinkService = DeepLinkService(router: goRouter);
      _deepLinkService!.init();
    }

    return MaterialApp.router(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      routerConfig: goRouter,
    );
  }
}
