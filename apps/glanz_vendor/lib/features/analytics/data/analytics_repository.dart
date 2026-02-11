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
    );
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
}

class _StatusEntry {
  _StatusEntry(this.count, this.revenue);
  int count;
  double revenue;
}
