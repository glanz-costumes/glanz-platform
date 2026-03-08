import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';

import '../../../widgets/segmented_tab_bar.dart';
import '../controllers/analytics_controller.dart';
import '../models/analytics_models.dart';

class AnalyticsScreen extends ConsumerStatefulWidget {
  const AnalyticsScreen({super.key});

  @override
  ConsumerState<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends ConsumerState<AnalyticsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _tabController.addListener(_onTabChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref.read(analyticsTabIndexProvider.notifier).setTab(0);
    });
    Future.microtask(() {
      if (!mounted) return;
      final state = ref.read(analyticsControllerProvider);
      if (state.data == null) {
        ref.read(analyticsControllerProvider.notifier).load();
      }
      if (state.customerInsights == null) {
        ref.read(analyticsControllerProvider.notifier).loadCustomerInsights();
      }
    });
  }

  void _onTabChanged() {
    if (!_tabController.indexIsChanging) {
      ref.read(analyticsTabIndexProvider.notifier).setTab(_tabController.index);
    }
  }

  @override
  void dispose() {
    _tabController.removeListener(_onTabChanged);
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(analyticsControllerProvider);
    final controller = ref.read(analyticsControllerProvider.notifier);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SegmentedTabBar(
          controller: _tabController,
          labels: const ['Overview', 'Customer Insight'],
          onTabChanged: (i) =>
              ref.read(analyticsTabIndexProvider.notifier).setTab(i),
        ),
        Expanded(
          child: TabBarView(
            controller: _tabController,
            children: [
              _OverviewTab(state: state, controller: controller),
              _CustomerInsightTab(state: state, controller: controller),
            ],
          ),
        ),
      ],
    );
  }
}

class _OverviewTab extends StatelessWidget {
  const _OverviewTab({
    required this.state,
    required this.controller,
  });

  final AnalyticsState state;
  final AnalyticsController controller;

  static const _periodOptions = [
    ('today', 'Today'),
    ('week', 'This week'),
    ('month', 'This month'),
    ('year', 'This year'),
    ('all', 'All time'),
  ];

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Period filter chips (like Orders/Products)
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: _periodOptions.map((o) {
                      final isSelected = state.period == o.$1;
                      return Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: GestureDetector(
                          onTap: state.isLoading
                              ? null
                              : () => controller.load(period: o.$1),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 7,
                            ),
                            decoration: BoxDecoration(
                              color: isSelected
                                  ? const Color(0xFF2563EB)
                                  : Colors.white,
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: isSelected
                                    ? const Color(0xFF2563EB)
                                    : const Color(0xFFE2E8F0),
                              ),
                              boxShadow: isSelected
                                  ? [
                                      BoxShadow(
                                        color: const Color(0xFF2563EB)
                                            .withValues(alpha: 0.25),
                                        blurRadius: 6,
                                        offset: const Offset(0, 2),
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Text(
                              o.$2,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight:
                                    isSelected ? FontWeight.w600 : FontWeight.w500,
                                color: isSelected
                                    ? Colors.white
                                    : const Color(0xFF64748B),
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ),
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
            _AnalyticsContent()
          else if (state.isLoading)
            _AnalyticsSkeleton(),
        ],
      ),
    );
  }
}

class _CustomerInsightTab extends StatelessWidget {
  const _CustomerInsightTab({
    required this.state,
    required this.controller,
  });

  final AnalyticsState state;
  final AnalyticsController controller;

  @override
  Widget build(BuildContext context) {
    if (state.customerInsightsLoading && state.customerInsights == null) {
      return const Center(
        child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF2563EB)),
      );
    }

    final insights = state.customerInsights;
    if (insights == null) {
      return const Center(
        child: Text(
          'No customer data yet',
          style: TextStyle(color: Color(0xFF6D7175)),
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: _CustomerInsightContent(insights: insights),
    );
  }
}

class _AnalyticsSkeleton extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 195,
          child: Column(
            children: [
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(child: _SkeletonCard()),
                    const SizedBox(width: 12),
                    Expanded(child: _SkeletonCard()),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(child: _SkeletonCard()),
                    const SizedBox(width: 12),
                    Expanded(child: _SkeletonCard()),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        _SkeletonCard(height: 260),
        const SizedBox(height: 16),
        LayoutBuilder(
          builder: (context, constraints) {
            final useRow = constraints.maxWidth > 500;
            if (useRow) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _SkeletonCard(height: 280)),
                  const SizedBox(width: 12),
                  Expanded(child: _SkeletonCard(height: 280)),
                ],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _SkeletonCard(height: 280),
                const SizedBox(height: 16),
                _SkeletonCard(height: 280),
              ],
            );
          },
        ),
      ],
    );
  }
}

