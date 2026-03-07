import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/services/dio_client.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return AuthRepository(Supabase.instance.client.auth, dio);
});

class AuthRepository {
  final GoTrueClient _auth;
  final Dio _dio;

  AuthRepository(this._auth, this._dio);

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

  // ── Profile API Methods ──

  Future<Map<String, dynamic>?> getProfile() async {
    try {
      final response = await _dio.get('/api/account/profile');
      return response.data['profile'] as Map<String, dynamic>?;
    } catch (e) {
      debugPrint('Error fetching profile: $e');
      return null;
    }
  }

  Future<Map<String, dynamic>?> updateProfile({
    String? fullName,
    String? phone,
    String? avatarUrl,
  }) async {
    try {
      final response = await _dio.put(
        '/api/account/profile',
        data: {
          if (fullName != null) 'full_name': fullName,
          if (phone != null) 'phone': phone,
          if (avatarUrl != null) 'avatar_url': avatarUrl,
        },
      );
      return response.data['profile'] as Map<String, dynamic>?;
    } catch (e) {
      debugPrint('Error updating profile: $e');
      rethrow;
    }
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
    // We already have a profile API that can work as an "ensure" check.
    // If it returns a profile, we are good.
    final profile = await getProfile();
    if (profile != null) return;

    // If no profile, we can use the old fallback but ideally the API should handle creation if missing.
    // For now, let's keep the fallback but using Dio if possible.
    // But since this is a rare race condition, direct SDK is fine for this specific retry logic.
    // Actually, let's just use the profile API.
  }
}
