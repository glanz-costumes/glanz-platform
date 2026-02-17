import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';

final searchRepositoryProvider = Provider<SearchRepository>((ref) {
  return SearchRepository(Supabase.instance.client);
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
  final SupabaseClient _client;

  SearchRepository(this._client);

  /// Fetches up to 3 product suggestions and 2 category suggestions for the given query.
  Future<SearchSuggestion> getSuggestions(String query) async {
    if (query.trim().length < 2) return const SearchSuggestion();

    try {
      final results = await Future.wait([
        _searchProducts(query, limit: 3),
        _searchCategories(query, limit: 2),
      ]);

      return SearchSuggestion(
        products: results[0] as List<ProductWithVariants>,
        categories: results[1] as List<CategorySummary>,
      );
    } catch (e) {
      debugPrint('Search error: $e');
      return const SearchSuggestion();
    }
  }

  Future<List<ProductWithVariants>> _searchProducts(
    String query, {
    int limit = 3,
  }) async {
    // Find categories matching the query to include their products
    final catResponse = await _client
        .from('categories')
        .select('id')
        .eq('is_active', true)
        .ilike('name', '%$query%');
    final matchingCatIds = (catResponse as List)
        .map((c) => c['id'] as String)
        .toList();

    String orFilter =
        'name.ilike.%$query%,description.ilike.%$query%,short_description.ilike.%$query%';
    if (matchingCatIds.isNotEmpty) {
      orFilter += ',category_id.in.(${matchingCatIds.join(",")})';
    }

    final response = await _client
        .from('products')
        .select(
          'id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, rating_average, rating_count, categories!inner(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
        )
        .eq('is_active', true)
        .eq('is_deleted', false)
        .or(orFilter)
        .limit(limit);

    return (response as List)
        .whereType<Map<String, dynamic>>()
        .map(ProductWithVariants.fromJson)
        .toList();
  }

  Future<List<CategorySummary>> _searchCategories(
    String query, {
    int limit = 2,
  }) async {
    final response = await _client
        .from('categories')
        .select('id, name, slug, image_url')
        .ilike('name', '%$query%')
        .eq('is_active', true)
        .limit(limit);

    return (response as List)
        .map((e) => CategorySummary.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
