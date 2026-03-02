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
    // NOTE: This MUST be the Web Client ID, not the Android Client ID.
    const webClientId =
        '975027764551-7cep6f7ma7ot9u9kevk69tvn2pp40b2j.apps.googleusercontent.com';

    // Get the singleton instance (correct pattern for this package version)
    final googleSignIn = GoogleSignIn.instance;

    // Initialize with the Client ID
    try {
      await googleSignIn.initialize(serverClientId: webClientId);
    } catch (e) {
      debugPrint('Google sign-in initialization error: $e');
      throw Exception('Failed to initialize Google sign-in: $e');
    }

    // Trigger interactive sign-in flow
    final GoogleSignInAccount account;
    try {
      account = await googleSignIn.authenticate();
    } catch (e) {
      debugPrint('Google sign-in authentication error: $e');
      throw Exception('Google sign-in failed: $e');
    }

    final GoogleSignInAuthentication auth;
    try {
      auth = account.authentication;
    } catch (e) {
      debugPrint('Google token extraction error: $e');
      throw Exception('Failed to get Google authentication details: $e');
    }

    final idToken = auth.idToken;

    if (idToken == null) {
      debugPrint('Google ID token is null');
      throw Exception('Failed to obtain Google ID token');
    }

    try {
      await _auth.signInWithIdToken(
        provider: OAuthProvider.google,
        idToken: idToken,
      );
    } catch (e) {
      debugPrint('Supabase Google sign-in error: $e');
      throw Exception('Supabase authentication failed: $e');
    }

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
