import 'dart:convert';

import 'package:http/http.dart' as http;

import '../../../core/config/app_config.dart';
import '../../auth/data/vendor_auth_repository.dart';
import '../models/product_models.dart';

/// Repository for vendor products backed by the Next.js vendor API.
///
/// Mirrors the behavior of `ProductsService` in
/// `apps/web-vendor/src/domain/products/service.ts` and the
/// `/api/products` endpoints described in `docs/mobile-api/02-vendor-api.md`.
class ProductsRepository {
  ProductsRepository(this._authRepository);

  final VendorAuthRepository _authRepository;

  Uri _buildUri(String path, [Map<String, String>? query]) {
    final base = AppConfig.vendorApiBaseUrl;
    return Uri.parse('$base$path').replace(queryParameters: query);
  }

  Future<http.Client> _client() async {
    // Supabase Flutter handles auth; we use the access token to call the vendor API.
    final supabase = _authRepository.client;
    final session = supabase.auth.currentSession;
    if (session == null || session.accessToken.isEmpty) {
      throw Exception('Not authenticated');
    }
    final client = http.Client();
    _defaultHeaders = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ${session.accessToken}',
    };
    return client;
  }

  Map<String, String> _defaultHeaders = const {};

  Future<ProductListResponse> fetchProducts({
    String? search,
    bool? isActive,
    int page = 1,
    int limit = 20,
  }) async {
    final client = await _client();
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

    final response = await client.get(
      _buildUri('/api/products', query),
      headers: _defaultHeaders,
    );

    final Map<String, dynamic> body =
        jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return ProductListResponse.fromJson(body);
    }

    throw Exception(body['error'] ?? 'Failed to fetch products');
  }
}

