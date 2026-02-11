import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/utils/network_errors.dart';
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

class MembersController extends Notifier<MembersState> {
  @override
  MembersState build() => const MembersState();

  MembersRepository? get _repo => ref.read(membersRepositoryProvider);

  Future<void> load() async {
    final repo = _repo;
    if (repo == null) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Not authenticated. Please sign in.',
      );
      return;
    }

    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final list = await repo.fetchMembers();
      state = state.copyWith(
        members: list.members,
        currentUserRole: list.currentUserRole,
        isLoading: false,
        clearError: true,
      );
    } catch (e, stackTrace) {
      debugPrint('[Members] load Error: $e');
      debugPrint('[Members] StackTrace: $stackTrace');
      state = state.copyWith(
        isLoading: false,
        errorMessage: userFriendlyNetworkMessage(e),
      );
    }
  }

  Future<bool> addMember({
    required String email,
    required String role,
    String? fullName,
    String? password,
  }) async {
    final repo = _repo;
    if (repo == null) return false;

    state = state.copyWith(isSaving: true, clearError: true);
    try {
      final result = await repo.addMember(
        email: email,
        role: role,
        fullName: fullName,
        password: password,
      );
      state = state.copyWith(
        members: [...state.members, result.member],
        isSaving: false,
        clearError: true,
      );
      return true;
    } catch (e, stackTrace) {
      debugPrint('[Members] addMember Error: $e');
      debugPrint('[Members] StackTrace: $stackTrace');
      state = state.copyWith(
        isSaving: false,
        errorMessage: userFriendlyNetworkMessage(e),
      );
      return false;
    } finally {
      state = state.copyWith(isSaving: false);
    }
  }

  Future<bool> updateMember(
    String memberId, {
    String? role,
    String? email,
    String? fullName,
    String? password,
  }) async {
    final repo = _repo;
    if (repo == null) return false;

    state = state.copyWith(isSaving: true, clearError: true);
    try {
      final updated = await repo.updateMember(
        memberId,
        role: role,
        email: email,
        fullName: fullName,
        password: password,
      );
      state = state.copyWith(
        members: state.members
            .map((m) => m.id == memberId ? updated : m)
            .toList(),
        isSaving: false,
        clearError: true,
      );
      return true;
    } catch (e, stackTrace) {
      debugPrint('[Members] updateMember Error: $e');
      debugPrint('[Members] StackTrace: $stackTrace');
      state = state.copyWith(
        isSaving: false,
        errorMessage: userFriendlyNetworkMessage(e),
      );
      return false;
    } finally {
      state = state.copyWith(isSaving: false);
    }
  }

  Future<void> removeMember(String memberId) async {
    final repo = _repo;
    if (repo == null) return;

    state = state.copyWith(isSaving: true, clearError: true);
    try {
      await repo.removeMember(memberId);
      await load();
    } catch (e, stackTrace) {
      debugPrint('[Members] removeMember Error: $e');
      debugPrint('[Members] StackTrace: $stackTrace');
      state = state.copyWith(
        isSaving: false,
        errorMessage: userFriendlyNetworkMessage(e),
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

/// Callback for Add Member FAB. Set by MembersScreen when visible and user is owner.
class MembersAddMemberNotifier extends Notifier<void Function()?> {
  @override
  void Function()? build() => null;

  void setCallback(void Function()? callback) {
    state = callback;
  }
}

final membersAddMemberProvider =
    NotifierProvider<MembersAddMemberNotifier, void Function()?>(
  MembersAddMemberNotifier.new,
);
