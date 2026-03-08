import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../products/data/products_repository.dart';
import '../../products/data/recently_viewed_service.dart';
import '../../products/widgets/product_grid_section.dart';
import '../models/home_models.dart';

/// Provider that fetches the user's recently viewed products from local storage.
final recentlyViewedHomeProvider = FutureProvider<List<ProductWithVariants>>((
  ref,
) async {
  final products = await RecentlyViewedService.getRecentlyViewed();
  return products;
});

/// Provider that fetches recommended products based on recently viewed categories.
final recommendedProductsProvider = FutureProvider<List<ProductWithVariants>>((
  ref,
) async {
  final recentlyViewed = await RecentlyViewedService.getRecentlyViewed();
  if (recentlyViewed.isEmpty) return [];

  // Collect unique category slugs from recently viewed products
  final categorySlugs = <String>{};
  for (final product in recentlyViewed) {
    if (product.category?.slug != null) {
      categorySlugs.add(product.category!.slug);
    }
  }
  if (categorySlugs.isEmpty) return [];

  // Get the IDs of recently viewed products to exclude them
  final viewedIds = recentlyViewed.map((p) => p.id).toSet();

  try {
    final productsRepo = ref.read(productsRepositoryProvider);

    // Combine results from different categories or just pick the first few categories
    // Our API /api/products currently supports ONE category slug.
    // So we'll fetch for the most frequent category or just the first for now.
    final slug = categorySlugs.first;
    final products = await productsRepo.getProducts(
      categorySlug: slug,
      limit: 12,
    );

    return products.where((p) => !viewedIds.contains(p.id)).take(8).toList();
  } catch (_) {
    return [];
  }
});

/// "Picked For You" section on the home screen.
class RecommendedSection extends ConsumerWidget {
  const RecommendedSection({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final recommendedAsync = ref.watch(recommendedProductsProvider);

    return recommendedAsync.when(
      loading: () => const SizedBox.shrink(),
      error: (_, _) => const SizedBox.shrink(),
      data: (products) {
        if (products.isEmpty) return const SizedBox.shrink();
        return ProductGridSection(products: products);
      },
    );
  }
}
