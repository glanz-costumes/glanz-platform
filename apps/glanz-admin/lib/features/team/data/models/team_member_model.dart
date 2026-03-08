/// Team member model for the super admin app.
class TeamMember {
  final String id;
  final String email;
  final String? fullName;
  final String role;
  final String? phone;
  final DateTime? createdAt;

  TeamMember({
    required this.id,
    required this.email,
    this.fullName,
    required this.role,
    this.phone,
    this.createdAt,
  });

  factory TeamMember.fromJson(Map<String, dynamic> json) {
    return TeamMember(
      id: json['id'] as String,
      email: json['email'] as String? ?? '',
      fullName: json['full_name'] as String?,
      role: json['role'] as String? ?? 'staff',
      phone: json['phone'] as String?,
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'] as String)
          : null,
    );
  }

  Map<String, dynamic> toJson() => {
        'email': email,
        'full_name': fullName,
        'role': role,
        'phone': phone,
      };

  String get displayName => fullName ?? email;
  String get roleLabel => role[0].toUpperCase() + role.substring(1);
}
