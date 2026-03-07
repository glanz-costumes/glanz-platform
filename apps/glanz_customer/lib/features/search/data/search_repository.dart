import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/services/dio_client.dart';
import '../../home/models/home_models.dart';

final searchRepositoryProvider = Provider<SearchRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return SearchRepository(dio);
});

class SearchSuggestion {
  final List<ProductWithVariants> products;
  final List<CategorySummary> categories;

  const SearchSuggestion({
    this.products = const [],
    this.categories = const [],
  });

  bool get isEmpty => products.isEmpty && categories.isEmpty;
}

class SearchRepository {
  final Dio _dio;

  SearchRepository(this._dio);

  /// Fetches up to 3 product suggestions and 2 category suggestions for the given query.
  Future<SearchSuggestion> getSuggestions(String query) async {
    if (query.trim().length < 2) return const SearchSuggestion();

    try {
      final response = await _dio.get(
        '/api/search',
        queryParameters: {'q': query, 'raw': 'true'},
      );

      final Map<String, dynamic> data = response.data;

      final List<dynamic> productsJson = data['products'] ?? [];
      final List<dynamic> categoriesJson = data['categories'] ?? [];

      return SearchSuggestion(
        products: productsJson
            .map(
              (json) =>
                  ProductWithVariants.fromJson(json as Map<String, dynamic>),
            )
            .toList(),
        categories: categoriesJson
            .map(
              (json) => CategorySummary.fromJson(json as Map<String, dynamic>),
            )
            .toList(),
      );
    } catch (e) {
      debugPrint('Search error: $e');
      return const SearchSuggestion();
    }
  }
}
