import '../../../core/api/vendor_api_client.dart';
import '../models/member_models.dart';

/// Repository for vendor team members backed by the Next.js vendor API.
/// Mirrors web-vendor domain/members/service.ts and /api/members.
class MembersRepository {
  MembersRepository(this._api);

  final VendorApiClient _api;

  Future<MembersList> fetchMembers() async {
    final body = await _api.get('/api/members');
    return MembersList.fromJson(body);
  }

  Future<void> addMember({
    required String email,
    required String role,
  }) async {
    await _api.post('/api/members', {
      'email': email,
      'role': role,
    });
  }

  Future<void> removeMember(String memberId) async {
    await _api.delete('/api/members/$memberId');
  }
}

