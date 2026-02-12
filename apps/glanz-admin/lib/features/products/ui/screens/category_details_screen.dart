import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../logic/category_provider.dart';
import '../../logic/product_provider.dart';
import '../../data/models/category_model.dart';
import '../../data/models/product_model.dart';

class CategoryDetailsScreen extends StatefulWidget {
  final String categoryId;

  const CategoryDetailsScreen({super.key, required this.categoryId});

  @override
  State<CategoryDetailsScreen> createState() => _CategoryDetailsScreenState();
}

class _CategoryDetailsScreenState extends State<CategoryDetailsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadData();
    });
  }

  void _loadData() {
    context.read<ProductProvider>().setCategoryFilter(widget.categoryId);
  }

  @override
  Widget build(BuildContext context) {
    final categoryProvider = context.watch<CategoryProvider>();
    final category = categoryProvider.categories.firstWhere(
      (c) => c.id == widget.categoryId,
      orElse: () => Category(
        id: widget.categoryId,
        name: 'Loading...',
        isActive: true,
        createdAt: DateTime.now(),
      ),
    );

    return Scaffold(
      appBar: AppBar(
        title: Text(category.name),
      ),
      body: Column(
        children: [
          if (category.children.isNotEmpty)
            _buildSubcategoriesSection(category.children),
          Expanded(
            child: _buildProductsSection(),
          ),
        ],
      ),
    );
  }

  Widget _buildSubcategoriesSection(List<Category> children) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Text(
            'Subcategories',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
          ),
        ),
        SizedBox(
          height: 100,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: children.length,
            itemBuilder: (context, index) {
              final child = children[index];
              return _SubcategoryCard(category: child);
            },
          ),
        ),
        const Divider(),
      ],
    );
  }

  Widget _buildProductsSection() {
    return Consumer<ProductProvider>(
      builder: (context, provider, _) {
        if (provider.isLoading && provider.products.isEmpty) {
          return const Center(child: CircularProgressIndicator());
        }

        if (provider.error != null && provider.products.isEmpty) {
          return Center(child: Text('Error: ${provider.error}'));
        }

        if (provider.products.isEmpty) {
          return const Center(child: Text('No products in this category'));
        }

        return RefreshIndicator(
          onRefresh: () async => provider.fetchProducts(refresh: true),
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: provider.products.length + (provider.hasNextPage ? 1 : 0),
            itemBuilder: (context, index) {
              if (index == provider.products.length) {
                return const Padding(
                  padding: EdgeInsets.all(16),
                  child: Center(child: CircularProgressIndicator()),
                );
              }

              final product = provider.products[index];
              return _SmallProductCard(product: product);
            },
          ),
        );
      },
    );
  }
}

class _SubcategoryCard extends StatelessWidget {
  final Category category;

  const _SubcategoryCard({required this.category});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: InkWell(
        onTap: () {
          // Navigate to details of this child
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => CategoryDetailsScreen(categoryId: category.id),
            ),
          );
        },
        borderRadius: BorderRadius.circular(12),
        child: Container(
          width: 120,
          padding: const EdgeInsets.all(8),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                category.name,
                textAlign: TextAlign.center,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 4),
              Text(
                '${category.productCount} items',
                style: TextStyle(color: Colors.grey.shade600, fontSize: 11),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SmallProductCard extends StatelessWidget {
  final Product product;

  const _SmallProductCard({required this.product});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: Colors.grey.shade100,
                borderRadius: BorderRadius.circular(8),
                image: product.mainImage != null
                    ? DecorationImage(
                        image: NetworkImage(product.mainImage!),
                        fit: BoxFit.cover,
                      )
                    : null,
              ),
              child: product.mainImage == null
                  ? const Icon(Icons.image_outlined, color: Colors.grey)
                  : null,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    product.name,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'From ₹${product.minPrice.toStringAsFixed(0)}',
                    style: const TextStyle(color: Colors.blue, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: Colors.grey),
          ],
        ),
      ),
    );
  }
}
