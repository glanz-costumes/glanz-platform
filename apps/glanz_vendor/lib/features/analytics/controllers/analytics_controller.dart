import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/utils/network_errors.dart';
import '../../auth/controllers/vendor_auth_controller.dart';
import '../data/analytics_repository.dart';
import '../models/analytics_models.dart';

class AnalyticsState {
  const AnalyticsState({
    this.data,
    this.customerInsights,
    this.isLoading = false,
    this.customerInsightsLoading = false,
    this.errorMessage,
    this.period = 'month',
  });

  final AnalyticsDataModel? data;
  final CustomerInsightsModel? customerInsights;
  final bool isLoading;
  final bool customerInsightsLoading;
  final String? errorMessage;
  final String period;

  AnalyticsState copyWith({
    AnalyticsDataModel? data,
    CustomerInsightsModel? customerInsights,
    bool? isLoading,
    bool? customerInsightsLoading,
    String? errorMessage,
    String? period,
    bool clearError = false,
  }) {
    return AnalyticsState(
      data: data ?? this.data,
      customerInsights: customerInsights ?? this.customerInsights,
      isLoading: isLoading ?? this.isLoading,
      customerInsightsLoading: customerInsightsLoading ?? this.customerInsightsLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      period: period ?? this.period,
    );
  }
}

final analyticsRepositoryProvider = Provider<AnalyticsRepository?>((ref) {
  final authState = ref.watch(vendorAuthControllerProvider);
  final vendorId = authState.membership?.vendorId;
  if (vendorId == null) return null;
  return AnalyticsRepository(Supabase.instance.client, vendorId);
});

class AnalyticsController extends Notifier<AnalyticsState> {
  @override
  AnalyticsState build() {
    ref.keepAlive();
    return const AnalyticsState();
  }

  AnalyticsRepository? get _repo => ref.read(analyticsRepositoryProvider);

  Future<void> load({String? period}) async {
    final repo = _repo;
    if (repo == null) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Not authenticated. Please sign in.',
      );
      return;
    }

    state = state.copyWith(
      isLoading: true,
      clearError: true,
      period: period ?? state.period,
    );

    try {
      final data = await repo.fetchAnalytics(period: state.period);
      state = state.copyWith(
        data: data,
        isLoading: false,
        clearError: true,
      );
    } catch (e, stackTrace) {
      debugPrint('[Analytics] Error: $e');
      debugPrint('[Analytics] StackTrace: $stackTrace');
      state = state.copyWith(
        isLoading: false,
        errorMessage: userFriendlyNetworkMessage(e),
      );
    }
  }

  Future<void> loadCustomerInsights() async {
    final repo = _repo;
    if (repo == null) return;

    state = state.copyWith(customerInsightsLoading: true);

    try {
      final insights = await repo.fetchCustomerInsights();
      state = state.copyWith(
        customerInsights: insights,
        customerInsightsLoading: false,
      );
    } catch (e) {
      debugPrint('[Analytics] Customer insights error: $e');
      state = state.copyWith(customerInsightsLoading: false);
    }
  }
}

final analyticsControllerProvider =
    NotifierProvider<AnalyticsController, AnalyticsState>(
  AnalyticsController.new,
);

/// Current analytics tab index: 0 = Overview, 1 = Customer Insight.
/// Used by dashboard shell to show tab-specific app bar title.
class AnalyticsTabIndexNotifier extends Notifier<int> {
  @override
  int build() => 0;

  void setTab(int index) {
    state = index;
  }
}

final analyticsTabIndexProvider =
    NotifierProvider<AnalyticsTabIndexNotifier, int>(
  AnalyticsTabIndexNotifier.new,
);
