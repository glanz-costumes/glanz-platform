import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../cart/views/cart_screen.dart';
import '../../products/views/product_detail_screen.dart';
import '../controllers/home_controller.dart';
import '../models/home_models.dart';
import '../widgets/bulk_order_section.dart';
import '../widgets/category_icons_row.dart';
import '../widgets/final_cta_section.dart';
import '../widgets/hero_carousel.dart';
import '../widgets/trust_badges.dart';
import '../widgets/visual_category_card.dart';

/// Home screen for the Glanz Customer Flutter app.
///
/// This mirrors the high-level layout from
/// `apps/web-customer/src/app/(main)/page.tsx` with
/// sections for hero, categories, promotions, featured,
/// trending, new arrivals, reviews, and vendors.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final homeAsync = ref.watch(homeControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Glanz Costumes'),
        centerTitle: true,
        actions: [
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
      body: homeAsync.when(
        loading: () => const _HomeLoadingSkeleton(),
        error: (err, _) => _ErrorView(
          message: 'Failed to load home data',
          onRetry: () =>
              ref.read(homeControllerProvider.notifier).refreshHome(),
        ),
        data: (data) => _HomeContent(data: data),
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(message),
          const SizedBox(height: 12),
          FilledButton(onPressed: onRetry, child: const Text('Retry')),
        ],
      ),
    );
  }
}

class _HomeContent extends ConsumerWidget {
  const _HomeContent({required this.data});

  final HomeData data;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return RefreshIndicator(
      onRefresh: () async {
        await ref.read(homeControllerProvider.notifier).refreshHome();
      },
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          const SizedBox(height: 16),
          HeroCarousel(banners: data.banners),
          const SizedBox(height: 24),
          const CategoryIconsRow(),
          _SectionSpacing(
            title: 'Shop by Collection',
            subtitle: 'Discover our curated premium collections',
            onViewAll: () {
              if (data.genderMinPrices.containsKey('male')) {
                context.push('/products?gender=male');
              } else {
                context.push('/categories');
              }
            },
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  VisualCategoryCard(
                    title: 'Men',
                    subtitle: 'CLASSIC',
                    imageUrl:
                        'https://images.unsplash.com/photo-1488161628813-04466f872be2',
                    badge: data.genderMinPrices['male'] != null
                        ? 'FROM ₹${data.genderMinPrices['male']!.toInt()}'
                        : 'NEW',
                    onTap: () => context.push('/products?gender=male'),
                  ),
                  const SizedBox(width: 16),
                  VisualCategoryCard(
                    title: 'Women',
                    subtitle: 'ELEGANT',
                    imageUrl:
                        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f',
                    badge: data.genderMinPrices['female'] != null
                        ? 'FROM ₹${data.genderMinPrices['female']!.toInt()}'
                        : 'NEW',
                    onTap: () => context.push('/products?gender=female'),
                  ),
                  const SizedBox(width: 16),
                  VisualCategoryCard(
                    title: 'Kids',
                    subtitle: 'PLAYFUL',
                    imageUrl:
                        'https://images.unsplash.com/photo-1519238263530-99bbe187c909',
                    badge: data.genderMinPrices['child'] != null
                        ? 'FROM ₹${data.genderMinPrices['child']!.toInt()}'
                        : 'NEW',
                    onTap: () => context.push('/products?gender=child'),
                  ),
                ],
              ),
            ),
          ),
          if (data.promotions.isNotEmpty)
            _SectionSpacing(
              title: 'Special Deals',
              subtitle: 'Amazing offers just for you',
              onViewAll: () => context.push('/products?deals=true'),
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.grey.shade50.withValues(alpha: 0.5),
                  Colors.white,
                ],
              ),
              child: _ProductHorizontalList(
                isPromotion: true,
                products: data.promotions
                    .expand((p) => p.products)
                    .map(
                      (p) => ProductWithVariants(
                        id: p.id,
                        name: p.name,
                        slug: p.slug,
                        basePrice: p.basePrice,
                        compareAtPrice: p.compareAtPrice,
                        primaryImageUrl: p.primaryImageUrl,
                        imageUrls: p.primaryImageUrl != null
                            ? [p.primaryImageUrl!]
                            : [],
                        createdAt: p.createdAt,
                        category: p.category,
                        ratingAverage: p.ratingAverage,
                        ratingCount: p.ratingCount,
                        variants: p.variants,
                      ),
                    )
                    .toList(),
              ),
            ),
          if (data.featuredProducts.isNotEmpty)
            _SectionSpacing(
              title: 'Featured Products',
              subtitle: 'Hand-picked just for you',
              onViewAll: () => context.push('/products?featured=true'),
              child: _ProductHorizontalList(products: data.featuredProducts),
            ),
          if (data.trendingProducts.isNotEmpty)
            _SectionSpacing(
              title: 'Trending Now',
              subtitle: 'Popular with customers',
              onViewAll: () => context.push('/products?trending=true'),
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.grey.shade50.withValues(alpha: 0.5),
                  Colors.white,
                ],
              ),
              child: _ProductHorizontalList(products: data.trendingProducts),
            ),
          if (data.newArrivals.isNotEmpty)
            _SectionSpacing(
              title: 'New Arrivals',
              subtitle: 'Latest in our collection',
              onViewAll: () => context.push('/products?sort=newest'),
              child: _ProductHorizontalList(products: data.newArrivals),
            ),
          if (data.topReviews.isNotEmpty)
            _SectionSpacing(
              title: 'Top Reviews',
              child: _ReviewsList(reviews: data.topReviews),
            ),
          if (data.bestSellers.isNotEmpty)
            _SectionSpacing(
              title: 'Best Sellers',
              subtitle: 'Most loved costumes',
              onViewAll: () => context.push('/products?sort=popularity'),
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.white,
                  Colors.grey.shade50.withValues(alpha: 0.5),
                ],
              ),
              child: _ProductHorizontalList(products: data.bestSellers),
            ),
          const BulkOrderSection(),
          const TrustBadges(),
          // Removed _SectionSpacing for Featured Vendors
          const SizedBox(height: 32),
          const FinalCTASection(),
        ],
      ),
    );
  }
}

