import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/cart_models.dart';

class CartRepository {
  final SupabaseClient _client;

  CartRepository(this._client);

  // Fetch the active cart for the user
  Future<Cart?> getCart() async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return null;

    try {
      // 1. Get or create cart
      // We assume a 'carts' table exists.
      // If not exists, we might need to create one.
      // This query tries to find an open cart.
      final cartResponse = await _client
          .from('carts')
          .select('*, cart_items(*, product_variants(*, products(*)))')
          .eq('user_id', userId)
          .maybeSingle(); // fetch single cart

      if (cartResponse == null) {
        // Create a new cart if none exists
        final newCart = await _client
            .from('carts')
            .insert({'user_id': userId})
            .select()
            .single();

        // Return empty cart object
        return Cart(id: newCart['id'], userId: userId, items: []);
      }

      return Cart.fromJson(cartResponse);
    } catch (e) {
      // If error (e.g. table doesn't exist or network), rethrow or return null
      // For now we assume standard setup
      rethrow;
    }
  }

  // Add item to cart
  Future<void> addToCart({
    required String cartId,
    required String variantId,
    required int quantity,
  }) async {
    // Check if item already exists in cart, if so update quantity
    // Or we can use upsert if we have a constraint on (cart_id, variant_id)

    // First, check for existing item
    final existingItem = await _client
        .from('cart_items')
        .select()
        .eq('cart_id', cartId)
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
        'cart_id': cartId,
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

  Future<void> clearCart(String cartId) async {
    await _client.from('cart_items').delete().eq('cart_id', cartId);
  }
}
