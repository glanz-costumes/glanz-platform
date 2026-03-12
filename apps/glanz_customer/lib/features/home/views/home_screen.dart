import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../products/views/products_screen.dart';
import '../../products/widgets/product_grid_section.dart';
import '../controllers/home_controller.dart';
import '../models/home_models.dart';
import '../widgets/bulk_order_section.dart';
import '../widgets/category_icons_row.dart';
import '../widgets/final_cta_section.dart';
import '../widgets/gender_highlight_card.dart';
import '../widgets/hero_carousel.dart';
import '../widgets/recommended_section.dart';
import '../widgets/trust_badges.dart';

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
          HeroCarousel(banners: data.banners),
          const SizedBox(height: 16),
          const CategoryIconsRow(),

          // "Shop by Category" centered header matching web
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: Column(
              children: [
                const Text(
                  'Shop by Category',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    color: Color(0xFF111827),
                    letterSpacing: -0.5,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'CURATED STYLE DIRECTIONS',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    color: Colors.grey.shade500,
                    letterSpacing: 3.0,
                  ),
                ),
              ],
            ),
          ),

          // Divider + Gender Highlight Cards (3-col grid)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
            child: Column(
              children: [
                Divider(color: Colors.grey.shade50, height: 1),
                const SizedBox(height: 20),
                Row(
                  children: [
                    Expanded(
                      child: GenderHighlightCard(
                        title: 'Men',
                        type: 'male',
                        label: 'TRENDING',
                        onTap: () => context.pushNamed(
                          ProductsScreen.routeName,
                          queryParameters: {'gender': 'male'},
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: GenderHighlightCard(
                        title: 'Women',
                        type: 'female',
                        label: 'PREMIUM',
                        onTap: () => context.pushNamed(
                          ProductsScreen.routeName,
                          queryParameters: {'gender': 'female'},
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: GenderHighlightCard(
                        title: 'Kids',
                        type: 'child',
                        label: 'PLAYFUL',
                        onTap: () => context.pushNamed(
                          ProductsScreen.routeName,
                          queryParameters: {'gender': 'child'},
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          if (data.promotions.isNotEmpty)
            _SectionSpacing(
              title: 'Special Deals',
              subtitle: 'Amazing offers just for you',
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.grey.shade50.withValues(alpha: 0.5),
                  Colors.white,
                ],
              ),
              child: ProductGridSection(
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
                        primaryImageUrl: p.displayImageUrl,
                        imageUrls: p.imageUrls,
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
          // Recently Viewed (matches website position 3.5)
          Consumer(
            builder: (context, ref, _) {
              final recentlyViewed = ref.watch(recentlyViewedHomeProvider);
              return recentlyViewed.when(
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
                data: (products) {
                  if (products.isEmpty) return const SizedBox.shrink();
                  return _SectionSpacing(
                    title: 'Recently Viewed',
                    subtitle: 'Continue your shopping journey',
                    child: ProductGridSection(products: products),
                  );
                },
              );
            },
          ),
          if (data.featuredProducts.isNotEmpty)
            _SectionSpacing(
              title: 'Featured Products',
              subtitle: 'Hand-picked just for you',
              child: ProductGridSection(products: data.featuredProducts),
            ),
          if (data.trendingProducts.isNotEmpty)
            _SectionSpacing(
              title: 'Trending Now',
              subtitle: 'Popular with customers',
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.grey.shade50.withValues(alpha: 0.5),
                  Colors.white,
                ],
              ),
              child: ProductGridSection(products: data.trendingProducts),
            ),
          if (data.newArrivals.isNotEmpty)
            _SectionSpacing(
              title: 'New Arrivals',
              subtitle: 'Latest in our collection',
              child: ProductGridSection(products: data.newArrivals),
            ),

          Consumer(
            builder: (context, ref, _) {
              final recommended = ref.watch(recommendedProductsProvider);
              return recommended.when(
                loading: () => const SizedBox.shrink(),
                error: (_, __) => const SizedBox.shrink(),
                data: (products) {
                  if (products.isEmpty) return const SizedBox.shrink();
                  return _SectionSpacing(
                    title: 'Picked For You',
                    subtitle: 'Based on your browsing history',
                    child: ProductGridSection(products: products),
                  );
                },
              );
            },
          ),

          if (data.topReviews.isNotEmpty)
            _SectionSpacing(
              title: 'What Our Customers Say',
              subtitle: 'Real experiences from our community',
              child: _ReviewsList(reviews: data.topReviews),
            ),

          if (data.bestSellers.isNotEmpty)
            _SectionSpacing(
              title: 'Best Sellers',
              subtitle: 'Most loved costumes',
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.white,
                  Colors.grey.shade50.withValues(alpha: 0.5),
                ],
              ),
              child: ProductGridSection(products: data.bestSellers),
            ),

          const BulkOrderSection(),
          const TrustBadges(),
          const SizedBox(height: 8),
          const FinalCTASection(),
        ],
      ),
    );
  }
}

// HeroSection was replaced by HeroCarousel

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
    this.gradient,
    required this.child,
  });

  final String title;
  final String? subtitle;
  final Gradient? gradient;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    // Web: All section headers are now centered with font-black + tracking-tight
    // Subtitles: text-[10px] font-black uppercase tracking-[0.2em]
    return Container(
      padding: const EdgeInsets.only(top: 8, bottom: 16),
      decoration: BoxDecoration(gradient: gradient),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              children: [
                Text(
                  title,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    color: Color(0xFF111827), // gray-900
                    letterSpacing: -0.5,
                    height: 1.2,
                  ),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    subtitle!.toUpperCase(),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      color: Colors.grey.shade500,
                      letterSpacing: 3.0,
                    ),
                  ),
                ],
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
    return const SingleChildScrollView(
      physics: NeverScrollableScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Banner Skeleton
          Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: ImageSkeleton(height: 180, borderRadius: 24),
          ),

          // Category Icons Skeleton
          Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: SizedBox(height: 100, child: _CategoryRowSkeleton()),
          ),

          // Shop by Category Header
          _SectionHeaderSkeleton(),

          // Gender Row Skeleton
          Padding(
            padding: EdgeInsets.fromLTRB(16, 20, 16, 20),
            child: _GenderRowSkeleton(),
          ),

          // Sections match HomeContent order
          _SectionHeaderSkeleton(hasSubtitle: true),
          _ProductRowSkeleton(),
          SizedBox(height: 24),

          _SectionHeaderSkeleton(hasSubtitle: true),
          _ProductRowSkeleton(),
          SizedBox(height: 24),

          _SectionHeaderSkeleton(hasSubtitle: true),
          _ProductRowSkeleton(),
          SizedBox(height: 24),
        ],
      ),
    );
  }
}

