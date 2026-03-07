import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/services/dio_client.dart';
import '../data/order_repository.dart';

final orderRepositoryProvider = Provider<OrderRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return OrderRepository(dio);
});

/// Provides raw order item maps (flat list, matching web's getUserOrderItems).
final orderItemsProvider =
    AsyncNotifierProvider<OrderItemsController, List<Map<String, dynamic>>>(
      OrderItemsController.new,
    );

class OrderItemsController extends AsyncNotifier<List<Map<String, dynamic>>> {
  late OrderRepository _repository;

  @override
  Future<List<Map<String, dynamic>>> build() async {
    _repository = ref.watch(orderRepositoryProvider);
    return _repository.getUserOrderItems();
  }

  Future<void> refresh() async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repository.getUserOrderItems());
  }

  Future<void> cancelOrder(String orderId) async {
    await _repository.cancelOrder(orderId);
    state = await AsyncValue.guard(() => _repository.getUserOrderItems());
  }
}
