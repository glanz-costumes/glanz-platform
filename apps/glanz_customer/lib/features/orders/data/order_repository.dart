import 'package:supabase_flutter/supabase_flutter.dart';

import '../../checkout/models/order_models.dart';
import '../models/order_detail_models.dart';

class OrderRepository {
  final SupabaseClient _client;

  OrderRepository(this._client);

  /// Fetch order items directly (matching web's getUserOrderItems approach).
  /// Joins products and variants for image resolution.
  Future<List<Map<String, dynamic>>> getUserOrderItems() async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return [];

    final response = await _client
        .from('order_items')
        .select('''
          *,
          order:orders!inner(
            id,
            status,
            created_at,
            delivered_at,
            customer_id
          ),
          product:products(
            id,
            primary_image_url,
            image_urls,
            product_colors(
              color_name,
              product_color_images(image_url, sort_order)
            )
          ),
          variant:product_variants(
            id,
            color,
            image_url
          )
        ''')
        .eq('order.customer_id', userId)
        .order('created_at', ascending: false);

    final items = List<Map<String, dynamic>>.from(response);
    return items;
  }

  /// Legacy: fetch orders grouped (used by other features if needed)
  Future<List<Order>> getOrders() async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return [];

    final response = await _client
        .from('orders')
        .select('*, order_items(*), payments(*)')
        .eq('customer_id', userId)
        .order('created_at', ascending: false);

    final data = List<Map<String, dynamic>>.from(response);
    return data.map((json) => Order.fromJson(json)).toList();
  }

  Future<OrderDetail> getOrderDetails(String orderId) async {
    final response = await _client
        .from('orders')
        .select('''
          *,
          order_items(
            *,
            product:products(
              id,
              primary_image_url,
              image_urls,
              product_colors(
                color_name,
                product_color_images(image_url, sort_order)
              )
            ),
            variant:product_variants(
              id,
              color,
              image_url
            )
          ),
          payments(*)
        ''')
        .eq('id', orderId)
        .single();

    return OrderDetail.fromJson(response);
  }

  Future<void> cancelOrder(String orderId) async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) throw Exception('Not authenticated');

    await _client
        .from('orders')
        .update({
          'status': 'cancelled',
          'cancelled_at': DateTime.now().toIso8601String(),
        })
        .eq('id', orderId)
        .eq('customer_id', userId)
        .inFilter('status', ['pending', 'placed', 'confirmed']);
  }
}
