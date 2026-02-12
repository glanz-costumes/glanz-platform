import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('More'),
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          children: [
            _buildAdminGrid(context),
            const SizedBox(height: 30),
            _buildSettingsList(context),
          ],
        ),
      ),
    );
  }

  Widget _buildAdminGrid(BuildContext context) {
    final List<_MoreItem> items = [
      _MoreItem(
        title: 'Settlements',
        icon: Icons.account_balance_outlined,
        color: Colors.blue,
        route: '/settlements',
      ),
      _MoreItem(
        title: 'Customers',
        icon: Icons.people_outline,
        color: Colors.green,
        route: '/customers',
      ),
      _MoreItem(
        title: 'Reviews',
        icon: Icons.rate_review_outlined,
        color: Colors.orange,
        route: '/reviews',
      ),
      _MoreItem(
        title: 'Reports',
        icon: Icons.bar_chart_outlined,
        color: Colors.purple,
        route: '/reports',
      ),
      _MoreItem(
        title: 'Banners',
        icon: Icons.image_outlined,
        color: Colors.teal,
        route: '/banners',
      ),
      _MoreItem(
        title: 'Teams',
        icon: Icons.group_outlined,
        color: Colors.indigo,
        route: '/teams',
      ),
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 0.85,
      ),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final item = items[index];
        return InkWell(
          onTap: () {
            if (item.route == '/teams') {
              context.push('/more/teams');
            } else {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('${item.title} feature coming soon!')),
              );
            }
          },
          borderRadius: BorderRadius.circular(16),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: item.color.withOpacity(0.1),
                  shape: BoxShape.circle,
                ),
                child: Icon(item.icon, color: item.color, size: 28),
              ),
              const SizedBox(height: 8),
              Text(
                item.title,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildSettingsList(BuildContext context) {
    return Column(
      children: [
        _buildListTile(
          icon: Icons.person_outline,
          title: 'Account Settings',
          onTap: () {},
        ),
        _buildListTile(
          icon: Icons.notifications_none_outlined,
          title: 'Notifications',
          onTap: () {},
        ),
        _buildListTile(
          icon: Icons.security_outlined,
          title: 'Security',
          onTap: () {},
        ),
        const Divider(height: 32),
        _buildListTile(
          icon: Icons.logout,
          title: 'Logout',
          color: Colors.red,
          onTap: () {},
        ),
      ],
    );
  }

  Widget _buildListTile({
    required IconData icon,
    required String title,
    required VoidCallback onTap,
    Color? color,
  }) {
    return ListTile(
      leading: Icon(icon, color: color ?? Colors.grey.shade700),
      title: Text(
        title,
        style: TextStyle(
          color: color ?? Colors.black87,
          fontWeight: FontWeight.w500,
        ),
      ),
      trailing: const Icon(Icons.chevron_right, size: 20),
      onTap: onTap,
    );
  }
}

class _MoreItem {
  final String title;
  final IconData icon;
  final Color color;
  final String route;

  _MoreItem({
    required this.title,
    required this.icon,
    required this.color,
    required this.route,
  });
}
