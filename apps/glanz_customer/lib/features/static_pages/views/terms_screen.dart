import 'package:flutter/material.dart';

const _primary = Color(0xFF2E338E);

class TermsScreen extends StatelessWidget {
  const TermsScreen({super.key});

  static const routeName = 'terms';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: const Text(
          'Terms & Conditions',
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
                    Icons.gavel_outlined,
                    color: Colors.white,
                    size: 36,
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Terms & Conditions',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Last updated: February 2026',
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
              '1. Acceptance of Terms',
              'By accessing and using the Glanz Costumes platform (website and '
                  'mobile application), you agree to be bound by these Terms and '
                  'Conditions. If you do not agree with any part of these terms, '
                  'please do not use our services.',
            ),

            _buildSection(
              '2. Account Registration',
              'You must provide accurate, complete, and current information when '
                  'creating an account. You are responsible for maintaining the '
                  'confidentiality of your account credentials and for all activities '
                  'that occur under your account.',
            ),

            _buildSection(
              '3. Products & Pricing',
              'All product descriptions, images, and pricing are provided as '
                  'accurately as possible. However, we do not warrant that product '
                  'descriptions, colours, or other content is accurate, complete, or '
                  'error-free. Prices are subject to change without prior notice.',
            ),

            _buildSection(
              '4. Orders & Payment',
              'Placing an order constitutes an offer to purchase. We reserve the '
                  'right to accept or decline any order. Payment must be made through '
                  'the accepted payment methods on our platform (online payment via '
                  'Razorpay or Cash on Delivery where available).',
            ),

            _buildSection(
              '5. Shipping & Delivery',
              'We aim to deliver orders within the estimated delivery timeframes. '
                  'However, delivery dates are estimates and not guaranteed. We are '
                  'not responsible for delays caused by circumstances beyond our '
                  'control, including weather, natural disasters, or carrier delays.',
            ),

            _buildSection(
              '6. Returns & Exchanges',
              'Products may be returned or exchanged within 7 days of delivery, '
                  'provided they are unused, in original packaging, and with all tags '
                  'attached. Certain items such as customised products, innerwear, '
                  'and sale items may not be eligible for return.',
            ),

            _buildSection(
              '7. Intellectual Property',
              'All content on the Glanz Costumes platform, including logos, images, '
                  'text, designs, and software, is the property of Glanz Costumes or '
                  'its licensors and is protected by intellectual property laws.',
            ),

            _buildSection(
              '8. Limitation of Liability',
              'Glanz Costumes shall not be liable for any indirect, incidental, or '
                  'consequential damages arising from the use of our platform or '
                  'products. Our liability is limited to the amount paid for the '
                  'specific product or service in question.',
            ),

            _buildSection(
              '9. Privacy',
              'Your use of our platform is also governed by our Privacy Policy. '
                  'Please review it to understand our data collection and usage practices.',
            ),

            _buildSection(
              '10. Changes to Terms',
              'We may update these Terms and Conditions from time to time. '
                  'Continued use of the platform after changes constitutes acceptance '
                  'of the revised terms.',
            ),

            _buildSection(
              '11. Contact Us',
              'If you have any questions about these Terms and Conditions, '
                  'please contact us at support@glanzcostumes.com.',
            ),

            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildSection(String title, String body) {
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
          Text(
            body,
            style: TextStyle(
              fontSize: 14,
              color: Colors.grey.shade700,
              height: 1.6,
            ),
          ),
        ],
      ),
    );
  }
}
