import 'dart:async';
import 'dart:convert';

import 'package:google_sign_in/google_sign_in.dart';
import 'package:http/http.dart' as http;
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../models/vendor_user.dart';

/// Repository encapsulating all vendor auth-related logic.
///
/// This mirrors the behavior of `use-auth-store.ts` and the
/// Next.js API routes for OTP-based password reset.
class VendorAuthRepository {
  VendorAuthRepository(this._client);

  final SupabaseClient _client;

  SupabaseClient get client => _client;

  /// Sign in with email/password and validate that:
  /// - the user exists in `users` table
  /// - has role `vendor`
  /// - has a membership row in `vendor_members`
  Future<(VendorUser, VendorMembership)> signInWithPassword({
    required String email,
    required String password,
  }) async {
    try {
      return await _signInWithPasswordImpl(
        email: email,
        password: password,
      ).timeout(const Duration(seconds: 15));
    } on TimeoutException {
      throw AuthException('Connection timed out. Please check your network.');
    }
  }

  Future<(VendorUser, VendorMembership)> _signInWithPasswordImpl({
    required String email,
    required String password,
  }) async {
    final response = await _client.auth.signInWithPassword(
      email: email.trim().toLowerCase(),
      password: password,
    );

    final authUser = response.user;
    if (authUser == null) {
      throw AuthException('Authentication failed');
    }

    // Look up user + membership in parallel (both use authUser.id)
    final results = await Future.wait([
      _client
          .from('users')
          .select('id, email, role, full_name')
          .eq('id', authUser.id)
          .maybeSingle(),
      _client
          .from('vendor_members')
          .select('id, vendor_id, role')
          .eq('user_id', authUser.id)
          .maybeSingle(),
    ]);

    final userRow = results[0];
    final membershipRow = results[1];

    if (userRow == null) {
      await _client.auth.signOut();
      throw AuthException('Account not found. Please contact support.');
    }

    if (userRow['role'] != 'vendor') {
      await _client.auth.signOut();
      throw AuthException('Access denied. This account is not a vendor.');
    }

    if (membershipRow == null) {
      await _client.auth.signOut();
      throw AuthException('Access denied. You are not a member of any vendor.');
    }

    final vendorUser = VendorUser(
      id: userRow['id'] as String,
      email: (userRow['email'] as String?) ?? email,
      role: userRow['role'] as String,
      fullName: (userRow['full_name'] as String?) ?? '',
    );

    final membership = VendorMembership(
      id: membershipRow['id'] as String,
      vendorId: membershipRow['vendor_id'] as String,
      role: membershipRow['role'] as String,
    );

    return (vendorUser, membership);
  }

  Future<void> signOut() {
    return _client.auth.signOut();
  }

