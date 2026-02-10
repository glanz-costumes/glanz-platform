import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/data/vendor_auth_repository.dart';
import '../data/analytics_repository.dart';
import '../models/analytics_models.dart';

class AnalyticsState {
  const AnalyticsState({
    this.data,
    this.isLoading = false,
    this.errorMessage,
    this.period = 'month',
  });

  final AnalyticsDataModel? data;
  final bool isLoading;
  final String? errorMessage;
  final String period;

  AnalyticsState copyWith({
    AnalyticsDataModel? data,
    bool? isLoading,
    String? errorMessage,
    String? period,
    bool clearError = false,
  }) {
    return AnalyticsState(
      data: data ?? this.data,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      period: period ?? this.period,
    );
  }
}

final analyticsRepositoryProvider = Provider<AnalyticsRepository>((ref) {
  final supabase = Supabase.instance.client;
  final authRepo = VendorAuthRepository(supabase);
  return AnalyticsRepository(authRepo);
});

class AnalyticsController extends Notifier<AnalyticsState> {
  @override
  AnalyticsState build() => const AnalyticsState();

  AnalyticsRepository get _repo => ref.read(analyticsRepositoryProvider);

  Future<void> load({String? period}) async {
    state = state.copyWith(
      isLoading: true,
      clearError: true,
      period: period ?? state.period,
    );

    try {
      final data = await _repo.fetchAnalytics(period: state.period);
      state = state.copyWith(
        data: data,
        isLoading: false,
        clearError: true,
      );
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load analytics. Please try again.',
      );
    }
  }
}

final analyticsControllerProvider =
    NotifierProvider<AnalyticsController, AnalyticsState>(
  AnalyticsController.new,
);

