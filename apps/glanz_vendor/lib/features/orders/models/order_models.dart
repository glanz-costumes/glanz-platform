/// Basic order models for the vendor Flutter app.
///
/// Mirrors a subset of the web-vendor `OrderWithRelations` and
/// `OrderListResponse` types plus the vendor API docs.
class OrderSummary {
  OrderSummary({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.createdAt,
  });

  final String id;
  final String orderNumber;
  final String status;
  final double totalAmount;
  final DateTime createdAt;

  factory OrderSummary.fromJson(Map<String, dynamic> json) {
    final createdAtStr = json['created_at'] as String? ?? '';
    return OrderSummary(
      id: json['id'] as String? ?? '',
      orderNumber: json['order_number'] as String? ?? '',
      status: json['status'] as String? ?? 'pending',
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0,
      createdAt: DateTime.tryParse(createdAtStr) ?? DateTime.now(),
    );
  }
}

class OrderListResponse {
  OrderListResponse({
    required this.orders,
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
  });

  final List<OrderSummary> orders;
  final int page;
  final int limit;
  final int total;
  final int totalPages;

  factory OrderListResponse.fromJson(Map<String, dynamic> json) {
    final ordersJson = json['orders'] as List<dynamic>? ?? [];
    final pagination = json['pagination'] as Map<String, dynamic>? ?? {};
    return OrderListResponse(
      orders: ordersJson
          .whereType<Map<String, dynamic>>()
          .map(OrderSummary.fromJson)
          .toList(),
      page: pagination['page'] as int? ?? 1,
      limit: pagination['limit'] as int? ?? 20,
      total: pagination['total'] as int? ?? 0,
      totalPages: pagination['totalPages'] as int? ?? 1,
    );
  }
}

