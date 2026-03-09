import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../../../core/services/dio_client.dart';

/// Result of a payment attempt.
@immutable
class PaymentResult {
  final bool success;
  final bool isCancelled;
  final String? razorpayPaymentId;
  final String? razorpayOrderId;
  final String? razorpaySignature;
  final String? errorMessage;

  const PaymentResult({
    required this.success,
    this.isCancelled = false,
    this.razorpayPaymentId,
    this.razorpayOrderId,
    this.razorpaySignature,
    this.errorMessage,
  });
}

final paymentServiceProvider = Provider<PaymentService>((ref) {
  final dio = ref.watch(dioClientProvider);
  return PaymentService(dio);
});

class PaymentService {
  final Dio _dio;
  Razorpay? _razorpay;
  Completer<PaymentResult>? _completer;

  PaymentService(this._dio);

  /// Creates a Razorpay order via the Next.js API.
  Future<String> createRazorpayOrder({
    required double amount,
    required String receipt,
  }) async {
    // Note: In a real Scenario, we might want to pass 'order_id' if we know it,
    // but the POST /api/orders already does this.
    // This method is used when retrying or potentially separate flows.
    // However, the new /api/orders/[id]/retry is better for retries.
    // For general creation, we'll keep this but adapt to a generic endpoint if any.
    // Actually, let's just make it call the verification endpoint too.

    // For now, let's assume we use a generic creator if needed,
    // but usually creating an order IS the trigger.
    return ''; // Placeholder as the primary flow uses repository
  }

  /// Verifies the payment signature via the Next.js API.
  Future<bool> verifyPayment({
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
    required String orderId,
  }) async {
    final payload = {
      'razorpay_order_id': razorpayOrderId,
      'razorpay_payment_id': razorpayPaymentId,
      'razorpay_signature': razorpaySignature,
      'order_id': orderId,
    };

    try {
      final response = await _dio.post(
        '/api/orders/verify-payment',
        data: payload,
      );
      return response.data['success'] == true;
    } catch (e) {
      debugPrint(
        'Payment verification via API failed, falling back to Edge Function: $e',
      );
      try {
        final edgeResponse = await Supabase.instance.client.functions.invoke(
          'razorpay',
          body: {'action': 'verify_payment', ...payload},
        );

        if (edgeResponse.status == 200 && edgeResponse.data != null) {
          return edgeResponse.data['success'] == true;
        }
        return false;
      } catch (edgeError) {
        debugPrint('Supabase fallback error for verifyPayment: $edgeError');
        return false;
      }
    }
  }

  /// Opens the Razorpay checkout and returns the result.
  Future<PaymentResult> openCheckout({
    required String razorpayOrderId,
    required double amount,
    required String customerName,
    required String customerEmail,
    required String customerPhone,
    String? orderId,
  }) async {
    if (AppConfig.razorpayKeyId.isEmpty) {
      return const PaymentResult(
        success: false,
        errorMessage:
            'Razorpay key not configured. '
            'Please provide RAZORPAY_KEY_ID via --dart-define.',
      );
    }

    _razorpay?.clear();
    _razorpay = Razorpay();
    _completer = Completer<PaymentResult>();

    _razorpay!.on(Razorpay.EVENT_PAYMENT_SUCCESS, _handlePaymentSuccess);
    _razorpay!.on(Razorpay.EVENT_PAYMENT_ERROR, _handlePaymentError);
    _razorpay!.on(Razorpay.EVENT_EXTERNAL_WALLET, _handleExternalWallet);

    final options = {
      'key': AppConfig.razorpayKeyId,
      'amount': (amount * 100).round(), // In paise
      'currency': 'INR',
      'order_id': razorpayOrderId,
      'name': AppConfig.appName,
      'description': orderId != null ? 'Order $orderId' : 'Order Payment',
      'prefill': {
        'name': customerName,
        'email': customerEmail,
        'contact': customerPhone,
      },
      'theme': {'color': '#2E338E'},
    };

    debugPrint('Opening Razorpay checkout with Order ID: $razorpayOrderId');
    _razorpay!.open(options);

    return _completer!.future;
  }

  void _handlePaymentSuccess(PaymentSuccessResponse response) {
    debugPrint('Razorpay Payment Success: ${response.paymentId}');
    _completer?.complete(
      PaymentResult(
        success: true,
        razorpayPaymentId: response.paymentId,
        razorpayOrderId: response.orderId,
        razorpaySignature: response.signature,
      ),
    );
    _cleanup();
  }

  void _handlePaymentError(PaymentFailureResponse response) {
    debugPrint(
      'Razorpay Payment Error: Code: ${response.code}, Message: ${response.message}',
    );

    // Standard Razorpay Flutter error code 2 usually means user cancelled
    final bool isUserCancelled =
        response.code == 2 ||
        (response.message?.toLowerCase().contains('cancel') ?? false);

    String errorMsg = response.message ?? 'Payment failed';
    if (response.code != null) {
      errorMsg = 'Error ${response.code}: $errorMsg';
    }

    _completer?.complete(
      PaymentResult(
        success: false,
        isCancelled: isUserCancelled,
        errorMessage: errorMsg,
      ),
    );
    _cleanup();
  }

  void _handleExternalWallet(ExternalWalletResponse response) {
    _completer?.complete(
      PaymentResult(
        success: false,
        errorMessage:
            'External wallet selected: ${response.walletName}. '
            'Please complete payment in the wallet app.',
      ),
    );
    _cleanup();
  }

  void _cleanup() {
    _razorpay?.clear();
    _razorpay = null;
    _completer = null;
  }
}
