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
          ),
          payments (
            id,
            status,
            amount,
            gateway,
            paid_at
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

  /// Order stats for the orders screen header (matches web-vendor stats).
  Future<OrderStats> fetchOrderStats() async {
    final res = await _client
        .from('orders')
        .select('id, status, total_amount, commission_amount, vendor_payable')
        .eq('vendor_id', _vendorId);

    final rows = (res as List<dynamic>?) ?? [];
    int total = 0, pending = 0;
    double revenue = 0, commission = 0, afterCommission = 0;

    for (final r in rows.whereType<Map<String, dynamic>>()) {
      total++;
      if ((r['status'] as String?)?.toLowerCase() == 'pending') pending++;
      revenue += (r['total_amount'] as num?)?.toDouble() ?? 0;
      commission += (r['commission_amount'] as num?)?.toDouble() ?? 0;
      afterCommission += (r['vendor_payable'] as num?)?.toDouble() ?? 0;
    }

    return OrderStats(
      totalOrders: total,
      pendingOrders: pending,
      totalRevenue: revenue,
      totalCommission: commission,
      revenueAfterCommission: afterCommission,
    );
  }

  /// Fetch single order with full details (for order detail screen).
  Future<OrderDetail?> fetchOrder(String orderId) async {
    final res = await _client
        .from('orders')
        .select('''
          *,
          order_items (
            id,
            product_id,
            variant_id,
            product_name,
            variant_name,
            product_image_url,
            unit_price,
            quantity,
            total_price
          ),
          payments (
            id,
            amount,
            status,
            gateway,
            transaction_id,
            paid_at
          ),
          customer:users!orders_customer_id_fkey (
            id,
            full_name,
            email,
            phone
          ),
          shipping_address:addresses!orders_shipping_address_id_fkey (
            id,
            full_name,
            phone,
            address_line1,
            address_line2,
            landmark,
            city,
            state,
            pincode,
            country
          )
        ''')
        .eq('id', orderId)
        .eq('vendor_id', _vendorId)
        .maybeSingle();

    if (res == null) return null;
    return OrderDetail.fromJson(res as Map<String, dynamic>);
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
