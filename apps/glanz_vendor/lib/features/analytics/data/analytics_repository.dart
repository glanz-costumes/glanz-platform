import 'dart:convert';

import 'package:http/http.dart' as http;

import '../../../core/config/app_config.dart';
import '../../auth/data/vendor_auth_repository.dart';
import '../models/analytics_models.dart';

/// Repository for vendor analytics backed by the Next.js vendor API.
class AnalyticsRepository {
  AnalyticsRepository(this._authRepository);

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

  Future<AnalyticsDataModel> fetchAnalytics({String period = 'month'}) async {
    final client = await _client();
    final response = await client.get(
      _buildUri('/api/analytics', {'period': period}),
      headers: _defaultHeaders,
    );

    final Map<String, dynamic> body =
        jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return AnalyticsDataModel.fromJson(body);
    }

    throw Exception(body['error'] ?? 'Failed to fetch analytics');
  }
}

