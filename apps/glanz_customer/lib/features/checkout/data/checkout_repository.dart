import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../../cart/models/cart_models.dart';
import '../models/order_models.dart';

class CheckoutRepository {
  final SupabaseClient _client;

  CheckoutRepository(this._client);

  String? get _userId => _client.auth.currentUser?.id;

  String _buildVariantName(dynamic variant) {
    if (variant == null) return '';
    final parts = <String>[];
    if (variant.color != null) parts.add(variant.color as String);
    if (variant.size != null) parts.add(variant.size as String);
    if (variant.style != null) parts.add(variant.style as String);
    return parts.join(' / ');
  }

  /// Creates an order using the server-side `create_order_transaction` RPC
  /// for atomic order + items + payment creation.
  Future<OrderResult> createOrder({
    required Cart cart,
    required OrderAddress address,
    required String paymentMethod,
    String? shippingAddressId,
  }) async {
    if (_userId == null) throw Exception('Not logged in');
    if (cart.items.isEmpty) throw Exception('Cart is empty');

    // Calculate amounts
    final subtotal = cart.calculatedTotal;
    final freeShipping = subtotal >= AppConfig.freeShippingThreshold;
    final shippingAmount = freeShipping ? 0.0 : AppConfig.shippingCharge;
    final totalAmount = subtotal + shippingAmount;

    // Get vendor_id from the first product
    final vendorId = cart.items.first.product?.vendorId;
    if (vendorId == null) {
      throw Exception('Unable to determine vendor for order');
    }

    // Build order items JSON for the RPC
    final itemsJson = cart.items.map((item) {
      final unitPrice = item.price;
      return {
        'product_id': item.product?.id,
        'variant_id': item.variantId,
        'quantity': item.quantity,
        'unit_price': unitPrice,
        'total_price': unitPrice * item.quantity,
        'product_name': item.name,
        'variant_name': _buildVariantName(item.variant),
        'product_image_url': item.imageUrl,
        'original_price': item.variant?.compareAtPrice ?? unitPrice,
      };
    }).toList();

    // Build payment input
    final paymentGateway = paymentMethod == 'cod'
        ? 'cash_on_delivery'
        : 'razorpay';
    final paymentInput = {
      'amount': totalAmount,
      'status': paymentMethod == 'cod' ? 'pending' : 'pending',
      'gateway': paymentGateway,
      'payment_method': paymentMethod == 'cod' ? 'COD' : 'RAZORPAY',
      'payment_mode': paymentMethod == 'cod' ? 'COD' : 'PRE-PAID',
    };

    // Call the atomic RPC
    final response = await _client.rpc(
      'create_order_transaction',
      params: {
        'p_customer_id': _userId,
        'p_vendor_id': vendorId,
        'p_order_number': '', // DB trigger auto-generates
        'p_status': paymentMethod == 'cod' ? 'placed' : 'pending',
        'p_total_amount': totalAmount,
        'p_subtotal': subtotal,
        'p_tax_amount': 0,
        'p_shipping_amount': shippingAmount,
        'p_discount_amount': 0,
        'p_commission_amount': 0,
        'p_shipping_address_id': shippingAddressId,
        'p_shipping_address': address.toJson(),
        'p_billing_address_id': null,
        'p_payment_status': 'pending',
        'p_payment_method': paymentMethod,
        'p_currency': 'INR',
        'p_notes': null,
        'p_items': itemsJson,
        'p_payment_input': paymentInput,
      },
    );

    final result = response as Map<String, dynamic>;

    // Clear cart after successful order creation
    await _client.from('cart_items').delete().eq('user_id', _userId!);

    return OrderResult(
      orderId: result['order_id'] as String,
      orderNumber: result['order_number'] as String?,
      paymentId: result['payment_id'] as String?,
    );
  }
}
