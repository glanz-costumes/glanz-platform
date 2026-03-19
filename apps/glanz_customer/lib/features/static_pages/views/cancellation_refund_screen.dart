import 'package:flutter/material.dart';

const _primary = Color(0xFF2E338E);

class CancellationRefundScreen extends StatelessWidget {
  const CancellationRefundScreen({super.key});

  static const routeName = 'cancellation-refund';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: const Text(
          'Cancellation & Refund',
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
                    Icons.replay_outlined,
                    color: Colors.white,
                    size: 36,
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Cancellation & Refund',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Our hassle-free policy',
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
              'Order Cancellation',
              'You may cancel your order at any time before it has been shipped. '
                  'To cancel, go to "My Orders" → select the order → tap "Cancel Order".',
              bullets: const [
                'Orders with status Pending, Placed, or Confirmed can be cancelled',
                'Once an order is Packed or Shipped, it cannot be cancelled',
                'For shipped orders, you may request a return after delivery',
              ],
            ),

            _buildSection(
              'Refund for Cancelled Orders',
              null,
              bullets: const [
                'Online payments: Full refund to original payment method within 5–7 business days',
                'COD orders: No refund processing needed as no payment was made',
                'Partial cancellations: Refund for cancelled items only',
              ],
            ),

            _buildSection(
              'Returns',
              'We accept returns within 7 days of delivery. To initiate a return:',
              bullets: const [
                'Go to "My Orders" → Order Details → "Request Return / Exchange"',
                'Select the items you wish to return',
                'Choose a reason and submit your request',
                'Our team will review and approve eligible returns within 24–48 hours',
              ],
            ),

            _buildSection(
              'Return Eligibility',
              'To be eligible for a return, products must be:',
              bullets: const [
                'Unused and in original condition',
                'In original packaging with all tags attached',
                'Returned within 7 days of delivery',
              ],
            ),

            _buildSection(
              'Non-Returnable Items',
              null,
              bullets: const [
                'Customised or personalised products',
                'Innerwear and swimwear',
                'Products purchased during final sale or clearance',
                'Items without original tags or packaging',
              ],
            ),

            _buildSection(
              'Refund for Returns',
              null,
              bullets: const [
                'Refund will be processed within 5–7 business days after pickup',
                'Online payments: Refunded to original payment method',
                'COD orders: Refunded via bank transfer (you will be asked for bank details)',
                'Shipping charges are non-refundable unless the return is due to a defective or incorrect product',
              ],
            ),

            _buildSection(
              'Exchanges',
              'You may request an exchange for a different size or colour, '
                  'subject to availability. Exchange requests follow the same '
                  'process as returns. If the replacement item has a price '
                  'difference, you will be charged or refunded accordingly.',
            ),

            // Help card
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: const Color(0xFFF0F4FF),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFDBE4FF)),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.support_agent_outlined,
                    size: 24,
                    color: _primary,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Need help? Contact us at support@glanzcostumes.com',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: Colors.indigo.shade800,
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
