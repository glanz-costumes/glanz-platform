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

@immutable
class OrderInput {
  final String userId;
  final OrderAddress address;
  final String paymentMethod; // e.g. 'cod'

  const OrderInput({
    required this.userId,
    required this.address,
    required this.paymentMethod,
  });
}

@immutable
class Order {
  final String id;
  final String userId;
  final double totalAmount;
  final String status;
  final DateTime createdAt;
  // We can add items later if needed for Order History

  const Order({
    required this.id,
    required this.userId,
    required this.totalAmount,
    required this.status,
    required this.createdAt,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'] as String,
      userId: json['user_id'] as String,
      totalAmount: (json['total_amount'] as num).toDouble(),
      status: json['status'] as String,
      createdAt: DateTime.parse(json['created_at'] as String),
    );
  }
}
