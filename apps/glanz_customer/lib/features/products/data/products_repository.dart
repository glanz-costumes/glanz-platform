import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';

class ProductsRepository {
  final SupabaseClient _client;

  ProductsRepository(this._client);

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
  }) async {
    try {
      dynamic query = _client
          .from('products')
          .select(
            'id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, listing_mode, rating_average, rating_count, view_count, order_count, tags, categories!inner(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, stock_quantity, is_available, price, compare_at_price, color_id, color, size, style, material, image_url)',
          );

      // Base filters
      query = query.eq('is_active', true).eq('is_deleted', false);

      // Search – match web behaviour: name, description, short_description + category match
      if (searchQuery != null && searchQuery.isNotEmpty) {
        // Find categories whose name matches the query (like web does)
        final catResponse = await _client
            .from('categories')
            .select('id')
            .eq('is_active', true)
            .ilike('name', '%$searchQuery%');
        final matchingCatIds = (catResponse as List)
            .map((c) => c['id'] as String)
            .toList();

        String orFilter =
            'name.ilike.%$searchQuery%,description.ilike.%$searchQuery%,short_description.ilike.%$searchQuery%';
        if (matchingCatIds.isNotEmpty) {
          orFilter += ',category_id.in.(${matchingCatIds.join(",")})';
        }
        query = query.or(orFilter);
      }

      // Category
      if (categorySlug != null && categorySlug.isNotEmpty) {
        query = query.eq('categories.slug', categorySlug);
      }

      // Gender
      if (gender != null && gender.isNotEmpty) {
        query = query.overlaps('gender', [gender]);
      }

      // Price Range (Approximate, as price is in variants)
      // Note: Supabase complex filtering on joined tables can be tricky.
      // For exact price filtering, we might need a dedicated RPC or denormalized price column.
      // Here we filter on base_price as a proxy or if supported by schema.
      // Assuming base_price is on product.
      if (minPrice != null) {
        query = query.gte('base_price', minPrice);
      }
      if (maxPrice != null) {
        query = query.lte('base_price', maxPrice);
      }

      // Minimum Rating
      if (minRating != null) {
        query = query.gte('rating_average', minRating);
      }

      // Sorting
      switch (sortOrder) {
        case 'price_asc':
          query = query.order('base_price', ascending: true);
          break;
        case 'price_desc':
          query = query.order('base_price', ascending: false);
          break;
        case 'best_selling':
          query = query.order(
            'order_count',
            ascending: false,
          ); // Assuming order_count exists
          break;
        case 'newest':
        default:
          query = query.order('created_at', ascending: false);
          break;
      }

      // Pagination
      final from = page * limit;
      final to = from + limit - 1;
      query = query.range(from, to);

      final response = await query;
      final data = response as List<dynamic>? ?? [];

      return data
          .whereType<Map<String, dynamic>>()
          .map(ProductWithVariants.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<ProductWithVariants?> getProductBySlug(String slug) async {
    try {
      final response = await _client
          .from('products')
          .select(
            '*, categories(id, name, slug), vendors(store_name), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color_id, color, size, style, material, image_url)',
          )
          .eq('slug', slug)
          .maybeSingle();

      if (response == null) return null;

      return ProductWithVariants.fromJson(response);
    } catch (e, stack) {
      debugPrint('Error in getProductBySlug: $e');
      debugPrint(stack.toString());
      return null;
    }
  }

  Future<CategorySummary?> getCategoryBySlug(String slug) async {
    try {
      final response = await _client
          .from('categories')
          .select('id, name, slug, image_url, banner_url, description')
          .eq('slug', slug)
          .maybeSingle();

      if (response == null) return null;

      return CategorySummary.fromJson(response);
    } catch (_) {
      return null;
    }
  }

  Future<List<CategorySummary>> getSubcategories(String parentId) async {
    try {
      final response = await _client
          .from('categories')
          .select('id, name, slug, image_url')
          .eq('parent_id', parentId)
          .order('name');

      return (response as List)
          .map((e) => CategorySummary.fromJson(e))
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getFeaturedProducts({int limit = 8}) async {
    try {
      // Logic mirrors web: if no 'featured' products found, fallback to 'newest'
      // Since we don't have 'is_featured' filter in getProducts yet, we use 'newest'
      // as the default "featured" strategy for now.
      return getProducts(sortOrder: 'newest', limit: limit);
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getRelatedProducts({
    required String categoryId,
    required String excludeId,
    int limit = 4,
  }) async {
    try {
      final response = await _client
          .from('products')
          .select(
            'id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, rating_average, rating_count, view_count, order_count, tags, categories!inner(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
          )
          .eq('is_active', true)
          .eq('is_deleted', false)
          .eq('category_id', categoryId)
          .neq('id', excludeId)
          .limit(limit);

      return (response as List)
          .map((e) => ProductWithVariants.fromJson(e))
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductWithVariants>> getVendorProducts({
    required String vendorId,
    required String excludeId,
    int limit = 4,
  }) async {
    try {
      final response = await _client
          .from('products')
          .select(
            'id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, rating_average, rating_count, view_count, order_count, tags, categories!inner(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
          )
          .eq('is_active', true)
          .eq('is_deleted', false)
          .eq('vendor_id', vendorId)
          .neq('id', excludeId)
          .limit(limit);

      return (response as List)
          .map((e) => ProductWithVariants.fromJson(e))
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<List<ProductReview>> getProductReviews(String productId) async {
    try {
      // Assuming 'reviews' table exists based on web analysis
      final response = await _client
          .from('reviews')
          .select('*, users(full_name, avatar_url)')
          .eq('product_id', productId)
          .order('created_at', ascending: false);

      return (response as List).map((e) => ProductReview.fromJson(e)).toList();
    } catch (_) {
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
      final user = _client.auth.currentUser;
      if (user == null) return false;

      final reviewData = <String, dynamic>{
        'product_id': productId,
        'customer_id': user.id,
        'rating': rating,
        'title': title,
        'comment': comment,
        'is_approved': true, // Auto-approve for now like web code snippet
        'is_verified_purchase': orderId != null,
      };

      if (orderId != null) {
        reviewData['order_id'] = orderId;
      }

      if (images != null && images.isNotEmpty) {
        reviewData['images'] = images;
      }

      await _client
          .from('reviews')
          .upsert(
            reviewData,
            onConflict: orderId != null
                ? 'order_id, product_id, customer_id'
                : 'product_id, customer_id',
          );

      return true;
    } catch (e) {
      debugPrint('Error submitReview: $e');
      return false;
    }
  }
}
