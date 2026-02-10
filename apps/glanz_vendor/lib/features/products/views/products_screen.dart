import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/products_controller.dart';

class ProductsScreen extends ConsumerStatefulWidget {
  const ProductsScreen({super.key});

  @override
  ConsumerState<ProductsScreen> createState() => _ProductsScreenState();
}

class _ProductsScreenState extends ConsumerState<ProductsScreen> {
  @override
  void initState() {
    super.initState();
    // Load first page after build to avoid modifying providers during build.
    Future.microtask(() {
      if (!mounted) return;
      ref.read(productsControllerProvider.notifier).loadFirstPage();
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(productsControllerProvider);
    final controller = ref.read(productsControllerProvider.notifier);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Products',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF202223),
                    ),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Manage the products in your store',
                    style: TextStyle(
                      fontSize: 13,
                      color: Color(0xFF6D7175),
                    ),
                  ),
                ],
              ),
              FilledButton.icon(
                onPressed: () {
                  // TODO: navigate to product creation screen
                },
                icon: const Icon(Icons.add),
                label: const Text('Add product'),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: () => controller.load(page: 1),
            child: Builder(
              builder: (context) {
                if (state.isLoading && state.items.isEmpty) {
                  return const Center(
                    child: CircularProgressIndicator(strokeWidth: 2),
                  );
                }

                if (state.errorMessage != null && state.items.isEmpty) {
                  return Center(
                    child: Text(
                      state.errorMessage!,
                      style: const TextStyle(color: Colors.redAccent),
                    ),
                  );
                }

                if (state.items.isEmpty) {
                  return const Center(
                    child: Text('No products found.'),
                  );
                }

                return ListView.separated(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  itemCount: state.items.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (context, index) {
                    final p = state.items[index];
                    return Card(
                      elevation: 0,
                      margin: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: const BorderSide(color: Color(0xFFE1E3E5)),
                      ),
                      child: ListTile(
                        onTap: () {
                          // TODO: navigate to product details screen
                        },
                        leading: p.primaryImageUrl != null
                            ? ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: Image.network(
                                  p.primaryImageUrl!,
                                  width: 48,
                                  height: 48,
                                  fit: BoxFit.cover,
                                ),
                              )
                            : const Icon(Icons.inventory_2_outlined),
                        title: Text(
                          p.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontWeight: FontWeight.w500,
                            color: Color(0xFF202223),
                          ),
                        ),
                        subtitle: Text(
                          p.categoryName ?? 'Uncategorized',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF6D7175),
                          ),
                        ),
                        trailing: Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              '₹${p.basePrice.toStringAsFixed(0)}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                color: Color(0xFF202223),
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${p.totalStock} in stock',
                              style: TextStyle(
                                fontSize: 11,
                                color: p.totalStock == 0
                                    ? const Color(0xFFDC2626)
                                    : const Color(0xFF6D7175),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ),
      ],
    );
  }
}

