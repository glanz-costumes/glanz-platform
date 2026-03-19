/// Basic product models used in the vendor Flutter app.
///
/// This mirrors a subset of the web-vendor `Product` and
/// `ProductListResponse` types from `domain/products/types.ts`
/// and `docs/mobile-api/02-vendor-api.md`.
class CategorySummary {
  CategorySummary({required this.id, required this.name, this.slug});

  final String id;
  final String name;
  final String? slug;
}

class ProductVariant {
  ProductVariant({
    required this.id,
    required this.name,
    required this.price,
    required this.stockQuantity,
    required this.isAvailable,
    this.size,
    this.color,
    this.sku,
    this.style,
    this.material,
    this.compareAtPrice,
    this.imageUrl,
  });

  final String id;
  final String? name;
  final String? size;
  final String? color;
  final String? sku;
  final String? style;
  final String? material;
  final double price;
  final double? compareAtPrice;
  final int stockQuantity;
  final bool isAvailable;
  final String? imageUrl;

  factory ProductVariant.fromJson(Map<String, dynamic> json) {
    return ProductVariant(
      id: json['id'] as String,
      name: json['name'] as String? ?? json['variant_name'] as String?,
      size: json['size'] as String?,
      color: json['color'] as String?,
      sku: json['sku'] as String?,
      style: json['style'] as String?,
      material: json['material'] as String?,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      compareAtPrice: (json['compare_at_price'] as num?)?.toDouble(),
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
    this.imageUrls = const [],
    this.firstColorImageUrl,
    this.material,
    this.style,
    this.listingMode,
    this.categoryName,
    this.createdAt,
    this.updatedAt,
    this.trackInventory = true,
    this.lowStockThreshold,
    this.variants,
  });

  final String id;
  final String name;
  final double basePrice;
  final bool isActive;
  final int totalStock;
  final String? primaryImageUrl;
  final List<String> imageUrls;
  final String? firstColorImageUrl;
  final String? material;
  final String? style;
  final String? listingMode;
  final String? categoryName;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final bool trackInventory;
  final int? lowStockThreshold;
  final List<ProductVariant>? variants;

  /// 3-level fallback matching web-vendor:
  /// primary_image_url → first color image → first image_urls entry
  /// 4-level fallback for vendor list:
  /// first variant image -> primary_image_url -> first color image -> first image_urls entry
  String? get thumbnailUrl {
    // 1. First variant image
    if (variants != null && variants!.isNotEmpty) {
      final vImg = variants!.first.imageUrl;
      if (vImg != null && vImg.isNotEmpty) return vImg;
    }

    // 2. Primary / Rest of fallbacks
    return primaryImageUrl ??
        firstColorImageUrl ??
        (imageUrls.isNotEmpty ? imageUrls.first : null);
  }

  factory ProductSummary.fromJson(Map<String, dynamic> json) {
    final createdAtStr = json['created_at'] as String?;
    final updatedAtStr = json['updated_at'] as String?;
    final variantsJson =
        json['product_variants'] as List<dynamic>? ??
        json['variants'] as List<dynamic>?;

    // Parse image_urls array
    final rawUrls = json['image_urls'] as List<dynamic>? ?? [];
    final imageUrls = rawUrls
        .map((u) => u.toString())
        .where((u) => u.isNotEmpty)
        .toList();

    // Extract first color image from joined colors data
    String? firstColorImg;
    final colorsRaw = json['colors'] as List<dynamic>?;
    if (colorsRaw != null) {
      for (final c in colorsRaw.whereType<Map<String, dynamic>>()) {
        final imgs = c['product_color_images'] as List<dynamic>? ?? [];
        for (final img in imgs.whereType<Map<String, dynamic>>()) {
          final url = img['image_url']?.toString() ?? '';
          if (url.isNotEmpty) {
            firstColorImg = url;
            break;
          }
        }
        if (firstColorImg != null) break;
      }
    }

    return ProductSummary(
      id: json['id'] as String,
      name: json['name'] as String? ?? 'Unnamed product',
      basePrice: (json['base_price'] as num?)?.toDouble() ?? 0,
      isActive: json['is_active'] as bool? ?? false,
      totalStock: (json['total_stock'] as num?)?.toInt() ?? 0,
      primaryImageUrl: json['primary_image_url'] as String?,
      imageUrls: imageUrls,
      firstColorImageUrl: firstColorImg,
      material: json['material'] as String?,
      style: json['style'] as String?,
      listingMode: json['listing_mode'] as String?,
      categoryName:
          (json['category'] as Map<String, dynamic>?)?['name'] as String? ??
          (json['categories'] as Map<String, dynamic>?)?['name'] as String?,
      createdAt: createdAtStr != null ? DateTime.tryParse(createdAtStr) : null,
      updatedAt: updatedAtStr != null ? DateTime.tryParse(updatedAtStr) : null,
      trackInventory: json['track_inventory'] as bool? ?? true,
      lowStockThreshold: (json['low_stock_threshold'] as num?)?.toInt(),
      variants: variantsJson
          ?.whereType<Map<String, dynamic>>()
          .map(ProductVariant.fromJson)
          .toList(),
    );
  }
}

