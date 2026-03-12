import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../home/models/home_models.dart';
import '../data/products_repository.dart';

// Filter state class
@immutable
class ProductFilter {
  final String? searchQuery;
  final String? categorySlug; // Parent/Primary category from URL
  final List<String>
  selectedCategorySlugs; // Multiple categories from filter sheet
  final String? subCategorySlug;
  final List<String> selectedGenders;
  final List<String> selectedAgeGroups;
  final double? minPrice;
  final double? maxPrice;
  final double? minRating;
  final String sortOrder;
  final bool includeOutOfStock;

  const ProductFilter({
    this.searchQuery,
    this.categorySlug,
    this.selectedCategorySlugs = const [],
    this.subCategorySlug,
    this.selectedGenders = const [],
    this.selectedAgeGroups = const [],
    this.minPrice,
    this.maxPrice,
    this.minRating,
    this.sortOrder = 'newest',
    this.includeOutOfStock = true,
  });

  ProductFilter copyWith({
    String? searchQuery,
    String? categorySlug,
    List<String>? selectedCategorySlugs,
    String? subCategorySlug,
    List<String>? selectedGenders,
    List<String>? selectedAgeGroups,
    double? minPrice,
    double? maxPrice,
    double? minRating,
    String? sortOrder,
    bool? includeOutOfStock,
  }) {
    return ProductFilter(
      searchQuery: searchQuery ?? this.searchQuery,
      categorySlug: categorySlug ?? this.categorySlug,
      selectedCategorySlugs:
          selectedCategorySlugs ?? this.selectedCategorySlugs,
      subCategorySlug: subCategorySlug ?? this.subCategorySlug,
      selectedGenders: selectedGenders ?? this.selectedGenders,
      selectedAgeGroups: selectedAgeGroups ?? this.selectedAgeGroups,
      minPrice: minPrice ?? this.minPrice,
      maxPrice: maxPrice ?? this.maxPrice,
      minRating: minRating ?? this.minRating,
      sortOrder: sortOrder ?? this.sortOrder,
      includeOutOfStock: includeOutOfStock ?? this.includeOutOfStock,
    );
  }

  /// Returns a copy with selected fields explicitly cleared to null/empty.
  ProductFilter clearFields({
    bool clearGender = false,
    bool clearAgeGroup = false,
    bool clearPriceRange = false,
    bool clearSearch = false,
    bool clearMinRating = false,
    bool clearSubCategory = false,
    bool clearCategories = false,
  }) {
    return ProductFilter(
      searchQuery: clearSearch ? null : searchQuery,
      categorySlug: categorySlug,
      selectedCategorySlugs: clearCategories ? [] : selectedCategorySlugs,
      subCategorySlug: clearSubCategory ? null : subCategorySlug,
      selectedGenders: clearGender ? [] : selectedGenders,
      selectedAgeGroups: clearAgeGroup ? [] : selectedAgeGroups,
      minPrice: clearPriceRange ? null : minPrice,
      maxPrice: clearPriceRange ? null : maxPrice,
      minRating: clearMinRating ? null : minRating,
      sortOrder: sortOrder,
      includeOutOfStock: includeOutOfStock,
    );
  }

