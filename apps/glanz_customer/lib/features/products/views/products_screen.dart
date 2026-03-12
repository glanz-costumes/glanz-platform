import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../categories/controllers/category_controller.dart';
import '../../home/models/home_models.dart';
import '../controllers/products_controller.dart';
import '../data/products_repository.dart';
import '../widgets/product_card.dart';
import 'category_shimmer.dart';

// Combined data class for parallel fetching
class CategoryPageData {
  final CategorySummary? category;
  final List<CategorySummary> subcategories;
  final List<ListingItem> products;
  final bool isFallback; // Added to indicate if products are recommendations

  CategoryPageData({
    this.category,
    this.subcategories = const [],
    this.products = const [],
    this.isFallback = false,
  });

  CategoryPageData copyWith({
    CategorySummary? category,
    List<CategorySummary>? subcategories,
    List<ListingItem>? products,
    bool? isFallback,
  }) {
    return CategoryPageData(
      category: category ?? this.category,
      subcategories: subcategories ?? this.subcategories,
      products: products ?? this.products,
      isFallback: isFallback ?? this.isFallback,
    );
  }
}

// 1. Provider to fetch JUST the category summary by slug (dynamic banner/title)
final categoryBySlugProvider = FutureProvider.autoDispose
    .family<CategorySummary?, String>((ref, slug) async {
      final repository = ref.watch(productsRepositoryProvider);
      print('DEBUG: categoryBySlugProvider - fetching slug: $slug');
      final category = await repository.getCategoryBySlug(slug);
      print(
        'DEBUG: categoryBySlugProvider - result for $slug: ${category?.name}',
      );
      return category;
    });

// 2. Provider to fetch subcategories for a parent category
final subcategoriesProvider = FutureProvider.autoDispose
    .family<List<CategorySummary>, String>((ref, parentId) async {
      final repository = ref.watch(productsRepositoryProvider);
      return repository.getSubcategories(parentId);
    });

// 3. Keep existing for products listing logic
final categoryPageDataProvider = FutureProvider.autoDispose
    .family<CategoryPageData, ProductFilter>((ref, filter) async {
      ref.keepAlive();
      final repository = ref.watch(productsRepositoryProvider);
      final categorySlug = filter.categorySlug;
      final subCategorySlug = filter.subCategorySlug;

      print(
        'DEBUG: categoryPageDataProvider - category: $categorySlug, subCategory: $subCategorySlug',
      );

      List<String>? categorySlugs;
      if (subCategorySlug != null) {
        categorySlugs = [subCategorySlug];
      } else if (categorySlug != null) {
        // Fetch category to get subcategories (similar to web/category/[slug]/page.tsx)
        final category = await repository.getCategoryBySlug(categorySlug);
        if (category != null) {
          final subcats = await repository.getSubcategories(category.id);
          categorySlugs = [categorySlug, ...subcats.map((s) => s.slug)];
        } else {
          categorySlugs = [categorySlug];
        }
      }

      final productsRaw = await repository.getProducts(
        searchQuery: filter.searchQuery,
        categorySlugs: categorySlugs,
        categorySlug: categorySlugs == null ? categorySlug : null,
        genders: filter.selectedGenders,
        ageGroups: filter.selectedAgeGroups,
        minPrice: filter.minPrice,
        maxPrice: filter.maxPrice,
        sortOrder: filter.sortOrder,
      );

      List<ListingItem> products = [];
      bool isFallback = false;

      for (final p in productsRaw) {
        if (p.listingMode == 'split_by_color' && p.productColors.isNotEmpty) {
          for (final color in p.productColors) {
            products.add(ListingItem(product: p, color: color));
          }
        } else {
          products.add(ListingItem(product: p));
        }
      }

      if (products.isEmpty && categorySlug != null) {
        final featured = await repository.getFeaturedProducts();
        products = featured.map((p) => ListingItem(product: p)).toList();
        isFallback = true;
      }

      return CategoryPageData(
        category: null, // We fetch this separately now
        subcategories: [], // We fetch this separately now
        products: products,
        isFallback: isFallback,
      );
    });

class ProductsScreen extends ConsumerWidget {
  const ProductsScreen({super.key});

  static const routeName = '/products';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Sync filter with route parameters if provided
    final state = GoRouterState.of(context);
    final categorySlug = state.uri.queryParameters['category'];
    final gender = state.uri.queryParameters['gender'];
    final ageGroup = state.uri.queryParameters['age_group'];
    final searchQuery = state.uri.queryParameters['search'];

