import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../home/models/home_models.dart';
import '../views/product_detail_screen.dart';

class ProductCard extends StatefulWidget {
  const ProductCard({
    super.key,
    required this.product,
    this.isPromotion = false,
    this.width = 180,
    this.aspectRatio = 4 / 5,
  });

  final ProductWithVariants product;
  final bool isPromotion;
  final double width;
  final double aspectRatio;

  @override
  State<ProductCard> createState() => _ProductCardState();
}

class _ProductCardState extends State<ProductCard>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final product = widget.product;
    final price = product.variants.isNotEmpty
        ? product.variants.first.price
        : product.basePrice;
    final originalPrice = product.variants.isNotEmpty
        ? product.variants.first.compareAtPrice ?? product.compareAtPrice
        : product.compareAtPrice;

    final isNew = DateTime.now().difference(product.createdAt).inDays < 30;
    final totalStock = product.variants.fold<int>(
      0,
      (sum, v) => sum + v.stockQuantity,
    );
    final isOutOfStock = totalStock == 0;

    return Container(
      width: widget.width,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
        border: Border.all(color: Colors.grey.shade50),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Image Container
          AspectRatio(
            aspectRatio: widget.aspectRatio,
            child: Stack(
              children: [
                GestureDetector(
                  onTap: () {
                    context.pushNamed(
                      ProductDetailScreen.routeName,
                      extra: product,
                    );
                  },
                  child: Container(
                    width: double.infinity,
                    height: double.infinity,
                    color: Colors.white,
                    child: product.primaryImageUrl != null
                        ? CachedNetworkImage(
                            imageUrl: product.primaryImageUrl!,
                            fit: BoxFit.cover,
                            placeholder: (context, url) =>
                                const ImageSkeleton(borderRadius: 0),
                            errorWidget: (context, url, error) => const Icon(
                              Icons.shopping_bag_outlined,
                              size: 48,
                            ),
                          )
                        : const Icon(Icons.shopping_bag_outlined, size: 48),
                  ),
                ),

                // Status Badges
                if (isOutOfStock)
                  Positioned(
                    top: 12,
                    left: 12,
                    child: _buildBadge('SOLD OUT', Colors.black87),
                  )
                else if (widget.isPromotion &&
                    originalPrice != null &&
                    originalPrice > price)
                  Positioned(
                    top: 12,
                    left: 12,
                    child: _buildBadge(
                      '${((originalPrice - price) / originalPrice * 100).round()}% OFF',
                      Colors.redAccent,
                    ),
                  )
                else if (isNew)
                  Positioned(
                    top: 12,
                    left: 12,
                    child: _buildBadge('NEW', Theme.of(context).primaryColor),
                  ),

                // Wishlist Button
                Positioned(
                  top: 12,
                  right: 12,
                  child: Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      color: Theme.of(context).primaryColor,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: Theme.of(
                            context,
                          ).primaryColor.withValues(alpha: 0.3),
                          blurRadius: 8,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: IconButton(
                      padding: EdgeInsets.zero,
                      icon: const Icon(
                        Icons.favorite_border,
                        size: 16,
                        color: Colors.white,
                      ),
                      onPressed: () {
                        // TODO: Implement toggleWishlist
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Wishlist feature coming soon'),
                            duration: Duration(seconds: 1),
                          ),
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Product Details
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    (product.category?.name ?? 'New Arrival').toUpperCase(),
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 1.1,
                      color: Colors.grey.shade400,
                    ),
                  ),
                  const SizedBox(height: 2),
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
                  const Spacer(),
                  Row(
                    children: [
                      Text(
                        '₹${price.toStringAsFixed(0)}',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                          color: Colors.black,
                        ),
                      ),
                      if (originalPrice != null && originalPrice > price) ...[
                        const SizedBox(width: 6),
                        Text(
                          '₹${originalPrice.toStringAsFixed(0)}',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade400,
                            decoration: TextDecoration.lineThrough,
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 8),

                  // Rating & Urgency
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      if (product.ratingAverage != null &&
                          product.ratingAverage! > 0)
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.green.shade50,
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    product.ratingAverage!.toStringAsFixed(1),
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.bold,
                                      color: Colors.green.shade700,
                                    ),
                                  ),
                                  const SizedBox(width: 2),
                                  Icon(
                                    Icons.star,
                                    size: 10,
                                    color: Colors.green.shade700,
                                  ),
                                ],
                              ),
                            ),
                            if (product.ratingCount != null &&
                                product.ratingCount! > 0)
                              Padding(
                                padding: const EdgeInsets.only(left: 4),
                                child: Text(
                                  '(${product.ratingCount})',
                                  style: TextStyle(
                                    fontSize: 9,
                                    color: Colors.grey.shade400,
                                  ),
                                ),
                              ),
                          ],
                        )
                      else
                        const SizedBox.shrink(),
                      if (!isOutOfStock && totalStock > 0 && totalStock <= 5)
                        Text(
                          'Only $totalStock left!',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Colors.orange,
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBadge(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        text,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 9,
          fontWeight: FontWeight.bold,
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}
