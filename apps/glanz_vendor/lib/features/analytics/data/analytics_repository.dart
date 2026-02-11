import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/analytics_models.dart';

/// Repository for vendor analytics – queries Supabase directly.
///
/// Mirrors the logic in web-vendor `app/api/analytics/route.ts`.
class AnalyticsRepository {
  AnalyticsRepository(this._client, this._vendorId);

  final SupabaseClient _client;
  final String _vendorId;

  Future<AnalyticsDataModel> fetchAnalytics({String period = 'month'}) async {
    final now = DateTime.now();
    final (start, end) = _getDateRange(period, now);
    final (prevStart, prevEnd) = _getPreviousPeriod(start, end);

    // Parallel queries – same as the web API route
    final results = await Future.wait([
      // Current period orders
      _client
          .from('orders')
          .select('id, status, total_amount, created_at')
          .eq('vendor_id', _vendorId)
          .gte('created_at', start.toIso8601String())
          .lte('created_at', end.toIso8601String()),
      // Previous period orders (for growth comparison)
      _client
          .from('orders')
          .select('id, total_amount')
          .eq('vendor_id', _vendorId)
          .gte('created_at', prevStart.toIso8601String())
          .lte('created_at', prevEnd.toIso8601String()),
      // All-time orders
      _client
          .from('orders')
          .select('id, total_amount')
          .eq('vendor_id', _vendorId),
    ]);

    final currentOrders = _toMapList(results[0]);
    final previousOrders = _toMapList(results[1]);
    final allOrders = _toMapList(results[2]);

    // Sales summary
    final totalOrdersCount = allOrders.length;
    final totalRevenue = allOrders.fold<double>(
        0, (sum, o) => sum + ((o['total_amount'] as num?)?.toDouble() ?? 0));

    final ordersThisPeriod = currentOrders.length;
    final revenueThisPeriod = currentOrders.fold<double>(
        0, (sum, o) => sum + ((o['total_amount'] as num?)?.toDouble() ?? 0));

    final prevOrdersCount = previousOrders.length;
    final prevRevenue = previousOrders.fold<double>(
        0, (sum, o) => sum + ((o['total_amount'] as num?)?.toDouble() ?? 0));

    final ordersGrowth = prevOrdersCount > 0
        ? ((ordersThisPeriod - prevOrdersCount) / prevOrdersCount) * 100
        : 0.0;
    final revenueGrowth = prevRevenue > 0
        ? ((revenueThisPeriod - prevRevenue) / prevRevenue) * 100
        : 0.0;
    final averageOrderValue =
        ordersThisPeriod > 0 ? revenueThisPeriod / ordersThisPeriod : 0.0;

    // Status breakdown
    final statusMap = <String, _StatusEntry>{};
    for (final order in currentOrders) {
      final status = order['status'] as String? ?? 'unknown';
      final amount = (order['total_amount'] as num?)?.toDouble() ?? 0;
      final entry = statusMap[status] ?? _StatusEntry(0, 0);
      statusMap[status] = _StatusEntry(entry.count + 1, entry.revenue + amount);
    }

    final statusBreakdown = statusMap.entries
        .map((e) => StatusBreakdownItem(
              status: e.key,
              count: e.value.count,
              revenue: e.value.revenue,
            ))
        .toList();

    // Revenue trends (daily)
    final dailyMap = <String, _DailyEntry>{};
    for (final order in currentOrders) {
      final dateStr = _dateStr(order['created_at'] as String?);
      final amount = (order['total_amount'] as num?)?.toDouble() ?? 0;
      final existing = dailyMap[dateStr] ?? _DailyEntry(0, 0);
      dailyMap[dateStr] = _DailyEntry(existing.revenue + amount, existing.orders + 1);
    }
    final revenueTrends = <RevenueTrendData>[];
    var d = DateTime(start.year, start.month, start.day);
    final endDay = DateTime(end.year, end.month, end.day);
    while (!d.isAfter(endDay)) {
      final dateStr = _dateStr(d.toIso8601String());
      final dayData = dailyMap[dateStr] ?? _DailyEntry(0, 0);
      revenueTrends.add(RevenueTrendData(
        date: dateStr,
        revenue: dayData.revenue,
        orders: dayData.orders,
      ));
      d = d.add(const Duration(days: 1));
    }

    // Product performance (from order_items)
    final productMap = <String, _ProductEntry>{};
    final orderIds = currentOrders.map((o) => o['id'] as String?).whereType<String>().toList();
    List<Map<String, dynamic>> orderItems = [];
    if (orderIds.isNotEmpty) {
      final itemsRes = await _client
          .from('order_items')
          .select('product_id, product_name, quantity, total_price, order_id')
          .inFilter('order_id', orderIds);
      orderItems = _toMapList(itemsRes);
    }
    for (final item in orderItems) {
      final pid = item['product_id'] as String? ?? '';
      final name = item['product_name'] as String? ?? 'Unknown';
      final qty = (item['quantity'] as num?)?.toInt() ?? 0;
      final price = (item['total_price'] as num?)?.toDouble() ?? 0;
      final existing = productMap[pid];
      if (existing != null) {
        existing.orders += 1;
        existing.revenue += price;
        existing.quantity += qty;
      } else {
        productMap[pid] = _ProductEntry(name, 1, price, qty);
      }
    }
    final productPerformance = productMap.entries
        .map((e) => ProductPerformanceData(
              productId: e.key,
              productName: e.value.name,
              totalOrders: e.value.orders,
              totalRevenue: e.value.revenue,
              totalQuantity: e.value.quantity,
            ))
        .toList()
      ..sort((a, b) => b.totalRevenue.compareTo(a.totalRevenue));
    final productPerformanceList = productPerformance.take(10).toList();

    return AnalyticsDataModel(
      salesSummary: SalesSummary(
        totalOrders: totalOrdersCount,
        totalRevenue: totalRevenue,
        averageOrderValue: averageOrderValue,
        ordersThisPeriod: ordersThisPeriod,
        revenueThisPeriod: revenueThisPeriod,
        ordersGrowth: (ordersGrowth * 10).roundToDouble() / 10,
        revenueGrowth: (revenueGrowth * 10).roundToDouble() / 10,
      ),
      statusBreakdown: statusBreakdown,
      revenueTrends: revenueTrends,
      productPerformance: productPerformanceList,
    );
  }

