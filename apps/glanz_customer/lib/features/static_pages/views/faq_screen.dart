import 'package:flutter/material.dart';

const _primary = Color(0xFF2E338E);

class FaqScreen extends StatelessWidget {
  const FaqScreen({super.key});

  static const routeName = 'faq';

  static const _faqItems = <_FaqItem>[
    _FaqItem(
      question: 'How do I place an order?',
      answer:
          'Browse our collection, select the product you like, choose '
          'your size and color, and tap "Add to Cart". When ready, go to '
          'your cart and proceed to checkout. You can pay online via '
          'Razorpay or choose Cash on Delivery where available.',
    ),
    _FaqItem(
      question: 'What payment methods do you accept?',
      answer:
          'We accept UPI, credit cards, debit cards, net banking, and '
          'popular wallets through our Razorpay payment gateway. Cash on '
          'Delivery (COD) may also be available in select areas.',
    ),
    _FaqItem(
      question: 'How long does delivery take?',
      answer:
          'Standard delivery typically takes 5-7 business days. '
          'Express delivery options may be available for select pin codes. '
          'You can track your order status from the "My Orders" section.',
    ),
    _FaqItem(
      question: 'What is your return policy?',
      answer:
          'We offer a 7-day easy return policy from the date of delivery. '
          'Items must be unused, unwashed, and in their original packaging '
          'with all tags attached. Customized or made-to-order items cannot '
          'be returned.',
    ),
    _FaqItem(
      question: 'How do I track my order?',
      answer:
          'Go to "My Orders" from your account. Select the order you '
          'want to track. You\'ll see the current status and tracking '
          'information once your order has been shipped.',
    ),
    _FaqItem(
      question: 'Can I cancel my order?',
      answer:
          'Yes, you can cancel your order if it has not been shipped yet. '
          'Go to "My Orders", select the order, and tap "Cancel Order". '
          'Once shipped, cancellation is not possible, but you can initiate '
          'a return after delivery.',
    ),
    _FaqItem(
      question: 'How do I change my shipping address?',
      answer:
          'You can manage your saved addresses from "Account > Shipping '
          'Addresses". Note that the address cannot be changed once an order '
          'has been placed. Make sure to select the correct address during '
          'checkout.',
    ),
    _FaqItem(
      question: 'Are the product images accurate?',
      answer:
          'We strive to display products as accurately as possible. However, '
          'slight color variations may occur due to screen settings and '
          'lighting conditions during photography. Please refer to the '
          'product description for exact details.',
    ),
    _FaqItem(
      question: 'How do I contact customer support?',
      answer:
          'You can reach us via phone, WhatsApp, or email. Visit the '
          '"Contact Us" page in the app for our contact details and '
          'business hours. We typically respond within 24 hours.',
    ),
    _FaqItem(
      question: 'Is my payment information secure?',
      answer:
          'Absolutely! All payments are processed through Razorpay, a '
          'PCI-DSS compliant payment gateway. We never store your card '
          'details on our servers. Your transactions are protected with '
          'industry-standard encryption.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: const Text(
          'FAQs',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Header
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(24),
            margin: const EdgeInsets.only(bottom: 20),
            decoration: BoxDecoration(
              color: _primary.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _primary.withValues(alpha: 0.12)),
            ),
            child: Column(
              children: [
                const Icon(
                  Icons.help_outline_rounded,
                  color: _primary,
                  size: 40,
                ),
                const SizedBox(height: 12),
                const Text(
                  'Frequently Asked Questions',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF111827),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Find quick answers to common questions',
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
                ),
              ],
            ),
          ),

          // FAQ items
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.grey.shade100),
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: ExpansionPanelList.radio(
                elevation: 0,
                expandedHeaderPadding: EdgeInsets.zero,
                children: _faqItems.asMap().entries.map((entry) {
                  return ExpansionPanelRadio(
                    value: entry.key,
                    canTapOnHeader: true,
                    headerBuilder: (context, isExpanded) {
                      return ListTile(
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 4,
                        ),
                        title: Text(
                          entry.value.question,
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: isExpanded
                                ? FontWeight.w700
                                : FontWeight.w600,
                            color: isExpanded
                                ? _primary
                                : const Color(0xFF111827),
                          ),
                        ),
                      );
                    },
                    body: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      child: Text(
                        entry.value.answer,
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.grey.shade700,
                          height: 1.6,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ),

          const SizedBox(height: 24),

          // Still need help?
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.grey.shade100),
            ),
            child: Column(
              children: [
                Text(
                  'Still have questions?',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: Colors.grey.shade800,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Our support team is happy to help you',
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () {
                      Navigator.pushNamed(context, '/contact');
                    },
                    icon: const Icon(Icons.chat_outlined, size: 18),
                    label: const Text('Contact Support'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 32),
        ],
      ),
    );
  }
}

class _FaqItem {
  final String question;
  final String answer;

  const _FaqItem({required this.question, required this.answer});
}
