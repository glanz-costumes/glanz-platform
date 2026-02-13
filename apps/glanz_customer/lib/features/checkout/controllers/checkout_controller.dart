import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../cart/controllers/cart_controller.dart';
import '../data/checkout_repository.dart';
import '../models/order_models.dart';

final checkoutRepositoryProvider = Provider<CheckoutRepository>((ref) {
  return CheckoutRepository(Supabase.instance.client);
});

final checkoutControllerProvider =
    AsyncNotifierProvider<CheckoutController, void>(CheckoutController.new);

class CheckoutController extends AsyncNotifier<void> {
  late CheckoutRepository _repository;

  @override
  Future<void> build() async {
    _repository = ref.watch(checkoutRepositoryProvider);
  }

  Future<void> placeOrder({
    required OrderAddress address,
    required String paymentMethod,
  }) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      final cartState = ref.read(cartControllerProvider).asData?.value;
      if (cartState == null || cartState.items.isEmpty) {
        throw Exception('Cart is empty or not loaded');
      }

      final input = OrderInput(
        userId: cartState.userId,
        address: address,
        paymentMethod: paymentMethod,
      );

      await _repository.createOrder(input);

      // Refresh cart (which should now be empty)
      ref.invalidate(cartControllerProvider);
    });
  }
}
