import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../cart/controllers/cart_controller.dart';
import '../../cart/views/cart_screen.dart';
import '../../home/models/home_models.dart';
import '../controllers/products_controller.dart';
import 'category_shimmer.dart';
import 'product_detail_screen.dart';

// Combined data class for parallel fetching
class CategoryPageData {
  final CategorySummary? category;
  final List<CategorySummary> subcategories;
  final List<ProductWithVariants> products;
  final bool isFallback; // Added to indicate if products are recommendations

  CategoryPageData({
    this.category,
    this.subcategories = const [],
    this.products = const [],
    this.isFallback = false,
  });
}

// Provider to fetch all category page data in parallel
final categoryPageDataProvider = FutureProvider.autoDispose
    .family<CategoryPageData, ProductFilter>((ref, filter) async {
      // Keep the provider alive for 5 minutes to allow instant back navigation
      // and reduce redundant fetches when switching between tabs
      ref.keepAlive();

      final repository = ref.watch(productsRepositoryProvider);
      final categorySlug = filter.categorySlug;

      if (categorySlug == null) {
        // Default products view logic (no category context)
        final products = await repository.getProducts(
          searchQuery: filter.searchQuery,
          categorySlug: null,
          gender: filter.gender,
          minPrice: filter.minPrice,
          maxPrice: filter.maxPrice,
          sortOrder: filter.sortOrder,
        );
        return CategoryPageData(products: products);
      }

      // Parallel fetching for category view
      final results = await Future.wait([
        repository.getCategoryBySlug(categorySlug),
        repository.getProducts(
          searchQuery: filter.searchQuery,
          categorySlug: categorySlug,
          gender: filter.gender,
          minPrice: filter.minPrice,
          maxPrice: filter.maxPrice,
          sortOrder: filter.sortOrder,
        ),
      ]);

      final category = results[0] as CategorySummary?;
      List<CategorySummary> subcategories = [];
      List<ProductWithVariants> products =
          results[1] as List<ProductWithVariants>;
      bool isFallback = false;

      if (category != null) {
        // Fetch subcategories only if category exists
        subcategories = await repository.getSubcategories(category.id);
      }

      // Fallback Logic: If category is empty, fetch recommendations
      // Only apply fallback if we are in category view and no other filters are active
      // (to avoid confusing users who might be filtering for a specific price/gender)
      if (products.isEmpty &&
          filter.searchQuery == null &&
          filter.gender == null &&
          filter.minPrice == null &&
          filter.maxPrice == null) {
        products = await repository.getFeaturedProducts();
        isFallback = true;
      }

      return CategoryPageData(
        category: category,
        subcategories: subcategories,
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

    // Post-frame callback to sync provider state with URL params
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final currentFilter = ref.read(productFilterProvider);
      bool changed = false;
      ProductFilter newFilter = currentFilter;

      if (categorySlug != null && currentFilter.categorySlug != categorySlug) {
        newFilter = newFilter.copyWith(categorySlug: categorySlug);
        changed = true;
      }
      if (gender != null && currentFilter.gender != gender) {
        newFilter = newFilter.copyWith(gender: gender);
        changed = true;
      }

      if (changed) {
        ref.read(productFilterProvider.notifier).setFilter(newFilter);
      }
    });

    final filter = ref.watch(productFilterProvider);
    final pageDataAsync = ref.watch(categoryPageDataProvider(filter));

    return Scaffold(
      appBar: filter.categorySlug == null
          ? AppBar(
              title: const Text('Products'),
              actions: [
                IconButton(
                  icon: const Icon(Icons.filter_list),
                  onPressed: () => _showFilterSheet(context, ref, filter),
                ),
                _buildCartButton(ref),
                const SizedBox(width: 8),
              ],
            )
          : null,
      body: pageDataAsync.when(
        loading: () => const CategoryShimmer(),
        error: (err, st) => Center(child: Text('Error: $err')),
        data: (data) {
          if (filter.categorySlug != null) {
            return _buildCategoryBody(context, ref, data, filter);
          } else {
            return _buildDefaultBody(data.products, ref);
          }
        },
      ),
    );
  }

  Widget _buildCartButton(WidgetRef ref) {
    return Consumer(
      builder: (context, ref, child) {
        final cartAsync = ref.watch(cartControllerProvider);
        final count = cartAsync.asData?.value?.items.length ?? 0;

        return IconButton(
          icon: Badge(
            isLabelVisible: count > 0,
            label: Text('$count'),
            child: const Icon(Icons.shopping_cart_outlined),
          ),
          onPressed: () => context.go(CartScreen.routeName),
        );
      },
    );
  }

  Widget _buildDefaultBody(List<ProductWithVariants> products, WidgetRef ref) {
    return Column(
      children: [
        _buildSearchBar(ref),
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

    return NestedScrollView(
      headerSliverBuilder: (context, innerBoxIsScrolled) {
        return [
          SliverAppBar(
            expandedHeight: 200,
            floating: false,
            pinned: true,
            actions: [
              IconButton(
                icon: const Icon(Icons.filter_list, color: Colors.white),
                onPressed: () => _showFilterSheet(context, ref, filter),
              ),
              Theme(
                data: Theme.of(
                  context,
                ).copyWith(iconTheme: const IconThemeData(color: Colors.white)),
                child: _buildCartButton(ref),
              ),
              const SizedBox(width: 8),
            ],
            flexibleSpace: FlexibleSpaceBar(
              title: Text(
                data.category!.name,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: 20,
                  shadows: [
                    Shadow(
                      offset: Offset(0, 1),
                      blurRadius: 3.0,
                      color: Colors.black,
                    ),
                  ],
                ),
              ),
              background: _buildBannerBackground(context, data.category!),
            ),
          ),
          SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _SubcategoryChips(
                  subcategories: data.subcategories,
                  currentSlug: filter.categorySlug,
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  child: Row(
                    children: [
                      // Show "Recommended for you" if fallback, otherwise product count
                      if (data.isFallback)
                        Text(
                          'Recommended for you',
                          style: TextStyle(
                            fontSize: 16, // Larger font for section header
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        )
                      else
                        Text(
                          '${data.products.length} Products',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: Colors.grey.shade600,
                            letterSpacing: 0.5,
                          ),
                        ),
                      if (!data.isFallback && filter.sortOrder != 'newest') ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            _getSortLabel(filter.sortOrder),
                            style: const TextStyle(fontSize: 10),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (data.isFallback)
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 4,
                    ),
                    child: Text(
                      'No products found in this category yet.',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ];
      },
      body: data.products.isEmpty
          ? _buildEmptyState(context, ref)
          : _buildProductGrid(data.products, ref),
    );
  }

  Widget _buildBannerBackground(
    BuildContext context,
    CategorySummary category,
  ) {
    return Stack(
      fit: StackFit.expand,
      children: [
        if (category.bannerUrl != null || category.imageUrl != null)
          CachedNetworkImage(
            imageUrl: category.bannerUrl ?? category.imageUrl!,
            fit: BoxFit.cover,
          )
        else
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Theme.of(context).primaryColor,
                  Theme.of(context).primaryColor.withValues(alpha: 0.7),
                ],
              ),
            ),
          ),
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [Colors.transparent, Colors.black54],
            ),
          ),
        ),
        if (category.description != null)
          Positioned(
            left: 16,
            right: 16,
            bottom: 16,
            child: Text(
              category.description!,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Colors.white70, fontSize: 12),
            ),
          ),
      ],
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

  Widget _buildProductGrid(List<ProductWithVariants> products, WidgetRef ref) {
    return NotificationListener<ScrollNotification>(
      onNotification: (notification) {
        if (notification is ScrollEndNotification &&
            notification.metrics.extentAfter == 0) {
          ref.read(productsControllerProvider.notifier).loadMore();
        }
        return false;
      },
      child: GridView.builder(
        padding: const EdgeInsets.all(16),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          childAspectRatio: 0.7,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
        ),
        itemCount: products.length,
        itemBuilder: (context, index) {
          return _ProductCard(product: products[index]);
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

class _SubcategoryChips extends StatelessWidget {
  const _SubcategoryChips({
    required this.subcategories,
    required this.currentSlug,
  });

  final List<CategorySummary> subcategories;
  final String? currentSlug;

  @override
  Widget build(BuildContext context) {
    if (subcategories.isEmpty) return const SizedBox.shrink();

    return SizedBox(
      height: 60,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        scrollDirection: Axis.horizontal,
        itemCount: subcategories.length,
        separatorBuilder: (context, index) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final sub = subcategories[index];
          final isSelected = currentSlug == sub.slug;
          return ChoiceChip(
            label: Text(sub.name),
            selected: isSelected,
            onSelected: (selected) {
              if (selected) {
                context.pushNamed(
                  ProductsScreen.routeName,
                  queryParameters: {'category': sub.slug},
                );
              }
            },
          );
        },
      ),
    );
  }
}

class _ProductCard extends StatelessWidget {
  const _ProductCard({required this.product});

  final ProductWithVariants product;

  @override
  Widget build(BuildContext context) {
    final price = product.basePrice;
    final isNew = DateTime.now().difference(product.createdAt).inDays < 30;

    return InkWell(
      onTap: () {
        context.goNamed(ProductDetailScreen.routeName, extra: product);
      },
      borderRadius: BorderRadius.circular(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Stack(
              children: [
                Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: Colors.grey.shade100),
                  ),
                  width: double.infinity,
                  clipBehavior: Clip.antiAlias,
                  child: product.primaryImageUrl != null
                      ? CachedNetworkImage(
                          imageUrl: product.primaryImageUrl!,
                          fit: BoxFit.cover,
                        )
                      : const Center(
                          child: Icon(
                            Icons.shopping_bag_outlined,
                            size: 40,
                            color: Colors.grey,
                          ),
                        ),
                ),
                if (isNew)
                  Positioned(
                    top: 12,
                    left: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: Theme.of(context).primaryColor,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: const Text(
                        'NEW',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 1,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                    color: Colors.black87,
                  ),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Text(
                      'FROM ',
                      style: TextStyle(
                        fontSize: 10,
                        color: Colors.grey,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    Text(
                      '₹${price.toStringAsFixed(0)}',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        color: Theme.of(context).primaryColor,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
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

  @override
  void initState() {
    super.initState();
    _sortOrder = widget.currentFilter.sortOrder;
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Filters', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 16),
          Text('Sort By', style: Theme.of(context).textTheme.titleMedium),
          Wrap(
            spacing: 8,
            children: [
              _SortChip(
                label: 'Newest',
                value: 'newest',
                groupValue: _sortOrder,
                onSelected: (val) => setState(() => _sortOrder = val),
              ),
              _SortChip(
                label: 'Price: Low to High',
                value: 'price_asc',
                groupValue: _sortOrder,
                onSelected: (val) => setState(() => _sortOrder = val),
              ),
              _SortChip(
                label: 'Price: High to Low',
                value: 'price_desc',
                groupValue: _sortOrder,
                onSelected: (val) => setState(() => _sortOrder = val),
              ),
            ],
          ),
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: () {
                ref
                    .read(productFilterProvider.notifier)
                    .updateSortOrder(_sortOrder);
                Navigator.pop(context);
              },
              child: const Text('Apply'),
            ),
          ),
        ],
      ),
    );
  }
}

class _SortChip extends StatelessWidget {
  const _SortChip({
    required this.label,
    required this.value,
    required this.groupValue,
    required this.onSelected,
  });

  final String label;
  final String value;
  final String groupValue;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      label: Text(label),
      selected: groupValue == value,
      onSelected: (selected) {
        if (selected) onSelected(value);
      },
    );
  }
}