  String _dateStr(String? iso) {
    if (iso == null || iso.isEmpty) return '';
    final dt = DateTime.tryParse(iso);
    if (dt == null) return '';
    return DateTime(dt.year, dt.month, dt.day).toIso8601String().split('T').first;
  }

  List<Map<String, dynamic>> _toMapList(dynamic data) {
    return (data as List<dynamic>?)
            ?.whereType<Map<String, dynamic>>()
            .toList() ??
        [];
  }

  (DateTime, DateTime) _getDateRange(String period, DateTime now) {
    DateTime start;
    final end = now;
    switch (period) {
      case 'today':
        start = DateTime(now.year, now.month, now.day);
        break;
      case 'week':
        start = now.subtract(const Duration(days: 7));
        break;
      case 'month':
        start = DateTime(now.year, now.month, 1);
        break;
      case 'year':
        start = DateTime(now.year, 1, 1);
        break;
      default:
        start = now.subtract(const Duration(days: 365));
        break;
    }
    return (start, end);
  }

  (DateTime, DateTime) _getPreviousPeriod(DateTime start, DateTime end) {
    final duration = end.difference(start);
    final prevEnd = start.subtract(const Duration(milliseconds: 1));
    final prevStart = prevEnd.subtract(duration);
    return (prevStart, prevEnd);
  }

