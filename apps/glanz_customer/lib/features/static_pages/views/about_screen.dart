import 'package:flutter/material.dart';

const _primary = Color(0xFF2E338E);

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  static const routeName = 'about';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        title: const Text(
          'About Us',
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
            // Brand header
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(32),
              decoration: BoxDecoration(
                color: _primary,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                children: [
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.diamond_outlined,
                      color: Colors.white,
                      size: 40,
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Glanz Costumes',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Elegance in Every Stitch',
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.8),
                      fontSize: 14,
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 24),

            _buildSection(
              'Our Story',
              'Glanz Costumes is a premium fashion destination dedicated to '
                  'bringing you the finest collection of costumes, dresses, and '
                  'ethnic wear. Founded with a passion for quality craftsmanship '
                  'and contemporary design, we curate pieces that make you feel '
                  'confident and stylish for every occasion.',
            ),

            _buildSection(
              'Our Mission',
              'To provide high-quality, affordable fashion that celebrates '
                  'individuality and tradition. We believe everyone deserves '
                  'to look and feel their best, whether it\'s a festive celebration, '
                  'a wedding, or everyday elegance.',
            ),

            _buildSection(
              'Why Choose Us',
              null,
              bullets: const [
                'Handpicked collections from trusted vendors',
                'Premium quality fabrics and craftsmanship',
                'Competitive pricing with regular offers',
                'Easy returns and hassle-free exchanges',
                'Secure payment options',
                'Fast and reliable shipping',
              ],
            ),

            _buildSection(
              'Our Promise',
              'Every piece in our collection undergoes strict quality checks. '
                  'We work directly with skilled artisans and verified vendors to '
                  'ensure you receive authentic, well-crafted garments that exceed '
                  'your expectations.',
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
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 12),
          if (body != null)
            Text(
              body,
              style: TextStyle(
                fontSize: 14,
                color: Colors.grey.shade700,
                height: 1.6,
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
