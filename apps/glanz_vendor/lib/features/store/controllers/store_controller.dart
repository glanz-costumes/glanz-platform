import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/store_repository.dart';
import '../models/vendor_profile.dart';

class StoreState {
  const StoreState({
    this.profile,
    this.isLoading = false,
    this.isSaving = false,
    this.errorMessage,
  });

  final VendorProfile? profile;
  final bool isLoading;
  final bool isSaving;
  final String? errorMessage;

  StoreState copyWith({
    VendorProfile? profile,
    bool? isLoading,
    bool? isSaving,
    String? errorMessage,
    bool clearError = false,
  }) {
    return StoreState(
      profile: profile ?? this.profile,
      isLoading: isLoading ?? this.isLoading,
      isSaving: isSaving ?? this.isSaving,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

final storeRepositoryProvider = Provider<StoreRepository>((ref) {
  return StoreRepository(Supabase.instance.client);
});

class StoreController extends Notifier<StoreState> {
  @override
  StoreState build() => const StoreState();

  StoreRepository get _repo => ref.read(storeRepositoryProvider);

  Future<void> loadProfile() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final profile = await _repo.fetchVendorProfile();
      state = state.copyWith(
        profile: profile,
        isLoading: false,
        clearError: true,
      );
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load store profile.',
      );
    }
  }

  Future<bool> saveProfile(Map<String, dynamic> updates) async {
    state = state.copyWith(isSaving: true, clearError: true);
    try {
      final updated = await _repo.updateVendorProfile(state.profile, updates);
      state = state.copyWith(
        profile: updated,
        isSaving: false,
        clearError: true,
      );
      return true;
    } catch (_) {
      state = state.copyWith(
        isSaving: false,
        errorMessage: 'Failed to save store profile.',
      );
      return false;
    }
  }
}

final storeControllerProvider =
    NotifierProvider<StoreController, StoreState>(StoreController.new);

