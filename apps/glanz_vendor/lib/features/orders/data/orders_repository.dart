import 'dart:convert';

import 'package:http/http.dart' as http;

import '../../../core/config/app_config.dart';
import '../../auth/data/vendor_auth_repository.dart';
import '../models/order_models.dart';

/// Repository for vendor orders backed by the Next.js vendor API.
class OrdersRepository {
  OrdersRepository(this._authRepository);

  final VendorAuthRepository _authRepository;

  Map<String, String> _defaultHeaders = const {};

  Uri _buildUri(String path, [Map<String, String>? query]) {
    final base = AppConfig.vendorApiBaseUrl;
    return Uri.parse('$base$path').replace(queryParameters: query);
  }

  Future<http.Client> _client() async {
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

  Future<OrderListResponse> fetchOrders({
    String? status,
    String? search,
    int page = 1,
    int limit = 20,
  }) async {
    final client = await _client();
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

    final response = await client.get(
      _buildUri('/api/orders', query),
      headers: _defaultHeaders,
    );

    final Map<String, dynamic> body =
        jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return OrderListResponse.fromJson(body);
    }

    throw Exception(body['error'] ?? 'Failed to fetch orders');
  }
}

