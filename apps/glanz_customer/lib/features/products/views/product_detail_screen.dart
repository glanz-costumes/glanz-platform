import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../home/models/home_models.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  const ProductDetailScreen({super.key, required this.product});

  final ProductWithVariants product;

  static const routeName = 'product-detail';

  @override
  ConsumerState<ProductDetailScreen> createState() =>
      _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  ProductVariant? _selectedVariant;

  @override
  void initState() {
    super.initState();
    // Auto-select first available variant if any
    if (widget.product.variants.isNotEmpty) {
      _selectedVariant = widget.product.variants.firstWhere(
        (v) => v.isAvailable && v.stockQuantity > 0,
        orElse: () => widget.product.variants.first,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final product = widget.product;
    final price = _selectedVariant?.price ?? product.basePrice;
    final allImages = [
      if (product.primaryImageUrl != null) product.primaryImageUrl!,
      ...product.imageUrls,
    ];

    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          CustomScrollView(
            slivers: [
              SliverAppBar(
                pinned: true,
                expandedHeight: 450,
                backgroundColor: Colors.white,
                flexibleSpace: FlexibleSpaceBar(
                  background: allImages.isNotEmpty
                      ? PageView.builder(
                          itemCount: allImages.length,
                          itemBuilder: (context, index) {
                            return _GalleryImageItem(
                              imageUrl: allImages[index],
                            );
                          },
                        )
                      : Container(
                          color: Colors.grey.shade100,
                          child: const Icon(
                            Icons.shopping_bag_outlined,
                            size: 80,
                            color: Colors.grey,
                          ),
                        ),
                ),
                leading: Padding(
                  padding: const EdgeInsets.all(8.0),
                  child: CircleAvatar(
                    backgroundColor: Colors.white.withValues(alpha: 0.8),
                    child: const BackButton(color: Colors.black87),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  product.name,
                                  style: Theme.of(context)
                                      .textTheme
                                      .headlineSmall
                                      ?.copyWith(fontWeight: FontWeight.bold),
                                ),
                                if (product.category != null) ...[
                                  const SizedBox(height: 4),
                                  Text(
                                    product.category!.name,
                                    style: Theme.of(context)
                                        .textTheme
                                        .bodyMedium
                                        ?.copyWith(color: Colors.grey),
                                  ),
                                ],
                              ],
                            ),
                          ),
                          Text(
                            '₹${price.toStringAsFixed(0)}',
                            style: Theme.of(context).textTheme.headlineSmall
                                ?.copyWith(
                                  fontWeight: FontWeight.bold,
                                  color: Theme.of(context).primaryColor,
                                ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 24),
                      if (product.description != null) ...[
                        Text(
                          'Description',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          product.description!,
                          style: Theme.of(context).textTheme.bodyLarge
                              ?.copyWith(color: Colors.black87, height: 1.5),
                        ),
                        const SizedBox(height: 24),
                      ],
                      if (product.variants.isNotEmpty) ...[
                        Text(
                          'Select Variant',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: product.variants.map((variant) {
                            final isSelected =
                                _selectedVariant?.id == variant.id;
                            final isOutOfStock =
                                variant.stockQuantity <= 0 ||
                                !variant.isAvailable;

                            return ChoiceChip(
                              label: Text(
                                '${variant.color ?? ""}${variant.color != null && variant.size != null ? " / " : ""}${variant.size ?? ""}',
                              ),
                              selected: isSelected,
                              onSelected: isOutOfStock
                                  ? null
                                  : (selected) {
                                      if (selected) {
                                        setState(() {
                                          _selectedVariant = variant;
                                        });
                                      }
                                    },
                              selectedColor: Theme.of(
                                context,
                              ).primaryColor.withValues(alpha: 0.1),
                              labelStyle: TextStyle(
                                color: isSelected
                                    ? Theme.of(context).primaryColor
                                    : (isOutOfStock
                                          ? Colors.grey
                                          : Colors.black87),
                                fontWeight: isSelected
                                    ? FontWeight.bold
                                    : FontWeight.normal,
                              ),
                            );
                          }).toList(),
                        ),
                      ],
                      const SizedBox(height: 100), // Space for bottom button
                    ],
                  ),
                ),
              ),
            ],
          ),
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
              decoration: const BoxDecoration(color: Colors.white),
              child: ElevatedButton(
                onPressed:
                    (_selectedVariant != null &&
                        _selectedVariant!.stockQuantity > 0 &&
                        _selectedVariant!.isAvailable)
                    ? () {
                        ref
                            .read(cartControllerProvider.notifier)
                            .addItem(
                              variantId: _selectedVariant!.id,
                              quantity: 1,
                            );
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('${product.name} added to cart'),
                            action: SnackBarAction(
                              label: 'VIEW CART',
                              onPressed: () {
                                // Navigate to cart
                              },
                            ),
                          ),
                        );
                      }
                    : null,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Theme.of(context).primaryColor,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(double.infinity, 56),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  elevation: 0,
                ),
                child: Text(
                  (_selectedVariant != null &&
                          _selectedVariant!.stockQuantity > 0 &&
                          _selectedVariant!.isAvailable)
                      ? 'ADD TO CART'
                      : 'OUT OF STOCK',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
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

class _GalleryImageItem extends StatefulWidget {
  final String imageUrl;
  const _GalleryImageItem({required this.imageUrl});

  @override
  State<_GalleryImageItem> createState() => _GalleryImageItemState();
}

class _GalleryImageItemState extends State<_GalleryImageItem>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return CachedNetworkImage(
      imageUrl: widget.imageUrl,
      fit: BoxFit.cover,
      placeholder: (context, url) => const ImageSkeleton(borderRadius: 0),
      errorWidget: (context, url, error) => Container(
        color: Colors.grey.shade100,
        child: const Icon(
          Icons.broken_image_outlined,
          size: 48,
          color: Colors.grey,
        ),
      ),
    );
  }
}
