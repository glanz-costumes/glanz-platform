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

class RevenueTrendData {
  RevenueTrendData({
    required this.date,
    required this.revenue,
    required this.orders,
  });

  final String date;
  final double revenue;
  final int orders;
}

class ProductPerformanceData {
  ProductPerformanceData({
    required this.productId,
    required this.productName,
    required this.totalOrders,
    required this.totalRevenue,
    required this.totalQuantity,
  });

  final String productId;
  final String productName;
  final int totalOrders;
  final double totalRevenue;
  final int totalQuantity;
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

class TopCustomer {
  TopCustomer({
    required this.id,
    required this.name,
    required this.totalOrders,
    required this.totalSpent,
    required this.lastOrderDate,
  });

  final String id;
  final String name;
  final int totalOrders;
  final double totalSpent;
  final String lastOrderDate;
}

class CityStats {
  CityStats({
    required this.city,
    required this.orderCount,
    required this.revenue,
  });

  final String city;
  final int orderCount;
  final double revenue;
}

class CustomerInsightsModel {
  CustomerInsightsModel({
    required this.totalCustomers,
    required this.repeatCustomers,
    required this.averageOrderValue,
    required this.totalRevenue,
    required this.topCustomers,
    required this.cityStats,
  });

  final int totalCustomers;
  final int repeatCustomers;
  final double averageOrderValue;
  final double totalRevenue;
  final List<TopCustomer> topCustomers;
  final List<CityStats> cityStats;
}

class AnalyticsDataModel {
  AnalyticsDataModel({
    required this.salesSummary,
    required this.statusBreakdown,
    this.revenueTrends = const [],
    this.productPerformance = const [],
  });

  final SalesSummary salesSummary;
  final List<StatusBreakdownItem> statusBreakdown;
  final List<RevenueTrendData> revenueTrends;
  final List<ProductPerformanceData> productPerformance;

  factory AnalyticsDataModel.fromJson(Map<String, dynamic> json) {
    final salesJson = json['salesSummary'];
    final statusJson = json['statusBreakdown'] as List<dynamic>? ?? [];
    final trendsJson = json['revenueTrends'] as List<dynamic>? ?? [];
    final productsJson = json['productPerformance'] as List<dynamic>? ?? [];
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
      revenueTrends: trendsJson
          .whereType<Map<String, dynamic>>()
          .map((m) => RevenueTrendData(
                date: m['date'] as String? ?? '',
                revenue: (m['revenue'] as num?)?.toDouble() ?? 0,
                orders: (m['orders'] as num?)?.toInt() ?? 0,
              ))
          .toList(),
      productPerformance: productsJson
          .whereType<Map<String, dynamic>>()
          .map((m) => ProductPerformanceData(
                productId: m['product_id'] as String? ?? '',
                productName: m['product_name'] as String? ?? '',
                totalOrders: (m['totalOrders'] as num?)?.toInt() ?? 0,
                totalRevenue: (m['totalRevenue'] as num?)?.toDouble() ?? 0,
                totalQuantity: (m['totalQuantity'] as num?)?.toInt() ?? 0,
              ))
          .toList(),
    );
  }
}