    print(
      'DEBUG: ProductsScreen.build - categorySlug: $categorySlug, gender: $gender, ageGroup: $ageGroup',
    );

    final currentFilter = ref.watch(productFilterProvider);

    // Derive an effective filter that prioritizes URL parameters.
    // This ensures that when navigating between categories, the first frame
    // already uses the correct slug, preventing stale data display.
    final filter = currentFilter.copyWith(
      categorySlug: categorySlug,
      selectedGenders: gender != null
          ? [gender]
          : currentFilter.selectedGenders,
      selectedAgeGroups: ageGroup != null
          ? [ageGroup]
          : currentFilter.selectedAgeGroups,
      searchQuery: searchQuery ?? currentFilter.searchQuery,
    );

    // Watch category details by slug directly (instant banner/title sync)
    final categoryAsync = ref.watch(categoryBySlugProvider(categorySlug ?? ''));

    // Watch data with the effective filter
    final pageDataAsync = ref.watch(categoryPageDataProvider(filter));

    // Post-frame callback to sync the Notifier state for subsequent interactions (like filtering)
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!context.mounted) return;

      final notifier = ref.read(productFilterProvider.notifier);
      bool changed = false;
      ProductFilter newFilter = currentFilter;

      if (categorySlug != null && currentFilter.categorySlug != categorySlug) {
        newFilter = newFilter.copyWith(
          categorySlug: categorySlug,
          subCategorySlug:
              null, // Reset subcategory when parent category changes
        );
        changed = true;
      }
      if (gender != null &&
          (currentFilter.selectedGenders.length != 1 ||
              currentFilter.selectedGenders.first != gender)) {
        newFilter = newFilter.copyWith(selectedGenders: [gender]);
        changed = true;
      }
      if (ageGroup != null &&
          (currentFilter.selectedAgeGroups.length != 1 ||
              currentFilter.selectedAgeGroups.first != ageGroup)) {
        newFilter = newFilter.copyWith(selectedAgeGroups: [ageGroup]);
        changed = true;
      }

      if (changed) {
        notifier.setFilter(newFilter);
      }
    });

    return Scaffold(
      appBar:
          (filter.categorySlug == null &&
              filter.selectedGenders.isEmpty &&
              filter.selectedAgeGroups.isEmpty)
          ? AppBar(
              title: const Text('Products'),
              actions: [
                IconButton(
                  icon: const Icon(Icons.filter_list),
                  onPressed: () => _showFilterSheet(context, ref, filter),
                ),
                const SizedBox(width: 8),
              ],
            )
          : null,
      body:
          (categorySlug != null ||
              filter.selectedGenders.isNotEmpty ||
              filter.selectedAgeGroups.isNotEmpty)
          ? (categorySlug != null
                ? categoryAsync.when(
                    loading: () => const CategoryShimmer(),
                    error: (err, st) => Center(child: Text('Error: $err')),
                    data: (category) {
                      if (category == null) {
                        return const Center(child: Text('Category not found'));
                      }
                      // Watch subcategories once we have category ID
                      final subcategoriesAsync = ref.watch(
                        subcategoriesProvider(category.id),
                      );

                      return pageDataAsync.when(
                        loading: () => const CategoryShimmer(),
                        error: (err, st) => Center(child: Text('Error: $err')),
                        data: (data) {
                          return _buildCategoryBody(
                            context,
                            ref,
                            data.copyWith(
                              category: category,
                              subcategories: subcategoriesAsync.value ?? [],
                            ),
                            filter,
                          );
                        },
                      );
                    },
                  )
                : pageDataAsync.when(
                    loading: () => const CategoryShimmer(),
                    error: (err, st) => Center(child: Text('Error: $err')),
                    data: (data) {
                      // Create a dummy CategorySummary for types like Men, Women, Kids
                      String title = 'Our Collection';
                      if (filter.selectedGenders.contains('male')) {
                        title = 'Men\'s Collection';
                      } else if (filter.selectedGenders.contains('female')) {
                        title = 'Women\'s Collection';
                      } else if (filter.selectedGenders.contains('child') ||
                          filter.selectedAgeGroups.contains('child')) {
                        title = 'Kids\' Collection';
                      }

                      final dummyCategory = CategorySummary(
                        id: 'dummy',
                        name: title,
                        slug: 'dummy',
                        description:
                            'Explore our curated collection of high-quality products.',
                      );

                      return _buildCategoryBody(
                        context,
                        ref,
                        data.copyWith(category: dummyCategory),
                        filter,
                      );
                    },
                  ))
          : pageDataAsync.when(
              loading: () => const CategoryShimmer(),
              error: (err, st) => Center(child: Text('Error: $err')),
              data: (data) => _buildDefaultBody(data.products, ref),
            ),
    );
  }

  Widget _buildDefaultBody(List<ListingItem> products, WidgetRef ref) {
    final filter = ref.watch(productFilterProvider);
    return Column(
      children: [
        _buildSearchBar(ref),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
          child: Row(
            children: [
              Text(
                '${products.length} Products',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF374151),
                ),
              ),
              const Spacer(),
              _buildFilterButton(ref.context, ref, filter),
              const SizedBox(width: 8),
              _buildSortSelector(ref, filter),
            ],
          ),
        ),
        if (filter.hasActiveFilters) _buildActiveFilterChips(ref, filter),
        Expanded(
          child: products.isEmpty
              ? const Center(child: Text('No products found'))
              : _buildProductGrid(products, ref),
        ),
      ],
    );
  }

  Widget _buildCategoryBody(
    BuildContext context,
    WidgetRef ref,
    CategoryPageData data,
    ProductFilter filter,
  ) {
    if (data.category == null) {
      return const Center(child: Text('Category not found'));
    }

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: _buildBannerBackground(context, data.category!),
        ),
        if (data.subcategories.isNotEmpty)
          SliverPersistentHeader(
            pinned: true,
            delegate: _StickySubcategoryHeader(
              child: Container(
                color: Colors.white,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _SubcategoryChips(
                      subcategories: data.subcategories,
                      currentSlug: filter.categorySlug,
                      currentSubSlug: filter.subCategorySlug,
                    ),
                    const Divider(
                      height: 1,
                      thickness: 1,
                      color: Color(0xFFF3F4F6),
                    ),
                  ],
                ),
              ),
            ),
          ),
        SliverToBoxAdapter(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (filter.hasActiveFilters) _buildActiveFilterChips(ref, filter),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
                child: Row(
                  children: [
                    if (data.isFallback)
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Recommended for you',
                              style: GoogleFonts.playfairDisplay(
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                                color: Colors.black,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'No products found in this category yet.',
                              style: TextStyle(
                                fontSize: 13,
                                color: Colors.grey.shade500,
                              ),
                            ),
                          ],
                        ),
                      )
                    else ...[
                      Text(
                        '${data.products.length} Products',
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF374151), // gray-700
                        ),
                      ),
                      const Spacer(),
                      _buildFilterButton(context, ref, filter),
                      const SizedBox(width: 8),
                      _buildSortSelector(ref, filter),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
        if (data.products.isEmpty)
          SliverFillRemaining(child: _buildEmptyState(context, ref))
        else
          _buildSliverProductGrid(data.products, ref),
      ],
    );
  }

  Widget _buildBannerBackground(
    BuildContext context,
    CategorySummary category,
  ) {
    print(
      'DEBUG: _buildBannerBackground - category: ${category.name}, banner: ${category.bannerUrl}',
    );
    final bannerUrl = category.bannerUrl ?? category.imageUrl;
    return Stack(
      children: [
        if (bannerUrl != null)
          AspectRatio(
            aspectRatio: 16 / 9,
            child: CachedNetworkImage(imageUrl: bannerUrl, fit: BoxFit.cover),
          )
        else
          AspectRatio(
            aspectRatio: 16 / 9,
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [const Color(0xFFE5E7EB), const Color(0xFFF3F4F6)],
                ),
              ),
            ),
          ),
        Positioned.fill(
          child: Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.bottomCenter,
                end: Alignment.topCenter,
                stops: const [0.0, 0.4, 1.0],
                colors: [
                  Colors.black.withValues(alpha: 0.6),
                  Colors.black.withValues(alpha: 0.2),
                  Colors.transparent,
                ],
              ),
            ),
          ),
        ),
        Positioned(
          left: 16,
          right: 16,
          bottom: 24,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'CATEGORY',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.8),
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 2.5,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                category.name,
                style: GoogleFonts.playfairDisplay(
                  color: Colors.white,
                  fontSize: 34,
                  fontWeight: FontWeight.bold,
                  height: 1.1,
                  letterSpacing: -0.5,
                ),
              ),
              if (category.description != null &&
                  category.description!.isNotEmpty) ...[
                const SizedBox(height: 8),
                Text(
                  category.description!,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.8),
                    fontSize: 14,
                    height: 1.5,
                    fontWeight: FontWeight.w400,
                  ),
                ),
              ],
            ],
          ),
        ),
        Positioned(
          top: MediaQuery.of(context).padding.top + 8,
          left: 16,
          child: CircleAvatar(
            backgroundColor: Colors.white.withOpacity(0.2),
            child: IconButton(
              icon: const Icon(Icons.arrow_back, color: Colors.white),
              onPressed: () => context.pop(),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSortSelector(WidgetRef ref, ProductFilter filter) {
    return InkWell(
      onTap: () => _showSortOptions(ref, filter),
      borderRadius: BorderRadius.circular(12),
      child: Container(
        height: 42,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border.all(color: const Color(0xFFE5E7EB)),
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.02),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.sort, size: 16, color: Color(0xFF1F2937)),
            const SizedBox(width: 8),
            Text(
              'SORT BY',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: const Color(0xFF1F2937),
                letterSpacing: 0.8,
              ),
            ),
            const SizedBox(width: 4),
            const Icon(
              Icons.keyboard_arrow_down,
              size: 16,
              color: Color(0xFF6B7280),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterButton(
    BuildContext context,
    WidgetRef ref,
    ProductFilter filter,
  ) {
    // Calculate active filter count (excluding categorySlug which is from URL)
    int activeCount = 0;
    activeCount += filter.selectedGenders.length;
    activeCount += filter.selectedAgeGroups.length;
    activeCount += filter.selectedCategorySlugs.length;
    if (filter.minPrice != null || filter.maxPrice != null) activeCount++;
    if (filter.minRating != null) activeCount++;
    if (!filter.includeOutOfStock) activeCount++;

    return InkWell(
      onTap: () => _showFilterSheet(context, ref, filter),
      borderRadius: BorderRadius.circular(12),
      child: Container(
        height: 42,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border.all(color: const Color(0xFFE5E7EB)),
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.02),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Stack(
          alignment: Alignment.center,
          clipBehavior: Clip.none,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.filter_list_rounded,
                  size: 16,
                  color: Color(0xFF2E338E),
                ),
                const SizedBox(width: 8),
                Text(
                  'FILTER',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF1F2937),
                    letterSpacing: 0.8,
                  ),
                ),
              ],
            ),
            if (activeCount > 0)
              Positioned(
                top: -5,
                right: -10,
                child: Container(
                  padding: const EdgeInsets.all(4),
                  decoration: const BoxDecoration(
                    color: Color(0xFF2E338E),
                    shape: BoxShape.circle,
                  ),
                  constraints: const BoxConstraints(
                    minWidth: 16,
                    minHeight: 16,
                  ),
                  child: Text(
                    activeCount.toString(),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 9,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  void _showSortOptions(WidgetRef ref, ProductFilter filter) {
    showModalBottomSheet(
      context: ref.context,
      backgroundColor: Colors.transparent,
      builder: (context) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                margin: const EdgeInsets.only(top: 10),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey[300],
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'SORT PRODUCTS BY',
                style: GoogleFonts.inter(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.5,
                  color: Colors.grey[500],
                ),
              ),
              const SizedBox(height: 20),
              _sortOption(ref, filter, 'newest', 'Newest Arrivals'),
              _divider(),
              _sortOption(ref, filter, 'price_asc', 'Price: Low to High'),
              _divider(),
              _sortOption(ref, filter, 'price_desc', 'Price: High to Low'),
              _divider(),
              _sortOption(ref, filter, 'popularity', 'Most Popular'),
              const SizedBox(height: 32),
            ],
          ),
        );
      },
    );
  }

  Widget _divider() => Divider(height: 1, thickness: 1, color: Colors.grey[50]);

  Widget _sortOption(
    WidgetRef ref,
    ProductFilter filter,
    String value,
    String label,
  ) {
    final isSelected = filter.sortOrder == value;
    return InkWell(
      onTap: () {
        ref.read(productFilterProvider.notifier).updateSortOrder(value);
        Navigator.pop(ref.context);
      },
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 24),
        child: Row(
          children: [
            Text(
              label,
              style: GoogleFonts.inter(
                fontSize: 14,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                color: isSelected
                    ? const Color(0xFF2E338E)
                    : const Color(0xFF374151),
              ),
            ),
            const Spacer(),
            if (isSelected)
              const Icon(
                Icons.check_circle_rounded,
                color: Color(0xFF2E338E),
                size: 20,
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildSliverProductGrid(List<ListingItem> products, WidgetRef ref) {
    return SliverPadding(
      padding: const EdgeInsets.all(16),
      sliver: SliverGrid(
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          childAspectRatio: 0.55,
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
        ),
        delegate: SliverChildBuilderDelegate((context, index) {
          return ProductCard(item: products[index]);
        }, childCount: products.length),
      ),
    );
  }

  Widget _buildSearchBar(WidgetRef ref) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: TextField(
        decoration: InputDecoration(
          hintText: 'Search products...',
          prefixIcon: const Icon(Icons.search),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
        ),
        onSubmitted: (value) {
          ref.read(productFilterProvider.notifier).updateSearchQuery(value);
        },
      ),
    );
  }

  Widget _buildActiveFilterChips(WidgetRef ref, ProductFilter filter) {
    final notifier = ref.read(productFilterProvider.notifier);
    final chips = <Widget>[];

    for (final gender in filter.selectedGenders) {
      chips.add(
        _removableChip(gender, () {
          notifier.toggleGender(gender);
        }),
      );
    }
    for (final ageGroup in filter.selectedAgeGroups) {
      chips.add(
        _removableChip(ageGroup, () {
          notifier.toggleAgeGroup(ageGroup);
        }),
      );
    }
    if (filter.minPrice != null || filter.maxPrice != null) {
      final label = filter.minPrice != null && filter.maxPrice != null
          ? '₹${filter.minPrice!.toStringAsFixed(0)} – ₹${filter.maxPrice!.toStringAsFixed(0)}'
          : filter.minPrice != null
          ? '₹${filter.minPrice!.toStringAsFixed(0)}+'
          : 'Up to ₹${filter.maxPrice!.toStringAsFixed(0)}';
      chips.add(
        _removableChip(label, () {
          notifier.updatePriceRange(null, null);
        }),
      );
    }
    if (filter.sortOrder != 'newest') {
      chips.add(
        _removableChip(_getSortLabel(filter.sortOrder), () {
          notifier.updateSortOrder('newest');
        }),
      );
    }
    if (!filter.includeOutOfStock) {
      chips.add(
        _removableChip('In Stock Only', () {
          notifier.updateIncludeOutOfStock(true);
        }),
      );
    }

    if (chips.isEmpty) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text(
                'ACTIVE FILTERS:',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF9CA3AF), // gray-400
                  letterSpacing: 1.2,
                ),
              ),
              const Spacer(),
              GestureDetector(
                onTap: () => notifier.clearAllFilters(),
                child: const Text(
                  'Clear All',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFFEF4444), // red-500
                    decoration: TextDecoration.underline,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: chips),
        ],
      ),
    );
  }

  Widget _removableChip(String label, VoidCallback onRemove) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: const Color(0xFF2E338E).withOpacity(0.05),
        borderRadius: BorderRadius.circular(50),
        border: Border.all(
          color: const Color(0xFF2E338E).withOpacity(0.15),
          width: 1,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              color: Color(0xFF2E338E),
            ),
          ),
          const SizedBox(width: 6),
          GestureDetector(
            onTap: onRemove,
            child: Icon(
              Icons.close_rounded,
              size: 14,
              color: const Color(0xFF2E338E).withOpacity(0.6),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductGrid(List<ListingItem> products, WidgetRef ref) {
    return NotificationListener<ScrollNotification>(
      onNotification: (notification) {
        if (notification is ScrollEndNotification &&
            notification.metrics.extentAfter == 0) {
          ref.read(productsControllerProvider.notifier).loadMore();
        }
        return false;
      },
      child: LayoutBuilder(
        builder: (context, constraints) {
          // Match web: grid-cols-2 gap-3 (12px)
          const crossAxisCount = 2;
          const spacing = 12.0;
          const padding = 16.0;
          final cardWidth =
              (constraints.maxWidth - padding * 2 - spacing) / crossAxisCount;
          // 3/4 aspect image + info section
          final cardHeight = cardWidth * 1.85;

          return GridView.builder(
            padding: const EdgeInsets.all(padding),
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: crossAxisCount,
              childAspectRatio: cardWidth / cardHeight,
              crossAxisSpacing: spacing,
              mainAxisSpacing: spacing,
            ),
            itemCount: products.length,
            itemBuilder: (context, index) {
              return ProductCard(item: products[index], width: cardWidth);
            },
          );
        },
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context, WidgetRef ref) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.search_off, size: 64, color: Colors.grey.shade300),
          const SizedBox(height: 16),
          Text(
            'No products here yet',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade600,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Try checking back later!',
            style: TextStyle(color: Colors.grey),
          ),
        ],
      ),
    );
  }

  void _showFilterSheet(
    BuildContext context,
    WidgetRef ref,
    ProductFilter currentFilter,
  ) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _FilterSheet(currentFilter: currentFilter),
    );
  }

  String _getSortLabel(String sortOrder) {
    switch (sortOrder) {
      case 'price_asc':
        return 'Price: Low to High';
      case 'price_desc':
        return 'Price: High to Low';
      case 'newest':
      default:
        return 'Newest';
    }
  }
}

