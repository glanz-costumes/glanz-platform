import 'dart:convert';

import 'package:http/http.dart' as http;

import '../../../core/config/app_config.dart';
import '../../auth/data/vendor_auth_repository.dart';
import '../models/member_models.dart';

/// Repository for vendor team members backed by the Next.js vendor API.
class MembersRepository {
  MembersRepository(this._authRepository);

  final VendorAuthRepository _authRepository;

  Map<String, String> _defaultHeaders = const {};

  Uri _buildUri(String path) {
    final base = AppConfig.vendorApiBaseUrl;
    return Uri.parse('$base$path');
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

  Future<MembersList> fetchMembers() async {
    final client = await _client();
    final response = await client.get(
      _buildUri('/api/members'),
      headers: _defaultHeaders,
    );

    final Map<String, dynamic> body =
        jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return MembersList.fromJson(body);
    }

    throw Exception(body['error'] ?? 'Failed to fetch members');
  }

  Future<void> addMember({
    required String email,
    required String role,
  }) async {
    final client = await _client();
    final response = await client.post(
      _buildUri('/api/members'),
      headers: _defaultHeaders,
      body: jsonEncode({
        'email': email,
        'role': role,
      }),
    );

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return;
    }

    final Map<String, dynamic> body =
        jsonDecode(response.body) as Map<String, dynamic>;
    throw Exception(body['error'] ?? 'Failed to add member');
  }

  Future<void> removeMember(String memberId) async {
    final client = await _client();
    final response = await client.delete(
      _buildUri('/api/members/$memberId'),
      headers: _defaultHeaders,
    );

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return;
    }

    final Map<String, dynamic> body =
        jsonDecode(response.body) as Map<String, dynamic>;
    throw Exception(body['error'] ?? 'Failed to remove member');
  }
}

