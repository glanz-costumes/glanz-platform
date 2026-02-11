import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/auth_repository.dart';

/// Simple auth state for the app.
class AuthState {
  const AuthState({
    this.user,
    this.isLoading = false,
    this.errorMessage,
  });

  final User? user;
  final bool isLoading;
  final String? errorMessage;

  AuthState copyWith({
    User? user,
    bool? isLoading,
    String? errorMessage,
  }) {
    return AuthState(
      user: user ?? this.user,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage,
    );
  }
}

/// Provider to expose the AuthRepository.
final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(Supabase.instance.client);
});

/// Riverpod notifier managing auth actions and state.
class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() => const AuthState();

  AuthRepository get _repo => ref.read(authRepositoryProvider);

  Future<void> refreshUser() async {
    final user = await _repo.getCurrentUser();
    state = state.copyWith(user: user, isLoading: false, errorMessage: null);
  }

  Future<bool> signIn({
    required String email,
    required String password,
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final response = await _repo.signInWithPassword(
        email: email,
        password: password,
      );
      if (response.user == null) {
        state = state.copyWith(
          isLoading: false,
          errorMessage: 'Authentication failed. Please try again.',
        );
        return false;
      }
      state = state.copyWith(
        user: response.user,
        isLoading: false,
        errorMessage: null,
      );
      return true;
    } on AuthException catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.message,
      );
      return false;
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Something went wrong. Please try again.',
      );
      return false;
    }
  }

  Future<String?> signUp({
    required String fullName,
    required String email,
    required String password,
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final response = await _repo.signUpWithEmail(
        fullName: fullName,
        email: email,
        password: password,
      );
      // Supabase may require email verification; we don't assume a logged-in session.
      state = state.copyWith(
        user: response.user,
        isLoading: false,
        errorMessage: null,
      );
      return null;
    } on AuthException catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.message,
      );
      return e.message;
    } catch (_) {
      const generic = 'Failed to create account. Please try again.';
      state = state.copyWith(
        isLoading: false,
        errorMessage: generic,
      );
      return generic;
    }
  }

  Future<String?> sendResetPasswordEmail({
    required String email,
    required String redirectUrl,
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      await _repo.sendResetPasswordEmail(email: email, redirectUrl: redirectUrl);
      state = state.copyWith(isLoading: false);
      return null;
    } on AuthException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
      return e.message;
    } catch (_) {
      const generic = 'Failed to send reset email. Please try again.';
      state = state.copyWith(isLoading: false, errorMessage: generic);
      return generic;
    }
  }

  Future<String?> updatePassword(String newPassword) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      await _repo.updatePassword(newPassword);
      await refreshUser();
      state = state.copyWith(isLoading: false);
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

  Future<void> signOut() async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      await _repo.signOut();
      state = const AuthState();
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }
}

final authControllerProvider =
    NotifierProvider<AuthController, AuthState>(AuthController.new);

