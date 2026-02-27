import 'package:flutter/foundation.dart';

import '../../home/models/home_models.dart';

@immutable
class Cart {
  final String userId;
  final List<CartItem> items;
  final double? total;

  const Cart({required this.userId, required this.items, this.total});

  factory Cart.fromJson(String userId, List<dynamic> itemsJson) {
    final items = itemsJson
        .map((e) => CartItem.fromJson(e as Map<String, dynamic>))
        .toList();

    return Cart(userId: userId, items: items, total: _calculateTotal(items));
  }

  static double _calculateTotal(List<CartItem> items) {
    return items.fold(0, (sum, item) => sum + (item.price * item.quantity));
  }

  double get calculatedTotal => _calculateTotal(items);

  /// Group cart items by vendor (matching web layout).
  List<VendorGroup> get vendorGroups {
    final Map<String, List<CartItem>> grouped = {};
    for (final item in items) {
      final vendorId = item.product?.vendorId ?? 'unknown';
      (grouped[vendorId] ??= []).add(item);
    }
    return grouped.entries.map((e) {
      final firstItem = e.value.first;
      return VendorGroup(
        vendorId: e.key,
        vendorName: firstItem.product?.vendorName ?? 'Unknown Seller',
        items: e.value,
      );
    }).toList();
  }

  Cart copyWith({String? userId, List<CartItem>? items, double? total}) {
    return Cart(
      userId: userId ?? this.userId,
      items: items ?? this.items,
      total: total ?? this.total,
    );
  }
}

/// A group of cart items from the same vendor (matching web design).
@immutable
class VendorGroup {
  final String vendorId;
  final String vendorName;
  final List<CartItem> items;

  const VendorGroup({
    required this.vendorId,
    required this.vendorName,
    required this.items,
  });

  double get subtotal =>
      items.fold(0.0, (sum, item) => sum + (item.price * item.quantity));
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

  double get price {
    // Prioritize product.basePrice to match ProductCard and ProductDetailScreen.
    final bPrice = product?.basePrice ?? 0.0;
    final vPrice = variant?.price ?? 0.0;
    return bPrice > 0 ? bPrice : vPrice;
  }

  String get name => product?.name ?? 'Unknown Product';

  /// Color-aware image resolution matching web logic:
  /// 1. variant.imageUrl
  /// 2. Color-specific gallery image (match variant.color → product_colors.colorName)
  /// 3. product.primaryImageUrl
  /// 4. product.imageUrls[0]
  String? get imageUrl {
    // 1. Variant's own image
    if (variant?.imageUrl != null && variant!.imageUrl!.isNotEmpty) {
      return variant!.imageUrl;
    }

    // 2. Color-specific image from product_colors
    final variantColor = variant?.color;
    if (variantColor != null && product != null) {
      for (final pc in product!.productColors) {
        if (pc.colorName.toLowerCase() == variantColor.toLowerCase()) {
          final colorImg = pc.primaryImageUrl;
          if (colorImg != null && colorImg.isNotEmpty) return colorImg;
        }
      }
    }

    // 3 & 4. Fallback to product-level images
    return product?.primaryImageUrl ??
        (product != null && product!.imageUrls.isNotEmpty
            ? product!.imageUrls.first
            : null);
  }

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
