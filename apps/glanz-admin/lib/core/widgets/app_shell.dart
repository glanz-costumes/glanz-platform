import 'package:flutter/material.dart';

/// App shell with Material 3 bottom NavigationBar.
/// Used as the scaffold for [StatefulShellRoute] tabs.
class AppShell extends StatelessWidget {
  const AppShell({
    super.key,
    required this.currentIndex,
    required this.onDestinationSelected,
    required this.child,
  });

  final int currentIndex;
  final void Function(int index) onDestinationSelected;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: currentIndex,
        onDestinationSelected: onDestinationSelected,
        backgroundColor: theme.colorScheme.surface,
        elevation: 3,
        shadowColor: Colors.black.withAlpha(30),
        surfaceTintColor: Colors.transparent,
        // Make indicator subtle to let gradient icon shine
        indicatorColor: theme.colorScheme.primary.withOpacity(0.1),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        height: 72,
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.dashboard_outlined),
            selectedIcon: _buildGradientIcon(context, Icons.dashboard),
            label: 'Dashboard',
          ),
          NavigationDestination(
            icon: const Icon(Icons.receipt_long_outlined),
            selectedIcon: _buildGradientIcon(context, Icons.receipt_long),
            label: 'Orders',
          ),
          NavigationDestination(
            icon: const Icon(Icons.inventory_2_outlined),
            selectedIcon: _buildGradientIcon(context, Icons.inventory_2),
            label: 'Products',
          ),
          NavigationDestination(
            icon: const Icon(Icons.storefront_outlined),
            selectedIcon: _buildGradientIcon(context, Icons.storefront),
            label: 'Vendors',
          ),
          NavigationDestination(
            icon: const Icon(Icons.more_horiz_outlined),
            selectedIcon: _buildGradientIcon(context, Icons.more_horiz),
            label: 'More',
          ),
        ],
      ),
    );
  }

  Widget _buildGradientIcon(BuildContext context, IconData icon) {
    final theme = Theme.of(context);
    return ShaderMask(
      shaderCallback: (Rect bounds) {
        return const LinearGradient(
          colors: [
            Color(0xFF2D3394),
            Color(0xFF4A4FBF),
            Color(0xFF5A61B8),
          ],
          stops: [0.0, 0.5, 1.0],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ).createShader(bounds);
      },
      blendMode: BlendMode.srcIn,
      child: Icon(icon, color: theme.colorScheme.primary, size: 26), 
    );
  }
}

