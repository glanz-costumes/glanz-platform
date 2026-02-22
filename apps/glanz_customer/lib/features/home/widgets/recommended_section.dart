import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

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
    final client = Supabase.instance.client;
    final response = await client
        .from('products')
        .select(
          'id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, rating_average, rating_count, categories!inner(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, stock_quantity, is_available, price, compare_at_price, color_id, color, size, style, material, image_url)',
        )
        .eq('is_active', true)
        .eq('is_deleted', false)
        .inFilter('categories.slug', categorySlugs.toList())
        .order('rating_average', ascending: false)
        .limit(12);

    final data = response as List<dynamic>? ?? [];
    final products = data
        .whereType<Map<String, dynamic>>()
        .map(ProductWithVariants.fromJson)
        .where((p) => !viewedIds.contains(p.id))
        .take(8)
        .toList();

    return products;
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
