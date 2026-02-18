import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../controllers/products_controller.dart';
import '../models/product_models.dart';
import 'add_product_screen.dart';

class ProductsScreen extends ConsumerStatefulWidget {
  const ProductsScreen({super.key});

  @override
  ConsumerState<ProductsScreen> createState() => _ProductsScreenState();
}

class _ProductsScreenState extends ConsumerState<ProductsScreen> {
  final _searchController = TextEditingController();
  Timer? _searchDebounce;
  Set<String> _selectedIds = {};

  @override
  void initState() {
    super.initState();
    _searchController.addListener(() => setState(() {}));
    Future.microtask(() {
      if (!mounted) return;
      ref.read(productsControllerProvider.notifier)
        ..loadCategories()
        ..loadFirstPage();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _searchDebounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    ref.read(productsControllerProvider.notifier).setSearch(value);
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 400), () {
      if (!mounted) return;
      setState(() => _selectedIds = {});
      ref.read(productsControllerProvider.notifier).load(page: 1);
    });
  }

  void _toggleSelect(String id) {
    setState(() {
      final next = Set<String>.from(_selectedIds);
      if (next.contains(id)) {
        next.remove(id);
      } else {
        next.add(id);
      }
      _selectedIds = next;
    });
  }

  void _selectAll(bool selected) {
    setState(() {
      _selectedIds = selected
          ? Set.from(
              ref.read(productsControllerProvider).items.map((p) => p.id),
            )
          : {};
    });
  }

  void _clearSelection() {
    setState(() => _selectedIds = {});
  }

  String _formatCurrency(double amount) => '₹${amount.toStringAsFixed(0)}';

  String _formatDate(DateTime? d) {
    if (d == null) return '—';
    final now = DateTime.now();
    final diff = now.difference(d);
    if (diff.inDays == 0) return 'Today';
    if (diff.inDays == 1) return 'Yesterday';
    if (diff.inDays < 7) return '${diff.inDays} days ago';
    if (diff.inDays < 30) return '${(diff.inDays / 7).floor()} weeks ago';
    if (diff.inDays < 365) return '${(diff.inDays / 30).floor()} months ago';
    return '${(diff.inDays / 365).floor()} years ago';
  }

  static const _statusOptions = [
    ('', 'All status'),
    ('true', 'Active'),
    ('false', 'Inactive'),
  ];

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(productsControllerProvider);
    final controller = ref.read(productsControllerProvider.notifier);

