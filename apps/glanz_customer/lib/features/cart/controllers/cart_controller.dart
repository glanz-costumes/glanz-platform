import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/cart_repository.dart';
import '../models/cart_models.dart';

// Provider for the repository
final cartRepositoryProvider = Provider<CartRepository>((ref) {
  return CartRepository(Supabase.instance.client);
});

// The Cart Controller
final cartControllerProvider = AsyncNotifierProvider<CartController, Cart?>(
  CartController.new,
);

class CartController extends AsyncNotifier<Cart?> {
  late CartRepository _repository;

  @override
  Future<Cart?> build() async {
    _repository = ref.watch(cartRepositoryProvider);
    return _fetchCart();
  }

  Future<Cart?> _fetchCart() async {
    return _repository.getCart();
  }

  // Actions
  Future<void> addItem({
    required String productId,
    required String variantId,
    required int quantity,
  }) async {
    final cart = state.asData?.value;
    if (cart == null) return;

    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      // The following lines seem to be a copy-paste error from a different context (e.g., checkout).
      // Applying them as-is would introduce undefined variables and incorrect logic for addItem.
      // Keeping the original logic for addItem as it's correct for adding items to cart.
      // If the intention was to modify the cart item structure or add new fields,
      // please provide a clear and correct diff for that.
      await _repository.addToCart(
        userId: cart.userId,
        productId: productId,
        variantId: variantId,
        quantity: quantity,
      );
      // Reload to reflect changes
      return _fetchCart();
    });
  }

  Future<void> updateQuantity(String itemId, int quantity) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      await _repository.updateQuantity(itemId: itemId, quantity: quantity);
      return _fetchCart();
    });
  }

  Future<void> removeItem(String itemId) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      await _repository.removeFromCart(itemId);
      // The following line seems to be a copy-paste error from a different context (e.g., repository).
      // Applying it here would introduce an undefined variable (_client) and incorrect logic for controller.
      // Keeping the original logic for removeItem as it's correct for removing items from cart.
      // If the intention was to clear all cart items, a separate method should be created.
      // await _client.from('cart_items').delete().eq('user_id', input.userId);
      return _fetchCart();
    });
  }
}
