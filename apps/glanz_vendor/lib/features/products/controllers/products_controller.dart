import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/vendor_api_providers.dart';
import '../../../core/utils/network_errors.dart';
import '../data/products_repository.dart';
import '../models/product_models.dart';

class ProductsState {
  const ProductsState({
    this.items = const [],
    this.isLoading = false,
    this.errorMessage,
    this.page = 1,
    this.totalPages = 1,
    this.search,
    this.isActive,
  });

  final List<ProductSummary> items;
  final bool isLoading;
  final String? errorMessage;
  final int page;
  final int totalPages;
  final String? search;
  final bool? isActive;

  ProductsState copyWith({
    List<ProductSummary>? items,
    bool? isLoading,
    String? errorMessage,
    int? page,
    int? totalPages,
    String? search,
    bool? isActive,
    bool clearError = false,
  }) {
    return ProductsState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      page: page ?? this.page,
      totalPages: totalPages ?? this.totalPages,
      search: search ?? this.search,
      isActive: isActive ?? this.isActive,
    );
  }
}

final productsRepositoryProvider = Provider<ProductsRepository>((ref) {
  final api = ref.watch(vendorApiClientProvider);
  return ProductsRepository(api);
});

class ProductsController extends Notifier<ProductsState> {
  @override
  ProductsState build() => const ProductsState();

  ProductsRepository get _repo => ref.read(productsRepositoryProvider);

  Future<void> loadFirstPage() async {
    return load(page: 1);
  }

  Future<void> load({
    int? page,
    String? search,
    bool? isActive,
  }) async {
    state = state.copyWith(
      isLoading: true,
      clearError: true,
      page: page ?? state.page,
      search: search ?? state.search,
      isActive: isActive ?? state.isActive,
    );

    try {
      final result = await _repo.fetchProducts(
        search: state.search,
        isActive: state.isActive,
        page: state.page,
        limit: 20,
      );

      state = state.copyWith(
        items: result.products,
        page: result.page,
        totalPages: result.totalPages,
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
}

final productsControllerProvider =
    NotifierProvider<ProductsController, ProductsState>(
  ProductsController.new,
);

