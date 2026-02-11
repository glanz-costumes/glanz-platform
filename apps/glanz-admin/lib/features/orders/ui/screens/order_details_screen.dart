import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../../logic/order_provider.dart';
import '../../data/models/order_model.dart';
import '../widgets/order_status_badge.dart';
import 'package:url_launcher/url_launcher.dart';

class OrderDetailsScreen extends StatefulWidget {
  final String orderId;

  const OrderDetailsScreen({super.key, required this.orderId});

  @override
  State<OrderDetailsScreen> createState() => _OrderDetailsScreenState();
}

class _OrderDetailsScreenState extends State<OrderDetailsScreen> {
  Order? _order;
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchOrderDetails();
  }

  Future<void> _fetchOrderDetails() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });

    final order = await context.read<OrderProvider>().fetchOrderDetails(widget.orderId);

    if (mounted) {
      setState(() {
        _order = order;
        _isLoading = false;
        if (order == null) {
          _error = 'Failed to load order details';
        }
      });
    }
  }

  Future<void> _makePhoneCall(String phoneNumber) async {
    final Uri launchUri = Uri(
      scheme: 'tel',
      path: phoneNumber,
    );
    try {
      if (await canLaunchUrl(launchUri)) {
        await launchUrl(launchUri);
      } else {
        throw 'Could not launch $launchUri';
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Could not make call: $e')));
      }
    }
  }

  Future<void> _openWhatsApp(String phoneNumber) async {
    // Basic cleanup
    String phone = phoneNumber.replaceAll(RegExp(r'[^0-9]'), '');
    // Assume India if 10 digits and starts with 6-9, or just prepend 91 if length is 10
    if (phone.length == 10) {
      phone = '91$phone';
    }
    
    final Uri launchUri = Uri.parse("https://wa.me/$phone");
    try {
      if (await canLaunchUrl(launchUri)) {
        await launchUrl(launchUri, mode: LaunchMode.externalApplication);
      } else {
         // Fallback for web or if standard launch fails
         await launchUrl(launchUri);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Could not open WhatsApp: $e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Order Details')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null || _order == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Order Details')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: Colors.red),
              const SizedBox(height: 16),
              Text(_error ?? 'Order not found'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: _fetchOrderDetails,
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }

    final order = _order!;
    final currencyFormatter = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 2);
    final dateFormat = DateFormat('MMM d, yyyy • h:mm a');

    return Scaffold(
      appBar: AppBar(
        title: Text('Order ${order.orderNumber}'),
        actions: [
          IconButton(
            icon: const Icon(Icons.file_download_outlined),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Invoice download coming soon')),
              );
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Header Card
            _buildCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Flexible(
                        child: Text(
                          'Order #${order.orderNumber}',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 8),
                      OrderStatusBadge(status: order.status, isLarge: true),
                    ],
                  ),
                  const SizedBox(height: 8),
              Text(
                'Placed on ${dateFormat.format(order.createdAt.toLocal())}',
                style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 2. Order Items
        const Text(
          'Items',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        if (order.items != null)
          ...order.items!.map((item) => _buildOrderItem(item, currencyFormatter)),
        
        const SizedBox(height: 16),

        // 3. Payment & Totals
        _buildCard(
          title: 'Payment Details',
          child: Column(
            children: [
              _buildInfoRow('Subtotal', currencyFormatter.format(order.subtotal)),
              if (order.discountAmount > 0)
                _buildInfoRow('Discount', '-${currencyFormatter.format(order.discountAmount)}', color: Colors.green),
              if (order.taxAmount > 0)
                _buildInfoRow('Tax (GST)', currencyFormatter.format(order.taxAmount)),
              if (order.shippingAmount > 0)
                _buildInfoRow('Shipping', currencyFormatter.format(order.shippingAmount)),
              const Divider(),
              _buildInfoRow(
                'Total Amount',
                currencyFormatter.format(order.totalAmount),
                isBold: true,
                fontSize: 16,
              ),
              const SizedBox(height: 12),
              const Divider(),
              const SizedBox(height: 8),
              _buildInfoRow('Payment Method', order.paymentMethod?.toUpperCase() ?? 'N/A'),
               _buildInfoRow(
                'Payment Status',
                order.paymentStatus?.toUpperCase() ?? 'PENDING',
                color: (order.paymentStatus?.toLowerCase() == 'completed' || order.paymentStatus?.toLowerCase() == 'paid') 
                    ? Colors.green 
                    : Colors.orange,
                isBold: true,
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 4. Customer & Shipping
        _buildCard(
          title: 'Customer & Shipping',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildLabel('Customer'),
              Text(order.customer?.fullName ?? 'Unknown', style: const TextStyle(fontWeight: FontWeight.w500)),
              Text(order.customer?.email ?? '', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
              Text(order.customer?.phone ?? '', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
              
              if (order.customer?.phone != null && order.customer!.phone!.isNotEmpty) ...[
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => _makePhoneCall(order.customer!.phone!),
                        icon: const Icon(Icons.call, size: 18),
                        label: const Text('Call'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.green,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 0, horizontal: 8),
                          visualDensity: VisualDensity.compact,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => _openWhatsApp(order.customer!.phone!),
                        icon: const Icon(Icons.chat_bubble_outline, size: 18),
                        label: const Text('WhatsApp'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF25D366),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 0, horizontal: 8),
                          visualDensity: VisualDensity.compact,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
              
              const SizedBox(height: 12),
              const Divider(),
              const SizedBox(height: 8),
              
              _buildLabel('Shipping Address'),
              if (order.shippingAddress != null) ...[
                Text(order.shippingAddress!['address_line1'] ?? ''),
                if (order.shippingAddress!['address_line2'] != null)
                  Text(order.shippingAddress!['address_line2']),
                Text(
                  '${order.shippingAddress!['city']}, ${order.shippingAddress!['state'] ?? ''} ${order.shippingAddress!['pincode'] ?? ''}',
                ),
                Text('India'), // Assuming India mainly
              ] else
                const Text('No shipping address provided'),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 5. Vendor Info
        _buildCard(
          title: 'Vendor',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                order.vendor?.storeName ?? 'Unknown Vendor',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
              ),
              if (order.vendor?.email != null)
                Text(order.vendor!.email!, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
            ],
          ),
        ),
        
        // Bottom spacing (for FAB or just padding)
        const SizedBox(height: 80),
      ],
    ),
  ),
  floatingActionButton: FloatingActionButton.extended(
    onPressed: () {
      // TODO: Open status update bottom sheet
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Update status coming soon')),
      );
    },
    label: const Text('Update Status'),
    icon: const Icon(Icons.edit_outlined),
  ),
  );
  }

  Widget _buildCard({required Widget child, String? title}) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (title != null) ...[
              Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              const Divider(height: 1),
              const SizedBox(height: 12),
            ],
            child,
          ],
        ),
      ),
    );
  }

  Widget _buildOrderItem(OrderItem item, NumberFormat currencyFormatter) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Image Placeholder (100x100)
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: Colors.grey.shade100,
                borderRadius: BorderRadius.circular(8),
                image: item.productImageUrl != null
                    ? DecorationImage(image: NetworkImage(item.productImageUrl!), fit: BoxFit.cover)
                    : null,
              ),
              child: item.productImageUrl == null
                  ? Icon(Icons.image_not_supported_outlined, color: Colors.grey.shade400)
                  : null,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.productName,
                    style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  if (item.variantName != null)
                    Text(
                      item.variantName!,
                      style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                    ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Text(
                        '${item.quantity} x ${currencyFormatter.format(item.unitPrice)}',
                        style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            Text(
              currencyFormatter.format(item.totalPrice),
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value, {Color? color, bool isBold = false, double fontSize = 14}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
          const SizedBox(width: 16), // Spacing
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: TextStyle(
                color: color ?? Colors.black87,
                fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
                fontSize: fontSize,
              ),
              overflow: TextOverflow.ellipsis,
              maxLines: 2,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLabel(String label) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Text(
        label.toUpperCase(),
        style: TextStyle(
          color: Colors.grey.shade500,
          fontSize: 11,
          fontWeight: FontWeight.w600,
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}
