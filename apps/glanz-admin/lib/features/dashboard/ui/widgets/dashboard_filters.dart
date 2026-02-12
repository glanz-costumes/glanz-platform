import 'package:flutter/material.dart';
import 'package:glanz_admin/features/dashboard/logic/dashboard_provider.dart';
import 'package:provider/provider.dart';

/// Horizontal list of date filters (All Time, Today, Week, Month, Custom).
class DashboardFilters extends StatelessWidget {
  const DashboardFilters({super.key});

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<DashboardProvider>();
    final selected = provider.selectedFilter;

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          _FilterChip(
            label: 'All Time',
            selected: selected == DashboardFilter.allTime,
            onSelected: () => provider.setFilter(DashboardFilter.allTime),
          ),
          const SizedBox(width: 8),
          _FilterChip(
            label: 'Today',
            selected: selected == DashboardFilter.today,
            onSelected: () => provider.setFilter(DashboardFilter.today),
          ),
          const SizedBox(width: 8),
          _FilterChip(
            label: 'This Week',
            selected: selected == DashboardFilter.thisWeek,
            onSelected: () => provider.setFilter(DashboardFilter.thisWeek),
          ),
          const SizedBox(width: 8),
          _FilterChip(
            label: 'This Month',
            selected: selected == DashboardFilter.thisMonth,
            onSelected: () => provider.setFilter(DashboardFilter.thisMonth),
          ),
          const SizedBox(width: 8),
          _FilterChip(
            label: selected == DashboardFilter.custom && provider.customDateRange != null
                ? '${_formatDate(provider.customDateRange!.start)} - ${_formatDate(provider.customDateRange!.end)}'
                : 'Custom',
            selected: selected == DashboardFilter.custom,
            onSelected: () => _pickDateRange(context, provider),
          ),
        ],
      ),
    );
  }

  Future<void> _pickDateRange(BuildContext context, DashboardProvider provider) async {
    final now = DateTime.now();
    final result = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2020),
      lastDate: now,
      initialDateRange: provider.customDateRange,
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: Theme.of(context).colorScheme.copyWith(
              primary: Theme.of(context).colorScheme.primary,
            ),
          ),
          child: child!,
        );
      },
    );

    if (result != null) {
      provider.setCustomDateRange(result.start, result.end);
    }
  }

  String _formatDate(DateTime date) {
    return '${date.day}/${date.month}';
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onSelected,
  });

  final String label;
  final bool selected;
  final VoidCallback onSelected;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return FilterChip(
      label: Text(label),
      selected: selected,
      onSelected: (_) => onSelected(),
      showCheckmark: false,
      labelStyle: TextStyle(
        color: selected ? colorScheme.onPrimary : colorScheme.onSurfaceVariant,
        fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
        fontSize: 13,
      ),
      backgroundColor: colorScheme.surface,
      selectedColor: colorScheme.primary,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(
          color: selected ? Colors.transparent : colorScheme.outlineVariant,
        ),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
    );
  }
}
