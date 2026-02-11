import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/orders_controller.dart';
import '../models/order_models.dart';
import 'order_detail_screen.dart';

class OrdersScreen extends ConsumerStatefulWidget {
  const OrdersScreen({super.key});

  @override
  ConsumerState<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends ConsumerState<OrdersScreen> {
  final _searchController = TextEditingController();
  Timer? _searchDebounce;

  @override
  void initState() {
    super.initState();
    _searchController.addListener(() => setState(() {}));
    Future.microtask(() {
      if (!mounted) return;
      ref.read(ordersControllerProvider.notifier).loadFirstPage();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _searchDebounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    ref.read(ordersControllerProvider.notifier).setSearch(value);
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 400), () {
      if (!mounted) return;
      ref.read(ordersControllerProvider.notifier).load(page: 1);
    });
  }

  String _formatCurrency(double amount) {
    return '₹${amount.toStringAsFixed(0)}';
  }

  String _formatDate(DateTime date) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${date.day} ${months[date.month - 1]} ${date.year}';
  }

  Color _statusBg(String status) {
    final s = status.toLowerCase();
    if (s == 'delivered') return const Color(0xFFDCFCE7);
    if (s == 'cancelled' || s == 'refunded') return const Color(0xFFFEE2E2);
    return const Color(0xFFFEF3C7);
  }

  Color _statusFg(String status) {
    final s = status.toLowerCase();
    if (s == 'delivered') return const Color(0xFF16A34A);
    if (s == 'cancelled' || s == 'refunded') return const Color(0xFFDC2626);
    return const Color(0xFFD97706);
  }

  Color _paymentBg(String? status) {
    if (status == null) return const Color(0xFFF3F4F6);
    final s = status.toLowerCase();
    if (s == 'paid' || s == 'completed') return const Color(0xFFDCFCE7);
    if (s == 'failed') return const Color(0xFFFEE2E2);
    return const Color(0xFFFEF3C7);
  }

  Color _paymentFg(String? status) {
    if (status == null) return const Color(0xFF6B7280);
    final s = status.toLowerCase();
    if (s == 'paid' || s == 'completed') return const Color(0xFF16A34A);
    if (s == 'failed') return const Color(0xFFDC2626);
    return const Color(0xFFD97706);
  }

  static const _statusOptions = [
    ('', 'All statuses'),
    ('pending', 'Pending'),
    ('confirmed', 'Confirmed'),
    ('processing', 'Processing'),
    ('shipped', 'Shipped'),
    ('delivered', 'Delivered'),
    ('cancelled', 'Cancelled'),
    ('returned', 'Returned'),
    ('refunded', 'Refunded'),
  ];

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(ordersControllerProvider);
    final controller = ref.read(ordersControllerProvider.notifier);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Header
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Orders',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF202223),
                    ),
                  ),
                  SizedBox(height: 2),
                  Text(
                    'Track and manage customer orders',
                    style: TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
                  ),
                ],
              ),
              FilledButton.icon(
                onPressed: () {
                  // TODO: navigate to create-order screen
                },
                icon: const Icon(Icons.add, size: 18),
                label: const Text('Create'),
              ),
            ],
          ),
        ),

        // Stats row – horizontal scroll on mobile
        if (state.stats != null) ...[
          SizedBox(
            height: 96,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: [
                _StatCard(
                  title: 'Total',
                  value: '${state.stats!.totalOrders}',
                  icon: Icons.receipt_long,
                  color: const Color(0xFF2563EB),
                ),
                _StatCard(
                  title: 'Pending',
                  value: '${state.stats!.pendingOrders}',
                  icon: Icons.schedule,
                  color: const Color(0xFFD97706),
                ),
                _StatCard(
                  title: 'Revenue',
                  value: _formatCurrency(state.stats!.totalRevenue),
                  icon: Icons.currency_rupee,
                  color: const Color(0xFF0EA5E9),
                ),
                _StatCard(
                  title: 'Commission',
                  value: _formatCurrency(state.stats!.totalCommission),
                  icon: Icons.trending_down,
                  color: const Color(0xFFD97706),
                ),
                _StatCard(
                  title: 'After commission',
                  value: _formatCurrency(state.stats!.revenueAfterCommission),
                  icon: Icons.check_circle,
                  color: const Color(0xFF16A34A),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
        ],

        // Filters
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _searchController,
                      onChanged: _onSearchChanged,
                      decoration: InputDecoration(
                        hintText: 'Search by order number...',
                        hintStyle: const TextStyle(color: Color(0xFF6D7175)),
                        prefixIcon: const Icon(Icons.search, size: 20, color: Color(0xFF6D7175)),
                        suffixIcon: _searchController.text.isEmpty
                            ? null
                            : IconButton(
                                icon: const Icon(Icons.clear, size: 18),
                                onPressed: () {
                                  _searchController.clear();
                                  _onSearchChanged('');
                                },
                              ),
                        filled: true,
                        fillColor: Colors.white,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(10),
                          borderSide: const BorderSide(color: Color(0xFFE1E3E5)),
                        ),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFE1E3E5)),
                    ),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<String>(
                        value: state.statusFilter ?? '',
                        isDense: true,
                        items: _statusOptions.map((o) {
                          return DropdownMenuItem(
                            value: o.$1,
                            child: Text(o.$2, style: const TextStyle(fontSize: 14)),
                          );
                        }).toList(),
                        onChanged: (v) {
                          controller.setStatusFilter(v);
                          controller.load(page: 1);
                        },
                      ),
                    ),
                  ),
                ],
              ),
              if ((state.statusFilter ?? '').isNotEmpty || state.search.isNotEmpty) ...[
                const SizedBox(height: 8),
                TextButton.icon(
                  onPressed: () {
                    _searchController.clear();
                    controller.clearFilters();
                    controller.load(page: 1);
                  },
                  icon: const Icon(Icons.clear_all, size: 16),
                  label: const Text('Clear filters'),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 12),

        // List
        Expanded(
          child: RefreshIndicator(
            onRefresh: () => controller.load(page: 1),
            child: Builder(
              builder: (context) {
                if (state.isLoading && state.items.isEmpty) {
                  return const Center(child: CircularProgressIndicator(strokeWidth: 2));
                }

                if (state.errorMessage != null && state.items.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            state.errorMessage!,
                            style: const TextStyle(color: Colors.redAccent, fontSize: 14),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 16),
                          FilledButton.icon(
                            onPressed: () => controller.loadFirstPage(),
                            icon: const Icon(Icons.refresh, size: 18),
                            label: const Text('Try again'),
                          ),
                        ],
                      ),
                    ),
                  );
                }

                if (state.items.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.receipt_long_outlined, size: 48, color: Colors.grey[400]),
                        const SizedBox(height: 12),
                        Text(
                          'No orders yet',
                          style: TextStyle(fontSize: 16, color: Colors.grey[600]),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Orders will appear here when customers place them.',
                          style: TextStyle(fontSize: 13, color: Colors.grey[500]),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  );
                }

                return ListView(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  children: [
                    ...state.items.map((o) => _OrderCard(
                          order: o,
                          formatCurrency: _formatCurrency,
                          formatDate: _formatDate,
                          statusBg: _statusBg,
                          statusFg: _statusFg,
                          paymentBg: _paymentBg,
                          paymentFg: _paymentFg,
                          onTap: () async {
                            await Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => OrderDetailScreen(orderId: o.id),
                              ),
                            );
                            if (context.mounted) controller.load(page: state.page);
                          },
                        )),
                    if (state.totalPages > 1) ...[
                      const SizedBox(height: 16),
                      _PaginationBar(
                        page: state.page,
                        totalPages: state.totalPages,
                        total: state.total,
                        limit: 20,
                        onPrev: () => controller.load(page: state.page - 1),
                        onNext: () => controller.load(page: state.page + 1),
                      ),
                      const SizedBox(height: 24),
                    ],
                  ],
                );
              },
            ),
          ),
        ),
      ],
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.title,
    required this.value,
    required this.icon,
    required this.color,
  });

  final String title;
  final String value;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 130,
      margin: const EdgeInsets.only(right: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE1E3E5)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            title.toUpperCase(),
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w600,
              color: Color(0xFF6D7175),
              letterSpacing: 0.5,
            ),
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              Expanded(
                child: Text(
                  value,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF202223),
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Icon(icon, size: 18, color: color),
            ],
          ),
        ],
      ),
    );
  }
}

