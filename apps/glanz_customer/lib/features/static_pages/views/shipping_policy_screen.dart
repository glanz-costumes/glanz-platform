import 'package:flutter/material.dart';

const _primary = Color(0xFF2E338E);

class ShippingPolicyScreen extends StatelessWidget {
  const ShippingPolicyScreen({super.key});

  static const routeName = 'shipping-policy';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: const Text(
          'Shipping Policy',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: _primary,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                children: [
                  const Icon(
                    Icons.local_shipping_outlined,
                    color: Colors.white,
                    size: 36,
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Shipping Policy',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Fast & reliable delivery',
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.7),
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            _buildSection(
              'Shipping Charges',
              null,
              bullets: const [
                'FREE shipping on all orders above ₹1,999',
                'Flat ₹99 shipping fee for orders below ₹1,999',
                'No hidden charges — the total shown at checkout is what you pay',
              ],
            ),

            _buildSection(
              'Delivery Timeframes',
              null,
              bullets: const [
                'Standard delivery: 5–7 business days (Mon–Sat)',
                'Metro cities may receive orders within 3–5 business days',
                'Remote locations may take up to 10 business days',
                'Business days exclude Sundays and public holidays',
              ],
            ),

            _buildSection(
              'Shipping Partners',
              'We ship through trusted courier partners to ensure your '
                  'order reaches you safely. Once your order is shipped, you '
                  'will receive a tracking number via email and in-app notification.',
            ),

            _buildSection(
              'Order Tracking',
              'You can track your order through the "My Orders" section in '
                  'your account. Order status updates include:',
              bullets: const [
                'Placed — Your order has been received',
                'Confirmed — Order accepted by the vendor',
                'Packed — Being packaged for shipment',
                'Shipped — Handed over to the courier',
                'Delivered — Successfully delivered to you',
              ],
            ),

            _buildSection(
              'Undelivered Orders',
              'If a delivery attempt fails, the courier will make up to 2 '
                  'additional attempts. If the order remains undelivered, it '
                  'will be returned to us and we will contact you to arrange '
                  'reshipment or issue a refund.',
            ),

            _buildSection(
              'Damaged or Incorrect Items',
              'If you receive a damaged or incorrect product, please report '
                  'it within 48 hours of delivery through the "Request Return" '
                  'option on your order detail page. We will arrange a free '
                  'pickup and send a replacement or issue a refund.',
            ),

            // Highlight card
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: const Color(0xFFF0FDF4),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFDCFCE7)),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.info_outline,
                    size: 24,
                    color: Colors.green.shade700,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Add ₹1,999 or more to your cart to enjoy free shipping!',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: Colors.green.shade800,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildSection(String title, String? body, {List<String>? bullets}) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 10),
          if (body != null)
            Padding(
              padding: EdgeInsets.only(bottom: bullets != null ? 10 : 0),
              child: Text(
                body,
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.grey.shade700,
                  height: 1.6,
                ),
              ),
            ),
          if (bullets != null)
            ...bullets.map(
              (b) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      margin: const EdgeInsets.only(top: 6),
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: _primary,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        b,
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey.shade700,
                          height: 1.5,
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
}
