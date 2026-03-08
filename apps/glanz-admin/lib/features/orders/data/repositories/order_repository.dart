import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/order_model.dart';
import '../../../../core/services/cache_service.dart';

class OrderRepository {
  final SupabaseClient _supabase;
  final CacheService _cache;

  OrderRepository(this._supabase, this._cache);

  Future<Map<String, dynamic>> fetchOrders({
    int page = 1,
    int limit = 20,
    String? status,
    String? search,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    if (page == 1 && (status == null || status == 'all') && (search == null || search.isEmpty) && startDate == null && endDate == null) {
      final cached = _cache.getOrders();
      if (cached.isNotEmpty) {
        // Optional: you could return cached here immediately if needed
      }
    }

    try {
      var query = _supabase.from('orders').select('''
        *,
        vendor:vendors(id, store_name, email),
        customer:users(id, full_name, email, phone),
        order_items(count),
        payments(status)
      ''');

      if (status != null && status != 'all') {
        query = query.eq('status', status);
      }

      if (startDate != null) {
        query = query.gte('created_at', startDate.toIso8601String());
      }

      if (endDate != null) {
        final endOfDay = DateTime(endDate.year, endDate.month, endDate.day, 23, 59, 59);
        query = query.lte('created_at', endOfDay.toIso8601String());
      }

      if (search != null && search.isNotEmpty) {
        query = query.ilike('order_number', '%$search%');
      }

      final from = (page - 1) * limit;
      final to = from + limit - 1;

      final response = await query
          .order('created_at', ascending: false)
          .range(from, to)
          .count(CountOption.exact);

      final List<dynamic> data = response.data;
      final int total = response.count;

      final orders = data.map((json) {
        final itemsCountList = json['order_items'] as List?;
        final itemsCount = (itemsCountList != null && itemsCountList.isNotEmpty)
            ? itemsCountList.first['count'] as int
            : 0;
            
        final Map<String, dynamic> modifiedJson = Map.from(json);
        modifiedJson['items_count'] = itemsCount;
        
        return Order.fromJson(modifiedJson);
      }).toList();

      if (page == 1 && (status == null || status == 'all') && (search == null || search.isEmpty) && startDate == null && endDate == null) {
        await _cache.saveOrders(orders);
      }

      return {
        'orders': orders,
        'total': total,
      };
    } catch (e) {
      if (page == 1 && (status == null || status == 'all') && (search == null || search.isEmpty) && startDate == null && endDate == null) {
        final cached = _cache.getOrders();
        if (cached.isNotEmpty) {
           return {
             'orders': cached,
             'total': cached.length,
           };
        }
      }
      throw Exception('Failed to fetch orders: $e');
    }
  }

  Future<Order> fetchOrderDetails(String orderId) async {
    try {
      final response = await _supabase.from('orders').select('''
        *,
        vendor:vendors(*),
        customer:users(*),
        items:order_items(*),
        payments(*)
      ''').eq('id', orderId).single();

      final order = Order.fromJson(response);
      await _cache.saveOrder(order);
      return order;
    } catch (e) {
      try {
        return _cache.getOrders().firstWhere((o) => o.id == orderId);
      } catch (_) {
         throw Exception('Failed to fetch order details: $e');
      }
    }
  }

  Future<Map<String, int>> fetchOrderCounts() async {
    try {
      final futures = <Future<int>>[
        _supabase.from('orders').count(CountOption.exact),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'pending'),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'confirmed'),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'processing'),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'shipped'),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'delivered'),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'cancelled'),
        _supabase.from('orders').count(CountOption.exact).eq('status', 'returned'),
      ];

      final results = await Future.wait(futures);

      return {
        'all': results[0],
        'pending': results[1],
        'confirmed': results[2],
        'processing': results[3],
        'shipped': results[4],
        'delivered': results[5],
        'cancelled': results[6],
        'returned': results[7],
      };
    } catch (e) {
      print('Error fetching counts: $e');
      return {};
    }
  }
}
