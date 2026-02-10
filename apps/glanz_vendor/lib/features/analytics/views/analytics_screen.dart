import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/analytics_controller.dart';

class AnalyticsScreen extends ConsumerStatefulWidget {
  const AnalyticsScreen({super.key});

  @override
  ConsumerState<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends ConsumerState<AnalyticsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      if (!mounted) return;
      ref.read(analyticsControllerProvider.notifier).load();
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(analyticsControllerProvider);
    final controller = ref.read(analyticsControllerProvider.notifier);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Analytics',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w600,
              color: Color(0xFF202223),
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Understand how your store is performing',
            style: TextStyle(
              fontSize: 13,
              color: Color(0xFF6D7175),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              DropdownButton<String>(
                value: state.period,
                onChanged: state.isLoading
                    ? null
                    : (value) {
                        if (value != null) controller.load(period: value);
                      },
                items: const [
                  DropdownMenuItem(value: 'today', child: Text('Today')),
                  DropdownMenuItem(value: 'week', child: Text('This week')),
                  DropdownMenuItem(value: 'month', child: Text('This month')),
                  DropdownMenuItem(value: 'year', child: Text('This year')),
                  DropdownMenuItem(value: 'all', child: Text('All time')),
                ],
              ),
              if (state.isLoading) const SizedBox(width: 12),
              if (state.isLoading)
                const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
            ],
          ),
          const SizedBox(height: 16),
          if (state.errorMessage != null && state.data == null)
            Padding(
              padding: const EdgeInsets.only(top: 32),
              child: Text(
                state.errorMessage!,
                style: const TextStyle(color: Colors.redAccent),
              ),
            )
          else if (state.data != null)
            _AnalyticsContent(),
        ],
      ),
    );
  }
}

class _AnalyticsContent extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(analyticsControllerProvider);
    final data = state.data!;

    String formatCurrency(double amount) => '₹${amount.toStringAsFixed(0)}';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _MetricCard(
                title: 'Total revenue',
                value: formatCurrency(data.salesSummary.totalRevenue),
                subtitle: 'All time',
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _MetricCard(
                title: 'Total orders',
                value: data.salesSummary.totalOrders.toString(),
                subtitle: 'All time',
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: _MetricCard(
                title: 'Avg. order value',
                value: formatCurrency(data.salesSummary.averageOrderValue),
                subtitle: 'This period',
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _MetricCard(
                title: 'Orders this period',
                value: data.salesSummary.ordersThisPeriod.toString(),
                subtitle: 'Growth ${data.salesSummary.ordersGrowth.toStringAsFixed(1)}%',
              ),
            ),
          ],
        ),
        const SizedBox(height: 24),
        const Text(
          'Status breakdown',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 8),
        Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE1E3E5)),
          ),
          child: ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: data.statusBreakdown.length,
            separatorBuilder: (_, __) =>
                const Divider(height: 1, color: Color(0xFFE1E3E5)),
            itemBuilder: (context, index) {
              final item = data.statusBreakdown[index];
              return ListTile(
                title: Text(
                  item.status,
                  style: const TextStyle(
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF202223),
                  ),
                ),
                subtitle: Text(
                  '${item.count} orders',
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFF6D7175),
                  ),
                ),
                trailing: Text(
                  formatCurrency(item.revenue),
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF202223),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.title,
    required this.value,
    this.subtitle,
  });

  final String title;
  final String value;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: const TextStyle(
                fontSize: 12,
                color: Color(0xFF6D7175),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              value,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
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
    );
  }
}

