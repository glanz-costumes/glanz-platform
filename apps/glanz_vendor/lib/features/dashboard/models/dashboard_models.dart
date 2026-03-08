/// Stats for the vendor dashboard header cards.
class DashboardStats {
  const DashboardStats({
    required this.totalProducts,
    required this.activeProducts,
    required this.totalOrders,
    required this.pendingOrders,
    required this.totalRevenue,
    required this.totalCommission,
    required this.revenueAfterCommission,
  });

  final int totalProducts;
  final int activeProducts;
  final int totalOrders;
  final int pendingOrders;
  final double totalRevenue;
  final double totalCommission;
  final double revenueAfterCommission;
}

/// Lightweight recent order row for the dashboard list.
class RecentOrder {
  const RecentOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.createdAt,
  });

  final String id;
  final String orderNumber;
  final String status;
  final DateTime createdAt;
  final double totalAmount;
}

