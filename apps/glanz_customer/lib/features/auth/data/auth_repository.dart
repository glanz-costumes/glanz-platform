import 'package:supabase_flutter/supabase_flutter.dart';

/// Repository encapsulating all authentication calls to Supabase.
///
/// This mirrors the behavior of the web `use-auth` hooks and
/// auth utilities, but in a Flutter-friendly, synchronous API.
class AuthRepository {
  AuthRepository(this._client);

  final SupabaseClient _client;

  SupabaseClient get client => _client;

  Future<AuthResponse> signInWithPassword({
    required String email,
    required String password,
  }) {
    return _client.auth.signInWithPassword(
      email: email.trim().toLowerCase(),
      password: password,
    );
  }

  Future<AuthResponse> signUpWithEmail({
    required String email,
    required String password,
    required String fullName,
  }) {
    return _client.auth.signUp(
      email: email.trim().toLowerCase(),
      password: password,
      data: {
        'full_name': fullName,
      },
    );
  }

  Future<void> signOut() {
    return _client.auth.signOut();
  }

  Future<void> sendResetPasswordEmail({
    required String email,
    required String redirectUrl,
  }) async {
    await _client.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      redirectTo: redirectUrl,
    );
  }

  /// After the user comes back via the email link, Supabase SDK
  /// carries the access token; we simply update the password.
  Future<void> updatePassword(String newPassword) async {
    await _client.auth.updateUser(
      UserAttributes(password: newPassword),
    );
  }

  Future<User?> getCurrentUser() async {
    final response = await _client.auth.getUser();
    return response.user;
  }
}