    return Container(
      color: const Color(0xFFF8FAFC),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Search
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 10),
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.04),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: TextField(
                controller: _searchController,
                onChanged: _onSearchChanged,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
                decoration: InputDecoration(
                  hintText: 'Search products...',
                  prefixIcon: Icon(
                    Icons.search_rounded,
                    size: 20,
                    color: Colors.grey[400],
                  ),
                  suffixIcon: _searchController.text.isEmpty
                      ? null
                      : IconButton(
                          icon: Icon(
                            Icons.close_rounded,
                            size: 18,
                            color: Colors.grey[400],
                          ),
                          onPressed: () {
                            _searchController.clear();
                            _onSearchChanged('');
                          },
                        ),
                ),
              ),
            ),
          ),

          // Filters row
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      ..._statusOptions.map((o) {
                        final isSelected = (state.statusFilter ?? '') == o.$1;
                        return Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: GestureDetector(
                            onTap: () {
                              setState(() => _selectedIds = {});
                              controller.setStatusFilter(
                                o.$1.isEmpty ? null : o.$1,
                              );
                              controller.load(page: 1);
                            },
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
                              ),
                              child: Text(
                                o.$2,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: isSelected
                                      ? FontWeight.w600
                                      : FontWeight.w500,
                                  color: isSelected
                                      ? Colors.white
                                      : const Color(0xFF64748B),
                                ),
                              ),
                            ),
                          ),
                        );
                      }),
                      const SizedBox(width: 8),
                      // Category dropdown
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: state.categoryFilter ?? '',
                            isDense: true,
                            hint: const Text(
                              'Category',
                              style: TextStyle(fontSize: 12),
                            ),
                            items: [
                              const DropdownMenuItem(
                                value: '',
                                child: Text(
                                  'All categories',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              ...state.categories.map(
                                (c) => DropdownMenuItem(
                                  value: c.id,
                                  child: Text(
                                    c.name,
                                    style: const TextStyle(fontSize: 12),
                                  ),
                                ),
                              ),
                            ],
                            onChanged: (v) {
                              setState(() => _selectedIds = {});
                              controller.setCategoryFilter(v);
                              controller.load(page: 1);
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                // Second row: listing mode + sort
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      // Listing Mode dropdown
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: state.listingModeFilter ?? '',
                            isDense: true,
                            items: const [
                              DropdownMenuItem(
                                value: '',
                                child: Text(
                                  'All modes',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              DropdownMenuItem(
                                value: 'single',
                                child: Text(
                                  'Single',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              DropdownMenuItem(
                                value: 'split_by_color',
                                child: Text(
                                  'Split by Color',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                            ],
                            onChanged: (v) {
                              setState(() => _selectedIds = {});
                              controller.setListingModeFilter(
                                v == null || v.isEmpty ? null : v,
                              );
                              controller.load(page: 1);
                            },
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      // Sort Order dropdown
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: state.sortOrder,
                            isDense: true,
                            items: const [
                              DropdownMenuItem(
                                value: 'newest',
                                child: Text(
                                  'Newest',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              DropdownMenuItem(
                                value: 'price_asc',
                                child: Text(
                                  'Price ↑',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              DropdownMenuItem(
                                value: 'price_desc',
                                child: Text(
                                  'Price ↓',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                              DropdownMenuItem(
                                value: 'name_asc',
                                child: Text(
                                  'Name A–Z',
                                  style: TextStyle(fontSize: 12),
                                ),
                              ),
                            ],
                            onChanged: (v) {
                              if (v != null) {
                                setState(() => _selectedIds = {});
                                controller.setSortOrder(v);
                                controller.load(page: 1);
                              }
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                if ((state.statusFilter ?? '').isNotEmpty ||
                    state.search.isNotEmpty ||
                    (state.categoryFilter ?? '').isNotEmpty ||
                    (state.listingModeFilter ?? '').isNotEmpty ||
                    state.sortOrder != 'newest') ...[
                  const SizedBox(height: 8),
                  GestureDetector(
                    onTap: () {
                      _searchController.clear();
                      setState(() => _selectedIds = {});
                      controller.clearFilters();
                      controller.load(page: 1);
                    },
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.filter_alt_off_rounded,
                          size: 14,
                          color: Colors.grey[600],
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'Clear filters',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Product count
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Text(
                  '${state.total} ${state.total == 1 ? 'product' : 'products'}',
                  style: TextStyle(fontSize: 13, color: Colors.grey[500]),
                ),
                if (state.items.isNotEmpty) ...[
                  const SizedBox(width: 12),
                  GestureDetector(
                    onTap: () {
                      if (_selectedIds.isEmpty) {
                        _selectAll(true);
                      } else {
                        _clearSelection();
                      }
                    },
                    child: Text(
                      _selectedIds.isEmpty ? 'Select all' : 'Clear selection',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF2563EB),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 8),

          // Bulk actions bar
          if (_selectedIds.isNotEmpty) ...[
            _BulkActionsBar(
              selectedCount: _selectedIds.length,
              onActivate: () async {
                final count = _selectedIds.length;
                try {
                  await controller.bulkActivate(_selectedIds.toList());
                  if (mounted) {
                    _clearSelection();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('$count products activated')),
                    );
                  }
                } catch (_) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Failed to activate products'),
                      ),
                    );
                  }
                }
              },
              onDeactivate: () async {
                final count = _selectedIds.length;
                try {
                  await controller.bulkDeactivate(_selectedIds.toList());
                  if (mounted) {
                    _clearSelection();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('$count products deactivated')),
                    );
                  }
                } catch (_) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Failed to deactivate products'),
                      ),
                    );
                  }
                }
              },
              onDelete: () => _confirmBulkDelete(context, controller),
              onClear: _clearSelection,
            ),
            const SizedBox(height: 8),
          ],

          // List
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => controller.load(page: 1),
              child: Builder(
                builder: (context) {
                  if (state.isLoading && state.items.isEmpty) {
                    return const Center(
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        color: Color(0xFF2563EB),
                      ),
                    );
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
                              style: const TextStyle(
                                color: Color(0xFFDC2626),
                                fontSize: 14,
                              ),
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 16),
                            FilledButton.icon(
                              onPressed: () => controller.loadFirstPage(),
                              icon: const Icon(Icons.refresh_rounded, size: 18),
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
                          Icon(
                            Icons.inventory_2_outlined,
                            size: 48,
                            color: Colors.grey[400],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'No products found',
                            style: TextStyle(
                              fontSize: 16,
                              color: Colors.grey[600],
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Add your first product to get started.',
                            style: TextStyle(
                              fontSize: 13,
                              color: Colors.grey[500],
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    );
                  }

                  return ListView(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 88),
                    children: [
                      ...state.items.map(
                        (p) => _ProductCard(
                          product: p,
                          isSelected: _selectedIds.contains(p.id),
                          onToggleSelect: () => _toggleSelect(p.id),
                          formatCurrency: _formatCurrency,
                          formatDate: _formatDate,
                          onTap: () async {
                            final ok = await Navigator.of(context).push<bool>(
                              MaterialPageRoute(
                                builder: (_) =>
                                    AddProductScreen(productId: p.id),
                              ),
                            );
                            if (ok == true && context.mounted) {
                              ref
                                  .read(productsControllerProvider.notifier)
                                  .load(
                                    page: ref
                                        .read(productsControllerProvider)
                                        .page,
                                  );
                            }
                          },
                          onManageStock: () =>
                              _showStockModal(context, p, controller),
                          onStatusToggle: () => _toggleStatus(p, controller),
                          onDelete: () =>
                              _confirmDelete(context, p, controller),
                        ),
                      ),
                      if (state.totalPages > 1) ...[
                        const SizedBox(height: 16),
                        _PaginationBar(
                          page: state.page,
                          totalPages: state.totalPages,
                          total: state.total,
                          limit: 20,
                          onPrev: () {
                            setState(() => _selectedIds = {});
                            controller.load(page: state.page - 1);
                          },
                          onNext: () {
                            setState(() => _selectedIds = {});
                            controller.load(page: state.page + 1);
                          },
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
      ),
    );
  }

  void _showStockModal(
    BuildContext context,
    ProductSummary product,
    ProductsController controller,
  ) {
    if (!product.trackInventory) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Inventory tracking is disabled for this product.'),
        ),
      );
      return;
    }

    final stockController = TextEditingController(
      text: '${product.totalStock}',
    );
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _StockModal(
        product: product,
        stockController: stockController,
        onSave: () async {
          final val = int.tryParse(stockController.text) ?? 0;
          if (val < 0) return;
          try {
            await controller.updateProduct(product.id, {'total_stock': val});
            if (ctx.mounted) Navigator.of(ctx).pop();
          } catch (_) {
            if (ctx.mounted) {
              ScaffoldMessenger.of(ctx).showSnackBar(
                const SnackBar(content: Text('Failed to update stock')),
              );
            }
          }
        },
        onClose: () => Navigator.of(ctx).pop(),
      ),
    );
  }

  Future<void> _toggleStatus(
    ProductSummary product,
    ProductsController controller,
  ) async {
    try {
      await controller.updateProduct(product.id, {
        'is_active': !product.isActive,
      });
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to update status')),
        );
      }
    }
  }

  void _confirmDelete(
    BuildContext context,
    ProductSummary product,
    ProductsController controller,
  ) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete product?'),
        content: const Text(
          'This product will be deactivated and hidden from your store. This action can be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.of(ctx).pop();
              await controller.deleteProduct(product.id);
            },
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
            ),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }

  void _confirmBulkDelete(BuildContext context, ProductsController controller) {
    final count = _selectedIds.length;
    final ids = _selectedIds.toList();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Delete $count product${count == 1 ? '' : 's'}?'),
        content: const Text(
          'These products will be deactivated and hidden from your store. This action can be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.of(ctx).pop();
              try {
                await controller.bulkDelete(ids);
                if (mounted) {
                  _clearSelection();
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('$count products deleted')),
                  );
                }
              } catch (_) {
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Failed to delete products')),
                  );
                }
              }
            },
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
            ),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }
}

