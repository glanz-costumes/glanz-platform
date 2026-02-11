import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/api/vendor_api_providers.dart';
import '../../../core/utils/network_errors.dart';
import '../../auth/controllers/vendor_auth_controller.dart';
import '../data/create_order_service.dart';
import '../data/customers_repository.dart';
import '../data/orders_repository.dart';
import '../models/order_models.dart';

class OrdersState {
  const OrdersState({
    this.items = const [],
    this.stats,
    this.isLoading = false,
    this.errorMessage,
    this.page = 1,
    this.totalPages = 1,
    this.total = 0,
    this.statusFilter,
    this.search = '',
  });

  final List<OrderSummary> items;
  final OrderStats? stats;
  final bool isLoading;
  final String? errorMessage;
  final int page;
  final int totalPages;
  final int total;
  final String? statusFilter;
  final String search;

  OrdersState copyWith({
    List<OrderSummary>? items,
    OrderStats? stats,
    bool? isLoading,
    String? errorMessage,
    int? page,
    int? totalPages,
    int? total,
    String? statusFilter,
    bool clearStatusFilter = false,
    String? search,
    bool clearError = false,
  }) {
    return OrdersState(
      items: items ?? this.items,
      stats: stats ?? this.stats,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      page: page ?? this.page,
      totalPages: totalPages ?? this.totalPages,
      total: total ?? this.total,
      statusFilter: clearStatusFilter ? null : (statusFilter ?? this.statusFilter),
      search: search ?? this.search,
    );
  }
}

final ordersRepositoryProvider = Provider<OrdersRepository?>((ref) {
  final authState = ref.watch(vendorAuthControllerProvider);
  final vendorId = authState.membership?.vendorId;
  if (vendorId == null) return null;
  return OrdersRepository(Supabase.instance.client, vendorId);
});

final customersRepositoryProvider = Provider<CustomersRepository?>((ref) {
  final authState = ref.watch(vendorAuthControllerProvider);
  final vendorId = authState.membership?.vendorId;
  if (vendorId == null) return null;
  return CustomersRepository(ref.read(vendorApiClientProvider), vendorId);
});

final createOrderServiceProvider = Provider<CreateOrderService?>((ref) {
  final authState = ref.watch(vendorAuthControllerProvider);
  final vendorId = authState.membership?.vendorId;
  if (vendorId == null) return null;
  return CreateOrderService(ref.read(vendorApiClientProvider), vendorId);
});

class OrdersController extends Notifier<OrdersState> {
  @override
  OrdersState build() => const OrdersState();

  OrdersRepository? get _repo => ref.read(ordersRepositoryProvider);

  Future<void> loadFirstPage() async {
    return load(page: 1);
  }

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

  void clearFilters() {
    state = state.copyWith(
      search: '',
      clearStatusFilter: true,
      page: 1,
    );
  }

  Future<void> load({int? page}) async {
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
    );

    try {
      // Load stats and orders in parallel
      final results = await Future.wait([
        repo.fetchOrderStats(),
        repo.fetchOrders(
          status: state.statusFilter,
          search: state.search.isEmpty ? null : state.search,
          page: state.page,
          limit: 20,
        ),
      ]);

      final stats = results[0] as OrderStats;
      final result = results[1] as OrderListResponse;

      state = state.copyWith(
        items: result.orders,
        stats: stats,
        page: result.page,
        totalPages: result.totalPages,
        total: result.total,
        isLoading: false,
        clearError: true,
      );
    } catch (e, stackTrace) {
      debugPrint('[Orders] Error: $e');
      debugPrint('[Orders] StackTrace: $stackTrace');
      state = state.copyWith(
        isLoading: false,
        errorMessage: userFriendlyNetworkMessage(e),
      );
    }
  }
}

final ordersControllerProvider =
    NotifierProvider<OrdersController, OrdersState>(
  OrdersController.new,
);
