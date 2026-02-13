import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:go_router/go_router.dart';
import '../../logic/product_provider.dart';
import '../../data/models/product_model.dart';

class ProductsListTab extends StatefulWidget {
  const ProductsListTab({super.key});

  @override
  State<ProductsListTab> createState() => _ProductsListTabState();
}

class _ProductsListTabState extends State<ProductsListTab> {
  final ScrollController _scrollController = ScrollController();
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      // Clear filters when entering the main products tab to ensure "intermittent" filters from categories don't persist
      context.read<ProductProvider>().clearFilters();
    });
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200) {
      final provider = context.read<ProductProvider>();
      if (!provider.isLoading && provider.hasNextPage) {
        provider.fetchProducts();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // Search
        Padding(
          padding: const EdgeInsets.all(16.0),
          child: TextField(
            controller: _searchController,
            decoration: InputDecoration(
              hintText: 'Search products...',
              prefixIcon: const Icon(Icons.search),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide.none,
              ),
              filled: true,
              fillColor: Colors.grey.shade100,
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            ),
            onSubmitted: (value) {
              context.read<ProductProvider>().setSearch(value);
            },
          ),
        ),
        
        // List
        Expanded(
          child: Consumer<ProductProvider>(
            builder: (context, provider, _) {
              if (provider.isLoading && provider.products.isEmpty) {
                return const Center(child: CircularProgressIndicator());
              }

              if (provider.error != null && provider.products.isEmpty) {
                return Center(child: Text('Error: ${provider.error}'));
              }

              if (provider.products.isEmpty) {
                return const Center(child: Text('No products found'));
              }

              return RefreshIndicator(
                onRefresh: () async => provider.fetchProducts(refresh: true),
                child: ListView.separated(
                  controller: _scrollController,
                  padding: const EdgeInsets.all(16),
                  itemCount: provider.products.length + 1,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    if (index == provider.products.length) {
                      return Padding(
                        padding: const EdgeInsets.all(16.0),
                        child: Center(
                          child: provider.isLoading
                              ? const CircularProgressIndicator()
                              : provider.hasNextPage
                                  ? const SizedBox.shrink()
                                  : Text('No more products', style: TextStyle(color: Colors.grey.shade500)),
                        ),
                      );
                    }

                    final product = provider.products[index];
                    return _ProductListItem(product: product);
                  },
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _ProductListItem extends StatelessWidget {
  final Product product;

  const _ProductListItem({required this.product});

  @override
  Widget build(BuildContext context) {
    final currencyFormatter = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0);
    // Use first variant price range or single price
    String priceText = 'N/A';
    if (product.variants != null && product.variants!.isNotEmpty) {
       final min = product.minPrice;
       final max = product.maxPrice;
       if (min == max) {
         priceText = currencyFormatter.format(min);
       } else {
         priceText = '${currencyFormatter.format(min)} - ${currencyFormatter.format(max)}';
       }
    }

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: InkWell(
        onTap: () => context.push('/products/${product.id}'),
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Image
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                color: Colors.grey.shade100,
                borderRadius: BorderRadius.circular(8),
                image: product.mainImage != null
                    ? DecorationImage(image: NetworkImage(product.mainImage!), fit: BoxFit.cover)
                    : null,
              ),
              child: product.mainImage == null
                  ? Icon(Icons.inventory_2_outlined, color: Colors.grey.shade400)
                  : null,
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    product.name,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 4),
                  if (product.category != null)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        product.category!.name,
                        style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                      ),
                    ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Icon(Icons.store, size: 14, color: Colors.grey.shade600),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          product.vendor?.storeName ?? 'Unknown Vendor',
                          style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  priceText,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                ),
                const SizedBox(height: 4),
                Text(
                  'Stock: ${product.totalStock}',
                  style: TextStyle(
                    fontSize: 13, 
                    color: product.totalStock > 0 ? Colors.green : Colors.red
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    ),
    );
  }
}