class _SkeletonCard extends StatelessWidget {
  const _SkeletonCard({this.height});

  final double? height;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(10),
        child: height != null
            ? SizedBox(
                height: height! - 20,
                child: const Center(
                  child: SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ),
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    height: 12,
                    width: 80,
                    decoration: BoxDecoration(
                      color: const Color(0xFFE2E8F0),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    height: 20,
                    width: 120,
                    decoration: BoxDecoration(
                      color: const Color(0xFFE2E8F0),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ],
              ),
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
        // Stats cards (4 cards with icons and growth – same size)
        SizedBox(
          height: 195,
          child: Column(
            children: [
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _StatsCard(
                        title: 'Total Revenue',
                        value: formatCurrency(data.salesSummary.totalRevenue),
                        color: const Color(0xFF6366F1),
                        icon: Icons.attach_money_rounded,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _StatsCard(
                        title: 'Period Revenue',
                        value: formatCurrency(data.salesSummary.revenueThisPeriod),
                        growth: data.salesSummary.revenueGrowth,
                        color: const Color(0xFF16A34A),
                        icon: Icons.trending_up_rounded,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Expanded(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: _StatsCard(
                        title: 'Total Orders',
                        value: data.salesSummary.totalOrders.toString(),
                        color: const Color(0xFFF59E0B),
                        icon: Icons.receipt_long_rounded,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _StatsCard(
                        title: 'Avg Order Value',
                        value: formatCurrency(data.salesSummary.averageOrderValue),
                        growth: data.salesSummary.ordersGrowth,
                        color: const Color(0xFF8B5CF6),
                        icon: Icons.bar_chart_rounded,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        // Revenue chart
        _ChartCard(
          title: 'Revenue Trends',
          child: _RevenueChart(data: data.revenueTrends),
        ),
        const SizedBox(height: 16),
        // Layout: Status pie + Top products (stack on narrow screens)
        LayoutBuilder(
          builder: (context, constraints) {
            final useRow = constraints.maxWidth > 500;
            if (useRow) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: _ChartCard(
                      title: 'Order Status Breakdown',
                      child: _StatusPieChart(data: data.statusBreakdown),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _ChartCard(
                      title: 'Top Performing Products',
                      child: _ProductPerformanceList(products: data.productPerformance),
                    ),
                  ),
                ],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _ChartCard(
                  title: 'Order Status Breakdown',
                  child: _StatusPieChart(data: data.statusBreakdown),
                ),
                const SizedBox(height: 16),
                _ChartCard(
                  title: 'Top Performing Products',
                  child: _ProductPerformanceList(products: data.productPerformance),
                ),
              ],
            );
          },
        ),
        const SizedBox(height: 24),
      ],
    );
  }
}

class _StatsCard extends StatelessWidget {
  const _StatsCard({
    required this.title,
    required this.value,
    this.growth,
    required this.color,
    required this.icon,
  });

  final String title;
  final String value;
  final double? growth;
  final Color color;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final isPositiveGrowth = growth != null && growth! >= 0;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(10),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF6D7175),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        value,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF202223),
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (growth != null) ...[
                        const SizedBox(height: 2),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                isPositiveGrowth
                                    ? Icons.arrow_upward_rounded
                                    : Icons.arrow_downward_rounded,
                                size: 14,
                                color: isPositiveGrowth
                                    ? const Color(0xFF16A34A)
                                    : const Color(0xFFDC2626),
                              ),
                              const SizedBox(width: 2),
                              Text(
                                '${growth!.abs().toStringAsFixed(1)}%',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w500,
                                  color: isPositiveGrowth
                                      ? const Color(0xFF16A34A)
                                      : const Color(0xFFDC2626),
                                ),
                              ),
                              const SizedBox(width: 4),
                              Text(
                                'vs last period',
                                style: const TextStyle(
                                  fontSize: 10,
                                  color: Color(0xFF8C9196),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(icon, color: color, size: 22),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _ChartCard extends StatelessWidget {
  const _ChartCard({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
            child: Text(
              title,
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: Color(0xFF202223),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: child,
          ),
        ],
      ),
    );
  }
}

class _RevenueChart extends StatelessWidget {
  const _RevenueChart({required this.data});

