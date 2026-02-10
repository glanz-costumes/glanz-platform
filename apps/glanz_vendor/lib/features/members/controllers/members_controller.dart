import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/data/vendor_auth_repository.dart';
import '../data/members_repository.dart';
import '../models/member_models.dart';

class MembersState {
  const MembersState({
    this.members = const [],
    this.isLoading = false,
    this.isSaving = false,
    this.errorMessage,
    this.currentUserRole,
  });

  final List<VendorMember> members;
  final bool isLoading;
  final bool isSaving;
  final String? errorMessage;
  final String? currentUserRole;

  MembersState copyWith({
    List<VendorMember>? members,
    bool? isLoading,
    bool? isSaving,
    String? errorMessage,
    String? currentUserRole,
    bool clearError = false,
  }) {
    return MembersState(
      members: members ?? this.members,
      isLoading: isLoading ?? this.isLoading,
      isSaving: isSaving ?? this.isSaving,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      currentUserRole: currentUserRole ?? this.currentUserRole,
    );
  }
}

final membersRepositoryProvider = Provider<MembersRepository>((ref) {
  final supabase = Supabase.instance.client;
  final authRepo = VendorAuthRepository(supabase);
  return MembersRepository(authRepo);
});

class MembersController extends Notifier<MembersState> {
  @override
  MembersState build() => const MembersState();

  MembersRepository get _repo => ref.read(membersRepositoryProvider);

  Future<void> load() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final list = await _repo.fetchMembers();
      state = state.copyWith(
        members: list.members,
        currentUserRole: list.currentUserRole,
        isLoading: false,
        clearError: true,
      );
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load team members.',
      );
    }
  }

  Future<bool> addMember(String email, String role) async {
    state = state.copyWith(isSaving: true, clearError: true);
    try {
      await _repo.addMember(email: email, role: role);
      await load();
      return true;
    } catch (_) {
      state = state.copyWith(
        isSaving: false,
        errorMessage: 'Failed to add member.',
      );
      return false;
    } finally {
      state = state.copyWith(isSaving: false);
    }
  }

  Future<void> removeMember(String memberId) async {
    state = state.copyWith(isSaving: true, clearError: true);
    try {
      await _repo.removeMember(memberId);
      await load();
    } catch (_) {
      state = state.copyWith(
        isSaving: false,
        errorMessage: 'Failed to remove member.',
      );
    } finally {
      state = state.copyWith(isSaving: false);
    }
  }
}

final membersControllerProvider =
    NotifierProvider<MembersController, MembersState>(
  MembersController.new,
);

