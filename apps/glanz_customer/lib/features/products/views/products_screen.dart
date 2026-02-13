import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../cart/controllers/cart_controller.dart';
import '../../cart/views/cart_screen.dart';
import '../../home/models/home_models.dart';
import '../controllers/products_controller.dart';
import 'product_detail_screen.dart';

class ProductsScreen extends ConsumerWidget {
  const ProductsScreen({super.key});

  static const routeName = '/products';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Sync filter with route parameters if provided
    final state = GoRouterState.of(context);
    final categorySlug = state.uri.queryParameters['category'];
    final gender = state.uri.queryParameters['gender'];

    // Use a post-frame callback to update the filter to avoid build-time state changes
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
    final productsAsync = ref.watch(productsControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Products'),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: () {
              // TODO: Show filter sheet
              _showFilterSheet(context, ref, filter);
            },
          ),
          Consumer(
            builder: (context, ref, child) {
              final cartAsync = ref.watch(cartControllerProvider);
              final count = cartAsync.asData?.value?.items.length ?? 0;

              return IconButton(
                icon: Badge(
                  isLabelVisible: count > 0,
                  label: Text('$count'),
                  child: const Icon(Icons.shopping_cart_outlined),
                ),
                onPressed: () {
                  context.go(CartScreen.routeName);
                },
              );
            },
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: Column(
        children: [
          // Search Bar
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              decoration: InputDecoration(
                hintText: 'Search products...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              onSubmitted: (value) {
                ref
                    .read(productFilterProvider.notifier)
                    .updateSearchQuery(value);
              },
            ),
          ),

          // Product List
          Expanded(
            child: productsAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, st) => Center(child: Text('Error: $err')),
              data: (products) {
                if (products.isEmpty) {
                  return const Center(child: Text('No products found'));
                }

                return NotificationListener<ScrollNotification>(
                  onNotification: (notification) {
                    if (notification is ScrollEndNotification &&
                        notification.metrics.extentAfter == 0) {
                      // Load more
                      ref.read(productsControllerProvider.notifier).loadMore();
                    }
                    return false;
                  },
                  child: GridView.builder(
                    padding: const EdgeInsets.all(16),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          childAspectRatio: 0.7,
                          crossAxisSpacing: 16,
                          mainAxisSpacing: 16,
                        ),
                    itemCount: products.length,
                    itemBuilder: (context, index) {
                      final product = products[index];
                      return _ProductCard(product: product);
                    },
                  ),
                );
              },
            ),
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
                      ? Image.network(
                          product.primaryImageUrl!,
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