/// Full product with all fields for edit screen (mirrors web Product type).
class ProductDetail {
  ProductDetail({
    required this.id,
    required this.name,
    required this.basePrice,
    required this.isActive,
    required this.totalStock,
    this.slug,
    this.description,
    this.shortDescription,
    this.categoryId,
    this.categoryName,
    this.compareAtPrice,
    this.primaryImageUrl,
    this.imageUrls = const [],
    this.gender = const [],
    this.ageGroup = const [],
    this.tags = const [],
    this.trackInventory = true,
    this.lowStockThreshold = 5,
    this.metaTitle,
    this.metaDescription,
    this.createdAt,
    this.updatedAt,
    this.variants = const [],
    this.sizeChartUrl,
    this.sizeChartTable,
    this.sizeChartColumns,
    this.sizeChartGuidelines,
    this.listingMode = 'single',
    this.material,
    this.style,
    this.colors = const [],
    this.sizes = const [],
  });

  final String id;
  final String name;
  final String? slug;
  final String? description;
  final String? shortDescription;
  final String? categoryId;
  final String? categoryName;
  final double basePrice;
  final double? compareAtPrice;
  final String? primaryImageUrl;
  final List<String> imageUrls;
  final List<String> gender;
  final List<String> ageGroup;
  final List<String> tags;
  final bool trackInventory;
  final int lowStockThreshold;
  final bool isActive;
  final int totalStock;
  final String? metaTitle;
  final String? metaDescription;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final List<ProductVariant> variants;
  final String? sizeChartUrl;
  final List<Map<String, dynamic>>? sizeChartTable;
  final List<Map<String, String>>? sizeChartColumns;
  final String? sizeChartGuidelines;
  final String listingMode;
  final String? material;
  final String? style;

  /// Each entry: {name: "Red", images: ["url1", ...]}
  final List<Map<String, dynamic>> colors;

  /// Defined size names, e.g. ["S", "M", "L"]
  final List<String> sizes;

