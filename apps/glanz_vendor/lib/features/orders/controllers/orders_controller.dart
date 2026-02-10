import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/data/vendor_auth_repository.dart';
import '../data/orders_repository.dart';
import '../models/order_models.dart';

class OrdersState {
  const OrdersState({
    this.items = const [],
    this.isLoading = false,
    this.errorMessage,
    this.page = 1,
    this.totalPages = 1,
    this.statusFilter,
  });

  final List<OrderSummary> items;
  final bool isLoading;
  final String? errorMessage;
  final int page;
  final int totalPages;
  final String? statusFilter;

  OrdersState copyWith({
    List<OrderSummary>? items,
    bool? isLoading,
    String? errorMessage,
    int? page,
    int? totalPages,
    String? statusFilter,
    bool clearError = false,
  }) {
    return OrdersState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      page: page ?? this.page,
      totalPages: totalPages ?? this.totalPages,
      statusFilter: statusFilter ?? this.statusFilter,
    );
  }
}

final ordersRepositoryProvider = Provider<OrdersRepository>((ref) {
  final supabase = Supabase.instance.client;
  final authRepo = VendorAuthRepository(supabase);
  return OrdersRepository(authRepo);
});

class OrdersController extends Notifier<OrdersState> {
  @override
  OrdersState build() => const OrdersState();

  OrdersRepository get _repo => ref.read(ordersRepositoryProvider);

  Future<void> loadFirstPage() async {
    return load(page: 1);
  }

  Future<void> load({int? page, String? status}) async {
    state = state.copyWith(
      isLoading: true,
      clearError: true,
      page: page ?? state.page,
      statusFilter: status ?? state.statusFilter,
    );

    try {
      final result = await _repo.fetchOrders(
        status: state.statusFilter,
        page: state.page,
        limit: 20,
      );

      state = state.copyWith(
        items: result.orders,
        page: result.page,
        totalPages: result.totalPages,
        isLoading: false,
        clearError: true,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load orders. Please try again.',
      );
    }
  }
}

final ordersControllerProvider =
    NotifierProvider<OrdersController, OrdersState>(
  OrdersController.new,
);

