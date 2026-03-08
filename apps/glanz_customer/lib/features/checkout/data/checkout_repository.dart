import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import '../../cart/models/cart_models.dart';
import '../models/order_models.dart';

class CheckoutRepository {
  final Dio _dio;

  CheckoutRepository(this._dio);

  /// Creates an order via the Next.js API.
  /// The server calculates taxes, shipping, and total based on items and address.
  Future<OrderResult> createOrder({
    required Cart cart,
    required String shippingAddressId,
    required String paymentMethod,
    String? customerNotes,
  }) async {
    final items = cart.items.map((item) {
      final unitPrice = item.price;
      return {
        'product_id': item.product?.id,
        'variant_id': item.variantId,
        'quantity': item.quantity,
        'price': unitPrice,
        'name': item.name,
      };
    }).toList();

    try {
      final response = await _dio.post(
        '/api/orders',
        data: {
          'items': items,
          'shipping_address_id': shippingAddressId,
          'customer_notes': customerNotes,
          'payment_method': paymentMethod,
        },
      );

      final data = response.data;

      return OrderResult(
        orderId: data['orderId'] as String,
        orderNumber: data['order']['order_number'] as String?,
        paymentId: data['payment']['id'] as String?,
        razorpayOrderId: data['razorpay_order_id'] as String?,
      );
    } on DioException catch (e) {
      final String errorMessage =
          e.response?.data?['error'] ?? 'Failed to create order: ${e.message}';
      debugPrint('Order creation error: $errorMessage');
      throw Exception(errorMessage);
    } catch (e) {
      debugPrint('Unexpected error during order creation: $e');
      throw Exception('An unexpected error occurred while placing your order.');
    }
  }
}
