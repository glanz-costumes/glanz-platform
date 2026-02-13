import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../auth/controllers/auth_controller.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../cart/views/cart_screen.dart';
import '../../home/models/home_models.dart';
import '../controllers/products_controller.dart';
import '../widgets/product_bottom_bar.dart';
import '../widgets/product_gallery.dart';
import '../widgets/product_horizontal_list.dart';
import '../widgets/reviews_section.dart';
import '../widgets/size_chart_sheet.dart';
import '../widgets/write_review_sheet.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  const ProductDetailScreen({super.key, required this.product});

  final ProductWithVariants product;

  static const routeName = 'product-detail';

  @override
  ConsumerState<ProductDetailScreen> createState() =>
      _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  late ProductWithVariants _product;
  ProductVariant? _selectedVariant;
  bool _isLoadingFullDetails = false;

  // Additional Data
  List<ProductReview> _reviews = [];
  List<ProductWithVariants> _relatedProducts = [];
  List<ProductWithVariants> _vendorProducts = [];

  @override
  void initState() {
    super.initState();
    _product = widget.product;
    _initSelectedVariant();
    _fetchFullDetails();
  }

  void _initSelectedVariant() {
    if (_selectedVariant == null && _product.variants.isNotEmpty) {
      _selectedVariant = _product.variants.firstWhere(
        (v) => v.isAvailable && v.stockQuantity > 0,
        orElse: () => _product.variants.first,
      );
    }
  }

  Future<void> _fetchFullDetails() async {
    if (_product.slug.isEmpty) return;

    setState(() {
      _isLoadingFullDetails = true;
    });

    try {
      final repo = ref.read(productsRepositoryProvider);

      // 1. Fetch full product details
      final fullProduct = await repo.getProductBySlug(_product.slug);

      if (fullProduct != null && mounted) {
        setState(() {
          _product = fullProduct;
          // Re-evaluate selected variant if it was null or invalid
          if (_selectedVariant == null) {
            _initSelectedVariant();
          }
        });
      }

      // 2. Fetch related data in parallel (Reviews, Related, Vendor)
      // Use the updated product ID and category ID
      final productId = _product.id;
      final categoryId = _product.category?.id;
      final vendorId = _product.vendorId; // Now available in model

      final results = await Future.wait([
        repo.getProductReviews(productId),
        if (categoryId != null)
          repo.getRelatedProducts(categoryId: categoryId, excludeId: productId),
        if (vendorId != null)
          repo.getVendorProducts(vendorId: vendorId, excludeId: productId),
      ]);

      if (mounted) {
        setState(() {
          _reviews = results[0] as List<ProductReview>;
          if (categoryId != null) {
            _relatedProducts = results[1] as List<ProductWithVariants>;
          }
          if (vendorId != null) {
            // Index depends on whether categoryId was null.
            // Safer way: assign based on type or just check conditions again.
            // Since retrieval order is fixed in Future.wait list but optional items shift indices...
            // Actually, let's just make separate calls for clarity or manage indices.
            // Or use a helper. For now, simple logic:
            _vendorProducts = (results.last) as List<ProductWithVariants>;
            // Wait, if categoryId is null, results[1] is vendor products.
            // If categoryId is NOT null, results[2] is vendor products.
            // Let's correct this assignment logic.
          }
        });
      }
    } catch (e, stack) {
      debugPrint('Error in _fetchFullDetails: $e');
      debugPrint(stack.toString());
    } finally {
      if (mounted) {
        setState(() {
          _isLoadingFullDetails = false;
        });
      }
    }
  }

  Future<void> _fetchReviews() async {
    try {
      final repo = ref.read(productsRepositoryProvider);
      final results = await repo.getProductReviews(_product.id);
      if (mounted) {
        setState(() {
          _reviews = results;
        });
      }
    } catch (e) {
      debugPrint('Error fetching reviews: $e');
    }
  }

  void _addToCart() {
    if (_selectedVariant == null) return;

    ref
        .read(cartControllerProvider.notifier)
        .addItem(
          productId: _product.id,
          variantId: _selectedVariant!.id,
          quantity: 1,
        );

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('${_product.name} added to cart'),
        action: SnackBarAction(
          label: 'VIEW CART',
          onPressed: () => context.push(CartScreen.routeName),
        ),
      ),
    );
  }

  void _buyNow() {
    _addToCart();
    context.push(CartScreen.routeName);
  }

  @override
  Widget build(BuildContext context) {
    final product = _product;
    final price = _selectedVariant?.price ?? product.basePrice;

    final totalStock = product.variants.fold<int>(
      0,
      (sum, v) => sum + v.stockQuantity,
    );
    final isOutOfStock = totalStock == 0;

    // Calculate aspect ratio height for gallery
    final screenWidth = MediaQuery.of(context).size.width;
    final galleryHeight = screenWidth * (4 / 3);

    return Scaffold(
      backgroundColor: Colors.white,
      bottomNavigationBar: ProductBottomBar(
        price: price,
        isOutOfStock: isOutOfStock,
        onAddToCart: _addToCart,
        onBuyNow: _buyNow,
        onToggleWishlist: () {
          ScaffoldMessenger.of(
            context,
          ).showSnackBar(const SnackBar(content: Text('Wishlist coming soon')));
        },
      ),
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            expandedHeight: galleryHeight, // Match gallery aspect ratio
            backgroundColor: Colors.white,
            flexibleSpace: FlexibleSpaceBar(
              background: ProductGallery(product: product),
            ),
            leading: Padding(
              padding: const EdgeInsets.all(8.0),
              child: CircleAvatar(
                backgroundColor: Colors.white.withValues(alpha: 0.8),
                child: const BackButton(color: Colors.black87),
              ),
            ),
            actions: [
              Padding(
                padding: const EdgeInsets.all(8.0),
                child: CircleAvatar(
                  backgroundColor: Colors.white.withValues(alpha: 0.8),
                  child: IconButton(
                    icon: const Icon(
                      Icons.share_outlined,
                      color: Colors.black87,
                      size: 20,
                    ),
                    onPressed: () {},
                  ),
                ),
              ),
            ],
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Brand / Category
                  if (product.category != null)
                    Text(
                      product.category!.name.toUpperCase(),
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: Colors.grey,
                        letterSpacing: 1.2,
                      ),
                    ),
                  const SizedBox(height: 8),
                  // Rating Row (Always visible like Web)
                  Row(
                    children: [
                      Row(
                        children: List.generate(
                          5,
                          (i) => Icon(
                            Icons.star_rounded,
                            size: 14,
                            color: i < (product.ratingAverage ?? 0).floor()
                                ? Colors.amber
                                : Colors.grey.shade200,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      if ((product.ratingCount ?? 0) > 0)
                        Text(
                          '${product.ratingAverage!.toStringAsFixed(1)} • ${product.ratingCount} Reviews',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Colors.grey.shade600,
                          ),
                        )
                      else
                        Text(
                          'No reviews yet',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                            color: Colors.grey.shade400,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Title
                  Text(
                    product.name,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      height: 1.2,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Price and Rating Row
                  Row(
                    children: [
                      Text(
                        '₹${price.toStringAsFixed(0)}',
                        style: Theme.of(context).textTheme.headlineMedium
                            ?.copyWith(
                              fontWeight: FontWeight.bold,
                              color: Colors.black,
                            ),
                      ),
                      if (product.compareAtPrice != null &&
                          product.compareAtPrice! > price) ...[
                        const SizedBox(width: 12),
                        Text(
                          '₹${product.compareAtPrice!.toStringAsFixed(0)}',
                          style: TextStyle(
                            fontSize: 16,
                            decoration: TextDecoration.lineThrough,
                            color: Colors.grey.shade400,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.red.shade50,
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            '${((product.compareAtPrice! - price) / product.compareAtPrice! * 100).round()}% OFF',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: Colors.red.shade700,
                            ),
                          ),
                        ),
                      ],
                      const Spacer(),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Variants
                  if (product.variants.isNotEmpty) ...[
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Select Variant',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        if (product.sizeChartUrl != null ||
                            (product.sizeChartTable != null &&
                                product.sizeChartTable!.isNotEmpty))
                          TextButton.icon(
                            onPressed: () {
                              showModalBottomSheet(
                                context: context,
                                isScrollControlled: true,
                                backgroundColor: Colors.transparent,
                                builder: (context) =>
                                    SizeChartSheet(product: product),
                              );
                            },
                            icon: const Icon(Icons.straighten, size: 18),
                            label: const Text('Size Chart'),
                            style: TextButton.styleFrom(
                              foregroundColor: Colors.grey.shade700,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 12,
                      runSpacing: 12,
                      children: product.variants.map((variant) {
                        final isSelected = _selectedVariant?.id == variant.id;
                        final isVariantOutOfStock =
                            variant.stockQuantity <= 0 || !variant.isAvailable;
                        return ChoiceChip(
                          label: Text(
                            '${variant.color ?? ""}${variant.color != null && variant.size != null ? " / " : ""}${variant.size ?? ""}',
                          ),
                          selected: isSelected,
                          onSelected: isVariantOutOfStock
                              ? null
                              : (selected) {
                                  if (selected) {
                                    setState(() {
                                      _selectedVariant = variant;
                                    });
                                  }
                                },
                          // Customizing chip style
                          selectedColor: Colors.black,
                          backgroundColor: Colors.white,
                          disabledColor: Colors.grey.shade100,
                          labelStyle: TextStyle(
                            color: isSelected
                                ? Colors.white
                                : (isVariantOutOfStock
                                      ? Colors.grey
                                      : Colors.black),
                            fontWeight: isSelected
                                ? FontWeight.bold
                                : FontWeight.normal,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                            side: BorderSide(
                              color: isSelected
                                  ? Colors.black
                                  : Colors.grey.shade300,
                            ),
                          ),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 8,
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 32),
                  ],

                  // Description
                  Text(
                    'Description',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  if (_isLoadingFullDetails && product.description == null)
                    const TextSkeleton(width: double.infinity, height: 100)
                  else
                    Text(
                      product.description ?? 'No description available.',
                      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        color: Colors.grey.shade700,
                        height: 1.6,
                      ),
                    ),

                  const SizedBox(height: 32),
                  const Divider(),
                  const SizedBox(height: 32),

                  // Reviews
                  ReviewsSection(
                    reviews: _reviews,
                    productId: product.id,
                    productName: product.name,
                    onViewAll: () {
                      // Navigate to full reviews page - could be a future feature
                    },
                    onWriteReview: () {
                      final user = ref
                          .read(authControllerProvider)
                          .asData
                          ?.value;
                      if (user == null) {
                        context.push('/auth/sign-in');
                        return;
                      }

                      showModalBottomSheet(
                        context: context,
                        isScrollControlled: true,
                        backgroundColor: Colors.transparent,
                        builder: (context) => WriteReviewSheet(
                          productId: product.id,
                          productName: product.name,
                        ),
                      ).then((success) {
                        if (success == true) {
                          // Refresh reviews
                          _fetchReviews();
                        }
                      });
                    },
                  ),

                  const SizedBox(height: 32),

                  // Related Products
                  if (_relatedProducts.isNotEmpty) ...[
                    Text(
                      'You May Also Like',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    // ProductHorizontalList needs a constrained height or aspect ratio
                    // In HomeScreen it has a sized box. Let's rely on ProductHorizontalList's internal sizing
                    ProductHorizontalList(products: _relatedProducts),
                    const SizedBox(height: 32),
                  ],

                  // Vendor Products
                  if (_vendorProducts.isNotEmpty) ...[
                    Text(
                      'More From This Seller',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    ProductHorizontalList(products: _vendorProducts),
                    const SizedBox(height: 32),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
