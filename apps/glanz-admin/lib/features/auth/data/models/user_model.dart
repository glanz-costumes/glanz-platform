import 'package:equatable/equatable.dart';

/// Authenticated admin user from login API.
class UserModel extends Equatable {
  const UserModel({
    required this.id,
    required this.email,
    required this.role,
    required this.fullName,
  });

  final String id;
  final String email;
  final String role;
  final String fullName;

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] as String,
      email: json['email'] as String? ?? '',
      role: json['role'] as String? ?? 'admin',
      fullName: json['fullName'] as String? ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'email': email,
        'role': role,
        'fullName': fullName,
      };

  @override
  List<Object?> get props => [id, email, role, fullName];
}
