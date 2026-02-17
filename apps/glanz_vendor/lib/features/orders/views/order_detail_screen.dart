import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/services/notification_service.dart';
import '../../store/controllers/store_controller.dart';
import '../controllers/orders_controller.dart';
import '../data/invoice_service.dart';
import '../models/order_models.dart';

class OrderDetailScreen extends ConsumerStatefulWidget {
  const OrderDetailScreen({super.key, required this.orderId});

  final String orderId;

  @override
  ConsumerState<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends ConsumerState<OrderDetailScreen> {
  OrderDetail? _order;
  bool _loading = true;
  String? _error;
  bool _updating = false;
  String? _updateError;
  bool _isDownloadingInvoice = false;

  final _trackingController = TextEditingController();
  final _trackingUrlController = TextEditingController();
  final _vendorNotesController = TextEditingController();
  final _estimatedDeliveryController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _trackingController.dispose();
    _trackingUrlController.dispose();
    _vendorNotesController.dispose();
    _estimatedDeliveryController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    final repo = ref.read(ordersRepositoryProvider);
    if (repo == null) {
      setState(() {
        _loading = false;
        _error = 'Not authenticated.';
      });
      return;
    }

    try {
      final order = await repo.fetchOrder(widget.orderId);
      if (mounted) {
        setState(() {
          _order = order;
          _loading = false;
          _error = order == null ? 'Order not found.' : null;
        });
        if (order != null) _syncFormControllers(order);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.toString();
        });
      }
    }
  }

  String _formatCurrency(double amount) => '₹${amount.toStringAsFixed(0)}';

  String _formatDate(DateTime? d) {
    if (d == null) return '—';
    final local = d.toLocal();
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return '${local.day} ${months[local.month - 1]} ${local.year}';
  }

  String _formatDateTime(DateTime? d) {
    if (d == null) return '—';
    final local = d.toLocal();
    final hour = local.hour > 12
        ? local.hour - 12
        : (local.hour == 0 ? 12 : local.hour);
    final ampm = local.hour >= 12 ? 'PM' : 'AM';
    final min = local.minute.toString().padLeft(2, '0');
    return '${_formatDate(d)}, ${hour}:$min $ampm';
  }

  bool _isInvoiceReady(OrderDetail order) {
    final payment = order.payments.isNotEmpty ? order.payments.first : null;
    final s = payment?.status?.toLowerCase();
    return s == 'completed' || s == 'paid';
  }

  Future<void> _downloadInvoice() async {
    final order = _order;
    if (order == null || !_isInvoiceReady(order)) return;
    var profile = ref.read(storeControllerProvider).profile;
    if (profile == null) {
      await ref.read(storeControllerProvider.notifier).loadProfile();
      if (!mounted) return;
      profile = ref.read(storeControllerProvider).profile;
    }
    if (profile == null) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Store profile not loaded')),
        );
      }
      return;
    }
    if (order.orderItems.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Order has no items')));
      }
      return;
    }
    setState(() => _isDownloadingInvoice = true);
    try {
      final file = await InvoiceService.saveInvoice(
        order: order,
        vendor: profile,
      );
      if (!mounted) return;

      // Show system notification like Flipkart / Amazon
      await NotificationService.showDownloadComplete(
        title: 'Invoice Downloaded',
        body: 'Invoice #${order.orderNumber} saved to Downloads',
        filePath: file.path,
      );

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Invoice downloaded successfully'),
          duration: Duration(seconds: 3),
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to generate invoice: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isDownloadingInvoice = false);
    }
  }

  String _formatPaymentStatus(String? status) {
    if (status == null || status.isEmpty) return '—';
    final s = status.toLowerCase();
    if (s == 'completed' || s == 'paid') return 'Paid';
    return status[0].toUpperCase() + status.substring(1);
  }

  String _formatAddress(OrderAddress a) {
    final parts = <String>[];
    if (a.addressLine1 != null) parts.add(a.addressLine1!);
    if (a.addressLine2 != null) parts.add(a.addressLine2!);
    if (a.landmark != null) parts.add(a.landmark!);
    if (a.city != null && a.state != null && a.pincode != null) {
      parts.add('${a.city}, ${a.state} - ${a.pincode}');
    }
    if (a.country != null) parts.add(a.country!);
    return parts.join(', ');
  }

  Color _statusColor(String status) {
    final s = status.toLowerCase();
    if (s == 'delivered') return const Color(0xFF16A34A);
    if (s == 'cancelled' || s == 'refunded') return const Color(0xFFDC2626);
    return const Color(0xFFD97706);
  }

  Color _statusBg(String status) {
    final s = status.toLowerCase();
    if (s == 'delivered') return const Color(0xFFDCFCE7);
    if (s == 'cancelled' || s == 'refunded') return const Color(0xFFFEE2E2);
    return const Color(0xFFFEF3C7);
  }

  IconData _statusIcon(String status) {
    final s = status.toLowerCase();
    if (s == 'delivered') return Icons.check_circle_rounded;
    if (s == 'shipped') return Icons.local_shipping_rounded;
    if (s == 'processing') return Icons.sync_rounded;
    if (s == 'confirmed') return Icons.thumb_up_alt_rounded;
    if (s == 'cancelled') return Icons.cancel_rounded;
    if (s == 'refunded' || s == 'returned') return Icons.replay_rounded;
    return Icons.hourglass_top_rounded;
  }

  Color _paymentStatusColor(String? status) {
    if (status == null) return const Color(0xFF6B7280);
    final s = status.toLowerCase();
    if (s == 'paid' || s == 'completed') return const Color(0xFF16A34A);
    if (s == 'failed') return const Color(0xFFDC2626);
    return const Color(0xFFD97706);
  }

  Color _paymentStatusBg(String? status) {
    if (status == null) return const Color(0xFFF3F4F6);
    final s = status.toLowerCase();
    if (s == 'paid' || s == 'completed') return const Color(0xFFDCFCE7);
    if (s == 'failed') return const Color(0xFFFEE2E2);
    return const Color(0xFFFEF3C7);
  }

  String _initials(String? name) {
    if (name == null || name.isEmpty) return '?';
    final parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }

  void _syncFormControllers(OrderDetail order) {
    _trackingController.text = order.trackingNumber ?? '';
    _trackingUrlController.text = order.trackingUrl ?? '';
    _vendorNotesController.text = order.vendorNotes ?? '';
    _estimatedDeliveryController.text = order.estimatedDeliveryDate != null
        ? '${order.estimatedDeliveryDate!.year}-${order.estimatedDeliveryDate!.month.toString().padLeft(2, '0')}-${order.estimatedDeliveryDate!.day.toString().padLeft(2, '0')}'
        : '';
  }

  static const _validTransitions = <String, List<String>>{
    'placed': ['confirmed', 'processing', 'shipped', 'cancelled'],
    'pending': ['confirmed', 'processing', 'shipped', 'cancelled'],
    'confirmed': ['processing', 'shipped', 'delivered', 'cancelled'],
    'processing': ['shipped', 'delivered', 'cancelled'],
    'shipped': ['delivered', 'returned'],
    'delivered': ['returned'],
    'cancelled': [],
    'returned': ['refunded'],
    'refunded': [],
  };

  List<String> _validNextStatuses(String current) {
    return _validTransitions[current.toLowerCase()] ?? [];
  }

  Future<void> _handleUpdateOrder(OrderDetail order) async {
    final repo = ref.read(ordersRepositoryProvider);
    if (repo == null) return;

    final tracking = _trackingController.text.trim();
    final trackingUrl = _trackingUrlController.text.trim();
    final vendorNotes = _vendorNotesController.text.trim();
    String? newStatus;
    if (_selectedNewStatus != null && _selectedNewStatus != order.status) {
      newStatus = _selectedNewStatus;
    }

    final hasStatusChange = newStatus != null;
    final hasTrackingChange = tracking != (order.trackingNumber ?? '');
    final hasUrlChange = trackingUrl != (order.trackingUrl ?? '');
    final hasNotesChange = vendorNotes != (order.vendorNotes ?? '');
    final estStr = _estimatedDeliveryController.text.trim();
    final orderEst = order.estimatedDeliveryDate != null
        ? '${order.estimatedDeliveryDate!.year}-${order.estimatedDeliveryDate!.month.toString().padLeft(2, '0')}-${order.estimatedDeliveryDate!.day.toString().padLeft(2, '0')}'
        : '';
    final hasEstChange = estStr != orderEst;

    if (!hasStatusChange &&
        !hasTrackingChange &&
        !hasUrlChange &&
        !hasNotesChange &&
        !hasEstChange) {
      setState(() => _updateError = 'No changes to save');
      return;
    }

    if (newStatus == 'shipped' &&
        tracking.isEmpty &&
        (order.trackingNumber ?? '').isEmpty) {
      setState(() {
        _updateError = 'Tracking number is required when marking as shipped';
      });
      return;
    }

    setState(() {
      _updating = true;
      _updateError = null;
    });

    try {
      DateTime? estDelivery;
      if (estStr.isNotEmpty) {
        estDelivery = DateTime.tryParse(estStr);
      }

      final updated = await repo.updateOrder(
        orderId: order.id,
        status: newStatus,
        trackingNumber: hasTrackingChange ? tracking : null,
        trackingUrl: hasUrlChange ? trackingUrl : null,
        estimatedDeliveryDate: hasEstChange ? estDelivery : null,
        clearEstimatedDelivery: hasEstChange && estStr.isEmpty,
        vendorNotes: hasNotesChange ? vendorNotes : null,
      );

      if (mounted && updated != null) {
        setState(() {
          _order = updated;
          _updating = false;
          _updateError = null;
          _syncFormControllers(updated);
        });
      } else {
        setState(() {
          _updating = false;
          _updateError = _updateError ?? 'Failed to update order';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _updating = false;
          _updateError = e.toString().replaceFirst('Exception: ', '');
        });
      }
    }
  }

  String? _selectedNewStatus;

  @override
  Widget build(BuildContext context) {
    if (_loading && _order == null) {
      return Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        appBar: AppBar(
          backgroundColor: Colors.white,
          foregroundColor: const Color(0xFF1A1F36),
          elevation: 0,
          title: const Text(
            'Order',
            style: TextStyle(fontWeight: FontWeight.w600),
          ),
        ),
        body: const Center(
          child: CircularProgressIndicator(
            strokeWidth: 2.5,
            color: Color(0xFF2563EB),
          ),
        ),
      );
    }

    if (_error != null && _order == null) {
      return Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        appBar: AppBar(
          backgroundColor: Colors.white,
          foregroundColor: const Color(0xFF1A1F36),
          elevation: 0,
          title: const Text(
            'Order',
            style: TextStyle(fontWeight: FontWeight.w600),
          ),
        ),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: const BoxDecoration(
                    color: Color(0xFFFEE2E2),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.error_outline_rounded,
                    size: 32,
                    color: Color(0xFFDC2626),
                  ),
                ),
                const SizedBox(height: 16),
                const Text(
                  'Unable to load order',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF1A1F36),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  _error!,
                  style: TextStyle(color: Colors.grey[500], fontSize: 13),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                FilledButton.icon(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.arrow_back_rounded, size: 18),
                  label: const Text('Go back'),
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFF2563EB),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final order = _order!;
    final sColor = _statusColor(order.status);
    final sBg = _statusBg(order.status);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF1A1F36),
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(
          'Order #${order.orderNumber}',
          style: const TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w600,
            color: Color(0xFF1A1F36),
          ),
        ),
        actions: [
          if (_isInvoiceReady(order))
            IconButton(
              onPressed: _isDownloadingInvoice ? null : _downloadInvoice,
              icon: _isDownloadingInvoice
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.download_outlined),
              tooltip: 'Download invoice',
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        color: const Color(0xFF2563EB),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Hero card – order summary
              _buildHeroCard(order, sColor, sBg),
              const SizedBox(height: 16),

              // Order Timeline
              _buildSection(
                icon: Icons.timeline_rounded,
                title: 'Order Timeline',
                child: _buildOrderTimeline(order),
              ),
              const SizedBox(height: 12),

              // Customer
              _buildSection(
                icon: Icons.person_rounded,
                title: 'Customer',
                child: order.customer != null
                    ? _buildCustomerRow(order.customer!)
                    : const Text(
                        'Customer info not available',
                        style: TextStyle(
                          color: Color(0xFF94A3B8),
                          fontSize: 14,
                        ),
                      ),
              ),
              const SizedBox(height: 12),

              // Shipping Address
              if (order.shippingAddress != null) ...[
                _buildSection(
                  icon: Icons.local_shipping_rounded,
                  title: 'Shipping Address',
                  child: _buildAddressContent(order.shippingAddress!),
                ),
                const SizedBox(height: 12),
              ],

              // Payment
              if (order.payments.isNotEmpty) ...[
                _buildSection(
                  icon: Icons.payment_rounded,
                  title: 'Payment',
                  child: _buildPaymentContent(order.payments.first),
                ),
                const SizedBox(height: 12),
              ],

              // Order Items
              _buildSection(
                icon: Icons.shopping_bag_rounded,
                title: 'Order Items',
                child: _buildOrderItemsContent(order),
              ),

              // Customer Notes
              if (order.customerNotes != null &&
                  order.customerNotes!.isNotEmpty) ...[
                const SizedBox(height: 12),
                _buildSection(
                  icon: Icons.note_rounded,
                  title: 'Customer Notes',
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: const Color(0xFFBFDBFE).withOpacity(0.6),
                      ),
                    ),
                    child: Text(
                      order.customerNotes!,
                      style: const TextStyle(
                        fontSize: 14,
                        color: Color(0xFF1E40AF),
                        height: 1.5,
                      ),
                    ),
                  ),
                ),
              ],

              // Tracking
              if (order.trackingNumber != null &&
                  order.trackingNumber!.isNotEmpty) ...[
                const SizedBox(height: 12),
                _buildSection(
                  icon: Icons.pin_drop_rounded,
                  title: 'Tracking',
                  child: _buildTrackingContent(order),
                ),
              ],

              // Update Order
              const SizedBox(height: 12),
              _buildUpdateOrderSection(order),

              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeroCard(OrderDetail order, Color sColor, Color sBg) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
          BoxShadow(
            color: Colors.black.withOpacity(0.02),
            blurRadius: 2,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 4,
                height: 44,
                decoration: BoxDecoration(
                  color: sColor,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Placed on ${_formatDate(order.createdAt)}',
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.grey[500],
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _formatCurrency(order.totalAmount),
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF1A1F36),
                        letterSpacing: -0.5,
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
                  color: sBg,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: sColor.withOpacity(0.2)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(_statusIcon(order.status), size: 14, color: sColor),
                    const SizedBox(width: 5),
                    Text(
                      order.status[0].toUpperCase() + order.status.substring(1),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: sColor,
                        letterSpacing: 0.2,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildCustomerRow(OrderCustomer customer) {
    return Row(
      children: [
        Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                const Color(0xFF2563EB).withOpacity(0.15),
                const Color(0xFF7C3AED).withOpacity(0.15),
              ],
            ),
            shape: BoxShape.circle,
          ),
          alignment: Alignment.center,
          child: Text(
            _initials(customer.fullName),
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: Color(0xFF2563EB),
            ),
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                customer.fullName ?? 'Customer',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF1A1F36),
                ),
              ),
              if (customer.email != null) ...[
                const SizedBox(height: 2),
                Text(
                  customer.email!,
                  style: TextStyle(fontSize: 13, color: Colors.grey[500]),
                ),
              ],
              if (customer.phone != null) ...[
                const SizedBox(height: 2),
                Row(
                  children: [
                    Icon(
                      Icons.phone_rounded,
                      size: 13,
                      color: Colors.grey[500],
                    ),
                    const SizedBox(width: 4),
                    Text(
                      customer.phone!,
                      style: TextStyle(fontSize: 13, color: Colors.grey[500]),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildAddressContent(OrderAddress addr) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          addr.fullName ?? '',
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: Color(0xFF1A1F36),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          _formatAddress(addr),
          style: TextStyle(fontSize: 13, color: Colors.grey[500], height: 1.4),
        ),
        if (addr.phone != null) ...[
          const SizedBox(height: 8),
          Row(
            children: [
              Icon(Icons.phone_rounded, size: 14, color: Colors.grey[500]),
              const SizedBox(width: 6),
              Text(
                addr.phone!,
                style: TextStyle(fontSize: 13, color: Colors.grey[500]),
              ),
            ],
          ),
        ],
      ],
    );
  }

  Widget _buildPaymentContent(OrderPayment payment) {
    final status = _formatPaymentStatus(payment.status);
    final pColor = _paymentStatusColor(payment.status);
    final pBg = _paymentStatusBg(payment.status);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: pBg,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: pColor.withOpacity(0.2)),
              ),
              child: Text(
                status,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: pColor,
                ),
              ),
            ),
            if (payment.gateway != null) ...[
              const SizedBox(width: 8),
              Text(
                payment.gateway!.replaceAll('_', ' '),
                style: TextStyle(fontSize: 12, color: Colors.grey[500]),
              ),
            ],
          ],
        ),
        const SizedBox(height: 12),
        _DetailRow(
          'Amount',
          payment.amount != null ? _formatCurrency(payment.amount!) : '—',
        ),
        if (payment.paidAt != null)
          _DetailRow('Paid at', _formatDateTime(payment.paidAt)),
      ],
    );
  }

  Widget _buildOrderItemsContent(OrderDetail order) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ...order.orderItems.map(
          (item) => Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildProductImage(item.productImageUrl),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.productName ?? 'Product',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF1A1F36),
                        ),
                      ),
                      if (item.variantName != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          item.variantName!,
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[500],
                          ),
                        ),
                      ],
                      const SizedBox(height: 4),
                      Text(
                        'Qty: ${item.quantity} × ${_formatCurrency(item.unitPrice)}',
                        style: TextStyle(fontSize: 12, color: Colors.grey[500]),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  _formatCurrency(item.totalPrice),
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF1A1F36),
                  ),
                ),
              ],
            ),
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Column(
            children: [
              _DetailRow('Subtotal', _formatCurrency(order.subtotal)),
              if (order.taxAmount > 0)
                _DetailRow('Tax', _formatCurrency(order.taxAmount)),
              if (order.shippingAmount > 0)
                _DetailRow('Shipping', _formatCurrency(order.shippingAmount)),
              if (order.discountAmount > 0)
                _DetailRow(
                  'Discount',
                  '-${_formatCurrency(order.discountAmount)}',
                ),
              if (order.commissionAmount > 0)
                _DetailRow(
                  'Commission',
                  _formatCurrency(order.commissionAmount),
                ),
              const SizedBox(height: 8),
              const Divider(height: 1),
              const SizedBox(height: 8),
              _DetailRow(
                'Total',
                _formatCurrency(order.totalAmount),
                bold: true,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildProductImage(String? url) {
    if (url != null && url.isNotEmpty) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(10),
        child: Image.network(
          url,
          width: 56,
          height: 56,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _buildPlaceholderImage(),
        ),
      );
    }
    return _buildPlaceholderImage();
  }

  Widget _buildPlaceholderImage() {
    return Container(
      width: 56,
      height: 56,
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(
        Icons.image_not_supported_rounded,
        color: Colors.grey[400],
        size: 24,
      ),
    );
  }

  Widget _buildTrackingContent(OrderDetail order) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(
              Icons.confirmation_number_rounded,
              size: 16,
              color: Colors.grey[500],
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                order.trackingNumber!,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF1A1F36),
                  fontFamily: 'monospace',
                ),
              ),
            ),
          ],
        ),
        if (order.trackingUrl != null && order.trackingUrl!.isNotEmpty) ...[
          const SizedBox(height: 12),
          InkWell(
            onTap: () async {
              final uri = Uri.tryParse(order.trackingUrl!);
              if (uri != null) {
                await launchUrl(uri, mode: LaunchMode.externalApplication);
              }
            },
            borderRadius: BorderRadius.circular(8),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: const Color(0xFF2563EB).withOpacity(0.08),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: const Color(0xFF2563EB).withOpacity(0.2),
                ),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.open_in_new_rounded,
                    size: 18,
                    color: Color(0xFF2563EB),
                  ),
                  SizedBox(width: 8),
                  Text(
                    'Track shipment',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF2563EB),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
        if (order.estimatedDeliveryDate != null) ...[
          const SizedBox(height: 10),
          Row(
            children: [
              Icon(Icons.schedule_rounded, size: 14, color: Colors.grey[500]),
              const SizedBox(width: 6),
              Text(
                'Est. delivery: ${_formatDate(order.estimatedDeliveryDate)}',
                style: TextStyle(fontSize: 13, color: Colors.grey[500]),
              ),
            ],
          ),
        ],
      ],
    );
  }

  Widget _buildOrderTimeline(OrderDetail order) {
    final steps = <_TimelineStep>[];
    final status = order.status.toLowerCase();

    // Cancelled flow: just Placed → Cancelled
    if (status == 'cancelled') {
      steps.add(
        _TimelineStep(
          label: 'Order placed',
          timestamp: order.createdAt,
          done: true,
          isCurrent: false,
          icon: Icons.shopping_cart_rounded,
        ),
      );
      steps.add(
        _TimelineStep(
          label: 'Cancelled',
          timestamp: order.updatedAt,
          done: true,
          isCurrent: true,
          icon: Icons.cancel_rounded,
        ),
      );
      return _buildTimelineColumn(steps);
    }

    // Returned/Refunded: full path + final step
    if (status == 'returned' || status == 'refunded') {
      steps.addAll(_buildNormalTimelineSteps(order));
      steps.add(
        _TimelineStep(
          label: status == 'refunded' ? 'Refunded' : 'Returned',
          timestamp: order.updatedAt,
          done: true,
          isCurrent: true,
          icon: Icons.replay_rounded,
        ),
      );
      return _buildTimelineColumn(steps);
    }

    // Normal flow: Placed → Confirmed → Processing → Shipped → Delivered
    steps.addAll(_buildNormalTimelineSteps(order));
    return _buildTimelineColumn(steps);
  }

  List<_TimelineStep> _buildNormalTimelineSteps(OrderDetail order) {
    final status = order.status.toLowerCase();
    final hasConfirmed = [
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'returned',
      'refunded',
    ].contains(status);
    final hasProcessing = [
      'processing',
      'shipped',
      'delivered',
      'returned',
      'refunded',
    ].contains(status);
    final hasShipped =
        ['shipped', 'delivered', 'returned', 'refunded'].contains(status) ||
        order.shippedAt != null;
    final hasDelivered =
        ['delivered', 'returned', 'refunded'].contains(status) ||
        order.deliveredAt != null;

    final isConfirmed = status == 'confirmed';
    final isProcessing = status == 'processing';
    final isShipped = status == 'shipped';
    final isDelivered = status == 'delivered';

    return [
      _TimelineStep(
        label: 'Order placed',
        timestamp: order.createdAt,
        done: true,
        isCurrent: status == 'pending',
        icon: Icons.shopping_cart_rounded,
      ),
      _TimelineStep(
        label: 'Order confirmed',
        timestamp: hasConfirmed ? (order.updatedAt ?? order.createdAt) : null,
        done: hasConfirmed && !isConfirmed,
        isCurrent: isConfirmed,
        icon: Icons.thumb_up_alt_rounded,
      ),
      _TimelineStep(
        label: 'Processing',
        timestamp: hasProcessing ? (order.updatedAt ?? order.createdAt) : null,
        done: hasProcessing && !isProcessing,
        isCurrent: isProcessing,
        icon: Icons.sync_rounded,
      ),
      _TimelineStep(
        label: 'Shipped',
        timestamp: order.shippedAt,
        done: hasShipped && !isShipped,
        isCurrent: isShipped,
        icon: Icons.local_shipping_rounded,
      ),
      _TimelineStep(
        label: 'Delivered',
        timestamp: order.deliveredAt,
        done: hasDelivered && !isDelivered,
        isCurrent: isDelivered,
        icon: Icons.check_circle_rounded,
      ),
    ];
  }

  Widget _buildTimelineColumn(List<_TimelineStep> steps) {
    return Column(
      children: [
        for (int i = 0; i < steps.length; i++) ...[
          _TimelineItem(
            step: steps[i],
            isFirst: i == 0,
            isLast: i == steps.length - 1,
            formatDateTime: _formatDateTime,
          ),
          if (i < steps.length - 1) const SizedBox(height: 4),
        ],
      ],
    );
  }

  Widget _buildUpdateOrderSection(OrderDetail order) {
    final validNext = _validNextStatuses(order.status);
    final isTerminal = validNext.isEmpty;

    return _buildSection(
      icon: Icons.edit_rounded,
      title: 'Update Order',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (isTerminal)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                'This order is in a terminal state. Status cannot be changed, but you can update vendor notes.',
                style: TextStyle(fontSize: 13, color: Colors.grey[600]),
              ),
            ),
          if (isTerminal) ...[
            const SizedBox(height: 14),
            // Vendor notes – always editable
            const Text(
              'Vendor notes',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1A1F36),
              ),
            ),
            const SizedBox(height: 6),
            TextField(
              controller: _vendorNotesController,
              enabled: !_updating,
              maxLines: 3,
              decoration: const InputDecoration(
                hintText: 'Add internal notes...',
              ),
            ),
            if (_updateError != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEE2E2),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  _updateError!,
                  style: const TextStyle(
                    fontSize: 13,
                    color: Color(0xFFDC2626),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: _updating ? null : () => _handleUpdateOrder(order),
                icon: _updating
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Icon(Icons.save_rounded, size: 18),
                label: Text(_updating ? 'Updating...' : 'Update notes'),
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF2563EB),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
              ),
            ),
          ] else ...[
            // Status dropdown
            const Text(
              'Status',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1A1F36),
              ),
            ),
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  value: _selectedNewStatus ?? order.status,
                  isExpanded: true,
                  items: [
                    DropdownMenuItem(
                      value: order.status,
                      child: Text(
                        '${order.status[0].toUpperCase()}${order.status.substring(1)} (Current)',
                        style: const TextStyle(fontSize: 14),
                      ),
                    ),
                    ...validNext.map(
                      (s) => DropdownMenuItem(
                        value: s,
                        child: Text(
                          '${s[0].toUpperCase()}${s.substring(1)}',
                          style: const TextStyle(fontSize: 14),
                        ),
                      ),
                    ),
                  ],
                  onChanged: _updating
                      ? null
                      : (v) => setState(() => _selectedNewStatus = v),
                ),
              ),
            ),
            const SizedBox(height: 14),

            // Tracking number
            const Text(
              'Tracking number',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1A1F36),
              ),
            ),
            const SizedBox(height: 6),
            TextField(
              controller: _trackingController,
              enabled: !_updating,
              decoration: const InputDecoration(
                hintText: 'Enter tracking number',
              ),
            ),
            const SizedBox(height: 12),

            // Tracking URL
            const Text(
              'Tracking URL',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1A1F36),
              ),
            ),
            const SizedBox(height: 6),
            TextField(
              controller: _trackingUrlController,
              enabled: !_updating,
              decoration: const InputDecoration(hintText: 'https://...'),
            ),
            const SizedBox(height: 12),

            // Estimated delivery
            const Text(
              'Estimated delivery',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1A1F36),
              ),
            ),
            const SizedBox(height: 6),
            TextField(
              controller: _estimatedDeliveryController,
              enabled: !_updating,
              decoration: const InputDecoration(hintText: 'YYYY-MM-DD'),
            ),
            const SizedBox(height: 12),

            // Vendor notes
            const Text(
              'Vendor notes',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1A1F36),
              ),
            ),
            const SizedBox(height: 6),
            TextField(
              controller: _vendorNotesController,
              enabled: !_updating,
              maxLines: 3,
              decoration: const InputDecoration(
                hintText: 'Add internal notes...',
              ),
            ),
            if (_updateError != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEE2E2),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  _updateError!,
                  style: const TextStyle(
                    fontSize: 13,
                    color: Color(0xFFDC2626),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: _updating ? null : () => _handleUpdateOrder(order),
                icon: _updating
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Icon(Icons.save_rounded, size: 18),
                label: Text(_updating ? 'Updating...' : 'Update order'),
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF2563EB),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSection({
    required IconData icon,
    required String title,
    required Widget child,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
          BoxShadow(
            color: Colors.black.withOpacity(0.02),
            blurRadius: 2,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: const Color(0xFF2563EB).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, size: 18, color: const Color(0xFF2563EB)),
              ),
              const SizedBox(width: 12),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF1A1F36),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow(this.label, this.value, {this.bold = false});

  final String label;
  final String value;
  final bool bold;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 13,
              color: Colors.grey[500],
              fontWeight: FontWeight.w500,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 13,
              fontWeight: bold ? FontWeight.w700 : FontWeight.w600,
              color: const Color(0xFF1A1F36),
            ),
          ),
        ],
      ),
    );
  }
}

