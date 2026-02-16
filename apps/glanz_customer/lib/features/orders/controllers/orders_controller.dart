import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../checkout/models/order_models.dart';
import '../data/order_repository.dart';

final orderRepositoryProvider = Provider<OrderRepository>((ref) {
  return OrderRepository(Supabase.instance.client);
});

final ordersControllerProvider =
    AsyncNotifierProvider<OrdersController, List<Order>>(OrdersController.new);

class OrdersController extends AsyncNotifier<List<Order>> {
  late OrderRepository _repository;

  @override
  Future<List<Order>> build() async {
    _repository = ref.watch(orderRepositoryProvider);
    return _fetchOrders();
  }

  Future<List<Order>> _fetchOrders() async {
    return _repository.getOrders();
  }

  Future<void> refresh() async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _fetchOrders());
  }

  Future<void> cancelOrder(String orderId) async {
    await _repository.cancelOrder(orderId);
    // Refresh orders list
    state = await AsyncValue.guard(() => _fetchOrders());
  }
}
