import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../products/views/vendor_store_screen.dart';
import '../controllers/cart_controller.dart';
import '../models/cart_models.dart';
import '../../../core/config/app_config.dart';

const _primary = Color(0xFF2E338E);
final _currencyFormat = NumberFormat('#,##,###', 'en_IN');

class CartScreen extends ConsumerWidget {
  const CartScreen({super.key});

  static const routeName = '/cart';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cartAsync = ref.watch(cartControllerProvider);

    return Scaffold(
      backgroundColor: Colors.white,
      body: cartAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, st) => Center(child: Text('Error: $err')),
        data: (cart) {
          if (cart == null || cart.items.isEmpty) {
            return _buildEmptyCart(context);
          }
          return _buildCartContent(context, ref, cart);
        },
      ),
    );
  }

  // ──── EMPTY CART ────
  Widget _buildEmptyCart(BuildContext context) {
    return SafeArea(
      child: Stack(
        children: [
          // Back Button
          Positioned(
            top: 8,
            left: 8,
            child: IconButton(
              icon: const Icon(Icons.arrow_back, color: Colors.black87),
              onPressed: () =>
                  context.canPop() ? context.pop() : context.go('/'),
            ),
          ),
          Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 96,
                    height: 96,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.grey.shade50,
                    ),
                    child: Icon(
                      Icons.shopping_bag_outlined,
                      size: 40,
                      color: Colors.grey.shade300,
                    ),
                  ),
                  const SizedBox(height: 32),
                  Text(
                    'Your cart is empty',
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 28,
                      fontWeight: FontWeight.w900,
                      color: Colors.grey.shade900,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    "Looks like you haven't added\nanything to your cart yet.",
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey.shade500,
                      height: 1.5,
                    ),
                  ),
                  const SizedBox(height: 32),
                  SizedBox(
                    height: 48,
                    child: FilledButton(
                      onPressed: () => context.go('/'),
                      style: FilledButton.styleFrom(
                        backgroundColor: _primary,
                        padding: const EdgeInsets.symmetric(horizontal: 32),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                        elevation: 4,
                        shadowColor: _primary.withValues(alpha: 0.3),
                      ),
                      child: const Text(
                        'Start Shopping',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ──── CART CONTENT ────
  Widget _buildCartContent(BuildContext context, WidgetRef ref, Cart cart) {
    final vendorGroups = cart.vendorGroups;

    return Column(
      children: [
        // Sticky header (matching web glassmorphism)
        _buildStickyHeader(context, cart.items.length),
        // Cart items list
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            itemCount: vendorGroups.length,
            itemBuilder: (context, index) {
              return _VendorGroupCard(group: vendorGroups[index]);
            },
          ),
        ),
        // Order Summary bottom panel
        _OrderSummaryPanel(cart: cart),
      ],
    );
  }

  Widget _buildStickyHeader(BuildContext context, int itemCount) {
    return SizedBox(
      width: double.infinity,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border(
            bottom: BorderSide(color: Colors.grey.shade200, width: 1),
          ),
        ),
        padding: EdgeInsets.fromLTRB(
          8,
          MediaQuery.of(context).padding.top + 8,
          16,
          16,
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            IconButton(
              icon: const Icon(Icons.arrow_back, color: Colors.black87),
              onPressed: () =>
                  context.canPop() ? context.pop() : context.go('/'),
            ),
            const SizedBox(width: 4),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  const SizedBox(height: 8),
                  Text(
                    'Shopping Cart',
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                      color: Colors.grey.shade900,
                      height: 1,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '$itemCount ${itemCount == 1 ? 'ITEM' : 'ITEMS'} SELECTED',
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      color: Colors.grey.shade500,
                      letterSpacing: 1.5,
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
}

// ────────────────────────────────────────────────────
// VENDOR GROUP CARD (matching web's grouped-by-seller)
// ────────────────────────────────────────────────────
class _VendorGroupCard extends StatelessWidget {
  const _VendorGroupCard({required this.group});

  final VendorGroup group;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: Colors.grey.shade100),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // Vendor header
          _buildVendorHeader(context),
          // Divider
          Divider(height: 1, color: Colors.grey.shade100),
          // Items
          ...group.items.map((item) => _CartItemTile(item: item)),
        ],
      ),
    );
  }

  Widget _buildVendorHeader(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      child: Row(
        children: [
          // Vendor info
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'SELLER',
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    color: Colors.grey.shade400,
                    letterSpacing: 1.5,
                  ),
                ),
                const SizedBox(height: 2),
                GestureDetector(
                  onTap: () {
                    context.pushNamed(
                      VendorStoreScreen.routeName,
                      extra: {
                        'vendorId': group.vendorId,
                        'vendorName': group.vendorName,
                      },
                    );
                  },
                  child: Row(
                    children: [
                      Flexible(
                        child: Text(
                          group.vendorName,
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w900,
                            color: _primary,
                          ),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 4),
                      Icon(Icons.arrow_forward_ios, size: 12, color: _primary),
                    ],
                  ),
                ),
              ],
            ),
          ),
          // Subtotal
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                'SUBTOTAL',
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  color: Colors.grey.shade400,
                  letterSpacing: 1.5,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                '₹${_currencyFormat.format(group.subtotal.round())}',
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w900,
                  color: _primary,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ────────────────────────────────────────────────────
