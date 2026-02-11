/// Analytics models for the vendor Flutter app.
///
/// Mirrors a subset of `AnalyticsData` from the web-vendor
/// domain plus the vendor API docs.
class SalesSummary {
  SalesSummary({
    required this.totalOrders,
    required this.totalRevenue,
    required this.averageOrderValue,
    required this.ordersThisPeriod,
    required this.revenueThisPeriod,
    required this.ordersGrowth,
    required this.revenueGrowth,
  });

  final int totalOrders;
  final double totalRevenue;
  final double averageOrderValue;
  final int ordersThisPeriod;
  final double revenueThisPeriod;
  final double ordersGrowth;
  final double revenueGrowth;

  factory SalesSummary.fromJson(Map<String, dynamic> json) {
    return SalesSummary(
      totalOrders: (json['totalOrders'] as num?)?.toInt() ?? 0,
      totalRevenue: (json['totalRevenue'] as num?)?.toDouble() ?? 0,
      averageOrderValue: (json['averageOrderValue'] as num?)?.toDouble() ?? 0,
      ordersThisPeriod: (json['ordersThisPeriod'] as num?)?.toInt() ?? 0,
      revenueThisPeriod: (json['revenueThisPeriod'] as num?)?.toDouble() ?? 0,
      ordersGrowth: (json['ordersGrowth'] as num?)?.toDouble() ?? 0,
      revenueGrowth: (json['revenueGrowth'] as num?)?.toDouble() ?? 0,
    );
  }
}

class StatusBreakdownItem {
  StatusBreakdownItem({
    required this.status,
    required this.count,
    required this.revenue,
  });

  final String status;
  final int count;
  final double revenue;

  factory StatusBreakdownItem.fromJson(Map<String, dynamic> json) {
    return StatusBreakdownItem(
      status: json['status'] as String? ?? '',
      count: (json['count'] as num?)?.toInt() ?? 0,
      revenue: (json['revenue'] as num?)?.toDouble() ?? 0,
    );
  }
}

class AnalyticsDataModel {
  AnalyticsDataModel({
    required this.salesSummary,
    required this.statusBreakdown,
  });

  final SalesSummary salesSummary;
  final List<StatusBreakdownItem> statusBreakdown;

  factory AnalyticsDataModel.fromJson(Map<String, dynamic> json) {
    final salesJson = json['salesSummary'];
    final statusJson = json['statusBreakdown'] as List<dynamic>? ?? [];
    return AnalyticsDataModel(
      salesSummary: salesJson is Map<String, dynamic>
          ? SalesSummary.fromJson(salesJson)
          : SalesSummary(
              totalOrders: 0,
              totalRevenue: 0,
              averageOrderValue: 0,
              ordersThisPeriod: 0,
              revenueThisPeriod: 0,
              ordersGrowth: 0,
              revenueGrowth: 0,
            ),
      statusBreakdown: statusJson
          .whereType<Map<String, dynamic>>()
          .map(StatusBreakdownItem.fromJson)
          .toList(),
    );
  }
}

