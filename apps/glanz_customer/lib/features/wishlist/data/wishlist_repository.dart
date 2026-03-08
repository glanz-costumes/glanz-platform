import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart' as sb;

import '../../../core/services/dio_client.dart';
import '../../home/models/home_models.dart';

final wishlistRepositoryProvider = Provider<WishlistRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return WishlistRepository(dio);
});

class WishlistRepository {
  final Dio _dio;

  WishlistRepository(this._dio);

  /// Fetch all wishlist items for current user with full product data.
  Future<List<ProductWithVariants>> getWishlistItems() async {
    try {
      final response = await _dio.get(
        '/api/wishlist/items',
        queryParameters: {'raw': 'true'},
      );

      final List<dynamic> itemsData = response.data['items'] ?? [];
      return itemsData
          .map((json) => ProductWithVariants.fromJson(json))
          .toList();
    } catch (e) {
      debugPrint(
        'Error fetching wishlist via API, falling back to Supabase: $e',
      );
      try {
        final user = sb.Supabase.instance.client.auth.currentUser;
        if (user == null) return [];

        final data = await sb.Supabase.instance.client
            .from('wishlists')
            .select('*, product:products!inner(*, product_variants(*))')
            .eq('user_id', user.id);

        final items = data as List;
        return items.map<ProductWithVariants>((row) {
          final product = row['product'] as Map<String, dynamic>;
          return ProductWithVariants.fromJson(product);
        }).toList();
      } catch (fallbackError) {
        debugPrint(
          'Supabase fallback error for wishlist items: $fallbackError',
        );
        return [];
      }
    }
  }

  /// Get all wishlist product IDs for fast lookup.
  Future<Set<String>> getWishlistProductIds() async {
    try {
      // Use the standard (non-raw) endpoint to get simplified items
      final response = await _dio.get('/api/wishlist/items');
      final List<dynamic> items = response.data['items'] ?? [];

      return items.map((row) => row['productId'] as String).toSet();
    } catch (e) {
      debugPrint(
        'Error fetching wishlist IDs via API, falling back to Supabase: $e',
      );
      try {
        final user = sb.Supabase.instance.client.auth.currentUser;
        if (user == null) return {};

        final data = await sb.Supabase.instance.client
            .from('wishlists')
            .select('product_id')
            .eq('user_id', user.id);

        return (data as List).map((row) => row['product_id'] as String).toSet();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for wishlist IDs: $fallbackError');
        return {};
      }
    }
  }

  /// Add product to wishlist.
  Future<bool> addToWishlist(String productId, {String? colorId}) async {
    try {
      final response = await _dio.post(
        '/api/wishlist/items',
        data: {'productId': productId, if (colorId != null) 'colorId': colorId},
      );
      return response.data['success'] == true;
    } catch (e) {
      debugPrint(
        'Error adding to wishlist via API, trying Supabase direct: $e',
      );
      try {
        final user = sb.Supabase.instance.client.auth.currentUser;
        if (user == null) return false;

        // Use insert instead of upsert to avoid missing unique constraint errors
        // Web uses insert as well.
        await sb.Supabase.instance.client.from('wishlists').insert({
          'user_id': user.id,
          'product_id': productId,
          if (colorId != null) 'product_color_id': colorId,
        });

        return true;
      } catch (fallbackError) {
        debugPrint(
          'Supabase direct error for adding to wishlist: $fallbackError',
        );
        return false;
      }
    }
  }

  /// Remove product from wishlist.
  Future<bool> removeFromWishlist(String productId, {String? colorId}) async {
    try {
      final response = await _dio.delete(
        '/api/wishlist/items',
        queryParameters: {
          'productId': productId,
          if (colorId != null) 'colorId': colorId,
        },
      );
      return response.data['success'] == true;
    } catch (e) {
      debugPrint(
        'Error removing from wishlist via API, trying Supabase direct: $e',
      );
      try {
        final user = sb.Supabase.instance.client.auth.currentUser;
        if (user == null) return false;

        var query = sb.Supabase.instance.client
            .from('wishlists')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId);

        if (colorId != null) {
          query = query.eq('product_color_id', colorId);
        } else {
          query = query.filter('product_color_id', 'is', null);
        }

        await query;
        return true;
      } catch (fallbackError) {
        debugPrint(
          'Supabase direct error for removing from wishlist: $fallbackError',
        );
        return false;
      }
    }
  }

  /// Check if a product is in the wishlist.
  Future<bool> isInWishlist(String productId, {String? colorId}) async {
    try {
      final ids = await getWishlistProductIds();
      return ids.contains(productId);
    } catch (_) {
      return false;
    }
  }
}
