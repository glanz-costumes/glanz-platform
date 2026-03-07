import 'package:dio/dio.dart';
import '../../home/models/home_models.dart';

class CategoryRepository {
  final Dio _dio;

  CategoryRepository(this._dio);

  Future<List<CategorySummary>> getCategories() async {
    try {
      final response = await _dio.get('/api/categories');
      final List<dynamic> categories = response.data['categories'] ?? [];
      return categories
          .map((json) => CategorySummary.fromJson(json as Map<String, dynamic>))
          .toList();
    } catch (e) {
      return [];
    }
  }
}
