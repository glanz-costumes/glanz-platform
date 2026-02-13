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
  late final CartRepository _repository;

  @override
  Future<Cart?> build() async {
    _repository = ref.read(cartRepositoryProvider);
    return _fetchCart();
  }

  Future<Cart?> _fetchCart() async {
    return _repository.getCart();
  }

  // Actions
  Future<void> addItem({
    required String variantId,
    required int quantity,
  }) async {
    final cart = state.asData?.value;
    if (cart == null) return; // Should probably ensure cart exists first

    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      await _repository.addToCart(
        cartId: cart.id,
        variantId: variantId,
        quantity: quantity,
      );
      // Reload to reflect changes (and get updated totals/product info)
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
      return _fetchCart();
    });
  }
}
