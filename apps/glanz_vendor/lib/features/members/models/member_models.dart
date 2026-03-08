/// Team member models for the vendor Flutter app.
///
/// Mirrors a subset of the web-vendor `VendorMemberWithUser` and
/// `MembersListResponse` types.
class VendorMember {
  VendorMember({
    required this.id,
    required this.role,
    required this.email,
    this.fullName,
    this.createdAt,
  });

  final String id;
  final String role;
  final String email;
  final String? fullName;
  final DateTime? createdAt;

  factory VendorMember.fromJson(Map<String, dynamic> json) {
    final user = json['user'] as Map<String, dynamic>?;
    final users = json['users'] as Map<String, dynamic>?;
    final u = user ?? users;
    DateTime? createdAt;
    final createdAtStr = json['created_at'] as String?;
    if (createdAtStr != null) {
      createdAt = DateTime.tryParse(createdAtStr);
    }
    return VendorMember(
      id: json['id'] as String,
      role: json['role'] as String? ?? 'basic',
      email: u?['email'] as String? ?? '',
      fullName: u?['full_name'] as String?,
      createdAt: createdAt,
    );
  }
}

class MembersList {
  MembersList({
    required this.members,
    required this.currentUserRole,
  });

  final List<VendorMember> members;
  final String? currentUserRole;

  factory MembersList.fromJson(Map<String, dynamic> json) {
    final list = json['members'] as List<dynamic>? ?? [];
    return MembersList(
      members: list
          .whereType<Map<String, dynamic>>()
          .map(VendorMember.fromJson)
          .toList(),
      currentUserRole: json['currentUserRole'] as String?,
    );
  }
}

