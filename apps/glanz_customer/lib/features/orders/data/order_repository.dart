import 'package:supabase_flutter/supabase_flutter.dart';

import '../../checkout/models/order_models.dart';
import '../models/order_detail_models.dart';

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

  Future<OrderDetail> getOrderDetails(String orderId) async {
    final response = await _client
        .from('orders')
        .select('*, order_items(*), payments(*)')
        .eq('id', orderId)
        .single();

    return OrderDetail.fromJson(response);
  }
}
