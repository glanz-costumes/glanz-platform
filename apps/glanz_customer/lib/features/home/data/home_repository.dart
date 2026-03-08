import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/home_models.dart';

/// Repository responsible for fetching home page data from Next.js API.
/// Falls back to Supabase direct calls ONLY when necessary.
class HomeRepository {
  HomeRepository(this._dio);

  final Dio _dio;
  final SupabaseClient _supabase = Supabase.instance.client;

  Future<List<BannerRow>> getBanners() async {
    try {
      final response = await _dio.get('/api/banners');
      final data = response.data['banners'] as List<dynamic>? ?? [];
      final banners = data
          .whereType<Map<String, dynamic>>()
          .map(BannerRow.fromJson)
          .toList();

      // Proactive fallback: If any banner is missing both image and video,
      // trigger Supabase fetch to get complete data.
      final hasBrokenBanner = banners.any(
        (b) =>
            (b.imageUrl == null || b.imageUrl!.isEmpty) &&
            (b.videoUrl == null || b.videoUrl!.isEmpty),
      );

      if (hasBrokenBanner && banners.isNotEmpty) {
        debugPrint(
          'Banners from API are missing media, falling back to Supabase for better data.',
        );
        throw Exception('Incomplete banner data from API');
      }

      return banners;
    } catch (e) {
      debugPrint(
        'Error fetching banners via API, falling back to Supabase: $e',
      );
      try {
        final now = DateTime.now().toIso8601String();
        final data = await _supabase
            .from('banners')
            .select('*, categories(slug)')
            .eq('is_active', true)
            .isFilter('vendor_id', null)
            .or('starts_at.is.null,starts_at.lte.$now')
            .or('ends_at.is.null,ends_at.gt.$now')
            .order('position', ascending: true);

        return (data as List)
            .whereType<Map<String, dynamic>>()
            .map<BannerRow>((e) => BannerRow.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for banners: $fallbackError');
        return [];
      }
    }
  }

  Future<List<ProductWithVariants>> getNewArrivals({int limit = 8}) async {
    try {
      final response = await _dio.get(
        '/api/home/new-arrivals',
        queryParameters: {'limit': limit},
      );
      final data = response.data['products'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching arrivals via API, falling back to Supabase: $e',
      );
      try {
        final data = await _supabase
            .from('products')
            .select(
              '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)',
            )
            .eq('is_active', true)
            .eq('is_deleted', false)
            .eq('product_variants.is_available', true)
            .gt('product_variants.stock_quantity', 0)
            .order('created_at', ascending: false)
            .limit(limit);

        return (data as List)
            .whereType<Map<String, dynamic>>().map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for arrivals: $fallbackError');
        return [];
      }
    }
  }

  Future<List<ProductWithVariants>> getBestSellers({int limit = 8}) async {
    try {
      final response = await _dio.get(
        '/api/home/best-sellers',
        queryParameters: {'limit': limit},
      );
      final data = response.data['products'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching bestsellers via API, falling back to Supabase: $e',
      );
      try {
        // First try curated promotions
        final curated = await _supabase
            .from('promotions')
            .select(
              'products!inner(*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size))',
            )
            .eq('promotion_type', 'best_seller')
            .eq('is_active', true)
            .eq('products.is_active', true)
            .eq('products.is_deleted', false)
            .order('position', ascending: true)
            .limit(limit);

        if ((curated as List).isNotEmpty) {
          return curated
              .whereType<Map<String, dynamic>>().map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e['products'] as Map<String, dynamic>))
              .toList();
        }

        // Fallback to order count
        final data = await _supabase
            .from('products')
            .select(
              '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)',
            )
            .eq('is_active', true)
            .eq('is_deleted', false)
            .eq('product_variants.is_available', true)
            .gt('product_variants.stock_quantity', 0)
            .order('order_count', ascending: false)
            .limit(limit);

        return (data as List)
            .whereType<Map<String, dynamic>>().map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for bestsellers: $fallbackError');
        return [];
      }
    }
  }

  Future<List<PromotionRow>> getPromotions({int limit = 8}) async {
    try {
      final response = await _dio.get(
        '/api/home/promotions',
        queryParameters: {'limit': limit},
      );
      final data = response.data['promotions'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(PromotionRow.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching promotions via API, falling back to Supabase: $e',
      );
      try {
        final data = await _supabase
            .from('promotions')
            .select(
              'id, products!inner(*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size))',
            )
            .eq('promotion_type', 'special_deal')
            .eq('is_active', true)
            .eq('products.is_active', true)
            .eq('products.is_deleted', false)
            .order('position', ascending: true)
            .limit(limit);

        return (data as List)
            .whereType<Map<String, dynamic>>()
            .map<PromotionRow>((e) => PromotionRow.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for promotions: $fallbackError');
        return [];
      }
    }
  }

  Future<List<ProductWithVariants>> getFeaturedProducts({
    int limit = 10,
  }) async {
    try {
      final response = await _dio.get(
        '/api/home/featured',
        queryParameters: {'limit': limit},
      );
      final data = response.data['products'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching featured via API, falling back to Supabase: $e',
      );
      try {
        final now = DateTime.now().toIso8601String();
        final data = await _supabase
            .from('products')
            .select(
              '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)',
            )
            .eq('is_active', true)
            .eq('is_deleted', false)
            .eq('is_featured', true)
            .or('featured_until.is.null,featured_until.gt.$now')
            .eq('product_variants.is_available', true)
            .gt('product_variants.stock_quantity', 0)
            .order('created_at', ascending: false)
            .limit(limit);

        return (data as List)
            .whereType<Map<String, dynamic>>().map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for featured: $fallbackError');
        return [];
      }
    }
  }

  Future<List<ProductWithVariants>> getTrendingProducts({
    int limit = 10,
  }) async {
    try {
      final response = await _dio.get(
        '/api/home/trending',
        queryParameters: {'limit': limit},
      );
      final data = response.data['products'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching trending via API, falling back to Supabase: $e',
      );
      try {
        final curated = await _supabase
            .from('promotions')
            .select(
              'products!inner(*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size))',
            )
            .eq('promotion_type', 'trending_now')
            .eq('is_active', true)
            .eq('products.is_active', true)
            .eq('products.is_deleted', false)
            .order('position', ascending: true)
            .limit(limit);

        if ((curated as List).isNotEmpty) {
          return curated
              .whereType<Map<String, dynamic>>()
              .map<ProductWithVariants>(
                (e) => ProductWithVariants.fromJson(
                  e['products'] as Map<String, dynamic>,
                ),
              )
              .toList();
        }

        final data = await _supabase
            .from('products')
            .select(
              '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)',
            )
            .eq('is_active', true)
            .eq('is_deleted', false)
            .eq('product_variants.is_available', true)
            .gt('product_variants.stock_quantity', 0)
            .gt('view_count', 0)
            .order('view_count', ascending: false)
            .limit(limit);

        return (data as List)
            .whereType<Map<String, dynamic>>().map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for trending: $fallbackError');
        return [];
      }
    }
  }

  /// Fetch minimum prices for different gender categories.
  Future<Map<String, double>> getGenderMinPrices() async {
    try {
      final response = await _dio.get('/api/home/gender-min-prices');
      final prices = response.data['prices'] as Map<String, dynamic>? ?? {};
      return prices.map((k, v) => MapEntry(k, (v as num).toDouble()));
    } catch (e) {
      debugPrint(
        'Error fetching gender prices via API, falling back to Supabase: $e',
      );
      try {
        final Map<String, double> results = {};
        for (final gender in ['male', 'female', 'child']) {
          final data = await _supabase
              .from('products')
              .select('base_price')
              .eq('is_active', true)
              .eq('is_deleted', false)
              .contains('gender', [gender])
              .order('base_price', ascending: true)
              .limit(1)
              .maybeSingle();

          if (data != null && data['base_price'] != null) {
            results[gender] = (data['base_price'] as num).toDouble();
          }
        }
        return results;
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for gender prices: $fallbackError');
        return {};
      }
    }
  }

  Future<List<ReviewSummary>> getTopReviews({int limit = 6}) async {
    try {
      final response = await _dio.get(
        '/api/home/top-reviews',
        queryParameters: {'limit': limit},
      );
      final data = response.data['reviews'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(ReviewSummary.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching reviews via API, falling back to Supabase: $e',
      );
      try {
        final data = await _supabase
            .from('reviews')
            .select(
              'id, rating, comment, created_at, users(full_name, avatar_url), products(name, slug)',
            )
            .eq('is_approved', true)
            .gte('rating', 4)
            .order('created_at', ascending: false)
            .limit(limit);

        return (data as List)
            .whereType<Map<String, dynamic>>()
            .map<ReviewSummary>((e) => ReviewSummary.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for reviews: $fallbackError');
        return [];
      }
    }
  }

  Future<List<VendorSummary>> getFeaturedVendors({int limit = 6}) async {
    try {
      final response = await _dio.get(
        '/api/home/featured-vendors',
        queryParameters: {'limit': limit},
      );
      final data = response.data['vendors'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(VendorSummary.fromJson)
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching vendors via API, falling back to Supabase: $e',
      );
      try {
        final data = await _supabase
            .from('vendors')
            .select(
              'id, store_name, store_slug, logo_url, rating_average, rating_count, description',
            )
            .eq('status', 'active')
            .eq('is_featured', true)
            .limit(limit);

        return (data as List).map((e) {
          // Manual mapping since model expects 'slug' from store_slug
          final map = Map<String, dynamic>.from(e);
          map['slug'] = map['store_slug'];
          return VendorSummary.fromJson(map);
        }).toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for vendors: $fallbackError');
        return [];
      }
    }
  }
}