  final List<RevenueTrendData> data;

  static const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  String _formatDate(String dateStr) {
    final dt = DateTime.tryParse(dateStr);
    if (dt == null) return '';
    return '${dt.day} ${_months[dt.month - 1]}';
  }

  String _formatCurrency(double value) {
    if (value >= 100000) return '₹${(value / 100000).toStringAsFixed(1)}L';
    if (value >= 1000) return '₹${(value / 1000).toStringAsFixed(1)}K';
    return '₹${value.toStringAsFixed(0)}';
  }

  @override
  Widget build(BuildContext context) {
    if (data.isEmpty) {
      return SizedBox(
        height: 200,
        child: Center(
          child: Text(
            'No data available for this period',
            style: TextStyle(fontSize: 13, color: Colors.grey[600]),
          ),
        ),
      );
    }

    final maxY = data.map((e) => e.revenue).fold(0.0, (a, b) => a > b ? a : b);
    final paddedMax = maxY > 0 ? maxY * 1.15 : 1.0;

    final spots = data.asMap().entries.map((e) => FlSpot(e.key.toDouble(), e.value.revenue)).toList();

    return SizedBox(
      height: 220,
      child: LineChart(
        LineChartData(
          lineBarsData: [
            LineChartBarData(
              spots: spots,
              isCurved: true,
              color: const Color(0xFF6366F1),
              barWidth: 2,
              dotData: const FlDotData(show: false),
              belowBarData: BarAreaData(
                show: true,
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    const Color(0xFF6366F1).withValues(alpha: 0.3),
                    const Color(0xFF6366F1).withValues(alpha: 0),
                  ],
                ),
              ),
            ),
          ],
          titlesData: FlTitlesData(
            leftTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 44,
                getTitlesWidget: (value, meta) => Text(
                  _formatCurrency(value),
                  style: const TextStyle(
                    fontSize: 10,
                    color: Color(0xFF6D7175),
                  ),
                ),
                interval: paddedMax / 4,
              ),
            ),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 24,
                getTitlesWidget: (value, meta) {
                  final i = value.toInt();
                  if (i >= 0 && i < data.length) {
                    return Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        _formatDate(data[i].date),
                        style: const TextStyle(
                          fontSize: 10,
                          color: Color(0xFF6D7175),
                        ),
                      ),
                    );
                  }
                  return const SizedBox.shrink();
                },
                interval: data.length > 7 ? (data.length / 5).ceilToDouble() : 1,
              ),
            ),
            topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
            rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          ),
          gridData: FlGridData(
            show: true,
            drawVerticalLine: false,
            horizontalInterval: paddedMax / 4,
            getDrawingHorizontalLine: (_) => const FlLine(
              color: Color(0xFFE1E3E5),
              strokeWidth: 1,
            ),
          ),
          borderData: FlBorderData(show: false),
          minX: 0,
          maxX: (data.length - 1).toDouble(),
          minY: 0,
          maxY: paddedMax,
          lineTouchData: LineTouchData(
            enabled: true,
            touchTooltipData: LineTouchTooltipData(
              getTooltipItems: (touchedSpots) => touchedSpots.map((s) {
                final d = data[s.x.toInt()];
                return LineTooltipItem(
                  '${_formatDate(d.date)}\n'
                  'Revenue: ${_formatCurrency(d.revenue)}\n'
                  'Orders: ${d.orders}',
                  const TextStyle(
                    fontSize: 12,
                    color: Colors.white,
                    fontWeight: FontWeight.w500,
                  ),
                );
              }).toList(),
              getTooltipColor: (_) => const Color(0xFF202223),
            ),
          ),
        ),
      ),
    );
  }
}

class _StatusPieChart extends StatelessWidget {
  const _StatusPieChart({required this.data});

  final List<StatusBreakdownItem> data;

