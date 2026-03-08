
import 'package:flutter/material.dart';
import 'package:glanz_admin/features/dashboard/data/models/dashboard_stats_model.dart';
import 'package:glanz_admin/features/dashboard/data/models/order_summary_model.dart';
import 'package:glanz_admin/features/dashboard/data/repositories/dashboard_repository.dart';

enum DashboardFilter {
  allTime,
  today,
  thisWeek,
  thisMonth,
  custom,
}

/// State management for dashboard: stats, recent orders, and date filters.
class DashboardProvider extends ChangeNotifier {
  final DashboardRepository _repository;

  DashboardProvider(this._repository);

  DashboardStats _stats = DashboardStats.empty;
  List<OrderSummary> _recentOrders = [];
  bool _isLoading = false;
  String? _error;

  // Filter state
  DashboardFilter _selectedFilter = DashboardFilter.allTime;
  DateTimeRange? _customDateRange;

  // Getters
  DashboardStats get stats => _stats;
  List<OrderSummary> get recentOrders => _recentOrders;
  bool get isLoading => _isLoading;
  String? get error => _error;
  DashboardFilter get selectedFilter => _selectedFilter;
  DateTimeRange? get customDateRange => _customDateRange;

  /// Update the date filter and reload data.
  void setFilter(DashboardFilter filter) {
    if (_selectedFilter == filter) return;
    _selectedFilter = filter;
    loadDashboard(); // Auto-reload on filter change
  }

  /// Set custom date range (only applies if filter is custom coverage).
  /// Automatically sets filter to [DashboardFilter.custom] and reloads.
  void setCustomDateRange(DateTime start, DateTime end) {
    _customDateRange = DateTimeRange(start: start, end: end);
    _selectedFilter = DashboardFilter.custom;
    loadDashboard();
  }

  /// Load dashboard data with current filters applied.
  Future<void> loadDashboard({String? vendorId}) async {
    final (start, end) = _getDateRange();

    // Offline-first: local data might be returned immediately by Repo if we desired, 
    // but here we wait for the Repo's fetch which now handles fallback.
    // However, to be truly instant, we could call the repo twice or separate cache/remote.
    // Since Repo.fetchStats already has cache fallback, we just call it.
    
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final results = await Future.wait([
        _repository.fetchStats(vendorId: vendorId, startDate: start, endDate: end),
        _repository.fetchRecentOrders(vendorId: vendorId, startDate: start, endDate: end),
      ]);

      _stats = results[0] as DashboardStats;
      _recentOrders = results[1] as List<OrderSummary>;
    } catch (e) {
      if (_stats == DashboardStats.empty) {
        _error = e.toString().replaceFirst(RegExp(r'^Exception:?\s*'), '');
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Helper to calculate start/end dates based on selected filter.
  (DateTime? start, DateTime? end) _getDateRange() {
    final now = DateTime.now();
    switch (_selectedFilter) {
      case DashboardFilter.allTime:
        return (null, null);

      case DashboardFilter.today:
        final start = DateTime(now.year, now.month, now.day);
        final end = DateTime(now.year, now.month, now.day, 23, 59, 59);
        return (start, end);

      case DashboardFilter.thisWeek:
        // Week starts Monday (or Sunday depending on region, usually Monday for business)
        // Let's assume Monday start for consistency.
        final weekday = now.weekday; // 1 = Monday, 7 = Sunday
        final start = now.subtract(Duration(days: weekday - 1));
        final startOfDay = DateTime(start.year, start.month, start.day);
        final endOfDay = DateTime(now.year, now.month, now.day, 23, 59, 59);
        return (startOfDay, endOfDay);

      case DashboardFilter.thisMonth:
        final start = DateTime(now.year, now.month, 1);
        final end = DateTime(now.year, now.month + 1, 0, 23, 59, 59); // Last day of month
        return (start, end);

      case DashboardFilter.custom:
        if (_customDateRange != null) {
          // Normalize to start of day and end of day
          final s = _customDateRange!.start;
          final e = _customDateRange!.end;
          final start = DateTime(s.year, s.month, s.day);
          final end = DateTime(e.year, e.month, e.day, 23, 59, 59);
          return (start, end);
        }
        return (null, null); // Fallback if no range set
    }
  }
}
