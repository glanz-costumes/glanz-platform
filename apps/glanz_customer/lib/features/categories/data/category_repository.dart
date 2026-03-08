import 'package:dio/dio.dart';

import '../../home/models/home_models.dart';

class CategoryRepository {
  final Dio _dio;

  CategoryRepository(this._dio);

  Future<List<CategorySummary>> getCategories() async {
    try {
      final response = await _dio.get('/api/categories');
      final List<dynamic> categories = response.data['categories'] ?? [];
      final parsed = categories
          .map((json) => CategorySummary.fromJson(json as Map<String, dynamic>))
          .toList();

      // Filter out test categories and those without images, similar to web's getTopCategories
      return parsed.where((c) {
        final name = c.name.toLowerCase();
        final hasImage = c.imageUrl != null && c.imageUrl!.isNotEmpty;
        final isTest =
            name.contains('aaa') ||
            name.contains('test') ||
            name.contains('demo');
        return hasImage && !isTest;
      }).toList();
    } catch (e) {
      return [];
    }
  }
}
