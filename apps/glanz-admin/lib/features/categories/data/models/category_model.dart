import 'package:hive/hive.dart';

part 'category_model.g.dart';

@HiveType(typeId: 4)
class Category {
  @HiveField(0)
  final String id;
  @HiveField(1)
  final String name;
  @HiveField(2)
  final String? slug;
  @HiveField(3)
  final String? description;
  @HiveField(4)
  final String? imageUrl;
  @HiveField(5)
  final String? parentId;
  @HiveField(6)
  final String? eventType;
  @HiveField(7)
  final bool isActive;
  @HiveField(8)
  final DateTime createdAt;
  
  // Runtime fields
  @HiveField(9)
  List<Category> children;
  @HiveField(10)
  int productCount;

  Category({
    required this.id,
    required this.name,
    this.slug,
    this.description,
    this.imageUrl,
    this.parentId,
    this.eventType,
    required this.isActive,
    required this.createdAt,
    this.children = const [],
    this.productCount = 0,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'],
      name: json['name'],
      slug: json['slug'],
      description: json['description'],
      imageUrl: json['image_url'],
      parentId: json['parent_id'],
      eventType: json['event_type'],
      isActive: json['is_active'] ?? true,
      createdAt: DateTime.parse(json['created_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'slug': slug,
      'description': description,
      'image_url': imageUrl,
      'parent_id': parentId,
      'event_type': eventType,
      'is_active': isActive,
    };
  }
}
