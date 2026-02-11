import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/api/vendor_api_client.dart';
import '../../../core/api/vendor_api_providers.dart';
import '../../auth/controllers/vendor_auth_controller.dart';
import '../models/member_models.dart';

/// Repository for vendor team members.
///
/// - READ (fetchMembers) queries Supabase directly – always works.
/// - WRITE (add/update/remove) uses the vendor web API because creating
///   users and updating auth credentials requires admin/service-role access.
class MembersRepository {
  MembersRepository(this._client, this._vendorId, this._currentUserId, this._api);

  final SupabaseClient _client;
  final String _vendorId;
  final String _currentUserId;
  final VendorApiClient _api;

  static const _apiBase = '/api/members';

  // ---------------------------------------------------------------------------
  // READ – direct Supabase (no web API dependency)
  // ---------------------------------------------------------------------------

  Future<MembersList> fetchMembers() async {
    // Use RPC: direct select + users join hits users RLS, so we'd only get 1 row.
    // get_vendor_members runs as SECURITY DEFINER and returns all team members.
    final response = await _client.rpc(
      'get_vendor_members',
      params: {'p_vendor_id': _vendorId},
    );

    final rows = (response as List<dynamic>?) ?? [];

    String? currentUserRole;
    final members = <VendorMember>[];

    for (final row in rows.whereType<Map<String, dynamic>>()) {
      final userId = row['user_id'] as String? ?? '';
      final role = row['role'] as String? ?? 'basic';

      if (userId == _currentUserId) {
        currentUserRole = role;
      }

      // RPC returns flat: id, role, user_id, created_at, email, full_name
      members.add(VendorMember(
        id: (row['id'] ?? '').toString(),
        role: role,
        email: row['email'] as String? ?? '',
        fullName: row['full_name'] as String?,
        createdAt: (row['created_at'] as String?) != null
            ? DateTime.tryParse(row['created_at'] as String)
            : null,
      ));
    }

    return MembersList(
      members: members,
      currentUserRole: currentUserRole,
    );
  }

  // ---------------------------------------------------------------------------
  // WRITE – vendor web API (needs admin privileges)
  // ---------------------------------------------------------------------------

  Future<({VendorMember member, bool isNewUser})> addMember({
    required String email,
    required String role,
    String? fullName,
    String? password,
  }) async {
    final payload = <String, dynamic>{
      'email': email.trim().toLowerCase(),
      'role': role,
    };
    if (fullName != null && fullName.isNotEmpty) payload['fullName'] = fullName;
    if (password != null && password.isNotEmpty) payload['password'] = password;

    final body = await _api.post(_apiBase, payload);
    final member = VendorMember.fromJson(body['member'] as Map<String, dynamic>);
    final isNewUser = body['isNewUser'] as bool? ?? false;
    return (member: member, isNewUser: isNewUser);
  }

  Future<VendorMember> updateMember(
    String memberId, {
    String? role,
    String? email,
    String? fullName,
    String? password,
  }) async {
    final payload = <String, dynamic>{};
    if (role != null) payload['role'] = role;
    if (email != null) payload['email'] = email;
    if (fullName != null) payload['fullName'] = fullName;
    if (password != null && password.isNotEmpty) payload['password'] = password;

    final body = await _api.put('$_apiBase/$memberId', payload);
    return VendorMember.fromJson(body['member'] as Map<String, dynamic>);
  }

  Future<void> removeMember(String memberId) async {
    try {
      await _api.delete('$_apiBase/$memberId');
    } catch (e) {
      // Fallback: delete directly via Supabase if API is unreachable
      debugPrint('[Members] API delete failed, trying Supabase directly: $e');
      await _client
          .from('vendor_members')
          .delete()
          .eq('id', memberId)
          .eq('vendor_id', _vendorId);
    }
  }
}

final membersRepositoryProvider = Provider<MembersRepository?>((ref) {
  final authState = ref.watch(vendorAuthControllerProvider);
  final vendorId = authState.membership?.vendorId;
  final userId = authState.user?.id;
  if (vendorId == null || userId == null) return null;
  return MembersRepository(
    Supabase.instance.client,
    vendorId,
    userId,
    ref.read(vendorApiClientProvider),
  );
});
