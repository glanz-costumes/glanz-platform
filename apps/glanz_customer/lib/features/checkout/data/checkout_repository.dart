import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/order_models.dart';

class CheckoutRepository {
  final SupabaseClient _client;

  CheckoutRepository(this._client);

  Future<Order> createOrder(OrderInput input) async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) throw Exception('User not logged in');

    // Ideally, we use an RPC for atomicity:
    // return _createOrderRpc(input, userId);

    // Fallback: Client-side transaction (less safe but standardized for MVP if RPC missing)
    // 1. Get Cart Items
    final cartItemsResponse = await _client
        .from('cart_items')
        .select('*, product_variants(*)')
        .eq('cart_id', input.cartId);

    final cartItems = List<Map<String, dynamic>>.from(cartItemsResponse);
    if (cartItems.isEmpty) throw Exception('Cart is empty');

    // 2. Calculate Total
    double total = 0;
    for (var item in cartItems) {
      final quantity = item['quantity'] as int;
      final price = (item['product_variants']['price'] as num).toDouble();
      total += price * quantity;
    }

    // 3. Create Order
    final orderResponse = await _client
        .from('orders')
        .insert({
          'user_id': userId,
          'total_amount': total,
          'status': 'pending', // or 'processing'
          'shipping_address': input.address.toJson(),
          'payment_method': input.paymentMethod,
        })
        .select()
        .single();

    final orderId = orderResponse['id'] as String;

    // 4. Create Order Items
    final orderItemsData = cartItems.map((item) {
      return {
        'order_id': orderId,
        'variant_id': item['variant_id'],
        'quantity': item['quantity'],
        'price_at_purchase': (item['product_variants']['price'] as num)
            .toDouble(),
      };
    }).toList();

    await _client.from('order_items').insert(orderItemsData);

    // 5. Clear Cart Items
    await _client.from('cart_items').delete().eq('cart_id', input.cartId);

    return Order.fromJson(orderResponse);
  }
}
