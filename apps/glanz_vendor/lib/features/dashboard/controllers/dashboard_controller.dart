import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/dashboard_repository.dart';
import '../models/dashboard_models.dart';
import '../../auth/models/vendor_user.dart';

class DashboardState {
  const DashboardState({
    this.user,
    this.vendorId,
    this.stats,
    this.recentOrders = const [],
    this.isLoading = false,
    this.errorMessage,
  });

  final VendorUser? user;
  final String? vendorId;
  final DashboardStats? stats;
  final List<RecentOrder> recentOrders;
  final bool isLoading;
  final String? errorMessage;

  DashboardState copyWith({
    VendorUser? user,
    String? vendorId,
    DashboardStats? stats,
    List<RecentOrder>? recentOrders,
    bool? isLoading,
    String? errorMessage,
    bool clearError = false,
  }) {
    return DashboardState(
      user: user ?? this.user,
      vendorId: vendorId ?? this.vendorId,
      stats: stats ?? this.stats,
      recentOrders: recentOrders ?? this.recentOrders,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

final dashboardRepositoryProvider = Provider<DashboardRepository>((ref) {
  return DashboardRepository(Supabase.instance.client);
});

class DashboardController extends Notifier<DashboardState> {
  @override
  DashboardState build() => const DashboardState();

  DashboardRepository get _repo => ref.read(dashboardRepositoryProvider);

  /// Load dashboard. Pass [vendorId] and [user] from auth state to skip redundant lookup.
  Future<void> loadDashboard({String? vendorId, VendorUser? user}) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      VendorUser? resolvedUser = user;
      String? resolvedVendorId = vendorId;
      if (resolvedVendorId == null || resolvedUser == null) {
        final result = await _repo.getCurrentVendorAndId();
        resolvedUser ??= result.$1;
        resolvedVendorId ??= result.$2;
      }

      if (resolvedVendorId == null) {
        state = state.copyWith(
          user: resolvedUser,
          vendorId: null,
          stats: const DashboardStats(
            totalProducts: 0,
            activeProducts: 0,
            totalOrders: 0,
            pendingOrders: 0,
            totalRevenue: 0,
            totalCommission: 0,
            revenueAfterCommission: 0,
          ),
          recentOrders: const [],
          isLoading: false,
          errorMessage: resolvedUser == null
              ? 'You are not logged in.'
              : 'Vendor not found. Please contact support.',
        );
        return;
      }

      final (stats, recentOrders) = await _repo.fetchDashboard(resolvedVendorId);

      state = state.copyWith(
        user: resolvedUser,
        vendorId: resolvedVendorId,
        stats: stats,
        recentOrders: recentOrders,
        isLoading: false,
        clearError: true,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load dashboard. Please try again.',
      );
    }
  }
}

final dashboardControllerProvider =
    NotifierProvider<DashboardController, DashboardState>(
  DashboardController.new,
);

/// Callback for dashboard shell to switch tabs. Set by [DashboardShell], used by quick actions.
class DashboardShellNavigateNotifier
    extends Notifier<void Function(int index)?> {
  @override
  void Function(int index)? build() => null;

  void setNavigate(void Function(int index)? cb) => state = cb;
}

final dashboardShellNavigateProvider =
    NotifierProvider<DashboardShellNavigateNotifier, void Function(int index)?>(
  DashboardShellNavigateNotifier.new,
);

