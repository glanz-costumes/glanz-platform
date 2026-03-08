import 'package:flutter/material.dart';

const _primary = Color(0xFF2E338E);

class PrivacyPolicyScreen extends StatelessWidget {
  const PrivacyPolicyScreen({super.key});

  static const routeName = 'privacy-policy';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: const Text(
          'Privacy Policy',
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
                    Icons.shield_outlined,
                    color: Colors.white,
                    size: 36,
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Privacy Policy',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Your privacy matters to us',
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
              'Information We Collect',
              'When you use Glanz Costumes, we may collect the following information:',
              bullets: const [
                'Personal information: Name, email, phone number, shipping address',
                'Account credentials: Email and encrypted password',
                'Payment information: Processed securely through Razorpay (we do not store card details)',
                'Order history: Products purchased, order amounts, delivery details',
                'Device information: Device type, operating system, app version',
                'Usage data: Pages visited, search queries, interactions within the app',
              ],
            ),

            _buildSection(
              'How We Use Your Information',
              null,
              bullets: const [
                'Process and fulfil your orders',
                'Send order updates and delivery notifications',
                'Provide customer support',
                'Personalise your shopping experience with relevant recommendations',
                'Send promotional offers (only with your consent via Settings)',
                'Improve our platform and services',
                'Prevent fraud and ensure security',
              ],
            ),

            _buildSection(
              'Information Sharing',
              'We do not sell your personal information. We share data only with:',
              bullets: const [
                'Verified vendors — Only order-related info needed to fulfil your purchase',
                'Payment processors (Razorpay) — To process transactions securely',
                'Shipping partners — Name, address, and phone for delivery',
                'Analytics services — Anonymised usage data to improve our platform',
                'Law enforcement — When required by law or to protect our rights',
              ],
            ),

            _buildSection(
              'Data Security',
              'We implement industry-standard security measures to protect your data:',
              bullets: const [
                'All data is encrypted in transit using TLS/SSL',
                'Passwords are hashed and never stored in plain text',
                'Payment data is processed through PCI-DSS compliant systems',
                'Access to personal data is restricted to authorised personnel',
                'Regular security audits and updates',
              ],
            ),

            _buildSection(
              'Your Rights',
              'You have the right to:',
              bullets: const [
                'Access and download your personal data',
                'Update or correct your information via Profile settings',
                'Delete your account by contacting support',
                'Opt out of promotional communications via Settings',
                'Request information about how your data is used',
              ],
            ),

            _buildSection(
              'Cookies & Tracking',
              'Our mobile app may use local storage and analytics tools to '
                  'improve your experience. You can manage notification and '
                  'email preferences from the Settings page in your account.',
            ),

            _buildSection(
              'Data Retention',
              'We retain your personal data for as long as your account is '
                  'active or as needed to provide services. Order data is retained '
                  'for a minimum of 5 years for tax and compliance purposes. '
                  'You may request deletion of your account at any time.',
            ),

            _buildSection(
              'Children\'s Privacy',
              'Our services are not intended for children under 13 years of age. '
                  'We do not knowingly collect personal information from children. '
                  'If you believe a child has provided us with personal data, '
                  'please contact us to have it removed.',
            ),

            _buildSection(
              'Changes to This Policy',
              'We may update this Privacy Policy from time to time. We will '
                  'notify you of significant changes through in-app notifications '
                  'or email. Continued use constitutes acceptance of the updated policy.',
            ),

            _buildSection(
              'Contact Us',
              'If you have questions or concerns about this Privacy Policy, '
                  'please contact us:\n\n'
                  'Email: support@glanzcostumes.com\n'
                  'Website: glanzcostumes.com/contact',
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
