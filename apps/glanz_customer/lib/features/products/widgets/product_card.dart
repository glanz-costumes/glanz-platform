import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/utils/auth_guard.dart';
import '../../../core/widgets/shimmer_loading.dart';
import '../../home/models/home_models.dart';
import '../../wishlist/controllers/wishlist_controller.dart';
import '../views/product_detail_screen.dart';

class ProductCard extends ConsumerStatefulWidget {
  const ProductCard({
    super.key,
    this.product,
    this.item,
    this.isPromotion = false,
    this.width = 180,
    this.aspectRatio = 3 / 4,
  }) : assert(
         product != null || item != null,
         'Must provide either product or item',
       );

  final ProductWithVariants? product; // legacy/promotion
  final ListingItem? item; // new split-by-color item
  final bool isPromotion;
  final double width;
  final double aspectRatio;

  // Use either product or item
  ProductWithVariants get effectiveProduct => item?.product ?? product!;
  String get effectiveName => item?.displayName ?? effectiveProduct.name;
  String? get effectiveImage =>
      item?.displayImage ?? effectiveProduct.displayImageUrl;
  double get effectivePrice =>
      item?.price ??
      (effectiveProduct.variants.isNotEmpty
          ? effectiveProduct.variants.first.price
          : effectiveProduct.basePrice);
  double? get effectiveComparePrice =>
      item?.comparePrice ??
      (effectiveProduct.variants.isNotEmpty
          ? effectiveProduct.variants.first.compareAtPrice ??
                effectiveProduct.compareAtPrice
          : effectiveProduct.compareAtPrice);

  @override
  ConsumerState<ProductCard> createState() => _ProductCardState();
}

class _ProductCardState extends ConsumerState<ProductCard>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final product = widget.effectiveProduct;
    final name = widget.effectiveName;
    final imageUrl = widget.effectiveImage;
    final price = widget.effectivePrice;
    final originalPrice = widget.effectiveComparePrice;

    final totalStock = product.variants.fold<int>(
      0,
      (sum, v) => sum + v.stockQuantity,
    );
    final isOutOfStock = totalStock == 0;
    final isNew = DateTime.now().difference(product.createdAt).inDays <= 30;
    final isBestSeller = (product.orderCount ?? 0) >= 10;
    final isPopular = (product.viewCount ?? 0) >= 50;

    return Container(
      width: widget.width,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        mainAxisSize: MainAxisSize.min,
        children: [
          // Image Container - aspect-[3/4] rounded-xl bg-gray-50 border shadow-sm
          AspectRatio(
            aspectRatio: widget.aspectRatio,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade100),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.04),
                    blurRadius: 4,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: Stack(
                children: [
                  GestureDetector(
                    onTap: () {
                      context.pushNamed(
                        ProductDetailScreen.routeName,
                        extra: {
                          'product': product,
                          'initialColorId':
                              widget.item?.color?.id ??
                              product.preferredColorId,
                          'initialVariantId': product.preferredVariantId,
                        },
                      );
                    },
                    child: Container(
                      width: double.infinity,
                      height: double.infinity,
                      color: Colors.grey.shade50,
                      child: imageUrl != null
                          ? CachedNetworkImage(
                              imageUrl: imageUrl,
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

                  // Rating Badge - bottom-left inside image
                  if (product.ratingAverage != null &&
                      product.ratingAverage! > 0)
                    Positioned(
                      bottom: 6,
                      left: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 5,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.95),
                          borderRadius: BorderRadius.circular(4),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.06),
                              blurRadius: 4,
                            ),
                          ],
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              product.ratingAverage!.toStringAsFixed(1),
                              style: const TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w900,
                                color: Color(0xFF111827),
                              ),
                            ),
                            const SizedBox(width: 2),
                            Icon(
                              Icons.star,
                              size: 8,
                              color: Colors.green.shade600,
                            ),
                          ],
                        ),
                      ),
                    ),

                  // Status Badges - top-left (matching web: New + Out of Stock + Social Proof)
                  Positioned(
                    top: 6,
                    left: 6,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (isNew && !isOutOfStock)
                          _buildBadge(
                            'NEW',
                            const Color(0xFF2E338E), // primary
                          ),
                        if (isBestSeller && !isOutOfStock) ...[
                          if (isNew) const SizedBox(height: 4),
                          _buildBadge(
                            'BEST SELLER',
                            const Color(0xFFD97706), // amber-600
                          ),
                        ],
                        if (isPopular && !isBestSeller && !isOutOfStock) ...[
                          if (isNew) const SizedBox(height: 4),
                          _buildBadge(
                            'POPULAR',
                            const Color(0xFF059669), // emerald-600
                          ),
                        ],
                        if (isOutOfStock) ...[
                          if (isNew || isBestSeller || isPopular)
                            const SizedBox(height: 4),
                          _buildBadge('OUT OF STOCK', Colors.grey.shade600),
                        ],
                      ],
                    ),
                  ),

                  // Wishlist Button - top-right, rounded-md (not circle)
                  Positioned(
                    top: 6,
                    right: 6,
                    child: Consumer(
                      builder: (context, ref, _) {
                        final wishlistIds = ref.watch(wishlistIdsProvider);
                        final isWishlisted = wishlistIds.contains(product.id);
                        return GestureDetector(
                          onTap: () {
                            if (!requireAuth(
                              context,
                              ref,
                              message: 'Please login to add to wishlist',
                              navigate: false,
                            ))
                              return;
                            ref
                                .read(wishlistIdsProvider.notifier)
                                .toggleWishlist(product.id);
                          },
                          child: Container(
                            width: 28,
                            height: 28,
                            decoration: BoxDecoration(
                              color: isWishlisted
                                  ? const Color(0xFF2E338E)
                                  : Colors.white.withValues(alpha: 0.8),
                              borderRadius: BorderRadius.circular(6),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.1),
                                  blurRadius: 6,
                                ),
                              ],
                            ),
                            child: Icon(
                              isWishlisted
                                  ? Icons.favorite
                                  : Icons.favorite_border,
                              size: 14,
                              color: isWishlisted
                                  ? Colors.white
                                  : Colors.grey.shade400,
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Product Info — p-2 flex-col items-center text-center gap-0.5
          Padding(
            padding: const EdgeInsets.all(8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  name.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    color: Color(0xFF111827),
                    letterSpacing: -0.3,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 2), // gap-0.5
                // Price display — flex-col on mobile, centered
                Text(
                  '₹${price.toStringAsFixed(0)}',
                  style: const TextStyle(
                    fontWeight: FontWeight.w900,
                    fontSize: 13,
                    color: Color(0xFF111827),
                  ),
                ),
                if (originalPrice != null && originalPrice > price) ...[
                  const SizedBox(height: 2), // gap-0.5
                  Text(
                    '₹${originalPrice.toStringAsFixed(0)}',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w500,
                      color: Colors.grey.shade400,
                      decoration: TextDecoration.lineThrough,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBadge(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(4),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurRadius: 4),
        ],
      ),
      child: Text(
        text,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 7,
          fontWeight: FontWeight.w900,
          letterSpacing: 1.2,
        ),
      ),
    );
  }
}
