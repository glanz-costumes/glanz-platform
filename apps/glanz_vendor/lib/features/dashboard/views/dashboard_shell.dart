import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/services.dart';

import '../../auth/controllers/vendor_auth_controller.dart';
import '../../store/views/store_screen.dart';
import '../../products/views/products_screen.dart';
import '../../orders/views/orders_screen.dart';
import '../../orders/views/create_order_screen.dart';
import '../../products/views/add_product_screen.dart';
import '../../analytics/controllers/analytics_controller.dart';
import '../../analytics/views/analytics_screen.dart';
import '../../store/controllers/store_controller.dart';
import '../../members/controllers/members_controller.dart';
import '../../members/views/members_screen.dart';
import 'dashboard_screen.dart';

/// High-level shell for vendor dashboard with sidebar navigation.
///
/// This mirrors `DashboardLayout` + `VendorSidebar` from web-vendor.
class DashboardShell extends ConsumerStatefulWidget {
  const DashboardShell({super.key});

  @override
  ConsumerState<DashboardShell> createState() => _DashboardShellState();
}

class _DashboardShellState extends ConsumerState<DashboardShell> {
  int _selectedIndex = 0;
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();

  @override
  void initState() {
    super.initState();
    // Preload analytics so it's instant when user taps Analytics tab
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(analyticsControllerProvider.notifier).load();
      ref.read(analyticsControllerProvider.notifier).loadCustomerInsights();
    });
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(vendorAuthControllerProvider);
    final isMobile = MediaQuery.of(context).size.width < 800;

    // If auth state says user is no longer a vendor,
    // let `AuthGate` rebuild the tree instead of navigating here.
    if (!authState.isVendor) {
      return const Scaffold();
    }

    return PopScope(
      canPop: _selectedIndex == 0,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop && _selectedIndex != 0) {
          setState(() => _selectedIndex = 0);
        }
      },
      child: isMobile ? _buildMobileScaffold() : _buildDesktopScaffold(),
    );
  }

  /// Desktop/tablet layout with persistent sidebar (similar to web dashboard).
  Widget _buildDesktopScaffold() {
    return Scaffold(
      backgroundColor: const Color(0xFFF6F6F7), // --admin-bg
      floatingActionButton: _selectedIndex == 2
          ? FloatingActionButton.extended(
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const AddProductScreen()),
                );
              },
              icon: const Icon(Icons.add_rounded),
              label: const Text('Add product'),
              backgroundColor: const Color(0xFF2563EB),
              foregroundColor: Colors.white,
            )
          : _selectedIndex == 3
              ? FloatingActionButton.extended(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const CreateOrderScreen()),
                    );
                  },
                  icon: const Icon(Icons.add_rounded),
                  label: const Text('Create order'),
                  backgroundColor: const Color(0xFF2563EB),
                  foregroundColor: Colors.white,
                )
              : _selectedIndex == 5 &&
                      ref.watch(membersControllerProvider).currentUserRole ==
                          'owner'
                  ? FloatingActionButton.extended(
                      onPressed: () {
                        ref.read(membersAddMemberProvider)?.call();
                      },
                      icon: const Icon(Icons.add_rounded),
                      label: const Text('Add member'),
                      backgroundColor: const Color(0xFF2563EB),
                      foregroundColor: Colors.white,
                    )
                  : null,
      body: Row(
        children: [
          _VendorSidebar(
            selectedIndex: _selectedIndex,
            onSelect: (index) {
              setState(() {
                _selectedIndex = index;
              });
            },
            onLogout: _handleLogout,
          ),
          Expanded(
            child: Column(
              children: [
                Container(
                  height: (_selectedIndex == 1 || _selectedIndex == 2 || _selectedIndex == 3 || _selectedIndex == 4 || _selectedIndex == 5) ? 64 : 56,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    border: Border(
                      bottom: BorderSide(color: Color(0xFFE1E3E5)),
                    ),
                  ),
                  alignment: Alignment.centerLeft,
                  child: _selectedIndex == 1
                      ? Row(
                          children: [
                            Expanded(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: const [
                                  Text(
                                    'Store management',
                                    style: TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w700,
                                      color: Color(0xFF1A1F36),
                                    ),
                                  ),
                                  SizedBox(height: 2),
                                  Text(
                                    'Manage your store details and branding',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Color(0xFF94A3B8),
                                      fontWeight: FontWeight.w400,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (ref.watch(storeAppBarActionProvider) != null)
                              ref.watch(storeAppBarActionProvider)!,
                          ],
                        )
                      : _selectedIndex == 2
                      ? Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: const [
                            Text(
                              'Products',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF1A1F36),
                              ),
                            ),
                            SizedBox(height: 2),
                            Text(
                              'Manage your product catalog',
                              style: TextStyle(
                                fontSize: 12,
                                color: Color(0xFF94A3B8),
                                fontWeight: FontWeight.w400,
                              ),
                            ),
                          ],
                        )
                      : _selectedIndex == 3
                      ? Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: const [
                            Text(
                              'Orders',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF1A1F36),
                              ),
                            ),
                            SizedBox(height: 2),
                            Text(
                              'Track and manage customer orders',
                              style: TextStyle(
                                fontSize: 12,
                                color: Color(0xFF94A3B8),
                                fontWeight: FontWeight.w400,
                              ),
                            ),
                          ],
                        )
                      : _selectedIndex == 4
                      ? _AnalyticsHeader(tabIndex: ref.watch(analyticsTabIndexProvider))
                      : _selectedIndex == 5
                      ? _TeamMembersHeader(memberCount: ref.watch(membersControllerProvider).members.length)
                      : Text(
                          _titleForIndex(_selectedIndex),
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF202223),
                          ),
                        ),
                ),
                Expanded(
                  child: _buildBody(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Mobile layout with bottom navigation bar and drawer menu.
  Widget _buildMobileScaffold() {
    return Scaffold(
      key: _scaffoldKey,
      backgroundColor: const Color(0xFFF6F6F7),
      appBar: AppBar(
        automaticallyImplyLeading: false,
        leading: _selectedIndex == 0
            ? IconButton(
                icon: const Icon(Icons.menu),
                onPressed: () => _scaffoldKey.currentState?.openDrawer(),
              )
            : IconButton(
                icon: const Icon(Icons.arrow_back),
                onPressed: () => setState(() => _selectedIndex = 0),
              ),
        title: _selectedIndex == 1
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: const [
                  Text(
                    'Store management',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF1A1F36),
                    ),
                  ),
                  SizedBox(height: 2),
                  Text(
                    'Manage your store details and branding',
                    style: TextStyle(
                      fontSize: 12,
                      color: Color(0xFF94A3B8),
                      fontWeight: FontWeight.w400,
                    ),
                  ),
                ],
              )
            : _selectedIndex == 2
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: const [
                  Text(
                    'Products',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF1A1F36),
                    ),
                  ),
                  SizedBox(height: 2),
                  Text(
                    'Manage your product catalog',
                    style: TextStyle(
                      fontSize: 12,
                      color: Color(0xFF94A3B8),
                      fontWeight: FontWeight.w400,
                    ),
                  ),
                ],
              )
            : _selectedIndex == 3
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: const [
                      Text(
                        'Orders',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1A1F36),
                        ),
                      ),
                      SizedBox(height: 2),
                      Text(
                        'Track and manage customer orders',
                        style: TextStyle(
                          fontSize: 12,
                          color: Color(0xFF94A3B8),
                          fontWeight: FontWeight.w400,
                        ),
                      ),
                    ],
                  )
                : _selectedIndex == 4
                    ? _AnalyticsHeader(tabIndex: ref.watch(analyticsTabIndexProvider))
                    : _selectedIndex == 5
                    ? _TeamMembersHeader(memberCount: ref.watch(membersControllerProvider).members.length)
                    : Text(_titleForIndex(_selectedIndex)),
        actions: _selectedIndex == 1 && ref.watch(storeAppBarActionProvider) != null
            ? [ref.watch(storeAppBarActionProvider)!]
            : null,
      ),
      floatingActionButton: _selectedIndex == 2
          ? FloatingActionButton.extended(
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const AddProductScreen()),
                );
              },
              icon: const Icon(Icons.add_rounded),
              label: const Text('Add product'),
              backgroundColor: const Color(0xFF2563EB),
              foregroundColor: Colors.white,
            )
          : _selectedIndex == 3
              ? FloatingActionButton.extended(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const CreateOrderScreen()),
                    );
                  },
                  icon: const Icon(Icons.add_rounded),
                  label: const Text('Create order'),
                  backgroundColor: const Color(0xFF2563EB),
                  foregroundColor: Colors.white,
                )
              : _selectedIndex == 5 &&
                      ref.watch(membersControllerProvider).currentUserRole ==
                          'owner'
                  ? FloatingActionButton.extended(
                      onPressed: () {
                        ref.read(membersAddMemberProvider)?.call();
                      },
                      icon: const Icon(Icons.add_rounded),
                      label: const Text('Add member'),
                      backgroundColor: const Color(0xFF2563EB),
                      foregroundColor: Colors.white,
                    )
                  : null,
      drawer: Drawer(
        child: Container(
          color: const Color(0xFFF8FAFC),
          child: SafeArea(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.06),
                              blurRadius: 8,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        padding: const EdgeInsets.all(8),
                        child: Image.network(
                          'https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png',
                          fit: BoxFit.contain,
                        ),
                      ),
                      const SizedBox(width: 14),
                      const Text(
                        'Glanz Vendor',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1A1F36),
                          letterSpacing: -0.3,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Column(
                    children: [
                      _DrawerItem(
                        icon: Icons.dashboard_rounded,
                        label: 'Dashboard',
                        index: 0,
                        selectedIndex: _selectedIndex,
                        onTap: _onNavIndexSelected,
                      ),
                      _DrawerItem(
                        icon: Icons.receipt_long_rounded,
                        label: 'Orders',
                        index: 3,
                        selectedIndex: _selectedIndex,
                        onTap: _onNavIndexSelected,
                      ),
                      _DrawerItem(
                        icon: Icons.inventory_2_rounded,
                        label: 'Products',
                        index: 2,
                        selectedIndex: _selectedIndex,
                        onTap: _onNavIndexSelected,
                      ),
                      _DrawerItem(
                        icon: Icons.bar_chart_rounded,
                        label: 'Analytics',
                        index: 4,
                        selectedIndex: _selectedIndex,
                        onTap: _onNavIndexSelected,
                      ),
                      _DrawerItem(
                        icon: Icons.storefront_rounded,
                        label: 'My Store',
                        index: 1,
                        selectedIndex: _selectedIndex,
                        onTap: _onNavIndexSelected,
                      ),
                      _DrawerItem(
                        icon: Icons.groups_rounded,
                        label: 'Team Members',
                        index: 5,
                        selectedIndex: _selectedIndex,
                        onTap: _onNavIndexSelected,
                      ),
                    ],
                  ),
                ),
                const Spacer(),
                Padding(
                  padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + kBottomNavigationBarHeight),
                  child: _DrawerLogoutTile(
                    onTap: _handleLogout,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      body: _buildBody(),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _bottomNavIndexForSelected(),
        type: BottomNavigationBarType.fixed,
        elevation: 0,
        onTap: (bottomIndex) {
          final index = _selectedIndexForBottomNav(bottomIndex);
          if (index == _selectedIndex) return;
          HapticFeedback.selectionClick();
          setState(() {
            _selectedIndex = index;
          });
        },
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.dashboard_outlined),
            label: 'Home',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.receipt_long_outlined),
            label: 'Orders',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.inventory_2_outlined),
            label: 'Products',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.bar_chart_outlined),
            label: 'Analytics',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.storefront_outlined),
            label: 'Store',
          ),
        ],
      ),
    );
  }

  String _titleForIndex(int index) {
    switch (index) {
      case 0:
        return 'Dashboard';
      case 1:
        return 'My Store';
      case 2:
        return 'Products';
      case 3:
        return 'Orders';
      case 4:
        return 'Analytics';
      case 5:
        return 'Team Members';
      default:
        return '';
    }
  }

  int _bottomNavIndexForSelected() {
    // Map selectedIndex (0..5) to bottom nav index (0..4)
    switch (_selectedIndex) {
      case 0:
        return 0; // Dashboard
      case 3:
        return 1; // Orders
      case 2:
        return 2; // Products
      case 4:
        return 3; // Analytics
      case 1:
        return 4; // Store
      default:
        return 0;
    }
  }

  int _selectedIndexForBottomNav(int bottomIndex) {
    switch (bottomIndex) {
      case 0:
        return 0; // Dashboard
      case 1:
        return 3; // Orders
      case 2:
        return 2; // Products
      case 3:
        return 4; // Analytics
      case 4:
        return 1; // Store
      default:
        return 0;
    }
  }

  Future<void> _handleLogout() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Log out'),
        content: const Text('Are you sure you want to log out?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Log out'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      if (Scaffold.maybeOf(context)?.isDrawerOpen ?? false) {
        Navigator.of(context).pop();
      }
      await ref.read(vendorAuthControllerProvider.notifier).signOut();
    }
  }

  void _onNavIndexSelected(int index) {
    setState(() {
      _selectedIndex = index;
    });
    Navigator.of(context).pop(); // close drawer if open
  }

  Widget _buildBody() {
    switch (_selectedIndex) {
      case 0:
        return const DashboardScreen();
      case 1:
        return const StoreScreen();
      case 2:
        return const ProductsScreen();
      case 3:
        return const OrdersScreen();
      case 4:
        return const AnalyticsScreen();
      case 5:
        return const MembersScreen();
      default:
        return const SizedBox.shrink();
    }
  }
}

