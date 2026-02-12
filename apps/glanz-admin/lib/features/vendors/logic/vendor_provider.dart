import 'package:flutter/material.dart';
import '../data/models/vendor_model.dart';
import '../data/repositories/vendor_repository.dart';

class VendorProvider with ChangeNotifier {
  final VendorRepository _repository;

  List<Vendor> _vendors = [];
  bool _isLoading = false;
  String? _error;
  int _page = 1;
  int _total = 0;
  final int _limit = 10;

  String _search = '';
  String _status = 'all';

  Vendor? _selectedVendor;
  bool _isDetailLoading = false;

  VendorProvider(this._repository);

  List<Vendor> get vendors => _vendors;
  bool get isLoading => _isLoading;
  String? get error => _error;
  bool get hasNextPage => (_page * _limit) < _total;
  int get total => _total;

  Vendor? get selectedVendor => _selectedVendor;
  bool get isDetailLoading => _isDetailLoading;

  Future<void> fetchVendors({bool refresh = false}) async {
    if (refresh) {
      _page = 1;
      // Offline-first: load what we have immediately
      final localVendors = (await _repository.fetchVendors(page: 1))['vendors'] as List<Vendor>;
      if (localVendors.isNotEmpty) {
        _vendors = localVendors;
        _total = localVendors.length;
        notifyListeners();
      }
    } else if (!hasNextPage && _vendors.isNotEmpty) {
      return;
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _repository.fetchVendors(
        page: _page,
        limit: _limit,
        search: _search,
        status: _status,
      );

      final newVendors = result['vendors'] as List<Vendor>;
      _total = result['total'] as int;

      if (refresh) {
        _vendors = newVendors;
      } else {
        // Prevent duplicates from sync
        final existingIds = _vendors.map((v) => v.id).toSet();
        _vendors.addAll(newVendors.where((v) => !existingIds.contains(v.id)));
      }

      _page++;
    } catch (e) {
      if (_vendors.isEmpty) {
        _error = e.toString();
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> fetchVendorDetails(String id) async {
    _isDetailLoading = true;
    notifyListeners();

    try {
      _selectedVendor = await _repository.fetchVendorDetails(id);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isDetailLoading = false;
      notifyListeners();
    }
  }

  Future<void> updateVendorStatus(String id, String status, String adminId) async {
    try {
      await _repository.updateVendorStatus(id, status, adminId);
      
      // Update local state if needed
      if (_selectedVendor?.id == id) {
        _selectedVendor = await _repository.fetchVendorDetails(id);
      }
      
      // Update in list
      final index = _vendors.indexWhere((v) => v.id == id);
      if (index != -1) {
        _vendors[index] = await _repository.fetchVendorDetails(id);
      }
      
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      rethrow;
    }
  }

  void setSearch(String query) {
    _search = query;
    fetchVendors(refresh: true);
  }

  void setStatusFilter(String status) {
    _status = status;
    fetchVendors(refresh: true);
  }
}
