import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/services/dio_client.dart';
import '../../home/models/home_models.dart';

final productsRepositoryProvider = Provider<ProductsRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return ProductsRepository(dio);
});

class ProductsRepository {
  final Dio _dio;
  final SupabaseClient _supabase = Supabase.instance.client;

  ProductsRepository(this._dio);

  Future<List<ProductWithVariants>> getProducts({
    String? searchQuery,
    String? categorySlug,
    List<String>? genders,
    List<String>? ageGroups,
    List<String>? categorySlugs,
    double? minPrice,
    double? maxPrice,
    double? minRating,
    String? sortOrder, // 'price_asc', 'price_desc', 'newest', 'best_selling'
    int page = 0,
    int limit = 20,
    String? vendorId,
    String? excludeId,
    String? categoryId,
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
      if (categorySlugs != null && categorySlugs.isNotEmpty) {
        queryParameters['category'] = categorySlugs;
      }
      if (genders != null && genders.isNotEmpty) {
        queryParameters['gender'] = genders;
      }
      if (ageGroups != null && ageGroups.isNotEmpty) {
        queryParameters['age_group'] = ageGroups;
      }
      if (minPrice != null) {
        queryParameters['min_price'] = minPrice;
      }
      if (maxPrice != null) {
        queryParameters['max_price'] = maxPrice;
      }
      if (minRating != null) {
        queryParameters['min_rating'] = minRating;
      }
      if (vendorId != null) {
        queryParameters['vendor_id'] = vendorId;
      }
      if (excludeId != null) {
        queryParameters['exclude_id'] = excludeId;
      }
      if (categoryId != null) {
        queryParameters['category_id'] = categoryId;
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
      debugPrint('Error getProducts via API, falling back to Supabase: $e');
      try {
        dynamic query = _supabase
            .from('products')
            .select(
              '*, categories!inner(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)',
            );

        query = query.eq('is_active', true).eq('is_deleted', false);
        query = query
            .eq('product_variants.is_available', true)
            .gt('product_variants.stock_quantity', 0);

        if (searchQuery != null && searchQuery.isNotEmpty) {
          query = query.ilike('name', '%$searchQuery%');
        }
        if (categorySlug != null && categorySlug.isNotEmpty) {
          query = query.eq('categories.slug', categorySlug);
        }
        if (categorySlugs != null && categorySlugs.isNotEmpty) {
          query = query.in_('categories.slug', categorySlugs);
        }
        if (genders != null && genders.isNotEmpty) {
          query = query.overlaps('gender', genders);
        }
        if (ageGroups != null && ageGroups.isNotEmpty) {
          query = query.overlaps('age_group', ageGroups);
        }
        if (minPrice != null) {
          query = query.gte('base_price', minPrice);
        }
        if (maxPrice != null) {
          query = query.lte('base_price', maxPrice);
        }
        if (vendorId != null) {
          query = query.eq('vendor_id', vendorId);
        }
        if (excludeId != null) {
          query = query.neq('id', excludeId);
        }
        if (categoryId != null) {
          query = query.eq('category_id', categoryId);
        }

        switch (sortOrder) {
          case 'price_asc':
            query = query.order('base_price', ascending: true);
            break;
          case 'price_desc':
            query = query.order('base_price', ascending: false);
            break;
          case 'best_selling':
            query = query.order('order_count', ascending: false);
            break;
          case 'most_viewed':
            query = query.order('view_count', ascending: false);
            break;
          case 'newest':
          default:
            query = query.order('created_at', ascending: false);
        }

        final data = await query.limit(limit);
        return (data as List)
            .map((e) => ProductWithVariants.fromJson(e))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for getProducts: $fallbackError');
        return [];
      }
    }
  }

  Future<ProductWithVariants?> getProductBySlug(String slug) async {
    try {
      final response = await _dio.get('/api/products/$slug');
      final data = response.data['product'];

      if (data == null) return null;
      return ProductWithVariants.fromJson(data);
    } catch (e) {
      debugPrint(
        'Error getProductBySlug via API, falling back to Supabase: $e',
      );
      try {
        final data = await _supabase
            .from('products')
            .select(
              '*, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, color_id, stock_quantity, is_available, price, compare_at_price, color, size)',
            )
            .eq('slug', slug)
            .eq('is_active', true)
            .eq('is_deleted', false)
            .maybeSingle();

        if (data == null) return null;
        return ProductWithVariants.fromJson(data);
      } catch (fallbackError) {
        debugPrint(
          'Supabase fallback error for getProductBySlug: $fallbackError',
        );
        return null;
      }
    }
  }

  Future<CategorySummary?> getCategoryBySlug(String slug) async {
    try {
      final response = await _dio.get(
        '/api/categories',
        queryParameters: {'slug': slug},
      );
      print(
        'DEBUG: ProductsRepository.getCategoryBySlug - slug: $slug, response items: ${(response.data['categories'] as List?)?.length}',
      );
      final List<dynamic> categories = response.data['categories'] ?? [];
      if (categories.isEmpty) {
        // Fallback to Supabase if API returns empty for this slug
        return _getCategoryBySlugFromSupabase(slug);
      }

      // Find the specific category matching the slug
      final categoryJson = categories.firstWhere(
        (c) => c['slug'] == slug,
        orElse: () => categories.first,
      );

      final category = CategorySummary.fromJson(categoryJson);
      print(
        'DEBUG: ProductsRepository.getCategoryBySlug - returning matching category: ${category.name} (slug: ${category.slug})',
      );
      return category;
    } catch (e) {
      print(
        'DEBUG: ProductsRepository.getCategoryBySlug - error: $e. Falling back to Supabase.',
      );
      return _getCategoryBySlugFromSupabase(slug);
    }
  }

  Future<CategorySummary?> _getCategoryBySlugFromSupabase(String slug) async {
    try {
      final data = await _supabase
          .from('categories')
          .select(
            'id, name, slug, description, image_url, banner_url, parent_id',
          )
          .eq('slug', slug)
          .eq('is_active', true)
          .maybeSingle();

      if (data == null) return null;
      return CategorySummary.fromJson(data);
    } catch (e) {
      print(
        'DEBUG: ProductsRepository._getCategoryBySlugFromSupabase - error: $e',
      );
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
    return getProducts(
      categoryId: categoryId,
      excludeId: excludeId,
      limit: limit,
    );
  }

  Future<List<ProductWithVariants>> getVendorProducts({
    required String vendorId,
    required String excludeId,
    int limit = 4,
  }) async {
    return getProducts(vendorId: vendorId, excludeId: excludeId, limit: limit);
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
      debugPrint(
        'Error getProductReviews via API, falling back to Supabase: $e',
      );
      try {
        final data = await _supabase
            .from('reviews')
            .select('*, users(full_name, avatar_url)')
            .eq('product_id', productId)
            .eq('is_approved', true)
            .order('created_at', ascending: false);

        return (data as List)
            .map((e) => ProductReview.fromJson(e as Map<String, dynamic>))
            .toList();
      } catch (fallbackError) {
        debugPrint(
          'Supabase fallback error for getProductReviews: $fallbackError',
        );
        return [];
      }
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
