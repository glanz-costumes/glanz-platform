import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';

class CategoryRepository {
  final Dio _dio;
  final SupabaseClient _supabase = Supabase.instance.client;

  CategoryRepository(this._dio);

  Future<List<CategorySummary>> getCategories() async {
    try {
      final response = await _dio.get('/api/categories');
      final List<dynamic> categories = response.data['categories'] ?? [];
      final parsed = categories
          .map((json) => CategorySummary.fromJson(json as Map<String, dynamic>))
          .toList();

      return _filterAndSortCategories(parsed);
    } catch (e) {
      debugPrint(
        'Error fetching categories via API, falling back to Supabase: $e',
      );
      try {
        final dynamic query = _supabase
            .from('categories')
            .select('*, products(count)');
        final data = await query.eq('is_active', true).is_('parent_id', null);

        if (data == null) return [];

        final List<CategorySummary> parsed = (data as List).map((json) {
          final products = json['products'] as List?;
          final count = (products != null && products.isNotEmpty)
              ? (products[0]['count'] as int? ?? 0)
              : 0;

          final category = CategorySummary.fromJson(
            json as Map<String, dynamic>,
          );
          return category.copyWith(productCount: count);
        }).toList();

        return _filterAndSortCategories(parsed, sortByCount: true);
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for getCategories: $fallbackError');
        return [];
      }
    }
  }

  List<CategorySummary> _filterAndSortCategories(
    List<CategorySummary> categories, {
    bool sortByCount = false,
  }) {
    final filtered = categories.where((c) {
      final name = c.name.toLowerCase();
      final hasImage = c.imageUrl != null && c.imageUrl!.isNotEmpty;
      final isTest =
          name.contains('aaa') ||
          name.contains('test') ||
          name.contains('demo');
      final hasProducts = !sortByCount || (c.productCount ?? 0) > 0;

      return hasImage && !isTest && hasProducts;
    }).toList();

    if (sortByCount) {
      filtered.sort(
        (a, b) => (b.productCount ?? 0).compareTo(a.productCount ?? 0),
      );
    }

    return filtered;
  }
}
