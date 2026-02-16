import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../cart/controllers/cart_controller.dart';
import '../data/checkout_repository.dart';
import '../data/payment_service.dart';
import '../models/order_models.dart';

final checkoutRepositoryProvider = Provider<CheckoutRepository>((ref) {
  return CheckoutRepository(Supabase.instance.client);
});

final checkoutControllerProvider =
    AsyncNotifierProvider<CheckoutController, void>(CheckoutController.new);

class CheckoutController extends AsyncNotifier<void> {
  late CheckoutRepository _repository;
  late PaymentService _paymentService;

  /// Stores the last successful order result for navigation to confirmation.
  OrderResult? lastOrderResult;

  @override
  Future<void> build() async {
    _repository = ref.watch(checkoutRepositoryProvider);
    _paymentService = ref.watch(paymentServiceProvider);
  }

  /// Place an order. For Razorpay, creates order → opens payment → verifies.
  /// For COD, creates order directly as 'placed'.
  Future<void> placeOrder({
    required OrderAddress address,
    required String paymentMethod,
    String? shippingAddressId,
  }) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      final cartState = ref.read(cartControllerProvider).asData?.value;
      if (cartState == null || cartState.items.isEmpty) {
        throw Exception('Cart is empty or not loaded');
      }

      // 1. Create order via atomic RPC
      final orderResult = await _repository.createOrder(
        cart: cartState,
        address: address,
        paymentMethod: paymentMethod,
        shippingAddressId: shippingAddressId,
      );

      // 2. If Razorpay, process payment
      if (paymentMethod == 'razorpay') {
        await _processRazorpayPayment(orderResult, address);
      }

      // 3. Store result for confirmation screen
      lastOrderResult = orderResult;

      // 4. Refresh cart (now empty)
      ref.invalidate(cartControllerProvider);
    });
  }

  Future<void> _processRazorpayPayment(
    OrderResult orderResult,
    OrderAddress address,
  ) async {
    final user = Supabase.instance.client.auth.currentUser;
    final subtotal =
        ref.read(cartControllerProvider).asData?.value?.calculatedTotal ?? 0;
    final total = subtotal >= 1999 ? subtotal : subtotal + 99;

    // Create Razorpay order via Edge Function
    final razorpayOrderId = await _paymentService.createRazorpayOrder(
      amount: total,
      receipt: orderResult.orderId,
    );

    // Open Razorpay checkout
    final paymentResult = await _paymentService.openCheckout(
      razorpayOrderId: razorpayOrderId,
      amount: total,
      customerName: address.fullName,
      customerEmail: user?.email ?? '',
      customerPhone: address.phone,
      orderId: orderResult.orderNumber,
    );

    if (!paymentResult.success) {
      throw Exception(
        paymentResult.errorMessage ?? 'Payment was not completed',
      );
    }

    // Verify payment via Edge Function
    final verified = await _paymentService.verifyPayment(
      razorpayOrderId: paymentResult.razorpayOrderId!,
      razorpayPaymentId: paymentResult.razorpayPaymentId!,
      razorpaySignature: paymentResult.razorpaySignature!,
      orderId: orderResult.orderId,
    );

    if (!verified) {
      throw Exception('Payment verification failed. Please contact support.');
    }
  }
}
