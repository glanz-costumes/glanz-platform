import 'dart:async';

import 'package:app_links/app_links.dart';
import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';

/// Service that handles incoming deep links and maps them to app routes.
///
/// Supported deep link patterns (from glanzcostumes.com):
///   `/products/slug`         → `/product/slug`  (product detail by slug)
///   `/categories/slug`       → `/categories/products?category=slug`
///   `/vendors/slug`          → `/vendor-store` (by slug)
///   `/orders/id`             → `/order-detail/id`
///   `/search?q=query`        → `/search?q=query`
///   `/`                      → `/`  (home)
class DeepLinkService {
  DeepLinkService({required this.router});

  final GoRouter router;
  final _appLinks = AppLinks();
  StreamSubscription<Uri>? _sub;

  /// Initialize: handle initial link + listen for new ones.
  Future<void> init() async {
    // Handle link that launched the app (cold start)
    try {
      final initialUri = await _appLinks.getInitialLink();
      if (initialUri != null) {
        _handleUri(initialUri);
      }
    } catch (e) {
      debugPrint('[DeepLink] getInitialLink error: $e');
    }

    // Handle links while the app is running (warm start)
    _sub = _appLinks.uriLinkStream.listen(
      _handleUri,
      onError: (e) => debugPrint('[DeepLink] stream error: $e'),
    );
  }

  void _handleUri(Uri uri) {
    debugPrint('[DeepLink] Received: $uri');

    final path = uri.path;
    final segments = uri.pathSegments;

    // /products/<slug> → product detail
    if (segments.length == 2 && segments[0] == 'products') {
      router.go('/product/${segments[1]}');
      return;
    }

    // /categories/<slug> → category product listing
    if (segments.length == 2 && segments[0] == 'categories') {
      router.go('/categories/products?category=${segments[1]}');
      return;
    }

    // /vendors/<slug> → vendor store
    if (segments.length == 2 && segments[0] == 'vendors') {
      router.go('/vendor/${segments[1]}');
      return;
    }

    // /orders/<id> → order detail
    if (segments.length == 2 && segments[0] == 'orders') {
      router.go('/order-detail/${segments[1]}');
      return;
    }

    // /search?q=... → search
    if (segments.isNotEmpty && segments[0] == 'search') {
      final q = uri.queryParameters['q'] ?? '';
      router.go('/search${q.isNotEmpty ? "?q=$q" : ""}');
      return;
    }

    // Fallback: navigate to whatever path came in (if it's a known route)
    if (path.isNotEmpty && path != '/') {
      router.go(path);
    }
  }

  void dispose() {
    _sub?.cancel();
  }
}
