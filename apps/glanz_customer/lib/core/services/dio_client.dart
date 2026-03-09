import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../config/app_config.dart';

/// Provider for the [Dio] client configured for Glanz API
final dioClientProvider = Provider<Dio>((ref) {
  final dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.customerApiUrl,
      connectTimeout: AppConfig.apiTimeout,
      receiveTimeout: AppConfig.apiTimeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-app-platform': 'mobile',
        'Origin': AppConfig.customerApiUrl,
        'Referer': '${AppConfig.customerApiUrl}/',
      },
    ),
  );

  // Add Auth Interceptor
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) {
        final session = Supabase.instance.client.auth.currentSession;
        if (session != null) {
          options.headers['Authorization'] = 'Bearer ${session.accessToken}';
        }

        if (kDebugMode) {
          print('🌐 API Request: ${options.method} ${options.uri}');
          print('Headers: ${options.headers}');
        }

        return handler.next(options);
      },
      onResponse: (response, handler) {
        if (kDebugMode) {
          print(
            '✅ API Response: ${response.statusCode} ${response.requestOptions.uri}',
          );
        }
        return handler.next(response);
      },
      onError: (DioException e, handler) {
        if (kDebugMode) {
          print(
            '❌ API Error: ${e.response?.statusCode} ${e.requestOptions.uri}',
          );
          print('Message: ${e.message}');
          print('Data: ${e.response?.data}');
        }
        return handler.next(e);
      },
    ),
  );

  return dio;
});