  /// Fetch customer insights (total customers, repeat, top customers, top cities).
  Future<CustomerInsightsModel> fetchCustomerInsights() async {
    final res = await _client
        .from('orders')
        .select('''
          id,
          customer_id,
          total_amount,
          created_at,
          shipping_address,
          users:customer_id(id, full_name, email)
        ''')
        .eq('vendor_id', _vendorId)
        .order('created_at', ascending: false);

    final orders = _toMapList(res);
    if (orders.isEmpty) {
      return CustomerInsightsModel(
        totalCustomers: 0,
        repeatCustomers: 0,
        averageOrderValue: 0,
        totalRevenue: 0,
        topCustomers: [],
        cityStats: [],
      );
    }

    final customerMap = <String, _CustomerEntry>{};
    for (final order in orders) {
      final customerId = order['customer_id'] as String?;
      if (customerId == null) continue;
      final users = order['users'];
      String name = 'Customer';
      if (users is Map) {
        name = users['full_name'] as String? ?? users['email'] as String? ?? 'Customer';
        if (name.contains('@')) name = name.split('@').first;
      }
      final existing = customerMap[customerId];
      final amount = (order['total_amount'] as num?)?.toDouble() ?? 0;
      if (existing != null) {
        existing.orders += 1;
        existing.spent += amount;
      } else {
        customerMap[customerId] = _CustomerEntry(name, 1, amount, order['created_at'] as String? ?? '');
      }
    }

    final totalCustomers = customerMap.length;
    final repeatCustomers = customerMap.values.where((c) => c.orders >= 2).length;
    final totalRevenue = orders.fold<double>(0, (s, o) => s + ((o['total_amount'] as num?)?.toDouble() ?? 0));
    final averageOrderValue = orders.isNotEmpty ? totalRevenue / orders.length : 0.0;

    final topCustomers = customerMap.entries
        .map((e) => TopCustomer(
              id: e.key,
              name: _maskName(e.value.name),
              totalOrders: e.value.orders,
              totalSpent: e.value.spent,
              lastOrderDate: e.value.lastOrder,
            ))
        .toList()
      ..sort((a, b) => b.totalSpent.compareTo(a.totalSpent));
    final topCustomersList = topCustomers.take(10).toList();

    final cityMap = <String, _CityEntry>{};
    for (final order in orders) {
      final addr = order['shipping_address'];
      String city = 'Unknown';
      if (addr is Map && addr['city'] != null) {
        city = addr['city'].toString();
      }
      final amount = (order['total_amount'] as num?)?.toDouble() ?? 0;
      final existing = cityMap[city];
      if (existing != null) {
        existing.orders += 1;
        existing.revenue += amount;
      } else {
        cityMap[city] = _CityEntry(1, amount);
      }
    }
    final cityStats = cityMap.entries
        .map((e) => CityStats(city: e.key, orderCount: e.value.orders, revenue: e.value.revenue))
        .toList()
      ..sort((a, b) => b.revenue.compareTo(a.revenue));
    final cityStatsList = cityStats.take(5).toList();

    return CustomerInsightsModel(
      totalCustomers: totalCustomers,
      repeatCustomers: repeatCustomers,
      averageOrderValue: averageOrderValue,
      totalRevenue: totalRevenue,
      topCustomers: topCustomersList,
      cityStats: cityStatsList,
    );
  }

  String _maskName(String name) {
    if (name.isEmpty || name.length <= 2) return name;
    return '${name.substring(0, 2)}***';
  }
}

class _CustomerEntry {
  _CustomerEntry(this.name, this.orders, this.spent, this.lastOrder);
  String name;
  int orders;
  double spent;
  String lastOrder;
}

class _CityEntry {
  _CityEntry(this.orders, this.revenue);
  int orders;
  double revenue;
}

class _StatusEntry {
  _StatusEntry(this.count, this.revenue);
  int count;
  double revenue;
}

class _DailyEntry {
  _DailyEntry(this.revenue, this.orders);
  double revenue;
  int orders;
}

class _ProductEntry {
  _ProductEntry(this.name, this.orders, this.revenue, this.quantity);
  String name;
  int orders;
  double revenue;
  int quantity;
}
