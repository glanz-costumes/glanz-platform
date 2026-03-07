import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/services/dio_client.dart';

class EmailService {
  final Dio _dio;

  EmailService(this._dio);

  /// Sends an order confirmation email by calling the Next.js API endpoint.
  Future<void> sendOrderConfirmationEmail(String orderId) async {
    debugPrint('EmailService: Sending confirmation email for order $orderId');

    try {
      final response = await _dio.post(
        '/api/orders/$orderId/confirmation-email',
      );

      if (response.statusCode == 200) {
        debugPrint(
          'EmailService: ✅ Order confirmation email sent successfully.',
        );
      } else {
        debugPrint(
          'EmailService: ❌ Failed to send order confirmation email: ${response.statusCode}',
        );
      }
    } catch (e) {
      debugPrint('EmailService: ❌ Error calling confirmation email API: $e');
    }
  }
}

final emailServiceProvider = Provider<EmailService>((ref) {
  final dio = ref.watch(dioClientProvider);
  return EmailService(dio);
});
