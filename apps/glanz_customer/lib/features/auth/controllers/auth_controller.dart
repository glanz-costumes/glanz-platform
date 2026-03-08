import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/auth_repository.dart';

final authControllerProvider = AsyncNotifierProvider<AuthController, User?>(
  AuthController.new,
);

class AuthController extends AsyncNotifier<User?> {
  late AuthRepository _authRepository;

  @override
  FutureOr<User?> build() {
    _authRepository = ref.watch(authRepositoryProvider);

    // Subscribe to auth state changes
    final subscription = _authRepository.authStateChanges.listen((authState) {
      state = AsyncValue.data(authState.session?.user);
    });

    ref.onDispose(() => subscription.cancel());

    return _authRepository.currentUser;
  }

  Future<void> signOut() async {
    await _authRepository.signOut();
  }

  String _mapAuthError(Object error) {
    final message = error.toString().toLowerCase();

    if (message.contains('invalid login credentials') ||
        message.contains('invalid email or password')) {
      return "Invalid email or password. Please check your credentials. If you don't have an account, please sign up first.";
    } else if (message.contains('email not confirmed') ||
        message.contains('email_not_confirmed')) {
      return "Please verify your email address before signing in. Check your inbox for the verification email.";
    } else if (message.contains('too many requests') ||
        message.contains('rate_limit')) {
      return "Too many login attempts. Please wait a few minutes and try again.";
    } else if (message.contains('network') ||
        message.contains('socketexception')) {
      return "Network error. Please check your internet connection and try again.";
    }

    // Default Supabase error message if available
    if (error is AuthException) {
      return error.message;
    }

    return "An unexpected error occurred. Please try again.";
  }

  Future<bool> signIn({required String email, required String password}) async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.signInWithPassword(email, password);
      return true;
    } catch (e, st) {
      final mappedError = _mapAuthError(e);
      state = AsyncValue.error(mappedError, st);
      return false;
    }
  }

  Future<bool> signUp({
    required String email,
    required String password,
    Map<String, dynamic>? data,
  }) async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.signUp(email, password, data: data);
      return true;
    } catch (e, st) {
      final mappedError = _mapAuthError(e);
      state = AsyncValue.error(mappedError, st);
      return false;
    }
  }

  Future<bool> sendResetPasswordEmail(
    String email, {
    String? redirectTo,
  }) async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.resetPasswordForEmail(
        email,
        redirectTo: redirectTo,
      );
      state = AsyncValue.data(_authRepository.currentUser);
      return true;
    } catch (e, st) {
      final mappedError = _mapAuthError(e);
      state = AsyncValue.error(mappedError, st);
      return false;
    }
  }

  Future<bool> updatePassword(String newPassword) async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.updateUser(UserAttributes(password: newPassword));
      return true;
    } catch (e, st) {
      final mappedError = _mapAuthError(e);
      state = AsyncValue.error(mappedError, st);
      return false;
    }
  }

  Future<void> refreshUser() async {
    try {
      await _authRepository.refreshSession();
    } catch (e) {
      // Silent
    }
  }

  Future<bool> signInWithGoogle() async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.signInWithGoogle();
      return true;
    } catch (e, st) {
      final mappedError = _mapAuthError(e);
      state = AsyncValue.error(mappedError, st);
      return false;
    }
  }
}
