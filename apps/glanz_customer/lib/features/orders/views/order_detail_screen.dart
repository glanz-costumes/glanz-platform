import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../cart/controllers/cart_controller.dart';
import '../controllers/orders_controller.dart';
import '../models/order_detail_models.dart';

const _primary = Color(0xFF2E338E);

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
        title: const Text(
          'Order Details',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
        centerTitle: true,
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
          // Order header
          _buildOrderHeader(),
          const SizedBox(height: 16),

          // Status stepper
          _buildStatusStepper(),
          const SizedBox(height: 16),

          // Order items
          _buildOrderItems(),
          const SizedBox(height: 16),

          // Shipping address
          if (order.shippingAddress != null) ...[
            _buildShippingAddress(),
            const SizedBox(height: 16),
          ],

          // Payment info
          if (order.payment != null) ...[
            _buildPaymentInfo(),
            const SizedBox(height: 16),
          ],

          // Price breakdown
          _buildPriceBreakdown(),
          const SizedBox(height: 16),

          // Invoice download
          if (order.invoiceUrl != null && order.invoiceUrl!.isNotEmpty)
            SizedBox(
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
                  style: const TextStyle(
                    color: _primary,
                    fontWeight: FontWeight.w600,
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
          if (order.invoiceUrl != null && order.invoiceUrl!.isNotEmpty)
            const SizedBox(height: 16),

          // Cancel button for cancellable orders
          if (_isCancellable)
            SizedBox(
              width: double.infinity,
              height: 50,
              child: OutlinedButton.icon(
                onPressed: () => _showCancelDialog(context, ref),
                icon: const Icon(Icons.cancel_outlined, color: Colors.red),
                label: const Text(
                  'Cancel Order',
                  style: TextStyle(
                    color: Colors.red,
                    fontWeight: FontWeight.w600,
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

          // Reorder / Buy Again button
          if (_canReorder) ...[
            if (_isCancellable) const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: FilledButton.icon(
                onPressed: () => _handleReorder(context, ref),
                icon: const Icon(Icons.replay, size: 20),
                label: const Text(
                  'Buy Again',
                  style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],

          // Return / Exchange button
          if (_canReturn) ...[
            const SizedBox(height: 12),
            SizedBox(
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
                    fontWeight: FontWeight.w600,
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
          ],
          const SizedBox(height: 32),
        ],
      ),
    );
  }

  Widget _buildOrderHeader() {
    final date = DateFormat('MMMM d, yyyy • h:mm a').format(order.createdAt);
    final statusColor = _getStatusColor(order.status);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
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
                      'Order #${order.orderNumber ?? order.id.substring(0, 8).toUpperCase()}',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF111827),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      date,
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  order.status.toUpperCase(),
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: statusColor,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
            ],
          ),
          if (order.trackingNumber != null) ...[
            const SizedBox(height: 12),
            GestureDetector(
              onTap: order.trackingUrl != null
                  ? () => launchUrl(
                      Uri.parse(order.trackingUrl!),
                      mode: LaunchMode.externalApplication,
                    )
                  : null,
              child: Row(
                children: [
                  Icon(
                    Icons.local_shipping_outlined,
                    size: 16,
                    color: Colors.grey.shade500,
                  ),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      'Tracking: ${order.trackingNumber}',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: _primary,
                        decoration: order.trackingUrl != null
                            ? TextDecoration.underline
                            : null,
                        decorationColor: _primary.withValues(alpha: 0.4),
                      ),
                    ),
                  ),
                  if (order.trackingUrl != null) ...[
                    const SizedBox(width: 4),
                    Icon(
                      Icons.open_in_new,
                      size: 13,
                      color: _primary.withValues(alpha: 0.7),
                    ),
                  ],
                ],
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
                  icon: const Icon(Icons.location_on_outlined, size: 18),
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
        ],
      ),
    );
  }

  Widget _buildStatusStepper() {
    final steps = _getStatusSteps(order.status);
    final currentIndex = _getCurrentStepIndex(order.status);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Order Status',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: Color(0xFF111827),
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
                                    ? const Color(0xFF111827)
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

  Widget _buildOrderItems() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Items (${order.items.length})',
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 12),
          ...order.items.map((item) => _buildItemRow(item)),
        ],
      ),
    );
  }

  Widget _buildItemRow(OrderItemDetail item) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Product image
          Container(
            width: 64,
            height: 80,
            decoration: BoxDecoration(
              color: Colors.grey.shade50,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.grey.shade100),
            ),
            clipBehavior: Clip.antiAlias,
            child: item.productImageUrl != null
                ? CachedNetworkImage(
                    imageUrl: item.productImageUrl!,
                    fit: BoxFit.cover,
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
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF111827),
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                if (item.variantName != null &&
                    item.variantName!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    item.variantName!,
                    style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                  ),
                ],
                const SizedBox(height: 4),
                Text(
                  'Qty: ${item.quantity}',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: Colors.grey.shade600,
                  ),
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
          Text(
            '₹${item.totalPrice.toStringAsFixed(0)}',
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: Color(0xFF111827),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildShippingAddress() {
    final addr = order.shippingAddress!;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.location_on_outlined,
                size: 18,
                color: Colors.grey.shade600,
              ),
              const SizedBox(width: 6),
              const Text(
                'Shipping Address',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            addr.fullName,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            addr.formattedAddress,
            style: TextStyle(
              fontSize: 12,
              color: Colors.grey.shade600,
              height: 1.5,
            ),
          ),
          if (addr.phone.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              'Phone: ${addr.phone}',
              style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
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
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.payment_outlined,
                size: 18,
                color: Colors.grey.shade600,
              ),
              const SizedBox(width: 6),
              const Text(
                'Payment Information',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _infoRow('Method', payment.displayMethod),
          _infoRow('Status', payment.displayStatus, color: payStatusColor),
          if (payment.transactionId != null)
            _infoRow('Transaction ID', payment.transactionId!),
          if (payment.paidAt != null)
            _infoRow(
              'Paid on',
              DateFormat('MMM d, yyyy').format(payment.paidAt!),
            ),
        ],
      ),
    );
  }

  Widget _buildPriceBreakdown() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Price Details',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 12),
          _priceRow('Subtotal', order.subtotal),
          if (order.shippingAmount > 0)
            _priceRow('Shipping', order.shippingAmount)
          else
            _priceRow('Shipping', 0, label2: 'Free', isGreen: true),
          if (order.taxAmount > 0) _priceRow('Tax', order.taxAmount),
          if (order.discountAmount > 0)
            _priceRow('Discount', -order.discountAmount, isGreen: true),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: Divider(height: 1),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: Color(0xFF111827),
                ),
              ),
              Text(
                '₹${order.totalAmount.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _priceRow(
    String label,
    double amount, {
    String? label2,
    bool isGreen = false,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
          ),
          Text(
            label2 ?? '₹${amount.toStringAsFixed(0)}',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: isGreen ? Colors.green.shade600 : const Color(0xFF111827),
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoRow(String label, String value, {Color? color}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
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
              color: color ?? const Color(0xFF111827),
            ),
          ),
        ],
      ),
    );
  }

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
