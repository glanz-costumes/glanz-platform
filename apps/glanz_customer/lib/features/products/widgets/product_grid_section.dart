import 'package:flutter/material.dart';

import '../../home/models/home_models.dart';
import 'product_card.dart';

/// Displays products in a 2-column grid layout, matching the web-customer
/// `ProductGrid` component. Shows first [maxItems] products with padding.
class ProductGridSection extends StatelessWidget {
  const ProductGridSection({
    super.key,
    required this.products,
    this.isPromotion = false,
    this.maxItems = 6,
  });

  final List<ProductWithVariants> products;
  final bool isPromotion;
  final int maxItems;

  @override
  Widget build(BuildContext context) {
    if (products.isEmpty) return const SizedBox.shrink();

    final displayProducts = products.take(maxItems).toList();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          childAspectRatio: 0.52, // Aspect 4/5 image + details below
        ),
        itemCount: displayProducts.length,
        itemBuilder: (context, index) {
          return ProductCard(
            product: displayProducts[index],
            isPromotion: isPromotion,
            width: double.infinity, // Fill grid cell
          );
        },
      ),
    );
  }
}
