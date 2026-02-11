import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/models/vendor_user.dart';
import '../models/dashboard_models.dart';

/// Repository for vendor dashboard data.
///
/// Mirrors the logic from `apps/web-vendor/src/app/(dashboard)/dashboard/page.tsx`
/// but implemented using the Supabase Dart client.
class DashboardRepository {
  DashboardRepository(this._client);

  final SupabaseClient _client;

  /// Resolve the vendor ID for the current authenticated user.
  ///
  /// This mirrors `useVendorIdStore.fetchVendorId` on the web.
  Future<(VendorUser?, String?)> getCurrentVendorAndId() async {
    final userResponse = await _client.auth.getUser();
    final authUser = userResponse.user;

    if (authUser == null) {
      return (null, null);
    }

    // Look up vendor via membership or vendors table (same as web).
    final membershipFuture = _client
        .from('vendor_members')
        .select('vendor_id')
        .eq('user_id', authUser.id)
        .maybeSingle();

    final vendorFuture = _client
        .from('vendors')
        .select('id')
        .eq('user_id', authUser.id)
        .maybeSingle();

    final results = await Future.wait([membershipFuture, vendorFuture]);
    final membershipRow = results[0];
    final vendorRow = results[1];

    final String? vendorId =
        (membershipRow?['vendor_id'] as String?) ?? (vendorRow?['id'] as String?);

    if (vendorId == null) {
      return (null, null);
    }

    // Fetch user profile details for greeting, but don't block vendor resolution
    // on specific role checks.
    final userRow = await _client
        .from('users')
        .select('id, email, role, full_name')
        .eq('id', authUser.id)
        .maybeSingle();

    final vendorUser = VendorUser(
      id: userRow?['id'] as String? ?? authUser.id,
      email: (userRow?['email'] as String?) ?? (authUser.email ?? ''),
      role: userRow?['role'] as String? ?? 'vendor',
      fullName: (userRow?['full_name'] as String?) ?? (authUser.userMetadata?['full_name'] as String? ?? ''),
    );

    return (vendorUser, vendorId);
  }

  /// Fetch dashboard statistics and recent orders for the given vendor.
  Future<(DashboardStats, List<RecentOrder>)> fetchDashboard(String vendorId) async {
    // Products
    final productsFuture = _client
        .from('products')
        .select('id, is_active, is_deleted')
        .eq('vendor_id', vendorId);

    // Orders for counts + revenue
    final ordersFuture = _client
        .from('orders')
        .select(
          'id, status, total_amount, commission_amount, vendor_payable, created_at, order_number',
        )
        .eq('vendor_id', vendorId)
        .order('created_at', ascending: false);

    final results = await Future.wait([productsFuture, ordersFuture]);

    final productsRes = results[0];
    final ordersRes = results[1];

    final productsData = (productsRes as List<dynamic>? ?? [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final ordersData = (ordersRes as List<dynamic>? ?? [])
        .whereType<Map<String, dynamic>>()
        .toList();

    final totalProducts = productsData.length;
    final activeProducts =
        productsData.where((p) => p['is_active'] == true && p['is_deleted'] != true).length;

    final totalOrders = ordersData.length;
    final pendingOrders =
        ordersData.where((o) => (o['status'] as String?)?.toLowerCase() == 'pending').length;

    double totalRevenue = 0;
    double totalCommission = 0;
    double revenueAfterCommission = 0;

    final recentOrders = <RecentOrder>[];

    for (var i = 0; i < ordersData.length; i++) {
      final row = ordersData[i];

      final totalAmount = (row['total_amount'] as num?)?.toDouble() ?? 0;
      final commissionAmount = (row['commission_amount'] as num?)?.toDouble() ?? 0;
      final vendorPayable = (row['vendor_payable'] as num?)?.toDouble() ?? 0;

      totalRevenue += totalAmount;
      totalCommission += commissionAmount;
      revenueAfterCommission += vendorPayable;

      if (recentOrders.length < 5) {
        final createdAtStr = row['created_at'] as String?;
        recentOrders.add(
          RecentOrder(
            id: row['id'] as String,
            orderNumber: (row['order_number'] as String?) ?? '',
            status: (row['status'] as String?) ?? '',
            totalAmount: totalAmount,
            createdAt:
                createdAtStr != null ? DateTime.parse(createdAtStr) : DateTime.now(),
          ),
        );
      }
    }

    final stats = DashboardStats(
      totalProducts: totalProducts,
      activeProducts: activeProducts,
      totalOrders: totalOrders,
      pendingOrders: pendingOrders,
      totalRevenue: totalRevenue,
      totalCommission: totalCommission,
      revenueAfterCommission: revenueAfterCommission,
    );

    return (stats, recentOrders);
  }
}