  static const _statusColors = {
    'pending': Color(0xFFF59E0B),
    'confirmed': Color(0xFF3B82F6),
    'processing': Color(0xFF8B5CF6),
    'shipped': Color(0xFF6366F1),
    'delivered': Color(0xFF22C55E),
    'cancelled': Color(0xFFEF4444),
    'returned': Color(0xFFF97316),
    'refunded': Color(0xFF6B7280),
  };

  static const _statusLabels = {
    'pending': 'Pending',
    'confirmed': 'Confirmed',
    'processing': 'Processing',
    'shipped': 'Shipped',
    'delivered': 'Delivered',
    'cancelled': 'Cancelled',
    'returned': 'Returned',
    'refunded': 'Refunded',
  };

  @override
  Widget build(BuildContext context) {
    if (data.isEmpty) {
      return SizedBox(
        height: 200,
        child: Center(
          child: Text(
            'No data available for this period',
            style: TextStyle(fontSize: 13, color: Colors.grey[600]),
          ),
        ),
      );
    }

    final total = data.fold<int>(0, (s, e) => s + e.count);
    final sections = data.map((e) {
      final color = _statusColors[e.status.toLowerCase()] ?? const Color(0xFF9CA3AF);
      return PieChartSectionData(
        value: e.count.toDouble(),
        color: color,
        title: total > 0 ? '${((e.count / total) * 100).round()}%' : '',
        titleStyle: const TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: Colors.white,
        ),
      );
    }).toList();

    return Column(
      children: [
        SizedBox(
          height: 180,
          child: PieChart(
            PieChartData(
              sections: sections,
              sectionsSpace: 2,
              centerSpaceRadius: 50,
              centerSpaceColor: Colors.white,
            ),
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 12,
          runSpacing: 6,
          alignment: WrapAlignment.center,
          children: data.map((e) {
            final color = _statusColors[e.status.toLowerCase()] ?? const Color(0xFF9CA3AF);
            final label = _statusLabels[e.status.toLowerCase()] ?? e.status;
            return Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 10,
                  height: 10,
                  decoration: BoxDecoration(
                    color: color,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  label,
                  style: const TextStyle(fontSize: 11, color: Color(0xFF6D7175)),
                ),
              ],
            );
          }).toList(),
        ),
      ],
    );
  }
}

class _ProductPerformanceList extends StatelessWidget {
  const _ProductPerformanceList({required this.products});

  final List<ProductPerformanceData> products;

