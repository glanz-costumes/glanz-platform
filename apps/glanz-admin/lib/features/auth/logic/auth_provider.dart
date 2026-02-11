import 'package:flutter/foundation.dart';
import 'package:glanz_admin/features/auth/data/models/user_model.dart';
import 'package:glanz_admin/features/auth/data/repositories/auth_repository.dart';

/// Auth state and actions for the app. Used by splash (check), login (submit), dashboard (user).
class AuthProvider extends ChangeNotifier {
  AuthProvider({AuthRepository? repository})
      : _repository = repository ?? AuthRepository();

  final AuthRepository _repository;

  UserModel? _user;
  bool _isLoading = false;
  bool _authCheckDone = false;
  String? _error;

  UserModel? get user => _user;
  bool get isLoading => _isLoading;
  bool get authCheckDone => _authCheckDone;
  String? get error => _error;
  bool get isLoggedIn => _user != null;

  /// Call on app start (splash). Loads stored user and sets authCheckDone.
  /// Always completes — even on error — so the splash screen can navigate.
  Future<void> checkAuth() async {
    _isLoading = true;
    _error = null;
    _authCheckDone = false;
    notifyListeners();
    try {
      _user = await _repository.getStoredUser()
          .timeout(const Duration(seconds: 5), onTimeout: () {
        debugPrint('[AuthProvider] Session check timed out');
        return null;
      });
    } catch (e) {
      debugPrint('[AuthProvider] Auth check failed: $e');
      _user = null; // ensure we go to login on any error
      _error = e.toString();
    } finally {
      _authCheckDone = true;
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Login with email and password. On success updates [user] and clears [error].
  Future<bool> login({required String email, required String password}) async {
    _isLoading = true;
    _error = null;
    notifyListeners();
    try {
      _user = await _repository.login(email: email, password: password);
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString().replaceFirst(RegExp(r'^Exception:?\s*'), '');
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Logout and clear user. Resets loading so login screen button is not stuck.
  Future<void> logout() async {
    _isLoading = false;
    try {
      await _repository.logout();
    } catch (e) {
      debugPrint('[AuthProvider] Logout error (ignored): $e');
    }
    _user = null;
    _error = null;
    _authCheckDone = false; // reset so next app open re-checks
    notifyListeners();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}
