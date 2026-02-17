import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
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

  /// Google Sign-In using native google_sign_in package + Supabase signInWithIdToken.
  Future<void> signInWithGoogle() async {
    // Web client ID from Google Cloud Console (same one configured in Supabase
    // Auth → Providers → Google). Also used as `serverClientId` on Android.
    const webClientId =
        '972987498039-5gcl2s4loj19flpgbknmqig4a1trcmbm.apps.googleusercontent.com';

    // Initialize the singleton (safe to call multiple times in practice,
    // but the first call is the one that matters).
    final googleSignIn = GoogleSignIn.instance;
    await googleSignIn.initialize(
      clientId: webClientId, // Required for Web (GIS)
      serverClientId: webClientId, // Required for Android/iOS (ID token)
    );

    // Trigger interactive sign-in flow
    final GoogleSignInAccount account;
    try {
      account = await googleSignIn.authenticate();
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) {
        throw Exception('Google sign-in was cancelled');
      }
      rethrow;
    }

    final idToken = account.authentication.idToken;
    if (idToken == null) {
      throw Exception('Failed to obtain Google ID token');
    }

    await _auth.signInWithIdToken(
      provider: OAuthProvider.google,
      idToken: idToken,
    );

    // Ensure user record exists in DB (fallback for DB trigger race)
    await _ensureUserRecord();
  }

  /// Polls/creates a user record in the `users` table if the DB trigger hasn't fired yet.
  Future<void> _ensureUserRecord() async {
    final user = _auth.currentUser;
    if (user == null) return;

    final client = Supabase.instance.client;

    // Poll up to 5 times with exponential backoff
    for (int attempt = 0; attempt < 5; attempt++) {
      try {
        final existing = await client
            .from('users')
            .select('id')
            .eq('id', user.id)
            .maybeSingle();

        if (existing != null) return; // Record exists
      } catch (_) {
        // Table query failed, continue polling
      }

      if (attempt < 4) {
        await Future.delayed(Duration(milliseconds: 500 * (attempt + 1)));
      }
    }

    // If still no record, create one manually
    try {
      await client.from('users').upsert({
        'id': user.id,
        'email': user.email,
        'full_name':
            user.userMetadata?['full_name'] ?? user.userMetadata?['name'] ?? '',
        'role': 'customer',
        'is_email_verified': true,
      });
    } catch (e) {
      debugPrint('Failed to create user record: $e');
    }
  }
}
