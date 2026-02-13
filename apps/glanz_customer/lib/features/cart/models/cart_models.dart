import 'package:flutter/foundation.dart';

import '../../home/models/home_models.dart';

@immutable
class Cart {
  final String id;
  final String userId;
  final List<CartItem> items;
  final double? total; // Optional, might be calculated on client or server

  const Cart({
    required this.id,
    required this.userId,
    required this.items,
    this.total,
  });

  factory Cart.fromJson(Map<String, dynamic> json) {
    return Cart(
      id: json['id'] as String,
      userId: json['user_id'] as String,
      items:
          (json['cart_items'] as List<dynamic>?)
              ?.map((e) => CartItem.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      total: _calculateTotal(json['cart_items']),
    );
  }

  // Helper to calc total if not provided by DB view
  static double _calculateTotal(List<dynamic>? items) {
    if (items == null) return 0.0;
    double sum = 0;
    for (final item in items) {
      // Assuming item has variant data populated
      final quantity = item['quantity'] as int;
      final variant = item['product_variants'];
      if (variant != null) {
        final price = (variant['price'] as num).toDouble();
        sum += price * quantity;
      }
    }
    return sum;
  }

  double get calculatedTotal {
    return items.fold(0, (sum, item) => sum + (item.price * item.quantity));
  }

  Cart copyWith({
    String? id,
    String? userId,
    List<CartItem>? items,
    double? total,
  }) {
    return Cart(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      items: items ?? this.items,
      total: total ?? this.total,
    );
  }
}

@immutable
class CartItem {
  final String id;
  final String variantId;
  final int quantity;
  final ProductVariant? variant;
  final ProductWithVariants?
  product; // The parent product usually needed for name/image

  const CartItem({
    required this.id,
    required this.variantId,
    required this.quantity,
    this.variant,
    this.product,
  });

  factory CartItem.fromJson(Map<String, dynamic> json) {
    ProductVariant? variant;
    ProductWithVariants? product;

    if (json['product_variants'] != null) {
      variant = ProductVariant.fromJson(json['product_variants']);
      // Assuming the view or query joins product via variant -> product
      // Or we need to fetch it.
      // Often Supabase query: cart_items(..., product_variants(..., products(...)))
      if (json['product_variants']['products'] != null) {
        product = ProductWithVariants.fromJson(
          json['product_variants']['products'],
        );
      }
    }

    return CartItem(
      id: json['id'] as String,
      variantId: json['variant_id'] as String,
      quantity: json['quantity'] as int,
      variant: variant,
      product: product,
    );
  }

  double get price => variant?.price ?? 0.0;
  String get name => product?.name ?? 'Unknown Product';
  String? get imageUrl => product?.primaryImageUrl;

  CartItem copyWith({
    String? id,
    String? variantId,
    int? quantity,
    ProductVariant? variant,
    ProductWithVariants? product,
  }) {
    return CartItem(
      id: id ?? this.id,
      variantId: variantId ?? this.variantId,
      quantity: quantity ?? this.quantity,
      variant: variant ?? this.variant,
      product: product ?? this.product,
    );
  }
}