class _OrderCard extends StatelessWidget {
  const _OrderCard({
    required this.order,
    required this.formatCurrency,
    required this.formatDate,
    required this.statusBg,
    required this.statusFg,
    required this.paymentBg,
    required this.paymentFg,
    required this.onTap,
  });

  final OrderSummary order;
  final String Function(double) formatCurrency;
  final String Function(DateTime) formatDate;
  final Color Function(String) statusBg;
  final Color Function(String) statusFg;
  final Color Function(String?) paymentBg;
  final Color Function(String?) paymentFg;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE1E3E5)),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '#${order.orderNumber}',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF2563EB),
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: statusBg(order.status),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      order.status,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: statusFg(order.status),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                order.customerName ?? 'Customer',
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF202223),
                ),
              ),
              if (order.customerEmail != null) ...[
                const SizedBox(height: 2),
                Text(
                  order.customerEmail!,
                  style: const TextStyle(fontSize: 12, color: Color(0xFF6D7175)),
                  overflow: TextOverflow.ellipsis,
                ),
              ],
              const SizedBox(height: 8),
              Text(
                '${formatDate(order.createdAt)} · ${order.itemsCount} items',
                style: const TextStyle(fontSize: 12, color: Color(0xFF6D7175)),
              ),
              const SizedBox(height: 12),
              const Divider(height: 1),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    formatCurrency(order.totalAmount),
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF202223),
                    ),
                  ),
                  if (order.paymentStatus != null)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: paymentBg(order.paymentStatus),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        order.paymentStatus!,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                          color: paymentFg(order.paymentStatus),
                        ),
                      ),
                    ),
                  const Icon(Icons.chevron_right, color: Color(0xFF6D7175)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PaginationBar extends StatelessWidget {
  const _PaginationBar({
    required this.page,
    required this.totalPages,
    required this.total,
    required this.limit,
    required this.onPrev,
    required this.onNext,
  });

  final int page;
  final int totalPages;
  final int total;
  final int limit;
  final VoidCallback onPrev;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    final from = (page - 1) * limit + 1;
    final to = (page * limit).clamp(0, total);

    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          'Showing $from–$to of $total',
          style: const TextStyle(fontSize: 13, color: Color(0xFF6D7175)),
        ),
        Row(
          children: [
            OutlinedButton(
              onPressed: page <= 1 ? null : onPrev,
              child: const Text('Previous'),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: const Color(0xFF2563EB),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                '$page',
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            const SizedBox(width: 8),
            OutlinedButton(
              onPressed: page >= totalPages ? null : onNext,
              child: const Text('Next'),
            ),
          ],
        ),
      ],
    );
  }
}