class _StickySubcategoryHeader extends SliverPersistentHeaderDelegate {
  final Widget child;

  _StickySubcategoryHeader({required this.child});

  @override
  double get minExtent => 60.0;

  @override
  double get maxExtent => 60.0;

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    return child;
  }

  @override
  bool shouldRebuild(covariant _StickySubcategoryHeader oldDelegate) {
    return true;
  }
}

class _SubcategoryChips extends ConsumerWidget {
  const _SubcategoryChips({
    required this.subcategories,
    required this.currentSlug,
    this.currentSubSlug,
  });

  final List<CategorySummary> subcategories;
  final String? currentSlug;
  final String? currentSubSlug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (subcategories.isEmpty) return const SizedBox.shrink();

    return SizedBox(
      height: 59,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        scrollDirection: Axis.horizontal,
        itemCount: subcategories.length + 1,
        separatorBuilder: (context, index) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          if (index == 0) {
            // "All" chip
            final isSelected = currentSubSlug == null;
            return ChoiceChip(
              label: const Text('ALL'),
              selected: isSelected,
              onSelected: (selected) {
                if (selected) {
                  ref
                      .read(productFilterProvider.notifier)
                      .updateSubCategory(null);
                }
              },
              backgroundColor: const Color(0xFFF3F4F6), // gray-100
              selectedColor: Colors.black, // bg-primary
              labelStyle: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w500,
                color: isSelected
                    ? Colors.white
                    : const Color(0xFF4B5563), // gray-600
              ),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(50),
                side: BorderSide(
                  color: isSelected ? Colors.black : const Color(0xFFF3F4F6),
                ),
              ),
              showCheckmark: false,
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
            );
          }

          final sub = subcategories[index - 1];
          final isSelected = currentSubSlug == sub.slug;
          return ChoiceChip(
            label: Text(sub.name),
            selected: isSelected,
            onSelected: (selected) {
              if (selected) {
                ref
                    .read(productFilterProvider.notifier)
                    .updateSubCategory(sub.slug);
              }
            },
            backgroundColor: const Color(0xFFF3F4F6), // gray-100
            selectedColor: Colors.black, // bg-primary
            labelStyle: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w500,
              color: isSelected
                  ? Colors.white
                  : const Color(0xFF4B5563), // gray-600
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(50),
              side: BorderSide(
                color: isSelected ? Colors.black : const Color(0xFFF3F4F6),
              ),
            ),
            showCheckmark: false,
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
          );
        },
      ),
    );
  }
}

