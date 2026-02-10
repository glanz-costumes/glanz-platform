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

  Future<void> loadDashboard() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final (user, vendorId) = await _repo.getCurrentVendorAndId();

      if (vendorId == null) {
        state = state.copyWith(
          user: user,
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
          errorMessage: user == null
              ? 'You are not logged in.'
              : 'Vendor not found. Please contact support.',
        );
        return;
      }

      final (stats, recentOrders) = await _repo.fetchDashboard(vendorId);

      state = state.copyWith(
        user: user,
        vendorId: vendorId,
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

