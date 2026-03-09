import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../cart/models/cart_models.dart';
import '../models/order_models.dart';

class CheckoutRepository {
  CheckoutRepository();

  /// Creates an order via the Next.js API.
  /// The server calculates taxes, shipping, and total based on items and address.
  Future<OrderResult> createOrder({
    required Cart cart,
    required String shippingAddressId,
    required String paymentMethod,
    String? customerNotes,
    String? idempotencyKey,
  }) async {
    final client = Supabase.instance.client;
    final user = client.auth.currentUser;
    if (user == null) throw Exception('User not authenticated');

    try {
      // Use create_order_v2 RPC directly - this is the source of truth used by the web-app
      // and circumvents potential 401 issues with the Next.js API.
      final effectiveIdempotencyKey =
          idempotencyKey ?? DateTime.now().millisecondsSinceEpoch.toString();
      final rpcParams = {
        'p_user_id': user.id,
        'p_address_id': shippingAddressId,
        'p_manual_address': null,
        'p_payment_gateway': paymentMethod,
        'p_items': cart.items
            .map(
              (item) => {
                'product_id': item.product?.id,
                'variant_id': item.variantId,
                'quantity': item.quantity,
                'price': item.price,
              },
            )
            .toList(),
        'p_idempotency_key': effectiveIdempotencyKey,
        'p_customer_notes': customerNotes,
      };

      final response = await client.rpc('create_order_v2', params: rpcParams);

      if (response == null) {
        throw Exception('Failed to create order via database transaction.');
      }

      final orderId = response['id'].toString();
      final orderNumber =
          response['order_number']?.toString() ??
          'ORD-${orderId.substring(0, 6)}';
      final totalAmount = (response['total_amount'] as num).toDouble();

      // For Razorpay, initialize via Edge Function
      String? razorpayOrderId;
      if (paymentMethod.toLowerCase() == 'razorpay') {
        try {
          // Pointing directly to the functions on project A
          final edgeResponse = await client.functions.invoke(
            'razorpay',
            body: {
              'action': 'create_order',
              'amount': totalAmount,
              'currency': 'INR',
              'receipt': orderNumber,
              'order_id': orderId,
            },
          );

          if (edgeResponse.status == 200 && edgeResponse.data != null) {
            razorpayOrderId = edgeResponse.data['id'] as String?;

            if (razorpayOrderId != null) {
              // Update payment record with the gateway order ID
              await client
                  .from('payments')
                  .update({'gateway_order_id': razorpayOrderId})
                  .eq('order_id', orderId);
            }
          } else {
            throw Exception(
              'Edge function failed with status: ${edgeResponse.status}',
            );
          }
        } catch (edgeError) {
          debugPrint('Failed to init Razorpay via Edge Function: $edgeError');
          throw Exception('Failed to initialize payment gateway.');
        }
      }

      return OrderResult(
        orderId: orderId,
        orderNumber: orderNumber,
        paymentId: null, // RCP v2 handles payment record creation implicitly
        razorpayOrderId: razorpayOrderId,
      );
    } catch (e) {
      debugPrint('Order creation failed: $e');
      if (e is Exception) rethrow;
      throw Exception('Failed to place order. Please try again later.');
    }
  }
}
