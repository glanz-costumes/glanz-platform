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
      final cached = await _repository.fetchProducts(page: 1); 
      // This will return cache if remote fails, but we want to SHOW cache while fetching
      // Actually, since fetchProducts in repo returns remote OR cache on error
      // Let's modify Repo to separate them or use a safer approach in Provider
      
      final localProducts = (await _repository.fetchProducts(page: 1))['products'] as List<Product>;
      if (localProducts.isNotEmpty) {
        _products = localProducts;
        _total = localProducts.length;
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