class _DrawerItem extends StatelessWidget {
  const _DrawerItem({
    required this.icon,
    required this.label,
    required this.index,
    required this.selectedIndex,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final int index;
  final int selectedIndex;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    final selected = index == selectedIndex;
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () => onTap(index),
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: selected
                  ? const Color(0xFF2563EB).withValues(alpha: 0.12)
                  : Colors.transparent,
              borderRadius: BorderRadius.circular(12),
              border: selected
                  ? null
                  : Border.all(color: Colors.transparent),
            ),
            child: Row(
              children: [
                Icon(
                  icon,
                  size: 22,
                  color: selected
                      ? const Color(0xFF2563EB)
                      : const Color(0xFF64748B),
                ),
                const SizedBox(width: 14),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                    color: selected
                        ? const Color(0xFF1A1F36)
                        : const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _DrawerLogoutTile extends StatelessWidget {
  const _DrawerLogoutTile({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: const Color(0xFFFEE2E2).withValues(alpha: 0.5),
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            children: [
              Icon(
                Icons.logout_rounded,
                size: 22,
                color: Color(0xFFDC2626),
              ),
              SizedBox(width: 14),
              Text(
                'Logout',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFFDC2626),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _VendorSidebar extends StatelessWidget {
  const _VendorSidebar({
    required this.selectedIndex,
    required this.onSelect,
    required this.onLogout,
  });

  final int selectedIndex;
  final ValueChanged<int> onSelect;
  final Future<void> Function() onLogout;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 260,
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(
          right: BorderSide(color: const Color(0xFFE2E8F0)),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(-2, 0),
          ),
        ],
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  padding: const EdgeInsets.all(8),
                  child: Image.network(
                    'https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png',
                    fit: BoxFit.contain,
                  ),
                ),
                const SizedBox(width: 14),
                const Text(
                  'Glanz Vendor',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF1A1F36),
                    letterSpacing: -0.3,
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: [
                _SidebarItem(
                  icon: Icons.dashboard_rounded,
                  label: 'Dashboard',
                  index: 0,
                  selectedIndex: selectedIndex,
                  onTap: onSelect,
                ),
                _SidebarItem(
                  icon: Icons.storefront_rounded,
                  label: 'My Store',
                  index: 1,
                  selectedIndex: selectedIndex,
                  onTap: onSelect,
                ),
                _SidebarItem(
                  icon: Icons.inventory_2_rounded,
                  label: 'Products',
                  index: 2,
                  selectedIndex: selectedIndex,
                  onTap: onSelect,
                ),
                _SidebarItem(
                  icon: Icons.receipt_long_rounded,
                  label: 'Orders',
                  index: 3,
                  selectedIndex: selectedIndex,
                  onTap: onSelect,
                ),
                _SidebarItem(
                  icon: Icons.bar_chart_rounded,
                  label: 'Analytics',
                  index: 4,
                  selectedIndex: selectedIndex,
                  onTap: onSelect,
                ),
                _SidebarItem(
                  icon: Icons.groups_rounded,
                  label: 'Team Members',
                  index: 5,
                  selectedIndex: selectedIndex,
                  onTap: onSelect,
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: _SidebarLogoutButton(onLogout: onLogout),
          ),
        ],
      ),
    );
  }
}

class _SidebarLogoutButton extends StatelessWidget {
  const _SidebarLogoutButton({required this.onLogout});

  final Future<void> Function() onLogout;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onLogout,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: const Color(0xFFFEE2E2).withValues(alpha: 0.5),
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            children: [
              Icon(
                Icons.logout_rounded,
                size: 22,
                color: Color(0xFFDC2626),
              ),
              SizedBox(width: 14),
              Text(
                'Logout',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFFDC2626),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AnalyticsHeader extends StatelessWidget {
  const _AnalyticsHeader({required this.tabIndex});

  final int tabIndex;

  @override
  Widget build(BuildContext context) {
    final isCustomerInsight = tabIndex == 1;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          isCustomerInsight ? 'Customer Insight' : 'Analytics',
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w700,
            color: Color(0xFF1A1F36),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          isCustomerInsight
              ? 'Understand your customer base and purchase patterns'
              : 'Understand how your store is performing',
          style: const TextStyle(
            fontSize: 12,
            color: Color(0xFF94A3B8),
            fontWeight: FontWeight.w400,
          ),
        ),
      ],
    );
  }
}

class _TeamMembersHeader extends StatelessWidget {
  const _TeamMembersHeader({required this.memberCount});

  final int memberCount;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text(
          'Team Members',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w700,
            color: Color(0xFF1A1F36),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          'Manage who can access and manage your store ($memberCount members)',
          style: const TextStyle(
            fontSize: 12,
            color: Color(0xFF94A3B8),
            fontWeight: FontWeight.w400,
          ),
        ),
      ],
    );
  }
}

class _SidebarItem extends StatelessWidget {
  const _SidebarItem({
    required this.icon,
    required this.label,
    required this.index,
    required this.selectedIndex,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final int index;
  final int selectedIndex;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    final selected = index == selectedIndex;

    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () => onTap(index),
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: selected
                  ? const Color(0xFF2563EB).withValues(alpha: 0.12)
                  : Colors.transparent,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Icon(
                  icon,
                  size: 22,
                  color: selected
                      ? const Color(0xFF2563EB)
                      : const Color(0xFF64748B),
                ),
                const SizedBox(width: 14),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                    color: selected
                        ? const Color(0xFF1A1F36)
                        : const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

