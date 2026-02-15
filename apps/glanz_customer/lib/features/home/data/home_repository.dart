import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/home_models.dart';

/// Repository responsible for fetching home page data from Supabase.
///
/// This mirrors the logic from:
/// - `apps/web-customer/src/services/home.ts`
class HomeRepository {
  HomeRepository(this._client);

  final SupabaseClient _client;

  Future<List<BannerRow>> getBanners() async {
    try {
      final now = DateTime.now().toIso8601String();
      final response = await _client
          .from('banners')
          .select('*, categories(slug)')
          .eq('is_active', true)
          .isFilter('vendor_id', null)
          .or('starts_at.is.null,starts_at.lte.$now')
          .or('ends_at.is.null,ends_at.gt.$now')
          .order('position', ascending: true);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(BannerRow.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getNewArrivals({int limit = 8}) async {
    try {
      final response = await _client
          .from('products')
          .select(
            '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
          )
          .eq('is_active', true)
          .eq('is_deleted', false)
          .eq('product_variants.is_available', true)
          .gt('product_variants.stock_quantity', 0)
          .order('created_at', ascending: false)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getBestSellers({int limit = 8}) async {
    try {
      // 1. Try manually curated best sellers from promotions
      final curatedResponse = await _client
          .from('promotions')
          .select('''
            products!inner(
                *, categories(id, name, slug),
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)
            )
          ''')
          .eq('promotion_type', 'best_seller')
          .eq('is_active', true)
          .eq('products.is_active', true)
          .eq('products.is_deleted', false)
          .order('position', ascending: true)
          .order('created_at', ascending: false)
          .limit(limit);

      final curatedData = curatedResponse as List<dynamic>? ?? [];
      if (curatedData.isNotEmpty) {
        return curatedData
            .whereType<Map<String, dynamic>>()
            .where((item) => item['products'] != null)
            .map(
              (item) => ProductWithVariants.fromJson(
                item['products'] as Map<String, dynamic>,
              ),
            )
            .toList();
      }

      // 2. Fallback to automatic logic (order_count)
      final response = await _client
          .from('products')
          .select(
            '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
          )
          .eq('is_active', true)
          .eq('is_deleted', false)
          .eq('product_variants.is_available', true)
          .gt('product_variants.stock_quantity', 0)
          .order('order_count', ascending: false)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<PromotionRow>> getPromotions({int limit = 8}) async {
    try {
      final response = await _client
          .from('promotions')
          .select('''
            id,
            products!inner(
                id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at,
                rating_average, rating_count,
                categories(id, name, slug),
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)
            )
          ''')
          .eq('promotion_type', 'special_deal')
          .eq('is_active', true)
          .eq('products.is_active', true)
          .eq('products.is_deleted', false)
          .order('position', ascending: true)
          .order('created_at', ascending: false)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      debugPrint(
        'DEBUG: getPromotions returned ${data.length} rows (filtered)',
      );

      return data
          .whereType<Map<String, dynamic>>()
          .map(PromotionRow.fromJson)
          .toList();
    } catch (e) {
      debugPrint('DEBUG: Error in getPromotions: $e');
      return [];
    }
  }

  Future<List<ProductWithVariants>> getFeaturedProducts({
    int limit = 10,
  }) async {
    try {
      final now = DateTime.now().toIso8601String();
      final response = await _client
          .from('products')
          .select(
            '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
          )
          .eq('is_active', true)
          .eq('is_deleted', false)
          .eq('is_featured', true)
          .or('featured_until.is.null,featured_until.gt.$now')
          .eq('product_variants.is_available', true)
          .gt('product_variants.stock_quantity', 0)
          .order('created_at', ascending: false)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getTrendingProducts({
    int limit = 10,
  }) async {
    try {
      // 1. Try manually curated trending products from promotions
      final curatedResponse = await _client
          .from('promotions')
          .select('''
            products!inner(
                *, categories(id, name, slug),
                product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
                product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)
            )
          ''')
          .eq('promotion_type', 'trending_now')
          .eq('is_active', true)
          .eq('products.is_active', true)
          .eq('products.is_deleted', false)
          .order('position', ascending: true)
          .order('created_at', ascending: false)
          .limit(limit);

      final curatedData = curatedResponse as List<dynamic>? ?? [];
      if (curatedData.isNotEmpty) {
        return curatedData
            .whereType<Map<String, dynamic>>()
            .where((item) => item['products'] != null)
            .map(
              (item) => ProductWithVariants.fromJson(
                item['products'] as Map<String, dynamic>,
              ),
            )
            .toList();
      }

      // 2. Fallback to most viewed
      final response = await _client
          .from('products')
          .select(
            '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
          )
          .eq('is_active', true)
          .eq('is_deleted', false)
          .eq('product_variants.is_available', true)
          .gt('product_variants.stock_quantity', 0)
          .gt('view_count', 0)
          .order('view_count', ascending: false)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  /// Fetch minimum prices for different gender categories.
  Future<Map<String, double>> getGenderMinPrices() async {
    const genders = ['male', 'female', 'child'];
    final results = <String, double>{};

    try {
      for (final gender in genders) {
        final response = await _client
            .from('products')
            .select('base_price')
            .eq('is_active', true)
            .eq('is_deleted', false)
            .overlaps('gender', [gender])
            .order('base_price', ascending: true)
            .limit(1)
            .maybeSingle();

        final basePrice = response?['base_price'] as num?;
        if (basePrice != null) {
          results[gender] = basePrice.toDouble();
        }
      }
      return results;
    } catch (_) {
      return {};
    }
  }

  Future<List<ReviewSummary>> getTopReviews({int limit = 6}) async {
    try {
      final response = await _client
          .from('reviews')
          .select('''
            id,
            rating,
            comment,
            created_at,
            users (
                full_name,
                avatar_url
            ),
            products (
                name,
                slug
            )
          ''')
          .eq('is_approved', true)
          .gte('rating', 4)
          .order('created_at', ascending: false)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ReviewSummary.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<VendorSummary>> getFeaturedVendors({int limit = 6}) async {
    try {
      final response = await _client
          .from('vendors')
          .select('''
            id,
            store_name,
            slug:store_slug,
            logo_url,
            rating_average,
            rating_count,
            description
          ''')
          .eq('status', 'active')
          .eq('is_featured', true)
          .limit(limit);

      final data = response as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(VendorSummary.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }
}