class _BulkActionsBar extends StatelessWidget {
  const _BulkActionsBar({
    required this.selectedCount,
    required this.onActivate,
    required this.onDeactivate,
    required this.onDelete,
    required this.onClear,
  });

  final int selectedCount;
  final Future<void> Function() onActivate;
  final Future<void> Function() onDeactivate;
  final VoidCallback onDelete;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFBFDBFE)),
      ),
      child: Row(
        children: [
          Text(
            '$selectedCount selected',
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: Color(0xFF1A1F36),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  TextButton(
                    onPressed: () => onActivate(),
                    child: const Text(
                      'Activate',
                      style: TextStyle(fontSize: 12),
                    ),
                  ),
                  TextButton(
                    onPressed: () => onDeactivate(),
                    child: const Text(
                      'Deactivate',
                      style: TextStyle(fontSize: 12),
                    ),
                  ),
                  TextButton(
                    onPressed: onDelete,
                    style: TextButton.styleFrom(
                      foregroundColor: const Color(0xFFDC2626),
                    ),
                    child: const Text('Delete', style: TextStyle(fontSize: 12)),
                  ),
                ],
              ),
            ),
          ),
          GestureDetector(
            onTap: onClear,
            child: const Text(
              'Clear',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: Color(0xFF64748B),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ProductCard extends StatelessWidget {
  const _ProductCard({
    required this.product,
    required this.isSelected,
    required this.onToggleSelect,
    required this.formatCurrency,
    required this.formatDate,
    required this.onTap,
    required this.onManageStock,
    required this.onStatusToggle,
    required this.onDelete,
  });

  final ProductSummary product;
  final bool isSelected;
  final VoidCallback onToggleSelect;
  final String Function(double) formatCurrency;
  final String Function(DateTime?) formatDate;
  final VoidCallback onTap;
  final VoidCallback onManageStock;
  final VoidCallback onStatusToggle;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final isOutOfStock = product.trackInventory && product.totalStock == 0;
    final isLowStock =
        product.trackInventory &&
        product.lowStockThreshold != null &&
        product.totalStock > 0 &&
        product.totalStock <= product.lowStockThreshold!;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: isSelected
            ? Border.all(color: const Color(0xFF2563EB), width: 2)
            : null,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Selection checkbox
                    GestureDetector(
                      onTap: () => onToggleSelect(),
                      behavior: HitTestBehavior.opaque,
                      child: Padding(
                        padding: const EdgeInsets.only(right: 12, top: 2),
                        child: SizedBox(
                          width: 22,
                          height: 22,
                          child: Checkbox(
                            value: isSelected,
                            onChanged: (_) => onToggleSelect(),
                            activeColor: const Color(0xFF2563EB),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                        ),
                      ),
                    ),
                    // Image
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: product.thumbnailUrl != null
                          ? Image.network(
                              product.thumbnailUrl!,
                              width: 64,
                              height: 64,
                              fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) => _placeholderImage(),
                            )
                          : _placeholderImage(),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  product.name,
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w600,
                                    color: Color(0xFF1A1F36),
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              PopupMenuButton<String>(
                                color: Colors.white,
                                icon: const Icon(
                                  Icons.more_vert_rounded,
                                  size: 20,
                                  color: Color(0xFF64748B),
                                ),
                                padding: EdgeInsets.zero,
                                onSelected: (value) {
                                  switch (value) {
                                    case 'edit':
                                      onTap();
                                      break;
                                    case 'stock':
                                      onManageStock();
                                      break;
                                    case 'status':
                                      onStatusToggle();
                                      break;
                                    case 'delete':
                                      onDelete();
                                      break;
                                  }
                                },
                                itemBuilder: (ctx) => [
                                  const PopupMenuItem(
                                    value: 'edit',
                                    child: Text('Edit'),
                                  ),
                                  if (product.trackInventory)
                                    const PopupMenuItem(
                                      value: 'stock',
                                      child: Text('Manage stock'),
                                    ),
                                  PopupMenuItem(
                                    value: 'status',
                                    child: Text(
                                      product.isActive
                                          ? 'Set inactive'
                                          : 'Set active',
                                    ),
                                  ),
                                  const PopupMenuItem(
                                    value: 'delete',
                                    child: Text(
                                      'Delete',
                                      style: TextStyle(
                                        color: Color(0xFFDC2626),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            product.categoryName ?? 'Uncategorized',
                            style: TextStyle(
                              fontSize: 12,
                              color: Colors.grey[500],
                            ),
                          ),
                          // Material / Style subtitle
                          if ((product.material ?? '').isNotEmpty ||
                              (product.style ?? '').isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(
                              [
                                if ((product.material ?? '').isNotEmpty)
                                  product.material!,
                                if ((product.style ?? '').isNotEmpty)
                                  product.style!,
                              ].join(' · '),
                              style: TextStyle(
                                fontSize: 11,
                                color: Colors.grey[400],
                                fontWeight: FontWeight.w500,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                          const SizedBox(height: 6),
                          Wrap(
                            spacing: 6,
                            runSpacing: 4,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: product.isActive
                                      ? const Color(0xFFDCFCE7)
                                      : const Color(0xFFF1F5F9),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  product.isActive ? 'Active' : 'Draft',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                    color: product.isActive
                                        ? const Color(0xFF16A34A)
                                        : const Color(0xFF64748B),
                                  ),
                                ),
                              ),
                              // Listing mode badge
                              if (product.listingMode == 'split_by_color')
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEDE9FE),
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: const Text(
                                    'Split Mode',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      color: Color(0xFF7C3AED),
                                    ),
                                  ),
                                ),
                              if (product.variants != null &&
                                  product.variants!.isNotEmpty)
                                Text(
                                  '${product.variants!.length} variant${product.variants!.length > 1 ? 's' : ''}',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: Colors.grey[500],
                                  ),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      formatCurrency(product.basePrice),
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF1A1F36),
                      ),
                    ),
                    if (product.trackInventory)
                      GestureDetector(
                        onTap: onManageStock,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: isOutOfStock
                                ? const Color(0xFFFEE2E2)
                                : isLowStock
                                ? const Color(0xFFFEF3C7)
                                : const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            isOutOfStock
                                ? 'Out of stock'
                                : isLowStock
                                ? 'Low (${product.totalStock})'
                                : '${product.totalStock} in stock',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: isOutOfStock
                                  ? const Color(0xFFDC2626)
                                  : isLowStock
                                  ? const Color(0xFFD97706)
                                  : const Color(0xFF64748B),
                            ),
                          ),
                        ),
                      )
                    else
                      Text(
                        'Always available',
                        style: TextStyle(fontSize: 11, color: Colors.grey[500]),
                      ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Updated ${formatDate(product.updatedAt)}',
                  style: TextStyle(fontSize: 11, color: Colors.grey[400]),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _placeholderImage() {
    return Container(
      width: 64,
      height: 64,
      color: const Color(0xFFF1F5F9),
      child: Icon(
        Icons.image_not_supported_rounded,
        color: Colors.grey[400],
        size: 24,
      ),
    );
  }
}

