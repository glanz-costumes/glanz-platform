import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../cart/controllers/cart_controller.dart';
import '../../cart/views/cart_screen.dart';
import '../../home/models/home_models.dart';
import '../data/products_repository.dart';
import '../controllers/products_controller.dart';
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
}

// Provider to fetch all category page data in parallel
final categoryPageDataProvider = FutureProvider.autoDispose
    .family<CategoryPageData, ProductFilter>((ref, filter) async {
      // Keep the provider alive for 5 minutes to allow instant back navigation
      // and reduce redundant fetches when switching between tabs
      ref.keepAlive();

      final repository = ref.watch(productsRepositoryProvider);
      final categorySlug = filter.categorySlug;

      // Parallel fetching for category view
      final results = await Future.wait<dynamic>([
        categorySlug != null
            ? repository.getCategoryBySlug(categorySlug)
            : Future.value(null),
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
      final productsRaw = results[1] as List<ProductWithVariants>;
      List<CategorySummary> subcategories = [];
      List<ListingItem> products = [];
      bool isFallback = false;

      if (category != null) {
        // Fetch subcategories only if category exists
        subcategories = await repository.getSubcategories(category.id);
      }

      // Format products for listing — split_by_color products expand to multiple items
      for (final p in productsRaw) {
        if (p.listingMode == 'split_by_color' && p.productColors.isNotEmpty) {
          for (final color in p.productColors) {
            products.add(ListingItem(product: p, color: color));
          }
        } else {
          products.add(ListingItem(product: p));
        }
      }

      // Fallback Logic: If category is empty, fetch recommendations
      // Only apply fallback if we are in category view and no other filters are active
      if (products.isEmpty &&
          categorySlug != null &&
          filter.searchQuery == null &&
          filter.gender == null &&
          filter.minPrice == null &&
          filter.maxPrice == null) {
        final featured = await repository.getFeaturedProducts();
        products = featured.map((p) => ListingItem(product: p)).toList();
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
    final searchQuery = state.uri.queryParameters['search'];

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
      if (searchQuery != null && currentFilter.searchQuery != searchQuery) {
        newFilter = newFilter.copyWith(searchQuery: searchQuery);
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
        final count = cartAsync.value?.items.length ?? 0;

        return IconButton(
          icon: Badge(
            isLabelVisible: count > 0,
            label: Text('$count'),
            child: const Icon(Icons.shopping_cart_outlined),
          ),
          onPressed: () => context.push(CartScreen.routeName),
        );
      },
    );
  }

  Widget _buildDefaultBody(List<ListingItem> products, WidgetRef ref) {
    final filter = ref.watch(productFilterProvider);
    return Column(
      children: [
        _buildSearchBar(ref),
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

    return NestedScrollView(
      headerSliverBuilder: (context, innerBoxIsScrolled) {
        return [
          SliverAppBar(
            expandedHeight: 200,
            floating: false,
            pinned: true,
            backgroundColor: const Color(0xFF2E338E),
            foregroundColor: Colors.white,
            iconTheme: const IconThemeData(color: Colors.white),
            title: Text(
              data.category!.name,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 18,
              ),
            ),
            centerTitle: true,
            actions: [
              IconButton(
                icon: const Icon(Icons.filter_list),
                onPressed: () => _showFilterSheet(context, ref, filter),
              ),
              const SizedBox(width: 8),
            ],
            flexibleSpace: FlexibleSpaceBar(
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
                // Category description (matching web)
                if (data.category!.description != null &&
                    data.category!.description!.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                    child: Text(
                      data.category!.description!,
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade700,
                        height: 1.4,
                      ),
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                if (filter.hasActiveFilters)
                  _buildActiveFilterChips(ref, filter),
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

  Widget _buildActiveFilterChips(WidgetRef ref, ProductFilter filter) {
    final notifier = ref.read(productFilterProvider.notifier);
    final chips = <Widget>[];

    if (filter.gender != null) {
      chips.add(
        _removableChip(filter.gender!, () {
          notifier.updateGender(null);
        }),
      );
    }
    if (filter.ageGroup != null) {
      chips.add(
        _removableChip(filter.ageGroup!, () {
          notifier.updateAgeGroup(null);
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
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: Wrap(
        spacing: 8,
        runSpacing: 4,
        children: [
          ...chips,
          ActionChip(
            label: const Text('Clear All'),
            onPressed: () => notifier.clearAllFilters(),
            visualDensity: VisualDensity.compact,
          ),
        ],
      ),
    );
  }

  Widget _removableChip(String label, VoidCallback onRemove) {
    return InputChip(
      label: Text(label, style: const TextStyle(fontSize: 12)),
      onDeleted: onRemove,
      deleteIconColor: Colors.grey.shade600,
      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
      visualDensity: VisualDensity.compact,
      backgroundColor: const Color(0xFF2E338E).withValues(alpha: 0.08),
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

class _FilterSheet extends ConsumerStatefulWidget {
  const _FilterSheet({required this.currentFilter});

  final ProductFilter currentFilter;

  @override
  ConsumerState<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends ConsumerState<_FilterSheet> {
  late String _sortOrder;
  late String? _gender;
  late String? _ageGroup;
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
    _gender = widget.currentFilter.gender;
    _ageGroup = widget.currentFilter.ageGroup;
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
        gender: _gender,
        ageGroup: _ageGroup,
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
      _gender = null;
      _ageGroup = null;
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
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      minChildSize: 0.5,
      builder: (context, scrollController) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
          ),
          child: Column(
            children: [
              // Handle bar
              Container(
                margin: const EdgeInsets.only(top: 12),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              // Header
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Filters',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    TextButton(
                      onPressed: _clearAll,
                      child: const Text('Clear All'),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1),
              // Scrollable content
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(20),
                  children: [
                    // Sort By
                    _sectionTitle('Sort By'),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _filterChip(
                          'Newest',
                          'newest',
                          _sortOrder,
                          (v) => setState(() => _sortOrder = v),
                        ),
                        _filterChip(
                          'Price: Low → High',
                          'price_asc',
                          _sortOrder,
                          (v) => setState(() => _sortOrder = v),
                        ),
                        _filterChip(
                          'Price: High → Low',
                          'price_desc',
                          _sortOrder,
                          (v) => setState(() => _sortOrder = v),
                        ),
                        _filterChip(
                          'Popularity',
                          'best_selling',
                          _sortOrder,
                          (v) => setState(() => _sortOrder = v),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),

                    // Gender
                    _sectionTitle('Gender'),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _filterChip(
                          'Men',
                          'Men',
                          _gender ?? '',
                          (v) =>
                              setState(() => _gender = v == _gender ? null : v),
                        ),
                        _filterChip(
                          'Women',
                          'Women',
                          _gender ?? '',
                          (v) =>
                              setState(() => _gender = v == _gender ? null : v),
                        ),
                        _filterChip(
                          'Unisex',
                          'Unisex',
                          _gender ?? '',
                          (v) =>
                              setState(() => _gender = v == _gender ? null : v),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),

                    // Age Group
                    _sectionTitle('Age Group'),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _filterChip(
                          'Kids',
                          'Kids',
                          _ageGroup ?? '',
                          (v) => setState(
                            () => _ageGroup = v == _ageGroup ? null : v,
                          ),
                        ),
                        _filterChip(
                          'Teens',
                          'Teens',
                          _ageGroup ?? '',
                          (v) => setState(
                            () => _ageGroup = v == _ageGroup ? null : v,
                          ),
                        ),
                        _filterChip(
                          'Adults',
                          'Adults',
                          _ageGroup ?? '',
                          (v) => setState(
                            () => _ageGroup = v == _ageGroup ? null : v,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),

                    // Price Range
                    _sectionTitle('Price Range'),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _minPriceController,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              hintText: 'Min ₹',
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 10,
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8),
                              ),
                              isDense: true,
                            ),
                          ),
                        ),
                        const Padding(
                          padding: EdgeInsets.symmetric(horizontal: 8),
                          child: Text('–'),
                        ),
                        Expanded(
                          child: TextField(
                            controller: _maxPriceController,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              hintText: 'Max ₹',
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 10,
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8),
                              ),
                              isDense: true,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),

                    // Minimum Rating
                    _sectionTitle('Minimum Rating'),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _ratingChip('4★ & above', 4.0),
                        _ratingChip('3★ & above', 3.0),
                        _ratingChip('2★ & above', 2.0),
                        _ratingChip('Any', null),
                      ],
                    ),
                    const SizedBox(height: 24),

                    // Out of stock toggle
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text(
                        'Include Out of Stock',
                        style: TextStyle(fontWeight: FontWeight.w600),
                      ),
                      value: _includeOutOfStock,
                      onChanged: (v) => setState(() => _includeOutOfStock = v),
                    ),
                    const SizedBox(height: 16),
                  ],
                ),
              ),
              // Apply button
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
                child: SizedBox(
                  width: double.infinity,
                  height: 50,
                  child: FilledButton(
                    onPressed: _applyFilters,
                    child: const Text(
                      'Apply Filters',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _sectionTitle(String title) {
    return Text(
      title.toUpperCase(),
      style: const TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.bold,
        letterSpacing: 1,
        color: Colors.grey,
      ),
    );
  }

  Widget _filterChip(
    String label,
    String value,
    String groupValue,
    ValueChanged<String> onSelected,
  ) {
    final isSelected = groupValue == value;
    return ChoiceChip(
      label: Text(label),
      selected: isSelected,
      onSelected: (_) => onSelected(value),
      selectedColor: const Color(0xFF2E338E).withValues(alpha: 0.15),
      labelStyle: TextStyle(
        fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
        color: isSelected ? const Color(0xFF2E338E) : Colors.black87,
      ),
    );
  }

  Widget _ratingChip(String label, double? value) {
    final isSelected = _minRating == value;
    return ChoiceChip(
      label: Text(label),
      selected: isSelected,
      onSelected: (_) => setState(() => _minRating = value),
      selectedColor: const Color(0xFF2E338E).withValues(alpha: 0.15),
      labelStyle: TextStyle(
        fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
        color: isSelected ? const Color(0xFF2E338E) : Colors.black87,
      ),
    );
  }
}
