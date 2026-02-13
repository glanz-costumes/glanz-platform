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
    // Assuming the first row contains headers or keys
    if (product.sizeChartTable!.isEmpty) return const SizedBox.shrink();

    final headers = product.sizeChartTable!.first.keys.toList();

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: DataTable(
        border: TableBorder.all(color: Colors.grey.shade200),
        headingRowColor: MaterialStateProperty.all(Colors.grey.shade50),
        columns: headers
            .map(
              (h) => DataColumn(
                label: Text(
                  h.toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            )
            .toList(),
        rows: product.sizeChartTable!.map((row) {
          return DataRow(
            cells: headers
                .map((h) => DataCell(Text(row[h]?.toString() ?? '-')))
                .toList(),
          );
        }).toList(),
      ),
    );
  }
}
