import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';
import '../data/products_repository.dart';

// Filter state class
@immutable
class ProductFilter {
  final String? searchQuery;
  final String? categorySlug;
  final String? gender;
  final double? minPrice;
  final double? maxPrice;
  final String sortOrder;

  const ProductFilter({
    this.searchQuery,
    this.categorySlug,
    this.gender,
    this.minPrice,
    this.maxPrice,
    this.sortOrder = 'newest',
  });

  ProductFilter copyWith({
    String? searchQuery,
    String? categorySlug,
    String? gender,
    double? minPrice,
    double? maxPrice,
    String? sortOrder,
  }) {
    return ProductFilter(
      searchQuery: searchQuery ?? this.searchQuery,
      categorySlug: categorySlug ?? this.categorySlug,
      gender: gender ?? this.gender,
      minPrice: minPrice ?? this.minPrice,
      maxPrice: maxPrice ?? this.maxPrice,
      sortOrder: sortOrder ?? this.sortOrder,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is ProductFilter &&
        other.searchQuery == searchQuery &&
        other.categorySlug == categorySlug &&
        other.gender == gender &&
        other.minPrice == minPrice &&
        other.maxPrice == maxPrice &&
        other.sortOrder == sortOrder;
  }

  @override
  int get hashCode => Object.hash(
    searchQuery,
    categorySlug,
    gender,
    minPrice,
    maxPrice,
    sortOrder,
  );
}

final productsRepositoryProvider = Provider<ProductsRepository>((ref) {
  return ProductsRepository(Supabase.instance.client);
});

// Holds the current filter using Notifier
final productFilterProvider =
    NotifierProvider<ProductFilterNotifier, ProductFilter>(
      ProductFilterNotifier.new,
    );

class ProductFilterNotifier extends Notifier<ProductFilter> {
  @override
  ProductFilter build() {
    return const ProductFilter();
  }

  void updateSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  void updateCategory(String? categorySlug) {
    state = state.copyWith(categorySlug: categorySlug);
  }

  void updateGender(String? gender) {
    state = state.copyWith(gender: gender);
  }

  void updateSortOrder(String sortOrder) {
    state = state.copyWith(sortOrder: sortOrder);
  }

  void setFilter(ProductFilter filter) {
    state = filter;
  }
}

// Controller: Reads filter from provider, so no family needed.
final productsControllerProvider =
    AsyncNotifierProvider<ProductsController, List<ProductWithVariants>>(
      ProductsController.new,
    );

class ProductsController extends AsyncNotifier<List<ProductWithVariants>> {
  late final ProductsRepository _repository;

  // We store the filter used for current fetch to support loadMore correctly
  // (though loadMore should use the LATEST filter if we want consistency,
  // currently we treat filter change as reset).
  late ProductFilter _currentFilter;

  // Keep track of pagination
  int _page = 0;
  bool _hasMore = true;
  bool get hasMore => _hasMore;

  @override
  Future<List<ProductWithVariants>> build() async {
    _repository = ref.read(productsRepositoryProvider);
    // Watch the filter provider. When it changes, this build() re-runs.
    _currentFilter = ref.watch(productFilterProvider);

    _page = 0;
    _hasMore = true;

    // reset state to loading if we want, but build() automatically handles async loading state
    return _fetchProducts(page: 0);
  }

  Future<List<ProductWithVariants>> _fetchProducts({required int page}) async {
    final newProducts = await _repository.getProducts(
      searchQuery: _currentFilter.searchQuery,
      categorySlug: _currentFilter.categorySlug,
      gender: _currentFilter.gender,
      minPrice: _currentFilter.minPrice,
      maxPrice: _currentFilter.maxPrice,
      sortOrder: _currentFilter.sortOrder,
      page: page,
      limit: 20,
    );

    if (newProducts.isEmpty || newProducts.length < 20) {
      _hasMore = false;
    }

    return newProducts;
  }

  Future<void> loadMore() async {
    if (state.isLoading || !_hasMore) return;

    // Set loading state without deleting data
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      final currentProducts = state.asData?.value ?? [];
      final nextProducts = await _fetchProducts(page: _page + 1);
      _page++;
      return [...currentProducts, ...nextProducts];
    });
  }
}
