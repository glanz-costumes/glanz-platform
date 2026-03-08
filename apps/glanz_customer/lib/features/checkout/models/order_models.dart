import 'package:flutter/foundation.dart';

@immutable
class OrderAddress {
  final String fullName;
  final String phone;
  final String addressLine1;
  final String? addressLine2;
  final String city;
  final String state;
  final String zipCode;

  const OrderAddress({
    required this.fullName,
    required this.phone,
    required this.addressLine1,
    this.addressLine2,
    required this.city,
    required this.state,
    required this.zipCode,
  });

  Map<String, dynamic> toJson() {
    return {
      'full_name': fullName,
      'phone': phone,
      'address_line1': addressLine1,
      'address_line2': addressLine2,
      'city': city,
      'state': state,
      'zip_code': zipCode,
    };
  }
}

/// Result from the `create_order_transaction` RPC.
@immutable
class OrderResult {
  final String orderId;
  final String? orderNumber;
  final String? paymentId;
  final String? razorpayOrderId;

  const OrderResult({
    required this.orderId,
    this.orderNumber,
    this.paymentId,
    this.razorpayOrderId,
  });
}

@immutable
class Order {
  final String id;
  final String userId;
  final String? orderNumber;
  final double totalAmount;
  final String status;
  final DateTime createdAt;
  final List<OrderItemSummary> items;
  final OrderPaymentSummary? payment;

  const Order({
    required this.id,
    required this.userId,
    this.orderNumber,
    required this.totalAmount,
    required this.status,
    required this.createdAt,
    this.items = const [],
    this.payment,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    // Parse order items
    final itemsJson =
        (json['order_items'] ?? json['orderItems']) as List<dynamic>? ?? [];
    final items = itemsJson
        .whereType<Map<String, dynamic>>()
        .map<OrderItemSummary>((e) => OrderItemSummary.fromJson(e))
        .toList();

    // Parse payments
    OrderPaymentSummary? payment;
    final paymentsJson = json['payments'] as List<dynamic>? ?? [];
    if (paymentsJson.isNotEmpty && paymentsJson.first is Map<String, dynamic>) {
      payment = OrderPaymentSummary.fromJson(
        paymentsJson.first as Map<String, dynamic>,
      );
    }

    return Order(
      id: json['id']?.toString() ?? '',
      userId:
          (json['customer_id'] ?? json['user_id'] ?? json['userId'])
              ?.toString() ??
          '',
      orderNumber: (json['order_number'] ?? json['orderNumber'])?.toString(),
      totalAmount:
          (json['total_amount'] ?? json['totalAmount'] as num?)?.toDouble() ??
          0,
      status: json['status']?.toString() ?? 'pending',
      createdAt:
          DateTime.tryParse(json['created_at']?.toString() ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
      items: items,
      payment: payment,
    );
  }
}

/// Lightweight item summary for the orders list view.
@immutable
class OrderItemSummary {
  final String id;
  final String productName;
  final String? productImageUrl;
  final String? variantName;
  final int quantity;
  final double unitPrice;
  final double totalPrice;

  const OrderItemSummary({
    required this.id,
    required this.productName,
    this.productImageUrl,
    this.variantName,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
  });

  factory OrderItemSummary.fromJson(Map<String, dynamic> json) {
    // Resolve image with fallback chain matching web
    String? imageUrl = (json['product_image_url'] ?? json['productImageUrl'])
        ?.toString();

    if (imageUrl == null || imageUrl.isEmpty) {
      final variant = json['variant'] as Map<String, dynamic>?;
      if (variant != null) {
        imageUrl = (variant['image_url'] ?? variant['imageUrl'])?.toString();
      }
    }

    if (imageUrl == null || imageUrl.isEmpty) {
      final product = json['product'] as Map<String, dynamic>?;
      if (product != null) {
        imageUrl = (product['primary_image_url'] ?? product['primaryImageUrl'])
            ?.toString();
        if (imageUrl == null || imageUrl.isEmpty) {
          final imageUrls =
              (product['image_urls'] ?? product['imageUrls']) as List<dynamic>?;
          if (imageUrls != null && imageUrls.isNotEmpty) {
            imageUrl = imageUrls.first?.toString();
          }
        }
      }
    }

    return OrderItemSummary(
      id: json['id']?.toString() ?? '',
      productName:
          (json['product_name'] ?? json['productName'])?.toString() ??
          'Product',
      productImageUrl: imageUrl,
      variantName: (json['variant_name'] ?? json['variantName'])?.toString(),
      quantity: (json['quantity'] as num?)?.toInt() ?? 1,
      unitPrice:
          (json['unit_price'] ?? json['unitPrice'] as num?)?.toDouble() ?? 0,
      totalPrice:
          (json['total_price'] ?? json['totalPrice'] as num?)?.toDouble() ?? 0,
    );
  }
}

/// Lightweight payment summary for the orders list view.
@immutable
class OrderPaymentSummary {
  final String status;
  final String? gateway;

  const OrderPaymentSummary({required this.status, this.gateway});

  factory OrderPaymentSummary.fromJson(Map<String, dynamic> json) {
    return OrderPaymentSummary(
      status: json['status'] as String? ?? 'pending',
      gateway: json['gateway'] as String?,
    );
  }

  String get displayGateway {
    if (gateway == null) return 'COD';
    return gateway!.replaceAll('_', ' ');
  }

  String get displayStatus {
    switch (status.toLowerCase()) {
      case 'completed':
      case 'captured':
        return 'Paid';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      default:
        return status;
    }
  }
}