class _SectionHeaderSkeleton extends StatelessWidget {
  const _SectionHeaderSkeleton({this.hasSubtitle = false});
  final bool hasSubtitle;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Column(
        children: [
          const TextSkeleton(width: 180, height: 24),
          if (hasSubtitle) ...[
            const SizedBox(height: 8),
            const TextSkeleton(width: 120, height: 10),
          ],
        ],
      ),
    );
  }
}

class _CategoryRowSkeleton extends StatelessWidget {
  const _CategoryRowSkeleton();

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      itemCount: 5,
      itemBuilder: (context, index) => const Padding(
        padding: EdgeInsets.only(right: 20),
        child: Column(
          children: [
            ImageSkeleton(width: 56, height: 56, borderRadius: 16),
            SizedBox(height: 8),
            TextSkeleton(width: 40, height: 12),
          ],
        ),
      ),
    );
  }
}

class _GenderRowSkeleton extends StatelessWidget {
  const _GenderRowSkeleton();

  @override
  Widget build(BuildContext context) {
    return const Row(
      children: [
        Expanded(child: ImageSkeleton(height: 120, borderRadius: 12)),
        SizedBox(width: 10),
        Expanded(child: ImageSkeleton(height: 120, borderRadius: 12)),
        SizedBox(width: 10),
        Expanded(child: ImageSkeleton(height: 120, borderRadius: 12)),
      ],
    );
  }
}

class _ProductRowSkeleton extends StatelessWidget {
  const _ProductRowSkeleton();

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.of(context).size.width;
    final cardWidth = screenWidth * 0.42;
    return SizedBox(
      height: cardWidth * 1.85,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: 3,
        separatorBuilder: (context, index) => const SizedBox(width: 10),
        itemBuilder: (context, index) => SizedBox(
          width: cardWidth,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              AspectRatio(
                aspectRatio: 3 / 4,
                child: ImageSkeleton(borderRadius: 12),
              ),
              const SizedBox(height: 12),
              const TextSkeleton(width: 100, height: 14),
              const SizedBox(height: 8),
              const TextSkeleton(width: 60, height: 14),
            ],
          ),
        ),
      ),
    );
  }
}