  @override
  Widget build(BuildContext context) {
    String formatCurrency(double amount) => '₹${amount.toStringAsFixed(0)}';

    if (products.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 24),
        child: Center(
          child: Text(
            'No product data available for this period',
            style: TextStyle(fontSize: 13, color: Colors.grey[600]),
          ),
        ),
      );
    }

    return ListView.separated(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: products.length,
      separatorBuilder: (context, index) => const Divider(height: 1, color: Color(0xFFE1E3E5)),
      itemBuilder: (context, index) {
        final p = products[index];
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Row(
            children: [
              Container(
                width: 24,
                height: 24,
                decoration: BoxDecoration(
                  color: const Color(0xFF6366F1).withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(6),
                ),
                alignment: Alignment.center,
                child: Text(
                  '${index + 1}',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF6366F1),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      p.productName,
                      style: const TextStyle(
                        fontWeight: FontWeight.w500,
                        color: Color(0xFF202223),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      '${p.totalOrders} orders · ${p.totalQuantity} units',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Color(0xFF6D7175),
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                formatCurrency(p.totalRevenue),
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF202223),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _CustomerInsightContent extends StatelessWidget {
  const _CustomerInsightContent({required this.insights});

  final CustomerInsightsModel insights;

  static const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  @override
  Widget build(BuildContext context) {
    String formatCurrency(double amount) => '₹${amount.toStringAsFixed(0)}';
    String formatDate(String d) {
      final dt = DateTime.tryParse(d);
      if (dt == null) return '—';
      return '${dt.day} ${_months[dt.month - 1]} ${dt.year}';
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _MetricCard(
                title: 'Total Customers',
                value: insights.totalCustomers.toString(),
                subtitle: 'Unique buyers',
                icon: Icons.people_rounded,
                color: const Color(0xFF6366F1),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _MetricCard(
                title: 'Repeat Customers',
                value: insights.repeatCustomers.toString(),
                subtitle: insights.totalCustomers > 0
                    ? '${((insights.repeatCustomers / insights.totalCustomers) * 100).round()}% retention'
                    : null,
                icon: Icons.repeat_rounded,
                color: const Color(0xFF16A34A),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: _MetricCard(
                title: 'Avg. Order Value',
                value: formatCurrency(insights.averageOrderValue),
                subtitle: 'Per transaction',
                icon: Icons.bar_chart_rounded,
                color: const Color(0xFFF59E0B),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _MetricCard(
                title: 'Total Revenue',
                value: formatCurrency(insights.totalRevenue),
                subtitle: 'From all customers',
                icon: Icons.attach_money_rounded,
                color: const Color(0xFF8B5CF6),
              ),
            ),
          ],
        ),
        const SizedBox(height: 24),
        const Text(
          'Top Customers',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 8),
        if (insights.topCustomers.isEmpty)
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE1E3E5)),
            ),
            child: Center(
              child: Column(
                children: [
                  Icon(Icons.people_outline_rounded, size: 40, color: Colors.grey[400]),
                  const SizedBox(height: 12),
                  Text(
                    'No customer data yet',
                    style: TextStyle(fontSize: 14, color: Colors.grey[600]),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Customer insights will appear after you receive orders',
                    style: TextStyle(fontSize: 12, color: Colors.grey[500]),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
          )
        else
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE1E3E5)),
            ),
            child: ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: insights.topCustomers.length,
              separatorBuilder: (context, index) =>
                  const Divider(height: 1, color: Color(0xFFE1E3E5)),
              itemBuilder: (context, index) {
                final c = insights.topCustomers[index];
                return ListTile(
                  leading: CircleAvatar(
                    backgroundColor: const Color(0xFF2563EB),
                    radius: 16,
                    child: Text(
                      '${index + 1}',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  title: Text(
                    c.name,
                    style: const TextStyle(
                      fontWeight: FontWeight.w500,
                      color: Color(0xFF202223),
                    ),
                  ),
                  subtitle: Text(
                    '${c.totalOrders} orders',
                    style: const TextStyle(fontSize: 12, color: Color(0xFF6D7175)),
                  ),
                  trailing: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        formatCurrency(c.totalSpent),
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF16A34A),
                        ),
                      ),
                      Text(
                        formatDate(c.lastOrderDate),
                        style: const TextStyle(fontSize: 11, color: Color(0xFF8C9196)),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        const SizedBox(height: 24),
        const Text(
          'Top Locations',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
            color: Color(0xFF202223),
          ),
        ),
        const SizedBox(height: 8),
        if (insights.cityStats.isEmpty)
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE1E3E5)),
            ),
            child: Center(
              child: Text(
                'No location data yet',
                style: TextStyle(fontSize: 13, color: Colors.grey[600]),
              ),
            ),
          )
        else
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE1E3E5)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                children: insights.cityStats.asMap().entries.map((e) {
                  final i = e.key;
                  final city = e.value;
                  final maxRev = insights.cityStats.isNotEmpty
                      ? insights.cityStats.first.revenue
                      : 1.0;
                  final pct = maxRev > 0 ? (city.revenue / maxRev) * 100 : 0.0;
                  final colors = [
                    const Color(0xFF2563EB),
                    const Color(0xFF16A34A),
                    const Color(0xFFF59E0B),
                  ];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              city.city,
                              style: const TextStyle(
                                fontWeight: FontWeight.w500,
                                color: Color(0xFF202223),
                              ),
                            ),
                            Text(
                              '${city.orderCount} orders',
                              style: const TextStyle(
                                fontSize: 12,
                                color: Color(0xFF6D7175),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(4),
                          child: LinearProgressIndicator(
                            value: pct / 100,
                            minHeight: 6,
                            backgroundColor: const Color(0xFFE2E8F0),
                            valueColor: AlwaysStoppedAnimation<Color>(
                              colors[i % colors.length],
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          formatCurrency(city.revenue),
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF8C9196),
                          ),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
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
    this.icon,
    this.color,
  });

  final String title;
  final String value;
  final String? subtitle;
  final IconData? icon;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final showIcon = icon != null && color != null;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(10),
        child: showIcon
            ? Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF6D7175),
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          value,
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF202223),
                          ),
                          overflow: TextOverflow.ellipsis,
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
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: color!.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(icon, color: color, size: 22),
                  ),
                ],
              )
            : Column(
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