// INDIVIDUAL CART ITEM (matching web's item layout)
// ────────────────────────────────────────────────────
class _CartItemTile extends ConsumerWidget {
  const _CartItemTile({required this.item});

  final CartItem item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final imageUrl = item.imageUrl;
    final compareAtPrice = item.variant?.compareAtPrice;
    final hasDiscount = compareAtPrice != null && compareAtPrice > item.price;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        border: Border(
          bottom: BorderSide(
            color: Colors.grey.shade100.withValues(alpha: 0.5),
          ),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Product image (portrait, matching web ~5:7)
          GestureDetector(
            onTap: () {
              final slug = item.product?.slug;
              if (slug != null) context.push('/product/$slug');
            },
            child: ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: Container(
                width: 80,
                height: 112,
                decoration: BoxDecoration(
                  color: Colors.grey.shade100,
                  border: Border.all(
                    color: Colors.grey.shade200.withValues(alpha: 0.5),
                  ),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: imageUrl != null
                    ? CachedNetworkImage(
                        imageUrl: imageUrl,
                        fit: BoxFit.cover,
                        placeholder: (_, _) => Center(
                          child: Container(
                            width: 24,
                            height: 24,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: _primary.withValues(alpha: 0.1),
                            ),
                          ),
                        ),
                        errorWidget: (_, _, _) => Icon(
                          Icons.shopping_bag_outlined,
                          color: Colors.grey.shade300,
                        ),
                      )
                    : Icon(
                        Icons.shopping_bag_outlined,
                        color: Colors.grey.shade300,
                      ),
              ),
            ),
          ),
          const SizedBox(width: 14),

