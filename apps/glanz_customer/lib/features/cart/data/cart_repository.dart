import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/cart_models.dart';

class CartRepository {
  final Dio _dio;
  final SupabaseClient _supabase = Supabase.instance.client;

  CartRepository(this._dio);

  // Fetch the items for the user's cart
  Future<Cart?> getCart() async {
    try {
      final response = await _dio.get('/api/cart');
      final List<dynamic> cartItems = response.data['cart_items'] ?? [];
      return Cart.fromJson('', cartItems);
    } catch (e) {
      debugPrint('Error fetching cart via API, falling back to Supabase: $e');
      try {
        final user = _supabase.auth.currentUser;
        if (user == null) return null;

        final data = await _supabase
            .from('cart_items')
            .select(
              '*, product_variants(*, products(*, vendors(id, store_name), product_colors(*, product_color_images(*))))',
            )
            .eq('user_id', user.id);

        return Cart.fromJson(user.id, data as List);
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for getCart: $fallbackError');
        return null;
      }
    }
  }

  // Add item to cart
  Future<void> addToCart({
    required String userId,
    required String productId,
    required String variantId,
    required int quantity,
  }) async {
    try {
      await _dio.post(
        '/api/cart',
        data: {
          'product_id': productId,
          'variant_id': variantId,
          'quantity': quantity,
        },
      );
    } catch (e) {
      debugPrint('Error adding to cart via API, falling back to Supabase: $e');
      try {
        // Check for existing item
        final existingItem = await _supabase
            .from('cart_items')
            .select()
            .eq('user_id', userId)
            .eq('variant_id', variantId)
            .maybeSingle();

        if (existingItem != null) {
          final newQuantity = (existingItem['quantity'] as int) + quantity;
          await _supabase
              .from('cart_items')
              .update({'quantity': newQuantity})
              .eq('id', existingItem['id']);
        } else {
          await _supabase.from('cart_items').insert({
            'user_id': userId,
            'product_id': productId,
            'variant_id': variantId,
            'quantity': quantity,
          });
        }
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for addToCart: $fallbackError');
        rethrow;
      }
    }
  }

  Future<void> updateQuantity({
    required String itemId,
    required int quantity,
  }) async {
    try {
      if (quantity <= 0) {
        await removeFromCart(itemId);
      } else {
        await _dio.put('/api/cart/$itemId', data: {'quantity': quantity});
      }
    } catch (e) {
      debugPrint(
        'Error updating quantity via API, falling back to Supabase: $e',
      );
      try {
        if (quantity <= 0) {
          await _supabase.from('cart_items').delete().eq('id', itemId);
        } else {
          await _supabase
              .from('cart_items')
              .update({'quantity': quantity})
              .eq('id', itemId);
        }
      } catch (fallbackError) {
        debugPrint(
          'Supabase fallback error for updateQuantity: $fallbackError',
        );
        rethrow;
      }
    }
  }

  Future<void> removeFromCart(String itemId) async {
    try {
      await _dio.delete('/api/cart/$itemId');
    } catch (e) {
      debugPrint(
        'Error removing from cart via API, falling back to Supabase: $e',
      );
      try {
        await _supabase.from('cart_items').delete().eq('id', itemId);
      } catch (fallbackError) {
        debugPrint(
          'Supabase fallback error for removeFromCart: $fallbackError',
        );
        rethrow;
      }
    }
  }

  Future<void> clearCart(String userId) async {
    try {
      await _dio.delete('/api/cart');
    } catch (e) {
      debugPrint('Error clearing cart via API, falling back to Supabase: $e');
      try {
        await _supabase.from('cart_items').delete().eq('user_id', userId);
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for clearCart: $fallbackError');
        rethrow;
      }
    }
  }
}
