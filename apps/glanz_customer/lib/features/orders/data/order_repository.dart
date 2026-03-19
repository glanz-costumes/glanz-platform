import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/services/dio_client.dart';
import '../../checkout/models/order_models.dart';
import '../models/order_detail_models.dart';

final orderRepositoryProvider = Provider<OrderRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return OrderRepository(dio);
});

class OrderRepository {
  final Dio _dio;

  OrderRepository(this._dio);

  /// Fetch order items directly.
  Future<List<Map<String, dynamic>>> getUserOrderItems() async {
    try {
      final response = await _dio.get('/api/orders');
      final List<dynamic> orders = response.data['orders'] ?? [];

      // Flatten all order_items from all orders
      final List<Map<String, dynamic>> allItems = [];
      for (var order in orders) {
        final items = order['order_items'] as List<dynamic>? ?? [];
        for (var item in items) {
          // Add order info to each item for compatibility with existing UI
          allItems.add({
            ...item as Map<String, dynamic>,
            'order': {
              'id': order['id'],
              'status': order['status'],
              'created_at': order['created_at'],
              'delivered_at': order['delivered_at'],
            },
          });
        }
      }
      return allItems;
    } catch (e) {
      return [];
    }
  }

  Future<List<Order>> getOrders() async {
    try {
      final response = await _dio.get('/api/orders');
      final data = response.data['orders'] as List<dynamic>? ?? [];
      return data
          .map((json) => Order.fromJson(json as Map<String, dynamic>))
          .toList();
    } catch (e) {
      return [];
    }
  }

  Future<OrderDetail> getOrderDetails(String orderId) async {
    try {
      final response = await _dio.get('/api/orders/$orderId');
      final orderData = response.data['order'] as Map<String, dynamic>;
      return OrderDetail.fromJson(orderData);
    } catch (e) {
      rethrow;
    }
  }

  Future<void> cancelOrder(String orderId) async {
    try {
      await _dio.post('/api/orders/$orderId/cancel');
    } catch (e) {
      rethrow;
    }
  }

  Future<Map<String, dynamic>> retryPayment(String orderId) async {
    try {
      final response = await _dio.post('/api/orders/$orderId/retry');
      return response.data;
    } catch (e) {
      rethrow;
    }
  }

  Future<Map<String, dynamic>> getVendorSettings(String vendorId) async {
    try {
      final response = await _dio.get('/api/vendors/$vendorId');
      return response.data['vendor'] ?? {};
    } catch (e) {
      return {};
    }
  }
}
