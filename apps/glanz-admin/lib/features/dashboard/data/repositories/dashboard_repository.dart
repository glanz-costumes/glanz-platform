import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:glanz_admin/features/dashboard/data/models/dashboard_stats_model.dart';
import 'package:glanz_admin/features/dashboard/data/models/order_summary_model.dart';
import 'package:glanz_admin/core/services/cache_service.dart';

/// Fetches dashboard data from Supabase.
/// Supports date filtering for Super Admin metrics.
class DashboardRepository {
  final CacheService _cache;
  DashboardRepository(this._cache);

  SupabaseClient get _client => Supabase.instance.client;

  /// Fetch aggregated stats for the dashboard.
  Future<DashboardStats> fetchStats({
    String? vendorId,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    final cacheKey = 'stats_${vendorId ?? 'all'}_${startDate?.millisecondsSinceEpoch ?? 0}_${endDate?.millisecondsSinceEpoch ?? 0}';

    // Helper to apply date filters to any query
    dynamic applyDateFilter(dynamic query) {
      var q = query;
      if (startDate != null) {
        q = q.gte('created_at', startDate.toIso8601String());
      }
      if (endDate != null) {
        q = q.lte('created_at', endDate.toIso8601String());
      }
      return q;
    }

    try {
      // 1. Products (Snapshot - no date filter)
      var totalProductsQuery = _client.from('products').count(CountOption.exact).neq('is_deleted', true);
      if (vendorId != null) totalProductsQuery = totalProductsQuery.eq('vendor_id', vendorId);
      final int totalProducts = await totalProductsQuery;

      var activeProductsQuery = _client
          .from('products')
          .count(CountOption.exact)
          .neq('is_deleted', true)
          .eq('is_active', true);
      if (vendorId != null) activeProductsQuery = activeProductsQuery.eq('vendor_id', vendorId);
      final int activeProducts = await activeProductsQuery;

      // 2. Orders (Filtered by date)
      var totalOrdersQuery = _client.from('orders').count(CountOption.exact);
      if (vendorId != null) totalOrdersQuery = totalOrdersQuery.eq('vendor_id', vendorId);
      totalOrdersQuery = applyDateFilter(totalOrdersQuery);
      final int totalOrders = await totalOrdersQuery;

      var pendingOrdersQuery = _client.from('orders').count(CountOption.exact).eq('status', 'pending');
      if (vendorId != null) pendingOrdersQuery = pendingOrdersQuery.eq('vendor_id', vendorId);
      pendingOrdersQuery = applyDateFilter(pendingOrdersQuery);
      final int pendingOrders = await pendingOrdersQuery;

      // 3. Revenue
      var revenueQuery = _client.from('orders').select('total_amount, commission_amount, vendor_payable');
      if (vendorId != null) revenueQuery = revenueQuery.eq('vendor_id', vendorId);
      revenueQuery = applyDateFilter(revenueQuery);
      final List<dynamic> orderRows = await revenueQuery;

      double totalRevenue = 0;
      double totalCommission = 0;
      double vendorEarnings = 0;

      for (final row in orderRows) {
        totalRevenue += (num.tryParse(row['total_amount']?.toString() ?? '0') ?? 0).toDouble();
        totalCommission += (num.tryParse(row['commission_amount']?.toString() ?? '0') ?? 0).toDouble();
        vendorEarnings += (num.tryParse(row['vendor_payable']?.toString() ?? '0') ?? 0).toDouble();
      }

      int totalVendorsCount = 0;
      int activeVendorsCount = 0;
      int totalCustomersCount = 0;

      if (vendorId == null) {
        try {
          totalVendorsCount = await _client.from('vendors').count(CountOption.exact);
          activeVendorsCount = await _client.from('vendors').count(CountOption.exact).eq('status', 'active');
        } catch (_) {}

        try {
          totalCustomersCount = await _client
              .from('users')
              .count(CountOption.exact)
              .or('role.eq.customer,role.is.null');
        } catch (_) {}
      }

      final stats = DashboardStats(
        totalProducts: totalProducts,
        activeProducts: activeProducts,
        totalOrders: totalOrders,
        pendingOrders: pendingOrders,
        totalRevenue: totalRevenue,
        totalCommission: totalCommission,
        vendorEarnings: vendorEarnings,
        totalVendors: totalVendorsCount,
        activeVendors: activeVendorsCount,
        totalCustomers: totalCustomersCount,
      );

      await _cache.saveStats(cacheKey, stats);
      return stats;
    } catch (e) {
      final cached = _cache.getStats(cacheKey);
      if (cached != null) return cached;
      throw Exception('Failed to fetch stats: $e');
    }
  }

  Future<List<OrderSummary>> fetchRecentOrders({
    String? vendorId,
    int limit = 5,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    try {
      var query = _client.from('orders').select('id, order_number, status, total_amount, created_at');
      if (vendorId != null) query = query.eq('vendor_id', vendorId);

      if (startDate != null) {
        query = query.gte('created_at', startDate.toIso8601String());
      }
      if (endDate != null) {
        query = query.lte('created_at', endDate.toIso8601String());
      }

      final List<dynamic> rows = await query.order('created_at', ascending: false).limit(limit);
      final orders = rows.map((r) => OrderSummary.fromMap(r as Map<String, dynamic>)).toList();
      
      if (vendorId == null && startDate == null && endDate == null) {
        await _cache.saveRecentOrders(orders);
      }
      
      return orders;
    } catch (e) {
      if (vendorId == null && startDate == null && endDate == null) {
        final cached = _cache.getRecentOrders();
        if (cached.isNotEmpty) return cached;
      }
      throw Exception('Failed to fetch recent orders: $e');
    }
  }
}
