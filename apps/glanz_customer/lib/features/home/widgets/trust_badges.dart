import 'package:flutter/material.dart';

class TrustBadges extends StatelessWidget {
  const TrustBadges({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 24),
      child: Column(
        children: [
          _BadgeItem(
            icon: Icons.high_quality_outlined,
            title: 'Premium Quality',
            subtitle: 'Curated collections only',
          ),
          const _Divider(),
          _BadgeItem(
            icon: Icons.lock_outline,
            title: 'Secure Payments',
            subtitle: '100% protected checkout',
          ),
          const _Divider(),
          _BadgeItem(
            icon: Icons.local_shipping_outlined,
            title: 'Fast Delivery',
            subtitle: 'Nationwide shipping',
          ),
          const _Divider(),
          _BadgeItem(
            icon: Icons.replay_outlined,
            title: 'Easy Returns',
            subtitle: '7-day return policy',
          ),
        ],
      ),
    );
  }
}

class _BadgeItem extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const _BadgeItem({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Theme.of(context).primaryColor.withValues(alpha: 0.1),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: Theme.of(context).primaryColor, size: 28),
          ),
          const SizedBox(width: 20),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Divider extends StatelessWidget {
  const _Divider();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Divider(color: Colors.grey.shade100, height: 1),
    );
  }
}
