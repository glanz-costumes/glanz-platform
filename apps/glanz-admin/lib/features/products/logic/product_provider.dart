import 'package:flutter/material.dart';
import '../data/models/product_model.dart';
import '../data/repositories/product_repository.dart';

class ProductProvider with ChangeNotifier {
  final ProductRepository _repository;

  List<Product> _products = [];
  bool _isLoading = false;
  String? _error;
  int _page = 1;
  int _total = 0;
  final int _limit = 20;

  String _search = '';
  String? _categoryId;

  Product? _selectedProduct;
  List<Product> _vendorProducts = [];
  bool _isDetailLoading = false;
  bool _isVendorProductsLoading = false;

  ProductProvider(this._repository);

  List<Product> get products => _products;
  Product? get selectedProduct => _selectedProduct;
  List<Product> get vendorProducts => _vendorProducts;
  bool get isLoading => _isLoading;
  bool get isDetailLoading => _isDetailLoading;
  bool get isVendorProductsLoading => _isVendorProductsLoading;
  String? get error => _error;
  int get total => _total;
  bool get hasNextPage => _products.length < _total;

  Future<void> fetchProducts({bool refresh = false}) async {
    if (refresh) {
      _page = 1;
      // Load from cache first for immediate display
      final cachedResult = await _repository.fetchProducts(page: 1);
      final List<Product> localProducts = cachedResult['products'] as List<Product>;
      
      if (localProducts.isNotEmpty) {
        if (_categoryId != null && _categoryId != 'all') {
          // Filter cache locally if a category is selected for immediate display
          _products = localProducts.where((p) => p.categoryId == _categoryId).toList();
        } else {
          _products = localProducts;
        }
        _total = _products.length;
        notifyListeners();
      }
    } else if (!hasNextPage && _products.isNotEmpty) {
      return;
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _repository.fetchProducts(
        page: _page,
        limit: _limit,
        search: _search,
        categoryId: _categoryId,
      );

      final newProducts = result['products'] as List<Product>;
      _total = result['total'] as int;

      if (refresh) {
        _products = newProducts;
      } else {
        // Avoid duplicates if sync already added them
        final existingIds = _products.map((p) => p.id).toSet();
        _products.addAll(newProducts.where((p) => !existingIds.contains(p.id)));
      }

      _page++;
    } catch (e) {
      if (_products.isEmpty) {
        _error = e.toString();
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void setSearch(String query) {
    _search = query;
    fetchProducts(refresh: true);
  }

  void setCategoryFilter(String? categoryId) {
    _categoryId = categoryId;
    fetchProducts(refresh: true);
  }

  void clearFilters() {
    _search = '';
    _categoryId = null;
    fetchProducts(refresh: true);
  }

  Future<void> fetchProductDetails(String id) async {
    _isDetailLoading = true;
    _error = null;
    notifyListeners();

    try {
      _selectedProduct = await _repository.fetchProductById(id);
    } catch (e) {
      _error = e.toString();
    } finally {
      _isDetailLoading = false;
      notifyListeners();
    }
  }

  Future<void> fetchVendorProducts(String vendorId) async {
    _isVendorProductsLoading = true;
    notifyListeners();

    try {
      _vendorProducts = await _repository.fetchProductsByVendor(vendorId);
    } catch (e) {
      // Silently fail or handle error for nested list
      debugPrint('Error fetching vendor products: $e');
    } finally {
      _isVendorProductsLoading = false;
      notifyListeners();
    }
  }
}
