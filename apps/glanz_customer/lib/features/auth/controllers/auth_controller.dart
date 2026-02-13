import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/auth_repository.dart';

final authControllerProvider = AsyncNotifierProvider<AuthController, User?>(
  AuthController.new,
);

class AuthController extends AsyncNotifier<User?> {
  late final AuthRepository _authRepository;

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

  Future<bool> signIn({required String email, required String password}) async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.signInWithPassword(email, password);
      // State sync is handled by the listener in build()
      return true;
    } catch (e, st) {
      state = AsyncValue.error(e, st);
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
      state = AsyncValue.error(e, st);
      return false;
    }
  }

  Future<void> signOut() async {
    await _authRepository.signOut();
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
      // We don't necessarily update state here as user might not be logged in
      state = AsyncValue.data(_authRepository.currentUser);
      return true;
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      return false;
    }
  }

  Future<bool> updatePassword(String newPassword) async {
    state = const AsyncValue.loading();
    try {
      await _authRepository.updateUser(UserAttributes(password: newPassword));
      return true;
    } catch (e, st) {
      state = AsyncValue.error(e, st);
      return false;
    }
  }

  Future<void> refreshUser() async {
    try {
      await _authRepository.refreshSession();
      // State listener will handle the update
    } catch (e) {
      // Handle refresh error silently or update state if critical
    }
  }
}
