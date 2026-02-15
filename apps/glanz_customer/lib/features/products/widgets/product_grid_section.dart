import 'package:flutter/material.dart';

import '../../home/models/home_models.dart';
import 'product_card.dart';

/// Displays products in a horizontal scroll layout, matching the web-customer
/// `ProductGrid` component using `flex overflow-x-auto` with min-w-[42%].
class ProductGridSection extends StatelessWidget {
  const ProductGridSection({
    super.key,
    required this.products,
    this.isPromotion = false,
    this.maxItems = 10,
  });

  final List<ProductWithVariants> products;
  final bool isPromotion;
  final int maxItems;

  @override
  Widget build(BuildContext context) {
    if (products.isEmpty) return const SizedBox.shrink();

    final displayProducts = products.take(maxItems).toList();
    final screenWidth = MediaQuery.of(context).size.width;
    // 42% of screen width matching web's min-w-[42%]
    final cardWidth = screenWidth * 0.42;

    return SizedBox(
      height: cardWidth * 1.85, // 3/4 aspect ratio image + vertical price info
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        clipBehavior: Clip.none,
        itemCount: displayProducts.length,
        separatorBuilder: (context, index) => const SizedBox(width: 10),
        itemBuilder: (context, index) {
          return ProductCard(
            product: displayProducts[index],
            isPromotion: isPromotion,
            width: cardWidth,
          );
        },
      ),
    );
  }
}