class _FilterSheet extends ConsumerStatefulWidget {
  const _FilterSheet({required this.currentFilter});

  final ProductFilter currentFilter;

  @override
  ConsumerState<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends ConsumerState<_FilterSheet> {
  late String _sortOrder;
  late List<String> _selectedGenders;
  late List<String> _selectedAgeGroups;
  late List<String> _selectedCategorySlugs;
  late double? _minPrice;
  late double? _maxPrice;
  late double? _minRating;
  late bool _includeOutOfStock;

  final _minPriceController = TextEditingController();
  final _maxPriceController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _sortOrder = widget.currentFilter.sortOrder;
    _selectedGenders = List.from(widget.currentFilter.selectedGenders);
    _selectedAgeGroups = List.from(widget.currentFilter.selectedAgeGroups);
    _selectedCategorySlugs = List.from(
      widget.currentFilter.selectedCategorySlugs,
    );
    _minPrice = widget.currentFilter.minPrice;
    _maxPrice = widget.currentFilter.maxPrice;
    _minRating = widget.currentFilter.minRating;
    _includeOutOfStock = widget.currentFilter.includeOutOfStock;
    _minPriceController.text = _minPrice?.toStringAsFixed(0) ?? '';
    _maxPriceController.text = _maxPrice?.toStringAsFixed(0) ?? '';
  }

