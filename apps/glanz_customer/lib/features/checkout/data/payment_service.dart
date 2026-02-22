import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';

/// Result of a payment attempt.
@immutable
class PaymentResult {
  final bool success;
  final String? razorpayPaymentId;
  final String? razorpayOrderId;
  final String? razorpaySignature;
  final String? errorMessage;

  const PaymentResult({
    required this.success,
    this.razorpayPaymentId,
    this.razorpayOrderId,
    this.razorpaySignature,
    this.errorMessage,
  });
}

final paymentServiceProvider = Provider<PaymentService>((ref) {
  return PaymentService(Supabase.instance.client);
});

class PaymentService {
  final SupabaseClient _client;
  Razorpay? _razorpay;
  Completer<PaymentResult>? _completer;

  PaymentService(this._client);

  /// Headers using anon key for Edge Function auth (matches web approach).
  /// The Edge Function gateway accepts the anon key as a valid JWT.
  Map<String, String> get _anonHeaders => {
    'Authorization': 'Bearer ${AppConfig.supabaseAnonKey}',
  };

  /// Creates a Razorpay order via the Supabase Edge Function.
  Future<String> createRazorpayOrder({
    required double amount,
    required String receipt,
  }) async {
    final response = await _client.functions.invoke(
      'razorpay',
      headers: _anonHeaders,
      body: {
        'action': 'create_order',
        'amount': amount,
        'currency': 'INR',
        'receipt': receipt,
      },
    );

    final data = response.data as Map<String, dynamic>;
    if (data['id'] == null) {
      throw Exception(data['error'] ?? 'Failed to create Razorpay order');
    }
    return data['id'] as String;
  }

  /// Verifies the payment signature via the Supabase Edge Function.
  Future<bool> verifyPayment({
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
    required String orderId,
  }) async {
    final response = await _client.functions.invoke(
      'razorpay',
      headers: _anonHeaders,
      body: {
        'action': 'verify_payment',
        'razorpay_order_id': razorpayOrderId,
        'razorpay_payment_id': razorpayPaymentId,
        'razorpay_signature': razorpaySignature,
        'order_id': orderId,
      },
    );

    final data = response.data as Map<String, dynamic>;
    return data['success'] == true;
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

    options['order_id'] = razorpayOrderId;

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

    String errorMsg = response.message ?? 'Payment failed';
    if (response.code != null) {
      errorMsg = 'Error ${response.code}: $errorMsg';
    }

    _completer?.complete(PaymentResult(success: false, errorMessage: errorMsg));
    _cleanup();
  }

  void _handleExternalWallet(ExternalWalletResponse response) {
    // Treat external wallet selection as pending — user will complete via wallet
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
