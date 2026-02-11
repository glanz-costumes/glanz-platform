import '../../../core/api/vendor_api_client.dart';
import '../models/product_models.dart';

/// Repository for vendor products backed by the Next.js vendor API.
/// Mirrors web-vendor domain/products/service.ts and GET /api/products.
class ProductsRepository {
  ProductsRepository(this._api);

  final VendorApiClient _api;

  Future<ProductListResponse> fetchProducts({
    String? search,
    bool? isActive,
    int page = 1,
    int limit = 20,
  }) async {
    final query = <String, String>{
      'page': '$page',
      'limit': '$limit',
    };
    if (search != null && search.isNotEmpty) {
      query['search'] = search;
    }
    if (isActive != null) {
      query['is_active'] = isActive.toString();
    }

    final body = await _api.get('/api/products', query);
    return ProductListResponse.fromJson(body);
  }
}