  @override
  void dispose() {
    _minPriceController.dispose();
    _maxPriceController.dispose();
    super.dispose();
  }

  void _applyFilters() {
    final notifier = ref.read(productFilterProvider.notifier);
    _minPrice = double.tryParse(_minPriceController.text);
    _maxPrice = double.tryParse(_maxPriceController.text);

    notifier.setFilter(
      ProductFilter(
        searchQuery: widget.currentFilter.searchQuery,
        categorySlug: widget.currentFilter.categorySlug,
        selectedCategorySlugs: _selectedCategorySlugs,
        selectedGenders: _selectedGenders,
        selectedAgeGroups: _selectedAgeGroups,
        minPrice: _minPrice,
        maxPrice: _maxPrice,
        minRating: _minRating,
        sortOrder: _sortOrder,
        includeOutOfStock: _includeOutOfStock,
      ),
    );
    Navigator.pop(context);
  }

  void _clearAll() {
    setState(() {
      _selectedGenders = [];
      _selectedAgeGroups = [];
      _selectedCategorySlugs = [];
      _minPrice = null;
      _maxPrice = null;
      _minRating = null;
      _includeOutOfStock = true;
      _sortOrder = 'newest';
      _minPriceController.clear();
      _maxPriceController.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Premium Header
          Container(
            padding: const EdgeInsets.fromLTRB(24, 20, 16, 16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(24),
              ),
              border: Border(
                bottom: BorderSide(color: const Color(0xFFF3F4F6), width: 1.5),
              ),
            ),
            child: Row(
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Refine Products',
                      style: GoogleFonts.playfairDisplay(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF111827),
                        letterSpacing: -0.5,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Customize your search results',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
                const Spacer(),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(
                    Icons.close_rounded,
                    color: Color(0xFF1F2937),
                  ),
                  style: IconButton.styleFrom(
                    backgroundColor: const Color(0xFFF3F4F6),
                    padding: const EdgeInsets.all(8),
                  ),
                ),
              ],
            ),
          ),
          Flexible(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Sort By
                  _sectionTitle('Sort By'),
                  const SizedBox(height: 12),
                  Column(
                    children: [
                      _checkboxItem(
                        label: 'Newest',
                        selected: _sortOrder == 'newest',
                        onChanged: (v) => setState(() => _sortOrder = 'newest'),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: 'Price: Low → High',
                        selected: _sortOrder == 'price_asc',
                        onChanged: (v) =>
                            setState(() => _sortOrder = 'price_asc'),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: 'Price: High → Low',
                        selected: _sortOrder == 'price_desc',
                        onChanged: (v) =>
                            setState(() => _sortOrder = 'price_desc'),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: 'Popularity',
                        selected: _sortOrder == 'best_selling',
                        onChanged: (v) =>
                            setState(() => _sortOrder = 'best_selling'),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: 'Most Viewed',
                        selected: _sortOrder == 'most_viewed',
                        onChanged: (v) =>
                            setState(() => _sortOrder = 'most_viewed'),
                        isRadio: true,
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),

                  // Categories
                  _sectionTitle('Categories'),
                  const SizedBox(height: 12),
                  ref
                      .watch(categoriesProvider)
                      .when(
                        data: (categories) => Column(
                          children: categories.map((c) {
                            final isSelected = _selectedCategorySlugs.contains(
                              c.slug,
                            );
                            return _checkboxItem(
                              label: c.name,
                              selected: isSelected,
                              onChanged: (selected) {
                                setState(() {
                                  if (selected == true) {
                                    _selectedCategorySlugs.add(c.slug);
                                  } else {
                                    _selectedCategorySlugs.remove(c.slug);
                                  }
                                });
                              },
                            );
                          }).toList(),
                        ),
                        loading: () => const Center(
                          child: Padding(
                            padding: EdgeInsets.all(20),
                            child: CircularProgressIndicator(strokeWidth: 2),
                          ),
                        ),
                        error: (_, __) =>
                            const Text('Failed to load categories'),
                      ),
                  const SizedBox(height: 28),

                  // Gender
                  _sectionTitle('Gender'),
                  const SizedBox(height: 12),
                  Column(
                    children: ['male', 'female', 'unisex'].map((g) {
                      final isSelected = _selectedGenders.contains(g);
                      final label = g == 'male'
                          ? 'Men'
                          : g == 'female'
                          ? 'Women'
                          : 'Unisex';
                      return _checkboxItem(
                        label: label,
                        selected: isSelected,
                        onChanged: (selected) {
                          setState(() {
                            if (selected == true) {
                              _selectedGenders.add(g);
                            } else {
                              _selectedGenders.remove(g);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 28),

                  // Age Group
                  _sectionTitle('Age Group'),
                  const SizedBox(height: 12),
                  Column(
                    children: ['child', 'teen', 'adult'].map((a) {
                      final isSelected = _selectedAgeGroups.contains(a);
                      final label = a == 'child'
                          ? 'Kids'
                          : a == 'teen'
                          ? 'Teens'
                          : 'Adults';
                      return _checkboxItem(
                        label: label,
                        selected: isSelected,
                        onChanged: (selected) {
                          setState(() {
                            if (selected == true) {
                              _selectedAgeGroups.add(a);
                            } else {
                              _selectedAgeGroups.remove(a);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 28),

                  // Price Range
                  _sectionTitle('Price Range'),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _priceField(_minPriceController, 'Min ₹'),
                      ),
                      const SizedBox(width: 12),
                      const Text('–', style: TextStyle(color: Colors.grey)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _priceField(_maxPriceController, 'Max ₹'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),

                  // Minimum Rating
                  _sectionTitle('Minimum Rating'),
                  const SizedBox(height: 12),
                  Column(
                    children: [
                      _checkboxItem(
                        label: '4★ & above',
                        selected: _minRating == 4.0,
                        onChanged: (v) => setState(() => _minRating = 4.0),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: '3★ & above',
                        selected: _minRating == 3.0,
                        onChanged: (v) => setState(() => _minRating = 3.0),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: '2★ & above',
                        selected: _minRating == 2.0,
                        onChanged: (v) => setState(() => _minRating = 2.0),
                        isRadio: true,
                      ),
                      _checkboxItem(
                        label: 'Any',
                        selected: _minRating == null,
                        onChanged: (v) => setState(() => _minRating = null),
                        isRadio: true,
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),

                  // Options
                  _sectionTitle('Options'),
                  const SizedBox(height: 4),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    activeColor: const Color(0xFF2E338E),
                    title: const Text(
                      'Include Out of Stock',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w500,
                        color: Color(0xFF374151),
                      ),
                    ),
                    value: _includeOutOfStock,
                    onChanged: (v) => setState(() => _includeOutOfStock = v),
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),
          // Improved Footer with Reset and Apply
          Container(
            padding: EdgeInsets.fromLTRB(
              24,
              16,
              24,
              MediaQuery.of(context).padding.bottom + 16,
            ),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.04),
                  blurRadius: 20,
                  offset: const Offset(0, -8),
                ),
              ],
              border: Border(
                top: BorderSide(color: const Color(0xFFF3F4F6), width: 1.5),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  flex: 1,
                  child: OutlinedButton(
                    onPressed: _clearAll,
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      side: BorderSide(color: Colors.grey.shade200),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: Text(
                      'RESET',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: Colors.grey.shade700,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  flex: 2,
                  child: FilledButton(
                    onPressed: _applyFilters,
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF2E338E),
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                      elevation: 0,
                    ),
                    child: const Text(
                      'APPLY FILTERS',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.2,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _checkboxItem({
    required String label,
    required bool selected,
    required ValueChanged<bool?> onChanged,
    bool isRadio = false,
  }) {
    return InkWell(
      onTap: () => onChanged(!selected),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            Container(
              width: 20,
              height: 20,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(isRadio ? 10 : 6),
                border: Border.all(
                  color: selected
                      ? const Color(0xFF2E338E)
                      : const Color(0xFFD1D5DB),
                  width: selected ? 6 : 1.5,
                ),
              ),
              child: selected && !isRadio
                  ? const Icon(Icons.check, size: 12, color: Colors.white)
                  : null,
            ),
            const SizedBox(width: 12),
            Text(
              label,
              style: TextStyle(
                fontSize: 14,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: selected
                    ? const Color(0xFF1F2937)
                    : const Color(0xFF4B5563),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionTitle(String title) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title.toUpperCase(),
          style: GoogleFonts.inter(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            letterSpacing: 1.5,
            color: const Color(0xFF9CA3AF), // gray-400
          ),
        ),
        const SizedBox(height: 4),
        Container(
          width: 20,
          height: 2,
          decoration: BoxDecoration(
            color: const Color(0xFF2E338E).withOpacity(0.3),
            borderRadius: BorderRadius.circular(2),
          ),
        ),
      ],
    );
  }

  Widget _priceField(TextEditingController controller, String hint) {
    return TextField(
      controller: controller,
      keyboardType: TextInputType.number,
      style: GoogleFonts.inter(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: const Color(0xFF1F2937),
      ),
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: TextStyle(
          color: Colors.grey[400],
          fontSize: 13,
          fontWeight: FontWeight.w500,
        ),
        filled: true,
        fillColor: const Color(0xFFF9FAFB), // gray-50
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: const Color(0xFFE5E7EB)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: const Color(0xFFE5E7EB)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFF2E338E), width: 1.5),
        ),
        prefixIcon: Icon(
          Icons.currency_rupee_rounded,
          size: 16,
          color: Colors.grey.shade400,
        ),
      ),
    );
  }
}
