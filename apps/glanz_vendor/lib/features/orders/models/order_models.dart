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
    this.customerName,
    this.customerEmail,
    this.itemsCount = 0,
    this.paymentStatus,
  });

  final String id;
  final String orderNumber;
  final String status;
  final double totalAmount;
  final DateTime createdAt;
  final String? customerName;
  final String? customerEmail;
  final int itemsCount;
  final String? paymentStatus;

  factory OrderSummary.fromJson(Map<String, dynamic> json) {
    final createdAtStr = json['created_at'] as String? ?? '';
    // Supabase returns relation as object or sometimes as single-element array
    final customerRaw = json['customer'];
    Map<String, dynamic>? customer;
    if (customerRaw is Map<String, dynamic>) {
      customer = customerRaw;
    } else if (customerRaw is List && customerRaw.isNotEmpty) {
      final first = customerRaw.first;
      if (first is Map<String, dynamic>) customer = first;
    }
    final orderItems = json['order_items'] as List<dynamic>? ?? [];
    final payments = json['payments'] as List<dynamic>? ?? [];
    String? paymentStatus;
    if (payments.isNotEmpty) {
      final p = payments.first;
      if (p is Map<String, dynamic>) {
        paymentStatus = p['status'] as String?;
      }
    }

    return OrderSummary(
      id: json['id'] as String? ?? '',
      orderNumber: json['order_number'] as String? ?? '',
      status: json['status'] as String? ?? 'pending',
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0,
      createdAt: DateTime.tryParse(createdAtStr) ?? DateTime.now(),
      customerName: customer?['full_name'] as String?,
      customerEmail: customer?['email'] as String?,
      itemsCount: orderItems.length,
      paymentStatus: paymentStatus,
    );
  }
}

class OrderStats {
  const OrderStats({
    this.totalOrders = 0,
    this.pendingOrders = 0,
    this.totalRevenue = 0,
    this.totalCommission = 0,
    this.revenueAfterCommission = 0,
  });

  final int totalOrders;
  final int pendingOrders;
  final double totalRevenue;
  final double totalCommission;
  final double revenueAfterCommission;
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

/// Full order detail for the order detail screen.
class OrderDetail {
  OrderDetail({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.subtotal,
    required this.taxAmount,
    required this.shippingAmount,
    required this.discountAmount,
    required this.commissionAmount,
    required this.createdAt,
    this.customer,
    this.shippingAddress,
    this.orderItems = const [],
    this.payments = const [],
    this.customerNotes,
    this.vendorNotes,
    this.trackingNumber,
    this.trackingUrl,
    this.estimatedDeliveryDate,
    this.shippedAt,
    this.deliveredAt,
    this.updatedAt,
    this.paymentMethodAtOrderTime,
  });

  final String id;
  final String orderNumber;
  final String status;
  final double totalAmount;
  final double subtotal;
  final double taxAmount;
  final double shippingAmount;
  final double discountAmount;
  final double commissionAmount;
  final DateTime createdAt;
  final OrderCustomer? customer;
  final OrderAddress? shippingAddress;
  final List<OrderItem> orderItems;
  final List<OrderPayment> payments;
  final String? customerNotes;
  final String? vendorNotes;
  final String? trackingNumber;
  final String? trackingUrl;
  final DateTime? estimatedDeliveryDate;
  final DateTime? shippedAt;
  final DateTime? deliveredAt;
  final DateTime? updatedAt;
  final String? paymentMethodAtOrderTime;

