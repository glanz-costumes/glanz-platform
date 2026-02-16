import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../cart/controllers/cart_controller.dart';
import '../controllers/orders_controller.dart';
import '../models/order_detail_models.dart';

const _primary = Color(0xFF2E338E);
const _deepIndigo = Color(0xFF312E81);
const _textDark = Color(0xFF111827);

/// Provider to fetch order detail by ID.
final orderDetailProvider = FutureProvider.family<OrderDetail, String>((
  ref,
  orderId,
) async {
  final repo = ref.read(orderRepositoryProvider);
  return repo.getOrderDetails(orderId);
});

class OrderDetailScreen extends ConsumerWidget {
  const OrderDetailScreen({super.key, required this.orderId});

  final String orderId;

  static const routeName = 'order-detail';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(orderDetailProvider(orderId));

    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: Text(
          'Order Details',
          style: GoogleFonts.playfairDisplay(
            fontWeight: FontWeight.w700,
            fontSize: 20,
            color: _deepIndigo,
          ),
        ),
        backgroundColor: Colors.white,
        foregroundColor: _textDark,
        elevation: 0,
        centerTitle: true,
        surfaceTintColor: Colors.transparent,
      ),
      body: detailAsync.when(
        loading: () =>
            const Center(child: CircularProgressIndicator(color: _primary)),
        error: (err, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: Colors.grey),
              const SizedBox(height: 12),
              Text(
                'Failed to load order',
                style: TextStyle(color: Colors.grey.shade600),
              ),
              const SizedBox(height: 16),
              TextButton(
                onPressed: () => ref.invalidate(orderDetailProvider(orderId)),
                child: const Text('Retry', style: TextStyle(color: _primary)),
              ),
            ],
          ),
        ),
        data: (order) => _OrderDetailContent(order: order),
      ),
    );
  }
}

class _OrderDetailContent extends ConsumerWidget {
  const _OrderDetailContent({required this.order});

  final OrderDetail order;

  bool get _isCancellable {
    final s = order.status.toLowerCase();
    return s == 'pending' || s == 'placed' || s == 'confirmed';
  }

  bool get _canReorder {
    final s = order.status.toLowerCase();
    return s == 'delivered' || s == 'cancelled' || s == 'returned';
  }

  bool get _canReturn {
    final s = order.status.toLowerCase();
    return s == 'delivered' && order.items.any((i) => !i.isReturned);
  }

