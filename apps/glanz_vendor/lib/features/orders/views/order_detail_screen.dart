import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/orders_controller.dart';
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

  @override
  void initState() {
    super.initState();
    _load();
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
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${d.day} ${months[d.month - 1]} ${d.year}';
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

  @override
  Widget build(BuildContext context) {
    if (_loading && _order == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Order')),
        body: const Center(child: CircularProgressIndicator(strokeWidth: 2)),
      );
    }

    if (_error != null && _order == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Order')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(_error!, style: const TextStyle(color: Colors.redAccent)),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Back'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final order = _order!;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text('Order #${order.orderNumber}'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Header
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Placed on ${_formatDate(order.createdAt)}',
                      style: const TextStyle(
                        fontSize: 13,
                        color: Color(0xFF6D7175),
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: _statusColor(order.status).withOpacity(0.15),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      order.status,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: _statusColor(order.status),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Customer
              _SectionCard(
                title: 'Customer Details',
                child: order.customer != null
                    ? Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            order.customer!.fullName ?? 'Customer',
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF202223),
                            ),
                          ),
                          if (order.customer!.email != null) ...[
                            const SizedBox(height: 4),
                            Text(
                              order.customer!.email!,
                              style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
                            ),
                          ],
                          if (order.customer!.phone != null) ...[
                            const SizedBox(height: 4),
                            Text(
                              order.customer!.phone!,
                              style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
                            ),
                          ],
                        ],
                      )
                    : const Text('Customer info not available', style: TextStyle(color: Color(0xFF6D7175))),
              ),
              const SizedBox(height: 12),

              // Shipping Address
              if (order.shippingAddress != null) ...[
                _SectionCard(
                  title: 'Shipping Address',
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        order.shippingAddress!.fullName ?? '',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                          color: Color(0xFF202223),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        _formatAddress(order.shippingAddress!),
                        style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
                      ),
                      if (order.shippingAddress!.phone != null) ...[
                        const SizedBox(height: 4),
                        Text(
                          order.shippingAddress!.phone!,
                          style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 12),
              ],

              // Payment
              if (order.payments.isNotEmpty) ...[
                _SectionCard(
                  title: 'Payment',
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _DetailRow('Status', _formatPaymentStatus(order.payments.first.status)),
                      _DetailRow('Gateway', order.payments.first.gateway?.replaceAll('_', ' ') ?? '—'),
                      _DetailRow('Amount', order.payments.first.amount != null
                          ? _formatCurrency(order.payments.first.amount!)
                          : '—'),
                      if (order.payments.first.paidAt != null)
                        _DetailRow('Paid at', _formatDate(order.payments.first.paidAt)),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
              ],

              // Order Items
              _SectionCard(
                title: 'Order Items',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    ...order.orderItems.map((item) => Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (item.productImageUrl != null && item.productImageUrl!.isNotEmpty)
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: Image.network(
                                    item.productImageUrl!,
                                    width: 48,
                                    height: 48,
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, __, ___) => const SizedBox(width: 48, height: 48),
                                  ),
                                )
                              else
                                Container(
                                  width: 48,
                                  height: 48,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFE1E3E5),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: const Icon(Icons.image_not_supported, color: Color(0xFF6D7175)),
                                ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item.productName ?? 'Product',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w500,
                                        color: Color(0xFF202223),
                                      ),
                                    ),
                                    if (item.variantName != null)
                                      Text(
                                        item.variantName!,
                                        style: const TextStyle(fontSize: 12, color: Color(0xFF6D7175)),
                                      ),
                                    Text(
                                      'Qty: ${item.quantity} × ${_formatCurrency(item.unitPrice)}',
                                      style: const TextStyle(fontSize: 12, color: Color(0xFF6D7175)),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                _formatCurrency(item.totalPrice),
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: Color(0xFF202223),
                                ),
                              ),
                            ],
                          ),
                        )),
                    const Divider(height: 24),
                    _DetailRow('Subtotal', _formatCurrency(order.subtotal)),
                    if (order.taxAmount > 0) _DetailRow('Tax', _formatCurrency(order.taxAmount)),
                    if (order.shippingAmount > 0) _DetailRow('Shipping', _formatCurrency(order.shippingAmount)),
                    if (order.discountAmount > 0) _DetailRow('Discount', '-${_formatCurrency(order.discountAmount)}'),
                    if (order.commissionAmount > 0) _DetailRow('Commission', _formatCurrency(order.commissionAmount)),
                    const SizedBox(height: 8),
                    _DetailRow('Total', _formatCurrency(order.totalAmount), bold: true),
                  ],
                ),
              ),

              // Customer Notes
              if (order.customerNotes != null && order.customerNotes!.isNotEmpty) ...[
                const SizedBox(height: 12),
                _SectionCard(
                  title: 'Customer Notes',
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: const Color(0xFFBFDBFE)),
                    ),
                    child: Text(
                      order.customerNotes!,
                      style: const TextStyle(fontSize: 14, color: Color(0xFF1E40AF)),
                    ),
                  ),
                ),
              ],

              // Tracking
              if (order.trackingNumber != null && order.trackingNumber!.isNotEmpty) ...[
                const SizedBox(height: 12),
                _SectionCard(
                  title: 'Tracking',
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        order.trackingNumber!,
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 14,
                          color: Color(0xFF202223),
                        ),
                      ),
                      if (order.trackingUrl != null && order.trackingUrl!.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        InkWell(
                          onTap: () {
                            // TODO: launch URL
                          },
                          child: const Text(
                            'Track shipment →',
                            style: TextStyle(
                              color: Color(0xFF2563EB),
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ],
                      if (order.estimatedDeliveryDate != null) ...[
                        const SizedBox(height: 4),
                        Text(
                          'Est. delivery: ${_formatDate(order.estimatedDeliveryDate)}',
                          style: const TextStyle(fontSize: 12, color: Color(0xFF6D7175)),
                        ),
                      ],
                    ],
                  ),
                ),
              ],

              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE1E3E5)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: Color(0xFF202223),
            ),
          ),
          const SizedBox(height: 12),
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
      padding: const EdgeInsets.only(bottom: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 13,
              fontWeight: bold ? FontWeight.w600 : FontWeight.w500,
              color: const Color(0xFF202223),
            ),
          ),
        ],
      ),
    );
  }
}
