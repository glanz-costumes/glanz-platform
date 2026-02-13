import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../logic/product_provider.dart';
import '../../../categories/logic/category_provider.dart';
import '../widgets/products_list_tab.dart';
import '../../../categories/ui/screens/categories_list_screen.dart';

class ProductsScreen extends StatelessWidget {
  const ProductsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Product Management'),
          bottom: TabBar(
            tabs: [
              Consumer<ProductProvider>(
                builder: (context, provider, _) => Tab(
                  text: 'Products${provider.products.isNotEmpty ? ' (${provider.total})' : ''}',
                ),
              ),
              Consumer<CategoryProvider>(
                builder: (context, provider, _) => Tab(
                  text: 'Categories${provider.categories.isNotEmpty ? ' (${provider.categories.length})' : ''}',
                ),
              ),
            ],
          ),
        ),
        body: const TabBarView(
          children: [
            ProductsListTab(),
            CategoriesListTab(),
          ],
        ),
      ),
    );
  }
}
