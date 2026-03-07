import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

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
      debugPrint('Error fetching wishlist: $e');
      return [];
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
      debugPrint('Error fetching wishlist IDs: $e');
      return {};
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
      debugPrint('Error adding to wishlist: $e');
      return false;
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
      debugPrint('Error removing from wishlist: $e');
      return false;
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
