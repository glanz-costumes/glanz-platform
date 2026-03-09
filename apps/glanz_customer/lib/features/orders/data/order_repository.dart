import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart' as sb;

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
      debugPrint(
        'Error fetching order items via API, falling back to Supabase: $e',
      );
      try {
        final user = sb.Supabase.instance.client.auth.currentUser;
        if (user == null) return [];

        final data = await sb.Supabase.instance.client
            .from('orders')
            .select('''
              *,
              order_items (
                *, 
                product:products(
                  *, 
                  product_colors(
                    *, 
                    product_color_images(*)
                  )
                ), 
                variant:product_variants(*)
              )
            ''')
            .eq('customer_id', user.id)
            .order('created_at', ascending: false);

        final orders = data as List;
        final List<Map<String, dynamic>> allItems = [];

        for (var order in orders) {
          final items = order['order_items'] as List<dynamic>? ?? [];
          for (var item in items) {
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
      } catch (fallbackError) {
        debugPrint(
          'Supabase fallback error for getUserOrderItems: $fallbackError',
        );
        return [];
      }
    }
  }

  Future<List<Order>> getOrders() async {
    try {
      final response = await _dio.get('/api/orders');
      final List<dynamic> ordersData = response.data['orders'] ?? [];
      return ordersData
          .whereType<Map<String, dynamic>>()
          .map<Order>((json) => Order.fromJson(json))
          .toList();
    } catch (e) {
      debugPrint('Error fetching orders via API, falling back to Supabase: $e');
      try {
        final user = sb.Supabase.instance.client.auth.currentUser;
        if (user == null) return [];

        final data = await sb.Supabase.instance.client
            .from('orders')
            .select('''
              *,
              order_items (
                *, 
                product:products(
                  *, 
                  product_colors(
                    *, 
                    product_color_images(*)
                  )
                ), 
                variant:product_variants(*)
              ),
              payments (*)
            ''')
            .eq('customer_id', user.id)
            .order('created_at', ascending: false);

        return (data as List)
            .whereType<Map<String, dynamic>>()
            .map<Order>((json) => Order.fromJson(json))
            .toList();
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for orders: $fallbackError');
        return [];
      }
    }
  }

  Future<OrderDetail> getOrderDetails(String orderId) async {
    try {
      final response = await _dio.get('/api/orders/$orderId');
      final orderData = response.data['order'] as Map<String, dynamic>;
      return OrderDetail.fromJson(orderData);
    } catch (e) {
      debugPrint(
        'Error fetching order details via API, falling back to Supabase: $e',
      );
      try {
        final data = await sb.Supabase.instance.client
            .from('orders')
            .select('''
              *,
              order_items (
                *, 
                product:products(
                  *, 
                  product_colors(
                    *, 
                    product_color_images(*)
                  )
                ), 
                variant:product_variants(*)
              ),
              payments (*)
            ''')
            .eq('id', orderId)
            .single();

        return OrderDetail.fromJson(data);
      } catch (fallbackError) {
        debugPrint('Supabase fallback error for order details: $fallbackError');
        rethrow;
      }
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
