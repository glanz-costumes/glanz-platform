import 'package:hive/hive.dart';
import '../../../categories/data/models/category_model.dart';

part 'product_model.g.dart';

@HiveType(typeId: 1)
class Product {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String name;
  @HiveField(2)
  final String? description;
  @HiveField(3)
  final String vendorId;
  @HiveField(4)
  final String? categoryId;
  @HiveField(5)
  final DateTime createdAt;
  @HiveField(6)
  final bool isDeleted;
  
  // Relations
  @HiveField(7)
  final VendorData? vendor;
  @HiveField(8)
  final Category? category;
  @HiveField(9)
  final List<ProductVariant>? variants;

  // Computed
  double get minPrice {
    if (variants == null || variants!.isEmpty) return 0.0;
    return variants!.map((v) => v.price).reduce((a, b) => a < b ? a : b);
  }

  double get maxPrice {
    if (variants == null || variants!.isEmpty) return 0.0;
    return variants!.map((v) => v.price).reduce((a, b) => a > b ? a : b);
  }

  String? get mainImage {
    if (variants == null || variants!.isEmpty) return null;
    // Return first variant image or null
    return variants!.firstWhere((v) => v.imageUrl != null, orElse: () => variants!.first).imageUrl;
  }

  int get totalStock {
     if (variants == null || variants!.isEmpty) return 0;
     return variants!.fold(0, (sum, v) => sum + v.stockQuantity);
  }

  Product({
    required this.id,
    required this.name,
    this.description,
    required this.vendorId,
    this.categoryId,
    required this.createdAt,
    required this.isDeleted,
    this.vendor,
    this.category,
    this.variants,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'],
      name: json['name'],
      description: json['description'],
      vendorId: json['vendor_id'],
      categoryId: json['category_id'],
      createdAt: DateTime.parse(json['created_at']),
      isDeleted: json['is_deleted'] ?? false,
      vendor: json['vendor'] != null ? VendorData.fromJson(json['vendor']) : null,
      category: json['category'] != null ? Category.fromJson(json['category']) : null,
      variants: json['variants'] != null 
          ? (json['variants'] as List).map((v) => ProductVariant.fromJson(v)).toList()
          : [],
    );
  }
}

@HiveType(typeId: 2)
class ProductVariant {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String productId;
  @HiveField(2)
  final String? sku;
  @HiveField(3)
  final String? name;
  @HiveField(4)
  final String? size;
  @HiveField(5)
  final String? color;
  @HiveField(6)
  final double price;
  @HiveField(7)
  final double? compareAtPrice;
  @HiveField(8)
  final int stockQuantity;
  @HiveField(9)
  final bool isAvailable;
  @HiveField(10)
  final String? imageUrl;

  ProductVariant({
    required this.id,
    required this.productId,
    this.sku,
    this.name,
    this.size,
    this.color,
    required this.price,
    this.compareAtPrice,
    required this.stockQuantity,
    required this.isAvailable,
    this.imageUrl,
  });

  factory ProductVariant.fromJson(Map<String, dynamic> json) {
    return ProductVariant(
      id: json['id'],
      productId: json['product_id'],
      sku: json['sku'],
      name: json['name'],
      size: json['size'],
      color: json['color'],
      price: (json['price'] as num).toDouble(),
      compareAtPrice: json['compare_at_price'] != null ? (json['compare_at_price'] as num).toDouble() : null,
      stockQuantity: json['stock_quantity'] ?? 0,
      isAvailable: json['is_available'] ?? true,
      imageUrl: json['image_url'],
    );
  }
}

@HiveType(typeId: 3)
class VendorData {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String? storeName;
  @HiveField(2)
  final String? businessName;
  @HiveField(3)
  final String? email;
  @HiveField(4)
  final String? phone;
  @HiveField(5)
  final String? status;

  VendorData({
    required this.id,
    this.storeName,
    this.businessName,
    this.email,
    this.phone,
    this.status,
  });

  factory VendorData.fromJson(Map<String, dynamic> json) {
    return VendorData(
      id: json['id'],
      storeName: json['store_name'],
      businessName: json['business_name'],
      email: json['email'],
      phone: json['phone'],
      status: json['status'],
    );
  }
}
