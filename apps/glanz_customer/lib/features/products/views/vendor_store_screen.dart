import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../home/models/home_models.dart';
import 'product_detail_screen.dart';

/// Vendor detail model matching web's vendor page data.
class VendorDetail {
  final String id;
  final String storeName;
  final String storeSlug;
  final String? description;
  final String? logoUrl;
  final String? bannerUrl;
  final double? ratingAverage;
  final int? ratingCount;
  final String? city;
  final String? state;
  final int totalProducts;
  final int totalOrders;

  const VendorDetail({
    required this.id,
    required this.storeName,
    required this.storeSlug,
    this.description,
    this.logoUrl,
    this.bannerUrl,
    this.ratingAverage,
    this.ratingCount,
    this.city,
    this.state,
    this.totalProducts = 0,
    this.totalOrders = 0,
  });

  factory VendorDetail.fromJson(Map<String, dynamic> json) {
    return VendorDetail(
      id: json['id'] as String,
      storeName: json['store_name'] as String? ?? '',
      storeSlug: json['store_slug'] as String? ?? '',
      description: json['description'] as String?,
      logoUrl: json['logo_url'] as String?,
      bannerUrl: json['banner_url'] as String?,
      ratingAverage: (json['rating_average'] as num?)?.toDouble(),
      ratingCount: (json['rating_count'] as num?)?.toInt(),
      city: json['city'] as String?,
      state: json['state'] as String?,
      totalProducts: (json['total_products'] as num?)?.toInt() ?? 0,
      totalOrders: (json['total_orders'] as num?)?.toInt() ?? 0,
    );
  }
}

const _primary = Color(0xFF2E338E);
const _productsPerPage = 20;

/// A display item for the grid — either a normal product or a color-split card.
class _ListingItem {
  final ProductWithVariants product;
  final ProductColor? color; // non-null for split_by_color items

  const _ListingItem({required this.product, this.color});

  String get id => color != null ? '${product.id}-${color!.id}' : product.id;

  String get displayName =>
      color != null ? '${product.name} - ${color!.colorName}' : product.name;

  String? get displayImage => color?.primaryImageUrl ?? product.displayImageUrl;

  double get price => product.variants.isNotEmpty
      ? product.variants.first.price
      : product.basePrice;

  double? get comparePrice => product.variants.isNotEmpty
      ? product.variants.first.compareAtPrice
      : product.compareAtPrice;
}

/// Vendor Store Screen — matching web's `/vendors/[slug]` page.
/// Shows vendor header (banner, logo, name, stats) + product grid.
class VendorStoreScreen extends ConsumerStatefulWidget {
  const VendorStoreScreen({
    super.key,
    required this.vendorId,
    required this.vendorName,
  });

  final String vendorId;
  final String vendorName;

  static const routeName = 'vendor-store';

  @override
  ConsumerState<VendorStoreScreen> createState() => _VendorStoreScreenState();
}

