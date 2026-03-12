import 'package:flutter/foundation.dart';

/// Core models for the home screen.
///
/// These are Dart counterparts to the TypeScript interfaces used in
/// `apps/web-customer/src/types/home.ts` and `product.ts`.

/// A single image associated with a product color.
@immutable
class ProductColorImage {
  final String imageUrl;
  final int sortOrder;

  const ProductColorImage({required this.imageUrl, required this.sortOrder});

  factory ProductColorImage.fromJson(Map<String, dynamic> json) {
    return ProductColorImage(
      imageUrl: json['image_url'] as String? ?? '',
      sortOrder: (json['sort_order'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {'image_url': imageUrl, 'sort_order': sortOrder};
  }
}

/// A color option for a product with its associated images.
@immutable
class ProductColor {
  final String id;
  final String colorName;
  final String colorSlug;
  final List<ProductColorImage> images;

  const ProductColor({
    required this.id,
    required this.colorName,
    required this.colorSlug,
    required this.images,
  });

  /// Returns the first (lowest sort_order) image URL, or null.
  String? get primaryImageUrl =>
      images.isNotEmpty ? images.first.imageUrl : null;

  factory ProductColor.fromJson(Map<String, dynamic> json) {
    final rawImages = json['product_color_images'] as List? ?? [];
    final images =
        rawImages
            .whereType<Map<String, dynamic>>()
            .map(ProductColorImage.fromJson)
            .toList()
          ..sort((a, b) => a.sortOrder.compareTo(b.sortOrder));

    return ProductColor(
      id: json['id'] as String? ?? '',
      colorName: json['color_name'] as String? ?? '',
      colorSlug: json['color_slug'] as String? ?? '',
      images: images,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'color_name': colorName,
      'color_slug': colorSlug,
      'product_color_images': images.map((i) => i.toJson()).toList(),
    };
  }
}

@immutable
class ProductVariant {
  final String id;
  final int stockQuantity;
  final bool isAvailable;
  final double price;
  final double? compareAtPrice;
  final String? colorId;
  final String? color;
  final String? size;
  final String? style;
  final String? material;
  final String? imageUrl;

  const ProductVariant({
    required this.id,
    required this.stockQuantity,
    required this.isAvailable,
    required this.price,
    this.compareAtPrice,
    this.colorId,
    this.color,
    this.size,
    this.style,
    this.material,
    this.imageUrl,
  });

  factory ProductVariant.fromJson(Map<String, dynamic> json) {
    return ProductVariant(
      id: json['id']?.toString() ?? '',
      stockQuantity:
          (json['stock_quantity'] ?? json['stock'] as num?)?.toInt() ?? 0,
      isAvailable:
          (json['is_available'] ?? json['isAvailable']) as bool? ?? false,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      compareAtPrice:
          (json['compare_at_price'] ?? json['originalPrice']) != null
          ? (json['compare_at_price'] ?? json['originalPrice'] as num)
                .toDouble()
          : null,
      colorId: (json['color_id'] ?? json['colorId'])?.toString(),
      color: json['color']?.toString(),
      size: json['size']?.toString(),
      style: json['style']?.toString(),
      material: json['material']?.toString(),
      imageUrl: (json['image_url'] ?? json['imageUrl'])?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'stock_quantity': stockQuantity,
      'is_available': isAvailable,
      'price': price,
      'compare_at_price': compareAtPrice,
      'color_id': colorId,
      'color': color,
      'size': size,
      'style': style,
      'material': material,
      'image_url': imageUrl,
    };
  }
}

@immutable
class CategorySummary {
  final String id;
  final String name;
  final String slug;
  final String? imageUrl;
  final int? productCount;
  final String? parentId;

  const CategorySummary({
    required this.id,
    required this.name,
    required this.slug,
    this.imageUrl,
    this.productCount,
    this.parentId,
    this.bannerUrl,
    this.description,
  });

  final String? bannerUrl;
  final String? description;

  CategorySummary copyWith({
    String? id,
    String? name,
    String? slug,
    String? imageUrl,
    int? productCount,
    String? parentId,
    String? bannerUrl,
    String? description,
  }) {
    return CategorySummary(
      id: id ?? this.id,
      name: name ?? this.name,
      slug: slug ?? this.slug,
      imageUrl: imageUrl ?? this.imageUrl,
      productCount: productCount ?? this.productCount,
      parentId: parentId ?? this.parentId,
      bannerUrl: bannerUrl ?? this.bannerUrl,
      description: description ?? this.description,
    );
  }

  factory CategorySummary.fromJson(Map<String, dynamic> json) {
    return CategorySummary(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      slug: json['slug']?.toString() ?? '',
      imageUrl: (json['image_url'] ?? json['image'])?.toString(),
      productCount: (json['product_count'] ?? json['productCount'] as num?)
          ?.toInt(),
      parentId: (json['parent_id'] ?? json['parentId'])?.toString(),
      bannerUrl: (json['banner_url'] ?? json['bannerUrl'])?.toString(),
      description: (json['description'] ?? json['desc'])?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'slug': slug,
      'image_url': imageUrl,
      'product_count': productCount,
      'parent_id': parentId,
      'banner_url': bannerUrl,
      'description': description,
    };
  }
}

@immutable
class ProductWithVariants {
  final String id;
  final String name;
  final String slug;
  final double basePrice;
  final double? compareAtPrice;
  final String? primaryImageUrl;
  final List<String> imageUrls;
  final DateTime createdAt;
  final double? ratingAverage;
  final int? ratingCount;
  final CategorySummary? category;
  final String? description;
  final String? shortDescription;
  final List<ProductVariant> variants;
  final List<ProductColor> productColors;

  // Color image from product_colors → product_color_images
  final String? _firstColorImageUrl;

  // New fields for product details
  final String? vendorId;
  final String? vendorName;
  final String? sizeChartUrl;
  final List<Map<String, dynamic>>? sizeChartTable;
  final List<Map<String, dynamic>>? sizeChartColumns;
  final String? sizeChartGuidelines;
  final String? metaTitle;
  final String? metaDescription;

  // Social proof fields
  final int? viewCount;
  final int? orderCount;
  final List<String> tags;
  final String? listingMode;

  final String? preferredColorId;
  final String? preferredVariantId;

  const ProductWithVariants({
    required this.id,
    required this.name,
    required this.slug,
    required this.basePrice,
    this.compareAtPrice,
    this.primaryImageUrl,
    required this.imageUrls,
    required this.createdAt,
    this.ratingAverage,
    this.ratingCount,
    this.category,
    this.description,
    this.shortDescription,
    required this.variants,
    this.productColors = const [],
    String? firstColorImageUrl,
    this.vendorId,
    this.vendorName,
    this.sizeChartUrl,
    this.sizeChartTable,
    this.sizeChartGuidelines,
    this.sizeChartColumns,
    this.metaTitle,
    this.metaDescription,
    this.viewCount,
    this.orderCount,
    this.tags = const [],
    this.listingMode,
    this.preferredColorId,
    this.preferredVariantId,
  }) : _firstColorImageUrl = firstColorImageUrl;

  /// The best available image URL, matching the web's fallback chain:
  /// colorImage → primary_image_url → image_urls[0] → null
  String? get displayImageUrl {
    if (preferredColorId != null) {
      final preferredColor = productColors.cast<ProductColor?>().firstWhere(
        (c) => c!.id == preferredColorId,
        orElse: () => null,
      );
      if (preferredColor != null && preferredColor.images.isNotEmpty) {
        return preferredColor.images.first.imageUrl;
      }
    }
    return _firstColorImageUrl ??
        primaryImageUrl ??
        (imageUrls.isNotEmpty ? imageUrls.first : null);
  }

  ProductWithVariants copyWith({
    String? preferredColorId,
    String? preferredVariantId,
    String? firstColorImageUrl,
  }) {
    return ProductWithVariants(
      id: id,
      name: name,
      slug: slug,
      basePrice: basePrice,
      compareAtPrice: compareAtPrice,
      primaryImageUrl: primaryImageUrl,
      imageUrls: imageUrls,
      createdAt: createdAt,
      ratingAverage: ratingAverage,
      ratingCount: ratingCount,
      category: category,
      description: description,
      shortDescription: shortDescription,
      variants: variants,
      productColors: productColors,
      firstColorImageUrl: firstColorImageUrl ?? _firstColorImageUrl,
      vendorId: vendorId,
      vendorName: vendorName,
      sizeChartUrl: sizeChartUrl,
      sizeChartTable: sizeChartTable,
      sizeChartGuidelines: sizeChartGuidelines,
      sizeChartColumns: sizeChartColumns,
      metaTitle: metaTitle,
      metaDescription: metaDescription,
      viewCount: viewCount,
      orderCount: orderCount,
      tags: tags,
      listingMode: listingMode,
      preferredColorId: preferredColorId ?? this.preferredColorId,
      preferredVariantId: preferredVariantId ?? this.preferredVariantId,
    );
  }

  /// Extract the first color image URL from product_colors JSON data.
  static String? _extractFirstColorImage(Map<String, dynamic> json) {
    final colors = json['product_colors'] as List?;
    if (colors == null || colors.isEmpty) return null;
    for (final color in colors) {
      if (color is Map<String, dynamic>) {
        final images = color['product_color_images'] as List?;
        if (images != null && images.isNotEmpty) {
          // Sort by sort_order and take first
          final sorted =
              List<Map<String, dynamic>>.from(
                images.whereType<Map<String, dynamic>>(),
              )..sort(
                (a, b) => ((a['sort_order'] as num?)?.toInt() ?? 0).compareTo(
                  (b['sort_order'] as num?)?.toInt() ?? 0,
                ),
              );
          if (sorted.isNotEmpty) {
            final url = sorted.first['image_url'] as String?;
            if (url != null && url.isNotEmpty) return url;
          }
        }
      }
    }
    return null;
  }

  factory ProductWithVariants.fromJson(Map<String, dynamic> json) {
    final imagesFromImages = (json['images'] as List?)
        ?.whereType<String>()
        .toList();
    final imageUrls = (json['image_urls'] as List?)
        ?.whereType<String>()
        .toList();
    final primaryImage =
        (json['primary_image_url'] ?? json['image']) as String?;

    return ProductWithVariants(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Unnamed Product',
      slug: json['slug']?.toString() ?? '',
      basePrice: (json['base_price'] as num? ?? json['price'] as num? ?? 0)
          .toDouble(),
      compareAtPrice:
          (json['compare_at_price'] ?? json['originalPrice']) != null
          ? (json['compare_at_price'] ?? json['originalPrice'] as num)
                .toDouble()
          : null,
      primaryImageUrl: primaryImage,
      imageUrls:
          imagesFromImages ??
          imageUrls ??
          (primaryImage != null ? [primaryImage] : const []),
      createdAt:
          DateTime.tryParse(json['created_at']?.toString() ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
      ratingAverage: (json['rating_average'] ?? json['rating'] as num?)
          ?.toDouble(),
      ratingCount: (json['rating_count'] ?? json['reviewCount'] as num?)
          ?.toInt(),
      category: json['categories'] != null
          ? (json['categories'] is Map
                ? CategorySummary.fromJson(
                    json['categories'] as Map<String, dynamic>,
                  )
                : (json['categories'] is List &&
                          (json['categories'] as List).isNotEmpty &&
                          (json['categories'] as List).first is Map
                      ? CategorySummary.fromJson(
                          (json['categories'] as List).first
                              as Map<String, dynamic>,
                        )
                      : null))
          : (json['category'] != null && json['category'] is Map
                ? CategorySummary.fromJson(
                    json['category'] as Map<String, dynamic>,
                  )
                : null),
      description: json['description']?.toString(),
      shortDescription: (json['short_description'] ?? json['shortDescription'])
          ?.toString(),
      variants: (json['product_variants'] ?? json['variants'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductVariant>(ProductVariant.fromJson)
          .toList(growable: false),
      productColors: (json['product_colors'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductColor>(ProductColor.fromJson)
          .toList(growable: false),
      firstColorImageUrl: _extractFirstColorImage(json),
      vendorId: json['vendor_id']?.toString(),
      vendorName: json['vendors'] != null
          ? (json['vendors'] is Map
                ? (json['vendors'] as Map<String, dynamic>)['store_name']
                      ?.toString()
                : (json['vendors'] is List &&
                          (json['vendors'] as List).isNotEmpty &&
                          (json['vendors'] as List).first is Map
                      ? (json['vendors'] as List).first['store_name']
                            ?.toString()
                      : null))
          : (json['vendor'] != null
                ? (json['vendor'] is Map
                      ? (json['vendor'] as Map<String, dynamic>)['storeName']
                            ?.toString()
                      : (json['vendor'] is List &&
                                (json['vendor'] as List).isNotEmpty &&
                                (json['vendor'] as List).first is Map
                            ? (json['vendor'] as List).first['storeName']
                                  ?.toString()
                            : null))
                : null),
      sizeChartUrl: json['size_chart_url']?.toString(),
      sizeChartTable: (json['size_chart_table'] as List?)
          ?.where((e) => e is Map)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList(),
      sizeChartGuidelines: json['size_chart_guidelines']?.toString(),
      sizeChartColumns: (json['size_chart_columns'] as List?)
          ?.where((e) => e is Map)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList(),
      metaTitle: json['meta_title']?.toString(),
      metaDescription: json['meta_description']?.toString(),
      viewCount: (json['view_count'] ?? json['viewCount'] as num?)?.toInt(),
      orderCount: (json['order_count'] ?? json['totalSales'] as num?)?.toInt(),
      tags: (json['tags'] as List?)?.whereType<String>().toList() ?? const [],
      listingMode: json['listing_mode']?.toString(),
      preferredColorId: json['preferred_color_id']?.toString(),
      preferredVariantId: json['preferred_variant_id']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'slug': slug,
      'base_price': basePrice,
      'compare_at_price': compareAtPrice,
      'primary_image_url': primaryImageUrl,
      'image_urls': imageUrls,
      'created_at': createdAt.toIso8601String(),
      'rating_average': ratingAverage,
      'rating_count': ratingCount,
      'categories': category?.toJson(),
      'description': description,
      'product_variants': variants.map((v) => v.toJson()).toList(),
      'product_colors': productColors.map((c) => c.toJson()).toList(),
      'vendor_id': vendorId,
      'vendors': vendorName != null ? {'store_name': vendorName} : null,
      'size_chart_url': sizeChartUrl,
      'size_chart_table': sizeChartTable,
      'size_chart_guidelines': sizeChartGuidelines,
      'meta_title': metaTitle,
      'meta_description': metaDescription,
      'view_count': viewCount,
      'order_count': orderCount,
      'tags': tags,
      'listing_mode': listingMode,
      'preferred_color_id': preferredColorId,
      'preferred_variant_id': preferredVariantId,
    };
  }
}

@immutable
class BannerRow {
  final String id;
  final String title;
  final String? subtitle;
  final String? imageUrl;
  final String? mobileImageUrl;
  final String? buttonText;
  final String? linkType;
  final String? linkUrl;
  final String? categorySlug;
  final String? productId;
  final String? videoUrl;

  const BannerRow({
    required this.id,
    required this.title,
    this.subtitle,
    this.imageUrl,
    this.mobileImageUrl,
    this.buttonText,
    this.linkType,
    this.linkUrl,
    this.categorySlug,
    this.productId,
    this.videoUrl,
  });

  factory BannerRow.fromJson(Map<String, dynamic> json) {
    // Handle both snake_case (new API) and camelCase (old API / raw Supabase)
    return BannerRow(
      id: json['id'] as String,
      title: json['title'] as String? ?? '',
      subtitle: json['subtitle'] as String?,
      imageUrl: (json['image_url'] ?? json['image']) as String?,
      mobileImageUrl:
          (json['mobile_image_url'] ??
                  json['mobileImage'] ??
                  json['image_url'] ??
                  json['image'])
              as String?,
      buttonText: (json['button_text'] ?? json['buttonText']) as String?,
      linkType: (json['link_type'] ?? json['linkType']) as String?,
      linkUrl: (json['link_url'] ?? json['linkUrl']) as String?,
      categorySlug:
          (json['categories'] as Map<String, dynamic>?)?['slug'] as String? ??
          json['categorySlug'] as String?,
      productId: (json['product_id'] ?? json['productId']) as String?,
      videoUrl:
          (json['video_url'] ?? json['videoUrl'] ?? json['video']) as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'subtitle': subtitle,
      'image_url': imageUrl,
      'mobile_image_url': mobileImageUrl,
      'button_text': buttonText,
      'link_type': linkType,
      'link_url': linkUrl,
      'categories': categorySlug != null ? {'slug': categorySlug} : null,
      'product_id': productId,
      'video_url': videoUrl,
    };
  }
}

@immutable
class PromotionProduct {
  final String id;
  final String name;
  final String slug;
  final double basePrice;
  final double? compareAtPrice;
  final String? primaryImageUrl;
  final List<String> imageUrls;
  final String? firstColorImageUrl;
  final CategorySummary? category;
  final DateTime createdAt;
  final double? ratingAverage;
  final int? ratingCount;
  final List<ProductVariant> variants;

  const PromotionProduct({
    required this.id,
    required this.name,
    required this.slug,
    required this.basePrice,
    this.compareAtPrice,
    this.primaryImageUrl,
    this.imageUrls = const [],
    this.firstColorImageUrl,
    this.category,
    required this.createdAt,
    this.ratingAverage,
    this.ratingCount,
    required this.variants,
  });

  /// Best available image URL using the same chain as web:
  /// colorImage → primary_image_url → image_urls[0] → null
  String? get displayImageUrl =>
      firstColorImageUrl ??
      primaryImageUrl ??
      (imageUrls.isNotEmpty ? imageUrls.first : null);

  factory PromotionProduct.fromJson(Map<String, dynamic> json) {
    final primaryImage =
        (json['primary_image_url'] ?? json['image']) as String?;
    final imageUrls =
        (json['image_urls'] as List?)?.whereType<String>().toList() ??
        (primaryImage != null ? [primaryImage] : const []);

    return PromotionProduct(
      id: json['id']?.toString() ?? '',
      name: (json['name'] ?? 'Unnamed Product').toString(),
      slug: (json['slug'] ?? '').toString(),
      basePrice: (json['base_price'] ?? json['price'] as num? ?? 0).toDouble(),
      compareAtPrice:
          (json['compare_at_price'] ?? json['originalPrice']) != null
          ? (json['compare_at_price'] ?? json['originalPrice'] as num)
                .toDouble()
          : null,
      primaryImageUrl: primaryImage,
      imageUrls: imageUrls,
      firstColorImageUrl: ProductWithVariants._extractFirstColorImage(json),
      category: json['categories'] != null
          ? (json['categories'] is Map
                ? CategorySummary.fromJson(
                    json['categories'] as Map<String, dynamic>,
                  )
                : (json['categories'] is List &&
                          (json['categories'] as List).isNotEmpty
                      ? CategorySummary.fromJson(
                          (json['categories'] as List).first
                              as Map<String, dynamic>,
                        )
                      : null))
          : (json['category'] != null
                ? CategorySummary.fromJson(
                    json['category'] as Map<String, dynamic>,
                  )
                : null),
      createdAt:
          DateTime.tryParse(json['created_at']?.toString() ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
      ratingAverage: (json['rating_average'] ?? json['rating'] as num?)
          ?.toDouble(),
      ratingCount: (json['rating_count'] ?? json['reviewCount'] as num?)
          ?.toInt(),
      variants: (json['product_variants'] ?? json['variants'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductVariant>(ProductVariant.fromJson)
          .toList(growable: false),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'slug': slug,
      'base_price': basePrice,
      'compare_at_price': compareAtPrice,
      'primary_image_url': primaryImageUrl,
      'image_urls': imageUrls,
      'categories': category?.toJson(),
      'created_at': createdAt.toIso8601String(),
      'rating_average': ratingAverage,
      'rating_count': ratingCount,
      'product_variants': variants.map((v) => v.toJson()).toList(),
    };
  }
}

@immutable
class PromotionRow {
  final String id;
  final List<PromotionProduct> products;

  const PromotionRow({required this.id, required this.products});

  factory PromotionRow.fromJson(Map<String, dynamic> json) {
    final productsData = json['products'];
    List<PromotionProduct> products = [];

    if (productsData is List) {
      products = productsData
          .whereType<Map<String, dynamic>>()
          .map<PromotionProduct>(PromotionProduct.fromJson)
          .toList(growable: false);
    } else if (productsData is Map<String, dynamic>) {
      products = [PromotionProduct.fromJson(productsData)];
    }

    return PromotionRow(id: json['id']?.toString() ?? '', products: products);
  }

  Map<String, dynamic> toJson() {
    return {'id': id, 'products': products.map((p) => p.toJson()).toList()};
  }
}

@immutable
class ReviewSummary {
  final String id;
  final int rating;
  final String comment;
  final DateTime createdAt;
  final String? userName;
  final String? userAvatarUrl;
  final String? productName;
  final String? productSlug;

  const ReviewSummary({
    required this.id,
    required this.rating,
    required this.comment,
    required this.createdAt,
    this.userName,
    this.userAvatarUrl,
    this.productName,
    this.productSlug,
  });

  factory ReviewSummary.fromJson(Map<String, dynamic> json) {
    final user = json['users'] as Map<String, dynamic>?;
    final product = json['products'] as Map<String, dynamic>?;
    return ReviewSummary(
      id: json['id'] as String,
      rating: (json['rating'] as num?)?.toInt() ?? 0,
      comment: json['comment'] as String? ?? '',
      createdAt:
          DateTime.tryParse(json['created_at'] as String? ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
      userName: user?['full_name'] as String?,
      userAvatarUrl: user?['avatar_url'] as String?,
      productName: product?['name'] as String?,
      productSlug: product?['slug'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'rating': rating,
      'comment': comment,
      'created_at': createdAt.toIso8601String(),
      'users': {'full_name': userName, 'avatar_url': userAvatarUrl},
      'products': {'name': productName, 'slug': productSlug},
    };
  }
}

@immutable
class VendorSummary {
  final String id;
  final String storeName;
  final String slug;
  final String? logoUrl;
  final double? ratingAverage;
  final int? ratingCount;
  final String? description;

  const VendorSummary({
    required this.id,
    required this.storeName,
    required this.slug,
    this.logoUrl,
    this.ratingAverage,
    this.ratingCount,
    this.description,
  });

  factory VendorSummary.fromJson(Map<String, dynamic> json) {
    return VendorSummary(
      id: json['id'] as String,
      storeName: json['store_name'] as String? ?? '',
      slug: (json['slug'] ?? json['store_slug']) as String? ?? '',
      logoUrl: json['logo_url'] as String?,
      ratingAverage: (json['rating_average'] as num?)?.toDouble(),
      ratingCount: (json['rating_count'] as num?)?.toInt(),
      description: json['description'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'store_name': storeName,
      'store_slug': slug,
      'logo_url': logoUrl,
      'rating_average': ratingAverage,
      'rating_count': ratingCount,
      'description': description,
    };
  }
}

/// A display item for the grid — either a normal product or a color-split card.
class ListingItem {
  final ProductWithVariants product;
  final ProductColor? color; // non-null for split_by_color items

  const ListingItem({required this.product, this.color});

  String get id => color != null ? '${product.id}-${color!.id}' : product.id;

  String get displayName =>
      color != null ? '${product.name} - ${color!.colorName}' : product.name;

  String? get displayImage => color?.primaryImageUrl ?? product.displayImageUrl;

  double get price => product.basePrice;

  double? get comparePrice => product.compareAtPrice;
}

/// Aggregated home data used by the controller/state.
@immutable
class HomeData {
  final List<BannerRow> banners;
  final List<ProductWithVariants> newArrivals;
  final List<ProductWithVariants> bestSellers;
  final List<PromotionRow> promotions;
  final List<ProductWithVariants> featuredProducts;
  final List<ProductWithVariants> trendingProducts;
  final Map<String, double> genderMinPrices;
  final List<ReviewSummary> topReviews;
  final List<VendorSummary> featuredVendors;

  const HomeData({
    required this.banners,
    required this.newArrivals,
    required this.bestSellers,
    required this.promotions,
    required this.featuredProducts,
    required this.trendingProducts,
    required this.genderMinPrices,
    required this.topReviews,
    required this.featuredVendors,
  });

  factory HomeData.empty() => const HomeData(
    banners: [],
    newArrivals: [],
    bestSellers: [],
    promotions: [],
    featuredProducts: [],
    trendingProducts: [],
    genderMinPrices: {},
    topReviews: [],
    featuredVendors: [],
  );

  Map<String, dynamic> toJson() {
    return {
      'banners': banners.map((e) => e.toJson()).toList(),
      'newArrivals': newArrivals.map((e) => e.toJson()).toList(),
      'bestSellers': bestSellers.map((e) => e.toJson()).toList(),
      'promotions': promotions.map((e) => e.toJson()).toList(),
      'featuredProducts': featuredProducts.map((e) => e.toJson()).toList(),
      'trendingProducts': trendingProducts.map((e) => e.toJson()).toList(),
      'genderMinPrices': genderMinPrices,
      'topReviews': topReviews.map((e) => e.toJson()).toList(),
      'featuredVendors': featuredVendors.map((e) => e.toJson()).toList(),
    };
  }

  factory HomeData.fromJson(Map<String, dynamic> json) {
    return HomeData(
      banners: (json['banners'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<BannerRow>((e) => BannerRow.fromJson(e))
          .toList(),
      newArrivals: (json['newArrivals'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
          .toList(),
      bestSellers: (json['bestSellers'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
          .toList(),
      promotions: (json['promotions'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<PromotionRow>((e) => PromotionRow.fromJson(e))
          .toList(),
      featuredProducts: (json['featuredProducts'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
          .toList(),
      trendingProducts: (json['trendingProducts'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ProductWithVariants>((e) => ProductWithVariants.fromJson(e))
          .toList(),
      genderMinPrices: (json['genderMinPrices'] as Map? ?? {}).map(
        (k, v) => MapEntry(k.toString(), (v as num?)?.toDouble() ?? 0.0),
      ),
      topReviews: (json['topReviews'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<ReviewSummary>((e) => ReviewSummary.fromJson(e))
          .toList(),
      featuredVendors: (json['featuredVendors'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map<VendorSummary>((e) => VendorSummary.fromJson(e))
          .toList(),
    );
  }
}

@immutable
class ProductReview {
  final String id;
  final int rating;
  final String? title;
  final String? content;
  final DateTime createdAt;
  final String userId;
  final String? userName;
  final String? userAvatarUrl;
  final List<String>? images;

  const ProductReview({
    required this.id,
    required this.rating,
    this.title,
    this.content,
    required this.createdAt,
    required this.userId,
    this.userName,
    this.userAvatarUrl,
    this.images,
  });

  factory ProductReview.fromJson(Map<String, dynamic> json) {
    final user = (json['users'] ?? json['user']) as Map<String, dynamic>?;
    return ProductReview(
      id: json['id'] as String,
      rating: (json['rating'] as num?)?.toInt() ?? 0,
      title: json['title'] as String?,
      content:
          json['comment'] as String?, // Web uses 'comment' in ReviewSummary
      createdAt:
          DateTime.tryParse(json['created_at'] as String? ?? '') ??
          DateTime.now(),
      userId: json['user_id'] as String? ?? '',
      userName: user?['full_name'] as String?,
      userAvatarUrl: user?['avatar_url'] as String?,
      images: (json['images'] as List?)?.whereType<String>().toList(),
    );
  }
}
