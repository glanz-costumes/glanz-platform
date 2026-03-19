import 'package:flutter/material.dart';

import '../../home/models/home_models.dart';
import 'product_card.dart';

class ProductHorizontalList extends StatelessWidget {
  const ProductHorizontalList({
    super.key,
    required this.products,
    this.isPromotion = false,
  });

  final List<ProductWithVariants> products;
  final bool isPromotion;

  @override
  Widget build(BuildContext context) {
    if (products.isEmpty) {
      return const SizedBox.shrink();
    }

    return SizedBox(
      height: 330, // Accommodate AspectRatio 4/5 + Details
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        cacheExtent: 1000,
        itemCount: products.length,
        separatorBuilder: (context, index) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          final product = products[index];
          return ProductCard(product: product, isPromotion: isPromotion);
        },
      ),
    );
  }
}
