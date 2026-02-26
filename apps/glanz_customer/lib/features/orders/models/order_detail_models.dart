import 'package:flutter/foundation.dart';

/// Full order detail model with items, payment, and shipping address.
@immutable
class OrderDetail {
  final String id;
  final String? orderNumber;
  final String userId;
  final String? vendorId;
  final String status;
  final double totalAmount;
  final double subtotal;
  final double taxAmount;
  final double shippingAmount;
  final double discountAmount;
  final OrderShippingAddress? shippingAddress;
  final String? estimatedDeliveryDate;
  final DateTime? shippedAt;
  final DateTime? deliveredAt;
  final String? trackingNumber;
  final String? trackingUrl;
  final String? customerNotes;
  final String? invoiceNumber;
  final String? invoiceUrl;
  final DateTime createdAt;
  final List<OrderItemDetail> items;
  final PaymentDetail? payment;

  const OrderDetail({
    required this.id,
    this.orderNumber,
    required this.userId,
    this.vendorId,
    required this.status,
    required this.totalAmount,
    required this.subtotal,
    required this.taxAmount,
    required this.shippingAmount,
    required this.discountAmount,
    this.shippingAddress,
    this.estimatedDeliveryDate,
    this.shippedAt,
    this.deliveredAt,
    this.trackingNumber,
    this.trackingUrl,
    this.customerNotes,
    this.invoiceNumber,
    this.invoiceUrl,
    required this.createdAt,
    required this.items,
    this.payment,
  });

  factory OrderDetail.fromJson(Map<String, dynamic> json) {
    // Parse shipping_address from JSONB
    OrderShippingAddress? address;
    if (json['shipping_address'] != null &&
        json['shipping_address'] is Map<String, dynamic>) {
      address = OrderShippingAddress.fromJson(
        json['shipping_address'] as Map<String, dynamic>,
      );
    }

    // Parse order items
    final itemsJson = json['order_items'] as List<dynamic>? ?? [];
    final items = itemsJson
        .map((e) => OrderItemDetail.fromJson(e as Map<String, dynamic>))
        .toList();

    // Parse payment (first payment record)
    PaymentDetail? payment;
    final paymentsJson = json['payments'] as List<dynamic>? ?? [];
    if (paymentsJson.isNotEmpty) {
      payment = PaymentDetail.fromJson(
        paymentsJson.first as Map<String, dynamic>,
      );
    }

    return OrderDetail(
      id: json['id'] as String,
      orderNumber: json['order_number'] as String?,
      userId: json['user_id'] as String? ?? json['customer_id'] as String,
      vendorId: json['vendor_id'] as String?,
      status: json['status'] as String,
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0,
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0,
      taxAmount: (json['tax_amount'] as num?)?.toDouble() ?? 0,
      shippingAmount: (json['shipping_amount'] as num?)?.toDouble() ?? 0,
      discountAmount: (json['discount_amount'] as num?)?.toDouble() ?? 0,
      shippingAddress: address,
      estimatedDeliveryDate: json['estimated_delivery_date'] as String?,
      shippedAt: json['shipped_at'] != null
          ? DateTime.tryParse(json['shipped_at'] as String)
          : null,
      deliveredAt: json['delivered_at'] != null
          ? DateTime.tryParse(json['delivered_at'] as String)
          : null,
      trackingNumber: json['tracking_number'] as String?,
      trackingUrl: json['tracking_url'] as String?,
      customerNotes: json['customer_notes'] as String?,
      invoiceNumber: json['invoice_number'] as String?,
      invoiceUrl: json['invoice_url'] as String?,
      createdAt: DateTime.parse(json['created_at'] as String),
      items: items,
      payment: payment,
    );
  }
}

@immutable
class OrderItemDetail {
  final String id;
  final String orderId;
  final String productId;
  final String variantId;
  final String productName;
  final String? variantName;
  final String? productImageUrl;
  final double unitPrice;
  final int quantity;
  final double totalPrice;
  final bool isReturned;
  final DateTime? returnedAt;
  final String? returnReason;

  const OrderItemDetail({
    required this.id,
    required this.orderId,
    required this.productId,
    required this.variantId,
    required this.productName,
    this.variantName,
    this.productImageUrl,
    required this.unitPrice,
    required this.quantity,
    required this.totalPrice,
    this.isReturned = false,
    this.returnedAt,
    this.returnReason,
  });

