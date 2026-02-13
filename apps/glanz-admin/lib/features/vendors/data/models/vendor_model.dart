import 'package:hive/hive.dart';

part 'vendor_model.g.dart';

@HiveType(typeId: 0)
class Vendor {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String userId;
  @HiveField(2)
  final String storeName;
  @HiveField(3)
  final String storeSlug;
  @HiveField(4)
  final String? description;
  @HiveField(5)
  final String? logoUrl;
  @HiveField(6)
  final String? bannerUrl;
  @HiveField(7)
  final String status;
  @HiveField(8)
  final String? subscriptionPlan;
  @HiveField(9)
  final String businessName;
  @HiveField(10)
  final String? ownerName;
  @HiveField(11)
  final String? gstNumber;
  @HiveField(12)
  final String? panNumber;
  @HiveField(13)
  final String email;
  @HiveField(14)
  final String phone;
  @HiveField(15)
  final String? alternatePhone;
  @HiveField(16)
  final String? addressLine1;
  @HiveField(17)
  final String? addressLine2;
  @HiveField(18)
  final String? city;
  @HiveField(19)
  final String? state;
  @HiveField(20)
  final String? pincode;
  @HiveField(21)
  final int totalProducts;
  @HiveField(22)
  final int totalOrders;
  @HiveField(23)
  final double totalRevenue;
  @HiveField(24)
  final double ratingAverage;
  @HiveField(25)
  final int ratingCount;
  @HiveField(26)
  final DateTime createdAt;
  @HiveField(27)
  final DateTime updatedAt;

  Vendor({
    required this.id,
    required this.userId,
    required this.storeName,
    required this.storeSlug,
    this.description,
    this.logoUrl,
    this.bannerUrl,
    required this.status,
    this.subscriptionPlan,
    required this.businessName,
    this.ownerName,
    this.gstNumber,
    this.panNumber,
    required this.email,
    required this.phone,
    this.alternatePhone,
    this.addressLine1,
    this.addressLine2,
    this.city,
    this.state,
    this.pincode,
    this.totalProducts = 0,
    this.totalOrders = 0,
    this.totalRevenue = 0.0,
    this.ratingAverage = 0.0,
    this.ratingCount = 0,
    required this.createdAt,
    required this.updatedAt,
  });

  factory Vendor.fromJson(Map<String, dynamic> json) {
    return Vendor(
      id: json['id'],
      userId: json['user_id'],
      storeName: json['store_name'],
      storeSlug: json['store_slug'],
      description: json['description'],
      logoUrl: json['logo_url'],
      bannerUrl: json['banner_url'],
      status: json['status'],
      subscriptionPlan: json['subscription_plan'],
      businessName: json['business_name'] ?? '',
      ownerName: json['owner_name'],
      gstNumber: json['gst_number'],
      panNumber: json['pan_number'],
      email: json['email'] ?? '',
      phone: json['phone'] ?? '',
      alternatePhone: json['alternate_phone'],
      addressLine1: json['address_line1'],
      addressLine2: json['address_line2'],
      city: json['city'],
      state: json['state'],
      pincode: json['pincode'],
      totalProducts: (json['total_products'] as num?)?.toInt() ?? 0,
      totalOrders: (json['total_orders'] as num?)?.toInt() ?? 0,
      totalRevenue: (json['total_revenue'] as num?)?.toDouble() ?? 0.0,
      ratingAverage: (json['rating_average'] as num?)?.toDouble() ?? 0.0,
      ratingCount: (json['rating_count'] as num?)?.toInt() ?? 0,
      createdAt: DateTime.parse(json['created_at']),
      updatedAt: DateTime.parse(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'store_name': storeName,
      'store_slug': storeSlug,
      'description': description,
      'logo_url': logoUrl,
      'banner_url': bannerUrl,
      'status': status,
      'subscription_plan': subscriptionPlan,
      'business_name': businessName,
      'owner_name': ownerName,
      'gst_number': gstNumber,
      'pan_number': panNumber,
      'email': email,
      'phone': phone,
      'alternate_phone': alternatePhone,
      'address_line1': addressLine1,
      'address_line2': addressLine2,
      'city': city,
      'state': state,
      'pincode': pincode,
      'total_products': totalProducts,
      'total_orders': totalOrders,
      'total_revenue': totalRevenue,
      'rating_average': ratingAverage,
      'rating_count': ratingCount,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }
}
