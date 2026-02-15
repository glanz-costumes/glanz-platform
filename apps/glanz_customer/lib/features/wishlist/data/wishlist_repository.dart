import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';

final wishlistRepositoryProvider = Provider<WishlistRepository>((ref) {
  return WishlistRepository(Supabase.instance.client);
});

class WishlistRepository {
  final SupabaseClient _client;

  WishlistRepository(this._client);

  /// Fetch all wishlist items for current user with full product data.
  Future<List<ProductWithVariants>> getWishlistItems() async {
    final user = _client.auth.currentUser;
    if (user == null) return [];

    try {
      final response = await _client
          .from('wishlists')
          .select('''
            product_id,
            product:products(
              id, name, slug, base_price, compare_at_price, 
              primary_image_url, image_urls, created_at, 
              rating_average, rating_count,
              categories(id, name, slug),
              product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)),
              product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)
            )
          ''')
          .eq('user_id', user.id)
          .order('created_at', ascending: false);

      final items = <ProductWithVariants>[];
      for (final row in (response as List)) {
        final productData = row['product'];
        if (productData != null && productData is Map<String, dynamic>) {
          items.add(ProductWithVariants.fromJson(productData));
        }
      }
      return items;
    } catch (e) {
      debugPrint('Error fetching wishlist: $e');
      return [];
    }
  }

  /// Get all wishlist product IDs for fast lookup.
  Future<Set<String>> getWishlistProductIds() async {
    final user = _client.auth.currentUser;
    if (user == null) return {};

    try {
      final response = await _client
          .from('wishlists')
          .select('product_id')
          .eq('user_id', user.id);

      return (response as List)
          .map((row) => row['product_id'] as String)
          .toSet();
    } catch (e) {
      debugPrint('Error fetching wishlist IDs: $e');
      return {};
    }
  }

  /// Add product to wishlist.
  Future<bool> addToWishlist(String productId, {String? colorId}) async {
    final user = _client.auth.currentUser;
    if (user == null) return false;

    try {
      await _client.from('wishlists').insert({
        'user_id': user.id,
        'product_id': productId,
        if (colorId != null) 'product_color_id': colorId,
      });
      return true;
    } catch (e) {
      debugPrint('Error adding to wishlist: $e');
      return false;
    }
  }

  /// Remove product from wishlist.
  Future<bool> removeFromWishlist(String productId) async {
    final user = _client.auth.currentUser;
    if (user == null) return false;

    try {
      await _client
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);
      return true;
    } catch (e) {
      debugPrint('Error removing from wishlist: $e');
      return false;
    }
  }

  /// Check if a product is in the wishlist.
  Future<bool> isInWishlist(String productId) async {
    final user = _client.auth.currentUser;
    if (user == null) return false;

    try {
      final response = await _client
          .from('wishlists')
          .select('product_id')
          .eq('user_id', user.id)
          .eq('product_id', productId)
          .maybeSingle();
      return response != null;
    } catch (_) {
      return false;
    }
  }
}
