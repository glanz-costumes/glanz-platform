import 'dart:convert';

import 'package:hive_flutter/hive_flutter.dart';

import '../../home/models/home_models.dart';

/// Manages recently viewed products in local storage (Hive),
/// mirroring the web's localStorage-based approach.
class RecentlyViewedService {
  static const _boxName = 'recently_viewed';
  static const _key = 'products';
  static const _maxItems = 10;

  /// Track a product view — adds it to the front of the list.
  static Future<void> trackView(ProductWithVariants product) async {
    try {
      final box = await Hive.openBox(_boxName);
      final stored = box.get(_key) as String?;
      List<Map<String, dynamic>> items = [];

      if (stored != null) {
        items = (jsonDecode(stored) as List).cast<Map<String, dynamic>>();
      }

      // Remove if already exists (to move to front)
      items.removeWhere((p) => p['slug'] == product.slug);

      // Add to front
      items.insert(0, product.toJson());

      // Limit the list
      if (items.length > _maxItems) {
        items = items.sublist(0, _maxItems);
      }

      await box.put(_key, jsonEncode(items));
    } catch (_) {
      // Silently fail — non-critical feature
    }
  }

  /// Get recently viewed products, optionally excluding a slug.
  static Future<List<ProductWithVariants>> getRecentlyViewed({
    String? excludeSlug,
  }) async {
    try {
      final box = await Hive.openBox(_boxName);
      final stored = box.get(_key) as String?;

      if (stored == null) return [];

      final items = (jsonDecode(stored) as List).cast<Map<String, dynamic>>();

      return items
          .where((p) => excludeSlug == null || p['slug'] != excludeSlug)
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }
}
