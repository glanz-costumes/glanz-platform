import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/cart_models.dart';

class CartRepository {
  final SupabaseClient _client;

  CartRepository(this._client);

  // Fetch the items for the user's cart
  Future<Cart?> getCart() async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return null;

    try {
      final cartItems = await _client
          .from('cart_items')
          .select(
            '*, product_variants(*, products(*, vendors(id, store_name), product_colors(*, product_color_images(*))))',
          )
          .eq('user_id', userId);

      return Cart.fromJson(userId, cartItems);
    } catch (e) {
      rethrow;
    }
  }

  // Add item to cart
  Future<void> addToCart({
    required String userId,
    required String productId,
    required String variantId,
    required int quantity,
  }) async {
    // First, check for existing item
    final existingItem = await _client
        .from('cart_items')
        .select()
        .eq('user_id', userId)
        .eq('variant_id', variantId)
        .maybeSingle();

    if (existingItem != null) {
      final newQuantity = (existingItem['quantity'] as int) + quantity;
      await _client
          .from('cart_items')
          .update({'quantity': newQuantity})
          .eq('id', existingItem['id']);
    } else {
      await _client.from('cart_items').insert({
        'user_id': userId,
        'product_id': productId,
        'variant_id': variantId,
        'quantity': quantity,
      });
    }
  }

  Future<void> updateQuantity({
    required String itemId,
    required int quantity,
  }) async {
    if (quantity <= 0) {
      await removeFromCart(itemId);
    } else {
      await _client
          .from('cart_items')
          .update({'quantity': quantity})
          .eq('id', itemId);
    }
  }

  Future<void> removeFromCart(String itemId) async {
    await _client.from('cart_items').delete().eq('id', itemId);
  }

  Future<void> clearCart(String userId) async {
    await _client.from('cart_items').delete().eq('user_id', userId);
  }
}
