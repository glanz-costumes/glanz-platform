import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../products/views/products_screen.dart';

/// Final CTA section matching web's "Light & Glassy" design:
/// bg-gray-50, glassmorphism container bg-white/40 backdrop-blur,
/// single "Shop Collections" button (black), contact info below.
class FinalCTASection extends StatelessWidget {
  const FinalCTASection({super.key});

  @override
  Widget build(BuildContext context) {
    const primaryColor = Color(0xFF2E338E);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 48),
      color: Colors.grey.shade50.withValues(alpha: 0.5),
      child: Column(
        children: [
          // Glassmorphism card
          ClipRRect(
            borderRadius: BorderRadius.circular(48),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 48,
                ),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.4),
                  borderRadius: BorderRadius.circular(48),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: 0.5),
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 32,
                      offset: const Offset(0, 16),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    // Title with italic primary accent
                    RichText(
                      textAlign: TextAlign.center,
                      text: const TextSpan(
                        children: [
                          TextSpan(
                            text: 'Ready to make your ',
                            style: TextStyle(
                              fontSize: 32,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF111827),
                              letterSpacing: -0.8,
                              height: 1.1,
                            ),
                          ),
                          TextSpan(
                            text: 'next event',
                            style: TextStyle(
                              fontSize: 32,
                              fontWeight: FontWeight.w900,
                              fontStyle: FontStyle.italic,
                              color: primaryColor,
                              letterSpacing: -0.8,
                              height: 1.1,
                            ),
                          ),
                          TextSpan(
                            text: ' unforgettable?',
                            style: TextStyle(
                              fontSize: 32,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFF111827),
                              letterSpacing: -0.8,
                              height: 1.1,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),

                    // Subtitle
                    const Text(
                      'Discover our curated collections and find the style that defines you. Join thousands of happy customers who trust Glanz for their special moments.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 16,
                        color: Color(0xFF6B7280),
                        height: 1.6,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 40),

                    // "Shop Collections" button
                    SizedBox(
                      width: double.infinity,
                      height: 56,
                      child: ElevatedButton(
                        onPressed: () => context.go(ProductsScreen.routeName),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF111827),
                          foregroundColor: Colors.white,
                          shape: const StadiumBorder(),
                          elevation: 12,
                          shadowColor: Colors.black.withValues(alpha: 0.3),
                        ),
                        child: const Text(
                          'SHOP COLLECTIONS',
                          style: TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 13,
                            letterSpacing: 2.5,
                          ),
                        ),
                      ),
                    ),

                    // Immediate Assistance Footer
                    const SizedBox(height: 48),
                    Column(
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Divider(color: Colors.grey.shade200),
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                              ),
                              child: Text(
                                'IMMEDIATE ASSISTANCE',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  color: Colors.grey.shade400,
                                  letterSpacing: 1.5,
                                ),
                              ),
                            ),
                            Expanded(
                              child: Divider(color: Colors.grey.shade200),
                            ),
                          ],
                        ),
                        const SizedBox(height: 24),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            _ContactIcon(
                              icon: Icons.chat_bubble_rounded,
                              label: 'WhatsApp',
                              color: const Color(0xFF25D366),
                              onTap: () async {
                                const url = 'https://wa.me/919605943208';
                                if (!await launchUrl(
                                  Uri.parse(url),
                                  mode: LaunchMode.externalApplication,
                                )) {
                                  throw Exception('Could not launch $url');
                                }
                              },
                            ),
                            const SizedBox(width: 32),
                            _ContactIcon(
                              icon: Icons.phone_rounded,
                              label: '+91 96059 43208',
                              color: primaryColor,
                              onTap: () async {
                                const url = 'tel:+919605943208';
                                if (!await launchUrl(Uri.parse(url))) {
                                  throw Exception('Could not launch $url');
                                }
                              },
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ContactIcon extends StatelessWidget {
  const _ContactIcon({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 18, color: color),
          const SizedBox(width: 8),
          Text(
            label,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: Color(0xFF4B5563),
            ),
          ),
        ],
      ),
    );
  }
}
