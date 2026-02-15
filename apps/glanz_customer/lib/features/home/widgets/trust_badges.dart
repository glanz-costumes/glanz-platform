import 'package:flutter/material.dart';

/// Trust badges matching web's centered column layout:
/// w-14 h-14 rounded-2xl bg-gray-50 icons, font-bold text-sm tracking-tight titles,
/// text-[10px] uppercase tracking-wider descriptions.
class TrustBadges extends StatelessWidget {
  const TrustBadges({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 40),
      color: Colors.white,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 2,
          mainAxisSpacing: 28,
          crossAxisSpacing: 28,
          childAspectRatio: 1.2,
          children: const [
            _BadgeItem(
              icon: Icons.verified_user_outlined,
              title: 'Secure Payment',
              description: '100% Encrypted',
            ),
            _BadgeItem(
              icon: Icons.diamond_outlined,
              title: 'Premium Quality',
              description: 'Curated collection',
            ),
            _BadgeItem(
              icon: Icons.replay_rounded,
              title: 'Easy Returns',
              description: '7 Days Return Policy',
            ),
            _BadgeItem(
              icon: Icons.support_agent_rounded,
              title: '24/7 Support',
              description: 'Dedicated assistance',
            ),
          ],
        ),
      ),
    );
  }
}

class _BadgeItem extends StatelessWidget {
  final IconData icon;
  final String title;
  final String description;

  const _BadgeItem({
    required this.icon,
    required this.title,
    required this.description,
  });

  @override
  Widget build(BuildContext context) {
    // Web: flex flex-col items-center text-center
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        // w-14 h-14 rounded-2xl bg-gray-50
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: Colors.grey.shade50,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Icon(icon, color: const Color(0xFF111827), size: 22),
        ),
        const SizedBox(height: 12),
        // font-bold text-sm tracking-tight
        Text(
          title,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 13,
            color: Color(0xFF111827),
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 4),
        // text-[10px] uppercase tracking-wider font-medium
        Text(
          description.toUpperCase(),
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w500,
            color: Colors.grey.shade500,
            letterSpacing: 1.5,
          ),
        ),
      ],
    );
  }
}