class _TimelineStep {
  const _TimelineStep({
    required this.label,
    required this.timestamp,
    required this.done,
    required this.icon,
    this.isCurrent = false,
  });

  final String label;
  final DateTime? timestamp;
  final bool done;
  final IconData icon;
  final bool isCurrent;
}

class _TimelineItem extends StatelessWidget {
  const _TimelineItem({
    required this.step,
    required this.isFirst,
    required this.isLast,
    required this.formatDateTime,
  });

  final _TimelineStep step;
  final bool isFirst;
  final bool isLast;
  final String Function(DateTime?) formatDateTime;

  @override
  Widget build(BuildContext context) {
    final color = step.done
        ? const Color(0xFF16A34A)
        : step.isCurrent
        ? const Color(0xFF2563EB)
        : Colors.grey[300]!;

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Column(
          children: [
            if (!isFirst)
              Container(
                width: 2,
                height: 8,
                color: (step.done || step.isCurrent) ? color : Colors.grey[300],
              ),
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: (step.done || step.isCurrent)
                    ? color.withValues(alpha: 0.15)
                    : Colors.grey[100],
                shape: BoxShape.circle,
                border: Border.all(
                  color: color,
                  width: (step.done || step.isCurrent) ? 2 : 1,
                ),
              ),
              child: Icon(step.icon, size: 14, color: color),
            ),
            if (!isLast)
              Container(
                width: 2,
                height: 40,
                color: (step.done || step.isCurrent) ? color : Colors.grey[300],
              ),
          ],
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Padding(
            padding: EdgeInsets.only(bottom: isLast ? 0 : 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  step.label,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: (step.done || step.isCurrent)
                        ? FontWeight.w600
                        : FontWeight.w500,
                    color: (step.done || step.isCurrent)
                        ? const Color(0xFF1A1F36)
                        : Colors.grey[500],
                  ),
                ),
                if (step.timestamp != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    formatDateTime(step.timestamp),
                    style: TextStyle(fontSize: 12, color: Colors.grey[500]),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