// HeroSection was replaced by HeroCarousel

class _ProductHorizontalList extends StatelessWidget {
  const _ProductHorizontalList({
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
      height: 330, // Increased height to accommodate AspectRatio 4/5 + Details
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        cacheExtent: 1000,
        itemCount: products.length,
        separatorBuilder: (context, index) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          final product = products[index];
          return _ProductCard(product: product, isPromotion: isPromotion);
        },
      ),
    );
  }
}

class _ProductCard extends StatefulWidget {
  const _ProductCard({required this.product, this.isPromotion = false});
  final ProductWithVariants product;
  final bool isPromotion;

  @override
  State<_ProductCard> createState() => _ProductCardState();
}

class _ProductCardState extends State<_ProductCard>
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
      width: 180,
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
            aspectRatio: 4 / 5,
            child: Stack(
              children: [
                GestureDetector(
                  onTap: () {
                    context.goNamed(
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

class _ReviewsList extends StatelessWidget {
  const _ReviewsList({required this.reviews});

  final List<ReviewSummary> reviews;

  @override
  Widget build(BuildContext context) {
    if (reviews.isEmpty) {
      return const SizedBox.shrink();
    }

    return SizedBox(
      height: 220,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        clipBehavior: Clip.none,
        itemCount: reviews.length,
        separatorBuilder: (context, index) => const SizedBox(width: 16),
        itemBuilder: (context, index) {
          final review = reviews[index];
          return Container(
            width: 280,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.grey.shade100),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.03),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Star Rating
                Row(
                  children: List.generate(
                    5,
                    (i) => Icon(
                      Icons.star_rounded,
                      size: 16,
                      color: i < review.rating
                          ? Colors.amber
                          : Colors.grey.shade200,
                    ),
                  ),
                ),
                const SizedBox(height: 16),

                // Comment with Quote background
                Expanded(
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Positioned(
                        top: -8,
                        left: -8,
                        child: Icon(
                          Icons.format_quote_rounded,
                          size: 32,
                          color: Theme.of(
                            context,
                          ).primaryColor.withValues(alpha: 0.05),
                        ),
                      ),
                      Text(
                        '"${review.comment}"',
                        maxLines: 4,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 13,
                          height: 1.5,
                          fontStyle: FontStyle.italic,
                          color: Colors.grey.shade700,
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // User Info Footer
                Container(
                  padding: const EdgeInsets.only(top: 12),
                  decoration: BoxDecoration(
                    border: Border(top: BorderSide(color: Colors.grey.shade50)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: Theme.of(
                            context,
                          ).primaryColor.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: review.userAvatarUrl != null
                            ? CachedNetworkImage(
                                imageUrl: review.userAvatarUrl!,
                                fit: BoxFit.cover,
                                errorWidget: (context, url, error) =>
                                    _buildInitialFallback(review),
                              )
                            : _buildInitialFallback(review),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              review.userName ?? 'Verified Customer',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.bold,
                                color: Colors.black87,
                              ),
                            ),
                            if (review.productName != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 2),
                                child: Text(
                                  'Purchased: ${review.productName}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.bold,
                                    letterSpacing: 0.5,
                                    color: Colors.grey.shade400,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildInitialFallback(ReviewSummary review) {
    return Center(
      child: Text(
        (review.userName?.isNotEmpty == true)
            ? review.userName![0].toUpperCase()
            : 'U',
        style: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.bold,
          color: Color(0xFF2E338E),
        ),
      ),
    );
  }
}

// Vendors list removed from homepage

class _SectionSpacing extends StatelessWidget {
  const _SectionSpacing({
    required this.title,
    this.subtitle,
    this.onViewAll,
    this.gradient,
    required this.child,
  });

  final String title;
  final String? subtitle;
  final VoidCallback? onViewAll;
  final Gradient? gradient;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.only(top: 24, bottom: 24),
      decoration: BoxDecoration(gradient: gradient),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: Theme.of(context).textTheme.headlineSmall
                            ?.copyWith(
                              fontWeight: FontWeight.bold,
                              color: Colors.black87,
                            ),
                      ),
                      if (subtitle != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(color: Colors.grey.shade500),
                        ),
                      ],
                    ],
                  ),
                ),
                if (onViewAll != null)
                  TextButton(
                    onPressed: onViewAll,
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'See All',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.bold,
                            color: Theme.of(context).primaryColor,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Icon(
                          Icons.arrow_forward,
                          size: 14,
                          color: Theme.of(context).primaryColor,
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _HomeLoadingSkeleton extends StatelessWidget {
  const _HomeLoadingSkeleton();

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      physics: const NeverScrollableScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Banner Skeleton
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: ImageSkeleton(height: 180, borderRadius: 24),
          ),

          // Category Icons Skeleton
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 24),
            child: SizedBox(
              height: 100,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: 5,
                itemBuilder: (context, index) => const Padding(
                  padding: EdgeInsets.only(right: 20),
                  child: Column(
                    children: [
                      CircleSkeleton(size: 56),
                      SizedBox(height: 8),
                      TextSkeleton(width: 40, height: 12),
                    ],
                  ),
                ),
              ),
            ),
          ),

          // Category Cards Skeleton
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 16,
                mainAxisSpacing: 16,
                childAspectRatio: 0.8,
              ),
              itemCount: 2,
              itemBuilder: (context, index) =>
                  const ImageSkeleton(borderRadius: 16),
            ),
          ),

          const SizedBox(height: 32),

          // Product Row Skeleton
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                TextSkeleton(width: 150, height: 20),
                TextSkeleton(width: 60, height: 14),
              ],
            ),
          ),
          SizedBox(
            height: 280,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: 3,
              itemBuilder: (context, index) => Padding(
                padding: const EdgeInsets.only(right: 16),
                child: SizedBox(
                  width: 180,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Expanded(child: ImageSkeleton(borderRadius: 12)),
                      const SizedBox(height: 12),
                      const TextSkeleton(width: 140, height: 16),
                      const SizedBox(height: 8),
                      const TextSkeleton(width: 80, height: 14),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const TextSkeleton(width: 60, height: 18),
                          CircleSkeleton(size: 32),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
