import 'package:supabase_flutter/supabase_flutter.dart';
import 'models/team_member_model.dart';

/// Repository for managing team members.
/// Super admin can add/edit/remove team members from the `users` table.
class TeamRepository {
  SupabaseClient get _client => Supabase.instance.client;

  /// Fetch all team members (users with admin/staff roles).
  Future<List<TeamMember>> fetchTeamMembers() async {
    final response = await _client
        .from('users')
        .select()
        .inFilter('role', ['admin', 'staff', 'super_admin', 'manager'])
        .order('created_at', ascending: false);

    return (response as List<dynamic>)
        .map((row) => TeamMember.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  /// Add a new team member.
  Future<void> addTeamMember({
    required String email,
    required String fullName,
    required String role,
    String? phone,
  }) async {
    await _client.from('users').insert({
      'email': email.trim().toLowerCase(),
      'full_name': fullName.trim(),
      'role': role,
      'phone': phone?.trim(),
    });
  }

  /// Update a team member's details.
  Future<void> updateTeamMember(String id, {
    String? fullName,
    String? role,
    String? phone,
  }) async {
    final updates = <String, dynamic>{};
    if (fullName != null) updates['full_name'] = fullName.trim();
    if (role != null) updates['role'] = role;
    if (phone != null) updates['phone'] = phone.trim();

    if (updates.isNotEmpty) {
      await _client.from('users').update(updates).eq('id', id);
    }
  }

  /// Remove a team member.
  Future<void> removeTeamMember(String id) async {
    await _client.from('users').delete().eq('id', id);
  }
}
