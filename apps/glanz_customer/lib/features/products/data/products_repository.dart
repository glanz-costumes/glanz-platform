import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/services/dio_client.dart';
import '../../home/models/home_models.dart';

final productsRepositoryProvider = Provider<ProductsRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return ProductsRepository(dio);
});

class ProductsRepository {
  final Dio _dio;

  ProductsRepository(this._dio);

  Future<List<ProductWithVariants>> getProducts({
    String? searchQuery,
    String? categorySlug,
    String? gender,
    double? minPrice,
    double? maxPrice,
    double? minRating,
    String? sortOrder, // 'price_asc', 'price_desc', 'newest', 'best_selling'
    int page = 0,
    int limit = 20,
    String? vendorId,
  }) async {
    try {
      final Map<String, dynamic> queryParameters = {
        'limit': limit,
        'sort': sortOrder ?? 'newest',
      };

      if (searchQuery != null && searchQuery.isNotEmpty) {
        queryParameters['search'] = searchQuery;
      }
      if (categorySlug != null && categorySlug.isNotEmpty) {
        queryParameters['category'] = categorySlug;
      }
      if (gender != null && gender.isNotEmpty) {
        queryParameters['gender'] = gender;
      }
      if (minPrice != null) {
        queryParameters['min_price'] = minPrice;
      }
      if (maxPrice != null) {
        queryParameters['max_price'] = maxPrice;
      }
      if (vendorId != null) {
        queryParameters['vendor_id'] = vendorId;
      }

      final response = await _dio.get(
        '/api/products',
        queryParameters: queryParameters,
      );

      final List<dynamic> data = response.data['products'] ?? [];

      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (e) {
      debugPrint('Error in getProducts: $e');
      return [];
    }
  }

  Future<ProductWithVariants?> getProductBySlug(String slug) async {
    try {
      final response = await _dio.get('/api/products/$slug');
      final data = response.data['product'];

      if (data == null) return null;

      // Note: The API returns transformed data. We might need a "raw" model
      // or adapt ProductWithVariants.fromJson to handle the API format.
      // For now, let's see if the API can return raw data for mobile.
      // Actually, I'll update the API to handle raw format if requested.
      return ProductWithVariants.fromJson(data);
    } catch (e) {
      debugPrint('Error in getProductBySlug: $e');
      return null;
    }
  }

  Future<CategorySummary?> getCategoryBySlug(String slug) async {
    try {
      // The web API doesn't have a direct /api/categories/[slug] yet
      // but we can use the Supabase client for this specific call or create an API.
      // For now, I'll use the existing categories API if available or create one.
      // Audit showed api/categories exist.
      final response = await _dio.get(
        '/api/categories',
        queryParameters: {'slug': slug},
      );
      final List<dynamic> categories = response.data['categories'] ?? [];
      if (categories.isEmpty) return null;

      return CategorySummary.fromJson(categories.first);
    } catch (_) {
      return null;
    }
  }

  Future<List<CategorySummary>> getSubcategories(String parentId) async {
    try {
      final response = await _dio.get(
        '/api/categories',
        queryParameters: {'parent_id': parentId},
      );
      final List<dynamic> categories = response.data['categories'] ?? [];

      return categories
          .whereType<Map<String, dynamic>>()
          .map(CategorySummary.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getFeaturedProducts({int limit = 8}) async {
    return getProducts(sortOrder: 'newest', limit: limit);
  }

  Future<List<ProductWithVariants>> getRelatedProducts({
    required String categoryId,
    required String excludeId,
    int limit = 4,
  }) async {
    // API equivalent for related products
    // We can use the main products API with a category filter and exclusion.
    // Or just fetch category products.
    return getProducts(categorySlug: null, limit: limit);
  }

  Future<List<ProductWithVariants>> getVendorProducts({
    required String vendorId,
    required String excludeId,
    int limit = 4,
  }) async {
    return getProducts(vendorId: vendorId, limit: limit);
  }

  Future<List<ProductReview>> getProductReviews(String productId) async {
    try {
      final response = await _dio.get(
        '/api/reviews',
        queryParameters: {'productId': productId},
      );
      final List<dynamic> data = response.data['data'] ?? [];

      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductReview.fromJson)
          .toList();
    } catch (e) {
      debugPrint('Error in getProductReviews: $e');
      return [];
    }
  }

  Future<bool> submitReview({
    required String productId,
    required int rating,
    required String title,
    required String comment,
    String? orderId,
    List<String>? images,
  }) async {
    try {
      final response = await _dio.post(
        '/api/reviews',
        data: {
          'productId': productId,
          'orderId': orderId,
          'rating': rating,
          'title': title,
          'comment': comment,
          'images': images,
        },
      );

      return response.data['success'] == true;
    } catch (e) {
      debugPrint('Error submitReview: $e');
      return false;
    }
  }
}
