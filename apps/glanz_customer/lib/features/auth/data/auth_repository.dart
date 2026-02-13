import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(Supabase.instance.client.auth);
});

class AuthRepository {
  final GoTrueClient _auth;

  AuthRepository(this._auth);

  Stream<AuthState> get authStateChanges => _auth.onAuthStateChange;

  User? get currentUser => _auth.currentUser;

  Future<void> signInWithPassword(String email, String password) async {
    await _auth.signInWithPassword(email: email, password: password);
  }

  Future<void> signUp(
    String email,
    String password, {
    Map<String, dynamic>? data,
  }) async {
    await _auth.signUp(email: email, password: password, data: data);
  }

  Future<void> signOut() async {
    await _auth.signOut();
  }

  Future<void> resetPasswordForEmail(String email, {String? redirectTo}) async {
    await _auth.resetPasswordForEmail(email, redirectTo: redirectTo);
  }

  Future<void> refreshSession() async {
    await _auth.refreshSession();
  }

  Future<UserResponse> updateUser(UserAttributes attributes) async {
    return await _auth.updateUser(attributes);
  }

  Future<void> verifyOtp({
    required String token,
    required OtpType type,
    required String email,
  }) async {
    await _auth.verifyOTP(token: token, type: type, email: email);
  }

  Future<void> signInWithGoogle() async {
    // Placeholder for Google Sign In
    // Implementation would involve:
    // 1. Using google_sign_in package to get idToken
    // 2. Calling _auth.signInWithIdToken(provider: OAuthProvider.google, idToken: idToken)
    throw UnimplementedError('Google Sign In is not yet implemented');
  }
}
