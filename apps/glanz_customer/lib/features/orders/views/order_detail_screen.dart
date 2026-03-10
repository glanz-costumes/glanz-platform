import 'dart:async';
import 'dart:io';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/config/app_config.dart';
import '../../auth/data/auth_repository.dart';
import '../../cart/controllers/cart_controller.dart';
import '../../checkout/data/payment_service.dart';
import '../controllers/orders_controller.dart';
import '../data/email_service.dart';
import '../data/invoice_service.dart';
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

final _invoiceLoadingProvider = StateProvider.family<bool, String>(
  (ref, id) => false,
);
final _invoiceMessageProvider = StateProvider.family<String, String>(
  (ref, id) => 'Downloading...',
);

Future<void> _downloadAndOpenInvoice({
  required WidgetRef ref,
  required BuildContext context,
  required OrderDetail order,
}) async {
  if (order.invoiceUrl == null) return;

  final id = order.id;
  try {
    ref.read(_invoiceLoadingProvider(id).notifier).state = true;
    ref.read(_invoiceMessageProvider(id).notifier).state =
        'Downloading Invoice...';

    final tempDir = await getTemporaryDirectory();
    final fileName =
        'Invoice-${order.invoiceNumber ?? order.orderNumber ?? order.id.substring(0, 8)}.pdf';
    final filePath = '${tempDir.path}/$fileName';

    // Generate PDF locally
    final invoiceService = InvoiceService();
    final pdfBytes = await invoiceService.generateInvoice(order);

    final file = File(filePath);
    await file.writeAsBytes(pdfBytes);

    await OpenFilex.open(filePath);
  } catch (e) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Failed to download invoice: ${e.toString()}'),
          backgroundColor: Colors.red,
        ),
      );
    }
  } finally {
    ref.read(_invoiceLoadingProvider(id).notifier).state = false;
  }
}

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
        actions: [
          detailAsync.when(
            data: (order) {
              if (order.invoiceUrl == null || order.invoiceUrl!.isEmpty) {
                return const SizedBox.shrink();
              }
              return IconButton(
                onPressed: () => _downloadAndOpenInvoice(
                  ref: ref,
                  context: context,
                  order: order,
                ),
                icon: const Icon(Icons.download, color: _primary),
                tooltip: 'Download Invoice',
              );
            },
            loading: () => const SizedBox.shrink(),
            error: (_, __) => const SizedBox.shrink(),
          ),
          const SizedBox(width: 8),
        ],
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
        data: (order) => Stack(
          children: [
            _OrderDetailContent(order: order),
            if (ref.watch(_invoiceLoadingProvider(order.id)))
              Container(
                color: Colors.white.withValues(alpha: 0.5),
                child: Center(
                  child: Card(
                    elevation: 8,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(24.0),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const CircularProgressIndicator(color: _primary),
                          const SizedBox(height: 20),
                          Text(
                            ref.watch(_invoiceMessageProvider(order.id)),
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              color: _primary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _OrderDetailContent extends ConsumerStatefulWidget {
  const _OrderDetailContent({required this.order});

  final OrderDetail order;

  @override
  ConsumerState<_OrderDetailContent> createState() =>
      _OrderDetailContentState();
}

class _OrderDetailContentState extends ConsumerState<_OrderDetailContent> {
  late String _currentStatus;
  Duration? _timeLeft;
  Timer? _timer;
  bool _isProcessingPayment = false;
  String _loadingMessage = 'Initializing Secure Payment...';

  double? _vendorShippingCharge;
  double? _vendorFreeShippingThreshold;
  bool _isLoadingVendorSettings = false;

  @override
  void initState() {
    super.initState();
    _currentStatus = widget.order.status;
    if (_isRetryable && !_isPaymentCompleted) {
      _fetchVendorSettings();
      _startTimer();
    }
  }

  @override
  void didUpdateWidget(_OrderDetailContent oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.order.status != oldWidget.order.status) {
      setState(() {
        _currentStatus = widget.order.status;
      });
      // Restart timer if it transitioned back to retryable or was updated
      if (_isRetryable && !_isPaymentCompleted && _timer == null) {
        _fetchVendorSettings();
        _startTimer();
      }
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  bool get _isPending => _currentStatus.toLowerCase() == 'pending';

  bool get _isRetryable =>
      (_isPending || _currentStatus.toLowerCase() == 'failed') &&
      !_isPaymentCompleted;

  bool get _isPaymentCompleted =>
      widget.order.payment?.status.toLowerCase() == 'completed' ||
      widget.order.payment?.status.toLowerCase() == 'captured';

  void _startTimer() {
    _calculateTimeLeft();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      _calculateTimeLeft();
    });
  }

  void _calculateTimeLeft() {
    final createdAt = widget.order.createdAt;
    final now = DateTime.now();
    const thirtyMinutes = Duration(minutes: 30);
    final expirationTime = createdAt.add(thirtyMinutes);
    final difference = expirationTime.difference(now);

    if (difference.isNegative) {
      if (mounted) {
        setState(() {
          _timeLeft = Duration.zero;
          _timer?.cancel();
        });
      }
    } else {
      if (mounted) {
        setState(() {
          _timeLeft = difference;
        });
      }
    }
  }

  Future<void> _fetchVendorSettings() async {
    final vendorId = widget.order.vendorId;
    if (vendorId == null) return;

    setState(() => _isLoadingVendorSettings = true);

    try {
      final repository = ref.read(orderRepositoryProvider);
      final response = await repository.getVendorSettings(vendorId);

      if (mounted) {
        setState(() {
          _vendorShippingCharge = (response['shipping_charge'] as num?)
              ?.toDouble();
          _vendorFreeShippingThreshold =
              (response['free_shipping_threshold'] as num?)?.toDouble();
          _isLoadingVendorSettings = false;
        });
      }
    } catch (e) {
      debugPrint('Error fetching vendor settings: $e');
      if (mounted) setState(() => _isLoadingVendorSettings = false);
    }
  }

  double get _currentShippingCharge {
    if (_isRetryable && _vendorFreeShippingThreshold != null) {
      final subtotal = widget.order.subtotal;
      return subtotal > _vendorFreeShippingThreshold!
          ? 0
          : (_vendorShippingCharge ?? AppConfig.shippingCharge);
    }
    return widget.order.shippingAmount;
  }

  double get _currentTotalAmount {
    if (_isRetryable && _vendorFreeShippingThreshold != null) {
      return widget.order.subtotal +
          _currentShippingCharge -
          widget.order.discountAmount;
    }
    return widget.order.totalAmount;
  }

  Future<void> _handlePayNow() async {
    if (_timeLeft == Duration.zero) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Payment window has expired. Order will be cancelled.'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    setState(() {
      _isProcessingPayment = true;
      _loadingMessage = 'Initializing Secure Payment...';
    });

    try {
      final repository = ref.read(orderRepositoryProvider);
      final paymentService = ref.read(paymentServiceProvider);

      // 1. Re-generate Razorpay order via API
      setState(() => _loadingMessage = 'Creating Payment Order...');
      final retryResult = await repository.retryPayment(widget.order.id);
      final razorpayOrderId = retryResult['razorpay_order_id'];

      // 2. Open Razorpay checkout
      setState(() => _loadingMessage = 'Opening Checkout...');
      // We need user email here. AuthRepository or Supabase.auth is fine for session info.
      final user = ref.read(authRepositoryProvider).currentUser;

      final paymentResult = await paymentService.openCheckout(
        razorpayOrderId: razorpayOrderId,
        amount: _currentTotalAmount,
        customerName: widget.order.shippingAddress?.fullName ?? 'Customer',
        customerEmail: user?.email ?? '',
        customerPhone: widget.order.shippingAddress?.phone ?? '',
        orderId: widget.order.orderNumber,
      );

      if (!paymentResult.success) {
        throw Exception(
          paymentResult.errorMessage ?? 'Payment was not completed',
        );
      }

      // 3. Verify payment via API
      setState(() => _loadingMessage = 'Verifying Payment...');
      final verified = await paymentService.verifyPayment(
        razorpayOrderId: paymentResult.razorpayOrderId!,
        razorpayPaymentId: paymentResult.razorpayPaymentId!,
        razorpaySignature: paymentResult.razorpaySignature!,
        orderId: widget.order.id,
      );

      if (mounted) {
        if (verified) {
          setState(() {
            _currentStatus = 'placed';
            _isProcessingPayment = false;
          });
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Payment Successful!'),
              backgroundColor: Colors.green,
            ),
          );
          // Refresh order detail
          ref.invalidate(orderDetailProvider(widget.order.id));
          // Send confirmation email (fire and forget)
          ref
              .read(emailServiceProvider)
              .sendOrderConfirmationEmail(widget.order.id);
        } else {
          throw Exception(
            'Payment verification failed. Please contact support.',
          );
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isProcessingPayment = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Payment Failed: $e'),
            backgroundColor: Colors.red,
          ),
        );
        // Refresh order detail in case backend updated status to failed
        ref.invalidate(orderDetailProvider(widget.order.id));
      }
    }
  }

  bool get _canReorder {
    final s = widget.order.status.toLowerCase();
    return s == 'delivered' || s == 'cancelled' || s == 'returned';
  }

  bool get _canReturn {
    final s = widget.order.status.toLowerCase();
    return s == 'delivered' && widget.order.items.any((i) => !i.isReturned);
  }

  Future<void> _handleReorder(BuildContext context, WidgetRef ref) async {
    var addedCount = 0;
    for (final item in widget.order.items) {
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

    final partial = addedCount < widget.order.items.length;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          partial
              ? '$addedCount of ${widget.order.items.length} items added to cart'
              : 'All items added to cart',
        ),
        backgroundColor: Colors.green,
        action: SnackBarAction(
          label: 'VIEW CART',
          textColor: Colors.white,
          onPressed: () => context.push('/cart'),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── Pending payment banner ──
              if (_isRetryable) ...[
                _buildPendingPaymentBanner(),
                const SizedBox(height: 16),
              ],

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
              if (widget.order.trackingNumber != null) ...[
                _buildTrackingCard(),
                const SizedBox(height: 16),
              ],

              // ── Invoice download ──
              if (widget.order.invoiceUrl != null &&
                  widget.order.invoiceUrl!.isNotEmpty) ...[
                _buildInvoiceButton(),
                const SizedBox(height: 16),
              ],

              // ── Action buttons ──
              _buildActionButtons(context, ref),

              const SizedBox(height: 32),
            ],
          ),
        ),
        if (_isProcessingPayment)
          Container(
            color: Colors.white.withValues(alpha: 0.5),
            child: Center(
              child: Card(
                elevation: 8,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(24.0),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const CircularProgressIndicator(color: _primary),
                      const SizedBox(height: 20),
                      Text(
                        _loadingMessage,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          color: _primary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  // ─────────────────────────────────────────────────────────
  // Main Card: Order Header + Items + Price Summary
  // ─────────────────────────────────────────────────────────

  Widget _buildMainCard() {
    final order = widget.order;
    final dateStr = DateFormat('d MMMM yyyy').format(order.createdAt);
    final statusColor = _getStatusColor(_currentStatus);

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
                        '#${order.orderNumber ?? (order.id.length >= 8 ? order.id.substring(0, 8).toUpperCase() : order.id.toUpperCase())}',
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
                        _currentStatus[0].toUpperCase() +
                            _currentStatus.substring(1).toLowerCase(),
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
    final fmt = NumberFormat('#,##,###', 'en_IN');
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
                    item.variantName!,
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
                '₹${fmt.format(item.totalPrice)}',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: _textDark,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                '₹${fmt.format(item.unitPrice)} each',
                style: TextStyle(fontSize: 11, color: Colors.grey.shade400),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildPriceSummary() {
    final fmt = NumberFormat('#,##,###.00', 'en_IN');

    return Container(
      margin: const EdgeInsets.fromLTRB(16, 8, 16, 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Title
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(
              'Price Details',
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: _textDark,
              ),
            ),
          ),
          Divider(height: 1, color: Colors.grey.shade100),
          const SizedBox(height: 12),

          // Individual item lines
          ...widget.order.items.map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      '${item.productName}${item.quantity > 1 ? ' (x${item.quantity})' : ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey.shade600,
                      ),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Text(
                    '₹${fmt.format(item.totalPrice)}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: _textDark,
                    ),
                  ),
                ],
              ),
            ),
          ),

          if (widget.order.items.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Divider(height: 1, color: Colors.grey.shade100),
            ),

          // Subtotal (GST Included)
          _priceRow(
            'PRICE SUBTOTAL (GST INCLUDED)',
            '₹${fmt.format(widget.order.subtotal)}',
          ),

          // Shipping
          _priceRow(
            'SHIPPING CHARGES',
            _currentShippingCharge > 0
                ? '₹${fmt.format(_currentShippingCharge)}'
                : 'FREE',
            valueColor: _currentShippingCharge > 0
                ? _textDark
                : Colors.green.shade600,
            isLoading: _isLoadingVendorSettings && _isRetryable,
          ),

          // Discount
          if (widget.order.discountAmount > 0)
            _priceRow(
              'TOTAL DISCOUNT',
              '-₹${fmt.format(widget.order.discountAmount)}',
              valueColor: Colors.green.shade600,
            ),

          // Total Pay
          Padding(
            padding: const EdgeInsets.only(top: 16),
            child: Column(
              children: [
                Divider(height: 1, color: Colors.grey.shade100),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'TOTAL PAY',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 2.5,
                        color: Colors.grey.shade500,
                      ),
                    ),
                    Text(
                      '₹${fmt.format(_currentTotalAmount)}',
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: _primary,
                      ),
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

  Widget _priceRow(
    String label,
    String value, {
    Color? valueColor,
    bool isLoading = false,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.8,
              color: Colors.grey.shade500,
            ),
          ),
          if (isLoading)
            const SizedBox(
              width: 14,
              height: 14,
              child: CircularProgressIndicator(strokeWidth: 2, color: _primary),
            )
          else
            Text(
              value,
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w900,
                color: valueColor ?? _textDark,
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
    final steps = _getStatusSteps(_currentStatus);
    final currentIndex = _getCurrentStepIndex(_currentStatus, steps);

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
          const SizedBox(height: 20),
          ...List.generate(steps.length, (index) {
            final step = steps[index];
            final isCompleted = index <= currentIndex;
            final isLast = index == steps.length - 1;

            final stepColor =
                step.color ??
                (isCompleted ? Colors.green : Colors.grey.shade300);

            final dateText = _getStepDate(step.label);

            return IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Column(
                    children: [
                      Container(
                        width: 28,
                        height: 28,
                        decoration: BoxDecoration(
                          color: isCompleted ? stepColor : Colors.grey.shade100,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          step.icon,
                          size: 14,
                          color: isCompleted
                              ? Colors.white
                              : Colors.grey.shade400,
                        ),
                      ),
                      if (!isLast)
                        Expanded(
                          child: Container(
                            width: 2,
                            margin: const EdgeInsets.symmetric(vertical: 4),
                            color: isCompleted
                                ? stepColor.withValues(alpha: 0.3)
                                : Colors.grey.shade200,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 24),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            step.label,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: isCompleted
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: isCompleted
                                  ? _textDark
                                  : Colors.grey.shade400,
                            ),
                          ),
                          if (dateText != null) ...[
                            const SizedBox(height: 4),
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
        if (widget.order.shippingAddress != null) _buildShippingAddress(),
        if (widget.order.shippingAddress != null &&
            widget.order.payment != null)
          const SizedBox(height: 12),
        if (widget.order.payment != null) _buildPaymentInfo(),
      ],
    );
  }

  Widget _buildShippingAddress() {
    final addr = widget.order.shippingAddress!;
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
    final payment = widget.order.payment!;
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
            widget.order.trackingNumber!,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: _primary,
            ),
          ),
          if (widget.order.trackingUrl != null) ...[
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => launchUrl(
                  Uri.parse(widget.order.trackingUrl!),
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
        onPressed: () => _downloadAndOpenInvoice(
          ref: ref,
          context: context,
          order: widget.order,
        ),
        icon: const Icon(Icons.receipt_long_outlined, color: _primary),
        label: Text(
          widget.order.invoiceNumber != null
              ? 'Download Invoice #${widget.order.invoiceNumber}'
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
                  context.pushNamed('return-request', extra: widget.order);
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
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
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

  Widget _buildPendingPaymentBanner() {
    final String timeStr = _timeLeft != null
        ? '${_timeLeft!.inMinutes.remainder(60).toString().padLeft(2, '0')}:${_timeLeft!.inSeconds.remainder(60).toString().padLeft(2, '0')}'
        : '30:00';

    final isExpired = _timeLeft == Duration.zero;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.green.shade50,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.green.shade100),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.green.shade100,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  Icons.timer_outlined,
                  color: Colors.green.shade700,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'PAYMENT PENDING',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: Colors.green.shade700,
                        letterSpacing: 1.2,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      isExpired
                          ? 'This payment window has expired.'
                          : 'Complete your payment within $timeStr to avoid order cancellation.',
                      style: TextStyle(
                        fontSize: 12,
                        color: isExpired ? Colors.red : Colors.green.shade700,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (!isExpired) ...[
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: FilledButton(
                onPressed: _isProcessingPayment ? null : _handlePayNow,
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                child: _isLoadingVendorSettings
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2,
                        ),
                      )
                    : const Text(
                        'PAY NOW',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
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

  List<_StatusStep> _getStatusSteps(String status) {
    switch (status.toLowerCase()) {
      case 'pending':
        return [
          _StatusStep(
            key: 'pending',
            label: 'Awaiting Payment',
            icon: Icons.access_time,
            color: Colors.orange.shade700,
          ),
          _StatusStep(
            key: 'placed',
            label: 'Order Placed',
            icon: Icons.assignment_outlined,
          ),
          _StatusStep(
            key: 'confirmed',
            label: 'Order Confirmed',
            icon: Icons.check_circle_outline,
          ),
          _StatusStep(
            key: 'shipped',
            label: 'Shipped',
            icon: Icons.local_shipping,
          ),
          _StatusStep(
            key: 'delivered',
            label: 'Delivered',
            icon: Icons.home_outlined,
          ),
        ];
      case 'cancelled':
        return [
          _StatusStep(
            key: 'placed',
            label: 'Order Placed',
            icon: Icons.assignment_outlined,
          ),
          _StatusStep(
            key: 'cancelled',
            label: 'Order Cancelled',
            icon: Icons.cancel_outlined,
            color: Colors.red.shade700,
          ),
        ];
      case 'failed':
        return [
          _StatusStep(
            key: 'pending',
            label: 'Awaiting Payment',
            icon: Icons.access_time,
            color: Colors.orange.shade700,
          ),
          _StatusStep(
            key: 'failed',
            label: 'Payment Failed',
            icon: Icons.error_outline,
            color: Colors.red.shade700,
          ),
        ];
      case 'returned':
      case 'refunded':
        return [
          _StatusStep(
            key: 'placed',
            label: 'Order Placed',
            icon: Icons.assignment_outlined,
          ),
          _StatusStep(
            key: 'confirmed',
            label: 'Order Confirmed',
            icon: Icons.check_circle_outline,
          ),
          _StatusStep(
            key: 'packed',
            label: 'Packed',
            icon: Icons.inventory_2_outlined,
          ),
          _StatusStep(
            key: 'shipped',
            label: 'Shipped',
            icon: Icons.local_shipping,
          ),
          _StatusStep(
            key: 'delivered',
            label: 'Delivered',
            icon: Icons.home_outlined,
          ),
          _StatusStep(
            key: 'returned',
            label: 'Returned',
            icon: Icons.settings_backup_restore,
          ),
          if (status.toLowerCase() == 'refunded')
            _StatusStep(
              key: 'refunded',
              label: 'Refunded',
              icon: Icons.account_balance_wallet_outlined,
            ),
        ];
      default:
        return [
          _StatusStep(
            key: 'placed',
            label: 'Order Placed',
            icon: Icons.check_outlined,
          ),
          _StatusStep(
            key: 'confirmed',
            label: 'Order Confirmed',
            icon: Icons.refresh_outlined,
          ),
          _StatusStep(
            key: 'packed',
            label: 'Packed',
            icon: Icons.inventory_2_outlined,
          ),
          _StatusStep(
            key: 'shipped',
            label: 'Shipped',
            icon: Icons.local_shipping,
          ),
          _StatusStep(
            key: 'delivered',
            label: 'Delivered',
            icon: Icons.home_outlined,
          ),
        ];
    }
  }

  int _getCurrentStepIndex(String status, List<_StatusStep> steps) {
    status = status.toLowerCase();
    // Special handling for legacy statuses or web parity
    if (status == 'processing') status = 'packed';

    final index = steps.indexWhere((step) => step.key == status);
    if (index != -1) return index;

    // Fallback logic if current status is not in the flow (e.g. showing "delivered" flow but status is "shipped")
    // Find the furthest completed step
    return 0;
  }

  String? _getStepDate(String stepLabel) {
    switch (stepLabel.toLowerCase()) {
      case 'awaiting payment':
      case 'order placed':
        return DateFormat('dd MMM, yyyy').format(widget.order.createdAt);
      case 'shipped':
        if (widget.order.shippedAt != null) {
          return DateFormat('dd MMM, yyyy').format(widget.order.shippedAt!);
        }
        return null;
      case 'delivered':
        if (widget.order.deliveredAt != null) {
          return DateFormat('dd MMM, yyyy').format(widget.order.deliveredAt!);
        }
        return null;
      case 'order cancelled':
      case 'returned':
      case 'refunded':
        return DateFormat(
          'dd MMM, yyyy',
        ).format(widget.order.updatedAt ?? widget.order.createdAt);
      default:
        return null;
    }
  }
}

class _StatusStep {
  final String key;
  final String label;
  final IconData icon;
  final Color? color;

  _StatusStep({
    required this.key,
    required this.label,
    required this.icon,
    this.color,
  });
}