class _VendorStoreScreenState extends ConsumerState<VendorStoreScreen> {
  VendorDetail? _vendor;
  List<_ListingItem> _listings = [];
  bool _isLoading = true;
  bool _isLoadingMore = false;
  bool _hasMore = true;
  String? _cursor; // created_at of last fetched product
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _fetchVendorData();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
            _scrollController.position.maxScrollExtent - 400 &&
        !_isLoadingMore &&
        _hasMore) {
      _fetchMoreProducts();
    }
  }

  Future<void> _fetchVendorData() async {
    try {
      final client = Supabase.instance.client;

      // Fetch vendor details
      final vendorData = await client
          .from('vendors')
          .select(
            'id, store_name, store_slug, description, logo_url, banner_url, rating_average, rating_count, city, state, total_products, total_orders',
          )
          .eq('id', widget.vendorId)
          .eq('status', 'active')
          .maybeSingle();

      // Fetch first page of products
      final listings = await _fetchProducts();

      if (mounted) {
        setState(() {
          if (vendorData != null) {
            _vendor = VendorDetail.fromJson(vendorData);
          }
          _listings = listings;
          _isLoading = false;
        });
      }
    } catch (e) {
      debugPrint('Error fetching vendor data: $e');
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<List<_ListingItem>> _fetchProducts() async {
    final client = Supabase.instance.client;

    var query = client
        .from('products')
        .select(
          'id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, created_at, listing_mode, rating_average, rating_count, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order)), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size, style, material, image_url)',
        )
        .eq('is_active', true)
        .eq('is_deleted', false)
        .eq('vendor_id', widget.vendorId);

    if (_cursor != null) {
      query = query.lt('created_at', _cursor!);
    }

    final response = await query
        .order('created_at', ascending: false)
        .limit(_productsPerPage);

    final rawList = response as List;
    debugPrint(
      'VendorStore: fetched ${rawList.length} products, cursor=$_cursor, hasMore=$_hasMore',
    );

    if (rawList.isNotEmpty) {
      final lastCreatedAt = rawList.last['created_at'] as String?;
      if (lastCreatedAt != null) _cursor = lastCreatedAt;
    }
    if (rawList.length < _productsPerPage) {
      _hasMore = false;
    }

    // Format products for listing — split_by_color products expand to multiple items
    final items = <_ListingItem>[];
    for (final raw in rawList) {
      final json = raw as Map<String, dynamic>;
      final product = ProductWithVariants.fromJson(json);
      final listingMode = json['listing_mode'] as String?;

      if (listingMode == 'split_by_color' && product.productColors.length > 1) {
        for (final color in product.productColors) {
          items.add(_ListingItem(product: product, color: color));
        }
      } else {
        items.add(_ListingItem(product: product));
      }
    }
    return items;
  }

  Future<void> _fetchMoreProducts() async {
    if (_isLoadingMore || !_hasMore) return;
    setState(() => _isLoadingMore = true);

    try {
      final listings = await _fetchProducts();
      if (mounted) {
        setState(() {
          _listings.addAll(listings);
          _isLoadingMore = false;
        });
      }
    } catch (e) {
      debugPrint('Error fetching more products: $e');
      if (mounted) setState(() => _isLoadingMore = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: _primary))
          : CustomScrollView(
              controller: _scrollController,
              slivers: [
                // -- App Bar --
                SliverAppBar(
                  pinned: true,
                  backgroundColor: Colors.white,
                  surfaceTintColor: Colors.white,
                  elevation: 0,
                  title: Text(
                    _vendor?.storeName ?? widget.vendorName,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF111827),
                    ),
                  ),
                  leading: const BackButton(color: Colors.black87),
                ),

                // -- Vendor Header --
                SliverToBoxAdapter(child: _buildVendorHeader()),

                // -- Products Section Header --
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 24, 16, 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Explore Our Collection',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF111827),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Browse all premium products from ${_vendor?.storeName ?? widget.vendorName}',
                          style: TextStyle(
                            fontSize: 13,
                            color: Colors.grey.shade500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                // -- Products Grid --
                if (_listings.isEmpty)
                  const SliverToBoxAdapter(
                    child: Center(
                      child: Padding(
                        padding: EdgeInsets.all(40),
                        child: Text(
                          'No products found',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w500,
                            color: Colors.grey,
                          ),
                        ),
                      ),
                    ),
                  )
                else
                  SliverPadding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    sliver: SliverGrid(
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            childAspectRatio: 0.52,
                            crossAxisSpacing: 12,
                            mainAxisSpacing: 12,
                          ),
                      delegate: SliverChildBuilderDelegate((context, index) {
                        return _ListingGridCard(item: _listings[index]);
                      }, childCount: _listings.length),
                    ),
                  ),

                // -- Load More Indicator --
                if (_isLoadingMore)
                  const SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Center(
                        child: SizedBox(
                          width: 24,
                          height: 24,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: _primary,
                          ),
                        ),
                      ),
                    ),
                  ),

                const SliverToBoxAdapter(child: SizedBox(height: 32)),
              ],
            ),
    );
  }

  Widget _buildVendorHeader() {
    final vendor = _vendor;

    return Container(
      color: Colors.white,
      child: Column(
        children: [
          // Banner
          Container(
            height: 160,
            width: double.infinity,
            color: Colors.grey.shade100,
            child: vendor?.bannerUrl != null && vendor!.bannerUrl!.isNotEmpty
                ? CachedNetworkImage(
                    imageUrl: vendor.bannerUrl!,
                    fit: BoxFit.cover,
                    width: double.infinity,
                  )
                : Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          _primary.withValues(alpha: 0.1),
                          _primary.withValues(alpha: 0.05),
                          Colors.white,
                        ],
                      ),
                    ),
                  ),
          ),

          // Profile section
          Transform.translate(
            offset: const Offset(0, -32),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                children: [
                  // Logo
                  Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: Colors.grey.shade100),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.1),
                          blurRadius: 12,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(18),
                      child:
                          vendor?.logoUrl != null && vendor!.logoUrl!.isNotEmpty
                          ? CachedNetworkImage(
                              imageUrl: vendor.logoUrl!,
                              fit: BoxFit.contain,
                            )
                          : Center(
                              child: Text(
                                (vendor?.storeName ?? widget.vendorName)
                                    .substring(0, 1)
                                    .toUpperCase(),
                                style: const TextStyle(
                                  fontSize: 28,
                                  fontWeight: FontWeight.w900,
                                  color: _primary,
                                ),
                              ),
                            ),
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Store name + rating
                  Text(
                    vendor?.storeName ?? widget.vendorName,
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF111827),
                    ),
                    textAlign: TextAlign.center,
                  ),
                  if (vendor?.ratingAverage != null) ...[
                    const SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.green.shade50,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                vendor!.ratingAverage!.toStringAsFixed(1),
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: Colors.green.shade700,
                                ),
                              ),
                              const SizedBox(width: 2),
                              Icon(
                                Icons.star,
                                size: 12,
                                color: Colors.green.shade700,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '(${vendor.ratingCount ?? 0} reviews)',
                          style: TextStyle(
                            fontSize: 11,
                            color: Colors.grey.shade400,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 12),

                  // Stats row
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    alignment: WrapAlignment.center,
                    children: [
                      if (vendor?.city != null)
                        _buildStatChip(
                          Icons.location_on_outlined,
                          '${vendor!.city}, ${vendor.state ?? ''}',
                          Colors.grey,
                        ),
                      _buildStatChip(
                        Icons.inventory_2_outlined,
                        '${vendor?.totalProducts ?? 0} Products',
                        _primary,
                      ),
                      if (vendor != null && vendor.totalOrders > 0)
                        _buildStatChip(
                          Icons.access_time,
                          '${vendor.totalOrders}+ Orders',
                          Colors.grey.shade600,
                          bgColor: Colors.grey.shade50,
                        ),
                      _buildStatChip(
                        Icons.verified_outlined,
                        'Verified Store',
                        Colors.green.shade600,
                        bgColor: Colors.green.shade50,
                      ),
                    ],
                  ),

                  // Description
                  if (vendor?.description != null &&
                      vendor!.description!.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Text(
                      vendor.description!,
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade600,
                        height: 1.5,
                      ),
                      textAlign: TextAlign.center,
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatChip(
    IconData icon,
    String text,
    Color color, {
    Color? bgColor,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: bgColor ?? Colors.transparent,
        borderRadius: BorderRadius.circular(8),
        border: bgColor != null
            ? Border.all(color: Colors.grey.shade100)
            : null,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
          Text(
            text,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

/// Product card matching web's ProductCard design exactly.
/// 3:4 image with badges + centered text below.
class _ListingGridCard extends StatelessWidget {
  const _ListingGridCard({required this.item});

  final _ListingItem item;

  @override
  Widget build(BuildContext context) {
    final price = item.price;
    final comparePrice = item.comparePrice;
    final hasDiscount = comparePrice != null && comparePrice > price;

    final product = item.product;
    final totalStock = product.variants.fold<int>(
      0,
      (sum, v) => sum + v.stockQuantity,
    );
    final isOutOfStock = totalStock == 0;
    final isNew = DateTime.now().difference(product.createdAt).inDays <= 30;

    return GestureDetector(
      onTap: () {
        context.pushNamed(ProductDetailScreen.routeName, extra: item.product);
      },
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Image — aspect-[3/4] with badges
            AspectRatio(
              aspectRatio: 3 / 4,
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
                  fit: StackFit.expand,
                  children: [
                    // Product image
                    item.displayImage != null
                        ? CachedNetworkImage(
                            imageUrl: item.displayImage!,
                            fit: BoxFit.cover,
                            width: double.infinity,
                            height: double.infinity,
                          )
                        : const Center(
                            child: Icon(
                              Icons.shopping_bag_outlined,
                              size: 48,
                              color: Colors.grey,
                            ),
                          ),

                    // Rating badge — bottom-left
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

                    // Status badges — top-left (New / Out of Stock)
                    Positioned(
                      top: 6,
                      left: 6,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          if (isNew && !isOutOfStock)
                            _buildBadge('NEW', _primary),
                          if (isOutOfStock) ...[
                            if (isNew) const SizedBox(height: 4),
                            _buildBadge('OUT OF STOCK', Colors.grey.shade600),
                          ],
                        ],
                      ),
                    ),

                    // Wishlist button — top-right
                    Positioned(
                      top: 6,
                      right: 6,
                      child: Container(
                        width: 28,
                        height: 28,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.8),
                          borderRadius: BorderRadius.circular(6),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.1),
                              blurRadius: 6,
                            ),
                          ],
                        ),
                        child: Icon(
                          Icons.favorite_border,
                          size: 14,
                          color: Colors.grey.shade400,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Product info — centered text below image
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    // Name — uppercase, bold, single line, centered
                    Text(
                      item.displayName.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF111827),
                        letterSpacing: -0.3,
                        height: 1.2,
                      ),
                    ),
                    const SizedBox(height: 2),
                    // Current price
                    Text(
                      '₹${price.toStringAsFixed(0)}',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w900,
                        color: Color(0xFF111827),
                      ),
                    ),
                    // Original price (strikethrough)
                    if (hasDiscount) ...[
                      const SizedBox(height: 1),
                      Text(
                        '₹${comparePrice.toStringAsFixed(0)}',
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
            ),
          ],
        ),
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