  factory OrderItemDetail.fromJson(Map<String, dynamic> json) {
    // Resolve image with full fallback chain
    String? imageUrl;
    final variant = json['variant'] as Map<String, dynamic>?;
    final product = json['product'] as Map<String, dynamic>?;

    // 1. Variant image_url
    imageUrl = variant?['image_url'] as String?;

    // 2. Color-specific gallery image
    if ((imageUrl == null || imageUrl.isEmpty) && product != null) {
      final colorToMatch = variant?['color'] as String?;
      final productColors = product['product_colors'] as List<dynamic>?;

      // 2a. Match by variant color
      if (colorToMatch != null && productColors != null) {
        for (final pc in productColors) {
          final cm = pc as Map<String, dynamic>;
          if ((cm['color_name'] as String?)?.toLowerCase() ==
              colorToMatch.toLowerCase()) {
            final imgs = cm['product_color_images'] as List<dynamic>?;
            if (imgs != null && imgs.isNotEmpty) {
              final sorted = List<Map<String, dynamic>>.from(imgs)
                ..sort(
                  (a, b) => ((a['sort_order'] as num?) ?? 0).compareTo(
                    (b['sort_order'] as num?) ?? 0,
                  ),
                );
              imageUrl = sorted.first['image_url'] as String?;
              break;
            }
          }
        }
      }

      // 2b. Fallback: any first color image
      if ((imageUrl == null || imageUrl.isEmpty) &&
          productColors != null &&
          productColors.isNotEmpty) {
        for (final pc in productColors) {
          final cm = pc as Map<String, dynamic>;
          final imgs = cm['product_color_images'] as List<dynamic>?;
          if (imgs != null && imgs.isNotEmpty) {
            final sorted = List<Map<String, dynamic>>.from(imgs)
              ..sort(
                (a, b) => ((a['sort_order'] as num?) ?? 0).compareTo(
                  (b['sort_order'] as num?) ?? 0,
                ),
              );
            imageUrl = sorted.first['image_url'] as String?;
            if (imageUrl != null && imageUrl.isNotEmpty) break;
          }
        }
      }
    }

    // 3. Snapshot from order_items
    if (imageUrl == null || imageUrl.isEmpty) {
      imageUrl = json['product_image_url'] as String?;
    }

    // 4. Product primary_image_url
    if ((imageUrl == null || imageUrl.isEmpty) && product != null) {
      imageUrl = product['primary_image_url'] as String?;
    }

    // 5. Product image_urls[0]
    if ((imageUrl == null || imageUrl.isEmpty) && product != null) {
      final urls = product['image_urls'] as List<dynamic>?;
      if (urls != null && urls.isNotEmpty) {
        imageUrl = urls.first as String?;
      }
    }

    return OrderItemDetail(
      id: json['id'] as String,
      orderId: json['order_id'] as String,
      productId: json['product_id'] as String,
      variantId: json['variant_id'] as String,
      productName: json['product_name'] as String? ?? 'Product',
      variantName: json['variant_name'] as String?,
      productImageUrl: imageUrl,
      unitPrice: (json['unit_price'] as num?)?.toDouble() ?? 0,
      quantity: (json['quantity'] as num?)?.toInt() ?? 1,
      totalPrice: (json['total_price'] as num?)?.toDouble() ?? 0,
      isReturned: json['is_returned'] as bool? ?? false,
      returnedAt: json['returned_at'] != null
          ? DateTime.tryParse(json['returned_at'] as String)
          : null,
      returnReason: json['return_reason'] as String?,
    );
  }
}

@immutable
class OrderShippingAddress {
  final String fullName;
  final String phone;
  final String addressLine1;
  final String? addressLine2;
  final String city;
  final String state;
  final String postalCode;
  final String? country;

  const OrderShippingAddress({
    required this.fullName,
    required this.phone,
    required this.addressLine1,
    this.addressLine2,
    required this.city,
    required this.state,
    required this.postalCode,
    this.country,
  });

  factory OrderShippingAddress.fromJson(Map<String, dynamic> json) {
    return OrderShippingAddress(
      fullName: json['full_name'] as String? ?? '',
      phone: json['phone'] as String? ?? '',
      addressLine1:
          json['address_line1'] as String? ??
          json['address_line_1'] as String? ??
          '',
      addressLine2:
          json['address_line2'] as String? ?? json['address_line_2'] as String?,
      city: json['city'] as String? ?? '',
      state: json['state'] as String? ?? '',
      postalCode:
          json['postal_code'] as String? ?? json['zip_code'] as String? ?? '',
      country: json['country'] as String?,
    );
  }

  String get formattedAddress {
    final parts = <String>[addressLine1];
    if (addressLine2 != null && addressLine2!.isNotEmpty) {
      parts.add(addressLine2!);
    }
    parts.add('$city, $state $postalCode');
    if (country != null && country!.isNotEmpty) {
      parts.add(country!);
    }
    return parts.join('\n');
  }
}

@immutable
class PaymentDetail {
  final String id;
  final String orderId;
  final double amount;
  final String status;
  final String? gateway;
  final String? gatewayPaymentId;
  final String? transactionId;
  final String? failureReason;
  final double? refundAmount;
  final DateTime? paidAt;
  final DateTime createdAt;

  const PaymentDetail({
    required this.id,
    required this.orderId,
    required this.amount,
    required this.status,
    this.gateway,
    this.gatewayPaymentId,
    this.transactionId,
    this.failureReason,
    this.refundAmount,
    this.paidAt,
    required this.createdAt,
  });

  factory PaymentDetail.fromJson(Map<String, dynamic> json) {
    return PaymentDetail(
      id: json['id'] as String,
      orderId: json['order_id'] as String,
      amount: (json['amount'] as num?)?.toDouble() ?? 0,
      status: json['status'] as String? ?? 'pending',
      gateway: json['gateway'] as String?,
      gatewayPaymentId: json['gateway_payment_id'] as String?,
      transactionId: json['transaction_id'] as String?,
      failureReason: json['failure_reason'] as String?,
      refundAmount: (json['refund_amount'] as num?)?.toDouble(),
      paidAt: json['paid_at'] != null
          ? DateTime.tryParse(json['paid_at'] as String)
          : null,
      createdAt: DateTime.parse(json['created_at'] as String),
    );
  }

  String get displayMethod {
    if (gateway == null) return 'Cash on Delivery';
    switch (gateway!.toLowerCase()) {
      case 'razorpay':
        return 'Online Payment';
      case 'cod':
        return 'Cash on Delivery';
      default:
        return gateway!;
    }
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
      case 'refunded':
        return 'Refunded';
      default:
        return status;
    }
  }
}
