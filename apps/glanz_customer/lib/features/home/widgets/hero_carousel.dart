import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../products/views/products_screen.dart';
import '../models/home_models.dart';

class HeroCarousel extends StatefulWidget {
  final List<BannerRow> banners;

  const HeroCarousel({super.key, required this.banners});

  @override
  State<HeroCarousel> createState() => _HeroCarouselState();
}

class _HeroCarouselState extends State<HeroCarousel> {
  final PageController _pageController = PageController();
  int _currentPage = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    if (widget.banners.length > 1) {
      _timer = Timer.periodic(const Duration(seconds: 8), (timer) {
        if (_pageController.hasClients) {
          final nextPage = (_currentPage + 1) % widget.banners.length;
          _pageController.animateToPage(
            nextPage,
            duration: const Duration(milliseconds: 700),
            curve: Curves.easeInOut,
          );
        }
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.banners.isEmpty) return const SizedBox.shrink();

    return Column(
      children: [
        AspectRatio(
          aspectRatio: 16 / 9,
          child: PageView.builder(
            controller: _pageController,
            onPageChanged: (index) {
              setState(() => _currentPage = index);
            },
            itemCount: widget.banners.length,
            itemBuilder: (context, index) {
              final banner = widget.banners[index];
              return _HeroBannerItem(banner: banner);
            },
          ),
        ),
        if (widget.banners.length > 1) ...[
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(
              widget.banners.length,
              (index) => Container(
                margin: const EdgeInsets.symmetric(horizontal: 4),
                width: _currentPage == index ? 24 : 8,
                height: 6,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(3),
                  color: _currentPage == index
                      ? Theme.of(context).primaryColor
                      : Colors.grey.shade300,
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _HeroBannerItem extends StatefulWidget {
  final BannerRow banner;
  const _HeroBannerItem({required this.banner});

  @override
  State<_HeroBannerItem> createState() => _HeroBannerItemState();
}

class _HeroBannerItemState extends State<_HeroBannerItem>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final banner = widget.banner;
    // Prefer mobile image, fall back to main image (matches web logic)
    final displayImageUrl = banner.mobileImageUrl ?? banner.imageUrl;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            gradient: displayImageUrl == null
                ? const LinearGradient(
                    colors: [Color(0xFF2E338E), Color(0xFF6C63FF)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  )
                : null,
          ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (displayImageUrl != null)
                CachedNetworkImage(
                  imageUrl: displayImageUrl,
                  fit: BoxFit.contain,
                  alignment: Alignment.center,
                  placeholder: (context, url) =>
                      const ImageSkeleton(borderRadius: 16),
                  errorWidget: (context, url, error) => Container(
                    color: const Color(0xFF2E338E),
                    child: const Center(
                      child: Icon(
                        Icons.broken_image_outlined,
                        color: Colors.white24,
                        size: 64,
                      ),
                    ),
                  ),
                ),
              // Gradient overlay for text readability (matches web)
              Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.bottomCenter,
                    end: Alignment.topCenter,
                    colors: [
                      Color(0xB3000000), // black/70
                      Color(0x66000000), // black/40
                      Color(0x1A000000), // black/10
                    ],
                  ),
                ),
              ),
              // Content positioned at bottom-left (matches web mobile layout)
              Positioned(
                bottom: 16,
                left: 16,
                right: 16,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      banner.title,
                      style: Theme.of(context).textTheme.headlineMedium
                          ?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            height: 1.2,
                            shadows: const [
                              Shadow(
                                offset: Offset(0, 2),
                                blurRadius: 8,
                                color: Color(0x80000000),
                              ),
                            ],
                          ),
                    ),
                    if (banner.subtitle != null) ...[
                      const SizedBox(height: 6),
                      Text(
                        banner.subtitle!,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: Colors.white.withValues(alpha: 0.95),
                          fontWeight: FontWeight.w500,
                          shadows: const [
                            Shadow(
                              offset: Offset(0, 2),
                              blurRadius: 4,
                              color: Color(0x80000000),
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (banner.buttonText != null) ...[
                      const SizedBox(height: 12),
                      ElevatedButton(
                        onPressed: () => _handleNavigation(context),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFF2E338E),
                          shape: const StadiumBorder(),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 20,
                            vertical: 10,
                          ),
                          elevation: 4,
                          shadowColor: Colors.black26,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              banner.buttonText!,
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                            const SizedBox(width: 6),
                            const Icon(Icons.arrow_forward, size: 16),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _handleNavigation(BuildContext context) {
    if (widget.banner.linkType == 'category' &&
        widget.banner.categorySlug != null) {
      context.push(
        '/categories/products?category=${widget.banner.categorySlug}',
      );
    } else if (widget.banner.linkType == 'product' &&
        widget.banner.productId != null) {
      context.push('/products?id=${widget.banner.productId}');
    } else if (widget.banner.linkType == 'external' &&
        widget.banner.linkUrl != null) {
      // External links handled via url_launcher if needed
      context.go(ProductsScreen.routeName);
    } else {
      context.go(ProductsScreen.routeName);
    }
  }
}
