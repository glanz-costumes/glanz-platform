/// Basic product models used in the vendor Flutter app.
///
/// This mirrors a subset of the web-vendor `Product` and
/// `ProductListResponse` types from `domain/products/types.ts`
/// and `docs/mobile-api/02-vendor-api.md`.
class ProductVariant {
  ProductVariant({
    required this.id,
    required this.name,
    required this.price,
    required this.stockQuantity,
    required this.isAvailable,
    this.size,
    this.color,
    this.imageUrl,
  });

  final String id;
  final String? name;
  final String? size;
  final String? color;
  final double price;
  final int stockQuantity;
  final bool isAvailable;
  final String? imageUrl;

  factory ProductVariant.fromJson(Map<String, dynamic> json) {
    return ProductVariant(
      id: json['id'] as String,
      name: json['name'] as String? ?? json['variant_name'] as String?,
      size: json['size'] as String?,
      color: json['color'] as String?,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      stockQuantity: (json['stock_quantity'] as num?)?.toInt() ?? 0,
      isAvailable: json['is_available'] as bool? ?? false,
      imageUrl: json['image_url'] as String?,
    );
  }
}

class ProductSummary {
  ProductSummary({
    required this.id,
    required this.name,
    required this.basePrice,
    required this.isActive,
    required this.totalStock,
    this.primaryImageUrl,
    this.categoryName,
    this.createdAt,
    this.variants,
  });

  final String id;
  final String name;
  final double basePrice;
  final bool isActive;
  final int totalStock;
  final String? primaryImageUrl;
  final String? categoryName;
  final DateTime? createdAt;
  final List<ProductVariant>? variants;

  factory ProductSummary.fromJson(Map<String, dynamic> json) {
    final createdAtStr = json['created_at'] as String?;
    final variantsJson = json['product_variants'] as List<dynamic>? ??
        json['variants'] as List<dynamic>?;

    return ProductSummary(
      id: json['id'] as String,
      name: json['name'] as String? ?? 'Unnamed product',
      basePrice: (json['base_price'] as num?)?.toDouble() ?? 0,
      isActive: json['is_active'] as bool? ?? false,
      totalStock: (json['total_stock'] as num?)?.toInt() ?? 0,
      primaryImageUrl: json['primary_image_url'] as String?,
      categoryName: (json['category'] as Map<String, dynamic>?)?['name'] as String? ??
          (json['categories'] as Map<String, dynamic>?)?['name'] as String?,
      createdAt: createdAtStr != null ? DateTime.tryParse(createdAtStr) : null,
      variants: variantsJson
          ?.whereType<Map<String, dynamic>>()
          .map(ProductVariant.fromJson)
          .toList(),
    );
  }
}

class ProductListResponse {
  ProductListResponse({
    required this.products,
    required this.total,
    required this.page,
    required this.limit,
    required this.totalPages,
  });

  final List<ProductSummary> products;
  final int total;
  final int page;
  final int limit;
  final int totalPages;

  factory ProductListResponse.fromJson(Map<String, dynamic> json) {
    final productsJson = json['products'] as List<dynamic>? ?? [];
    return ProductListResponse(
      products: productsJson
          .whereType<Map<String, dynamic>>()
          .map(ProductSummary.fromJson)
          .toList(),
      total: json['total'] as int? ??
          (json['pagination'] is Map ? (json['pagination']['total'] as int? ?? 0) : 0),
      page: json['page'] as int? ??
          (json['pagination'] is Map ? (json['pagination']['page'] as int? ?? 1) : 1),
      limit: json['limit'] as int? ??
          (json['pagination'] is Map ? (json['pagination']['limit'] as int? ?? 20) : 20),
      totalPages: json['totalPages'] as int? ??
          (json['pagination'] is Map
              ? (json['pagination']['totalPages'] as int? ?? 1)
              : 1),
    );
  }
}