class _StockModal extends StatefulWidget {
  const _StockModal({
    required this.product,
    required this.stockController,
    required this.onSave,
    required this.onClose,
  });

  final ProductSummary product;
  final TextEditingController stockController;
  final Future<void> Function() onSave;
  final VoidCallback onClose;

  @override
  State<_StockModal> createState() => _StockModalState();
}

class _StockModalState extends State<_StockModal> {
  bool _saving = false;

  @override
  Widget build(BuildContext context) {
    final product = widget.product;
    final stockController = widget.stockController;
    return Container(
      padding: EdgeInsets.only(
        left: 24,
        right: 24,
        top: 24,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Manage Stock',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF1A1F36),
                    ),
                  ),
                  const SizedBox(height: 4),
                  SizedBox(
                    width: 250,
                    child: Text(
                      product.name,
                      style: TextStyle(fontSize: 13, color: Colors.grey[500]),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
              IconButton(
                onPressed: _saving ? null : widget.onClose,
                icon: const Icon(Icons.close_rounded),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              IconButton(
                onPressed: () {
                  final v = int.tryParse(stockController.text) ?? 0;
                  stockController.text = (v - 1).clamp(0, 99999).toString();
                },
                style: IconButton.styleFrom(
                  backgroundColor: const Color(0xFFF1F5F9),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                icon: const Icon(Icons.remove_rounded),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: stockController,
                  keyboardType: TextInputType.number,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                  ),
                  decoration: const InputDecoration(),
                ),
              ),
              const SizedBox(width: 12),
              IconButton(
                onPressed: () {
                  final v = int.tryParse(stockController.text) ?? 0;
                  stockController.text = (v + 1).toString();
                },
                style: IconButton.styleFrom(
                  backgroundColor: const Color(0xFFF1F5F9),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                icon: const Icon(Icons.add_rounded),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _saving ? null : widget.onClose,
                  child: const Text('Cancel'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FilledButton(
                  onPressed: _saving
                      ? null
                      : () async {
                          setState(() => _saving = true);
                          await widget.onSave();
                          if (mounted) setState(() => _saving = false);
                        },
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFF2563EB),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  child: _saving
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Save'),
                ),
              ),
            ],
          ),
        ],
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

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            'Showing $from–$to of $total',
            style: TextStyle(fontSize: 12, color: Colors.grey[600]),
          ),
          Row(
            children: [
              IconButton(
                onPressed: page <= 1 ? null : onPrev,
                icon: const Icon(Icons.chevron_left_rounded),
                style: IconButton.styleFrom(
                  backgroundColor: const Color(0xFFF1F5F9),
                  disabledBackgroundColor: const Color(0xFFF8FAFC),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '$page / $totalPages',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(width: 8),
              IconButton(
                onPressed: page >= totalPages ? null : onNext,
                icon: const Icon(Icons.chevron_right_rounded),
                style: IconButton.styleFrom(
                  backgroundColor: const Color(0xFFF1F5F9),
                  disabledBackgroundColor: const Color(0xFFF8FAFC),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
