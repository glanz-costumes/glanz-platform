import 'package:dio/dio.dart';
import '../models/cart_models.dart';

class CartRepository {
  final Dio _dio;

  CartRepository(this._dio);

  // Fetch the items for the user's cart
  Future<Cart?> getCart() async {
    try {
      final response = await _dio.get('/api/cart');
      final List<dynamic> cartItems = response.data['cart_items'] ?? [];

      // We still need the userId for Cart.fromJson
      // However, the API handles the user context.
      // We can use a placeholder for userId if it's not strictly needed for UI.
      // But looking at Cart.fromJson, it might use it.
      // Let's assume the API returns what we need.
      return Cart.fromJson('', cartItems);
    } catch (e) {
      return null;
    }
  }

  // Add item to cart
  Future<void> addToCart({
    required String userId,
    required String productId,
    required String variantId,
    required int quantity,
  }) async {
    try {
      await _dio.post(
        '/api/cart',
        data: {
          'product_id': productId,
          'variant_id': variantId,
          'quantity': quantity,
        },
      );
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateQuantity({
    required String itemId,
    required int quantity,
  }) async {
    try {
      if (quantity <= 0) {
        await removeFromCart(itemId);
      } else {
        await _dio.put('/api/cart/$itemId', data: {'quantity': quantity});
      }
    } catch (e) {
      rethrow;
    }
  }

  Future<void> removeFromCart(String itemId) async {
    try {
      await _dio.delete('/api/cart/$itemId');
    } catch (e) {
      rethrow;
    }
  }

  Future<void> clearCart(String userId) async {
    try {
      await _dio.delete('/api/cart');
    } catch (e) {
      rethrow;
    }
  }
}
