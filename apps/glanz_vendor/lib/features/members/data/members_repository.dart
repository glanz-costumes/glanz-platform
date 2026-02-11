import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/member_models.dart';

/// Repository for vendor team members – queries Supabase directly.
///
/// Mirrors web-vendor `app/api/members/route.ts`.
/// RLS policy "Vendor members can view team" ensures only this vendor's
/// members are returned.
class MembersRepository {
  MembersRepository(this._client, this._vendorId, this._currentUserId);

  final SupabaseClient _client;
  final String _vendorId;
  final String _currentUserId;

  Future<MembersList> fetchMembers() async {
    // Fetch all members of this vendor with user info
    final response = await _client
        .from('vendor_members')
        .select('id, role, user_id, users!inner(id, email, full_name)')
        .eq('vendor_id', _vendorId);

    final rows = (response as List<dynamic>?) ?? [];

    String? currentUserRole;
    final members = <VendorMember>[];

    for (final row in rows.whereType<Map<String, dynamic>>()) {
      final userId = row['user_id'] as String? ?? '';
      final user = row['users'] as Map<String, dynamic>?;
      final role = row['role'] as String? ?? 'basic';

      if (userId == _currentUserId) {
        currentUserRole = role;
      }

      members.add(VendorMember(
        id: row['id'] as String,
        role: role,
        email: user?['email'] as String? ?? '',
        fullName: user?['full_name'] as String?,
      ));
    }

    return MembersList(
      members: members,
      currentUserRole: currentUserRole,
    );
  }

  Future<void> addMember({
    required String email,
    required String role,
  }) async {
    // Look up user by email
    final userRow = await _client
        .from('users')
        .select('id')
        .eq('email', email.trim().toLowerCase())
        .maybeSingle();

    if (userRow == null) {
      throw Exception('User with email $email not found.');
    }

    final userId = userRow['id'] as String;

    // Check if already a member
    final existing = await _client
        .from('vendor_members')
        .select('id')
        .eq('vendor_id', _vendorId)
        .eq('user_id', userId)
        .maybeSingle();

    if (existing != null) {
      throw Exception('User is already a member of this vendor.');
    }

    await _client.from('vendor_members').insert({
      'vendor_id': _vendorId,
      'user_id': userId,
      'role': role,
    });
  }

  Future<void> removeMember(String memberId) async {
    await _client
        .from('vendor_members')
        .delete()
        .eq('id', memberId)
        .eq('vendor_id', _vendorId);
  }
}
