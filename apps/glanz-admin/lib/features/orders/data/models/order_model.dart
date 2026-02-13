import 'package:hive/hive.dart';

part 'order_model.g.dart';

@HiveType(typeId: 5)
class Order {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String orderNumber;
  @HiveField(2)
  final DateTime createdAt;
  @HiveField(3)
  final String status;
  @HiveField(4)
  final double totalAmount;
  @HiveField(5)
  final double subtotal;
  @HiveField(6)
  final double taxAmount;
  @HiveField(7)
  final double shippingAmount;
  @HiveField(8)
  final double discountAmount;
  @HiveField(9)
  final double commissionAmount;
  @HiveField(10)
  final double vendorPayable;
  @HiveField(11)
  final String? settlementId;
  @HiveField(12)
  final String? settlementStatus;
  @HiveField(13)
  final String? paymentMethod;
  @HiveField(14)
  final String? paymentStatus;
  @HiveField(15)
  final Map<String, dynamic>? shippingAddress;
  @HiveField(16)
  final VendorInfo? vendor;
  @HiveField(17)
  final CustomerInfo? customer;
  @HiveField(18)
  final List<OrderItem>? items;
  @HiveField(19)
  final List<PaymentInfo>? payments;
  @HiveField(20)
  final int itemsCount;

  Order({
    required this.id,
    required this.orderNumber,
    required this.createdAt,
    required this.status,
    this.totalAmount = 0.0,
    this.subtotal = 0.0,
    this.taxAmount = 0.0,
    this.shippingAmount = 0.0,
    this.discountAmount = 0.0,
    this.commissionAmount = 0.0,
    this.vendorPayable = 0.0,
    this.settlementId,
    this.settlementStatus,
    this.paymentMethod,
    this.paymentStatus,
    this.shippingAddress,
    this.vendor,
    this.customer,
    this.items,
    this.payments,
    this.itemsCount = 0,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'] ?? '',
      orderNumber: json['order_number'] ?? 'N/A',
      createdAt: DateTime.parse(json['created_at']),
      status: json['status'] ?? 'pending',
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0.0,
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0.0,
      taxAmount: (json['tax_amount'] as num?)?.toDouble() ?? 0.0,
      shippingAmount: (json['shipping_amount'] as num?)?.toDouble() ?? 0.0,
      discountAmount: (json['discount_amount'] as num?)?.toDouble() ?? 0.0,
      commissionAmount: (json['commission_amount'] as num?)?.toDouble() ?? 0.0,
      vendorPayable: (json['vendor_payable'] as num?)?.toDouble() ?? 0.0,
      settlementId: json['settlement_id'],
      settlementStatus: json['settlement_status'],
      paymentMethod: json['payment_method_at_order_time'],
      paymentStatus: _parsePaymentStatus(json),
      shippingAddress: json['shipping_address'] as Map<String, dynamic>?,
      vendor: json['vendor'] != null ? VendorInfo.fromJson(json['vendor']) : null,
      customer: json['customer'] != null ? CustomerInfo.fromJson(json['customer']) : null,
      items: json['items'] != null
          ? (json['items'] as List).map((i) => OrderItem.fromJson(i)).toList()
          : null,
      payments: json['payments'] != null
          ? (json['payments'] as List).map((i) => PaymentInfo.fromJson(i)).toList()
          : null,
      itemsCount: json['items_count'] ?? (json['items'] as List?)?.length ?? 0,
    );
  }

  static String? _parsePaymentStatus(Map<String, dynamic> json) {
    if (json['payment_status'] != null) return json['payment_status'];
    // Fallback if payments list is included
    if (json['payments'] != null && (json['payments'] as List).isNotEmpty) {
      return (json['payments'] as List).first['status'];
    }
    return null;
  }
}

@HiveType(typeId: 6)
class OrderItem {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String productName;
  @HiveField(2)
  final String? variantName;
  @HiveField(3)
  final String? productImageUrl;
  @HiveField(4)
  final double unitPrice;
  @HiveField(5)
  final int quantity;
  @HiveField(6)
  final double totalPrice;

  OrderItem({
    required this.id,
    required this.productName,
    this.variantName,
    this.productImageUrl,
    required this.unitPrice,
    required this.quantity,
    required this.totalPrice,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'] ?? '',
      productName: json['product_name'] ?? 'Unknown Product',
      variantName: json['variant_name'],
      productImageUrl: json['product_image_url'],
      unitPrice: (json['unit_price'] as num?)?.toDouble() ?? 0.0,
      quantity: json['quantity'] ?? 1,
      totalPrice: (json['total_price'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

@HiveType(typeId: 7)
class VendorInfo {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String storeName;
  @HiveField(2)
  final String? email;

  VendorInfo({required this.id, required this.storeName, this.email});

  factory VendorInfo.fromJson(Map<String, dynamic> json) {
    return VendorInfo(
      id: json['id'] ?? '',
      storeName: json['store_name'] ?? json['business_name'] ?? 'Unknown Vendor',
      email: json['email'],
    );
  }
}

@HiveType(typeId: 8)
class CustomerInfo {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String fullName;
  @HiveField(2)
  final String? email;
  @HiveField(3)
  final String? phone;

  CustomerInfo({required this.id, required this.fullName, this.email, this.phone});

  factory CustomerInfo.fromJson(Map<String, dynamic> json) {
    return CustomerInfo(
      id: json['id'] ?? '',
      fullName: json['full_name'] ?? 'Unknown Customer',
      email: json['email'],
      phone: json['phone'],
    );
  }
}

@HiveType(typeId: 9)
class PaymentInfo {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String status;
  @HiveField(2)
  final double amount;
  @HiveField(3)
  final String? gateway;

  PaymentInfo({required this.id, required this.status, required this.amount, this.gateway});

  factory PaymentInfo.fromJson(Map<String, dynamic> json) {
    return PaymentInfo(
      id: json['id'] ?? '',
      status: json['status'] ?? 'pending',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      gateway: json['gateway'],
    );
  }
}
