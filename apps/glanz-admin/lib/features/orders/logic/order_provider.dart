import 'package:flutter/material.dart';
import '../data/models/order_model.dart';
import '../data/repositories/order_repository.dart';

class OrderProvider with ChangeNotifier {
  final OrderRepository _repository;

  List<Order> _orders = [];
  bool _isLoading = false;
  String? _error;
  int _page = 1;
  int _total = 0;
  final int _limit = 20;

  // Filters
  String _status = 'all';
  String _search = '';
  DateTime? _startDate;
  DateTime? _endDate;

  OrderProvider(this._repository);

  List<Order> get orders => _orders;
  bool get isLoading => _isLoading;
  String? get error => _error;
  int get page => _page;
  int get total => _total;
  String get status => _status;
  String get search => _search;
  DateTime? get startDate => _startDate;
  DateTime? get endDate => _endDate;

  Map<String, int> _statusCounts = {};

  Map<String, int> get statusCounts => _statusCounts;

  bool get hasNextPage => (_page * _limit) < _total;

  Future<void> fetchOrders({bool refresh = false}) async {
    if (refresh) {
      _page = 1;
      // Offline-first: load what we have immediately
      final localOrders = (await _repository.fetchOrders(page: 1))['orders'] as List<Order>;
      if (localOrders.isNotEmpty) {
        _orders = localOrders;
        _total = localOrders.length;
        notifyListeners();
      }
      // Also refresh counts when refreshing list
      _fetchCounts();
    } else if (!hasNextPage && _orders.isNotEmpty) {
      return;
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _repository.fetchOrders(
        page: _page,
        limit: _limit,
        status: _status,
        search: _search,
        startDate: _startDate,
        endDate: _endDate,
      );

      final newOrders = result['orders'] as List<Order>;
      _total = result['total'] as int;

      if (refresh) {
        _orders = newOrders;
      } else {
        // Prevent duplicates from sync
        final existingIds = _orders.map((o) => o.id).toSet();
        _orders.addAll(newOrders.where((o) => !existingIds.contains(o.id)));
      }

      _page++;
    } catch (e) {
      if (_orders.isEmpty) {
        _error = e.toString();
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> _fetchCounts() async {
    try {
      _statusCounts = await _repository.fetchOrderCounts();
      notifyListeners();
    } catch (e) {
      print('Error fetching counts: $e');
    }
  }

  void setFilterStatus(String status) {
    _status = status;
    fetchOrders(refresh: true);
  }

  void setSearch(String query) {
    _search = query;
    // Debounce ideally, but for now simple set
    fetchOrders(refresh: true);
  }

  void setDateRange(DateTime? start, DateTime? end) {
    _startDate = start;
    _endDate = end;
    fetchOrders(refresh: true);
  }

  Future<Order?> fetchOrderDetails(String id) async {
    try {
      return await _repository.fetchOrderDetails(id);
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }
}