  factory OrderDetail.fromJson(Map<String, dynamic> json) {
    final customer = json['customer'] as Map<String, dynamic>?;
    final addr = json['shipping_address'] as Map<String, dynamic>?;
    final items = (json['order_items'] as List<dynamic>?) ?? [];
    final pays = (json['payments'] as List<dynamic>?) ?? [];

    return OrderDetail(
      id: json['id'] as String? ?? '',
      orderNumber: json['order_number'] as String? ?? '',
      status: json['status'] as String? ?? 'pending',
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0,
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0,
      taxAmount: (json['tax_amount'] as num?)?.toDouble() ?? 0,
      shippingAmount: (json['shipping_amount'] as num?)?.toDouble() ?? 0,
      discountAmount: (json['discount_amount'] as num?)?.toDouble() ?? 0,
      commissionAmount: (json['commission_amount'] as num?)?.toDouble() ?? 0,
      createdAt: DateTime.tryParse(json['created_at'] as String? ?? '') ?? DateTime.now(),
      customer: customer != null ? OrderCustomer.fromJson(customer) : null,
      shippingAddress: addr != null ? OrderAddress.fromJson(addr) : null,
      orderItems: items.whereType<Map<String, dynamic>>().map(OrderItem.fromJson).toList(),
      payments: pays.whereType<Map<String, dynamic>>().map(OrderPayment.fromJson).toList(),
      customerNotes: json['customer_notes'] as String?,
      vendorNotes: json['vendor_notes'] as String?,
      trackingNumber: json['tracking_number'] as String?,
      trackingUrl: json['tracking_url'] as String?,
      estimatedDeliveryDate: _parseDate(json['estimated_delivery_date']),
      shippedAt: _parseDate(json['shipped_at']),
      deliveredAt: _parseDate(json['delivered_at']),
      updatedAt: _parseDate(json['updated_at']),
      paymentMethodAtOrderTime: json['payment_method_at_order_time'] as String?,
    );
  }

  static DateTime? _parseDate(dynamic v) {
    if (v == null) return null;
    return DateTime.tryParse(v.toString());
  }
}

class OrderCustomer {
  OrderCustomer({
    required this.id,
    this.fullName,
    this.email,
    this.phone,
  });

  final String id;
  final String? fullName;
  final String? email;
  final String? phone;

  factory OrderCustomer.fromJson(Map<String, dynamic> json) {
    return OrderCustomer(
      id: json['id'] as String? ?? '',
      fullName: json['full_name'] as String?,
      email: json['email'] as String?,
      phone: json['phone'] as String?,
    );
  }
}

class OrderAddress {
  OrderAddress({
    this.fullName,
    this.phone,
    this.addressLine1,
    this.addressLine2,
    this.landmark,
    this.city,
    this.state,
    this.pincode,
    this.country,
  });

  final String? fullName;
  final String? phone;
  final String? addressLine1;
  final String? addressLine2;
  final String? landmark;
  final String? city;
  final String? state;
  final String? pincode;
  final String? country;

  factory OrderAddress.fromJson(Map<String, dynamic> json) {
    return OrderAddress(
      fullName: json['full_name'] as String?,
      phone: json['phone'] as String?,
      addressLine1: json['address_line1'] as String?,
      addressLine2: json['address_line2'] as String?,
      landmark: json['landmark'] as String?,
      city: json['city'] as String?,
      state: json['state'] as String?,
      pincode: json['pincode'] as String?,
      country: json['country'] as String?,
    );
  }
}

class OrderItem {
  OrderItem({
    required this.id,
    this.productName,
    this.variantName,
    this.productImageUrl,
    required this.unitPrice,
    required this.quantity,
    required this.totalPrice,
  });

  final String id;
  final String? productName;
  final String? variantName;
  final String? productImageUrl;
  final double unitPrice;
  final int quantity;
  final double totalPrice;

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'] as String? ?? '',
      productName: json['product_name'] as String?,
      variantName: json['variant_name'] as String?,
      productImageUrl: json['product_image_url'] as String?,
      unitPrice: (json['unit_price'] as num?)?.toDouble() ?? 0,
      quantity: (json['quantity'] as num?)?.toInt() ?? 0,
      totalPrice: (json['total_price'] as num?)?.toDouble() ?? 0,
    );
  }
}

class OrderPayment {
  OrderPayment({
    required this.id,
    this.amount,
    this.status,
    this.gateway,
    this.transactionId,
    this.paidAt,
  });

  final String id;
  final double? amount;
  final String? status;
  final String? gateway;
  final String? transactionId;
  final DateTime? paidAt;

  factory OrderPayment.fromJson(Map<String, dynamic> json) {
    return OrderPayment(
      id: json['id'] as String? ?? '',
      amount: (json['amount'] as num?)?.toDouble(),
      status: json['status'] as String?,
      gateway: json['gateway'] as String?,
      transactionId: json['transaction_id'] as String?,
      paidAt: json['paid_at'] != null ? DateTime.tryParse(json['paid_at'].toString()) : null,
    );
  }
}