          // Item details
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Name + Delete row
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          final slug = item.product?.slug;
                          if (slug != null) context.push('/product/$slug');
                        },
                        child: Text(
                          item.name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.playfairDisplay(
                            fontSize: 15,
                            fontWeight: FontWeight.w900,
                            color: Colors.grey.shade900,
                            height: 1.3,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    // Delete (trash icon matching web)
                    GestureDetector(
                      onTap: () => _showDeleteDialog(context, ref),
                      child: Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Icon(
                          Icons.delete_outline,
                          size: 18,
                          color: Colors.red.shade300,
                        ),
                      ),
                    ),
                  ],
                ),

                // Variant badges (matching web pill style)
                if (item.variant?.size != null ||
                    item.variant?.color != null) ...[
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      if (item.variant?.size != null)
                        _buildVariantBadge('Size', item.variant!.size!),
                      if (item.variant?.color != null)
                        _buildVariantBadge('Color', item.variant!.color!),
                    ],
                  ),
                ],

                const SizedBox(height: 14),

                // Bottom row: Quantity + Price
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    // Quantity stepper (matching web bordered style)
                    _buildQuantityStepper(ref),
                    // Price
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          '${item.quantity} x ₹${_currencyFormat.format(item.price.round())}',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: Colors.grey.shade500,
                            letterSpacing: 0.2,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '₹${_currencyFormat.format((item.price * item.quantity).round())}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: Colors.black87,
                            letterSpacing: -0.5,
                          ),
                        ),
                        if (hasDiscount)
                          Text(
                            '₹${_currencyFormat.format((compareAtPrice * item.quantity).round())}',
                            style: TextStyle(
                              fontSize: 10,
                              color: Colors.grey.shade400,
                              decoration: TextDecoration.lineThrough,
                              decorationColor: Colors.grey.shade300,
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVariantBadge(String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: _primary.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(6),
      ),
      child: RichText(
        text: TextSpan(
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w900,
            letterSpacing: 0.8,
            color: _primary.withValues(alpha: 0.7),
          ),
          children: [
            TextSpan(text: '${label.toUpperCase()}: '),
            TextSpan(
              text: value.toUpperCase(),
              style: const TextStyle(color: Colors.black87),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildQuantityStepper(WidgetRef ref) {
    return Container(
      height: 32,
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Minus
          InkWell(
            onTap: item.quantity > 1
                ? () => ref
                      .read(cartControllerProvider.notifier)
                      .updateQuantity(item.id, item.quantity - 1)
                : null,
            borderRadius: const BorderRadius.horizontal(
              left: Radius.circular(8),
            ),
            child: SizedBox(
              width: 32,
              height: 32,
              child: Icon(
                Icons.remove,
                size: 14,
                color: item.quantity > 1
                    ? Colors.grey.shade600
                    : Colors.grey.shade300,
              ),
            ),
          ),
          // Count
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              border: Border.symmetric(
                vertical: BorderSide(color: Colors.grey.shade100),
              ),
            ),
            alignment: Alignment.center,
            child: Text(
              '${item.quantity}',
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                color: Colors.black87,
              ),
            ),
          ),
          // Plus
          InkWell(
            onTap: () => ref
                .read(cartControllerProvider.notifier)
                .updateQuantity(item.id, item.quantity + 1),
            borderRadius: const BorderRadius.horizontal(
              right: Radius.circular(8),
            ),
            child: SizedBox(
              width: 32,
              height: 32,
              child: Icon(Icons.add, size: 14, color: Colors.grey.shade600),
            ),
          ),
        ],
      ),
    );
  }

  // Delete confirmation dialog (matching web)
  void _showDeleteDialog(BuildContext context, WidgetRef ref) {
    showDialog(
      context: context,
      builder: (dialogContext) => Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.red.shade50,
                ),
                child: Icon(
                  Icons.delete_outline,
                  size: 24,
                  color: Colors.red.shade500,
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'Remove Item?',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Are you sure you want to remove this item from your cart?',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(dialogContext),
                      style: OutlinedButton.styleFrom(
                        side: BorderSide(color: Colors.grey.shade300),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                      ),
                      child: const Text(
                        'Cancel',
                        style: TextStyle(color: Colors.black54),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      onPressed: () {
                        Navigator.pop(dialogContext);
                        ref
                            .read(cartControllerProvider.notifier)
                            .removeItem(item.id);
                      },
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.red.shade600,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        elevation: 4,
                        shadowColor: Colors.red.shade200,
                      ),
                      child: const Text('Remove'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ────────────────────────────────────────────────────
// ORDER SUMMARY PANEL (matching web's summary card)
// ────────────────────────────────────────────────────
class _OrderSummaryPanel extends ConsumerStatefulWidget {
  const _OrderSummaryPanel({required this.cart});

  final Cart cart;

  @override
  ConsumerState<_OrderSummaryPanel> createState() => _OrderSummaryPanelState();
}

class _OrderSummaryPanelState extends ConsumerState<_OrderSummaryPanel> {
  double? _shippingCharge;
  double? _freeShippingThreshold;
  bool _isLoadingSettings = false;

  @override
  void initState() {
    super.initState();
    _fetchVendorSettings();
  }

  @override
  void didUpdateWidget(_OrderSummaryPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.cart.items.firstOrNull?.product?.vendorId !=
        oldWidget.cart.items.firstOrNull?.product?.vendorId) {
      _fetchVendorSettings();
    }
  }

  Future<void> _fetchVendorSettings() async {
    final vendorId = widget.cart.items.firstOrNull?.product?.vendorId;
    if (vendorId == null) return;

    setState(() => _isLoadingSettings = true);

    try {
      final response = await Supabase.instance.client
          .from('vendors')
          .select('shipping_charge, free_shipping_threshold')
          .eq('id', vendorId)
          .single();

      if (mounted) {
        setState(() {
          _shippingCharge = (response['shipping_charge'] as num?)?.toDouble();
          _freeShippingThreshold = (response['free_shipping_threshold'] as num?)
              ?.toDouble();
          _isLoadingSettings = false;
        });
      }
    } catch (e) {
      debugPrint('Error fetching vendor settings: $e');
      if (mounted) setState(() => _isLoadingSettings = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final subtotal = widget.cart.calculatedTotal;
    final double freeShippingThreshold =
        _freeShippingThreshold ?? AppConfig.freeShippingThreshold;
    final double shippingCharge = _shippingCharge ?? AppConfig.shippingCharge;
    final bool freeShipping = subtotal > freeShippingThreshold || subtotal == 0;
    final double shipping = freeShipping ? 0 : shippingCharge;
    final double total = subtotal + shipping;

    return Container(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        border: Border(top: BorderSide(color: Colors.grey.shade100)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 20,
            offset: const Offset(0, -8),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Title
            Row(
              children: [
                Text(
                  'Order Summary',
                  style: GoogleFonts.playfairDisplay(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: Colors.grey.shade900,
                    letterSpacing: -0.3,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Subtotal row
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Subtotal',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                    color: Colors.grey.shade500,
                  ),
                ),
                Text(
                  '₹${_currencyFormat.format(subtotal.round())}',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),

            // Shipping row
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Shipping',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                    color: Colors.grey.shade500,
                  ),
                ),
                if (_isLoadingSettings)
                  const SizedBox(
                    width: 14,
                    height: 14,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: _primary,
                    ),
                  )
                else if (freeShipping)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      'FREE',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: Colors.green.shade600,
                        letterSpacing: 0.5,
                      ),
                    ),
                  )
                else
                  Text(
                    '₹${shippingCharge.round()}',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                      color: Colors.black87,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 16),

            // Total section (with divider)
            Container(
              padding: const EdgeInsets.only(top: 16),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: Colors.grey.shade100)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'TOTAL AMOUNT',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          color: Colors.grey.shade400,
                          letterSpacing: 1.2,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '₹${_currencyFormat.format(total.round())}',
                        style: const TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w900,
                          color: Colors.black87,
                          letterSpacing: -1,
                        ),
                      ),
                    ],
                  ),
                  // GST badge
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.green.shade50,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      'GST Included',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: Colors.green.shade600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Checkout button (matching web)
            SizedBox(
              width: double.infinity,
              height: 56,
              child: FilledButton(
                onPressed: () {
                  context.push('/checkout');
                },
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  elevation: 8,
                  shadowColor: _primary.withValues(alpha: 0.3),
                ),
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'PROCEED TO CHECKOUT',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 2,
                      ),
                    ),
                    SizedBox(width: 8),
                    Icon(Icons.arrow_forward, size: 18),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 10),

            // Security note (matching web)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.lock_outline, size: 14, color: Colors.grey.shade400),
                const SizedBox(width: 6),
                Text(
                  'Secure Checkout',
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade400),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
