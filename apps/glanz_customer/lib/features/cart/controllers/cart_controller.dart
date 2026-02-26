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
    final cart = state.value;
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
    // Optimistic update: modify local state immediately (no loading flicker)
    final current = state.value;
    if (current != null) {
      if (quantity <= 0) {
        // Treat as remove
        final updatedItems = current.items
            .where((i) => i.id != itemId)
            .toList();
        state = AsyncValue.data(current.copyWith(items: updatedItems));
      } else {
        final updatedItems = current.items.map((i) {
          return i.id == itemId ? i.copyWith(quantity: quantity) : i;
        }).toList();
        state = AsyncValue.data(current.copyWith(items: updatedItems));
      }
    }

    // Sync with server in the background
    try {
      await _repository.updateQuantity(itemId: itemId, quantity: quantity);
      // Silently refresh to get canonical server state
      final fresh = await _fetchCart();
      if (fresh != null) state = AsyncValue.data(fresh);
    } catch (e) {
      // Rollback to server state on error
      final rollback = await _fetchCart();
      state = AsyncValue.data(rollback);
    }
  }

  Future<void> removeItem(String itemId) async {
    // Optimistic update: remove item locally first
    final current = state.value;
    if (current != null) {
      final updatedItems = current.items.where((i) => i.id != itemId).toList();
      state = AsyncValue.data(current.copyWith(items: updatedItems));
    }

    // Sync with server in the background
    try {
      await _repository.removeFromCart(itemId);
      final fresh = await _fetchCart();
      if (fresh != null) state = AsyncValue.data(fresh);
    } catch (e) {
      // Rollback on error
      final rollback = await _fetchCart();
      state = AsyncValue.data(rollback);
    }
  }

  Future<void> clear() async {
    final current = state.value;
    if (current == null) return;

    // Optimistic: empty locally
    state = AsyncValue.data(Cart(userId: current.userId, items: []));

    try {
      await _repository.clearCart(current.userId);
      // Ensure it's officially empty
      state = const AsyncValue.data(null);
      // Force reload to get definitive null state from server
      ref.invalidateSelf();
    } catch (e) {
      // Rollback on error
      final rollback = await _fetchCart();
      state = AsyncValue.data(rollback);
    }
  }
}
