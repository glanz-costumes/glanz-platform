import '../../../core/api/vendor_api_client.dart';
import '../models/order_models.dart';

/// Repository for vendor orders backed by the Next.js vendor API.
/// Mirrors web-vendor domain/orders/service.ts and GET /api/orders.
class OrdersRepository {
  OrdersRepository(this._api);

  final VendorApiClient _api;

  Future<OrderListResponse> fetchOrders({
    String? status,
    String? search,
    int page = 1,
    int limit = 20,
  }) async {
    final query = <String, String>{
      'page': '$page',
      'limit': '$limit',
    };
    if (status != null && status.isNotEmpty) {
      query['status'] = status;
    }
    if (search != null && search.isNotEmpty) {
      query['search'] = search;
    }

    final body = await _api.get('/api/orders', query);
    return OrderListResponse.fromJson(body);
  }
}

