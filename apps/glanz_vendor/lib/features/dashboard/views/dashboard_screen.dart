import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/dashboard_controller.dart';
import '../models/dashboard_models.dart';
import '../../auth/controllers/vendor_auth_controller.dart';
import '../../store/controllers/store_controller.dart';

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    // Trigger initial load after first frame to avoid modifying providers
    // during the build phase.
    Future.microtask(() {
      if (!mounted) return;
      ref.read(dashboardControllerProvider.notifier).loadDashboard();
      // Also load store profile so we can greet using owner name,
      // mirroring the web dashboard behavior.
      ref.read(storeControllerProvider.notifier).loadProfile();
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(dashboardControllerProvider);
    final authState = ref.watch(vendorAuthControllerProvider);
    final storeState = ref.watch(storeControllerProvider);

    if (state.isLoading && state.stats == null) {
      return const _DashboardSkeleton();
    }

    if (state.errorMessage != null && state.stats == null) {
      return Center(
        child: Text(
          state.errorMessage!,
          style: const TextStyle(color: Colors.redAccent),
        ),
      );
    }

    final stats = state.stats ??
        const DashboardStats(
          totalProducts: 0,
          activeProducts: 0,
          totalOrders: 0,
          pendingOrders: 0,
          totalRevenue: 0,
          totalCommission: 0,
          revenueAfterCommission: 0,
        );

    final ownerName = storeState.profile?.ownerName?.trim();
    final dashName = state.user?.fullName.trim();
    final authName = authState.user?.fullName.trim();
    final email = authState.user?.email ?? state.user?.email ?? '';
    final emailName =
        email.contains('@') ? email.split('@').first.trim() : '';

    final displayName = (ownerName != null && ownerName.isNotEmpty)
        ? ownerName
        : (dashName != null && dashName.isNotEmpty)
            ? dashName
            : (authName != null && authName.isNotEmpty)
                ? authName
                : (emailName.isNotEmpty ? emailName : 'Vendor');

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${_greeting()}, $displayName',
            style: const TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w600,
              color: Color(0xFF202223),
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Here’s what’s happening with your store today.',
            style: TextStyle(
              fontSize: 13,
              color: Color(0xFF6D7175),
            ),
          ),
          const SizedBox(height: 20),
          _buildStatsGrid(stats),
          const SizedBox(height: 24),
          _buildMainContent(context, state.recentOrders),
        ],
      ),
    );
  }

  String _greeting() {
    final h = DateTime.now().hour;
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  Widget _buildStatsGrid(DashboardStats stats) {
    String formatCurrency(double amount) {
      return '₹${amount.toStringAsFixed(0)}';
    }

    final items = [
      (
        title: 'Products',
        value: stats.totalProducts.toString(),
        subtitle: '${stats.activeProducts} active',
        color: _StatsCardColor.primary,
        highlight: false,
      ),
      (
        title: 'Total orders',
        value: stats.totalOrders.toString(),
        subtitle: '${stats.pendingOrders} pending',
        color: _StatsCardColor.info,
        highlight: false,
      ),
      (
        title: 'Pending orders',
        value: stats.pendingOrders.toString(),
        subtitle: 'Need attention',
        color: _StatsCardColor.warning,
        highlight: false,
      ),
      (
        title: 'Gross revenue',
        value: formatCurrency(stats.totalRevenue),
        subtitle: 'Total sales',
        color: _StatsCardColor.info,
        highlight: false,
      ),
      (
        title: 'Commission',
        value: formatCurrency(stats.totalCommission),
        subtitle: 'Platform fee',
        color: _StatsCardColor.warning,
        highlight: false,
      ),
      (
        title: 'Your earnings',
        value: formatCurrency(stats.revenueAfterCommission),
        subtitle: 'After commission',
        color: _StatsCardColor.success,
        highlight: true,
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final isWide = constraints.maxWidth >= 700;
        final crossAxisCount = isWide ? 3 : 2;

        return GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: crossAxisCount,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 3 / 2,
          ),
          itemCount: items.length,
          itemBuilder: (context, index) {
            final item = items[index];
            return _StatsCard(
              title: item.title,
              value: item.value,
              subtitle: item.subtitle,
              color: item.color,
              highlight: item.highlight,
            );
          },
        );
      },
    );
  }

  Widget _buildMainContent(BuildContext context, List<RecentOrder> recentOrders) {
    String _monthShort(int m) {
      const months = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      return months[m - 1];
    }

    String formatDate(DateTime date) {
      return '${date.day} ${_monthShort(date.month)} ${date.year}';
    }

    String formatCurrency(double amount) {
      return '₹${amount.toStringAsFixed(0)}';
    }

    Color statusBg(String status) {
      final s = status.toLowerCase();
      if (s == 'completed' || s == 'delivered') {
        return const Color(0xFFDCFCE7); // success light
      }
      if (s == 'cancelled' || s == 'refunded') {
        return const Color(0xFFFEE2E2); // error light
      }
      return const Color(0xFFFEF3C7); // warning light
    }

    Color statusFg(String status) {
      final s = status.toLowerCase();
      if (s == 'completed' || s == 'delivered') {
        return const Color(0xFF16A34A);
      }
      if (s == 'cancelled' || s == 'refunded') {
        return const Color(0xFFDC2626);
      }
      return const Color(0xFFD97706);
    }

    Widget buildRecentOrdersCard() {
      return Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE1E3E5)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 12,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Recent orders',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF202223),
                    ),
                  ),
                  TextButton(
                    onPressed: () {
                      // TODO: navigate to orders screen
                    },
                    child: const Text('View all →'),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            if (recentOrders.isEmpty)
              Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.receipt_long_outlined,
                      size: 40,
                      color: Color(0xFF9CA3AF),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'No orders yet',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: Color(0xFF202223),
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Create an order or wait for customers to place orders.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 13,
                        color: Color(0xFF6D7175),
                      ),
                    ),
                  ],
                ),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: recentOrders.length,
                separatorBuilder: (_, __) =>
                    const Divider(height: 1, color: Color(0xFFE1E3E5)),
                itemBuilder: (context, index) {
                  final order = recentOrders[index];
                  return ListTile(
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    title: Text(
                      '#${order.orderNumber}',
                      style: const TextStyle(
                        fontWeight: FontWeight.w500,
                        color: Color(0xFF202223),
                      ),
                    ),
                    subtitle: Text(
                      formatDate(order.createdAt),
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color(0xFF6D7175),
                      ),
                    ),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: statusBg(order.status),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            order.status,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                              color: statusFg(order.status),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Text(
                          formatCurrency(order.totalAmount),
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF202223),
                          ),
                        ),
                      ],
                    ),
                    onTap: () {
                      // TODO: navigate to order details
                    },
                  );
                },
              ),
          ],
        ),
      );
    }

    Widget buildQuickActionsCard() {
      Widget tile({
        required IconData icon,
        required String label,
        required bool primary,
        required VoidCallback onTap,
      }) {
        final Color bg =
            primary ? const Color(0xFF2563EB) : Colors.white; // website blue
        final Color border =
            primary ? Colors.transparent : const Color(0xFFE1E3E5);
        final Color textColor =
            primary ? Colors.white : const Color(0xFF202223);
        final Color iconBg = primary
            ? Colors.white.withOpacity(0.16)
            : const Color(0xFFF3F4F6);
        final Color iconColor =
            primary ? Colors.white : const Color(0xFF6D7175);

        return InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Container(
            height: 52,
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.symmetric(horizontal: 16),
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: border),
              boxShadow: primary
                  ? const [
                      BoxShadow(
                        color: Color(0x1F000000),
                        blurRadius: 12,
                        offset: Offset(0, 6),
                      ),
                    ]
                  : const [],
            ),
            child: Row(
              children: [
                Container(
                  width: 28,
                  height: 28,
                  decoration: BoxDecoration(
                    color: iconBg,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Icon(
                    icon,
                    size: 16,
                    color: iconColor,
                  ),
                ),
                const SizedBox(width: 10),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: textColor,
                  ),
                ),
              ],
            ),
          ),
        );
      }

      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE1E3E5)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'Quick actions',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
            const SizedBox(height: 12),
            tile(
              icon: Icons.add,
              label: 'Create order',
              primary: true,
              onTap: () {
                // TODO: orders create
              },
            ),
            tile(
              icon: Icons.inventory_2_outlined,
              label: 'Add product',
              primary: false,
              onTap: () {
                // TODO: products new
              },
            ),
            tile(
              icon: Icons.receipt_long_outlined,
              label: 'Manage orders',
              primary: false,
              onTap: () {
                // TODO: orders list
              },
            ),
            tile(
              icon: Icons.settings_outlined,
              label: 'Store settings',
              primary: false,
              onTap: () {
                // TODO: store screen
              },
            ),
            tile(
              icon: Icons.bar_chart_outlined,
              label: 'Analytics',
              primary: false,
              onTap: () {
                // TODO: analytics screen
              },
            ),
          ],
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final isNarrow = constraints.maxWidth < 900;

        if (isNarrow) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              buildQuickActionsCard(),
              const SizedBox(height: 16),
              buildRecentOrdersCard(),
            ],
          );
        }

        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                flex: 3,
                child: buildRecentOrdersCard(),
              ),
              const SizedBox(width: 16),
              Expanded(
                flex: 2,
                child: buildQuickActionsCard(),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _StatsCard extends StatelessWidget {
  const _StatsCard({
    required this.title,
    required this.value,
    this.subtitle,
    required this.color,
    this.highlight = false,
  });

  final String title;
  final String value;
  final String? subtitle;
  final _StatsCardColor color;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    final colors = switch (color) {
      _StatsCardColor.primary => (
          bg: const Color(0x142563EB),
          fg: const Color(0xFF2563EB),
        ),
      _StatsCardColor.success => (
          bg: const Color(0x1422C55E),
          fg: const Color(0xFF16A34A),
        ),
      _StatsCardColor.warning => (
          bg: const Color(0x14F59E0B),
          fg: const Color(0xFFD97706),
        ),
      _StatsCardColor.info => (
          bg: const Color(0x143B82F6),
          fg: const Color(0xFF2563EB),
        ),
    };

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: highlight ? const Color(0xFF2563EB) : const Color(0xFFE1E3E5),
        ),
        boxShadow: highlight
            ? const [
                BoxShadow(
                  color: Color(0x1F000000),
                  blurRadius: 12,
                  offset: Offset(0, 6),
                ),
              ]
            : const [],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF6D7175),
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: TextStyle(
                    fontSize: highlight ? 20 : 18,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF202223),
                  ),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFF8C9196),
                    ),
                  ),
                ],
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: colors.bg,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              switch (color) {
                _StatsCardColor.primary => Icons.inventory_2_outlined,
                _StatsCardColor.info => Icons.receipt_long_outlined,
                _StatsCardColor.warning => Icons.schedule_outlined,
                _StatsCardColor.success => Icons.check_circle_outline,
              },
              color: colors.fg,
              size: 18,
            ),
          ),
        ],
      ),
    );
  }
}

enum _StatsCardColor { primary, success, warning, info }

class _QuickActionButton extends StatelessWidget {
  const _QuickActionButton({
    required this.label,
    required this.onPressed,
    this.primary = false,
  });

  final String label;
  final VoidCallback onPressed;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    if (primary) {
      return SizedBox(
        width: double.infinity,
        child: FilledButton(
          onPressed: onPressed,
          child: Text(label),
        ),
      );
    }

    return SizedBox(
      width: double.infinity,
      child: OutlinedButton(
        onPressed: onPressed,
        child: Text(label),
      ),
    );
  }
}

class _DashboardSkeleton extends StatelessWidget {
  const _DashboardSkeleton();

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: SizedBox(
        width: 32,
        height: 32,
        child: CircularProgressIndicator(strokeWidth: 2.5),
      ),
    );
  }
}

