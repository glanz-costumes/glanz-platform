import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import '../../../core/services/dio_client.dart';
import '../../home/models/home_models.dart';
import '../data/category_repository.dart';

final categoryRepositoryProvider = Provider<CategoryRepository>((ref) {
  final dio = ref.watch(dioClientProvider);
  return CategoryRepository(dio);
});

class CategoryController extends AsyncNotifier<List<CategorySummary>> {
  @override
  Future<List<CategorySummary>> build() async {
    // 1. Load from cache
    _loadFromCache();

    // 2. Fetch fresh data
    return _fetchFreshData();
  }

  Future<void> _loadFromCache() async {
    try {
      final box = await Hive.openBox('category_cache');
      final cachedJson = box.get('items');
      if (cachedJson != null) {
        final List<dynamic> list = jsonDecode(cachedJson) as List<dynamic>;
        final items = list
            .map((e) => CategorySummary.fromJson(e as Map<String, dynamic>))
            .toList();
        state = AsyncData(items);
      }
    } catch (_) {}
  }

  Future<List<CategorySummary>> _fetchFreshData() async {
    try {
      final repo = ref.read(categoryRepositoryProvider);
      final items = await repo.getCategories(rootOnly: false);

      // Save to cache
      _saveToCache(items);

      return items;
    } catch (e, st) {
      if (state.hasValue) return state.value!;
      AsyncError(e, st);
      rethrow;
    }
  }

  Future<void> _saveToCache(List<CategorySummary> items) async {
    try {
      final box = await Hive.openBox('category_cache');
      final json = jsonEncode(items.map((e) => e.toJson()).toList());
      await box.put('items', json);
    } catch (_) {}
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_fetchFreshData);
  }
}

final categoriesProvider =
    AsyncNotifierProvider<CategoryController, List<CategorySummary>>(
      CategoryController.new,
    );
