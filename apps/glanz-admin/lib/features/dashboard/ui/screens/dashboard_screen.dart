import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:glanz_admin/core/config/app_config.dart';
import 'package:glanz_admin/core/constants/app_constants.dart';
import 'package:glanz_admin/features/auth/logic/auth_provider.dart';
import 'package:glanz_admin/features/dashboard/logic/dashboard_provider.dart';
import 'package:glanz_admin/features/dashboard/data/models/dashboard_stats_model.dart';
import 'package:glanz_admin/features/dashboard/ui/widgets/dashboard_filters.dart';
import 'package:glanz_admin/features/dashboard/ui/widgets/stat_card.dart';
import 'package:glanz_admin/features/dashboard/ui/widgets/revenue_card.dart';
import 'package:glanz_admin/features/dashboard/ui/widgets/recent_orders_list.dart';
import 'package:glanz_admin/features/dashboard/ui/widgets/quick_actions_grid.dart';

/// Main dashboard screen for Super Admin.
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<DashboardProvider>().loadDashboard();
    });
  }

  String _getGreeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final auth = context.watch<AuthProvider>();
    final dashboard = context.watch<DashboardProvider>();
    final displayName = auth.user?.fullName.isNotEmpty == true
        ? auth.user!.fullName
        : 'Jomon';

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        centerTitle: false,
        title: Row(
          children: [
            CachedNetworkImage(
              imageUrl: AppConstants.logoUrl,
              width: 32,
              height: 32,
              fit: BoxFit.contain,
              errorWidget: (context, url, error) => Icon(
                Icons.store,
                color: theme.colorScheme.primary,
              ),
            ),
            const SizedBox(width: 12),
            Text(
              AppConfig.appName,
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () {},
          ),
          IconButton(
            icon: const Icon(Icons.logout_outlined),
            onPressed: () async {
              await context.read<AuthProvider>().logout();
              if (context.mounted) context.go('/login');
            },
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => context.read<DashboardProvider>().loadDashboard(),
        child: _buildContent(context, theme, displayName, dashboard),
      ),
    );
  }

  Widget _buildContent(
    BuildContext context,
    ThemeData theme,
    String displayName,
    DashboardProvider dashboard,
  ) {
    final stats = dashboard.stats;

    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        const SizedBox(height: 8),
        // ─── Greeting ───
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_getGreeting()}, $displayName 👋',
                style: theme.textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                "Here's what's happening today.",
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // ─── Filters ───
        const DashboardFilters(),
        const SizedBox(height: 24),

        if (dashboard.isLoading && stats == DashboardStats.empty)
          const Center(child: Padding(
            padding: EdgeInsets.all(40.0),
            child: CircularProgressIndicator(),
          ))
        else if (dashboard.error != null)
           _buildErrorState(theme, dashboard.error!)
        else ...[
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              children: [
                // ─── Revenue Section (Super Admin Focus) ───
                // Highlight: Total Commission (Super Admin Revenue)
                RevenueCard(
                  title: 'Total Commission',
                  amount: stats.totalCommission,
                  subtitle: 'Super Admin Earnings',
                  icon: Icons.monetization_on_outlined,
                  highlight: true,
                ),
                const SizedBox(height: 12),
                
                // Secondary Metrics
                Row(
                  children: [
                    Expanded(
                      child: RevenueCard(
                        title: 'Total Sales',
                        amount: stats.totalRevenue,
                        subtitle: 'Gross Revenue',
                        icon: Icons.trending_up,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: RevenueCard(
                        title: 'Vendor Payouts',
                        amount: stats.vendorEarnings,
                        subtitle: 'To Vendors',
                        icon: Icons.storefront_outlined,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 28),

                // ─── Overview Stats ───
                Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: StatCard(
                            title: 'Total Orders',
                            value: stats.totalOrders.toString(),
                            subtitle: '${stats.pendingOrders} pending',
                            icon: Icons.shopping_bag_outlined,
                            iconColor: const Color(0xFF2E7D32),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: StatCard(
                            title: 'Active Products',
                            value: stats.activeProducts.toString(),
                            subtitle: 'of ${stats.totalProducts} total',
                            icon: Icons.inventory_2_outlined,
                            iconColor: const Color(0xFF6C63FF),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: StatCard(
                            title: 'Active Vendors',
                            value: stats.activeVendors.toString(),
                            subtitle: 'of ${stats.totalVendors} total',
                            icon: Icons.storefront_outlined,
                            iconColor: const Color(0xFFE65100),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: StatCard(
                            title: 'Total Customers',
                            value: stats.totalCustomers.toString(),
                            subtitle: 'Registered users',
                            icon: Icons.people_outline,
                            iconColor: const Color(0xFF00838F),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 28),

                // ─── Recent Orders ───
                RecentOrdersList(
                  orders: dashboard.recentOrders,
                  onViewAll: () => context.go('/orders'),
                ),
                const SizedBox(height: 28),

                // ─── Quick Actions ───
                QuickActionsGrid(
                  actions: [
                    QuickAction(
                      label: 'Vendors',
                      icon: Icons.storefront_outlined,
                      color: const Color(0xFF6C63FF),
                      onTap: () => context.go('/more'),
                    ),
                    QuickAction(
                      label: 'Orders',
                      icon: Icons.receipt_long_outlined,
                      color: const Color(0xFF2E7D32),
                      onTap: () => context.go('/orders'),
                    ),
                    QuickAction(
                      label: 'Products',
                      icon: Icons.inventory_2_outlined,
                      color: const Color(0xFFE65100),
                      onTap: () => context.go('/products'),
                    ),
                    QuickAction(
                      label: 'Customers',
                      icon: Icons.people_outline,
                      color: const Color(0xFF00838F),
                      onTap: () => context.go('/more'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildErrorState(ThemeData theme, String error) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            Text(
              'Error loading dashboard',
              style: theme.textTheme.titleMedium?.copyWith(color: theme.colorScheme.error),
            ),
            const SizedBox(height: 8),
            Text(error, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: () => context.read<DashboardProvider>().loadDashboard(),
              icon: const Icon(Icons.refresh),
              label: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}
