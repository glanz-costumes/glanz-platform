import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/data/auth_repository.dart';

const _primary = Color(0xFF2E338E);

class AccountScreen extends ConsumerWidget {
  const AccountScreen({super.key});

  static const routeName = '/account';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = Supabase.instance.client.auth.currentUser;
    final email = user?.email ?? 'Guest';
    final name = user?.userMetadata?['full_name'] as String? ?? '';
    final displayName = name.isNotEmpty ? name : email;

    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: CustomScrollView(
        slivers: [
          // ── Header (matching web) ──
          SliverToBoxAdapter(
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
              ),
              padding: EdgeInsets.fromLTRB(
                16,
                MediaQuery.of(context).padding.top + 16,
                16,
                16,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'My Account',
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                      color: Colors.grey.shade900,
                      height: 1,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Opacity(
                    opacity: 0.6,
                    child: RichText(
                      text: TextSpan(
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          color: Colors.grey.shade500,
                          letterSpacing: 1.5,
                        ),
                        children: [
                          const TextSpan(text: 'WELCOME BACK, '),
                          TextSpan(
                            text: displayName,
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: Colors.grey.shade700,
                              letterSpacing: 0,
                              fontSize: 10,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // ── Menu Card ──
          SliverToBoxAdapter(
            child: Container(
              margin: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: Colors.grey.shade100),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                children: [
                  _MenuTile(
                    icon: Icons.person_outline,
                    title: 'MY PROFILE',
                    isActive: true,
                    onTap: () => context.push('/profile'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.location_on_outlined,
                    title: 'MY ADDRESSES',
                    onTap: () => context.push('/addresses'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.favorite_border,
                    title: 'MY WISHLIST',
                    onTap: () => context.go('/wishlist'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.shopping_bag_outlined,
                    title: 'MY CART',
                    onTap: () => context.push('/cart'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.inventory_2_outlined,
                    title: 'MY ORDERS',
                    onTap: () => context.push('/orders'),
                  ),
                ],
              ),
            ),
          ),

          // ── Support Section ──
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 20, 24, 8),
              child: Text(
                'SUPPORT',
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  color: Colors.grey.shade400,
                  letterSpacing: 1.5,
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: Colors.grey.shade100),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                children: [
                  _MenuTile(
                    icon: Icons.help_outline,
                    title: 'FAQS',
                    onTap: () => context.push('/faq'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.phone_outlined,
                    title: 'CONTACT US',
                    onTap: () => context.push('/contact'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.info_outline,
                    title: 'ABOUT US',
                    onTap: () => context.push('/about'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.gavel_outlined,
                    title: 'TERMS & CONDITIONS',
                    onTap: () => context.push('/terms'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.local_shipping_outlined,
                    title: 'SHIPPING POLICY',
                    onTap: () => context.push('/shipping-policy'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.replay_outlined,
                    title: 'CANCELLATION & REFUND',
                    onTap: () => context.push('/cancellation-refund'),
                  ),
                  _divider(),
                  _MenuTile(
                    icon: Icons.shield_outlined,
                    title: 'PRIVACY POLICY',
                    onTap: () => context.push('/privacy-policy'),
                  ),
                ],
              ),
            ),
          ),

          // ── Sign Out ──
          SliverToBoxAdapter(
            child: Container(
              margin: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: Colors.grey.shade100),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: _MenuTile(
                icon: Icons.logout,
                title: 'SIGN OUT',
                isDestructive: true,
                onTap: () => _handleSignOut(context, ref),
              ),
            ),
          ),

          const SliverToBoxAdapter(child: SizedBox(height: 32)),
        ],
      ),
    );
  }

  static Widget _divider() {
    return Divider(height: 1, color: Colors.grey.shade100, indent: 56);
  }

  void _handleSignOut(BuildContext context, WidgetRef ref) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.red.shade50,
                ),
                child: Icon(Icons.logout, size: 24, color: Colors.red.shade600),
              ),
              const SizedBox(height: 16),
              const Text(
                'Sign Out?',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Are you sure you want to sign out of your account?',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 13, color: Colors.grey.shade500),
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(dialogContext, false),
                      style: OutlinedButton.styleFrom(
                        side: BorderSide(color: Colors.grey.shade300),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                      ),
                      child: const Text(
                        'Cancel',
                        style: TextStyle(color: Colors.black54),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      onPressed: () => Navigator.pop(dialogContext, true),
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.red.shade600,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                      ),
                      child: const Text('Sign Out'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );

    if (confirm == true) {
      await ref.read(authRepositoryProvider).signOut();
      if (context.mounted) {
        context.go('/auth/sign-in');
      }
    }
  }
}

class _MenuTile extends StatelessWidget {
  const _MenuTile({
    required this.icon,
    required this.title,
    required this.onTap,
    this.isActive = false,
    this.isDestructive = false,
  });

  final IconData icon;
  final String title;
  final VoidCallback onTap;
  final bool isActive;
  final bool isDestructive;

  @override
  Widget build(BuildContext context) {
    final color = isDestructive
        ? Colors.red.shade600
        : isActive
        ? _primary
        : Colors.grey.shade700;
    final iconColor = isDestructive
        ? Colors.red.shade600
        : isActive
        ? _primary
        : Colors.grey.shade400;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(24),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          children: [
            Icon(icon, size: 20, color: iconColor),
            const SizedBox(width: 14),
            Expanded(
              child: Text(
                title,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: color,
                  letterSpacing: 1.2,
                ),
              ),
            ),
            if (!isDestructive)
              Icon(
                Icons.chevron_right,
                size: 18,
                color: isActive ? _primary : Colors.grey.shade300,
              ),
          ],
        ),
      ),
    );
  }
}
