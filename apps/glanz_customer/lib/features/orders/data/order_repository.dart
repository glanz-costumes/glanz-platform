import 'package:supabase_flutter/supabase_flutter.dart';

import '../../checkout/models/order_models.dart';

class OrderRepository {
  final SupabaseClient _client;

  OrderRepository(this._client);

  Future<List<Order>> getOrders() async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return [];

    final response = await _client
        .from('orders')
        .select()
        .eq('user_id', userId)
        .order('created_at', ascending: false);

    final data = List<Map<String, dynamic>>.from(response);
    return data.map((json) => Order.fromJson(json)).toList();
  }

  Future<Order> getOrderDetails(String orderId) async {
    final response = await _client
        .from('orders')
        .select('*, order_items(*, product_variants(*, products(*)))')
        .eq('id', orderId)
        .single();

    // Note: Our Order model is simple for now.
    // We might need to extend it to include items for the details view,
    // or just return the raw data/a detailed model.
    // For this MVP, we return the base Order,
    // but in a real app we'd parse the nested items.
    return Order.fromJson(response);
  }
}
