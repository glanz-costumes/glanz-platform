import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../features/auth/controllers/auth_controller.dart';
import '../../features/cart/controllers/cart_controller.dart';
import '../../features/cart/views/cart_screen.dart';
import '../../features/wishlist/controllers/wishlist_controller.dart';
import '../theme/app_theme.dart';
import 'delivery_address_bar.dart';

class ScaffoldWithNavBar extends ConsumerWidget {
  const ScaffoldWithNavBar({required this.navigationShell, super.key});

  final StatefulNavigationShell navigationShell;

  void _onTap(BuildContext context, int index) {
    navigationShell.goBranch(
      index,
      initialLocation: index == navigationShell.currentIndex,
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final wishlistCount = ref.watch(wishlistIdsProvider).length;
    final cartCount =
        ref.watch(cartControllerProvider).value?.items.length ?? 0;
    final user = ref.watch(authControllerProvider).value;

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // Brand header (logo + GLANZ + search & cart)
            Container(
              height: 56,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: Colors.white,
                border: Border(
                  bottom: BorderSide(color: Colors.grey.shade50, width: 1),
                ),
              ),
              child: Row(
                children: [
                  // Logo + GLANZ text
                  GestureDetector(
                    onTap: () =>
                        navigationShell.goBranch(0, initialLocation: true),
                    child: Row(
                      children: [
                        Image.asset(
                          'assets/logo.png',
                          width: 28,
                          height: 28,
                          fit: BoxFit.contain,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'GLANZ',
                          style: GoogleFonts.playfairDisplay(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: AppTheme.secondaryColor,
                            letterSpacing: -0.3,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  // Search icon
                  IconButton(
                    icon: const Icon(Icons.search, size: 22),
                    color: Colors.grey.shade700,
                    onPressed: () => context.push('/search'),
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(
                      minWidth: 40,
                      minHeight: 40,
                    ),
                  ),
                  // Cart icon with badge
                  IconButton(
                    icon: Badge(
                      isLabelVisible: cartCount > 0,
                      label: Text('$cartCount'),
                      child: const Icon(Icons.shopping_cart_outlined, size: 22),
                    ),
                    color: Colors.grey.shade700,
                    onPressed: () => context.push(CartScreen.routeName),
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(
                      minWidth: 40,
                      minHeight: 40,
                    ),
                  ),
                ],
              ),
            ),
            const DeliveryAddressBar(),
            Expanded(child: navigationShell),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (index) => _onTap(context, index),
        destinations: [
          const NavigationDestination(
            icon: Icon(LucideIcons.home),
            selectedIcon: Icon(LucideIcons.home),
            label: 'Home',
          ),
          const NavigationDestination(
            icon: Icon(LucideIcons.layoutGrid),
            selectedIcon: Icon(LucideIcons.layoutGrid),
            label: 'Categories',
          ),
          const NavigationDestination(
            icon: Icon(LucideIcons.package),
            selectedIcon: Icon(LucideIcons.package),
            label: 'Orders',
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: wishlistCount > 0,
              label: Text('$wishlistCount'),
              child: const Icon(LucideIcons.heart),
            ),
            selectedIcon: Badge(
              isLabelVisible: wishlistCount > 0,
              label: Text('$wishlistCount'),
              child: const Icon(LucideIcons.heart),
            ),
            label: 'Wishlist',
          ),
          NavigationDestination(
            icon: user != null
                ? _UserInitialIcon(
                    initial: _getUserInitial(user),
                    isActive: false,
                  )
                : const Icon(LucideIcons.user),
            selectedIcon: user != null
                ? _UserInitialIcon(
                    initial: _getUserInitial(user),
                    isActive: true,
                  )
                : const Icon(LucideIcons.user),
            label: 'Account',
          ),
        ],
      ),
    );
  }

  String _getUserInitial(User user) {
    final fullName = user.userMetadata?['full_name'] as String?;
    if (fullName != null && fullName.isNotEmpty) {
      return fullName[0].toUpperCase();
    }
    final email = user.email;
    if (email != null && email.isNotEmpty) {
      return email[0].toUpperCase();
    }
    return 'U';
  }
}

class _UserInitialIcon extends StatelessWidget {
  const _UserInitialIcon({required this.initial, required this.isActive});

  final String initial;
  final bool isActive;

  @override
  Widget build(BuildContext context) {
    const primary = Color(0xFF2E338E);
    return Container(
      width: 24,
      height: 24,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: isActive ? primary : const Color(0xFFF3F4F6),
        border: Border.all(
          color: isActive ? primary : const Color(0xFFE5E7EB),
          width: 2,
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        initial,
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: isActive ? Colors.white : const Color(0xFF4B5563),
          height: 1,
        ),
      ),
    );
  }
}
