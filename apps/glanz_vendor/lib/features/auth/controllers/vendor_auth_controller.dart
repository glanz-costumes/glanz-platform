import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/api/vendor_api_providers.dart';
import '../data/vendor_auth_repository.dart';
import '../models/vendor_user.dart';

/// Auth state for vendor portal.
class VendorAuthState {
  const VendorAuthState({
    this.user,
    this.membership,
    this.isLoading = false,
    this.errorMessage,
    this.resetEmail,
    this.resetToken,
  });

  final VendorUser? user;
  final VendorMembership? membership;
  final bool isLoading;
  final String? errorMessage;

  /// Email used in forgot-password flow.
  final String? resetEmail;

  /// Token returned from verifyOtp, used for reset-password.
  final String? resetToken;

  bool get isVendor => user != null && membership != null;

  VendorAuthState copyWith({
    VendorUser? user,
    VendorMembership? membership,
    bool? isLoading,
    String? errorMessage,
    String? resetEmail,
    String? resetToken,
    bool clearError = false,
  }) {
    return VendorAuthState(
      user: user ?? this.user,
      membership: membership ?? this.membership,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      resetEmail: resetEmail ?? this.resetEmail,
      resetToken: resetToken ?? this.resetToken,
    );
  }
}

/// Riverpod notifier mirroring `use-auth-store.ts` behavior.
class VendorAuthController extends Notifier<VendorAuthState> {
  @override
  VendorAuthState build() => const VendorAuthState();

  VendorAuthRepository get _repo => ref.read(vendorAuthRepositoryProvider);

  /// Reset to logged-out state (e.g. on timeout).
  void resetToLoggedOut() {
    state = const VendorAuthState();
  }

  /// Check current user + membership; used by guards.
  Future<void> checkUser() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final result = await _repo.getCurrentVendor();
      final user = result.$1;
      final membership = result.$2;

      state = state.copyWith(
        user: user,
        membership: membership,
        isLoading: false,
        clearError: true,
      );
    } on AuthException catch (e) {
      state = state.copyWith(
        user: null,
        membership: null,
        isLoading: false,
        errorMessage: e.message,
      );
    } catch (_) {
      state = state.copyWith(
        user: null,
        membership: null,
        isLoading: false,
        errorMessage: 'Failed to check authentication.',
      );
    }
  }

  Future<bool> signIn({required String email, required String password}) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final (user, membership) = await _repo.signInWithPassword(
        email: email,
        password: password,
      );

      state = state.copyWith(
        user: user,
        membership: membership,
        isLoading: false,
        clearError: true,
      );
      return true;
    } on AuthException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
      return false;
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Login failed. Please try again.',
      );
      return false;
    }
  }

  Future<bool> signInWithGoogle() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final (user, membership) = await _repo.signInWithGoogle();

      state = state.copyWith(
        user: user,
        membership: membership,
        isLoading: false,
        clearError: true,
      );
      return true;
    } on AuthException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
      return false;
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Login failed. Please try again.',
      );
      return false;
    }
  }

  Future<void> signOut() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repo.signOut();
      state = const VendorAuthState();
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  /// Step 1: send OTP email.
  Future<String?> sendForgotPasswordEmail(String email) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final message = await _repo.sendForgotPasswordOtp(email: email);
      state = state.copyWith(isLoading: false, resetEmail: email);
      return message;
    } on AuthException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
      return e.message;
    } catch (_) {
      const generic = 'Failed to send OTP. Please try again.';
      state = state.copyWith(isLoading: false, errorMessage: generic);
      return generic;
    }
  }

  /// Step 2: verify OTP.
  Future<String?> verifyOtp(String otp) async {
    final email = state.resetEmail;
    if (email == null) {
      const msg = 'Email not set for OTP verification.';
      state = state.copyWith(errorMessage: msg);
      return msg;
    }

    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final token = await _repo.verifyOtp(email: email, otp: otp);
      state = state.copyWith(isLoading: false, resetToken: token);
      return null;
    } on AuthException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
      return e.message;
    } catch (_) {
      const generic = 'Invalid or expired OTP.';
      state = state.copyWith(isLoading: false, errorMessage: generic);
      return generic;
    }
  }

  /// Step 3: reset password.
  Future<String?> resetPassword({
    required String newPassword,
    required String confirmPassword,
  }) async {
    final token = state.resetToken;
    if (token == null || token.isEmpty) {
      const msg = 'Reset token missing. Please start over.';
      state = state.copyWith(errorMessage: msg);
      return msg;
    }

    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repo.resetPassword(
        resetToken: token,
        newPassword: newPassword,
        confirmPassword: confirmPassword,
      );

      // Clear reset state so user goes back to login.
      state = state.copyWith(
        isLoading: false,
        resetEmail: null,
        resetToken: null,
      );
      return null;
    } on AuthException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
      return e.message;
    } catch (_) {
      const generic = 'Failed to reset password. Please try again.';
      state = state.copyWith(isLoading: false, errorMessage: generic);
      return generic;
    }
  }
}

final vendorAuthControllerProvider =
    NotifierProvider<VendorAuthController, VendorAuthState>(
      VendorAuthController.new,
    );
