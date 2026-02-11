import 'package:glanz_admin/features/auth/data/models/user_model.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Auth repository: sign in, sign out, and current user via Supabase Auth only.
/// Session is persisted automatically by Supabase Flutter.
class AuthRepository {
  SupabaseClient get _client => Supabase.instance.client;

  /// Sign in with email and password using Supabase Auth.
  Future<UserModel> login({required String email, required String password}) async {
    try {
      final response = await _client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );
      final user = response.user;
      if (user == null) throw Exception('Login failed');
      return _userToModel(user);
    } on AuthException catch (e) {
      final msg = e.message;
      if (msg.contains('Invalid login credentials') || msg.contains('invalid')) {
        throw Exception('Invalid email or password.');
      }
      throw Exception(msg.isNotEmpty ? msg : 'Login failed.');
    }
  }

  /// Whether a session exists (Supabase has a current user).
  Future<bool> isLoggedIn() async {
    return _client.auth.currentUser != null;
  }

  /// Current user from Supabase session, or null if not signed in.
  Future<UserModel?> getStoredUser() async {
    final user = _client.auth.currentUser;
    if (user == null) return null;
    return _userToModel(user);
  }

  /// Sign out from Supabase (clears session).
  Future<void> logout() async {
    await _client.auth.signOut();
  }

  static UserModel _userToModel(User user) {
    final meta = user.userMetadata ?? {};
    final role = meta['role'] as String? ?? user.appMetadata['role'] as String? ?? 'admin';
    final fullName = meta['full_name'] as String? ?? meta['fullName'] as String? ?? '';
    return UserModel(
      id: user.id,
      email: user.email ?? '',
      role: role,
      fullName: fullName,
    );
  }
}
