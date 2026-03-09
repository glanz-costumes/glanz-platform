import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../cart/controllers/cart_controller.dart';
import '../../orders/data/email_service.dart';
import '../data/checkout_repository.dart';
import '../data/payment_service.dart';
import '../models/order_models.dart';

final checkoutRepositoryProvider = Provider<CheckoutRepository>((ref) {
  return CheckoutRepository();
});

final checkoutControllerProvider =
    AsyncNotifierProvider<CheckoutController, void>(CheckoutController.new);

class CheckoutException implements Exception {
  final String message;
  final bool isCancelled;

  CheckoutException(this.message, {this.isCancelled = false});

  @override
  String toString() => message;
}

class CheckoutController extends AsyncNotifier<void> {
  late CheckoutRepository _repository;
  late PaymentService _paymentService;
  late EmailService _emailService;

  /// Unique key for the current checkout session to prevent duplicate orders on retry.
  String? _currentIdempotencyKey;

  /// Stores the last successful order result for navigation to confirmation.
  OrderResult? lastOrderResult;

  @override
  Future<void> build() async {
    _repository = ref.watch(checkoutRepositoryProvider);
    _paymentService = ref.watch(paymentServiceProvider);
    _emailService = ref.watch(emailServiceProvider);

    // Initialize a new session key
    _currentIdempotencyKey = DateTime.now().millisecondsSinceEpoch.toString();
  }

  /// Place an order. Creates order → opens Razorpay payment → verifies.
  Future<void> placeOrder({
    required OrderAddress address,
    required String paymentMethod,
    required double shippingAmount,
    required double totalAmount,
    String? shippingAddressId,
  }) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      final cartState = ref.read(cartControllerProvider).value;
      if (cartState == null || cartState.items.isEmpty) {
        throw CheckoutException('Cart is empty or not loaded');
      }

      if (shippingAddressId == null) {
        throw CheckoutException('Please select a shipping address');
      }

      // 1. Create order via database RPC
      final orderResult = await _repository.createOrder(
        cart: cartState,
        shippingAddressId: shippingAddressId,
        paymentMethod: paymentMethod.toLowerCase(), // e.g. 'razorpay'
        customerNotes: null,
        idempotencyKey: _currentIdempotencyKey,
      );

      // 2. Process Razorpay payment
      // Total amount is passed here for Razorpay UI, but the order is already created on server
      await _processRazorpayPayment(orderResult, address, totalAmount);

      // 3. SUCCESS: Clear cart (both server and local)
      await ref.read(cartControllerProvider.notifier).clear();

      // 4. Reset checkout session
      _currentIdempotencyKey = DateTime.now().millisecondsSinceEpoch.toString();
      lastOrderResult = orderResult;
    });
  }

  Future<void> _processRazorpayPayment(
    OrderResult orderResult,
    OrderAddress address,
    double total,
  ) async {
    final user = Supabase.instance.client.auth.currentUser;

    // 2. Process Razorpay payment
    // razorpayOrderId is now returned directly from the order creation API
    final razorpayOrderId = orderResult.razorpayOrderId;
    if (razorpayOrderId == null) {
      throw CheckoutException('Failed to initialize payment gateway.');
    }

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
      throw CheckoutException(
        paymentResult.errorMessage ?? 'Payment was not completed',
        isCancelled: paymentResult.isCancelled,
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
      throw CheckoutException(
        'Payment verification failed. Please contact support.',
      );
    }

    // 4. Send confirmation email (fire and forget)
    _emailService.sendOrderConfirmationEmail(orderResult.orderId);
  }
}
