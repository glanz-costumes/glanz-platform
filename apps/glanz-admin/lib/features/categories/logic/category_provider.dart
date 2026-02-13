import 'dart:io';
import 'package:flutter/material.dart';
import '../data/models/category_model.dart';
import '../../products/data/repositories/product_repository.dart';

class CategoryProvider with ChangeNotifier {
  final ProductRepository _repository;

  List<Category> _categories = [];
  List<Category> _rootCategories = [];
  bool _isLoading = false;
  String? _error;

  CategoryProvider(this._repository);

  List<Category> get categories => _categories;
  List<Category> get rootCategories => _rootCategories;
  bool get isLoading => _isLoading;
  String? get error => _error;

  Future<void> fetchCategories() async {
    final localCats = await _repository.fetchCategories();
    if (localCats.isNotEmpty) {
       _categories = localCats;
       _buildHierarchy(localCats);
       notifyListeners();
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final allCats = await _repository.fetchCategories();
      final counts = await _repository.fetchProductCounts();

      for (var cat in allCats) {
        cat.productCount = counts[cat.id] ?? 0;
      }

      _categories = allCats;
      _buildHierarchy(allCats);
    } catch (e) {
      if (_categories.isEmpty) {
        _error = e.toString();
      }
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void _buildHierarchy(List<Category> allCats) {
    final categoryMap = <String, Category>{};
    for (var cat in allCats) {
      cat.children = [];
      categoryMap[cat.id] = cat;
    }

    final roots = <Category>[];
    for (var cat in allCats) {
      if (cat.parentId != null && categoryMap.containsKey(cat.parentId)) {
        categoryMap[cat.parentId]!.children.add(cat);
      } else {
        roots.add(cat);
      }
    }
    _rootCategories = roots;
  }

  Future<String?> uploadImage(File file) async {
    try {
      return await _repository.uploadImage(file, 'categories');
    } catch (e) {
      rethrow;
    }
  }

  Future<void> createCategory(String name, String? description, String? imageUrl, String? parentId) async {
    try {
      final slug = name.toLowerCase().replaceAll(RegExp(r'\s+'), '-');
      
      await _repository.createCategory({
        'name': name,
        'slug': slug,
        'description': description,
        'image_url': imageUrl,
        'parent_id': parentId,
        'is_active': true,
      });
      await fetchCategories();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> updateCategory(String id, String name, String? description, String? imageUrl, String? parentId) async {
    try {
      await _repository.updateCategory(id, {
        'name': name,
        'description': description,
        'image_url': imageUrl,
        'parent_id': parentId,
      });
      await fetchCategories();
    } catch (e) {
      rethrow;
    }
  }

  Future<void> deleteCategory(String id) async {
    try {
      await _repository.deleteCategory(id);
      await fetchCategories();
    } catch (e) {
      rethrow;
    }
  }
}