  factory ProductDetail.fromJson(Map<String, dynamic> json) {
    final variantsJson =
        json['product_variants'] as List<dynamic>? ??
        json['variants'] as List<dynamic>?;
    final variants = (variantsJson ?? [])
        .whereType<Map<String, dynamic>>()
        .where((v) => v['is_deleted'] != true)
        .map(ProductVariant.fromJson)
        .toList();

    final imageUrlsRaw = json['image_urls'];
    final imageUrls = imageUrlsRaw is List
        ? (imageUrlsRaw).map((e) => e.toString()).toList()
        : <String>[];

    final genderRaw = json['gender'];
    final gender = genderRaw is List
        ? (genderRaw).map((e) => e.toString()).toList()
        : <String>[];

    final ageGroupRaw = json['age_group'];
    final ageGroup = ageGroupRaw is List
        ? (ageGroupRaw).map((e) => e.toString()).toList()
        : <String>[];

    final tagsRaw = json['tags'];
    final tags = tagsRaw is List
        ? (tagsRaw).map((e) => e.toString()).toList()
        : <String>[];

    final category = json['category'] as Map<String, dynamic>?;
    final categoryName = category?['name'] as String?;

    final sizeChartTableRaw = json['size_chart_table'];
    final sizeChartTable = sizeChartTableRaw is List
        ? (sizeChartTableRaw)
              .whereType<Map<String, dynamic>>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList()
        : null;
    final sizeChartColumnsRaw = json['size_chart_columns'];
    final sizeChartColumns = sizeChartColumnsRaw is List
        ? (sizeChartColumnsRaw)
              .whereType<Map<String, dynamic>>()
              .map(
                (e) => Map<String, String>.from(
                  e.map((k, v) => MapEntry(k.toString(), v?.toString() ?? '')),
                ),
              )
              .toList()
        : null;

    return ProductDetail(
      id: json['id'] as String,
      name: json['name'] as String? ?? 'Unnamed product',
      slug: json['slug'] as String?,
      description: json['description'] as String?,
      shortDescription: json['short_description'] as String?,
      categoryId: json['category_id'] as String?,
      categoryName: categoryName,
      basePrice: (json['base_price'] as num?)?.toDouble() ?? 0,
      compareAtPrice: (json['compare_at_price'] as num?)?.toDouble(),
      primaryImageUrl: json['primary_image_url'] as String?,
      imageUrls: imageUrls,
      gender: gender,
      ageGroup: ageGroup,
      tags: tags,
      trackInventory: json['track_inventory'] as bool? ?? true,
      lowStockThreshold: (json['low_stock_threshold'] as num?)?.toInt() ?? 5,
      isActive: json['is_active'] as bool? ?? false,
      totalStock: (json['total_stock'] as num?)?.toInt() ?? 0,
      metaTitle: json['meta_title'] as String?,
      metaDescription: json['meta_description'] as String?,
      createdAt: _parseDateTime(json['created_at']),
      updatedAt: _parseDateTime(json['updated_at']),
      variants: variants,
      sizeChartUrl: json['size_chart_url'] as String?,
      sizeChartTable: sizeChartTable,
      sizeChartColumns: sizeChartColumns,
      sizeChartGuidelines: json['size_chart_guidelines'] as String?,
      listingMode: json['listing_mode'] as String? ?? 'single',
      material: json['material'] as String?,
      style: json['style'] as String?,
      colors: _parseColors(json['colors']),
      sizes: _parseSizes(json['sizes']),
    );
  }

  static List<Map<String, dynamic>> _parseColors(dynamic raw) {
    if (raw is! List) return [];
    return raw.whereType<Map<String, dynamic>>().map((c) {
      final images =
          (c['product_color_images'] as List<dynamic>?)
              ?.map(
                (img) =>
                    (img as Map<String, dynamic>)['image_url']?.toString() ??
                    '',
              )
              .where((url) => url.isNotEmpty)
              .toList() ??
          <String>[];
      return <String, dynamic>{
        'name': c['color_name']?.toString() ?? '',
        'images': images,
      };
    }).toList();
  }

  static List<String> _parseSizes(dynamic raw) {
    if (raw is! List) return [];
    return raw
        .whereType<Map<String, dynamic>>()
        .map((s) => s['size_name']?.toString() ?? '')
        .where((n) => n.isNotEmpty)
        .toList();
  }

  static DateTime? _parseDateTime(dynamic v) {
    if (v == null) return null;
    return DateTime.tryParse(v.toString());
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
      total:
          json['total'] as int? ??
          (json['pagination'] is Map
              ? (json['pagination']['total'] as int? ?? 0)
              : 0),
      page:
          json['page'] as int? ??
          (json['pagination'] is Map
              ? (json['pagination']['page'] as int? ?? 1)
              : 1),
      limit:
          json['limit'] as int? ??
          (json['pagination'] is Map
              ? (json['pagination']['limit'] as int? ?? 20)
              : 20),
      totalPages:
          json['totalPages'] as int? ??
          (json['pagination'] is Map
              ? (json['pagination']['totalPages'] as int? ?? 1)
              : 1),
    );
  }
}
