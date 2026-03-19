import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import '../models/home_models.dart';

/// Repository responsible for fetching home page data from Next.js API.
/// Falls back to Supabase direct calls ONLY when necessary.
class HomeRepository {
  HomeRepository(this._dio);

  final Dio _dio;

  Future<List<BannerRow>> getBanners() async {
    try {
      final response = await _dio.get('/api/banners');
      final data = response.data['banners'] as List<dynamic>? ?? [];
      return data
          .whereType<Map<String, dynamic>>()
          .map(BannerRow.fromJson)
          .toList();
    } catch (e) {
      debugPrint('Error fetching banners via API: $e');
      return [];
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
      debugPrint('Error fetching new arrivals via API: $e');
      return [];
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
      debugPrint('Error fetching best sellers via API: $e');
      return [];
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
      debugPrint('Error fetching promotions via API: $e');
      return [];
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
      debugPrint('Error fetching featured products via API: $e');
      return [];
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
      debugPrint('Error fetching trending products via API: $e');
      return [];
    }
  }

  /// Fetch minimum prices for different gender categories.
  Future<Map<String, double>> getGenderMinPrices() async {
    try {
      final response = await _dio.get('/api/home/gender-min-prices');
      final prices = response.data['prices'] as Map<String, dynamic>? ?? {};
      return prices.map((k, v) => MapEntry(k, (v as num).toDouble()));
    } catch (e) {
      debugPrint('Error fetching gender min prices via API: $e');
      return {};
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
      debugPrint('Error fetching top reviews via API: $e');
      return [];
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
      debugPrint('Error fetching featured vendors via API: $e');
      return [];
    }
  }
}
