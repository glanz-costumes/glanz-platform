import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/api/vendor_api_client.dart';
import '../models/order_models.dart';

/// Create order payload; mirrors web-vendor CreateOrderInput.
class CreateOrderInput {
  CreateOrderInput({
    required this.customerEmail,
    required this.customerPhone,
    this.customerName,
    required this.items,
    required this.shippingAddress,
    this.shippingAmount = 0,
    this.discountAmount = 0,
    this.customerNotes,
    this.vendorNotes,
    this.paymentGateway = 'razorpay',
  });

  final String customerEmail;
  final String customerPhone;
  final String? customerName;
  final List<CreateOrderItemInput> items;
  final CreateOrderShippingAddress shippingAddress;
  final double shippingAmount;
  final double discountAmount;
  final String? customerNotes;
  final String? vendorNotes;
  final String paymentGateway;

  Map<String, dynamic> toJson() => {
        'customerEmail': customerEmail.trim(),
        'customerPhone': customerPhone.trim(),
        if (customerName != null && customerName!.trim().isNotEmpty)
          'customerName': customerName!.trim(),
        'items': items.map((e) => e.toJson()).toList(),
        'shippingAddress': shippingAddress.toJson(),
        'shippingAmount': shippingAmount,
        'discountAmount': discountAmount,
        if (customerNotes != null && customerNotes!.trim().isNotEmpty)
          'customerNotes': customerNotes!.trim(),
        if (vendorNotes != null && vendorNotes!.trim().isNotEmpty)
          'vendorNotes': vendorNotes!.trim(),
        'paymentGateway': paymentGateway,
      };
}

class CreateOrderItemInput {
  CreateOrderItemInput({
    required this.productId,
    this.variantId,
    required this.quantity,
    required this.unitPrice,
  });

  final String productId;
  final String? variantId;
  final int quantity;
  final double unitPrice;

  Map<String, dynamic> toJson() => {
        'product_id': productId,
        if (variantId != null && variantId!.isNotEmpty) 'variant_id': variantId,
        'quantity': quantity,
        'unit_price': unitPrice,
      };
}

class CreateOrderShippingAddress {
  CreateOrderShippingAddress({
    required this.fullName,
    required this.phone,
    required this.addressLine1,
    this.addressLine2,
    this.landmark,
    required this.city,
    required this.state,
    required this.pincode,
    this.country = 'India',
  });

  final String fullName;
  final String phone;
  final String addressLine1;
  final String? addressLine2;
  final String? landmark;
  final String city;
  final String state;
  final String pincode;
  final String country;

  Map<String, dynamic> toJson() => {
        'full_name': fullName.trim(),
        'phone': phone.trim(),
        'address_line1': addressLine1.trim(),
        if (addressLine2 != null && addressLine2!.trim().isNotEmpty)
          'address_line2': addressLine2!.trim(),
        if (landmark != null && landmark!.trim().isNotEmpty)
          'landmark': landmark!.trim(),
        'city': city.trim(),
        'state': state.trim(),
        'pincode': pincode.trim(),
        'country': country.trim().isNotEmpty ? country.trim() : 'India',
      };
}

/// Service for creating orders.
///
/// Strategy:
/// 1. Supabase RPC `create_order_for_vendor` (works without web API).
/// 2. Fallback: vendor web API POST /api/orders.
class CreateOrderService {
  CreateOrderService(this._api, this._vendorId);

  final VendorApiClient _api;
  final String _vendorId;

  SupabaseClient get _supabase => Supabase.instance.client;

  /// Create order. Returns created order with id and order_number.
  Future<OrderDetail> createOrder(CreateOrderInput input) async {
    // Try RPC first (works when web API is unreachable)
    try {
      final res = await _supabase.rpc(
        'create_order_for_vendor',
        params: {
          'p_vendor_id': _vendorId,
          'p_customer_email': input.customerEmail.trim(),
          'p_customer_phone': input.customerPhone.trim(),
          'p_customer_name': input.customerName?.trim(),
          'p_shipping_addr': _shippingAddrToJson(input.shippingAddress),
          'p_items': input.items.map((e) => e.toJson()).toList(),
          'p_shipping_amount': input.shippingAmount,
          'p_discount_amount': input.discountAmount,
          'p_customer_notes': input.customerNotes?.trim(),
          'p_vendor_notes': input.vendorNotes?.trim(),
        },
      );
      if (res is Map<String, dynamic>) {
        return OrderDetail.fromJson(res);
      }
    } catch (e) {
      debugPrint('[CreateOrder] RPC failed: $e');
    }

    // Fallback: web API
    final res = await _api.post('/api/orders', input.toJson());
    final orderJson = res['order'] as Map<String, dynamic>?;
    if (orderJson == null) throw Exception('Invalid response from server');
    return OrderDetail.fromJson(orderJson);
  }

  Map<String, dynamic> _shippingAddrToJson(CreateOrderShippingAddress addr) {
    return {
      'full_name': addr.fullName.trim(),
      'phone': addr.phone.trim(),
      'address_line1': addr.addressLine1.trim(),
      if (addr.addressLine2 != null && addr.addressLine2!.trim().isNotEmpty)
        'address_line2': addr.addressLine2!.trim(),
      if (addr.landmark != null && addr.landmark!.trim().isNotEmpty)
        'landmark': addr.landmark!.trim(),
      'city': addr.city.trim(),
      'state': addr.state.trim(),
      'pincode': addr.pincode.trim(),
      'country': addr.country.trim().isNotEmpty ? addr.country.trim() : 'India',
    };
  }
}
