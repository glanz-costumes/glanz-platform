import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../../logic/order_provider.dart';
import '../widgets/order_list_item.dart';

class OrdersListScreen extends StatefulWidget {
  const OrdersListScreen({super.key});

  @override
  State<OrdersListScreen> createState() => _OrdersListScreenState();
}

class _OrdersListScreenState extends State<OrdersListScreen> {
  final TextEditingController _searchController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    // Initial fetch
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<OrderProvider>().fetchOrders(refresh: true);
    });

    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200) {
      final provider = context.read<OrderProvider>();
      if (!provider.isLoading && provider.hasNextPage) {
        provider.fetchOrders();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Orders'),
        centerTitle: false,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => context.read<OrderProvider>().fetchOrders(refresh: true),
          ),
        ],
      ),
      body: Column(
        children: [
          // Search & Filters
          Container(
            padding: const EdgeInsets.all(16),
            color: Theme.of(context).scaffoldBackgroundColor,
            child: Column(
              children: [
                // Search Bar
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: 'Search orders, customers...',
                    prefixIcon: const Icon(Icons.search),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide.none,
                    ),
                    filled: true,
                    fillColor: Colors.grey.shade100,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  ),
                  onSubmitted: (value) {
                    context.read<OrderProvider>().setSearch(value);
                  },
                ),
                const SizedBox(height: 12),
                // Filter Chips
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Consumer<OrderProvider>(
                    builder: (context, provider, _) {
                      final counts = provider.statusCounts;
                      final selectedStatus = provider.status;
                      
                      return Row(
                        children: [
                          _buildFilterChip('All', 'all', counts['all'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Pending', 'pending', counts['pending'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Confirmed', 'confirmed', counts['confirmed'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Processing', 'processing', counts['processing'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Shipped', 'shipped', counts['shipped'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Delivered', 'delivered', counts['delivered'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Cancelled', 'cancelled', counts['cancelled'], selectedStatus),
                          const SizedBox(width: 8),
                          _buildFilterChip('Returned', 'returned', counts['returned'], selectedStatus),
                        ],
                      );
                    },
                  ),
                ),
              ],
            ),
          ),

          // Order List
          Expanded(
            child: Consumer<OrderProvider>(
              builder: (context, provider, child) {
                if (provider.isLoading && provider.orders.isEmpty) {
                  return const Center(child: CircularProgressIndicator());
                }

                if (provider.error != null && provider.orders.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline, size: 48, color: Colors.red),
                        const SizedBox(height: 16),
                        Text('Error: ${provider.error}'),
                        const SizedBox(height: 16),
                        ElevatedButton(
                          onPressed: () => provider.fetchOrders(refresh: true),
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  );
                }

                if (provider.orders.isEmpty) {
                  return const Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.inbox_outlined, size: 64, color: Colors.grey),
                        SizedBox(height: 16),
                        Text('No orders found'),
                      ],
                    ),
                  );
                }

                  return RefreshIndicator(
                  onRefresh: () async => provider.fetchOrders(refresh: true),
                  child: ListView.builder(
                    controller: _scrollController,
                    itemCount: provider.orders.length + 1, // Always +1 for loader or end marker
                    itemBuilder: (context, index) {
                      if (index == provider.orders.length) {
                        return Padding(
                          padding: const EdgeInsets.all(16.0),
                          child: Center(
                            child: provider.isLoading
                                ? const CircularProgressIndicator()
                                : provider.hasNextPage
                                    ? const SizedBox.shrink() // Waiting for scroll to trigger
                                    : Text(
                                        'No more orders',
                                        style: TextStyle(color: Colors.grey.shade500, fontSize: 12),
                                      ),
                          ),
                        );
                      }

                      final order = provider.orders[index];
                      return OrderListItem(order: order);
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip(String label, String value, int? count, String selectedStatus) {
    final isSelected = selectedStatus == value;
    final labelText = count != null ? '$label ($count)' : label;

    return FilterChip(
      label: Text(labelText),
      selected: isSelected,
      onSelected: (selected) {
        if (selected) {
          context.read<OrderProvider>().setFilterStatus(value);
        }
      },
      backgroundColor: Colors.white,
      selectedColor: Theme.of(context).primaryColor.withOpacity(0.1),
      labelStyle: TextStyle(
        color: isSelected ? Theme.of(context).primaryColor : Colors.black87,
        fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
      ),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(
          color: isSelected ? Theme.of(context).primaryColor : Colors.grey.shade300,
        ),
      ),
      showCheckmark: false,
    );
  }
}
