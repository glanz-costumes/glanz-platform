import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:share_plus/share_plus.dart';

import '../../../core/utils/auth_guard.dart';
import '../../../core/widgets/shimmer_loading.dart';
import '../../auth/controllers/auth_controller.dart';
import '../../auth/views/sign_in_screen.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../cart/views/cart_screen.dart';
import '../../home/models/home_models.dart';
import '../../wishlist/controllers/wishlist_controller.dart';
import '../data/products_repository.dart';
import '../data/recently_viewed_service.dart';
import '../widgets/product_bottom_bar.dart';
import '../widgets/product_gallery.dart';
import '../widgets/product_horizontal_list.dart';
import '../widgets/reviews_section.dart';
import '../widgets/size_chart_sheet.dart';
import '../widgets/variant_selector.dart';
import '../widgets/write_review_sheet.dart';
import 'vendor_store_screen.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  const ProductDetailScreen({
    super.key,
    required this.product,
    this.initialColorId,
    this.initialVariantId,
  });

  final ProductWithVariants product;
  final String? initialColorId;
  final String? initialVariantId;

  static const routeName = 'product-detail';

  @override
  ConsumerState<ProductDetailScreen> createState() =>
      _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen>
    with SingleTickerProviderStateMixin {
  late ProductWithVariants _product;
  ProductVariant? _selectedVariant;
  bool _isLoadingFullDetails = false;
  int _quantity = 1;

  // Additional Data
  List<ProductReview> _reviews = [];
  List<ProductWithVariants> _vendorProducts = [];
  List<ProductWithVariants> _similarProducts = [];
  List<ProductWithVariants> _recentlyViewed = [];

  // Pulse animation for stock warning
  late final AnimationController _pulseController;
  late final Animation<double> _pulseAnimation;

  @override
  void initState() {
    super.initState();
    _product = widget.product;
    _initSelectedVariant();
    _fetchFullDetails();
    _trackAndLoadRecentlyViewed();

    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
    _pulseAnimation = Tween<double>(begin: 1.0, end: 0.4).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  void _initSelectedVariant() {
    // 1. Prioritize initialVariantId if provided
    if (widget.initialVariantId != null) {
      final v = widget.product.variants.cast<ProductVariant?>().firstWhere(
        (v) => v!.id == widget.initialVariantId,
        orElse: () => null,
      );
      if (v != null) {
        _selectedVariant = v;
        return;
      }
    }

    // 2. Then, prioritize initialColorId if provided
    if (widget.initialColorId != null) {
      final colorMatch = widget.product.productColors
          .cast<ProductColor?>()
          .firstWhere(
            (c) => c!.id == widget.initialColorId,
            orElse: () => null,
          );
      if (colorMatch != null) {
        final selectedColorName = colorMatch.colorName;
        // Try to find a variant with this color
        final v = widget.product.variants.cast<ProductVariant?>().firstWhere(
          (v) => v!.color == selectedColorName,
          orElse: () => null,
        );
        if (v != null) {
          _selectedVariant = v;
        }
        return;
      }
    }

    // 3. Fallback to existing logic if no initial IDs or they don't match
    if (_selectedVariant == null && _product.variants.isNotEmpty) {
      // Find the color shown on the product card (first color with images)
      String? displayedColor;
      for (final pc in _product.productColors) {
        if (pc.images.isNotEmpty) {
          displayedColor = pc.colorName;
          break;
        }
      }

      // Prefer an available variant matching the displayed color
      if (displayedColor != null) {
        final colorMatch = _product.variants.cast<ProductVariant?>().firstWhere(
          (v) =>
              v!.isAvailable &&
              v.stockQuantity > 0 &&
              v.color != null &&
              v.color!.toLowerCase() == displayedColor!.toLowerCase(),
          orElse: () => null,
        );
        if (colorMatch != null) {
          _selectedVariant = colorMatch;
          return;
        }
      }

      // Fallback: first available variant
      _selectedVariant = _product.variants.firstWhere(
        (v) => v.isAvailable && v.stockQuantity > 0,
        orElse: () => _product.variants.first,
      );
    }
  }

  Future<void> _fetchFullDetails() async {
    if (_product.slug.isEmpty) return;

    setState(() => _isLoadingFullDetails = true);

    try {
      final repo = ref.read(productsRepositoryProvider);

      final fullProduct = await repo.getProductBySlug(_product.slug);
      if (fullProduct != null && mounted) {
        setState(() {
          _product = fullProduct;
          // Re-select variant from full product data to get style/material
          if (_selectedVariant != null) {
            final updated = fullProduct.variants.firstWhere(
              (v) => v.id == _selectedVariant!.id,
              orElse: () => _selectedVariant!,
            );
            _selectedVariant = updated;
          } else {
            _initSelectedVariant();
          }
        });
      }

      final productId = _product.id;
      final vendorId = _product.vendorId;

      final results = await Future.wait<dynamic>([
        repo.getProductReviews(productId),
        if (vendorId != null)
          repo.getVendorProducts(vendorId: vendorId, excludeId: productId),
        if (_product.category?.id != null)
          repo.getRelatedProducts(
            categoryId: _product.category!.id,
            excludeId: productId,
          ),
      ]);

      if (mounted) {
        int idx = 0;
        setState(() {
          _reviews = results[idx++] as List<ProductReview>;
          if (vendorId != null) {
            _vendorProducts = results[idx++] as List<ProductWithVariants>;
          }
          if (_product.category?.id != null && idx < results.length) {
            _similarProducts = results[idx++] as List<ProductWithVariants>;
          }
        });
      }
    } catch (e, stack) {
      debugPrint('Error in _fetchFullDetails: $e');
      debugPrint(stack.toString());
    } finally {
      if (mounted) {
        setState(() => _isLoadingFullDetails = false);
        // Track again after full details are loaded to ensure rich data is stored
        _trackAndLoadRecentlyViewed();
      }
    }
  }

  Future<void> _trackAndLoadRecentlyViewed() async {
    // Determine the color ID to track based on selection
    String? trackColorId;
    if (_selectedVariant != null) {
      trackColorId = _selectedVariant!.colorId;
      // If colorId is missing in variant, find it by name in productColors
      if (trackColorId == null && _selectedVariant!.color != null) {
        final pc = _product.productColors.cast<ProductColor?>().firstWhere(
          (c) =>
              c?.colorName.toLowerCase() ==
              _selectedVariant!.color!.toLowerCase(),
          orElse: () => null,
        );
        trackColorId = pc?.id;
      }
    }

    // Track the current product view with preferred selection
    await RecentlyViewedService.trackView(
      _product.copyWith(
        preferredColorId: trackColorId,
        preferredVariantId: _selectedVariant?.id,
      ),
    );

    // Load recently viewed products (excluding current)
    final recent = await RecentlyViewedService.getRecentlyViewed(
      excludeSlug: _product.slug,
    );
    if (mounted) {
      setState(() => _recentlyViewed = recent);
    }
  }

  Future<void> _fetchReviews() async {
    try {
      final repo = ref.read(productsRepositoryProvider);
      final results = await repo.getProductReviews(_product.id);
      if (mounted) setState(() => _reviews = results);
    } catch (e) {
      debugPrint('Error fetching reviews: $e');
    }
  }

  bool get _isInCart {
    final cart = ref.read(cartControllerProvider).value;
    if (cart == null || _selectedVariant == null) return false;
    return cart.items.any((item) => item.variantId == _selectedVariant!.id);
  }

  Future<void> _addToCart({bool showMessage = true}) async {
    if (!requireAuth(
      context,
      ref,
      message: 'Please login to add items to bag',
    )) {
      return;
    }
    if (_selectedVariant == null) return;

    try {
      await ref
          .read(cartControllerProvider.notifier)
          .addItem(
            productId: _product.id,
            variantId: _selectedVariant!.id,
            quantity: _quantity,
          );

      if (mounted && showMessage) {
        final price = _product.basePrice;

        // Wipe the entire queue and current snackbar for instant feedback
        final messenger = ScaffoldMessenger.of(context);
        messenger.clearSnackBars();

        messenger.showSnackBar(
          SnackBar(
            content: Text('${_product.name} (₹${price.round()}) added to bag'),
            duration: const Duration(seconds: 1),
            behavior: SnackBarBehavior.floating,
            margin: const EdgeInsets.all(16),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
            action: SnackBarAction(
              label: 'VIEW BAG',
              onPressed: () => context.push(CartScreen.routeName),
            ),
          ),
        );

        // Manual fallback to ensure it is removed after 1.5 seconds if auto-dismiss fails
        Future.delayed(const Duration(milliseconds: 1500), () {
          if (mounted) {
            messenger.clearSnackBars();
          }
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to add to bag: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  void _buyNow() async {
    final isLoggedIn = ref.read(authControllerProvider).value != null;

    if (!isLoggedIn) {
      final result = await context.pushNamed(SignInScreen.routeName);
      if (result == true && mounted) {
        // User logged in, retry the action
        _buyNow();
      }
      return;
    }

    try {
      // Don't show "Added to bag" message since we're navigating to cart immediately
      await _addToCart(showMessage: false);
      if (mounted) context.pushNamed(CartScreen.routeName);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to proceed: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  void _shareProduct(String text) async {
    try {
      await Share.share(text);
    } catch (_) {
      // Fallback to clipboard if share fails
      await Clipboard.setData(ClipboardData(text: text));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Product link copied to clipboard!'),
            duration: Duration(seconds: 2),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final product = _product;

    // Use product.basePrice as the primary source of truth.
    // This ensures consistency with ProductCard and honors recent vendor updates.
    final price = product.basePrice > 0
        ? product.basePrice
        : (_selectedVariant?.price ?? 0);

    final vComparePrice = _selectedVariant?.compareAtPrice ?? 0;
    final compareAtPrice = (vComparePrice > 0)
        ? vComparePrice
        : product.compareAtPrice;

    final totalStock = product.variants.fold<int>(
      0,
      (sum, v) => sum + v.stockQuantity,
    );

    // If product has variants, stock depends on selection.
    // If no variants, it depends on totalStock.
    final bool isOutOfStock = product.variants.isNotEmpty
        ? (_selectedVariant == null || _selectedVariant!.stockQuantity <= 0)
        : totalStock == 0;

    final selectedStock = _selectedVariant?.stockQuantity ?? totalStock;
    final showStockWarning =
        !isOutOfStock && selectedStock > 0 && selectedStock <= 5;

    // Watch cart state for isInCart and loading
    final cartState = ref.watch(cartControllerProvider);
    final isInCart = _isInCart;
    final isCartLoading = cartState.isLoading;

    return Scaffold(
      backgroundColor: Colors.white,
      bottomNavigationBar: Consumer(
        builder: (context, ref, _) {
          final wishlistIds = ref.watch(wishlistIdsProvider);
          final isWishlisted = wishlistIds.contains(product.id);
          return ProductBottomBar(
            isOutOfStock: isOutOfStock,
            isInCart: isInCart,
            isWishlisted: isWishlisted,
            isLoading: isCartLoading,
            onAddToCart: _addToCart,
            onBuyNow: _buyNow,
            onGoToCart: () => context.push(CartScreen.routeName),
            onToggleWishlist: () {
              if (!requireAuth(
                context,
                ref,
                message: 'Please login to add to wishlist',
                navigate: false,
              ))
                return;
              ref.read(wishlistIdsProvider.notifier).toggleWishlist(product.id);
            },
          );
        },
      ),
      body: SafeArea(
        bottom: false,
        child: CustomScrollView(
          slivers: [
            // -- App bar (just back + share) --
            SliverAppBar(
              pinned: true,
              backgroundColor: Colors.white,
              surfaceTintColor: Colors.white,
              elevation: 0,
              leading: Padding(
                padding: const EdgeInsets.all(6),
                child: CircleAvatar(
                  backgroundColor: Colors.grey.shade100,
                  child: const BackButton(color: Colors.black87),
                ),
              ),
              actions: [
                Padding(
                  padding: const EdgeInsets.all(6),
                  child: CircleAvatar(
                    backgroundColor: Colors.grey.shade100,
                    child: IconButton(
                      icon: const Icon(
                        Icons.share_outlined,
                        color: Colors.black87,
                        size: 20,
                      ),
                      onPressed: () {
                        final url =
                            'https://glanzcostumes.com/products/${product.slug}';
                        final text =
                            'Check out ${product.name} on Glanz Costumes!\n$url';
                        // Use platform channel / url_launcher as fallback
                        _shareProduct(text);
                      },
                    ),
                  ),
                ),
              ],
            ),

            SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // -- GALLERY --
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                    child: ProductGallery(
                      product: product,
                      selectedColor: _selectedVariant?.color,
                    ),
                  ),

                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // -- PRODUCT NAME (web mobile: name first) --
                        Text(
                          product.name,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            height: 1.25,
                            color: Color(0xFF111827),
                          ),
                        ),
                        const SizedBox(height: 8),

                        // -- RATING ROW --
                        _buildRatingRow(product),

                        const SizedBox(height: 8),

                        // -- PRICE (matching web: ₹ separated, green OFF badge) --
                        _buildPriceSection(price, compareAtPrice),

                        // -- STOCK URGENCY --
                        if (showStockWarning) ...[
                          const SizedBox(height: 6),
                          FadeTransition(
                            opacity: _pulseAnimation,
                            child: Text(
                              'Only $selectedStock left in stock - order soon!',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: Colors.orange.shade600,
                              ),
                            ),
                          ),
                        ],

                        // -- ESTIMATED DELIVERY --
                        if (!isOutOfStock) ...[
                          const SizedBox(height: 16),
                          _buildDeliveryEstimate(),
                        ],

                        const SizedBox(height: 20),

                        // -- VARIANTS CARD (matching web bordered card) --
                        if (product.variants.isNotEmpty)
                          _buildVariantsCard(product),

                        const SizedBox(height: 24),

                        // -- DESCRIPTION CARD --
                        if (product.description != null &&
                            product.description!.isNotEmpty)
                          _buildDescriptionCard(product.description!),

                        // -- PRODUCT TAGS --
                        if (product.tags.isNotEmpty) ...[
                          const SizedBox(height: 16),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: product.tags.map((tag) {
                              return ActionChip(
                                avatar: Icon(
                                  Icons.local_offer_outlined,
                                  size: 16,
                                  color: const Color(0xFF2E338E),
                                ),
                                label: Text(
                                  tag,
                                  style: const TextStyle(fontSize: 12),
                                ),
                                backgroundColor: const Color(
                                  0xFF2E338E,
                                ).withValues(alpha: 0.08),
                                side: BorderSide(
                                  color: const Color(
                                    0xFF2E338E,
                                  ).withValues(alpha: 0.2),
                                ),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                onPressed: () {
                                  context.push(
                                    '/categories/products?search=$tag',
                                  );
                                },
                              );
                            }).toList(),
                          ),
                        ],

                        const SizedBox(height: 24),

                        // -- REVIEWS --
                        ReviewsSection(
                          reviews: _reviews,
                          productId: product.id,
                          productName: product.name,
                          onViewAll: () {},
                          onWriteReview: () {
                            final user = ref.read(authControllerProvider).value;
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
                              if (success == true) _fetchReviews();
                            });
                          },
                        ),

                        const SizedBox(height: 28),

                        // -- VENDOR PRODUCTS --
                        if (_vendorProducts.isNotEmpty) ...[
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  'More from ${product.vendorName ?? "Seller"}',
                                  style: const TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFF111827),
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              GestureDetector(
                                onTap: () {
                                  context.pushNamed(
                                    VendorStoreScreen.routeName,
                                    extra: {
                                      'vendorId': product.vendorId,
                                      'vendorName':
                                          product.vendorName ?? 'Store',
                                    },
                                  );
                                },
                                child: const Text(
                                  'View All',
                                  style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w600,
                                    color: Color(0xFF2E338E),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          ProductHorizontalList(
                            products: _vendorProducts.take(3).toList(),
                          ),
                          const SizedBox(height: 28),
                        ],

                        // -- SIMILAR PRODUCTS (You May Also Like) --
                        if (_similarProducts.isNotEmpty) ...[
                          const Text(
                            'You May Also Like',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF111827),
                            ),
                          ),
                          const SizedBox(height: 14),
                          ProductHorizontalList(products: _similarProducts),
                          const SizedBox(height: 28),
                        ],

                        // -- RECENTLY VIEWED --
                        if (_recentlyViewed.isNotEmpty) ...[
                          const Text(
                            'Recently Viewed',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF111827),
                            ),
                          ),
                          const SizedBox(height: 14),
                          ProductHorizontalList(products: _recentlyViewed),
                          const SizedBox(height: 28),
                        ],

                        // Extra bottom spacing for bottom bar
                        const SizedBox(height: 80),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ---------- RATING ROW ----------
  Widget _buildRatingRow(ProductWithVariants product) {
    return Row(
      children: [
        Row(
          children: List.generate(5, (i) {
            return Icon(
              Icons.star_rounded,
              size: 14,
              color: i < (product.ratingAverage ?? 0).floor()
                  ? Colors.amber
                  : Colors.grey.shade200,
            );
          }),
        ),
        const SizedBox(width: 6),
        if ((product.ratingCount ?? 0) > 0)
          Text(
            '${product.ratingAverage!.toStringAsFixed(1)} • ${product.ratingCount} ${product.ratingCount == 1 ? 'Rating' : 'Ratings'}',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Colors.grey.shade600,
            ),
          )
        else
          Text(
            'No ratings yet',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
              color: Colors.grey.shade400,
            ),
          ),
      ],
    );
  }

  // ---------- PRICE SECTION (web-style) ----------
  Widget _buildPriceSection(double price, double? compareAtPrice) {
    final hasDiscount = compareAtPrice != null && compareAtPrice > price;
    final discountPct = hasDiscount
        ? ((compareAtPrice - price) / compareAtPrice * 100).round()
        : 0;

    return Wrap(
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 8,
      runSpacing: 6,
      children: [
        // ₹ + Price (separated like web)
        Row(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          children: [
            Text(
              '₹',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Colors.grey.shade700,
              ),
            ),
            Text(
              price.toStringAsFixed(0),
              style: const TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w700,
                color: Color(0xFF111827),
                letterSpacing: -0.5,
              ),
            ),
          ],
        ),

        // Original price + discount badge (green, matching web)
        if (hasDiscount)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: const Color(0xFFF0FDF4), // green-50
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: const Color(0xFFDCFCE7), // green-100
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '₹${compareAtPrice.toStringAsFixed(0)}',
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.grey.shade500,
                    decoration: TextDecoration.lineThrough,
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  '($discountPct% OFF)',
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF16A34A), // green-600
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  // ---------- DELIVERY ESTIMATE ----------
  Widget _buildDeliveryEstimate() {
    // Calculate estimated delivery: 5-7 business days from now
    DateTime addBusinessDays(DateTime from, int days) {
      var d = from;
      var added = 0;
      while (added < days) {
        d = d.add(const Duration(days: 1));
        if (d.weekday != DateTime.saturday && d.weekday != DateTime.sunday) {
          added++;
        }
      }
      return d;
    }

    final now = DateTime.now();
    final earliest = addBusinessDays(now, 5);
    final latest = addBusinessDays(now, 7);
    final fmt = DateFormat('MMM d');
    final range = '${fmt.format(earliest)} - ${fmt.format(latest)}';

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: const Color(0xFFF0FDF4),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFDCFCE7)),
      ),
      child: Row(
        children: [
          Icon(
            Icons.local_shipping_outlined,
            size: 20,
            color: Colors.green.shade700,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Estimated Delivery',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: Colors.green.shade800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  range,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Colors.green.shade900,
                  ),
                ),
              ],
            ),
          ),
          Icon(Icons.verified_outlined, size: 18, color: Colors.green.shade600),
        ],
      ),
    );
  }

  // ---------- VARIANTS CARD ----------
  Widget _buildVariantsCard(ProductWithVariants product) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(8),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header: Select Options + Size Chart
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Select Options',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF111827),
                    letterSpacing: 0.8,
                  ),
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
                        builder: (context) => SizeChartSheet(product: product),
                      );
                    },
                    icon: const Icon(Icons.straighten, size: 16),
                    label: const Text('Size Chart'),
                    style: TextButton.styleFrom(
                      foregroundColor: Colors.grey.shade600,
                      textStyle: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 16),

            // Variant Selector
            VariantSelector(
              variants: product.variants,
              selectedVariant: _selectedVariant,
              onVariantChanged: (variant) {
                setState(() {
                  _selectedVariant = variant;
                  _quantity = 1;
                });
                _trackAndLoadRecentlyViewed();
              },
              productColors: product.productColors,
              productImage: product.displayImageUrl,
            ),

            // Quantity Adjuster
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Container(
                padding: const EdgeInsets.only(top: 12),
                decoration: BoxDecoration(
                  border: Border(top: BorderSide(color: Colors.grey.shade100)),
                ),
                child: Row(
                  children: [
                    Text(
                      'Quantity:',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: Colors.grey.shade700,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Container(
                      height: 40,
                      decoration: BoxDecoration(
                        color: Colors.grey.shade50,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.grey.shade100),
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _quantityButton(
                            icon: Icons.remove,
                            onTap: _quantity > 1
                                ? () => setState(() => _quantity--)
                                : null,
                          ),
                          SizedBox(
                            width: 40,
                            child: Text(
                              '$_quantity',
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF111827),
                              ),
                            ),
                          ),
                          _quantityButton(
                            icon: Icons.add,
                            onTap: _quantity < selectedStock
                                ? () => setState(() => _quantity++)
                                : () {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: Text(
                                          'Only $selectedStock items available',
                                        ),
                                      ),
                                    );
                                  },
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  int get selectedStock => _selectedVariant?.stockQuantity ?? 0;

  Widget _quantityButton({
    required IconData icon,
    required VoidCallback? onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: SizedBox(
        width: 32,
        height: 32,
        child: Icon(
          icon,
          size: 18,
          color: onTap != null ? Colors.grey.shade500 : Colors.grey.shade300,
        ),
      ),
    );
  }

  // ---------- DESCRIPTION CARD ----------
  Widget _buildDescriptionCard(String description) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(8),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Product Details',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 12),
          _isLoadingFullDetails
              ? const TextSkeleton(width: double.infinity, height: 80)
              : Text(
                  description,
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.grey.shade700,
                    height: 1.6,
                  ),
                ),
        ],
      ),
    );
  }
}
