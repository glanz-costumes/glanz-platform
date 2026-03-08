import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../home/models/home_models.dart';
import '../data/products_repository.dart';

final categoryBySlugProvider = FutureProvider.family<CategorySummary?, String>((
  ref,
  slug,
) async {
  final repository = ref.watch(productsRepositoryProvider);
  return repository.getCategoryBySlug(slug);
});

final subcategoriesProvider =
    FutureProvider.family<List<CategorySummary>, String>((ref, parentId) async {
      final repository = ref.watch(productsRepositoryProvider);
      return repository.getSubcategories(parentId);
    });
