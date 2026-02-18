import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/utils/network_errors.dart';
import '../../auth/controllers/vendor_auth_controller.dart';
import '../data/products_repository.dart';
import '../models/product_models.dart';

class ProductsState {
  const ProductsState({
    this.items = const [],
    this.categories = const [],
    this.isLoading = false,
    this.errorMessage,
    this.page = 1,
    this.totalPages = 1,
    this.total = 0,
    this.search = '',
    this.statusFilter,
    this.categoryFilter,
    this.sortOrder = 'newest',
    this.listingModeFilter,
  });

  final List<ProductSummary> items;
  final List<CategorySummary> categories;
  final bool isLoading;
  final String? errorMessage;
  final int page;
  final int totalPages;
  final int total;
  final String search;
  final String? statusFilter; // '' = all, 'true' = active, 'false' = inactive
  final String? categoryFilter;
  final String sortOrder; // 'newest', 'price_asc', 'price_desc', 'name_asc'
  final String? listingModeFilter; // null = all, 'single', 'split_by_color'

  ProductsState copyWith({
    List<ProductSummary>? items,
    List<CategorySummary>? categories,
    bool? isLoading,
    String? errorMessage,
    int? page,
    int? totalPages,
    int? total,
    String? search,
    String? statusFilter,
    String? categoryFilter,
    String? sortOrder,
    String? listingModeFilter,
    bool clearError = false,
    bool clearStatusFilter = false,
    bool clearListingModeFilter = false,
  }) {
    return ProductsState(
      items: items ?? this.items,
      categories: categories ?? this.categories,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      page: page ?? this.page,
      totalPages: totalPages ?? this.totalPages,
      total: total ?? this.total,
      search: search ?? this.search,
      statusFilter: clearStatusFilter
          ? null
          : (statusFilter ?? this.statusFilter),
      categoryFilter: categoryFilter ?? this.categoryFilter,
      sortOrder: sortOrder ?? this.sortOrder,
      listingModeFilter: clearListingModeFilter
          ? null
          : (listingModeFilter ?? this.listingModeFilter),
    );
  }
}

final productsRepositoryProvider = Provider<ProductsRepository?>((ref) {
  final authState = ref.watch(vendorAuthControllerProvider);
  final vendorId = authState.membership?.vendorId;
  if (vendorId == null) return null;
  return ProductsRepository(Supabase.instance.client, vendorId);
});

class ProductsController extends Notifier<ProductsState> {
  @override
  ProductsState build() => const ProductsState();

  ProductsRepository? get _repo => ref.read(productsRepositoryProvider);

  Future<void> loadFirstPage() async => load(page: 1);

  void setSearch(String value) {
    state = state.copyWith(search: value);
  }

  void setStatusFilter(String? value) {
    if (value == null || value.isEmpty) {
      state = state.copyWith(clearStatusFilter: true);
    } else {
      state = state.copyWith(statusFilter: value);
    }
  }

  void setCategoryFilter(String? value) {
    state = state.copyWith(
      categoryFilter: (value == null || value.isEmpty) ? null : value,
    );
  }

  void setSortOrder(String value) {
    state = state.copyWith(sortOrder: value);
  }

  void setListingModeFilter(String? value) {
    if (value == null || value.isEmpty) {
      state = state.copyWith(clearListingModeFilter: true);
    } else {
      state = state.copyWith(listingModeFilter: value);
    }
  }

  void clearFilters() {
    state = state.copyWith(
      search: '',
      clearStatusFilter: true,
      categoryFilter: null,
      clearListingModeFilter: true,
      sortOrder: 'newest',
      page: 1,
    );
  }

  Future<void> load({
    int? page,
    String? search,
    String? statusFilter,
    String? categoryFilter,
  }) async {
    final repo = _repo;
    if (repo == null) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Not authenticated. Please sign in.',
      );
      return;
    }

    state = state.copyWith(
      isLoading: true,
      clearError: true,
      page: page ?? state.page,
      search: search ?? state.search,
      statusFilter: statusFilter ?? state.statusFilter,
      categoryFilter: categoryFilter ?? state.categoryFilter,
    );

    try {
      final result = await repo.fetchProducts(
        search: state.search.isEmpty ? null : state.search,
        isActive: state.statusFilter == null || state.statusFilter!.isEmpty
            ? null
            : state.statusFilter == 'true',
        categoryId: state.categoryFilter,
        sortOrder: state.sortOrder,
        listingMode: state.listingModeFilter,
        page: state.page,
        limit: 20,
      );

      state = state.copyWith(
        items: result.products,
        page: result.page,
        totalPages: result.totalPages,
        total: result.total,
        isLoading: false,
        clearError: true,
      );
    } catch (e, stackTrace) {
      debugPrint('[Products] Error: $e');
      debugPrint('[Products] StackTrace: $stackTrace');
      state = state.copyWith(
        isLoading: false,
        errorMessage: userFriendlyNetworkMessage(e),
      );
    }
  }

  Future<void> loadCategories() async {
    final repo = _repo;
    if (repo == null) return;
    try {
      final cats = await repo.fetchCategories();
      state = state.copyWith(categories: cats);
    } catch (_) {}
  }

  Future<void> updateProduct(
    String productId,
    Map<String, dynamic> updates,
  ) async {
    final repo = _repo;
    if (repo == null) return;
    try {
      final updated = await repo.updateProduct(productId, updates);
      if (updated != null) {
        state = state.copyWith(
          items: state.items
              .map((p) => p.id == productId ? updated : p)
              .toList(),
        );
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> deleteProduct(String productId) async {
    final repo = _repo;
    if (repo == null) return;
    await repo.deleteProduct(productId);
    await load(page: state.page);
  }

  /// Bulk activate products (set is_active = true).
  Future<void> bulkActivate(List<String> ids) async {
    if (ids.isEmpty) return;
    final repo = _repo;
    if (repo == null) return;
    final r = repo;
    await Future.wait(
      ids.map((id) => r.updateProduct(id, {'is_active': true})),
    );
    await load(page: state.page);
  }

  /// Bulk deactivate products (set is_active = false).
  Future<void> bulkDeactivate(List<String> ids) async {
    if (ids.isEmpty) return;
    final repo = _repo;
    if (repo == null) return;
    final r = repo;
    await Future.wait(
      ids.map((id) => r.updateProduct(id, {'is_active': false})),
    );
    await load(page: state.page);
  }

  /// Bulk delete products (soft delete).
  Future<void> bulkDelete(List<String> ids) async {
    if (ids.isEmpty) return;
    final repo = _repo;
    if (repo == null) return;
    final r = repo;
    await Future.wait(ids.map((id) => r.deleteProduct(id)));
    await load(page: state.page);
  }
}

final productsControllerProvider =
    NotifierProvider<ProductsController, ProductsState>(ProductsController.new);
