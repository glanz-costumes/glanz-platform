import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../../core/widgets/shimmer_loading.dart';
import '../../home/models/home_models.dart';

class SizeChartSheet extends StatelessWidget {
  const SizeChartSheet({super.key, required this.product});

  final ProductWithVariants product;

  @override
  Widget build(BuildContext context) {
    if (product.sizeChartUrl == null &&
        (product.sizeChartTable == null || product.sizeChartTable!.isEmpty)) {
      return const SizedBox.shrink();
    }

    return DraggableScrollableSheet(
      initialChildSize: 0.7,
      minChildSize: 0.4,
      maxChildSize: 0.9,
      expand: false,
      builder: (context, scrollController) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
          ),
          child: Column(
            children: [
              // Handle
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.symmetric(vertical: 12),
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              // Content
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(24),
                  children: [
                    Text(
                      'Size Chart',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Find your perfect fit',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Colors.grey.shade600,
                      ),
                    ),
                    const SizedBox(height: 24),

                    // Size Chart Table
                    if (product.sizeChartTable != null &&
                        product.sizeChartTable!.isNotEmpty) ...[
                      _buildTable(context),
                      const SizedBox(height: 24),
                    ],

                    // Size Chart Image
                    if (product.sizeChartUrl != null)
                      CachedNetworkImage(
                        imageUrl: product.sizeChartUrl!,
                        placeholder: (context, url) =>
                            const ImageSkeleton(height: 300, borderRadius: 8),
                        errorWidget: (context, url, error) =>
                            const SizedBox.shrink(),
                      ),

                    // Guidelines
                    if (product.sizeChartGuidelines != null) ...[
                      const SizedBox(height: 24),
                      Text(
                        'Measurement Guidelines',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        product.sizeChartGuidelines!,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          height: 1.5,
                          color: Colors.grey.shade700,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildTable(BuildContext context) {
    if (product.sizeChartTable == null || product.sizeChartTable!.isEmpty) {
      return const SizedBox.shrink();
    }

    final columns = product.sizeChartColumns ?? [];
    final List<String> headerLabels;
    final List<String> headerKeys;

    if (columns.isNotEmpty) {
      headerLabels = columns.map((c) => (c['label'] as String?) ?? '').toList();
      headerKeys = columns.map((c) => (c['key'] as String?) ?? '').toList();
    } else {
      headerKeys = product.sizeChartTable!.first.keys.toList();
      headerLabels = headerKeys.map((k) => k.toUpperCase()).toList();
    }

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Table(
          border: TableBorder(
            horizontalInside: BorderSide(color: Colors.grey.shade100),
            verticalInside: BorderSide(color: Colors.grey.shade100),
          ),
          columnWidths: {
            0: const IntrinsicColumnWidth(), // SIZE column
            for (int i = 0; i < headerKeys.length; i++)
              i + 1: const FlexColumnWidth(),
          },
          defaultVerticalAlignment: TableCellVerticalAlignment.middle,
          children: [
            // Header Row
            TableRow(
              decoration: BoxDecoration(color: Colors.grey.shade50),
              children: [
                _buildHeaderCell('SIZE'),
                ...headerLabels.map((l) => _buildHeaderCell(l)),
              ],
            ),
            // Data Rows
            ...product.sizeChartTable!.map((row) {
              return TableRow(
                children: [
                  _buildDataCell(row['size']?.toString() ?? '-', isBold: true),
                  ...headerKeys.map(
                    (k) => _buildDataCell(row[k]?.toString() ?? '-'),
                  ),
                ],
              );
            }).toList(),
          ],
        ),
      ),
    );
  }

  Widget _buildHeaderCell(String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
      child: Text(
        text.toUpperCase(),
        textAlign: TextAlign.center,
        style: const TextStyle(
          fontWeight: FontWeight.bold,
          fontSize: 10,
          letterSpacing: 1.1,
          color: Colors.black87,
        ),
      ),
    );
  }

  Widget _buildDataCell(String text, {bool isBold = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
      child: Text(
        text,
        textAlign: TextAlign.center,
        style: TextStyle(
          fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
          fontSize: 12,
          color: Colors.black,
        ),
      ),
    );
  }
}