  void _showCancelDialog(BuildContext context, WidgetRef ref) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Cancel Order'),
        content: const Text(
          'Are you sure you want to cancel this order? This action cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('No, Keep It'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.pop(ctx);
              try {
                await ref
                    .read(ordersControllerProvider.notifier)
                    .cancelOrder(order.id);
                ref.invalidate(orderDetailProvider(order.id));
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Order cancelled successfully'),
                      backgroundColor: Colors.green,
                    ),
                  );
                }
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Failed to cancel: $e'),
                      backgroundColor: Colors.red,
                    ),
                  );
                }
              }
            },
            style: FilledButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Yes, Cancel'),
          ),
        ],
      ),
    );
  }

  Future<void> _handleReorder(BuildContext context, WidgetRef ref) async {
    var addedCount = 0;
    for (final item in order.items) {
      try {
        await ref
            .read(cartControllerProvider.notifier)
            .addItem(
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            );
        addedCount++;
      } catch (_) {
        // Some items may be unavailable — skip silently
      }
    }

    if (!context.mounted) return;

    if (addedCount == 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Items are no longer available'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final partial = addedCount < order.items.length;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          partial
              ? '$addedCount of ${order.items.length} items added to cart'
              : 'All items added to cart',
        ),
        backgroundColor: Colors.green,
        action: SnackBarAction(
          label: 'VIEW CART',
          textColor: Colors.white,
          onPressed: () => context.go('/cart'),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ── Main content card (order header + items + summary) ──
          _buildMainCard(),
          const SizedBox(height: 16),

          // ── Status stepper ──
          _buildStatusStepper(),
          const SizedBox(height: 16),

          // ── Info grid: Shipping + Payment ──
          _buildShippingAndPayment(),
          const SizedBox(height: 16),

          // ── Tracking ──
          if (order.trackingNumber != null) ...[
            _buildTrackingCard(),
            const SizedBox(height: 16),
          ],

          // ── Invoice download ──
          if (order.invoiceUrl != null && order.invoiceUrl!.isNotEmpty) ...[
            _buildInvoiceButton(),
            const SizedBox(height: 16),
          ],

          // ── Action buttons ──
          _buildActionButtons(context, ref),

          const SizedBox(height: 32),
        ],
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // Main Card: Order Header + Items + Price Summary
  // ─────────────────────────────────────────────────────────

  Widget _buildMainCard() {
    final dateStr = DateFormat('d MMMM yyyy').format(order.createdAt);
    final statusColor = _getStatusColor(order.status);

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header: Order number + date + status
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: Colors.grey.shade100)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ORDER NUMBER',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: Colors.grey.shade400,
                          letterSpacing: 1.0,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '#${order.orderNumber ?? order.id.substring(0, 8).toUpperCase()}',
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: _deepIndigo,
                        ),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      'ORDER DATE',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: Colors.grey.shade400,
                        letterSpacing: 1.0,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      dateStr,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: _textDark,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Status badge row
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: statusColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: statusColor,
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        order.status[0].toUpperCase() +
                            order.status.substring(1).toLowerCase(),
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: statusColor,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Items section
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            child: Text(
              'ORDER ITEMS',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                color: Colors.grey.shade400,
                letterSpacing: 1.0,
              ),
            ),
          ),

          ...order.items.map((item) => _buildItemRow(item)),

          // Price summary
          _buildPriceSummary(),
        ],
      ),
    );
  }

  Widget _buildItemRow(OrderItemDetail item) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Product image
          Container(
            width: 64,
            height: 80,
            decoration: BoxDecoration(
              color: Colors.grey.shade50,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.grey.shade200),
            ),
            clipBehavior: Clip.antiAlias,
            child: item.productImageUrl != null
                ? CachedNetworkImage(
                    imageUrl: item.productImageUrl!,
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
                    Icons.shopping_bag_outlined,
                    size: 24,
                    color: Colors.grey.shade400,
                  ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.productName,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: _textDark,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                if (item.variantName != null &&
                    item.variantName!.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    'Size: ${item.variantName!}',
                    style: TextStyle(fontSize: 12, color: Colors.grey.shade500),
                  ),
                ],
                const SizedBox(height: 3),
                Text(
                  'Qty: ${item.quantity}',
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade500),
                ),
                if (item.isReturned) ...[
                  const SizedBox(height: 4),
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
                      'RETURNED',
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                        color: Colors.red.shade600,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '₹${NumberFormat('#,##,###', 'en_IN').format(item.totalPrice)}',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: _textDark,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                '₹${NumberFormat('#,##,###', 'en_IN').format(item.unitPrice)} each',
                style: TextStyle(fontSize: 11, color: Colors.grey.shade400),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildPriceSummary() {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 8, 16, 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFF9FAFB),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Order Summary',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: _textDark,
            ),
          ),
          const SizedBox(height: 12),
          _summaryRow(
            'Subtotal',
            '₹${NumberFormat('#,##,###', 'en_IN').format(order.subtotal)}',
          ),
          if (order.shippingAmount > 0)
            _summaryRow(
              'Shipping',
              '₹${NumberFormat('#,##,###', 'en_IN').format(order.shippingAmount)}',
            )
          else
            _summaryRow('Shipping', 'Free', isGreen: true),
          if (order.taxAmount > 0)
            _summaryRow('Tax (GST)', '₹${order.taxAmount.toStringAsFixed(2)}'),
          if (order.discountAmount > 0)
            _summaryRow(
              'Discount',
              '-₹${NumberFormat('#,##,###', 'en_IN').format(order.discountAmount)}',
              isGreen: true,
            ),
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Divider(height: 1, color: Colors.grey.shade200),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: _textDark,
                ),
              ),
              Text(
                '₹${NumberFormat('#,##,###', 'en_IN').format(order.totalAmount)}',
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: _deepIndigo,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _summaryRow(String label, String value, {bool isGreen = false}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: isGreen ? Colors.green.shade600 : _textDark,
            ),
          ),
        ],
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // Status Stepper
  // ─────────────────────────────────────────────────────────

  Widget _buildStatusStepper() {
    final steps = _getStatusSteps(order.status);
    final currentIndex = _getCurrentStepIndex(order.status);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'ORDER STATUS',
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w800,
              color: Colors.grey.shade400,
              letterSpacing: 1.0,
            ),
          ),
          const SizedBox(height: 16),
          ...List.generate(steps.length, (index) {
            final isCompleted = index <= currentIndex;
            final isCurrent = index == currentIndex;
            final isLast = index == steps.length - 1;
            final isCancelled =
                order.status.toLowerCase() == 'cancelled' &&
                steps[index] == 'Cancelled';
            final isFailed =
                order.status.toLowerCase() == 'failed' &&
                steps[index] == 'Failed';

            final stepColor = isCancelled || isFailed
                ? Colors.red
                : isCompleted
                ? Colors.green
                : Colors.grey.shade300;

            final dateText = _getStepDate(steps[index]);

            return Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Column(
                      children: [
                        Container(
                          width: 24,
                          height: 24,
                          decoration: BoxDecoration(
                            color: isCompleted
                                ? stepColor
                                : Colors.grey.shade100,
                            shape: BoxShape.circle,
                            border: isCurrent
                                ? Border.all(
                                    color: stepColor.withValues(alpha: 0.3),
                                    width: 3,
                                  )
                                : null,
                          ),
                          child: isCompleted
                              ? const Icon(
                                  Icons.check,
                                  size: 14,
                                  color: Colors.white,
                                )
                              : null,
                        ),
                        if (!isLast)
                          Container(
                            width: 2,
                            height: 32,
                            color: isCompleted
                                ? stepColor
                                : Colors.grey.shade200,
                          ),
                      ],
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              steps[index],
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: isCurrent
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                                color: isCompleted
                                    ? _textDark
                                    : Colors.grey.shade400,
                              ),
                            ),
                            if (dateText != null) ...[
                              const SizedBox(height: 2),
                              Text(
                                dateText,
                                style: TextStyle(
                                  fontSize: 11,
                                  color: Colors.grey.shade500,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            );
          }),
        ],
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // Shipping Address + Payment Info (side-by-side on web
  // but stacked vertically on mobile)
  // ─────────────────────────────────────────────────────────

  Widget _buildShippingAndPayment() {
    return Column(
      children: [
        if (order.shippingAddress != null) _buildShippingAddress(),
        if (order.shippingAddress != null && order.payment != null)
          const SizedBox(height: 12),
        if (order.payment != null) _buildPaymentInfo(),
      ],
    );
  }

  Widget _buildShippingAddress() {
    final addr = order.shippingAddress!;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.inventory_2_outlined, size: 18, color: _deepIndigo),
              const SizedBox(width: 8),
              const Text(
                'Shipping Address',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: _textDark,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            addr.fullName.toUpperCase(),
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: _textDark,
              letterSpacing: 0.5,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            addr.formattedAddress,
            style: TextStyle(
              fontSize: 13,
              color: Colors.grey.shade600,
              height: 1.5,
            ),
          ),
          if (addr.phone.isNotEmpty) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  Icons.phone_outlined,
                  size: 14,
                  color: Colors.grey.shade500,
                ),
                const SizedBox(width: 6),
                Text(
                  addr.phone,
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPaymentInfo() {
    final payment = order.payment!;
    final payStatusColor =
        payment.status.toLowerCase() == 'completed' ||
            payment.status.toLowerCase() == 'captured'
        ? Colors.green
        : payment.status.toLowerCase() == 'failed'
        ? Colors.red
        : Colors.orange;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.credit_card_outlined, size: 18, color: _deepIndigo),
              const SizedBox(width: 8),
              const Text(
                'Payment Information',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: _textDark,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _payInfoRow('Method', payment.displayMethod),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Status',
                style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 3,
                ),
                decoration: BoxDecoration(
                  color: payStatusColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  payment.displayStatus.toUpperCase(),
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: payStatusColor,
                  ),
                ),
              ),
            ],
          ),
          if (payment.transactionId != null) ...[
            const SizedBox(height: 10),
            _payInfoRow('Transaction ID', payment.transactionId!),
          ],
          if (payment.paidAt != null) ...[
            const SizedBox(height: 10),
            _payInfoRow(
              'Paid on',
              DateFormat('d MMMM yyyy').format(payment.paidAt!),
            ),
          ],
        ],
      ),
    );
  }

  Widget _payInfoRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
        ),
        Flexible(
          child: Text(
            value,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: _textDark,
            ),
            textAlign: TextAlign.end,
          ),
        ),
      ],
    );
  }

  // ─────────────────────────────────────────────────────────
  // Tracking card
  // ─────────────────────────────────────────────────────────

  Widget _buildTrackingCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.local_shipping_outlined, size: 18, color: _deepIndigo),
              const SizedBox(width: 8),
              const Text(
                'Tracking',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: _textDark,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            order.trackingNumber!,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: _primary,
            ),
          ),
          if (order.trackingUrl != null) ...[
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => launchUrl(
                  Uri.parse(order.trackingUrl!),
                  mode: LaunchMode.externalApplication,
                ),
                icon: const Icon(Icons.open_in_new, size: 16),
                label: const Text(
                  'Track Package',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                ),
                style: OutlinedButton.styleFrom(
                  foregroundColor: _primary,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  side: BorderSide(color: _primary.withValues(alpha: 0.3)),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // Invoice button
  // ─────────────────────────────────────────────────────────

  Widget _buildInvoiceButton() {
    return SizedBox(
      width: double.infinity,
      height: 50,
      child: OutlinedButton.icon(
        onPressed: () async {
          final url = Uri.parse(order.invoiceUrl!);
          if (await canLaunchUrl(url)) {
            await launchUrl(url, mode: LaunchMode.externalApplication);
          }
        },
        icon: const Icon(Icons.receipt_long_outlined, color: _primary),
        label: Text(
          order.invoiceNumber != null
              ? 'Download Invoice #${order.invoiceNumber}'
              : 'Download Invoice',
          style: const TextStyle(color: _primary, fontWeight: FontWeight.w600),
        ),
        style: OutlinedButton.styleFrom(
          side: const BorderSide(color: _primary),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // Action buttons – matches web layout
  // ─────────────────────────────────────────────────────────

  Widget _buildActionButtons(BuildContext context, WidgetRef ref) {
    return Column(
      children: [
        // Cancel button for cancellable orders
        if (_isCancellable)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: SizedBox(
              width: double.infinity,
              height: 50,
              child: OutlinedButton.icon(
                onPressed: () => _showCancelDialog(context, ref),
                icon: const Icon(Icons.cancel_outlined, color: Colors.red),
                label: const Text(
                  'Cancel Order',
                  style: TextStyle(
                    color: Colors.red,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                style: OutlinedButton.styleFrom(
                  side: const BorderSide(color: Colors.red),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ),

        // Reorder / Buy Again button
        if (_canReorder)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: SizedBox(
              width: double.infinity,
              height: 50,
              child: FilledButton.icon(
                onPressed: () => _handleReorder(context, ref),
                icon: const Icon(Icons.replay, size: 20),
                label: const Text(
                  'Buy Again',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ),

        // Return / Exchange button
        if (_canReturn)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: SizedBox(
              width: double.infinity,
              height: 50,
              child: OutlinedButton.icon(
                onPressed: () {
                  context.pushNamed('return-request', extra: order);
                },
                icon: const Icon(
                  Icons.assignment_return_outlined,
                  color: _primary,
                ),
                label: const Text(
                  'Request Return / Exchange',
                  style: TextStyle(
                    color: _primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                style: OutlinedButton.styleFrom(
                  side: const BorderSide(color: _primary),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ),

        // View All Orders – outlined, matches web
        SizedBox(
          width: double.infinity,
          height: 52,
          child: OutlinedButton.icon(
            onPressed: () => context.go('/account'),
            icon: const Icon(Icons.list_alt_outlined, size: 20),
            label: const Text(
              'View All Orders',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
            style: OutlinedButton.styleFrom(
              foregroundColor: _deepIndigo,
              side: const BorderSide(color: _deepIndigo, width: 2),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Continue Shopping – filled, matches web
        SizedBox(
          width: double.infinity,
          height: 52,
          child: FilledButton.icon(
            onPressed: () => context.go('/'),
            icon: const Icon(Icons.arrow_forward, size: 20),
            label: const Text(
              'Continue Shopping',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
            style: FilledButton.styleFrom(
              backgroundColor: _deepIndigo,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ),
      ],
    );
  }

  // ─────────────────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────────────────

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'pending':
        return Colors.orange;
      case 'placed':
      case 'confirmed':
        return Colors.blue;
      case 'packed':
      case 'shipped':
        return Colors.indigo;
      case 'delivered':
        return Colors.green;
      case 'cancelled':
      case 'failed':
        return Colors.red;
      case 'returned':
      case 'refunded':
        return Colors.purple;
      default:
        return Colors.grey;
    }
  }

  List<String> _getStatusSteps(String status) {
    switch (status.toLowerCase()) {
      case 'cancelled':
        return ['Placed', 'Cancelled'];
      case 'failed':
        return ['Awaiting Payment', 'Payment Failed'];
      case 'returned':
        return ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Returned'];
      case 'refunded':
        return [
          'Placed',
          'Confirmed',
          'Shipped',
          'Delivered',
          'Returned',
          'Refunded',
        ];
      default:
        return ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
    }
  }

  int _getCurrentStepIndex(String status) {
    final steps = _getStatusSteps(status);
    final statusMap = {
      'pending': 0,
      'placed': 0,
      'confirmed': 1,
      'packed': 2,
      'shipped': 3,
      'delivered': 4,
      'cancelled': 1,
      'failed': 1,
      'returned': 4,
      'refunded': 5,
    };
    final index = statusMap[status.toLowerCase()] ?? 0;
    return index.clamp(0, steps.length - 1);
  }

  String? _getStepDate(String stepName) {
    switch (stepName.toLowerCase()) {
      case 'placed':
        return DateFormat('MMM d, yyyy').format(order.createdAt);
      case 'shipped':
        if (order.shippedAt != null) {
          return DateFormat('MMM d, yyyy').format(order.shippedAt!);
        }
        return null;
      case 'delivered':
        if (order.deliveredAt != null) {
          return DateFormat('MMM d, yyyy').format(order.deliveredAt!);
        }
        if (order.estimatedDeliveryDate != null) {
          return 'Est: ${order.estimatedDeliveryDate}';
        }
        return null;
      default:
        return null;
    }
  }
}