  bool get hasActiveFilters =>
      selectedGenders.isNotEmpty ||
      selectedAgeGroups.isNotEmpty ||
      selectedCategorySlugs.isNotEmpty ||
      minPrice != null ||
      maxPrice != null ||
      minRating != null ||
      subCategorySlug != null ||
      !includeOutOfStock;

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is ProductFilter &&
        other.searchQuery == searchQuery &&
        other.categorySlug == categorySlug &&
        listEquals(other.selectedCategorySlugs, selectedCategorySlugs) &&
        other.subCategorySlug == subCategorySlug &&
        listEquals(other.selectedGenders, selectedGenders) &&
        listEquals(other.selectedAgeGroups, selectedAgeGroups) &&
        other.minPrice == minPrice &&
        other.maxPrice == maxPrice &&
        other.minRating == minRating &&
        other.sortOrder == sortOrder &&
        other.includeOutOfStock == includeOutOfStock;
  }

  @override
  int get hashCode => Object.hash(
    searchQuery,
    categorySlug,
    Object.hashAll(selectedCategorySlugs),
    subCategorySlug,
    Object.hashAll(selectedGenders),
    Object.hashAll(selectedAgeGroups),
    minPrice,
    maxPrice,
    minRating,
    sortOrder,
    includeOutOfStock,
  );
}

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
    state = state.copyWith(categorySlug: categorySlug, subCategorySlug: null);
  }

  void updateSubCategory(String? subCategorySlug) {
    state = state.copyWith(subCategorySlug: subCategorySlug);
  }

  void toggleGender(String gender) {
    final current = List<String>.from(state.selectedGenders);
    if (current.contains(gender)) {
      current.remove(gender);
    } else {
      current.add(gender);
    }
    state = state.copyWith(selectedGenders: current);
  }

  void toggleAgeGroup(String ageGroup) {
    final current = List<String>.from(state.selectedAgeGroups);
    if (current.contains(ageGroup)) {
      current.remove(ageGroup);
    } else {
      current.add(ageGroup);
    }
    state = state.copyWith(selectedAgeGroups: current);
  }

  void toggleCategorySlug(String slug) {
    final current = List<String>.from(state.selectedCategorySlugs);
    if (current.contains(slug)) {
      current.remove(slug);
    } else {
      current.add(slug);
    }
    state = state.copyWith(selectedCategorySlugs: current);
  }

  void updatePriceRange(double? min, double? max) {
    state = state.copyWith(minPrice: min, maxPrice: max);
  }

  void updateIncludeOutOfStock(bool value) {
    state = state.copyWith(includeOutOfStock: value);
  }

  void updateSortOrder(String sortOrder) {
    state = state.copyWith(sortOrder: sortOrder);
  }

  void clearAllFilters() {
    state = ProductFilter(
      searchQuery: state.searchQuery,
      categorySlug: state.categorySlug,
      sortOrder: state.sortOrder,
    );
  }

  void updateMinRating(double? minRating) {
    state = state.copyWith(minRating: minRating);
  }

  void setFilter(ProductFilter filter) {
    state = filter;
  }
}

// Controller: Reads filter from provider, so no family needed.
final productsControllerProvider =
    AsyncNotifierProvider<ProductsController, List<ListingItem>>(
      ProductsController.new,
    );

class ProductsController extends AsyncNotifier<List<ListingItem>> {
  late ProductsRepository _repository;

  // We store the filter used for current fetch to support loadMore correctly
  // (though loadMore should use the LATEST filter if we want consistency,
  // currently we treat filter change as reset).
  late ProductFilter _currentFilter;

  // Keep track of pagination
  int _page = 0;
  bool _hasMore = true;
  bool get hasMore => _hasMore;

  @override
  Future<List<ListingItem>> build() async {
    _repository = ref.read(productsRepositoryProvider);
    // Watch the filter provider. When it changes, this build() re-runs.
    _currentFilter = ref.watch(productFilterProvider);

    _page = 0;
    _hasMore = true;

    // reset state to loading if we want, but build() automatically handles async loading state
    return _fetchProducts(page: 0);
  }

  Future<List<ListingItem>> _fetchProducts({required int page}) async {
    final products = await _repository.getProducts(
      searchQuery: _currentFilter.searchQuery,
      categorySlug: _currentFilter.categorySlug,
      categorySlugs: _currentFilter.selectedCategorySlugs.isNotEmpty
          ? _currentFilter.selectedCategorySlugs
          : null,
      genders: _currentFilter.selectedGenders,
      ageGroups: _currentFilter.selectedAgeGroups,
      minPrice: _currentFilter.minPrice,
      maxPrice: _currentFilter.maxPrice,
      minRating: _currentFilter.minRating,
      sortOrder: _currentFilter.sortOrder,
      page: page,
      limit: 20,
    );

    if (products.isEmpty || products.length < 20) {
      _hasMore = false;
    }

    // Format products for listing — split_by_color products expand to multiple items
    final items = <ListingItem>[];
    for (final product in products) {
      if (product.listingMode == 'split_by_color' &&
          product.productColors.isNotEmpty) {
        for (final color in product.productColors) {
          items.add(ListingItem(product: product, color: color));
        }
      } else {
        items.add(ListingItem(product: product));
      }
    }

    return items;
  }

  Future<void> loadMore() async {
    if (state.isLoading || !_hasMore) return;

    // Set loading state without deleting data
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() async {
      final currentItems = state.value ?? [];
      final nextItems = await _fetchProducts(page: _page + 1);
      _page++;
      return [...currentItems, ...nextItems];
    });
  }
}
