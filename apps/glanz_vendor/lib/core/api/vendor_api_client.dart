import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../../features/auth/data/vendor_auth_repository.dart';
import '../config/app_config.dart';

/// Shared API client for vendor web API calls.
///
/// Mirrors web-vendor `lib/api/client.ts`:
/// - Uses Bearer token from Supabase session
/// - Refreshes session before requests to avoid expired token
/// - Applies timeout and consistent error handling
class VendorApiClient {
  VendorApiClient(this._authRepository);

  final VendorAuthRepository _authRepository;

  Uri _uri(String path, [Map<String, String>? query]) {
    final base = AppConfig.vendorApiBaseUrl;
    return Uri.parse('$base$path').replace(queryParameters: query);
  }

  Future<({http.Client client, Map<String, String> headers})> _client() async {
    final supabase = _authRepository.client;
    var session = supabase.auth.currentSession;
    if (session == null || session.accessToken.isEmpty) {
      throw Exception('Not authenticated');
    }
    try {
      await supabase.auth.refreshSession().timeout(
        AppConfig.sessionRefreshTimeout,
      );
      session = supabase.auth.currentSession;
    } catch (_) {
      // Keep existing session if refresh fails (e.g. offline)
    }
    if (session == null || session.accessToken.isEmpty) {
      throw Exception('Not authenticated');
    }
    return (
      client: http.Client(),
      headers: <String, String>{
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ${session.accessToken}',
      },
    );
  }

  /// Parse response body; returns null if not valid JSON.
  Map<String, dynamic>? _parseBody(String body) {
    try {
      final decoded = jsonDecode(body);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      return null;
    }
  }

  void _throwOnError(http.Response response, Map<String, dynamic>? body) {
    if (response.statusCode >= 200 && response.statusCode < 300) return;
    final message = body?['error'] as String?;
    if (response.statusCode == 401) {
      throw Exception(message ?? 'Not authenticated. Please sign in again.');
    }
    if (response.statusCode == 404) {
      throw Exception(message ?? 'Not found.');
    }
    throw Exception(message ?? 'Request failed (${response.statusCode})');
  }

  /// GET request. Returns parsed JSON body or throws.
  Future<Map<String, dynamic>> get(
    String path, [
    Map<String, String>? query,
  ]) async {
    final uri = _uri(path, query);
    final (:client, :headers) = await _client();
    try {
      final response = await client
          .get(uri, headers: headers)
          .timeout(AppConfig.apiTimeout);
      final body = _parseBody(response.body);
      _throwOnError(response, body);
      if (body == null) throw Exception('Invalid response from server');
      return body;
    } catch (e, stackTrace) {
      debugPrint('[VendorApi] GET $uri failed: $e');
      debugPrint('[VendorApi] StackTrace: $stackTrace');
      if (kDebugMode && e.toString().toLowerCase().contains('host lookup')) {
        debugPrint(
          '[VendorApi] Hint: For local dev, run: flutter run --dart-define=VENDOR_API_BASE_URL=http://10.0.2.2:3001',
        );
        debugPrint('[VendorApi] Then start web-vendor: npm run dev:vendor');
      }
      rethrow;
    } finally {
      client.close();
    }
  }

  /// POST request. Returns parsed JSON body or throws.
  Future<Map<String, dynamic>> post(
    String path, [
    Map<String, dynamic>? jsonBody,
  ]) async {
    final uri = _uri(path);
    final (:client, :headers) = await _client();
    try {
      final response = await client
          .post(
            uri,
            headers: headers,
            body: jsonBody != null ? jsonEncode(jsonBody) : null,
          )
          .timeout(AppConfig.apiTimeout);
      final body = _parseBody(response.body);
      _throwOnError(response, body);
      if (body == null) throw Exception('Invalid response from server');
      return body;
    } catch (e, stackTrace) {
      debugPrint('[VendorApi] POST $uri failed: $e');
      debugPrint('[VendorApi] StackTrace: $stackTrace');
      rethrow;
    } finally {
      client.close();
    }
  }

  /// PUT request. Returns parsed JSON body or throws.
  Future<Map<String, dynamic>> put(
    String path,
    Map<String, dynamic> jsonBody,
  ) async {
    final uri = _uri(path);
    final (:client, :headers) = await _client();
    try {
      final response = await client
          .put(uri, headers: headers, body: jsonEncode(jsonBody))
          .timeout(AppConfig.apiTimeout);
      final body = _parseBody(response.body);
      _throwOnError(response, body);
      if (body == null) throw Exception('Invalid response from server');
      return body;
    } catch (e, stackTrace) {
      debugPrint('[VendorApi] PUT $uri failed: $e');
      debugPrint('[VendorApi] StackTrace: $stackTrace');
      rethrow;
    } finally {
      client.close();
    }
  }

  /// PATCH request. Returns parsed JSON body or throws.
  Future<Map<String, dynamic>> patch(
    String path,
    Map<String, dynamic> jsonBody,
  ) async {
    final uri = _uri(path);
    final (:client, :headers) = await _client();
    try {
      final response = await client
          .patch(uri, headers: headers, body: jsonEncode(jsonBody))
          .timeout(AppConfig.apiTimeout);
      final body = _parseBody(response.body);
      _throwOnError(response, body);
      if (body == null) throw Exception('Invalid response from server');
      return body;
    } catch (e, stackTrace) {
      debugPrint('[VendorApi] PATCH $uri failed: $e');
      debugPrint('[VendorApi] StackTrace: $stackTrace');
      rethrow;
    } finally {
      client.close();
    }
  }

  /// DELETE request. Throws on error.
  Future<void> delete(String path) async {
    final uri = _uri(path);
    final (:client, :headers) = await _client();
    try {
      final response = await client
          .delete(uri, headers: headers)
          .timeout(AppConfig.apiTimeout);
      final body = _parseBody(response.body);
      _throwOnError(response, body);
    } catch (e, stackTrace) {
      debugPrint('[VendorApi] DELETE $uri failed: $e');
      debugPrint('[VendorApi] StackTrace: $stackTrace');
      rethrow;
    } finally {
      client.close();
    }
  }
}
