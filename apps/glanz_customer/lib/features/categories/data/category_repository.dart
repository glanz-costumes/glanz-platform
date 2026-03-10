import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';

class CategoryRepository {
  final Dio _dio;
  final SupabaseClient _supabase = Supabase.instance.client;

  CategoryRepository(this._dio);

  Future<List<CategorySummary>> getCategories({
    int? limit,
    bool sortByPopularity = true,
    bool filterEmpty = false,
    bool rootOnly = false,
  }) async {
    // Try Supabase directly for most accurate product counts and popularity sorting.
    try {
      var query = _supabase
          .from('categories')
          .select('*, products(count)')
          .eq('is_active', true)
          .eq('is_deleted', false);

      if (rootOnly) {
        query = query.filter('parent_id', 'is', null);
      }

      final data = await query;

      final List<CategorySummary> parsed = (data as List).map((json) {
        final products = json['products'] as List?;
        final count = (products != null && products.isNotEmpty)
            ? (products[0]['count'] as int? ?? 0)
            : 0;

        final category = CategorySummary.fromJson(json as Map<String, dynamic>);
        return category.copyWith(productCount: count);
      }).toList();

      var result = _filterAndSortCategories(
        parsed,
        sortByCount: sortByPopularity,
        filterEmpty: filterEmpty,
      );

      if (limit != null && result.length > limit) {
        result = result.take(limit).toList();
      }

      return result;
    } catch (e) {
      debugPrint('Error fetching categories: $e');
      // If Supabase fails, try API as fallback
      try {
        final response = await _dio.get('/api/categories');
        final List<dynamic> categoriesData = response.data['categories'] ?? [];
        final parsed = categoriesData
            .map(
              (json) => CategorySummary.fromJson(json as Map<String, dynamic>),
            )
            .toList();

        var result = _filterAndSortCategories(
          parsed,
          sortByCount: false,
          filterEmpty: filterEmpty,
        );

        if (rootOnly) {
          result = result.where((c) => c.parentId == null).toList();
        }

        if (limit != null && result.length > limit) {
          result = result.take(limit).toList();
        }
        return result;
      } catch (apiError) {
        debugPrint('API fallback error for getCategories: $apiError');
        return [];
      }
    }
  }

  List<CategorySummary> _filterAndSortCategories(
    List<CategorySummary> categories, {
    required bool sortByCount,
    required bool filterEmpty,
  }) {
    // Web logic: filter only by is_active (handled in query) and optionally product count.
    // They do not filter by "test" or "demo" in the names on the full list.
    final filtered = categories.where((c) {
      // Only filter out empty categories if requested (e.g. for Home Ribbon)
      final hasProducts = !filterEmpty || (c.productCount ?? 0) > 0;
      return hasProducts;
    }).toList();

    if (sortByCount) {
      filtered.sort(
        (a, b) => (b.productCount ?? 0).compareTo(a.productCount ?? 0),
      );
    } else {
      // Default to alphabetical if not by popularity
      filtered.sort((a, b) => a.name.compareTo(b.name));
    }

    return filtered;
  }
}
