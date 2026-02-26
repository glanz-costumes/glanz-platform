import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';

class EmailService {
  final SupabaseClient _client;

  EmailService(this._client);

  /// Sends an order confirmation email by calling the Next.js API endpoint.
  Future<void> sendOrderConfirmationEmail(String orderId) async {
    final session = _client.auth.currentSession;
    if (session == null) {
      debugPrint(
        'EmailService: No active session, cannot send confirmation email.',
      );
      return;
    }

    final url = Uri.parse(
      '${AppConfig.customerApiUrl}/api/orders/$orderId/confirmation-email',
    );

    debugPrint(
      'EmailService: Sending confirmation email for order $orderId to $url',
    );

    try {
      final response = await http.post(
        url,
        headers: {
          'Authorization': 'Bearer ${session.accessToken}',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        debugPrint(
          'EmailService: ✅ Order confirmation email sent successfully.',
        );
      } else {
        debugPrint(
          'EmailService: ❌ Failed to send order confirmation email: ${response.statusCode}',
        );
        debugPrint('EmailService: Response body: ${response.body}');
      }
    } catch (e) {
      debugPrint('EmailService: ❌ Error calling confirmation email API: $e');
    }
  }
}

final emailServiceProvider = Provider<EmailService>((ref) {
  return EmailService(Supabase.instance.client);
});
