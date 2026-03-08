import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../home/models/home_models.dart';
import '../data/wishlist_repository.dart';

/// Global wishlist state: Set of product IDs that are wishlisted.
/// This enables instant heart-state checks across the app.
final wishlistIdsProvider = NotifierProvider<WishlistIdsNotifier, Set<String>>(
  WishlistIdsNotifier.new,
);

class WishlistIdsNotifier extends Notifier<Set<String>> {
  @override
  Set<String> build() => {};

  /// Load wishlist IDs from DB (call on app start / auth change).
  Future<void> loadWishlist() async {
    final repo = ref.read(wishlistRepositoryProvider);
    final ids = await repo.getWishlistProductIds();
    state = ids;
  }

  /// Toggle wishlist for a product (optimistic update).
  Future<bool> toggleWishlist(String productId) async {
    final repo = ref.read(wishlistRepositoryProvider);
    final isCurrentlyWishlisted = state.contains(productId);

    // Optimistic update
    if (isCurrentlyWishlisted) {
      state = {...state}..remove(productId);
    } else {
      state = {...state, productId};
    }

    // DB call
    bool success;
    if (isCurrentlyWishlisted) {
      success = await repo.removeFromWishlist(productId);
    } else {
      success = await repo.addToWishlist(productId);
    }

    // Revert on failure
    if (!success) {
      if (isCurrentlyWishlisted) {
        state = {...state, productId};
      } else {
        state = {...state}..remove(productId);
      }
    }

    return success;
  }

  bool isWishlisted(String productId) => state.contains(productId);
}

/// Provider that fetches full wishlist items with product data.
final wishlistItemsProvider =
    FutureProvider.autoDispose<List<ProductWithVariants>>((ref) async {
      // Re-fetch when wishlist IDs change
      ref.watch(wishlistIdsProvider);
      final repo = ref.read(wishlistRepositoryProvider);
      return repo.getWishlistItems();
    });

/// Helper to initialize wishlist on auth state change.
void initWishlistOnAuth(WidgetRef ref) {
  debugPrint('Initializing wishlist...');
  ref.read(wishlistIdsProvider.notifier).loadWishlist();
}
