import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/services/dio_client.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../orders/data/email_service.dart';
import '../data/checkout_repository.dart';
import '../data/payment_service.dart';
import '../models/order_models.dart';

final checkoutRepositoryProvider = Provider<CheckoutRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return CheckoutRepository(dio);
});

final checkoutControllerProvider =
    AsyncNotifierProvider<CheckoutController, void>(CheckoutController.new);

class CheckoutController extends AsyncNotifier<void> {
  late CheckoutRepository _repository;
  late PaymentService _paymentService;
  late EmailService _emailService;

  /// Stores the last successful order result for navigation to confirmation.
  OrderResult? lastOrderResult;

  @override
  Future<void> build() async {
    _repository = ref.watch(checkoutRepositoryProvider);
    _paymentService = ref.watch(paymentServiceProvider);
    _emailService = ref.watch(emailServiceProvider);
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
        throw Exception('Cart is empty or not loaded');
      }

      if (shippingAddressId == null) {
        throw Exception('Please select a shipping address');
      }

      // 1. Create order via Next.js API
      final orderResult = await _repository.createOrder(
        cart: cartState,
        shippingAddressId: shippingAddressId,
        paymentMethod: paymentMethod.toUpperCase(), // e.g. 'RAZORPAY'
        customerNotes: null,
      );

      // Clear cart (both server and local) immediately
      await ref.read(cartControllerProvider.notifier).clear();

      // 2. Process Razorpay payment
      // Total amount is passed here for Razorpay UI, but the order is already created on server
      await _processRazorpayPayment(orderResult, address, totalAmount);

      // 3. Store result for confirmation screen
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
      throw Exception('Failed to initialize payment gateway.');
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

    // 4. Send confirmation email (fire and forget)
    _emailService.sendOrderConfirmationEmail(orderResult.orderId);
  }
}