  /// Send forgot-password OTP email using vendor web API.
  Future<String?> sendForgotPasswordOtp({required String email}) async {
    final uri = Uri.parse(
      '${AppConfig.vendorApiBaseUrl}/api/auth/forgot-password',
    );

    final response = await http.post(
      uri,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email.trim().toLowerCase()}),
    );

    final body = jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      // API returns { success, message }
      return body['message'] as String?;
    }

    throw AuthException(
      (body['error'] as String?) ?? 'Failed to send OTP. Please try again.',
    );
  }

  /// Verify OTP and receive a reset token for the password reset step.
  Future<String> verifyOtp({required String email, required String otp}) async {
    final uri = Uri.parse('${AppConfig.vendorApiBaseUrl}/api/auth/verify-otp');

    final response = await http.post(
      uri,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email.trim().toLowerCase(),
        'otp': otp.trim(),
      }),
    );

    final body = jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      final token = body['resetToken'] as String?;
      if (token == null || token.isEmpty) {
        throw AuthException('Invalid reset token from server.');
      }
      return token;
    }

    throw AuthException(
      (body['error'] as String?) ?? 'Invalid or expired OTP.',
    );
  }

  /// Reset password via vendor web API using reset token from verifyOtp.
  Future<void> resetPassword({
    required String resetToken,
    required String newPassword,
    required String confirmPassword,
  }) async {
    final uri = Uri.parse(
      '${AppConfig.vendorApiBaseUrl}/api/auth/reset-password',
    );

    final response = await http.post(
      uri,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'resetToken': resetToken,
        'password': newPassword,
        'confirmPassword': confirmPassword,
      }),
    );

    final body = jsonDecode(response.body) as Map<String, dynamic>;

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return;
    }

    throw AuthException(
      (body['error'] as String?) ??
          'Failed to reset password. Please try again.',
    );
  }

  /// Get the current vendor user (if any) and membership.
  ///
  /// This mirrors `checkUser()` from the web vendor auth store.
  /// Uses currentSession for fast path; runs users + vendor_members in parallel.
  Future<(VendorUser?, VendorMembership?)> getCurrentVendor() async {
    final session = _client.auth.currentSession;
    final authUser = session?.user;
    if (authUser == null) {
      return (null, null);
    }

    final results = await Future.wait([
      _client
          .from('users')
          .select('id, email, role, full_name')
          .eq('id', authUser.id)
          .maybeSingle(),
      _client
          .from('vendor_members')
          .select('id, vendor_id, role')
          .eq('user_id', authUser.id)
          .maybeSingle(),
    ]);

    final userRow = results[0];
    final membershipRow = results[1];

    if (userRow == null || userRow['role'] != 'vendor') {
      return (null, null);
    }

    if (membershipRow == null) {
      // User exists but not yet linked to vendor
      final vendorUser = VendorUser(
        id: userRow['id'] as String,
        email: (userRow['email'] as String?) ?? '',
        role: userRow['role'] as String,
        fullName: (userRow['full_name'] as String?) ?? '',
      );
      return (vendorUser, null);
    }

    final vendorUser = VendorUser(
      id: userRow['id'] as String,
      email: (userRow['email'] as String?) ?? '',
      role: userRow['role'] as String,
      fullName: (userRow['full_name'] as String?) ?? '',
    );

    final membership = VendorMembership(
      id: membershipRow['id'] as String,
      vendorId: membershipRow['vendor_id'] as String,
      role: membershipRow['role'] as String,
    );

    return (vendorUser, membership);
  }

  /// Google Sign-In using native google_sign_in package + Supabase signInWithIdToken.
  Future<(VendorUser, VendorMembership)> signInWithGoogle() async {
    const webClientId =
        '975027764551-7cep6f7ma7ot9u9kevk69tvn2pp40b2j.apps.googleusercontent.com';

    final googleSignIn = GoogleSignIn.instance;
    await googleSignIn.initialize(serverClientId: webClientId);

    final GoogleSignInAccount account;
    try {
      account = await googleSignIn.authenticate();
    } catch (e) {
      final errorStr = e.toString().toLowerCase();
      if (errorStr.contains('network_error')) {
        throw AuthException(
          'Network error. Please check your connection and try again.',
        );
      } else if (errorStr.contains('canceled') ||
          errorStr.contains('cancelled')) {
        throw AuthException('Google sign-in was canceled.');
      }
      throw AuthException('Google sign-in failed. Please try again.');
    }

    final auth = account.authentication;
    final idToken = auth.idToken;

    if (idToken == null) {
      throw AuthException('Failed to obtain Google ID token');
    }

    final response = await _client.auth.signInWithIdToken(
      provider: OAuthProvider.google,
      idToken: idToken,
    );

    final authUser = response.user;
    if (authUser == null) {
      throw AuthException('Authentication failed');
    }

    // Ensure user record exists
    await _ensureUserRecord();

    // Look up user + membership
    final results = await Future.wait([
      _client
          .from('users')
          .select('id, email, role, full_name')
          .eq('id', authUser.id)
          .maybeSingle(),
      _client
          .from('vendor_members')
          .select('id, vendor_id, role')
          .eq('user_id', authUser.id)
          .maybeSingle(),
    ]);

    final userRow = results[0];
    final membershipRow = results[1];

    if (userRow == null) {
      await _client.auth.signOut();
      throw AuthException('Account not found. Please contact support.');
    }

    if (userRow['role'] != 'vendor') {
      await _client.auth.signOut();
      throw AuthException('Access denied. This account is not a vendor.');
    }

    if (membershipRow == null) {
      await _client.auth.signOut();
      throw AuthException('Access denied. You are not a member of any vendor.');
    }

    final vendorUser = VendorUser(
      id: userRow['id'] as String,
      email: (userRow['email'] as String?) ?? authUser.email ?? '',
      role: userRow['role'] as String,
      fullName: (userRow['full_name'] as String?) ?? '',
    );

    final membership = VendorMembership(
      id: membershipRow['id'] as String,
      vendorId: membershipRow['vendor_id'] as String,
      role: membershipRow['role'] as String,
    );

    return (vendorUser, membership);
  }

  Future<void> _ensureUserRecord() async {
    final user = _client.auth.currentUser;
    if (user == null) return;

    for (int attempt = 0; attempt < 5; attempt++) {
      try {
        final existing = await _client
            .from('users')
            .select('id')
            .eq('id', user.id)
            .maybeSingle();

        if (existing != null) return;
      } catch (_) {}

      if (attempt < 4) {
        await Future.delayed(Duration(milliseconds: 500 * (attempt + 1)));
      }
    }

    try {
      await _client.from('users').upsert({
        'id': user.id,
        'email': user.email,
        'full_name':
            user.userMetadata?['full_name'] ?? user.userMetadata?['name'] ?? '',
        'role': 'vendor',
        'is_email_verified': true,
      });
    } catch (e) {
      // Ignore
    }
  }
}
