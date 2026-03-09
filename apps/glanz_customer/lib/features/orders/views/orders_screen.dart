import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../controllers/orders_controller.dart';

const _primary = Color(0xFF2E338E);

class OrdersScreen extends ConsumerStatefulWidget {
  const OrdersScreen({super.key});

  static const routeName = 'orders';

  @override
  ConsumerState<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends ConsumerState<OrdersScreen> {
  String _searchQuery = '';
  final Set<String> _selectedStatuses = {};
  final _searchController = TextEditingController();

  static const _statusFilters = [
    {'label': 'Placed', 'value': 'placed'},
    {'label': 'On the way', 'value': 'shipped'},
    {'label': 'Delivered', 'value': 'delivered'},
    {'label': 'Cancelled', 'value': 'cancelled'},
    {'label': 'Returned', 'value': 'returned'},
    {'label': 'Failed', 'value': 'failed'},
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> _applyFilters(List<Map<String, dynamic>> items) {
    var filtered = items;

    // Status filter
    if (_selectedStatuses.isNotEmpty) {
      filtered = filtered.where((item) {
        final order = item['order'] as Map<String, dynamic>?;
        final status = (order?['status'] as String? ?? '').toLowerCase();
        return _selectedStatuses.contains(status);
      }).toList();
    }

    // Search filter
    if (_searchQuery.isNotEmpty) {
      final q = _searchQuery.toLowerCase();
      filtered = filtered.where((item) {
        final name = (item['product_name'] as String? ?? '').toLowerCase();
        return name.contains(q);
      }).toList();
    }

    return filtered;
  }

  void _toggleStatus(String status) {
    setState(() {
      if (_selectedStatuses.contains(status)) {
        _selectedStatuses.remove(status);
      } else {
        _selectedStatuses.add(status);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final itemsAsync = ref.watch(orderItemsProvider);

    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: itemsAsync.when(
        loading: () =>
            const Center(child: CircularProgressIndicator(color: _primary)),
        error: (err, _) => _buildErrorState(err),
        data: (items) {
          final filteredItems = _applyFilters(items);

          return RefreshIndicator(
            color: _primary,
            onRefresh: () => ref.read(orderItemsProvider.notifier).refresh(),
            child: CustomScrollView(
              slivers: [
                SliverToBoxAdapter(child: _buildHeader()),
                SliverToBoxAdapter(child: _buildSearchBar()),
                SliverToBoxAdapter(child: _buildFilterChips()),
                if (filteredItems.isEmpty)
                  SliverFillRemaining(child: _buildEmptyState())
                else
                  SliverPadding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                    sliver: SliverToBoxAdapter(
                      child: Container(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(color: Colors.grey.shade100),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          children: [
                            for (int i = 0; i < filteredItems.length; i++) ...[
                              if (i > 0)
                                Divider(height: 1, color: Colors.grey.shade100),
                              _OrderItemTile(item: filteredItems[i]),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildHeader() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'My Orders',
            style: GoogleFonts.playfairDisplay(
              fontSize: 28,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'TRACK AND MANAGE YOUR PURCHASES',
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.5,
              color: Colors.grey.shade400,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Container(
        height: 48,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.grey.shade100),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: TextField(
          controller: _searchController,
          onChanged: (v) => setState(() => _searchQuery = v),
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
          ),
          decoration: InputDecoration(
            hintText: 'SEARCH YOUR ORDERS...',
            hintStyle: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.5,
              color: Colors.grey.shade300,
            ),
            prefixIcon: Icon(
              LucideIcons.search,
              size: 18,
              color: Colors.grey.shade400,
            ),
            border: InputBorder.none,
            contentPadding: const EdgeInsets.symmetric(vertical: 14),
          ),
        ),
      ),
    );
  }

  Widget _buildFilterChips() {
    return SizedBox(
      height: 52,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        itemCount: _statusFilters.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final filter = _statusFilters[index];
          final isSelected = _selectedStatuses.contains(filter['value']);
          return GestureDetector(
            onTap: () => _toggleStatus(filter['value']!),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
              decoration: BoxDecoration(
                color: isSelected ? _primary : Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: isSelected ? _primary : Colors.grey.shade200,
                ),
              ),
              child: Center(
                child: Text(
                  filter['label']!,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: isSelected ? Colors.white : Colors.grey.shade600,
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              color: Colors.grey.shade50,
              shape: BoxShape.circle,
            ),
            child: Icon(
              LucideIcons.search,
              size: 28,
              color: Colors.grey.shade200,
            ),
          ),
          const SizedBox(height: 20),
          Text(
            'No orders found',
            style: GoogleFonts.playfairDisplay(
              fontSize: 24,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            "We couldn't find any orders matching your current filters.",
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 14, color: Colors.grey.shade500),
          ),
          const SizedBox(height: 24),
          SizedBox(
            height: 48,
            child: FilledButton(
              onPressed: () => context.go('/'),
              style: FilledButton.styleFrom(
                backgroundColor: _primary,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                padding: const EdgeInsets.symmetric(horizontal: 32),
              ),
              child: const Text(
                'Start Shopping',
                style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState(Object err) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.error_outline, size: 48, color: Colors.grey.shade400),
            const SizedBox(height: 12),
            Text(
              'Failed to load orders',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Colors.grey.shade600,
              ),
            ),
            const SizedBox(height: 16),
            TextButton(
              onPressed: () => ref.read(orderItemsProvider.notifier).refresh(),
              child: const Text(
                'Retry',
                style: TextStyle(color: _primary, fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
// Order Item Tile — matches web mobile order-item-card
// ─────────────────────────────────────────────────────────────

class _OrderItemTile extends StatelessWidget {
  const _OrderItemTile({required this.item});

  final Map<String, dynamic> item;

  @override
  Widget build(BuildContext context) {
    final order = item['order'] as Map<String, dynamic>?;
    final product = item['product'] as Map<String, dynamic>?;
    final variant = item['variant'] as Map<String, dynamic>?;
    final status = (order?['status'] as String? ?? 'pending').toLowerCase();
    final orderId =
        order?['id'] as String? ?? item['order_id'] as String? ?? '';

    // Resolve image: variant.image_url → product_image_url → product.primary_image_url → product.image_urls[0]
    final imageUrl = _resolveImage(item, product, variant);

    final productName = item['product_name'] as String? ?? 'Product';
    final unitPrice = (item['unit_price'] as num?)?.toDouble() ?? 0;
    final quantity = (item['quantity'] as num?)?.toInt() ?? 1;
    final price = unitPrice * quantity;
    final priceFormatted =
        '₹${NumberFormat('#,##,###', 'en_IN').format(price)}';

    final deliveredAt = order?['delivered_at'] != null
        ? DateTime.tryParse(order!['delivered_at'] as String)
        : null;
    final statusText = _getStatusText(status, deliveredAt);
    final statusColor = _getStatusColor(status);

    return InkWell(
      onTap: () {
        context.pushNamed('order-detail', pathParameters: {'orderId': orderId});
      },
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Product image
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.grey.shade100),
              ),
              clipBehavior: Clip.antiAlias,
              child: imageUrl != null
                  ? CachedNetworkImage(
                      imageUrl: imageUrl,
                      fit: BoxFit.cover,
                      placeholder: (_, __) => Icon(
                        Icons.image_outlined,
                        color: Colors.grey.shade300,
                        size: 24,
                      ),
                      errorWidget: (_, __, ___) => Icon(
                        Icons.image_outlined,
                        color: Colors.grey.shade300,
                        size: 24,
                      ),
                    )
                  : Icon(
                      Icons.image_outlined,
                      color: Colors.grey.shade300,
                      size: 24,
                    ),
            ),

            const SizedBox(width: 14),

            // Content
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    statusText.toUpperCase(),
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.5,
                      color: statusColor,
                      height: 1,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    productName,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF111827),
                      height: 1.3,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    priceFormatted,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF111827),
                      height: 1,
                    ),
                  ),
                ],
              ),
            ),

            // Chevron
            Padding(
              padding: const EdgeInsets.only(top: 28),
              child: Icon(
                LucideIcons.chevronRight,
                size: 20,
                color: Colors.grey.shade300,
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Resolve image matching web's resolveOrderItemImage utility.
  String? _resolveImage(
    Map<String, dynamic> item,
    Map<String, dynamic>? product,
    Map<String, dynamic>? variant,
  ) {
    // 1. Variant image_url (highest priority)
    final variantImage = variant?['image_url'] as String?;
    if (variantImage != null && variantImage.isNotEmpty) return variantImage;

    // 2. Color-specific gallery image (from product_colors)
    if (product != null) {
      final colorToMatch = variant?['color'] as String?;
      final productColors = product['product_colors'] as List<dynamic>?;

      if (colorToMatch != null && productColors != null) {
        for (final pc in productColors) {
          final colorMap = pc as Map<String, dynamic>;
          final colorName = (colorMap['color_name'] as String?)?.toLowerCase();
          if (colorName == colorToMatch.toLowerCase()) {
            final images = colorMap['product_color_images'] as List<dynamic>?;
            if (images != null && images.isNotEmpty) {
              // Sort by sort_order and take first
              final sorted = List<Map<String, dynamic>>.from(images)
                ..sort(
                  (a, b) => ((a['sort_order'] as num?) ?? 0).compareTo(
                    (b['sort_order'] as num?) ?? 0,
                  ),
                );
              final imgUrl = sorted.first['image_url'] as String?;
              if (imgUrl != null && imgUrl.isNotEmpty) return imgUrl;
            }
          }
        }
      }

      // 2b. If no color match, take any first color image
      if (productColors != null && productColors.isNotEmpty) {
        for (final pc in productColors) {
          final colorMap = pc as Map<String, dynamic>;
          final images = colorMap['product_color_images'] as List<dynamic>?;
          if (images != null && images.isNotEmpty) {
            final sorted = List<Map<String, dynamic>>.from(images)
              ..sort(
                (a, b) => ((a['sort_order'] as num?) ?? 0).compareTo(
                  (b['sort_order'] as num?) ?? 0,
                ),
              );
            final imgUrl = sorted.first['image_url'] as String?;
            if (imgUrl != null && imgUrl.isNotEmpty) return imgUrl;
          }
        }
      }
    }

    // 3. Snapshot from order_items table
    final snapshotImage = item['product_image_url'] as String?;
    if (snapshotImage != null && snapshotImage.isNotEmpty) return snapshotImage;

    // 4. Product primary_image_url
    if (product != null) {
      final primaryImage = product['primary_image_url'] as String?;
      if (primaryImage != null && primaryImage.isNotEmpty) return primaryImage;

      // 5. Product image_urls[0]
      final imageUrls = product['image_urls'] as List<dynamic>?;
      if (imageUrls != null && imageUrls.isNotEmpty) {
        final first = imageUrls.first as String?;
        if (first != null && first.isNotEmpty) return first;
      }
    }

    return null;
  }

  String _getStatusText(String status, DateTime? deliveredAt) {
    switch (status) {
      case 'placed':
        return 'Order Placed';
      case 'confirmed':
        return 'Order Confirmed';
      case 'packed':
        return 'Packed';
      case 'shipped':
        return 'Shipped';
      case 'out_for_delivery':
        return 'Out for Delivery';
      case 'delivered':
        if (deliveredAt != null) {
          return 'Delivered on ${DateFormat('MMM dd, yyyy').format(deliveredAt)}';
        }
        return 'Delivered';
      case 'cancelled':
        return 'Order Cancelled';
      case 'returned':
        return 'Returned';
      case 'pending':
        return 'Payment Pending';
      case 'failed':
        return 'Failed';
      default:
        return status;
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'delivered':
        return const Color(0xFF111827);
      case 'cancelled':
      case 'failed':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFF2563EB);
    }
  }
}
