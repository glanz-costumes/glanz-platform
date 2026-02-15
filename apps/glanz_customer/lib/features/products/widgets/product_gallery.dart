import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../home/models/home_models.dart';

class ProductGallery extends StatefulWidget {
  const ProductGallery({super.key, required this.product});

  final ProductWithVariants product;

  @override
  State<ProductGallery> createState() => _ProductGalleryState();
}

class _ProductGalleryState extends State<ProductGallery> {
  late final PageController _pageController;
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  List<String> get _images {
    final images = <String>[];
    // Use displayImageUrl which has the proper fallback chain
    final displayUrl = widget.product.displayImageUrl;
    if (displayUrl != null) {
      images.add(displayUrl);
    }
    // Add other images, avoiding duplicates
    for (final img in widget.product.imageUrls) {
      if (!images.contains(img)) {
        images.add(img);
      }
    }
    return images;
  }

  @override
  Widget build(BuildContext context) {
    final images = _images;
    if (images.isEmpty) {
      return Container(
        height: 400,
        color: Colors.grey.shade100,
        child: const Center(
          child: Icon(Icons.image_not_supported, size: 64, color: Colors.grey),
        ),
      );
    }

    return Stack(
      children: [
        AspectRatio(
          aspectRatio: 3 / 4, // Standard fashion aspect ratio
          child: PageView.builder(
            controller: _pageController,
            onPageChanged: (index) {
              setState(() {
                _currentIndex = index;
              });
            },
            itemCount: images.length,
            itemBuilder: (context, index) {
              return GestureDetector(
                onTap: () {
                  // TODO: Open full screen gallery
                },
                child: CachedNetworkImage(
                  imageUrl: images[index],
                  fit: BoxFit.cover,
                  placeholder: (context, url) =>
                      const ImageSkeleton(borderRadius: 0),
                  errorWidget: (context, url, error) =>
                      const Center(child: Icon(Icons.error_outline)),
                ),
              );
            },
          ),
        ),
        if (images.length > 1)
          Positioned(
            bottom: 16,
            left: 0,
            right: 0,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(images.length, (index) {
                return Container(
                  width: 8,
                  height: 8,
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: _currentIndex == index
                        ? Colors.black.withValues(alpha: 0.8)
                        : Colors.black.withValues(alpha: 0.2),
                  ),
                );
              }),
            ),
          ),
      ],
    );
  }
}
