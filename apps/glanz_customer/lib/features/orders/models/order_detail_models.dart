import 'package:flutter/foundation.dart';

/// Full order detail model with items, payment, and shipping address.
@immutable
class OrderDetail {
  final String id;
  final String? orderNumber;
  final String userId;
  final String? vendorId;
  final VendorDetail? vendor;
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
  final DateTime? updatedAt;
  final List<OrderItemDetail> items;
  final PaymentDetail? payment;

  const OrderDetail({
    required this.id,
    this.orderNumber,
    required this.userId,
    this.vendorId,
    this.vendor,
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
    this.updatedAt,
    required this.items,
    this.payment,
  });

  factory OrderDetail.fromJson(Map<String, dynamic> json) {
    // Parse shipping_address from JSONB
    OrderShippingAddress? address;
    final addressJson = (json['shipping_address'] ?? json['shippingAddress']);
    if (addressJson != null && addressJson is Map<String, dynamic>) {
      address = OrderShippingAddress.fromJson(addressJson);
    }

    // Parse order items
    final itemsJson =
        (json['order_items'] ?? json['orderItems']) as List<dynamic>? ?? [];
    final items = itemsJson
        .whereType<Map<String, dynamic>>()
        .map<OrderItemDetail>((e) => OrderItemDetail.fromJson(e))
        .toList();

    // Parse payment
    PaymentDetail? payment;
    final paymentsJson = json['payments'] as List<dynamic>? ?? [];
    if (paymentsJson.isNotEmpty && paymentsJson.first is Map<String, dynamic>) {
      payment = PaymentDetail.fromJson(
        paymentsJson.first as Map<String, dynamic>,
      );
    }

    // Parse vendor
    VendorDetail? vendor;
    final vendorJson = json['vendor'];
    if (vendorJson != null && vendorJson is Map<String, dynamic>) {
      vendor = VendorDetail.fromJson(vendorJson);
    }

    return OrderDetail(
      id: json['id']?.toString() ?? '',
      orderNumber: (json['order_number'] ?? json['orderNumber'])?.toString(),
      userId:
          (json['user_id'] ?? json['customer_id'] ?? json['userId'])
              ?.toString() ??
          '',
      vendorId: (json['vendor_id'] ?? json['vendorId'])?.toString(),
      vendor: vendor,
      status: json['status']?.toString() ?? 'pending',
      totalAmount:
          (json['total_amount'] ?? json['totalAmount'] as num?)?.toDouble() ??
          0,
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0,
      taxAmount:
          (json['tax_amount'] ?? json['taxAmount'] as num?)?.toDouble() ?? 0,
      shippingAmount:
          (json['shipping_amount'] ?? json['shippingAmount'] as num?)
              ?.toDouble() ??
          0,
      discountAmount:
          (json['discount_amount'] ?? json['discountAmount'] as num?)
              ?.toDouble() ??
          0,
      shippingAddress: address,
      estimatedDeliveryDate:
          (json['estimated_delivery_date'] ?? json['estimatedDeliveryDate'])
              ?.toString(),
      shippedAt: json['shipped_at'] != null
          ? DateTime.tryParse(json['shipped_at'] as String)
          : null,
      deliveredAt: json['delivered_at'] != null
          ? DateTime.tryParse(json['delivered_at'] as String)
          : null,
      trackingNumber: (json['tracking_number'] ?? json['trackingNumber'])
          ?.toString(),
      trackingUrl: (json['tracking_url'] ?? json['trackingUrl'])?.toString(),
      customerNotes: (json['customer_notes'] ?? json['customerNotes'])
          ?.toString(),
      invoiceNumber: (json['invoice_number'] ?? json['invoiceNumber'])
          ?.toString(),
      invoiceUrl:
          (json['invoice_url'] ?? json['invoiceUrl'])?.toString() ??
          (([
                'placed',
                'confirmed',
                'processing',
                'shipped',
                'delivered',
              ].contains(json['status']?.toString().toLowerCase() ?? 'pending'))
              ? '/api/orders/${json['id']}/invoice'
              : null),
      createdAt:
          DateTime.tryParse(json['created_at']?.toString() ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
      updatedAt: json['updated_at'] != null
          ? DateTime.tryParse(json['updated_at'] as String)
          : null,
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
    imageUrl = (variant?['image_url'] ?? variant?['imageUrl'])?.toString();

    // 2. Color-specific gallery image
    if ((imageUrl == null || imageUrl.isEmpty) && product != null) {
      final colorToMatch = variant?['color']?.toString();
      final productColors =
          (product['product_colors'] ?? product['productColors'])
              as List<dynamic>?;

      // 2a. Match by variant color
      if (colorToMatch != null && productColors != null) {
        for (final pc in productColors) {
          if (pc is Map<String, dynamic>) {
            if ((pc['color_name'] ?? pc['colorName'])
                    ?.toString()
                    .toLowerCase() ==
                colorToMatch.toLowerCase()) {
              final imgs =
                  (pc['product_color_images'] ?? pc['productColorImages'])
                      as List<dynamic>?;
              if (imgs != null && imgs.isNotEmpty) {
                final sorted =
                    List<Map<String, dynamic>>.from(
                      imgs.whereType<Map<String, dynamic>>(),
                    )..sort(
                      (a, b) =>
                          ((a['sort_order'] ?? a['sortOrder'] as num?) ?? 0)
                              .compareTo(
                                (b['sort_order'] ?? b['sortOrder'] as num?) ??
                                    0,
                              ),
                    );
                if (sorted.isNotEmpty) {
                  imageUrl =
                      (sorted.first['image_url'] ?? sorted.first['imageUrl'])
                          ?.toString();
                }
                if (imageUrl != null && imageUrl.isNotEmpty) break;
              }
            }
          }
        }
      }

      // 2b. Fallback: any first color image
      if ((imageUrl == null || imageUrl.isEmpty) &&
          productColors != null &&
          productColors.isNotEmpty) {
        for (final pc in productColors) {
          if (pc is Map<String, dynamic>) {
            final imgs =
                (pc['product_color_images'] ?? pc['productColorImages'])
                    as List<dynamic>?;
            if (imgs != null && imgs.isNotEmpty) {
              final sorted =
                  List<Map<String, dynamic>>.from(
                    imgs.whereType<Map<String, dynamic>>(),
                  )..sort(
                    (a, b) => ((a['sort_order'] ?? a['sortOrder'] as num?) ?? 0)
                        .compareTo(
                          (b['sort_order'] ?? b['sortOrder'] as num?) ?? 0,
                        ),
                  );
              if (sorted.isNotEmpty) {
                imageUrl =
                    (sorted.first['image_url'] ?? sorted.first['imageUrl'])
                        ?.toString();
              }
              if (imageUrl != null && imageUrl.isNotEmpty) break;
            }
          }
        }
      }
    }

    // 3. Snapshot from order_items
    if (imageUrl == null || imageUrl.isEmpty) {
      imageUrl = (json['product_image_url'] ?? json['productImageUrl'])
          ?.toString();
    }

    // 4. Product primary_image_url
    if ((imageUrl == null || imageUrl.isEmpty) && product != null) {
      imageUrl = (product['primary_image_url'] ?? product['primaryImageUrl'])
          ?.toString();
    }

    // 5. Product image_urls[0]
    if ((imageUrl == null || imageUrl.isEmpty) && product != null) {
      final urls =
          (product['image_urls'] ?? product['imageUrls']) as List<dynamic>?;
      if (urls != null && urls.isNotEmpty) {
        imageUrl = urls.first?.toString();
      }
    }

    return OrderItemDetail(
      id: json['id']?.toString() ?? '',
      orderId: (json['order_id'] ?? json['orderId'])?.toString() ?? '',
      productId: (json['product_id'] ?? json['productId'])?.toString() ?? '',
      variantId: (json['variant_id'] ?? json['variantId'])?.toString() ?? '',
      productName:
          (json['product_name'] ?? json['productName'])?.toString() ??
          'Product',
      variantName: (json['variant_name'] ?? json['variantName'])?.toString(),
      productImageUrl: imageUrl,
      unitPrice:
          (json['unit_price'] ?? json['unitPrice'] as num?)?.toDouble() ?? 0,
      quantity: (json['quantity'] as num?)?.toInt() ?? 1,
      totalPrice:
          (json['total_price'] ?? json['totalPrice'] as num?)?.toDouble() ?? 0,
      isReturned:
          json['is_returned'] as bool? ?? json['isReturned'] as bool? ?? false,
      returnedAt: json['returned_at'] != null
          ? DateTime.tryParse(json['returned_at'] as String)
          : null,
      returnReason: (json['return_reason'] ?? json['returnReason'])?.toString(),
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
      fullName: (json['full_name'] ?? json['fullName'])?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      addressLine1:
          (json['address_line1'] ??
                  json['address_line_1'] ??
                  json['addressLine1'])
              ?.toString() ??
          '',
      addressLine2:
          (json['address_line2'] ??
                  json['address_line_2'] ??
                  json['addressLine2'])
              ?.toString(),
      city: json['city']?.toString() ?? '',
      state: json['state']?.toString() ?? '',
      postalCode:
          (json['postal_code'] ??
                  json['postalCode'] ??
                  json['zip_code'] ??
                  json['zipCode'])
              ?.toString() ??
          '',
      country: json['country']?.toString(),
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
      id: json['id']?.toString() ?? '',
      orderId: (json['order_id'] ?? json['orderId'])?.toString() ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0,
      status: json['status']?.toString() ?? 'pending',
      gateway: json['gateway']?.toString(),
      gatewayPaymentId: (json['gateway_payment_id'] ?? json['gatewayPaymentId'])
          ?.toString(),
      transactionId: (json['transaction_id'] ?? json['transactionId'])
          ?.toString(),
      failureReason: (json['failure_reason'] ?? json['failureReason'])
          ?.toString(),
      refundAmount: (json['refund_amount'] ?? json['refundAmount'] as num?)
          ?.toDouble(),
      paidAt: json['paid_at'] != null
          ? DateTime.tryParse(json['paid_at'] as String)
          : null,
      createdAt:
          DateTime.tryParse(json['created_at']?.toString() ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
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

@immutable
class VendorDetail {
  final String id;
  final String storeName;
  final String? addressLine1;
  final String? city;
  final String? state;
  final String? pincode;
  final String? gstNumber;
  final String? panNumber;

  const VendorDetail({
    required this.id,
    required this.storeName,
    this.addressLine1,
    this.city,
    this.state,
    this.pincode,
    this.gstNumber,
    this.panNumber,
  });

  factory VendorDetail.fromJson(Map<String, dynamic> json) {
    return VendorDetail(
      id: json['id']?.toString() ?? '',
      storeName:
          (json['store_name'] ?? json['storeName'])?.toString() ??
          'Glanz Ecommerce',
      addressLine1: (json['address_line1'] ?? json['addressLine1'])?.toString(),
      city: json['city']?.toString(),
      state: json['state']?.toString(),
      pincode: json['pincode']?.toString(),
      gstNumber: (json['gst_number'] ?? json['gstNumber'])?.toString(),
      panNumber: (json['pan_number'] ?? json['panNumber'])?.toString(),
    );
  }
}
