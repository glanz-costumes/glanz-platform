import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/order_models.dart';

/// Repository for vendor orders – queries Supabase directly.
///
/// Mirrors the logic in web-vendor `app/api/orders/route.ts` GET handler.
/// RLS policy "Vendors can view vendor orders" ensures only the vendor's
/// own orders are returned (via `user_has_vendor_access(auth.uid(), vendor_id)`).
class OrdersRepository {
  OrdersRepository(this._client, this._vendorId);

  final SupabaseClient _client;
  final String _vendorId;

  Future<OrderListResponse> fetchOrders({
    String? status,
    String? search,
    int page = 1,
    int limit = 20,
  }) async {
    // Count query first (lightweight – no joins)
    final total = await _countOrders(status: status, search: search);
    final totalPages = total > 0 ? (total / limit).ceil() : 1;

    // Build filter query first, then apply transforms (order, range)
    var query = _client
        .from('orders')
        .select('''
          id,
          order_number,
          status,
          total_amount,
          subtotal,
          tax_amount,
          shipping_amount,
          discount_amount,
          commission_amount,
          tracking_number,
          created_at,
          updated_at,
          order_items (
            id,
            product_name,
            variant_name,
            product_image_url,
            unit_price,
            quantity,
            total_price
          ),
          customer:users!orders_customer_id_fkey (
            id,
            full_name,
            email,
            phone
          )
        ''')
        .eq('vendor_id', _vendorId);

    // Apply filters BEFORE transforms
    if (status != null && status.isNotEmpty) {
      query = query.eq('status', status);
    }
    if (search != null && search.isNotEmpty) {
      query = query.ilike('order_number', '%$search%');
    }

    // Now apply transforms (order + range)
    final from = (page - 1) * limit;
    final to = from + limit - 1;
    final response = await query
        .order('created_at', ascending: false)
        .range(from, to);

    final rows = (response as List<dynamic>?) ?? [];
    final orders = rows
        .whereType<Map<String, dynamic>>()
        .map(OrderSummary.fromJson)
        .toList();

    return OrderListResponse(
      orders: orders,
      page: page,
      limit: limit,
      total: total,
      totalPages: totalPages,
    );
  }

  /// Lightweight count using select('id') and counting in Dart.
  Future<int> _countOrders({String? status, String? search}) async {
    var query = _client
        .from('orders')
        .select('id')
        .eq('vendor_id', _vendorId);

    if (status != null && status.isNotEmpty) {
      query = query.eq('status', status);
    }
    if (search != null && search.isNotEmpty) {
      query = query.ilike('order_number', '%$search%');
    }

    final res = await query;
    return (res as List<dynamic>?)?.length ?? 0;
  }
}
